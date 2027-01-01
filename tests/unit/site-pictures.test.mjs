// The public copy of story pictures (spec slice S5): site/themes/ and site/scene-pictures/ hold
// exactly the picture files the manifests in assets/ declare, byte for byte, and no manifest.
//
// The first tests read the real repository and work out what should be there on their own, from
// the manifests, without using the copy tool's own comparison. The later tests run the tool on
// small made-up projects to show that it refuses bad input and repairs a wrong copy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, SITE_PICTURE_ROOTS, compareSitePictures, planSitePictures, syncSitePictures } from '../../tools/sync-site-pictures.mjs';
import { checkPublishableFile, listPublishable, loadAllowlist } from '../../tools/check-publishable.mjs';
import { KIT_ROLE_FILES, themeAssetUrl } from '../../site/js/story-ambient.js';

const TOOL = fileURLToPath(new URL('../../tools/sync-site-pictures.mjs', import.meta.url));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const PICTURE_TYPES = new Set(['.svg', '.webp', '.png']);

/** Every entry under a folder, links not followed: Map(path relative to root -> 'file' | 'link' | 'dir' | 'other'). */
function walk(root, rel, out = new Map()) {
  const full = path.join(root, rel);
  if (!existsSync(full)) return out;
  for (const name of readdirSync(full).sort()) {
    const child = `${rel}/${name}`;
    const stat = lstatSync(path.join(root, child));
    if (stat.isSymbolicLink()) out.set(child, 'link');
    else if (stat.isDirectory()) { out.set(child, 'dir'); walk(root, child, out); }
    else out.set(child, stat.isFile() ? 'file' : 'other');
  }
  return out;
}

/** What the manifests in assets/ say should be public: Map(site path -> sha256), read here, not by the tool. */
function expectedFromManifests(root) {
  const expected = new Map();
  const kits = [];
  const packs = [];
  const themesDir = path.join(root, 'assets', 'themes');
  for (const themeId of existsSync(themesDir) ? readdirSync(themesDir).filter((n) => !n.startsWith('.')).sort() : []) {
    for (const folder of readdirSync(path.join(themesDir, themeId)).filter((n) => !n.startsWith('.')).sort()) {
      const manifest = JSON.parse(readFileSync(path.join(themesDir, themeId, folder, 'theme.json'), 'utf8'));
      kits.push({ themeId, folder, manifest });
      for (const entry of Object.values(manifest.assets)) expected.set(`site/themes/${themeId}/${folder}/${entry.path}`, entry.sha256);
    }
  }
  const packsDir = path.join(root, 'assets', 'scene-pictures');
  for (const packId of existsSync(packsDir) ? readdirSync(packsDir).filter((n) => !n.startsWith('.')).sort() : []) {
    for (const folder of readdirSync(path.join(packsDir, packId)).filter((n) => !n.startsWith('.')).sort()) {
      const manifest = JSON.parse(readFileSync(path.join(packsDir, packId, folder, 'manifest.json'), 'utf8'));
      packs.push({ packId, folder, manifest });
      for (const [key, entry] of Object.entries(manifest.pictures)) expected.set(`site/scene-pictures/${packId}/${folder}/${key}.${entry.type}`, entry.sha256);
    }
  }
  return { expected, kits, packs };
}

test('the real site: every public picture is one a manifest declares, with the manifest hash; none missing, none extra', () => {
  const { expected, kits } = expectedFromManifests(ROOT);
  assert.ok(kits.length >= 20, `at least the 20 theme kit version folders are read (found ${kits.length})`);
  assert.equal(expected.size, kits.length * Object.keys(KIT_ROLE_FILES).length + [...expected.keys()].filter((p) => p.startsWith('site/scene-pictures/')).length, 'each kit declares one file per role the page knows');

  const actual = new Map();
  for (const rel of SITE_PICTURE_ROOTS) {
    for (const [file, kind] of walk(ROOT, rel)) {
      if (kind === 'dir') continue;
      assert.equal(kind, 'file', `${file} is a regular file, not a link`);
      actual.set(file, sha(readFileSync(path.join(ROOT, file))));
    }
  }
  const missing = [...expected.keys()].filter((file) => !actual.has(file));
  const extra = [...actual.keys()].filter((file) => !expected.has(file));
  const different = [...expected.keys()].filter((file) => actual.has(file) && actual.get(file) !== expected.get(file));
  assert.deepEqual(missing, [], 'no public picture is missing');
  assert.deepEqual(extra, [], 'no file is public that no manifest declares');
  assert.deepEqual(different, [], 'every public picture has the SHA-256 its manifest states');
  assert.equal(actual.size, expected.size);

  // The same answer from the tool, so `npm run check:site-pictures` and this test cannot disagree.
  const plan = planSitePictures(ROOT);
  assert.deepEqual(plan.problems, []);
  assert.deepEqual(new Map(plan.files.map((f) => [f.target, f.sha256])), expected, 'the tool plans exactly the files the manifests declare');
  assert.deepEqual(compareSitePictures(ROOT, plan), { missing: [], different: [], extra: [], blocked: [] });
});

