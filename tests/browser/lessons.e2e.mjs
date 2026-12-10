#!/usr/bin/env node
// Browser check for lesson format part L2 (docs/LESSON_FORMAT.md section 11, check K13), in real
// Chrome. The operator and a family each use a browser window of their own. Through the real pages:
//   * the operator sees the lesson folders that arrived as drafts and the one the checker refused;
//   * a draft that names a game cannot be released, and the page says why;
//   * a lesson opened earlier whose reply comes late never replaces the lesson opened after it,
//     for the operator and for the parent (audit finding L2-I1);
//   * a lesson with a pinned theme and no game, as a real lesson is written, is released too;
//   * the operator reads a draft's reading sheet, laid out one question to a block with the plain
//     sheet under it, and releases exactly those files;
//   * the parent then finds it and reads every question with its answer (giving it to a child is
//     checked in worksheet.e2e.mjs);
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
import { lessonRoot, noGame, themed, testKits } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);

  // Folders on this installation: a lesson with no game, a second version that names a game, one
  // the checker refuses, and a fourth version with a pinned TEST theme and no game.
  const kits = testKits();
  const lessons = lessonRoot(noGame, (f) => { f.lesson.version = 2; f.key.version = 2; f.lesson.title = 'TEST LESSON with a game'; }, (f) => { noGame(f); f.lesson.version = 3; f.key.version = 3; f.lesson.questions[0].prompt = ''; },
    themed(kits.pin, 4, 'TEST LESSON with a theme'));
  cleanup.push(() => { rmSync(lessons, { recursive: true, force: true }); rmSync(kits.root, { recursive: true, force: true }); });
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, GEK_TEST_THEME_DIR: kits.root, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const home = await openPage('family', await context());
  const row = (v) => `#lessons-list li[data-version="${v}"]`;
  const openLesson = async (v) => { await operator.click(`${row(v)} .lesson-open`); await operator.waitFor('#lesson-sheet'); };
  // Keep back this page's requests for a lesson version until letGo, which sends them in the order
  // they were asked for and says how many there were.
  const hold = (page, versions) => page.eval(`(() => { const real = window.__realFetch ?? (window.__realFetch = window.fetch); window.__held = [];
    window.fetch = (url, o) => (/test-lesson\\/[${versions}]$/.test(String(url)) ? new Promise((done) => window.__held.push(() => done(real(url, o)))) : real(url, o)); return true; })()`);
  const letGo = async (page) => { const n = await page.eval('(() => { const n = window.__held.length; window.__held.splice(0).forEach((go) => go()); window.fetch = window.__realFetch; return n; })()'); await sleep(400); return n; };
  const reloadParent = async () => { await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(150); await home.waitFor('#lesson-library-card'); };

  await step('the operator sees the lesson folders as drafts, and the one the checker refused', async () => {
    await operatorOpensSignup(operator, server);
    await operator.waitFor('#operator-lessons');
    assert.match(await operator.text('#lesson-import-problems'), /c\/v1: the lesson checker refuses it: \[question-fields\]/);
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('#lessons-list li')].map((li) => [li.dataset.version, li.dataset.state])"), [['4', 'draft'], ['2', 'draft'], ['1', 'draft']]);
    assert.match(await operator.text(row(2)), /Cannot be released yet/);
    assert.doesNotMatch(await operator.text(row(1)), /Cannot be released yet/);
    assert.doesNotMatch(await operator.text(row(4)), /Cannot be released yet/, 'a pinned theme does not block');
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

  // This step runs after the family's sign-up on purpose. Run before it, Chrome refused the family
  // window's passkey request (NotAllowedError); the cause was not found. It is inside Chrome, in a
  // window this step never touches.
  await step('a lesson opened earlier, whose reply comes late, never replaces the one the operator opened after it', async () => {
    // The earlier lesson's reply arrives after the later lesson is on screen.
    await hold(operator, '1');
    await operator.click(`${row(1)} .lesson-open`);
    await operator.click(`${row(2)} .lesson-open`);
    await operator.waitFor('#lesson-sheet');
    assert.match(await operator.text('#lesson-title'), /TEST LESSON with a game/);
    assert.equal(await letGo(operator), 1, 'the earlier request was still waiting');
    assert.match(await operator.text('#lesson-title'), /TEST LESSON with a game/, 'the late reply did not replace it');
    assert.match(await operator.text('#lesson-blockers'), /It names a game/);
    await operator.click('#lesson-back');
    await operator.waitFor('#operator-lessons');

    // Both replies wait, and the earlier lesson's reply arrives first.
    await hold(operator, '12');
    await operator.click(`${row(1)} .lesson-open`);
    await operator.click(`${row(2)} .lesson-open`);
    assert.equal(await letGo(operator), 2);
    await operator.waitFor('#lesson-sheet');
    assert.match(await operator.text('#lesson-title'), /TEST LESSON with a game/, 'the lesson opened last is the one shown');

    // The late reply arrives after Back: the list stays.
    await operator.click('#lesson-back');
    await operator.waitFor('#operator-lessons');
    await hold(operator, '1');
    await operator.click(`${row(1)} .lesson-open`);
    await operator.click(`${row(2)} .lesson-open`);
    await operator.waitFor('#lesson-sheet');
    await operator.click('#lesson-back');
    await operator.waitFor('#operator-lessons');
    assert.equal(await letGo(operator), 1);
    assert.equal(await operator.eval("document.querySelectorAll('#lesson-sheet').length"), 0, 'no sheet replaced the list');
    assert.equal(await operator.eval("document.querySelectorAll('#operator-lessons').length"), 1);
    // An ordinary opening still works afterwards.
    await openLesson(1);
    assert.match(await operator.text('#lesson-state'), /version 1\./);
    await operator.click('#lesson-back');
    await operator.waitFor('#operator-lessons');
  });

  await step('the operator reads the reading sheet of version 1 and releases exactly those files', async () => {
    await openLesson(1);
    const sheet = await operator.text('#lesson-sheet');
    assert.match(sheet, /TEST QUESTION/);
    assert.match(sheet, /asks \d+ of \d+/);
    // The same sheet laid out to read: one block per question, each with its prompt and where it is used.
    const blocks = await operator.eval("[...document.querySelectorAll('#lesson-reading .sheet-question')].map((q) => [q.dataset.question, q.querySelector('.sheet-prompt').textContent, q.textContent.includes('Used in: ')])");
    assert.equal(blocks.length, sheet.split('\n').filter((l) => /^\S+ {3}\[[a-z-]+\]/.test(l)).length, 'every question of the sheet has a block');
    assert.ok(blocks.every(([id, prompt, used]) => id && sheet.includes(`prompt: ${prompt}`) && used));
    assert.match(await operator.text('#lesson-reading'), /What the lesson teaches[\s\S]*Every question a child could meet[\s\S]*How the checks choose their questions/);
    assert.equal(await operator.eval("document.querySelector('#lesson-sheet-plain').open"), false, 'the plain sheet is there, closed');
    assert.equal(await operator.eval('document.documentElement.scrollWidth <= window.innerWidth'), true, 'nothing is wider than the page');
    assert.match(await operator.text('#lesson-state'), /grade-2\/math\/test-lesson, .*version 1\. Draft \(no family can see it\)\./);
    assert.match(await operator.text('#lesson-identity'), /Identity of these files: [0-9a-f]{64}/);
    assert.match(await operator.text('#lesson-files'), /key\.json \d+ bytes/);
    assert.equal(await operator.eval("document.querySelector('#lesson-blockers')"), null);
    await operator.shot('91-operator-lesson-sheet');
    await operator.click('#release-lesson');
    await operator.waitFor(`${row(1)}[data-state="released"]`);
    assert.match(await operator.text(row(1)), /Released \(parents can read it\)/);
  });

  await step('a lesson with a pinned theme and no game is released as well', async () => {
    await openLesson(4);
    assert.match(await operator.text('#lesson-title'), /TEST LESSON with a theme/);
    assert.equal(await operator.eval("document.querySelector('#lesson-blockers')"), null);
    assert.equal(await operator.eval("document.querySelector('#lesson-test')"), null, 'it is not a test-exempt lesson');
    await operator.click('#release-lesson');
    await operator.waitFor(`${row(4)}[data-state="released"]`);
  });

  await step('the parent finds the released lesson and reads its questions and answers; none of the operator\'s controls are there', async () => {
    await reloadParent();
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#lesson-library-list li')].map((li) => li.dataset.version)"), ['4', '1'], 'the draft is not shown');
    assert.match(await home.text('#lesson-library-card'), /then give a lesson to a child to work on their own screen/);
    await home.click('#lesson-library-list li[data-version="1"] .lesson-preview');
    await home.waitFor('#lesson-sheet');
    assert.match(await home.text('#lesson-sheet'), /TEST QUESTION/);
    assert.match(await home.text('#lesson-reading .sheet-question .sheet-prompt'), /TEST QUESTION/);
    assert.match(await home.text('#lesson-state'), /version 1\. Released\.$/);
    assert.equal(await home.eval("document.querySelectorAll('#release-lesson, #withdraw-lesson, #lesson-files').length"), 0);
    await home.shot('92-parent-lesson-sheet');
    await home.click('#lesson-back');
    await home.waitFor('#lesson-library-card');
  });

  await step('a lesson the parent opened earlier, whose reply comes late, never replaces the one opened after it', async () => {
    const read = (v) => `#lesson-library-list li[data-version="${v}"] .lesson-preview`;
    await hold(home, '1');
    await home.click(read(1));
    await home.click(read(4));
    await home.waitFor('#lesson-sheet');
    assert.match(await home.text('#lesson-title'), /TEST LESSON with a theme/);
    assert.equal(await letGo(home), 1, 'the earlier request was still waiting');
    assert.match(await home.text('#lesson-title'), /TEST LESSON with a theme/, 'the late reply did not replace it');
    await home.click('#lesson-back');
    await home.waitFor('#lesson-library-card');

    await hold(home, '14');
    await home.click(read(1));
    await home.click(read(4));
    assert.equal(await letGo(home), 2);
    await home.waitFor('#lesson-sheet');
    assert.match(await home.text('#lesson-title'), /TEST LESSON with a theme/, 'the lesson opened last is the one shown');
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
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#lesson-library-list li')].map((li) => li.dataset.version)"), ['4'], 'only the version still released');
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
