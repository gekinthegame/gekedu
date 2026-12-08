#!/usr/bin/env node
// Answer-queue repair, in real Chrome: re-audit findings QB-R1 and QB-R2 of
// docs/QUEUE_STEP_B_REAUDIT.md, both about finishing a step.
//
// QB-R1: the screen after a finished step says "Saved." alone only when nothing else is open. An
// answer that was not counted, or a record this computer cannot read, is still said there.
//
// QB-R2: a damaged record is never sent, so nothing waits for it. A damaged answer does not hold
// its step's "finished" back, and a damaged "finished" does not keep its step closed to answers.
//
// QB-R3 (docs/QUEUE_STEP_B_REAUDIT_2.md): a step left closing by a damaged "finished" stays closing
// while another "finished" of it will be sent, so no answer is admitted that it could overtake.
// The server still refuses a "finished" while a question has no answer, and a "finished" still
// waits behind every answer of its step that will be sent.
//
// The pages, the server, the database and the sign-in are real. Damage is written into the
// browser's storage by the test, in the shapes checks Q7 and QB-I2 use.
//
//   node tests/browser/queue-done.e2e.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const CANNOT_CHECK = 'This computer cannot check whether your answers are saved. Tell your grown-up.';
const SAVED_WITH_MORE = 'This part is finished and saved.';
const ATTEMPTS = 'POST .*/attempts$';
const COMPLETE = 'POST .*/complete$';

const until = async (read, what, timeout = 8000) => {
  const started = Date.now();
  for (;;) {
    const value = await read();
    if (value) return value;
    if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${what}`);
    await sleep(40);
  }
};
const outcomeOf = (sent, opId) => sent.results.find(([id]) => id === opId)?.[1];
const sessionRecord = async (page, sid) => (await queueRecords(page)).sessions.find((r) => r.sessionId === sid);
const opRecord = async (page, opId) => (await queueRecords(page)).ops.find((o) => o.opId === opId);
/** One change to the queue database, made by the test: `change` is given the transaction `t`. */
const inQueue = (page, change) => page.eval(`new Promise((resolve, reject) => {
  const open = indexedDB.open('gek_queue_v2');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const t = open.result.transaction(['ops', 'sessions', 'old'], 'readwrite');
    ${change}
    t.oncomplete = () => { open.result.close(); resolve(true); };
    t.onabort = () => reject(t.error);
  };
})`);
const emptyQueue = (page) => inQueue(page, "t.objectStore('ops').clear();");
/** What the screen after a step shows about saving: every line of it, or null where there is none. */
const doneScreen = (page) => page.eval(`(() => {
  const q = (s) => document.querySelector(s);
  return {
    saved: q('#done-saved') ? [q('#done-saved').textContent, q('#done-saved').className] : null,
    cannotCheck: q('#queue-unreadable')?.textContent ?? null,
    notCounted: q('#not-counted-note')?.textContent ?? null,
    waiting: q('#waiting-note')?.textContent ?? null,
  };
})()`);

/** Everything the checks do on the one page. */
function onPage(lab, a) {
  const { page } = a;
  /** A new Learn step, open on the page at its first screen. */
  const openStep = async () => {
    const { sid, items } = await lab.fresh(0);
    await page.reload();
    await page.waitFor('#student-hello');
    await page.click('.lesson-go[data-action="resume"]');
    await page.waitForText('#lesson-where', new RegExp(`· 1 of ${items.length}$`));
    return { sid, items };
  };
  /** Read every screen of the step. Returns the line under each screen after the first. */
  const readAll = async (items, end = '#stage-done') => {
    const lines = [];
    for (let n = 1; n <= items.length; n += 1) {
      await page.click('#next');
      if (n === items.length) { await page.waitFor(`${end}, #answer-error:not(:empty)`); break; }
      await page.waitForText('#lesson-where', new RegExp(`· ${n + 1} of ${items.length}$`));
      lines.push(await page.text('#save-status'));
    }
    assert.equal(await page.text('#answer-error'), null, 'every answer was taken');
    return lines;
  };
  const toLessons = async () => { await page.click('#stage-continue'); await page.waitFor('#student-hello'); };
  /** A record in the shape of a waiting answer of this step, with no answer in it. */
  const damagedAnswer = async (sid) => {
    const record = { owner: lab.owner, opId: randomUUID(), kind: 'attempt', sessionId: sid, state: 'waiting' };
    await inQueue(page, `t.objectStore('ops').add(${JSON.stringify(record)});`);
    return record;
  };
  return { page, openStep, readAll, toLessons, damagedAnswer };
}