test('the real site: no manifest or other non-picture file is public, and no folder is left empty', () => {
  for (const rel of SITE_PICTURE_ROOTS) {
    const entries = walk(ROOT, rel);
    for (const [file, kind] of entries) {
      const name = path.basename(file);
      assert.equal(name.startsWith('.'), false, `${file} is not hidden`);
      if (kind === 'dir') {
        assert.ok([...entries.keys()].some((other) => other.startsWith(`${file}/`)), `${file} is not an empty folder`);
        continue;
      }
      assert.notEqual(path.extname(name).toLowerCase(), '.json', `${file}: no .json may be public here`);
      assert.ok(PICTURE_TYPES.has(path.extname(name)), `${file} is a .svg, .webp or .png file`);
      assert.notEqual(name, 'theme.json');
      assert.notEqual(name, 'manifest.json');
    }
  }
  // Scene-picture packs hold .svg and .webp only (the page builds no other address for them).
  for (const [file, kind] of walk(ROOT, 'site/scene-pictures')) {
    if (kind !== 'dir') assert.ok(['.svg', '.webp'].includes(path.extname(file)), file);
  }
});

test('the real site: every address the page builds for a kit is served, and a manifest address is not', () => {
  const allowlist = loadAllowlist(ROOT);
  const { kits } = expectedFromManifests(ROOT);
  const eligible = new Set(listPublishable(ROOT).eligible);
  let checked = 0;
  for (const { themeId, folder, manifest } of kits) {
    const theme = { themeId, version: manifest.version };
    assert.equal(folder, `v${manifest.version}`);
    for (const [role, fileName] of Object.entries(KIT_ROLE_FILES)) {
      const url = themeAssetUrl(theme, role);
      assert.equal(url, `themes/${themeId}/${folder}/${fileName}`);
      assert.equal(manifest.assets[role].path, fileName, `${themeId}/${folder}: the page's file name for ${role} is the kit's`);
      // The local server serves a file only when this says yes (tools/dev-server.mjs).
      const verdict = checkPublishableFile(ROOT, url, allowlist);
      assert.equal(verdict.ok, true, `${url}: ${verdict.reason ?? ''}`);
      assert.equal(sha(readFileSync(verdict.full)), manifest.assets[role].sha256, `${url} is the kit's own file`);
      assert.ok(eligible.has(`site/${url}`), `${url} passes the publish check`);
      checked += 1;
    }
    assert.deepEqual(checkPublishableFile(ROOT, `themes/${themeId}/${folder}/theme.json`, allowlist), { ok: false, reason: 'does not exist' });
  }
  assert.equal(checked, kits.length * 7);
});

test('the real site: no public SVG holds a script, a foreignObject, an on… attribute or a javascript: address', () => {
  let seen = 0;
  for (const rel of SITE_PICTURE_ROOTS) {
    for (const [file, kind] of walk(ROOT, rel)) {
      if (kind !== 'file' || !file.endsWith('.svg')) continue;
      const text = readFileSync(path.join(ROOT, file), 'utf8');
      assert.equal(/<\s*script\b|<\s*foreignObject\b|\son[a-z]+\s*=|javascript\s*:/i.test(text), false, file);
      seen += 1;
    }
  }
  assert.ok(seen >= 40, `the kit badges and counters were read (${seen})`);
});

test('the command: --check on the real repository passes and changes nothing', () => {
  const before = JSON.stringify([...walk(ROOT, 'site/themes'), ...walk(ROOT, 'site/scene-pictures')]);
  const out = execFileSync(process.execPath, [TOOL, '--check'], { encoding: 'utf8' });
  assert.match(out, /The site copy matches assets\/\. Nothing was changed\./);
  assert.equal(JSON.stringify([...walk(ROOT, 'site/themes'), ...walk(ROOT, 'site/scene-pictures')]), before);
});

