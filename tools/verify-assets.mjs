#!/usr/bin/env node
/**
 * Standalone verifier for GEK Education themed assets and shared SVGs.
 * Aligns with docs/CONTRACTS.md (sections 1 & 3):
 * - Schema version 1 and integer kit/pack version matching folder v<version>
 * - No mutable status fields (reviewStatus / audioStatus) inside immutable hashed manifests
 * - Required celebration.motion + celebration.reducedMotion (resolving to an existing kit file)
 * - Manifest file existence, dimensions/bytes, and SHA-256 content hashes
 * - No unindexed files in versioned kit directories and no external http(s) URLs
 * - Alt text on all visual assets
 * - WCAG AA contrast ratios on palette tokens
 * - Non-empty culturalNotes + sources on history/world-culture kits (sources array required on all)
 * - No fixed id="" attributes in inlineable theme-matched shared SVGs
 * - Base-ten shared SVGs use one shared unit size across unit (1x1), rod (1x10), and flat (10x10)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { verifyAllScenePicturePacks } from './lib/verify-scene-pictures.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const MAX_KIT_BYTES = 1024 * 1024; // 1 MB hard ceiling per kit (target ~200-450 KB)

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return { hash: crypto.createHash('sha256').update(buf).digest('hex'), bytes: buf.length };
}

function hexToRgb(hex) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relLuminance([r, g, b]) {
  const s = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}

function contrastRatio(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return 0;
  const l1 = relLuminance(a);
  const l2 = relLuminance(b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

function listFilesRecursive(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursive(full));
    else if (!entry.name.startsWith('.')) out.push(full);
  }
  return out;
}

function checkNoExternalUrls(text, label) {
  // Allow standard SVG XML namespaces (http://www.w3.org/...)
  const cleaned = text.replace(/https?:\/\/www\.w3\.org\/[^\s"'<>]*/g, '');
  if (/https?:\/\//i.test(cleaned)) {
    fail(`${label}: contains external http(s) URL`);
  }
}

