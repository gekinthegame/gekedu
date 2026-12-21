// Lesson format part L5c (AG-12): child game sittings, lookup-first idempotent starts/tries,
// atomic triggers, withdrawn-game /resume/<pass>/ serving, G11 theme verification, queue receipt
// validation, and parent "Game practice" history. Synthetic fixtures only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { wellFormed, validGameAttemptReceipt, outcomeOf } from '../../site/js/queue.js';
import {
  LESSON_ID, LESSON_ENC, sha256Hex, readDb, writeDb, playToFinish, startChildGameFixture,
} from '../helpers/child-game-fixture.mjs';

const MASTER_TABLES = ['mastery', 'mastery_day', 'review_schedule', 'learning_session', 'attempt', 'record_entry'];
let fx;

async function fetchGame(urlPath, { method = 'GET' } = {}) {
  const res = await fetch(`${fx.server.gameOrigin}${urlPath}`, { method });
  return { status: res.status, headers: res.headers, text: method === 'HEAD' ? '' : await res.text() };
}

async function fetchPlayHtml(browser, qs) {
  const cookie = [...browser.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(`${fx.server.siteOrigin}/play.html${qs}`, { headers: cookie ? { cookie } : {} });
  return { status: res.status, headers: res.headers, text: await res.text() };
}

function masterySnapshot(childId) {
  return readDb(fx.server, (db) => {
    const out = {};
    for (const table of MASTER_TABLES) {
      out[table] = db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE child_id = ?`).get(childId).n;
    }
    return out;
  });
}

function assertNoKeyLeak(obj) {
  const raw = JSON.stringify(obj);
  assert.equal(raw.includes('TEST EXPLANATION'), false);
  assert.equal(raw.includes('"answer"'), false);
  assert.equal(raw.includes('"explanation"'), false);
  assert.equal(obj.worked ?? obj.sitting?.worked ?? null, null);
  assert.equal(obj.reveal, undefined);
}

before(async () => {
  fx = await startChildGameFixture({
    stages: [
      { name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-b1'] } }] },
      { name: 'stage-1', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] },
    ],
    withSecondGame: true,
    withSecondFamily: true,
  });
});

after(async () => { await fx?.stop(); });

test('G3 + G4 + discovery: excludes check stages, separates openSittings/resumableGames, and blocks turned-off games', async () => {
  const list0 = await fx.studentA1.get('/api/student/worksheets');
  assert.equal(list0.status, 200);
  const ws0 = list0.json.worksheets.find((w) => w.lessonId === LESSON_ID && w.version === 1);
  assert.deepEqual(ws0.currentGame.stages.sort(), ['stage-1', 'stage-2']);
  assert.equal(ws0.currentGame.stages.includes('mastery'), false);
  assert.equal(ws0.currentGame.stages.includes('review'), false);
  assert.deepEqual(ws0.openSittings, []);
  assert.deepEqual(list0.json.resumableGames, []);

  for (const checkStage of ['mastery', 'review']) {
    const badStage = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, {
      stage: checkStage, mode: 'fast', startKey: randomUUID(),
    });
    assert.equal(badStage.status, 400);
    assert.equal(badStage.json.error, 'unknown_stage');
  }

  assert.equal((await fx.famA.parent.post(`/api/parent/children/${fx.childA2}/child-lessons/${LESSON_ENC}/1/game`, { game: null })).status, 200);
  const wsA2 = (await fx.studentA2.get('/api/student/worksheets')).json.worksheets.find((w) => w.lessonId === LESSON_ID && w.version === 1);
  assert.equal(wsA2.currentGame, null);
  const blocked = await fx.studentA2.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, {
    stage: 'stage-1', mode: 'fast', startKey: randomUUID(),
  });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.json.error, 'game_not_offered');
});

test('G6 + G7 + G8 + G14 + zero mastery writes: marking, own build sum, 3rd-miss greedy one-way, hint/noClock, and state cap', async () => {
  const beforeMastery = masterySnapshot(fx.childA1);
  const started = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, {
    stage: 'stage-2', mode: 'fast', startKey: randomUUID(),
  });
  assert.equal(started.status, 200);
  assert.equal(started.headers.get('x-gek-as'), `${fx.famA.familyId}.${fx.childA1}`);
  const sittingId = started.json.sitting.id;
  assertNoKeyLeak(started.json);
  assertNoKeyLeak((await fx.studentA1.get(`/api/student/game-sittings/${sittingId}`)).json);

  const firstQuestion = started.json.sitting.item;
  assertNoKeyLeak((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/hint`, { itemId: firstQuestion.itemId })).json);
  const skip = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/skip`, { itemId: firstQuestion.itemId });
  assert.equal(skip.status, 200);
  assert.equal(skip.json.noClock, true);
  assert.equal((await fx.studentA1.get(`/api/student/game-sittings/${sittingId}`)).json.sitting.noClock, true);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/state`, { state: { v: 1, streak: 2 } })).status, 200);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/state`, { state: { pad: 'x'.repeat(4200) } })).status, 400);

  const firstAttemptId = randomUUID();
  const try1 = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: firstAttemptId, itemId: firstQuestion.itemId, value: { number: 11 } });
  assert.equal(try1.json.tryNumber, 1);
  assertNoKeyLeak(try1.json);
  const conflictVal = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: firstAttemptId, itemId: firstQuestion.itemId, value: { number: 12 } });
  assert.equal(conflictVal.status, 409);
  assert.equal(conflictVal.json.error, 'attempt_id_conflict');

  const try2 = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: firstQuestion.itemId, value: { number: 12 } });
  assert.equal(try2.json.done, false);
  assertNoKeyLeak(try2.json);
  const try3 = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: firstQuestion.itemId, value: { number: 13 } });
  assert.equal(try3.json.pendingContinue, true);
  assert.ok(try3.json.worked?.answerText && try3.json.reveal.length <= 200);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: firstQuestion.itemId, value: { number: 42 } })).json.error, 'pending_continue');

  const cont = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: firstQuestion.itemId });
  const secondQuestion = cont.json.sitting.item;
  assert.equal(secondQuestion.itemType, 'build-number');
  const contReplay = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: firstQuestion.itemId });
  assert.equal(contReplay.json.replayed, true);
  assert.equal(contReplay.json.sitting.item.itemId, secondQuestion.itemId);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/skip`, { itemId: firstQuestion.itemId })).status, 409);
  assert.equal((await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/hint`, { itemId: firstQuestion.itemId })).status, 409);

  const buildTry = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, {
    attemptId: randomUUID(), itemId: secondQuestion.itemId, value: { hundreds: 0, tens: 12, ones: 7 },
  });
  assert.equal(buildTry.json.worked.kind, 'child-build');
  assert.equal(buildTry.json.worked.answerText, '120 + 7 = 127');

  const afterReplay = await fx.studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, {
    attemptId: firstAttemptId, itemId: firstQuestion.itemId, value: { number: 11 },
  });
  assert.equal(afterReplay.json.replayed, true);
  assert.equal(afterReplay.json.tryNumber, 1);

  const flags = readDb(fx.server, (db) => db.prepare('SELECT try_number, scored, assisted, worked_json FROM child_game_try WHERE sitting_id = ? AND item_id = ? ORDER BY try_number').all(sittingId, firstQuestion.itemId).map((r) => ({ ...r })));
  assert.deepEqual(flags.map(({ try_number, scored, assisted }) => ({ try_number, scored, assisted })), [
    { try_number: 1, scored: 1, assisted: 1 },
    { try_number: 2, scored: 0, assisted: 1 },
    { try_number: 3, scored: 0, assisted: 1 },
  ]);
  assert.equal(flags[0].worked_json, null);
  assert.equal(flags[1].worked_json, null);
  assert.ok(flags[2].worked_json);
  assert.deepEqual(masterySnapshot(fx.childA1), beforeMastery);
});

test('L5C-D4: start_key creator + joiner replay across completion, sitting 2, and game switch; mode mismatch conflicts', async () => {
  const kA = randomUUID();
  const kB = randomUUID();
  const s1A = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kA });
  const id1 = s1A.json.sitting.id;
  assert.equal((await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'calm', startKey: randomUUID() })).json.error, 'sitting_already_open');

  const s1B = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kB });
  assert.equal(s1B.json.joined, true);
  assert.equal(s1B.json.sitting.id, id1);
  assert.equal((await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'calm', startKey: kB })).json.error, 'start_key_conflict');

  await playToFinish(fx.studentA1, id1);
  const s2 = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  assert.notEqual(s2.json.sitting.id, id1);
  assert.equal((await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/game`, {
    game: { gameId: 'standin', version: 2, manifestSha256: fx.g2Sha },
  })).status, 200);

  const replayA = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kA });
  const replayB = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kB });
  assert.equal(replayA.json.sitting.id, id1);
  assert.equal(replayA.json.replayed, true);
  assert.equal(replayB.json.sitting.id, id1);
  assert.equal(replayB.json.replayed, true);
  await playToFinish(fx.studentA1, s2.json.sitting.id);
});

