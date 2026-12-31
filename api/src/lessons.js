// Lesson format part L2 (docs/LESSON_FORMAT.md section 11): lesson versions in the new format, in
// the library. Registered into the router by app.js.
//
// A lesson version is a folder of files (lesson.json, key.json, print pages). The local server
// checks each folder with the lesson checker when it starts and hands the accepted ones to
// importLessonDrafts(), which stores them as drafts. The operator reads a draft's reading sheet
// and RELEASES that exact set of files, and may later WITHDRAW it. Nothing here reaches a child:
// no child or family is named, and no student route reads these tables.
//
// This file is the only one that writes library_lesson, library_lesson_file and
// library_lesson_event, and it registers operator routes only (tools/check-scope.mjs enforces
// both). Everything goes through shared(), which refuses any statement naming a family's table.
import { HttpError } from './http.js';
import { randomToken, sha256Hex, utf8, concatBytes } from './util.js';
import { shared } from './scope.js';
import { pairing, bindingWrite } from './game-bindings.js';

export const LESSON_PATH = /^(lesson\.json|key\.json|print\/[a-z0-9][a-z0-9._-]{0,60}\.(html|css))$/;
export const LESSON_ID = /^grade-(k|[1-5])\/[a-z][a-z0-9-]{0,30}\/[a-z0-9][a-z0-9-]{0,40}$/;
export const MAX_LESSON_FILES = 40;
export const MAX_LESSON_FILE_BYTES = 1_000_000;
export const TEST_LESSON = 'lesson-format-test';
const SHA256 = /^[0-9a-f]{64}$/;
const MAX_REASON = 200;
const MAX_PROBLEMS_SHOWN = 5;
const IMPORT_GROUP = 25;

/** Base64 of bytes, and back. Every byte of a lesson's files is kept exactly. */
export function toBase64(bytes) {
  // Newer runtimes have this built in; it gives the same text many times faster (the start-up import
  // of every lesson folder goes through here).
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64();
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
export const fromBase64 = (text) => Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));

/**
 * The identity of a lesson version's files (docs/LESSON_FORMAT_SPEC.md section 1): SHA-256 over
 * every file in path order, each as its path, a zero byte, its length in bytes as digits, a zero
 * byte, and its bytes. The same number the checker prints for the folder.
 * @param {{ path: string, bytes: Uint8Array }[]} files paths are plain ASCII (LESSON_PATH)
 */
export function identityOfFiles(files) {
  const ordered = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return sha256Hex(concatBytes(...ordered.flatMap((file) => [utf8(`${file.path}\0${file.bytes.length}\0`), file.bytes])));
}

/** Why a checked folder cannot be stored, as a sentence, or null. */
async function refusal(config, checked) {
  if (checked.problems.length > 0) {
    const shown = checked.problems.slice(0, MAX_PROBLEMS_SHOWN).map((p) => `[${p.rule}] ${p.message}`).join('; ');
    const more = checked.problems.length - MAX_PROBLEMS_SHOWN;
    return `the lesson checker refuses it: ${shown}${more > 0 ? `; and ${more} more` : ''}`;
  }
  const { lesson, files } = checked;
  if (typeof lesson?.lessonId !== 'string' || !LESSON_ID.test(lesson.lessonId) || !Number.isInteger(lesson.version) || lesson.version < 1) return 'needs a lessonId and a whole-number version';
  if (lesson.themeExempt === TEST_LESSON && !config.allowTestPacks) return 'this is a test lesson with no theme; this server does not allow test lessons';
  const sound = Array.isArray(files) && files.length >= 2 && files.length <= MAX_LESSON_FILES
    && files.every((file) => typeof file.path === 'string' && LESSON_PATH.test(file.path) && file.bytes instanceof Uint8Array && file.bytes.length <= MAX_LESSON_FILE_BYTES)
    && new Set(files.map((file) => file.path)).size === files.length;
  if (!sound) return 'its files are not the files of a lesson version';
  if (typeof checked.identity !== 'string' || !SHA256.test(checked.identity) || (await identityOfFiles(files)) !== checked.identity) return 'its files changed while they were being checked; start the server again';
  if (typeof checked.checker !== 'string' || checked.checker.length < 1 || checked.checker.length > 60 || typeof checked.sheet !== 'string') return 'it came without its checker or its reading sheet';
  return null;
}

const headOf = ({ lesson, identity, checker, sheet, notes }) => ({
  standard: String(lesson.standard).slice(0, 80), title: String(lesson.title).trim().slice(0, 120) || '(untitled)', sha256: identity, checker,
  test: lesson.themeExempt === TEST_LESSON ? 1 : 0, game: lesson.game === null ? 0 : 1, themed: lesson.theme === undefined ? 0 : 1,
  sheet, notes: JSON.stringify(Array.isArray(notes) ? notes.map(String) : []),
});

