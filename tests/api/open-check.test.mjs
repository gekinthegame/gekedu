// Phase 2b slice 0 over real HTTP: the mastery check can be started at any time, a pass makes the
// lesson optional, two tries a day, and unfinished work can be set aside and returned to
// (docs/PHASE_2B.md checks O1–O9, O13, O14, O16, and the HTTP part of O17).
//
// Each test starts its own server with a fresh synthetic family, so no test depends on another.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { httpFamily, stopLesson, PACK, P, DAY, LESSON_STEPS, right, wrong } from '../helpers/lesson-family.mjs';

async function withFamily(run) {
  const family = await httpFamily();
  try { await run(family); } finally { await family.stop(); }
}
const stepStates = (lesson) => Object.fromEntries(lesson.lesson.steps.map((step) => [step.stage, step.state]));

// ---- O1 ------------------------------------------------------------------------------------------
test('O1: the check can be started with nothing done, and partway through the lesson', () => withFamily(async (f) => {
  const fresh = await f.lesson();
  assert.deepEqual([fresh.action, fresh.stage], ['start', 'learn'], 'the lesson is suggested first');
  assert.deepEqual([fresh.check.kind, fresh.check.action, fresh.check.triesLeft], ['mastery', 'start', 2], 'and the check is on offer');
  const first = await f.start('mastery');
  assert.equal(first.status, 200, JSON.stringify(first.json));
  assert.deepEqual([first.json.session.stage, first.json.session.assessment, first.json.items.length], ['mastery', true, 10]);
}));

test('O1: after only Learn, the check can be started and guided practice is still the next step', () => withFamily(async (f) => {
  await f.play('learn');
  const state = await f.lesson();
  assert.deepEqual([state.action, state.stage, state.check.action], ['start', 'guided', 'start']);
  assert.equal((await f.start('practice')).status, 409, "the lesson's own steps still go in order");
  assert.equal((await f.start('mastery')).status, 200);
}));

// ---- O2, O3 --------------------------------------------------------------------------------------
test('O2, O3: passing without the lesson counts one day, frees the lesson, and two days give mastery', () => withFamily(async (f) => {
  const one = await f.play('mastery');
  assert.deepEqual([one.done.passed, one.done.counted], [true, true]);
  let state = await f.lesson();
  assert.deepEqual([state.passDays, state.mastered, state.lesson.optional], [1, false, true]);
  assert.deepEqual([state.action, state.reason, state.check.action], ['wait', 'next-check-another-day', 'wait']);
  assert.deepEqual(stepStates(state), { learn: 'not-done', guided: 'not-done', practice: 'not-done' }, 'no step is recorded as done');
  assert.deepEqual(state.lesson.steps.map((step) => step.startable), [true, true, true], 'every step is still available');
  assert.equal((await f.start('mastery')).status, 409, 'no second check on the day of a pass');
  // Optional steps can be done in any order now, and doing one changes nothing about mastery.
  await f.play('practice');
  state = await f.lesson();
  assert.deepEqual([state.passDays, state.mastered, stepStates(state).practice], [1, false, 'done']);

  await f.goToDay(1);
  assert.deepEqual([(await f.lesson()).action, (await f.lesson()).stage], ['start', 'mastery']);
  const two = await f.play('mastery');
  assert.deepEqual([two.done.passed, two.done.counted], [true, true]);
  const after = (await f.overview()).lessons[0];
  assert.deepEqual([after.passDays, after.mastered], [2, true]);
  assert.equal(after.review.step, 0, 'the review schedule has started');
  assert.deepEqual(stepStates(after), { learn: 'not-done', guided: 'not-done', practice: 'done' });
  const sessions = (await f.overview()).sessions;
  assert.deepEqual(sessions.map((s) => s.stage).sort(), ['mastery', 'mastery', 'practice'], 'no lesson-step sessions were invented');
  const log = (await f.overview()).activityLog.map((e) => e.summary);
  assert.equal(log.filter((line) => /^(Learn|Guided practice)/.test(line)).length, 0, 'the log claims no step that was not done');
  assert.match(log.find((line) => /^Mastery check/.test(line)), /taken before the lesson was finished/);
}));

