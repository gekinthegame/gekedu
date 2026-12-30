// External, read-only schema 2 voice packs. No writes, playback or changes to lesson identity.
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { identityOf } from './folder.mjs';
import { fields, HEX64, isText, isList, whole } from './shapes.mjs';
import { childCopy, contains, spoken, words } from './story-text.mjs';

// Frozen English catalog including the capacity slots. A slot does not certify a recording.
export const ENGLISH = Object.freeze([
  'af_heart', 'af_bella', 'am_michael', 'bf_emma', 'af_clover', 'af_willow', 'af_juniper', 'af_maple',
  'af_hazel', 'af_lark', 'af_meadow', 'af_petal', 'af_rain', 'af_sky', 'af_sunny', 'am_river',
  'am_rowan', 'am_scout', 'am_reed', 'am_cedar', 'am_finley', 'am_bramble', 'am_harbor', 'am_jasper',
  'am_linden', 'am_milo', 'am_owen', 'am_parker', 'bf_daisy', 'bf_fern', 'bf_holly', 'bf_ivy',
  'bf_poppy', 'bf_robin', 'bf_rose', 'bm_arthur', 'bm_george', 'bm_lewis', 'bm_toby', 'bm_finn',
]);
const sha = data => createHash('sha256').update(data).digest('hex');
const digest = value => typeof value === 'string' && HEX64.test(value);
export const signedOff = value => isText(value, 120) && !/^(?:owner_pending|pending|draft-unheard)$/i.test(value.trim());
const empty = (obj, names) => names.every(name => obj[name] == null);
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?Z)?$/.test(value)) return false;
  const d = new Date(value);
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value.slice(0, 10);
}

// Enumerate before opening anything. Never follow a link or read an authored path.
function inventory(dir, multiple, fail) {
  const files = new Map();
  function walk(folder, depth, prefix) {
    if (!lstatSync(folder).isDirectory()) throw Error('expected a regular directory');
    for (const name of readdirSync(folder)) {
      const rel = prefix + name;
      const full = path.join(folder, name);
      const stat = lstatSync(full);
      if (stat.isDirectory() && depth < (multiple ? 3 : 2)) walk(full, depth + 1, rel + '/');
      else if (stat.isFile() && stat.nlink === 1 && stat.size <= 1_000_000) files.set(rel, full);
      else fail('S16', `${rel}: unexpected, linked or oversized file`);
    }
  }
  walk(dir, 0, '');
  return files;
}

function timing(durations, where, fail) {
  if (durations.some(ms => ms > 30_000)) fail('S6', `${where}: a clip is longer than 30 seconds`);
  if (durations.reduce((a, b) => a + b, 0) > 300_000) fail('S7', `${where}: story clips exceed five minutes`);
}

