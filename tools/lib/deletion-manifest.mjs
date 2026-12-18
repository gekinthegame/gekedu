/** Durable non-PII deletion tombstone ledger outside SQLite (docs/RESTORE.md, AG-11 DS-1 / DS-6). */
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MANIFEST_FILE = 'deletion-manifest.json';

const LEDGER_STATES = new Set(['pending', 'committed', 'rolled_back']);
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
  try {
    const dirFd = openSync(dataDir, 'r');
    try { fsyncSync(dirFd); } finally { closeSync(dirFd); }
  } catch { /* Directory fsync is unsupported on some platforms/filesystems. */ }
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
export function createDeletionLedger(dataDir) {
  const transition = (opId, targetState, at) => withDirLock(dataDir, () => {
    const { file, data } = loadDeletionManifest(dataDir, { allowCreate: false });
    const entry = data.entries.find((e) => e.opId === opId);
    if (!entry) throw new Error(`Unknown deletion ledger operation: ${opId}`);
    if (entry.state === targetState) return;
    if (entry.state !== 'pending') throw new Error(`Cannot move deletion ${opId} from ${entry.state} to ${targetState}`);
    entry.state = targetState;
    entry.updatedAt = at;
    writeManifestAtomic(dataDir, file, data);
  });

  return {
    stage: ({ kind, id, at }) => withDirLock(dataDir, () => {
      if (kind !== 'family' && kind !== 'child') throw new Error(`Unknown tombstone kind: ${kind}`);
      if (typeof id !== 'string' || id.length === 0) throw new Error('Tombstone id required');
      const { file, data } = loadDeletionManifest(dataDir, { allowCreate: false });
      const opId = randomBytes(12).toString('hex');
      const hash = tombstoneDigest(data.salt, kind, id);
      data.entries.push({ opId, kind, hash, state: 'pending', at, updatedAt: at });
      writeManifestAtomic(dataDir, file, data);
      return { opId, hash };
    }),
    commit: (opId, at) => transition(opId, 'committed', at),
    rollback: (opId, at) => transition(opId, 'rolled_back', at),
  };
}

/** True when a family or child ID has an active (`pending` or `committed`) tombstone in `manifestData`. */
export function matchesDeletionTombstone(manifestData, kind, id) {
  if (!manifestData || typeof manifestData.salt !== 'string' || !Array.isArray(manifestData.entries)) return false;
  const hash = tombstoneDigest(manifestData.salt, kind, id);
  return manifestData.entries.some((e) => e.kind === kind && e.hash === hash && (e.state === 'committed' || e.state === 'pending'));
}

/** Check a staged SQLite handle against `manifestData` before placing any backup live. */
export function verifyBackupAgainstManifest(manifestData, sqlite) {
  validateManifestData(manifestData, MANIFEST_FILE);
  const families = sqlite.prepare('SELECT id FROM family').all().map((r) => ({ kind: 'family', id: r.id }));
  const children = sqlite.prepare('SELECT id FROM child').all().map((r) => ({ kind: 'child', id: r.id }));
  const matches = [...families, ...children].filter((row) => matchesDeletionTombstone(manifestData, row.kind, row.id));
  return { ok: matches.length === 0, matches };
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
    const metaRow = sqlite.prepare('SELECT manifest_id FROM deletion_ledger_meta WHERE id = 1').get();
    const dbManifestId = metaRow?.manifest_id ?? null;
    const file = path.join(dataDir, MANIFEST_FILE);

    if (!existsSync(file)) {
      if (dbManifestId) throw new Error('Deletion tombstone manifest is missing; keep older backups offline until verified');
      const { data } = loadDeletionManifest(dataDir, { allowCreate: true });
      sqlite.prepare('INSERT OR REPLACE INTO deletion_ledger_meta (id, manifest_id) VALUES (1, ?)').run(data.manifestId);
      return { manifestId: data.manifestId, promoted: 0 };
    }

    const { data } = loadDeletionManifest(dataDir, { allowCreate: false });
    if (dbManifestId && dbManifestId !== data.manifestId) {
      throw new Error('Deletion tombstone manifest does not match this database');
    }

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
    if (!dbManifestId) {
      sqlite.prepare('INSERT OR REPLACE INTO deletion_ledger_meta (id, manifest_id) VALUES (1, ?)').run(data.manifestId);
    }
    return { manifestId: data.manifestId, promoted };
  });
}