async function whatTheScreenSays(lab, a, p) {
  const { page } = p;
  const oldList = `gek_outbox_v1:${lab.owner}`;

  await step('QB-R1 (control): with nothing else open the screen after a step says "Saved." and nothing more', async () => {
    const { sid, items } = await p.openStep();
    assert.deepEqual(await p.readAll(items), items.slice(1).map(() => 'Saved.'));
    assert.match(await page.text('#stage-done'), /^You finished: Learn$/);
    assert.deepEqual(await doneScreen(page), { saved: ['Saved.', 'save-status saved'], cannotCheck: null, notCounted: null, waiting: null });
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    await p.toLessons();
  });

  await step('QB-R1: with a damaged list from an older page the step is finished and saved, and the screen still says this computer cannot check', async () => {
    const { sid, items } = await p.openStep();
    await page.eval(`localStorage.setItem(${JSON.stringify(oldList)}, '{'); true`);
    assert.deepEqual(await p.readAll(items), items.slice(1).map(() => CANNOT_CHECK));
    assert.deepEqual(await doneScreen(page), { saved: [SAVED_WITH_MORE, 'save-status waiting'], cannotCheck: CANNOT_CHECK, notCounted: null, waiting: null });
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    assert.deepEqual([(await a.state()).damaged, await a.oldList(lab.owner)], [1, '{'], 'the damaged list is left as it is');
    await p.toLessons();
    assert.equal(await page.text('#queue-unreadable'), CANNOT_CHECK, 'the lessons page says the same');
    await page.eval(`localStorage.removeItem(${JSON.stringify(oldList)}); true`);
  });

  await step('QB-R1: with an answer of the same step that the server refused, the step is finished and saved, and the screen still says one answer was not counted', async () => {
    const { sid, items } = await p.openStep();
    // The real server refuses an answer to a question the step does not have.
    const refused = await a.keepAnswer(sid, 'no-such-question');
    assert.equal(refused.admitted, true);
    assert.equal(outcomeOf(await a.flush(), refused.opId).state, 'refused');
    const lines = await p.readAll(items);
    for (const line of lines) assert.match(line, /^1 answer was not counted\./);
    const screen = await doneScreen(page);
    assert.deepEqual([screen.saved, screen.cannotCheck, screen.waiting], [[SAVED_WITH_MORE, 'save-status waiting'], null, null]);
    assert.match(screen.notCounted, /^1 answer was not counted\. Ask your grown-up to look at it\.$/);
    const server = await lab.server(sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(refused.opId)], ['completed', items.length, false]);
    assert.equal((await opRecord(page, refused.opId)).state, 'refused', 'the refused answer is kept');
    await p.toLessons();
    assert.match(await page.text('#not-counted-note'), /^1 answer was not counted\./, 'the lessons page says the same');
    await emptyQueue(page);
  });
}

