// The rules of the answer queue, tested without a browser or a server (site/js/queue.js).
// Checks Q3 (rules half), Q7, Q12 (canonical form), Q20 and the tables of deliverables 2 and 4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { wellFormed, canonical, contentOf, digestOf, outcomeOf, stopsSending, admits, raisesCount, closingWith, finishedReply, oldAnswerReply, soundClosing, labelFor } from '../../site/js/queue.js';
import { canonical as serverCanonical } from '../../api/src/canonical.js';

const answerOp = (extra = {}) => {
  const opId = randomUUID();
  return { opId, kind: 'attempt', sessionId: randomUUID(), body: { attemptId: opId, itemId: 'q1', answer: { value: 7 }, clientAt: 5 }, ...extra };
};
const finishedOp = (version = 1, extra = {}) => ({ opId: randomUUID(), kind: 'complete', sessionId: randomUUID(), body: {}, state: 'waiting', version, ...extra });

test('only the two known operations are well formed', () => {
  const op = answerOp();
  assert.equal(wellFormed(op), true);
  assert.equal(wellFormed({ ...finishedOp(), body: {} }), true);
  const bad = [null, [], 'x', { ...op, kind: 'finish' }, { ...op, kind: undefined }, { ...op, body: undefined }, { ...op, sessionId: 'no' }, { ...op, opId: 'no' },
    { ...op, body: { ...op.body, attemptId: randomUUID() } }, { ...op, body: { ...op.body, answer: 'seen' } }, { ...op, body: { ...op.body, itemId: '' } },
    { ...op, body: { ...op.body, clientAt: 1.5 } }, { ...op, kind: 'complete' }, { ...op, kind: 'complete', body: { seen: 3 } }];
  for (const entry of bad) assert.equal(wellFormed(entry), false, JSON.stringify(entry));
});

test('the canonical form ignores key order, and is the same form the server uses', () => {
  const a = { b: [1, { d: 2, c: null }], a: 'x' };
  const b = { a: 'x', b: [1, { c: null, d: 2 }] };
  assert.equal(canonical(a), canonical(b));
  assert.equal(canonical(a), serverCanonical(a));
  assert.notEqual(canonical({ a: 1 }), canonical({ a: '1' }));
});

test('the digest covers id, kind, session and body, and nothing else', async () => {
  const op = answerOp();
  const same = { body: { clientAt: 5, answer: { value: 7 }, itemId: 'q1', attemptId: op.opId }, sessionId: op.sessionId, kind: 'attempt', opId: op.opId, owner: 'f.c', local: { correct: true } };
  assert.equal(await digestOf(op), await digestOf(same));
  assert.match(await digestOf(op), /^[0-9a-f]{64}$/);
  for (const changed of [{ opId: randomUUID() }, { sessionId: randomUUID() }, { kind: 'complete' }, { body: { ...op.body, answer: { value: 8 } } }, { body: { ...op.body, clientAt: 6 } }]) {
    assert.notEqual(await digestOf({ ...op, ...changed }), await digestOf(op), JSON.stringify(changed));
  }
  assert.equal(contentOf(op).includes('owner'), false);
});

test('each reply from the server comes to exactly one outcome', () => {
  const of = (status, code, kind = 'attempt', data = null) => outcomeOf({ status, code, data }, kind);
  for (const [status, code] of [[0, 'offline'], [500, 'error'], [503, 'error'], [408, 'error'], [429, 'rate_limited']]) assert.deepEqual(of(status, code), { state: 'offline' }, `${status}`);
  for (const [status, code] of [[401, 'not_signed_in'], [403, 'forbidden'], [409, 'wrong_child']]) assert.deepEqual(of(status, code), { state: 'signed-out' }, `${status} ${code}`);
  assert.deepEqual(of(409, 'content_unavailable'), { state: 'unavailable' });
  assert.deepEqual(of(409, 'session_changed', 'complete', { attempts: 5 }), { state: 'changed', attempts: 5 });
  assert.deepEqual(of(409, 'session_changed', 'attempt'), { state: 'refused', code: 'session_changed', attempts: null }, 'only a "finished" can be out of date');
  assert.deepEqual(of(409, 'stage_incomplete', 'complete', { attempts: 3 }), { state: 'refused', code: 'stage_incomplete', attempts: 3 });
  for (const [status, code] of [[409, 'session_completed'], [409, 'attempt_id_conflict'], [422, 'invalid_answer'], [404, 'not_found'], [400, 'invalid_request']]) {
    assert.equal(of(status, code).state, 'refused', `${status} ${code}`);
  }
  assert.deepEqual(['offline', 'signed-out', 'unavailable', 'changed', 'refused', 'stored'].map((state) => stopsSending({ state })), [true, true, false, false, false, false]);
});

