// Setting work aside while other requests are in flight (docs/PHASE_2B.md checks O10, O11, O12,
// and the overlap part of O17; Codex's plan finding P2B-P1).
//
// These drive the full API handler with the real in-memory SQLite adapter. One request is paused
// immediately before its atomic write, another runs in the gap, and the first then resumes. They
// are controlled interleavings of the handler, not evidence about hosted D1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';
import { directFamily, PACK } from '../helpers/lesson-family.mjs';

// Another family is present on the same database (docs/FAMILY_TRACK.md check X12), so every count
// and look-up here is of the test's own child: each learning table is read through that child's rows.
let own = null;
const OWNED = /\b(FROM|JOIN)\s+(learning_session|attempt|mastery_day|mastery|review_schedule|activity_log|session_switch_refused|session_switch)\b/g;
const mine = (sql) => (/^\s*SELECT/i.test(sql) ? sql.replace(OWNED, (_, word, table) => `${word} (SELECT * FROM ${table} WHERE child_id = '${own}') AS ${table}`) : sql);
const count = (db, sql, ...args) => db.sqlite.prepare(mine(sql)).get(...args).n;
const rowOf = (db, id) => db.sqlite.prepare('SELECT status, set_aside FROM learning_session WHERE child_id = ? AND id = ?').get(own, id);
const isSwitch = (statements) => statements.some((s) => s.sql.includes('INSERT INTO session_switch'));
const isCompletion = (statements) => statements[0].sql.includes("SET status = 'completed'");

/** A second client for the same student, whose next matching write waits until released. */
function slowClient(db, student, shouldPause) {
  const gate = gatedDatabase(db, shouldPause);
  const slow = new DirectBrowser(gate.db);
  slow.cookies = student.cookies; slow.as = student.as; slow.childId = student.childId;
  return { gate, slow };
}
const post = (who, path, body) => who.post(path, body);
const startBody = (stage, extra = {}) => ({ sessionId: randomUUID(), packId: PACK, stage, ...extra });

async function withFamily(run) {
  const db = memoryDatabase();
  try {
    const f = await directFamily(db);
    own = f.student.childId;
    await run(db, f);
  } finally { db.close(); }
}
/** Learn is open with two answers given. */
async function learnOpen(f) {
  const learn = await f.start('learn');
  const sid = learn.json.session.id;
  await f.answerAll(sid, { finish: false, only: 2 });
  return { sid, items: learn.json.items };
}

// ---- O10 -----------------------------------------------------------------------------------------
test('O10: two switches away from the same open work at once: one wins, the other changes nothing', () => withFamily(async (db, f) => {
  const { sid: open } = await learnOpen(f);
  const { gate, slow } = slowClient(db, f.student, isSwitch);
  // A (paused mid-write) and B both ask to set Learn aside and start the check, as two different taps.
  const a = startBody('mastery', { switchId: randomUUID(), setAside: open });
  const b = startBody('mastery', { switchId: randomUUID(), setAside: open });
  const pendingA = post(slow, '/api/student/sessions', a);
  await waitForGate(gate);
  const resB = await post(f.student, '/api/student/sessions', b);
  gate.release();
  const resA = await pendingA;

  assert.equal(resB.status, 200, JSON.stringify(resB.json));
  assert.equal(resB.json.session.id, b.sessionId);
  // A lost. It changes nothing. Because it asked for the very step that is now open, it is handed
  // that existing check; it does not get a second one.
  assert.equal(resA.status, 200, JSON.stringify(resA.json));
  assert.deepEqual([resA.json.session.id, resA.json.session.state], [b.sessionId, 'open']);
  assert.equal(rowOf(db, a.sessionId), undefined, 'the losing request created no session');
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1, 'one check, so one try used');
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE status = 'in-progress' AND set_aside = 0"), 1, 'exactly one piece of work is open');
  assert.deepEqual({ ...rowOf(db, open) }, { status: 'in-progress', set_aside: 1 });
  // The loser's answer is recorded under its own switch id as "handed the existing check, nothing
  // set aside", so that sending it again later can only describe that (audit finding S0-F1).
  const loser = { ...db.sqlite.prepare('SELECT from_session, to_session FROM session_switch WHERE id = ?').get(a.switchId) };
  assert.deepEqual(loser, { from_session: null, to_session: b.sessionId });

  // S0-F1, the audit's sequence: a later tap goes back to Learn, then the losing request is retried.
  const back = await post(f.student, '/api/student/sessions', { sessionId: open, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: b.sessionId });
  assert.deepEqual([back.status, back.json.session.state], [200, 'open']);
  const retried = await post(f.student, '/api/student/sessions', a);
  assert.equal(retried.status, 200);
  assert.deepEqual([retried.json.session.id, retried.json.session.state], [b.sessionId, 'set-aside'], 'the retry describes the check as it is now');
  assert.deepEqual({ ...rowOf(db, open) }, { status: 'in-progress', set_aside: 0 }, 'Learn, the later choice, is still open');
  assert.deepEqual({ ...rowOf(db, b.sessionId) }, { status: 'in-progress', set_aside: 1 });
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1, 'still one check and one try');
}));

