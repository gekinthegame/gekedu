// Lesson format part L5b (docs/LESSON_FORMAT_L5.md sections 4 and 5): operator & parent game
// previews, draft passes, worked answers, timeout calm mode, hash integrity, and actor isolation.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runServer } from '../helpers/server.mjs';
import { Browser, setupOperator, operatorLogin, studentLogin } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { STANDIN, writeLesson } from '../helpers/lesson-fixture.mjs';
import { testKits } from '../helpers/lesson-library.mjs';
import { FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';
import { workedAnswer, greedyBuild, formatBuildSum } from '../../api/src/game-worked.js';
import { fromBase64, toBase64 } from '../../api/src/lessons.js';

const L = encodeURIComponent('grade-2/math/test-lesson');
const PASS_RE = /[A-Za-z0-9_-]{32,96}/;
const sha256Hex = (buf) => createHash('sha256').update(buf).digest('hex');

let roots = [];
let server;
let operator;
let operatorKey;
let famA;
let famB;
let studentA;
let recoveryA;
let lessonSha;
let gameManifestSha;

function snapshotFamilyDb(dataDir) {
  const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    const out = {};
    for (const table of [...FAMILY_TABLES, ...LEARNING_TABLES]) {
      if (table === 'session') continue;
      out[table] = db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all();
    }
    return JSON.stringify(out);
  } finally {
    db.close();
  }
}

async function fetchGame(urlPath, { method = 'GET' } = {}) {
  const res = await fetch(`${server.gameOrigin}${urlPath}`, { method });
  return { status: res.status, headers: res.headers, text: method === 'HEAD' ? '' : await res.text() };
}

before(async () => {
  const kits = testKits();
  writeFileSync(path.join(kits.root, 'test-theme', 'v1', 'badge.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>');
  mkdirSync(path.join(kits.root, 'other-theme', 'v1'), { recursive: true });
  writeFileSync(path.join(kits.root, 'other-theme', 'v1', 'theme.json'), JSON.stringify({ schema: 1, themeId: 'other-theme', version: 1, title: 'OTHER THEME', requiresAccuracyReview: false }));
  writeFileSync(path.join(kits.root, 'other-theme', 'v1', 'badge.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="8" height="8"/></svg>');
  const gameDir = mkdtempSync(path.join(tmpdir(), 'gek-gprev-games-'));
  cpSync(STANDIN, path.join(gameDir, 'standin', '1'), { recursive: true });
  cpSync(STANDIN, path.join(gameDir, 'standin', '2'), { recursive: true });
  const mV2 = JSON.parse(readFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), 'utf8'));
  mV2.version = 2;
  writeFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), JSON.stringify(mV2, null, 2));
  cpSync(STANDIN, path.join(gameDir, 'standin-two', '1'), { recursive: true });
  const mTwo = JSON.parse(readFileSync(path.join(gameDir, 'standin-two', '1', 'manifest.json'), 'utf8'));
  mTwo.id = 'standin-two';
  writeFileSync(path.join(gameDir, 'standin-two', '1', 'manifest.json'), JSON.stringify(mTwo, null, 2));
  const lessonDir = mkdtempSync(path.join(tmpdir(), 'gek-gprev-lessons-'));
  const written = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.stages = [
      { name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-n3', 'g-b1'] } }] },
      { name: 'stage-1', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] },
    ];
  });
  const written2 = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.lessonId = 'grade-2/math/unreleased-lesson';
    f.key.lessonId = 'grade-2/math/unreleased-lesson';
    f.lesson.stages = [{ name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] }];
  });
  const written3 = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.version = 2;
    f.key.version = 2;
    f.lesson.game = { ...f.lesson.game, bundleId: 'standin-two' };
    f.lesson.stages = [{ name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] }];
  });
  cpSync(written, path.join(lessonDir, 'a', 'v1'), { recursive: true });
  cpSync(written2, path.join(lessonDir, 'b', 'v1'), { recursive: true });
  cpSync(written3, path.join(lessonDir, 'c', 'v2'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  rmSync(written2, { recursive: true, force: true });
  rmSync(written3, { recursive: true, force: true });
  roots = [kits.root, gameDir, lessonDir];

  server = await runServer({
    env: {
      GEK_TEST_GAME_DIR: gameDir,
      GEK_TEST_LESSON_DIR: lessonDir,
      GEK_TEST_THEME_DIR: kits.root,
    },
  });

  operator = new Browser(server);
  ({ passkey: operatorKey } = await setupOperator(operator));
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);
  famA = await httpFamily({ server, children: ['Adabelle'] });
  famB = await httpFamily({ server, children: ['Cyprian'] });

  studentA = famA.student;

  const rot = (await famA.parent.post('/api/parent/recovery-code/rotate')).json.recoveryCode;
  recoveryA = new Browser(server);
  assert.equal((await recoveryA.post('/api/parent/recover', { recoveryCode: rot })).status, 200);

  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    lessonSha = db.prepare("SELECT sha256 FROM library_lesson WHERE lesson_id = 'grade-2/math/test-lesson' AND version = 1").get()?.sha256;
    gameManifestSha = db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 1").get()?.manifest_sha256;
  } finally {
    db.close();
  }
  assert.ok(lessonSha && gameManifestSha, `missing lessonSha=${lessonSha} or gameManifestSha=${gameManifestSha}`);
});

