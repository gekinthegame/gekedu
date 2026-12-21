// Lesson format part L3a (docs/LESSON_FORMAT_L3.md): a parent gives a released lesson version in
// the new format to a child, stops it and brings it back; the child opens its worksheet to read.
// Registered into the router by app.js.
//
// A child's lesson belongs to a family, so every statement here goes through the request's scoped
// doorway and names its family or its child. The lesson library is only read: releasing and
// withdrawing stay with lessons.js. A child is never sent anything of key.json (worksheet-view.js).
import { requireAccess } from './billing-state.js';
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { scoped } from './scope.js';
import { fromBase64 } from './lessons.js';
import { worksheetForChild } from './worksheet-view.js';
import { askedGame, chooseWrites, chosenGames, gameRefused } from './child-games.js';
import { practiceStagesOf } from './child-game-sittings.js';

const SHA256 = /^[0-9a-f]{64}$/;
export const CHILD_ID = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_CHILDREN = 20;
/** The library version aliased l is one this server lets a family use now. */
const usable = (c) => `l.state = 'released'${c.config.allowTestPacks ? '' : ' AND l.test_lesson = 0'}`;

export const versionOf = (c) => {
  const n = Number(c.params.version);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
  return n;
};

/** The record entry for a change, written only if this request's change id is on the row. */
const recordIfChanged = (c, event, row, changeId) => c.q.stmt(
  `INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail)
     SELECT @family, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM child_library_lesson WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ? AND change_id = ?)`,
  row.childId, c.now, event, c.session.role, c.device?.id ?? null, `${row.lessonId} v${row.version} ${row.sha256.slice(0, 12)} for ${row.childId}`, row.childId, row.lessonId, row.version, changeId,
);

// Each child's lessons in the new format. A withdrawn version is shown as such, so the parent sees why a child lost it.
async function childLessons(c) {
  const rows = await c.q.all(
    `SELECT cl.child_id, cl.lesson_id, cl.version, cl.sha256, cl.state, cl.approved_at, cl.changed_at, l.title, l.state AS library_state
       FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version
       WHERE cl.family_id = @family ORDER BY cl.lesson_id, cl.version DESC, cl.child_id`);
  const gameFor = await chosenGames(c);
  return { lessons: rows.map((r) => ({ childId: r.child_id, lessonId: r.lesson_id, version: r.version, sha256: r.sha256, title: r.title, state: r.state, withdrawn: r.library_state === 'withdrawn', givenAt: r.approved_at, changedAt: r.changed_at, game: gameFor(r.child_id, r.lesson_id, r.version) })) };
}

/** What a give request asks for, checked for shape only. */
function giveRequest(body) {
  const { lessonId, version, sha256, childIds } = body;
  const shaped = typeof lessonId === 'string' && lessonId.length >= 1 && lessonId.length <= 80 && Number.isInteger(version) && version >= 1
    && typeof sha256 === 'string' && SHA256.test(sha256)
    && Array.isArray(childIds) && childIds.length >= 1 && childIds.length <= MAX_CHILDREN && childIds.every((id) => typeof id === 'string' && CHILD_ID.test(id)) && new Set(childIds).size === childIds.length;
  if (!shaped) throw new HttpError(400, 'invalid_request');
  return { lessonId, version, sha256, childIds };
}

