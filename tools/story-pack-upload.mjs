#!/usr/bin/env node
// Offline only. The operator keeps the stage.json digest separately.
// Local install writes only story-media. The server takes in drafts at startup.
// After verifying, the R2 keys are exactly objects[].key. Once those objects
// are present, each drafts[].path is one JSON argument to the operator's
// ingestVoicePack(db, config, pack, now). Never import as SQL or release here.
import { createHash, createPrivateKey, createPublicKey, randomUUID, sign, verify } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import {
  closeSync, constants, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync,
  readSync, readdirSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { isatty } from 'node:tty';
import { fileURLToPath } from 'node:url';
import { canonical } from '../api/src/canonical.js';
import * as local from './lesson/check.mjs';
import { identityOf } from './lesson/folder.mjs';

const usage = `node tools/story-pack-upload.mjs <check|stage|verify|install> <lesson folder>
  --identity <approved lesson SHA-256> --voice-pack <schema 2 folder>
  [--baseline <Format 1 folder>] [--out <stage folder> --public-key <STORY_PACK_KEY>]
  [--stage-sha256 <saved stageSha256>] [--data <local data folder>]

check   Validate the whole lesson and recordings. No output folder or key.
stage   Create a new local folder. Supply an unencrypted Ed25519 PKCS#8 PEM
        on stdin and the trusted public key (32 bytes, unpadded base64url).
verify  Recheck the source and existing stage with that public key and
        --stage-sha256 from the original stage result. No private key.
install Run verify with the same inputs, then copy into --data <folder>
        under story-media. The local server reads drafts at its next start.

One story uses narration-manifest.json and audio/ under the pack folder.
For multiple stories, each story id has its own such subfolder.
No network, database writes, release or change to the lesson.`;

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = obj => Buffer.from(JSON.stringify(obj, null, 2) + '\n');
const required = (condition, reason) => { if (!condition) throw Error(reason); };
const supportedCheckers = new Set(['gek-lesson-check/5', 'gek-lesson-check/6']);

// The two branches are reviewed separately. Until integration, accept only
// the fixed sibling with d33541cf's exact transitive checker sources. Never
// load a checker from an operator argument, the audio folder or the cwd.
async function checker() {
  if (supportedCheckers.has(local.CHECKER)) return local;
  required(local.CHECKER === 'gek-lesson-check/3', 'Expected a reviewed Format 2 checker');
  const root = new URL('../../format2-checker/', import.meta.url);
  const modules = [
    'harness/protocol.mjs', 'site/js/game-protocol.js', 'site/js/print-rules.js', 'tools/check-bundle.mjs',
    ...['check', 'draws', 'figures-dots', 'figures', 'folder', 'html', 'marking', 'print', 'rules-meaning',
      'rules-shape', 'shapes', 'stories', 'story-teaching', 'story-text', 'voice-packs', 'words']
      .map(name => `tools/lesson/${name}.mjs`),
  ];
  const files = new Map(modules.map(name => {
    const file = fileURLToPath(new URL(name, root));
    required(realpathSync(file) === file, 'Unexpected link in sibling checker');
    return [name, readFile(file)];
  }));
  required(identityOf(files) === '791bee9853d70357d1d51b0bfe4c7e3c92b6b3c4308d4394465905bb177ed01c',
    'The sibling checker differs from the reviewed Format 2 checker');
  return import(new URL('tools/lesson/check.mjs', root));
}

function folder(dir) {
  required(lstatSync(dir).isDirectory(), 'Expected a plain directory: ' + dir);
  return realpathSync(dir);
}

function readFile(file, max = 1_000_000) {
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    required(stat.isFile() && stat.nlink === 1 && stat.size > 0 && stat.size <= max, 'Invalid file: ' + file);
    const bytes = readFileSync(fd);
    required(bytes.length === stat.size, 'File changed during read: ' + file);
    return bytes;
  } finally { closeSync(fd); }
}

