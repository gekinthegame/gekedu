#!/usr/bin/env node
// Answer-queue repair, in real Chrome: pages running the new code (docs/ANSWER_QUEUE_REPAIR.md).
// Checks Q1, Q2, Q3 (new code), Q4, Q7 (a damaged record), Q9, Q10, Q13 (a refusal with storage
// failing), Q16, Q17, Q19 and Q20.
//
//   node tests/browser/queue-tabs.e2e.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords, blockQueue, unblockQueue } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const ATTEMPTS = 'POST .*/attempts$';

/** Two tabs keep answers at the same moment, over and over. Returns the ids each tab kept. */
async function keepTogether(a, b, sid, items, rounds) {
  const kept = [];
  for (let n = 0; n < rounds; n += 1) {
    const item = items[n % items.length].id;
    const both = await Promise.all([a.keepAnswer(sid, item), b.keepAnswer(sid, item)]);
    for (const one of both) { assert.equal(one.admitted, true); kept.push(one.opId); }
  }
  return kept;
}

async function addingAndSending(lab, a, b) {
  const { family } = lab;
  const learn = (await family.start('learn')).json;
  const sid = learn.session.id;

  await step('Q1, Q17: two tabs keep answers at the same moment, many times: none is lost and both see one order', async () => {
    const kept = await keepTogether(a, b, sid, learn.items, 8);
    const { ops } = await queueRecords(a.page);
    assert.equal(ops.length, 16);
    assert.deepEqual([...kept].sort(), ops.map((o) => o.opId).sort(), 'every answer either tab kept is there');
    assert.equal(new Set(ops.map((o) => o.seq)).size, 16, 'order numbers never repeat');
    assert.deepEqual(ops.map((o) => o.seq), ops.map((o) => o.seq).sort((x, y) => x - y));
    assert.deepEqual((await a.state()).answers, (await b.state()).answers, 'both tabs will send in the same order');
    assert.deepEqual((await a.state()).answers, ops.map((o) => o.opId));
  });

  await step('Q2, Q3: one tab keeps answers while the other is sending and removing: every one reaches the server once', async () => {
    const before = (await a.state()).answers;
    await a.hold(ATTEMPTS, 'reply', 1);
    await a.begin('first');
    await a.held('reply');
    // Tab A has read the queue and is waiting for a reply; tab B adds now. On the old code this is
    // the moment an answer was written over.
    const late = await keepTogether(b, b, sid, learn.items, 2);
    await a.release('reply');
    const first = await a.result('first');
    const second = await b.flush();
    assert.deepEqual([first.reason, second.reason, second.waiting], [null, null, 0]);
    const stored = (await lab.server(sid)).attempts;
    assert.equal(stored.length, 20);
    assert.deepEqual([...stored].sort(), [...before, ...late].sort(), 'nothing lost, nothing twice');
    assert.deepEqual(stored.slice(0, 16), before, 'stored in the one order both tabs saw');
    assert.equal((await queueRecords(a.page)).ops.length, 0);
  });

  await step('Q4: a tab closed in the middle of keeping an answer leaves the whole answer or none of it', async () => {
    // These go to the last two screens, which have had fewer tries: the server keeps ten a question.
    for (const [n, delay] of [0, 0, 1, 3, 8].entries()) {
      const closing = await lab.tab(`closing-${n}`);
      const opId = randomUUID();
      const op = { opId, kind: 'attempt', sessionId: sid, body: { attemptId: opId, itemId: learn.items[2 + (n % 2)].id, answer: { seen: true }, clientAt: 1 }, local: {} };
      await closing.page.eval(`(() => { window.lab.keepAnswer(${JSON.stringify(op)}); return true; })()`);
      if (delay) await sleep(delay);
      await lab.browser.cdp.send('Target.closeTarget', { targetId: closing.page.targetId });
      await sleep(150);
      const found = (await queueRecords(a.page)).ops.filter((o) => o.opId === opId);
      assert.ok(found.length <= 1);
      for (const o of found) assert.deepEqual([o.state, o.kind, o.sessionId, o.body, typeof o.digest, o.label.question], ['waiting', 'attempt', sid, op.body, 'string', `Question ${op.body.itemId}`], 'the whole record');
      assert.equal((await a.state()).waiting, found.length, 'and the page reports exactly what is there');
    }
    assert.equal((await a.flush()).waiting, 0);
  });
  return { sid, items: learn.items };
}

