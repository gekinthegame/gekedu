// Check B1 of docs/GAME_INTEGRATION_CONTRACT.md: the bundle validator accepts a correct bundle and
// refuses each kind of wrong one. Folders are invented in a temp directory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync, symlinkSync, linkSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { checkBundle, pathProblem } from '../../tools/check-bundle.mjs';
import { writeManifest } from '../helpers/harness.mjs';
import { ROOT } from '../helpers/server.mjs';

const PAGE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>x</title><link rel="stylesheet" href="game.css"></head><body><script src="game.js"></script></body></html>\n';
function bundle(change = () => {}, fields = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-b1-'));
  writeFileSync(path.join(dir, 'index.html'), PAGE);
  writeFileSync(path.join(dir, 'game.js'), "'use strict';\n");
  writeFileSync(path.join(dir, 'game.css'), 'body { margin: 0; }\n');
  const before = change(dir) ?? {};
  if (!before.noManifest) writeManifest(dir, { id: 'fixture', ...fields });
  if (before.after) before.after(dir);
  const result = checkBundle(dir);
  rmSync(dir, { recursive: true, force: true });
  return result;
}
const edit = (dir, fn) => { const f = path.join(dir, 'manifest.json'); const m = JSON.parse(readFileSync(f, 'utf8')); fn(m); writeFileSync(f, JSON.stringify(m)); };
const refuses = (result, pattern) => assert.ok(result.problems.some((p) => pattern.test(p)), `expected a problem matching ${pattern}, got:\n${result.problems.join('\n') || '(none)'}`);

test('a correct bundle passes, and the stand-in game is one', () => {
  const r = bundle();
  assert.deepEqual(r.problems, []);
  assert.match(r.manifestSha256, /^[0-9a-f]{64}$/);
  assert.equal(r.manifest.files.some((f) => f.path === 'manifest.json'), false, 'the manifest does not list itself');
  const standin = checkBundle(path.join(ROOT, 'harness', 'fixtures', 'standin', '1'));
  assert.deepEqual(standin.problems, []);
  assert.deepEqual(standin.notes, [], 'the stand-in uses nothing the text search looks for');
});

test('the command line reports a good and a bad folder', () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'check-bundle.mjs'), path.join(ROOT, 'harness', 'fixtures', 'standin', '1')], { encoding: 'utf8' });
  assert.match(out, /OK: game "standin" version 1/);
  const badRun = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'check-bundle.mjs'), path.join(ROOT, 'harness')], { encoding: 'utf8' });
  assert.equal(badRun.status, 1);
  assert.match(badRun.stderr, /no manifest\.json/);
});

test('files must match the manifest byte for byte, and nothing may be unlisted or missing', () => {
  refuses(bundle(() => ({ noManifest: true })), /no manifest\.json/);
  refuses(bundle(() => ({ after: (d) => appendFileSync(path.join(d, 'game.js'), '// changed\n') })), /game\.js: the manifest says \d+ bytes/);
  refuses(bundle(() => ({ after: (d) => writeFileSync(path.join(d, 'game.js'), "'use strict';;") })), /game\.js: the file does not match the manifest's SHA-256/);
  refuses(bundle(() => ({ after: (d) => writeFileSync(path.join(d, 'extra.js'), '1;\n') })), /extra\.js: is in the folder but not in the manifest/);
  refuses(bundle(() => ({ after: (d) => rmSync(path.join(d, 'game.css')) })), /game\.css: listed in the manifest but not in the folder/);
  refuses(bundle(() => ({ after: (d) => edit(d, (m) => { m.files.push({ ...m.files[0] }); }) })), /listed more than once/);
  refuses(bundle(() => ({ after: (d) => edit(d, (m) => { m.files.push({ path: 'manifest.json', bytes: 1, sha256: 'a'.repeat(64), type: 'application/json', origin: 'x', licence: 'x' }); }) })), /may not list manifest\.json/);
});

test('links, odd paths and file types that do not belong are refused', () => {
  refuses(bundle(() => ({ after: (d) => symlinkSync(path.join(d, 'game.js'), path.join(d, 'link.js')) })), /link\.js: links are not allowed/);
  refuses(bundle((d) => { linkSync(path.join(d, 'game.js'), path.join(d, 'twin.js')); }), /is a hard link/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'Art.PNG'), 'x'); }), /may use only lower-case/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'run.exe'), 'x'); }), /\.exe is not a file type a bundle may contain/);
  refuses(bundle((d) => { mkdirSync(path.join(d, 'sub')); writeFileSync(path.join(d, 'sub', 'a b.png'), 'x'); }), /may use only lower-case/);
  refuses(bundle(() => ({ after: (d) => edit(d, (m) => { m.files[0].type = 'text/plain'; }) })), /type must be/);
  for (const [p, why] of [['../x.js', /\.\./], ['/x.js', /relative/], ['a\\b.js', /relative/], ['a//b.js', /empty part/], ['a/%2e%2e/b.js', /lower-case/], [`${'a'.repeat(121)}.js`, /120/], ['', /not a path/]]) {
    assert.match(pathProblem(p), why, p);
  }
  assert.equal(pathProblem('art/world-1/tile_02.png'), null);
});

test('inline script, inline style, references to unlisted files and scripted SVG are refused', () => {
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('<body>', '<body><script>var a = 1;</script>')); }), /inline script/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('<body>', '<body style="margin:0">')); }), /inline style/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('<body>', '<body onload="go()">')); }), /inline event handler/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('src="game.js"', 'src="https://cdn.example.com/x.js"')); }), /refers to "https:\/\/cdn\.example\.com\/x\.js"/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('<body>', '<body><iframe src="game.js"></iframe>')); }), /frame, object, form or base/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'art.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'); }), /SVG may not contain script/);
});

