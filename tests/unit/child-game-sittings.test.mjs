// Lesson format part L5c (AG-12): child game sittings, lookup-first idempotent starts/tries,
// atomic triggers, withdrawn-game /resume/<pass>/ serving, G11 theme verification, queue receipt
// validation, per-sitting isolation, and parent "Game practice" history. Synthetic fixtures only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runServer } from '../helpers/server.mjs';
import { Browser, setupOperator, studentLogin } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { STANDIN, writeLesson } from '../helpers/lesson-fixture.mjs';
import { testKits } from '../helpers/lesson-library.mjs';
import { wellFormed, validGameAttemptReceipt, outcomeOf } from '../../site/js/queue.js';

const LESSON_ID = 'grade-2/math/test-lesson';
const L = encodeURIComponent(LESSON_ID);
const sha256Hex = (buf) => createHash('sha256').update(buf).digest('hex');
const MASTER_TABLES = ['mastery', 'mastery_day', 'review_schedule', 'learning_session', 'attempt', 'record_entry'];

const roots = [];
let server;
let operator;
let kits;
let famA;
let famB;
let childA1;
let childA2;
let studentA1;
let studentA2;
let lessonSha;
let g1Sha;
let g2Sha;
let badgeFile;
let badgeOrig;
let themeJsonFile;
let themeJsonOrig;

async function fetchGame(urlPath, { method = 'GET' } = {}) {
  const res = await fetch(`${server.gameOrigin}${urlPath}`, { method });
  return { status: res.status, headers: res.headers, text: method === 'HEAD' ? '' : await res.text() };
}

