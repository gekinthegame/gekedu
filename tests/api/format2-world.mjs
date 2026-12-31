// Shared by the Lesson Format 2 API tests: an invented, plainly labelled TEST lesson with two
// stories, a signer for voice packs, a store for clips, and families to use them. Nothing here is
// curriculum, and no recording is real: a "clip" is a few invented bytes.
//
// The lesson checker does not read Format 2 yet (that is the format2-checker branch). So the TEST
// lesson is checked as the Format 1 lesson it is built on, and its story parts are added to the
// checked files before the library takes them in, as a later checker will hand them over.
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { createHash, generateKeyPairSync, sign, randomUUID } from 'node:crypto';
import { DirectBrowser, config as baseConfig, memoryDatabase } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { LESSON, L, MARKING, lessonRoot, operatorOf, release, reply, rows, versioned } from '../helpers/lesson-library.mjs';
import { checkedLessonFolders } from '../../tools/lib/lesson-folders.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { createDeletionLedger, reconcileDeletionManifest } from '../../tools/lib/deletion-manifest.mjs';
import { ROOT } from '../helpers/server.mjs';
import { handle } from '../../api/src/app.js';
import { identityOfFiles, importLessonDrafts } from '../../api/src/lessons.js';
import { ingestVoicePack, signedBytes, spokenLines } from '../../api/src/story-media.js';

