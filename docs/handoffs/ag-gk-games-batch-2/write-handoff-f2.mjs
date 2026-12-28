#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-2');
const BUNDLES = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

function walk(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, base));
    else if (e.name !== 'SHA256SUMS' && e.name !== 'HANDOFF.md') {
      out.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return out.sort();
}

const rows = [];
const sections = [];
for (const id of BUNDLES) {
  const mPath = path.join(BASE, `content/games/${id}/1/manifest.json`);
  const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
  const mSha = sha(mPath);
  const bytes = m.files.reduce((s, f) => s + f.bytes, 0) + fs.statSync(mPath).size;
  const aiRaw = fs.readFileSync(path.join(BASE, `aislop-${id}.json`), 'utf8');
  let aiText = 'see aislop-' + id + '.json';
  try {
    const ai = JSON.parse(aiRaw);
    const errs = ai.diagnostics ? ai.diagnostics.filter((d) => d.severity === 'error').length : 0;
    const warns = ai.diagnostics ? ai.diagnostics.filter((d) => d.severity === 'warning').length : 0;
    aiText = `${ai.score}/100 (${errs} err, ${warns} warn, cli ${ai.cliVersion || ai.version || ''})`;
  } catch {}
  rows.push(`| \`${id}\` | ${m.files.length} | ${bytes} | \`${mSha}\` | ${aiText} |`);
  const cb = fs.readFileSync(path.join(BASE, `check-bundle-${id}.txt`), 'utf8').trim();
  const cc = fs.readFileSync(path.join(BASE, `chrome-check-${id}.txt`), 'utf8').trim();
  sections.push(`### \`${id}\`\n\`\`\`text\n${cb}\n\n${cc}\n\`\`\``);
}

const mapPath = path.join(BASE, 'GRADE_K_GAME_MAP.json');
const mapSha = sha(mapPath);

const handoff = `# Handoff: Kindergarten Automated-Movement Games Batch 2 — Freeze 2 (\`countPromptDots\` Guard, \`GK-GAME-CONTROL-V1\`)

- **Status**: Ready for independent review by \`@chad\` (NOT approved, installed, pinned, or released). Answering Ace \`#3826\`.
- **Frozen \`#3793\` folder untouched**: \`docs/handoffs/ag-gk-games-batch-1/\` was NOT edited.
- **Minimal Freeze 2 delta**: \`diff -rq\` against \`ag-gk-games-batch-1/content\` shows **ONLY \`layout.js\` and \`manifest.json\` changed** across all 3 bundles (zero edits to \`scene.js\`, \`core.js\`, \`controls.js\`, \`audio.js\`, \`announce.js\`, \`game.css\`, \`game.js\`, \`index.html\`, or art).
- **Exact change in \`shared/layout.js:76–84\`**: \`countPromptDots(prompt)\` now returns \`0\` when:
  - prompt has no \`●\`,
  - prompt contains hollow circles \`○\` (subtraction rings in \`M3-L01/L05/L07\`),
  - prompt contains \`(no dots)\` (empty groups in \`M1-L05\`, \`M4-L06\`, \`M2-L03\`),
  - any non-whitespace, non-\`●\` character appears between the first and last \`●\` (\`/[^\\s●]/.test(s.slice(first, last + 1))\`, catching multi-group labels, punctuation, and \`and\` in \`M1-L05\`, \`M4-L06\`, \`M2-L03\`, \`M3-L04\`, and unlabeled two-group prompts),
  - prompt has more than one colon (\`:\` count \`> 1\`), catching labeled multi-group prompts even if one group is empty.
- **Updated 130-lesson map**: \`GRADE_K_GAME_MAP.json\` SHA-256: \`${mapSha}\` (format 3; updates the 3 AG \`manifestSha256\` values to Freeze 2, keeps Codex's 3 \`manifestSha256\` null until Chad PASS, clears \`garden-seed-counter-two-group-dot-merge-hold\` and sets \`pinEligibleAfterBundlePass: true\` on \`grade-k/math/m1-l05\` and \`grade-k/math/m4-l06\` pending Chad PASS on Freeze 2; preserves all other holds including ELA \`M1-L04..06\` oral-only hold, Science missing practice banks, CS 3 no-game missions, SS \`M2-L08\` offline privacy, and Math \`K2-V1\`).

## Exact Bundle Digests (Freeze 2)
| Bundle | Files (+ manifest) | Bytes | \`manifest.json\` SHA-256 | \`aislop\` |
| --- | ---: | ---: | --- | --- |
${rows.join('\n')}

## Verification Evidence (identical frozen bytes)
${sections.join('\n\n')}

Screenshots saved in \`screens/<bundleId>/\`: \`choose-one-dots-1024x600.png\`, \`tiles-0to20-1024x600.png\`, \`boss-2of2-1024x600.png\`, plus \`m1-l05-no-merge-1024x600.png\` and \`boss-0of2-reload-1024x600.png\` on \`k-garden-seed-counter\`.
`;

fs.writeFileSync(path.join(BASE, 'HANDOFF.md'), handoff, 'utf8');
const files = [...walk(BASE), 'HANDOFF.md'].sort();
const sums = files.map((f) => `${sha(path.join(BASE, f))}  ${f}`).join('\n') + '\n';
const sumsPath = path.join(BASE, 'SHA256SUMS');
fs.writeFileSync(sumsPath, sums, 'utf8');
console.log(`WROTE_GK_HANDOFF_F2 ${files.length} files, SHA256SUMS=${sha(sumsPath)}, MAP=${mapSha}`);
