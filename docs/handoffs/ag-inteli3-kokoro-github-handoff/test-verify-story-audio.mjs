#!/usr/bin/env node
// Standalone self-tests for verify-story-audio.mjs (schema 2 multi-voice + legacy schema 1).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { verifyStoryAudioManifest, parseWavHeader } from './verify-story-audio.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../..');
const ALLOWLIST = path.join(REPO, 'publish/allowlist.json');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function makeSilentWav(durationMs = 1500, sampleRate = 24000, channels = 1) {
  const bytesPerSample = 2;
  const numSamples = Math.round((sampleRate * durationMs) / 1000);
  const dataBytes = numSamples * channels * bytesPerSample;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  buf.writeUInt16LE(channels * bytesPerSample, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);
  return buf;
}

function makeFakeMp3(payloadBytes = 2048) {
  const buf = Buffer.alloc(payloadBytes);
  buf[0] = 0xff; buf[1] = 0xfb; buf[2] = 0x50; buf[3] = 0x00;
  return buf;
}

function makeV2Fixture(voiceIds = ['af_heart', 'af_bella'], ext = '.mp3') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-audio-v2-'));
  const audioDir = path.join(dir, 'audio');
  fs.mkdirSync(audioDir);

  const lexicon = { schema: 1, updatedOn: '2026-12-28', entries: [{ word: 'Uh-oh', spokenAs: 'Uh oh', scope: 'global', notes: 'test', verifiedOn: '2026-12-28' }] };
  const lexBytes = Buffer.from(JSON.stringify(lexicon, null, 2) + '\n', 'utf8');
  const lexPath = path.join(dir, 'phonetic-lexicon.json');
  fs.writeFileSync(lexPath, lexBytes);

  const script = {
    scenes: [
      { id: 'scene-1', script: 'Uh-oh! The paint station needs 20 gears!', spokenText: 'Uh oh! The paint station needs twenty gears!' },
      { id: 'scene-2', script: 'First 46 gears, then 37 more gears. How many?', spokenText: 'First forty-six gears, then thirty-seven more gears. How many?' },
    ],
  };
  const scriptPath = path.join(dir, 'script.json');
  fs.writeFileSync(scriptPath, JSON.stringify(script, null, 2) + '\n', 'utf8');

  const voices = voiceIds.map((vid, i) => {
    const vDir = path.join(audioDir, vid);
    fs.mkdirSync(vDir, { recursive: true });
    const b1 = ext === '.wav' ? makeSilentWav(1800, 24000, 1) : makeFakeMp3(2048);
    const b2 = ext === '.wav' ? makeSilentWav(2200, 24000, 1) : makeFakeMp3(2048);
    fs.writeFileSync(path.join(vDir, `scene-1${ext}`), b1);
    fs.writeFileSync(path.join(vDir, `scene-2${ext}`), b2);
    return {
      voiceId: vid,
      displayName: `Friend ${i + 1}`,
      kokoroVoice: vid,
      speed: 0.95,
      listenedBy: null,
      listenedOn: null,
      clips: [
        {
          id: 'scene-1', file: `audio/${vid}/scene-1${ext}`, sha256: sha256(b1), bytes: b1.length,
          durationMs: 1800, sampleRate: 24000, channels: 1,
          script: script.scenes[0].script, spokenText: script.scenes[0].spokenText,
          phoneticOverrides: [{ word: 'Uh-oh', spokenAs: 'Uh oh' }], scriptApprovedBy: 'owner',
        },
        {
          id: 'scene-2', file: `audio/${vid}/scene-2${ext}`, sha256: sha256(b2), bytes: b2.length,
          durationMs: 2200, sampleRate: 24000, channels: 1,
          script: script.scenes[1].script, spokenText: script.scenes[1].spokenText,
          phoneticOverrides: [], scriptApprovedBy: 'owner',
        },
      ],
    };
  });

  const manifest = {
    schema: 2,
    lessonId: 'grade-2/math/m2-l04',
    storyId: 'beeper-gear-dispatch',
    engine: 'kokoro',
    kokoroVersion: '1.0.0-test',
    modelSha256: 'a'.repeat(64),
    lexiconSha256: sha256(lexBytes),
    generatedOn: '2026-12-28',
    defaultVoice: voiceIds[0],
    voices,
  };
  const manifestPath = path.join(audioDir, 'narration-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return { dir, audioDir, manifestPath, scriptPath, lexPath, manifest };
}

