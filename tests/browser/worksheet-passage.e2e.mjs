#!/usr/bin/env node
// Browser check for the worksheet's reading passage (spec slice S7, part 1), in real Chrome, at
// 320, 390 and 1040 px:
//   * a ten-line passage is drawn as one named region with ten paragraphs, one under the other,
//     and the old drawing (one paragraph) is told apart from it;
//   * only a question that names a passage on the page has "Look at the sample page";
//   * that button moves the focus and the view to the passage, and "Back to the question" returns
//     them to the button that was pressed, by mouse and by keyboard;
//   * neither button changes the page's address or sends anything, and what was typed stays;
//   * the worksheet's own delayed save still happens, and is told apart from the buttons;
//   * on the wide screen, a save that fails while the child is at the passage makes the save bar
//     taller: the passage's name stays clear of it, unless the child has scrolled, whose view is
//     then left alone (review finding S7-1);
//   * the passage offers nothing to listen to;
//   * the two buttons are not printed, and the ten lines are;
//   * the same holds on a worksheet that can only be read.
//
// The lesson is invented and labelled TEST. The local server cannot yet take in a lesson that holds
// a passage (that needs a full voice pack), so it is started with the plain TEST lesson, and the one
// reply that carries the worksheet has its teaching and questions replaced with what the server's
// own worksheetForChild makes of the same lesson with a passage and links added. Sign-in, drafts,
// saving and marking are the real server's. tests/api/worksheet-passage.test.mjs checks the link
// through the server's real route.
//
//   node tests/browser/worksheet-passage.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame } from '../helpers/lesson-library.mjs';
import { worksheetForChild } from '../../api/src/worksheet-view.js';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// Ten invented lines, shaped like a sample page: short ones and ones long enough to wrap on a phone.
const LINES = [
  'Title: TEST PAGE about the pond',
  'Heading: TEST HEADING one',
  'Text: TEST WORDS the frogs live in the reeds near the edge of the water.',
  'Heading: TEST HEADING two',
  'Text: TEST WORDS the frogs eat flies.',
  'Illustration: TEST WORDS a drawing of a frog sitting on a leaf.',
  'Caption: TEST WORDS a frog can close its eyes when it swims under the water.',
  'Map: TEST WORDS the pond is drawn in the middle. A star on the north bank marks the reeds.',
  'Graph: TEST GRAPH Frogs Seen Each Day. Monday, 2. Tuesday, 4. Wednesday, 1.',
  'Glossary: TEST WORD reeds: tall grass that grows in water.',
];
const LINKED = ['w-gp1', 'w-ae1'];
const NAME = 'The sample page';
const LOOK = 'Look at the sample page';
const BACK = 'Back to the question';
const SAVE_WAIT_MS = 700;   // site/js/worksheet-save.js waits this long after typing before it saves
const WIDTHS = [320, 390, 1040];

/** The TEST lesson's worksheet as the server's own view makes it, with a passage and links added. */
function sheetWithPassage(lesson) {
  const changed = structuredClone(lesson);
  changed.teaching.worked.push({ id: 't-page', kind: 'passage', text: LINES.join('\n') });
  for (const id of LINKED) changed.questions.find((q) => q.id === id).passageId = 't-page';
  // A link to a passage that is not on the page. The checker refuses such a lesson; the page must still not offer a button that leads nowhere.
  changed.questions.find((q) => q.id === 'w-ip3').passageId = 'no-such-block';
  const { teaching, worksheet } = worksheetForChild(changed);
  return { teaching, worksheet };
}

