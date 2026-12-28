#!/usr/bin/env node
// Builds docs/handoffs/ag-gk-game-map-150/GRADE_K_GAME_MAP.json (format 4, 150 K lessons).
// Read-only on ag-gk-games-batch-2/, ag-gk-game-map-130/, ag-gk-g1-spanish-scope/, and ag-gk-spanish-m1-pilot/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const BASE_MAP_PATH = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-2/GRADE_K_GAME_MAP.json');
const K_ES_SCOPE_PATH = path.join(ROOT, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/content/curriculum/grade-k/spanish-scope.json');
const K_ES_KINDS_PATH = path.join(ROOT, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/inputs/standards/grade-k/spanish-kinds.json');
const AUDIO_MANIFEST_PATH = path.join(ROOT, 'docs/handoffs/ag-gk-spanish-m1-pilot/AUDIO_MANIFEST_D14_D15.json');

const baseMap = JSON.parse(fs.readFileSync(BASE_MAP_PATH, 'utf8'));
const esScope = JSON.parse(fs.readFileSync(K_ES_SCOPE_PATH, 'utf8'));
const esKinds = JSON.parse(fs.readFileSync(K_ES_KINDS_PATH, 'utf8'));
const audioManifest = JSON.parse(fs.readFileSync(AUDIO_MANIFEST_PATH, 'utf8'));

const requiredAudio = new Set(
  audioManifest.listeningLessonsRequiringAudio
    .filter((r) => r.grade === 'k')
    .map((r) => r.lesson)
);
const recommendedAudio = new Set(
  audioManifest.speakingAndModelLessonsRecommendedAudio
    .filter((r) => r.grade === 'k')
    .map((r) => r.lesson)
);

const themeAccuracy = (themeId, version) => {
  const tf = path.join(ROOT, 'assets/themes', themeId, `v${version}`, 'theme.json');
  return JSON.parse(fs.readFileSync(tf, 'utf8')).requiresAccuracyReview === true;
};

const esLessons = [];
const spanishListeningHold = [];
const spanishAccuracyMaps = [];
const spanishRecommendedAudio = [];

for (const m of esScope.maps) {
  const needsAccuracy = themeAccuracy(m.theme.id, m.theme.version);
  if (needsAccuracy) spanishAccuracyMaps.push({ map: m.map, themeId: m.theme.id, guide: m.guide });
  for (const l of m.lessons) {
    const lessonId = `grade-k/spanish/${l.id.toLowerCase()}`;
    const kind = esKinds[`spanish/${l.code}`];
    const reqAudio = requiredAudio.has(l.id);
    const recAudio = recommendedAudio.has(l.id);
    if (reqAudio) spanishListeningHold.push(lessonId);
    if (recAudio) spanishRecommendedAudio.push(lessonId);

    const holdStatus = ['awaiting-spanish-scope-and-lesson-review', 'bundle-unassigned-keep-null'];
    if (reqAudio) holdStatus.push('d14-d15-fluent-audio-required');
    if (needsAccuracy) holdStatus.push('cultural-accuracy-review-required');
    if (kind !== 'auto') holdStatus.push(`${kind}-mission-adult-observed`);

    esLessons.push({
      lessonId,
      scopeId: l.id,
      subject: 'spanish',
      code: l.code,
      skill: l.skill,
      map: m.map,
      themeId: m.theme.id,
      guide: m.guide,
      kind,
      reviewPolicy: '4/5 (80%)',
      provisionalCatalogStyle: l.game ?? null,
      bundleId: null,
      manifestSha256: null,
      gameRequired: kind === 'auto',
      observedTaskPreserved: kind !== 'auto',
      requiresAccuracyReview: needsAccuracy,
      d14D15AudioStatus: reqAudio ? 'required-unrecorded' : recAudio ? 'recommended-unrecorded' : 'optional',
      pinEligibleAfterBundlePass: false,
      holdStatus,
      sourceStatus: 'scope-3971-drafts-complete-3984-to-3997-awaiting-chad-review',
      note: 'Staged K Spanish lesson (#3971/#3984-#3997). Keep bundleId/manifestSha256 null until scope, lessons, cultural accuracy (where flagged), D14/D15 fluent audio (listening), and game bundle pass.',
    });
  }
}

const byBundle = { ...baseMap.counts.byBundle, null: (baseMap.counts.byBundle.null ?? 0) + esLessons.length };
const bySubject = { ...baseMap.counts.bySubject, spanish: esLessons.length };
const output = {
  ...baseMap,
  format: 4,
  title: 'Grade K game map — all 150 scoped lessons (130 prior + 20 K Spanish, GK-GAME-CONTROL-V1)',
  status: 'Staged planning map (format 4). NOT an install, pin, approval, or release.',
  generated: '2026-12-27',
  supersedes: 'docs/handoffs/ag-gk-games-batch-2/GRADE_K_GAME_MAP.json (format 3, untouched) and docs/handoffs/ag-gk-game-map-130/GRADE_K_GAME_MAP.json (untouched)',
  reviewThresholdPolicy: {
    decisionRef: 'Ace #3912 Decision 2',
    kindergartenException3of4: ['math', 'science', 'computer-science'],
    default4of5: ['ela', 'social-studies', 'spanish'],
  },
  holdsSummary: {
    ...baseMap.holdsSummary,
    spanishUnpinnedPendingReview: esLessons.map((l) => l.lessonId),
    spanishD14D15FluentAudioRequired: spanishListeningHold,
    spanishD14D15RecommendedModelAudio: spanishRecommendedAudio,
    spanishCulturalAccuracyReviewMaps: spanishAccuracyMaps,
    spanishCulturalAccuracyReviewLessons: esLessons.filter((l) => l.requiresAccuracyReview).map((l) => l.lessonId),
  },
  counts: {
    totalScopedLessons: baseMap.lessons.length + esLessons.length,
    assignedCanonicalBundle: baseMap.counts.assignedCanonicalBundle,
    unassignedBundleNull: (baseMap.counts.unassignedBundleNull ?? 3) + esLessons.length,
    bySubject,
    byBundle,
    spanishByKind: esLessons.reduce((acc, l) => ({ ...acc, [l.kind]: (acc[l.kind] ?? 0) + 1 }), {}),
  },
  sources: {
    ...baseMap.sources,
    baseMap130Freeze2: {
      file: path.relative(ROOT, BASE_MAP_PATH),
      sha256: sha256File(BASE_MAP_PATH),
    },
    kSpanishScope3971: {
      file: path.relative(ROOT, K_ES_SCOPE_PATH),
      sha256: sha256File(K_ES_SCOPE_PATH),
      kindsSha256: sha256File(K_ES_KINDS_PATH),
    },
    audioManifest3984: {
      file: path.relative(ROOT, AUDIO_MANIFEST_PATH),
      sha256: sha256File(AUDIO_MANIFEST_PATH),
    },
    kSpanishLessonPackets: {
      m1Pilot: 'docs/handoffs/ag-gk-spanish-m1-pilot/ (#3984, M1-L01)',
      m1Batch1: 'docs/handoffs/ag-gk-spanish-m1-batch-1/ (#3989, M1-L02..L05)',
      m2Batch1: 'docs/handoffs/ag-gk-spanish-m2-batch-1/ (#3990, M2-L01..L05)',
      m3Batch1: 'docs/handoffs/ag-gk-spanish-m3-batch-1/ (#3994, M3-L01..L05)',
      m4Batch1: 'docs/handoffs/ag-gk-spanish-m4-batch-1/ (#3997, M4-L01..L05)',
    },
  },
  mobileRevisionNote3908: {
    folder: 'docs/handoffs/gek-k-number-mobile-h0kMeq/',
    status: 'Awaiting independent CLI [01a29202] verdict (#3910/#3913/#4006); supersedes #3848 CSS only; NOT pinned here.',
  },
  lessons: [...baseMap.lessons, ...esLessons],
};

fs.writeFileSync(path.join(HERE, 'GRADE_K_GAME_MAP.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote GRADE_K_GAME_MAP.json (format 4): ${output.lessons.length} lessons`, output.counts.bySubject, 'spanishAudioReq=', spanishListeningHold.length, 'accMaps=', spanishAccuracyMaps.map((m) => m.map));
