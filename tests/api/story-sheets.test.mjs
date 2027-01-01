// Lesson Format 2, the sheets under a scene's picture (FORMAT2-IMPL-API-SCENE-SHEETS, spec
// FORMAT2-SPEC-ELA-VISUALS-WIRING v3, sections 3.3, 4.1 and 4.2): what the server sends of a scene's
// sheets, of the helper icons of its help, of the marks for moved pieces, and of the lesson's pin
// to a picture pack, to a child and to the parent's preview.
//
// Every lesson is invented and labelled TEST. The sheets, icons and marks below hold every kind of
// field once. They are not a lesson the checker would pass (one sheet has both a whole-picture mark
// and a point mark, for one): whether the values fit each other is the checker's work, not the server's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, RIGHT, WRONG, storyWorld, scene, answer, next } from './format2-world.mjs';
import { sheetsOf, marksOf, projectMovableProps } from '../../api/src/stories.js';

const ok = (res) => { assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };
const picture = (key, type = 'svg', width = 320, height = 300) => ({ key, type, width, height });
const SHEETS = [
  { id: 'map', heading: 'TEST Map', picture: picture('test-paths'), equivalent: 'TEST WORDS FOR THE MAP PICTURE.', caption: 'TEST CAPTION under the map.' },
  { id: 'glossary', heading: 'TEST Glossary', lines: ['TEST LINE one.', 'TEST LINE two.', 'TEST LINE three.'] },
  { id: 'bird', picture: picture('test-bird', 'webp', 1024, 768), equivalent: 'TEST WORDS FOR THE BIRD PICTURE.', covered: true },
];
const ICONS = [
  { sheet: 'map', picture: picture('icon-map', 'svg', 128, 128), equivalent: 'TEST WORDS FOR THE MAP ICON.' },
  { sheet: 'glossary', picture: picture('icon-glossary', 'svg', 128, 128), equivalent: 'TEST WORDS FOR THE GLOSSARY ICON.' },
  { sheet: 'bird', picture: picture('icon-bird', 'webp', 128, 128), equivalent: 'TEST WORDS FOR THE BIRD ICON.' },
];
const MARKS = [
  { spot: 'heading-spot', sheet: 'glossary', target: { on: 'heading' } },
  { spot: 'line-spot', sheet: 'glossary', target: { on: 'line', index: 2 } },
  { spot: 'picture-spot', sheet: 'map', target: { on: 'picture' } },
  { spot: 'caption-spot', sheet: 'map', target: { on: 'caption' } },
  { spot: 'row-spot', sheet: 'map', target: { on: 'anchor', name: 'grass-row', x: 0.34, y: 0.36, slots: 4, stepX: 0.14 } },
  { spot: 'point-spot', sheet: 'bird', target: { on: 'anchor', name: 'head', x: 0.86, y: 0.2, slots: 1 } },
];
const PIECES = { movableItems: [{ id: 'note-1', label: 'TEST Note' }], spots: MARKS.map((mark) => ({ id: mark.spot, label: `TEST ${mark.spot}`, capacity: 1 })) };
const PIN = { packId: '2-test-pictures', version: 4 };
const PIN_HASH = 'c'.repeat(64);

/** Names that must never be a field of a sheet, an icon or a mark: the props contract's eight, and the private manifest's. */
const FORBIDDEN = ['answer', 'correctSpot', 'expectedSpot', 'solution', 'targetValue', 'key', 'score', 'hint',
  'withheld', 'evidence', 'manifest', 'manifestSha256', 'protected', 'alt', 'anchors', 'data', 'kind', 'variantOf', 'longDesc', 'sha256', 'madeUp'];
const secret = (where, name) => `TEST SECRET ${where} ${name}`;
/** A value under every forbidden name, some of them nested as the manifest nests them. */
const secrets = (where) => ({
  ...Object.fromEntries(FORBIDDEN.map((name) => [name, secret(where, name)])),
  withheld: { text: secret(where, 'withheld text'), words: [secret(where, 'withheld word')] },
  evidence: [[0.1, 0.1, 0.5, 0.5], secret(where, 'evidence')],
  anchors: { head: { x: 0.5, y: 0.5, slots: 1, note: secret(where, 'anchor') } },
});
/** Every field name in `value`, each with the path to it. */
const namesIn = (value, at = '') => (Array.isArray(value) ? value.flatMap((one, i) => namesIn(one, `${at}[${i}]`))
  : value && typeof value === 'object' ? Object.entries(value).flatMap(([name, one]) => [{ name, at: `${at}.${name}` }, ...namesIn(one, `${at}.${name}`)]) : []);