test('S0-F1: a request answered with "already open" cannot switch later when it is sent again', () => withFamily(async (db, f) => {
  const { sid: learn } = await learnOpen(f);
  const check = (await f.start('mastery', { switchId: randomUUID(), setAside: learn })).json.session.id;
  // A tap on "Keep going" for the check, which is already open: nothing to do, answered 200.
  const keepGoing = { sessionId: check, packId: PACK, stage: 'mastery', switchId: randomUUID(), setAside: learn };
  const noop = await post(f.student, '/api/student/sessions', keepGoing);
  assert.deepEqual([noop.status, noop.json.session.id, noop.json.session.state], [200, check, 'open']);
  // Later the student returns to Learn. The old "Keep going" arrives again.
  assert.equal((await post(f.student, '/api/student/sessions', { sessionId: learn, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: check })).status, 200);
  const again = await post(f.student, '/api/student/sessions', keepGoing);
  assert.deepEqual([again.status, again.json.session.id, again.json.session.state], [200, check, 'set-aside']);
  assert.deepEqual({ ...rowOf(db, learn) }, { status: 'in-progress', set_aside: 0 });
}));

test('S0-F1: a refused request stays refused when it is sent again, even if it would now succeed', () => withFamily(async (db, f) => {
  const { sid: learn } = await learnOpen(f);
  // An out-of-date screen asks for the check naming the wrong open session: refused.
  const stale = startBody('mastery', { switchId: randomUUID(), setAside: randomUUID() });
  assert.equal((await post(f.student, '/api/student/sessions', stale)).status, 409);
  // Learn is then finished, so nothing is open and the same request would now be allowed.
  await f.answerAll(learn);
  const late = await post(f.student, '/api/student/sessions', stale);
  assert.deepEqual([late.status, late.json.error], [409, 'session_changed']);
  assert.equal(rowOf(db, stale.sessionId), undefined, 'the old tap did not take effect late');
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 0, 'and used no try');
  // A fresh tap works.
  assert.equal((await f.start('mastery', { switchId: randomUUID() })).status, 200);
}));

test('S0-F1: a daily-limit refusal is not replayed into a check the next day', () => withFamily(async (db, f) => {
  for (let i = 0; i < 2; i += 1) await f.play('mastery', { wrongCount: 10 });
  const third = startBody('mastery', { switchId: randomUUID() });
  assert.deepEqual([(await post(f.student, '/api/student/sessions', third)).json.error], ['stage_not_available']);
  // The same request arriving again is still refused, and created nothing.
  assert.equal((await post(f.student, '/api/student/sessions', third)).status, 409);
  assert.equal(rowOf(db, third.sessionId), undefined);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM session_switch_refused WHERE id = ?', third.switchId), 1);
}));

