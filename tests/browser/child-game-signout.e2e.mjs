#!/usr/bin/env node
// Real-Chrome E2E regression suite for AG-12 L5C-I1: interrupted "I'm done" sign-out on /play.html.
// Covers: held logout before first answer, offline reload, online reload, second open tab cleared
// while logout is still held, and newer sibling sign-in preserved when old tab reloads.
//
//   node tests/browser/child-game-signout.e2e.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { watchFrames } from '../helpers/harness.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, setupOperator, PICTURES } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { STANDIN, writeLesson } from '../helpers/lesson-fixture.mjs';
import { testKits } from '../helpers/lesson-library.mjs';

requireChrome();
const { step } = stepRunner();
const LESSON_ID = 'grade-2/math/test-lesson';
const LESSON_ENC = encodeURIComponent(LESSON_ID);
const sha256Hex = (buf) => createHash('sha256').update(buf).digest('hex');

const cleanup = [];
const roots = [];
let browser;
let server;

async function snapshot(page) {
  return page.eval(`(async () => {
    const idMod = await import('/js/identity.js');
    return {
      frame: !!document.querySelector('iframe'),
      who: document.getElementById('who')?.textContent || '',
      pendingLogout: idMod.signedOutSessions().length,
      inMemIdentity: !!idMod.identity(),
      notice: document.getElementById('notice')?.textContent || '',
    };
  })()`);
}

async function waitForPrompt(frames, pattern, timeoutMs = 10000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (frames.frame()) {
      try {
        const text = await frames.eval("document.getElementById('prompt')?.textContent || ''");
        if (pattern.test(text)) return;
      } catch { /* booting */ }
    }
    await sleep(60);
  }
  throw new Error(`frame prompt did not match ${pattern}`);
}

async function signInAs(page, childId, displayName) {
  await page.goto(`${server.siteOrigin}/`);
  await page.waitFor('#who-title');
  await page.click(`.child-choice[data-child="${childId}"]`);
  await page.waitForText('#picture-who', new RegExp(`Hello, ${displayName}!`));
  await page.tapPictures(PICTURES);
  await page.waitForText('#student-hello', new RegExp(`Hello, ${displayName}!`));
}

async function openFreshGame(page, childId, displayName) {
  const frames = await watchFrames(page);
  await signInAs(page, childId, displayName);
  await page.waitFor('.game-play[data-stage="stage-main"], .game-continue');
  await page.click('.game-play[data-stage="stage-main"], .game-continue');
  await page.waitForText('#role-tag', /Game Practice/);
  await waitForPrompt(frames, /2 more than 40/);
  const sittingId = new URL(await page.eval('location.href')).searchParams.get('sitting');
  return { sittingId, frames };
}

