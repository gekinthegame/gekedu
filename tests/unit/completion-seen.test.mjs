// The server's side of the answer-queue repair (docs/ANSWER_QUEUE_REPAIR.md, deliverables 7 and 7b;
// checks Q11, Q11b, Q12 and the server half of Q18i).
//
// A "finished" may name how many answers the server held when it was sent (`seen`). The session is
// then completed only if that is still the number. An attempt id sent again is the same attempt
// only if its session, item and stored value are the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';
import { directFamily, right, wrong, PACK } from '../helpers/lesson-family.mjs';
import { canonical, sameStoredValue } from '../../api/src/canonical.js';

const rows = (db, sql, ...args) => db.sqlite.prepare(sql).all(...args);
const statusOf = (db, sid) => rows(db, 'SELECT status FROM learning_session WHERE id = ?', sid)[0].status;
const attemptRows = (db, sid) => rows(db, 'SELECT * FROM attempt WHERE session_id = ? ORDER BY rowid', sid);

/** A family with the Guided step started. `answered` of its questions have a first try. */
async function guided(db, answered) {
  const f = await directFamily(db);
  await f.play('learn');
  const started = await f.start('guided');
  assert.equal(started.status, 200, JSON.stringify(started.json));
  const sid = started.json.session.id;
  const { items } = await f.detail(sid);
  const counts = [];
  for (const item of items.slice(0, answered ?? items.length)) {
    const res = await f.send(sid, item.itemId, right(item));
    assert.equal(res.status, 200, JSON.stringify(res.json));
    counts.push(res.json.attempts);
  }
  const finish = (body, who = f.student) => who.post(`/api/student/sessions/${sid}/complete`, body);
  return { ...f, sid, items, counts, finish };
}

/** A second client for the same signed-in child, whose database calls can be paused. */
function sameChild(student, db) {
  const other = new DirectBrowser(db);
  other.cookies = student.cookies; other.as = student.as; other.childId = student.childId;
  return other;
}

const withDb = (run) => async () => {
  const db = memoryDatabase();
  try { await run(db); } finally { db.close(); }
};

test('every stored answer reports how many answers the session now holds', withDb(async (db) => {
  const { counts, items } = await guided(db);
  assert.deepEqual(counts, items.map((_, i) => i + 1));
}));

test('the count is each child\'s own: a sibling\'s answers under the same session id are never counted', withDb(async (db) => {
  const f = await directFamily(db, null, { children: ['Firstchild', 'Secondchild'] });
  const [one, two] = [f.student, await f.ownComputer(f.children[1])];
  const sid = randomUUID();
  const started = [];
  for (const who of [one, two]) started.push(await who.post('/api/student/sessions', { sessionId: sid, packId: PACK, stage: 'learn' }));
  assert.deepEqual(started.map((r) => [r.status, r.json.session.id]), [[200, sid], [200, sid]]);
  const { items } = started[0].json;
  const answer = (who, item) => who.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId: item.id, answer: { seen: true } });
  // The sibling answers two screens first; then the first child answers all four.
  assert.deepEqual([(await answer(two, items[0])).json.attempts, (await answer(two, items[1])).json.attempts], [1, 2]);
  const counts = [];
  for (const item of items) counts.push((await answer(one, item)).json.attempts);
  assert.deepEqual(counts, [1, 2, 3, 4], 'the first child\'s count starts at one');
  const early = await two.post(`/api/student/sessions/${sid}/complete`, { seen: 2 });
  assert.deepEqual([early.status, early.json.error, early.json.attempts], [409, 'stage_incomplete', 2]);
  const stale = await one.post(`/api/student/sessions/${sid}/complete`, { seen: 3 });
  assert.deepEqual([stale.status, stale.json.error, stale.json.attempts], [409, 'session_changed', 4]);
  const done = await one.post(`/api/student/sessions/${sid}/complete`, { seen: 4 });
  assert.deepEqual([done.status, done.json.completed], [200, true], 'four is the first child\'s count, whatever the sibling holds');
  assert.equal((await answer(two, items[2])).json.attempts, 3, 'the sibling\'s step goes on');
}));

