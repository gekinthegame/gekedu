#!/usr/bin/env node
// Standalone verifier for Concierge-Kokoro story narration packs (#4166, #4170, #4181, #4193, #4194, #4198).
// Primary contract: schema 2 (extensible multi-voice roster, audio/<voiceId>/<clipId>.<ext>).
// Legacy compatible: schema 1 (single-voice clip list, audio/<clipId>.<ext>).
//
// Usage:
//   node verify-story-audio.mjs <path/to/audio/narration-manifest.json>
//     [--mode=draft|synthesized|approved]
//     [--script <path/to/script.json>]
//     [--lexicon <path/to/phonetic-lexicon.json>]
//     [--allowlist <path/to/publish/allowlist.json>]
//     [--allow-wav]
//     [--names "Name1,Name2"]
//     [--json]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SHA256_RE = /^[0-9a-f]{64}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CLIP_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const VOICE_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const SAFE_V1_REL_RE = /^audio\/[a-z0-9][a-z0-9-]{0,63}\.(wav|mp3)$/;
const SAFE_V2_REL_RE = /^audio\/[a-z0-9][a-z0-9_-]{0,63}\/[a-z0-9][a-z0-9-]{0,63}\.(wav|mp3)$/;
const PRESET_JARGON_RE = /\b(kokoro|af_|am_|bf_|bm_|ef_|em_|ff_|hf_|jf_|zf_)/i;

const DEFAULT_MAX_FILE_BYTES = 2_000_000;
const BASELINE_SAMPLE_RATE = 24_000; // Verified 21/21 real Kokoro WAV samples (#4194)
const BASELINE_CHANNELS = 1;         // Verified 21/21 mono (#4194)
const MAX_SCENE_WORDS = 40;
const MAX_STORY_WORDS = 250;
const MAX_SCENE_DURATION_MS = 45_000;
const MAX_STORY_DURATION_MS = 300_000;
const MIN_CLIP_WORDS = 2; // Rule: never generate a single word or number by itself
const DURATION_TOLERANCE_MS = 250;

const SECRET_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key block'],
  [/\bsk-ant-[A-Za-z0-9_-]{8,}/, 'API key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'cloud access key'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/, 'GitHub token'],
  [/\b(SETUP_CODE|ADMIN_SECRET|API_KEY|SECRET_ACCESS_KEY)['"]?\s*[:=]\s*['"]?[A-Za-z0-9_\-]{8,}/, 'secret assignment'],
];

const V1_TOP_KEYS = [
  'schema', 'lessonId', 'storyId', 'engine', 'kokoroVersion', 'modelSha256', 'lexiconSha256', 'generatedOn', 'clips',
];
const V1_CLIP_KEYS = [
  'id', 'file', 'sha256', 'bytes', 'durationMs', 'sampleRate', 'channels', 'voice', 'speed',
  'script', 'spokenText', 'phoneticOverrides', 'scriptApprovedBy', 'listenedBy', 'listenedOn',
];

const V2_TOP_KEYS = [
  'schema', 'lessonId', 'storyId', 'engine', 'kokoroVersion', 'modelSha256', 'lexiconSha256', 'generatedOn', 'defaultVoice', 'voices',
];
const V2_VOICE_KEYS = [
  'voiceId', 'displayName', 'kokoroVoice', 'speed', 'listenedBy', 'listenedOn', 'clips',
];
const V2_CLIP_KEYS = [
  'id', 'file', 'sha256', 'bytes', 'durationMs', 'sampleRate', 'channels', 'script', 'spokenText', 'phoneticOverrides', 'scriptApprovedBy',
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function wordCount(text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function parseIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Parse RIFF/WAVE header (PCM/IEEE float) to verify audio metadata directly from file bytes. */
export function parseWavHeader(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44) return { ok: false, error: 'too short for WAV header' };
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return { ok: false, error: 'missing RIFF/WAVE signature' };
  }
  const riffSize = buf.readUInt32LE(4);
  if (riffSize + 8 > buf.length) return { ok: false, error: `RIFF size (${riffSize + 8}) exceeds file length (${buf.length})` };

  let offset = 12;
  let fmt = null;
  let dataBytes = null;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;
    const bodyEnd = bodyStart + chunkSize;
    if (bodyEnd > buf.length) return { ok: false, error: `truncated WAV chunk "${chunkId}"` };
    if (chunkId === 'fmt ') {
      if (chunkSize < 16) return { ok: false, error: 'WAV fmt chunk too short' };
      fmt = {
        audioFormat: buf.readUInt16LE(bodyStart),
        channels: buf.readUInt16LE(bodyStart + 2),
        sampleRate: buf.readUInt32LE(bodyStart + 4),
        byteRate: buf.readUInt32LE(bodyStart + 8),
        blockAlign: buf.readUInt16LE(bodyStart + 12),
        bitsPerSample: buf.readUInt16LE(bodyStart + 14),
      };
    } else if (chunkId === 'data') {
      dataBytes = chunkSize;
    }
    offset = bodyEnd + (chunkSize % 2);
  }
  if (!fmt) return { ok: false, error: 'missing WAV fmt chunk' };
  if (dataBytes === null) return { ok: false, error: 'missing WAV data chunk' };
  if (fmt.byteRate <= 0 || fmt.channels <= 0 || fmt.sampleRate <= 0) {
    return { ok: false, error: 'invalid WAV sample rate, channels, or byte rate' };
  }
  return {
    ok: true,
    channels: fmt.channels,
    sampleRate: fmt.sampleRate,
    bitsPerSample: fmt.bitsPerSample,
    durationMs: Math.round((dataBytes / fmt.byteRate) * 1000),
    dataBytes,
  };
}

/** Basic MP3 frame/ID3 sanity check (zero external dependencies). */
export function sniffMp3(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return { ok: false, error: 'too short for MP3' };
  let offset = 0;
  if (buf.toString('ascii', 0, 3) === 'ID3') {
    if (buf.length < 10) return { ok: false, error: 'truncated ID3 tag' };
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    offset = 10 + size;
  }
  if (offset + 2 > buf.length) return { ok: false, error: 'missing MP3 audio frame after ID3 header' };
  const hasSync = buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0;
  if (!hasSync) return { ok: false, error: 'missing MP3 frame sync bytes' };
  return { ok: true };
}

function scanTextSafety(text, label, names, errors) {
  if (typeof text !== 'string') return;
  for (const [re, what] of SECRET_PATTERNS) {
    if (re.test(text)) errors.push(`${label}: contains possible ${what}`);
  }
  for (const rawName of names) {
    const name = rawName.trim();
    if (name.length < 2) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const pat = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'u');
    if (pat.test(text)) errors.push(`${label}: contains blocked personal name match`);
  }
}

