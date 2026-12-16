// A parent's own entries in a child's learning record (docs/LEARNING_RECORD.md sections 3.3 and 4.1).
// Every request here goes through c.q, the doorway of one child of the signed-in family.
import { HttpError } from './http.js';
import { dayOf, isDay, roughly } from './record-days.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KINDS = new Set(['reading', 'writing', 'hands-on', 'pe', 'outing', 'other', 'worksheet']);
export const SUBJECT = /^[a-z][a-z-]{0,29}$/;
const MOST_READINGS = 20;
const FIELDS = ['day', 'kind', 'title', 'subject', 'minutes', 'readings', 'note', 'lesson_id', 'version'];
/** The fields of an entry that a request sets, as SQL and as values in the same order. */
const valuesOf = (entry) => FIELDS.map((name) => entry[name]);

const bad = (field) => new HttpError(422, 'entry_invalid', { field });
/** A line of text without control characters and with single spaces; null when it is empty. */
function line(value, field, most) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw bad(field);
  const text = value.normalize('NFC').replace(/[\p{Cc}\s]+/gu, ' ').trim();
  if (text.length > most) throw bad(field);
  return text || null;
}
/** A note keeps its line ends. */
function noteOf(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw bad('note');
  const text = value.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n]+/gu, ' ').trim();
  if (text.length > 2000) throw bad('note');
  return text || null;
}
/** Titles in the order given, each once: the same words in other capitals are the same title. */
function readingsOf(value) {
  if (!Array.isArray(value) || value.length > MOST_READINGS) throw bad('readings');
  const titles = new Map();
  for (const item of value) {
    const title = line(item, 'readings', 200);
    if (title && !titles.has(title.toLowerCase())) titles.set(title.toLowerCase(), title);
  }
  return [...titles.values()];
}

/** The worksheet an entry of titles belongs to. The child must have worked on it that day. */
async function worksheetOf(c, { day, lessonId, version }) {
  if (typeof lessonId !== 'string' || lessonId.length > 80 || !Number.isSafeInteger(version) || version < 1) throw bad('lesson');
  const [first, last] = roughly({ from: day, to: day });
  const tries = await c.q.all('SELECT received_at FROM worksheet_try WHERE child_id = @child AND lesson_id = ? AND version = ? AND received_at BETWEEN ? AND ?', lessonId, version, first, last);
  if (!tries.some((t) => dayOf(c.config.schoolTz, t.received_at) === day)) throw bad('lesson');
  return { lesson_id: lessonId, version };
}

/** What a request says an entry is to be, in the form it is stored in. */
async function entryOf(c) {
  const { day, kind } = c.body;
  if (!isDay(day) || day < '2000-01-01') throw bad('day');
  if (day > dayOf(c.config.schoolTz, c.now)) throw bad('future');
  if (!KINDS.has(kind)) throw bad('kind');
  const readings = readingsOf(c.body.readings ?? []);
  const entry = { day, kind, title: null, subject: null, minutes: null, readings: JSON.stringify(readings), note: null, lesson_id: null, version: null };
  if (kind === 'worksheet') {
    if (readings.length === 0) throw bad('readings');
    return { ...entry, ...await worksheetOf(c, c.body) };
  }
  const subject = c.body.subject ?? null;
  const minutes = c.body.minutes ?? null;
  if (subject !== null && (typeof subject !== 'string' || !SUBJECT.test(subject) || subject === 'none')) throw bad('subject');
  if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) throw bad('minutes');
  const title = line(c.body.title, 'title', 200);
  if (!title) throw bad('title');
  return { ...entry, title, subject, minutes, note: noteOf(c.body.note) };
}

