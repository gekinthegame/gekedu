// Lesson Format 2, story sound on this computer (FORMAT2-IMPL-LOCAL-AUDIO-SERVER): the clip store
// that hashes every clip it gives, taking in the packs an install step listed, and the operator's
// readings of packs and of a lesson's change id. No recording here is real: a clip is invented
// bytes, and the "install" below is test equipment that writes what the install tool will write.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, renameSync, readFileSync } from 'node:fs';
import {
  LESSON, L, STORIES, storyWorld, scene, rows, reply, sha, voicePack, releasePack, withdrawPack, fetchBytes, importStoryLesson, textsOf,
} from './format2-world.mjs';
import { release, withdraw, lessonRow } from '../helpers/lesson-library.mjs';
import { config as baseConfig } from '../helpers/direct.mjs';
import { runServer } from '../helpers/server.mjs';
import { ingestVoicePack } from '../../api/src/story-media.js';
import { localClipStore, takeInInstalled, INSTALLED_SCHEMA, NO_KEY_LINE } from '../../tools/lib/story-media-local.mjs';

const ok = (res) => { assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };
const names = ({ lessonId, version, storyId, voiceId, revision }) => ({ lessonId, version, storyId, voiceId, revision });
const packs = (db) => rows(db, 'SELECT version, story_id, voice_id, revision, state FROM story_voice_pack ORDER BY version, story_id, voice_id, revision');
const bytesOf = (value) => new TextEncoder().encode(JSON.stringify(value));
const stageName = (label) => sha(`TEST STAGE ${label}`);
const one = (p) => `/api/operator/story-packs/one?lesson=${L}&version=${p.version}&story=${p.storyId}&voice=${p.voiceId}&revision=${p.revision}`;

