#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { CDP, sleep, waitFor, startServer } from './cdp-helper.mjs';

const ROOT = process.cwd();
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = path.join(ROOT, 'docs/handoffs/ag-g1-keypad-120-calm');
const ID = 'g1-keypad-120-calm';
const CHOICES_4 = ['Red', 'Blue', 'Green', 'Gold'].map((label, i) => ({ id: `o${i + 1}`, label }));
const CHOICES_3_LONG = [
  { id: 'o1', label: 'A careful helper checks the clue card twice.' },
  { id: 'o2', label: 'Skip every clue and pick the tallest box.' },
  { id: 'o3', label: 'Put the lantern away before reading it.' },
];
const W59 = 'ABCDEF'.split('').map((c, i) => ({ id: `o${i + 1}`, label: 'W'.repeat(59) + c }));
const LONG_PROMPT = 'Read each answer all the way to its last letter before you choose, because the answers start the same way and only the very end of each one is different from the others. When you have found the answer that ends with the letter B, choose it, then press the button to check your answer and keep going.';
const DOT_MATRIX = [
  ['Count these dots: ●●●●● ●●●', 8],
  ['Each dot is one frog. Count the frogs: ●\u00a0●\u00a0●\u00a0●\u00a0●\u00a0\u00a0 ●\u00a0●. Write the number.', 7],
  ['Count the dots: ●\u00a0●\u00a0●\u00a0●\u00a0●\u00a0\u00a0 ●\u00a0●\u00a0●\u00a0●\u00a0●\u00a0\u00a0 ●\u00a0●\u00a0●\u00a0●. Tap the number.', 14],
  ['Pond A: ●\u00a0●\u00a0●\u00a0●   Pond B: ●\u00a0●   Pond A is ___ Pond B.', 0],
  ['Pond A: ●\u00a0●\u00a0●\u00a0●   Pond B: (no dots)   Pond A is ___ Pond B.', 0],
  ['Trixie sorted her treasures. Bones: ●\u00a0●\u00a0●\u00a0●\u00a0●. Shells: ●\u00a0●\u00a0●. How many bones?', 0],
  ['Trixie sorted her treasures. Eggs: (no dots). Rocks: ●\u00a0●\u00a0●\u00a0●\u00a0●\u00a0\u00a0 ●. Shells: ●\u00a0●\u00a0●. How many eggs?', 0],
  ['Cosmo has 14 rocks. Ten in the rack: ●\u00a0●\u00a0●\u00a0●\u00a0●\u00a0\u00a0 ●\u00a0●\u00a0●\u00a0●\u00a0●. Extra: ●\u00a0●\u00a0●\u00a0●.', 0],
  ['Count all to add: ●\u00a0● and ●\u00a0●. 2 + 2 = ___', 0],
  ['Beeper has 5 gears: ●\u00a0●\u00a0●\u00a0●\u00a0○. The ring shows the 1 that Beeper takes away.', 0],
  ['Group A ●●●   Group B ●●', 0],
];

