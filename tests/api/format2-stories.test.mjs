// Lesson Format 2, the API's part (FORMAT2-IMPL-API-AND-AUDIO): a child's stories, one scene at a
// time; staying until it is right; the place and the counts that are kept; the parent's preview.
// Every lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LESSON, L, STORIES, RIGHT, WRONG, storyWorld, scene, answer, next, again, held, stop, rows, reply, textsOf, randomUUID, testStories, stranger,
} from './format2-world.mjs';
import { deleteChildWithKey, deleteFamilyWithKey } from '../helpers/data-safety-world.mjs';
import { withdraw } from '../helpers/lesson-library.mjs';
import { FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';

const tries = (db) => rows(db, 'SELECT child_id, story_id, scene_id, kind, tries, misses, round, round_misses, solved, last_result FROM story_scene_tries ORDER BY child_id, story_id, scene_id');
const places = (db) => rows(db, 'SELECT child_id, story_id, kind, round, scene_index, done, times_finished FROM story_progress ORDER BY child_id, story_id');
const ok = (res) => { assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };
/** Play the gears story from wherever the child is to its end, answering right. */
async function finishGears(child) {
  for (;;) {
    const at = ok(await scene(child));
    if (at.done) return at;
    if (at.scene.action.kind === 'question' && !at.scene.action.solved) ok(await answer(child, at.scene.id, RIGHT[at.scene.id]));
    ok(await next(child, at.scene.id));
  }
}

test('F2-S1: a child is sent the stories of a lesson and one scene, and nothing of a later scene, the key or the parent\'s words', async () => {
  const { a } = await storyWorld();
  const list = ok(await a.get(STORIES));
  assert.deepEqual(list.stories.map((s) => [s.storyId, s.sceneCount, s.sceneIndex, s.done]), [['gears', 4, 0, false], ['crate', 2, 0, false]]);
  const first = ok(await scene(a));
  assert.deepEqual([first.kind, first.sceneIndex, first.sceneCount, first.scene.id, first.clipsPending], ['story', 0, 4, 'scene-1', true]);
  assert.deepEqual(first.scene.action, { kind: 'tap', label: 'TEST LABEL: call the cart' });
  assert.deepEqual(first.scene.controls, ['hearAgain', 'goToCheck']);

  const sent = [list, first, ok(await next(a, 'scene-1'))];
  const second = sent[2];
  assert.deepEqual([second.sceneIndex, second.scene.id, second.scene.action.kind, second.scene.action.solved, second.scene.help], [1, 'scene-2', 'question', false, null]);
  assert.deepEqual(second.scene.action.question, { id: 'story-gears-1', type: 'number-entry', prompt: 'TEST STORY QUESTION: 46 gears and 37 gears. How many?', data: { maxDigits: 3 } });
  const words = sent.flatMap(textsOf).join('\n');
  for (const hidden of ['TEST SCENE 3', 'TEST SCENE 4', 'TEST HINT', 'TEST CALM LINE', 'TEST TIP', 'TEST SKILL', 'TEST IDEA NAME', 'EXPLANATION', 'forty-six', 'TEST PICTURE AFTER', 'TEST PICTURE THAT STAYS']) {
    assert.equal(words.includes(hidden), false, `nothing sent before it is due: ${hidden}`);
  }
  assert.equal(JSON.stringify(sent).includes('"answer'), false, 'no answer of the key is in any reply');
});

test('F2-S2: a wrong answer keeps the child on the scene; the help grows for three misses and then stays calm', async () => {
  const { db, a, ada } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const seen = [];
  for (let miss = 1; miss <= 5; miss += 1) {
    const res = ok(await answer(a, 'scene-2', WRONG['scene-2']));
    seen.push(res);
    assert.deepEqual([res.saved, res.kind, res.result, res.sceneIndex, res.scene.id, res.scene.action.solved], [true, 'story', 'not-yet', 1, 'scene-2', false], `miss ${miss}`);
    assert.deepEqual(reply(await next(a, 'scene-2')), [409, 'not_yet'], 'the scene does not let go until it is right');
  }
  const help = seen.map((r) => r.scene.help);
  assert.deepEqual(help.map((h) => [h.level, h.say, h.canMove, h.labels]), [
    [1, 'hint', false, null],
    [2, 'hint', false, ['TEST LABEL tens', 'TEST LABEL ones']],
    [3, 'calm', true, ['TEST LABEL tens', 'TEST LABEL ones']],
    [3, null, true, ['TEST LABEL tens', 'TEST LABEL ones']],
    [3, null, true, ['TEST LABEL tens', 'TEST LABEL ones']],
  ]);
  assert.equal(help[0].picture, 'TEST PICTURE AFTER A MISS: the gears slide into trays of ten.');
  for (const h of help.slice(1)) assert.equal(h.picture, 'TEST PICTURE THAT STAYS: trays in a row.');
  for (const h of help) assert.equal(h.art.description, 'TEST MISS ART: the guide beside the gears.');
  // The hint and the calm line are narration as the scene's is: speaker, text and an address, and no spoken form.
  for (const h of help) assert.deepEqual(h.hint, { speaker: 'guide', text: 'TEST HINT 2: put the tens together first.', clipUrl: null });
  assert.deepEqual(Object.keys(help[2].calmLine).sort(), ['clipUrl', 'speaker', 'text']);
  for (const h of help) assert.equal(h.hint.text, 'TEST HINT 2: put the tens together first.');
  assert.deepEqual(help.map((h) => h.calmLine?.text ?? null), [null, null, 'TEST CALM LINE: take all the time you need.', null, null], 'the calm line is said once');
  assert.deepEqual(help.map((h) => h.movable ?? null), [null, null, 'TEST PIECES: single gears into a tray', 'TEST PIECES: single gears into a tray', 'TEST PIECES: single gears into a tray']);
  assert.deepEqual(seen.map((r) => r.scene.controls.length), [2, 2, 4, 4, 4]);
  assert.deepEqual(seen[2].scene.controls, ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp']);
  assert.deepEqual(seen.map((r) => r.scene.grownupTip ?? null), [null, null, 'TEST TIP FOR THE GROWN-UP: use sticks in bundles of ten.', 'TEST TIP FOR THE GROWN-UP: use sticks in bundles of ten.', 'TEST TIP FOR THE GROWN-UP: use sticks in bundles of ten.']);
  // The page is never told the answer, the explanation, or how many tries there have been.
  const words = JSON.stringify(seen, (name, value) => (name === 'press' ? undefined : value));   // a press's name is random letters and digits
  for (const hidden of ['83', 'EXPLANATION', '"tries"', '"misses"', 'tryNumber']) assert.equal(words.includes(hidden), false, hidden);

  // Coming back: the same scene, the whole question again, the same help, and nothing said anew.
  const back = ok(await scene(a));
  assert.deepEqual([back.scene.id, back.scene.help.level, back.scene.help.say, back.scene.help.canMove, back.scene.action.question.prompt], ['scene-2', 3, null, true, 'TEST STORY QUESTION: 46 gears and 37 gears. How many?']);

  // Right after many tries is the same reply as right at once, but for the help that still shows.
  const right = ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.deepEqual([right.result, right.scene.action.solved, right.sceneIndex], ['right', true, 1], 'the page moves on only when the child chooses to');
  assert.deepEqual(tries(db), [{ child_id: ada, story_id: 'gears', scene_id: 'scene-2', kind: 'story', tries: 6, misses: 5, round: 1, round_misses: 5, solved: 1, last_result: 'right' }]);
  assert.equal(ok(await next(a, 'scene-2')).scene.id, 'scene-3');
});

test('F2-S3: a right answer at the first try and one after many tries are told the same; a story with no calm line says nothing at the third miss', async () => {
  const { a, b } = await storyWorld();
  const first = ok(await answer(a, 'scene-1', RIGHT.crate, { story: 'crate' }));
  for (let miss = 1; miss <= 3; miss += 1) {
    const res = ok(await answer(b, 'scene-1', WRONG.crate, { story: 'crate' }));
    assert.deepEqual([res.scene.help.level, res.scene.help.say, res.scene.help.canMove, 'calmLine' in res.scene.help], [miss, miss < 3 ? 'hint' : null, miss === 3, false]);
  }
  const late = ok(await answer(b, 'scene-1', RIGHT.crate, { story: 'crate' }));
  const told = (r) => [r.saved, r.kind, r.result, r.sceneIndex, r.done, r.scene.action];
  assert.deepEqual(told(late), told(first));
});

test('F2-S4: the same press sent again is one try; what is not an answer is not a try; a scene that is right counts no more', async () => {
  const { db, a } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const tryId = randomUUID();
  const once = ok(await answer(a, 'scene-2', WRONG['scene-2'], { tryId }));
  const twice = ok(await answer(a, 'scene-2', WRONG['scene-2'], { tryId }));
  assert.deepEqual(twice, once, 'a retry after a lost reply gets the same reply');
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses]), [[1, 1]]);
  for (const bad of [{}, { number: 'abc' }, { option: 'o1' }, null]) assert.deepEqual(reply(await answer(a, 'scene-2', bad)), [422, 'invalid_answer']);
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, { tryId: 'not-an-id', sceneId: 'scene-2', answer: RIGHT['scene-2'] })), [400, 'invalid_request']);
  assert.deepEqual(reply(await answer(a, 'scene-3', RIGHT['scene-3'])), [409, 'scene_changed'], 'only the scene the child is on can be answered');
  assert.deepEqual(reply(await next(a, 'scene-3')), [409, 'scene_changed']);
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses]), [[1, 1]]);
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.equal(ok(await answer(a, 'scene-2', WRONG['scene-2'])).result, 'right', 'already right: nothing more is marked');
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses, t.solved]), [[2, 1, 1]]);
  // A tap scene has no question to answer.
  const { a: fresh } = await storyWorld();
  assert.deepEqual(reply(await answer(fresh, 'scene-1', RIGHT['scene-2'])), [422, 'no_question']);
});

