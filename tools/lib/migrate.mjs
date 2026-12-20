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
  try {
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
        // SQLite undoes the transaction by itself after some errors; then there is nothing left to roll back.
        // The first cause is kept either way. If a transaction is somehow still open, the step's state is not known.
        try { db.exec('ROLLBACK'); } catch { /* judged by the line below */ }
        throw Object.assign(new Error(`migration ${name} failed: ${err.message}`), { stoppedAt: name, undone: !db.sqlite.isTransaction });
      }
      newlyApplied.push(name);
    }
    for (const name of applied.keys()) {
      if (!files.includes(name)) throw new Error(`database has migration ${name} that is missing from ${dir}`);
    }
  } catch (err) {
    // Each migration is its own transaction, so the ones before the failure in the same run are kept,
    // wherever the failure came from (a file that cannot be read, a step undone, a check after the steps).
    // The caller needs the list to say truthfully what was changed.
    throw Object.assign(err, { completed: newlyApplied });
  }
  return { applied: newlyApplied, total: files.length };
}

/** The upgrade steps a start finished, as told to the person at the terminal. */
export const keptText = (kept) => `The database was changed: ${kept.length === 1 ? 'this upgrade step was finished and kept' : 'these upgrade steps were finished and kept'}: ${kept.join(', ')}.`;

/** What a failed upgrade left behind, said only as far as it is known. Steps are kept or undone one by one, so finished ones stay. */
export function upgradeFailureText(err) {
  const kept = err.completed ?? [];
  if (err.stoppedAt && !err.undone) {
    return `${kept.length ? `${keptText(kept)} ` : ''}It is not certain what the step ${err.stoppedAt} left in the database. Do not start again; put the backup back.`;
  }
  if (kept.length === 0) return 'Nothing was changed.';
  // Only a step proven undone is promised to go on at the next start.
  return err.stoppedAt
    ? `${keptText(kept)} The step ${err.stoppedAt} was undone completely. Starting again is safe: it does not repeat a finished step and goes on from where this stopped.`
    : `${keptText(kept)} No later step was started. Starting again does not repeat a finished step; it stops at the same place until the cause above is dealt with.`;
}
