#!/usr/bin/env node
// Clean-checkout check (C1): copy only the files Git would track into an empty folder, then follow
// the README: `npm start` must come up with a fresh database, and `npm test` must pass there.
// Nothing ignored by Git (data, archive, caches) is copied, so hidden local dependencies show up.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { ROOT } from './helpers/server.mjs';

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: ROOT, encoding: 'utf8' })
  // A file that was committed and has since been moved or removed (and not yet committed as such)
  // is not part of the folder as it stands, so it is not part of the copy.
  .split('\0').filter((file) => file && existsSync(path.join(ROOT, file)));
const copy = mkdtempSync(path.join(tmpdir(), 'gek-clean-'));
let child;
try {
  for (const file of files) {
    mkdirSync(path.dirname(path.join(copy, file)), { recursive: true });
    cpSync(path.join(ROOT, file), path.join(copy, file));
  }
  console.log(`Copied ${files.length} tracked files to an empty folder.`);
  for (const ignored of ['.local-data', '.local-data-v2', '.archive', 'node_modules']) {
    assert.equal(existsSync(path.join(copy, ignored)), false, `${ignored} must not be part of a checkout`);
  }

  // `npm start`, exactly as documented, except for free ports so it cannot collide with a running server.
  child = spawn('npm', ['start', '--silent', '--', '--site-port', '0', '--api-port', '0', '--game-port', '0'], { cwd: copy, env: { PATH: process.env.PATH, HOME: process.env.HOME }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (c) => { output += c; });
  child.stderr.on('data', (c) => { output += c; });
  const started = Date.now();
  while (!output.includes('GEK_READY ') || !output.includes('Press Ctrl+C')) {
    if (child.exitCode !== null || Date.now() - started > 15000) throw new Error(`server did not start:\n${output}`);
    await new Promise((r) => setTimeout(r, 50));
  }
  const info = JSON.parse(output.split('\n').find((l) => l.startsWith('GEK_READY ')).slice(10));
  assert.deepEqual(info.migrationsApplied, ['0001_foundation.sql', '0002_learning.sql', '0003_open_check.sql', '0004_switch_outcomes.sql', '0005_one_switch_outcome.sql', '0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql'], 'a fresh database was created and migrated');
  assert.equal(info.operatorSetUp, false);
  assert.equal(path.resolve(info.dataDir), path.resolve(await import('node:fs').then((fs) => fs.realpathSync(copy)), '.local-data-v2'));
  assert.match(output, /Operator setup: open http:\/\/localhost:\d+\/#\/operator and enter this one-time code/);
  const health = await (await fetch(`${info.apiOrigin}/api/health`)).json();
  assert.deepEqual(health, { ok: true });
  const home = await fetch(`${info.siteOrigin}/`);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /GEK Education/);
  for (const asset of ['/style.css', '/js/app.js', '/js/api.js', '/js/passkey.js', '/config.js']) {
    assert.equal((await fetch(`${info.siteOrigin}${asset}`)).status, 200, asset);
  }
  assert.deepEqual(readdirSync(path.join(copy, '.local-data-v2')).filter((f) => !f.startsWith('gek.sqlite-')).sort(), ['deletion-manifest.json', 'gek.sqlite', 'server-lease.sqlite', 'server-lease.sqlite-journal', 'server.lock'], 'only the database, external ledger, and ownership files: the operator setup code is not written to a file');
  child.kill('SIGTERM');
  await new Promise((r) => child.on('exit', r));
  assert.deepEqual(readdirSync(path.join(copy, '.local-data-v2')).filter((f) => !f.startsWith('gek.sqlite-')).sort(), ['deletion-manifest.json', 'gek.sqlite', 'server-lease.sqlite'], 'stopping the server removes its PID file and releases the persistent lease');
  console.log('`npm start` came up with a fresh, migrated database and served the site and API.');

  const test = execFileSync('npm', ['test', '--silent'], { cwd: copy, env: { PATH: process.env.PATH, HOME: process.env.HOME }, encoding: 'utf8' });
  const pass = /ℹ pass (\d+)/.exec(test)?.[1];
  const fail = /ℹ fail (\d+)/.exec(test)?.[1];
  assert.equal(fail, '0', test);
  console.log(`\`npm test\` passed in the clean copy: ${pass} tests, 0 failures.`);
  console.log('\nClean-checkout check passed.');
} catch (err) {
  // A failed `npm test` says which test failed only in its own output, so that is printed too (audit finding L3b-T1).
  for (const text of [err.stdout, err.stderr]) if (typeof text === 'string' && text.trim()) console.error(text);
  console.error(`\nClean-checkout check FAILED: ${err.stack ?? err}`);
  process.exitCode = 1;
} finally {
  if (child && child.exitCode === null) child.kill('SIGKILL');
  rmSync(copy, { recursive: true, force: true });
}