function makeHarness(cdp, bdir) {
  const screens = path.join(BASE, 'screens');
  fs.mkdirSync(screens, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(bdir, 'manifest.json'), 'utf8'));
  const lines = [];
  let problems = 0;
  const note = (ok, msg) => { lines.push(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) problems += 1; };
  const frameRun = (body) => cdp.runExpr(`(() => { const f = document.getElementById('g'); const w = f.contentWindow; const d = f.contentDocument; ${body} })()`);
  const sendHost = (type, payload) => cdp.runExpr(`window.send(${JSON.stringify(type)}, ${JSON.stringify(payload)})`);
  const shot = async (name) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(screens, name), Buffer.from(r.data, 'base64'));
  };
  const load = async (mode, state = null, total = 2, done = 0) => {
    await cdp.runExpr(`window.loadBundle(${JSON.stringify(ID)})`);
    await sendHost('init', { mode, reducedMotion: false, sound: false, preview: true, theme: null, state, itemTypes: manifest.itemTypes, total, done });
    await waitFor(cdp, `window.H.hostState === 'requested'`);
    await frameRun(`w.__imgs=[];w.__texts=[];w.__minPx=999;w.__tenFrames=0;const oT=w.CanvasRenderingContext2D.prototype.fillText;w.CanvasRenderingContext2D.prototype.fillText=function(t,x,y){w.__texts.push(String(t));const m=/([0-9.]+)px/.exec(this.font);if(m)w.__minPx=Math.min(w.__minPx,parseFloat(m[1]));return oT.apply(this,arguments);};const oI=w.CanvasRenderingContext2D.prototype.drawImage;w.CanvasRenderingContext2D.prototype.drawImage=function(img){if(img&&img.src)w.__imgs.push(img.src.split('/').pop());return oI.apply(this,arguments);};const oTF=w.GKLayout.drawTenFrames;w.GKLayout.drawTenFrames=function(){w.__tenFrames+=1;return oTF.apply(this,arguments);};`);
    await waitFor(cdp, `(() => { const w = document.getElementById('g').contentWindow; return w.__imgs.includes('backdrop.webp') && w.__imgs.some(n => n.startsWith('guide-')); })()`, 5000);
  };
  const tapDigits = (digits) => frameRun(`for (const ch of ${JSON.stringify(digits)}) d.getElementById('key-' + ch).click(); return d.getElementById('number').value;`);
  const submitAndRead = async (itemId, expectedNum) => {
    await frameRun(`d.getElementById('play').click();`);
    await waitFor(cdp, `window.H.sent.some(m => m.type === 'answer' && m.itemId === ${JSON.stringify(itemId)})`);
    const ans = await cdp.runExpr(`window.H.sent.find(m => m.type === 'answer' && m.itemId === ${JSON.stringify(itemId)}).value`);
    await sendHost('result', { itemId, correct: true, done: true, feedback: 'Nice.' });
    await waitFor(cdp, `window.H.hostState === 'idle'`);
    await frameRun(`d.getElementById('next').click();`);
    await waitFor(cdp, `window.H.hostState === 'requested'`);
    return { ok: Boolean(ans && ans.number === expectedNum), ans };
  };
  return { lines, getProblems: () => problems, note, frameRun, sendHost, shot, load, tapDigits, submitAndRead };
}