test('O10: two switches to DIFFERENT work at once: one wins, the loser is refused and nothing of it remains', () => withFamily(async (db, f) => {
  await f.play('learn');
  const guided = await f.start('guided');
  const open = guided.json.session.id;
  const { gate, slow } = slowClient(db, f.student, isSwitch);
  const a = startBody('learn', { switchId: randomUUID(), setAside: open });     // Learn again
  const b = startBody('mastery', { switchId: randomUUID(), setAside: open });   // the check
  const pendingA = post(slow, '/api/student/sessions', a);
  await waitForGate(gate);
  const resB = await post(f.student, '/api/student/sessions', b);
  gate.release();
  const resA = await pendingA;

  assert.equal(resB.status, 200);
  assert.equal(resA.status, 409, JSON.stringify(resA.json));
  assert.ok(['stage_not_available', 'session_changed'].includes(resA.json.error), resA.json.error);
  assert.equal(resA.json.next.open.sessionId, b.sessionId, 'the refusal says what is open now');
  assert.equal(rowOf(db, a.sessionId), undefined);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE status = 'in-progress' AND set_aside = 0"), 1);
  assert.deepEqual({ ...rowOf(db, open) }, { status: 'in-progress', set_aside: 1 });
}));

test('O10: a switch repeated after a lost reply returns the same result, and an old switch cannot undo a later one', () => withFamily(async (db, f) => {
  const { sid: learn } = await learnOpen(f);
  const toCheck = startBody('mastery', { switchId: randomUUID(), setAside: learn });
  const first = await post(f.student, '/api/student/sessions', toCheck);
  const check = first.json.session.id;
  const repeat = await post(f.student, '/api/student/sessions', toCheck);
  assert.deepEqual([repeat.status, repeat.json.session.id, repeat.json.session.state], [200, check, 'open']);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1);

  // A later tap goes back to Learn, setting the check aside.
  const back = await post(f.student, '/api/student/sessions', { sessionId: learn, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: check });
  assert.deepEqual([back.status, back.json.session.id, back.json.session.state], [200, learn, 'open']);
  // The OLD request arrives again (a delayed retry). It must not set Learn aside a second time.
  const stale = await post(f.student, '/api/student/sessions', toCheck);
  assert.equal(stale.status, 200);
  assert.deepEqual([stale.json.session.id, stale.json.session.state], [check, 'set-aside'], 'it describes its destination as it is now');
  assert.deepEqual({ ...rowOf(db, learn) }, { status: 'in-progress', set_aside: 0 }, 'Learn is still the open work');
  assert.deepEqual({ ...rowOf(db, check) }, { status: 'in-progress', set_aside: 1 });
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM session_switch'), 3, 'the stale repeat recorded nothing');

  // Naming set-aside work without saying what is open is refused, and changes nothing.
  const blind = await post(f.student, '/api/student/sessions', { sessionId: check, packId: PACK, stage: 'mastery', switchId: randomUUID() });
  assert.deepEqual([blind.status, blind.json.error], [409, 'session_changed']);
  assert.deepEqual({ ...rowOf(db, learn) }, { status: 'in-progress', set_aside: 0 });
}));

// ---- O4 (overlap) --------------------------------------------------------------------------------
const createsCheck = (statements) => statements[0].sql.includes('INSERT INTO learning_session');

test('O4: the daily limit is enforced in the creating write, not only when the list is drawn', () => withFamily(async (db, f) => {
  await f.play('mastery', { wrongCount: 10 });                       // try 1, not passed
  const { gate, slow } = slowClient(db, f.student, createsCheck);
  const a = startBody('mastery');
  const pendingA = post(slow, '/api/student/sessions', a);           // A saw "one try left" and is paused before creating
  await waitForGate(gate);
  await f.play('mastery', { wrongCount: 10 });                       // meanwhile try 2 is started and finished
  gate.release();
  const resA = await pendingA;
  assert.equal(resA.status, 409, JSON.stringify(resA.json));
  assert.equal(rowOf(db, a.sessionId), undefined);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 2, 'never a third check in one day');
}));

