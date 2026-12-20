// AG-11 DS-I1 restore continuity & pre-0006 unmappable backup regressions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { buildRichWorld, deleteChildWithKey } from '../helpers/data-safety-world.mjs';
import { preUpgradeFamily } from '../helpers/pre-upgrade.mjs';
import { runServer } from '../helpers/server.mjs';
import { Browser, parentLogin } from '../helpers/client.mjs';
import {
  MANIFEST_FILE, loadDeletionManifest, prepareRestoredBackup,
  readTrustedCheckpoint, reconcileDeletionManifest, verifyBackupAgainstManifest,
} from '../../tools/lib/deletion-manifest.mjs';

const sha256File = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const metaOf = (db) => ({ ...db.prepare('SELECT manifest_id, committed_count, last_op_id FROM deletion_ledger_meta WHERE id = 1').get() });

test('DS-I1: repeated restore preserves trusted checkpoint and blocks stale second restore', async () => {
  const w = await buildRichWorld();
  const stageDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-chain-'));
  const opened = [];
  const vacuumCopy = (name) => {
    const dest = path.join(stageDir, `${name}.sqlite`);
    w.db.sqlite.prepare('VACUUM INTO ?').run(dest);
    return dest;
  };
  try {
    const beforePath = vacuumCopy('before-add');
    const beforeUnpreparedPath = vacuumCopy('before-unprepared');
    const beforeIndependentPath = vacuumCopy('before-independent');

    const added = await w.A.parent.post('/api/parent/children', { displayName: 'River' });
    assert.equal(added.status, 200);
    const withChildPath = vacuumCopy('after-add');
    const staleManifest = loadDeletionManifest(w.dataDir).data;

    assert.equal((await deleteChildWithKey(w.A.parent, w.A.passkey, added.json.id)).status, 200);
    const { file: manifestFile, data: latestManifest } = loadDeletionManifest(w.dataDir);
    const latestRaw = readFileSync(manifestFile, 'utf8');
    const trusted = readTrustedCheckpoint(w.db);
    assert.equal(trusted.minCommittedCount, 1);
    assert.ok(trusted.expectedLastOpId);

    const withChildDb = new DatabaseSync(withChildPath);
    const beforeUnpreparedDb = new DatabaseSync(beforeUnpreparedPath);
    opened.push(withChildDb, beforeUnpreparedDb);

    // Missing trusted continuity or self-source is refused.
    assert.deepEqual(verifyBackupAgainstManifest(staleManifest, withChildDb, {}), { ok: false, reason: 'trusted_continuity_required', matches: [] });
    assert.deepEqual(prepareRestoredBackup(latestManifest, beforePath, {}), { ok: false, reason: 'trusted_continuity_required', matches: [] });
    assert.deepEqual(prepareRestoredBackup(latestManifest, w.db.sqlite, { currentDb: w.db }), { ok: false, reason: 'trusted_source_required', matches: [] });

    // Unresolved pending entry cannot be used to infer committed history.
    const withPending = structuredClone(latestManifest);
    withPending.entries[0].state = 'pending';
    assert.equal(prepareRestoredBackup(withPending, beforePath, { currentDb: w.db }).reason, 'resolve_before_staging');
    assert.equal(verifyBackupAgainstManifest(withPending, beforeUnpreparedDb, { currentDb: w.db }).reason, 'resolve_before_staging');

    // Second backup containing deleted child is blocked by latest manifest.
    const badSecond = prepareRestoredBackup(latestManifest, withChildDb, { currentDb: w.db });
    assert.equal(badSecond.ok, false);
    assert.equal(badSecond.reason, 'tombstone_match');

    // Unprepared older backup fails closed on startup reconcile when DB checkpoint lags manifest.
    await assert.rejects(() => reconcileDeletionManifest(w.dataDir, beforeUnpreparedDb), /behind the deletion manifest/);

    // Prepare first backup (file path mode closes & reopens read-only to confirm persisted checkpoint).
    const prepFile = prepareRestoredBackup(latestManifest, beforePath, { currentDb: w.db });
    assert.equal(prepFile.ok, true);
    assert.deepEqual(prepFile.checkpoint, trusted);

    // Also confirm preparation using an independent checkpoint object (no live DB handle).
    const prepIndependent = prepareRestoredBackup(latestManifest, beforeIndependentPath, trusted);
    assert.equal(prepIndependent.ok, true);
    assert.deepEqual(prepIndependent.checkpoint, trusted);

    // Restored DB retains committed_count = 1 and last_op_id after reconcile and blocks subsequent stale restore.
    const restoredDb = new DatabaseSync(beforePath);
    opened.push(restoredDb);
    assert.deepEqual(metaOf(restoredDb), {
      manifest_id: trusted.expectedManifestId,
      committed_count: 1,
      last_op_id: trusted.expectedLastOpId,
    });
    await reconcileDeletionManifest(w.dataDir, restoredDb);
    assert.equal(metaOf(restoredDb).committed_count, 1);
    assert.equal(metaOf(restoredDb).last_op_id, trusted.expectedLastOpId);

    assert.equal(verifyBackupAgainstManifest(staleManifest, withChildDb, { currentDb: restoredDb }).reason, 'stale_manifest');
    assert.equal(prepareRestoredBackup(staleManifest, withChildDb, { currentDb: restoredDb }).reason, 'stale_manifest');
    assert.equal(verifyBackupAgainstManifest(latestManifest, withChildDb, { currentDb: restoredDb }).reason, 'tombstone_match');

    try {
      writeFileSync(manifestFile, `${JSON.stringify(staleManifest, null, 2)}\n`);
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, restoredDb), /stale/i);
    } finally {
      writeFileSync(manifestFile, latestRaw);
    }

    // Post-0006 / pre-0016 stable-ID backup verifies with trusted continuity but requires offline 0016 upgrade before checkpointing.
    const stableLegacy = new DatabaseSync(':memory:');
    opened.push(stableLegacy);
    stableLegacy.exec('CREATE TABLE family (id TEXT PRIMARY KEY); CREATE TABLE child (id TEXT PRIMARY KEY);');
    stableLegacy.prepare('INSERT INTO family (id) VALUES (?)').run(w.A.familyId);
    assert.equal(verifyBackupAgainstManifest(latestManifest, stableLegacy, trusted).ok, true);
    assert.equal(prepareRestoredBackup(latestManifest, stableLegacy, trusted).reason, 'pre_0016_backup_requires_offline_upgrade');

    // Independent source enforcement: same file via path or second handle is refused for both verify and prepare (DS-I1).
    const selfHandle = new DatabaseSync(withChildPath);
    const secondHandle = new DatabaseSync(withChildPath);
    const separatePriorPath = path.join(stageDir, 'separate-prior.sqlite');
    copyFileSync(beforeUnpreparedPath, separatePriorPath);
    const separatePriorDb = new DatabaseSync(separatePriorPath, { readOnly: true });
    opened.push(selfHandle, secondHandle, separatePriorDb);

    assert.equal(verifyBackupAgainstManifest(staleManifest, selfHandle, { currentDb: selfHandle }).reason, 'trusted_source_required');
    assert.equal(verifyBackupAgainstManifest(staleManifest, secondHandle, { currentDb: selfHandle }).reason, 'trusted_source_required');
    assert.equal(prepareRestoredBackup(staleManifest, selfHandle, { currentDb: selfHandle }).reason, 'trusted_source_required');
    assert.equal(prepareRestoredBackup(staleManifest, withChildPath, { currentDb: selfHandle }).reason, 'trusted_source_required');
    assert.equal(prepareRestoredBackup(staleManifest, secondHandle, { currentDb: selfHandle }).reason, 'trusted_source_required');

    // Conflicting sources (stale currentDb at count 0 + checkpoint at count 1) are refused; matching sources pass.
    assert.equal(prepareRestoredBackup(staleManifest, withChildPath, { ...trusted, currentDb: separatePriorDb }).reason, 'conflicting_sources');
    assert.equal(prepareRestoredBackup(staleManifest, withChildPath, { ...trusted, expectedLastOpId: 'wrong-op', currentDb: w.db }).reason, 'conflicting_sources');
    const cleanMatchPath = path.join(stageDir, 'clean-match.sqlite');
    copyFileSync(beforeUnpreparedPath, cleanMatchPath);
    assert.equal(prepareRestoredBackup(latestManifest, cleanMatchPath, { ...trusted, currentDb: w.db }).ok, true);

    // Open transaction on staged handle or source DB is refused (no false success before durable commit).
    const txnPath = path.join(stageDir, 'open-txn.sqlite');
    copyFileSync(beforeUnpreparedPath, txnPath);
    const txnDb = new DatabaseSync(txnPath);
    const readerDb = new DatabaseSync(txnPath, { readOnly: true });
    opened.push(txnDb, readerDb);
    txnDb.exec('BEGIN');
    assert.equal(prepareRestoredBackup(latestManifest, txnDb, { currentDb: w.db }).reason, 'open_transaction');
    assert.equal(metaOf(readerDb).committed_count, 0);
    txnDb.exec('ROLLBACK');
    assert.equal(metaOf(readerDb).committed_count, 0);

    const srcTxnDb = new DatabaseSync(cleanMatchPath);
    opened.push(srcTxnDb);
    srcTxnDb.exec('BEGIN');
    assert.equal(prepareRestoredBackup(latestManifest, txnDb, { currentDb: srcTxnDb }).reason, 'trusted_source_in_transaction');
    srcTxnDb.exec('ROLLBACK');

    // Disk-backed handle prepare succeeds and is visible to an independent read-only reader.
    const handlePrep = prepareRestoredBackup(latestManifest, txnDb, { currentDb: w.db });
    assert.equal(handlePrep.ok, true);
    assert.equal(metaOf(readerDb).committed_count, 1);
    assert.equal(metaOf(readerDb).last_op_id, trusted.expectedLastOpId);

    // Missing Node SQLite restore capabilities (location / isTransaction) refuse explicitly without writing (DS-I1).
    const capPath = path.join(stageDir, 'cap-check.sqlite');
    copyFileSync(beforeUnpreparedPath, capPath);
    const capDb = new DatabaseSync(capPath);
    const capReader = new DatabaseSync(capPath, { readOnly: true });
    opened.push(capDb, capReader);
    const wrapCaps = (db, missing) => {
      const obj = { prepare: db.prepare.bind(db), exec: db.exec.bind(db) };
      if (!missing.includes('location')) obj.location = db.location.bind(db);
      if (!missing.includes('isTransaction')) Object.defineProperty(obj, 'isTransaction', { get: () => db.isTransaction });
      return obj;
    };
    for (const missing of [['location'], ['isTransaction'], ['location', 'isTransaction']]) {
      assert.equal(verifyBackupAgainstManifest(staleManifest, wrapCaps(selfHandle, missing), { currentDb: wrapCaps(secondHandle, missing) }).reason, 'sqlite_restore_capabilities_required');
      assert.equal(prepareRestoredBackup(staleManifest, wrapCaps(selfHandle, missing), { currentDb: wrapCaps(secondHandle, missing) }).reason, 'sqlite_restore_capabilities_required');
      capDb.exec('BEGIN');
      try {
        assert.equal(prepareRestoredBackup(latestManifest, wrapCaps(capDb, missing), { currentDb: wrapCaps(w.db.sqlite, missing) }).reason, 'sqlite_restore_capabilities_required');
        assert.equal(metaOf(capDb).committed_count, 0);
        assert.equal(metaOf(capReader).committed_count, 0);
      } finally {
        capDb.exec('ROLLBACK');
      }
    }
  } finally {
    for (const db of opened) db.close();
    rmSync(stageDir, { recursive: true, force: true });
    w.cleanup();
  }
});

