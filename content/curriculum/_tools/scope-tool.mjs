#!/usr/bin/env node
// Checks a subject's scope-and-sequence source and writes its docs page.
//
//   node content/curriculum/_tools/scope-tool.mjs content/curriculum/grade-2/ela-scope.json [--check] [--inputs <folder>]
//
// The source is checked against the standards inputs, the theme kits in assets/themes and the game styles
// in TWENTY_FIVE_GAMES_CATALOG.md. Grade 2 reads the retained inputs/standards/standards.json and kinds.json.
// Any other grade from kindergarten (grade 0) to 5 reads its subject's own two files,
// inputs/standards/grade-<k or 1 to 5>/<subject>-standards.json and <subject>-kinds.json. --inputs names
// another folder that holds inputs/standards, such as a handoff's candidate folder.
// Problems are listed and the exit code is 1. With no problems the page is written to
// docs/GRADE_<grade>_<SUBJECT>_SCOPE_AND_SEQUENCE.md, unless --check is given.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { standardsFiles, rowText } from '../../../tools/lesson/check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const GRADES = [0, 1, 2, 3, 4, 5];
/** How a grade is written in a folder name, a skill id and a page name: k for kindergarten. */
const gradeName = (grade) => (grade === 0 ? 'k' : String(grade));

/** The standards rows and kinds for one grade of one subject; null where a file is not there. */
function loadInputs(inputs, grade, subject) {
  const dir = path.join(inputs, 'inputs', 'standards');
  const files = grade === 2
    ? [path.join(dir, 'standards.json'), path.join(dir, 'kinds.json')]
    : [path.join(dir, `grade-${gradeName(grade)}`, `${subject}-standards.json`), path.join(dir, `grade-${gradeName(grade)}`, `${subject}-kinds.json`)];
  const [rows, kinds] = files.map((file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null));
  return { rows, kinds, files };
}

/**
 * The rows of one grade's standards file must be this subject's own, each key once, each taught row with one
 * of the three kinds, the same in the row and in the kinds file. The retained Grade 2 file holds every
 * subject and its rows are history, so only its kinds are compared.
 */
function checkRows(source, rows, kinds, problems) {
  const seen = new Set();
  for (const r of rows) {
    if (source.grade !== 2) {
      if (r.subject !== source.subject) problems.push(`${r.key}: this row's subject is ${r.subject}, in the ${source.subject} standards file`);
      if (r.key !== `${r.subject}/${r.code}`) problems.push(`${r.key}: the key must be the subject, a slash and the code ${r.code}`);
      if (seen.has(r.key)) problems.push(`${r.key} is in the standards file more than once`);
      seen.add(r.key);
    }
    if (r.subject !== source.subject || r.kind === 'habit') continue;
    if (!Object.hasOwn(KIND_LABEL, r.kind)) problems.push(`${r.key}: kind ${JSON.stringify(r.kind)} is not auto, review or hands-on`);
    if (kinds[r.key] !== r.kind) problems.push(`${r.key}: the kinds file says ${JSON.stringify(kinds[r.key])} and the standards row says ${JSON.stringify(r.kind)}`);
  }
}

/**
 * A key this grade's file shares with another standards file, such as a K-12 proficiency code, must be the
 * same row there: the lesson checker refuses to load two definitions of one key, for every grade at once.
 * The other files are this repository's and, when another folder is given, that folder's.
 */
function checkShared(inputs, own, rows, problems) {
  const mine = new Map(rows.map((r) => [r.key, r]));
  const dirs = [...new Set([ROOT, inputs])].map((root) => path.join(root, 'inputs', 'standards')).filter((dir) => existsSync(dir));
  for (const file of dirs.flatMap((dir) => standardsFiles(dir)).filter((f) => existsSync(f) && path.resolve(f) !== path.resolve(own))) {
    for (const other of JSON.parse(readFileSync(file, 'utf8'))) {
      if (mine.has(other.key) && rowText(mine.get(other.key)) !== rowText(other)) problems.push(`${other.key} is defined differently in ${file}`);
    }
  }
}

/**
 * The codes of this subject's taught standards in every earlier grade whose inputs are there. Grade 2 is
 * always read from this repository, so a candidate folder need not hold a copy of it.
 */
function earlierCodes(inputs, grade, subject) {
  const codes = new Set();
  for (const g of GRADES.filter((n) => n < grade)) {
    for (const r of loadInputs(g === 2 ? ROOT : inputs, g, subject).rows ?? []) if (r.subject === subject && r.kind !== 'habit') codes.add(r.code);
  }
  return codes;
}
const KIND_LABEL = { auto: 'Game lesson', review: 'Parent-reviewed mission', 'hands-on': 'Hands-on mission' };

