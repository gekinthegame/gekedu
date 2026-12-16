// Lesson format part L5a (docs/LESSON_FORMAT_L5.md sections 3 and 9): games in the library, the
// game that goes with a lesson, and the version a parent chose for a child. The API handler is
// called directly. Every game and lesson is invented and labelled TEST; families are synthetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readdirSync, cpSync, rmSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { ROOT, runServer } from '../helpers/server.mjs';
import { memoryDatabase, gatedDatabase, waitForGate, DirectBrowser } from '../helpers/direct.mjs';
import { STANDIN } from '../helpers/lesson-fixture.mjs';
import { LESSON, L, importLessons, rows, reply, versioned, withdraw } from '../helpers/lesson-library.mjs';
import {
  GAME, ENGINE, gameVersion, gameRoot, importGames, gameRowOf, lessonOf, named, previewed, releaseGame, withdrawGame, releaseLesson, offer, giveGame, chooseGame, gamesOf, drafts, offered, twoFamilies,
} from '../helpers/game-library.mjs';
import { checkedGameFolders } from '../../tools/lib/game-folders.mjs';
import { fromBase64 } from '../../api/src/lessons.js';
import { importGameDrafts, MAX_GAME_FILES, MAX_GAME_FILE_BYTES, MAX_GAME_BYTES } from '../../api/src/games.js';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { backupBefore, contentFingerprint } from '../../tools/lib/backup.mjs';

const events = (db) => rows(db, 'SELECT event, version FROM library_game_event ORDER BY id').map((e) => `${e.event} v${e.version}`);
const choices = (db) => rows(db, 'SELECT child_id, game_version FROM child_lesson_game ORDER BY child_id');
const all = (db, ...tables) => JSON.stringify(tables.map((t) => rows(db, `SELECT * FROM ${t} ORDER BY rowid`)));
const LIBRARY = ['library_game', 'library_game_file', 'library_game_content', 'library_game_event', 'library_lesson_game', 'library_lesson'];
const refuses = (db, sql, pattern) => assert.throws(() => db.sqlite.prepare(sql).run(), pattern, sql);
/** Pause one request just before it writes, do something else, and let it go on. `db` is put back after. */
async function between(client, db, matches, request, meanwhile) {
  const gate = gatedDatabase(db, matches);
  client.db = gate.db;
  const going = request();
  await waitForGate(gate);
  client.db = db;
  await meanwhile();
  gate.release();
  return going;
}
const anyWrite = () => true;

test('G1: an accepted folder becomes a draft holding every byte that was checked, and shared bytes are kept once', async () => {
  const db = memoryDatabase();
  const { folders, problems } = await importGames(db, [null, gameVersion(2), gameVersion(3)]);
  assert.deepEqual(problems, []);
  assert.deepEqual(rows(db, 'SELECT version, state FROM library_game ORDER BY version'), [1, 2, 3].map((version) => ({ version, state: 'draft' })));
  for (const [i, folder] of folders.entries()) {
    assert.equal(gameRowOf(db, i + 1).manifest, folder.manifestText);
    const stored = rows(db, 'SELECT f.path, f.kind, c.content FROM library_game_file f JOIN library_game_content c ON c.sha256 = f.sha256 WHERE f.version = ? ORDER BY f.path', i + 1);
    const checked = [...folder.files].sort((a, b) => (a.path < b.path ? -1 : 1));
    assert.deepEqual(stored.map((f) => [f.path, f.kind, Buffer.from(fromBase64(f.content)).toString('hex')]), checked.map((f) => [f.path, f.kind, Buffer.from(f.bytes).toString('hex')]));
  }
  assert.equal(readFileSync(path.join(STANDIN, 'manifest.json'), 'utf8'), gameRowOf(db).manifest);
  assert.equal(rows(db, 'SELECT content FROM library_game_content').filter((r) => Buffer.from(r.content, 'base64').toString() === ENGINE).length, 1, 'one engine, two games');
  assert.deepEqual(events(db), ['imported v1', 'imported v2', 'imported v3']);
});

test('G1: a folder the checker refuses, bytes that are not the ones checked, a map and a folder that is too large are not stored', async () => {
  const db = memoryDatabase();
  const refused = async (pattern, changes, meddle) => {
    const { problems } = await importGames(db, changes, { meddle });
    assert.equal(problems.length, 1);
    assert.match(problems[0], pattern);
  };
  const one = (change) => (folders) => folders.map((f) => ({ ...f, ...change(f) }));
  await refused(/^g1\/1: the bundle checker refuses it: manifest: contract must be 1/, [(m) => { m.contract = 2; }]);
  await refused(/engine\.js: listed in the manifest but not in the folder/, [null], () => { const root = gameRoot(gameVersion(2)); try { rmSync(path.join(root, 'g1', '1', 'engine.js')); return checkedGameFolders(root); } finally { rmSync(root, { recursive: true, force: true }); } });
  const last = (f) => f.files.at(-1);
  await refused(/not the ones its manifest lists/, [null], one((f) => ({ files: [...f.files.slice(0, -1), { ...last(f), bytes: new Uint8Array([...last(f).bytes, 32]) }] })));
  await refused(/not the ones its manifest lists/, [null], one((f) => ({ files: f.files.slice(1) })));
  await refused(/not the ones its manifest lists/, [null], one((f) => ({ files: [...f.files, { ...f.files[0], path: 'more.js' }] })));
  await refused(/not the ones its manifest lists/, [null], one((f) => ({ manifestText: `${f.manifestText} ` })));
  await refused(/it is not a game/, [null], one((f) => ({ manifest: { ...f.manifest, kind: 'map' } })));
  await refused(/without its checker/, [null], one(() => ({ checker: undefined })));
  for (const table of ['library_game', 'library_game_file', 'library_game_content', 'library_game_event']) assert.deepEqual(rows(db, `SELECT * FROM ${table}`), [], table);
});

