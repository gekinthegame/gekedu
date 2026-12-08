// What the Chrome checks ask a page about its answer queue. The queue is in the browser's database
// storage, so these ask the page's own code (the same module instance the page is running) instead
// of reading a storage key.
const state = "import('./js/outbox.js').then((m) => m.queueState())";

/** How many answers this page counts as waiting to be saved; -1 if it cannot read its queue. */
export const waitingCount = (page) => page.eval(`${state}.then((q) => (q.unreadable ? -1 : q.waiting))`);
/** The ids of the answers waiting, in the order they will be sent. */
export const waitingIds = (page) => page.eval(`${state}.then((q) => q.answers.map((a) => a.opId))`);
/** How many answers this page counts as not counted. */
export const notCountedCount = (page) => page.eval(`${state}.then((q) => q.notCounted)`);

/** Every record of the queue database, for checks that look at what is kept: { ops, sessions, old }. */
export const queueRecords = (page) => page.eval(`new Promise((resolve, reject) => {
  const open = indexedDB.open('gek_queue_v2');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const db = open.result;
    if (!db.objectStoreNames.contains('ops')) { db.close(); resolve({ ops: [], sessions: [], old: [] }); return; }
    const t = db.transaction(['ops', 'sessions', 'old'], 'readonly');
    const out = {};
    for (const name of ['ops', 'sessions', 'old']) { const all = t.objectStore(name).getAll(); all.onsuccess = () => { out[name] = all.result; }; }
    t.oncomplete = () => { db.close(); resolve(out); };
    t.onabort = () => { db.close(); reject(t.error); };
  };
})`);

/** Make the queue database unusable in this page, as a full or blocked disk would. */
export const blockQueue = (page) => page.eval(`(() => {
  window.__realTransaction = window.__realTransaction ?? IDBDatabase.prototype.transaction;
  window.__realOpen = window.__realOpen ?? IDBFactory.prototype.open;
  IDBDatabase.prototype.transaction = function () { throw new DOMException('blocked', 'QuotaExceededError'); };
  IDBFactory.prototype.open = function () { throw new DOMException('blocked', 'SecurityError'); };
})()`);
export const unblockQueue = (page) => page.eval(`(() => {
  IDBDatabase.prototype.transaction = window.__realTransaction;
  IDBFactory.prototype.open = window.__realOpen;
})()`);

/** The operations of one child ("family.child") that are waiting in the queue database, in order. */
export const waitingOf = async (page, owner) => (await queueRecords(page)).ops
  .filter((op) => op.owner === owner && op.state === 'waiting')
  .map(({ opId, kind, sessionId, body }) => ({ opId, kind, owner, sessionId, body }));

/**
 * Test equipment for a wait on storage: installed in a page, it counts the page's database
 * transactions and, at the one asked for, keeps the database busy with a real transaction of its
 * own (reads only) so that the page's transaction has to wait, as on a slow disk. Nothing of the
 * application is replaced: its transaction is created as always and runs when the wait is over.
 *   storageWaits.arm(n)   count from now; the n-th transaction waits (0: none does)
 *   storageWaits.held     true once that transaction is waiting
 *   storageWaits.release  let it run; storageWaits.over is true when the busy transaction ended
 */
const STORAGE_WAITS = `(() => {
  if (window.storageWaits) return true;
  const real = IDBDatabase.prototype.transaction;
  const w = { seen: 0, at: 0, held: false, over: false, release: () => true };
  const keepBusy = (db) => {
    const busy = real.call(db, [...db.objectStoreNames], 'readwrite');
    let released = false;
    const again = () => { const r = busy.objectStore('ops').get(0); r.onsuccess = () => { if (!released) again(); }; };
    again();
    busy.oncomplete = () => { w.over = true; };
    w.held = true;
    w.release = () => { released = true; return true; };
  };
  IDBDatabase.prototype.transaction = function (...args) {
    w.seen += 1;
    if (w.seen === w.at) keepBusy(this);
    return real.apply(this, args);
  };
  w.arm = (at) => { Object.assign(w, { seen: 0, at, held: false, over: false }); return true; };
  window.storageWaits = w;
  return true;
})()`;
/** Count this page's database transactions from now; make the n-th one wait (0: only count). */
export const armStorageWait = async (page, n) => { await page.eval(STORAGE_WAITS); return page.eval(`window.storageWaits.arm(${n})`); };
/** { seen, held, over } of the wait armed last. */
export const storageWait = (page) => page.eval('(({ seen, held, over }) => ({ seen, held, over }))(window.storageWaits)');
export const releaseStorageWait = (page) => page.eval('window.storageWaits.release()');
