#!/usr/bin/env node
// Browser check for lesson format part L3b (docs/LESSON_FORMAT_L3.md, check A11), in real Chrome:
// a server that could not load the marking rules. A child still opens and reads the worksheet, is
// told plainly that answers cannot be checked, and is given nothing to type into or press.
// The lesson is invented and labelled TEST.
//
//   node tests/browser/worksheet-read-only.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot(noGame);
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1', GEK_TEST_NO_MARKING: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);

  await step('the server starts without the marking rules and says so; a lesson is released and given to a child', async () => {
    assert.match(server.output(), /The marking rules could not be loaded, so children can read worksheets but not answer on them/);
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
  });

  await step('the child reads the whole worksheet, is told answers cannot be checked, and has nothing to answer with', async () => {
    const kids = await openPage('children', homeContext);
    await kids.goto(`${server.siteOrigin}/`);
    // With one child in the family, the page may go straight to that child's pictures.
    await kids.waitFor('.child-choice, .pictures');
    if (await kids.eval("Boolean(document.querySelector('.child-choice'))")) await kids.click('.child-choice');
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    await kids.click('.worksheet-open');
    await kids.waitFor('#worksheet');
    assert.match(await kids.text('#worksheet-read-only'), /You can read this lesson here\. Answers cannot be checked on this screen right now\./);
    assert.equal(await kids.eval("document.querySelectorAll('.worksheet-question').length"), 9);
    assert.equal(await kids.eval("document.querySelectorAll('#worksheet input, #worksheet textarea, .ws-check, .ws-choice, #worksheet-bar').length"), 0);
    assert.match(await kids.text('.worksheet-question[data-question="w-ip1"]'), /Choose one answer\.TEST CHOICE ATEST CHOICE BTEST CHOICE C/);
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');
    assert.deepEqual(kids.problems, []);
  });

  console.log(`\nWorksheet read-only browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nWorksheet read-only browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
