// The picture sheets of a Format 2 story scene (spec slice S4): site/js/story-sheets.js, the
// picture address in site/js/story-ambient.js, and how site/js/story-player.js and
// site/js/story-parent-preview.js place them.
//
// The first part reads payload fields with no page at all. The second draws into a small stand-in
// page (tests/helpers/fake-dom.mjs). The third runs the real player in that page, fed by the real
// story routes of an invented TEST lesson (tests/helpers/story-sheets-fixture.mjs), so every reply
// has the shape the server gives. Sizes, widths and what a screen reader is told are measured in a
// real browser by tests/browser/story-sheets.e2e.mjs.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { FakeNode, fakePage, everyWord, hiddenFromReaders } from '../helpers/fake-dom.mjs';
import { ROOT } from '../helpers/server.mjs';
import { PACK, REAL, CAPTION, WORDS, SHEETS_2, ICONS_2, SPOTS_2, PIECES_2, SPOTS_3, NOTE_1, SPOTS_CARD, sheetsWorld } from '../helpers/story-sheets-fixture.mjs';

const boot = fakePage();
const app = boot.doc.createElement('main');
app.setAttribute('id', 'app');
boot.body.append(app);
globalThis.Node = FakeNode;
globalThis.document = boot.doc;
globalThis.window = boot.win;
globalThis.localStorage = boot.storage;

const { scenePictureUrl, MOST_SCENE_PICTURE_VERSION } = await import('../../site/js/story-ambient.js');
const sheetsMod = await import('../../site/js/story-sheets.js');
const { readSheets, readIcons, planMarks, sheetsOnScreen, sheetNames, buildSheetsBlock, pieceLook, pieceLabels, SHOW_WORDS_TEXT, VISIT_TEXT, RETURN_TEXT, FALLBACK_NOTE, NOTE_MARK_TEXT, POINTER_MARK_TEXT, PICTURE_SHEET_NAME, WORDS_SHEET_NAME } = sheetsMod;
const { createStoryPlayer, deriveMovableModel } = await import('../../site/js/story-player.js');
const { createPropsState, applyPropsOp } = await import('../../site/js/story-props.js');
const { buildParentStoriesCard } = await import('../../site/js/story-parent-preview.js');

const source = (file) => readFileSync(path.join(ROOT, file), 'utf8');
const clone = (value) => structuredClone(value);
const SPOTS = SPOTS_2.map(({ mark, ...spot }) => spot);
const MARKS = SPOTS_2.map((spot) => ({ spot: spot.id, ...clone(spot.mark) }));
const help2 = () => ({ level: 3, canMove: true, interactionMode: 'inventory-transfer', operations: ['move'], movableItems: clone(PIECES_2), spots: clone(SPOTS), marks: clone(MARKS), art: { icons: clone(ICONS_2) } });
const model2 = () => deriveMovableModel(help2());
const art2 = () => ({ stage: 'plain', sheets: clone(SHEETS_2) });
const PLACES_2 = SPOTS_2.reduce((sum, spot) => sum + spot.capacity, 0);
const draw = (options = {}) => {
  const page = fakePage();
  const view = buildSheetsBlock({ art: art2(), scenePictures: PACK, doc: page.doc, ...options });
  if (view) page.body.append(view.block);
  return { page, view, block: view?.block ?? null };
};
const marksOf = (root) => root.querySelectorAll('.story-mark');
const markAt = (root, spot, place = 0) => root.querySelector(`.story-mark[data-mark-spot="${spot}"][data-mark-place="${place}"]`);
const stateWith = (model, moves) => {
  const state = createPropsState(model);
  for (const [itemId, to] of moves) assert.equal(applyPropsOp(state, model, { op: 'move', itemId, to }).ok, true, `${itemId} to ${to}`);
  return state;
};

// ---------------------------------------------------------------------------------------------
// The picture address

test('a scene picture address is built only from a pinned pack, a safe key and a known type', () => {
  assert.equal(scenePictureUrl({ key: 'paths', type: 'svg' }, PACK), 'scene-pictures/2-ela-fern-bend-guide/v1/paths.svg');
  assert.equal(scenePictureUrl({ key: 'bird-perch', type: 'webp' }, { packId: 'k-science', version: 12 }), 'scene-pictures/k-science/v12/bird-perch.webp');
  // The version is at most six digits, as the checker (S1), the server (S3) and the publisher (S5) hold it.
  assert.equal(MOST_SCENE_PICTURE_VERSION, 999999);
  assert.equal(scenePictureUrl({ key: 'paths', type: 'svg' }, { ...PACK, version: 999999 }), 'scene-pictures/2-ela-fern-bend-guide/v999999/paths.svg');
  for (const version of [1000000, 0, -1, 1.5, '1', null, undefined, NaN, Infinity]) {
    assert.equal(scenePictureUrl({ key: 'paths', type: 'svg' }, { ...PACK, version }), null, `version ${String(version)}`);
  }
  for (const packId of ['../x', 'a/b', 'A-pack', '', 'a b', null, 7, 'x'.repeat(200)]) {
    assert.equal(scenePictureUrl({ key: 'paths', type: 'svg' }, { packId, version: 1 }), null, `pack ${String(packId).slice(0, 12)}`);
  }
  for (const key of ['../paths', 'a/b', 'paths.svg', '', 'a b', 'Paths', null, 7, '%2e%2e', 'x'.repeat(200)]) {
    assert.equal(scenePictureUrl({ key, type: 'svg' }, PACK), null, `key ${String(key).slice(0, 12)}`);
  }
  for (const type of ['png', 'jpg', 'gif', 'SVG', 'svg/', '', null, undefined]) {
    assert.equal(scenePictureUrl({ key: 'paths', type }, PACK), null, `type ${String(type)}`);
  }
  for (const pin of [null, undefined, {}, 'pack', { packId: PACK.packId }]) assert.equal(scenePictureUrl({ key: 'paths', type: 'svg' }, pin), null);
  assert.equal(scenePictureUrl(null, PACK), null);
  // Every file of the reviewed pack that this check uses has an address, and the file is there.
  for (const one of Object.values(REAL)) {
    const url = scenePictureUrl(one, PACK);
    assert.equal(url, `scene-pictures/${PACK.packId}/v${PACK.version}/${one.key}.${one.type}`);
    assert.ok(readFileSync(path.join(ROOT, 'site', url)).length > 0);
  }
});

// ---------------------------------------------------------------------------------------------
// Reading the payload

test('sheets are read again by the page: at most three, each with something to draw, every word within its length', () => {
  const read = readSheets(art2(), PACK);
  assert.deepEqual(read.map((s) => [s.id, s.heading, Boolean(s.picture), s.lines?.length ?? 0, s.caption, s.covered]), [
    ['map', 'TEST Map', true, 0, 'TEST CAPTION under the map.', false],
    ['glossary', 'TEST Glossary', false, 3, null, false],
    ['graph', 'TEST Graph', true, 0, null, false],
  ]);
  assert.deepEqual(read[0].picture, { url: 'scene-pictures/2-ela-fern-bend-guide/v1/paths.svg', width: 320, height: 430 });
  assert.equal(read[0].equivalent, WORDS.map);
  assert.deepEqual(readSheets(null), []);
  assert.deepEqual(readSheets({ sheets: 'map' }), []);
  assert.deepEqual(readSheets({ sheets: [null, 7, 'x', {}, { id: 'a' }] }, PACK), [], 'nothing to draw, nothing drawn');

  const four = [...SHEETS_2, { id: 'fourth', lines: ['TEST LINE.'] }];
  assert.deepEqual(readSheets({ sheets: four }, PACK).map((s) => s.id), ['map', 'glossary', 'graph'], 'a fourth sheet is not drawn');
  assert.deepEqual(readSheets({ sheets: [SHEETS_2[1], { ...SHEETS_2[1], heading: 'TEST Twin' }] }, PACK).map((s) => s.heading), ['TEST Glossary'], 'one sheet per id');
  for (const id of ['Map', 'a b', '-a', '', 'a'.repeat(33), '../a', 7, null]) {
    assert.deepEqual(readSheets({ sheets: [{ ...SHEETS_2[1], id }] }, PACK), [], `id ${String(id).slice(0, 8)}`);
  }

  // A picture is drawn only with its words; without them the sheet has only its lines, or is gone.
  for (const equivalent of [undefined, null, '', 'abcd', 'x'.repeat(601), 7]) {
    assert.deepEqual(readSheets({ sheets: [{ ...SHEETS_2[0], equivalent }] }, PACK), [], `words ${String(equivalent).slice(0, 8)}`);
    const both = readSheets({ sheets: [{ ...SHEETS_2[0], equivalent, lines: ['TEST LINE.'] }] }, PACK);
    assert.deepEqual([both.length, both[0].picture, both[0].equivalent, both[0].caption], [1, null, null, null], 'no caption without its picture');
  }
  for (const size of [{ width: 0 }, { height: 0 }, { width: 4097 }, { width: 1.5 }, { width: '320' }, { height: null }]) {
    assert.deepEqual(readSheets({ sheets: [{ ...SHEETS_2[0], picture: { ...SHEETS_2[0].picture, ...size } }] }, PACK), [], JSON.stringify(size));
  }
  // A picture with no address (no pin, or a key that is not safe) is kept: its words stand in for it.
  const noPin = readSheets(art2(), null);
  assert.deepEqual([noPin.length, noPin[0].picture.url, noPin[0].equivalent], [3, null, WORDS.map]);
  assert.equal(readSheets({ sheets: [{ ...SHEETS_2[0], picture: { ...SHEETS_2[0].picture, key: '../paths' } }] }, PACK)[0].picture.url, null);

  // Lines: six at most, each 1 to 120 characters; one that does not fit takes the others with it.
  const lines = (given) => readSheets({ sheets: [{ id: 'card', lines: given }] }, PACK)[0]?.lines ?? null;
  assert.equal(lines(['a', 'b', 'c', 'd', 'e', 'f']).length, 6);
  assert.equal(lines(['a', 'b', 'c', 'd', 'e', 'f', 'g']).length, 6);
  assert.equal(lines(['x'.repeat(120)]).length, 1);
  for (const bad of [['x'.repeat(121)], ['ok', ''], ['ok', 7], ['ok', null], [], 'a line']) assert.equal(lines(bad), null, JSON.stringify(bad).slice(0, 30));
  assert.equal(readSheets({ sheets: [{ ...SHEETS_2[1], heading: 'x'.repeat(25) }] }, PACK)[0].heading, null, 'a heading over 24 characters is not drawn');

  // The caption and the cover never stand together, and a cover needs a picture to cover.
  const bird = { id: 'bird', picture: { key: 'bird-perch', type: 'webp', width: 1024, height: 768 }, equivalent: WORDS.bird };
  const state = (sheet) => { const [one] = readSheets({ sheets: [sheet] }, PACK); return [one.covered, one.caption]; };
  assert.deepEqual(state({ ...bird, covered: true }), [true, null]);
  assert.deepEqual(state({ ...bird, caption: CAPTION }), [false, CAPTION]);
  assert.deepEqual(state({ ...bird, covered: true, caption: CAPTION }), [true, null], 'a covered sheet never shows a caption');
  assert.deepEqual(state({ ...bird, covered: false, caption: CAPTION }), [false, null], 'a sheet that names the cover at all shows no caption');
  assert.deepEqual(state({ id: 'card', lines: ['TEST LINE.'], covered: true }), [false, null]);
  assert.deepEqual(state({ ...bird, caption: 'x'.repeat(121) }), [false, null]);
});

test('help\'s own sheets take the place of the scene\'s; icons come all together or not at all', () => {
  const card = { sheets: [{ id: 'card', heading: 'TEST Help card', lines: ['TEST HELP LINE.'] }] };
  assert.deepEqual(sheetsOnScreen(art2(), null, PACK).map((s) => s.id), ['map', 'glossary', 'graph']);
  assert.deepEqual(sheetsOnScreen(art2(), { icons: ICONS_2 }, PACK).map((s) => s.id), ['map', 'glossary', 'graph']);
  assert.deepEqual(sheetsOnScreen(art2(), card, PACK).map((s) => s.id), ['card']);
  assert.deepEqual(sheetsOnScreen(art2(), { sheets: [{ id: 'bad' }] }, PACK).map((s) => s.id), ['map', 'glossary', 'graph'], 'help sheets with nothing to draw do not empty the screen');
  assert.deepEqual(sheetsOnScreen(null, null, PACK), []);

  const sheets = readSheets(art2(), PACK);
  const icons = (given, pin = PACK) => readIcons({ icons: given }, sheets, pin);
  assert.deepEqual(icons(ICONS_2), ICONS_2.map((one) => ({ sheet: one.sheet, url: `scene-pictures/${PACK.packId}/v1/${one.picture.key}.svg`, equivalent: one.equivalent })));
  assert.deepEqual(icons(ICONS_2.slice(0, 1)).length, 1);
  assert.deepEqual(readIcons(null, sheets, PACK), []);
  assert.deepEqual(icons([]), []);
  const broken = (change) => ICONS_2.map((one, i) => (i === 1 ? { ...one, ...change } : one));
  for (const [why, given] of [
    ['a sheet not on screen', broken({ sheet: 'card' })],
    ['two icons on one sheet', broken({ sheet: 'map' })],
    ['no words', broken({ equivalent: '' })],
    ['words too short', broken({ equivalent: 'abcd' })],
    ['a key that is not safe', broken({ picture: { ...ICONS_2[1].picture, key: '../x' } })],
    ['a type that is not drawn', broken({ picture: { ...ICONS_2[1].picture, type: 'png' } })],
    ['no size', broken({ picture: { key: 'icon-glossary', type: 'svg' } })],
    ['four icons', [...ICONS_2, ICONS_2[0]]],
    ['an icon that is not an object', [ICONS_2[0], null]],
  ]) assert.deepEqual(icons(given), [], why);
  assert.deepEqual(icons(ICONS_2, null), [], 'no pin, no icons');
});

