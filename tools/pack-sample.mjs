#!/usr/bin/env node
// Prints the questions a lesson file can ask, for a person to read before the lesson is approved
// (docs/QUESTION_SENSE_REPAIR.md). Read-only: it opens the lesson file and nothing else.
//   npm run pack:sample -- content/packs/<file>.json [--samples 3]
import { readFileSync } from 'node:fs';
import { CORRECTED_SEED_MARK, isFaulty, questionAbout, rngFor, usableNumbers } from '../api/src/generators.js';
import { materializeStage, validatePack } from '../api/src/packs.js';
import { senseProblems } from './lib/question-sense.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const at = args.indexOf('--samples');
const samples = at === -1 ? 3 : Number(args[at + 1]);
if (!file || !Number.isInteger(samples) || samples < 1) {
  console.error('Usage: npm run pack:sample -- <lesson file> [--samples 3]');
  process.exit(2);
}
const pack = JSON.parse(readFileSync(file, 'utf8'));
const STAGES = ['learn', 'guided', 'practice', 'mastery', 'review'];
let faults = 0;

function show(item, indent = '    ') {
  const lines = [`${indent}${item.prompt}`];
  if (item.type === 'explain') lines.push(...String(item.text ?? '').split('\n').map((l) => `${indent}  ${l}`));
  if (item.visual) lines.push(`${indent}  [picture: base-ten blocks showing ${item.visual.value}]`);
  if (item.type === 'choice') lines.push(...item.options.map((o, i) => `${indent}  ${i === item.answer.index ? '(right)' : '       '} ${o}`));
  if (item.type === 'number-entry') lines.push(`${indent}  answer: ${item.answer.equals}`);
  if (item.narration && item.narration !== item.prompt) lines.push(`${indent}  spoken: ${item.narration}`);
  const problems = senseProblems(item);
  faults += problems.length;
  for (const p of problems) lines.push(`${indent}  !! ${p}`);
  console.log(lines.join('\n'));
}

console.log(`${pack.title}  (${pack.packId}, version ${pack.version})`);
const invalid = validatePack(pack);
for (const p of invalid) console.log(`  !! lesson file problem: ${p}`);
for (const stage of STAGES) {
  const spec = pack.stages?.[stage];
  if (!spec) continue;
  console.log(`\n== ${stage} ==`);
  if (invalid.length === 0) {
    for (let s = 0; s < (spec.generators?.length ? samples : 1); s += 1) {
      console.log(`  -- as one child might get it (sample ${s + 1}) --`);
      for (const item of materializeStage(pack, stage, `${CORRECTED_SEED_MARK}sample-${s}`)) show(item);
    }
  }
  for (const g of spec.generators ?? []) {
    const { min, max } = g.params;
    const usable = usableNumbers(g.generator, g.version, g.params);
    const left = [];
    for (let n = min; n <= max; n += 1) if (isFaulty(g.generator, g.version, n)) left.push(n);
    console.log(`  -- ${g.generator}, numbers ${min} to ${max}: ${usable.length} may be asked, ${left.length} are left out${left.length ? ` (${left.join(', ')})` : ''} --`);
    console.log('     the smallest and largest it can ask:');
    for (const n of [...new Set([usable[0], usable[1], usable.at(-2), usable.at(-1)])].filter((n) => n !== undefined)) show(questionAbout(g.generator, g.version, n, rngFor('sample', g.generator, n)), '       ');
  }
}
console.log(faults === 0 ? '\nNo question here breaks a sense rule. Whether each one teaches well is for a person to judge.' : `\n${faults} problem(s) marked with !! above.`);
process.exit(faults === 0 && invalid.length === 0 ? 0 : 1);