test('O4: a check cannot be created on a day that already has a pass, even if the request began before the pass', () => withFamily(async (db, f) => {
  const { gate, slow } = slowClient(db, f.student, createsCheck);
  const a = startBody('mastery');
  const pendingA = post(slow, '/api/student/sessions', a);
  await waitForGate(gate);
  const passed = await f.play('mastery');                            // a different check is started and passed in the gap
  assert.deepEqual([passed.done.passed, passed.done.counted], [true, true]);
  gate.release();
  const resA = await pendingA;
  assert.equal(resA.status, 409, JSON.stringify(resA.json));
  assert.equal(rowOf(db, a.sessionId), undefined);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1);
}));

// ---- S0-F3 ---------------------------------------------------------------------------------------
test('S0-F3: a review start that was delayed past the review\'s completion creates nothing and leaves the schedule alone', async () => {
  const db = memoryDatabase();
  try {
    const clock = { t: Date.parse('2026-11-23T17:00:00Z') };
    const f = await directFamily(db, clock);
    own = f.student.childId;
    const signIn = f.signIn;
    await f.play('mastery');
    clock.t += 24 * 3600 * 1000; await signIn();
    await f.play('mastery');
    clock.t += 24 * 3600 * 1000; await signIn();
    assert.deepEqual([(await f.lesson()).check.kind, (await f.lesson()).check.action], ['review', 'start']);

    const gate = gatedDatabase(db, createsCheck);
    const slow = new DirectBrowser(gate.db, clock);
    slow.cookies = f.student.cookies; slow.as = f.student.as; slow.childId = f.student.childId;
    const delayed = startBody('review', { switchId: randomUUID() });
    const pending = post(slow, '/api/student/sessions', delayed);     // saw "due", paused before creating
    await waitForGate(gate);
    const legit = await f.play('review');                             // the due review is done in the gap
    assert.equal(legit.done.passed, true);
    const schedule = { ...db.sqlite.prepare('SELECT due_day, step, last_session_id FROM review_schedule').get() };
    gate.release();
    const res = await pending;

    assert.equal(res.status, 409, JSON.stringify(res.json));
    assert.equal(rowOf(db, delayed.sessionId), undefined, 'no second review was created');
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'review'"), 1);
    assert.deepEqual({ ...db.sqlite.prepare('SELECT due_day, step, last_session_id FROM review_schedule').get() }, schedule, 'the schedule moved once');
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM activity_log WHERE stage = 'review'"), 1);
    // Sending the delayed request again does not create one either.
    assert.equal((await post(f.student, '/api/student/sessions', delayed)).status, 409);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'review'"), 1);
  } finally {
    db.close();
  }
});

test('S0-F3: an unfinished review can still be returned to after its due day has passed into the schedule', async () => {
  const db = memoryDatabase();
  try {
    const clock = { t: Date.parse('2026-11-23T17:00:00Z') };
    const f = await directFamily(db, clock);
    own = f.student.childId;
    const signIn = f.signIn;
    await f.play('mastery');
    clock.t += 24 * 3600 * 1000; await signIn();
    await f.play('mastery');
    clock.t += 24 * 3600 * 1000; await signIn();
    const review = await f.start('review');
    const sid = review.json.session.id;
    await f.answerAll(sid, { finish: false, only: 2 });
    const learn = await f.start('learn', { switchId: randomUUID(), setAside: sid });
    assert.equal(learn.status, 200);
    const back = await f.start('review', { sessionId: sid, switchId: randomUUID(), setAside: learn.json.session.id });
    assert.deepEqual([back.status, back.json.session.id, back.json.session.state, back.json.attempts.length], [200, sid, 'open', 2]);
  } finally {
    db.close();
  }
});

