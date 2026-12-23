#!/usr/bin/env node
// Answer-queue repair, in real Chrome: audit findings QB-I1 and QB-I2 of docs/QUEUE_STEP_B_AUDIT.md.
//
// QB-I1: since the queue moved into the browser's database, a page waits on storage in places
// where it used to wait only on the server. If the child signs out, or another child signs in, in
// another window during such a wait, nothing begun before may be drawn, kept or sent afterwards.
// For each path below the page's database transactions are counted on an ordinary run (the
// control), and then the path is run once for every one of them with that transaction made to
// wait while the sign-in changes in the other window.
//
// QB-I2: the line under a question never says "Saved." while a record of the queue is damaged.
//
// The pages, the server, the database and the sign-in are real. The test equipment is the wait on
// storage (tests/helpers/queue-page.mjs) and, for the offline paths, requests that fail to leave.
//
//   node tests/browser/queue-waits.e2e.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { armStorageWait, storageWait, releaseStorageWait } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const CANNOT_CHECK = 'This computer cannot check whether your answers are saved. Tell your grown-up.';
const SOMEONE_ELSE = '#someone-else-title';
const HOME = '#student-hello, #offline-title';

const until = async (read, what, timeout = 8000) => {
  const started = Date.now();
  for (;;) {
    const value = await read();
    if (value) return value;
    if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${what}`);
    await sleep(40);
  }
};
/** The page's count of database transactions, once it has stopped rising. */
async function quiet(page) {
  let last = -1;
  let same = 0;
  while (same < 6) {
    const { seen } = await storageWait(page);
    same = seen === last ? same + 1 : 0;
    last = seen;
    await sleep(80);
  }
  return last;
}
const has = (page, selector) => page.eval(`document.querySelector(${JSON.stringify(selector)}) !== null`);
const ownerOf = (page) => page.eval("import('./js/identity.js').then((m) => m.owner())");
/** The copies of a lesson in progress kept in this browser, as text. */
const lessonCopies = (page) => page.eval("JSON.stringify(Object.entries(localStorage).filter(([key]) => key.startsWith('gek_lesson_v1')).sort())");

/** The two windows, the two children, and how the sign-in is changed and put back. */
function windows(lab, a, b) {
  const [ada, ben] = lab.family.children;
  const signIn = async (tab, child) => {
    await tab.page.waitFor('#who-title');
    await tab.page.click(`.child-choice[data-child="${child}"]`);
    await tab.page.tapPictures(PICTURES);
  };
  // What "I'm done" does, without that button's own wait on storage (which the busy database
  // would hold up): the server ends the sign-in and the page's identity is cleared. If "I'm done" was
  // pressed in the first window, this one was told and shows nobody any more: nothing to do here.
  const leave = () => b.page.eval("(async () => { const id = await import('./js/identity.js'); if (!id.identity()) return true; const { session } = id.identity(); await (await import('./js/api.js')).api('POST', '/api/logout', { session }); id.forgetPageIdentity(); id.forgetRemembered(session); return true; })()");
  // A child signs in in the other window while the first window keeps the database busy. The list of
  // children that the pictures are tapped on is drawn only after that window has read the queue,
  // which the busy database holds up, so nobody could tap there until the wait was over. What the
  // tap on the last picture does is done instead, with the page's own code: the page asks the server
  // to sign the child in (which tells the other windows) and records who it is for. Only its drawing
  // of the lessons page, which reads the queue again, is left out. Then, with the wait still held,
  // the server and this browser must both name that child.
  const signInDuringWait = async (child) => {
    const done = await b.page.eval(`(async () => {
      const id = await import('./js/identity.js');
      const done = await (await import('./js/api.js')).api('POST', '/api/student/login', { childId: ${JSON.stringify(child)}, pictures: ${JSON.stringify(PICTURES)} }, { anyScreen: true });
      id.clearSignedOutMark();
      id.askBeforeOpening(false);
      id.setIdentity({ family: done.family, child: done.child, session: done.sessionId });
      return { owner: id.owner(), session: done.sessionId, remembered: id.rememberedIdentity() };
    })()`);
    const owner = `${lab.family.familyId}.${child}`;
    assert.equal(done.owner, owner, 'the other window is for the child who signed in');
    assert.deepEqual([`${done.remembered.family}.${done.remembered.child}`, done.remembered.session], [owner, done.session], 'this browser remembers that sign-in');
    const now = JSON.parse((await b.page.fetchStatus(lab.apiOrigin, 'GET', '/api/session')).body);
    assert.deepEqual([now.role, now.child], ['student', child], 'the server says that child is signed in');
    return done.session;
  };
  const changes = {
    'the child signs out in the other window': leave,
    // (On the "I'm done" path `leave` does nothing: the first window's own sign-out is what is waiting.)
    'another child signs in in the other window': async () => { await leave(); await signInDuringWait(ben); },
  };
  /** While a parent is signed in on this browser: a child signs in in the other window. */
  const childSignsIn = () => signInDuringWait(ada);
  /** The first child is signed in again in the other window, whatever it shows now. */
  const firstChildBack = async () => {
    await b.page.reload();
    await b.page.waitFor(`#who-title, ${HOME}`);
    if (!(await has(b.page, '#who-title'))) {
      if (await ownerOf(b.page) === lab.owner) return;
      await b.page.click('#student-logout');
    }
    await signIn(b, ada);
    await b.page.waitFor(HOME);
  };
  return { ada, ben, signIn, changes: { ...changes, 'a child signs in in the other window': childSignsIn }, forChild: Object.keys(changes), firstChildBack };
}