async function damagedAnswerAndFinishing(lab, a, p) {
  const { page } = p;

  await step('QB-R2: a damaged answer of the step does not hold its "finished" back: with every answer stored the step is finished, and the damage is kept and said', async () => {
    const { sid, items } = await p.openStep();
    const bad = await p.damagedAnswer(sid);
    const kept = await opRecord(page, bad.opId);
    const sentBefore = (await a.sent(COMPLETE)).length;
    assert.deepEqual(await p.readAll(items, '#stage-done, #finish-pending'), items.slice(1).map(() => CANNOT_CHECK));
    assert.equal(await page.text('#finish-pending'), null, 'the step is not left waiting to be finished');
    assert.match(await page.text('#stage-done'), /^You finished: Learn$/);
    assert.deepEqual(await doneScreen(page), { saved: [SAVED_WITH_MORE, 'save-status waiting'], cannotCheck: CANNOT_CHECK, notCounted: null, waiting: null });
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    assert.equal((await a.sent(COMPLETE)).length, sentBefore + 1, 'the "finished" was sent once');
    assert.equal((await sessionRecord(page, sid)).state, 'closed');
    assert.deepEqual(await opRecord(page, bad.opId), kept, 'the damaged record is left exactly as it was');
    assert.deepEqual([(await a.state()).damaged, (await a.state()).waiting], [1, 0]);
    await p.toLessons();
    assert.equal(await page.text('#queue-unreadable'), CANNOT_CHECK);
    await emptyQueue(page);
  });

  await step('QB-R2: beside a damaged answer the server still refuses a "finished" while a question has no answer; once it has one, a second "finished" succeeds', async () => {
    const { sid, items } = await lab.fresh(3);
    const bad = await p.damagedAnswer(sid);
    const first = await a.keepFinished(sid);
    assert.equal(first.kept, true);
    assert.deepEqual(outcomeOf(await a.flush(), first.opId), { state: 'refused', code: 'stage_incomplete' });
    assert.deepEqual([(await lab.server(sid)).status, (await sessionRecord(page, sid)).state], ['in-progress', 'unfinished']);
    const last = await a.keepAnswer(sid, items.at(-1).id);
    const second = await a.keepFinished(sid);
    assert.deepEqual([last.admitted, second.kept], [true, true]);
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, last.opId).state, outcomeOf(sent, second.opId).state], ['stored', 'stored']);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    assert.equal((await opRecord(page, bad.opId)).state, 'waiting', 'the damaged record is still there');
    await emptyQueue(page);
  });

  await step('QB-R2 (control): beside a damaged answer a "finished" still waits behind an answer of its step that will be sent', async () => {
    const { sid, items } = await lab.fresh(3);
    await p.damagedAnswer(sid);
    const last = await a.keepAnswer(sid, items.at(-1).id);
    const finished = await a.keepFinished(sid);
    await page.send('Network.setBlockedURLs', { urls: ['*/attempts'] });
    const before = (await a.sent(`${ATTEMPTS}|${COMPLETE}`)).length;
    const finishedBefore = (await a.sent(COMPLETE)).length;
    const blocked = await a.flush();
    assert.deepEqual([blocked.reason, blocked.waiting, blocked.damaged], ['offline', 1, 1]);
    assert.equal((await a.sent(COMPLETE)).length, finishedBefore, 'the "finished" did not leave');
    assert.deepEqual([(await lab.server(sid)).status, (await sessionRecord(page, sid)).state], ['in-progress', 'closing']);
    await page.send('Network.setBlockedURLs', { urls: [] });
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, last.opId).state, outcomeOf(sent, finished.opId).state], ['stored', 'stored']);
    assert.deepEqual((await a.sent(`${ATTEMPTS}|${COMPLETE}`)).slice(before).map((k) => k.split('/').pop()), ['attempts', 'attempts', 'complete'], 'the answer first (tried twice), then the "finished"');
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    await emptyQueue(page);
  });
}