test('F2-S5: of presses that arrive together for the same scene as it was, one is counted, and the same press arriving twice is counted once', async () => {
  const { db, a } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const at = await held(a);
  const tryId = randomUUID();
  const all = await Promise.all([
    answer(a, 'scene-2', WRONG['scene-2'], at), answer(a, 'scene-2', WRONG['scene-2'], at), answer(a, 'scene-2', WRONG['scene-2'], at),
    answer(a, 'scene-2', WRONG['scene-2'], { ...at, tryId }), answer(a, 'scene-2', WRONG['scene-2'], { ...at, tryId }),
  ]);
  for (const res of all) assert.deepEqual([res.status, res.json.result, res.json.scene.help.level], [200, 'not-yet', 1]);
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses, t.round_misses]), [[1, 1, 1]]);
  assert.equal(all.filter((res) => res.json.scene.help.say === 'hint').length >= 1, true, 'the press that was counted is told to say the hint');
  // Every reply names the scene's latest press, so the next press from any of them is counted.
  assert.equal(new Set(all.map((res) => res.json.scene.action.press)).size, 1);
  ok(await answer(a, 'scene-2', WRONG['scene-2'], { play: 1, press: all[0].json.scene.action.press }));
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses]), [[2, 2]]);
});

test('F2-S6: the place is kept; the last scene finishes the story; hearing it again asks the questions again and keeps the counts', async () => {
  const { db, a, ada } = await storyWorld();
  ok(await next(a, 'scene-1'));
  ok(await answer(a, 'scene-2', WRONG['scene-2']));
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.equal(ok(await next(a, 'scene-2')).scene.id, 'scene-3');
  assert.equal(ok(await next(a, 'scene-2')).scene.id, 'scene-3', 'the same press sent again moves nothing');
  assert.deepEqual(places(db), [{ child_id: ada, story_id: 'gears', kind: 'story', round: 1, scene_index: 2, done: 0, times_finished: 0 }]);
  assert.deepEqual(ok(await a.get(STORIES)).stories.map((s) => [s.storyId, s.sceneIndex, s.done]), [['gears', 2, false], ['crate', 0, false]]);
  assert.deepEqual(reply(await again(a)), [200, null]);
  assert.equal(ok(await scene(a)).scene.id, 'scene-3', 'a story that is not finished is not started again');

  const done = await finishGears(a);
  assert.deepEqual([done.done, done.sceneIndex, done.scene.id], [true, 3, 'scene-4']);
  assert.equal(ok(await next(a, 'scene-4')).done, true, 'finishing twice is finishing once');
  assert.deepEqual(places(db).map((p) => [p.round, p.scene_index, p.done, p.times_finished]), [[1, 3, 1, 1]]);
  assert.deepEqual(ok(await a.get(STORIES)).stories[0], { storyId: 'gears', title: 'TEST STORY: the gear cart', sceneCount: 4, sceneIndex: 3, done: true, finishedBefore: true, voices: [] });

  const anew = ok(await again(a));
  assert.deepEqual([anew.sceneIndex, anew.done, anew.scene.id], [0, false, 'scene-1']);
  const asked = ok(await next(a, 'scene-1'));
  assert.deepEqual([asked.scene.action.solved, asked.scene.help], [false, null], 'the question is asked again, with no help showing');
  assert.deepEqual(reply(await next(a, 'scene-2')), [409, 'not_yet']);
  assert.equal(ok(await answer(a, 'scene-2', WRONG['scene-2'])).scene.help.level, 1, 'help starts again with this time through');
  await finishGears(a);
  assert.deepEqual(places(db).map((p) => [p.round, p.done, p.times_finished]), [[2, 1, 2]]);
  assert.deepEqual(tries(db).filter((t) => t.scene_id === 'scene-2').map((t) => [t.tries, t.misses, t.round, t.round_misses, t.solved]), [[4, 2, 2, 1, 1]], 'the counts are of every time through');
});

