#!/usr/bin/env node
// Browser check for lesson format part L3 (docs/LESSON_FORMAT_L3.md, checks W7 and A9), in real Chrome.
// Through the real pages:
//   * a parent reads a released lesson and gives it to one of two children;
//   * that child finds it on their home, opens it and sees every section, question, hint and
//     figure in the lesson's order, and answers each question: the server says right or not yet;
//   * work is saved as the child goes, is there after closing the page, is never shown as saved
//     when the server cannot be reached, and "Clear my answers" empties it for good;
//   * the parent reads that child's every try beside the key;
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
  let home;
  let ada;
  let ben;
  let kids;
  let shown;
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

  // A child signing in on this computer ends the parent's sign-in; then the parent signs in again.
  const parentBack = async (lessonVersion = 1) => { await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(200); await home.waitFor('#parent-signin, #dashboard-title'); if (await home.eval("Boolean(document.querySelector('#parent-signin'))")) { await home.click('#parent-signin'); await home.waitFor('#dashboard-title'); } await openParentLesson(lessonVersion); };
  // Keep back this page's worksheet requests for the versions named until letGo, which sends them in the order asked.
  const hold = (page, versions) => page.eval(`(() => { const real = window.__realFetch ?? (window.__realFetch = window.fetch); window.__held = [];
    window.fetch = (url, o) => (/worksheets\\/.*\\/[${versions}]$/.test(String(url)) ? new Promise((done) => window.__held.push(() => done(real(url, o)))) : real(url, o)); return true; })()`);
  const letGo = async (page) => { const n = await page.eval('(() => { const n = window.__held.length; window.__held.splice(0).forEach((go) => go()); window.fetch = window.__realFetch; return n; })()'); await sleep(400); return n; };

  await step('the operator releases the TEST lesson; a family with two children signs up', async () => {
    await operatorOpensSignup(operator, server);
    home = await openPage('family', homeContext);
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
      if (v === 1) assert.match(await operator.eval("document.querySelector('#release-lesson').closest('section').textContent"), /each parent chooses which of their own children may open it and answer its worksheet/);
      await operator.click('#release-lesson');
      await operator.waitFor(`#lessons-list li[data-version="${v}"][data-state="released"]`);
    }
  });

  await step('the parent reads the lesson and gives it to one child only', async () => {
    await openParentLesson();
    assert.match(await home.text('#give-lesson'), /told whether it is right, never what the answer is/);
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

  const Q = (id) => `.worksheet-question[data-question="${id}"]`;
  const told = (id, pattern) => kids.waitForText(`${Q(id)} .ws-feedback`, pattern);
  const press = (id) => kids.click(`${Q(id)} .ws-check`);
  const saved = () => kids.waitForText('#worksheet-save', /^Your work is saved\.$/);
  const openSheet = async () => { await kids.click('.worksheet-card[data-version="1"] .worksheet-open'); await kids.waitFor('#worksheet'); };
  const apiPort = new URL(server.apiOrigin).port;
  const reachable = (yes) => kids.send('Network.setBlockedURLs', { urls: yes ? [] : [`*:${apiPort}/*`] });

  await step('that child opens the worksheet: every section, question, hint and figure, in order, with a way to answer each question', async () => {
    kids = await openPage('children', homeContext);
    await signIn(ada, 'Adabelle');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-card')].map((c) => [c.dataset.lesson, c.dataset.version])"), [[lesson.lessonId, '1']]);
    // Everything the server sends this page from here on is kept, to be searched for the key below.
    await kids.eval(`(() => { const real = window.fetch; window.__sent = []; window.fetch = async (...a) => { const r = await real(...a); r.clone().text().then((t) => window.__sent.push(t)); return r; }; return true; })()`);
    await openSheet();
    assert.equal(await kids.text('#worksheet-title'), lesson.title);
    assert.equal(await kids.eval("document.querySelector('#worksheet-read-only')"), null);
    assert.equal(await kids.text('#worksheet-save'), 'Your work is saved.');
    const wanted = ['goal', 'teach', 'worked', ...['guided', 'independent', 'apply', 'extension'].filter((s) => s in lesson.worksheet)];
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-section')].map((s) => s.dataset.section)"), wanted);
    shown = await kids.eval("[...document.querySelectorAll('.worksheet-question')].map((q) => q.dataset.question)");
    assert.deepEqual(shown, Object.values(lesson.worksheet).flat(), "the worksheet's questions, in the lesson's order");
    const page = await kids.eval("document.querySelector('#worksheet').textContent");
    const onSheet = lesson.questions.filter((q) => shown.includes(q.id));
    for (const q of onSheet) assert.ok(page.includes(q.prompt), `prompt of ${q.id}`);
    for (const q of onSheet.filter((q) => q.hint)) assert.ok(page.includes(q.hint), `hint of ${q.id}`);
    for (const b of Object.values(lesson.teaching).flat()) for (const t of [b.text, b.term, b.meaning, ...(b.items ?? [])].filter(Boolean)) assert.ok(page.includes(t), `teaching block ${b.id}`);
    const figures = [...Object.values(lesson.teaching).flat(), ...onSheet].filter((x) => x.figure).map((x) => x.figure);
    assert.ok(figures.length >= 2);
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-figure')].map((f) => [f.dataset.kind, f.querySelector('figcaption').textContent, f.querySelectorAll('svg').length])"), figures.map((f) => [f.kind, f.description, 1]), 'every figure is drawn once with its description');
    assert.equal(await kids.eval("[...document.querySelectorAll('.worksheet-question')].every((q) => q.querySelector('.ws-check') && q.querySelector('.ws-controls input, .ws-controls textarea, .ws-controls button'))"), true, 'every question has its controls and its own button');
    assert.equal(await kids.eval("[...document.querySelectorAll('.ws-controls input, .ws-controls textarea')].every((el) => el.labels.length === 1)"), true, 'every box has a label');
  });

  await step('each answer is checked by the server: told right or not yet, which boxes to look at, and never the answer', async () => {
    await press('w-gp1');
    await told('w-gp1', /^Fill in every box first\.$/);
    await kids.type(`${Q('w-gp1')} input`, 'two');
    await press('w-gp1');
    await told('w-gp1', /^Use whole numbers only, like 40\.$/);
    await kids.type(`${Q('w-gp1')} input`, '27');
    await press('w-gp1');
    await told('w-gp1', /^Not yet\. Try again\.$/);
    await kids.type(`${Q('w-gp1')} input`, '26');
    assert.equal(await kids.text(`${Q('w-gp1')} .ws-feedback`), '', 'changing the answer takes the old verdict away');
    await press('w-gp1');
    await told('w-gp1', /^Correct\.$/);

    // Several boxes: two are wrong, and the page names those two by their labels.
    const boxes = await kids.eval(`[...document.querySelectorAll('${Q('w-gp2')} input')].map((i) => i.id)`);
    for (const [i, text] of ['50', '70', '8 + 8 = 16', 'fifty-three'].entries()) await kids.type(`#${boxes[i]}`, text);
    await press('w-gp2');
    await told('w-gp2', /^Not yet\. Look again at: TEST LABEL: the ten above; TEST LABEL: an addition for 8 and 7\.$/);
    await kids.type(`#${boxes[1]}`, '60');
    await kids.type(`#${boxes[2]}`, '7 + 8 = 15');
    await press('w-gp2');
    await told('w-gp2', /^Correct\.$/);

    // Choices stay pressed; one for choose-one, several for choose-many.
    await press('w-ip1');
    await told('w-ip1', /^Choose an answer first\.$/);
    await kids.click(`${Q('w-ip1')} .ws-choice[data-option="o1"]`);
    await kids.click(`${Q('w-ip1')} .ws-choice[data-option="o2"]`);
    assert.deepEqual(await kids.eval(`[...document.querySelectorAll('${Q('w-ip1')} .ws-choice')].map((b) => b.getAttribute('aria-pressed'))`), ['false', 'true', 'false'], 'only one stays pressed');
    await press('w-ip1');
    await told('w-ip1', /^Correct\.$/);
    await kids.click(`${Q('w-ip2')} .ws-choice[data-option="o1"]`);
    await press('w-ip2');
    await told('w-ip2', /^Not yet\. Check each choice again/);
    await kids.click(`${Q('w-ip2')} .ws-choice[data-option="o3"]`);
    await press('w-ip2');
    await told('w-ip2', /^Correct\.$/);

    // A number with an explanation, and written work kept for the parent.
    await kids.type(`${Q('w-ae1')} input`, '40');
    await press('w-ae1');
    await told('w-ae1', /^Now write a sentence that explains how you know\.$/);
    await kids.type(`${Q('w-ae1')} textarea`, 'TEST WORDS');
    await press('w-ae1');
    await told('w-ae1', /^The number is right\. Now write a sentence that explains how you know\.$/);
    await kids.type(`${Q('w-ae1')} textarea`, 'TEST WORDS: 43 is 3 jumps from 40.');
    await press('w-ae1');
    await told('w-ae1', /^The number is right\. Your explanation is saved for a grown-up to read\.$/);
    assert.equal(await kids.text(`${Q('w-ext1')} .ws-check`), 'Save my answer for my grown-up');
    await kids.type(`${Q('w-ext1')} textarea`, 'TEST WORDS: I find the two tens.');
    await press('w-ext1');
    await told('w-ext1', /^Saved for your grown-up to read\.$/);
    await saved();

    // Nothing of the key, and no question that only a check uses, in the page or in anything sent to it.
    await sleep(150);
    const everything = `${await kids.eval("document.querySelector('#worksheet').textContent")}\n${(await kids.eval('window.__sent')).join('\n')}`;
    assert.ok(everything.includes(lesson.questions[0].prompt) && everything.includes('"result":"right"'), 'what was looked at holds the worksheet and the replies to the tries');
    const keyTexts = [...new Set(Object.values(key.entries).flatMap(textsOf).filter((t) => t.length >= 12))];
    assert.ok(keyTexts.length >= 4);
    for (const t of keyTexts) assert.ok(!everything.includes(t), `text of the key reached the child's browser: ${t}`);
    for (const q of lesson.questions.filter((q) => !shown.includes(q.id))) assert.ok(!everything.includes(q.prompt), `a question not on the worksheet reached the child's browser: ${q.id}`);
    await kids.shot('96-child-worksheet');
  });

  await step('work is saved as the child goes and is there again after closing the page, with what was checked', async () => {
    await kids.type(`${Q('w-ip4')} input`, '3');
    await kids.waitForText('#worksheet-save', /^Saving…$/);
    await saved();
    await kids.reload();
    await kids.waitFor('#student-hello');
    await openSheet();
    assert.equal(await kids.eval(`document.querySelector('${Q('w-ip4')} input').value`), '3', 'what was typed and not checked');
    assert.equal(await kids.text(`${Q('w-ip4')} .ws-feedback`), '');
    assert.equal(await kids.eval(`document.querySelector('${Q('w-gp1')} input').value`), '26');
    assert.equal(await kids.text(`${Q('w-gp1')} .ws-feedback`), 'Correct.', 'what was checked is shown as checked');
    assert.deepEqual(await kids.eval(`[...document.querySelectorAll('${Q('w-ip2')} .ws-choice')].map((b) => b.getAttribute('aria-pressed'))`), ['true', 'false', 'true', 'false']);
    assert.equal(await kids.eval(`document.querySelector('${Q('w-ext1')} textarea').value`), 'TEST WORDS: I find the two tens.');
    assert.equal(await kids.text(`${Q('w-ext1')} .ws-feedback`), 'Saved for your grown-up to read.');
  });

  await step('when the server cannot be reached the page says the work is not saved, checks nothing, and saves it when the server is back', async () => {
    await reachable(false);
    await kids.type(`${Q('w-ip4')} input`, '37');
    await kids.waitForText('#worksheet-save', /^Not saved yet: the server cannot be reached\. Your work is still on this screen\.$/);
    assert.equal(await kids.eval("document.querySelector('#worksheet-save-retry').hidden"), false);
    await press('w-ip4');
    await told('w-ip4', /^This answer could not be sent, so it has not been checked\./);
    await kids.click('#worksheet-back');
    await kids.waitForText('#worksheet-leave-note', /^Your latest answers are not saved yet: the server cannot be reached\./);
    assert.equal(await kids.eval(`document.querySelector('${Q('w-ip4')} input').value`), '37', 'the work is still on the screen');
    await reachable(true);
    await kids.click('#worksheet-save-retry');
    await saved();
    await press('w-ip4');
    await told('w-ip4', /^Correct\.$/);
  });

  await step('"Clear my answers" takes two presses and empties the boxes for good; what was checked stays on record', async () => {
    await kids.click('#worksheet-clear');
    assert.equal(await kids.text('#worksheet-clear'), 'Press again to clear every answer');
    assert.equal(await kids.eval(`document.querySelector('${Q('w-gp1')} input').value`), '26', 'one press clears nothing');
    await kids.click('#worksheet-clear');
    await kids.waitForText('#worksheet-clear', /^Clear my answers$/);
    assert.equal(await kids.eval("[...document.querySelectorAll('.ws-controls input, .ws-controls textarea')].every((el) => el.value === '') && document.querySelectorAll('.ws-choice[aria-pressed=\"true\"]').length === 0"), true);
    assert.equal(await kids.eval("[...document.querySelectorAll('.ws-feedback')].every((p) => p.textContent === '')"), true);
    await kids.type(`${Q('w-ip3')} input`, 'three hundred forty-five');
    await saved();
    await kids.reload();
    await kids.waitFor('#student-hello');
    await openSheet();
    assert.equal(await kids.eval(`document.querySelector('${Q('w-ip3')} input').value`), 'three hundred forty-five', 'typing after the clearing is kept');
    assert.equal(await kids.eval(`document.querySelector('${Q('w-gp1')} input').value`), '', 'a cleared answer does not come back');
    assert.equal(await kids.text(`${Q('w-gp1')} .ws-feedback`), '');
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

  await step('the parent reads that child\'s work: every try in order beside the key, and the written work', async () => {
    await parentBack();
    await home.click(`.child-lesson-work[data-child="${ada}"]`);
    await home.waitFor('#child-work');
    assert.equal(await home.text('#work-title'), `Adabelle: ${lesson.title}`);
    assert.match(await home.text('#work-summary'), /^Tried 7 of 9 questions\. Right at the first try: 3 of the 6 that are marked\./);
    const W = (id) => `.work-question[data-question="${id}"]`;
    assert.deepEqual(await home.eval(`[...document.querySelectorAll('${W('w-gp1')} .work-tries li')].map((li) => li.dataset.result)`), ['wrong', 'right']);
    assert.match(await home.text(`${W('w-gp1')}`), /The answer: 26/);
    assert.match(await home.text(`${W('w-gp2')} .work-tries li`), /TEST LABEL: the ten above: 70 TEST UNIT.*not right \(not right: TEST LABEL: the ten above; TEST LABEL: an addition for 8 and 7\)/);
    assert.match(await home.text(`${W('w-ip2')} .work-tries li`), /^12 — not right/);
    assert.match(await home.text(`${W('w-ext1')}`), /Look for:.*TEST GUIDE: names the two tens\..*kept for you to read.*TEST WORDS: I find the two tens\./s);
    assert.equal(await home.eval(`document.querySelector('${W('w-ae1')}').dataset.tries`), '2');
    assert.match(await home.text(`${W('w-ip5')}`), /No try yet\./);
    assert.equal(await home.eval('document.documentElement.scrollWidth <= window.innerWidth'), true);
    await home.shot('98-parent-child-work');
    await home.click('#work-back');
    await home.waitFor('#give-lesson');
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