test('G1: the limits count the manifest too, and what is exactly at a limit is stored', async () => {
  // Each folder is real: its files are padded on the disk and its manifest is padded with spaces JSON allows.
  const bytesOf = (dir) => readdirSync(dir).reduce((sum, name) => sum + statSync(path.join(dir, name)).size, 0);
  const padManifest = (dir, to) => { const file = path.join(dir, 'manifest.json'); appendFileSync(file, ' '.repeat(to - statSync(file).size)); };
  const stored = async (change, pad = () => {}) => {
    const root = gameRoot(change);
    try {
      pad(path.join(root, 'g1', '1'));
      const db = memoryDatabase();
      const problems = await importGameDrafts(db, checkedGameFolders(root), 1);
      assert.equal(rows(db, 'SELECT * FROM library_game').length, problems.length ? 0 : 1);
      if (problems.length) assert.match(problems[0], /it is too large/);
      return problems.length === 0;
    } finally { rmSync(root, { recursive: true, force: true }); }
  };
  const art = (sizes) => (manifest, dir) => sizes.forEach((size, i) => {
    writeFileSync(path.join(dir, `art${i}.png`), Buffer.alloc(size, i));
    manifest.files.push({ path: `art${i}.png`, type: 'image/png', origin: 'TEST', licence: 'project-owned' });
  });
  assert.equal(await stored(art([MAX_GAME_FILE_BYTES])), true);
  assert.equal(await stored(art([MAX_GAME_FILE_BYTES + 1])), false, 'one file');
  assert.equal(await stored(null, (dir) => padManifest(dir, MAX_GAME_FILE_BYTES)), true);
  assert.equal(await stored(null, (dir) => padManifest(dir, MAX_GAME_FILE_BYTES + 1)), false, 'the manifest alone');
  const three = art([MAX_GAME_FILE_BYTES, MAX_GAME_FILE_BYTES, MAX_GAME_FILE_BYTES]);
  const fill = (over) => (dir) => padManifest(dir, statSync(path.join(dir, 'manifest.json')).size + MAX_GAME_BYTES - bytesOf(dir) + over);
  assert.equal(await stored(three, fill(0)), true);
  assert.equal(await stored(three, fill(1)), false, 'all together, by the manifest');
  const others = readdirSync(STANDIN).length;
  assert.equal(await stored(art(Array(MAX_GAME_FILES - others).fill(1))), true);
  assert.equal(await stored(art(Array(MAX_GAME_FILES - others + 1).fill(1))), false, 'the number of files');
});

test('G1: the same folder again changes nothing, a changed draft is replaced whole, and a released or withdrawn version never is', async () => {
  const { db, desk } = await drafts();
  const before = all(db, ...LIBRARY);
  assert.deepEqual((await importGames(db, [null], { now: 99 })).problems, []);
  assert.equal(all(db, ...LIBRARY), before);

  const edited = gameVersion(1);
  assert.deepEqual((await importGames(db, [edited])).problems, []);
  assert.deepEqual(rows(db, 'SELECT path FROM library_game_file ORDER BY path').map((f) => f.path), ['engine.js', 'game.css', 'game.js', 'index.html']);
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_game_content')[0].n, 4, 'bytes nobody uses any more are gone');
  assert.deepEqual((await importGames(db, [null])).problems, []);
  assert.deepEqual((await importGames(db, [null], { meddle: (f) => f.map((x) => ({ ...x, checker: 'gek-bundle-check/99' })) })).problems, []);
  assert.deepEqual(events(db), ['imported v1', 'draft_replaced v1', 'draft_replaced v1', 'rechecked v1']);
  assert.deepEqual(reply(await releaseGame(desk, named(db).manifestSha256)), [409, 'recheck_needed']);
  assert.match((await importGames(db, [gameVersion(4), gameVersion(4, (m) => { m.title = 'TEST twin'; })])).problems[0], /^g2\/1: another folder is also standin version 4; only the first was read/);

  await importGames(db, [null]);
  previewed(db);
  assert.deepEqual(reply(await releaseGame(desk, named(db).manifestSha256)), [200, null]);
  const released = all(db, ...LIBRARY);
  assert.match((await importGames(db, [edited])).problems[0], /standin version 1 is already released and cannot change\. Give the edited game a new version number\./);
  assert.deepEqual((await importGames(db, [null])).problems, []);
  assert.equal(all(db, ...LIBRARY), released);
  await withdrawGame(desk);
  assert.match((await importGames(db, [edited])).problems[0], /already withdrawn/);
});

