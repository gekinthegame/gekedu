// What the answer-queue Chrome checks share (docs/ANSWER_QUEUE_REPAIR.md, acceptance checks).
//
// Every check runs real pages of the real site against the real server. Three kinds of test
// equipment are added around the pages, and none of it changes the application's code:
//   * a gate on the page's network calls, to keep a request back before it leaves or a reply back
//     after it arrives, and to list what was sent;
//   * a driver that calls the page's own queue module (the same module instance the page uses);
//   * for an "old page", Chrome answers that one tab's requests for site files from the copy of
//     the site kept from before the repair, and Chrome's debugger stops it at chosen lines.
import assert from 'node:assert/strict';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { launchChrome } from './chrome.mjs';
import { ROOT, sleep } from './server.mjs';
import { httpFamily } from './lesson-family.mjs';

const OLD_SITE = path.join(ROOT, 'tests', 'fixtures', 'site-before-queue-repair');
/** The site as it was before the repair (commit ef36000). An old page runs exactly these bytes. */
export const OLD_SITE_SHA256 = {
  'config.js': '41da0e948803b33f015236113820746be35aa202dce4f702fbd8404b89235ec1',
  'index.html': '58d0def8cbcb48661bdf8a88af512d8eae40c1fe452f8933b50cec4a6d6d85b3',
  'js/api.js': '3084fc94b1efe1e39018366d79ce0ed0ffbb15b8545ff03921cc85743218522c',
  'js/app.js': 'a22caeb63080804495b8dbfc1192ca14bd39e1681cf2e0e95b7f5f9c567f6b9c',
  'js/identity.js': 'fb746492d846e860a4adab9bbe81ef368e19d0018b6f5f5db74252d168d3fb5d',
  'js/lesson.js': 'f9616e89969d8a9017add2238f5ea1b7842f43a81b6fbe959296a83372c561f0',
  'js/outbox.js': 'ee723ce3f9ef9267f012695bb0880b8bd27b048bd3d547c82b59216016724f4e',
  'js/passkey.js': 'aea56ba9b27be032657b413086f24c2972da57de21047d3a25802db346020380',
  'js/studio.js': '1141ecf2ba67aca1ceb294d358b550ee8bddefa4ab338383c148f26f6e68bc76',
  'js/ui.js': '9f4e741a37e23f8c13144fedd83d0f96961a30d74080449b2b890c7ec21f978c',
  'style.css': '7a19a48ae247fea9c5b1499fc5932587ce9587a5c40f2931aa5a33eef2682485',
};
/** Where the old code writes its list (0-based line of `localStorage.setItem` in the old outbox.js). */
const OLD_WRITE_LINE = 40;

// Installed before any page script runs.
const GATE = `(() => {
  const original = window.fetch.bind(window);
  const gate = { rules: [], held: [], log: [], bodies: [], oldListWrites: [] };
  // Every write or removal this page makes on an old list is noted. A page running the new code
  // must make none (check Q6f).
  for (const name of ['setItem', 'removeItem']) {
    const real = Storage.prototype[name];
    Storage.prototype[name] = function (key, ...rest) {
      if (String(key).startsWith('gek_outbox_v1')) gate.oldListWrites.push(name + ' ' + key);
      return real.call(this, key, ...rest);
    };
  }
  const realClear = Storage.prototype.clear;
  Storage.prototype.clear = function () { gate.oldListWrites.push('clear'); return realClear.call(this); };
  gate.hold = (pattern, when, count) => { gate.rules.push({ re: new RegExp(pattern), when, left: count ?? Infinity }); return true; };
  gate.clear = () => { gate.rules = []; return true; };
  gate.waiting = (when) => gate.held.filter((h) => !h.released && h.when === when).length;
  gate.release = (when, count) => {
    let n = 0;
    for (const h of gate.held) if (!h.released && h.when === when && n < (count ?? Infinity)) { h.released = true; h.go(); n += 1; }
    return n;
  };
  const wait = (key, when) => {
    const rule = gate.rules.find((r) => r.when === when && r.left > 0 && r.re.test(key));
    if (!rule) return null;
    rule.left -= 1;
    return new Promise((go) => { gate.held.push({ when, key, go, released: false }); });
  };
  // Requests matching this pattern never leave the page, as with no connection. The pattern is
  // kept for the tab (also across reloads) until it is taken away again.
  gate.failing = (pattern) => { if (pattern) sessionStorage.setItem('gate-fail', pattern); else sessionStorage.removeItem('gate-fail'); return true; };
  window.fetch = async (...args) => {
    const key = (args[1]?.method ?? 'GET') + ' ' + String(args[0]);
    gate.log.push(key);
    gate.bodies.push(typeof args[1]?.body === 'string' ? args[1].body : null);
    const fail = sessionStorage.getItem('gate-fail');
    if (fail && new RegExp(fail).test(key)) throw new TypeError('Failed to fetch');
    await wait(key, 'request');
    const reply = await original(...args);
    await wait(key, 'reply');
    return reply;
  };
  window.gate = gate;
})();`;