/** The one place a forbidden name is the right name: the key of a picture. */
const PICTURE_KEY_AT = /\.picture\.key$/;
/** Nothing that was not to leave is in `whole`, and no forbidden name is in `parts` (the sheets, icons and marks of it). */
function noSecret(whole, parts, where) {
  const words = JSON.stringify(whole);
  assert.equal(words.includes('TEST SECRET'), false, `${where}: a value that was not to leave`);
  assert.equal(words.includes(PIN_HASH), false, `${where}: the hash of the pack's manifest`);
  const found = namesIn(parts).filter(({ name, at }) => FORBIDDEN.includes(name) && !(name === 'key' && PICTURE_KEY_AT.test(at)));
  assert.deepEqual(found, [], `${where}: a forbidden name among the sheets, icons and marks`);
}

/** Scene 2 of the TEST story with sheets, icons, marks and pieces, as a careless lesson might write them. */
const dirtyScene = () => ({
  art: { stage: 'plain', icons: structuredClone(ICONS), ...secrets('art'), sheets: SHEETS.map((sheet, i) => ({ ...secrets(`sheet ${i}`), ...structuredClone(sheet) })) },
  missArt: { stage: 'plain', ...secrets('help art'), icons: ICONS.map((icon, i) => ({ ...secrets(`icon ${i}`), ...structuredClone(icon) })) },
  miss: { ...structuredClone(PIECES), marks: MARKS.map((mark, i) => ({ ...secrets(`mark ${i}`), ...structuredClone(mark) })) },
});
const withSheets = (made = dirtyScene()) => (stories) => {
  const two = stories[0].scenes[1];
  Object.assign(two.art, made.art);
  Object.assign(two.miss.art, made.missArt);
  Object.assign(two.miss, made.miss);
  return stories;
};
const withPin = (pin = { ...PIN, manifestSha256: PIN_HASH, protected: ['test-bird'], ...secrets('pin') }) => (lesson) => ({ ...lesson, scenePictures: pin });
/** The sheets, icons and marks of one reply to a child. */
const partsOf = (reply) => [reply.scene.art?.sheets, reply.scene.art?.icons, reply.scene.help?.art?.sheets, reply.scene.help?.art?.icons, reply.scene.help?.marks];

test('SS1: a well-formed sheet, icon and mark are sent as the lesson writes them, and nothing beside them', () => {
  const made = dirtyScene();
  const before = structuredClone(made);
  const base = sheetsOf(made.art);
  assert.deepEqual(base, { stage: 'plain', sheets: SHEETS }, 'a scene\'s own art: the plain stage and the sheets, and no icon');
  assert.deepEqual(Object.keys(base.sheets[0]), ['id', 'heading', 'picture', 'equivalent', 'caption']);
  assert.deepEqual(Object.keys(base.sheets[0].picture), ['key', 'type', 'width', 'height']);
  assert.deepEqual(sheetsOf(made.missArt, { help: true, misses: 2 }), { icons: ICONS }, 'help art: the icons, and no stage');
  assert.deepEqual(marksOf(made.miss), MARKS);
  assert.deepEqual(made, before, 'the lesson is not changed');
  assert.notEqual(base.sheets[0], made.art.sheets[0], 'what is sent is a copy');
  assert.notEqual(base.sheets[0].picture, made.art.sheets[0].picture);
  assert.notEqual(base.sheets[1].lines, made.art.sheets[1].lines);
  for (const [i, mark] of marksOf(made.miss).entries()) { assert.notEqual(mark, made.miss.marks[i]); assert.notEqual(mark.target, made.miss.marks[i].target, `the target of mark ${i} is a copy`); }
  noSecret([base, sheetsOf(made.missArt, { help: true, misses: 3 }), marksOf(made.miss)], [base, sheetsOf(made.missArt, { help: true, misses: 3 }), marksOf(made.miss)], 'the three lists');
  // Help art may hold sheets of its own; they go through the same list of names.
  assert.deepEqual(sheetsOf({ sheets: made.art.sheets, icons: made.missArt.icons }, { help: true, misses: 1 }), { sheets: SHEETS });
  // Art with none of the new fields sends none of them.
  for (const none of [undefined, null, 'TEST words', 7, [], {}, { backdrop: 'backdrop', layers: [], description: 'TEST PICTURE: a bench.' }]) {
    assert.deepEqual(sheetsOf(none), {});
    assert.deepEqual(sheetsOf(none, { help: true, misses: 4 }), {});
  }
});

