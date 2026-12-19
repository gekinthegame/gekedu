// An upgrade across more than one version that fails partway (integration review I41-1). Each
// migration is kept or undone by itself, so the message has to say which steps stayed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, runServer, OPERATOR_CODE } from '../helpers/server.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';

const PREVIEWS = '0015_game_previews.sql';
const SAFETY = '0016_data_safety.sql';

/** The newest migration a database file has. */
function newestStep(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return db.prepare('SELECT name FROM schema_migration ORDER BY name DESC LIMIT 1').get().name; } finally { db.close(); }
}

/** Starts the real local server and waits for it to exit (it is stopped if it gets as far as ready). */
const startAndExit = (args, failing) => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev-server.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, GEK_TEST_FAIL_MIGRATION: failing } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
});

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

    // Starting again goes on with the failed step only, backs up first, and leaves the first backup alone.
    const server = await runServer({ args });
    try {
      assert.deepEqual(server.migrationsApplied, [SAFETY]);
      assert.match(server.backup.file, /before-0016_data_safety\.sqlite$/);
    } finally { await server.stop(); }
    assert.equal(newestStep(file), SAFETY);
    assert.equal(newestStep(firstBackup), '0014_games.sql');
    assert.ok(existsSync(path.join(dataDir, 'backups', 'before-0016_data_safety.sqlite')));
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});
