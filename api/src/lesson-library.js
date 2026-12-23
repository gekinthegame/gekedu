// Lesson format part L2 (docs/LESSON_FORMAT.md section 11): what a parent may read of the new
// lessons. Registered into the router by app.js.
//
// A parent may read released lesson versions and each one's reading sheet, which holds every
// question with its answer rule. Drafts and withdrawn versions are not shown. Nothing can be
// approved for a child here: a child has nothing to open until the worksheet (part L3) exists.
// These routes are for a signed-in parent only; there is no student route to these tables.
import { HttpError } from './http.js';
import { shared } from './scope.js';
import { describeLesson, gamePartsOf } from './lessons.js';
import { bindings } from './game-bindings.js';

export function registerLessonLibrary({ route, PARENT }) {
  /** What a parent is shown of a released version: not its state (always released) nor when its files arrived. */
  const forParent = (row, games) => {
    const lesson = describeLesson(row);
    delete lesson.state;
    delete lesson.importedAt;
    // The game versions a parent may choose from for a child, the newest first. Public drawings, no answers.
    lesson.games = games.filter((g) => g.lessonId === row.lesson_id && g.lessonVersion === row.version).map(({ gameId, version, title, manifestSha256 }) => ({ gameId, version, title, manifestSha256 }));
    return lesson;
  };

  // Nothing of any family is in a library row, and nothing of the lesson's text is in the list.
  route('GET', '/api/parent/lesson-library', PARENT, async (c) => {
    const games = await bindings(shared(c.db), { releasedOnly: true });
    return { lessons: (await shared(c.db).all("SELECT * FROM library_lesson WHERE state = 'released' ORDER BY standard, lesson_id, version DESC")).map((row) => forParent(row, games)) };
  });

  route('GET', '/api/parent/lesson-library/:lesson/:version', PARENT, async (c) => {
    const version = Number(c.params.version);
    if (!Number.isInteger(version) || version < 1) throw new HttpError(404, 'not_found');
    // A draft, a withdrawn version and a version that does not exist get the same reply.
    const row = await shared(c.db).first("SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ? AND state = 'released'", c.params.lesson, version);
    if (!row) throw new HttpError(404, 'not_found');
    // The practice stages by name, so a parent can try each one with each offered game before choosing.
    const lesson = { ...forParent(row, await bindings(shared(c.db), { lesson: row, releasedOnly: true })), stages: (await gamePartsOf(c, row)).stages };
    return { lesson, sheet: row.sheet };
  });
}