/**
 * One path of the page, with every wait on storage in it interrupted in turn.
 * @param path.prepare   bring the page to where the path starts
 * @param path.act       the tap that starts it
 * @param path.settled   resolves when an uninterrupted run is over
 * @param path.gone      what must not be on the page after an interrupted run
 * @param path.boundary  what the page shows once the sign-in has changed
 * @param path.resume    what the page's "Continue" leads back to
 * @param path.also      a further assertion after an interrupted run
 * @param path.requests  the requests of the path's own that must not leave the page once the
 *                       sign-in has changed (they would be made for whoever is signed in by then)
 * @param path.back      signs back in whoever the path is for, when that is not simply the first child
 * @param path.held      called with the wait's name once that wait has begun, before the sign-in changes
 */
async function everyWait(w, page, path, changeNames) {
  const { name, prepare, act, settled, gone, boundary = SOMEONE_ELSE, resume = HOME, also, requests, held, back = w.firstChildBack } = path;
  let count = 0;
  await step(`QB-I1 ${name} (control): with no change of sign-in the path ends as it always did`, async () => {
    await prepare();
    await armStorageWait(page, 0);
    await act();
    await settled();
    count = await quiet(page);
    assert.ok(count >= 1, `the path waits on storage (${count} transactions)`);
  });
  for (const change of changeNames) {
    await step(`QB-I1 ${name}: ${change} during each of its ${count} waits on storage: nothing of the path is drawn, kept or sent afterwards`, async () => {
      for (let n = 1; n <= count; n += 1) {
        const at = `wait ${n} of ${count}`;
        await prepare();
        await armStorageWait(page, n);
        await act();
        await until(async () => (await storageWait(page)).held, `${at} to begin`);
        if (held) await held(at);
        await w.changes[change]();
        const during = await storageWait(page);
        assert.deepEqual([during.held, during.over], [true, false], `${at}: the sign-in changed while the page was still waiting on storage`);
        await page.waitFor(boundary);
        // The change is given time to be over in the other window too, and from here on the page
        // is watched: what must not be drawn must not appear even for a moment.
        await sleep(250);
        await page.eval(`(() => {
          window.drawnAfterChange = false;
          window.drawWatch?.disconnect();
          window.drawWatch = new MutationObserver(() => { if (document.querySelector(${JSON.stringify(gone)})) window.drawnAfterChange = true; });
          window.drawWatch.observe(document.body, { childList: true, subtree: true });
          return true;
        })()`);
        const before = await lessonCopies(page);
        const sent = requests ? await requests() : null;
        await releaseStorageWait(page);
        await until(async () => (await storageWait(page)).over, `${at} to end`);
        await sleep(350);
        assert.equal(await has(page, boundary), true, `${at}: the page still says the sign-in changed`);
        assert.equal(await has(page, gone), false, `${at}: ${gone} was not drawn`);
        assert.equal(await page.eval('window.drawWatch.disconnect(); window.drawnAfterChange'), false, `${at}: ${gone} was not drawn even for a moment`);
        assert.equal(await lessonCopies(page), before, `${at}: no copy of a lesson was kept or removed`);
        if (requests) assert.deepEqual(await requests(), sent, `${at}: no request of this path left the page after the sign-in changed`);
        if (also) await also(at);
        await back();
        await page.click(boundary.replace('-title', '-continue'));
        await page.waitFor(resume);
      }
    });
  }
}

