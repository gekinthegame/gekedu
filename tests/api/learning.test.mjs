// Phase 2a over real HTTP: the parent's pack studio, the lesson stages, server grading, atomic
// completion, the two-day mastery rule, and spaced review (docs/PHASE_2A.md checks C2–C10, C13–C16;
// audit checks A1, A2 grading, A3, A8).
//
// One server, one synthetic family. The tests run in order and build on each other, the way a real
// lesson does over several days; the server's clock is moved with the test control file.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { runServer } from '../helpers/server.mjs';
import { Browser, setupFamily, parentLogin, approveAndSetPictures, studentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

const PACK = 'math/MA.2.NSO.1.1';
const P = encodeURIComponent(PACK);
const DAY = 24 * 3600 * 1000;
const passkey = new SoftAuthenticator();
let server;
let laptop;   // the approved device; carries the device cookie
let parent;
let student;
let recoveryCode;
let offset = 0;

before(async () => {
  server = await runServer();
  laptop = new Browser(server);
  recoveryCode = await setupFamily(laptop, passkey);
  await approveAndSetPictures(laptop, 'Family laptop');
  await laptop.post('/api/logout');
  await signIn();
});
after(async () => { await server.stop(); });

/** Fresh parent and student sessions (sessions end when the test moves the clock by days). */
async function signIn() {
  parent = new Browser(server);
  assert.equal((await parentLogin(parent, passkey)).status, 200);
  student = new Browser(server);
  student.cookies.set('gek_d', laptop.cookies.get('gek_d'));
  student.childId = laptop.childId;
  assert.equal((await studentLogin(student, laptop.childId)).status, 200);
}
async function goToDay(n, extra = {}) {
  offset = n * DAY;
  server.setControl({ clockOffsetMs: offset, ...extra });
  await signIn();
}
const failNext = (failSql) => server.setControl({ clockOffsetMs: offset, failSql, failTimes: 1 });

const lesson = async (who = student) => {
  const res = await who.get('/api/student/today');
  assert.equal(res.status, 200, 'the signed-in child can read their lessons');
  return res.json.lessons.find((l) => l.packId === PACK);
};
const overview = async () => {
  const res = await parent.get('/api/parent/learning');
  assert.equal(res.status, 200, 'the parent can read their own learning record');
  return res.json;
};
const firstLesson = async () => {
  const state = (await overview()).lessons[0];
  assert.ok(state, "the parent's approved lesson remains in their learning record");
  return state;
};
const detail = async (sid) => {
  const res = await parent.get(`/api/parent/learning/sessions/${sid}`);
  assert.equal(res.status, 200, 'the parent can inspect their own session');
  return res.json;
};
const start = (stage, who = student, sessionId = randomUUID()) => who.post('/api/student/sessions', { sessionId, packId: PACK, stage });
const send = (sid, itemId, answer, extra = {}) => student.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId, answer, clientAt: Date.now(), ...extra });
const complete = (sid, body = {}) => student.post(`/api/student/sessions/${sid}/complete`, body);
const right = (item) => (item.type === 'choice' ? { index: item.answer.index } : item.type === 'number-entry' ? { value: item.answer.equals } : { seen: true });
const wrong = (item) => (item.type === 'choice' ? { index: (item.answer.index + 1) % item.options.length } : { value: item.answer.equals + 1 });

/** Start a stage, answer every question (the first `wrongCount` wrongly), and complete it. */
async function play(stage, { wrongCount = 0, finish = true } = {}) {
  const started = await start(stage);
  assert.equal(started.status, 200, JSON.stringify(started.json));
  const sid = started.json.session.id;
  // The approved answers come from the parent's view; the student's mastery payload has none.
  const { items } = await detail(sid);
  for (const [i, item] of items.entries()) {
    const res = await send(sid, item.itemId, i < wrongCount ? wrong(item) : right(item));
    assert.equal(res.status, 200, JSON.stringify(res.json));
  }
  const done = finish ? await complete(sid) : null;
  if (finish) assert.equal(done.status, 200, JSON.stringify(done.json));
  return { sid, items, started: started.json, done: done?.json };
}

