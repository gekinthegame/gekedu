#!/usr/bin/env node
// Browser check: after "I'm done" nothing of the child stays on a shared computer's screen, also while
// the server is slow to say what comes next (docs/PARENT_IDLE_SIGN_OUT.md, checks C1 to C3), in real Chrome.
// What happens to answers that wait, and to a computer that is offline, is checked in families.e2e.mjs.
//
//   node tests/browser/child-done.e2e.mjs [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// `plan(path, count)` says what becomes of a request, counted by path from 1: 'fail', 'hold' or nothing.
const PLAN = `(() => {
  const original = window.fetch.bind(window);
  const counts = {};
  window.held = [];
  window.plan = () => null;
  window.restart = (plan) => { for (const key of Object.keys(counts)) delete counts[key]; window.plan = plan; };
  window.fetch = async (...args) => {
    const path = new URL(String(args[0])).pathname;
    counts[path] = (counts[path] ?? 0) + 1;
    const what = window.plan(path, counts[path]);
    if (what === 'fail') throw new TypeError('no connection (test)');
    const reply = await original(...args);
    if (what === 'hold') await new Promise((go) => { window.held.push(go); });
    return reply;
  };
})();`;

try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\n`);
  const f = await httpFamily({ children: ['Adabelle', 'Benedikt'] });
  cleanup.push(() => f.stop());
  await f.student.post('/api/logout');
  const { server } = f;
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
  const studentStatus = async () => (await page.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status;
  /** Press "I'm done" with this plan, and wait until an answer is held back. */
  const doneWith = async (plan) => {
    await page.eval(`window.restart(${plan}); true`);
    await page.click('#student-logout');
    for (let i = 0; i < 100 && await page.eval('window.held.length') === 0; i += 1) await sleep(30);
    assert.equal(await page.eval('window.held.length'), 1, 'an answer is held back');
  };
  const nothingLeft = async () => {
    assert.doesNotMatch(await words(), /Adabelle/);
    assert.deepEqual(await page.eval("['#student-hello', '.lesson-card', '#one-moment'].map((s) => Boolean(document.querySelector(s)))"), [false, false, true]);
  };
  const release = () => page.eval('window.restart(() => null); window.held.splice(0).forEach((go) => go()); true');

  await step('C1 the server has ended the sign-in and is slow to say what comes next: the child\'s page is gone already', async () => {
    await page.goto(`${server.siteOrigin}/`);
    await signIn();
    await doneWith("(path) => path === '/api/session' ? 'hold' : null");
    await nothingLeft();
    assert.equal(await studentStatus(), 401);
    await release();
    await page.waitFor('#who-title');
  });

  await step('C2 the server could not be told and this computer noted it: the child\'s page is gone while the server is told again', async () => {
    await signIn();
    await doneWith("(path, count) => path !== '/api/logout' ? null : count === 1 ? 'fail' : 'hold'");
    await nothingLeft();
    assert.equal(await page.eval("Boolean(localStorage.getItem('gek_signed_out_v1'))"), true);
    await release();
    await page.waitFor('#who-title');
    assert.deepEqual([await studentStatus(), await page.eval("localStorage.getItem('gek_signed_out_v1')")], [401, null]);
  });

  await step('C3 neither the server nor this computer could take note: the page stays, and says that signing out did not work', async () => {
    await signIn();
    await page.eval(`(() => { const set = Storage.prototype.setItem; window.mend = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = function (key, ...rest) { if (key === 'gek_signed_out_v1') throw new Error('storage refused (test)'); return set.call(this, key, ...rest); }; window.restart((path) => path === '/api/logout' ? 'fail' : null); return true; })()`);
    await page.click('#student-logout');
    await page.eval("new Promise((go) => setTimeout(go, 300))");
    assert.match(await words(), /Hello, Adabelle!/);
    assert.match(await words(), /Signing out did not work/);
    await page.eval('window.mend(); window.restart(() => null); true');
    await page.click('#student-logout');
    await page.waitFor('#who-title');
    assert.equal(await studentStatus(), 401);
    assert.deepEqual(page.problems, []);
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