// ---- A made-up project, for what the tool does with good and bad input ----------------------------

const SVG = (label) => `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><title>${label}</title><rect width="8" height="8"/></svg>\n`;

function writeKit(root, themeId, version, { files = null, manifestEdit = null } = {}) {
  const dir = path.join(root, 'assets', 'themes', themeId, `v${version}`);
  mkdirSync(dir, { recursive: true });
  const content = files ?? Object.fromEntries(Object.entries(KIT_ROLE_FILES).map(([role, name]) => [role, { name, bytes: name.endsWith('.svg') ? Buffer.from(SVG(`${themeId} ${role}`)) : Buffer.from(`${themeId}/v${version}/${name} picture bytes`) }]));
  const assets = {};
  for (const [role, { name, bytes }] of Object.entries(content)) {
    writeFileSync(path.join(dir, name), bytes);
    assets[role] = { path: name, bytes: bytes.length, sha256: sha(bytes) };
  }
  const manifest = { schema: 1, themeId, version, copy: { missionIntro: 'private kit text' }, assets };
  if (manifestEdit) manifestEdit(manifest);
  writeFileSync(path.join(dir, 'theme.json'), JSON.stringify(manifest, null, 2));
  return dir;
}

function writePack(root, packId, version, { pictures = null, manifestEdit = null } = {}) {
  const dir = path.join(root, 'assets', 'scene-pictures', packId, `v${version}`);
  mkdirSync(dir, { recursive: true });
  const content = pictures ?? {
    'trail-map': { type: 'svg', bytes: Buffer.from(SVG('trail map')) },
    'bird-perch': { type: 'webp', bytes: Buffer.from('made-up webp bytes for the covered picture') },
  };
  const listed = {};
  for (const [key, { type, bytes }] of Object.entries(content)) {
    writeFileSync(path.join(dir, `${key}.${type}`), bytes);
    listed[key] = { type, bytes: bytes.length, sha256: sha(bytes), alt: 'A made-up picture.' };
  }
  listed['bird-perch'] && (listed['bird-perch'].withheld = { text: 'A caption that must stay private.', words: ['private'] });
  const manifest = { schema: 1, packId, version, pictures: listed };
  if (manifestEdit) manifestEdit(manifest);
  writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return dir;
}

function scratch(build) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-site-pictures-'));
  mkdirSync(path.join(root, 'site', 'js'), { recursive: true });
  writeFileSync(path.join(root, 'site', 'index.html'), '<!doctype html><title>ok</title>');
  writeFileSync(path.join(root, 'site', 'js', 'app.js'), 'export const ok = true;\n');
  build(root);
  return root;
}

const goodProject = (root) => {
  writeKit(root, 'test-kit', 1);
  writeKit(root, 'test-kit', 2);
  writePack(root, '2-ela-test-pack', 1);
};

const listing = (root) => JSON.stringify([...walk(root, 'site')].map(([file, kind]) => [file, kind, kind === 'file' ? sha(readFileSync(path.join(root, file))) : '']));

