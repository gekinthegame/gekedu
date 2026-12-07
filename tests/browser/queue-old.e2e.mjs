#!/usr/bin/env node
// Answer-queue repair, in real Chrome: a page still running the code from before the repair, beside
// pages running the new code (docs/ANSWER_QUEUE_REPAIR.md, deliverable 2 and "Old pages").
// Checks Q3 (control), Q5, Q6a, Q6b, Q6c, Q6d, Q6f, Q18d, Q18m and Q21.
//
// The old page is a real tab whose site files are the preserved copy from before the repair, byte
// for byte. It is driven by clicks, and stopped with Chrome's debugger where its timing matters.
//
//   node tests/browser/queue-old.e2e.mjs
import assert from 'node:assert/strict';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { lessonPage } from '../helpers/lesson-page.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const ATTEMPTS = 'POST .*/attempts$';
const COMPLETE = 'POST .*/complete$';
const BLOCK = { urls: ['*/attempts', '*/complete'] };
const blocked = (tab, on) => tab.page.send('Network.setBlockedURLs', on ? BLOCK : { urls: [] });
const outcomeOf = (sent, opId) => sent.results.find(([id]) => id === opId)?.[1];
const once = (list, id) => list.filter((x) => x === id).length;

async function oldAgainstOld(lab, old, a) {
  let sid;
  await step('Q3 (control): on the old code, two pages adding at the arranged moment lose an answer', async () => {
    await blocked(old, true);
    await old.page.click('.lesson-go[data-stage="learn"]');
    await old.page.waitFor('.lesson[data-stage="learn"]');
    sid = await old.page.eval("document.querySelector('.lesson').dataset.session");
    const second = await lab.oldTab('old-two');
    await blocked(second, true);
    await second.page.click('.lesson-go[data-action="resume"]');
    await second.page.waitForText('#lesson-where', /· 1 of 4$/);
    // The first old page has read the (empty) list and is stopped just before writing it back.
    await old.debug.stopBeforeListWrite();
    old.page.click('#next').catch(() => {});
    await old.debug.stopped();
    await second.page.click('#next');
    await second.page.waitForText('#save-status', /Not saved yet: 1 answer/);
    const theirs = JSON.parse(await a.oldList(lab.owner)).map((op) => op.opId);
    assert.equal(theirs.length, 1);
    await old.debug.goOn();
    await old.page.waitForText('#save-status', /Not saved yet: 1 answer/);
    const after = JSON.parse(await a.oldList(lab.owner)).map((op) => op.opId);
    assert.deepEqual([after.length, after.includes(theirs[0])], [1, false], "the second page's answer was written over: the defect this repair is for");
    await lab.browser.cdp.send('Target.closeTarget', { targetId: second.page.targetId });
  });
  return sid;
}

async function oldListIsOnlyRead(lab, old, a, sid) {
  let ids;
  await step('Q5, Q6c: answers waiting in the old list are each sent once; ten more sends store nothing twice and never change the list', async () => {
    await old.page.click('#next');
    await old.page.waitForText('#save-status', /Not saved yet: 2 answers/);
    const bytes = await a.oldList(lab.owner);
    ids = JSON.parse(bytes).map((op) => op.opId);
    const before = (await a.sent(ATTEMPTS)).length;
    const sent = await a.flush();
    assert.deepEqual([sent.reason, sent.waiting, ids.map((id) => outcomeOf(sent, id).state)], [null, 0, ['stored', 'stored']]);
    for (let n = 0; n < 10; n += 1) assert.equal((await a.flush()).results.length, 0);
    assert.equal((await a.sent(ATTEMPTS)).length, before + 2, 'two requests in all');
    assert.deepEqual((await lab.server(sid)).attempts, ids);
    assert.equal(await a.oldList(lab.owner), bytes, 'the old list is byte for byte as the old page left it');
    const records = (await queueRecords(a.page)).old.map((r) => [r.list, r.opId, r.state, r.bytes]);
    assert.deepEqual(records.sort(), ids.map((id) => ['child', id, 'stored', undefined]).sort(), 'each is on record as stored, holding no copy of the answer');
  });

  await step('Q6a: the old page adds while the new page is sending: both answers reach the server once, and the old list holds what the old page wrote', async () => {
    await old.debug.stopBeforeListWrite();
    old.page.click('#next').catch(() => {});
    await old.debug.stopped();
    // The old page has read its list and is about to write it back with one more entry.
    const mine = await a.keepAnswer(sid, (await lab.family.detail(sid)).items[0].itemId);
    assert.equal(outcomeOf(await a.flush(), mine.opId).state, 'stored');
    await old.debug.goOn();
    await old.page.waitForText('#save-status', /Not saved yet: 3 answers/);
    const list = JSON.parse(await a.oldList(lab.owner)).map((op) => op.opId);
    assert.deepEqual(list.slice(0, 2), ids, 'what the old page wrote: its earlier entries');
    assert.equal(list.length, 3);
    assert.equal(outcomeOf(await a.flush(), list[2]).state, 'stored');
    const stored = (await lab.server(sid)).attempts;
    assert.deepEqual([stored.length, once(stored, mine.opId), once(stored, list[2])], [4, 1, 1]);
    ids = list;
  });

  await step('Q6b: the old page confirms and removes its entries while the new page sends the newest: one row each, both pages report it stored', async () => {
    await blocked(old, false);
    await old.hold(ATTEMPTS, 'reply', 1);
    await old.page.click('#next');
    await old.held('reply');
    const newest = JSON.parse(await a.oldList(lab.owner)).at(-1).opId;
    assert.equal(outcomeOf(await a.flush(), newest).state, 'stored', 'the new page sent it first');
    await old.release('reply');
    await old.page.waitForText('#stage-done', /You finished: Learn/);
    assert.equal(await old.page.text('#done-saved'), 'Saved.');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, once(server.attempts, newest)], ['completed', 5, 1]);
    assert.equal(await a.oldList(lab.owner), '[]', 'the old page emptied its own list');
    await old.page.click('#stage-continue');
    await old.page.waitFor('#student-hello');
  });
}

