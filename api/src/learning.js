// The parent's lessons and the student's lesson. Registered into the router by app.js.
//
// Since family slice F2 (docs/FAMILY_TRACK_F2.md) a lesson reaches a child only when that child's
// parent approved that exact version for that child. A family's pack_version row is either an own
// copy (the text) or a pointer to the library (no text); what each child may work on is in
// child_lesson. THE THREE RULES for starting work, checked at the moment the start is written:
//   1. the child has a child_lesson row for the version in state 'approved';
//   2. the family's pack_version row is 'approved';
//   3. no library version with the same pack, version and hash is withdrawn.
//
// The server is the authority throughout: it pins the pack version when a session starts, chooses
// the questions, grades every answer against the approved text, and decides what counts.
//
// The routes are in learning-parent.js, learning-record.js and learning-student.js; what they share
// is in learning-base.js; "what comes next" is in learning-state.js; starting work is in
// learning-start.js.
import { HttpError } from './http.js';
import { scoped, crossFamily } from './scope.js';
import { CHILD_ID, schoolDay } from './learning-base.js';
import { registerParentLessons } from './learning-parent.js';
import { registerParentRecord } from './learning-record.js';
import { registerStudent } from './learning-student.js';

export { REVIEW_GAPS, CHECKS_PER_DAY, MAX_APPROVAL_PAIRS, IDLE_LIMIT_MS, activeMinutes, schoolDay, addDays } from './learning-base.js';

/**
 * Fill in the start day of unfinished sessions created before migration 0003. Completed sessions
 * are final and are not touched; for those, the completion day stands in when tries are counted.
 */
export async function backfillStartDays(rawDb, timeZone) {
  // A start-up job over every family's unfinished sessions; each row is updated under its own owner.
  const rows = await crossFamily(rawDb, 'housekeeping').all("SELECT family_id, child_id, id, started_at FROM learning_session WHERE started_day IS NULL AND status = 'in-progress'");
  for (const row of rows) {
    await scoped(rawDb, { familyId: row.family_id, childId: row.child_id }).run(
      "UPDATE learning_session SET started_day = ? WHERE child_id = @child AND id = ? AND started_day IS NULL AND status = 'in-progress'", schoolDay(timeZone, row.started_at), row.id,
    );
  }
  return rows.length;
}

/** Which child a parent's request is about: the one named, or the only one. Always their own. */
async function parentChild(c) {
  const family = scoped(c.db, { familyId: c.session.familyId });
  const wanted = c.url.searchParams.get('child');
  if (wanted !== null) {
    // Another family's child and a child that does not exist get the same reply.
    if (!CHILD_ID.test(wanted) || !(await family.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', wanted))) throw new HttpError(404, 'not_found');
    return wanted;
  }
  const children = await family.all('SELECT id FROM child WHERE family_id = @family ORDER BY created_at, rowid LIMIT 2');
  if (children.length === 1) return children[0].id;
  throw new HttpError(children.length === 0 ? 404 : 400, children.length === 0 ? 'no_children' : 'child_required');
}

export function registerLearning({ route: plainRoute, PARENT, STUDENT }) {
  // Every query below goes through the request's doorway (scope.js): c.q. For a student it is that
  // child of that family. For a parent it is their family, with the child they asked about.
  const route = (method, path, roles, handler) => plainRoute(method, path, roles, async (c) => {
    const { familyId, childId } = c.session;
    if (roles === STUDENT) c.q = scoped(c.db, { familyId, childId });
    else if (path.startsWith('/api/parent/learning')) c.q = scoped(c.db, { familyId, childId: await parentChild(c) });
    else c.q = scoped(c.db, { familyId });
    return handler(c);
  });
  registerParentLessons(route, PARENT);
  registerParentRecord(route, PARENT);
  registerStudent(route, STUDENT);
}
