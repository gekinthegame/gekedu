// The time limit for one test server start (FORMAT2-IMPL-LOCAL-AUDIO-SERVER, part 3, step A): it can
// be set, it is one number for the helper and for the test that starts servers itself, and the start
// log says how each start ended. Proved with a stand-in for the server, a small program that prints
// its ready line after a set delay, so that nothing here depends on how fast the real server is.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { runServer, startLimitFrom, START_LIMIT_MS, ROOT } from '../helpers/server.mjs';

/** A folder that looks enough like this repository for runServer: tools/dev-server.mjs is the stand-in. */
function standIn(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-stand-in-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, 'tools'));
  writeFileSync(path.join(root, 'tools', 'dev-server.mjs'), `
const delay = Number(process.env.STAND_IN_DELAY_MS);
if (process.env.STAND_IN_MODE === 'exit') { console.error('TEST STAND-IN: leaving early'); process.exit(2); }
if (process.env.STAND_IN_MODE !== 'silent') setTimeout(() => console.log('GEK_READY ' + JSON.stringify({ standIn: true, startMs: delay, steps: { waitMs: delay } })), delay);
setInterval(() => {}, 1000);
`);
  return root;
}
/** Run `body` with the start log going to a file of its own; gives back the lines written. */
async function logged(t, body) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-start-log-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'starts.jsonl');
  const before = process.env.GEK_TEST_START_LOG;
  process.env.GEK_TEST_START_LOG = file;
  try { await body(); } finally { if (before === undefined) delete process.env.GEK_TEST_START_LOG; else process.env.GEK_TEST_START_LOG = before; }
  return readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
}

test('F2-T1: the start limit is 120,000 ms unless GEK_TEST_START_LIMIT_MS gives a whole number from 1,000 to 600,000; anything else is refused in a sentence', () => {
  assert.equal(startLimitFrom(undefined), 120000);
  assert.equal(startLimitFrom(''), 120000);
  assert.deepEqual(['1000', '30000', '600000'].map(startLimitFrom), [1000, 30000, 600000]);
  for (const bad of ['0', 'abc', '1e9', '999', '600001', '-5', '1500.5', ' 2000', '0x7d0', 'Infinity']) {
    assert.throws(() => startLimitFrom(bad), new RegExp(`GEK_TEST_START_LIMIT_MS must be a whole number of milliseconds from 1000 to 600000 \\(got "${bad.replace('.', '\\.')}"\\)\\. Nothing was started\\.`), bad);
  }
  assert.equal(START_LIMIT_MS, startLimitFrom(process.env.GEK_TEST_START_LIMIT_MS));
  // A test file that uses the helper does not run at all with a setting that is refused.
  const helper = path.join(ROOT, 'tests', 'helpers', 'server.mjs');
  for (const bad of ['0', 'abc', '1e9']) {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(helper)}); console.log('TEST: imported');`], { env: { PATH: process.env.PATH, GEK_TEST_START_LIMIT_MS: bad }, encoding: 'utf8' });
    assert.notEqual(run.status, 0, bad);
    assert.match(run.stderr, /GEK_TEST_START_LIMIT_MS must be a whole number/);
    assert.doesNotMatch(run.stdout, /imported/);
  }
  const good = spawnSync(process.execPath, ['--input-type=module', '-e', `console.log((await import(${JSON.stringify(helper)})).START_LIMIT_MS);`], { env: { PATH: process.env.PATH, GEK_TEST_START_LIMIT_MS: '45000' }, encoding: 'utf8' });
  assert.equal(good.stdout.trim(), '45000');
  // The test that starts four servers itself uses the same number, not one of its own.
  const upgrade = readFileSync(path.join(ROOT, 'tests', 'api', 'upgrade.test.mjs'), 'utf8');
  assert.match(upgrade, /reject\(new Error\(`start hung: \$\{state\.output\}`\)\), START_LIMIT_MS\)/);
  assert.doesNotMatch(upgrade, /start hung[^\n]*30000/);
});

/** The start must fail with `pattern`. A start that succeeds is stopped before the test fails, so nothing is left running. */
async function mustFail(start, pattern) {
  const ended = await start.then((server) => server, (error) => error);
  if (!(ended instanceof Error)) { await ended.stop(); assert.fail(`the start succeeded; expected ${pattern}`); }
  assert.match(ended.message, pattern);
}

test('F2-T2: a start that is ready after the limit fails at the limit; within it, it passes; one that never says ready fails at the limit; one that ends early is an early exit', async (t) => {
  const root = standIn(t);
  const lines = await logged(t, async () => {
    await mustFail(runServer({ root, limitMs: 1000, env: { STAND_IN_DELAY_MS: '30000' } }), /server did not start in time \(1000 ms\)/);

    const server = await runServer({ root, limitMs: 120000, env: { STAND_IN_DELAY_MS: '300' } });
    assert.equal(server.standIn, true);
    await server.stop();

    await mustFail(runServer({ root, limitMs: 1000, env: { STAND_IN_MODE: 'silent' } }), /server did not start in time \(1000 ms\)/);
    await mustFail(runServer({ root, limitMs: 120000, env: { STAND_IN_MODE: 'exit' } }), /server exited with code 2\n[\s\S]*TEST STAND-IN: leaving early/);
  });
  assert.deepEqual(lines.map((l) => [l.outcome, l.ok, l.limitMs, l.hadDatabase]), [['timeout', false, 1000, false], ['ready', true, 120000, false], ['timeout', false, 1000, false], ['exit', false, 120000, false]]);
  // The server's own step times are in the log only when it said it was ready.
  assert.deepEqual(lines.map((l) => l.steps ?? null), [null, { waitMs: 300 }, null, null]);
  for (const line of lines) {
    assert.ok(Number.isInteger(line.waitedMs) && line.waitedMs >= 0 && Number.isInteger(line.startMs) && line.startMs >= 0);
    assert.equal(line.pid, process.pid);
  }
  // Measured from the start itself (the log's startMs), not from the call: with every test file running,
  // a start first waits its turn, and that wait is not the limit's. Generous on the far side, since
  // stopping a process on a busy computer can itself take seconds.
  assert.ok(lines[0].startMs >= 1000 && lines[0].startMs < 25000, `gave up ${lines[0].startMs} ms into the start: at the limit, and before the stand-in would have been ready`);
  assert.ok(lines[3].startMs < 60000, 'an early exit is reported when it happens, not at the limit');
});

test('F2-T3: the log tells a start on a database that was already there from a fresh one', async (t) => {
  const root = standIn(t);
  const data = mkdtempSync(path.join(tmpdir(), 'gek-stand-in-data-'));
  t.after(() => rmSync(data, { recursive: true, force: true }));
  const lines = await logged(t, async () => {
    for (const make of [false, true]) {
      if (make) writeFileSync(path.join(data, 'gek.sqlite'), 'TEST: stands for a database');
      const server = await runServer({ root, limitMs: 120000, args: ['--data', data], env: { STAND_IN_DELAY_MS: '50' } });
      server.child.kill('SIGTERM');
      await server.exited;
    }
  });
  assert.deepEqual(lines.map((l) => [l.outcome, l.hadDatabase, l.ownArguments]), [['ready', false, true], ['ready', true, true]]);
});
