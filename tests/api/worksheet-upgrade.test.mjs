// Lesson format part L3a: upgrading an installation that already holds families and a released
// lesson in the new format (docs/LESSON_FORMAT_L3.md, check W8). A database is built as it stood
// before migration 0009 and the real local server is started on it, as `npm start` would be.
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
import { operatorOf, releasedLesson } from '../helpers/lesson-library.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';

const MIGRATION = '0009_child_lessons.sql';
const NEW_TABLES = ['child_library_lesson', 'worksheet_try', 'worksheet_draft'];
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
/** Every row of every earlier table (sign-in sessions and one-time codes come and go at start-up). */
const earlierRows = (file, tables, cols) => readDatabase(file, (all) => JSON.stringify(tables.filter((t) => !['session', 'challenge', 'schema_migration', 'operator_setup_code'].includes(t)).map((t) => [t, all(`SELECT ${cols[t]} FROM "${t}" ORDER BY rowid`)])));
const startAndExit = (args, env = {}) => withStartSlot(() => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev-server.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, ...env } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
}));

/** A data folder holding a database as it stood before 0009: a family with some learning, and a released TEST lesson. */
async function installationBefore0009() {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-before-0009-'));
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0008-'));
  for (const name of readdirSync(path.join(ROOT, 'api', 'migrations')).filter((f) => f < '0009')) cpSync(path.join(ROOT, 'api', 'migrations', name), path.join(earlier, name));
  const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
  try {
    migrate(db, earlier);
    db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
    seedLibrary(db);
    await beforeSessionActive(db, async () => {
      await (await directFamily(db)).play('learn');
      await releasedLesson(db, await operatorOf(db), 1);
    });
  } finally {
    db.sqlite.close();
    rmSync(earlier, { recursive: true, force: true });
  }
  return { dataDir, file: path.join(dataDir, 'gek.sqlite') };
}

test('W8, A12: the upgrade adds the tables for children\'s lessons and their work, keeps a checked backup, and changes nothing that was there', async () => {
  const { dataDir, file } = await installationBefore0009();
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const env = { GEK_TEST_CONTROL: path.join(dataDir, 'test-control.json'), GEK_TEST_LESSON_DIR: path.join(dataDir, 'no-lessons'), GEK_TEST_SEED_PACKS: '0', ALLOW_TEST_PACKS: '1' };
  try {
    const tables = tableNames(file);
    const cols = colsOf(file, tables);
    assert.ok(!tables.includes('child_library_lesson'));
    const before = earlierRows(file, tables, cols);
    assert.match(before, /"state":"released"/, 'a released lesson is there before the upgrade');

    // A failed upgrade first: the server stops, says nothing was changed, and the database is as it was.
    const failed = await startAndExit(args, { ...env, GEK_TEST_FAIL_MIGRATION: MIGRATION });
    assert.notEqual(failed.code, 0);
    assert.match(failed.output, /migration 0009_child_lessons\.sql failed/);
    assert.match(failed.output, /Nothing was changed\. A checked backup is at /);
    assert.deepEqual(tableNames(file), tables);
    assert.equal(earlierRows(file, tables, cols), before);

    const server = await runServer({ args, env });
    try {
      assert.deepEqual(server.migrationsApplied, [MIGRATION, '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
      assert.ok(server.backup && existsSync(server.backup.file), 'a backup was taken before the change');
      for (let i = 0; i < 40 && !server.output().includes('give a lesson'); i += 1) await sleep(50);
      assert.match(server.output(), /A parent can now give a lesson in the new format to a child\. Nothing a family has was changed\./);
      assert.match(server.output(), /A child can now answer a worksheet on the screen, and the answers are kept\./);
    } finally {
      server.child.kill('SIGTERM');
      await server.exited;
    }
    assert.deepEqual(tableNames(file), [...tables, ...NEW_TABLES, ...BILLING_TABLES, 'record_entry', 'record_zone', ...GAME_TABLES, 'deletion_auth', 'delete_challenge', 'deletion_ledger_meta', 'story_voice_pack', 'story_progress', 'story_scene_tries'].sort());
    assert.equal(earlierRows(file, tables, cols), before, 'every earlier row is as it was');
    for (const table of NEW_TABLES) assert.deepEqual(readDatabase(file, (all) => all(`SELECT * FROM ${table}`)), [], `${table}: nothing was put there by the upgrade`);
    assert.deepEqual(readDatabase(server.backup.file, (all) => all("SELECT name FROM sqlite_master WHERE name IN ('child_library_lesson', 'worksheet_try', 'worksheet_draft')")), [], 'the backup is the database before the change');

    const again = await runServer({ args, env });
    try { assert.deepEqual(again.migrationsApplied, []); } finally { again.child.kill('SIGTERM'); await again.exited; }
    assert.equal(earlierRows(file, tables, cols), before);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});