// Give one released lesson version to children of this family. Body: { lessonId, version, sha256, childIds },
// and for a lesson with a game also `game`: the exact version the parent chose, or null for none.
// Everything is one write. Each row is made only for a child of this family and only while the
// library holds that version released with the identity named; the database refuses it otherwise.
// A child who already has it is left as they are, and a child it was stopped for gets it back.
async function give(c) {
  const { lessonId, version, sha256, childIds } = giveRequest(c.body);
  // Another family's child and a child that does not exist get the same reply.
  for (const childId of childIds) if (!(await c.q.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const library = await c.q.first(`SELECT l.sha256, l.has_game FROM library_lesson l WHERE l.lesson_id = ? AND l.version = ? AND ${usable(c)}`, lessonId, version);
  if (!library) throw new HttpError(409, 'not_available');
  if (library.sha256 !== sha256) throw new HttpError(409, 'changed_since_preview');
  // Which game comes with it is the parent's to say, so it is asked for and never filled in.
  const game = library.has_game === 1 ? askedGame(c.body.game) : null;
  if (library.has_game !== 1 && (c.body.game ?? null) !== null) throw new HttpError(409, 'game_not_offered');
  const writes = [];
  const changes = childIds.map((childId) => ({ childId, changeId: randomToken(12) }));
  for (const { childId, changeId } of changes) {
    writes.push(
      c.q.stmt(
        `INSERT INTO child_library_lesson (family_id, child_id, lesson_id, version, sha256, state, approved_at, changed_at, change_id)
           SELECT @family, k.id, l.lesson_id, l.version, l.sha256, 'approved', ?, ?, ?
             FROM child k JOIN library_lesson l ON l.lesson_id = ? AND l.version = ? AND l.sha256 = ? AND ${usable(c)}
             WHERE k.id = ? AND k.family_id = @family
           ON CONFLICT (child_id, lesson_id, version) DO UPDATE SET state = 'approved', changed_at = excluded.changed_at, change_id = excluded.change_id
             WHERE child_library_lesson.state = 'stopped'`,
        c.now, c.now, changeId, lessonId, version, sha256, childId),
      recordIfChanged(c, 'child_lesson_given', { lessonId, version, sha256, childId }, changeId),
      // Only for a child who is given it, or given it back, by this very request.
      ...(library.has_game === 1 ? chooseWrites(c, { childId, lessonId, version, game }, { changeId, only: 'cl.change_id = ?', values: [changeId] }) : []),
    );
  }
  try {
    await c.q.batch(writes);
  } catch (err) {
    if (gameRefused(err)) throw new HttpError(409, 'game_not_offered');
    if (!/constraint|released|brought back/i.test(String(err?.message))) throw err;
    // The version was withdrawn between the look and the write. Nothing was written.
    throw new HttpError(409, 'not_available');
  }
  const held = await c.q.all("SELECT child_id, change_id FROM child_library_lesson WHERE family_id = @family AND lesson_id = ? AND version = ? AND state = 'approved'", lessonId, version);
  const now = new Map(held.map((r) => [r.child_id, r.change_id]));
  if (!childIds.every((id) => now.has(id))) throw new HttpError(409, 'not_available');
  return { ok: true, given: changes.filter(({ childId, changeId }) => now.get(childId) === changeId).length };
}

/** The child named in the path, if this family's, and their row for the version named. */
async function childRow(c) {
  const childId = c.params.id;
  const version = versionOf(c);
  if (!CHILD_ID.test(childId) || !(await c.q.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const read = () => c.q.first('SELECT state, sha256, change_id FROM child_library_lesson WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ?', childId, c.params.lesson, version);
  const row = await read();
  if (!row) throw new HttpError(404, 'not_found');
  return { childId, lessonId: c.params.lesson, version, sha256: row.sha256, read };
}

// Stop a lesson for one child. Stopping twice changes nothing and records nothing.
async function stop(c) {
  const row = await childRow(c);
  const changeId = randomToken(12);
  await c.q.batch([
    c.q.stmt("UPDATE child_library_lesson SET state = 'stopped', changed_at = ?, change_id = ? WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ? AND state = 'approved'",
      c.now, changeId, row.childId, row.lessonId, row.version),
    recordIfChanged(c, 'child_lesson_stopped', row, changeId),
  ]);
  const now = await row.read();
  return { ok: true, state: now.state, changed: now.change_id === changeId };
}

// Bring a stopped lesson back for one child. A version that is no longer released (or a test
// lesson where they are not allowed) is refused whatever the child's state; nothing is written.
async function bringBack(c) {
  const row = await childRow(c);
  const changeId = randomToken(12);
  await c.q.batch([
    c.q.stmt(
      `UPDATE child_library_lesson SET state = 'approved', changed_at = ?, change_id = ?
         WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ? AND state = 'stopped'
           AND EXISTS (SELECT 1 FROM library_lesson l WHERE l.lesson_id = child_library_lesson.lesson_id AND l.version = child_library_lesson.version AND l.sha256 = child_library_lesson.sha256 AND ${usable(c)})`,
      c.now, changeId, row.childId, row.lessonId, row.version),
    recordIfChanged(c, 'child_lesson_brought_back', row, changeId),
  ]);
  const now = await row.read();
  const changed = now.change_id === changeId;
  if (!changed) {
    const still = await c.q.first(`SELECT 1 AS x FROM library_lesson l WHERE l.lesson_id = ? AND l.version = ? AND l.sha256 = ? AND ${usable(c)}`, row.lessonId, row.version, row.sha256);
    if (!still || now.state !== 'approved') throw new HttpError(409, 'not_available');
  }
  return { ok: true, state: now.state, changed };
}

/** The three rules for what this child may open now: given and not stopped, still released, the identity given. */
const OPENABLE = (c) => `FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.child_id = @child AND cl.state = 'approved' AND ${usable(c)}`;

async function rawLessonJson(c, lessonId, version) {
  const file = await c.q.first("SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = 'lesson.json'", lessonId, version);
  if (!file) return null;
  try { return JSON.parse(new TextDecoder().decode(fromBase64(file.content))); } catch { return null; }
}

async function worksheets(c) {
  const rows = await c.q.all(`SELECT cl.lesson_id, cl.version, l.title ${OPENABLE(c)} ORDER BY cl.lesson_id, cl.version DESC`);
  const chosenRows = await c.q.all(
    `SELECT cg.lesson_id, cg.lesson_version, cg.game_id, cg.game_version, g.title, g.state
       FROM child_lesson_game cg
       JOIN library_game g ON g.game_id = cg.game_id AND g.version = cg.game_version
      WHERE cg.family_id = @family AND cg.child_id = @child AND cg.game_id IS NOT NULL`,
  );
  const chosenByLesson = new Map(chosenRows.map((g) => [`${g.lesson_id}\n${g.lesson_version}`, g]));
  const openSittingRows = await c.q.all(
    `SELECT s.id, s.lesson_id, s.lesson_version, s.stage_name, s.game_id, s.game_version,
            s.current_index, s.item_count, l.title AS lesson_title, g.state AS game_state
       FROM child_game_sitting s
       JOIN library_lesson l ON l.lesson_id = s.lesson_id AND l.version = s.lesson_version
       JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version
      WHERE s.family_id = @family AND s.child_id = @child AND s.finished = 0 AND s.ended_at IS NULL
      ORDER BY s.created_at, s.id`,
  );
  const openableKeys = new Set(rows.map((r) => `${r.lesson_id}\n${r.version}`));
  const list = [];
  for (const r of rows) {
    const key = `${r.lesson_id}\n${r.version}`;
    const chosen = chosenByLesson.get(key) ?? null;
    let currentGame = null;
    if (chosen) {
      const available = chosen.state === 'released';
      const stages = available ? practiceStagesOf(await rawLessonJson(c, r.lesson_id, r.version), c.env.lessonDealing) : [];
      currentGame = { gameId: chosen.game_id, version: chosen.game_version, title: chosen.title, available, stages };
    }
    const openSittings = openSittingRows
      .filter((s) => s.lesson_id === r.lesson_id && s.lesson_version === r.version)
      .map((s) => ({
        id: s.id,
        stageName: s.stage_name,
        gameId: s.game_id,
        gameVersion: s.game_version,
        available: s.game_state === 'released' || s.game_state === 'withdrawn',
        withdrawn: s.game_state === 'withdrawn',
        done: s.current_index,
        total: s.item_count,
      }));
    list.push({ lessonId: r.lesson_id, version: r.version, title: r.title, currentGame, openSittings });
  }
  const resumableGames = openSittingRows
    .filter((s) => !openableKeys.has(`${s.lesson_id}\n${s.lesson_version}`))
    .map((s) => ({
      id: s.id,
      lessonId: s.lesson_id,
      lessonVersion: s.lesson_version,
      lessonTitle: s.lesson_title,
      stageName: s.stage_name,
      gameId: s.game_id,
      gameVersion: s.game_version,
      available: s.game_state === 'released' || s.game_state === 'withdrawn',
      withdrawn: s.game_state === 'withdrawn',
      done: s.current_index,
      total: s.item_count,
    }));
  return { worksheets: list, resumableGames };
}

/**
 * The lesson named in the path, if this child may open it now. A stopped or withdrawn lesson,
 * another child's, a draft and a missing one all answer the same.
 * @returns {Promise<{ lesson_id: string, version: number, sha256: string }>}
 */
export async function openRow(c) {
  const row = await c.q.first(`SELECT cl.lesson_id, cl.version, cl.sha256 ${OPENABLE(c)} AND cl.lesson_id = ? AND cl.version = ?`, c.params.lesson, versionOf(c));
  if (!row) throw new HttpError(404, 'not_found');
  return row;
}

const parsed = new Map(); // identity -> what a child is sent; the files of an identity never change
/** What a child is sent of the lesson in `row` (lesson_id, version, sha256). Only lesson.json is read: the key's file is never asked for here. */
export async function sheetOf(c, row) {
  if (!parsed.has(row.sha256)) {
    const file = await c.q.first("SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = 'lesson.json'", row.lesson_id, row.version);
    if (!file) throw new HttpError(409, 'content_unavailable');
    if (parsed.size > 200) parsed.clear();
    parsed.set(row.sha256, worksheetForChild(JSON.parse(new TextDecoder().decode(fromBase64(file.content)))));
  }
  return parsed.get(row.sha256);
}

// One worksheet. Whether answers can be taken depends on the marking rules being loaded on this server.
async function worksheet(c) {
  const row = await openRow(c);
  return { lessonId: row.lesson_id, version: row.version, canAnswer: Boolean(c.env.lessonMarking), ...(await sheetOf(c, row)) };
}

export function registerChildLessons({ route: plainRoute, PARENT, STUDENT }) {
  // A student's doorway is that child of that family; a parent's is their family.
  const route = (method, path, roles, handler) => plainRoute(method, path, roles, (c) => {
    const { familyId, childId } = c.session;
    c.q = roles === STUDENT ? scoped(c.db, { familyId, childId }) : scoped(c.db, { familyId });
    return handler(c);
  });
  route('GET', '/api/parent/child-lessons', PARENT, childLessons);
  route('POST', '/api/parent/child-lessons/give', PARENT, async (c) => { await requireAccess(c); return give(c); });
  route('POST', '/api/parent/children/:id/child-lessons/:lesson/:version/stop', PARENT, stop);
  route('POST', '/api/parent/children/:id/child-lessons/:lesson/:version/bring-back', PARENT, bringBack);
  route('GET', '/api/student/worksheets', STUDENT, worksheets);
  route('GET', '/api/student/worksheets/:lesson/:version', STUDENT, worksheet);
}
