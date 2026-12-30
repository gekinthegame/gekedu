// Lesson format part L2: upgrading an installation to hold lessons in the new format, and a failed
// upgrade (docs/LESSON_FORMAT.md section 11, check K12). A database is built as it stood before
// migration 0008, used by synthetic families through the real handler, and the real local server
// is then started on it, as `npm start` would be.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, runServer, OPERATOR_CODE, sleep, withStartSlot } from '../helpers/server.mjs';
import { beforeSessionActive, directFamily } from '../helpers/lesson-family.mjs';
import { seedLibrary } from '../helpers/direct.mjs';
import { lessonRoot, noGame, LESSON } from '../helpers/lesson-library.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';

const NEW_TABLES = ['library_lesson', 'library_lesson_file', 'library_lesson_event', 'child_library_lesson', 'worksheet_try', 'worksheet_draft'];
// From the payments migration, which has its own upgrade check (tests/unit/billing.test.mjs).
const BILLING_TABLES = ['family_billing', 'billing_notice'];
// From the games migration (tests/unit/games.test.mjs, G15).
const GAME_TABLES = ['library_game', 'library_game_content', 'library_game_file', 'library_game_preview', 'library_game_event', 'library_lesson_game', 'child_lesson_game', 'game_draft_pass', 'game_preview_sitting', 'game_preview_item', 'game_preview_try', 'game_preview_hint', 'child_game_sitting', 'child_game_start_key', 'child_game_item', 'child_game_hint', 'child_game_try', 'child_game_resume_pass'];
function readDatabase(file, read) {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return read((sql, ...args) => db.prepare(sql).all(...args).map((r) => ({ ...r }))); } finally { db.close(); }
}
const tableNames = (file) => readDatabase(file, (all) => all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map((r) => r.name));
const colsOf = (file, tables) => readDatabase(file, (all) => Object.fromEntries(tables.map((t) => [t, all(`PRAGMA table_info("${t}")`).map((c) => `"${c.name}"`).join(', ')])));
/** Every row of every table that existed before the upgrade (sign-in sessions and one-time codes come and go at start-up). */
const earlierRows = (file, tables, cols) => readDatabase(file, (all) => JSON.stringify(tables.filter((t) => !['session', 'challenge', 'schema_migration', 'operator_setup_code'].includes(t)).map((t) => [t, all(`SELECT ${cols[t]} FROM "${t}" ORDER BY rowid`)])));
const startAndExit = (args, env = {}) => withStartSlot(() => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev-server.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, ...env } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
}));

/** A data folder holding a database as it stood before 0008, with two families and some learning in it. */
async function installationBefore0008() {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-before-0008-'));
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0007-'));
  for (const name of readdirSync(path.join(ROOT, 'api', 'migrations')).filter((f) => f < '0008')) cpSync(path.join(ROOT, 'api', 'migrations', name), path.join(earlier, name));
  const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
  try {
    migrate(db, earlier);
    db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
    seedLibrary(db);
    await beforeSessionActive(db, async () => { await (await directFamily(db)).play('learn'); });
  } finally {
    db.sqlite.close();
    rmSync(earlier, { recursive: true, force: true });
  }
  return { dataDir, file: path.join(dataDir, 'gek.sqlite') };
}

test('K12: the upgrade adds the lesson tables, keeps a checked backup, and changes nothing that was there', async () => {
  const { dataDir, file } = await installationBefore0008();
  const lessons = lessonRoot(noGame);
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const env = { GEK_TEST_CONTROL: path.join(dataDir, 'test-control.json'), GEK_TEST_LESSON_DIR: lessons, GEK_TEST_SEED_PACKS: '0', ALLOW_TEST_PACKS: '1' };
  try {
    const tables = tableNames(file);
    const cols = colsOf(file, tables);
    assert.ok(!tables.some((t) => NEW_TABLES.includes(t)));
    const before = earlierRows(file, tables, cols);

    // A failed upgrade first: the server stops, says nothing was changed, and the database is as it was.
    const failed = await startAndExit(args, { ...env, GEK_TEST_FAIL_MIGRATION: '0008_lessons.sql' });
    assert.notEqual(failed.code, 0);
    assert.match(failed.output, /migration 0008_lessons\.sql failed/);
    assert.match(failed.output, /Nothing was changed\. A checked backup is at /);
    assert.deepEqual(tableNames(file), tables);
    assert.equal(earlierRows(file, tables, cols), before);

    const server = await runServer({ args, env });
    try {
      assert.deepEqual(server.migrationsApplied, ['0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
      assert.ok(server.backup && existsSync(server.backup.file), 'a backup was taken before the change');
      // The notices are separate writes: wait for this very one, not for words an earlier notice also has (audit finding L3b-T1).
      for (let i = 0; i < 100 && !server.output().includes('can now hold lessons in the new format'); i += 1) await sleep(50);
      assert.match(server.output(), /can now hold lessons in the new format\. Nothing a family has was changed\./);
    } finally {
      server.child.kill('SIGTERM');
      await server.exited;
    }
    assert.deepEqual(tableNames(file), [...tables, ...NEW_TABLES, ...BILLING_TABLES, 'record_entry', 'record_zone', ...GAME_TABLES, 'deletion_auth', 'delete_challenge', 'deletion_ledger_meta', 'story_voice_pack', 'story_progress', 'story_scene_tries'].sort());
    assert.equal(earlierRows(file, tables, cols), before, 'every earlier row is as it was');
    const drafts = readDatabase(file, (all) => all('SELECT lesson_id, version, state FROM library_lesson'));
    assert.deepEqual(drafts, [{ lesson_id: LESSON, version: 1, state: 'draft' }], 'the lesson folder arrived as a draft');
    assert.deepEqual(readDatabase(server.backup.file, (all) => all("SELECT name FROM sqlite_master WHERE name LIKE 'library_lesson%'")), [], 'the backup is the database before the change');

    // Starting again changes nothing and imports nothing twice.
    const again = await runServer({ args, env });
    try {
      assert.deepEqual(again.migrationsApplied, []);
    } finally {
      again.child.kill('SIGTERM');
      await again.exited;
    }
    assert.deepEqual(readDatabase(file, (all) => all('SELECT event FROM library_lesson_event')), [{ event: 'imported' }]);
    assert.equal(earlierRows(file, tables, cols), before);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(lessons, { recursive: true, force: true });
  }
});

test('K12: a server that cannot load the lesson checker still starts, says so to the operator, and releases nothing', async () => {
  const copy = mkdtempSync(path.join(tmpdir(), 'gek-no-checker-'));
  try {
    for (const dir of ['api', 'tools', 'publish', 'site']) cpSync(path.join(ROOT, dir), path.join(copy, dir), { recursive: true });
    rmSync(path.join(copy, 'tools', 'lesson', 'check.mjs'));
    const server = await runServer({ root: copy });
    try {
      for (let i = 0; i < 40 && !server.output().includes('Lesson folder not imported'); i += 1) await sleep(50);
      assert.match(server.output(), /Lesson folder not imported: the lesson checker could not be run, so no lesson folder was read and none can be released/);
      assert.equal((await fetch(`${server.apiOrigin}/api/health`)).status, 200, 'the server is up for families');
    } finally {
      await server.stop();
    }
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
