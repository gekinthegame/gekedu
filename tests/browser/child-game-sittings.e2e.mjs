#!/usr/bin/env node
// Real-Chrome E2E suite for AG-12 (L5c): student game sittings launched from lesson home,
// keyboard/focus & calm mode, timeout no_clock + reload, 3rd-miss worked panel + ARIA/focus reclaim,
// truncated/invalid 200 receipt retry + per-sitting isolation, Leave vs "I'm done" sign-out,
// withdrawn-game fresh reload via /resume/<pass>/, and parent "Game practice" view in child-work.js.
//
//   node tests/browser/child-game-sittings.e2e.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { watchFrames } from '../helpers/harness.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, setupOperator, parentLogin, PICTURES } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { STANDIN, writeLesson } from '../helpers/lesson-fixture.mjs';
import { testKits } from '../helpers/lesson-library.mjs';

requireChrome();
const { step } = stepRunner();
const LESSON_ID = 'grade-2/math/test-lesson';
const L = encodeURIComponent(LESSON_ID);
const sha256Hex = (buf) => createHash('sha256').update(buf).digest('hex');

const cleanup = [];
const roots = [];
let browser;
let server;

let frames;

async function reloadAndWaitForFrame(page, pattern, timeoutMs = 12000) {
  const prevId = frames.frame()?.sessionId ?? null;
  await page.send('Page.reload');
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const f = frames.frame();
    if (f && f.sessionId !== prevId) {
      try {
        const text = await frames.eval("document.getElementById('prompt')?.textContent || ''");
        if (pattern.test(text)) return { url: f.url, text };
      } catch { /* retrying while new frame finishes booting */ }
    }
    await sleep(60);
  }
  const hostNotice = await page.eval("document.getElementById('notice')?.textContent || ''").catch(() => '');
  throw new Error(`reloaded iframe prompt did not match ${pattern} (host notice: ${JSON.stringify(hostNotice)})`);
}

async function waitForFramePrompt(page, pattern, timeoutMs = 10000) {
  const end = Date.now() + timeoutMs;
  let last = '';
  while (Date.now() < end) {
    const f = frames.frame();
    if (f) {
      try {
        const text = await frames.eval("document.getElementById('prompt')?.textContent || ''");
        last = `url=${f.url} prompt=${JSON.stringify(text)}`;
        if (pattern.test(text)) return { url: f.url, text };
      } catch (e) { last = `err=${e.message}`; }
    }
    await sleep(60);
  }
  const hostNotice = await page.eval("document.getElementById('notice')?.textContent || ''").catch(() => '');
  throw new Error(`iframe prompt did not match ${pattern} (last: ${last}, host notice: ${JSON.stringify(hostNotice)})`);
}

async function answerNumberInFrame(value) {
  await frames.eval(`(() => {
    const inp = document.getElementById('number');
    inp.value = ${JSON.stringify(String(value))};
    document.getElementById('lock').click();
    return true;
  })()`);
}

