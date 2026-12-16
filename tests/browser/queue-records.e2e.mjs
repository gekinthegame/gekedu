#!/usr/bin/env node
// Answer-queue repair, in real Chrome: records of old-list entries, conflicts, hiding a notice, and
// the parent's view (docs/ANSWER_QUEUE_REPAIR.md, deliverables 2, 5 and 8).
// Checks Q6e, Q6g, Q6h, Q6i, Q6j, Q22 and Q22b.
//
// The old list is put into the state each check needs from the old page's tab, with the storage
// call the old code itself uses. The pages running the new code only ever read it.
//
//   node tests/browser/queue-records.e2e.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { requireChrome, stepRunner } from '../helpers/chrome.mjs';
import { runChecks } from '../helpers/queue-lab.mjs';
import { queueRecords } from '../helpers/queue-page.mjs';

requireChrome();
const { step } = stepRunner();
const ATTEMPTS = 'POST .*/attempts$';
const outcomeOf = (sent, opId) => sent.results.find(([id]) => id === opId)?.[1];
const recordsOf = async (tab, opId) => (await queueRecords(tab.page)).old.filter((r) => r.opId === opId).map((r) => [r.state, r.reason ?? null, typeof r.bytes]);

/** What each check uses: the open step, a finished one, and ways to set the old list and hide notices. */
async function prepare(lab, old) {
  const done = await lab.family.play('learn');
  const open = await lab.fresh(0);
  const entry = (sessionId, itemId, opId = randomUUID(), extra = {}) => ({ opId, kind: 'attempt', sessionId, body: { attemptId: opId, itemId, answer: { seen: true }, clientAt: 1, ...extra }, local: {}, owner: lab.owner });
  const key = `gek_outbox_v1:${lab.owner}`;
  const setOldList = async (entries) => {
    const bytes = JSON.stringify(entries);
    await old.page.eval(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(bytes)})`);
    return bytes;
  };
  /** Hide notices as the parent's button does: the same function, called in the page. */
  const hide = (tab, match) => tab.page.eval(`import('./js/queue-store.js').then(async (m) => {
    const lines = (await m.uncounted(${JSON.stringify(lab.owner)})).filter((line) => ${match ?? 'true'});
    for (const line of lines) await m.hide(${JSON.stringify(lab.owner)}, line.ref);
    return lines.length;
  })`);
  return { done: done.sid, open: open.sid, items: open.items, entry, setOldList, hide };
}

async function conflicts(lab, a, x) {
  await step('Q6e: the same id with different content in the old list and in the new form: neither is sent, both stay as they are, both are shown as not counted', async () => {
    const id = randomUUID();
    const bytes = await x.setOldList([x.entry(x.open, x.items[0].id, id)]);
    const mine = await a.keepAnswer(x.open, x.items[1].id, { seen: true }, id);
    assert.equal(mine.admitted, true);
    const before = (await a.sent(ATTEMPTS)).length;
    const sent = await a.flush();
    assert.deepEqual([sent.waiting, sent.notCounted, (await a.sent(ATTEMPTS)).length - before], [0, 2, 0]);
    assert.deepEqual((await lab.server(x.open)).attempts, []);
    assert.deepEqual(await recordsOf(a, id), [['refused', 'conflict', 'string']]);
    assert.deepEqual((await queueRecords(a.page)).ops.map((o) => [o.opId, o.state, o.reason, o.body.itemId]), [[id, 'refused', 'conflict', x.items[1].id]], 'the new-form answer is as it was, marked not counted');
    assert.equal(await a.oldList(lab.owner), bytes);
    assert.equal(await x.hide(a), 2);
  });

  await step('Q6g: after an entry was stored, its content is changed under the same id: it is not skipped, not sent, and shown as not counted; the stored record stays', async () => {
    const first = x.entry(x.open, x.items[0].id);
    await x.setOldList([first]);
    assert.equal(outcomeOf(await a.flush(), first.opId).state, 'stored');
    await x.setOldList([x.entry(x.open, x.items[1].id, first.opId)]);
    const sent = await a.flush();
    assert.deepEqual([sent.results.length, sent.notCounted], [0, 1]);
    assert.deepEqual((await lab.server(x.open)).attempts, [first.opId]);
    assert.deepEqual((await recordsOf(a, first.opId)).sort(), [['refused', 'conflict', 'string'], ['stored', null, 'undefined']]);
    assert.equal(await x.hide(a), 1);
  });
}

async function hidden(lab, a, x) {
  let refused;
  let bytes;
  await step('Q6h: a refused old entry is hidden, then the page is reloaded and sends ten times: it is not sent again and no notice returns', async () => {
    refused = x.entry(x.done, x.items[0].id);
    bytes = await x.setOldList([refused]);
    assert.deepEqual(outcomeOf(await a.flush(), refused.opId), { state: 'refused', code: 'session_completed' });
    assert.deepEqual(await recordsOf(a, refused.opId), [['refused', 'session_completed', 'string']]);
    assert.equal((await a.state()).notCounted, 1);
    assert.equal(await x.hide(a), 1);
    assert.deepEqual(await recordsOf(a, refused.opId), [['dismissed', null, 'undefined']], 'the record stays, without the answer');
    await a.page.reload();
    await a.page.waitFor('#student-hello');
    for (let n = 0; n < 10; n += 1) assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 0]);
    assert.deepEqual(await a.sent(ATTEMPTS), [], 'nothing was sent since the reload');
    assert.equal(await a.page.text('#not-counted-note'), null);
    assert.equal(await a.oldList(lab.owner), bytes, 'the entry is still in the old list');
  });

  await step('Q6i: an old page puts back entries it saw earlier: with the same content they stay skipped; altered, it is a conflict', async () => {
    const stored = (await queueRecords(a.page)).old.find((r) => r.state === 'stored');
    await x.setOldList([]);
    assert.equal((await a.flush()).results.length, 0);
    // Stored and hidden entries return, byte for byte as they were.
    const again = [x.entry(stored.sessionId, x.items[0].id, stored.opId), refused];
    await x.setOldList(again);
    for (let n = 0; n < 3; n += 1) assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 0]);
    assert.deepEqual(await a.sent(ATTEMPTS), []);
    await x.setOldList([{ ...refused, body: { ...refused.body, clientAt: 2 } }]);
    assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 1], 'the altered one is a new conflict, shown');
    assert.deepEqual((await recordsOf(a, refused.opId)).sort(), [['dismissed', null, 'undefined'], ['refused', 'conflict', 'string']]);
    assert.equal(await x.hide(a), 1);
  });
}

async function lateReplyAfterHiding(lab, a, b, x) {
  /** Both tabs send the same refused old entry; tab B's reply is kept back. */
  const sentByBoth = async () => {
    const entry = x.entry(x.done, x.items[1].id);
    await x.setOldList([entry]);
    await b.hold(ATTEMPTS, 'reply', 1);
    await b.begin('late');
    await b.held('reply');
    assert.deepEqual(outcomeOf(await a.flush(), entry.opId), { state: 'refused', code: 'session_completed' });
    return entry;
  };

  await step('Q6j: a refusal released after the parent hid the notice does not bring it back or restore the answer', async () => {
    const entry = await sentByBoth();
    assert.equal(await x.hide(a), 1);
    await b.release('reply');
    await b.result('late');
    assert.deepEqual(await recordsOf(a, entry.opId), [['dismissed', null, 'undefined']]);
    await a.page.reload();
    await a.page.waitFor('#student-hello');
    assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted, await a.sent(ATTEMPTS)], [0, 0, []]);
    // The content is changed under that id: that is another answer, and it stays visible.
    await x.setOldList([{ ...entry, body: { ...entry.body, clientAt: 2 } }]);
    assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 1]);
    assert.equal(await x.hide(a), 1);
  });

  await step('Q6j (control): with both replies applied before hiding, there is one notice, and hiding it holds', async () => {
    const entry = await sentByBoth();
    await b.release('reply');
    await b.result('late');
    assert.deepEqual([await recordsOf(a, entry.opId), (await a.state()).notCounted], [[['refused', 'session_completed', 'string']], 1]);
    assert.equal(await x.hide(a), 1);
    assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 0]);
  });

  await step('Q22b: a refused answer of the new form is hidden while a second send of it is on its way: nothing returns', async () => {
    const mine = await a.keepAnswer(x.done, x.items[2].id);
    assert.equal(mine.admitted, true);
    await b.hold(ATTEMPTS, 'reply', 1);
    await b.begin('late');
    await b.held('reply');
    assert.deepEqual(outcomeOf(await a.flush(), mine.opId), { state: 'refused', code: 'session_completed' });
    assert.equal(await x.hide(a), 1);
    await b.release('reply');
    await b.result('late');
    await a.page.reload();
    await a.page.waitFor('#student-hello');
    assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted, (await queueRecords(a.page)).ops], [0, 0, []]);
    assert.equal(await a.page.text('#not-counted-note'), null);
  });
}

async function parentsView(lab, a, x) {
  const foreign = [
    { owner: 'AnotherFamily0001.child00001', label: { title: 'Their lesson', step: 'Learn', question: 'Theirs', answer: 'x' } },
    { owner: `${lab.family.familyId}.AnotherChild01`, label: { title: 'A sibling', step: 'Learn', question: 'Sibling', answer: 'y' } },
  ];
  const others = async () => JSON.stringify((await queueRecords(a.page)).ops.filter((o) => o.owner !== lab.owner));
  let parent;
  await step('Q22: the parent sees the uncounted answers of their own child, marked as kept on this device only; nobody else\'s', async () => {
    // One refused answer of the new form, one refused entry from the old list, and records that
    // belong to another family and to another child, placed in this browser's database.
    const mine = await a.keepAnswer(x.done, x.items[3].id);
    await x.setOldList([x.entry(x.done, x.items[0].id)]);
    assert.equal((await a.flush()).notCounted, 2);
    for (const record of foreign) {
      const op = x.entry(x.done, x.items[0].id);
      await a.page.eval(`new Promise((resolve) => { const open = indexedDB.open('gek_queue_v2'); open.onsuccess = () => { const t = open.result.transaction('ops', 'readwrite'); t.objectStore('ops').add(${JSON.stringify({ ...op, ...record, state: 'refused', reason: 'session_completed', at: 5 })}); t.oncomplete = () => { open.result.close(); resolve(true); }; }; })`);
    }
    parent = await lab.browser.openPage('parent', (await lab.browser.cdp.send('Target.getTargetInfo', { targetId: a.page.targetId })).targetInfo.browserContextId);
    await lab.signInAs(parent, lab.family.parent);
    await parent.goto(`${lab.siteOrigin}/#/parent`);
    await parent.waitFor('#uncounted');
    assert.equal(await parent.eval("document.querySelector('#uncounted h3').textContent"), 'Not counted, kept on this device only');
    assert.match(await parent.text('#uncounted-about'), /not part of the learning record.*kept in this browser on this computer and cannot be seen on another device/);
    const lines = await parent.eval("[...document.querySelectorAll('.uncounted-line')].map((li) => [li.dataset.old, li.dataset.reason, li.querySelector('.uncounted-text').textContent, li.querySelector('.uncounted-old-note')?.textContent ?? null])");
    assert.equal(lines.length, 2, 'only this child\'s two');
    const [oldLine, newLine] = lines;
    assert.deepEqual([oldLine[0], oldLine[1], newLine[0], newLine[1]], ['true', 'session_completed', 'false', 'session_completed']);
    assert.match(oldLine[2], /^From an older page\. Answer as stored: \{"seen":true\}\. .*The step was already finished when this answer reached the server\.$/);
    assert.match(oldLine[3], /An older page may still hold this entry in this browser; hiding the notice does not erase that\./);
    assert.match(newLine[2], new RegExp(`^Lesson, Step\\. Question: Question ${x.items[3].id} Answer given: \\{"seen":true\\}\\. .*The step was already finished`));
    assert.doesNotMatch(await parent.eval('document.body.innerText'), /Their lesson|A sibling|Theirs|Sibling/);
    assert.equal(typeof mine.opId, 'string');
  });

  await step('Q22: hiding one line leaves every other line, child and family as it was; when all are hidden the child\'s page shows no notice', async () => {
    const untouched = await others();
    await parent.click('.uncounted-line[data-old="false"] .uncounted-hide');
    await parent.waitFor('.uncounted-line[data-old="false"]', { gone: true });
    assert.equal(await parent.eval("document.querySelectorAll('.uncounted-line').length"), 1, 'the other line is still there');
    assert.equal(await others(), untouched);
    await parent.click('.uncounted-hide');
    await parent.waitFor('#uncounted', { gone: true });
    assert.equal(await others(), untouched);
    assert.deepEqual((await queueRecords(a.page)).old.filter((r) => r.state === 'refused').length, 0);
  });

  await step('Q22: a sign-in change clears the parent\'s view; the child\'s page shows no notice after reloads and further sends', async () => {
    await parent.click('#to-student');
    await parent.waitFor('#learning-card', { gone: true });
    assert.equal(await parent.text('#uncounted'), null);
    // The child signs in again in this browser. The hidden entry is still in the old list.
    await lab.signInAs(a.page, lab.family.student);
    await a.page.eval("localStorage.removeItem('gek_signed_out_v1'); true");   // as tapping the pictures does
    await a.page.goto(`${lab.siteOrigin}/`);
    await a.page.waitFor('#student-hello');
    assert.equal(JSON.parse(await a.oldList(lab.owner)).length, 1);
    for (let n = 0; n < 3; n += 1) {
      assert.deepEqual([(await a.flush()).results.length, (await a.state()).notCounted], [0, 0]);
      await a.page.reload();
      await a.page.waitFor('#student-hello');
      assert.equal(await a.page.text('#not-counted-note'), null);
    }
  });
}

await runChecks('Answer-queue checks, records and the parent\'s view', async (lab) => {
  const [a, b] = [await lab.tab('one'), await lab.tab('two')];
  const old = await lab.oldTab('old');
  const x = await prepare(lab, old);
  await conflicts(lab, a, x);
  await hidden(lab, a, x);
  await lateReplyAfterHiding(lab, a, b, x);
  await parentsView(lab, a, x);
  assert.deepEqual(await a.oldListWrites(), [], 'the pages running the new code never wrote an old list');
  for (const tab of [a, b]) assert.deepEqual(tab.page.problems.filter((p) => !/Failed to load resource|ERR_BLOCKED_BY_CLIENT|409|401|403/.test(String(p))), []);
});
