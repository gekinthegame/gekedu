// Unit tests for Format 2 interactive props checker rules P-M1..P-M5 (tools/lesson/story-props.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baseLesson, renderPages } from '../helpers/lesson-fixture.mjs';
import { checkLesson, loadStandards } from '../../tools/lesson/check.mjs';
import { CALM } from '../../tools/lesson/stories.mjs';
import { projectMovableProps } from '../../api/src/stories.js';
import { computeBarGeometry, createPropsState, deriveMovableModel } from '../../site/js/story-props.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const standards = loadStandards();
const draft = { draftUnheard: true, standards };

const pass = (read) => { assert.deepEqual(read.problems, []); return read; };
const refused = (read, rule, msgMatch) => {
  assert.equal(read.identity, null, 'invalid lesson folder was accepted');
  const hit = read.problems.find((p) => p.rule === rule && (!msgMatch || msgMatch.test(p.message)));
  assert.ok(hit, `expected ${rule}${msgMatch ? ` matching ${msgMatch}` : ''}, got ${JSON.stringify(read.problems)}`);
};

const theme = (themeId) => ({
  themeId,
  version: 1,
  manifestSha256: sha(readFileSync(new URL(`../../assets/themes/${themeId}/v1/theme.json`, import.meta.url))),
});
const narr = (clip, text) => ({ clip, text, speaker: 'guide' });
const art = (description = 'A robot rolls two gears to the workbench.') => ({
  backdrop: 'backdrop',
  layers: ['guideIdle'],
  description,
  motion: 'roll-in',
});
const validProps = () => ({
  stageMode: 'preserve-givens',
  interactionMode: 'inventory-transfer',
  movableItems: [
    { id: 'gear-1', label: 'Gear 1', kind: 'gear', value: 1 },
    { id: 'gear-2', label: 'Gear 2', kind: 'gear', value: 1 },
  ],
  spots: [
    { id: 'bin', label: 'Gear bin', capacity: 2 },
    { id: 'bench', label: 'Bench', capacity: 2 },
  ],
  initialPlacements: [{ itemId: 'gear-1', spotId: 'bin' }],
  operations: ['move'],
  accessibleView: { announceMode: 'neutral-action-only', neverAnnounceTotals: true },
});

function fixture(t, change = () => {}, { answer = 3, withProps = true, questionType = 'number-entry', secondQuestion = false } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-props-checker-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'v3');
  const f = baseLesson();
  const { lesson: l, key: k } = f;
  const original = structuredClone(l);
  delete l.themeExempt;
  delete l.video;
  l.theme = theme('robots-and-inventors');
  l.format = k.format = 2;
  l.version = k.version = 3;
  l.cartoon = null;
  const covers = [...Object.values(l.worksheet).flat(), 'check-pool', 'c-m1', 'c-w1', 'c-f1'];
  l.teaching = {
    goal: [{ id: 'goal', kind: 'text', text: 'Find the pattern.' }],
    teach: [{ id: 'idea', kind: 'text', text: 'Group the gears.', covers }],
    worked: [{ id: 'sample', kind: 'step', text: 'Put five gears on a tray.' }],
  };
  const makeQuestionScene = (i, qid) => ({
    id: `scene-${i}`,
    art: art(),
    narration: { ...narr(`scene-${i}`, 'I have 2 gears. Can you find the count?'), spoken: 'I have two gears. Can you find the count?' },
    action: { kind: 'question', questionId: qid },
    miss: {
      art: art('The tray waits beside the gear bin.'),
      narration: narr(`scene-${i}-hint`, 'Try moving a gear.'),
      pictureAfterMiss: 'A tray lights up.',
      pictureThatStays: 'The tray stays beside the cart.',
      labels: ['Cart', 'Tray'],
      childCanMove: 'Slide gears onto the tray.',
      ...(withProps ? validProps() : {}),
    },
  });
  const scenes = [
    { id: 'scene-1', art: art(), narration: narr('scene-1', 'Roll the cart over here.'), action: { kind: 'tap', label: 'Roll' } },
    makeQuestionScene(2, 'story-gears'),
  ];
  const q1 = questionType === 'choose-one'
    ? { id: 'story-gears', type: 'choose-one', prompt: 'Which bench holds more?', data: { options: [{ id: 'a', label: 'Blue' }, { id: 'b', label: 'Red' }] } }
    : { id: 'story-gears', type: 'number-entry', prompt: 'How many gears are now on the tray?', data: { maxDigits: 3 } };
  l.questions.push(q1);
  k.entries[q1.id] = questionType === 'choose-one'
    ? { answer: 'a', explanation: 'Blue holds more.' }
    : { answer: { is: answer }, explanation: 'Check the group count.' };
  let scene2 = null;
  if (secondQuestion) {
    scenes.push(makeQuestionScene(3, 'story-gears-2'));
    const q2 = { id: 'story-gears-2', type: 'number-entry', prompt: 'How many gears remain in the bin?', data: { maxDigits: 3 } };
    l.questions.push(q2);
    k.entries[q2.id] = { answer: { is: 4 }, explanation: 'Count the gears left.' };
    scene2 = scenes[2];
  }
  const endIdx = scenes.length + 1;
  scenes.push({
    id: `scene-${endIdx}`,
    art: art(),
    narration: narr(`scene-${endIdx}`, 'You found a two-step pattern!'),
    action: { kind: 'continue', label: 'Go to practice' },
  });
  l.stories = [{
    id: 'gear-cart',
    title: 'The cart',
    skill: 'TEST skill',
    namedIdea: 'two-step pattern',
    scenes,
    grownupTip: 'Move a gear at a time.',
    calmLine: narr('calm', CALM),
  }];
  change({ l, k, story: l.stories[0], scene: scenes[1], scene2, q: q1 });
  Object.assign(original, { lessonId: l.lessonId, grade: l.grade, subject: l.subject, version: 2 });
  k.lessonId = l.lessonId;
  mkdirSync(path.join(root, 'v2'));
  writeFileSync(path.join(root, 'v2/lesson.json'), JSON.stringify(original));
  mkdirSync(path.join(dir, 'print'), { recursive: true });
  for (const [name, value] of Object.entries({ 'lesson.json': JSON.stringify(l), 'key.json': JSON.stringify(k), ...renderPages(f) })) {
    writeFileSync(path.join(dir, name), value);
  }
  return { dir, check: (options = draft) => checkLesson(dir, options) };
}

