#!/usr/bin/env node
// Browser check for Phase 2b slice 0 (docs/PHASE_2B.md checks O1, O5, O11, O14, browser parts):
// real Chrome, real server. The student starts the mastery check before the lesson, in the middle
// of Learn; the unfinished Learn is set aside and returned to; an unfinished check is resumed, not
// replaced; and a second tab that still shows set-aside work has its answer saved and stands down.
//
//   node tests/browser/open-check.e2e.mjs [--shots <folder>] [--headed]
//
// This is automated browser evidence with a synthetic family. It is not a child using the lesson.
import assert from 'node:assert/strict';
import { runServer } from '../helpers/server.mjs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { lessonPage, operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';

const PICTURES = ['sun', 'cat', 'rocket', 'apple'];
const STUDENT = 'Ines';

/** The signed-in child's own queue of waiting answers in this browser's storage. */
const QUEUE = "(Object.keys(localStorage).find((k) => k.startsWith('gek_outbox_v1:')) ?? 'gek_outbox_v1:none')";
requireChrome();
const { steps, step } = stepRunner();
const server = await runServer();
let browser;
let failed = false;
try {
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\nSite: ${server.siteOrigin}  API: ${server.apiOrigin}\n`);
  const page = await openPage('laptop');
  const tab = lessonPage(page);
  const cardText = (p = page) => p.text('.lesson-card');
  const outbox = (p = page) => p.eval("JSON.parse(localStorage.getItem(" + QUEUE + ") ?? '[]').length");
  let second;
  let questionThree;

  await step('the parent sets up, approves this computer and the lesson', async () => {
    // The operator (on a page of its own) turns sign-up on; then the parent creates the family.
    await operatorOpensSignup(await openPage('operator'), server);
    await page.send('Page.bringToFront');
    await familySignsUp(page, server, STUDENT, PICTURES);
    await page.waitFor('.library-preview');
    await page.click('.library-preview');
    await page.waitFor('#approve-pack');
    await page.click('#approve-pack');
    await page.waitFor('#approve-confirmed');
    await page.click('#approve-confirmed');
    await page.waitFor('#pack-list li[data-state="approved"]');
  });

  await step('before any lesson step, the check is on offer beside the lesson (O1)', async () => {
    await page.click('#to-student');
    await page.waitFor('#picture-title');
    await page.tapPictures(PICTURES);
    await page.waitForText('#student-hello', new RegExp(`Hello, ${STUDENT}!`));
    assert.match(await cardText(), /Next: Learn\.Start/);
    assert.equal(await page.text('.check-go'), 'Try the check');
    assert.match(await page.text('.check-tries'), /You can start the check 2 more times today\./);
    await page.shot('30-check-on-offer');
  });

  await step('in the middle of Learn, the student starts the check; Learn is set aside, not lost (O1)', async () => {
    await tab.startStage('learn');
    await tab.atQuestion(1, 4);
    await page.click('#next');
    await tab.atQuestion(2, 4);
    await page.click('#stop-for-now');
    await page.waitFor('#student-hello');
    assert.match(await cardText(), /You are in the middle of: Learn\.Keep going/);
    await page.click('.check-go');
    await page.waitFor('.lesson[data-stage="mastery"]');
    await tab.atQuestion(1, 10);
    assert.equal(await page.text('#check'), 'Save answer');
    for (let n = 1; n <= 2; n += 1) {
      await tab.atQuestion(n, 10);
      await tab.answer();
      await page.waitForText('#neutral-ack', /^Answer saved\.$/);
      await tab.next();
    }
    await tab.atQuestion(3, 10);
    questionThree = await page.eval("document.querySelector('#prompt').textContent + '|' + (document.querySelector('svg.base-ten')?.getAttribute('aria-label') ?? '') + '|' + [...document.querySelectorAll('#choices button')].map((b) => b.textContent).join(',')");
    await page.click('#stop-for-now');
    await page.waitFor('#student-hello');
    assert.match(await cardText(), /You are in the middle of: Show what you know\.Keep going/);
    assert.equal(await page.text('.step-go[data-stage="learn"]'), 'Go back to: Learn');
    assert.equal(await page.eval("document.querySelector('.step-go[data-stage=\"learn\"]').dataset.state"), 'set-aside');
    assert.equal(await page.text('.check-go'), null, 'the check is the open work, so it is not offered a second time');
    await page.shot('31-learn-set-aside');
  });

  await step('after a reload, the unfinished check comes back with the same question, not a fresh one (O5)', async () => {
    await page.reload();
    await page.waitFor('#student-hello');
    await page.click('.lesson-go[data-action="resume"]');
    await page.waitFor('.lesson[data-stage="mastery"]');
    await tab.atQuestion(3, 10);
    const now = await page.eval("document.querySelector('#prompt').textContent + '|' + (document.querySelector('svg.base-ten')?.getAttribute('aria-label') ?? '') + '|' + [...document.querySelectorAll('#choices button')].map((b) => b.textContent).join(',')");
    assert.equal(now, questionThree);
  });

  await step('a second tab goes back to Learn; the first tab\'s next answer is saved and that tab stands down (O11)', async () => {
    second = await openPage('second-tab');
    await second.goto(`${server.siteOrigin}/`);
    await second.waitFor('#student-hello');
    await second.click('.step-go[data-stage="learn"]');
    await second.waitFor('.lesson[data-stage="learn"]');
    await second.waitForText('#lesson-where', /· 2 of 4$/);

    // The first tab still shows the check, which is now set aside. Its answer must not be lost.
    await tab.answer();
    await page.waitFor('#set-aside-title');
    assert.match(await page.text('#set-aside-text'), /Your answers are saved/);
    assert.equal(await outbox(), 0, 'nothing was left waiting or thrown away');
    await page.shot('32-stood-down');
    await page.click('#set-aside-continue');
    await page.waitFor('#student-hello');
    assert.match(await cardText(), /You are in the middle of: Learn\.Keep going/);
    assert.equal(await page.text('.check-go'), 'Go back to the check');
  });

  await step('Learn is finished from where it was left; then the check is taken up again at question 4 and passed', async () => {
    await page.click('.lesson-go[data-action="resume"]');
    await page.waitFor('.lesson[data-stage="learn"]');
    for (let n = 2; n <= 4; n += 1) { await tab.atQuestion(n, 4); await tab.next(); }
    await tab.stageDone(/You finished: Learn/);
    assert.match(await cardText(), /Next: Practice together\.Start/);
    await page.click('.check-go[data-action="resume"]');
    await page.waitFor('.lesson[data-stage="mastery"]');
    await tab.atQuestion(4, 10);
    for (let n = 4; n <= 10; n += 1) {
      await tab.atQuestion(n, 10);
      await tab.answer();
      await page.waitForText('#neutral-ack', /^Answer saved\.$/);
      await tab.next();
    }
    await tab.stageDone(/You passed the check/);
    assert.match(await page.text('.lesson-wait'), /Come back on another day for the second one/);
    assert.match(await page.text('.lesson-optional'), /You passed a check, so the rest of this lesson is up to you\./);
    const offered = await page.eval("[...document.querySelectorAll('.step-go')].map((b) => b.dataset.stage + ':' + b.textContent)");
    assert.deepEqual(offered, ['learn:Learn again', 'guided:Practice together', 'practice:Practice on your own'], 'every step is still available, as a choice');
    assert.equal(await page.text('.check-go'), null);
    await page.shot('33-passed-lesson-optional');
  });

  await step('the parent sees what was really done: Learn done, the rest not done, and the check taken early (O14)', async () => {
    await page.click('#student-logout');
    await page.waitFor('#picture-title');
    await page.hash('#/parent');
    await page.click('#parent-signin');
    await page.waitFor('#learning-card');
    assert.match(await page.text('#lesson-states'), /Learn: done\. Guided practice: not done\. Practice: not done\. A check was passed, so the remaining steps are optional\. Mastery checks passed on 1 of 2 days \(\d{4}-\d{2}-\d{2}\)\. Checks started today: 1 of 2\./);
    const rows = await page.eval("[...document.querySelectorAll('#activity-log tbody tr')].map((r) => r.children[2].textContent)");
    assert.deepEqual(rows, ['Mastery check: 10 of 10 right on the first try (100%), passed; taken before the lesson was finished', 'Learn: 4 screens']);
    // The check holds exactly ten answers: the one given from the stale tab was stored once.
    await page.eval("document.querySelectorAll('#activity-log .show-attempts')[0].click()");
    await page.waitFor('#attempts-table');
    const answers = await page.eval("[...document.querySelectorAll('#attempts-table tbody tr')].map((r) => r.dataset.item + '#' + r.dataset.try)");
    assert.equal(answers.length, 10);
    assert.equal(new Set(answers).size, 10);
    await page.shot('34-parent-record');
  });

  await step('no script errors or security-policy violations were reported in either tab', async () => {
    assert.deepEqual(page.problems, []);
    assert.deepEqual(second.problems, []);
  });

  console.log(`\nOpen-check browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nOpen-check browser check FAILED: ${err.stack ?? err}`);
  const log = server.output().split('\n').filter((l) => !l.startsWith('GEK_READY')).slice(-12).join('\n');
  if (log.trim()) console.error(`\nServer output:\n${log}`);
} finally {
  if (browser) await browser.close();
  await server.stop();
}
process.exit(failed ? 1 : 0);
