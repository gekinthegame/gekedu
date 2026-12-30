// Checks one lesson version's folder against the lesson format (docs/LESSON_FORMAT_SPEC.md).
// Read-only. The rules run in tiers; a later tier runs only when every earlier tier found nothing.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFolder, fileProblem, identityOf, MAX_FILES } from './folder.mjs';
import { parseHtml } from './html.mjs';
import { itemsOf } from './draws.mjs';
import { isObject } from './shapes.mjs';
import { SHAPE_RULES, TEST_EXEMPTION } from './rules-shape.mjs';
import { MEANING_RULES, ANSWER_RULES } from './rules-meaning.mjs';
import { checkStories } from './stories.mjs';
import { PRINT_RULES } from './print.mjs';

/** Names this set of rules. It changes whenever a rule changes what is accepted, so a draft accepted earlier is checked again. */
export const CHECKER = 'gek-lesson-check/5';
/**
 * The fingerprint (SHA-256) of site/js/print-rules.js as CHECKER knows it. That file is what a
 * print page may hold, shared with the print screen; it is part of this set of rules. A test fails
 * when the file no longer has this fingerprint: raise CHECKER, then put the new fingerprint here.
 */
export const PRINT_RULES_SHA256 = '86c1270c0c500bd07443028ce5e251c48c77e37ed33ef5f3ab28c2bf24de2a37';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The standards files, in the order they are read: the retained Grade 2 list (standards.json) first,
 * then each `<subject>-standards.json` in the folders grade-k and grade-1 to grade-5 beside it, by folder
 * name and then file name. A folder or file with any other name, such as a backup, is not read.
 */
export function standardsFiles(dir = path.join(ROOT, 'inputs', 'standards')) {
  const files = [path.join(dir, 'standards.json')];
  const grades = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && /^grade-(k|[1-5])$/.test(e.name)).map((e) => e.name).sort();
  for (const grade of grades) {
    const subjects = readdirSync(path.join(dir, grade), { withFileTypes: true }).filter((e) => e.isFile() && /^[a-z]+(-[a-z]+)*-standards\.json$/.test(e.name));
    for (const name of subjects.map((e) => e.name).sort()) files.push(path.join(dir, grade, name));
  }
  return files;
}

/** One standards row as text that is the same whatever order its fields were written in. */
export const rowText = (row) => JSON.stringify(Object.fromEntries(Object.entries(row).sort(([a], [b]) => (a < b ? -1 : 1))));

/**
 * The standards a lesson may name, by key. With no file named, every file of standardsFiles() is read.
 * A key shared by two files, such as a K-12 proficiency code, must be the same row in both: the row read
 * first is kept, and a different definition of the same key stops the load, naming both files.
 */
export function loadStandards(file) {
  const all = new Map();
  const from = new Map();
  for (const one of file ? [file] : standardsFiles()) {
    for (const s of JSON.parse(readFileSync(one, 'utf8'))) {
      if (!all.has(s.key)) { all.set(s.key, s); from.set(s.key, one); }
      else if (rowText(all.get(s.key)) !== rowText(s)) throw new Error(`the standard ${s.key} is defined differently in ${from.get(s.key)} and ${one}`);
    }
  }
  return all;
}

function folderFiles(ctx, bad) {
  if (ctx.missing) { bad('this is not a folder'); return; }
  if (ctx.entries.length > MAX_FILES) bad(`the folder holds ${ctx.entries.length} files; a lesson version holds at most ${MAX_FILES}`);
  for (const entry of ctx.entries) {
    const why = fileProblem(entry);
    if (why) bad(`${entry.rel}: ${why}`);
  }
  for (const name of ['lesson.json', 'key.json']) if (!ctx.entries.some((e) => e.rel === name)) bad(`there is no ${name}`);
}

function jsonFiles(ctx, bad) {
  for (const name of ['lesson', 'key']) {
    let value = null;
    try { value = JSON.parse(ctx.files.get(`${name}.json`).toString('utf8')); } catch { value = null; }
    if (isObject(value)) ctx[name] = value;
    else bad(`${name}.json: is not a JSON object`);
  }
}

/** One entry on one line: the removal check takes a line out and expects a test to fail. */
export const FILE_RULES = [
  ['folder-files', folderFiles],
];
export const JSON_RULES = [
  ['json-files', jsonFiles],
];

// The story checks need expanded family rows. Run them before the common
// duplicate check so a repeated assessment task names the protected draw.
function prepareItems(ctx, report) {
  ctx.items = itemsOf(ctx.lesson);
  if (ctx.lesson.format === 2) checkStories(ctx, report);
}

/** What each tier may rely on is built just before it runs. */
const TIERS = [
  { rules: FILE_RULES, before: () => {} },
  { rules: JSON_RULES, before: () => {} },
  { rules: SHAPE_RULES, before: () => {} },
  { rules: MEANING_RULES, before: prepareItems },
  { rules: ANSWER_RULES, before: () => {} },
  { rules: PRINT_RULES, before: (ctx) => { ctx.pages = pagesOf(ctx); } },
];
export const ALL_RULES = TIERS.flatMap((tier) => tier.rules);

function pagesOf({ lesson, files }) {
  const listed = [...lesson.print.student.map((rel) => [rel, 'student']), [lesson.print.guide, 'guide']];
  return listed.filter(([rel]) => files.has(rel)).map(([rel, kind]) => ({ rel, kind, root: parseHtml(files.get(rel).toString('utf8')) }));
}

function notesOf(ctx) {
  const notes = [...(ctx.storyNotes ?? [])];
  if (ctx.lesson.themeExempt === TEST_EXEMPTION) notes.push('This is a TEST lesson (themeExempt). The application will refuse to import it.');
  if (ctx.lesson.game !== null && !ctx.options.bundle) notes.push('The game bundle itself was not looked at: its item types and roles are the copies written in lesson.json. Give --bundle <folder> to hold them to the real manifest.');
  return notes;
}

/**
 * @param {string} dir the folder of one lesson version
 * @param {{ standards?: Map<string, object>, bundle?: string, baseline?: string, voicePack?: string, draftUnheard?: boolean, release?: boolean }} [options]
 * @returns {{ problems: { rule: string, message: string }[], notes: string[], identity: string|null,
 *   lesson?: object, key?: object, items?: Map<string, object>, pages?: object[], audio?: object, clipsPending?: boolean }} `identity` and the
 *   read lesson are given only when there are no problems
 */
export function checkLesson(dir, options = {}) {
  const ctx = { dir, options, ...readFolder(dir), standards: options.standards ?? loadStandards() };
  const problems = [];
  for (const tier of TIERS) {
    tier.before(ctx, (rule, message) => problems.push({ rule, message }));
    if (problems.length) return { problems, notes: [], identity: null };
    for (const [rule, run] of tier.rules) run(ctx, (message) => problems.push({ rule, message }));
    if (problems.length > 0) return { problems, notes: [], identity: null };
  }
  const result = { problems, notes: notesOf(ctx), identity: identityOf(ctx.files), lesson: ctx.lesson, key: ctx.key, items: ctx.items, pages: ctx.pages };
  return ctx.audio ? { ...result, audio: ctx.audio, clipsPending: ctx.audio.clipsPending } : result;
}
