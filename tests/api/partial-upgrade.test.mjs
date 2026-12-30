// An upgrade across more than one version that fails partway (integration review I41-1). Each
// migration is kept or undone by itself, so the message has to say which steps stayed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, runServer, OPERATOR_CODE, withStartSlot } from '../helpers/server.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate, upgradeFailureText } from '../../tools/lib/migrate.mjs';

const PREVIEWS = '0015_game_previews.sql';
const SAFETY = '0016_data_safety.sql';
const SITTINGS = '0017_child_game_sittings.sql';
const STORIES = '0018_stories.sql';   // the newest step there is

/** The newest migration a database file has. */
function newestStep(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return db.prepare('SELECT name FROM schema_migration ORDER BY name DESC LIMIT 1').get().name; } finally { db.close(); }
}

/** Starts the real local server and waits for it to exit (it is stopped if it gets as far as ready). */
const startAndExit = (args, failing) => withStartSlot(() => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev-server.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, GEK_TEST_FAIL_MIGRATION: failing } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
}));

/** A data folder whose database stands at migration 0014. */
function installationAt0014() {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-at-0014-'));
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0014-'));
  for (const name of readdirSync(path.join(ROOT, 'api', 'migrations')).filter((f) => f < '0015')) cpSync(path.join(ROOT, 'api', 'migrations', name), path.join(earlier, name));
  const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
  // The learning record's zone is stored together with its migration, as the server does it.
  const alongside = { '0013_learning_record.sql': () => db.sqlite.prepare("INSERT INTO record_zone (id, zone) VALUES (1, 'America/New_York')").run() };
  try { migrate(db, earlier, { alongside }); } finally { db.sqlite.close(); rmSync(earlier, { recursive: true, force: true }); }
  return dataDir;
}