function makeV1Fixture(ext = '.mp3') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-audio-v1-'));
  const audioDir = path.join(dir, 'audio');
  fs.mkdirSync(audioDir);
  const b1 = ext === '.wav' ? makeSilentWav(1800, 24000, 1) : makeFakeMp3(2048);
  fs.writeFileSync(path.join(audioDir, `scene-1${ext}`), b1);
  const manifest = {
    schema: 1, lessonId: 'grade-2/math/m2-l04', storyId: 'beeper-gear-dispatch',
    engine: 'kokoro', kokoroVersion: '1.0.0-test', modelSha256: 'a'.repeat(64), lexiconSha256: 'c'.repeat(64), generatedOn: '2026-12-28',
    clips: [{
      id: 'scene-1', file: `audio/scene-1${ext}`, sha256: sha256(b1), bytes: b1.length,
      durationMs: 1800, sampleRate: 24000, channels: 1, voice: 'af_heart', speed: 0.95,
      script: 'Two gears left here.', spokenText: 'Two gears left here.', phoneticOverrides: [],
      scriptApprovedBy: 'owner', listenedBy: 'owner', listenedOn: '2026-12-28',
    }],
  };
  const manifestPath = path.join(audioDir, 'narration-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return { dir, manifestPath };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ok   ${name}`);
}

test('parseWavHeader reads 24000 Hz mono PCM accurately', () => {
  const hdr = parseWavHeader(makeSilentWav(1250, 24000, 1));
  assert.equal(hdr.ok, true);
  assert.equal(hdr.sampleRate, 24000);
  assert.equal(hdr.channels, 1);
  assert.equal(hdr.durationMs, 1250);
});

test('schema 2 scales cleanly to 12 voices (no 4-voice cap) in synthesized & approved .mp3 modes', () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `voice_${i + 1}`);
  const fx = makeV2Fixture(twelve, '.mp3');
  try {
    const r = verifyStoryAudioManifest(fx.manifestPath, {
      mode: 'synthesized', scriptPath: fx.scriptPath, lexiconPath: fx.lexPath, allowlistPath: ALLOWLIST,
    });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
    assert.equal(r.schema, 2);
    assert.equal(r.summary.voices, 12);
    assert.equal(r.summary.clips, 24);

    fx.manifest.voices.forEach((v) => { v.listenedBy = 'owner'; v.listenedOn = '2026-12-28'; });
    fs.writeFileSync(fx.manifestPath, JSON.stringify(fx.manifest, null, 2) + '\n');
    const app = verifyStoryAudioManifest(fx.manifestPath, {
      mode: 'approved', scriptPath: fx.scriptPath, lexiconPath: fx.lexPath, allowlistPath: ALLOWLIST,
    });
    assert.equal(app.ok, true, JSON.stringify(app.errors));
  } finally { fs.rmSync(fx.dir, { recursive: true, force: true }); }
});

