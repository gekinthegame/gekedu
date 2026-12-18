// Lesson format part L5a (docs/LESSON_FORMAT_L5.md section 3.3): the game version a parent chose for
// one child and one lesson version, or no game. Registered into the router by app.js.
//
// The operator only offers versions; a child's game changes when their own parent chooses, naming
// the exact version they saw. A choice touches neither the lesson a child was given nor any work.
// Every statement goes through the request's scoped doorway and names its family.
import { requireAccess } from './billing-state.js';
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { scoped } from './scope.js';
import { namedGame } from './game-bindings.js';

const MAX_LESSON_VERSION = 999999;
/** What the database says when the version named is not, or no longer, offered and released. */
export const gameRefused = (err) => /not offered for this lesson/i.test(String(err?.message));

/**
 * The game in a request that gives or changes: `null` is "no game", said in so many words.
 * @returns {{ gameId: string, version: number, manifestSha256: string } | null}
 */
export function askedGame(value) {
  if (value === null) return null;
  const game = namedGame(value);
  if (!game) throw new HttpError(400, 'invalid_request', { field: 'game' });
  return game;
}

/**
 * The statements that set a child's game, and record it, if `only` still holds (a condition on
 * child_library_lesson cl, with its values). The same choice again writes nothing. If the game is
 * not offered at that moment the database refuses these and everything written with them.
 */
export function chooseWrites(c, { childId, lessonId, version, game }, { changeId, only, values }) {
  const said = game ? `${game.gameId} v${game.version} ${game.manifestSha256.slice(0, 12)}` : 'no game';
  return [
    c.q.stmt(
      `INSERT INTO child_lesson_game (family_id, child_id, lesson_id, lesson_version, game_id, game_version, manifest_sha256, changed_at, change_id)
         SELECT @family, cl.child_id, cl.lesson_id, cl.version, ?, ?, ?, ?, ? FROM child_library_lesson cl
           WHERE cl.family_id = @family AND cl.child_id = ? AND cl.lesson_id = ? AND cl.version = ? AND ${only}
         ON CONFLICT (child_id, lesson_id, lesson_version) DO UPDATE SET game_id = excluded.game_id, game_version = excluded.game_version,
             manifest_sha256 = excluded.manifest_sha256, changed_at = excluded.changed_at, change_id = excluded.change_id
           WHERE child_lesson_game.game_id IS NOT excluded.game_id OR child_lesson_game.game_version IS NOT excluded.game_version`,
      game?.gameId ?? null, game?.version ?? null, game?.manifestSha256 ?? null, c.now, changeId, childId, lessonId, version, ...values),
    c.q.stmt(
      `INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail)
         SELECT @family, ?, ?, 'child_game_chosen', ?, ?, ? WHERE EXISTS (SELECT 1 FROM child_lesson_game WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND lesson_version = ? AND change_id = ?)`,
      childId, c.now, c.session.role, c.device?.id ?? null, `${lessonId} v${version} for ${childId}: ${said}`, childId, lessonId, version, changeId),
  ];
}

/**
 * Each child's chosen game, by child, lesson and version. `available` is false once it was
 * withdrawn: no other version takes its place until the parent chooses one.
 */
export async function chosenGames(c) {
  const rows = await c.q.all(
    `SELECT cg.child_id, cg.lesson_id, cg.lesson_version, cg.game_id, cg.game_version, cg.manifest_sha256, g.title, g.state
       FROM child_lesson_game cg JOIN library_game g ON g.game_id = cg.game_id AND g.version = cg.game_version WHERE cg.family_id = @family`);
  const chosen = new Map(rows.map((r) => [JSON.stringify([r.child_id, r.lesson_id, r.lesson_version]),
    { gameId: r.game_id, version: r.game_version, manifestSha256: r.manifest_sha256, title: r.title, available: r.state === 'released' }]));
  return (childId, lessonId, version) => chosen.get(JSON.stringify([childId, lessonId, version])) ?? null;
}

// Choose another game version for a child who has the lesson, or none. Body: { game }.
async function choose(c) {
  const { id: childId, lesson: lessonId } = c.params;
  const version = Number(c.params.version);
  const game = askedGame(c.body.game);
  const known = Number.isInteger(version) && version >= 1 && version <= MAX_LESSON_VERSION
    && await c.q.first('SELECT l.has_game FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version WHERE cl.family_id = @family AND cl.child_id = ? AND cl.lesson_id = ? AND cl.version = ?', childId, lessonId, version);
  if (!known) throw new HttpError(404, 'not_found');
  if (known.has_game !== 1) throw new HttpError(409, 'game_not_offered');
  // A game is something new for the child, so it needs access as giving a lesson does; "no game" never does.
  if (game) await requireAccess(c);
  const changeId = randomToken(12);
  try {
    await c.q.batch(chooseWrites(c, { childId, lessonId, version, game }, { changeId, only: '1 = 1', values: [] }));
  } catch (err) {
    if (gameRefused(err)) throw new HttpError(409, 'game_not_offered');
    throw err;
  }
  const now = await c.q.first('SELECT change_id FROM child_lesson_game WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND lesson_version = ?', childId, lessonId, version);
  return { ok: true, game: (await chosenGames(c))(childId, lessonId, version), changed: now.change_id === changeId };
}

export function registerChildGames({ route, PARENT }) {
  route('POST', '/api/parent/children/:id/child-lessons/:lesson/:version/game', PARENT, (c) => {
    c.q = scoped(c.db, { familyId: c.session.familyId });
    return choose(c);
  });
}
