#!/usr/bin/env node
// Browser check for lesson format part L3b (docs/LESSON_FORMAT_L3.md, check A15), in real Chrome:
// one child with the same worksheet open on two screens, and replies that come late. Through the
// real pages and the real server (audit findings L3b-R1 to L3b-R4):
//   * a save that was on its way when the other screen typed or cleared never replaces that, never
//     puts a cleared answer back, and the child is told and chooses which answer to keep;
//   * that holds for a question nothing had been saved for;
//   * a lost reply to this screen's own save is not taken for a change on another screen;
//   * "Clear my answers" empties the boxes every time it is used;
//   * a verdict that arrives after the answer was changed or cleared is not shown, and an answer
//     sent again after a lost reply is still one try.
// The lesson is invented and labelled TEST.
//
//   node tests/browser/worksheet-two-screens.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame, L } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];
const Q = (id) => `.worksheet-question[data-question="${id}"]`;
const BOX = `${Q('w-gp1')} input`;
const ASKED = `${Q('w-gp1')} .ws-other-screen:not([hidden])`;
const SAVED = /^Your work is saved\.$/;
const OTHER = /^Not saved yet: an answer was changed on another screen\. Look for the message under that question\.$/;

/** Keep back this page's requests whose address ends in `what` until letGo. */
const hold = (page, what) => page.eval(`(() => { const real = window.__realFetch ?? (window.__realFetch = window.fetch); window.__held = [];
  window.fetch = (url, o) => (String(url).endsWith('/${what}') ? new Promise((done) => window.__held.push(() => done(real(url, o)))) : real(url, o)); return true; })()`);
const heldBack = async (page) => { for (let i = 0; i < 100 && (await page.eval('window.__held.length')) === 0; i += 1) await sleep(40); assert.equal(await page.eval('window.__held.length'), 1, 'one request is kept back'); };
const letGo = (page) => page.eval('(() => { window.__held.splice(0).forEach((go) => go()); window.fetch = window.__realFetch; return true; })()');
/** The next request whose address ends in `what` reaches the server, and its reply is lost. */
const loseReply = (page, what) => page.eval(`(() => { const real = window.__realFetch ?? (window.__realFetch = window.fetch);
  window.fetch = async (url, o) => { if (!String(url).endsWith('/${what}')) return real(url, o); window.fetch = real; await real(url, o); throw new TypeError('TEST: the reply was lost'); }; return true; })()`);