test('G2: a game is released only as it was played to its end with a lesson that is still the same, and on the operator\'s word', async () => {
  const { db, desk } = await drafts(gameVersion(2));
  const sha = named(db).manifestSha256;
  const refusedWith = async (code, ...args) => { assert.deepEqual(reply(await releaseGame(desk, ...args)), code); assert.equal(gameRowOf(db).state, 'draft'); };
  await refusedWith([409, 'game_not_played'], sha);
  previewed(db, 1, { manifestSha256: named(db, 2).manifestSha256 });
  previewed(db, 2);
  previewed(db, 1, { lessonSha256: 'f'.repeat(64) });
  await refusedWith([409, 'game_not_played'], sha);
  assert.deepEqual((await desk.get('/api/operator/games')).json.games.map((g) => [g.version, g.state, g.blockers]), [[2, 'draft', []], [1, 'draft', ['game_not_played']]]);
  previewed(db);
  for (const body of [{}, { played: 'yes' }, { played: 1 }]) await refusedWith([400, 'say_you_played_it'], sha, 1, body);
  for (const wrong of [undefined, 'x', named(db, 2).manifestSha256]) await refusedWith([409, 'changed_since_preview'], wrong);
  const noChecker = Object.assign(new DirectBrowser(db), { cookies: desk.cookies });
  assert.deepEqual(reply(await releaseGame(noChecker, sha)), [409, 'recheck_needed']);

  assert.deepEqual(reply(await releaseGame(desk, sha)), [200, null]);
  assert.deepEqual(reply(await releaseGame(desk, sha)), [409, 'not_a_draft']);
  const { detail } = rows(db, "SELECT detail FROM library_game_event WHERE event = 'released'")[0];
  const who = rows(db, "SELECT public_id FROM session WHERE role = 'operator'")[0].public_id;
  assert.equal(detail, `${sha.slice(0, 12)} played by test-operator with ${LESSON} v1 ${lessonOf(db).sha256.slice(0, 12)}, said by ${who}`);
  assert.deepEqual(reply(await releaseGame(desk, sha, 9)), [404, 'not_found']);
  assert.deepEqual(reply(await desk.get(`/api/operator/games/${GAME}/x`)), [404, 'not_found']);
});

test('G2: the record names who played it and who says so, for a game, a lesson and an offer; they may be two sign-ins', async () => {
  const { db, desk, sha } = await drafts(gameVersion(2));
  previewed(db, 1, { by: 'played-game-one' });
  await releaseGame(desk, named(db).manifestSha256);
  previewed(db, 1, { by: 'played-lesson' });
  await releaseLesson(desk, sha);
  previewed(db, 2, { by: 'played-game-two' });
  await releaseGame(desk, named(db, 2).manifestSha256, 2);
  await offer(desk, named(db, 2), sha);
  const who = rows(db, "SELECT public_id FROM session WHERE role = 'operator'")[0].public_id;
  const said = [...rows(db, "SELECT detail FROM library_game_event WHERE event IN ('released', 'offered') ORDER BY id"), ...rows(db, "SELECT detail FROM library_lesson_event WHERE event = 'released'")]
    .map(({ detail }) => [/played by (\S+?)(,| with)/.exec(detail)[1], / said by (\S+)$/.exec(detail)[1]]);
  assert.deepEqual(said, [['played-game-one', who], ['played-game-two', who], ['played-game-two', who], ['played-lesson', who]]);
});

test('G2: a preview no longer counts once the game or the lesson changed, also between the look and the write', async () => {
  const { db, desk } = await drafts();
  const changeLesson = (title) => importLessons(db, [(f) => { f.lesson.title = title; }]);
  previewed(db);
  await changeLesson('TEST LESSON another title');
  assert.deepEqual(reply(await releaseGame(desk, named(db).manifestSha256)), [409, 'game_not_played']);
  previewed(db);
  const { manifestSha256 } = named(db);
  const before = events(db);
  assert.deepEqual(reply(await between(desk, db, anyWrite, () => releaseGame(desk, manifestSha256), () => changeLesson('TEST LESSON a third title'))), [409, 'changed_since_preview']);
  previewed(db);
  assert.deepEqual(reply(await between(desk, db, anyWrite, () => releaseGame(desk, manifestSha256), () => importGames(db, [gameVersion(1)]))), [409, 'changed_since_preview']);
  assert.equal(gameRowOf(db).state, 'draft');
  assert.deepEqual(events(db), [...before, 'draft_replaced v1']);
});

