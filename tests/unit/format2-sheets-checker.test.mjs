// The lesson checker's rules for picture sheets, help icons, marks and placed pictures: V1 to V10
// and the forbidden-field scan (tools/lesson/story-sheets.mjs; FORMAT2-SPEC-ELA-VISUALS-WIRING v3,
// sections 3.7, 4.1, 4.5, 5.3, 5.6 and 6.3).
//
// One invented TEST lesson that uses every new field cleanly, then one planted mistake at a time.
// The pictures, their descriptions, anchors and the withheld caption are read from the reviewed
// pack's own manifest, assets/scene-pictures/2-ela-fern-bend-guide/v1. A planted pack is a changed
// copy of that manifest in a temporary folder. No browser, no server, no recording.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseLesson, renderPages } from '../helpers/lesson-fixture.mjs';
import { checkLesson, loadStandards, CHECKER } from '../../tools/lesson/check.mjs';
import { CALM } from '../../tools/lesson/stories.mjs';
import { childCopy } from '../../tools/lesson/story-text.mjs';
import { sheetsOf, marksOf, projectMovableProps } from '../../api/src/stories.js';
import { planMarks, sheetsOnScreen, readIcons } from '../../site/js/story-sheets.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const standards = loadStandards();
const draft = { draftUnheard: true, standards };

const PACK_ID = '2-ela-fern-bend-guide';
const MANIFEST_BYTES = readFileSync(path.join(ROOT, 'assets/scene-pictures', PACK_ID, 'v1/manifest.json'));
const MANIFEST = JSON.parse(MANIFEST_BYTES);
const known = (key) => MANIFEST.pictures[key];
const pic = (key) => ({ key, type: known(key).type, width: known(key).width, height: known(key).height });
const alt = (key) => known(key).alt;
const anchor = (key, name) => {
  const { x, y, slots, stepX } = known(key).anchors[name];
  return slots > 1 ? { on: 'anchor', name, x, y, slots, stepX } : { on: 'anchor', name, x, y, slots };
};
const CAPTION = known('bird-perch').withheld.text;

const pass = (read) => { assert.deepEqual(read.problems, []); return read; };
const refused = (read, rule, message) => {
  assert.equal(read.identity, null, 'an invalid lesson folder was accepted');
  const hit = read.problems.find((p) => p.rule === rule && (!message || message.test(p.message)));
  assert.ok(hit, `expected ${rule}${message ? ` matching ${message}` : ''}, got ${JSON.stringify(read.problems)}`);
};
/** Only this rule speaks: a planted mistake is not also reported under another name. */
const only = (read, rule) => {
  refused(read, rule);
  assert.deepEqual([...new Set(read.problems.map((p) => p.rule))], [rule], JSON.stringify(read.problems));
};

const narr = (clip, text) => ({ clip, text, speaker: 'guide' });
const stage = (description) => ({ backdrop: 'backdrop', layers: ['guideIdle'], description });
const plain = (description) => ({ backdrop: 'backdrop', layers: [], stage: 'plain', description });
const MAP = () => ({ id: 'map', heading: 'Map', picture: pic('paths'), equivalent: alt('paths') });
const GLOSSARY = () => ({ id: 'glossary', heading: 'Glossary', lines: ['Arch. A frame with a rounded top over a path.', 'Bark. The outside layer of a tree.', 'Path. A way to walk from place to place.'] });
const GRAPH = () => ({ id: 'graph', heading: 'Graph', picture: pic('trips'), equivalent: alt('trips') });
const desk = () => ({ ...stage('Three sheets lie on the desk, the same size, in this order: Map, Glossary, Graph.'), sheets: [MAP(), GLOSSARY(), GRAPH()] });
const icons = () => ['map', 'glossary', 'graph'].map((sheet) => ({ sheet, picture: pic(`icon-${sheet}`), equivalent: alt(`icon-${sheet}`) }));
const props = (movableItems, spots, marks) => ({
  interactionMode: 'inventory-transfer', operations: ['move'], movableItems, spots, marks,
  accessibleView: { announceMode: 'neutral-action-only', neverAnnounceTotals: true },
});
const POINTER = () => [{ id: 'pointer', label: 'Pointer', kind: 'piece' }];
const spot = (id, label, capacity = 1) => ({ id, label, capacity });

function scenes() {
  const ask = (i, text, questionId, art, miss) => ({ id: `scene-${i}`, art, narration: narr(`scene-${i}`, text), action: { kind: 'question', questionId }, miss: { narration: narr(`scene-${i}-hint`, 'Take another look at the desk.'), labels: null, ...miss } });
  return [
    { id: 'scene-1', art: stage('A guide stands beside a tidy wooden desk.'), narration: narr('scene-1', 'Come over to the desk.'), action: { kind: 'tap', label: 'Walk over' } },
    ask(2, 'A visitor has a question for the desk.', 'story-helper', desk(), {
      art: { ...stage('All three helpers wait on the desk for this question.'), icons: icons() },
      pictureAfterMiss: 'All three helpers stay on the desk, the same size.',
      pictureThatStays: 'All three helpers stay, each with a small picture of its job.',
      childCanMove: 'The question, next to a helper.',
      ...props([{ id: 'question', label: 'Visitor question', kind: 'note' }],
        [spot('map', 'Map spot'), spot('glossary', 'Glossary spot'), spot('graph', 'Graph spot')],
        ['map', 'glossary', 'graph'].map((id) => ({ spot: id, sheet: id, target: { on: 'heading' } }))),
    }),
    ask(3, 'The visitor points at one word.', 'story-meaning', desk(), {
      art: stage('The glossary waits on the desk with the map and the graph.'),
      pictureAfterMiss: 'The glossary stays on the desk, and the choices wait below.',
      pictureThatStays: 'The glossary stays, with its three entries.',
      childCanMove: 'The pointer, onto a glossary entry.',
      ...props(POINTER(), [spot('arch', 'Arch entry'), spot('bark', 'Bark entry'), spot('path', 'Path entry')],
        ['arch', 'bark', 'path'].map((id, index) => ({ spot: id, sheet: 'glossary', target: { on: 'line', index } }))),
    }),
    ask(4, 'A new picture is on the desk.', 'story-covered',
      { ...plain('One picture lies on the desk with a strip over its words.'), sheets: [{ id: 'bird', picture: pic('bird-perch'), equivalent: alt('bird-perch'), covered: true }] }, {
        art: { backdrop: 'backdrop', layers: [], description: 'The picture waits on the desk with its strip in place.' },
        pictureAfterMiss: 'The picture stays, and the choices wait below.',
        pictureThatStays: 'The picture stays, just as it was.',
        childCanMove: 'The pointer, on the picture.',
        ...props(POINTER(), [spot('head', 'Head spot'), spot('tail', 'Tail spot'), spot('arch', 'Arch spot')],
          ['head', 'tail', 'arch'].map((name) => ({ spot: name, sheet: 'bird', target: anchor('bird-perch', name) }))),
      }),
    ask(5, 'Now the strip is gone.', 'story-reveal',
      { ...plain('The same picture lies on the desk, and now its words show.'), sheets: [{ id: 'bird', picture: pic('bird-perch'), equivalent: alt('bird-perch'), caption: CAPTION }] }, {
        art: { backdrop: 'backdrop', layers: [], description: 'The picture and its words wait on the desk.' },
        pictureAfterMiss: 'The picture and the words under it stay, and the choices wait below.',
        pictureThatStays: 'The picture stays, with its words under it.',
        childCanMove: 'The pointer, on the picture or on the words.',
        ...props(POINTER(), [spot('picture', 'Picture spot'), spot('words', 'Words spot')],
          [{ spot: 'picture', sheet: 'bird', target: { on: 'picture' } }, { spot: 'words', sheet: 'bird', target: { on: 'caption' } }]),
      }),
    ask(6, 'One more sheet is left.', 'story-rows',
      { ...stage('One graph lies on the desk by itself.'), sheets: [{ id: 'graph', picture: pic('trips'), equivalent: alt('trips') }] }, {
        art: stage('The graph waits on the desk with all of its rows.'),
        pictureAfterMiss: 'The graph stays, with its moss row and its bark row.',
        pictureThatStays: 'The graph stays, with its rows and its scale.',
        childCanMove: 'Counters, onto the rows.',
        ...props([1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: `counter-${n}`, label: `Counter ${n}`, kind: 'piece' })),
          [spot('moss', 'Moss row', 4), spot('bark', 'Bark row', 4)],
          [{ spot: 'moss', sheet: 'graph', target: anchor('trips', 'moss-row') }, { spot: 'bark', sheet: 'graph', target: anchor('trips', 'bark-row') }]),
      }),
    { id: 'scene-7', art: stage('The guide waves beside the tidy desk.'), narration: narr('scene-7', 'You used a text feature!'), action: { kind: 'continue', label: 'Go to practice' } },
  ];
}
const choose = (id, prompt, labels) => ({ id, type: 'choose-one', prompt, data: { options: labels.map((label, i) => ({ id: 'abc'[i], label })) } });
const QUESTIONS = () => [
  [choose('story-helper', 'A visitor asks how to get from the gate to the arch. Which helper fits?', ['Map', 'Glossary', 'Graph']), 'a'],
  [choose('story-meaning', 'What does arch mean here?', ['A frame with a rounded top over a path', 'The outside layer of a tree', 'A way to walk from place to place']), 'a'],
  [choose('story-covered', 'Look at the bird panel. What does the picture show?', ['The bird holds one short twig in its beak.', 'The bird holds two long stems in its beak.', 'The bird holds a round seed in its beak.']), 'b'],
  [choose('story-reveal', 'Read the words under the bird picture. What new time detail do they add?', ['At dawn', 'At noon', 'At sunset']), 'a'],
  [{ id: 'story-rows', type: 'number-entry', prompt: 'How many more trips did bark come on than moss?', data: { maxDigits: 2 } }, { is: 1 }],
];
const PASSAGE = 'Title: River Otters\nMap: A star marks the otter den.\nGraph: Otters Seen Each Day. Monday, 2. Tuesday, 4. Wednesday, 1.';

/**
 * The clean TEST lesson in a temporary folder, after `change`. `pack`, when given, changes a copy of
 * the real manifest, which the check then reads in place of the real one; the lesson's pin follows
 * the copy's hash unless `repin` is false.
 */
