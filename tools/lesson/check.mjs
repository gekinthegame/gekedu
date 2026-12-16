// Checks one lesson version's folder against the lesson format (docs/LESSON_FORMAT_SPEC.md).
// Read-only. The rules run in tiers; a later tier runs only when every earlier tier found nothing.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFolder, fileProblem, identityOf, MAX_FILES } from './folder.mjs';
import { parseHtml } from './html.mjs';
import { itemsOf } from './draws.mjs';
import { isObject } from './shapes.mjs';
import { SHAPE_RULES, TEST_EXEMPTION } from './rules-shape.mjs';
import { MEANING_RULES, ANSWER_RULES } from './rules-meaning.mjs';
import { PRINT_RULES } from './print.mjs';

/** Names this set of rules. It changes whenever a rule changes what is accepted, so a draft accepted earlier is checked again. */
export const CHECKER = 'gek-lesson-check/3';
/**
 * The fingerprint (SHA-256) of site/js/print-rules.js as CHECKER knows it. That file is what a
 * print page may hold, shared with the print screen; it is part of this set of rules. A test fails
 * when the file no longer has this fingerprint: raise CHECKER, then put the new fingerprint here.
 */
export const PRINT_RULES_SHA256 = '86c1270c0c500bd07443028ce5e251c48c77e37ed33ef5f3ab28c2bf24de2a37';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The standards a lesson may name, by key (inputs/standards/standards.json). */
export function loadStandards(file = path.join(ROOT, 'inputs', 'standards', 'standards.json')) {
  return new Map(JSON.parse(readFileSync(file, 'utf8')).map((s) => [s.key, s]));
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

/** What each tier may rely on is built just before it runs. */
const TIERS = [
  { rules: FILE_RULES, before: () => {} },
  { rules: JSON_RULES, before: () => {} },
  { rules: SHAPE_RULES, before: () => {} },
  { rules: MEANING_RULES, before: (ctx) => { ctx.items = itemsOf(ctx.lesson); } },
  { rules: ANSWER_RULES, before: () => {} },
  { rules: PRINT_RULES, before: (ctx) => { ctx.pages = pagesOf(ctx); } },
];
export const ALL_RULES = TIERS.flatMap((tier) => tier.rules);

function pagesOf({ lesson, files }) {
  const listed = [...lesson.print.student.map((rel) => [rel, 'student']), [lesson.print.guide, 'guide']];
  return listed.filter(([rel]) => files.has(rel)).map(([rel, kind]) => ({ rel, kind, root: parseHtml(files.get(rel).toString('utf8')) }));
}

function notesOf(ctx) {
  const notes = [];
  if (ctx.lesson.themeExempt === TEST_EXEMPTION) notes.push('This is a TEST lesson (themeExempt). The application will refuse to import it.');
  if (ctx.lesson.game !== null && !ctx.options.bundle) notes.push('The game bundle itself was not looked at: its item types and roles are the copies written in lesson.json. Give --bundle <folder> to hold them to the real manifest.');
  return notes;
}

/**
 * @param {string} dir the folder of one lesson version
 * @param {{ standards?: Map<string, object>, bundle?: string }} [options]
 * @returns {{ problems: { rule: string, message: string }[], notes: string[], identity: string|null,
 *   lesson?: object, key?: object, items?: Map<string, object>, pages?: object[] }} `identity` and the
 *   read lesson are given only when there are no problems
 */
export function checkLesson(dir, options = {}) {
  const ctx = { dir, options, ...readFolder(dir), standards: options.standards ?? loadStandards() };
  const problems = [];
  for (const tier of TIERS) {
    tier.before(ctx);
    for (const [rule, run] of tier.rules) run(ctx, (message) => problems.push({ rule, message }));
    if (problems.length > 0) return { problems, notes: [], identity: null };
  }
  return { problems, notes: notesOf(ctx), identity: identityOf(ctx.files), lesson: ctx.lesson, key: ctx.key, items: ctx.items, pages: ctx.pages };
}
