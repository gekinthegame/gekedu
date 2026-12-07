// The test harness's three local servers (docs/GAME_INTEGRATION_CONTRACT.md, sections 5 and 14).
// Invented data only. None of them touches the application, its database or its sign-in.
//
//   host server    http://localhost:<port>   the test host page and a SIMULATED lesson server
//   bundle server  http://127.0.0.1:<port>   read-only bundle, engine and theme files
//   sink           http://127.0.0.1:<port>   stands for "anywhere else"; it should hear nothing
//
// The bundle server is under a different host name from the host page on purpose: a different port
// alone would still be sent the host's sign-in cookie (Codex review 2, R2-1).
//
// To run it by hand with a demonstration session: node harness/demo.mjs
import http from 'node:http';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBundle, TYPES, sha256 } from '../tools/check-bundle.mjs';
import { answerShape } from './protocol.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const listen = (server, port) => new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve(server.address().port)); });

// The bundle server.
/** Load every bundle under `registryDir/<id>/<version>/` after checking it; refuse the lot if one fails. */
export function loadRegistry(registryDir, themesDir) {
  const files = new Map();     // '/b/<id>/<version>/<path>' -> { bytes, type, entry, bundle }
  const bundles = new Map();   // '<id>.<version>' -> manifest
  for (const id of readdirSync(registryDir).sort()) {
    for (const version of readdirSync(path.join(registryDir, id)).sort()) {
      const dir = path.join(registryDir, id, version);
      const { problems, manifest } = checkBundle(dir);
      if (problems.length > 0) throw new Error(`bundle ${id}/${version} is not valid:\n  ${problems.join('\n  ')}`);
      if (manifest.id !== id || String(manifest.version) !== version) throw new Error(`bundle ${id}/${version} is in the wrong folder for its manifest`);
      bundles.set(`${id}.${version}`, manifest);
      for (const entry of [...manifest.files, ...manifest.engines.map((e) => ({ ...e, path: e.file }))]) {
        const bytes = readFileSync(path.join(dir, ...entry.path.split('/')));
        if (sha256(bytes) !== entry.sha256) throw new Error(`${id}/${version}/${entry.path} changed while it was being loaded`);
        files.set(`/b/${id}/${version}/${entry.path}`, { bytes, type: TYPES[path.extname(entry.path)], entry: entry.path === manifest.entry, bundle: `${id}.${version}` });
      }
    }
  }
  const themes = new Set();    // '<id>.<version>'
  for (const id of existsSync(themesDir) ? readdirSync(themesDir).sort() : []) {
    for (const version of readdirSync(path.join(themesDir, id)).sort()) {
      themes.add(`${id}.${version}`);
      for (const name of readdirSync(path.join(themesDir, id, version)).sort()) {
        files.set(`/t/${id}/${version}/${name}`, { bytes: readFileSync(path.join(themesDir, id, version, name)), type: TYPES[path.extname(name)], entry: false });
      }
    }
  }
  return { files, bundles, themes };
}

const DENY_FEATURES = 'accelerometer=(), camera=(), display-capture=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=(), xr-spatial-tracking=()';