function fixture(t, change = () => {}, { pack = null, repin = true } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-sheets-checker-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'v3');
  const f = baseLesson();
  const { lesson: l, key: k } = f;
  const original = structuredClone(l);
  original.teaching.goal[0].text = 'before '.repeat(300);
  delete l.themeExempt;
  delete l.video;
  l.theme = { themeId: 'robots-and-inventors', version: 1, manifestSha256: sha(readFileSync(path.join(ROOT, 'assets/themes/robots-and-inventors/v1/theme.json'))) };
  l.format = k.format = 2;
  l.version = k.version = 3;
  l.cartoon = null;
  let options = draft;
  let manifestBytes = MANIFEST_BYTES;
  if (pack) {
    const copy = structuredClone(MANIFEST);
    pack(copy);
    manifestBytes = Buffer.from(JSON.stringify(copy, null, 2));
    mkdirSync(path.join(root, 'packs', PACK_ID, 'v1'), { recursive: true });
    writeFileSync(path.join(root, 'packs', PACK_ID, 'v1/manifest.json'), manifestBytes);
    options = { ...draft, scenePictures: path.join(root, 'packs') };
  }
  l.scenePictures = { packId: PACK_ID, version: 1, manifestSha256: sha(repin ? manifestBytes : MANIFEST_BYTES), protected: ['bird-perch'] };
  const covers = [...Object.values(l.worksheet).flat(), 'check-pool', 'c-m1', 'c-w1', 'c-f1'];
  l.teaching = {
    goal: [{ id: 'goal', kind: 'text', text: 'Use the parts of a page.' }],
    teach: [{ id: 'idea', kind: 'text', text: 'A page has helpers.', covers },
      { id: 'w-page', kind: 'passage', text: PASSAGE, pictures: [{ picture: pic('otter-graph'), equivalent: alt('otter-graph'), dataIn: { block: 'w-page', line: 2 } }] }],
    worked: [{ id: 'w-graph', kind: 'step', text: 'Bats in the Cave: May, 6. June, 4. July, 9. July had the most.', pictures: [{ picture: pic('bat-graph'), equivalent: alt('bat-graph'), dataIn: { block: 'w-graph' } }] }],
  };
  const story = { id: 'desk', title: 'The field guide desk', skill: 'TEST skill', namedIdea: 'text feature', scenes: scenes(), grownupTip: 'Ask which helper your child used.', calmLine: narr('calm', CALM) };
  l.stories = [story];
  const q = {};
  for (const [question, answer] of QUESTIONS()) {
    q[question.id] = question;
    l.questions.push(question);
    k.entries[question.id] = { answer, explanation: 'TEST explanation for the grown-up.' };
  }
  const [, helper, meaning, covered, reveal, rows] = story.scenes;
  change({ l, k, story, q, original, helper, meaning, covered, reveal, rows, page: l.teaching.teach[1], graphStep: l.teaching.worked[0] });
  Object.assign(original, { lessonId: l.lessonId, grade: l.grade, subject: l.subject, version: 2 });
  mkdirSync(path.join(root, 'v2'));
  writeFileSync(path.join(root, 'v2/lesson.json'), JSON.stringify(original));
  mkdirSync(path.join(dir, 'print'), { recursive: true });
  for (const [name, value] of Object.entries({ 'lesson.json': JSON.stringify(l), 'key.json': JSON.stringify(k), ...renderPages(f) })) writeFileSync(path.join(dir, name), value);
  return { dir, l, check: (more = {}) => checkLesson(dir, { ...options, ...more }) };
}

test('the checker is gek-lesson-check/6: one raise for the props rules and the sheet rules together', () => {
  assert.equal(CHECKER, 'gek-lesson-check/6');
});

test('a lesson that uses every new field cleanly passes, and a second check gives the same identity', (t) => {
  const { check } = fixture(t);
  const read = pass(check());
  assert.equal(pass(check()).identity, read.identity);
});

test('what the checker passes, the server sends whole and the page draws', (t) => {
  const { l, check } = fixture(t);
  pass(check());
  let marked = 0;
  for (const scene of l.stories[0].scenes) {
    const { sheets = [], stage: plainStage } = scene.art;
    assert.deepEqual(sheetsOf(scene.art), { ...(plainStage ? { stage: 'plain' } : {}), ...(sheets.length ? { sheets } : {}) }, `${scene.id}: the server drops nothing of the scene's sheets`);
    if (!scene.miss) continue;
    const help = sheetsOf(scene.miss.art, { help: true, misses: 2 });
    assert.deepEqual(help, scene.miss.art.icons ? { icons: scene.miss.art.icons } : {}, `${scene.id}: the server drops nothing of the help icons`);
    assert.deepEqual(marksOf(scene.miss), scene.miss.marks, `${scene.id}: the server drops no mark`);
    const onScreen = sheetsOnScreen(scene.art, scene.miss.art, l.scenePictures);
    if (help.icons) assert.equal(readIcons(help, onScreen, l.scenePictures).length, help.icons.length, `${scene.id}: the page keeps every icon`);
    const plan = planMarks(onScreen, marksOf(scene.miss), projectMovableProps(scene.miss));
    assert.ok(plan, `${scene.id}: the page has a place for every mark`);
    assert.equal(plan.length, scene.miss.spots.length);
    marked += plan.length;
  }
  assert.equal(marked, 13);
});

test('backward compatibility: the 6 committed Format 2 v3 lessons still pass --draft-unheard', () => {
  for (const rel of ['grade-2/ela/m3-l01', 'grade-2/math/m1-l01', 'grade-2/math/m2-l01', 'grade-2/math/m2-l04', 'grade-2/math/m3-l05', 'grade-2/math/m4-l03']) {
    const read = checkLesson(path.join(ROOT, 'content/lessons', rel, 'v3'), { ...draft, baseline: path.join(ROOT, 'content/lessons', rel, 'v2') });
    assert.deepEqual(read.problems, [], rel);
  }
});

test('a lesson with text cards and no pack needs no pin; a picture without a pin is refused (V2)', (t) => {
  const cards = ({ l, helper, meaning, covered, reveal, rows, page, graphStep }) => {
    delete l.scenePictures;
    delete page.pictures;
    delete graphStep.pictures;
    for (const scene of [helper, meaning, covered, reveal, rows]) {
      scene.art = { ...stage(scene.art.description), sheets: [GLOSSARY()] };
      scene.miss.art = stage(scene.miss.art.description);
      for (const name of ['movableItems', 'spots', 'marks', 'interactionMode', 'operations', 'accessibleView']) delete scene.miss[name];
    }
  };
  pass(fixture(t, cards).check());
  only(fixture(t, (f) => { cards(f); f.helper.art.sheets = [MAP()]; }).check(), 'V2');
});

