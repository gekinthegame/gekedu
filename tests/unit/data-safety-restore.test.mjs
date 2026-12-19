// AG-11 DS-I1 restore continuity & pre-0006 unmappable backup regressions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
