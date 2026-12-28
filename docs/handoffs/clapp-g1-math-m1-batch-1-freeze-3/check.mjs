// Checks a staged Grade 1 lesson with the staged grade-1 standards merged in memory (Chad's method, room #3555; copied from claude-gk-math-m1-batch-1-freeze-2).
//   node check.mjs <lesson v1 folder> <standards.json to merge> [--bundle <folder>]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { checkLesson, loadStandards, rowText } from '../../../tools/lesson/check.mjs';
import { summaryOf } from '../../../tools/lesson/sheet.mjs';

const [dir, extra] = process.argv.slice(2);
const at = process.argv.indexOf('--bundle');
const standards = loadStandards();
for (const row of JSON.parse(readFileSync(path.resolve(extra), 'utf8'))) {
  if (standards.has(row.key) && rowText(standards.get(row.key)) !== rowText(row)) throw new Error(`${row.key} is defined differently`);
  standards.set(row.key, row);
}
const read = checkLesson(path.resolve(dir), { standards, ...(at >= 0 ? { bundle: path.resolve(process.argv[at + 1]) } : {}) });
for (const { rule, message } of read.problems) console.log(`PROBLEM [${rule}]: ${message}`);
if (read.problems.length) process.exit(1);
console.log(`OK: lesson ${read.lesson.lessonId} version ${read.lesson.version}, "${read.lesson.title}".`);
for (const line of summaryOf(read)) console.log(`  ${line}`);
for (const note of read.notes) console.log(`note: ${note}`);
console.log(`folder identity (SHA-256): ${read.identity}`);