test('DS-I1: pre-0006 unmappable backup is refused offline and blocked before migration 0006', async () => {
  const old = await preUpgradeFamily();
  const stage = mkdtempSync(path.join(tmpdir(), 'gek-ds-pre0006-'));
  let server;
  let staged;
  try {
    server = await runServer({ args: old.args });
    const parent = new Browser(server);
    assert.equal((await parentLogin(parent, old.passkeys.discoverable)).status, 200);
    const me = (await parent.get('/api/parent/me')).json;
    const oldId = me.children[0].id;
    assert.equal((await deleteChildWithKey(parent, old.passkeys.discoverable, oldId, { confirmName: old.studentName })).status, 200);
    const backupFile = server.backup.file;
    await server.stop();
    server = null;

    const { file: manifestFile, data: latestManifest } = loadDeletionManifest(old.dataDir);
    const currentDb = new DatabaseSync(path.join(old.dataDir, 'gek.sqlite'), { readOnly: true });
    const backupDb = new DatabaseSync(backupFile, { readOnly: true });
    try {
      const trusted = readTrustedCheckpoint(currentDb);
      assert.equal(verifyBackupAgainstManifest(latestManifest, backupDb, { ...trusted, currentDb }).reason, 'legacy_unmappable_schema');
      assert.equal(prepareRestoredBackup(latestManifest, backupDb, { ...trusted, currentDb }).reason, 'legacy_unmappable_schema');
    } finally {
      currentDb.close();
      backupDb.close();
    }

    copyFileSync(backupFile, path.join(stage, 'gek.sqlite'));
    copyFileSync(manifestFile, path.join(stage, MANIFEST_FILE));
    await assert.rejects(
      async () => { staged = await runServer({ args: [...old.args.slice(0, -1), stage] }); },
      /legacy_review_required/,
    );
    const after = new DatabaseSync(path.join(stage, 'gek.sqlite'), { readOnly: true });
    try {
      assert.equal(after.prepare('SELECT max(name) AS last FROM schema_migration').get().last, '0005_one_switch_outcome.sql');
    } finally {
      after.close();
    }
  } finally {
    await server?.stop();
    await staged?.stop();
    old.remove();
    rmSync(stage, { recursive: true, force: true });
  }
});

