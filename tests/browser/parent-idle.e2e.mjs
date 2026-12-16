#!/usr/bin/env node
// Browser check: a parent is warned and signed out after a time without use
// (docs/PARENT_IDLE_SIGN_OUT.md), in real Chrome, with the real 15 minutes.
// Nothing waits 15 minutes: the server's clock and each page's are moved together. The page's timers
// are then behind, as after sleep, and it looks at the time again when it gets the focus. The last
// step runs on timers alone, with a short limit.
//
//   node tests/browser/parent-idle.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { operatorOpensSignup } from '../helpers/lesson-page.mjs';
import { LESSON } from '../helpers/lesson-library.mjs';
import { idleFamily, SECOND, MINUTE, HOUR, SHIFT, ENTER, ESCAPE, TAB } from '../helpers/idle-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const { server, context, home, other, mine, flag, clockTo, look, at, sent, everythingSent, has, focused, asParent, sessionOf, draw, ended, signedIn } = await idleFamily(browser, cleanup);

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
    // A screen reader presses a button with a click alone: no pointer and no key comes before it. The
    // button is not in a form, so nothing but the page itself keeps this click from acting.
    await signedIn();
    await clockTo(40 * MINUTE);
    const sentBefore = await everythingSent(home);
    await home.click('#rotate-recovery');
    await ended(home);
    await sleep(150);
    assert.equal(await everythingSent(home), sentBefore, 'a click alone does not act either');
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
    assert.match(await home.text('#idle-ended-code'), /If you wrote it down, it works/);
    assert.deepEqual([home.problems, other.problems], [[], []]);
  });

  await step('on its own timers, from sign-up on, with the shortest time that can be set: the warning comes and can be answered; then the screen is cleared with nobody touching it, though the computer\'s clock is set back', async () => {
    const quick = await runServer({ env: { PARENT_IDLE_SECONDS: '10' } });
    cleanup.push(() => quick.stop());
    const desk = await browser.openPage('operator of the quick server', await context());
    await operatorOpensSignup(desk, quick);
    await browser.cdp.send('Target.closeTarget', { targetId: desk.targetId });
    const page = await browser.openPage('quick', await context());
    await page.goto(`${quick.siteOrigin}/#/signup`);
    await page.click('#signup-submit');
    await page.waitFor('#recovery-code');
    const began = Date.now();
    await page.waitFor('#idle-warning[open]');
    const warned = Date.now() - began;
    await sleep(700);
    await page.click('#idle-stay');
    await page.waitFor('#idle-warning', { gone: true });
    const stayed = Date.now();
    assert.equal(await has(page, '#recovery-code'), true);
    await page.eval('(() => { const real = Date.now.bind(Date); Date.now = () => real() - 3600000; return true; })()');
    await page.waitFor('#idle-ended-title', { timeout: 15000 });
    const cleared = Date.now() - stayed;
    assert.ok(warned > 4000 && warned < 6000 && cleared > 9000 && cleared < 11000, `${warned} ${cleared}`);
    assert.equal(await has(page, '#idle-ended-code'), true);
    assert.equal((await page.fetchStatus(quick.apiOrigin, 'GET', '/api/parent/me')).status, 401);
  });

  console.log(`\nParent idle sign-out browser check passed: ${steps.length} steps in ${browser.version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nParent idle sign-out browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
