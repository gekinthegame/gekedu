// Unit tests for tools/lib/verify-scene-pictures.mjs (SPEC §3.6 VP1–VP13 + #5242 hardening).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  verifyScenePicturePack,
  verifyAllScenePicturePacks,
  classifyPairsInText,
  vp11Footprint,
} from '../../tools/lib/verify-scene-pictures.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PACK_DIR = path.join(ROOT, 'assets', 'scene-pictures', '2-ela-fern-bend-guide', 'v1');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

const FULL_W_GRAPH = 'Bats in the Cave: May, 6. June, 4. July, 9. July had the most, and June the fewest.';
const FULL_W_PAGE_LINE_9 = 'Graph: Otters Seen Each Day. Monday, 2. Tuesday, 4. Wednesday, 1.';

function copyPackToTemp(packId = '2-ela-fern-bend-guide', ver = 'v1') {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-vp-'));
  const target = path.join(base, packId, ver);
  fs.mkdirSync(target, { recursive: true });
  for (const name of fs.readdirSync(PACK_DIR)) {
    fs.copyFileSync(path.join(PACK_DIR, name), path.join(target, name));
  }
  return { base, target };
}

function writeManifest(dir, m, syncKeys = []) {
  for (const key of syncKeys) {
    const p = m.pictures[key];
    const buf = fs.readFileSync(path.join(dir, `${key}.${p.type}`));
    p.bytes = buf.length;
    p.sha256 = sha256(buf);
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n', 'utf8');
}

function withTempPack(fn, packId, ver) {
  const { base, target } = copyPackToTemp(packId, ver);
  try {
    return fn(target, base);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
}

test('real pack 2-ela-fern-bend-guide@v1 passes VP1–VP13 cleanly and matches reviewed graph table', () => {
  const res = verifyScenePicturePack(PACK_DIR);
  assert.deepEqual(res.errors, []);
  assert.equal(res.packId, '2-ela-fern-bend-guide');
  assert.equal(res.version, 1);
  assert.equal(res.fileCount, 22);
  assert.equal(res.totalBytes, 398843);

  const m = JSON.parse(fs.readFileSync(path.join(PACK_DIR, 'manifest.json'), 'utf8'));
  assert.equal('revises' in m, false);
  for (const p of Object.values(m.pictures)) assert.equal('path' in p, false);

  assert.deepEqual(m.pictures.trips.data, { unit: 'trips', pairs: [['Grass', 4], ['Moss', 2], ['Bark', 3]] });
  assert.deepEqual(m.pictures['bat-graph'].data, { unit: 'bats', pairs: [['May', 6], ['June', 4], ['July', 9]] });
  assert.deepEqual(m.pictures['otter-graph'].data, { unit: 'otters', pairs: [['Monday', 2], ['Tuesday', 4], ['Wednesday', 1]] });
  assert.equal(classifyPairsInText(FULL_W_GRAPH, m.pictures['bat-graph'].data.pairs).mode, 'complete');
  assert.equal(classifyPairsInText(FULL_W_PAGE_LINE_9, m.pictures['otter-graph'].data.pairs).mode, 'complete');
  assert.equal(classifyPairsInText(m.pictures.trips.alt, m.pictures.trips.data.pairs).mode, 'complete');
  assert.equal(classifyPairsInText(m.pictures['bat-graph'].alt, m.pictures['bat-graph'].data.pairs).mode, 'scale-only');
  assert.equal(classifyPairsInText(m.pictures['otter-graph'].alt, m.pictures['otter-graph'].data.pairs).mode, 'scale-only');
});

test('VP1: rejects bad schema, folder/id/version mismatch, mutable status, and 7-digit version folders', () => {
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.schema = 2;
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP1 schema')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.reviewStatus = 'approved';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('mutable')));
  });
  withTempPack((dir, base) => {
    assert.ok(verifyAllScenePicturePacks(base).errors.some((e) => e.includes('VP1 invalid version folder')));
  }, '2-ela-fern-bend-guide', 'v1234567');
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.packId = '2-other-pack';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('does not match folder')));
  });
});

test('VP2 & VP3: rejects bad SHA-256, wrong byte count, extra file, subdirectory, and symlink', () => {
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.paths.sha256 = 'a'.repeat(64);
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP2 paths sha256')));
  });
  withTempPack((dir) => {
    fs.writeFileSync(path.join(dir, 'extra.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4"/>');
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP3 unindexed')));
  });
  withTempPack((dir) => {
    fs.mkdirSync(path.join(dir, 'nested'));
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP3 subdirectory')));
  });
  withTempPack((dir) => {
    fs.symlinkSync(path.join(dir, 'basket.svg'), path.join(dir, 'link.svg'));
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP3 symbolic link')));
  });
});

test('VP4, VP5 & VP6: rejects mismatched mimeType, wrong dims, and too-short alt', () => {
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.paths.mimeType = 'image/webp';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 paths mimeType')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bird-perch'].width = 800;
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP5 bird-perch WebP size')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.basket.alt = 'ok';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP6 basket alt')));
  });
});

