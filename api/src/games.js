// Lesson format part L5a (docs/LESSON_FORMAT_L5.md section 3): games in the library. Registered
// into the router by app.js.
//
// A game version is a folder of files with a manifest. The local server checks each folder with the
// bundle checker when it starts and hands them to importGameDrafts(), which stores the accepted
// ones as drafts, from the very bytes that were checked. The operator RELEASES one exact version,
// which needs a finished preview of it and the operator's word that they played it, may offer it
// for a lesson, and may later WITHDRAW it. Nothing here reaches a child or serves a file.
//
// This file is the only one that writes library_game, its files, previews and events, and it
// registers operator routes only (tools/check-scope.mjs enforces both).
import { HttpError } from './http.js';
import { randomToken, sha256Hex, utf8 } from './util.js';
import { shared } from './scope.js';
import { toBase64, fromBase64, pinOf } from './lessons.js';
import { namedGame, gameRow, pairing, bindingWrite, bindings } from './game-bindings.js';

const GAME_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const SHA256 = /^[0-9a-f]{64}$/;
export const MAX_GAME_FILES = 300;
export const MAX_GAME_FILE_BYTES = 12_000_000;
export const MAX_GAME_BYTES = 40_000_000;
const MAX_REASON = 200;
const MAX_PROBLEMS_SHOWN = 5;

/** True if these are the files the manifest lists, each with the bytes it lists. */
async function filesMatch(manifest, files) {
  const listed = new Map([...manifest.files.map((f) => [f.path, f.sha256]), ...manifest.engines.map((e) => [e.file, e.sha256])]);
  if (files.length !== listed.size || new Set(files.map((f) => f.path)).size !== files.length) return false;
  for (const file of files) if (listed.get(file.path) !== file.sha256 || (await sha256Hex(file.bytes)) !== file.sha256) return false;
  return true;
}

/** Why a checked folder cannot be stored, as a sentence, or null. */
async function refusal(checked) {
  const { problems, manifest, manifestSha256, manifestText, files, checker } = checked;
  if (problems.length > 0) {
    const more = problems.length - MAX_PROBLEMS_SHOWN;
    return `the bundle checker refuses it: ${problems.slice(0, MAX_PROBLEMS_SHOWN).join('; ')}${more > 0 ? `; and ${more} more` : ''}`;
  }
  if (manifest?.kind !== 'game') return 'it is not a game; only games are kept here';
  if (!GAME_ID.test(manifest.id) || !Number.isInteger(manifest.version) || manifest.version < 1) return 'it needs an id and a whole-number version';
  if (typeof checker !== 'string' || checker.length < 1 || checker.length > 60) return 'it came without its checker';
  // The manifest is stored too, so it counts as a file like the others (L5A-R1).
  const sizes = [utf8(String(manifestText)).length, ...files.map((f) => f.bytes.length)];
  if (sizes.length > MAX_GAME_FILES || sizes.reduce((sum, n) => sum + n, 0) > MAX_GAME_BYTES || sizes.some((n) => n > MAX_GAME_FILE_BYTES)) {
    return `it is too large: at most ${MAX_GAME_FILES} files with its manifest, ${MAX_GAME_FILE_BYTES / 1e6} MB for one file and ${MAX_GAME_BYTES / 1e6} MB together`;
  }
  const same = typeof manifestText === 'string' && (await sha256Hex(utf8(manifestText))) === manifestSha256 && (await filesMatch(manifest, files));
  return same ? null : 'its files are not the ones its manifest lists; start the server again';
}

const MINE = 'EXISTS (SELECT 1 FROM library_game WHERE game_id = ? AND version = ? AND change_id = ?)';
const eventWrite = (db, now, event, { id, version }, detail, changeId) => db.stmt(
  `INSERT INTO library_game_event (at, event, game_id, version, detail) SELECT ?, ?, ?, ?, ? WHERE ${MINE}`,
  now, event, id, version, detail, id, version, changeId);