test('valid structured props pass cleanly with interactivePropsRequired true, false, and omitted', (t) => {
  pass(fixture(t).check());
  pass(fixture(t, ({ l }) => { l.interactivePropsRequired = true; }).check());
  pass(fixture(t, ({ l }) => { l.interactivePropsRequired = false; }).check());
  pass(fixture(t, () => {}, { withProps: false }).check());
  pass(fixture(t, ({ l }) => { l.interactivePropsRequired = false; }, { withProps: false }).check());
});

test('lesson-fields rejects non-boolean interactivePropsRequired', (t) => {
  for (const badVal of ['yes', 1, null, {}]) {
    refused(
      fixture(t, ({ l }) => { l.interactivePropsRequired = badVal; }).check(),
      'lesson-fields',
      /interactivePropsRequired must be true or false/,
    );
  }
});

test('P-M1: bidirectional movableItems/spots pairing and companion fields', (t) => {
  refused(fixture(t, ({ scene }) => { delete scene.miss.movableItems; }).check(), 'P-M1', /both be present or both be absent/);
  refused(fixture(t, ({ scene }) => { delete scene.miss.spots; }).check(), 'P-M1', /both be present or both be absent/);
  for (const companion of ['interactionMode', 'operations', 'initialPlacements', 'accessibleView']) {
    refused(
      fixture(t, ({ scene }) => {
        delete scene.miss.movableItems;
        delete scene.miss.spots;
        for (const k of ['interactionMode', 'operations', 'initialPlacements', 'accessibleView']) {
          if (k !== companion) delete scene.miss[k];
        }
      }).check(),
      'P-M1',
      new RegExp(`${companion} requires both movableItems and spots`),
    );
  }
  refused(fixture(t, ({ scene }) => { delete scene.miss.interactionMode; }).check(), 'P-M1', /interactionMode is required/);
  refused(fixture(t, ({ scene }) => { delete scene.miss.operations; }).check(), 'P-M1', /operations is required/);
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems = []; }).check(), 'P-M1', /1 to 24/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots = []; }).check(), 'P-M1', /1 to 8/);
});

