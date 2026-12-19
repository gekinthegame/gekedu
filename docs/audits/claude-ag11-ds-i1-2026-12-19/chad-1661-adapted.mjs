// Run from the AG-11 worktree. No live data, only buildRichWorld's disposable fixtures.
import { resolve, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
const lib = resolve('tools/lib/deletion-manifest.mjs');
const sha = () => createHash('sha256').update(readFileSync(lib)).digest('hex');
const before = sha();
const { buildRichWorld, deleteChildWithKey } = await import(resolve('tests/helpers/data-safety-world.mjs'));
const { loadDeletionManifest: load, prepareRestoredBackup: prepare, readTrustedCheckpoint: checkpoint } = await import(lib);
const w = await buildRichWorld();
const { A, db: { sqlite }, dataDir } = w;
const handles = [];
function open(path) {
  const db = new DatabaseSync(path);
  handles.push(db);
  return db;
}
function save(name) {
  const p = join(dataDir, name + '.sqlite');
  sqlite.prepare('VACUUM INTO ?').run(p);
  return p;
}
function view(db, missing) {
  if (!missing.length) return db;
  const obj = {prepare: db.prepare.bind(db), exec: db.exec.bind(db)};
  if (!missing.includes('location')) obj.location = db.location.bind(db);
  if (!missing.includes('isTransaction')) Object.defineProperty(obj, 'isTransaction', {get: () => db.isTransaction});
  return obj;
}
function check(data, target, source) {
  try {
    const r = prepare(data, target, {currentDb: source});
    return r.ok ? 'reported success' : r.reason;
  } catch (e) {
    return 'exception: ' + e.message;
  }
}
const out = {node: process.version, helper: before, cases: []};
try {
  const early = save('early');
  const a = await A.parent.post('/api/parent/children', {displayName: 'River'});
  assert.equal(a.status, 200);
  const prior = save('prior'), stale = load(dataDir).data;
  const r = await deleteChildWithKey(A.parent, A.passkey, a.json.id, {confirmName: 'River'});
  assert.equal(r.status, 200);
  const data = load(dataDir).data;
  const target = open(prior), source = open(prior), staged = open(early), observer = open(early);
  out.expected = checkpoint(sqlite).minCommittedCount;
  assert.equal(out.expected, 1);
  for (const missing of [[], ['location'], ['isTransaction'], ['location', 'isTransaction']]) {
    const sameFile = check(stale, view(target, missing), view(source, missing));
    const row = {missing, sameFile};
    staged.exec('BEGIN');
    try {
      row.transaction = check(data, view(staged, missing), view(sqlite, missing));
      row.inside = staged.prepare('SELECT committed_count AS n FROM deletion_ledger_meta').get().n;
      row.independent = checkpoint(observer).minCommittedCount;
    } finally {
      staged.exec('ROLLBACK');
    }
    row.rolledBack = checkpoint(observer).minCommittedCount;
    out.cases.push(row);
  }
  out.control = check(data, early, sqlite);
  assert.equal(out.control, 'reported success');
  assert.equal(checkpoint(observer).minCommittedCount, 1);
} finally {
  for (const db of handles) db.close();
  w.cleanup();
  out.removed = !existsSync(dataDir);
}
assert(out.removed);
assert.equal(sha(), before);
console.log(JSON.stringify(out, null, 2));
if (process.argv.includes('--require-refusal')) {
  for (const row of out.cases) {
    for (const decision of [row.sameFile, row.transaction]) {
      assert(decision && decision !== 'reported success' && !decision.startsWith('exception: '), JSON.stringify(row));
    }
    assert.equal(row.inside, 0);
  }
}