after(async () => {
  await server?.stop();
  for (const r of roots) rmSync(r, { recursive: true, force: true });
});

test('G14: workedAnswer computes own build sums, greedy one-way builds, and bounds gameMessage at 200 chars', () => {
  const caps = { hundreds: 1, tens: 20, ones: 20 };
  const pieces = ['hundreds', 'tens', 'ones'];
  assert.deepEqual(greedyBuild(234, pieces, caps), { hundreds: 1, tens: 13, ones: 4 });
  assert.equal(formatBuildSum({ hundreds: 1, tens: 13, ones: 4 }, 234), '100 + 130 + 4 = 234');

  const own = workedAnswer({ itemType: 'build-number', data: { pieces, caps }, keyEntry: { answer: 234, explanation: 'Exp.' }, value: { hundreds: 0, tens: 23, ones: 4 }, correct: true });
  assert.equal(own.answerText, '230 + 4 = 234');
  assert.equal(own.gameMessage, '230 + 4 = 234');

  const miss = workedAnswer({ itemType: 'build-number', data: { pieces, caps }, keyEntry: { answer: 234, explanation: 'Exp.' }, value: { hundreds: 0, tens: 0, ones: 1 }, correct: false });
  assert.equal(miss.answerText, 'One way: 100 + 130 + 4 = 234');
  assert.equal(miss.gameMessage, 'One way: 100 + 130 + 4 = 234');

  const exact200 = 'a'.repeat(200);
  const w200 = workedAnswer({ itemType: 'choose-one', data: { options: [{ id: 'o1', label: exact200 }] }, keyEntry: { answer: 'o1', explanation: 'E'.repeat(599) }, value: { option: 'o2' }, correct: false });
  assert.equal(w200.gameMessage, exact200);
  assert.equal(w200.explanation.length, 599);

  const over201 = 'b'.repeat(201);
  const w201 = workedAnswer({ itemType: 'choose-one', data: { options: [{ id: 'o1', label: over201 }] }, keyEntry: { answer: 'o1', explanation: 'Full.' }, value: { option: 'o2' }, correct: false });
  assert.equal(w201.gameMessage, null);
  assert.equal(w201.answerText, over201);
  assert.equal(w201.explanation, 'Full.');
});

