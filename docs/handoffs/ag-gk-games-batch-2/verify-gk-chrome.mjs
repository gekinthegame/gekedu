#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';

const ROOT = process.cwd();
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-2');
const BUNDLES = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};
const HOST_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>GK Automated Games Host (Freeze 2)</title></head>
<body style="margin:0"><iframe id="g" style="width:100vw;height:100vh;border:0;display:block" allow="autoplay"></iframe>
<script type="module">
import * as P from '/site/js/game-protocol.js';
window.loadBundle = (id) => new Promise((resolve) => {
  const frame = document.getElementById('g');
  const ch = new MessageChannel();
  const state = { id, hostState: 'connecting', paused: false, mode: 'fast', sent: [], bugs: [], announces: [], frameErrors: [] };
  ch.port1.onmessage = (e) => {
    const msg = e.data;
    state.sent.push(msg);
    const shape = P.checkMessage(P.FROM_BUNDLE, msg);
    if (!shape.ok) state.bugs.push('shape: ' + shape.why);
    if (msg.type !== 'ready' && !P.legalNow(msg.type, { state: state.hostState, paused: state.paused, kind: 'game', mode: state.mode })) state.bugs.push('illegal: ' + msg.type);
    if (msg.type === 'save-state' && !P.stateOk(msg.state)) state.bugs.push('bad state');
    if (msg.type === 'announce') {
      if (msg.text.length > 200) state.bugs.push('announce >200: ' + msg.text.length);
      state.announces.push(msg.text);
    }
    if (msg.type === 'ready') { state.hostState = 'starting'; resolve(state); }
    else if (msg.type === 'need-item') state.hostState = 'requested';
    else if (msg.type === 'answer') state.hostState = 'pending';
    else if (msg.type === 'skipped') state.hostState = 'idle';
  };
  frame.onload = () => {
    frame.contentWindow.addEventListener('error', (ev) => state.frameErrors.push(String(ev.message)));
    frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [ch.port2]);
  };
  window.H = state;
  window.send = (type, fields = {}) => {
    const msg = { gek: 1, type, ...fields };
    const shape = P.checkMessage(P.FROM_HOST, msg);
    if (!shape.ok) throw new Error('host msg: ' + shape.why);
    if (!P.HOST_LEGAL[type].includes(state.hostState)) throw new Error('host state: ' + type + ' in ' + state.hostState);
    if (type === 'init') state.hostState = 'idle';
    if (type === 'item') state.hostState = 'showing';
    if (type === 'result') state.hostState = fields.done ? 'idle' : 'showing';
    if (type === 'rejected') state.hostState = 'showing';
    if (type === 'finished') state.hostState = 'finished';
    if (type === 'pause') state.paused = true;
    if (type === 'resume') state.paused = false;
    if (type === 'settings') state.mode = fields.mode;
    ch.port1.postMessage(msg);
  };
  frame.src = '/bundles/' + id + '/index.html?r=' + Math.random().toString(36).slice(2);
});
window.readyHost = true;
</script></body></html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W59 = 'ABCDEF'.split('').map((c, i) => ({ id: `o${i + 1}`, label: 'W'.repeat(59) + c }));
const LONG_PROMPT = 'Read each answer all the way to its last letter before you choose, because the answers start the same way and only the very end of each one is different from the others. When you have found the answer that ends with the letter B, choose it, then press the button to check your answer and keep going.';
const SEASONS = ['Red', 'Blue', 'Green', 'Gold'].map((label, i) => ({ id: `o${i + 1}`, label }));

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0; this.pending = new Map(); this.events = [];
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
      } else for (const fn of this.events) fn(m);
    };
  }
  async open() { if (this.ws.readyState !== WebSocket.OPEN) await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; }); }
  send(method, params = {}) { const id = ++this.seq; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => this.pending.set(id, { resolve: res, reject: rej })); }
  async eval(expression) { const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
  close() { try { this.ws.close(); } catch {} }
}

async function waitFor(cdp, expr, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await cdp.eval(expr)) return; await sleep(50); }
  throw new Error('Timeout waiting for: ' + expr);
}