async function unreadable(lab, a, { sid, items }) {
  await step('Q7, Q20: a damaged record is left as it is and reported, and does not stop other answers', async () => {
    const good = await a.keepAnswer(sid, items[1].id);
    // The record is damaged where it is kept: its body is gone.
    await a.page.eval(`new Promise((resolve, reject) => {
      const open = indexedDB.open('gek_queue_v2');
      open.onsuccess = () => {
        const t = open.result.transaction('ops', 'readwrite');
        t.objectStore('ops').add({ owner: ${JSON.stringify(lab.owner)}, opId: ${JSON.stringify(randomUUID())}, kind: 'attempt', sessionId: ${JSON.stringify(sid)}, state: 'waiting' });
        t.oncomplete = () => { open.result.close(); resolve(true); };
        t.onabort = () => reject(t.error);
      };
    })`);
    const sent = await a.flush();
    assert.deepEqual([sent.reason, sent.damaged, sent.waiting], [null, 1, 0]);
    assert.equal(sent.results.find(([id]) => id === good.opId)[1].state, 'stored', 'the good answer was sent');
    const { ops } = await queueRecords(a.page);
    assert.deepEqual(ops.map((o) => [o.state, o.body]), [['waiting', undefined]], 'the damaged record is exactly as it was');
    await a.page.reload();
    await a.page.waitForText('#queue-unreadable', /cannot check whether your answers are saved/);
    await a.page.eval(`new Promise((resolve) => { const open = indexedDB.open('gek_queue_v2'); open.onsuccess = () => { const t = open.result.transaction('ops', 'readwrite'); t.objectStore('ops').clear(); t.oncomplete = () => { open.result.close(); resolve(true); }; }; })`);
  });

  await step('Q20: when the queue cannot be read, nothing is sent from a partial picture', async () => {
    const kept = await a.keepAnswer(sid, items[2].id);
    const before = (await a.sent(ATTEMPTS)).length;
    await blockQueue(a.page);
    const sent = await a.flush();
    assert.deepEqual([sent.reason, sent.results.length], ['storage', 0]);
    assert.equal((await a.state()).unreadable, true, 'no count is given, not a zero');
    assert.equal((await a.sent(ATTEMPTS)).length, before, 'no request left the page');
    await unblockQueue(a.page);
    assert.equal((await a.flush()).results.find(([id]) => id === kept.opId)[1].state, 'stored');
  });
}

async function refusals(lab, a, learn) {
  const { family } = lab;
  const tab = a.page;
  await step('Q9: an answer refused for good is kept with its reason; the page says not counted, also after a reload, and never "Saved"', async () => {
    assert.equal((await family.complete(learn.sid)).status, 200);
    await tab.reload();
    await tab.click('.lesson-go[data-stage="guided"]');
    await tab.waitFor('.lesson[data-stage="guided"]');
    const sid = await tab.eval("document.querySelector('.lesson').dataset.session");
    // The step is finished from somewhere else while this screen is still open on its first question.
    await family.answerAll(sid);
    if (await tab.eval("Boolean(document.querySelector('#answer-number'))")) await tab.type('#answer-number', '1'); else await tab.click('#choices button');
    await tab.click('#check');
    await tab.waitForText('#answer-error', /^That answer was not counted\. Please tell your grown-up\.$/);
    assert.match(await tab.text('#save-status'), /^1 answer was not counted\. Ask your grown-up to look at it\.$/);
    const { ops } = await queueRecords(tab);
    assert.deepEqual(ops.map((o) => [o.state, o.reason, o.sessionId, o.label.step, typeof o.refusedAt]), [['refused', 'session_completed', sid, 'Practice together', 'number']]);
    assert.equal(Object.keys(ops[0].body.answer).length, 1, 'the answer itself is kept');
    await tab.reload();
    await tab.waitForText('#not-counted-note', /^1 answer was not counted/);
    assert.equal(await tab.text('#waiting-note'), null, 'it is not shown as waiting');
    for (let n = 0; n < 3; n += 1) assert.equal((await a.flush()).notCounted, 1, 'sending again neither removes nor resends it');
    assert.equal((await lab.server(sid)).attempts.includes(ops[0].opId), false);
    assert.equal((await a.state()).waiting, 0);
  });
}