test('marks are planned for every spot or for none', () => {
  const sheets = readSheets(art2(), PACK);
  const plan = planMarks(sheets, MARKS, model2());
  assert.deepEqual(plan.map((e) => [e.spot.id, e.sheet, e.on, e.holds]), [
    ['map-head', 'map', 'heading', 1], ['gloss-line', 'glossary', 'line', 1], ['map-whole', 'map', 'picture', 1],
    ['map-caption', 'map', 'caption', 1], ['moss-row', 'graph', 'anchor', 4], ['scale', 'graph', 'anchor', 1],
  ]);
  assert.deepEqual(plan[4].anchor, { name: 'moss-row', ...REAL.trips.anchors['moss-row'] }, 'the row is the pack\'s own: where it starts, how many places, how far apart');
  assert.deepEqual([REAL.trips.anchors['moss-row'].x, REAL.trips.anchors['moss-row'].y, REAL.trips.anchors['moss-row'].slots, REAL.trips.anchors['moss-row'].stepX], [0.309, 0.502, 4, 0.144]);
  assert.equal(plan[5].anchor.stepX, 0, 'a single place has no step');
  // The plan follows the tray's spot order, whatever order the marks came in.
  assert.deepEqual(planMarks(sheets, [...MARKS].reverse(), model2()).map((e) => e.spot.id), SPOTS_2.map((s) => s.id));

  const change = (at, to) => MARKS.map((mark, i) => (i === at ? { ...mark, ...to } : mark));
  const target = (at, to) => change(at, { target: { ...MARKS[at].target, ...to } });
  const spots = (at, to) => ({ ...model2(), spots: model2().spots.map((spot, i) => (i === at ? { ...spot, ...to } : spot)) });
  for (const [why, marks, model = model2(), on = sheets] of [
    ['no marks', []],
    ['marks that are not a list', { 0: MARKS[0] }],
    ['a spot with no mark', MARKS.slice(1)],
    ['a mark for a spot the tray does not have', change(0, { spot: 'elsewhere' })],
    ['two marks for one spot', change(1, { spot: 'map-head' })],
    ['a sheet that is not on screen', change(0, { sheet: 'card' })],
    ['a mark with no target', change(0, { target: null })],
    ['a kind of place that is not known', target(0, { on: 'corner' })],
    ['a heading the sheet does not have', change(0, { sheet: 'glossary' }), model2(), readSheets({ sheets: [SHEETS_2[0], { id: 'glossary', lines: SHEETS_2[1].lines }, SHEETS_2[2]] }, PACK)],
    ['a line past the last', target(1, { index: 3 })],
    ['a line before the first', target(1, { index: -1 })],
    ['a line that is not counted', target(1, { index: 1.5 })],
    ['lines on a picture sheet', change(1, { sheet: 'map' })],
    ['the picture of a text card', change(2, { sheet: 'glossary' })],
    ['a caption the sheet does not have', change(3, { sheet: 'graph' })],
    ['two marks on one place', change(3, { target: { on: 'heading' } })],
    ['a point outside the picture', target(4, { x: 1.2 })],
    ['a point with no name', target(4, { name: '' })],
    ['a point named unsafely', target(4, { name: 'Moss Row' })],
    ['a row of five', target(4, { slots: 5 })],
    ['a row of none', target(4, { slots: 0 })],
    ['a row with no step', target(4, { stepX: 0 })],
    ['a point on a text card', change(5, { sheet: 'glossary' })],
    ['two marks on one point', target(5, { name: 'moss-row' })],
    ['a spot that holds more than its row shows', MARKS, spots(4, { capacity: 5 })],
    ['a spot that holds two on a single place', MARKS, spots(0, { capacity: 2 })],
    ['a tray with an extra spot', MARKS, { ...model2(), spots: [...model2().spots, { id: 'extra', label: 'TEST extra', capacity: 1 }] }],
    ['no tray', MARKS, null],
    ['nine marks', Array.from({ length: 9 }, () => MARKS[0])],
  ]) assert.equal(planMarks(on, marks, model), null, why);
  // A picture marked as a whole and at points on it: no place is drawn at all, whichever mark or
  // spot comes first. The fixture's own marks keep the two apart (the whole map, points on the graph).
  const wholeGraph = change(2, { sheet: 'graph' });
  const spotsBackwards = { ...model2(), spots: [...model2().spots].reverse() };
  for (const [why, marks, model = model2()] of [
    ['the whole picture, then points on it', wholeGraph],
    ['points on a picture, then the whole of it', [...wholeGraph].reverse()],
    ['the same, with the tray\'s spots the other way round', wholeGraph, spotsBackwards],
    ['the same, both the other way round', [...wholeGraph].reverse(), spotsBackwards],
    ['the whole picture and one point only', wholeGraph.filter((mark) => mark.spot !== 'moss-row'), { ...model2(), spots: model2().spots.filter((spot) => spot.id !== 'moss-row') }],
    ['one point, then the whole picture', wholeGraph.filter((mark) => mark.spot !== 'moss-row').reverse(), { ...model2(), spots: model2().spots.filter((spot) => spot.id !== 'moss-row') }],
  ]) assert.equal(planMarks(sheets, marks, model), null, why);
  assert.equal(wholeGraph.filter((mark) => mark.sheet === 'graph').map((mark) => mark.target.on).sort().join(' '), 'anchor anchor picture', 'the set refused is one picture with its whole and two of its points');
  // What still fits: the whole of one picture with points on another, and the whole of a picture beside
  // its own heading and caption. A set with no whole-picture place, or with no point, is untouched.
  assert.deepEqual(plan.filter((e) => e.sheet === 'map').map((e) => e.on), ['heading', 'picture', 'caption']);
  const without = (drop) => [MARKS.filter((mark) => !drop.includes(mark.spot)), { ...model2(), spots: model2().spots.filter((spot) => !drop.includes(spot.id)) }];
  assert.deepEqual(planMarks(sheets, ...without(['map-whole'])).map((e) => e.on), ['heading', 'line', 'caption', 'anchor', 'anchor']);
  assert.deepEqual(planMarks(sheets, ...without(['moss-row', 'scale'])).map((e) => e.on), ['heading', 'line', 'picture', 'caption']);
  const drawnConflict = draw({ marks: clone(wholeGraph), model: model2() });
  assert.deepEqual([drawnConflict.view.usable, drawnConflict.block.dataset.marks, marksOf(drawnConflict.block).length, drawnConflict.block.querySelectorAll('.story-mark-tab').length, drawnConflict.view.visitButton(fakePage().doc.createElement('div'))], [false, 'none', 0, 0, null], 'drawn, such a set leaves no place, no tab and nothing to visit');

  // A covered picture has no caption to mark, and the page reads that from the sheet it was given.
  const covered = readSheets({ sheets: [{ id: 'bird', picture: { key: 'bird-perch', type: 'webp', width: 1024, height: 768 }, equivalent: WORDS.bird, covered: true, caption: CAPTION }] }, PACK);
  assert.equal(planMarks(covered, [{ spot: 's', sheet: 'bird', target: { on: 'caption' } }], { spots: [{ id: 's', label: 'TEST', capacity: 1 }] }), null);
});

// ---------------------------------------------------------------------------------------------
// Drawing

test('the block is drawn as the spec gives it, from text only, with one equivalent per picture', () => {
  assert.equal(buildSheetsBlock({ art: { description: 'TEST' }, scenePictures: PACK, doc: fakePage().doc }), null, 'no sheets, no block');
  const { block, view } = draw();
  assert.deepEqual([block.tagName, block.className, block.id, block.dataset.count, block.dataset.marks, view.usable, view.hasIcons], ['DIV', 'story-sheets', 'sheets', '3', 'none', false, false]);
  const grid = block.children[0];
  assert.deepEqual([block.children.length, grid.className, grid.dataset.count, grid.children.map((a) => `${a.tagName} ${a.dataset.sheet}`)], [1, 'story-sheets-grid', '3', ['ARTICLE map', 'ARTICLE glossary', 'ARTICLE graph']]);
  assert.equal(block.closest('.pictures'), null);
  assert.equal(block.querySelectorAll('.pictures').length, 0, 'the site\'s narrow picture column is not used');

  const [map, glossary, graph] = grid.children;
  const parts = (article) => article.querySelector('.story-sheet-card').children.map((el) => `${el.tagName}.${el.className.split(' ').pop()}`);
  assert.deepEqual(parts(map), ['DIV.story-sheet-head', 'DIV.story-sheet-picture', 'P.story-sheet-caption', 'BUTTON.story-sheet-words-btn', 'P.story-sheet-words']);
  assert.deepEqual(parts(glossary), ['DIV.story-sheet-head', 'P.story-sheet-line', 'P.story-sheet-line', 'P.story-sheet-line']);
  assert.deepEqual(parts(graph), ['DIV.story-sheet-head', 'DIV.story-sheet-picture', 'BUTTON.story-sheet-words-btn', 'P.story-sheet-words']);
  // The room for a marker and for an icon is in every heading row from the start, so nothing grows later.
  for (const article of grid.children) {
    assert.deepEqual(article.querySelector('.story-sheet-head').children.map((el) => [el.tagName, el.className, el.children.length]), [['H3', 'story-sheet-heading', 0], ['SPAN', 'story-sheet-slot is-mark', 0], ['SPAN', 'story-sheet-slot is-icon', 0]]);
    assert.equal(article.getAttribute('aria-labelledby'), article.querySelector('h3').id);
  }
  const img = map.querySelector('.story-sheet-picture > img');
  assert.deepEqual(img.attrs, { src: 'scene-pictures/2-ela-fern-bend-guide/v1/paths.svg', width: '320', height: '430', alt: WORDS.map });
  const button = map.querySelector('button');
  const wordsEl = map.querySelector('.story-sheet-words');
  assert.deepEqual([button.textContent, button.attrs.type, button.id, button.attrs['aria-expanded'], button.attrs['aria-controls'], button.attrs['aria-labelledby']], [SHOW_WORDS_TEXT, 'button', 'sheet-map-b', 'false', 'sheet-map-words', 'sheet-map-b sheet-map-h']);
  assert.deepEqual([wordsEl.id, wordsEl.hidden, wordsEl.textContent], ['sheet-map-words', true, WORDS.map]);
  assert.equal(map.querySelector('.story-sheet-caption').textContent, 'TEST CAPTION under the map.');
  assert.deepEqual(glossary.querySelectorAll('.story-sheet-line').map((p) => p.textContent), SHEETS_2[1].lines);
  assert.equal(marksOf(block).length, 0, 'no place is drawn before the tray is offered');
  assert.equal(block.querySelectorAll('.story-sheet-icon, .story-mark-tab, .story-visit').length, 0);
  assert.equal(view.visitButton(fakePage().doc.createElement('div')), null, 'and there is nothing to visit');

  // One equivalent at a time: the alt while the words are hidden, the paragraph while they show.
  const shown = new Set();
  const second = draw({ shown });
  const [img2, button2, words2] = ['.story-sheet-picture > img', '#sheet-graph-b', '#sheet-graph-words'].map((sel) => second.block.querySelector(sel));
  button2.click();
  assert.deepEqual([img2.attrs.alt, words2.hidden, button2.attrs['aria-expanded'], [...shown]], [WORDS.map, false, 'true', ['graph']], 'another sheet\'s picture keeps its alt');
  assert.equal(second.block.querySelectorAll('.story-sheet-picture > img')[1].attrs.alt, '', 'the picture is silent while its words show');
  // Drawn again for the same scene, the words are still showing; for a new scene (a new set), hidden.
  const again = draw({ shown });
  assert.deepEqual([again.block.querySelector('#sheet-graph-words').hidden, again.block.querySelector('#sheet-graph-b').attrs['aria-expanded'], again.block.querySelectorAll('.story-sheet-picture > img')[1].attrs.alt], [false, 'true', '']);
  again.block.querySelector('#sheet-graph-b').click();
  assert.deepEqual([again.block.querySelector('#sheet-graph-words').hidden, again.block.querySelectorAll('.story-sheet-picture > img')[1].attrs.alt, [...shown]], [true, WORDS.graph, []]);
  assert.equal(draw().block.querySelector('#sheet-graph-words').hidden, true);

  // Words arrive as text. Markup in a payload is shown as the characters it is, and never parsed.
  const sly = '<img src=x onerror=alert(1)>';
  const risky = draw({ art: { sheets: [{ id: 'card', heading: '<b>TEST</b>', lines: [sly] }, { ...SHEETS_2[0], caption: sly, equivalent: `${sly} TEST` }] } });
  assert.equal(risky.block.querySelectorAll('img').length, 1, 'only the sheet\'s own picture is an image');
  assert.equal(risky.block.querySelectorAll('b').length, 0);
  assert.deepEqual([risky.block.querySelector('h3').textContent, risky.block.querySelector('.story-sheet-line').textContent, risky.block.querySelector('.story-sheet-caption').textContent], ['<b>TEST</b>', sly, sly]);
  for (const file of ['site/js/story-sheets.js']) assert.equal(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(source(file)), false, `${file} parses no markup, sends nothing and stores nothing`);
});

