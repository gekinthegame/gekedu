#!/usr/bin/env node
// Builds docs/handoffs/ag-g1-game-plan-freeze-2/GRADE_1_GAME_MAP.json (148 scoped G1 lessons + Science placeholder).
// Read-only on peer and prior frozen folders; all lesson bundleId/manifestSha256 remain null until Chad PASS & pin auth.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const ORCH = path.join(process.env.HOME, '.local/share/concierge/gekeducation-orchestrator');
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const KEYPAD_MANIFEST_PATH = path.join(ROOT, 'docs/handoffs/ag-g1-keypad-120-calm/content/games/g1-keypad-120-calm/1/manifest.json');
const AUDIO_MANIFEST_PATH = path.join(ROOT, 'docs/handoffs/ag-gk-spanish-m1-pilot/AUDIO_MANIFEST_D14_D15.json');
const audioManifest = JSON.parse(fs.readFileSync(AUDIO_MANIFEST_PATH, 'utf8'));
const g1RequiredAudio = new Set(audioManifest.listeningLessonsRequiringAudio.filter((r) => r.grade === '1').map((r) => r.lesson));
const g1RecommendedAudio = new Set(audioManifest.speakingAndModelLessonsRecommendedAudio.filter((r) => r.grade === '1').map((r) => r.lesson));

const THEME_GUIDE_FALLBACK = {
  'robots-and-inventors': 'Beeper',
  'animals': 'Pip',
  'detectives': 'Nora',
  'space-adventures': 'Cosmo',
  'dinosaurs': 'Trixie',
  'western-cowboys': 'Sunny',
  'monsters': 'Bramble',
  'superheroes': 'Nova',
  'ocean-explorers': 'Marina',
  'medieval-times': 'Rowan',
  'culture-mexico': 'Mateo',
  'culture-spain': 'Lucia',
  'culture-peru': 'Camila',
};