test('F2-S7: story work is practice of kind "story": it changes no mastery, check, worksheet or record table, and a story question cannot be answered as worksheet work', async () => {
  const { db, a } = await storyWorld();
  const others = [...FAMILY_TABLES, ...LEARNING_TABLES].filter((t) => !['story_progress', 'story_scene_tries', 'session', 'device'].includes(t));
  const dump = () => JSON.stringify(others.map((t) => rows(db, `SELECT * FROM ${t} ORDER BY rowid`)));
  const before = dump();
  ok(await next(a, 'scene-1'));
  ok(await answer(a, 'scene-2', WRONG['scene-2']));
  await finishGears(a);
  assert.equal(dump(), before, 'nothing but the two story tables was written');
  assert.equal(tries(db).length, 2);
  for (const table of ['story_progress', 'story_scene_tries']) {
    assert.ok(LEARNING_TABLES.includes(table), `${table} is reached only through the family's doorway`);
    assert.throws(() => db.sqlite.prepare(`UPDATE ${table} SET kind = 'mastery'`).run(), /constraint/i, `${table} can hold nothing but story practice`);
  }
  const asWorksheet = await a.post(`/api/student/worksheets/${L}/1/tries`, { tryId: randomUUID(), questionId: 'story-gears-1', answer: RIGHT['scene-2'], clientAt: 5 });
  assert.deepEqual(reply(asWorksheet), [422, 'unknown_question']);
  const sheet = ok(await a.get(`/api/student/worksheets/${L}/1`));
  assert.equal(JSON.stringify(sheet).includes('story-gears'), false, 'the worksheet does not show a story question');
  assert.equal(JSON.stringify(sheet).includes('TEST SCENE'), false);
});

test('F2-S8: each child has their own place; a stopped or withdrawn lesson, another family and a stranger get nothing', async () => {
  const world = await storyWorld();
  const { db, desk, parent, a, b, ada, ben } = world;
  ok(await next(a, 'scene-1'));
  ok(await answer(a, 'scene-2', WRONG['scene-2']));
  assert.deepEqual([ok(await scene(b)).scene.id, ok(await scene(b)).scene.help], ['scene-1', null], 'a sister\'s place is not a brother\'s');
  assert.deepEqual(tries(db).map((t) => t.child_id), [ada]);

  const other = await world.otherFamily();
  assert.equal(ok(await scene(other.student)).scene.id, 'scene-1');
  assert.deepEqual(reply(await other.parent.get(`/api/parent/children/${ada}/child-lessons/${L}/1/stories`)), [404, 'not_found']);
  assert.deepEqual(reply(await scene(stranger(world))), [401, 'not_signed_in']);
  assert.deepEqual(reply(await scene(parent)), [403, 'forbidden']);
  assert.deepEqual(reply(await a.get(`/api/parent/lesson-library/${L}/1/stories`)), [403, 'forbidden']);
  assert.deepEqual(reply(await a.get(`/api/student/stories/${L}/2/gears/scene`)), [404, 'not_found']);
  assert.deepEqual(reply(await scene(a, 'no-such-story')), [404, 'not_found']);

  assert.equal((await stop(parent, ada)).status, 200);
  const calls = [() => a.get(STORIES), () => scene(a), () => answer(a, 'scene-2', RIGHT['scene-2']), () => next(a, 'scene-2'), () => again(a)];
  for (const call of calls) assert.deepEqual(reply(await call()), [404, 'not_found'], 'stopped by the parent');
  assert.deepEqual(tries(db).map((t) => [t.tries, t.solved]), [[1, 0]], 'nothing is counted after the lesson is stopped');
  assert.throws(() => db.sqlite.prepare('UPDATE story_scene_tries SET tries = tries + 1 WHERE child_id = ?').run(ada), /a story needs a lesson/);
  // The parent still reads what was done.
  const read = ok(await parent.get(`/api/parent/children/${ada}/child-lessons/${L}/1/stories`));
  assert.deepEqual(read.stories[0].scenes[0], { sceneId: 'scene-2', tries: 1, misses: 1, lastResult: 'not-yet', lastAt: read.stories[0].scenes[0].lastAt });

  assert.equal(ok(await scene(b)).scene.id, 'scene-1', 'the brother still has it');
  assert.deepEqual(reply(await withdraw(desk)), [200, null]);
  assert.deepEqual(reply(await scene(b)), [404, 'not_found']);
  assert.deepEqual(reply(await parent.get(`/api/parent/lesson-library/${L}/1/stories`)), [404, 'not_found']);
  void ben;
});