/** A data folder of its own, removed when the test ends. */
function dataFolder(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-story-media-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
/** Write one stage as the install step leaves it: clips, the pack files, and (unless `listed` is false) the inventory, last. */
function install(dataDir, label, made, { listed = true } = {}) {
  const root = path.join(dataDir, 'story-media');
  const stage = stageName(label);
  mkdirSync(path.join(root, 'clips'), { recursive: true });
  mkdirSync(path.join(root, 'stages', stage, 'ingest'), { recursive: true });
  const entries = made.map(({ pack, media }) => {
    for (const bytes of media.values()) writeFileSync(path.join(root, 'clips', `${sha(bytes)}.mp3`), bytes);
    const file = `stages/${stage}/ingest/${pack.storyId}.${pack.voiceId}.r${pack.revision}.json`;
    const bytes = bytesOf(pack);
    writeFileSync(path.join(root, file), bytes);
    return { path: file, bytes: bytes.length, sha256: sha(bytes), clips: pack.clips.map((clip) => ({ sha256: clip.sha256, bytes: clip.bytes })) };
  });
  if (listed) {
    const file = path.join(root, 'installed.json');
    let inventory = { schema: INSTALLED_SCHEMA, stages: [] };
    try { inventory = JSON.parse(readFileSync(file, 'utf8')); } catch { /* the first stage */ }
    inventory.stages.push({ stage, installedAt: 1, packs: entries });
    writeFileSync(`${file}.new`, JSON.stringify(inventory));
    renameSync(`${file}.new`, file);
  }
  return { stage, entries, root };
}
/** A story world whose clip store is the one on disk. */
async function localWorld(t, options) {
  const world = await storyWorld(options);
  const dataDir = dataFolder(t);
  const store = localClipStore(dataDir);
  for (const who of [world.desk, world.a, world.b, world.parent]) who.env.storyMedia = store;
  world.env.storyMedia = store;
  return { ...world, dataDir, takeIn: (config = world.keys.config) => takeInInstalled(world.db, config, dataDir, 7) };
}
const clipUrl = async (child) => ok(await scene(child)).scene.narration.clipUrl;

test('F2-L1: the local clip store gives a clip only if its name is its hash, it is a plain file of at most 1,000,000 bytes, and the bytes read have that hash', async (t) => {
  const dataDir = dataFolder(t);
  const store = localClipStore(dataDir);
  const clips = path.join(dataDir, 'story-media', 'clips');
  const good = new TextEncoder().encode('TEST CLIP BYTES');
  assert.equal(await store.get(sha(good)), null, 'no story-media folder is no clip, not an error');
  mkdirSync(clips, { recursive: true });
  writeFileSync(path.join(clips, `${sha(good)}.mp3`), good);
  assert.deepEqual([...(await store.get(sha(good)))], [...good]);

  for (const bad of [undefined, null, 5, '', 'abc', sha(good).toUpperCase(), `${sha(good)}0`, `../${sha(good)}`, `${sha(good)}.mp3`]) assert.equal(await store.get(bad), null, String(bad));
  assert.equal(await store.get(sha('nothing here')), null);

  // Other bytes of the same length under the same name: the size agrees and the hash does not.
  const other = new TextEncoder().encode('TEST CLIP BYTEZ');
  assert.equal(other.length, good.length);
  writeFileSync(path.join(clips, `${sha(good)}.mp3`), other);
  assert.equal(await store.get(sha(good)), null, 'changed bytes of the same length are not given');
  writeFileSync(path.join(clips, `${sha(good)}.mp3`), good);
  assert.notEqual(await store.get(sha(good)), null, 'the right file put back is given again');

  // A link in place of the file, even to the right bytes.
  const elsewhere = path.join(dataDir, 'elsewhere.mp3');
  const linked = new TextEncoder().encode('TEST LINKED CLIP');
  writeFileSync(elsewhere, linked);
  symlinkSync(elsewhere, path.join(clips, `${sha(linked)}.mp3`));
  assert.equal(await store.get(sha(linked)), null, 'a link is not followed');
  // A folder in place of the file.
  const folder = new TextEncoder().encode('TEST FOLDER CLIP');
  mkdirSync(path.join(clips, `${sha(folder)}.mp3`));
  assert.equal(await store.get(sha(folder)), null);

  const big = new Uint8Array(1_000_001).fill(7);
  writeFileSync(path.join(clips, `${sha(big)}.mp3`), big);
  assert.equal(await store.get(sha(big)), null, 'over the limit');
  const largest = new Uint8Array(1_000_000).fill(7);
  writeFileSync(path.join(clips, `${sha(largest)}.mp3`), largest);
  assert.equal((await store.get(sha(largest))).length, 1_000_000);

  // The clips folder itself replaced by a link to a folder that holds the right bytes.
  const outside = path.join(dataDir, 'outside');
  mkdirSync(outside);
  writeFileSync(path.join(outside, `${sha(good)}.mp3`), good);
  renameSync(clips, path.join(dataDir, 'clips-moved'));
  symlinkSync(outside, clips);
  assert.equal(await store.get(sha(good)), null, 'a clips folder that is a link is not read');
  // The story-media folder itself replaced by a link to a folder that holds clips/ with the right bytes.
  rmSync(clips);
  renameSync(path.join(dataDir, 'clips-moved'), clips);
  assert.notEqual(await store.get(sha(good)), null);
  renameSync(path.join(dataDir, 'story-media'), path.join(dataDir, 'story-media-moved'));
  symlinkSync(path.join(dataDir, 'story-media-moved'), path.join(dataDir, 'story-media'));
  assert.equal(await store.get(sha(good)), null, 'a story-media folder that is a link is not read');
  assert.deepEqual(await takeInInstalled(null, baseConfig, dataDir, 1), [{ file: 'story-media', problem: 'it is not a folder; no recording was taken in' }]);
});

test('F2-L2: the packs an install listed are taken in as drafts; a stage that was never listed is ignored; nothing is released', async (t) => {
  const world = await localWorld(t);
  const { db, keys, folder, dataDir, desk } = world;
  assert.deepEqual(await world.takeIn(), [], 'no story-media folder: nothing, and no problem');
  mkdirSync(path.join(dataDir, 'story-media'));
  assert.deepEqual(await world.takeIn(), [], 'no inventory: nothing, and no problem');

  // Stopped before the inventory was written: the server takes in nothing from it.
  const gears = voicePack(keys, folder);
  install(dataDir, 'one', [gears], { listed: false });
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(packs(db), []);
  // The install completes.
  install(dataDir, 'one', [gears, voicePack(keys, folder, { storyId: 'crate' })]);
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(packs(db), [
    { version: 1, story_id: 'crate', voice_id: 'af_heart', revision: 1, state: 'draft' },
    { version: 1, story_id: 'gears', voice_id: 'af_heart', revision: 1, state: 'draft' },
  ]);
  assert.equal(ok(await scene(world.a)).clipsPending, true, 'taking in releases nothing');
  assert.deepEqual(await world.takeIn(), [], 'the next start takes the same packs in again without a problem');
  assert.equal(packs(db).length, 2);

  // Two stages whose pack files have the same name, for two versions of the lesson: both are held.
  const second = await importStoryLesson(db, { version: 2 });
  install(dataDir, 'two', [voicePack(keys, second)]);
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(packs(db).map((p) => [p.version, p.story_id]), [[1, 'crate'], [1, 'gears'], [2, 'gears']]);
  const listed = ok(await desk.get('/api/operator/story-packs'));
  assert.deepEqual(listed.importProblems, []);
  assert.deepEqual(listed.packs.map((p) => [p.version, p.storyId, p.state, p.clipCount, p.forThisIdentity]), [[1, 'crate', 'draft', 3, true], [1, 'gears', 'draft', 7, true], [2, 'gears', 'draft', 7, true]]);
});

/**
 * Make a pack's signature another one, every time: its first character becomes a different one, which
 * changes the first byte whatever it was. (Setting the last characters to a fixed value left one
 * signature in 256 as it was.)
 */
function spoilSignature(pack) {
  const before = pack.signature;
  pack.signature = `${before[0] === 'A' ? 'B' : 'A'}${before.slice(1)}`;
  assert.notDeepEqual(Buffer.from(pack.signature, 'base64url'), Buffer.from(before, 'base64url'));
  assert.equal(pack.signature.length, before.length);
}

test('F2-L3: one bad file is a problem that names it, and the others are still taken in', async (t) => {
  const world = await localWorld(t);
  const { db, keys, folder, dataDir } = world;
  const made = {
    good: voicePack(keys, folder),
    changed: voicePack(keys, folder, { voiceId: 'am_adam' }),
    broken: voicePack(keys, folder, { voiceId: 'bf_emma' }),
    link: voicePack(keys, folder, { voiceId: 'bm_george' }),
    gone: voicePack(keys, folder, { voiceId: 'af_bella' }),
    unsigned: voicePack(keys, folder, { voiceId: 'af_nicole', afterSigning: spoilSignature }),
    renamed: voicePack(keys, folder, { voiceId: 'af_sarah' }),
    sizes: voicePack(keys, folder, { voiceId: 'af_sky' }),
  };
  const { stage, root, entries } = install(dataDir, 'mixed', Object.values(made), { listed: false });
  const fileOf = (voice) => path.join(root, 'stages', stage, 'ingest', `gears.${voice}.r1.json`);
  // After the install: one file edited, one no longer JSON (same size, and listed with its new hash), one a link, one removed.
  writeFileSync(fileOf('am_adam'), bytesOf({ ...made.changed.pack, displayName: 'TEST OTHER NAME!' }));
  const notJson = new TextEncoder().encode('TEST: this is not JSON {');
  writeFileSync(fileOf('bf_emma'), notJson);
  Object.assign(entries.find((e) => e.path.includes('bf_emma')), { bytes: notJson.length, sha256: sha(notJson) });
  const kept = path.join(dataDir, 'kept.json');
  renameSync(fileOf('bm_george'), kept);
  symlinkSync(kept, fileOf('bm_george'));
  rmSync(fileOf('af_bella'));
  // A pack under another voice's file name, and an inventory that gives a clip another size than the pack.
  const moved = bytesOf({ ...made.renamed.pack, voiceId: 'am_adam' });
  writeFileSync(fileOf('af_sarah'), moved);
  Object.assign(entries.find((e) => e.path.includes('af_sarah')), { bytes: moved.length, sha256: sha(moved) });
  entries.find((e) => e.path.includes('af_sky')).clips[0].bytes += 1;
  writeFileSync(path.join(root, 'installed.json'), JSON.stringify({ schema: INSTALLED_SCHEMA, stages: [{ stage, installedAt: 1, packs: entries }] }));

  const problems = await world.takeIn();
  const at = (voice) => `story-media/stages/${stage}/ingest/gears.${voice}.r1.json`;
  assert.deepEqual(problems.map((p) => p.file).sort(), ['am_adam', 'bf_emma', 'bm_george', 'af_bella', 'af_nicole', 'af_sarah', 'af_sky'].map(at).sort());
  const why = (voice) => problems.find((p) => p.file === at(voice)).problem;
  assert.match(why('am_adam'), /not the file that was installed/);
  assert.match(why('bf_emma'), /not JSON/);
  assert.match(why('bm_george'), /a link, not a file/);
  assert.match(why('af_bella'), /not there/);
  assert.match(why('af_nicole'), /signature does not match/);
  assert.match(why('af_sarah'), /not the one its file name says/);
  assert.match(why('af_sky'), /not the ones the inventory lists/);
  assert.deepEqual(packs(db), [{ version: 1, story_id: 'gears', voice_id: 'af_heart', revision: 1, state: 'draft' }], 'the good pack was taken in');
  // The operator is shown the same lines.
  world.desk.env.storyPackImportProblems = problems;
  assert.deepEqual(ok(await world.desk.get('/api/operator/story-packs')).importProblems, problems);
});

test('F2-L4: an inventory that cannot be used is one problem naming it, and nothing is taken in', async (t) => {
  const world = await localWorld(t);
  const { db, keys, folder, dataDir } = world;
  const { stage, entries, root } = install(dataDir, 'one', [voicePack(keys, folder)]);
  const file = path.join(root, 'installed.json');
  const good = { schema: INSTALLED_SCHEMA, stages: [{ stage, installedAt: 1, packs: entries }] };
  const entry = entries[0];
  const refused = async (why, text) => {
    writeFileSync(file, typeof text === 'string' ? text : JSON.stringify(text));
    const problems = await world.takeIn();
    assert.equal(problems.length, 1, JSON.stringify(problems));
    assert.equal(problems[0].file, 'story-media/installed.json');
    assert.match(problems[0].problem, why);
    assert.match(problems[0].problem, /no recording was taken in$/);
    assert.deepEqual(packs(db), []);
  };
  await refused(/not JSON/, '{ TEST: broken');
  await refused(/not an inventory/, '[]');
  await refused(/schema/, { ...good, schema: 'gek-story-media-installed/2' });
  await refused(/no list of stages/, { schema: INSTALLED_SCHEMA });
  await refused(/not written as a stage/, { ...good, stages: [{ ...good.stages[0], stage: 'abc' }] });
  await refused(/not written as a stage/, { ...good, stages: [{ ...good.stages[0], installedAt: '2026' }] });
  await refused(/twice/, { ...good, stages: [good.stages[0], good.stages[0]] });
  // A path that leaves the folder, names another stage, or is not a pack file's name.
  for (const bad of [`../${entry.path}`, `/etc/${entry.path}`, entry.path.replace(stage, stageName('other')), entry.path.replace('/ingest/', '/ingest/../ingest/'), entry.path.replace('.json', '.txt'), `stages/${stage}/stage.json`]) {
    await refused(/pack path/, { ...good, stages: [{ ...good.stages[0], packs: [{ ...entry, path: bad }] }] });
  }
  await refused(/size or hash/, { ...good, stages: [{ ...good.stages[0], packs: [{ ...entry, bytes: 300_000 }] }] });
  await refused(/list of recordings/, { ...good, stages: [{ ...good.stages[0], packs: [{ ...entry, clips: [] }] }] });
  await refused(/list of recordings/, { ...good, stages: [{ ...good.stages[0], packs: [{ ...entry, clips: [{ sha256: 'abc', bytes: 1 }] }] }] });
  // A link in place of the inventory.
  const kept = path.join(dataDir, 'kept-inventory.json');
  writeFileSync(kept, JSON.stringify(good));
  rmSync(file);
  symlinkSync(kept, file);
  const linked = await world.takeIn();
  assert.deepEqual([linked.length, linked[0].file], [1, 'story-media/installed.json']);
  assert.match(linked[0].problem, /a link, not a file/);
  assert.deepEqual(packs(db), []);
  // The good inventory, as a file: taken in.
  rmSync(file);
  writeFileSync(file, JSON.stringify(good));
  assert.deepEqual(await world.takeIn(), []);
  assert.equal(packs(db).length, 1);
});

test('F2-L5: the whole local path: installed, taken in, released, given, played; a clip that is gone or changed is not found; a withdrawal stays', async (t) => {
  const world = await localWorld(t);
  const { db, keys, folder, dataDir, desk, a } = world;
  // Nobody listened: taken in, and its release is refused.
  const unheard = voicePack(keys, folder, { voiceId: 'am_adam', listened: false });
  const made = voicePack(keys, folder);
  install(dataDir, 'one', [made, unheard]);
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(unheard.pack))), [409, 'not_listened']);
  assert.equal(ok(await scene(a)).clipsPending, true);

  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(made.pack))), [200, null]);
  const url = await clipUrl(a);
  const whole = made.media.get('scene-1');
  const clipFile = path.join(dataDir, 'story-media', 'clips', `${sha(whole)}.mp3`);
  const status = async (range) => (await fetchBytes(a, url, range ? { range } : {})).status;
  const full = await fetchBytes(a, url);
  assert.equal(full.status, 200);
  assert.deepEqual([...full.bytes], [...whole]);
  assert.deepEqual([await status('bytes=0-9'), await status('bytes=5000-')], [206, 416]);

  // Removed after release.
  renameSync(clipFile, `${clipFile}.away`);
  assert.deepEqual([await status(), await status('bytes=0-9')], [404, 404]);
  // Replaced by other bytes of the same length after release.
  const other = Uint8Array.from(whole, (byte) => byte ^ 1);
  writeFileSync(clipFile, other);
  assert.deepEqual([await status(), await status('bytes=0-9')], [404, 404], 'same length, other bytes: not served, whole or part');
  // The one-pack reading says which recording is not here, and a second release changes nothing.
  const looked = ok(await desk.get(one(made.pack)));
  assert.deepEqual(looked.store, { available: true, missing: ['scene-1'], missingCount: 1 });
  // The right file put back.
  renameSync(`${clipFile}.away`, clipFile);
  assert.deepEqual([await status(), await status('bytes=0-9')], [200, 206]);
  assert.deepEqual(ok(await desk.get(one(made.pack))).store, { available: true, missing: [], missingCount: 0 });

  // No key at a later start: every listed pack is a line that does not read as a failure, and the released pack still plays.
  const noKey = await world.takeIn(baseConfig);
  assert.equal(noKey.length, 2);
  for (const line of noKey) assert.equal(line.problem, NO_KEY_LINE);
  assert.equal(await status(), 200, 'a pack released earlier stays playable without the key');
  assert.deepEqual(packs(db).map((p) => [p.voice_id, p.state]), [['af_heart', 'released'], ['am_adam', 'draft']]);

  // Withdrawn: its address stops answering, and taking the same stage in again does not bring it back.
  assert.equal((await withdrawPack(world, made)).status, 200);
  assert.equal(await status(), 404);
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(packs(db).map((p) => [p.voice_id, p.state]), [['af_heart', 'withdrawn'], ['am_adam', 'draft']]);
  assert.equal(await status(), 404);
  assert.equal(ok(await scene(a)).clipsPending, true, 'the story goes on with captions');
});

