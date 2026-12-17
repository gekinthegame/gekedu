#!/usr/bin/env node
// Checks one game or map bundle folder against docs/GAME_INTEGRATION_CONTRACT.md (sections 3, 4
// and 10). It reads files; it changes nothing, serves nothing and releases nothing.
//
//   node tools/check-bundle.mjs <bundle folder>
//
// Problems fail the check. Notes are help for the author: a search of the text for things a bundle
// may not use. That search is not what enforces the rules (the headers and the browser checks do),
// so a note never fails the check and its absence proves nothing.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITEM_TYPES, MODES } from '../site/js/game-protocol.js';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** File types a bundle may contain, and the type each is served as. */
export const TYPES = Object.freeze({
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary',
});
const TEXT = new Set(['.html', '.js', '.css', '.json', '.svg']);
/** Extra allowances a manifest may ask for (section 5). Anything else is refused. */
export const POLICY_DIRECTIVES = Object.freeze(['img-src', 'media-src', 'font-src', 'connect-src']);
export const POLICY_SOURCES = Object.freeze(['blob:', 'data:']);

const PATH_OK = /^[a-z0-9._-]+(\/[a-z0-9._-]+)*$/;
const ID_OK = /^[a-z0-9][a-z0-9-]{0,39}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const text = (v, max = 200) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const wholeNumber = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;

export function pathProblem(p) {
  if (typeof p !== 'string' || p.length === 0) return 'is not a path';
  if (p.length > 120) return 'is longer than 120 characters';
  if (p.startsWith('/') || p.includes('\\')) return 'must be relative and use /';
  if (p.split('/').some((part) => part === '..' || part === '.' || part === '')) return 'may not contain . or .. or an empty part';
  if (!PATH_OK.test(p)) return 'may use only lower-case letters, digits, . - and _';
  return null;
}

function walk(dir, prefix = '') {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    const stat = lstatSync(path.join(dir, name));
    if (stat.isSymbolicLink()) out.push({ rel, kind: 'link' });
    else if (stat.isDirectory()) out.push(...walk(path.join(dir, name), rel));
    else if (stat.isFile()) out.push({ rel, kind: 'file', nlink: stat.nlink });
    else out.push({ rel, kind: 'other' });
  }
  return out;
}