test('the manifest\'s own fields are checked', () => {
  refuses(bundle(() => {}, { contract: 2 }), /contract must be 1/);
  refuses(bundle(() => {}, { id: 'Bad Id' }), /id must be/);
  refuses(bundle(() => {}, { version: 1.5 }), /version must be/);
  refuses(bundle(() => {}, { modes: ['fast'] }), /must also offer "calm"/);
  refuses(bundle(() => {}, { input: ['pointer'] }), /input must include "keyboard"/);
  refuses(bundle(() => {}, { itemTypes: ['pick-target'] }), /itemTypes must list/);
  refuses(bundle(() => {}, { audio: 'essential' }), /audio must be/);
  refuses(bundle(() => {}, { surprise: true }), /"surprise" is not a field/);
  refuses(bundle(() => {}, { policy: [{ directive: 'script-src', source: "'unsafe-eval'", reason: 'engine' }] }), /not one of the allowances/);
  assert.deepEqual(bundle(() => {}, { policy: [{ directive: 'img-src', source: 'blob:', reason: 'the engine decodes textures through blob addresses' }] }).problems, []);
  assert.deepEqual(bundle(() => {}, { modes: ['calm'] }).problems, [], 'a calm-only game is allowed');
  const map = bundle(() => {}, { kind: 'map', itemTypes: undefined, roles: undefined, views: ['roam', 'race'] });
  assert.deepEqual(map.problems, []);
  refuses(bundle(() => {}, { kind: 'map', itemTypes: undefined, roles: undefined, views: ['roam'] }), /a map lists views/);
});

test('engine files are listed apart from the bundle\'s own files, and must match too', () => {
  const withEngine = (after) => bundle((d) => {
    writeFileSync(path.join(d, 'engine.min.js'), '/* an invented engine */\n');
    return { after: (dir) => { edit(dir, (m) => { const i = m.files.findIndex((f) => f.path === 'engine.min.js'); const [e] = m.files.splice(i, 1); m.engines = [{ name: 'invented', version: '1.0.0', file: e.path, bytes: e.bytes, sha256: e.sha256, licence: 'MIT', source: 'made up for this check' }]; }); after?.(dir); } };
  });
  assert.deepEqual(withEngine().problems, []);
  refuses(withEngine((d) => appendFileSync(path.join(d, 'engine.min.js'), '1;')), /engine\.min\.js: the manifest says/);
  refuses(withEngine((d) => edit(d, (m) => { delete m.engines[0].licence; })), /licence is missing/);
});

test('the text search only notes; it never fails a bundle', () => {
  const r = bundle((d) => { writeFileSync(path.join(d, 'game.js'), "fetch('https://example.com/x'); localStorage.setItem('a', 'b'); eval('1');\n"); });
  assert.deepEqual(r.problems, []);
  for (const what of [/calls fetch/, /uses localStorage/, /calls eval/, /names an outside address/]) assert.ok(r.notes.some((n) => what.test(n)), String(what));
});

// Codex audit GH-I2: the order of the manifest's lists must not change the answer, and a page may
// load an engine file that is declared under `engines`.
test('the same bundle passes whatever order its files are listed in', () => {
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const order of orders) {
    const r = bundle(() => ({ after: (d) => edit(d, (m) => { m.files = order.map((i) => m.files[i]); }) }));
    assert.deepEqual(r.problems, [], `files in the order ${order.join(', ')}`);
  }
});

test('a page may load a declared engine file, in either order, and nothing else', () => {
  const ENGINE_PAGE = PAGE.replace('<script src="game.js">', '<script src="engine.min.js"></script><script src="game.js">');
  const toEngine = (m) => { const i = m.files.findIndex((f) => f.path === 'engine.min.js'); const [e] = m.files.splice(i, 1); m.engines = [{ name: 'invented', version: '1.0.0', file: e.path, bytes: e.bytes, sha256: e.sha256, licence: 'MIT', source: 'made up for this check' }]; };
  const withEngine = (after) => bundle((d) => {
    writeFileSync(path.join(d, 'index.html'), ENGINE_PAGE);
    writeFileSync(path.join(d, 'engine.min.js'), '/* an invented engine */\n');
    return { after: (dir) => { edit(dir, toEngine); after?.(dir); } };
  });
  assert.deepEqual(withEngine().problems, [], 'the page refers to an engine listed under engines');
  assert.deepEqual(withEngine((d) => edit(d, (m) => { m.files.reverse(); })).problems, [], 'and with the files listed the other way round');
  // The controls: what was refused before is still refused.
  refuses(withEngine((d) => edit(d, (m) => { m.engines = []; })), /engine\.min\.js: is in the folder but not in the manifest/);
  refuses(withEngine((d) => edit(d, (m) => { m.engines = []; })), /refers to "engine\.min\.js", which is not a file listed/);
  refuses(withEngine((d) => edit(d, (m) => { m.files.push({ path: 'engine.min.js', bytes: m.engines[0].bytes, sha256: m.engines[0].sha256, type: 'text/javascript', origin: 'x', licence: 'x' }); })), /engine\.min\.js is listed more than once/);
  refuses(withEngine((d) => appendFileSync(path.join(d, 'engine.min.js'), '1;')), /engine\.min\.js: the manifest says/);
  refuses(withEngine((d) => edit(d, (m) => { m.engines[0].file = '../engine.min.js'; })), /engines path "\.\.\/engine\.min\.js"/);
  refuses(bundle((d) => { writeFileSync(path.join(d, 'index.html'), PAGE.replace('src="game.js"', 'src="missing.js"')); }), /refers to "missing\.js"/);
});