test('P-M1: capacity bounds, reusable maxCopies, open-ten-to-ones, and area-grid formula', (t) => {
  refused(fixture(t, ({ scene }) => { scene.miss.spots[0].capacity = 3; }).check(), 'P-M1', /capacity 3 must be an integer from 1 to 2/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots[0].capacity = 25; }).check(), 'P-M1', /capacity 25/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots[0].capacity = 0; }).check(), 'P-M1', /capacity 0/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots[0].capacity = 1.5; }).check(), 'P-M1', /capacity 1\.5/);

  // reusable requires maxCopies 1..9 and allows capacity up to 24
  pass(fixture(t, ({ scene }) => {
    scene.miss.movableItems[0].reusable = true;
    scene.miss.movableItems[0].maxCopies = 9;
    scene.miss.spots[0].capacity = 24;
  }).check());
  refused(fixture(t, ({ scene }) => {
    scene.miss.movableItems[0].reusable = true;
  }).check(), 'P-M1', /maxCopies/);
  refused(fixture(t, ({ scene }) => {
    scene.miss.movableItems[0].reusable = true;
    scene.miss.movableItems[0].maxCopies = 10;
  }).check(), 'P-M1', /maxCopies/);

  // open-ten-to-ones allows capacity up to 24
  pass(fixture(t, ({ scene }) => {
    scene.miss.operations = ['move', 'open-ten-to-ones'];
    scene.miss.spots[0].capacity = 20;
  }).check());

  // area-outline-fill area-grid allows floor((gridCols * gridRows) / minUnit)
  pass(fixture(t, ({ scene }) => {
    scene.miss.interactionMode = 'area-outline-fill';
    scene.miss.movableItems = [
      { id: 'p1', label: 'Piece 1', kind: 'piece', unitSize: 4 },
      { id: 'p2', label: 'Piece 2', kind: 'piece', unitSize: 4 },
      { id: 'p3', label: 'Piece 3', kind: 'piece', unitSize: 4 },
    ];
    scene.miss.spots = [{ id: 'grid', label: 'Square grid', capacity: 4, role: 'area-grid', gridCols: 4, gridRows: 4 }];
    scene.miss.initialPlacements = [];
  }).check());
  refused(fixture(t, ({ scene }) => {
    scene.miss.interactionMode = 'area-outline-fill';
    scene.miss.movableItems = [{ id: 'p1', label: 'Piece 1', kind: 'piece', unitSize: 4 }];
    scene.miss.spots = [{ id: 'grid', label: 'Square grid', capacity: 5, role: 'area-grid', gridCols: 4, gridRows: 4 }];
    scene.miss.initialPlacements = [];
  }).check(), 'P-M1', /from 1 to 4/);
});

test('P-M1: bracket-inside-bar numeric bound (#5075) rejects 80 inside 62, accepts 25 inside 62 and omitted span', (t) => {
  const mkBracket = (markerFields) => ({ scene }) => {
    scene.miss.interactionMode = 'scaled-bar-compare';
    scene.miss.movableItems = [
      { id: 'host', label: 'Red bar', kind: 'bar', unitSize: 62 },
      { id: 'masked', label: 'Covered bar', kind: 'bar', masked: true },
      { id: 'marker', label: 'Extra marker', kind: 'cover', overlayMode: 'bracket-inside-bar', additive: false, ...markerFields },
    ];
    scene.miss.spots = [{ id: 'b1', label: 'Blue bench', capacity: 3 }];
    scene.miss.initialPlacements = [];
  };
  pass(fixture(t, mkBracket({ unitSize: 25 })).check());
  pass(fixture(t, mkBracket({})).check());
  refused(fixture(t, mkBracket({ unitSize: 80 })).check(), 'P-M1', /exceeds host bar 62/);
  refused(fixture(t, mkBracket({ value: 80 })).check(), 'P-M1', /exceeds host bar 62/);
  refused(fixture(t, mkBracket({ unitSize: -5 })).check(), 'P-M1', /positive finite number/);
});

test('P-M1: initialPlacements and accessibleView validation', (t) => {
  refused(fixture(t, ({ scene }) => { scene.miss.initialPlacements = [{ itemId: 'nope', spotId: 'bin' }]; }).check(), 'P-M1', /unknown itemId/);
  refused(fixture(t, ({ scene }) => { scene.miss.initialPlacements = [{ itemId: 'gear-1', spotId: 'nope' }]; }).check(), 'P-M1', /unknown spotId/);
  refused(fixture(t, ({ scene }) => {
    scene.miss.initialPlacements = [{ itemId: 'gear-1', spotId: 'bin' }, { itemId: 'gear-1', spotId: 'bench' }];
  }).check(), 'P-M1', /duplicate initial placement/);
  refused(fixture(t, ({ scene }) => {
    scene.miss.spots[0].capacity = 1;
    scene.miss.initialPlacements = [{ itemId: 'gear-1', spotId: 'bin' }, { itemId: 'gear-2', spotId: 'bin' }];
  }).check(), 'P-M1', /exceeds capacity/);
  refused(fixture(t, ({ scene }) => {
    scene.miss.initialPlacements = [{ itemId: 'gear-1', spotId: 'bin', extra: true }];
  }).check(), 'P-M1', /not a field/);
  refused(fixture(t, ({ scene }) => { scene.miss.accessibleView = 'loud'; }).check(), 'P-M1', /plain object/);
  refused(fixture(t, ({ scene }) => { scene.miss.accessibleView = { announceMode: '' }; }).check(), 'P-M1', /non-empty string/);
  refused(fixture(t, ({ scene }) => { scene.miss.accessibleView = { neverAnnounceTotals: 'yes' }; }).check(), 'P-M1', /boolean/);
  refused(fixture(t, ({ scene }) => { scene.miss.accessibleView = { mystery: 1 }; }).check(), 'P-M1', /not a field/);
});

