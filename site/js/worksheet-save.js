// Keeps a child's worksheet drafts saved on the server as they type, and says honestly whether they
// are (docs/LESSON_FORMAT_L3.md section 4). One save is on its way at a time, so the saves of this
// page arrive in the order they were made. Each names the revision it was typed on top of. If the
// server holds another one (the worksheet is open on a second screen, or was cleared there), the
// save is refused and nothing is written: this page cannot know which typing is the newer, so it
// sends nothing more for that question until the child has chosen (audit finding L3b-R1).
// Nothing is ever shown as saved that the server did not confirm.
import { api, ApiError, isSuperseded } from './api.js';

const WAIT_MS = 700;
const refused = (err) => err instanceof ApiError && err.code === 'draft_changed';
const written = (value) => JSON.stringify(value);
/** What kind of failure kept a save from being confirmed. Never anything the child typed. */
const kindOf = (err) => {
  if (!(err instanceof ApiError)) return `page-error ${err?.name ?? 'unknown'}`;
  return err.status === 0 ? 'no-reply' : `status ${err.status} ${err.code}`;
};

/**
 * @param {string} base the worksheet's address on the server
 * @param {Record<string, { value: object | null, revision: number }>} held the drafts the server sent
 * @param {(state: 'saved' | 'saving' | 'unsaved' | 'other-screen', why?: string) => void} tell told each time the
 *   state changes; with 'unsaved', also the kind of failure (for whoever looks into it, not shown to the child)
 * @param {(questionId: string) => void} otherScreen told when a question's save was refused
 */
export function draftSaver(base, held, tell, otherScreen) {
  const revision = new Map(Object.entries(held).map(([id, d]) => [id, d.revision]));
  const waiting = new Map();
  /** Saves that got no reply: whether they landed is not known until they are sent again. */
  const unanswered = new Map();
  /** Questions whose save was refused, with the revision the server said it holds. */
  const refusedAt = new Map();
  let timer = null;
  let running = null;
  let stopped = false;

  async function post(id, value) {
    try {
      const reply = await api('POST', `${base}/drafts`, { questionId: id, value, base: revision.get(id) ?? 0 });
      revision.set(id, reply.revision);
      unanswered.delete(id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) unanswered.set(id, value); else unanswered.delete(id);
      throw err;
    }
  }

  /**
   * A save that got no reply is sent again first, as it was: the server answers the same save the
   * same way, so this page learns whether it landed, and newer typing then goes on top of it. That
   * keeps a lost reply of this page's own from looking like a change on another screen.
   */
  async function sendOne(id, value) {
    const before = unanswered.get(id);
    if (before !== undefined && written(before) !== written(value)) await post(id, before);
    await post(id, value);
  }

  const settled = () => tell(refusedAt.size > 0 ? 'other-screen' : 'saved');

  async function run() {
    while (!stopped) {
      const id = [...waiting.keys()].find((one) => !refusedAt.has(one));
      if (id === undefined) break;
      const value = waiting.get(id);
      tell('saving');
      try {
        await sendOne(id, value);
        // Only what was sent is settled: typing that came during the save stays waiting.
        if (waiting.get(id) === value) waiting.delete(id);
      } catch (err) {
        if (isSuperseded(err)) { stopped = true; return; }
        if (!refused(err)) { tell('unsaved', kindOf(err)); return; }
        // Refused: kept on this screen, not sent again, and the child is asked at that question.
        refusedAt.set(id, err.data?.revision ?? 0);
        otherScreen(id);
      }
    }
    if (!stopped) settled();
  }

  /** Send everything waiting now. Resolves when this page has nothing it can send, or a save failed. */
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
      // Typing in a question whose save was refused stays on this screen until the child has chosen.
      if (refusedAt.has(id)) return;
      tell('saving');
      clearTimeout(timer);
      timer = setTimeout(flush, WAIT_MS);
    },
    flush,
    unsaved: () => waiting.size > 0,
    /** The first question that waits for the child to choose between two screens. */
    asksAbout: () => refusedAt.keys().next().value,
    /** The child chose what is on this screen: it is saved on top of what the server holds now. */
    keepMine(id, draft) {
      revision.set(id, refusedAt.get(id) ?? revision.get(id) ?? 0);
      refusedAt.delete(id);
      waiting.set(id, structuredClone(draft));
      return flush();
    },
    /** The child chose what the server holds: this page's typing for that question is let go. */
    tookOther(id, now) {
      revision.set(id, now);
      refusedAt.delete(id);
      waiting.delete(id);
      unanswered.delete(id);
      flush();
    },
    /** After "Clear my answers": nothing is waiting, and the server's new revisions are the ones to type on. */
    cleared(drafts) {
      waiting.clear();
      unanswered.clear();
      refusedAt.clear();
      for (const [id, d] of Object.entries(drafts)) revision.set(id, d.revision);
      tell('saved');
    },
    stop() { stopped = true; clearTimeout(timer); },
  };
}
