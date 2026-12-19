/** Durable non-PII deletion tombstone ledger outside SQLite (docs/RESTORE.md, AG-11 DS-1 / DS-6). */
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

export const MANIFEST_FILE = 'deletion-manifest.json';

const LEDGER_STATES = new Set(['pending', 'committed', 'rolled_back']);
const UNSUPPORTED_DIR_FSYNC = new Set(['EINVAL', 'ENOTSUP', 'EOPNOTSUPP']);
const HASH_RE = /^[0-9a-f]{64}$/;
const dirLocks = new Map();

/** Serialize asynchronous ledger operations targeting the same data directory. */
function withDirLock(dataDir, fn) {
  const key = path.resolve(dataDir);
  const prev = dirLocks.get(key) ?? Promise.resolve();
  const next = prev.then(fn);
  const tail = next.catch(() => {});
  const settled = tail.then(() => { if (dirLocks.get(key) === settled) dirLocks.delete(key); });
  dirLocks.set(key, settled);
  return next;
}

export function tombstoneDigest(salt, kind, id) {
  return createHash('sha256').update(`${salt}:${kind}:${id}`, 'utf8').digest('hex');
}

function validateEntry(entry, file) {
  if (!entry || typeof entry !== 'object') throw new Error(`Invalid deletion ledger entry in ${file}`);
  if (typeof entry.opId !== 'string' || entry.opId.length === 0) throw new Error(`Invalid deletion ledger opId in ${file}`);
  if (entry.kind !== 'family' && entry.kind !== 'child') throw new Error(`Invalid deletion ledger kind in ${file}`);
  if (typeof entry.hash !== 'string' || !HASH_RE.test(entry.hash)) throw new Error(`Invalid deletion ledger hash in ${file}`);
  if (!LEDGER_STATES.has(entry.state)) throw new Error(`Invalid deletion ledger state in ${file}`);
  if (!Number.isFinite(entry.at) || !Number.isFinite(entry.updatedAt)) throw new Error(`Invalid deletion ledger timestamp in ${file}`);
}

function validateManifestData(parsed, file) {
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) throw new Error(`Invalid deletion tombstone manifest at ${file}`);
  if (typeof parsed.manifestId !== 'string' || parsed.manifestId.length === 0) throw new Error(`Invalid manifestId at ${file}`);
  if (typeof parsed.salt !== 'string' || parsed.salt.length === 0) throw new Error(`Invalid salt at ${file}`);
  if (!Array.isArray(parsed.entries)) throw new Error(`Invalid entries array at ${file}`);
  for (const entry of parsed.entries) validateEntry(entry, file);
  return parsed;
}

function writeManifestAtomic(dataDir, file, data) {
  const tmp = `${file}.tmp.${process.pid}.${randomBytes(6).toString('hex')}`;
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    writeFileSync(fd, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    fsyncSync(fd);
  } catch (err) {
    closeSync(fd);
    rmSync(tmp, { force: true });
    throw err;
  }
  closeSync(fd);
  try {
    renameSync(tmp, file);
  } catch (err) {
    rmSync(tmp, { force: true });
    throw err;
  }
  let dirFd;
  try {
    dirFd = openSync(dataDir, 'r');
    fsyncSync(dirFd);
  } catch (err) {
    if (!UNSUPPORTED_DIR_FSYNC.has(err?.code)) throw err;
  } finally {
    if (dirFd !== undefined) closeSync(dirFd);
  }
}

function hasTable(sqlite, name) {
  return Boolean(sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));
}

function activeEntryCount(data) {
  let count = 0;
  for (const entry of data.entries) {
    if (entry.state === 'committed' || entry.state === 'pending') count += 1;
  }
  return count;
}

function committedEntryCount(data) {
  let count = 0;
  for (const entry of data.entries) {
    if (entry.state === 'committed') count += 1;
  }
  return count;
}

function lastCommittedOpId(data) {
  for (let i = data.entries.length - 1; i >= 0; i -= 1) {
    if (data.entries[i].state === 'committed') return data.entries[i].opId;
  }
  return null;
}