function options(args) {
  const [mode, dir, ...rest] = args;
  const flags = new Map();
  const allowed = ['--identity', '--voice-pack', '--baseline'];
  if (mode !== 'check') allowed.push('--out', '--public-key');
  if (mode === 'verify' || mode === 'install') allowed.push('--stage-sha256');
  if (mode === 'install') allowed.push('--data');
  required(['check', 'stage', 'verify', 'install'].includes(mode) && dir && !dir.startsWith('--'), usage);
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i], value = rest[i + 1];
    required(allowed.includes(key) && !flags.has(key) && value && (key === '--public-key' || !value.startsWith('--')), usage);
    flags.set(key, value);
  }
  const identity = flags.get('--identity');
  required(/^[0-9a-f]{64}$/.test(identity) && flags.has('--voice-pack'), usage);
  const opts = { mode, identity, lesson: folder(dir), voicePack: folder(flags.get('--voice-pack')) };
  if (mode === 'verify' || mode === 'install') {
    opts.stageSha256 = flags.get('--stage-sha256');
    required(/^[0-9a-f]{64}$/.test(opts.stageSha256), usage);
  }
  if (mode === 'install') {
    required(flags.has('--data'), usage);
    opts.data = path.resolve(flags.get('--data'));
  }
  const { version } = JSON.parse(readFile(path.join(opts.lesson, 'lesson.json')));
  required(Number.isInteger(version) && version >= 1 && version <= 1_000_000, 'Invalid lesson version');
  opts.baseline = folder(flags.get('--baseline') ?? path.join(opts.lesson, '..', 'v' + (version - 1)));
  readFile(path.join(opts.baseline, 'lesson.json'));
  if (mode !== 'check') {
    const key = flags.get('--public-key');
    required(flags.has('--out') && key && /^[\w-]{43}$/.test(key) &&
      Buffer.from(key, 'base64url').toString('base64url') === key, usage);
    opts.publicKey = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: key }, format: 'jwk' });
    const out = path.resolve(flags.get('--out'));
    opts.out = path.join(realpathSync(path.dirname(out)), path.basename(out));
    for (const dir of [opts.lesson, opts.voicePack, opts.baseline]) {
      const rel = path.relative(dir, opts.out);
      required(rel === '..' || rel.startsWith('..' + path.sep), 'Keep the stage outside the input folders');
    }
  }
  return opts;
}

// Mirrors signedBytes in Format 2 API v6. The listening record, display name,
// byte length and duration are checked against the source separately.
export function signatureInput({ lessonId, version, identity, storyId, voiceId, revision, clips }) {
  return Buffer.from(canonical({
    schema: 'gek-story-voice-pack/1', lessonId, version, identity, storyId, voiceId, revision,
    clips: clips.map(({ clipId, script, spokenText, sha256 }) => ({ clipId, script, spokenText, sha256 })),
  }));
}

function signingKey(publicKey) {
  const pem = Buffer.alloc(4096);
  try {
    if (isatty(0)) throw Error();
    let n = 0;
    while (n < pem.length) {
      const size = readSync(0, pem, n, pem.length - n);
      if (!size) break;
      n += size;
    }
    if (n === pem.length || !/^-----BEGIN PRIVATE KEY-----\r?\n[A-Za-z0-9+/=\r\n]+\r?\n-----END PRIVATE KEY-----\s*$/.test(pem.toString('utf8', 0, n))) throw Error();
    const key = createPrivateKey(pem.subarray(0, n));
    if (key.asymmetricKeyType !== 'ed25519' || !createPublicKey(key).equals(publicKey)) throw Error();
    return key;
  } catch {
    throw Error('Expected a matching Ed25519 PKCS#8 private key on stdin');
  } finally { pem.fill(0); }
}