test('SS2: a sheet field that is not the kind of value it should be is left out; a sheet left with no picture and no lines is not sent', () => {
  const card = { id: 'card', lines: ['TEST LINE one.'] };
  const shown = { id: 'shown', picture: picture('test-paths'), equivalent: 'TEST WORDS FOR A PICTURE.' };
  const one = (sheet) => sheetsOf({ sheets: [sheet] }).sheets?.[0] ?? null;
  assert.deepEqual([one(card), one(shown)], [card, shown]);

  // The id: without a well-formed one there is no sheet.
  for (const id of [undefined, null, 7, '', 'Map', 'map sheet', '-map', 'a'.repeat(33), ['map'], { is: 'map' }]) assert.equal(one({ ...card, id }), null, `id ${JSON.stringify(id)}`);
  assert.deepEqual(one({ ...card, id: 'a'.repeat(32) }).id, 'a'.repeat(32));
  // The heading: 1 to 24 characters.
  for (const heading of [null, 7, '', 'T'.repeat(25), ['TEST Map'], { is: 'TEST Map' }, true]) assert.deepEqual(one({ ...card, heading }), card, `heading ${JSON.stringify(heading)}`);
  assert.equal(one({ ...card, heading: 'T'.repeat(24) }).heading, 'T'.repeat(24));

  // The picture: exactly its four fields. A fifth, a missing one or a wrong one, and it is no picture.
  const noPicture = (change, why) => {
    assert.equal(one({ ...shown, picture: change }), null, `${why}: a sheet with only that picture`);
    assert.deepEqual(one({ ...shown, ...card, id: 'shown', picture: change }), { id: 'shown', lines: card.lines }, `${why}: with lines, the lines stay and the picture's words go with the picture`);
  };
  const good = shown.picture;
  noPicture({ ...good, answer: 'TEST SECRET fifth key' }, 'a fifth key');
  noPicture({ ...good, alt: 'TEST SECRET alt' }, 'a manifest field');
  for (const gone of ['key', 'type', 'width', 'height']) { const less = { ...good }; delete less[gone]; noPicture(less, `no ${gone}`); noPicture({ ...less, extra: 1 }, `no ${gone}, with another in its place`); }
  for (const key of [7, '', 'Paths', 'test paths', '../secret', 'a/b', 'test.svg', '-test', 'a'.repeat(42), ['test-paths'], null]) noPicture({ ...good, key }, `key ${JSON.stringify(key)}`);
  for (const type of ['png', 'SVG', 'svg+xml', 'image/svg+xml', '', 7, null, ['svg']]) noPicture({ ...good, type }, `type ${JSON.stringify(type)}`);
  for (const side of [0, -320, 4097, 320.5, '320', null, Number.NaN, Number.POSITIVE_INFINITY, [320], true]) { noPicture({ ...good, width: side }, `width ${String(side)}`); noPicture({ ...good, height: side }, `height ${String(side)}`); }
  assert.deepEqual(one({ ...shown, picture: { ...good, width: 4096, height: 1 } }).picture, { ...good, width: 4096, height: 1 });
  for (const notOne of [null, 'test-paths', 7, [good], []]) noPicture(notOne, `picture ${JSON.stringify(notOne)}`);

  // A picture goes only with its words, and the words only with a picture.
  for (const equivalent of [undefined, null, 7, '', 'TEST', 'T'.repeat(601), ['TEST WORDS FOR A PICTURE.'], { is: 'TEST WORDS' }]) {
    assert.equal(one({ ...shown, equivalent }), null, `equivalent ${JSON.stringify(equivalent)?.slice(0, 30)}`);
    assert.deepEqual(one({ ...shown, ...card, id: 'shown', equivalent }), { id: 'shown', lines: card.lines });
  }
  assert.equal(one({ ...shown, equivalent: 'T'.repeat(600) }).equivalent.length, 600);
  assert.deepEqual(one({ ...card, equivalent: 'TEST WORDS FOR NO PICTURE.' }), card, 'words with no picture are not sent');

  // The lines: 1 to 6, each 1 to 120 characters, all of them or none.
  for (const lines of [undefined, null, 'TEST LINE', 7, [], [{ text: 'TEST LINE' }], ['TEST LINE', { answer: 'TEST SECRET line' }], ['TEST LINE', 7], ['TEST LINE', ''], ['TEST LINE', null], ['TEST LINE', ['TEST LINE']], ['T'.repeat(121)]]) {
    assert.equal(one({ ...card, lines }), null, `lines ${JSON.stringify(lines)?.slice(0, 40)}: a card with only those lines`);
    assert.deepEqual(one({ ...shown, lines }), shown, 'with a picture, the picture stays and no line is sent');
  }
  assert.deepEqual(one({ ...card, lines: ['T'.repeat(120)] }).lines, ['T'.repeat(120)]);
  const seven = Array.from({ length: 7 }, (_, i) => `TEST LINE ${i + 1}`);
  assert.deepEqual(one({ ...card, lines: seven }).lines, seven.slice(0, 6), 'a seventh line is cut off');
  assert.deepEqual(one({ ...card, lines: [...seven.slice(0, 6), { answer: 'TEST SECRET seventh' }] }).lines, seven.slice(0, 6));

  // The caption: 1 to 120 characters, under a picture.
  for (const caption of [null, 7, '', 'T'.repeat(121), ['TEST CAPTION'], { is: 'TEST CAPTION' }]) assert.deepEqual(one({ ...shown, caption }), shown, `caption ${JSON.stringify(caption)?.slice(0, 30)}`);
  assert.equal(one({ ...shown, caption: 'T'.repeat(120) }).caption.length, 120);
  assert.deepEqual(one({ ...card, caption: 'TEST CAPTION with no picture.' }), card, 'a caption with no picture is not sent');
  // Covered: the value true only. A sheet that says it is covered, in any form, is never sent with a caption.
  assert.deepEqual(one({ ...shown, covered: true }), { ...shown, covered: true });
  assert.deepEqual(one({ ...shown, covered: true, caption: 'TEST CAPTION that must stay away.' }), { ...shown, covered: true }, 'covered and captioned: covered');
  for (const covered of [false, 'true', 1, 0, null, 'yes', [true], { is: true }]) assert.deepEqual(one({ ...shown, covered, caption: 'TEST CAPTION that must stay away.' }), shown, `covered ${JSON.stringify(covered)}: not covered, and no caption`);
  assert.deepEqual(one({ ...card, covered: true }), card, 'a text card has nothing to cover');

  // What is not a sheet is dropped from the list; a second sheet with an id already used is dropped; a fourth is cut off.
  const many = (ids) => ids.map((id) => ({ ...card, id }));
  assert.deepEqual(sheetsOf({ sheets: [null, 'TEST words', 7, [card], { id: 'empty' }, { id: 'heading-only', heading: 'TEST' }, card, { ...shown, id: 'card' }, shown] }).sheets, [card, shown]);
  assert.deepEqual(sheetsOf({ sheets: many(['a', 'b', 'c', 'd', 'e']) }).sheets.map((sheet) => sheet.id), ['a', 'b', 'c']);
  assert.deepEqual(sheetsOf({ sheets: [null, { id: 'bad' }, ...many(['a', 'b', 'c', 'd'])] }).sheets.map((sheet) => sheet.id), ['a', 'b', 'c'], 'what is dropped does not take a place');
  for (const sheets of [undefined, null, 'TEST', 7, {}, { 0: card, length: 1 }, [], [null], [{ id: 'empty' }]]) assert.deepEqual(sheetsOf({ sheets }), {}, `sheets ${JSON.stringify(sheets)}`);
});

