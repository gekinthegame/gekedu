// Lesson format part L3b (docs/LESSON_FORMAT_L3.md section 4): a child's work on a worksheet.
// Registered into the router by app.js.
//
//   * a draft is what is typed for one question and not yet checked. It is saved as the child goes,
//     and a save names the revision it was typed on top of, so an older save never replaces a newer
//     one or puts back what was cleared;
//   * a try is one press of "Check my answer". The server marks it with the lesson checker's own
//     marking rules against key.json and keeps it for good. The reply says right or not, and which
//     boxes to look at again. It never holds the answer or the explanation;
//   * the parent reads each child's tries beside the key.
//
// The marking rules are handed to the application when it starts (env.lessonMarking); nothing of
// the lesson checker is loaded here, so the application still starts without it (check K12). A
// server without them lets a child read and takes no tries.
import { HttpError } from './http.js';
import { scoped } from './scope.js';
import { canonical } from './canonical.js';
import { fromBase64 } from './lessons.js';
import { openRow, sheetOf, versionOf, CHILD_ID } from './child-lessons.js';
import { childGameHistory } from './child-game-sittings.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_DRAFT = 6000;
/** Tries kept for one question of one worksheet. Far more than a child needs; it bounds what a page can store. */
export const MAX_TRIES = 200;

/** The worksheet's own questions by id. A question that is not on the worksheet cannot be answered here. */
const questionsOf = (sheet) => new Map(Object.values(sheet.worksheet).flat().map((q) => [q.id, q]));
const questionId = (body, questions) => {
  if (typeof body.questionId !== 'string' || !questions.has(body.questionId)) throw new HttpError(422, 'unknown_question');
  return body.questionId;
};

const keys = new Map(); // identity -> the key's entries; the files of an identity never change
/** The key of the lesson in `row`. Read only to mark a try and for a parent; never for a child's page. */
async function keyOf(c, row) {
  if (!keys.has(row.sha256)) {
    const file = await c.q.first("SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = 'key.json'", row.lesson_id, row.version);
    if (!file) throw new HttpError(409, 'content_unavailable');
    if (keys.size > 200) keys.clear();
    keys.set(row.sha256, JSON.parse(new TextDecoder().decode(fromBase64(file.content))).entries);
  }
  return keys.get(row.sha256);
}

const WHERE_SHEET = 'child_id = @child AND lesson_id = ? AND version = ?';
const tryForChild = (t) => ({ tryNumber: t.try_number, result: t.result, answer: JSON.parse(t.answer), ...(t.detail ? JSON.parse(t.detail) : {}) });

/** Every draft of this worksheet, and the latest try of each question. */
async function workOf(c, row) {
  const drafts = await c.q.all(`SELECT question_id, value, revision FROM worksheet_draft WHERE ${WHERE_SHEET}`, row.lesson_id, row.version);
  const tries = await c.q.all(
    `SELECT question_id, try_number, result, answer, detail FROM worksheet_try AS t WHERE ${WHERE_SHEET}
       AND try_number = (SELECT MAX(try_number) FROM worksheet_try AS m WHERE m.child_id = @child AND m.lesson_id = t.lesson_id AND m.version = t.version AND m.question_id = t.question_id)`,
    row.lesson_id, row.version);
  return {
    drafts: Object.fromEntries(drafts.map((d) => [d.question_id, { value: d.value === null ? null : JSON.parse(d.value), revision: d.revision }])),
    last: Object.fromEntries(tries.map((t) => [t.question_id, tryForChild(t)])),
  };
}

const work = async (c) => workOf(c, await openRow(c));