export { LESSON, L, MARKING, reply, rows, randomUUID };
export const STORIES = `/api/student/stories/${L}/1`;
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const art = (description, layers = ['guideIdle']) => ({ backdrop: 'backdrop', layers, description });
/** The story parts of the TEST lesson. Scene 2's caption and spoken form differ, as "46" and "forty-six" do. */
export function testStories() {
  return [
    {
      id: 'gears', title: 'TEST STORY: the gear cart', skill: 'TEST SKILL IN ADULT WORDS: add within 100', namedIdea: 'TEST IDEA NAME',
      grownupTip: 'TEST TIP FOR THE GROWN-UP: use sticks in bundles of ten.',
      calmLine: { speaker: 'guide', text: 'TEST CALM LINE: take all the time you need.', clip: 'calm' },
      scenes: [
        { id: 'scene-1', art: art('TEST PICTURE: an empty bench.'), narration: { speaker: 'guide', text: 'TEST SCENE 1: my bench is empty!', clip: 'scene-1' }, action: { kind: 'tap', label: 'TEST LABEL: call the cart' } },
        {
          id: 'scene-2', art: { ...art('TEST PICTURE: 46 gears and 37 gears side by side.'), motion: 'roll-in' },
          narration: { speaker: 'guide', text: 'TEST SCENE 2: 46 and 37. How many now?', spoken: 'TEST SCENE 2: forty-six and thirty-seven. How many now?', clip: 'scene-2' },
          action: { kind: 'question', questionId: 'story-gears-1' },
          miss: {
            art: art('TEST MISS ART: the guide beside the gears.', ['guideEncourage']),
            pictureAfterMiss: 'TEST PICTURE AFTER A MISS: the gears slide into trays of ten.',
            pictureThatStays: 'TEST PICTURE THAT STAYS: trays in a row.',
            labels: ['TEST LABEL tens', 'TEST LABEL ones'],
            childCanMove: 'TEST PIECES: single gears into a tray',
            narration: { speaker: 'guide', text: 'TEST HINT 2: put the tens together first.', clip: 'scene-2-hint' },
          },
        },
        {
          id: 'scene-3', art: art('TEST PICTURE: 83 gears on the bench.'),
          narration: { speaker: 'guide', text: 'TEST SCENE 3: 83 gears! Which bin is fullest?', spoken: 'TEST SCENE 3: eighty-three gears! Which bin is fullest?', clip: 'scene-3' },
          action: { kind: 'question', questionId: 'story-gears-2' },
          miss: { art: art('TEST MISS ART: the bins.', ['guideEncourage']), pictureAfterMiss: 'TEST PICTURE AFTER A MISS: the bins line up.', pictureThatStays: null, labels: null, childCanMove: null, narration: { speaker: 'guide', text: 'TEST HINT 3: look at the tallest stack.', clip: 'scene-3-hint' } },
        },
        { id: 'scene-4', art: art('TEST PICTURE: the full bench.', ['guideCelebrate']), narration: { speaker: 'guide', text: 'TEST SCENE 4: you did it. That is the TEST IDEA NAME.', clip: 'scene-4' }, action: { kind: 'continue', label: 'TEST LABEL: go to practice' } },
      ],
    },
    {
      // Like the approved Beeper story: no calm line of its own.
      id: 'crate', title: 'TEST STORY: the crate', skill: 'TEST SKILL IN ADULT WORDS: subtract from 100', namedIdea: 'TEST IDEA TWO', calmLine: null,
      scenes: [
        {
          id: 'scene-1', art: art('TEST PICTURE: a crate of 100 gears.'), narration: { speaker: 'guide', text: 'TEST CRATE SCENE 1: 36 go. How many stay?', clip: 'crate.scene-1' },
          action: { kind: 'question', questionId: 'story-crate-1' },
          miss: { art: art('TEST PICTURE AFTER A MISS: three trays roll away.'), narration: { speaker: 'guide', text: 'TEST CRATE HINT: move the trays first.', clip: 'crate.scene-1-hint' } },
        },
        { id: 'scene-2', art: art('TEST PICTURE: the crate, lighter.'), narration: { speaker: 'guide', text: 'TEST CRATE SCENE 2: well done.', clip: 'crate.scene-2' }, action: { kind: 'continue', label: 'TEST LABEL: finish' } },
      ],
    },
  ];
}
const STORY_QUESTIONS = [
  { id: 'story-gears-1', type: 'number-entry', prompt: 'TEST STORY QUESTION: 46 gears and 37 gears. How many?', data: { maxDigits: 3 } },
  // Two choices, each with its picture in the TEST picture pack, as a pinned lesson writes them.
  { id: 'story-gears-2', type: 'choose-one', prompt: 'TEST STORY QUESTION: which bin?', optionPictures: ['test-bin-a', 'test-bin-b'], data: { options: [{ id: 'o1', label: 'TEST BIN A' }, { id: 'o2', label: 'TEST BIN B' }] } },
  { id: 'story-crate-1', type: 'number-entry', prompt: 'TEST STORY QUESTION: 100 take away 36?', data: { maxDigits: 3 } },
];
/** The pins of the TEST lesson: an invented kit and an invented picture pack. No file of either exists. */
export const TEST_THEME = { themeId: 'test-theme', version: 1, manifestSha256: 'a'.repeat(64) };
export const TEST_PACK = { packId: '2-math', version: 3, manifestSha256: 'b'.repeat(64) };
const STORY_KEY = {
  'story-gears-1': { answer: { is: 83 }, explanation: 'TEST STORY EXPLANATION: 46 + 37 = 83.' },
  'story-gears-2': { answer: 'o2', explanation: 'TEST STORY EXPLANATION: bin B.' },
  'story-crate-1': { answer: { is: 64 }, explanation: 'TEST STORY EXPLANATION: 100 - 36 = 64.' },
};
/** Right and wrong answers, as the page sends them. */
export const RIGHT = { 'scene-2': { number: 83 }, 'scene-3': { option: 'o2' }, crate: { number: 64 } };
export const WRONG = { 'scene-2': { number: 73 }, 'scene-3': { option: 'o1' }, crate: { number: 74 } };

const text = (value) => new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
/**
 * Bring the TEST lesson into the library as a draft. With `format2`, its files carry the stories.
 * @returns {Promise<object>} the checked folder: { identity, lesson, files, … }
 */