const value = (page, selector = BOX) => page.eval(`document.querySelector(${JSON.stringify(selector)}).value`);
const saved = (page) => page.waitForText('#worksheet-save', SAVED);
const clear = async (page) => { await page.click('#worksheet-clear'); await page.waitForText('#worksheet-clear', /^Press again/); await page.click('#worksheet-clear'); await page.waitForText('#worksheet-clear', /^Clear my answers$/); };
const feedback = (page) => page.text(`${Q('w-gp1')} .ws-feedback`);

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot(noGame);
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);
  let one;
  let two;
  /** What the server holds for this child's worksheet, asked for by the page's own code. */
  const held = () => one.eval(`import('/js/api.js').then((m) => m.api('GET', '/api/student/worksheets/${L}/1/work'))`);
  const open = async (page) => { await page.click('.worksheet-open'); await page.waitFor('#worksheet'); };
  /** Both screens open the worksheet afresh, so both hold what the server holds now. */
  const bothOpenAfresh = async () => { for (const page of [one, two]) { await page.reload(); await page.waitFor('#student-hello'); await open(page); } };

  await step('a TEST lesson is released and given to a child, who opens its worksheet on two screens', async () => {
    await operatorOpensSignup(operator, server);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await operator.waitFor('#operator-lessons');
    await operator.click('#lessons-list li .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
    await home.eval('location.reload(); true');
    await home.waitFor('#lesson-library-list .lesson-preview');
    await home.click('#lesson-library-list .lesson-preview');
    await home.waitFor('#give-lesson');
    await home.click('.give-to');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    one = await openPage('first screen', homeContext);
    await one.goto(`${server.siteOrigin}/`);
    // With one child in the family, the page may go straight to that child's pictures.
    await one.waitFor('.child-choice, .pictures');
    if (await one.eval("Boolean(document.querySelector('.child-choice'))")) await one.click('.child-choice');
    await one.tapPictures(PICTURES);
    await one.waitFor('#student-hello');
    await open(one);
    two = await openPage('second screen', homeContext);
    await two.goto(`${server.siteOrigin}/`);
    await two.waitFor('#student-hello');
    await open(two);
    assert.deepEqual(await held(), { drafts: {}, last: {} });
  });

  await step('a first save on its way when the other screen clears does not put the answer back; the child is told and chooses (L3b-R2)', async () => {
    await hold(two, 'drafts');
    await two.type(`${Q('w-ip4')} input`, '99');
    await heldBack(two);
    await clear(one);
    await letGo(two);
    await two.waitFor(`${Q('w-ip4')} .ws-other-screen:not([hidden])`);
    await two.waitForText('#worksheet-save', OTHER);
    assert.equal(await two.eval("document.querySelector('#worksheet-save-retry').hidden"), true);
    assert.match(await two.text(`${Q('w-ip4')} .ws-other-screen`), /changed on another screen, so what is here is not saved\. Which one do you want to keep\?/);
    assert.equal(await value(two, `${Q('w-ip4')} input`), '99', 'what was typed is still on this screen');
    assert.deepEqual((await held()).drafts['w-ip4'], { value: null, revision: 1 }, 'the server holds the cleared answer');
    await two.click('#worksheet-back');
    await two.waitForText('#worksheet-leave-note', /not saved yet\. Press Back again to leave anyway/);
    await two.click(`${Q('w-ip4')} .ws-take-other`);
    await saved(two);
    assert.equal(await value(two, `${Q('w-ip4')} input`), '');
    assert.equal(await two.eval(`document.querySelector('${Q('w-ip4')} .ws-other-screen').hidden`), true);
    await two.shot('99-worksheet-other-screen');
  });

  await step('an older save arriving after newer typing on the other screen does not replace it; either answer can be kept (L3b-R1)', async () => {
    await bothOpenAfresh();
    await hold(two, 'drafts');
    await two.type(BOX, '27');
    await heldBack(two);
    await one.type(BOX, '26');
    await saved(one);
    await letGo(two);
    await two.waitFor(ASKED);
    await two.waitForText('#worksheet-save', OTHER);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '26' }, 'the newer typing is what the server holds');
    assert.equal(await value(two), '27');
    assert.equal(await value(one), '26');
    await two.shot('99-worksheet-which-to-keep');

    // More typing while the question waits for the choice is not sent either.
    await two.type(BOX, '28');
    await sleep(1000);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '26' });
    await two.waitForText('#worksheet-save', OTHER);

    // "Keep what is on this screen" is the child's own choice, and saves it.
    await two.click(`${Q('w-gp1')} .ws-keep-mine`);
    await saved(two);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '28' });
    assert.equal(await two.eval(`document.querySelector('${Q('w-gp1')} .ws-other-screen').hidden`), true);

    // The first screen has not seen that. Its next typing is refused in turn, and it takes the other answer.
    await one.type(BOX, '29');
    await one.waitFor(ASKED);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '28' });
    await one.click(`${Q('w-gp1')} .ws-take-other`);
    await saved(one);
    assert.equal(await value(one), '28');
  });

  await step('an older save arriving after the other screen cleared does not bring the answer back (L3b-R1)', async () => {
    await bothOpenAfresh();
    await hold(two, 'drafts');
    await two.type(BOX, '5');
    await heldBack(two);
    await clear(one);
    await letGo(two);
    await two.waitFor(ASKED);
    assert.equal((await held()).drafts['w-gp1'].value, null, 'the answer stays cleared');
    await two.click(`${Q('w-gp1')} .ws-take-other`);
    await saved(two);
    assert.equal(await value(two), '');
  });

  await step('a lost reply to this screen\'s own save is not taken for another screen: the next typing is saved on top', async () => {
    await bothOpenAfresh();
    await loseReply(one, 'drafts');
    await one.type(BOX, '2');
    await one.waitForText('#worksheet-save', /^Not saved yet: the server cannot be reached\./);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '2' }, 'the save did land; only its reply was lost');
    await one.type(BOX, '26');
    await saved(one);
    assert.deepEqual((await held()).drafts['w-gp1'].value, { number: '26' });
    assert.equal(await one.eval(`document.querySelector('${Q('w-gp1')} .ws-other-screen').hidden`), true, 'the child is not asked to choose');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await one.waitForText(`${Q('w-gp1')} .ws-feedback`, /^Correct\.$/);
  });

  await step('"Clear my answers" empties the boxes every time, and the tries stay on record (L3b-R3)', async () => {
    const empty = "[...document.querySelectorAll('.ws-controls input, .ws-controls textarea')].every((el) => el.value === '') && document.querySelectorAll('.ws-choice[aria-pressed=\"true\"]').length === 0";
    for (const typed of ['80', '81', '82']) {
      await clear(one);
      assert.equal(await one.eval(empty), true, `the boxes are empty before ${typed}`);
      assert.equal(await feedback(one), '');
      await one.type(BOX, typed);
      await one.click(`${Q('w-ip1')} .ws-choice[data-option="o2"]`);
      await saved(one);
      assert.deepEqual((await held()).drafts['w-gp1'].value, { number: typed });
    }
    await clear(one);
    assert.equal(await one.eval(empty), true, 'and after the last clearing');
    const now = await held();
    assert.ok(Object.values(now.drafts).every((d) => d.value === null), 'the server holds no answer');
    assert.equal(now.last['w-gp1'].tryNumber, 1, 'the try made earlier is still kept');
    await one.reload();
    await one.waitFor('#student-hello');
    await open(one);
    assert.equal(await one.eval(empty), true, 'still empty when opened again');
  });

  await step('a verdict that arrives after the answer was changed or cleared is not shown; the try is kept as it was sent (L3b-R4)', async () => {
    await one.type(BOX, '26');
    await saved(one);
    await hold(one, 'tries');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await heldBack(one);
    await one.type(BOX, '27');
    await saved(one);
    await letGo(one);
    await sleep(500);
    assert.equal(await feedback(one), '', '"Correct." is not put under an answer that was not checked');
    assert.equal(await value(one), '27');
    assert.deepEqual((await held()).last['w-gp1'], { tryNumber: 2, result: 'right', answer: { number: 26 } }, 'the try holds the answer that was sent');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await one.waitForText(`${Q('w-gp1')} .ws-feedback`, /^Not yet\. Try again\.$/);

    // Changed and changed back: the boxes hold the answer that was sent, so its verdict is shown.
    await one.type(BOX, '26');
    await saved(one);
    await hold(one, 'tries');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await heldBack(one);
    await one.type(BOX, '2');
    await one.type(BOX, '26');
    await letGo(one);
    await one.waitForText(`${Q('w-gp1')} .ws-feedback`, /^Correct\.$/);
    await saved(one);

    // Cleared while the check is on its way.
    await hold(one, 'tries');
    await one.type(BOX, '27');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await heldBack(one);
    await clear(one);
    await letGo(one);
    await sleep(500);
    assert.equal(await feedback(one), '');
    assert.equal(await value(one), '');
    assert.deepEqual((await held()).last['w-gp1'], { tryNumber: 5, result: 'wrong', answer: { number: 27 } });
  });

  await step('an answer sent again after its reply was lost is one try, not two', async () => {
    await one.type(BOX, '26');
    await saved(one);
    await loseReply(one, 'tries');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await one.waitForText(`${Q('w-gp1')} .ws-feedback`, /^This answer could not be sent, so it has not been checked\./);
    assert.equal((await held()).last['w-gp1'].tryNumber, 6, 'the try did reach the server');
    await one.click(`${Q('w-gp1')} .ws-check`);
    await one.waitForText(`${Q('w-gp1')} .ws-feedback`, /^Correct\.$/);
    assert.deepEqual((await held()).last['w-gp1'], { tryNumber: 6, result: 'right', answer: { number: 26 } }, 'the same press again is the same try');
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home, one, two]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nWorksheet two-screens browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nWorksheet two-screens browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
