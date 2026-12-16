// Each safeguard of lesson format part L2 is taken out of a scratch copy in turn; a named test must
// then fail (docs/LESSON_FORMAT.md section 11, check K14). First the tests are run on the unchanged
// copy and must pass. The repository itself is never changed.
//
//   node tests/lessons-library-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Says one line of this tool's result; what it prints is what it is for. */
const report = (line) => process.stdout.write(`${line}\n`);
const LIBRARY = ['--test', 'tests/unit/lessons-library.test.mjs'];
const SCOPE = ['--test', 'tests/unit/scope.test.mjs'];
const LESSONS = 'api/src/lessons.js';
const PARENT = 'api/src/lesson-library.js';
const FOLDERS = 'tools/lib/lesson-folders.mjs';
const MIGRATION = 'api/migrations/0008_lessons.sql';
const K = (n) => new RegExp(`✖ K${n}:`);
const trigger = (name) => new RegExp(`CREATE TRIGGER ${name}\\b[\\s\\S]*?END;\\n`);

const REMOVALS = [
  { name: 'a release need not name the draft\'s identity', file: LESSONS, from: ' || c.body.sha256 !== row.sha256) throw', to: ') throw', expect: K(5) },
  { name: 'a release ignores what blocks it', file: LESSONS, from: 'if (blockers.length > 0) throw new HttpError(409, blockers[0], { blockers });', to: '', expect: K(4) },
  { name: 'a lesson that names a game is not blocked', file: LESSONS, from: 'blockers: [...blockers, ...pair.blockers]', to: 'blockers', expect: K(4) },
  { name: 'a draft from another checker is not blocked', file: LESSONS, from: "if (row.checker !== c.env.lessonChecker) blockers.push('recheck_needed');", to: '', expect: K(3) },
  { name: 'a test lesson is released on a strict server', file: LESSONS, from: "if (row.test_lesson === 1 && !c.config.allowTestPacks) blockers.push('test_lessons_not_allowed');", to: '', expect: K(5) },
  { name: 'stored files are not worked out again at release', file: LESSONS, from: "if ((await identityOfFiles(stored)) !== row.sha256) throw new HttpError(409, 'lesson_files_damaged');", to: '', expect: K(5) },
  { name: 'the release write does not name the identity', file: LESSONS, from: "AND state = 'draft' AND sha256 = ? AND checker = ?\",\n          c.now, changeId, row.lesson_id, row.version, row.sha256, row.checker),", to: "AND state = 'draft'\",\n        c.now, changeId, row.lesson_id, row.version),", expect: K(5) },
  { name: 'a release that changed nothing still says it did', file: LESSONS, from: "if (now.change_id !== changeId) throw new HttpError(409, now.state === 'draft' ? 'changed_since_preview' : 'not_a_draft', { state: now.state });", to: '', expect: K(5) },
  { name: 'a withdrawal does not need a released version', file: LESSONS, from: "WHERE lesson_id = ? AND version = ? AND state = 'released'\",\n        c.now, reason, changeId", to: "WHERE lesson_id = ? AND version = ?\",\n        c.now, reason, changeId", expect: K(7) },
  { name: 'a withdrawal that changed nothing still says it did', file: LESSONS, from: "if (now.change_id !== changeId) throw new HttpError(409, 'not_released', { state: now.state });", to: '', expect: K(7) },
  { name: 'a withdrawal needs no reason', file: LESSONS, from: "if (reason.length < 1 || reason.length > MAX_REASON) throw new HttpError(400, 'invalid_request', { field: 'reason' });", to: '', expect: K(7) },
  { name: 'imported files are not held to the checked identity', file: LESSONS, from: ' || (await identityOfFiles(files)) !== checked.identity) return', to: ') return', expect: K(2) },
  { name: 'any file name may be imported', file: LESSONS, from: "LESSON_PATH.test(file.path) && ", to: '', expect: K(2) },
  { name: 'a refused folder is stored anyway', file: LESSONS, from: 'if (checked.problems.length > 0) {', to: 'if (checked.problems.length < 0) {', expect: K(2) },
  { name: 'a test lesson is imported on a strict server', file: LESSONS, from: "if (lesson.themeExempt === TEST_LESSON && !config.allowTestPacks) return 'this is a test lesson with no theme; this server does not allow test lessons';", to: '', expect: K(2) },
  { name: 'a changed folder is not refused for a released version', file: LESSONS, from: "} else if (existing.state === 'draft') {", to: '} else if (existing) {', expect: K(6) },
  { name: 'a replaced draft keeps its old files', file: LESSONS, from: "db.stmt(`DELETE FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND ${mine}`, lessonId, version, lessonId, version, changeId),", to: '', expect: K(3) },
  { name: 'a draft is not checked again by a new checker', file: LESSONS, from: "(existing.checker === head.checker || existing.state !== 'draft')", to: 'true', expect: K(3) },
  { name: 'two folders with one number overwrite each other', file: LESSONS, from: "if (seen.has(`${lessonId} ${version}`)) {", to: 'if (false) {', expect: K(3) },
  { name: 'a parent may read a version that is not released', file: PARENT, from: "WHERE lesson_id = ? AND version = ? AND state = 'released'", to: 'WHERE lesson_id = ? AND version = ?', expect: K(8) },
  { name: 'a parent\'s list holds versions that are not released', file: PARENT, from: "WHERE state = 'released' ORDER BY", to: 'ORDER BY', expect: K(8) },
  { name: 'the operator\'s lesson routes are open to a parent', file: 'api/src/app.js', from: 'registerLessons({ route, OPERATOR });', to: 'registerLessons({ route, OPERATOR: PARENT });', expect: K(9) },
  { name: 'the parent\'s lesson routes are open to a child', file: 'api/src/app.js', from: 'registerLessonLibrary({ route, PARENT });', to: 'registerLessonLibrary({ route, PARENT: STUDENT });', expect: K(9) },
  ...['library_lesson_content_frozen', 'library_lesson_state_forward', 'library_lesson_keep_history', 'library_lesson_file_insert_draft_only', 'library_lesson_file_update_draft_only',
    'library_lesson_file_delete_draft_only', 'library_lesson_event_no_update', 'library_lesson_event_no_delete'].map((name) => ({ name: `the database rule ${name}`, file: MIGRATION, from: trigger(name), to: '', expect: /✖ K[67]:/ })),
  { name: 'a pinned theme blocks a release again', file: LESSONS, from: 'if (!pin) return { blockers, pin, preview: null };', to: "if (row.themed === 1) blockers.push('themed');\n  if (!pin) return { blockers, pin, preview: null };", expect: K(16) },
  { name: 'a folder whose theme kit is not here is stored anyway', file: FOLDERS, from: "if (kit.problem) return { problems: [{ rule: 'theme-kit', message: kit.problem }] };", to: '', expect: K(17) },
  { name: 'a theme pin is not held to the kit\'s bytes', file: FOLDERS, from: "if (createHash('sha256').update(bytes).digest('hex') !== pin.manifestSha256) return", to: 'if (false) return', expect: K(17) },
  { name: 'a kit may say it is another theme', file: FOLDERS, from: 'if (manifest.themeId !== pin.themeId || manifest.version !== pin.version) return', to: 'if (false) return', expect: K(17) },
  { name: 'a theme id may be a path', file: FOLDERS, from: '!KIT_ID.test(pin.themeId) || ', to: '', expect: K(17) },
  { name: 'a kit marked for an accuracy review is not mentioned', file: FOLDERS, from: 'if (kit.note) read.notes.push(kit.note);', to: '', expect: K(17) },
  { name: 'a draft accepted before the theme-kit rule is not checked again', file: FOLDERS, from: 'checker: CHECKED_BY, files', to: 'checker: CHECKER, files', expect: K(17) },
  { name: 'a lesson folder that cannot be read stops the others', file: FOLDERS, from: '} catch (err) { return { name, ...refused(unread(err)) }; }', to: '} catch (err) { throw err; }', expect: K(18) },
  { name: 'a kit file that is not JSON stops every folder', file: FOLDERS, from: "try { manifest = JSON.parse(bytes.toString('utf8')); } catch (err) { return { problem: `the theme kit file for ${named} is not JSON (${err.message.slice(0, 80)})` }; }", to: "manifest = JSON.parse(bytes.toString('utf8'));", expect: K(18) },
  { name: 'a kit file that is not an object stops every folder', file: FOLDERS, from: "if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) return { problem: `the theme kit file for ${named} is not a theme manifest` };", to: '', expect: K(18) },
  { name: 'a kit file that cannot be read stops every folder', file: FOLDERS, from: "try { bytes = readFileSync(file); } catch (err) { return { problem: `the theme kit file for ${named} could not be read (${err.code ?? err.message})` }; }", to: 'bytes = readFileSync(file);', expect: K(18) },
  { name: 'the ownership check does not cover the new lesson tables', file: 'tools/check-scope.mjs', from: /    \{ file: 'lessons\.js',[^\n]*\n/, to: '', run: SCOPE, expect: /✖ K11:/ },
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-lessons-library-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  // The checker holds a print page to the print screen's own list, which lives with the site.
  mkdirSync(path.join(dir, 'site', 'js'), { recursive: true });
  cpSync(path.join(ROOT, 'site', 'js', 'print-rules.js'), path.join(dir, 'site', 'js', 'print-rules.js'));
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['library', LIBRARY], ['ownership', SCOPE]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n${control.text.slice(-1500)}`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = typeof r.from === 'string' ? original.split(r.from).length - 1 : (original.match(new RegExp(r.from.source, 'g')) ?? []).length;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, r.to));
    const result = run(r.run ?? LIBRARY);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) report(result.text.slice(-1200));
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 2 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