test('VP7, VP8 & VP9: rejects <script>, <style>, <image>, on*, javascript:, external URL, and >200KB file', () => {
  for (const snippet of [
    '<script>alert(1)</script>',
    '<style>text{fill:red}</style>',
    '<image href="x.png"/>',
    '<rect width="1" height="1" onclick="x()"/>',
    '<a href="javascript:alert(1)"/>',
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'basket.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `${snippet}</svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['basket']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP7')), `expected VP7 for ${snippet}`);
    });
  }
  withTempPack((dir) => {
    const f = path.join(dir, 'basket.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<title>https://evil.example/a</title></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['basket']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8')));
  });
  withTempPack((dir) => {
    const f = path.join(dir, 'basket.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `<!-- ${'x'.repeat(205000)} --></svg>`));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['basket']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP9 basket exceeds')));
  });
});

test('VP10: rejects missing/mismatched family withheld block and leaked withheld word', () => {
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    delete m.pictures['perch-line'].withheld;
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP10 perch-line withheld block')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bird-perch'].alt += ' It is a wren.';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP10 bird-perch alt leaks')));
  });
});

test('VP11 (#5242 tightened): width-based square, <=1e-9 bounds, shallow 0.939, 1.00005, lone anchor, tall pass/fail', () => {
  assert.deepEqual(vp11Footprint({ x: 0.5, y: 0.5 }, 0, 1024, 768), [0.44, 0.42, 0.12, 0.16]);
  // Shallow overflow 0.939 -> bottom 1.019
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bird-perch'].anchors.arch.y = 0.939;
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP11 bird-perch anchor "arch"') && e.includes('leaves picture')));
  });
  // Tight upper bound 1.00005 must FAIL (no 0.0001 slop!)
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bird-perch'].evidence[0] = [0.22, 0.24, 0.78005, 0.22];
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP11 bird-perch evidence[0] out of [0,1]')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bird-perch'].anchors.arch.y = 0.92005; // 0.92005 + 0.08 = 1.00005
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('leaves picture')));
  });
  // Tall picture (320x520, halfH=0.036923): synthetic y=0.955 passes, y=0.97 fails
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.trips.evidence = [[0, 0, 1, 0.80]];
    m.pictures.trips.anchors = { a: { x: 0.2, y: 0.955, slots: 1 }, b: { x: 0.8, y: 0.955, slots: 1 } };
    writeManifest(dir, m);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.trips.anchors.scale.y = 0.97;
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP11 trips anchor "scale"') && e.includes('leaves picture')));
  });
  // Lone anchor refused
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.trips.anchors = { only: { x: 0.5, y: 0.5, slots: 1 } };
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('lone anchor')));
  });
});

test('VP12: rejects sub-5.6% font size and transformed tspan shrink', () => {
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('font-size="18"', 'font-size="15"'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP12 paths')));
  });
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<g transform="scale(0.5)"><text x="10" y="10" font-size="24"><tspan>tiny</tspan></text></g></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP12 paths')));
  });
});

test('VP13 (#5242 hardened): rejects decimals, lowercase extras, compact "=" duplicates, multiline "or 9.", and print partner drift', () => {
  const batPairs = [['May', 6], ['June', 4], ['July', 9]];
  assert.equal(classifyPairsInText(FULL_W_GRAPH, batPairs).ok, true);
  for (const [name, badText] of [
    ['decimal value May, 6.5.', 'Bats in the Cave: May, 6.5. June, 4. July, 9.'],
    ['lowercase extra august, 2.', 'Bats in the Cave: May, 6. June, 4. July, 9. august, 2.'],
    ['compact duplicate June=4.', 'Bats in the Cave: May, 6. June, 4. June=4. July, 9.'],
    ['multiline ambiguity before or 9.', 'Bats in the Cave: May, 6. June, 4\nor 9. July, 9.'],
    ['newline after sentence before or 9.', 'Bats in the Cave: May, 6. June, 4.\nor 9. July, 9.'],
    ['June 9 or 4 / July 4 or 9', 'Bats in the Cave: May, 6. June, 9 or 4. July, 4 or 9.'],
    ['swapped June/July w/ commentary', 'Bats in the Cave: May, 6. June, 9. July, 4. July had the most, and June the fewest.'],
    ['reordered May/July/June', 'Bats in the Cave: May, 6. July, 9. June, 4.'],
    ['missing July', 'Bats in the Cave: May, 6. June, 4.'],
  ]) {
    const r = classifyPairsInText(badText, batPairs);
    assert.equal(r.ok, false, `expected VP13 reject for [${name}], got ${JSON.stringify(r)}`);
  }

  // Print partner drift: swapped pairs & unit mismatch
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['bat-graph-print'].data.pairs = [['May', 6], ['June', 9], ['July', 4]];
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP13 bat-graph-print pairs differ')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['trips-print'].data.unit = 'kilograms';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP13 trips-print unit')));
  });
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures['trips-print'].alt = 'Horizontal block graph titled Trips to the arch starting at 0 up to 4.';
    writeManifest(dir, m);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP13 trips-print alt/mode')));
  });
});