// ---- O11 -----------------------------------------------------------------------------------------
test('O11: an answer that arrives while its session is being set aside is stored once, not refused', () => withFamily(async (db, f) => {
  const { sid: open, items } = await learnOpen(f);
  const { gate, slow } = slowClient(db, f.student, isSwitch);
  const pendingSwitch = post(slow, '/api/student/sessions', startBody('mastery', { switchId: randomUUID(), setAside: open }));
  await waitForGate(gate);
  // The switch is mid-write. An answer for the session being set aside arrives now ...
  const during = { attemptId: randomUUID(), itemId: items[2].id, answer: { seen: true }, clientAt: Date.now() };
  const resDuring = await post(f.student, `/api/student/sessions/${open}/attempts`, during);
  gate.release();
  assert.equal((await pendingSwitch).status, 200);
  // ... and another after the switch, from a screen that does not know (a second tab, a second
  // computer, or the offline queue all look like this to the server), sent twice.
  const after = { attemptId: randomUUID(), itemId: items[3].id, answer: { seen: true }, clientAt: Date.now() };
  const resAfter = await post(f.student, `/api/student/sessions/${open}/attempts`, after);
  const resAgain = await post(f.student, `/api/student/sessions/${open}/attempts`, after);

  assert.deepEqual([resDuring.status, resDuring.json.saved, resDuring.json.sessionState], [200, true, 'open']);
  assert.deepEqual([resAfter.status, resAfter.json.saved, resAfter.json.sessionState], [200, true, 'set-aside'], 'stored, and told that the work is set aside');
  assert.deepEqual(resAgain.json, resAfter.json);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM attempt WHERE session_id = ?', open), 4, 'two earlier answers plus these two, each once');
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM attempt WHERE id IN (?, ?)', during.attemptId, after.attemptId), 2);
  assert.deepEqual({ ...rowOf(db, open) }, { status: 'in-progress', set_aside: 1 }, 'a late answer does not reopen the session');
}));

test('O11: a switch that arrives while an answer is being stored does not lose the answer', () => withFamily(async (db, f) => {
  const { sid: open, items } = await learnOpen(f);
  // Pause the answer itself: wrap prepare so the attempt INSERT waits.
  let reached; let release;
  const stopped = new Promise((r) => { reached = r; });
  const released = new Promise((r) => { release = r; });
  const slowDb = {
    batch: (statements) => db.batch(statements),
    prepare: (sql) => {
      const statement = db.prepare(sql);
      if (!sql.includes('INSERT INTO attempt')) return statement;
      return { bind: (...values) => { const bound = statement.bind(...values); return { ...bound, sql, values, first: async () => { reached(); await released; return bound.first(); }, all: () => bound.all(), run: () => bound.run() }; } };
    },
  };
  const slow = new DirectBrowser(slowDb);
  slow.cookies = f.student.cookies; slow.as = f.student.as; slow.childId = f.student.childId;
  const answer = { attemptId: randomUUID(), itemId: items[2].id, answer: { seen: true }, clientAt: Date.now() };
  const pendingAnswer = post(slow, `/api/student/sessions/${open}/attempts`, answer);
  await stopped;
  const switched = await f.start('mastery', { switchId: randomUUID(), setAside: open });
  assert.equal(switched.status, 200);
  release();
  const res = await pendingAnswer;
  assert.deepEqual([res.status, res.json.saved, res.json.sessionState], [200, true, 'set-aside']);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM attempt WHERE id = ?', answer.attemptId), 1);
}));