test('F2-L6: released but not given: the child has no story; no key and nothing held: lines, and captions', async (t) => {
  const world = await localWorld(t);
  const { keys, folder, dataDir, desk } = world;
  install(dataDir, 'one', [voicePack(keys, folder)]);
  const lines = await world.takeIn(baseConfig);
  assert.deepEqual(lines.map((l) => l.problem), [NO_KEY_LINE]);
  assert.deepEqual(packs(world.db), []);
  assert.equal(ok(await scene(world.a)).clipsPending, true);
  assert.deepEqual(await world.takeIn(), []);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(voicePack(keys, folder).pack))), [200, null]);
  // Another family's child was never given the lesson: release gave it to nobody.
  const other = await world.otherFamily();
  const stranger = await world.family.ownComputer(world.ben);
  assert.equal(ok(await scene(stranger)).clipsPending, false, 'a child who was given the lesson hears it');
  const notGiven = await (await import('../helpers/lesson-family.mjs')).directFamily(world.db, null, { children: ['Dorothea'], approve: false, bystander: false });
  Object.assign(notGiven.student.env, world.env);
  assert.equal((await notGiven.student.get(`${STORIES}/gears/scene`)).status, 404, 'a child who was not given the lesson has no story');
  assert.ok(other);
});

test('F2-L7: the pack list is summaries, at most 50 a page, filtered or not, newest revision first, with a cursor that works inside one voice', async (t) => {
  const world = await localWorld(t);
  const { db, keys, folder, desk } = world;
  const second = await importStoryLesson(db, { version: 2 });
  for (let revision = 1; revision <= 51; revision += 1) assert.equal(await ingestVoicePack(db, keys.config, voicePack(keys, folder, { revision, take: `take ${revision}` }).pack, revision), null);
  assert.equal(await ingestVoicePack(db, keys.config, voicePack(keys, folder, { storyId: 'crate' }).pack, 60), null);
  assert.equal(await ingestVoicePack(db, keys.config, voicePack(keys, second, { voiceId: 'am_adam' }).pack, 61), null);

  const order = (p) => `${p.version} ${p.storyId} ${p.voiceId} r${p.revision}`;
  const all = [];
  let pages = 0;
  for (let cursor = null, more = true; more; pages += 1) {
    const page = ok(await desk.get(`/api/operator/story-packs${cursor ? `?cursor=${cursor}` : ''}`));
    assert.ok(page.packs.length <= 50);
    assert.deepEqual(page.importProblems, []);
    for (const p of page.packs) { assert.equal('clips' in p, false, 'a summary carries no clip list'); assert.equal(p.clipCount, p.storyId === 'crate' ? 3 : 7); }
    all.push(...page.packs.map(order));
    cursor = page.next ?? null;
    more = cursor !== null;
  }
  assert.equal(pages, 2);
  assert.deepEqual(all, ['1 crate af_heart r1', ...Array.from({ length: 51 }, (_, i) => `1 gears af_heart r${51 - i}`), '2 gears am_adam r1']);

  // Filtered to one lesson version: still 50 and 1, and the page break falls inside one voice's revisions.
  const first = ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=1`));
  assert.equal(first.packs.length, 50);
  assert.deepEqual([order(first.packs[1]), order(first.packs[49])], ['1 gears af_heart r51', '1 gears af_heart r3']);
  const rest = ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=1&cursor=${first.next}`));
  assert.deepEqual(rest.packs.map(order), ['1 gears af_heart r2', '1 gears af_heart r1']);
  assert.equal('next' in rest, false);
  assert.deepEqual(ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=2`)).packs.map(order), ['2 gears am_adam r1']);
  assert.deepEqual(ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=3`)).packs, []);
  assert.deepEqual(ok(await desk.get(`/api/operator/story-packs?lesson=${encodeURIComponent('grade-2/math/none')}&version=1`)), { packs: [], importProblems: [] });

  for (const bad of ['?cursor=abc', '?cursor=', `?cursor=${Buffer.from('[1,2]').toString('base64url')}`, `?cursor=${Buffer.from(JSON.stringify(['x', 1, 'gears', 'af_heart', '1'])).toString('base64url')}`,
    `?lesson=${L}`, '?version=1', `?lesson=${L}&version=0`, `?lesson=${L}&version=1.5`, `?lesson=${L}&version=abc`]) {
    assert.deepEqual(reply(await desk.get(`/api/operator/story-packs${bad}`)), [400, 'invalid_request'], bad);
  }
  // Only the operator.
  assert.deepEqual(reply(await world.parent.get('/api/operator/story-packs')), [401, 'not_signed_in']);
  assert.deepEqual(reply(await world.a.get(one({ version: 1, storyId: 'gears', voiceId: 'af_heart', revision: 1 }))), [401, 'not_signed_in']);

  // The list never touches the clip store; the one-pack reading looks at one pack's clips and no more.
  let looks = 0;
  desk.env.storyMedia = { get: async () => { looks += 1; return null; } };
  ok(await desk.get('/api/operator/story-packs'));
  ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=1`));
  assert.equal(looks, 0);
  const opened = ok(await desk.get(one({ version: 1, storyId: 'gears', voiceId: 'af_heart', revision: 51 })));
  assert.equal(looks, 7);
  assert.deepEqual([opened.pack.revision, opened.pack.clips.length, opened.pack.clipCount, opened.pack.forThisIdentity, opened.store.missingCount], [51, 7, 7, true, 7]);
  assert.deepEqual(opened.store.missing, opened.pack.clips.map((c) => c.clipId));
  // A server with no clip store says that, which is another fact than a missing recording.
  delete desk.env.storyMedia;
  assert.deepEqual(ok(await desk.get(one({ version: 1, storyId: 'crate', voiceId: 'af_heart', revision: 1 }))).store, { available: false });
  assert.deepEqual(reply(await desk.get(one({ version: 1, storyId: 'crate', voiceId: 'af_heart', revision: 2 }))), [404, 'not_found']);
  for (const bad of ['', `?lesson=${L}&version=1&story=gears&voice=af_heart`, `?lesson=${L}&version=1&story=gears&voice=Heart&revision=1`, `?lesson=${L}&version=x&story=gears&voice=af_heart&revision=1`, `?lesson=${L}&version=1&story=GEARS&voice=af_heart&revision=1`, `?lesson=${L}&version=1&story=gears&voice=af_heart&revision=0`]) {
    assert.deepEqual(reply(await desk.get(`/api/operator/story-packs/one${bad}`)), [400, 'invalid_request'], bad);
  }
});

test('F2-L8: a pack made for earlier files of a draft is still listed, and says it is not for the files as they are now', async (t) => {
  const world = await localWorld(t);
  const { db, keys, desk } = world;
  const draft = await importStoryLesson(db, { version: 2 });
  assert.equal(await ingestVoicePack(db, keys.config, voicePack(keys, draft).pack, 5), null);
  const before = ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=2`)).packs;
  assert.deepEqual(before.map((p) => [p.forThisIdentity, p.identity]), [[true, draft.identity]]);
  // The draft is replaced by other files; the story the pack was for is gone from them.
  const replaced = await importStoryLesson(db, { version: 2, changeStories: (stories) => stories.filter((s) => s.id !== 'gears').map((s) => ({ ...s, title: 'TEST STORY: the crate, retold' })) });
  assert.notEqual(replaced.identity, draft.identity);
  const after = ok(await desk.get(`/api/operator/story-packs?lesson=${L}&version=2`)).packs;
  assert.deepEqual(after.map((p) => [p.storyId, p.forThisIdentity, p.identity]), [['gears', false, draft.identity]], 'nothing held is hidden');
  assert.equal(ok(await desk.get(one({ version: 2, storyId: 'gears', voiceId: 'af_heart', revision: 1 }))).pack.forThisIdentity, false);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', { lessonId: LESSON, version: 2, storyId: 'gears', voiceId: 'af_heart', revision: 1 })), [409, 'lesson_changed']);
  const detail = ok(await desk.get(`/api/operator/lessons/${L}/2`)).lesson;
  assert.deepEqual([detail.format, detail.stories], [2, [{ storyId: 'crate', title: 'TEST STORY: the crate, retold' }]]);
});

