// What the window's 5-second timer asks for, with a clock of its own (nothing really waits).
// Runs the real text of app.js, before and after the change:
//   node window-poll-check.mjs <app-before.js> <app-after.js> [<app-round-2.js>]
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const [before, after, round2] = process.argv.slice(2).map((file) => readFileSync(file, 'utf8'));
const cut = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `not found: ${from}`);
  return text.slice(start, end);
};

/** A window whose privacy scan takes `scanMs`; `tick` is what the timer does every 5 s. */
async function run(text, tick, { scanMs, minutes = 30, fails = false, at = {} }) {
  let now = 0;
  const due = [];
  const wait = (ms) => new Promise((resolve) => { due.push({ at: now + ms, resolve }); });
  const scans = [];
  let open = 0;
  let most = 0;
  const context = vm.createContext({
    performance: { now: () => now },
    loadStats: async () => {},
    keepQuiet: () => {},
    quietly: async (action) => { try { await action(); } catch { /* shown to the user */ } },
    refreshPrivacyBody: async () => {
      const scan = { from: now, to: null };
      scans.push(scan);
      open += 1;
      most = Math.max(most, open);
      await wait(scanMs);
      open -= 1;
      scan.to = now;
      if (fails) throw new Error('scan failed');
    },
  });
  vm.runInContext(cut(text, 'let privacyRunning = false;', 'async function refreshPrivacyBody'), context);
  const end = minutes * 60000;
  for (let t = 5000; t <= end; t += 5000) due.push({ at: t, resolve: () => vm.runInContext(tick, context) });
  for (const [t, code] of Object.entries(at)) due.push({ at: Number(t), resolve: () => vm.runInContext(code, context) });
  while (due.length) {
    due.sort((a, b) => a.at - b.at);
    const next = due.shift();
    if (next.at > end) break;
    now = next.at;
    next.resolve();
    for (let i = 0; i < 20; i += 1) await null;
  }
  const busy = scans.reduce((sum, s) => sum + (s.to ?? end) - s.from, 0) / end;
  return { scans, most, busy };
}

const OLD = 'refreshPrivacy()';
const NEW = 'quietly(pollPrivacy)';
const show = (name, r) => console.log(`${name}: ${r.scans.length} scans in 30 minutes, busy ${(r.busy * 100).toFixed(1)} % of the time`);

for (const scanMs of [100, 1000, 5200, 60000]) {
  const old = await run(before, OLD, { scanMs });
  const now = await run(after, NEW, { scanMs });
  show(`scan ${scanMs} ms, before`, old);
  show(`scan ${scanMs} ms, after `, now);
  assert.equal(now.most, 1);
  if (scanMs >= 250) assert.ok(now.busy < 0.11, 'at most a twentieth, or one scan in ten minutes');
  else assert.equal(now.scans.length, old.scans.length, 'a fast scan is made at every tick, as before');
}
assert.ok((await run(before, OLD, { scanMs: 5200 })).busy > 0.95, 'control: the old poll never rests');
console.log('ok  a slow scan is followed by a pause; a fast one is made as often as before');

const failing = await run(after, NEW, { scanMs: 5200, fails: true });
assert.ok(failing.busy < 0.06 && failing.scans.length > 5);
console.log('ok  the same when every scan fails, and it goes on trying');

// Choosing a record (refreshPrivacy) in the middle of the pause is answered at once...
const chosen = await run(after, NEW, { scanMs: 5200, at: { 40000: 'refreshPrivacy()' } });
assert.ok(chosen.scans.some((s) => s.from === 40000));
// ...and during a scan by one more scan right after it.
const during = await run(after, NEW, { scanMs: 5200, at: { 7000: 'refreshPrivacy()', 8000: 'refreshPrivacy()' } });
assert.deepEqual(during.scans.slice(0, 2).map((s) => s.from), [5000, 10200]);
assert.ok(during.scans[2].from > 100000);
console.log('ok  what the user does is never made to wait for the pause');

