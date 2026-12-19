// Each safeguard of lesson format part L5a is taken out of a scratch copy in turn; a named check of
// tests/unit/games.test.mjs (or the ownership check) must then fail. First the tests are run on the
// unchanged copy and must pass. The repository itself is never changed.
//
//   node tests/games-removals.mjs [--only <part of a name>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const report = (line) => process.stdout.write(`${line}\n`);
const GAMES = ['--test', 'tests/unit/games.test.mjs'];
const SCOPE = ['tools/check-scope.mjs'];
const G = (n) => new RegExp(`✖ G${n}:`);
const of = (file) => (name, from, to, n) => ({ name, file, from, to, expect: G(n) });
const games = of('api/src/games.js');
const pair = of('api/src/game-bindings.js');
const lessons = of('api/src/lessons.js');
const child = of('api/src/child-games.js');
const give = of('api/src/child-lessons.js');
const rule = (name, expect = G(15)) => ({ name: `the database rule ${name}`, file: 'api/migrations/0014_games.sql', from: new RegExp(`CREATE TRIGGER ${name}\\b[\\s\\S]*?END;\\n`), to: '', expect });
const owns = (name, file, sql) => ({ name, file, from: /$(?![\s\S])/, to: `\nexport const stray = '${sql}';\n`, run: SCOPE, expect: /may change the library/ });

