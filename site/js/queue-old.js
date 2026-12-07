// The old lists of waiting answers, from before the queue moved to database storage.
//
//   gek_outbox_v1:<family.child>  the per-child list that pages from before the repair still write
//   gek_outbox_v1                 the older unlabelled list, from before families
//
// They are ONLY READ here. Nothing in the new code writes, rewrites or removes either list: a page
// that is still running the old code may be using it, and rewrites it from what it last read. What
// has been done about each entry is recorded in the queue database instead (queue-store.js).
import { wellFormed, digestOf } from './queue.js';
import { StorageError } from './queue-store.js';

const BASE = 'gek_outbox_v1';
const keyFor = (list, owner) => (list === 'legacy' ? BASE : `${BASE}:${owner}`);

/**
 * One old list as { entries, damaged }. A list that is not a list, or holds anything that is not
 * one of this child's operations, is damaged as a whole: nothing in it is sent, because what the
 * damage has done to the rest cannot be known. It is left as it is and reported.
 */
function readList(list, owner) {
  let raw;
  try { raw = localStorage.getItem(keyFor(list, owner)); } catch { throw new StorageError('read'); }
  if (raw === null) return { entries: [], damaged: false };
  let parsed;
  try { parsed = JSON.parse(raw); } catch { parsed = null; }
  if (!Array.isArray(parsed)) return { entries: [], damaged: true };
  // The per-child list labels every entry with its owner; the unlabelled list has no labels.
  const sound = parsed.every((op) => wellFormed(op) && (list === 'legacy' || op.owner === owner));
  return sound ? { entries: parsed, damaged: false } : { entries: [], damaged: true };
}

/**
 * Every well-formed entry of the old lists this child may send, in list order, the unlabelled list
 * first. `legacy` says whether the server named this child as the owner of the unlabelled list.
 * Each is { op, identity, bytes }: what would be sent, what identifies it (with a digest of its
 * content), and the entry exactly as it was stored. `damaged` counts lists that hold damage.
 */
export async function oldEntries(owner, { legacy }) {
  const entries = [];
  let damaged = 0;
  for (const list of legacy ? ['legacy', 'child'] : ['child']) {
    const found = readList(list, owner);
    if (found.damaged) damaged += 1;
    for (const entry of found.entries) {
      const op = { opId: entry.opId, kind: entry.kind, sessionId: entry.sessionId, body: entry.body };
      const identity = { list, owner, opId: op.opId, kind: op.kind, sessionId: op.sessionId, digest: await digestOf(op) };
      entries.push({ op, identity, bytes: JSON.stringify(entry), local: entry.local ?? null });
    }
  }
  return { entries, damaged };
}