// ---- C13 / A3: a family's lessons are the parent's alone ---------------------------------------------
const approveBody = (sha256, requestId = randomUUID()) => ({ requestId, items: [{ packId: PACK, version: 1, sha256, childIds: [laptop.childId] }] });
const lessonPath = (action) => `/api/parent/children/${laptop.childId}/lessons/${P}/1/${action}`;

test('only the signed-in parent can list, preview, approve, stop, or bring back lessons', async () => {
  const mine = await parent.get('/api/parent/packs');
  assert.equal(mine.status, 200);
  assert.deepEqual(mine.json.packs, [], 'a family has taken nothing until its parent approves');
  const list = await parent.get('/api/parent/library');
  assert.equal(list.status, 200);
  const released = list.json.packs.find((p) => p.packId === PACK);
  assert.ok(released, 'the released lesson is offered to the family');
  assert.equal(JSON.stringify(list.json).includes('stages'), false, 'the list carries no lesson text');

  const routes = [
    ['GET', '/api/parent/packs'], ['GET', `/api/parent/packs/${P}/1`], ['GET', '/api/parent/library'], ['GET', `/api/parent/library/${P}/1`],
    ['POST', '/api/parent/lessons/approve', approveBody(released.sha256)], ['POST', lessonPath('stop'), {}], ['POST', lessonPath('bring-back'), {}],
    ['GET', '/api/parent/learning'], ['GET', `/api/parent/learning/sessions/${randomUUID()}`],
  ];
  const recovery = new Browser(server);
  assert.equal((await recovery.post('/api/parent/recover', { recoveryCode })).status, 200);
  for (const [who, client, status] of [['anonymous', new Browser(server), 401], ['student', student, 403], ['recovery session', recovery, 403]]) {
    for (const [method, path, body] of routes) {
      const res = await client.request(method, path, body);
      assert.equal(res.status, status, `${who} ${method} ${path}`);
      assert.equal(JSON.stringify(res.json).includes('stages'), false, `${who} ${method} ${path} leaked pack content`);
    }
  }
  // A signed-in parent still cannot approve from another origin, or with no Origin at all.
  for (const origin of ['https://evil.example', null]) {
    const forged = new Browser(server, { origin });
    forged.cookies = parent.cookies; forged.as = parent.as; forged.childId = parent.childId;
    assert.equal((await forged.post('/api/parent/lessons/approve', approveBody(released.sha256))).status, 403, String(origin));
  }
  assert.deepEqual((await parent.get('/api/parent/packs')).json.packs, [], 'nothing above approved anything');
});

test('a released lesson reaches no child until their parent approves it, and cannot be started (L1)', async () => {
  assert.equal(await lesson(), undefined);
  const res = await start('learn');
  assert.equal(res.status, 409);
  assert.equal(res.json.error, 'stage_not_available');
  assert.equal(JSON.stringify(res.json).includes('expanded form'), false);
});

test('approval names the exact text the parent previewed, and happens once (L3)', async () => {
  const preview = await parent.get(`/api/parent/library/${P}/1`);
  assert.equal(preview.status, 200);
  assert.equal(preview.json.preview.mastery.items.length, 10);
  assert.equal(preview.json.preview.mastery.passPercent, 80);
  assert.ok(preview.json.preview.guided.items.every((i) => i.answer), 'the parent preview shows answers');
  const sha = preview.json.pack.sha256;

  assert.equal((await parent.post('/api/parent/lessons/approve', { requestId: randomUUID(), items: [{ packId: PACK, version: 1, childIds: [laptop.childId] }] })).status, 400, 'an approval must name a hash');
  const stale = await parent.post('/api/parent/lessons/approve', approveBody('f'.repeat(64)));
  assert.equal(stale.status, 409);
  assert.equal(stale.json.error, 'changed_since_preview');
  assert.equal((await parent.post('/api/parent/lessons/approve', { requestId: randomUUID(), items: [{ packId: PACK, version: 9, sha256: sha, childIds: [laptop.childId] }] })).status, 404);
  assert.deepEqual((await parent.get('/api/parent/packs')).json.packs, [], 'none of the refused requests wrote anything');

  const requestId = randomUUID();
  const ok = await parent.post('/api/parent/lessons/approve', approveBody(sha, requestId));
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.deepEqual([ok.json.approved, ok.json.repeated], [1, false]);
  // The same request again, and a fresh request for the same child and lesson, change nothing.
  assert.equal((await parent.post('/api/parent/lessons/approve', approveBody(sha, requestId))).json.repeated, true);
  assert.equal((await parent.post('/api/parent/lessons/approve', approveBody(sha))).status, 200);
  assert.equal((await parent.get('/api/parent/audit')).json.events.filter((e) => e.event === 'lesson_approved').length, 1, 'one approval, one audit entry');
  const [taken] = (await parent.get('/api/parent/packs')).json.packs;
  assert.deepEqual([taken.state, taken.source, taken.children], ['approved', 'library', [{ id: laptop.childId, state: 'approved' }]]);
  assert.equal((await parent.get('/api/parent/library')).json.packs.find((p) => p.packId === PACK), undefined, 'a lesson the family has taken is not offered again as new');

  const now = await lesson();
  assert.equal(now.title, 'Read and write numbers to 1,000');
  assert.deepEqual([now.action, now.stage, now.mastered, now.passDays], ['start', 'learn', false, 0]);
});

