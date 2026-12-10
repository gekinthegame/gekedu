#!/usr/bin/env node
// Browser check for lesson format part L3a (docs/LESSON_FORMAT_L3.md, check W7), in real Chrome.
// Through the real pages:
//   * a parent reads a released lesson and gives it to one of two children;
//   * that child finds it on their home, opens it and sees every section, question, hint and
//     figure in the lesson's order, and is told answers cannot be typed yet;
//   * nothing of the key is in the page or in what the server sent it, and no check question is;
//   * the other child does not see it;
//   * the page fits a phone;
//   * a worksheet opened earlier whose reply comes late never replaces the one opened after it
//     (audit finding L3a-R1);
//   * after the parent stops it, the first child no longer has it; brought back, they do.
// The lesson is invented and labelled TEST.
//
//   node tests/browser/worksheet.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame, versioned } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  // Two versions, so that one child can hold two worksheets.
  const lessons = lessonRoot(noGame, versioned(2, 'TEST LESSON version 2'));
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const folder = path.join(lessons, 'a', 'v1');
  const lesson = JSON.parse(readFileSync(path.join(folder, 'lesson.json'), 'utf8'));
  const key = JSON.parse(readFileSync(path.join(folder, 'key.json'), 'utf8'));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);
  let ada;
  let ben;
  let kids;
  const signIn = async (childId, name) => {
    await kids.goto(`${server.siteOrigin}/`);
    await kids.waitFor('#who-title');
    await kids.click(`.child-choice[data-child="${childId}"]`);
    await kids.tapPictures(PICTURES);
    await kids.waitForText('#student-hello', new RegExp(`Hello, ${name}!`));
  };
  const openParentLesson = async (lessonVersion = 1) => {
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.eval('location.reload(); true');
    await sleep(150);
    await home.waitFor(`#lesson-library-list li[data-version="${lessonVersion}"] .lesson-preview`);
    await home.click(`#lesson-library-list li[data-version="${lessonVersion}"] .lesson-preview`);
    await home.waitFor('#give-lesson');
  };

  // A child signing in on this computer ended the parent's sign-in, so the parent signs in again.
  const parentBack = async (lessonVersion = 1) => { await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(200); await home.waitFor('#parent-signin'); await home.click('#parent-signin'); await home.waitFor('#dashboard-title'); await openParentLesson(lessonVersion); };
  // Keep back this page's worksheet requests for the versions named until letGo, which sends them in the order asked.
  const hold = (page, versions) => page.eval(`(() => { const real = window.__realFetch ?? (window.__realFetch = window.fetch); window.__held = [];
    window.fetch = (url, o) => (/worksheets\\/.*\\/[${versions}]$/.test(String(url)) ? new Promise((done) => window.__held.push(() => done(real(url, o)))) : real(url, o)); return true; })()`);
  const letGo = async (page) => { const n = await page.eval('(() => { const n = window.__held.length; window.__held.splice(0).forEach((go) => go()); window.fetch = window.__realFetch; return n; })()'); await sleep(400); return n; };

  await step('the operator releases the TEST lesson; a family with two children signs up', async () => {
    await operatorOpensSignup(operator, server);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.type('#child-name', 'Benedikt');
    await home.click('#add-child');
    await home.waitFor('.child:nth-of-type(2)');
    [ada, ben] = await home.eval("[...document.querySelectorAll('.child')].map((c) => c.dataset.child)");
    await home.click(`.child[data-child="${ben}"] .child-set-pictures`);
    await home.tapPictures(PICTURES);
    await home.click('#save-pictures');
    await home.waitForText(`.child[data-child="${ben}"] .child-pictures-status`, /are set/);
    await operator.waitFor('#operator-lessons');
    for (const v of [1, 2]) {
      await operator.click(`#lessons-list li[data-version="${v}"] .lesson-open`);
      await operator.waitFor('#release-lesson');
      if (v === 1) assert.match(await operator.eval("document.querySelector('#release-lesson').closest('section').textContent"), /each parent chooses which of their own children may open it/);
      await operator.click('#release-lesson');
      await operator.waitFor(`#lessons-list li[data-version="${v}"][data-state="released"]`);
    }
  });

  await step('the parent reads the lesson and gives it to one child only', async () => {
    await openParentLesson();
    assert.match(await home.text('#give-lesson'), /cannot type answers on the screen yet/);
    assert.deepEqual(await home.eval("[...document.querySelectorAll('.give-to')].map((b) => [b.dataset.child, b.checked])"), [[ada, false], [ben, false]], 'nobody is ticked for the parent');
    await home.click('#give-lesson-button');
    await home.waitForText('#give-lesson-error', /Tick at least one child first/);
    await home.click(`.give-to[data-child="${ada}"]`);
    await home.click('#give-lesson-button');
    await home.waitFor(`#child-lesson-list li[data-child="${ada}"][data-state="approved"]`);
    assert.match(await home.text('#child-lesson-list'), /Adabelle has this lesson\./);
    assert.deepEqual(await home.eval("[...document.querySelectorAll('.give-to')].map((b) => b.dataset.child)"), [ben], 'the other child can still be given it');
    await home.shot('95-parent-give-lesson');
  });

  await step('that child opens the worksheet: every section, question, hint and figure, in order, and no answering', async () => {
    kids = await openPage('children', homeContext);
    await signIn(ada, 'Adabelle');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-card')].map((c) => [c.dataset.lesson, c.dataset.version])"), [[lesson.lessonId, '1']]);
    await kids.eval(`(() => { const real = window.fetch; window.__sent = []; window.fetch = async (...a) => { const r = await real(...a); r.clone().text().then((t) => window.__sent.push(t)); return r; }; return true; })()`);
    await kids.click('.worksheet-open');
    await kids.waitFor('#worksheet');
    assert.equal(await kids.text('#worksheet-title'), lesson.title);
    assert.match(await kids.text('#worksheet-read-only'), /cannot type your answers on this screen yet/);
    const wanted = ['goal', 'teach', 'worked', ...['guided', 'independent', 'apply', 'extension'].filter((s) => s in lesson.worksheet)];
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-section')].map((s) => s.dataset.section)"), wanted);
    const shown = await kids.eval("[...document.querySelectorAll('.worksheet-question')].map((q) => q.dataset.question)");
    assert.deepEqual(shown, Object.values(lesson.worksheet).flat(), "the worksheet's questions, in the lesson's order");
    const page = await kids.eval("document.querySelector('#worksheet').textContent");
    const onSheet = lesson.questions.filter((q) => shown.includes(q.id));
    for (const q of onSheet) assert.ok(page.includes(q.prompt), `prompt of ${q.id}`);
    for (const q of onSheet.filter((q) => q.hint)) assert.ok(page.includes(q.hint), `hint of ${q.id}`);
    for (const b of Object.values(lesson.teaching).flat()) for (const t of [b.text, b.term, b.meaning, ...(b.items ?? [])].filter(Boolean)) assert.ok(page.includes(t), `teaching block ${b.id}`);
    const figures = [...Object.values(lesson.teaching).flat(), ...onSheet].filter((x) => x.figure).map((x) => x.figure);
    assert.ok(figures.length >= 2);
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-figure')].map((f) => [f.dataset.kind, f.querySelector('figcaption').textContent, f.querySelectorAll('svg').length])"), figures.map((f) => [f.kind, f.description, 1]), 'every figure is drawn once with its description');
    assert.equal(await kids.eval("document.querySelectorAll('#worksheet input, #worksheet textarea, #worksheet select').length"), 0, 'nothing to type into');

    // Nothing of the key, and no question that only a check uses, in the page or in what was sent.
    await sleep(100);
    const everything = `${page}\n${(await kids.eval('window.__sent')).join('\n')}`;
    assert.ok(everything.includes(onSheet[0].prompt), 'the reply that was looked at is the worksheet');
    const keyTexts = [...new Set(Object.values(key.entries).flatMap(textsOf).filter((t) => t.length >= 12))];
    assert.ok(keyTexts.length >= 4);
    for (const t of keyTexts) assert.ok(!everything.includes(t), `text of the key reached the child's browser: ${t}`);
    for (const q of lesson.questions.filter((q) => !shown.includes(q.id))) assert.ok(!everything.includes(q.prompt), `a question not on the worksheet reached the child's browser: ${q.id}`);
    await kids.shot('96-child-worksheet');
  });

  await step('the worksheet fits a phone', async () => {
    for (const width of [390, 320]) {
      await kids.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true });
      await sleep(200);
      assert.equal(await kids.eval('document.documentElement.scrollWidth <= window.innerWidth'), true, `nothing is wider than ${width}px`);
      // A number line's labels are drawn at a size a child can read (audit finding L3a-V1).
      const sizes = await kids.eval("[...document.querySelectorAll('svg.figure-number-line')].map((svg) => svg.getBoundingClientRect().width / svg.viewBox.baseVal.width * parseFloat(getComputedStyle(svg.querySelector('.label')).fontSize))");
      assert.ok(sizes.length >= 1 && sizes.every((px) => px >= 11), `number-line labels at ${width}px: ${sizes.map((px) => px.toFixed(1))}`);
      assert.equal(await kids.eval("[...document.querySelectorAll('.figure-scroll')].every((box) => box.tabIndex === 0)"), true, 'each drawing box can be reached with the keyboard');
    }
    // A line with every one of 22 marks labelled, drawn by the page's own code, keeps the same label size (audit finding L3a-V2).
    const dense = await kids.eval(`import('/js/worksheet-figures.js').then(({ figureOf }) => {
      const f = figureOf({ kind: 'number-line', min: 0, max: 21, step: 1, labels: Array.from({ length: 22 }, (_, i) => i), description: 'TEST DESCRIPTION: a line from 0 to 21.' });
      document.querySelector('#worksheet').append(f);
      const svg = f.querySelector('svg');
      const out = [svg.querySelectorAll('.label').length, svg.getBoundingClientRect().width / svg.viewBox.baseVal.width * parseFloat(getComputedStyle(svg.querySelector('.label')).fontSize), document.documentElement.scrollWidth <= window.innerWidth];
      f.remove();
      return out;
    })`);
    assert.equal(dense[0], 22);
    assert.ok(dense[1] >= 11 && dense[2] === true, `a dense number line at 320px: labels ${dense[1].toFixed(1)}px, page not wider: ${dense[2]}`);
    await kids.shot('97-child-worksheet-phone');
    await kids.send('Emulation.clearDeviceMetricsOverride');
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');
  });

  await step('the other child does not have it', async () => {
    await kids.click('#student-logout');
    await signIn(ben, 'Benedikt');
    assert.equal(await kids.eval("document.querySelectorAll('.worksheet-card').length"), 0);
    assert.match(await kids.text('#no-lessons'), /coming soon/);
    await kids.click('#student-logout');
  });

  await step('a worksheet opened earlier, whose reply comes late, never replaces the one the child opened after it', async () => {
    await parentBack(2);
    await home.click(`.give-to[data-child="${ada}"]`);
    await home.click('#give-lesson-button');
    await home.waitFor(`#child-lesson-list li[data-child="${ada}"][data-state="approved"]`);
    await signIn(ada, 'Adabelle');
    const open = (v) => `.worksheet-card[data-version="${v}"] .worksheet-open`;
    assert.equal(await kids.eval("document.querySelectorAll('.worksheet-card').length"), 2);

    // The first is asked for and its reply kept back; the second is opened and shown; then the first reply arrives.
    await hold(kids, '1');
    await kids.click(open(1));
    await kids.click(open(2));
    await kids.waitForText('#worksheet-title', /^TEST LESSON version 2$/);
    assert.equal(await letGo(kids), 1, 'the earlier request was still waiting');
    assert.equal(await kids.text('#worksheet-title'), 'TEST LESSON version 2', 'the late reply did not replace it');
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');

    // Both replies kept back and let go in the order asked: the one opened last is shown.
    await hold(kids, '12');
    await kids.click(open(1));
    await kids.click(open(2));
    assert.equal(await letGo(kids), 2);
    await kids.waitForText('#worksheet-title', /^TEST LESSON version 2$/);
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');
    await kids.click('#student-logout');
  });

  await step('the parent stops it and the first child no longer has it; brought back, they do', async () => {
    await parentBack();
    await home.click(`.child-lesson-stop[data-child="${ada}"]`);
    await home.waitFor(`#child-lesson-list li[data-child="${ada}"][data-state="stopped"]`);
    assert.match(await home.text('#child-lesson-list'), /Stopped for Adabelle\./);
    await signIn(ada, 'Adabelle');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-card')].map((c) => c.dataset.version)"), ['2'], 'only the version that was not stopped');
    await parentBack();
    await home.click(`.child-lesson-back[data-child="${ada}"]`);
    await home.waitFor(`#child-lesson-list li[data-child="${ada}"][data-state="approved"]`);
    await signIn(ada, 'Adabelle');
    await kids.waitFor('.worksheet-card[data-version="1"]');
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home, kids]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nWorksheet browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nWorksheet browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