// ---- O12, O17 ------------------------------------------------------------------------------------
test('O12: completion racing a switch gives one result and one log entry, and the switch still succeeds', () => withFamily(async (db, f) => {
  const learn = await f.start('learn');
  const sid = learn.json.session.id;
  await f.answerAll(sid, { finish: false });
  const { gate, slow } = slowClient(db, f.student, isCompletion);
  const pendingComplete = post(slow, `/api/student/sessions/${sid}/complete`, {});
  await waitForGate(gate);
  // While the completion is mid-write, the student leaves Learn for the check.
  const switched = await f.start('mastery', { switchId: randomUUID(), setAside: sid });
  gate.release();
  const done = await pendingComplete;

  assert.equal(switched.status, 200);
  assert.equal(done.status, 200, JSON.stringify(done.json));
  assert.deepEqual({ ...rowOf(db, sid) }, { status: 'completed', set_aside: 0 }, 'a completed session is never left marked set aside');
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM activity_log WHERE session_id = ?', sid), 1);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE status = 'in-progress' AND set_aside = 0"), 1, 'the check is the one open piece of work');
  assert.deepEqual((await f.complete(sid)).json.completed, true, 'a repeat describes the committed result');
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM activity_log WHERE session_id = ?', sid), 1);
}));

test('O12: a switch whose open work is completed mid-request ends consistently: the work is completed, the check is open', () => withFamily(async (db, f) => {
  const learn = await f.start('learn');
  const sid = learn.json.session.id;
  await f.answerAll(sid, { finish: false });
  const { gate, slow } = slowClient(db, f.student, isSwitch);
  const body = startBody('mastery', { switchId: randomUUID(), setAside: sid });
  const pendingSwitch = post(slow, '/api/student/sessions', body);
  await waitForGate(gate);
  assert.equal((await f.complete(sid)).status, 200);        // Learn is completed in the gap
  gate.release();
  const res = await pendingSwitch;

  // There is nothing left to set aside, and nothing else is open, so the check simply starts.
  // What must never happen: completed work marked set aside, two things open, or a second result.
  assert.equal(res.status, 200, JSON.stringify(res.json));
  assert.deepEqual([res.json.session.id, res.json.session.state], [body.sessionId, 'open']);
  assert.deepEqual({ ...rowOf(db, sid) }, { status: 'completed', set_aside: 0 });
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE status = 'in-progress' AND set_aside = 0"), 1);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM activity_log WHERE session_id = ?', sid), 1);
}));

test('O17: two overlapping completions of set-aside work give one result, written once', () => withFamily(async (db, f) => {
  const check = await f.start('mastery');
  const sid = check.json.session.id;
  await f.answerAll(sid, { finish: false });
  assert.equal((await f.start('learn', { switchId: randomUUID(), setAside: sid })).status, 200);
  assert.deepEqual({ ...rowOf(db, sid) }, { status: 'in-progress', set_aside: 1 });

  const { gate, slow } = slowClient(db, f.student, isCompletion);
  const pendingA = post(slow, `/api/student/sessions/${sid}/complete`, {});
  await waitForGate(gate);
  const b = await f.complete(sid);
  gate.release();
  const a = await pendingA;
  assert.deepEqual([a.status, b.status], [200, 200]);
  assert.deepEqual(a.json, b.json);
  assert.deepEqual([b.json.passed, b.json.counted], [true, true]);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM activity_log WHERE session_id = ?', sid), 1);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM mastery_day'), 1);
  assert.deepEqual({ ...rowOf(db, sid) }, { status: 'completed', set_aside: 0 });
}));