export function createBundleServer({ registry, origin, framedBy, weak = new Set() }) {
  const log = [];   // what arrived: path only, never the text after "?"
  const server = http.createServer((req, res) => {
    const raw = req.url;
    const at = raw.indexOf('?');
    const pathname = at === -1 ? raw : raw.slice(0, at);
    const query = at === -1 ? null : raw.slice(at + 1);
    const seen = { method: req.method, path: pathname, hadQuery: query !== null, cookie: req.headers.cookie !== undefined, dest: req.headers['sec-fetch-dest'] ?? null, served: false };
    log.push(seen);
    const refuse = (status) => { res.writeHead(status, { 'content-type': 'text/plain', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' }); res.end(); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(405);
    if (/[%\\]|\/\/|\.\./.test(pathname)) return refuse(404);
    const file = registry.files.get(pathname);
    if (!file) return refuse(404);
    let theme = null;
    if (query !== null) {
      // The one thing an address may add, and only on an entry page: a released theme kit.
      const m = /^t=([a-z0-9-]{1,40})\.([0-9]{1,6})$/.exec(query);
      if (!file.entry || !m || !registry.themes.has(`${m[1]}.${m[2]}`)) return refuse(404);
      theme = `${origin}/t/${m[1]}/${m[2]}/`;     // built from the server's own list, never copied from the address
    }
    const headers = {
      'content-type': file.type, 'content-length': file.bytes.length,
      'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': DENY_FEATURES,
      'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin', 'cache-control': 'no-store',
    };
    if (file.entry && !weak.has('no-bundle-policy')) {
      const [id, version] = file.bundle.split('.');
      const own = `${origin}/b/${id}/${version}/`;
      const extra = (directive) => registry.bundles.get(file.bundle).policy.filter((p) => p.directive === directive).map((p) => ` ${p.source}`).join('');
      const both = theme ? `${own} ${theme}` : own;
      headers['content-security-policy'] = [
        "default-src 'none'", `script-src ${own}`, `style-src ${own}`,
        `img-src ${both}${extra('img-src')}`, `font-src ${both}${extra('font-src')}`, `media-src ${both}${extra('media-src')}`, `connect-src ${both}${extra('connect-src')}`,
        "frame-src 'none'", "child-src 'none'", "worker-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
        ...(weak.has('no-frame-ancestors') ? [] : [`frame-ancestors ${framedBy.join(' ')}`]),
        'sandbox allow-scripts',
      ].join('; ');
    }
    seen.served = true;
    res.writeHead(200, headers);
    return res.end(req.method === 'HEAD' ? undefined : file.bytes);
  });
  return { server, log };
}

function createSink() {
  const log = [];
  const server = http.createServer((req, res) => {
    log.push({ method: req.method, url: req.url, cookie: req.headers.cookie !== undefined });
    res.writeHead(200, { 'content-type': 'text/html', 'access-control-allow-origin': '*' });
    // If a frame ever does load this page, it poses as a game. Posting to the parent cannot throw.
    res.end('<!doctype html><title>sink</title><script>parent.postMessage({ gek: 1, type: "ready", contract: 1, id: "standin", version: 1 }, "*");</script>');
  });
  return { server, log };
}

// The simulated lesson server.
// It stands in for the application's server so that the queue and the sending can be exercised. It
// is NOT evidence about the real server: what the real API and database do is checked at integration.
function grade(item, value) {
  if (item.type === 'number-entry') return value.number === item.answer;
  if (item.type === 'choose-one') return value.option === item.answer;
  const total = value.hundreds * 100 + value.tens * 10 + value.ones;
  if (total !== item.answer.total) return false;
  // A reviewed rule may forbid one make-up (for example the usual one). The server enforces it;
  // it is never sent to the bundle.
  const f = item.answer.forbid;
  return !(f && f.hundreds === value.hundreds && f.tens === value.tens && f.ones === value.ones);
}

/** The current item as it is issued: never its answer, its hint or its feedback. */
function issued(s) {
  const item = s.items[s.at];
  return { itemId: item.itemId, type: item.type, prompt: item.prompt, data: item.data, tryNumber: s.tries + 1, ...(item.role ? { role: item.role } : {}), index: s.at + 1, of: s.items.length };
}

const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const attemptReply = (a) => ({ saved: true, attemptId: a.attemptId, tryNumber: a.tryNumber, correct: a.correct, done: a.done, ...(a.feedback ? { feedback: a.feedback } : {}) });

/** Store one attempt, once. Returns { status, body } and, when it was stored or already held, `stored: true`. */
function takeAttempt(s, body) {
  const { attemptId, itemId, value } = body;
  if (typeof attemptId !== 'string' || typeof itemId !== 'string' || value === null || typeof value !== 'object') return { status: 400, body: { error: 'invalid_request' } };
  // A repeated id is looked up first, before anything about the session's state.
  const already = s.attempts.find((a) => a.attemptId === attemptId);
  if (already) {
    if (already.itemId !== itemId || !sameValue(already.value, value)) return { status: 409, body: { error: 'attempt_id_conflict' } };
    return { status: 200, body: attemptReply(already), stored: true };
  }
  if (s.finished) return { status: 409, body: { error: 'session_completed' } };
  const item = s.items[s.at];
  if (item.itemId !== itemId) return { status: 409, body: { error: 'not_the_current_item' } };
  if (!answerShape(issued(s), value).ok) return { status: 400, body: { error: 'invalid_answer' } };
  const correct = grade(item, value);
  s.tries += 1;
  const done = correct || s.tries >= s.maxTries;
  const attempt = { attemptId, itemId, value, correct, tryNumber: s.tries, scoreBearing: s.tries === 1, assisted: s.hints.has(itemId), done, feedback: correct ? null : (item.wrong ?? null) };
  s.attempts.push(attempt);
  if (done) { s.at += 1; s.tries = 0; if (s.at >= s.items.length) { s.finished = true; s.completions += 1; } }
  return { status: 200, body: attemptReply(attempt), stored: true };
}

/** One request about a session, already known to come from the signed-in child it belongs to. */
async function sessionRequest(sim, s, route, method, body, send) {
  const held = async () => { const h = sim.faults.hold; if (h && h.routes.includes(route)) await h.gate; };
  if (route === 'state' && method === 'GET') {
    const types = [...new Set(s.items.map((i) => i.type))];
    const reply = { done: s.at, total: s.items.length, finished: s.finished, itemTypes: types, item: s.finished ? null : issued(s) };
    await held();
    return send(200, reply);
  }
  if (route === 'skip' && method === 'POST') { s.skips.push({ itemId: body.itemId }); return send(200, { noted: true }); }
  if (route === 'hint' && method === 'POST') {
    const item = s.items[s.at];
    if (s.finished || !item || item.itemId !== body.itemId || !item.hint) return send(200, { text: null });
    s.hints.add(item.itemId);              // the server's record that help was given
    await held();
    return send(200, { text: item.hint });
  }
  if (route === 'attempts' && method === 'POST') {
    if (sim.faults.refuse) return send(409, { error: sim.faults.refuse });
    const outcome = takeAttempt(s, body);
    if (!outcome.stored) return send(outcome.status, outcome.body);
    await held();
    // The answer IS stored, and the reply is lost on the way back. (Cutting the connection would
    // not show this to the page: the browser quietly sends the same request again by itself.)
    if (sim.faults.dropReplies > 0) { sim.faults.dropReplies -= 1; return send(502, { error: 'reply_lost' }); }
    return send(200, outcome.body);
  }
  return send(405, { error: 'method_not_allowed' });
}

export function createSim() {
  const sessions = new Map();
  const sim = {
    sessions,
    requests: [],                 // every /sim request: { method, path, origin, child }
    faults: { offline: false, dropReplies: 0, refuse: null, hold: null },
    /**
     * Hold replies until release() is called: attempts (the default), or the named kinds of request
     * ('state', 'hint'). A held request has already been checked against who is signed in and, for
     * an attempt, already stored; only its reply waits.
     */
    hold(...routes) { let go; const gate = new Promise((r) => { go = r; }); sim.faults.hold = { gate, go, routes: routes.length > 0 ? routes : ['attempts'] }; },
    /** Hold only the next "who is signed in" reply, already decided, until release(). Later ones are answered at once. */
    holdFirstMe() { sim.hold('me'); sim.faults.hold.once = true; },
    release() { const h = sim.faults.hold; sim.faults.hold = null; if (h) h.go(); },
    /** Clear every fault, releasing anything held. Called between checks. */
    reset() { sim.release(); Object.assign(sim.faults, { offline: false, dropReplies: 0, refuse: null }); },
    createSession({ id = randomUUID(), child, items, maxTries = 2 }) {
      sessions.set(id, { id, child, items, maxTries, at: 0, tries: 0, attempts: [], skips: [], hints: new Set(), finished: false, completions: 0 });
      return id;
    },
  };

  sim.handle = async (req, res, pathname, hostOrigin) => {
    const cookie = /(?:^|;\s*)gek_s=([a-z0-9-]+)\.synthetic/.exec(req.headers.cookie ?? '');
    const child = cookie ? cookie[1] : null;
    sim.requests.push({ method: req.method, path: pathname, origin: req.headers.origin ?? null, child });
    const send = (status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
    // As the application's API does: a request that changes anything must come from the host page.
    if (req.method !== 'GET' && req.headers.origin !== hostOrigin) return send(403, { error: 'origin_required' });
    if (req.headers.origin && req.headers.origin !== hostOrigin) return send(403, { error: 'origin_not_allowed' });
    let body = {};
    if (req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return send(400, { error: 'invalid_request' }); }
    }
    if (pathname === '/sim/signin' && req.method === 'POST') {
      if (typeof body.child !== 'string' || !/^[a-z0-9-]{1,20}$/.test(body.child)) return send(400, { error: 'invalid_request' });
      // The same attributes the application gives its sign-in cookie. The value is invented.
      return send(200, { child: body.child }, { 'set-cookie': `gek_s=${body.child}.synthetic; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (pathname === '/sim/signout' && req.method === 'POST') return send(200, { child: null }, { 'set-cookie': 'gek_s=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
    if (pathname === '/sim/me' && req.method === 'GET') {
      const h = sim.faults.hold;
      if (h && h.routes.includes('me')) {
        if (h.once) h.routes = h.routes.filter((r) => r !== 'me');
        await h.gate;
      }
      return send(200, { child });
    }

    const m = /^\/sim\/sessions\/([0-9a-f-]{36})\/(state|attempts|hint|skip)$/.exec(pathname);
    if (!m) return send(404, { error: 'not_found' });
    if (sim.faults.offline) { req.socket.destroy(); return undefined; }
    if (!child) return send(401, { error: 'not_signed_in' });
    const s = sessions.get(m[1]);
    if (!s) return send(404, { error: 'not_found' });
    if (s.child !== child || (req.headers['x-as'] && req.headers['x-as'] !== child)) return send(403, { error: 'wrong_child' });
    return sessionRequest(sim, s, m[2], req.method, body, send);
  };
  return sim;
}

// The host server.
const HOST_FILES = {
  '/host.js': ['host/host.js', 'text/javascript'], '/queue.js': ['host/queue.js', 'text/javascript'],
  '/host.css': ['host/host.css', 'text/css'], '/protocol.mjs': ['protocol.mjs', 'text/javascript'],
};

function createHostServer({ registryOf, sim, origins, weak = new Set(), demo = null, switches = false }) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, origins.host);
    const plain = (status, text = '') => { res.writeHead(status, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(text); };
    try {
      if (url.pathname.startsWith('/sim/')) return await sim.handle(req, res, url.pathname, origins.host);
      if (req.method !== 'GET') return plain(405);
      if (url.pathname === '/config') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end(JSON.stringify({ bundleOrigin: origins.bundle })); }
      // Only when run by hand: one address that signs the invented child in and opens the game.
      if (url.pathname === '/demo' && demo) {
        res.writeHead(302, { location: demo.to(), 'set-cookie': `gek_s=${demo.child}.synthetic; Path=/; HttpOnly; SameSite=Lax`, 'cache-control': 'no-store' });
        return res.end();
      }
      if (url.pathname === '/play') {
        // `w=` switches single protections of the host page off. Only the automated checks may use
        // it; a harness started any other way (the demonstration) refuses the address outright.
        if (url.searchParams.has('w') && !switches) return plain(404, 'Switches that weaken the host are for the automated checks only.');
        const b = url.searchParams.get('b') ?? '';
        if (!registryOf().bundles.has(b)) return plain(404, 'No such bundle.');
        const [id, version] = b.split('.');
        // This page may show ONE frame address: the entry page of the bundle this mount is for.
        const frames = weak.has('wide-frame-src') ? '*' : `${origins.bundle}/b/${id}/${version}/index.html`;
        res.writeHead(200, {
          'content-type': 'text/html', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
          'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-src ${frames}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'`,
        });
        return res.end(readFileSync(path.join(HERE, 'host', 'play.html')));
      }
      const file = HOST_FILES[url.pathname];
      if (!file) return plain(404);
      res.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return res.end(readFileSync(path.join(HERE, file[0])));
    } catch (err) {
      if (!res.headersSent) plain(500, String(err?.message ?? err));
      return undefined;
    }
  });
  return { server };
}

/**
 * Start all three. `weak` names protections to leave out, for the checks that show each protection
 * is what makes its check pass: 'same-host-bundles' (bundle server under the host page's host name),
 * 'wide-frame-src', 'no-bundle-policy', 'no-frame-ancestors'. `switches: true` lets the host page be
 * opened with `w=`, which leaves out protections of the page itself; only the checks pass it.
 */
export async function startHarness({ registryDir, themesDir = path.join(HERE, 'themes'), weak = new Set(), ports = {}, demo = null, switches = false } = {}) {
  const sim = createSim();
  let registry = null;
  const origins = {};
  const sink = createSink();
  origins.sink = `http://127.0.0.1:${await listen(sink.server, ports.sink ?? 0)}`;
  const bundlePort = await new Promise((resolve, reject) => {
    const probe = http.createServer();
    probe.once('error', reject);
    probe.listen(ports.bundle ?? 0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => resolve(port)); });
  });
  origins.bundle = `http://${weak.has('same-host-bundles') ? 'localhost' : '127.0.0.1'}:${bundlePort}`;
  const hostServer = createHostServer({ registryOf: () => registry, sim, origins, weak, demo, switches });
  origins.host = `http://localhost:${await listen(hostServer.server, ports.host ?? 0)}`;
  // A registry may be given as a function of the addresses, so that deliberately bad bundles can
  // be written knowing where "elsewhere" is.
  registry = loadRegistry(typeof registryDir === 'function' ? registryDir(origins) : registryDir, themesDir);
  const bundles = createBundleServer({ registry, origin: origins.bundle, framedBy: [origins.host], weak });
  await listen(bundles.server, bundlePort);
  const servers = [sink.server, hostServer.server, bundles.server];
  return {
    origins, sim, registry, bundleLog: bundles.log, sinkLog: sink.log,
    stop: () => Promise.all(servers.map((s) => new Promise((r) => { s.closeAllConnections?.(); s.close(r); }))),
  };
}
