// Unit tests for tools/lib/verify-scene-pictures.mjs (SPEC §3.6 VP1–VP13 + #5242 hardening).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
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

test('S1-1 (#5253): VP13 empty/blank/malformed pairs fail fast in both partner directions; rejects 4½, 4x, "For pine, 2.", and "Grass has only 1 block."', { timeout: 2000 }, () => {
  // Direct classifier guards
  for (const badPairs of [null, undefined, [], [['', 1]], [['  ', 2]], [['May']], [['May', NaN]], [['May', '6']]]) {
    const r = classifyPairsInText('May, 6.', badPairs);
    assert.equal(r.ok, false);
    assert.equal(r.mode, 'invalid');
  }
  // Empty/malformed pairs on screen partner AND on print partner (must return normal VP13 error quickly)
  for (const key of ['trips', 'trips-print']) {
    for (const badPairs of [[], [['', 1]], [['Grass']]]) {
      withTempPack((dir) => {
        const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
        m.pictures[key].data.pairs = badPairs;
        writeManifest(dir, m);
        const errs = verifyScenePicturePack(dir).errors;
        assert.ok(errs.some((e) => e.includes('VP13')), `${key} ${JSON.stringify(badPairs)} -> ${JSON.stringify(errs)}`);
      });
    }
  }
  // Partial numeric tokens, extra data, and competing numeric interpretation
  const tripPairs = [['Grass', 4], ['Moss', 2], ['Bark', 3]];
  for (const [name, badText] of [
    ['fraction suffix 4½', 'Trips to the arch. Grass has 4½ blocks, Moss has 2 blocks, and Bark has 3 blocks.'],
    ['letter suffix 4x', 'Trips to the arch. Grass has 4x blocks, Moss has 2 blocks, and Bark has 3 blocks.'],
    ['extra after preposition', 'Trips to the arch. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks. For pine, 2.'],
    ['second value with modifier', 'Trips to the arch. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks. Grass has only 1 block.'],
  ]) {
    const r = classifyPairsInText(badText, tripPairs);
    assert.equal(r.ok, false, `expected reject for [${name}], got ${JSON.stringify(r)}`);
  }
});

test('S1-2 (#5253): VP12 catches inline CSS transform scale, font shorthand, last font-size decl, and exact 17.92/17.91 boundary', () => {
  for (const [name, snippet] of [
    ['group inline style transform scale(0.5)', '<g style="transform: scale(0.5)"><text x="10" y="10" font-size="24">Sample</text></g>'],
    ['inline font shorthand 10px over attr 24', '<text x="10" y="10" font-size="24" style="font: 10px sans-serif">Sample</text>'],
    ['two inline font-size declarations ending 10px', '<text x="10" y="10" style="font-size: 24px; font-size: 10px">Sample</text>'],
    ['below threshold 17.91 on 320', '<text x="10" y="10" font-size="17.91">Sample</text>'],
    ['indeterminate em unit', '<text x="10" y="10" font-size="2em">Sample</text>'],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `${snippet}</svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['paths']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP12 paths')), `expected VP12 for [${name}]`);
    });
  }
  // Exact threshold 17.92 on 320 passes
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<text x="10" y="10" font-size="17.92">Sample</text></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
});

test('S1-3 (#5253): VP8 catches relative href/xlink:href file refs, allows #fragment & xmlns, and allows prose "Data:"', () => {
  for (const [name, snippet] of [
    ['relative href', '<use href="palette.svg#patch"/>'],
    ['relative xlink:href', '<use xlink:href="palette.svg#patch"/>'],
    ['relative url() fill', '<rect width="4" height="4" fill="url(palette.svg#patch)"/>'],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `${snippet}</svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['paths']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 paths')), `expected VP8 for [${name}]`);
    });
  }
  // Same-document #fragment and prose containing "Data:" pass cleanly
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<use href="#paths-title"/></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.paths.alt = 'Data: count the stops on the map.';
    writeManifest(dir, m, ['paths']);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
});

