#!/usr/bin/env node
// Browser check: a parent is signed out after a time without use (docs/PARENT_IDLE_SIGN_OUT.md,
// checks I8 to I16), in real Chrome, with the real 15 minutes.
//
// Nothing waits 15 minutes. The server's clock is moved by its test control, and each page's clock
// by the same amount; the page's timers are then behind, exactly as after sleep, and the page looks
// at the time again when it gets the focus. The last step runs on timers alone, with a short limit.
// Keys, presses and the wheel are sent as real input, not made by a script in the page.
//
//   node tests/browser/parent-idle.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { LESSON, lessonRoot, versioned } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
let browser;
let failed = false;
const cleanup = [];

// Installed before any page script. sessionStorage belongs to one tab, so each tab has its own:
//   skew     how far this page's clock is moved on
//   hold     replies to requests matching this are kept back until release()
//   offline  requests matching this fail as if there were no connection
//   blind    this tab can neither read nor write what the tabs share, and hears no other tab
const INSTALL = `(() => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + Number(sessionStorage.getItem('skew') || 0);
  const original = window.fetch.bind(window);
  const state = { sent: [], waiting: [] };
  state.release = () => { const all = state.waiting; state.waiting = []; for (const go of all) go(); return all.length; };
  window.net = state;
  const matches = (key, url) => { const text = sessionStorage.getItem(key); return Boolean(text) && new RegExp(text).test(url); };
  window.fetch = async (...args) => {
    const url = String(args[0]);
    state.sent.push((args[1]?.method ?? 'GET') + ' ' + new URL(url).pathname);
    if (matches('offline', url)) throw new TypeError('no connection (test)');
    const reply = await original(...args);
    if (matches('hold', url)) await new Promise((go) => { state.waiting.push(go); });
    return reply;
  };
  const blind = (key) => /^gek_parent_/.test(key) && sessionStorage.getItem('blind');
  for (const name of ['getItem', 'setItem']) {
    const was = Storage.prototype[name];
    Storage.prototype[name] = function (key, ...rest) { if (this === localStorage && blind(key)) throw new Error('storage refused (test)'); return was.call(this, key, ...rest); };
  }
  window.addEventListener('storage', (event) => { if (sessionStorage.getItem('blind')) event.stopImmediatePropagation(); }, true);
})();`;