function checkLedgerMeta(data, meta) {
  if (!meta || data.manifestId !== meta.manifest_id) return 'manifest_mismatch';
  if (activeEntryCount(data) < (meta.committed_count ?? 0)) return 'stale_manifest';
  if (meta.last_op_id && !data.entries.some((e) => e.opId === meta.last_op_id && (e.state === 'committed' || e.state === 'pending'))) {
    return 'stale_manifest';
  }
  return null;
}

function assertLedgerMatchesMeta(data, meta) {
  const problem = checkLedgerMeta(data, meta);
  if (problem === 'manifest_mismatch') throw new Error('Deletion tombstone manifest does not match this database');
  if (problem === 'stale_manifest') {
    throw new Error('Deletion tombstone manifest is stale (missing committed deletions); keep older backups offline');
  }
}

function readLedgerMetaRow(sqlite) {
  if (!hasTable(sqlite, 'deletion_ledger_meta')) return null;
  return sqlite.prepare('SELECT manifest_id, committed_count, last_op_id FROM deletion_ledger_meta WHERE id = 1').get() ?? null;
}

/** Read the trusted continuity checkpoint from a current post-0016 database. */
export function readTrustedCheckpoint(db) {
  const row = readLedgerMetaRow(db?.sqlite ?? db);
  if (!row) throw new Error('Trusted deletion ledger checkpoint is missing from the source database');
  return {
    expectedManifestId: row.manifest_id,
    minCommittedCount: row.committed_count,
    expectedLastOpId: row.last_op_id,
  };
}

function hasSqliteRestoreCapabilities(db) {
  return typeof db?.location === 'function' && typeof db?.isTransaction === 'boolean';
}

function sameDatabaseFile(a, b) {
  if (a === b) return true;
  if (typeof a?.location !== 'function' || typeof b?.location !== 'function') return false;
  const locA = a.location();
  const locB = b.location();
  if (!locA || !locB) return false;
  const stA = statSync(locA, { bigint: true });
  const stB = statSync(locB, { bigint: true });
  return stA.dev === stB.dev && stA.ino === stB.ino;
}

function resolveTrustedMeta(options, excludeSqlite = null) {
  if (options.currentDb) {
    const src = options.currentDb?.sqlite ?? options.currentDb;
    if (!hasSqliteRestoreCapabilities(src) || (excludeSqlite && !hasSqliteRestoreCapabilities(excludeSqlite))) {
      return { error: 'sqlite_restore_capabilities_required' };
    }
    if (src.isTransaction) return { error: 'trusted_source_in_transaction' };
    if (excludeSqlite && sameDatabaseFile(src, excludeSqlite)) return { error: 'trusted_source_required' };
    const meta = readLedgerMetaRow(src);
    if (!meta) return { error: 'trusted_continuity_required' };
    if ('expectedManifestId' in options && options.expectedManifestId !== undefined && options.expectedManifestId !== meta.manifest_id) {
      return { error: 'manifest_mismatch' };
    }
    if (('minCommittedCount' in options && options.minCommittedCount !== undefined && options.minCommittedCount !== meta.committed_count)
      || ('expectedLastOpId' in options && options.expectedLastOpId !== undefined && options.expectedLastOpId !== meta.last_op_id)) {
      return { error: 'conflicting_sources' };
    }
    return { meta };
  }
  const hasId = typeof options.expectedManifestId === 'string' && options.expectedManifestId.length > 0;
  const hasCount = Number.isInteger(options.minCommittedCount) && options.minCommittedCount >= 0;
  const hasLastOp = options.minCommittedCount === 0
    ? options.expectedLastOpId === null
    : (typeof options.expectedLastOpId === 'string' && options.expectedLastOpId.length > 0);
  if (hasId && hasCount && hasLastOp) {
    return {
      meta: {
        manifest_id: options.expectedManifestId,
        committed_count: options.minCommittedCount,
        last_op_id: options.expectedLastOpId,
      },
    };
  }
  return { error: 'trusted_continuity_required' };
}

function checkManifestMatchesTrusted(manifestData, trustedMeta) {
  const problem = checkLedgerMeta(manifestData, trustedMeta);
  if (problem) return problem;
  if (manifestData.entries.some((e) => e.state === 'pending') || committedEntryCount(manifestData) !== trustedMeta.committed_count) {
    return 'resolve_before_staging';
  }
  return null;
}

