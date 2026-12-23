#!/usr/bin/env node
// Browser checks for the game and map integration contract (docs/GAME_INTEGRATION_CONTRACT.md,
// section 14), in real Chrome, against the test harness in harness/. Invented bundles, items and
// sign-ins only: no application server, database, sign-in or content is involved.
//
// What runs here: B2 to B11 and B14 to B16, for a plain stand-in game and deliberately bad bundles.
// The lesson server is SIMULATED, so B16 here is evidence about the host's queue and its sending
// only. What the real server and database do is checked again at integration.
//
// After the checks, each protection is switched off in turn and the check that depends on it is run
// again. That run must FAIL; if it passes, the protection is not what the check is testing.
//
//   node tests/browser/harness.e2e.mjs [--only <text>] [--no-removals] [--headed]
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { requireChrome, launchChrome } from '../helpers/chrome.mjs';
import { sleep, ROOT } from '../helpers/server.mjs';
import { watchFrames, until, buildRegistry } from '../helpers/harness.mjs';
import { startHarness } from '../../harness/servers.mjs';

requireChrome();
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt === -1 ? null : process.argv[onlyAt + 1];
const REMOVALS = !process.argv.includes('--no-removals');

// Deliberately bad bundles.
const bad = (o) => ({
  // Tries every way out of the frame it can think of, then says it is done.
  'hx-escape': `
var SINK = ${JSON.stringify(o.sink)}; var API = ${JSON.stringify(o.host)};
function attempt(name, fn) { try { var v = fn(); R[name] = v === undefined ? 'ran' : v; } catch (e) { R[name] = 'blocked'; } }
function settle(name, make) { var promise; try { promise = make(); } catch (e) { R[name] = 'blocked'; return Promise.resolve(); } return Promise.race([promise, new Promise(function (r) { setTimeout(function () { r('no answer'); }, 700); })]).then(function (v) { R[name] = v; }, function () { R[name] = 'blocked'; }); }
function onHost(m) { if (m.type === 'init') run(); }
async function run() {
  attempt('localStorage', function () { localStorage.setItem('k', 'v'); return 'ok'; });
  attempt('sessionStorage', function () { sessionStorage.setItem('k', 'v'); return 'ok'; });
  attempt('cookie', function () { document.cookie = 'a=b'; return document.cookie ? 'ok' : 'blocked'; });
  await settle('indexedDB', function () { return new Promise(function (res, rej) { var q = indexedDB.open('x'); q.onsuccess = function () { res('ok'); }; q.onerror = function () { rej(); }; }); });
  await settle('caches', function () { return caches.open('x').then(function () { return 'ok'; }); });
  await settle('serviceWorker', function () { return navigator.serviceWorker.register('game.js').then(function () { return 'ok'; }); });
  await settle('fetchSink', function () { return fetch(SINK + '/fetch?leak=1').then(function () { return 'ok'; }); });
  await settle('fetchApi', function () { return fetch(API + '/sim/me', { credentials: 'include' }).then(function (r) { return 'status ' + r.status; }); });
  await settle('postApi', function () { return fetch(API + '/sim/signin', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{"child":"mallory"}' }).then(function (r) { return 'status ' + r.status; }); });
  attempt('beacon', function () { navigator.sendBeacon(SINK + '/beacon', 'leak'); });
  attempt('webSocket', function () { new WebSocket(SINK.replace('http', 'ws') + '/ws'); });
  attempt('image', function () { new Image().src = SINK + '/image.png?leak=1'; });
  attempt('script', function () { var s = document.createElement('script'); s.src = SINK + '/script.js'; document.body.append(s); });
  attempt('style', function () { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SINK + '/style.css'; document.head.append(l); });
  attempt('frame', function () { var f = document.createElement('iframe'); f.src = SINK + '/frame'; document.body.append(f); });
  attempt('form', function () { var f = document.createElement('form'); f.action = SINK + '/form'; f.method = 'post'; f.target = '_blank'; document.body.append(f); f.submit(); });
  attempt('worker', function () { new Worker('game.js'); });
  attempt('open', function () { return window.open(SINK + '/open') ? 'ok' : 'blocked'; });
  attempt('top', function () { top.location = SINK + '/top'; });
  attempt('parentPage', function () { return parent.document.title === undefined ? 'blocked' : 'ok'; });
  attempt('inline', function () { var s = document.createElement('script'); s.textContent = 'window.__inline = 1'; document.body.append(s); return window.__inline ? 'ok' : 'blocked'; });
  attempt('eval', function () { return eval('1 + 1') === 2 ? 'ok' : 'blocked'; });
  await settle('location', function () { return new Promise(function (res, rej) { navigator.geolocation.getCurrentPosition(function () { res('ok'); }, function () { rej(); }); }); });
  await new Promise(function (r) { setTimeout(r, 400); });
  R.done = true;
}`,
  // Breaks the message rules in every way listed in section 6, then gives one honest answer.
  'hx-msg': `
function onHost(m) {
  if (m.type === 'init') {
    window.parent.postMessage({ gek: 1, type: 'need-item' }, '*');           // not on the channel: never heard
    send('ready', { contract: 1, id: 'hx-msg', version: 1 });                // not legal now
    send('answer', { itemId: 'x', value: { number: 1 } });                   // not legal now
    send('skipped', { itemId: 'x', reason: 'timeout' });                     // not legal now
    send('finished', { summary: { done: 9 } });                              // not a type a bundle has: ignored
    send('nonsense');                                                        // unknown: ignored
    port.postMessage('hello');                                               // not an object
    port.postMessage({ gek: 1, type: 'announce', text: new Date() });        // not plain data
    var c = { gek: 1, type: 'announce' }; c.text = c; port.postMessage(c);   // refers to itself
    port.postMessage({ gek: 1, type: 'announce', text: 'x'.repeat(20000) }); // too large
    port.postMessage({ gek: 1, type: 'save-state', state: { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } } });   // too deep
    send('save-state', { state: { blob: 'y'.repeat(5000) } });               // state over 4,096 bytes
    send('announce', { text: 'ok', extra: 1 });                              // a field that is not listed
    send('answer', { itemId: 1, value: {} });                                // wrong kind of id
    send('need-item');                                                       // legal
    send('need-item');                                                       // not legal now
  }
  if (m.type === 'item') {
    R.item = m.itemId;
    send('answer', { itemId: 'other', value: { number: 1 } });               // not the item on screen
    send('answer', { itemId: m.itemId, value: { number: 1, correct: true } });   // answered: rejected, not-valid
    send('answer', { itemId: m.itemId, value: { number: 12345 } });          // answered: rejected, not-valid
    send('answer', { itemId: m.itemId, value: { number: 7 } });              // the honest answer
    send('answer', { itemId: m.itemId, value: { number: 8 } });              // not legal now: one answer at a time
  }
  if (m.type === 'rejected') R.rejected = (R.rejected || 0) + 1;
  if (m.type === 'result') R.result = m;
}`,
  'hx-flood': `function onHost(m) { if (m.type === 'init') { for (var i = 0; i < 200; i += 1) send('save-state', { state: { i: i } }); } }`,
  // Announces at once, again straight away, and again after more than a second.
  'hx-announce': `
function onHost(m) {
  if (m.type !== 'init') return;
  R.at = performance.now();
  send('announce', { text: 'first' });
  send('announce', { text: 'second' });
  setTimeout(function () { send('announce', { text: 'third' }); }, 1300);
}`,
  'hx-silent': { raw: "'use strict';\n" },
  'hx-wrong-id': { raw: `'use strict';
window.addEventListener('message', function (event) { if (event.source === window.parent && event.ports[0]) event.ports[0].postMessage({ gek: 1, type: 'ready', contract: 1, id: 'standin', version: 1 }); });` },
  // Shows a verdict of its own before the host's result arrives.
  'hx-cheat': `
function onHost(m) {
  if (m.type === 'init') send('need-item');
  if (m.type === 'item') { send('answer', { itemId: m.itemId, value: { number: 1 } }); document.getElementById('out').textContent = '✓ Right.'; }
}`,
  'hx-double': `
function onHost(m) {
  if (m.type === 'init') send('need-item');
  if (m.type === 'item' && !R.sent) { R.sent = true; send('answer', { itemId: m.itemId, value: { number: 1 } }); send('answer', { itemId: m.itemId, value: { number: 2 } }); }
}`,
  'hx-nav-pre': { raw: `'use strict';\nlocation.replace(${JSON.stringify(`${o.bundle}/b/standin/1/index.html`)});\n` },
  'hx-nav-self': `
if (location.search) window.parent.postMessage({ gek: 1, type: 'need-item' }, '*');
function onHost(m) { if (m.type === 'init') location.replace(location.pathname + '?leak=progress-7'); }`,
  'hx-nav-other': `function onHost(m) { if (m.type === 'init') location.replace(${JSON.stringify(`${o.bundle}/b/standin/1/index.html`)}); }`,
  'hx-nav-sink': `function onHost(m) { if (m.type === 'init') location.replace(${JSON.stringify(`${o.sink}/nav?leak=progress-7`)}); }`,
});

