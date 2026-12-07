#!/usr/bin/env node
// Answer-queue repair, in real Chrome: keeping a "finished" closes its step to new answers
// (docs/ANSWER_QUEUE_REPAIR.md, deliverable 4). Checks Q18a, Q18b, Q18c, Q18e and Q18k.
//
//   node tests/browser/queue-finish.e2e.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const ATTEMPTS = 'POST .*/attempts$';
const COMPLETE = 'POST .*/complete$';
const stateOf = async (tab, sid) => (await queueRecords(tab.page)).sessions.find((r) => r.sessionId === sid)?.state;
const outcomeOf = (sent, opId) => sent.results.find(([id]) => id === opId)?.[1].state;

async function control(lab, a) {
  await step('Q18a (control): a retry kept before the "finished" is stored before the "finished" is sent', async () => {
    const { sid, items } = await lab.fresh(4);
    const retry = await a.keepAnswer(sid, items[0].id);
    const finished = await a.keepFinished(sid);
    assert.deepEqual([retry.admitted, finished.kept], [true, true]);
    const before = (await a.sent(`${ATTEMPTS}|${COMPLETE}`)).length;
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, retry.opId), outcomeOf(sent, finished.opId)], ['stored', 'stored']);
    assert.deepEqual((await a.sent(`${ATTEMPTS}|${COMPLETE}`)).slice(before).map((k) => k.split('/').pop()), ['attempts', 'complete'], 'in that order');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.at(-1)], ['completed', 5, retry.opId]);
    assert.equal(await stateOf(a, sid), 'closed');
  });
}

async function notAdmitted(lab, a, b) {
  await step('Q18b: a retry tried in another tab after the "finished" was kept is not admitted: never sent, never waiting, shown as not counted', async () => {
    const { sid, items } = await lab.fresh(3);
    // Tab B shows the last screen of the step.
    await b.page.reload();
    await b.page.click('.lesson-go[data-action="resume"]');
    await b.page.waitForText('#lesson-where', /· 4 of 4$/);
    // Tab A answers that screen and keeps the "finished". Its sender has read that nothing is
    // waiting, and is stopped there, before the "finished" leaves.
    const last = await a.keepAnswer(sid, items[3].id);
    assert.equal(outcomeOf(await a.flush(), last.opId), 'stored');
    const finished = await a.keepFinished(sid);
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('finishing');
    await a.held('request');
    const sentByB = (await b.sent(ATTEMPTS)).length;
    await b.page.click('#next');
    await b.page.waitForText('#answer-error', /^This part is being finished, or is finished, on another screen\. That answer was not counted\.$/);
    assert.match(await b.page.text('#save-status'), /^1 answer was not counted/);
    assert.equal((await b.state()).waiting, 0, 'never shown as waiting');
    const kept = (await queueRecords(b.page)).ops.filter((o) => o.kind === 'attempt');
    assert.deepEqual(kept.map((o) => [o.state, o.reason, o.sessionId, o.label.step]), [['not-admitted', 'closed-here', sid, 'Learn']]);
    await a.release('request');
    assert.equal(outcomeOf(await a.result('finishing'), finished.opId), 'stored');
    for (const tab of [a, b]) await tab.flush();
    assert.equal((await b.sent(ATTEMPTS)).length, sentByB, 'tab B sent no answer');
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(kept[0].opId)], ['completed', 4, false], 'the server received no answer after the "finished"');
    // A notice of it stays for the parent; hiding is checked with the parent's view.
    assert.equal((await b.state()).notCounted, 1);
    await b.page.eval(`new Promise((resolve) => { const open = indexedDB.open('gek_queue_v2'); open.onsuccess = () => { const t = open.result.transaction('ops', 'readwrite'); t.objectStore('ops').clear(); t.oncomplete = () => { open.result.close(); resolve(true); }; }; })`);
    await b.page.reload();
  });

  /** One run of Q18c. `order` is 'retry first', 'finished first', or 'together' (whichever the browser runs first). */
  const oneRun = async (order, run) => {
    const { sid, items } = await lab.fresh(4);
    const keepRetry = () => b.keepAnswer(sid, items[0].id);
    const keepFinished = () => a.keepFinished(sid);
    let retry;
    let finished;
    if (order === 'retry first') { retry = await keepRetry(); finished = await keepFinished(); }
    if (order === 'finished first') { finished = await keepFinished(); retry = await keepRetry(); }
    if (order === 'together') [retry, finished] = run % 2 ? (await Promise.all([keepFinished(), keepRetry()])).reverse() : await Promise.all([keepRetry(), keepFinished()]);
    assert.equal(finished.kept, true);
    await Promise.all([a.flush(), b.flush()]);
    await a.flush();
    const server = await lab.server(sid);
    const record = (await queueRecords(a.page)).ops.find((o) => o.opId === retry.opId);
    assert.equal(server.status, 'completed', `${order}, run ${run}`);
    if (retry.admitted) assert.deepEqual([server.attempts.length, server.attempts.includes(retry.opId), record], [5, true, undefined], `${order}, run ${run}: stored before the "finished"`);
    else assert.deepEqual([server.attempts.length, record.state, record.reason], [4, 'not-admitted', 'closed-here'], `${order}, run ${run}: not admitted`);
    assert.equal((await queueRecords(a.page)).ops.some((o) => o.state === 'refused'), false, 'never admitted and then refused');
    return retry.admitted;
  };

  await step('Q18c: a retry and a "finished" kept at the same moment, many times: the retry is stored before the "finished" or not admitted, never admitted and then refused', async () => {
    // Each order on its own first, so that both outcomes are certainly exercised.
    assert.equal(await oneRun('retry first', 0), true, 'kept before the "finished": admitted');
    assert.equal(await oneRun('finished first', 0), false, 'kept after the "finished": not admitted');
    // Then released together. Which is first is up to the browser; either way one of the two outcomes holds.
    const seen = { stored: 0, notAdmitted: 0 };
    for (let run = 0; run < 8; run += 1) seen[(await oneRun('together', run)) ? 'stored' : 'notAdmitted'] += 1;
    console.log(`       (released together: stored before the "finished" in ${seen.stored} runs, not admitted in ${seen.notAdmitted})`);
  });
}

