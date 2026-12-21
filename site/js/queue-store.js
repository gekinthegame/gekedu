// Where waiting answers are kept: this browser's database storage (IndexedDB), database
// gek_queue_v2. Its write transactions run one after another across every tab, which is what lets
// "keep a finished" close a session to new answers with nothing slipping in between.
//
//   ops       one record per waiting or not-counted operation, numbered by the database (seq)
//   sessions  what is known about a session: the server's latest count of its answers (seen) and,
//             once a "finished" is kept, whether it is closing, closed, unfinished or stopped
//   old       one record per entry seen in an old list (queue-old.js). Never removed
//
// Every function here is one transaction: a page closed in the middle leaves the whole change or
// none of it. The rules themselves are in queue.js. Records hold ids, answers and a short label;
// never a name or a sign-in secret.
import { wellFormed, admits, closingWith, finishedReply, oldAnswerReply, soundClosing, raisesCount } from './queue.js';

/** This browser could not read or write its storage (private mode, full disk, blocked). */
export class StorageError extends Error {}

const NAME = 'gek_queue_v2';
const STORES = ['ops', 'sessions', 'old'];
let opened = null;

const done = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

function build(db) {
  const ops = db.createObjectStore('ops', { keyPath: 'seq', autoIncrement: true });
  ops.createIndex('byOp', ['owner', 'opId'], { unique: true });
  ops.createIndex('byOwner', 'owner');
  db.createObjectStore('sessions', { keyPath: ['owner', 'sessionId'] });
  const old = db.createObjectStore('old', { keyPath: ['list', 'owner', 'opId', 'kind', 'sessionId', 'digest'] });
  old.createIndex('byOwner', 'owner');
  old.createIndex('byOp', ['owner', 'opId']);
}

function open() {
  if (opened) return opened;
  const attempt = new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => build(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new StorageError('blocked'));
    request.onsuccess = () => {
      const db = request.result;
      const forget = () => { if (opened === attempt) opened = null; };
      db.onversionchange = () => { db.close(); forget(); };
      db.onclose = forget;
      resolve(db);
    };
  });
  opened = attempt;
  attempt.catch(() => { if (opened === attempt) opened = null; });
  return attempt;
}

/** A failure of storage becomes StorageError; a mistake in this code stays what it is. */
const asStorageError = (err) => (err instanceof StorageError || !(err instanceof DOMException) ? err : new StorageError('failed'));

/**
 * One transaction over the three stores. `work` may wait only for requests of this transaction;
 * waiting for anything else would let the transaction end early.
 */
async function run(mode, work) {
  let t;
  try {
    t = (await open()).transaction(STORES, mode);
  } catch (err) {
    throw err instanceof TypeError || err instanceof ReferenceError ? new StorageError('unavailable') : asStorageError(err);
  }
  const ended = new Promise((resolve, reject) => {
    t.oncomplete = () => resolve();
    t.onabort = () => reject(t.error ?? new StorageError('aborted'));
  });
  let result;
  try {
    result = await work({ ops: t.objectStore('ops'), sessions: t.objectStore('sessions'), old: t.objectStore('old') });
  } catch (err) {
    ended.catch(() => { /* reported through the error thrown below */ });
    try { t.abort(); } catch { /* the transaction had already ended */ }
    throw asStorageError(err);
  }
  try { await ended; } catch (err) { throw asStorageError(err ?? new StorageError('aborted')); }
  return result;
}

const ownedBy = (store, owner) => done(store.index('byOwner').getAll(owner));
const sessionOf = (s, owner, sessionId) => done(s.sessions.get([owner, sessionId]));
const newOp = (s, owner, opId) => done(s.ops.index('byOp').get([owner, opId]));
export const keyOf = ({ list, owner, opId, kind, sessionId, digest }) => [list, owner, opId, kind, sessionId, digest];
const identityOf = ({ list, owner, opId, kind, sessionId, digest }) => ({ list, owner, opId, kind, sessionId, digest });

/**
 * A record of the ops store that will be sent: waiting, and one of the two known operations. A
 * waiting record that is anything else is damage. It is never sent (outbox.js), so nothing may
 * wait for it: it holds no "finished" back and keeps no session closing (audit finding QB-R2).
 */
const willBeSent = (o) => o.state === 'waiting' && wellFormed(o);

/** Every "finished" of a session that is still waiting, earliest first: old-list ones, then by number. */
async function waitingFinished(s, owner, sessionId) {
  const mine = (o) => o.kind === 'complete' && o.sessionId === sessionId;
  const old = (await ownedBy(s.old, owner)).filter((o) => mine(o) && o.state === 'waiting').sort((a, b) => a.at - b.at).map((record) => ({ record, store: s.old }));
  const ops = (await ownedBy(s.ops, owner)).filter((o) => mine(o) && willBeSent(o)).map((record) => ({ record, store: s.ops }));
  return [...old, ...ops];
}

