#!/usr/bin/env node
// Each protection of the question repair is taken out of a scratch copy in turn; the named check
// must then fail (docs/QUESTION_SENSE_REPAIR.md, check S7). First the checks are run on the
// unchanged copy and must pass. The application itself is never changed.
//
//   node tests/question-sense-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UNIT = ['--test', 'tests/unit/question-sense.test.mjs'];
const CHROME = ['tests/browser/question-sense.e2e.mjs'];
const REMOVALS = [
  { name: 'faulty numbers are no longer replaced', file: 'api/src/generators.js', from: 'if (repair && def.faulty(n)) {', to: 'if (false) {', run: UNIT, expect: /✖ S1: a session created since the repair/ },
  { name: 'the correction no longer depends on the mark', file: 'api/src/generators.js', from: 'const corrected = (seed) => String(seed).startsWith(CORRECTED_SEED_MARK);', to: 'const corrected = () => true;', run: UNIT, expect: /✖ S3: a session from before the repair/ },
  { name: 'a range with too few sensible numbers is accepted', file: 'api/src/generators.js', from: "if (usableNumbers(id, version, params).length < 30) return 'the range must hold at least 30 numbers that make a sensible question';", to: '', run: UNIT, expect: /✖ a range with too few sensible numbers is refused/ },
  { name: 'a stage that runs out of re-rolls is not given an unused number', file: 'api/src/generators.js', from: 'if (!made && corrected(seed)) made = firstUnused({ id, version, params, seed, slot, index, taken });', to: '', run: UNIT, expect: /✖ QS-I1: a stage that asks for every usable number/ },
  { name: 'a stage may ask a generator for more than its range holds', file: 'api/src/packs.js', from: 'if (usableNumbers(g.generator, g.version, g.params).length < need) problems.push(', to: 'if (false) problems.push(', run: UNIT, expect: /✖ QS-I1: a stage that asks for every usable number/ },
  { name: 'the empty picture counts as sensible', file: 'tools/lib/question-sense.mjs', from: "if (blocksEmpty(item.visual)) problems.push('the picture is empty');", to: '', run: UNIT, expect: /✖ S2: the sense check finds exactly the faulty numbers/ },
  { name: 'a new session is not marked', file: 'api/src/learning-start.js', from: 'const seed = `${CORRECTED_SEED_MARK}${randomToken(9)}`;', to: 'const seed = randomToken(9);', run: CHROME, expect: /FAIL a step created after the repair has a marked seed/ },
  { name: 'the preview is not marked', file: 'api/src/library.js', from: 'materializeStage(pack, stage, `${CORRECTED_SEED_MARK}preview`)', to: "materializeStage(pack, stage, 'preview')", run: CHROME, expect: /FAIL the preview a parent reads shows the corrected questions/ },
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-question-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tests', 'tools', 'content', 'site', 'publish', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['unit', UNIT], ['Chrome', CHROME]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; console.log(`  FAIL control: the ${label} check passes on the unchanged copy\n${control.text.slice(-1500)}`); } else console.log(`  ok   control: the ${label} check passes on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    if (original.split(r.from).length !== 2) { failed += 1; console.log(`  FAIL ${r.name}: the line to remove was not found exactly once`); continue; }
    writeFileSync(file, original.replace(r.from, r.to));
    const result = run(r.run);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    console.log(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) console.log(result.text.slice(-1200));
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
console.log(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 2 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
