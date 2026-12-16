#!/usr/bin/env node
// Browser check: after "I'm done" nothing of the child stays on a shared computer's screen, also while
// the server is slow to say what comes next (docs/PARENT_IDLE_SIGN_OUT.md, checks C1 to C18), in real Chrome.
// What happens to answers that wait, and to a computer that is offline, is checked in families.e2e.mjs.
//
//   node tests/browser/child-done.e2e.mjs [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep, runServer } from '../helpers/server.mjs';
import { PICTURES, Browser, setupOperator } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// `plan(path, count)` says what becomes of a request, counted by path from 1: 'fail', 'hold' (the
// server has acted, its reply is kept back), 'before' (the request has not left yet), 'lose'
// (held, then never sent) or nothing.
const PLAN = `(() => {
  const original = window.fetch.bind(window);
  const counts = {};
  window.held = [];
  window.asked = (path) => counts[path] ?? 0;
  window.plan = () => null;
  window.restart = (plan) => { for (const key of Object.keys(counts)) delete counts[key]; window.plan = plan; };
  window.fetch = async (...args) => {
    const path = new URL(String(args[0])).pathname;
    counts[path] = (counts[path] ?? 0) + 1;
    const what = window.plan(path, counts[path]);
    if (what === 'fail') throw new TypeError('no connection (test)');
    if (what === 'before' || what === 'lose') await new Promise((go) => { window.held.push(go); });
    if (what === 'lose') throw new TypeError('connection lost (test)');
    const reply = await original(...args);
    if (what === 'hold') await new Promise((go) => { window.held.push(go); });
    return reply;
  };
})();`;

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const server = await runServer();
  cleanup.push(() => server.stop());
  const operator = new Browser(server);
  await setupOperator(operator);
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);
  const f = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });
  await f.student.post('/api/logout');
  const page = await browser.openPage('family computer');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: PLAN });
  await page.send('Network.setCookie', { name: 'gek_d', value: f.laptop.cookies.get('gek_d'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
  const signIn = async () => {
    await page.waitFor('#who-title');
    await page.click(`.child-choice[data-child="${f.children[0]}"]`);
    await page.waitForText('#picture-who', /Hello, Adabelle!/);
    await page.tapPictures(PICTURES);
    await page.waitForText('#student-hello', /Hello, Adabelle!/);
  };
  const words = () => page.eval('document.body.innerText');
  const studentStatus = async (from = page) => (await from.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status;
  /** Press "I'm done" with this plan, and wait until an answer is held back. */
  const doneWith = async (plan) => {
    await page.eval(`window.restart(${plan}); true`);
    await page.click('#student-logout');
    await anAnswerIsHeld();
  };
  const nothingLeft = async () => {
    assert.doesNotMatch(await words(), /Adabelle/);
    assert.deepEqual(await page.eval("['#student-hello', '.lesson-card', '#one-moment'].map((s) => Boolean(document.querySelector(s)))"), [false, false, true]);
    assert.equal(await page.eval("document.querySelectorAll('#app button').length"), 0, 'nothing is left to press');
  };
  /** The note "signed out here" cannot be written anywhere, and requests follow this plan. */
  const refuseNote = (plan) => page.eval(`(() => { const set = Storage.prototype.setItem; window.mend = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = function (key, ...rest) { if (key === 'gek_signed_out_v1' || String(rest[0]).includes('"left"')) throw new Error('storage refused (test)'); return set.call(this, key, ...rest); }; window.restart(${plan}); return true; })()`);
  const mark = () => page.eval("localStorage.getItem('gek_signed_out_v1')");
  /** Reload with this plan in force from the page's first request, and `also` run before its own script. */
  const loadWith = async (plan, also = '') => {
    const { identifier } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.plan = ${plan}; window.planned = true; ${also}` });
    await page.eval('window.planned = false; true');
    await page.send('Page.reload');
    for (let i = 0; i < 100 && !await page.eval('window.planned === true').catch(() => false); i += 1) await sleep(30);
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  };
  const anAnswerIsHeld = async () => {
    for (let i = 0; i < 100 && await page.eval('window.held.length') === 0; i += 1) await sleep(30);
    assert.equal(await page.eval('window.held.length'), 1, 'an answer is held back');
  };
  const release = () => page.eval('window.restart(() => null); window.held.splice(0).forEach((go) => go()); true');

  const place = () => page.eval("JSON.parse(localStorage.getItem('gek_identity_v1'))");
  /** The child this browser remembers. A note in that place that somebody left is nobody. */
  const kept = async () => { const there = await place(); return there && 'child' in there ? there : null; };

  await step('C1 the server has ended the sign-in and is slow to say what comes next: the child\'s page is gone already', async () => {
    await page.goto(`${server.siteOrigin}/`);
    await signIn();
    await doneWith("(path) => path === '/api/session' ? 'hold' : null");
    await nothingLeft();
    assert.equal(await page.eval("window.asked('/api/logout')"), 1, 'the server is asked once');
    assert.equal(await studentStatus(), 401);
    await release();
    await page.waitFor('#who-title');
  });

  await step('C2 the server could not be told and this computer noted it: the child\'s page is gone while the server is told again', async () => {
    await signIn();
    await doneWith("(path, count) => path !== '/api/logout' ? null : count === 1 ? 'fail' : 'hold'");
    await nothingLeft();
    assert.match(await page.eval("localStorage.getItem('gek_identity_v1')"), /^\{"left":/);
    await release();
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await kept()], [401, null]);
  });

  await step('C3 neither the server nor this computer could take note: the page stays, and says that signing out did not work', async () => {
    await signIn();
    await refuseNote("(path) => path === '/api/logout' ? 'fail' : null");
    await page.click('#student-logout');
    await page.eval("new Promise((go) => setTimeout(go, 300))");
    assert.match(await words(), /Hello, Adabelle!/);
    assert.match(await words(), /Signing out did not work/);
    await page.eval('window.mend(); window.restart(() => null); true');
    await page.hash('#/parent');
    await page.waitFor('#parent-signin');
    await page.hash('#/');
    await page.waitForText('#student-hello', /Hello, Adabelle!/);   // still her sign-in: nothing to press "Continue" for
    await page.click('#student-logout');
    await page.waitFor('#who-title');
    assert.equal(await studentStatus(), 401);
    assert.deepEqual(page.problems, []);
  });

  // Findings CD-1 to CD-3. Every case starts from the home of a child whose last answer is not sent yet.
  const LOGOUT = '/api/logout';
  const waiting = () => page.eval(`import('./js/outbox.js').then((m) => m.queueState()).then((q) => q.waiting)`);
  const ATTEMPT = /\/attempts$/.source;
  /** A question of Learn that is not its last, so that answering it finishes nothing. */
  const learn = async () => {
    const LEARN = '.lesson-go[data-stage="learn"], .step-go[data-stage="learn"]';
    await page.click(LEARN);
    await page.waitFor('.lesson #next');
    if (await page.text('#next') !== 'Finish') return;
    await page.click('#next');
    await page.click('#stage-continue');
    await page.waitFor('#student-hello');
    await page.click(LEARN);
    await page.waitFor('.lesson #next');
  };
  /** Adabelle at home with one answer waiting on this computer, and the lesson of it. */
  const homeWithWaiting = async () => {
    if (!await page.text('#student-hello')) await signIn();
    await learn();
    const lesson = await page.eval("document.querySelector('.lesson').dataset.session");
    const before = (await f.detail(lesson)).attempts.length;
    await page.eval(`window.restart((path) => /${ATTEMPT}/.test(path) ? 'fail' : null); true`);
    await page.click('#next');
    for (let i = 0; i < 100 && await waiting() !== 1; i += 1) await sleep(30);
    await page.click('#stop-for-now');
    await page.waitFor('#student-logout');
    assert.equal(await waiting(), 1);
    return { lesson, before };
  };
  const answers = async ({ lesson }) => (await f.detail(lesson)).attempts.length;
  // What a child can do while "I'm done" is under way: press what is still on the page, or Back.
  const press = (which) => `[...document.querySelectorAll('#app button')].filter((b) => (b.id === 'student-logout') === ${which}).forEach((b) => { b.disabled = false; b.click(); }); true`;
  const MEANWHILE = { 'a lesson button is pressed': press(false), '"I\'m done" is pressed again': press(true), 'Back is pressed': 'history.back(); true' };
  for (const [point, plan] of [['the last answer\'s reply', `(path) => /${ATTEMPT}/.test(path) ? 'hold' : null`], ['the request to sign out', `(path) => path === '${LOGOUT}' ? 'before' : null`], ['the reply to signing out', `(path) => path === '${LOGOUT}' ? 'hold' : null`]]) {
    for (const [what, meanwhile] of Object.entries(MEANWHILE)) {
      await step(`C4 ${point} is slow and ${what}: the child is signed out, the answer is saved once`, async () => {
        if (await page.text('#who-title')) await signIn();
        // An address before this one, so that Back has somewhere to go on the same page.
        await page.hash('#/begin');
        await page.waitFor('#student-hello');
        await page.hash('#/');
        await sleep(200);
        await page.waitFor('#student-hello');
        const work = await homeWithWaiting();
        await doneWith(plan);
        await page.eval(meanwhile);
        await sleep(250);
        await nothingLeft();
        await release();
        await page.waitFor('#who-title');
        assert.deepEqual([await studentStatus(), await kept(), await answers(work)], [401, null, work.before + 1]);
        assert.doesNotMatch(await words(), /Adabelle's|Hello/);
      });
    }
  }

  await step('C5 a reload while the last answer is being sent does not undo "I\'m done", and the answer is kept', async () => {
    await signIn();
    const work = await homeWithWaiting();
    await doneWith(`(path) => /${ATTEMPT}/.test(path) ? 'before' : null`);
    await page.reload();
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await kept(), await page.eval("localStorage.getItem('gek_signed_out_v1')")], [401, null, null]);
    assert.equal(await answers(work), work.before);
    await signIn();
    for (let i = 0; i < 100 && await answers(work) === work.before; i += 1) await sleep(30);
    assert.equal(await answers(work), work.before + 1, 'sent at the next sign-in');
  });

  await step('C6 a sign-out that failed brings the page back with its buttons working', async () => {
    await refuseNote("(path) => path === '/api/logout' ? 'fail' : null");
    await page.click('#student-logout');
    await page.waitForText('#home-error', /Signing out did not work/);
    await page.eval('window.mend(); window.restart(() => null); true');
    assert.equal(await page.eval("document.querySelector('#student-logout').disabled"), false);
    await learn();
    await page.click('#stop-for-now');
    await page.waitFor('#student-hello');
  });

  // The other window signs a child in while this one waits. `told`: this window hears of it or not.
  const other = await browser.openPage('the other window');
  await other.goto(`${server.siteOrigin}/`);
  /** What tapping the pictures does there. Resolves to the new sign-in; without `store`, window.store() there does that part later. */
  const signInElsewhere = (child, { store = true } = {}) => other.eval(`(async () => {
    const api = (await import('./js/api.js')).api;
    const id = await import('./js/identity.js');
    const done = await api('POST', '/api/student/login', { childId: ${JSON.stringify(f.children[child])}, pictures: ${JSON.stringify(PICTURES)} });
    window.store = () => { id.clearSignedOutMark(); id.setIdentity({ family: done.family, child: done.child, session: done.sessionId }); };
    if (${store}) window.store();
    return done.sessionId;
  })()`);

  /** What this window reads of who is kept stays as it is now, until the page is loaded again. */
  const LATE_STORAGE = `(() => { const get = Storage.prototype.getItem; const was = localStorage.getItem('gek_identity_v1'); Storage.prototype.getItem = function (key) { return key === 'gek_identity_v1' ? was : get.call(this, key); }; return true; })()`;
  /** A new window where a child has tapped the pictures; the server has answered, the window does not know it yet. */
  const signingIn = async (child) => {
    const tab = await browser.openPage('the window of the next child');
    await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: PLAN });
    await tab.goto(`${server.siteOrigin}/`);
    await tab.waitFor('#who-title');
    await tab.click(`.child-choice[data-child="${f.children[child]}"]`);
    await tab.waitFor('#picture-who');
    await tab.eval("window.restart((path) => path === '/api/student/login' ? 'hold' : null); true");
    await tab.tapPictures(PICTURES);
    for (let i = 0; i < 100 && await tab.eval('window.held.length') === 0; i += 1) await sleep(30);
    return tab;
  };

  await step('C9 the next child signs in in another window and goes on in this one: the late end of "I\'m done" leaves that child\'s page alone', async () => {
    if (await page.text('#who-title')) await signIn();
    await page.reload();
    await page.waitFor('#student-hello');
    await doneWith(`(path, count) => path === '${LOGOUT}' && count === 1 ? 'hold' : null`);
    const fresh = await signInElsewhere(1);
    await page.waitFor('#someone-else-title');
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', /Hello, Benedikt!/);
    await release();
    await sleep(300);
    assert.match(await words(), /Hello, Benedikt!/);
    assert.deepEqual([(await kept()).session, await studentStatus()], [fresh, 200]);
    await page.click('#student-logout');
    await page.waitFor('#who-title');
  });

  for (const [point, plan] of [["the last answer's reply", `/${ATTEMPT}/.test(path) ? 'hold'`], ['the request to sign out', `path === '${LOGOUT}' ? 'before'`]]) {
    for (const goesOn of [false, true]) {
      await step(`C10 ${point} is slow, and this page was told that the sign-in changed${goesOn ? ', and "Continue" is pressed' : ''}: the child is still signed out`, async () => {
        await signIn();
        await homeWithWaiting();
        await doneWith(`(path) => ${plan} : null`);
        // As when another window's note about the sign-in arrives, though nobody else signed in.
        await page.eval("window.dispatchEvent(new StorageEvent('storage', { key: 'gek_signed_out_v1' })); true");
        await page.waitFor('#someone-else-title');
        if (goesOn) await page.click('#someone-else-continue');
        await sleep(200);
        // The list of who may sign in names every child; a page of hers must not be there.
        assert.doesNotMatch(await words(), /Hello|Keep going/);
        await release();
        for (let i = 0; i < 100 && await studentStatus() !== 401; i += 1) await sleep(30);
        await sleep(200);
        assert.deepEqual([await studentStatus(), await kept(), await mark()], [401, null, null]);
        const asked = await page.eval(`window.asked('${LOGOUT}')`);
        if (!goesOn) await page.click('#someone-else-continue');
        await page.waitFor('#who-title');
        assert.equal(await page.eval(`window.asked('${LOGOUT}')`), asked, 'the answer was heard: the server is not asked again');
      });
    }
  }
  // Taken before this page's own listeners, and stopped there, until the checks of C14.
  const unheard = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.addEventListener('storage', (e) => e.stopImmediatePropagation(), true);" });
  for (const point of ['before', 'hold', 'lose']) {
    for (const [who, child] of [['the next child', 1], ['the same child', 0]]) {
      await step(`C7 ${who} signs in in another window this one is not told of; signing out (${point}) touches nothing of it`, async () => {
        await page.reload();
        await page.waitFor('#who-title, #student-hello');
        if (await page.text('#who-title')) await signIn();
        await page.reload();
        await page.waitFor('#student-hello');
        const old = await kept();
        await page.eval(`window.restart((path, count) => path === '${LOGOUT}' && count === 1 ? '${point}' : null); true`);
        await page.click('#student-logout');
        await anAnswerIsHeld();
        const fresh = await signInElsewhere(child);
        assert.notEqual(fresh, old.session);
        await release();
        await page.waitFor('#someone-else-title');
        await sleep(200);
        assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt/);
        assert.deepEqual([(await kept()).session, await page.eval("localStorage.getItem('gek_signed_out_v1')")], [fresh, null]);
        assert.equal(await studentStatus(), 200, 'the newer sign-in is in force');
        await page.click('#someone-else-continue');
        await page.waitForText('#student-hello', child ? /Hello, Benedikt!/ : /Hello, Adabelle!/);
        await page.click('#student-logout');
        await page.waitFor('#who-title');
      });
    }
  }

  await step('C8 the address changes to the grown-ups\' page meanwhile: the child is signed out and that page opens', async () => {
    await signIn();
    await doneWith(`(path) => path === '${LOGOUT}' ? 'hold' : null`);
    await page.hash('#/parent');
    await nothingLeft();
    await release();
    await page.waitFor('#parent-signin');
    assert.deepEqual([await studentStatus(), await kept(), await mark()], [401, null, null]);
    await page.hash('#/');
    await page.waitFor('#who-title');
  });

  for (const [address, there] of [['#/parent', '#parent-signin'], ['#/begin', '#student-hello']]) {
    await step(`C8 the address changes to ${address} meanwhile and the sign-out fails: that page opens and says that signing out did not work`, async () => {
      await page.hash('#/');
      await page.waitFor('#who-title, #student-hello');
      if (await page.text('#who-title')) await signIn();
      await refuseNote(`(path) => path === '${LOGOUT}' ? 'lose' : null`);
      await page.click('#student-logout');
      await anAnswerIsHeld();
      await page.hash(address);
      await nothingLeft();
      await release();
      await page.waitFor(there);
      await page.waitForText('#page-warning', /Signing out did not work/);
      assert.equal(await studentStatus(), 200);
      await page.eval('window.mend(); true');
    });
  }

  // A reload on the way left the note; the page that starts then has to finish the sign-out.
  /** "I'm done", the last answer not gone yet, and then a reload under this plan. */
  const reloadOnTheWay = async (plan) => {
    await page.reload();
    await page.waitFor('#who-title, #student-hello, #offline-title');
    if (await page.text('#who-title')) await signIn();
    const work = { ...await homeWithWaiting(), session: (await kept()).session };
    await doneWith(`(path) => /${ATTEMPT}/.test(path) ? 'before' : null`);
    await loadWith(plan);
    return work;
  };
  const savedOnce = async (work) => {
    for (let i = 0; i < 100 && await answers(work) === work.before; i += 1) await sleep(30);
    assert.equal(await answers(work), work.before + 1, 'the waiting answer is sent at its owner\'s next sign-in, once');
  };
  for (const [what, plan, ended] of [
    ['the server ends the sign-in and cannot be reached after that', "(path) => path === '/api/session' ? 'fail' : null", 401],
    ['the server cannot be reached', "() => 'fail'", 200],
  ]) {
    await step(`C11 a reload on the way, and ${what}: nobody can keep going with the lesson, also after another reload offline`, async () => {
      const work = await reloadOnTheWay(plan);
      for (const again of [null, () => loadWith("() => 'fail'"), () => page.click('#retry-online')]) {
        if (again) await again();
        await sleep(200);
        await page.waitFor('#signed-out-title');
        assert.deepEqual([await page.text('#resume-offline'), await kept()], [null, null]);
      }
      await page.eval('window.restart(() => null); true');
      assert.equal(await studentStatus(), ended);
      await page.click('#retry-online');
      await page.waitFor('#who-title');
      assert.deepEqual([await studentStatus(), await mark(), await answers(work)], [401, null, work.before]);
      await signIn();
      await savedOnce(work);
    });
  }

  for (const [what, path, how] of [['the repeated sign-out\'s reply is slow', LOGOUT, 'hold'], ['the repeated sign-out is lost', LOGOUT, 'lose'], ['the question who is here is slow', '/api/session', 'before'], ['the question who is here is lost', '/api/session', 'lose']]) {
    for (const [who, child] of [['the next child', 1], ['the same child', 0]]) {
      await step(`C12 a reload on the way, ${what}, and ${who} signs in in another window this one is not told of: "Continue" is asked first`, async () => {
        const work = await reloadOnTheWay(`(path, count) => path === '${path}' && count === 1 ? '${how}' : null`);
        await anAnswerIsHeld();
        const fresh = await signInElsewhere(child);
        assert.notEqual(fresh, work.session);
        // Windows see each other's storage a little late; without a server this page can only go by what it sees.
        for (let i = 0; i < 100 && (await kept())?.session !== fresh; i += 1) await sleep(30);
        await release();
        await page.waitFor('#someone-else-title');
        await sleep(200);
        assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going/);
        assert.deepEqual([(await kept()).session, await mark(), await studentStatus()], [fresh, null, 200]);
        await page.click('#someone-else-continue');
        await page.waitForText('#student-hello', child ? /Hello, Benedikt!/ : /Hello, Adabelle!/);
        if (child === 0) return savedOnce(work);
        assert.equal(await answers(work), work.before, 'not sent by the next child');
        await page.click('#student-logout');
        await page.waitFor('#who-title');
        await signIn();
        return savedOnce(work);
      });
    }
  }

  await step('C12 the note of a later sign-out is not cleared by the end of an earlier one', async () => {
    await reloadOnTheWay(`(path) => path === '${LOGOUT}' ? 'hold' : null`);
    await anAnswerIsHeld();
    await page.eval(`localStorage.setItem('gek_signed_out_v1', JSON.stringify({ session: 'a-later-sign-in' })); true`);
    await release();
    await page.waitFor('#who-title');
    assert.match(await mark(), /a-later-sign-in/);
    await page.reload();
    await page.waitFor('#who-title');
    assert.equal(await mark(), null);
    assert.deepEqual(page.problems, []);
  });

  await step('C12 the next child is already signed in when the page finds the note of the child before: "Continue" is asked first', async () => {
    for (const plan of ['() => null', `(path) => path === '${LOGOUT}' ? 'fail' : null`]) {
      if (await page.text('#who-title')) await signIn();
      await page.waitFor('#student-hello');
      const old = (await kept()).session;
      const fresh = await signInElsewhere(1);
      await page.eval(`localStorage.setItem('gek_signed_out_v1', JSON.stringify({ session: ${JSON.stringify(old)} })); true`);
      await loadWith(plan);
      await page.waitFor('#someone-else-title');
      assert.deepEqual([(await kept()).session, await mark()], [fresh, null]);
      await page.eval('window.restart(() => null); true');
      await page.click('#someone-else-continue');
      await page.waitForText('#student-hello', /Hello, Benedikt!/);
      await page.click('#student-logout');
      await page.waitFor('#who-title');
    }
  });

  /**
   * This browser refuses some changes to what it keeps: 'removing' or 'writing' the remembered
   * child, and 'the note' in its shared storage or also 'the window note'.
   */
  const refusing = (...what) => `(() => {
    const { removeItem, setItem } = Storage.prototype;
    const what = ${JSON.stringify(what)};
    const refuse = (name) => { if (what.includes(name)) throw new Error('storage refused (test)'); };
    window.mend = () => { Object.assign(Storage.prototype, { removeItem, setItem }); };
    Storage.prototype.removeItem = function (key) { if (key === 'gek_identity_v1') refuse('removing'); return removeItem.call(this, key); };
    Storage.prototype.setItem = function (key, value) {
      if (key === 'gek_identity_v1') refuse('writing');
      if (key === 'gek_signed_out_v1') refuse(this === localStorage ? 'the note' : 'the window note');
      return setItem.call(this, key, value);
    };
  })();`;
  const SESSION_LOST = "(path) => path === '/api/session' ? 'fail' : null";
  const OFFLINE = "() => 'fail'";
  /** The page starts again under each plan, and offers nothing to keep going with. */
  const staysClosed = async (plans, also) => {
    for (const plan of plans) {
      await loadWith(plan, also);
      await page.waitFor('#signed-out-title');
      assert.equal(await page.text('#resume-offline'), null);
    }
  };

  for (const [what, left, refused] of [['remove the child', (child, note) => [child, note], ['removing']], ['change what it remembers of the child', (child, note) => [child.session, JSON.parse(note).session], ['removing', 'writing']]]) {
    await step(`C11 this browser cannot ${what}: the note stays, and nobody can keep going offline`, async () => {
      await signIn();
      await homeWithWaiting();
      const old = (await kept()).session;
      await page.eval(`window.restart(() => null); ${refusing(...refused)} true`);
      await page.click('#student-logout');
      await page.waitFor('#who-title');
      assert.deepEqual(left(await place(), await mark()), refused.length === 1 ? [{ left: old }, null] : [old, old]);
      assert.equal(await page.text('#page-warning'), null);
      await staysClosed([SESSION_LOST, OFFLINE], refusing(...refused));
      await page.reload();
      await page.waitFor('#who-title');
      assert.deepEqual([await kept(), await mark()], [null, null]);
    });
  }

  await step('C11 the sign-out did not reach the server, and the browser could change nothing it remembers then: a later start without a server forgets the child and keeps the note', async () => {
    await signIn();
    await homeWithWaiting();
    const old = (await kept()).session;
    await page.eval(`window.restart((path) => path === '${LOGOUT}' ? 'fail' : null); ${refusing('removing', 'writing')} true`);
    await page.click('#student-logout');
    await page.waitFor('#signed-out-title');
    await staysClosed([OFFLINE]);
    assert.deepEqual([await place(), JSON.parse(await mark()).session], [null, old]);
    await page.eval('window.restart(() => null); true');
    assert.equal(await studentStatus(), 200, 'the server does not know yet');
    await page.reload();
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await mark()], [401, null]);
  });

  await step('C7 this browser can note nothing, the answer to the sign-out is lost, and the next child signed in meanwhile: the old page does not come back', async () => {
    await signIn();
    await page.eval(`window.restart((path) => path === '${LOGOUT}' ? 'lose' : null); ${refusing('writing', 'the note', 'the window note')} true`);
    await page.click('#student-logout');
    await anAnswerIsHeld();
    const fresh = await signInElsewhere(1);
    await release();
    await page.waitFor('#someone-else-title');
    await sleep(200);
    assert.doesNotMatch(await words(), /Hello|Signing out did not work/);
    assert.deepEqual([(await kept()).session, await studentStatus()], [fresh, 200]);
    await page.eval('window.mend(); window.restart(() => null); true');
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', /Hello, Benedikt!/);
    await page.click('#student-logout');
    await page.waitFor('#who-title');
  });

  await step('C13 only a note for this window can be written: a reload does not undo "I\'m done", nobody can keep going there, and the page says where the lesson is', async () => {
    const refused = refusing('removing', 'writing', 'the note');
    await signIn();
    const work = await homeWithWaiting();
    await page.eval(`${refused} true`);
    await doneWith(`(path) => /${ATTEMPT}/.test(path) ? 'before' : null`);
    await loadWith(SESSION_LOST, refused);
    await page.waitFor('#signed-out-title');
    await page.waitForText('#page-warning', /still on this computer/);
    assert.deepEqual([await studentStatus(), await page.text('#resume-offline')], [401, null]);
    await staysClosed([OFFLINE], refused);
    await page.waitForText('#page-warning', /still on this computer/);
    await page.eval("history.replaceState(null, '', '#/parent'); true");
    await loadWith('() => null', refused);
    await page.waitFor('#parent-signin');
    await page.waitForText('#page-warning', /still on this computer/);
    await page.eval("history.replaceState(null, '', '#/'); true");
    await loadWith('() => null', refused);
    await page.waitFor('#who-title');
    await page.waitForText('#page-warning', /still on this computer/);
    await page.reload();
    await page.waitFor('#who-title');
    assert.equal(await kept(), null);
    assert.equal(await page.text('#page-warning'), null, 'said only as long as it is so');
    await signIn();
    await savedOnce(work);
    await page.eval(`${refused} true`);
    await page.click('#student-logout');
    await page.waitForText('#page-warning', /still on this computer/);
    await staysClosed([OFFLINE], refused);
    // What the warning is about: another window still has the lesson while there is no server, and not otherwise.
    const another = await browser.openPage('a window opened later');
    await another.send('Network.setBlockedURLs', { urls: [`${server.apiOrigin}/*`] });
    await another.goto(`${server.siteOrigin}/`);
    await another.waitFor('#resume-offline');
    await another.send('Network.setBlockedURLs', { urls: [] });
    await another.reload();
    await another.waitFor('#who-title');
    await another.send('Page.close').catch(() => {});
    await page.reload();
    await page.waitFor('#who-title');
  });

  await step('C13 nothing at all can be noted, and the server is gone after the sign-out: nothing to keep going with on this page, and it says where the lesson is', async () => {
    await signIn();
    await homeWithWaiting();
    await page.eval(`window.restart(${SESSION_LOST}); ${refusing('removing', 'writing', 'the note', 'the window note')} true`);
    await page.click('#student-logout');
    await page.waitFor('#signed-out-title');
    await page.waitForText('#page-warning', /still on this computer/);
    assert.deepEqual([await studentStatus(), await page.text('#resume-offline')], [401, null]);
    await page.click('#retry-online');
    await sleep(200);
    assert.deepEqual([await page.text('#signed-out-title'), await page.text('#resume-offline')], ['You are signed out', null]);
    await page.waitForText('#page-warning', /still on this computer/);
    await page.eval('window.mend(); window.restart(() => null); true');
    await page.click('#retry-online');
    await page.waitFor('#who-title');
    assert.deepEqual([JSON.parse(await mark()).session, await page.text('#page-warning')], [(await kept()).session, null], 'closed by a note beside it');
    await page.reload();
    await page.waitFor('#who-title');
    assert.deepEqual([await kept(), await mark()], [null, null], 'and gone at the next start');
  });

  for (const [what, plan] of [['the page starts again', '() => null'], ['there is no server', OFFLINE]]) {
    await step(`C15 the browser's storage is really full, the page is reloaded during the last answer, and ${what}: the child stays signed out`, async () => {
      await signIn();
      const work = await homeWithWaiting();
      const refusedBy = await page.eval(`(() => {
        let filler = '';
        for (let size = 4 * 1024 * 1024; size >= 1;) {
          try { localStorage.setItem('filler', filler + 'x'.repeat(size)); filler += 'x'.repeat(size); } catch { size = Math.floor(size / 2); }
        }
        try { localStorage.setItem('gek_signed_out_v1', '{}'); return 'nothing'; } catch (err) { return err.name; }
      })()`);
      assert.equal(refusedBy, 'QuotaExceededError', 'the browser itself refuses one more note');
      const { session } = await kept();
      await doneWith(`(path) => /${ATTEMPT}/.test(path) ? 'before' : null`);
      assert.deepEqual(await place(), { left: session }, 'the note is where every window sees it');
      await loadWith(plan);
      await page.waitFor(plan === OFFLINE ? '#signed-out-title' : '#who-title');
      assert.deepEqual([await page.text('#resume-offline'), await page.text('#page-warning')], [null, null]);
      if (plan === OFFLINE) { await page.eval('window.restart(() => null); true'); await page.click('#retry-online'); await page.waitFor('#who-title'); }
      assert.deepEqual([await studentStatus(), await kept()], [401, null]);
      await page.eval("localStorage.removeItem('filler'); true");
      await signIn();
      await savedOnce(work);
      await page.click('#student-logout');
      await page.waitFor('#who-title');
    });
  }

  await step('C15 the server answers the sign-out with an error: the child is signed out here, and the server is told at the next start', async () => {
    await signIn();
    await page.eval(`(() => { const send = window.fetch; window.fetch = (...args) => String(args[0]).endsWith('${LOGOUT}') ? Promise.resolve(new Response('{"error":"broken"}', { status: 500 })) : send(...args); })(); true`);
    await page.click('#student-logout');
    await page.waitFor('#fatal-error');
    assert.doesNotMatch(await words(), /Adabelle/);
    assert.equal(await studentStatus(), 200);
    await page.reload();
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await kept(), await mark()], [401, null, null]);
  });

  await step('C15 after such an error the next child signs in in another window this one is not told of: "Try again" here asks for "Continue" first', async () => {
    await signIn();
    await page.eval(`(() => { const send = window.fetch; window.fetch = (...args) => String(args[0]).endsWith('${LOGOUT}') ? Promise.resolve(new Response('{"error":"broken"}', { status: 500 })) : send(...args); })(); true`);
    await page.click('#student-logout');
    await page.waitFor('#fatal-error');
    const fresh = await signInElsewhere(1);
    await page.click('#app button');
    await page.waitFor('#someone-else-title');
    assert.deepEqual([(await kept()).session, await studentStatus()], [fresh, 200]);
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', /Hello, Benedikt!/);
    await page.reload();
    await page.waitFor('#student-hello');
    await page.click('#student-logout');
    await page.waitFor('#who-title');
  });

  for (const [what, how] of [['is slow', 'before'], ['comes late', 'hold']]) {
    await step(`C12 nobody signed out here: while the first question of a starting page ${what}, the next child signs in in another window this one is not told of: "Continue" is asked first`, async () => {
      await signIn();
      await loadWith(`(path, count) => path === '/api/session' && count === 1 ? '${how}' : null`);
      await anAnswerIsHeld();
      const fresh = await signInElsewhere(1);
      await release();
      await page.waitFor('#someone-else-title');
      assert.deepEqual([(await kept()).session, await studentStatus()], [fresh, 200]);
      await page.click('#someone-else-continue');
      await page.waitForText('#student-hello', /Hello, Benedikt!/);
      await page.click('#student-logout');
      await page.waitFor('#who-title');
    });
  }

  for (const how of ['hold', 'lose']) {
    await step(`C9 this window sees the newer sign-in in storage late (as windows do); signing out (${how}) does not take it away`, async () => {
      await page.reload();
      await page.waitFor('#who-title');
      await signIn();
      await doneWith(`(path, count) => path === '${LOGOUT}' && count === 1 ? '${how}' : null`);
      // What this window reads of that place stays as it is now, until the page is loaded again.
      await page.eval(LATE_STORAGE);
      const fresh = await signInElsewhere(1);
      await release();
      await page.waitFor('#someone-else-title');
      await sleep(200);
      const seen = await other.eval("JSON.parse(localStorage.getItem('gek_identity_v1'))");
      assert.deepEqual([seen?.session, await studentStatus()], [fresh, 200]);
      await page.reload();
      await page.waitForText('#student-hello', /Hello, Benedikt!/);
      await page.click('#student-logout');
      await page.waitFor('#who-title');
    });
  }

  // From here on this window is told of what other windows store, as usual.
  await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: unheard.identifier });
  for (const [how, leave] of [
    ['', async () => { await signIn(); const work = await homeWithWaiting(); await doneWith("(path) => path === '/api/session' ? 'before' : null"); return { ...work, sent: 1 }; }],
    ['a reload on the way, and ', async () => { const work = await reloadOnTheWay("(path) => path === '/api/session' ? 'before' : null"); await anAnswerIsHeld(); return { ...work, sent: 0 }; }],
  ]) {
    for (const [who, child] of [['the next child', 1], ['the same child', 0]]) {
      await step(`C14 ${how}the server knows of ${who}'s new sign-in before the other window has stored it: "Continue" is asked first, and nothing is stored or sent`, async () => {
        await page.reload();
        await page.waitFor('#who-title');
        const work = await leave();
        const fresh = await signInElsewhere(child, { store: false });
        await release();
        await page.waitFor('#someone-else-title');
        await sleep(300);
        assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going/);
        assert.deepEqual([await kept(), await studentStatus(), await answers(work)], [null, 200, work.before + work.sent]);
        await other.eval('window.store(); true');
        await sleep(200);
        assert.equal((await kept()).session, fresh);
        await page.click('#someone-else-continue');
        await page.waitForText('#student-hello', child ? /Hello, Benedikt!/ : /Hello, Adabelle!/);
        await page.click('#student-logout');
        await page.waitFor('#who-title');
        if (child) { await signIn(); await savedOnce(work); await page.click('#student-logout'); await page.waitFor('#who-title'); } else await savedOnce(work);
        assert.deepEqual(page.problems, []);
      });
    }
  }

  const HELLO = [/Hello, Adabelle!/, /Hello, Benedikt!/];
  const WHO = [['the next child', 1], ['the same child', 0]];
  const leaveAgain = async () => { await page.click('#student-logout'); await page.waitFor('#who-title'); };
  for (const [who, child] of WHO) {
    for (const [when, first] of [['while this window asks for "Continue"', false], ['while this window is already at the grown-ups\' page', true]]) {
      await step(`C9 ${who} signs in in another window before "I'm done" is over, ${when}: Back and Forward do not go past "Continue"`, async () => {
        await page.reload();
        await signIn();
        const work = await homeWithWaiting();
        await doneWith(`(path, count) => path === '${LOGOUT}' && count === 1 ? 'hold' : null`);
        if (first) await page.hash('#/parent');
        const fresh = await signInElsewhere(child);
        if (!first) await page.waitFor('#someone-else-title');
        await release();
        await sleep(200);
        if (!first) { await page.hash('#/parent'); await page.waitFor('#parent-signin'); }
        await page.eval('history.back(); true');
        await page.waitFor('#someone-else-title');
        await page.eval('history.forward(); true');
        await page.waitFor('#parent-signin');
        await page.eval('history.back(); true');
        await page.waitFor('#someone-else-title');
        await sleep(200);
        assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going/);
        assert.deepEqual([(await kept()).session, await studentStatus(), await answers(work)], [fresh, 200, work.before + 1]);
        await page.click('#someone-else-continue');
        await page.waitForText('#student-hello', HELLO[child]);
        await leaveAgain();
      });
    }
    for (const [order, early] of [['before', true], ['after', false]]) {
      await step(`C14 "Continue" is pressed here ${order} the window where ${who} signs in has its answer: that window opens too, and asks nothing`, async () => {
        await page.reload();
        await signIn();
        await doneWith("(path) => path === '/api/session' ? 'before' : null");
        const tab = await signingIn(child);
        await release();
        await page.waitFor('#someone-else-title');
        const here = async () => { await page.click('#someone-else-continue'); await page.waitForText('#student-hello', HELLO[child]); };
        const there = async () => { await tab.eval('window.restart(() => null); window.held.splice(0).forEach((go) => go()); true'); await tab.waitForText('#student-hello', HELLO[child]); };
        for (const go of early ? [here, there] : [there, here]) { await go(); await sleep(200); }
        for (const one of [page, tab]) assert.deepEqual([await one.text('#someone-else-title'), HELLO[child].test(await one.text('#student-hello'))], [null, true]);
        await tab.send('Page.close').catch(() => {});
        await leaveAgain();
      });
    }
    await step(`C9 the late answer "nobody is signed in", in a window that sees storage late, leaves the new sign-in of ${who} alone`, async () => {
      await page.reload();
      await signIn();
      await doneWith("(path) => path === '/api/session' ? 'hold' : null");
      await page.eval(LATE_STORAGE);
      const fresh = await signInElsewhere(child);
      await release();
      await page.waitFor('#who-title');
      await sleep(200);
      assert.deepEqual([(await other.eval("JSON.parse(localStorage.getItem('gek_identity_v1'))"))?.session, await studentStatus()], [fresh, 200]);
      await page.reload();
      await page.waitForText('#student-hello', HELLO[child]);
      await leaveAgain();
    });
  }

  await step('C9 the same child signs in again in another window while "I\'m done" waits: this window asks for "Continue" at once', async () => {
    await page.reload();
    await signIn();
    await doneWith(`(path, count) => path === '${LOGOUT}' && count === 1 ? 'hold' : null`);
    const fresh = await signInElsewhere(0, { store: false });
    // Written over the note in one go, so that this window never sees the place empty.
    await other.eval(`import('./js/identity.js').then((id) => id.setIdentity(${JSON.stringify({ family: f.familyId, child: f.children[0] })}) && true)`);
    await page.waitFor('#someone-else-title');
    await other.eval('window.store(); true');
    await release();
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', HELLO[0]);
    assert.equal((await kept()).session, fresh);
    // A note about a sign-in that is not shown here is no news to this page.
    for (const change of ["localStorage.setItem('gek_signed_out_v1', JSON.stringify({ session: 'somebody-else' }))", "localStorage.removeItem('gek_signed_out_v1')"]) {
      await other.eval(`${change}; true`);
      await sleep(300);
      assert.deepEqual([await page.text('#someone-else-title'), HELLO[0].test(await page.text('#student-hello'))], [null, true]);
    }
    await leaveAgain();
  });

  // Finding CD-3R4: the answer to the pictures comes after the child went on in this window and left again.
  const REFUSE_PLACE = `(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, ...rest) { if (String(rest[0]).includes('"left"')) throw new Error('storage refused (test)'); return set.call(this, key, ...rest); }; return true; })()`;
  const letGo = (tab, plan = '() => null') => tab.eval(`window.restart(${plan}); window.held.splice(0).forEach((go) => go()); true`);
  for (const [who, child] of WHO) {
    for (const [how, { left, late, refused = false }] of Object.entries({
      'with no server, and that window has one': { left: 'offline', late: 'online' },
      'with no server for either window': { left: 'offline', late: 'offline' },
      'and the server ended it, and that window has no server': { left: 'online', late: 'offline' },
      'and the server ended it': { left: 'online', late: 'online' },
      'with no server, and only the second note could be written': { left: 'offline', late: 'online', refused: true },
      'and the server ended it, so that the second note is gone again, and that window has no server': { left: 'online', late: 'offline', refused: true },
    })) {
      await step(`C16 ${who} signs in in another window, goes on here and presses "I'm done" ${how}: the late answer to the pictures opens nothing`, async () => {
        await page.reload();
        await signIn();
        await doneWith("(path) => path === '/api/session' ? 'before' : null");
        const tab = await signingIn(child);
        await release();
        await page.waitFor('#someone-else-title');
        await page.click('#someone-else-continue');
        await page.waitForText('#student-hello', HELLO[child]);
        const { session } = await kept();
        const work = child ? null : await homeWithWaiting();
        if (refused) await page.eval(REFUSE_PLACE);
        await page.eval(`window.restart(${left === 'offline' ? "() => 'fail'" : '() => null'}); true`);
        await page.click('#student-logout');
        await page.waitFor(left === 'offline' ? '#signed-out-title' : '#who-title');
        const saved = work && await answers(work);
        assert.equal(await studentStatus(other), left === 'offline' ? 200 : 401);
        await sleep(200);
        await letGo(tab, late === 'offline' ? "() => 'fail'" : undefined);
        await tab.waitFor(late === 'offline' ? '#signed-out-title' : '#who-title');
        await sleep(300);
        assert.equal(await tab.text('#resume-offline'), null);
        assert.doesNotMatch(await tab.eval("document.querySelector('#student-hello')?.textContent ?? ''"), /Hello/);
        assert.equal(await kept(), null, 'that window remembers nobody');
        if (work) assert.equal(await answers(work), saved, 'and sends nothing');
        if (late === 'offline') { await tab.reload(); await tab.waitFor('#who-title'); }
        await page.reload();
        await page.waitFor('#who-title');
        assert.deepEqual([await studentStatus(), await kept()], [401, null], `${session} is over`);
        await tab.send('Page.close').catch(() => {});
        if (work) { await signIn(); await savedOnce(work); await leaveAgain(); }
        assert.deepEqual(page.problems, []);
      });
    }
  }

  await step('C16 the late answer to the pictures is about a sign-in that a newer one replaced, and that one was signed out of too: it opens nothing', async () => {
    await page.reload();
    const tab = await signingIn(0);
    const newer = await signInElsewhere(1);
    await other.eval(`import('./js/identity.js').then((id) => id.noteSignOut('${newer}'))`);
    await sleep(200);
    await letGo(tab);
    await tab.waitFor('#who-title');
    await sleep(200);
    assert.deepEqual([await studentStatus(), await kept()], [401, null]);
    await tab.send('Page.close').catch(() => {});
  });

  await step('C16 a window starts while a child signs in and leaves in another one it is not told of: the late answer to its first question opens nothing', async () => {
    await page.eval("localStorage.removeItem('gek_identity_v1'); true");
    await page.reload();
    await page.waitFor('#who-title');
    const fresh = await signInElsewhere(0, { store: false });
    await loadWith("(path, count) => path === '/api/session' && count === 1 ? 'hold' : null", "window.addEventListener('storage', (event) => event.stopImmediatePropagation(), true);");
    await anAnswerIsHeld();
    await other.eval(`window.store(); import('./js/identity.js').then((id) => id.noteSignOut('${fresh}'))`);
    await release();
    await page.waitFor('#who-title');
    await sleep(200);
    assert.deepEqual([await studentStatus(), await kept()], [401, null]);
  });

  // Finding CD-4R4: ending a child's sign-in, now or once more, is no news to a grown-up at work in another window.
  const grownUp = async (who) => {
    const [cookie, value] = who === 'parent' ? ['gek_s', f.parent.cookies.get('gek_s')] : ['gek_o', operator.cookies.get('gek_o')];
    await page.send('Network.setCookie', { name: cookie, value, url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    const tab = await browser.openPage(`the window of the ${who}`);
    await tab.goto(`${server.siteOrigin}/#/${who}`);
    await tab.waitFor(who === 'parent' ? '#child-name' : '#operator-title');
    if (who === 'parent') await tab.type('#child-name', 'Dorothea');
    await tab.eval("window.told = []; window.addEventListener('storage', (e) => { if (e.key === 'gek_signin_ended_v1' && e.newValue) window.told.push(e.newValue); }); document.querySelector('#app').firstElementChild.dataset.same = 'yes'; true");
    const undisturbed = async () => {
      await sleep(250);
      assert.equal(await tab.text('#signin-changed-title'), null);
      assert.equal(await tab.eval("Boolean(document.querySelector('[data-same=yes]'))"), true, 'the very same page');
      if (who === 'parent') assert.equal(await tab.eval("document.querySelector('#child-name').value"), 'Dorothea');
      const now = await tab.fetchStatus(server.apiOrigin, 'GET', '/api/session');
      assert.equal(JSON.parse(now.body)[who === 'parent' ? 'role' : 'operator'], who);
    };
    return { tab, undisturbed, told: () => tab.eval('window.told') };
  };
  for (const who of ['parent', 'operator']) {
    await step(`C17 a child signed out; the ${who} is at work in another window while the child's page starts again and again, also with a lost answer: that page and what was typed stay`, async () => {
      await page.reload();
      await signIn();
      const { session } = await kept();
      await leaveAgain();
      assert.equal((await place()).left, session);
      const { tab, undisturbed, told } = await grownUp(who);
      for (const plan of ['() => null', `(path) => path === '${LOGOUT}' ? 'fail' : null`, '() => null']) {
        await loadWith(plan);
        await page.waitFor(plan.includes('fail') ? '#signed-out-title' : '#who-title');
        assert.equal(await page.eval(`window.asked('${LOGOUT}')`), 1);
        await undisturbed();
      }
      assert.deepEqual(await told(), [session, session, session], 'only that one sign-in is spoken of');
      await tab.send('Page.close').catch(() => {});
    });
  }

  await step('C17 a child\'s page was still open when the parent signed in: "I\'m done" there leaves the parent\'s page and what was typed alone', async () => {
    await page.reload();
    await signIn();
    const { tab, undisturbed } = await grownUp('parent');
    await page.click('#student-logout');
    await page.waitFor('#who-title');
    await undisturbed();
    // A note without a name, from before sign-ins had one: it goes, and ends no parent's sign-in.
    await page.eval("localStorage.setItem('gek_identity_v1', JSON.stringify({ left: null })); true");
    await page.reload();
    await page.waitFor('#who-title');
    await undisturbed();
    assert.equal(await place(), null);
    await tab.send('Page.close').catch(() => {});
  });

  // Finding CD-4R5: what is kept of the child does not name the sign-in, and the page opened without a server.
  // "I'm done" there, with the server back, ends that child's sign-in or none.
  const UNNAMED = [['has no place for the name of the sign-in', ''], ['says that the sign-in has no name', ', session: null']];
  const SESSION = '/api/session';
  const unnamedHome = async (more = UNNAMED[1][1]) => {
    await page.reload();
    const work = await homeWithWaiting();
    const { session } = await kept();
    await page.eval(`(() => { const { family, child } = JSON.parse(localStorage.getItem('gek_identity_v1')); localStorage.setItem('gek_identity_v1', JSON.stringify({ family, child${more} })); return true; })()`);
    await loadWith(OFFLINE);
    await page.waitFor('#offline-title');
    await page.eval('window.restart(() => null); true');
    return { ...work, session };
  };
  const noNote = async () => assert.deepEqual([await place(), await mark()], [null, null]);
  for (const [what, more] of UNNAMED) {
    for (const who of ['parent', 'operator']) {
      await step(`C18 what is kept ${what}, and the ${who} is at work in another window: "I'm done" leaves that page and what was typed alone`, async () => {
        const work = await unnamedHome(more);
        const { tab, undisturbed, told } = await grownUp(who);
        await page.click('#student-logout');
        await page.waitFor('#who-title');
        await undisturbed();
        // The parent's sign-in took the place of the child's in this browser; the operator's stands beside it.
        assert.deepEqual([await page.eval(`window.asked('${LOGOUT}')`), await told()], who === 'parent' ? [0, []] : [1, [work.session]]);
        assert.equal(await studentStatus(), who === 'parent' ? 403 : 401);
        await noNote();
        await page.reload();
        await page.waitFor('#who-title');
        await undisturbed();
        await tab.send('Page.close').catch(() => {});
        await signIn();
        await savedOnce(work);
        await leaveAgain();
      });
    }
    await step(`C18 what is kept ${what}, and nobody else is there: "I'm done" sends the waiting answer, ends the child's sign-in and announces no other change`, async () => {
      const work = await unnamedHome(more);
      const signInValue = () => page.eval("localStorage.getItem('gek_signin_v1')");
      const before = await signInValue();
      await page.click('#student-logout');
      await page.waitFor('#who-title');
      assert.deepEqual([await studentStatus(), await page.eval(`window.asked('${LOGOUT}')`), await signInValue()], [401, 1, before]);
      await noNote();
      await savedOnce(work);
    });
  }

  // The last value: has the other window stored the new sign-in before this page goes on?
  for (const [when, plan, who, child, store] of [
    ['before the question who is here has left', `path === '${SESSION}' && count === 1 ? 'before'`, ...WHO[0], false],
    ['before the question who is here has left', `path === '${SESSION}' && count === 1 ? 'before'`, ...WHO[1], true],
    ...WHO.flatMap((one) => [
      ['before the answer who is here has come', `path === '${SESSION}' && count === 1 ? 'hold'`, ...one, false],
      ['while the last answer is on its way', `/${ATTEMPT}/.test(path) ? 'before'`, ...one, false],
    ]),
  ]) {
    await step(`C18 what is kept does not name the sign-in, and ${who} signs in in another window ${when}: that sign-in stays, and "Continue" is asked first`, async () => {
      const work = await unnamedHome();
      await doneWith(`(path, count) => ${plan} : null`);
      const fresh = await signInElsewhere(child, { store });
      await release();
      await page.waitFor('#someone-else-title');
      await sleep(300);
      assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going/);
      assert.equal(await studentStatus(), 200, 'the newer sign-in is not ended');
      await other.eval('window.store(); true');
      await sleep(200);
      await page.click('#someone-else-continue');
      await page.waitForText('#student-hello', HELLO[child]);
      assert.deepEqual([(await kept()).session, await studentStatus()], [fresh, 200]);
      if (child) { await leaveAgain(); await signIn(); }
      await savedOnce(work);
      await leaveAgain();
    });
  }

  await step('C18 what is kept does not name the sign-in, and the server is still gone: the child is signed out here, and the server is told when it is back', async () => {
    const work = await unnamedHome();
    await page.eval(`window.restart(${OFFLINE}); true`);
    await page.click('#student-logout');
    await page.waitFor('#signed-out-title');
    await staysClosed([OFFLINE]);
    await page.eval('window.restart(() => null); true');
    assert.equal(await studentStatus(), 200, 'the server does not know yet');
    await page.click('#retry-online');
    await page.waitFor('#who-title');
    assert.equal(await studentStatus(), 401);
    await noNote();
    await signIn();
    await savedOnce(work);
    await leaveAgain();
  });

  // What is lost of "I'm done" is told again by the page that comes next, or by one that starts after a reload. Someone has
  // signed in by then, and their window has not stored it yet.
  const loseOnce = (path) => `(path, count) => path === '${path}' && count === 1 ? 'lose' : null`;
  for (const [what, path, children] of [['the sign-out', LOGOUT, WHO], ['the question who is here', SESSION, [WHO[0]]]]) {
    for (const [who, child] of children) {
      for (const reloaded of [false, true]) {
        await step(`C18 what is kept does not name the sign-in, ${what} is lost, and ${who} signed in meanwhile in a window that has not stored it${reloaded ? '; this page is loaded again' : ''}: that sign-in stays`, async () => {
          const work = await unnamedHome();
          await doneWith(loseOnce(path));
          const fresh = await signInElsewhere(child, { store: false });
          if (reloaded) await page.reload(); else await release();
          await page.waitFor('#someone-else-title');
          await sleep(300);
          assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going/);
          assert.equal(await studentStatus(), 200, 'the newer sign-in is not ended');
          await other.eval('window.store(); true');
          await sleep(200);
          await page.click('#someone-else-continue');
          await page.waitForText('#student-hello', HELLO[child]);
          // The waiting answer can show this page the other child first; then the note goes only now.
          assert.deepEqual([(await kept()).session, await mark()], [fresh, null]);
          if (child) { await leaveAgain(); await signIn(); }
          await savedOnce(work);
          await leaveAgain();
        });
      }
    }
  }

  for (const reloaded of [false, true]) {
    await step(`C18 the question is lost, the next page finds the name but its sign-out is lost too, and the same child signs in again: ${reloaded ? 'loading the page again' : '"Try again"'} ends only the old one`, async () => {
      const work = await unnamedHome();
      await page.eval(`window.restart((path, count) => (path === '${SESSION}' && count === 1) || path === '${LOGOUT}' ? 'fail' : null); true`);
      await page.click('#student-logout');
      await page.waitFor('#signed-out-title');
      const fresh = await signInElsewhere(0, { store: false });
      await page.eval('window.restart(() => null); true');
      if (reloaded) await page.reload(); else await page.click('#retry-online');
      await page.waitFor('#someone-else-title');
      await sleep(300);
      assert.equal(await studentStatus(), 200, 'the newer sign-in is not ended');
      await noNote();
      await other.eval('window.store(); true');
      await sleep(200);
      await page.click('#someone-else-continue');
      await page.waitForText('#student-hello', HELLO[0]);
      assert.equal((await kept()).session, fresh);
      await savedOnce(work);
      await leaveAgain();
    });
  }

  await step('C18 the same child signs in again before the server could be asked at all: only here that one is ended too; the waiting answer is saved once', async () => {
    const work = await unnamedHome();
    await doneWith(loseOnce(SESSION));
    await signInElsewhere(0, { store: false });
    await release();
    await page.waitFor('#who-title');
    assert.equal(await studentStatus(), 401);
    await signIn();
    await savedOnce(work);
    await leaveAgain();
  });

  await step('C18 the name that was found can be noted nowhere, the sign-out is lost, and the same child signed in meanwhile: this page still knows which one to end', async () => {
    const work = await unnamedHome();
    await page.eval(`window.restart(${loseOnce(LOGOUT)}); ${refusing('the note', 'the window note')} true`);
    await page.click('#student-logout');
    await anAnswerIsHeld();
    const fresh = await signInElsewhere(0, { store: false });
    await release();
    await page.waitFor('#someone-else-title');
    await sleep(300);
    assert.equal(await studentStatus(), 200, 'the newer sign-in is not ended');
    await page.eval('window.mend(); true');
    await other.eval('window.store(); true');
    await sleep(200);
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', HELLO[0]);
    assert.equal((await kept()).session, fresh);
    await savedOnce(work);
    await leaveAgain();
  });

  await step('C18 nothing can be noted, and the next child signed in meanwhile in a window that has not stored it: this child\'s sign-in is over, and the page does not come back', async () => {
    const work = await unnamedHome();
    await refuseNote(`(path, count) => path === '${SESSION}' && count === 1 ? 'before' : null`);
    await page.click('#student-logout');
    await anAnswerIsHeld();
    const fresh = await signInElsewhere(1, { store: false });
    await release();
    await page.waitFor('#someone-else-title');
    await sleep(300);
    assert.doesNotMatch(await words(), /Hello|Adabelle|Benedikt|Keep going|did not work/);
    assert.equal(await place(), null, 'nothing is left of this child to keep going with when the server is away');
    assert.equal(await studentStatus(), 200, 'the newer sign-in is not ended');
    await page.eval('window.mend(); true');
    await other.eval('window.store(); true');
    await sleep(200);
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', HELLO[1]);
    assert.equal((await kept()).session, fresh);
    await leaveAgain();
    await signIn();
    await savedOnce(work);
    await leaveAgain();
  });

  await step('C18 nothing can be noted and only the sign-out is lost: the page comes back and stays, also when it is drawn again', async () => {
    await unnamedHome();
    await refuseNote(`(path, count) => path === '${LOGOUT}' && count === 1 ? 'fail' : null`);
    await page.click('#student-logout');
    await page.waitForText('#home-error', /Signing out did not work/);
    await page.eval('window.mend(); true');
    await page.click('#retry-online');
    await page.waitForText('#student-hello', HELLO[0]);
    assert.equal(await studentStatus(), 200);
    await leaveAgain();
    assert.equal(await studentStatus(), 401);
  });

  await step('C18 the place of the child cannot be changed, and the sign-out is lost: the note with the name keeps that child closed, also offline', async () => {
    const work = await unnamedHome();
    const refused = refusing('removing', 'writing');
    await page.eval(`window.restart((path) => path === '${LOGOUT}' ? 'fail' : null); ${refused} true`);
    await page.click('#student-logout');
    await page.waitFor('#signed-out-title');
    assert.deepEqual([(await place()).session ?? null, JSON.parse(await mark()).session], [null, work.session]);
    // The note with the name is about the child kept here without one, so nothing is open and there is nothing to warn of.
    assert.equal(await page.text('#page-warning'), null);
    await staysClosed([OFFLINE], refused);
    await page.reload();
    await page.waitFor('#who-title');
    assert.equal(await studentStatus(), 401);
    await noNote();
    await savedOnce(work);
  });

  await step('C18 only the question who is here is lost: the page that comes next asks again and ends the child\'s sign-in', async () => {
    const work = await unnamedHome();
    await page.eval(`window.restart((path, count) => path === '${SESSION}' && count === 1 ? 'fail' : null); true`);
    await page.click('#student-logout');
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await page.eval(`window.asked('${LOGOUT}')`)], [401, 1]);
    await noNote();
    await savedOnce(work);
  });

  await step('C18 the question is lost and nothing can be noted: the page comes back and says so', async () => {
    await unnamedHome();
    await refuseNote(OFFLINE);
    await page.click('#student-logout');
    await page.waitForText('#home-error', /Signing out did not work/);
    await page.eval('window.mend(); window.restart(() => null); true');
    assert.equal(await studentStatus(), 200);
    await leaveAgain();
    assert.equal(await studentStatus(), 401);
    await noNote();
  });

  await step('C18 the page was told of a change while it asked who is here: the child is still signed out', async () => {
    await unnamedHome();
    await doneWith(`(path, count) => path === '${SESSION}' && count === 1 ? 'hold' : null`);
    await page.eval("window.dispatchEvent(new StorageEvent('storage', { key: 'gek_signed_out_v1' })); true");
    await page.waitFor('#someone-else-title');
    await release();
    for (let i = 0; i < 100 && await studentStatus() !== 401; i += 1) await sleep(30);
    assert.equal(await studentStatus(), 401);
    await page.click('#someone-else-continue');
    await page.waitFor('#who-title');
    await noNote();
  });

  await step('C14 another child signs in in a third window while the answer to a sign-in is awaited: that window asks for "Continue"', async () => {
    const tab = await signingIn(0);
    await signInElsewhere(1);
    await tab.eval('window.restart(() => null); window.held.splice(0).forEach((go) => go()); true');
    await tab.waitFor('#someone-else-title');
    await tab.click('#someone-else-continue');
    await tab.waitForText('#student-hello', HELLO[1]);
    await tab.click('#student-logout');
    await tab.waitFor('#who-title');
    await tab.send('Page.close').catch(() => {});
  });

  await step('C9 a sign-in that ended elsewhere and is still kept here: the late answer "nobody is signed in" closes it, and not the newer one', async () => {
    await page.reload();
    await signIn();
    const was = await kept();
    await other.eval(`fetch('${server.apiOrigin}/api/logout', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' }).then(() => true)`);
    for (const newer of [false, true]) {
      await page.eval(`localStorage.setItem('gek_identity_v1', ${JSON.stringify(JSON.stringify(was))}); true`);
      await loadWith("(path, count) => path === '/api/session' && count === 1 ? 'hold' : null", "window.addEventListener('storage', (event) => event.stopImmediatePropagation());");
      await anAnswerIsHeld();
      await page.eval(LATE_STORAGE);
      const fresh = newer ? await signInElsewhere(1) : null;
      await release();
      await page.waitFor('#who-title');
      if (newer) assert.equal((await other.eval("JSON.parse(localStorage.getItem('gek_identity_v1'))")).session, fresh);
      await loadWith(OFFLINE);
      await page.waitFor(newer ? '#someone-else-title' : '#signed-out-title');
      assert.equal(await page.text('#resume-offline'), null);
      await page.reload();
      if (!newer) await page.waitFor('#who-title');
    }
    await page.waitForText('#student-hello', HELLO[1]);
    await leaveAgain();
  });

  console.log(`\nChild's sign-out browser check passed: ${steps.length} steps in ${browser.version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nChild's sign-out browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