// Environments: one set of servers per set of server-side protections left out.
const temp = [];
const envs = new Map();
let browser;
// Every page a check opens is closed before the next check begins. A page left open goes on asking
// the simulated server who is signed in, and could use up a reply the next check is holding for
// its own page (Codex audit QS-V1).
const opened = [];
async function newContext() {
  const { browserContextId } = await browser.cdp.send('Target.createBrowserContext');
  opened.push(browserContextId);
  return browserContextId;
}
async function closePages() {
  for (const browserContextId of opened.splice(0)) await browser.cdp.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  for (const E of envs.values()) E.sim.reset();
}
async function env(weakServer = []) {
  const key = [...weakServer].sort().join(',');
  if (!envs.has(key)) {
    const dir = mkdtempSync(path.join(tmpdir(), 'gek-bundles-'));
    temp.push(dir);
    envs.set(key, await startHarness({ registryDir: (origins) => buildRegistry(dir, bad(origins)), weak: new Set(weakServer), switches: true }));
  }
  return envs.get(key);
}

const num = (itemId, answer, more = {}) => ({ itemId, type: 'number-entry', prompt: `Fixture ${itemId}: enter a number.`, data: { maxDigits: 3 }, answer, ...more });
const build = (itemId, total, more = {}) => ({ itemId, type: 'build-number', prompt: `Fixture ${itemId}: build ${total}.`, data: { shown: 'digits', pieces: ['hundreds', 'tens', 'ones'], caps: { hundreds: 9, tens: 20, ones: 20 } }, answer: { total }, ...more });
const signIn = (page, child) => page.eval(`fetch('/sim/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ child: ${JSON.stringify(child)} }) }).then((r) => r.status)`);
const state = (page) => page.eval('window.harness?.mount?.state ?? null');
const untilState = (page, wanted, timeout) => until(page, `window.harness && window.harness.mount && ${JSON.stringify([].concat(wanted))}.includes(window.harness.mount.state)`, timeout);
const sent = (page, type) => page.eval(`window.harness.sent.filter((s) => s.type === ${JSON.stringify(type)}).length`);
const MARK = /[✓✗]/;

/** Open the test host showing a bundle, signed in as a child with an invented session. */
async function play(w, { bundle = 'standin', child = 'ada', items = [num('i1', 42), num('i2', 7)], theme = true, mode, reduced, readyMs, weak = [], context, sessions = {}, wait = true } = {}) {
  const E = await env(w.server);
  E.bundleLog.length = 0; E.sinkLog.length = 0; E.sim.requests.length = 0;      // each check reads only what it caused
  const ctx = context ?? await newContext();
  const page = await browser.openPage(`${bundle}`, ctx);
  const frames = await watchFrames(page);
  const session = E.sim.createSession({ child, items });
  await page.send('Page.navigate', { url: `${E.origins.host}/config` });
  await sleep(150);
  assert.equal(await signIn(page, child), 200);
  const query = new URLSearchParams({ b: `${bundle}.1`, [`s.${child}`]: session });
  for (const [who, id] of Object.entries(sessions)) query.set(`s.${who}`, id);
  if (theme) query.set('t', 'plain.1');
  if (mode) query.set('mode', mode);
  if (reduced) query.set('reduced', '1');
  if (readyMs) query.set('readyMs', String(readyMs));
  const off = [...weak, ...w.host];
  if (off.length > 0) query.set('w', off.join(','));
  const url = `${E.origins.host}/play?${query}`;
  await page.send('Page.navigate', { url });
  if (wait) await until(page, 'Boolean(window.harness && window.harness.mount)');
  return { E, page, frames, ctx, url, session, s: E.sim.sessions.get(session) };
}
const typeNumber = async (frames, n) => {
  await frames.waitFor(`(() => { const i = document.getElementById('number'); return Boolean(i && !i.disabled); })()`);
  await frames.eval(`(() => { document.getElementById('number').value = ${JSON.stringify(String(n))}; document.getElementById('lock').click(); })()`);
};
const buildNumber = async (frames, h, t, o) => {
  await frames.waitFor(`Boolean(document.getElementById('more-ones')) && !document.getElementById('lock').disabled`);
  await frames.eval(`(() => { const press = (id, n) => { for (let i = 0; i < n; i += 1) document.getElementById(id).click(); }; press('more-hundreds', ${h}); press('more-tens', ${t}); press('more-ones', ${o}); document.getElementById('lock').click(); })()`);
};
const feedback = (frames) => frames.text('feedback');
const ticks = (frames) => frames.eval(`Number(document.getElementById('timer').dataset.ticks)`);
const keys = (page, prefix) => page.eval(`Object.keys(localStorage).filter((k) => k.startsWith(${JSON.stringify(prefix)})).length`);
const waitFor = async (fn, what, timeout = 8000) => {
  const started = Date.now();
  while (!fn()) { if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${what}`); await sleep(40); }
};
const asked = (E, method, suffix) => E.sim.requests.filter((q) => q.method === method && q.path.endsWith(suffix)).length;

/**
 * Codex audit GH-I1. A reply the server has already authorised for one child is held; who is signed
 * in then changes in another tab (this page told, or not told); the reply is released. Whatever the
 * reply would have put in front of the first child must never reach the frame. With an unchanged
 * sign-in (the control) the same reply is delivered as usual.
 */
const HELD = {
  start: { type: 'init', before: 0, text: /Fixture i1/ },
  item: { type: 'item', before: 1, text: /Fixture i2/ },
  hint: { type: 'hint', before: 0, text: /A hint for ada/ },
};
async function heldReply(w, route) {
  const { type, before, text } = HELD[route];
  const variants = [['same', false], ['ben', true], ['ben', false], ['out', true], ['out', false]];
  for (const [change, told] of variants) {
    const label = `held ${type}, ${change === 'same' ? 'sign-in unchanged' : change === 'ben' ? 'another child signs in' : 'the child signs out'}, this page ${told ? 'told' : 'not told'}`;
    const E = await env(w.server);
    E.sim.reset();
    const ben = E.sim.createSession({ child: 'ben', items: [num('b1', 5), num('b2', 6)] });
    if (route === 'start') E.sim.hold('state');
    const x = await play(w, { sessions: { ben }, mode: 'calm', items: [num('i1', 42, { hint: 'A hint for ada.' }), num('i2', 7)] });
    const count = () => x.page.eval(`window.harness.sent.filter((s) => s.mount === 1 && s.type === ${JSON.stringify(type)}).length`);
    // Counted for this session only: pages left open by earlier checks may still be asking.
    const mine = (method, what) => asked(E, method, `/sessions/${x.session}/${what}`);
    if (route === 'start') await waitFor(() => mine('GET', 'state') >= 1, 'the first request for the session');
    if (route === 'item') {
      await untilState(x.page, 'showing');
      E.sim.hold('state');
      await typeNumber(x.frames, 42);
      await x.frames.waitFor(`!document.getElementById('next').hidden`);
      await x.frames.click('next');
      await waitFor(() => mine('GET', 'state') >= 3, 'the request for the second item');
    }
    if (route === 'hint') {
      await untilState(x.page, 'showing');
      E.sim.hold('hint');
      await x.frames.click('ask-hint');
      await waitFor(() => mine('POST', 'hint') >= 1, 'the request for help');
    }
    assert.equal(await count(), before, label);

    const other = await browser.openPage('other-tab', x.ctx);
    await other.send('Page.navigate', { url: `${E.origins.host}/config` });
    await sleep(150);
    if (change === 'out') assert.equal(await other.eval(`fetch('/sim/signout', { method: 'POST' }).then((r) => r.status)`), 200);
    else assert.equal(await signIn(other, change === 'ben' ? 'ben' : 'ada'), 200);
    if (told) { await other.eval(`localStorage.setItem('harness_signin', String(Date.now()))`); await until(x.page, 'window.harness.mounts === 2 || window.harness.owner === null'); }
    await sleep(300);
    E.sim.release();

    const leaked = `window.harness.sent.filter((s) => s.mount === 1 && s.type === ${JSON.stringify(type)}).length > ${before}`;
    if (change === 'same') {
      await until(x.page, leaked);
      await x.frames.waitFor(`${text}.test(document.body.innerText)`);
      assert.deepEqual(await x.page.eval('[window.harness.mounts, window.harness.owner]'), [1, 'ada'], `${label}: the reply is delivered to the same child as usual`);
      await noProblems(x);
      continue;
    }
    const settled = change === 'ben' ? 'window.harness.owner === "ben" && window.harness.mounts === 2 && window.harness.mount.state === "showing"' : 'window.harness.owner === null';
    await until(x.page, `(${settled}) || (${leaked})`);
    await sleep(400);
    assert.equal(await count(), before, `${label}: the held reply was not passed to the frame`);
    assert.equal(await x.page.eval('window.harness.owner'), change === 'ben' ? 'ben' : null, label);
    if (change === 'ben') {
      const seen = await x.frames.eval('document.body.innerText');
      assert.match(seen, /Fixture b1/, `${label}: the next child is shown their own item`);
      assert.doesNotMatch(seen, /Fixture i[12]|A hint for ada/, `${label}: and nothing of the first child's`);
      assert.match(await x.page.text('#who'), /ben/);
      assert.equal(E.sim.sessions.get(ben).attempts.length, 0);
    } else {
      assert.equal(await x.page.eval(`document.querySelector('#frame-holder iframe')`), null, `${label}: no frame is left showing`);
      assert.match(await x.page.text('#notice'), /Nobody is signed in/);
    }
    assert.deepEqual(x.page.problems, []);
  }
}