export const ENTRY_COLUMNS = `id, ${FIELDS.join(', ')}, revision, created_at, changed_at`;
/** An entry as a parent's page reads it. */
export const entryForParent = (row) => ({
  id: row.id, revision: row.revision, day: row.day, kind: row.kind, title: row.title, subject: row.subject, minutes: row.minutes,
  readings: JSON.parse(row.readings), note: row.note, lessonId: row.lesson_id, version: row.version, createdAt: row.created_at, changedAt: row.changed_at,
});
const stored = (c, id) => c.q.first('SELECT * FROM record_entry WHERE child_id = @child AND id = ?', id);
const says = (row, entry) => FIELDS.every((name) => row[name] === entry[name]);

/**
 * Write an entry. Body: { id, day, kind, title, subject, minutes, readings, note } or, for the
 * readings of a worksheet, { id, day, kind: 'worksheet', lessonId, version, readings }.
 * An id that is there already is never written again; what is stored decides the answer.
 */
export async function createEntry(c) {
  const { id } = c.body;
  if (typeof id !== 'string' || !UUID.test(id)) throw new HttpError(400, 'invalid_request');
  const answer = (row, entry) => {
    if (row.removed_at !== null) throw new HttpError(409, 'entry_removed');
    if (row.revision > 1) throw new HttpError(409, 'entry_changed_since');
    if (!says(row, entry)) throw new HttpError(409, 'entry_id_conflict');
    return { entry: entryForParent(row) };
  };
  const before = await stored(c, id);
  const entry = before && (before.removed_at !== null || before.revision > 1) ? null : await entryOf(c);
  if (before) return answer(before, entry);
  await c.q.run(
    `INSERT INTO record_entry (family_id, child_id, id, ${FIELDS.join(', ')}, revision, created_at)
       VALUES (@family, @child, ?, ${FIELDS.map(() => '?').join(', ')}, 1, ?) ON CONFLICT DO NOTHING`, id, ...valuesOf(entry), c.now);
  const row = await stored(c, id);
  if (!row) throw new HttpError(409, 'readings_there');   // another entry holds that worksheet's titles for that day
  return answer(row, entry);
}

const revisionIn = (body) => {
  if (!Number.isSafeInteger(body.revision) || body.revision < 1) throw new HttpError(400, 'invalid_request');
  return body.revision;
};
/** The entry named in the path, or the same answer for one of another child and one that never was. */
async function found(c) {
  const row = await stored(c, c.params.entry);
  if (!row) throw new HttpError(404, 'not_found');
  return row;
}

/** Change an entry. Body as for writing one, with the `revision` it was read at. An entry stays with its worksheet. */
export async function changeEntry(c) {
  const revision = revisionIn(c.body);
  const before = await found(c);
  if (before.removed_at !== null) throw new HttpError(409, 'entry_removed');
  const entry = await entryOf(c);
  if ((before.kind === 'worksheet' || entry.kind === 'worksheet') && !['kind', 'day', 'lesson_id', 'version'].every((name) => before[name] === entry[name])) throw bad('kind');
  await c.q.run(
    `UPDATE record_entry SET ${FIELDS.map((name) => `${name} = ?`).join(', ')}, revision = revision + 1, changed_at = ?
       WHERE child_id = @child AND id = ? AND revision = ? AND removed_at IS NULL`, ...valuesOf(entry), c.now, before.id, revision);
  const row = await stored(c, before.id);
  if (row.removed_at !== null) throw new HttpError(409, 'entry_removed');
  // One more than what was named, with these words: this change, now or when it was sent before.
  if (row.revision !== revision + 1 || !says(row, entry)) throw new HttpError(409, 'entry_changed');
  return { entry: entryForParent(row) };
}

/** Remove an entry. Body: { revision }. Its words go in the same write; what stays keeps it removed. */
export async function removeEntry(c) {
  const revision = revisionIn(c.body);
  await found(c);
  await c.q.run(
    `UPDATE record_entry SET ${FIELDS.map((name) => `${name} = NULL`).join(', ')}, revision = revision + 1, removed_at = ?
       WHERE child_id = @child AND id = ? AND revision = ? AND removed_at IS NULL`, c.now, c.params.entry, revision);
  if ((await stored(c, c.params.entry)).removed_at === null) throw new HttpError(409, 'entry_changed');
  return { removed: true };
}
