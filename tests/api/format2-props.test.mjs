// Lesson Format 2, the pieces a child can move after a miss (FORMAT2-IMPL-API-PROPS, contract
// FORMAT2-PILOT-INTERACTIVE-PROPS-SPEC v3, sections 2.1 and 2.3): one list of names decides what is
// sent of scene.miss, to the child from the third miss and to the parent's preview alike.
// Every lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, RIGHT, WRONG, storyWorld, scene, answer, next, textsOf } from './format2-world.mjs';
import { projectMovableProps } from '../../api/src/stories.js';

const ok = (res) => { assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };
const PIECE_NAMES = ['interactionMode', 'movableItems', 'spots', 'initialPlacements', 'operations', 'accessibleView'];
const SENT_NAMES = ['stageMode', ...PIECE_NAMES];
/** The names the contract forbids anywhere in the pieces. */
const FORBIDDEN = ['answer', 'correctSpot', 'expectedSpot', 'solution', 'targetValue', 'key', 'score', 'hint'];
/** A value for a forbidden name that would be found in any reply it reached. */
const secret = (where, name) => `TEST SECRET ${where} ${name}`;
const secrets = (where) => Object.fromEntries(FORBIDDEN.map((name) => [name, secret(where, name)]));

/** Every field the contract allows, each with a value of its own. The second item is the 25-unit marker of #5075. */
const ITEMS = [
  { id: 'red-bar', label: 'TEST Red bar', kind: 'bar', value: 62, unitSize: 62, group: 'red', shape: 'rect', reusable: true, maxCopies: 9, masked: true, overlayMode: 'append-outside-cloth', additive: true },
  { id: 'extra-marker', label: 'TEST Extra marker', kind: 'note', unitSize: 25, overlayMode: 'bracket-inside-bar', additive: false, masked: false, reusable: false },
  { id: 'gear-1', label: 'TEST Gear', kind: 'gear', value: 1 },
];
const SPOTS = [
  { id: 'bench', label: 'TEST Bench', capacity: 3, role: 'compare-row', scaleMax: 62, gridCols: 4, gridRows: 4 },
  { id: 'tray', label: 'TEST Tray', capacity: 2 },
];
const PLACEMENTS = [{ itemId: 'red-bar', spotId: 'bench' }, { itemId: 'gear-1', spotId: 'tray' }];
const OPERATIONS = ['move', 'align-start', 'compare-unmatched'];
const VIEW = { announceMode: 'neutral-action-only', neverAnnounceTotals: true };
const CLEAN = { stageMode: 'replace-after-trade', interactionMode: 'scaled-bar-compare', movableItems: ITEMS, spots: SPOTS, initialPlacements: PLACEMENTS, operations: OPERATIONS, accessibleView: VIEW };
/** The same pieces as a careless lesson might write them: a forbidden name and an unknown one at every depth. */
const dirtyProps = () => ({
  stageMode: 'replace-after-trade', interactionMode: 'scaled-bar-compare',
  movableItems: ITEMS.map((item, i) => ({ ...item, ...secrets(`item ${i}`), madeUp: secret('item', 'madeUp'), nested: { answer: secret('item nested', 'answer') } })),
  spots: SPOTS.map((spot, i) => ({ ...spot, ...secrets(`spot ${i}`), madeUp: secret('spot', 'madeUp') })),
  initialPlacements: PLACEMENTS.map((place, i) => ({ ...place, ...secrets(`placement ${i}`), madeUp: secret('placement', 'madeUp') })),
  operations: [...OPERATIONS, { answer: secret('operation', 'answer') }, 7],
  accessibleView: { ...VIEW, ...secrets('view'), madeUp: secret('view', 'madeUp'), totals: { answer: secret('view nested', 'answer') } },
  ...secrets('miss'), madeUp: secret('miss', 'madeUp'), indispensableGivens: [secret('miss', 'givens')],
});
/** The TEST stories with pieces written on the first question's miss. */
const withProps = (props) => (stories) => { Object.assign(stories[0].scenes[1].miss, props); return stories; };
/** The seven names of one help or one previewed miss, as sent. */
const piecesOf = (from) => Object.fromEntries(SENT_NAMES.filter((name) => name in from).map((name) => [name, from[name]]));
/**
 * Nothing that was not to leave is anywhere in `value`. A reply has a `hint` and picture `key`s of its
 * own, so the forbidden names are looked for in `pieces`: the part of the reply that holds the pieces.
 */
