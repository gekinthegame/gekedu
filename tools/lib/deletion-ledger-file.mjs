/** The deletion ledger file itself: reading, checking and writing `deletion-manifest.json` (docs/RESTORE.md). */
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MANIFEST_FILE = 'deletion-manifest.json';

const LEDGER_STATES = new Set(['pending', 'committed', 'rolled_back']);
const UNSUPPORTED_DIR_FSYNC = new Set(['EINVAL', 'ENOTSUP', 'EOPNOTSUPP']);
const HASH_RE = /^[0-9a-f]{64}$/;
const dirLocks = new Map();

/** Serialize asynchronous ledger operations targeting the same data directory. */
export function withDirLock(dataDir, fn) {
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

export function validateManifestData(parsed, file) {
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) throw new Error(`Invalid deletion tombstone manifest at ${file}`);
  if (typeof parsed.manifestId !== 'string' || parsed.manifestId.length === 0) throw new Error(`Invalid manifestId at ${file}`);
  if (typeof parsed.salt !== 'string' || parsed.salt.length === 0) throw new Error(`Invalid salt at ${file}`);
  if (!Array.isArray(parsed.entries)) throw new Error(`Invalid entries array at ${file}`);
  for (const entry of parsed.entries) validateEntry(entry, file);
  return parsed;
}

export function writeManifestAtomic(dataDir, file, data) {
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