test('S1-4 (#5253): VP3 catches hidden dot-files; VP4 catches truncated header-only WebP and concatenated SVG roots', () => {
  withTempPack((dir) => {
    fs.writeFileSync(path.join(dir, '.second-map.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4"/>');
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP3 unindexed extra file: .second-map.svg')));
  });
  withTempPack((dir) => {
    const f = path.join(dir, 'bird-perch.webp');
    const full = fs.readFileSync(f);
    fs.writeFileSync(f, full.subarray(0, 30));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['bird-perch']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 bird-perch invalid WebP')));
  });
  withTempPack((dir) => {
    const f = path.join(dir, 'icon-map.svg');
    const single = fs.readFileSync(f, 'utf8');
    fs.writeFileSync(f, `${single}\n${single}`);
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['icon-map']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 icon-map must contain exactly one <svg>')));
  });
});

test('S1-1 v3 (#5267): VP13 rejects spaced unicode fraction, parenthesized extra/competing count, and signed negative count', () => {
  const tripPairs = [['Grass', 4], ['Moss', 2], ['Bark', 3]];
  for (const [name, badText] of [
    ['spaced unicode fraction 4 ½', 'Trips to the arch. Grass has 4 ½ blocks, Moss has 2 blocks, and Bark has 3 blocks.'],
    ['parenthesized extra pair', 'Trips to the arch. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks. (Pine, 2.)'],
    ['parenthesized competing count', 'Trips to the arch. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks. Grass (1 block).'],
    ['signed negative competing count', 'Trips to the arch. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks. Grass, -1.'],
  ]) {
    const r = classifyPairsInText(badText, tripPairs);
    assert.equal(r.ok, false, `expected reject for [${name}], got ${JSON.stringify(r)}`);
  }
  // Real complete trips alt & full w-graph remain clean
  const realTrips = 'A horizontal block graph titled Trips to the arch. Bottom scale ticks 0 to 4, 1 block equals 1 trip. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks.';
  assert.equal(classifyPairsInText(realTrips, tripPairs).ok, true);
  assert.equal(classifyPairsInText(FULL_W_GRAPH, [['May', 6], ['June', 4], ['July', 9]]).ok, true);
});

test('S1-2 v3 (#5267): VP12 respects !important priority and CSS Fonts 4 numeric font-weight range (1..1000)', () => {
  for (const [name, snippet] of [
    ['font-size:10px!important followed by font-size:24px', '<text x="10" y="10" style="font-size:10px!important;font-size:24px">Test</text>'],
    ['parent transform:scale(.5)!important followed by scale(1)', '<g style="transform:scale(.5)!important;transform:scale(1)"><text x="10" y="10" font-size="24">Test</text></g>'],
    ['font shorthand with numeric weight 550 and 10px size', '<text x="10" y="10" style="font:550 10px sans-serif">Test</text>'],
    ['font shorthand with weight 1000 and 13pt (17.33px) size', '<text x="10" y="10" style="font:1000 13pt sans-serif">Test</text>'],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `${snippet}</svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['paths']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP12 paths')), `expected VP12 for [${name}]`);
    });
  }
  // Valid font:550 18px sans-serif passes (weight 550, size 18px = 5.625%)
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<text x="10" y="10" style="font:550 18px sans-serif">Test</text></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
});

test('S1-3 v3 (#5267): VP8 rejects xml:base outside doc, relative paths and mailto: in manifest text; keeps prose "Data:" valid', () => {
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<g xml:base="palette.svg"><use href="#swatch"/></g></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 paths') && e.includes('xml:base')));
  });
  for (const [name, alt] of [
    ['relative path in manifest', 'Use the map at ../other.svg#town.'],
    ['mailto in manifest', 'Write to mailto:test@example.invalid.'],
  ]) {
    withTempPack((dir) => {
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      m.pictures.paths.alt = alt;
      writeManifest(dir, m);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 external URLs in manifest.json')), `expected VP8 for [${name}]`);
    });
  }
  withTempPack((dir) => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    m.pictures.paths.alt = 'Data: count three stops.';
    writeManifest(dir, m);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
});

test('S1-4 v3 (#5267): VP4 rejects repeated attr, bare attr, unescaped "&", and length-matched truncated 32B/64B WebPs', () => {
  for (const [name, mutate] of [
    ['repeated width attribute', (s) => s.replace('width="128"', 'width="128" width="128"')],
    ['bare attribute', (s) => s.replace('<svg ', '<svg broken ')],
    ['unescaped ampersand in title', (s) => s.replace('</svg>', '<title>Map & Trail</title></svg>')],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'icon-map.svg');
      fs.writeFileSync(f, mutate(fs.readFileSync(f, 'utf8')));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['icon-map']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 icon-map invalid XML')), `expected VP4 XML error for [${name}]`);
    });
  }
  for (const len of [32, 64]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'bird-perch.webp');
      const truncated = Buffer.from(fs.readFileSync(f).subarray(0, len));
      truncated.writeUInt32LE(len - 8, 4);
      truncated.writeUInt32LE(len - 20, 16);
      fs.writeFileSync(f, truncated);
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['bird-perch']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 bird-perch invalid WebP')), `expected VP4 WebP error for ${len}B`);
    });
  }
});

test('S1-1 v4 (#5285): VP13 rejects Grass count:/value: and spaced Unicode minus "− 1"; keeps valid trips and interpretation', () => {
  const trips = [['Grass', 4], ['Moss', 2], ['Bark', 3]];
  const base = 'A horizontal block graph titled Trips to the arch. Bottom scale ticks 0 to 4, 1 block equals 1 trip. Grass has 4 blocks, Moss has 2 blocks, and Bark has 3 blocks.';
  for (const [name, text] of [
    ['Grass count: 1.', `${base} Grass count: 1.`],
    ['Grass value: 1.', `${base} Grass value: 1.`],
    ['Grass, − 1. (spaced U+2212)', `${base} Grass, \u2212 1.`],
    ['Pine count: 2.', `${base} Pine count: 2.`],
    ['Pine value: 2.', `${base} Pine value: 2.`],
    ['Grass has + 4 blocks', base.replace('4 blocks', '+ 4 blocks')],
  ]) {
    const res = classifyPairsInText(text, trips);
    assert.equal(res.ok, false, `expected reject for [${name}], got ${JSON.stringify(res)}`);
  }
  // Paired CLI/pack check on both trips and trips-print
  for (const suffix of [' Grass count: 1.', ' Grass value: 1.', ' Grass, \u2212 1.']) {
    withTempPack((dir) => {
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      m.pictures.trips.alt = `${base}${suffix}`;
      m.pictures['trips-print'].alt = `${base}${suffix}`;
      writeManifest(dir, m);
      const errs = verifyScenePicturePack(dir).errors;
      assert.ok(errs.some((e) => e.includes('VP13 trips alt invalid')), `expected VP13 trips for [${suffix}]`);
      assert.ok(errs.some((e) => e.includes('VP13 trips-print alt invalid')), `expected VP13 trips-print for [${suffix}]`);
    });
  }
  assert.deepEqual(classifyPairsInText(base, trips).ok, true);
  assert.deepEqual(classifyPairsInText(`${base} Grass had the most and Moss had the fewest.`, trips).ok, true);
  assert.deepEqual(classifyPairsInText(FULL_W_GRAPH, [['May', 6], ['June', 4], ['July', 9]]).ok, true);
  assert.deepEqual(classifyPairsInText('A vertical bar graph titled Bats in the Cave. Scale ticks 0 to 10.', [['May', 6], ['June', 4], ['July', 9]]).mode, 'scale-only');
});

test('S1-2 v4 (#5285): VP12 honors spaced "! important" priority and preserves equal-priority last-wins', () => {
  for (const [name, snippet] of [
    ['spaced ! important font-size', '<text x="10" y="10" style="font-size:10px ! important; font-size:24px">Test</text>'],
    ['spaced ! important transform scale on parent', '<g style="transform:scale(.5) ! important;transform:scale(1)"><text x="10" y="10" font-size="24">Test</text></g>'],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `${snippet}</svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['paths']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP12 paths')), `expected VP12 for [${name}]`);
    });
  }
  // Equal-priority last-wins passes
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<text x="10" y="10" style="font-size:10px ! important; font-size:24px ! important">Test</text></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });
});

