// Two children who use the very same ids (docs/FAMILY_TRACK.md checks X3, X4, X11).
//
// Session, answer-free "switch", and step ids are chosen by the browser and are unique per child,
// not across the service. Here two siblings (and, where it matters, a child of another family) use
// identical session and switch ids on purpose and then do different things. Every read and write
// must stay with its own child: a count, a state change, a timing, a schedule, or a refusal that
// leaks from one child to the other shows up as a wrong number here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';
import { directFamily, PACK, DAY, LESSON_STEPS, right, wrong } from '../helpers/lesson-family.mjs';
import { backfillStartDays } from '../../api/src/learning.js';

const MIN = 60 * 1000;
const lessonOf = async (who) => (await who.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
const start = (who, stage, sessionId, extra = {}) => who.post('/api/student/sessions', { sessionId, packId: PACK, stage, ...extra });
const answer = (who, sessionId, itemId, value, clientAt) => who.post(`/api/student/sessions/${sessionId}/attempts`, { attemptId: randomUUID(), itemId, answer: value, ...(clientAt ? { clientAt } : {}) });
const finish = (who, sessionId) => who.post(`/api/student/sessions/${sessionId}/complete`, {});
const rowsOf = (db, sql, ...args) => db.sqlite.prepare(sql).all(...args).map((r) => ({ ...r }));

async function household(run) {
  const db = memoryDatabase();
  try {
    const clock = { t: Date.parse('2026-12-01T15:00:00Z') };
    const A = await directFamily(db, clock, { children: ['Firstchild', 'Secondchild'] });
    const one = A.student;                                   // Firstchild, on the family laptop
    const two = await A.ownComputer(A.children[1]);          // Secondchild, on a computer of their own
    const detail = async (who, sid) => (await A.parent.get(`/api/parent/learning/sessions/${sid}?child=${who.childId}`)).json;
    const record = async (who) => (await A.parent.get(`/api/parent/learning?child=${who.childId}`)).json;
    const signIn = async () => { await A.signIn(); await two.signIn(); };
    await run({ db, clock, A, one, two, detail, record, signIn });
  } finally { db.close(); }
}

test('the same session id in two children: answers, completion, minutes, and the log stay with their own child', () => household(async ({ db, clock, one, two, detail, record }) => {
  const sid = randomUUID();
  const [a, b] = [await start(one, 'learn', sid), await start(two, 'learn', sid)];
  assert.deepEqual([a.status, b.status, a.json.session.id, b.json.session.id], [200, 200, sid, sid]);
  const items = a.json.items;
  // The first child answers every screen, two minutes apart. The second answers two, quickly.
  for (const item of items) { clock.t += 2 * MIN; assert.equal((await answer(one, sid, item.id, { seen: true }, clock.t)).status, 200); }
  for (const item of items.slice(0, 2)) { clock.t += 10 * 1000; assert.equal((await answer(two, sid, item.id, { seen: true }, clock.t)).status, 200); }
  // Each child's own page shows their own answers only.
  assert.deepEqual([(await one.get(`/api/student/sessions/${sid}`)).json.attempts.length, (await two.get(`/api/student/sessions/${sid}`)).json.attempts.length], [4, 2]);
  assert.deepEqual([(await lessonOf(one)).open.answers, (await lessonOf(two)).open.answers], [4, 2]);
  // The second child has not answered everything: their step cannot be finished on the strength of the first child's answers.
  const early = await finish(two, sid);
  assert.deepEqual([early.status, early.json.error, early.json.missing], [409, 'stage_incomplete', 2]);
  // The first child finishes. The second child's step, with the same id, is still open and still takes answers.
  assert.equal((await finish(one, sid)).status, 200);
  assert.deepEqual([(await one.get(`/api/student/sessions/${sid}`)).json.session.state, (await two.get(`/api/student/sessions/${sid}`)).json.session.state], ['completed', 'open']);
  const late = await answer(one, sid, items[0].id, { seen: true });
  assert.deepEqual([late.status, late.json.error], [409, 'session_completed'], "the first child's finished step takes no more answers, whatever the sibling's is doing");
  clock.t += 30 * 1000;
  for (const item of items.slice(2)) { clock.t += 10 * 1000; assert.equal((await answer(two, sid, item.id, { seen: true }, clock.t)).status, 200); }
  assert.equal((await finish(two, sid)).status, 200);
  // Each log entry is that child's, with that child's own time.
  const [logOne, logTwo] = [(await record(one)).activityLog, (await record(two)).activityLog];
  assert.deepEqual([logOne.length, logTwo.length, logOne[0].sessionId, logTwo[0].sessionId], [1, 1, sid, sid]);
  assert.deepEqual([logOne[0].minutes, logTwo[0].minutes], [8, 1], 'eight minutes of work for one child, about one for the other');
  assert.deepEqual([(await detail(one, sid)).attempts.length, (await detail(two, sid)).attempts.length], [4, 4]);
  assert.equal(rowsOf(db, 'SELECT child_id FROM attempt WHERE session_id = ?', sid).length, 8);
}));

test('the same session and switch ids in two children: setting aside, returning, and refusals stay with their own child', () => household(async ({ one, two }) => {
  const [learn, check, tap, stale] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  for (const who of [one, two]) assert.equal((await start(who, 'learn', learn)).status, 200);
  // The second child sets Learn aside for the check. The first child's Learn, with the same id, stays open.
  assert.equal((await start(two, 'mastery', check, { switchId: tap, setAside: learn })).status, 200);
  assert.deepEqual([(await lessonOf(one)).open?.stage, (await lessonOf(one)).setAside.length, (await lessonOf(one)).check.triesToday], ['learn', 0, 0]);
  assert.deepEqual([(await lessonOf(two)).open?.stage, (await lessonOf(two)).setAside.map((s) => s.stage), (await lessonOf(two)).check.triesToday], ['mastery', ['learn'], 1]);
  // The first child now makes the same tap, with the same ids: it is their own first tap, and it happens.
  const mine = await start(one, 'mastery', check, { switchId: tap, setAside: learn });
  assert.deepEqual([mine.status, mine.json.resumed, mine.json.session?.state], [200, false, 'open']);
  // The second child goes back to Learn. The first child's check stays open and their Learn stays aside.
  assert.equal((await start(two, 'learn', learn, { switchId: randomUUID(), setAside: check })).status, 200);
  assert.deepEqual([(await lessonOf(one)).open?.stage, (await lessonOf(one)).setAside.map((s) => s.stage)], ['mastery', ['learn']]);
  assert.deepEqual([(await lessonOf(two)).open?.stage, (await lessonOf(two)).setAside.map((s) => s.stage)], ['learn', ['mastery']]);

  // A tap of the first child's is refused (it names the wrong open work). The same tap id from the
  // second child is theirs alone: it is not refused because a sibling's was.
  const refused = await start(one, 'learn', learn, { switchId: stale, setAside: randomUUID() });
  assert.deepEqual([refused.status, refused.json.error], [409, 'session_changed']);
  const theirs = await start(two, 'mastery', check, { switchId: stale, setAside: learn });
  assert.deepEqual([theirs.status, theirs.json.session?.state], [200, 'open'], "a sibling's refusal is not this child's");
  // And a "nothing to do" tap (the check is already open) with an id the first child had refused.
  const stale2 = randomUUID();
  assert.equal((await start(one, 'learn', learn, { switchId: stale2, setAside: randomUUID() })).status, 409);
  const noop = await start(two, 'mastery', check, { switchId: stale2, setAside: learn });
  assert.deepEqual([noop.status, noop.json.session?.state], [200, 'open']);
  // The first child's refusals stay refused for the first child.
  assert.equal((await start(one, 'learn', learn, { switchId: stale, setAside: check })).status, 409);
}));

test('passes, tries, mastery, the lesson-not-finished note, and review dates are each child\'s own, on the same days', () => household(async ({ clock, A, one, two, record, signIn }) => {
  // Day 1. The first child does the whole lesson, then passes. The second passes without the lesson.
  for (const stage of LESSON_STEPS) await A.play(stage);
  const first = await A.play('mastery');
  const second = await two.calls.play('mastery');
  assert.deepEqual([first.done.counted, second.done.counted], [true, true], "the second child's pass counts as their own day, though a sibling passed the same day");
  const [logOne, logTwo] = [(await record(one)).activityLog[0].summary, (await record(two)).activityLog[0].summary];
  assert.equal(logOne.includes('taken before the lesson was finished'), false);
  assert.equal(logTwo.includes('taken before the lesson was finished'), true, "the second child did not do the lesson, whatever their sibling did");
  // A second check the same day waits for a new day, for each child because of their own pass.
  assert.deepEqual([(await lessonOf(one)).check.reason, (await lessonOf(two)).check.reason], ['next-check-another-day', 'next-check-another-day']);

  // Day 2. Only the first child passes again and is mastered. The second child is not.
  clock.t += DAY; await signIn();
  assert.equal((await A.play('mastery')).done.counted, true);
  assert.deepEqual([(await lessonOf(one)).mastered, (await lessonOf(two)).mastered, (await lessonOf(two)).passDays], [true, false, 1]);
  // The second child fails once today: one try used, their own.
  assert.equal((await two.calls.play('mastery', { wrongCount: 10 })).done.passed, false);
  assert.deepEqual([(await lessonOf(two)).check.triesToday, (await lessonOf(two)).check.kind], [1, 'mastery']);
  // A review exists for the first child only; the second cannot start one.
  assert.deepEqual([(await start(two, 'review', randomUUID())).status], [409]);

  // Day 3. The first child's review is due. The second child passes and is mastered today, with a
  // review date of their own, one day later than their sibling's first one was.
  clock.t += DAY; await signIn();
  assert.deepEqual([(await lessonOf(one)).check.kind, (await lessonOf(one)).check.action], ['review', 'start']);
  assert.equal((await two.calls.play('mastery')).done.counted, true);
  assert.equal((await lessonOf(two)).mastered, true);
  const dueOne = (await record(one)).lessons[0].review.dueDay;
  const dueTwo = (await record(two)).lessons[0].review.dueDay;
  assert.deepEqual([dueOne, dueTwo], ['2026-12-03', '2026-12-04']);
  assert.deepEqual([(await lessonOf(two)).check.action, (await lessonOf(two)).check.until], ['wait', '2026-12-04'], "the second child's review is not due yet, though their sibling's is");
  // The first child passes the review. Their schedule moves on; the second child's does not move.
  assert.equal((await A.play('review')).done.passed, true);
  assert.deepEqual([(await record(one)).lessons[0].review, (await record(two)).lessons[0].review], [{ dueDay: '2026-12-06', step: 1 }, { dueDay: '2026-12-04', step: 0 }]);
  assert.deepEqual([(await lessonOf(one)).check.until, (await lessonOf(two)).check.until], ['2026-12-06', '2026-12-04']);

  // Day 4. The second child's review is due and is passed. Their gap widens from their own first
  // step (to three days), not from where their sibling's schedule has got to; the first child's is
  // untouched and still not due.
  clock.t += DAY; await signIn();
  assert.deepEqual([(await lessonOf(one)).check.action, (await lessonOf(two)).check.action], ['wait', 'start']);
  assert.equal((await two.calls.play('review')).done.passed, true);
  assert.deepEqual([(await record(one)).lessons[0].review, (await record(two)).lessons[0].review], [{ dueDay: '2026-12-06', step: 1 }, { dueDay: '2026-12-07', step: 1 }]);
  // Day 6. The first child passes again and moves to their third gap (seven days); the second
  // child, whose review is not due, stays where they are.
  clock.t += 2 * DAY; await signIn();
  assert.equal((await A.play('review')).done.passed, true);
  assert.deepEqual([(await record(one)).lessons[0].review, (await record(two)).lessons[0].review], [{ dueDay: '2026-12-13', step: 2 }, { dueDay: '2026-12-07', step: 1 }]);
  // Day 7. The second child fails: their own schedule goes back to the start; the first child's does not.
  clock.t += DAY; await signIn();
  assert.equal((await two.calls.play('review', { wrongCount: 10 })).done.passed, false);
  assert.deepEqual([(await record(one)).lessons[0].review, (await record(two)).lessons[0].review], [{ dueDay: '2026-12-13', step: 2 }, { dueDay: '2026-12-08', step: 0 }]);
  void wrong; void right;
}));

test('a review start delayed past its own completion creates nothing, even while a sibling\'s review is due', () => household(async ({ db, clock, A, one, two, signIn }) => {
  // Both children are mastered on the same days, so on day 3 both have a review due.
  for (const day of [1, 2]) {
    assert.equal((await A.play('mastery')).done.counted, true);
    assert.equal((await two.calls.play('mastery')).done.counted, true);
    clock.t += DAY; await signIn();
    void day;
  }
  assert.deepEqual([(await lessonOf(one)).check.action, (await lessonOf(two)).check.action], ['start', 'start']);
  const gate = gatedDatabase(db, (statements) => statements[0].sql.includes('INSERT INTO learning_session'));
  const slow = new DirectBrowser(gate.db, clock);
  slow.cookies = one.cookies; slow.as = one.as; slow.childId = one.childId;
  const delayed = { sessionId: randomUUID(), packId: PACK, stage: 'review', switchId: randomUUID() };
  const pending = slow.post('/api/student/sessions', delayed);        // saw "due", paused before creating
  await waitForGate(gate);
  assert.equal((await A.play('review')).done.passed, true);           // the first child's due review is done in the gap
  gate.release();
  const res = await pending;
  assert.equal(res.status, 409, JSON.stringify(res.json));
  assert.equal(rowsOf(db, "SELECT id FROM learning_session WHERE stage = 'review' AND child_id = ?", one.childId).length, 1, 'no second review for the first child');
  assert.deepEqual((await lessonOf(two)).check.action, 'start', "the sibling's review is still theirs to start");
}));

test('an answer that arrives while its step is being finished is refused, even though a sibling\'s step with the same id is still open', () => household(async ({ db, clock, one, two }) => {
  const sid = randomUUID();
  const started = await start(one, 'learn', sid);
  assert.equal((await start(two, 'learn', sid)).status, 200);
  for (const item of started.json.items) assert.equal((await answer(one, sid, item.id, { seen: true })).status, 200);
  // The first child's late answer is paused at the moment it is about to be written...
  let reached; let release; let armed = true;
  const stopped = new Promise((r) => { reached = r; });
  const released = new Promise((r) => { release = r; });
  const slowDb = {
    batch: (statements) => db.batch(statements),
    prepare: (sql) => {
      const prepared = db.prepare(sql);
      if (!sql.includes('INSERT INTO attempt')) return prepared;
      return { bind: (...args) => { const bound = prepared.bind(...args); return { first: async () => { if (armed) { armed = false; reached(); await released; } return bound.first(); }, all: () => bound.all(), run: () => bound.run() }; } };
    },
  };
  const slow = new DirectBrowser(slowDb, clock);
  slow.cookies = one.cookies; slow.as = one.as; slow.childId = one.childId;
  const pending = slow.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId: started.json.items[0].id, answer: { seen: true } });
  await stopped;
  // ...their step is finished in the gap...
  assert.equal((await finish(one, sid)).status, 200);
  release();
  const res = await pending;
  // ...and the answer is not written into the finished step, although a step with that id is still open for the sibling.
  assert.deepEqual([res.status, res.json.error], [409, 'session_completed']);
  assert.equal(rowsOf(db, 'SELECT id FROM attempt WHERE child_id = ? AND session_id = ?', one.childId, sid).length, 4);
  assert.equal(rowsOf(db, 'SELECT id FROM attempt WHERE child_id = ? AND session_id = ?', two.childId, sid).length, 0);
}));

test('the start-up job that fills in start days updates each child\'s own session, also when ids are shared', () => household(async ({ db, one, two }) => {
  const sid = randomUUID();
  for (const who of [one, two]) assert.equal((await start(who, 'learn', sid)).status, 200);
  // As if both were created before start days were recorded, on different days.
  db.sqlite.prepare('UPDATE learning_session SET started_day = NULL, started_at = ? WHERE child_id = ? AND id = ?').run(Date.parse('2026-11-10T15:00:00Z'), one.childId, sid);
  db.sqlite.prepare('UPDATE learning_session SET started_day = NULL, started_at = ? WHERE child_id = ? AND id = ?').run(Date.parse('2026-11-20T15:00:00Z'), two.childId, sid);
  assert.equal(await backfillStartDays(db, 'America/New_York'), 2);
  assert.deepEqual(rowsOf(db, 'SELECT child_id, started_day FROM learning_session WHERE id = ? ORDER BY started_at', sid), [{ child_id: one.childId, started_day: '2026-11-10' }, { child_id: two.childId, started_day: '2026-11-20' }]);
}));