async function fetchPlayHtml(browser, qs) {
  const cookie = [...browser.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await fetch(`${server.siteOrigin}/play.html${qs}`, {
    headers: cookie ? { cookie } : {},
  });
  return { status: res.status, headers: res.headers, text: await res.text() };
}

function readDb(fn) {
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}

function writeDb(fn) {
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
  try { return fn(db); } finally { db.close(); }
}

function masterySnapshot(childId) {
  return readDb((db) => {
    const out = {};
    for (const t of MASTER_TABLES) {
      out[t] = db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE child_id = ?`).get(childId).n;
    }
    return out;
  });
}

async function operatorFinishPreview(gameId, gameVersion, lessonId, lessonVersion, stage = 'stage-2') {
  const start = await operator.post('/api/operator/game-previews', {
    gameId, gameVersion, lessonId, lessonVersion, stage, mode: 'calm',
  });
  assert.equal(start.status, 200, JSON.stringify(start.json));
  let s = start.json.sitting;
  while (!s.finished) {
    if (s.pendingContinue) {
      const cont = await operator.post(`/api/operator/game-previews/${s.id}/continue`, { itemId: s.pendingContinueItemId });
      assert.equal(cont.status, 200, JSON.stringify(cont.json));
      s = cont.json.sitting;
      continue;
    }
    const it = s.item;
    const value = it.itemType === 'number-entry'
      ? { number: it.prompt.includes('2 more than 40') ? 42 : 42 }
      : { hundreds: 1, tens: 2, ones: 7 };
    const att = await operator.post(`/api/operator/game-previews/${s.id}/attempts`, {
      attemptId: randomUUID(), itemId: it.itemId, value,
    });
    assert.equal(att.status, 200, JSON.stringify(att.json));
    assert.equal(att.json.correct, true, JSON.stringify(att.json));
    const g = await operator.get(`/api/operator/game-previews/${s.id}`);
    assert.equal(g.status, 200);
    s = g.json.sitting;
  }
  return s;
}

async function giveLessonWithGame(parent, childIds, gameVersion = 1, sha = g1Sha) {
  const res = await parent.post('/api/parent/child-lessons/give', {
    lessonId: LESSON_ID,
    version: 1,
    sha256: lessonSha,
    childIds,
    game: { gameId: 'standin', version: gameVersion, manifestSha256: sha },
  });
  assert.equal(res.status, 200, JSON.stringify(res.json));
}

async function playToFinish(browser, sittingId, { missFirst = false } = {}) {
  let s = (await browser.get(`/api/student/game-sittings/${sittingId}`)).json.sitting;
  while (!s.finished) {
    if (s.pendingContinue) {
      const cont = await browser.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: s.pendingContinueItemId });
      assert.equal(cont.status, 200, JSON.stringify(cont.json));
      s = cont.json.sitting;
      continue;
    }
    const it = s.item;
    const right = it.itemType === 'number-entry'
      ? { number: 42 }
      : it.itemType === 'build-number'
        ? { hundreds: 1, tens: 2, ones: 7 }
        : { option: 'a' };
    if (missFirst && it.itemType === 'number-entry') {
      missFirst = false;
      for (let t = 1; t <= 3; t += 1) {
        const wrong = await browser.post(`/api/student/game-sittings/${sittingId}/attempts`, {
          attemptId: randomUUID(), itemId: it.itemId, value: { number: 90 + t },
        });
        assert.equal(wrong.status, 200);
        assert.equal(wrong.json.correct, false);
        assert.equal(wrong.json.done, t === 3);
        assert.equal(wrong.json.pendingContinue, t === 3);
        if (t < 3) {
          assert.equal(wrong.json.worked, undefined);
          assert.equal(wrong.json.reveal, undefined);
        } else {
          assert.ok(wrong.json.worked?.answerText);
        }
      }
    } else {
      const ok = await browser.post(`/api/student/game-sittings/${sittingId}/attempts`, {
        attemptId: randomUUID(), itemId: it.itemId, value: right,
      });
      assert.equal(ok.status, 200, JSON.stringify(ok.json));
      assert.equal(ok.json.correct, true);
    }
    s = (await browser.get(`/api/student/game-sittings/${sittingId}`)).json.sitting;
  }
  return s;
}

before(async () => {
  kits = testKits();
  badgeFile = path.join(kits.root, 'test-theme', 'v1', 'badge.svg');
  themeJsonFile = path.join(kits.root, 'test-theme', 'v1', 'theme.json');
  badgeOrig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
  const themeObj = {
    schema: 1,
    themeId: 'test-theme',
    version: 1,
    title: 'TEST THEME',
    requiresAccuracyReview: false,
    assets: {
      badge: { path: 'badge.svg', mimeType: 'image/svg+xml', sha256: sha256Hex(Buffer.from(badgeOrig, 'utf8')) },
    },
  };
  themeJsonOrig = JSON.stringify(themeObj);
  writeFileSync(themeJsonFile, themeJsonOrig);
  writeFileSync(badgeFile, badgeOrig);
  kits.pin.manifestSha256 = sha256Hex(Buffer.from(themeJsonOrig, 'utf8'));

  const gameDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-games-'));
  cpSync(STANDIN, path.join(gameDir, 'standin', '1'), { recursive: true });
  cpSync(STANDIN, path.join(gameDir, 'standin', '2'), { recursive: true });
  const m2 = JSON.parse(readFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), 'utf8'));
  m2.version = 2;
  writeFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), JSON.stringify(m2, null, 2));

  const lessonDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-lessons-'));
  const written = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.stages = [
      { name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-b1'] } }] },
      { name: 'stage-1', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] },
    ];
  });
  cpSync(written, path.join(lessonDir, 'a', 'v1'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  roots.push(kits.root, gameDir, lessonDir);

  server = await runServer({
    env: {
      GEK_TEST_GAME_DIR: gameDir,
      GEK_TEST_LESSON_DIR: lessonDir,
      GEK_TEST_THEME_DIR: kits.root,
    },
  });

  operator = new Browser(server);
  await setupOperator(operator);
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);

  ({ lessonSha, g1Sha, g2Sha } = readDb((db) => ({
    lessonSha: db.prepare('SELECT sha256 FROM library_lesson WHERE lesson_id = ? AND version = 1').get(LESSON_ID).sha256,
    g1Sha: db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 1").get().manifest_sha256,
    g2Sha: db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 2").get().manifest_sha256,
  })));

  // Operator previews, releases v1 & v2, releases lesson bound to v1, and offers v2.
  const prev1 = await operatorFinishPreview('standin', 1, LESSON_ID, 1, 'stage-2');
  assert.equal((await operator.post('/api/operator/games/standin/1/release', { manifestSha256: g1Sha, played: true })).status, 200);
  await operatorFinishPreview('standin', 2, LESSON_ID, 1, 'stage-2');
  assert.equal((await operator.post('/api/operator/games/standin/2/release', { manifestSha256: g2Sha, played: true })).status, 200);
  const releaseLessonRes = await operator.post(`/api/operator/lessons/${L}/1/release`, { sha256: lessonSha, played: true });
  assert.equal(releaseLessonRes.status, 200, JSON.stringify(releaseLessonRes.json));
  const offerRes = await operator.post(`/api/operator/lessons/${L}/1/games`, {
    game: { gameId: 'standin', version: 2, manifestSha256: g2Sha }, sha256: lessonSha, played: true,
  });
  assert.equal(offerRes.status, 200, JSON.stringify(offerRes.json));
  assert.ok(prev1.id);

  famA = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });
  famB = await httpFamily({ server, children: ['Cyprian'] });
  [childA1, childA2] = famA.children;
  studentA1 = famA.student;
  const prevDev = famA.parent.cookies.get('gek_d');
  assert.equal((await famA.parent.post('/api/parent/devices/approve', { label: 'Sibling laptop' })).status, 200);
  studentA2 = new Browser(server);
  studentA2.cookies.set('gek_d', famA.parent.cookies.get('gek_d'));
  if (prevDev) famA.parent.cookies.set('gek_d', prevDev); else famA.parent.cookies.delete('gek_d');
  assert.equal((await studentLogin(studentA2, childA2)).status, 200);
  studentA2.as = `${famA.familyId}.${childA2}`;
  await giveLessonWithGame(famA.parent, [childA1, childA2], 1, g1Sha);
});

after(async () => {
  await server?.stop();
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

test('G3 + G4 + discovery: excludes check stages, separates currentGame/openSittings/resumableGames, and blocks turned-off games', async () => {
  const list0 = await studentA1.get('/api/student/worksheets');
  assert.equal(list0.status, 200);
  const ws0 = list0.json.worksheets.find((w) => w.lessonId === LESSON_ID && w.version === 1);
  assert.ok(ws0);
  assert.deepEqual(ws0.currentGame.stages.sort(), ['stage-1', 'stage-2']);
  assert.equal(ws0.currentGame.stages.includes('mastery'), false);
  assert.equal(ws0.currentGame.stages.includes('review'), false);
  assert.deepEqual(ws0.openSittings, []);
  assert.deepEqual(list0.json.resumableGames, []);

  // Mastery and review check stages are strictly refused as game stages (G4).
  for (const checkStage of ['mastery', 'review']) {
    const badStage = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, {
      stage: checkStage, mode: 'fast', startKey: randomUUID(),
    });
    assert.equal(badStage.status, 400);
    assert.equal(badStage.json.error, 'unknown_stage');
  }

  // Turning game off makes currentGame null and blocks new starts (409 game_not_offered).
  assert.equal((await famA.parent.post(`/api/parent/children/${childA2}/child-lessons/${L}/1/game`, { game: null })).status, 200);
  const listA2 = await studentA2.get('/api/student/worksheets');
  const wsA2 = listA2.json.worksheets.find((w) => w.lessonId === LESSON_ID && w.version === 1);
  assert.equal(wsA2.currentGame, null);
  const blocked = await studentA2.post(`/api/student/worksheets/${L}/1/game-sittings`, {
    stage: 'stage-1', mode: 'fast', startKey: randomUUID(),
  });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.json.error, 'game_not_offered');
});

test('G6 + G7 + G8 + G14 + zero mastery writes: marking, own build sum, 3rd-miss greedy one-way, hint/noClock, and state cap', async () => {
  const beforeMastery = masterySnapshot(childA1);
  const started = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, {
    stage: 'stage-2', mode: 'fast', startKey: randomUUID(),
  });
  assert.equal(started.status, 200, JSON.stringify(started.json));
  assert.equal(started.headers.get('x-gek-as'), `${famA.familyId}.${childA1}`);
  const sittingId = started.json.sitting.id;
  assert.equal(started.json.owner, `${famA.familyId}.${childA1}`);

  // G7: No key/explanation leak on start, GET, hint, or tries 1 & 2.
  const noLeak = (obj) => {
    const raw = JSON.stringify(obj);
    assert.equal(raw.includes('TEST EXPLANATION'), false);
    assert.equal(raw.includes('"answer"'), false);
    assert.equal(raw.includes('"explanation"'), false);
    assert.equal(obj.worked ?? obj.sitting?.worked ?? null, null);
    assert.equal(obj.reveal, undefined);
  };
  noLeak(started.json);
  const fetched = await studentA1.get(`/api/student/game-sittings/${sittingId}`);
  assert.equal(fetched.status, 200);
  noLeak(fetched.json);

  const item1 = started.json.sitting.item;
  const hint = await studentA1.post(`/api/student/game-sittings/${sittingId}/hint`, { itemId: item1.itemId });
  assert.equal(hint.status, 200);
  noLeak(hint.json);

  // G8: skip sets no_clock = 1 without consuming a try.
  const skip = await studentA1.post(`/api/student/game-sittings/${sittingId}/skip`, { itemId: item1.itemId });
  assert.equal(skip.status, 200);
  assert.equal(skip.json.noClock, true);
  assert.equal((await studentA1.get(`/api/student/game-sittings/${sittingId}`)).json.sitting.noClock, true);

  // State cap <= 4096 UTF-8 bytes.
  assert.equal((await studentA1.post(`/api/student/game-sittings/${sittingId}/state`, { state: { v: 1, streak: 2 } })).status, 200);
  assert.equal((await studentA1.post(`/api/student/game-sittings/${sittingId}/state`, { state: { pad: 'x'.repeat(4200) } })).status, 400);

  // Misses 1 & 2 hide worked/reveal; miss 3 returns worked + pendingContinue.
  const a1 = randomUUID();
  const try1 = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: a1, itemId: item1.itemId, value: { number: 11 } });
  assert.equal(try1.status, 200);
  assert.equal(try1.json.tryNumber, 1);
  assert.equal(try1.json.correct, false);
  assert.equal(try1.json.done, false);
  assert.equal(try1.json.pendingContinue, false);
  assert.equal(try1.json.worked, undefined);
  assert.equal(try1.json.reveal, undefined);
  noLeak(try1.json);

  // Attempt ID conflict across value/item.
  const conflictVal = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: a1, itemId: item1.itemId, value: { number: 12 } });
  assert.equal(conflictVal.status, 409);
  assert.equal(conflictVal.json.error, 'attempt_id_conflict');

  const try2 = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: item1.itemId, value: { number: 12 } });
  assert.equal(try2.json.tryNumber, 2);
  assert.equal(try2.json.done, false);
  noLeak(try2.json);

  const try3 = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: item1.itemId, value: { number: 13 } });
  assert.equal(try3.json.tryNumber, 3);
  assert.equal(try3.json.correct, false);
  assert.equal(try3.json.done, true);
  assert.equal(try3.json.pendingContinue, true);
  assert.ok(try3.json.worked?.answerText);
  assert.ok(try3.json.reveal.length <= 200);

  // Pending continue blocks further attempts until acknowledged.
  const blockedTry = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, { attemptId: randomUUID(), itemId: item1.itemId, value: { number: 42 } });
  assert.equal(blockedTry.status, 409);
  assert.equal(blockedTry.json.error, 'pending_continue');

  const cont = await studentA1.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: item1.itemId });
  assert.equal(cont.status, 200);
  const item2 = cont.json.sitting.item;
  assert.equal(item2.itemType, 'build-number');

  // Replaying continue on past item1 returns replayed without advancing item2.
  const contReplay = await studentA1.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: item1.itemId });
  assert.equal(contReplay.status, 200);
  assert.equal(contReplay.json.replayed, true);
  assert.equal(contReplay.json.sitting.item.itemId, item2.itemId);

  // Item-bound skip/hint on non-current item1 refused with 409 not_the_current_item.
  assert.equal((await studentA1.post(`/api/student/game-sittings/${sittingId}/skip`, { itemId: item1.itemId })).status, 409);
  assert.equal((await studentA1.post(`/api/student/game-sittings/${sittingId}/hint`, { itemId: item1.itemId })).status, 409);

  // Child's own valid build-number make-up (0 hundreds, 12 tens, 7 ones = 127).
  const bTry = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, {
    attemptId: randomUUID(), itemId: item2.itemId, value: { hundreds: 0, tens: 12, ones: 7 },
  });
  assert.equal(bTry.status, 200);
  assert.equal(bTry.json.correct, true);
  assert.equal(bTry.json.done, true);
  assert.equal(bTry.json.pendingContinue, false);
  assert.equal(bTry.json.worked.kind, 'child-build');
  assert.equal(bTry.json.worked.answerText, '120 + 7 = 127');

  // Lookup-first attempt replay STILL succeeds after sitting finished.
  const afterReplay = await studentA1.post(`/api/student/game-sittings/${sittingId}/attempts`, {
    attemptId: a1, itemId: item1.itemId, value: { number: 11 },
  });
  assert.equal(afterReplay.status, 200);
  assert.equal(afterReplay.json.replayed, true);
  assert.equal(afterReplay.json.tryNumber, 1);

  // Verify DB flags: try 1 scored=1 & assisted=1, try 2 scored=0 & assisted=1; tries 1 & 2 store NO worked_json.
  const flags = readDb((db) => db.prepare('SELECT try_number, scored, assisted, worked_json FROM child_game_try WHERE sitting_id = ? AND item_id = ? ORDER BY try_number').all(sittingId, item1.itemId).map((r) => ({ ...r })));
  assert.deepEqual(flags.map(({ try_number, scored, assisted }) => ({ try_number, scored, assisted })), [
    { try_number: 1, scored: 1, assisted: 1 },
    { try_number: 2, scored: 0, assisted: 1 },
    { try_number: 3, scored: 0, assisted: 1 },
  ]);
  assert.equal(flags[0].worked_json, null);
  assert.equal(flags[1].worked_json, null);
  assert.ok(flags[2].worked_json);

  // Zero writes to mastery/learning tables.
  assert.deepEqual(masterySnapshot(childA1), beforeMastery);
});

test('L5C-D4: start_key creator + joiner replay across completion, sitting 2, and game switch; mode mismatch conflicts', async () => {
  const kA = randomUUID();
  const kB = randomUUID();
  const s1A = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kA });
  assert.equal(s1A.status, 200);
  const id1 = s1A.json.sitting.id;

  // Joiner with different mode gets 409 sitting_already_open.
  const badMode = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'calm', startKey: randomUUID() });
  assert.equal(badMode.status, 409);
  assert.equal(badMode.json.error, 'sitting_already_open');

  // Joiner B with matching mode joins sitting 1 and records kB.
  const s1B = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kB });
  assert.equal(s1B.status, 200);
  assert.equal(s1B.json.joined, true);
  assert.equal(s1B.json.sitting.id, id1);

  // Target/mode mismatch on existing startKey returns 409 start_key_conflict.
  const clash = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'calm', startKey: kB });
  assert.equal(clash.status, 409);
  assert.equal(clash.json.error, 'start_key_conflict');

  // Complete sitting 1, start sitting 2, and switch parent game choice to v2.
  await playToFinish(studentA1, id1);
  const kA2 = randomUUID();
  const s2 = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kA2 });
  assert.equal(s2.status, 200);
  assert.notEqual(s2.json.sitting.id, id1);
  assert.equal((await famA.parent.post(`/api/parent/children/${childA1}/child-lessons/${L}/1/game`, {
    game: { gameId: 'standin', version: 2, manifestSha256: g2Sha },
  })).status, 200);

  // Both kA and kB STILL replay sitting 1 even while sitting 2 is open and game switched!
  const replayA = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kA });
  const replayB = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: kB });
  assert.equal(replayA.json.sitting.id, id1);
  assert.equal(replayA.json.replayed, true);
  assert.equal(replayB.json.sitting.id, id1);
  assert.equal(replayB.json.replayed, true);
  await playToFinish(studentA1, s2.json.sitting.id);
});

test('L5C-D4: SQLite triggers enforce atomic attempt rollback, start_key mode match, frozen pin, and append-only', () => {
  const s = readDb((db) => db.prepare('SELECT * FROM child_game_sitting WHERE child_id = ? LIMIT 1').get(childA1));
  assert.ok(s);
  writeDb((db) => {
    assert.throws(() => db.prepare('UPDATE child_game_sitting SET game_version = 2 WHERE id = ?').run(s.id), /cannot change ownership, pin/);
    assert.throws(() => db.prepare('UPDATE child_game_sitting SET finished = 0 WHERE id = ?').run(s.id), /cannot change ownership, pin/);
    assert.throws(() => db.prepare('DELETE FROM child_game_sitting WHERE id = ?').run(s.id), /append-only/);
    assert.throws(() => db.prepare(
      'INSERT INTO child_game_start_key (family_id, child_id, start_key, lesson_id, lesson_version, stage_name, mode, sitting_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
    ).run(s.family_id, s.child_id, randomUUID(), s.lesson_id, s.lesson_version, s.stage_name, s.mode === 'fast' ? 'calm' : 'fast', s.id), /start key must match/);
    assert.throws(() => db.prepare('DELETE FROM child_game_start_key WHERE sitting_id = ?').run(s.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_item WHERE sitting_id = ?').run(s.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_hint WHERE sitting_id = ?').run(s.id), /append-only/);
    assert.throws(() => db.prepare('DELETE FROM child_game_try WHERE sitting_id = ?').run(s.id), /append-only/);
    // Closed sitting attempt insert must abort even when try_number, scored, assisted, and current_index match.
    const lastIdx = s.item_count - 1;
    const item = db.prepare('SELECT item_id, tries_used FROM child_game_item WHERE sitting_id = ? AND idx = ?').get(s.id, lastIdx);
    const hasHint = Boolean(db.prepare('SELECT 1 FROM child_game_hint WHERE sitting_id = ? AND item_id = ?').get(s.id, item.item_id));
    db.prepare('UPDATE child_game_item SET settled = 0, pending_continue = 0 WHERE sitting_id = ? AND item_id = ?').run(s.id, item.item_id);
    db.prepare('UPDATE child_game_sitting SET current_index = ? WHERE id = ?').run(lastIdx, s.id);
    const nextTry = item.tries_used + 1;
    try {
      assert.throws(() => db.prepare(
        `INSERT INTO child_game_try (id, family_id, child_id, sitting_id, item_id, attempt_id, try_number, value_json, canonical_value, correct, done, scored, assisted, worked_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, '{}', '{}', 0, 0, ?, ?, NULL, 1)`,
      ).run(randomUUID(), s.family_id, s.child_id, s.id, item.item_id, randomUUID(), nextTry, nextTry === 1 ? 1 : 0, hasHint ? 1 : 0), /invalid child game attempt state/);
    } finally {
      db.prepare('UPDATE child_game_item SET settled = 1 WHERE sitting_id = ? AND item_id = ?').run(s.id, item.item_id);
      db.prepare('UPDATE child_game_sitting SET current_index = ? WHERE id = ?').run(s.current_index, s.id);
    }
  });
});

test('G12: sibling and cross-family isolation plus X-Gek-For mismatch refusal', async () => {
  const made = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  assert.equal(made.status, 200);
  const sid = made.json.sitting.id;
  const itemId = made.json.sitting.item.itemId;

  // Sibling A2 and cross-family child B both get 404.
  for (const other of [studentA2, famB.student]) {
    assert.equal((await other.get(`/api/student/game-sittings/${sid}`)).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/attempts`, { attemptId: randomUUID(), itemId, value: { number: 42 } })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/skip`, { itemId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/hint`, { itemId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/continue`, { itemId })).status, 404);
    assert.equal((await other.post(`/api/student/game-sittings/${sid}/state`, { state: { v: 1 } })).status, 404);
  }
  // X-Gek-For mismatch is rejected with 409 wrong_child.
  const wrongFor = await studentA1.post(`/api/student/game-sittings/${sid}/hint`, { itemId }, { headers: { 'x-gek-for': `${famA.familyId}.${childA2}` } });
  assert.equal(wrongFor.status, 409);
  assert.equal(wrongFor.json.error, 'wrong_child');
  // Cross-family parent cannot read /work.
  assert.equal((await famB.parent.get(`/api/parent/children/${childA1}/child-lessons/${L}/1/work`)).status, 404);
  await playToFinish(studentA1, sid);
});

test('G11 + G15: withdrawn game stays 404 on /b/, serves pinned /resume/<pass>/, rejects bad passes & disk-tampered theme', async () => {
  // Switch A1 back to v1, open sitting, then withdraw v1.
  assert.equal((await famA.parent.post(`/api/parent/children/${childA1}/child-lessons/${L}/1/game`, {
    game: { gameId: 'standin', version: 1, manifestSha256: g1Sha },
  })).status, 200);
  const s = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  assert.equal(s.status, 200);
  const sid = s.json.sitting.id;

  // Stop lesson for A1 briefly to verify top-level resumableGames, then bring back.
  assert.equal((await famA.parent.post(`/api/parent/children/${childA1}/child-lessons/${L}/1/stop`)).status, 200);
  const stoppedList = await studentA1.get('/api/student/worksheets');
  assert.ok(stoppedList.json.resumableGames.some((r) => r.id === sid));
  assert.equal((await famA.parent.post(`/api/parent/children/${childA1}/child-lessons/${L}/1/bring-back`)).status, 200);

  // Withdraw standin v1.
  assert.equal((await operator.post('/api/operator/games/standin/1/withdraw', { reason: 'TEST withdraw for L5c resume check' })).status, 200);

  // Public /b/ must now return 404.
  assert.equal((await fetchGame('/b/standin/1/index.html')).status, 404);

  // /play.html?role=student&sitting=<id> mints resume pass and narrows frame-src CSP.
  const headPlay = await fetchPlayHtml(studentA1, `?role=student&sitting=${sid}`);
  assert.equal(headPlay.status, 200);
  const metaMatch = /<meta name="gek-resume-pass" content="([A-Za-z0-9_-]{32,96})">/.exec(headPlay.text);
  assert.ok(metaMatch, 'expected gek-resume-pass meta tag');
  const pass = metaMatch[1];
  const csp = headPlay.headers.get('content-security-policy') || '';
  assert.ok(csp.includes(`frame-src ${server.gameOrigin}/resume/${pass}/index.html`), `unexpected CSP: ${csp}`);

  // /resume/<pass>/index.html serves with sandbox + frame-ancestors + no-referrer + no-store; POST is 405.
  const okRes = await fetchGame(`/resume/${pass}/index.html?t=test-theme.1`);
  assert.equal(okRes.status, 200);
  assert.match(okRes.headers.get('content-security-policy') || '', /sandbox allow-scripts/);
  assert.match(okRes.headers.get('content-security-policy') || '', new RegExp(`frame-ancestors ${server.siteOrigin}`));
  assert.equal(okRes.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(okRes.headers.get('cache-control'), 'no-store');
  assert.equal((await fetchGame(`/resume/${pass}/index.html`, { method: 'POST' })).status, 405);
  assert.equal((await fetchGame(`/resume/${pass}/index.html?t=other-theme.1`)).status, 404);

  // G11: Disk-tampered theme file or theme.json returns 404.
  assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 200);
  try {
    writeFileSync(badgeFile, '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>');
    assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 404);
  } finally {
    writeFileSync(badgeFile, badgeOrig);
  }
  try {
    writeFileSync(themeJsonFile, `${themeJsonOrig} `);
    assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 404);
  } finally {
    writeFileSync(themeJsonFile, themeJsonOrig);
  }
  assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 200);

  // Finish sitting -> pass is explicitly revoked in DB and returns 404!
  await playToFinish(studentA1, sid);
  const revokedRow = readDb((db) => db.prepare('SELECT revoked_at FROM child_game_resume_pass WHERE pass_hash = ?').get(sha256Hex(Buffer.from(pass, 'utf8'))));
  assert.ok(revokedRow?.revoked_at > 0, 'completion must revoke resume pass in DB');
  assert.equal((await fetchGame(`/resume/${pass}/index.html`)).status, 404);

  // Switch A1 to released v2 to open a sitting for revoked-on-open and expired-pass negative controls.
  assert.equal((await famA.parent.post(`/api/parent/children/${childA1}/child-lessons/${L}/1/game`, {
    game: { gameId: 'standin', version: 2, manifestSha256: g2Sha },
  })).status, 200);
  const draftPass = 'D'.repeat(43);
  const passHash = sha256Hex(Buffer.from(draftPass, 'utf8'));
  const validSess = readDb((db) => db.prepare("SELECT token_hash, family_id, child_id, expires_at FROM session WHERE role = 'student' AND child_id = ? LIMIT 1").get(childA1));
  const openSitting = await studentA1.post(`/api/student/worksheets/${L}/1/game-sittings`, { stage: 'stage-1', mode: 'fast', startKey: randomUUID() });
  assert.equal(openSitting.status, 200, JSON.stringify(openSitting.json));
  writeDb((db) => {
    db.prepare(
      `INSERT INTO child_game_resume_pass (pass_hash, family_id, child_id, sitting_id, session_token_hash, game_id, game_version, manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, 'standin', 2, ?, 'test-theme', 1, ?, ?, NULL)`,
    ).run(passHash, validSess.family_id, validSess.child_id, openSitting.json.sitting.id, validSess.token_hash, g2Sha, Date.now(), validSess.expires_at);
  });
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 200);
  // Revoked pass on an OPEN sitting -> 404.
  writeDb((db) => db.prepare('UPDATE child_game_resume_pass SET revoked_at = ? WHERE pass_hash = ?').run(Date.now(), passHash));
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 404);
  // Expired pass on an OPEN sitting -> 404.
  writeDb((db) => db.prepare('UPDATE child_game_resume_pass SET revoked_at = NULL, expires_at = 1 WHERE pass_hash = ?').run(passHash));
  assert.equal((await fetchGame(`/resume/${draftPass}/index.html`)).status, 404);
  await playToFinish(studentA1, openSitting.json.sitting.id);

  // Parent /work shows gameSittings including withdrawn v1 history!
  const work = await famA.parent.get(`/api/parent/children/${childA1}/child-lessons/${L}/1/work`);
  assert.equal(work.status, 200);
  assert.ok(Array.isArray(work.json.gameSittings) && work.json.gameSittings.length >= 2);
  assert.ok(work.json.gameSittings.some((gs) => gs.gameWithdrawn === true && gs.gameVersion === 1));
  const emptyWork = await famA.parent.get(`/api/parent/children/${childA2}/child-lessons/${L}/1/work`);
  assert.equal(emptyWork.status, 200);
  assert.deepEqual(emptyWork.json.gameSittings, []);
});

test('L5C-D3: queue.js validates game-attempt bound receipts and isolates per-sitting errors', () => {
  const op = {
    opId: randomUUID(),
    kind: 'game-attempt',
    sessionId: randomUUID(),
    body: { attemptId: '', itemId: 'g-1-abcd', value: { number: 42 } },
  };
  op.body.attemptId = op.opId;
  const who = 'fam1.child1';
  assert.equal(wellFormed(op), true);
  assert.equal(wellFormed({ ...op, body: { ...op.body, itemId: '' } }), false);

  const base = { saved: true, owner: who, sittingId: op.sessionId, attemptId: op.opId, itemId: op.body.itemId };
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), true);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: false, worked: { answerText: '42', gameMessage: '42' }, reveal: '42' }, op, who), true);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: true, pendingContinue: true, worked: { answerText: '42', gameMessage: '42' }, reveal: '42' }, op, who), true);

  // All 6 impossible (tryNumber, correct, done, pendingContinue) combinations rejected!
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: true, worked: { answerText: '42' } }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 3, correct: false, done: true, pendingContinue: false, worked: { answerText: '42' } }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: true, pendingContinue: true, worked: { answerText: '42' } }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 2, correct: false, done: false, pendingContinue: true }, op, who), false);

  // Early worked/reveal and missing worked when done rejected!
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false, worked: { answerText: '42' } }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: false, done: false, pendingContinue: false, reveal: '42' }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, tryNumber: 1, correct: true, done: true, pendingContinue: false }, op, who), false);

  // Owner / sitting / attempt / item mismatch rejected!
  assert.equal(validGameAttemptReceipt({ ...base, owner: 'other.child', tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, sittingId: randomUUID(), tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, attemptId: randomUUID(), tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);
  assert.equal(validGameAttemptReceipt({ ...base, itemId: 'other', tryNumber: 1, correct: false, done: false, pendingContinue: false }, op, who), false);

  // Per-sitting isolation: 5xx / 408 / 429 on game-attempt -> 'unavailable', NOT global 'offline'.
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
  const db = new LocalD1(path.join(server.dataDir, 'gek.sqlite'));
  const origPrepare = db.prepare.bind(db);
  db.prepare = (sql) => {
    if (String(sql).includes('FROM child_game_sitting')) {
      return {
        bind: () => ({
          all: async () => { throw new Error('simulated game history failure'); },
          first: async () => { throw new Error('simulated game history failure'); },
          run: async () => { throw new Error('simulated game history failure'); },
        }),
      };
    }
    return origPrepare(sql);
  };
  try {
    const cookie = [...famA.parent.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
    const req = new Request(`${server.apiOrigin}/api/parent/children/${childA1}/child-lessons/${L}/1/work`, {
      method: 'GET',
      headers: { origin: server.siteOrigin, cookie },
    });
    const res = await handle(req, {
      db,
      config: validateConfig({ SITE_ORIGINS: server.siteOrigin, SIGNUP: 'allowed', ALLOW_TEST_PACKS: '1' }),
      clientAddress: '127.0.0.1',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.sections && typeof body.sections === 'object');
    assert.deepEqual(body.gameSittings, []);
    assert.equal(body.gameSittingsUnavailable, true);
  } finally {
    db.close();
  }
});
