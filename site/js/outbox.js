// Keeps the student's work safe on this computer until the server has confirmed it.
//
// Every answer goes into the queue first and leaves it only when the server says it is stored.
// The queue is in this browser's database storage (queue-store.js); the rules are in queue.js.
// Lists written by pages from before that are read, never changed (queue-old.js). The copy of the
// lesson in progress is in this browser's simpler storage. All of it holds session and question
// ids and the answers given; never a name or any sign-in secret.
//
// On a shared computer every waiting answer carries its owner, "family.child". It is sent only as
// that child, and the server refuses it if a different child is signed in. That prevents mix-ups;
// it does not hide anything from a person using this same browser profile.
//
// An answer is called "saved" only after the server confirms it. Until then it is "waiting". One
// the server refuses for good, or that arrives after its step was finished here, is "not counted":
// it is kept, shown as such, and never called saved.
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { owner, moment } from './identity.js';
import { wellFormed, validGameAttemptReceipt, digestOf, outcomeOf, stopsSending } from './queue.js';
import * as store from './queue-store.js';
import { StorageError } from './queue-store.js';
import { oldEntries } from './queue-old.js';

export { StorageError };
const LEGACY_LESSON_KEY = 'gek_lesson_v1';
/** The storage key for the child this page is showing. With nobody signed in there is no queue to read. */
const keyFor = (base) => {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  return `${base}:${who}`;
};
const LESSON = () => keyFor(LEGACY_LESSON_KEY);

/** Stored text as { value }, or { damaged: true } when it is not what this page wrote. */
function parsed(raw) {
  try { return { value: JSON.parse(raw) }; } catch { return { damaged: true }; }
}
function read(key, fallback) {
  let raw;
  try { raw = localStorage.getItem(key); } catch { throw new StorageError('read'); }
  if (raw === null) return fallback;
  // Only the copy of the lesson in progress is read this way. It is a convenience: the server holds
  // the session and every confirmed answer, so a damaged copy is ignored and fetched again.
  const copy = parsed(raw);
  return copy.damaged ? fallback : copy.value;
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { throw new StorageError('write'); }
}

export const savedLesson = () => read(LESSON(), null);
export function saveLesson(payload) { write(LESSON(), payload); }
export function forgetLesson() { try { write(LESSON(), null); } catch { /* nothing to forget */ } }

// The child the server named as the owner of the unlabelled old list, if this page was told.
let legacyOwner = null;
/**
 * Work kept in this browser from before each child had their own storage. It belongs to the one
 * child who existed then; the server says whether the signed-in child is that one. For that child
 * the unlabelled list is sent with their own (it is read where it is, never moved or removed), and
 * the old copy of the lesson in progress is put under their own key. For anyone else this is never
 * called and the old work stays exactly where it is.
 */
export function adoptLegacyWork() {
  legacyOwner = owner();
  try {
    const rawLesson = localStorage.getItem(LEGACY_LESSON_KEY);
    if (rawLesson === null) return;
    if (localStorage.getItem(LESSON()) === null) localStorage.setItem(LESSON(), rawLesson);
    localStorage.removeItem(LEGACY_LESSON_KEY);
  } catch { /* storage unavailable or unreadable: nothing is moved, nothing is lost */ }
}

const keyText = (identity) => JSON.stringify(store.keyOf(identity));
const fromOld = (e) => ({ key: `old:${keyText(e.identity)}`, ...e.op, old: e.identity, bytes: e.bytes, local: e.local });
const fromNew = (o) => ({ key: `new:${o.opId}`, opId: o.opId, kind: o.kind, sessionId: o.sessionId, body: o.body, old: null, local: o.local ?? null });

/**
 * What is waiting for one child, in the one order everything is sent in: old-list entries first,
 * in list order, then the new form by number. Read afresh before every send. An old-list entry is
 * left out only when a record matches its whole identity and content; one whose id is already used
 * with other content is a conflict and is never sent.
 */
const isAnswer = (x) => x.kind === 'attempt' || x.kind === 'game-attempt';

