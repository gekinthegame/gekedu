#!/usr/bin/env node
// Puts the picture files a story page asks for where the site can serve them.
//
// The page builds two kinds of picture address and no others:
//   themes/<themeId>/v<version>/<file>              (site/js/story-ambient.js, themeAssetUrl)
//   scene-pictures/<packId>/v<version>/<key>.<type>
// The files themselves are kept, with their manifests, under assets/. This tool copies the picture
// files, byte for byte, from assets/ into site/ at those two addresses.
//
//   node tools/sync-site-pictures.mjs            make site/themes/ and site/scene-pictures/ match assets/
//   node tools/sync-site-pictures.mjs --check    change nothing; exit 1 if a site copy is missing, extra or different
//   (both take --root <project folder>; writes take --allow-empty-site to permit wiping a populated root)
//
// Rules it keeps:
//   - Only a file that a manifest declares is copied, and only when its size and SHA-256 are the
//     ones the manifest states. A theme kit may declare .svg, .webp and .png files; a scene-picture
//     pack .svg and .webp.
//   - No manifest is ever copied. theme.json and manifest.json stay in assets/: a pack manifest can
//     hold text that must not be public.
//   - Everything under site/themes/ and site/scene-pictures/ that is not such a copy is an extra.
//     --check reports it; a run without --check removes it. Nothing outside those two folders is
//     read for removal or changed.
//   - If anything under assets/ is wrong (a manifest that does not match its folder or its files,
//     an unsafe name, a linked file, an SVG with active content), nothing is written at all.
//
// It publishes nothing. Files under site/ still have to pass tools/check-publishable.mjs.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The two public folders this tool owns, as paths relative to the project folder. */
export const SITE_PICTURE_ROOTS = Object.freeze(['site/themes', 'site/scene-pictures']);

// The same patterns the page uses before it builds an address (site/js/story-ambient.js).
const SAFE_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
const SAFE_PACK_ID = /^(?:k|[1-5])-[a-z0-9][a-z0-9-]{0,40}$/;
const VERSION_FOLDER = /^v([1-9][0-9]{0,5})$/;
const HEX64 = /^[0-9a-f]{64}$/;
const KIT_FILE = /^[a-z0-9][a-z0-9-]{0,40}\.(?:svg|webp|png)$/;
const PACK_TYPES = Object.freeze(['svg', 'webp']);
// Things that would let an SVG do more than draw if someone opened it on the site's own address.
const SVG_ACTIVE = [
  [/<\s*script\b/i, 'a script element'],
  [/<\s*foreignObject\b/i, 'a foreignObject element'],
  [/\son[a-z]+\s*=/i, 'an on… attribute'],
  [/javascript\s*:/i, 'a javascript: address'],
];

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const posix = (...parts) => parts.join('/');
const visible = (dir) => readdirSync(dir).filter((name) => !name.startsWith('.')).sort();
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function lstatOrNull(full) {
  try { return lstatSync(full); } catch { return null; }
}

/**
 * Read one declared picture file and check it against what its manifest says. Returns the bytes,
 * or null after recording a problem.
 */
function readDeclared(root, source, entry, problems) {
  const full = path.join(root, ...source.split('/'));
  const stat = lstatOrNull(full);
  if (!stat) { problems.push(`${source}: is declared but does not exist`); return null; }
  if (stat.isSymbolicLink()) { problems.push(`${source}: is a symbolic link`); return null; }
  if (!stat.isFile()) { problems.push(`${source}: is not a regular file`); return null; }
  if (typeof entry.sha256 !== 'string' || !HEX64.test(entry.sha256)) { problems.push(`${source}: its manifest gives no SHA-256`); return null; }
  if (!Number.isSafeInteger(entry.bytes) || entry.bytes < 1) { problems.push(`${source}: its manifest gives no size`); return null; }
  const bytes = readFileSync(full);
  if (bytes.length !== entry.bytes) { problems.push(`${source}: is ${bytes.length} bytes, and its manifest says ${entry.bytes}`); return null; }
  if (sha256(bytes) !== entry.sha256) { problems.push(`${source}: its SHA-256 differs from its manifest`); return null; }
  if (source.endsWith('.svg')) {
    const text = bytes.toString('utf8');
    const active = SVG_ACTIVE.find(([pattern]) => pattern.test(text));
    if (active) { problems.push(`${source}: holds ${active[1]}`); return null; }
  }
  return bytes;
}