test('P-M2: IDs, duplicates, labels, kind, interactionMode, operations, and shape enums', (t) => {
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems[1].id = 'gear-1'; }).check(), 'P-M2', /duplicate item id/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots[1].id = 'bin'; }).check(), 'P-M2', /duplicate spot id/);
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems[0].id = 'Bad_ID!'; }).check(), 'P-M2', /id must match/);
  refused(fixture(t, ({ scene }) => { scene.miss.spots[0].id = 'Bad_ID!'; }).check(), 'P-M2', /id must match/);
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = 'x'.repeat(49); }).check(), 'P-M2', /1 to 48/);
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems[0].kind = 'rocket'; }).check(), 'P-M2', /unknown kind/);
  refused(fixture(t, ({ scene }) => { scene.miss.interactionMode = 'magic-sort'; }).check(), 'P-M2', /unknown interactionMode/);
  refused(fixture(t, ({ scene }) => { scene.miss.operations = []; }).check(), 'P-M2', /operations/);
  refused(fixture(t, ({ scene }) => { scene.miss.operations = ['move', 'move']; }).check(), 'P-M2', /operations/);
  refused(fixture(t, ({ scene }) => { scene.miss.operations = ['teleport']; }).check(), 'P-M2', /operations/);
  refused(fixture(t, ({ scene }) => { scene.miss.movableItems[0].shape = 'hexagon'; }).check(), 'P-M2', /unknown shape/);
});

test('P-M3: rejects every forbidden key anywhere inside props and directly on scene.miss', (t) => {
  const forbidden = ['answer', 'correctSpot', 'expectedSpot', 'solution', 'targetValue', 'key', 'score', 'hint'];
  for (const fk of forbidden) {
    refused(fixture(t, ({ scene }) => { scene.miss[fk] = 'leak'; }).check(), 'P-M3', new RegExp(`forbidden key "${fk}"`));
    refused(fixture(t, ({ scene }) => { scene.miss.movableItems[0][fk] = 'leak'; }).check(), 'P-M3', new RegExp(`forbidden key "${fk}"`));
    refused(fixture(t, ({ scene }) => { scene.miss.spots[0][fk] = 'leak'; }).check(), 'P-M3', new RegExp(`forbidden key "${fk}"`));
    refused(fixture(t, ({ scene }) => { scene.miss.initialPlacements[0][fk] = 'leak'; }).check(), 'P-M3', new RegExp(`forbidden key "${fk}"`));
    refused(fixture(t, ({ scene }) => { scene.miss.accessibleView[fk] = 'leak'; }).check(), 'P-M3', new RegExp(`forbidden key "${fk}"`));
  }
});

test('P-M3 & S14: literal keyed answer leakage (>= 10) and adult terms in prop labels; < 10 and non-props skipped', (t) => {
  refused(
    fixture(t, ({ scene }) => { scene.miss.art.description = 'The number 83 is not shown.'; }, { answer: 83 }).check(),
    'P-M3',
    /leaks literal keyed answer 83/,
  );
  refused(
    fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = 'Total 63 tray'; }, { answer: 63 }).check(),
    'P-M3',
    /leaks literal keyed answer 63/,
  );
  refused(
    fixture(t, ({ scene }) => { scene.miss.spots[0].label = 'Spot 83'; }, { answer: 83 }).check(),
    'P-M3',
    /leaks literal keyed answer 83/,
  );
  // S14 childCopy on prop labels
  refused(
    fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = 'Regrouping tray'; }).check(),
    'S14',
    /regrouping/i,
  );
  // Sub-10 numeric answer and choose-one labels do not false-positive
  pass(fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = 'Tray 3'; }, { answer: 3 }).check());
  pass(fixture(t, () => {}, { questionType: 'choose-one' }).check());
  // Non-props scene does not trigger P-M3 literal-answer scan
  pass(fixture(t, ({ scene }) => { scene.miss.art.description = 'The number 83 is not shown.'; }, { answer: 83, withProps: false }).check());
});