/** The statements that put a set of files under a draft, each only if `changeId` is this draft's last change. */
function fileWrites(db, { id, version }, files, changeId) {
  const mine = [id, version, changeId];
  return [
    db.stmt(`DELETE FROM library_game_file WHERE game_id = ? AND version = ? AND ${MINE}`, id, version, ...mine),
    ...files.flatMap((f) => [
      db.stmt(`INSERT INTO library_game_content (sha256, bytes, content) SELECT ?, ?, ? WHERE ${MINE} ON CONFLICT (sha256) DO NOTHING`, f.sha256, f.bytes.length, toBase64(f.bytes), ...mine),
      db.stmt(`INSERT INTO library_game_file (game_id, version, path, kind, type, sha256) SELECT ?, ?, ?, ?, ?, ? WHERE ${MINE}`, id, version, f.path, f.kind, f.type, f.sha256, ...mine),
    ]),
    // Bytes that only the replaced draft used are not kept.
    db.stmt('DELETE FROM library_game_content WHERE NOT EXISTS (SELECT 1 FROM library_game_file f WHERE f.sha256 = library_game_content.sha256)'),
  ];
}

/** Store one accepted folder. Returns what is wrong, as a sentence, or null. */
async function store(db, checked, now) {
  const { manifest, manifestSha256, manifestText, files, checker, notes } = checked;
  const { id, version } = manifest;
  const existing = await gameRow(db, id, version);
  const unchanged = existing?.manifest_sha256 === manifestSha256;
  // What a released version was checked by is part of its record and stays.
  if (unchanged && (existing.checker === checker || existing.state !== 'draft')) return null;
  if (existing && existing.state !== 'draft') return `${id} version ${version} is already ${existing.state} and cannot change. Give the edited game a new version number.`;
  const changeId = randomToken(12);
  const values = [manifest.title, manifestSha256, manifestText, JSON.stringify(manifest.itemTypes), JSON.stringify(manifest.roles), checker, JSON.stringify(notes), now, changeId];
  const write = existing
    ? db.stmt(`UPDATE library_game SET title = ?, manifest_sha256 = ?, manifest = ?, item_types = ?, roles = ?, checker = ?, notes = ?, imported_at = ?, change_id = ?
                 WHERE game_id = ? AND version = ? AND state = 'draft'`, ...values, id, version)
    : db.stmt(`INSERT INTO library_game (title, manifest_sha256, manifest, item_types, roles, checker, notes, imported_at, change_id, game_id, version, state)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`, ...values, id, version);
  let event = 'imported';
  if (existing) event = unchanged ? 'rechecked' : 'draft_replaced';
  await db.batch([write, ...fileWrites(db, manifest, files, changeId), eventWrite(db, now, event, manifest, `${manifestSha256.slice(0, 12)} ${checker}`, changeId)]);
  return null;
}

/**
 * Bring checked game folders in as drafts (called by the local server at start; never by a request).
 * @returns {Promise<string[]>} problems, as sentences
 */
export async function importGameDrafts(rawDb, checkedFolders, now) {
  const db = shared(rawDb);
  const problems = [];
  const seen = new Set();
  for (const checked of checkedFolders) {
    let why = await refusal(checked);
    const named = why ? '' : `${checked.manifest.id} version ${checked.manifest.version}`;
    if (!why && seen.has(named)) why = `another folder is also ${named}; only the first was read`;
    seen.add(named);
    why ??= await store(db, checked, now);
    if (why) problems.push(`${checked.name}: ${why}`);
  }
  return problems;
}

const listFiles = (db, row) => db.all(
  `SELECT f.path, f.kind, f.type, f.sha256, c.bytes FROM library_game_file f JOIN library_game_content c ON c.sha256 = f.sha256
     WHERE f.game_id = ? AND f.version = ? ORDER BY f.path`, row.game_id, row.version);

/** Work out every stored byte's hash again, one file at a time, against the stored manifest, and that against the row. */
async function storedSound(db, row) {
  if ((await sha256Hex(utf8(row.manifest))) !== row.manifest_sha256) return false;
  const files = [];
  for (const file of await listFiles(db, row)) {
    const { content } = await db.first('SELECT content FROM library_game_content WHERE sha256 = ?', file.sha256);
    files.push({ ...file, bytes: fromBase64(content) });
  }
  return filesMatch(JSON.parse(row.manifest), files);
}

/** The latest finished preview of this game's present files with a lesson that has not changed since. */
const gamePreview = (db, row) => db.first(
  `SELECT p.id, p.made_by, p.lesson_id, p.lesson_version, p.lesson_sha256, p.completed_at FROM library_game_preview p
     JOIN library_lesson l ON l.lesson_id = p.lesson_id AND l.version = p.lesson_version AND l.sha256 = p.lesson_sha256
     WHERE p.game_id = ? AND p.game_version = ? AND p.manifest_sha256 = ? ORDER BY p.completed_at DESC, p.id LIMIT 1`,
  row.game_id, row.version, row.manifest_sha256);