async function damageOnTheOpenStep(lab, a, p) {
  const { page } = p;

  await step('QB-R2: a "finished" that cannot leave beside a damaged answer is sent after "Try again" fails and the page is loaded again', async () => {
    const { sid, items } = await p.openStep();
    const bad = await p.damagedAnswer(sid);
    await a.failing(COMPLETE);
    await p.readAll(items, '#finish-pending');
    assert.match(await page.text('#finish-pending'), /^All done for now$/);
    assert.equal(await page.text('#queue-unreadable'), CANNOT_CHECK);
    await page.click('#finish-retry');
    await sleep(400);
    assert.match(await page.text('#finish-pending'), /^All done for now$/);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length, (await sessionRecord(page, sid)).state], ['in-progress', items.length, 'closing']);
    // The connection is back, and the page is loaded again: the lessons page sends what waits.
    await a.failing(null);
    await page.reload();
    await page.waitFor('#student-hello');
    await until(async () => (await lab.server(sid)).status === 'completed', 'the "finished" to be sent after the reload');
    assert.deepEqual([(await sessionRecord(page, sid)).state, (await opRecord(page, bad.opId)).state], ['closed', 'waiting']);
    assert.equal(await page.text('#queue-unreadable'), CANNOT_CHECK);
    await emptyQueue(page);
  });

  await step('QB-R2: a damaged "finished" does not keep its step closed: the step takes answers again and is finished', async () => {
    const { sid, items } = await p.openStep();
    // A record in the shape of a waiting "finished" with nothing in it, named as the one closing the step.
    const bad = { owner: lab.owner, opId: randomUUID(), kind: 'complete', sessionId: sid, state: 'waiting', version: 1 };
    await inQueue(page, `t.objectStore('ops').add(${JSON.stringify(bad)});
      const key = ${JSON.stringify([lab.owner, sid])};
      const read = t.objectStore('sessions').get(key);
      read.onsuccess = () => t.objectStore('sessions').put({ ...(read.result ?? { owner: key[0], sessionId: key[1] }), state: 'closing', closedBy: ${JSON.stringify(bad.opId)}, reason: null });`);
    assert.equal((await sessionRecord(page, sid)).state, 'closing');
    await p.readAll(items, '#stage-done, #finish-pending');
    assert.match(await page.text('#stage-done'), /^You finished: Learn$/);
    assert.deepEqual([(await lab.server(sid)).status, (await lab.server(sid)).attempts.length], ['completed', items.length]);
    assert.equal((await sessionRecord(page, sid)).state, 'closed');
    assert.equal((await opRecord(page, bad.opId)).state, 'waiting', 'the damaged record is still there');
    assert.equal((await doneScreen(page)).cannotCheck, CANNOT_CHECK);
    await p.toLessons();
    await emptyQueue(page);
  });
}

/**
 * Re-audit finding QB-R3: a step with two "finished" operations kept, the first of them (the one
 * named as closing the step) damaged. These drive the page's own queue module in two tabs.
 */