// ---- S0-F1, re-audit: one outcome per request, decided at the moment of writing -------------------
// Two copies of the SAME request (same body, same switch id) overlap. Whichever outcome is recorded
// first is the outcome of both. Migration 0005 makes the database refuse the second kind of record.
const outcomes = (db, id) => ({
  accepted: count(db, 'SELECT COUNT(*) AS n FROM session_switch WHERE id = ?', id),
  refused: count(db, 'SELECT COUNT(*) AS n FROM session_switch_refused WHERE id = ?', id),
});
/** A second client for the same student whose next single-statement write matching `match` waits. */
function slowWrite(db, student, match) {
  let reached; let release; let armed = true;
  const stopped = new Promise((r) => { reached = r; });
  const released = new Promise((r) => { release = r; });
  const wrapped = {
    batch: (statements) => db.batch(statements),
    prepare: (sql) => {
      const prepared = db.prepare(sql);
      if (!match(sql)) return prepared;
      return {
        bind: (...args) => {
          const bound = prepared.bind(...args);
          return {
            first: () => bound.first(), all: () => bound.all(),
            run: async () => {
              if (armed) { armed = false; reached(); await released; }
              return bound.run();
            },
          };
        },
      };
    },
  };
  const slow = new DirectBrowser(wrapped);
  slow.cookies = student.cookies; slow.as = student.as; slow.childId = student.childId;
  return { gate: { stopped, release }, slow };
}
/** Learn has been done once and is open again, so Guided practice can be chosen as well. */
async function learnOpenWithGuidedAllowed(f) {
  await f.play('learn');
  return (await f.start('learn')).json.session.id;
}

test('S0-F1 re-audit: a copy still waiting to write cannot be carried out after its twin was refused', () => withFamily(async (db, f) => {
  const learn = await learnOpenWithGuidedAllowed(f);
  const request = startBody('mastery', { switchId: randomUUID(), setAside: learn });
  const { gate, slow } = slowClient(db, f.student, isSwitch);
  const delayed = post(slow, '/api/student/sessions', request);      // copy 1, paused before its write
  await waitForGate(gate);
  let guided;
  try {
    guided = (await f.start('guided', { switchId: randomUUID(), setAside: learn })).json.session.id;
    // Copy 2 of the same request: Guided is open now, so it is refused, and that is acknowledged.
    const refusedCopy = await post(f.student, '/api/student/sessions', request);
    assert.deepEqual([refusedCopy.status, refusedCopy.json.error], [409, 'session_changed']);
    assert.deepEqual(outcomes(db, request.switchId), { accepted: 0, refused: 1 });
    // A newer tap: back to Learn.
    assert.equal((await post(f.student, '/api/student/sessions', { sessionId: learn, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: guided })).status, 200);
  } finally { gate.release(); }
  const late = await delayed;

  assert.equal(late.status, 409, 'the recorded refusal is the answer to the waiting copy too');
  assert.deepEqual(outcomes(db, request.switchId), { accepted: 0, refused: 1 }, 'one outcome, not both');
  assert.equal(rowOf(db, request.sessionId), undefined, 'no check was created');
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 0, 'no try was used');
  assert.deepEqual({ ...rowOf(db, learn) }, { status: 'in-progress', set_aside: 0 }, 'Learn, the later choice, is still open');
  assert.deepEqual({ ...rowOf(db, guided) }, { status: 'in-progress', set_aside: 1 });
  assert.equal((await f.lesson()).check.triesToday, 0);
  assert.equal((await post(f.student, '/api/student/sessions', request)).status, 409, 'and it stays refused');
}));