// ---- O4 ------------------------------------------------------------------------------------------
test('O4: two new checks a day, per standard, across computers, and for requests that arrive together', () => withFamily(async (f) => {
  const first = await f.play('mastery', { wrongCount: 10 });
  assert.equal(first.done.passed, false);
  let state = await f.lesson();
  assert.deepEqual([state.check.action, state.check.triesToday, state.check.triesLeft], ['start', 1, 1]);
  assert.deepEqual([state.action, state.stage], ['start', 'learn'], 'the lesson is offered next');

  // The second try is started from another approved computer.
  const other = await f.secondComputer();
  const second = await f.start('mastery', {}, other);
  assert.equal(second.status, 200);
  await f.answerAll(second.json.session.id, { wrongCount: 10 });
  state = await f.lesson();
  assert.deepEqual([state.check.action, state.check.reason, state.check.triesLeft], ['wait', 'tries-used-today', 0]);
  for (const who of [f.student, other]) assert.equal((await f.start('mastery', {}, who)).status, 409, 'a third check the same day is refused');
  assert.equal((await f.overview()).sessions.filter((s) => s.stage === 'mastery').length, 2);
  assert.equal((await f.start('learn')).status, 200, 'the lesson stays available');

  await f.goToDay(1);
  assert.equal((await f.lesson()).check.triesLeft, 2, 'the check opens again the next school day');
}));

test('O4: many start requests at once create one check, and it uses one try', () => withFamily(async (f) => {
  const results = await Promise.all(Array.from({ length: 8 }, () => f.start('mastery')));
  assert.ok(results.every((r) => r.status === 200), JSON.stringify(results.map((r) => r.json?.error)));
  assert.equal(new Set(results.map((r) => r.json.session.id)).size, 1, 'they all describe the same check');
  assert.equal((await f.overview()).sessions.filter((s) => s.stage === 'mastery').length, 1);
  assert.equal((await f.lesson()).check.triesToday, 1);
}));

test('O4: the daily limit holds when checks are finished and restarted as fast as possible', () => withFamily(async (f) => {
  for (let i = 0; i < 2; i += 1) await f.play('mastery', { wrongCount: 10 });
  const flood = await Promise.all(Array.from({ length: 6 }, () => f.start('mastery')));
  assert.ok(flood.every((r) => r.status === 409), JSON.stringify(flood.map((r) => r.status)));
  assert.equal((await f.overview()).sessions.filter((s) => s.stage === 'mastery').length, 2);
}));

// ---- O5 ------------------------------------------------------------------------------------------
test('O5: an unfinished check is resumed with the same questions, never replaced, and uses no try', () => withFamily(async (f) => {
  const started = await f.start('mastery');
  const sid = started.json.session.id;
  const prompts = started.json.items.map((i) => i.prompt);
  await f.answerAll(sid, { finish: false, only: 3 });

  for (const who of [f.student, await f.secondComputer()]) {
    const again = await f.start('mastery', {}, who);
    assert.equal(again.status, 200);
    assert.deepEqual([again.json.session.id, again.json.resumed, again.json.attempts.length], [sid, true, 3]);
    assert.deepEqual(again.json.items.map((i) => i.prompt), prompts, 'identical questions, not fresh ones');
  }
  assert.equal((await f.lesson()).check.triesToday, 1);

  await f.goToDay(1);
  const state = await f.lesson();
  assert.deepEqual([state.check.action, state.check.sessionId, state.check.triesToday], ['resume', sid, 0], 'returning the next day uses none of that day\'s tries');
  const next = await f.start('mastery');
  assert.deepEqual([next.json.session.id, next.json.attempts.length], [sid, 3]);
  assert.equal((await f.overview()).sessions.filter((s) => s.stage === 'mastery').length, 1);
}));

