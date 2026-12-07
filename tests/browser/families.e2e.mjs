#!/usr/bin/env node
// Browser check for a shared computer (docs/FAMILY_TRACK.md check X10), in real Chrome.
//
// Two siblings use one browser profile. What must hold:
//   * each child picks their own name, and sees and sends only their own work;
//   * signing out with the server unreachable really keeps the child out (reload, back, reconnect),
//     keeps their waiting answer, and tells the server when it can;
//   * the waiting answer is sent, with its original id, only when its owner signs in again;
//   * a sign-in that ends partway through sending keeps what was not sent;
//   * a tab still showing one child, after another child signed in elsewhere, writes nothing for
//     the other child, even when its own notice of the change is delayed;
//   * work kept in the browser from before the upgrade goes to the one child it belonged to.
// Families and lessons are prepared over HTTP; Chrome then drives the child's real screens.
//
//   node tests/browser/families.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { waitingOf, queueRecords } from '../helpers/queue-page.mjs';
import { randomUUID } from 'node:crypto';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, parentLogin, setupOperator, PICTURES } from '../helpers/client.mjs';
import { httpFamily, PACK } from '../helpers/lesson-family.mjs';
import { lessonPage } from '../helpers/lesson-page.mjs';
import { preUpgradeFamily, OLD_PACK } from '../helpers/pre-upgrade.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