const FORBIDDEN_TEXT = [
  [/\bfetch\s*\(/, 'calls fetch'], [/\bXMLHttpRequest\b/, 'uses XMLHttpRequest'], [/\bWebSocket\b/, 'uses WebSocket'],
  [/\bEventSource\b/, 'uses EventSource'], [/\bsendBeacon\b/, 'uses sendBeacon'],
  [/\blocalStorage\b/, 'uses localStorage'], [/\bsessionStorage\b/, 'uses sessionStorage'], [/\bindexedDB\b/, 'uses IndexedDB'],
  [/\bdocument\.cookie\b/, 'uses cookies'], [/\bcaches\.\w+\s*\(/, 'uses the Cache API'], [/\bserviceWorker\b/, 'uses a service worker'],
  [/\beval\s*\(/, 'calls eval'], [/\bnew\s+Function\b/, 'uses new Function'], [/\bwindow\.open\s*\(/, 'opens a window'],
  [/\bnew\s+(Shared)?Worker\b/, 'starts a worker'], [/\bnavigator\.(geolocation|mediaDevices|clipboard)\b/, 'asks for a device feature'],
  [/\b(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i, 'names an outside address'],
];

const list = (v) => (Array.isArray(v) ? v : null);
const distinct = (v) => new Set(v).size === v.length;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const FILE_FIELDS = ['path', 'bytes', 'sha256', 'type', 'origin', 'licence'];
const ENGINE_FIELDS = ['name', 'version', 'file', 'bytes', 'sha256', 'licence', 'source'];

/** The manifest's own fields: everything except its lists of files and engines. */
function checkFields(m, bad) {
  const isMap = m.kind === 'map';
  const known = ['contract', 'kind', 'id', 'version', 'title', 'entry', 'engines', 'modes', 'input', 'audio', 'policy', 'files',
    ...(isMap ? ['views'] : ['itemTypes', 'roles'])];
  for (const key of Object.keys(m)) if (!known.includes(key)) bad(`"${key}" is not a field of the manifest`);
  if (m.contract !== 1) bad('contract must be 1');
  if (m.kind !== 'game' && m.kind !== 'map') bad('kind must be "game" or "map"');
  if (typeof m.id !== 'string' || !ID_OK.test(m.id)) bad('id must be lower-case letters, digits and -, at most 40 characters');
  if (!wholeNumber(m.version, 1, 999999)) bad('version must be a whole number, 1 or more');
  if (!text(m.title, 80)) bad('title is missing');
  if (m.entry !== 'index.html') bad('entry must be "index.html"');
  const modes = list(m.modes);
  if (!modes || modes.length === 0 || !modes.every((x) => MODES.includes(x)) || !distinct(modes)) bad('modes must list "fast", "calm" or both');
  else if (!modes.includes('calm')) bad('a fast game must also offer "calm"');
  const input = list(m.input);
  if (!input || !input.includes('keyboard') || !input.every((x) => ['keyboard', 'pointer', 'touch'].includes(x)) || !distinct(input)) bad('input must include "keyboard" (and may add "pointer", "touch")');
  if (m.audio !== 'optional' && m.audio !== 'none') bad('audio must be "optional" or "none"');
  if (m.kind === 'game') {
    const types = list(m.itemTypes);
    if (!types || types.length === 0 || !types.every((x) => ITEM_TYPES.includes(x)) || !distinct(types)) bad(`itemTypes must list one or more of: ${ITEM_TYPES.join(', ')}`);
    const roles = list(m.roles);
    if (!roles || roles.length > 12 || !roles.every((x) => typeof x === 'string' && ID_OK.test(x)) || !distinct(roles)) bad('roles must be a list of at most 12 short names');
  }
  if (isMap) {
    const views = list(m.views);
    if (!views || views.length !== 2 || !views.includes('roam') || !views.includes('race')) bad('a map lists views: ["roam", "race"]');
  }
  const policy = list(m.policy);
  if (!policy) bad('policy must be a list (normally empty)');
  for (const entry of policy ?? []) {
    const fine = isObject(entry) && Object.keys(entry).sort().join() === 'directive,reason,source'
      && POLICY_DIRECTIVES.includes(entry.directive) && POLICY_SOURCES.includes(entry.source) && text(entry.reason);
    if (!fine) bad(`policy entry ${JSON.stringify(entry)} is not one of the allowances that can be asked for`);
  }
}

/**
 * The whole index of what the manifest lists, files and engines together, built before anything is
 * looked at. A reference in a page is checked against this complete index, so neither the order of
 * the lists nor which list a file is in changes the answer.
 * @returns {{ listed: Map<string, 'file' | 'engine'>, files: object[], engines: object[] }} the
 *   entries whose paths were accepted; an entry with a bad or repeated path is reported and left out.
 */
function indexEntries(m, bad) {
  const listed = new Map();
  const claim = (p, as, where) => {
    const why = pathProblem(p);
    if (why) { bad(`${where} path ${JSON.stringify(p)} ${why}`); return false; }
    if (p === 'manifest.json') { bad(`${where} may not list manifest.json`); return false; }
    if (listed.has(p)) { bad(`${p} is listed more than once`); return false; }
    listed.set(p, as);
    return true;
  };
  const files = list(m.files);
  if (!files || files.length === 0) bad('files must list the bundle\'s files');
  const engines = list(m.engines);
  if (!engines) bad('engines must be a list (empty if no engine is used)');
  const accepted = { listed, files: [], engines: [] };
  for (const entry of files ?? []) {
    if (!isObject(entry)) { bad('a files entry is not an object'); continue; }
    for (const key of Object.keys(entry)) if (!FILE_FIELDS.includes(key)) bad(`files entry ${entry.path}: "${key}" is not a field`);
    if (claim(entry.path, 'file', 'files')) accepted.files.push(entry);
  }
  for (const entry of engines ?? []) {
    if (!isObject(entry)) { bad('an engines entry is not an object'); continue; }
    for (const key of Object.keys(entry)) if (!ENGINE_FIELDS.includes(key)) bad(`engines entry ${entry.file}: "${key}" is not a field`);
    if (claim(entry.file, 'engine', 'engines')) accepted.engines.push(entry);
  }
  if (files && !listed.has('index.html')) bad('files must include index.html');
  return accepted;
}

/** One listed file against the folder: there, a regular file, the stated size and SHA-256. */
function checkBytes(c, p, entry, where) {
  const full = path.join(c.dir, ...p.split('/'));
  if (!existsSync(full)) { c.problems.push(`${p}: listed in the manifest but not in the folder`); return null; }
  const stat = lstatSync(full);
  if (!stat.isFile()) { c.problems.push(`${p}: is not a regular file`); return null; }
  if (stat.nlink > 1) c.problems.push(`${p}: is a hard link to another file`);
  const bytes = readFileSync(full);
  if (!wholeNumber(entry.bytes, 0, 2 ** 31) || entry.bytes !== bytes.length) c.problems.push(`${p}: the manifest says ${entry.bytes} bytes, the file has ${bytes.length}`);
  if (typeof entry.sha256 !== 'string' || !HEX64.test(entry.sha256)) c.bad(`${where} ${p} needs a SHA-256`);
  else if (entry.sha256 !== sha256(bytes)) c.problems.push(`${p}: the file does not match the manifest's SHA-256`);
  return bytes;
}

function inspectText(c, p, ext, body) {
  if (ext === '.html') {
    if (/<script\b(?![^>]*\bsrc\s*=)[^>]*>/i.test(body)) c.problems.push(`${p}: has an inline script; scripts live in files`);
    if (/<style\b/i.test(body) || /\sstyle\s*=/i.test(body)) c.problems.push(`${p}: has inline style; styles live in files`);
    if (/\son[a-z]+\s*=/i.test(body)) c.problems.push(`${p}: has an inline event handler`);
    if (/<(iframe|object|embed|form|base)\b/i.test(body)) c.problems.push(`${p}: uses a frame, object, form or base element`);
    for (const ref of body.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const target = ref[1].replace(/^\.\//, '');
      if (pathProblem(target) || !c.listed.has(target)) c.problems.push(`${p}: refers to ${JSON.stringify(ref[1])}, which is not a file listed in the manifest`);
    }
  }
  if (ext === '.svg' && /<script\b|\son[a-z]+\s*=|<foreignObject\b/i.test(body)) c.problems.push(`${p}: an SVG may not contain script, event handlers or foreign content`);
  for (const [pattern, what] of FORBIDDEN_TEXT) if (pattern.test(body)) c.notes.push(`${p}: ${what} (text search only)`);
}

function checkFiles(c, files) {
  for (const entry of files) {
    const ext = path.extname(entry.path);
    if (!Object.hasOwn(TYPES, ext)) c.bad(`${entry.path}: ${ext || 'no extension'} is not a file type a bundle may contain`);
    else if (entry.type !== TYPES[ext]) c.bad(`${entry.path}: type must be "${TYPES[ext]}"`);
    if (!text(entry.origin)) c.bad(`${entry.path}: origin is missing`);
    if (!text(entry.licence)) c.bad(`${entry.path}: licence is missing`);
    const bytes = checkBytes(c, entry.path, entry, 'file');
    if (bytes) c.contents.push({ path: entry.path, kind: 'file', type: entry.type, sha256: entry.sha256, bytes });
    if (bytes && TEXT.has(ext)) inspectText(c, entry.path, ext, bytes.toString('utf8'));
  }
}

function checkEngines(c, engines) {
  for (const entry of engines) {
    if (path.extname(entry.file) !== '.js') c.bad(`${entry.file}: an engine file is a .js file`);
    for (const key of ['name', 'version', 'licence', 'source']) if (!text(entry[key])) c.bad(`engine ${entry.file}: ${key} is missing`);
    const bytes = checkBytes(c, entry.file, entry, 'engine');
    if (bytes) c.contents.push({ path: entry.file, kind: 'engine', type: TYPES['.js'], sha256: entry.sha256, bytes });
  }
}

/** Nothing may be in the folder that the manifest does not list. */
function checkFolder(c) {
  const lower = new Map();
  for (const found of walk(c.dir)) {
    if (found.kind === 'link') { c.problems.push(`${found.rel}: links are not allowed in a bundle`); continue; }
    if (found.kind !== 'file') { c.problems.push(`${found.rel}: is not a regular file`); continue; }
    if (found.rel === 'manifest.json') continue;
    if (!c.listed.has(found.rel)) c.problems.push(`${found.rel}: is in the folder but not in the manifest`);
    const key = found.rel.toLowerCase();
    if (lower.has(key)) c.problems.push(`${found.rel} and ${lower.get(key)} differ only by upper and lower case`);
    lower.set(key, found.rel);
  }
}

/** 'file', 'missing', or why it cannot be used. A folder whose names can be listed but not opened hides a file that is there. */
function lookAt(file) {
  try { return lstatSync(file).isFile() ? 'file' : 'is not a plain file'; } catch (error) { return error.code === 'ENOENT' ? 'missing' : `cannot be opened (${error.code})`; }
}

/**
 * @param {string} dir the bundle folder
 * @returns {{ problems: string[], notes: string[], manifest: object|null, manifestSha256: string|null, manifestText: string|null,
 *   contents: { path: string, kind: 'file' | 'engine', type: string, sha256: string, bytes: Buffer }[] }} `contents` are the very
 *   bytes that were checked, for whoever stores them: nothing is read a second time
 */
export function checkBundle(dir) {
  const problems = [];
  const notes = [];
  const contents = [];
  const result = (manifest = null, manifestSha256 = null, manifestText = null) => ({ problems, notes, manifest, manifestSha256, manifestText, contents });
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) { problems.push(`${dir} is not a folder`); return result(); }
  const manifestFile = path.join(dir, 'manifest.json');
  const manifestIs = lookAt(manifestFile);
  if (manifestIs !== 'file') { problems.push(manifestIs === 'missing' ? 'there is no manifest.json' : `manifest.json ${manifestIs}`); return result(); }
  const manifestBytes = readFileSync(manifestFile);
  let m;
  try { m = JSON.parse(manifestBytes.toString('utf8')); } catch { problems.push('manifest.json is not JSON'); return result(); }
  if (!isObject(m)) { problems.push('manifest.json is not an object'); return result(); }
  const bad = (message) => problems.push(`manifest: ${message}`);

  checkFields(m, bad);
  const { listed, files, engines } = indexEntries(m, bad);
  const c = { dir, problems, notes, bad, listed, contents };
  checkFiles(c, files);
  checkEngines(c, engines);
  checkFolder(c);
  return result(m, sha256(manifestBytes), manifestBytes.toString('utf8'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir || process.argv.length > 3) { console.error('Use: node tools/check-bundle.mjs <bundle folder>'); process.exit(2); }
  const { problems, notes, manifest, manifestSha256 } = checkBundle(path.resolve(dir));
  for (const note of notes) console.log(`note: ${note}`);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`PROBLEM: ${problem}`);
    console.error(`\n${problems.length} problem(s). This folder is not a valid bundle.`);
    process.exit(1);
  }
  console.log(`OK: ${manifest.kind} "${manifest.id}" version ${manifest.version}: ${manifest.files.length} file(s), ${manifest.engines.length} engine file(s).`);
  console.log(`manifest.json SHA-256: ${manifestSha256}`);
  console.log('This checks the folder only. It is not a release and not the browser checks.');
}