test('Q11b: a "finished" with the right count completes the step', withDb(async (db) => {
  const { finish, items, sid } = await guided(db);
  const done = await finish({ seen: items.length });
  assert.deepEqual([done.status, done.json.completed], [200, true]);
  assert.equal(statusOf(db, sid), 'completed');
}));

test('Q11b: a "finished" with a wrong count is refused as session_changed and changes nothing', withDb(async (db) => {
  const { finish, items, sid } = await guided(db);
  const before = JSON.stringify(rows(db, 'SELECT * FROM learning_session WHERE id = ?', sid));
  for (const seen of [0, items.length - 1, items.length + 1]) {
    const res = await finish({ seen });
    assert.deepEqual([res.status, res.json.error, res.json.attempts], [409, 'session_changed', items.length], `seen ${seen}`);
  }
  assert.equal(JSON.stringify(rows(db, 'SELECT * FROM learning_session WHERE id = ?', sid)), before, 'the session row is untouched');
  assert.equal(rows(db, 'SELECT 1 FROM activity_log WHERE session_id = ?', sid).length, 0);
  assert.equal((await finish({ seen: items.length })).status, 200, 'the right count then completes it');
}));

test('Q11b: a missing first try is stage_incomplete, with the count, whatever was seen', withDb(async (db) => {
  const { finish, items, sid } = await guided(db, 2);
  for (const seen of [2, 0, 7]) {
    const res = await finish({ seen });
    assert.deepEqual([res.status, res.json.error, res.json.missing, res.json.attempts], [409, 'stage_incomplete', items.length - 2, 2], `seen ${seen}`);
  }
  assert.equal(statusOf(db, sid), 'in-progress');
}));

test('Q11b: a completed step returns the committed result whatever count is named', withDb(async (db) => {
  const { finish, items } = await guided(db);
  const done = await finish({ seen: items.length });
  for (const body of [{ seen: 0 }, { seen: items.length + 5 }, {}]) assert.deepEqual((await finish(body)).json, done.json);
}));

test('Q11b control: a "finished" without a count is handled as before', withDb(async (db) => {
  const { finish, items, sid, send } = await guided(db, 2);
  const early = await finish({});
  assert.deepEqual([early.status, early.json.error, early.json.missing], [409, 'stage_incomplete', items.length - 2]);
  for (const item of items.slice(2)) await send(sid, item.itemId, right(item));
  await send(sid, items[0].itemId, right(items[0]));
  assert.equal((await finish({})).status, 200, 'no count: extra tries do not matter');
}));

test('Q11b: a count that is not a whole number from 0 up is refused as invalid', withDb(async (db) => {
  const { finish, sid } = await guided(db);
  for (const seen of [-1, 1.5, '4', null, true, [4], Number.MAX_SAFE_INTEGER + 2]) {
    const res = await finish({ seen });
    assert.deepEqual([res.status, res.json.error], [400, 'invalid_request'], JSON.stringify(seen));
  }
  assert.equal(statusOf(db, sid), 'in-progress');
}));

test('Q11b: an answer stored while a "finished" is about to be written makes it out of date', withDb(async (db) => {
  const { finish, items, sid, send, student } = await guided(db);
  const gate = gatedDatabase(db, (statements) => statements[0].sql.includes("SET status = 'completed'"));
  const pending = finish({ seen: items.length }, sameChild(student, gate.db));
  await waitForGate(gate);
  const retry = await send(sid, items[0].itemId, wrong(items[0]));
  assert.deepEqual([retry.status, retry.json.attempts], [200, items.length + 1]);
  gate.release();
  const res = await pending;
  assert.deepEqual([res.status, res.json.error, res.json.attempts], [409, 'session_changed', items.length + 1]);
  assert.equal(statusOf(db, sid), 'in-progress', 'the retry is not shut into a finished step it was not counted in');
  assert.equal((await finish({ seen: items.length + 1 })).status, 200);
}));