test('every sheet has a spoken name: its heading, or a plain name that gives nothing of the picture away', () => {
  const pictureOf = (key) => ({ key, type: REAL[key].type, width: REAL[key].width, height: REAL[key].height });
  const bird = { id: 'bird', picture: pictureOf('bird-perch'), equivalent: WORDS.bird, covered: true, caption: CAPTION };
  const named = (sheets) => { const { block } = draw({ art: { sheets } }); return block.querySelectorAll('.story-sheet').map((a) => [a.dataset.sheet, a.getAttribute('aria-labelledby'), a.getAttribute('aria-label')]); };

  // A sheet with a heading is named by it, and by nothing else.
  assert.deepEqual(named(clone(SHEETS_2)), [['map', 'sheet-map-h', null], ['glossary', 'sheet-glossary-h', null], ['graph', 'sheet-graph-h', null]]);
  assert.equal(sheetNames(readSheets(art2(), PACK)).size, 0);
  // The covered picture has no heading: it is a picture sheet, and that is all its name says.
  assert.deepEqual(named([bird]), [['bird', null, PICTURE_SHEET_NAME]]);
  const covered = draw({ art: { sheets: [bird] } });
  assert.equal(everyWord(covered.block).includes(CAPTION), false, 'the caption withheld by the cover is nowhere on the sheet');
  assert.equal(/zebra|shapes|field/i.test(PICTURE_SHEET_NAME + WORDS_SHEET_NAME), false, 'a plain name has no word of a caption or of a picture\'s words');
  assert.deepEqual([PICTURE_SHEET_NAME, WORDS_SHEET_NAME], ['Picture sheet', 'Word sheet']);
  // The name does not depend on the cover: the same sheet, caption showing, is named the same.
  assert.deepEqual(named([{ ...bird, covered: undefined }].map(({ covered: _c, ...sheet }) => sheet)), [['bird', null, PICTURE_SHEET_NAME]]);
  // A text card with no heading, and a sheet that has both a picture and lines.
  assert.deepEqual(named([{ id: 'card', lines: ['TEST LINE one.'] }]), [['card', null, WORDS_SHEET_NAME]]);
  assert.deepEqual(named([{ id: 'both', picture: pictureOf('paths'), equivalent: WORDS.map, lines: ['TEST LINE one.'] }]), [['both', null, PICTURE_SHEET_NAME]]);
  // One of each kind keeps the plain name; two of a kind also say where they stand among the sheets on screen.
  assert.deepEqual(named([bird, { id: 'card', lines: ['TEST LINE one.'] }, clone(SHEETS_2[2])]), [['bird', null, PICTURE_SHEET_NAME], ['card', null, WORDS_SHEET_NAME], ['graph', 'sheet-graph-h', null]]);
  assert.deepEqual(named([clone(SHEETS_2[0]), bird, { id: 'other', picture: pictureOf('trips'), equivalent: WORDS.graph }]), [['map', 'sheet-map-h', null], ['bird', null, `${PICTURE_SHEET_NAME}, 2 of 3`], ['other', null, `${PICTURE_SHEET_NAME}, 3 of 3`]]);
  assert.deepEqual(named([{ id: 'a', lines: ['TEST LINE one.'] }, { id: 'b', lines: ['TEST LINE two.'] }]), [['a', null, `${WORDS_SHEET_NAME}, 1 of 2`], ['b', null, `${WORDS_SHEET_NAME}, 2 of 2`]]);
  // A helper icon gives a heading-less sheet a heading row, and still no name but the plain one.
  const iconed = draw({ art: { sheets: [{ id: 'graph', picture: pictureOf('trips'), equivalent: WORDS.graph }] }, helpArt: { icons: [clone(ICONS_2[2])] } });
  assert.deepEqual([iconed.block.querySelectorAll('.story-sheet-icon').length, iconed.block.querySelector('.story-sheet').getAttribute('aria-label'), iconed.block.querySelectorAll('h3').length], [1, PICTURE_SHEET_NAME, 0]);
  // The name is spoken, never drawn, and is the sheet's own: the words button keeps its wording.
  assert.equal(covered.block.textContent.includes(PICTURE_SHEET_NAME), false);
  assert.deepEqual([covered.block.querySelector('button').textContent, covered.block.querySelector('button').getAttribute('aria-labelledby')], [SHOW_WORDS_TEXT, null]);
});

test('a lone sheet is held to twice its picture; two ids never meet on one page', () => {
  const bird = { id: 'bird', picture: { key: 'bird-perch', type: 'webp', width: REAL['bird-perch'].width, height: REAL['bird-perch'].height }, equivalent: WORDS.bird };
  const one = draw({ art: { sheets: [{ ...bird, covered: true }] } });
  assert.equal(one.block.querySelector('.story-sheets-grid').style.maxWidth, '2052px');
  assert.equal(draw({ art: { sheets: [clone(SHEETS_2[2])] } }).block.querySelector('.story-sheets-grid').style.maxWidth, '644px');
  assert.equal(draw().block.querySelector('.story-sheets-grid').style.maxWidth, undefined, 'three sheets share the row');
  assert.equal(draw({ art: { sheets: [clone(SHEETS_2[1])] } }).block.querySelector('.story-sheets-grid').style.maxWidth, undefined, 'a text card has no picture to be twice of');
  // The covered picture: a strip that says nothing, no caption, and no heading row when there is no heading.
  const card = one.block.querySelector('.story-sheet-card');
  assert.deepEqual(card.children.map((el) => el.className.split(' ').pop()), ['story-sheet-picture', 'story-sheet-cover', 'story-sheet-words-btn', 'story-sheet-words']);
  assert.deepEqual([card.querySelector('.story-sheet-cover').attrs['aria-hidden'], card.querySelector('.story-sheet-cover').textContent, card.querySelector('button').attrs['aria-labelledby'] ?? null, one.block.querySelector('article').attrs['aria-labelledby'] ?? null], ['true', '', null, null]);
  assert.equal(everyWord(one.block).includes(CAPTION), false);

  const page = fakePage();
  const a = buildSheetsBlock({ art: art2(), scenePictures: PACK, doc: page.doc, idBase: 'pv0-sheet' });
  const b = buildSheetsBlock({ art: art2(), scenePictures: PACK, doc: page.doc, idBase: 'pv1-sheet' });
  page.body.append(a.block, b.block);
  const ids = page.body.all().map((el) => el.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('pv0-sheets') && ids.includes('pv1-sheet-map-b'));
  for (const el of page.body.all()) {
    for (const name of ['aria-labelledby', 'aria-controls']) {
      for (const id of (el.attrs[name] ?? '').split(' ').filter(Boolean)) assert.ok(el.closest('.story-sheets').querySelector(`#${id}`), `${name} ${id} points inside its own block`);
    }
  }
});

test('icons take the room kept for them; one that fails takes the others with it', () => {
  const { block, view } = draw({ helpArt: { icons: clone(ICONS_2) } });
  assert.equal(view.hasIcons, true);
  const icons = block.querySelectorAll('.story-sheet-icon');
  assert.deepEqual(icons.map((img) => [img.closest('article').dataset.sheet, img.parentNode.className, img.attrs.src, img.attrs.width, img.attrs.height, img.attrs.alt]),
    ICONS_2.map((one) => [one.sheet, 'story-sheet-slot is-icon', `scene-pictures/${PACK.packId}/v1/${one.picture.key}.svg`, '40', '40', one.equivalent]));
  assert.equal(marksOf(block).length, 0, 'icons bring no places with them');
  icons[1].dispatch('error');
  assert.deepEqual([block.querySelectorAll('.story-sheet-icon').length, block.dataset.icons, block.querySelectorAll('.story-sheet-slot.is-icon').length], [0, 'none', 3], 'every icon goes; the room stays');
  assert.equal(block.querySelectorAll('.story-sheet-picture > img').length, 2, 'the sheets\' own pictures are untouched');
  // An icon on a sheet with no heading gets a heading row of its own.
  const bare = draw({ art: { sheets: [{ id: 'card', lines: ['TEST LINE.'] }] }, helpArt: { icons: [{ ...ICONS_2[1], sheet: 'card' }] } });
  assert.deepEqual(bare.block.querySelector('.story-sheet-head').children.map((el) => el.className), ['story-sheet-slot is-mark', 'story-sheet-slot is-icon']);
  assert.equal(draw({ helpArt: { icons: [{ ...ICONS_2[0], sheet: 'elsewhere' }] } }).view.hasIcons, false);
});

test('every place is one empty outline, hidden from readers, and only shows what the tray\'s state says', () => {
  const model = model2();
  const { block, view } = draw({ helpArt: help2().art, marks: clone(MARKS), model });
  assert.deepEqual([view.usable, block.dataset.marks], [true, 'shown']);
  const marks = marksOf(block);
  assert.equal(marks.length, PLACES_2);
  for (const mark of marks) {
    assert.deepEqual([mark.tagName, mark.className, mark.attrs['aria-hidden'], mark.textContent, mark.attrs.tabindex ?? null, mark.attrs.role ?? null, mark.listeners.size], ['SPAN', 'story-mark is-empty', 'true', '', null, null, 0], 'a place is a picture of the tray, never a control');
    assert.equal(hiddenFromReaders(mark), true);
  }
  const where = (spot, place = 0) => { const mark = markAt(block, spot, place); return [mark.closest('article').dataset.sheet, mark.parentNode.className, mark.dataset.markAt ?? null]; };
  assert.deepEqual(where('map-head'), ['map', 'story-sheet-slot is-mark', null]);
  assert.deepEqual(where('gloss-line'), ['glossary', 'story-sheet-line', null]);
  assert.equal(markAt(block, 'gloss-line').parentNode.textContent, SHEETS_2[1].lines[1], 'the second line, as the mark names it');
  assert.deepEqual(where('map-whole'), ['map', 'story-mark-tab', null]);
  assert.equal(markAt(block, 'map-whole').parentNode.parentNode.tagName, 'ARTICLE', 'the tab stands above the card, over no part of the picture');
  assert.deepEqual(where('map-caption'), ['map', 'story-sheet-caption', null]);
  assert.equal(markAt(block, 'map-caption').parentNode.children[0], markAt(block, 'map-caption'), 'the place stands before the caption\'s words');
  for (let place = 0; place < 4; place += 1) {
    const mark = markAt(block, 'moss-row', place);
    assert.deepEqual(where('moss-row', place), ['graph', 'story-sheet-picture', 'picture']);
    assert.deepEqual(mark.style, { left: `${((0.309 + place * 0.144) * 100).toFixed(4)}%`, top: '50.2000%' }, `place ${place} of the row`);
  }
  assert.deepEqual(markAt(block, 'scale').style, { left: `${(REAL.trips.anchors.scale.x * 100).toFixed(4)}%`, top: `${(REAL.trips.anchors.scale.y * 100).toFixed(4)}%` });
  assert.equal(everyWord(block).includes('TEST Moss row'), false, 'a spot\'s name is said by the tray, not by the sheet');

  // The tray's state is the only state. Drawing it changes the look of places and nothing else.
  const looks = () => Object.fromEntries(marksOf(block).filter((m) => m.classList.contains('is-filled')).map((m) => [`${m.dataset.markSpot} ${m.dataset.markPlace}`, `${m.dataset.pieceId} ${m.className} "${m.textContent}"`]));
  view.sync(createPropsState(model));
  assert.deepEqual(looks(), {});
  const state = stateWith(model, [['note-b', 'map-head'], ['note-a', 'gloss-line'], ['counter-3', 'moss-row'], ['counter-1', 'moss-row'], ['counter-5', 'scale'], ['counter-2', 'map-whole']]);
  const before = JSON.stringify([...state.spotOf]);
  view.sync(state);
  assert.deepEqual(looks(), {
    'map-head 0': 'note-b story-mark is-filled is-note "2"', 'gloss-line 0': 'note-a story-mark is-filled is-note "1"', 'map-whole 0': 'counter-2 story-mark is-filled is-counter ""',
    'moss-row 0': 'counter-1 story-mark is-filled is-counter ""', 'moss-row 1': 'counter-3 story-mark is-filled is-counter ""', 'scale 0': 'counter-5 story-mark is-filled is-counter ""',
  });
  assert.equal(JSON.stringify([...state.spotOf]), before, 'drawing the state does not change it');
  assert.equal(marksOf(block).length, PLACES_2);
  for (const mark of marksOf(block)) {
    assert.equal(hiddenFromReaders(mark), true);
    if (mark.dataset.markSpot === 'moss-row' || mark.dataset.markSpot === 'scale') assert.equal(mark.dataset.markAt, 'picture', 'a place on a picture stays where its point is, filled or empty');
  }
  assert.equal(applyPropsOp(state, model, { op: 'move', itemId: 'counter-1', to: null }).ok, true);
  view.sync(state);
  assert.equal(looks()['moss-row 0'], 'counter-3 story-mark is-filled is-counter ""', 'the row closes up from the left, as the tray\'s box does');
  assert.equal(looks()['moss-row 1'], undefined);
  assert.equal(markAt(block, 'moss-row', 1).attrs['data-piece-id'], undefined);
  view.sync(createPropsState(model));
  assert.deepEqual(looks(), {});
  view.sync(null);
  view.sync({});
  assert.deepEqual(looks(), {}, 'no state, nothing drawn');
});