test('G2: stored bytes that are no longer the ones checked are not released', async () => {
  const { db, desk } = await drafts();
  previewed(db);
  const { manifestSha256 } = named(db);
  db.exec('DROP TRIGGER library_game_content_no_update');
  const { sha256, content } = rows(db, "SELECT c.* FROM library_game_content c JOIN library_game_file f ON f.sha256 = c.sha256 WHERE f.path = 'game.js'")[0];
  const put = (text) => db.sqlite.prepare('UPDATE library_game_content SET content = ? WHERE sha256 = ?').run(text, sha256);
  put(Buffer.from('// other bytes').toString('base64'));
  assert.deepEqual(reply(await releaseGame(desk, manifestSha256)), [409, 'game_files_damaged']);
  put(content);
  const { manifest } = gameRowOf(db);
  db.sqlite.prepare('UPDATE library_game SET manifest = ?').run(`${manifest} `);
  assert.deepEqual(reply(await releaseGame(desk, manifestSha256)), [409, 'game_files_damaged']);
  db.sqlite.prepare('UPDATE library_game SET manifest = ?').run(manifest);
  assert.deepEqual(reply(await releaseGame(desk, manifestSha256)), [200, null]);
});

test('G3: a lesson that names a game is released only with that very game, released and played with it', async () => {
  const { db, desk, sha } = await drafts();
  const blockers = async () => (await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.blockers;
  assert.deepEqual(await blockers(), ['game_not_released', 'game_not_played_with_lesson']);
  previewed(db);
  assert.deepEqual(await blockers(), ['game_not_released']);
  assert.deepEqual(reply(await releaseLesson(desk, sha)), [409, 'game_not_released']);
  await releaseGame(desk, named(db).manifestSha256);
  assert.deepEqual(await blockers(), []);
  assert.deepEqual(reply(await releaseLesson(desk, sha, {})), [400, 'say_you_played_it']);
  assert.equal(lessonOf(db).state, 'draft');

  // The game is withdrawn while the release is on its way: neither the lesson nor a binding is written.
  const late = await between(desk, db, anyWrite, () => releaseLesson(desk, sha), () => withdrawGame(desk));
  assert.deepEqual(reply(late), [409, 'changed_since_preview']);
  assert.equal(lessonOf(db).state, 'draft');
  assert.deepEqual(rows(db, 'SELECT * FROM library_lesson_game'), []);
  assert.deepEqual(await blockers(), ['game_withdrawn']);
});

test('G3: what is wrong with the game a lesson names is said: not here, other bytes, or parts it does not have', async () => {
  const blockersWith = async (change, games) => {
    const { db, desk } = await drafts(...games);
    await importLessons(db, [change]);
    return (await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.blockers;
  };
  assert.deepEqual(await blockersWith((f) => { f.lesson.game.version = 7; }, []), ['game_not_here']);
  assert.ok((await blockersWith((f) => { f.lesson.game.manifestSha256 = 'a'.repeat(64); }, [])).includes('game_differs'));
  assert.ok((await blockersWith((f) => { f.lesson.game.roles = [...f.lesson.game.roles, 'boss']; }, [])).includes('game_lacks_parts'));
});

test('G3: the lesson and its game are bound in one step, and a lesson without a game is released as before', async () => {
  const { db, desk, sha } = await drafts();
  previewed(db);
  await releaseGame(desk, named(db).manifestSha256);
  assert.deepEqual(reply(await releaseLesson(desk, sha)), [200, null]);
  assert.deepEqual(rows(db, 'SELECT lesson_id, lesson_version, lesson_sha256, game_id, game_version, manifest_sha256, pinned FROM library_lesson_game'),
    [{ lesson_id: LESSON, lesson_version: 1, lesson_sha256: sha, game_id: GAME, game_version: 1, manifest_sha256: named(db).manifestSha256, pinned: 1 }]);
  const { folders } = await importLessons(db, [versioned(2)]);
  assert.deepEqual(reply(await desk.post(`/api/operator/lessons/${L}/2/release`, { sha256: folders[0].identity })), [200, null]);
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson_game')[0].n, 1);
});

test('G4: an offer needs a released lesson, a later version of its own game, released and played with this lesson', async () => {
  const without = (what) => (m) => { m[what] = m[what].slice(0, 1); };
  const { db, desk, sha } = await drafts(gameVersion(2), gameVersion(3, without('roles')), gameVersion(4, without('itemTypes')), gameVersion(5, (m) => { m.id = 'another'; }), gameVersion(6));
  for (const version of [1, 2, 3, 4, 6]) { previewed(db, version); await releaseGame(desk, named(db, version).manifestSha256, version); }
  const refusedWith = async (code, ...args) => assert.deepEqual(reply(await offer(desk, ...args)), code, JSON.stringify(args[0]));
  await refusedWith([409, 'not_released'], named(db, 2), sha);
  await releaseLesson(desk, sha);
  await refusedWith([409, 'changed_since_preview'], named(db, 2), 'f'.repeat(64));
  await refusedWith([409, 'not_a_later_version'], named(db, 1), sha);
  await refusedWith([409, 'not_a_later_version'], { ...named(db, 2), gameId: 'another', version: 5 }, sha);
  await refusedWith([409, 'game_lacks_parts'], named(db, 3), sha);
  await refusedWith([409, 'game_lacks_parts'], named(db, 4), sha);
  await refusedWith([409, 'game_not_here'], { ...named(db, 2), version: 9 }, sha);
  await refusedWith([409, 'game_differs'], { ...named(db, 2), manifestSha256: 'b'.repeat(64) }, sha);
  await refusedWith([400, 'say_you_played_it'], named(db, 2), sha, {});
  for (const bad of [null, undefined, 'x', {}, { gameId: GAME, version: 2 }, { ...named(db, 2), version: '2' }]) await refusedWith([400, 'invalid_request'], bad, sha);
  const late = await between(desk, db, anyWrite, () => offer(desk, named(db, 2), sha), () => withdrawGame(desk, 2));
  assert.deepEqual(reply(late), [409, 'changed_since_preview']);
  await refusedWith([409, 'game_withdrawn'], named(db, 2), sha);
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson_game')[0].n, 1);

  assert.deepEqual(reply(await offer(desk, named(db, 6), sha)), [200, null]);
  await refusedWith([409, 'already_offered'], named(db, 6), sha);
  const shown = (await desk.get(`/api/operator/lessons/${L}/1/games`)).json;
  assert.deepEqual([shown.pin.version, shown.games.map((g) => [g.version, g.pinned, g.state])], [1, [[6, false, 'released'], [1, true, 'released']]]);
  assert.equal(events(db).filter((e) => e.startsWith('offered')).join(), 'offered v6');
  await importGames(db, [gameVersion(7)]);
  previewed(db, 7);
  await releaseGame(desk, named(db, 7).manifestSha256, 7);
  assert.deepEqual(reply(await between(desk, db, anyWrite, () => offer(desk, named(db, 7), sha), () => withdraw(desk))), [409, 'not_released'], 'the lesson was withdrawn meanwhile');
});

test('G4: a preview with another lesson does not allow an offer', async () => {
  const { db, desk, sha } = await drafts(gameVersion(2));
  previewed(db);
  await releaseGame(desk, named(db).manifestSha256);
  await releaseLesson(desk, sha);
  await importLessons(db, [versioned(2)]);
  previewed(db, 2, { lesson: 2 });
  assert.deepEqual(reply(await releaseGame(desk, named(db, 2).manifestSha256, 2)), [200, null], 'the game itself may be released');
  assert.deepEqual(reply(await offer(desk, named(db, 2), sha)), [409, 'game_not_played_with_lesson']);
});

test('G4: each parent chooses for each child; an offer changes nothing by itself; the choice touches no lesson and no work', async () => {
  const { db, desk, sha, parent, ada, ben, otherParent, cyp } = await twoFamilies();
  const library = (await parent.get('/api/parent/lesson-library')).json.lessons[0];
  assert.deepEqual(library.games, [2, 1].map((version) => ({ gameId: GAME, version, title: gameRowOf(db, version).title, manifestSha256: named(db, version).manifestSha256 })));
  assert.deepEqual((await parent.get(`/api/parent/lesson-library/${L}/1`)).json.lesson.games, library.games);
  assert.deepEqual((await giveGame(parent, sha, [ada, ben], named(db, 1))).json, { ok: true, given: 2 });
  assert.deepEqual((await giveGame(otherParent, sha, [cyp], named(db, 2))).json, { ok: true, given: 1 });
  assert.deepEqual(await gamesOf(parent), { [ada]: 1, [ben]: 1 });
  assert.deepEqual(await gamesOf(otherParent), { [cyp]: 2 });

  db.sqlite.prepare("INSERT INTO worksheet_draft (family_id, child_id, lesson_id, version, question_id, value, revision, saved_at) SELECT family_id, child_id, lesson_id, version, 'w-gp1', '26', 1, 1 FROM child_library_lesson").run();
  const work = () => all(db, 'child_library_lesson', 'worksheet_draft', 'worksheet_try', 'library_lesson');
  const before = work();
  await importGames(db, [gameVersion(3)]);
  await offered(db, desk, 3);
  assert.deepEqual(await gamesOf(parent), { [ada]: 1, [ben]: 1 }, 'the offer alone');
  const chosen = await chooseGame(parent, ada, named(db, 3));
  assert.deepEqual([chosen.status, chosen.json.changed, chosen.json.game.version, chosen.json.game.available], [200, true, 3, true]);
  assert.deepEqual(await gamesOf(parent), { [ada]: 3, [ben]: 1 });
  assert.deepEqual(await gamesOf(otherParent), { [cyp]: 2 });
  assert.equal((await chooseGame(parent, ada, named(db, 3))).json.changed, false, 'the same again');
  assert.equal((await chooseGame(parent, ada, named(db, 1))).json.changed, true, 'back to an earlier one that is released');
  assert.deepEqual((await chooseGame(parent, ben, null)).json, { ok: true, game: null, changed: true });
  assert.equal((await chooseGame(parent, ben, null)).json.changed, false);
  assert.equal(work(), before);
  const record = rows(db, "SELECT detail FROM audit_event WHERE family_id = ? AND event = 'child_game_chosen' ORDER BY id", parent.familyId).map((e) => e.detail);
  const said = (v) => `standin v${v} ${named(db, v).manifestSha256.slice(0, 12)}`;
  assert.deepEqual(record, [[ada, said(1)], [ben, said(1)], [ada, said(3)], [ada, said(1)], [ben, 'no game']].map(([child, what]) => `${LESSON} v1 for ${child}: ${what}`));
});

test('G4: giving names the game, in so many words; a child who already has the lesson keeps theirs', async () => {
  const { db, sha, parent, ada, ben } = await twoFamilies();
  for (const game of [undefined, 'x', {}, { gameId: GAME }]) assert.deepEqual(reply(await giveGame(parent, sha, [ada], game)), [400, 'invalid_request'], JSON.stringify(game));
  for (const game of [{ ...named(db, 1), version: 9 }, { ...named(db, 1), manifestSha256: named(db, 2).manifestSha256 }]) assert.deepEqual(reply(await giveGame(parent, sha, [ada], game)), [409, 'game_not_offered']);
  assert.deepEqual(rows(db, 'SELECT * FROM child_library_lesson'), [], 'the lesson is not given without the game that was named');
  assert.equal((await giveGame(parent, sha, [ada], null)).json.given, 1, 'a parent may give the lesson without a game');
  assert.equal((await giveGame(parent, sha, [ada, ben], named(db, 2))).json.given, 1);
  assert.deepEqual(await gamesOf(parent), { [ada]: null, [ben]: 2 });
  await parent.post(`/api/parent/children/${ben}/child-lessons/${L}/1/stop`, {});
  assert.equal((await giveGame(parent, sha, [ben], named(db, 1))).json.given, 1, 'given back, with the game named now');
  assert.deepEqual(await gamesOf(parent), { [ada]: null, [ben]: 1 });
});

test('G4: a lesson with no game takes none', async () => {
  const { db, desk, parent, ada } = await twoFamilies();
  const { folders } = await importLessons(db, [versioned(2)]);
  await desk.post(`/api/operator/lessons/${L}/2/release`, { sha256: folders[0].identity });
  const give = (game) => parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 2, sha256: folders[0].identity, childIds: [ada], game });
  assert.deepEqual(reply(await give(named(db, 1))), [409, 'game_not_offered']);
  assert.equal((await give(undefined)).json.given, 1);
  for (const game of [named(db, 1), null]) assert.deepEqual(reply(await parent.post(`/api/parent/children/${ada}/child-lessons/${L}/2/game`, { game })), [409, 'game_not_offered']);
  assert.deepEqual(choices(db), []);
});

