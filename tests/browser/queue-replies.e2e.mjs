#!/usr/bin/env node
// Answer-queue repair, in real Chrome: late and duplicate replies to a "finished"
// (docs/ANSWER_QUEUE_REPAIR.md, "How a reply is applied", "A finished names what it has seen",
// "Each request has a version"). Checks Q18f, Q18g, Q18h, Q18i, Q18j and Q18l.
//
// A request that Codex's cases pause inside the server is here kept back in the page before it
// leaves, which the server cannot tell apart: it arrives late, carrying what it was sent with. The
// pause between the server's own read and write is checked in tests/unit/completion-seen.test.mjs.
//
//   node tests/browser/queue-replies.e2e.mjs
import assert from 'node:assert/strict';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const COMPLETE = 'POST .*/complete$';
const sessionOf = async (tab, sid) => (await queueRecords(tab.page)).sessions.find((r) => r.sessionId === sid);
const stateOf = async (tab, sid) => (await sessionOf(tab, sid))?.state;
const outcomeOf = (sent, opId) => sent.results.find(([id]) => id === opId)?.[1];
const waitingOps = async (tab, sid) => (await queueRecords(tab.page)).ops.filter((o) => o.sessionId === sid && o.state === 'waiting').map((o) => o.opId);
const storeMissing = async (lab, tab, sid, items) => {
  for (const item of items) assert.equal((await tab.keepAnswer(sid, item.id)).admitted, true);
  assert.deepEqual([(await tab.flush()).waiting, (await lab.server(sid)).attempts.length >= items.length], [0, true]);
};

/** Tab B sends the first "finished" and its refusal is kept back; tab A's refusal is applied. */
async function refusedInBoth(lab, a, b, answered) {
  const { sid, items } = await lab.fresh(answered);
  const first = await a.keepFinished(sid);
  await b.hold(COMPLETE, 'reply', 1);
  await b.begin('late');
  await b.held('reply');
  assert.deepEqual(outcomeOf(await a.flush(), first.opId), { state: 'refused', code: 'stage_incomplete' });
  assert.equal(await stateOf(a, sid), 'unfinished');
  return { sid, items, first };
}

async function lateRefusal(lab, a, b) {
  await step("Q18f: Codex's interleaving: a late refusal of the first \"finished\" does not reopen a step the second one is closing", async () => {
    const { sid, items } = await refusedInBoth(lab, a, b, 2);
    await storeMissing(lab, a, sid, items.slice(2));
    const second = await a.keepFinished(sid);
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('second');
    await a.held('request');
    // Tab A has read that nothing waits. Now tab B's refusal of the FIRST "finished" arrives. (Tab
    // B then goes on to send the second one itself, as any tab may; that request is kept back too.)
    await b.hold(COMPLETE, 'request');
    await b.release('reply');
    await b.held('request');
    assert.deepEqual([await stateOf(b, sid), (await sessionOf(b, sid)).closedBy], ['closing', second.opId], 'the late refusal changed nothing');
    const retry = await b.keepAnswer(sid, items[0].id);
    assert.deepEqual([retry.admitted, retry.why], [false, 'closing']);
    await a.release('request');
    assert.equal(outcomeOf(await a.result('second'), second.opId).state, 'stored');
    await b.holdNothing();
    await b.release('request');
    await b.result('late');
    for (const tab of [a, b]) await tab.flush();
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(retry.opId)], ['completed', 4, false], 'no answer reached the server after the "finished"');
  });

  await step('Q18f (control): with both refusals applied before the second "finished", the retry is admitted and stored first', async () => {
    const { sid, items } = await refusedInBoth(lab, a, b, 2);
    await b.release('reply');
    await b.result('late');
    assert.equal(await stateOf(b, sid), 'unfinished');
    await storeMissing(lab, a, sid, items.slice(2));
    const retry = await b.keepAnswer(sid, items[0].id);
    const second = await a.keepFinished(sid);
    assert.equal(retry.admitted, true);
    assert.equal(outcomeOf(await a.flush(), second.opId).state, 'stored');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(retry.opId)], ['completed', 5, true]);
  });

  await step('Q18g: a refusal of an earlier "finished" released after a later one was stored: the step stays closed', async () => {
    const { sid, items } = await refusedInBoth(lab, a, b, 2);
    await storeMissing(lab, a, sid, items.slice(2));
    const second = await a.keepFinished(sid);
    assert.equal(outcomeOf(await a.flush(), second.opId).state, 'stored');
    await b.release('reply');
    await b.result('late');
    assert.equal(await stateOf(b, sid), 'closed');
    assert.equal((await b.keepAnswer(sid, items[0].id)).admitted, false, 'nothing is reopened');
    assert.deepEqual(await waitingOps(a, sid), []);
    assert.equal((await lab.server(sid)).attempts.length, 4);
  });
}