test('F2-S9: the parent reads every scene with its words, spoken form, answer and help, and each child\'s place and counts', async () => {
  const { parent, a, ada, ben, folder } = await storyWorld();
  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  assert.deepEqual([preview.lessonId, preview.version, preview.sha256], [LESSON, 1, folder.identity]);
  const [gears, crate] = preview.stories;
  assert.deepEqual([gears.storyId, gears.skill, gears.namedIdea, gears.grownupTip, gears.calmLine.text, gears.clipsPending, gears.voices], ['gears', 'TEST SKILL IN ADULT WORDS: add within 100', 'TEST IDEA NAME', 'TEST TIP FOR THE GROWN-UP: use sticks in bundles of ten.', 'TEST CALM LINE: take all the time you need.', true, []]);
  assert.equal(crate.calmLine, null);
  assert.deepEqual(gears.scenes.map((s) => s.id), ['scene-1', 'scene-2', 'scene-3', 'scene-4']);
  const two = gears.scenes[1];
  assert.deepEqual(two.narration, { speaker: 'guide', text: 'TEST SCENE 2: 46 and 37. How many now?', clipUrl: null, spoken: 'TEST SCENE 2: forty-six and thirty-seven. How many now?' });
  assert.deepEqual([two.action.answers, two.action.explanation], [[{ text: '83' }], 'TEST STORY EXPLANATION: 46 + 37 = 83.']);
  assert.deepEqual([two.miss.narration.text, two.miss.pictureAfterMiss, two.miss.pictureThatStays, two.miss.labels, two.miss.childCanMove], ['TEST HINT 2: put the tens together first.', 'TEST PICTURE AFTER A MISS: the gears slide into trays of ten.', 'TEST PICTURE THAT STAYS: trays in a row.', ['TEST LABEL tens', 'TEST LABEL ones'], 'TEST PIECES: single gears into a tray']);
  assert.deepEqual(gears.scenes[2].action.answers, [{ text: 'TEST BIN B' }]);

  ok(await next(a, 'scene-1'));
  ok(await answer(a, 'scene-2', WRONG['scene-2']));
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  const read = ok(await parent.get(`/api/parent/children/${ada}/child-lessons/${L}/1/stories`));
  assert.deepEqual(read.stories.map((s) => [s.storyId, s.started, s.sceneIndex, s.timesFinished, s.scenes.map((x) => [x.sceneId, x.tries, x.misses, x.lastResult])]), [
    ['gears', true, 1, 0, [['scene-2', 2, 1, 'right'], ['scene-3', 0, 0, null]]],
    ['crate', false, 0, 0, [['scene-1', 0, 0, null]]],
  ]);
  assert.equal(ok(await parent.get(`/api/parent/children/${ben}/child-lessons/${L}/1/stories`)).stories[0].started, false);
  assert.deepEqual(reply(await parent.get(`/api/parent/children/no-such-child/child-lessons/${L}/1/stories`)), [404, 'not_found']);
});

test('F2-S10: a server without the marking rules lets a child hear a story and takes no answer; a Format 1 lesson has no stories', async () => {
  const { a, db } = await storyWorld({ marking: false });
  assert.equal(ok(await scene(a)).canAnswer, false);
  assert.equal(ok(await next(a, 'scene-1')).scene.id, 'scene-2');
  assert.deepEqual(reply(await answer(a, 'scene-2', RIGHT['scene-2'])), [409, 'answering_unavailable']);
  assert.deepEqual(tries(db), []);

  const old = await storyWorld({ format2: false });
  assert.deepEqual(ok(await old.a.get(STORIES)).stories, []);
  assert.deepEqual(reply(await scene(old.a)), [404, 'not_found']);
  assert.deepEqual(ok(await old.parent.get(`/api/parent/lesson-library/${L}/1/stories`)).stories, []);
});

test('F2-S11: a question of a kind the story player does not have is not sent', async () => {
  const { a } = await storyWorld({ changeStories: (stories) => { stories[0].scenes[1].action.questionId = 'w-ip3'; return stories; } });
  assert.deepEqual(reply(await next(a, 'scene-1')), [409, 'content_unavailable']);
  assert.deepEqual(reply(await scene(a)), [409, 'content_unavailable']);
  assert.equal(testStories()[0].scenes[1].action.questionId, 'story-gears-1');
});

test('F2-S12: the family\'s export holds each child\'s place and counts, and no answer; deleting a child, and the family, removes them', async () => {
  const world = await storyWorld({ onDisk: true });
  const { db, parent, a, b, ada, ben, family } = world;
  try {
    ok(await next(a, 'scene-1'));
    ok(await answer(a, 'scene-2', WRONG['scene-2']));
    ok(await answer(a, 'scene-2', RIGHT['scene-2']));
    ok(await answer(b, 'scene-1', RIGHT.crate, { story: 'crate' }));
    ok(await next(b, 'scene-1', 'crate'));

    const out = ok(await parent.get('/api/parent/export'));
    assert.deepEqual(out.storyProgress.map((p) => [p.childId, p.lessonId, p.version, p.storyId, p.kind, p.timesThrough, p.sceneIndex, p.done, p.timesFinished]), [
      [ada, LESSON, 1, 'gears', 'story', 1, 1, false, 0], [ben, LESSON, 1, 'crate', 'story', 1, 1, false, 0],
    ].sort((x, y) => (x[0] < y[0] ? -1 : 1)));
    assert.deepEqual(out.storySceneTries.map((t) => [t.childId, t.storyId, t.sceneId, t.kind, t.tries, t.misses, t.lastResult]).sort(), [
      [ada, 'gears', 'scene-2', 'story', 2, 1, 'right'], [ben, 'crate', 'scene-1', 'story', 1, 0, 'right'],
    ].sort());
    assert.equal(JSON.stringify([out.storyProgress, out.storySceneTries]).includes('"answer'), false);
    const other = await world.otherFamily();
    assert.deepEqual([ok(await other.parent.get('/api/parent/export')).storyProgress, ok(await other.parent.get('/api/parent/export')).storySceneTries], [[], []]);

    assert.throws(() => db.sqlite.prepare('DELETE FROM story_scene_tries').run(), /removed only when the family deletes/);
    assert.throws(() => db.sqlite.prepare('DELETE FROM story_progress').run(), /removed only when the family deletes/);
    assert.equal((await deleteChildWithKey(parent, family.passkey, ada)).status, 200);
    assert.deepEqual([tries(db).map((t) => t.child_id), places(db).map((p) => p.child_id)], [[ben], [ben]], 'the sister\'s story work is gone and the brother\'s is kept');
    assert.equal((await deleteFamilyWithKey(parent, family.passkey)).status, 200);
    assert.deepEqual([tries(db), places(db)], [[], []]);
  } finally { world.cleanup(); }
});

/** A press as the page sends it, kept so that the very same request can be delivered again later. */
async function pressOf(child, sceneId, value) {
  const body = { tryId: randomUUID(), sceneId, ...(await held(child)), answer: value };
  return { body, send: () => child.post(`${STORIES}/gears/answer`, body) };
}
const countsOf = async (parent, childId) => { const s = ok(await parent.get(`/api/parent/children/${childId}/child-lessons/${L}/1/stories`)).stories[0].scenes[0]; return [s.tries, s.misses]; };

