#!/usr/bin/env node
// Browser check: the operator is warned and signed out after a time without use, by the parent's rule
// (docs/PARENT_IDLE_SIGN_OUT.md, checks O6 to O11), in real Chrome, with the real 15 minutes. The
// clocks are moved as in parent-idle.e2e.mjs. What the operator shares with the parent in site/js/idle.js
// is checked there; here is what is the operator's own, and the two side by side in one browser.
//
//   node tests/browser/operator-idle.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep, OPERATOR_CODE } from '../helpers/server.mjs';
import { Browser, signUp } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { hands, leavesNothingBehind, INSTALL, SECOND, MINUTE, SHIFT } from '../helpers/idle-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const server = await runServer();
  cleanup.push(() => server.stop());
  const shared = (await browser.cdp.send('Target.createBrowserContext')).browserContextId;
  const desk = await browser.openPage('operator', shared);
  await desk.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
  const mine = hands(desk);
  const tabs = [desk];
  let skew = 0;
  let from = 0;
  const flag = (page, key, value) => page.eval(`sessionStorage.${value === null ? `removeItem('${key}')` : `setItem('${key}', ${JSON.stringify(value)})`}; true`);
  /** Move the server's clock and every page's to `ms` after the last sign-in. */
  const clockTo = async (ms) => {
    skew = from + ms;
    server.setControl({ clockOffsetMs: skew });
    for (const page of tabs) await flag(page, 'skew', String(skew));
  };
  const look = async (...pages) => { for (const page of pages) await page.eval("window.dispatchEvent(new Event('focus')); true"); await sleep(80); };
  const has = (page, selector) => page.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const sent = (page, what) => page.eval(`window.net.sent.filter((s) => s === ${JSON.stringify(what)}).length`);
  const waits = async (page) => { for (let i = 0; i < 100; i += 1) { if (await page.eval('window.net.waiting.length') > 0) return; await sleep(30); } throw new Error(`${page.name}: no reply is held back. Page shows: ${await page.eval('document.body.innerText.slice(0, 300)')}`); };
  const release = async (page) => { await flag(page, 'hold', null); await page.eval('window.net.release()'); await sleep(300); };
  const status = async (page, path) => (await page.fetchStatus(server.apiOrigin, 'GET', path)).status;
  const session = async (page) => JSON.parse((await page.fetchStatus(server.apiOrigin, 'GET', '/api/session')).body);
  const cleared = async (page) => { await page.waitFor('#idle-ended-title'); assert.equal(await has(page, '#operator-title, #idle-warning, #recovery-code'), false); };
  const restart = async () => { from = skew; };
  const signIn = async () => { await desk.waitFor('#operator-signin'); await restart(); await desk.click('#operator-signin'); await desk.waitFor('#operator-title'); };

  await step('O6 the operator\'s new recovery code comes too late to be shown: it is spoken of, and the button leads to the operator\'s sign-in', async () => {
    await desk.goto(`${server.siteOrigin}/#/operator`);
    await desk.type('#operator-code', OPERATOR_CODE);
    await flag(desk, 'hold', '/api/operator/setup/finish');
    await desk.click('#operator-setup');
    await waits(desk);
    await clockTo(15 * MINUTE + SECOND);
    await release(desk);
    await cleared(desk);
    assert.match(await desk.text('#idle-ended-code'), /choose “Replace recovery code”/);
    await desk.click('#idle-ended-signin');
    await signIn();
    assert.equal(await desk.eval('location.hash'), '#/operator');

    await flag(desk, 'hold', '/api/operator/recovery-code/rotate');
    await desk.click('#operator-rotate');
    await waits(desk);
    await clockTo(15 * MINUTE + SECOND);
    await look(desk);
    await cleared(desk);
    await release(desk);
    await cleared(desk);
    assert.equal(await has(desk, '#idle-ended-code'), true);
    await desk.click('#idle-ended-signin');
    await signIn();
  });

  await step('O7 the warning comes in the last minute; Stay signed in asks the server and keeps the page; use is told', async () => {
    await desk.send('Page.bringToFront');
    const before = await sent(desk, 'POST /api/operator/active');
    await clockTo(14 * MINUTE + 10 * SECOND);
    await look(desk);
    await desk.waitFor('#idle-warning[open]');
    assert.equal(await desk.text('#idle-title'), 'Are you still there?');
    await desk.shot('operator-idle-warning');
    await sleep(600);
    await mine.pressOn('#idle-stay');
    await desk.waitFor('#idle-warning', { gone: true });
    assert.equal(await has(desk, '#operator-title'), true);
    assert.ok((await session(desk)).operatorIdle.leftMs > 14.9 * MINUTE);
    await clockTo(20 * MINUTE);
    await look(desk);
    await mine.key('Shift', SHIFT);
    await sleep(200);
    assert.equal(await sent(desk, 'POST /api/operator/active'), before + 2);
    assert.equal(await sent(desk, 'POST /api/parent/active'), 0);
    assert.ok((await session(desk)).operatorIdle.leftMs > 14.9 * MINUTE);
    await clockTo(34 * MINUTE + 10 * SECOND);
    await look(desk);
    await desk.waitFor('#idle-warning[open]');
    await sleep(600);
    await mine.pressOn('#idle-leave');
    await desk.waitFor('#operator-signin');
    assert.equal(await status(desk, '/api/operator/overview'), 401);
  });

  await step('O8 at the limit the page is cleared, nothing is sent and the server refuses the sign-in; one whose answer was lost is not opened again without the passkey', async () => {
    await signIn();
    const asked = await desk.eval('window.net.sent.length');
    await clockTo(15 * MINUTE);
    await look(desk);
    await cleared(desk);
    assert.equal(await desk.eval('window.net.sent.length'), asked);
    assert.equal(await status(desk, '/api/operator/overview'), 401);
    await desk.click('#idle-ended-signin');
    await signIn();

    await clockTo(10 * MINUTE);
    await flag(desk, 'hold', '/api/operator/active');
    await mine.key('Shift', SHIFT);
    await waits(desk);
    await clockTo(15 * MINUTE + SECOND);
    await look(desk);
    await cleared(desk);
    assert.equal((await session(desk)).operator, 'operator', 'the server had taken the use');
    await flag(desk, 'hold', null);
    await desk.click('#idle-ended-signin');
    await desk.waitFor('#operator-signin');
    assert.equal((await session(desk)).operator, null);
  });

  await step('O11 the operator\'s screen is gone the moment it is left, also while the server is slow to say what comes next', async () => {
    const fresh = async () => {
      await desk.fetchStatus(server.apiOrigin, 'POST', '/api/logout', { operator: true });
      await desk.goto(`${server.siteOrigin}/#/operator`);
      await desk.reload();
      await signIn();
    };
    await leavesNothingBehind({ page: desk, signIn: fresh, flag, clockTo, look, ids: { home: '#operator-title', rotate: '#operator-rotate', signOut: '#operator-logout', signIn: '#operator-signin', hash: '#/operator', otherHash: '#/parent' } });
  });

  await step('O9 a sign-out that is over only after a fresh sign-in does not disturb it', async () => {
    await signIn();
    const second = await browser.openPage('second operator tab', shared);
    await second.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
    await second.goto(`${server.siteOrigin}/#/signup`);   // nothing to watch there while its clock is set
    tabs.push(second);
    await flag(second, 'skew', String(skew));
    await second.goto(`${server.siteOrigin}/#/operator`);
    await second.reload();
    await second.waitFor('#operator-title');
    await flag(second, 'hold', '/api/logout');
    await second.click('#operator-logout');
    await waits(second);
    await desk.send('Page.bringToFront');
    await desk.click('#signin-changed-continue');
    await signIn();
    const fresh = (await session(desk)).operatorSessionId;
    await release(second);
    assert.deepEqual([await has(desk, '#operator-title'), await has(desk, '#signin-changed-title'), (await session(desk)).operatorSessionId], [true, false, fresh]);
    tabs.pop();
    await browser.cdp.send('Target.closeTarget', { targetId: second.targetId });
  });

  await step('O10 a parent and the operator in one browser: each has a time of its own, and one\'s use or end does not touch the other', async () => {
    await desk.click('#signup-on');
    await desk.waitForText('#signup-state', /Sign-up is ON/);
    // A family made outside this browser: its passkey is not the one Chrome holds here. Its sign-in is then put into this browser.
    const outside = new Browser(server);
    await signUp(outside, new SoftAuthenticator());
    await desk.send('Network.setCookie', { name: 'gek_s', value: outside.cookies.get('gek_s'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    const home = await browser.openPage('parent', shared);
    await home.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
    await home.goto(`${server.siteOrigin}/#/signup`);   // nothing to watch there while its clock is set
    tabs.push(home);
    await flag(home, 'skew', String(skew));
    await home.goto(`${server.siteOrigin}/#/parent`);
    await home.reload();
    await home.waitFor('#dashboard-title');
    await restart();
    // Both are used now, so that both count from here.
    for (const page of [desk, home]) { await clockTo(2 * MINUTE); await page.send('Page.bringToFront'); await hands(page).key('Shift', SHIFT); await sleep(300); }
    const both = await session(home);
    assert.ok(both.idle.leftMs > 14.9 * MINUTE && both.operatorIdle.leftMs > 14.9 * MINUTE);
    await clockTo(12 * MINUTE);
    await hands(home).key('Shift', SHIFT);
    await sleep(300);
    await clockTo(17 * MINUTE + SECOND);
    await look(home, desk);
    await cleared(desk);
    assert.deepEqual([await has(home, '#dashboard-title'), await has(home, '#idle-warning')], [true, false]);
    const after = await session(home);
    assert.deepEqual([after.role, after.operator], ['parent', null]);
    assert.deepEqual(await home.eval("[JSON.parse(localStorage.getItem('gek_operator_cleared_v1')).session, localStorage.getItem('gek_parent_cleared_v1')]"), [both.operatorSessionId, null]);
    assert.deepEqual(home.problems, []);
    assert.deepEqual(desk.problems, []);
  });

  console.log(`\nOperator idle sign-out: browser check passed: ${steps.length} steps in ${browser.version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nOperator idle sign-out: browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