test('a note and the pointer are labelled chips and a counter is a plain round one, in every kind of place and in a fallback row', () => {
  // The signs are drafts. Neither is a letter or a digit, so neither reads as part of a word or as a count.
  assert.deepEqual([NOTE_MARK_TEXT, POINTER_MARK_TEXT], ['\u2261', '\u25C6']);
  for (const sign of [NOTE_MARK_TEXT, POINTER_MARK_TEXT]) assert.equal(/^[^\p{L}\p{N}\s]$/u.test(sign), true, `${sign} is one sign, not a letter or a digit`);
  assert.notEqual(NOTE_MARK_TEXT, POINTER_MARK_TEXT);

  // Which look a piece has. The pointer and a counter are both of kind `piece`; the pointer is known by its id.
  const piece = (id, kind = 'piece') => ({ id, label: `TEST ${id}`, kind });
  assert.deepEqual(['pointer', 'pointer-2', 'counter-1', 'pointers', 'my-pointer', 'Pointer'].map((id) => pieceLook(piece(id))), ['pointer', 'pointer', 'counter', 'counter', 'counter', 'counter']);
  assert.deepEqual([pieceLook(piece('pointer', 'note')), pieceLook(piece('question', 'note')), pieceLook({ id: 7, kind: 'piece' }), pieceLook(null)], ['note', 'note', 'counter', 'counter']);
  const notes = (count) => Array.from({ length: count }, (_, i) => piece(`note-${i + 1}`, 'note'));
  assert.deepEqual([...pieceLabels([piece('counter-1'), ...notes(3), piece('pointer')])], [['note-1', '1'], ['note-2', '2'], ['note-3', '3'], ['pointer', POINTER_MARK_TEXT]], 'two to nine notes are numbered in the tray\'s order; a counter has no label');
  assert.deepEqual([...pieceLabels(notes(1)).values()], [NOTE_MARK_TEXT], 'a lone note is not left blank, and is not called 1');
  assert.deepEqual([...pieceLabels(notes(9)).values()], ['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  assert.deepEqual([...new Set(pieceLabels(notes(10)).values())], [NOTE_MARK_TEXT], 'ten notes have no room for a number each, and are not left blank');
  assert.deepEqual([pieceLabels(null).size, pieceLabels([]).size], [0, 0]);

  // The four inventories of the lesson's plan, each placed on a heading, a line, a caption, the
  // whole-picture tab and points of a picture; then with that picture gone; then through a
  // return, Undo, a redraw (a further wrong answer) and Reset.
  const inventories = [
    ['a lone note', notes(1), () => ['is-note', NOTE_MARK_TEXT]],
    ['three notes', notes(3), (at) => ['is-note', String(at + 1)]],
    ['the pointer', [piece('pointer')], () => ['is-pointer', POINTER_MARK_TEXT]],
    ['eight counters', Array.from({ length: 8 }, (_, i) => piece(`counter-${i + 1}`)), () => ['is-counter', '']],
  ];
  const seen = (block) => Object.fromEntries(marksOf(block).map((m) => [`${m.dataset.markSpot} ${m.dataset.markPlace}`, [m.className, m.textContent, m.dataset.pieceId ?? null]]));
  const looksSeen = new Set();
  for (const [name, pieces, want] of inventories) {
    const model = deriveMovableModel({ ...help2(), movableItems: clone(pieces) });
    const expected = (state) => Object.fromEntries(SPOTS_2.flatMap((spot) => {
      const holders = state.order.filter((id) => state.spotOf.get(id) === spot.id);
      return Array.from({ length: spot.capacity }, (_, place) => {
        const held = holders[place];
        const [look, text] = held ? want(pieces.findIndex((one) => one.id === held)) : [null, ''];
        return [`${spot.id} ${place}`, [held ? `story-mark is-filled ${look}` : 'story-mark is-empty', text, held ?? null]];
      });
    }));
    // Every piece goes somewhere in turn, over every kind of place; the row of four takes what is left.
    const spots = ['scale', 'map-head', 'gloss-line', 'map-caption', 'map-whole', 'moss-row', 'moss-row', 'moss-row'];
    for (const first of pieces.length === 1 ? spots.slice(0, 6) : [null]) {
      const moves = first ? [[pieces[0].id, first]] : pieces.map((one, at) => [one.id, spots[at]]);
      const state = stateWith(model, moves);
      const onPicture = draw({ marks: clone(MARKS), model });
      onPicture.view.sync(state);
      assert.deepEqual(seen(onPicture.block), expected(state), `${name}: ${moves.join(' | ')}`);
      for (const [className] of Object.values(seen(onPicture.block))) looksSeen.add(className);
      for (const mark of marksOf(onPicture.block)) assert.equal(hiddenFromReaders(mark), true, `${name}: a labelled chip is still hidden from readers`);
      assert.equal(everyWord(onPicture.block).includes('TEST note'), false, 'a chip never carries the piece\'s name');

      // The graph picture cannot be drawn: its points become rows, and the chips are the same chips.
      const rows = draw({ marks: clone(MARKS), model });
      rows.block.querySelector('[data-sheet="graph"] .story-sheet-picture > img').dispatch('error');
      rows.view.sync(state);
      assert.equal(rows.block.dataset.movement, FALLBACK_NOTE);
      assert.equal(rows.block.querySelectorAll('.story-mark-row .story-mark').length, 5);
      assert.deepEqual(seen(rows.block), expected(state), `${name}, picture gone: ${moves.join(' | ')}`);

      // A return empties the place; Undo fills it again; a block drawn anew from the same state
      // (as after a further wrong answer) shows the same; Reset empties every place.
      for (const view of [onPicture, rows]) {
        const live = stateWith(model, moves);
        const [lastPiece] = moves[moves.length - 1];
        assert.equal(applyPropsOp(live, model, { op: 'move', itemId: lastPiece, to: null }).ok, true);
        view.view.sync(live);
        assert.deepEqual(seen(view.block), expected(live), `${name}: after a return`);
        assert.equal(Object.values(seen(view.block)).filter(([className, text]) => className === 'story-mark is-empty' && text === '').length, PLACES_2 - moves.length + 1);
        assert.equal(applyPropsOp(live, model, { op: 'undo' }).ok, true);
        view.view.sync(live);
        assert.deepEqual(seen(view.block), expected(state), `${name}: after Undo`);
        const again = draw({ marks: clone(MARKS), model });
        if (view === rows) again.block.querySelector('[data-sheet="graph"] .story-sheet-picture > img').dispatch('error');
        again.view.sync(live);
        assert.deepEqual(seen(again.block), expected(state), `${name}: drawn anew from the same state`);
        assert.equal(applyPropsOp(live, model, { op: 'reset' }).ok, true);
        view.view.sync(live);
        assert.deepEqual(Object.values(seen(view.block)).map(([className, text, id]) => `${className}|${text}|${id}`), Array(PLACES_2).fill('story-mark is-empty||null'), `${name}: after Reset`);
      }
    }
  }
  assert.deepEqual([...looksSeen].sort(), ['story-mark is-empty', 'story-mark is-filled is-counter', 'story-mark is-filled is-note', 'story-mark is-filled is-pointer']);
});

test('marks that do not fit draw no place at all, and the sheets are as they were', () => {
  const plain = draw();
  const shape = (block) => block.all().map((el) => `${el.tagName}.${el.className}`);
  for (const [why, marks, model] of [
    ['one mark names a sheet that is not on screen', MARKS.map((m, i) => (i === 5 ? { ...m, sheet: 'card' } : m)), model2()],
    ['one spot has no mark', MARKS.slice(0, 5), model2()],
    ['the tray is not offered', clone(MARKS), null],
    ['no marks came', null, model2()],
  ]) {
    const { block, view } = draw({ marks, model });
    assert.deepEqual([view.usable, block.dataset.marks, marksOf(block).length, block.querySelectorAll('.story-mark-tab, .story-mark-rows').length], [false, 'none', 0, 0], why);
    assert.deepEqual(shape(block), shape(plain.block), `${why}: the same sheets as with no help`);
    view.sync(stateWith(model2(), [['note-a', 'map-head']]));
    assert.equal(marksOf(block).length, 0);
    assert.equal(view.visitButton(fakePage().doc.createElement('div')), null);
  }
});

test('a picture that cannot be drawn: words in its place, a row for each of its points, and the view named a fallback', () => {
  const model = model2();
  const { block, view } = draw({ helpArt: help2().art, marks: clone(MARKS), model });
  const graph = block.querySelector('[data-sheet="graph"]');
  const map = block.querySelector('[data-sheet="map"]');
  view.sync(stateWith(model, [['counter-1', 'moss-row'], ['counter-2', 'moss-row']]));
  assert.equal(block.dataset.movement, undefined);
  graph.querySelector('.story-sheet-picture > img').dispatch('error');
  assert.deepEqual([graph.dataset.picture, graph.querySelectorAll('img.story-sheet-icon').length, graph.querySelectorAll('.story-sheet-picture > img').length, graph.querySelector('.story-sheet-picture').hidden], ['failed', 1, 0, true]);
  const [button, wordsEl] = [graph.querySelector('button'), graph.querySelector('.story-sheet-words')];
  assert.deepEqual([button.hidden, button.attrs['aria-expanded'], wordsEl.hidden, wordsEl.textContent], [true, 'true', false, WORDS.graph]);
  button.click();
  assert.equal(wordsEl.hidden, false, 'there is no picture to go back to');
  const rows = graph.querySelectorAll('.story-mark-row');
  assert.deepEqual(rows.map((row) => [row.dataset.markSpot, row.querySelectorAll('.story-mark').length, row.querySelector('.story-mark-row-label').textContent]), [['moss-row', 4, 'TEST Moss row'], ['scale', 1, 'TEST Scale']]);
  assert.deepEqual([graph.querySelector('.story-mark-rows').attrs['aria-hidden'], graph.querySelector('.story-mark-rows').parentNode.className], ['true', 'story-sheet-card']);
  for (const mark of graph.querySelectorAll('.story-mark')) {
    assert.deepEqual([mark.dataset.markAt ?? null, mark.style, hiddenFromReaders(mark)], [null, { left: '', top: '' }, true], 'a place in a row is not pinned to a point of a picture that is gone');
  }
  assert.deepEqual(graph.querySelectorAll('.story-mark').map((m) => m.dataset.pieceId ?? null), ['counter-1', 'counter-2', null, null, null], 'the pieces already placed are still shown');
  assert.equal(block.dataset.movement, FALLBACK_NOTE);
  assert.equal(FALLBACK_NOTE, 'fallback, movement not proved');
  assert.equal(marksOf(block).length, PLACES_2, 'no place is lost and none is added');
  // The other sheets go on as before, and the rows follow the tray like any place.
  assert.deepEqual([map.dataset.picture ?? null, map.querySelector('.story-sheet-picture > img').attrs.alt, map.querySelector('button').hidden], [null, WORDS.map, false]);
  view.sync(stateWith(model, [['counter-4', 'scale'], ['note-a', 'map-head']]));
  assert.deepEqual([rows[1].querySelector('.story-mark').dataset.pieceId, rows[0].querySelectorAll('.is-filled').length, markAt(block, 'map-head').dataset.pieceId], ['counter-4', 0, 'note-a']);
  graph.querySelector('.story-sheet-words').dispatch('error');
  assert.equal(graph.querySelectorAll('.story-mark-rows').length, 1);

  // No address at all is the same failure from the start. With no marks drawn, nothing is named a fallback.
  const noPin = draw({ scenePictures: null });
  assert.deepEqual([noPin.block.querySelectorAll('img').length, noPin.block.querySelectorAll('[data-picture="failed"]').length, noPin.block.querySelector('#sheet-map-words').hidden, noPin.block.querySelector('#sheet-map-b').hidden, noPin.block.dataset.movement ?? null], [0, 2, false, true, null]);
  assert.equal(noPin.block.querySelector('.story-sheet-caption').textContent, 'TEST CAPTION under the map.', 'the caption stays with the words');
  // A picture with a whole-picture place keeps that place: the tab needs no picture under it.
  const whole = draw({ marks: clone(MARKS), model });
  whole.block.querySelector('[data-sheet="map"] .story-sheet-picture > img').dispatch('error');
  assert.deepEqual([markAt(whole.block, 'map-whole').parentNode.className, whole.block.querySelectorAll('.story-mark-rows').length, whole.block.dataset.movement], ['story-mark-tab', 0, FALLBACK_NOTE]);
});

test('the sheet is visited only when asked, with no animation, and the way back leads to the control that was left', () => {
  const model = model2();
  const { page, block, view } = draw({ marks: clone(MARKS), model });
  const tray = page.doc.createElement('div');
  const button = (attrs) => { const b = page.doc.createElement('button'); for (const [k, v] of Object.entries(attrs)) b.setAttribute(k, v); tray.append(b); return b; };
  const piece = button({ 'data-piece-id': 'counter-1' });
  const spot = button({ 'data-spot-id': 'moss-row' });
  const undo = button({ id: 'story-movable-undo' });
  page.body.append(tray);
  const wrap = view.visitButton(tray);
  page.body.append(wrap);
  const visit = wrap.querySelector('button');
  assert.deepEqual([wrap.tagName, wrap.className, visit.id, visit.attrs.type, visit.textContent], ['P', 'story-visit', 'sheets-visit', 'button', VISIT_TEXT]);

  view.sync(createPropsState(model));
  piece.focus();
  const state = stateWith(model, [['counter-1', 'moss-row']]);
  view.sync(state);
  assert.deepEqual([page.doc.scrolls.length, page.doc.activeElement, block.querySelectorAll('.story-sheet-return').length], [0, piece, 0], 'a move scrolls nothing and leaves the focus in the tray');

  visit.focus();
  visit.click();
  const graph = block.querySelector('[data-sheet="graph"]');
  const back = block.querySelector('.story-sheet-return');
  assert.deepEqual([page.doc.activeElement, graph.attrs.tabindex, graph.focusOptions], [graph, '-1', { preventScroll: true }], 'the focus goes to the sheet the last move changed');
  assert.deepEqual(page.doc.scrolls, [{ el: markAt(block, 'moss-row', 0), options: { block: 'center', inline: 'nearest', behavior: 'instant' } }], 'one jump to the place, with no animation');
  assert.deepEqual([back.tagName, back.textContent, back.attrs.type, back.parentNode, back.parentNode.children[0], hiddenFromReaders(back)], ['BUTTON', RETURN_TEXT, 'button', graph.querySelector('.story-sheet-card'), back, false], 'the way back is the first thing in the sheet, outside the hidden places');
  back.click();
  assert.deepEqual([page.doc.activeElement, block.querySelectorAll('.story-sheet-return').length, page.doc.scrolls.length], [piece, 0, 1], 'back to the control that was left; the way back is gone');

  // The tray is redrawn after every move: the way back finds the live control that stands for the one left.
  spot.focus();
  visit.click();
  spot.remove();
  const redrawn = button({ 'data-spot-id': 'moss-row' });
  block.querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement, redrawn);
  // A piece in the tray and the same piece on a spot are different controls.
  const placed = button({ 'data-piece-id': 'counter-1', 'data-placed-spot': 'moss-row' });
  placed.focus();
  visit.click();
  block.querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement, placed);
  undo.focus();
  visit.click();
  visit.click();
  assert.equal(block.querySelectorAll('.story-sheet-return').length, 1, 'asking twice leaves one way back');
  block.querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement, undo);
  // A control that is gone for good: the visit button itself takes the focus, never nothing.
  undo.remove();
  visit.click();
  block.querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement, visit);

  // Before any move, the visit goes to the first spot's sheet.
  const fresh = draw({ marks: clone(MARKS), model });
  const freshVisit = fresh.view.visitButton(fresh.page.doc.createElement('div')).querySelector('button');
  freshVisit.click();
  assert.equal(fresh.page.doc.activeElement, fresh.block.querySelector('[data-sheet="map"]'));
  assert.equal(fresh.page.doc.scrolls[0].el, markAt(fresh.block, 'map-head'));
  // After a return, the visit goes to the sheet of the spot that changed.
  const moved = stateWith(model, [['note-a', 'gloss-line']]);
  fresh.view.sync(createPropsState(model));
  fresh.view.sync(moved);
  applyPropsOp(moved, model, { op: 'move', itemId: 'note-a', to: null });
  fresh.view.sync(moved);
  freshVisit.click();
  assert.equal(fresh.page.doc.activeElement, fresh.block.querySelector('[data-sheet="glossary"]'));
});

