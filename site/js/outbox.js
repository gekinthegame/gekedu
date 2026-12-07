// Keeps the student's work safe on this computer until the server has confirmed it.
//
// Every answer goes into the outbox first and is removed only when the server says it is stored.
// The outbox and the copy of the lesson in progress live in this browser's storage. They hold
// session and question ids and the answers given; never a name or any sign-in secret.
//
// On a shared computer each child has their own outbox and lesson copy, kept under that child's
// opaque id, and every waiting answer carries its owner. It is sent only as that child, and the
// server refuses it if a different child is signed in. The separate keys prevent mix-ups; they do
// not hide anything from a person using this same browser profile.
//
// An answer is called "saved" only after the server confirms it. Until then it is "waiting".
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { owner, moment } from './identity.js';

const LEGACY_OUTBOX_KEY = 'gek_outbox_v1';
const LEGACY_LESSON_KEY = 'gek_lesson_v1';
/** The storage key for the child this page is showing. With nobody signed in there is no queue to read. */
const keyFor = (base) => {
  const who = owner();
  if (!who) throw new StorageError('no-owner');
  return `${base}:${who}`;
};
const OUTBOX = () => keyFor(LEGACY_OUTBOX_KEY);
const LESSON = () => keyFor(LEGACY_LESSON_KEY);

/** This browser could not read or write its storage (private mode, full disk, blocked). */
export class StorageError extends Error {}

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

/**
 * The answers waiting to be sent. If what is stored is damaged (not a list this page wrote), that
 * is a storage failure, not an empty queue: answers may be in there, so nothing may treat it as
 * "nothing waiting", and it is left exactly as it is rather than being written over.
 */