const keys = (page) => page.eval('Object.keys(localStorage).sort()');
const stored = (page, key) => page.eval(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}) ?? 'null')`);
/** Give a page the approved-computer cookie of a family, and nothing else. */
const approve = (page, server, cookie) => page.send('Network.setCookie', { name: 'gek_d', value: cookie, url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
/** A raw request from the page, as a script prepared for one child would send it. */
const prepared = (page, apiOrigin, method, pathName, body, forChild) => page.eval(`fetch(${JSON.stringify(apiOrigin + pathName)}, { method: ${JSON.stringify(method)}, credentials: 'include', headers: { 'content-type': 'application/json', 'x-gek-for': ${JSON.stringify(forChild)} }, body: ${JSON.stringify(JSON.stringify(body))} }).then(async (r) => ({ status: r.status, as: r.headers.get('x-gek-as'), body: await r.json() }))`);

try {
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\n`);

  // One family, two children, one approved computer, the lesson approved.
  const f = await httpFamily({ children: ['Adabelle', 'Benedikt'] });
  cleanup.push(() => f.stop());
  const { server } = f;
  const [ada, ben] = f.children;
  const owner = (child) => `${f.familyId}.${child}`;
  const queueKey = (child) => `gek_outbox_v1:${owner(child)}`;
  // The helper signed Adabelle in over HTTP; the browser is a different "window" on the same computer.
  await f.student.post('/api/logout');
  const record = async (child) => (await f.parent.get(`/api/parent/learning?child=${child}`)).json;
  const attemptsOf = async (child, sessionId) => (await f.parent.get(`/api/parent/learning/sessions/${sessionId}?child=${child}`)).json.attempts;

  const page = await openPage('family-computer');
  const tab = lessonPage(page);
  const apiPort = new URL(server.apiOrigin).port;
  const reachable = (yes, p = page) => p.send('Network.setBlockedURLs', { urls: yes ? [] : [`*:${apiPort}/*`] });
  await approve(page, server, f.laptop.cookies.get('gek_d'));
  const signIn = async (name, p = page) => {
    await p.waitFor('#who-title');
    await p.click(`.child-choice[data-child="${name === 'Adabelle' ? ada : ben}"]`);
    await p.waitForText('#picture-who', new RegExp(`Hello, ${name}!`));
    await p.tapPictures(PICTURES);
    await p.waitForText('#student-hello', new RegExp(`Hello, ${name}!`));
  };
  let adaSession;
  let adaLearn;
  let waitingId;

  await step('a computer with two children asks who is learning, and shows only this family', async () => {
    await page.goto(`${server.siteOrigin}/`);
    await page.waitFor('#who-title');
    assert.deepEqual(await page.eval("[...document.querySelectorAll('.child-choice')].map((b) => b.textContent)"), ['Adabelle', 'Benedikt']);
    await page.shot('50-who-is-learning');
    // "That is not me" goes back to the names without signing anyone in.
    await page.click(`.child-choice[data-child="${ben}"]`);
    await page.waitForText('#picture-who', /Hello, Benedikt!/);
    await page.click('#not-me');
    await page.waitFor('#who-title');
    await signIn('Adabelle');
    assert.deepEqual(await keys(page), ['gek_identity_v1', 'gek_signin_v1']);
    const identity = await stored(page, 'gek_identity_v1');
    assert.deepEqual([identity.family, identity.child], [f.familyId, ada]);
    adaSession = identity.session;
    assert.equal(JSON.stringify(identity).includes('Adabelle'), false, 'only opaque ids are kept, never a name');
  });

  await step('Adabelle answers two screens online, then one with the server unreachable: it waits under her own name', async () => {
    await tab.startStage('learn');
    await tab.next();
    await tab.next();
    await page.waitForText('#save-status', /^Saved\.$/);
    adaLearn = (await record(ada)).sessions.find((s) => s.stage === 'learn').id;
    assert.equal((await attemptsOf(ada, adaLearn)).length, 2);
    await reachable(false);
    await tab.next();
    await page.waitForText('#save-status', /Not saved yet: 1 answer is kept on this computer/);
    const queue = await waitingOf(page, owner(ada));
    assert.deepEqual(queue.map((op) => [op.kind, op.owner, op.sessionId]), [['attempt', owner(ada), adaLearn]]);
    waitingId = queue[0].opId;
    assert.equal(await stored(page, 'gek_outbox_v1'), null, 'nothing is kept under the old shared key');
  });

  await step('signing out with the server unreachable keeps Adabelle out: reload, back, and reconnect all show the sign-in, never her lesson', async () => {
    await page.click('#stop-for-now');
    await page.waitFor('#offline-title');
    await page.click('#student-logout');
    await page.waitFor('#signed-out-title');
    assert.deepEqual(await stored(page, 'gek_signed_out_v1').then((m) => m.session), adaSession, 'the mark names the sign-in it ended');
    assert.equal(await stored(page, 'gek_identity_v1'), null);
    assert.equal((await waitingOf(page, owner(ada))).length, 1, 'her waiting answer was not thrown away');
    await page.shot('51-signed-out-offline');
    // "Back" is tried from the grown-ups' page, so that it returns to this page and not out of the site.
    const back = async () => { await page.hash('#/parent'); await sleep(200); await page.eval('history.back()'); };
    for (const again of [() => page.reload(), back, () => page.hash('#/'), () => page.click('#retry-online')]) {
      await again();
      await sleep(150);
      await page.waitFor('#signed-out-title');
      assert.equal(await page.text('#resume-offline'), null, 'no saved lesson is offered');
      assert.equal(await page.text('#student-hello'), null);
    }
    // The server has not been told yet, and the page did not pretend otherwise: her cookie would still work.
    await reachable(true);
    assert.equal((await page.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status, 200, 'until the server is reached, the old sign-in still exists there');
    // The connection is back. The page's first act is to end that sign-in on the server.
    await page.reload();
    await page.waitFor('#who-title');
    assert.equal(await stored(page, 'gek_signed_out_v1'), null, 'the mark is removed once the server has confirmed');
    assert.equal((await page.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status, 401, 'the old sign-in is ended on the server');
    assert.equal((await attemptsOf(ada, adaLearn)).length, 2, 'the waiting answer was not sent while nobody was signed in');
  });

  await step("Benedikt signs in on the same computer: he sees none of Adabelle's work and cannot send it", async () => {
    await signIn('Benedikt');
    assert.equal(await page.text('#waiting-note'), null, "Adabelle's waiting answer is not Benedikt's");
    assert.match(await page.text('.lesson-card'), /Next: Learn\.Start/, 'Benedikt is at the beginning of the lesson');
    await tab.startStage('learn');
    await tab.next();
    await page.waitForText('#save-status', /^Saved\.$/);
    await page.click('#stop-for-now');
    await page.waitFor('#student-hello');
    assert.equal((await waitingOf(page, owner(ada))).length, 1, "Adabelle's answer is still waiting, untouched");
    assert.deepEqual(await waitingOf(page, owner(ben)), [], 'Benedikt has nothing waiting');
    assert.equal((await attemptsOf(ada, adaLearn)).length, 2, "nothing of Adabelle's was sent under Benedikt");
    const bens = (await record(ben)).sessions;
    assert.deepEqual(bens.map((s) => [s.stage, s.attempts]), [['learn', 1]]);
    assert.notEqual(bens[0].id, adaLearn);
    await page.click('#student-logout');
    await page.waitFor('#who-title');
  });

  await step('Adabelle signs in again and her waiting answer is saved, with the id it was given at the time', async () => {
    await signIn('Adabelle');
    const saved = await attemptsOf(ada, adaLearn);
    assert.equal(saved.length, 3);
    assert.equal(saved.some((a) => a.attemptId === waitingId), true, 'the same answer, not a new one');
    assert.deepEqual(await waitingOf(page, owner(ada)), []);
    assert.equal(await page.text('#waiting-note'), null);
    assert.match(await page.text('.lesson-card'), /You are in the middle of: Learn\.Keep going/);
  });

  await step('a sign-in that ends while work is waiting keeps it; it is sent after signing in again', async () => {
    await page.click('.lesson-go[data-action="resume"]');
    await page.waitFor('.lesson[data-stage="learn"]');
    await reachable(false);
    // The last screen: her answer and "finished" are both kept on this computer, not saved.
    await tab.next();
    await page.waitFor('#finish-pending');
    await page.waitForText('#finish-pending-text', /kept on this computer but are not saved yet/);
    const waiting = await waitingOf(page, owner(ada));
    assert.deepEqual(waiting.map((op) => [op.kind, op.owner]), [['attempt', owner(ada)], ['complete', owner(ada)]]);
    // Her parent changes her pictures, which signs her out everywhere. Then the connection returns.
    assert.equal((await f.parent.put(`/api/parent/children/${ada}`, { pictures: PICTURES })).status, 200);
    await reachable(true);
    await page.click('#finish-retry');
    await sleep(300);
    // The page finds she is no longer signed in. Nothing was sent, and nothing was dropped.
    assert.equal((await attemptsOf(ada, adaLearn)).length, 3);
    const kept = await waitingOf(page, owner(ada));
    assert.deepEqual(kept.slice(0, 2).map((op) => op.opId), waiting.map((op) => op.opId), 'the unsent work is kept, in order');
    await page.waitForText('#waiting-note', /Sign in again to send them/);
    await page.reload();
    await signIn('Adabelle');
    assert.equal((await attemptsOf(ada, adaLearn)).length, 4);
    assert.deepEqual((await record(ada)).sessions.map((s) => [s.stage, s.status]), [['learn', 'completed']], 'and the step she finished is finished');
    assert.deepEqual(await waitingOf(page, owner(ada)), []);
  });

  // ---- two tabs ---------------------------------------------------------------------------------
  const second = await openPage('second-window');
  await step("a window still showing Adabelle, after Benedikt signed in from another window, writes nothing for Benedikt, even before it notices", async () => {
    // This window is made deaf to the notice that another window signed someone else in: from its
    // next load on, the page's request to be told about storage changes is dropped. That is the
    // worst case of a late notice: it never arrives. (The second window keeps its notice.)
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: "(() => { const add = window.addEventListener.bind(window); window.addEventListener = (type, ...rest) => (type === 'storage' ? undefined : add(type, ...rest)); })();" });
    await page.reload();
    await page.waitForText('#student-hello', /Hello, Adabelle!/);
    // Adabelle opens her check in the first window.
    await page.click('.check-go[data-stage="mastery"]');
    await page.waitFor('.lesson[data-stage="mastery"]');
    const adaCheck = await page.eval("document.querySelector('.lesson').dataset.session");
    // In the second window, Adabelle is signed out and Benedikt signs in. The sign-in cookie is now Benedikt's.
    await second.send('Page.bringToFront');
    await second.goto(`${server.siteOrigin}/`);
    await second.waitForText('#student-hello', /Hello, Adabelle!/);
    await second.click('#student-logout');
    await signIn('Benedikt', second);
    const before = JSON.stringify([await record(ben), await record(ada)]);

    // Requests the first window prepared for Adabelle now reach a server where Benedikt is signed in.
    const forAda = owner(ada);
    const [answer, start, finish] = [
      await prepared(page, server.apiOrigin, 'POST', `/api/student/sessions/${adaCheck}/attempts`, { attemptId: randomUUID(), itemId: 'g0.0', answer: { index: 0 } }, forAda),
      await prepared(page, server.apiOrigin, 'POST', '/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'guided' }, forAda),
      await prepared(page, server.apiOrigin, 'POST', `/api/student/sessions/${adaCheck}/complete`, {}, forAda),
    ];
    for (const [what, res] of [['answer', answer], ['start', start], ['finish', finish]]) {
      assert.deepEqual([res.status, res.body, res.as], [409, { error: 'wrong_child' }, owner(ben)], what);
    }
    assert.equal(JSON.stringify([await record(ben), await record(ada)]), before, 'nothing was written for Benedikt, and nothing of Adabelle\'s changed');

    // The first window itself: she answers the question on her screen. The page sends it as hers;
    // the server refuses; the page stops showing her lesson and keeps her answer for later.
    await page.send('Page.bringToFront');
    await tab.answer();
    await page.waitFor('#someone-else-title');
    await page.shot('52-someone-else');
    assert.equal(JSON.stringify([await record(ben), await record(ada)]), before, 'still nothing written for anyone');
    assert.equal((await waitingOf(page, owner(ada))).length, 1, "Adabelle's answer is kept under her name");
    assert.equal((await waitingOf(page, owner(ben)) ?? []).length, 0);
    // "Continue" shows who is really signed in now.
    await page.click('#someone-else-continue');
    await page.waitForText('#student-hello', /Hello, Benedikt!/);
    assert.equal(await page.text('#waiting-note'), null);
  });

  await step("a late sign-out meant for Adabelle's earlier sign-in does not sign Benedikt out", async () => {
    const late = await page.fetchStatus(server.apiOrigin, 'POST', '/api/logout', { session: adaSession });
    assert.deepEqual([late.status, JSON.parse(late.body)], [200, { ok: true, ended: false }]);
    assert.equal((await page.fetchStatus(server.apiOrigin, 'GET', '/api/student/me')).status, 200);
    await page.reload();
    await page.waitForText('#student-hello', /Hello, Benedikt!/);
    // A second window that has not been made deaf notices straight away when someone else signs in.
    await second.send('Page.bringToFront');
    await second.reload();
    await second.waitForText('#student-hello', /Hello, Benedikt!/);
    await page.send('Page.bringToFront');
    await page.click('#student-logout');
    await signIn('Adabelle');
    await second.waitFor('#someone-else-title');
    assert.equal((await waitingOf(page, owner(ada)) ?? []).length, 0, "Adabelle's kept answer was sent now that she is signed in again");
  });

  // ---- work kept in the browser from before the upgrade -----------------------------------------
  await step('work kept in the browser before the upgrade is taken up by the child it belonged to, and by nobody else', async () => {
    const old = await preUpgradeFamily({ studentName: 'Eve' });
    cleanup.push(() => old.remove());
    const upgraded = await runServer({ args: old.args });
    cleanup.push(async () => { upgraded.child.kill('SIGTERM'); await upgraded.exited; });
    // After the upgrade the parent adds a second child.
    const parent = new Browser(upgraded);
    assert.equal((await parentLogin(parent, old.passkeys.discoverable)).status, 200);
    const eve = (await parent.get('/api/parent/me')).json.children[0].id;
    const sibling = (await parent.post('/api/parent/children', { displayName: 'Finn' })).json.id;
    assert.equal((await parent.put(`/api/parent/children/${sibling}`, { pictures: PICTURES })).status, 200);
    void setupOperator;

    // A separate browser profile for that household, holding the old, unlabelled queue: one answer
    // to the unfinished practice that never reached the server.
    const { browserContextId } = await browser.cdp.send('Target.createBrowserContext');
    const home = await openPage('upgraded-home', browserContextId);
    await approve(home, upgraded, old.deviceCookie);
    const detail = (await parent.get(`/api/parent/learning/sessions/${old.work.guidedId}?child=${eve}`)).json;
    const item = detail.items[2];
    const attemptId = randomUUID();
    const answer = item.type === 'choice' ? { index: item.answer.index } : { value: item.answer.equals };
    const legacy = JSON.stringify([{ opId: attemptId, kind: 'attempt', sessionId: old.work.guidedId, body: { attemptId, itemId: item.itemId, answer, clientAt: Date.now() }, local: { correct: true } }]);
    await home.goto(`${upgraded.siteOrigin}/`);
    await home.waitFor('#who-title');
    await home.eval(`localStorage.setItem('gek_outbox_v1', ${JSON.stringify(legacy)})`);

    // The sibling, who did not exist when that work was done, signs in first: it is not theirs.
    await home.click(`.child-choice[data-child="${sibling}"]`);
    await home.tapPictures(PICTURES);
    await home.waitForText('#student-hello', /Hello, Finn!/);
    assert.equal(await home.eval("localStorage.getItem('gek_outbox_v1')"), legacy, 'the old work is left exactly as it was');
    assert.equal(await home.text('#waiting-note'), null);
    assert.equal(detail.attempts.length, 2);
    assert.equal((await parent.get(`/api/parent/learning/sessions/${old.work.guidedId}?child=${eve}`)).json.attempts.length, 2, 'and was not sent');
    assert.equal((await parent.get(`/api/parent/learning?child=${sibling}`)).json.sessions.length, 0);
    await home.click('#student-logout');

    // The child it belonged to signs in: it becomes theirs and is saved, with its original id.
    await home.waitFor('#who-title');
    await home.click(`.child-choice[data-child="${eve}"]`);
    await home.tapPictures(PICTURES);
    await home.waitForText('#student-hello', /Hello, Eve!/);
    const after = (await parent.get(`/api/parent/learning/sessions/${old.work.guidedId}?child=${eve}`)).json.attempts;
    assert.deepEqual([after.length, after.some((a) => a.attemptId === attemptId)], [3, true]);
    assert.equal(await home.eval("localStorage.getItem('gek_outbox_v1')"), legacy, 'the old list is read where it is, never moved or removed');
    assert.deepEqual((await queueRecords(home)).old.map((r) => [r.list, r.owner.endsWith(`.${eve}`), r.opId, r.state]), [['legacy', true, attemptId, 'stored']], 'what was done with it is on record, under the child it belonged to');
    assert.match(await home.text('.lesson-card'), /You are in the middle of: Practice together\.Keep going/);
    assert.equal(OLD_PACK, PACK);
    assert.deepEqual(home.problems, []);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    const expected = /ERR_BLOCKED_BY_CLIENT|Failed to load resource|ERR_INTERNET_DISCONNECTED|status of 40[19]/;
    assert.deepEqual(page.problems.filter((p) => !expected.test(String(p))), []);
    assert.deepEqual(second.problems.filter((p) => !expected.test(String(p))), []);
  });

  console.log(`\nFamilies browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nFamilies browser check FAILED: ${err.stack ?? err}`);
} finally {
  if (browser) await browser.close();
  for (const done of cleanup.reverse()) { try { await done(); } catch { /* already stopped */ } }
}
process.exit(failed ? 1 : 0);