test('I41-1: a two-step upgrade that fails says truthfully what was kept, and starting again finishes it', async () => {
  const dataDir = installationAt0014();
  const file = path.join(dataDir, 'gek.sqlite');
  const firstBackup = path.join(dataDir, 'backups', 'before-0015_game_previews.sqlite');
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  try {
    // The first waiting step fails: nothing stays, and the message says so.
    const none = await startAndExit(args, PREVIEWS);
    assert.notEqual(none.code, 0);
    assert.match(none.output, /migration 0015_game_previews\.sql failed/);
    assert.match(none.output, /Nothing was changed\. A checked backup is at .*before-0015_game_previews\.sqlite/);
    assert.equal(newestStep(file), '0014_games.sql');

    // The second waiting step fails: the first one stays, and the message names both.
    const partly = await startAndExit(args, SAFETY);
    assert.notEqual(partly.code, 0);
    assert.match(partly.output, /migration 0016_data_safety\.sql failed/);
    assert.doesNotMatch(partly.output, /Nothing was changed/);
    assert.match(partly.output, /The database was changed: this upgrade step was finished and kept: 0015_game_previews\.sql\. The step 0016_data_safety\.sql was undone completely\. Starting again is safe/);
    assert.match(partly.output, /A checked backup from before all of them is at .*before-0015_game_previews\.sqlite/);
    assert.equal(newestStep(file), PREVIEWS);
    assert.equal(newestStep(firstBackup), '0014_games.sql', 'the backup holds the database from before the whole upgrade');

    // Starting again goes on with the remaining steps only, backs up first, and leaves the first backup alone.
    const server = await runServer({ args });
    try {
      assert.deepEqual(server.migrationsApplied, [SAFETY, SITTINGS, STORIES]);
      assert.match(server.backup.file, /before-0016_data_safety\.sqlite$/);
    } finally { await server.stop(); }
    assert.equal(newestStep(file), STORIES);
    assert.equal(newestStep(firstBackup), '0014_games.sql');
    assert.ok(existsSync(path.join(dataDir, 'backups', 'before-0016_data_safety.sqlite')));
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

/** A folder with two small migrations of its own; `second` is the SQL of the second one, or null for a folder in its place. */
function twoSteps(second) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-two-steps-'));
  writeFileSync(path.join(dir, '0001_first.sql'), 'CREATE TABLE first_step (x INTEGER);');
  if (second === null) mkdirSync(path.join(dir, '0002_second.sql'));
  else writeFileSync(path.join(dir, '0002_second.sql'), second);
  const db = new LocalD1(':memory:');
  return { dir, db, done: () => { db.sqlite.close(); rmSync(dir, { recursive: true, force: true }); } };
}
const appliedIn = (db) => db.sqlite.prepare('SELECT name FROM schema_migration ORDER BY name').all().map((r) => r.name);

test('I41-1: a second step that cannot even be read still reports the first step as kept', () => {
  const w = twoSteps(null);
  try {
    assert.throws(() => migrate(w.db, w.dir), (err) => {
      assert.match(err.message, /EISDIR/);
      assert.deepEqual(err.completed, ['0001_first.sql']);
      assert.equal(err.stoppedAt, undefined, 'no step was undone: the second one never started');
      return true;
    });
    assert.deepEqual(appliedIn(w.db), ['0001_first.sql']);
  } finally { w.done(); }
});

test('I41-1: a step that SQLite has already undone by itself is still reported with what was kept', () => {
  // The step ends its own transaction and then fails, so the explicit ROLLBACK has nothing to undo.
  const w = twoSteps('ROLLBACK; SELECT * FROM no_such_table;');
  try {
    assert.throws(() => migrate(w.db, w.dir), (err) => {
      assert.match(err.message, /migration 0002_second\.sql failed: .*no_such_table/);
      assert.deepEqual(err.completed, ['0001_first.sql']);
      assert.equal(err.stoppedAt, '0002_second.sql');
      return true;
    });
    assert.deepEqual(appliedIn(w.db), ['0001_first.sql']);
  } finally { w.done(); }
});

test('I41-1: a step whose transaction is still open after the rollback is not called undone', () => {
  const w = twoSteps('CREATE TABLE second_step (x INTEGER); SELECT * FROM no_such_table;');
  // A database whose ROLLBACK fails, so the step's transaction stays open.
  const stuck = { sqlite: w.db.sqlite, exec: (sql) => { if (sql === 'ROLLBACK') throw new Error('disk I/O error'); return w.db.exec(sql); } };
  try {
    assert.throws(() => migrate(stuck, w.dir), (err) => {
      assert.match(err.message, /migration 0002_second\.sql failed: .*no_such_table/, 'the first cause is kept');
      assert.deepEqual([err.stoppedAt, err.undone, err.completed], ['0002_second.sql', false, ['0001_first.sql']]);
      return true;
    });
  } finally { w.db.exec('ROLLBACK'); w.done(); }
});

test('I41-1: an uncertain step is never called unchanged or safe to retry; each other case has its own words', () => {
  const uncertain = upgradeFailureText({ stoppedAt: 'b.sql', undone: false, completed: [] });
  assert.equal(uncertain, 'It is not certain what the step b.sql left in the database. Do not start again; put the backup back.');
  assert.match(upgradeFailureText({ stoppedAt: 'b.sql', undone: false, completed: ['a.sql'] }), /^The database was changed: this upgrade step was finished and kept: a\.sql\. It is not certain what the step b\.sql left/);
  assert.equal(upgradeFailureText({ stoppedAt: 'a.sql', undone: true, completed: [] }), 'Nothing was changed.');
  assert.equal(upgradeFailureText({}), 'Nothing was changed.');
  const notStarted = upgradeFailureText({ completed: ['a.sql'] });
  assert.match(notStarted, /No later step was started\. Starting again does not repeat a finished step; it stops at the same place until the cause above is dealt with\.$/);
  assert.doesNotMatch(notStarted, /Starting again is safe|Nothing was changed/);
});

test('I41-1: an upgrade whose deletion record check then refuses names the kept steps and the changed record, and promises no retry', async () => {
  const dataDir = installationAt0014();
  const manifestFile = path.join(dataDir, 'deletion-manifest.json');
  // A deletion that was started and never finished, for a child that is not in the database.
  const pending = { opId: 'op-started', kind: 'child', hash: 'ab'.repeat(32), state: 'pending', at: 1, updatedAt: 1 };
  writeFileSync(manifestFile, `${JSON.stringify({ version: 2, manifestId: 'cd'.repeat(16), salt: 'ef'.repeat(32), entries: [pending] }, null, 2)}\n`);
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  try {
    const first = await startAndExit(args);
    assert.notEqual(first.code, 0);
    assert.match(first.output, /checkpoint is missing while deletion history exists/);
    assert.match(first.output, /these upgrade steps were finished and kept: 0015_game_previews\.sql, 0016_data_safety\.sql, 0017_child_game_sittings\.sql, 0018_stories\.sql\. The deletion record file was changed: one deletion that had been started was marked as finished\. The check of the deletion record then refused/);
    assert.match(first.output, /A checked backup from before all of them is at .*before-0015_game_previews\.sqlite/);
    assert.doesNotMatch(first.output, /Starting again is safe|Nothing was changed/);
    assert.equal(newestStep(path.join(dataDir, 'gek.sqlite')), STORIES);
    const again = await startAndExit(args);
    assert.notEqual(again.code, 0);
    assert.doesNotMatch(again.output, /GEK_READY/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('I41-1: a refusal by the deletion record check says what it changed and is no upgrade retry', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-ledger-refusal-'));
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  try {
    await (await runServer({ args })).stop();
    // A deletion that was started and never finished, for a child that is not in the database.
    const manifestFile = path.join(dataDir, 'deletion-manifest.json');
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
    manifest.entries.push({ opId: 'op-started', kind: 'child', hash: 'ab'.repeat(32), state: 'pending', at: 1, updatedAt: 1 });
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);

    const first = await startAndExit(args);
    assert.notEqual(first.code, 0);
    assert.match(first.output, /behind the deletion manifest/);
    assert.doesNotMatch(first.output, /Nothing was changed/);
    assert.match(first.output, /The deletion record file was changed: one deletion that had been started was marked as finished\. The check of the deletion record then refused to start the server\. Starting again will be refused the same way/);
    assert.doesNotMatch(first.output, /Starting again is safe/);
    assert.equal(JSON.parse(readFileSync(manifestFile, 'utf8')).entries[0].state, 'committed');

    // The refusal is kept: starting again does not get through, and this time nothing more was changed.
    const again = await startAndExit(args);
    assert.notEqual(again.code, 0);
    assert.doesNotMatch(again.output, /GEK_READY/);
    assert.match(again.output, /Nothing was changed\. The check of the deletion record then refused to start the server/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});
