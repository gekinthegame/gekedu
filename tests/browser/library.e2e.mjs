#!/usr/bin/env node
// Browser check for family slice F2 (docs/FAMILY_TRACK_F2.md checks L17 and L18), in real Chrome.
//
// The operator, two families and their children each use a browser window of their own (separate
// cookie jars, as separate computers have). Everything is done through the real pages:
//   * the operator sees a lesson file that could not be imported, previews a draft with its answers,
//     releases it, and later withdraws it with a reason;
//   * a parent with two children finds the release in the library, previews it, approves it for
//     one child, approves a second version for both in one step, stops it for one, brings it back;
//   * each child sees only what was approved for them, and one completes a step;
//   * a family with a lesson from before the library adds a child, who starts with nothing, and
//     approves that lesson for them;
//   * a withdrawal shows on the parent pages it applies to;
//   * a reply that arrives after the parent moved on or signed out draws nothing (L18).
//
//   node tests/browser/library.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { ROOT, runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { ownCopy } from '../helpers/lesson-family.mjs';
import { lessonPage, operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// Installed before any page script runs: replies to requests matching the pattern (kept in
// sessionStorage) are received from the server and then kept back until release().
const HOLDER = `(() => {
  const original = window.fetch.bind(window);
  const state = { waiting: [], held: 0 };
  state.release = () => { const all = state.waiting; state.waiting = []; for (const go of all) go(); return all.length; };
  window.lateReplies = state;
  window.fetch = async (...args) => {
    const reply = await original(...args);
    const hold = sessionStorage.getItem('late-hold');
    if (hold && new RegExp(hold).test(String(args[0]))) { state.held += 1; await new Promise((go) => { state.waiting.push(go); }); }
    return reply;
  };
})();`;

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);

  // Lesson files on this installation: version 1 (the real lesson), a version 2, and a broken file.
  const packDir = mkdtempSync(path.join(tmpdir(), 'gek-library-packs-'));
  cleanup.push(() => rmSync(packDir, { recursive: true, force: true }));
  const v1Text = readFileSync(path.join(ROOT, 'content', 'packs', 'math-MA.2.NSO.1.1-v1.json'), 'utf8');
  writeFileSync(path.join(packDir, 'lesson-v1.json'), v1Text);
  writeFileSync(path.join(packDir, 'lesson-v2.json'), v1Text.replace('"version": 1', '"version": 2').replace('Read and write numbers to 1,000', 'Numbers to 1,000, second edition'));
  writeFileSync(path.join(packDir, 'broken.json'), '{ this is not a lesson');
  // No test seeding: lesson files arrive as drafts, as with `npm start`.
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_PACK_DIR: packDir } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  let home;      // the family with two children; this is their computer. Opened when they sign up (see there).
  let earlier;   // the family with a lesson from before the library; opened when it arrives
  const TITLE = 'Read and write numbers to 1,000';
  const TITLE2 = 'Numbers to 1,000, second edition';
  const row = (version) => `#pack-list > li[data-version="${version}"]`;
  const childLine = (version, childId) => `${row(version)} .lesson-child[data-child="${childId}"]`;
  const openLibraryVersion = async (page, version) => {
    await page.click(`#library-list li[data-version="${version}"] .library-open`);
    await page.waitFor('#preview-title');
  };
  /** Load the parent page afresh (going to an address the tab is already at does not reload it). */
  const reloadParent = async (page) => { await page.goto(`${server.siteOrigin}/#/parent`); await page.eval('location.reload(); true'); await sleep(150); await page.waitFor('#library-card'); };
  let ada;
  let ben;

  await step('the operator sees the lesson files as drafts, and the one that could not be imported', async () => {
    await operatorOpensSignup(operator, server);
    await operator.waitFor('#operator-library');
    assert.match(await operator.text('#import-problems'), /broken\.json: is not valid JSON/);
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('#library-list li')].map((li) => [li.dataset.version, li.dataset.state])"), [['2', 'draft'], ['1', 'draft']]);
    assert.match(await operator.text('#library-list li[data-version="1"]'), /Draft \(no family can see it\)/);
    assert.match(await operator.text('#operator-library'), /shows nothing about any family/);
    await operator.shot('70-operator-library');
  });

  await step('a family signs up while nothing is released: no lessons, and nothing in the library', async () => {
    // Opened only now, after the operator's own passkey steps. Opened before them, Chrome refused this
    // tab's passkey for lack of focus, although the page said it had focus.
    home = await openPage('second-family', homeContext);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.waitFor('#library-card');
    assert.match(await home.text('#no-packs'), /No lessons yet/);
    assert.match(await home.text('#no-library'), /Nothing new in the library/);
    // A second child, with pictures of their own.
    await home.type('#child-name', 'Benedikt');
    await home.click('#add-child');
    await home.waitFor('.child:nth-of-type(2)');
    [ada, ben] = await home.eval("[...document.querySelectorAll('.child')].map((c) => c.dataset.child)");
    await home.click(`.child[data-child="${ben}"] .child-set-pictures`);
    await home.tapPictures(PICTURES);
    await home.click('#save-pictures');
    await home.waitForText(`.child[data-child="${ben}"] .child-pictures-status`, /are set/);
  });

  await step('the operator previews version 1 with every answer and releases exactly that', async () => {
    await openLibraryVersion(operator, 1);
    const text = await operator.eval('document.body.innerText');
    for (const expected of ['Draft (no family can see it)', 'Answer: 234', 'Mastery check (pass mark 80% of first tries)', 'reaches no child until that child’s own parent approves it']) assert.ok(text.includes(expected), `the operator's preview shows "${expected}"`);
    await operator.click('#release-pack');
    await operator.waitFor('#library-list li[data-version="1"][data-state="released"]');
    assert.match(await operator.text('#library-list li[data-version="1"]'), /Released \(parents can approve it for their children\)/);
    assert.equal(await operator.eval("document.querySelector('#library-list li[data-version=\"2\"]').dataset.state"), 'draft');
  });

  await step('the parent finds it in the library, previews it with its answers, and approves it for one child only', async () => {
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.waitFor('#library-list li[data-version="1"]');
    assert.equal(await home.eval("document.querySelectorAll('#library-list li').length"), 1, 'the draft version 2 is not offered');
    await home.click('#library-list li[data-version="1"] .library-preview');
    await home.waitFor('#approve-pack');
    assert.ok((await home.eval('document.body.innerText')).includes('Answer: 234'));
    // With two children nobody is ticked for the parent: choosing is the parent's act.
    assert.deepEqual(await home.eval("[...document.querySelectorAll('.approve-for')].map((b) => b.checked)"), [false, false]);
    await home.click('#approve-pack');
    await home.waitForText('#preview-error', /Tick at least one child/);
    await home.click(`.approve-for[data-child="${ada}"]`);
    await home.click('#approve-pack');
    await home.waitFor('#approve-confirmed');
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#approve-confirm li')].map((li) => [li.dataset.child, li.dataset.version])"), [[ada, '1']]);
    assert.match(await home.text('#approve-confirm li'), new RegExp(`Adabelle: ${TITLE} — math/MA\\.2\\.NSO\\.1\\.1, version 1, [0-9a-f]{12}$`));
    await home.shot('71-approve-confirmation');
    await home.click('#approve-confirmed');
    await home.waitFor(row(1));
    assert.match(await home.text(childLine(1, ada)), /Adabelle: approved/);
    assert.match(await home.text(childLine(1, ben)), /Benedikt: not approved/);
    assert.match(await home.text(`${row(1)}`), /From the library\./);
    assert.match(await home.text('#no-library'), /Nothing new in the library/);
  });

  await step('each child sees only what was approved for them; the one with the lesson completes a step', async () => {
    const kids = await openPage('children', homeContext);
    const tab = lessonPage(kids);
    const signIn = async (childId, name) => {
      await kids.goto(`${server.siteOrigin}/`);
      await kids.waitFor('#who-title');
      await kids.click(`.child-choice[data-child="${childId}"]`);
      await kids.tapPictures(PICTURES);
      await kids.waitForText('#student-hello', new RegExp(`Hello, ${name}!`));
    };
    // (Signing a child in on the family computer ends the parent's sign-in there.)
    await home.click('#to-student');
    await signIn(ben, 'Benedikt');
    assert.match(await kids.text('#no-lessons'), /coming soon/);
    await kids.click('#student-logout');
    await signIn(ada, 'Adabelle');
    assert.match(await kids.text('.lesson-card'), new RegExp(TITLE));
    await tab.startStage('learn');
    // Looked for and pressed in one step: after the last question the page goes on by itself, and Next is gone.
    for (let i = 0; i < 60 && !(await kids.eval("Boolean(document.querySelector('#stage-done'))")); i += 1) {
      await kids.eval("document.querySelector('#next')?.click(); true");
      await sleep(60);
    }
    await tab.stageDone(/./);
    await kids.click('#student-logout');
    await kids.send('Page.close').catch(() => {});
  });

  await step('a second version is released; the parent approves it for both children in one step, with every child and version listed', async () => {
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await openLibraryVersion(operator, 2);
    await operator.click('#release-pack');
    await operator.waitFor('#library-list li[data-version="2"][data-state="released"]');
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.click('#parent-signin');
    await home.waitFor('#library-list li[data-version="2"]');
    await home.click('#library-approve-button');
    await home.waitForText('#packs-error', /Tick at least one lesson and one child/);
    await home.click('.library-pick[data-version="2"]');
    for (const child of [ada, ben]) await home.click(`#library-approve .approve-for[data-child="${child}"]`);
    await home.click('#library-approve-button');
    await home.waitFor('#approve-confirmed');
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#approve-confirm li')].map((li) => [li.dataset.child, li.dataset.version])"), [[ada, '2'], [ben, '2']]);
    assert.match(await home.text('#approve-confirmed'), /Approve all 2/);
    await home.click('#approve-confirmed');
    await home.waitFor(row(2));
    assert.match(await home.text(childLine(2, ada)), /Adabelle: approved/);
    assert.match(await home.text(childLine(2, ben)), /Benedikt: approved/);
    assert.match(await home.text(row(2)), new RegExp(TITLE2));
  });

  await step('the parent stops the new version for one child and brings it back; the sibling is not affected', async () => {
    await home.click(`${childLine(2, ada)} .lesson-stop`);
    await home.waitFor(`${childLine(2, ada)}[data-state="stopped"]`);
    assert.match(await home.text(childLine(2, ada)), /Adabelle: stopped/);
    assert.match(await home.text(childLine(2, ben)), /Benedikt: approved/);
    assert.match(await home.text(`${childLine(2, ada)} .lesson-bring-back`), /Bring back for Adabelle/);
    await home.shot('72-stopped-for-one-child');
    await home.click(`${childLine(2, ada)} .lesson-bring-back`);
    await home.waitFor(`${childLine(2, ada)}[data-state="approved"]`);
    // The child who was not approved for version 1 can be given it from the family's own list.
    await home.click(`${childLine(1, ben)} .lesson-approve`);
    await home.waitFor('#approve-confirmed');
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#approve-confirm li')].map((li) => [li.dataset.child, li.dataset.version])"), [[ben, '1']]);
    await home.click('#approve-back');
    await home.waitFor(`${childLine(1, ben)}[data-state="none"]`);
  });

  await step('a family with a lesson from before the library adds a child, who starts with nothing, and approves that lesson for them', async () => {
    earlier = await openPage('first-family', await context());
    await earlier.send('Page.bringToFront');
    await familySignsUp(earlier, server, 'Firstborn', PICTURES);
    // This family approved a lesson of its own before the library existed (written directly: no page creates one).
    const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
    try {
      const { family_id: familyId, id: firstborn } = db.prepare("SELECT family_id, id FROM child WHERE display_name = 'Firstborn'").get();
      ownCopy({ sqlite: db }, familyId, { ...JSON.parse(v1Text), version: 7, title: 'Our own lesson from before' }, { childIds: [firstborn] });
    } finally { db.close(); }
    await earlier.type('#child-name', 'Latecomer');
    await earlier.click('#add-child');
    await earlier.waitFor(row(7));
    assert.match(await earlier.text(row(7)), /Our own lesson from before — .*version 7\. From before the library\./);
    const kids = await earlier.eval("[...document.querySelectorAll('.child')].map((c) => c.dataset.child)");
    assert.match(await earlier.text(childLine(7, kids[0])), /Firstborn: approved/);
    assert.match(await earlier.text(childLine(7, kids[1])), /Latecomer: not approved/);
    // It can be previewed, answers and all, though the library never held it.
    await earlier.click(`${row(7)} .pack-preview`);
    await earlier.waitForText('#preview-state', /version 7\. From before the library\./);
    assert.ok((await earlier.eval('document.body.innerText')).includes('Answer: 234'));
    await earlier.click('#preview-back');
    await earlier.click(`${childLine(7, kids[1])} .lesson-approve`);
    await earlier.waitFor('#approve-confirmed');
    assert.match(await earlier.text('#approve-confirm li'), /Latecomer: Our own lesson from before/);
    await earlier.click('#approve-confirmed');
    await earlier.waitFor(`${childLine(7, kids[1])}[data-state="approved"]`);
    // The library offers this family both released versions too.
    assert.equal(await earlier.eval("document.querySelectorAll('#library-list li').length"), 2);
    await earlier.shot('73-own-copy-and-library');
  });

  await step('the operator withdraws version 1 with a reason; each parent page shows what applies to that family', async () => {
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await openLibraryVersion(operator, 1);
    assert.match(await operator.eval('document.body.innerText'), /This cannot be undone/);
    await operator.click('#withdraw-pack');
    await operator.waitForText('#preview-error', /check what you entered/);
    await operator.type('#withdraw-reason', 'Question 3 has a mistake');
    await operator.click('#withdraw-pack');
    await operator.waitFor('#library-list li[data-version="1"][data-state="withdrawn"]');
    await openLibraryVersion(operator, 1);
    assert.match(await operator.text('#preview-state'), /Withdrawn\. Withdrawn .*: Question 3 has a mistake/);
    assert.equal(await operator.eval("Boolean(document.querySelector('#release-pack, #withdraw-pack'))"), false, 'a withdrawn version offers nothing more');
    // The family that took it is told, with the reason, and is offered no way to approve or bring it back.
    await reloadParent(home);
    await home.waitFor(`${row(1)} .lesson-withdrawn`);
    assert.match(await home.text(`${row(1)} .lesson-withdrawn`), /Withdrawn by GEK on .*: Question 3 has a mistake Work already started can be finished; nothing new can start\./);
    assert.equal(await home.eval(`Boolean(document.querySelector(${JSON.stringify(`${row(1)} .lesson-approve, ${row(1)} .lesson-bring-back`)}))`), false);
    assert.equal(await home.eval(`Boolean(document.querySelector(${JSON.stringify(`${row(2)} .lesson-withdrawn`)}))`), false, 'version 2 is not affected');
    await home.shot('74-withdrawn-notice');
    // The family that never took it is simply no longer offered it.
    await reloadParent(earlier);
    await earlier.waitFor('#library-list li');
    assert.deepEqual(await earlier.eval("[...document.querySelectorAll('#library-list li')].map((li) => li.dataset.version)"), ['2']);
  });

  await step('L18: a reply that arrives after the parent moved to another screen, or signed out, draws nothing', async () => {
    await home.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLDER });
    const hold = async (pattern) => { await home.eval(`sessionStorage.setItem('late-hold', ${JSON.stringify(pattern)}); true`); };
    const held = () => home.eval('window.lateReplies.held');
    const waitHeld = async (n) => { for (let i = 0; i < 160 && (await held()) < n; i += 1) await sleep(50); assert.equal(await held(), n, 'the replies were received and kept back'); };
    const release = () => home.eval('window.lateReplies.release()');
    const body = () => home.eval('document.body.innerText');

    // (a) A bring-back is sent; its reply is kept back; the parent signs out.
    await reloadParent(home);
    await home.waitFor(`${childLine(2, ada)} .lesson-stop`);
    await home.click(`${childLine(2, ada)} .lesson-stop`);
    await home.waitFor(`${childLine(2, ada)}[data-state="stopped"]`);
    await hold('/api/parent/children/[^/]+/lessons/.*/bring-back$');
    await home.click(`${childLine(2, ada)} .lesson-bring-back`);
    await waitHeld(1);
    await home.click('#parent-logout');
    await home.waitFor('#parent-signin');
    const signedOut = await body();
    assert.equal(await release(), 1);
    await sleep(300);
    assert.equal(await body(), signedOut, 'the late reply changed nothing on the sign-in screen');
    assert.equal(/Your family's lessons|Adabelle|Benedikt/.test(await body()), false);

    // (b) The lesson lists are being loaded; their replies are kept back; the parent goes to another screen.
    await hold('NOTHING');
    await home.click('#parent-signin');
    await home.waitFor('#library-card');
    assert.match(await home.text(childLine(2, ada)), /Adabelle: approved/, 'the bring-back itself had been saved');
    await hold('/api/parent/(packs|library)$');
    await home.eval("window.lateReplies.held = 0; location.reload(); true");
    await sleep(200);
    await waitHeld(2);
    await home.eval("location.hash = '#/operator'; true");
    await home.waitFor('#operator-signin');
    const elsewhere = await body();
    assert.equal(await release(), 2);
    await sleep(300);
    assert.equal(await body(), elsewhere, 'the late lesson lists were not drawn over the other screen');
    assert.equal(/Your family's lessons|Library|second edition/.test(await body()), false);
    await hold('NOTHING');
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home, earlier]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nLibrary browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLibrary browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
