// The test host's keeper of answers that the server has not yet confirmed.
//
// One entry per answer, each under its own key. Keeping an answer is one write; removing it is one
// removal. No writer ever reads a list and writes it back, so two pages for the same child cannot
// overwrite each other's answers (contract section 8; Codex review 2, finding R2-2).
//
// An answer ends in exactly one of three states: waiting (here), stored by the server (removed
// from here), or refused for good (moved to the refusals, with the answer itself kept).
const WAITING = 'gekq1:';
const REFUSED = 'gekr1:';

export class KeepError extends Error {}

const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const wellFormed = (e, owner) => plain(e) && e.owner === owner && typeof e.attemptId === 'string' && typeof e.sessionId === 'string'
  && typeof e.itemId === 'string' && plain(e.value) && Number.isSafeInteger(e.at);

/** Keep one answer. Throws KeepError if this device could not keep it; then it was NOT kept. */
export function keep(entry) {
  const key = `${WAITING}${entry.owner}:${entry.attemptId}`;
  const text = JSON.stringify(entry);
  try {
    localStorage.setItem(key, text);
    if (localStorage.getItem(key) !== text) throw new Error('not read back');
  } catch { throw new KeepError('This device could not keep the answer.'); }
}

function read(prefix, owner) {
  const entries = [];
  let damaged = 0;
  let keys;
  try { keys = Object.keys(localStorage).filter((k) => k.startsWith(`${prefix}${owner}:`)); } catch { throw new KeepError('This device\'s storage cannot be read.'); }
  for (const key of keys) {
    let entry = null;
    try { entry = JSON.parse(localStorage.getItem(key)); } catch { /* damaged */ }
    // A damaged entry is left exactly where it is and counted. It is never treated as "nothing".
    if (wellFormed(entry, owner) && key === `${prefix}${owner}:${entry.attemptId}`) entries.push(entry); else damaged += 1;
  }
  entries.sort((a, b) => a.at - b.at || (a.attemptId < b.attemptId ? -1 : 1));
  return { entries, damaged };
}

/** The answers of this child still waiting, oldest first, and how many entries could not be read. */
export const waiting = (owner) => read(WAITING, owner);
/** The answers of this child the server refused for good, each with its `code`. */
export const refusals = (owner) => read(REFUSED, owner);

/** The server confirmed it holds this answer. */
export function stored(owner, attemptId) {
  try { localStorage.removeItem(`${WAITING}${owner}:${attemptId}`); } catch { /* it stays; sending it again is harmless */ }
}

/** The server refused this answer for good. The answer and the reason are kept, under its owner. */
export function refuse(entry, code) {
  const record = JSON.stringify({ ...entry, code, refusedAt: Date.now() });
  try {
    localStorage.setItem(`${REFUSED}${entry.owner}:${entry.attemptId}`, record);   // written first
    localStorage.removeItem(`${WAITING}${entry.owner}:${entry.attemptId}`);
  } catch { /* the answer stays waiting rather than vanish */ }
}