// ---- the teaching stages -------------------------------------------------------------------------
// Changed in Phase 2b slice 0: the mastery check is no longer part of this order. It can be started
// at any time (tests/api/open-check.test.mjs); only the lesson's own steps go in order.
test("the lesson's steps are taken in order; Learn completes and is logged with its date", async () => {
  for (const stage of ['guided', 'practice', 'review']) assert.equal((await start(stage)).status, 409, stage);
  assert.equal((await start('nonsense')).status, 400);
  assert.equal((await student.post('/api/student/sessions', { sessionId: 'not-a-uuid', packId: PACK, stage: 'learn' })).status, 400);

  const { sid, started, done } = await play('learn');
  assert.equal(started.session.title, 'Read and write numbers to 1,000');
  assert.equal(started.items.length, 4);
  assert.equal(started.session.assessment, false);
  assert.deepEqual(done.next.stage, 'guided');
  const log = (await overview()).activityLog;
  assert.equal(log.length, 1);
  assert.equal(log[0].sessionId, sid);
  assert.match(log[0].schoolDay, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(log[0].title, 'Read and write numbers to 1,000');
  assert.match(log[0].summary, /^Learn: 4 screens/);
});

test('wrong, then retry, then correct: every answer is kept and the first try is the score (C9, A8)', async () => {
  const begin = await start('guided');
  assert.equal(begin.status, 200, 'guided must start for the child with that approved lesson');
  const started = begin.json;
  const sid = started.session.id;
  const items = started.items;
  assert.ok(items.every((i) => i.answer && i.hint), 'teaching stages carry answers and hints for feedback');

  const first = items[0];
  const miss = await send(sid, first.id, wrong(first), { correct: true });
  assert.deepEqual([miss.json.tryNumber, miss.json.correct], [1, false], 'a forged correct:true is ignored');
  const retry = await send(sid, first.id, right(first));
  assert.deepEqual([retry.json.tryNumber, retry.json.correct], [2, true]);

  // Sending the very same attempt again (lost reply, offline queue) stores nothing new.
  const attemptId = randomUUID();
  const body = { attemptId, itemId: items[1].id, answer: right(items[1]), clientAt: Date.now() };
  const once = await student.post(`/api/student/sessions/${sid}/attempts`, body);
  const twice = await student.post(`/api/student/sessions/${sid}/attempts`, body);
  assert.deepEqual(twice.json, once.json);
  assert.equal((await student.post(`/api/student/sessions/${sid}/attempts`, { ...body, itemId: items[2].id })).status, 409, 'an attempt id cannot be reused for another item');

  // Two different answers to one question arriving together are tries 1 and 2, never both "first".
  const both = await Promise.all([send(sid, items[2].id, wrong(items[2])), send(sid, items[2].id, right(items[2]))]);
  assert.deepEqual(both.map((r) => r.json.tryNumber).sort(), [1, 2]);

  // Stop here and come back: the same session, with everything answered so far (C10).
  const resumed = await student.get(`/api/student/sessions/${sid}`);
  assert.equal(resumed.json.attempts.length, 5);
  const again = await start('guided');
  assert.equal(again.json.session.id, sid, 'starting again continues the same work, it does not restart');
  assert.equal(again.json.resumed, true);
  assert.equal(again.json.attempts.length, 5);
  assert.deepEqual((await lesson()).action, 'resume');
  // A completion with questions still unanswered is refused.
  const early = await complete(sid);
  assert.equal(early.status, 409);
  assert.deepEqual([early.json.error, early.json.missing], ['stage_incomplete', 2]);

  for (const item of items.slice(3)) await send(sid, item.id, right(item));
  const done = await complete(sid);
  assert.equal(done.status, 200);

  const record = await detail(sid);
  const forFirst = record.attempts.filter((a) => a.itemId === first.id);
  assert.deepEqual(forFirst.map((a) => [a.tryNumber, a.correct, a.scoreBearing, a.assisted]), [[1, false, true, false], [2, true, false, true]]);
  assert.equal(record.attempts.length, 7);
  // First tries: item 1 wrong, item 3 either way (raced), the other three right.
  assert.equal(record.session.required, 5);
  assert.equal(record.session.firstTryCorrect, record.attempts.filter((a) => a.tryNumber === 1 && a.correct).length);
  assert.ok(record.session.firstTryCorrect <= 4, 'the corrected retry did not raise the first-try score');
});

test('completing twice, or many times at once, gives one result and one log entry (C7, A1)', async () => {
  const { sid } = await play('practice', { finish: false });
  const results = await Promise.all(Array.from({ length: 6 }, () => complete(sid)));
  assert.ok(results.every((r) => r.status === 200), JSON.stringify(results.map((r) => r.json)));
  assert.equal(new Set(results.map((r) => JSON.stringify(r.json))).size, 1, 'every reply describes the same committed result');
  assert.deepEqual((await complete(sid)).json, results[0].json);
  const log = (await overview()).activityLog.filter((e) => e.sessionId === sid);
  assert.equal(log.length, 1);
  assert.equal((await send(sid, 'g0.0', { value: 1 })).status, 409, 'nothing can be added after completion');
});

// ---- C2, C3, C16 / A2: the mastery check cannot be gamed ------------------------------------------
test('a mastery check reveals nothing, and forged or malformed work cannot pass it', async () => {
  const begin = await start('mastery');
  assert.equal(begin.status, 200, 'mastery must start for the child with that approved lesson');
  const started = begin.json;
  const sid = started.session.id;
  assert.equal(started.session.assessment, true);
  assert.equal(started.items.length, 10);
  for (const item of started.items) {
    assert.equal('answer' in item, false, 'no answer in the mastery payload');
    assert.equal('hint' in item, false, 'no hint in the mastery payload');
    assert.equal('generator' in item, false);
  }
  const { items } = await detail(sid);

  // Unknown item, an item from another stage, another session's id, malformed answers.
  assert.equal((await send(sid, 'no-such-item', { value: 1 })).status, 422);
  assert.equal((await send(sid, 'guided-expanded', { value: 234 })).status, 422, 'a guided question is not part of this check');
  assert.equal((await send(randomUUID(), items[0].itemId, right(items[0]))).status, 404);
  for (const bad of [null, 'x', {}, { value: '5' }, { index: 99 }, { value: 1.5 }, { correct: true }]) {
    assert.equal((await send(sid, items[0].itemId, bad)).status, items[0].type === 'choice' && bad?.index === 99 ? 422 : 422, JSON.stringify(bad));
  }

  // Every answer wrong, each one claiming to be correct.
  for (const item of items) {
    const res = await send(sid, item.itemId, wrong(item), { correct: true, scoreBearing: true, tryNumber: 1 });
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.json).sort(), ['attemptId', 'attempts', 'saved', 'sessionState', 'tryNumber'], 'the reply does not say whether it was right');
    assert.equal(res.json.sessionState, 'open');
  }
  // Answering again correctly is kept as a later try and does not change the score.
  for (const item of items) assert.equal((await send(sid, item.itemId, right(item))).json.tryNumber, 2);
  assert.equal(JSON.stringify((await student.get(`/api/student/sessions/${sid}`)).json).includes('"correct"'), false);

  // Client-supplied results are ignored at completion too.
  const done = await complete(sid, { passed: true, percent: 100, firstTryCorrect: 10, title: 'Forged', passPercent: 0 });
  assert.equal(done.status, 200);
  assert.equal(done.json.passed, false);
  assert.equal(done.json.counted, false);
  assert.deepEqual([done.json.next.action, done.json.next.stage], ['start', 'practice'], 'after a failed check, more practice is suggested');
  // Changed in Phase 2b slice 0: the check is also still on offer (one of today's two tries is left).
  assert.deepEqual([done.json.next.check.action, done.json.next.check.triesLeft], ['start', 1]);
  const record = await detail(sid);
  assert.deepEqual([record.session.percent, record.session.firstTryCorrect, record.session.passed], [0, 0, 0]);
  assert.equal(record.session.title, 'Read and write numbers to 1,000');
  const state = await overview();
  assert.equal(state.lessons[0].passDays, 0);
  assert.equal(state.lessons[0].mastered, false);
  assert.match(state.activityLog[0].summary, /Mastery check: 0 of 10 .* not yet passed/);
});

