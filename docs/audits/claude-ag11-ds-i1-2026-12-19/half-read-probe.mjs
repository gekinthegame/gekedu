// Does a half-read statement hold an old view while isTransaction is false?
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readTrustedCheckpoint } from './tools/lib/deletion-manifest.mjs';
const dir = mkdtempSync(path.join(tmpdir(), 'probe-'));
try {
  const file = path.join(dir, 'a.sqlite');
  const w = new DatabaseSync(file);
  w.exec("PRAGMA journal_mode=WAL; CREATE TABLE deletion_ledger_meta (id INTEGER PRIMARY KEY, manifest_id TEXT, committed_count INTEGER, last_op_id TEXT); INSERT INTO deletion_ledger_meta VALUES (1,'m',0,NULL); CREATE TABLE t(x); INSERT INTO t VALUES (1),(2),(3);");
  const r = new DatabaseSync(file, { readOnly: true });
  const it = r.prepare('SELECT x FROM t').iterate();
  it.next();
  w.exec("UPDATE deletion_ledger_meta SET committed_count=1, last_op_id='op'");
  console.log('isTransaction', r.isTransaction, 'captured', readTrustedCheckpoint(r).minCommittedCount, 'fresh', readTrustedCheckpoint(w).minCommittedCount);
  it.return?.(); r.close(); w.close();
} finally { rmSync(dir, { recursive: true, force: true }); }
