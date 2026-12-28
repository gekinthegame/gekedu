#!/usr/bin/env node
// Offline Node logic checks for g1-keypad-120-calm (no Chrome needed).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const BDIR = path.join(process.cwd(), 'docs/handoffs/ag-g1-keypad-120-calm-freeze-2/content/games/g1-keypad-120-calm/1');
const read = (f) => fs.readFileSync(path.join(BDIR, f), 'utf8');

// 1. layout.js countPromptDots matrix (11/11)
const layoutCtx = { window: {} };
vm.runInNewContext(read('layout.js'), layoutCtx);
const cpd = layoutCtx.window.GKLayout.countPromptDots;
const MATRIX = [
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
for (const [p, want] of MATRIX) assert.equal(cpd(p), want, `countPromptDots(${JSON.stringify(p)})`);
console.log(`ok   countPromptDots matrix ${MATRIX.length}/${MATRIX.length}`);

// 2. controls.js keypad logic (0..120, leading 0, cap, backspace, clear, validation)
function makeFakeEl(tag, props = {}) {
  const listeners = {};
  const attrs = {};
  return {
    tagName: tag.toUpperCase(),
    value: '',
    textContent: '',
    dataset: {},
    children: [],
    ...props,
    append(...kids) { this.children.push(...kids); },
    setAttribute(k, v) { attrs[k] = v; },
    getAttribute(k) { return attrs[k]; },
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
    dispatch(ev, arg = {}) { for (const fn of listeners[ev] || []) fn(arg); },
    find(pred) {
      if (pred(this)) return this;
      for (const c of this.children) { if (c && typeof c.find === 'function') { const h = c.find(pred); if (h) return h; } }
      return null;
    },
  };
}
const ctrlCtx = { window: {}, document: { createElement: (t) => makeFakeEl(t) } };
vm.runInNewContext(read('controls.js'), ctrlCtx);

function mountKeypad(maxDigits) {
  const work = makeFakeEl('div');
  const feedbackEl = makeFakeEl('p');
  const submitted = [];
  const typed = [];
  const actions = ctrlCtx.window.GKControls.buildNumberTiles({
    work,
    item: { data: { maxDigits } },
    isBlocked: () => false,
    feedbackEl,
    playLabel: 'Light!',
    onTyped: (v) => typed.push(v),
    onSubmit: (v) => submitted.push(v),
  });
  const input = work.find((n) => n.id === 'number');
  const readout = work.find((n) => n.id === 'picked-number');
  const tap = (s) => { for (const ch of s) actions.appendDigit(ch); };
  return { work, input, readout, feedbackEl, submitted, typed, actions, tap };
}

for (const n of [0, 5, 19, 20, 21, 55, 99, 100, 101, 119, 120]) {
  const kp = mountKeypad(3);
  kp.tap(String(n));
  kp.actions.submit();
  assert.equal(JSON.stringify(kp.submitted), JSON.stringify([{ number: n }]), `keypad 0..120 failed for ${n}`);
}
const edge = mountKeypad(3);
edge.tap('05');
assert.equal(edge.input.value, '5');
edge.actions.clear();
assert.equal(edge.input.value, '');
assert.equal(edge.readout.textContent, 'Tap digits');
edge.actions.submit();
assert.equal(edge.submitted.length, 0);
assert.equal(edge.feedbackEl.textContent, 'Tap digits first.');
edge.tap('1234');
assert.equal(edge.input.value, '123');
edge.actions.backspace();
assert.equal(edge.input.value, '12');
edge.input.value = '12a';
edge.actions.submit();
assert.equal(edge.submitted.length, 0);
assert.equal(edge.feedbackEl.textContent, 'Use digits 0–9 only.');
const md1 = mountKeypad(1);
md1.tap('79');
assert.equal(md1.input.value, '7');
md1.actions.submit();
assert.equal(JSON.stringify(md1.submitted), JSON.stringify([{ number: 7 }]));
const md2 = mountKeypad(2);
md2.tap('854');
assert.equal(md2.input.value, '85');
md2.actions.submit();
assert.equal(JSON.stringify(md2.submitted), JSON.stringify([{ number: 85 }]));
console.log('ok   keypad offline logic (0..120, leading-0, cap, backspace, clear, validation, maxDigits 1/2/3)');

// 3. game.js boss lifecycle (G2-3520-1)
function runBoss(steps, reloadAt) {
  let cfg = null;
  const gCtx = { window: { GameScene: { CAP: 8 }, GKCore: { start: (c) => { cfg = c; } } } };
  vm.runInNewContext(read('game.js'), gCtx);
  let lastState = null;
  for (let i = 0; i < steps.length; i += 1) {
    if (i === reloadAt) {
      let cfg2 = null;
      const gCtx2 = { window: { GameScene: { CAP: 8 }, GKCore: { start: (c) => { cfg2 = c; } } } };
      vm.runInNewContext(read('game.js'), gCtx2);
      cfg = cfg2;
      cfg.restore({ v: 1, ...lastState });
    }
    cfg.onItem('boss');
    if (steps[i]) cfg.onRight('boss');
    else cfg.onWrong('boss', true);
    lastState = cfg.saveFields();
  }
  const text = cfg.onFinished('boss');
  return { text, cel: cfg.view().bossCleared, reset: cfg.saveFields() };
}
assert.equal(JSON.stringify(runBoss([false, false], 1)), JSON.stringify({ text: 'Starry lanterns wait for light (0 of 2).', cel: false, reset: { lanterns: 0, groves: 0, stars: 0, boss: 0, bossSeen: 0 } }));
assert.equal(JSON.stringify(runBoss([true, false], -1)), JSON.stringify({ text: 'Starry lanterns glowing partway (1 of 2).', cel: false, reset: { lanterns: 1, groves: 0, stars: 1, boss: 0, bossSeen: 0 } }));
assert.equal(JSON.stringify(runBoss([false, true], -1)), JSON.stringify({ text: 'Starry lanterns glowing partway (1 of 2).', cel: false, reset: { lanterns: 1, groves: 0, stars: 1, boss: 0, bossSeen: 0 } }));
assert.equal(JSON.stringify(runBoss([true, true], 1)), JSON.stringify({ text: 'Starry lanterns lit up (2 of 2)!', cel: true, reset: { lanterns: 2, groves: 0, stars: 2, boss: 0, bossSeen: 0 } }));
console.log('ok   game.js boss lifecycle 4/4 (0/2-reload, 1/2-rm, 1/2-mr, 2/2-resume)');
console.log('\nno problems');
