// Plan-review experiment only. Creates a new synthetic SQLite database under the output folder.
// Run from the repository root; never opens .local-data-v2 or any existing family database.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { DatabaseSync, backup } from 'node:sqlite';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = process.env.GEK_AUDIT_OUTPUT;
assert.ok(out, 'Set GEK_AUDIT_OUTPUT to a new temporary output directory');
const { LocalD1 } = await import(pathToFileURL(path.join(process.cwd(), 'tools/lib/sqlite-d1.mjs')));
const stateDir = path.join(out, 'synthetic-db');
mkdirSync(stateDir); // Refuse to overwrite an earlier experiment.
const livePath = path.join(stateDir, 'live.sqlite');
const live = new LocalD1(livePath);
let rawCopy;
let snapshot;
try {
  live.exec('CREATE TABLE audit_marker (id INTEGER PRIMARY KEY, value TEXT NOT NULL)');
  live.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  live.exec("INSERT INTO audit_marker VALUES (1, 'committed synthetic row')");
  const count = db => db.prepare('SELECT COUNT(*) AS n FROM audit_marker').get().n;
  const walBytes = statSync(livePath + '-wal').size;
  assert.ok(walBytes > 0);
  const rawPath = path.join(stateDir, 'main-file-only.sqlite');
  copyFileSync(livePath, rawPath);
  rawCopy = new DatabaseSync(rawPath, { readOnly: true });
  const safePath = path.join(stateDir, 'sqlite-backup.sqlite');
  await backup(live.sqlite, safePath);
  snapshot = new DatabaseSync(safePath, { readOnly: true });
  const result = { node: process.version, walBytes, originalRows: count(live.sqlite),
    copiedMainFileRows: count(rawCopy), sqliteBackupRows: count(snapshot),
    meaning: 'A main-file-only copy missed a committed WAL row; the SQLite backup retained it.' };
  writeFileSync(path.join(out, 'wal-backup.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
  assert.equal(result.originalRows, 1);
  assert.equal(result.copiedMainFileRows, 0);
  assert.equal(result.sqliteBackupRows, 1);
} finally {
  snapshot?.close();
  rawCopy?.close();
  live.close();
}