test('G7 + G8 + G14 + G2: operator preview hides keys early, persists timeout calm mode and worked continue, and unlocks release only on completion', async () => {
  const start = await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1, stage: 'stage-2', mode: 'fast',
  });
  assert.equal(start.status, 200);
  const { sitting, draftPass } = start.json;
  assert.ok(PASS_RE.test(draftPass));
  assert.equal(sitting.entry, 'index.html');
  assert.deepEqual(sitting.itemTypes, ['number-entry', 'build-number']);
  assert.deepEqual(sitting.theme, { id: 'test-theme', version: 1, files: ['badge.svg'] });
  assert.equal(sitting.total, 3);
  assert.equal(sitting.item.itemId, sitting.item.itemId);
  assert.equal(sitting.item.prompt.includes('2 more than 40'), true);

  // Incomplete preview must NOT unlock game release, and parent cannot preview draft game/lesson
  const preRel = await operator.post('/api/operator/games/standin/1/release', { manifestSha256: gameManifestSha, played: true });
  assert.equal(preRel.status, 409);
  assert.equal((await famA.parent.post('/api/parent/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).status, 404);

  // G7: No early key/answer/explanation leak in start, GET, hint, or tries 1 & 2
  const leakCheck = (obj) => {
    const s = JSON.stringify(obj);
    assert.equal(s.includes('TEST EXPLANATION'), false);
    assert.equal(s.includes('"answer"'), false);
    assert.equal(s.includes('"explanation"'), false);
    assert.equal(obj.worked ?? obj.sitting?.worked ?? null, null);
    assert.equal(obj.reveal, undefined);
    assert.equal(s.includes('"is":42'), false);
  };
  leakCheck(start.json);
  const loaded = await operator.get(`/api/operator/game-previews/${sitting.id}`);
  leakCheck(loaded.json);
  const hint1 = await operator.post(`/api/operator/game-previews/${sitting.id}/hint`, { itemId: sitting.item.itemId });
  assert.equal(hint1.status, 200);
  leakCheck(hint1.json);

  const id1 = sitting.item.itemId;
  const t1 = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item1-try1', itemId: id1, value: { number: 10 } });
  assert.equal(t1.status, 200);
  assert.equal(t1.json.correct, false);
  assert.equal(t1.json.done, false);
  leakCheck(t1.json);

  const t2 = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item1-try2', itemId: id1, value: { number: 11 } });
  assert.equal(t2.status, 200);
  assert.equal(t2.json.done, false);
  leakCheck(t2.json);

  // G8: Timeout sets noClock=true, preserves order & tryNumber=3 across reload, is idempotent, clears on next item
  const sk1 = await operator.post(`/api/operator/game-previews/${sitting.id}/skip`, { itemId: id1 });
  assert.deepEqual(sk1.json, { ok: true, itemId: id1, noClock: true });
  const sk2 = await operator.post(`/api/operator/game-previews/${sitting.id}/skip`, { itemId: id1 });
  assert.deepEqual(sk2.json, { ok: true, itemId: id1, noClock: true });

  const reloadedAfterSkip = (await operator.get(`/api/operator/game-previews/${sitting.id}`)).json.sitting;
  assert.equal(reloadedAfterSkip.noClock, true);
  assert.equal(reloadedAfterSkip.done, 0);
  assert.equal(reloadedAfterSkip.item.itemId, id1);
  assert.equal(reloadedAfterSkip.item.tryNumber, 3);

  const t3 = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item1-try3', itemId: id1, value: { number: 42 } });
  assert.equal(t3.status, 200);
  assert.equal(t3.json.correct, true);
  assert.equal(t3.json.done, true);

  // G14: Item 2 starts with noClock=false; 3 wrong tries trigger pendingContinue + reload persistence
  const s2 = (await operator.get(`/api/operator/game-previews/${sitting.id}`)).json.sitting;
  assert.equal(s2.noClock, false);
  const id2 = s2.item.itemId;
  await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item2-try1', itemId: id2, value: { number: 1 } });
  await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item2-try2', itemId: id2, value: { number: 2 } });
  const m3 = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item2-try3', itemId: id2, value: { number: 3 } });
  assert.equal(m3.json.correct, false);
  assert.equal(m3.json.done, true);
  assert.equal(m3.json.pendingContinue, true);
  assert.equal(m3.json.worked.answerText, '43');
  assert.equal(m3.json.worked.explanation, 'TEST EXPLANATION.');
  assert.equal(m3.json.reveal, '43');

  const blocked = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, { attemptId: 'att-item2-extra', itemId: id2, value: { number: 43 } });
  assert.equal(blocked.status, 409);
  const pendingReload = (await operator.get(`/api/operator/game-previews/${sitting.id}`)).json.sitting;
  assert.equal(pendingReload.pendingContinue, true);
  assert.equal(pendingReload.item, null);
  assert.equal(pendingReload.worked.answerText, '43');

  const cont = await operator.post(`/api/operator/game-previews/${sitting.id}/continue`, { itemId: id2 });
  assert.equal(cont.status, 200);
  assert.equal(cont.json.sitting.pendingContinue, false);
  const id3 = cont.json.sitting.item.itemId;

  // Complete final build-number item (127 = 12 tens + 7 ones)
  const fin = await operator.post(`/api/operator/game-previews/${sitting.id}/attempts`, {
    attemptId: 'att-item3-try1', itemId: id3, value: { hundreds: 0, tens: 12, ones: 7 },
  });
  assert.equal(fin.status, 200);
  assert.equal(fin.json.correct, true);
  assert.equal(fin.json.worked.answerText, '120 + 7 = 127');

  const doneView = (await operator.get(`/api/operator/game-previews/${sitting.id}`)).json.sitting;
  assert.equal(doneView.finished, true);
  assert.equal(doneView.completionRecorded, true);

  // G2: Exact hashes recorded & release unlocked
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    const pv = db.prepare("SELECT * FROM library_game_preview WHERE game_id = 'standin' AND lesson_id = 'grade-2/math/test-lesson' ORDER BY rowid DESC LIMIT 1").get();
    assert.equal(pv.manifest_sha256, gameManifestSha);
    assert.equal(pv.lesson_sha256, lessonSha);
  } finally {
    db.close();
  }
  assert.equal((await operator.post('/api/operator/games/standin/1/release', { manifestSha256: gameManifestSha, played: true })).status, 200);
  assert.equal((await operator.post(`/api/operator/lessons/${L}/1/release`, { sha256: lessonSha, played: true })).status, 200);
});