async function sameFinishedTwice(lab, a, b) {
  for (const [firstTab, secondTab, order] of [[a, b, 'A then B'], [b, a, 'B then A']]) {
    await step(`Q18h: one "finished" sent by two tabs and stored twice, replies applied ${order}: one outcome, and a newer one waiting is not dropped`, async () => {
      const { sid } = await lab.fresh(4);
      const finished = await a.keepFinished(sid);
      for (const tab of [a, b]) { await tab.hold(COMPLETE, 'reply', 1); await tab.begin('twice'); await tab.held('reply'); }
      const newer = await a.keepFinished(sid);
      await firstTab.release('reply');
      const one = await firstTab.result('twice');
      await secondTab.release('reply');
      const two = await secondTab.result('twice');
      assert.deepEqual([outcomeOf(one, finished.opId).state, outcomeOf(two, finished.opId).state], ['stored', 'stored'], 'both tabs were told the truth: the server stored it');
      assert.equal([one, two].some((r) => outcomeOf(r, newer.opId)?.state === 'stored'), true, 'the newer "finished" was sent and settled, not dropped');
      assert.deepEqual([await stateOf(a, sid), await waitingOps(a, sid), (await lab.server(sid)).status], ['closed', [], 'completed']);
      assert.equal((await queueRecords(a.page)).sessions.filter((r) => r.sessionId === sid).length, 1, 'one session record');
    });

    await step(`Q18h: one "finished" sent by two tabs and refused twice, replies applied ${order}: one outcome and no second notice`, async () => {
      const { sid, items } = await lab.fresh(2);
      const notices = (await a.state()).notCounted;
      const finished = await a.keepFinished(sid);
      for (const tab of [a, b]) { await tab.hold(COMPLETE, 'reply', 1); await tab.begin('twice'); await tab.held('reply'); }
      await firstTab.release('reply');
      const one = await firstTab.result('twice');
      await secondTab.release('reply');
      const two = await secondTab.result('twice');
      assert.deepEqual([outcomeOf(one, finished.opId), outcomeOf(two, finished.opId)], [{ state: 'refused', code: 'stage_incomplete' }, { state: 'refused', code: 'stage_incomplete' }]);
      assert.deepEqual([await stateOf(a, sid), await waitingOps(a, sid), (await a.state()).notCounted], ['unfinished', [], notices]);
      assert.deepEqual((await a.state()).unfinished.filter((id) => id === sid), [sid], 'reported as not finished once');
      await storeMissing(lab, a, sid, items.slice(2));
      const again = await a.keepFinished(sid);
      assert.equal(outcomeOf(await a.flush(), again.opId).state, 'stored');
      assert.equal((await lab.server(sid)).status, 'completed');
    });
  }
}

/** Tab B's copy of the first "finished" is kept back before it leaves; tab A's is refused. */
async function pausedDuplicate(lab, a, b) {
  const { sid, items } = await lab.fresh(2);
  const first = await a.keepFinished(sid);
  await b.hold(COMPLETE, 'request', 1);
  await b.begin('paused');
  await b.held('request');
  return { sid, items, first };
}