test('O5: "Try the check" while an unfinished check is set aside returns to that check; it never makes a second one', () => withFamily(async (f) => {
  const check = await f.start('mastery');
  const sid = check.json.session.id;
  await f.answerAll(sid, { finish: false, only: 4 });
  const learn = await f.start('learn', { switchId: randomUUID(), setAside: sid });
  assert.equal(learn.status, 200);
  assert.deepEqual([(await f.lesson()).check.action, (await f.lesson()).check.setAside], ['resume', true]);

  // A plain request for the check (a fresh session id, as "Try the check" would send).
  const again = await f.start('mastery', { switchId: randomUUID(), setAside: learn.json.session.id });
  assert.equal(again.status, 200, JSON.stringify(again.json));
  assert.deepEqual([again.json.session.id, again.json.session.state, again.json.attempts.length], [sid, 'open', 4]);
  assert.equal((await f.overview()).sessions.filter((s) => s.stage === 'mastery').length, 1);
  assert.equal((await f.lesson()).check.triesToday, 1);
}));

// ---- O6 ------------------------------------------------------------------------------------------
test('O6: a check begun before midnight and finished after uses the first day\'s try and counts for the second day', () => withFamily(async (f) => {
  const day0 = (await f.lesson()).today;
  const started = await f.start('mastery');
  const sid = started.json.session.id;
  await f.goToDay(1);
  const day1 = (await f.lesson()).today;
  assert.notEqual(day0, day1);
  const { done } = await f.answerAll(sid);
  assert.deepEqual([done.passed, done.counted, done.schoolDay], [true, true, day1]);
  const session = (await f.overview()).sessions.find((s) => s.id === sid);
  assert.deepEqual([session.startedDay, session.schoolDay], [day0, day1]);
  const lesson = (await f.overview()).lessons[0];
  assert.deepEqual(lesson.passDayList.map((d) => d.day), [day1]);
  // The try belonged to day 0, so day 1 still has both of its own (though a pass today closes the check).
  assert.equal(lesson.check.triesToday, 0);
}));

// ---- O7 ------------------------------------------------------------------------------------------
test('O7: a later check that is not passed removes no pass day and keeps the lesson optional', () => withFamily(async (f) => {
  await f.play('mastery');
  await f.goToDay(1);
  const failed = await f.play('mastery', { wrongCount: 10 });
  assert.equal(failed.done.passed, false);
  const state = (await f.overview()).lessons[0];
  assert.deepEqual([state.passDays, state.mastered, state.lesson.optional], [1, false, true]);
  assert.equal(state.passDayList.length, 1);
  assert.deepEqual(state.lesson.steps.map((step) => step.startable), [true, true, true]);
  assert.deepEqual([state.check.action, state.check.triesLeft], ['start', 1], 'one of today\'s tries is left');
}));

// ---- O8 ------------------------------------------------------------------------------------------
test('O8: after mastery the lesson can still be done, and doing it changes neither mastery nor the review schedule', () => withFamily(async (f) => {
  await f.play('mastery');
  await f.goToDay(1);
  await f.play('mastery');
  const before = (await f.overview()).lessons[0];
  assert.equal(before.mastered, true);
  for (const stage of LESSON_STEPS) await f.play(stage);
  const after = (await f.overview()).lessons[0];
  assert.deepEqual([after.mastered, after.masteredDay, after.passDays, after.review], [true, before.masteredDay, 2, before.review]);
  assert.deepEqual(stepStates(after), { learn: 'done', guided: 'done', practice: 'done' });
  assert.deepEqual([after.action, after.reason], ['wait', 'review-not-due']);
  assert.equal((await f.start('mastery')).status, 409, 'a mastered standard has no more checks');
}));

// ---- O9 ------------------------------------------------------------------------------------------
const SWITCH_WRITES = ['INSERT INTO learning_session', 'SET set_aside = 1', 'SET set_aside = 0', 'INSERT INTO session_switch'];