test('S0-F1 re-audit, the other order: a copy about to record a refusal after its twin was carried out reports the session', () => withFamily(async (db, f) => {
  const learn = await learnOpenWithGuidedAllowed(f);
  const request = startBody('mastery', { switchId: randomUUID(), setAside: learn });
  const guided = (await f.start('guided', { switchId: randomUUID(), setAside: learn })).json.session.id;
  // Copy 1 arrives while Guided is open: it is about to be refused, and pauses before recording that.
  const { gate, slow } = slowWrite(db, f.student, (sql) => sql.includes('INTO session_switch_refused'));
  const delayed = post(slow, '/api/student/sessions', request);
  await waitForGate(gate);
  let carriedOut;
  try {
    assert.equal((await post(f.student, '/api/student/sessions', { sessionId: learn, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: guided })).status, 200);
    carriedOut = await post(f.student, '/api/student/sessions', request);   // copy 2: Learn is open, so it happens
    assert.deepEqual([carriedOut.status, carriedOut.json.session.id, carriedOut.json.session.state], [200, request.sessionId, 'open']);
  } finally { gate.release(); }
  const late = await delayed;

  assert.equal(late.status, 200, JSON.stringify(late.json));
  assert.deepEqual([late.json.session.id, late.json.session.state], [request.sessionId, 'open'], 'the waiting copy reports the check that was started');
  assert.deepEqual(outcomes(db, request.switchId), { accepted: 1, refused: 0 }, 'one outcome, not both');
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE stage = 'mastery'"), 1, 'one check, one try');
  assert.equal((await f.lesson()).check.triesToday, 1);
  const again = await post(f.student, '/api/student/sessions', request);
  assert.deepEqual([again.status, again.json.session.id], [200, request.sessionId]);
}));

test('S0-F1 re-audit: a "nothing to do" answer still waiting to be recorded gives way to a recorded refusal', () => withFamily(async (db, f) => {
  const { sid: learn } = await learnOpen(f);
  const check = (await f.start('mastery', { switchId: randomUUID(), setAside: learn })).json.session.id;
  // "Keep going" on the check from a screen that names the wrong open work.
  const keepGoing = { sessionId: check, packId: PACK, stage: 'mastery', switchId: randomUUID(), setAside: randomUUID() };
  // Copy 1: the check is open, so there is nothing to do; it pauses before recording that.
  const { gate, slow } = slowWrite(db, f.student, (sql) => sql.includes('INTO session_switch (') && sql.includes('NOT EXISTS'));
  const delayed = post(slow, '/api/student/sessions', keepGoing);
  await waitForGate(gate);
  try {
    assert.equal((await post(f.student, '/api/student/sessions', { sessionId: learn, packId: PACK, stage: 'learn', switchId: randomUUID(), setAside: check })).status, 200);
    // Copy 2: Learn is open and the request does not name it, so it is refused.
    assert.equal((await post(f.student, '/api/student/sessions', keepGoing)).status, 409);
  } finally { gate.release(); }
  const late = await delayed;

  assert.equal(late.status, 409, JSON.stringify(late.json));
  assert.deepEqual(outcomes(db, keepGoing.switchId), { accepted: 0, refused: 1 });
  assert.deepEqual({ ...rowOf(db, learn) }, { status: 'in-progress', set_aside: 0 });
  assert.deepEqual({ ...rowOf(db, check) }, { status: 'in-progress', set_aside: 1 });
}));

test('S0-F1 re-audit: the database itself gives a switch id one outcome, in either order', () => withFamily(async (db, f) => {
  const { sid } = await learnOpen(f);
  const run = (sql, ...args) => db.sqlite.prepare(sql).run(...args);
  const owner = [f.familyId, f.student.childId];
  run("INSERT INTO session_switch_refused (family_id, child_id, id, pack_id, created_at) VALUES (?, ?, 'first-refused', ?, 1)", ...owner, PACK);
  assert.throws(() => run("INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied) VALUES (?, ?, 'first-refused', ?, NULL, ?, 1, 1)", ...owner, PACK, sid), /switch outcome constraint/);
  run("INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied) VALUES (?, ?, 'first-accepted', ?, NULL, ?, 1, 1)", ...owner, PACK, sid);
  run("INSERT INTO session_switch_refused (family_id, child_id, id, pack_id, created_at) VALUES (?, ?, 'first-accepted', ?, 1)", ...owner, PACK);
  assert.deepEqual(outcomes(db, 'first-refused'), { accepted: 0, refused: 1 });
  assert.deepEqual(outcomes(db, 'first-accepted'), { accepted: 1, refused: 0 });
}));
