// Lesson format part L5a (docs/LESSON_FORMAT_L5.md section 3.3): which game version goes with
// which lesson version. A binding is one lesson version by its hash and one game version by its
// manifest's hash. It is written when a lesson is released with the game it names, and when the
// operator offers a later version of that game. It is never changed, and it changes nothing for
// any child: each parent chooses (child-games.js).
//
// This file is the only one that writes library_lesson_game (tools/check-scope.mjs). It registers
// no route.
const SHA256 = /^[0-9a-f]{64}$/;

/** The game a request names, or null if it is not shaped like one. */
export function namedGame(value) {
  if (value === null || typeof value !== 'object') return null;
  const { gameId, version, manifestSha256 } = value;
  const shaped = typeof gameId === 'string' && gameId.length >= 1 && gameId.length <= 40 && Number.isInteger(version) && version >= 1
    && typeof manifestSha256 === 'string' && SHA256.test(manifestSha256);
  return shaped ? { gameId, version, manifestSha256 } : null;
}

const parts = (game) => [game.gameId, game.version, game.manifestSha256];
export const gameRow = (db, gameId, version) => db.first('SELECT * FROM library_game WHERE game_id = ? AND version = ?', gameId, version);

/** The finished preview of exactly this game with exactly this lesson, the latest if there are more. */
export const previewOf = (db, game, lesson) => db.first(
  `SELECT id, made_by FROM library_game_preview WHERE game_id = ? AND game_version = ? AND manifest_sha256 = ?
     AND lesson_id = ? AND lesson_version = ? AND lesson_sha256 = ? ORDER BY completed_at DESC, id LIMIT 1`,
  ...parts(game), lesson.lesson_id, lesson.version, lesson.sha256);

/** What of the two lists a lesson names is not on the game's own: [] if it can stage the lesson. */
function lacks(row, pin) {
  const types = JSON.parse(row.item_types);
  const roles = JSON.parse(row.roles);
  return [...pin.itemTypes.filter((t) => !types.includes(t)), ...pin.roles.filter((r) => !roles.includes(r))];
}

/**
 * Why this game cannot go with this lesson as things stand, as codes the screens put into words.
 * @param {object} lesson a library_lesson row
 * @param {{ gameId: string, version: number, manifestSha256: string }} game
 * @param {{ itemTypes: string[], roles: string[] }} pin the lists the lesson itself holds
 * @returns {Promise<{ blockers: string[], preview: { id: string, made_by: string } | null }>} `made_by` is the sign-in that
 *   played it, which need not be the one that releases or offers
 */
export async function pairing(db, lesson, game, pin) {
  const row = await gameRow(db, game.gameId, game.version);
  if (!row) return { blockers: ['game_not_here'], preview: null };
  const blockers = [];
  if (row.manifest_sha256 !== game.manifestSha256) blockers.push('game_differs');
  if (row.state !== 'released') blockers.push(row.state === 'draft' ? 'game_not_released' : 'game_withdrawn');
  if (lacks(row, pin).length > 0) blockers.push('game_lacks_parts');
  const preview = await previewOf(db, game, lesson);
  if (!preview) blockers.push('game_not_played_with_lesson');
  return { blockers, preview };
}

/**
 * The statement that binds a game to a lesson, if the lesson still is what `only` says (a condition
 * on library_lesson, with its values). The database refuses it, and everything written with it,
 * unless the game is released by this hash and the pair was played together.
 */
export const bindingWrite = (db, lesson, game, { pinned, previewId, now, only, values }) => db.stmt(
  `INSERT INTO library_lesson_game (lesson_id, lesson_version, lesson_sha256, game_id, game_version, manifest_sha256, pinned, preview_id, offered_at)
     SELECT lesson_id, version, sha256, ?, ?, ?, ?, ?, ? FROM library_lesson WHERE lesson_id = ? AND version = ? AND sha256 = ? AND ${only}`,
  ...parts(game), pinned ? 1 : 0, previewId, now, lesson.lesson_id, lesson.version, lesson.sha256, ...values);

/** Every game version that goes with a lesson version, or with any, the newest first. */
export async function bindings(db, { lesson = null, releasedOnly = false } = {}) {
  const rows = await db.all(
    `SELECT b.*, g.title, g.state FROM library_lesson_game b JOIN library_game g ON g.game_id = b.game_id AND g.version = b.game_version
       WHERE (? IS NULL OR (b.lesson_id = ? AND b.lesson_version = ?)) AND (? = 0 OR g.state = 'released')
       ORDER BY b.lesson_id, b.lesson_version, b.game_version DESC`,
    lesson?.lesson_id ?? null, lesson?.lesson_id ?? null, lesson?.version ?? null, releasedOnly ? 1 : 0);
  return rows.map((r) => ({
    lessonId: r.lesson_id, lessonVersion: r.lesson_version, gameId: r.game_id, version: r.game_version, manifestSha256: r.manifest_sha256,
    title: r.title, state: r.state, pinned: r.pinned === 1, offeredAt: r.offered_at,
  }));
}