test('a session takes answers unless it is closing, closed or stopped', () => {
  assert.deepEqual([undefined, null, {}, { seen: 4 }, { state: 'unfinished' }].map(admits), [true, true, true, true, true]);
  assert.deepEqual(['closing', 'closed', 'stopped'].map((state) => admits({ state })), [false, false, false]);
});

test('the count of answers held for a session only ever rises', () => {
  assert.deepEqual([undefined, {}, { seen: 3 }].map((session) => raisesCount(session, 4)), [true, true, true]);
  assert.deepEqual([3, 2, 0].map((count) => raisesCount({ seen: 3 }, count)), [false, false, false], 'an equal or lower count changes nothing');
  assert.equal(raisesCount({}, 0), true, 'a first count of zero is a count');
  assert.deepEqual([null, undefined, '4', 4.5, -0.5].map((count) => raisesCount({ seen: 1 }, count)), [false, false, false, false, false]);
});

test('keeping a "finished" closes the session; a later one does not take over; a stopped session takes none', () => {
  const first = closingWith(undefined, 'f.c', 's1', 'op1');
  assert.deepEqual(first, { owner: 'f.c', sessionId: 's1', state: 'closing', closedBy: 'op1', reason: null });
  assert.equal(closingWith(first, 'f.c', 's1', 'op2'), first, 'already closing: closedBy does not change');
  const closed = { ...first, state: 'closed' };
  assert.equal(closingWith(closed, 'f.c', 's1', 'op3'), closed);
  assert.deepEqual(closingWith({ owner: 'f.c', sessionId: 's1', seen: 9, state: 'unfinished', reason: 'stage_incomplete' }, 'f.c', 's1', 'op4'),
    { owner: 'f.c', sessionId: 's1', seen: 9, state: 'closing', closedBy: 'op4', reason: null });
  assert.equal(closingWith({ state: 'stopped' }, 'f.c', 's1', 'op5'), null);
});

test('a reply to a "finished" is applied only while it waits, for the version in force', () => {
  const op = finishedOp(2);
  const session = { owner: 'f.c', sessionId: op.sessionId, state: 'closing', closedBy: op.opId };
  const stored = { state: 'stored' };
  const incomplete = { state: 'refused', code: 'stage_incomplete' };
  for (const gone of [null, undefined, { ...op, state: 'refused' }]) assert.deepEqual(finishedReply({ op: gone, session, sentVersion: 2, outcome: stored, others: [] }), { discard: true });
  for (const outcome of [stored, incomplete, { state: 'changed' }]) assert.deepEqual(finishedReply({ op, session, sentVersion: 1, outcome, others: [] }), { discard: true }, 'an earlier version');
  assert.deepEqual(finishedReply({ op, session, sentVersion: 2, outcome: { state: 'changed' }, others: [] }), { settle: null, session: null });
});

test('the session after a reply to a "finished", row by row of the plan\'s table', () => {
  const op = finishedOp();
  const closing = { owner: 'f.c', sessionId: op.sessionId, state: 'closing', closedBy: op.opId, seen: 4 };
  const reply = (session, outcome, others = []) => finishedReply({ op, session, sentVersion: 1, outcome, others });
  const refused = (code) => ({ state: 'refused', code });
  // The one closing the session.
  assert.deepEqual(reply(closing, { state: 'stored' }), { settle: 'stored', session: { ...closing, state: 'closed', reason: null } });
  assert.deepEqual(reply(closing, refused('stage_incomplete'), ['later']), { settle: 'refused', session: { ...closing, closedBy: 'later' } }, 'another one is waiting: still closing');
  assert.deepEqual(reply(closing, refused('stage_incomplete')), { settle: 'refused', session: { ...closing, state: 'unfinished', closedBy: null, reason: 'stage_incomplete' } });
  assert.deepEqual(reply(closing, refused('not_found')), { settle: 'refused', session: { ...closing, state: 'stopped', closedBy: null, reason: 'not_found' } });
  // Not the one closing it.
  const byAnother = { ...closing, closedBy: 'another' };
  assert.deepEqual(reply(byAnother, { state: 'stored' }), { settle: 'stored', session: { ...byAnother, state: 'closed', reason: null } });
  assert.deepEqual(reply(byAnother, refused('stage_incomplete')), { settle: 'refused', session: null }, 'only the one closing the session can reopen it');
  assert.deepEqual(reply({ ...closing, state: 'closed' }, refused('stage_incomplete')), { settle: 'refused', session: null }, 'nothing changes a closed session');
});