test('sheets drawn again over a tray in use: the visit goes to the spot the last move changed, not to the first sheet', () => {
  const model = model2();
  /** Draw the sheets anew, show them a tray that is already in use, and ask to be taken to them. */
  const visitAfterRedraw = (state) => {
    const { page, block, view } = draw({ marks: clone(MARKS), model });
    view.sync(state);
    view.visitButton(page.doc.createElement('div')).querySelector('button').click();
    return [page.doc.activeElement.dataset.sheet, page.doc.scrolls.map((one) => `${one.el.dataset.markSpot}/${one.el.dataset.markPlace}`), block.querySelectorAll('.story-sheet-return').length];
  };
  // One piece, on the third sheet. Before the fix the visit went to the first spot's sheet, the map.
  assert.deepEqual(visitAfterRedraw(stateWith(model, [['counter-5', 'scale']])), ['graph', ['scale/0'], 1]);
  // Several pieces on several sheets: the one the last move put down.
  assert.deepEqual(visitAfterRedraw(stateWith(model, [['counter-1', 'moss-row'], ['note-a', 'map-head'], ['note-b', 'gloss-line']])), ['glossary', ['gloss-line/0'], 1]);
  assert.deepEqual(visitAfterRedraw(stateWith(model, [['note-b', 'gloss-line'], ['note-a', 'map-head'], ['counter-1', 'moss-row'], ['counter-2', 'moss-row']])), ['graph', ['moss-row/0'], 1]);
  // The last move took a piece back (S4P-1, #5335). Drawn again, the visit never goes to the sheet that was emptied
  // while a piece stands on another: it goes to the newest destination that still holds one.
  const after = (moves, ...ops) => {
    const state = stateWith(model, moves);
    for (const op of ops) assert.equal(applyPropsOp(state, model, op).ok, true, JSON.stringify(op));
    return state;
  };
  const takeBack = (itemId) => ({ op: 'move', itemId, to: null });
  //   Both orders of two sheets, and either piece taken back: the one that is left.
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-b', 'gloss-line']], takeBack('note-b'))), ['graph', ['scale/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['note-b', 'gloss-line'], ['counter-1', 'scale']], takeBack('counter-1'))), ['glossary', ['gloss-line/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-b', 'gloss-line']], takeBack('counter-1'))), ['glossary', ['gloss-line/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['note-b', 'gloss-line'], ['counter-1', 'scale']], takeBack('note-b'))), ['graph', ['scale/0'], 1]);
  //   Several left: the newest of their moves (the map), which is neither the first spot that holds a piece
  //   in the tray's order (also the map's heading here, so a second case) nor the last (the graph).
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'moss-row'], ['note-b', 'gloss-line'], ['counter-3', 'map-whole']], takeBack('note-b'))), ['map', ['map-whole/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-a', 'map-head'], ['counter-3', 'map-caption'], ['note-b', 'gloss-line']], takeBack('note-b'))), ['map', ['map-caption/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['note-a', 'map-head'], ['counter-1', 'moss-row'], ['note-b', 'gloss-line'], ['counter-5', 'scale']], takeBack('counter-5'), takeBack('note-b'))), ['graph', ['moss-row/0'], 1]);
  //   Two taken back, one after the other: still the one that is left, three moves back.
  assert.deepEqual(visitAfterRedraw(after([['note-a', 'map-head'], ['note-b', 'gloss-line'], ['counter-5', 'scale']], takeBack('counter-5'), takeBack('note-b'))), ['map', ['map-head/0'], 1]);
  //   One of two in a row taken back: the row still holds a piece, so it is the row, not an older move elsewhere.
  assert.deepEqual(visitAfterRedraw(after([['note-a', 'map-head'], ['counter-1', 'moss-row'], ['counter-2', 'moss-row']], takeBack('counter-2'))), ['graph', ['moss-row/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'moss-row'], ['counter-2', 'moss-row'], ['note-a', 'map-head']], takeBack('counter-2'))), ['graph', ['moss-row/0'], 1]);
  //   A piece that was moved on and then taken back leaves two empty places behind it; neither is shown.
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-b', 'gloss-line']], { op: 'move', itemId: 'note-b', to: 'map-head' }, takeBack('note-b'))), ['graph', ['scale/0'], 1]);
  //   A place emptied and filled again by another piece counts as filled.
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['counter-2', 'map-whole']], takeBack('counter-1'), { op: 'move', itemId: 'counter-3', to: 'scale' }, takeBack('counter-2'))), ['graph', ['scale/0'], 1]);
  //   Nothing left at all: the place the last move emptied, as on the block that was on screen.
  assert.deepEqual(visitAfterRedraw(after([['note-b', 'gloss-line']], takeBack('note-b'))), ['glossary', ['gloss-line/0'], 1]);
  assert.deepEqual(visitAfterRedraw(after([['counter-5', 'scale'], ['note-b', 'gloss-line']], takeBack('note-b'), takeBack('counter-5'))), ['graph', ['scale/0'], 1]);
  //   Undo of taking a piece back puts it down again: that is the last move standing.
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-b', 'gloss-line']], takeBack('note-b'), { op: 'undo' })), ['glossary', ['gloss-line/0'], 1]);
  //   Undo of the move that followed taking a piece back: the taking back is the last move again.
  assert.deepEqual(visitAfterRedraw(after([['counter-1', 'scale'], ['note-b', 'gloss-line']], takeBack('note-b'), { op: 'move', itemId: 'note-a', to: 'map-head' }, { op: 'undo' })), ['graph', ['scale/0'], 1]);
  //   A step of the history that cannot be read is passed over, not trusted.
  //   (Read as an empty tray, the last step would make every piece look newly put down, and the graph would win.)
  const holed = after([['counter-1', 'scale'], ['note-b', 'gloss-line'], ['note-a', 'map-head']], takeBack('note-a'));
  holed.history.push(null, { order: [] });
  assert.deepEqual(visitAfterRedraw(holed), ['glossary', ['gloss-line/0'], 1]);
  //   The history is read, never written.
  const kept = after([['counter-1', 'scale'], ['note-b', 'gloss-line']], takeBack('note-b'));
  const [steps, first] = [kept.history.length, kept.history[0]];
  visitAfterRedraw(kept);
  assert.deepEqual([kept.history.length, kept.history[0] === first, [...kept.spotOf].filter(([, spot]) => spot)], [steps, true, [['counter-1', 'scale']]]);
  // A piece moved from one spot to another: the visit goes where it went (the map), not where it came from (the graph,
  // whose place is later in the tray's order and is now empty).
  const moved = stateWith(model, [['note-b', 'gloss-line'], ['counter-5', 'scale']]);
  applyPropsOp(moved, model, { op: 'move', itemId: 'counter-5', to: 'map-whole' });
  assert.deepEqual(visitAfterRedraw(moved), ['map', ['map-whole/0'], 1]);
  // After Undo, the move before it is the last one standing.
  const undone = stateWith(model, [['note-a', 'map-head'], ['counter-5', 'scale'], ['note-b', 'gloss-line']]);
  applyPropsOp(undone, model, { op: 'undo' });
  assert.deepEqual(visitAfterRedraw(undone), ['graph', ['scale/0'], 1]);
  // A tray with pieces down and no history to read (none is kept for it): a spot that holds a piece.
  const bare = stateWith(model, [['counter-5', 'scale']]);
  bare.history = [];
  assert.deepEqual(visitAfterRedraw(bare), ['graph', ['scale/0'], 1]);
  delete bare.history;
  assert.deepEqual(visitAfterRedraw(bare), ['graph', ['scale/0'], 1]);
  // Nothing down and nothing done, or everything put back by Reset: the first spot's sheet, as before.
  assert.deepEqual(visitAfterRedraw(createPropsState(model)), ['map', ['map-head/0'], 1]);
  const reset = stateWith(model, [['counter-5', 'scale']]);
  applyPropsOp(reset, model, { op: 'reset' });
  assert.deepEqual(visitAfterRedraw(reset), ['map', ['map-head/0'], 1]);
  // On the block that is on screen, later moves still lead: what was read from the history is only the start.
  const { page, block, view } = draw({ marks: clone(MARKS), model });
  const live = stateWith(model, [['counter-5', 'scale']]);
  view.sync(live);
  const visitLive = () => {
    view.visitButton(page.doc.createElement('div')).querySelector('button').click();
    const at = page.doc.activeElement.dataset.sheet;
    block.querySelector('.story-sheet-return').click();
    return at;
  };
  applyPropsOp(live, model, { op: 'move', itemId: 'note-b', to: 'gloss-line' });
  view.sync(live);
  view.sync(live);
  assert.equal(visitLive(), 'glossary', 'a telling with nothing changed keeps the last spot that did (not the first sheet, the map)');
  // On the live block too, a piece moved between spots is found where it went.
  applyPropsOp(live, model, { op: 'move', itemId: 'counter-5', to: 'map-whole' });
  view.sync(live);
  assert.equal(visitLive(), 'map', 'counter-5 went from the graph to the map');
  applyPropsOp(live, model, { op: 'move', itemId: 'counter-5', to: null });
  view.sync(live);
  assert.equal(visitLive(), 'map', 'taken back to the tray: the place it left');
  // That holds on the live block even when the place is left empty and a piece stands on another sheet: the
  // child has just seen the piece go, and asks at once. (Drawn again, the same tray leads to the piece that is left.)
  assert.deepEqual([...live.spotOf].filter(([, spot]) => spot), [['note-b', 'gloss-line']]);
  applyPropsOp(live, model, { op: 'move', itemId: 'counter-4', to: 'scale' });
  view.sync(live);
  applyPropsOp(live, model, { op: 'move', itemId: 'counter-4', to: null });
  view.sync(live);
  assert.equal(visitLive(), 'graph', 'the empty place on the graph, though the glossary holds the only piece');
  const again = draw({ marks: clone(MARKS), model });
  again.view.sync(live);
  again.view.visitButton(again.page.doc.createElement('div')).querySelector('button').click();
  assert.equal(again.page.doc.activeElement.dataset.sheet, 'glossary', 'drawn again over the same tray: the sheet that holds the piece');
  // Two pieces put down between one telling and the next.
  applyPropsOp(live, model, { op: 'move', itemId: 'counter-1', to: 'moss-row' });
  applyPropsOp(live, model, { op: 'move', itemId: 'note-a', to: 'map-head' });
  view.sync(live);
  assert.equal(visitLive(), 'graph', 'two moves in one telling: the last spot in the tray\'s order that took a piece in');
});

test('the way back stays in view, and on a short screen the place is moved clear of it', () => {
  const model = model2();
  let loose = null;
  /** Visit the place of `moss-row` with the way back and the place at the given boxes; return what the page was asked to move. */
  const visitWith = (over, under, screen = undefined) => {
    const { page, block, view } = draw({ marks: clone(MARKS), model });
    if (screen !== undefined) page.win.innerHeight = screen;
    loose = () => block.querySelector('.story-sheet-return').className;
    view.sync(createPropsState(model));
    view.sync(stateWith(model, [['counter-1', 'moss-row']]));
    page.doc.rectOf = (el) => (el.classList.contains('story-sheet-return') ? over : el === markAt(block, 'moss-row', 0) ? under : null);
    view.visitButton(page.doc.createElement('div')).querySelector('button').click();
    assert.deepEqual(page.doc.scrolls[0], { el: markAt(block, 'moss-row', 0), options: { block: 'center', inline: 'nearest', behavior: 'instant' } }, 'the one jump to the place comes first');
    return page.doc.scrolls.slice(1);
  };
  const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height });
  const back = box(16, 8, 180, 48);
  // The usual case: the place is well below the way back. Nothing more moves.
  assert.deepEqual(visitWith(back, box(120, 272, 24, 24)), []);
  assert.deepEqual(visitWith(back, box(120, 64, 24, 24)), [], 'exactly 8 px clear is clear');
  // The place is under the way back: the page moves just far enough to put it 8 px below, at once.
  assert.deepEqual(visitWith(back, box(120, 30, 24, 24)), [{ el: null, options: { top: 30 - (56 + 8), left: 0, behavior: 'instant' } }]);
  assert.deepEqual(visitWith(back, box(120, 60, 24, 24)), [{ el: null, options: { top: -4, left: 0, behavior: 'instant' } }], 'closer than 8 px counts as under it');
  // Beside the way back, not under it: nothing to clear.
  assert.deepEqual(visitWith(back, box(220, 20, 24, 24)), []);
  // Above it (the tab of a whole-picture place stands over the card): nothing to clear.
  assert.deepEqual(visitWith(box(16, 40, 180, 48), box(120, 6, 24, 24)), []);
  // A page that cannot say where things are: the visit still works, and nothing more is asked.
  assert.deepEqual(visitWith(null, null), []);
  assert.equal(loose(), 'plain story-sheet-return');
  // A screen with room for both, exactly: the page moves. The way back (to 56) + 8 + the place (24) + 8 = 96.
  assert.deepEqual([visitWith(back, box(120, 30, 24, 24), 96), loose()], [[{ el: null, options: { top: -34, left: 0, behavior: 'instant' } }], 'plain story-sheet-return']);
  assert.deepEqual([visitWith(back, box(120, 30, 24, 24), 400), loose()], [[{ el: null, options: { top: -34, left: 0, behavior: 'instant' } }], 'plain story-sheet-return']);
  // One pixel short of room for both: the place keeps the screen, nothing moves, and the way back is let go of the top.
  assert.deepEqual([visitWith(back, box(120, 30, 24, 24), 95), loose()], [[], 'plain story-sheet-return is-loose']);
  // A short screen where the two do not meet: nothing is let go.
  assert.deepEqual([visitWith(back, box(220, 20, 24, 24), 80), loose()], [[], 'plain story-sheet-return']);

  // The stylesheet holds the way back under the top of the screen while its sheet is on it.
  const css = source('site/css/story-player.css');
  const at = css.indexOf('.story-sheet-return {');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.match(rule, /position:\s*sticky/);
  assert.match(rule, /top:\s*8px/);
  assert.match(rule, /z-index:\s*2/, 'over the picture and its places, never under them');
  assert.match(css.slice(css.indexOf('.story-player button.story-sheet-return.is-loose,\n.story-sheet-return.is-loose {'), css.indexOf('}', css.indexOf('.story-sheet-return.is-loose {'))), /position:\s*static/);
  const sheetRules = css.slice(css.indexOf('.story-sheets {'), css.indexOf('/* Parent preview cards */'));
  assert.equal(/overflow(-x|-y)?:\s*(hidden|auto|scroll|clip)/.test(sheetRules), false, 'no rule of the sheets makes a box that would stop it from staying');
});