async function twoFinished(lab, a, b) {
  const { page } = a;
  /** Take the body out of a kept operation: the damage of the checks above, on a "finished". */
  const damage = (opId) => inQueue(page, `const read = t.objectStore('ops').index('byOp').get(${JSON.stringify([lab.owner, opId])});
    read.onsuccess = () => { const { body, ...rest } = read.result; t.objectStore('ops').put(rest); };`);
  /** Two "finished" operations for a new step with `answered` of its four screens stored. */
  const twoKept = async (answered, damaged) => {
    const { sid, items } = await lab.fresh(answered);
    const first = await a.keepFinished(sid);
    const second = damaged === 'only' ? null : await a.keepFinished(sid);
    assert.equal((await sessionRecord(page, sid)).closedBy, first.opId, 'the first is the one closing the step');
    if (damaged) await damage(first.opId);
    return { sid, items, first, second };
  };
  /** With the sender stopped just before a "finished" leaves, the other tab tries a retry answer. */
  const retryWhileFinishedLeaves = async ({ sid, items }) => {
    await a.hold(COMPLETE, 'request', 1);
    await a.begin('finishing');
    await a.held('request');
    const retry = await b.keepAnswer(sid, items[0].id);
    const session = await sessionRecord(page, sid);
    const sentByB = (await b.sent(ATTEMPTS)).length;
    await a.release('request');
    const sent = await a.result('finishing');
    await b.flush();
    await a.flush();
    return { retry, session, sent, answersSentByB: (await b.sent(ATTEMPTS)).length - sentByB };
  };

  await step('QB-R3 (control): with two healthy "finished" kept, a retry is not admitted while one of them leaves, and the step is completed', async () => {
    const kept = await twoKept(4, false);
    const { retry, session, answersSentByB } = await retryWhileFinishedLeaves(kept);
    assert.deepEqual([retry.admitted, session.state, session.closedBy, answersSentByB], [false, 'closing', kept.first.opId, 0]);
    assert.deepEqual([(await lab.server(kept.sid)).status, (await lab.server(kept.sid)).attempts.length, (await sessionRecord(page, kept.sid)).state], ['completed', 4, 'closed']);
    await emptyQueue(page);
  });

  await step('QB-R3 (control): with only a damaged "finished" kept, the step takes the retry, it reaches the server, and the step is not completed', async () => {
    const kept = await twoKept(4, 'only');
    const retry = await b.keepAnswer(kept.sid, kept.items[0].id);
    const session = await sessionRecord(page, kept.sid);
    assert.deepEqual([retry.admitted, session.state, session.closedBy, session.reason], [true, 'unfinished', null, 'damage']);
    assert.equal(outcomeOf(await b.flush(), retry.opId).state, 'stored');
    const server = await lab.server(kept.sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(retry.opId)], ['in-progress', 5, true]);
    // The step is then finished in the ordinary way, so that the next check starts a new one.
    const finished = await a.keepFinished(kept.sid);
    assert.equal(outcomeOf(await a.flush(), finished.opId).state, 'stored');
    assert.equal((await lab.server(kept.sid)).status, 'completed');
    await emptyQueue(page);
  });

  await step('QB-R3: with a damaged first "finished" and a healthy second one on its way, a retry is not admitted: the step stays closing for the second, which completes it, and no answer is refused', async () => {
    const kept = await twoKept(4, true);
    const damagedRecord = await opRecord(page, kept.first.opId);
    const { retry, session, sent, answersSentByB } = await retryWhileFinishedLeaves(kept);
    assert.equal(retry.admitted, false, 'not admitted while a "finished" that will be sent is waiting');
    assert.deepEqual([session.state, session.closedBy], ['closing', kept.second.opId], 'the step is now closed by the healthy "finished"');
    assert.equal(outcomeOf(sent, kept.second.opId).state, 'stored');
    assert.equal(answersSentByB, 0, 'the retry was never sent');
    const server = await lab.server(kept.sid);
    assert.deepEqual([server.status, server.attempts.length, server.attempts.includes(retry.opId)], ['completed', 4, false]);
    const records = await queueRecords(page);
    assert.deepEqual(records.ops.filter((o) => o.opId === retry.opId).map((o) => [o.state, o.reason]), [['not-admitted', 'closed-here']]);
    assert.equal(records.ops.some((o) => o.state === 'refused'), false, 'never admitted and then refused');
    assert.deepEqual(records.ops.find((o) => o.opId === kept.first.opId), damagedRecord, 'the damaged record is left exactly as it was');
    assert.equal((await sessionRecord(page, kept.sid)).state, 'closed');
    assert.deepEqual([(await a.state()).damaged, (await a.state()).notCounted], [1, 1], 'the damage and the retry that was not counted are both reported');
    await emptyQueue(page);
  });

  await step('QB-R3: when the server refuses that second "finished" because a question has no answer, the step is unfinished and takes answers again', async () => {
    const kept = await twoKept(3, true);
    assert.deepEqual(outcomeOf(await a.flush(), kept.second.opId), { state: 'refused', code: 'stage_incomplete' });
    const session = await sessionRecord(page, kept.sid);
    assert.deepEqual([session.state, session.closedBy, session.reason], ['unfinished', null, 'stage_incomplete']);
    assert.equal((await lab.server(kept.sid)).status, 'in-progress');
    const last = await b.keepAnswer(kept.sid, kept.items[3].id);
    const third = await a.keepFinished(kept.sid);
    assert.deepEqual([last.admitted, third.kept], [true, true]);
    const sent = await a.flush();
    assert.deepEqual([outcomeOf(sent, last.opId).state, outcomeOf(sent, third.opId).state], ['stored', 'stored']);
    assert.deepEqual([(await lab.server(kept.sid)).status, (await lab.server(kept.sid)).attempts.length], ['completed', 4]);
    assert.equal((await opRecord(page, kept.first.opId)).state, 'waiting', 'the damaged record is still there');
    await emptyQueue(page);
  });
}

await runChecks('Answer-queue checks, the screen after a step and damage beside a "finished"', async (lab) => {
  const a = await lab.tab('one');
  const p = onPage(lab, a);
  await whatTheScreenSays(lab, a, p);
  await damagedAnswerAndFinishing(lab, a, p);
  await damageOnTheOpenStep(lab, a, p);
  const b = await lab.tab('two');
  await twoFinished(lab, a, b);
  for (const tab of [a, b]) assert.deepEqual(tab.page.problems.filter((x) => !/Failed to load resource|Failed to fetch|ERR_BLOCKED_BY_CLIENT|409|422|400/.test(String(x))), []);
});