test('F2-S13: a press that arrives again late, after another press, is one try: A, A, B, A is two tries, and the calm line waits for a real third miss', async () => {
  const { db, a, parent, ada } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const A = await pressOf(a, 'scene-2', WRONG['scene-2']);
  const seen = [ok(await A.send()), ok(await A.send())];
  const B = await pressOf(a, 'scene-2', WRONG['scene-2']);
  seen.push(ok(await B.send()), ok(await A.send()), ok(await B.send()));
  assert.deepEqual(seen.map((r) => [r.saved, r.stale ?? false, r.result, r.scene.help.level, r.scene.help.say]), [
    [true, false, 'not-yet', 1, 'hint'], [true, false, 'not-yet', 1, 'hint'], [true, false, 'not-yet', 2, 'hint'],
    [false, true, 'not-yet', 2, null],   // A, late: counted already, and told so
    [true, false, 'not-yet', 2, 'hint'], // B, the latest press, sent again: the same reply as before
  ]);
  assert.deepEqual(seen[1], seen[0]);
  assert.deepEqual(seen[4], seen[2]);
  assert.equal(seen.some((r) => 'calmLine' in r.scene.help || r.scene.help.canMove), false);
  assert.deepEqual(await countsOf(parent, ada), [2, 2]);
  // Late and together: still one try each.
  await Promise.all([A, B, A, B].map((press) => press.send()));
  assert.deepEqual(await countsOf(parent, ada), [2, 2]);
  // A third press of its own is the third miss, and that is when the calm line is said.
  const C = await pressOf(a, 'scene-2', WRONG['scene-2']);
  const third = ok(await C.send());
  assert.deepEqual([third.scene.help.level, third.scene.help.say, third.scene.help.calmLine.text], [3, 'calm', 'TEST CALM LINE: take all the time you need.']);
  for (const late of [ok(await A.send()), ok(await B.send())]) {
    assert.deepEqual([late.stale, late.result, late.scene.help.level, late.scene.help.say, 'calmLine' in late.scene.help], [true, 'not-yet', 3, null, false], 'a late press does not say the calm line again');
  }
  assert.deepEqual(await countsOf(parent, ada), [3, 3]);
  // What is kept names the latest press, and holds no answer and no list of presses.
  const kept = db.sqlite.prepare('SELECT * FROM story_scene_tries').get();
  assert.deepEqual(Object.keys(kept).sort(), ['child_id', 'family_id', 'first_at', 'kind', 'last_at', 'last_result', 'last_try_id', 'lesson_id', 'misses', 'press_token', 'round', 'round_misses', 'scene_id', 'sha256', 'solved', 'story_id', 'tries', 'version']);
  assert.deepEqual([kept.last_try_id, kept.press_token], [C.body.tryId, third.scene.action.press]);

  // Right holds the scene until the child goes on; a late wrong press after it changes nothing.
  const right = ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  assert.deepEqual([right.result, right.scene.id, right.scene.action.solved, right.scene.action.press], ['right', 'scene-2', true, null]);
  const after = ok(await B.send());
  assert.deepEqual([after.stale, after.result, after.scene.action.solved, await countsOf(parent, ada)], [true, 'right', true, [4, 3]]);
});

test('F2-S14: there is no limit on real tries, and a press from any time before is never counted again', async () => {
  const { db, a } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const presses = [];
  for (let n = 0; n < 70; n += 1) { presses.push(await pressOf(a, 'scene-2', WRONG['scene-2'])); assert.equal(ok(await presses[n].send()).saved, true); }
  const count = () => db.sqlite.prepare('SELECT tries, misses FROM story_scene_tries').get();
  assert.deepEqual({ ...count() }, { tries: 70, misses: 70 });
  // Chad's case: the oldest press, after 64 and more newer ones, and others from the middle.
  for (const n of [0, 1, 5, 6, 40, 68]) assert.deepEqual([ok(await presses[n].send()).stale, { ...count() }], [true, { tries: 70, misses: 70 }]);
  assert.equal(ok(await (await pressOf(a, 'scene-2', WRONG['scene-2'])).send()).saved, true);
  assert.deepEqual([ok(await presses[0].send()).stale, { ...count() }], [true, { tries: 71, misses: 71 }]);
});