test('SS3: the stage is plain only on a scene\'s own art; icons are sent only in help, and only from the second miss', () => {
  for (const stage of ['PLAIN', 'plain ', '', 'card', true, 1, null, ['plain'], { is: 'plain' }]) assert.deepEqual(sheetsOf({ stage }), {}, `stage ${JSON.stringify(stage)}`);
  assert.deepEqual(sheetsOf({ stage: 'plain' }), { stage: 'plain' });
  for (const misses of [0, 1, 2, 3, 4]) assert.deepEqual(sheetsOf({ stage: 'plain' }, { help: true, misses }), {}, `help art at ${misses}: no stage`);
  // Icons.
  for (const misses of [0, 1, 2, 3, 4]) {
    assert.deepEqual(sheetsOf({ icons: ICONS }, { misses }), {}, `a scene's own art at ${misses}: no icon`);
    assert.deepEqual(sheetsOf({ icons: ICONS }, { help: true, misses }), misses >= 2 ? { icons: ICONS } : {}, `help art at ${misses}`);
  }
  assert.deepEqual(sheetsOf({ icons: ICONS }, { help: true }), {}, 'with no count of misses, no icon');
  const icon = ICONS[0];
  const one = (value) => sheetsOf({ icons: [value] }, { help: true, misses: 2 }).icons?.[0] ?? null;
  assert.deepEqual(one(icon), icon);
  assert.deepEqual(one({ ...icon, answer: 'TEST SECRET icon', withheld: { text: 'TEST SECRET' } }), icon, 'a name that is not one of the three is not copied');
  for (const gone of ['sheet', 'picture', 'equivalent']) { const less = { ...icon }; delete less[gone]; assert.equal(one(less), null, `an icon with no ${gone}`); }
  for (const sheet of [7, '', 'Map', 'map sheet', null, ['map']]) assert.equal(one({ ...icon, sheet }), null, `sheet ${JSON.stringify(sheet)}`);
  for (const equivalent of [7, '', 'TEST', 'T'.repeat(601), null, ['TEST WORDS FOR AN ICON.'], { is: 'TEST WORDS' }]) assert.equal(one({ ...icon, equivalent }), null, `equivalent ${JSON.stringify(equivalent)?.slice(0, 30)}`);
  for (const bad of [{ ...icon.picture, hint: 'TEST SECRET fifth key' }, { ...icon.picture, width: '128' }, { ...icon.picture, key: '../x' }, { key: 'icon-map', type: 'svg', width: 128 }, 'icon-map', null]) assert.equal(one({ ...icon, picture: bad }), null, `picture ${JSON.stringify(bad)}`);
  // What is not an icon is dropped; a second icon on one sheet is dropped; a fourth is cut off.
  const on = (sheets) => sheets.map((sheet) => ({ ...icon, sheet }));
  assert.deepEqual(sheetsOf({ icons: [null, 'TEST', 7, [icon], {}, icon, { ...ICONS[1], sheet: 'map' }, ICONS[1]] }, { help: true, misses: 2 }).icons, [icon, ICONS[1]]);
  assert.deepEqual(sheetsOf({ icons: on(['a', 'b', 'c', 'd']) }, { help: true, misses: 2 }).icons.map((made) => made.sheet), ['a', 'b', 'c']);
  for (const icons of [undefined, null, 'TEST', 7, {}, [], [null], ['map', 'glossary']]) assert.deepEqual(sheetsOf({ icons }, { help: true, misses: 3 }), {}, `icons ${JSON.stringify(icons)}`);
});