test('L5C-D4: SQLite triggers enforce monotonic index, settled freeze, hint open guard, and append-only', async () => {
  const doneRow = readDb(fx.server, (db) => db.prepare('SELECT * FROM child_game_sitting WHERE child_id = ? AND finished = 1 LIMIT 1').get(fx.childA1));
  assert.ok(doneRow);
  const openStart = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-2', mode: 'fast', startKey: randomUUID() });
  const openId = openStart.json.sitting.id;
  const openFirst = openStart.json.sitting.item;
  await fx.studentA1.post(`/api/student/game-sittings/${openId}/attempts`, { attemptId: randomUUID(), itemId: openFirst.itemId, value: { number: 42 } });

  writeDb(fx.server, (db) => {
    assert.throws(() => db.prepare('UPDATE child_game_sitting SET game_version = 2 WHERE id = ?').run(doneRow.id), /cannot change ownership, pin/);
    assert.throws(() => db.prepare('UPDATE child_game_sitting SET finished = 0 WHERE id = ?').run(doneRow.id), /cannot change ownership, pin/);
    assert.throws(() => db.prepare('UPDATE child_game_sitting SET current_index = 0 WHERE id = ?').run(openId), /cannot change ownership, pin/);
    assert.throws(() => db.prepare('DELETE FROM child_game_sitting WHERE id = ?').run(doneRow.id), /append-only/);
    assert.throws(() => db.prepare(
      'INSERT INTO child_game_start_key (family_id, child_id, start_key, lesson_id, lesson_version, stage_name, mode, sitting_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
    ).run(doneRow.family_id, doneRow.child_id, randomUUID(), doneRow.lesson_id, doneRow.lesson_version, doneRow.stage_name, doneRow.mode === 'fast' ? 'calm' : 'fast', doneRow.id), /start key must match/);
    assert.throws(() => db.prepare('DELETE FROM child_game_start_key WHERE sitting_id = ?').run(doneRow.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_item WHERE sitting_id = ?').run(doneRow.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_hint WHERE sitting_id = ?').run(doneRow.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_try WHERE sitting_id = ?').run(doneRow.id), /append-only/);
    assert.throws(() => db.prepare('UPDATE child_game_item SET no_clock = 1 WHERE sitting_id = ? AND item_id = ?').run(openId, openFirst.itemId), /settled child game items cannot be modified/);
    assert.throws(() => db.prepare('INSERT INTO child_game_hint (family_id, child_id, sitting_id, item_id, created_at) VALUES (?, ?, ?, ?, 1)').run(doneRow.family_id, doneRow.child_id, openId, openFirst.itemId), /child game hint requires an open current unsettled item/);
  });

  // Closed sitting attempt insert aborts even when index/item/try_number/scored/assisted otherwise match.
  const openTwo = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  const twoId = openTwo.json.sitting.id;
  const twoItem = openTwo.json.sitting.item;
  writeDb(fx.server, (db) => {
    db.prepare('UPDATE child_game_sitting SET finished = 1, completed_at = 1 WHERE id = ?').run(twoId);
    assert.throws(() => db.prepare(
      `INSERT INTO child_game_try (id, family_id, child_id, sitting_id, item_id, attempt_id, try_number, value_json, canonical_value, correct, done, scored, assisted, worked_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, '{}', '{}', 0, 0, 1, 0, NULL, 1)`,
    ).run(randomUUID(), doneRow.family_id, doneRow.child_id, twoId, twoItem.itemId, randomUUID()), /invalid child game attempt state/);
  });
  await playToFinish(fx.studentA1, openId);
});

test('G12: sibling and cross-family isolation plus X-Gek-For mismatch refusal', async () => {
  const made = await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  const sid = made.json.sitting.id;
  const questionId = made.json.sitting.item.itemId;
  for (const other of [fx.studentA2, fx.famB.student]) {
    assert.equal((await other.get(`/api/student/game-sittings/${sid}`)).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/attempts`, { attemptId: randomUUID(), itemId: questionId, value: { number: 42 } })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/skip`, { itemId: questionId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/hint`, { itemId: questionId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/continue`, { itemId: questionId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/state`, { state: { v: 1 } })).status, 404);
  }
  const wrongFor = await fx.studentA1.post(`/api/student/game-sittings/${sid}/hint`, { itemId: questionId }, { headers: { 'x-gek-for': `${fx.famA.familyId}.${fx.childA2}` } });
  assert.equal(wrongFor.status, 409);
  assert.equal(wrongFor.json.error, 'wrong_child');
  assert.equal((await fx.famB.parent.get(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/work`)).status, 404);
  await playToFinish(fx.studentA1, sid);
});

test('G11 + G15: withdrawn game stays 404 on /b/, serves pinned /resume/<pass>/, rejects bad passes & disk-tampered theme', async () => {
  assert.equal((await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/game`, {
    game: { gameId: 'standin', version: 1, manifestSha256: fx.g1Sha },
  })).status, 200);
  const sid = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting.id;
  assert.equal((await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/stop`)).status, 200);
  assert.ok((await fx.studentA1.get('/api/student/worksheets')).json.resumableGames.some((r) => r.id === sid));
  assert.equal((await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/bring-back`)).status, 200);
  assert.equal((await fx.operator.post('/api/operator/games/standin/1/withdraw', { reason: 'TEST withdraw for L5c' })).status, 200);
  assert.equal((await fetchGame('/b/standin/1/index.html')).status, 404);

  const headPlay = await fetchPlayHtml(fx.studentA1, `?role=student&sitting=${sid}`);
  const pass = /<meta name="gek-resume-pass" content="([A-Za-z0-9_-]{32,96})">/.exec(headPlay.text)?.[1];
  assert.ok(pass);
  assert.ok((headPlay.headers.get('content-security-policy') || '').includes(`frame-src ${fx.server.gameOrigin}/resume/${pass}/index.html`));
  const okRes = await fetchGame(`/resume/${pass}/index.html?t=test-theme.1`);
  assert.equal(okRes.status, 200);
  assert.match(okRes.headers.get('content-security-policy') || '', /sandbox allow-scripts/);
  assert.equal((await fetchGame(`/resume/${pass}/index.html`, { method: 'POST' })).status, 405);
  assert.equal((await fetchGame(`/resume/${pass}/index.html?t=other-theme.1`)).status, 404);

  try {
    writeFileSync(fx.badgeFile, '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>');
    assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 404);
  } finally { writeFileSync(fx.badgeFile, fx.badgeOrig); }
  try {
    writeFileSync(fx.themeJsonFile, `${fx.themeJsonOrig} `);
    assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 404);
  } finally { writeFileSync(fx.themeJsonFile, fx.themeJsonOrig); }

  await playToFinish(fx.studentA1, sid);
  const revokedRow = readDb(fx.server, (db) => db.prepare('SELECT revoked_at FROM child_game_resume_pass WHERE pass_hash = ?').get(sha256Hex(Buffer.from(pass, 'utf8'))));
  assert.ok(revokedRow?.revoked_at > 0);
  assert.equal((await fetchGame(`/resume/${pass}/index.html`)).status, 404);

  await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/game`, { game: { gameId: 'standin', version: 2, manifestSha256: fx.g2Sha } });
  const draftPass = 'D'.repeat(43);
  const passHash = sha256Hex(Buffer.from(draftPass, 'utf8'));
  const validSess = readDb(fx.server, (db) => db.prepare("SELECT token_hash, family_id, child_id, expires_at FROM session WHERE role = 'student' AND child_id = ? LIMIT 1").get(fx.childA1));
  const openSitting = (await fx.studentA1.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() })).json.sitting;
  writeDb(fx.server, (db) => {
    db.prepare(`INSERT INTO child_game_resume_pass (pass_hash, family_id, child_id, sitting_id, session_token_hash, game_id, game_version, manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, 'standin', 2, ?, 'test-theme', 1, ?, ?, NULL)`)
      .run(passHash, validSess.family_id, validSess.child_id, openSitting.id, validSess.token_hash, fx.g2Sha, Date.now(), validSess.expires_at);
  });
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 200);
  writeDb(fx.server, (db) => db.prepare('UPDATE child_game_resume_pass SET revoked_at = ? WHERE pass_hash = ?').run(Date.now(), passHash));
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 404);
  writeDb(fx.server, (db) => db.prepare('UPDATE child_game_resume_pass SET revoked_at = NULL, expires_at = 1 WHERE pass_hash = ?').run(passHash));
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 404);
  await playToFinish(fx.studentA1, openSitting.id);

  const work = await fx.famA.parent.get(`/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/work`);
  assert.ok(work.json.gameSittings.some((gs) => gs.gameWithdrawn === true && gs.gameVersion === 1));
  assert.deepEqual((await fx.famA.parent.get(`/api/parent/children/${fx.childA2}/child-lessons/${LESSON_ENC}/1/work`)).json.gameSittings, []);
});

