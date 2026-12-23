// Shared synthetic fixture setup for AG-12 (L5c) unit and race tests.
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { runServer } from './server.mjs';
import { Browser, setupOperator, studentLogin } from './client.mjs';
import { httpFamily } from './lesson-family.mjs';
import { STANDIN, writeLesson } from './lesson-fixture.mjs';
import { testKits } from './lesson-library.mjs';

export const LESSON_ID = 'grade-2/math/test-lesson';
export const LESSON_ENC = encodeURIComponent(LESSON_ID);
export const sha256Hex = (buf) => createHash('sha256').update(buf).digest('hex');

export function readDb(server, fn) {
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}

export function writeDb(server, fn) {
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
  try { return fn(db); } finally { db.close(); }
}

export async function operatorFinishPreview(operator, gameId, gameVersion, lessonId, lessonVersion, stage) {
  const start = await operator.post('/api/operator/game-previews', {
    gameId, gameVersion, lessonId, lessonVersion, stage, mode: 'calm',
  });
  assert.equal(start.status, 200, JSON.stringify(start.json));
  let cur = start.json.sitting;
  while (!cur.finished) {
    if (cur.pendingContinue) {
      const cont = await operator.post(`/api/operator/game-previews/${cur.id}/continue`, { itemId: cur.pendingContinueItemId });
      assert.equal(cont.status, 200, JSON.stringify(cont.json));
      cur = cont.json.sitting;
      continue;
    }
    const question = cur.item;
    const match = /What is (\d+) more than 40/.exec(question.prompt);
    const answerValue = question.itemType === 'number-entry'
      ? { number: match ? 40 + Number(match[1]) : 42 }
      : { hundreds: 1, tens: 2, ones: 7 };
    const att = await operator.post(`/api/operator/game-previews/${cur.id}/attempts`, {
      attemptId: randomUUID(), itemId: question.itemId, value: answerValue,
    });
    assert.equal(att.status, 200, JSON.stringify(att.json));
    assert.equal(att.json.correct, true, JSON.stringify(att.json));
    cur = (await operator.get(`/api/operator/game-previews/${cur.id}`)).json.sitting;
  }
  return cur;
}

export async function giveLessonWithGame(parent, childIds, lessonSha, gameVersion, sha) {
  const res = await parent.post('/api/parent/child-lessons/give', {
    lessonId: LESSON_ID,
    version: 1,
    sha256: lessonSha,
    childIds,
    game: { gameId: 'standin', version: gameVersion, manifestSha256: sha },
  });
  assert.equal(res.status, 200, JSON.stringify(res.json));
}

export async function playToFinish(browser, sittingId) {
  let cur = (await browser.get(`/api/student/game-sittings/${sittingId}`)).json.sitting;
  while (!cur.finished) {
    if (cur.pendingContinue) {
      const cont = await browser.post(`/api/student/game-sittings/${sittingId}/continue`, { itemId: cur.pendingContinueItemId });
      assert.equal(cont.status, 200, JSON.stringify(cont.json));
      cur = cont.json.sitting;
      continue;
    }
    const question = cur.item;
    const match = /What is (\d+) more than 40/.exec(question.prompt);
    const answerValue = question.itemType === 'number-entry'
      ? { number: match ? 40 + Number(match[1]) : 42 }
      : question.itemType === 'build-number'
        ? { hundreds: 1, tens: 2, ones: 7 }
        : { option: 'a' };
    const reply = await browser.post(`/api/student/game-sittings/${sittingId}/attempts`, {
      attemptId: randomUUID(), itemId: question.itemId, value: answerValue,
    });
    assert.equal(reply.status, 200, JSON.stringify(reply.json));
    assert.equal(reply.json.correct, true);
    cur = (await browser.get(`/api/student/game-sittings/${sittingId}`)).json.sitting;
  }
  return cur;
}