async function waitingFor(who) {
  const kept = await store.snapshot(who);
  const old = await oldEntries(who, { legacy: legacyOwner === who });
  const records = new Map(kept.old.map((r) => [keyText(r), r]));
  const digests = new Map(kept.ops.map((o) => [o.opId, o.digest]));
  const sendable = [];
  const conflicts = [];
  for (const entry of old.entries) {
    if (entry.op?.kind === 'game-attempt') continue;
    const { opId, digest } = entry.identity;
    const record = records.get(keyText(entry.identity));
    if (record && record.state !== 'waiting') continue;
    const clash = kept.old.some((r) => r.opId === opId && r.digest !== digest) || (digests.has(opId) && digests.get(opId) !== digest);
    if (clash) conflicts.push(entry); else sendable.push(fromOld(entry));
  }
  // A record that is not one of the known operations is damage: left as it is, reported, never
  // sent, and it does not stop the others.
  let damaged = old.damaged;
  for (const op of kept.ops) {
    if (op.state !== 'waiting') continue;
    if (wellFormed(op)) sendable.push(fromNew(op)); else damaged += 1;
  }
  return { sendable, conflicts, damaged, sessions: kept.sessions };
}

const ROUTE = { attempt: 'attempts', complete: 'complete' };
function pathOf(op) {
  // Checked again at the point of sending: nothing reaches the server unless it is one of the
  // known operations, whichever way it got here.
  if (!wellFormed(op)) throw new StorageError('damaged');
  if (op.kind === 'game-attempt') return `/api/student/game-sittings/${encodeURIComponent(op.sessionId)}/attempts`;
  return `/api/student/sessions/${op.sessionId}/${ROUTE[op.kind]}`;
}

/** One request, as its outcome: stored (with the reply) or what outcomeOf() makes of the failure. */
async function ask(kind, request) {
  let reply;
  try {
    reply = await request();
  } catch (err) {
    if (!(err instanceof ApiError) || isSuperseded(err)) throw err;
    return outcomeOf(err, kind);
  }
  return { state: 'stored', reply, attempts: Number.isSafeInteger(reply?.attempts) ? reply.attempts : null };
}
const post = (who, item, body) => ask(item.kind, () => api('POST', pathOf(item), body, { as: who }));
const settles = (outcome) => outcome.state === 'stored' || outcome.state === 'refused' || outcome.state === 'changed';

async function sendAnswer(who, item, still) {
  const outcome = await post(who, item, item.body);
  still();
  if (item.kind === 'game-attempt' && outcome.state === 'stored' && !validGameAttemptReceipt(outcome.reply, item, who)) {
    return { state: 'unavailable' };
  }
  if (!settles(outcome)) return outcome;
  if (item.old) await store.settleOldAnswer(who, item.old, outcome, item.bytes, Date.now());
  else await store.settleAnswer(who, item.opId, item.sessionId, outcome, Date.now());
  return outcome;
}

/**
 * Send a "finished". It waits behind every answer of its session, new or old; it is sent with the
 * count of answers the server last reported, and its reply is applied only for that request's
 * version. Returns an outcome, or { state: 'behind' | 'gone' | 'again' } when nothing was decided.
 */
async function sendFinished(who, item, { still, waiting }) {
  if (item.old) await store.ensureOldFinished(who, item.old, Date.now());
  const now = await store.finishedSnapshot(who, item);
  if (now.gone) return { state: 'gone' };
  const oldAnswerWaits = waiting.sendable.some((x) => x.old && x.kind === 'attempt' && x.sessionId === item.sessionId);
  if (now.blocked || oldAnswerWaits) return { state: 'behind' };
  if (now.seen === undefined) {
    // The count is not known on this computer yet: ask the server for the session first.
    const asked = await ask('complete', () => api('GET', `/api/student/sessions/${item.sessionId}`));
    still();
    if (asked.state !== 'stored') {
      if (asked.state === 'refused') await store.settleFinished(who, item, now.version, asked);
      return asked;
    }
    await store.noteSeen(who, item.sessionId, asked.reply.attempts.length);
    return { state: 'again' };
  }
  const outcome = await post(who, item, { seen: now.seen });
  still();
  if (settles(outcome)) await store.settleFinished(who, item, now.version, outcome);
  return outcome;
}