/** What is wrong with a passage region's lines, as read from the page by `readLines`. Empty when it is drawn as it should be. */
function lineProblems(read) {
  const out = [];
  if (read.texts.length !== LINES.length) out.push(`${read.texts.length} paragraph(s), expected ${LINES.length}`);
  read.texts.forEach((text, i) => { if (text !== LINES[i]) out.push(`paragraph ${i + 1} is not line ${i + 1}`); });
  read.boxes.forEach((box, i) => {
    if (box.height <= 0) out.push(`paragraph ${i + 1} takes no room`);
    if (i > 0 && box.top < read.boxes[i - 1].bottom - 0.5) out.push(`paragraph ${i + 1} does not start below paragraph ${i}`);
    if (box.left < -0.5 || box.right > read.viewport + 0.5) out.push(`paragraph ${i + 1} runs outside the window`);
  });
  if (read.pageWidth > read.viewport) out.push(`the page is ${read.pageWidth} px wide in a ${read.viewport} px window`);
  return out;
}

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot(noGame);
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const lesson = JSON.parse(readFileSync(path.join(lessons, 'a', 'v1', 'lesson.json'), 'utf8'));
  const sheet = sheetWithPassage(lesson);
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);
  let kids;

  // The reply that carries the worksheet is changed on its way to the page; every other request passes untouched.
  // `failSaves`: the worksheet's own save is answered 503 without reaching the server, as a server in trouble would.
  const swap = { count: 0, readOnly: false, failSaves: false, failed: 0, problems: [] };
  const DRAFTS_URL = /\/api\/student\/worksheets\/[^/]+\/1\/drafts$/;
  const SHEET_URL = /\/api\/student\/worksheets\/[^/]+\/1$/;
  // Every request the child's page makes, as Chrome reports it. Nothing in the page is changed to count them.
  const requests = [];
  const since = (mark) => requests.slice(mark).filter((r) => r.method !== 'OPTIONS');

  const Q = (id) => `.worksheet-question[data-question="${id}"]`;
  const REGION = '.worksheet-passage[data-passage="t-page"]';
  const saved = () => kids.waitForText('#worksheet-save', /^Your work is saved\.$/);
  const openSheet = async () => { await kids.click('.worksheet-open'); await kids.waitFor('#worksheet'); };
  const width = async (px) => { await kids.send('Emulation.setDeviceMetricsOverride', { width: px, height: 800, deviceScaleFactor: 1, mobile: false }); await sleep(150); };
  const key = async (name, code, text) => {
    const common = { key: name, code: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
    await kids.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...common, ...(text ? { text } : {}) });
    await kids.send('Input.dispatchKeyEvent', { type: 'keyUp', ...common });
    await sleep(60);
  };
  const readLines = (selector) => kids.eval(`(() => {
    const region = document.querySelector(${JSON.stringify(selector)});
    const ps = [...region.querySelectorAll('p')];
    return { texts: ps.map((p) => p.textContent), window: innerWidth, viewport: document.documentElement.clientWidth, pageWidth: document.documentElement.scrollWidth,
      boxes: ps.map((p) => { const b = p.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, height: b.height }; }) };
  })()`);
  /** Where the page is: its address, its history, and how often the address's fragment changed. */
  const address = () => kids.eval('({ href: location.href, hash: location.hash, entries: history.length, hashChanges: window.__hashChanges })');
  /** What the focus is on and where things are in the window. */
  const view = (id) => kids.eval(`(() => {
    const region = document.querySelector(${JSON.stringify(REGION)});
    const look = document.querySelector(${JSON.stringify(`${Q(id)} .ws-passage-look`)});
    const back = region.querySelector('.ws-passage-back');
    const bar = document.querySelector('#worksheet-bar');
    const sticky = Boolean(bar) && getComputedStyle(bar).position === 'sticky';
    const box = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; };
    const on = document.activeElement;
    return { focus: on === region ? 'region' : on === look ? 'look' : on === back ? 'back' : on?.tagName ?? null,
      region: box(region), look: box(look), tall: innerHeight, sticky, barBottom: sticky ? box(bar).bottom : 0,
      backHidden: back.hidden, backShown: back.getClientRects().length > 0 };
  })()`);
  const answers = () => kids.eval(`[...document.querySelectorAll('#worksheet input, #worksheet textarea')].map((el) => el.value).concat([...document.querySelectorAll('#worksheet .ws-choice[aria-pressed="true"]')].map((b) => b.dataset.option))`);

  /** Go from one question to the passage and back, and hold everything that must not move. */
  async function thereAndBack(id, { keyboard = false } = {}) {
    await saved();
    const lookAt = `${Q(id)} .ws-passage-look`;
    const before = { address: await address(), answers: await answers(), mark: requests.length };
    assert.equal((await view(id)).backHidden, true, `${id}: no way back is offered before anything is pressed`);

    if (keyboard) { await kids.eval(`document.querySelector(${JSON.stringify(lookAt)}).focus()`); await key('Enter', 13, '\r'); } else await kids.click(lookAt);
    const there = await view(id);
    assert.equal(there.focus, 'region', `${id}: the focus is on the passage`);
    assert.ok(there.region.top >= there.barBottom - 0.5, `${id}: the top of the passage is not under the save bar (${there.region.top} against ${there.barBottom})`);
    assert.ok(there.region.top < there.tall / 2, `${id}: the top of the passage is in the upper half of the window (${there.region.top} of ${there.tall})`);
    assert.deepEqual([there.backHidden, there.backShown], [false, true], `${id}: the way back is shown`);

    // The next stop of the Tab key is the way back, so a child using the keyboard is not left in the passage.
    await key('Tab', 9);
    assert.equal((await view(id)).focus, 'back', `${id}: Tab goes from the passage to "Back to the question"`);
    if (keyboard) await key('Enter', 13, '\r'); else await kids.click(`${REGION} .ws-passage-back`);
    const home2 = await view(id);
    assert.equal(home2.focus, 'look', `${id}: the focus is back on the button that was pressed`);
    assert.ok(home2.look.top >= home2.barBottom - 0.5 && home2.look.bottom <= home2.tall + 0.5, `${id}: that button is in the window`);
    assert.deepEqual([home2.backHidden, home2.backShown], [true, false], `${id}: the way back is put away again`);

    // Long enough for a save to have been sent, had either button asked for one.
    await sleep(SAVE_WAIT_MS + 400);
    assert.deepEqual(since(before.mark), [], `${id}: neither button sent anything`);
    assert.deepEqual(await address(), before.address, `${id}: the page's address and history are as they were`);
    assert.deepEqual(await answers(), before.answers, `${id}: what was typed is still there`);
    assert.equal(await kids.text('#worksheet-save'), 'Your work is saved.');
  }

  await step('a TEST lesson is released and given to a child, who signs in', async () => {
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

    kids = await openPage('children', homeContext);
    cdp.listeners.push((msg) => {
      if (msg.sessionId !== kids.sessionId) return;
      if (msg.method === 'Network.requestWillBeSent') requests.push({ method: msg.params.request.method, url: msg.params.request.url });
      if (msg.method !== 'Fetch.requestPaused') return;
      const { requestId, request, responseStatusCode, responseHeaders } = msg.params;
      (async () => {
        if (responseStatusCode === undefined && swap.failSaves && request.method === 'POST' && DRAFTS_URL.test(request.url)) {
          swap.failed += 1;
          const headers = [['content-type', 'application/json'], ['access-control-allow-origin', server.siteOrigin], ['access-control-allow-credentials', 'true']].map(([name, value]) => ({ name, value }));
          await kids.send('Fetch.fulfillRequest', { requestId, responseCode: 503, responseHeaders: headers, body: Buffer.from(JSON.stringify({ error: 'unavailable' })).toString('base64') });
          return;
        }
        if (request.method !== 'GET' || responseStatusCode !== 200 || !SHEET_URL.test(request.url)) { await kids.send('Fetch.continueRequest', { requestId }); return; }
        const got = await kids.send('Fetch.getResponseBody', { requestId });
        const real = JSON.parse(Buffer.from(got.body, got.base64Encoded ? 'base64' : 'utf8').toString('utf8'));
        const body = { ...real, ...sheet, ...(swap.readOnly ? { canAnswer: false } : {}) };
        swap.count += 1;
        await kids.send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: responseHeaders.filter((h) => !/^content-(length|encoding)$/i.test(h.name)), body: Buffer.from(JSON.stringify(body)).toString('base64') });
      })().catch((err) => swap.problems.push(err.message));
    });
    await kids.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/student/worksheets/*', requestStage: 'Response' }, { urlPattern: '*/api/student/worksheets/*/drafts', requestStage: 'Request' }] });
    await kids.goto(`${server.siteOrigin}/`);
    // With one child in the family, the page may go straight to that child's pictures.
    await kids.waitFor('.child-choice, .pictures');
    if (await kids.eval("Boolean(document.querySelector('.child-choice'))")) await kids.click('.child-choice');
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    await kids.eval("window.__hashChanges = 0; window.addEventListener('hashchange', () => { window.__hashChanges += 1; }); true");
  });

  await step('the worksheet opens with the passage as one named region, and only the questions that name it can go to it', async () => {
    await openSheet();
    assert.equal(swap.count, 1, 'the worksheet on the page is the one with the passage');
    assert.equal(await kids.eval("document.querySelector('#worksheet-read-only')"), null);
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-question')].map((q) => q.dataset.question)"), Object.values(lesson.worksheet).flat(), 'every question, in order');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-passage')].map((r) => [r.dataset.passage, r.tagName, r.getAttribute('tabindex'), r.closest('.worksheet-section').dataset.section])"), [['t-page', 'SECTION', '-1', 'worked']]);
    const named = await kids.eval(`(() => { const region = document.querySelector(${JSON.stringify(REGION)}); const ids = region.getAttribute('aria-labelledby').split(' '); const name = document.getElementById(ids[0]);
      return { ids: ids.length, tag: name.tagName, text: name.textContent, inside: region.contains(name), same: document.querySelectorAll('#' + CSS.escape(ids[0])).length, label: region.getAttribute('aria-label'), role: region.getAttribute('role') }; })()`);
    assert.deepEqual(named, { ids: 1, tag: 'H3', text: NAME, inside: true, same: 1, label: null, role: null }, 'the region is named once, by its own heading');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-question')].filter((q) => q.querySelector('.ws-passage-look')).map((q) => q.dataset.question)"), LINKED, 'a question with no link, or with a link to a passage that is not here, has no button');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.ws-passage-look, .ws-passage-back')].map((b) => [b.tagName, b.type, b.textContent])"), [['BUTTON', 'button', BACK], ['BUTTON', 'button', LOOK], ['BUTTON', 'button', LOOK]], 'real buttons: the way back in the passage, then one at each linked question');
    assert.equal(await kids.eval("document.querySelectorAll('#worksheet a[href]').length"), 0, 'nothing on the worksheet is a link to an address');
  });

  await step('the passage offers nothing to listen to', async () => {
    assert.deepEqual(await kids.eval(`[...document.querySelector(${JSON.stringify(REGION)}).querySelectorAll('*')].map((el) => el.tagName)`), ['H3', ...LINES.map(() => 'P'), 'DIV', 'BUTTON'], 'a heading, ten paragraphs and the way back, and nothing else');
    assert.equal(await kids.eval("document.querySelectorAll('#worksheet audio, #worksheet video, #worksheet source, #worksheet [data-clip]').length"), 0);
    const words = await kids.eval(`document.querySelector(${JSON.stringify(REGION)}).textContent`);
    assert.equal(/listen|hear|aloud|play|read to me/i.test(words), false);
  });

  await step('the child types answers, and they are saved', async () => {
    await kids.type(`${Q('w-gp1')} input`, '26');
    await kids.type(`${Q('w-ae1')} input`, '40');
    await kids.type(`${Q('w-ae1')} textarea`, 'TEST TYPED ANSWER: 43 is three jumps from 40.');
    await kids.click(`${Q('w-ip1')} .ws-choice[data-option="o2"]`);
    await sleep(SAVE_WAIT_MS + 300);
    await saved();
    const held = await answers();
    assert.ok(held.includes('26') && held.includes('40') && held.includes('TEST TYPED ANSWER: 43 is three jumps from 40.') && held.includes('o2'), JSON.stringify(held));
  });

  for (const px of WIDTHS) {
    await step(`${px} px: ten lines are ten paragraphs, one under the other, inside the window; one paragraph is told apart`, async () => {
      await width(px);
      const read = await readLines(REGION);
      // The window is this wide; a scroll bar at its side may take some of that from the page.
      assert.equal(read.window, px);
      assert.ok(read.viewport <= px && read.viewport >= px - 20, `the page has ${read.viewport} px of a ${px} px window`);
      assert.deepEqual(lineProblems(read), []);
      // The drawing before this change: the whole text in one paragraph. It is put beside the real one, measured, and taken away.
      await kids.eval(`(() => { const old = document.createElement('section'); old.className = 'worksheet-passage'; old.dataset.passage = 'planted'; const p = document.createElement('p'); p.textContent = ${JSON.stringify(LINES.join('\n'))}; old.append(p); document.querySelector(${JSON.stringify(REGION)}).after(old); return true; })()`);
      const planted = lineProblems(await readLines('.worksheet-passage[data-passage="planted"]'));
      await kids.eval("document.querySelector('.worksheet-passage[data-passage=\"planted\"]').remove(); true");
      assert.ok(planted.includes('1 paragraph(s), expected 10') && planted.includes('paragraph 1 is not line 1'), `the one-paragraph drawing is refused: ${JSON.stringify(planted)}`);
      assert.deepEqual(lineProblems(await readLines(REGION)), [], 'the real passage is as it was');
    });

    await step(`${px} px: each linked question goes to the passage and comes back, by mouse and by keyboard, and nothing else moves`, async () => {
      const sticky = (await view('w-gp1')).sticky;
      assert.equal(sticky, px === 1040, 'the save bar stays at the top of the window only on the wide screen');
      await thereAndBack('w-gp1');
      await thereAndBack('w-ae1');
      await thereAndBack('w-gp1', { keyboard: true });
      await thereAndBack('w-ae1', { keyboard: true });
      // Two questions in a row: the way back is to the one pressed last.
      await kids.click(`${Q('w-gp1')} .ws-passage-look`);
      await kids.click(`${Q('w-ae1')} .ws-passage-look`);
      assert.equal((await view('w-ae1')).focus, 'region');
      await kids.shot(`passage-${px}-at-passage`);
      await kids.click(`${REGION} .ws-passage-back`);
      assert.equal((await view('w-ae1')).focus, 'look', 'back to the second question');
      assert.notEqual((await view('w-gp1')).focus, 'look');
      await kids.shot(`passage-${px}-back-at-question`);
    });
  }

  await step('the worksheet still saves typing by itself; that save is the only thing sent, and it is not the buttons\' doing', async () => {
    await saved();
    const mark = requests.length;
    const before = await address();
    await kids.type(`${Q('w-gp1')} input`, '27');
    await kids.click(`${Q('w-gp1')} .ws-passage-look`);
    assert.equal((await view('w-gp1')).focus, 'region');
    await kids.click(`${REGION} .ws-passage-back`);
    assert.equal((await view('w-gp1')).focus, 'look');
    assert.equal(await kids.eval(`document.querySelector(${JSON.stringify(`${Q('w-gp1')} input`)}).value`), '27', 'the unsaved typing is still in its box');
    await sleep(SAVE_WAIT_MS + 500);
    await saved();
    const sent = since(mark);
    assert.ok(sent.length >= 1, 'the typing was saved');
    for (const r of sent) assert.ok(r.method === 'POST' && /\/api\/student\/worksheets\/[^/]+\/1\/drafts$/.test(r.url), `only the worksheet's own save was sent: ${r.method} ${r.url}`);
    assert.deepEqual(await address(), before);
  });

  await step('1040 px: a save that fails or succeeds while the child is at the passage leaves its name clear of the save bar; a child who has scrolled is not moved (S7-1)', async () => {
    await width(1040);
    const box = 'w-ae1';
    const state = () => kids.eval("document.querySelector('#worksheet-save').dataset.state");
    /** Where the passage's name is against the save bar, and where the window is. */
    const clearance = () => kids.eval(`(() => { const name = document.querySelector(${JSON.stringify(`${REGION} h3`)}).getBoundingClientRect(); const bar = document.querySelector('#worksheet-bar').getBoundingClientRect();
      return { gap: name.top - bar.bottom, top: name.top, barTall: bar.height, y: scrollY, retry: !document.querySelector('#worksheet-save-retry').hidden }; })()`);
    /** Type, go to the passage before the save is sent, do `meanwhile`, and wait for the save to be answered. */
    const typeThenLook = async (text, fail, meanwhile = async () => {}) => {
      await saved();
      swap.failSaves = fail;
      const failedBefore = swap.failed;
      const mark = requests.length;
      await kids.type(`${Q(box)} textarea`, text);
      await kids.click(`${Q(box)} .ws-passage-look`);
      const arrived = await clearance();
      assert.equal((await view(box)).focus, 'region');
      assert.ok(arrived.gap >= 0, `on arrival the name is below the bar (${arrived.gap})`);
      await meanwhile();
      const moved = await clearance();
      await sleep(SAVE_WAIT_MS + 700);
      assert.equal(await state(), fail ? 'unsaved' : 'saved', 'the save was answered');
      await sleep(250);   // for the bar to be drawn at its new height, and the page to answer it
      const settled = await clearance();
      const drafts = since(mark).filter((r) => r.method === 'POST' && DRAFTS_URL.test(r.url));
      assert.equal(drafts.length, 1, 'one ordinary save was sent');
      assert.deepEqual(since(mark).filter((r) => !DRAFTS_URL.test(r.url)), [], 'and nothing else');
      assert.equal(swap.failed - failedBefore, fail ? 1 : 0);
      return { arrived, moved, settled };
    };
    /** Leave the passage, with the typing saved and the bar back to one line. */
    const settle = async (text) => {
      if (swap.failSaves) { swap.failSaves = false; await kids.click('#worksheet-save-retry'); }
      await saved();
      await kids.click(`${REGION} .ws-passage-back`);
      assert.equal((await view(box)).focus, 'look', 'the way back still returns to the question');
      assert.equal(await kids.eval(`document.querySelector(${JSON.stringify(`${Q(box)} textarea`)}).value`), text, 'the typing is still in its box');
    };

    // The save succeeds: the bar keeps its height and nothing moves.
    const fine = await typeThenLook('TEST TYPED ANSWER: saved while at the passage.', false);
    assert.equal(fine.settled.barTall, fine.arrived.barTall, 'a successful save leaves the bar as tall as it was');
    assert.deepEqual([fine.settled.gap, fine.settled.y], [fine.arrived.gap, fine.arrived.y], 'and the passage where it was');
    await settle('TEST TYPED ANSWER: saved while at the passage.');

    // The save fails: the bar grows by a line, and the name is moved down with it.
    const failed = await typeThenLook('TEST TYPED ANSWER: not saved while at the passage.', true);
    assert.ok(failed.settled.retry && failed.settled.barTall > failed.arrived.barTall + 10, `the failed save made the bar taller (${failed.arrived.barTall} to ${failed.settled.barTall})`);
    assert.ok(failed.settled.gap >= 0, `after the failed save the name is still below the bar (${failed.settled.gap})`);
    assert.ok(failed.settled.gap < 40, `and not far below it (${failed.settled.gap})`);
    assert.equal((await view(box)).focus, 'region', 'the focus has not moved');
    assert.match(await kids.text('#worksheet-save'), /^Not saved yet: /);
    await kids.shot('passage-1040-save-failed-at-passage');
    await settle('TEST TYPED ANSWER: not saved while at the passage.');

    // The child scrolls on through the passage before the save fails: the view is theirs and stays where they put it.
    const reading = await typeThenLook('TEST TYPED ANSWER: not saved while reading on.', true, () => kids.eval('window.scrollBy(0, 160); true'));
    assert.ok(Math.abs(reading.moved.top - (reading.arrived.top - 160)) <= 1, 'the child scrolled down by 160');
    assert.ok(reading.settled.barTall > reading.arrived.barTall + 10, 'the bar grew here too');
    assert.ok(Math.abs(reading.settled.top - reading.moved.top) <= 1, `the passage is where the child left it (${reading.moved.top} then ${reading.settled.top})`);
    await settle('TEST TYPED ANSWER: not saved while reading on.');

    // After going back, a later failed save moves nothing: the watch on the bar has ended.
    await saved();
    swap.failSaves = true;
    const boxTop = () => kids.eval(`document.querySelector(${JSON.stringify(`${Q(box)} textarea`)}).getBoundingClientRect().top`);
    await kids.type(`${Q(box)} textarea`, 'TEST TYPED ANSWER: not saved at the question.');
    const before = await boxTop();
    await sleep(SAVE_WAIT_MS + 900);
    assert.equal(await state(), 'unsaved');
    assert.ok(Math.abs(await boxTop() - before) <= 1, 'a failed save at the question does not move the question');
    swap.failSaves = false;
    await kids.click('#worksheet-save-retry');
    await saved();
  });

  await step('in print the two buttons are gone and the ten lines stay', async () => {
    await width(1040);
    await kids.click(`${Q('w-gp1')} .ws-passage-look`);   // so that "Back to the question" is showing when the page is printed
    const shown = () => kids.eval("[...document.querySelectorAll('.ws-passage-look, .ws-passage-back')].map((b) => b.getClientRects().length > 0)");
    assert.deepEqual(await shown(), [true, true, true], 'on the screen all three are showing');
    await kids.send('Emulation.setEmulatedMedia', { media: 'print' });
    assert.deepEqual(await shown(), [false, false, false], 'none of the three is printed');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.ws-passage-link, .ws-passage-return')].map((el) => getComputedStyle(el).display)"), ['none', 'none', 'none']);
    const printed = await readLines(REGION);
    assert.deepEqual(printed.texts, LINES);
    assert.ok(printed.boxes.every((b, i) => b.height > 0 && (i === 0 || b.top >= printed.boxes[i - 1].bottom - 0.5)), 'the ten lines are printed one under the other');
    assert.equal(await kids.eval(`document.querySelector(${JSON.stringify(REGION)} + ' h3').getClientRects().length > 0`), true, 'the name of the passage is printed');
    await kids.send('Emulation.setEmulatedMedia', { media: '' });
    assert.deepEqual(await shown(), [true, true, true]);
    await kids.click(`${REGION} .ws-passage-back`);
  });

  await step('on a worksheet that can only be read, the passage and its two buttons work the same', async () => {
    await saved();
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');
    swap.readOnly = true;
    await openSheet();
    assert.equal(swap.count, 2);
    await kids.waitFor('#worksheet-read-only');
    assert.equal(await kids.eval("document.querySelectorAll('#worksheet input, #worksheet textarea, .ws-check, #worksheet-bar').length"), 0);
    assert.deepEqual(lineProblems(await readLines(REGION)), []);
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.worksheet-question')].filter((q) => q.querySelector('.ws-passage-look')).map((q) => q.dataset.question)"), LINKED);
    const before = { address: await address(), mark: requests.length };
    for (const id of LINKED) {
      await kids.click(`${Q(id)} .ws-passage-look`);
      assert.equal((await view(id)).focus, 'region', id);
      await kids.click(`${REGION} .ws-passage-back`);
      assert.equal((await view(id)).focus, 'look', id);
    }
    await sleep(SAVE_WAIT_MS + 400);
    assert.deepEqual(since(before.mark), []);
    assert.deepEqual(await address(), before.address);
    await kids.click('#worksheet-back');
    await kids.waitFor('#student-hello');
  });

  await step('nothing went wrong on the page, and the address never changed', async () => {
    assert.deepEqual(swap.problems, []);
    assert.deepEqual(kids.problems, []);
    assert.equal(await kids.eval('window.__hashChanges'), 0);
  });

  console.log(`\nWorksheet passage browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nWorksheet passage browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