function extractScriptClips(scriptObj) {
  const map = new Map();
  for (const scene of scriptObj?.scenes ?? []) {
    if (scene?.id && typeof scene.script === 'string') {
      map.set(scene.id, { script: scene.script, spokenText: scene.spokenText ?? scene.script });
    }
    if (scene?.hint?.id && typeof scene.hint.script === 'string') {
      map.set(scene.hint.id, { script: scene.hint.script, spokenText: scene.hint.spokenText ?? scene.hint.script });
    }
  }
  return map;
}

function validateHeaderFields(manifest, mode, expectedKeys, errors, warnings) {
  for (const key of expectedKeys) {
    if (!Object.hasOwn(manifest, key)) errors.push(`missing top-level field "${key}"`);
  }
  for (const key of Object.keys(manifest)) {
    if (!expectedKeys.includes(key)) warnings.push(`unexpected top-level field "${key}"`);
  }
  if (typeof manifest.lessonId !== 'string' || !/^grade-(k|[1-5])\/[a-z-]+\/m\d+-l\d+$/.test(manifest.lessonId)) {
    errors.push(`invalid lessonId: ${JSON.stringify(manifest.lessonId)}`);
  }
  if (typeof manifest.storyId !== 'string' || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(manifest.storyId)) {
    errors.push(`invalid storyId: ${JSON.stringify(manifest.storyId)}`);
  }
  if (manifest.engine !== 'kokoro') errors.push(`engine must be "kokoro" (got ${JSON.stringify(manifest.engine)})`);

  if (mode === 'draft') {
    if (manifest.kokoroVersion !== null && (typeof manifest.kokoroVersion !== 'string' || !manifest.kokoroVersion.trim())) {
      errors.push('kokoroVersion must be null or a non-empty string');
    }
    if (manifest.modelSha256 !== null && !SHA256_RE.test(String(manifest.modelSha256))) {
      errors.push('modelSha256 must be null or a 64-char lowercase hex SHA-256');
    }
    if (manifest.lexiconSha256 !== null && !SHA256_RE.test(String(manifest.lexiconSha256))) {
      errors.push('lexiconSha256 must be null or a 64-char lowercase hex SHA-256');
    }
    if (manifest.generatedOn !== null && !parseIsoDate(manifest.generatedOn)) {
      errors.push('generatedOn must be null or YYYY-MM-DD');
    }
  } else {
    if (typeof manifest.kokoroVersion !== 'string' || !manifest.kokoroVersion.trim()) errors.push('kokoroVersion required in synthesized/approved mode');
    if (!SHA256_RE.test(String(manifest.modelSha256))) errors.push('modelSha256 (64-hex) required in synthesized/approved mode');
    if (!SHA256_RE.test(String(manifest.lexiconSha256))) errors.push('lexiconSha256 (64-hex) required in synthesized/approved mode');
    if (!parseIsoDate(manifest.generatedOn)) errors.push('generatedOn (YYYY-MM-DD) required in synthesized/approved mode');
  }
}