test('O9: a failed switch to a NEW check changes nothing and uses no try; the retry works once', () => withFamily(async (f) => {
  const learn = await f.start('learn');
  const open = learn.json.session.id;
  await f.answerAll(open, { finish: false, only: 2 });
  for (const failSql of SWITCH_WRITES) {
    f.failNext(failSql);
    const dest = randomUUID();
    const failed = await f.start('mastery', { sessionId: dest, switchId: randomUUID(), setAside: open });
    assert.equal(failed.status, 500, failSql);
    const state = await f.lesson();
    assert.deepEqual([state.action, state.sessionId, state.open.sessionId, state.setAside.length], ['resume', open, open, 0], `after failing ${failSql}`);
    assert.equal(state.check.triesToday, 0, `no try used after failing ${failSql}`);
    assert.equal((await f.student.get(`/api/student/sessions/${dest}`)).status, 404, `no destination exists after failing ${failSql}`);
    assert.equal((await f.overview()).sessions.length, 1);
  }
  // The open work is still usable, and the same switch then succeeds exactly once.
  const { items } = await f.detail(open);
  assert.equal((await f.send(open, items[2].itemId, right(items[2]))).status, 200);
  const body = { sessionId: randomUUID(), switchId: randomUUID(), setAside: open };
  const ok = await f.start('mastery', body);
  assert.equal(ok.status, 200);
  assert.deepEqual((await f.start('mastery', body)).json.session.id, ok.json.session.id);
  const state = await f.lesson();
  assert.deepEqual([state.open.stage, state.setAside.map((s) => s.sessionId), state.check.triesToday], ['mastery', [open], 1]);
  assert.equal((await f.overview()).sessions.length, 2);
}));

test('O9: a failed return to set-aside work leaves both sessions exactly as they were', () => withFamily(async (f) => {
  const learn = await f.start('learn');
  const aside = learn.json.session.id;
  await f.answerAll(aside, { finish: false, only: 2 });
  const check = await f.start('mastery', { switchId: randomUUID(), setAside: aside });
  const open = check.json.session.id;
  await f.answerAll(open, { finish: false, only: 4 });

  for (const failSql of SWITCH_WRITES.slice(1)) {
    f.failNext(failSql);
    const failed = await f.start('learn', { sessionId: aside, switchId: randomUUID(), setAside: open });
    assert.equal(failed.status, 500, failSql);
    const state = await f.lesson();
    assert.deepEqual([state.open.sessionId, state.setAside.map((s) => s.sessionId)], [open, [aside]], `after failing ${failSql}`);
    // The set-aside destination still exists, in its original state, with all its work.
    const still = await f.detail(aside);
    assert.deepEqual([still.session.state, still.attempts.length], ['set-aside', 2], `after failing ${failSql}`);
    assert.equal((await f.detail(open)).attempts.length, 4);
  }
  const back = await f.start('learn', { sessionId: aside, switchId: randomUUID(), setAside: open });
  assert.equal(back.status, 200);
  assert.deepEqual([back.json.session.id, back.json.session.state, back.json.attempts.length], [aside, 'open', 2]);
  assert.equal((await f.detail(open)).session.state, 'set-aside');
}));

test('O9: a screen that does not know what is open cannot set it aside', () => withFamily(async (f) => {
  const learn = await f.start('learn');
  const open = learn.json.session.id;
  await f.answerAll(open, { finish: false, only: 2 });
  // An out-of-date list (drawn before Learn was started) asks for the check: without naming the
  // open work, then naming the wrong session.
  for (const extra of [{}, { switchId: randomUUID() }, { switchId: randomUUID(), setAside: randomUUID() }]) {
    const res = await f.start('mastery', extra);
    assert.deepEqual([res.status, res.json.error, res.json.next.open.sessionId], [409, 'session_changed', open], JSON.stringify(extra));
  }
  const state = await f.lesson();
  assert.deepEqual([state.open.sessionId, state.setAside.length, state.check.triesToday], [open, 0, 0]);
  assert.equal((await f.overview()).sessions.length, 1, 'no check was created and no try was used');
  // Asking for the step that IS open simply continues it.
  const same = await f.start('learn');
  assert.deepEqual([same.status, same.json.session.id, same.json.attempts.length], [200, open, 2]);
}));