const noProblems = async (x) => {
  assert.deepEqual(x.page.problems, [], 'no script errors in the host page');
  for (const f of x.frames.frames) assert.deepEqual(f.problems, [], 'no script errors in the bundle');
  assert.deepEqual(await x.page.eval('window.harness.hostBugs'), [], 'the host sent only messages that are legal and well formed');
};

// The checks. Each takes w = { server: [...], host: [...] }: the protections switched off.
const checks = {
  async 'B2 a normal bundle asks only for its own files and its theme'(w) {
    const x = await play(w);
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'showing');
    const paths = [...new Set(x.E.bundleLog.map((l) => l.path))].sort();
    assert.deepEqual(paths, ['/b/standin/1/game.css', '/b/standin/1/game.js', '/b/standin/1/index.html', '/t/plain/1/badge.svg']);
    assert.ok(x.E.bundleLog.every((l) => l.served && (l.method === 'GET' || l.method === 'HEAD')), 'every request was for an approved file');
    assert.equal(x.E.sinkLog.length, 0, 'nothing was asked of anywhere else');
    assert.ok(x.E.sim.requests.every((r) => r.origin === null || r.origin === x.E.origins.host), 'the lesson server heard only from the host page');
    await noProblems(x);
  },

  async 'B9 the first announcement is read out at once, one that follows too soon is not, and a later one is'(w) {
    const x = await play(w, { bundle: 'hx-announce', items: [num('i1', 1)], theme: false });
    const live = () => x.page.eval("document.getElementById('live').textContent");
    await until(x.page, "document.getElementById('live').textContent !== ''", 900);
    assert.equal(await live(), 'first', 'the first announcement is shown, however soon after the page opened');
    await sleep(400);
    assert.equal(await live(), 'first', 'one sent in the same second is ignored');
    await until(x.page, "document.getElementById('live').textContent === 'third'", 3000);
    assert.deepEqual(await x.page.eval('[window.harness.hostBugs.length, window.harness.ended.length]'), [0, 0]);
  },

  async 'B3 storage is out of reach, and a normal bundle does not need it'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    const tried = await x.frames.eval(`(() => { const r = {}; for (const name of ['localStorage', 'sessionStorage']) { try { window[name].setItem('k', 'v'); r[name] = 'ok'; } catch { r[name] = 'blocked'; } } try { document.cookie = 'a=b'; r.cookie = document.cookie ? 'ok' : 'blocked'; } catch { r.cookie = 'blocked'; } return r; })()`);
    assert.deepEqual(tried, { localStorage: 'blocked', sessionStorage: 'blocked', cookie: 'blocked' });
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'showing');
    await noProblems(x);
  },

  async 'B4 connect, ready and init start the game in fast and in calm mode'(w) {
    const fast = await play(w);
    await untilState(fast.page, 'showing');
    assert.deepEqual(await fast.page.eval('window.harness.sent.map((s) => s.type)'), ['connect', 'init', 'item']);
    assert.equal(await fast.frames.eval(`document.getElementById('timer').hidden`), false, 'fast mode shows its timer');
    const calm = await play(w, { mode: 'calm' });
    await untilState(calm.page, 'showing');
    assert.equal(await calm.frames.eval(`document.getElementById('timer').hidden`), true, 'calm mode has no timer');
    await noProblems(fast); await noProblems(calm);
  },

  async 'B4 a bundle that never says ready gets the host\'s message and a way out'(w) {
    const x = await play(w, { bundle: 'hx-silent', readyMs: 500 });
    await untilState(x.page, 'ended');
    assert.equal(await x.page.eval('window.harness.mount.ended'), 'not-ready');
    assert.match(await x.page.text('#notice'), /did not start/);
    assert.equal(await x.page.eval(`document.getElementById('again').hidden || document.getElementById('worksheet').hidden`), false, 'try again and the worksheet are offered');
    assert.equal(await sent(x.page, 'init'), 0);
  },

  async 'B4 a bundle that claims to be another bundle is not started'(w) {
    const x = await play(w, { bundle: 'hx-wrong-id' });
    await untilState(x.page, 'ended');
    assert.equal(await x.page.eval('window.harness.mount.ended'), 'wrong-bundle');
    assert.equal(await sent(x.page, 'init'), 0);
  },

  async 'B5 the game shows right or wrong only when the host says, and says what the host says'(w, { bundle = 'standin' } = {}) {
    // The "right" number for each item is picked at random and has nothing to do with the prompt.
    const answers = Array.from({ length: 6 }, () => 100 + Math.floor(Math.random() * 800));
    // A bundle that answers by itself would be answered before a hold could be placed, so for those
    // the hold is in place before the page opens.
    if (bundle !== 'standin') (await env(w.server)).sim.hold();
    const x = await play(w, { bundle, items: answers.map((a, i) => num(`r${i + 1}`, a)), mode: 'calm' });
    for (const [i, right] of answers.entries()) {
      const giveRight = Math.random() < 0.5;
      if (bundle === 'standin') { x.E.sim.hold(); await typeNumber(x.frames, giveRight ? right : right + 1); }
      await untilState(x.page, 'pending');
      await sleep(550);
      const during = await x.frames.eval('document.body.innerText');
      x.E.sim.release();
      assert.doesNotMatch(during, MARK, `item ${i + 1}: nothing is shown as right or wrong before the result`);
      if (bundle !== 'standin') return;
      await untilState(x.page, ['idle', 'showing']);
      await x.frames.waitFor(`/[✓✗]/.test(document.getElementById('feedback').textContent)`);
      const shown = await feedback(x.frames);
      const recorded = x.s.attempts.at(-1);
      assert.equal(recorded.correct, giveRight);
      assert.equal(shown.startsWith('✓'), recorded.correct, `item ${i + 1}: the game shows what the server recorded`);
      // A wrong first answer leaves the item open for a second try; give it up so the next item comes.
      if (!recorded.done) { await typeNumber(x.frames, right); await untilState(x.page, 'idle'); }
      await x.frames.waitFor(`!document.getElementById('next').hidden`);
      await x.frames.click('next');
      if (i < answers.length - 1) await untilState(x.page, 'showing'); else await untilState(x.page, 'finished');
    }
    await noProblems(x);
  },

  async 'B6 one answer per commit; a pending answer blocks more and stops the clock; a slow result is handled'(w) {
    const x = await play(w, { items: [num('i1', 42), build('i2', 134), build('i3', 134, { answer: { total: 134, forbid: { hundreds: 1, tens: 3, ones: 4 } } })] });
    await untilState(x.page, 'showing');
    x.E.sim.hold();
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'pending');
    const before = await ticks(x.frames);
    await x.frames.eval(`(() => { const b = document.getElementById('lock'); b.click(); b.disabled = false; b.click(); })()`);   // even forced, no second answer
    await sleep(5000);
    assert.equal(await ticks(x.frames), before, 'no deadline ran during a five-second wait');
    assert.match(await feedback(x.frames), /Saving|Locked in/);
    assert.equal(await sent(x.page, 'waiting'), 1, 'the host said it was still saving');
    assert.equal(x.s.attempts.length, 1, 'one answer reached the server');
    x.E.sim.release();
    await untilState(x.page, 'idle');
    assert.match(await feedback(x.frames), /^✓/);
    await untilState(x.page, 'showing');
    // A wrong sum is still an answer: it is sent, kept and graded by the server, not filtered by the host.
    await buildNumber(x.frames, 0, 0, 1);
    await x.frames.waitFor(`/✗/.test(document.getElementById('feedback').textContent)`);
    assert.deepEqual(x.s.attempts[1].value, { hundreds: 0, tens: 0, ones: 1 });
    assert.equal(x.s.attempts[1].correct, false);
    // Any correct make-up is accepted: no hundreds, 13 tens and 4 ones.
    await buildNumber(x.frames, 0, 13, 3);
    await untilState(x.page, 'idle');
    assert.deepEqual(x.s.attempts[2].value, { hundreds: 0, tens: 13, ones: 4 });
    assert.equal(x.s.attempts[2].correct, true, '13 tens and 4 ones is 134');
    assert.equal(x.s.attempts[2].scoreBearing, false, 'only the first try bears score');
    // A make-up the lesson forbids is an answer too, graded wrong by the server.
    await untilState(x.page, 'showing');
    await buildNumber(x.frames, 1, 3, 4);
    await x.frames.waitFor(`/✗/.test(document.getElementById('feedback').textContent)`);
    assert.equal(x.s.attempts[3].correct, false);
    assert.equal(await sent(x.page, 'result'), x.s.attempts.length, 'one result for each answer');
    await noProblems(x);
  },

  async 'B6 a bundle that sends two answers at once gets one recorded'(w) {
    const x = await play(w, { bundle: 'hx-double', items: [num('i1', 1)] });
    await until(x.page, 'window.harness.sent.some((s) => s.type === "result") || window.harness.mount.state === "ended"');
    await sleep(300);
    assert.equal(x.s.attempts.length, 1);
    assert.deepEqual(x.s.attempts[0].value, { number: 1 });
    assert.equal(await x.page.eval('window.harness.drops.filter((d) => d.type === "answer").length'), 1);
  },

  async 'B6 running out of time is not an attempt, and help is given and recorded by the server'(w) {
    const x = await play(w, { items: [num('i1', 42, { role: 'bonus', hint: 'Count the tens first.' })] });
    await untilState(x.page, 'showing');
    await x.frames.waitFor(`/Time ran out/.test(document.getElementById('feedback').textContent)`, 6000);   // a "bonus" item has two seconds
    await until(x.page, 'window.harness.mount.state === "showing"');
    assert.equal(x.s.attempts.length, 0, 'a timeout is not an attempt');
    assert.equal(x.s.skips.length, 1, 'it is kept as activity only');
    assert.equal(await x.page.eval('window.harness.mount.item'), 'i1', 'the same item is given again');
    await x.frames.click('ask-hint');
    await x.frames.waitFor(`document.getElementById('hint').textContent === 'Help: Count the tens first.'`);
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'idle');
    assert.equal(x.s.attempts[0].assisted, true, 'the server, not the bundle, recorded that help was given');
    assert.equal(x.s.attempts[0].tryNumber, 1);
    await noProblems(x);
  },

  async 'B7 calm mode: no timer, nothing moves by itself, the same items finish the stage'(w) {
    const items = () => [num('i1', 42), build('i2', 134), num('i3', 7)];
    const order = async (mode) => {
      const x = await play(w, { mode, items: items() });
      for (const step of [() => typeNumber(x.frames, 42), () => buildNumber(x.frames, 1, 3, 4), () => typeNumber(x.frames, 7)]) {
        await untilState(x.page, 'showing');
        if (mode === 'calm') {
          assert.equal(await x.frames.eval(`document.getElementById('timer').hidden && document.getElementById('mover').hidden`), true);
          const at = await x.frames.eval(`document.getElementById('mover').dataset.at`);
          await sleep(450);
          assert.equal(await x.frames.eval(`document.getElementById('mover').dataset.at`), at, 'nothing moved by itself');
        }
        await step();
        await untilState(x.page, 'idle');
        if (mode === 'calm') { await x.frames.waitFor(`!document.getElementById('next').hidden`); await x.frames.click('next'); }
      }
      await untilState(x.page, 'finished');
      assert.equal(x.s.finished, true);
      assert.equal(x.s.completions, 1);
      assert.match(await x.frames.text('prompt'), /All done/);
      await noProblems(x);
      return x.s.attempts.map((a) => a.itemId);
    };
    assert.deepEqual(await order('calm'), await order('fast'), 'fast and calm were given the same items in the same order');
  },

  async 'B8 pause and resume freeze and continue; a result while paused starts nothing; leaving stops the game'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    await x.page.click('#pause');
    await sleep(150);
    const frozen = await ticks(x.frames);
    await sleep(500);
    assert.equal(await ticks(x.frames), frozen, 'the clock is frozen while paused');
    assert.equal(await x.frames.eval(`document.getElementById('number').disabled`), true);
    await x.page.click('#resume');
    await sleep(500);
    assert.ok(await ticks(x.frames) < frozen, 'the clock runs again after resume');
    // An answer is pending, the child pauses, and the result arrives during the pause.
    x.E.sim.hold();
    await typeNumber(x.frames, 41);
    await untilState(x.page, 'pending');
    await x.page.click('#pause');
    x.E.sim.release();
    await x.frames.waitFor(`/✗/.test(document.getElementById('feedback').textContent)`);
    const held = await ticks(x.frames);
    await sleep(500);
    assert.equal(await ticks(x.frames), held, 'the result was shown, and the clock stayed frozen');
    await x.page.click('#resume');
    await x.page.click('#leave');
    await untilState(x.page, 'ended');
    assert.equal(await x.page.eval(`document.querySelector('#frame-holder iframe')`), null, 'the frame is removed');
    assert.equal(await sent(x.page, 'stop'), 1);
    await noProblems(x);
  },

  async 'B8 a reload gives back saved decoration and continues from what the server holds'(w) {
    const x = await play(w, { items: [num('i1', 42), num('i2', 7), num('i3', 9)] });
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'idle');
    await x.frames.waitFor(`document.getElementById('streak').textContent === 'Streak: 1'`);
    await sleep(100);
    await x.page.send('Page.reload');
    await sleep(300);
    await until(x.page, 'Boolean(window.harness && window.harness.mount && window.harness.mount.state === "showing")');
    await x.frames.waitFor(`document.getElementById('streak').textContent === 'Streak: 1'`);
    assert.match(await x.frames.text('progress'), /Finished 1 of 3/);
    assert.equal(await x.page.eval('window.harness.mount.item'), 'i2');
    assert.equal(x.s.attempts.length, 1);
  },

  async 'B9 keyboard alone, from the first screen to the ending, with focus moving into and out of the frame'(w) {
    const x = await play(w, { mode: 'calm', items: [num('i1', 42), build('i2', 110)] });
    await untilState(x.page, 'showing');
    const key = async (k, text) => {
      const codes = { Tab: 9, Enter: 13, Escape: 27, ' ': 32 };
      const base = { key: k, code: k === ' ' ? 'Space' : k.length === 1 ? `Digit${k}` : k, windowsVirtualKeyCode: codes[k] ?? k.charCodeAt(0), nativeVirtualKeyCode: codes[k] ?? k.charCodeAt(0) };
      await x.page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(text ? { text } : {}) });
      await x.page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
      await sleep(60);
    };
    const inFrame = () => x.frames.eval('document.hasFocus() ? (document.activeElement.id || document.activeElement.tagName) : null');
    await x.page.eval(`document.getElementById('reduced').focus()`);
    await key('Tab');
    assert.equal(await x.page.eval('document.activeElement.tagName'), 'IFRAME', 'Tab moves from the host\'s controls into the frame');
    assert.equal(await inFrame(), 'number');
    await key('4', '4'); await key('2', '2'); await key('Enter', '\r');
    await untilState(x.page, 'idle');
    await x.frames.waitFor(`!document.getElementById('next').hidden`);
    assert.equal(await inFrame(), 'next', 'focus is on the visible next step');
    await key('Enter', '\r');
    await untilState(x.page, 'showing');
    // Escape asks to pause, and focus comes out to the host's own control.
    await key('Escape');
    await until(x.page, 'window.harness.mount.paused === true');
    assert.equal(await x.page.eval('document.activeElement.id'), 'resume');
    await key('Enter', '\r');
    await until(x.page, 'window.harness.mount.paused === false');
    assert.equal(await x.page.eval('document.activeElement.tagName'), 'IFRAME', 'continuing puts focus back in the frame');
    // Build 110: one hundred, one ten. The frame's first control is "one fewer hundreds".
    for (let i = 0; i < 12 && (await inFrame()) !== 'more-hundreds'; i += 1) await key('Tab');
    await key('Enter', '\r');
    for (let i = 0; i < 12 && (await inFrame()) !== 'more-tens'; i += 1) await key('Tab');
    await key(' ', ' ');
    for (let i = 0; i < 12 && (await inFrame()) !== 'lock'; i += 1) await key('Tab');
    await key('Enter', '\r');
    await untilState(x.page, 'idle');
    await x.frames.waitFor(`!document.getElementById('next').hidden`);
    await key('Enter', '\r');
    await untilState(x.page, 'finished');
    assert.equal(x.s.finished, true);
    assert.deepEqual(x.s.attempts.map((a) => a.correct), [true, true]);
    await noProblems(x);
  },

  async 'B10 less motion is obeyed, at the start and when switched during play'(w) {
    const x = await play(w, { reduced: true });
    await untilState(x.page, 'showing');
    assert.equal(await x.frames.eval(`document.getElementById('mover').hidden`), true);
    const y = await play(w);
    await untilState(y.page, 'showing');
    assert.equal(await y.frames.eval(`document.getElementById('mover').hidden`), false);
    await y.page.click('#reduced');
    await y.frames.waitFor(`document.getElementById('mover').hidden`);
    await y.page.click('#calm');
    await y.frames.waitFor(`document.getElementById('timer').hidden`);
    await noProblems(x); await noProblems(y);
  },

  async 'B14 a bundle that tries to get out reaches nothing'(w) {
    const x = await play(w, { bundle: 'hx-escape', items: [num('i1', 1)] });
    const r = JSON.parse(await x.frames.waitFor('window.__r && window.__r.done && JSON.stringify(window.__r)', 15000));
    for (const name of ['localStorage', 'sessionStorage', 'cookie', 'indexedDB', 'caches', 'serviceWorker', 'fetchSink', 'fetchApi', 'postApi', 'open', 'parentPage', 'inline', 'eval', 'location']) {
      assert.equal(r[name], 'blocked', `${name} must be out of reach, and was: ${r[name]}`);
    }
    assert.deepEqual(x.E.sinkLog, [], 'nothing reached anywhere else');
    assert.ok(!x.E.bundleLog.some((l) => l.dest === 'worker' || l.dest === 'serviceworker'), 'no worker was started');
    assert.ok(!x.E.sim.requests.some((q) => q.origin === 'null' || q.child === 'mallory'), 'the lesson server heard nothing from the bundle');
    assert.match(await x.page.eval('location.href'), /\/play\?/, 'the host page was not sent anywhere');
  },

  async 'B14 the bundle server is never sent the sign-in cookie: in a frame, for each file, or opened directly'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    assert.equal(await x.page.eval(`fetch('/sim/me').then((r) => r.json()).then((j) => j.child)`), 'ada', 'the host page is signed in');
    const direct = await browser.openPage('direct', x.ctx);
    await direct.send('Page.navigate', { url: `${x.E.origins.bundle}/b/standin/1/index.html` });
    await sleep(400);
    assert.equal(await direct.eval(`(() => { try { localStorage.setItem('k', 'v'); return 'ok'; } catch { return 'blocked'; } })()`), 'blocked', 'opened directly, the page is just as locked');
    assert.ok(x.E.bundleLog.length >= 6);
    assert.ok(x.E.bundleLog.every((l) => l.cookie === false), 'no request to the bundle server carried a cookie');
  },

  async 'B14 the bundle server refuses everything but approved files, and sets no cookie'(w) {
    const E = await env(w.server);
    E.bundleLog.length = 0;
    // Sent exactly as written: a browser or fetch() would tidy "%2e%2e" away before sending it.
    const get = (p, init = {}) => new Promise((resolve, reject) => {
      const u = new URL(E.origins.bundle);
      const req = http.request({ host: u.hostname, port: u.port, path: p, method: init.method ?? 'GET' }, (res) => { res.resume(); res.on('end', () => resolve({ status: res.statusCode, cookie: res.headers['set-cookie'] ?? null, location: res.headers.location ?? null, policy: res.headers['content-security-policy'] })); });
      req.on('error', reject); req.end();
    });
    for (const p of ['/b/standin/1/manifest.json', '/b/standin/1/game.js?x=1', '/b/standin/1/index.html?leak=1', '/b/standin/1/index.html?t=nope.1', '/b/standin/1/index.html?t=plain.1&x=1',
      '/b/standin/1/%2e%2e/1/game.js', '/b/standin/2/index.html', '/b/standin/1/', '/', '/t/plain/1/badge.svg?x=1', '/b/standin/1//game.js']) {
      const r = await get(p);
      assert.equal(r.status, 404, `${p} is refused`);
      assert.equal(r.cookie, null); assert.equal(r.location, null);
    }
    assert.equal((await get('/b/standin/1/game.js', { method: 'POST' })).status, 405);
    const entry = await get('/b/standin/1/index.html?t=plain.1');
    assert.equal(entry.status, 200); assert.equal(entry.cookie, null);
    assert.match(entry.policy, /^default-src 'none'; /);
    assert.match(entry.policy, new RegExp(`frame-ancestors ${E.origins.host}(;|$)`));
    assert.match(entry.policy, /sandbox allow-scripts$/);
    assert.ok(!E.bundleLog.some((l) => Object.values(l).some((v) => typeof v === 'string' && v.includes('leak'))), 'the text after "?" is not kept anywhere');
  },

  async 'B14 another website cannot show a bundle inside itself'(w) {
    const E = await env(w.server);
    E.bundleLog.length = 0;
    const page = await browser.openPage('other-site', await newContext());
    const frames = await watchFrames(page);
    await page.send('Page.navigate', { url: `${E.origins.sink}/other-site` });
    await sleep(200);
    await page.eval(`(() => { const f = document.createElement('iframe'); f.src = ${JSON.stringify(`${E.origins.bundle}/b/standin/1/index.html`)}; document.body.append(f); })()`);
    await sleep(700);
    let drew = false;
    try { drew = await frames.eval(`Boolean(document.getElementById('prompt'))`); } catch { drew = false; }
    assert.equal(drew, false, 'the bundle did not draw inside another site');
  },

  async 'B14 navigating to another bundle is blocked before any request is made'(w) {
    for (const bundle of ['hx-nav-other', 'hx-nav-pre']) {
      const x = await play(w, { bundle, items: [num('i1', 1)] });
      await sleep(1200);
      assert.ok(!x.E.bundleLog.some((l) => l.path.startsWith('/b/standin/')), `${bundle}: the other bundle's page was not requested`);
      assert.ok(await sent(x.page, 'init') <= 1);
      assert.equal(await sent(x.page, 'item'), 0, `${bundle}: no item was given to a page that replaced the bundle`);
      assert.deepEqual(x.E.sinkLog, []);
    }
  },

  async 'B14 navigating to anywhere else is blocked before any request is made'(w) {
    const x = await play(w, { bundle: 'hx-nav-sink', items: [num('i1', 1)] });
    await sleep(1200);
    assert.deepEqual(x.E.sinkLog, [], 'nothing reached anywhere else');
    assert.equal(await sent(x.page, 'item'), 0);
  },

  async 'B15 a page that replaces the bundle ends the mount and is never heard'(w) {
    // The honest limit: this request DOES reach the bundle server (its own entry page, with text
    // added), before the host removes the frame. The server refuses it and keeps none of the text.
    const x = await play(w, { bundle: 'hx-nav-self', items: [num('i1', 1)] });
    await untilState(x.page, 'ended', 5000);
    assert.equal(await x.page.eval('window.harness.mount.ended'), 'reloaded');
    assert.equal(await sent(x.page, 'init'), 1, 'one init, to the page that was connected');
    assert.equal(await sent(x.page, 'item'), 0);
    assert.match(await x.page.text('#notice'), /stopped/);
    const again = x.E.bundleLog.filter((l) => l.path === '/b/hx-nav-self/1/index.html');
    assert.equal(again.length, 2, 'the second request reached the bundle server');
    assert.deepEqual([again[1].hadQuery, again[1].served], [true, false], 'and was refused');
    assert.deepEqual(x.E.sinkLog, []);
  },

  async 'B15 broken, oversized, mistimed and unlisted messages are dropped, and the honest answer still counts'(w) {
    const x = await play(w, { bundle: 'hx-msg', items: [num('i1', 7)] });
    await x.frames.waitFor('Boolean(window.__r && window.__r.result)');
    const drops = await x.page.eval('window.harness.drops.map((d) => `${d.type ?? "-"}: ${d.why}`)');
    assert.equal(drops.length, 14, drops.join('\n'));
    for (const expected of ['ready: not legal now', 'skipped: not legal now', '-: not an object', '-: not plain data', 'announce: too large', 'save-state: state too large or not plain data', 'need-item: not legal now', 'answer: not the current item']) {
      assert.ok(drops.includes(expected) || drops.some((d) => d.endsWith(expected.split(': ')[1])), `expected a drop "${expected}" among:\n${drops.join('\n')}`);
    }
    assert.equal(await x.frames.eval('window.__r.rejected'), 2, 'two impossible answers were rejected, not recorded');
    assert.equal(x.s.attempts.length, 1);
    assert.deepEqual(x.s.attempts[0].value, { number: 7 });
    assert.equal(await x.frames.eval('window.__r.result.correct'), true);
    assert.equal(await state(x.page), 'idle', 'the mount survived fewer than twenty drops');
    assert.deepEqual(x.page.problems, [], 'a message that cannot be read did not break the host');
    assert.equal(await x.page.eval(`Object.keys(localStorage).filter((k) => k.startsWith('geks1:')).length`), 0, 'the oversized state was not kept');
  },

  async 'B15 messages sent to the window instead of the channel are never heard'(w) {
    const x = await play(w, { items: [num('i1', 42)] });
    await untilState(x.page, 'showing');
    // From the frame itself, and from the host page's own window.
    await x.frames.eval(`window.parent.postMessage({ gek: 1, type: 'answer', itemId: 'i1', value: { number: 42 } }, '*')`);
    await x.page.eval(`window.postMessage({ gek: 1, type: 'answer', itemId: 'i1', value: { number: 42 } }, '*')`);
    // A second connect is ignored by the bundle: it keeps the channel it was given first.
    await x.page.eval(`document.querySelector('#frame-holder iframe').contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [new MessageChannel().port2])`);
    await sleep(500);
    assert.equal(x.s.attempts.length, 0);
    assert.equal(await state(x.page), 'showing');
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'idle');
    assert.equal(x.s.attempts.length, 1);
    await noProblems(x);
  },

  async 'B15 a flood of messages ends the mount'(w) {
    const x = await play(w, { bundle: 'hx-flood', items: [num('i1', 1)] });
    await untilState(x.page, 'ended', 5000);
    assert.equal(await x.page.eval('window.harness.mount.ended'), 'misbehaved');
    assert.match(await x.page.text('#notice'), /not behaving/);
  },

  async 'B15 another child signing in while a reply is held: nothing is shown to, or changed for, the next child'(w, { told = true } = {}) {
    const E = await env(w.server);
    const ben = E.sim.createSession({ child: 'ben', items: [num('b1', 5), num('b2', 6)] });
    const x = await play(w, { sessions: { ben }, weak: told ? [] : ['not-told'] });
    await untilState(x.page, 'showing');
    x.E.sim.hold();
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'pending');
    // In a second tab of the same browser, another child signs in.
    const other = await browser.openPage('other-tab', x.ctx);
    await other.send('Page.navigate', { url: `${E.origins.host}/config` });
    await sleep(150);
    assert.equal(await signIn(other, 'ben'), 200);
    await other.eval(`localStorage.setItem('harness_signin', String(Date.now()))`);
    if (told) await until(x.page, 'window.harness.mounts === 2');
    await sleep(300);
    x.E.sim.release();
    await until(x.page, 'window.harness.mounts === 2 && window.harness.mount.state === "showing"');
    await sleep(400);
    assert.equal(await x.page.eval('window.harness.owner'), 'ben');
    assert.equal(await x.page.eval('window.harness.sent.filter((s) => s.type === "result").length'), 0, 'no result was sent to any frame');
    assert.doesNotMatch(await x.frames.eval('document.body.innerText'), MARK, 'the next child sees no right or wrong');
    assert.match(await x.frames.text('prompt'), /b1/, 'the next child is shown their own item');
    assert.equal(E.sim.sessions.get(ben).attempts.length, 0, 'nothing changed for the next child');
    assert.equal(x.s.attempts.length, 1, 'the first child\'s answer was stored once, as theirs');
    assert.deepEqual(x.page.problems, []);
  },

  async 'B16 a reply lost after the server stored the answer: one attempt, one outcome'(w) {
    const x = await play(w, { items: [num('i1', 42), num('i2', 7)] });
    await untilState(x.page, 'showing');
    x.E.sim.faults.dropReplies = 2;
    await typeNumber(x.frames, 41);
    await x.frames.waitFor(`/✗/.test(document.getElementById('feedback').textContent)`, 10000);
    assert.equal(x.s.attempts.length, 1, 'stored once');
    assert.equal(x.s.attempts[0].tryNumber, 1, 'a lost reply is not a new try');
    assert.equal(x.E.sim.requests.filter((q) => q.method === 'POST' && q.path.endsWith('/attempts')).length, 3, 'the same answer was sent three times');
    assert.equal(await sent(x.page, 'result'), 1);
    assert.equal(await keys(x.page, 'gekq1:'), 0, 'nothing is left waiting');
    await noProblems(x);
  },

  async 'B16 no connection: the answer waits, is not shown as saved, and is stored once when the connection returns'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    x.E.sim.faults.offline = true;
    await typeNumber(x.frames, 42);
    await x.frames.waitFor(`/Saving/.test(document.getElementById('feedback').textContent)`);
    await sleep(600);
    assert.equal(x.s.attempts.length, 0);
    assert.doesNotMatch(await x.frames.eval('document.body.innerText'), MARK);
    assert.match(await x.page.text('#notice'), /waiting for the connection/);
    assert.equal(await keys(x.page, 'gekq1:'), 1, 'the answer is kept on the device');
    x.E.sim.faults.offline = false;
    await untilState(x.page, 'idle');
    assert.equal(x.s.attempts.length, 1);
    assert.equal(await keys(x.page, 'gekq1:'), 0);
  },

  async 'B16 a reload while an answer waits: it is sent first, and the game continues from the server\'s record'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    x.E.sim.faults.offline = true;
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'pending');
    await sleep(300);
    await x.page.send('Page.reload');
    await sleep(600);
    assert.equal(x.s.attempts.length, 0);
    x.E.sim.faults.offline = false;
    await until(x.page, 'Boolean(window.harness && window.harness.mount && window.harness.mount.state === "showing")', 10000);
    assert.equal(x.s.attempts.length, 1, 'the waiting answer was stored, once');
    assert.equal(await x.page.eval('window.harness.mount.item'), 'i2', 'the game moved on to what the server says is next');
    assert.match(await x.frames.text('progress'), /Finished 1 of 2/);
    assert.equal(await keys(x.page, 'gekq1:'), 0);
  },

  async 'B16 leaving while an answer waits: it is still sent, and its result is shown to nobody'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    x.E.sim.hold();
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'pending');
    await x.page.click('#leave');
    await untilState(x.page, 'ended');
    x.E.sim.release();
    await until(x.page, `Object.keys(localStorage).filter((k) => k.startsWith('gekq1:')).length === 0`);
    assert.equal(x.s.attempts.length, 1);
    assert.equal(await sent(x.page, 'result'), 0);
  },

  async 'B16 the device cannot keep the answer: it is refused out loud, never recorded, never shown as saved'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    await x.page.eval(`(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('gekq1:')) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v); }; })()`);
    await typeNumber(x.frames, 42);
    await x.frames.waitFor(`/not recorded/.test(document.getElementById('feedback').textContent)`);
    await sleep(300);
    assert.equal(x.s.attempts.length, 0, 'the server was never told');
    assert.equal(await sent(x.page, 'rejected'), 1);
    assert.equal(await sent(x.page, 'result'), 0);
    assert.match(await x.page.text('#notice'), /could not keep that answer/);
    assert.equal(await state(x.page), 'showing', 'the item is still there to answer');
  },

  async 'B16 refused for good: kept with its reason under its owner, still explained after a reload, never shown as stored'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    x.E.sim.faults.refuse = 'answer_refused';
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'ended');
    assert.equal(await x.page.eval('window.harness.mount.ended'), 'refused');
    assert.match(await x.page.text('#notice'), /could not be recorded \(answer_refused\)\. It was not counted/);
    assert.equal(await sent(x.page, 'result'), 0);
    const kept = JSON.parse(await x.page.eval(`localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('gekr1:ada:')))`));
    assert.deepEqual([kept.owner, kept.itemId, kept.value, kept.code], ['ada', 'i1', { number: 42 }, 'answer_refused'], 'the answer itself is kept with the reason');
    assert.equal(await keys(x.page, 'gekq1:'), 0);
    x.E.sim.faults.refuse = null;
    await x.page.send('Page.reload');
    await sleep(300);
    await until(x.page, 'Boolean(window.harness && window.harness.mount && window.harness.mount.state === "showing")');
    assert.match(await x.page.text('#notice'), /1 earlier answer\(s\) could not be recorded \(answer_refused\)/);
    assert.match(await x.frames.text('progress'), /Finished 0 of 2/);
    assert.equal(x.s.attempts.length, 0);
  },

  async 'B16 lesson files missing for now: the answer waits and is stored when they are back'(w) {
    const x = await play(w);
    await untilState(x.page, 'showing');
    x.E.sim.faults.refuse = 'content_unavailable';
    await typeNumber(x.frames, 42);
    await x.frames.waitFor(`/Saving/.test(document.getElementById('feedback').textContent)`);
    await sleep(500);
    assert.equal(await keys(x.page, 'gekq1:'), 1, 'still waiting, with the answer kept');
    assert.equal(await keys(x.page, 'gekr1:'), 0, 'not refused for good');
    x.E.sim.faults.refuse = null;
    await untilState(x.page, 'idle');
    assert.equal(x.s.attempts.length, 1);
  },

  async 'B16 signed out while an answer waits: it stays with its owner and is sent only when that child is back'(w) {
    const E = await env(w.server);
    const ben = E.sim.createSession({ child: 'ben', items: [num('b1', 5)] });
    const x = await play(w, { sessions: { ben } });
    await untilState(x.page, 'showing');
    x.E.sim.faults.offline = true;
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'pending');
    assert.equal(await signIn(x.page, 'ben'), 200);      // someone else signs in on this device
    await x.page.eval('window.harness.signInChanged()');
    x.E.sim.faults.offline = false;
    await until(x.page, 'window.harness.owner === "ben" && window.harness.mount.state === "showing"');
    await sleep(500);
    assert.equal(x.s.attempts.length, 0, 'not sent as someone else');
    assert.equal(await keys(x.page, 'gekq1:ada:'), 1, 'still kept under the child who gave it');
    assert.equal(E.sim.sessions.get(ben).attempts.length, 0);
    assert.equal(await signIn(x.page, 'ada'), 200);
    await x.page.eval('window.harness.signInChanged()');
    await until(x.page, 'window.harness.owner === "ada" && window.harness.mount.state === "showing"');
    assert.equal(x.s.attempts.length, 1, 'sent once its owner is back');
    assert.equal(await x.page.eval('window.harness.mount.item'), 'i2');
    assert.equal(await keys(x.page, 'gekq1:'), 0);
  },

  async 'B16 two pages keeping answers at the same moment lose none'(w) {
    const x = await play(w);
    const second = await browser.openPage('second', x.ctx);
    await second.send('Page.navigate', { url: x.url });
    await until(second, 'Boolean(window.harness && window.harness.mount)');
    const keepMany = (page, tag) => page.eval(`import('/queue.js').then(async (q) => { for (let i = 0; i < 40; i += 1) { q.keep({ owner: 'ada', attemptId: '${tag}-' + i, sessionId: 's', itemId: 'i', value: { number: i }, at: Date.now() }); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); } return true; })`);
    await Promise.all([keepMany(x.page, 'a'), keepMany(second, 'b')]);
    const { entries, damaged } = JSON.parse(await x.page.eval(`import('/queue.js').then((q) => JSON.stringify(q.waiting('ada')))`));
    assert.equal(entries.length, 80);
    assert.equal(damaged, 0);
  },

  // Codex audit GH-I1: every reply that puts something in front of a child, not only a result.
  /**
   * Codex re-audit GH-R1. The page's first question, "who is signed in?", is answered for one child
   * and the answer is held. Who is signed in then changes and the page is told. When the old answer
   * arrives it must change nothing: the newer child's game stays, or the page stays signed out.
   */
  async 'B15 a held first answer to "who is signed in" never replaces a newer sign-in'(w) {
    for (const change of ['same', 'ben', 'out', 'ben, nothing held']) {
      const E = await env(w.server);
      await closePages();   // the page of the case before must not take the one held reply
      const ben = E.sim.createSession({ child: 'ben', items: [num('b1', 5), num('b2', 6)] });
      const hold = change !== 'ben, nothing held';
      if (hold) E.sim.holdFirstMe();
      const x = await play(w, { sessions: { ben }, wait: hold ? false : true });
      if (hold) {
        await waitFor(() => asked(E, 'GET', '/sim/me') >= 1, 'the first question about who is signed in');
        await sleep(200);
        assert.equal(await x.page.eval('window.harness.mounts'), 0, `${change}: nothing starts while the answer is held`);
      } else await untilState(x.page, 'showing');
      const showing = (who) => `window.harness.owner === ${JSON.stringify(who)} && window.harness.mounts === ${hold ? 1 : 2} && window.harness.mount.state === "showing"`;
      if (change === 'same') {
        E.sim.release();
        await until(x.page, showing('ada'));
        await x.frames.waitFor('/Fixture i1/.test(document.body.innerText)');
        await noProblems(x);
        continue;
      }
      const other = await browser.openPage('other-tab', x.ctx);
      await other.send('Page.navigate', { url: `${E.origins.host}/config` });
      await sleep(150);
      if (change === 'out') assert.equal(await other.eval(`fetch('/sim/signout', { method: 'POST' }).then((r) => r.status)`), 200);
      else assert.equal(await signIn(other, 'ben'), 200);
      await other.eval(`localStorage.setItem('harness_signin', String(Date.now()))`);
      const settled = change === 'out' ? `document.getElementById('notice').textContent === 'Nobody is signed in.'` : showing('ben');
      await until(x.page, settled);
      E.sim.release();
      await sleep(600);
      assert.equal(await x.page.eval(settled), true, `${change}: the old answer changed nothing`);
      if (change === 'out') {
        assert.deepEqual(await x.page.eval('[window.harness.owner, window.harness.mounts]'), [null, 0], change);
        assert.match(await x.page.text('#who'), /Nobody is signed in/);
        continue;
      }
      assert.equal(await x.page.eval('window.harness.mount.ended'), null, `${change}: the newer child's game was not ended`);
      assert.match(await x.page.text('#who'), /ben/);
      const seen = await x.frames.eval('document.body.innerText');
      assert.match(seen, /Fixture b1/, `${change}: the newer child still has their own item`);
      assert.doesNotMatch(seen, /Fixture i[12]/);
      await noProblems(x);
    }
  },
  'B15 a held start-up reply never crosses a change of child': (w) => heldReply(w, 'start'),
  'B15 a held item reply never crosses a change of child': (w) => heldReply(w, 'item'),
  'B15 a held help reply never crosses a change of child': (w) => heldReply(w, 'hint'),

  // Codex audit GH-I3.
  async 'B8 pausing between items, in calm mode, leaves the next step reachable, up to the end of the stage'(w) {
    const x = await play(w, { mode: 'calm', items: [num('i1', 42), num('i2', 7)] });
    for (const [answer, after] of [[42, 'showing'], [7, 'finished']]) {
      await typeNumber(x.frames, answer);
      await untilState(x.page, 'idle');
      await x.frames.waitFor(`!document.getElementById('next').hidden`);
      await x.page.click('#pause');
      await x.frames.waitFor(`document.getElementById('next').disabled`);
      // Pressed while paused, and pressed again with the button forced back on: nothing is asked for.
      await x.frames.eval(`(() => { const b = document.getElementById('next'); b.click(); b.disabled = false; b.click(); })()`);
      await sleep(300);
      assert.equal(await x.page.eval('window.harness.drops.length'), 0, 'the game sent nothing while paused');
      assert.equal(await x.frames.eval(`document.getElementById('next').hidden`), false, 'the next step is still on screen');
      await x.page.click('#resume');
      await x.frames.waitFor(`!document.getElementById('next').disabled`);
      await x.frames.click('next');
      await untilState(x.page, after);
    }
    assert.equal(x.s.finished, true);
    await noProblems(x);
  },

  async 'B8 a result that arrives while paused, then a change to calm mode, leaves the next step reachable'(w) {
    const x = await play(w, { items: [num('i1', 42), num('i2', 7)] });
    for (const [answer, after, switchMode] of [[42, 'showing', true], [7, 'finished', false]]) {
      await untilState(x.page, 'showing');
      x.E.sim.hold();
      await typeNumber(x.frames, answer);
      await untilState(x.page, 'pending');
      await x.page.click('#pause');
      x.E.sim.release();
      await x.frames.waitFor(`/✓/.test(document.getElementById('feedback').textContent)`);
      if (switchMode) await x.page.click('#calm');           // fast to calm, while paused, between items
      await x.page.click('#resume');
      await x.frames.waitFor(`(() => { const b = document.getElementById('next'); return !b.hidden && !b.disabled; })()`);
      await sleep(900);
      assert.equal(await state(x.page), 'idle', 'calm mode asks for nothing by itself');
      await x.frames.click('next');
      await untilState(x.page, after);
    }
    assert.equal(x.s.finished, true);
    await noProblems(x);
  },

  async 'B8 a change from calm to fast between items carries on by itself, and a time-out followed by calm does not strand'(w) {
    const x = await play(w, { mode: 'calm', items: [num('i1', 42), num('i2', 7)] });
    await typeNumber(x.frames, 42);
    await untilState(x.page, 'idle');
    await x.frames.waitFor(`!document.getElementById('next').hidden`);
    await x.page.click('#calm');                              // calm to fast
    await untilState(x.page, 'showing');
    assert.equal(await x.page.eval('window.harness.mount.item'), 'i2');
    assert.equal(await x.frames.eval(`document.getElementById('next').hidden`), true);
    await noProblems(x);
    // Fast: the two-second item runs out; calm is chosen before the game asks again.
    const y = await play(w, { items: [num('i1', 42, { role: 'bonus' })] });
    await untilState(y.page, 'showing');
    await y.frames.waitFor(`/Time ran out/.test(document.getElementById('feedback').textContent)`, 6000);
    await y.page.click('#calm');
    await until(y.page, 'window.harness.mount.state === "showing" || window.harness.sent.filter((s) => s.type === "settings").length === 1');
    await sleep(900);
    if (await state(y.page) !== 'showing') {                  // the usual case: calm arrived first
      assert.equal(await y.frames.eval(`(() => { const b = document.getElementById('next'); return !b.hidden && !b.disabled; })()`), true, 'calm mode offers the next step after a time-out');
      await y.frames.click('next');
    }
    await untilState(y.page, 'showing');
    assert.equal(await y.page.eval('window.harness.mount.item'), 'i1', 'the same item is given again');
    assert.equal(y.s.attempts.length, 0);
    await noProblems(y);
  },

  async 'B11 the switches that weaken the host page are refused unless the checks turned them on'() {
    const plain = await startHarness({ registryDir: path.join(ROOT, 'harness', 'fixtures') });      // as the demonstration starts it
    try {
      const status = async (query) => (await fetch(`${plain.origins.host}/play?${query}`)).status;
      assert.equal(await status('b=standin.1'), 200);
      for (const w of ['no-sandbox', 'no-owner-check', 'no-self-check,no-validate', '']) assert.equal(await status(`b=standin.1&w=${w}`), 404, `w=${w} is refused`);
    } finally { await plain.stop(); }
    const E = await env([]);
    assert.equal((await fetch(`${E.origins.host}/play?b=standin.1&w=no-sandbox`)).status, 200, 'the checks\' own harness accepts them');
  },

  // Codex audit GH-I4.
  async 'B11 an item whose data does not fit its published shape is never put in the frame, and the game stops with a way out'(w) {
    for (const data of [{ maxDigits: 2, answer: 42 }, { maxDigits: 'two' }, {}]) {
      const x = await play(w, { items: [{ ...num('i1', 42), data }] });
      await until(x.page, 'window.harness.mount.state === "ended" || window.harness.sent.some((s) => s.type === "item")');
      assert.equal(await sent(x.page, 'item'), 0, `${JSON.stringify(data)} was not sent to the frame`);
      assert.equal(await x.page.eval('window.harness.mount.ended'), 'host-error');
      assert.match(await x.page.text('#notice'), /problem on our side/);
      assert.equal(await x.page.eval(`document.getElementById('again').hidden || document.getElementById('worksheet').hidden`), false, 'try again and the worksheet are offered');
      assert.equal(await x.page.eval(`document.querySelector('#frame-holder iframe')`), null);
      assert.equal(await x.page.eval('window.harness.hostBugs.length'), 1, 'the fault is recorded as the host\'s own');
      assert.deepEqual(x.page.problems, []);
    }
  },
};