test('G4: a withdrawn game is chosen by nobody, nothing takes its place, and the worksheet stays', async () => {
  const { db, desk, sha, family, parent, ada, ben } = await twoFamilies();
  await giveGame(parent, sha, [ada], named(db, 1));
  const child = await family.studentFor(ada);
  assert.deepEqual(reply(await withdrawGame(desk, 1, ' ')), [400, 'invalid_request']);
  assert.deepEqual(reply(await withdrawGame(desk, 1)), [200, null]);
  assert.deepEqual(reply(await withdrawGame(desk, 1)), [409, 'not_released']);
  const [mine] = (await parent.get('/api/parent/child-lessons')).json.lessons;
  assert.deepEqual([mine.game.version, mine.game.available], [1, false]);
  assert.deepEqual((await parent.get('/api/parent/lesson-library')).json.lessons[0].games.map((g) => g.version), [2]);
  assert.equal((await child.get(`/api/student/worksheets/${L}/1`)).status, 200);
  assert.deepEqual(reply(await chooseGame(parent, ada, named(db, 1))), [409, 'game_not_offered']);
  assert.deepEqual(reply(await giveGame(parent, sha, [ben], named(db, 1))), [409, 'game_not_offered']);
  assert.equal((await giveGame(parent, sha, [ben], null)).json.given, 1);
  assert.equal((await chooseGame(parent, ada, named(db, 2))).json.changed, true);
});