async function checkOne(cdp, port, id) {
  const bdir = path.join(BASE, `content/games/${id}/1`);
  const manifest = JSON.parse(fs.readFileSync(path.join(bdir, 'manifest.json'), 'utf8'));
  const screens = path.join(BASE, 'screens', id);
  fs.mkdirSync(screens, { recursive: true });
  const lines = []; let problems = 0;
  const note = (ok, msg) => { lines.push(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) problems += 1; };
  const frameEval = (body) => cdp.eval(`(() => { const f = document.getElementById('g'); const w = f.contentWindow; const d = f.contentDocument; ${body} })()`);
  const shot = async (name) => { const r = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(screens, name), Buffer.from(r.data, 'base64')); };

  const errs = [];
  const handler = (ev) => {
    if (ev.method === 'Runtime.exceptionThrown') errs.push(ev.params?.exceptionDetails?.text || 'ex');
    if (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error') errs.push(ev.params.entry.text);
  };
  cdp.events.push(handler);

  const load = async (mode, state = null, total = 2, done = 0) => {
    await cdp.eval(`window.loadBundle(${JSON.stringify(id)})`);
    await cdp.eval(`window.send('init', ${JSON.stringify({ mode, reducedMotion: false, sound: false, preview: true, theme: null, state, itemTypes: manifest.itemTypes, total, done })})`);
    await waitFor(cdp, `window.H.hostState === 'requested'`);
    await frameEval(`
      w.__imgs = []; w.__texts = []; w.__minPx = 999; w.__tenFrames = 0;
      const origT = w.CanvasRenderingContext2D.prototype.fillText;
      w.CanvasRenderingContext2D.prototype.fillText = function(t, x, y) {
        w.__texts.push(String(t));
        const m = /([0-9.]+)px/.exec(this.font);
        if (m) w.__minPx = Math.min(w.__minPx, parseFloat(m[1]));
        return origT.apply(this, arguments);
      };
      const origI = w.CanvasRenderingContext2D.prototype.drawImage;
      w.CanvasRenderingContext2D.prototype.drawImage = function(img) {
        if (img && img.src) w.__imgs.push(img.src.split('/').pop());
        return origI.apply(this, arguments);
      };
      const origTF = w.GKLayout.drawTenFrames;
      w.GKLayout.drawTenFrames = function() { w.__tenFrames += 1; return origTF.apply(this, arguments); };
    `);
  };

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/host.html` });
  await waitFor(cdp, 'window.readyHost === true');

  // 1. Fast mode: ZERO timer / ZERO timeout skips, single-group ● dots draw ten-frame, 1-tap >= 54px
  await load('fast', null, 4, 0);
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'c1', itemType: 'choose-one', prompt: 'Count these dots: ●●●●● ●●●', data: { options: SEASONS }, tryNumber: 1, role: 'tutorial' })})`);
  await sleep(2200);
  const timerGone = await frameEval(`return !d.getElementById('timer');`);
  const skips = await cdp.eval(`window.H.sent.filter(m => m.type === 'skipped').length`);
  const btnH = await frameEval(`return Math.round(d.getElementById('choice-1').getBoundingClientRect().height);`);
  const dotLeak = await frameEval(`return w.__texts.some(t => /^8$/.test(t.trim()));`);
  const singleDrew = await frameEval(`return w.__tenFrames > 0;`);
  note(timerGone && skips === 0 && btnH >= 54 && !dotLeak && singleDrew, `fast zero-timer/zero-skip, choice h=${btnH}px, single ten-frame drawn (${singleDrew}), no dot count leak (${!dotLeak})`);
  await shot('choose-one-dots-1024x600.png');

  // Long hint >200 chars chunking
  const longHint = 'First look closely at every bright dot inside the ten-frame box on the picture. Next count slowly across the top row from left to right and then across the bottom row. Finally tap the matching big button when you feel ready to move ahead on your friendly trail.';
  await frameEval(`d.getElementById('ask-hint').click();`);
  await waitFor(cdp, `window.H.sent.some(m => m.type === 'hint-request')`);
  const beforeHint = await cdp.eval(`window.H.announces.length`);
  await cdp.eval(`window.send('hint', { itemId: 'c1', text: ${JSON.stringify(longHint)} })`);
  await waitFor(cdp, `window.H.announces.length >= ${beforeHint + 2}`, 4000);
  const hDom = await frameEval(`return d.getElementById('hint').textContent;`);
  const hAnn = await cdp.eval(`window.H.announces.slice(${beforeHint})`);
  note(hDom.includes('Finally tap') && hAnn.length >= 2 && hAnn.every((t) => t.length <= 200), `long hint chunked into ${hAnn.length} announces <=200 chars`);

  await frameEval(`d.getElementById('choice-1').click();`);
  await waitFor(cdp, `window.H.hostState === 'pending'`);
  await cdp.eval(`window.send('result', { itemId: 'c1', correct: true, done: true })`);
  await waitFor(cdp, `window.H.hostState === 'requested'`, 8000);
  const c1Fb = await frameEval(`return d.getElementById('feedback').textContent;`);
  note(c1Fb.includes('Yay! Right.'), `1-tap choose-one right answer auto-advances in fast ("${c1Fb}")`);

  // 2. Oversized 0-20 number tiles with 14 grouped ● dots in ten-frames
  await frameEval(`w.__tenFrames = 0;`);
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'n1', itemType: 'number-entry', prompt: 'How many? ●●●●● ●●●●● ●●●●', data: { maxDigits: 2 }, tryNumber: 1, role: 'main' })})`);
  await sleep(250);
  const n1Drew = await frameEval(`return w.__tenFrames > 0;`);
  await shot('tiles-0to20-1024x600.png');
  const tInfo = await frameEval(`
    const count = d.querySelectorAll('.num-tile').length;
    const h = Math.round(d.getElementById('tile-14').getBoundingClientRect().height);
    d.getElementById('tile-14').click();
    const picked = d.getElementById('picked-number').textContent;
    d.getElementById('play').click();
    return { count, h, picked };
  `);
  await waitFor(cdp, `window.H.hostState === 'pending'`);
  const nAns = await cdp.eval(`window.H.sent.filter(m => m.type === 'answer').at(-1).value`);
  note(n1Drew && tInfo.count === 21 && tInfo.h >= 54 && tInfo.picked === 'Picked: 14' && nAns.number === 14, `0-20 tap tiles + double ten-frame (${n1Drew}): count=${tInfo.count}, h=${tInfo.h}px, submit=${JSON.stringify(nAns)}`);
  await cdp.eval(`window.send('result', { itemId: 'n1', correct: true, done: true })`);
  await waitFor(cdp, `window.H.hostState === 'requested'`, 8000);

  // maxDigits: 1 renders 0..9 only
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'n2', itemType: 'number-entry', prompt: 'Pick 5.', data: { maxDigits: 1 }, tryNumber: 1, role: 'bonus' })})`);
  await sleep(150);
  const d1Count = await frameEval(`return d.querySelectorAll('.num-tile').length;`);
  note(d1Count === 10, `maxDigits:1 renders 0-9 tiles only (${d1Count})`);

  const minPx = await frameEval(`const sc = d.getElementById('stage-canvas').getBoundingClientRect().width / 960; return +(w.__minPx * sc).toFixed(2);`);
  note(minPx >= 18, `canvas text min=${minPx} CSS px (>=18)`);

  // 2b. Freeze 2 regression: countPromptDots guard on single-group vs separated/labeled/empty-group/hollow-circle prompts
  await load('calm', null, 3, 0);
  const dotMatrix = await frameEval(`
    const fn = w.GKLayout.countPromptDots;
    return [
      ['single-basic', fn('Count these dots: ●●●●● ●●●'), 8],
      ['single-nbsp', fn('Each dot is one frog. Count the frogs: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●\\u00a0\\u00a0 ●\\u00a0●. Write the number.'), 7],
      ['single-teen', fn('Count the dots: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●\\u00a0\\u00a0 ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●\\u00a0\\u00a0 ●\\u00a0●\\u00a0●\\u00a0●. Tap the number.'), 14],
      ['m1-l05-pond', fn('Pond A: ●\\u00a0●\\u00a0●\\u00a0●   Pond B: ●\\u00a0●   Pond A is ___ Pond B.'), 0],
      ['m1-l05-empty', fn('Pond A: ●\\u00a0●\\u00a0●\\u00a0●   Pond B: (no dots)   Pond A is ___ Pond B.'), 0],
      ['m4-l06-bones', fn('Trixie sorted her treasures. Bones: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●. Shells: ●\\u00a0●\\u00a0●. How many bones?'), 0],
      ['m4-l06-empty', fn('Trixie sorted her treasures. Eggs: (no dots). Rocks: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●\\u00a0\\u00a0 ●. Shells: ●\\u00a0●\\u00a0●. How many eggs?'), 0],
      ['m2-l03-rack', fn('Cosmo has 14 rocks. Ten in the rack: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●\\u00a0\\u00a0 ●\\u00a0●\\u00a0●\\u00a0●\\u00a0●. Extra: ●\\u00a0●\\u00a0●\\u00a0●.'), 0],
      ['m3-l04-and', fn('Count all to add: ●\\u00a0● and ●\\u00a0●. 2 + 2 = ___'), 0],
      ['m3-l01-ring', fn('Beeper has 5 gears: ●\\u00a0●\\u00a0●\\u00a0●\\u00a0○. The ring shows the 1 that Beeper takes away.'), 0],
      ['unlabeled-two-groups', fn('Group A ●●●   Group B ●●'), 0],
    ];
  `);
  const badDot = dotMatrix.filter(([, got, exp]) => got !== exp);
  note(badDot.length === 0, `countPromptDots matrix ${dotMatrix.length - badDot.length}/${dotMatrix.length}${badDot.length ? ' BAD=' + JSON.stringify(badDot) : ''}`);

  // Live canvas check: M1-L05 pond prompt must NOT call drawTenFrames
  await frameEval(`w.__tenFrames = 0;`);
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'mg1', itemType: 'choose-one', prompt: 'Pond A: ●\u00a0●\u00a0●\u00a0●   Pond B: ●\u00a0●   Pond A is ___ Pond B.', data: { options: ['More than', 'Less than', 'Equal to'].map((label, i) => ({ id: 'm' + (i + 1), label })) }, tryNumber: 1, role: 'main' })})`);
  await sleep(200);
  const pondDrew = await frameEval(`return w.__tenFrames;`);
  note(pondDrew === 0, `M1-L05 pond prompt suppresses ten-frame draw (calls=${pondDrew})`);
  if (id === 'k-garden-seed-counter') await shot('m1-l05-no-merge-1024x600.png');

  // Live canvas check: M4-L06 category prompt must NOT call drawTenFrames
  await load('calm', null, 3, 1);
  await frameEval(`w.__tenFrames = 0;`);
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'mg2', itemType: 'number-entry', prompt: 'Trixie sorted her treasures. Bones: ●\u00a0●. Eggs: (no dots). How many eggs?', data: { maxDigits: 1 }, tryNumber: 1, role: 'main' })})`);
  await sleep(200);
  const bonesDrew = await frameEval(`return w.__tenFrames;`);
  note(bonesDrew === 0, `M4-L06 labeled/empty prompt suppresses ten-frame draw (calls=${bonesDrew})`);

  // 3. Boss endings + G2-3520-1 zero-hit reload parity (init/pause/resume/finished with NO item!)
  for (const [label, outcomes, expectSub, expectCelebrate, reloadBeforeFinish] of [
    ['0/2-reload', [false, false], '0 of 2', false, true],
    ['1/2-rm', [true, false], '1 of 2', false, false],
    ['1/2-mr', [false, true], '1 of 2', false, false],
    ['2/2-resume', [true, true], '2 of 2', true, false],
  ]) {
    await load('calm', null, 2, 0);
    await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'b1', itemType: 'choose-one', prompt: 'Boss 1', data: { options: SEASONS }, tryNumber: 1, role: 'boss' })})`);
    await sleep(60); await frameEval(`d.getElementById('choice-1').click();`); await waitFor(cdp, `window.H.hostState === 'pending'`);
    await cdp.eval(`window.send('result', { itemId: 'b1', correct: ${outcomes[0]}, done: true })`);
    await sleep(60);
    if (label === '2/2-resume') {
      const mid = await cdp.eval(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
      await cdp.eval(`window.send('stop')`);
      await load('calm', mid, 2, 1);
    } else {
      await frameEval(`d.getElementById('next').click();`);
      await waitFor(cdp, `window.H.hostState === 'requested'`);
    }
    await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'b2', itemType: 'choose-one', prompt: 'Boss 2', data: { options: SEASONS }, tryNumber: 1, role: 'boss' })})`);
    await sleep(60); await frameEval(`d.getElementById('choice-1').click();`); await waitFor(cdp, `window.H.hostState === 'pending'`);
    await cdp.eval(`window.send('result', { itemId: 'b2', correct: ${outcomes[1]}, done: true })`);
    await sleep(1100);
    if (reloadBeforeFinish) {
      const zSave = await cdp.eval(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
      await cdp.eval(`window.send('stop')`);
      await load('calm', zSave, 2, 2);
      await cdp.eval(`window.send('pause')`);
      await cdp.eval(`window.send('resume')`);
    }
    await frameEval(`w.__imgs = [];`);
    await cdp.eval(`window.send('finished', { summary: { done: 2 } })`);
    await waitFor(cdp, `(window.H.announces.at(-1) || '').startsWith('Questions finished:')`, 3000);
    await sleep(120);
    const ui = await frameEval(`return { badge: d.getElementById('role-badge').textContent, fb: d.getElementById('feedback').textContent, status: d.getElementById('status-line').textContent, imgs: [...new Set(w.__imgs)] };`);
    const ann = await cdp.eval(`window.H.announces.at(-1) || ''`);
    const saved = await cdp.eval(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
    const hasCelebrate = ui.imgs.includes('guide-celebrate.png');
    note(
      ui.badge === 'Round finished' && ui.fb === ann && ui.fb.includes(expectSub) &&
      saved.boss === 0 && saved.bossSeen === 0 && hasCelebrate === expectCelebrate,
      `boss ${label}: fb===announce, "${ui.fb}", celebrate=${hasCelebrate}, reset=(boss:${saved.boss},seen:${saved.bossSeen})`
    );
    if (label === '2/2-resume') await shot('boss-2of2-1024x600.png');
    if (id === 'k-garden-seed-counter' && label === '0/2-reload') await shot('boss-0of2-reload-1024x600.png');
  }

  // 4. answers-first (6x59W) check
  await load('calm', null, 1, 0);
  await cdp.eval(`window.send('item', ${JSON.stringify({ itemId: 'af', itemType: 'choose-one', prompt: LONG_PROMPT, data: { options: W59 }, tryNumber: 1, role: 'main' })})`);
  await sleep(150);
  const afOk = await frameEval(`
    if (d.getElementById('stage-canvas').offsetParent !== null) return 'scene-shown';
    for (const tid of ['choice-1','choice-2','choice-3','choice-4','choice-5','choice-6','ask-hint']) {
      const el = d.getElementById(tid); el.focus();
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > w.innerHeight) return tid + ' clipped';
    }
    return 'ok';
  `);
  note(afOk === 'ok', `answers-first (6x59W long prompt): ${afOk}`);

  const bugs = await cdp.eval('window.H.bugs');
  const ferrs = await cdp.eval('window.H.frameErrors');
  note(bugs.length === 0 && errs.length === 0 && ferrs.length === 0, `protocol bugs=${bugs.length}, errors=${errs.length + ferrs.length}`);

  cdp.events = cdp.events.filter((fn) => fn !== handler);
  const out = `${lines.join('\n')}\n\n${problems ? `${problems} PROBLEMS` : 'no problems'}\n`;
  fs.writeFileSync(path.join(BASE, `chrome-check-${id}.txt`), out);
  console.log(`\n=== ${id} (${problems ? 'FAIL' : 'OK'}) ===\n${out}`);
  return problems;
}

