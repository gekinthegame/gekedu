import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mutationResult } from '../helpers/mutation-result.mjs';

test('X11: only structured assertion failures count; crashes, printed error text and incomplete runs do not', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-mutation-reporter-'));
  const fixture = path.join(dir, 'fixture.test.mjs');
  const reporter = new URL('../helpers/mutation-reporter.mjs', import.meta.url).pathname;
  const run = (body, dyingFile = false) => {
    writeFileSync(fixture, `import { test } from 'node:test'; import assert from 'node:assert/strict';\n${body}`);
    const crash = path.join(dir, 'crash.test.mjs');
    if (dyingFile) writeFileSync(crash, 'process.exit(7);');
    const result = spawnSync(process.execPath, ['--test', '--test-reporter', reporter, fixture, ...(dyingFile ? [crash] : [])], {
      encoding: 'utf8', timeout: 5000, env: { PATH: process.env.PATH },
    });
    return { code: result.status, signal: result.signal, timedOut: result.error?.code === 'ETIMEDOUT', report: result.stdout };
  };
  try {
    const good = run("test('control', () => assert.equal(1, 1));");
    assert.equal(mutationResult(good).outcome, 'passed');
    const caught = run("test('family data stays separate', () => assert.equal('other', 'mine'));");
    assert.equal(mutationResult(caught).outcome, 'caught');
    assert.deepEqual(mutationResult(caught).failed, ['family data stays separate']);
    const mixed = run("test('assertion', () => assert.equal(1, 2)); test('crash', () => { throw new TypeError('broken fixture'); });");
    assert.equal(mutationResult(mixed).outcome, 'caught');
    assert.deepEqual(mutationResult(mixed).failed, ['assertion'], 'the crash is not counted as evidence');
    assert.equal(mutationResult(mixed).otherFailures[0].name, 'crash', 'secondary errors remain visible');
    const processCrash = run("test('real assertion', () => assert.equal(1, 2));", true);
    assert.equal(mutationResult(processCrash).outcome, 'unclear', 'a test-file process crash invalidates even an asserted run');
    const printed = run("test('crash', () => { console.log('ERR_ASSERTION'); throw new TypeError('ERR_ASSERTION'); });");
    assert.equal(mutationResult(printed).outcome, 'unclear');
    const hook = run("import { before } from 'node:test'; before(() => assert.equal(1, 2)); test('never reached', () => {});");
    assert.equal(mutationResult(hook).outcome, 'unclear', 'setup assertions alone are not catches');
    assert.equal(mutationResult(run("test.skip('not run', () => {});")).outcome, 'unclear');
    assert.equal(mutationResult({ ...caught, timedOut: true }).outcome, 'unclear');
    assert.equal(mutationResult({ ...caught, signal: 'SIGKILL' }).outcome, 'unclear');
    assert.equal(mutationResult({ ...caught, report: '' }).outcome, 'unclear');
    assert.equal(mutationResult({ ...caught, report: 'ERR_ASSERTION' }).outcome, 'unclear');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