export async function importStoryLesson(db, { format2 = true, version = 1, changeStories = (stories) => stories, changeLesson = (lesson) => lesson } = {}) {
  const root = lessonRoot(versioned(version));
  let folder;
  try { [folder] = checkedLessonFolders(root); } finally { rmSync(root, { recursive: true, force: true }); }
  assert.deepEqual(folder.problems, []);
  if (format2) {
    const read = (name) => JSON.parse(new TextDecoder().decode(folder.files.find((f) => f.path === name).bytes));
    let lesson = { ...read('lesson.json'), format: 2, theme: TEST_THEME, choicePictures: TEST_PACK, stories: changeStories(testStories()) };
    delete lesson.themeExempt;
    lesson.questions = [...lesson.questions, ...STORY_QUESTIONS];
    lesson = changeLesson(lesson);
    const key = read('key.json');
    key.format = 2;
    Object.assign(key.entries, STORY_KEY);
    folder.files = folder.files.map((f) => (f.path === 'lesson.json' ? { path: f.path, bytes: text(lesson) } : f.path === 'key.json' ? { path: f.path, bytes: text(key) } : f));
    folder.lesson = lesson;
    folder.identity = await identityOfFiles(folder.files);
  }
  assert.deepEqual(await importLessonDrafts(db, baseConfig, [folder], Date.now()), []);
  return folder;
}

/** A key pair for signing voice packs, and the server setting that holds its public half. */
export function signer() {
  const pair = generateKeyPairSync('ed25519');
  return { ...pair, config: { ...baseConfig, storyPackKey: pair.publicKey.export({ format: 'jwk' }).x } };
}
/** Invented bytes standing in for one clip's MP3. Each text gives its own bytes. */
export const clipBytes = (label, length = 300) => Uint8Array.from({ length }, (_, i) => (createHash('sha256').update(`${label} ${i >> 5}`).digest()[i & 31]));
/** A place where clips are kept under their SHA-256, as the bucket is. */
export function mediaStore() {
  const held = new Map();
  return { held, get: async (digest) => held.get(digest) ?? null, put: (bytes) => { held.set(sha(bytes), bytes); return sha(bytes); } };
}

/**
 * A signed voice pack for one story of the TEST lesson, with its clips' bytes.
 * `change(pack)` alters it before it is signed; `afterSigning(pack)` after.
 */
export function voicePack(keys, folder, { storyId = 'gears', voiceId = 'af_heart', revision = 1, take = 'take 1', displayName = 'TEST VOICE', listened = true, change = () => {}, afterSigning = () => {} } = {}) {
  const story = folder.lesson.stories.find((s) => s.id === storyId);
  const media = new Map();
  const clips = spokenLines(story).map((line) => {
    const bytes = clipBytes(`${storyId} ${voiceId} ${take} ${line.clipId}`);
    media.set(line.clipId, bytes);
    return { clipId: line.clipId, script: line.script, spokenText: line.spokenText, sha256: sha(bytes), bytes: bytes.length, durationMs: 4000 };
  });
  const pack = {
    lessonId: folder.lesson.lessonId, version: folder.lesson.version, identity: folder.identity, storyId, voiceId, revision, displayName,
    listenedBy: listened ? 'TEST LISTENER' : null, listenedOn: listened ? '2026-12-29' : null, clips,
  };
  change(pack);
  pack.signature = sign(null, signedBytes(pack), keys.privateKey).toString('base64url');
  afterSigning(pack);
  return { pack, media };
}

const namesPack = ({ lessonId, version, storyId, voiceId, revision }) => ({ lessonId, version, storyId, voiceId, revision });
/** Take a pack in, put its clips in the store, and release it. */
export async function releasePack(world, made) {
  assert.equal(await ingestVoicePack(world.db, world.keys.config, made.pack, Date.now()), null);
  for (const bytes of made.media.values()) world.store.put(bytes);
  assert.deepEqual(reply(await world.desk.post('/api/operator/story-packs/release', namesPack(made.pack))), [200, null]);
  return made;
}
export const withdrawPack = (world, made) => world.desk.post('/api/operator/story-packs/withdraw', namesPack(made.pack));