test('Q11b: an answer and a "finished" released together, many times: a completed step never holds an uncounted answer', async () => {
  for (let round = 0; round < 12; round += 1) {
    await withDb(async (db) => {
      const { items, sid, student } = await guided(db);
      const extra = { attemptId: randomUUID(), itemId: items[0].itemId, answer: wrong(items[0]) };
      const calls = [
        () => student.post(`/api/student/sessions/${sid}/complete`, { seen: items.length }),
        () => student.post(`/api/student/sessions/${sid}/attempts`, extra),
      ];
      if (round % 2) calls.reverse();
      const results = await Promise.all(calls.map((call) => call()));
      const [done, answer] = round % 2 ? [results[1], results[0]] : results;
      const held = attemptRows(db, sid).length;
      if (statusOf(db, sid) === 'completed') {
        assert.equal(held, items.length, `round ${round}: completed with exactly the answers that were counted`);
        assert.deepEqual([answer.status, answer.json.error], [409, 'session_completed']);
      } else {
        assert.deepEqual([done.status, done.json.error, held], [409, 'session_changed', items.length + 1], `round ${round}`);
        assert.equal(answer.status, 200);
        assert.equal((await student.post(`/api/student/sessions/${sid}/complete`, { seen: held })).status, 200);
      }
    })();
  }
});

test('Q18i, server half: a duplicate "finished" paused before its decision cannot complete a step that has moved on', withDb(async (db) => {
  const { finish, items, sid, send, student } = await guided(db, 1);
  // The second copy of the request stops before it reads the first tries.
  let reached; let release; let armed = true;
  const stopped = new Promise((r) => { reached = r; });
  const released = new Promise((r) => { release = r; });
  const slowDb = {
    batch: (statements) => db.batch(statements),
    prepare: (sql) => {
      const prepared = db.prepare(sql);
      if (!sql.includes('SELECT item_id, correct FROM attempt')) return prepared;
      return { bind: (...args) => { const bound = prepared.bind(...args); return { first: () => bound.first(), run: () => bound.run(), all: async () => { if (armed) { armed = false; reached(); await released; } return bound.all(); } }; } };
    },
  };
  const paused = finish({ seen: 1 }, sameChild(student, slowDb));
  await stopped;
  const first = await finish({ seen: 1 });
  assert.deepEqual([first.status, first.json.error], [409, 'stage_incomplete']);
  for (const item of items.slice(1)) assert.equal((await send(sid, item.itemId, right(item))).status, 200);
  release();
  const late = await paused;
  assert.deepEqual([late.status, late.json.error, late.json.attempts], [409, 'session_changed', items.length]);
  assert.equal(statusOf(db, sid), 'in-progress');
  const retry = await send(sid, items[0].itemId, right(items[0]));
  assert.deepEqual([retry.status, retry.json.tryNumber], [200, 2], 'the retry is stored, once');
  assert.equal((await finish({ seen: items.length + 1 })).status, 200);
  assert.equal(attemptRows(db, sid).length, items.length + 1);
}));

