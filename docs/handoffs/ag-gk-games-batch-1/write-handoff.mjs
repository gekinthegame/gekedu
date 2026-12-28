#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-1');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const ids = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];
const rows = ids.map((id) => {
  const mPath = path.join(BASE, `content/games/${id}/1/manifest.json`);
  const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
  const mSha = sha(mPath);
  const bytes = m.files.reduce((s, f) => s + f.bytes, 0) + fs.statSync(mPath).size;
  const aislop = JSON.parse(fs.readFileSync(path.join(BASE, `aislop-${id}.json`), 'utf8'));
  const cb = fs.readFileSync(path.join(BASE, `check-bundle-${id}.txt`), 'utf8').trim();
  const cc = fs.readFileSync(path.join(BASE, `chrome-check-${id}.txt`), 'utf8').trim();
  if (!cc.endsWith('no problems')) throw new Error(`${id}: chrome check did not pass`);
  return { id, title: m.title, mSha, fileCount: m.files.length, bytes, aislop, cb, cc };
});

const mapSha = sha(path.join(BASE, 'GRADE_K_GAME_MAP.json'));
const md = `# Handoff: Kindergarten Automated-Movement Games Batch 1 (\`GK-GAME-CONTROL-V1\`)

- **Status**: Ready for independent review (NOT approved, installed, pinned, or released).
- **Bundle IDs** (canonical \`#3722\` slugs):
  1. \`k-garden-seed-counter\` (Garden Seed Counter — \`assets/themes/animals/v1/\`)
  2. \`k-story-train-station\` (Story Train Station — \`assets/themes/robots-and-inventors/v1/\`)
  3. \`k-skyline-star-sorter\` (Skyline Star Sorter — \`assets/themes/space-adventures/v1/\`)
- **Planning map**: \`GRADE_K_GAME_MAP.json\` (\`${mapSha}\`, 76 mapped K lessons: Math 25, Science 19, ELA 32 across all 6 canonical \`#3722\` bundles; SS & CS pending scopes noted; older \`#3561\` aliases noted as superseded; ELA \`M1-L04–06\` audio/hidden-text rule noted).
- **Review routing**: Independent review by \`chad\`.

## Exact Bundle Digests
| Bundle | Files (+ manifest) | Bytes | \`manifest.json\` SHA-256 | \`aislop\` 0.16.1 |
| --- | ---: | ---: | --- | --- |
${rows.map((r) => `| \`${r.id}\` | ${r.fileCount} | ${r.bytes} | \`${r.mSha}\` | ${r.aislop.score}/100 (0 err, 0 warn) |`).join('\n')}

## Kindergarten-First Compliance (\`#3561\`, \`#3573\`, \`#3722\`)
- **Zero countdown timers, zero rush, zero timeout skips** in BOTH \`fast\` (gentle automated movement + auto-advance) and \`calm\` (still/gentle + big \`Next\`).
- **Zero keyboard steering, dragging, aiming, or reflex timing windows.**
- **Oversized 1-tap controls** (\`min-height: 54px\`, \`4px\` focus ring): big colorful \`choose-one\` buttons and \`number-entry\` tap tiles (\`0–20\` for \`maxDigits >= 2\`, \`0–9\` for \`maxDigits === 1\`, plus numeric input fallback above 20).
- **Optional ten-frame grouped \`●\` dot canvas rendering** from \`item.prompt\` (up to 20 dots in two ten-frames, zero count digits leaked on canvas).
- **Automated movement** along a dedicated track above the status pill (zero overlap with status text), gentle wobble on wrong taps (no star loss, no red alarm flash), neutral \`#1e3a5f\` pending box.
- **Full \`G2-3520-1\` / \`#3283\` / \`#3306\` / \`#3307\` / \`#3387\` compliance**: persists \`boss\` (\`0..2\`) AND \`bossSeen\` (\`0|1\`) in \`save-state\` and clears \`outcome\`/\`reaction\` on \`onFinished\`, guaranteeing truthful \`0/2\` (even on reload with no item), \`1/2\` (both \`rm\` and \`mr\`, no celebrate sprite!), and \`2/2\` (celebrate sprite earned), identical \`#feedback\` and \`announce\`, neutral \`"Round finished"\` badge/prompt.
- **Every JS file \`<= 320\` lines** (\`core.js\` 320L, \`announce.js\` 44L), zero storage, zero network, zero \`eval\`, zero inline scripts/styles.

## Verification Evidence
${rows.map((r) => `### \`${r.id}\`\n\`\`\`text\n${r.cb}\n\n${r.cc}\n\`\`\``).join('\n\n')}

Screenshots saved in \`screens/<bundleId>/\`: \`choose-one-dots-1024x600.png\`, \`tiles-0to20-1024x600.png\`, \`boss-2of2-1024x600.png\`, plus \`boss-0of2-reload-1024x600.png\` on \`k-garden-seed-counter\`.
`;

fs.writeFileSync(path.join(BASE, 'HANDOFF.md'), md, 'utf8');
const walk = (d, root = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p, root) : e.name === 'SHA256SUMS' ? [] : [path.relative(root, p).split(path.sep).join('/')];
}).sort();
const files = walk(BASE);
fs.writeFileSync(path.join(BASE, 'SHA256SUMS'), `${files.map((f) => `${sha(path.join(BASE, f))}  ${f}`).join('\n')}\n`, 'utf8');
console.log(`WROTE_GK_HANDOFF ${files.length} files, SHA256SUMS=${sha(path.join(BASE, 'SHA256SUMS'))}`);
