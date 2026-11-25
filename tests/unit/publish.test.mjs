// Publishing allowlist (check C10): nothing private is ever eligible for public publishing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, rmSync, symlinkSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, listPublishable, loadAllowlist, underPublishRoot, nameMatches } from '../../tools/check-publishable.mjs';

function scratchRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-publish-'));
  cpSync(path.join(ROOT, 'publish'), path.join(dir, 'publish'), { recursive: true });
  mkdirSync(path.join(dir, 'site', 'js'), { recursive: true });
  writeFileSync(path.join(dir, 'site', 'index.html'), '<!doctype html><title>ok</title>');
  writeFileSync(path.join(dir, 'site', 'js', 'app.js'), 'export const ok = true;\n');
  return dir;
}

test('the real repository: only files under site/ are eligible and none is rejected', () => {
  const { eligible, rejected } = listPublishable(ROOT);
  assert.deepEqual(rejected, []);
  assert.ok(eligible.includes('site/index.html'));
  for (const file of eligible) assert.ok(file.startsWith('site/'), file);
});

test('every top-level folder other than site/ is outside the publishable root', () => {
  const allowlist = loadAllowlist(ROOT);
  assert.equal(allowlist.root, 'site');
  const { eligible } = listPublishable(ROOT);
  const privatePaths = [
    'api/src/app.js', 'api/migrations/0001_foundation.sql', 'content/packs/draft.json', 'docs/CONTRACTS.md',
    'inputs/standards/standards.json', 'tests/api/auth.test.mjs', 'tools/dev-server.mjs', 'publish/allowlist.json',
    '.local-data-v2/gek.sqlite', '.local-data-v2/setup-code.txt', '.local-data/anything', '.archive/2026-11-19-before-rebuild/site/index.html',
    'assets/review-gallery.html', 'assets/themes/superheroes/v1/theme.json', 'PLAN.md', 'package.json',
    'site/../api/src/app.js', '../outside.html', '/etc/passwd', 'sitex/index.html',
  ];
  for (const p of privatePaths) {
    assert.equal(underPublishRoot(p, allowlist), false, p);
    assert.equal(eligible.includes(p), false, p);
  }
  for (const name of readdirSync(ROOT)) {
    if (name === 'site') continue;
    assert.equal(eligible.some((f) => f.startsWith(`${name}/`)), false, name);
  }
});

