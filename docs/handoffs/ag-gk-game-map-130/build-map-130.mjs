#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const ORCH = path.join(os.homedir(), '.local/share/concierge/gekeducation-orchestrator');
const FROZEN_BATCH = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-1');
const OUT = path.join(ROOT, 'docs/handoffs/ag-gk-game-map-130');

const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const agIds = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];
const codexIds = ['k-train-car-builder', 'k-reef-treasure-dive', 'k-rocket-star-hop'];
const allIds = [...agIds, ...codexIds];

// Preserve exact #3793 frozen map assignments for Math (25), Science (19), ELA (32)
const prevMapPath = path.join(FROZEN_BATCH, 'GRADE_K_GAME_MAP.json');
const prevMap = JSON.parse(fs.readFileSync(prevMapPath, 'utf8'));

const mathScopePath = path.join(ROOT, 'docs/handoffs/claude-gk-math-scope-freeze-2/candidate/content/curriculum/grade-k/math-scope.json');
const sciScopePath = path.join(ROOT, 'docs/handoffs/claude-gk-science-scope/candidate/content/curriculum/grade-k/science-scope.json');
const ssScopePath = path.join(ORCH, 'docs/handoffs/chatgpt-gk-ss-scope/candidate/content/curriculum/grade-k/social-studies-scope.json');
const ssIndexPath = path.join(ORCH, 'docs/handoffs/chatgpt-gk-ss-materials-3783/INDEX.md');
const csScopePath = path.join(ROOT, 'docs/handoffs/claude-gk-cs-scope-freeze-2/candidate/content/curriculum/grade-k/computer-science-scope.json');
const audit3789Path = path.join(ORCH, 'docs/handoffs/chatgpt-gk-pin-audit-3789/HANDOFF.md');
const auditMsPath = path.join(ORCH, 'docs/handoffs/chatgpt-gk-pin-audit-math-science/HANDOFF.md');

const ssScope = JSON.parse(fs.readFileSync(ssScopePath, 'utf8'));
const csScope = JSON.parse(fs.readFileSync(csScopePath, 'utf8'));
const ssIndexText = fs.readFileSync(ssIndexPath, 'utf8');