// Inspect the Layer III frame envelopes only. Listening and WAV provenance remain separate gates.
function mp3Duration(bytes, rate) {
  let offset = 0;
  if (bytes.toString('ascii', 0, 3) === 'ID3') {
    const size = bytes.subarray(6, 10);
    if (size.length !== 4 || size.some(b => b > 127)) return 0;
    offset = 10 + size.reduce((n, b) => n * 128 + b, 0);
  }
  let samples = 0;
  while (offset < bytes.length) {
    if (bytes.length - offset === 128 && bytes.toString('ascii', offset, offset + 3) === 'TAG') break;
    if (offset + 4 > bytes.length) return 0;
    const h = bytes.readUInt32BE(offset);
    const version = (h >>> 19) & 3;
    if (h >>> 21 !== 2047 || version === 1 || ((h >>> 17) & 3) !== 1 || ((h >>> 6) & 3) !== 3) return 0;
    const hz = [44100, 48000, 32000][(h >>> 10) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4);
    const kbps = (version === 3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
      : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[(h >>> 12) & 15];
    if (!kbps || hz !== rate) return 0;
    const count = version === 3 ? 1152 : 576;
    offset += Math.floor(count * kbps * 1000 / (8 * hz)) + ((h >>> 9) & 1);
    if (offset > bytes.length) return 0;
    samples += count;
  }
  return samples * 1000 / rate;
}

function checkClip(c, script, voiceId, pack) {
  const { draft, files, prefix, bad } = pack;
  const label = `${voiceId}/${script.clip}`;
  const file = 'audio/' + label + '.mp3';
  fields(bad, label, c, ['id', 'script', 'spokenText'], [
    'file', 'sha256', 'masterSha256', 'bytes', 'durationMs', 'sampleRate', 'channels', 'scriptApprovedBy', 'phoneticOverrides',
  ]);
  if (c.script !== script.text || c.spokenText !== spoken(script)) bad(`${label}: script or spokenText differs from lesson`);
  if ('phoneticOverrides' in c && (!Array.isArray(c.phoneticOverrides) ||
      !c.phoneticOverrides.every(p => isText(p?.word, 100) && isText(p?.spokenAs, 150) &&
        !/\p{N}/u.test(p.word) && contains(script.text, p.word) && contains(spoken(script), p.spokenAs)))) {
    bad(`${label}: pronunciation must already be in the approved spoken form`);
  }
  if (draft) {
    if (!empty(c, ['sha256', 'masterSha256', 'bytes', 'durationMs']) ||
        (c.file != null && c.file !== file && c.file !== 'audio/' + label + '.wav') ||
        (c.channels != null && c.channels !== 1) || (c.sampleRate != null && c.sampleRate !== 24000) ||
        (c.scriptApprovedBy != null && c.scriptApprovedBy !== 'owner')) bad(`${label}: invalid draft placeholder`);
    return;
  }
  if (c.file !== file || !digest(c.sha256) || !digest(c.masterSha256) || !whole(c.bytes, 1, 1_000_000) ||
      !whole(c.durationMs, 1, 1_000_000) || !whole(c.sampleRate, 8000, 48000) || c.channels !== 1 ||
      c.scriptApprovedBy !== 'owner') {
    bad(`${label}: missing MP3, master pin, metadata or script approval`);
    return;
  }
  const local = files.get(prefix + file);
  if (!local) { bad(`${label}: missing MP3`); return; }
  files.delete(prefix + file);
  const bytes = readFileSync(local);
  if (bytes.length !== c.bytes || sha(bytes) !== c.sha256) bad(`${label}: size or SHA-256 mismatch`);
  const duration = mp3Duration(bytes, c.sampleRate);
  // Encoders can add a header, delay and end padding. Do not accept a fabricated runtime.
  if (!duration || Math.abs(duration - c.durationMs) > 120) bad(`${label}: invalid MP3 frames or duration`);
}

function checkVoice(voice, story, pack) {
  const { bad, fail, draft, manifest } = pack;
  const id = voice.voiceId;
  fields(bad, id, voice, ['voiceId', 'displayName', 'clips'], ['kokoroVoice', 'voice', 'revision', 'speed', 'listenedBy', 'listenedOn']);
  if (!isText(voice.displayName, 60)) bad(`${id}: missing voice name`);
  else childCopy(voice.displayName, id, fail);
  const preset = voice.kokoroVoice ?? voice.voice;
  if (('voice' in voice && 'kokoroVoice' in voice) || (preset !== id && !(draft && preset === 'OWNER_PENDING'))) bad(`${id}: wrong preset`);
  if (draft) {
    if (!empty(voice, ['speed', 'listenedBy', 'listenedOn', 'revision'])) bad(`${id}: incomplete draft must be unheard`);
  } else if (!whole(voice.revision, 1, 1_000_000) || !Number.isFinite(voice.speed) || voice.speed <= 0 ||
      !signedOff(voice.listenedBy) || !validDate(voice.listenedOn) || voice.listenedOn.slice(0, 10) < String(manifest.generatedOn).slice(0, 10)) {
    bad(`${id}: missing revision, speed or whole-story listening review`);
  }
  if (!Array.isArray(voice.clips)) { bad(`${id}: missing clips`); return; }
  const remaining = new Map(story.scripts.map(n => [n.clip, n]));
  const durations = [];
  for (const c of voice.clips) {
    const script = remaining.get(c?.id);
    if (!script) { fail('S16', `${id}: unknown or repeated clip`); continue; }
    remaining.delete(c.id);
    checkClip(c, script, id, pack);
    if (!draft && Number.isFinite(c.durationMs)) durations.push(c.durationMs);
  }
  for (const clip of remaining.keys()) bad(`${id}: missing ${clip}`);
  if (!draft) timing(durations, story.id + '/' + id, fail);
}

function checkManifest(story, pack) {
  const { manifest: m, voices, lesson, identity, draft, bad, fail } = pack;
  const production = ['kokoroVersion', 'modelSha256', 'lexiconSha256', 'generatedOn'];
  if (!fields(bad, story.id, m, ['schema', 'lessonId', 'version', 'identity', 'storyId', 'engine', 'defaultVoice', 'voices'],
    ['clipsPending', ...production])) return;
  if (m.schema !== 2 || m.lessonId !== lesson.lessonId || m.version !== lesson.version || m.identity !== identity ||
      m.storyId !== story.id || m.engine !== 'kokoro' || m.defaultVoice !== voices[0] || !isList(m.voices, 1, voices.length)) {
    bad(`${story.id}: expected schema 2, exact lesson and story pins, Kokoro and the pinned voice catalog`);
    return;
  }
  if ('clipsPending' in m && m.clipsPending !== draft) bad(`${story.id}: clipsPending contradicts checker mode`);
  if (draft ? !empty(m, production) : !signedOff(m.kokoroVersion) || !digest(m.modelSha256) ||
      !digest(m.lexiconSha256) || !validDate(m.generatedOn)) bad(`${story.id}: invalid generation metadata`);
  const ids = new Set();
  const names = new Set();
  for (const voice of m.voices) {
    if (!voices.includes(voice?.voiceId) || ids.has(voice.voiceId)) { bad('unregistered or duplicate voice'); continue; }
    ids.add(voice.voiceId);
    checkVoice(voice, story, pack);
    if (typeof voice.displayName === 'string') names.add(voice.displayName.trim().toLowerCase());
  }
  if (names.size !== ids.size || !ids.has(m.defaultVoice)) fail('S15', 'duplicate voice names or missing default voice');
  if (draft && ids.size !== voices.length) bad('draft slots must preserve the pinned voice list');
}

export function checkPacks(ctx, stories, fail, note) {
  const { lesson, options, files: lessonFiles } = ctx;
  const voices = lesson.subject === 'spanish' ? ['ef_dora'] : ENGLISH;
  const draft = Boolean(options.draftUnheard);
  const audio = { clipsPending: draft, defaultVoice: voices[0], voiceIds: voices, packs: [] };
  const bad = message => fail('S15', message);
  if (draft) {
    for (const story of stories) timing(story.scripts.map(n => words(spoken(n)) * 400), story.id, fail);
    note(`DRAFT UNHEARD. Voice off · Captions on. ${voices.length} pinned slots, default ${voices[0]}. No recording approval.`);
  }
  if (!options.voicePack) {
    if (!draft) bad('release checks need --voice-pack <folder>');
    return audio;
  }
  const multiple = stories.length > 1;
  const identity = identityOf(lessonFiles);
  try {
    const files = inventory(options.voicePack, multiple, fail);
    for (const story of stories) {
      const prefix = multiple ? story.id + '/' : '';
      const name = prefix + 'narration-manifest.json';
      if (!files.has(name)) { bad(`missing ${name}`); continue; }
      const raw = readFileSync(files.get(name));
      files.delete(name);
      const manifest = JSON.parse(raw);
      checkManifest(story, { manifest, files, prefix, voices, lesson, identity, draft, bad, fail });
      audio.packs.push({ manifest, sha256: sha(raw) });
      note(`${name} SHA-256 ${sha(raw)}`);
    }
    for (const name of files.keys()) fail('S16', `unlisted file ${name}`);
  } catch (error) {
    bad(`cannot read voice pack: ${error.message}`);
  }
  return audio;
}