test('F2-S16: an answer from an earlier time through the story changes nothing in a later one, whenever it arrives', async () => {
  const world = await storyWorld();
  const { a, b, parent, ada, ben } = world;
  // Both children hear the story once, the same way. The sister's right answer R is kept.
  ok(await next(a, 'scene-1'));
  ok(await next(b, 'scene-1'));
  const R = await pressOf(a, 'scene-2', RIGHT['scene-2']);
  assert.equal(ok(await R.send()).result, 'right');
  const oldNext = { sceneId: 'scene-2', play: 1 };
  ok(await answer(b, 'scene-2', RIGHT['scene-2']));
  for (const child of [a, b]) { await finishGears(child); ok(await again(child)); ok(await next(child, 'scene-1')); }
  assert.deepEqual([ok(await scene(a)).play, R.body.play], [2, 1]);

  // R arrives before any fresh press: not right, not solved, not counted, and the scene does not let go.
  const early = ok(await R.send());
  assert.deepEqual([early.saved, early.stale, early.result, early.play, early.scene.id, early.scene.action.solved, early.scene.help], [false, true, 'not-yet', 2, 'scene-2', false, null]);
  assert.deepEqual(reply(await next(a, 'scene-2')), [409, 'not_yet']);
  assert.deepEqual(await countsOf(parent, ada), await countsOf(parent, ben));
  // One fresh miss each, then R again for the sister only.
  ok(await answer(a, 'scene-2', WRONG['scene-2']));
  ok(await answer(b, 'scene-2', WRONG['scene-2']));
  const lateR = ok(await R.send());
  assert.deepEqual([lateR.saved, lateR.stale, lateR.result, lateR.scene.action.solved, lateR.scene.help.level, lateR.scene.help.say], [false, true, 'not-yet', false, 1, null]);
  // R with the present time through written over it is still not the present press.
  assert.equal(ok(await a.post(`${STORIES}/gears/answer`, { ...R.body, play: 2 })).stale, true);
  // The sister is where her brother is: same counts, same scene, and Next refuses both.
  assert.deepEqual(await countsOf(parent, ada), [2, 1]);
  assert.deepEqual(await countsOf(parent, ada), await countsOf(parent, ben));
  const strip = (r) => JSON.stringify(r, (name, value) => (name === 'press' ? undefined : value));
  assert.equal(strip(ok(await scene(a))), strip(ok(await scene(b))));
  assert.deepEqual([reply(await next(a, 'scene-2')), reply(await next(b, 'scene-2'))], [[409, 'not_yet'], [409, 'not_yet']]);

  // "Next" and "again" from the earlier time through change nothing either.
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  const stale = ok(await a.post(`${STORIES}/gears/next`, oldNext));
  assert.deepEqual([stale.stale, stale.saved, stale.scene.id, ok(await scene(a)).scene.id], [true, false, 'scene-2', 'scene-2']);
  await finishGears(a);
  const oldAgain = ok(await again(a, 'gears', 1));
  assert.deepEqual([oldAgain.stale, oldAgain.saved, oldAgain.done, oldAgain.play, 'result' in oldAgain], [true, false, true, 2, false], 'an old "again" does not start a third time, and says so');
  const [started, twice] = [ok(await again(a, 'gears', 2)), ok(await again(a, 'gears', 2))];
  assert.deepEqual([started.play, started.stale ?? false, started.scene.id, twice.play, twice.stale, twice.saved, twice.scene.id], [3, false, 'scene-1', 3, true, false, 'scene-1'], 'the same "again" twice starts one');
  // Chad's case: on a question with a miss showing, an "again" from before is silent and says how things are.
  ok(await next(a, 'scene-1'));
  const missed = ok(await answer(a, 'scene-2', WRONG['scene-2']));
  for (const play of [1, 2]) {
    const old = ok(await again(a, 'gears', play));
    assert.deepEqual([old.stale, old.saved, old.result, old.play, old.scene.id, old.scene.action.solved, old.scene.action.press, old.scene.help.level, old.scene.help.say], [true, false, 'not-yet', 3, 'scene-2', false, missed.scene.action.press, 1, null]);
  }
  assert.deepEqual(await countsOf(parent, ada), [4, 2]);
  // "Again" for the present time through, which is not finished: nothing to do, and nothing out of date.
  const notDone = ok(await again(a, 'gears', 3));
  assert.deepEqual([notDone.stale ?? false, notDone.play, notDone.scene.id], [false, 3, 'scene-2']);
  // What the page must send is checked.
  for (const body of [{ sceneId: 'scene-1' }, { sceneId: 'scene-1', play: 0 }, { sceneId: 'scene-1', play: '3' }]) assert.deepEqual(reply(await a.post(`${STORIES}/gears/next`, body)), [400, 'invalid_request']);
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/again`, {})), [400, 'invalid_request']);
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, { ...R.body, press: 'not-a-press' })), [400, 'invalid_request']);
});

test('F2-S18: an answer must say which press it follows; leaving that out is refused and nothing is written', async () => {
  const { db, a } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const body = (extra) => ({ tryId: randomUUID(), sceneId: 'scene-2', play: 1, answer: WRONG['scene-2'], ...extra });
  // Before any press, and after one: left out is refused both times.
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, body({}))), [400, 'invalid_request']);
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, body({ press: undefined }))), [400, 'invalid_request']);
  assert.deepEqual(tries(db), []);
  const first = ok(await a.post(`${STORIES}/gears/answer`, body({ press: null })));
  assert.deepEqual([first.saved, tries(db).map((t) => [t.tries, t.misses])], [true, [[1, 1]]], 'null, said outright, is "no press yet"');
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, body({}))), [400, 'invalid_request']);
  assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, { ...body({ press: first.scene.action.press }), play: undefined })), [400, 'invalid_request']);
  for (const press of ['', 0, false, [], {}]) assert.deepEqual(reply(await a.post(`${STORIES}/gears/answer`, body({ press }))), [400, 'invalid_request']);
  assert.equal(ok(await a.post(`${STORIES}/gears/answer`, body({ press: null }))).stale, true, 'null once there has been a press is out of date');
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses]), [[1, 1]]);
  assert.equal(ok(await a.post(`${STORIES}/gears/answer`, body({ press: first.scene.action.press }))).saved, true);
  assert.deepEqual(tries(db).map((t) => [t.tries, t.misses]), [[2, 2]]);
});

test('F2-S17: a press whose reply was lost is sent again and gets its reply; a page that comes back fresh goes on from there', async () => {
  const { a, parent, ada } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const X = await pressOf(a, 'scene-2', WRONG['scene-2']);
  const first = ok(await X.send());           // counted; say the page never saw this reply
  const retry = ok(await X.send());
  assert.deepEqual(retry, first, 'the retry gets the whole reply, with the line to say: the page says a line once for each press');
  assert.equal(retry.scene.help.say, 'hint');
  // A press made without knowing of X (the page still holds the scene as it was) is told how things are, and not marked.
  const blind = ok(await a.post(`${STORIES}/gears/answer`, { ...X.body, tryId: randomUUID(), answer: RIGHT['scene-2'] }));
  assert.deepEqual([blind.saved, blind.stale, blind.result, blind.scene.action.solved, blind.scene.action.press], [false, true, 'not-yet', false, first.scene.action.press]);
  // With what that reply holds, the child's next press is counted.
  const now = ok(await a.post(`${STORIES}/gears/answer`, { tryId: randomUUID(), sceneId: 'scene-2', play: blind.play, press: blind.scene.action.press, answer: RIGHT['scene-2'] }));
  assert.deepEqual([now.saved, now.result, await countsOf(parent, ada)], [true, 'right', [2, 1]]);
});

test('F2-S15: the help a lesson writes for a miss reaches the child at its level, in the reply and on coming back, and the parent reads all of it', async () => {
  const { a, parent } = await storyWorld();
  ok(await next(a, 'scene-1'));
  const cue = { after: 'TEST PICTURE AFTER A MISS: the gears slide into trays of ten.', stays: 'TEST PICTURE THAT STAYS: trays in a row.', labels: ['TEST LABEL tens', 'TEST LABEL ones'], move: 'TEST PIECES: single gears into a tray' };
  const shown = (h) => [h.level, h.art.description, h.picture, h.labels, h.canMove, h.movable ?? null, h.hint];
  const hint = { speaker: 'guide', text: 'TEST HINT 2: put the tens together first.', clipUrl: null };
  const want = [
    [1, 'TEST MISS ART: the guide beside the gears.', cue.after, null, false, null, hint],
    [2, 'TEST MISS ART: the guide beside the gears.', cue.stays, cue.labels, false, null, hint],
    [3, 'TEST MISS ART: the guide beside the gears.', cue.stays, cue.labels, true, cue.move, hint],
    [3, 'TEST MISS ART: the guide beside the gears.', cue.stays, cue.labels, true, cue.move, hint],
  ];
  for (const level of want) {
    assert.deepEqual(shown(ok(await answer(a, 'scene-2', WRONG['scene-2'])).scene.help), level);
    const back = ok(await scene(a)).scene.help;
    assert.deepEqual([shown(back), back.say, 'calmLine' in back], [level, null, false], 'coming back shows the same help and says nothing');
  }
  // A scene whose lesson writes no staying picture, labels or pieces: the first cue stays, labels are kept as they are.
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  const three = ok(await next(a, 'scene-2'));
  assert.deepEqual(three.scene.action.question.optionPictures, ['test-bin-a', 'test-bin-b']);
  assert.deepEqual(three.scene.action.question.data.options.map((o) => o.id), ['o1', 'o2'], 'the pictures are in the order of the options');
  let h;
  for (let miss = 1; miss <= 3; miss += 1) {
    h = ok(await answer(a, 'scene-3', WRONG['scene-3'])).scene.help;
    assert.deepEqual([h.level, h.picture, h.labels, h.canMove, 'movable' in h], [miss, 'TEST PICTURE AFTER A MISS: the bins line up.', null, miss === 3, false]);
  }
  assert.deepEqual(ok(await scene(a)).scene.action.question.optionPictures, ['test-bin-a', 'test-bin-b']);

  const [gears] = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`)).stories;
  const { narration, art, ...cues } = gears.scenes[1].miss;
  // A lesson that writes no pieces to move: the parent reads how the picture is shown, and nothing more is added.
  assert.deepEqual(cues, { pictureAfterMiss: cue.after, pictureThatStays: cue.stays, labels: cue.labels, childCanMove: cue.move, stageMode: 'preserve-givens' });
  assert.deepEqual([narration.text, art.description], [hint.text, 'TEST MISS ART: the guide beside the gears.']);
  const { narration: n3, art: a3, ...cues3 } = gears.scenes[2].miss;
  assert.deepEqual(cues3, { pictureAfterMiss: 'TEST PICTURE AFTER A MISS: the bins line up.', pictureThatStays: null, labels: null, childCanMove: null, stageMode: 'preserve-givens' });
  assert.deepEqual(gears.scenes[2].action.question.optionPictures, ['test-bin-a', 'test-bin-b']);
  void n3; void a3;
});