const DRIVER = `(() => {
  const queue = () => import('./js/outbox.js');
  const plain = (r) => ({ ...r, results: [...(r.results ?? [])], shut: undefined, answers: undefined });
  window.lab = {
    done: {},
    async keepAnswer(op) { return (await queue()).keepAnswer(op, { title: 'Lesson', step: 'Step', question: 'Question ' + op.body.itemId, answer: JSON.stringify(op.body.answer) }); },
    async keepFinished(op) { return (await queue()).keepFinished(op); },
    async flush() { return plain(await (await queue()).flush()); },
    /** Start a send without waiting for it; its result is read later with lab.done[name]. */
    begin(name) { window.lab.done[name] = null; window.lab.flush().then((r) => { window.lab.done[name] = r; }, (e) => { window.lab.done[name] = { error: String(e) }; }); return true; },
    async state() { const s = await (await queue()).queueState(); return { ...s, shut: [...s.shut], answers: s.answers.map((a) => a.opId) }; },
  };
})();`;

const until = async (read, what, timeout = 8000) => {
  const started = Date.now();
  for (;;) {
    const value = await read();
    if (value) return value;
    if (Date.now() - started > timeout) throw new Error(`timed out waiting for ${what}`);
    await sleep(40);
  }
};

/** What a check does with one tab that runs the new code. */
function driverFor(page) {
  const call = (expression) => page.eval(expression);
  const tab = {
    page,
    keepAnswer: async (sessionId, itemId, answer = { seen: true }, opId = randomUUID()) => {
      const op = { opId, kind: 'attempt', sessionId, body: { attemptId: opId, itemId, answer, clientAt: Date.now() }, local: {} };
      return { opId, ...(await call(`window.lab.keepAnswer(${JSON.stringify(op)})`)) };
    },
    keepFinished: async (sessionId, opId = randomUUID()) => ({ opId, ...(await call(`window.lab.keepFinished(${JSON.stringify({ opId, kind: 'complete', sessionId, body: {} })})`)) }),
    flush: () => call('window.lab.flush()'),
    begin: (name) => call(`window.lab.begin(${JSON.stringify(name)})`),
    result: (name) => until(() => call(`window.lab.done[${JSON.stringify(name)}]`), `the send "${name}" to end`),
    state: () => call('window.lab.state()'),
    hold: (pattern, when, count) => call(`window.gate.hold(${JSON.stringify(pattern)}, ${JSON.stringify(when)}, ${count ?? 'undefined'})`),
    holdNothing: () => call('window.gate.clear()'),
    /** Requests matching the pattern fail as with no connection, until this is called with null. */
    failing: (pattern) => call(`window.gate.failing(${JSON.stringify(pattern)})`),
    held: (when, n = 1) => until(async () => (await call(`window.gate.waiting(${JSON.stringify(when)})`)) >= n, `${n} held ${when}`),
    release: (when, count) => call(`window.gate.release(${JSON.stringify(when)}, ${count ?? 'undefined'})`),
    /** The requests this tab has sent whose "METHOD url" matches, in order. */
    sent: (pattern) => call(`window.gate.log.filter((k) => new RegExp(${JSON.stringify(pattern)}).test(k))`),
    /** The bodies of those requests, in the same order. */
    sentBodies: (pattern) => call(`window.gate.log.map((k, i) => [k, window.gate.bodies[i]]).filter(([k]) => new RegExp(${JSON.stringify(pattern)}).test(k)).map(([, body]) => body)`),
    oldListWrites: () => call('window.gate.oldListWrites'),
    oldList: (owner) => call(`localStorage.getItem(${JSON.stringify(owner ? `gek_outbox_v1:${owner}` : 'gek_outbox_v1')})`),
  };
  return tab;
}

/** Make `page` an old page: its site files come from the preserved copy, byte for byte. */
async function serveOldSite(page, cdp, siteOrigin) {
  for (const [name, sha256] of Object.entries(OLD_SITE_SHA256)) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(OLD_SITE, name))).digest('hex'), sha256, `the preserved old site file ${name} is unchanged`);
  }
  const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const sha256 = (file) => (existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : null);
  cdp.listeners.push((msg) => {
    if (msg.sessionId !== page.sessionId || msg.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = msg.params;
    const name = new URL(request.url).pathname.replace(/^\/$/, '/index.html').slice(1);
    const wanted = OLD_SITE_SHA256[name];
    // The address of the API is this test server's own, as for every page. And a file the site
    // still serves with exactly the old bytes (the page itself among them) comes from the site
    // server, so that Chrome treats this page as loaded from this computer, as a real one is.
    if (name === 'config.js' || (wanted && sha256(path.join(ROOT, 'site', name)) === wanted)) { page.send('Fetch.continueRequest', { requestId }); return; }
    page.send('Fetch.fulfillRequest', {
      requestId, responseCode: wanted ? 200 : 404,
      responseHeaders: [{ name: 'content-type', value: TYPE[path.extname(name)] ?? 'text/plain' }, { name: 'cache-control', value: 'no-store' }],
      body: wanted ? readFileSync(path.join(OLD_SITE, name)).toString('base64') : '',
    });
  });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: `${siteOrigin}/*` }] });
}

