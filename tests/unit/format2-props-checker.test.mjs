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