test('a reply about an old-list answer, row by row of the plan\'s table', () => {
  const identity = { list: 'child', owner: 'f.c', opId: 'o', kind: 'attempt', sessionId: 's', digest: 'd' };
  const stored = { state: 'stored' };
  const refused = { state: 'refused', code: 'session_completed' };
  const asStored = { ...identity, state: 'stored' };
  const asRefused = { ...identity, state: 'refused', reason: 'session_completed', at: 9, bytes: 'B' };
  assert.deepEqual(oldAnswerReply(undefined, identity, stored, 'B', 9), asStored);
  assert.deepEqual(oldAnswerReply(undefined, identity, refused, 'B', 9), asRefused);
  assert.equal(oldAnswerReply(asStored, identity, stored, 'B', 10), null);
  assert.equal(oldAnswerReply(asStored, identity, refused, 'B', 10), null);
  assert.deepEqual(oldAnswerReply(asRefused, identity, stored, 'B', 10), asStored, 'the server has it: the notice was wrong, the bytes go');
  assert.equal(oldAnswerReply(asRefused, identity, { state: 'refused', code: 'other' }, 'B', 10), null, 'the first reason and time stay');
  const dismissed = { ...identity, state: 'dismissed' };
  for (const outcome of [stored, refused]) assert.equal(oldAnswerReply(dismissed, identity, outcome, 'B', 10), null, 'a dismissed record is never replaced');
  for (const state of ['offline', 'signed-out', 'unavailable', 'changed']) assert.equal(oldAnswerReply(undefined, identity, { state }, 'B', 10), null, state);
});

test('a session that says closing although the "finished" closing it will not be sent is damage: it stays closing while another "finished" will be sent', () => {
  const closing = { owner: 'f.c', sessionId: 's', state: 'closing', closedBy: 'gone', reason: null, seen: 4 };
  // Nothing wrong: the same record comes back.
  assert.equal(soundClosing(closing, ['gone']), closing);
  assert.equal(soundClosing(closing, ['other', 'gone']), closing);
  for (const session of [undefined, { state: 'closed', closedBy: 'gone' }, { state: 'stopped' }, { state: 'unfinished' }, { seen: 2 }]) assert.equal(soundClosing(session, []), session);
  // Another "finished" will be sent: still closing, now closed by the earliest of them (QB-R3).
  assert.deepEqual(soundClosing(closing, ['second', 'third']), { ...closing, closedBy: 'second' });
  assert.equal(admits(soundClosing(closing, ['second'])), false);
  // None will be sent: unfinished, and answers are taken again.
  assert.deepEqual(soundClosing(closing, []), { ...closing, state: 'unfinished', closedBy: null, reason: 'damage' });
  assert.equal(admits(soundClosing(closing, [])), true);
});

test('the label for the parent carries the question and the answer as the child saw it, and no answer key', () => {
  const session = { title: 'Numbers to 1,000' };
  const choice = { type: 'choice', prompt: 'Which is 12?', options: ['11', '12'], answer: { index: 1 } };
  assert.deepEqual(labelFor(session, 'Practice', choice, { index: 0 }), { title: 'Numbers to 1,000', step: 'Practice', question: 'Which is 12?', answer: '11' });
  assert.equal(labelFor(session, 'Practice', { type: 'number-entry', prompt: 'How many?', answer: { equals: 40 } }, { value: 41 }).answer, '41');
  assert.equal(labelFor(session, 'Learn', { type: 'explain', prompt: 'Read' }, { seen: true }).answer, 'Read the screen');
  assert.equal(JSON.stringify(labelFor(session, 'Practice', choice, { index: 0 })).includes('index'), false);
});
