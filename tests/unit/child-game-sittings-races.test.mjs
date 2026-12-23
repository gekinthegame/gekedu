// Deterministic interleaving & receipt-matrix regressions for AG-12 findings L5C-I2..I5.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { handle } from '../../api/src/app.js';
import { validateConfig } from '../../api/src/config.js';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { sittingsOf, dealSitting, itemsOf } from '../../tools/lesson/draws.mjs';
import { TYPES } from '../../tools/lesson/marking.mjs';
import { validGameAttemptReceipt } from '../../site/js/queue.js';
import { LESSON_ENC, readDb, startChildGameFixture } from '../helpers/child-game-fixture.mjs';

const lessonDealing = { sittingsOf, dealSitting, itemsOf };
const lessonMarking = { TYPES };

let fx;
let apiConfig;

const cookieOf = (browser) => [...browser.cookies].map(([k, v]) => `${k}=${v}`).join('; ');

function makeGate() {
  let openEntered;
  let openRelease;
  const entered = new Promise((res) => { openEntered = res; });
  const release = new Promise((res) => { openRelease = res; });
  return { entered, enter: () => openEntered(), release, letGo: () => openRelease() };
}

async function callWithDb(db, method, urlPath, body) {
  const req = new Request(`${fx.server.apiOrigin}${urlPath}`, {
    method,
    headers: {
      origin: fx.server.siteOrigin,
      cookie: cookieOf(fx.studentA1),
      'x-gek-for': fx.studentA1.as,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const res = await handle(req, { db, config: apiConfig, clientAddress: '127.0.0.1', lessonDealing, lessonMarking });
  return { status: res.status, json: await res.json() };
}

async function withPausedBatch(method, urlPath, body, whilePaused) {
  const db = new LocalD1(path.join(fx.server.dataDir, 'gek.sqlite'));
  const origBatch = db.batch.bind(db);
  const gate = makeGate();
  db.batch = async (stmts) => { gate.enter(); await gate.release; return origBatch(stmts); };
  let delayed;
  try {
    delayed = callWithDb(db, method, urlPath, body);
    const hit = await Promise.race([
      gate.entered.then(() => 'gate'),
      delayed.then((r) => `early:${r.status}:${JSON.stringify(r.json)}`),
    ]);
    assert.equal(hit, 'gate', `expected request to reach batch(), got ${hit}`);
    const mid = await whilePaused();
    gate.letGo();
    return { late: await delayed, mid };
  } finally {
    gate.letGo();
    await delayed?.catch(() => {});
    db.close();
  }
}

async function missThreeTimes(sittingId, questionId) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const res = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, {
      attemptId: randomUUID(), itemId: questionId, value: { number: 10 + attempt },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.pendingContinue, attempt === 3);
  }
}

function makePausedWriteDb(patterns) {
  const db = new LocalD1(path.join(fx.server.dataDir, 'gek.sqlite'));
  const gates = patterns.map(() => makeGate());
  const origPrepare = db.prepare.bind(db);
  db.prepare = (sql) => {
    const stmt = origPrepare(sql);
    const origBind = stmt.bind.bind(stmt);
    stmt.bind = (...vals) => {
      const bound = origBind(...vals);
      const origRun = bound.run.bind(bound);
      bound.run = async () => {
        const hit = patterns.findIndex((re) => re.test(sql));
        if (hit !== -1) { gates[hit].enter(); await gates[hit].release; }
        return origRun();
      };
      return bound;
    };
    return stmt;
  };
  return { db, gates };
}

before(async () => {
  fx = await startChildGameFixture({
    stages: [
      { name: 'stage-3', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-b1', 'g-n3'] } }] },
      { name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-b1'] } }] },
      { name: 'stage-1', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] },
    ],
  });
  apiConfig = validateConfig({ SITE_ORIGINS: fx.server.siteOrigin, SIGNUP: 'allowed', ALLOW_TEST_PACKS: '1' });
});

after(async () => { await fx?.stop(); });

test('L5C-I2: delayed Continue cannot rewind open progression (3 questions) or completed sitting (2 questions)', async () => {
  const sid3 = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-3', mode: 'fast', startKey: randomUUID() })).json.sitting.id;
  const q1 = (await fx.studentA1.get(`/api/student/game-sittings/${sid3}`)).json.sitting.item;
  await missThreeTimes(sid3, q1.itemId);

  const prog = await withPausedBatch('POST', `/api/student/game-sittings/${sid3}/continue`, { itemId: q1.itemId }, async () => {
    const q2 = (await fx.studentA1.post(`/api/student/game-sittings/${sid3}/continue`, { itemId: q1.itemId })).json.sitting.item;
    await fx.studentA1.post(`/api/student/game-sittings/${sid3}/attempts`, { attemptId: randomUUID(), itemId: q2.itemId, value: { hundreds: 1, tens: 2, ones: 7 } });
    return (await fx.studentA1.get(`/api/student/game-sittings/${sid3}`)).json.sitting;
  });
  assert.equal(prog.mid.done, 2);
  assert.equal(prog.late.status, 200);
  assert.equal(prog.late.json.replayed, true);
  assert.equal(prog.late.json.sitting.done, 2);
  assert.equal(prog.late.json.sitting.item.itemId, prog.mid.item.itemId);
  const after = (await fx.studentA1.get(`/api/student/game-sittings/${sid3}`)).json.sitting;
  assert.equal(after.done, 2);
  assert.equal(after.item.itemId, prog.mid.item.itemId);

  const sid2 = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-2', mode: 'fast', startKey: randomUUID() })).json.sitting.id;
  const firstTwo = (await fx.studentA1.get(`/api/student/game-sittings/${sid2}`)).json.sitting.item;
  await missThreeTimes(sid2, firstTwo.itemId);
  const doneRace = await withPausedBatch('POST', `/api/student/game-sittings/${sid2}/continue`, { itemId: firstTwo.itemId }, async () => {
    const secondTwo = (await fx.studentA1.post(`/api/student/game-sittings/${sid2}/continue`, { itemId: firstTwo.itemId })).json.sitting.item;
    await fx.studentA1.post(`/api/student/game-sittings/${sid2}/attempts`, { attemptId: randomUUID(), itemId: secondTwo.itemId, value: { hundreds: 1, tens: 2, ones: 7 } });
  });
  assert.equal(doneRace.late.status, 200);
  assert.equal(doneRace.late.json.replayed, true);
  assert.equal(doneRace.late.json.sitting.finished, true);
});

test('L5C-I3: concurrent identical retry replays winner, reused ID returns 409, competing try returns 409, unrelated error stays 500', async () => {
  const started = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  const sid = started.json.sitting.id;
  const questionId = started.json.sitting.item.itemId;
  const dupId = randomUUID();
  const clashId = randomUUID();

  const dup = await withPausedBatch('POST', `/api/student/game-sittings/${sid}/attempts`, { attemptId: dupId, itemId: questionId, value: { number: 11 } },
    () => fx.studentA1.post(`/api/student/game-sittings/${sid}/attempts`, { attemptId: dupId, itemId: questionId, value: { number: 11 } }));
  assert.equal(dup.late.status, 200);
  assert.equal(dup.late.json.replayed, true);
  assert.equal(dup.late.json.tryNumber, dup.mid.json.tryNumber);

  const clash = await withPausedBatch('POST', `/api/student/game-sittings/${sid}/attempts`, { attemptId: clashId, itemId: questionId, value: { number: 12 } },
    () => fx.studentA1.post(`/api/student/game-sittings/${sid}/attempts`, { attemptId: clashId, itemId: questionId, value: { number: 13 } }));
  assert.equal(clash.late.status, 409);
  assert.equal(clash.late.json.error, 'attempt_id_conflict');

  const comp = await withPausedBatch('POST', `/api/student/game-sittings/${sid}/attempts`, { attemptId: randomUUID(), itemId: questionId, value: { number: 14 } },
    () => fx.studentA1.post(`/api/student/game-sittings/${sid}/attempts`, { attemptId: randomUUID(), itemId: questionId, value: { number: 15 } }));
  assert.equal(comp.late.status, 409);
  assert.equal(comp.late.json.error, 'pending_continue');
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sid}/continue`, { itemId: questionId })).json.sitting.finished, true);

  // Competing try while item stays open (try 1 vs try 1) produces durable try_conflict (409).
  const openStart = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting;
  const openComp = await withPausedBatch('POST', `/api/student/game-sittings/${openStart.id}/attempts`,
    { attemptId: randomUUID(), itemId: openStart.item.itemId, value: { number: 11 } },
    () => fx.studentA1.post(`/api/student/game-sittings/${openStart.id}/attempts`, { attemptId: randomUUID(), itemId: openStart.item.itemId, value: { number: 12 } }));
  assert.equal(openComp.late.status, 409);
  assert.equal(openComp.late.json.error, 'try_conflict');
  await fx.studentA1.post(`/api/student/game-sittings/${openStart.id}/attempts`, { attemptId: randomUUID(), itemId: openStart.item.itemId, value: { number: 42 } });

  // Storage aborts / unrelated constraints / synthetic abort text with NO competing write stay 500,
  // and retrying under the exact same attemptId after fault removal succeeds cleanly as try 1.
  const storageErrors = [
    'simulated disk I/O error',
    'SQLITE_ABORT, query aborted',
    'operation aborted by storage service',
    'FOREIGN KEY constraint failed',
    'invalid child game attempt state',
  ];
  for (const msg of storageErrors) {
    const errStart = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting;
    const sameAttemptId = randomUUID();
    const dbErr = new LocalD1(path.join(fx.server.dataDir, 'gek.sqlite'));
    dbErr.batch = async () => { throw new Error(msg); };
    try {
      const res = await callWithDb(dbErr, 'POST', `/api/student/game-sittings/${errStart.id}/attempts`, {
        attemptId: sameAttemptId, itemId: errStart.item.itemId, value: { number: 42 },
      });
      assert.equal(res.status, 500, `expected 500 for "${msg}", got ${res.status}`);
    } finally { dbErr.close(); }
    const retry = await fx.studentA1.post(`/api/student/game-sittings/${errStart.id}/attempts`, {
      attemptId: sameAttemptId, itemId: errStart.item.itemId, value: { number: 42 },
    });
    assert.equal(retry.status, 200, `retry after "${msg}" must succeed`);
    assert.equal(retry.json.tryNumber, 1, `retry after "${msg}" must be try 1`);
    assert.equal(retry.json.correct, true);
  }
});

test('L5C-I4: validGameAttemptReceipt enforces all 24 combinations, value variants, and worked consistency', () => {
  const mkOp = (value) => {
    const opId = randomUUID();
    return { opId, kind: 'game-attempt', sessionId: randomUUID(), body: { attemptId: opId, itemId: 'g-1-x', value } };
  };
  const who = 'fam1.child1';
  const baseFor = (op) => ({ saved: true, owner: who, sittingId: op.sessionId, attemptId: op.opId, itemId: op.body.itemId });
  const numOp = mkOp({ number: 42 });
  const base = baseFor(numOp);
  const rightWorked = { kind: 'right-number', sum: '42', answerText: '42', explanation: 'Because 40 + 2 = 42.', gameMessage: '42' };
  const wrongWorked = { kind: 'reveal-number', sum: '42', answerText: '42', explanation: 'Because 40 + 2 = 42.', gameMessage: '42' };

  for (const tryNumber of [1, 2, 3]) {
    for (const correct of [false, true]) {
      for (const done of [false, true]) {
        for (const pendingContinue of [false, true]) {
          const worked = done ? (correct ? rightWorked : wrongWorked) : undefined;
          const reveal = done ? '42' : undefined;
          const expectOk = done === (correct || tryNumber === 3) && pendingContinue === (!correct && done);
          assert.equal(validGameAttemptReceipt({ ...base, tryNumber, correct, done, pendingContinue, worked, reveal }, numOp, who), expectOk);
        }
      }
    }
  }

  // Real per-type worked variants matching api/src/game-worked.js (short + long null-message cases).
  const buildOp = mkOp({ hundreds: 1, tens: 2, ones: 7 });
  const zeroBuildOp = mkOp({ hundreds: 0, tens: 0, ones: 0 });
  const choiceOp = mkOp({ option: 'o2' });
  const longChoice = 'A'.repeat(205);
  const longOneWaySum = '1'.repeat(195);
  const validPerType = [
    [buildOp, { tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { kind: 'child-build', sum: '100 + 20 + 7 = 127', answerText: '100 + 20 + 7 = 127', explanation: '', gameMessage: '100 + 20 + 7 = 127' }, reveal: '100 + 20 + 7 = 127' }],
    [zeroBuildOp, { tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { kind: 'child-build', sum: '0 = 0', answerText: '0 = 0', explanation: '', gameMessage: '0 = 0' }, reveal: '0 = 0' }],
    [buildOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'one-way', sum: '100 + 20 + 7 = 127', answerText: 'One way: 100 + 20 + 7 = 127', explanation: '', gameMessage: 'One way: 100 + 20 + 7 = 127' }, reveal: 'One way: 100 + 20 + 7 = 127' }],
    [buildOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'one-way', sum: longOneWaySum, answerText: `One way: ${longOneWaySum}`, explanation: '', gameMessage: null } }],
    [choiceOp, { tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { kind: 'right-choice', sum: 'Metal melts ice faster.', answerText: 'Metal melts ice faster.', explanation: '', gameMessage: 'Metal melts ice faster.' }, reveal: 'Metal melts ice faster.' }],
    [choiceOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'reveal-choice', sum: longChoice, answerText: longChoice, explanation: '', gameMessage: null } }],
    [mkOp({ number: 13 }), { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: wrongWorked, reveal: '42' }],
  ];
  for (const [opCase, receipt] of validPerType) {
    assert.equal(validGameAttemptReceipt({ ...baseFor(opCase), ...receipt }, opCase, who), true);
  }

  const badCases = [
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { answerText: '' } }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, answerText: '' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, answerText: '   ' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, answerText: '4' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, sum: '4' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, kind: 'right-number' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, kind: 'reveal-choice' }, reveal: '42' }],
    [numOp, { tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { ...rightWorked, sum: '99', answerText: '99', gameMessage: '99' }, reveal: '99' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, sum: '' }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, explanation: 123 }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, explanation: 'x'.repeat(601) }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, sum: 'x'.repeat(201), answerText: 'x'.repeat(201), gameMessage: 'x'.repeat(201) }, reveal: 'x'.repeat(201) }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, gameMessage: 42 }, reveal: 42 }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, gameMessage: '42' }, reveal: undefined }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, gameMessage: null }, reveal: undefined }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, gameMessage: null }, reveal: '42' }],
    [numOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { ...wrongWorked, gameMessage: undefined }, reveal: undefined }],
    [buildOp, { tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { kind: 'child-build', sum: '100 + 27 = 127', answerText: '100 + 27 = 127', explanation: '', gameMessage: '100 + 27 = 127' }, reveal: '100 + 27 = 127' }],
    [buildOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'one-way', sum: '100 + 20 + 7 = 127', answerText: '100 + 20 + 7 = 127', explanation: '', gameMessage: '100 + 20 + 7 = 127' }, reveal: '100 + 20 + 7 = 127' }],
    [choiceOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'reveal-choice', sum: longChoice, answerText: longChoice, explanation: '', gameMessage: null }, reveal: longChoice }],
    [choiceOp, { tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { kind: 'reveal-number', sum: '42', answerText: '42', explanation: '', gameMessage: '42' }, reveal: '42' }],
  ];
  for (const [opCase, bad] of badCases) {
    assert.equal(validGameAttemptReceipt({ ...baseFor(opCase), ...bad }, opCase, who), false);
  }
});

test('L5C-I5: late hint and skip after completion or progression return 409 without mutating rows; valid repeats return 200', async () => {
  const s1 = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting;
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${s1.id}/skip`, { itemId: s1.item.itemId })).status, 200);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${s1.id}/skip`, { itemId: s1.item.itemId })).status, 200);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${s1.id}/hint`, { itemId: s1.item.itemId })).status, 200);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${s1.id}/hint`, { itemId: s1.item.itemId })).status, 200);
  await fx.studentA1.post(`/api/student/game-sittings/${s1.id}/attempts`, { attemptId: randomUUID(), itemId: s1.item.itemId, value: { number: 42 } });

  const doneStage = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting;
  const pausedDone = makePausedWriteDb([/INSERT OR IGNORE INTO child_game_hint/i, /UPDATE child_game_item SET no_clock = 1/i]);
  let lateHint;
  let lateSkip;
  try {
    lateHint = callWithDb(pausedDone.db, 'POST', `/api/student/game-sittings/${doneStage.id}/hint`, { itemId: doneStage.item.itemId });
    lateSkip = callWithDb(pausedDone.db, 'POST', `/api/student/game-sittings/${doneStage.id}/skip`, { itemId: doneStage.item.itemId });
    await Promise.all(pausedDone.gates.map((g) => g.entered));
    await fx.studentA1.post(`/api/student/game-sittings/${doneStage.id}/attempts`, { attemptId: randomUUID(), itemId: doneStage.item.itemId, value: { number: 42 } });
    pausedDone.gates.forEach((g) => g.letGo());
    const [hRes, kRes] = await Promise.all([lateHint, lateSkip]);
    assert.equal(hRes.status, 409); assert.equal(hRes.json.error, 'sitting_finished');
    assert.equal(kRes.status, 409); assert.equal(kRes.json.error, 'sitting_finished');
  } finally { pausedDone.gates.forEach((g) => g.letGo()); await Promise.allSettled([lateHint, lateSkip]); pausedDone.db.close(); }
  assert.deepEqual(readDb(fx.server, (db) => ({
    noClock: db.prepare('SELECT no_clock FROM child_game_item WHERE sitting_id = ? AND item_id = ?').get(doneStage.id, doneStage.item.itemId).no_clock,
    hints: db.prepare('SELECT COUNT(*) AS n FROM child_game_hint WHERE sitting_id = ?').get(doneStage.id).n,
    assisted: db.prepare('SELECT assisted FROM child_game_try WHERE sitting_id = ? AND item_id = ?').get(doneStage.id, doneStage.item.itemId).assisted,
  })), { noClock: 0, hints: 0, assisted: 0 });

  // Also test late hint & skip on Q1 after progression to Q2 of a 2-question stage.
  const twoStage = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-2', mode: 'fast', startKey: randomUUID() })).json.sitting;
  const pausedMove = makePausedWriteDb([/INSERT OR IGNORE INTO child_game_hint/i, /UPDATE child_game_item SET no_clock = 1/i]);
  let moveHint;
  let moveSkip;
  try {
    moveHint = callWithDb(pausedMove.db, 'POST', `/api/student/game-sittings/${twoStage.id}/hint`, { itemId: twoStage.item.itemId });
    moveSkip = callWithDb(pausedMove.db, 'POST', `/api/student/game-sittings/${twoStage.id}/skip`, { itemId: twoStage.item.itemId });
    await Promise.all(pausedMove.gates.map((g) => g.entered));
    await fx.studentA1.post(`/api/student/game-sittings/${twoStage.id}/attempts`, { attemptId: randomUUID(), itemId: twoStage.item.itemId, value: { number: 42 } });
    pausedMove.gates.forEach((g) => g.letGo());
    const [mh, mk] = await Promise.all([moveHint, moveSkip]);
    assert.equal(mh.status, 409); assert.equal(mh.json.error, 'not_the_current_item');
    assert.equal(mk.status, 409); assert.equal(mk.json.error, 'not_the_current_item');
  } finally { pausedMove.gates.forEach((g) => g.letGo()); await Promise.allSettled([moveHint, moveSkip]); pausedMove.db.close(); }
  const moveRows = readDb(fx.server, (db) => ({
    noClocks: db.prepare('SELECT idx, no_clock FROM child_game_item WHERE sitting_id = ? ORDER BY idx').all(twoStage.id).map((r) => r.no_clock),
    hints: db.prepare('SELECT COUNT(*) AS n FROM child_game_hint WHERE sitting_id = ?').get(twoStage.id).n,
  }));
  assert.deepEqual(moveRows, { noClocks: [0, 0], hints: 0 });
});