/** The version folders of one theme or pack: [{ name, version }], or problems for anything else in there. */
function versionFolders(root, rel, problems) {
  const out = [];
  for (const name of visible(path.join(root, ...rel.split('/')))) {
    const relChild = posix(rel, name);
    const stat = lstatSync(path.join(root, ...relChild.split('/')));
    const match = VERSION_FOLDER.exec(name);
    if (stat.isSymbolicLink()) { problems.push(`${relChild}: is a symbolic link`); continue; }
    if (!stat.isDirectory() || !match) { problems.push(`${relChild}: is not a version folder (v1, v2, …)`); continue; }
    out.push({ name, version: Number(match[1]) });
  }
  return out;
}

function readManifest(root, rel, problems) {
  const full = path.join(root, ...rel.split('/'));
  const stat = lstatOrNull(full);
  if (!stat) { problems.push(`${rel}: is missing`); return null; }
  if (stat.isSymbolicLink() || !stat.isFile()) { problems.push(`${rel}: is not a regular file`); return null; }
  try {
    const data = JSON.parse(readFileSync(full, 'utf8'));
    if (isPlainObject(data)) return data;
  } catch { /* reported below */ }
  problems.push(`${rel}: is not a JSON object`);
  return null;
}

/** Ids under assets/themes or assets/scene-pictures, each a real folder with a safe name. */
function idFolders(root, rel, pattern, what, problems) {
  const full = path.join(root, ...rel.split('/'));
  const top = lstatOrNull(full);
  if (!top) return [];
  if (top.isSymbolicLink() || !top.isDirectory()) { problems.push(`${rel}: is not a real folder`); return []; }
  const out = [];
  for (const id of visible(full)) {
    const relId = posix(rel, id);
    const stat = lstatSync(path.join(full, id));
    if (stat.isSymbolicLink()) { problems.push(`${relId}: is a symbolic link`); continue; }
    if (!stat.isDirectory()) { problems.push(`${relId}: is not a folder`); continue; }
    if (!pattern.test(id)) { problems.push(`${relId}: is not a safe ${what} id`); continue; }
    out.push(id);
  }
  return out;
}

/**
 * Work out, from the manifests in assets/, exactly which files belong in the two site folders.
 * Reads only. Returns:
 *   files     [{ source, target, sha256, bytes, data }] sorted by target; paths relative to root
 *   folders   [{ kind: 'kit' | 'pack', id, version, source, count }]
 *   problems  anything wrong under assets/; when this is not empty the plan must not be used
 */
export function planSitePictures(root = ROOT) {
  const problems = [];
  const files = [];
  const folders = [];

  const assetsStat = lstatOrNull(path.join(root, 'assets'));
  if (!assetsStat) {
    problems.push('assets: is missing');
    return { files, folders, problems };
  }
  if (assetsStat.isSymbolicLink() || !assetsStat.isDirectory()) {
    problems.push('assets: is not a real folder');
    return { files, folders, problems };
  }
  const themesStat = lstatOrNull(path.join(root, 'assets', 'themes'));
  if (!themesStat) {
    problems.push('assets/themes: is missing');
    return { files, folders, problems };
  }
  if (themesStat.isSymbolicLink() || !themesStat.isDirectory()) {
    problems.push('assets/themes: is not a real folder');
    return { files, folders, problems };
  }

  for (const themeId of idFolders(root, 'assets/themes', SAFE_KEY, 'theme', problems)) {
    const versions = versionFolders(root, posix('assets/themes', themeId), problems);
    if (versions.length === 0) {
      problems.push(`${posix('assets/themes', themeId)}: has no version folders`);
      continue;
    }
    for (const { name, version } of versions) {
      const relFolder = posix('assets/themes', themeId, name);
      const manifest = readManifest(root, posix(relFolder, 'theme.json'), problems);
      if (!manifest) continue;
      if (manifest.themeId !== themeId || manifest.version !== version) { problems.push(`${relFolder}/theme.json: names ${JSON.stringify(manifest.themeId)} version ${JSON.stringify(manifest.version)}, not its own folder`); continue; }
      if (!isPlainObject(manifest.assets) || Object.keys(manifest.assets).length === 0) { problems.push(`${relFolder}/theme.json: declares no picture files`); continue; }
      const seen = new Set();
      let count = 0;
      for (const [role, entry] of Object.entries(manifest.assets)) {
        const file = isPlainObject(entry) ? entry.path : undefined;
        if (typeof file !== 'string' || !KIT_FILE.test(file)) { problems.push(`${relFolder}/theme.json: "${role}" does not name a plain .svg, .webp or .png file in the folder`); continue; }
        if (seen.has(file)) { problems.push(`${relFolder}/theme.json: ${file} is declared twice`); continue; }
        seen.add(file);
        const source = posix(relFolder, file);
        const data = readDeclared(root, source, entry, problems);
        if (!data) continue;
        files.push({ source, target: posix('site/themes', themeId, name, file), sha256: entry.sha256, bytes: entry.bytes, data });
        count += 1;
      }
      folders.push({ kind: 'kit', id: themeId, version, source: relFolder, count });
    }
  }

  for (const packId of idFolders(root, 'assets/scene-pictures', SAFE_PACK_ID, 'pack', problems)) {
    const versions = versionFolders(root, posix('assets/scene-pictures', packId), problems);
    if (versions.length === 0) {
      problems.push(`${posix('assets/scene-pictures', packId)}: has no version folders`);
      continue;
    }
    for (const { name, version } of versions) {
      const relFolder = posix('assets/scene-pictures', packId, name);
      const manifest = readManifest(root, posix(relFolder, 'manifest.json'), problems);
      if (!manifest) continue;
      if (manifest.packId !== packId || manifest.version !== version) { problems.push(`${relFolder}/manifest.json: names ${JSON.stringify(manifest.packId)} version ${JSON.stringify(manifest.version)}, not its own folder`); continue; }
      if (!isPlainObject(manifest.pictures) || Object.keys(manifest.pictures).length === 0) { problems.push(`${relFolder}/manifest.json: declares no picture files`); continue; }
      let count = 0;
      for (const [key, entry] of Object.entries(manifest.pictures)) {
        if (!SAFE_KEY.test(key)) { problems.push(`${relFolder}/manifest.json: ${JSON.stringify(key)} is not a safe picture key`); continue; }
        if (!isPlainObject(entry) || !PACK_TYPES.includes(entry.type)) { problems.push(`${relFolder}/manifest.json: "${key}" must have type svg or webp`); continue; }
        const file = `${key}.${entry.type}`;
        const source = posix(relFolder, file);
        const data = readDeclared(root, source, entry, problems);
        if (!data) continue;
        files.push({ source, target: posix('site/scene-pictures', packId, name, file), sha256: entry.sha256, bytes: entry.bytes, data });
        count += 1;
      }
      folders.push({ kind: 'pack', id: packId, version, source: relFolder, count });
    }
  }

  files.sort((a, b) => (a.target < b.target ? -1 : a.target > b.target ? 1 : 0));
  return { files, folders, problems };
}