test('disallowed, hidden, linked, oversized, and secret-bearing files under site/ are rejected', () => {
  const dir = scratchRepo();
  try {
    assert.deepEqual(listPublishable(dir).eligible, ['site/index.html', 'site/js/app.js']);
    writeFileSync(path.join(dir, 'site', 'data.sqlite'), 'x');
    writeFileSync(path.join(dir, 'site', 'notes.md'), '# draft');
    writeFileSync(path.join(dir, 'site', '.env'), 'SECRET=1');
    writeFileSync(path.join(dir, 'site', 'noext'), 'x');
    writeFileSync(path.join(dir, 'site', 'js', 'key.js'), 'const k = "-----BEGIN PRIVATE KEY-----";');
    writeFileSync(path.join(dir, 'site', 'js', 'cfg.js'), 'const SETUP_CODE = "abcdefgh12345678";');
    writeFileSync(path.join(dir, 'site', 'js', 'name.js'), 'const who = "Hello Zelda Example";');
    writeFileSync(path.join(dir, 'site', 'big.png'), Buffer.alloc(2000001));
    writeFileSync(path.join(dir, 'secret.html'), 'outside');
    symlinkSync(path.join(dir, 'secret.html'), path.join(dir, 'site', 'link.html'));
    mkdirSync(path.join(dir, 'site', '.git'));
    writeFileSync(path.join(dir, 'site', '.git', 'config.json'), '{}');
    writeFileSync(path.join(dir, 'site', 'js', 'code.js'), '// local-setup-code-ABCDEFGH\n');
    const { eligible, rejected, review } = listPublishable(dir, { secrets: ['local-setup-code-ABCDEFGH'], names: ['Zelda Example'] });
    assert.deepEqual(eligible, ['site/index.html', 'site/js/app.js']);
    assert.deepEqual(rejected.map((r) => r.file).sort(), [
      'site/.env', 'site/.git', 'site/big.png', 'site/data.sqlite', 'site/js/cfg.js', 'site/js/code.js', 'site/js/key.js',
      'site/link.html', 'site/noext', 'site/notes.md',
    ]);
    // A file naming a family member is neither eligible nor silently dropped: it is held for review.
    assert.deepEqual(review.map((r) => r.file), ['site/js/name.js']);
    assert.equal(review[0].matches[0].line, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the check command exits non-zero when something under site/ is rejected', () => {
  const dir = scratchRepo();
  try {
    mkdirSync(path.join(dir, 'tools'));
    cpSync(path.join(ROOT, 'tools', 'check-publishable.mjs'), path.join(dir, 'tools', 'check-publishable.mjs'));
    const ok = execFileSync(process.execPath, [path.join(dir, 'tools', 'check-publishable.mjs')], { encoding: 'utf8' });
    assert.match(ok, /Eligible for publishing \(2\)/);
    writeFileSync(path.join(dir, 'site', 'draft-pack.yaml'), 'answers: [1]');
    let failure = null;
    try { execFileSync(process.execPath, [path.join(dir, 'tools', 'check-publishable.mjs')], { encoding: 'utf8', stdio: 'pipe' }); } catch (err) { failure = err; }
    assert.ok(failure, 'the command must fail');
    assert.equal(failure.status, 1);
    assert.match(failure.stdout, /site\/draft-pack\.yaml — file type \.yaml is not allowed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ordinary names do not collide with ordinary code and words (audit finding F5)', () => {
  const code = [
    'input { max-width: 20rem; }', 'const top = Math.max(a, b); el.maxLength = 4;', "h('button', {}, 'Start over')",
    "if (location.hash.startsWith('#/parent')) part = 1;", 'const artwork = smart(chart);', 'Maxine and Arthur are other people',
  ].join('\n');
  assert.deepEqual(nameMatches(code, ['Max', 'Art']), []);
  // The real application sources stay eligible whatever the student is called.
  for (const name of ['Max', 'Art', 'Sam', 'Jo', 'Eli', 'Ana', 'Kai', 'Ty']) {
    const { review, rejected } = listPublishable(ROOT, { names: [name] });
    assert.deepEqual(rejected, [], name);
    assert.deepEqual(review, [], name);
  }
  // A real use of the name is still found, with its line.
  assert.deepEqual(nameMatches("const a = 1;\nshow('Hello, Max!');\n<p>Art's work</p>", ['Max', 'Art']).map((m) => [m.name, m.line]), [['Max', 2], ['Art', 3]]);
  assert.deepEqual(nameMatches('Hello María José', ['María José']).length, 1);
  assert.deepEqual(nameMatches('hello max', ['Max']), [], 'capitals must match, so lower-case code words are not names');
});

test('a reviewed name match is eligible only while the file is unchanged', () => {
  const dir = scratchRepo();
  try {
    const file = path.join(dir, 'site', 'js', 'words.js');
    writeFileSync(file, "export const label = 'Will be saved';\n");
    assert.deepEqual(listPublishable(dir, { names: ['Will'] }).review.map((r) => r.file), ['site/js/words.js']);
    const allowlistFile = path.join(dir, 'publish', 'allowlist.json');
    const allowlist = JSON.parse(readFileSync(allowlistFile, 'utf8'));
    allowlist.reviewedNameMatches = { 'site/js/words.js': createHash('sha256').update(readFileSync(file)).digest('hex') };
    writeFileSync(allowlistFile, JSON.stringify(allowlist));
    const ok = listPublishable(dir, { names: ['Will'] });
    assert.deepEqual(ok.review, []);
    assert.ok(ok.eligible.includes('site/js/words.js'));
    writeFileSync(file, "export const label = 'Will lives at 1 Example Street';\n");
    const changed = listPublishable(dir, { names: ['Will'] });
    assert.deepEqual(changed.review.map((r) => r.file), ['site/js/words.js'], 'a changed file asks again');
    assert.equal(changed.eligible.includes('site/js/words.js'), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