async function sameEntryTwice(lab, old, a) {
  const tab = lessonPage(old.page);
  let sid;
  await step('Q6d: a new page closed after the server\'s reply and before its record is written: the next send gets the stored outcome, one row', async () => {
    await blocked(old, true);
    await tab.startStage('guided');
    sid = await old.page.eval("document.querySelector('.lesson').dataset.session");
    await tab.answer();
    await old.page.waitForText('#save-status', /Not saved yet: 1 answer/);
    const entry = JSON.parse(await a.oldList(lab.owner))[0].opId;
    // A new page opens and sends the entry at once, as every page does when it loads. Its reply is
    // kept back, and the page is closed before it arrives.
    const closing = await lab.tab('closing', { init: `window.gate.hold(${JSON.stringify(ATTEMPTS)}, 'reply', 1);` });
    await closing.held('reply');
    await lab.browser.cdp.send('Target.closeTarget', { targetId: closing.page.targetId });
    assert.deepEqual((await lab.server(sid)).attempts, [entry], 'the server has it');
    assert.equal((await queueRecords(a.page)).old.some((r) => r.opId === entry), false, 'and no record of that was written');
    assert.equal(outcomeOf(await a.flush(), entry).state, 'stored');
    assert.deepEqual((await lab.server(sid)).attempts, [entry], 'still one row');
  });

  await step('Q21: the old page and the new page send the same entry at the same moment: one row, the same outcome to both', async () => {
    await blocked(old, false);
    await old.page.click('#next');
    await tab.atQuestion(2, 5).catch(() => old.page.waitFor('#check'));
    await old.hold(ATTEMPTS, 'request', 1);
    await a.hold(ATTEMPTS, 'request', 1);
    await tab.answer();
    await old.held('request');
    const entry = JSON.parse(await a.oldList(lab.owner)).at(-1).opId;
    await a.begin('together');
    await a.held('request');
    await Promise.all([old.release('request'), a.release('request')]);
    assert.equal(outcomeOf(await a.result('together'), entry).state, 'stored');
    await old.page.waitForText('#save-status', /^Saved\.$/);
    assert.equal(once((await lab.server(sid)).attempts, entry), 1);
  });
  return sid;
}

