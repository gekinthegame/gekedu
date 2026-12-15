// Lesson format part L4a (docs/LESSON_FORMAT_L4.md section 3): the author's print pages, sent as
// text for the application to show and print. Registered into the router by app.js.
//
//   * a parent gets the student sheets and the parent guide of a released version;
//   * a child gets the student sheets only, and only of a lesson they may open now. The guide's
//     path is never looked up for a child, and a stylesheet only the guide links is not sent;
//   * the operator gets every page of any version, drafts included.
//
// Nothing is rewritten here: the pages are the stored bytes of the identity named in the reply.
// Reading a page writes nothing.
import { HttpError } from './http.js';
import { scoped, shared } from './scope.js';
import { fromBase64 } from './lessons.js';
import { openRow, versionOf } from './child-lessons.js';

/** The names a page's stylesheet links may have: plain file names in the print folder, as the lesson checker requires. */
const SHEET_LINK = /<link\b[^>]*?\bhref\s*=\s*["']?([a-z0-9][a-z0-9._-]{0,60}\.css)["'\s>]/gi;
const textOf = (file) => new TextDecoder().decode(fromBase64(file.content));

/**
 * The print pages of the lesson in `row` (lesson_id, version, sha256, title).
 * @param {{ first: Function }} q the asker's doorway to the database
 * @param {boolean} guide whether the parent guide is among the pages
 */
async function printOf(q, row, guide) {
  const read = async (path) => {
    const file = await q.first('SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = ?', row.lesson_id, row.version, path);
    if (!file) throw new HttpError(409, 'content_unavailable');
    return textOf(file);
  };
  const { print } = JSON.parse(await read('lesson.json'));
  const wanted = print.student.map((path) => ({ kind: 'student', path }));
  if (guide) wanted.push({ kind: 'guide', path: print.guide });
  const pages = [];
  const styles = {};
  for (const { kind, path } of wanted) {
    const html = await read(path);
    pages.push({ kind, path, html });
    for (const [, name] of html.matchAll(SHEET_LINK)) if (!(name in styles)) styles[name] = await read(`print/${name}`);
  }
  return { lessonId: row.lesson_id, version: row.version, sha256: row.sha256, title: row.title, pages, styles };
}

export function registerLessonPrint({ route, PARENT, STUDENT, OPERATOR }) {
  const PATH = '/:lesson/:version/print';
  const found = (row) => { if (!row) throw new HttpError(404, 'not_found'); return row; };

  // A draft, a withdrawn version and a version that does not exist get the same reply, as when a parent reads a lesson.
  route('GET', `/api/parent/lesson-library${PATH}`, PARENT, async (c) => {
    const db = shared(c.db);
    return printOf(db, found(await db.first("SELECT lesson_id, version, sha256, title FROM library_lesson WHERE lesson_id = ? AND version = ? AND state = 'released'", c.params.lesson, versionOf(c))), true);
  });

  // The same rule as opening the worksheet: given to this child, not stopped, still released.
  route('GET', `/api/student/worksheets${PATH}`, STUDENT, async (c) => {
    const { familyId, childId } = c.session;
    c.q = scoped(c.db, { familyId, childId });
    const row = await openRow(c);
    const { title } = await c.q.first('SELECT l.title FROM library_lesson l WHERE l.lesson_id = ? AND l.version = ?', row.lesson_id, row.version);
    return printOf(c.q, { ...row, title }, false);
  });

  route('GET', `/api/operator/lessons${PATH}`, OPERATOR, async (c) => {
    const db = shared(c.db);
    return printOf(db, found(await db.first('SELECT lesson_id, version, sha256, title FROM library_lesson WHERE lesson_id = ? AND version = ?', c.params.lesson, versionOf(c))), true);
  });
}