test('S1-3 v4 (#5285): VP8 checks relative file refs in SVG text and matches schemes on token boundaries only', () => {
  // Relative file ref in SVG <desc> must FAIL
  withTempPack((dir) => {
    const f = path.join(dir, 'paths.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<desc>Use the map at ../other.svg#town.</desc></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['paths']);
    assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 paths')));
  });
  // Ordinary prose containing "urn:" / "tel:" substrings must PASS in both manifest and SVG
  for (const prose of ['Turn: go left at the pond.', 'Hotel: read the map.', 'Data: count three stops.']) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `<desc>${prose}</desc></svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      m.pictures.paths.alt = prose;
      writeManifest(dir, m, ['paths']);
      assert.deepEqual(verifyScenePicturePack(dir).errors, [], `expected PASS for [${prose}]`);
    });
  }
  // Actual urn: and tel: addresses must FAIL in both manifest and SVG
  for (const addr of ['Look up urn:example:map.', 'Call tel:5550100.']) {
    withTempPack((dir) => {
      const f = path.join(dir, 'paths.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `<desc>${addr}</desc></svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['paths']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 paths')), `expected SVG VP8 for [${addr}]`);
    });
    withTempPack((dir) => {
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      m.pictures.paths.alt = addr;
      writeManifest(dir, m);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP8 external URLs in manifest.json')), `expected manifest VP8 for [${addr}]`);
    });
  }
});

