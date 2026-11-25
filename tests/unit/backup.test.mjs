// The backup taken before a migration (docs/FAMILY_TRACK.md, "Operator and upgrade"; check X9a).
// Codex's plan review showed that copying the database's main file can miss saved work that is
// still in the companion (write-ahead) file. These tests keep that case as a control.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, copyFileSync, readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { backupBefore, contentFingerprint } from '../../tools/lib/backup.mjs';

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
function withDatabase(run) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-backup-'));
  const db = new LocalD1(path.join(dir, 'gek.sqlite'));
  return run(db, dir).finally(() => { try { db.close(); } catch { /* already closed */ } rmSync(dir, { recursive: true, force: true }); });
}

test('X9a: the backup holds saved work that exists only in the companion file; a plain copy of the main file does not', () => withDatabase(async (db, dir) => {
  db.exec('PRAGMA wal_autocheckpoint = 0; CREATE TABLE marker (id INTEGER PRIMARY KEY, note TEXT NOT NULL);');
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  // Committed, and not yet folded into the main file.
  for (let i = 1; i <= 25; i += 1) db.sqlite.prepare('INSERT INTO marker (id, note) VALUES (?, ?)').run(i, `saved work ${i}`);
  assert.ok(statSync(path.join(dir, 'gek.sqlite-wal')).size > 0, 'the saved rows are in the companion file');

  // Control: copy the main file alone, as the first version of the plan proposed.
  const plain = path.join(dir, 'plain-copy.sqlite');
  copyFileSync(path.join(dir, 'gek.sqlite'), plain);
  const copied = new DatabaseSync(plain, { readOnly: true });
  assert.equal(copied.prepare('SELECT COUNT(*) AS n FROM marker').get().n, 0, 'the plain copy misses every one of the saved rows');
  copied.close();

  const taken = await backupBefore(db, dir, '0006_families.sql');
  assert.deepEqual([taken.kept, taken.tables.marker, path.basename(taken.file)], [false, 25, 'before-0006_families.sqlite']);
  const backup = new DatabaseSync(taken.file, { readOnly: true });
  assert.equal(backup.prepare('SELECT COUNT(*) AS n FROM marker').get().n, 25, 'the backup has all of them');
  assert.deepEqual(backup.prepare('PRAGMA integrity_check').all().map((r) => Object.values(r)[0]), ['ok']);
  assert.equal(contentFingerprint(backup).sha256, contentFingerprint(db.sqlite).sha256, 'same schema and same rows, table by table');
  backup.close();
  // The backup is one file: restoring means copying that file and nothing else.
  assert.deepEqual(readdirSync(path.dirname(taken.file)), ['before-0006_families.sqlite']);
}));

test('X9a: a backup that already exists for this migration is kept, not replaced; one that does not match stops the upgrade', () => withDatabase(async (db, dir) => {
  db.exec("CREATE TABLE marker (id INTEGER PRIMARY KEY, note TEXT NOT NULL); INSERT INTO marker (note) VALUES ('before the upgrade');");
  const first = await backupBefore(db, dir, '0006_families.sql');
  const original = sha(first.file);
  // The migration failed and rolled back; the server is started again. Nothing has changed, so
  // the first backup is the one that stays.
  const again = await backupBefore(db, dir, '0006_families.sql');
  assert.deepEqual([again.kept, again.file, sha(again.file)], [true, first.file, original]);
  // If the database no longer matches the backup that is there, the upgrade does not go ahead on
  // the strength of it, and the backup is still not touched.
  db.exec("INSERT INTO marker (note) VALUES ('written after the backup')");
  await assert.rejects(() => backupBefore(db, dir, '0006_families.sql'), /does not match the database/);
  assert.equal(sha(first.file), original, 'the first backup is untouched');
  // A different migration gets its own backup beside it.
  const next = await backupBefore(db, dir, '0007_later.sql');
  assert.deepEqual([next.kept, existsSync(first.file), path.basename(next.file)], [false, true, 'before-0007_later.sqlite']);
}));

test('X9a: the fingerprint notices a changed value, a missing row, and a changed table definition', () => withDatabase(async (db) => {
  db.exec("CREATE TABLE marker (id INTEGER PRIMARY KEY, note TEXT NOT NULL); INSERT INTO marker (note) VALUES ('a'), ('b');");
  const base = contentFingerprint(db.sqlite).sha256;
  assert.equal(contentFingerprint(db.sqlite).sha256, base, 'reading twice gives the same answer');
  db.exec("UPDATE marker SET note = 'c' WHERE id = 2");
  const changed = contentFingerprint(db.sqlite).sha256;
  assert.notEqual(changed, base);
  db.exec('DELETE FROM marker WHERE id = 1');
  const fewer = contentFingerprint(db.sqlite).sha256;
  assert.notEqual(fewer, changed);
  db.exec('CREATE INDEX marker_note ON marker(note)');
  assert.notEqual(contentFingerprint(db.sqlite).sha256, fewer);
}));