test('PC-1 (#5329): P-M3 catches sentence punctuation, alternate grading rules (oneOf, from/to), and keeps decimal/fraction/superstring controls', (t) => {
  // Sentence-final period, period + next sentence, and punctuation variants across all 3 fields (83 and 63)
  for (const ans of [83, 63]) {
    for (const [artText, labelText] of [
      [`The tray shows this number: ${ans}.`, `Gear count ${ans}.`],
      [`The tray holds a total of ${ans}. Next move the gears.`, `Tray holds ${ans}. Next move.`],
      [`The tray shows gear count ${ans}?`, `Gear count ${ans}?`],
      [`The tray shows gear count ${ans}, ready.`, `Gear count ${ans}, ready.`],
      [`The tray shows gear count (${ans}) here.`, `Gear count (${ans})`],
      [`The tray shows gear count ${ans}!`, `Gear count ${ans}!`],
      [`The tray shows gear count ${ans}; wait.`, `Gear count ${ans}; wait.`],
      [`The tray shows gear count: ${ans}:`, `Gear count: ${ans}:`],
    ]) {
      refused(
        fixture(t, ({ scene }) => { scene.miss.art.description = artText; }, { answer: ans }).check(),
        'P-M3',
        new RegExp(`leaks literal keyed answer ${ans}`),
      );
      refused(
        fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = labelText; }, { answer: ans }).check(),
        'P-M3',
        new RegExp(`leaks literal keyed answer ${ans}`),
      );
      refused(
        fixture(t, ({ scene }) => { scene.miss.spots[0].label = labelText; }, { answer: ans }).check(),
        'P-M3',
        new RegExp(`leaks literal keyed answer ${ans}`),
      );
    }
  }
  // Alternate number rules: oneOf and from/to
  for (const [label, rule] of [
    ['oneOf', { oneOf: [82, 83] }],
    ['from/to', { from: 82, to: 84 }],
  ]) {
    for (const hit of ['The tray holds a total of 83 gears.', 'The tray shows a total count 83.']) {
      refused(
        fixture(t, ({ k, scene }) => {
          k.entries['story-gears'].answer = rule;
          scene.miss.art.description = hit;
        }).check(),
        'P-M3',
        /leaks literal keyed answer 83/,
      );
    }
    pass(fixture(t, ({ k, scene }) => {
      k.entries['story-gears'].answer = rule;
      scene.miss.art.description = `The tray holds 85 gears for ${label}.`;
    }).check());
  }
  // Controls: longer integers, decimals, and fractions must pass
  for (const [safeArt, safeLabel] of [
    ['The tray shows code 183 here.', 'Code 183 on tray.'],
    ['The tray shows length 83.5 units.', 'Length 83.5 units.'],
    ['The tray shows ratio 0.83 here.', 'Ratio 0.83 here.'],
    ['The tray shows value .83 here.', 'Value .83 here.'],
    ['The tray shows part 1/83 here.', 'Part 1/83 shown.'],
    ['The tray shows part 83/100 here.', 'Part 83/100 shown.'],
  ]) {
    pass(fixture(t, ({ scene }) => { scene.miss.art.description = safeArt; }, { answer: 83 }).check());
    pass(fixture(t, ({ scene }) => { scene.miss.movableItems[0].label = safeLabel; }, { answer: 83 }).check());
    pass(fixture(t, ({ scene }) => { scene.miss.spots[0].label = safeLabel; }, { answer: 83 }).check());
  }
});

test('PC-2 (#5329): P-M1 compares bracket-inside-bar against co-located host bar on initial spot', (t) => {
  const mkPlaced = ({ markerSpan, extraBar }) => ({ scene }) => {
    scene.miss.interactionMode = 'scaled-bar-compare';
    scene.miss.movableItems = [
      { id: 'red-bar', label: 'Red bar', kind: 'bar', unitSize: 62 },
      { id: 'masked-bar', label: 'Covered bar', kind: 'bar', unitSize: 100, masked: true },
      { id: 'nonadd-bar', label: 'Note bar', kind: 'bar', unitSize: 100, additive: false },
      { id: 'extra-marker', label: 'Extra marker', kind: 'cover', overlayMode: 'bracket-inside-bar', additive: false, unitSize: markerSpan },
      extraBar,
    ];
    scene.miss.spots = [
      { id: 'bench-red', label: 'Red bench', capacity: 4 },
      { id: 'bench-blue', label: 'Blue bench', capacity: 4 },
    ];
    scene.miss.initialPlacements = [
      { itemId: 'red-bar', spotId: 'bench-red' },
      { itemId: 'masked-bar', spotId: 'bench-red' },
      { itemId: 'nonadd-bar', spotId: 'bench-red' },
      { itemId: 'extra-marker', spotId: 'bench-red' },
      ...(extraBar.placeOn ? [{ itemId: extraBar.id, spotId: extraBar.placeOn }] : []),
    ];
    delete extraBar.placeOn;
  };
  // Unplaced 100-unit spare cannot validate 80 inside 62 on bench-red
  refused(
    fixture(t, mkPlaced({ markerSpan: 80, extraBar: { id: 'spare-bar', label: 'Spare bar', kind: 'bar', unitSize: 100 } })).check(),
    'P-M1',
    /co-located host "red-bar" on "bench-red" \(62\)/,
  );
  // 90-unit bar on bench-blue cannot validate 80 inside 62 on bench-red
  refused(
    fixture(t, mkPlaced({ markerSpan: 80, extraBar: { id: 'blue-bar', label: 'Blue bar', kind: 'bar', unitSize: 90, placeOn: 'bench-blue' } })).check(),
    'P-M1',
    /co-located host "red-bar" on "bench-red" \(62\)/,
  );
  // Valid 25/62 and boundary 62/62 pass cleanly
  pass(fixture(t, mkPlaced({ markerSpan: 25, extraBar: { id: 'blue-bar', label: 'Blue bar', kind: 'bar', unitSize: 90, placeOn: 'bench-blue' } })).check());
  pass(fixture(t, mkPlaced({ markerSpan: 62, extraBar: { id: 'blue-bar', label: 'Blue bar', kind: 'bar', unitSize: 90, placeOn: 'bench-blue' } })).check());
});