export const pendingOps = () => queueOf(OUTBOX(), owner());
/** The queue stored under `key`, every entry of which must belong to `who`. */
function queueOf(key, who) {
  let raw;
  try { raw = localStorage.getItem(key); } catch { throw new StorageError('read'); }
  if (raw === null) return [];
  let ops;
  try { ops = JSON.parse(raw); } catch { throw new StorageError('damaged'); }
  // Every entry must be one of the two known operations AND belong to this child.
  if (!Array.isArray(ops) || !ops.every((op) => wellFormed(op) && op.owner === who)) throw new StorageError('damaged');
  return ops;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/**
 * Exactly the two things this page ever queues, and nothing else:
 *   an answer:  { opId, kind: 'attempt', sessionId, body: { attemptId (= opId), itemId, answer, clientAt? } }
 *   a finish:   { opId, kind: 'complete', sessionId, body: {} }
 * Anything else is damage. In particular an entry with a missing or unknown kind is never sent as
 * a finish, and an answer with no body is never dropped as if it had been sent (finding S0-F4b).
 */
function wellFormed(op) {
  if (!plain(op) || typeof op.opId !== 'string' || !UUID.test(op.opId)) return false;
  if (typeof op.sessionId !== 'string' || !UUID.test(op.sessionId) || !plain(op.body)) return false;
  if (op.kind === 'complete') return Object.keys(op.body).length === 0;
  if (op.kind !== 'attempt') return false;
  const { attemptId, itemId, answer, clientAt } = op.body;
  return attemptId === op.opId && typeof itemId === 'string' && itemId.length > 0 && itemId.length <= 60
    && plain(answer) && (clientAt === undefined || clientAt === null || Number.isSafeInteger(clientAt));
}
/** How many answers are waiting to be saved; 0 if storage cannot be read. */
export function pendingCount() {
  try { return pendingOps().filter((op) => op.kind === 'attempt').length; } catch { return 0; }
}
/** Keep one operation, labelled with the child it belongs to. */
export function enqueue(op) { op.owner = owner(); write(OUTBOX(), [...pendingOps(), op]); }

export const savedLesson = () => read(LESSON(), null);
export function saveLesson(payload) { write(LESSON(), payload); }
export function forgetLesson() { try { write(LESSON(), null); } catch { /* nothing to forget */ } }

/**
 * Work kept in this browser from before each child had their own storage. It belongs to the one
 * child who existed then; the server says whether the signed-in child is that one. For that child
 * it is moved under their own key, each answer labelled as theirs. For anyone else this is never
 * called and the old work stays exactly where it is. Damaged old work is left untouched too.
 * @returns true if waiting answers were taken up (so they should now be sent).
 */
export function adoptLegacyWork() {
  let tookAnswers = false;
  try {
    const rawQueue = localStorage.getItem(LEGACY_OUTBOX_KEY);
    if (rawQueue !== null) {
      const old = JSON.parse(rawQueue);
      if (!Array.isArray(old) || !old.every(wellFormed)) return false;
      const mine = pendingOps();
      const known = new Set(mine.map((op) => op.opId));
      write(OUTBOX(), [...old.filter((op) => !known.has(op.opId)).map((op) => ({ ...op, owner: owner() })), ...mine]);
      localStorage.removeItem(LEGACY_OUTBOX_KEY);
      tookAnswers = old.length > 0;
    }
    const rawLesson = localStorage.getItem(LEGACY_LESSON_KEY);
    if (rawLesson !== null) {
      if (localStorage.getItem(LESSON()) === null) localStorage.setItem(LESSON(), rawLesson);
      localStorage.removeItem(LEGACY_LESSON_KEY);
    }
  } catch { /* storage unavailable or unreadable: nothing is moved, nothing is lost */ }
  return tookAnswers;
}

const ROUTE = { attempt: 'attempts', complete: 'complete' };
function pathOf(op) {
  // Checked again at the point of sending: nothing reaches the server unless it is one of the two
  // known operations, whichever way it got here.
  if (!wellFormed(op)) throw new StorageError('damaged');
  return `/api/student/sessions/${op.sessionId}/${ROUTE[op.kind]}`;
}
/** Send one operation now, without storing it. Used when storage is unavailable. */
export const sendNow = async (op) => api('POST', pathOf(op), op.body, { as: op.owner ?? owner() });

let flushing = null;   // { promise, at }: the send under way, and the moment it was begun for
async function sendAll(at) {
  const results = new Map();
  // This send is for one child at one moment. If the child, the sign-in, or the screen changes
  // while it runs, it stops: the reply it was waiting for is dropped, the answer stays queued under
  // its owner, and nothing is removed from any other queue (audit finding F1-I1).
  const still = checkpoint(at);
  try {
    still();
    const who = owner();
    const key = OUTBOX();
    for (;;) {
      still();
      const [op] = queueOf(key, who);
      if (!op) return { pending: 0, reason: null, results };
      try {
        // Sent as the child it was written under.
        results.set(op.opId, await api('POST', pathOf(op), op.body, { as: who }));
      } catch (err) {
        if (!(err instanceof ApiError) || isSuperseded(err)) throw err;
        if (err.status === 0 || err.status >= 500) return { pending: queueOf(key, who).length, reason: 'offline', results };
        // Not signed in, or a different child is signed in now: the answer stays where it is, for
        // its owner's next sign-in. It is never dropped and never sent as someone else.
        if (err.status === 401 || err.status === 403 || err.code === 'wrong_child') return { pending: queueOf(key, who).length, reason: 'signed-out', results };
        // The server has permanently refused this one (for example the stage was already
        // completed). Keeping it would block everything behind it; the reply says why.
        results.set(op.opId, { refused: err.code });
      }
      still();
      // Removed from the queue it was read from, never from whichever queue is current by now.
      write(key, queueOf(key, who).filter((o) => o.opId !== op.opId));
    }
  } catch (err) {
    if (err instanceof StorageError) return { pending: 0, reason: 'storage', results };
    throw err;
  }
}

/**
 * Send everything that is waiting, oldest first, stopping at the first one that cannot be sent.
 * Sending an answer twice is harmless: the server recognises its id. Only one send runs at a time.
 * Returns { pending, reason, results } where reason is null, 'offline', 'signed-out', or 'storage',
 * and results maps each confirmed operation id to the server's reply. A send overtaken by a change
 * of child or screen rejects with "superseded"; a send asked for after that change waits for the
 * old one to stop and then runs for the current child.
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
 */
export async function flushFor(opId) {
  let result = await flush();
  if (!result.results.has(opId) && result.reason === null) result = await flush();
  return { ...result, reply: result.results.get(opId) };
}