function validateClipAudio({ clip, label, ext, storyRoot, allowlist, mode, allowWav, errors, warnings, stats }) {
  if (mode === 'draft') {
    if (clip.sha256 !== null && !SHA256_RE.test(String(clip.sha256))) errors.push(`${label}: sha256 must be null or 64-hex`);
    if (clip.bytes !== null && (!Number.isInteger(clip.bytes) || clip.bytes <= 0 || clip.bytes > allowlist.maxFileBytes)) {
      errors.push(`${label}: bytes must be null or 1..${allowlist.maxFileBytes}`);
    }
    if (clip.durationMs !== null && (!Number.isInteger(clip.durationMs) || clip.durationMs <= 0 || clip.durationMs > MAX_SCENE_DURATION_MS)) {
      errors.push(`${label}: durationMs must be null or 1..${MAX_SCENE_DURATION_MS}`);
    }
    if (clip.sampleRate !== null && (!Number.isInteger(clip.sampleRate) || clip.sampleRate <= 0)) {
      errors.push(`${label}: sampleRate must be null or positive integer`);
    } else if (clip.sampleRate !== null && clip.sampleRate !== BASELINE_SAMPLE_RATE) {
      warnings.push(`${label}: sampleRate ${clip.sampleRate} differs from verified Kokoro baseline ${BASELINE_SAMPLE_RATE} Hz (#4194)`);
    }
    if (clip.channels !== null && clip.channels !== 1 && clip.channels !== 2) {
      errors.push(`${label}: channels must be null, 1, or 2`);
    } else if (clip.channels !== null && clip.channels !== BASELINE_CHANNELS) {
      warnings.push(`${label}: channels ${clip.channels} differs from verified Kokoro mono baseline ${BASELINE_CHANNELS} (#4194)`);
    }
    return;
  }

  if (!SHA256_RE.test(String(clip.sha256))) errors.push(`${label}: sha256 (64-hex) required`);
  if (!Number.isInteger(clip.bytes) || clip.bytes <= 0 || clip.bytes > allowlist.maxFileBytes) {
    errors.push(`${label}: bytes must be an integer in 1..${allowlist.maxFileBytes}`);
  }
  if (!Number.isInteger(clip.durationMs) || clip.durationMs <= 0 || clip.durationMs > MAX_SCENE_DURATION_MS) {
    errors.push(`${label}: durationMs must be an integer in 1..${MAX_SCENE_DURATION_MS}`);
  } else {
    stats.durationMs += clip.durationMs;
  }
  if (!Number.isInteger(clip.sampleRate) || clip.sampleRate <= 0) {
    errors.push(`${label}: sampleRate must be a positive integer`);
  } else if (clip.sampleRate !== BASELINE_SAMPLE_RATE) {
    warnings.push(`${label}: sampleRate ${clip.sampleRate} differs from verified Kokoro baseline ${BASELINE_SAMPLE_RATE} Hz (#4194)`);
  }
  if (clip.channels !== 1 && clip.channels !== 2) {
    errors.push(`${label}: channels must be 1 or 2`);
  } else if (clip.channels !== BASELINE_CHANNELS) {
    warnings.push(`${label}: channels ${clip.channels} differs from verified Kokoro mono baseline ${BASELINE_CHANNELS} (#4194)`);
  }

  if (!ext) return;
  const fullPath = path.join(storyRoot, ...clip.file.split('/'));
  let fileStat;
  try {
    fileStat = fs.lstatSync(fullPath);
  } catch {
    errors.push(`${label}: audio file missing on disk: ${clip.file}`);
    return;
  }
  if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
    errors.push(`${label}: audio file must be a regular file (not symlink): ${clip.file}`);
    return;
  }
  if (fileStat.size > allowlist.maxFileBytes) {
    errors.push(`${label}: file exceeds maxFileBytes (${fileStat.size} > ${allowlist.maxFileBytes})`);
  }
  if (fileStat.size !== clip.bytes) {
    errors.push(`${label}: bytes mismatch (manifest ${clip.bytes}, disk ${fileStat.size})`);
  }
  stats.bytes += fileStat.size;

  const bytes = fs.readFileSync(fullPath);
  const actualHash = sha256(bytes);
  if (actualHash !== clip.sha256) {
    errors.push(`${label}: sha256 mismatch (manifest ${clip.sha256}, disk ${actualHash})`);
  }

  if (ext === '.wav') {
    stats.wavCount++;
    const wav = parseWavHeader(bytes);
    if (!wav.ok) {
      errors.push(`${label}: invalid WAV (${wav.error})`);
    } else {
      if (wav.sampleRate !== clip.sampleRate) errors.push(`${label}: sampleRate mismatch (manifest ${clip.sampleRate}, WAV ${wav.sampleRate})`);
      if (wav.channels !== clip.channels) errors.push(`${label}: channels mismatch (manifest ${clip.channels}, WAV ${wav.channels})`);
      if (Math.abs(wav.durationMs - clip.durationMs) > DURATION_TOLERANCE_MS) {
        errors.push(`${label}: durationMs mismatch (manifest ${clip.durationMs}ms, WAV ${wav.durationMs}ms)`);
      }
    }
  } else if (ext === '.mp3') {
    const mp3 = sniffMp3(bytes);
    if (!mp3.ok) errors.push(`${label}: invalid MP3 (${mp3.error})`);
  }
}