/**
 * Hold the first database write whose statement matches, until `release` is called: a slow write in
 * one tab, while another tab's request gets in first. `changes` lists what each such write changed.
 */
function holdFirstWrite(db, matches) {
  const prepare = db.prepare;
  const changes = [];
  let reached; let release; let first = true;
  const paused = new Promise((resolve) => { reached = resolve; });
  const hold = new Promise((resolve) => { release = resolve; });
  db.prepare = function held(sql) {
    const stmt = prepare.call(this, sql);
    if (!matches.test(sql)) return stmt;
    const bind = stmt.bind.bind(stmt);
    stmt.bind = (...args) => {
      const bound = bind(...args);
      const run = bound.run.bind(bound);
      bound.run = async () => {
        if (first) { first = false; reached(); await hold; }
        const out = await run();
        changes.push(out.meta.changes);
        return out;
      };
      return bound;
    };
    return stmt;
  };
  // If no such write is ever made the test fails; it does not wait for ever.
  const inTime = Promise.race([paused, new Promise((_, reject) => { setTimeout(() => reject(new Error('the write to hold was never made')), 5000).unref(); })]);
  return { paused: inTime, release, changes, restore: () => { db.prepare = prepare; } };
}
const flags = (r) => [r.stale ?? false, r.saved ?? null, r.result ?? null, r.scene.help?.say ?? null];

test('F2-S19: of two "again" presses that overlap, one starts the story again and the other is told it is out of date, as if it had come after', async () => {
  for (const goOn of [false, true]) {
    const { db, a } = await storyWorld();
    await finishGears(a);
    const gate = holdFirstWrite(db, /UPDATE story_progress SET round = round \+ 1/);
    try {
      const slow = again(a, 'gears', 1);
      await gate.paused;
      const fast = ok(await again(a, 'gears', 1));
      assert.deepEqual([fast.play, fast.scene.id, fast.stale ?? false], [2, 'scene-1', false]);
      if (goOn) { ok(await next(a, 'scene-1')); ok(await answer(a, 'scene-2', WRONG['scene-2'])); }
      const before = [ok(await scene(a)), places(db), tries(db)];
      gate.release();
      const lost = ok(await slow);
      assert.deepEqual(gate.changes, [1, 0]);
      assert.deepEqual([ok(await scene(a)), places(db), tries(db)], before, 'the losing press changed nothing');
      assert.deepEqual([lost.play, lost.scene.id], [2, goOn ? 'scene-2' : 'scene-1']);
      assert.deepEqual(flags(lost), goOn ? [true, false, 'not-yet', null] : [true, false, null, null]);
      assert.deepEqual(flags(lost), flags(ok(await again(a, 'gears', 1))), 'the same as that press arriving later');
    } finally { gate.release(); gate.restore(); }
  }
});

test('F2-S20: of two of the same "next" that overlap, the child moves once, and neither reply is out of date', async () => {
  const { db, a } = await storyWorld();
  const gate = holdFirstWrite(db, /INSERT INTO story_progress/);
  try {
    const slow = next(a, 'scene-1', 'gears', 1);
    await gate.paused;
    assert.equal(ok(await next(a, 'scene-1', 'gears', 1)).scene.id, 'scene-2');
    gate.release();
    const same = ok(await slow);
    assert.deepEqual([gate.changes, same.play, same.scene.id, same.stale ?? false, 'saved' in same], [[1, 0], 1, 'scene-2', false, false]);
    assert.deepEqual(places(db).map((p) => [p.round, p.scene_index]), [[1, 1]]);
  } finally { gate.release(); gate.restore(); }
});