// The panel's own code for a session and for a record, with a server that answers late.
// This is the order in which round 2 lost what the user had chosen (Codex, room #1290).
async function panel(text, tick, { metaFails, at, seconds }) {
  let now = 0;
  const due = [];
  const asked = [];
  const told = [];
  const kept = [];
  const shown = [];
  const element = () => ({
    append() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
  });
  const context = vm.createContext({
    state: { selected: 'session:A', root: 'A', fullGraph: null },
    performance: { now: () => now },
    byId: element, node: element, clear() {}, shortCid: (cid) => cid, isSynthetic: () => false,
    loadStats: async () => {}, privacyClearAction() {}, privacyBlockers() {}, privacyRefence() {},
    privacyPublishActions: (_panel, _target, info) => shown.push(info.root),
    passwordSetupAction: element, passwordAction: element,
    notice: (words) => told.push(`${now} ${words}`),
    keepQuiet: (where, error) => kept.push(`${now} ${error.message}`),
    getJson: async (url) => {
      const target = url === '/api/meta' ? 'session' : decodeURIComponent(url.split('cid=')[1]);
      asked.push(`${now} ${target}`);
      await new Promise((resolve) => { due.push({ at: now + 5200, resolve }); });
      if (target === 'session' && metaFails) throw new Error(`${target} failed`);
      return { password_set: true, root: target, blocking_locks: [], reachable_node_count: 1, file_count: 0 };
    },
  });
  vm.runInContext('let privacySeq = 0; function setSelected(cid) { state.selected = cid; privacySeq++; }', context);
  vm.runInContext(cut(text, 'async function quietly(action)', '// A failure that'), context);
  vm.runInContext(cut(text, 'async function renderSessionPrivacy(', '// The privacy panel runs'), context);
  vm.runInContext(cut(text, 'let privacyRunning = false;', '// Clear for export:'), context);
  const end = seconds * 1000;
  for (let t = 5000; t <= end; t += 5000) due.push({ at: t, resolve: () => vm.runInContext(tick, context) });
  for (const [t, cid] of at) due.push({ at: t, resolve: () => vm.runInContext(`setSelected('${cid}'); refreshPrivacy()`, context) });
  while (due.length) {
    due.sort((a, b) => a.at - b.at);
    const next = due.shift();
    if (next.at > end) break;
    now = next.at;
    next.resolve();
    for (let i = 0; i < 40; i += 1) await null;
  }
  return { asked, told, kept, shown };
}

const chooseB = { metaFails: true, at: [[7000, 'B']], seconds: 30 };
const old = await panel(before, OLD, chooseB);
assert.deepEqual(old.asked.slice(0, 2), ['5000 session', '15000 B']);
if (round2) {
  const lost = await panel(round2, NEW, { ...chooseB, seconds: 200 });
  assert.deepEqual(lost.asked.slice(0, 2), ['5000 session', '115000 B'], 'control: round 2 made B wait');
  console.log('ok  control: round 2 asked for B only at 115 s');
}
const now = await panel(after, NEW, chooseB);
assert.deepEqual(now.asked, ['5000 session', '10200 B']);
assert.deepEqual([now.shown, now.told, now.kept], [['B'], [], ['10200 session failed']]);
console.log('ok  B, chosen while a session scan fails, is asked for right after the failure');

const many = await panel(after, NEW, { metaFails: true, at: [[6000, 'B'], [7000, 'C'], [8000, 'D']], seconds: 30 });
assert.deepEqual([many.asked, many.shown], [['5000 session', '10200 D'], ['D']]);
console.log('ok  of several choices during a failing scan only the last is asked for, once');

const alone = await panel(after, NEW, { metaFails: true, at: [], seconds: 300 });
assert.deepEqual(alone.asked, ['5000 session', '115000 session', '225000 session']);
assert.deepEqual(alone.told, ['10200 session failed', '120200 session failed', '230200 session failed']);
console.log('ok  a scan that always fails is tried again only after the pause, and the user is told');

// The second scan fails as well: no third, and its error is told, not kept quiet.
const both = await panel(after, NEW, { metaFails: true, at: [[7000, 'session:B']], seconds: 100 });
assert.deepEqual(both.asked, ['5000 session', '10200 session']);
assert.deepEqual([both.kept, both.told], [['10200 session failed'], ['15400 session failed']]);
console.log('ok  when the chosen one fails too, the user is told and it stops there');
