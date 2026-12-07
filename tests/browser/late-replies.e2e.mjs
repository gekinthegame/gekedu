#!/usr/bin/env node
// Browser check for audit finding F1-I1, in real Chrome: a reply that the server sent to one child
// while that child was still signed in, but which reaches the page only AFTER another child signed
// in (or the first signed out), is dropped. It never draws the first child's screen, never changes
// what is kept on this computer, and never removes a waiting answer.
//
// The replies are real: the page's own requests reach the server and are answered. The check only
// delays handing chosen replies back to the page, the way a slow connection would.
//
//   node tests/browser/late-replies.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { waitingOf } from '../helpers/queue-page.mjs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, parentLogin, PICTURES } from '../helpers/client.mjs';
import { preUpgradeFamily } from '../helpers/pre-upgrade.mjs';
import { randomUUID } from 'node:crypto';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { lessonPage } from '../helpers/lesson-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// Installed before any page script runs. The pattern (kept in sessionStorage so that it survives a
// reload) names the requests whose replies are received from the server and then kept back until
// release().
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
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\n`);

  const f = await httpFamily({ children: ['Adabelle', 'Benedikt'] });
  cleanup.push(() => f.stop());
  const { server } = f;
  const [ada, ben] = f.children;
  const owner = (child) => `${f.familyId}.${child}`;
  await f.student.post('/api/logout');
  const attemptsOf = async (child, sessionId) => (await f.parent.get(`/api/parent/learning/sessions/${sessionId}?child=${child}`)).json.attempts;

  const slow = await openPage('slow-window');      // the window whose replies arrive late
  const other = await openPage('other-window');    // another window of the same browser
  for (const page of [slow, other]) await page.send('Network.setCookie', { name: 'gek_d', value: f.laptop.cookies.get('gek_d'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
  await slow.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLDER });
  const hold = (pattern) => slow.eval(`sessionStorage.setItem('late-hold', ${JSON.stringify(pattern)}); window.lateReplies.held = 0; true`);
  const holdNothing = () => slow.eval("sessionStorage.removeItem('late-hold'); true");
  const held = () => slow.eval('window.lateReplies.held');
  const waitHeld = async (n) => { for (let i = 0; i < 160 && (await held()) < n; i += 1) await sleep(50); assert.equal(await held(), n, 'the replies were received and kept back'); };
  const release = () => slow.eval('window.lateReplies.release()');
  const storage = (page) => page.eval('JSON.stringify(Object.entries(localStorage).sort())');
  const signIn = async (page, name) => {
    await page.waitFor('#who-title');
    await page.click(`.child-choice[data-child="${name === 'Adabelle' ? ada : ben}"]`);
    await page.tapPictures(PICTURES);
    await page.waitForText('#student-hello', new RegExp(`Hello, ${name}!`));
  };
  /** Everything the slow window shows, to prove a name never appears. */
  const shown = () => slow.eval('document.body.innerText');

  await step("a reply for the first child, delivered after the second signed in, does not draw the first child's screen", async () => {
    await other.goto(`${server.siteOrigin}/`);
    await signIn(other, 'Adabelle');
    // The slow window opens Adabelle's lessons. The server answers; the answers are kept back.
    await slow.send('Page.navigate', { url: `${server.siteOrigin}/` });
    await sleep(150);
    await hold('/api/student/(me|today)$');
    await slow.send('Page.reload');
    await waitHeld(2);
    // Meanwhile Adabelle signs out and Benedikt signs in, in the other window.
    await other.click('#student-logout');
    await signIn(other, 'Benedikt');
    await slow.waitFor('#someone-else-title');
    const before = await storage(slow);
    assert.equal(await release(), 2);
    await sleep(400);
    assert.equal(await slow.text('#someone-else-title'), 'Someone else is signed in now');
    assert.equal(await slow.text('#student-hello'), null);
    assert.doesNotMatch(await shown(), /Adabelle/);
    assert.equal(await storage(slow), before, 'nothing kept on this computer was changed by the late replies');
    await slow.shot('60-late-reply-dropped');
  });

  await step('after "Continue", the late replies still cannot replace the second child\'s screen', async () => {
    // Start again with Adabelle signed in and her replies kept back.
    await other.click('#student-logout');
    await signIn(other, 'Adabelle');
    await hold('/api/student/(me|today)$');
    await slow.send('Page.reload');
    await waitHeld(2);
    await other.click('#student-logout');
    await signIn(other, 'Benedikt');
    await slow.waitFor('#someone-else-title');
    // The child at the slow window presses Continue: the page now belongs to Benedikt.
    await holdNothing();
    await slow.click('#someone-else-continue');
    await slow.waitForText('#student-hello', /Hello, Benedikt!/);
    const before = await storage(slow);
    assert.equal(await release(), 2, "Adabelle's two replies were still waiting");
    await sleep(400);
    assert.equal(await slow.text('#student-hello'), 'Hello, Benedikt!');
    assert.doesNotMatch(await shown(), /Adabelle/);
    assert.equal(await storage(slow), before);
    assert.equal((await slow.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).body.includes(ben), true, 'the server agrees Benedikt is signed in');
  });

  let waitingId;
  let adaSession;
  await step('a late reply after a sign-out (nobody else signed in) is dropped too', async () => {
    await other.click('#student-logout');
    await signIn(other, 'Adabelle');
    await hold('/api/student/(me|today)$');
    await slow.send('Page.reload');
    await waitHeld(2);
    await other.click('#student-logout');
    await other.waitFor('#who-title');
    await slow.waitFor('#someone-else-title');
    assert.equal(await release(), 2);
    await sleep(400);
    assert.equal(await slow.text('#student-hello'), null);
    assert.doesNotMatch(await shown(), /Adabelle/);
  });

  await step("an answer's late confirmation is not used: the answer stays queued for its owner and is saved once", async () => {
    // Adabelle starts the lesson in the slow window and answers; the confirmation is kept back.
    await holdNothing();
    await slow.click('#someone-else-continue');
    await signIn(slow, 'Adabelle');
    const tab = lessonPage(slow);
    await tab.startStage('learn');
    adaSession = await slow.eval("document.querySelector('.lesson').dataset.session");
    await hold('/attempts$');
    await slow.click('#next');
    await waitHeld(1);
    const queued = await waitingOf(slow, owner(ada));
    assert.equal(queued.length, 1);
    waitingId = queued[0].opId;
    assert.equal((await attemptsOf(ada, adaSession)).length, 1, 'the server stored the answer');
    // Benedikt signs in at the other window before the confirmation arrives. (That window cannot
    // send answers during this, so that it does not itself send Adabelle's waiting answer for her.)
    await other.send('Network.setBlockedURLs', { urls: ['*/attempts'] });
    await other.click('#someone-else-continue');
    await other.waitFor('#offline-title');
    await other.click('#student-logout');
    await other.waitFor('#who-title');
    await other.send('Network.setBlockedURLs', { urls: [] });
    await signIn(other, 'Benedikt');
    await slow.waitFor('#someone-else-title');
    assert.equal(await release(), 1);
    await sleep(400);
    assert.equal(await slow.text('#someone-else-title'), 'Someone else is signed in now');
    assert.doesNotMatch(await shown(), /Adabelle/);
    // The answer is still in Adabelle's queue, untouched; Benedikt has no queue and no lesson copy.
    assert.equal((await waitingOf(slow, owner(ada)))[0].opId, waitingId);
    assert.deepEqual(await waitingOf(slow, owner(ben)), []);
    assert.equal(await slow.eval(`localStorage.getItem('gek_outbox_v1:${owner(ben)}')`), null);
    assert.equal(await slow.eval(`localStorage.getItem('gek_lesson_v1:${owner(ben)}')`), null);
    assert.equal((await f.parent.get(`/api/parent/learning?child=${ben}`)).json.sessions.length, 0, 'nothing was recorded for Benedikt');
  });

  await step('when its owner signs in again the queued answer is recognised, not saved twice', async () => {
    await holdNothing();
    await slow.click('#someone-else-continue');
    await slow.waitForText('#student-hello', /Hello, Benedikt!/);
    await slow.click('#student-logout');
    await signIn(slow, 'Adabelle');
    assert.deepEqual(await waitingOf(slow, owner(ada)), []);
    const saved = await attemptsOf(ada, adaSession);
    assert.deepEqual([saved.length, saved[0].attemptId], [1, waitingId]);
    assert.equal(await slow.text('#waiting-note'), null);
  });

  await step('a delayed legacy-adoption reply cannot adopt old work after a sibling signs in', async () => {
    const old = await preUpgradeFamily({ studentName: 'Eve' });
    cleanup.push(() => old.remove());
    const upgraded = await runServer({ args: old.args });
    cleanup.push(() => upgraded.stop());
    const parent = new Browser(upgraded);
    assert.equal((await parentLogin(parent, old.passkeys.discoverable)).status, 200);
    const eve = (await parent.get('/api/parent/me')).json.children[0].id;
    const finn = (await parent.post('/api/parent/children', { displayName: 'Finn' })).json.id;
    assert.equal((await parent.put(`/api/parent/children/${finn}`, { pictures: PICTURES })).status, 200);
    const detail = () => parent.get(`/api/parent/learning/sessions/${old.work.guidedId}?child=${eve}`);
    const item = (await detail()).json.items[2];
    const attemptId = randomUUID();
    const legacy = JSON.stringify([{ opId: attemptId, kind: 'attempt', sessionId: old.work.guidedId,
      body: { attemptId, itemId: item.itemId, answer: item.type === 'choice' ? { index: item.answer.index } : { value: item.answer.equals }, clientAt: Date.now() }, local: { correct: true } }]);
    const { browserContextId } = await browser.cdp.send('Target.createBrowserContext');
    const home = await openPage('legacy-delayed', browserContextId);
    const sibling = await openPage('legacy-sibling', browserContextId);
    await home.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLDER });
    await home.send('Network.setCookie', { name: 'gek_d', value: old.deviceCookie, url: upgraded.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    for (const page of [home, sibling]) { await page.goto(upgraded.siteOrigin); await page.waitFor('#who-title'); }
    await home.eval(`localStorage.setItem('gek_outbox_v1', ${JSON.stringify(legacy)}); sessionStorage.setItem('late-hold', '/api/student/(me|today)$')`);
    await home.click(`.child-choice[data-child="${eve}"]`);
    await home.tapPictures(PICTURES);
    for (let i = 0; i < 160 && (await home.eval('window.lateReplies.held')) < 2; i += 1) await sleep(50);
    assert.equal(await home.eval('window.lateReplies.held'), 2);
    // End the real cookie session from the second tab, without loading Eve's home there (which
    // would legitimately adopt the queue). Continue then signs Finn in through the normal UI.
    assert.equal((await sibling.fetchStatus(upgraded.apiOrigin, 'POST', '/api/logout')).status, 200);
    await sibling.waitFor('#someone-else-title');
    await sibling.click('#someone-else-continue');
    await sibling.waitFor('#who-title');
    await sibling.click(`.child-choice[data-child="${finn}"]`);
    await sibling.tapPictures(PICTURES);
    await sibling.waitForText('#student-hello', /Hello, Finn!/);
    await home.waitFor('#someone-else-title');
    const before = await storage(home);
    assert.equal(await home.eval('window.lateReplies.release()'), 2);
    await sleep(400);
    assert.equal(await storage(home), before, 'a stale adoption reply changed no storage');
    assert.equal(await home.eval("localStorage.getItem('gek_outbox_v1')"), legacy);
    assert.equal((await detail()).json.attempts.length, 2, 'the stale reply did not send old work');
    assert.equal((await parent.get(`/api/parent/learning?child=${finn}`)).json.sessions.length, 0);
    assert.doesNotMatch(await home.eval('document.body.innerText'), /Eve/);
    await sibling.click('#student-logout');
    await sibling.waitFor('#who-title');
    await sibling.click(`.child-choice[data-child="${eve}"]`);
    await sibling.tapPictures(PICTURES);
    await sibling.waitForText('#student-hello', /Hello, Eve!/);
    const saved = (await detail()).json.attempts;
    assert.equal(saved.length, 3);
    assert.equal(saved.filter((a) => a.attemptId === attemptId).length, 1);
    assert.equal(await home.eval("localStorage.getItem('gek_outbox_v1')"), legacy, 'the old list is read where it is, never moved or removed');
    const expected = /Failed to load resource|status of 40[19]/;
    for (const page of [home, sibling]) assert.deepEqual(page.problems.filter((p) => !expected.test(String(p))), []);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    const expected = /ERR_BLOCKED_BY_CLIENT|Failed to load resource|status of 40[19]/;
    assert.deepEqual(slow.problems.filter((p) => !expected.test(String(p))), []);
    assert.deepEqual(other.problems.filter((p) => !expected.test(String(p))), []);
  });

  console.log(`\nLate-replies browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLate-replies browser check FAILED: ${err.stack ?? err}`);
} finally {
  if (browser) await browser.close();
  for (const done of cleanup.reverse()) { try { await done(); } catch { /* already stopped */ } }
}
process.exit(failed ? 1 : 0);