export async function startChildGameFixture({ stages, withSecondGame = false, withSecondFamily = false }) {
  const kits = testKits();
  const badgeFile = path.join(kits.root, 'test-theme', 'v1', 'badge.svg');
  const themeJsonFile = path.join(kits.root, 'test-theme', 'v1', 'theme.json');
  const badgeOrig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
  const themeObj = {
    schema: 1,
    themeId: 'test-theme',
    version: 1,
    title: 'TEST THEME',
    requiresAccuracyReview: false,
    assets: { badge: { path: 'badge.svg', mimeType: 'image/svg+xml', sha256: sha256Hex(Buffer.from(badgeOrig, 'utf8')) } },
  };
  const themeJsonOrig = JSON.stringify(themeObj);
  writeFileSync(themeJsonFile, themeJsonOrig);
  writeFileSync(badgeFile, badgeOrig);
  kits.pin.manifestSha256 = sha256Hex(Buffer.from(themeJsonOrig, 'utf8'));

  const gameDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-games-'));
  cpSync(STANDIN, path.join(gameDir, 'standin', '1'), { recursive: true });
  if (withSecondGame) {
    cpSync(STANDIN, path.join(gameDir, 'standin', '2'), { recursive: true });
    const m2 = JSON.parse(readFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), 'utf8'));
    m2.version = 2;
    writeFileSync(path.join(gameDir, 'standin', '2', 'manifest.json'), JSON.stringify(m2, null, 2));
  }

  const lessonDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-lessons-'));
  const written = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.stages = stages;
  });
  cpSync(written, path.join(lessonDir, 'a', 'v1'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  const roots = [kits.root, gameDir, lessonDir];

  const server = await runServer({
    env: { GEK_TEST_GAME_DIR: gameDir, GEK_TEST_LESSON_DIR: lessonDir, GEK_TEST_THEME_DIR: kits.root },
  });
  const operator = new Browser(server);
  await setupOperator(operator);
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);

  const hashes = readDb(server, (db) => ({
    lessonSha: db.prepare('SELECT sha256 FROM library_lesson WHERE lesson_id = ? AND version = 1').get(LESSON_ID).sha256,
    g1Sha: db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 1").get().manifest_sha256,
    g2Sha: withSecondGame
      ? db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 2").get().manifest_sha256
      : null,
  }));

  await operatorFinishPreview(operator, 'standin', 1, LESSON_ID, 1, stages[0].name);
  assert.equal((await operator.post('/api/operator/games/standin/1/release', { manifestSha256: hashes.g1Sha, played: true })).status, 200);
  if (withSecondGame) {
    await operatorFinishPreview(operator, 'standin', 2, LESSON_ID, 1, stages[0].name);
    assert.equal((await operator.post('/api/operator/games/standin/2/release', { manifestSha256: hashes.g2Sha, played: true })).status, 200);
  }
  const relRes = await operator.post(`/api/operator/lessons/${LESSON_ENC}/1/release`, { sha256: hashes.lessonSha, played: true });
  assert.equal(relRes.status, 200, JSON.stringify(relRes.json));
  if (withSecondGame) {
    const offerRes = await operator.post(`/api/operator/lessons/${LESSON_ENC}/1/games`, {
      game: { gameId: 'standin', version: 2, manifestSha256: hashes.g2Sha }, sha256: hashes.lessonSha, played: true,
    });
    assert.equal(offerRes.status, 200, JSON.stringify(offerRes.json));
  }

  const famA = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });
  const [childA1, childA2] = famA.children;
  const studentA1 = famA.student;
  const prevDev = famA.parent.cookies.get('gek_d');
  assert.equal((await famA.parent.post('/api/parent/devices/approve', { label: 'Sibling laptop' })).status, 200);
  const studentA2 = new Browser(server);
  studentA2.cookies.set('gek_d', famA.parent.cookies.get('gek_d'));
  if (prevDev) famA.parent.cookies.set('gek_d', prevDev); else famA.parent.cookies.delete('gek_d');
  assert.equal((await studentLogin(studentA2, childA2)).status, 200);
  studentA2.as = `${famA.familyId}.${childA2}`;
  await giveLessonWithGame(famA.parent, [childA1, childA2], hashes.lessonSha, 1, hashes.g1Sha);

  const famB = withSecondFamily ? await httpFamily({ server, children: ['Cyprian'] }) : null;
  const stop = async () => {
    await server?.stop();
    for (const r of roots) rmSync(r, { recursive: true, force: true });
  };
  return {
    server, operator, famA, famB, childA1, childA2, studentA1, studentA2,
    ...hashes, badgeFile, badgeOrig, themeJsonFile, themeJsonOrig, stop,
  };
}
