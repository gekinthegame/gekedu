// The parent's learning record of one child (docs/LEARNING_RECORD.md). Registered into the router by app.js.
// It is about work already done, so no subscription is asked for. A child and the operator have no way in.
import { HttpError } from './http.js';
import { scoped } from './scope.js';
import { CHILD_ID } from './child-lessons.js';
import { dayOf, firstSpan, spanOf } from './record-days.js';
import { createEntry, changeEntry, removeEntry } from './record-entries.js';
import { readLog, without } from './record-log.js';
import { packet } from './record-packet.js';

/** The log of the days asked for; with none named, of the days offered first. */
async function record(c) {
  const today = dayOf(c.config.schoolTz, c.now);
  const [from, to] = ['from', 'to'].map((name) => c.url.searchParams.get(name));
  const span = from === null && to === null ? firstSpan(today) : spanOf(from, to);
  const { lines } = await readLog(c, span);
  return { today, zone: c.config.schoolTz, ...span, lines: lines.map((line) => without(line, ['at', 'sha256'])) };
}

export function registerRecord({ route, PARENT }) {
  const PATH = '/api/parent/children/:id/record';
  const add = (method, path, handler) => route(method, `${PATH}${path}`, PARENT, async (c) => {
    const { familyId } = c.session;
    const childId = c.params.id;
    // Another family's child and a child that does not exist get the same reply.
    if (!CHILD_ID.test(childId) || !(await scoped(c.db, { familyId }).first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
    c.q = scoped(c.db, { familyId, childId });
    return handler(c);
  });
  add('GET', '', record);
  add('POST', '/packet', packet);
  add('POST', '/entries', createEntry);
  add('PUT', '/entries/:entry', changeEntry);
  add('DELETE', '/entries/:entry', removeEntry);
}