// ---------------------------------------------------------------------------------------------
// The player and the parent preview, fed by the real routes

// Each test has a world of its own, so none starts from where another left the child.
const worlds = [];
after(() => { for (const world of worlds) world.cleanup(); });
const newWorld = async () => { const made = await sheetsWorld(); worlds.push(made.world); return made.routes; };

const ok = async (reply) => { const out = await reply; assert.equal(out.status, 200, JSON.stringify(out.json)); return out.json; };
/** Open the story in a new page, as a page load does: the first scene asked for is wherever the child's saved place is. */
async function openPlayer(story = 'gears', routes = null) {
  routes ??= await newWorld();
  const page = fakePage();
  const sent = [];
  const call = (op, ...args) => { sent.push({ op, body: args[1] ?? null }); return ok(routes[op](...args)); };
  const transport = {
    getScene: (lessonId, version, storyId) => call('scene', storyId),
    answer: (lessonId, version, storyId, body) => call('answer', storyId, body),
    next: (lessonId, version, storyId, body) => call('next', storyId, body),
    again: (lessonId, version, storyId, body) => call('again', storyId, body),
    resolveClip: () => null,
  };
  const player = createStoryPlayer(await ok(routes.scene(story)), { doc: page.doc, win: page.win, storage: page.storage, transport, voices: [], mount: (node) => page.body.replaceChildren(node), checkpoint: () => () => {}, getActor: () => 'test.child', requireChildTag: false });
  const root = () => page.body;
  const answer = async (value) => {
    const input = root().querySelector('#story-number-input');
    if (input) { input.value = String(value); input.dispatch('input'); } else root().querySelector(`.story-choice[data-option-id="${value}"]`).click();
    await player.submitAnswer();
  };
  const place = (piece, spot) => {
    const inTray = root().querySelector(`.story-movable button[data-piece-id="${piece}"]:not([data-placed-spot])`);
    if (inTray.getAttribute('aria-pressed') !== 'true') inTray.click();
    root().querySelector(`.story-movable button[data-spot-id="${spot}"]`).click();
  };
  return { page, player, root, sent, answer, place, routes, scene: () => player.getState().scene };
}
const shownOnSheets = (root) => Object.fromEntries(marksOf(root).filter((m) => m.dataset.pieceId).map((m) => [`${m.dataset.markSpot} ${m.dataset.markPlace}`, m.dataset.pieceId]));
const shownInTray = (root) => {
  const bySpot = {};
  for (const placed of root.querySelectorAll('.story-movable button[data-piece-id][data-placed-spot]')) (bySpot[placed.dataset.placedSpot] ??= []).push(placed.dataset.pieceId);
  return Object.fromEntries(Object.entries(bySpot).flatMap(([spot, pieces]) => pieces.map((piece, place) => [`${spot} ${place}`, piece])));
};
const order = (root, ...selectors) => { const all = root.all(); return selectors.map((sel) => all.indexOf(root.querySelector(sel))); };
const rising = (list) => list.every((n, i) => n >= 0 && (i === 0 || n > list[i - 1]));

test('the player: a plain stage, the sheets under it, and help that arrives in steps without moving them', async () => {
  const { player, root, sent, answer, scene } = await openPlayer();
  assert.equal(root().querySelectorAll('.story-sheets').length, 0, 'a scene with no sheets draws none');
  assert.equal(root().querySelector('.story-stage').classList.contains('is-plain'), false);
  await player.goNext();
  assert.equal(scene().id, 'scene-2');
  assert.deepEqual([scene().art.stage, player.getState().scenePictures], ['plain', PACK], 'the page is given the pin without its hash');

  const stage = root().querySelector('.story-stage');
  assert.deepEqual([stage.className, stage.querySelectorAll('img, svg, .story-ambient-layer, .story-stage-scrim').length], ['story-stage is-plain', 0], 'a plain stage draws no backdrop, moving layer, scrim or guide');
  assert.equal(stage.querySelector('.story-stage-desc').textContent.length > 0, true, 'and keeps its description');
  assert.ok(rising(order(root(), '.story-stage', '.story-sheets', '#story-prompt')), 'stage, then sheets, then the question');
  const shape = () => root().querySelector('.story-sheets').all().filter((el) => !el.closest('[aria-hidden="true"]') && !el.classList.contains('story-sheet-icon')).map((el) => `${el.tagName}.${el.className}`);
  const base = shape();
  assert.deepEqual([root().querySelectorAll('.story-sheet').length, marksOf(root()).length, root().querySelectorAll('.story-sheet-icon, .story-movable, #sheets-visit').length], [3, 0, 0]);

  root().querySelector('#sheet-map-b').click();
  assert.equal(sent.length, 1, 'showing a picture\'s words sends nothing');
  await answer(73);
  assert.deepEqual([scene().help.level, scene().help.canMove, scene().art.stage, root().querySelectorAll('.story-sheet-icon').length, marksOf(root()).length], [1, false, 'plain', 0, 0]);
  assert.equal(root().querySelector('.story-stage').className, 'story-stage is-plain', 'the stage is plain through help');
  assert.equal(root().querySelector('#sheet-map-words').hidden, false, 'the words the child opened are still open after a wrong answer');
  assert.deepEqual(shape(), base);
  await answer(73);
  assert.deepEqual([scene().help.level, root().querySelectorAll('.story-sheet-icon').map((i) => i.attrs.alt), marksOf(root()).length, root().querySelectorAll('.story-movable').length], [2, ICONS_2.map((i) => i.equivalent), 0, 0], 'icons at the second miss, and nothing to move yet');
  assert.deepEqual(shape(), base);
  await answer(73);
  assert.deepEqual([scene().help.level, scene().help.canMove, marksOf(root()).length, root().querySelector('.story-sheets').dataset.marks], [3, true, PLACES_2, 'shown']);
  assert.deepEqual(shape(), base, 'the sheets a reader is given are the same before help and with all of it');
  assert.ok(marksOf(root()).every((m) => m.className === 'story-mark is-empty' && hiddenFromReaders(m)), 'every place at once, all empty, all alike');

  // The tray comes directly after the sheets, once, and is the only set of controls.
  const sheetsEl = root().querySelector('.story-sheets');
  const trayBox = sheetsEl.nextElementSibling;
  assert.deepEqual([trayBox.id, trayBox.className, trayBox.querySelectorAll('.story-movable').length, root().querySelectorAll('.story-movable').length], ['story-sheet-tray', 'story-sheet-tray', 1, 1]);
  assert.equal(root().querySelector('#story-help').querySelectorAll('.story-movable').length, 0, 'the help panel does not draw a second tray');
  assert.deepEqual([trayBox.children[0].classList.contains('story-movable'), trayBox.children.length, trayBox.children[1].querySelector('#sheets-visit').textContent], [true, 2, VISIT_TEXT], 'the tray, then the button that visits the sheets');
  assert.ok(rising(order(root(), '.story-stage', '.story-sheets', '#story-sheet-tray', '#sheets-visit', '#story-prompt')));
  assert.equal(sheetsEl.querySelectorAll('button').length, 2, 'the sheets hold only the two words buttons');
  player.destroy();
});

test('the player: the sheets follow the tray through one hook, for the block on screen only, and nothing is sent', async () => {
  const { page, player, root, sent, answer, place } = await openPlayer();
  await player.goNext();
  for (let miss = 0; miss < 3; miss += 1) await answer(73);
  const from = sent.length;
  const same = (when) => assert.deepEqual(shownOnSheets(root()), shownInTray(root()), when);
  same('before any move');

  place('note-a', 'map-head');
  same('a note on a heading');
  assert.deepEqual(shownOnSheets(root()), { 'map-head 0': 'note-a' });
  assert.equal(page.doc.activeElement.dataset.pieceId, 'note-a', 'the focus is on the moved piece, in the tray');
  assert.ok(page.doc.activeElement.closest('.story-movable'));
  for (const [piece, spot] of [['counter-1', 'moss-row'], ['counter-2', 'moss-row'], ['counter-3', 'moss-row'], ['counter-4', 'moss-row'], ['note-b', 'gloss-line'], ['counter-5', 'map-whole']]) {
    place(piece, spot);
    same(`${piece} to ${spot}`);
  }
  assert.equal(marksOf(root()).filter((m) => m.dataset.markSpot === 'moss-row' && m.dataset.pieceId).length, 4, 'the row of four is full');
  root().querySelector('.story-movable button[data-piece-id="counter-2"][data-placed-spot]').click();
  same('a piece returned');
  assert.deepEqual(marksOf(root()).filter((m) => m.dataset.markSpot === 'moss-row').map((m) => m.dataset.pieceId ?? null), ['counter-1', 'counter-3', 'counter-4', null]);
  root().querySelector('#story-movable-undo').click();
  same('Undo');
  assert.equal(marksOf(root()).filter((m) => m.dataset.markSpot === 'moss-row' && m.dataset.pieceId).length, 4);
  assert.deepEqual([page.doc.scrolls.length, sent.length - from, marksOf(root()).length], [0, 0, PLACES_2], 'moves scroll nothing, send nothing, and add or lose no place');

  // A further wrong answer redraws the scene: the pieces and their markers are where they were.
  const held = shownOnSheets(root());
  const oldBlock = root().querySelector('.story-sheets');
  const oldMarks = marksOf(oldBlock).map((m) => m.className);
  await answer(73);
  const newBlock = root().querySelector('.story-sheets');
  assert.notEqual(newBlock, oldBlock, 'the block is built again from the payload');
  assert.deepEqual(shownOnSheets(root()), held);
  same('after a fourth wrong answer');
  assert.equal(root().querySelector('#story-movable-status').textContent, 'Still here — your pieces stayed where you put them.');
  // The hook now draws on the new block. The old one, off the page, is not drawn on again.
  root().querySelector('#story-movable-reset').click();
  same('Reset');
  assert.deepEqual(shownOnSheets(root()), {});
  assert.deepEqual(marksOf(oldBlock).map((m) => m.className), oldMarks, 'a block that left the page is left alone');
  assert.equal(sent.slice(from).filter((one) => one.op !== 'answer').length, 0);
  for (const one of sent.filter((s) => s.op === 'answer')) assert.deepEqual(Object.keys(one.body).sort(), ['answer', 'play', 'press', 'sceneId', 'tryId'], 'an answer carries no placement');

  // The hook is one line in the tray, and the tray knows nothing of the sheets.
  const props = source('site/js/story-props.js');
  assert.equal(props.split('session?.onChange?.()').length - 1, 1);
  assert.equal(/story-sheet|story-mark|scenePicture/.test(props), false);
  player.destroy();
});

