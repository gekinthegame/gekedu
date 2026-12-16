// The minutes in the parent's activity log count time spent answering, not time away (audit
// finding P2A-2, docs/PHASE_2A.md). Before this, minutes were "completion time minus start time",
// so a stage stopped and finished three hours later was logged as 120 minutes.
//
// These drive the full API handler with a clock the test controls. "Offline" is modelled the way it
// reaches the server: answers carrying their own earlier times, all arriving together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { activeMinutes, IDLE_LIMIT_MS } from '../../api/src/learning.js';
import { memoryDatabase } from '../helpers/direct.mjs';
import { parentLogin } from '../helpers/client.mjs';
import { directFamily, PACK } from '../helpers/lesson-family.mjs';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

/** Start Learn (4 screens), run the scenario, complete, and return the logged minutes. */
async function learnMinutes(scenario) {
  const db = memoryDatabase();
  try {
    const clock = { t: Date.now() };
    const { parent, student, passkey } = await directFamily(db, clock);

    const started = await student.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
    assert.equal(started.status, 200, JSON.stringify(started.json));
    const sid = started.json.session.id;
    const items = started.json.items;
    assert.equal(items.length, 4);
    const t0 = clock.t;
    const seen = async (n, clientAt) => {
      const res = await student.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId: items[n].id, answer: { seen: true }, ...(clientAt === undefined ? {} : { clientAt }) });
      assert.equal(res.status, 200, JSON.stringify(res.json));
    };
    await scenario({ clock, t0, seen });
    const done = await student.post(`/api/student/sessions/${sid}/complete`, {});
    assert.equal(done.status, 200, JSON.stringify(done.json));
    // A repeated completion must not write a second entry or change the minutes.
    clock.t += 2 * HOUR;
    assert.equal((await student.post(`/api/student/sessions/${sid}/complete`, {})).status, 200);
    // The parent comes back hours later, so signs in again (docs/PARENT_IDLE_SIGN_OUT.md).
    assert.equal((await parentLogin(parent, passkey)).status, 200);
    const record = await parent.get('/api/parent/learning');
    assert.equal(record.status, 200, 'the parent can read the completed lesson record');
    const log = record.json.activityLog;
    assert.equal(log.length, 1);
    assert.equal(log[0].sessionId, sid);
    return log[0].minutes;
  } finally {
    db.close();
  }
}

test('steady work is counted: four screens two minutes apart is 8 minutes', async () => {
  assert.equal(await learnMinutes(async ({ clock, seen }) => {
    for (let n = 0; n < 4; n += 1) { clock.t += 2 * MIN; await seen(n, clock.t); }
  }), 8);
});

test('a three-hour pause before any answer is not counted (the audit reproduction)', async () => {
  assert.equal(await learnMinutes(async ({ clock, seen }) => {
    clock.t += 3 * HOUR;
    for (let n = 0; n < 4; n += 1) { clock.t += 2; await seen(n, clock.t); }
    clock.t += 4;
  }), 1);
});

test('"Stop for now" in the middle: the time away is left out, the work on both sides is kept', async () => {
  assert.equal(await learnMinutes(async ({ clock, seen }) => {
    clock.t += MIN; await seen(0, clock.t);
    clock.t += MIN; await seen(1, clock.t);
    clock.t += 3 * HOUR;                      // stopped, page closed, came back
    clock.t += MIN; await seen(2, clock.t);   // this gap is over the limit, so it is not counted
    clock.t += MIN; await seen(3, clock.t);
  }), 3);
});

test('answers given while the server was unreachable arrive together but keep their own spacing', async () => {
  assert.equal(await learnMinutes(async ({ clock, t0, seen }) => {
    clock.t = t0 + 8 * MIN;                   // everything reaches the server at once, 8 minutes in
    for (let n = 0; n < 4; n += 1) await seen(n, t0 + (n + 1) * 2 * MIN);
  }), 6, 'the three gaps between answers; the time before the first offline answer is not counted');
});

test('a reload (answers with no browser time, or a browser clock that runs backwards) falls back to server times', async () => {
  assert.equal(await learnMinutes(async ({ clock, seen }) => {
    clock.t += MIN; await seen(0);
    clock.t += MIN; await seen(1, clock.t);
    clock.t += MIN; await seen(2, clock.t - 10 * HOUR);
    clock.t += MIN; await seen(3, clock.t);
  }), 4);
});

test('a browser cannot report more time than really passed on the server', async () => {
  assert.equal(await learnMinutes(async ({ clock, t0, seen }) => {
    for (let n = 0; n < 4; n += 1) { clock.t += 5; await seen(n, t0 + n * 4 * MIN); }
  }), 1);
});

test('the pause limit is five minutes, and a gap exactly at the limit still counts', () => {
  assert.equal(IDLE_LIMIT_MS, 5 * MIN);
  const at = (received_at, client_at = received_at) => ({ received_at, client_at });
  assert.equal(activeMinutes(0, [at(5 * MIN), at(10 * MIN)], 10 * MIN), 10);
  assert.equal(activeMinutes(0, [at(5 * MIN + 1), at(10 * MIN + 1)], 10 * MIN + 1), 5);
  assert.equal(activeMinutes(0, [], 3 * HOUR), 1);
});