/** Read and validate an existing manifest (or initialize when `allowCreate: true` and missing). */
export function loadDeletionManifest(dataDir, { allowCreate = false } = {}) {
  const file = path.join(dataDir, MANIFEST_FILE);
  if (!existsSync(file)) {
    if (!allowCreate) throw new Error(`Deletion tombstone manifest is missing at ${file}`);
    const fresh = {
      version: 2,
      manifestId: randomBytes(16).toString('hex'),
      salt: randomBytes(32).toString('hex'),
      entries: [],
    };
    writeManifestAtomic(dataDir, file, fresh);
    return { file, data: fresh };
  }
  const parsed = JSON.parse(readFileSync(file, 'utf8'));
  return { file, data: validateManifestData(parsed, file) };
}

/** Serialized 3-phase external deletion ledger (`stage` before commit, then `commit` or `rollback`). */
export function createDeletionLedger(dataDir, { expectedManifestId: pinnedManifestId = null } = {}) {
  const assertPinned = (data, expectedManifestId) => {
    const want = expectedManifestId ?? pinnedManifestId;
    if (want && data.manifestId !== want) throw new Error('Deletion tombstone manifest does not match this database');
    return want;
  };
  const transition = (opId, targetState, at, { expectedManifestId = null } = {}) => withDirLock(dataDir, () => {
    const { file, data } = loadDeletionManifest(dataDir, { allowCreate: false });
    assertPinned(data, expectedManifestId);
    const entry = data.entries.find((e) => e.opId === opId);
    if (!entry) throw new Error(`Unknown deletion ledger operation: ${opId}`);
    if (entry.state === targetState) return;
    if (entry.state !== 'pending') throw new Error(`Cannot move deletion ${opId} from ${entry.state} to ${targetState}`);
    entry.state = targetState;
    entry.updatedAt = at;
    writeManifestAtomic(dataDir, file, data);
  });

  return {
    stage: ({ kind, id, at, expectedManifestId = null, minCommittedCount = null, expectedLastOpId = null }) => withDirLock(dataDir, () => {
      if (kind !== 'family' && kind !== 'child') throw new Error(`Unknown tombstone kind: ${kind}`);
      if (typeof id !== 'string' || id.length === 0) throw new Error('Tombstone id required');
      const { file, data } = loadDeletionManifest(dataDir, { allowCreate: false });
      const want = assertPinned(data, expectedManifestId);
      if (minCommittedCount !== null || expectedLastOpId !== null) {
        assertLedgerMatchesMeta(data, {
          manifest_id: want ?? data.manifestId,
          committed_count: minCommittedCount ?? 0,
          last_op_id: expectedLastOpId,
        });
      }
      const opId = randomBytes(12).toString('hex');
      const hash = tombstoneDigest(data.salt, kind, id);
      data.entries.push({ opId, kind, hash, state: 'pending', at, updatedAt: at });
      writeManifestAtomic(dataDir, file, data);
      return { opId, hash, manifestId: data.manifestId };
    }),
    commit: (opId, at, opts) => transition(opId, 'committed', at, opts),
    rollback: (opId, at, opts) => transition(opId, 'rolled_back', at, opts),
  };
}

/** True when a family or child ID has an active (`pending` or `committed`) tombstone in `manifestData`. */
export function matchesDeletionTombstone(manifestData, kind, id) {
  if (!manifestData || typeof manifestData.salt !== 'string' || !Array.isArray(manifestData.entries)) return false;
  const hash = tombstoneDigest(manifestData.salt, kind, id);
  return manifestData.entries.some((e) => e.kind === kind && e.hash === hash && (e.state === 'committed' || e.state === 'pending'));
}

