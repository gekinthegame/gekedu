#!/usr/bin/env node
/**
 * Independent validator for docs/handoffs/ag-gk-g1-spanish-audio-scripts/.
 * Checks:
 *  - All 48 lessons (20 K + 28 G1) present with exact sourceLessonSha256 & sourceParentNotesSha256 matching disk
 *  - All 13 source packet SHA256SUMS hashes match disk (zero mutation of frozen packets)
 *  - Exactly 10 WL.K12.NM.1.* listening lessons (5 K + 5 G1) with unrecorded/null clip placeholders
 *  - Zero external audio URLs, zero recorded: true, zero synthetic/approved voices
 *  - Phrase banks & phonetic cue index internal integrity
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(HERE, rel), 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const manifest = readJson('AUDIO_SCRIPTS_MANIFEST.json');
const phrases = readJson('PHRASE_BANKS_48_LESSONS.json');
const phonetic = readJson('PHONETIC_CUE_INDEX.json');

// 1. Source packets intact and read-only
assert.equal(manifest.sourcePackets.length, 13, 'expected 5 K + 8 G1 source packets');
const rootByPkt = new Map();
for (const sp of manifest.sourcePackets) {
  assert.equal(sp.readOnly, true);
  const sumsPath = path.join(sp.sourceRoot, sp.packet, 'SHA256SUMS');
  assert.equal(sha256(sumsPath), sp.sha256SumsFile, `SHA256SUMS changed for ${sp.packet}`);
  rootByPkt.set(sp.packet, sp.sourceRoot);
}

// 2. All 48 lessons verified against disk hashes
assert.equal(phrases.totalLessons, 48);
assert.equal(phrases.lessons.length, 48);
assert.equal(manifest.counts.gradeKLessons, 20);
assert.equal(manifest.counts.grade1Lessons, 28);
const seenLessons = new Set();
for (const l of phrases.lessons) {
  assert.ok(!seenLessons.has(l.lessonId), `duplicate lessonId ${l.lessonId}`);
  seenLessons.add(l.lessonId);
  const root = rootByPkt.get(l.packet);
  assert.ok(root, `unknown packet ${l.packet}`);
  const ljPath = path.join(root, l.packet, 'candidate/content/lessons', l.lessonId, 'v1/lesson.json');
  const pnPath = path.join(root, l.packet, 'candidate/content/lessons', l.lessonId, 'parent-notes.json');
  assert.equal(sha256(ljPath), l.sourceLessonSha256, `lesson.json hash mismatch: ${l.lessonId}`);
  assert.equal(sha256(pnPath), l.sourceParentNotesSha256, `parent-notes.json hash mismatch: ${l.lessonId}`);
  assert.ok(l.phraseCount + l.metaTermCount > 0, `${l.lessonId} has zero vocabulary entries`);
  if (l.phraseCount === 0) {
    assert.equal(l.lessonId, 'grade-k/spanish/m2-l02', `unexpected lesson without standalone Spanish phrase entries: ${l.lessonId}`);
  }
}

// 3. Exactly 10 NM.1.* listening lessons (5 K + 5 G1)
assert.equal(manifest.listeningLessons.length, 10);
assert.equal(manifest.listeningLessons.filter((l) => l.grade === 'K').length, 5);
assert.equal(manifest.listeningLessons.filter((l) => l.grade === '1').length, 5);
const expectedListening = new Set([
  'grade-k/spanish/m1-l03', 'grade-k/spanish/m1-l05', 'grade-k/spanish/m2-l01', 'grade-k/spanish/m3-l01', 'grade-k/spanish/m3-l02',
  'grade-1/spanish/m1-l03', 'grade-1/spanish/m1-l05', 'grade-1/spanish/m2-l01', 'grade-1/spanish/m3-l01', 'grade-1/spanish/m3-l02',
]);
const clipIds = new Set();
for (const l of manifest.listeningLessons) {
  assert.ok(expectedListening.has(l.lessonId), `unexpected listening lesson ${l.lessonId}`);
  assert.match(l.standard, /WL\.K12\.NM\.1\./);
  assert.equal(l.recorded, false);
  assert.equal(l.requiredBeforeFamilyRelease, true);
  assert.equal(l.recordingPolicy.fluentSpeakerRequired, true);
  assert.equal(l.recordingPolicy.syntheticTtsApproved, false);
  assert.equal(l.recordingPolicy.borrowedTunesPermitted, false);
  assert.equal(l.recordingPolicy.externalHostingPermitted, false);
  assert.ok(l.adultPromptMetadata.howToIntroduceVerbatim.length > 0);
  assert.ok(l.adultPromptMetadata.childDisplayRule.length > 10);
  assert.ok(l.clips.some((c) => c.promptRole === 'unseen-check-only'));
  for (const c of l.clips) {
    assert.ok(!clipIds.has(c.id), `duplicate clip id ${c.id}`);
    clipIds.add(c.id);
    assert.equal(c.recorded, false);
    assert.equal(c.file, null);
    assert.equal(c.sha256, null);
    assert.ok(c.es.trim().length > 0);
    assert.ok(c.soundGuide.trim().length > 0);
    assert.ok(['unseen-check-only', 'model', 'model-variant'].includes(c.promptRole));
  }
}
assert.equal(clipIds.size, manifest.counts.totalClips);

// 4. Phonetic cue index integrity
assert.equal(phonetic.sourceLessonCount, 48);
assert.equal(phonetic.uniqueNormalizedPhrases, phonetic.entries.length);
const seenKeys = new Set();
for (const e of phonetic.entries) {
  assert.ok(!seenKeys.has(e.normalizedKey), `duplicate key ${e.normalizedKey}`);
  seenKeys.add(e.normalizedKey);
  assert.ok(e.lessons.length >= 1);
  for (const lid of e.lessons) assert.ok(seenLessons.has(lid), `unknown lesson in phonetic index: ${lid}`);
}

// 5. No external URLs, recorded flags, or <audio> embeds anywhere in generated outputs
for (const fn of ['AUDIO_SCRIPTS_MANIFEST.json', 'PHRASE_BANKS_48_LESSONS.json', 'PHONETIC_CUE_INDEX.json', 'LISTENING_SCRIPTS_10.md', 'PHONETIC_CUE_INDEX.md']) {
  const txt = fs.readFileSync(path.join(HERE, fn), 'utf8');
  assert.ok(!/https?:\/\/|<audio\b|data:audio\//i.test(txt), `forbidden URL or audio embed in ${fn}`);
  assert.ok(!/"recorded"\s*:\s*true/.test(txt), `recorded:true found in ${fn}`);
}

console.log(JSON.stringify({
  ok: true,
  sourcePacketsVerifiedUnchanged: 13,
  lessonsVerified: 48,
  listeningLessons: 10,
  totalClips: clipIds.size,
  unseenCheckClips: manifest.counts.unseenCheckClips,
  modelClips: manifest.counts.modelClips,
  totalSpanishPhraseItems: phrases.totalSpanishPhraseItems,
  uniqueNormalizedPhoneticKeys: phonetic.uniqueNormalizedPhrases,
  guideSpellingVariantsFlagged: phonetic.guideSpellingVariantCount,
  missingSoundGuides: phonetic.missingSoundGuideCount,
  externalUrlsOrAudioEmbeds: 0,
  recordedClips: 0,
}, null, 2));