test('the player: marks that do not fit leave the ordinary tray in the help panel and draw no place', async () => {
  const { page, player, root, answer, place } = await openPlayer();
  await player.goNext();
  for (let miss = 0; miss < 3; miss += 1) await answer(73);
  const state = clone(player.getState());
  assert.equal(state.scene.help.marks.length, SPOTS_2.length);
  for (const [why, change] of [
    ['one mark names a sheet that is not on screen', (help) => { help.marks[5].sheet = 'card'; }],
    ['one spot has no mark', (help) => { help.marks.pop(); }],
    ['no marks came', (help) => { delete help.marks; }],
    ['a spot holds more than its row shows', (help) => { help.spots[4].capacity = 5; }],
    ['one picture is marked as a whole and at points on it', (help) => { help.marks[2].sheet = 'graph'; }],
    ['the same, with the points first', (help) => { help.marks[2].sheet = 'graph'; help.marks.reverse(); }],
  ]) {
    const payload = clone(state);
    change(payload.scene.help);
    const other = fakePage();
    const second = createStoryPlayer(payload, { doc: other.doc, win: other.win, storage: other.storage, transport: { resolveClip: () => null }, voices: [], mount: (node) => other.body.replaceChildren(node), checkpoint: () => () => {}, getActor: () => 'test.child', requireChildTag: false });
    assert.deepEqual([other.body.querySelectorAll('.story-sheet').length, marksOf(other.body).length, other.body.querySelector('.story-sheets').dataset.marks, other.body.querySelectorAll('#story-sheet-tray, #sheets-visit, .story-mark-tab').length], [3, 0, 'none', 0], why);
    assert.equal(other.body.querySelector('#story-help').querySelectorAll('.story-movable').length, 1, `${why}: the tray is where it always was`);
    assert.equal(other.body.querySelectorAll('.story-movable').length, 1);
    assert.equal(other.body.querySelectorAll('.story-sheet-icon').length, 3, `${why}: the icons do not depend on the marks`);
    // The tray still works, and no stale hook draws on anything.
    const piece = other.body.querySelector('.story-movable button[data-piece-id="counter-1"]:not([data-placed-spot])');
    piece.click();
    other.body.querySelector('.story-movable button[data-spot-id="moss-row"]').click();
    assert.equal(other.body.querySelectorAll('.story-movable button[data-piece-id="counter-1"][data-placed-spot]').length, 1);
    assert.equal(marksOf(other.body).length, 0);
    second.destroy();
  }
  assert.equal(marksOf(page.body).filter((m) => m.dataset.pieceId).length, 0, 'the first player\'s sheets were never drawn on by another\'s tray');

  // Places belong to the tray. A payload that carries marks while the tray is not offered draws none.
  for (const [why, change] of [
    ['the tray is not offered', (help) => { help.canMove = false; help.level = 2; }],
    ['there are no pieces to move', (help) => { help.movableItems = []; help.spots = []; }],
  ]) {
    const payload = clone(state);
    change(payload.scene.help);
    const other = fakePage();
    const second = createStoryPlayer(payload, { doc: other.doc, win: other.win, storage: other.storage, transport: { resolveClip: () => null }, voices: [], mount: (node) => other.body.replaceChildren(node), checkpoint: () => () => {}, getActor: () => 'test.child', requireChildTag: false });
    assert.deepEqual([other.body.querySelectorAll('.story-sheet').length, marksOf(other.body).length, other.body.querySelectorAll('#story-sheet-tray, #sheets-visit').length], [3, 0, 0], why);
    second.destroy();
  }

  // The same scene drawn again with marks that no longer fit: the hook of the block that left the
  // page is cleared, so the tray, now in the help panel, draws on nothing.
  place('counter-1', 'moss-row');
  const oldBlock = page.body.querySelector('.story-sheets');
  assert.equal(markAt(oldBlock, 'moss-row', 0).dataset.pieceId, 'counter-1');
  player.getState().scene.help.marks.pop();
  player.render();
  assert.deepEqual([marksOf(page.body).length, page.body.querySelectorAll('#story-sheet-tray').length, page.body.querySelector('#story-help').querySelectorAll('.story-movable').length], [0, 0, 1]);
  assert.equal(page.body.querySelectorAll('.story-movable button[data-piece-id="counter-1"][data-placed-spot]').length, 1, 'the piece is still where the child put it');
  const before = marksOf(oldBlock).map((m) => `${m.className} ${m.dataset.pieceId ?? ''}`);
  place('counter-2', 'moss-row');
  page.body.querySelector('#story-movable-undo').click();
  place('counter-3', 'scale');
  assert.deepEqual(marksOf(oldBlock).map((m) => `${m.className} ${m.dataset.pieceId ?? ''}`), before, 'the block that left the page is not drawn on again');
  player.destroy();
});

test('the player: after a further wrong answer the visit goes to the sheet of the last piece put down; a covered picture is focused by a plain name', async () => {
  const { page, player, root, sent, answer, place, scene } = await openPlayer();
  await player.goNext();
  for (let miss = 0; miss < 3; miss += 1) await answer(73);
  place('note-a', 'map-head');
  place('counter-5', 'scale');
  const oldBlock = root().querySelector('.story-sheets');
  await answer(73);
  assert.notEqual(root().querySelector('.story-sheets'), oldBlock, 'the sheets are drawn anew');
  assert.deepEqual(shownOnSheets(root()), { 'map-head 0': 'note-a', 'scale 0': 'counter-5' });
  const from = [sent.length, page.doc.scrolls.length];
  root().querySelector('#sheets-visit').click();
  assert.deepEqual([page.doc.activeElement.dataset.sheet, page.doc.activeElement.getAttribute('aria-labelledby'), page.doc.scrolls.slice(from[1]).map((one) => one.el)], ['graph', 'sheet-graph-h', [markAt(root(), 'scale', 0)]], 'the graph, where the last piece went; before, it was the map');
  assert.equal(root().querySelectorAll('.story-sheet-return').length, 1);
  root().querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement, root().querySelector('#sheets-visit'), 'no tray control was used since the redraw, so the way back leads to the button that was pressed');
  // A move on the new block leads again.
  place('note-b', 'gloss-line');
  root().querySelector('#sheets-visit').click();
  assert.equal(page.doc.activeElement.dataset.sheet, 'glossary');
  root().querySelector('.story-sheet-return').click();
  assert.equal(page.doc.activeElement.dataset.pieceId, 'note-b', 'and the way back leads to the piece that moved');
  // S4P-1 (#5335): a piece goes back to the tray, then a further wrong answer. The visit goes to a sheet that still
  // holds a piece, never to the one just emptied: in both orders, with either piece taken back, and through Undo.
  const takeBack = (piece) => root().querySelector(`.story-movable button[data-piece-id="${piece}"][data-placed-spot]`).click();
  const visitNow = () => {
    root().querySelector('#sheets-visit').click();
    const seen = [page.doc.activeElement.dataset.sheet, page.doc.scrolls[page.doc.scrolls.length - 1].el.dataset.pieceId ?? null];
    root().querySelector('.story-sheet-return').click();
    return seen;
  };
  for (const [moves, back, sheet, left] of [
    [[['counter-1', 'scale'], ['counter-2', 'gloss-line']], 'counter-2', 'graph', 'counter-1'],
    [[['counter-1', 'gloss-line'], ['counter-2', 'scale']], 'counter-2', 'glossary', 'counter-1'],
    [[['counter-1', 'scale'], ['counter-2', 'gloss-line']], 'counter-1', 'glossary', 'counter-2'],
    [[['counter-1', 'gloss-line'], ['counter-2', 'scale']], 'counter-1', 'graph', 'counter-2'],
  ]) {
    root().querySelector('#story-movable-reset').click();
    for (const [piece, spot] of moves) place(piece, spot);
    takeBack(back);
    // Asked at once, on the block that saw the piece go: the place it left.
    assert.deepEqual(visitNow(), [sheet === 'graph' ? 'glossary' : 'graph', null], `${back} taken back, asked at once`);
    await answer(73);
    assert.deepEqual(Object.values(shownOnSheets(root())), [left]);
    assert.deepEqual(visitNow(), [sheet, left], `${back} taken back, then a further wrong answer: the sheet that holds ${left}, at its filled place`);
    // Undo on the new block puts the piece down again, and leads.
    root().querySelector('#story-movable-undo').click();
    assert.deepEqual(visitNow(), [sheet === 'graph' ? 'glossary' : 'graph', back], 'Undo puts the piece back where it was');
  }
  // Every piece taken back, then a further wrong answer: the place the last one left (nothing holds a piece).
  root().querySelector('#story-movable-reset').click();
  place('counter-1', 'scale');
  place('counter-2', 'gloss-line');
  takeBack('counter-1');
  takeBack('counter-2');
  await answer(73);
  assert.deepEqual([shownOnSheets(root()), visitNow()], [{}, ['glossary', null]]);
  // Reset, then a further wrong answer: the first sheet.
  place('counter-1', 'scale');
  root().querySelector('#story-movable-reset').click();
  await answer(73);
  assert.deepEqual(visitNow(), ['map', null]);
  assert.deepEqual(sent.slice(from[0]).map((one) => one.op), Array(6).fill('answer'), 'none of this sends anything but the six answers');

  // The covered picture: no heading, so a plain spoken name, before help and when the focus is taken to it.
  await answer(83);
  await player.goNext();
  assert.equal(scene().id, 'scene-3');
  const bird = () => root().querySelector('[data-sheet="bird"]');
  assert.deepEqual([bird().getAttribute('aria-label'), bird().getAttribute('aria-labelledby'), bird().querySelectorAll('h3').length], [PICTURE_SHEET_NAME, null, 0]);
  for (let miss = 0; miss < 3; miss += 1) await answer('o1');
  place('pointer', 'arch');
  await answer('o1');
  root().querySelector('#sheets-visit').click();
  assert.deepEqual([page.doc.activeElement, page.doc.activeElement.getAttribute('aria-label'), page.doc.scrolls[page.doc.scrolls.length - 1].el], [bird(), PICTURE_SHEET_NAME, markAt(root(), 'arch', 0)], 'the focus is on a sheet that has a name');
  assert.equal(everyWord(root()).includes(CAPTION), false, 'and the caption is still withheld');
  assert.equal(root().textContent.includes(PICTURE_SHEET_NAME), false, 'the name is spoken, not drawn');
  player.destroy();
});

test('the player: each scene is drawn from its own payload — a caption seen once is nowhere when the covered scene comes again', async () => {
  const { player, root, sent, answer, place, scene } = await openPlayer();
  const noCaption = (when) => {
    const all = everyWord(root());
    assert.equal(all.includes(CAPTION), false, `${when}: the caption is on the page`);
    assert.equal(/zebra/i.test(all), false, `${when}: a word of the caption is on the page`);
    assert.equal(/zebra/i.test(JSON.stringify(player.getState())), false, `${when}: the caption is in what the page was sent`);
  };
  const covered = (when) => {
    assert.equal(scene().id, 'scene-3', when);
    const card = root().querySelector('.story-sheet-card');
    assert.deepEqual([root().querySelectorAll('.story-sheet').length, card.querySelectorAll('.story-sheet-cover').length, card.querySelectorAll('.story-sheet-caption, h3').length, root().querySelector('.story-stage').className], [1, 1, 0, 'story-stage is-plain'], when);
    assert.equal(card.querySelector('.story-sheet-picture > img').attrs.src, `scene-pictures/${PACK.packId}/v1/bird-perch.webp`);
    noCaption(when);
  };
  await player.goNext();
  root().querySelector('#sheet-graph-b').click();
  for (let miss = 0; miss < 3; miss += 1) await answer(73);
  place('note-a', 'map-head');
  await answer(83);
  await player.goNext();
  covered('first reading');
  assert.deepEqual([marksOf(root()).length, root().querySelectorAll('.story-movable, .story-sheet-icon, #sheets-visit, [data-sheet="map"], [data-sheet="graph"]').length], [0, 0], 'nothing of the scene before is left: no place, tray, icon or sheet');
  for (let miss = 1; miss <= 4; miss += 1) {
    await answer('o1');
    covered(`miss ${miss}`);
    root().querySelector('#sheet-bird-b').click();
    noCaption(`miss ${miss}, words shown`);
    root().querySelector('#sheet-bird-b').click();
    assert.equal(marksOf(root()).length, miss >= 3 ? SPOTS_3.length : 0);
    assert.equal(root().querySelectorAll('.story-stage img, .story-stage svg').length, 0, 'help brings no kit picture to a plain stage');
  }
  assert.deepEqual(marksOf(root()).map((m) => [m.dataset.markSpot, m.dataset.markAt, m.style.left, m.style.top]), SPOTS_3.map((s) => [s.id, 'picture', `${(REAL['bird-perch'].anchors[s.id].x * 100).toFixed(4)}%`, `${(REAL['bird-perch'].anchors[s.id].y * 100).toFixed(4)}%`]));
  place('pointer', 'head');
  assert.deepEqual(shownOnSheets(root()), { 'head 0': 'pointer' });

  await answer('o2');
  await player.goNext();
  assert.equal(scene().id, 'scene-4');
  assert.equal(root().querySelector('.story-sheet-caption').textContent, CAPTION);
  assert.equal(everyWord(root()).split(CAPTION).length - 1, 1, 'the caption is on the page exactly once');
  assert.equal(root().querySelector('.story-sheet-picture').nextElementSibling.className, 'story-sheet-caption', 'under the same picture');
  assert.deepEqual([root().querySelectorAll('.story-sheet-cover').length, marksOf(root()).length, root().querySelectorAll('.story-movable').length, root().querySelector('.story-stage').className], [0, 0, 0, 'story-stage is-plain']);

  const captionScene = clone(player.getState());
  await player.goNext();
  await player.readAgain();
  assert.equal(scene().id, 'scene-1');
  assert.equal(root().querySelectorAll('.story-sheets').length, 0);
  noCaption('second reading, scene 1');
  await player.goNext();
  assert.deepEqual([root().querySelectorAll('.story-sheet').length, marksOf(root()).length, root().querySelectorAll('.story-sheet-icon, .story-movable').length, root().querySelector('#sheet-graph-words').hidden], [3, 0, 0, true], 'second reading of scene 2: no help, and the words opened last time are closed');
  await answer(83);
  await player.goNext();
  covered('second reading, after the caption was seen');
  root().querySelector('#sheet-bird-b').click();
  noCaption('second reading, words shown');
  assert.equal(sent.every((one) => ['scene', 'answer', 'next', 'again'].includes(one.op)), true);
  const coveredScene = clone(player.getState());
  player.destroy();

  // T-C1, the swap in one open page: the caption scene, then the covered scene, handed straight to
  // the same player by a stand-in transport. Whatever the page held of the first is gone.
  const page = fakePage();
  const swap = createStoryPlayer(captionScene, { doc: page.doc, win: page.win, storage: page.storage, transport: { resolveClip: () => null, next: async () => clone(coveredScene) }, voices: [], mount: (node) => page.body.replaceChildren(node), checkpoint: () => () => {}, getActor: () => 'test.child', requireChildTag: false });
  assert.equal(everyWord(page.body).split(CAPTION).length - 1, 1);
  await swap.goNext();
  assert.equal(swap.getState().scene.id, 'scene-3');
  assert.deepEqual([page.body.querySelectorAll('.story-sheet').length, page.body.querySelectorAll('.story-sheet-cover').length, page.body.querySelectorAll('.story-sheet-caption').length], [1, 1, 0]);
  assert.equal(/zebra/i.test(everyWord(page.body)), false, 'after the swap the caption is nowhere in the page');
  swap.destroy();
});