/**
 * Everything now under the two site folders, never following a link.
 * Returns { files: Map(relPath -> 'file' | 'link' | 'other'), dirs: [relPath] deepest first, blocked: [problem] }.
 */
function walkSite(root) {
  const files = new Map();
  const dirs = [];
  const blocked = [];
  const walk = (rel) => {
    const full = path.join(root, ...rel.split('/'));
    for (const name of readdirSync(full).sort()) {
      const relChild = posix(rel, name);
      const stat = lstatSync(path.join(full, name));
      if (stat.isSymbolicLink()) files.set(relChild, 'link');
      else if (stat.isDirectory()) { walk(relChild); dirs.push(relChild); }
      else files.set(relChild, stat.isFile() ? 'file' : 'other');
    }
  };
  const site = lstatOrNull(path.join(root, 'site'));
  if (site && (site.isSymbolicLink() || !site.isDirectory())) blocked.push('site: is not a real folder');
  for (const rel of SITE_PICTURE_ROOTS) {
    const stat = lstatOrNull(path.join(root, ...rel.split('/')));
    if (!stat || blocked.length) continue;
    if (stat.isSymbolicLink() || !stat.isDirectory()) { blocked.push(`${rel}: is not a real folder`); continue; }
    walk(rel);
    dirs.push(rel);
  }
  return { files, dirs, blocked };
}

/**
 * Compare the site folders with a plan. Reads only.
 * Returns sorted lists of paths relative to root: missing, different, extra; and blocked problems.
 */
export function compareSitePictures(root, plan) {
  const { files: present, blocked } = walkSite(root);
  const wanted = new Map(plan.files.map((f) => [f.target, f]));
  const missing = [];
  const different = [];
  for (const [target, file] of wanted) {
    const kind = present.get(target);
    if (kind === undefined) { missing.push(target); continue; }
    if (kind !== 'file' || sha256(readFileSync(path.join(root, ...target.split('/')))) !== file.sha256) different.push(target);
  }
  const extra = [...present.keys()].filter((rel) => !wanted.has(rel)).sort();
  return { missing, different, extra, blocked };
}

/**
 * Check, or make, the site copy.
 *   check: true   change nothing
 * Returns { ok, problems, folders, planned, missing, different, extra, copied, replaced, removed }.
 * `ok` is true when, at the end of the call, the site folders hold exactly the planned files.
 */