function validateClipText({ clip, label, lexiconEntries, expectedScriptClips, errors, warnings, sceneGroupWords }) {
  let words = 0;
  if (typeof clip.script !== 'string' || !clip.script.trim()) {
    errors.push(`${label}: script must be a non-empty string`);
  } else {
    words = wordCount(clip.script);
    if (words < MIN_CLIP_WORDS) errors.push(`${label}: script has only ${words} word (never generate a single word or number alone)`);
    if (words > MAX_SCENE_WORDS) errors.push(`${label}: script has ${words} words (max ${MAX_SCENE_WORDS} per scene)`);
    const m = typeof clip.id === 'string' ? clip.id.match(/^(scene-\d+)/) : null;
    if (m) sceneGroupWords.set(m[1], (sceneGroupWords.get(m[1]) ?? 0) + words);
  }
  if (typeof clip.spokenText !== 'string' || !clip.spokenText.trim()) {
    errors.push(`${label}: spokenText must be a non-empty string`);
  } else if (wordCount(clip.spokenText) < MIN_CLIP_WORDS) {
    errors.push(`${label}: spokenText has fewer than ${MIN_CLIP_WORDS} words`);
  }

  if (!Array.isArray(clip.phoneticOverrides)) {
    errors.push(`${label}: phoneticOverrides must be an array`);
  } else {
    for (const ov of clip.phoneticOverrides) {
      if (!ov || typeof ov.word !== 'string' || !ov.word.trim() || typeof ov.spokenAs !== 'string' || !ov.spokenAs.trim()) {
        errors.push(`${label}: phoneticOverrides entries must have non-empty word and spokenAs strings`);
      } else if (typeof clip.spokenText === 'string' && !clip.spokenText.includes(ov.spokenAs)) {
        warnings.push(`${label}: spokenText does not contain override spokenAs "${ov.spokenAs}"`);
      } else if (lexiconEntries && !lexiconEntries.some((e) => e.word === ov.word && e.spokenAs === ov.spokenAs)) {
        warnings.push(`${label}: phonetic override "${ov.word}" -> "${ov.spokenAs}" is not yet recorded in shared phonetic-lexicon.json`);
      }
    }
    if (clip.phoneticOverrides.length === 0 && typeof clip.script === 'string' && typeof clip.spokenText === 'string' && clip.script !== clip.spokenText) {
      warnings.push(`${label}: spokenText differs from script with empty phoneticOverrides (expected only for number-to-word expansion)`);
    }
  }

  if (expectedScriptClips) {
    const exp = expectedScriptClips.get(clip.id);
    if (!exp) errors.push(`${label}: clip id not found in script.json`);
    else if (clip.script !== exp.script) errors.push(`${label}: script does not match script.json byte for byte`);
  }
  return words;
}