async function runCoreChecks(cdp, port, h) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/host.html` });
  await waitFor(cdp, 'window.readyHost === true');

  await h.load('fast', null, 4, 0);
  await h.sendHost('item', { itemId: 'c1', itemType: 'choose-one', prompt: 'Count these dots: ●●●●● ●●●', data: { options: CHOICES_4 }, tryNumber: 1, role: 'tutorial' });
  await sleep(1800);
  const res = await h.frameRun(`return { timer: !d.getElementById('timer'), btnH: Math.round(d.getElementById('choice-1').getBoundingClientRect().height), leak: w.__texts.some(t => /^8$/.test(t.trim())), drew: w.__tenFrames > 0 };`);
  const skips = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'skipped').length`);
  h.note(res.timer && skips === 0 && res.btnH >= 54 && !res.leak && res.drew, `fast zero-timer/zero-skip, choice h=${res.btnH}px, single ten-frame (${res.drew}), no count leak (${!res.leak})`);
  await h.shot('choose-one-dots-1024x600.png');

  const longHint = 'First look closely at every bright dot inside the ten-frame box on the picture. Next count slowly across the top row from left to right and then across the bottom row. Finally tap the matching big button when you feel ready to move ahead on your friendly trail.';
  await h.frameRun(`d.getElementById('ask-hint').click();`);
  await waitFor(cdp, `window.H.sent.some(m => m.type === 'hint-request')`);
  const before = await cdp.runExpr(`window.H.announces.length`);
  await h.sendHost('hint', { itemId: 'c1', text: longHint });
  await waitFor(cdp, `window.H.announces.length >= ${before + 2}`, 4000);
  const chunks = await cdp.runExpr(`window.H.announces.slice(${before})`);
  h.note(chunks.length >= 2 && chunks.every((c) => c.length <= 200), `long hint chunked into ${chunks.length} announces <=200 chars`);

  await h.frameRun(`d.getElementById('choice-2').click();`);
  await waitFor(cdp, `window.H.sent.some(m => m.type === 'answer' && m.itemId === 'c1')`);
  await h.sendHost('result', { itemId: 'c1', correct: true, done: true, feedback: 'Right.' });
  const fb1 = await h.frameRun(`return d.getElementById('feedback').textContent;`);
  await waitFor(cdp, `window.H.hostState === 'requested'`, 4000);
  h.note(fb1.includes('1 of 8 lanterns lit.'), `1-tap choose-one auto-advances in fast (${JSON.stringify(fb1)})`);

  const dotRes = await h.frameRun(`return ${JSON.stringify(DOT_MATRIX)}.map(([p, want]) => ({ got: w.GKLayout.countPromptDots(p), want }));`);
  const badDots = dotRes.filter((r) => r.got !== r.want);
  h.note(badDots.length === 0, `countPromptDots matrix ${dotRes.length - badDots.length}/${dotRes.length}`);

  for (const [id, prompt, label] of [
    ['mg1', 'Pond A: ●\u00a0●\u00a0●\u00a0●   Pond B: ●\u00a0●   Pond A is ___ Pond B.', 'M1-L05 pond'],
    ['mg2', 'Trixie sorted her treasures. Eggs: (no dots). Bones: ●\u00a0●. How many eggs?', 'M4-L06 labeled/empty'],
  ]) {
    await h.load('calm', null, 2, 0);
    await h.sendHost('item', { itemId: id, itemType: 'choose-one', prompt, data: { options: CHOICES_4 }, tryNumber: 1, role: 'main' });
    await sleep(150);
    const calls = await h.frameRun(`return w.__tenFrames;`);
    h.note(calls === 0, `${label} prompt suppresses ten-frame (calls=${calls})`);
  }
}

