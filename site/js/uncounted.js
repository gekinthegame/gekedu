// The parent's view of answers that were not counted and are kept in this browser only.
//
// An answer the server refused for good, or one given after its step was already being finished on
// this computer, is not part of the learning record. The server holds no trace of it. It stays in
// this browser's queue (queue-store.js) so that it is not lost without anyone knowing, and this is
// where a parent sees it and can hide the notice.
import { h, when, act } from './ui.js';
import { uncounted, hide, StorageError } from './queue-store.js';

const REASON = {
  'closed-here': 'This step was already being finished on this computer when the answer was given.',
  conflict: 'Two different answers were kept under the same id, so this one was not sent.',
  session_completed: 'The step was already finished when this answer reached the server.',
  sitting_finished: 'The game was already finished when this answer reached the server.',
  attempt_id_conflict: 'Two different game answers were kept under the same id, so this one was not saved.',
  wrong_item: 'The game had already moved past this question when this answer arrived.',
  pending_continue: 'This game question was waiting for Continue before taking another answer.',
  too_many_tries: 'This question already had as many tries as are kept.',
};
const reasonText = (code) => REASON[code] ?? `The server did not accept this answer (${code}).`;

/** The answer of an old-list entry, as it was stored. Such an entry has no label. */
function storedAnswer(bytes) {
  let entry = null;
  try { entry = JSON.parse(bytes); } catch { /* shown as unreadable below */ }
  return entry?.body?.answer === undefined ? 'cannot be read' : JSON.stringify(entry.body.answer);
}

function describe(line) {
  const at = line.at ? when(line.at) : 'time not known';
  if (line.label) return `${line.label.title}, ${line.label.step}. Question: ${line.label.question} Answer given: ${line.label.answer}. ${at}. ${reasonText(line.reason)}`;
  return `From an older page. Answer as stored: ${storedAnswer(line.bytes)}. ${at}. ${reasonText(line.reason)}`;
}

const OLD_PAGE_NOTE = ' An older page may still hold this entry in this browser; hiding the notice does not erase that.';

/**
 * The section for one child, or null when there is nothing to show.
 * @param owner "family.child", built from ids in the signed-in parent's own replies from the
 *   server, so another family's records in this browser are never listed.
 * @param redraw draws the parent's page again after a notice is hidden.
 */
export async function uncountedSection(owner, redraw) {
  let lines = null;
  try { lines = await uncounted(owner); } catch (err) { if (!(err instanceof StorageError)) throw err; }
  if (lines === null) return h('p', { class: 'muted', id: 'uncounted-unreadable' }, 'This browser cannot read the answers it keeps, so it cannot say whether any were left uncounted.');
  if (lines.length === 0) return null;
  const error = h('p', { class: 'error', id: 'uncounted-error', role: 'alert' });
  return h('div', { id: 'uncounted' },
    h('h3', {}, 'Not counted, kept on this device only'),
    h('p', { class: 'muted', id: 'uncounted-about' }, 'These answers are not part of the learning record. They are kept in this browser on this computer and cannot be seen on another device.'),
    h('ul', { class: 'list', id: 'uncounted-list' }, lines.map((line) => h('li', { class: 'uncounted-line', 'data-old': String(line.fromOldList), 'data-reason': line.reason ?? '' },
      h('span', { class: 'uncounted-text' }, describe(line)),
      line.fromOldList ? h('span', { class: 'muted uncounted-old-note' }, OLD_PAGE_NOTE) : null,
      h('button', { class: 'plain small uncounted-hide', onclick: (e) => act(e.currentTarget, error, async () => { await hide(owner, line.ref); await redraw(); }) }, 'Hide this notice')))),
    error);
}