test('a made-up project: the first run copies only declared pictures, a second run changes nothing, and the rest of site/ is untouched', () => {
  const root = scratch(goodProject);
  try {
    assert.equal(syncSitePictures(root, { check: true }).ok, false, 'before the first run the check fails');
    assert.equal(existsSync(path.join(root, 'site', 'themes')), false, '--check wrote nothing');

    const first = syncSitePictures(root);
    assert.equal(first.ok, true);
    assert.deepEqual(first.problems, []);
    assert.equal(first.planned, 16);
    assert.equal(first.copied.length, 16);
    assert.deepEqual([first.replaced, first.removed], [[], []]);
    const files = [...walk(root, 'site')].filter(([, kind]) => kind === 'file').map(([file]) => file);
    assert.deepEqual(files, [
      'site/index.html',
      'site/js/app.js',
      'site/scene-pictures/2-ela-test-pack/v1/bird-perch.webp',
      'site/scene-pictures/2-ela-test-pack/v1/trail-map.svg',
      ...[1, 2].flatMap((v) => Object.values(KIT_ROLE_FILES).sort().map((name) => `site/themes/test-kit/v${v}/${name}`)),
    ]);
    for (const file of files.filter((f) => !f.startsWith('site/js') && f !== 'site/index.html')) {
      const source = file.replace(/^site\//, 'assets/');
      assert.deepEqual(readFileSync(path.join(root, file)), readFileSync(path.join(root, source)), `${file} is a byte-for-byte copy`);
    }
    const everything = files.map((f) => readFileSync(path.join(root, f), 'utf8')).join('\n');
    assert.equal(everything.includes('must stay private'), false, 'the withheld caption is not public');
    assert.equal(everything.includes('private kit text'), false, 'kit manifest text is not public');

    const after = listing(root);
    const second = syncSitePictures(root);
    assert.deepEqual([second.ok, second.copied, second.replaced, second.removed], [true, [], [], []]);
    assert.equal(listing(root), after, 'a second run changes nothing');
    assert.equal(syncSitePictures(root, { check: true }).ok, true);
    assert.equal(readFileSync(path.join(root, 'site', 'index.html'), 'utf8'), '<!doctype html><title>ok</title>');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a made-up project: a missing, changed, extra, manifest or linked file fails the check, and a run repairs exactly that', () => {
  const root = scratch(goodProject);
  try {
    syncSitePictures(root);
    const good = listing(root);
    const at = (...parts) => path.join(root, 'site', ...parts);
    const outside = path.join(root, 'outside.svg');
    writeFileSync(outside, SVG('outside'));

    const cases = [
      ['a missing picture', () => rmSync(at('themes', 'test-kit', 'v1', 'badge.svg')), { missing: ['site/themes/test-kit/v1/badge.svg'] }],
      ['a changed picture', () => writeFileSync(at('themes', 'test-kit', 'v2', 'backdrop.webp'), 'different bytes'), { different: ['site/themes/test-kit/v2/backdrop.webp'] }],
      ['an extra picture', () => writeFileSync(at('themes', 'test-kit', 'v1', 'spare.png'), 'spare'), { extra: ['site/themes/test-kit/v1/spare.png'] }],
      ['a kit manifest', () => cpSync(path.join(root, 'assets', 'themes', 'test-kit', 'v1', 'theme.json'), at('themes', 'test-kit', 'v1', 'theme.json')), { extra: ['site/themes/test-kit/v1/theme.json'] }],
      ['a pack manifest', () => cpSync(path.join(root, 'assets', 'scene-pictures', '2-ela-test-pack', 'v1', 'manifest.json'), at('scene-pictures', '2-ela-test-pack', 'v1', 'manifest.json')), { extra: ['site/scene-pictures/2-ela-test-pack/v1/manifest.json'] }],
      ['any other .json', () => writeFileSync(at('scene-pictures', 'notes.json'), '{}'), { extra: ['site/scene-pictures/notes.json'] }],
      ['a hidden file', () => writeFileSync(at('themes', '.DS_Store'), 'x'), { extra: ['site/themes/.DS_Store'] }],
      ['a whole extra kit', () => { mkdirSync(at('themes', 'old-kit', 'v1'), { recursive: true }); writeFileSync(at('themes', 'old-kit', 'v1', 'badge.svg'), SVG('old')); }, { extra: ['site/themes/old-kit/v1/badge.svg'] }],
      ['a link in place of a picture', () => { rmSync(at('themes', 'test-kit', 'v1', 'badge.svg')); symlinkSync(outside, at('themes', 'test-kit', 'v1', 'badge.svg')); }, { different: ['site/themes/test-kit/v1/badge.svg'] }],
      ['an extra link', () => symlinkSync(outside, at('themes', 'test-kit', 'v1', 'linked.svg')), { extra: ['site/themes/test-kit/v1/linked.svg'] }],
      ['an empty folder in place of a picture', () => { rmSync(at('themes', 'test-kit', 'v1', 'badge.svg')); mkdirSync(at('themes', 'test-kit', 'v1', 'badge.svg')); }, { missing: ['site/themes/test-kit/v1/badge.svg'] }],
    ];
    for (const [name, damage, expected] of cases) {
      damage();
      const checked = syncSitePictures(root, { check: true });
      assert.equal(checked.ok, false, `${name}: the check fails`);
      assert.deepEqual({ missing: checked.missing, different: checked.different, extra: checked.extra }, { missing: [], different: [], extra: [], ...expected }, name);
      assert.deepEqual([checked.copied, checked.replaced, checked.removed], [[], [], []], `${name}: the check changed nothing`);
      const cli = spawnSync(process.execPath, [TOOL, '--check', '--root', root], { encoding: 'utf8' });
      assert.equal(cli.status, 1, `${name}: the command exits 1`);

      const fixed = syncSitePictures(root);
      assert.equal(fixed.ok, true, `${name}: a run repairs it`);
      assert.deepEqual({ copied: fixed.copied, replaced: fixed.replaced, removed: fixed.removed }, { copied: expected.missing ?? [], replaced: expected.different ?? [], removed: expected.extra ?? [] }, name);
      assert.equal(listing(root), good, `${name}: the site is back to exactly the good copy`);
    }
    assert.equal(readFileSync(outside, 'utf8'), SVG('outside'), 'a link was removed, never written through or followed');
    assert.equal(spawnSync(process.execPath, [TOOL, '--check', '--root', root], { encoding: 'utf8' }).status, 0);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a made-up project: anything wrong under assets/ stops the run before a single file is written', () => {
  const link = (root, rel) => { const target = path.join(root, 'elsewhere.svg'); writeFileSync(target, SVG('elsewhere')); rmSync(path.join(root, rel)); symlinkSync(target, path.join(root, rel)); };
  const kitFile = (root, name) => path.join(root, 'assets', 'themes', 'test-kit', 'v1', name);
  const bad = [
    ['a picture changed after its manifest was written', (root) => { goodProject(root); writeFileSync(kitFile(root, 'backdrop.webp'), 'test-kit/v1/backdrop.webp PICTURE bytes'); }, /backdrop\.webp: its SHA-256 differs from its manifest/],
    ['a picture of the wrong size', (root) => { goodProject(root); writeFileSync(kitFile(root, 'backdrop.webp'), 'short'); }, /backdrop\.webp: is 5 bytes, and its manifest says/],
    ['a declared picture that is not there', (root) => { goodProject(root); rmSync(kitFile(root, 'guide-idle.png')); }, /guide-idle\.png: is declared but does not exist/],
    ['a linked picture', (root) => { goodProject(root); link(root, 'assets/themes/test-kit/v1/badge.svg'); }, /badge\.svg: is a symbolic link/],
    ['a kit manifest naming another theme', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.themeId = 'other-kit'; } }); }, /theme\.json: names "other-kit" version 1, not its own folder/],
    ['a kit manifest naming another version', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.version = 2; } }); }, /theme\.json: names "test-kit" version 2, not its own folder/],
    ['a kit path that climbs out of its folder', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.assets.badge.path = '../../../../site/index.html'; } }); }, /"badge" does not name a plain \.svg, \.webp or \.png file/],
    ['a kit path into a sub-folder', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.assets.badge.path = 'extra/badge.svg'; } }); }, /"badge" does not name a plain/],
    ['a kit that declares its own manifest as a picture', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.assets.badge.path = 'theme.json'; } }); }, /"badge" does not name a plain/],
    ['a kit file declared twice', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { m.assets.counterToken = { ...m.assets.badge }; } }); }, /badge\.svg is declared twice/],
    ['a kit with no manifest', (root) => { goodProject(root); rmSync(kitFile(root, 'theme.json')); }, /test-kit\/v1\/theme\.json: is missing/],
    ['a kit manifest that is not JSON', (root) => { goodProject(root); writeFileSync(kitFile(root, 'theme.json'), '{ not json'); }, /theme\.json: is not a JSON object/],
    ['a manifest without a hash', (root) => { writeKit(root, 'test-kit', 1, { manifestEdit: (m) => { delete m.assets.badge.sha256; } }); }, /badge\.svg: its manifest gives no SHA-256/],
    ['an unsafe theme folder name', (root) => { goodProject(root); mkdirSync(path.join(root, 'assets', 'themes', 'Bad_Name', 'v1'), { recursive: true }); }, /assets\/themes\/Bad_Name: is not a safe theme id/],
    ['a folder that is not a version', (root) => { goodProject(root); mkdirSync(path.join(root, 'assets', 'themes', 'test-kit', 'latest')); }, /test-kit\/latest: is not a version folder/],
    ['an SVG with a script', (root) => { writeKit(root, 'test-kit', 1); const bytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'); writeFileSync(kitFile(root, 'badge.svg'), bytes); const file = kitFile(root, 'theme.json'); const m = JSON.parse(readFileSync(file, 'utf8')); m.assets.badge = { path: 'badge.svg', bytes: bytes.length, sha256: sha(bytes) }; writeFileSync(file, JSON.stringify(m)); }, /badge\.svg: holds a script element/],
    ['an SVG with an on… attribute', (root) => { writeKit(root, 'test-kit', 1); writePack(root, '2-ela-test-pack', 1, { pictures: { 'trail-map': { type: 'svg', bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="x()"></svg>') } } }); }, /trail-map\.svg: holds an on… attribute/],
    ['a pack picture of another type', (root) => { writeKit(root, 'test-kit', 1); writePack(root, '2-ela-test-pack', 1, { pictures: { 'trail-map': { type: 'png', bytes: Buffer.from('png bytes') } } }); }, /"trail-map" must have type svg or webp/],
    ['a pack picture whose type is a path', (root) => { writeKit(root, 'test-kit', 1); writePack(root, '2-ela-test-pack', 1, { manifestEdit: (m) => { m.pictures['trail-map'].type = 'svg/../../manifest.json'; } }); }, /"trail-map" must have type svg or webp/],
    ['an unsafe pack picture key', (root) => { writeKit(root, 'test-kit', 1); writePack(root, '2-ela-test-pack', 1, { manifestEdit: (m) => { m.pictures['../manifest'] = { ...m.pictures['trail-map'] }; } }); }, /"\.\.\/manifest" is not a safe picture key/],
    ['a pack manifest naming another pack', (root) => { writeKit(root, 'test-kit', 1); writePack(root, '2-ela-test-pack', 1, { manifestEdit: (m) => { m.packId = '2-ela-other'; } }); }, /manifest\.json: names "2-ela-other" version 1, not its own folder/],
    ['an unsafe pack folder name', (root) => { goodProject(root); mkdirSync(path.join(root, 'assets', 'scene-pictures', 'not-a-grade-pack', 'v1'), { recursive: true }); }, /scene-pictures\/not-a-grade-pack: is not a safe pack id/],
    ['a pack picture changed after its manifest was written', (root) => { goodProject(root); writeFileSync(path.join(root, 'assets', 'scene-pictures', '2-ela-test-pack', 'v1', 'bird-perch.webp'), 'made-up webp bytes for the COVERED picture'); }, /bird-perch\.webp: its SHA-256 differs from its manifest/],
  ];
  for (const [name, build, expected] of bad) {
    const root = scratch(build);
    try {
      const before = listing(root);
      const result = syncSitePictures(root);
      assert.equal(result.ok, false, name);
      assert.ok(result.problems.some((p) => expected.test(p)), `${name}: ${JSON.stringify(result.problems)}`);
      assert.deepEqual([result.copied, result.replaced, result.removed], [[], [], []], name);
      assert.equal(listing(root), before, `${name}: nothing was written`);
      assert.equal(existsSync(path.join(root, 'site', 'themes')), false, `${name}: no site/themes folder was made`);
      assert.equal(existsSync(path.join(root, 'site', 'scene-pictures')), false, `${name}: no site/scene-pictures folder was made`);
      const cli = spawnSync(process.execPath, [TOOL, '--root', root], { encoding: 'utf8' });
      assert.equal(cli.status, 1, `${name}: the command exits 1`);
      assert.match(cli.stderr, expected, name);
      assert.equal(listing(root), before, `${name}: the command wrote nothing`);
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});

test('a made-up project: a bad source leaves an existing good site copy alone, and a linked site folder is never written through', () => {
  const root = scratch(goodProject);
  const elsewhere = mkdtempSync(path.join(tmpdir(), 'gek-site-pictures-elsewhere-'));
  try {
    syncSitePictures(root);
    const good = listing(root);
    writeFileSync(path.join(root, 'assets', 'themes', 'test-kit', 'v1', 'backdrop.webp'), 'test-kit/v1/backdrop.webp PICTURE bytes');
    writeFileSync(path.join(root, 'site', 'themes', 'spare.png'), 'spare');
    const stopped = syncSitePictures(root);
    assert.equal(stopped.ok, false);
    assert.equal(existsSync(path.join(root, 'site', 'themes', 'spare.png')), true, 'with a bad source, not even an extra is removed');
    rmSync(path.join(root, 'site', 'themes', 'spare.png'));
    assert.equal(listing(root), good);

    // site/themes replaced by a link to a folder somewhere else.
    const linked = scratch(goodProject);
    try {
      symlinkSync(elsewhere, path.join(linked, 'site', 'themes'));
      const result = syncSitePictures(linked);
      assert.equal(result.ok, false);
      assert.deepEqual(result.problems, ['site/themes: is not a real folder']);
      assert.deepEqual(readdirSync(elsewhere), [], 'nothing was written through the link');
      assert.equal(existsSync(path.join(linked, 'site', 'scene-pictures')), false, 'and nothing was written beside it');
    } finally { rmSync(linked, { recursive: true, force: true }); }
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(elsewhere, { recursive: true, force: true });
  }
});

test('the command refuses arguments it does not know, before doing anything', () => {
  const root = scratch(goodProject);
  try {
    const before = listing(root);
    for (const args of [['--force'], ['--root', root, '--force'], ['--force', '--root', root], ['--root'], ['--root', '--check'], ['--allow-empty'], [root]]) {
      const cli = spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8' });
      assert.equal(cli.status, 2, args.join(' '));
      assert.match(cli.stderr, /Usage: node tools\/sync-site-pictures\.mjs/);
      assert.equal(cli.stdout, '', args.join(' '));
    }
    assert.equal(listing(root), before, 'no run was started');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('source-root and empty-folder guards (#5234/#5235): missing/symlinked assets, missing assets/themes, empty id folders', () => {
  const targetDir = mkdtempSync(path.join(tmpdir(), 'gek-site-pictures-target-'));
  try {
    writeKit(targetDir, 'test-kit', 1);
    const cases = [
      ['missing assets/', () => {}, /assets: is missing/],
      ['symlinked assets/', (root) => { symlinkSync(path.join(targetDir, 'assets'), path.join(root, 'assets')); }, /assets: is not a real folder/],
      ['assets/ is a file', (root) => { writeFileSync(path.join(root, 'assets'), 'not a dir'); }, /assets: is not a real folder/],
      ['missing assets/themes/', (root) => { mkdirSync(path.join(root, 'assets'), { recursive: true }); }, /assets\/themes: is missing/],
      ['symlinked assets/themes/', (root) => { mkdirSync(path.join(root, 'assets'), { recursive: true }); symlinkSync(path.join(targetDir, 'assets', 'themes'), path.join(root, 'assets', 'themes')); }, /assets\/themes: is not a real folder/],
      ['symlinked assets/scene-pictures/', (root) => { writeKit(root, 'test-kit', 1); symlinkSync(targetDir, path.join(root, 'assets', 'scene-pictures')); }, /assets\/scene-pictures: is not a real folder/],
      ['empty theme id folder', (root) => { writeKit(root, 'test-kit', 1); mkdirSync(path.join(root, 'assets', 'themes', 'empty-kit'), { recursive: true }); }, /assets\/themes\/empty-kit: has no version folders/],
      ['empty pack id folder', (root) => { writeKit(root, 'test-kit', 1); mkdirSync(path.join(root, 'assets', 'scene-pictures', '2-ela-empty-pack'), { recursive: true }); }, /assets\/scene-pictures\/2-ela-empty-pack: has no version folders/],
    ];
    for (const [name, build, expected] of cases) {
      const root = scratch(build);
      try {
        const before = listing(root);
        const checked = syncSitePictures(root, { check: true });
        assert.equal(checked.ok, false, `${name}: --check fails`);
        assert.ok(checked.problems.some((p) => expected.test(p)), `${name}: ${JSON.stringify(checked.problems)}`);
        const written = syncSitePictures(root);
        assert.equal(written.ok, false, `${name}: write fails`);
        assert.ok(written.problems.some((p) => expected.test(p)), `${name}: ${JSON.stringify(written.problems)}`);
        assert.equal(listing(root), before, `${name}: nothing changed in site/`);
        const cli = spawnSync(process.execPath, [TOOL, '--root', root], { encoding: 'utf8' });
        assert.equal(cli.status, 1, `${name}: CLI exits 1`);
        assert.match(cli.stderr, expected, name);
      } finally { rmSync(root, { recursive: true, force: true }); }
    }
  } finally { rmSync(targetDir, { recursive: true, force: true }); }
});

test('wipe-guard (#5234/#5235): refuses emptying populated site root without --allow-empty-site, allows with flag, --check still reports mismatch', () => {
  // Case A: wiping site/scene-pictures/ when assets/scene-pictures/ is removed
  const rootA = scratch(goodProject);
  try {
    assert.equal(syncSitePictures(rootA).ok, true);
    const beforeWipe = listing(rootA);
    rmSync(path.join(rootA, 'assets', 'scene-pictures'), { recursive: true, force: true });

    const checked = syncSitePictures(rootA, { check: true });
    assert.equal(checked.ok, false);
    assert.deepEqual(checked.problems, []);
    assert.equal(checked.extra.length, 2);

    const refused = syncSitePictures(rootA);
    assert.equal(refused.ok, false);
    assert.ok(refused.problems.some((p) => /site\/scene-pictures: refusing to remove all 2 existing files/.test(p)), JSON.stringify(refused.problems));
    assert.equal(listing(rootA), beforeWipe, 'existing populated site/scene-pictures/ stayed intact');

    const cliRefused = spawnSync(process.execPath, [TOOL, '--root', rootA], { encoding: 'utf8' });
    assert.equal(cliRefused.status, 1);
    assert.match(cliRefused.stderr, /--allow-empty-site/);
    assert.equal(listing(rootA), beforeWipe);

    const cliAllowed = spawnSync(process.execPath, [TOOL, '--allow-empty-site', '--root', rootA], { encoding: 'utf8' });
    assert.equal(cliAllowed.status, 0, cliAllowed.stderr);
    assert.equal(existsSync(path.join(rootA, 'site', 'scene-pictures')), false);
    assert.equal(syncSitePictures(rootA, { check: true }).ok, true);
  } finally { rmSync(rootA, { recursive: true, force: true }); }

  // Case B: wiping site/themes/ when assets/themes/ becomes empty
  const rootB = scratch(goodProject);
  try {
    assert.equal(syncSitePictures(rootB).ok, true);
    const beforeWipe = listing(rootB);
    rmSync(path.join(rootB, 'assets', 'themes', 'test-kit'), { recursive: true, force: true });

    const refused = syncSitePictures(rootB);
    assert.equal(refused.ok, false);
    assert.ok(refused.problems.some((p) => /site\/themes: refusing to remove all 14 existing files/.test(p)), JSON.stringify(refused.problems));
    assert.equal(listing(rootB), beforeWipe, 'existing populated site/themes/ stayed intact');

    const allowed = syncSitePictures(rootB, { allowEmptySite: true });
    assert.equal(allowed.ok, true);
    assert.equal(allowed.removed.length, 14);
    assert.equal(existsSync(path.join(rootB, 'site', 'themes')), false);
  } finally { rmSync(rootB, { recursive: true, force: true }); }

  // Case C (S5b-1): non-boolean allowEmptySite values must fail explicitly with zero mutations across BOTH roots
  // even when the other root has a pending copy, and unrelated sibling files remain untouched.
  const rootC = scratch((r) => {
    writeKit(r, 'test-kit', 1);
    mkdirSync(path.join(r, 'site', 'themes', 'stale', 'v1'), { recursive: true });
    writeFileSync(path.join(r, 'site', 'themes', 'stale', 'v1', 'old.svg'), SVG('stale-theme'));
    mkdirSync(path.join(r, 'site', 'scene-pictures', 'stale', 'v1'), { recursive: true });
    writeFileSync(path.join(r, 'site', 'scene-pictures', 'stale', 'v1', 'old.svg'), SVG('stale-pack'));
    writeFileSync(path.join(r, 'site', 'sibling.txt'), 'keep me');
  });
  try {
    const beforeC = listing(rootC);
    for (const bad of ['false', '0', 1, {}, null]) {
      const res = syncSitePictures(rootC, { allowEmptySite: bad });
      assert.equal(res.ok, false, `expected reject for ${JSON.stringify(bad)}`);
      assert.ok(res.problems.some((p) => /allowEmptySite must be a boolean/.test(p)), `${JSON.stringify(bad)}: ${JSON.stringify(res.problems)}`);
      assert.deepEqual([res.copied, res.replaced, res.removed], [[], [], []], JSON.stringify(bad));
      assert.equal(listing(rootC), beforeC, `zero mutations across both roots and sibling for ${JSON.stringify(bad)}`);
    }
    const cliBad = spawnSync(process.execPath, [TOOL, '--allow-empty-site=false', '--root', rootC], { encoding: 'utf8' });
    assert.equal(cliBad.status, 2);
    assert.equal(listing(rootC), beforeC);

    // Literal boolean true succeeds (copies test-kit/v1 into site/themes and clears stale site/scene-pictures)
    const ok = syncSitePictures(rootC, { allowEmptySite: true });
    assert.equal(ok.ok, true);
    assert.equal(ok.copied.length, 7);
    assert.equal(ok.removed.length, 2);
    assert.equal(existsSync(path.join(rootC, 'site', 'scene-pictures')), false);
    assert.equal(readFileSync(path.join(rootC, 'site', 'sibling.txt'), 'utf8'), 'keep me');
  } finally { rmSync(rootC, { recursive: true, force: true }); }
});