test('a short check, or one padded with repeats of the same question, cannot be completed', async () => {
  await play('practice');
  const begin = await start('mastery');
  assert.equal(begin.status, 200, 'mastery must start for the child with that approved lesson');
  const started = begin.json;
  const sid = started.session.id;
  const { items } = await detail(sid);
  // Nine distinct questions answered correctly, and the ninth answered twice more.
  for (const item of items.slice(0, 9)) await send(sid, item.itemId, right(item));
  await send(sid, items[8].itemId, right(items[8]));
  await send(sid, items[8].itemId, right(items[8]));
  const short = await complete(sid);
  assert.equal(short.status, 409);
  assert.deepEqual([short.json.error, short.json.missing, short.json.required], ['stage_incomplete', 1, 10]);
  assert.equal((await lesson()).action, 'resume');
  assert.equal((await firstLesson()).passDays, 0);

  // Finishing it properly: 9 of 10 first tries right is 90%, a pass, and counts for today.
  await send(sid, items[9].itemId, wrong(items[9]));
  const done = (await complete(sid)).json;
  assert.deepEqual([done.passed, done.counted], [true, true]);
  assert.deepEqual([done.next.action, done.next.reason], ['wait', 'next-check-another-day']);
});

// ---- C8: two different school days ---------------------------------------------------------------
test('one passed check is not mastery, and a second check cannot be taken the same day', async () => {
  const state = await firstLesson();
  assert.deepEqual([state.passDays, state.mastered], [1, false]);
  for (const stage of ['mastery', 'review']) assert.equal((await start(stage)).status, 409, stage);
  // Changed in Phase 2b slice 0: after a pass the lesson's steps are optional and stay available.
  assert.equal(state.lesson.optional, true);
  assert.deepEqual(state.lesson.steps.map((step) => step.startable), [true, true, true]);
});

