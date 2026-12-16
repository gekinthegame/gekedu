// Each safeguard of lesson format part L3 (slices L3a and L3b) is taken out of a scratch copy in turn; a named test
// must then fail (docs/LESSON_FORMAT_L3.md, checks W9 and A13). The removals from the child's page are run in real Chrome. First the tests are run on the unchanged
// copy and must pass. The repository itself is never changed.
//
//   node tests/worksheet-removals.mjs [--only <words in the names, separated by |>]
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
const WORK_TESTS = ['--test', 'tests/unit/worksheet-work.test.mjs'];
const WORK = 'api/src/worksheet-work.js';
const WORK_MIGRATION = 'api/migrations/0010_worksheet_work.sql';
const SCREENS = ['tests/browser/worksheet-two-screens.e2e.mjs'];
const LEAVE_TESTS = ['tests/browser/worksheet-leave.e2e.mjs'];
const LEAVE = 'site/js/worksheet-leave.js';
const SAVE = 'site/js/worksheet-save.js';
const PAGE = 'site/js/worksheet.js';
const step = (finding) => new RegExp(`FAIL .*${finding}`);
const A = (n) => new RegExp(`✖ A${n}[:,]`);
const W = (n) => new RegExp(`✖ W${n}[:,]`);
const trigger = (name) => new RegExp(`CREATE TRIGGER ${name}\\b[\\s\\S]*?END;\\n`);

/** This script's report goes to the terminal, one line at a time. */
const report = (line) => process.stdout.write(`${line}\n`);