// Save what is typed for one question. Body: { questionId, value, base }.
//   base  the revision this page last saw for that question (0 if it saw none).
// The save lands only on top of that revision. The same save sent again is the same save. Anything
// else is refused with the revision now held and writes nothing; the page then asks the child which
// answer to keep (docs/LESSON_FORMAT_L3.md section 4.2).
async function saveDraft(c) {
  const row = await openRow(c);
  const id = questionId(c.body, questionsOf(await sheetOf(c, row)));
  const { value, base } = c.body;
  const text = value !== null && typeof value === 'object' && !Array.isArray(value) ? canonical(value) : null;
  if (text === null || text.length > MAX_DRAFT || !Number.isSafeInteger(base) || base < 0) throw new HttpError(400, 'invalid_request');
  await c.q.batch([
    // A first save makes the draft; it does nothing if a draft is already there.
    c.q.stmt(
      `INSERT INTO worksheet_draft (family_id, child_id, lesson_id, version, question_id, value, revision, saved_at)
         SELECT @family, @child, ?, ?, ?, ?, 1, ? WHERE ? = 0 ON CONFLICT (child_id, lesson_id, version, question_id) DO NOTHING`,
      row.lesson_id, row.version, id, text, c.now, base),
    // A later save lands only on the revision it names.
    c.q.stmt(`UPDATE worksheet_draft SET value = ?, revision = revision + 1, saved_at = ? WHERE ${WHERE_SHEET} AND question_id = ? AND revision = ? AND ? > 0`, text, c.now, row.lesson_id, row.version, id, base, base),
  ]);
  const now = await c.q.first(`SELECT value, revision FROM worksheet_draft WHERE ${WHERE_SHEET} AND question_id = ?`, row.lesson_id, row.version, id);
  if (now && now.revision === base + 1 && now.value === text) return { saved: true, revision: now.revision };
  throw new HttpError(409, 'draft_changed', { revision: now?.revision ?? 0 });
}

// "Clear my answers": every draft of this worksheet is emptied and moves on one revision, and every
// question that had no draft gets an empty one. So a save still on its way from before the clearing
// cannot put an answer back, whether or not that question had been saved before (audit finding
// L3b-R2). No try is touched.
async function clearDrafts(c) {
  const row = await openRow(c);
  const ids = [...questionsOf(await sheetOf(c, row)).keys()];
  await c.q.batch([
    c.q.stmt(`UPDATE worksheet_draft SET value = NULL, revision = revision + 1, saved_at = ? WHERE ${WHERE_SHEET}`, c.now, row.lesson_id, row.version),
    ...ids.map((id) => c.q.stmt(
      `INSERT INTO worksheet_draft (family_id, child_id, lesson_id, version, question_id, value, revision, saved_at)
         VALUES (@family, @child, ?, ?, ?, NULL, 1, ?) ON CONFLICT (child_id, lesson_id, version, question_id) DO NOTHING`,
      row.lesson_id, row.version, id, c.now)),
  ]);
  return { cleared: true, drafts: (await workOf(c, row)).drafts };
}

/** What the marking rules say of an answer, as what is stored: the result and, for several boxes, the wrong ones. */
function marked(marking, question, entry, answer) {
  const out = marking.TYPES[question.type].mark(question, entry, answer);
  // Not an answer of this kind at all (a blank, letters in a number box): not a try.
  if (!out.ok) throw new HttpError(422, 'invalid_answer');
  if (!out.marked) return { result: 'kept', detail: null };
  const wrongFields = out.fields ? Object.keys(out.fields).filter((field) => !out.fields[field]) : null;
  return { result: out.correct ? 'right' : 'wrong', detail: wrongFields && wrongFields.length > 0 ? JSON.stringify({ wrongFields }) : null };
}

// One press of "Check my answer". Body: { tryId, questionId, answer, clientAt }.
// The reply says whether it was right, never what the answer is.
async function recordTry(c) {
  const { tryId, answer } = c.body;
  if (typeof tryId !== 'string' || !UUID.test(tryId) || typeof c.body.questionId !== 'string' || c.body.questionId.length > 90) throw new HttpError(400, 'invalid_request');
  const stored = () => c.q.first('SELECT * FROM worksheet_try WHERE child_id = @child AND id = ?', tryId);
  const reply = (t) => ({ saved: true, ...tryForChild(t) });
  // The same press sent again (a retry after a lost reply) is the same try, even if the lesson has
  // since been stopped. The same id with another question or answer is refused.
  const sameTry = (t) => {
    if (t.lesson_id !== c.params.lesson || t.version !== versionOf(c) || t.question_id !== c.body.questionId || t.answer !== canonical(answer)) throw new HttpError(409, 'try_id_conflict');
    return reply(t);
  };
  const already = await stored();
  if (already) return sameTry(already);

  const row = await openRow(c);
  if (!c.env.lessonMarking) throw new HttpError(409, 'answering_unavailable');
  const questions = questionsOf(await sheetOf(c, row));
  const id = questionId(c.body, questions);
  const { result, detail } = marked(c.env.lessonMarking, questions.get(id), (await keyOf(c, row))[id], answer);
  const clientAt = Number.isSafeInteger(c.body.clientAt) && c.body.clientAt > 0 ? c.body.clientAt : null;
  let made;
  try {
    // The try number is taken inside the insert, so two presses arriving together get 1 and 2.
    // The database refuses the row if the lesson was stopped or withdrawn a moment ago.
    made = await c.q.first(
      `INSERT INTO worksheet_try (family_id, child_id, id, lesson_id, version, sha256, question_id, try_number, answer, result, detail, client_at, received_at)
         SELECT @family, @child, ?, ?, ?, ?, ?, n.next, ?, ?, ?, ?, ?
         FROM (SELECT COALESCE(MAX(try_number), 0) + 1 AS next FROM worksheet_try WHERE ${WHERE_SHEET} AND question_id = ?) AS n
         WHERE n.next <= ? RETURNING *`,
      tryId, row.lesson_id, row.version, row.sha256, id, canonical(answer), result, detail, clientAt, c.now, row.lesson_id, row.version, id, MAX_TRIES);
  } catch (err) {
    const raced = await stored();
    if (raced) return sameTry(raced);
    if (/a try needs a lesson/.test(String(err?.message))) throw new HttpError(404, 'not_found');
    throw err;
  }
  if (!made) throw new HttpError(409, 'too_many_tries');
  return reply(made);
}