test('L5C-D3: queue.js validates game-attempt bound receipts and isolates per-sitting errors', () => {
  const op = { opId: randomUUID(), kind: 'game-attempt', sessionId: randomUUID(), body: { attemptId: '', itemId: 'g-1-abcd', value: { number: 42 } } };
  op.body.attemptId = op.opId;
  const who = 'fam1.child1';
  const okRight = { kind: 'right-number', sum: '42', answerText: '42', explanation: 'OK', gameMessage: '42' };
  const okWrong = { kind: 'reveal-number', sum: '42', answerText: '42', explanation: 'OK', gameMessage: '42' };
  const base = { saved: true, owner: who, sittingId: op.sessionId, attemptId: op.opId, itemId: op.body.itemId };
  assert.equal(wellFormed(op), true);
  assert.equal(wellFormed({ ...op, body: { ...op.body, itemId: '' } }), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), true);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: okRight, reveal: '42' }, op, who), true);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: okWrong, reveal: '42' }, op, who), true);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: true, worked: okRight, reveal: '42' }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: true, pendingContinue: false, worked: okWrong, reveal: '42' }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: true, pendingContinue: true, worked: okWrong, reveal: '42' }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 2, correct: false, done: false, pendingContinue: true }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false, worked: okWrong }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false, reveal: '42' }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, owner: 'other.child', tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, sittingId: randomUUID(), tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, attemptId: randomUUID(), tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, itemId: 'other', tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(outcomeOf({ status: 500, code: 'server_error' }, 'game-attempt').state, 'unavailable');
  assert.equal(outcomeOf({ status: 429, code: 'too_many_attempts' }, 'game-attempt').state, 'unavailable');
  assert.equal(outcomeOf({ status: 408, code: 'timeout' }, 'game-attempt').state, 'unavailable');
  assert.equal(outcomeOf({ status: 0, code: 'offline' }, 'game-attempt').state, 'offline');
  assert.equal(outcomeOf({ status: 500, code: 'server_error' }, 'attempt').state, 'offline');
});

