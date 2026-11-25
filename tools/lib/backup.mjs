// A verified backup of the local database, taken before a migration that rewrites tables.
//
// The database keeps recent changes in a companion file (the write-ahead log), so copying the main
// file alone can miss saved work. This uses SQLite's own backup, through the database, which
// includes everything committed so far. The backup is then opened and compared with the original,
// table by table. A backup that cannot be made or does not match stops the migration.
import { backup, DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const tablesOf = (sqlite) => sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
const schemaOf = (sqlite) => sqlite.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all().map((r) => `${r.type} ${r.name} ${r.sql}`).join('\n');

/** A fingerprint of every row of every table, plus the schema. Two databases with the same content have the same one. */
export function contentFingerprint(sqlite) {
  const hash = createHash('sha256');
  hash.update(schemaOf(sqlite));
  const tables = {};
  for (const table of tablesOf(sqlite)) {
    const rows = sqlite.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all();
    tables[table] = rows.length;
    hash.update(`\n#${table}\n`);
    for (const row of rows) hash.update(JSON.stringify(Object.entries(row).map(([k, v]) => [k, typeof v === 'bigint' ? String(v) : v instanceof Uint8Array ? Buffer.from(v).toString('hex') : v])));
  }
  return { sha256: hash.digest('hex'), tables };
}

/** Which migration files have not been applied to this database yet. */
export function pendingMigrations(db, dir) {
  const has = db.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_migration'").get();
  const applied = new Set(has ? db.sqlite.prepare('SELECT name FROM schema_migration').all().map((r) => r.name) : []);
  return readdirSync(dir).filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort().filter((f) => !applied.has(f));
}

/**
 * Take (or keep) the backup that precedes `migrationName`.
 * If a verified backup for this migration already exists it is kept untouched, so a migration that
 * failed and is tried again never replaces the first, good copy.
 * @returns {{ file: string, kept: boolean, tables: Record<string, number> }}
 */
export async function backupBefore(db, dataDir, migrationName) {
  const dir = path.join(dataDir, 'backups');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = path.join(dir, `before-${migrationName.replace(/\.sql$/, '')}.sqlite`);
  const original = contentFingerprint(db.sqlite);
  const verify = () => {
    const copy = new DatabaseSync(file, { readOnly: true });
    try {
      const integrity = copy.prepare('PRAGMA integrity_check').all().map((r) => Object.values(r)[0]).join(', ');
      if (integrity !== 'ok') throw new Error(`the backup failed its integrity check: ${integrity}`);
      const fingerprint = contentFingerprint(copy);
      if (fingerprint.sha256 !== original.sha256) throw new Error('the backup does not match the database');
      return fingerprint.tables;
    } finally { copy.close(); }
  };
  if (existsSync(file)) return { file, kept: true, tables: verify() };
  await backup(db.sqlite, file);
  // Make the backup one self-contained file: nothing of it is left in a companion file of its own.
  const made = new DatabaseSync(file);
  try { made.exec('PRAGMA journal_mode = DELETE'); } finally { made.close(); }
  return { file, kept: false, tables: verify() };
}