const MAX_SENDS_OF_ONE = 5;
/** Write down what one send came to, for the caller and for the rest of this pass. */
function note(pass, item, outcome) {
  const sends = (pass.sends.get(item.key) ?? 0) + 1;
  pass.sends.set(item.key, sends);
  if (outcome.state === 'stored') pass.results.set(item.opId, { state: 'stored', reply: outcome.reply });
  else if (outcome.state === 'refused') pass.results.set(item.opId, { state: 'refused', code: outcome.code });
  else if (outcome.state === 'unavailable') pass.unavailable.add(item.sessionId);
  // Whatever the outcome, one operation is sent only so many times in a pass, so a pass always ends.
  if (outcome.state === 'behind' || outcome.state === 'gone' || sends >= MAX_SENDS_OF_ONE) pass.skipped.add(item.key);
}

async function report(who, reason, pass) {
  const waiting = await waitingFor(who);
  const answers = waiting.sendable.filter(isAnswer);
  return {
    reason, results: pass.results, damaged: waiting.damaged,
    waiting: answers.length,
    held: answers.filter((x) => pass.unavailable.has(x.sessionId)).length,
    notCounted: (await store.uncounted(who)).length,
  };
}

let flushing = null;   // { promise, at }: the send under way, and the moment it was begun for
async function sendAll(at) {
  const pass = { results: new Map(), sends: new Map(), skipped: new Set(), unavailable: new Set() };
  // This send is for one child at one moment. If the child, the sign-in, or the screen changes
  // while it runs, it stops: the reply it was waiting for is dropped, the answer stays queued under
  // its owner, and nothing of any other child's is touched (audit finding F1-I1).
  const still = checkpoint(at);
  try {
    still();
    const who = owner();
    if (!who) throw new StorageError('no-owner');
    for (;;) {
      still();
      const waiting = await waitingFor(who);
      // A conflict changes what may be sent (the new-form answer under the same id is marked not
      // counted with it), so the queue is read again before anything is picked.
      for (const entry of waiting.conflicts) await store.recordConflict(who, entry.identity, entry.bytes, Date.now());
      if (waiting.conflicts.length > 0) continue;
      const item = waiting.sendable.find((x) => !pass.skipped.has(x.key) && !pass.unavailable.has(x.sessionId));
      if (!item) return await report(who, null, pass);
      // Sent as the child it was written under.
      const outcome = item.kind === 'complete' ? await sendFinished(who, item, { still, waiting }) : await sendAnswer(who, item, still);
      // Not signed in, or a different child is signed in now, or no connection: everything stays
      // where it is, for its owner's next sign-in. Nothing is dropped or sent as someone else.
      if (stopsSending(outcome)) return await report(who, outcome.state, pass);
      note(pass, item, outcome);
    }
  } catch (err) {
    if (err instanceof StorageError) return { reason: 'storage', results: pass.results, waiting: 0, held: 0, notCounted: 0, damaged: 0 };
    throw err;
  }
}

/**
 * Send everything that is waiting, in order. Sending an answer twice is harmless: the server
 * recognises its id. Only one send runs at a time in a page; several pages may send at once, and
 * every reply is applied by the rules in queue.js.
 * Returns { reason, results, waiting, held, notCounted, damaged }. reason is null, 'offline',
 * 'signed-out' or 'storage'. results maps each operation this pass settled to { state: 'stored',
 * reply } or { state: 'refused', code }. waiting counts answers still to be sent, held those of
 * them whose lesson file is missing. A send overtaken by a change of child or screen rejects with
 * "superseded"; a send asked for after that change waits for the old one to stop and then runs
 * for the current child.
 */
export function flush() {
  const at = moment();
  if (flushing && flushing.at === at) return flushing.promise;
  const earlier = flushing?.promise;
  const promise = earlier ? earlier.then(() => sendAll(at), () => sendAll(at)) : sendAll(at);
  const entry = { promise, at };
  flushing = entry;
  // The slot is cleared in a later task, never while it is being assigned.
  const clear = () => { if (flushing === entry) flushing = null; };
  promise.then(clear, clear);
  return promise;
}