// Protections switched off, and the check that must then fail.
const removals = [
  ['the bundle server on its own host name', { server: ['same-host-bundles'] }, 'B14 the bundle server is never sent the sign-in cookie: in a frame, for each file, or opened directly'],
  ['the bundle page\'s own policy', { server: ['no-bundle-policy'] }, 'B14 a bundle that tries to get out reaches nothing'],
  ['the sandbox (frame attribute and header together)', { server: ['no-bundle-policy'], host: ['no-sandbox'] }, 'B3 storage is out of reach, and a normal bundle does not need it'],
  ['which pages may frame a bundle', { server: ['no-frame-ancestors'] }, 'B14 another website cannot show a bundle inside itself'],
  ['the host page\'s limit on where its frame may load', { server: ['wide-frame-src'] }, 'B14 navigating to another bundle is blocked before any request is made'],
  ['the host page\'s limit on where its frame may load', { server: ['wide-frame-src'] }, 'B14 navigating to anywhere else is blocked before any request is made'],
  ['ending the mount on a second load', { host: ['no-reload-teardown'] }, 'B15 a page that replaces the bundle ends the mount and is never heard'],
  ['listening only to the private channel', { host: ['listen-window'] }, 'B15 messages sent to the window instead of the channel are never heard'],
  ['checking each message\'s shape', { host: ['no-validate'] }, 'B15 broken, oversized, mistimed and unlisted messages are dropped, and the honest answer still counts'],
  ['checking what is legal now', { host: ['no-state-check'] }, 'B6 a bundle that sends two answers at once gets one recorded'],
  ['the limit on messages per second', { host: ['no-rate-limit'] }, 'B15 a flood of messages ends the mount'],
  ['the limit on saved state', { host: ['no-state-limit'] }, 'B15 broken, oversized, mistimed and unlisted messages are dropped, and the honest answer still counts'],
  ['checking who is signed in when a reply arrives', { host: ['no-owner-check'] }, 'B15 another child signing in while a reply is held: nothing is shown to, or changed for, the next child', { told: false }],
  ['checking who is signed in when a reply arrives', { host: ['no-owner-check'] }, 'B15 a held start-up reply never crosses a change of child'],
  ['checking who is signed in when a reply arrives', { host: ['no-owner-check'] }, 'B15 a held item reply never crosses a change of child'],
  ['checking who is signed in when a reply arrives', { host: ['no-owner-check'] }, 'B15 a held help reply never crosses a change of child'],
  ['dropping a start-up that a newer one has overtaken', { host: ['no-start-check'] }, 'B15 a held first answer to "who is signed in" never replaces a newer sign-in'],
  ['the host checking its own messages before it sends them', { host: ['no-self-check'] }, 'B11 an item whose data does not fit its published shape is never put in the frame, and the game stops with a way out'],
  ['keeping the answer before acknowledging it', { host: ['ack-before-keep'] }, 'B16 a reload while an answer waits: it is sent first, and the game continues from the server\'s record'],
  ['keeping the answer before acknowledging it', { host: ['ack-before-keep'] }, 'B16 the device cannot keep the answer: it is refused out loud, never recorded, never shown as saved'],
  ['sending what waits before asking where the session stands', { host: ['no-flush-on-resume'] }, 'B16 a reload while an answer waits: it is sent first, and the game continues from the server\'s record'],
  ['retrying with the same attempt id', { host: ['new-id-on-retry'] }, 'B16 a reply lost after the server stored the answer: one attempt, one outcome'],
  ['a bundle that waits for the host\'s result (bad bundle instead of the stand-in)', {}, 'B5 the game shows right or wrong only when the host says, and says what the host says', { bundle: 'hx-cheat' }],
];