test('G13: draft pass headers, CSP, theme kit, traversal, revocation, expiry, logout, idle, and newer operator sign-in', async () => {
  const start = await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1, stage: 'stage-2', mode: 'fast',
  });
  assert.equal(start.status, 200);
  const { sitting, draftPass } = start.json;

  // Valid GET & HEAD without any cookie, plus pinned theme
  const entry = await fetchGame(`/draft/${draftPass}/index.html?t=test-theme.1`);
  assert.equal(entry.status, 200);
  const csp = entry.headers.get('content-security-policy') || '';
  assert.ok(csp.includes(`frame-ancestors ${server.siteOrigin}`));
  assert.ok(csp.includes('sandbox allow-scripts'));
  assert.ok(csp.includes(`${server.gameOrigin}/t/test-theme/1/`));
  assert.equal(entry.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(entry.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(entry.headers.get('cache-control'), 'no-store');
  assert.equal((await fetchGame(`/draft/${draftPass}/index.html`, { method: 'HEAD' })).status, 200);
  assert.equal((await fetchGame('/t/test-theme/1/badge.svg')).status, 200);

  // Refusals: POST, bad pass, outside-manifest, traversal, non-existent bundle version; pass never echoed
  assert.equal((await fetchGame(`/draft/${draftPass}/index.html`, { method: 'POST' })).status, 405);
  const fakePass = 'x'.repeat(40);
  const bad = await fetchGame(`/draft/${fakePass}/index.html`);
  assert.equal(bad.status, 404);
  assert.equal(bad.text, '');
  assert.equal(JSON.stringify([...bad.headers]).includes(fakePass), false);
  assert.equal((await fetchGame('/b/standin/1/index.html?t=other-theme.1')).status, 200);
  assert.equal((await fetchGame(`/draft/${draftPass}/index.html?t=other-theme.1`)).status, 404);
  assert.equal((await fetchGame(`/draft/${draftPass}/not-in-manifest.js`)).status, 404);
  assert.equal((await fetchGame(`/draft/${draftPass}/../index.html`)).status, 404);
  assert.equal((await fetchGame('/b/standin/99/index.html')).status, 404);
  assert.equal(server.output().includes(draftPass), false);

  // /play.html narrows frame-src per request
  const playB = await fetch(`${server.siteOrigin}/play.html?b=standin.1`);
  assert.ok((playB.headers.get('content-security-policy') || '').includes(`frame-src ${server.gameOrigin}/b/standin/1/index.html`));
  const playAnonDraft = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`);
  assert.ok((playAnonDraft.headers.get('content-security-policy') || '').includes("frame-src 'none'"));
  const playOpDraft = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`, {
    headers: { cookie: `gek_o=${operator.cookies.get('gek_o')}` },
  });
  const opDraftCsp = playOpDraft.headers.get('content-security-policy') || '';
  assert.match(opDraftCsp, new RegExp(`frame-src ${server.gameOrigin}/draft/[A-Za-z0-9_-]{32,96}/index\\.html(;|$)`));
  assert.equal(opDraftCsp.includes(`frame-src ${server.gameOrigin}/draft/;`), false);
  const playNone = await fetch(`${server.siteOrigin}/play.html`);
  assert.ok((playNone.headers.get('content-security-policy') || '').includes("frame-src 'none'"));

  // Leave revokes pass immediately
  assert.equal((await operator.post(`/api/operator/game-previews/${sitting.id}/end`, {})).status, 200);
  assert.equal((await fetchGame(`/draft/${draftPass}/index.html`)).status, 404);

  // 16-min operator idle timeout (< 30m pass expiry) revokes draft pass immediately
  const sIdle = (await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).json;
  assert.equal((await fetchGame(`/draft/${sIdle.draftPass}/index.html`)).status, 200);
  server.setControl({ clockOffsetMs: 16 * 60 * 1000 });
  assert.equal((await fetchGame(`/draft/${sIdle.draftPass}/index.html`)).status, 404);
  server.setControl({ clockOffsetMs: 0 });
  assert.equal((await operatorLogin(operator, operatorKey)).status, 200);

  // 30-min clock expiry revokes pass even without waiting
  const sExp = (await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).json;
  server.setControl({ clockOffsetMs: 31 * 60 * 1000 });
  assert.equal((await fetchGame(`/draft/${sExp.draftPass}/index.html`)).status, 404);
  server.setControl({ clockOffsetMs: 0 });
  assert.equal((await operatorLogin(operator, operatorKey)).status, 200);

  // Explicit logout revokes pass
  const sOut = (await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).json;
  assert.equal((await fetchGame(`/draft/${sOut.draftPass}/index.html`)).status, 200);
  assert.equal((await operator.post('/api/logout', { operator: true })).status, 200);
  assert.equal((await fetchGame(`/draft/${sOut.draftPass}/index.html`)).status, 404);
  assert.equal((await operatorLogin(operator, operatorKey)).status, 200);

  // Newer operator sign-in in another browser revokes old pass immediately
  const sNew = (await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).json;
  assert.equal((await fetchGame(`/draft/${sNew.draftPass}/index.html`)).status, 200);
  const op2 = new Browser(server);
  assert.equal((await operatorLogin(op2, operatorKey)).status, 200);
  assert.equal((await fetchGame(`/draft/${sNew.draftPass}/index.html`)).status, 404);
  operator = op2;
});