/**
 * A family with two children who both have the released TEST story lesson, each on a computer of
 * their own, on a server with the marking rules, a clip store and the pack key.
 * `onDisk` keeps the database in a folder with a deletion record, so deletes can be made.
 */
export async function storyWorld({ format2 = true, marking = true, onDisk = false, changeStories, changeLesson } = {}) {
  let db;
  let dataDir = null;
  const extra = {};
  if (onDisk) {
    dataDir = mkdtempSync(path.join(tmpdir(), 'gek-story-world-'));
    db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
    migrate(db, path.join(ROOT, 'api', 'migrations'));
    db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
    const reconciled = await reconcileDeletionManifest(dataDir, db);
    extra.deletionLedger = createDeletionLedger(dataDir, { expectedManifestId: reconciled.manifestId });
  } else {
    db = memoryDatabase({ library: 'empty' });
  }
  const keys = signer();
  const store = mediaStore();
  const env = { config: keys.config, storyMedia: store, ...(marking ? MARKING : {}), ...extra };
  const desk = await operatorOf(db);
  Object.assign(desk.env, env);
  const family = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const folder = await importStoryLesson(db, { format2, changeStories, changeLesson });
  assert.deepEqual(reply(await release(desk, folder.identity)), [200, null]);
  assert.equal((await family.parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256: folder.identity, childIds: [ada, ben] })).status, 200);
  const a = await family.studentFor(ada);
  const b = await family.ownComputer(ben);
  for (const who of [a, b, family.parent]) Object.assign(who.env, env);
  /** A second family on the same server, with the same lesson given to its one child. */
  const otherFamily = async () => {
    const other = await directFamily(db, null, { children: ['Cordelia'], approve: false, bystander: false });
    assert.equal((await other.parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256: folder.identity, childIds: other.children })).status, 200);
    for (const who of [other.parent, other.student]) Object.assign(who.env, env);
    return other;
  };
  const cleanup = () => { if (dataDir) { db.close(); rmSync(dataDir, { recursive: true, force: true }); } };
  return { db, desk, family, parent: family.parent, ada, ben, a, b, folder, keys, store, env, otherFamily, cleanup };
}

/** Ask the API for something that is not JSON (a clip), as this client. Returns status, headers and bytes. */
export async function fetchBytes(client, pathName, headers = {}) {
  const response = await handle(
    new Request(client.api + pathName, { method: 'GET', headers: client.headersFor('GET', headers) }),
    { db: client.db, config: baseConfig, clientAddress: client.address, log: console.error, ...client.env },
  );
  return { status: response.status, headers: response.headers, bytes: new Uint8Array(await response.arrayBuffer()) };
}

/** A client with no cookies at all, on the same server settings. */
export function stranger(world) {
  const client = new DirectBrowser(world.db);
  Object.assign(client.env, world.env);
  return client;
}

export const scene = (child, story = 'gears', query = '') => child.get(`${STORIES}/${story}/scene${query}`);
/** What the page holds of the scene it shows: the time through and the scene's latest press. */
export async function held(child, story = 'gears') {
  const at = (await scene(child, story)).json;
  return { play: at?.play ?? 1, press: at?.scene?.action?.press ?? null };
}
/** One press. Like the page, it names the time through and the latest press it was sent, unless the test gives them. */
export async function answer(child, sceneId, value, { story = 'gears', tryId = randomUUID(), play, press } = {}) {
  const now = play === undefined || press === undefined ? await held(child, story) : {};
  return child.post(`${STORIES}/${story}/answer`, { tryId, sceneId, play: play ?? now.play, press: press === undefined ? now.press : press, answer: value });
}
export const next = async (child, sceneId, story = 'gears', play) => child.post(`${STORIES}/${story}/next`, { sceneId, play: play ?? (await held(child, story)).play });
export const again = async (child, story = 'gears', play) => child.post(`${STORIES}/${story}/again`, { play: play ?? (await held(child, story)).play });
export const stop = (parent, childId) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/1/stop`, {});
/** Every text anywhere in a reply, to look for words that must not be there. */
export const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);
