// Re-evaluate the saved real executions with the final classifier; never infer catches from text.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { mutationResult } from '../../../tests/helpers/mutation-result.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const evidence = path.dirname(fileURLToPath(import.meta.url));
const list = execFileSync(process.execPath, ['tests/mutation-families.mjs', '--list'], { cwd: root, encoding: 'utf8' })
  .trim().split('\n').map((line) => line.replace(/^\S+\s+/, ''));
const records = readdirSync(path.join(evidence, 'mutations')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(path.join(evidence, 'mutations', f), 'utf8')));
const last = new Map();
for (const row of records) if (!last.has(row.name) || row.attempt > last.get(row.name).attempt) last.set(row.name, row);
assert.deepEqual([...last.values()].filter((r) => !r.control).map((r) => r.name).sort(), list.sort());
assert.equal([...last.values()].filter((r) => r.control).length, 3);
const counts = { caught: 0, equivalent: 0, controls: 0, unclear: 0, reclassified: 0, withOtherFailures: 0 };
const assertions = [];
for (const row of last.values()) {
  const result = mutationResult(row);
  if (result.outcome !== row.outcome) counts.reclassified += 1;
  assert.equal(result.outcome, row.control || row.equivalent ? 'passed' : 'caught', row.name);
  if (row.control) counts.controls += 1;
  else if (row.equivalent) counts.equivalent += 1;
  else {
    counts.caught += 1;
    assert.ok(result.assertions.length, row.name);
    assertions.push({ mutation: row.name, assertions: result.assertions,
      otherFailures: result.otherFailures, otherFailuresCountedAsEvidence: false });
  }
  if (result.otherFailures.length) counts.withOtherFailures += 1;
}
assert.equal(counts.reclassified, 0, 'the final crash guard changes none of these recorded outcomes');
writeFileSync(path.join(evidence, 'mutation-summary.json'), JSON.stringify({ executions: records.length,
  distinctTrials: last.size, ...counts, command: 'node tests/mutation-families.mjs --jobs 4 --logs <directory>',
  testFileConcurrency: 2, rawReportsReplayedWithFinalClassifier: true }, null, 2) + '\n');
writeFileSync(path.join(evidence, 'assertion-index.json'), JSON.stringify(assertions, null, 2) + '\n');
console.log(JSON.stringify(counts));
