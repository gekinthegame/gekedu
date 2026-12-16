#!/usr/bin/env node
// Browser check: what comes too late around a parent's idle sign-out (docs/PARENT_IDLE_SIGN_OUT.md,
// checks I24 to I28), in real Chrome, with the real 15 minutes. From Chad's review of 2026-12-15.
// The clocks are moved as in parent-idle.e2e.mjs.
//
//   node tests/browser/parent-idle-late.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { idleFamily, leavesNothingBehind, INSTALL, SECOND, MINUTE, SHIFT } from '../helpers/idle-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const { server, context, home, other, mine, theirs, flag, clockTo, look, has, asParent, sessionOf, draw, ended, signedIn } = await idleFamily(browser, cleanup);
  const url = (hash) => `${server.siteOrigin}/${hash}`;
  const waits = async (page) => {
    for (let i = 0; i < 100; i += 1) { if (await page.eval('window.net.waiting.length') > 0) return; await sleep(30); }
    throw new Error(`${page.name}: no reply is held back. Sent: ${await page.eval("window.net.sent.slice(-6).join(', ')")}. Page shows: ${await page.eval('document.body.innerText.slice(0, 300)')}`);
  };
  const release = async (page) => { await flag(page, 'hold', null); await page.eval('window.net.release()'); await sleep(300); };
  const cleared = async (page) => { await page.eval("window.dispatchEvent(new Event('pageshow')); true"); await ended(page); };

  /** Both tabs show the parent's page; this one's answer at minute 10 was lost; at minute 13 the other's use has reached the server, whose answer is held back; this one is cleared. */
  const clearedBesideABusyTab = async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await other.type('#child-name', 'Half a na');
    await clockTo(10 * MINUTE);
    await flag(home, 'hold', '/api/parent/active');
    await home.send('Page.bringToFront');
    await mine.key('Shift', SHIFT);
    await waits(home);
    await clockTo(13 * MINUTE);
    await flag(other, 'hold', '/api/parent/active');
    await other.send('Page.bringToFront');
    await theirs.key('Shift', SHIFT);
    await waits(other);
    await clockTo(15 * MINUTE + 1 * SECOND);
    await cleared(home);
  };

  await step('I25 the cleared tab\'s button is pressed before the busy tab has its answer: it asks for the passkey, ends nothing, and lets the parent in once the answer is there', async () => {
    await clearedBesideABusyTab();
    await home.click('#idle-ended-signin');
    await home.waitFor('#parent-signin');
    assert.equal(await has(home, '#dashboard-title'), false);
    assert.equal((await sessionOf(home)).role, 'parent', 'the sign-in is left to the busy tab');
    await release(other);
    await look(other);
    assert.deepEqual([await has(other, '#dashboard-title'), await other.eval("document.querySelector('#child-name').value")], [true, 'Half a na']);
    await home.waitFor('#dashboard-title');
    assert.deepEqual(await asParent(other), ['Adabelle']);
  });

  await step('I25 the busy tab reloaded before its answer is there has no confirmed time left: it asks for the passkey too', async () => {
    await clearedBesideABusyTab();
    await draw(other);
    await other.waitFor('#parent-signin');
    assert.equal(await asParent(other), 401);
  });

  await step('I25 if the busy tab is closed instead, the sign-in is ended and not only hidden', async () => {
    await clearedBesideABusyTab();
    await other.send('Page.navigate', { url: 'about:blank' });
    await sleep(200);
    await home.click('#idle-ended-signin');
    await home.waitFor('#parent-signin');
    assert.equal(await asParent(home), 401);
    await other.goto(url('#/signup'));
  });

  await step('I26 a sign-out that is over only after a fresh sign-in does not disturb it: the page and what was typed stay', async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await flag(other, 'hold', '/api/logout');
    await other.click('#parent-logout');
    await waits(other);
    await draw(home);
    await home.click('#parent-signin');
    await home.waitFor('#dashboard-title');
    const fresh = (await sessionOf(home)).sessionId;
    await home.type('#child-name', 'Dorothea');
    await release(other);
    assert.equal(await home.eval("document.querySelector('#child-name')?.value ?? null"), 'Dorothea');
    assert.equal((await sessionOf(home)).sessionId, fresh);
    assert.equal(await has(home, '#signin-changed-title'), false);
    assert.equal(await home.eval("localStorage.getItem('gek_signin_ended_v1')"), null, 'the note is not kept');
  });

  await step('I26 a tab that still shows the sign-in that was ended is told, and an ordinary sign-out is told to every tab as before', async () => {
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    // Held before it reaches the server this time, and someone else's change is announced meanwhile.
    await flag(other, 'hold', '/api/logout');
    const session = (await sessionOf(home)).sessionId;
    await other.eval("document.querySelector('#parent-logout').click(); localStorage.setItem('gek_signin_v1', crypto.randomUUID()); true");
    await waits(other);
    await home.waitFor('#signin-changed-title');
    await home.eval(`(() => { window.told = []; window.addEventListener('storage', (e) => { if (e.key === 'gek_signin_ended_v1' && e.newValue) window.told.push(e.newValue); }); return true; })()`);
    await release(other);
    assert.deepEqual(await home.eval('window.told'), [session]);

    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await home.eval("document.querySelector('#dashboard-title').textContent");
    await other.eval(`(() => { const s = ${JSON.stringify((await sessionOf(home)).sessionId)}; localStorage.setItem('gek_signin_ended_v1', 'another_sign_in'); localStorage.setItem('gek_signin_ended_v1', s); localStorage.removeItem('gek_signin_ended_v1'); return true; })()`);
    await home.waitFor('#signin-changed-title');
    await signedIn();
    await draw(other);
    await other.waitFor('#dashboard-title');
    await home.click('#parent-logout');
    await other.waitFor('#signin-changed-title');
  });

  await step('I27 the cleared page says what it did, and does not say that the server has signed the parent out', async () => {
    await signedIn();
    await clockTo(15 * MINUTE);
    await cleared(home);
    assert.equal(await home.text('#idle-ended-title'), 'This page was closed');
    assert.doesNotMatch(await home.eval('document.body.innerText'), /signed out/i);
  });

  await step('I28 the parent\'s screen is gone the moment it is left, also while the server is slow to say what comes next', async () => {
    await leavesNothingBehind({ page: home, signIn: signedIn, flag, clockTo, look, ids: { home: '#dashboard-title', rotate: '#rotate-recovery', signOut: '#parent-logout', signIn: '#parent-signin', hash: '#/parent', otherHash: '#/operator' } });
  });

  await step('I24 a reply that comes after the time is up draws nothing over the cleared page: the parent\'s page, a new family, a replaced code, a finished recovery', async () => {
    // With other pages open beside it, the operator's among them, Chrome refused the second passkey here
    // every time ("the page does not have focus"; tests/passkey-focus-probe.mjs). So this page is alone.
    const { targetInfos } = await browser.cdp.send('Target.getTargets');
    for (const { targetId, type } of targetInfos) if (type === 'page') await browser.cdp.send('Target.closeTarget', { targetId });
    const page = await browser.openPage('late', await context());
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: INSTALL });
    let late = 0;
    /** Press something whose reply is held back until the page's time is up; with `clearedFirst`, until the page has been cleared as well. */
    const tooLate = async (reply, press, { code, clearedFirst = false }) => {
      await flag(page, 'hold', reply);
      await press();
      await waits(page);
      late += 15 * MINUTE + SECOND;
      await flag(page, 'skew', String(late));
      if (clearedFirst) await cleared(page);
      await release(page);
      await page.eval("window.dispatchEvent(new Event('focus')); true");
      await sleep(200);
      assert.deepEqual([await has(page, '#idle-ended-title'), await has(page, '#recovery-code, #dashboard-title')], [true, false], reply);
      assert.equal(await has(page, '#idle-ended-code'), code, `${reply}: a code that nobody saw is spoken of`);
    };
    const signIn = async () => { await page.click('#idle-ended-signin'); await page.click('#parent-signin'); await page.waitFor('#dashboard-title'); };

    await page.goto(url('#/signup'));
    await tooLate('/api/signup/finish', () => page.click('#signup-submit'), { code: true });
    await page.shot('idle-ended-code');
    await signIn();
    await tooLate('/api/session', () => page.eval("location.hash = '#/parent?again'; true"), { code: false });
    await signIn();
    await tooLate('/api/parent/recovery-code/rotate', () => page.click('#rotate-recovery'), { code: true, clearedFirst: true });
    await signIn();
    await page.click('#rotate-recovery');
    await page.waitFor('#recovery-code');
    const recoveryCode = await page.text('#recovery-code');
    await page.click('#recovery-saved');
    await page.click('#recovery-continue');
    await page.click('#parent-logout');
    await page.type('#recovery-input', recoveryCode);
    await page.click('#recovery-submit');
    await page.waitFor('#recovery-new-passkey');
    await page.newAuthenticator();
    await tooLate('/api/parent/passkeys/finish', () => page.click('#recovery-new-passkey'), { code: true });
    await signIn();
  });

  console.log(`\nParent idle sign-out, late replies: browser check passed: ${steps.length} steps in ${browser.version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nParent idle sign-out, late replies: browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
