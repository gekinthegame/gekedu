// The form with which a parent writes or changes an entry of the learning record, or adds the titles
// of the readings used on a worksheet (docs/LEARNING_RECORD.md sections 3.2 and 3.3).
import { api, ApiError } from './api.js';
import { h, act } from './ui.js';
import { SUBJECT, KIND, dayWords } from './record-words.js';

const FIELD = {
  day: 'Choose the day.', future: 'The day cannot be in the future.', kind: 'Choose what kind of activity it was.', title: 'Say in a few words what was done (200 letters at most).',
  subject: 'Choose a subject from the list.', minutes: 'Minutes are a whole number from 1 to 1440. You can leave them empty.', readings: 'Write one title on each line: at least one for a worksheet, 20 at most, 200 letters each.',
  note: 'The note is too long: 2,000 letters at most.', lesson: 'There is no work on that worksheet on that day.',
};
/** Why an entry is not as this form has it. The record is then shown as it is now. */
const MOVED = {
  entry_changed: 'This entry was changed on another screen, so your change was not saved. It is shown below as it is now.',
  entry_changed_since: 'This entry was saved before and has been changed since. It is shown below as it is now.',
  entry_id_conflict: 'This entry was already saved the first time, with the words it had then. It is shown below; change it there.',
  entry_removed: 'This entry was removed on another screen, so nothing was saved.',
  readings_there: 'Titles were already added to this worksheet on another screen. They are shown below.',
  not_found: 'This entry is not there any more.',
};

const labelled = (text, field) => h('p', {}, h('label', { for: field.id }, text), field);
const select = (id, options, value, empty) => {
  const field = h('select', { id }, empty ? h('option', { value: '' }, empty) : null, Object.entries(options).map(([v, text]) => h('option', { value: v }, text)));
  field.value = value ?? '';
  return field;
};
const area = (id, value, rows) => { const field = h('textarea', { id, rows }); field.value = value; return field; };

/** The fields of an entry of the parent's own, and what they say. */
function entryFields(entry, today) {
  const day = h('input', { type: 'date', id: 'entry-day', max: today, value: entry?.day ?? today, required: true });
  const kind = select('entry-kind', KIND, entry?.kind, 'Choose…');
  const title = h('input', { type: 'text', id: 'entry-title', maxlength: '200', autocomplete: 'off', value: entry?.title ?? '' });
  const subject = select('entry-subject', Object.fromEntries(Object.entries(SUBJECT).filter(([id]) => id !== 'none')), entry?.subject === 'none' ? '' : entry?.subject, 'No subject');
  const minutes = h('input', { type: 'text', inputmode: 'numeric', id: 'entry-minutes', maxlength: '4', autocomplete: 'off', value: entry?.minutes ?? '' });
  const readings = area('entry-readings', (entry?.readings ?? []).join('\n'), '3');
  const note = area('entry-note', entry?.note ?? '', '3');
  const number = () => { const text = minutes.value.trim(); return text === '' ? null : /^\d+$/.test(text) ? Number(text) : 0; };
  return {
    nodes: [labelled('Day it was done', day), labelled('Kind', kind), labelled('What was done', title), labelled('Subject, if you want one', subject),
      labelled('Minutes, if you want them', minutes), labelled('Titles of what was read, one on each line', readings), labelled('A note for yourself, if you want one', note)],
    says: () => ({ day: day.value, kind: kind.value, title: title.value, subject: subject.value || null, minutes: number(), readings: readings.value.split('\n'), note: note.value }),
  };
}
/** The one field for the readings of a worksheet line. */
function readingFields(line) {
  const readings = area('entry-readings', (line.readings?.titles ?? []).join('\n'), '4');
  return {
    nodes: [h('p', {}, `${line.title}, ${dayWords(line.day)}`), labelled('Titles of the readings that were used, one on each line', readings)],
    says: () => ({ day: line.day, kind: 'worksheet', lessonId: line.lessonId, version: line.version, readings: readings.value.split('\n') }),
  };
}

/**
 * @param {{ path: string, today: string, entry?: object, line?: object, done: (said?: string) => Promise<void>, close: () => void }} options
 *   `path` the record's address; `entry` the entry to change; `line` the worksheet line whose readings
 *   are written; `done` shows the record again, with a sentence when the entry is not as it was here
 */
export function entryForm({ path, today, entry = null, line = null, done, close }) {
  const held = line ? line.readings : entry;
  const { nodes, says } = line ? readingFields(line) : entryFields(entry, today);
  // One form is one entry: sent again after a lost reply, it carries the same id and is stored once.
  const id = held?.id ?? crypto.randomUUID();
  const error = h('p', { class: 'error', id: 'entry-error', role: 'alert' });
  const save = h('button', { id: 'entry-save', type: 'submit' }, 'Save');
  const send = async () => {
    try {
      if (held) await api('PUT', `${path}/entries/${id}`, { ...says(), revision: held.revision });
      else await api('POST', `${path}/entries`, { id, ...says() });
    } catch (err) {
      if (!(err instanceof ApiError)) throw err;
      if (err.code === 'entry_invalid') { error.textContent = FIELD[err.data?.field] ?? 'Please check what you entered.'; return; }
      if (err.status === 0) { error.textContent = 'The server did not answer, so it is not known whether this was saved. Press Save again; it will not be saved twice.'; return; }
      if (!MOVED[err.code]) throw err;
      await done(MOVED[err.code]);
      return;
    }
    await done();
  };
  return h('form', { id: 'entry-form', class: 'card', onsubmit: (e) => { e.preventDefault(); act(save, error, send); } },
    h('h2', {}, line ? 'Readings used on this worksheet' : entry ? 'Change this entry' : 'Add an entry'), nodes, error,
    h('p', { class: 'row' }, save, h('button', { type: 'button', class: 'plain', id: 'entry-cancel', onclick: close }, 'Cancel')));
}

/** The button that removes an entry, and the question it asks first. */
export function removeButton({ path, entry, error, done }) {
  const host = h('span', { class: 'row' });
  const ask = () => host.replaceChildren(
    h('span', {}, 'Remove this from the record? Its words are erased and cannot be brought back.'),
    h('button', { class: 'plain small entry-remove-yes', onclick: (e) => act(e.currentTarget, error, remove) }, 'Yes, remove it'),
    h('button', { class: 'plain small', onclick: rest }, 'Keep it'));
  const rest = () => host.replaceChildren(h('button', { class: 'plain small entry-remove', onclick: ask }, 'Remove'));
  const remove = async () => {
    try {
      await api('DELETE', `${path}/entries/${entry.id}`, { revision: entry.revision });
    } catch (err) {
      if (!(err instanceof ApiError) || !MOVED[err.code]) throw err;
      await done(err.code === 'entry_changed' ? 'This entry was changed on another screen, so it was not removed. It is shown below as it is now.' : MOVED[err.code]);
      return;
    }
    await done();
  };
  rest();
  return host;
}