async function main() {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent((req.url || '/').split('?')[0]);
    if (u === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u === '/host.html') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(HOST_HTML); return; }
    if (u === '/site/js/game-protocol.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(fs.readFileSync(path.join(ROOT, 'site/js/game-protocol.js'))); return; }
    const m = /^\/bundles\/([^/]+)\/(.+)$/.exec(u);
    if (m && BUNDLES.includes(m[1])) {
      const root = path.join(BASE, `content/games/${m[1]}/1`);
      const f = path.resolve(root, m[2]);
      if (f.startsWith(root + path.sep) && fs.existsSync(f)) { res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); return; }
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-chrome-ag-gk2-'));
  let proc = null, cdp = null, total = 0;
  try {
    proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${userDataDir}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
    const dport = await new Promise((res, rej) => {
      let s = ''; let done = false;
      const finish = (p) => { if (!done) { done = true; clearInterval(poller); clearTimeout(t); res(p); } };
      const poller = setInterval(() => {
        const dp = path.join(userDataDir, 'DevToolsActivePort');
        if (fs.existsSync(dp)) {
          const line = fs.readFileSync(dp, 'utf8').split('\n')[0].trim();
          if (/^\d+$/.test(line)) finish(Number(line));
        }
      }, 150);
      const t = setTimeout(() => { if (!done) { done = true; clearInterval(poller); rej(new Error('Chrome port timeout: ' + s)); } }, 90000);
      proc.stderr.on('data', (c) => { s += c.toString(); const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(s); if (m) finish(Number(m[1])); });
      proc.on('exit', (code) => { if (!done) { done = true; clearInterval(poller); clearTimeout(t); rej(new Error('Chrome exit ' + code + ': ' + s)); } });
    });
    const targets = await (await fetch(`http://127.0.0.1:${dport}/json/list`)).json();
    cdp = new CDP(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Runtime.enable'); await cdp.send('Page.enable'); await cdp.send('Log.enable');
    for (const id of BUNDLES) total += await checkOne(cdp, port, id);
  } finally {
    if (cdp) cdp.close();
    if (proc) { proc.kill('SIGTERM'); await sleep(500); try { proc.kill('SIGKILL'); } catch {} await sleep(500); }
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
    try { const ps = execSync('ps aux | grep gek-chrome-ag-gk2 | grep -v grep || true').toString().trim(); if (ps) console.warn('SURVIVING:', ps); else console.log('CLEAN_EXIT: zero surviving gek-chrome-ag-gk2 processes'); } catch {}
  }
  process.exit(total ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