const numberOf = (value) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
  return n;
};
/** The operator's own word that they played it: never taken for granted. */
const needsWord = (c) => { if (c.body.played !== true) throw new HttpError(400, 'say_you_played_it'); };
const REFUSED_BY_RULE = /constraint|joined only|finished preview/i;

export function previewReceiptStmt(rawDb, { id, madeBy, gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256, now }) {
  return shared(rawDb).stmt(
    `INSERT OR IGNORE INTO library_game_preview (id, made_by, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256, completed_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM library_game WHERE game_id = ? AND version = ? AND manifest_sha256 = ?)
         AND EXISTS (SELECT 1 FROM library_lesson WHERE lesson_id = ? AND version = ? AND sha256 = ?)`,
    id, madeBy, gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256, now,
    gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256,
  );
}

export async function recordCompletedPreview(rawDb, { madeBy, gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256, now }) {
  const db = shared(rawDb);
  const id = randomToken(16);
  const res = await db.run(
    `INSERT INTO library_game_preview (id, made_by, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256, completed_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM library_game WHERE game_id = ? AND version = ? AND manifest_sha256 = ?)
         AND EXISTS (SELECT 1 FROM library_lesson WHERE lesson_id = ? AND version = ? AND sha256 = ?)`,
    id, madeBy, gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256, now,
    gameId, gameVersion, manifestSha256, lessonId, lessonVersion, lessonSha256,
  );
  return res.changes === 1 ? id : null;
}

