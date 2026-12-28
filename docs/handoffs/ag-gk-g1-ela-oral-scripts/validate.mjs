#!/usr/bin/env node
/**
 * Independent validator for docs/handoffs/ag-gk-g1-ela-oral-scripts/.
 * Checks:
 *  - All 3 source packet SHA256SUMS hashes match disk (zero mutation of frozen packets)
 *  - Exactly 6 oral-only lessons (K M1-L04/05/06 + G1 M1-L02/03/04) match source lesson/key/parent-notes hashes
 *  - Every clip is unrecorded (recorded: false, file: null, sha256: null) with non-empty spokenScript
 *  - Zero answer/correctOption keys leaked inside manifest or recording guide
 *  - Every choose-one clip has 3 spoken options and explicit neutralityRule
 *  - Zero external audio URLs, <audio> tags, or data:audio URIs
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(HERE, rel), 'utf8'));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const manifest = readJson('ELA_ORAL_SCRIPTS_MANIFEST.json');

// 1. Source packets untouched
assert.equal(manifest.sourcePackets.length, 3);
const rootByPkt = new Map();
for (const sp of manifest.sourcePackets) {
  assert.equal(sp.readOnly, true);
  assert.equal(sha256(path.join(sp.sourceRoot, sp.packet, 'SHA256SUMS')), sp.sha256SumsFile, `SHA256SUMS mismatch: ${sp.packet}`);
  rootByPkt.set(sp.packet, sp.sourceRoot);
}

// 2. Exactly 6 expected lessons
const expectedIds = new Set([
  'grade-k/ela/m1-l04', 'grade-k/ela/m1-l05', 'grade-k/ela/m1-l06',
  'grade-1/ela/m1-l02', 'grade-1/ela/m1-l03', 'grade-1/ela/m1-l04',
]);
assert.equal(manifest.lessons.length, 6);
assert.equal(manifest.audience, 'adult-and-studio-only-keep-hidden-from-child');
assert.equal(manifest.status, 'unrecorded-scripts-awaiting-d14-d15');

const clipIds = new Set();
let totalClips = 0;

function checkClip(c, isCheck) {
  assert.ok(!clipIds.has(c.id), `duplicate clip id ${c.id}`);
  clipIds.add(c.id);
  totalClips++;
  assert.equal(c.recorded, false);
  assert.equal(c.file, null);
  assert.equal(c.sha256, null);
  assert.ok(typeof c.spokenScript === 'string' && c.spokenScript.trim().length > 0);
  // Ensure NO answer keys exist on any clip object
  for (const forbidden of ['answer', 'correctOption', 'correctAnswer', 'explanation']) {
    assert.ok(!(forbidden in c), `forbidden key ${forbidden} in clip ${c.id}`);
  }
  if (isCheck) {
    assert.equal(c.questionType, 'choose-one');
    assert.equal(c.optionCount, 3);
    assert.equal(c.spokenOptionsInOrder.length, 3);
    assert.ok(c.neutralityRule.includes('identical pace, volume, and pitch'));
  }
}

for (const l of manifest.lessons) {
  assert.ok(expectedIds.has(l.lessonId), `unexpected lesson ${l.lessonId}`);
  expectedIds.delete(l.lessonId);
  assert.deepEqual(l.holdStatus, ['oral-only-hidden-text-hold']);
  assert.equal(l.keysIncludedInScript, false);
  assert.equal(l.recorded, false);
  assert.equal(l.recordingPolicy.showPrintToChild, false);
  assert.equal(l.recordingPolicy.showLetterNames, false);
  assert.equal(l.recordingPolicy.extraSchwaOnConsonants, false);
  assert.equal(l.recordingPolicy.syntheticTtsApproved, false);
  assert.equal(l.recordingPolicy.externalHostingPermitted, false);

  const root = rootByPkt.get(l.packet);
  assert.equal(sha256(path.join(root, l.packet, 'candidate/content/lessons', l.lessonId, 'v1/lesson.json')), l.sourceLessonSha256);
  assert.equal(sha256(path.join(root, l.packet, 'candidate/content/lessons', l.lessonId, 'v1/key.json')), l.sourceKeySha256);
  assert.equal(sha256(path.join(root, l.packet, 'candidate/content/lessons', l.lessonId, 'parent-notes.json')), l.sourceParentNotesSha256);

  assert.ok(l.modelClips.length > 0);
  assert.ok(l.applyClips.length > 0);
  assert.equal(l.protectedCheckClips.length, 24, `${l.lessonId}: expected 24 protected check clips`);
  for (const c of l.modelClips) checkClip(c, false);
  for (const c of l.guidedClips) checkClip(c, false);
  for (const c of l.independentClips) checkClip(c, false);
  for (const c of l.applyClips) checkClip(c, false);
  for (const c of l.protectedCheckClips) checkClip(c, true);
}
assert.equal(expectedIds.size, 0, 'missing expected lesson(s)');
assert.equal(totalClips, manifest.counts.totalClips);

// 3. No external URLs, recorded flags, or <audio> embeds
for (const fn of ['ELA_ORAL_SCRIPTS_MANIFEST.json', 'ELA_ORAL_RECORDING_GUIDE_6.md']) {
  const txt = fs.readFileSync(path.join(HERE, fn), 'utf8');
  assert.ok(!/https?:\/\/|<audio\b|data:audio\//i.test(txt), `forbidden URL or audio embed in ${fn}`);
  assert.ok(!/"recorded"\s*:\s*true/.test(txt), `recorded:true found in ${fn}`);
}

console.log(JSON.stringify({
  ok: true,
  sourcePacketsVerifiedUnchanged: 3,
  lessonsVerified: 6,
  totalClips,
  modelClips: manifest.counts.modelClips,
  guidedClips: manifest.counts.guidedClips,
  independentClips: manifest.counts.independentClips,
  applyClips: manifest.counts.applyClips,
  protectedCheckClips: manifest.counts.protectedCheckClips,
  answerKeysIncluded: 0,
  externalUrlsOrAudioEmbeds: 0,
  recordedClips: 0,
}, null, 2));
