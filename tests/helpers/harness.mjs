// Helpers for the game-contract harness checks: reach into the sandboxed bundle frame over the
// DevTools protocol (the page itself cannot), and build deliberately bad bundles in a temp folder.
import { mkdirSync, writeFileSync, readFileSync, readdirSync, cpSync, statSync } from 'node:fs';
import path from 'node:path';
import { sleep, ROOT } from './server.mjs';
import { sha256, TYPES } from '../../tools/check-bundle.mjs';

/** Follow the frames of a page. `frame()` is the DevTools session of the newest one, or null. */
export async function watchFrames(page) {
  const frames = [];
  page.cdp.listeners.push((msg) => {
    if (msg.sessionId !== page.sessionId) return;
    if (msg.method === 'Target.attachedToTarget' && msg.params.targetInfo.type === 'iframe') {
      const entry = { sessionId: msg.params.sessionId, url: msg.params.targetInfo.url, problems: [] };
      frames.push(entry);
      page.cdp.send('Runtime.enable', {}, entry.sessionId).catch(() => {});
    }
    if (msg.method === 'Target.detachedFromTarget') {
      const i = frames.findIndex((f) => f.sessionId === msg.params.sessionId);
      if (i !== -1) frames.splice(i, 1);
    }
  });
  page.cdp.listeners.push((msg) => {
    const f = frames.find((x) => x.sessionId === msg.sessionId);
    if (f && msg.method === 'Runtime.exceptionThrown') f.problems.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  });
  await page.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  const api = {
    frames,
    frame: () => frames[frames.length - 1] ?? null,
    async eval(expression) {
      const f = api.frame();
      if (!f) throw new Error(`${page.name}: there is no frame`);
      const r = await page.cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, f.sessionId);
      if (r.exceptionDetails) throw new Error(`${page.name} frame: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    },
    async waitFor(expression, timeout = 8000) {
      const started = Date.now();
      for (;;) {
        let value = false;
        try { value = await api.eval(expression); } catch { /* the frame is loading or gone */ }
        if (value) return value;
        if (Date.now() - started > timeout) throw new Error(`${page.name} frame: timed out waiting for ${expression}`);
        await sleep(40);
      }
    },
    text: (id) => api.eval(`document.getElementById(${JSON.stringify(id)})?.textContent ?? null`),
    click: (id) => api.eval(`document.getElementById(${JSON.stringify(id)}).click()`),
  };
  return api;
}

/** Wait until an expression in the page is true. */
export async function until(page, expression, timeout = 8000) {
  const started = Date.now();
  for (;;) {
    const value = await page.eval(expression);
    if (value) return value;
    if (Date.now() - started > timeout) throw new Error(`${page.name}: timed out waiting for ${expression}`);
    await sleep(40);
  }
}

/** Write manifest.json for a bundle folder from the files in it. */
export function writeManifest(dir, fields) {
  const files = [];
  const walk = (sub) => {
    for (const name of readdirSync(path.join(dir, sub)).sort()) {
      const rel = sub ? `${sub}/${name}` : name;
      if (rel === 'manifest.json') continue;
      if (statSync(path.join(dir, rel)).isDirectory()) { walk(rel); continue; }
      const bytes = readFileSync(path.join(dir, rel));
      files.push({ path: rel, bytes: bytes.length, sha256: sha256(bytes), type: TYPES[path.extname(rel)], origin: 'invented for a check', licence: 'project-owned' });
    }
  };
  walk('');
  const manifest = { contract: 1, kind: 'game', version: 1, title: 'A fixture', entry: 'index.html', engines: [], modes: ['fast', 'calm'], itemTypes: ['number-entry'], roles: [], input: ['keyboard'], audio: 'none', policy: [], files, ...fields };
  writeFileSync(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

const PAGE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>fixture</title></head><body><p id="out"></p><script src="game.js"></script></body></html>\n';
// What every deliberately bad bundle starts with: take the channel, say `ready`, then run `after`.
const PRELUDE = (id) => `
'use strict';
var port = null; var R = window.__r = {}; var send = function (type, fields) { port.postMessage(Object.assign({ gek: 1, type: type }, fields || {})); };
window.addEventListener('message', function (event) {
  if (port || event.source !== window.parent || !event.data || event.data.type !== 'connect' || !event.ports[0]) return;
  port = event.ports[0];
  port.onmessage = function (m) { if (typeof onHost === 'function') onHost(m.data); };
  if (typeof beforeReady === 'function') beforeReady();
  send('ready', { contract: 1, id: ${JSON.stringify(id)}, version: 1 });
});
`;

/** A registry folder holding the real stand-in plus the named bad bundles: { id: scriptBody }. */
export function buildRegistry(dir, bad = {}) {
  cpSync(path.join(ROOT, 'harness', 'fixtures', 'standin'), path.join(dir, 'standin'), { recursive: true });
  for (const [id, body] of Object.entries(bad)) {
    const at = path.join(dir, id, '1');
    mkdirSync(at, { recursive: true });
    writeFileSync(path.join(at, 'index.html'), PAGE);
    writeFileSync(path.join(at, 'game.js'), typeof body === 'string' ? PRELUDE(id) + body : body.raw);
    writeManifest(at, { id });
  }
  return dir;
}
