// Each safeguard of lesson format part L3a is taken out of a scratch copy in turn; a named test
// must then fail (docs/LESSON_FORMAT_L3.md, check W9). First the tests are run on the unchanged
// copy and must pass. The repository itself is never changed.
//
//   node tests/worksheet-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TESTS = ['--test', 'tests/unit/child-lessons.test.mjs'];
const CHILD = 'api/src/child-lessons.js';
const VIEW = 'api/src/worksheet-view.js';
const MIGRATION = 'api/migrations/0009_child_lessons.sql';
const W = (n) => new RegExp(`✖ W${n}[:,]`);
const trigger = (name) => new RegExp(`CREATE TRIGGER ${name}\\b[\\s\\S]*?END;\\n`);

/** This script's report goes to the terminal, one line at a time. */
const report = (line) => process.stdout.write(`${line}\n`);

const REMOVALS = [
  { name: 'a lesson is given whatever identity the request names', file: CHILD, from: "if (library.sha256 !== sha256) throw new HttpError(409, 'changed_since_preview');", to: '', expect: W(1) },
  { name: 'a child of another family is not looked for before giving', file: CHILD, from: "for (const childId of childIds) if (!(await c.q.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');", to: '', expect: W(1) },
  { name: 'a version that is not released counts as usable', file: CHILD, from: "`l.state = 'released'${", to: "`1 = 1${", expect: W(1) },
  { name: 'a test lesson is usable on a strict server', file: CHILD, from: "${c.config.allowTestPacks ? '' : ' AND l.test_lesson = 0'}", to: '', expect: W(1) },
  { name: 'one child may be named twice in a request', file: CHILD, from: ' && new Set(childIds).size === childIds.length;', to: ';', expect: W(1) },
  { name: 'giving reports success without looking at what is held', file: CHILD, from: "if (!childIds.every((id) => now.has(id))) throw new HttpError(409, 'not_available');", to: '', expect: W(1) },
  { name: 'stopping writes whatever the state', file: CHILD, from: " AND state = 'approved'\",\n      c.now, changeId, row.childId", to: "\",\n      c.now, changeId, row.childId", expect: W(2) },
  { name: 'a change is recorded when nothing changed', file: CHILD, from: 'AND change_id = ?)`,\n  c.now, event', to: 'AND change_id <> ?)`,\n  c.now, event', expect: W(2) },
  { name: 'bringing back a still-approved lesson of a withdrawn version says it worked', file: CHILD, from: "if (!still || now.state !== 'approved') throw new HttpError(409, 'not_available');", to: '', expect: W(1) },
  { name: 'a stopped lesson can be opened', file: CHILD, from: "WHERE cl.child_id = @child AND cl.state = 'approved' AND ${usable(c)}`;", to: 'WHERE cl.child_id = @child AND ${usable(c)}`;', expect: W(2) },
  { name: 'the key file may be read for a child', file: CHILD, from: "AND f.path = 'lesson.json'\"", to: "AND f.path IN ('lesson.json', 'key.json')\"", expect: W(6) },
  { name: 'the parent and child routes are swapped', file: 'api/src/app.js', from: 'registerChildLessons({ route, PARENT, STUDENT });', to: 'registerChildLessons({ route, PARENT: STUDENT, STUDENT: PARENT });', expect: /✖ W/ },
  { name: 'a child is sent every question of the lesson', file: VIEW, from: 'return { title: lesson.title, teaching, worksheet };', to: 'return { title: lesson.title, teaching, worksheet, questions: lesson.questions };', expect: W(5) },
  { name: 'a child is sent the checks', file: VIEW, from: 'return { title: lesson.title, teaching, worksheet };', to: 'return { title: lesson.title, teaching, worksheet, checks: lesson.checks };', expect: W(5) },
  { name: 'a family row is sent with its placeholders', file: VIEW, from: 'prompt: fill(family.prompt, row.values)', to: 'prompt: family.prompt', expect: W(5) },
  { name: 'the table is not on the list of tables that must name their child', file: 'api/src/scope.js', from: "'child_lesson', 'child_library_lesson',", to: "'child_lesson',", expect: W(6) },
  ...['child_library_lesson_released_only', 'child_library_lesson_back_released_only', 'child_library_lesson_owner_fixed', 'child_library_lesson_keep_history']
    .map((name) => ({ name: `the database rule ${name}`, file: MIGRATION, from: trigger(name), to: '', expect: W(3) })),
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-worksheet-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['child lesson', TESTS]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n${control.text.slice(-1500)}`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = typeof r.from === 'string' ? original.split(r.from).length - 1 : (original.match(new RegExp(r.from.source, 'g')) ?? []).length;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, r.to));
    const result = run(r.run ?? TESTS);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) report(result.text.slice(-1200));
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 1 control passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