test('DS-I1a: readTrustedCheckpoint refuses active read transactions and missing capabilities', async () => {
  const w = await buildRichWorld();
  const stageDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-i1a-'));
  const opened = [];
  const wrapCaps = (db, missing) => {
    const obj = { prepare: db.prepare.bind(db), exec: db.exec.bind(db) };
    if (!missing.includes('location')) obj.location = db.location.bind(db);
    if (!missing.includes('isTransaction')) Object.defineProperty(obj, 'isTransaction', { get: () => db.isTransaction });
    return obj;
  };
  try {
    const added = await w.A.parent.post('/api/parent/children', { displayName: 'River' });
    assert.equal(added.status, 200);
    const priorPath = path.join(stageDir, 'prior.sqlite');
    w.db.sqlite.prepare('VACUUM INTO ?').run(priorPath);
    const archivedManifest = loadDeletionManifest(w.dataDir).data;

    const reader = new DatabaseSync(w.db.sqlite.location(), { readOnly: true });
    opened.push(reader);
    reader.exec('BEGIN');
    assert.equal(reader.prepare('SELECT committed_count AS n FROM deletion_ledger_meta WHERE id = 1').get().n, 0);

    assert.equal((await deleteChildWithKey(w.A.parent, w.A.passkey, added.json.id, { confirmName: 'River' })).status, 200);
    const live = readTrustedCheckpoint(w.db);
    assert.equal(live.minCommittedCount, 1);

    assert.throws(() => readTrustedCheckpoint(reader), /trusted_source_in_transaction/);
    const priorCheck = new DatabaseSync(priorPath, { readOnly: true });
    opened.push(priorCheck);
    assert.equal(verifyBackupAgainstManifest(archivedManifest, priorCheck, { currentDb: reader }).reason, 'trusted_source_in_transaction');
    assert.equal(prepareRestoredBackup(archivedManifest, priorPath, { currentDb: reader }).reason, 'trusted_source_in_transaction');

    for (const missing of [['location'], ['isTransaction'], ['location', 'isTransaction']]) {
      assert.throws(() => readTrustedCheckpoint(wrapCaps(reader, missing)), /sqlite_restore_capabilities_required/);
    }

    reader.exec('ROLLBACK');
    assert.deepEqual(readTrustedCheckpoint(reader), live);

    // A half-read statement keeps an older view while isTransaction stays false: refused, never exported.
    const second = await w.A.parent.post('/api/parent/children', { displayName: 'Brook' });
    assert.equal(second.status, 200);
    const rows = reader.prepare('SELECT id FROM child').iterate();
    assert.equal(rows.next().done, false);
    assert.equal((await deleteChildWithKey(w.A.parent, w.A.passkey, second.json.id, { confirmName: 'Brook' })).status, 200);
    const later = readTrustedCheckpoint(w.db);
    assert.equal(later.minCommittedCount, 2);
    assert.equal(reader.isTransaction, false);
    assert.equal(reader.prepare('SELECT committed_count AS n FROM deletion_ledger_meta WHERE id = 1').get().n, 1);
    assert.throws(() => readTrustedCheckpoint(reader), /trusted_source_stale_view/);
    const priorDb = new DatabaseSync(priorPath, { readOnly: true });
    opened.push(priorDb);
    assert.equal(verifyBackupAgainstManifest(archivedManifest, priorDb, { currentDb: reader }).reason, 'trusted_source_stale_view');
    assert.equal(prepareRestoredBackup(archivedManifest, priorPath, { currentDb: reader }).reason, 'trusted_source_stale_view');
    rows.return();
    assert.deepEqual(readTrustedCheckpoint(reader), later);

    // A source that is not a file cannot be read afresh, so it is refused.
    const memory = new DatabaseSync(':memory:');
    opened.push(memory);
    memory.exec("CREATE TABLE deletion_ledger_meta (id INTEGER PRIMARY KEY, manifest_id TEXT, committed_count INTEGER, last_op_id TEXT)");
    assert.throws(() => readTrustedCheckpoint(memory), /file_backed_source_required/);
    assert.equal(prepareRestoredBackup(archivedManifest, priorPath, { currentDb: memory }).reason, 'file_backed_source_required');
  } finally {
    for (const db of opened) db.close();
    rmSync(stageDir, { recursive: true, force: true });
    w.cleanup();
  }
});