test('Q11: the same attempt id and value three times, after completion and while the lesson file is missing: one row, same outcome', withDb(async (db) => {
  const { finish, items, sid, student } = await guided(db, 0);
  const body = { attemptId: randomUUID(), itemId: items[0].itemId, answer: right(items[0]), clientAt: 1000 };
  const post = (b) => student.post(`/api/student/sessions/${sid}/attempts`, b);
  const outcome = (res) => [res.status, res.json.saved, res.json.attemptId, res.json.tryNumber, res.json.correct];
  const once = await post(body);
  assert.equal(once.status, 200);
  for (const item of items.slice(1)) await post({ attemptId: randomUUID(), itemId: item.itemId, answer: right(item) });
  const row = JSON.stringify(rows(db, 'SELECT * FROM attempt WHERE id = ?', body.attemptId));

  // While the lesson's stored text does not match what the session was pinned to.
  const pinned = rows(db, 'SELECT pack_sha256 FROM learning_session WHERE id = ?', sid)[0].pack_sha256;
  db.sqlite.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run('0'.repeat(64), sid);
  const fresh = await post({ attemptId: randomUUID(), itemId: items[1].itemId, answer: right(items[1]) });
  assert.deepEqual([fresh.status, fresh.json.error], [409, 'content_unavailable'], 'a new answer waits for the lesson');
  assert.deepEqual(outcome(await post({ ...body, clientAt: 2000 })), outcome(once), 'a repeated one needs no lesson file');
  const other = await post({ ...body, answer: wrong(items[0]) });
  assert.deepEqual([other.status, other.json.error], [409, 'attempt_id_conflict'], 'nor does a conflicting one');
  db.sqlite.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run(pinned, sid);

  assert.equal((await finish({ seen: items.length })).status, 200);
  const after = await post(body);
  assert.deepEqual(outcome(after), outcome(once));
  assert.equal(after.json.sessionState, 'completed');
  assert.equal(JSON.stringify(rows(db, 'SELECT * FROM attempt WHERE id = ?', body.attemptId)), row, 'one row, unchanged');
  assert.equal(attemptRows(db, sid).length, items.length);
}));

test('Q12: the same id with another value or item is a conflict and the first row is unchanged', withDb(async (db) => {
  const { items, sid, student } = await guided(db, 0);
  const item = items.find((i) => i.type === 'choice') ?? items[0];
  const key = Object.keys(right(item))[0];
  const body = { attemptId: randomUUID(), itemId: item.itemId, answer: right(item), clientAt: 1000 };
  const post = (b) => student.post(`/api/student/sessions/${sid}/attempts`, b);
  const once = await post(body);
  const row = JSON.stringify(rows(db, 'SELECT * FROM attempt WHERE id = ?', body.attemptId));

  for (const changed of [{ answer: wrong(item) }, { answer: {} }, { answer: 'x' }, { answer: { [key]: String(right(item)[key]) } }, { itemId: items.find((i) => i !== item).itemId }]) {
    const res = await post({ ...body, ...changed });
    assert.deepEqual([res.status, res.json.error], [409, 'attempt_id_conflict'], JSON.stringify(changed));
  }
  // The same value with other keys around it in either order, or another device time, is the same attempt.
  for (const same of [{ clientAt: 99 }, { answer: { aa: 1, ...right(item) } }, { answer: { ...right(item), aa: 1 } }]) {
    const res = await post({ ...body, ...same });
    assert.deepEqual([res.status, res.json.tryNumber, res.json.attemptId], [200, once.json.tryNumber, once.json.attemptId], JSON.stringify(same));
  }
  assert.equal(JSON.stringify(rows(db, 'SELECT * FROM attempt WHERE id = ?', body.attemptId)), row);
  assert.equal(attemptRows(db, sid).length, 1);
}));

test('Q12: the canonical form does not depend on the order of keys', () => {
  assert.equal(canonical({ b: [1, { d: 2, c: 3 }], a: 'x' }), canonical({ a: 'x', b: [1, { c: 3, d: 2 }] }));
  assert.notEqual(canonical({ a: 1 }), canonical({ a: '1' }));
  assert.notEqual(canonical([1, 2]), canonical([2, 1]));
  assert.equal(sameStoredValue({ value: 12 }, { value: 12, extra: true }), true);
  assert.equal(sameStoredValue({ value: 12 }, { value: 13 }), false);
  assert.equal(sameStoredValue({ value: 12 }, {}), false);
  assert.equal(sameStoredValue({ value: 12 }, null), false);
  assert.equal(sameStoredValue({ value: 12 }, [12]), false);
});