/**
 * The server said it holds `count` answers for this session. The count only ever rises; a lower
 * or equal one changes nothing. When it rises, every waiting "finished" of the session gets the
 * next version, so a reply to a request sent with the earlier count no longer applies.
 */
async function raise(s, owner, sessionId, count) {
  const session = (await sessionOf(s, owner, sessionId)) ?? { owner, sessionId };
  if (!raisesCount(session, count)) return;
  s.sessions.put({ ...session, seen: count });
  for (const { record, store } of await waitingFinished(s, owner, sessionId)) store.put({ ...record, version: record.version + 1 });
}

/**
 * The session record, repaired in this transaction if it says closing although the "finished"
 * named as closing it will not be sent (the rule is soundClosing in queue.js).
 */
async function soundSession(s, owner, sessionId) {
  const session = await sessionOf(s, owner, sessionId);
  if (session?.state !== 'closing') return session;
  const closers = (await waitingFinished(s, owner, sessionId)).map(({ record }) => record.opId);
  const sound = soundClosing(session, closers);
  if (sound !== session) s.sessions.put(sound);
  return sound;
}

/**
 * Keep one answer. It is admitted only if its session is not closing, closed or stopped; an answer
 * that is not admitted is kept as not counted and is never sent.
 * `op` is { opId, kind, sessionId, body, local }; `extra` is { digest, label, at }.
 */
export const keepAnswer = (owner, op, extra) => run('readwrite', async (s) => {
  const existing = await newOp(s, owner, op.opId);
  if (existing) return { admitted: existing.state === 'waiting' && existing.digest === extra.digest, conflict: existing.digest !== extra.digest, why: existing.state };
  const session = await soundSession(s, owner, op.sessionId);
  const admitted = admits(session);
  s.ops.add({ owner, ...op, ...extra, state: admitted ? 'waiting' : 'not-admitted', reason: admitted ? null : 'closed-here' });
  return { admitted, conflict: false, why: session?.state ?? null };
});

/** Keep a "finished" and close its session to new answers, in one step. */
export const keepFinished = (owner, op, at) => run('readwrite', async (s) => {
  const session = await soundSession(s, owner, op.sessionId);
  const next = closingWith(session, owner, op.sessionId, op.opId);
  if (!next) return { kept: false, why: 'stopped' };
  s.ops.add({ owner, opId: op.opId, kind: 'complete', sessionId: op.sessionId, body: {}, at, state: 'waiting', version: 1 });
  if (next !== session) s.sessions.put(next);
  return { kept: true };
});

/** A "finished" found in an old list gets a waiting record and closes its session, the first time it is seen. */
export const ensureOldFinished = (owner, identity, at) => run('readwrite', async (s) => {
  if (await done(s.old.get(keyOf(identity)))) return;
  const session = await soundSession(s, owner, identity.sessionId);
  const next = closingWith(session, owner, identity.sessionId, identity.opId);
  if (!next) { s.old.put({ ...identity, state: 'refused', reason: 'stopped', at }); return; }
  s.old.put({ ...identity, state: 'waiting', version: 1, at });
  if (next !== session) s.sessions.put(next);
});

export const noteSeen = (owner, sessionId, count) => run('readwrite', (s) => raise(s, owner, sessionId, count));

/** Everything kept for one child, read in one transaction: { ops (in order), sessions, old }. */
export const snapshot = (owner) => run('readonly', async (s) => ({
  ops: await ownedBy(s.ops, owner),
  sessions: (await done(s.sessions.getAll())).filter((r) => r.owner === owner),
  old: await ownedBy(s.old, owner),
}));

/**
 * Read just before a "finished" is sent: is it still waiting, is any answer of its session still
 * waiting, and the version and count it will be sent with. `ref` is { opId, sessionId, old } where
 * old is the identity of an old-list entry or null.
 */
export const finishedSnapshot = (owner, ref) => run('readonly', async (s) => {
  const record = ref.old ? await done(s.old.get(keyOf(ref.old))) : await newOp(s, owner, ref.opId);
  if (!record || record.state !== 'waiting') return { gone: true };
  const blocked = (await ownedBy(s.ops, owner)).some((o) => o.kind === 'attempt' && o.sessionId === ref.sessionId && willBeSent(o));
  return { gone: false, blocked, version: record.version, seen: (await sessionOf(s, owner, ref.sessionId))?.seen };
});

/** Apply the reply to an answer kept in the new form. A reply about an answer that is no longer waiting changes nothing. */
export const settleAnswer = (owner, opId, sessionId, outcome, now) => run('readwrite', async (s) => {
  await raise(s, owner, sessionId, outcome.attempts);
  const op = await newOp(s, owner, opId);
  if (!op || op.state !== 'waiting') return { applied: false };
  if (outcome.state === 'stored') s.ops.delete(op.seq);
  else s.ops.put({ ...op, state: 'refused', reason: outcome.code, refusedAt: now });
  return { applied: true };
});

