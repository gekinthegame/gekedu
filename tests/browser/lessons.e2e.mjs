#!/usr/bin/env node
// Browser check for lesson format part L2 (docs/LESSON_FORMAT.md section 11, check K13), in real
// Chrome. The operator and a family each use a browser window of their own. Through the real pages:
//   * the operator sees the lesson folders that arrived as drafts and the one the checker refused;
//   * a draft that names a game cannot be released, and the page says why;
//   * the operator reads a draft's reading sheet and releases exactly those files;
//   * the parent then finds it, reads every question with its answer, and is offered no way to
//     give it to a child;
//   * the operator withdraws it with a reason, and the parent no longer sees it.
// Every lesson is invented and labelled TEST.
//
//   node tests/browser/lessons.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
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

  // Folders on this installation: a lesson with no game, a second version that names a game, and
  // one the checker refuses.
  const lessons = lessonRoot(noGame, (f) => { f.lesson.version = 2; f.key.version = 2; f.lesson.title = 'TEST LESSON with a game'; }, (f) => { noGame(f); f.lesson.version = 3; f.key.version = 3; f.lesson.questions[0].prompt = ''; });
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const home = await openPage('family', await context());
  const row = (v) => `#lessons-list li[data-version="${v}"]`;
  const openLesson = async (v) => { await operator.click(`${row(v)} .lesson-open`); await operator.waitFor('#lesson-sheet'); };
  const reloadParent = async () => { await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(150); await home.waitFor('#lesson-library-card'); };

  await step('the operator sees the lesson folders as drafts, and the one the checker refused', async () => {
    await operatorOpensSignup(operator, server);
    await operator.waitFor('#operator-lessons');
    assert.match(await operator.text('#lesson-import-problems'), /c\/v1: the lesson checker refuses it: \[question-fields\]/);
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('#lessons-list li')].map((li) => [li.dataset.version, li.dataset.state])"), [['2', 'draft'], ['1', 'draft']]);
    assert.match(await operator.text(row(2)), /Cannot be released yet/);
    assert.doesNotMatch(await operator.text(row(1)), /Cannot be released yet/);
    assert.doesNotMatch(await operator.text('#operator-lessons'), /TEST QUESTION/);
    await operator.shot('90-operator-lessons');
  });

  await step('a draft that names a game cannot be released, and the page says why', async () => {
    await openLesson(2);
    assert.match(await operator.text('#lesson-blockers'), /It names a game/);
    assert.equal(await operator.eval("document.querySelector('#release-lesson').disabled"), true);
    await operator.click('#lesson-back');
    await operator.waitFor('#operator-lessons');
  });

  await step('a family signs up while nothing is released: there is nothing to read', async () => {
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.waitFor('#lesson-library-card');
    assert.match(await home.text('#no-lesson-library'), /None yet/);
  });

  await step('the operator reads the reading sheet of version 1 and releases exactly those files', async () => {
    await openLesson(1);
    const sheet = await operator.text('#lesson-sheet');
    assert.match(sheet, /TEST QUESTION/);
    assert.match(sheet, /asks \d+ of \d+/);
    assert.match(await operator.text('#lesson-state'), /grade-2\/math\/test-lesson, .*version 1\. Draft \(no family can see it\)\./);
    assert.match(await operator.text('#lesson-identity'), /Identity of these files: [0-9a-f]{64}/);
    assert.match(await operator.text('#lesson-files'), /key\.json \d+ bytes/);
    assert.equal(await operator.eval("document.querySelector('#lesson-blockers')"), null);
    await operator.shot('91-operator-lesson-sheet');
    await operator.click('#release-lesson');
    await operator.waitFor(`${row(1)}[data-state="released"]`);
    assert.match(await operator.text(row(1)), /Released \(parents can read it\)/);
  });

  await step('the parent finds the released lesson, reads its questions and answers, and cannot give it to a child', async () => {
    await reloadParent();
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#lesson-library-list li')].map((li) => li.dataset.version)"), ['1'], 'the draft is not shown');
    assert.match(await home.text('#lesson-library-card'), /cannot be given to a child yet/);
    await home.click('#lesson-library-list .lesson-preview');
    await home.waitFor('#lesson-sheet');
    assert.match(await home.text('#lesson-sheet'), /TEST QUESTION/);
    assert.match(await home.text('#lesson-state'), /Released\. It cannot be given to a child yet\./);
    assert.equal(await home.eval("document.querySelectorAll('#release-lesson, #withdraw-lesson, #lesson-files, input[type=checkbox]').length"), 0);
    await home.shot('92-parent-lesson-sheet');
    await home.click('#lesson-back');
    await home.waitFor('#lesson-library-card');
  });

  await step('the operator withdraws it with a reason, and the parent no longer sees it', async () => {
    await openLesson(1);
    await operator.click('#withdraw-lesson');
    await operator.waitForText('#lesson-error', /Please check what you entered/);
    await operator.type('#withdraw-lesson-reason', 'TEST REASON: a mistake in question 3');
    await operator.click('#withdraw-lesson');
    await operator.waitFor(`${row(1)}[data-state="withdrawn"]`);
    await openLesson(1);
    assert.match(await operator.text('#lesson-state'), /Withdrawn\. Withdrawn .*: TEST REASON: a mistake in question 3/);
    assert.equal(await operator.eval("document.querySelectorAll('#release-lesson, #withdraw-lesson').length"), 0);
    await reloadParent();
    assert.match(await home.text('#no-lesson-library'), /None yet/);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nLessons browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLessons browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
