#!/usr/bin/env node
// Builds docs/handoffs/ag-g1-game-plan/GRADE_1_GAME_MAP.json from staged G1 scope packets.
// Read-only on peer folders (clapp-g1-math-scope); all bundleId/manifestSha256 remain null
// until owner chooses the Grade 1 game policy (#3842/#3852) and Chad passes the bundles.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const SOURCES = [
  {
    subject: 'math',
    file: path.join(ROOT, 'docs/handoffs/clapp-g1-math-scope/candidate/content/curriculum/grade-1/math-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/clapp-g1-math-scope/candidate/inputs/standards/grade-1/math-kinds.json'),
    planning: null,
  },
  {
    subject: 'social-studies',
    file: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/candidate/content/curriculum/grade-1/social-studies-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/candidate/inputs/standards/grade-1/social-studies-kinds.json'),
    planning: path.join(ROOT, 'docs/handoffs/ag-g1-social-studies-scope/SS_GAME_PLANNING.json'),
  },
  {
    subject: 'ela',
    file: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/candidate/content/curriculum/grade-1/ela-scope.json'),
    kinds: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/candidate/inputs/standards/grade-1/ela-kinds.json'),
    planning: path.join(ROOT, 'docs/handoffs/ag-g1-ela-scope/ELA_GAME_PLANNING.json'),
  },
];

// Grade 1 Math lessons that work with numbers > 20 (cannot use 0-20 tap tiles without choose-one or 0-120 keypad)
const MATH_OVER_20 = new Set([
  'MA.1.NSO.1.1',
  'MA.1.NSO.1.2',
  'MA.1.NSO.1.3',
  'MA.1.NSO.1.4',
  'MA.1.NSO.2.3',
  'MA.1.NSO.2.4',
  'MA.1.NSO.2.5',
  'MA.1.M.2.3',
]);
const MATH_HANDS_ON_NOTE = new Set([
  'MA.1.NSO.1.3',
  'MA.1.M.1.1',
  'MA.1.M.1.2',
  'MA.1.GR.1.2',
  'MA.1.DP.1.1',
]);

// Recommended candidate mapping IF owner selects Option C (Hybrid: k-* calm reuse + targeted g1 keypad)
const PROPOSED_K_REUSE = [
  'k-garden-seed-counter',
  'k-story-train-station',
  'k-skyline-star-sorter',
  'k-train-car-builder',
  'k-reef-treasure-dive',
  'k-rocket-star-hop',
];

const lessons = [];
const sourceDigests = {};
const bySubject = {};
let idx = 0;

for (const s of SOURCES) {
  const scope = JSON.parse(fs.readFileSync(s.file, 'utf8'));
  const kinds = JSON.parse(fs.readFileSync(s.kinds, 'utf8'));
  const planById = new Map();
  if (s.planning && fs.existsSync(s.planning)) {
    const plan = JSON.parse(fs.readFileSync(s.planning, 'utf8'));
    for (const row of plan.lessons) planById.set(row.lessonId, row);
  }
  sourceDigests[s.subject] = {
    scopeFile: path.relative(ROOT, s.file),
    scopeSha256: sha256File(s.file),
    kindsSha256: sha256File(s.kinds),
  };
  let count = 0;
  for (const m of scope.maps) {
    for (const l of m.lessons) {
      const key = `${s.subject}/${l.code}`;
      const planRow = planById.get(l.id);
      const flags = [...(planRow?.flags ?? [])];
      if (s.subject === 'math') {
        if (MATH_OVER_20.has(l.code) && !(l.code === 'MA.1.M.2.3' && l.part?.n === 1)) {
          flags.push('needs-0-to-120-entry-or-choose-one');
        }
        if (MATH_HANDS_ON_NOTE.has(l.code)) flags.push('worksheet-hands-on-companion');
        if (l.code === 'MA.1.NSO.2.1' || l.code === 'MA.1.NSO.2.2') {
          flags.push('no-countdown-timer-in-calm-mode');
        }
        if (l.code === 'MA.1.FR.1.1') flags.push('needs-fraction-visual-check');
        if (l.code === 'MA.1.M.2.1') flags.push('needs-clock-visual-check');
      }
      const oralHold = flags.includes('oral-only-hidden-text-hold');
      const suggestedBundleOptionC = oralHold
        ? null
        : flags.includes('needs-0-to-120-entry-or-choose-one')
          ? 'g1-keypad-120-calm (proposed new)'
          : m.map <= 2
            ? PROPOSED_K_REUSE[idx % PROPOSED_K_REUSE.length]
            : 'g2-gentle-l5 (per #3856 Hybrid relay; audit calm/readability first)';
      idx += 1;
      count += 1;
      lessons.push({
        lessonKey: `grade-1/${s.subject}/${l.id.toLowerCase()}`,
        subject: s.subject,
        map: m.map,
        themeId: m.theme.id,
        guide: m.guide,
        lessonId: l.id,
        code: l.code,
        skill: l.skill,
        part: l.part ?? null,
        kind: kinds[key],
        provisionalCatalogStyle: l.game ?? null,
        bundleId: null,
        manifestSha256: null,
        optionCSuggestedBundle: suggestedBundleOptionC,
        flags,
        pinEligibleNow: false,
        pinBlocker: oralHold
          ? 'oral-only-hidden-text-hold'
          : 'awaiting-owner-g1-game-policy-and-bundle-pass',
      });
    }
  }
  bySubject[s.subject] = count;
}