export function syncSitePictures(root = ROOT, { check = false, allowEmptySite = false } = {}) {
  const plan = planSitePictures(root);
  const base = { folders: plan.folders, planned: plan.files.length, missing: [], different: [], extra: [], copied: [], replaced: [], removed: [] };
  if (typeof allowEmptySite !== 'boolean') {
    return { ...base, ok: false, problems: [`allowEmptySite must be a boolean (true or false), got ${JSON.stringify(allowEmptySite)}`] };
  }
  if (plan.problems.length) return { ...base, ok: false, problems: plan.problems };
  const before = compareSitePictures(root, plan);
  if (before.blocked.length) return { ...base, ok: false, problems: before.blocked };
  const result = { ...base, problems: [], missing: before.missing, different: before.different, extra: before.extra };
  const clean = before.missing.length + before.different.length + before.extra.length === 0;
  if (check || clean) return { ...result, ok: clean };

  // Wipe-guard: never silently empty an already-populated public root unless literal true is passed.
  if (allowEmptySite !== true) {
    const presentFiles = [...walkSite(root).files.keys()];
    const wipeProblems = [];
    for (const relRoot of SITE_PICTURE_ROOTS) {
      const existingCount = presentFiles.filter((rel) => rel.startsWith(`${relRoot}/`)).length;
      const plannedCount = plan.files.filter((f) => f.target.startsWith(`${relRoot}/`)).length;
      if (existingCount > 0 && plannedCount === 0) {
        wipeProblems.push(`${relRoot}: refusing to remove all ${existingCount} existing file${existingCount === 1 ? '' : 's'} (pass --allow-empty-site to permit wiping this folder)`);
      }
    }
    if (wipeProblems.length) return { ...result, ok: false, problems: wipeProblems };
  }

  // Remove first, then the folders a removal left empty (rmdir refuses a folder that still holds
  // something), so a link or an empty folder standing where a picture belongs is out of the way.
  for (const rel of [...before.extra, ...before.different]) rmSync(path.join(root, ...rel.split('/')), { force: true });
  for (const rel of walkSite(root).dirs) {
    const full = path.join(root, ...rel.split('/'));
    if (readdirSync(full).length === 0) rmdirSync(full);
  }
  const rewrite = new Set([...before.missing, ...before.different]);
  for (const file of plan.files) {
    if (!rewrite.has(file.target)) continue;
    const full = path.join(root, ...file.target.split('/'));
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, file.data, { mode: 0o644, flag: 'wx' });
  }
  const after = compareSitePictures(root, plan);
  const left = [...after.missing, ...after.different, ...after.extra];
  return {
    ...result,
    ok: left.length === 0 && after.blocked.length === 0,
    problems: [...after.blocked, ...left.map((rel) => `${rel}: still wrong after the copy`)],
    copied: before.missing,
    replaced: before.different,
    removed: before.extra,
  };
}

// Compare real paths so the command still runs when reached through a symbolic link.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  let root = ROOT;
  let check = false;
  let allowEmptySite = false;
  let usage = false;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--check') check = true;
    else if (args[i] === '--allow-empty-site') allowEmptySite = true;
    else if (args[i] === '--root' && args[i + 1] && !args[i + 1].startsWith('--')) { root = path.resolve(args[i + 1]); i += 1; }
    else usage = true;
  }
  if (usage) {
    console.error('Usage: node tools/sync-site-pictures.mjs [--check] [--allow-empty-site] [--root <project folder>]');
    process.exit(2);
  }
  const result = syncSitePictures(root, { check, allowEmptySite });
  const kits = result.folders.filter((f) => f.kind === 'kit').length;
  const packs = result.folders.filter((f) => f.kind === 'pack').length;
  const list = (title, items) => { if (items.length) console.log(`${title} (${items.length}):\n${items.map((item) => `  ${item}`).join('\n')}`); };
  if (result.problems.length) {
    console.error(`Site pictures: stopped. Nothing was ${check ? 'compared' : 'written'}.\n${result.problems.map((p) => `  - ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`Site pictures: ${result.planned} picture files from ${kits} theme kit folder${kits === 1 ? '' : 's'} and ${packs} scene-picture pack folder${packs === 1 ? '' : 's'}.`);
  if (check) {
    list('Missing from site/', result.missing);
    list('Different from assets/', result.different);
    list('Extra in site/', result.extra);
    if (!result.ok) {
      console.error('The site copy does not match assets/. Run: npm run sync:site-pictures');
      process.exit(1);
    }
    console.log('The site copy matches assets/. Nothing was changed.');
  } else {
    list('Copied', result.copied);
    list('Replaced', result.replaced);
    list('Removed', result.removed);
    console.log(result.copied.length + result.replaced.length + result.removed.length === 0 ? 'The site copy already matched assets/. Nothing was changed.' : 'The site copy now matches assets/.');
  }
}