test('DS-I1b: prepareRestoredBackup produces a self-contained single file and refuses busy WAL checkpoints', async () => {
  const w = await buildRichWorld();
  const stageDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-i1b-'));
  const opened = [];
  try {
    const cleanPath = path.join(stageDir, 'clean.sqlite');
    w.db.sqlite.prepare('VACUUM INTO ?').run(cleanPath);
    const added = await w.A.parent.post('/api/parent/children', { displayName: 'River' });
    assert.equal(added.status, 200);
    assert.equal((await deleteChildWithKey(w.A.parent, w.A.passkey, added.json.id, { confirmName: 'River' })).status, 200);
    const latestManifest = loadDeletionManifest(w.dataDir).data;
    const live = readTrustedCheckpoint(w.db);
    assert.equal(live.minCommittedCount, 1);

    for (const mode of ['path', 'writer-last', 'reader-last']) {
      const stagedPath = path.join(stageDir, `${mode}.sqlite`);
      copyFileSync(cleanPath, stagedPath);
      const staged = new DatabaseSync(stagedPath);
      assert.equal(staged.prepare('PRAGMA journal_mode = WAL').get().journal_mode, 'wal');
      if (mode === 'path') staged.close();

      const res = prepareRestoredBackup(latestManifest, mode === 'path' ? stagedPath : staged, live);
      assert.equal(res.ok, true, `${mode}: ${JSON.stringify(res)}`);
      assert.equal(realpathSync(res.promotionPath), realpathSync(stagedPath));
      assert.equal(res.promotionSha256, sha256File(stagedPath), `${mode}: the hash names the file that was verified`);

      const observer = new DatabaseSync(stagedPath, { readOnly: true });
      assert.equal(readTrustedCheckpoint(observer).minCommittedCount, 1);
      if (mode === 'writer-last') observer.close();
      if (mode !== 'path') staged.close();
      if (mode === 'reader-last') observer.close();

      const walBytes = existsSync(`${stagedPath}-wal`) ? statSync(`${stagedPath}-wal`).size : 0;
      assert.equal(walBytes, 0, `${mode} left ${walBytes} WAL bytes`);

      const promotedPath = path.join(stageDir, `${mode}-promoted.sqlite`);
      copyFileSync(stagedPath, promotedPath);
      const promoted = new DatabaseSync(promotedPath);
      try {
        assert.equal(readTrustedCheckpoint(promoted).minCommittedCount, 1);
        await reconcileDeletionManifest(w.dataDir, promoted);
      } finally {
        promoted.close();
      }
    }

    // Busy WAL checkpoint (reader holding pre-update snapshot) must refuse and never delete -wal.
    const busyPath = path.join(stageDir, 'busy.sqlite');
    copyFileSync(cleanPath, busyPath);
    const busyWriter = new DatabaseSync(busyPath);
    assert.equal(busyWriter.prepare('PRAGMA journal_mode = WAL').get().journal_mode, 'wal');
    const busyReader = new DatabaseSync(busyPath, { readOnly: true });
    opened.push(busyWriter, busyReader);
    busyReader.exec('BEGIN');
    assert.equal(busyReader.prepare('SELECT committed_count AS n FROM deletion_ledger_meta WHERE id = 1').get().n, 0);
    const busyRes = prepareRestoredBackup(latestManifest, busyWriter, live);
    assert.equal(busyRes.ok, false);
    assert.equal(busyRes.reason, 'wal_checkpoint_incomplete');
    assert.ok(existsSync(`${busyPath}-wal`) && statSync(`${busyPath}-wal`).size > 0, '-wal must not be discarded');
    busyReader.exec('ROLLBACK');

    // Explicit outputPath writes a self-contained single file and refuses overwriting an existing file.
    const outSrcPath = path.join(stageDir, 'out-src.sqlite');
    const outDestPath = path.join(stageDir, 'out-promotion.sqlite');
    copyFileSync(cleanPath, outSrcPath);
    const outRes = prepareRestoredBackup(latestManifest, outSrcPath, { ...live, outputPath: outDestPath });
    assert.equal(outRes.ok, true);
    assert.equal(realpathSync(outRes.promotionPath), realpathSync(outDestPath));
    assert.equal(outRes.promotionSha256, sha256File(outDestPath));
    assert.equal(existsSync(`${outDestPath}-wal`), false);
    assert.equal(existsSync(`${outDestPath}-shm`), false);
    assert.equal(prepareRestoredBackup(latestManifest, outSrcPath, { ...live, outputPath: outDestPath }).reason, 'output_path_exists');
    const outDb = new DatabaseSync(outDestPath);
    opened.push(outDb);
    assert.equal(readTrustedCheckpoint(outDb).minCommittedCount, 1);
    await reconcileDeletionManifest(w.dataDir, outDb);

    // Isolated single-file copy verification must refuse when the file at promotionPath lacks the checkpoint.
    const realPath = path.join(stageDir, 'real.sqlite');
    const stalePath = path.join(stageDir, 'stale-target.sqlite');
    copyFileSync(cleanPath, realPath);
    copyFileSync(cleanPath, stalePath);
    const realDb = new DatabaseSync(realPath);
    opened.push(realDb);
    const spoofed = {
      prepare: realDb.prepare.bind(realDb),
      exec: realDb.exec.bind(realDb),
      location: () => stalePath,
      get isTransaction() { return realDb.isTransaction; },
    };
    assert.throws(() => prepareRestoredBackup(latestManifest, spoofed, live), /checkpoint verification failed/i);

    // An output file that fails the isolated check is removed, so it cannot be promoted by mistake.
    const lostSrcPath = path.join(stageDir, 'lost-src.sqlite');
    const lostDestPath = path.join(stageDir, 'lost-promotion.sqlite');
    copyFileSync(cleanPath, lostSrcPath);
    const lostDb = new DatabaseSync(lostSrcPath);
    opened.push(lostDb);
    const losing = {
      prepare: (sql) => (sql === 'VACUUM INTO ?' ? { run: (dest) => copyFileSync(cleanPath, dest) } : lostDb.prepare(sql)),
      exec: lostDb.exec.bind(lostDb),
      location: () => lostSrcPath,
      get isTransaction() { return lostDb.isTransaction; },
    };
    assert.throws(() => prepareRestoredBackup(latestManifest, losing, { ...live, outputPath: lostDestPath }), /checkpoint verification failed/i);
    assert.equal(existsSync(lostDestPath), false, 'a failed output must not be left behind');
  } finally {
    for (const db of opened) db.close();
    rmSync(stageDir, { recursive: true, force: true });
    w.cleanup();
  }
});