test('SS4: a mark is sent whole or not at all: a spot, a sheet, and a target with the fields its kind allows and no other', () => {
  const one = (mark) => marksOf({ marks: [mark] })[0] ?? null;
  /** The target as sent, or null when the mark is not sent. */
  const at = (target) => one({ spot: 's', sheet: 'map', target })?.target ?? null;
  for (const mark of MARKS) assert.deepEqual(one(mark), mark);
  assert.deepEqual(one({ ...MARKS[0], answer: 'TEST SECRET mark', correctSpot: 'TEST SECRET' }), MARKS[0], 'a name that is not one of the three is not copied');
  for (const gone of ['spot', 'sheet', 'target']) { const less = { ...MARKS[4] }; delete less[gone]; assert.equal(one(less), null, `a mark with no ${gone}`); }
  for (const id of [7, '', 'Spot', 'a spot', '-spot', 'a'.repeat(33), null, ['s'], { is: 's' }]) {
    assert.equal(one({ ...MARKS[0], spot: id }), null, `spot ${JSON.stringify(id)}`);
    assert.equal(one({ ...MARKS[0], sheet: id }), null, `sheet ${JSON.stringify(id)}`);
  }
  // The target.
  for (const target of [undefined, null, 'heading', 7, [], [{ on: 'heading' }], {}, { on: 'footer' }, { on: 'Heading' }, { on: ['heading'] }, { on: { is: 'heading' } }, { on: null }, { on: 7 }, { on: 'toString' }, { on: 'constructor' }]) assert.equal(at(target), null, `target ${JSON.stringify(target)}`);
  for (const on of ['heading', 'picture', 'caption']) {
    assert.deepEqual(at({ on }), { on });
    for (const extra of [{ index: 0 }, { name: 'head' }, { x: 0.5 }, { answer: 'TEST SECRET target' }, { correctSpot: true }]) assert.equal(at({ on, ...extra }), null, `${on} with ${Object.keys(extra)[0]}`);
  }
  // A line: a whole number from 0 that a card of six lines can hold.
  for (const index of [0, 1, 5]) assert.deepEqual(at({ on: 'line', index }), { on: 'line', index });
  for (const index of [undefined, null, -1, 6, 1.5, '0', Number.NaN, [0], true]) assert.equal(at({ on: 'line', index }), null, `index ${String(index)}`);
  assert.equal(at({ on: 'line' }), null, 'a line target with no index');
  assert.equal(at({ on: 'line', index: 0, name: 'head' }), null);
  assert.equal(at({ on: 'line', index: 0, answer: 'TEST SECRET target' }), null);
  // An anchor: name, x, y, slots, and stepX when it holds more than one.
  const point = { on: 'anchor', name: 'head', x: 0.86, y: 0.2, slots: 1 };
  const row = { on: 'anchor', name: 'grass-row', x: 0.34, y: 0.36, slots: 4, stepX: 0.14 };
  assert.deepEqual([at(point), at(row)], [point, row]);
  assert.deepEqual(at({ ...point, x: 0, y: 1 }), { ...point, x: 0, y: 1 }, 'the edges are on the picture');
  for (const gone of ['name', 'x', 'y', 'slots']) { const less = { ...point }; delete less[gone]; assert.equal(at(less), null, `an anchor with no ${gone}`); }
  for (const name of [7, '', 'Head', 'the head', '../x', null, ['head'], 'a'.repeat(42)]) assert.equal(at({ ...point, name }), null, `name ${JSON.stringify(name)}`);
  for (const far of ['0.5', -0.01, 1.01, 2, Number.NaN, Number.POSITIVE_INFINITY, null, [0.5], true]) { assert.equal(at({ ...point, x: far }), null, `x ${String(far)}`); assert.equal(at({ ...point, y: far }), null, `y ${String(far)}`); }
  for (const slots of [0, 5, -1, 2.5, '1', null, [1], true]) { assert.equal(at({ ...point, slots }), null, `slots ${String(slots)}`); assert.equal(at({ ...row, slots }), null, `slots ${String(slots)}, with a step`); }
  for (const slots of [2, 3, 4]) {
    assert.deepEqual(at({ ...row, slots }), { ...row, slots });
    assert.equal(at({ ...point, slots }), null, `${slots} places and no step`);
    for (const stepX of [0, -0.14, 1.01, '0.14', null, Number.NaN, [0.14]]) assert.equal(at({ ...row, slots, stepX }), null, `${slots} places, step ${String(stepX)}`);
  }
  assert.equal(at({ ...point, stepX: 0.14 }), null, 'one place with a step');
  for (const extra of [{ index: 0 }, { answer: 'TEST SECRET target' }, { evidence: [[0, 0, 1, 1]] }, { correctSpot: 's' }]) { assert.equal(at({ ...point, ...extra }), null); assert.equal(at({ ...row, ...extra }), null); }
  // What is not a mark is dropped from the list; a ninth is cut off; what is not a list sends none.
  const nine = Array.from({ length: 9 }, (_, i) => ({ spot: `s-${i}`, sheet: 'map', target: { on: 'heading' } }));
  assert.deepEqual(marksOf({ marks: [null, 'TEST', 7, [MARKS[0]], {}, { spot: 's' }, ...nine] }).map((mark) => mark.spot), nine.slice(0, 8).map((mark) => mark.spot));
  for (const marks of [undefined, null, 'TEST', 7, {}, [], [null], { 0: MARKS[0], length: 1 }]) assert.deepEqual(marksOf({ marks }), [], `marks ${JSON.stringify(marks)}`);
  for (const miss of [undefined, null, 'TEST', 7, [], [{ marks: MARKS }]]) assert.deepEqual(marksOf(miss), [], `miss ${JSON.stringify(miss)?.slice(0, 20)}`);
});