const noSecret = (value, where, pieces = value) => {
  const words = textsOf(value).join('\n');
  assert.equal(words.includes('TEST SECRET'), false, `${where}: a value that was not to leave`);
  const all = JSON.stringify(value);
  for (const name of ['madeUp', 'nested', 'totals', 'indispensableGivens']) assert.equal(all.includes(`"${name}"`), false, `${where}: the name ${name}`);
  const among = JSON.stringify(pieces);
  for (const name of FORBIDDEN) assert.equal(among.includes(`"${name}"`), false, `${where}: the name ${name} among the pieces`);
};

test('F2-P1: the list of names sends every allowed field of the pieces as the lesson writes it, and no other', () => {
  const dirty = dirtyProps();
  const before = structuredClone(dirty);
  const sent = projectMovableProps(dirty);
  assert.deepEqual(sent, CLEAN, 'each allowed field, with its value');
  assert.deepEqual(Object.keys(sent), SENT_NAMES, 'the seven names, in the order of the contract');
  assert.deepEqual(dirty, before, 'the lesson is not changed');
  assert.notEqual(sent.movableItems[0], dirty.movableItems[0], 'what is sent is a copy');
  noSecret(sent, 'the list of names');
  // The length of the extra marker is a number, and stays one.
  assert.deepEqual([typeof sent.movableItems[1].unitSize, sent.movableItems[1].unitSize], ['number', 25]);
  assert.equal(JSON.parse(JSON.stringify(sent)).movableItems[1].unitSize, 25);
  // false is a value, not a missing field.
  assert.deepEqual([sent.movableItems[1].additive, sent.movableItems[1].masked, sent.movableItems[1].reusable], [false, false, false]);
  assert.deepEqual(projectMovableProps({ ...CLEAN, accessibleView: { announceMode: 'neutral-action-only', neverAnnounceTotals: false } }).accessibleView.neverAnnounceTotals, false);
});

test('F2-P2: a field that is not the kind of value it should be is left out, and nothing is guessed in its place', () => {
  const one = (item) => projectMovableProps({ movableItems: [item], spots: [{ id: 's', label: 'TEST Spot', capacity: 1 }] }).movableItems[0];
  const base = { id: 'a', label: 'TEST A' };
  assert.deepEqual(one({ ...base, unitSize: '25' }), base, 'a length written as words is not a length');
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, null, [25], { is: 25 }, true]) assert.deepEqual(one({ ...base, unitSize: bad, value: bad }), base, String(bad));
  assert.deepEqual(one({ ...base, maxCopies: 2.5, reusable: 'yes', masked: 1, additive: 0, kind: 3, shape: ['wedge'], group: { name: 'x' }, overlayMode: null }), base);
  assert.deepEqual(one({ id: 7, label: '', kind: 'bar' }), { kind: 'bar' }, 'a missing id or label is not made up here: the checker refuses such a lesson, and the page names the piece');
  const spot = (s) => projectMovableProps({ movableItems: [base], spots: [s] }).spots[0];
  assert.deepEqual(spot({ id: 's', label: 'TEST S', capacity: '3', scaleMax: '60', gridCols: 4.5, gridRows: null, role: 9 }), { id: 's', label: 'TEST S' });
  // What is not a piece at all is dropped from its list.
  const mixed = projectMovableProps({ movableItems: [null, 'TEST words', 4, [base], base], spots: ['TEST words', { id: 's', label: 'TEST S', capacity: 1 }], initialPlacements: [null, 'a', { itemId: 'a', spotId: 's' }, { itemId: 1, spotId: {} }, { itemId: 'a' }, { spotId: 's' }], operations: 'move', accessibleView: ['x'] });
  assert.deepEqual(mixed, { stageMode: 'preserve-givens', movableItems: [base], spots: [{ id: 's', label: 'TEST S', capacity: 1 }], initialPlacements: [{ itemId: 'a', spotId: 's' }] }, 'a placement that does not name both a piece and a spot places nothing');
  // No more than the contract's 24 pieces and 8 spots, whatever a lesson holds.
  const many = projectMovableProps({ movableItems: Array.from({ length: 40 }, (_, i) => ({ id: `p-${i}`, label: 'TEST P' })), spots: Array.from({ length: 12 }, (_, i) => ({ id: `s-${i}`, label: 'TEST S', capacity: 1 })) });
  assert.deepEqual([many.movableItems.length, many.spots.length, many.movableItems[23].id, many.spots[7].id], [24, 8, 'p-23', 's-7']);
});

