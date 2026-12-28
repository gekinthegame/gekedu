#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-1');
const SHARED = path.join(BASE, 'shared');
const SHARED_FILES = ['audio.js', 'layout.js', 'controls.js', 'announce.js', 'core.js', 'game.css'];
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};
const BUNDLES = [
  {
    id: 'k-garden-seed-counter',
    title: 'Garden Seed Counter',
    roleLabel: 'Plant a seed',
    nextLabel: 'Next seed',
    canvasAria: 'Sunny garden meadow with friendly animal guide, hopping seed trail, ten-frame seed dots, and blooming sunflowers.',
    theme: 'animals/v1',
  },
  {
    id: 'k-story-train-station',
    title: 'Story Train Station',
    roleLabel: 'Roll the train',
    nextLabel: 'Next stop',
    canvasAria: 'Cozy story train station with rolling train car, glowing station lanterns, ten-frame ticket dots, and Golden Engine.',
    theme: 'robots-and-inventors/v1',
  },
  {
    id: 'k-skyline-star-sorter',
    title: 'Skyline Star Sorter',
    roleLabel: 'Sort a star',
    nextLabel: 'Next star',
    canvasAria: 'Twilight starry skyline with gliding hopper, constellation stars, ten-frame star dots, and Moon Comet.',
    theme: 'space-adventures/v1',
  },
];

function makeHtml(b) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${b.title}</title>
<link rel="stylesheet" href="game.css">
</head>
<body>
<div id="shell">
  <header id="hud">
    <div id="hud-left">
      <span id="label" hidden>Preview</span>
      <img id="badge" alt="" hidden>
      <span id="role-badge">${b.roleLabel}</span>
      <span id="progress">Done 0</span>
      <span id="streak" hidden></span>
    </div>
    <div id="hud-right">
      <button id="pause-btn" type="button">Pause</button>
    </div>
  </header>

  <h1 id="prompt">Waiting for the host.</h1>

  <section id="scene-wrap">
    <canvas id="stage-canvas" width="960" height="320" aria-label="${b.canvasAria}"></canvas>
    <div id="paused-banner" hidden>Game paused</div>
  </section>

  <p id="status-line"></p>

  <main id="console">
    <p id="picture-note" hidden></p>
    <div id="work"></div>
    <div id="status-row">
      <div id="messages">
        <p id="feedback" role="status"></p>
        <p id="hint" role="status"></p>
      </div>
      <div id="actions">
        <button id="ask-hint" type="button" hidden>Help</button>
        <button id="next" type="button" hidden>${b.nextLabel}</button>
      </div>
    </div>
  </main>
</div>
<script src="audio.js"></script>
<script src="layout.js"></script>
<script src="scene.js"></script>
<script src="controls.js"></script>
<script src="announce.js"></script>
<script src="core.js"></script>
<script src="game.js"></script>
</body>
</html>
`;
}

function sha256File(p) {
  const buf = fs.readFileSync(p);
  return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

function walkFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, base));
    else if (entry.name !== 'manifest.json') out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

for (const b of BUNDLES) {
  const bdir = path.join(BASE, `content/games/${b.id}/1`);
  const artDir = path.join(bdir, 'art');
  fs.mkdirSync(artDir, { recursive: true });
  const origins = {};
  for (const f of SHARED_FILES) {
    fs.copyFileSync(path.join(SHARED, f), path.join(bdir, f));
    origins[f] = `Shared GK automated-movement runtime docs/handoffs/ag-gk-games-batch-1/shared/${f}`;
  }
  fs.writeFileSync(path.join(bdir, 'index.html'), makeHtml(b), 'utf8');
  origins['index.html'] = 'Generated Kindergarten game shell HTML';
  origins['scene.js'] = `Project-authored GK scene for ${b.id}`;
  origins['game.js'] = `Project-authored GK state module for ${b.id}`;

  for (const f of ['backdrop.webp', 'guide-idle.png', 'guide-encourage.png', 'guide-celebrate.png']) {
    const src = path.join(ROOT, `assets/themes/${b.theme}/${f}`);
    fs.copyFileSync(src, path.join(artDir, f));
    origins[`art/${f}`] = `Copied from assets/themes/${b.theme}/${f} (project art)`;
  }

  for (const rel of walkFiles(bdir).filter((r) => r.endsWith('.js'))) {
    const lines = fs.readFileSync(path.join(bdir, rel), 'utf8').split('\n').length - 1;
    if (lines > 400) throw new Error(`${b.id}/${rel}: ${lines} lines exceeds 400-line limit`);
  }

  const files = walkFiles(bdir).map((rel) => {
    const ext = path.extname(rel).toLowerCase();
    const { bytes, sha256 } = sha256File(path.join(bdir, rel));
    return { path: rel, bytes, sha256, type: TYPES[ext], origin: origins[rel], licence: 'project-owned' };
  });
  const manifest = {
    contract: 1,
    kind: 'game',
    id: b.id,
    version: 1,
    title: b.title,
    entry: 'index.html',
    engines: [],
    modes: ['fast', 'calm'],
    itemTypes: ['choose-one', 'number-entry'],
    roles: ['tutorial', 'main', 'bonus', 'boss'],
    input: ['keyboard', 'pointer', 'touch'],
    audio: 'optional',
    policy: [],
    files,
  };
  const mPath = path.join(bdir, 'manifest.json');
  fs.writeFileSync(mPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  const m = sha256File(mPath);
  const total = files.reduce((s, f) => s + f.bytes, 0) + m.bytes;
  console.log(`${b.id}: ${files.length} files, ${total} bytes, manifest.sha256=${m.sha256}`);
}