async function duplicateStillRunning(lab, a, b) {
  await step("Q18i: Codex's fourth case: a duplicate \"finished\" that arrives after the step moved on is refused as out of date, not completed", async () => {
    const { sid, items, first } = await pausedDuplicate(lab, a, b);
    assert.deepEqual(outcomeOf(await a.flush(), first.opId), { state: 'refused', code: 'stage_incomplete' });
    await storeMissing(lab, a, sid, items.slice(2));
    const retry = await a.keepAnswer(sid, items[0].id);
    assert.equal(retry.admitted, true, 'admission reopened, and the retry is left waiting');
    const before = (await b.sent(COMPLETE)).length;
    await b.release('request');
    const late = await b.result('paused');
    assert.equal(outcomeOf(late, first.opId), undefined, 'the duplicate settled nothing');
    assert.equal((await b.sent(COMPLETE)).length, before, 'and was not sent again');
    assert.equal(outcomeOf(late, retry.opId).state, 'stored', 'the retry is then stored');
    const between = await lab.server(sid);
    assert.deepEqual([between.status, between.attempts.filter((id) => id === retry.opId).length, between.attempts.length], ['in-progress', 1, 5]);
    assert.equal((await sessionOf(a, sid)).seen, 5, 'the count the server reported is kept');
    const again = await a.keepFinished(sid);
    assert.equal(outcomeOf(await a.flush(), again.opId).state, 'stored');
    assert.deepEqual([(await lab.server(sid)).status, await stateOf(a, sid)], ['completed', 'closed']);
  });

  await step('Q18i (control): with both copies decided before the missing answers, both are refused for the same reason', async () => {
    const { sid, items, first } = await pausedDuplicate(lab, a, b);
    await b.release('request');
    assert.deepEqual(outcomeOf(await b.result('paused'), first.opId), { state: 'refused', code: 'stage_incomplete' });
    assert.equal(outcomeOf(await a.flush(), first.opId), undefined, 'already settled: nothing left to send');
    await storeMissing(lab, a, sid, items.slice(2));
    await a.keepFinished(sid);
    await a.flush();
    assert.equal((await lab.server(sid)).status, 'completed');
  });

  await step('Q18j: the same with the first reply lost: the step is completed only by a request that counted every answer', async () => {
    const { sid, items, first } = await pausedDuplicate(lab, a, b);
    // Tab A's request is refused by the server, but tab A never hears: it still has the step closing.
    await a.hold(COMPLETE, 'reply', 1);
    await a.begin('lost');
    await a.held('reply');
    assert.equal(await stateOf(a, sid), 'closing');
    assert.equal((await a.keepAnswer(sid, items[2].id)).admitted, false, 'no answer is admitted here meanwhile');
    for (const item of items.slice(2)) assert.equal((await lab.family.send(sid, item.id, { seen: true })).status, 200);
    await b.release('request');
    const late = await b.result('paused');
    assert.equal(outcomeOf(late, first.opId).state, 'stored', 'refused as out of date, sent again with the new count, and stored');
    assert.equal((await b.sent(COMPLETE)).length >= 2, true);
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length], ['completed', 4], 'completed holding exactly the answers that were counted');
    await a.release('reply');
    await a.result('lost');
    assert.equal(await stateOf(a, sid), 'closed', 'the lost refusal, arriving at last, changes nothing');
  });

  await step('Q18j: the same with the second tab closed while its request was on its way', async () => {
    const { sid, items, first } = await pausedDuplicate(lab, a, b);
    assert.deepEqual(outcomeOf(await a.flush(), first.opId), { state: 'refused', code: 'stage_incomplete' });
    await storeMissing(lab, a, sid, items.slice(2));
    const retry = await a.keepAnswer(sid, items[0].id);
    // The tab is gone (reloaded: its page and its kept-back request no longer exist). The request
    // it had sent reaches the server all the same, with the count it was sent with. It is sent
    // here by the test, as that same signed-in child, because a closed tab cannot be made to.
    await b.page.reload();
    const orphan = await lab.family.student.post(`/api/student/sessions/${sid}/complete`, { seen: 2 });
    assert.deepEqual([orphan.status, orphan.json.error, orphan.json.attempts >= 4], [409, 'session_changed', true]);
    assert.equal((await lab.server(sid)).status, 'in-progress');
    await a.flush();
    assert.equal((await lab.server(sid)).attempts.filter((id) => id === retry.opId).length, 1, 'the retry is stored, once');
    const again = await a.keepFinished(sid);
    await a.flush();
    await b.flush();
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length, await waitingOps(a, sid)], ['completed', 5, []], again.opId);
  });
}