/** Apply the reply to an old-list answer, by the table in the plan. */
export const settleOldAnswer = (owner, identity, outcome, bytes, now) => run('readwrite', async (s) => {
  await raise(s, owner, identity.sessionId, outcome.attempts);
  const next = oldAnswerReply(await done(s.old.get(keyOf(identity))), identity, outcome, bytes, now);
  if (next) s.old.put(next);
  return { applied: Boolean(next) };
});

/**
 * Apply the reply to a "finished". It counts only if the "finished" is still waiting and the reply
 * belongs to the version now in force; the session changes only by the rules in queue.js.
 */
export const settleFinished = (owner, ref, sentVersion, outcome) => run('readwrite', async (s) => {
  await raise(s, owner, ref.sessionId, outcome.attempts);
  const op = ref.old ? await done(s.old.get(keyOf(ref.old))) : await newOp(s, owner, ref.opId);
  const session = (await soundSession(s, owner, ref.sessionId)) ?? { owner, sessionId: ref.sessionId };
  const others = (await waitingFinished(s, owner, ref.sessionId)).map(({ record }) => record.opId).filter((id) => id !== ref.opId);
  const change = finishedReply({ op, session, sentVersion, outcome, others });
  if (change.discard) return { applied: false };
  if (change.settle && ref.old) s.old.put({ ...identityOf(op), state: change.settle, reason: outcome.code ?? null });
  if (change.settle && !ref.old) s.ops.delete(op.seq);
  if (change.session) s.sessions.put(change.session);
  return { applied: true, session: change.session?.state ?? null };
});

/**
 * An old-list entry whose id is already used with other content. It is not sent; it gets its own
 * record, shown as not counted. A new-form operation with that id is marked the same way.
 */
export const recordConflict = (owner, identity, bytes, now) => run('readwrite', async (s) => {
  if (!(await done(s.old.get(keyOf(identity))))) s.old.put({ ...identity, state: 'refused', reason: 'conflict', at: now, bytes });
  const op = await newOp(s, owner, identity.opId);
  if (op && op.state === 'waiting' && op.digest !== identity.digest) s.ops.put({ ...op, state: 'refused', reason: 'conflict', refusedAt: now });
});

const NOT_COUNTED = new Set(['refused', 'not-admitted']);
/** One line per answer that was not counted: what the parent's view and the child's notice read. */
export const uncounted = (owner) => run('readonly', async (s) => {
  const lines = [];
  for (const o of await ownedBy(s.old, owner)) {
    if (o.kind === 'attempt' && o.state === 'refused') lines.push({ ref: { old: keyOf(o) }, fromOldList: true, label: null, bytes: o.bytes, at: o.at, reason: o.reason });
  }
  for (const o of await ownedBy(s.ops, owner)) {
    if ((o.kind === 'attempt' || o.kind === 'game-attempt') && NOT_COUNTED.has(o.state)) lines.push({ ref: { seq: o.seq }, fromOldList: false, label: o.label ?? null, at: o.at, reason: o.reason });
  }
  return lines;
});

/**
 * The parent hid one notice. A new-form record is deleted. An old-list record becomes dismissed
 * and loses its copy of the answer; it stays, so the entry is never sent or shown again.
 */
export const hide = (owner, ref) => run('readwrite', async (s) => {
  if (ref.old) {
    const record = await done(s.old.get(ref.old));
    if (record && record.owner === owner && record.state === 'refused') s.old.put({ ...identityOf(record), state: 'dismissed' });
    return;
  }
  const op = await done(s.ops.get(ref.seq));
  if (op && op.owner === owner && NOT_COUNTED.has(op.state)) s.ops.delete(op.seq);
});

async function purgeMatching(matchOwner) {
  await run('readwrite', async (s) => {
    for (const r of await done(s.ops.getAll())) if (matchOwner(r.owner)) s.ops.delete(r.seq);
    for (const r of await done(s.sessions.getAll())) if (matchOwner(r.owner)) s.sessions.delete([r.owner, r.sessionId]);
    for (const r of await done(s.old.getAll())) if (matchOwner(r.owner)) s.old.delete(keyOf(r));
  });
}

/** List every unique owner key (`family.child`) present across ops, sessions, and old stores for a family. */
export const ownersForFamily = (familyId) => run('readonly', async (s) => {
  const prefix = `${familyId}.`;
  const owners = new Set();
  for (const store of [s.ops, s.sessions, s.old]) {
    for (const r of await done(store.getAll())) {
      if (typeof r?.owner === 'string' && r.owner.startsWith(prefix)) owners.add(r.owner);
    }
  }
  return [...owners];
});

/** Remove all IndexedDB queue state belonging to one child ("family.child"). */
export const purgeOwnerQueue = (ownerKey) => purgeMatching((o) => o === ownerKey);
/** Remove all IndexedDB queue state belonging to any child of one family. */
export const purgeFamilyQueue = (familyId) => purgeMatching((o) => typeof o === 'string' && o.startsWith(`${familyId}.`));
