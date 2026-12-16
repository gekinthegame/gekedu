#!/usr/bin/env node
// Browser check of the parent's learning record (docs/LEARNING_RECORD.md section 6, checks E5, E8,
// E12 and E14 to E16), in real Chrome: entries written, changed and removed; the choice for a print,
// its preview, Print, and what late answers may not do. Every word is invented and labelled TEST.
//
//   node tests/browser/record.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import path from 'node:path';
import { rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, versioned, LESSON } from '../helpers/lesson-library.mjs';
import { addTries, at } from '../helpers/record-world.mjs';

const MARKUP = 'TEST <img src=x onerror="window.__ran = 1"> & <b>words</b>';
const KEY = `${LESSON} 1`;
const shots = process.argv.indexOf('--shots');
/**
 * Watches this page's own requests for the record: window.hold(text) keeps the next one whose
 * address has that text until window.letGo(); window.lose(text) loses its answer. window.sent is what was sent.
 */
const WATCH = `(() => { const real = window.fetch; window.sent = []; let want = null; let go = null;
  window.hold = (text) => { want = { text, kind: 'hold' }; return true; }; window.lose = (text) => { want = { text, kind: 'lose' }; return true; };
  window.letGo = () => { go?.(); go = null; return true; }; window.isHeld = () => go !== null;
  window.fetch = async (url, init) => { if (init?.body) window.sent.push(String(init.body));
    const mine = want && String(url).includes(want.text) ? want : null; if (mine) want = null;
    const res = await real(url, init);
    if (mine?.kind === 'hold') await new Promise((free) => { go = free; });
    if (mine?.kind === 'lose') throw new TypeError('TEST: the answer is lost');
    return res; };
  return true; })()`;
