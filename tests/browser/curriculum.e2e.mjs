#!/usr/bin/env node
// Browser check for lesson format part L4b (docs/LESSON_FORMAT_L4.md section 5, checks C7 to C10),
// in real Chrome: the parent's first screen lists the released lessons in the curriculum's order,
// says which places are not released, and under each lesson says where each child stands; Read,
// Print and See their work lead where they say. Every lesson is invented and labelled TEST.
//
//   node tests/browser/curriculum.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, versioned } from '../helpers/lesson-library.mjs';

const idOf = (name) => `grade-2/math/test-${name}`;
/** A TEST lesson named `name` at a place of its own in the curriculum. */
const placed = (name, map, position, more = () => {}) => (f) => {
  versioned(1, `TEST LESSON ${name}`)(f);
  f.lesson.lessonId = idOf(name);
  f.key.lessonId = idOf(name);
  Object.assign(f.lesson, { map, position });
  more(f);
};
const row = (name) => `#lesson-library-list li[data-lesson="${idOf(name)}"]`;
/** A long title, to see that a row still fits a phone. */
const LONG = 'TEST LESSON late, with a title long enough to need several lines on a small telephone held upright in one hand';
/** Hold back this page's requests for the curriculum until window.__letGo() is called. */
const HOLD = `(() => { const real = window.fetch; window.__held = 0; const waiting = [];
  window.fetch = async (...args) => { if (String(args[0]).endsWith('/api/parent/curriculum')) { window.__held += 1; await new Promise((go) => waiting.push(go)); } return real(...args); };
  window.__letGo = () => { waiting.splice(0).forEach((go) => go()); return true; }; return true; })()`;

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  // Put in the folder out of order: the view's order must be the curriculum's, not the order of arrival.
  // "third" builds on the standard "first" teaches; "late" builds on one no released lesson teaches;
  // "first" builds on the standard "third" teaches, so that the last step can withdraw what it builds on.
  const lessons = lessonRoot(
    placed('late', 2, 1, (f) => { f.lesson.prerequisites = ['math/MA.2.NSO.1.3']; f.lesson.title = LONG; }),
    placed('third', 1, 3, (f) => { f.lesson.prerequisites = ['math/MA.2.NSO.1.1']; }),
    placed('first', 1, 1, (f) => { f.lesson.prerequisites = ['math/MA.2.NSO.1.4']; f.lesson.standard = 'math/MA.2.NSO.1.1'; }),
  );
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  let home;   // the family's tab; opened when they sign up (see there)
  let kids;

  const operatorDoes = async (name, button, after) => {
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await operator.eval('location.reload(); true');
    await sleep(150);
    await operator.waitFor(`#lessons-list li[data-lesson="${idOf(name)}"] .lesson-open`);
    await operator.click(`#lessons-list li[data-lesson="${idOf(name)}"] .lesson-open`);
    await operator.waitFor(button);
    if (button === '#withdraw-lesson') await operator.type('#withdraw-lesson-reason', 'TEST REASON: a mistake in a question');
    await operator.click(button);
    await operator.waitFor(`#lessons-list li[data-lesson="${idOf(name)}"][data-state="${after}"]`);
  };
  /** The parent's first screen, drawn afresh; signs the parent in again if a child's sign-in ended it. */
  const parentHome = async () => {
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.eval('location.reload(); true');
    await sleep(200);
    await home.waitFor('#parent-signin, #dashboard-title');
    if (await home.eval("Boolean(document.querySelector('#parent-signin'))")) { await home.click('#parent-signin'); await home.waitFor('#dashboard-title'); }
    await home.waitFor('#lesson-library-card');
  };
  const childLine = (name) => home.eval(`[...document.querySelectorAll('${row(name)} .curriculum-child')].map((el) => [el.dataset.state, el.querySelector('span')?.textContent ?? el.textContent])`);

  await step('C7 the released lessons stand under their subject and map in order, each with its place; a place not released is said in one line', async () => {
    await operatorOpensSignup(operator, server);
    // Opened only now, after the operator's own passkey steps. Opened before them, Chrome at times refused
    // this tab's passkey for lack of focus (the same was found in library.e2e.mjs).
    home = await openPage('family', homeContext);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await parentHome();
    assert.match(await home.text('#no-lesson-library'), /None yet/);
    assert.equal(await home.text('#lesson-library-card h2'), 'Curriculum');
    for (const name of ['late', 'third', 'first']) await operatorDoes(name, '#release-lesson', 'released');
    await parentHome();
    assert.equal(await home.eval("document.querySelector('#no-lesson-library')"), null);
    assert.deepEqual(await home.eval("[...document.querySelectorAll('.curriculum-group')].map((g) => [g.querySelector('h3').textContent, [...g.querySelectorAll('li')].map((li) => li.dataset.lesson + '@' + li.dataset.position)])"),
      [['Grade 2 Math, map 1', [`${idOf('first')}@1`, `${idOf('third')}@3`]], ['Grade 2 Math, map 2', [`${idOf('late')}@1`]]]);
    // What stands in map 1, top to bottom: the first lesson, the one line for the missing place, the third lesson.
    assert.deepEqual(await home.eval("[...document.querySelectorAll('.curriculum-group[data-map=\"1\"] li, .curriculum-group[data-map=\"1\"] .curriculum-gap')].map((el) => el.matches('li') ? el.dataset.position : el.textContent)"),
      ['1', 'Lesson 2 is not available.', '3']);
    assert.equal(await home.eval("document.querySelectorAll('.curriculum-gap').length"), 1, 'nothing is said before a first place or after a last one');
    assert.match(await home.text(`${row('third')} strong`), /^Lesson 3: TEST LESSON third$/);
    assert.match(await home.text(row('third')), /math\/MA\.2\.NSO\.1\.4, 9 questions, version 1/);
    assert.equal(await home.text(`${row('third')} .curriculum-builds-on`), 'Builds on: TEST LESSON first (Math, map 1, lesson 1).');
    assert.equal(await home.text(`${row('late')} .curriculum-builds-on`), 'Builds on: math/MA.2.NSO.1.3 (no lesson available).');
    assert.equal(await home.text(`${row('first')} .curriculum-builds-on`), 'Builds on: TEST LESSON third (Math, map 1, lesson 3).');
    assert.deepEqual(await childLine('third'), [['none', 'Adabelle: not given.']]);
    assert.equal(await home.eval("document.querySelectorAll('#lesson-library-list ul p, #lesson-library-list ul div:not(li div)').length"), 0, 'a list holds only its lessons');
    await home.shot('curriculum');
    assert.deepEqual(home.problems, []);
  });

  await step('C8 Print from a row opens that lesson\'s print pages, for a lesson given to nobody', async () => {
    await home.click(`${row('late')} .curriculum-print`);
    await home.waitFor('#print-frame[data-shown="print/student.html"]');
    assert.equal(await home.text('#print-title'), LONG);
    assert.equal(await home.eval("document.querySelectorAll('.print-choice').length"), 3, 'the student sheets and the guide');
    assert.equal(await home.eval("document.querySelector('#print-button').disabled"), false);
    await home.click('#print-back');
    await home.waitFor('#lesson-library-card');
    assert.equal(await home.eval("document.querySelector('#print-view')"), null);
  });

  await step('C9 Read from a row opens the lesson, where it is given to a child; Back returns to the curriculum, which now says the child has it', async () => {
    await home.click(`${row('third')} .lesson-preview`);
    await home.waitFor('#give-lesson');
    assert.equal(await home.text('#lesson-title'), 'TEST LESSON third');
    await home.click('.give-to');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    await home.click('#lesson-back');
    await home.waitFor('#lesson-library-card');
    assert.deepEqual(await childLine('third'), [['approved', 'Adabelle has it: not started.']]);
    assert.deepEqual(await childLine('first'), [['none', 'Adabelle: not given.']], 'one lesson says nothing about another');
  });

  await step('C10 after the child answers, the row says how many questions were tried and when; See their work opens that child\'s work', async () => {
    kids = await openPage('children', homeContext);
    await kids.goto(`${server.siteOrigin}/`);
    await kids.waitFor('.child-choice, .pictures');
    if (await kids.eval("Boolean(document.querySelector('.child-choice'))")) await kids.click('.child-choice');
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    await kids.click('.worksheet-card .worksheet-open');
    await kids.waitFor('#worksheet');
    const Q = '.worksheet-question[data-question="w-gp1"]';
    // Two tries on one question: one question tried.
    await kids.type(`${Q} input`, '27');
    await kids.click(`${Q} .ws-check`);
    await kids.waitForText(`${Q} .ws-feedback`, /^Not yet\. Try again\.$/);
    await kids.type(`${Q} input`, '26');
    await kids.click(`${Q} .ws-check`);
    await kids.waitForText(`${Q} .ws-feedback`, /^Correct\.$/);

    await parentHome();
    const [[state, words]] = await childLine('third');
    assert.equal(state, 'approved');
    assert.match(words, /^Adabelle has it: 1 of 9 questions tried, last worked .*\d.*\.$/);
    await home.click(`${row('third')} .curriculum-work`);
    await home.waitFor('#child-work');
    assert.equal(await home.text('#work-title'), 'Adabelle: TEST LESSON third');
    await home.click('#work-back');
    await home.waitFor('#lesson-library-card');
    assert.deepEqual(home.problems, []);
  });

  await step('C15 at 320 and 390 pixels wide nothing is cut off, a long title wraps, and every button says which lesson or child it is for', async () => {
    const labels = await home.eval("[...document.querySelectorAll('#lesson-library-card button')].map((b) => b.getAttribute('aria-label'))");
    assert.deepEqual(labels, [
      'Read TEST LESSON first, version 1', 'Print TEST LESSON first, version 1',
      'Read TEST LESSON third, version 1', 'Print TEST LESSON third, version 1', "See Adabelle's work on TEST LESSON third, version 1",
      `Read ${LONG}, version 1`, `Print ${LONG}, version 1`,
    ], 'in the order a keyboard reaches them, each with a name of its own');
    assert.equal(await home.eval("document.querySelectorAll('#lesson-library-card [tabindex]').length"), 0, 'the keyboard order is the order on the page');
    for (const width of [320, 390]) {
      await home.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: true });
      await sleep(150);
      assert.equal(await home.eval('document.documentElement.scrollWidth <= window.innerWidth'), true, `nothing is wider than ${width}px`);
      assert.equal(await home.eval("[...document.querySelectorAll('#lesson-library-card button, #lesson-library-card li strong, .curriculum-child, .curriculum-gap')].every((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1 && r.width > 0; })"), true, `every title, line and button is inside ${width}px`);
      assert.equal(await home.eval("[...document.querySelectorAll('#lesson-library-card button')].every((b) => b.getBoundingClientRect().height >= 40)"), true, 'buttons stay big enough to press');
      await home.shot(`curriculum-${width}`);
    }
    await home.send('Emulation.clearDeviceMetricsOverride');
    // The keyboard: Tab from the first Read button reaches Print next, with a focus ring that can be seen.
    await home.eval(`document.querySelector('${row('first')} .lesson-preview').focus(); true`);
    await home.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await home.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.equal(await home.eval("document.activeElement.getAttribute('aria-label')"), 'Print TEST LESSON first, version 1');
    assert.notEqual(await home.eval("getComputedStyle(document.activeElement).outlineStyle"), 'none', 'the button with the keyboard shows it');
  });

  await step('C13, C16 the page says how many lessons could not be read, and says "None yet." only when the reply holds no lesson', async () => {
    // The server's reply is changed on its way to the page; the server's own part is checked in tests/unit/curriculum.test.mjs.
    await home.eval(`(() => { const real = window.fetch; window.__change = (data) => data;
      window.fetch = async (...args) => { const res = await real(...args); if (!String(args[0]).endsWith('/api/parent/curriculum')) return res;
        return new Response(JSON.stringify(window.__change(await res.json())), { status: res.status, headers: res.headers }); };
      window.__restore = () => { window.fetch = real; return true; }; return true; })()`);
    const again = async (change) => {
      await home.eval(`window.__change = ${change}; true`);
      await home.click(`${row('first')} .lesson-preview`);
      await home.waitFor('#give-lesson');
      await home.click('#lesson-back');
      await home.waitFor('#lesson-library-card');
    };
    await again('(data) => ({ ...data, unavailable: 2 })');
    assert.equal(await home.text('#curriculum-unavailable'), '2 lessons are not shown because their files could not be read. Tell GEK.');
    assert.equal(await home.eval("document.querySelectorAll('#lesson-library-list li').length"), 3, 'the lessons that can be read are still there');
    await again('(data) => ({ ...data, unavailable: 1 })');
    assert.equal(await home.text('#curriculum-unavailable'), '1 lesson is not shown because its files could not be read. Tell GEK.');
    assert.equal(await home.eval("document.querySelector('#no-lesson-library')"), null);
    await again('(data) => ({ ...data, lessons: [], unavailable: 0 })');
    assert.deepEqual(await home.eval("[document.querySelector('#no-lesson-library')?.textContent, document.querySelectorAll('#lesson-library-list li').length, document.querySelector('#curriculum-unavailable')]"), ['None yet.', 0, null]);
    await home.eval('window.__restore()');
    await home.eval('location.reload(); true');
    await home.waitFor(row('first'));
  });

  await step('C14 a lesson withdrawn after the list was drawn: Read and Print say it cannot be opened, and the list stays usable', async () => {
    await operatorDoes('late', '#withdraw-lesson', 'withdrawn');
    for (const button of ['.lesson-preview', '.curriculum-print']) {
      await home.click(`${row('late')} ${button}`);
      await home.waitForText('#lesson-library-error', /^That lesson cannot be opened now; GEK may have withdrawn it\. Reload this page to see the curriculum as it is now\.$/);
      assert.equal(await home.eval("Boolean(document.querySelector('#lesson-library-card')) && !document.querySelector('#print-view, #give-lesson')"), true, 'still on the curriculum');
    }
    // Another lesson on the same stale list still opens, and the message goes.
    await home.click(`${row('first')} .lesson-preview`);
    await home.waitFor('#give-lesson');
    await home.click('#lesson-back');
    await home.waitFor('#lesson-library-card');
    assert.equal(await home.eval(`document.querySelector('${row('late')}')`), null, 'drawn afresh, the withdrawn lesson is gone');
  });

  await step('C16 when the curriculum cannot be fetched the card says so and offers to try again; the rest of the screen is there', async () => {
    await home.send('Network.setBlockedURLs', { urls: ['*/api/parent/curriculum'] });
    await home.eval('location.reload(); true');
    await home.waitFor('#lesson-library-card[data-loaded="false"]');
    assert.match(await home.text('#lesson-library-error'), /^The curriculum could not be loaded\. Cannot reach the server\./);
    assert.equal(await home.eval("document.querySelector('#no-lesson-library')"), null, 'a failure is not shown as an empty curriculum');
    assert.equal(await home.eval("Boolean(document.querySelector('#dashboard-title')) && Boolean(document.querySelector('#parent-logout'))"), true);
    await home.send('Network.setBlockedURLs', { urls: [] });
    await home.click('#curriculum-again');
    await home.waitFor('#lesson-library-card[data-loaded="true"]');
    await home.waitFor(row('first'));
    home.problems.length = 0; // the blocked request is the one problem this step makes on purpose
  });

  await step('C17 a curriculum reply that arrives after the parent signed out in another tab is not shown', async () => {
    await home.click(`${row('first')} .lesson-preview`);
    await home.waitFor('#give-lesson');
    await home.eval(HOLD);
    await home.eval("document.querySelector('#lesson-back').click(); true");
    for (let i = 0; i < 40 && (await home.eval('window.__held')) < 1; i += 1) await sleep(100);
    assert.equal(await home.eval('window.__held'), 1, 'the way back asked for the curriculum, and the reply is held');
    const other = await openPage('family-other-tab', homeContext);
    await other.goto(`${server.siteOrigin}/#/parent`);
    await other.waitFor('#parent-logout');
    await other.click('#parent-logout');
    await other.waitFor('#parent-signin');
    // This tab is cleared and says why.
    await home.waitFor('#signin-changed-title');
    await home.eval('window.__letGo()');
    await sleep(600);
    assert.equal(await home.eval("document.querySelectorAll('#lesson-library-card, #lesson-library-list li, #give-lesson, #dashboard-title').length"), 0, 'nothing of the family is drawn by the late reply');
    assert.equal(await home.eval("Boolean(document.querySelector('#signin-changed-title'))"), true, 'the notice is still what is shown');
    home.problems.length = 0; // the request refused after signing out is the one problem this step makes on purpose
  });

  await step('C7, C10 a withdrawn lesson a child was given stays, marked, with the work and no Read or Print; one given to nobody goes', async () => {
    await operatorDoes('third', '#withdraw-lesson', 'withdrawn');
    await parentHome();
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#lesson-library-list li')].map((li) => [li.dataset.lesson, li.dataset.withdrawn])"), [[idOf('first'), 'false'], [idOf('third'), 'true']]);
    assert.equal(await home.text(`${row('third')} .curriculum-withdrawn`), 'Withdrawn by GEK');
    assert.equal(await home.text(`${row('first')} .curriculum-builds-on`), 'Builds on: math/MA.2.NSO.1.4 (no lesson available).', 'a withdrawn lesson is not offered as the one to do first');
    assert.equal(await home.eval(`document.querySelectorAll('${row('third')} .lesson-preview, ${row('third')} .curriculum-print').length`), 0);
    const [[state, words]] = await childLine('third');
    assert.equal(state, 'withdrawn');
    assert.match(words, /^Adabelle had it; GEK withdrew this lesson: 1 of 9 questions tried, last worked /);
    await home.click(`${row('third')} .curriculum-work`);
    await home.waitFor('#child-work');
    assert.match(await home.text('#work-state'), /withdrawn; the work that was done is kept/);
    await home.click('#work-back');
    await home.waitFor('#lesson-library-card');
    assert.deepEqual(home.problems, []);
  });

  console.log(`\nCurriculum browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nCurriculum browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