/** Check a staged SQLite handle against `manifestData` and a trusted current checkpoint before restoring. */
export function verifyBackupAgainstManifest(manifestData, sqlite, options = {}) {
  validateManifestData(manifestData, MANIFEST_FILE);
  if (!hasTable(sqlite, 'family') || !hasTable(sqlite, 'child')) {
    return { ok: false, reason: 'legacy_unmappable_schema', matches: [] };
  }
  const backupMeta = readLedgerMetaRow(sqlite);
  if (backupMeta) {
    const problem = checkLedgerMeta(manifestData, backupMeta);
    if (problem) return { ok: false, reason: problem, matches: [] };
  }
  if (options.expectedManifestId && manifestData.manifestId !== options.expectedManifestId) {
    return { ok: false, reason: 'manifest_mismatch', matches: [] };
  }
  const families = sqlite.prepare('SELECT id FROM family').all().map((r) => ({ kind: 'family', id: r.id }));
  const children = sqlite.prepare('SELECT id FROM child').all().map((r) => ({ kind: 'child', id: r.id }));
  const matches = [...families, ...children].filter((row) => matchesDeletionTombstone(manifestData, row.kind, row.id));
  const trusted = resolveTrustedMeta(options, sqlite);
  if (trusted.error) {
    if (['trusted_source_required', 'trusted_source_in_transaction', 'conflicting_sources', 'manifest_mismatch', 'sqlite_restore_capabilities_required'].includes(trusted.error)) {
      return { ok: false, reason: trusted.error, matches: [] };
    }
    if (matches.length > 0) return { ok: false, reason: 'tombstone_match', matches };
    return { ok: false, reason: !backupMeta && !options.expectedManifestId ? 'unpaired_backup' : trusted.error, matches: [] };
  }
  const continuityProblem = checkManifestMatchesTrusted(manifestData, trusted.meta);
  if (continuityProblem) return { ok: false, reason: continuityProblem, matches: [] };
  return { ok: matches.length === 0, ...(matches.length > 0 ? { reason: 'tombstone_match' } : {}), matches };
}

function assertPersistedCheckpoint(sqlite, meta) {
  const saved = readLedgerMetaRow(sqlite);
  if (!saved || saved.manifest_id !== meta.manifest_id
    || saved.committed_count !== meta.committed_count || saved.last_op_id !== meta.last_op_id) {
    throw new Error('Restored backup checkpoint verification failed; keep copy offline');
  }
}

/**
 * Prepare a staged offline backup copy for restore by verifying it against a trusted current
 * checkpoint, transferring that checkpoint into `deletion_ledger_meta`, and reopening to verify.
 */
export function prepareRestoredBackup(manifestData, stagedTarget, options = {}) {
  const isPath = typeof stagedTarget === 'string';
  const staged = isPath ? new DatabaseSync(stagedTarget) : (stagedTarget?.sqlite ?? stagedTarget);
  let closed = false;
  try {
    validateManifestData(manifestData, MANIFEST_FILE);
    if (!hasSqliteRestoreCapabilities(staged)) return { ok: false, reason: 'sqlite_restore_capabilities_required', matches: [] };
    if (staged.isTransaction) return { ok: false, reason: 'open_transaction', matches: [] };
    const trusted = resolveTrustedMeta(options, staged);
    if (trusted.error) return { ok: false, reason: trusted.error, matches: [] };
    const continuityProblem = checkManifestMatchesTrusted(manifestData, trusted.meta);
    if (continuityProblem) return { ok: false, reason: continuityProblem, matches: [] };
    if (!hasTable(staged, 'family') || !hasTable(staged, 'child')) {
      return { ok: false, reason: 'legacy_unmappable_schema', matches: [] };
    }
    const checked = verifyBackupAgainstManifest(manifestData, staged, options);
    if (!checked.ok) return checked;
    if (!hasTable(staged, 'deletion_ledger_meta')) {
      return { ok: false, reason: 'pre_0016_backup_requires_offline_upgrade', matches: [] };
    }
    const stagedPath = isPath ? stagedTarget : staged.location();
    if (!stagedPath) return { ok: false, reason: 'file_backed_staging_required', matches: [] };
    const existing = readLedgerMetaRow(staged);
    if (existing) {
      const res = staged.prepare(
        'UPDATE deletion_ledger_meta SET committed_count = ?, last_op_id = ? WHERE id = 1 AND manifest_id = ?',
      ).run(trusted.meta.committed_count, trusted.meta.last_op_id, trusted.meta.manifest_id);
      if (res.changes !== 1) throw new Error('Could not update restored backup checkpoint; keep copy offline');
    } else {
      staged.prepare(
        'INSERT INTO deletion_ledger_meta (id, manifest_id, committed_count, last_op_id) VALUES (1, ?, ?, ?)',
      ).run(trusted.meta.manifest_id, trusted.meta.committed_count, trusted.meta.last_op_id);
    }
    if (isPath) {
      staged.close();
      closed = true;
    }
    const reopened = new DatabaseSync(stagedPath, { readOnly: true });
    try { assertPersistedCheckpoint(reopened, trusted.meta); } finally { reopened.close(); }
    return {
      ok: true,
      matches: [],
      checkpoint: {
        expectedManifestId: trusted.meta.manifest_id,
        minCommittedCount: trusted.meta.committed_count,
        expectedLastOpId: trusted.meta.last_op_id,
      },
    };
  } finally {
    if (isPath && !closed) staged.close();
  }
}