// One planted mistake in each row: [rule, what was planted, the change, the pack change if any].
const cases = [
  // V1: the pin and the pack.
  ['V1', 'no manifestSha256 in the pin', ({ l }) => { delete l.scenePictures.manifestSha256; }, null, /is missing/],
  ['V1', 'no packId in the pin', ({ l }) => { delete l.scenePictures.packId; }, null, /is missing/],
  ['V1', 'no version in the pin', ({ l }) => { delete l.scenePictures.version; }, null, /is missing/],
  ['V1', 'a fifth field in the pin', ({ l }) => { l.scenePictures.latest = true; }],
  ['V1', 'the pin is a text', ({ l }) => { l.scenePictures = 'latest'; }],
  ['V1', 'a version that is not a whole number', ({ l }) => { l.scenePictures.version = 'latest'; }, null, /exact packId/],
  ['V1', 'a hash that is not the manifest\'s', ({ l }) => { l.scenePictures.manifestSha256 = '0'.repeat(64); }],
  ['V1', 'a pack version that is not on this computer', ({ l }) => { l.scenePictures.version = 2; }, null, /cannot read/],
  ['V1', 'a pack id that climbs out of the folder', ({ l }) => { l.scenePictures.packId = '../themes'; }, null, /exact packId/],
  ['V1', 'protected names a key the pack does not hold', ({ l }) => { l.scenePictures.protected = ['bird-nest']; }],
  ['V1', 'protected is an empty list', ({ l }) => { l.scenePictures.protected = []; }],
  ['V1', 'protected lists five keys', ({ l }) => { l.scenePictures.protected = ['bird-perch', 'perch-line', 'paths', 'trips', 'basket']; }],
  ['V1', 'protected names one key twice', ({ l }) => { l.scenePictures.protected = ['bird-perch', 'bird-perch']; }],
  // V2: a picture against the pack.
  ['V2', 'a sheet picture the pack does not hold', ({ helper }) => { helper.art.sheets[0].picture.key = 'paths-two'; }],
  ['V2', 'a width that is not the pack\'s', ({ helper }) => { helper.art.sheets[0].picture.width = 321; }],
  ['V2', 'a height that is not the pack\'s', ({ helper }) => { helper.art.sheets[0].picture.height = 300; }],
  ['V2', 'a type that is not the pack\'s', ({ helper }) => { helper.art.sheets[0].picture.type = 'webp'; }],
  ['V2', 'a type the page never draws', ({ helper }) => { helper.art.sheets[0].picture.type = 'png'; }, null, /exactly key, type/],
  ['V2', 'a picture with a fifth field', ({ helper }) => { helper.art.sheets[0].picture.src = 'paths.svg'; }],
  ['V2', 'a picture given as its key alone', ({ helper }) => { helper.art.sheets[0].picture = 'paths'; }],
  ['V2', 'an icon shown as a sheet', ({ rows }) => { rows.art.sheets[0] = { id: 'graph', picture: pic('icon-graph'), equivalent: alt('icon-graph') }; rows.miss.marks = [{ spot: 'moss', sheet: 'graph', target: { on: 'picture' } }]; rows.miss.spots = [spot('moss', 'Moss row', 1)]; }],
  ['V2', 'a help icon that is a map, not an icon', ({ helper }) => { helper.miss.art.icons[0] = { sheet: 'map', picture: pic('otter-map'), equivalent: alt('otter-map') }; }],
  ['V2', 'a help icon the pack does not hold', ({ helper }) => { helper.miss.art.icons[0].picture.key = 'icon-compass'; }],
  ['V2', 'a placed picture the pack does not hold', ({ graphStep }) => { graphStep.pictures[0].picture.key = 'bat-chart'; }],
  // V3: the words of a picture.
  ['V3', 'one character changed in a sheet\'s equivalent', ({ helper }) => { helper.art.sheets[0].equivalent = alt('paths').replace('north', 'North'); }],
  ['V3', 'a full stop dropped from a sheet\'s equivalent', ({ helper }) => { helper.art.sheets[0].equivalent = alt('paths').slice(0, -1); }],
  ['V3', 'a picture sheet with no equivalent', ({ helper }) => { delete helper.art.sheets[0].equivalent; }, null, /needs its words/],
  ['V3', 'another picture\'s words on a sheet', ({ helper }) => { helper.art.sheets[0].equivalent = alt('otter-map'); }],
  ['V3', 'an icon described in the lesson\'s own words', ({ helper }) => { helper.miss.art.icons[0].equivalent = 'A small picture of a map.'; }],
  ['V3', 'an equivalent that is a number', ({ helper }) => { helper.miss.art.icons[0].equivalent = 7; }, null, /5 to 600/],
  ['V3', 'a placed picture with changed words', ({ graphStep }) => { graphStep.pictures[0].equivalent += ' May has 6.'; }],
  // V4: the sheets of one scene.
  ['V4', 'four sheets', ({ helper }) => { helper.art.sheets.push({ id: 'extra', heading: 'Extra', lines: ['One more card.'] }); }],
  ['V4', 'an empty list of sheets', ({ meaning }) => { meaning.art.sheets = []; meaning.miss.marks = undefined; delete meaning.miss.marks; }],
  ['V4', 'sheets that is not a list', ({ helper }) => { helper.art.sheets = { map: MAP() }; }],
  ['V4', 'two sheets with one id', ({ helper }) => { helper.art.sheets[1].id = 'map'; }],
  ['V4', 'an id with a capital letter', ({ helper }) => { helper.art.sheets[1].id = 'Glossary'; }],
  ['V4', 'a sheet with neither a picture nor lines', ({ helper }) => { delete helper.art.sheets[1].lines; }],
  ['V4', 'a sheet with a picture and lines', ({ helper }) => { helper.art.sheets[0].lines = ['A line under the map.']; }],
  ['V4', 'two picture sheets, one with no heading', ({ helper }) => { delete helper.art.sheets[2].heading; }],
  ['V4', 'a heading of 25 characters', ({ helper }) => { helper.art.sheets[1].heading = 'G'.repeat(25); }],
  ['V4', 'seven lines on a card', ({ helper }) => { helper.art.sheets[1].lines = [1, 2, 3, 4, 5, 6, 7].map((n) => `Card line number ${n}.`); }],
  ['V4', 'a line of 121 characters', ({ helper }) => { helper.art.sheets[1].lines[0] = 'a'.repeat(121); }],
  ['V4', 'a line that is an object', ({ helper }) => { helper.art.sheets[1].lines[0] = { text: 'Arch.' }; }],
  ['V4', 'a caption of 121 characters', ({ helper }) => { helper.art.sheets[0].caption = 'c'.repeat(121); }],
  ['V4', 'a caption on a text card', ({ helper }) => { helper.art.sheets[1].caption = 'Words from the desk.'; }],
  ['V4', 'covered on a text card', ({ helper }) => { helper.art.sheets[1].covered = true; }],
  ['V4', 'covered: false', ({ covered }) => { covered.art.sheets[0].covered = false; }],
  ['V4', 'covered: "yes"', ({ covered }) => { covered.art.sheets[0].covered = 'yes'; }],
  ['V4', 'a field the format does not have', ({ helper }) => { helper.art.sheets[0].longDesc = 'A longer description for adults.'; }],
  ['V4', 'more than three sheets in help art', ({ helper }) => { helper.miss.art.sheets = [1, 2, 3, 4].map((n) => ({ id: `card-${n}`, lines: [`Help card number ${n}.`] })); helper.miss.art.icons = undefined; delete helper.miss.art.icons; }],
  ['V4', 'a placed picture on a block with no text', ({ l, graphStep }) => { l.teaching.goal.push({ id: 'points', kind: 'list', items: ['One point.'], pictures: graphStep.pictures }); delete graphStep.pictures; }],
  ['V4', 'four pictures on one block', ({ graphStep }) => { graphStep.pictures = ['bat-graph', 'bat-map', 'bat-roost-photo', 'bat-ears-illustration'].map((key) => ({ picture: pic(key), equivalent: alt(key) })); }],
  // V5: one printed source, one place.
  ['V5', 'the description repeats a glossary line', ({ meaning }) => { meaning.art.description += ' Bark. The outside layer of a tree.'; }],
  ['V5', 'the description repeats one sentence of a glossary line inside a sentence', ({ meaning }) => { meaning.art.description = 'The card says a way to walk from place to place, and two more things.'; }],
  ['V5', 'the help description repeats the scene\'s description', ({ meaning }) => { meaning.miss.art.description = meaning.art.description; }],
  ['V5', 'a help cue repeats the help description', ({ meaning }) => { meaning.miss.pictureAfterMiss = meaning.miss.art.description; }],
  ['V5', 'two help cues say the same sentence', ({ meaning }) => { meaning.miss.pictureThatStays = meaning.miss.pictureAfterMiss; }],
  ['V5', 'the description repeats the picture\'s words', ({ helper }) => { helper.art.description += ` ${alt('paths')}`; }],
  ['V5', 'the question repeats a caption', ({ rows, q }) => { rows.art.sheets[0].caption = 'Trips on one spring day.'; q['story-rows'].prompt = 'Trips on one spring day. How many more trips did bark come on than moss?'; }],
  ['V5', 'help art repeats the scene\'s own card', ({ meaning }) => { meaning.miss.art.sheets = [GLOSSARY()]; }],
  ['V5', 'a card repeats a line of another card', ({ helper }) => { helper.art.sheets[0] = { id: 'map', heading: 'Map', lines: ['Path. A way to walk from place to place.'] }; helper.miss.art.icons.shift(); }],
  ['V5', 'the same picture on two sheets', ({ helper }) => { helper.art.sheets[2] = { ...MAP(), id: 'graph', heading: 'Graph' }; }],
  ['V5', 'one choice repeats a glossary line and the others do not', ({ q }) => { q['story-meaning'].data.options[1].label = 'The skin of a tree'; }],
  ['V5', 'the choices repeat the glossary lines out of order', ({ q }) => { q['story-meaning'].data.options.reverse(); }],
  ['V5', 'a choice repeats a caption', ({ rows, q, k }) => { rows.art.sheets[0].caption = 'Trips on one spring day.'; q['story-rows'] = Object.assign(q['story-rows'], choose('story-rows', 'Which row is longer, moss or bark?', ['Moss', 'Bark', 'Trips on one spring day.'])); k.entries['story-rows'].answer = 'b'; }],
  ['V5', 'a choice repeats the picture\'s words', ({ q }) => { q['story-covered'].data.options[1].label = 'Two long yellow stems cross between the tips of its beak.'; }],
  ['V5', 'a picture placed twice on one block', ({ graphStep }) => { graphStep.pictures.push(structuredClone(graphStep.pictures[0])); }],
  // V6: the covered picture and its caption.
  ['V6', 'covered with a caption', ({ covered }) => { covered.art.sheets[0].caption = CAPTION; }, null, /never both/],
  ['V6', 'a caption on the covered scene', ({ covered }) => { delete covered.art.sheets[0].covered; covered.art.sheets[0].caption = CAPTION; }],
  ['V6', 'a different caption', ({ reveal }) => { reveal.art.sheets[0].caption = 'A wren brings dry grass to the arch at noon.'; }],
  ['V6', 'the caption with its full stop gone', ({ reveal }) => { reveal.art.sheets[0].caption = CAPTION.slice(0, -1); }],
  ['V6', 'the caption on perch-line in a second scene (the family count)', ({ rows }) => { rows.art = { ...plain(rows.art.description), sheets: [{ id: 'graph', picture: pic('perch-line'), equivalent: alt('perch-line'), caption: CAPTION }] }; rows.miss.art.layers = []; rows.miss.marks = [{ spot: 'moss', sheet: 'graph', target: { on: 'picture' } }]; rows.miss.spots = [spot('moss', 'Moss row', 1)]; }, null, /2 scenes show/],
  ['V6', 'no scene reveals the caption', ({ reveal }) => { delete reveal.art.sheets[0].caption; reveal.art.sheets[0].covered = true; reveal.miss.marks[1] = { spot: 'words', sheet: 'bird', target: anchor('bird-perch', 'head') }; reveal.miss.marks[0].target = anchor('bird-perch', 'tail'); }, null, /no scene shows/],
  ['V6', 'a different valid pack picture, paths, swapped into the covered scene with no cover', ({ covered }) => { covered.art.sheets[0] = { id: 'bird', picture: pic('paths'), equivalent: alt('paths') }; covered.miss.marks = covered.miss.marks.map((m) => ({ ...m, target: { on: 'picture' } })).slice(0, 1); covered.miss.spots = covered.miss.spots.slice(0, 1); }, null, /directly before the reveal/],
  ['V6', 'the covered scene\'s sheet removed', ({ covered }) => { delete covered.art.sheets; delete covered.miss.marks; }, null, /directly before the reveal/],
  ['V6', 'the cover removed from the covered scene', ({ covered }) => { delete covered.art.sheets[0].covered; }, null, /show it covered/],
  ['V6', 'perch-line, covered, before a bird-perch reveal', ({ covered }) => { covered.art.sheets[0] = { id: 'bird', picture: pic('perch-line'), equivalent: alt('perch-line'), covered: true }; covered.miss.marks = covered.miss.marks.map((m) => ({ ...m, target: anchor('perch-line', m.target.name) })); }, null, /directly before the reveal/],
  ['V6', 'a second sheet beside the covered picture', ({ covered }) => { covered.art.sheets.push({ id: 'note', lines: ['A card beside the picture.'] }); }, null, /directly before the reveal/],
  ['V6', 'a second sheet beside the reveal', ({ reveal }) => { reveal.art.sheets[0].heading = 'Bird'; reveal.art.sheets.push({ id: 'note', heading: 'Note', lines: ['A card beside the picture.'] }); }, null, /directly before the reveal/],
  ['V6', 'the reveal with nothing covered before it', ({ story, covered, reveal }) => { story.scenes[3] = reveal; story.scenes[4] = covered; for (const [i, scene] of [[3, reveal], [4, covered]]) { scene.id = `scene-${i + 1}`; scene.narration.clip = `scene-${i + 1}`; scene.miss.narration.clip = `scene-${i + 1}-hint`; } }, null, /directly before the reveal/],
  ['V6', 'withheld removed from perch-line only', () => {}, (m) => { delete m.pictures['perch-line'].withheld; }],
  ['V6', 'withheld removed from both drawings, with the manifest hash and the pin updated to match', () => {}, (m) => { delete m.pictures['bird-perch'].withheld; delete m.pictures['perch-line'].withheld; }],
  ['V6', 'perch-line given different withheld words', () => {}, (m) => { m.pictures['perch-line'].withheld.words = ['wren']; }],
  ['V6', 'withheld removed from perch-line, and the lesson no longer lists the family', ({ l }) => { delete l.scenePictures.protected; }, (m) => { delete m.pictures['perch-line'].withheld; }],
  ['V6', 'covered on a picture that is not protected', ({ rows }) => { rows.art.sheets[0].covered = true; }],
  ['V6', 'help art with its own sheets in the covered scene', ({ covered }) => { covered.miss.art.sheets = [{ id: 'card', lines: ['A card for help.'] }]; covered.miss.marks = [{ spot: 'head', sheet: 'card', target: { on: 'line', index: 0 } }]; covered.miss.spots = covered.miss.spots.slice(0, 1); }, null, /no sheets of its own/],
  ['V6', 'the protected picture shown by help', ({ rows }) => { rows.miss.art.sheets = [{ id: 'graph', picture: pic('bird-perch'), equivalent: alt('bird-perch'), covered: true }]; rows.miss.marks = [{ spot: 'moss', sheet: 'graph', target: { on: 'picture' } }]; rows.miss.spots = [spot('moss', 'Moss row', 1)]; }, null, /never shown by help/],
  ['V6', '"at dawn" added to the covered scene\'s hint', ({ covered }) => { covered.miss.narration.text = 'Think about what happens at dawn.'; }],
  ['V6', '"at dawn" in the covered question\'s own hint', ({ q }) => { q['story-covered'].hint = 'Think about what happens at dawn.'; }],
  ['V6', '"wren" added to a spot label', ({ covered }) => { covered.miss.spots[0].label = 'Wren head spot'; }],
  ['V6', '"grass" in a choice of the covered question', ({ q }) => { q['story-covered'].data.options[1].label = 'The bird holds two long grass stems in its beak.'; }],
  ['V6', '"Dawn" with a capital and a comma in the covered scene\'s narration', ({ covered }) => { covered.narration.text = 'Dawn, and a new picture is on the desk.'; }],
  ['V6', 'a withheld word only in the spoken form', ({ covered }) => { covered.narration.spoken = 'A new picture from the morning is on the desk.'; }],
  ['V6', 'a withheld word in a piece label', ({ covered }) => { covered.miss.movableItems[0].label = 'Sunrise pointer'; }],
  ['V6', 'a withheld word in the story\'s grown-up tip', ({ story }) => { story.grownupTip = 'Ask what the wren carries.'; }],
  ['V6', 'a withheld word in a help cue of the covered scene', ({ covered }) => { covered.miss.childCanMove = 'The pointer, on the grass.'; }],
  ['V6', 'the caption sentence also in the grown-up tip', ({ story }) => { story.grownupTip = `The words say: ${CAPTION}`; }],
  ['V6', 'the caption sentence also in the reveal\'s hint', ({ q }) => { q['story-reveal'].hint = `The words say: ${CAPTION}`; }, null, /2 times/],
  ['V6', 'the withheld caption as a glossary line', ({ helper }) => { helper.art.sheets[1].lines[2] = CAPTION; }, null, /holds the withheld caption/],
  ['V6', 'the withheld caption under another picture', ({ rows }) => { rows.art.sheets[0].caption = CAPTION; }, null, /holds the withheld caption/],
  ['V6', 'the protected picture on a teaching block', ({ graphStep }) => { graphStep.pictures = [{ picture: pic('bird-perch'), equivalent: alt('bird-perch') }]; }],
  // V7: what only help may hold, and where a mark may sit.
  ['V7', 'icons in a scene\'s own art', ({ helper }) => { helper.art.icons = icons(); }],
  ['V7', 'an icon on a sheet that is not on screen', ({ helper }) => { helper.miss.art.icons[0].sheet = 'cover'; }],
  ['V7', 'two icons on one sheet', ({ helper }) => { helper.miss.art.icons[1].sheet = 'map'; }],
  ['V7', 'four icons', ({ helper }) => { helper.miss.art.icons.push({ sheet: 'map', picture: pic('icon-title'), equivalent: alt('icon-title') }); }, null, /1 to 3 icons/],
  ['V7', 'an icon with a fourth field', ({ helper }) => { helper.miss.art.icons[0].size = 40; }],
  ['V7', 'icons with no sheet on screen', ({ helper }) => { delete helper.art.sheets; delete helper.miss.marks; }],
  ['V7', 'marks on the scene', ({ helper }) => { helper.marks = helper.miss.marks; }],
  ['V7', 'marks on the scene\'s art', ({ helper }) => { helper.art.marks = helper.miss.marks; }],
  ['V7', 'marks on the help art', ({ helper }) => { helper.miss.art.marks = helper.miss.marks; }],
  ['V7', 'marks on the story', ({ story, helper }) => { story.marks = helper.miss.marks; }],
  ['V7', 'marks with no pieces and no spots', ({ helper }) => { for (const name of ['movableItems', 'spots', 'interactionMode', 'operations', 'accessibleView']) delete helper.miss[name]; }, null, /need movableItems and spots/],
  ['V7', 'nine marks', ({ helper }) => { helper.miss.marks = Array.from({ length: 9 }, () => structuredClone(helper.miss.marks[0])); }, null, /1 to 8 marks/],
  ['V7', 'an empty list of marks', ({ helper }) => { helper.miss.marks = []; }, null, /1 to 8 marks/],
  ['V7', 'a mark with a fourth field', ({ helper }) => { helper.miss.marks[0].first = true; }],
  ['V7', 'a mark that names no such spot', ({ helper }) => { helper.miss.marks[0].spot = 'desk'; }],
  ['V7', 'a mark that names no such sheet', ({ helper }) => { helper.miss.marks[0].sheet = 'cover'; }],
  ['V7', 'a target of an unknown kind', ({ helper }) => { helper.miss.marks[0].target = { on: 'corner' }; }],
  ['V7', 'a heading target with a field it does not take', ({ helper }) => { helper.miss.marks[0].target.index = 0; }],
  ['V7', 'a heading target on a sheet with no heading', ({ rows }) => { rows.miss.marks[0].target = { on: 'heading' }; rows.miss.spots[0].capacity = 1; }],
  ['V7', 'a line target past the last line', ({ meaning }) => { meaning.miss.marks[2].target.index = 3; }],
  ['V7', 'a line target with no index', ({ meaning }) => { delete meaning.miss.marks[2].target.index; }, null, /needs index/],
  ['V7', 'a line target on a picture sheet', ({ meaning }) => { meaning.miss.marks[2].sheet = 'map'; }],
  ['V7', 'a picture target on a text card', ({ meaning }) => { meaning.miss.marks[2].target = { on: 'picture' }; }],
  ['V7', 'a caption mark in the covered scene', ({ covered }) => { covered.miss.marks[0].target = { on: 'caption' }; }],
  ['V7', 'a caption target on a picture with no caption', ({ rows }) => { rows.miss.marks[0].target = { on: 'caption' }; rows.miss.spots[0].capacity = 1; }],
  ['V7', 'an anchor the picture does not have', ({ covered }) => { covered.miss.marks[0].target.name = 'beak'; }],
  ['V7', 'an anchor\'s x moved', ({ covered }) => { covered.miss.marks[0].target.x = 0.5; }],
  ['V7', 'an anchor\'s y moved', ({ rows }) => { rows.miss.marks[0].target.y = 0.5; }],
  ['V7', 'an anchor\'s step changed', ({ rows }) => { rows.miss.marks[0].target.stepX = 0.2; }],
  ['V7', 'an anchor given fewer places than the pack gives it', ({ rows }) => { rows.miss.marks[0].target.slots = 2; rows.miss.spots[0].capacity = 2; }],
  ['V7', 'a step on an anchor that holds one piece', ({ covered }) => { covered.miss.marks[0].target.stepX = 0.144; }],
  ['V7', 'an anchor whose x is a text', ({ covered }) => { covered.miss.marks[0].target.x = '0.87'; }, null, /an anchor target is name/],
  ['V7', 'an anchor target on a text card', ({ meaning }) => { meaning.miss.marks[2].target = anchor('trips', 'scale'); }, null, /no picture to hold an anchor/],
  ['V7', 'the numbers of another picture\'s anchor', ({ covered }) => { covered.miss.marks[0].target = anchor('perch-line', 'head'); }],
  ['V7', 'a spot that takes more pieces than its target holds', ({ helper }) => { helper.miss.movableItems.push({ id: 'second', label: 'Second question', kind: 'note' }); helper.miss.spots[0].capacity = 2; }],
  ['V7', 'capacities of 5 on a row of four', ({ rows }) => { rows.miss.spots[0].capacity = 5; }],
  ['V7', 'two marks on one target', ({ helper }) => { helper.miss.marks[1].sheet = 'map'; }],
  ['V7', 'a spot with no mark', ({ helper }) => { helper.miss.marks.pop(); }],
  ['V7', 'a spot with two marks', ({ helper }) => { helper.miss.marks[1].spot = 'map'; }],
  ['V7', 'a spot with two marks, and no spot without one', ({ helper }) => { helper.miss.marks.push({ spot: 'map', sheet: 'glossary', target: { on: 'line', index: 0 } }); }, null, /more than one mark/],
  ['V7', 'one sheet marked as a whole picture and at a point on it', ({ covered }) => { covered.miss.marks[0].target = { on: 'picture' }; }],
  ['V7', 'a pointer the page would draw as a counter', ({ meaning }) => { meaning.miss.movableItems[0].id = 'arrow'; }],
  // V8: a sheet's words are read in silence.
  ['V8', 'a card line holds a passage sentence', ({ helper }) => { helper.art.sheets[1].lines[2] = 'Graph: Otters Seen Each Day.'; }],
  ['V8', 'a caption holds a passage sentence', ({ rows }) => { rows.art.sheets[0].caption = 'Otters came on Monday, 2.'; }],
  ['V8', 'the narration reads a glossary line', ({ meaning }) => { meaning.narration.text = 'Bark. The outside layer of a tree.'; }],
  ['V8', 'the narration reads one sentence of a glossary line', ({ meaning }) => { meaning.narration.text = 'Is it a way to walk from place to place?'; }],
  ['V8', 'only the spoken form reads a glossary line', ({ meaning }) => { meaning.narration.spoken = 'An arch is a frame with a rounded top over a path.'; }],
  ['V8', 'the hint reads a glossary line', ({ meaning }) => { meaning.miss.narration.text = 'One card says the outside layer of a tree.'; }],
  // V9: the plain stage.
  ['V9', 'a stage that is not "plain"', ({ helper }) => { helper.art.stage = 'dim'; }],
  ['V9', 'stage: true', ({ helper }) => { helper.art.stage = true; }],
  ['V9', 'stage moved to the help art', ({ covered }) => { delete covered.art.stage; covered.miss.art.stage = 'plain'; }],
  ['V9', 'stage also on the help art', ({ covered }) => { covered.miss.art.stage = 'plain'; }],
  ['V9', 'stage left off the covered scene', ({ covered }) => { delete covered.art.stage; }],
  ['V9', 'stage left off the reveal', ({ reveal }) => { delete reveal.art.stage; }],
  ['V9', 'a layer on a plain stage', ({ covered }) => { covered.art.layers = ['guideIdle']; }],
  ['V9', 'a backdrop layer added to the covered scene\'s help art', ({ covered }) => { covered.miss.art.layers = ['guideIdle']; }],
  ['V9', 'an icon in the help of a plain-stage scene', ({ covered }) => { covered.miss.art.icons = [{ sheet: 'bird', picture: pic('icon-illustration'), equivalent: alt('icon-illustration') }]; }],
  // V10: a graph's data, once.
  ['V10', 'a graph whose description gives no value, on a story sheet', ({ rows }) => { rows.art.sheets[0] = { id: 'graph', picture: pic('bat-graph'), equivalent: alt('bat-graph') }; delete rows.miss.marks; }],
  ['V10', 'the description states the graph\'s values again', ({ rows }) => { rows.art.description = 'The graph says Grass 4, Moss 2, and Bark 3.'; }],
  ['V10', 'a help cue states the graph\'s values again', ({ rows }) => { rows.miss.pictureThatStays = 'Grass has 4, Moss has 2, and Bark has 3.'; }],
  ['V10', 'the link removed from the bat graph', ({ graphStep }) => { delete graphStep.pictures[0].dataIn; }],
  ['V10', 'the link removed from the otter graph', ({ page }) => { delete page.pictures[0].dataIn; }],
  ['V10', 'the link pointed at the passage\'s map line', ({ page }) => { page.pictures[0].dataIn.line = 1; }],
  ['V10', '"Tuesday, 4" changed to "Tuesday, 1"', ({ page }) => { page.text = page.text.replace('Tuesday, 4', 'Tuesday, 1'); }],
  ['V10', 'one value left out of the linked line', ({ graphStep }) => { graphStep.text = 'Bats in the Cave: May, 6. July, 9. July had the most.'; }],
  ['V10', 'two values swapped in the linked line', ({ graphStep }) => { graphStep.text = 'Bats in the Cave: May, 6. June, 9. July, 4. June had the most.'; }],
  ['V10', 'the link pointed past the last line', ({ page }) => { page.pictures[0].dataIn.line = 3; }, null, /must be a line of the passage/],
  ['V10', 'a passage link with no line', ({ page }) => { delete page.pictures[0].dataIn.line; }, null, /dataIn is \{/],
  ['V10', 'a line on a link that is not in a passage', ({ graphStep }) => { graphStep.pictures[0].dataIn.line = 0; }],
  ['V10', 'the link names another block', ({ graphStep }) => { graphStep.pictures[0].dataIn.block = 'w-page'; }],
  ['V10', 'a link with a third field', ({ graphStep }) => { graphStep.pictures[0].dataIn.sentence = 2; }],
  ['V10', 'a link on a picture that is not a graph', ({ graphStep }) => { graphStep.pictures = [{ picture: pic('bat-map'), equivalent: alt('bat-map'), dataIn: { block: 'w-graph' } }]; }],
  ['V10', 'a link on a graph that states its own values', ({ graphStep }) => { graphStep.pictures = [{ picture: pic('trips'), equivalent: alt('trips'), dataIn: { block: 'w-graph' } }]; }],
  ['V10', 'a graph that states its own values beside a line that states them too', ({ graphStep }) => { graphStep.text = 'Trips to the arch: Grass, 4. Moss, 2. Bark, 3.'; graphStep.pictures = [{ picture: pic('trips'), equivalent: alt('trips') }]; }],
  ['V10', 'a graph whose pack description holds only some of its values', ({ graphStep }) => { graphStep.pictures[0].equivalent = 'Bar graph titled Bats in the Cave. May has 6.'; }, (m) => { m.pictures['bat-graph'].alt = 'Bar graph titled Bats in the Cave. May has 6.'; }],
  // P-M3: no answer or marking field in a sheet, an icon, a mark or a placed picture (spec 5.6).
  ['P-M3', 'key at sheets[0].key', ({ helper }) => { helper.art.sheets[0].key = 'paths'; }],
  ['P-M3', 'key at icons[0].key', ({ helper }) => { helper.miss.art.icons[0].key = 'icon-map'; }],
  ['P-M3', 'key at marks[0].key', ({ helper }) => { helper.miss.marks[0].key = 'map'; }],
  ['P-M3', 'key at marks[0].target.key', ({ helper }) => { helper.miss.marks[0].target.key = 'map'; }],
  ['P-M3', 'key at spots[0].key', ({ helper }) => { helper.miss.spots[0].key = 'map'; }],
  ['P-M3', 'answer on a sheet', ({ helper }) => { helper.art.sheets[0].answer = true; }],
  ['P-M3', 'answer inside a sheet\'s picture', ({ helper }) => { helper.art.sheets[0].picture.answer = true; }],
  ['P-M3', 'correctSpot on a mark', ({ helper }) => { helper.miss.marks[0].correctSpot = 'map'; }],
  ['P-M3', 'hint on an icon', ({ helper }) => { helper.miss.art.icons[0].hint = 'This one.'; }],
  ['P-M3', 'solution on a help sheet', ({ rows }) => { rows.miss.art.sheets = [{ id: 'graph', lines: ['A help card.'], solution: 1 }]; rows.miss.marks = [{ spot: 'moss', sheet: 'graph', target: { on: 'line', index: 0 } }]; rows.miss.spots = [spot('moss', 'Moss row', 1)]; }],
  ['P-M3', 'score on a placed picture', ({ graphStep }) => { graphStep.pictures[0].score = 1; }],
];
for (const [rule, planted, change, pack = null, message = null] of cases) {
  test(`${rule} refuses: ${planted}`, (t) => {
    const read = fixture(t, change, { pack }).check();
    only(read, rule);
    if (message) refused(read, rule, message);
  });
}

test('V1: a changed pack under an unchanged pin is refused, and the same pack with its pin updated is read', (t) => {
  const more = (m) => { m.title = 'TEST: a changed copy'; };
  only(fixture(t, () => {}, { pack: more, repin: false }).check(), 'V1');
  pass(fixture(t, () => {}, { pack: more }).check());
});

test('V6: the lesson\'s own list decides only what it relies on; every rule for a protected picture holds without it', (t) => {
  // Removing `protected` from the pin is the lesson's own check to catch (spec 4.5, rule 12): the
  // checker reads protection from the pack, so the clean lesson still passes and is still guarded.
  const unlisted = ({ l }) => { delete l.scenePictures.protected; };
  pass(fixture(t, unlisted).check());
  only(fixture(t, (f) => { unlisted(f); delete f.covered.art.sheets[0].covered; }).check(), 'V6');
  only(fixture(t, (f) => { unlisted(f); f.covered.miss.spots[0].label = 'Wren head spot'; }).check(), 'V6');
  only(fixture(t, (f) => { unlisted(f); delete f.covered.art.stage; }).check(), 'V9');
  // With both blocks gone and the pin updated, an unlisted lesson has nothing left to go by. The list is what catches it.
  const stripped = (m) => { delete m.pictures['bird-perch'].withheld; delete m.pictures['perch-line'].withheld; };
  refused(fixture(t, () => {}, { pack: stripped }).check(), 'V6', /relies on/);
});

test('the caption read aloud at the reveal breaks the count (V6) and the silence (V8)', (t) => {
  const read = fixture(t, ({ reveal }) => { reveal.narration.text = `Now the strip is gone. ${CAPTION}`; }).check();
  refused(read, 'V6', /2 times/);
  refused(read, 'V8', /reads the caption/);
});

test('V6: the word ban covers the covered scene only', (t) => {
  // "At dawn" is a proper choice at the reveal, "Grass" is a row of the graph, and a later card may say "wren".
  pass(fixture(t, ({ rows, reveal }) => {
    rows.miss.pictureThatStays = 'The graph stays, with its grass row too.';
    reveal.miss.narration.text = 'Read to the end, where it says dawn.';
  }).check());
});

test('V5: the choices may give every sheet line back once, in order: the glossary meanings and the two covers', (t) => {
  const covers = ({ helper, q }) => {
    helper.art = { ...stage('Two spare books lie on the desk, the same size.'), sheets: [{ id: 'cover-1', lines: ['Buses at Dusk'] }, { id: 'cover-2', lines: ['A Day with Trains'] }] };
    delete helper.miss.art.icons;
    helper.miss.spots = [spot('first', 'First cover spot'), spot('second', 'Second cover spot')];
    helper.miss.marks = [{ spot: 'first', sheet: 'cover-1', target: { on: 'line', index: 0 } }, { spot: 'second', sheet: 'cover-2', target: { on: 'line', index: 0 } }];
    q['story-helper'].prompt = 'Which book has bus facts?';
    q['story-helper'].data.options = [{ id: 'a', label: 'Buses at Dusk' }, { id: 'b', label: 'A Day with Trains' }];
  };
  pass(fixture(t, covers).check());
  only(fixture(t, (f) => { covers(f); f.q['story-helper'].data.options.reverse(); }).check(), 'V5');
  only(fixture(t, (f) => { covers(f); f.q['story-helper'].prompt = 'Which book is Buses at Dusk?'; }).check(), 'V5');
  only(fixture(t, (f) => { covers(f); f.helper.art.description = 'Buses at Dusk and one more book lie on the desk.'; }).check(), 'V5');
  only(fixture(t, (f) => { covers(f); f.helper.miss.pictureThatStays = 'Buses at Dusk stays on the desk.'; }).check(), 'V5');
  only(fixture(t, (f) => { covers(f); f.helper.narration.text = 'Is it Buses at Dusk, or the other one?'; }).check(), 'V8');
});

test('V5 runs only where a scene has sheets or icons: a scene without them may still repeat its own description', (t) => {
  pass(fixture(t, ({ l, story }) => {
    const first = story.scenes[0];
    first.art.description = 'A guide stands beside a tidy wooden desk.';
    story.scenes.at(-1).art.description = first.art.description;
    l.stories = [story];
  }).check());
});

test('V7: a mark may sit on each kind of place, a row may take fewer pieces than it holds, and help art\'s own card is what is on screen', (t) => {
  pass(fixture(t, ({ rows }) => { rows.miss.spots[0].capacity = 3; rows.miss.spots[1].capacity = 1; }).check());
  pass(fixture(t, ({ rows }) => {
    rows.art.sheets[0].caption = 'Trips on one spring day.';
    rows.miss.spots = [spot('whole', 'Graph spot'), spot('words', 'Words spot')];
    rows.miss.marks = [{ spot: 'whole', sheet: 'graph', target: { on: 'picture' } }, { spot: 'words', sheet: 'graph', target: { on: 'caption' } }];
  }).check());
  pass(fixture(t, ({ rows }) => {
    rows.miss.art.sheets = [{ id: 'card', heading: 'Card', lines: ['Look along each row.', 'Then look at the scale.'] }];
    rows.miss.spots = [spot('top', 'Card top'), spot('one', 'First line'), spot('two', 'Second line')];
    rows.miss.marks = [{ spot: 'top', sheet: 'card', target: { on: 'heading' } }, { spot: 'one', sheet: 'card', target: { on: 'line', index: 0 } }, { spot: 'two', sheet: 'card', target: { on: 'line', index: 1 } }];
  }).check());
  // The scene's own sheet is not on screen while help shows a card of its own.
  only(fixture(t, ({ rows }) => { rows.miss.art.sheets = [{ id: 'card', heading: 'Card', lines: ['Look along each row.'] }]; }).check(), 'V7');
});

test('whatever a lesson writes in a new field, the checker refuses it and does not stop', (t) => {
  const junk = [null, 0, 7, '', 'plain', true, false, [], [null], [[]], ['x'], {}, { id: null }, [{}], [{ id: 'a', picture: null }], [{ id: 'a', lines: null }], [{ sheet: 1, picture: [], equivalent: {} }], [{ spot: null, sheet: null, target: null }], [{ spot: 'map', sheet: 'map', target: { on: 'anchor', name: null } }], [{ spot: 'map', sheet: 'map', target: { on: 'line', index: '0' } }], [{ picture: { key: 1 }, equivalent: 2, dataIn: 3 }], [{ picture: pic('bat-graph'), equivalent: alt('bat-graph'), dataIn: [] }]];
  const places = [
    ['scenePictures', ({ l }, v) => { l.scenePictures = v; }],
    ['scenePictures.protected', ({ l }, v) => { l.scenePictures.protected = v; }],
    ['art.sheets', ({ helper }, v) => { helper.art.sheets = v; }],
    ['art.sheets[0].picture', ({ helper }, v) => { helper.art.sheets[0].picture = v; }],
    ['art.sheets[1].lines', ({ helper }, v) => { helper.art.sheets[1].lines = v; }],
    ['art.sheets[0].caption', ({ helper }, v) => { helper.art.sheets[0].caption = v; }],
    ['art.stage', ({ helper }, v) => { helper.art.stage = v; }],
    ['miss.art.sheets', ({ helper }, v) => { helper.miss.art.sheets = v; }],
    ['miss.art.icons', ({ helper }, v) => { helper.miss.art.icons = v; }],
    ['miss.art.icons[0].picture', ({ helper }, v) => { helper.miss.art.icons[0].picture = v; }],
    ['miss.marks', ({ helper }, v) => { helper.miss.marks = v; }],
    ['miss.marks[0].target', ({ helper }, v) => { helper.miss.marks[0].target = v; }],
    ['miss.spots', ({ helper }, v) => { helper.miss.spots = v; }],
    ['miss.movableItems', ({ meaning }, v) => { meaning.miss.movableItems = v; }],
    ['teaching block pictures', ({ graphStep }, v) => { graphStep.pictures = v; }],
    ['teaching block pictures[0].dataIn', ({ page }, v) => { page.pictures[0].dataIn = v; }],
    ['teaching block pictures[0].picture', ({ page }, v) => { page.pictures[0].picture = v; }],
  ];
  // The few of these that are a proper value where they stand: a one-word card line, a one-word caption.
  const proper = ['art.sheets[1].lines = ["x"]', 'art.sheets[0].caption = "plain"'];
  const accepted = [];
  for (const [name, put] of places) {
    for (const value of junk) {
      const read = fixture(t, (f) => put(f, structuredClone(value))).check();
      if (read.identity !== null) accepted.push(`${name} = ${JSON.stringify(value)}`);
      else assert.ok(read.problems.length > 0, `${name} = ${JSON.stringify(value)}`);
    }
  }
  assert.deepEqual(accepted, proper);
});

// ---------------------------------------------------------------------------------------------
// The repairs after chad's review (#5365, C-S2-1 to C-S2-5). Each row is one planted mistake.

const card = (...lines) => ({ id: 'list', lines });
/** A question's own figure, with the words a child is shown under it. */
const numberLine = (text) => ({ kind: 'number-line', min: 0, max: 10, step: 1, labels: [0, 10], description: `A line from 0 to 10. ${text}` });
/** A scene's help without icons, pieces or marks, so that its sheets can be changed freely. */
function bare(scene) {
  delete scene.miss.art.icons;
  for (const name of ['marks', 'movableItems', 'spots', 'interactionMode', 'operations', 'accessibleView']) delete scene.miss[name];
}
const TITLES = ['Buses at Dusk', 'A Day with Trains'];
/** The two cover titles as the choices, with these lines on the scene's own cards and these on help's. */
function twoCovers({ helper, q }, base, help = null) {
  bare(helper);
  helper.art = { ...stage('Spare books lie on the desk, the same size.'), sheets: base.map((text, i) => ({ id: `cover-${i + 1}`, lines: [text] })) };
  if (help) helper.miss.art.sheets = help.map((text, i) => ({ id: `other-${i + 1}`, lines: [text] }));
  q['story-helper'].prompt = 'Which book has bus facts?';
  q['story-helper'].data.options = TITLES.map((label, i) => ({ id: 'ab'[i], label }));
}
const tripsBeside = (text) => ({ graphStep }) => { graphStep.text = text; graphStep.pictures = [{ picture: pic('trips'), equivalent: alt('trips') }]; };
const oneCard = (...lines) => ({ helper }) => { bare(helper); helper.art.sheets = [card(...lines)]; };

const repairs = [
  // C-S2-1, V6: the question's figure is shown too, and a card is read as it is printed.
  ['V6', 'a withheld word under the figure of the covered question', ({ q }) => { q['story-covered'].figure = numberLine('At dawn.'); }, null, /withheld from the covered picture/],
  ['V6', 'the withheld sentence under the figure of the covered question', ({ q }) => { q['story-covered'].figure = numberLine(CAPTION); }, null, /withheld from the covered picture/],
  ['V6', 'the caption sentence again under the figure of the reveal question', ({ q }) => { q['story-reveal'].figure = numberLine(CAPTION); }, null, /2 times/],
  ['V6', 'the withheld sentence broken over two lines of an earlier card', ({ story }) => { story.scenes[0].art.sheets = [card('A wren brings dry grass', 'to the arch at dawn.')]; }, null, /holds the withheld caption/],
  ['V6', 'the withheld sentence broken over two lines of a help card', ({ helper }) => { bare(helper); helper.miss.art.sheets = [card('A wren brings dry grass', 'to the arch at dawn.')]; }, null, /holds the withheld caption/],
  // C-S2-2, V5: the choices against what is on screen at one time, each exactly once.
  ['V5', 'one title on the scene\'s card and the other only on help\'s', (f) => twoCovers(f, [TITLES[0]], [TITLES[1]])],
  ['V5', 'the titles the other way round between the two views', (f) => twoCovers(f, [TITLES[1]], [TITLES[0]])],
  ['V5', 'one title on the scene\'s cards and nothing of the other', (f) => twoCovers(f, [TITLES[0], 'Three Trees'])],
  ['V5', 'each view with one title and one other book', (f) => twoCovers(f, [TITLES[0], 'Three Trees'], [TITLES[1], 'A Day at School'])],
  ['V5', 'both titles on help\'s cards, out of order', (f) => twoCovers(f, ['Another book'], [TITLES[1], TITLES[0]])],
  ['V5', 'one glossary meaning on the scene\'s card and two on help\'s', ({ meaning }) => { bare(meaning); const all = GLOSSARY().lines; meaning.art.sheets = [card(all[0])]; meaning.miss.art.sheets = [card(all[1], all[2])]; }],
  ['V5', 'a one-word choice printed on two lines', oneCard('Map', 'Map', 'Glossary', 'Graph')],
  ['V5', 'a one-word choice printed on two cards', ({ helper }) => { bare(helper); helper.art.sheets = [card('Map', 'Glossary', 'Graph'), { id: 'second', lines: ['Map'] }]; }],
  ['V5', 'a one-word choice twice in one line', oneCard('Map. Map.', 'Glossary.', 'Graph.'), null, /each exactly once/],
  ['V5', 'a one-word choice as one sentence of a longer line', oneCard('Map. It shows places.', 'Two more helpers wait.'), null, /each exactly once/],
  ['V5', 'a one-word choice missing from the card', oneCard('Map', 'Graph'), null, /each exactly once/],
  ['V5', 'a one-word sentence twice on one card', ({ helper }) => { helper.art.sheets[1].lines = ['Stop!', 'Stop!']; }],
  ['V5', 'a one-word sentence on a card and again in the description', ({ helper }) => { helper.art.sheets[1].lines = ['Stop!']; helper.art.description = 'Stop! Three sheets lie on the desk.'; }],
  ['V5', 'a choice that is a one-word caption', ({ helper }) => { helper.art.sheets[0].caption = 'Graph.'; }, null, /a choice repeats/],
  // C-S2-3, V8: the calm line is a clip of a scene with a question; a one-word sentence; a card read as printed.
  ['V8', 'the calm line printed on a card of a scene with a question', ({ helper }) => { helper.art.sheets[1].lines = [CALM]; }, null, /narration reads/],
  ['V8', 'the first sentence of the calm line as a caption', ({ helper }) => { helper.art.sheets[0].caption = 'Take all the time you need.'; }, null, /narration reads/],
  ['V8', 'the calm line printed on a help card', ({ helper }) => { bare(helper); helper.miss.art.sheets = [card(CALM)]; }, null, /narration reads/],
  ['V8', 'a one-word sentence on a card that the narration says as a sentence', ({ helper }) => { helper.art.sheets[1].lines = ['Stop!']; helper.narration.text = 'Stop! Think carefully now.'; }, null, /narration reads/],
  ['V8', 'a one-word caption that the hint says as a sentence', ({ helper }) => { helper.art.sheets[0].caption = 'Look!'; helper.miss.narration.text = 'Look! Take another look at the desk.'; }, null, /narration reads/],
  ['V8', 'a passage sentence broken over two lines of a card', ({ helper }) => { helper.art.sheets[1].lines = ['Graph: Otters Seen', 'Each Day.']; }, null, /independent reading/],
  ['V8', 'a passage sentence broken over two lines of a help card', ({ helper }) => { bare(helper); helper.miss.art.sheets = [card('Graph: Otters Seen', 'Each Day.')]; }, null, /independent reading/],
  // C-S2-4, V10: data given again is data given again, however it is said.
  ['V10', 'a graph that states its values beside the values given twice', tripsBeside('Grass, 4. Moss, 2. Bark, 3. Grass, 4. Moss, 2. Bark, 3.')],
  ['V10', 'a graph that states its values beside the values and one of them again', tripsBeside('Grass, 4. Moss, 2. Bark, 3. Grass, 4.')],
  ['V10', 'a graph that states its values beside the values in another order', tripsBeside('Moss, 2. Bark, 3. Grass, 4.')],
  ['V10', 'a graph that states its values beside the values and one more', tripsBeside('Grass, 4. Moss, 2. Bark, 3. Fern, 5.')],
  ['V10', 'a graph that states its values beside the values in a sentence', tripsBeside('Grass has 4, bark has 3, and moss has only 2.')],
  ['V10', 'a graph that states its values beside the values over two lines of a passage', ({ page }) => { page.text = 'Title: Trips to the Arch.\nGrass, 4. Moss, 2.\nBark, 3.'; page.pictures = [{ picture: pic('trips'), equivalent: alt('trips') }]; }],
  ['V10', 'a story graph with its values in another order in the caption', ({ rows }) => { rows.art.sheets[0].caption = 'Moss, 2. Bark, 3. Grass, 4.'; }],
  ['V10', 'a story graph with its values in another order in a help cue', ({ rows }) => { rows.miss.pictureThatStays = 'Bark, 3. Grass, 4. Moss, 2. The graph stays.'; }],
  // C-S2-5, S14: a sheet is child copy.
  ['S14', 'an adult term in a sheet heading', ({ helper }) => { helper.art.sheets[0].heading = 'Rubric'; }],
  ['S14', 'an adult term in a card line', ({ helper }) => { helper.art.sheets[1].lines = ['Read the rubric.']; }],
  ['S14', 'an adult term in a caption', ({ helper }) => { helper.art.sheets[0].caption = 'Read the rubric.'; }],
  ['S14', 'a standard code in a sheet heading', ({ helper }) => { helper.art.sheets[0].heading = 'ELA.2.R.1.1'; }],
  ['S14', 'a standard code on a help card', ({ helper }) => { bare(helper); helper.miss.art.sheets = [card('ELA.2.R.1.1')]; }],
  ['S14', 'an adult term in a help card\'s heading', ({ helper }) => { bare(helper); helper.miss.art.sheets = [{ ...card('A card for help.'), heading: 'Benchmark' }]; }],
  ['S14', 'an adult term in the pack\'s own words for a picture', ({ helper, meaning }) => { for (const scene of [helper, meaning]) scene.art.sheets[0].equivalent += ' Read the rubric.'; }, (m) => { m.pictures.paths.alt += ' Read the rubric.'; }, /the pack's description/],
  ['S14', 'an adult term in the pack\'s own words for an icon', ({ helper }) => { helper.miss.art.icons[0].equivalent += ' See the rubric.'; }, (m) => { m.pictures['icon-map'].alt += ' See the rubric.'; }, /the pack's description/],
];
for (const [rule, planted, change, pack = null, message = null] of repairs) {
  test(`${rule} refuses: ${planted}`, (t) => {
    const read = fixture(t, change, { pack }).check();
    only(read, rule);
    if (message) refused(read, rule, message);
  });
}

test('the repairs refuse no more than they should', (t) => {
  const ok = (change, options) => pass(fixture(t, change, options).check());
  // V6: a figure that gives nothing away; the withheld words under a later question's figure.
  ok(({ q }) => { q['story-covered'].figure = numberLine('Count the marks.'); });
  ok(({ q }) => { q['story-rows'].figure = numberLine('Grass grows at dawn.'); });
  ok(({ story }) => { story.scenes[0].art.sheets = [card('A wren brings dry grass', 'to the arch at noon.')]; });
  // V5: every choice once and in order on one view, with the other view saying something else.
  ok((f) => twoCovers(f, TITLES));
  ok((f) => twoCovers(f, TITLES, ['Read quietly.']));
  ok((f) => twoCovers(f, ['Two books'], TITLES));
  ok((f) => twoCovers(f, ['One Dot'], ['More Books']));
  ok(oneCard('Map', 'Glossary', 'Graph'));
  // A one-word sentence that two texts off the sheets share is not a printed source.
  ok(({ helper }) => { helper.art.description = 'Look! Three sheets lie on the desk.'; helper.miss.pictureAfterMiss = 'Look! The desk has more to show.'; });
  ok(({ helper }) => { helper.art.sheets[0].heading = 'Map'; helper.miss.pictureThatStays = 'All three helpers stay, and the map is first.'; });
  // V8: the calm line is not said in a scene without a question; a word inside a longer sentence is not a reading.
  ok(({ story }) => { story.scenes[0].art.sheets = [card(CALM)]; });
  ok(({ helper }) => { helper.art.sheets[1].lines = ['Paths']; helper.narration.text = 'Think about these paths carefully.'; });
  ok(({ helper }) => { helper.art.sheets[1].lines = ['Stop!']; helper.narration.text = 'Do not stop looking yet.'; });
  ok(({ helper }) => { helper.art.sheets[1].lines = ['Graph: Otters Seen', 'Each Week.']; });
  // V10: words that are not the graph's data, or not all of it.
  ok(tripsBeside('The field guide is open.'));
  ok(tripsBeside('Grass, 4. Moss, 2.'));
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 5.'));
  ok(tripsBeside('Grass, 40. Moss, 2. Bark, 3.'));
  ok(tripsBeside('Grassy, 4. Moss, 2. Bark, 3.'));
  ok(tripsBeside('Seagrass, 4. Moss, 2. Bark, 3.'));
  ok(tripsBeside('Grass, 4 and a half. Moss, 2. Bark, 3.5.'));
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, -3.'));
  ok(tripsBeside('Grass, 4\u00bd. Moss, 2. Bark, 3.'));
  ok(({ rows }) => { rows.art.sheets[0].caption = 'Trips on one spring day.'; });
  // S14: an ordinary word; and what a child never reads on a sheet keeps its own rules.
  ok(({ helper }) => { helper.art.sheets[0].caption = 'Read the reference.'; });
  ok(({ story }) => { story.skill = 'Look at the rubric.'; story.grownupTip = 'The teacher fills out the rubric.'; });
});

test('S14: every description in the reviewed pack is fit for a child to read', () => {
  const problems = [];
  for (const [key, picture] of Object.entries(MANIFEST.pictures)) childCopy(picture.alt, key, (rule, message) => problems.push(message));
  assert.deepEqual(problems, []);
});

test('the linked line is still read strictly: the values twice, or out of order, are not a line of data', (t) => {
  for (const text of ['Bats in the Cave: May, 6. June, 4. July, 9. May, 6. June, 4. July, 9.', 'Bats in the Cave: June, 4. May, 6. July, 9.', 'Bats in the Cave: May, 6. June, 4. July, 9. August, 2.']) {
    only(fixture(t, ({ graphStep }) => { graphStep.text = text; }).check(), 'V10');
  }
});

// ---------------------------------------------------------------------------------------------
// The second return (chad #5372): a card is read as it is printed, its lines taken together.

const COUNTS = ['Grass, 4.', 'Moss, 2.', 'Bark, 3.'];
const counts = (...lines) => ({ id: 'counts', heading: 'Trip Counts', lines });
/** The trips graph and a card beside it, on the scene's own sheets or on help's. */
const beside = (help, ...lines) => ({ helper }) => {
  bare(helper);
  helper.art.sheets = help ? [card('Try again with a picture.')] : [GRAPH(), counts(...lines)];
  if (help) helper.miss.art.sheets = [GRAPH(), counts(...lines)];
};
const says = (lines, text, form = 'text') => ({ helper }) => { helper.art.sheets[1].lines = lines; helper.narration[form] = text; };
const hinted = (lines, text) => ({ helper }) => { bare(helper); helper.miss.art.sheets = [card(...lines)]; helper.miss.narration.text = text; };

const wholeCards = [
  ['V8', 'a title over two lines of a card, and the narration says it', says(['Head', 'home.'], 'Head home! Read again.'), null, /over its lines/],
  ['V8', 'a title over two lines of a card, and only the spoken form says it', says(['Head', 'home.'], 'Head home.', 'spoken'), null, /over its lines/],
  ['V8', 'a title over two lines of a help card, and the hint says it', hinted(['Head', 'home.'], 'Head home! Read again.'), null, /over its lines/],
  ['V8', 'a sentence one word to a line, and the narration says it', says(['Go', 'to', 'school.'], 'Go to school.'), null, /over its lines/],
  ['V8', 'the first sentence of the calm line, one word to a line', ({ helper }) => { helper.art.sheets[1].lines = 'Take all the time you need.'.split(' '); }, null, /over its lines/],
  ['V8', 'the first sentence of the calm line, one word to a line of a help card', ({ helper }) => { bare(helper); helper.miss.art.sheets = [card(...'Take all the time you need.'.split(' '))]; }, null, /over its lines/],
  ['V8', 'a last sentence over two lines after another sentence, and the narration says it', says(['This is the first sentence.', 'Stand', 'still.'], 'Stand still.'), null, /over its lines/],
  ['V8', 'two titles a word to a line with no full stop, and the narration says the first', says(['Forest', 'Trail', 'Harbor', 'Lights'], 'Forest Trail.'), null, /over its lines/],
  ['V8', 'a spoken sentence that stands whole inside one longer line', says(['Now head home to the old arch.'], 'Head home.'), null, /line 1 aloud/],
  ['V10', 'the values a pair to a line on a card beside the graph', beside(false, ...COUNTS), null, /sheet "counts" states every value/],
  ['V10', 'the values a pair to a line on a help card beside the graph', beside(true, ...COUNTS), null, /help sheet "counts" states every value/],
  ['V10', 'the values over two lines of a card beside the graph', beside(false, 'Grass, 4. Moss, 2.', 'Bark, 3.')],
  ['V10', 'the values a pair to a line in another order', beside(false, ...COUNTS.toReversed())],
  ['V10', 'the values a pair to a line in another order on a help card', beside(true, ...COUNTS.toReversed())],
  ['V10', 'a label on one line and its value on the next', beside(false, 'Grass', '4', 'Moss, 2. Bark, 3.')],
  ['V10', 'the values in the question beside the graph', ({ q }) => { q['story-rows'].prompt = 'Grass has 4, moss has 2 and bark has 3. Which has the most?'; }],
  ['V10', 'the values in the picture description beside the graph', ({ rows }) => { rows.art.description = 'A graph on the desk. Grass, 4. Moss, 2. Bark, 3.'; }],
  ['V10', 'the values in the picture description of a scene with no question', ({ story }) => { story.scenes[0].art.sheets = [GRAPH()]; story.scenes[0].art.description = 'A graph on the desk. Grass, 4. Moss, 2. Bark, 3.'; }],
  ['V10', 'the values in the help picture description, with the graph still on screen', ({ rows }) => { rows.miss.art.description = 'The graph again. Grass, 4. Moss, 2. Bark, 3.'; }],
  ['V10', 'the values in an icon\'s words beside the graph', ({ helper }) => { for (const icon of helper.miss.art.icons) if (icon.picture.key === 'icon-graph') icon.equivalent += ' Grass, 4. Moss, 2. Bark, 3.'; }, (m) => { m.pictures['icon-graph'].alt += ' Grass, 4. Moss, 2. Bark, 3.'; }],
];
for (const [rule, planted, change, pack = null, message = null] of wholeCards) {
  test(`${rule} refuses: ${planted}`, (t) => {
    const read = fixture(t, change, { pack }).check();
    only(read, rule);
    if (message) refused(read, rule, message);
  });
}

test('a card read whole refuses no more than it should', (t) => {
  const ok = (change, options) => pass(fixture(t, change, options).check());
  // V8: other words, other order, shared words; the lines of two cards are never joined.
  ok(says(['Head', 'home.'], 'Start at school.'));
  ok(says(['Head', 'home.'], 'Use your head. Walk home.'));
  ok(says(['Head', 'home.'], 'Home is the place to head.'));
  ok(says(['Head', 'north.'], 'Head home.'));
  ok(says(['Look at the old paths.'], 'Look! Think carefully now.'));
  ok(({ helper }) => { helper.art.sheets[1].lines = 'Keep all the time you need.'.split(' '); });
  ok(({ helper }) => { helper.art.sheets[1].lines = 'Take all you need the time.'.split(' '); });
  ok(({ helper }) => { bare(helper); helper.art.sheets = [{ id: 'first', lines: ['Take', 'all', 'the'] }, { id: 'second', lines: ['time', 'you', 'need.'] }]; });
  ok(({ story }) => { story.scenes[0].art.sheets = [card(...'Take all the time you need.'.split(' '))]; });
  // V10: part of the data; the data over two cards; and a graph and a card that are never on screen together.
  ok(beside(false, ...COUNTS.slice(0, 2)));
  ok(beside(true, ...COUNTS.slice(0, 2)));
  ok(beside(false, 'Grass, 4.', 'Moss, 2.', 'Bark, 5.'));
  ok(({ helper }) => { bare(helper); helper.art.sheets = [GRAPH(), { id: 'first', lines: COUNTS.slice(0, 2) }, { id: 'second', lines: COUNTS.slice(2) }]; });
  ok(({ helper }) => { bare(helper); helper.art.sheets = [GRAPH()]; helper.miss.art.sheets = [counts(...COUNTS)]; });
  ok(({ helper }) => { bare(helper); helper.art.sheets = [counts(...COUNTS)]; helper.miss.art.sheets = [GRAPH()]; });
  ok(({ helper }) => { bare(helper); helper.art.sheets = [GRAPH()]; helper.miss.art.sheets = [card('Try again with a card.')]; helper.miss.pictureThatStays = 'Grass, 4. Moss, 2. Bark, 3.'; });
  // V10: a value is a whole number with nothing joined to it.
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 3/4.'));
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 3%.'));
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 3.5x.'));
});

// ---------------------------------------------------------------------------------------------
// The third return (chad #5377): a card over several lines is held to what one line is held to,
// and the words beside a graph are the paragraph the page prints at each miss.

import { stageWords } from '../../tools/lesson/story-sheets.mjs';
import { composeStageDescription } from '../../site/js/story-props.js';

const HOME = 'Then we head home together.';
const DUSK = ['Buses', 'at', 'Dusk'];
/** The helper scene with the trips graph on its own sheets, or arriving on help's, and these two descriptions. */
const staged = (arrives, base, help, more = () => {}) => ({ helper }) => {
  bare(helper);
  helper.art.sheets = arrives ? [card('Trip notes.')] : [GRAPH()];
  if (arrives) helper.miss.art.sheets = [GRAPH()];
  helper.art.description = base;
  helper.miss.art.description = help;
  more(helper.miss);
};
const RECORDS = 'The visitor checks the trip records.';
const GUIDE = 'The guide stands by the desk.';
const ALL = COUNTS.join(' ');
const replaced = (miss) => { miss.stageMode = 'replace-after-trade'; };
const JOINED = /the picture description with the help picture description after it states every value/;

const thirdReturn = [
  ['V8', 'a title over two lines, inside a longer sentence of the narration', says(['Head', 'home.'], HOME), /over its lines/],
  ['V8', 'a title over two lines, inside a longer sentence of the spoken form', says(['Head', 'home.'], HOME, 'spoken'), /over its lines/],
  ['V8', 'a title over two lines of a help card, inside a longer sentence of the hint', hinted(['Head', 'home.'], HOME), /over its lines/],
  ['V8', 'a title a word to a line, and the narration says which cover holds it', says(DUSK, 'The first cover says Buses at Dusk in large letters.'), /over its lines/],
  ['V8', 'a title a word to a line, and the narration offers to read it', says(DUSK, 'I will read this title for you, Buses at Dusk.'), /over its lines/],
  ['V8', 'a last sentence over two lines, inside a longer sentence of the narration', says(['This is the first sentence.', 'Stand', 'still.'], 'Now stand still for a moment.'), /over its lines/],
  ['V8', 'one line that holds part of the calm line', oneCard('Take all the time'), /line 1 aloud/],
  ['V8', 'a caption whose words stand inside a longer sentence of the narration', ({ helper }) => { helper.art.sheets[0].caption = 'The old stone arch'; helper.narration.text = 'A visitor looks for the old stone arch today.'; }, /the caption of sheet/],
  ['V10', 'the values begun in the picture description and ended in help\'s, beside the graph', staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`), JOINED],
  ['V10', 'the values begun in the picture description and ended in help\'s, beside a graph that comes with help', staged(true, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`), JOINED],
  ['V10', 'two values in the picture description and the last in help\'s', staged(false, `${RECORDS} Grass, 4. Moss, 2.`, `Bark, 3. ${GUIDE}`), JOINED],
  ['V10', 'the values in the picture description, which stays beside a graph that comes with help', staged(true, `${RECORDS} ${ALL}`, GUIDE), /: the picture description states every value/],
  ['V10', 'the values in help\'s description, which takes the place of the scene\'s', staged(true, RECORDS, `${ALL} ${GUIDE}`, replaced), /the help picture description states every value/],
  ['V10', 'a value the first cue holds and the second does not, so the paragraph has them all from the second miss', staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, (miss) => { miss.pictureAfterMiss = 'The graph stays on the desk with Moss, 2 on it.'; }), JOINED],
  ['V10', 'a value the second cue holds and the first does not, so the paragraph has them all after the first miss', staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, (miss) => { miss.pictureThatStays = 'The graph stays, as it was, with Moss, 2 on it.'; }), JOINED],
  ['V10', 'the values in the cue for the second miss, beside the graph', staged(false, RECORDS, GUIDE, (miss) => { miss.pictureThatStays = `The graph stays. ${ALL}`; }), /miss\.pictureThatStays states every value/],
  ['V10', 'the values in the words about moving, beside the graph', staged(false, RECORDS, GUIDE, (miss) => { miss.childCanMove = `The pointer. ${ALL}`; }), /miss\.childCanMove states every value/],
];
for (const [rule, planted, change, message] of thirdReturn) {
  test(`${rule} refuses: ${planted}`, (t) => {
    const read = fixture(t, change).check();
    only(read, rule);
    refused(read, rule, message);
  });
}

