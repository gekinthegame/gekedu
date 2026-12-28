#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { CDP, sleep, waitFor, startServer } from './cdp-helper.mjs';

const ROOT = process.cwd();
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = path.join(ROOT, 'docs/handoffs/ag-g1-keypad-120-calm-freeze-2');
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

async function pressRealKey(cdp, key) {
  const vk = key === 'Enter' ? 13 : key === 'Backspace' ? 8 : key.charCodeAt(0);
  const code = key === 'Enter' ? 'Enter' : key === 'Backspace' ? 'Backspace' : `Digit${key}`;
  const text = key === 'Enter' ? '\r' : key === 'Backspace' ? undefined : key;
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, text });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  await sleep(30);
}

async function touchEl(cdp, frameRun, id) {
  const pt = await frameRun(`const el=d.getElementById(${JSON.stringify(id)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return{x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};`);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(30);
}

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

async function runCoreAndDotChecks(cdp, port, h) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/host.html` });
  await waitFor(cdp, 'window.readyHost === true');

  await h.load('fast', null, 4, 0);
  await h.sendHost('item', { itemId: 'c1', itemType: 'choose-one', prompt: 'Count these dots: ●●●●● ●●●', data: { options: CHOICES_4 }, tryNumber: 1, role: 'tutorial' });
  await sleep(1600);
  const res = await h.frameRun(`return { timer: !d.getElementById('timer'), btnH: Math.round(d.getElementById('choice-1').getBoundingClientRect().height), leak: w.__texts.some(t => /^8$/.test(t.trim())), drew: w.__tenFrames > 0 };`);
  const skips = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'skipped').length`);
  h.note(res.timer && skips === 0 && res.btnH >= 54 && !res.leak && res.drew, `fast zero-timer/zero-skip, choice h=${res.btnH}px, single ten-frame (${res.drew}), no count leak (${!res.leak})`);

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
  h.note(fb1.includes('1 of 8 lanterns lit.'), `1-tap choose-one auto-advances in fast`);

  const dotRes = await h.frameRun(`return ${JSON.stringify(DOT_MATRIX)}.map(([p, want]) => ({ got: w.GKLayout.countPromptDots(p), want }));`);
  h.note(dotRes.every((r) => r.got === r.want), `countPromptDots matrix ${dotRes.filter((r) => r.got === r.want).length}/${dotRes.length}`);
  for (const [id, prompt, label] of [
    ['mg1', 'Pond A: ●\u00a0●\u00a0●\u00a0●   Pond B: ●\u00a0●   Pond A is ___ Pond B.', 'M1-L05 pond'],
    ['mg2', 'Trixie sorted her treasures. Eggs: (no dots). Bones: ●\u00a0●. How many eggs?', 'M4-L06 labeled/empty'],
  ]) {
    await h.load('calm', null, 2, 0);
    await h.sendHost('item', { itemId: id, itemType: 'choose-one', prompt, data: { options: CHOICES_4 }, tryNumber: 1, role: 'main' });
    await sleep(120);
    const calls = await h.frameRun(`return w.__tenFrames;`);
    h.note(calls === 0, `${label} prompt suppresses ten-frame (calls=${calls})`);
  }
}

