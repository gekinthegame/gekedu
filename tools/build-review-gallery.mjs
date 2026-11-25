#!/usr/bin/env node
/**
 * Builds the standalone, double-clickable dev-only assets/review-gallery.html
 * by reading assets/catalogue.json, all theme.json manifests, and shared SVGs.
 * Works directly over file:// without needing a web server, while rendering
 * relative image files and live CSS-variable-bound inline SVGs.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const OUT_FILE = path.join(ASSETS_DIR, 'review-gallery.html');

const catalogue = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'catalogue.json'), 'utf8'));

const themes = [];
for (const ref of catalogue.themes) {
  const manifestPath = path.join(ASSETS_DIR, ref.manifest);
  const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const baseDir = path.dirname(ref.manifest);
  themes.push({ baseDir, ...data });
}

const sharedSvgs = [];
if (catalogue.shared?.manifest) {
  const sharedManifestPath = path.join(ASSETS_DIR, catalogue.shared.manifest);
  const sharedBase = path.dirname(catalogue.shared.manifest);
  const sharedData = JSON.parse(fs.readFileSync(sharedManifestPath, 'utf8'));
  for (const [id, entry] of Object.entries(sharedData.assets || {})) {
    const svgPath = path.join(ASSETS_DIR, sharedBase, entry.path);
    sharedSvgs.push({
      id,
      ...entry,
      svgMarkup: fs.readFileSync(svgPath, 'utf8'),
    });
  }
}

const payload = JSON.stringify({ generatedAt: new Date().toISOString(), themes, sharedSvgs });

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GEK Education — Parent Asset Review Gallery (Dev Preview)</title>
<style>
  :root {
    --theme-primary: #1D4ED8;
    --theme-secondary: #0E7490;
    --theme-accent: #F59E0B;
    --theme-surface: #FFFFFF;
    --theme-surface-soft: #F0F7FF;
    --theme-border: #BFDBFE;
    --theme-text: #0F172A;
    --theme-text-muted: #475569;
    --theme-focus: #D97706;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #F1F5F9;
    color: #0F172A;
    line-height: 1.5;
  }
  header.topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    background: #0F172A;
    color: #F8FAFC;
    padding: 14px 20px;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.25);
  }
  .topbar h1 { margin: 0; font-size: 1.05rem; font-weight: 700; }
  .pill {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .pill.draft { background: #FEF3C7; color: #92400E; }
  .pill.review { background: #FEE2E2; color: #991B1B; }
  .pill.deferred { background: #E2E8F0; color: #334155; }
  .controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .controls select, .controls button {
    font: inherit;
    font-size: 0.875rem;
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid #475569;
    background: #1E293B;
    color: #F8FAFC;
    cursor: pointer;
  }
  .controls button.active {
    background: #F59E0B;
    color: #0F172A;
    border-color: #F59E0B;
    font-weight: 700;
  }
  main { max-width: 1180px; margin: 22px auto 60px; padding: 0 18px; display: grid; gap: 22px; }
  section.panel {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  }
  section.panel h2 { margin: 0 0 12px; font-size: 1.1rem; }
  .meta-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }

  /* Live Lesson Stage Mockup */
  .stage-shell {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 16px;
    overflow: hidden;
    border: 3px solid var(--theme-border);
    background-size: cover;
    background-position: center;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }
  .lesson-card {
    width: min(640px, 86%);
    background: rgba(255, 255, 255, 0.96);
    border: 3px solid var(--theme-border);
    border-radius: 22px;
    padding: 22px 24px;
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
    color: var(--theme-text);
    display: grid;
    grid-template-columns: 140px 1fr;
    gap: 18px;
    align-items: center;
  }
  .guide-col { text-align: center; }
  .guide-col img {
    width: 132px;
    height: 132px;
    object-fit: contain;
    transition: transform 0.25s ease;
  }
  body:not(.reduced-motion) .guide-col img[data-motion="gentle-hop"] {
    animation: gentleHop 0.9s ease-in-out infinite;
  }
  @keyframes gentleHop {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
  }
  .stage-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 8px;
  }
  .badge-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-weight: 800;
    color: var(--theme-primary);
    font-size: 0.95rem;
  }
  .badge-chip img { width: 32px; height: 32px; }
  .progress-pips { display: flex; gap: 6px; align-items: center; }
  .progress-pips img { width: 22px; height: 22px; }
  .progress-pips img.dim { opacity: 0.28; filter: grayscale(1); }
  .speech-bubble {
    background: var(--theme-surface-soft);
    border: 2px solid var(--theme-border);
    border-radius: 14px;
    padding: 10px 14px;
    font-size: 1rem;
    font-weight: 600;
    margin-bottom: 12px;
  }
  .question-text { font-size: 1.25rem; font-weight: 800; margin: 0 0 12px; }
  .choices { display: flex; flex-wrap: wrap; gap: 10px; }
  .choice-btn {
    min-width: 84px;
    min-height: 48px;
    padding: 10px 18px;
    border-radius: 14px;
    border: 2.5px solid var(--theme-primary);
    background: var(--theme-surface);
    color: var(--theme-primary);
    font-size: 1.15rem;
    font-weight: 800;
    cursor: pointer;
  }
  .choice-btn.primary {
    background: var(--theme-primary);
    color: #FFFFFF;
  }
  .choice-btn:focus-visible { outline: 4px solid var(--theme-focus); outline-offset: 2px; }
  .stage-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .stage-toolbar button {
    font: inherit;
    font-size: 0.85rem;
    padding: 6px 12px;
    border-radius: 999px;
    border: 1.5px solid #94A3B8;
    background: #F8FAFC;
    color: #0F172A;
    cursor: pointer;
  }
  .stage-toolbar button.active {
    background: var(--theme-primary);
    border-color: var(--theme-primary);
    color: #FFFFFF;
    font-weight: 700;
  }

  /* Banner + Checkerboard Pose Grid */
  .banner-card {
    max-width: 800px;
    border-radius: 16px;
    overflow: hidden;
    border: 2px solid var(--theme-border);
    background: var(--theme-surface);
  }
  .banner-art {
    width: 100%;
    aspect-ratio: 800 / 240;
    background-size: cover;
    background-position: center;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding: 18px 26px;
  }
  .banner-title-box {
    background: rgba(255, 255, 255, 0.92);
    border: 2px solid var(--theme-border);
    border-radius: 14px;
    padding: 10px 18px;
    text-align: right;
  }
  .banner-title-box strong { display: block; font-size: 1.15rem; color: var(--theme-primary); }
  .banner-title-box span { font-size: 0.9rem; color: var(--theme-text-muted); }

  .checker-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 16px;
  }
  .asset-tile {
    border: 1px solid #CBD5E1;
    border-radius: 14px;
    overflow: hidden;
    background: #FFFFFF;
  }
  .checker {
    height: 210px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
    background-color: #E2E8F0;
    background-image:
      linear-gradient(45deg, #F8FAFC 25%, transparent 25%),
      linear-gradient(-45deg, #F8FAFC 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #F8FAFC 75%),
      linear-gradient(-45deg, transparent 75%, #F8FAFC 75%);
    background-size: 20px 20px;
    background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
  }
  .checker img, .checker svg { max-width: 100%; max-height: 180px; object-fit: contain; }
  .asset-caption { padding: 10px 12px; font-size: 0.84rem; border-top: 1px solid #E2E8F0; }
  .asset-caption strong { display: block; }
  .asset-caption code { font-size: 0.74rem; color: #475569; }

  /* Shared Theme-Matched SVGs */
  .scale-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 18px;
    padding: 14px 18px;
    margin-bottom: 16px;
    border: 2px dashed var(--theme-border);
    border-radius: 14px;
    background: var(--theme-surface-soft);
  }
  .scale-strip-label {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--theme-text-muted);
    margin-right: 6px;
    align-self: center;
  }
  .scale-strip svg {
    display: block;
    transform-origin: bottom left;
    flex: none;
  }
  .svg-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    gap: 14px;
  }
  .svg-card {
    border: 2px solid var(--theme-border);
    border-radius: 14px;
    background: var(--theme-surface-soft);
    padding: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
  }
  .svg-preview { height: 118px; display: flex; align-items: center; justify-content: center; width: 100%; }
  .svg-preview svg { max-height: 110px; max-width: 150px; height: auto; width: auto; }

  /* Swatches & Tables */
  .swatches { display: flex; flex-wrap: wrap; gap: 10px; }
  .swatch {
    border: 1px solid #CBD5E1;
    border-radius: 10px;
    padding: 8px 10px;
    min-width: 140px;
    font-size: 0.8rem;
  }
  .swatch-color { height: 30px; border-radius: 6px; border: 1px solid rgba(0,0,0,0.12); margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #E2E8F0; vertical-align: top; }
  th { background: #F8FAFC; font-weight: 700; }
  td code { font-size: 0.74rem; word-break: break-all; }

  @media (max-width: 720px) {
    .lesson-card { grid-template-columns: 1fr; text-align: center; }
    .stage-shell { aspect-ratio: auto; min-height: 460px; }
  }
</style>
</head>
<body>
<header class="topbar">
  <div>
    <h1>GEK Education — Parent Asset Review Gallery</h1>
  </div>
  <div class="controls">
    <label>Theme: <select id="themeSelect"></select></label>
    <button id="btnMotion" type="button">Reduced Motion: Off</button>
  </div>
</header>

<main id="app"></main>

<script id="gallery-data" type="application/json">${payload.replace(/<\//g, '<\\/')}</script>
<script>
const DATA = JSON.parse(document.getElementById('gallery-data').textContent);
const select = document.getElementById('themeSelect');
const btnMotion = document.getElementById('btnMotion');
const app = document.getElementById('app');

let activeIdx = 0;
let stageMode = 'learn'; // 'learn' | 'retry' | 'celebrate' | 'mastery'
let reducedMotion = false;

DATA.themes.forEach((t, i) => {
  const opt = document.createElement('option');
  opt.value = i;
  opt.textContent = t.title + ' (' + t.themeId + ' v' + t.version + ')';
  select.appendChild(opt);
});

select.addEventListener('change', () => {
  activeIdx = Number(select.value);
  render();
});

btnMotion.addEventListener('click', () => {
  reducedMotion = !reducedMotion;
  document.body.classList.toggle('reduced-motion', reducedMotion);
  btnMotion.classList.toggle('active', reducedMotion);
  btnMotion.textContent = 'Reduced Motion: ' + (reducedMotion ? 'On' : 'Off');
  render();
});

function applyPalette(palette) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(palette || {})) {
    root.style.setProperty(k, v);
  }
}

function assetUrl(theme, key) {
  return theme.baseDir + '/' + theme.assets[key].path;
}

function render() {
  const t = DATA.themes[activeIdx];
  applyPalette(t.palette);

  const speechByMode = {
    learn: t.copy.missionIntro,
    retry: t.copy.gentleRetry,
    celebrate: t.copy.lessonComplete,
    mastery: t.copy.masteryNeutralAck,
  };
  const poseByMode = {
    learn: 'guideIdle',
    retry: 'guideEncourage',
    celebrate: 'guideCelebrate',
    mastery: 'guideIdle',
  };
  const poseKey = poseByMode[stageMode];
  const isMastery = stageMode === 'mastery';
  const celebrateSrc = (stageMode === 'celebrate' && reducedMotion && t.celebration?.reducedMotion)
    ? (t.baseDir + '/' + t.celebration.reducedMotion)
    : assetUrl(t, poseKey);
  const celebrateMotion = (stageMode === 'celebrate' && t.celebration?.motion) ? t.celebration.motion : '';
  const hasAudio = Object.keys(t.audio || {}).length > 0;

  const baseTenMap = Object.fromEntries(DATA.sharedSvgs.map(s => [s.id, s]));
  const hasBaseTen = baseTenMap['math-base-ten-flat'] && baseTenMap['math-base-ten-rod'] && baseTenMap['math-base-ten-unit'];

  app.innerHTML = \`
    <section class="panel">
      <div class="meta-bar">
        <span class="pill draft">Approval: Server DB (not in manifest)</span>
        <span class="pill deferred">Schema: \${t.schema} · v\${t.version}</span>
        <span class="pill deferred">Category: \${t.category}</span>
        \${t.requiresAccuracyReview ? '<span class="pill review">Requires Phase 6/7 Accuracy Review</span>' : ''}
        <span class="pill deferred">Audio: \${hasAudio ? 'included' : 'none in v' + t.version + ' (deferred)'}</span>
        <span class="pill deferred">Celebration: \${t.celebration?.motion || 'none'} / still: \${t.celebration?.reducedMotion || 'none'}</span>
        <span class="pill deferred">Subjects: \${t.suggestedSubjects.join(', ')}</span>
      </div>
      <h2>1. Live Lesson Stage &amp; Readability Check — \${t.title}</h2>
      <div class="stage-toolbar">
        <button data-mode="learn" class="\${stageMode === 'learn' ? 'active' : ''}">Learn / Mission Intro</button>
        <button data-mode="retry" class="\${stageMode === 'retry' ? 'active' : ''}">Guided Practice (Gentle Retry)</button>
        <button data-mode="celebrate" class="\${stageMode === 'celebrate' ? 'active' : ''}">Step / Lesson Celebration</button>
        <button data-mode="mastery" class="\${stageMode === 'mastery' ? 'active' : ''}">Mastery Check (Neutral Mode)</button>
      </div>
      <div class="stage-shell" style="background-image: url('\${assetUrl(t, 'backdrop')}')">
        <div class="lesson-card">
          <div class="guide-col">
            <img src="\${celebrateSrc}" alt="\${t.assets[poseKey].alt}"
                 data-motion="\${celebrateMotion}" />
          </div>
          <div>
            <div class="stage-header">
              <span class="badge-chip">
                <img src="\${assetUrl(t, 'badge')}" alt="\${t.assets.badge.alt}" />
                \${isMastery ? 'Mastery Check' : t.title}
              </span>
              <div class="progress-pips" aria-label="3 of 5 steps">
                <img src="\${assetUrl(t, 'counterToken')}" alt="" />
                <img src="\${assetUrl(t, 'counterToken')}" alt="" />
                <img src="\${assetUrl(t, 'counterToken')}" alt="" />
                <img src="\${assetUrl(t, 'counterToken')}" class="dim" alt="" />
                <img src="\${assetUrl(t, 'counterToken')}" class="dim" alt="" />
              </div>
            </div>
            <div class="speech-bubble">\${speechByMode[stageMode]}</div>
            <p class="question-text">Which number is equal to 2 tens and 4 ones?</p>
            <div class="choices">
              <button class="choice-btn" type="button">14</button>
              <button class="choice-btn primary" type="button">24</button>
              <button class="choice-btn" type="button">42</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>2. Today Screen Card Banner Preview (800×240)</h2>
      <div class="banner-card">
        <div class="banner-art" style="background-image: url('\${assetUrl(t, 'cardBanner')}')">
          <div class="banner-title-box">
            <strong>Math · Place Value Mission</strong>
            <span>Theme: \${t.title}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>3. Transparent Character Poses &amp; Crisp Theme SVGs (Checkerboard Check)</h2>
      <div class="checker-grid">
        \${['guideIdle', 'guideEncourage', 'guideCelebrate', 'badge', 'counterToken'].map(k => \`
          <div class="asset-tile">
            <div class="checker">
              <img src="\${assetUrl(t, k)}" alt="\${t.assets[k].alt}" />
            </div>
            <div class="asset-caption">
              <strong>\${k}</strong>
              <span>\${(t.assets[k].bytes / 1024).toFixed(1)} KB · \${t.assets[k].width}×\${t.assets[k].height}</span><br />
              <code>\${t.assets[k].path}</code>
            </div>
          </div>
        \`).join('')}
      </div>
    </section>

    <section class="panel">
      <h2>4. Theme-Matched Shared Interactive SVGs (Live CSS Token Binding)</h2>
      <p style="margin-top:0;color:#475569;font-size:0.9rem;">
        These shared SVGs inherit <code>--theme-primary</code>, <code>--theme-secondary</code>, <code>--theme-accent</code>, and <code>--theme-text</code> live when inlined, with no fixed element <code>id</code>s.
      </p>
      \${hasBaseTen ? \`
        <div class="scale-strip" aria-label="Base-ten true 1:10:100 scale check">
          <span class="scale-strip-label">Base-10 true 1:10:100 scale (20px unit):</span>
          \${baseTenMap['math-base-ten-flat'].svgMarkup}
          \${baseTenMap['math-base-ten-rod'].svgMarkup}
          \${baseTenMap['math-base-ten-unit'].svgMarkup}
        </div>
      \` : ''}
      <div class="svg-grid">
        \${DATA.sharedSvgs.map(s => \`
          <div class="svg-card">
            <div class="svg-preview">\${s.svgMarkup}</div>
            <div>
              <strong>\${s.label}</strong><br />
              <span style="font-size:0.78rem;color:#475569;">\${s.subject} · \${s.width}×\${s.height} · \${(s.bytes / 1024).toFixed(1)} KB</span>
            </div>
          </div>
        \`).join('')}
      </div>
    </section>

    <section class="panel">
      <h2>5. Accessible Palette, Wording Templates &amp; Content-Hash Manifest</h2>
      <div class="swatches" style="margin-bottom:16px;">
        \${Object.entries(t.palette).map(([k, v]) => \`
          <div class="swatch">
            <div class="swatch-color" style="background:\${v}"></div>
            <strong>\${k}</strong><br /><code>\${v}</code>
          </div>
        \`).join('')}
      </div>
      \${t.culturalNotes ? \`<p><strong>Cultural / Historical Notes:</strong> \${t.culturalNotes}</p>\` : ''}
      <table>
        <thead><tr><th>Asset Key</th><th>File</th><th>Dimensions</th><th>Size</th><th>SHA-256</th></tr></thead>
        <tbody>
          \${Object.entries(t.assets).map(([k, a]) => \`
            <tr>
              <td><strong>\${k}</strong></td>
              <td><code>\${a.path}</code></td>
              <td>\${a.width}×\${a.height}</td>
              <td>\${(a.bytes / 1024).toFixed(1)} KB</td>
              <td><code>\${a.sha256.slice(0, 16)}…</code></td>
            </tr>
          \`).join('')}
        </tbody>
      </table>
    </section>
  \`;

  app.querySelectorAll('.stage-toolbar button').forEach(b => {
    b.addEventListener('click', () => {
      stageMode = b.dataset.mode;
      render();
    });
  });
}

render();
</script>
</body>
</html>
`;

fs.writeFileSync(OUT_FILE, html, 'utf8');
console.log('Built ' + path.relative(ROOT, OUT_FILE) + ' (' + (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB)');