test('S1-4 v4 (#5285): VP4 rejects invalid XML 1.0 Char refs and fails closed when Python/Pillow is unavailable (incl. 16384B/35472B WebPs)', () => {
  for (const [name, ent] of [
    ['NUL char ref &#0;', '&#0;'],
    ['surrogate char ref &#xD800;', '&#xD800;'],
    ['noncharacter &#xFFFF;', '&#xFFFF;'],
  ]) {
    withTempPack((dir) => {
      const f = path.join(dir, 'icon-map.svg');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', `<title>Paths ${ent} routes</title></svg>`));
      const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      writeManifest(dir, m, ['icon-map']);
      assert.ok(verifyScenePicturePack(dir).errors.some((e) => e.includes('VP4 icon-map invalid XML') && e.includes('character reference')), `expected VP4 XML char ref error for [${name}]`);
    });
  }
  // Valid numeric char ref &#38; passes
  withTempPack((dir) => {
    const f = path.join(dir, 'icon-map.svg');
    fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</svg>', '<title>Paths &#38; routes</title></svg>'));
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    writeManifest(dir, m, ['icon-map']);
    assert.deepEqual(verifyScenePicturePack(dir).errors, []);
  });

  // Helper: run verifier in a subprocess with controlled PATH
  const verifyScriptUrl = new URL('../../tools/lib/verify-scene-pictures.mjs', import.meta.url).href;
  const runInEnv = (packDir, pathEnv) => spawnSync(
    process.execPath,
    ['--input-type=module', '-e', `import { verifyScenePicturePack } from ${JSON.stringify(verifyScriptUrl)}; console.log(JSON.stringify(verifyScenePicturePack(${JSON.stringify(packDir)}).errors));`],
    { env: { PATH: pathEnv }, encoding: 'utf8' },
  );

  const emptyBin = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-nopy-'));
  const noPilBin = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-nopil-'));
  try {
    const realPython = execFileSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' }).trim();
    const shim = path.join(noPilBin, 'python3');
    fs.writeFileSync(shim, `#!/bin/sh\nexec ${JSON.stringify(realPython)} -S "$@"\n`, { mode: 0o755 });

    // Authentic pack fails closed when python3 or Pillow is unavailable (never silent header-only pass)
    withTempPack((dir) => {
      for (const [envName, envPath] of [['no-python', emptyBin], ['no-PIL', noPilBin]]) {
        const res = runInEnv(dir, envPath);
        assert.equal(res.status, 0, `${envName} subprocess crashed: ${res.stderr}`);
        const errs = JSON.parse(res.stdout);
        assert.ok(errs.some((e) => e.includes('VP4') && e.includes('cannot fully decode WebP: python3/Pillow decoder unavailable')), `${envName} must fail closed on authentic pack, got ${res.stdout}`);
      }
    });

    // Truncated length-matched 16,384B and 35,472B bird-perch.webp (beyond 8,209B first partition)
    // must fail in normal, no-python, AND no-PIL environments.
    for (const len of [16384, 35472]) {
      withTempPack((dir) => {
        const f = path.join(dir, 'bird-perch.webp');
        const truncated = Buffer.from(fs.readFileSync(f).subarray(0, len));
        truncated.writeUInt32LE(len - 8, 4);
        truncated.writeUInt32LE(len - 20, 16);
        fs.writeFileSync(f, truncated);
        const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
        writeManifest(dir, m, ['bird-perch']);

        const normalErrs = verifyScenePicturePack(dir).errors;
        assert.ok(normalErrs.some((e) => e.includes('VP4 bird-perch') && e.includes('WebP full decode failed')), `normal env must reject ${len}B WebP, got ${JSON.stringify(normalErrs)}`);

        for (const [envName, envPath] of [['no-python', emptyBin], ['no-PIL', noPilBin]]) {
          const res = runInEnv(dir, envPath);
          assert.equal(res.status, 0, `${envName} ${len}B subprocess crashed: ${res.stderr}`);
          const errs = JSON.parse(res.stdout);
          assert.ok(errs.some((e) => e.includes('VP4 bird-perch') && e.includes('cannot fully decode WebP: python3/Pillow decoder unavailable')), `${envName} must reject ${len}B WebP, got ${res.stdout}`);
        }
      });
    }
  } finally {
    fs.rmSync(emptyBin, { recursive: true, force: true });
    fs.rmSync(noPilBin, { recursive: true, force: true });
  }
});