test('F2-L9: the operator reads a lesson\'s change id, format and stories; the id renews on every write to the row and on no other start; no family reading carries it', async (t) => {
  const world = await localWorld(t);
  const { db, desk, folder, parent, a, ada } = world;
  const listOf = async () => ok(await desk.get('/api/operator/lessons')).lessons;
  const detailOf = async (version = 1) => ok(await desk.get(`/api/operator/lessons/${L}/${version}`)).lesson;
  const first = await detailOf();
  assert.match(first.changeId, /^[A-Za-z0-9_-]{16}$/);
  assert.equal(first.changeId, lessonRow(db).change_id);
  assert.deepEqual((await listOf()).map((l) => [l.version, l.changeId]), [[1, first.changeId]], 'the list carries it too');
  assert.deepEqual([first.format, first.stories], [2, [{ storyId: 'gears', title: 'TEST STORY: the gear cart' }, { storyId: 'crate', title: 'TEST STORY: the crate' }]]);
  assert.equal('format' in (await listOf())[0], false, 'the list does not read each lesson file for it');

  // A draft: imported, imported again unchanged, then with new bytes.
  await importStoryLesson(db, { version: 2 });
  const drafted = (await detailOf(2)).changeId;
  await importStoryLesson(db, { version: 2 });
  assert.equal((await detailOf(2)).changeId, drafted, 'a start that changes nothing leaves it');
  const changed = await importStoryLesson(db, { version: 2, changeLesson: (lesson) => ({ ...lesson, title: 'TEST LESSON version 2, edited' }) });
  const replaced = (await detailOf(2)).changeId;
  assert.notEqual(replaced, drafted, 'new bytes renew it');
  // A recheck: the same files, held as checked by another checker.
  db.sqlite.prepare("UPDATE library_lesson SET checker = 'TEST OLDER CHECKER' WHERE lesson_id = ? AND version = 2").run(LESSON);
  await importStoryLesson(db, { version: 2, changeLesson: (lesson) => ({ ...lesson, title: 'TEST LESSON version 2, edited' }) });
  const rechecked = (await detailOf(2)).changeId;
  assert.notEqual(rechecked, replaced, 'a recheck renews it');
  assert.deepEqual(reply(await release(desk, changed.identity, 2)), [200, null]);
  const released = (await detailOf(2)).changeId;
  assert.notEqual(released, rechecked, 'release renews it');
  assert.deepEqual(reply(await withdraw(desk, 2)), [200, null]);
  assert.notEqual((await detailOf(2)).changeId, released, 'withdrawal renews it');
  assert.deepEqual((await listOf()).map((l) => l.version), [2, 1]);
  for (const l of await listOf()) assert.match(l.changeId, /^[A-Za-z0-9_-]{16}$/);

  // A lesson of the older format says so.
  const old = await storyWorld({ format2: false });
  const plain = ok(await old.desk.get(`/api/operator/lessons/${L}/1`)).lesson;
  assert.deepEqual([plain.format, plain.stories], [1, []]);

  // One lesson's reading reads the lesson's files once, in either format (a lesson without a game here).
  const readsFor = async (w, lessonId, version) => {
    const calls = [];
    const prepare = w.db.prepare.bind(w.db);
    w.db.prepare = (sql) => { if (/\bfrom\s+library_lesson_file\b/i.test(sql)) calls.push(sql); return prepare(sql); };
    try { return { detail: ok(await w.desk.get(`/api/operator/lessons/${lessonId}/${version}`)), calls }; } finally { w.db.prepare = prepare; }
  };
  for (const [w, format] of [[world, 2], [old, 1]]) {
    const { detail, calls } = await readsFor(w, L, 1);
    assert.equal(calls.length, 1, calls.join('\n'));
    assert.deepEqual([detail.lesson.format, detail.lesson.hasGame, detail.files.filter((file) => file.path === 'lesson.json').length], [format, false, 1]);
    assert.ok(detail.files.every((file) => Object.keys(file).join() === 'path,bytes'), 'a file is listed by path and size, without its content');
  }

  // Nothing a parent or a child reads names it, by key or by value.
  const ids = rows(db, 'SELECT change_id FROM library_lesson').map((r) => r.change_id);
  const keysOf = (value) => (value && typeof value === 'object' ? [...(Array.isArray(value) ? [] : Object.keys(value)), ...Object.values(value).flatMap(keysOf)] : []);
  const family = [
    await parent.get('/api/parent/lesson-library'), await parent.get(`/api/parent/lesson-library/${L}/1`), await parent.get(`/api/parent/lesson-library/${L}/1/stories`),
    await parent.get(`/api/parent/children/${ada}/child-lessons`), await parent.get(`/api/parent/children/${ada}/child-lessons/${L}/1/stories`),
    await a.get('/api/student/worksheets'), await a.get(STORIES), await scene(a),
  ];
  let read = 0;
  for (const res of family) {
    if (res.status !== 200) continue;
    read += 1;
    assert.equal(keysOf(res.json).includes('changeId'), false);
    for (const id of ids) assert.equal(textsOf(res.json).includes(id), false);
  }
  assert.ok(read >= 5, `only ${read} family readings answered`);
  assert.equal(folder.identity, first.sha256);
});