/** The frame's window counts what would have been printed, and does not open the print dialog. */
const COUNT_PRINTS = "(() => { window.__prints = 0; document.querySelector('#packet-frame').contentWindow.print = () => { window.__prints += 1; }; return true; })()";

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const lessons = lessonRoot(versioned(1));
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);
  const sqlite = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
  sqlite.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON');
  cleanup.push(() => sqlite.close());
  const ask = async (method, url, body) => { const res = await home.fetchStatus(server.apiOrigin, method, url, body); assert.equal(res.status, 200, res.body); return JSON.parse(res.body); };
  const world = { db: { sqlite }, identity: {} };
  let ada;
  let ben;
  let own;   // the address of Adabelle's record

  const open = async (child) => {
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.reload();
    await home.eval(`${WATCH}`);
    await home.click(`.open-record[data-child="${child}"]`);
    await home.waitFor('#record-title');
  };
  const days = async (from, to) => {
    await home.type('#record-from', from);
    await home.type('#record-to', to);
    await home.click('#record-show');
    await home.waitFor('#record-log');
  };
  const pick = (selector, on = true) => home.eval(`(() => { const box = document.querySelector(${JSON.stringify(selector)}); if (box.checked !== ${on}) box.click(); return true; })()`);
  const choose = (selector, value) => home.eval(`(() => { document.querySelector('${selector}').value = '${value}'; return true; })()`);
  const lines = () => home.eval("[...document.querySelectorAll('.record-line')].map((li) => li.innerText.replace(/\\s+/g, ' '))");
  const frame = (body) => home.eval(`(() => { const doc = document.querySelector('#packet-frame').contentDocument; ${body} })()`);
  const preview = async () => { await home.click('#packet-preview'); await home.waitFor('#packet-frame[data-shown]'); return frame('return doc.body.innerText;'); };
  const held = async () => { for (let i = 0; i < 100 && !await home.eval('window.isHeld()'); i += 1) await sleep(30); assert.equal(await home.eval('window.isHeld()'), true, 'the answer is held'); };
  const nothingShown = async () => assert.deepEqual(await home.eval("[document.querySelector('#packet-frame') === null, document.querySelector('#packet-print')?.disabled ?? true]"), [true, true]);

  await step('E5, E8, E15 an entry is written, changed and shown with its days; what was typed is text', async () => {
    await operatorOpensSignup(operator, server);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await ask('POST', '/api/parent/children', { displayName: 'Benedikt' });
    const me = await ask('GET', '/api/parent/me');
    [ada, ben] = me.children.map((k) => k.id);
    world.familyId = me.family;
    own = `/api/parent/children/${ada}/record`;
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await operator.reload();
    await operator.click('#lessons-list .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
    const { lessons: library } = await ask('GET', '/api/parent/lesson-library');
    world.identity[1] = library[0].sha256;
    await ask('POST', '/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256: library[0].sha256, childIds: [ada, ben] });
    await open(ada);
    await home.waitFor('#record-empty');
    await home.click('#add-entry');
    await home.click('#entry-save');
    await home.waitForText('#entry-error', /Choose what kind/);
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#entry-kind option')].map((o) => o.textContent)"), ['Choose…', 'Reading', 'Writing', 'Worksheet on paper', 'Hands-on work', 'Lab', 'Making art', 'PE', 'Outing', 'Something else']);
    await choose('#entry-kind', 'outing');
    await home.type('#entry-title', MARKUP);
    await home.type('#entry-readings', 'TEST Book One\nTEST Book Two\ntest book one');
    await home.type('#entry-minutes', '45');
    await home.type('#entry-note', MARKUP);
    await home.click('#entry-save');
    await home.waitFor('.record-line');
    const [line] = await lines();
    assert.match(line, /TEST <img src=x onerror="window.__ran = 1"> & <b>words<\/b>.*Outing\. 45 minutes\. Readings: TEST Book One; TEST Book Two\. Note: TEST <img.*Written on .*Written by the parent/);
    await home.click('.entry-change');
    await home.type('#entry-title', 'TEST walk');
    await home.type('#entry-day', '2026-11-02');
    await home.click('#entry-save');
    await home.waitFor('#entry-form', { gone: true });
    await days('2026-11-01', '2026-11-30');
    await home.waitFor('.record-line');
    assert.match((await lines())[0], /Nov 2, 2026: TEST walk.*Written on .*, last changed on /);
    await home.shot('record-1-page');
  });

  await step('E6, E7 the answer to Save is lost: pressed again it is one entry; a change from another screen is told, not lost; a removal asks first', async () => {
    await home.click('#add-entry');
    await choose('#entry-kind', 'pe');
    await home.type('#entry-title', 'TEST swimming');
    await home.type('#entry-day', '2026-11-03');
    await home.eval("window.lose('/entries')");
    await home.click('#entry-save');
    await home.waitForText('#entry-error', /not known whether this was saved/);
    await home.click('#entry-save');
    await home.waitFor('#entry-form', { gone: true });
    await home.waitFor('.record-line[data-kind="pe"]');
    assert.equal((await lines()).length, 2);
    await home.click('.record-line[data-kind="pe"] .entry-change');
    const { id } = sqlite.prepare("SELECT id FROM record_entry WHERE kind = 'pe'").get();
    await ask('PUT', `${own}/entries/${id}`, { day: '2026-11-03', kind: 'pe', title: 'TEST running', readings: [], revision: 1 });
    await home.type('#entry-title', 'TEST lost words');
    await home.click('#entry-save');
    await home.waitForText('#record-said', /changed on another screen/);
    await home.waitFor('.record-line[data-kind="pe"]');
    assert.match((await lines())[1], /TEST running/);
    await home.click('.record-line[data-kind="pe"] .entry-remove');
    assert.equal((await lines()).length, 2, 'it asks first');
    await home.click('.entry-remove-yes');
    await home.waitFor('.record-line[data-kind="pe"]', { gone: true });
    await home.waitFor('.record-line');
    assert.deepEqual({ ...sqlite.prepare('SELECT title, day, revision FROM record_entry WHERE id = ?').get(id) }, { title: null, day: null, revision: 3 });
  });

  await step('E8, E16 the packet: cover, log and sample, without results and notes; with them when chosen; the typed name is not sent', async () => {
    const noon = at('2026-11-04T17:00:00Z');
    addTries(world, ada, [['w-gp1', 1, 'wrong', noon], ['w-gp1', 2, 'right', noon + 1], ['w-ae1', 1, 'right', noon + 2], ['w-ext1', 1, 'kept', noon + 3], ['w-ip5', 1, 'right', noon + 4], ['w-ip1', 1, 'wrong', noon + 5]]);
    await days('2026-11-01', '2026-11-30');
    await home.waitFor('.add-readings');
    await home.click('.add-readings');
    await home.type('#entry-readings', 'TEST Poem One\nTEST Poem Two');
    await home.click('#entry-save');
    await home.waitForText('.record-line[data-kind="worksheet"]', /Readings: TEST Poem One; TEST Poem Two/);
    assert.match((await lines())[1], /5 questions worked on\. 2 of 4 marked first tries right, 1 retry, 1 handed in and not marked/);
    assert.match(await home.text('#sample-warning'), /The reading is not printed here/);
    await pick(`.pick-sample[data-sample="${KEY}"]`);
    await home.type('#packet-name-typed', 'TEST-FULL-NAME <i>x</i>');
    assert.deepEqual(await home.eval("[document.querySelector('#packet-results').checked, document.querySelector('#packet-notes').checked]"), [true, false], 'what was right is shown at first, the notes are not');
    assert.match(await preview(), /2 of 4 marked first tries right/, 'as the box says, before anything is pressed');
    await pick('#packet-results', false);
    const plain = await preview();
    assert.match(plain, /^Learning record\s+TEST-FULL-NAME <i>x<\/i>\s+Nov 1, 2026 to Nov 30, 2026/);
    for (const part of [/Results are not shown/, /notes are not included/, /Readings: TEST Poem One; TEST Poem Two/, /Sample of work: TEST LESSON version 1/, /Titles the parent added: TEST Poem One; TEST Poem Two/, /try 2: 26/, /TEST WORDS of a child/]) assert.match(plain, part);
    assert.doesNotMatch(plain, /first tries|not right|(was|were|not) marked|\d marked|onerror/);
    await home.shot('record-2-packet');
    await pick('#packet-results');
    await nothingShown();
    await pick('#packet-notes');
    const full = await preview();
    for (const part of [/2 of 4 marked first tries right, 1 retry, 1 handed in and not marked/, /the number was marked right; the explanation was not marked/, /Note: TEST <img src=x/, /try 1: \S+ — not right/]) assert.match(full, part);
    assert.equal(await home.eval('window.sent.some((text) => text.includes("TEST-FULL-NAME"))'), false, 'the name is not sent');
    assert.deepEqual(await frame('return [doc.querySelectorAll("script, img, b, i").length, document.querySelector("#packet-frame").getAttribute("sandbox")];'), [0, 'allow-same-origin allow-modals']);
    assert.equal(await home.eval('window.__ran ?? null'), null);
    await home.eval(COUNT_PRINTS);
    await home.click('#packet-print');
    for (let i = 0; i < 60 && !await home.eval('window.__prints'); i += 1) await sleep(30);
    assert.equal(await home.eval('window.__prints'), 1);
  });

  await step('E12 an answer, a change and a removal between the preview and Print: nothing is printed, it is made anew and said', async () => {
    const { id } = sqlite.prepare("SELECT id FROM record_entry WHERE kind = 'outing'").get();
    const body = { day: '2026-11-02', kind: 'outing', title: 'TEST park', readings: [], note: null };
    const changes = [
      [() => addTries(world, ada, [['w-ip3', 1, 'right', at('2026-11-05T17:00:00Z')]]), /three hundred forty-five/],
      [() => ask('PUT', `${own}/entries/${id}`, { ...body, revision: 2 }), /TEST park/],
      [() => ask('DELETE', `${own}/entries/${id}`, { revision: 3 }), /^(?![\s\S]*TEST park)/],
    ];
    for (const [change, shows] of changes) {
      await home.eval(COUNT_PRINTS);
      await change();
      await home.click('#packet-print');
      await home.waitForText('#packet-said', /nothing was printed/);
      await home.waitFor('#packet-frame[data-shown]');
      assert.match(await frame('return doc.body.innerText;'), shows);
      assert.equal(await home.eval('window.__prints'), 0);
    }
  });

  await step('E14 the choice changes while a preview or a print is on its way: the late answer is not used', async () => {
    for (const change of [() => pick('#packet-results', false), () => pick('#packet-notes', false), () => pick(`.pick-sample[data-sample="${KEY}"]`, false), () => home.type('#packet-name-typed', 'TEST other name')]) {
      await pick('#packet-results');
      await pick('#packet-notes');
      await pick(`.pick-sample[data-sample="${KEY}"]`);
      for (const button of ['#packet-preview', '#packet-print']) {
        if (button === '#packet-print') { await preview(); await home.eval(COUNT_PRINTS); }
        await home.eval("window.hold('/packet')");
        await home.click(button);
        await held();
        await change();
        await home.eval('window.letGo()');
        await sleep(150);
        await nothingShown();
        assert.equal(await home.eval('window.__prints ?? 0'), 0);
        await pick('#packet-results');
        await pick('#packet-notes');
        await pick(`.pick-sample[data-sample="${KEY}"]`);
      }
    }
  });

  await step('E14 other days and another subject clear the samples that do not fit; another child starts with nothing', async () => {
    await preview();
    await pick('.pick-subject[data-subject="math"]', false);
    await nothingShown();
    assert.equal(await home.eval("document.querySelectorAll('.pick-sample').length"), 0);
    await pick('.pick-subject[data-subject="math"]');
    assert.equal(await home.eval("document.querySelector('.pick-sample').checked"), false);
    await preview();
    await home.eval("window.hold('/record?from=2026-11-01')");
    await home.click('#record-show');
    await held();
    assert.equal(await home.eval("document.querySelector('#record-body').childElementCount"), 0, 'the old days are gone at once');
    await home.click('#record-back');
    await home.waitFor('#dashboard-title');
    await home.click(`.open-record[data-child="${ben}"]`);
    await home.waitForText('#record-title', /Benedikt/);
    await home.eval('window.letGo()');
    await sleep(150);
    assert.deepEqual(await home.eval("[document.querySelectorAll('.record-line').length, document.querySelector('#packet-name-typed').value]"), [0, '']);
    assert.doesNotMatch(await home.eval('document.body.innerText'), /Adabelle|TEST Poem/);
  });

  await step('E14 the parent is signed out, here or in another tab, while a preview is on its way: nothing of the record is left', async () => {
    for (const away of [false, true]) {
      await open(ada);
      await days('2026-11-01', '2026-11-30');
      await home.type('#packet-name-typed', 'TEST-FULL-NAME');
      await preview();
      await home.eval("window.hold('/packet')");
      await home.click('#packet-print');
      await held();
      if (away) {
        const tab = await openPage('another tab', homeContext);
        await tab.goto(`${server.siteOrigin}/#/parent`);
        await tab.click('#parent-logout');
        await tab.waitFor('#parent-signin');
        await home.waitFor('#record-title', { gone: true });
      } else {
        await home.fetchStatus(server.apiOrigin, 'POST', '/api/logout', {});
        await home.hash('#/');
      }
      await home.eval('window.letGo()');
      await sleep(200);
      assert.equal(await home.eval("document.querySelector('#packet-frame, #packet-name-typed, .record-line')"), null);
      assert.doesNotMatch(await home.eval('document.body.innerText'), /TEST-FULL-NAME|TEST Poem/);
      await home.goto(`${server.siteOrigin}/#/parent`);
      await home.reload();
      await home.click('#parent-signin');
      await home.waitFor('#dashboard-title');
    }
  });

  await step('E16 a telephone 320 wide and doubled text: the page does not slide sideways and every button is reachable', async () => {
    await open(ada);
    await days('2026-11-01', '2026-11-30');
    await home.click('.add-readings, .record-line button');
    await preview();
    for (const root of ['', '200%']) {
      await home.send('Emulation.setDeviceMetricsOverride', { width: root ? 640 : 320, height: 800, deviceScaleFactor: 1, mobile: false });
      await home.eval(`document.documentElement.style.fontSize = '${root}'; true`);
      await sleep(100);
      const wide = await home.eval("[...document.querySelectorAll('#app *')].filter((el) => !el.closest('.print-holder') && el.getBoundingClientRect().right > document.documentElement.clientWidth + 1).map((el) => el.id || el.className || el.localName)");
      assert.deepEqual(wide, [], `font ${root || 'usual'}`);
      await home.shot(`record-3-narrow-${root ? 'doubled' : 'usual'}`);
    }
    await home.send('Emulation.clearDeviceMetricsOverride');
    await home.eval("document.documentElement.style.fontSize = ''; true");
  });

  // Finding LR-UI1: the two lists kept the browser's own small letters.
  await step('E16 the form for an entry at 320 wide: doubled text doubles the letters in every box, nothing slides sideways, and every box and button can be pressed', async () => {
    await open(ada);
    await home.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 844, deviceScaleFactor: 1, mobile: false });
    await home.click('#add-entry');
    await home.waitFor('#entry-kind');
    const FORM = '#entry-day, #entry-kind, #entry-title, #entry-subject, #entry-minutes, #entry-readings, #entry-note';
    const letters = () => home.eval(`Object.fromEntries([...document.querySelectorAll('${FORM}')].map((el) => [el.id, parseFloat(getComputedStyle(el).fontSize)]))`);
    const sizes = [];
    for (const root of ['16px', '32px']) {
      await home.eval(`document.documentElement.style.fontSize = '${root}'; true`);
      await sleep(100);
      sizes.push(await letters());
      assert.equal(await home.eval('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, `${root}: the page is no wider than the window`);
      const covered = await home.eval(`[...document.querySelector('#entry-form').querySelectorAll('input, select, textarea, button')].filter((el) => {
        el.scrollIntoView({ block: 'center' });
        const { left, right, top, height } = el.getBoundingClientRect();
        const hit = document.elementFromPoint((left + right) / 2, top + height / 2);
        return left < 0 || right > document.documentElement.clientWidth || (hit !== el && !el.contains(hit));
      }).map((el) => el.id || el.textContent)`);
      assert.deepEqual(covered, [], root);
    }
    const [usual, doubled] = sizes;
    assert.equal(Object.keys(usual).length, 7);
    assert.equal(new Set(Object.values(usual)).size, 1, `one size in every box: ${JSON.stringify(usual)}`);
    for (const [id, size] of Object.entries(usual)) assert.equal(doubled[id], size * 2, id);
    await home.shot('record-4-form-doubled');
    await home.send('Emulation.clearDeviceMetricsOverride');
    await home.eval("document.documentElement.style.fontSize = ''; true");
  });

  await step('E16 the saved PDF holds the whole packet on letter pages, with page numbers, long headings and figures', async () => {
    await pick(`.pick-sample[data-sample="${KEY}"]`);
    await preview();
    const html = await frame("return '<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><style>' + [...doc.adoptedStyleSheets[0].cssRules].map((r) => r.cssText).join('\\n') + '</style></head>' + doc.body.outerHTML + '</html>';");
    assert.match(html, /@bottom-right/, 'the page number is in the rules Chrome kept');
    const paper = await openPage('paper', await context());
    const { frameTree } = await paper.send('Page.getFrameTree');
    await paper.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
    const { data } = await paper.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false });
    const pdf = Buffer.from(data, 'base64');
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;
    assert.ok(pages >= 3, `cover, log and sample begin on pages of their own (${pages})`);
    assert.match(pdf.toString('latin1'), /\/MediaBox\s*\[0 0 612 792\]/);
    if (shots !== -1) { mkdirSync(process.argv[shots + 1], { recursive: true }); writeFileSync(path.join(process.argv[shots + 1], 'record-packet.pdf'), pdf); }
  });

  const problems = [operator, home].flatMap((p) => p.problems).filter((p) => !p.startsWith("security: Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed"));
  assert.deepEqual(problems, [], 'no page reported a problem');
  console.log(`\nLearning record browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLearning record browser check FAILED: ${err.stack}`);
} finally {
  for (const undo of cleanup.reverse()) await undo();
  await browser?.close();
}
process.exit(failed ? 1 : 0);
