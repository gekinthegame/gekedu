#!/usr/bin/env node
// Decides which files are eligible for public publishing. Deny by default: a file is eligible only
// if it is a regular file under the allowlisted root, has an allowed extension, is within the size
// limit, and contains nothing that looks like a secret or family information.
//
//   node tools/check-publishable.mjs          list eligible files; exit 1 if anything under site/ is rejected
//
// This tool only reports. It does not copy or publish anything; no publishing tool exists yet.
import { readFileSync, readdirSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const loadAllowlist = (root = ROOT) => JSON.parse(readFileSync(path.join(root, 'publish', 'allowlist.json'), 'utf8'));

const TEXT_EXTENSIONS = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.svg']);
const SECRET_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'contains a private key'],
  [/\bsk-ant-[A-Za-z0-9_-]{8,}/, 'contains an API key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'contains a cloud access key'],
  [/\b(SETUP_CODE|ADMIN_SECRET|API_KEY|SECRET_ACCESS_KEY)['"]?\s*[:=]\s*['"]?[A-Za-z0-9_\-]{8,}/, 'contains a secret assignment'],
];

/** Is this repository-relative path inside the publishable root at all? */
export function underPublishRoot(relPath, allowlist) {
  const normal = path.posix.normalize(relPath.split(path.sep).join('/'));
  return !normal.startsWith('..') && !path.isAbsolute(normal) && normal.startsWith(`${allowlist.root}/`);
}

const cleanList = (values, min) => values.map((v) => String(v ?? '').trim()).filter((v) => v.length >= min);
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The hard eligibility rule for one entry, used both by the listing below and by the local
 * development server before it serves a file. Returns a reason string, or null when eligible.
 * `stat` must come from lstat, so a symbolic link is seen as a link and never followed.
 *
 * `secrets` are exact high-entropy strings (for example the setup code). They are matched as plain
 * substrings: a random 20-character code does not occur in source code by coincidence. People's
 * names are NOT handled here, because a name such as "Max" or "Art" occurs inside ordinary code
 * and words; see nameMatches().
 */
export function entryRejection(full, stat, allowlist, { secrets = [] } = {}) {
  const name = path.basename(full);
  if (stat.isSymbolicLink()) return 'is a symbolic link';
  if (name.startsWith('.')) return 'is a hidden file or folder';
  if (stat.isDirectory()) return null;
  if (!stat.isFile()) return 'is not a regular file';
  const ext = path.extname(name).toLowerCase();
  if (!allowlist.extensions.includes(ext)) return `file type ${ext || '(none)'} is not allowed`;
  if (stat.size > allowlist.maxFileBytes) return `larger than ${allowlist.maxFileBytes} bytes`;
  if (TEXT_EXTENSIONS.has(ext)) {
    const content = readFileSync(full, 'utf8');
    const secret = SECRET_PATTERNS.find(([pattern]) => pattern.test(content));
    if (secret) return secret[1];
    if (cleanList(secrets, 8).some((value) => content.includes(value))) return 'contains a private secret';
  }
  return null;
}

/**
 * Places where a family member's name appears as a whole word, spelled with the same capitals.
 * "Max" does not match `max-width`, `Math.max`, or "Maxine"; "Art" does not match "Start" or
 * `startsWith`. A hit is a prompt for a person to look, not proof of a leak: "Will" still matches
 * the sentence "Will be saved". Returns [{ name, line, text }].
 */
export function nameMatches(content, names) {
  const hits = [];
  const lines = content.split('\n');
  for (const name of cleanList(names, 2)) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(name).replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}_])`, 'u');
    lines.forEach((text, index) => { if (pattern.test(text)) hits.push({ name, line: index + 1, text: text.trim().slice(0, 120) }); });
  }
  return hits;
}

/**
 * Is this one file, given as a path relative to the publish root, safe to serve right now? Every
 * folder on the way to it is checked too, so a symbolic link or hidden folder anywhere in the path
 * refuses it. Names are not checked here: the local server shows the family their own site, and a
 * coincidental name match must never stop the application loading. Returns { ok, full | reason }.
 */
export function checkPublishableFile(root, relToBase, allowlist, { secrets = [] } = {}) {
  const base = path.join(root, allowlist.root);
  const parts = relToBase.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === '..' || part === '.' || part.includes('\\') || part.includes('\0'))) return { ok: false, reason: 'is not a path inside the site' };
  let full = base;
  for (let i = 0; i < parts.length; i += 1) {
    full = path.join(full, parts[i]);
    let stat;
    try { stat = lstatSync(full); } catch { return { ok: false, reason: 'does not exist' }; }
    const reason = entryRejection(full, stat, allowlist, { secrets });
    if (reason) return { ok: false, reason };
    if (stat.isDirectory() !== (i < parts.length - 1)) return { ok: false, reason: 'is not a file' };
  }
  return { ok: true, full };
}

/**
 * What may be published. Three outcomes per file:
 *   eligible  passes every rule
 *   rejected  breaks a hard rule (link, hidden, type, size, secret)
 *   review    contains a family member's name as a whole word. It is NOT eligible until a person
 *             has looked and recorded the file's exact SHA-256 under `reviewedNameMatches` in
 *             publish/allowlist.json. Any later change to the file asks again.
 * @param {string} root repository root
 * @param {{secrets?: string[], names?: string[]}} options
 */
export function listPublishable(root = ROOT, { secrets = [], names = [] } = {}) {
  const allowlist = loadAllowlist(root);
  const eligible = [];
  const rejected = [];
  const review = [];
  const base = path.join(root, allowlist.root);
  const reviewed = allowlist.reviewedNameMatches ?? {};

  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      const rel = path.relative(root, full).split(path.sep).join('/');
      const stat = lstatSync(full);
      const reason = entryRejection(full, stat, allowlist, { secrets });
      if (reason) { rejected.push({ file: rel, reason }); continue; }
      if (stat.isDirectory()) { walk(full); continue; }
      if (TEXT_EXTENSIONS.has(path.extname(name).toLowerCase())) {
        const bytes = readFileSync(full);
        const matches = nameMatches(bytes.toString('utf8'), names);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        if (matches.length && reviewed[rel] !== sha256) { review.push({ file: rel, sha256, matches }); continue; }
      }
      eligible.push(rel);
    }
  };
  if (existsSync(base)) walk(base);
  return { allowlist, eligible, rejected, review };
}

/** Private values from the local data directory, when it exists: the setup code and the student's name. */
export async function localPrivateStrings(root = ROOT, dataDir = path.join(root, '.local-data-v2')) {
  const out = { secrets: [], names: [] };
  const codeFile = path.join(dataDir, 'setup-code.txt');
  if (existsSync(codeFile)) out.secrets.push(readFileSync(codeFile, 'utf8').trim());
  const dbFile = path.join(dataDir, 'gek.sqlite');
  if (existsSync(dbFile)) {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(dbFile, { readOnly: true });
    try {
      const row = db.prepare("SELECT display_name FROM student WHERE id = 1").get();
      if (row?.display_name) out.names.push(row.display_name);
    } catch { /* table not created yet */ } finally { db.close(); }
  }
  return out;
}

// Compare real paths so the command still runs when reached through a symbolic link.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { eligible, rejected, review } = listPublishable(ROOT, await localPrivateStrings());
  console.log(`Eligible for publishing (${eligible.length}):`);
  for (const f of eligible) console.log(`  ${f}`);
  if (rejected.length) {
    console.log(`\nRejected (${rejected.length}):`);
    for (const r of rejected) console.log(`  ${r.file} — ${r.reason}`);
  }
  if (review.length) {
    console.log(`\nNeeds a person to look (${review.length}): a family member's name appears as a whole word.`);
    console.log('The name itself is not printed here. This may be a coincidence (an ordinary word) or real personal data.');
    for (const r of review) {
      console.log(`  ${r.file} — line${r.matches.length > 1 ? 's' : ''} ${r.matches.map((m) => m.line).join(', ')}`);
      console.log(`    if it is a coincidence, record in publish/allowlist.json: "reviewedNameMatches": { "${r.file}": "${r.sha256}" }`);
    }
  }
  if (rejected.length || review.length) process.exit(1);
  console.log('\nNothing outside site/ is ever eligible. Nothing was copied or published.');
}