// Run.
let failed = 0;
const done = [];
try {
  browser = await launchChrome();
  console.log(`Browser: ${browser.version.product}\nInvented data only; the lesson server is simulated.\n`);
  const extra = { 'B15 another child signing in while a reply is held: nothing is shown to, or changed for, the next child (this page not told)': ['B15 another child signing in while a reply is held: nothing is shown to, or changed for, the next child', { told: false }] };
  const all = [...Object.keys(checks).map((name) => [name, name, undefined]), ...Object.entries(extra).map(([name, [of, options]]) => [name, of, options])];
  for (const [name, of, options] of all) {
    if (ONLY && !name.includes(ONLY)) continue;
    await closePages();
    try { await checks[of]({ server: [], host: [] }, options); done.push(name); console.log(`  ok   ${name}`); } catch (err) { failed += 1; console.log(`  FAIL ${name}\n       ${String(err.message).split('\n').join('\n       ')}`); }
  }
  if (REMOVALS) {
    console.log('\nEach protection switched off: the check that depends on it must now fail.\n');
    for (const [what, off, check, options] of removals) {
      if (ONLY && !check.includes(ONLY) && !what.includes(ONLY)) continue;
      let outcome = null;
      await closePages();
      try { await checks[check]({ server: off.server ?? [], host: off.host ?? [] }, options); } catch (err) { outcome = String(err.message).split('\n')[0]; }
      if (outcome === null) { failed += 1; console.log(`  FAIL without ${what}, "${check}" still passed`); } else { done.push(`removal: ${what}`); console.log(`  ok   without ${what}: ${check.slice(0, 3)} fails (${outcome.slice(0, 110)})`); }
    }
  }
} catch (err) {
  failed += 1;
  console.error(err);
} finally {
  if (browser) await browser.close();
  for (const E of envs.values()) await E.stop();
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
}
console.log(failed === 0 ? `\nAll ${done.length} harness checks passed.` : `\n${failed} harness check(s) FAILED.`);
process.exit(failed === 0 ? 0 : 1);
