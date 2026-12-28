#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MAP_SRC = path.join(ROOT, 'docs/handoffs/ag-gk-game-map-130/GRADE_K_GAME_MAP.json');
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-2');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const data = JSON.parse(fs.readFileSync(MAP_SRC, 'utf8'));
const agIds = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];

data.format = 3;
data.title = 'Grade K game map — all 130 scoped lessons (Freeze 2 AG bundles, GK-GAME-CONTROL-V1)';
data.status = 'Staged planning map using Freeze 2 AG manifests (countPromptDots guard). NOT an install, pin, approval, or release.';
data.generated = '2026-12-24';
data.supersedes = 'docs/handoffs/ag-gk-game-map-130/GRADE_K_GAME_MAP.json (left untouched)';

for (const b of data.bundles) {
  if (agIds.includes(b.bundleId)) {
    const mPath = path.join(BASE, `content/games/${b.bundleId}/1/manifest.json`);
    b.status = 'staged-freeze-2-awaiting-chad-review';
    b.handoffMsg = 'ag-gk-games-batch-2 (Freeze 2 countPromptDots guard)';
    b.manifestSha256 = sha(mPath);
  }
}

data.holdsSummary.mathGardenTwoGroupDotMergeHold = [];
data.holdsSummary.mathGardenTwoGroupDotMergeResolvedInFreeze2 = ['grade-k/math/m1-l05', 'grade-k/math/m4-l06'];
data.holdsSummary.dotHelperAffectsAllThreeAgBundles = [
  'Fixed in docs/handoffs/ag-gk-games-batch-2/shared/layout.js:76-84 (countPromptDots returns 0 for multi-group, labeled, empty-group, or hollow-circle prompts)',
];

for (const l of data.lessons) {
  if (l.lessonId === 'grade-k/math/m1-l05' || l.lessonId === 'grade-k/math/m4-l06') {
    l.holdStatus = ['awaiting-bundle-pass-and-candidate-review'];
    l.pinEligibleAfterBundlePass = true;
    l.note = l.note.replace(
      /HOLD \(#3812\/#3818\): [^.]+\./,
      'FIXED IN FREEZE 2 (ag-gk-games-batch-2, #3826): shared/layout.js countPromptDots() now returns 0 for separated/labeled/empty-group/hollow-circle prompts so groups are never merged into one ten-frame. Pin-eligible once Freeze 2 passes Chad.'
    );
  }
}

data.sources.previousMap130 = { path: 'docs/handoffs/ag-gk-game-map-130/GRADE_K_GAME_MAP.json', sha256: sha(MAP_SRC) };

const outPath = path.join(BASE, 'GRADE_K_GAME_MAP.json');
fs.writeFileSync(outPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log('WROTE_FREEZE2_MAP_130', sha(outPath));