const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt === -1 ? null : new RegExp(process.argv[onlyAt + 1]);
const ALL = [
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
  // Slice L3b: a child's drafts and tries (checks A1 to A8).
  { name: 'something that is not an answer is stored as a try', file: WORK, from: "if (!out.ok) throw new HttpError(422, 'invalid_answer');", to: '', run: WORK_TESTS, expect: A(2) },
  { name: 'a question that is not on the worksheet can be answered', file: WORK, from: ' || !questions.has(body.questionId)) throw', to: ') throw', run: WORK_TESTS, expect: A(2) },
  { name: 'every box is named as wrong', file: WORK, from: 'Object.keys(out.fields).filter((field) => !out.fields[field])', to: 'Object.keys(out.fields)', run: WORK_TESTS, expect: A(1) },
  { name: 'the same try id may carry another answer', file: WORK, from: ' || t.answer !== canonical(answer)) throw', to: ') throw', run: WORK_TESTS, expect: A(3) },
  { name: 'a press sent again is not looked for before the lesson is', file: WORK, from: 'if (already) return sameTry(already);', to: '', run: WORK_TESTS, expect: A(6) },
  { name: 'one more try than the limit is kept', file: WORK, from: 'row.lesson_id, row.version, id, MAX_TRIES);', to: 'row.lesson_id, row.version, id, MAX_TRIES + 1);', run: WORK_TESTS, expect: A(3) },
  { name: 'a try is attempted without the marking rules', file: WORK, from: "if (!c.env.lessonMarking) throw new HttpError(409, 'answering_unavailable');", to: '', run: WORK_TESTS, expect: A(7) },
  { name: 'a draft is saved on top of any revision', file: WORK, from: 'AND question_id = ? AND revision = ? AND ? > 0`', to: 'AND question_id = ? AND ? >= 0 AND ? > 0`', run: WORK_TESTS, expect: A(4) },
  { name: 'a save that did not land says it did', file: WORK, from: 'if (now && now.revision === base + 1 && now.value === text) return', to: 'if (now) return', run: WORK_TESTS, expect: A(4) },
  { name: 'a draft of any size is kept', file: WORK, from: ' || text.length > MAX_DRAFT', to: '', run: WORK_TESTS, expect: A(4) },
  { name: 'a first save replaces a draft that is already there', file: WORK, from: 'WHERE ? = 0 ON CONFLICT (child_id, lesson_id, version, question_id) DO NOTHING`', to: 'WHERE ? = 0 ON CONFLICT (child_id, lesson_id, version, question_id) DO UPDATE SET value = excluded.value, revision = worksheet_draft.revision + 1`', run: WORK_TESTS, expect: A(4) },
  { name: 'a page is told answers can be taken when they cannot', file: CHILD, from: 'canAnswer: Boolean(c.env.lessonMarking)', to: 'canAnswer: true', run: WORK_TESTS, expect: A(7) },
  { name: 'the work routes of parent and child are swapped', file: 'api/src/app.js', from: 'registerWorksheetWork({ route, PARENT, STUDENT });', to: 'registerWorksheetWork({ route, PARENT: STUDENT, STUDENT: PARENT });', run: WORK_TESTS, expect: /✖ A/ },
  { name: 'the work tables are not on the list of tables that must name their child', file: 'api/src/scope.js', from: " 'worksheet_try', 'worksheet_draft',", to: '', run: WORK_TESTS, expect: A(8) },
  { name: 'clearing leaves no mark on a question that had no draft', file: WORK, from: /\n    \.\.\.ids\.map\(\(id\) => c\.q\.stmt\([\s\S]*?id, c\.now\)\),/, to: '', run: WORK_TESTS, expect: A(5) },
  // The child's page, in real Chrome with two screens (check A15; audit findings L3b-R1 to L3b-R4).
  { name: 'the same removal, seen from two screens', file: WORK, from: /\n    \.\.\.ids\.map\(\(id\) => c\.q\.stmt\([\s\S]*?id, c\.now\)\),/, to: '', run: SCREENS, expect: step('L3b-R2') },
  { name: 'a refused save is sent again on top of what the server holds', file: SAVE, from: 'refusedAt.set(id, err.data?.revision ?? 0);\n        otherScreen(id);', to: 'revision.set(id, err.data?.revision ?? 0);', run: SCREENS, expect: step('L3b-R') },
  { name: 'a save with no reply is not sent again before newer typing', file: SAVE, from: 'if (before !== undefined && written(before) !== written(value)) await post(id, before);', to: '', run: SCREENS, expect: step('a lost reply') },
  { name: 'the boxes are emptied only the first time the answers are cleared', file: PAGE, from: 'page.resets.forEach((reset) => reset());', to: 'page.resets.splice(0).forEach((reset) => reset());', run: SCREENS, expect: step('L3b-R3') },
  { name: 'a cleared question keeps its old boxes on the screen', file: PAGE, from: 'controls.replaceWith(made);\n    controls = made;', to: 'controls.replaceWith(made);', run: SCREENS, expect: step('L3b-R3') },
  { name: 'a late "Use the other one" is used whatever the child did meanwhile', file: PAGE, from: 'if (turn !== chosenAt) return;', to: '', run: SCREENS, expect: step('L3b-R5') },
  { name: 'typing is not counted as something the child did to the question', file: PAGE, from: "const changed = () => { turn += 1; say('', '');", to: "const changed = () => { say('', '');", run: SCREENS, expect: step('after the child typed again.*L3b-R5') },
  { name: 'a clearing is not counted as something the child did to the question', file: PAGE, from: 'page.resets.push(() => { turn += 1; fill(emptyDraft(q));', to: 'page.resets.push(() => { fill(emptyDraft(q));', run: SCREENS, expect: step('after the child cleared.*L3b-R5') },
  { name: 'keeping this screen\'s answer is not counted as a choice', file: PAGE, from: 'async () => { turn += 1; choice.hidden = true; await page.saver.keepMine(q.id, draft); }', to: 'async () => { choice.hidden = true; await page.saver.keepMine(q.id, draft); }', run: SCREENS, expect: step('after the child cleared.*L3b-R5') },
  { name: 'a late verdict is shown whatever the boxes hold now', file: PAGE, from: 'if (!now.answer || !sameValue(now.answer, sent.answer)) return;', to: '', run: SCREENS, expect: step('L3b-R4') },
  // Leaving a worksheet that is not saved (check A16; audit findings SITE-MATH-2 and SITE-MATH-3).
  { name: 'a second Back leaves unsaved answers', file: LEAVE, from: 'if (saver.unsaved()) openBeside(button);', to: 'if (saver.unsaved() && !button.dataset.told) { button.dataset.told = 1; openBeside(button); }', run: LEAVE_TESTS, expect: step('#worksheet-back: Back never') },
  { name: 'the message stands at the top whichever Back was pressed', file: LEAVE, from: 'button.parentElement.after(panel);', to: "document.querySelector('#worksheet-back').parentElement.after(panel);", run: LEAVE_TESTS, expect: step('#worksheet-back-end: Back never') },
  { name: 'the message is not brought into view', file: LEAVE, from: "    panel.scrollIntoView({ block: panel.offsetHeight > window.innerHeight ? 'start' : 'center' });\n", to: '', run: LEAVE_TESTS, expect: step('the message and its buttons can be seen') },
  { name: 'a button whose message was closed meanwhile is never given back', file: 'site/js/ui.js', from: 'if (button) button.disabled = false;', to: 'if (button && button.isConnected) button.disabled = false;', run: LEAVE_TESTS, expect: step('an answer changed while') },
  { name: 'a new edit leaves the message open', file: PAGE, from: 'page.exit.edited(); ', to: '', run: LEAVE_TESTS, expect: step('a new edit closes') },
  { name: 'the message does not follow what becomes of the save', file: LEAVE, from: "if (pressed && name !== 'saving') draw();", to: '', run: LEAVE_TESTS, expect: step('"Try saving again" says') },
  { name: 'the focus does not go on to what comes next', file: LEAVE, from: 'if (pressed) (saver.unsaved() ? note : pressed).focus();', to: '', run: LEAVE_TESTS, expect: step('"Try saving again" says') },
  ...[['worksheet_try_open_only', 6], ['worksheet_try_no_update', 3], ['worksheet_try_no_delete', 3], ['worksheet_draft_forward', 4], ['worksheet_draft_keep', 4]]
    .map(([name, n]) => ({ name: `the database rule ${name}`, file: WORK_MIGRATION, from: trigger(name), to: '', run: WORK_TESTS, expect: A(n) })),
];

const REMOVALS = ONLY ? ALL.filter((r) => ONLY.test(r.name)) : ALL;
const CONTROLS = [['child lesson', TESTS], ['worksheet work', WORK_TESTS], ['two-screens browser', SCREENS], ['leaving browser', LEAVE_TESTS]]
  .filter(([, args]) => REMOVALS.some((r) => (r.run ?? TESTS) === args));

const dir = mkdtempSync(path.join(tmpdir(), 'gek-worksheet-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of CONTROLS) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n---- the whole output of that run ----\n${control.text}\n---- end ----`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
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
    // The whole output, not its tail: the first error of a failed run is what says why (L3b-T3, docs/CLAUDE_0475_L3B_REAUDIT.md).
    if (!noticed) report(`---- the whole output of that run ----\n${result.text}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals${ONLY ? ` chosen, of ${ALL.length},` : ''} were noticed; ${CONTROLS.length} control(s) passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