// ---- O13 -----------------------------------------------------------------------------------------
test('O13: returning to set-aside work gives the same session, questions, answers, and version, even after the lesson is stopped for the child', () => withFamily(async (f) => {
  const practiceReady = async () => { await f.play('learn'); await f.play('guided'); };
  await practiceReady();
  const started = await f.start('practice');
  const sid = started.json.session.id;
  const prompts = started.json.items.map((i) => i.prompt);
  await f.answerAll(sid, { finish: false, only: 3 });
  const check = await f.start('mastery', { switchId: randomUUID(), setAside: sid });
  assert.equal(check.status, 200);
  assert.equal((await f.detail(sid)).session.state, 'set-aside');
  await f.answerAll(check.json.session.id, { wrongCount: 10 });

  assert.equal((await stopLesson(f.parent, f.student.childId)).json.sessionsStillOpen, 1);
  const state = await f.lesson();
  assert.deepEqual([state.action, state.stage, state.sessionId], ['resume', 'practice', sid], 'started work can still be finished');
  assert.equal((await f.start('mastery')).status, 409, 'nothing new starts on a stopped lesson');
  const back = await f.start('practice', { sessionId: sid, switchId: randomUUID() });
  assert.equal(back.status, 200);
  assert.deepEqual([back.json.session.id, back.json.session.packVersion, back.json.session.state, back.json.attempts.length], [sid, 1, 'open', 3]);
  assert.deepEqual(back.json.items.map((i) => i.prompt), prompts);
  const { done } = await f.answerAll(sid, { finish: false }).then(() => f.complete(sid)).then((r) => ({ done: r }));
  assert.equal(done.status, 200);
  assert.equal((await f.detail(sid)).attempts.length, 3 + 8, 'the three earlier answers were kept, not replaced');
}));

// ---- O14 -----------------------------------------------------------------------------------------
test('O14: set-aside work has no completion and no log entry; the record shows done, set aside, and not done', () => withFamily(async (f) => {
  await f.play('learn');
  const guided = await f.start('guided');
  const sid = guided.json.session.id;
  await f.answerAll(sid, { finish: false, only: 2 });
  const check = await f.play('mastery', {}, { switchId: randomUUID(), setAside: sid });
  assert.equal(check.done.passed, true);

  let view = await f.overview();
  let lesson = view.lessons[0];
  assert.deepEqual(stepStates(lesson), { learn: 'done', guided: 'set-aside', practice: 'not-done' });
  assert.equal(lesson.lesson.steps[1].answers, 2);
  assert.deepEqual(lesson.setAside.map((s) => [s.sessionId, s.stage, s.answers]), [[sid, 'guided', 2]]);
  const row = view.sessions.find((s) => s.id === sid);
  assert.deepEqual([row.status, row.setAside, row.completedAt, row.schoolDay, row.percent, row.passed], ['in-progress', 1, null, null, null, null]);
  assert.deepEqual(view.activityLog.map((e) => e.stage).sort(), ['learn', 'mastery'], 'nothing is logged for the set-aside step');
  assert.equal(view.sessions.filter((s) => s.stage === 'practice').length, 0, 'a step never started has no record');
  assert.equal((await f.detail(sid)).attempts.length, 2, 'its answers are still inspectable');

  // Later the set-aside work is taken up again and finished: now, and only now, it is done and logged.
  assert.equal((await f.start('guided', { sessionId: sid, switchId: randomUUID() })).status, 200);
  await f.answerAll(sid, { finish: false });
  assert.equal((await f.complete(sid)).status, 200);
  view = await f.overview();
  lesson = view.lessons[0];
  assert.deepEqual(stepStates(lesson), { learn: 'done', guided: 'done', practice: 'not-done' });
  assert.equal(view.activityLog.filter((e) => e.sessionId === sid).length, 1);
  assert.equal(lesson.setAside.length, 0);
}));