export function verifyStoryAudioManifest(manifestPath, opts = {}) {
  const mode = opts.mode ?? 'draft';
  const allowWav = Boolean(opts.allowWav);
  const names = Array.isArray(opts.names) ? opts.names : [];
  const errors = [];
  const warnings = [];

  if (!['draft', 'synthesized', 'approved'].includes(mode)) {
    return { ok: false, mode, errors: [`invalid --mode "${mode}" (expected draft, synthesized, or approved)`], warnings, summary: null };
  }

  let allowlist = { extensions: ['.mp3'], maxFileBytes: DEFAULT_MAX_FILE_BYTES };
  if (opts.allowlistPath) {
    try {
      const parsed = JSON.parse(fs.readFileSync(opts.allowlistPath, 'utf8'));
      if (Array.isArray(parsed.extensions)) allowlist.extensions = parsed.extensions;
      if (Number.isInteger(parsed.maxFileBytes) && parsed.maxFileBytes > 0) allowlist.maxFileBytes = parsed.maxFileBytes;
    } catch (err) {
      errors.push(`allowlist unreadable (${opts.allowlistPath}): ${err.message}`);
    }
  }

  const resolvedManifest = path.resolve(manifestPath);
  let stat;
  try {
    stat = fs.lstatSync(resolvedManifest);
  } catch {
    return { ok: false, mode, errors: [`manifest not found: ${resolvedManifest}`], warnings, summary: null };
  }
  if (stat.isSymbolicLink() || !stat.isFile()) {
    return { ok: false, mode, errors: [`manifest must be a plain file (not symlink): ${resolvedManifest}`], warnings, summary: null };
  }
  const rawText = fs.readFileSync(resolvedManifest, 'utf8');
  scanTextSafety(rawText, 'narration-manifest.json', names, errors);

  let manifest;
  try {
    manifest = JSON.parse(rawText);
  } catch (err) {
    return { ok: false, mode, errors: [`manifest JSON parse error: ${err.message}`], warnings, summary: null };
  }
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { ok: false, mode, errors: ['manifest root must be a JSON object'], warnings, summary: null };
  }

  const manifestDir = path.dirname(resolvedManifest);
  const storyRoot = path.basename(manifestDir) === 'audio' ? path.dirname(manifestDir) : manifestDir;

  let lexiconEntries = null;
  if (opts.lexiconPath) {
    try {
      const lexBytes = fs.readFileSync(path.resolve(opts.lexiconPath));
      const lexHash = sha256(lexBytes);
      scanTextSafety(lexBytes.toString('utf8'), 'phonetic-lexicon.json', names, errors);
      const lex = JSON.parse(lexBytes.toString('utf8'));
      if (lex.schema !== 1 || !Array.isArray(lex.entries)) errors.push('phonetic-lexicon.json must have schema: 1 and entries: []');
      else lexiconEntries = lex.entries;
      if (manifest.lexiconSha256 !== null && manifest.lexiconSha256 !== lexHash) {
        errors.push(`lexiconSha256 mismatch: manifest has ${manifest.lexiconSha256}, file is ${lexHash}`);
      }
    } catch (err) {
      errors.push(`lexicon unreadable (${opts.lexiconPath}): ${err.message}`);
    }
  }

  let expectedScriptClips = null;
  if (opts.scriptPath) {
    try {
      expectedScriptClips = extractScriptClips(JSON.parse(fs.readFileSync(path.resolve(opts.scriptPath), 'utf8')));
    } catch (err) {
      errors.push(`script unreadable (${opts.scriptPath}): ${err.message}`);
    }
  }

  if (manifest.schema === 2) {
    validateHeaderFields(manifest, mode, V2_TOP_KEYS, errors, warnings);
    if (typeof manifest.defaultVoice !== 'string' || !VOICE_ID_RE.test(manifest.defaultVoice)) {
      errors.push(`invalid defaultVoice: ${JSON.stringify(manifest.defaultVoice)}`);
    }
    if (!Array.isArray(manifest.voices) || manifest.voices.length === 0) {
      errors.push('voices must be a non-empty array');
      return { ok: errors.length === 0, mode, errors, warnings, summary: null };
    }

    const seenVoices = new Set();
    const seenFiles = new Set();
    const baselineScripts = new Map(); // clipId -> script (must match identically across every voice!)
    let totalClips = 0;
    let totalBytes = 0;
    let totalWavCount = 0;
    let maxVoiceDurationMs = 0;
    let refTotalWords = 0;

    for (const [vIdx, voice] of manifest.voices.entries()) {
      const vLabel = `voices[${vIdx}] (${voice?.voiceId ?? 'unknown'})`;
      if (!voice || typeof voice !== 'object' || Array.isArray(voice)) {
        errors.push(`${vLabel}: must be an object`);
        continue;
      }
      for (const key of V2_VOICE_KEYS) {
        if (!Object.hasOwn(voice, key)) errors.push(`${vLabel}: missing field "${key}"`);
      }
      for (const key of Object.keys(voice)) {
        if (!V2_VOICE_KEYS.includes(key)) warnings.push(`${vLabel}: unexpected field "${key}"`);
      }
      if (typeof voice.voiceId !== 'string' || !VOICE_ID_RE.test(voice.voiceId)) {
        errors.push(`${vLabel}: invalid voiceId`);
      } else if (seenVoices.has(voice.voiceId)) {
        errors.push(`${vLabel}: duplicate voiceId "${voice.voiceId}"`);
      } else {
        seenVoices.add(voice.voiceId);
      }
      if (typeof voice.displayName !== 'string' || !voice.displayName.trim()) {
        errors.push(`${vLabel}: displayName must be a non-empty friendly string`);
      } else if (PRESET_JARGON_RE.test(voice.displayName)) {
        warnings.push(`${vLabel}: displayName "${voice.displayName}" exposes technical/preset jargon (child UI shows friendly names only per #4193)`);
      }

      if (mode === 'draft') {
        if (typeof voice.kokoroVoice !== 'string' || !voice.kokoroVoice.trim()) {
          errors.push(`${vLabel}: kokoroVoice must be "OWNER_PENDING" or a preset id`);
        }
        if (voice.speed !== null && (typeof voice.speed !== 'number' || !Number.isFinite(voice.speed) || voice.speed <= 0 || voice.speed > 2)) {
          errors.push(`${vLabel}: speed must be null or a positive number <= 2`);
        }
      } else {
        if (typeof voice.kokoroVoice !== 'string' || !voice.kokoroVoice.trim() || voice.kokoroVoice === 'OWNER_PENDING') {
          errors.push(`${vLabel}: kokoroVoice must be a concrete Kokoro preset id in ${mode} mode`);
        }
        if (typeof voice.speed !== 'number' || !Number.isFinite(voice.speed) || voice.speed <= 0 || voice.speed > 2) {
          errors.push(`${vLabel}: speed must be a finite number in (0, 2] in ${mode} mode`);
        }
      }
      if (mode === 'approved') {
        if (typeof voice.listenedBy !== 'string' || !voice.listenedBy.trim()) errors.push(`${vLabel}: listenedBy required in approved mode`);
        if (!parseIsoDate(voice.listenedOn)) errors.push(`${vLabel}: listenedOn (YYYY-MM-DD) required in approved mode`);
      } else {
        if (voice.listenedBy !== null && (typeof voice.listenedBy !== 'string' || !voice.listenedBy.trim())) {
          errors.push(`${vLabel}: listenedBy must be null or a non-empty string`);
        }
        if (voice.listenedOn !== null && !parseIsoDate(voice.listenedOn)) {
          errors.push(`${vLabel}: listenedOn must be null or YYYY-MM-DD`);
        }
      }

      if (!Array.isArray(voice.clips) || voice.clips.length === 0) {
        errors.push(`${vLabel}: clips must be a non-empty array`);
        continue;
      }

      const seenIds = new Set();
      const sceneGroupWords = new Map();
      const stats = { durationMs: 0, bytes: 0, wavCount: 0 };
      let voiceWords = 0;

      for (const [cIdx, clip] of voice.clips.entries()) {
        totalClips++;
        const label = `${vLabel}.clips[${cIdx}] (${clip?.id ?? 'unknown'})`;
        if (!clip || typeof clip !== 'object' || Array.isArray(clip)) {
          errors.push(`${label}: must be an object`);
          continue;
        }
        for (const key of V2_CLIP_KEYS) {
          if (!Object.hasOwn(clip, key)) errors.push(`${label}: missing field "${key}"`);
        }
        for (const key of Object.keys(clip)) {
          if (!V2_CLIP_KEYS.includes(key)) warnings.push(`${label}: unexpected field "${key}"`);
        }
        if (typeof clip.id !== 'string' || !CLIP_ID_RE.test(clip.id)) errors.push(`${label}: invalid id`);
        else if (seenIds.has(clip.id)) errors.push(`${label}: duplicate clip id "${clip.id}"`);
        else seenIds.add(clip.id);

        voiceWords += validateClipText({ clip, label, lexiconEntries, expectedScriptClips, errors, warnings, sceneGroupWords });
        if (typeof clip.id === 'string' && typeof clip.script === 'string') {
          if (!baselineScripts.has(clip.id)) baselineScripts.set(clip.id, clip.script);
          else if (baselineScripts.get(clip.id) !== clip.script) {
            errors.push(`${label}: script differs from first voice's script for "${clip.id}" (every voice must speak identical approved text)`);
          }
        }

        if (mode !== 'draft' && (typeof clip.scriptApprovedBy !== 'string' || !clip.scriptApprovedBy.trim())) {
          errors.push(`${label}: scriptApprovedBy required in ${mode} mode`);
        } else if (clip.scriptApprovedBy !== null && (typeof clip.scriptApprovedBy !== 'string' || !clip.scriptApprovedBy.trim())) {
          errors.push(`${label}: scriptApprovedBy must be null or a non-empty string`);
        }

        const fileAbsentAllowed = mode === 'draft' && (clip.file === undefined || clip.file === null);
        let ext = null;
        if (!fileAbsentAllowed) {
          if (typeof clip.file !== 'string' || !SAFE_V2_REL_RE.test(clip.file)) {
            errors.push(`${label}: invalid file path ${JSON.stringify(clip.file)} (expected "audio/<voiceId>/<id>.wav" or ".mp3")`);
          } else {
            if (seenFiles.has(clip.file)) errors.push(`${label}: duplicate file path "${clip.file}"`);
            seenFiles.add(clip.file);
            ext = path.extname(clip.file).toLowerCase();
            if (typeof voice.voiceId === 'string' && typeof clip.id === 'string' && clip.file !== `audio/${voice.voiceId}/${clip.id}${ext}`) {
              errors.push(`${label}: file "${clip.file}" must match "audio/${voice.voiceId}/${clip.id}${ext}"`);
            }
            if (!allowlist.extensions.includes(ext)) {
              const msg = `${label}: extension "${ext}" is not in publish/allowlist.json (${allowlist.extensions.join(', ')})`;
              if (mode === 'draft' || allowWav) warnings.push(msg);
              else errors.push(`${msg} — transcode to .mp3 or pass --allow-wav during Phase 1 master checks`);
            }
          }
        }

        validateClipAudio({ clip, label, ext, storyRoot, allowlist, mode, allowWav, errors, warnings, stats });
      }

      if (expectedScriptClips) {
        for (const expId of expectedScriptClips.keys()) {
          if (!seenIds.has(expId)) errors.push(`${vLabel}: missing clip required by script.json: "${expId}"`);
        }
      }
      for (const expId of baselineScripts.keys()) {
        if (!seenIds.has(expId)) errors.push(`${vLabel}: missing clip "${expId}" present in other voices`);
      }
      for (const [sceneKey, words] of sceneGroupWords.entries()) {
        if (words > MAX_SCENE_WORDS) warnings.push(`${vLabel} ${sceneKey} (including hint clips): ${words} words exceeds combined ${MAX_SCENE_WORDS}-word scene budget (#4174/#4176)`);
      }
      if (voiceWords > MAX_STORY_WORDS) errors.push(`${vLabel}: total spoken words ${voiceWords} exceeds max ${MAX_STORY_WORDS}`);
      if (mode !== 'draft' && stats.durationMs > MAX_STORY_DURATION_MS) {
        errors.push(`${vLabel}: total story duration ${stats.durationMs}ms exceeds max ${MAX_STORY_DURATION_MS}ms (5 minutes)`);
      }
      if (vIdx === 0) refTotalWords = voiceWords;
      totalBytes += stats.bytes;
      totalWavCount += stats.wavCount;
      if (stats.durationMs > maxVoiceDurationMs) maxVoiceDurationMs = stats.durationMs;
    }

    if (typeof manifest.defaultVoice === 'string' && !seenVoices.has(manifest.defaultVoice)) {
      errors.push(`defaultVoice "${manifest.defaultVoice}" is not present in voices[]`);
    }

    return {
      ok: errors.length === 0,
      mode,
      schema: 2,
      errors,
      warnings,
      summary: {
        lessonId: manifest.lessonId,
        storyId: manifest.storyId,
        defaultVoice: manifest.defaultVoice,
        voices: manifest.voices.length,
        clips: totalClips,
        totalWords: refTotalWords,
        totalDurationMs: maxVoiceDurationMs,
        totalBytes,
        wavCount: totalWavCount,
      },
    };
  }

  // ---- Legacy schema 1 (single-voice) ----
  if (manifest.schema !== 1) {
    return { ok: false, mode, errors: [`schema must be 2 (multi-voice) or 1 (legacy single-voice); got ${JSON.stringify(manifest.schema)}`], warnings, summary: null };
  }
  validateHeaderFields(manifest, mode, V1_TOP_KEYS, errors, warnings);
  if (!Array.isArray(manifest.clips) || manifest.clips.length === 0) {
    errors.push('clips must be a non-empty array');
    return { ok: errors.length === 0, mode, errors, warnings, summary: null };
  }

  const seenIds = new Set();
  const seenFiles = new Set();
  const sceneGroupWords = new Map();
  const stats = { durationMs: 0, bytes: 0, wavCount: 0 };
  let totalWords = 0;

  for (const [idx, clip] of manifest.clips.entries()) {
    const label = `clips[${idx}] (${clip?.id ?? 'unknown'})`;
    if (!clip || typeof clip !== 'object' || Array.isArray(clip)) { errors.push(`${label}: must be an object`); continue; }
    for (const key of V1_CLIP_KEYS) if (!Object.hasOwn(clip, key)) errors.push(`${label}: missing field "${key}"`);
    for (const key of Object.keys(clip)) if (!V1_CLIP_KEYS.includes(key)) warnings.push(`${label}: unexpected field "${key}"`);
    if (typeof clip.id !== 'string' || !CLIP_ID_RE.test(clip.id)) errors.push(`${label}: invalid id`);
    else if (seenIds.has(clip.id)) errors.push(`${label}: duplicate clip id "${clip.id}"`);
    else seenIds.add(clip.id);

    totalWords += validateClipText({ clip, label, lexiconEntries, expectedScriptClips, errors, warnings, sceneGroupWords });

    const fileAbsentAllowed = mode === 'draft' && (clip.file === undefined || clip.file === null);
    let ext = null;
    if (!fileAbsentAllowed) {
      if (typeof clip.file !== 'string' || !SAFE_V1_REL_RE.test(clip.file)) {
        errors.push(`${label}: invalid file path ${JSON.stringify(clip.file)} (expected "audio/<id>.wav" or "audio/<id>.mp3")`);
      } else {
        if (seenFiles.has(clip.file)) errors.push(`${label}: duplicate file path "${clip.file}"`);
        seenFiles.add(clip.file);
        ext = path.extname(clip.file).toLowerCase();
        if (clip.file !== `audio/${clip.id}${ext}`) errors.push(`${label}: file "${clip.file}" must match clip id ("audio/${clip.id}${ext}")`);
        if (!allowlist.extensions.includes(ext)) {
          const msg = `${label}: extension "${ext}" is not in publish/allowlist.json (${allowlist.extensions.join(', ')})`;
          if (mode === 'draft' || allowWav) warnings.push(msg);
          else errors.push(`${msg} — transcode to .mp3 or pass --allow-wav during Phase 1 master checks`);
        }
      }
    }

    if (mode === 'draft') {
      if (typeof clip.voice !== 'string' || !clip.voice.trim()) errors.push(`${label}: voice must be "OWNER_PENDING" or a preset id`);
      if (clip.speed !== null && (typeof clip.speed !== 'number' || !Number.isFinite(clip.speed) || clip.speed <= 0 || clip.speed > 2)) {
        errors.push(`${label}: speed must be null or a positive number <= 2`);
      }
    } else {
      if (typeof clip.voice !== 'string' || !clip.voice.trim() || clip.voice === 'OWNER_PENDING') errors.push(`${label}: voice must be a concrete Kokoro preset id in ${mode} mode`);
      if (typeof clip.speed !== 'number' || !Number.isFinite(clip.speed) || clip.speed <= 0 || clip.speed > 2) errors.push(`${label}: speed must be a finite number in (0, 2] in ${mode} mode`);
      if (typeof clip.scriptApprovedBy !== 'string' || !clip.scriptApprovedBy.trim()) errors.push(`${label}: scriptApprovedBy required in ${mode} mode`);
    }
    if (mode === 'approved') {
      if (typeof clip.listenedBy !== 'string' || !clip.listenedBy.trim()) errors.push(`${label}: listenedBy required in approved mode`);
      if (!parseIsoDate(clip.listenedOn)) errors.push(`${label}: listenedOn (YYYY-MM-DD) required in approved mode`);
    } else {
      if (clip.listenedBy !== null && (typeof clip.listenedBy !== 'string' || !clip.listenedBy.trim())) errors.push(`${label}: listenedBy must be null or a non-empty string`);
      if (clip.listenedOn !== null && !parseIsoDate(clip.listenedOn)) errors.push(`${label}: listenedOn must be null or YYYY-MM-DD`);
    }

    validateClipAudio({ clip, label, ext, storyRoot, allowlist, mode, allowWav, errors, warnings, stats });
  }

  if (expectedScriptClips) {
    for (const expId of expectedScriptClips.keys()) {
      if (!seenIds.has(expId)) errors.push(`missing clip required by script.json: "${expId}"`);
    }
  }
  for (const [sceneKey, words] of sceneGroupWords.entries()) {
    if (words > MAX_SCENE_WORDS) warnings.push(`${sceneKey} (including hint clips): ${words} words exceeds combined ${MAX_SCENE_WORDS}-word scene budget (#4174/#4176)`);
  }
  if (totalWords > MAX_STORY_WORDS) errors.push(`total spoken words ${totalWords} exceeds max ${MAX_STORY_WORDS}`);
  if (mode !== 'draft' && stats.durationMs > MAX_STORY_DURATION_MS) errors.push(`total story duration ${stats.durationMs}ms exceeds max ${MAX_STORY_DURATION_MS}ms (5 minutes)`);

  return {
    ok: errors.length === 0,
    mode,
    schema: 1,
    errors,
    warnings,
    summary: {
      lessonId: manifest.lessonId,
      storyId: manifest.storyId,
      voices: 1,
      clips: manifest.clips.length,
      totalWords,
      totalDurationMs: stats.durationMs,
      totalBytes: stats.bytes,
      wavCount: stats.wavCount,
    },
  };
}