export function registerGames({ route, OPERATOR }) {
  const rowOf = async (c) => {
    const row = await gameRow(shared(c.db), c.params.game, numberOf(c.params.version));
    if (!row) throw new HttpError(404, 'not_found');
    return row;
  };
  const describe = async (c, row) => {
    const preview = await gamePreview(shared(c.db), row);
    const blockers = [];
    if (row.state === 'draft' && row.checker !== c.env.gameChecker) blockers.push('recheck_needed');
    if (row.state === 'draft' && !preview) blockers.push('game_not_played');
    return {
      preview, blockers,
      shown: {
        gameId: row.game_id, version: row.version, title: row.title, state: row.state, manifestSha256: row.manifest_sha256,
        itemTypes: JSON.parse(row.item_types), roles: JSON.parse(row.roles), notes: JSON.parse(row.notes), blockers,
        importedAt: row.imported_at, releasedAt: row.released_at, withdrawnAt: row.withdrawn_at, withdrawnReason: row.withdrawn_reason,
      },
    };
  };

  route('GET', '/api/operator/games', OPERATOR, async (c) => {
    const games = [];
    for (const row of await shared(c.db).all('SELECT * FROM library_game ORDER BY game_id, version DESC')) games.push((await describe(c, row)).shown);
    return { games, importProblems: c.env.gameImportProblems ?? [] };
  });

  route('GET', '/api/operator/games/:game/:version', OPERATOR, async (c) => {
    const row = await rowOf(c);
    return { game: (await describe(c, row)).shown, files: await listFiles(shared(c.db), row) };
  });

  // Body: { manifestSha256, played: true }. Bound together: the hash the request names, the draft as
  // it is read, its stored bytes (worked out again here), a finished preview of it, and the write.
  route('POST', '/api/operator/games/:game/:version/release', OPERATOR, async (c) => {
    const db = shared(c.db);
    const row = await rowOf(c);
    if (row.state !== 'draft') throw new HttpError(409, 'not_a_draft', { state: row.state });
    if (c.body.manifestSha256 !== row.manifest_sha256) throw new HttpError(409, 'changed_since_preview');
    const { blockers, preview } = await describe(c, row);
    if (blockers.length > 0) throw new HttpError(409, blockers[0], { blockers });
    needsWord(c);
    if (!(await storedSound(db, row))) throw new HttpError(409, 'game_files_damaged');
    const changeId = randomToken(12);
    const rests = `${row.manifest_sha256.slice(0, 12)} played by ${preview.made_by} with ${preview.lesson_id} v${preview.lesson_version} ${preview.lesson_sha256.slice(0, 12)}, said by ${c.session.publicId}`;
    try {
      await db.batch([
        db.stmt("UPDATE library_game SET state = 'released', released_at = ?, preview_id = ?, change_id = ? WHERE game_id = ? AND version = ? AND state = 'draft' AND manifest_sha256 = ? AND checker = ?",
          c.now, preview.id, changeId, row.game_id, row.version, row.manifest_sha256, row.checker),
        eventWrite(db, c.now, 'released', { id: row.game_id, version: row.version }, rests, changeId),
      ]);
    } catch (err) {
      // The lesson it was played with was replaced between the look and the write. Nothing was written.
      if (REFUSED_BY_RULE.test(String(err?.message))) throw new HttpError(409, 'changed_since_preview');
      throw err;
    }
    const now = await rowOf(c);
    if (now.change_id !== changeId) throw new HttpError(409, now.state === 'draft' ? 'changed_since_preview' : 'not_a_draft', { state: now.state });
    return { ok: true, game: (await describe(c, now)).shown };
  });

  // A withdrawal cannot be undone. It changes no lesson, no binding and no child's choice: from now
  // on nobody can choose it or begin with it.
  route('POST', '/api/operator/games/:game/:version/withdraw', OPERATOR, async (c) => {
    const reason = typeof c.body.reason === 'string' ? c.body.reason.trim() : '';
    if (reason.length < 1 || reason.length > MAX_REASON) throw new HttpError(400, 'invalid_request', { field: 'reason' });
    const db = shared(c.db);
    const row = await rowOf(c);
    const changeId = randomToken(12);
    await db.batch([
      db.stmt("UPDATE library_game SET state = 'withdrawn', withdrawn_at = ?, withdrawn_reason = ?, change_id = ? WHERE game_id = ? AND version = ? AND state = 'released'",
        c.now, reason, changeId, row.game_id, row.version),
      eventWrite(db, c.now, 'withdrawn', { id: row.game_id, version: row.version }, reason, changeId),
    ]);
    const now = await rowOf(c);
    if (now.change_id !== changeId) throw new HttpError(409, 'not_released', { state: now.state });
    return { ok: true, game: (await describe(c, now)).shown };
  });

  const lessonOf = async (c) => {
    const row = await shared(c.db).first('SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ?', c.params.lesson, numberOf(c.params.version));
    if (!row) throw new HttpError(404, 'not_found');
    return { row, pin: await pinOf(shared(c.db), row) };
  };
  route('GET', '/api/operator/lessons/:lesson/:version/games', OPERATOR, async (c) => {
    const { row, pin } = await lessonOf(c);
    return { pin, games: await bindings(shared(c.db), { lesson: row }) };
  });

  // Offer a later version of the game a released lesson names. Body: { sha256, game: { gameId, version,
  // manifestSha256 }, played: true }. No child's game changes by it.
  route('POST', '/api/operator/lessons/:lesson/:version/games', OPERATOR, async (c) => {
    const db = shared(c.db);
    const game = namedGame(c.body.game);
    if (!game || typeof c.body.sha256 !== 'string' || !SHA256.test(c.body.sha256)) throw new HttpError(400, 'invalid_request');
    const { row, pin } = await lessonOf(c);
    if (row.sha256 !== c.body.sha256) throw new HttpError(409, 'changed_since_preview');
    if (!pin || pin.gameId !== game.gameId || game.version <= pin.version) throw new HttpError(409, 'not_a_later_version');
    const offered = await bindings(db, { lesson: row });
    if (offered.some((b) => b.version === game.version)) throw new HttpError(409, 'already_offered');
    const { blockers, preview } = await pairing(db, row, game, pin);
    if (blockers.length > 0) throw new HttpError(409, blockers[0], { blockers });
    needsWord(c);
    try {
      await db.batch([
        bindingWrite(db, row, game, { pinned: false, previewId: preview.id, now: c.now, only: "state = 'released'", values: [] }),
        db.stmt(
          `INSERT INTO library_game_event (at, event, game_id, version, detail) SELECT ?, 'offered', ?, ?, ?
             WHERE EXISTS (SELECT 1 FROM library_lesson_game WHERE lesson_id = ? AND lesson_version = ? AND game_id = ? AND game_version = ?)`,
          c.now, game.gameId, game.version, `for ${row.lesson_id} v${row.version} ${row.sha256.slice(0, 12)}, played by ${preview.made_by}, said by ${c.session.publicId}`, row.lesson_id, row.version, game.gameId, game.version),
      ]);
    } catch (err) {
      if (REFUSED_BY_RULE.test(String(err?.message))) throw new HttpError(409, 'changed_since_preview');
      throw err;
    }
    const games = await bindings(db, { lesson: row });
    // The lesson is not released, or no longer: the write itself decides that.
    if (!games.some((b) => b.version === game.version)) throw new HttpError(409, 'not_released');
    return { ok: true, games };
  });
}