test('PC-2 v3 (#5340): P-M1 selects FIRST eligible positive unitSize token in movableItems order (matching story-props.js:253)', (t) => {
  const mkMulti = ({ items, placements }) => ({ scene }) => {
    scene.miss.interactionMode = 'scaled-bar-compare';
    scene.miss.movableItems = items;
    scene.miss.spots = [{ id: 'bench-red', label: 'Red bench', capacity: 3, scaleMax: 90 }];
    scene.miss.initialPlacements = placements;
  };
  const secondBar = { id: 'second-bar', kind: 'bar', label: 'Other bar (20)', value: 20, unitSize: 20 };
  const redBar = { id: 'red-bar', kind: 'bar', label: 'Red bar (62)', value: 62, unitSize: 62 };
  const longBar = { id: 'long-bar', kind: 'bar', label: 'Long bar (90)', value: 90, unitSize: 90 };
  const piece20 = { id: 'small-piece', kind: 'piece', label: 'Small piece (20)', unitSize: 20, additive: true };
  const marker = (span) => ({ id: 'extra-marker', kind: 'cover', label: `Extra marker (${span})`, overlayMode: 'bracket-inside-bar', additive: false, unitSize: span });

  const orderA = (a, b) => [
    { itemId: a.id, spotId: 'bench-red' },
    { itemId: b.id, spotId: 'bench-red' },
    { itemId: 'extra-marker', spotId: 'bench-red' },
  ];
  const orderB = (a, b) => [
    { itemId: 'extra-marker', spotId: 'bench-red' },
    { itemId: b.id, spotId: 'bench-red' },
    { itemId: a.id, spotId: 'bench-red' },
  ];

  // second-bar (20) prepended before red-bar (62): FAIL P-M1 in both initialPlacements orders
  for (const [name, placements] of [['forward', orderA(secondBar, redBar)], ['reversed', orderB(secondBar, redBar)]]) {
    refused(
      fixture(t, mkMulti({ items: [secondBar, redBar, marker(25)], placements })).check(),
      'P-M1',
      /co-located host "second-bar" on "bench-red" \(20\)/,
    );
    // red-bar (62) first before second-bar (20): PASS in both initialPlacements orders
    pass(fixture(t, mkMulti({ items: [redBar, secondBar, marker(25)], placements }), {}).check(), name);
  }

  // red-bar (62) before long-bar (90): spans 63/80/90 fail, 62 passes in both placement orders
  for (const placements of [orderA(redBar, longBar), orderB(redBar, longBar)]) {
    for (const span of [63, 80, 90]) {
      refused(
        fixture(t, mkMulti({ items: [redBar, longBar, marker(span)], placements })).check(),
        'P-M1',
        /co-located host "red-bar" on "bench-red" \(62\)/,
      );
    }
    pass(fixture(t, mkMulti({ items: [redBar, longBar, marker(62)], placements })).check());
  }

  // Non-bar piece (kind: 'piece', unitSize: 20, additive: true) before red-bar (62): FAIL P-M1
  refused(
    fixture(t, mkMulti({ items: [piece20, redBar, marker(25)], placements: orderA(piece20, redBar) })).check(),
    'P-M1',
    /co-located host "small-piece" on "bench-red" \(20\)/,
  );
});

