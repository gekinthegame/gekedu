#!/usr/bin/env node
// Prints the reading sheet of one lesson version (docs/LESSON_FORMAT.md F10). The folder must pass
// the checker first; the sheet of a folder that does not is not printed.
//
//   node tools/lesson-sheet.mjs <lesson folder> [--bundle <game bundle folder>]
import path from 'node:path';
import { checkLesson, loadStandards } from './lesson/check.mjs';
import { readingSheet } from './lesson/sheet.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--bundle');
const bundle = at >= 0 ? args.splice(at, 2)[1] : null;
if (args.length !== 1 || (at >= 0 && !bundle)) { console.error('Use: node tools/lesson-sheet.mjs <lesson folder> [--bundle <game bundle folder>]'); process.exit(2); }
const standards = loadStandards();
const read = checkLesson(path.resolve(args[0]), { standards, ...(bundle ? { bundle: path.resolve(bundle) } : {}) });
if (read.problems.length > 0) {
  for (const { rule, message } of read.problems) console.error(`PROBLEM [${rule}]: ${message}`);
  console.error('\nThe checker refuses this folder, so there is no reading sheet for it.');
  process.exit(1);
}
process.stdout.write(readingSheet(read, standards.get(read.lesson.standard)));