/** The statements that put a set of files under a draft, each only if `changeId` is this draft's last change. */
function fileWrites(db, lessonId, version, files, changeId) {
  const mine = 'EXISTS (SELECT 1 FROM library_lesson WHERE lesson_id = ? AND version = ? AND change_id = ?)';
  return [
    db.stmt(`DELETE FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND ${mine}`, lessonId, version, lessonId, version, changeId),
    ...files.map((file) => db.stmt(`INSERT INTO library_lesson_file (lesson_id, version, path, bytes, content) SELECT ?, ?, ?, ?, ? WHERE ${mine}`,
      lessonId, version, file.path, file.bytes.length, toBase64(file.bytes), lessonId, version, changeId)),
  ];
}
const eventWrite = (db, now, event, lessonId, version, detail, changeId) => db.stmt(
  'INSERT INTO library_lesson_event (at, event, lesson_id, version, detail) SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_lesson WHERE lesson_id = ? AND version = ? AND change_id = ?)',
  now, event, lessonId, version, detail, lessonId, version, changeId);

// Importing lesson folders (called by the local server at start; never by a request).
/**
 * Bring checked lesson folders in as library drafts. A folder the checker refused is not stored.
 * A version that is already released or withdrawn is refused if its files differ: a released
 * version never changes, so an edit needs a new version number.
 * @param {{ name: string, problems: {rule: string, message: string}[], identity?: string, lesson?: object,
 *   notes?: string[], sheet?: string, checker?: string, files?: { path: string, bytes: Uint8Array }[] }[]} checkedFolders
 * @returns {Promise<string[]>} problems, as sentences
 */