function parseFirstRect(svgText) {
  const m = /<rect\b[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"/i.exec(svgText);
  if (!m) return null;
  return { width: Number(m[1]), height: Number(m[2]) };
}

function verifyThemeKit(kitDir) {
  const manifestPath = path.join(kitDir, 'theme.json');
  const relKit = path.relative(ROOT, kitDir);
  const folderName = path.basename(kitDir);
  if (!fs.existsSync(manifestPath)) {
    fail(`${relKit}: missing theme.json`);
    return;
  }

  const raw = fs.readFileSync(manifestPath, 'utf8');
  checkNoExternalUrls(raw, `${relKit}/theme.json`);
  const data = JSON.parse(raw);

  // Contract schema & version checks
  if (data.schema !== 1) {
    fail(`${relKit}: schema must be integer 1 (got ${JSON.stringify(data.schema)})`);
  }
  if (!Number.isInteger(data.version) || data.version < 1) {
    fail(`${relKit}: version must be a positive integer (got ${JSON.stringify(data.version)})`);
  } else if (folderName !== `v${data.version}`) {
    fail(`${relKit}: folder "${folderName}" does not match version ${data.version} (expected "v${data.version}")`);
  }

  // Mutable status must NEVER live in immutable hashed manifests
  if ('reviewStatus' in data) {
    fail(`${relKit}: theme.json must not contain mutable "reviewStatus" (status lives in the server database)`);
  }
  if ('audioStatus' in data) {
    fail(`${relKit}: theme.json must not contain mutable "audioStatus" (use audio: {} and bump version when adding audio)`);
  }
  if (!data.audio || typeof data.audio !== 'object' || Array.isArray(data.audio)) {
    fail(`${relKit}: theme.json requires an "audio" object`);
  }

  // Celebration & reduced-motion declaration
  if (!data.celebration || typeof data.celebration.motion !== 'string' || !data.celebration.motion.trim()) {
    fail(`${relKit}: missing celebration.motion`);
  }
  if (!data.celebration || typeof data.celebration.reducedMotion !== 'string' || !data.celebration.reducedMotion.trim()) {
    fail(`${relKit}: missing celebration.reducedMotion`);
  } else {
    const rmPath = path.resolve(kitDir, data.celebration.reducedMotion);
    if (!fs.existsSync(rmPath)) {
      fail(`${relKit}: celebration.reducedMotion file "${data.celebration.reducedMotion}" does not exist`);
    }
  }

  // Sources & provenance checks
  if (!Array.isArray(data.sources)) {
    fail(`${relKit}: theme.json requires a "sources" array`);
  }
  if (!data.provenance || data.provenance.licensedIp !== false) {
    fail(`${relKit}: provenance.licensedIp must be false`);
  }
  if (data.category === 'history' || data.category === 'world-culture') {
    if (data.requiresAccuracyReview !== true) {
      fail(`${relKit}: history/world-culture kit must set requiresAccuracyReview: true`);
    }
    if (!data.culturalNotes || !Array.isArray(data.sources) || data.sources.length === 0) {
      fail(`${relKit}: history/world-culture kit requires non-empty culturalNotes and sources`);
    }
  }

  // Palette WCAG AA contrast checks
  const p = data.palette || {};
  const surface = p['--theme-surface'];
  const textPrimary = p['--theme-text'];
  const textMuted = p['--theme-text-muted'];
  const primary = p['--theme-primary'];
  const secondary = p['--theme-secondary'];
  const checks = [
    ['text on surface', textPrimary, surface, 4.5],
    ['muted text on surface', textMuted, surface, 4.5],
    ['primary on surface', primary, surface, 4.5],
    ['secondary on surface', secondary, surface, 4.5],
    ['white on primary', '#FFFFFF', primary, 4.5],
  ];
  for (const [name, fg, bg, minRatio] of checks) {
    const ratio = contrastRatio(fg, bg);
    if (ratio < minRatio) {
      fail(`${relKit}: contrast "${name}" (${fg} on ${bg}) is ${ratio.toFixed(2)}:1, needs >= ${minRatio}:1`);
    }
  }

  // Required neutral mastery copy
  if (!data.copy || !data.copy.masteryNeutralAck) {
    fail(`${relKit}: missing copy.masteryNeutralAck`);
  }

  // Asset files + SHA-256 verification
  const expectedKeys = [
    'backdrop',
    'cardBanner',
    'guideIdle',
    'guideEncourage',
    'guideCelebrate',
    'badge',
    'counterToken',
  ];
  const indexedPaths = new Set([path.resolve(manifestPath)]);
  let kitBytes = 0;

  for (const key of expectedKeys) {
    const entry = data.assets?.[key];
    if (!entry) {
      fail(`${relKit}: missing required asset entry "${key}"`);
      continue;
    }
    const filePath = path.resolve(kitDir, entry.path);
    indexedPaths.add(filePath);
    if (!fs.existsSync(filePath)) {
      fail(`${relKit}: asset "${key}" missing file ${entry.path}`);
      continue;
    }
    if (!entry.alt || entry.alt.trim().length < 5) {
      fail(`${relKit}: asset "${key}" missing descriptive alt text`);
    }
    const actual = sha256File(filePath);
    kitBytes += actual.bytes;
    if (actual.hash !== entry.sha256) {
      fail(`${relKit}: SHA-256 mismatch for ${entry.path} (expected ${entry.sha256}, got ${actual.hash})`);
    }
    if (actual.bytes !== entry.bytes) {
      fail(`${relKit}: byte count mismatch for ${entry.path} (expected ${entry.bytes}, got ${actual.bytes})`);
    }
    if (entry.path.endsWith('.svg')) {
      checkNoExternalUrls(fs.readFileSync(filePath, 'utf8'), `${relKit}/${entry.path}`);
    }
  }

  if (kitBytes > MAX_KIT_BYTES) {
    warn(`${relKit}: kit asset bytes (${(kitBytes / 1024).toFixed(1)} KB) exceeds 1 MB soft cap`);
  }

  // Check for unindexed files
  for (const file of listFilesRecursive(kitDir)) {
    if (!indexedPaths.has(path.resolve(file))) {
      fail(`${relKit}: unindexed extra file ${path.relative(kitDir, file)}`);
    }
  }

  console.log(`  OK kit ${data.themeId}@v${data.version} — ${(kitBytes / 1024).toFixed(1)} KB (${expectedKeys.length} visual assets)`);
}

function verifySharedManifest(sharedDir) {
  const manifestPath = path.join(sharedDir, 'manifest.json');
  const relDir = path.relative(ROOT, sharedDir);
  const folderName = path.basename(sharedDir);
  if (!fs.existsSync(manifestPath)) {
    fail(`${relDir}: missing manifest.json`);
    return;
  }
  const raw = fs.readFileSync(manifestPath, 'utf8');
  checkNoExternalUrls(raw, `${relDir}/manifest.json`);
  const data = JSON.parse(raw);

  if (data.schema !== 1) {
    fail(`${relDir}: schema must be integer 1 (got ${JSON.stringify(data.schema)})`);
  }
  if (!Number.isInteger(data.version) || data.version < 1) {
    fail(`${relDir}: version must be a positive integer (got ${JSON.stringify(data.version)})`);
  } else if (folderName !== `v${data.version}`) {
    fail(`${relDir}: folder "${folderName}" does not match version ${data.version}`);
  }
  if ('reviewStatus' in data || 'audioStatus' in data) {
    fail(`${relDir}: manifest.json must not contain mutable status fields (reviewStatus / audioStatus)`);
  }

  const indexedPaths = new Set([path.resolve(manifestPath)]);
  const svgCache = {};
  let totalBytes = 0;

  for (const [id, entry] of Object.entries(data.assets || {})) {
    const filePath = path.resolve(sharedDir, entry.path);
    indexedPaths.add(filePath);
    if (!fs.existsSync(filePath)) {
      fail(`${relDir}: missing shared asset "${id}" (${entry.path})`);
      continue;
    }
    if (!entry.alt || entry.alt.trim().length < 5) {
      fail(`${relDir}: shared asset "${id}" missing descriptive alt text`);
    }
    const actual = sha256File(filePath);
    totalBytes += actual.bytes;
    if (actual.hash !== entry.sha256) {
      fail(`${relDir}: SHA-256 mismatch for ${entry.path}`);
    }
    if (actual.bytes !== entry.bytes) {
      fail(`${relDir}: byte count mismatch for ${entry.path}`);
    }
    if (entry.path.endsWith('.svg')) {
      const svgText = fs.readFileSync(filePath, 'utf8');
      svgCache[id] = svgText;
      checkNoExternalUrls(svgText, `${relDir}/${entry.path}`);
      if (entry.themeMatched && !svgText.includes('var(--theme-')) {
        fail(`${relDir}: themeMatched SVG "${id}" does not bind any --theme-* CSS custom property`);
      }
      if (/\bid\s*=\s*["']/.test(svgText)) {
        fail(`${relDir}: inlineable shared SVG "${id}" (${entry.path}) contains fixed id= attribute (use classes or data-* attributes instead)`);
      }
    }
  }

  // Verify base-ten place-value proportions share one exact unit size
  if (svgCache['math-base-ten-unit'] && svgCache['math-base-ten-rod'] && svgCache['math-base-ten-flat']) {
    const u = parseFirstRect(svgCache['math-base-ten-unit']);
    const r = parseFirstRect(svgCache['math-base-ten-rod']);
    const f = parseFirstRect(svgCache['math-base-ten-flat']);
    if (!u || !r || !f) {
      fail(`${relDir}: could not parse outer rect geometry of base-ten SVGs`);
    } else {
      if (u.width !== u.height) {
        fail(`${relDir}: base-ten-unit body must be square (got ${u.width}x${u.height})`);
      }
      if (r.width !== u.width || r.height !== u.height * 10) {
        fail(`${relDir}: base-ten-rod body (${r.width}x${r.height}) must be exactly 1x10 units (${u.width}x${u.height * 10})`);
      }
      if (f.width !== u.width * 10 || f.height !== u.height * 10) {
        fail(`${relDir}: base-ten-flat body (${f.width}x${f.height}) must be exactly 10x10 units (${u.width * 10}x${u.height * 10})`);
      }
    }
  }

  // Verify fraction bars share identical inner bar dimensions
  const fracIds = ['math-fraction-whole', 'math-fraction-halves', 'math-fraction-thirds', 'math-fraction-fourths'];
  if (fracIds.every((id) => svgCache[id])) {
    const rects = fracIds.map((id) => ({ id, rect: parseFirstRect(svgCache[id]) }));
    const base = rects[0].rect;
    for (const { id, rect } of rects) {
      if (!rect || !base || rect.width !== base.width || rect.height !== base.height) {
        fail(`${relDir}: fraction bar "${id}" body dimensions must match whole bar (${base?.width}x${base?.height})`);
      }
    }
  }

  for (const file of listFilesRecursive(sharedDir)) {
    if (!indexedPaths.has(path.resolve(file))) {
      fail(`${relDir}: unindexed extra file ${path.relative(sharedDir, file)}`);
    }
  }

  console.log(`  OK shared@v${data.version} — ${(totalBytes / 1024).toFixed(1)} KB (${Object.keys(data.assets || {}).length} SVGs)`);
}

// Run verification
console.log('Verifying GEK Education assets...');

const themesRoot = path.join(ASSETS_DIR, 'themes');
if (fs.existsSync(themesRoot)) {
  for (const themeId of fs.readdirSync(themesRoot).sort()) {
    const themePath = path.join(themesRoot, themeId);
    if (!fs.statSync(themePath).isDirectory()) continue;
    for (const ver of fs.readdirSync(themePath).sort()) {
      const verPath = path.join(themePath, ver);
      if (fs.statSync(verPath).isDirectory()) {
        verifyThemeKit(verPath);
      }
    }
  }
}

const sharedRoot = path.join(ASSETS_DIR, 'shared');
if (fs.existsSync(sharedRoot)) {
  for (const ver of fs.readdirSync(sharedRoot).sort()) {
    const verPath = path.join(sharedRoot, ver);
    if (fs.statSync(verPath).isDirectory()) {
      verifySharedManifest(verPath);
    }
  }
}

const scenePacksRoot = path.join(ASSETS_DIR, 'scene-pictures');
if (fs.existsSync(scenePacksRoot)) {
  const { errors: packErrors, packs } = verifyAllScenePicturePacks(scenePacksRoot, { repoRoot: ROOT });
  for (const e of packErrors) fail(e);
  for (const p of packs) {
    if (!packErrors.some((e) => e.includes(`${p.packId}/v${p.version}`))) {
      console.log(`  OK pack ${p.packId}@v${p.version} — ${(p.totalBytes / 1024).toFixed(1)} KB (${p.fileCount} visual assets)`);
    }
  }
}

const cataloguePath = path.join(ASSETS_DIR, 'catalogue.json');
if (fs.existsSync(cataloguePath)) {
  const catRaw = fs.readFileSync(cataloguePath, 'utf8');
  checkNoExternalUrls(catRaw, 'assets/catalogue.json');
  const cat = JSON.parse(catRaw);
  if (cat.schema !== 1) {
    fail(`assets/catalogue.json: schema must be integer 1 (got ${JSON.stringify(cat.schema)})`);
  }
  console.log('  OK assets/catalogue.json');
} else {
  fail('assets/catalogue.json: missing');
}

if (warnings.length) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log(`  WARN: ${w}`);
}

if (errors.length) {
  console.error('\nVerification FAILED:');
  for (const e of errors) console.error(`  ERROR: ${e}`);
  process.exit(1);
}

console.log('\nAll asset verification checks PASSED.');