test('Parent /work fault isolation: worksheet stays readable (200) if reading game history throws', async () => {
  const { handle } = await import('../../api/src/app.js');
  const { validateConfig } = await import('../../api/src/config.js');
  const { LocalD1 } = await import('../../tools/lib/sqlite-d1.mjs');
  const db = new LocalD1(path.join(fx.server.dataDir, 'gek.sqlite'));
  const origPrepare = db.prepare.bind(db);
  db.prepare = (sql) => (String(sql).includes('FROM child_game_sitting')
    ? { bind: () => ({ all: async () => { throw new Error('simulated game history failure'); } }) }
    : origPrepare(sql));
  try {
    const cookie = [...fx.famA.parent.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    const req = new Request(`${fx.server.apiOrigin}/api/parent/children/${fx.childA1}/child-lessons/${LESSON_ENC}/1/work`, {
      method: 'GET', headers: { origin: fx.server.siteOrigin, cookie },
    });
    const res = await handle(req, {
      db, config: validateConfig({ SITE_ORIGINS: fx.server.siteOrigin, SIGNUP: 'allowed', ALLOW_TEST_PACKS: '1' }), clientAddress: '127.0.0.1',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.sections && typeof body.sections === 'object');
    assert.deepEqual(body.gameSittings, []);
    assert.equal(body.gameSittingsUnavailable, true);
  } finally { db.close(); }
});
