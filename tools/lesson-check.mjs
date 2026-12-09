#!/usr/bin/env node
// Checks one lesson version's folder against the lesson format (docs/LESSON_FORMAT_SPEC.md). Read-only.
//
//   node tools/lesson-check.mjs <lesson folder> [--bundle <game bundle folder>]
import path from 'node:path';
import { checkLesson } from './lesson/check.mjs';
import { summaryOf } from './lesson/sheet.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--bundle');
const bundle = at >= 0 ? args.splice(at, 2)[1] : null;
if (args.length !== 1 || (at >= 0 && !bundle)) { console.error('Use: node tools/lesson-check.mjs <lesson folder> [--bundle <game bundle folder>]'); process.exit(2); }

const read = checkLesson(path.resolve(args[0]), bundle ? { bundle: path.resolve(bundle) } : {});
if (read.problems.length > 0) {
  for (const { rule, message } of read.problems) console.error(`PROBLEM [${rule}]: ${message}`);
  console.error(`\n${read.problems.length} problem(s). This folder is not a valid lesson version.`);
  process.exit(1);
}
console.log(`OK: lesson ${read.lesson.lessonId} version ${read.lesson.version}, "${read.lesson.title}".`);
for (const line of summaryOf(read)) console.log(`  ${line}`);
for (const note of read.notes) console.log(`note: ${note}`);
console.log(`folder identity (SHA-256): ${read.identity}`);
console.log('This checks shape and parity only. It is not a release, and it cannot tell whether the lesson teaches well: read the sheet (npm run lesson:sheet).');