test('a second pass that lands on the same school day is kept but does not count (C8)', async () => {
  await goToDay(1);
  const { sid } = await play('mastery', { finish: false });
  // The check was started on day 1 but is completed while the server's date is day 0 again.
  await goToDay(0);
  const done = (await complete(sid)).json;
  assert.deepEqual([done.passed, done.counted], [true, false]);
  const state = await firstLesson();
  assert.deepEqual([state.passDays, state.mastered, state.masteredDay], [1, false, null]);
  assert.equal(state.review, null);
  assert.equal(state.action, 'wait');
});

// ---- C6 / A1: a failed write leaves nothing half-saved -------------------------------------------
test('a forced failure at any point of completion saves nothing; the retry saves everything once', async () => {
  await goToDay(1);
  const { sid } = await play('mastery', { finish: false });
  const before = await overview();
  const logBefore = before.activityLog.length;

  for (const failSql of ['UPDATE learning_session', 'INSERT INTO mastery_day', 'INSERT INTO mastery (', 'INSERT INTO review_schedule', 'INSERT INTO activity_log']) {
    failNext(failSql);
    const failed = await complete(sid);
    assert.equal(failed.status, 500, failSql);
    const now = await overview();
    const lessonNow = now.lessons[0];
    assert.deepEqual([lessonNow.passDays, lessonNow.mastered, lessonNow.review, lessonNow.action], [1, false, null, 'resume'], `after failing ${failSql}`);
    assert.equal(now.activityLog.length, logBefore, `no log entry after failing ${failSql}`);
    const session = now.sessions.find((s) => s.id === sid);
    assert.deepEqual([session.status, session.completedAt, session.percent, session.passed], ['in-progress', null, null, null], `after failing ${failSql}`);
  }

  const done = await complete(sid);
  assert.equal(done.status, 200);
  assert.deepEqual([done.json.passed, done.json.counted], [true, true]);
  assert.deepEqual((await complete(sid)).json, done.json, 'a repeat describes the committed result');
  const after = await overview();
  const lessonAfter = after.lessons[0];
  assert.deepEqual([lessonAfter.passDays, lessonAfter.mastered], [2, true], 'two different school days earn mastery');
  assert.equal(lessonAfter.passDayList.length, 2);
  assert.notEqual(lessonAfter.passDayList[0].day, lessonAfter.passDayList[1].day);
  assert.equal(after.activityLog.filter((e) => e.sessionId === sid).length, 1);
  assert.equal(after.activityLog.length, logBefore + 1);
  assert.deepEqual(lessonAfter.review.step, 0);
});