test('F2-P3: how the picture is shown is always said; pieces without spots, or spots without pieces, send nothing else', () => {
  const only = { stageMode: 'preserve-givens' };
  for (const none of [undefined, null, 'TEST words', 5, [], {}, { childCanMove: 'TEST PIECES' }]) assert.deepEqual(projectMovableProps(none), only);
  assert.deepEqual(projectMovableProps({ stageMode: 'replace-after-trade' }), { stageMode: 'replace-after-trade' });
  for (const bad of ['REPLACE-AFTER-TRADE', 'hide-givens', '', 1, null, ['replace-after-trade'], { is: 'replace-after-trade' }]) assert.deepEqual(projectMovableProps({ stageMode: bad }), only, `a mode that is not one of the two: ${JSON.stringify(bad)}`);
  const rest = { interactionMode: 'scaled-bar-compare', initialPlacements: PLACEMENTS, operations: OPERATIONS, accessibleView: VIEW };
  assert.deepEqual(projectMovableProps({ ...rest, movableItems: ITEMS }), only, 'pieces and nowhere to put them');
  assert.deepEqual(projectMovableProps({ ...rest, spots: SPOTS }), only, 'spots and nothing to put there');
  assert.deepEqual(projectMovableProps({ ...rest, movableItems: [], spots: SPOTS }), only);
  assert.deepEqual(projectMovableProps({ ...rest, movableItems: ITEMS, spots: [null] }), only);
  // Pieces and spots alone: only what the lesson writes is sent.
  assert.deepEqual(Object.keys(projectMovableProps({ movableItems: ITEMS, spots: SPOTS })), ['stageMode', 'movableItems', 'spots']);
});

test('F2-P4: a child is sent no piece at the first and second miss, in the reply or on coming back, and all of them from the third', async () => {
  const { a } = await storyWorld({ changeStories: withProps(dirtyProps()) });
  ok(await next(a, 'scene-1'));
  const seen = [];
  for (let miss = 1; miss <= 4; miss += 1) {
    const res = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    const back = ok(await scene(a));
    seen.push(res, back);
    for (const [how, reply] of [['the reply', res], ['coming back', back]]) {
      const help = reply.scene.help;
      const where = `miss ${miss}, ${how}`;
      assert.equal(help.stageMode, 'replace-after-trade', `${where}: how the picture is shown`);
      assert.equal(help.canMove, miss >= 3, where);
      const sent = piecesOf(help);
      if (miss < 3) {
        assert.deepEqual(sent, { stageMode: 'replace-after-trade' }, `${where}: no piece before the third miss`);
        const words = JSON.stringify(reply);
        for (const early of ['red-bar', 'extra-marker', 'TEST Red bar', 'TEST Bench', 'scaled-bar-compare', 'align-start', 'neutral-action-only', 'unitSize']) assert.equal(words.includes(early), false, `${where}: ${early}`);
      } else {
        assert.deepEqual(sent, CLEAN, `${where}: every piece, as the lesson writes it`);
        assert.equal(help.movableItems[1].unitSize, 25, `${where}: the marker's length is a number`);
        assert.equal(help.movable, 'TEST PIECES: single gears into a tray', `${where}: the words about the pieces are still sent`);
      }
    }
  }
  noSecret(seen, 'a reply to the child', seen.map((r) => piecesOf(r.scene.help)));
  // What was there before is as it was: the leaving buttons and the tip come at the third miss, not sooner.
  const replies = seen.filter((_, i) => i % 2 === 0);
  assert.deepEqual(replies.map((r) => r.scene.controls), [['hearAgain', 'goToCheck'], ['hearAgain', 'goToCheck'], ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp'], ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp']]);
  assert.deepEqual(replies.map((r) => 'grownupTip' in r.scene), [false, false, true, true]);
  assert.deepEqual(replies.map((r) => [r.scene.help.level, r.scene.help.say, r.scene.help.labels?.length ?? null]), [[1, 'hint', null], [2, 'hint', 2], [3, 'calm', 2], [3, null, 2]]);
  // Once it is right the help that shows is the same help; the next scene starts with none.
  const right = ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.deepEqual(right.scene.help.movableItems, ITEMS);
  assert.equal(ok(await next(a, 'scene-2')).scene.help, null);
});