test('F2-L10: the real local server starts with a story-media folder it cannot use, says which file, and reports the time of each start step', async (t) => {
  const dataDir = dataFolder(t);
  mkdirSync(path.join(dataDir, 'story-media'));
  writeFileSync(path.join(dataDir, 'story-media', 'installed.json'), '{ TEST: broken');
  const server = await runServer({ args: ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir], env: { GEK_TEST_LESSON_DIR: path.join(dataDir, 'no-lessons'), GEK_TEST_PACK_DIR: path.join(dataDir, 'no-packs'), GEK_TEST_GAME_DIR: path.join(dataDir, 'no-games') } });
  try {
    assert.match(server.output(), /Story recording not taken in: story-media\/installed\.json: it is not JSON; no recording was taken in/);
    assert.deepEqual(Object.keys(server.steps), ['listenMs', 'migrateMs', 'packsMs', 'lessonsMs', 'storyPacksMs', 'gamesMs', 'restMs']);
    for (const ms of Object.values(server.steps)) assert.ok(Number.isInteger(ms) && ms >= 0);
    assert.ok(server.startMs >= Object.values(server.steps).reduce((sum, ms) => sum + ms, 0) - 1);
    assert.equal((await fetch(`${server.apiOrigin}/api/operator/story-packs`)).status, 401, 'the list is the operator\'s alone');
  } finally {
    server.child.kill('SIGTERM');
    await server.exited;
  }
});