test('schema 2 rejects defaultVoice outside voices[], duplicate voiceId, wrong subfolder, cross-voice script drift, and jargon warning', () => {
  const fx = makeV2Fixture(['af_heart', 'af_bella'], '.wav');
  try {
    fx.manifest.defaultVoice = 'missing_voice';
    fx.manifest.voices[0].displayName = 'Kokoro Heart af_heart';
    fx.manifest.voices[1].clips[0].file = 'audio/af_heart/scene-1.wav';
    fx.manifest.voices[1].clips[1].script = 'Different text spoken by Bella!';
    fx.manifest.voices[1].clips[1].sampleRate = 16000;
    fs.writeFileSync(fx.manifestPath, JSON.stringify(fx.manifest, null, 2) + '\n');
    const r = verifyStoryAudioManifest(fx.manifestPath, { mode: 'synthesized', allowlistPath: ALLOWLIST, allowWav: true });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some((e) => e.includes('defaultVoice "missing_voice"')), JSON.stringify(r.errors));
    assert.ok(r.errors.some((e) => e.includes('must match "audio/af_bella/scene-1.wav"')), JSON.stringify(r.errors));
    assert.ok(r.errors.some((e) => e.includes('differs from first voice')), JSON.stringify(r.errors));
    assert.ok(r.warnings.some((w) => w.includes('technical/preset jargon')), JSON.stringify(r.warnings));
    assert.ok(r.warnings.some((w) => w.includes('24000 Hz')), JSON.stringify(r.warnings));

    const fxDup = makeV2Fixture(['af_heart', 'af_bella'], '.mp3');
    try {
      fxDup.manifest.voices[1].voiceId = 'af_heart';
      fs.writeFileSync(fxDup.manifestPath, JSON.stringify(fxDup.manifest, null, 2) + '\n');
      const rDup = verifyStoryAudioManifest(fxDup.manifestPath, { mode: 'draft' });
      assert.equal(rDup.ok, false);
      assert.ok(rDup.errors.some((e) => e.includes('duplicate voiceId')));
    } finally { fs.rmSync(fxDup.dir, { recursive: true, force: true }); }
  } finally { fs.rmSync(fx.dir, { recursive: true, force: true }); }
});

test('schema 2 .wav allowlist gate, tampered hash, duration mismatch, single-word clip, secrets & personal names', () => {
  const fx = makeV2Fixture(['af_heart'], '.wav');
  try {
    const blocked = verifyStoryAudioManifest(fx.manifestPath, { mode: 'synthesized', allowlistPath: ALLOWLIST });
    assert.equal(blocked.ok, false);
    assert.ok(blocked.errors.some((e) => e.includes('.wav')));

    const wavFile = path.join(fx.audioDir, 'af_heart', 'scene-1.wav');
    const tampered = Buffer.from(fs.readFileSync(wavFile));
    tampered[tampered.length - 1] = 1;
    fs.writeFileSync(wavFile, tampered);
    fx.manifest.voices[0].clips[1].durationMs = 5000;
    fx.manifest.voices[0].clips[0].script = 'Hello';
    fx.manifest.voices[0].clips[1].script = 'Token ghp_1234567890123456789012345 with Maya';
    fs.writeFileSync(fx.manifestPath, JSON.stringify(fx.manifest, null, 2) + '\n');
    const r = verifyStoryAudioManifest(fx.manifestPath, { mode: 'synthesized', allowWav: true, names: ['Maya'] });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some((e) => e.includes('sha256 mismatch')));
    assert.ok(r.errors.some((e) => e.includes('durationMs mismatch')));
    assert.ok(r.errors.some((e) => e.includes('only 1 word')));
    assert.ok(r.errors.some((e) => e.includes('GitHub token')));
    assert.ok(r.errors.some((e) => e.includes('blocked personal name')));
  } finally { fs.rmSync(fx.dir, { recursive: true, force: true }); }
});

test('legacy schema 1 remains backward-compatible', () => {
  const fx = makeV1Fixture('.mp3');
  try {
    const r = verifyStoryAudioManifest(fx.manifestPath, { mode: 'approved', allowlistPath: ALLOWLIST });
    assert.equal(r.ok, true, JSON.stringify(r.errors));
    assert.equal(r.schema, 1);
  } finally { fs.rmSync(fx.dir, { recursive: true, force: true }); }
});

console.log(`ALL ${passed}/${passed} verify-story-audio (schema 2 + legacy schema 1) self-tests passed.`);