test('G11: tampered stored game content or manifest in SQLite is refused by the game server', async () => {
  assert.equal((await fetchGame('/b/standin/1/game.css')).status, 200);
  const sTamper = (await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1,
  })).json;
  assert.equal((await fetchGame(`/draft/${sTamper.draftPass}/game.css`)).status, 200);
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
  const fileRow = db.prepare("SELECT f.sha256, c.content FROM library_game_file f JOIN library_game_content c ON c.sha256 = f.sha256 WHERE f.game_id = 'standin' AND f.version = 1 AND f.path = 'game.css'").get();
  const gameRow = db.prepare("SELECT manifest FROM library_game WHERE game_id = 'standin' AND version = 1").get();
  const triggerDef = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name IN ('library_game_content_no_update', 'library_game_content_frozen')").all();
  try {
    const tampered = toBase64(Buffer.from(`${new TextDecoder().decode(fromBase64(fileRow.content))} `));
    db.prepare('DROP TRIGGER IF EXISTS library_game_content_no_update').run();
    db.prepare('DROP TRIGGER IF EXISTS library_game_content_frozen').run();
    db.prepare('UPDATE library_game_content SET content = ? WHERE sha256 = ?').run(tampered, fileRow.sha256);
    assert.equal((await fetchGame('/b/standin/1/game.css')).status, 404);
    assert.equal((await fetchGame(`/draft/${sTamper.draftPass}/game.css`)).status, 404);
    db.prepare('UPDATE library_game_content SET content = ? WHERE sha256 = ?').run(fileRow.content, fileRow.sha256);

    db.prepare('UPDATE library_game SET manifest = ? WHERE game_id = ? AND version = 1').run(`${gameRow.manifest} `, 'standin');
    assert.equal((await fetchGame('/b/standin/1/index.html')).status, 404);
  } finally {
    db.prepare('UPDATE library_game_content SET content = ? WHERE sha256 = ?').run(fileRow.content, fileRow.sha256);
    db.prepare('UPDATE library_game SET manifest = ? WHERE game_id = ? AND version = 1').run(gameRow.manifest, 'standin');
    for (const t of triggerDef) db.exec(t.sql);
    db.close();
  }
  assert.equal((await fetchGame('/b/standin/1/game.css')).status, 200);
});

test('G12 + G9: role isolation holds and parent previews before and after child assignment leave zero family/learning changes', async () => {
  const payload = { gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1, stage: 'stage-2' };
  const anon = new Browser(server);
  assert.equal((await anon.post('/api/parent/game-previews', payload)).status, 401);
  assert.equal((await studentA.post('/api/parent/game-previews', payload)).status, 403);
  assert.equal((await studentA.post('/api/operator/game-previews', payload)).status, 401);
  assert.equal((await recoveryA.post('/api/parent/game-previews', payload)).status, 403);
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...payload, gameVersion: 99 })).status, 404);
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...payload, lessonVersion: 99 })).status, 404);
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...payload, lessonId: 'grade-2/math/unreleased-lesson' })).status, 404);

  const before = snapshotFamilyDb(server.dataDir);
  // Parent A previews BEFORE assigning lesson to child
  const p1 = await famA.parent.post('/api/parent/game-previews', { ...payload, mode: 'calm' });
  assert.equal(p1.status, 200);
  const ps1 = p1.json.sitting;
  assert.equal((await famB.parent.get(`/api/parent/game-previews/${ps1.id}`)).status, 404);
  assert.equal((await operator.get(`/api/operator/game-previews/${ps1.id}`)).status, 404);

  const a1 = await famA.parent.post(`/api/parent/game-previews/${ps1.id}/attempts`, { attemptId: 'parent-attempt-1', itemId: ps1.item.itemId, value: { number: 42 } });
  assert.equal(a1.status, 200);
  assert.equal(a1.json.correct, true);
  assert.equal(snapshotFamilyDb(server.dataDir), before, 'zero family/learning DB changes before assignment');

  // Assign lesson to Adabelle, then parent previews again
  const given = await famA.parent.post('/api/parent/child-lessons/give', {
    lessonId: 'grade-2/math/test-lesson', version: 1, sha256: lessonSha,
    childIds: [famA.children[0]], game: { gameId: 'standin', version: 1, manifestSha256: gameManifestSha },
  });
  assert.equal(given.status, 200);
  const assignedSnap = snapshotFamilyDb(server.dataDir);
  const p2 = await famA.parent.post('/api/parent/game-previews', { ...payload, mode: 'fast' });
  assert.equal(p2.status, 200);
  assert.equal((await famA.parent.post(`/api/parent/game-previews/${p2.json.sitting.id}/end`, {})).status, 200);
  assert.equal(snapshotFamilyDb(server.dataDir), assignedSnap, 'zero family/learning DB changes after assignment');
});

test('K12: server boots cleanly without lessonMarking and refuses preview start with content_unavailable', async () => {
  const noMark = await runServer({ env: { GEK_TEST_NO_MARKING: '1' } });
  try {
    const b = new Browser(noMark);
    await setupOperator(b);
    const health = await b.get('/api/health');
    assert.equal(health.status, 200);
    const r = await b.post('/api/operator/game-previews', { gameId: 'x', gameVersion: 1, lessonId: 'y', lessonVersion: 1 });
    assert.equal(r.status, 409);
    assert.equal(r.json.error, 'content_unavailable');
  } finally {
    await noMark.stop();
  }
});