test('SS5: a child is sent the sheets with the scene, the icons from the second miss and the marks from the third, and never what lay beside them', async () => {
  const { a } = await storyWorld({ changeStories: withSheets(), changeLesson: withPin() });
  const first = ok(await next(a, 'scene-1'));
  const seen = [first];
  // No miss yet: the scene's own art, with its stage and sheets, and no help.
  assert.deepEqual(first.scene.art, { backdrop: 'backdrop', layers: ['guideIdle'], motion: 'roll-in', description: 'TEST PICTURE: 46 gears and 37 gears side by side.', stage: 'plain', sheets: SHEETS });
  assert.equal(first.scene.help, null);
  assert.deepEqual(first.scenePictures, PIN, 'the pack, by its id and version and no more');
  for (let miss = 1; miss <= 4; miss += 1) {
    const res = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    const back = ok(await scene(a));
    seen.push(res, back);
    for (const [how, reply] of [['the reply', res], ['coming back', back]]) {
      const where = `miss ${miss}, ${how}`;
      const { help } = reply.scene;
      assert.deepEqual(reply.scenePictures, PIN, where);
      assert.deepEqual([reply.scene.art.stage, reply.scene.art.sheets], ['plain', SHEETS], `${where}: the scene's own sheets stay`);
      assert.equal('icons' in reply.scene.art, false, `${where}: a scene's own art has no icon`);
      assert.equal('stage' in help.art, false, `${where}: help art never sets the stage`);
      assert.equal('sheets' in help.art, false, where);
      assert.deepEqual(help.art.icons, miss >= 2 ? ICONS : undefined, `${where}: the icons`);
      assert.deepEqual(help.marks, miss >= 3 ? MARKS : undefined, `${where}: the marks`);
      assert.equal(help.canMove, miss >= 3, where);
      assert.deepEqual([help.movableItems, help.spots], miss >= 3 ? [PIECES.movableItems, PIECES.spots] : [undefined, undefined], `${where}: the pieces`);
      const words = JSON.stringify(reply);
      if (miss < 2) for (const early of ['"icons"', 'icon-map', 'TEST WORDS FOR THE MAP ICON.']) assert.equal(words.includes(early), false, `${where}: ${early}`);
      if (miss < 3) for (const early of ['"marks"', '"target"', 'grass-row', 'heading-spot', 'point-spot', '"anchor"', '"stepX"']) assert.equal(words.includes(early), false, `${where}: ${early}`);
    }
  }
  // Once it is right the help that shows is the same help; the next scene starts with none of it.
  const right = ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.deepEqual([right.scene.help.marks, right.scene.help.art.icons], [MARKS, ICONS]);
  const after = ok(await next(a, 'scene-2'));
  seen.push(right, after);
  assert.deepEqual([after.scene.help, 'sheets' in after.scene.art, 'stage' in after.scene.art, after.scenePictures], [null, false, false, PIN]);
  for (const [i, reply] of seen.entries()) {
    noSecret(reply, partsOf(reply), `reply ${i}`);
    for (const name of ['manifestSha256', 'protected', 'withheld', 'evidence', 'manifest', 'anchors', 'correctSpot']) assert.equal(JSON.stringify(reply).includes(`"${name}"`), false, `reply ${i}: the name ${name}`);
    assert.deepEqual(Object.keys(reply.scenePictures), ['packId', 'version']);
    // The key is not read for a child: no answer is in any reply.
    assert.equal('answers' in reply.scene.action || 'explanation' in reply.scene.action, false);
  }
});