const SOURCES = [
  {
    subject: 'math',
    file: path.join(ROOT, 'docs/handoffs/clapp-g1-math-scope-freeze-2/candidate/content/curriculum/grade-1/math-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/clapp-g1-math-scope-freeze-2/candidate/inputs/standards/grade-1/math-kinds.json'),
    planning: null,
    statusRef: 'scope-freeze-2-#3922; 22/28 passed first pass #3980, 6 M4 returns with Clapp',
  },
  {
    subject: 'social-studies',
    file: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/candidate/content/curriculum/grade-1/social-studies-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/candidate/inputs/standards/grade-1/social-studies-kinds.json'),
    planning: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/SS_GAME_PLANNING.json'),
    statusRef: 'scope-#3861; 31/31 drafted (#3871-#3924, #3936 M4 F2)',
  },
  {
    subject: 'ela',
    file: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/candidate/content/curriculum/grade-1/ela-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/candidate/inputs/standards/grade-1/ela-kinds.json'),
    planning: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/ELA_GAME_PLANNING.json'),
    statusRef: 'scope-#3865; 33/33 drafted (#3886-#3985)',
  },
  {
    subject: 'computer-science',
    file: path.join(ORCH, 'docs/handoffs/chatgpt-g1-cs-scope/candidate/content/curriculum/grade-1/computer-science-scope.json'),
    kinds: path.join(ORCH, 'docs/handoffs/chatgpt-g1-cs-scope/candidate/inputs/standards/grade-1/computer-science-kinds.json'),
    planning: null,
    statusRef: 'scope-passed-#3946; drafts staged (#3942-#3985)',
  },
  {
    subject: 'spanish',
    file: path.join(ROOT, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/content/curriculum/grade-1/spanish-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/inputs/standards/grade-1/spanish-kinds.json'),
    planning: null,
    statusRef: 'scope-#3971; 28/28 drafted (#3991-#4002)',
  },
];

const MATH_OVER_20 = new Set([
  'MA.1.NSO.1.1', 'MA.1.NSO.1.2', 'MA.1.NSO.1.3', 'MA.1.NSO.1.4',
  'MA.1.NSO.2.3', 'MA.1.NSO.2.4', 'MA.1.NSO.2.5', 'MA.1.M.2.3',
]);
const MATH_HANDS_ON = new Set(['MA.1.NSO.1.3', 'MA.1.M.1.1', 'MA.1.M.1.2', 'MA.1.GR.1.2', 'MA.1.DP.1.1']);
const K_CALM = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter', 'k-train-car-builder', 'k-reef-treasure-dive', 'k-rocket-star-hop'];

const themeAccuracy = (themeId, version) => {
  const tf = path.join(ROOT, 'assets/themes', themeId, `v${version}`, 'theme.json');
  return JSON.parse(fs.readFileSync(tf, 'utf8')).requiresAccuracyReview === true;
};

const lessons = [];
const sources = {
  g1KeypadBundle: {
    bundleId: 'g1-keypad-120-calm',
    version: 1,
    path: 'docs/handoffs/ag-g1-keypad-120-calm/content/games/g1-keypad-120-calm/1/manifest.json',
    manifestSha256: sha256File(KEYPAD_MANIFEST_PATH),
    status: 'staged-awaiting-chad-review (pinned only after Chad PASS)',
  },
  audioManifest3984: {
    file: path.relative(ROOT, AUDIO_MANIFEST_PATH),
    sha256: sha256File(AUDIO_MANIFEST_PATH),
  },
};
const bySubject = {};
let idx = 0;

for (const s of SOURCES) {
  const scope = JSON.parse(fs.readFileSync(s.file, 'utf8'));
  const kinds = JSON.parse(fs.readFileSync(s.kinds, 'utf8'));
  const planById = new Map();
  if (s.planning && fs.existsSync(s.planning)) {
    const plan = JSON.parse(fs.readFileSync(s.planning, 'utf8'));
    for (const row of plan.lessons) planById.set(row.scopeId ?? row.lessonId, row);
  }
  sources[s.subject] = {
    scopeFile: s.file.startsWith(ROOT) ? path.relative(ROOT, s.file) : s.file.replace(process.env.HOME, '~'),
    scopeSha256: sha256File(s.file),
    kindsSha256: sha256File(s.kinds),
    statusRef: s.statusRef,
  };
  let count = 0;
  for (const m of scope.maps) {
    const guide = typeof m.guide === 'string' ? m.guide : (THEME_GUIDE_FALLBACK[m.theme.id] ?? m.theme.id);
    const needsAcc = themeAccuracy(m.theme.id, m.theme.version);
    for (const l of m.lessons) {
      const key = `${s.subject}/${l.code}`;
      const planRow = planById.get(l.id);
      const flags = [...(planRow?.flags ?? [])];
      if (s.subject === 'math') {
        if (MATH_OVER_20.has(l.code) && !(l.code === 'MA.1.M.2.3' && l.part?.n === 1)) flags.push('needs-0-to-120-entry-or-choose-one');
        if (MATH_HANDS_ON.has(l.code)) flags.push('worksheet-hands-on-companion');
        if (l.code === 'MA.1.NSO.2.1' || l.code === 'MA.1.NSO.2.2') flags.push('no-countdown-timer-in-calm-mode');
        if (l.code === 'MA.1.FR.1.1') flags.push('needs-fraction-visual-check');
        if (l.code === 'MA.1.M.2.1') flags.push('needs-clock-visual-check');
      }
      if (s.subject === 'computer-science') {
        if (l.observe) flags.push('adult-observed-task');
        if (kinds[key] !== 'auto') flags.push(`${kinds[key]}-mission-no-unsupervised-device`);
        flags.push('offline-paper-first-adult-permission');
      }
      if (s.subject === 'spanish') {
        if (g1RequiredAudio.has(l.id)) flags.push('d14-d15-fluent-audio-required');
        else if (g1RecommendedAudio.has(l.id)) flags.push('d14-d15-recommended-model-audio');
        if (needsAcc) flags.push('cultural-accuracy-review-required');
      }
      if (s.subject === 'social-studies') {
        if (l.id === 'M2-L04' || l.id === 'M3-L03') flags.push('privacy-offline-caregiver-boundary');
        if (l.id === 'M2-L07') flags.push('verify-current-fl-governor-at-publish');
        if (l.id === 'M4-L08') flags.push('pledge-recognition-discussion-only-no-recitation');
      }
      const oralHold = flags.includes('oral-only-hidden-text-hold');
      const suggestedTrack = oralHold
        ? null
        : flags.includes('needs-0-to-120-entry-or-choose-one')
          ? 'g1-keypad-120-calm (plus choose-one compatibility on all 6 k-* per #3912)'
          : m.map <= 2
            ? K_CALM[idx % K_CALM.length]
            : 'g2-gentle-l5 (audit calm/readability first per #3856 Hybrid relay)';
      idx += 1;
      count += 1;
      lessons.push({
        lessonKey: `grade-1/${s.subject}/${l.id.toLowerCase()}`,
        subject: s.subject,
        map: m.map,
        themeId: m.theme.id,
        themeVersion: m.theme.version,
        guide,
        lessonId: l.id,
        code: l.code,
        skill: l.skill,
        part: l.part ?? null,
        kind: kinds[key],
        reviewPolicy: '4/5 (80%)',
        provisionalCatalogStyle: l.game ?? null,
        bundleId: null,
        manifestSha256: null,
        hybridSuggestedTarget: suggestedTrack,
        requiresAccuracyReview: needsAcc,
        flags,
        pinEligibleNow: false,
        pinBlocker: oralHold ? 'oral-only-hidden-text-hold' : 'awaiting-bundle-pass-and-pin-authorization',
      });
    }
  }
  bySubject[s.subject] = count;
}

const g1Worlds = [...new Set(lessons.map((l) => `${l.themeId}@v${l.themeVersion}:${l.guide}`))].sort();
const needs120 = lessons.filter((l) => l.flags.includes('needs-0-to-120-entry-or-choose-one')).map((l) => l.lessonKey);
const oralHolds = lessons.filter((l) => l.flags.includes('oral-only-hidden-text-hold')).map((l) => l.lessonKey);
const spanishAudio = lessons.filter((l) => l.flags.includes('d14-d15-fluent-audio-required')).map((l) => l.lessonKey);
const culturalAcc = lessons.filter((l) => l.requiresAccuracyReview).map((l) => l.lessonKey);

const output = {
  schema: 2,
  grade: 1,
  status: 'Staged planning map (Freeze 2). Zero pins, zero installs. All bundleId/manifestSha256 stay null until Chad PASS and pin authorization.',
  generated: '2026-12-27',
  supersedes: 'docs/handoffs/ag-g1-game-plan/GRADE_1_GAME_MAP.json (left untouched)',
  reviewThresholdPolicy: '4/5 (80%) mandatory for all Grade 1 subjects (Ace #3912 Decision 2).',
  pendingSubjectPlaceholders: [
    {
      subject: 'science',
      status: 'pending-clapp-scope-freeze-1',
      owner: 'clapp (Scope F1 + Maps 1-2), chatgpt (Maps 3-4 once scope freezes)',
      course: 'Florida Science Grade 1 (#5020020)',
      note: 'Append once clapp-g1-science-scope/ lands. Keep game: null.',
    },
  ],
  counts: {
    scopedLessons: lessons.length,
    bySubject,
    needs0to120OrChooseOne: needs120.length,
    oralOnlyHiddenTextHolds: oralHolds.length,
    spanishD14D15AudioRequired: spanishAudio.length,
    culturalAccuracyReviewLessons: culturalAcc.length,
    byKind: lessons.reduce((acc, l) => ({ ...acc, [l.kind]: (acc[l.kind] ?? 0) + 1 }), {}),
  },
  worldsUsed: g1Worlds,
  dualTrackMathInput3912: {
    trackA: 'Keep 3-choice choose-one compatibility across all 6 k-* bundles in G1 21-120 private-practice/ banks.',
    trackB: 'g1-keypad-120-calm v1 (docs/handoffs/ag-g1-keypad-120-calm/, 0-120 digit keypad, zero timers, #3908 mobile CSS baseline, Freeze 2 countPromptDots guard).',
  },
  sources,
  holdSummary: {
    needs0to120OrChooseOne: needs120,
    oralOnlyHiddenTextHolds: oralHolds,
    spanishD14D15AudioRequired: spanishAudio,
    culturalAccuracyReviewLessons: culturalAcc,
  },
  lessons,
};

fs.writeFileSync(path.join(HERE, 'GRADE_1_GAME_MAP.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote GRADE_1_GAME_MAP.json (Freeze 2): ${lessons.length} lessons`, bySubject, 'needs120=', needs120.length, 'oral=', oralHolds.length, 'esAudio=', spanishAudio.length, 'acc=', culturalAcc.length);
