// Each safeguard of lesson format part L4b (the parent's curriculum view) is taken out of a scratch
// copy in turn; a named test must then fail (docs/LESSON_FORMAT_L4.md, check C11). The removals
// from the page are run in real Chrome. First the tests are run on the unchanged copy and must
// pass. The repository itself is never changed.
//
//   node tests/curriculum-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_TESTS = ['--test', 'tests/unit/curriculum.test.mjs'];
const ROUTE_TESTS = ['--test', 'tests/api/families.test.mjs'];
const CHROME_TESTS = ['tests/browser/curriculum.e2e.mjs'];
const SERVER = 'api/src/curriculum.js';
const PAGE = 'site/js/curriculum.js';
const C = (...n) => new RegExp(`✖ C(${n.join('|')})[:,]`);
const step = (...n) => new RegExp(`FAIL .*\\bC(${n.join('|')})\\b`);
const server = (name, from, to, ...n) => ({ name, file: SERVER, from, to, run: SERVER_TESTS, expect: C(...n) });
const chrome = (name, from, to, ...n) => ({ name, file: PAGE, from, to, run: CHROME_TESTS, expect: step(...n) });

/** This script's report goes to the terminal, one line at a time. */
const report = (line) => process.stdout.write(`${line}\n`);

const TRIES = 'FROM worksheet_try t WHERE t.family_id = @family AND t.child_id = cl.child_id AND t.lesson_id = cl.lesson_id AND t.version = cl.version) AS tried';
const REMOVALS = [
  server('a draft is listed', "`l.state = 'released'${", "`l.state IN ('released', 'draft')${", 1),
  server('a test lesson is listed wherever the server runs', "c.config.allowTestPacks ? '' : ' AND l.test_lesson = 0'", "c.config.allowTestPacks ? '' : ''", 1),
  server('a withdrawn version is listed for every family', "OR (l.state = 'withdrawn' AND EXISTS (SELECT 1 FROM child_library_lesson cl WHERE cl.family_id = @family AND cl.lesson_id = l.lesson_id AND cl.version = l.version))", "OR l.state = 'withdrawn'", 1, 13),
  server('a withdrawn version a child was given is dropped', "OR (l.state = 'withdrawn' AND EXISTS", "OR (l.state = 'no such state' AND EXISTS", 1),
  server('the lessons come in the order the database holds them', 'lessons: lessons.sort(inOrder)', 'lessons', 1, 2),
  server('the map is left out of the order', "const ORDER = ['grade', 'subject', 'map', 'position', 'lessonId'];", "const ORDER = ['grade', 'subject', 'position', 'lessonId'];", 2),
  server('the grade is left out of the order', "const ORDER = ['grade', 'subject', 'map', 'position', 'lessonId'];", "const ORDER = ['subject', 'map', 'position', 'lessonId'];", 2),
  server('the subject is left out of the order', "const ORDER = ['grade', 'subject', 'map', 'position', 'lessonId'];", "const ORDER = ['grade', 'map', 'position', 'lessonId'];", 2),
  server('lessons at one place stand in no fixed order', "const ORDER = ['grade', 'subject', 'map', 'position', 'lessonId'];", "const ORDER = ['grade', 'subject', 'map', 'position'];", 2),
  server('of two versions at one place the older is first', 'return b.version - a.version;', 'return a.version - b.version;', 1),
  server('the place comes from the first lesson read, not each lesson\'s own file', 'places.set(row.sha256, place);', "places.set('one for all', place);\n  }\n  if (places.has('one for all')) {\n    return places.get('one for all');", 2, 3),
  server('the question count leaves out all but the first section', 'questions: sections.reduce((sum, section) => sum + section.length, 0),', 'questions: sections[0].length,', 3),
  server('what a lesson builds on is left out', 'prerequisites: [...lesson.prerequisites],', 'prerequisites: [],', 3),
  server('every try is counted, not every question tried', `(SELECT COUNT(DISTINCT t.question_id) ${TRIES}`, `(SELECT COUNT(*) ${TRIES}`, 4),
  server('tries are counted across every version of the lesson', `t.lesson_id = cl.lesson_id AND t.version = cl.version) AS tried`, 't.lesson_id = cl.lesson_id) AS tried', 4),
  server('tries are counted across the children of the family', '(SELECT COUNT(DISTINCT t.question_id) FROM worksheet_try t WHERE t.family_id = @family AND t.child_id = cl.child_id AND', '(SELECT COUNT(DISTINCT t.question_id) FROM worksheet_try t WHERE t.family_id = @family AND', 4),
  server('a saved draft does not move the time last worked', 'Math.max(g.last_try ?? 0, g.last_draft ?? 0)', 'g.last_try', 4),
  server('a try does not move the time last worked', 'Math.max(g.last_try ?? 0, g.last_draft ?? 0)', 'g.last_draft', 4),
  server('a child who has done nothing is given a time last worked', 'g.last_try === null && g.last_draft === null ? null : ', '', 4),
  server('a child\'s rows are put under every version of the lesson', "const key = `${g.version} ${g.lesson_id}`;", 'const key = g.lesson_id;\n    if (!givenTo.has(`1 ${key}`)) givenTo.set(`1 ${key}`, []);\n    if (!givenTo.has(`2 ${key}`)) givenTo.set(`2 ${key}`, []);\n    givenTo.get(`${g.version === 1 ? 2 : 1} ${key}`).push(g);', 4),
  server('the rows of every family are read', 'FROM child_library_lesson cl WHERE cl.family_id = @family ORDER BY cl.child_id', "FROM child_library_lesson cl WHERE @family <> '' ORDER BY cl.child_id", 5),
  server('the children of every family are listed', 'FROM child WHERE family_id = @family ORDER BY created_at, rowid', "FROM child WHERE @family <> '' ORDER BY created_at, rowid", 5),
  server('the identity of the files is left out, so nothing could be given from the view', 'sha256: row.sha256, title: row.title,', 'title: row.title,', 4),
  server('a lesson whose file is gone stops the whole view', 'if (!file) return null;', "if (!file) throw new Error('no file');", 13),
  server('a file that is not JSON stops the whole view', '} catch { return null; }', "} catch { throw new Error('not JSON'); }", 13),
  server('a file of the wrong shape is placed all the same', 'if (!shaped) return null;', '', 13),
  server('a place that is not a number is accepted', '&& whole(lesson.map) && whole(lesson.position)', '&& whole(lesson.map)', 13),
  server('prerequisites of any kind are accepted', "&& Array.isArray(lesson.prerequisites) && lesson.prerequisites.every((code) => typeof code === 'string');", ';', 13),
  server('a lesson left out is not counted', 'if (!place) { unavailable += 1; continue; }', 'if (!place) continue;', 13),
  { name: 'a child may ask for the curriculum', file: 'api/src/app.js', from: 'registerCurriculum({ route, PARENT });', to: 'registerCurriculum({ route, PARENT: STUDENT });', run: SERVER_TESTS, expect: C(1, 5) },
  { name: 'the curriculum route is open to parents and children', file: 'api/src/app.js', from: 'registerCurriculum({ route, PARENT });', to: "registerCurriculum({ route, PARENT: ['parent', 'student'] });", run: ROUTE_TESTS, expect: /✖ X1[:,]/ },

  chrome('the map is not part of a group, so every lesson of a subject stands in one list', 'last.subject === lesson.subject && last.map === lesson.map) last.lessons.push(lesson);', 'last.subject === lesson.subject) last.lessons.push(lesson);', 7),
  chrome('a gap in the places is not said', "if (gap || parts.length === 0) parts.push(gap, h('ul', { class: 'list curriculum-lessons' }));", "if (parts.length === 0) parts.push(null, h('ul', { class: 'list curriculum-lessons' }));", 7),
  chrome('the gap line gives a reason it cannot know', 'from === to ? `Lesson ${from} is not available.`', 'from === to ? `Lesson ${from} is not released yet.`', 7),
  chrome('a lesson\'s place is not shown', 'h(\'strong\', {}, `Lesson ${lesson.position}: ${lesson.title}`)', "h('strong', {}, lesson.title)", 7),
  chrome('what a lesson builds on is not shown', '    buildsOn(lesson, lessons),\n', '', 7),
  chrome('a withdrawn lesson is named as what a lesson builds on', 'other.standard === code && !other.withdrawn', 'other.standard === code', 7),
  chrome('Print from a row opens the lesson instead', "h('button', { class: 'plain small curriculum-print', 'aria-label': `Print ${named(lesson)}`, onclick: print(lesson) }, 'Print')", "h('button', { class: 'plain small curriculum-print', 'aria-label': `Print ${named(lesson)}`, onclick: open(lesson) }, 'Print')", 8),
  chrome('a row has no Print', "\n        h('button', { class: 'plain small curriculum-print', 'aria-label': `Print ${named(lesson)}`, onclick: print(lesson) }, 'Print'))),", ')),', 7, 8),
  chrome('a child not given a lesson has no line', "h('div', { class: 'curriculum-child muted', 'data-child': child.id, 'data-state': 'none' }, `${child.displayName}: not given.`)", 'null', 7, 9),
  chrome('the tried count is left out of a child\'s line', 'const tried = `${row.tried} of ${count(lesson.questions, \'question\', \'questions\')} tried`;', "const tried = 'started';", 10),
  chrome('when the child last worked is left out', 'return row.lastWorkedAt === null ? tried : `${tried}, last worked ${when(row.lastWorkedAt)}`;', 'return tried;', 10),
  chrome('See their work opens the first child\'s work', 'onclick: (e) => seeWork(e.currentTarget, child, lesson) }', 'onclick: (e) => seeWork(e.currentTarget, children[0], lesson) }', 10),
  chrome('a withdrawn lesson keeps Read and Print', "lesson.withdrawn ? h('span', { class: 'muted curriculum-withdrawn' }, 'Withdrawn by GEK') : h('span', {},", "lesson.withdrawn === 'never' ? h('span', { class: 'muted curriculum-withdrawn' }, 'Withdrawn by GEK') : h('span', {},", 7, 10),
  chrome('a withdrawn lesson is shown as one the child still has', "const state = lesson.withdrawn ? 'withdrawn' : row.state;", 'const state = row.state;', 7, 10),
  chrome('the page does not say that lessons could not be read', "unavailable ? h('p', { class: 'muted', id: 'curriculum-unavailable' }", "unavailable < 0 ? h('p', { class: 'muted', id: 'curriculum-unavailable' }", 13),
  chrome('"None yet." is said whatever the reply holds', "lessons.length === 0 ? h('p', { class: 'muted', id: 'no-lesson-library' }, 'None yet.') : null,", "h('p', { class: 'muted', id: 'no-lesson-library' }, 'None yet.'),", 13, 16),
  chrome('a lesson that is gone says nothing when opened', "error.textContent = 'That lesson cannot be opened now; GEK may have withdrawn it. Reload this page to see the curriculum as it is now.';", '', 14),
  chrome('the buttons have no names of their own', "'aria-label': `Read ${named(lesson)}`, ", '', 15),
  chrome('a failed request takes the whole screen away', '    return failedCard(render, err);\n', '    throw err;\n', 16),
  chrome('a failed request is shown as an empty curriculum', '    return failedCard(render, err);\n', '    reply = { children: [], lessons: [], unavailable: 0 };\n', 16),
  chrome('the failed card has no way to try again', "h('p', {}, h('button', { class: 'plain', id: 'curriculum-again', onclick: (e) => act(e.currentTarget, error, () => render()) }, 'Try again'))", 'null', 16),
  { name: 'a long title pushes the row wider than a phone', file: 'site/style.css', from: 'ul.curriculum-lessons li { display: block; }', to: 'ul.curriculum-lessons li { display: block; white-space: nowrap; }', run: CHROME_TESTS, expect: step(15) },
  { name: 'a late reply is used after the sign-in changed in another tab', file: 'site/js/api.js', from: '    stillWanted();\n    sameSignIn();\n', to: '', run: CHROME_TESTS, expect: step(17) },
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-curriculum-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['curriculum route', SERVER_TESTS], ['written route list', ROUTE_TESTS], ['curriculum browser', CHROME_TESTS]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n---- the whole output of that run ----\n${control.text}\n---- end ----`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = original.split(r.from).length - 1;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const result = run(r.run);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    // The whole output, not its tail: the first error of a failed run is what says why.
    if (!noticed) report(`---- the whole output of that run ----\n${result.text}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 3 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