test('SS6: the parent\'s preview holds the same sheets, icons and marks as the child\'s third miss, the pack beside the other pins, and still the answers', async () => {
  const { a, parent } = await storyWorld({ changeStories: withSheets(), changeLesson: withPin() });
  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  const [gears, crate] = preview.stories;
  const read = gears.scenes[1];
  assert.deepEqual([preview.theme, preview.choicePictures, preview.scenePictures], [{ themeId: 'test-theme', version: 1 }, { packId: '2-math', version: 3 }, PIN]);
  assert.deepEqual(read.art, { backdrop: 'backdrop', layers: ['guideIdle'], motion: 'roll-in', description: 'TEST PICTURE: 46 gears and 37 gears side by side.', stage: 'plain', sheets: SHEETS });
  assert.deepEqual(read.miss.art, { backdrop: 'backdrop', layers: ['guideEncourage'], description: 'TEST MISS ART: the guide beside the gears.', icons: ICONS }, 'the help art: its icons, and no stage');
  assert.deepEqual(read.miss.marks, MARKS);
  // Field for field what the child is sent at the third miss.
  ok(await next(a, 'scene-1'));
  let third;
  for (let miss = 1; miss <= 3; miss += 1) third = ok(await answer(a, 'scene-2', WRONG['scene-2']));
  assert.deepEqual(read.art, third.scene.art);
  assert.deepEqual(read.miss.art, third.scene.help.art);
  for (const name of ['marks', 'movableItems', 'spots', 'stageMode']) assert.deepEqual(read.miss[name], third.scene.help[name], name);
  assert.deepEqual(preview.scenePictures, third.scenePictures);
  // The parent still reads the answer and its explanation where they always were: beside the question.
  assert.deepEqual(read.action.answers, [{ text: '83' }]);
  assert.equal(read.action.explanation, 'TEST STORY EXPLANATION: 46 + 37 = 83.');
  assert.deepEqual([gears.scenes[2].action.answers, crate.scenes[0].action.answers], [[{ text: 'TEST BIN B' }], [{ text: '64' }]]);
  const scenes = preview.stories.flatMap((story) => story.scenes);
  noSecret(preview, scenes.map((s) => [s.art?.sheets, s.art?.icons, s.miss?.art?.sheets, s.miss?.art?.icons, s.miss?.marks]), 'the parent\'s preview');
  for (const name of ['manifestSha256', 'protected', 'withheld', 'evidence', 'manifest', 'anchors', 'correctSpot']) assert.equal(JSON.stringify(preview).includes(`"${name}"`), false, `the name ${name}`);
  // A scene with none of the new fields, in the same lesson, holds none of them.
  for (const plainScene of [gears.scenes[0], gears.scenes[2], crate.scenes[0]]) {
    assert.deepEqual(['stage', 'sheets', 'icons'].filter((name) => name in plainScene.art), []);
    if (plainScene.miss) assert.deepEqual(['stage', 'sheets', 'icons'].filter((name) => name in plainScene.miss.art).concat('marks' in plainScene.miss ? ['marks'] : []), []);
  }
});