async function notFinished(lab, a) {
  const { family } = lab;
  const tab = a.page;
  let sid;
  await step('Q19: a "finished" refused because a question has no answer: the page says not finished, also after a reload', async () => {
    const guided = (await family.start('practice')).json;
    sid = guided.session.id;
    const first = guided.items[0];
    const answer = first.type === 'choice' ? { index: first.answer.index } : { value: first.answer.equals };
    assert.equal((await family.send(sid, first.id, answer)).status, 200);
    // A copy of the step kept on this computer says every question was answered; the server has one.
    const attempts = guided.items.map((item) => ({ attemptId: randomUUID(), itemId: item.id, answer, correct: true }));
    await tab.eval(`localStorage.setItem(${JSON.stringify(`gek_lesson_v1:${lab.owner}`)}, ${JSON.stringify(JSON.stringify({ session: guided.session, items: guided.items, attempts }))})`);
    await tab.send('Network.setBlockedURLs', { urls: [`${lab.apiOrigin}/*`] });
    await tab.reload();
    await tab.waitFor('#resume-offline');
    await tab.send('Network.setBlockedURLs', { urls: [] });
    await tab.click('#resume-offline');
    await tab.waitForText('#finish-pending-text', /^This part is not finished yet\. A question still needs an answer\./);
    assert.equal(await tab.text('#stage-done'), null);
    assert.match(await tab.text('#not-counted-note'), /^1 answer was not counted/, 'the earlier uncounted answer is still shown');
    assert.deepEqual((await queueRecords(tab)).sessions.filter((r) => r.sessionId === sid).map((r) => [r.state, r.reason, r.seen]), [['unfinished', 'stage_incomplete', 1]]);
    assert.equal((await lab.server(sid)).status, 'in-progress');
    await tab.click('#finish-retry');
    await tab.waitForText('.lesson-unfinished', /^This part is not finished yet\. A question still needs an answer\.$/);
    await tab.reload();
    await tab.waitForText('.lesson-unfinished', /not finished yet/);
  });

  await step('Q19: answers are admitted again, the page never says everything is saved, and a second "finished" succeeds', async () => {
    await tab.click('.lesson-go[data-action="resume"]');
    await tab.waitFor('.lesson[data-stage="practice"]');
    const { items } = await family.detail(sid);
    for (const item of items.slice(1)) {
      await tab.waitFor('#check');
      if (item.type === 'choice') await tab.click(`#choices button[data-index="${item.answer.index}"]`); else await tab.type('#answer-number', String(item.answer.equals));
      await tab.click('#check');
      await tab.waitFor('#feedback-right');
      assert.match(await tab.text('#save-status'), /^1 answer was not counted/, 'nothing waiting is not shown as all saved');
      await tab.click('#next');
    }
    await tab.waitForText('#stage-done', /You finished: Practice on your own/);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    assert.deepEqual((await queueRecords(tab)).sessions.filter((r) => r.sessionId === sid).map((r) => r.state), ['closed']);
  });
}