test('G4: a game withdrawn between the look and the write leaves everything as it was, and says so', async () => {
  const { db, desk, sha, parent, ada, ben } = await twoFamilies();
  await giveGame(parent, sha, [ada], named(db, 1));
  const before = all(db, 'child_library_lesson', 'child_lesson_game', 'audit_event');
  const isChoice = (statements) => statements.length > 1;
  assert.deepEqual(reply(await between(parent, db, isChoice, () => giveGame(parent, sha, [ben], named(db, 2)), () => withdrawGame(desk, 2))), [409, 'game_not_offered']);
  assert.equal(all(db, 'child_library_lesson', 'child_lesson_game', 'audit_event'), before);
  await importGames(db, [gameVersion(3)]);
  await offered(db, desk, 3);
  assert.deepEqual(reply(await between(parent, db, isChoice, () => chooseGame(parent, ada, named(db, 3)), () => withdrawGame(desk, 3))), [409, 'game_not_offered']);
  assert.equal(all(db, 'child_library_lesson', 'child_lesson_game', 'audit_event'), before);
});

test('G12: nobody chooses for a child of another family, and only the operator reads or changes the games', async () => {
  const { db, desk, sha, family, parent, ada, ben, otherParent, cyp } = await twoFamilies();
  await giveGame(parent, sha, [ada], named(db, 1));
  const before = all(db, ...LIBRARY, 'child_lesson_game');
  assert.deepEqual(reply(await chooseGame(otherParent, ada, named(db, 2))), [404, 'not_found']);
  assert.deepEqual(reply(await chooseGame(parent, cyp, named(db, 2))), [404, 'not_found']);
  assert.deepEqual(reply(await chooseGame(parent, ben, named(db, 2))), [404, 'not_found'], 'a child who was not given the lesson');
  for (const version of [2, 'x', 0]) assert.deepEqual(reply(await parent.post(`/api/parent/children/${ada}/child-lessons/${L}/${version}/game`, { game: null })), [404, 'not_found']);
  const child = await family.studentFor(ada);
  const { manifestSha256 } = named(db, 2);
  for (const who of [child, new DirectBrowser(db), parent]) {
    for (const url of ['/api/operator/games', `/api/operator/games/${GAME}/1`, `/api/operator/lessons/${L}/1/games`]) assert.ok([401, 403].includes((await who.get(url)).status), url);
    for (const request of [() => releaseGame(who, manifestSha256, 2), () => withdrawGame(who, 2), () => offer(who, named(db, 2), sha)]) assert.ok([401, 403].includes((await request()).status));
  }
  for (const who of [child, new DirectBrowser(db), desk]) assert.ok([401, 403].includes((await chooseGame(who, ada, named(db, 2))).status));
  assert.equal(all(db, ...LIBRARY, 'child_lesson_game'), before);
});