export async function importLessonDrafts(rawDb, config, checkedFolders, now) {
  const db = shared(rawDb);
  const problems = [];
  const seen = new Set();
  // Writes are kept and sent IMPORT_GROUP lessons at a time: one commit for the group in place of one
  // for each lesson, which is most of the time a first start spends in the database. Every statement
  // is still guarded by its own lesson's change_id, and a lesson is looked up before its own writes
  // are made, never after another folder's (`seen` refuses a second folder of the same version).
  let waiting = [];
  const send = async () => {
    const group = waiting;
    waiting = [];
    if (group.length === 0) return;
    try {
      await db.batch(group.flat());
    } catch {
      // All-or-nothing took the whole group back. Send each lesson alone, as before grouping, so one
      // lesson's failure is raised for that lesson and those before it are stored.
      for (const writes of group) await db.batch(writes);
    }
  };
  const write = async (writes) => {
    waiting.push(writes);
    if (waiting.length >= IMPORT_GROUP) await send();
  };
  for (const checked of checkedFolders) {
    const why = await refusal(config, checked);
    if (why) { problems.push(`${checked.name}: ${why}`); continue; }
    const { lessonId, version } = checked.lesson;
    if (seen.has(`${lessonId} ${version}`)) { problems.push(`${checked.name}: another folder is also ${lessonId} version ${version}; only the first was read`); continue; }
    seen.add(`${lessonId} ${version}`);
    const head = headOf(checked);
    const existing = await db.first('SELECT state, sha256, checker FROM library_lesson WHERE lesson_id = ? AND version = ?', lessonId, version);
    const changeId = randomToken(12);
    if (!existing) {
      await write([
        db.stmt(`INSERT INTO library_lesson (lesson_id, version, standard, title, state, sha256, checker, test_lesson, has_game, themed, sheet, notes, imported_at, change_id)
                   VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          lessonId, version, head.standard, head.title, head.sha256, head.checker, head.test, head.game, head.themed, head.sheet, head.notes, now, changeId),
        ...fileWrites(db, lessonId, version, checked.files, changeId),
        eventWrite(db, now, 'imported', lessonId, version, head.sha256.slice(0, 12), changeId),
      ]);
    } else if (existing.sha256 === head.sha256 && (existing.checker === head.checker || existing.state !== 'draft')) {
      // unchanged; what a released version was checked by is part of its record and stays
    } else if (existing.state === 'draft') {
      const event = existing.sha256 === head.sha256 ? 'rechecked' : 'draft_replaced';
      await write([
        db.stmt(`UPDATE library_lesson SET standard = ?, title = ?, sha256 = ?, checker = ?, test_lesson = ?, has_game = ?, themed = ?, sheet = ?, notes = ?, imported_at = ?, change_id = ?
                   WHERE lesson_id = ? AND version = ? AND state = 'draft'`,
          head.standard, head.title, head.sha256, head.checker, head.test, head.game, head.themed, head.sheet, head.notes, now, changeId, lessonId, version),
        ...fileWrites(db, lessonId, version, checked.files, changeId),
        eventWrite(db, now, event, lessonId, version, `${head.sha256.slice(0, 12)} ${head.checker}`, changeId),
      ]);
    } else {
      problems.push(`${checked.name}: ${lessonId} version ${version} is already ${existing.state} and cannot change. Give the edited lesson a new version number.`);
    }
  }
  await send();
  return problems;
}

/**
 * The game a lesson version names (docs/LESSON_FORMAT.md 3.9), from its stored lesson.json, or null.
 * @returns {Promise<{ gameId: string, version: number, manifestSha256: string, itemTypes: string[], roles: string[] } | null>}
 */
export async function pinOf(db, row) {
  return row.has_game === 1 ? pinIn(await lessonJsonOf(db, row)) : null;
}
const lessonJsonOf = async (db, row) => JSON.parse(new TextDecoder().decode(fromBase64((await db.first("SELECT content FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND path = 'lesson.json'", row.lesson_id, row.version)).content)));
const pinIn = ({ game: { bundleId, version, manifestSha256, itemTypes, roles } }) => ({ gameId: bundleId, version, manifestSha256, itemTypes, roles });

/**
 * A lesson's game pin and its practice stages in order, from one read of the lesson's own file.
 * Each stage has its name and the parts its segments play. A check is never a stage. An adult's
 * screen needs the names to play each stage before releasing or choosing a game.
 * @returns {Promise<{ pin: object | null, stages: { name: string, roles: string[] }[] }>}
 */
export async function gamePartsOf(c, row, held) {
  if (row.has_game !== 1) return { pin: null, stages: [] };
  const json = held ?? await lessonJsonOf(shared(c.db), row);
  // The lesson file keeps its stages and its checks apart; a segment that names no part plays "main".
  return { pin: pinIn(json), stages: json.stages.map((stage) => ({ name: stage.name, roles: [...new Set(stage.segments.map((segment) => segment.role ?? 'main'))] })) };
}

/**
 * Why a draft cannot be released as things stand, as codes the screen puts into words, and what its
 * game is released with. A lesson that names a game waits for that exact game to be released and
 * played with this lesson (docs/LESSON_FORMAT_L5.md section 3).
 */
async function releaseState(c, row, known) {
  const blockers = [];
  if (row.checker !== c.env.lessonChecker) blockers.push('recheck_needed');
  if (row.test_lesson === 1 && !c.config.allowTestPacks) blockers.push('test_lessons_not_allowed');
  // A pinned theme does not block: the import held the pin to the theme kit on this computer, and
  // this part draws nothing of a theme.
  // `known` is the pin when the caller has already read it from this row's file.
  const pin = known === undefined ? await pinOf(shared(c.db), row) : known;
  if (!pin) return { blockers, pin, preview: null };
  const pair = await pairing(shared(c.db), row, pin, pin);
  return { blockers: [...blockers, ...pair.blockers], pin, preview: pair.preview };
}

/** One lesson version without its files or its reading sheet. */
export const describeLesson = (row) => ({
  lessonId: row.lesson_id, version: row.version, title: row.title, standard: row.standard, state: row.state, sha256: row.sha256,
  testLesson: row.test_lesson === 1, hasGame: row.has_game === 1, themed: row.themed === 1,
  importedAt: row.imported_at, releasedAt: row.released_at, withdrawnAt: row.withdrawn_at, withdrawnReason: row.withdrawn_reason,
});

// The operator's lessons.
export function registerLessons({ route, OPERATOR }) {
  const version = (c) => {
    const n = Number(c.params.version);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
    return n;
  };
  const lessonRow = (c) => shared(c.db).first('SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ?', c.params.lesson, version(c));
  const filesOf = (c, row) => shared(c.db).all('SELECT path, bytes, content FROM library_lesson_file WHERE lesson_id = ? AND version = ? ORDER BY path', row.lesson_id, row.version);
  // `game` is the game version the lesson's own file names, or null: the operator's screens list a
  // game's lessons by it. `stages` are that lesson's practice stages, each of which can be played.
  // `changeId` is the row's write token: every write to the row renews it, and the operator's upload
  // tool names it to replace only the draft it looked at. It is added here and nowhere else:
  // describeLesson also feeds what a parent reads, and no family needs it.
  // `json` is the lesson's own file when the caller has already read it.
  const forOperator = async (c, row, json) => {
    const { pin, stages } = await gamePartsOf(c, row, json);
    return { ...describeLesson(row), changeId: row.change_id, checker: row.checker, notes: JSON.parse(row.notes), game: pin, stages, blockers: row.state === 'draft' ? (await releaseState(c, row, pin)).blockers : [] };
  };

  // The library says nothing about any family.
  route('GET', '/api/operator/lessons', OPERATOR, async (c) => ({
    lessons: await Promise.all((await shared(c.db).all('SELECT * FROM library_lesson ORDER BY lesson_id, version DESC')).map((row) => forOperator(c, row))),
    importProblems: c.env.lessonImportProblems ?? [],
  }));

  route('GET', '/api/operator/lessons/:lesson/:version', OPERATOR, async (c) => {
    const row = await lessonRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    // One reading of the lesson's files serves everything here: the list of files, and the lesson's
    // own file, which gives the format, the stories and the game.
    const files = await filesOf(c, row);
    const json = JSON.parse(new TextDecoder().decode(fromBase64(files.find((file) => file.path === 'lesson.json').content)));
    const stories = json.format === 2 && Array.isArray(json.stories) ? json.stories.map((story) => ({ storyId: story.id, title: story.title })) : [];
    return {
      lesson: { ...(await forOperator(c, row, json)), format: json.format === 2 ? 2 : 1, stories },
      sheet: row.sheet, files: files.map((file) => ({ path: file.path, bytes: file.bytes })),
    };
  });

  // A release names the exact files the operator read about. Four things are bound together: the
  // identity the request names, the draft row that is read, the stored files (their identity is
  // worked out again here), and the write, which releases only a draft that still has that
  // identity. The record is written only if this request made the change.
  route('POST', '/api/operator/lessons/:lesson/:version/release', OPERATOR, async (c) => {
    const row = await lessonRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    if (row.state !== 'draft') throw new HttpError(409, 'not_a_draft', { state: row.state });
    if (typeof c.body.sha256 !== 'string' || !SHA256.test(c.body.sha256) || c.body.sha256 !== row.sha256) throw new HttpError(409, 'changed_since_preview');
    const { blockers, pin, preview } = await releaseState(c, row);
    if (blockers.length > 0) throw new HttpError(409, blockers[0], { blockers });
    if (pin && c.body.played !== true) throw new HttpError(400, 'say_you_played_it');
    const stored = (await filesOf(c, row)).map((file) => ({ path: file.path, bytes: fromBase64(file.content) }));
    if ((await identityOfFiles(stored)) !== row.sha256) throw new HttpError(409, 'lesson_files_damaged');
    const db = shared(c.db);
    const changeId = randomToken(12);
    const withGame = pin ? ` with ${pin.gameId} v${pin.version} ${pin.manifestSha256.slice(0, 12)}, played by ${preview.made_by}, said by ${c.session.publicId}` : '';
    try {
      await db.batch([
        // The game the lesson names is bound to it in the same step, or neither is written.
        ...(pin ? [bindingWrite(db, row, pin, { pinned: true, previewId: preview.id, now: c.now, only: "state = 'draft' AND checker = ?", values: [row.checker] })] : []),
        db.stmt("UPDATE library_lesson SET state = 'released', released_at = ?, change_id = ? WHERE lesson_id = ? AND version = ? AND state = 'draft' AND sha256 = ? AND checker = ?",
          c.now, changeId, row.lesson_id, row.version, row.sha256, row.checker),
        eventWrite(db, c.now, 'released', row.lesson_id, row.version, `${row.sha256.slice(0, 12)}${withGame}`, changeId),
      ]);
    } catch (err) {
      // The game was withdrawn between the look and the write. Nothing was written.
      if (pin && /constraint|joined only/i.test(String(err?.message))) throw new HttpError(409, 'changed_since_preview');
      throw err;
    }
    const now = await lessonRow(c);
    // The draft was replaced, or another request released it, between the check and the write.
    if (now.change_id !== changeId) throw new HttpError(409, now.state === 'draft' ? 'changed_since_preview' : 'not_a_draft', { state: now.state });
    return { ok: true, lesson: await forOperator(c, now) };
  });

  // A withdrawal cannot be undone. Whether the version is released is decided by the write itself.
  route('POST', '/api/operator/lessons/:lesson/:version/withdraw', OPERATOR, async (c) => {
    const reason = typeof c.body.reason === 'string' ? c.body.reason.trim() : '';
    if (reason.length < 1 || reason.length > MAX_REASON) throw new HttpError(400, 'invalid_request', { field: 'reason' });
    const row = await lessonRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    const db = shared(c.db);
    const changeId = randomToken(12);
    await db.batch([
      db.stmt("UPDATE library_lesson SET state = 'withdrawn', withdrawn_at = ?, withdrawn_reason = ?, change_id = ? WHERE lesson_id = ? AND version = ? AND state = 'released'",
        c.now, reason, changeId, row.lesson_id, row.version),
      eventWrite(db, c.now, 'withdrawn', row.lesson_id, row.version, reason, changeId),
    ]);
    const now = await lessonRow(c);
    if (now.change_id !== changeId) throw new HttpError(409, 'not_released', { state: now.state });
    return { ok: true, lesson: await forOperator(c, now) };
  });
}
