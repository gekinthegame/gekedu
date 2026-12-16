// The lines of a child's learning record (docs/LEARNING_RECORD.md section 3.1), from three sources:
// finished sittings, the stored answers on worksheets, and the parent's own entries.
// Everything is read in one batch, so the log and the samples of a packet are of one moment.
import { HttpError } from './http.js';
import { STAGE_LABEL } from './library.js';
import { dayOf, timesOf } from './record-days.js';
import { ENTRY_COLUMNS, entryForParent } from './record-entries.js';

export const MOST_LINES = 5000;
// What is read of the days before subjects are chosen. Only fewer days can make it less.
export const MOST_READ = 20_000;
const MOST_TRIES_READ = 100_000;
/** The subject is the second part of a lesson's number (grade-2/math/...), and the first of an old lesson's (math/...). */
const subjectOfLesson = (lessonId) => lessonId.split('/')[1] ?? 'none';
const subjectOfPack = (packId) => (packId.includes('/') ? packId.split('/')[0] : 'none');

const sittings = (c, { from, to }) => c.q.stmt(
  `SELECT a.session_id, a.school_day, a.pack_id, a.title, a.stage, a.summary, a.minutes, a.created_at, s.required
     FROM activity_log a JOIN learning_session s ON s.child_id = a.child_id AND s.id = a.session_id
     WHERE a.child_id = @child AND a.school_day BETWEEN ? AND ? ORDER BY a.id LIMIT ?`, from, to, MOST_READ + 1);
const tries = (c, span) => c.q.stmt(
  `SELECT t.lesson_id, t.version, t.sha256, t.question_id, t.try_number, t.result, t.client_at, t.received_at, l.title, l.state AS library_state
     FROM worksheet_try t JOIN library_lesson l ON l.lesson_id = t.lesson_id AND l.version = t.version
     WHERE t.child_id = @child AND t.received_at BETWEEN ? AND ? ORDER BY t.received_at, t.rowid LIMIT ?`, ...timesOf(c.config.schoolTz, span), MOST_TRIES_READ + 1);
const entries = (c, { from, to }) => c.q.stmt(
  `SELECT ${ENTRY_COLUMNS} FROM record_entry WHERE child_id = @child AND removed_at IS NULL AND day BETWEEN ? AND ? ORDER BY created_at, id LIMIT ?`, from, to, MOST_READ + 1);

const sittingLine = (r) => ({
  source: 'app', kind: 'sitting', id: r.session_id, day: r.school_day, at: r.created_at, subject: subjectOfPack(r.pack_id), title: r.title,
  stage: r.stage, stageLabel: STAGE_LABEL[r.stage] ?? r.stage, items: r.required, minutes: r.minutes, summary: r.summary,
});

/** One line for each worksheet, version, content and day. Counts come from the stored tries alone. */
function worksheetLines(zone, rows) {
  const lines = new Map();
  for (const t of rows) {
    const day = dayOf(zone, t.received_at);
    const id = `${t.lesson_id} ${t.version} ${t.sha256} ${day}`;
    if (!lines.has(id)) {
      lines.set(id, {
        source: 'app', kind: 'worksheet', id, day, at: t.received_at, subject: subjectOfLesson(t.lesson_id), title: t.title, lessonId: t.lesson_id, version: t.version, sha256: t.sha256,
        withdrawn: t.library_state === 'withdrawn', asked: new Set(), marked: 0, right: 0, retries: 0, kept: 0, clockDays: new Set(), readings: null,
      });
    }
    const line = lines.get(id);
    line.asked.add(t.question_id);
    if (t.result === 'kept') line.kept += 1;
    // Only the stored first try is a first try. One that stands first in these days is not made into one.
    if (t.try_number > 1) line.retries += 1;
    else if (t.result !== 'kept') { line.marked += 1; if (t.result === 'right') line.right += 1; }
    const clock = t.client_at === null ? null : dayOf(zone, t.client_at);
    if (clock !== null && clock !== day) line.clockDays.add(clock);
  }
  return [...lines.values()].map(({ asked, clockDays, ...line }) => ({ ...line, questions: asked.size, clockDays: [...clockDays].sort() }));
}

/** The parent's entries as lines. Titles of readings used on a worksheet go to that worksheet's line. */
function withEntries(sheets, rows) {
  const own = [];
  for (const row of rows) {
    const entry = entryForParent(row);
    const sheet = entry.kind === 'worksheet' ? sheets.find((l) => l.lessonId === entry.lessonId && l.version === entry.version && l.day === entry.day) : null;
    if (sheet) sheet.readings = { id: entry.id, revision: entry.revision, titles: entry.readings, createdAt: entry.createdAt, changedAt: entry.changedAt };
    else if (entry.kind !== 'worksheet') own.push({ ...entry, source: 'parent', at: entry.createdAt, subject: entry.subject ?? 'none' });
  }
  return own;
}

/** A line without the fields named. */
export const without = (line, names) => Object.fromEntries(Object.entries(line).filter(([name]) => !names.includes(name)));
const refuse = (rows, most, code) => { if (rows.length > most) throw new HttpError(409, code); };
/**
 * The lines of these days, oldest first, of the subjects wanted (of all, if none are named).
 * `found` are all subjects of these days; `more` are further statements read at the same moment.
 * @returns {Promise<{ lines: object[], found: string[], more: object[][] }>}
 */
export async function readLog(c, span, { subjects = null, more = [] } = {}) {
  const [a, t, e, ...rest] = (await c.q.batch([sittings(c, span), tries(c, span), entries(c, span), ...more])).map((r) => r.results);
  refuse(t, MOST_TRIES_READ, 'days_too_full');
  for (const rows of [a, e]) refuse(rows, MOST_READ, 'days_too_full');
  const sheets = worksheetLines(c.config.schoolTz, t);
  const all = [...a.map(sittingLine), ...sheets, ...withEntries(sheets, e)];
  const lines = subjects ? all.filter((l) => subjects.has(l.subject)) : all;
  refuse(lines, MOST_LINES, 'record_too_long');
  lines.sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : x.at - y.at || (x.id < y.id ? -1 : 1)));
  return { lines, found: [...new Set(all.map((l) => l.subject))].sort(), more: rest };
}