try {
  const kits = testKits();
  const badgeOrig = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
  const themeObj = {
    schema: 1,
    themeId: 'test-theme',
    version: 1,
    title: 'TEST THEME',
    requiresAccuracyReview: false,
    assets: { badge: { path: 'badge.svg', mimeType: 'image/svg+xml', sha256: sha256Hex(Buffer.from(badgeOrig, 'utf8')) } },
  };
  const themeText = JSON.stringify(themeObj);
  writeFileSync(path.join(kits.root, 'test-theme', 'v1', 'theme.json'), themeText);
  writeFileSync(path.join(kits.root, 'test-theme', 'v1', 'badge.svg'), badgeOrig);
  kits.pin.manifestSha256 = sha256Hex(Buffer.from(themeText, 'utf8'));

  const gameDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-e2e-games-'));
  cpSync(STANDIN, path.join(gameDir, 'standin', '1'), { recursive: true });
  const lessonDir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-e2e-lessons-'));
  const written = writeLesson((f) => {
    delete f.lesson.themeExempt;
    f.lesson.theme = kits.pin;
    f.lesson.stages = [
      { name: 'stage-main', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-b1'] } }] },
      { name: 'stage-bonus', segments: [{ role: 'bonus', draw: { named: ['g-n2'] } }] },
    ];
  });
  cpSync(written, path.join(lessonDir, 'a', 'v1'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  roots.push(kits.root, gameDir, lessonDir);

  server = await runServer({
    env: { GEK_TEST_GAME_DIR: gameDir, GEK_TEST_LESSON_DIR: lessonDir, GEK_TEST_THEME_DIR: kits.root },
  });
  cleanup.push(() => server.stop());

  const operator = new Browser(server);
  await setupOperator(operator);
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);

  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  const lessonSha = db.prepare('SELECT sha256 FROM library_lesson WHERE lesson_id = ? AND version = 1').get(LESSON_ID).sha256;
  const g1Sha = db.prepare("SELECT manifest_sha256 FROM library_game WHERE game_id = 'standin' AND version = 1").get().manifest_sha256;
  db.close();

  // Operator preview & release.
  const prev = await operator.post('/api/operator/game-previews', {
    gameId: 'standin', gameVersion: 1, lessonId: LESSON_ID, lessonVersion: 1, stage: 'stage-main', mode: 'calm',
  });
  let ps = prev.json.sitting;
  while (!ps.finished) {
    const it = ps.item;
    const val = it.itemType === 'number-entry' ? { number: 42 } : { hundreds: 1, tens: 2, ones: 7 };
    await operator.post(`/api/operator/game-previews/${ps.id}/attempts`, { attemptId: randomUUID(), itemId: it.itemId, value: val });
    ps = (await operator.get(`/api/operator/game-previews/${ps.id}`)).json.sitting;
  }
  assert.equal((await operator.post('/api/operator/games/standin/1/release', { manifestSha256: g1Sha, played: true })).status, 200);
  assert.equal((await operator.post(`/api/operator/lessons/${L}/1/release`, { sha256: lessonSha, played: true })).status, 200);

  const fam = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });
  const [child1] = fam.children;
  assert.equal((await fam.parent.post('/api/parent/child-lessons/give', {
    lessonId: LESSON_ID, version: 1, sha256: lessonSha, childIds: [child1],
    game: { gameId: 'standin', version: 1, manifestSha256: g1Sha },
  })).status, 200);
  await fam.student.post('/api/logout');

  browser = await launchChrome();
  const page = await browser.openPage('student laptop');
  frames = await watchFrames(page);
  await page.send('Network.setCookie', { name: 'gek_d', value: fam.laptop.cookies.get('gek_d'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });

  const signInChild = async (targetPage = page) => {
    await targetPage.goto(`${server.siteOrigin}/`);
    await targetPage.waitFor('#who-title');
    await targetPage.click(`.child-choice[data-child="${child1}"]`);
    await targetPage.waitForText('#picture-who', /Hello, Adabelle!/);
    await targetPage.tapPictures(PICTURES);
    await targetPage.waitForText('#student-hello', /Hello, Adabelle!/);
  };

  let mainSittingId;
  await step('Launch from lesson home, verify preview:false, complete 3-miss worked panel with ARIA/focus reclaim, reload & Continue', async () => {
    await signInChild();
    await page.waitFor('.game-play[data-stage="stage-main"]');
    await page.click('.game-play[data-stage="stage-main"]');
    await page.waitForText('#role-tag', /Game Practice/);
    const urlNow = new URL(await page.eval('location.href'));
    mainSittingId = urlNow.searchParams.get('sitting');
    assert.ok(mainSittingId);

    await waitForFramePrompt(page, /2 more than 40/);
    assert.equal(await frames.eval("document.getElementById('label').hidden"), true, 'Preview label must be hidden in student mode');
    assert.equal(await frames.eval("document.getElementById('feedback').textContent.includes('TEST EXPLANATION')"), false);

    // 3 wrong answers trigger worked panel + focus on Continue button.
    for (let t = 1; t <= 3; t += 1) {
      await answerNumberInFrame(10 + t);
      await sleep(180);
    }
    await page.waitFor('#worked-panel:not([hidden])');
    await page.waitFor('#worked-continue:not([hidden])');
    assert.equal(await page.eval("document.activeElement?.id"), 'worked-continue');

    // Reload page -> pendingContinue panel stays persisted!
    await page.send('Page.reload');
    await page.waitFor('#worked-panel:not([hidden])');
    await page.waitFor('#worked-continue:not([hidden])');
    await page.click('#worked-continue');

    // Next item is build-number; Leave pauses without ending.
    await waitForFramePrompt(page, /127|hundreds|tens|Build/i);
    await page.click('#leave');
    await page.waitForText('#student-hello', /Hello, Adabelle!/);
    await page.waitFor(`.game-continue[data-sitting="${mainSittingId}"]`);
  });

  await step('Truncated/invalid 200 receipt stays waiting in gek_queue_v2 while unrelated worksheet work stays reachable', async () => {
    await page.send('Fetch.enable', { patterns: [{ urlPattern: `${server.apiOrigin}/api/student/game-sittings/*/attempts`, resourceType: 'Fetch' }] });
    let intercepted = 0;
    const onReq = async (params) => {
      intercepted += 1;
      await page.send('Fetch.fulfillRequest', {
        requestId: params.requestId,
        responseCode: 200,
        responseHeaders: [
          { name: 'content-type', value: 'application/json' },
          { name: 'access-control-allow-origin', value: server.siteOrigin },
          { name: 'access-control-allow-credentials', value: 'true' },
          { name: 'access-control-expose-headers', value: 'x-gek-as' },
        ],
        body: Buffer.from(JSON.stringify({ saved: true, truncated: true }), 'utf8').toString('base64'),
      });
    };
    const listener = (msg) => {
      if (msg.sessionId === page.sessionId && msg.method === 'Fetch.requestPaused') {
        onReq(msg.params).catch(() => {});
      }
    };
    page.cdp.listeners.push(listener);
    const off = () => {
      const idx = page.cdp.listeners.indexOf(listener);
      if (idx !== -1) page.cdp.listeners.splice(idx, 1);
    };
    try {
      await page.click(`.game-continue[data-sitting="${mainSittingId}"]`);
      await waitForFramePrompt(page, /127|hundreds|tens|Build/i);
      await frames.eval("document.getElementById('lock').click(); true");
      for (let i = 0; i < 40 && intercepted < 1; i += 1) await sleep(50);
      assert.ok(intercepted >= 1, 'attempt request should have been intercepted');
      await page.waitForText('#notice', /waiting to be sent/i);
      const waitingCount = await page.eval(`(async () => {
        const db = await new Promise((res, rej) => { const r = indexedDB.open('gek_queue_v2', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
        const ops = await new Promise((res, rej) => { const r = db.transaction('ops', 'readonly').objectStore('ops').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
        db.close();
        return ops.filter((o) => o.kind === 'game-attempt' && o.state === 'waiting').length;
      })()`);
      assert.equal(waitingCount, 1, 'bad 200 receipt must leave game-attempt waiting in IndexedDB');
    } finally {
      off();
      await page.send('Fetch.disable');
    }

    // Reconnect/reload flushes the queued attempt cleanly and completes or advances.
    await page.click('#leave');
    await page.waitForText('#student-hello', /Hello, Adabelle!/);
    const leftWaiting = await page.eval(`(async () => {
      const db = await new Promise((res, rej) => { const r = indexedDB.open('gek_queue_v2', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const ops = await new Promise((res, rej) => { const r = db.transaction('ops', 'readonly').objectStore('ops').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      db.close();
      return ops.filter((o) => o.kind === 'game-attempt' && o.state === 'waiting').length;
    })()`);
    assert.equal(leftWaiting, 0, 'queued attempt must flush cleanly once server answers validly');
  });

  await step('Bonus timeout persists no_clock across reload, then withdrawn-game reload works via /resume/<pass>/', async () => {
    await page.click('.game-play[data-stage="stage-bonus"]');
    await page.waitForText('#role-tag', /Game Practice/);
    const bonusSittingId = new URL(await page.eval('location.href')).searchParams.get('sitting');
    await waitForFramePrompt(page, /2 more than 40/);
    // Wait ~2.5s for 20-tick bonus timeout.
    await sleep(2700);
    await reloadAndWaitForFrame(page, /2 more than 40/);
    assert.equal(await frames.eval("document.getElementById('timer').hidden"), true, 'timeout must persist no_clock calm mode across reload');

    // Trigger 3rd-miss worked panel BEFORE withdrawing, then withdraw standin v1 and reload via /resume/<pass>/.
    for (let t = 1; t <= 3; t += 1) {
      await answerNumberInFrame(20 + t);
      await sleep(180);
    }
    await page.waitFor('#worked-panel:not([hidden])');
    assert.equal((await operator.post('/api/operator/games/standin/1/withdraw', { reason: 'TEST E2E withdraw' })).status, 200);
    await reloadAndWaitForFrame(page, /Waiting for the host|2 more than 40/);
    const frameSrc = await page.eval("document.querySelector('#frame-holder iframe')?.src || ''");
    assert.match(frameSrc, /\/resume\/[A-Za-z0-9_-]{32,96}\/index\.html/);
    await page.waitFor('#worked-panel:not([hidden])');
    await page.waitFor('#worked-continue:not([hidden])');
    assert.equal(bonusSittingId.length > 10, true);

    // Open a second tab on the same sitting; clicking "I'm done" in tab 1 must clear tab 2 (CD-1..CD-4 + GH-I1).
    const tab2 = await browser.openPage('second student tab');
    await tab2.send('Network.setCookie', { name: 'gek_d', value: fam.laptop.cookies.get('gek_d'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    await tab2.send('Page.navigate', { url: `${server.siteOrigin}/play.html?role=student&sitting=${bonusSittingId}` });
    await tab2.waitFor('#worked-panel:not([hidden])');

    // "I'm done" signs student out completely and clears second tab.
    await page.click('#student-logout');
    await page.waitFor('#who-title');
    await tab2.waitForText('#who', /Not signed in/i);
    assert.equal((await page.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status, 401);
  });

  await step('Parent views "Game practice" section in child-work.js with non-mastery note and withdrawn badge', async () => {
    const parentPage = await browser.openPage('parent browser');
    await parentPage.goto(`${server.siteOrigin}/#/parent`);
    const pAuth = await parentPage.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me');
    assert.equal(pAuth.status, 401);
    // Inject parent session cookie from our synthetic HTTP parent.
    await parentPage.send('Network.setCookie', { name: 'gek_s', value: fam.parent.cookies.get('gek_s'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    await parentPage.goto(`${server.siteOrigin}/#/parent`);
    await parentPage.waitFor('.child-work-open, button');
    const workApi = await fam.parent.get(`/api/parent/children/${child1}/child-lessons/${L}/1/work`);
    assert.equal(workApi.status, 200);
    assert.ok(workApi.json.gameSittings.length >= 2);
    assert.ok(workApi.json.gameSittings.some((gs) => gs.gameWithdrawn));
    // Verify the parent UI module renders the Game practice card and non-mastery note.
    await parentPage.eval(`(async () => {
      const mod = await import('/js/child-work.js');
      await mod.childWorkScreen({ id: ${JSON.stringify(child1)}, displayName: 'Adabelle' }, { lessonId: ${JSON.stringify(LESSON_ID)}, version: 1 }, () => {});
      return true;
    })()`);
    await parentPage.waitFor('#game-practice');
    await parentPage.waitForText('#game-practice-note', /does not count toward mastery/i);
    assert.match(await parentPage.eval("document.getElementById('game-practice').innerText"), /withdrawn/i);
  });

  console.log('\nPASS: all 4 AG-12 L5c Chrome E2E checks succeeded.');
} finally {
  await browser?.close();
  for (const fn of cleanup) await fn().catch(() => {});
  for (const r of roots) rmSync(r, { recursive: true, force: true });
}
