/** Non-PII deletion tombstone manifest stored outside SQLite (docs/RESTORE.md, AG-11 DS-6). */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const MANIFEST_FILE = 'deletion-manifest.json';

export function tombstoneDigest(salt, kind, id) {
  return createHash('sha256').update(`${salt}:${kind}:${id}`, 'utf8').digest('hex');
}

/** Read existing manifest from `dataDir`, or initialize a fresh in-memory structure with a new salt. */
export function loadDeletionManifest(dataDir) {
  const file = path.join(dataDir, MANIFEST_FILE);
  if (!existsSync(file)) return { file, data: { version: 1, salt: randomBytes(32).toString('hex'), entries: [] } };
  const parsed = JSON.parse(readFileSync(file, 'utf8'));
  if (!parsed || parsed.version !== 1 || typeof parsed.salt !== 'string' || !Array.isArray(parsed.entries)) {
    throw new Error(`Invalid deletion tombstone manifest at ${file}`);
  }
  return { file, data: parsed };
}

/** Append a non-PII deletion tombstone digest to `<dataDir>/deletion-manifest.json` atomically. */
export function recordDeletionTombstone(dataDir, { kind, id, at }) {
  if (kind !== 'family' && kind !== 'child') throw new Error(`Unknown tombstone kind: ${kind}`);
  if (typeof id !== 'string' || id.length === 0) throw new Error('Tombstone id required');
  const { file, data } = loadDeletionManifest(dataDir);
  const hash = tombstoneDigest(data.salt, kind, id);
  if (!data.entries.some((e) => e.kind === kind && e.hash === hash)) {
    data.entries.push({ kind, hash, deletedAt: at });
    const tmp = `${file}.tmp.${process.pid}`;
    writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
    renameSync(tmp, file);
  }
  return { file, hash };
}

/** Check whether a family or child ID from a backup matches any recorded tombstone in `manifestData`. */
export function matchesDeletionTombstone(manifestData, kind, id) {
  if (!manifestData || typeof manifestData.salt !== 'string' || !Array.isArray(manifestData.entries)) return false;
  const hash = tombstoneDigest(manifestData.salt, kind, id);
  return manifestData.entries.some((e) => e.kind === kind && e.hash === hash);
}
