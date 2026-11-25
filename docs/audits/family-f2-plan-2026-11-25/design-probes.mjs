// Synthetic design probes, not F2 implementation tests. No application or real database writes.
// Run from any directory: node docs/audits/family-f2-plan-2026-11-25/design-probes.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LocalD1 } from '../../../tools/lib/sqlite-d1.mjs';

const migration = readFileSync(new URL('../../../api/migrations/0006_families.sql', import.meta.url), 'utf8');
const triggers = migration.match(/CREATE TRIGGER pack_version_content_frozen[\s\S]*?(?=\n-- At most one OPEN)/)?.[0];
assert.ok(triggers, 'read the three existing F1 pack_version triggers');
const content = JSON.stringify({ lesson: 'original' });
const hash = createHash('sha256').update(content).digest('hex');
const db = new LocalD1(':memory:');
const result = { kind: 'synthetic-design-probes', node: process.version };
try {
  db.exec(`
    CREATE TABLE library_pack (
      pack_id TEXT NOT NULL, version INTEGER NOT NULL, sha256 TEXT NOT NULL,
      content TEXT NOT NULL, state TEXT NOT NULL,
      PRIMARY KEY(pack_id, version), UNIQUE(pack_id, version, sha256)
    );
    CREATE TABLE pack_version (
      family_id TEXT NOT NULL, pack_id TEXT NOT NULL, version INTEGER NOT NULL,
      standard TEXT NOT NULL, title TEXT NOT NULL, content TEXT, sha256 TEXT NOT NULL,
      state TEXT NOT NULL, library_sha256 TEXT,
      PRIMARY KEY(family_id, pack_id, version),
      FOREIGN KEY(pack_id, version, library_sha256) REFERENCES library_pack(pack_id, version, sha256),
      CHECK ((library_sha256 IS NULL AND content IS NOT NULL) OR
             (library_sha256 IS NOT NULL AND content IS NULL AND library_sha256 = sha256))
    );
    ${triggers}
  `);
  await db.prepare('INSERT INTO library_pack VALUES (?, ?, ?, ?, ?)').bind('lesson', 1, hash, content, 'released').run();
  await db.prepare('INSERT INTO pack_version VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind('family-a', 'lesson', 1, 'standard', 'Original', null, hash, 'approved', hash).run();
  const before = await db.prepare('SELECT content, sha256, library_sha256 FROM pack_version').first();
  await db.prepare('UPDATE pack_version SET content = ?, library_sha256 = NULL').bind('{"lesson":"altered"}').run();
  const after = await db.prepare('SELECT content, sha256, library_sha256 FROM pack_version').first();
  assert.equal(after.content, '{"lesson":"altered"}');
  assert.equal(after.sha256, before.sha256);
  assert.equal(after.library_sha256, null);
  const foreignKeys = (await db.prepare('PRAGMA foreign_key_check').all()).results;
  assert.deepEqual(foreignKeys, []);
  result.unchangedF1TriggersWithNullableContent = {
    alteredApprovedContentAccepted: true, before, after, foreignKeyViolations: foreignKeys,
  };

  // A suggested NULL-safe immutable-source rule blocks the origin flip in both directions.
  db.exec(`DROP TRIGGER pack_version_content_frozen;
    CREATE TRIGGER pack_version_content_frozen BEFORE UPDATE ON pack_version
    WHEN NEW.family_id IS NOT OLD.family_id OR (OLD.state <> 'draft' AND (
      NEW.content IS NOT OLD.content OR NEW.library_sha256 IS NOT OLD.library_sha256 OR
      NEW.sha256 IS NOT OLD.sha256 OR NEW.title IS NOT OLD.title OR
      NEW.standard IS NOT OLD.standard OR NEW.pack_id IS NOT OLD.pack_id OR NEW.version IS NOT OLD.version))
    BEGIN SELECT RAISE(ABORT, 'an approved pack version cannot be changed'); END;`);
  await assert.rejects(db.prepare('UPDATE pack_version SET content = NULL, library_sha256 = ?').bind(hash).run(), /cannot be changed/);
  await db.prepare('INSERT INTO pack_version VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind('family-b', 'lesson', 1, 'standard', 'Original', null, hash, 'approved', hash).run();
  await assert.rejects(db.prepare("UPDATE pack_version SET content = ?, library_sha256 = NULL WHERE family_id = 'family-b'")
    .bind('{"lesson":"altered"}').run(), /cannot be changed/);
  result.nullSafeGuard = { libraryToOwnBlocked: true, ownToLibraryBlocked: true };

  // batch() is atomic on SQL failure. A condition matching zero rows is SQL success.
  db.exec(`CREATE TABLE candidate (id TEXT PRIMARY KEY, state TEXT NOT NULL);
    INSERT INTO candidate VALUES ('a', 'released'), ('b', 'released');
    CREATE TABLE approval (id TEXT PRIMARY KEY);
    CREATE TABLE approval_event (id TEXT NOT NULL);`);
  const preview = (await db.prepare("SELECT id FROM candidate WHERE state = 'released' ORDER BY id").all()).results;
  assert.equal(preview.length, 2);
  await db.prepare("UPDATE candidate SET state = 'withdrawn' WHERE id = 'b'").run();
  const writes = await db.batch([
    db.prepare("INSERT INTO approval SELECT id FROM candidate WHERE id = 'a' AND state = 'released'"),
    db.prepare("INSERT INTO approval_event VALUES ('a')"),
    db.prepare("INSERT INTO approval SELECT id FROM candidate WHERE id = 'b' AND state = 'released'"),
    db.prepare("INSERT INTO approval_event VALUES ('b')"),
  ]);
  const approvals = (await db.prepare('SELECT * FROM approval ORDER BY id').all()).results;
  const events = (await db.prepare('SELECT * FROM approval_event ORDER BY id').all()).results;
  assert.deepEqual(writes.map(r => r.meta.changes), [1, 1, 0, 1]);
  assert.deepEqual(approvals, [{ id: 'a' }]);
  assert.deepEqual(events, [{ id: 'a' }, { id: 'b' }]);
  result.zeroRowBatch = { changes: writes.map(r => r.meta.changes), committedApprovals: approvals, committedEvents: events };
  console.log(JSON.stringify(result, null, 2));
} finally {
  db.close();
}
