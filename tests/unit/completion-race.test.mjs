// Two "finish this stage" requests that truly overlap (audit check A1, docs/PHASE_2A.md C7).
//
// The HTTP tests send completions together, but the local server finishes one request's database
// work before the next begins, so they never interleave. Here request A is paused immediately
// before its atomic write, request B completes the stage in the gap, and A then resumes. A must
// write nothing and must describe B's committed result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';
import { directFamily, PACK } from '../helpers/lesson-family.mjs';

const family = (db) => directFamily(db);

async function playAll(db, parent, student, stage, { finish = true } = {}) {
  const started = await student.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage });
  assert.equal(started.status, 200, JSON.stringify(started.json));
  const sid = started.json.session.id;
  const record = await parent.get(`/api/parent/learning/sessions/${sid}`);
  assert.equal(record.status, 200, 'the parent can inspect the child\'s session before completing it');
  const { items } = record.json;
  for (const item of items) {
    const answer = item.type === 'choice' ? { index: item.answer.index } : item.type === 'number-entry' ? { value: item.answer.equals } : { seen: true };
    assert.equal((await student.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId: item.itemId, answer })).status, 200);
  }
  if (finish) assert.equal((await student.post(`/api/student/sessions/${sid}/complete`, {})).status, 200);
  return sid;
}

const count = (db, sql, ...args) => db.sqlite.prepare(sql).get(...args).n;

for (const stage of ['learn', 'mastery']) {
  test(`overlapping completions of a ${stage} stage: one result, written once`, async () => {
    const db = memoryDatabase();
    try {
      const { parent, student } = await family(db);
      if (stage === 'mastery') for (const earlier of ['learn', 'guided', 'practice']) await playAll(db, parent, student, earlier);
      const sid = await playAll(db, parent, student, stage, { finish: false });

      // Request A stops just before its atomic completion write.
      const gate = gatedDatabase(db, (statements) => statements[0].sql.includes("SET status = 'completed'"));
      const slow = new DirectBrowser(gate.db);
      slow.cookies = student.cookies; slow.as = student.as; slow.childId = student.childId;
      const pendingA = slow.post(`/api/student/sessions/${sid}/complete`, {});
      await waitForGate(gate);
      assert.equal(count(db, "SELECT COUNT(*) AS n FROM learning_session WHERE id = ? AND status = 'completed'", sid), 0);

      // Request B completes the stage in the gap.
      const b = await student.post(`/api/student/sessions/${sid}/complete`, {});
      assert.equal(b.status, 200);
      gate.release();
      const a = await pendingA;

      assert.equal(a.status, 200, JSON.stringify(a.json));
      assert.deepEqual(a.json, b.json, 'the late request describes the result that was already committed');
      assert.equal(count(db, 'SELECT COUNT(*) AS n FROM activity_log WHERE session_id = ?', sid), 1, 'one log entry');
      const token = db.sqlite.prepare('SELECT completion_token AS t FROM learning_session WHERE id = ?').get(sid).t;
      assert.ok(token);
      if (stage === 'mastery') {
        assert.equal(b.json.passed, true);
        assert.equal(count(db, 'SELECT COUNT(*) AS n FROM mastery_day WHERE standard = ?', PACK), 1, 'one counted day');
        assert.equal(count(db, 'SELECT COUNT(*) AS n FROM mastery WHERE standard = ?', PACK), 0, 'one day is not mastery');
      }
      // And a third, ordinary repeat still agrees.
      assert.deepEqual((await student.post(`/api/student/sessions/${sid}/complete`, {})).json, b.json);
    } finally {
      db.close();
    }
  });
}

test('an answer that arrives while the stage is being completed is refused, not lost into a finished stage', async () => {
  const db = memoryDatabase();
  try {
    const { parent, student } = await family(db);
    const sid = await playAll(db, parent, student, 'learn', { finish: false });
    const before = count(db, 'SELECT COUNT(*) AS n FROM attempt WHERE session_id = ?', sid);
    assert.equal((await student.post(`/api/student/sessions/${sid}/complete`, {})).status, 200);
    const late = await student.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId: 'learn-zero', answer: { seen: true } });
    assert.equal(late.status, 409);
    assert.equal(late.json.error, 'session_completed');
    assert.equal(count(db, 'SELECT COUNT(*) AS n FROM attempt WHERE session_id = ?', sid), before);
  } finally {
    db.close();
  }
});
