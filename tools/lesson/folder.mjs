// Reads one lesson version's folder and works out its identity (docs/LESSON_FORMAT.md F9). Read-only.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const MAX_FILES = 40;
export const MAX_FILE_BYTES = 1_000_000;
const PRINT_FILE = /^print\/[a-z0-9][a-z0-9._-]{0,60}\.(html|css)$/;

function walk(dir, prefix = '') {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    const stat = lstatSync(path.join(dir, name));
    if (stat.isSymbolicLink()) out.push({ rel, kind: 'link' });
    else if (stat.isDirectory()) out.push(...walk(path.join(dir, name), rel));
    else if (stat.isFile()) out.push({ rel, kind: stat.nlink > 1 ? 'hard link' : 'file', size: stat.size });
    else out.push({ rel, kind: 'other' });
  }
  return out;
}

/** May this path be part of a lesson version? Returns a reason, or null. */
export function fileProblem(entry) {
  if (entry.kind !== 'file') return `is a ${entry.kind}, not a plain file`;
  if (entry.rel !== 'lesson.json' && entry.rel !== 'key.json' && !PRINT_FILE.test(entry.rel)) return 'is not lesson.json, key.json or a page or stylesheet in print/';
  if (entry.size > MAX_FILE_BYTES) return `is larger than ${MAX_FILE_BYTES} bytes`;
  return null;
}

/**
 * The identity of a set of files: SHA-256 over every file in path order, each as its path, a zero
 * byte, its length in bytes as digits, a zero byte, and its bytes. One changed byte, a renamed
 * file, an added file or a removed file each give a different identity.
 * @param {Map<string, Buffer>} files path to bytes
 */
export function identityOf(files) {
  const hash = createHash('sha256');
  for (const rel of [...files.keys()].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))) {
    hash.update(`${rel}\0${files.get(rel).length}\0`, 'utf8');
    hash.update(files.get(rel));
  }
  return hash.digest('hex');
}

/**
 * @param {string} dir the folder of one lesson version
 * @returns {{ entries: { rel: string, kind: string, size?: number }[], files: Map<string, Buffer>, missing: boolean }}
 */
export function readFolder(dir) {
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) return { entries: [], files: new Map(), missing: true };
  const entries = walk(dir);
  const files = new Map();
  for (const entry of entries.slice(0, MAX_FILES)) {
    if (fileProblem(entry) === null) files.set(entry.rel, readFileSync(path.join(dir, ...entry.rel.split('/'))));
  }
  return { entries, files, missing: false };
}