/** Tab B's "finished" with count 1 is refused as incomplete and that reply kept back; another device stores the rest. */
async function staleRefusalHeld(lab, a, b) {
  const { sid, items } = await lab.fresh(1);
  const finished = await a.keepFinished(sid);
  await b.hold(COMPLETE, 'reply', 1);
  await b.begin('stale');
  await b.held('reply');
  for (const item of items.slice(1)) assert.equal((await lab.family.send(sid, item.id, { seen: true })).status, 200);
  return { sid, items, finished };
}

async function versions(lab, a, b) {
  await step("Q18l: Codex's fifth case: a refusal from before the count was refreshed does not reopen the step while the refreshed request is on its way", async () => {
    const { sid, items, finished } = await staleRefusalHeld(lab, a, b);
    // Tab A's request with count 1 is answered "out of date"; the refreshed one is kept back.
    await a.hold(COMPLETE, 'reply', 1);
    await a.begin('refresh');
    await a.held('reply');
    await a.hold(COMPLETE, 'request', 1);
    await a.release('reply');
    await a.held('request');
    assert.deepEqual([(await sessionOf(a, sid)).seen, (await queueRecords(a.page)).ops.find((o) => o.opId === finished.opId).version > 1], [4, true]);
    await b.hold(COMPLETE, 'request');
    await b.release('reply');
    await b.held('request');
    assert.deepEqual([await stateOf(b, sid), (await sessionOf(b, sid)).seen], ['closing', 4], 'the old refusal changed nothing');
    assert.equal((await b.keepAnswer(sid, items[0].id)).admitted, false);
    await a.release('request');
    assert.equal(outcomeOf(await a.result('refresh'), finished.opId).state, 'stored');
    await b.holdNothing();
    await b.release('request');
    await b.result('stale');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, await stateOf(a, sid)], ['completed', 4, 'closed']);
  });

  await step('Q18l: an out-of-date reply released late does not lower the count', async () => {
    const { sid, items } = await lab.fresh(4);
    const finished = await a.keepFinished(sid);
    // Tab A learns the count is 4 and its request is kept back before it leaves.
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('newer');
    await a.held('request');
    assert.equal((await lab.family.send(sid, items[0].id, { seen: true })).json.attempts, 5);
    // Tab B's request, also with 4, is answered "out of date, the count is 5"; that reply is kept back.
    await b.hold(COMPLETE, 'reply', 1);
    await b.begin('old');
    await b.held('reply');
    assert.equal((await lab.family.send(sid, items[1].id, { seen: true })).json.attempts, 6);
    // Tab A's request arrives and is answered "the count is 6". Its refreshed request is kept back.
    await a.hold(COMPLETE, 'request', 1);
    await a.release('request');
    await a.held('request');
    assert.equal((await sessionOf(a, sid)).seen, 6, 'tab A has learnt the count is 6');
    await b.release('reply');
    const old = await b.result('old');
    assert.equal((await sessionOf(a, sid)).seen, 6, 'the older reply saying 5 did not lower it');
    await a.release('request');
    const done = [await a.result('newer'), old];
    assert.equal(done.some((r) => outcomeOf(r, finished.opId)?.state === 'stored'), true);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', 6]);
  });

  await step('Q18l (control): with the old refusal applied before any refresh, the step is unfinished and takes answers again', async () => {
    const { sid, items, finished } = await staleRefusalHeld(lab, a, b);
    await b.release('reply');
    assert.deepEqual(outcomeOf(await b.result('stale'), finished.opId), { state: 'refused', code: 'stage_incomplete' });
    assert.equal(await stateOf(b, sid), 'unfinished');
    const retry = await b.keepAnswer(sid, items[0].id);
    assert.equal(retry.admitted, true);
    const again = await a.keepFinished(sid);
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, retry.opId).state, outcomeOf(sent, again.opId).state], ['stored', 'stored']);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', 5]);
  });
}

await runChecks('Answer-queue checks, late and duplicate replies', async (lab) => {
  const [a, b] = [await lab.tab('one'), await lab.tab('two')];
  await lateRefusal(lab, a, b);
  await sameFinishedTwice(lab, a, b);
  await duplicateStillRunning(lab, a, b);
  await versions(lab, a, b);
  for (const tab of [a, b]) assert.deepEqual(tab.page.problems.filter((p) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|409/.test(String(p))), []);
});