/** Bring the child's page to a teaching screen of Learn: one that is not the last, or (want 'last') the last one. */
async function teachingScreen(page, want = 'teaching') {
  const where = () => page.eval(`(() => {
    const q = (s) => document.querySelector(s);
    if (q('#stage-done')) return 'done';
    if (q('#student-hello')) return 'home';
    if (!q('.lesson')) return null;
    if (!q('#explain-text')) return 'other';
    return q('#next').textContent === 'Finish' ? 'last' : 'teaching';
  })()`);
  const NEXT = { [want === 'last' ? 'teaching' : 'last']: '#next', done: '#stage-continue', other: '#stop-for-now', home: '.lesson-go[data-stage="learn"], .step-go[data-stage="learn"]' };
  for (let n = 0; n < 60; n += 1) {
    const now = await where();
    if (now === want) return;
    // In one step with looking for it: the page can have moved on since `where` looked, and then there is nothing to press.
    if (NEXT[now]) await page.eval(`document.querySelector(${JSON.stringify(NEXT[now])})?.click(); true`);
    await sleep(150);
  }
  throw new Error('no teaching screen of Learn could be reached');
}
const atHome = async (page) => {
  if (await has(page, '#stop-for-now')) await page.click('#stop-for-now');
  await page.waitFor('#student-hello');
};
const sessionOnScreen = (page) => page.eval("document.querySelector('.lesson').dataset.session");
const statusLine = (page) => page.eval("(({ textContent, className }) => [textContent, className])(document.querySelector('#save-status'))");
/** Tap Next on a teaching screen and wait for the following screen. */
async function nextScreen(page) {
  const here = await page.text('#lesson-where');
  await page.click('#next');
  await until(async () => (await page.text('#lesson-where')) !== here, 'the following screen');
}