test('G12: what is on the lists holds no bytes and no sign-in', async () => {
  const { desk, parent } = await twoFamilies();
  const list = JSON.stringify((await desk.get('/api/operator/games')).json);
  const one = (await desk.get(`/api/operator/games/${GAME}/2`)).json;
  assert.deepEqual(one.files.map((f) => Object.keys(f).sort().join()), Array(4).fill('bytes,kind,path,sha256,type'));
  assert.ok(!/test-operator|preview/i.test(list + JSON.stringify(one) + JSON.stringify((await parent.get('/api/parent/lesson-library')).json)));
});

test('G15: the database itself refuses what the routes refuse', async () => {
  const { db, desk, sha, parent, ada } = await twoFamilies();
  await giveGame(parent, sha, [ada], named(db, 1));
  refuses(db, "UPDATE library_game SET title = 'x' WHERE version = 1", /cannot be changed/);
  refuses(db, 'UPDATE library_game SET version = 8 WHERE version = 1', /cannot be changed|FOREIGN KEY/);
  refuses(db, "UPDATE library_game SET state = 'draft' WHERE version = 1", /only moves draft/);
  refuses(db, 'DELETE FROM library_game', /never deleted/);
  refuses(db, "INSERT INTO library_game (game_id, version, title, state, manifest_sha256, manifest, item_types, roles, checker, notes, imported_at, released_at, preview_id, change_id) SELECT 'direct', 1, title, 'released', manifest_sha256, manifest, item_types, roles, checker, notes, 1, 1, preview_id, 'x' FROM library_game WHERE version = 1", /arrives as a draft/);
  refuses(db, 'DELETE FROM library_game_file WHERE version = 1', /cannot be changed/);
  refuses(db, "INSERT INTO library_game_file (game_id, version, path, kind, type, sha256) SELECT game_id, version, 'more.js', kind, type, sha256 FROM library_game_file WHERE version = 1 LIMIT 1", /cannot be changed/);
  refuses(db, "UPDATE library_game_file SET path = 'x.js' WHERE path = 'game.js'", /replaced, never edited/);
  refuses(db, "UPDATE library_game_content SET content = ''", /never changed/);
  for (const table of ['library_game_preview', 'library_game_event', 'library_lesson_game']) {
    refuses(db, `UPDATE ${table} SET game_id = 'x'`, /never changed|append-only/);
    refuses(db, `DELETE FROM ${table}`, /never deleted|append-only/);
  }
  await importGames(db, [gameVersion(3)]);
  refuses(db, "UPDATE library_game SET state = 'withdrawn', released_at = 1, withdrawn_at = 1, withdrawn_reason = 'x' WHERE version = 3", /only moves draft/);
  refuses(db, "UPDATE library_game SET state = 'released', released_at = 1, preview_id = (SELECT preview_id FROM library_game WHERE version = 2) WHERE version = 3", /finished preview/);
  refuses(db, 'INSERT INTO library_lesson_game SELECT lesson_id, lesson_version, lesson_sha256, game_id, 3, manifest_sha256, 0, preview_id, 1 FROM library_lesson_game WHERE game_version = 2', /joined only/);
  refuses(db, 'UPDATE child_lesson_game SET game_version = 3', /not offered|FOREIGN KEY/);
  refuses(db, 'UPDATE child_lesson_game SET manifest_sha256 = NULL', /CHECK|not offered/);
  refuses(db, "UPDATE child_lesson_game SET game_id = NULL, game_version = NULL, manifest_sha256 = NULL, lesson_id = 'x'", /owner or lesson/);
  refuses(db, 'DELETE FROM child_lesson_game', /never deleted/);
  await withdrawGame(desk, 2);
  refuses(db, `UPDATE child_lesson_game SET game_version = 2, manifest_sha256 = '${named(db, 2).manifestSha256}'`, /not offered/);
  await importLessons(db, [(f) => { f.lesson.version = 4; f.key.version = 4; }]);
  refuses(db, "UPDATE library_lesson SET state = 'released', released_at = 1 WHERE version = 4", /released with that game/);
});