test('L5B-2 + L5B-3 + L5B-6: active session keepalive, startKey, capped resume, replayable continue, and ended refusal', async () => {
  const sess = (await operator.get('/api/session')).json;
  assert.equal((await operator.post('/api/operator/active', { session: sess.operatorSessionId })).status, 200);
  assert.equal((await operator.post('/api/operator/active', {})).status, 409);
  const pSess = (await famA.parent.get('/api/session')).json;
  assert.equal((await famA.parent.post('/api/parent/active', { session: pSess.sessionId })).status, 200);
  assert.equal((await famA.parent.post('/api/parent/active', {})).status, 409);

  // L5B-3: startKey idempotency + resume does not extend 30m pass lifetime
  const target = { gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1, stage: 'stage-2', mode: 'calm' };
  const s1 = await operator.post('/api/operator/game-previews', { ...target, startKey: 'tab-reload-key-1' });
  assert.equal(s1.status, 200);
  const s1Id = s1.json.sitting.id;
  const pass1 = s1.json.draftPass;

  assert.ok(s1.json.sitting.draftPassLeftMs > 29 * 60 * 1000 && s1.json.sitting.draftPassLeftMs <= 30 * 60 * 1000);

  const s1Reload = await operator.post('/api/operator/game-previews', { ...target, startKey: 'tab-reload-key-1' });
  assert.equal(s1Reload.status, 200);
  assert.equal(s1Reload.json.sitting.id, s1Id);
  const pass2 = s1Reload.json.draftPass;
  assert.notEqual(pass2, pass1);
  assert.equal((await fetchGame(`/draft/${pass1}/index.html`)).status, 404);
  assert.equal((await fetchGame(`/draft/${pass2}/index.html`)).status, 200);

  // L5B-3: strict startKey rejects mismatched stage, mode, gameVersion, lesson, and game with 409 (never 200/500)
  for (const mismatch of [
    { ...target, stage: 'stage-1', startKey: 'tab-reload-key-1' },
    { ...target, mode: 'fast', startKey: 'tab-reload-key-1' },
    { ...target, gameVersion: 2, startKey: 'tab-reload-key-1' },
    { ...target, gameId: 'standin-two', lessonVersion: 2, startKey: 'tab-reload-key-1' },
  ]) {
    const mis = await operator.post('/api/operator/game-previews', mismatch);
    assert.equal(mis.status, 409, JSON.stringify({ mismatch, status: mis.status, json: mis.json, log: server.output().slice(-1500) }));
    assert.equal(mis.json.error, 'start_key_conflict');
  }

  server.setControl({ clockOffsetMs: 10 * 60 * 1000 });
  assert.equal((await operator.post('/api/operator/active', { session: sess.operatorSessionId })).status, 200);
  const resumed = await operator.post(`/api/operator/game-previews/${s1Id}/resume`, {});
  assert.equal(resumed.status, 200);
  assert.ok(resumed.json.sitting.draftPassLeftMs <= 20 * 60 * 1000 + 1000);
  const pass3 = resumed.json.draftPass;
  assert.equal((await fetchGame(`/draft/${pass2}/index.html`)).status, 404);
  assert.equal((await fetchGame(`/draft/${pass3}/index.html`)).status, 200);

  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    const passes = db.prepare('SELECT pass_hash, expires_at FROM game_draft_pass ORDER BY rowid DESC LIMIT 3').all();
    assert.equal(passes[0].expires_at, passes[1].expires_at, 'resume must cap expires_at at original pass deadline');
  } finally {
    db.close();
  }
  server.setControl({ clockOffsetMs: 20 * 60 * 1000 });
  assert.equal((await operator.post('/api/operator/active', { session: sess.operatorSessionId })).status, 200);
  server.setControl({ clockOffsetMs: 31 * 60 * 1000 });
  assert.equal((await fetchGame(`/draft/${pass3}/index.html`)).status, 404);
  assert.equal((await operator.post('/api/operator/active', { session: sess.operatorSessionId })).status, 200);
  const expRead = await operator.get(`/api/operator/game-previews/${s1Id}`);
  assert.equal(expRead.status, 409);
  assert.equal(expRead.json.error, 'preview_ended');
  server.setControl({ clockOffsetMs: 0 });
  assert.equal((await operatorLogin(operator, operatorKey)).status, 200);

  // L5B-3: ended startKey fails with 409 preview_ended (operator)
  const opEnd = await operator.post('/api/operator/game-previews', { ...target, startKey: 'ended-key-op' });
  assert.equal(opEnd.status, 200);
  assert.equal((await operator.post(`/api/operator/game-previews/${opEnd.json.sitting.id}/end`, {})).status, 200);
  const opReuseEnded = await operator.post('/api/operator/game-previews', { ...target, startKey: 'ended-key-op' });
  assert.equal(opReuseEnded.status, 409);
  assert.equal(opReuseEnded.json.error, 'preview_ended');

  // L5B-6: replaying Q1 continue while Q2 is pendingContinue must not advance Q2
  const sc = (await operator.post('/api/operator/game-previews', target)).json.sitting;
  const q1Id = sc.item.itemId;
  for (let i = 1; i <= 3; i += 1) await operator.post(`/api/operator/game-previews/${sc.id}/attempts`, { attemptId: `rep-q1-${i}`, itemId: q1Id, value: { number: i } });
  assert.equal((await operator.post(`/api/operator/game-previews/${sc.id}/continue`, { itemId: q1Id })).status, 200);
  const q2 = (await operator.get(`/api/operator/game-previews/${sc.id}`)).json.sitting;
  const q2Id = q2.item.itemId;
  for (let i = 1; i <= 3; i += 1) await operator.post(`/api/operator/game-previews/${sc.id}/attempts`, { attemptId: `rep-q2-${i}`, itemId: q2Id, value: { number: i } });

  const replayQ1 = await operator.post(`/api/operator/game-previews/${sc.id}/continue`, { itemId: q1Id });
  assert.equal(replayQ1.status, 200);
  assert.equal(replayQ1.json.replayed, true);
  assert.equal(replayQ1.json.sitting.pendingContinue, true);
  assert.equal(replayQ1.json.sitting.pendingContinueItemId, q2Id);
  assert.equal(replayQ1.json.sitting.done, 1);
  assert.equal((await operator.post(`/api/operator/game-previews/${sc.id}/continue`, { itemId: 'other-q3' })).status, 404);
  const advanceQ2 = await operator.post(`/api/operator/game-previews/${sc.id}/continue`, { itemId: q2Id });
  assert.equal(advanceQ2.status, 200);
  assert.equal(advanceQ2.json.sitting.done, 2);
  assert.equal((await operator.post(`/api/operator/game-previews/${sc.id}/continue`, { itemId: advanceQ2.json.sitting.item.itemId })).status, 409);

  // L5B-3: ended sitting & mismatched stage/mode return 409 for parent too (never 200/500)
  const pEnd = (await famA.parent.post('/api/parent/game-previews', { ...target, startKey: 'ended-key-parent' })).json.sitting;
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...target, stage: 'stage-1', startKey: 'ended-key-parent' })).status, 409);
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...target, mode: 'fast', startKey: 'ended-key-parent' })).status, 409);
  assert.equal((await famA.parent.post(`/api/parent/game-previews/${pEnd.id}/end`, {})).status, 200);
  assert.equal((await famA.parent.get(`/api/parent/game-previews/${pEnd.id}`)).status, 409);
  assert.equal((await famA.parent.post('/api/parent/game-previews', { ...target, startKey: 'ended-key-parent' })).status, 409);
  assert.equal((await famA.parent.post(`/api/parent/game-previews/${pEnd.id}/attempts`, { attemptId: 'after-end', itemId: pEnd.item.itemId, value: { number: 42 } })).status, 409);

  // L5B-8: two simultaneous draft documents receive independent single-use passes
  const opCookie = { cookie: `gek_o=${operator.cookies.get('gek_o')}` };
  const parseDocDraft = (html, csp) => {
    const t = /<meta name="gek-draft-ticket" content="([^"]+)">/.exec(html)?.[1];
    const p = /<meta name="gek-draft-pass" content="([^"]+)">/.exec(html)?.[1];
    const f = /frame-src ([^;]+)/.exec(csp)?.[1];
    return { t, p, f };
  };
  const d1 = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`, { headers: opCookie });
  const d2 = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`, { headers: opCookie });
  const m1 = parseDocDraft(await d1.text(), d1.headers.get('content-security-policy') || '');
  const m2 = parseDocDraft(await d2.text(), d2.headers.get('content-security-policy') || '');
  assert.ok(m1.t && m2.t && m1.t !== m2.t && m1.p !== m2.p);
  assert.equal(m1.f, `${server.gameOrigin}/draft/${m1.p}/index.html`);
  assert.equal(m2.f, `${server.gameOrigin}/draft/${m2.p}/index.html`);

  const r1 = await operator.post('/api/operator/game-previews', { ...target, draftTicket: m1.t });
  assert.equal(r1.status, 200);
  const r2 = await operator.post('/api/operator/game-previews', { ...target, draftTicket: m2.t });
  assert.equal(r2.status, 200);
  assert.equal((await fetchGame(`/draft/${m1.p}/index.html`)).status, 200);
  assert.equal((await fetchGame(`/draft/${m2.p}/index.html`)).status, 200);

  // Reused, wrong-game, and expired tickets are refused (409 invalid_draft_ticket)
  const reuse = await operator.post('/api/operator/game-previews', { ...target, draftTicket: m1.t });
  assert.equal(reuse.status, 409);
  assert.equal(reuse.json.error, 'invalid_draft_ticket');
  const d3 = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`, { headers: opCookie });
  const m3 = parseDocDraft(await d3.text(), '');
  assert.equal((await operator.post('/api/operator/game-previews', { ...target, lessonVersion: 2, gameId: 'standin-two', draftTicket: m3.t })).status, 409);
  const d4 = await fetch(`${server.siteOrigin}/play.html?draft=1&b=standin.1`, { headers: opCookie });
  const m4 = parseDocDraft(await d4.text(), '');
  server.setControl({ clockOffsetMs: 65 * 1000 });
  const expTicket = await operator.post('/api/operator/game-previews', { ...target, draftTicket: m4.t });
  assert.equal(expTicket.status, 409);
  assert.equal(expTicket.json.error, 'invalid_draft_ticket');
  server.setControl({ clockOffsetMs: 0 });
});

test('L5B-5: atomic completion failure on final right answer and final continue rolls back cleanly and recovers', async () => {
  const countPreviews = () => {
    const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
    try { return db.prepare('SELECT COUNT(*) AS n FROM library_game_preview').get().n; } finally { db.close(); }
  };
  const startAndReachQ3 = async (prefix) => {
    const s = (await operator.post('/api/operator/game-previews', {
      gameId: 'standin', gameVersion: 1, lessonId: 'grade-2/math/test-lesson', lessonVersion: 1, stage: 'stage-2', mode: 'calm',
    })).json.sitting;
    assert.equal((await operator.post(`/api/operator/game-previews/${s.id}/attempts`, { attemptId: `${prefix}-try-1`, itemId: s.item.itemId, value: { number: 42 } })).status, 200);
    const s2 = (await operator.get(`/api/operator/game-previews/${s.id}`)).json.sitting;
    assert.equal((await operator.post(`/api/operator/game-previews/${s.id}/attempts`, { attemptId: `${prefix}-try-2`, itemId: s2.item.itemId, value: { number: 43 } })).status, 200);
    return (await operator.get(`/api/operator/game-previews/${s.id}`)).json.sitting;
  };

  // Path A: final right answer fails on completion receipt write
  const beforeA = countPreviews();
  const sA = await startAndReachQ3('atomA');
  server.setControl({ failSql: 'INSERT OR IGNORE INTO library_game_preview', failTimes: 1 });
  const failRight = await operator.post(`/api/operator/game-previews/${sA.id}/attempts`, {
    attemptId: 'atomA-try-3', itemId: sA.item.itemId, value: { hundreds: 0, tens: 12, ones: 7 },
  });
  assert.equal(failRight.status, 500);
  const midA = (await operator.get(`/api/operator/game-previews/${sA.id}`)).json.sitting;
  assert.equal(midA.finished, false);
  assert.equal(midA.completionRecorded, false);
  assert.equal(countPreviews(), beforeA);

  const okRight = await operator.post(`/api/operator/game-previews/${sA.id}/attempts`, {
    attemptId: 'atomA-try-3', itemId: sA.item.itemId, value: { hundreds: 0, tens: 12, ones: 7 },
  });
  assert.equal(okRight.status, 200);
  assert.equal(okRight.json.correct, true);
  const endA = (await operator.get(`/api/operator/game-previews/${sA.id}`)).json.sitting;
  assert.equal(endA.finished, true);
  assert.equal(endA.completionRecorded, true);
  assert.equal(countPreviews(), beforeA + 1);

  // Path B: final miss Continue fails on completion receipt write
  const beforeB = countPreviews();
  const sB = await startAndReachQ3('atomB');
  for (let i = 1; i <= 3; i += 1) {
    assert.equal((await operator.post(`/api/operator/game-previews/${sB.id}/attempts`, {
      attemptId: `atomB-miss-${i}`, itemId: sB.item.itemId, value: { hundreds: 0, tens: 0, ones: i },
    })).status, 200);
  }
  server.setControl({ failSql: 'INSERT OR IGNORE INTO library_game_preview', failTimes: 1 });
  const failCont = await operator.post(`/api/operator/game-previews/${sB.id}/continue`, { itemId: sB.item.itemId });
  assert.equal(failCont.status, 500);
  const midB = (await operator.get(`/api/operator/game-previews/${sB.id}`)).json.sitting;
  assert.equal(midB.finished, false);
  assert.equal(midB.pendingContinue, true);
  assert.equal(midB.completionRecorded, false);
  assert.equal(countPreviews(), beforeB);

  const okCont = await operator.post(`/api/operator/game-previews/${sB.id}/continue`, { itemId: sB.item.itemId });
  assert.equal(okCont.status, 200);
  assert.equal(okCont.json.sitting.finished, true);
  assert.equal(okCont.json.sitting.completionRecorded, true);
  assert.equal(countPreviews(), beforeB + 1);
});