async function damagedQueue(lab, a) {
  const { page } = a;
  const oldList = `gek_outbox_v1:${lab.owner}`;
  const badRecord = { owner: lab.owner, opId: randomUUID(), kind: 'attempt', state: 'waiting' };
  const inQueue = (change) => page.eval(`new Promise((resolve, reject) => {
    const open = indexedDB.open('gek_queue_v2');
    open.onsuccess = () => {
      const t = open.result.transaction('ops', 'readwrite');
      ${change}
      t.oncomplete = () => { open.result.close(); resolve(true); };
      t.onabort = () => reject(t.error);
    };
  })`);
  let sid;
  let stored = 0;
  /** One more answer, given on the page, has reached the server. */
  const oneMoreStored = async () => {
    stored += 1;
    assert.equal((await lab.server(sid)).attempts.length, stored, 'the answer given on the page reached the server');
  };

  await step('QB-I2 (control): with a healthy queue the line under the question says "Saved."', async () => {
    await teachingScreen(page);
    sid = await sessionOnScreen(page);
    await nextScreen(page);
    assert.deepEqual(await statusLine(page), ['Saved.', 'save-status saved']);
    await oneMoreStored();
  });

  await step('QB-I2: with a damaged list from an older page the answer still reaches the server, and the line says the computer cannot check, never "Saved."', async () => {
    await page.eval(`localStorage.setItem(${JSON.stringify(oldList)}, '{'); true`);
    await nextScreen(page);
    assert.deepEqual(await statusLine(page), [CANNOT_CHECK, 'save-status waiting']);
    assert.equal((await a.state()).damaged, 1);
    await oneMoreStored();
    assert.equal(await a.oldList(lab.owner), '{', 'the damaged list is left as it is');
    await page.eval(`localStorage.removeItem(${JSON.stringify(oldList)}); true`);
  });

  await step('QB-I2: with a damaged record in the new queue the same holds; the lessons page says it too and starts nothing', async () => {
    await inQueue(`t.objectStore('ops').add(${JSON.stringify({ ...badRecord, sessionId: sid })});`);
    await nextScreen(page);
    assert.deepEqual(await statusLine(page), [CANNOT_CHECK, 'save-status waiting']);
    assert.deepEqual([(await a.state()).damaged, (await a.state()).waiting], [1, 0]);
    await oneMoreStored();
    await page.click('#stop-for-now');
    await page.waitForText('#queue-unreadable', /cannot check whether your answers are saved/);
    await page.click('.lesson-go');
    await page.waitForText('#home-error', /cannot check whether your answers are saved, so nothing was changed/);
    assert.equal(await has(page, '.lesson'), false);
  });

  await step('QB-I2 (control): once the damaged record is gone the line says "Saved." again', async () => {
    await inQueue("t.objectStore('ops').clear();");
    await page.reload();
    await page.waitFor('#student-hello');
    await page.click('.lesson-go');
    await page.waitFor('#next');
    assert.deepEqual(await statusLine(page), ['Saved.', 'save-status saved']);
    await page.click('#next');
    await page.waitFor('#stage-done');
    assert.equal((await lab.server(sid)).status, 'completed');
    await page.click('#stage-continue');
    await page.waitFor('#student-hello');
  });
}

async function onlinePaths(lab, a, b, w) {
  const { page } = a;
  const both = w.forChild;
  const [, otherChild] = both;

  await everyWait(w, page, {
    name: 'starting or going back to a step',
    prepare: async () => { await teachingScreen(page); await atHome(page); },
    act: () => page.click('.lesson-go[data-action="resume"]'),
    settled: () => page.waitFor('.lesson'),
    gone: '.lesson',
    requests: () => a.sent('POST .*/api/student/sessions$'),
  }, both);

  await everyWait(w, page, {
    name: 'giving an answer',
    prepare: () => teachingScreen(page),
    act: () => page.click('#next'),
    settled: () => sleep(200),
    gone: '.lesson',
  }, both);

  // Re-audit finding QB-R1: the screen after a finished step reads the queue before it is drawn.
  await everyWait(w, page, {
    name: 'finishing a step',
    prepare: () => teachingScreen(page, 'last'),
    act: () => page.click('#next'),
    settled: () => page.waitFor('#stage-done'),
    gone: '#stage-done, .lesson, #finish-pending',
  }, both);

  // "I'm done" sends what is waiting, asks the server to end this one sign-in (by its name, so it can
  // end no other), and then draws the list of children, which reads the queue once more. So its last
  // wait on storage comes after its own request has left. That request was made before anybody else
  // signed in; what must never happen is one that leaves after the sign-in changed. The requests are
  // therefore counted when the wait begins, and the waits at which the request had already left are
  // kept, to be sure the other ones are still checked the strict way: no request at all.
  let logouts = 0;
  let atWait = 0;
  const leftBefore = [];
  await everyWait(w, page, {
    name: '"I\'m done"',
    prepare: async () => {
      if (await has(page, '#who-title')) { await w.signIn(a, w.ada); await page.waitFor('#student-hello'); await w.firstChildBack(); }
      await atHome(page);
      logouts = (await a.sent('POST .*/api/logout$')).length;
    },
    act: () => page.click('#student-logout'),
    settled: () => page.waitFor('#who-title'),
    gone: '#who-title',
    held: async (at) => {
      atWait = (await a.sent('POST .*/api/logout$')).length;
      assert.ok(atWait - logouts <= 1, `${at}: at most the one request of this tap has left`);
      if (atWait > logouts) leftBefore.push(at);
    },
    also: async (at) => {
      assert.equal((await a.sent('POST .*/api/logout$')).length, atWait, `${at}: this page did not ask the server to end a sign-in once the sign-in had changed`);
      const now = JSON.parse((await b.page.fetchStatus(lab.apiOrigin, 'GET', '/api/session')).body);
      assert.deepEqual([now.role, now.child], ['student', w.ben], `${at}: the other child is still signed in`);
    },
  }, [otherChild]);
  await step(`QB-I1 "I'm done": only its last wait comes after its own request to end the sign-in (${leftBefore.join(', ') || 'none'}); at every earlier wait no such request left the page at all`, async () => {
    assert.ok(leftBefore.length <= 1 && leftBefore.every((at) => /^wait (\d+) of \1$/.test(at)), JSON.stringify(leftBefore));
  });
}