const g1Worlds = [...new Set(lessons.map((l) => `${l.themeId}:${l.guide}`))].sort();
const needs120 = lessons.filter((l) => l.flags.includes('needs-0-to-120-entry-or-choose-one')).map((l) => l.lessonKey);
const oralHolds = lessons.filter((l) => l.flags.includes('oral-only-hidden-text-hold')).map((l) => l.lessonKey);
const privacyFlags = lessons.filter((l) => l.flags.some((f) => f.startsWith('privacy-'))).map((l) => l.lessonKey);

const output = {
  schema: 1,
  grade: 1,
  status: 'PROVISIONAL PLANNING ONLY — zero pins, zero installs; reflects #3856 Hybrid relay (Maps 1-2 k-*, Maps 3-4 gentle G2 L5), Codex #3875 number-entry audit (typed 21-120 works in AG Freeze 2; .tile-grid overflow caught + tiles.css), and staged #3908 mobile revision awaiting Chad',
  sources: sourceDigests,
  unscopedPendingPeers: {
    science: 'with @claude (#3843, docs/handoffs/claude-g1-science-scope/)',
    'computer-science': 'with @claude (#3843, after G1 Science)',
  },
  counts: {
    scopedSoFar: lessons.length,
    bySubject,
    needs0to120OrChooseOne: needs120.length,
    oralOnlyHiddenTextHolds: oralHolds.length,
    privacyFlags: privacyFlags.length,
  },
  worldsUsedSoFar: g1Worlds,
  optionSummary: {
    optionA: 'Reuse 6 Kindergarten k-* calm bundles (fastest once Chad passes; all 6 support 120 via choose-one, and AG Freeze 2 bundles also accept typed 21-120 in Chrome, while numbered tap tiles stop at 20 across all 6 — see numberEntryAudit3875).',
    optionB: 'Pin Grade 2 L5 arcade bundles already in content/games/ (26 styles, rich variety, but Grade 2 motor/reading load needs separate Grade 1 calm-mode & readability audit).',
    optionCRecommended: 'Hybrid: reuse Chad-passed k-* calm bundles (or staged #3908 mobile revision once passed) with choose-one for widest compatibility across all 6 bundles and 0-20 tiles where appropriate (Math M2 #3899 fits 0-20); restrict typed 21-120 to AG bundles pending real-device keyboard checks, or add 1 calm g1-keypad-120-calm bundle for tap-only 21-120 entry; optionally audit/port gentle G2 L5 games for Maps 3-4.',
  },
  numberEntryAudit3875: {
    report: 'docs/audits/codex-01a2aa52-g1-number-entry/REPORT.md',
    sha256Sums: '73fce7ea7286725e0c1be7e0771bd0539bc52a5d6f7e24025aa79f3e9239e4a8',
    tilesAllStopAt: 20,
    agFreeze2Typed21to120VerifiedInChrome: ['21', '99', '100', '119', '120'],
    agFreeze2OfflineShapeRange: '21..120 (all integers)',
    codexFreeze1HasTextField: false,
    allSixSupport120ViaChooseOne: true,
    agTileGridOverflowPx: {
      at320px: { gridOverflow: 176, panelHorizontalScroll: 162 },
      at390px: { gridOverflow: 106, panelHorizontalScroll: 92 },
    },
    tilesCssTrialOverflowPx: { at320px: 0, at390px: 0, minTargetPx: 48 },
    mathMap1ScoredOver20: {
      sourceBatch: 'clapp-g1-math-m1-batch-1 (#3859)',
      totalDistinctItems: 162,
      numericAnswers: 108,
      exceeding20: 81,
      perLessonExceeding20: [23, 9, 16, 10, 6, 17],
      note: 'Protected scored check items; write separate practice banks outside check pools.',
    },
    packagedFollowUp3908: {
      folder: 'docs/handoffs/gek-k-number-mobile-h0kMeq/',
      status: 'Awaiting independent review by @chad (supersedes #3898; preserves AG Freeze 2 non-CSS files; zero pins/installs)',
      gameCssSha256: '77783571972d49bfe5bf54ba2f849aad41c1fc34e958e4913a505b28bdc552b7',
      sha256Sums: '036b853331f5932ecb59c2f01d7f469642d3f0ed48944de00d12e497d5cd2323',
      bundleSha256Sums: 'cfe634057a2f89f6b20045980a76ed4823533338c5c2282d8b30947c6cfe9ed6',
      manifests: {
        'k-garden-seed-counter': '0ea01d1257397e2b5e7a86a3787e8a4f719deac507a7dcf89e36a849eaa89050',
        'k-story-train-station': '8452e8c813083e75d0a071ac73847db3272b296db8feb430bed5362091cd7f57',
        'k-skyline-star-sorter': '27af207532b450137ff7811491bf1699d5ce376cf86302871cb8908d68394b77',
      },
      chromeSummary: '240/240 number cases, 4380 tile checks, min target 54px, zero horizontal overflow across 20 viewport sizes, 756/756 choice regressions matched #3898; physical devices & on-screen keyboards remain untested.',
    },
    mathMap2Note3899: {
      sourceBatch: 'clapp-g1-math-m2-batch-1 (#3899)',
      reviewThreshold: '4/5 (80%)',
      practiceFits0to20Tiles: true,
      themePinNote: 'Uses superheroes@v2 (scope v1; Clapp aligning in scope freeze 2).',
    },
  },
  holdSummary: {
    needs0to120OrChooseOne: needs120,
    oralOnlyHiddenTextHolds: oralHolds,
    privacyFlags,
  },
  lessons,
};

fs.writeFileSync(path.join(HERE, 'GRADE_1_GAME_MAP.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote GRADE_1_GAME_MAP.json: ${lessons.length} lessons`, bySubject, 'needs120=', needs120.length, 'oral=', oralHolds.length, 'privacy=', privacyFlags.length);
