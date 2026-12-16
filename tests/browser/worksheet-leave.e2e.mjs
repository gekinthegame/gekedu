#!/usr/bin/env node
// Browser check: a child leaves a worksheet whose latest answers could not be saved
// (docs/LESSON_FORMAT_L3.md, check A16; audit findings SITE-MATH-2 and SITE-MATH-3), in real Chrome.
// Back never leaves unsaved work. The message and its buttons stand beside the Back button that was
// pressed and can be seen at phone sizes, also with doubled text, and a new edit closes them.
// The lesson is invented and labelled TEST.
//
//   node tests/browser/worksheet-leave.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
const BOX = '.worksheet-question[data-question="w-gp1"] input';
const OTHER_BOX = '.worksheet-question[data-question="w-ip3"] input';
const CANNOT = /^Your latest answers are not saved yet: the server cannot be reached\. If you leave now, they are lost\.$/;
/** Three rows of four to count, as in the Math lessons: a row must never be broken in two (room #937). */
const GRID = ['■ ■ ■ ■', '■ ■ ■ ■', '■ ■ ■ ■'];
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot((f) => { noGame(f); f.lesson.teaching.worked.push({ id: 'w-grid', kind: 'list', items: GRID }); });
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const familyContext = await context();
  const pages = [];
  const apiPort = new URL(server.apiOrigin).port;
  const reachable = (page, yes) => page.send('Network.setBlockedURLs', { urls: yes ? [] : [`*:${apiPort}/*`] });
  const has = (page, selector) => page.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const shown = (page, selector) => page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); return Boolean(el && el.getClientRects().length); })()`);
  const focused = (page) => page.eval('document.activeElement?.id ?? null');
  const value = (page, selector) => page.eval(`document.querySelector(${JSON.stringify(selector)}).value`);
  const unsaved = (page) => page.waitForText('#worksheet-save', /^Not saved yet: the server cannot be reached/);
  const saved = (page) => page.waitForText('#worksheet-save', /^Your work is saved\.$/);
  const open = async (page) => { await page.click('.worksheet-open'); await page.waitFor('#worksheet'); };
  let kids;

  await step('a TEST lesson is released and given to a child, who opens its worksheet', async () => {
    const operator = await openPage('operator', await context());
    await operatorOpensSignup(operator, server);
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await operator.reload();
    await operator.click('#lessons-list li .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
    assert.deepEqual(operator.problems, []);
    // Closed before the family signs up: with it open, Chrome often refuses the family's passkey.
    await cdp.send('Target.closeTarget', { targetId: operator.targetId });
    const home = await openPage('family', familyContext);
    pages.push(home);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.reload();
    await home.click('#lesson-library-list .lesson-preview');
    await home.click('.give-to');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    kids = await openPage('child', familyContext);
    pages.push(kids);
    await kids.goto(`${server.siteOrigin}/`);
    await kids.waitFor('.child-choice, .pictures');
    if (await has(kids, '.child-choice')) await kids.click('.child-choice');
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    await open(kids);
  });

  for (const back of ['#worksheet-back', '#worksheet-back-end']) {
    await step(`${back}: Back never leaves unsaved answers, however often it is pressed; the message and its buttons stand beside it`, async () => {
      await reachable(kids, false);
      await kids.type(BOX, back === '#worksheet-back' ? '26' : '27');
      await unsaved(kids);
      for (let press = 1; press <= 3; press += 1) {
        await kids.click(back);
        await kids.waitForText('#worksheet-leave-note', CANNOT);
        await sleep(200);
        assert.equal(await has(kids, '#worksheet'), true, `press ${press}`);
        assert.equal(await kids.eval(`document.querySelector('${back}').parentElement.nextElementSibling.id`), 'worksheet-leave');
        assert.equal(await kids.eval("document.querySelectorAll('#worksheet-leave').length"), 1);
        assert.equal(await focused(kids), 'worksheet-leave-note');
      }
      assert.deepEqual([await shown(kids, '#worksheet-leave-retry'), await shown(kids, '#worksheet-leave-question'), await shown(kids, '#worksheet-leave-anyway')], [true, false, true]);
    });
  }

  await step('the message and its buttons can be seen and pressed at phone sizes and with doubled text', async () => {
    const seen = [];
    for (const width of [320, 360, 390, 1100]) for (const root of [16, 32]) for (const back of ['#worksheet-back', '#worksheet-back-end']) {
      await kids.send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: false });
      await kids.eval(`document.documentElement.style.fontSize = '${root}px'; true`);
      await kids.click(back);
      await kids.waitForText('#worksheet-leave-note', CANNOT);
      await sleep(80);
      const look = await kids.eval(`(() => {
        const note = document.querySelector('#worksheet-leave-note').getBoundingClientRect();
        // What a person meets at a button's middle, once the button has been brought up by going to it.
        const reached = ['retry', 'anyway'].map((which) => { const b = document.querySelector('#worksheet-leave-' + which);
          const r0 = b.getBoundingClientRect(); const atOnce = r0.top >= 0 && r0.bottom <= innerHeight; const tall = Math.round(r0.height); const cut = b.scrollWidth > b.clientWidth;
          b.focus(); const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { atOnce, tall, cut, hit: hit === b }; });
        return { top: Math.round(note.top), bottom: Math.round(note.bottom), noteHit: document.querySelector('#worksheet-leave').contains(document.elementFromPoint(note.left + 8, Math.max(note.top + 8, 1))), wide: document.documentElement.scrollWidth > innerWidth, reached };
      })()`);
      seen.push({ width, root, back, ...look });
    }
    for (const s of seen) console.log(`       ${JSON.stringify(s)}`);
    await kids.eval("document.documentElement.style.fontSize = ''; true");
    await kids.send('Emulation.clearDeviceMetricsOverride');
    for (const s of seen) {
      const where = `${s.width} wide, text ${s.root}, ${s.back}`;
      assert.ok(s.top >= 0 && s.top < 844 && s.noteHit, `the message starts in view: ${where}`);
      assert.ok(s.reached.every((b) => b.hit), `both buttons can be reached: ${where}`);
      assert.ok(s.reached.every((b) => b.tall < 844 && !b.cut), `each button can be read whole: ${where}`);
      assert.equal(s.wide, false, `nothing is wider than the window: ${where}`);
      if (s.root === 16) assert.ok(s.bottom <= 844 && s.reached.every((b) => b.atOnce), `all of it is in view at once: ${where}`);
    }
    await kids.click('#worksheet-back-end');
    await kids.waitFor('#worksheet-leave');
    await kids.shot('worksheet-leave');
  });

  await step('rows of four stay rows of four, nothing is wider than the page, and the save bar covers no control, at phone sizes and with doubled text', async () => {
    for (const width of [320, 360, 390, 1100]) for (const root of [16, 32]) {
      await kids.send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: false });
      await kids.eval(`document.documentElement.style.fontSize = '${root}px'; true`);
      await sleep(80);
      const look = await kids.eval(`(() => {
        const rows = [...document.querySelectorAll('#worksheet li')].filter((li) => li.textContent.trim() === ${JSON.stringify(GRID[0])});
        const lines = rows.map((li) => { const range = document.createRange(); range.selectNodeContents(li); return new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size; });
        const controls = [...document.querySelectorAll('#worksheet button, #worksheet input, #worksheet textarea, #worksheet select')].filter((el) => el.getClientRects().length && !el.disabled);
        const covered = controls.filter((el) => { el.focus(); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(hit === el || el.contains(hit) || hit?.closest('label')?.contains(el)); }).map((el) => el.id || el.className || el.name);
        return { lines, controls: controls.length, covered, wide: document.documentElement.scrollWidth - innerWidth };
      })()`);
      console.log(`       ${width} wide, text ${root}: ${JSON.stringify(look)}`);
      assert.deepEqual([look.lines, look.covered, look.wide <= 0], [[1, 1, 1], [], true], `${width} wide, text ${root}`);
      assert.ok(look.controls > 10);
    }
    await kids.eval("document.documentElement.style.fontSize = ''; true");
    await kids.send('Emulation.clearDeviceMetricsOverride');
  });

  await step('a new edit closes the message, and the next Back asks again about what is there now (SITE-MATH-3)', async () => {
    await kids.type(OTHER_BOX, 'three hundred forty-five');
    assert.equal(await has(kids, '#worksheet-leave'), false);
    await unsaved(kids);
    await kids.click('#worksheet-back-end');
    await kids.waitForText('#worksheet-leave-note', CANNOT);
    assert.equal(await has(kids, '#worksheet'), true);
  });

  await step('"Try saving again" says so when it fails again, and when it works Back leaves and nothing is lost', async () => {
    await kids.click('#worksheet-leave-retry');
    await kids.waitForText('#worksheet-save', /^Not saved yet/);
    await kids.waitForText('#worksheet-leave-note', CANNOT);
    await reachable(kids, true);
    await kids.click('#worksheet-leave-retry');
    await kids.waitForText('#worksheet-leave-note', /^Your work is saved now\. You can go back\.$/);
    await saved(kids);
    assert.deepEqual([await shown(kids, '#worksheet-leave-retry'), await shown(kids, '#worksheet-leave-anyway')], [false, false]);
    assert.equal(await focused(kids), 'worksheet-back-end');
    await kids.click('#worksheet-back-end');
    await kids.waitFor('#student-hello');
    await open(kids);
    assert.deepEqual([await value(kids, BOX), await value(kids, OTHER_BOX)], ['27', 'three hundred forty-five']);
  });

  await step('an answer changed while "Try saving again" is on its way: when that fails and Back asks again, the button works (WL-R1)', async () => {
    await reachable(kids, false);
    await kids.type(OTHER_BOX, 'three hundred forty-six');
    await unsaved(kids);
    await kids.click('#worksheet-back-end');
    await kids.waitForText('#worksheet-leave-note', CANNOT);
    // The next save waits until the test lets it fail.
    await kids.eval("window.held = []; window.realFetch = window.fetch; window.fetch = (url, options) => String(url).endsWith('/drafts') ? new Promise((_, fail) => window.held.push(() => fail(new TypeError('no connection')))) : window.realFetch(url, options); true");
    await kids.click('#worksheet-leave-retry');
    for (let i = 0; i < 100 && await kids.eval('window.held.length') === 0; i += 1) await sleep(30);
    assert.equal(await kids.eval('window.held.length'), 1);
    assert.equal(await kids.eval("document.querySelector('#worksheet-leave-retry').disabled"), true, 'not pressed twice while it is on its way');
    await kids.type(BOX, '28');
    assert.equal(await has(kids, '#worksheet-leave'), false);
    await kids.eval('window.fetch = window.realFetch; window.held[0](); true');
    await unsaved(kids);
    await kids.click('#worksheet-back-end');
    await kids.waitForText('#worksheet-leave-note', CANNOT);
    assert.deepEqual(await kids.eval("['retry', 'anyway'].map((which) => document.querySelector('#worksheet-leave-' + which).disabled)"), [false, false]);
    await reachable(kids, true);
    await kids.click('#worksheet-leave-retry');
    await kids.waitForText('#worksheet-leave-note', /^Your work is saved now/);
    await kids.click('#worksheet-back-end');
    await kids.waitFor('#student-hello');
    await open(kids);
    assert.deepEqual([await value(kids, BOX), await value(kids, OTHER_BOX)], ['28', 'three hundred forty-six']);
  });

  await step('"Leave without saving" leaves, and only what was not saved is gone', async () => {
    await reachable(kids, false);
    await kids.type(BOX, '99');
    await unsaved(kids);
    await kids.click('#worksheet-back');
    await kids.waitFor('#worksheet-leave-anyway');
    await reachable(kids, true);
    await kids.click('#worksheet-leave-anyway');
    await kids.waitFor('#student-hello');
    await open(kids);
    assert.equal(await value(kids, BOX), '28');
  });

  await step('an answer changed on another screen: the message says so and leads to that question; once settled, Back leaves', async () => {
    const second = await openPage('second screen', familyContext);
    pages.push(second);
    await second.goto(`${server.siteOrigin}/`);
    await second.waitFor('#student-hello');
    await open(second);
    await second.type(BOX, '31');
    await saved(second);
    await kids.type(BOX, '32');
    await kids.waitForText('#worksheet-save', /changed on another screen/);
    await kids.click('#worksheet-back-end');
    await kids.waitForText('#worksheet-leave-note', /^An answer was changed on another screen, so what you wrote here is not saved\. If you leave now, what is here is lost and the other answer is kept\.$/);
    assert.deepEqual([await shown(kids, '#worksheet-leave-retry'), await shown(kids, '#worksheet-leave-question'), await shown(kids, '#worksheet-leave-anyway')], [false, true, true]);
    await kids.click('#worksheet-leave-question');
    assert.equal(await kids.eval(`(() => { const b = document.activeElement; const r = b.getBoundingClientRect(); return b.matches('[data-question="w-gp1"] .ws-keep-mine') && r.top >= 0 && r.bottom <= innerHeight; })()`), true);
    await kids.click('[data-question="w-gp1"] .ws-keep-mine');
    await saved(kids);
    await kids.waitForText('#worksheet-leave-note', /^Your work is saved now/);
    await kids.click('#worksheet-back-end');
    await kids.waitFor('#student-hello');
    await open(kids);
    assert.equal(await value(kids, BOX), '32');
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of pages) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nWorksheet leaving browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nWorksheet leaving browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
