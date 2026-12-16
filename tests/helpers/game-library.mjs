// Shared by the tests of lesson format part L5a (docs/LESSON_FORMAT_L5.md section 3): invented TEST
// game folders made from the harness's stand-in game, and the steps from a draft to a child's game.
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { STANDIN } from './lesson-fixture.mjs';
import { memoryDatabase } from './direct.mjs';
import { directFamily } from './lesson-family.mjs';
import { LESSON, L, importLessons, operatorOf, reply, rows } from './lesson-library.mjs';
import { checkedGameFolders, GAMES_CHECKED_BY } from '../../tools/lib/game-folders.mjs';
import { importGameDrafts } from '../../api/src/games.js';

export const GAME = 'standin';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const ENGINE = "'use strict'; // TEST ENGINE\n";

/** Change a folder's manifest; `fn` gets the manifest and may change files in `dir` too, whose sizes and hashes are then filled in. */
function editGame(dir, fn) {
  const file = path.join(dir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  fn(manifest, dir);
  for (const entry of [...manifest.files, ...manifest.engines]) {
    const bytes = readFileSync(path.join(dir, entry.path ?? entry.file));
    Object.assign(entry, { bytes: bytes.length, sha256: sha256(bytes) });
  }
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}
/** Version 1 is the harness's stand-in byte for byte, which is what the TEST lesson names. A later one looks different and has an engine file. */
export const gameVersion = (version, more = () => {}) => (manifest, dir) => {
  manifest.version = version;
  appendFileSync(path.join(dir, 'game.css'), `/* TEST version ${version} */\n`);
  writeFileSync(path.join(dir, 'engine.js'), ENGINE);
  manifest.engines = [{ name: 'test-engine', version: '1', file: 'engine.js', licence: 'project-owned', source: 'written for this test' }];
  more(manifest, dir);
};

/** A root with one game folder for each change given; `null` is the stand-in as it is. */
export function gameRoot(...changes) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-game-root-'));
  changes.forEach((change, i) => {
    const dir = path.join(root, `g${i + 1}`, '1');
    cpSync(STANDIN, dir, { recursive: true });
    if (change) editGame(dir, change);
  });
  return root;
}
/** Check these folders and import them, as the local server does at start. `meddle` may change what was checked. */
export async function importGames(db, changes, { now = 1, meddle = (folders) => folders } = {}) {
  const root = gameRoot(...changes);
  try {
    const folders = meddle(checkedGameFolders(root));
    return { folders, problems: await importGameDrafts(db, folders, now) };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export const gameRowOf = (db, version = 1) => rows(db, 'SELECT * FROM library_game WHERE game_id = ? AND version = ?', GAME, version)[0];
export const lessonOf = (db, version = 1) => rows(db, 'SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ?', LESSON, version)[0];
/** The name a request gives a game by. */
export const named = (db, version = 1) => ({ gameId: GAME, version, manifestSha256: gameRowOf(db, version).manifest_sha256 });

let played = 0;
/** A finished preview, written straight into the database: nothing else can write one until part L5b. */
export function previewed(db, version = 1, { lesson = 1, manifestSha256, lessonSha256, by = 'test-operator' } = {}) {
  played += 1;
  db.sqlite.prepare('INSERT INTO library_game_preview (id, made_by, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(`test-preview-${played}`, by, GAME, version, manifestSha256 ?? gameRowOf(db, version).manifest_sha256, LESSON, lesson, lessonSha256 ?? lessonOf(db, lesson).sha256, played);
}

const gameUrl = (version, action) => `/api/operator/games/${GAME}/${version}/${action}`;
export const releaseGame = (desk, manifestSha256, version = 1, body = { played: true }) => desk.post(gameUrl(version, 'release'), { manifestSha256, ...body });
export const withdrawGame = (desk, version = 1, reason = 'TEST REASON: a picture is wrong') => desk.post(gameUrl(version, 'withdraw'), { reason });
export const releaseLesson = (desk, sha256, body = { played: true }) => desk.post(`/api/operator/lessons/${L}/1/release`, { sha256, ...body });
export const offer = (desk, game, sha256, body = { played: true }) => desk.post(`/api/operator/lessons/${L}/1/games`, { game, sha256, ...body });
export const giveGame = (parent, sha256, childIds, game) => parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256, childIds, game });
export const chooseGame = (parent, childId, game) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/1/game`, { game });
/** The game version each child has, by the parent's own page: 1, 2, null for none. */
export const gamesOf = async (parent) => Object.fromEntries((await parent.get('/api/parent/child-lessons')).json.lessons.map((l) => [l.childId, l.game?.version ?? null]));

/** The TEST lesson with its game and the stand-in game, both drafts, with the operator signed in. */
export async function drafts(...games) {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  desk.env.gameChecker = GAMES_CHECKED_BY;
  assert.deepEqual((await importLessons(db, [(f) => { f.lesson.title = 'TEST LESSON with a game'; }])).problems, []);
  assert.deepEqual((await importGames(db, [null, ...games])).problems, []);
  return { db, desk, sha: lessonOf(db).sha256 };
}
/** Play, release and offer a later version of the game. */
export async function offered(db, desk, version) {
  previewed(db, version);
  assert.deepEqual(reply(await releaseGame(desk, named(db, version).manifestSha256, version)), [200, null]);
  assert.deepEqual(reply(await offer(desk, named(db, version), lessonOf(db).sha256)), [200, null]);
}
/** The lesson released with version 1 of its game, version 2 offered too, and two families. */
export async function twoFamilies() {
  const world = await drafts(gameVersion(2));
  const { db, desk, sha } = world;
  previewed(db);
  assert.deepEqual(reply(await releaseGame(desk, named(db).manifestSha256)), [200, null]);
  assert.deepEqual(reply(await releaseLesson(desk, sha)), [200, null]);
  await offered(db, desk, 2);
  const one = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const two = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  return { ...world, parent: one.parent, ada: one.children[0], ben: one.children[1], family: one, otherParent: two.parent, cyp: two.children[0] };
}
