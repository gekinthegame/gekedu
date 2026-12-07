#!/usr/bin/env node
// Browser check for two findings of Codex's slice 0 audit (docs/PHASE_2B_SLICE_0_AUDIT.md):
//   S0-F2  a due review, and a review that was set aside, stay reachable while optional lesson
//          work is open;
//   S0-F4  switching is refused while answers are still waiting, both when they cannot be sent
//          and when this computer cannot read its own queue.
// The lesson state is prepared over HTTP with a synthetic family; Chrome then shows the student's
// real screens with that student's session.
//
//   node tests/browser/open-check-states.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { waitingCount } from '../helpers/queue-page.mjs';
import { randomUUID } from 'node:crypto';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { httpFamily } from '../helpers/lesson-family.mjs';
import { lessonPage } from '../helpers/lesson-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const families = [];
const fingerprint = "document.querySelector('#prompt').textContent + '|' + (document.querySelector('svg.base-ten')?.getAttribute('aria-label') ?? '') + '|' + [...document.querySelectorAll('#choices button')].map((b) => b.textContent).join(',')";

/** Show the site in `page` as this family's signed-in student. */
async function asStudent(page, f) {
  for (const [name, value] of f.student.cookies) {
    await page.send('Network.setCookie', { name, value, url: f.server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
  }
  await page.goto(`${f.server.siteOrigin}/`);
  await page.waitFor('#student-hello');
}
const buttons = (page) => page.eval("[...document.querySelectorAll('.lesson-card button')].map((b) => [b.className.split(' ').pop(), b.dataset.stage ?? '', b.dataset.action ?? b.dataset.state ?? '', b.textContent])");

try {
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\n`);

  // ---- S0-F2 -------------------------------------------------------------------------------------
  const a = await httpFamily();
  families.push(a);
  const pageA = await openPage('reviews');
  const tabA = lessonPage(pageA);
  let learnId;
  let reviewId;
  let questionThree;

  await step('S0-F2: with optional Learn open after mastery, a due review is offered', async () => {
    await a.play('mastery');
    await a.goToDay(1);
    await a.play('mastery');
    await a.goToDay(2);
    learnId = (await a.start('learn')).json.session.id;
    const state = await a.lesson();
    assert.deepEqual([state.mastered, state.open.stage, state.check.kind, state.check.action], [true, 'learn', 'review', 'start']);
    await asStudent(pageA, a);
    assert.match(await pageA.text('.lesson-card'), /You are in the middle of: Learn\.Keep going/);
    assert.deepEqual((await buttons(pageA)).find((b) => b[1] === 'review'), ['check-go', 'review', 'start', 'Do your review']);
    assert.equal(await pageA.text('.check-tries'), null, 'the daily-tries text belongs to the mastery check only');
    await pageA.shot('40-review-due-offered');
  });

  await step('S0-F2: the review starts from there, Learn is set aside, and two answers are given', async () => {
    await pageA.click('.check-go[data-stage="review"]');
    await pageA.waitFor('.lesson[data-stage="review"]');
    for (let n = 1; n <= 2; n += 1) {
      await tabA.atQuestion(n, 5);
      await tabA.answer();
      await pageA.waitForText('#neutral-ack', /^Answer saved\.$/);
      await tabA.next();
    }
    await tabA.atQuestion(3, 5);
    questionThree = await pageA.eval(fingerprint);
    const state = await a.lesson();
    reviewId = state.open.sessionId;
    assert.deepEqual([state.open.stage, state.setAside.map((s) => s.sessionId)], ['review', [learnId]]);
    await pageA.click('#stop-for-now');
    await pageA.waitFor('#student-hello');
  });

  await step('S0-F2: back in Learn, the set-aside review is offered and resumes at the same question with its answers', async () => {
    await pageA.click('.step-go[data-stage="learn"]');
    await pageA.waitFor('.lesson[data-stage="learn"]');
    await pageA.click('#stop-for-now');
    await pageA.waitFor('#student-hello');
    const state = await a.lesson();
    assert.deepEqual([state.open.sessionId, state.check.action, state.check.sessionId, state.check.setAside], [learnId, 'resume', reviewId, true]);
    assert.deepEqual((await buttons(pageA)).find((b) => b[1] === 'review'), ['check-go', 'review', 'resume', 'Go back to your review']);
    await pageA.shot('41-review-set-aside-offered');
    await pageA.click('.check-go[data-stage="review"]');
    await pageA.waitFor('.lesson[data-stage="review"]');
    await tabA.atQuestion(3, 5);
    assert.equal(await pageA.eval(fingerprint), questionThree, 'the same question, not a fresh review');
    const now = await a.lesson();
    assert.equal(now.open.sessionId, reviewId, 'the same review session');
    assert.equal((await a.detail(reviewId)).attempts.length, 2);
    assert.equal((await a.overview()).sessions.filter((s) => s.stage === 'review').length, 1);
    assert.deepEqual(pageA.problems, []);
  });

  // ---- S0-F4 -------------------------------------------------------------------------------------
  const b = await httpFamily();
  families.push(b);
  const pageB = await openPage('queue');
  let sid;
  const stateOf = async () => { const s = await b.lesson(); return [s.open.sessionId, s.open.stage, s.setAside.length, s.check.triesToday]; };
  // Each child's waiting answers are kept under that child's own key, and each one says whose it is.
  const OWNER = `${b.familyId}.${b.student.childId}`;
  const KEY = `gek_outbox_v1:${OWNER}`;
  const queued = () => pageB.eval(`JSON.parse((window.__realGet ?? Storage.prototype.getItem).call(localStorage, '${KEY}') ?? '[]').length`);

  await step('S0-F4: with an answer waiting that cannot be sent, the switch is refused and nothing changes', async () => {
    const learn = await b.start('learn');
    sid = learn.json.session.id;
    await asStudent(pageB, b);
    const attemptId = randomUUID();
    const op = { opId: attemptId, kind: 'attempt', sessionId: sid, body: { attemptId, itemId: learn.json.items[0].id, answer: { seen: true }, clientAt: Date.now() }, local: {}, owner: OWNER };
    await pageB.eval(`localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify([op]))})`);
    await pageB.send('Network.setBlockedURLs', { urls: ['*api/student/sessions/*/attempts'] });
    await pageB.click('.check-go');
    await pageB.waitForText('#home-error', /Your answers are still waiting to be saved/);
    assert.deepEqual(await stateOf(), [sid, 'learn', 0, 0]);
    assert.equal(await queued(), 1);
    await pageB.send('Network.setBlockedURLs', { urls: [] });
  });

  await step('S0-F4: when this computer cannot read its queue, the switch is refused with a plain message; the answer stays waiting', async () => {
    await pageB.eval("window.__realGet = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k.startsWith('gek_outbox_v1:')) throw new DOMException('storage unavailable', 'SecurityError'); return window.__realGet.call(this, k); }");
    await pageB.click('.check-go');
    await pageB.waitForText('#home-error', /This computer cannot check whether your answers are saved, so nothing was changed\. Tell your grown-up\./);
    assert.equal(await pageB.eval("document.querySelector('.lesson[data-stage=\"mastery\"]')"), null, 'the check did not start');
    assert.deepEqual(await stateOf(), [sid, 'learn', 0, 0], 'Learn is still open, nothing set aside, no try used');
    assert.equal(await queued(), 1, 'the waiting answer is still there');
    assert.equal((await b.detail(sid)).attempts.length, 0);
    await pageB.shot('42-queue-unreadable-refused');
  });

  await step('S0-F4: a damaged queue is not treated as empty: the switch is refused and the stored queue is left as it was', async () => {
    await pageB.eval('Storage.prototype.getItem = window.__realGet');
    const good = await pageB.eval(`localStorage.getItem('${KEY}')`);
    // Cut off mid-write; a value that is not a list; a list holding something that is not an answer;
    // then entries with real ids that are not one of the two operations this page queues (S0-F4b):
    // an answer with no body, an entry with no kind (must never be sent as "finish"), an unknown
    // kind, an answer whose id does not match, an answer that is not an object, a finish carrying
    // extra data, an id that is not an id, and a good answer followed by a damaged entry.
    const [op] = JSON.parse(good);
    const without = (o, key) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));
    const shapes = [
      [without(op, 'body')],
      [{ ...without(op, 'kind'), body: {} }],
      [without(op, 'kind')],
      [{ ...op, kind: 'finish' }],
      [{ ...op, body: { ...op.body, attemptId: randomUUID() } }],
      [{ ...op, body: { ...op.body, answer: 'seen' } }],
      [{ ...op, body: without(op.body, 'itemId') }],
      [{ ...op, kind: 'complete', body: { percent: 100 } }],
      [{ ...op, sessionId: 'not-an-id' }],
      [op, { opId: randomUUID(), sessionId: sid }],
      [{ ...op, owner: `${b.familyId}.some-other-child` }],
      [without(op, 'owner')],
    ].map((list) => JSON.stringify(list));
    for (const damaged of [good.slice(0, 25), '{"opId":"x"}', '[null]', ...shapes]) {
      await pageB.eval(`localStorage.setItem('${KEY}', ${JSON.stringify(damaged)})`);
      await pageB.eval("document.querySelector('#home-error').textContent = ''");
      await pageB.click('.check-go');
      await pageB.waitForText('#home-error', /This computer cannot check whether your answers are saved, so nothing was changed\. Tell your grown-up\./);
      assert.equal(await pageB.eval("document.querySelector('.lesson[data-stage=\"mastery\"]')"), null, 'the check did not start');
      assert.deepEqual(await stateOf(), [sid, 'learn', 0, 0], 'Learn is still open, nothing set aside, no try used');
      assert.equal(await pageB.eval(`localStorage.getItem('${KEY}')`), damaged, 'the damaged queue was not written over');
      assert.deepEqual([(await b.detail(sid)).session.status, (await b.detail(sid)).attempts.length], ['in-progress', 0], 'nothing from a damaged queue reached the server');
    }
    await pageB.eval(`localStorage.setItem('${KEY}', ${JSON.stringify(good)})`);
    await pageB.eval("window.__realGet = Storage.prototype.getItem");
  });

  await step('S0-F4: once the queue can be read again, the waiting answer is saved first and then the switch happens', async () => {
    await pageB.eval('Storage.prototype.getItem = window.__realGet');
    await pageB.click('.check-go');
    await pageB.waitFor('.lesson[data-stage="mastery"]');
    assert.equal((await b.detail(sid)).attempts.length, 1, 'the Learn answer reached the server before Learn was set aside');
    assert.equal(await queued(), 1, 'the old list is only read: it still holds the entry');
    assert.equal(await waitingCount(pageB), 0, 'and the page counts nothing as waiting');
    const s = await b.lesson();
    assert.deepEqual([s.open.stage, s.setAside.map((x) => x.sessionId), s.check.triesToday], ['mastery', [sid], 1]);
    assert.deepEqual(pageB.problems.filter((p) => !/storage unavailable|ERR_BLOCKED_BY_CLIENT|Failed to load resource/.test(String(p))), []);
  });

  console.log(`\nOpen-check states browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nOpen-check states browser check FAILED: ${err.stack ?? err}`);
} finally {
  if (browser) await browser.close();
  for (const f of families) await f.stop();
}
process.exit(failed ? 1 : 0);