test('the third return refuses no more than it should', (t) => {
  const ok = (change) => pass(fixture(t, change).check());
  // V8: the words apart, or in another scene; a card of two titles is held to what its one line is held to.
  ok(says(['Head', 'home.'], 'We head to our home together.'));
  ok(says(['Head', 'home.'], 'Home is where we should head.'));
  ok(({ helper, story }) => { helper.art.sheets[1].lines = ['Head', 'home.']; story.scenes[0].narration.text = HOME; });
  ok(says(['Forest', 'Trail', 'Harbor', 'Lights'], 'The first one says Forest Trail in big letters.'));
  ok(says(['Forest Trail Harbor Lights'], 'The first one says Forest Trail in big letters.'));
  // V8: the calm line is every scene's, so only a whole sentence of it is a reading of a card's lines.
  ok(oneCard('Take', 'all', 'the'));
  ok(oneCard('the', 'time', 'you', 'need.'));
  // V10: the two descriptions are never one paragraph when help's takes the place of the scene's.
  ok(staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, replaced));
  ok(staged(true, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, replaced));
  ok(staged(true, `${RECORDS} ${ALL}`, GUIDE, replaced));
  // V10: part of the data in the paragraph; and a sentence of help's that both cues hold is not printed in it.
  ok(staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. ${GUIDE}`));
  ok(staged(true, RECORDS, `Moss, 2. Bark, 3. ${GUIDE}`));
  ok(staged(false, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, (miss) => { miss.pictureAfterMiss = 'The graph stays on the desk with Moss, 2 on it.'; miss.pictureThatStays = 'The graph stays, as it was, with Moss, 2 on it.'; }));
  // V10: a cue is beside help's sheets, not the scene's.
  ok(({ helper }) => { bare(helper); helper.art.sheets = [GRAPH()]; helper.miss.art.sheets = [card('Try again with a card.')]; helper.miss.childCanMove = `The pointer. ${ALL}`; });
  // V10: a value is a whole number with nothing joined to it.
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 3.0.'));
  ok(tripsBeside('Grass, 4. Moss, 2. Bark, 3,000.'));
});

test('V10 reads the paragraph on the stage as the page writes it', () => {
  const texts = ['', RECORDS, `${RECORDS} Grass, 4.`, `Moss, 2. Bark, 3. ${GUIDE}`, `${RECORDS} ${GUIDE}`, 'the visitor checks the trip records', `Moss, 2!  Bark, 3? ${GUIDE}`, GUIDE, '  '];
  const cues = [undefined, '', 'Moss, 2.', `The graph stays. ${GUIDE}`, 'Bark, 3', 'the guide stands', '   '];
  let seen = 0;
  for (const stageMode of [undefined, 'preserve-givens', 'replace-after-trade']) {
    for (const base of texts) for (const help of texts) for (const pictureAfterMiss of cues) for (const pictureThatStays of cues) {
      const scene = { art: { description: base }, miss: { art: { description: help }, pictureAfterMiss, pictureThatStays, ...(stageMode ? { stageMode } : {}) } };
      for (const misses of [1, 2, 3, 4]) {
        // What the server sends (api/src/stories.js, helpOf): the cue by the number of misses, and the stage mode with "preserve-givens" when none is written.
        const sent = (value) => (typeof value === 'string' && value ? value : null);
        const picture = (Math.min(misses, 3) >= 2 && sent(pictureThatStays)) || sent(pictureAfterMiss);
        const child = { art: { description: base }, help: { art: { description: help }, picture, stageMode: stageMode ?? 'preserve-givens' } };
        assert.equal(stageWords(scene, misses), composeStageDescription(child), JSON.stringify({ stageMode, base, help, pictureAfterMiss, pictureThatStays, misses }));
        seen += 1;
      }
    }
  }
  assert.equal(seen, 3 * 9 * 9 * 7 * 7 * 4);
});