async function limitForOldPages(lab, old, a, sid) {
  await step('Q18d: the stated limit: an old page\'s retry added after the new sender\'s read is refused by the server and kept as not counted; no page shows it as saved', async () => {
    const tab = lessonPage(old.page);
    await old.page.click('#next');
    await old.page.waitFor('#check');
    // Every question gets its first try from another device, so the step can be finished.
    const { items, attempts } = await lab.family.detail(sid);
    const answered = new Set(attempts.map((x) => x.itemId));
    for (const item of items.filter((i) => !answered.has(i.itemId))) {
      assert.equal((await lab.family.send(sid, item.itemId, item.type === 'choice' ? { index: item.answer.index } : { value: item.answer.equals })).status, 200);
    }
    // The new page knows the server's count, as it does when it has opened the step itself. (With
    // an out-of-date count its "finished" is refused once and sent again, and by then it has seen
    // the old page's answer and sends that first: the limit below does not arise.)
    await a.page.eval(`import('./js/outbox.js').then((m) => m.noteSeen(${JSON.stringify(sid)}, ${items.length})).then(() => true)`);
    const finished = await a.keepFinished(sid);
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('finishing');
    await a.held('request');
    // The new sender has read both queues. Only now does the old page add its answer.
    await blocked(old, true);
    await tab.answer();
    await old.page.waitForText('#save-status', /Not saved yet: 1 answer/);
    const late = JSON.parse(await a.oldList(lab.owner)).at(-1).opId;
    await a.release('request');
    // The same send goes on to the old page's entry, which it now finds in the old list.
    const sent = await a.result('finishing');
    assert.equal(outcomeOf(sent, finished.opId).state, 'stored');
    assert.deepEqual(outcomeOf(sent, late), { state: 'refused', code: 'session_completed' });
    assert.equal((await a.flush()).results.length, 0, 'and it is not sent again');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.includes(late)], ['completed', false]);
    assert.deepEqual((await queueRecords(a.page)).old.filter((r) => r.opId === late).map((r) => [r.state, r.reason, typeof r.bytes]), [['refused', 'session_completed', 'string']]);
    assert.equal((await a.state()).notCounted, 1);
    assert.doesNotMatch(await old.page.text('#save-status'), /^Saved/);
  });
}

async function oldFinished(lab, old, a) {
  await step('Q18m: a "finished" found in the old list is sent by the new code with the count, follows the same rules, and the list does not change', async () => {
    // The old page sends its refused retry itself and drops it without a trace, as it always did.
    await blocked(old, false);
    await old.page.reload();
    await old.page.waitFor('#student-hello');
    await blocked(old, true);
    await old.page.click('.step-go[data-stage="learn"]');
    await old.page.waitFor('.lesson[data-stage="learn"]');
    const sid = await old.page.eval("document.querySelector('.lesson').dataset.session");
    for (let n = 0; n < 4; n += 1) { await old.page.click('#next'); await sleep(80); }
    await old.page.waitForText('#finish-pending-text', /kept on this computer but are not saved yet/);
    const bytes = await a.oldList(lab.owner);
    const mine = JSON.parse(bytes).filter((op) => op.sessionId === sid);
    assert.deepEqual(mine.map((op) => op.kind), ['attempt', 'attempt', 'attempt', 'attempt', 'complete']);
    const sent = await a.flush();
    assert.deepEqual(mine.map((op) => outcomeOf(sent, op.opId)?.state), ['stored', 'stored', 'stored', 'stored', 'stored']);
    assert.deepEqual((await a.sentBodies(COMPLETE)).at(-1), '{"seen":4}', 'sent with the count of answers');
    const records = await queueRecords(a.page);
    assert.deepEqual(records.old.filter((r) => r.opId === mine[4].opId).map((r) => [r.kind, r.state]), [['complete', 'stored']]);
    assert.deepEqual(records.sessions.filter((r) => r.sessionId === sid).map((r) => [r.state, r.closedBy]), [['closed', mine[4].opId]]);
    assert.equal((await a.keepAnswer(sid, mine[0].body.itemId)).admitted, false, 'the step is closed to answers here');
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', 4]);
    assert.equal(await a.oldList(lab.owner), bytes);
  });
}

await runChecks('Answer-queue checks, an old page beside new pages', async (lab) => {
  const a = await lab.tab('new');
  const old = await lab.oldTab('old');
  assert.equal(await old.page.eval("typeof window.lab"), 'undefined');
  const learn = await oldAgainstOld(lab, old, a);
  await oldListIsOnlyRead(lab, old, a, learn);
  const guided = await sameEntryTwice(lab, old, a);
  await limitForOldPages(lab, old, a, guided);
  await oldFinished(lab, old, a);
  await step('Q6f: through all of this, the page running the new code made no write or removal on any old list', async () => {
    assert.deepEqual(await a.oldListWrites(), []);
    assert.ok((await old.oldListWrites()).length > 0, 'the old page wrote its list, and the hook saw it');
  });
  assert.deepEqual(a.page.problems.filter((p) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|409/.test(String(p))), []);
});