test('SS7: marks are sent only with the pieces they are for; help art that writes sheets or a stage sends the sheets and never the stage', async () => {
  // Marks, and no piece to move: to the child at the third miss and to the parent, no mark.
  const made = dirtyScene();
  delete made.miss.movableItems;
  made.missArt.sheets = structuredClone(SHEETS.slice(0, 2));
  const { a, parent } = await storyWorld({ changeStories: withSheets(made), changeLesson: withPin() });
  ok(await next(a, 'scene-1'));
  for (let miss = 1; miss <= 4; miss += 1) {
    const reply = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    const { help } = reply.scene;
    assert.deepEqual(['marks', 'movableItems', 'spots'].filter((name) => name in help), [], `miss ${miss}`);
    assert.equal(JSON.stringify(reply).includes('grass-row'), false, `miss ${miss}`);
    assert.deepEqual(help.art.sheets, SHEETS.slice(0, 2), `miss ${miss}: help art's own sheets, from the first miss`);
    assert.equal('stage' in help.art, false);
    noSecret(reply, partsOf(reply), `miss ${miss}`);
  }
  const read = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`)).stories[0].scenes[1].miss;
  assert.deepEqual(['marks', 'movableItems', 'spots'].filter((name) => name in read), []);
  assert.deepEqual([read.art.sheets, read.art.icons, 'stage' in read.art], [SHEETS.slice(0, 2), ICONS, false]);
  // The same without spots, by the list of names alone.
  const noSpots = { ...structuredClone(PIECES), marks: MARKS };
  delete noSpots.spots;
  assert.deepEqual('movableItems' in projectMovableProps(noSpots), false);
});

test('SS8: the pack is named only by a well-formed id and version; a lesson with no pack, and no sheets, is sent as before', async () => {
  // A lesson that writes none of this.
  const { a, parent, cleanup } = await storyWorld();
  const first = ok(await scene(a));
  assert.equal(first.scenePictures, null);
  assert.deepEqual(Object.keys(first.scene.art), ['backdrop', 'layers', 'description']);
  ok(await next(a, 'scene-1'));
  for (let miss = 1; miss <= 4; miss += 1) {
    const reply = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    assert.equal(reply.scenePictures, null);
    assert.deepEqual([Object.keys(reply.scene.art), Object.keys(reply.scene.help.art)], [['backdrop', 'layers', 'motion', 'description'], ['backdrop', 'layers', 'description']], `miss ${miss}`);
    assert.equal('marks' in reply.scene.help, false, `miss ${miss}`);
  }
  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  assert.equal(preview.scenePictures, null);
  assert.deepEqual(Object.keys(preview.stories[0].scenes[1].miss.art), ['backdrop', 'layers', 'description']);
  cleanup();
  // A pin that is not an id and a version names no pack, to the child or the parent.
  const BAD = [null, 'TEST', 7, [PIN], [], {}, { packId: '2-test-pictures' }, { version: 4 },
    ...['math', '6-math', '0-math', 'K-math', '2-Math', '2-', '2-math/../x', '../2-math', '2-math pictures', `2-${'a'.repeat(42)}`, 7, null, ['2-math']].map((packId) => ({ packId, version: 4 })),
    ...[0, -1, 1.5, '4', null, 1000000, Number.NaN, [4], 'latest'].map((version) => ({ packId: '2-test-pictures', version }))];
  for (const pin of BAD) {
    const world = await storyWorld({ changeLesson: withPin(pin) });
    assert.equal(ok(await scene(world.a)).scenePictures, null, `child: ${JSON.stringify(pin)}`);
    assert.equal(ok(await world.parent.get(`/api/parent/lesson-library/${L}/1/stories`)).scenePictures, null, `parent: ${JSON.stringify(pin)}`);
    world.cleanup();
  }
  // The edges that are an id and a version.
  for (const pin of [{ packId: 'k-a', version: 1 }, { packId: `5-${'a'.repeat(41)}`, version: 999999 }]) {
    const world = await storyWorld({ changeLesson: withPin({ ...pin, manifestSha256: PIN_HASH }) });
    assert.deepEqual(ok(await scene(world.a)).scenePictures, pin);
    world.cleanup();
  }
});