// The checker validates the entire folder, including S15/S16, the MP3 frames,
// timings, approved scripts, voice catalog, file inventory and listening gates.
// Map only recorded voices. A catalog slot alone is never an ingest row.
async function prepare({ lesson, baseline, voicePack, identity }) {
  const { checkLesson, CHECKER } = await checker();
  required(supportedCheckers.has(CHECKER), 'Wrong lesson checker');
  const read = checkLesson(lesson, { baseline, voicePack, release: true });
  required(!read.problems.length, read.problems.slice(0, 5).map(p => `[${p.rule}] ${p.message}`).join('\n'));
  required(read.lesson.format === 2 && read.clipsPending === false, 'Expected a recorded Format 2 lesson');
  required(read.identity === identity, 'Lesson does not match the approved identity');
  const { lessonId, version, stories } = read.lesson;
  const manifests = [], objects = new Map(), drafts = new Map();
  for (const { manifest, sha256 } of read.audio.packs) {
    const { storyId, voices } = manifest;
    const prefix = stories.length > 1 ? storyId + '/' : '';
    const story = stories.find(s => s.id === storyId);
    const lines = story.scenes.flatMap(s => [s.narration, s.miss?.narration]).concat(story.calmLine).filter(Boolean);
    manifests.push({ storyId, sha256 });
    for (const voice of voices) {
      const { voiceId, revision, displayName, listenedBy, listenedOn } = voice;
      required(listenedBy.trim().length <= 80 && listenedOn.trim().length <= 40,
        'Listening record would be truncated on ingest');
      const byId = new Map(voice.clips.map(c => [c.id, c]));
      // Always sign in playback order. A multi-story manifest uses qualified
      // clip names, whereas the API identifies the story separately.
      const clips = lines.map(line => {
        const { file, script, spokenText, sha256, bytes, durationMs } = byId.get(line.clip);
        const clipId = line.clip.slice(prefix.length);
        const key = `clips/${sha256}.mp3`;
        if (!objects.has(key)) objects.set(key, { file: path.join(voicePack, prefix, file), sha256, bytes });
        return { clipId, script, spokenText, sha256, bytes, durationMs };
      });
      const name = `ingest/${storyId}.${voiceId}.r${revision}.json`;
      drafts.set(name, { lessonId, version, identity, storyId, voiceId, revision, displayName, listenedBy, listenedOn, clips });
    }
  }
  required(drafts.size && objects.size, 'No recordings');
  const header = { schema: 'gek-story-voice-stage/1', checker: CHECKER, lessonId, version, identity, manifests };
  return { header, objects, drafts };
}

function inventory(dir, names) {
  const entries = readdirSync(dir);
  const expected = new Set(names.map(name => path.basename(name)));
  required(entries.length === expected.size && entries.every(name => expected.has(name)),
    'Missing or extra entries in ' + dir);
}

function materialize({ out, publicKey }, plan, key) {
  const { header, objects, drafts } = plan;
  const index = { ...header, objects: [], drafts: [] };
  const put = (name, data) => writeFileSync(path.join(out, name), data, { flag: 'wx', mode: 0o600 });
  if (key) {
    mkdirSync(path.join(out, 'clips'));
    mkdirSync(path.join(out, 'ingest'));
  } else {
    inventory(folder(out), ['clips', 'ingest', 'stage.json']);
    inventory(folder(path.join(out, 'clips')), [...objects.keys()]);
    inventory(folder(path.join(out, 'ingest')), [...drafts.keys()]);
  }
  for (const [name, { file, sha256, bytes }] of objects) {
    // Check the actual buffer about to be written, not just the earlier scan.
    const data = readFile(key ? file : path.join(out, name), bytes);
    required(data.length === bytes && sha(data) === sha256, 'MP3 mismatch: ' + name);
    if (key) put(name, data);
    index.objects.push({ key: name, contentType: 'audio/mpeg', sha256, bytes });
  }
  for (const [name, pack] of drafts) {
    const input = signatureInput(pack);
    const raw = key ? null : readFile(path.join(out, name));
    const signature = key ? sign(null, input, key).toString('base64url') : JSON.parse(raw).signature;
    required(typeof signature === 'string' && /^[\w-]{86}$/.test(signature) &&
      Buffer.from(signature, 'base64url').toString('base64url') === signature &&
      verify(null, input, publicKey, Buffer.from(signature, 'base64url')), 'Invalid signature: ' + name);
    const payload = json({ ...pack, signature });
    if (key) put(name, payload);
    else required(raw.equals(payload), 'Draft differs from checked inputs: ' + name);
    index.drafts.push({ path: name, sha256: sha(payload) });
  }
  const bytes = json(index);
  if (key) put('stage.json', bytes);
  else required(readFile(path.join(out, 'stage.json')).equals(bytes), 'Stage index mismatch');
  return sha(bytes);
}