test('the player: a page loaded at the caption scene, and one loaded at the covered scene after it, each show only their own', async () => {
  // T-C2, separate saved places: each is a new page load that asks the server where the child is.
  const first = await openPlayer();
  await first.player.goNext();
  await first.answer(83);
  await first.player.goNext();
  await first.answer('o2');
  await first.player.goNext();
  assert.equal(first.scene().id, 'scene-4');
  first.player.destroy();

  const atCaption = await openPlayer('gears', first.routes);
  assert.equal(atCaption.scene().id, 'scene-4', 'the saved place is the caption scene');
  assert.equal(everyWord(atCaption.root()).split(CAPTION).length - 1, 1, 'loaded on its own, the caption is there once');
  assert.deepEqual([atCaption.root().querySelectorAll('.story-sheet-cover').length, atCaption.root().querySelector('.story-sheet-caption').textContent], [0, CAPTION]);
  await atCaption.player.goNext();
  await atCaption.player.readAgain();
  await atCaption.player.goNext();
  await atCaption.answer(83);
  await atCaption.player.goNext();
  assert.equal(atCaption.scene().id, 'scene-3');
  atCaption.player.destroy();

  const atCovered = await openPlayer('gears', first.routes);
  assert.equal(atCovered.scene().id, 'scene-3', 'the saved place is the covered scene, on the second reading');
  assert.deepEqual([atCovered.root().querySelectorAll('.story-sheet').length, atCovered.root().querySelectorAll('.story-sheet-cover').length, atCovered.root().querySelectorAll('.story-sheet-caption').length], [1, 1, 0]);
  for (const [where, text] of [['the page', everyWord(atCovered.root())], ['what the page was sent', JSON.stringify(atCovered.player.getState())]]) {
    assert.equal(/zebra/i.test(text), false, `loaded on its own after the caption was seen, the caption is not in ${where}`);
  }
  atCovered.root().querySelector('#sheet-bird-b').click();
  assert.equal(/zebra/i.test(everyWord(atCovered.root())), false);
  atCovered.player.destroy();
});

test('the player: the kit stage may stand above a sheet, and help\'s own sheets take the place of the scene\'s', async () => {
  const { player, root, answer, scene } = await openPlayer('crate');
  assert.equal(scene().art.stage ?? null, null);
  const stage = root().querySelector('.story-stage');
  assert.equal(stage.classList.contains('is-plain'), false);
  assert.ok(stage.querySelectorAll('img').length >= 1, 'the kit stage is drawn as before');
  assert.deepEqual(root().querySelectorAll('.story-sheet').map((a) => a.dataset.sheet), ['graph']);
  assert.equal(root().querySelector('.story-sheets-grid').style.maxWidth, '644px');
  assert.ok(rising(order(root(), '.story-stage', '.story-sheets', '#story-prompt')));
  await answer(74);
  assert.deepEqual(root().querySelectorAll('.story-sheet').map((a) => [a.dataset.sheet, a.querySelector('h3').textContent, a.querySelectorAll('.story-sheet-line').map((p) => p.textContent)]), [['card', 'TEST Help card', ['TEST HELP LINE one.', 'TEST HELP LINE two.']]]);
  assert.equal(root().querySelectorAll('.story-sheet-picture, #sheet-graph-b').length, 0, 'nothing of the scene\'s own sheet is left');
  assert.equal(root().querySelectorAll('.story-sheets').length, 1);
  player.destroy();
});

test('the player: the pointer and a lone note are labelled chips on the sheets, through a return, Undo, Reset and a further wrong answer', async () => {
  const chips = (root) => marksOf(root).map((m) => [m.dataset.markSpot, m.className, m.textContent, m.dataset.pieceId ?? null, hiddenFromReaders(m)]);
  const empty = (spots) => spots.map((spot) => [spot.id, 'story-mark is-empty', '', null, true]);
  const filled = (spots, at, piece, look, text) => spots.map((spot) => (spot.id === at ? [spot.id, `story-mark is-filled ${look}`, text, piece, true] : [spot.id, 'story-mark is-empty', '', null, true]));
  const inTray = (root, piece) => root.querySelector(`.story-movable button[data-piece-id="${piece}"][data-placed-spot]`);

  async function follow({ root, answer, place, sent }, { wrong, piece, spots, look, text }) {
    for (let miss = 1; miss <= 2; miss += 1) { await answer(wrong); assert.equal(marksOf(root()).length, 0, `miss ${miss}: no place yet`); }
    await answer(wrong);
    assert.deepEqual(chips(root()), empty(spots), 'third miss: every place is the same empty outline, with no sign in it');
    const from = sent.length;
    for (const spot of spots) {
      place(piece, spot.id);
      assert.deepEqual(chips(root()), filled(spots, spot.id, piece, look, text), `${piece} on ${spot.id}`);
      assert.equal(root().querySelector('#story-movable-status').textContent.includes(text), false, 'the tray says what happened in its own words; the sign is the chip\'s alone');
      inTray(root(), piece).click();
      assert.deepEqual(chips(root()), empty(spots), `${piece} back from ${spot.id}`);
    }
    root().querySelector('#story-movable-undo').click();
    assert.deepEqual(chips(root()), filled(spots, spots[spots.length - 1].id, piece, look, text), 'Undo puts the chip back');
    root().querySelector('#story-movable-reset').click();
    assert.deepEqual(chips(root()), empty(spots), 'Reset');
    place(piece, spots[0].id);
    assert.equal(sent.length, from, 'nothing is sent by a move');
    const before = marksOf(root())[0];
    await answer(wrong);
    assert.notEqual(marksOf(root())[0], before, 'a further wrong answer draws the sheets anew');
    assert.deepEqual(chips(root()), filled(spots, spots[0].id, piece, look, text), 'and the chip is there again, with its sign');
    assert.equal(root().querySelector('#story-movable-status').textContent, 'Still here — your pieces stayed where you put them.');
    assert.equal(everyWord(root()).split(text).length - 1, 1, 'the sign is on the page once: on the chip');
  }

  const pointer = await openPlayer();
  await pointer.player.goNext();
  await pointer.answer(83);
  await pointer.player.goNext();
  assert.equal(pointer.scene().id, 'scene-3');
  await follow(pointer, { wrong: 'o1', piece: 'pointer', spots: SPOTS_3, look: 'is-pointer', text: POINTER_MARK_TEXT });
  pointer.player.destroy();

  const note = await openPlayer('crate');
  await follow(note, { wrong: 74, piece: NOTE_1[0].id, spots: SPOTS_CARD, look: 'is-note', text: NOTE_MARK_TEXT });
  assert.deepEqual(marksOf(note.root()).map((m) => m.parentNode.className), ['story-sheet-slot is-mark', 'story-sheet-line', 'story-sheet-line'], 'the lone note\'s places: in the room kept beside the help card\'s heading, and beside each of its lines');
  note.player.destroy();
});

test('the parent preview draws the child\'s sheets with the same module and names the pack, not its hash', async () => {
  const routes = await newWorld();
  const data = await ok(routes.parent());
  const page = fakePage();
  const card = buildParentStoriesCard(data, { doc: page.doc, apiOrigin: 'http://test.invalid', fetchFn: async () => { throw new Error('the preview of sheets asks for nothing'); } });
  page.body.append(card);
  const pins = card.querySelector('#parent-stories-pins').textContent;
  assert.match(pins, /Scene pictures: 2-ela-fern-bend-guide v1/);
  assert.equal(/[0-9a-f]{64}/.test(everyWord(card)), false, 'no hash is shown');
  const scene = (story, id) => card.querySelector(`[data-story="${story}"] .parent-story-scene[data-scene="${id}"]`);
  const two = scene('gears', 'scene-2');
  assert.deepEqual([two.querySelectorAll('.story-sheets').length, two.querySelectorAll('.story-sheet').map((a) => a.dataset.sheet), two.querySelectorAll('.story-sheet-icon').map((i) => i.attrs.alt), marksOf(two).length, marksOf(two).filter((m) => m.dataset.pieceId).length],
    [1, ['map', 'glossary', 'graph'], ICONS_2.map((i) => i.equivalent), PLACES_2, 0], 'the sheets as at the third miss: icons and every empty place');
  assert.ok(marksOf(card).every(hiddenFromReaders));
  assert.match(two.textContent, /Plain stage: no backdrop, moving layer or guide picture in this scene\./);
  assert.match(two.textContent, /The small helper pictures show from the second miss\. The empty places for pieces show from the third miss\./);
  assert.equal(scene('gears', 'scene-1').querySelectorAll('.story-sheets').length, 0);
  const three = scene('gears', 'scene-3');
  assert.deepEqual([three.querySelectorAll('.story-sheet-cover').length, three.querySelectorAll('.story-sheet-caption').length, marksOf(three).length, everyWord(three).includes(CAPTION)], [1, 0, 3, false]);
  assert.equal(scene('gears', 'scene-4').querySelector('.story-sheet-caption').textContent, CAPTION);
  const crate = scene('crate', 'scene-1');
  assert.deepEqual(crate.querySelectorAll('.story-sheets').map((b) => b.querySelectorAll('.story-sheet').map((a) => a.dataset.sheet)), [['graph'], ['card']], 'the scene\'s sheet, then the sheet that takes its place while help shows');
  assert.equal(/Plain stage/.test(crate.textContent), false);
  const ids = card.all().map((el) => el.id).filter(Boolean);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'no two elements of the preview share an id');
  const button = two.querySelector('.story-sheet-words-btn');
  button.click();
  assert.equal(card.querySelector(`#${button.attrs['aria-controls']}`).hidden, false);
  // A lesson with no pack pin: no pin line for it, and pictures give way to their words.
  const bare = buildParentStoriesCard({ ...data, scenePictures: undefined }, { doc: fakePage().doc, apiOrigin: 'http://test.invalid' });
  assert.equal(/Scene pictures/.test(bare.textContent), false);
  assert.equal(bare.querySelectorAll('.story-sheet-picture > img').length, 0);
});

// ---------------------------------------------------------------------------------------------
// The stylesheet and the fences

test('the stylesheet: two layouts switched by the block\'s own width, the sizes the spec names, and no rule that narrows a sheet', () => {
  const css = source('site/css/story-player.css');
  const rule = (selector) => { const at = css.indexOf(`${selector} {`); assert.ok(at >= 0, `${selector} has a rule`); return css.slice(at, css.indexOf('}', at)); };
  assert.match(rule('.story-sheets'), /container-type:\s*inline-size/);
  assert.match(rule('.story-sheets'), /container-name:\s*story-sheets/);
  const queries = [...css.matchAll(/@container[^{]*\{/g)].map((m) => m[0].replace(/\s+/g, ' ').trim());
  assert.deepEqual(queries, ['@container story-sheets (min-width: 688px) {'], 'one switch, in pixels, on the block\'s own width');
  assert.equal(sheetsMod.SHEETS_SWITCH_PX, 688);
  const sheetRules = css.slice(css.indexOf('.story-stage.is-plain'), css.indexOf('/* Parent preview cards */'));
  assert.ok(sheetRules.length > 500);
  assert.equal(/@media[^{]*(min|max)-width/.test(sheetRules), false, 'no screen-width rule decides the sheets\' layout');
  assert.equal(/\.pictures\b/.test(sheetRules), false);
  assert.equal(/max-width:\s*34rem/.test(sheetRules), false, 'the site\'s 34rem picture column is not used for sheets');
  // Each kind of filled place has its own look: a round counter, and a square-cornered chip for a note and for the pointer.
  assert.match(rule('.story-mark'), /border-radius:\s*50%/);
  assert.match(rule('.story-mark.is-filled.is-note'), /border-radius:\s*4px/);
  assert.match(rule('.story-mark.is-filled.is-pointer'), /border-radius:\s*4px/);
  assert.equal(/\.story-mark[^{]*\.is-(counter|empty)[^{]*\{/.test(sheetRules), false, 'a counter and an empty place keep the one shape every place starts with');
  assert.equal(/\bvw\b|\d(vw|vh)\b/.test(sheetRules), false);
  assert.match(rule('.story-mark'), /width:\s*24px/);
  assert.match(rule('.story-mark'), /height:\s*24px/);
  assert.match(rule('.story-sheet-slot.is-icon'), /width:\s*40px/);
  assert.match(rule('.story-mark[data-mark-at="picture"]'), /position:\s*absolute/);
  assert.equal(sheetsMod.ICON_SIDE_PX, 40);
  assert.equal(sheetsMod.MARK_SIDE_PX, 24);
  assert.equal(/animation|transition|scroll-behavior/.test(sheetRules), false, 'nothing about the sheets is animated');
  // Every class the module writes has a rule, and the page's policy allows no style attribute.
  const js = source('site/js/story-sheets.js');
  for (const name of new Set([...js.matchAll(/story-(?:sheet|mark|visit)[a-z-]*/g)].map((m) => m[0]))) assert.ok(css.includes(`.${name}`), `.${name} has a rule`);
  assert.equal(/setAttribute\(\s*'style'|cssText/.test(js), false, 'no style attribute is written: the page\'s policy would refuse it');
});

test('the drafts that wait for the owner are each in one place', () => {
  assert.deepEqual([SHOW_WORDS_TEXT, VISIT_TEXT, RETURN_TEXT], ['Show the words for this picture', 'Look at the sheets', 'Back to the pieces']);
  const js = source('site/js/story-sheets.js');
  for (const text of [SHOW_WORDS_TEXT, VISIT_TEXT, RETURN_TEXT, PICTURE_SHEET_NAME, WORDS_SHEET_NAME]) assert.equal(js.split(`'${text}'`).length - 1, 1);
  assert.deepEqual([PICTURE_SHEET_NAME, WORDS_SHEET_NAME], ['Picture sheet', 'Word sheet'], 'the two spoken names of a sheet with no heading');
});