async function waitsBehindAnswers(lab, a) {
  await step('Q18e: with no connection, a "finished" is not sent before the waiting answers of its step', async () => {
    const { sid, items } = await lab.fresh(3);
    const last = await a.keepAnswer(sid, items[3].id);
    const finished = await a.keepFinished(sid);
    await a.page.send('Network.setBlockedURLs', { urls: ['*/attempts'] });
    const before = (await a.sent(COMPLETE)).length;
    const blocked = await a.flush();
    assert.deepEqual([blocked.reason, blocked.waiting], ['offline', 1]);
    assert.equal((await a.sent(COMPLETE)).length, before, 'the "finished" did not leave');
    assert.deepEqual([(await lab.server(sid)).status, await stateOf(a, sid)], ['in-progress', 'closing'], 'the step stays closing while it waits');
    await a.page.send('Network.setBlockedURLs', { urls: [] });
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, last.opId), outcomeOf(sent, finished.opId)], ['stored', 'stored']);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', 4]);
  });

  await step('Q18e: while the lesson file is missing, a "finished" is not sent before the waiting answers of its step', async () => {
    const { sid, items } = await lab.fresh(3);
    const db = new DatabaseSync(path.join(lab.family.server.dataDir, 'gek.sqlite'));
    const pinned = db.prepare('SELECT pack_sha256 AS h FROM learning_session WHERE id = ?').get(sid).h;
    db.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run('0'.repeat(64), sid);
    const last = await a.keepAnswer(sid, items[3].id);
    const finished = await a.keepFinished(sid);
    const before = (await a.sent(COMPLETE)).length;
    const held = await a.flush();
    assert.deepEqual([held.reason, held.waiting, held.held], [null, 1, 1]);
    assert.equal((await a.sent(COMPLETE)).length, before, 'the "finished" did not leave');
    db.prepare('UPDATE learning_session SET pack_sha256 = ? WHERE id = ?').run(pinned, sid);
    db.close();
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, last.opId), outcomeOf(sent, finished.opId)], ['stored', 'stored']);
    assert.equal((await lab.server(sid)).status, 'completed');
  });
}

async function anotherDevice(lab, a) {
  await step('Q18k: another device stores an answer while a "finished" waits: it is sent again with the new count and completes, never shown as refused', async () => {
    const { sid, items } = await lab.fresh(4);
    const uncounted = (await a.state()).notCounted;
    const finished = await a.keepFinished(sid);
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('finishing');
    await a.held('request');
    const elsewhere = await lab.family.send(sid, items[1].id, { seen: true });
    assert.deepEqual([elsewhere.status, elsewhere.json.attempts], [200, 5]);
    const before = (await a.sent(COMPLETE)).length;
    await a.release('request');
    const sent = await a.result('finishing');
    assert.equal(outcomeOf(sent, finished.opId), 'stored');
    assert.equal((await a.sent(COMPLETE)).length, before + 1, 'sent once more, with the new count');
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length, await stateOf(a, sid)], ['completed', 5, 'closed']);
    assert.deepEqual([(await a.state()).notCounted, (await a.state()).unfinished], [uncounted, []], 'no new notice, and the step is not marked unfinished');
  });
}

await runChecks('Answer-queue checks, finishing a step', async (lab) => {
  const [a, b] = [await lab.tab('one'), await lab.tab('two')];
  await control(lab, a);
  await notAdmitted(lab, a, b);
  await waitsBehindAnswers(lab, a);
  await anotherDevice(lab, a);
  for (const tab of [a, b]) assert.deepEqual(tab.page.problems.filter((p) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|409/.test(String(p))), []);
});