async function missingLesson(lab, a) {
  const { family } = lab;
  await step('Q10: while a lesson file is missing its answer waits and others go on; once restored it is stored once, the same answer', async () => {
    const practice = (await family.start('guided')).json;
    const check = (await family.start('mastery', { setAside: practice.session.id })).json;
    const db = new DatabaseSync(path.join(family.server.dataDir, 'gek.sqlite'));
    const pinned = db.prepare('SELECT pack_sha256 AS h FROM learning_session WHERE id = ?').get(practice.session.id).h;
    db.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run('0'.repeat(64), practice.session.id);
    const held = await a.keepAnswer(practice.session.id, practice.items[0].id, { value: 1 });
    const other = await a.keepAnswer(check.session.id, check.items[0].id, check.items[0].type === 'choice' ? { index: 0 } : { value: 1 });
    const sent = await a.flush();
    assert.deepEqual([sent.reason, sent.waiting, sent.held, sent.notCounted], [null, 1, 1, 1]);
    assert.equal(sent.results.find(([id]) => id === other.opId)[1].state, 'stored', "the other step's answer was sent meanwhile");
    assert.deepEqual((await queueRecords(a.page)).ops.filter((o) => o.opId === held.opId).map((o) => [o.state, o.body.answer]), [['waiting', { value: 1 }]]);
    assert.deepEqual((await lab.server(practice.session.id)).attempts, []);
    db.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run(pinned, practice.session.id);
    db.close();
    for (let n = 0; n < 2; n += 1) await a.flush();
    assert.deepEqual((await lab.server(practice.session.id)).attempts, [held.opId], 'stored once, under the same id');
    assert.equal((await a.state()).waiting, 0);
  });

  await step('Q13: when storage fails in the middle of a step and the server refuses the answer, the page says it was not counted and that no note could be kept', async () => {
    const tab = a.page;
    await tab.reload();
    await tab.click('.lesson-go[data-action="resume"]');
    await tab.waitFor('.lesson[data-stage="mastery"]');
    const sid = await tab.eval("document.querySelector('.lesson').dataset.session");
    // The check is finished on another device while this screen is open, and then storage fails.
    await family.answerAll(sid);
    const before = JSON.stringify(await queueRecords(tab));
    await blockQueue(tab);
    if (await tab.eval("Boolean(document.querySelector('#answer-number'))")) await tab.type('#answer-number', '1'); else await tab.click('#choices button');
    await tab.click('#check');
    await tab.waitForText('#answer-error', /^That answer was not counted, and this computer could not keep a note of it\. Please tell your grown-up\.$/);
    assert.equal(await tab.text('#neutral-ack'), null);
    assert.doesNotMatch(await tab.text('#save-status'), /Saved/);
    await unblockQueue(tab);
    assert.equal(JSON.stringify(await queueRecords(tab)), before, 'nothing was kept, and the page did not say it was');
  });
}

async function blockedFromTheStart(lab) {
  const { family } = lab;
  await step('Q16: with storage blocked from the first page load the page says it cannot check, shows no zero, and changes nothing', async () => {
    const page = await lab.browser.openPage('blocked');
    for (const [cookie, value] of family.student.cookies) await page.send('Network.setCookie', { name: cookie, value, url: lab.apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: "IDBFactory.prototype.open = function () { throw new DOMException('blocked', 'SecurityError'); };" });
    await page.goto(`${lab.siteOrigin}/`);
    await page.waitFor('#student-hello');
    await page.waitForText('#queue-unreadable', /^This computer cannot check whether your answers are saved\. Tell your grown-up\.$/);
    assert.equal(await page.text('#waiting-note'), null, 'no count is shown');
    // Nothing can be started or changed from a page that cannot check its queue (the existing rule
    // S0-F4), so no answer can be given here. An answer given when storage fails in the middle of a
    // step is sent directly and counts only when confirmed: tests/browser/lesson.e2e.mjs, C12.
    const before = JSON.stringify((await family.overview()).sessions);
    await page.click('.lesson-card button');
    await page.waitForText('#home-error', /^This computer cannot check whether your answers are saved, so nothing was changed\. Tell your grown-up\.$/);
    assert.equal(await page.eval("document.querySelector('.lesson')"), null);
    assert.equal(JSON.stringify((await family.overview()).sessions), before, 'nothing changed on the server');
    assert.deepEqual(page.problems.filter((p) => !/ERR_BLOCKED_BY_CLIENT|Failed to load resource|blocked/.test(String(p))), []);
  });
}

await runChecks('Answer-queue checks, new pages', async (lab) => {
  const [a, b] = [await lab.tab('one'), await lab.tab('two')];
  const learn = await addingAndSending(lab, a, b);
  await unreadable(lab, a, learn);
  await refusals(lab, a, learn);
  await notFinished(lab, a);
  await missingLesson(lab, a);
  await blockedFromTheStart(lab);
  for (const tab of [a, b]) assert.deepEqual(tab.page.problems.filter((p) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|blocked|409|422/.test(String(p))), []);
});