/** One question for the parent: what was asked, what the key says, and every try in order. */
function questionForParent(q, entry, marking, tries) {
  const out = { ...q, tries };
  if (marking && 'answer' in entry) out.answers = marking.TYPES[q.type].answers(q, entry);
  for (const name of ['explanation', 'guide', 'sample']) if (name in entry) out[name] = entry[name];
  return out;
}

// A parent reads one child's work on one lesson version, beside the key. It is there whatever has
// happened since: a stopped lesson and a withdrawn version keep the work that was done.
async function childWork(c) {
  const childId = c.params.id;
  const version = versionOf(c);
  if (!CHILD_ID.test(childId) || !(await c.q.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const row = await c.q.first(
    `SELECT cl.lesson_id, cl.version, cl.sha256, cl.state, l.state AS library_state FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version
       WHERE cl.family_id = @family AND cl.child_id = ? AND cl.lesson_id = ? AND cl.version = ?`, childId, c.params.lesson, version);
  if (!row) throw new HttpError(404, 'not_found');
  const sheet = await sheetOf(c, row);
  const key = await keyOf(c, row);
  const all = await c.q.all('SELECT question_id, try_number, result, answer, detail, received_at FROM worksheet_try WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ? ORDER BY question_id, try_number', childId, row.lesson_id, row.version);
  const triesOf = (id) => all.filter((t) => t.question_id === id).map((t) => ({ ...tryForChild(t), at: t.received_at }));
  const sections = Object.fromEntries(Object.entries(sheet.worksheet).map(([section, questions]) => [section, questions.map((q) => questionForParent(q, key[q.id], c.env.lessonMarking, triesOf(q.id)))]));
  let gameSittings = [];
  let gameSittingsUnavailable = false;
  try {
    gameSittings = await childGameHistory(c.q.withChild(childId), row, key, c.env.lessonMarking);
  } catch (err) {
    c.env.log?.(`could not read game sittings for ${row.lesson_id} v${row.version}: ${err?.message ?? err}`);
    gameSittingsUnavailable = true;
  }
  return {
    lessonId: row.lesson_id,
    version: row.version,
    title: sheet.title,
    state: row.state,
    withdrawn: row.library_state === 'withdrawn',
    sections,
    gameSittings,
    ...(gameSittingsUnavailable ? { gameSittingsUnavailable: true } : {}),
  };
}

export function registerWorksheetWork({ route: plainRoute, PARENT, STUDENT }) {
  // A student's doorway is that child of that family; a parent's is their family.
  const route = (method, path, roles, handler) => plainRoute(method, path, roles, (c) => {
    const { familyId, childId } = c.session;
    c.q = roles === STUDENT ? scoped(c.db, { familyId, childId }) : scoped(c.db, { familyId });
    return handler(c);
  });
  route('GET', '/api/student/worksheets/:lesson/:version/work', STUDENT, work);
  route('POST', '/api/student/worksheets/:lesson/:version/drafts', STUDENT, saveDraft);
  route('POST', '/api/student/worksheets/:lesson/:version/clear', STUDENT, clearDrafts);
  route('POST', '/api/student/worksheets/:lesson/:version/tries', STUDENT, recordTry);
  route('GET', '/api/parent/children/:id/child-lessons/:lesson/:version/work', PARENT, childWork);
}