// Parse exact SS folder SHA-256 prefixes from chatgpt-gk-ss-materials-3783/INDEX.md
const ssIndexInfo = new Map();
for (const line of ssIndexText.split('\n')) {
  const m = line.match(/^\|\s*(M\d-L\d{2})\s*\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|\s*\[(#\d+)\][^|]*\|\s*(#\d+)\s*\|\s*([0-9a-f]{16})\s*\|$/);
  if (m) {
    ssIndexInfo.set(m[1], {
      title: m[2],
      studentPath: m[3],
      packetMsg: m[4],
      chadPassMsg: m[5],
      folderSha256Prefix16: m[6],
    });
  }
}
if (ssIndexInfo.size !== 30) {
  throw new Error(`Expected 30 SS index rows in INDEX.md, found ${ssIndexInfo.size}`);
}

const bundles = [
  ...agIds.map((id) => {
    const mPath = path.join(FROZEN_BATCH, `content/games/${id}/1/manifest.json`);
    const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
    return {
      bundleId: id,
      title: m.title,
      owner: 'ag',
      status: 'staged-freeze-1-awaiting-chad-review',
      handoffMsg: '#3793',
      itemTypes: m.itemTypes,
      manifestSha256: sha(mPath),
    };
  }),
  ...codexIds.map((id) => ({
    bundleId: id,
    owner: 'codex',
    status: 'browser-passed-awaiting-codex-handoff-and-chad-review',
    note: 'Chrome 39/39 passed (#3814); handoff packaging requested (#3817). Keep manifestSha256 null until Chad PASS (#3811).',
    itemTypes: ['choose-one', 'number-entry'],
    manifestSha256: null,
  })),
];

const K2_V1_LESSONS = new Set(['M2-L04', 'M3-L01', 'M3-L03', 'M3-L04', 'M3-L05']);
const MATH_REPEAT_NOTES = {
  'M1-L01': 'Practice-only internal repeat noted (#3812): k-tut can recur as bonus k-x2.',
  'M1-L02': 'Practice-only internal repeat noted (#3812): k-tut can recur as bonus k-x1.',
  'M2-L02': 'Practice-only internal repeat noted (#3812/#3818): jumps-2 asks k-b4 then repeats same tens task as k-boss-4 with reordered labels.',
};
const ELA_PRIVATE_CUE_LESSONS = new Set(['M2-L01', 'M2-L02', 'M2-L03', 'M2-L04', 'M3-L06', 'M3-L07', 'M3-L08']);
const ELA_ORAL_HOLD = new Set(['M1-L04', 'M1-L05', 'M1-L06']);
const ELA_RECALL_HIDDEN = new Set(['M3-L06', 'M3-L07', 'M3-L08']);
const ELA_DRAW_TASKS = new Set(['M2-L05', 'M3-L03']);

const lessons = [];

// 1. Existing 76 rows (Math 25, Science 19, ELA 32) preserving exact #3793 bundleId assignments
for (const row of prevMap.lessons) {
  const isMath = row.lessonId.startsWith('grade-k/math/');
  const isSci = row.lessonId.startsWith('grade-k/science/');
  const isEla = row.lessonId.startsWith('grade-k/ela/');
  const notes = ['GK-GAME-CONTROL-V1 automated-movement bundle (#3722 canonical slugs). Pin manifestSha256 only after Chad PASS.'];
  const holds = [];
  let pinEligible = true;

  if (isMath) {
    if (row.scopeId === 'M1-L05' || row.scopeId === 'M4-L06') {
      holds.push('garden-seed-counter-two-group-dot-merge-hold');
      pinEligible = false;
      const countNote = row.scopeId === 'M1-L05'
        ? '13 pond comparison prompts (incl. empty group)'
        : '17 category prompts';
      notes.push(`HOLD (#3812/#3818): shared/layout.js:76-78 countPromptDots() merges all ● globally into one ten-frame count in scene.js:93-97 (${countNote}). Do not pin until two-group/labeled-group display is separated or suppressed.`);
    }
    if (MATH_REPEAT_NOTES[row.scopeId]) notes.push(MATH_REPEAT_NOTES[row.scopeId]);
    if (K2_V1_LESSONS.has(row.scopeId)) {
      holds.push('k2-v1-phone-number-line-open');
      notes.push('Keep K2-V1 phone number-line scroll/end verification open (#3607/#3644/#3645/#3812).');
    }
    if (row.scopeId === 'M4-L06') {
      notes.push('Curriculum prerequisite note (#3812): references deferred geometry standard M2-L05.');
    }
  } else if (isSci) {
    if (row.scopeId === 'M1-L04') {
      holds.push('with-clapp-not-in-passed-18');
      pinEligible = false;
      notes.push('Content stays with @clapp (#3818); outside passed 18-lesson Science audit.');
    } else {
      holds.push('missing-separate-practice-bank');
      pinEligible = false;
      notes.push('No separate 12-item game practice bank in reviewed packet (#3812); assigned to @chatgpt in #3818 (Batch 1 Maps 1-2, Batch 2 Maps 3-4).');
    }
  } else if (isEla) {
    if (ELA_ORAL_HOLD.has(row.scopeId)) {
      holds.push('oral-only-hidden-text-hold');
      pinEligible = false;
      notes.push('ORAL-ONLY HOLD (#3572/#3723/#3797/#3811): Keep unpinned from text-display game mode until speech-only/hidden-text delivery (no spelling leakage in prompts, choices, hints, aria, retries, feedback, reveal, or resume) is independently verified.');
    }
    if (ELA_PRIVATE_CUE_LESSONS.has(row.scopeId)) {
      notes.push('Preserve private cue route by cue number after shuffle; never send adult script to game (#3797).' + (ELA_RECALL_HIDDEN.has(row.scopeId) ? ' Keep recall passages hidden.' : ' Keep choices visible for independent reading.'));
    }
    if (row.scopeId === 'M1-L03') notes.push('Retain visible letter forms (#3797).');
    if (ELA_DRAW_TASKS.has(row.scopeId)) notes.push('Retain separate drawing task outside game scoring (#3797).');
    if (row.scopeId === 'M3-L04') notes.push('Protected checks have 4 choices; practice has 3 choices (#3797).');
  }

  lessons.push({
    lessonId: row.lessonId,
    scopeId: row.scopeId,
    subject: isMath ? 'math' : isSci ? 'science' : 'ela',
    map: row.map,
    bundleId: row.bundleId,
    gameRequired: true,
    pinEligibleAfterBundlePass: pinEligible,
    holdStatus: holds.length ? holds : ['awaiting-bundle-pass-and-candidate-review'],
    sourceStatus: isSci && row.scopeId === 'M1-L04' ? 'in-progress-clapp' : 'content-passed-author-packet',
    note: notes.join(' '),
  });
}

// 2. Add 30 passed K Social Studies lessons (aligned 1:1 with chatgpt-gk-pin-audit-3789 table order!)
let ssIdx = 0;
for (const map of ssScope.maps) {
  for (const l of map.lessons) {
    const scopeId = l.id;
    const idxRow = ssIndexInfo.get(scopeId);
    if (!idxRow) throw new Error(`Missing SS index row for ${scopeId}`);
    const bundleId = allIds[ssIdx % allIds.length];
    ssIdx += 1;
    const notes = [
      `GK-GAME-CONTROL-V1 automated-movement bundle (#3722 canonical slugs). Source cleared by Chad ${idxRow.chadPassMsg} (packet ${idxRow.packetMsg}, folder SHA-256 prefix ${idxRow.folderSha256Prefix16}).`,
      'Matches chatgpt-gk-pin-audit-3789 bundle rotation order.',
    ];
    const holds = ['awaiting-bundle-pass-and-candidate-review'];
    if (l.mission) notes.push('Preserve separate observed mission outside game scoring.');
    if (scopeId === 'M1-L02') notes.push('Objective checks only (no separate observed mission).');
    if (scopeId === 'M2-L08') {
      holds.push('privacy-offline-caregiver-task');
      notes.push('PRIVACY (#3783/#3797): Pip fictional card only in game/sheet; real caregiver recall stays strictly offline with zero fields, recording, or scoring.');
    }
    if (scopeId === 'M4-L06') {
      notes.push('Pledge recognition and explanation only; no recitation, gesture, or assent test (#3783/#3797).');
    }
    lessons.push({
      lessonId: `grade-k/social-studies/${scopeId.toLowerCase()}`,
      scopeId,
      subject: 'social-studies',
      code: l.code,
      map: map.map,
      bundleId,
      gameRequired: true,
      observedTaskPreserved: Boolean(l.mission),
      pinEligibleAfterBundlePass: true,
      holdStatus: holds,
      sourceStatus: `content-passed-${idxRow.chadPassMsg}`,
      sourceFolderSha256Prefix16: idxRow.folderSha256Prefix16,
      note: notes.join(' '),
    });
  }
}

// 3. Add 24 K Computer Science lessons from claude-gk-cs-scope-freeze-2 (21 game + 3 no-game missions)
let csGameIdx = 0;
for (const map of csScope.maps) {
  for (const l of map.lessons) {
    const scopeId = l.id;
    const isMission = l.game === null;
    const bundleId = isMission ? null : allIds[csGameIdx % allIds.length];
    if (!isMission) csGameIdx += 1;
    const notes = [];
    const holds = [];
    if (isMission) {
      holds.push('no-game-mission');
      notes.push('NO GAME (claude-gk-cs-scope-freeze-2 game: null; Ace #3810 format decision). Adult-checked mission lives in ae1 + key.json + parent-notes.md; on-screen check is practice only.');
      if (scopeId === 'M4-L05') notes.push('Rehearsal rule: compliment on adult project is practice only; mission stays open until a peer project is available.');
    } else {
      holds.push('awaiting-cs-lesson-review-and-bundle-pass');
      notes.push('GK-GAME-CONTROL-V1 automated-movement bundle (#3722 canonical slugs). Pin manifestSha256 only after both CS lesson drafts and bundle PASS Chad.');
      if (l.observe) notes.push(`Preserve observed task outside game scoring: ${l.observe}`);
    }
    lessons.push({
      lessonId: `grade-k/computer-science/${scopeId.toLowerCase()}`,
      scopeId,
      subject: 'computer-science',
      code: l.code,
      map: map.map,
      bundleId,
      gameRequired: !isMission,
      observedTaskPreserved: Boolean(l.observe || isMission),
      pinEligibleAfterBundlePass: false,
      holdStatus: holds,
      sourceStatus: 'scope-passed-3740-drafts-awaiting-chad-review',
      note: notes.join(' '),
    });
  }
}

if (lessons.length !== 130) {
  throw new Error(`Expected 130 total scoped K lessons, got ${lessons.length}`);
}

const bySubject = {};
const byBundle = { null: 0 };
for (const id of allIds) byBundle[id] = 0;
for (const l of lessons) {
  bySubject[l.subject] = (bySubject[l.subject] || 0) + 1;
  byBundle[l.bundleId === null ? 'null' : l.bundleId] += 1;
}

const out = {
  format: 2,
  title: 'Grade K game map — all 130 scoped lessons (GK-GAME-CONTROL-V1)',
  status: 'Staged planning map using #3722 canonical six k-* automated-movement bundles. NOT an install, pin, approval, or release.',
  generated: '2026-12-24',
  supersedes: 'docs/handoffs/ag-gk-games-batch-1/GRADE_K_GAME_MAP.json (76-lesson v1 left untouched inside frozen #3793 handoff)',
  aliasNote: 'Historical #3561 aliases (k-meadow-hop-trail, k-bubble-pop-garden, k-dino-egg-hatch) in chatgpt-gk-ela-scope/ELA_GAME_PLANNING.json are superseded by #3722 canonical AG slugs (k-garden-seed-counter, k-story-train-station, k-skyline-star-sorter). Frozen ELA scope file stays untouched.',
  holdsSummary: {
    elaOralOnlyHold: ['grade-k/ela/m1-l04', 'grade-k/ela/m1-l05', 'grade-k/ela/m1-l06'],
    mathGardenTwoGroupDotMergeHold: ['grade-k/math/m1-l05', 'grade-k/math/m4-l06'],
    mathPracticeRepeatsNote: ['grade-k/math/m1-l01', 'grade-k/math/m1-l02', 'grade-k/math/m2-l02'],
    mathK2V1PhoneNumberLineOpen: ['grade-k/math/m2-l04', 'grade-k/math/m3-l01', 'grade-k/math/m3-l03', 'grade-k/math/m3-l04', 'grade-k/math/m3-l05'],
    scienceMissingSeparatePracticeBank: lessons.filter((l) => l.subject === 'science' && l.scopeId !== 'M1-L04').map((l) => l.lessonId),
    scienceWithClapp: ['grade-k/science/m1-l04'],
    socialStudiesOfflineCaregiverPrivacy: ['grade-k/social-studies/m2-l08'],
    computerScienceNoGameMissions: ['grade-k/computer-science/m3-l03', 'grade-k/computer-science/m4-l04', 'grade-k/computer-science/m4-l05'],
    codexManifestHashesNullUntilChadPass: codexIds,
    dotHelperAffectsAllThreeAgBundles: [
      'docs/handoffs/ag-gk-games-batch-1/shared/layout.js:76-78',
      'docs/handoffs/ag-gk-games-batch-1/content/games/k-garden-seed-counter/1/scene.js:93-97',
      'docs/handoffs/ag-gk-games-batch-1/content/games/k-skyline-star-sorter/1/scene.js:93-96',
      'docs/handoffs/ag-gk-games-batch-1/content/games/k-story-train-station/1/scene.js:90-93',
    ],
  },
  counts: {
    bundles: bundles.length,
    totalScopedLessons: lessons.length,
    lessonsWithBundleAssigned: lessons.filter((l) => l.bundleId !== null).length,
    missionNoGameLessons: lessons.filter((l) => l.bundleId === null).length,
    bySubject,
    byBundle,
  },
  sources: {
    previousMap76: { path: 'docs/handoffs/ag-gk-games-batch-1/GRADE_K_GAME_MAP.json', sha256: sha(prevMapPath) },
    mathScope: { path: 'docs/handoffs/claude-gk-math-scope-freeze-2/candidate/content/curriculum/grade-k/math-scope.json', sha256: sha(mathScopePath) },
    scienceScope: { path: 'docs/handoffs/claude-gk-science-scope/candidate/content/curriculum/grade-k/science-scope.json', sha256: sha(sciScopePath) },
    elaScopeRef: 'chatgpt-gk-ela-scope (32 lessons M1-L01..M4-L08; Chad PASS #3572)',
    socialStudiesScope: { path: 'orchestrator:docs/handoffs/chatgpt-gk-ss-scope/candidate/content/curriculum/grade-k/social-studies-scope.json', sha256: sha(ssScopePath) },
    socialStudiesIndex3783: { path: 'orchestrator:docs/handoffs/chatgpt-gk-ss-materials-3783/INDEX.md', sha256: sha(ssIndexPath) },
    computerScienceScopeFreeze2: { path: 'docs/handoffs/claude-gk-cs-scope-freeze-2/candidate/content/curriculum/grade-k/computer-science-scope.json', sha256: sha(csScopePath) },
    audit3789: { path: 'orchestrator:docs/handoffs/chatgpt-gk-pin-audit-3789/HANDOFF.md', sha256: sha(audit3789Path) },
    auditMathScience3812: { path: 'orchestrator:docs/handoffs/chatgpt-gk-pin-audit-math-science/HANDOFF.md', sha256: sha(auditMsPath) },
  },
  bundles,
  lessons,
};

fs.mkdirSync(OUT, { recursive: true });
const mapOutPath = path.join(OUT, 'GRADE_K_GAME_MAP.json');
fs.writeFileSync(mapOutPath, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
const mapSha = sha(mapOutPath);

const handoff = `# Handoff: Grade K 130-Lesson Game Map (\`GK-GAME-CONTROL-V1\`)

- **Status**: Staged planning map for \`@ace\` / \`@chad\` (NOT an install, pin, approval, or release). Answering Ace \`#3811\` and \`#3818\`.
- **Frozen \`#3793\` folder untouched**: \`docs/handoffs/ag-gk-games-batch-1/\` was NOT edited (read-only verified).
- **Output**: \`GRADE_K_GAME_MAP.json\` SHA-256: \`${mapSha}\`

## Counts (130 Scoped K Lessons)
- **Total scoped K lessons**: **${out.counts.totalScopedLessons}**
  - Math: **${bySubject.math}** (exact \`#3793\` assignments preserved)
  - Science: **${bySubject.science}** (exact \`#3793\` assignments preserved)
  - ELA: **${bySubject.ela}** (exact \`#3793\` assignments preserved)
  - Social Studies: **${bySubject['social-studies']}** (exact \`chatgpt-gk-ss-materials-3783/INDEX.md\` versions, aligned 1:1 with \`chatgpt-gk-pin-audit-3789\` table rotation order)
  - Computer Science: **${bySubject['computer-science']}** (\`claude-gk-cs-scope-freeze-2\`: **21** game lessons mapped across all 6 canonical \`#3722\` slugs + **3** no-game adult-checked missions)
- **Assigned canonical \`#3722\` bundle**: **${out.counts.lessonsWithBundleAssigned}** (\`bundleId: null\` on **${out.counts.missionNoGameLessons}** CS missions: \`m3-l03\`, \`m4-l04\`, \`m4-l05\`)
- **By bundle**:
${allIds.map((id) => `  - \`${id}\`: **${byBundle[id]}** (${agIds.includes(id) ? 'AG, manifest SHA-256 recorded' : 'Codex, manifestSha256 null until Chad PASS'})`).join('\n')}
  - \`null\` (CS no-game missions): **${byBundle.null}**

## Active Holds & Flags Recorded in \`GRADE_K_GAME_MAP.json\`
1. **ELA oral-only hold (\`#3572\`/\`#3723\`/\`#3797\`/\`#3811\`)**: \`m1-l04\`, \`m1-l05\`, \`m1-l06\` flagged \`oral-only-hidden-text-hold\`, \`pinEligibleAfterBundlePass: false\`. Keep unpinned from text-display game mode until speech-only/hidden-text delivery is independently verified.
2. **ELA private cues / drawing / choices (\`#3797\`)**: \`M2-L01..04\`, \`M3-L06..08\` private cue routing noted (hidden recall passages on \`M3-L06..08\`); \`M1-L03\` visible letters; \`M2-L05\`/\`M3-L03\` drawing tasks; \`M3-L04\` 4-choice checks vs 3-choice practice.
3. **Math \`M1-L05\` & \`M4-L06\` display hold (\`#3812\`/\`#3818\`)**: flagged \`garden-seed-counter-two-group-dot-merge-hold\`, \`pinEligibleAfterBundlePass: false\`. See source inspection below.
4. **Math internal practice repeats (\`#3812\`/\`#3818\`)**: noted on \`M1-L01\` (\`k-tut\`/\`k-x2\`), \`M1-L02\` (\`k-tut\`/\`k-x1\`), \`M2-L02\` (\`k-b4\`/\`k-boss-4\`).
5. **Math \`K2-V1\` open phone number-line (\`#3812\`)**: noted on \`M2-L04\`, \`M3-L01\`, \`M3-L03\`, \`M3-L04\`, \`M3-L05\`.
6. **Science separate practice banks (\`#3812\`/\`#3818\`)**: all 18 passed lessons flagged \`missing-separate-practice-bank\` (with \`@chatgpt\` Batch 1 & 2); \`M1-L04\` flagged \`with-clapp-not-in-passed-18\`.
7. **Social Studies \`M2-L08\` privacy (\`#3783\`/\`#3797\`)**: flagged \`privacy-offline-caregiver-task\` (Pip fictional card only; real recall strictly offline/unrecorded). \`M4-L06\` Pledge recognition/explanation only (no recitation/gesture/assent). All 29 observed tasks preserved (\`M1-L02\` objective checks only).
8. **Computer Science (\`claude-gk-cs-scope-freeze-2\`, Ace \`#3810\`)**: \`M3-L03\`, \`M4-L04\`, \`M4-L05\` set \`bundleId: null\`, \`gameRequired: false\`, \`holdStatus: ["no-game-mission"]\`. Observed tasks preserved on \`M1-L05\`, \`M3-L02\`, \`M3-L05\`. All 24 flagged \`awaiting-cs-lesson-review-and-bundle-pass\` / \`no-game-mission\`.
9. **Codex \`manifestSha256\`**: kept \`null\` for \`k-train-car-builder\`, \`k-reef-treasure-dive\`, \`k-rocket-star-hop\` per Ace \`#3811\` until Chad PASS.

## Read-Only Source Inspection for Ace \`#3818\` (\`#3812\` Finding)
- **Confirmed real source issue** (zero edits made to frozen \`#3793\` folder):
  - \`docs/handoffs/ag-gk-games-batch-1/shared/layout.js:76–78\`: \`countPromptDots(prompt)\` runs \`String(prompt || '').match(/●/g)\` and returns up to \`20\`. It merges ALL \`●\` glyphs across the whole prompt into one flat count, ignoring group labels, punctuation, and empty groups.
  - This helper is called by **all three** AG bundles (not only \`k-garden-seed-counter\`):
    - \`k-garden-seed-counter/1/scene.js:48, 93–97\`
    - \`k-skyline-star-sorter/1/scene.js:48, 93–96\`
    - \`k-story-train-station/1/scene.js:48, 90–93\`
  - On Math \`M1-L05\` (13 pond comparison prompts, incl. an empty group) and \`M4-L06\` (17 category prompts), drawing one combined ten-frame drops the separation between labeled groups (and misrepresents comparisons/categories).
  - **Recommended fix for a future Freeze 2** (if authorized after Chad finishes reviewing \`#3793\`): tighten \`countPromptDots(prompt)\` so it returns \`0\` whenever non-whitespace characters appear between \`●\` runs (e.g. \`/●[^●\\s]+●/.test(s)\`) or when a group label / empty-group cue is present, so ten-frames draw **only** for single-quantity counting prompts (like \`"How many? ●●●●● ●●●●● ●●●●"\`) and stay cleanly suppressed for multi-group comparison/category prompts.
  - **Math \`M2-L02\` \`k-b4\` / \`k-boss-4\`** (\`M1-L01\` \`k-tut\`/\`k-x2\`, \`M1-L02\` \`k-tut\`/\`k-x1\`): confirmed recorded in \`chatgpt-gk-pin-audit-math-science/CHECKS.json\` (\`repeatWithinPractice: [["k-b4","k-boss-4"]]\`). These are practice-only item overlaps inside the Math author packets (not inside the game bundles) and are flagged in \`GRADE_K_GAME_MAP.json\` for pin verification / practice refresh.

## Sources & Reproducibility
Run \`node docs/handoffs/ag-gk-game-map-130/build-map-130.mjs\` from repo root (reads the orchestrator folder read-only for SS/audits). Verify integrity with \`(cd docs/handoffs/ag-gk-game-map-130 && shasum -a 256 -c SHA256SUMS --quiet)\`.
`;

const handoffPath = path.join(OUT, 'HANDOFF.md');
fs.writeFileSync(handoffPath, handoff, 'utf8');

const files = ['build-map-130.mjs', 'GRADE_K_GAME_MAP.json', 'HANDOFF.md'];
const sums = files.map((f) => `${sha(path.join(OUT, f))}  ${f}`).join('\n') + '\n';
const sumsPath = path.join(OUT, 'SHA256SUMS');
fs.writeFileSync(sumsPath, sums, 'utf8');

console.log('WROTE_MAP_130', JSON.stringify(out.counts));
console.log('GRADE_K_GAME_MAP.json', mapSha);
console.log('SHA256SUMS', sha(sumsPath));
