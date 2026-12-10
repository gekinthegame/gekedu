#!/usr/bin/env node
// Browser check for the reading sheet laid out to read (docs/LESSON_FORMAT.md section 11.7, check
// K21), in real Chrome. What the page shows is compared with the lesson's own files, not with the
// sheet's words: the choices marked "right answer" are exactly the options the key names, and every
// unit the lesson gives stands with its answer. For the operator and for the parent.
// The lesson is invented and labelled TEST. It is built to catch audit findings L2-V1 and L2-V2:
// choices whose own text reads like two other choices joined, and a unit in each place one can be.
//
//   node tests/browser/lesson-reading.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame } from '../helpers/lesson-library.mjs';

const choices = (...labels) => ({ options: labels.map((label, i) => ({ id: `o${i + 1}`, label })) });
/** The TEST lesson with the choices and units that the view once got wrong. */
function awkward(f) {
  noGame(f);
  const q = (id) => f.lesson.questions.find((question) => question.id === id);
  q('w-ip2').data = choices('TEST red', 'TEST blue', 'TEST red; TEST blue', 'TEST green');
  f.key.entries['w-ip2'].answer = ['o1', 'o2'];
  q('c-m1').data = choices('TEST one', 'TEST two', 'TEST one; TEST two');
  f.key.entries['c-m1'].answer = ['o3'];
  q('w-ip1').data = choices('TEST A', 'TEST B', 'TEST A; TEST B');
  f.key.entries['w-ip1'].answer = 'o3';
  q('w-gp1').data.unit = 'cm';
  q('w-gp2').data.fields[0].unit = 'mm';
  q('w-ae1').data.unit = 'm';
}

/** What the page must show, worked out from the lesson's files alone. */
function expected(folder) {
  const { questions } = JSON.parse(readFileSync(path.join(folder, 'lesson.json'), 'utf8'));
  const { entries } = JSON.parse(readFileSync(path.join(folder, 'key.json'), 'utf8'));
  const right = {};
  const units = {};
  for (const q of questions) {
    if (q.data.options) right[q.id] = q.data.options.map((o) => [o.label, [entries[q.id].answer].flat().includes(o.id)]);
    const found = [q.data.unit, ...(q.data.fields ?? []).map((f) => f.unit)].filter((unit) => unit !== undefined);
    if (found.length > 0) units[q.id] = found;
  }
  return { right, units };
}

/** What the page shows: each choice with whether it is marked right, and the text of each answer line. */
const SHOWN = `(() => { const right = {}; const answers = {};
  for (const card of document.querySelectorAll('#lesson-reading .sheet-question')) {
    const id = card.dataset.question;
    const options = [...card.querySelectorAll('.sheet-choices li')];
    if (options.length) right[id] = options.map((li) => [li.firstChild.textContent, li.hasAttribute('data-right') && / — right answer$/.test(li.textContent)]);
    answers[id] = [...card.querySelectorAll('.sheet-boxes li, .sheet-answer')].map((el) => el.textContent);
  }
  return { right, answers }; })()`;

async function reads(page, want) {
  const shown = await page.eval(SHOWN);
  assert.deepEqual(shown.right, want.right, 'the choices marked right are the key\'s, and no other');
  for (const [id, units] of Object.entries(want.units)) {
    for (const unit of units) assert.ok(shown.answers[id].some((text) => text.endsWith(` ${unit}`)), `${id}: an answer is shown with its unit ${unit}: ${JSON.stringify(shown.answers[id])}`);
  }
  assert.equal(Object.values(shown.right).flat().filter(([, marked]) => marked).length, 4, 'four choices are right in this lesson');
  assert.match(await page.text('[data-question="w-ip5"]'), /pieces: \["hundreds","tens","ones"\]/, 'data with no place of its own is shown as written');
}

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot(awkward);
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const want = expected(path.join(lessons, 'a', 'v1'));
  assert.deepEqual(Object.keys(want.units), ['w-gp1', 'w-gp2', 'w-ip4', 'w-ae1'], 'the TEST lesson has a unit in each kind of place');
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const home = await openPage('family', await context());

  await step('the checker accepts the awkward TEST lesson and a family signs up', async () => {
    await operatorOpensSignup(operator, server);
    await operator.waitFor('#operator-lessons');
    assert.equal(await operator.eval("document.querySelector('#lesson-import-problems')"), null);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.waitFor('#lesson-library-card');
  });

  await step('the operator sees the key\'s choices marked right and every unit with its answer', async () => {
    await operator.click('#lessons-list li .lesson-open');
    await operator.waitFor('#lesson-reading');
    await reads(operator, want);
    await operator.shot('93-operator-lesson-reading');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
  });

  await step('the parent sees the same', async () => {
    await home.eval('location.reload(); true');
    await home.waitFor('#lesson-library-list .lesson-preview');
    await home.click('#lesson-library-list .lesson-preview');
    await home.waitFor('#lesson-reading');
    await reads(home, want);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nLesson reading browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLesson reading browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
