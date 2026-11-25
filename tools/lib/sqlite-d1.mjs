// Local stand-in for a Cloudflare D1 database, backed by Node's built-in SQLite.
// It implements only the D1 surface the API uses, with the same shapes:
//   db.prepare(sql).bind(...values) -> statement
//   statement.first() -> row | null
//   statement.all()   -> { results, meta }
//   statement.run()   -> { results, meta: { changes, last_row_id } }
//   db.batch([statements]) -> results[]   (all-or-nothing, like D1)
import { DatabaseSync } from 'node:sqlite';

const returnsRows = (sql) => /^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);

class Statement {
  constructor(db, sql, values = [], owner = null) {
    this.db = db;
    this.sql = sql;
    this.values = values;
    this.owner = owner;
  }

  bind(...values) {
    // D1 rejects undefined; do the same so a missing value cannot silently become NULL.
    if (values.some((v) => v === undefined)) throw new TypeError(`undefined bound to: ${this.sql}`);
    return new Statement(this.db, this.sql, values, this.owner);
  }

  execute() {
    // Test-only hook (set by the local server when a test asks for a forced failure). Throwing here
    // inside batch() rolls the whole batch back, exactly as a real write failure would.
    this.owner?.beforeExecute?.(this.sql);
    const prepared = this.db.prepare(this.sql);
    if (returnsRows(this.sql)) {
      const results = prepared.all(...this.values).map((row) => ({ ...row }));
      return { results, success: true, meta: { changes: Number(this.db.prepare('SELECT changes() AS n').get().n) } };
    }
    const info = prepared.run(...this.values);
    return { results: [], success: true, meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) } };
  }

  async first() { return this.execute().results[0] ?? null; }
  async all() { return this.execute(); }
  async run() { return this.execute(); }
}

export class LocalD1 {
  constructor(file) {
    this.sqlite = new DatabaseSync(file);
    this.sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  }

  prepare(sql) { return new Statement(this.sqlite, sql, [], this); }

  async batch(statements) {
    this.sqlite.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map((s) => s.execute());
      this.sqlite.exec('COMMIT');
      return results;
    } catch (err) {
      this.sqlite.exec('ROLLBACK');
      throw err;
    }
  }

  exec(sql) { this.sqlite.exec(sql); }
  close() { this.sqlite.close(); }
}