/** Chrome's debugger on an old page: stop it just before it writes its list, and let it go on. */
function debuggerFor(page, cdp) {
  let paused = 0;
  cdp.listeners.push((msg) => { if (msg.sessionId === page.sessionId && msg.method === 'Debugger.paused') paused += 1; });
  let breakpointId = null;
  return {
    async stopBeforeListWrite() {
      await page.send('Debugger.enable');
      ({ breakpointId } = await page.send('Debugger.setBreakpointByUrl', { urlRegex: '/js/outbox\\.js$', lineNumber: OLD_WRITE_LINE, condition: "key.startsWith('gek_outbox_v1')" }));
      paused = 0;
    },
    stopped: () => until(() => paused > 0, 'the old page to stop before writing its list'),
    async goOn() {
      if (breakpointId) await page.send('Debugger.removeBreakpoint', { breakpointId });
      breakpointId = null;
      await page.send('Debugger.resume');
      paused = 0;
    },
  };
}

/**
 * A family, a browser, and tabs. `lab.tab(name)` is a tab of the signed-in child running the new
 * code; `lab.oldTab(name)` one running the code from before the repair. All tabs are one browser
 * profile, so they share storage and the sign-in, as tabs of one browser do.
 */
export async function queueLab({ children } = {}) {
  const family = await httpFamily(children ? { children } : {});
  // A browser that cannot be started must not leave the family's server running.
  const browser = await launchChrome().catch(async (err) => { await family.stop(); throw err; });
  const { browserContextId } = await browser.cdp.send('Target.createBrowserContext');
  const { siteOrigin, apiOrigin } = family.server;
  const open = async (name, { old = false, init = null } = {}) => {
    const page = await browser.openPage(name, browserContextId);
    for (const [cookie, value] of family.student.cookies) await page.send('Network.setCookie', { name: cookie, value, url: apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: GATE });
    if (old) await serveOldSite(page, browser.cdp, siteOrigin); else await page.send('Page.addScriptToEvaluateOnNewDocument', { source: DRIVER });
    // `init` runs before the page's own scripts, for a hold that must be in place from the start.
    // Such a page may never finish drawing its first screen, so it is not waited for.
    if (init) await page.send('Page.addScriptToEvaluateOnNewDocument', { source: init });
    if (init) { await page.send('Page.navigate', { url: `${siteOrigin}/` }); return page; }
    await page.goto(`${siteOrigin}/`);
    await page.waitFor('#student-hello');
    return page;
  };
  const lab = {
    family, browser, siteOrigin, apiOrigin,
    owner: `${family.familyId}.${family.student.childId}`,
    tab: async (name, options) => driverFor(await open(name, options)),
    oldTab: async (name) => { const page = await open(name, { old: true }); return { ...driverFor(page), debug: debuggerFor(page, browser.cdp) }; },
    /** What the server holds for a session, read as the parent: { status, attempts: [ids] }. */
    server: async (sessionId) => { const d = await family.detail(sessionId); return { status: d.session.status, attempts: d.attempts.map((a) => a.attemptId) }; },
    /** This browser signs in as `who` (family.parent or family.student): the one sign-in every tab shares. */
    signInAs: async (page, who) => {
      for (const [cookie, value] of who.cookies) await page.send('Network.setCookie', { name: cookie, value, url: apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
    },
    /** A new Learn step with the first `answered` of its screens already stored on the server. */
    fresh: async (answered) => {
      const started = await family.start('learn');
      assert.equal(started.status, 200, JSON.stringify(started.json));
      assert.equal(started.json.attempts.length, 0, 'a new step, not an unfinished one');
      const { session, items } = started.json;
      for (const item of items.slice(0, answered)) assert.equal((await family.send(session.id, item.id, { seen: true })).status, 200);
      return { sid: session.id, items };
    },
    close: async () => { await browser.close(); await family.stop(); },
  };
  return lab;
}

/** Run a check file: its steps in order, then close everything; exit 1 if a step failed. */
export async function runChecks(title, body, options = {}) {
  let lab = null;
  let failed = false;
  try {
    lab = await queueLab(options);
    console.log(`Browser: ${lab.browser.version.product}\n`);
    await body(lab);
  } catch (err) {
    failed = true;
    console.error(`\n${title} FAILED: ${err.stack ?? err}`);
    if (lab) console.error(`\nServer output:\n${lab.family.server.output()}`);
  } finally {
    if (lab) await lab.close();
  }
  if (failed) process.exit(1);
  console.log(`\n${title} passed.`);
}
