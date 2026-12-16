#!/usr/bin/env node
// Browser check: a parent's idle sign-out with two tabs, late or lost answers, and a child's page
// (docs/PARENT_IDLE_SIGN_OUT.md), in real Chrome, with the real 15 minutes.
// The clocks are moved as in parent-idle.e2e.mjs.
//
//   node tests/browser/parent-idle-tabs.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { idleFamily, SECOND, MINUTE, SHIFT } from '../helpers/idle-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const { server, home, other, mine, theirs, flag, clockTo, look, at, sent, has, asParent, sessionOf, draw, ended, signedIn } = await idleFamily(browser, cleanup);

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
    await home.hash('#/');   // without a reload, which would forget the parent's time by itself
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

  console.log(`\nParent idle sign-out, tabs: browser check passed: ${steps.length} steps in ${browser.version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nParent idle sign-out, tabs: browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
