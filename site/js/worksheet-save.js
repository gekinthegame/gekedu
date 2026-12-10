// Keeps a child's worksheet drafts saved on the server as they type, and says honestly whether they
// are (docs/LESSON_FORMAT_L3.md section 4). One save is on its way at a time, so the saves of this
// page arrive in the order they were made. Each names the revision it was typed on top of; if the
// server holds a newer one (another screen), this page's typing is the newest and is sent again on
// top of that. Nothing is ever shown as saved that the server did not confirm.
import { api, ApiError, isSuperseded } from './api.js';

const WAIT_MS = 700;
const TRIES_ON_TOP = 3;

/**
 * @param {string} base the worksheet's address on the server
 * @param {Record<string, { value: object | null, revision: number }>} held the drafts the server sent
 * @param {(state: 'saved' | 'saving' | 'unsaved') => void} tell told each time the state changes
 */
export function draftSaver(base, held, tell) {
  const revision = new Map(Object.entries(held).map(([id, d]) => [id, d.revision]));
  const waiting = new Map();
  let timer = null;
  let running = null;
  let stopped = false;

  async function sendOne(id, value) {
    for (let n = 0; n < TRIES_ON_TOP; n += 1) {
      try {
        const reply = await api('POST', `${base}/drafts`, { questionId: id, value, base: revision.get(id) ?? 0 });
        revision.set(id, reply.revision);
        return;
      } catch (err) {
        if (!(err instanceof ApiError) || err.code !== 'draft_changed') throw err;
        revision.set(id, err.data?.revision ?? 0);
      }
    }
    throw new ApiError(409, 'draft_changed');
  }

  async function run() {
    while (waiting.size > 0 && !stopped) {
      const [id, value] = waiting.entries().next().value;
      tell('saving');
      try {
        await sendOne(id, value);
        // Only what was sent is settled: typing that came during the save stays waiting.
        if (waiting.get(id) === value) waiting.delete(id);
      } catch (err) {
        if (isSuperseded(err)) { stopped = true; return; }
        tell('unsaved');
        return;
      }
    }
    if (!stopped) tell('saved');
  }

  /** Send everything waiting now. Resolves when this page has nothing unsaved, or a save failed. */
  function flush() {
    clearTimeout(timer);
    timer = null;
    running = (running ?? Promise.resolve()).then(run);
    return running;
  }

  return {
    /** Note a change to one question's draft; it is sent shortly, with any later typing. */
    changed(id, draft) {
      waiting.set(id, structuredClone(draft));
      tell('saving');
      clearTimeout(timer);
      timer = setTimeout(flush, WAIT_MS);
    },
    flush,
    unsaved: () => waiting.size > 0,
    /** After "Clear my answers": nothing is waiting, and the server's new revisions are the ones to type on. */
    cleared(drafts) {
      waiting.clear();
      for (const [id, d] of Object.entries(drafts)) revision.set(id, d.revision);
      tell('saved');
    },
    stop() { stopped = true; clearTimeout(timer); },
  };
}