test('F2-P5: the parent\'s preview and the child\'s third miss hold the same pieces, field for field, by the one list of names', async () => {
  const dirty = dirtyProps();
  const { a, parent } = await storyWorld({ changeStories: withProps(dirty) });
  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  const [gears, crate] = preview.stories;
  const read = gears.scenes[1].miss;
  ok(await next(a, 'scene-1'));
  let help;
  for (let miss = 1; miss <= 3; miss += 1) help = ok(await answer(a, 'scene-2', WRONG['scene-2'])).scene.help;
  for (const name of SENT_NAMES) assert.deepEqual(read[name], help[name], name);
  assert.deepEqual(SENT_NAMES.filter((name) => name in read), SENT_NAMES);
  assert.deepEqual(piecesOf(read), projectMovableProps(dirty));
  assert.equal(read.movableItems[1].unitSize, 25);
  // The parent still reads the words about the miss, and reads the answer where it always was: beside the question, not among the pieces.
  assert.deepEqual([read.childCanMove, read.labels, read.narration.text], ['TEST PIECES: single gears into a tray', ['TEST LABEL tens', 'TEST LABEL ones'], 'TEST HINT 2: put the tens together first.']);
  assert.deepEqual(gears.scenes[1].action.answers, [{ text: '83' }]);
  noSecret(preview, 'the parent\'s preview', preview.stories.flatMap((story) => story.scenes).filter((s) => s.miss).map((s) => piecesOf(s.miss)));
  // A miss with no pieces, in the same lesson: how the picture is shown, and none of the six other names.
  assert.deepEqual(SENT_NAMES.filter((name) => name in gears.scenes[2].miss), ['stageMode']);
  assert.deepEqual(SENT_NAMES.filter((name) => name in crate.scenes[0].miss), ['stageMode']);
  assert.equal(crate.scenes[0].miss.stageMode, 'preserve-givens');
});

test('F2-P6: a Format 2 lesson that writes no pieces is sent as before, with how the picture is shown and no more', async () => {
  const { a, b } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const NAMES = ['level', 'hint', 'say', 'art', 'picture', 'labels', 'canMove', 'stageMode'];
  for (let miss = 1; miss <= 4; miss += 1) {
    const res = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    const help = res.scene.help;
    assert.deepEqual(Object.keys(help), [...NAMES, ...(miss >= 3 ? ['movable'] : []), ...(miss === 3 ? ['calmLine'] : [])], `miss ${miss}`);
    assert.equal(help.stageMode, 'preserve-givens');
    assert.deepEqual(Object.keys(ok(await scene(a)).scene.help), [...NAMES, ...(miss >= 3 ? ['movable'] : [])], `coming back at miss ${miss}`);
  }
  // The story with no calm line and no words about pieces.
  for (let miss = 1; miss <= 4; miss += 1) {
    const help = ok(await answer(b, 'scene-1', WRONG.crate, { story: 'crate' })).scene.help;
    assert.deepEqual([Object.keys(help), help.stageMode, help.canMove, help.say], [NAMES, 'preserve-givens', miss >= 3, miss < 3 ? 'hint' : null], `miss ${miss}`);
  }
});