try {
  const kits = testKits();
  const badgeOrig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
  const themeText = JSON.stringify({
    schema: 1, themeId: 'test-theme', version: 1, title: 'TEST THEME', requiresAccuracyReview: false,
    assets: { badge: { path: 'badge.svg', mimeType: 'image/svg+xml', sha256: sha256Hex(Buffer.from(badgeOrig, 'utf8')) } },
  });
  writeFileSync(path.join(kits.root, 'test-theme', 'v1', 'theme.json'), themeText);
  writeFileSync(path.join(kits.root, 'test-theme', 'v1', 'badge.svg'), badgeOrig);
  kits.pin.manifestSha256 = sha256Hex(Buffer.from(themeText, 'utf8'));

  const gameDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-so-games-'));
  cpSync(STANDIN, path.join(gameDir, 'standin', '1'), { recursive: true });
  const lessonDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-so-lessons-'));
  const written = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.stages = [{ name: 'stage-main', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] }];
  });
  cpSync(written, path.join(lessonDir, 'a', 'v1'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  roots.push(kits.root, gameDir, lessonDir);

  server = await runServer({ env: { GEK_TEST_GAME_DIR: gameDir, GEK_TEST_LESSON_DIR: lessonDir, GEK_TEST_THEME_DIR: kits.root } });
  cleanup.push(() => server.stop());

  const operator = new Browser(server);
  await setupOperator(operator);
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  const lessonSha = db.prepare('SELECT sha256 FROM library_lesson WHERE lesson_id = ? AND version = 1').get(LESSON_ID).sha256;
  const g1Sha = db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 1").get().manifest_sha256;
  db.close();

  const prev = await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: LESSON_ID, lessonVersion: 1, stage: 'stage-main', mode: 'calm',
  });
  await operator.post(`/api/operator/game-previews/${prev.json.sitting.id}/attempts`, {
    attemptId: randomUUID(), itemId: prev.json.sitting.item.itemId, value: { number: 42 },
  });
  assert.equal((await operator.post('/api/operator/games/standin/1/release', { manifestSha256: g1Sha, played: true })).status, 200);
  assert.equal((await operator.post(`/api/operator/lessons/${LESSON_ENC}/1/release`, { sha256: lessonSha, played: true })).status, 200);

  const fam = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });
  const [child1, child2] = fam.children;
  assert.equal((await fam.parent.post('/api/parent/child-lessons/give', {
    lessonId: LESSON_ID, version: 1, sha256: lessonSha, childIds: [child1, child2],
    game: { gameId: 'standin', version: 1, manifestSha256: g1Sha },
  })).status, 200);
  await fam.student.post('/api/logout');

  browser = await launchChrome();
  const deviceCookie = { name: 'gek_d', value: fam.laptop.cookies.get('gek_d'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' };

  await step('Held logout before any answer + second tab cleared + offline reload preserves pending note + online reload completes logout', async () => {
    const tab1 = await browser.openPage('signout tab 1');
    await tab1.send('Network.setCookie', deviceCookie);
    const { sittingId } = await openFreshGame(tab1, child1, 'Adabelle');

    const tab2 = await browser.openPage('signout tab 2');
    await tab2.send('Network.setCookie', deviceCookie);
    await tab2.send('Page.navigate', { url: `${server.siteOrigin}/play.html?role=student&sitting=${sittingId}` });
    await tab2.waitForText('#who', /Hello, Adabelle!/);

    // Fail POST /api/logout on tab1 to simulate offline/interrupted logout across reload.
    await tab1.send('Fetch.enable', { patterns: [{ urlPattern: `${server.apiOrigin}/api/logout`, resourceType: 'Fetch' }] });
    let blockedLogouts = 0;
    const onPause = async (msg) => {
      if (msg.sessionId === tab1.sessionId && msg.method === 'Fetch.requestPaused') {
        blockedLogouts += 1;
        await tab1.send('Fetch.failRequest', { requestId: msg.params.requestId, errorReason: 'Failed' }).catch(() => {});
      }
    };
    tab1.cdp.listeners.push(onPause);
    try {
      await tab1.click('#student-logout');
      for (let i = 0; i < 40 && blockedLogouts < 1; i += 1) await sleep(50);
      assert.ok(blockedLogouts >= 1);
      await tab2.waitForText('#who', /Not signed in/i);
      const tab2Snap = await snapshot(tab2);
      assert.equal(tab2Snap.frame, false, 'second tab must clear frame while logout is interrupted');

      await tab1.send('Page.reload', { ignoreCache: true });
      await tab1.waitForText('#who', /Not signed in/i);
      await sleep(300);
      const offlineSnap = await snapshot(tab1);
      assert.equal(offlineSnap.frame, false, 'game must stay closed on offline reload');
      assert.equal(offlineSnap.pendingLogout, 1, 'pending sign-out marker must stay preserved while offline');
    } finally {
      const idx = tab1.cdp.listeners.indexOf(onPause);
      if (idx !== -1) tab1.cdp.listeners.splice(idx, 1);
      await tab1.send('Fetch.disable');
    }

    // Now allow /api/logout online: reloading finishes sign-out cleanly without reopening game.
    await tab1.send('Page.reload', { ignoreCache: true });
    await tab1.waitForText('#who', /Not signed in/i);
    await sleep(300);
    const onlineSnap = await snapshot(tab1);
    assert.equal(onlineSnap.frame, false);
    assert.equal(onlineSnap.pendingLogout, 0);
    assert.equal((await tab1.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status, 401);
  });

  await step('Newer sibling sign-in preserves Benedikt while keeping Adabelle closed on reload', async () => {
    const oldTab = await browser.openPage('sibling old tab');
    await oldTab.send('Network.setCookie', deviceCookie);
    await openFreshGame(oldTab, child1, 'Adabelle');

    const sibTab = await browser.openPage('sibling new tab');
    await sibTab.send('Network.setCookie', deviceCookie);
    await sibTab.goto(`${server.siteOrigin}/`);

    // Hold POST /api/logout in flight while sibling 2 signs in, then release it so onlyThat:true
    // runs against the server AFTER Benedikt's session is already live.
    await oldTab.send('Fetch.enable', { patterns: [{ urlPattern: `${server.apiOrigin}/api/logout`, resourceType: 'Fetch' }] });
    let heldReqId = null;
    const onPause = async (msg) => {
      if (msg.sessionId === oldTab.sessionId && msg.method === 'Fetch.requestPaused' && !heldReqId) {
        heldReqId = msg.params.requestId;
      }
    };
    oldTab.cdp.listeners.push(onPause);
    try {
      await oldTab.click('#student-logout');
      for (let i = 0; i < 40 && !heldReqId; i += 1) await sleep(50);
      assert.ok(heldReqId, 'logout request should be paused in flight');

      await sibTab.eval(`(async () => {
        const api = (await import('/js/api.js')).api;
        const id = await import('/js/identity.js');
        const done = await api('POST', '/api/student/login', { childId: ${JSON.stringify(child2)}, pictures: ${JSON.stringify(PICTURES)} });
        id.setIdentity({ family: done.family, child: done.child, session: done.sessionId });
      })()`);

      await oldTab.send('Fetch.continueRequest', { requestId: heldReqId });
      await oldTab.waitForText('#notice', /Someone else signed in/i);
    } finally {
      const idx = oldTab.cdp.listeners.indexOf(onPause);
      if (idx !== -1) oldTab.cdp.listeners.splice(idx, 1);
      await oldTab.send('Fetch.disable');
    }

    // Old Adabelle game tab reloads: must NOT reopen Adabelle, must stay "Not signed in",
    // and must NOT sign out Benedikt!
    await oldTab.send('Page.reload', { ignoreCache: true });
    await oldTab.waitForText('#who', /Not signed in/i);
    await sleep(300);
    const oldSnap = await snapshot(oldTab);
    assert.equal(oldSnap.frame, false);
    assert.equal(oldSnap.pendingLogout, 0, 'old pending logout note should settle without ending newer sibling');
    const sibMe = await sibTab.eval(`fetch(${JSON.stringify(`${server.apiOrigin}/api/student/me`)}, { credentials: 'include' }).then((r) => r.ok ? r.json() : null)`);
    assert.equal(sibMe?.displayName, 'Benedikt', 'newer sibling session must stay active as Benedikt');
  });

  console.log('\nPASS: all AG-12 L5C-I1 child sign-out Chrome E2E checks succeeded.');
} finally {
  await browser?.close();
  for (const fn of cleanup) await fn().catch(() => {});
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}