async function runRealKeyboardTests(cdp, h) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });

  // #4038 test 1: Real hardware 4, 2, Enter from actual default focus at 1024x600
  await h.load('calm', null, 4, 0);
  await h.sendHost('item', { itemId: 'rk1', itemType: 'number-entry', prompt: 'Type 42 and press Enter.', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
  await sleep(100);
  const initFocus = await h.frameRun(`return d.activeElement?.id || '';`);
  for (const k of ['4', '2', 'Enter']) await pressRealKey(cdp, k);
  await sleep(150);
  const rk1Ans = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'answer' && m.itemId === 'rk1').map(m => m.value)`);
  h.note(initFocus === 'number' && rk1Ans.length === 1 && rk1Ans[0].number === 42, `real key 4-2-Enter from default focus (#${initFocus}) -> ${JSON.stringify(rk1Ans)}`);
  await h.sendHost('result', { itemId: 'rk1', correct: true, done: true, feedback: 'Nice.' });
  await waitFor(cdp, `window.H.hostState === 'idle'`);

  // #4038 test 2: Button activation preserved on #key-1 for Tab users + transition to #number on physical digit typing
  await h.frameRun(`d.getElementById('next').click();`);
  await waitFor(cdp, `window.H.hostState === 'requested'`);
  await h.sendHost('item', { itemId: 'rk2', itemType: 'number-entry', prompt: 'Check button Enter then typing.', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
  await sleep(100);
  await h.frameRun(`d.getElementById('key-1').focus();`);
  await pressRealKey(cdp, 'Enter');
  const afterBtnEnter = await h.frameRun(`return { v: d.getElementById('number').value, f: d.activeElement?.id || '' };`);
  const sentOnBtnEnter = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'answer' && m.itemId === 'rk2').length`);
  h.note(afterBtnEnter.v === '1' && afterBtnEnter.f === 'key-1' && sentOnBtnEnter === 0, `Tab #key-1 + Enter preserves button click (${JSON.stringify(afterBtnEnter)}, sent=${sentOnBtnEnter})`);

  for (const k of ['4', '2', 'Enter']) await pressRealKey(cdp, k);
  await sleep(150);
  const rk2Ans = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'answer' && m.itemId === 'rk2').map(m => m.value)`);
  h.note(rk2Ans.length === 1 && rk2Ans[0].number === 142, `from #key-1 (val=1), real 4-2-Enter transitions to #number -> ${JSON.stringify(rk2Ans)}`);

  // Standard keypad edge cases + 0..120
  await h.load('calm', null, 8, 0);
  for (const [id, digits, want] of [['n0', '0', 0], ['n21', '21', 21], ['n99', '99', 99], ['n100', '100', 100], ['n120', '120', 120]]) {
    await h.sendHost('item', { itemId: id, itemType: 'number-entry', prompt: `Enter ${want}.`, data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
    await sleep(40);
    await h.tapDigits(digits);
    const { ok, ans } = await h.submitAndRead(id, want);
    h.note(ok, `keypad tapped ${digits} -> ${JSON.stringify(ans)}`);
  }
  await h.sendHost('item', { itemId: 'edge', itemType: 'number-entry', prompt: 'What number is 100 + 20?', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
  await sleep(80);
  const lz = await h.tapDigits('05');
  await h.frameRun(`d.getElementById('key-back').click();`);
  const afterBack = await h.frameRun(`return d.getElementById('number').value;`);
  await h.tapDigits('1234');
  const capped = await h.frameRun(`return d.getElementById('number').value;`);
  await h.frameRun(`d.getElementById('tile-clear').click(); d.getElementById('play').click();`);
  const emptyFb = await h.frameRun(`return d.getElementById('feedback').textContent;`);
  await h.tapDigits('120');
  await h.shot('keypad-120-1024x600.png');
  h.note(lz === '5' && afterBack === '' && capped === '123' && emptyFb === 'Tap digits first.', `edge rules ok (05->${lz}, back->${afterBack}, cap->${capped}, empty->${emptyFb})`);
}

async function runViewportAndTouchTests(cdp, h) {
  const sizes = [[320, 568, true], [390, 844, true], [667, 320, true], [820, 640, false], [1024, 600, false], [1280, 800, false]];
  for (const [width, height, mobile] of sizes) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await h.load('calm', null, 2, 0);
    await h.sendHost('item', { itemId: `vp-${width}`, itemType: 'number-entry', prompt: 'Write the number one hundred twenty.', data: { maxDigits: 3 }, tryNumber: 1, role: 'main' });
    await sleep(120);
    const m = await h.frameRun(`
      const doc=d.documentElement;const con=d.getElementById('console');const grid=d.querySelector('.keypad-grid');
      const pTop=Math.round(d.getElementById('prompt').getBoundingClientRect().top);
      const rs=[...d.querySelectorAll('#work button,#number')].map(el=>el.getBoundingClientRect());
      const cRect=d.getElementById('stage-canvas').getBoundingClientRect();
      const domPx=[d.getElementById('prompt'),d.getElementById('status-line'),d.getElementById('number'),d.getElementById('picked-number'),d.getElementById('key-1'),d.getElementById('key-back'),d.getElementById('tile-clear'),d.getElementById('play'),d.getElementById('ask-hint'),d.getElementById('pause-btn')].map(el=>parseFloat(w.getComputedStyle(el).fontSize));
      const limitEl=d.querySelector('.digit-limit');
      return {
        iw:w.innerWidth, sy:Math.round(Math.max(w.scrollY,doc.scrollTop,d.body.scrollTop)), pTop,
        ov:[doc.scrollWidth-w.innerWidth,con.scrollWidth-con.clientWidth,grid.scrollWidth-grid.clientWidth],
        minW:Math.round(Math.min(...rs.map(r=>r.width))), minH:Math.round(Math.min(...rs.map(r=>r.height))),
        srcPx:w.__minPx, renPx:Number((w.__minPx*(cRect.width/960)).toFixed(1)), domMinPx:Math.min(...domPx),
        limitPx:limitEl?parseFloat(w.getComputedStyle(limitEl).fontSize):null,
      };
    `);
    h.note(m.iw === width && m.sy === 0 && m.pTop >= 0 && m.ov.every((x) => x <= 1) && m.minW >= 54 && m.minH >= 54 && m.domMinPx >= 18, `vp ${width}x${height} iw=${m.iw} scrollY=${m.sy} promptTop=${m.pTop} ov=(${m.ov}) min=${m.minW}x${m.minH} dom>=${m.domMinPx}px limit=${m.limitPx}px canvas=${m.srcPx}src/${m.renPx}ren`);
    if (width === 667 || width === 320 || width === 390) await h.shot(`keypad-120-${width}x${height}.png`);

    if (mobile) {
      for (const id of ['key-1', 'key-2', 'key-0', 'play']) await touchEl(cdp, h.frameRun, id);
      await sleep(100);
      const tAns = await cdp.runExpr(`window.H.sent.filter(x => x.type === 'answer' && x.itemId === ${JSON.stringify(`vp-${width}`)}).map(x => x.value)`);
      h.note(tAns.length === 1 && tAns[0].number === 120, `real touch ${width}x${height} submitted 120 once`);
    }
  }

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
  await h.load('calm', null, 1, 0);
  await h.sendHost('item', { itemId: 'vp-ch', itemType: 'choose-one', prompt: 'Which choice shows how to be a careful helper?', data: { options: CHOICES_3_LONG }, tryNumber: 1, role: 'main' });
  await sleep(100);
  const cov = await h.frameRun(`const doc=d.documentElement;const con=d.getElementById('console');const rs=[...d.querySelectorAll('#work .choice')].map(el=>el.getBoundingClientRect());return{ov:[doc.scrollWidth-w.innerWidth,con.scrollWidth-con.clientWidth],minH:Math.round(Math.min(...rs.map(r=>r.height)))};`);
  h.note(cov.ov.every((x) => x <= 1) && cov.minH >= 54, `choose-one 320x640 ov=(${cov.ov}) minH=${cov.minH}px`);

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
    const out = await h.frameRun(`return{fb:d.getElementById('feedback').textContent,badge:d.getElementById('role-badge').textContent,prompt:d.getElementById('prompt').textContent,imgs:w.__imgs.slice(-4)};`);
    const ann = await cdp.runExpr(`window.H.announces.at(-1)`);
    const reset = await cdp.runExpr(`window.H.sent.filter(m => m.type === 'save-state').at(-1).state`);
    const cel = out.imgs.includes('guide-celebrate.png');
    h.note(out.fb === ann && out.fb === wantText && out.badge === 'Round finished' && out.prompt === 'Round finished.' && cel === wantCel && reset.boss === 0 && reset.bossSeen === 0, `boss ${name}: celebrate=${cel}, reset=(boss:${reset.boss},seen:${reset.bossSeen})`);
    if (name === '2/2-resume') await h.shot('boss-2of2-1024x600.png');
    if (name === '0/2-reload') await h.shot('boss-0of2-reload-1024x600.png');
  }
  const bugs = await cdp.runExpr(`window.H.bugs`);
  const fErrs = await cdp.runExpr(`window.H.frameErrors`);
  h.note(bugs.length === 0 && fErrs.length === 0, `protocol bugs=${bugs.length}, frame errors=${fErrs.length}`);
}

async function main() {
  const bdir = path.join(BASE, `content/games/${ID}/1`);
  const { server, port } = await startServer(ROOT, bdir, ID);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gek-chrome-ag-g1kp2-'));
  const userDataArg = ['--user-data-dir', profile].join('=');
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-component-update', '--remote-debugging-port=0', userDataArg, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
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
    await runCoreAndDotChecks(cdp, port, h);
    await runRealKeyboardTests(cdp, h);
    await runViewportAndTouchTests(cdp, h);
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
    if (chrome.exitCode === null) { try { chrome.kill('SIGKILL'); } catch { /* already exited */ } }
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
    server.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