const REMOVALS = [
  games('a refused folder is stored', 'if (problems.length > 0) {', 'if (problems.length < 0) {', 1),
  games('a map is stored', "if (manifest?.kind !== 'game') return", 'if (false) return', 1),
  games('no checker is needed', "if (typeof checker !== 'string' || checker.length < 1 || checker.length > 60) return", 'if (false) return', 1),
  games('any size is stored', 'if (sizes.length > MAX_GAME_FILES || sizes.reduce((sum, n) => sum + n, 0) > MAX_GAME_BYTES || sizes.some((n) => n > MAX_GAME_FILE_BYTES)) {', 'if (false) {', 1),
  games('the manifest is not counted in the size', '[utf8(String(manifestText)).length, ...files.map((f) => f.bytes.length)]', 'files.map((f) => f.bytes.length)', 1),
  games('one file may be any size', ' || sizes.some((n) => n > MAX_GAME_FILE_BYTES)', '', 1),
  games('all files together may be any size', ' || sizes.reduce((sum, n) => sum + n, 0) > MAX_GAME_BYTES', '', 1),
  games('there may be any number of files', 'sizes.length > MAX_GAME_FILES || ', '', 1),
  games('whoever releases a game is taken for who played it', 'played by ${preview.made_by} with', 'played by ${c.session.publicId} with', 2),
  games('whoever offers a game is taken for who played it', 'played by ${preview.made_by}, said', 'played by ${c.session.publicId}, said', 2),
  lessons('whoever releases a lesson is taken for who played it', 'played by ${preview.made_by}, said', 'played by ${c.session.publicId}, said', 2),
  games('bytes are not held to their hash', " || (await sha256Hex(file.bytes)) !== file.sha256) return false;", ') return false;', 1),
  games('a missing or further file is stored', 'if (files.length !== listed.size || new Set(files.map((f) => f.path)).size !== files.length) return false;', '', 1),
  games('the manifest is not held to its hash', '(await sha256Hex(utf8(manifestText))) === manifestSha256 && ', '', 1),
  games('two folders with one number', 'if (!why && seen.has(named)) why =', 'if (false) why =', 1),
  games('a released version is replaced by changed files', "if (existing && existing.state !== 'draft') return", 'if (false) return', 1),
  games('a draft is not checked again by a new checker', "(existing.checker === checker || existing.state !== 'draft')", 'true', 1),
  games('a replaced draft keeps its old files', "db.stmt(`DELETE FROM library_game_file WHERE game_id = ? AND version = ? AND ${MINE}`, id, version, ...mine),", '', 1),
  games('bytes nobody uses are kept', "db.stmt('DELETE FROM library_game_content WHERE NOT EXISTS (SELECT 1 FROM library_game_file f WHERE f.sha256 = library_game_content.sha256)'),", '', 1),
  games('a release needs no preview', "if (row.state === 'draft' && !preview) blockers.push('game_not_played');", '', 2),
  games('a preview of other files of the game counts', 'WHERE p.game_id = ? AND p.game_version = ? AND p.manifest_sha256 = ? ORDER BY', 'WHERE p.game_id = ? AND p.game_version = ? AND ? IS NOT NULL ORDER BY', 2),
  games('a preview with a lesson that changed counts', ' AND l.sha256 = p.lesson_sha256\n     WHERE p.game_id', '\n     WHERE p.game_id', 2),
  games('a release does not need the operator\'s word', "    needsWord(c);\n    if (!(await storedSound", '    if (!(await storedSound', 2),
  games('any word will do', 'c.body.played !== true', '!c.body.played', 2),
  games('a release need not name the files', "if (c.body.manifestSha256 !== row.manifest_sha256) throw new HttpError(409, 'changed_since_preview');", '', 2),
  games('a game accepted by another checker is released', "if (row.state === 'draft' && row.checker !== c.env.gameChecker) blockers.push('recheck_needed');", '', 2),
  games('stored bytes are not worked out again', "if (!(await storedSound(db, row))) throw new HttpError(409, 'game_files_damaged');", '', 2),
  games('the stored manifest is not worked out again', 'if ((await sha256Hex(utf8(row.manifest))) !== row.manifest_sha256) return false;', '', 2),
  games('a release that changed nothing says it did', "if (now.change_id !== changeId) throw new HttpError(409, now.state === 'draft' ? 'changed_since_preview' : 'not_a_draft', { state: now.state });", '', 2),
  games('a withdrawal needs no reason', "if (reason.length < 1 || reason.length > MAX_REASON) throw new HttpError(400, 'invalid_request', { field: 'reason' });", '', 4),
  games('a withdrawal that changed nothing says it did', "if (now.change_id !== changeId) throw new HttpError(409, 'not_released', { state: now.state });", '', 4),
  games('an offer for a lesson that is not released', "only: \"state = 'released'\"", "only: '1 = 1'", 4),
  games('an offer need not name the lesson\'s files', "if (row.sha256 !== c.body.sha256) throw new HttpError(409, 'changed_since_preview');", '', 4),
  games('another game, or an earlier version, is offered', "if (!pin || pin.gameId !== game.gameId || game.version <= pin.version) throw new HttpError(409, 'not_a_later_version');", '', 4),
  games('an offer is not looked at for what is in its way', "    if (blockers.length > 0) throw new HttpError(409, blockers[0], { blockers });\n    needsWord(c);\n    try {", "    needsWord(c);\n    try {", 4),
  games('an offer does not need the operator\'s word', "    needsWord(c);\n    try {", '    try {', 4),
  games('an offer that was not written says it was', "if (!games.some((b) => b.version === game.version)) throw new HttpError(409, 'not_released');", '', 4),
  pair('a preview with another lesson counts', 'AND lesson_id = ? AND lesson_version = ? AND lesson_sha256 = ? ORDER BY', 'AND (1 = 1 OR (lesson_id = ? AND lesson_version = ? AND lesson_sha256 = ?)) ORDER BY', 4),
  pair('missing parts are not noticed', "if (lacks(row, pin).length > 0) blockers.push('game_lacks_parts');", '', '[34]'),
  pair('missing roles are not noticed', ', ...pin.roles.filter((r) => !roles.includes(r))', '', '[34]'),
  pair('other files under the same number are not noticed', "if (row.manifest_sha256 !== game.manifestSha256) blockers.push('game_differs');", '', '[34]'),
  pair('a game that is not released goes with a lesson', "if (row.state !== 'released') blockers.push(row.state === 'draft' ? 'game_not_released' : 'game_withdrawn');", '', 3),
  pair('a parent is shown withdrawn games', "AND (? = 0 OR g.state = 'released')", 'AND (? = 0 OR 1 = 1)', 4),
  lessons('a lesson\'s game is not looked at', 'blockers: [...blockers, ...pair.blockers]', 'blockers', 3),
  lessons('a lesson with a game is released without the operator\'s word', "if (pin && c.body.played !== true) throw new HttpError(400, 'say_you_played_it');", '', 3),
  lessons('a lesson is released without its binding', /\.\.\.\(pin \? \[bindingWrite\([^\n]*\n/, '\n', 3),
  child('a game that is not one is taken as none', "if (!game) throw new HttpError(400, 'invalid_request', { field: 'game' });", '', 4),
  child('the same choice is written again', '\n           WHERE child_lesson_game.game_id IS NOT excluded.game_id OR child_lesson_game.game_version IS NOT excluded.game_version`', '`', 4),
  child('a choice is not recorded', "SELECT @family, ?, ?, 'child_game_chosen', ?, ?, ? WHERE EXISTS", "SELECT @family, ?, ?, 'child_game_chosen', ?, ?, ? WHERE 1 = 0 AND EXISTS", 4),
  child('a withdrawn game looks like any other', "available: r.state === 'released'", 'available: true', 4),
  child('a child who was not given the lesson gets a game', "if (!known) throw new HttpError(404, 'not_found');", "if (!known) return { ok: true };", 12),
  child('a lesson without a game takes one', "if (known.has_game !== 1) throw new HttpError(409, 'game_not_offered');", '', 4),
  give('giving a lesson need not name its game', 'library.has_game === 1 ? askedGame(c.body.game) : null;', 'library.has_game === 1 ? askedGame(c.body.game ?? null) : null;', 4),
  give('a game named for a lesson without one is passed over', "if (library.has_game !== 1 && (c.body.game ?? null) !== null) throw new HttpError(409, 'game_not_offered');", '', 4),
  give('giving changes the game of a child who has the lesson', "only: 'cl.change_id = ?', values: [changeId]", "only: '? IS NOT NULL', values: [changeId]", 4),
  { name: 'the choice of game is open to a child', file: 'api/src/app.js', from: 'registerChildGames({ route, PARENT });', to: 'registerChildGames({ route, PARENT: [...PARENT, ...STUDENT] });', expect: G(12) },
  { name: 'the games are open to a parent', file: 'api/src/app.js', from: 'registerGames({ route, OPERATOR });', to: 'registerGames({ route, OPERATOR: PARENT });', expect: G(12) },
  { name: 'a broken game folder stops the others', file: 'tools/lib/game-folders.mjs', from: '(dir) => told(checkBundle(dir))', to: "(dir) => { const read = checkBundle(dir); if (read.problems.length) throw new Error('stop'); return told(read); }", expect: G('1(5)?') },
  { name: 'a file that cannot be read stops the others', file: 'tools/lib/lesson-folders.mjs', from: '} catch (err) { return { name, ...refused(unread(err)) }; }', to: '} catch (err) { throw err; }', expect: G(15) },
  { name: 'a place that cannot be looked into stops the others', file: 'tools/lib/lesson-folders.mjs', from: "if (error.code !== 'ENOENT') found.push({ dir, error });", to: "if (error.code !== 'ENOENT') throw error;", expect: G(15) },
  { name: 'a place that cannot be looked into is passed over without a word', file: 'tools/lib/lesson-folders.mjs', from: "if (error.code !== 'ENOENT') found.push({ dir, error });", to: '', expect: G(15) },
  { name: 'a manifest that cannot be opened is said not to be there', file: 'tools/check-bundle.mjs', from: "error.code === 'ENOENT' ? 'missing' : `cannot be opened (${error.code})`", to: "'missing'", expect: G(15) },
  { name: 'a server without game folders counts as a problem', file: 'tools/lib/lesson-folders.mjs', from: "if (error.code !== 'ENOENT') ", to: '', expect: G(15) },
  ...['library_game_content_frozen', 'library_game_state_forward', 'library_game_starts_as_draft', 'library_game_release_previewed', 'library_game_keep_history', 'library_game_file_insert_draft_only',
    'library_game_file_no_update', 'library_game_file_delete_draft_only', 'library_game_content_no_update', 'library_game_preview_no_update', 'library_game_preview_no_delete', 'library_game_event_no_update',
    'library_game_event_no_delete', 'library_lesson_game_sound', 'library_lesson_game_no_update', 'library_lesson_game_no_delete', 'library_lesson_release_with_game', 'child_lesson_game_offered_update',
    'child_lesson_game_owner_fixed', 'child_lesson_game_keep'].map((name) => rule(name, G('(2|15)'))),
  rule('child_lesson_game_offered_insert', G(4)),
  owns('another file writes a game', 'api/src/billing.js', 'DELETE FROM library_game'),
  owns('another file writes a binding', 'api/src/games.js', 'DELETE FROM library_lesson_game'),
];

const only = process.argv.indexOf('--only') === -1 ? '' : process.argv[process.argv.indexOf('--only') + 1];
const chosen = REMOVALS.filter((r) => r.name.includes(only));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-games-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['game', GAMES], ['ownership', SCOPE]]) {
    const control = run(args);
    if (control.code !== 0) failed += 1;
    report(control.code === 0 ? `  ok   control: the ${label} checks pass on the unchanged copy` : `  FAIL control: the ${label} checks pass on the unchanged copy\n${control.text.slice(-2500)}`);
  }
  for (const r of chosen) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = typeof r.from === 'string' ? original.split(r.from).length - 1 : (original.match(new RegExp(r.from.source, 'g')) ?? []).length;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const result = run(r.run ?? GAMES);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) report(`---- the whole output of that run ----\n${result.text}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} removals were noticed; 2 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