async function runKeypadTests(cdp, h) {
  await h.load('calm', null, 10, 0);
  for (const [id, digits, want] of [['n0', '0', 0], ['n21', '21', 21], ['n99', '99', 99], ['n100', '100', 100], ['n119', '119', 119], ['n120', '120', 120]]) {
    await h.sendHost('item', { itemId: id, itemType: 'number-entry', prompt: `Enter ${want} on the keypad.`, data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
    await sleep(50);
    await h.tapDigits(digits);
    const { ok, ans } = await h.submitAndRead(id, want);
    h.note(ok, `keypad maxDigits:3 tapped ${digits} -> ${JSON.stringify(ans)}`);
  }

  await h.sendHost('item', { itemId: 'edge3', itemType: 'number-entry', prompt: 'What number is 100 + 20?', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
  await sleep(100);
  const sizes = await h.frameRun(`const ids=['key-0','key-1','key-2','key-3','key-4','key-5','key-6','key-7','key-8','key-9','key-back','tile-clear','play','number'];return ids.map(i=>{const r=d.getElementById(i).getBoundingClientRect();return{w:Math.round(r.width),h:Math.round(r.height)};});`);
  h.note(sizes.every((s) => s.w >= 54 && s.h >= 54), `keypad controls all >=54x54px (minW=${Math.min(...sizes.map((s) => s.w))}, minH=${Math.min(...sizes.map((s) => s.h))})`);

  const lz = await h.tapDigits('05');
  h.note(lz === '5', `leading zero replaced: tap 0 then 5 -> ${JSON.stringify(lz)}`);
  await h.frameRun(`d.getElementById('tile-clear').click();`);
  const afterClear = await h.frameRun(`return { v: d.getElementById('number').value, r: d.getElementById('picked-number').textContent };`);
  h.note(afterClear.v === '' && afterClear.r === 'Tap digits', `Clear resets input & readout (${JSON.stringify(afterClear)})`);

  await h.frameRun(`d.getElementById('play').click();`);
  const emptyFb = await h.frameRun(`return d.getElementById('feedback').textContent;`);
  h.note(!(await cdp.runExpr(`window.H.sent.some(m => m.type === 'answer' && m.itemId === 'edge3')`)) && emptyFb === 'Tap digits first.', `empty submit blocked (${JSON.stringify(emptyFb)})`);

  await h.tapDigits('1234');
  const capped = await h.frameRun(`return { v: d.getElementById('number').value, fb: d.getElementById('feedback').textContent };`);
  h.note(capped.v === '123' && capped.fb.includes('Up to 3 digits'), `4th digit blocked on maxDigits:3 (${JSON.stringify(capped)})`);

  await h.frameRun(`d.getElementById('key-back').click();`);
  h.note((await h.frameRun(`return d.getElementById('number').value;`)) === '12', 'Backspace trims 123 -> "12"');

  await h.frameRun(`const inp=d.getElementById('number');inp.value='12a';inp.dispatchEvent(new Event('input'));d.getElementById('play').click();`);
  const badFb = await h.frameRun(`return d.getElementById('feedback').textContent;`);
  h.note(!(await cdp.runExpr(`window.H.sent.some(m => m.type === 'answer' && m.itemId === 'edge3')`)) && badFb === 'Use digits 0–9 only.', `non-digit submit blocked (${JSON.stringify(badFb)})`);

  await h.frameRun(`d.getElementById('tile-clear').click();d.getElementById('prompt').focus();for(const k of['1','0','8','Backspace','0'])d.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,bubbles:true}));`);
  h.note((await h.frameRun(`return d.getElementById('number').value;`)) === '100', 'hardware keydown 1-0-8-Backspace-0 -> "100"');

  await h.frameRun(`d.getElementById('tile-clear').click();`);
  await h.tapDigits('120');
  await h.shot('keypad-120-1024x600.png');
  await h.frameRun(`const inp=d.getElementById('number');inp.focus();inp.value='42';inp.dispatchEvent(new Event('input'));inp.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));`);
  await waitFor(cdp, `window.H.sent.some(m => m.type === 'answer' && m.itemId === 'edge3')`);
  const enterAns = await cdp.runExpr(`window.H.sent.find(m => m.type === 'answer' && m.itemId === 'edge3').value`);
  h.note(enterAns.number === 42, `typed 42 + Enter -> ${JSON.stringify(enterAns)}`);

  for (const [id, md, seq, want] of [['md1', 1, '79', 7], ['md2', 2, '854', 85]]) {
    await h.load('calm', null, 1, 0);
    await h.sendHost('item', { itemId: id, itemType: 'number-entry', prompt: `Enter a ${md}-digit number.`, data: { maxDigits: md }, tryNumber: 1, role: 'main' });
    await sleep(50);
    const v = await h.tapDigits(seq);
    const { ok } = await h.submitAndRead(id, want);
    h.note(ok && v === String(want), `maxDigits:${md} tapped ${seq} -> capped ${v} & submitted ${want}`);
  }
}

async function runViewportChecks(cdp, h) {
  for (const [width, height] of [[320, 640], [390, 844], [1024, 600], [1280, 800]]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await h.load('calm', null, 2, 0);
    await h.sendHost('item', { itemId: 'vp-num', itemType: 'number-entry', prompt: 'Write the number one hundred twenty.', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
    await sleep(90);
    await h.tapDigits('120');
    const ov = await h.frameRun(`const doc=d.documentElement;const con=d.getElementById('console');const grid=d.querySelector('.keypad-grid');const rs=[...d.querySelectorAll('#work button,#number')].map(el=>el.getBoundingClientRect());return{iw:w.innerWidth,pageOv:doc.scrollWidth-w.innerWidth,conOv:con.scrollWidth-con.clientWidth,gridOv:grid.scrollWidth-grid.clientWidth,minW:Math.round(Math.min(...rs.map(r=>r.width))),minH:Math.round(Math.min(...rs.map(r=>r.height)))};`);
    h.note(ov.iw === width && ov.pageOv <= 1 && ov.conOv <= 1 && ov.gridOv <= 1 && ov.minW >= 54 && ov.minH >= 54, `keypad ${width}x${height} iw=${ov.iw} overflow=(${ov.pageOv},${ov.conOv},${ov.gridOv}) min=${ov.minW}x${ov.minH}px`);
    if (width === 320 || width === 390) await h.shot(`keypad-120-${width}x${height}.png`);

    await h.load('calm', null, 2, 0);
    await h.sendHost('item', { itemId: 'vp-ch', itemType: 'choose-one', prompt: 'Which choice shows how to be a careful helper?', data: { options: CHOICES_3_LONG }, tryNumber: 1, role: 'main' });
    await sleep(90);
    const cov = await h.frameRun(`const doc=d.documentElement;const con=d.getElementById('console');const rs=[...d.querySelectorAll('#work .choice')].map(el=>el.getBoundingClientRect());return{pageOv:doc.scrollWidth-w.innerWidth,conOv:con.scrollWidth-con.clientWidth,minH:Math.round(Math.min(...rs.map(r=>r.height)))};`);
    h.note(cov.pageOv <= 1 && cov.conOv <= 1 && cov.minH >= 54, `choose-one ${width}x${height} overflow=(${cov.pageOv},${cov.conOv}) minH=${cov.minH}px`);
    if (width === 320) await h.shot('choose-one-320x640.png');
  }

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });
  await h.load('calm', null, 1, 0);
  await h.sendHost('item', { itemId: 'af1', itemType: 'choose-one', prompt: LONG_PROMPT, data: { options: W59 }, tryNumber: 1, role: 'main' });
  await sleep(90);
  h.note(await h.frameRun(`return d.body.classList.contains('answers-first');`), 'answers-first active for 6x59W long options');
}

async function runBossMatrix(cdp, h) {
  const cases = [
    ['0/2-reload', [false, false], 1, 'Questions finished: 2. Starry lanterns wait for light (0 of 2).', false],
    ['1/2-rm', [true, false], -1, 'Questions finished: 2. Starry lanterns glowing partway (1 of 2).', false],
    ['1/2-mr', [false, true], -1, 'Questions finished: 2. Starry lanterns glowing partway (1 of 2).', false],
    ['2/2-resume', [true, true], 1, 'Questions finished: 2. Starry lanterns lit up (2 of 2)!', true],
  ];
  for (const [name, steps, reloadAt, wantText, wantCel] of cases) {
    await h.load('calm', null, 2, 0);
    let lastState = null;
    for (let i = 0; i < steps.length; i += 1) {
      if (i === reloadAt) await h.load('calm', lastState, 2, i);
      const id = `b${i + 1}`;
      await h.sendHost('item', { itemId: id, itemType: 'choose-one', prompt: `Starry show ${i + 1}`, data: { options: CHOICES_4 }, tryNumber: 1, role: 'boss' });
      await h.frameRun(`d.getElementById('choice-1').click();`);
      await waitFor(cdp, `window.H.sent.some(m => m.type === 'answer' && m.itemId === ${JSON.stringify(id)})`);
      await h.sendHost('result', { itemId: id, correct: steps[i], done: true, feedback: '' });
      await waitFor(cdp, `window.H.hostState === 'idle'`);
      lastState = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
      if (i < steps.length - 1) { await h.frameRun(`d.getElementById('next').click();`); await waitFor(cdp, `window.H.hostState === 'requested'`); }
    }
    const beforeAnn = await cdp.runExpr(`window.H.announces.length`);
    await h.sendHost('finished', { summary: { done: 2, text: '' } });
    await waitFor(cdp, `window.H.announces.length > ${beforeAnn}`, 4000);
    if (wantCel) await waitFor(cdp, `document.getElementById('g').contentWindow.__imgs.includes('guide-celebrate.png')`, 3000);
    else await sleep(150);
    const out = await h.frameRun(`return{fb:d.getElementById('feedback').textContent,badge:d.getElementById('role-badge').textContent,prompt:d.getElementById('prompt').textContent,imgs:w.__imgs.slice(-4),minPx:w.__minPx};`);
    const ann = await cdp.runExpr(`window.H.announces.at(-1)`);
    const reset = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
    const cel = out.imgs.includes('guide-celebrate.png');
    h.note(out.fb === ann && out.fb === wantText && out.badge === 'Round finished' && out.prompt === 'Round finished.' && cel === wantCel && reset.boss === 0 && reset.bossSeen === 0, `boss ${name}: fb===announce, ${JSON.stringify(out.fb)}, celebrate=${cel}, reset=(boss:${reset.boss},seen:${reset.bossSeen})`);
    if (name === '2/2-resume') await h.shot('boss-2of2-1024x600.png');
    if (name === '0/2-reload') await h.shot('boss-0of2-reload-1024x600.png');
  }
  const minPx = await h.frameRun(`return w.__minPx;`);
  h.note(minPx >= 18, `canvas text min=${minPx} CSS px (>=18)`);
  const bugs = await cdp.runExpr(`window.H.bugs`);
  const fErrs = await cdp.runExpr(`window.H.frameErrors`);
  h.note(bugs.length === 0 && fErrs.length === 0, `protocol bugs=${bugs.length}, frame errors=${fErrs.length}`);
}

async function main() {
  const bdir = path.join(BASE, `content/games/${ID}/1`);
  const { server, port } = await startServer(ROOT, bdir, ID);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-chrome-ag-g1kp-'));
  const userDataArg = ['--user-data-dir', profile].join('=');
  const chromeArgs = ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-component-update', '--remote-debugging-port=0', userDataArg, 'about:blank'];
  const chrome = spawn(CHROME, chromeArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let cdp = null;
  const pageErrs = [];
  try {
    const wsBase = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error('Chrome debug timeout')), 45000);
      chrome.stderr.on('data', (chunk) => {
        buf += chunk.toString();
        const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(buf);
        if (m) { clearTimeout(timer); resolve(m[1]); }
      });
    });
    const listUrl = wsBase.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*/, '/json/list');
    const targets = await (await fetch(listUrl)).json();
    cdp = new CDP(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    cdp.events.push((ev) => {
      if (ev.method === 'Runtime.exceptionThrown') pageErrs.push(ev.params?.exceptionDetails?.text || 'exception');
      if (ev.method === 'Log.entryAdded' && ev.params?.entry?.level === 'error') pageErrs.push(ev.params.entry.text);
    });
    const h = makeHarness(cdp, bdir);
    await runCoreChecks(cdp, port, h);
    await runKeypadTests(cdp, h);
    await runViewportChecks(cdp, h);
    await runBossMatrix(cdp, h);
    h.note(pageErrs.length === 0, `browser errors=${pageErrs.length}${pageErrs.length ? ' ' + JSON.stringify(pageErrs) : ''}`);
    const report = [...h.lines, '', h.getProblems() === 0 ? 'no problems' : `${h.getProblems()} problem(s)`].join('\n') + '\n';
    fs.writeFileSync(path.join(BASE, 'chrome-check.txt'), report);
    console.log(report);
    if (h.getProblems() > 0) process.exitCode = 1;
  } finally {
    cdp?.close();
    try { chrome.kill('SIGTERM'); } catch { /* already exited */ }
    await sleep(400);
    if (chrome.exitCode === null) {
      try { chrome.kill('SIGKILL'); } catch { /* already exited */ }
    }
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
    server.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
