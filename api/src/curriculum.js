// Lesson format part L4b (docs/LESSON_FORMAT_L4.md section 5): the parent's curriculum view.
// Registered into the router by app.js.
//
// One reply: the lessons this family may use, in the curriculum's own order, and for each child
// of the family whether they have each lesson and how far they have worked on it. Everything is
// read through the family's doorway, and nothing is written. Nothing of a lesson's text or key is
// in the reply: the parent reads those on the lesson's own screen.
import { scoped } from './scope.js';
import { fromBase64 } from './lessons.js';

/** The library version aliased l is one this server lets a family use now. */
const usable = (c) => `l.state = 'released'${c.config.allowTestPacks ? '' : ' AND l.test_lesson = 0'}`;

const places = new Map(); // identity -> a lesson's place in the curriculum; the files of an identity never change
/** Where the lesson in `row` stands and how many worksheet questions it has, from its stored lesson.json; null if that file is not there or cannot be read as a lesson. */
async function placeOf(c, row) {
  if (!places.has(row.sha256)) {
    const file = await c.q.first("SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = 'lesson.json'", row.lesson_id, row.version);
    if (!file) return null;
    const place = placeIn(file.content);
    if (!place) return null;
    if (places.size > 500) places.clear();
    places.set(row.sha256, place);
  }
  return places.get(row.sha256);
}

const whole = (n) => Number.isInteger(n) && n >= 0;
/**
 * A lesson's place and size from the stored text of its lesson.json, or null when that text is not
 * a lesson this view can place. The checker accepted these files once; this is for a store that
 * was damaged since, so that one unreadable lesson does not take the whole view away.
 */
function placeIn(content) {
  let lesson;
  try { lesson = JSON.parse(new TextDecoder().decode(fromBase64(content))); } catch { return null; }
  const sections = lesson && typeof lesson === 'object' && lesson.worksheet && typeof lesson.worksheet === 'object' ? Object.values(lesson.worksheet) : null;
  const shaped = sections && sections.every(Array.isArray) && whole(lesson.grade) && typeof lesson.subject === 'string' && whole(lesson.map) && whole(lesson.position)
    && Array.isArray(lesson.prerequisites) && lesson.prerequisites.every((code) => typeof code === 'string');
  if (!shaped) return null;
  return {
    grade: lesson.grade, subject: lesson.subject, map: lesson.map, position: lesson.position,
    questions: sections.reduce((sum, section) => sum + section.length, 0),
    prerequisites: [...lesson.prerequisites],
  };
}

const ORDER = ['grade', 'subject', 'map', 'position', 'lessonId'];
/**
 * The curriculum's order: grade, subject, map, position, then the lesson's name. Each version stands
 * at the place its own file gives it; of versions that share a place, the newest is first.
 */
export function inOrder(a, b) {
  for (const name of ORDER) if (a[name] !== b[name]) return a[name] < b[name] ? -1 : 1;
  return b.version - a.version;
}

async function curriculum(c) {
  const children = await c.q.all('SELECT id, display_name FROM child WHERE family_id = @family ORDER BY created_at, rowid');
  // A version the family may use now, or a withdrawn one that a child of this family was given.
  const rows = await c.q.all(
    `SELECT l.lesson_id, l.version, l.sha256, l.title, l.standard, l.state FROM library_lesson l
       WHERE ${usable(c)} OR (l.state = 'withdrawn' AND EXISTS (SELECT 1 FROM child_library_lesson cl WHERE cl.family_id = @family AND cl.lesson_id = l.lesson_id AND cl.version = l.version))`);
  const given = await c.q.all(
    `SELECT cl.child_id, cl.lesson_id, cl.version, cl.state, cl.approved_at, cl.changed_at,
            (SELECT COUNT(DISTINCT t.question_id) FROM worksheet_try t WHERE t.family_id = @family AND t.child_id = cl.child_id AND t.lesson_id = cl.lesson_id AND t.version = cl.version) AS tried,
            (SELECT MAX(t.received_at) FROM worksheet_try t WHERE t.family_id = @family AND t.child_id = cl.child_id AND t.lesson_id = cl.lesson_id AND t.version = cl.version) AS last_try,
            (SELECT MAX(d.saved_at) FROM worksheet_draft d WHERE d.family_id = @family AND d.child_id = cl.child_id AND d.lesson_id = cl.lesson_id AND d.version = cl.version) AS last_draft
       FROM child_library_lesson cl WHERE cl.family_id = @family ORDER BY cl.child_id`);
  // Each version's rows are found by its name, so the work grows with the rows and not with rows times lessons.
  const givenTo = new Map();
  for (const g of given) {
    const key = `${g.version} ${g.lesson_id}`;
    if (!givenTo.has(key)) givenTo.set(key, []);
    givenTo.get(key).push(g);
  }
  const lessons = [];
  let unavailable = 0;
  for (const row of rows) {
    const place = await placeOf(c, row);
    if (!place) { unavailable += 1; continue; }
    lessons.push({
      lessonId: row.lesson_id, version: row.version, sha256: row.sha256, title: row.title, standard: row.standard, ...place,
      withdrawn: row.state === 'withdrawn',
      children: (givenTo.get(`${row.version} ${row.lesson_id}`) ?? []).map((g) => ({
        childId: g.child_id, state: g.state, givenAt: g.approved_at, changedAt: g.changed_at, tried: g.tried,
        lastWorkedAt: g.last_try === null && g.last_draft === null ? null : Math.max(g.last_try ?? 0, g.last_draft ?? 0),
      })),
    });
  }
  return { children: children.map((k) => ({ id: k.id, displayName: k.display_name })), lessons: lessons.sort(inOrder), unavailable };
}

export function registerCurriculum({ route, PARENT }) {
  // A parent's doorway is their family.
  route('GET', '/api/parent/curriculum', PARENT, (c) => {
    c.q = scoped(c.db, { familyId: c.session.familyId });
    return curriculum(c);
  });
}