// The local server accepts this inventory at start (story-media-local.mjs).
// The signed pack stays byte-for-byte intact. The inventory pins its unsigned
// metadata and each clip size, including repeated clips in playback order.
const inventorySchema = 'gek-story-media-installed/1';
const maxInventory = 8_000_000;
const maxPack = 262_144;
const digest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const packName = /^ingest\/([a-z0-9][a-z0-9-]{0,40})\.([a-z]{2}_[a-z0-9]{1,30})\.r([1-9][0-9]{0,6})\.json$/;
const present = file => lstatSync(file, { throwIfNoEntry: false }) !== undefined;

function ensureFolder(dir) {
  try { mkdirSync(dir, { mode: 0o700 }); }
  catch (e) { if (e.code !== 'EEXIST') throw e; }
  required(folder(dir) === dir, 'Unexpected link in ' + dir);
}

function readChecked(file, hash, max) {
  const bytes = readFile(file, max);
  required(sha(bytes) === hash, 'File hash differs: ' + file);
  return bytes;
}

// Both existing and incoming packs are identified by their actual bytes.
// Comparing filenames alone would conflate different lessons and versions.
function inspectStage(dir, stage, revisions) {
  required(digest(stage), 'Invalid stage digest');
  folder(dir);
  const ingest = folder(path.join(dir, 'ingest'));
  const index = JSON.parse(readChecked(path.join(dir, 'stage.json'), stage, 1_000_000));
  required(index.schema === 'gek-story-voice-stage/1' && Array.isArray(index.drafts) && index.drafts.length,
    'Invalid stage index: ' + stage);
  const clips = new Map();
  const packs = index.drafts.map(({ path: name, sha256 }) => {
    const parts = typeof name === 'string' && packName.exec(name);
    required(parts && digest(sha256), 'Invalid draft path or digest in ' + stage);
    const raw = readChecked(path.join(dir, name), sha256, maxPack);
    const pack = JSON.parse(raw);
    required(pack.storyId === parts[1] && pack.voiceId === parts[2] && pack.revision === Number(parts[3]) &&
      pack.lessonId === index.lessonId && pack.version === index.version && pack.identity === index.identity &&
      Array.isArray(pack.clips) && pack.clips.length >= 1 && pack.clips.length <= 40, 'Invalid draft: ' + name);
    const key = JSON.stringify([pack.lessonId, pack.version, pack.storyId, pack.voiceId, pack.revision]);
    const prior = revisions.get(key);
    required(!prior || prior.sha256 === sha256,
      'Conflicting revision ' + key + ' in stages ' + prior?.stage + ' and ' + stage + '. Use a new revision.');
    revisions.set(key, { stage, sha256 });
    const ordered = pack.clips.map(({ sha256, bytes }) => {
      required(digest(sha256) && Number.isInteger(bytes) && bytes > 0 && bytes <= 1_000_000 &&
        (!clips.has(sha256) || clips.get(sha256) === bytes), 'Invalid clip in ' + name);
      clips.set(sha256, bytes);
      return { sha256, bytes };
    });
    return { path: 'stages/' + stage + '/' + name, bytes: raw.length, sha256, clips: ordered };
  });
  inventory(ingest, packs.map(p => p.path));
  return { packs, clips };
}

function installedStages(file, root, revisions) {
  if (!present(file)) return [];
  const info = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(readFile(file, maxInventory)));
  required(info?.schema === inventorySchema && Array.isArray(info.stages), 'Invalid installed.json');
  const seen = new Set();
  for (const entry of info.stages) {
    required(digest(entry?.stage) && !seen.has(entry.stage) && Number.isSafeInteger(entry.installedAt) &&
      entry.installedAt >= 0, 'Invalid stage in installed.json');
    seen.add(entry.stage);
    const dir = path.join(root, 'stages', entry.stage);
    inventory(folder(dir), ['ingest', 'stage.json']);
    const { packs } = inspectStage(dir, entry.stage, revisions);
    required(isDeepStrictEqual(entry.packs, packs), 'installed.json disagrees with stage ' + entry.stage);
  }
  return info.stages;
}

// All final paths share the same filesystem and a single writer. A failed
// copy cannot leave a truncated final file that would poison a later retry.
function publishFile(root, file, bytes) {
  // An interrupted temporary file never appears inside a stage or clip directory.
  const tmp = path.join(root, '.install-' + randomUUID());
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    try { writeFileSync(fd, bytes); fsyncSync(fd); }
    finally { closeSync(fd); }
    required(readFile(tmp, bytes.length).equals(bytes), 'Copy failed: ' + file);
    renameSync(tmp, file);
  } finally { rmSync(tmp, { force: true }); }
}