test('PC-2 v4 (#5350): a reusable template starts on no spot, so it is never the host of an initially placed bracket', (t) => {
  // What the player itself starts with on a spot: the tokens there in order, the host it picks, what it draws.
  const playerOn = (miss, spotId) => {
    const model = deriveMovableModel(projectMovableProps(miss));
    const state = createPropsState(model);
    const there = state.order.filter((id) => state.spotOf.get(id) === spotId).map((id) => state.tokens.get(id));
    const geo = computeBarGeometry(there, model.spots.find((spot) => spot.id === spotId));
    return { there: there.map((token) => token.id), host: geo.hostUnits, drawn: geo.brackets.map((b) => b.itemId), errors: geo.errors };
  };
  const probe = ({ items, placements, operations = ['move'], capacity = 3 }) => {
    let miss;
    const read = fixture(t, ({ scene }) => {
      Object.assign(scene.miss, {
        interactionMode: 'scaled-bar-compare',
        movableItems: items,
        spots: [
          { id: 'bench-red', label: 'Red bench', capacity, scaleMax: 90 },
          { id: 'bench-blue', label: 'Blue bench', capacity: 3, scaleMax: 90 },
        ],
        initialPlacements: placements,
        operations,
      });
      miss = structuredClone(scene.miss);
    }).check();
    return { read, player: playerOn(miss, 'bench-red') };
  };
  const onRed = (...ids) => ids.map((itemId) => ({ itemId, spotId: 'bench-red' }));
  const TEMPLATE = { reusable: true, maxCopies: 2 };
  const COPY_OPS = ['move', 'add-copy', 'remove-copy'];
  const redBar = (units) => ({ id: 'red-bar', kind: 'bar', label: `Red bar (${units})`, value: units, unitSize: units });
  const spare = (kind, units, more = {}) => ({ id: 'spare', kind, label: `Spare (${units})`, unitSize: units, ...more });
  const marker = (span, more = {}) => ({ id: 'extra-marker', kind: 'cover', label: `Extra marker (${span})`, overlayMode: 'bracket-inside-bar', additive: false, unitSize: span, ...more });
  const hostNamed = (id, units) => new RegExp(`span \\d+ exceeds co-located host "${id}" on "bench-red" \\(${units}\\)`);

  // The spare, the red bar and the bracket are all declared on the red bench. [red bar, spare, bracket span]
  const SIZES = [[20, 62, 25], [62, 20, 25], [62, 90, 80], [62, 90, 62]];
  let count = 0;
  for (const kind of ['piece', 'bar']) {
    for (const spareFirst of [true, false]) {
      for (const reversed of [false, true]) {
        for (const [hostUnits, spareUnits, span] of SIZES) {
          const build = (more) => {
            const bars = spareFirst ? [spare(kind, spareUnits, more), redBar(hostUnits)] : [redBar(hostUnits), spare(kind, spareUnits, more)];
            const placements = onRed('red-bar', 'extra-marker', 'spare');
            return { items: [...bars, marker(span)], placements: reversed ? placements.reverse() : placements };
          };
          const label = `${kind} spare ${spareUnits} ${spareFirst ? 'before' : 'after'} red bar ${hostUnits}, bracket ${span}, placements ${reversed ? 'reversed' : 'as listed'}`;

          // A template: the player starts with the red bar and the bracket only, so the red bar is the host.
          for (const operations of [['move'], COPY_OPS]) {
            const { read, player } = probe({ ...build(TEMPLATE), operations });
            const where = `template, ${label}, ${operations.length > 1 ? 'with' : 'without'} copy operations`;
            assert.deepEqual([player.there, player.host], [['red-bar', 'extra-marker'], hostUnits], `${where}: what the player starts with`);
            if (span > hostUnits) {
              assert.deepEqual([player.drawn, player.errors], [[], [`bracket-exceeds-host:extra-marker:${span}>${hostUnits}`]], where);
              refused(read, 'P-M1', hostNamed('red-bar', hostUnits));
              assert.equal(read.problems.length, 1, `${where}: that one problem only`);
            } else {
              assert.deepEqual([player.drawn, player.errors], [['extra-marker'], []], where);
              assert.deepEqual(read.problems, [], where);
            }
            count += 1;
          }

          // The same item as an ordinary token is really there: the first of the two in item order is the host.
          for (const more of [{}, { reusable: false }]) {
            const { read, player } = probe(build(more));
            const [first, firstUnits] = spareFirst ? ['spare', spareUnits] : ['red-bar', hostUnits];
            const where = `ordinary${'reusable' in more ? ' (reusable: false)' : ''}, ${label}`;
            assert.deepEqual([player.there, player.host], [spareFirst ? ['spare', 'red-bar', 'extra-marker'] : ['red-bar', 'spare', 'extra-marker'], firstUnits], where);
            assert.equal(player.errors.length === 0, span <= firstUnits, where);
            if (span > firstUnits) refused(read, 'P-M1', hostNamed(first, firstUnits));
            else assert.deepEqual(read.problems, [], where);
            count += 1;
          }
        }
      }
    }
  }
  assert.equal(count, 128);

  // Chad's four rows (#5350), by name. Template 62 + red 20 + bracket 25: refused. Template 20 + red 62: accepted.
  refused(probe({ items: [spare('piece', 62, TEMPLATE), redBar(20), marker(25)], placements: onRed('red-bar', 'extra-marker', 'spare') }).read, 'P-M1', hostNamed('red-bar', 20));
  pass(probe({ items: [spare('piece', 20, TEMPLATE), redBar(62), marker(25)], placements: onRed('red-bar', 'extra-marker', 'spare') }).read);
  refused(probe({ items: [spare('piece', 90, TEMPLATE), redBar(62), marker(80)], placements: onRed('red-bar', 'extra-marker', 'spare'), operations: COPY_OPS }).read, 'P-M1', hostNamed('red-bar', 62));
  pass(probe({ items: [spare('piece', 62), redBar(20), marker(25)], placements: onRed('red-bar', 'extra-marker', 'spare') }).read);

  // A template and no real bar on the bench: the bracket has no host there. The loose rule applies
  // (the longest bar in the scene), as for a bracket that starts in the tray; the template is not a host.
  for (const kind of ['piece', 'bar']) {
    const alone = (span) => probe({ items: [spare(kind, 20, TEMPLATE), redBar(62), marker(span)], placements: onRed('extra-marker', 'spare') });
    const { read, player } = alone(25);
    assert.deepEqual([player.there, player.host, player.errors], [['extra-marker'], null, []]);
    pass(read);
    refused(alone(63).read, 'P-M1', /span 63 exceeds host bar 62$/);
  }

  // The bracket itself a template: the player puts no copy of it on the bench, so it is not initially placed.
  // An ordinary bracket of 80 on the red bench is held to the red bar (62); a template bracket to the loose rule.
  const longBar = { id: 'long-bar', kind: 'bar', label: 'Long bar (100)', unitSize: 100 };
  const bracketCase = (span, more) => probe({ items: [redBar(62), longBar, marker(span, more)], placements: onRed('red-bar', 'extra-marker'), operations: COPY_OPS });
  refused(bracketCase(80, {}).read, 'P-M1', hostNamed('red-bar', 62));
  const templateBracket = bracketCase(80, TEMPLATE);
  assert.deepEqual([templateBracket.player.there, templateBracket.player.errors], [['red-bar'], []]);
  pass(templateBracket.read);
  refused(bracketCase(101, TEMPLATE).read, 'P-M1', /span 101 exceeds host bar 100$/);

  // Bars that give a length as value only (#5337): the template is not among the bars on the bench either.
  const valueBar = (id, units, more = {}) => ({ id, kind: 'bar', label: `Bar (${units})`, value: units, ...more });
  const valueCase = (span, more) => probe({ items: [valueBar('spare', 90, more), valueBar('red-bar', 62), marker(span)], placements: onRed('red-bar', 'extra-marker', 'spare') }).read;
  pass(valueCase(80, {}));
  refused(valueCase(80, TEMPLATE), 'P-M1', /span 80 exceeds co-located host bar on "bench-red" 62$/);
  pass(valueCase(62, TEMPLATE));
  // A template value-only bar and no real bar on the bench: the loose rule again, where a template bar counts.
  pass(probe({ items: [valueBar('spare', 90, TEMPLATE), valueBar('red-bar', 62), marker(80)], placements: onRed('extra-marker', 'spare') }).read);

  // Two templates ahead of a covered bar and the real host: still the real host.
  const crowd = (span, capacity = 5) => probe({
    items: [spare('piece', 90, TEMPLATE), { id: 'spare-2', kind: 'bar', label: 'Spare 2 (80)', unitSize: 80, reusable: true, maxCopies: 1 }, { id: 'covered', kind: 'bar', label: 'Covered bar', unitSize: 70, masked: true }, redBar(62), marker(span)],
    placements: onRed('spare', 'spare-2', 'covered', 'red-bar', 'extra-marker'),
    capacity,
  });
  assert.deepEqual([crowd(70).player.there, crowd(70).player.host], [['covered', 'red-bar', 'extra-marker'], 62]);
  refused(crowd(70).read, 'P-M1', hostNamed('red-bar', 62));
  pass(crowd(62).read);
  // Not changed here, and the same on both sides: a placement that names a template still takes a place in the
  // count against the spot's capacity, in the player's model and in the checker, so one place too few is refused.
  assert.deepEqual(crowd(62, 4).player.there, ['covered', 'red-bar'], 'the player drops the placement past the capacity: the bracket');
  refused(crowd(62, 4).read, 'P-M1', /initialPlacements exceeds capacity on spot "bench-red"/);
});