/** Refuse migrating a pre-0006 database alongside an existing deletion history (0006 assigns fresh IDs). */
export function assertSafePreFamilyUpgrade(dataDir) {
  const file = path.join(dataDir, MANIFEST_FILE);
  if (!existsSync(file)) return;
  const { data } = loadDeletionManifest(dataDir, { allowCreate: false });
  if (activeEntryCount(data) > 0) {
    throw new Error('legacy_review_required: cannot migrate a pre-0006 database alongside an existing deletion history because migration 0006 assigns new family and child IDs; keep this backup offline');
  }
}

function liveHashSets(sqlite, salt) {
  const familyHashes = new Set(sqlite.prepare('SELECT id FROM family').all().map((r) => tombstoneDigest(salt, 'family', r.id)));
  const childHashes = new Set(sqlite.prepare('SELECT id FROM child').all().map((r) => tombstoneDigest(salt, 'child', r.id)));
  return { family: familyHashes, child: childHashes };
}

/**
 * Reconcile the SQLite database against `<dataDir>/deletion-manifest.json` on startup.
 * Fails closed if the manifest is missing/damaged/mismatched or if any live row matches a committed/pending tombstone.
 */
export function reconcileDeletionManifest(dataDir, db) {
  return withDirLock(dataDir, () => {
    const sqlite = db?.sqlite ?? db;
    const metaRow = sqlite.prepare('SELECT manifest_id, committed_count, last_op_id FROM deletion_ledger_meta WHERE id = 1').get();
    const dbManifestId = metaRow?.manifest_id ?? null;
    const file = path.join(dataDir, MANIFEST_FILE);

    if (!existsSync(file)) {
      if (dbManifestId) throw new Error('Deletion tombstone manifest is missing; keep older backups offline until verified');
      const { data } = loadDeletionManifest(dataDir, { allowCreate: true });
      sqlite.prepare('INSERT OR REPLACE INTO deletion_ledger_meta (id, manifest_id, committed_count, last_op_id) VALUES (1, ?, 0, NULL)').run(data.manifestId);
      return { manifestId: data.manifestId, promoted: 0 };
    }

    const { data } = loadDeletionManifest(dataDir, { allowCreate: false });
    if (metaRow) assertLedgerMatchesMeta(data, metaRow);

    const live = liveHashSets(sqlite, data.salt);
    let promoted = 0;
    const now = Date.now();
    for (const entry of data.entries) {
      const stillLive = live[entry.kind].has(entry.hash);
      if (entry.state === 'committed' && stillLive) {
        throw new Error('Database contains a previously deleted family or child; keep older backups offline and reconcile first');
      }
      if (entry.state === 'pending' && stillLive) {
        throw new Error('Unreconciled pending deletion matches a live row; verify before starting or restoring');
      }
      if (entry.state === 'pending' && !stillLive) {
        entry.state = 'committed';
        entry.updatedAt = now;
        promoted += 1;
      }
    }
    if (promoted > 0) writeManifestAtomic(dataDir, file, data);
    const committedCount = committedEntryCount(data);
    const lastOp = lastCommittedOpId(data);
    if (!metaRow) {
      if (committedCount > 0) {
        throw new Error('Deletion ledger checkpoint is missing while deletion history exists; verify and prepare the backup offline with prepareRestoredBackup before starting');
      }
      sqlite.prepare('INSERT OR REPLACE INTO deletion_ledger_meta (id, manifest_id, committed_count, last_op_id) VALUES (1, ?, 0, NULL)').run(data.manifestId);
    } else if (committedCount > metaRow.committed_count || (committedCount > 0 && metaRow.last_op_id !== lastOp)) {
      throw new Error('Deletion ledger checkpoint in database is behind the deletion manifest; prepare the backup offline with prepareRestoredBackup before starting');
    }
    return { manifestId: data.manifestId, promoted };
  });
}