function parseArgs(argv) {
  const opts = { mode: 'draft', allowWav: false, json: false, names: [] };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--mode=')) opts.mode = a.slice(7);
    else if (a === '--mode') opts.mode = argv[++i];
    else if (a === '--script') opts.scriptPath = argv[++i];
    else if (a === '--lexicon') opts.lexiconPath = argv[++i];
    else if (a === '--allowlist') opts.allowlistPath = argv[++i];
    else if (a === '--allow-wav') opts.allowWav = true;
    else if (a === '--names') opts.names = String(argv[++i] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--json') opts.json = true;
    else positional.push(a);
  }
  return { manifestPath: positional[0], opts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { manifestPath, opts } = parseArgs(process.argv.slice(2));
  if (!manifestPath) {
    console.error('Usage: node verify-story-audio.mjs <audio/narration-manifest.json> [--mode=draft|synthesized|approved] [--script script.json] [--lexicon phonetic-lexicon.json] [--allowlist publish/allowlist.json] [--allow-wav] [--names "A,B"] [--json]');
    process.exit(2);
  }
  const result = verifyStoryAudioManifest(manifestPath, opts);
  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const s = result.summary;
    console.log(`${result.ok ? 'OK' : 'FAIL'} [${result.mode}/s${result.schema ?? '?'}] ${s ? `${s.storyId} (${s.voices} voice(s), ${s.clips} clips, ${s.totalWords} words/voice, ${s.totalDurationMs}ms max, ${s.totalBytes}B)` : ''}`);
    for (const w of result.warnings) console.log(`  WARN: ${w}`);
    for (const e of result.errors) console.error(`  ERR:  ${e}`);
  }
  process.exit(result.ok ? 0 : 1);
}
