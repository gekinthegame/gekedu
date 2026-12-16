// What the two browser checks of the parent's idle sign-out share (docs/PARENT_IDLE_SIGN_OUT.md):
// a family with a child and a released lesson, two tabs of one browser, clocks that can be moved,
// and real input.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { runServer, sleep } from './server.mjs';
import { PICTURES } from './client.mjs';
import { operatorOpensSignup, familySignsUp } from './lesson-page.mjs';
import { lessonRoot, versioned } from './lesson-library.mjs';

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;

// Installed before any page script. sessionStorage belongs to one tab, so each tab has its own:
//   skew     how far this page's clock is moved on
//   hold     replies to requests matching this are kept back until release()
//   offline  requests matching this fail as if there were no connection
//   blind    this tab can neither read nor write what the tabs share, and hears no other tab
export const INSTALL = `(() => {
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
  const blind = (key) => /^gek_(parent|operator)_/.test(key) && sessionStorage.getItem('blind');
  for (const name of ['getItem', 'setItem']) {
    const was = Storage.prototype[name];
    Storage.prototype[name] = function (key, ...rest) { if (this === localStorage && blind(key)) throw new Error('storage refused (test)'); return was.call(this, key, ...rest); };
  }
  window.addEventListener('storage', (event) => { if (sessionStorage.getItem('blind')) event.stopImmediatePropagation(); }, true);
})();`;

/** Real input on a page. */
export function hands(page) {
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
export const SHIFT = { code: 'ShiftLeft', keyCode: 16 };
export const ENTER = { keyCode: 13, text: '\r' };
export const ESCAPE = { keyCode: 27 };
export const TAB = { keyCode: 9 };

/** Set everything up. Whatever must be stopped afterwards is put on `cleanup`. */
export async function idleFamily({ openPage, cdp }, cleanup) {
  const lessons = lessonRoot(versioned(1));
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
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

  await operatorOpensSignup(operator, server);
  await operator.goto(`${server.siteOrigin}/#/operator`);
  await operator.reload();
  await operator.click('#lessons-list .lesson-open');
  await operator.click('#release-lesson');
  await operator.waitFor('#lessons-list li[data-state="released"]');
  // Closed before the family signs up: with the operator's page open beside it, Chrome often refuses the
  // family's passkey ("the page does not have focus"; tests/passkey-focus-probe.mjs).
  await cdp.send('Target.closeTarget', { targetId: operator.targetId });
  await familySignsUp(home, server, 'Adabelle', PICTURES);
  const other = await openPage('other', shared);
  await other.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
  const theirs = hands(other);
  tabs.push(other);
  await other.goto(`${server.siteOrigin}/#/parent`);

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

  return { server, context, home, other, mine, theirs, flag, clockTo, look, at, sent, everythingSent, has, focused, asParent, sessionOf, draw, ended, signedIn };
}

/**
 * A grown-up's screen that is left is gone at once, also while the server is slow to say what comes
 * next (audit findings OI-1 to OI-3): a new code going to another kind of page and after "Sign out now",
 * and the page itself after Sign out. Going on within the same kind of page keeps the time running.
 * `ids` names that page's parts; `signIn` leaves a fresh sign-in on the screen.
 */
export async function leavesNothingBehind({ page, ids, signIn, flag, clockTo, look }) {
  const shown = (selector) => page.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const newCode = async () => { await page.waitFor(ids.home); await page.click(ids.rotate); await page.waitFor('#recovery-code'); };
  /** Do this, with the answer to "who is signed in" held back; then look at the page. */
  const heldBack = async (leave) => {
    await flag(page, 'hold', '/api/session$');
    await leave();
    for (let i = 0; i < 100 && await page.eval('window.net.waiting.length') === 0; i += 1) await sleep(30);
    assert.equal(await page.eval('window.net.waiting.length'), 1, 'the page asks who is signed in');
  };
  const release = async () => { await flag(page, 'hold', null); await page.eval('window.net.release()'); };
  const gone = async (how) => assert.deepEqual([await shown(`#recovery-code, #idle-warning, ${ids.home}`), await shown('#one-moment')], [false, true], how);

  await signIn();
  for (const hash of ['#/', ids.otherHash]) {
    await newCode();
    await heldBack(() => page.eval(`location.hash = '${hash}'; true`));
    await gone(`from a new code to ${hash}`);
    await release();
    await page.waitFor('#one-moment', { gone: true });
    await page.eval(`location.hash = '${ids.hash}'; true`);
  }

  await newCode();
  await heldBack(() => page.eval(`location.hash = '${ids.hash}?again'; true`));
  assert.equal(await shown('#recovery-code'), true, 'the same kind of page: nothing has been left');
  await clockTo(15 * MINUTE + SECOND);
  await look(page);
  await page.waitFor('#idle-ended-title');
  assert.equal(await shown('#recovery-code'), false);
  await release();

  await signIn();
  await newCode();
  await clockTo(14 * MINUTE + 10 * SECOND);
  await look(page);
  await page.waitFor('#idle-warning[open]');
  await sleep(600);
  await heldBack(() => hands(page).pressOn('#idle-leave'));
  await gone('Sign out now, with a new code on the screen');
  await release();
  await page.waitFor(ids.signIn);

  await signIn();
  await heldBack(() => page.click(ids.signOut));
  await gone('Sign out');
  await release();
  await page.waitFor(ids.signIn);
}