test('G11: a backup holds every game a lesson or a child uses, withdrawn ones too, byte for byte', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-games-backup-'));
  const { db, desk, sha, parent, ada } = await twoFamilies();
  await giveGame(parent, sha, [ada], named(db, 1));
  await withdrawGame(desk, 1);
  try {
    const { file, tables } = await backupBefore(db, dataDir, '9999_test.sql');
    assert.deepEqual([tables.library_game, tables.library_lesson_game, tables.child_lesson_game], [2, 2, 1]);
    const copy = new LocalD1(file);
    try { assert.equal(contentFingerprint(copy.sqlite).sha256, contentFingerprint(db.sqlite).sha256); } finally { copy.sqlite.close(); }
  } finally { rmSync(dataDir, { recursive: true, force: true }); }
});

test('G15: the upgrade adds the tables and changes no row that was there', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-before-0014-'));
  const migrations = path.join(ROOT, 'api', 'migrations');
  const db = new LocalD1(':memory:');
  try {
    for (const name of readdirSync(migrations).filter((f) => f < '0014')) cpSync(path.join(migrations, name), path.join(dir, name));
    migrate(db, dir);
    await importLessons(db, [versioned(1)]);
    db.exec("UPDATE library_lesson SET state = 'released', released_at = 1");
    const tables = rows(db, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migration'").map((r) => r.name);
    const before = all(db, ...tables);
    cpSync(path.join(migrations, '0014_games.sql'), path.join(dir, '0014_games.sql'));
    assert.deepEqual(migrate(db, dir).applied, ['0014_games.sql']);
    assert.equal(all(db, ...tables), before);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('G15: the local server brings a game folder in as a draft, and starts without those that are broken or cannot be read', async () => {
  const root = gameRoot(null, (m) => { m.contract = 5; });
  mkdirSync(path.join(root, 'g3', '1'), { recursive: true });
  writeFileSync(path.join(root, 'g3', '1', 'manifest.json'), 'not JSON');
  // The first folder the server meets has a file it may not read.
  cpSync(path.join(root, 'g1'), path.join(root, 'g0'), { recursive: true });
  const closed = path.join(root, 'g0', '1', 'game.js');
  chmodSync(closed, 0o000);
  const server = await runServer({ env: { GEK_TEST_GAME_DIR: root } });
  try {
    const db = new LocalD1(path.join(server.dataDir, 'gek.sqlite'));
    try { assert.deepEqual(rows(db, 'SELECT game_id, version, state FROM library_game'), [{ game_id: GAME, version: 1, state: 'draft' }]); } finally { db.sqlite.close(); }
    assert.match(server.output(), /Game folder not imported: g2\/1: the bundle checker refuses it/);
    assert.match(server.output(), /Game folder not imported: g3\/1: the bundle checker refuses it: manifest\.json is not JSON/);
    assert.match(server.output(), /Game folder not imported: g0\/1: the bundle checker refuses it: it could not be read \(EACCES\)/);
    assert.doesNotMatch(server.output(), /none can be released/);
  } finally { await server.stop(); chmodSync(closed, 0o600); rmSync(root, { recursive: true, force: true }); }
});

test('G15: a file, a game folder, or a place on the way to one that cannot be read is told by name; a good folder after it still comes in', async () => {
  // What is closed, how, and the name it is told by. 0o444: the names in it can be listed and nothing more.
  const shut = 'it could not be read (EACCES)';
  for (const [closed, mode, name, why] of [['g1/1/game.js', 0, 'g1/1', shut], ['g1/1/manifest.json', 0, 'g1/1', shut], ['g1/1', 0, 'g1/1', shut], ['g1', 0, 'g1', shut], ['g1', 0o444, 'g1/1', shut],
    ['g1/1', 0o444, 'g1/1', 'manifest.json cannot be opened (EACCES)']]) {
    const root = gameRoot(null, gameVersion(2));
    const place = path.join(root, closed);
    const db = memoryDatabase();
    try {
      chmodSync(place, mode);
      const problems = await importGameDrafts(db, checkedGameFolders(root), 1);
      assert.deepEqual(problems, [`${name}: the bundle checker refuses it: ${why}`], `${closed} ${mode}`);
      assert.deepEqual(rows(db, 'SELECT version, state FROM library_game'), [{ version: 2, state: 'draft' }]);
    } finally { chmodSync(place, 0o700); rmSync(root, { recursive: true, force: true }); }
  }
  assert.deepEqual(checkedGameFolders(path.join(tmpdir(), 'gek-no-such-folder')), [], 'no folder at all is no problem');
});