/**
 * Send what is waiting and report on one particular operation. If a send that was already under
 * way finished just before this operation was queued, send once more so it is not left behind.
 * `reply` is the server's reply if it was stored, { refused: code } if refused for good.
 */
export async function flushFor(opId) {
  let result = await flush();
  if (!result.results.has(opId) && result.reason === null) result = await flush();
  const mine = result.results.get(opId);
  return { ...result, reply: mine?.state === 'stored' ? mine.reply : mine?.state === 'refused' ? { refused: mine.code } : undefined };
}

/**
 * Keep one answer, labelled with the child it belongs to. Resolves to { admitted } and, when it is
 * not admitted, why: its step is being finished, is finished, or was stopped on this computer.
 */
export async function keepAnswer(op, label) {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  const digest = await digestOf(op);
  return store.keepAnswer(who, op, { digest, label, at: Date.now() });
}
/** Keep one game-attempt answer durably before sending (L5C-D3). */
export async function keepGameAttempt({ sittingId, attemptId, itemId, value, label }) {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  const op = { opId: attemptId, kind: 'game-attempt', sessionId: sittingId, body: { attemptId, itemId, value } };
  if (!wellFormed(op)) throw new StorageError('damaged');
  const digest = await digestOf(op);
  return store.keepAnswer(who, op, { digest, label, at: Date.now() });
}
/** Number of queued game-attempt entries still waiting for one sitting (L5C-D3). */
export async function waitingForSitting(sittingId) {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  const waiting = await waitingFor(who);
  return waiting.sendable.filter((x) => x.kind === 'game-attempt' && x.sessionId === sittingId).length;
}
/** Keep a "finished": from this moment its step takes no new answer on this computer. */
export async function keepFinished(op) {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  return store.keepFinished(who, op, Date.now());
}
/** The server handed out this session holding `count` answers. */
export async function noteSeen(sessionId, count) {
  const who = owner();
  if (who) await store.noteSeen(who, sessionId, count);
}

/** Send one operation now, without storing it. Used when storage is unavailable. */
export async function sendNow(op) {
  const who = op.owner ?? owner();
  if (op.kind !== 'complete') return api('POST', pathOf(op), op.body, { as: who });
  const session = await api('GET', `/api/student/sessions/${op.sessionId}`);
  return api('POST', pathOf(op), { seen: session.attempts.length }, { as: who });
}

/**
 * What the child's page may say: { waiting, notCounted, unfinished } or { unreadable: true }.
 * waiting: answers kept here and not saved yet. notCounted: answers that will not be saved.
 * unfinished: ids of steps whose "finished" the server refused because a question had no answer.
 * If storage cannot be read there is no count at all, never a zero.
 */
export async function queueState() {
  try {
    const who = owner();
    if (!who) throw new StorageError('no-owner');
    const waiting = await waitingFor(who);
    return {
      unreadable: false, damaged: waiting.damaged,
      waiting: waiting.sendable.filter(isAnswer).length,
      notCounted: (await store.uncounted(who)).length + waiting.conflicts.filter((c) => isAnswer(c.op)).length,
      unfinished: waiting.sessions.filter((r) => r.state === 'unfinished').map((r) => r.sessionId),
      shut: new Map(waiting.sessions.filter((r) => r.state).map((r) => [r.sessionId, r.state])),
      answers: waiting.sendable.filter(isAnswer),
    };
  } catch (err) {
    if (!(err instanceof StorageError)) throw err;
    return { unreadable: true, damaged: 0, waiting: 0, notCounted: 0, unfinished: [], shut: new Map(), answers: [] };
  }
}

/** The uncounted answers kept in this browser for one child, for the parent's view. */
export const uncountedFor = (who) => store.uncounted(who);
/** The parent hid one notice. */
export const hideNotice = (who, ref) => store.hide(who, ref);