function loadCatalog() {
  const text = readFileSync(path.join(ROOT, 'TWENTY_FIVE_GAMES_CATALOG.md'), 'utf8');
  return new Map([...text.matchAll(/^\| \*\*(\d+)\*\* \| \*\*([^*]+)\*\*/gm)].map((m) => [Number(m[1]), m[2].trim()]));
}

function loadTheme(theme) {
  const file = path.join(ROOT, 'assets/themes', theme.id, `v${theme.version}`, 'theme.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
}

const lessonsOf = (source) => source.maps.flatMap((m) => m.lessons.map((l) => ({ ...l, map: m.map })));

// A standard is taught by one lesson, or by parts 1..of of one split, in order and in one map.
function checkParts(code, group, problems) {
  if (group.length === 1 && !group[0].part) return;
  const where = group.map((l) => l.id).join(', ');
  if (group.some((l) => !l.part)) return problems.push(`${code} is taught by ${where}; every one must be a numbered part`);
  const of = group[0].part.of;
  const inOrder = group.every((l, i) => l.part.n === i + 1 && l.part.of === of && l.part.focus && l.map === group[0].map);
  if (!inOrder || group.length !== of) problems.push(`${code}: parts in ${where} must be 1 to ${of}, in order, with a focus, in one map`);
}

function checkCoverage(source, taught, problems) {
  const groups = new Map();
  for (const l of lessonsOf(source)) {
    const key = `${source.subject}/${l.code}`;
    if (!taught.has(key)) problems.push(`${l.id}: ${l.code} is not a taught ${source.subject} standard in the inputs`);
    groups.set(key, [...(groups.get(key) || []), l]);
  }
  for (const [key, group] of groups) checkParts(key, group, problems);
  for (const key of taught.keys()) if (!groups.has(key)) problems.push(`${key} is not assigned to any lesson`);
}

function checkOrder(source, earlier, problems) {
  const position = new Map();
  lessonsOf(source).forEach((l, i) => position.set(l.code, i));
  lessonsOf(source).forEach((l, i) => {
    for (const p of l.prereqs) {
      if (!position.has(p)) { if (!earlier.has(p)) problems.push(`${l.id}: prerequisite ${p} is not in this subject's sequence`); }
      else if (position.get(p) >= i) problems.push(`${l.id}: prerequisite ${p} comes later in the sequence`);
    }
  });
}

function checkLessons(source, kinds, catalog, problems) {
  const ids = new Set();
  const g = `g${gradeName(source.grade)}`;
  const skillId = new RegExp(`^${g}\\.${source.subject}\\.[a-z0-9]+\\.[a-z0-9_]+$`);
  for (const m of source.maps) {
    const games = new Set();
    m.lessons.forEach((l, i) => {
      const want = `M${m.map}-L${String(i + 1).padStart(2, '0')}`;
      if (l.id !== want) problems.push(`${l.id}: expected id ${want}`);
      if (ids.has(l.skill)) problems.push(`${l.id}: skill id ${l.skill} is used twice`);
      ids.add(l.skill);
      if (!skillId.test(l.skill)) problems.push(`${l.id}: skill id ${l.skill} does not follow ${g}.<subject>.<strand>.<name>`);
      const kind = kinds[`${source.subject}/${l.code}`];
      if (kind === 'auto' && !catalog.has(l.game)) problems.push(`${l.id}: a game lesson needs a catalog game number`);
      if (kind !== 'auto' && !l.mission) problems.push(`${l.id}: a ${kind} standard needs a mission description`);
      if (l.game && games.has(l.game)) problems.push(`${l.id}: game style #${l.game} is used twice in map ${m.map}`);
      if (l.game) games.add(l.game);
      if (!l.worksheet) problems.push(`${l.id}: missing worksheet title`);
    });
  }
}

/**
 * @param {object} source a subject's scope source
 * @param {{ inputs?: string }} [options] `inputs` is the folder that holds inputs/standards; this repository when not given
 */
export function checkSource(source, options = {}) {
  const inputs = options.inputs ?? ROOT;
  if (!GRADES.includes(source.grade)) return { problems: [`grade must be a whole number from 0 (kindergarten) to 5, found ${JSON.stringify(source.grade)}`], rows: new Map(), kinds: {} };
  const { rows, kinds, files } = loadInputs(inputs, source.grade, source.subject);
  const absent = files.filter((_, i) => [rows, kinds][i] === null);
  if (absent.length) return { problems: absent.map((file) => `standards input not found: ${file}`), rows: new Map(), kinds: {} };
  const taught = new Map(rows.filter((r) => r.subject === source.subject && r.kind !== 'habit').map((r) => [r.key, r]));
  const problems = [];
  checkRows(source, rows, kinds, problems);
  checkShared(inputs, files[0], rows, problems);
  if (source.maps.length !== 4) problems.push(`expected 4 maps, found ${source.maps.length}`);
  const worlds = source.maps.map((m) => m.theme.id);
  if (new Set(worlds).size !== worlds.length) problems.push(`worlds must differ within a subject: ${worlds.join(', ')}`);
  for (const m of source.maps) if (!loadTheme(m.theme)) problems.push(`map ${m.map}: theme ${m.theme.id} v${m.theme.version} not found`);
  checkCoverage(source, taught, problems);
  checkOrder(source, earlierCodes(inputs, source.grade, source.subject), problems);
  checkLessons(source, kinds, loadCatalog(), problems);
  return { problems, rows: taught, kinds };
}

const cell = (s) => String(s).replace(/\|/g, '\\|');

function lessonRow(source, l, rows, kinds, catalog) {
  const key = `${source.subject}/${l.code}`;
  const kind = kinds[key];
  const route = kind === 'auto' ? `#${l.game} ${catalog.get(l.game)} *(candidate)*` : l.mission;
  const prereqs = l.prereqs.length ? l.prereqs.join(', ') : 'None';
  const part = l.part ? ` **Part ${l.part.n} of ${l.part.of}: ${cell(l.part.focus)}.**` : '';
  return `| ${l.id} | \`${l.code}\` (\`${l.skill}\`):${part} ${cell(rows.get(key).text)} | ${prereqs} | ${KIND_LABEL[kind]} | ${cell(route)} | *${cell(l.worksheet)}* |`;
}

export function renderPage(source, rows, kinds) {
  const catalog = loadCatalog();
  const all = lessonsOf(source);
  const count = (k) => all.filter((l) => kinds[`${source.subject}/${l.code}`] === k).length;
  const out = [
    `# Grade ${gradeName(source.grade).toUpperCase()} ${source.subjectName}: four-map scope and sequence (draft)`,
    '',
    `Generated by \`content/curriculum/_tools/scope-tool.mjs\` from \`content/curriculum/grade-${gradeName(source.grade)}/${source.subject}-scope.json\`. Edit the source, not this page.`,
    `Author: \`${source.author}\`. Status: **${source.status}**.`,
    '',
    ...source.intro.map((p) => `${p}\n`),
    `| Lessons | Game lessons | Parent-reviewed missions | Hands-on missions |`,
    `| --- | --- | --- | --- |`,
    `| ${all.length} | ${count('auto')} | ${count('review')} | ${count('hands-on')} |`,
    '',
    '| Map | World (theme kit) | Guide | Focus | Lessons | Accuracy review |',
    '| --- | --- | --- | --- | --- | --- |',
    ...source.maps.map((m) => {
      const t = loadTheme(m.theme);
      return `| ${m.map} (Q${m.quarter}) | ${t.title} (\`${m.theme.id}@v${m.theme.version}\`) | ${m.guide} | ${cell(m.focus)} | ${m.lessons.length} | ${t.requiresAccuracyReview ? '**Required**' : 'Not required'} |`;
    }),
    ''
  ];
  for (const m of source.maps) {
    out.push(`## Map ${m.map}: ${loadTheme(m.theme).title}`, '', m.why, '');
    out.push('| Lesson | Standard and skill | Prerequisites | Kind | Game style or mission | Worksheet lesson |', '| --- | --- | --- | --- | --- | --- |');
    out.push(...m.lessons.map((l) => lessonRow(source, l, rows, kinds, catalog)), '');
  }
  out.push('## Open questions for the parent and the team', '', ...source.openQuestions.map((q, i) => `${i + 1}. ${q}`), '');
  return out.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node content/curriculum/_tools/scope-tool.mjs <scope.json> [--check] [--inputs <folder>]');
    process.exit(2);
  }
  const source = JSON.parse(readFileSync(path.resolve(file), 'utf8'));
  const at = process.argv.indexOf('--inputs');
  if (at >= 0 && !process.argv[at + 1]) {
    console.error('--inputs needs a folder');
    process.exit(2);
  }
  const { problems, rows, kinds } = checkSource(source, at >= 0 ? { inputs: path.resolve(process.argv[at + 1]) } : {});
  if (problems.length) {
    console.error(`${file}: ${problems.length} problem(s)\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    process.exit(1);
  }
  const doc = `docs/GRADE_${gradeName(source.grade).toUpperCase()}_${source.subject.toUpperCase().replace(/-/g, '_')}_SCOPE_AND_SEQUENCE.md`;
  if (!process.argv.includes('--check')) writeFileSync(path.join(ROOT, doc), renderPage(source, rows, kinds));
  console.log(`${file}: ${lessonsOf(source).length} lessons, no problems${process.argv.includes('--check') ? '' : `; wrote ${doc}`}`);
}