function install({ out, data, stageSha256: stage, lesson, baseline, voicePack }) {
  const revisions = new Map();
  const { packs, clips } = inspectStage(out, stage, revisions);
  const target = path.join(realpathSync(path.dirname(data)), path.basename(data));
  const root = path.join(target, 'story-media');
  const outside = (dir, other) => {
    const rel = path.relative(dir, other);
    return rel === '..' || rel.startsWith('..' + path.sep);
  };
  for (const source of [lesson, baseline, voicePack, out]) {
    required(outside(source, root) && outside(root, source), 'Keep story-media separate from the inputs and stage');
  }
  ensureFolder(target);
  ensureFolder(root);
  const lock = path.join(root, '.install.lock');
  let fd;
  try { fd = openSync(lock, 'wx', 0o600); }
  catch (error) {
    if (error.code === 'EEXIST') throw Error('Install lock exists: ' + lock + '. Check for another installer before retrying.');
    throw error;
  }
  try {
    try { writeFileSync(fd, String(process.pid) + '\n'); }
    finally { closeSync(fd); }
    const file = path.join(root, 'installed.json');
    const stagesDir = path.join(root, 'stages');
    ensureFolder(stagesDir);
    const stages = installedStages(file, root, revisions);
    const prior = stages.find(row => row.stage === stage);
    const installedAt = prior?.installedAt ?? Date.now();
    const next = prior ? null : json({ schema: inventorySchema, stages: [...stages, { stage, installedAt, packs }] });
    required(!next || next.length <= maxInventory, 'installed.json would exceed 8000000 bytes');

    const dest = path.join(stagesDir, stage);
    ensureFolder(path.join(root, 'clips'));
    ensureFolder(dest);
    ensureFolder(path.join(dest, 'ingest'));
    const copy = (name, target, hash, limit) => {
      if (!present(target)) {
        required(!prior, 'Missing installed file: ' + target);
        publishFile(root, target, readChecked(path.join(out, name), hash, limit));
      }
      return readChecked(target, hash, limit);
    };
    for (const [hash, size] of clips) {
      const name = 'clips/' + hash + '.mp3';
      required(copy(name, path.join(root, name), hash, size).length === size, 'Wrong clip size: ' + name);
    }
    for (const pack of packs) {
      const name = 'ingest/' + path.basename(pack.path);
      copy(name, path.join(root, pack.path), pack.sha256, maxPack);
    }
    copy('stage.json', path.join(dest, 'stage.json'), stage, 1_000_000);
    inventory(dest, ['ingest', 'stage.json']);
    required(isDeepStrictEqual(inspectStage(dest, stage, revisions).packs, packs), 'Installed stage differs');
    if (next) publishFile(root, file, next);
    return { changed: !prior, installedAt };
  } finally { unlinkSync(lock); }
}

async function main(args) {
  if (args.length === 1 && args[0] === '--help') return console.log(usage);
  const opts = options(args);
  const plan = await prepare(opts);
  const { mode, identity, out } = opts;
  const summary = {
    mode, identity, stories: plan.header.manifests.length, drafts: plan.drafts.size, objects: plan.objects.size,
    clips: [...plan.drafts.values()].reduce((n, p) => n + p.clips.length, 0),
  };
  if (mode === 'stage') {
    const key = signingKey(opts.publicKey);
    // Exclusive creation. Never clean up an existing output or resume a
    // partial stage. The index is written last and the whole tree read back.
    mkdirSync(out, { mode: 0o700 });
    try {
      summary.stageSha256 = materialize(opts, plan, key);
      required(materialize(opts, plan) === summary.stageSha256, 'Readback failed');
    } catch (error) {
      rmSync(out, { recursive: true, force: true });
      throw error;
    }
  } else if (mode === 'verify' || mode === 'install') {
    summary.stageSha256 = materialize(opts, plan);
    required(summary.stageSha256 === opts.stageSha256, 'Stage differs from the saved digest');
    if (mode === 'install') {
      Object.assign(summary, install(opts));
      summary.message = 'The local server checks installed drafts at its next start. No recording was released.';
    }
  }
  console.log(JSON.stringify(summary));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
