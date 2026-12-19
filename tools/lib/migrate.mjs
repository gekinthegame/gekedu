// Applies api/migrations/*.sql in name order to a local database, once each, and refuses to continue
// if an already-applied migration file has since been edited. Hosted D1 applies the same files with
// `wrangler d1 migrations apply` (see docs/ARCHITECTURE.md).
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

/** @param {{ failAfter?: string, alongside?: Record<string, (db: object) => void> }} options `alongside`: what has to be stored together with a migration, by its file name; both are kept or neither */
export function migrate(db, dir, { failAfter = null, alongside = {} } = {}) {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY, sha256 TEXT NOT NULL, applied_at INTEGER NOT NULL)');
  const applied = new Map(db.sqlite.prepare('SELECT name, sha256 FROM schema_migration').all().map((r) => [r.name, r.sha256]));
  const files = readdirSync(dir).filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f)).sort();
  if (files.length === 0) throw new Error(`no migrations found in ${dir}`);
  const newlyApplied = [];
  for (const name of files) {
    const sql = readFileSync(path.join(dir, name), 'utf8');
    const sha256 = createHash('sha256').update(sql).digest('hex');
    if (applied.has(name)) {
      if (applied.get(name) !== sha256) {
        throw new Error(`migration ${name} was changed after it was applied; add a new migration instead of editing an old one`);
      }
      continue;
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      alongside[name]?.(db);
      // Tests only: fail after the statements ran, inside the transaction, to prove the rollback.
      if (failAfter === name) throw new Error('forced test failure');
      db.sqlite.prepare('INSERT INTO schema_migration (name, sha256, applied_at) VALUES (?, ?, ?)').run(name, sha256, Date.now());
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      // Each migration is its own transaction, so the ones before this one in the same run are kept.
      // The caller needs both lists to say truthfully what was changed.
      throw Object.assign(new Error(`migration ${name} failed: ${err.message}`), { stoppedAt: name, completed: newlyApplied });
    }
    newlyApplied.push(name);
  }
  for (const name of applied.keys()) {
    if (!files.includes(name)) throw new Error(`database has migration ${name} that is missing from ${dir}`);
  }
  return { applied: newlyApplied, total: files.length };
}