// ---- O16 -----------------------------------------------------------------------------------------
test('O16: a check started before the lesson is protected exactly like any other', () => withFamily(async (f) => {
  const started = (await f.start('mastery')).json;
  const sid = started.session.id;
  for (const item of started.items) assert.deepEqual(['answer' in item, 'hint' in item, 'generator' in item], [false, false, false]);
  const { items } = await f.detail(sid);
  assert.equal((await f.send(sid, 'no-such-item', { value: 1 })).status, 422);
  assert.equal((await f.send(sid, 'guided-expanded', { value: 234 })).status, 422);
  for (const item of items) {
    const res = await f.send(sid, item.itemId, wrong(item), { correct: true, scoreBearing: true, tryNumber: 1 });
    assert.deepEqual(Object.keys(res.json).sort(), ['attemptId', 'attempts', 'saved', 'sessionState', 'tryNumber']);
  }
  for (const item of items) assert.equal((await f.send(sid, item.itemId, right(item))).json.tryNumber, 2, 'a corrected later try does not score');
  const done = await f.student.post(`/api/student/sessions/${sid}/complete`, { passed: true, percent: 100 });
  assert.deepEqual([done.json.passed, done.json.counted], [false, false]);
  assert.equal((await f.lesson()).passDays, 0);

  // A short check cannot be completed.
  const second = (await f.start('mastery')).json.session.id;
  await f.answerAll(second, { finish: false, only: 9 });
  const short = await f.complete(second);
  assert.deepEqual([short.status, short.json.error, short.json.missing], [409, 'stage_incomplete', 1]);
}));

test('O16: a check cannot be started on a version that is not approved for the child', () => withFamily(async (f) => {
  assert.equal((await stopLesson(f.parent, f.student.childId)).status, 200);
  assert.equal((await f.start('mastery')).status, 409);
  assert.equal((await f.start('learn')).status, 409);
  assert.equal((await f.overview()).sessions.length, 0);
}));

// ---- O17 (HTTP part) -----------------------------------------------------------------------------
test('O17: completing set-aside work: a failure at each statement saves nothing, and the retry saves it once', () => withFamily(async (f) => {
  // A check is fully answered, then set aside by starting Learn, then completed while set aside.
  const check = await f.start('mastery');
  const sid = check.json.session.id;
  await f.answerAll(sid, { finish: false });
  const learn = await f.start('learn', { switchId: randomUUID(), setAside: sid });
  assert.equal(learn.status, 200);
  assert.equal((await f.detail(sid)).session.state, 'set-aside');

  for (const failSql of ['UPDATE learning_session', 'INSERT INTO mastery_day', 'INSERT INTO mastery (', 'INSERT INTO review_schedule', 'INSERT INTO activity_log']) {
    f.failNext(failSql);
    assert.equal((await f.complete(sid)).status, 500, failSql);
    const view = await f.overview();
    const row = view.sessions.find((s) => s.id === sid);
    assert.deepEqual([row.status, row.setAside, row.completedAt, row.passed], ['in-progress', 1, null, null], `after failing ${failSql}`);
    assert.deepEqual([view.lessons[0].passDays, view.activityLog.length], [0, 0], `after failing ${failSql}`);
  }
  const results = await Promise.all(Array.from({ length: 5 }, () => f.complete(sid)));
  assert.ok(results.every((r) => r.status === 200));
  assert.equal(new Set(results.map((r) => JSON.stringify(r.json))).size, 1);
  assert.deepEqual([results[0].json.passed, results[0].json.counted], [true, true]);
  const view = await f.overview();
  assert.deepEqual([view.lessons[0].passDays, view.activityLog.filter((e) => e.sessionId === sid).length], [1, 1]);
  // Completing it did not disturb the work that is open.
  assert.deepEqual([view.lessons[0].open.sessionId, view.lessons[0].open.stage], [learn.json.session.id, 'learn']);
  assert.equal((await f.detail(sid)).session.state, 'completed');
}));