/** Real input on a page. */
function hands(page) {
  const mouse = (type, x, y, more = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, ...more });
  const middleOf = (selector) => page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, Math.min(r.y + r.height / 2, innerHeight - 5)]; })()`);
  const press = async (x, y) => { await mouse('mousePressed', x, y, { button: 'left', clickCount: 1 }); await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 }); await sleep(60); };
  return {
    pressOn: async (selector) => press(...await middleOf(selector)),
    pressAt: press,
    move: (x, y) => mouse('mouseMoved', x, y),
    wheelOn: async (selector) => { const [x, y] = await middleOf(selector); await mouse('mouseWheel', x, y, { deltaX: 0, deltaY: 120 }); await sleep(150); },
    key: async (key, { code = key, keyCode, text, repeat = false } = {}) => {
      await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: keyCode, text, autoRepeat: repeat });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode });
      await sleep(40);
    },
  };
}
const SHIFT = { code: 'ShiftLeft', keyCode: 16 };
const ENTER = { keyCode: 13, text: '\r' };
const ESCAPE = { keyCode: 27 };
const TAB = { keyCode: 9 };

const lessons = lessonRoot(versioned(1));
cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const server = await runServer({ env: { GEK_TEST_LESSON_DIR: lessons } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const shared = await context();
  const home = await openPage('home', shared);
  await home.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
  const mine = hands(home);
  // The second tab of the same browser is opened once the family exists: with it already open, Chrome refuses the first tab's passkey.
  const tabs = [home];
  let other;
  let theirs;

  let skew = 0;
  let signedInAt = 0;
  const flag = (page, key, value) => page.eval(`sessionStorage.${value === null ? `removeItem('${key}')` : `setItem('${key}', ${JSON.stringify(value)})`}; true`);
  /** Move the server's clock and both pages' clocks to `ms` after the last sign-in. */
  const clockTo = async (ms) => {
    skew = signedInAt + ms;
    server.setControl({ clockOffsetMs: skew });
    for (const page of tabs) await flag(page, 'skew', String(skew));
  };
  const look = async (...pages) => { for (const page of pages.length ? pages : [home]) await page.eval("window.dispatchEvent(new Event('focus')); true"); await sleep(60); };
  const at = async (ms, ...pages) => { await clockTo(ms); await look(...pages); };
  const sent = (page, what = 'POST /api/parent/active') => page.eval(`window.net.sent.filter((s) => s === ${JSON.stringify(what)}).length`);
  const everythingSent = (page) => page.eval('window.net.sent.length');
  const has = (page, selector) => page.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const focused = (page) => page.eval('document.activeElement?.id ?? null');
  const asParent = async (page) => { const r = await page.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me'); return r.status === 200 ? JSON.parse(r.body).children.map((k) => k.displayName) : r.status; };
  const sessionOf = async (page) => JSON.parse((await page.fetchStatus(server.apiOrigin, 'GET', '/api/session')).body);
  const draw = async (page, hash = '#/parent') => { await page.goto(`${server.siteOrigin}/${hash}`); await page.reload(); };
  const ended = async (page) => { await page.waitFor('#idle-ended-title'); assert.equal(await has(page, '#dashboard-title, #idle-warning'), false); };

  /** A fresh sign-in in the first tab, at a time of its own, with nothing held or refused. */
  const signedIn = async () => {
    for (const page of tabs) for (const key of ['hold', 'offline', 'blind']) await flag(page, key, null);
    await other.goto(`${server.siteOrigin}/#/signup`);   // a screen with nothing to watch
    await home.fetchStatus(server.apiOrigin, 'POST', '/api/logout', {});
    signedInAt = skew + 20 * MINUTE;
    await clockTo(0);
    await draw(home);
    await home.send('Page.bringToFront');
    await home.click('#parent-signin');
    await home.waitFor('#dashboard-title');
    assert.equal(await has(home, '#idle-warning'), false);
  };

  await step('set up: a family, a child, and a released lesson', async () => {
    await operatorOpensSignup(operator, server);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await operator.reload();
    await operator.click('#lessons-list .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
    other = await openPage('other', shared);
    await other.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
    theirs = hands(other);
    tabs.push(other);
    await other.goto(`${server.siteOrigin}/#/parent`);
  });

  await step('I8 the warning comes in the last minute; only its own buttons answer it; Stay signed in keeps the screen and what was typed', async () => {
    await signedIn();
    await home.type('#child-name', 'Half a na');
    await home.eval("document.querySelector('#child-name').focus(); true");
    await at(14 * MINUTE - 5 * SECOND);
    assert.equal(await has(home, '#idle-warning'), false, 'not before the last minute');
    await at(14 * MINUTE + 10 * SECOND);
    await home.waitFor('#idle-warning[open]');
    await home.click('#idle-stay');
    assert.equal(await sent(home), 0, 'a press in the first moment was meant for something else');
    await home.shot('idle-warning');
    assert.equal(await home.text('#idle-title'), 'Are you still there?');
    assert.match(await home.text('#idle-text'), /signed out in (49|50) seconds/);
    assert.equal(await focused(home), 'idle-title', 'the focus is on no button');
    await sleep(600);
    await mine.key('Enter', ENTER);
    await mine.key('Enter', { ...ENTER, repeat: true });
    await mine.key(' ', { code: 'Space', keyCode: 32, text: ' ' });
    await mine.key('Escape', ESCAPE);
    await mine.key('Escape', ESCAPE);
    await mine.key('Escape', ESCAPE);
    await mine.pressAt(5, 400);
    await mine.wheelOn('#idle-text');
    assert.deepEqual([await has(home, '#idle-warning[open]'), await sent(home)], [true, 0], 'nothing but a button answers it');
    await mine.pressOn('#idle-stay');
    await home.waitFor('#idle-warning', { gone: true });
    assert.equal(await sent(home), 1);
    assert.deepEqual([await home.eval("document.querySelector('#child-name').value"), await focused(home)], ['Half a na', 'child-name']);
    assert.ok((await sessionOf(home)).idle.leftMs > 14.9 * MINUTE);
    await at(20 * MINUTE);
    assert.equal(await has(home, '#idle-warning'), false);
    assert.deepEqual(home.problems, []);
  });

  await step('I8 Sign out now signs out; when the 8 hours are what runs out, no Stay is offered', async () => {
    await signedIn();
    const { sessionId } = await sessionOf(home);
    await draw(home, '#/');   // a page that does not watch, for the hours the test tells the server about by itself
    for (let t = 0; t < 8 * HOUR; t += 14 * MINUTE) {
      await clockTo(t);
      assert.equal((await home.fetchStatus(server.apiOrigin, 'POST', '/api/parent/active', { session: sessionId })).status, 200);
    }
    await clockTo(8 * HOUR - 40 * SECOND);
    assert.equal((await home.fetchStatus(server.apiOrigin, 'POST', '/api/parent/active', { session: sessionId })).status, 200);
    await draw(home);
    await home.waitFor('#idle-warning[open]');
    assert.match(await home.text('#idle-text'), /as long as one sign-in lasts.*(39|40|38) seconds/);
    assert.equal(await has(home, '#idle-stay'), false);
    await sleep(600);
    await mine.pressOn('#idle-leave');
    await home.waitFor('#parent-signin');
    assert.deepEqual([await has(home, '#idle-warning'), await asParent(home)], [false, 401]);
  });

  await step('I9 at the limit the screen is cleared and says why, the page sends nothing, and the server refuses the old sign-in', async () => {
    await signedIn();
    await home.type('#child-name', 'Half a na');
    const before = await everythingSent(home);
    await at(15 * MINUTE);
    await ended(home);
    assert.equal(await everythingSent(home), before, 'nothing was sent');
    assert.doesNotMatch(await home.eval('document.body.innerText'), /Adabelle|Half a na/);
    assert.equal(await focused(home), 'idle-ended-title');
    assert.equal(await has(home, '#idle-ended-code'), false);
    await home.shot('idle-ended');
    assert.equal(await asParent(home), 401);
    await home.click('#idle-ended-signin');
    await home.waitFor('#parent-signin');
  });

  await step('I9 the time is counted from when a request was sent, however late its reply', async () => {
    await signedIn();
    await flag(home, 'hold', '/api/session$');
    await home.send('Page.reload');
    for (let i = 0; i < 100 && (await home.eval('window.net?.waiting.length ?? 0')) === 0; i += 1) await sleep(30);
    await clockTo(10 * MINUTE);
    await flag(home, 'hold', null);
    assert.equal(await home.eval('window.net.release()'), 1);
    await home.waitFor('#dashboard-title');
    await at(14 * MINUTE + 20 * SECOND);
    assert.equal(await has(home, '#idle-warning[open]'), true);
  });

  await step('use is told at once and then once a minute; moving the mouse, a held key and a script\'s press are not use', async () => {
    await signedIn();
    await clockTo(5 * MINUTE);
    await mine.move(300, 300);
    await mine.move(400, 350);
    await mine.key('Shift', { ...SHIFT, repeat: true });
    await home.eval("document.querySelector('h1').click(); true");
    await home.eval('window.scrollTo(0, 400); true');
    await sleep(150);
    assert.equal(await sent(home), 0);
    await mine.key('Shift', SHIFT);
    await sleep(150);
    assert.equal(await sent(home), 1);
    await clockTo(5 * MINUTE + 20 * SECOND);
    await mine.key('Shift', SHIFT);
    await mine.pressAt(20, 500);
    await look();
    assert.equal(await sent(home), 1, 'within the minute it waits');
    await at(6 * MINUTE + 1 * SECOND);
    assert.equal(await sent(home), 2, 'and is told when the minute is over');
    assert.ok((await sessionOf(home)).idle.leftMs > 14.9 * MINUTE);
    await at(20 * MINUTE);
    assert.equal(await has(home, '#idle-warning'), false);
  });

  await step('I10 two tabs: use in one closes the warning in the other; at the limit both are cleared', async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await at(14 * MINUTE + 15 * SECOND, home, other);
    assert.deepEqual([await has(home, '#idle-warning[open]'), await has(other, '#idle-warning[open]')], [true, true]);
    await sleep(600);
    await other.send('Page.bringToFront');
    await theirs.pressOn('#idle-stay');
    await other.waitFor('#idle-warning', { gone: true });
    await home.waitFor('#idle-warning', { gone: true });
    await at(28 * MINUTE, home, other);
    assert.deepEqual([await has(home, '#idle-warning'), await has(other, '#idle-warning')], [false, false]);
    await at(29 * MINUTE + 16 * SECOND, home, other);
    await ended(home);
    await ended(other);
  });

  await step('I10 a tab that cannot see the other\'s use clears only itself, and its button leads straight back in', async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await flag(home, 'blind', '1');
    await clockTo(10 * MINUTE);
    await other.send('Page.bringToFront');
    await theirs.key('Shift', SHIFT);
    await sleep(150);
    assert.equal(await sent(other), 1);
    await at(15 * MINUTE + 1 * SECOND, home, other);
    await ended(home);
    assert.equal(await has(other, '#dashboard-title'), true);
    assert.equal(await has(other, '#idle-warning'), false);
    assert.deepEqual(await asParent(other), ['Adabelle'], 'the busy tab is still signed in');
    await home.click('#idle-ended-signin');
    await home.waitFor('#dashboard-title');
  });

  await step('I10 a parent of another family who signed in meanwhile is not disturbed', async () => {
    await signedIn();
    await flag(home, 'blind', '1');
    await clockTo(12 * MINUTE);
    await draw(other);
    await other.click('#parent-logout');
    await other.waitFor('#parent-signin');
    await other.goto(`${server.siteOrigin}/#/signup`);
    await other.send('Page.bringToFront');
    await other.click('#signup-submit');
    await other.click('#recovery-saved');
    await other.click('#recovery-continue');
    await other.waitFor('#no-children');
    await other.type('#child-name', 'Cecily');
    await other.click('#add-child');
    await other.waitForText('#dash-student-name', /^Cecily$/);
    await at(15 * MINUTE, home, other);
    await ended(home);
    assert.deepEqual([await asParent(other), await has(other, '#dashboard-title'), await has(other, '#idle-warning')], [['Cecily'], true, false]);
  });

  await step('I11 after sleep the first press finds the parent signed out and does not act; use from before the sleep is not sent', async () => {
    await signedIn();
    await mine.key('Shift', SHIFT);
    await sleep(100);
    await mine.key('Shift', SHIFT);
    assert.equal(await sent(home), 1, 'the second is waiting');
    await at(6 * MINUTE);
    assert.equal(await sent(home), 1, 'a wait that the sleep made too long is dropped');
    await home.type('#child-name', 'Dorothea');
    await mine.key('Shift', SHIFT);
    await sleep(100);
    await mine.key('Shift', SHIFT);
    const before = await everythingSent(home);
    await clockTo(40 * MINUTE);
    assert.equal(await has(home, '#dashboard-title'), true, 'nothing has told the page yet');
    await mine.pressOn('#add-child');
    await ended(home);
    await sleep(150);
    assert.equal(await everythingSent(home), before, 'the press added no child and sent nothing');
  });

  await step('I12 without a connection Stay signed in says that it failed and the box stays; at the limit the screen is cleared', async () => {
    await signedIn();
    await at(14 * MINUTE + 5 * SECOND);
    await flag(home, 'offline', '/api/');
    await sleep(600);
    await mine.pressOn('#idle-stay');
    await home.waitForText('#idle-error', /Cannot reach the server/);
    assert.equal(await has(home, '#idle-warning[open]'), true);
    await at(15 * MINUTE);
    await ended(home);
  });

  await step('I21 the server lengthened the sign-in but its answer was lost: the cleared screen is a lock, for the button and for a reload', async () => {
    for (const wayBack of ['the button', 'a reload']) {
      await signedIn();
      await clockTo(10 * MINUTE);
      await flag(home, 'hold', '/api/parent/active');
      await mine.key('Shift', SHIFT);
      await sleep(150);
      assert.equal(await home.eval('window.net.waiting.length'), 1);
      await at(15 * MINUTE);
      await ended(home);
      assert.deepEqual(await asParent(home), ['Adabelle'], 'the server still holds it');
      await flag(home, 'hold', null);
      if (wayBack === 'the button') await home.click('#idle-ended-signin'); else await draw(home);
      await home.waitFor('#parent-signin');
      assert.equal(await asParent(home), 401, wayBack);
    }
  });

  await step('I22 one tab is cleared while the server is answering the other\'s use: the busy tab is not signed out, by its reload or by the first tab\'s button', async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await clockTo(13 * MINUTE);
    await flag(other, 'hold', '/api/parent/active');
    await other.send('Page.bringToFront');
    await theirs.key('Shift', SHIFT);
    await sleep(150);
    assert.equal(await other.eval('window.net.waiting.length'), 1);
    await clockTo(15 * MINUTE + 1 * SECOND);
    await home.eval("window.dispatchEvent(new Event('pageshow')); true");
    await ended(home);
    await flag(other, 'hold', null);
    await other.eval('window.net.release()');
    await sleep(150);
    await look(other);
    assert.equal(await has(other, '#dashboard-title'), true);
    await draw(other);
    await other.waitFor('#dashboard-title');
    assert.deepEqual(await asParent(other), ['Adabelle']);
    await home.click('#idle-ended-signin');
    await home.waitFor('#dashboard-title');
    assert.deepEqual(await asParent(other), ['Adabelle']);
  });

  await step('I23 storage refused and an answer lost: the screen is cleared, and the way back lasts until the server\'s limit and no longer', async () => {
    for (const [minute, role] of [[24, 'parent'], [25, null]]) {
      await signedIn();
      await flag(home, 'blind', '1');
      await clockTo(10 * MINUTE);
      await flag(home, 'hold', '/api/parent/active');
      await mine.key('Shift', SHIFT);
      await sleep(150);
      assert.equal(await home.eval('window.net.waiting.length'), 1);
      await at(15 * MINUTE);
      await ended(home);
      await flag(home, 'hold', null);
      await clockTo(minute * MINUTE + 1 * SECOND);
      await home.click('#idle-ended-signin');
      await home.waitFor(role ? '#dashboard-title' : '#parent-signin');
      assert.equal((await sessionOf(home)).role, role);
    }
  });

  await step('I13 a reply that comes after the limit draws nothing', async () => {
    await signedIn();
    await flag(home, 'hold', '/api/parent/(me|library|curriculum|learning)');
    await home.eval("location.hash = '#/parent?again'; true");
    for (let i = 0; i < 100 && (await home.eval('window.net.waiting.length')) === 0; i += 1) await sleep(30);
    await at(15 * MINUTE);
    await ended(home);
    await flag(home, 'hold', null);
    assert.ok(await home.eval('window.net.release()') > 0);
    await sleep(400);
    await ended(home);
  });

  await step('I14 presses on a child\'s page do not keep the parent signed in, and a child\'s own screen is not interrupted', async () => {
    await signedIn();
    await draw(home, '#/');
    await home.waitFor('#picture-title');
    await clockTo(8 * MINUTE);
    await mine.pressOn('#picture-title');
    await mine.key('Shift', SHIFT);
    await sleep(150);
    assert.equal(await sent(home), 0);
    await at(14 * MINUTE + 30 * SECOND);
    assert.equal(await has(home, '#idle-warning'), false);
    await at(15 * MINUTE);
    assert.deepEqual([await has(home, '#picture-title'), await asParent(home)], [true, 401]);
    await home.tapPictures(PICTURES);
    await home.waitForText('#student-hello', /Hello, Adabelle!/);
    await at(60 * MINUTE);
    assert.deepEqual([await has(home, '#student-hello'), await has(home, '#idle-warning')], [true, false]);
    assert.equal((await sessionOf(home)).role, 'student');
  });

  await step('I15 turning the wheel over a print page counts as use', async () => {
    await signedIn();
    await home.click(`#lesson-library-list li[data-lesson="${LESSON}"] .curriculum-print`);
    await home.waitFor('#print-frame[data-shown]');
    await clockTo(4 * MINUTE);
    await home.eval("document.querySelector('#print-frame').contentWindow.scrollTo(0, 50); window.scrollTo(0, 300); true");
    await sleep(150);
    assert.equal(await sent(home), 0, 'a scroll made by the program is not use');
    await mine.wheelOn('#print-frame');
    assert.equal(await sent(home), 1);
    await at(17 * MINUTE);
    assert.equal(await has(home, '#idle-warning'), false);
  });

  await step('I16 at 320 pixels with doubled text the warning fits, both buttons are reached by keyboard, and nothing behind is', async () => {
    await signedIn();
    await home.eval("document.querySelector('#child-name').focus(); true");
    await home.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
    await home.eval("document.documentElement.style.fontSize = '32px'; true");
    await at(14 * MINUTE + 5 * SECOND);
    await home.waitFor('#idle-warning[open]');
    const box = await home.eval("(() => { const d = document.querySelector('#idle-warning'); const r = d.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, inside: d.scrollWidth <= d.clientWidth }; })()");
    assert.ok(box.left >= 0 && box.right <= 320 && box.top >= 0 && box.bottom <= 568 && box.inside, JSON.stringify(box));
    await home.shot('idle-warning-320');
    const seen = [];
    for (let i = 0; i < 6; i += 1) { await mine.key('Tab', TAB); seen.push(await home.eval("document.activeElement.closest('#idle-warning') ? document.activeElement.id : (document.activeElement === document.body ? 'none' : 'BEHIND')")); }
    assert.ok(seen.includes('idle-stay') && seen.includes('idle-leave') && !seen.includes('BEHIND'), seen.join(' '));
    await sleep(600);
    await home.eval("document.querySelector('#idle-stay').focus(); true");
    await mine.key('Enter', ENTER);
    await home.waitFor('#idle-warning', { gone: true });
    assert.equal(await focused(home), 'child-name');
    await home.send('Emulation.clearDeviceMetricsOverride');
    await home.reload();
  });

  await step('a new recovery code on the screen is cleared too, and the parent is told what to do', async () => {
    await signedIn();
    await home.click('#rotate-recovery');
    await home.waitFor('#recovery-code');
    const code = await home.text('#recovery-code');
    await at(15 * MINUTE);
    await ended(home);
    assert.equal((await home.eval('document.body.innerText')).includes(code), false);
    assert.match(await home.text('#idle-ended-code'), /still works if you wrote it down/);
    assert.deepEqual([home.problems, other.problems], [[], []]);
  });

  await step('on its own timers, from sign-up on: the warning comes and the screen is cleared with nobody touching it', async () => {
    const quick = await runServer({ env: { PARENT_IDLE_SECONDS: '8' } });
    cleanup.push(() => quick.stop());
    const desk = await openPage('operator of the quick server', await context());
    await operatorOpensSignup(desk, quick);
    const page = await openPage('quick', await context());
    await page.goto(`${quick.siteOrigin}/#/signup`);
    await page.click('#signup-submit');
    await page.waitFor('#recovery-code');
    const began = Date.now();
    await page.waitFor('#idle-warning[open]');
    const warned = Date.now() - began;
    await page.waitFor('#idle-ended-title');
    const cleared = Date.now() - began;
    assert.ok(warned > 3000 && warned < 5000 && cleared > 7000 && cleared < 9000, `${warned} ${cleared}`);
    assert.equal(await page.eval("Boolean(document.querySelector('#idle-ended-code'))"), true);
    assert.equal((await page.fetchStatus(quick.apiOrigin, 'GET', '/api/parent/me')).status, 401);
  });

  console.log(`\nParent idle sign-out browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nParent idle sign-out browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