test('P-M4: stageMode validation works with and without structured props', (t) => {
  pass(fixture(t, ({ scene }) => { scene.miss.stageMode = 'preserve-givens'; }, { withProps: false }).check());
  pass(fixture(t, ({ scene }) => { scene.miss.stageMode = 'replace-after-trade'; }, { withProps: false }).check());
  refused(fixture(t, ({ scene }) => { scene.miss.stageMode = 'drop-all'; }, { withProps: false }).check(), 'P-M4');
  refused(fixture(t, ({ scene }) => { scene.miss.stageMode = 'drop-all'; }).check(), 'P-M4');
});

test('P-M5: interactivePropsRequired requires paired props on every scene.miss', (t) => {
  refused(
    fixture(t, ({ l, scene2 }) => {
      l.interactivePropsRequired = true;
      for (const k of ['stageMode', 'interactionMode', 'movableItems', 'spots', 'initialPlacements', 'operations', 'accessibleView']) {
        delete scene2.miss[k];
      }
    }, { secondQuestion: true }).check(),
    'P-M5',
    /interactivePropsRequired is true/,
  );
});

test('backward compatibility: all 6 committed Format 2 v3 lessons still pass --draft-unheard', (t) => {
  const lessons = [
    'grade-2/ela/m3-l01',
    'grade-2/math/m1-l01',
    'grade-2/math/m2-l01',
    'grade-2/math/m2-l04',
    'grade-2/math/m3-l05',
    'grade-2/math/m4-l03',
  ];
  for (const rel of lessons) {
    const src = path.join(ROOT, 'content', 'lessons', rel, 'v3');
    const baseline = path.join(ROOT, 'content', 'lessons', rel, 'v2');
    const res = checkLesson(src, { ...draft, baseline });
    assert.deepEqual(res.problems, [], `${rel} regressed: ${JSON.stringify(res.problems)}`);
  }
});