// ---- C15: spaced review --------------------------------------------------------------------------
test('reviews come due on schedule; a pass widens the gap, a fail narrows it, mastery stays', async () => {
  const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
  let state = await firstLesson();
  const masteredDay = state.masteredDay;
  assert.equal(state.review.dueDay, addDays(masteredDay, 1));
  assert.deepEqual([state.action, state.reason], ['wait', 'review-not-due']);
  assert.equal((await start('review')).status, 409, 'not before it is due');
  assert.equal((await start('mastery')).status, 409, 'a mastered standard has no more checks');

  await goToDay(2);
  assert.deepEqual([(await lesson()).action, (await lesson()).stage], ['start', 'review']);
  const first = await play('review');
  assert.equal(first.started.items.length, 5);
  assert.equal(first.started.items.some((i) => 'answer' in i || 'hint' in i), false);
  assert.equal(first.done.passed, true);
  state = await firstLesson();
  assert.deepEqual([state.review.step, state.review.dueDay], [1, addDays(masteredDay, 1 + 3)]);

  await goToDay(5);
  const failed = await play('review', { wrongCount: 2 });   // 3 of 5 = 60%
  assert.equal(failed.done.passed, false);
  state = await firstLesson();
  assert.deepEqual([state.review.step, state.review.dueDay], [0, addDays(masteredDay, 4 + 1)]);
  assert.equal(state.mastered, true, 'a failed review does not remove mastery in this phase');
  assert.match((await overview()).activityLog[0].summary, /Review: 3 of 5 .* not yet passed/);
});

// ---- C14: stopping a lesson for a child ------------------------------------------------------------
test('stopping a lesson for a child blocks new sessions but lets started work finish; history stays (L5)', async () => {
  await goToDay(6);
  const open = await start('review');
  assert.equal(open.status, 200);
  const sid = open.json.session.id;
  const sessionsBefore = (await overview()).sessions.length;

  assert.equal((await student.post(lessonPath('stop'), {})).status, 403);
  const stopped = await parent.post(lessonPath('stop'), {});
  assert.equal(stopped.status, 200);
  assert.deepEqual([stopped.json.state, stopped.json.changed, stopped.json.sessionsStillOpen], ['stopped', true, 1]);
  const again = await parent.post(lessonPath('stop'), {});
  assert.deepEqual([again.status, again.json.state, again.json.changed], [200, 'stopped', false], 'stopping twice changes nothing');
  assert.equal((await parent.get('/api/parent/audit')).json.events.filter((e) => e.event === 'lesson_stopped').length, 1);

  // The open session resumes on its pinned version and can be completed.
  assert.deepEqual([(await lesson()).action, (await lesson()).sessionId], ['resume', sid]);
  const { items } = await detail(sid);
  for (const item of items) assert.equal((await send(sid, item.itemId, right(item))).status, 200);
  assert.equal((await complete(sid)).json.passed, true);

  // Nothing new can start, and the lesson is shown as waiting on content, not as missed.
  const state = await lesson();
  assert.deepEqual([state.action, state.reason, state.mastered], ['unavailable', 'waiting-on-content', true]);
  await goToDay(30);
  assert.equal((await start('review')).status, 409);
  const after = await overview();
  assert.equal(after.sessions.length, sessionsBefore, 'every earlier session is still listed');
  assert.equal(after.lessons[0].mastered, true);
  assert.equal((await detail(sid)).attempts.length, 5, 'attempts on the retired version are still inspectable');
});