// Where a page finds a picture's file, from what a reply sends and nothing else (the picture spec, section 5.3).
const KIT_FILES = { backdrop: 'backdrop.webp', cardBanner: 'card-banner.webp', guideIdle: 'guide-idle.png', guideEncourage: 'guide-encourage.png', guideCelebrate: 'guide-celebrate.png', badge: 'badge.svg', counterToken: 'counter-token.svg' };
const kitFile = (theme, role) => `themes/${theme.themeId}/v${theme.version}/${KIT_FILES[role]}`;
const choiceFile = (question, picture) => (picture.from === 'pack'
  ? `choice-icons/${question.choicePictures.packId}/v${question.choicePictures.version}/${picture.key}.svg`
  : null);
/** Each choice as a page shows it: its label, its picture's key and that picture's file, found by the choice's id. */
const shownChoices = (question, order = question.data.options) => order.map((option) => {
  const picture = question.pictures.find((p) => p.optionId === option.id);
  return [option.label, picture.key, choiceFile(question, picture)];
});

test('F2-S21: every reply names the lesson\'s kit, and a pictured question pairs each picture with its choice and names the pack, on a start, on coming back and after a miss', async () => {
  const { a, parent } = await storyWorld();
  const theme = { themeId: 'test-theme', version: 1 };
  const pack = { packId: '2-math', version: 3 };
  const want = [['TEST BIN A', 'test-bin-a', 'choice-icons/2-math/v3/test-bin-a.svg'], ['TEST BIN B', 'test-bin-b', 'choice-icons/2-math/v3/test-bin-b.svg']];

  const list = ok(await a.get(STORIES));
  const first = ok(await scene(a));
  assert.deepEqual([list.theme, first.theme], [theme, theme]);
  assert.equal(kitFile(first.theme, first.scene.art.backdrop), 'themes/test-theme/v1/backdrop.webp');
  assert.deepEqual(first.scene.art.layers.map((role) => kitFile(first.theme, role)), ['themes/test-theme/v1/guide-idle.png']);

  ok(await next(a, 'scene-1'));
  ok(await answer(a, 'scene-2', RIGHT['scene-2']));
  const third = ok(await next(a, 'scene-2'));
  const sent = [list, first, third];
  for (const [name, res] of [['a start', third], ['coming back', ok(await scene(a))]]) {
    const q = res.scene.action.question;
    assert.deepEqual([res.theme, q.choicePictures, q.optionPictures], [theme, pack, ['test-bin-a', 'test-bin-b']], name);
    assert.deepEqual(q.pictures, [{ optionId: 'o1', from: 'pack', key: 'test-bin-a' }, { optionId: 'o2', from: 'pack', key: 'test-bin-b' }], name);
    assert.deepEqual(shownChoices(q), want, name);
    assert.deepEqual(shownChoices(q, [...q.data.options].reverse()), [...want].reverse(), `${name}: shown the other way round, each picture stays with its choice`);
  }

  const missed = ok(await answer(a, 'scene-3', WRONG['scene-3']));
  sent.push(missed);
  for (const [name, res] of [['after a miss', missed], ['coming back after a miss', ok(await scene(a))]]) {
    assert.deepEqual([res.theme, res.scene.help.level], [theme, 1], name);
    assert.deepEqual(res.scene.help.art.layers.map((role) => kitFile(res.theme, role)), ['themes/test-theme/v1/guide-encourage.png'], name);
    assert.deepEqual(shownChoices(res.scene.action.question), want, name);
  }
  // A pin's hash is the lesson's own business, and no reply to a child carries an answer.
  const all = JSON.stringify(sent);
  for (const hidden of ['manifestSha256', 'a'.repeat(64), 'b'.repeat(64), '"answer']) assert.equal(all.includes(hidden), false, hidden);

  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  assert.deepEqual([preview.theme, preview.choicePictures], [theme, pack]);
  const three = preview.stories[0].scenes[2];
  assert.deepEqual(shownChoices(three.action.question), want);
  assert.deepEqual(three.action.answers, [{ text: 'TEST BIN B' }]);
  assert.deepEqual(three.miss.art.layers.map((role) => kitFile(preview.theme, role)), ['themes/test-theme/v1/guide-encourage.png']);
  assert.equal(JSON.stringify(preview).includes('manifestSha256'), false);
});

test('F2-S22: a lesson with no picture pack sends its choice pictures as kit roles; a lesson with no pins sends none; a list of the wrong length is not paired', async () => {
  const kitKeys = (lesson) => ({ ...lesson, questions: lesson.questions.map((q) => (q.id === 'story-gears-2' ? { ...q, optionPictures: ['guideIdle', 'counterToken'] } : q)) });
  const toThird = async (a) => { ok(await next(a, 'scene-1')); ok(await answer(a, 'scene-2', RIGHT['scene-2'])); return ok(await next(a, 'scene-2')); };

  const kit = await storyWorld({ changeLesson: (lesson) => { const out = kitKeys(lesson); delete out.choicePictures; return out; } });
  const third = await toThird(kit.a);
  const q = third.scene.action.question;
  assert.deepEqual(q.pictures, [{ optionId: 'o1', from: 'theme', key: 'guideIdle' }, { optionId: 'o2', from: 'theme', key: 'counterToken' }]);
  assert.equal('choicePictures' in q, false);
  assert.deepEqual(q.pictures.map((p) => kitFile(third.theme, p.key)), ['themes/test-theme/v1/guide-idle.png', 'themes/test-theme/v1/counter-token.svg']);
  const preview = ok(await kit.parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  assert.deepEqual([preview.theme, preview.choicePictures], [{ themeId: 'test-theme', version: 1 }, null]);

  const bare = await storyWorld({ changeLesson: (lesson) => { const out = { ...lesson }; delete out.theme; delete out.choicePictures; return out; } });
  assert.deepEqual([ok(await bare.a.get(STORIES)).theme, ok(await scene(bare.a)).theme], [null, null]);

  const short = await storyWorld({ changeLesson: (lesson) => ({ ...lesson, questions: lesson.questions.map((x) => (x.id === 'story-gears-2' ? { ...x, optionPictures: ['test-bin-a'] } : x)) }) });
  const odd = (await toThird(short.a)).scene.action.question;
  assert.deepEqual([odd.optionPictures, 'pictures' in odd, 'choicePictures' in odd], [['test-bin-a'], false, false]);
});