async function parentsPage(lab, a, b, w) {
  const { browserContextId } = (await lab.browser.cdp.send('Target.getTargetInfo', { targetId: a.page.targetId })).targetInfo;
  const parent = await lab.browser.openPage('parent', browserContextId);
  await lab.signInAs(parent, lab.family.parent);
  await parent.goto(`${lab.siteOrigin}/#/parent`);
  await parent.waitFor('#learning-card');
  await everyWait(w, parent, {
    name: "the parent's learning record",
    prepare: () => parent.waitFor('#learning-card'),
    // The page draws itself again, as it does after any change the parent makes.
    act: () => parent.eval("window.dispatchEvent(new HashChangeEvent('hashchange')); true"),
    settled: () => sleep(400),
    gone: '#learning-card',
    boundary: '#signin-changed-title',
    resume: '#learning-card',
    // This browser holds one sign-in. The parent is signed in again the way this window was at the
    // start: with a fresh sign-in made over the API.
    back: async () => { await lab.family.signIn(); await lab.signInAs(parent, lab.family.parent); },
  }, ['a child signs in in the other window']);
  return parent;
}

async function offlinePaths(lab, a, b, w) {
  const { page } = a;
  const both = w.forChild;
  // The first child is signed in again in both windows (the parent was, until here).
  await w.firstChildBack();
  await page.reload();
  await page.waitFor('#student-hello');
  // From here a "finished" cannot leave either window, as with no connection.
  for (const tab of [a, b]) await tab.failing('POST .*/complete$');
  const toFinishPending = async () => {
    if (await has(page, '#finish-pending')) return;
    if (await has(page, '#offline-title')) { await page.click('#resume-offline'); await page.waitFor('#finish-pending'); return; }
    await atHome(page);
    await page.click('.lesson-go[data-stage="learn"], .step-go[data-stage="learn"]');
    // Every remaining teaching screen is read; the "finished" after the last one cannot be sent.
    await until(async () => {
      if (await has(page, '#finish-pending')) return true;
      if (await has(page, '#next')) await page.click('#next');
      await sleep(150);
      return false;
    }, 'the step to be finished with no connection', 20000);
    assert.match(await page.text('#finish-pending'), /All done for now/);
  };

  await everyWait(w, page, {
    name: 'a "finished" that cannot be sent',
    prepare: toFinishPending,
    act: () => page.click('#finish-retry'),
    settled: () => sleep(400),
    gone: '#finish-pending',
  }, both);

  await everyWait(w, page, {
    name: 'the lessons page with no connection',
    prepare: async () => { if (!(await has(page, '#offline-title'))) { await page.reload(); await page.waitFor('#offline-title'); } },
    act: () => page.click('#retry-online'),
    settled: () => sleep(400),
    gone: '#offline-title',
  }, both);
}

await runChecks('Answer-queue checks, waits on storage and a damaged queue', async (lab) => {
  const [a, b] = [await lab.tab('one'), await lab.tab('two')];
  const w = windows(lab, a, b);
  await damagedQueue(lab, a);
  await onlinePaths(lab, a, b, w);
  const parent = await parentsPage(lab, a, b, w);
  await offlinePaths(lab, a, b, w);
  for (const page of [a.page, b.page, parent]) assert.deepEqual(page.problems.filter((p) => !/Failed to load resource|Failed to fetch|ERR_BLOCKED_BY_CLIENT|409|401|403/.test(String(p))), []);
}, { children: ['Adabelle', 'Benedikt'] });
