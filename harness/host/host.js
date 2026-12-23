// The test host: shows one bundle in the locked frame and plays the contract's conversation with
// it (docs/GAME_INTEGRATION_CONTRACT.md, sections 5 to 8). Invented data only. It talks to the
// simulated lesson server on its own origin, never to the application.
//
// `w=` in the address switches single protections OFF. That exists only so the checks can show
// that each protection is what makes its check pass. Nothing sets it except those checks.
import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from '/protocol.mjs';
import * as queue from '/queue.js';

const params = new URLSearchParams(location.search);
const WEAK = new Set((params.get('w') ?? '').split(',').filter(Boolean));
const [bundleId, bundleVersion] = (params.get('b') ?? '').split('.');
const BUNDLE = { id: bundleId, version: Number(bundleVersion) };
const THEME = params.get('t');
const BUNDLE_ORIGIN = (await (await fetch('/config')).json()).bundleOrigin;
const READY_MS = Number(params.get('readyMs') ?? LIMITS.readyMs);
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// What the checks read. Nothing in the host's behaviour depends on it.
const H = window.harness = { log: [], drops: [], hostBugs: [], mounts: 0, mount: null, owner: null, ended: [], sent: [] };
const note = (what, detail) => H.log.push({ at: Date.now(), what, ...(detail === undefined ? {} : { detail }) });

// The simulated lesson server.
class Refused extends Error { constructor(kind, code) { super(code); this.kind = kind; this.code = code; } }
async function sim(method, path, body, as) {
  // Never from, or queued behind, the browser's cache: two questions asked at once are both sent.
  const init = { method, credentials: 'same-origin', cache: 'no-store', headers: as ? { 'x-as': as } : {} };
  if (body) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(body); }
  let reply;
  try { reply = await fetch(`/sim${path}`, init); } catch { throw new Refused('network', 'no_connection'); }
  let data = null;
  try { data = await reply.json(); } catch { /* an empty or broken reply */ }
  if (reply.ok && data) return data;
  const code = data?.error ?? `http_${reply.status}`;
  if (reply.status >= 500 || !data) throw new Refused('network', code);
  if (reply.status === 401 || reply.status === 403) throw new Refused('signed-out', code);
  // Pinned files that are missing or do not match can come back: the answer is kept and retried.
  if (code === 'content_unavailable') throw new Refused('unavailable', code);
  throw new Refused('refused', code);
}

/** The child signed in now, null if nobody is, or undefined if the server could not be asked. */
async function whoIsSignedIn() {
  try { return (await sim('GET', '/me')).child; } catch { return undefined; }
}

// Sending what is waiting.
// One sender per signed-in child. It outlives a mount: an answer the child committed is sent even
// if the child leaves. It stops when the signed-in child changes; what it had not finished stays
// queued under its owner.
function createSender(owner) {
  let stopped = false;
  const listeners = new Map();   // attemptId -> fn(outcome)
  const tell = (id, outcome) => { const fn = listeners.get(id); if (fn) fn(outcome); };
  async function deliver(entry) {
    let attemptId = entry.attemptId;
    for (let tries = 0; ; tries += 1) {
      if (stopped) return { stopped: true };
      try {
        const reply = await sim('POST', `/sessions/${entry.sessionId}/attempts`, { attemptId, itemId: entry.itemId, value: entry.value }, owner);
        if (stopped) return { stopped: true };       // the reply is dropped; the answer stays queued
        queue.stored(owner, entry.attemptId);
        return { stored: true, reply };
      } catch (err) {
        if (stopped) return { stopped: true };
        if (!(err instanceof Refused)) throw err;
        if (err.kind === 'signed-out') return { signedOut: true };
        if (err.kind === 'refused') { queue.refuse(entry, err.code); return { refused: err.code }; }
        tell(entry.attemptId, { waiting: true, why: err.kind });
        if (WEAK.has('new-id-on-retry')) attemptId = crypto.randomUUID();
        await sleep(Math.min(2000, 150 * (tries + 1)));
      }
    }
  }
  return {
    owner,
    stop() { stopped = true; },
    on(id, fn) { listeners.set(id, fn); },
    off(id) { listeners.delete(id); },
    async send(entry) { const outcome = await deliver(entry); tell(entry.attemptId, outcome); return outcome; },
    /** Send everything still waiting for this child, oldest first. Results are shown to nobody. */
    async flush() {
      const { entries, damaged } = queue.waiting(owner);
      if (damaged > 0) note('queue-damaged', damaged);
      for (const entry of entries) {
        const outcome = await deliver(entry);
        note('flushed', { attemptId: entry.attemptId, outcome: Object.keys(outcome)[0] });
        if (outcome.stopped || outcome.signedOut) return outcome;
      }
      return { done: true };
    },
  };
}

// One showing of a bundle. `m` is the mount: what the checks read (n, owner, state, paused, drops,
// ended, loads, item) and what the host needs to run it.
const WAY_OUT = ['again', 'worksheet'];
const LOST = 'The game lost its connection. Nothing you finished is lost.';

function end(m, reason, message, offer = []) {
  if (m.closed) return;
  m.closed = true;
  m.ended = reason; m.state = 'ended';
  H.ended.push({ mount: m.n, reason });
  note('mount-ended', reason);
  clearTimeout(m.waitingTimer); clearTimeout(m.readyTimer);
  if (m.pendingId) m.sender.off(m.pendingId);
  if (m.port) { try { m.port.onmessage = null; m.port.close(); } catch { /* already closed */ } }
  m.frame.remove();
  $('notice').textContent = message ?? '';
  $('again').hidden = !offer.includes('again');
  $('worksheet').hidden = !offer.includes('worksheet');
  $('resume').hidden = true; $('pause').hidden = false;
}

/**
 * Send one message to the bundle. The host checks its own message first, for shape and for being
 * legal now. One that fails is never sent: the mount ends as the host's own fault, with a way out,
 * so that neither side is left waiting for a message that will not come.
 */
function send(m, type, fields = {}) {
  if (m.closed || !m.port) return;
  const message = { gek: 1, type, ...fields };
  const checked = WEAK.has('no-self-check') ? { ok: true } : checkMessage(FROM_HOST, message);
  if (!checked.ok || !HOST_LEGAL[type].includes(m.state)) {
    H.hostBugs.push({ type, state: m.state, why: checked.why ?? 'not legal now' });
    end(m, 'host-error', 'The game stopped because of a problem on our side. Nothing you finished is lost.', WAY_OUT);
    return;
  }
  H.sent.push({ mount: m.n, type, ...(fields.itemId ? { itemId: fields.itemId } : {}) });
  m.port.postMessage(message);
}

function drop(m, why, type) {
  m.drops += 1;
  H.drops.push({ mount: m.n, why, type: type ?? null, state: m.state });
  if (m.drops >= LIMITS.dropsBeforeEnd && !WEAK.has('no-drop-limit')) end(m, 'misbehaved', 'The game stopped because it was not behaving as it should.', WAY_OUT);
}

function receive(m, data) {
  if (m.closed) return undefined;             // queued events after the channel closed are discarded
  const now = performance.now();
  while (m.recent.length > 0 && now - m.recent[0] > 1000) m.recent.shift();
  m.recent.push(now);
  if (m.recent.length > LIMITS.perSecond && !WEAK.has('no-rate-limit')) return drop(m, 'rate');
  let checked;
  try { checked = WEAK.has('no-validate') ? { ok: true, type: data?.type } : checkMessage(FROM_BUNDLE, data); } catch { checked = { ok: false, why: 'unreadable' }; }
  if (!checked.ok) { if (checked.unknown) return undefined; return drop(m, checked.why, typeof data?.type === 'string' ? data.type.slice(0, 40) : null); }
  const { type } = checked;
  if (!WEAK.has('no-state-check') && !legalNow(type, { state: m.state, paused: m.paused, kind: 'game', mode: m.settings.mode })) return drop(m, 'not legal now', type);
  return handlers[type](m, data);
}

/**
 * Is the child this mount was started for still the one signed in? Asked after EVERY reply from
 * the server that would put something in front of a child (the start, an item, help, a result),
 * because this page may never have been told that someone else signed in, and a reply that was
 * allowed when it was asked for can arrive after the change. If the child has changed, the mount
 * ends and nothing from the reply is passed on (Codex audit GH-I1).
 */
async function sameChild(m) {
  if (m.closed) return false;
  if (WEAK.has('no-owner-check')) return true;
  const now = await whoIsSignedIn();
  if (m.closed) return false;
  if (now === m.owner) return true;
  if (now === undefined) end(m, 'cannot-continue', LOST, WAY_OUT);
  else H.signInChanged();
  return false;
}

function themeFor() {
  if (!THEME) return null;
  const [id, version] = THEME.split('.');
  return { id, version: Number(version), base: `${BUNDLE_ORIGIN}/t/${id}/${version}/`, files: ['badge.svg'] };
}

/** The server confirmed, refused, or could not be asked about the pending answer. */
async function onOutcome(m, entry, outcome) {
  if (m.closed || m.pendingId !== entry.attemptId) return;      // never shown in another mount
  if (outcome.waiting) { $('notice').textContent = 'Saving… waiting for the connection.'; return; }
  if (!(await sameChild(m))) return;
  clearTimeout(m.waitingTimer);
  m.sender.off(entry.attemptId); m.pendingId = null;
  if (outcome.stored) {
    $('notice').textContent = '';
    const { correct, done, feedback, reveal, tryNumber } = outcome.reply;
    send(m, 'result', { itemId: entry.itemId, correct, done, ...(feedback ? { feedback } : {}), ...(reveal ? { reveal } : {}) });
    if (m.closed) return;
    if (done) { m.state = 'idle'; m.current = null; m.item = null; } else { m.state = 'showing'; m.current = { ...m.current, tryNumber: tryNumber + 1 }; }
  } else if (outcome.signedOut) {
    end(m, 'signed-out', 'Please sign in again. Your answer is kept and will be sent when you do.', []);
  } else if (outcome.refused) {
    end(m, 'refused', `That answer could not be recorded (${outcome.refused}). It was not counted.`, WAY_OUT);
  }
}

const handlers = {
  async ready(m, msg) {
    clearTimeout(m.readyTimer);
    if (msg.id !== BUNDLE.id || msg.version !== BUNDLE.version) return end(m, 'wrong-bundle', 'The game that loaded is not the one that was asked for.', WAY_OUT);
    m.state = 'starting';
    // Before anything is shown: whatever this child still has waiting is sent, and only then is
    // the server asked where the session stands. `init` is built from the server's answer alone.
    if (!WEAK.has('no-flush-on-resume')) {
      const flushed = await m.sender.flush();
      if (m.closed) return undefined;
      if (flushed.signedOut) return end(m, 'signed-out', 'Please sign in again.', []);
      if (flushed.stopped) return undefined;
    }
    let at;
    try { at = await sim('GET', `/sessions/${m.sessionId}/state`, null, m.owner); } catch (err) {
      if (m.closed) return undefined;
      return end(m, 'cannot-start', err.kind === 'signed-out' ? 'Please sign in again.' : 'The game could not start. Check the connection and try again.', WAY_OUT);
    }
    if (!(await sameChild(m))) return undefined;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(m.stateKey)); } catch { saved = null; }
    if (!stateOk(saved)) saved = null;
    send(m, 'init', { ...m.settings, preview: false, state: saved, theme: themeFor(), itemTypes: at.itemTypes, total: at.total, done: at.done });
    if (m.closed) return undefined;
    m.state = 'idle';
    const refused = queue.refusals(m.owner).entries.filter((e) => e.sessionId === m.sessionId);
    if (refused.length > 0) $('notice').textContent = `${refused.length} earlier answer(s) could not be recorded (${refused[0].code}). They were not counted.`;
    return undefined;
  },

  async 'need-item'(m) {
    m.state = 'requested';
    let at;
    try { at = await sim('GET', `/sessions/${m.sessionId}/state`, null, m.owner); } catch {
      if (m.closed) return undefined;
      return end(m, 'cannot-continue', LOST, WAY_OUT);
    }
    if (!(await sameChild(m))) return undefined;
    if (at.finished) {
      send(m, 'finished', { summary: { done: at.done } });
      if (!m.closed) { m.state = 'finished'; m.current = null; m.item = null; }
      return undefined;
    }
    // The item's kind travels as `itemType`: `type` is the message's own name.
    const { type: itemType, ...rest } = at.item;
    send(m, 'item', { itemType, ...rest });
    if (m.closed) return undefined;           // an item that does not fit its published shape is never shown
    m.current = at.item; m.item = at.item.itemId;
    m.state = 'showing';
    return undefined;
  },

  async answer(m, msg) {
    const { current } = m;
    if (!current || msg.itemId !== current.itemId) return drop(m, 'not the current item', 'answer');
    // Shape only. Whether the answer is right is never looked at here.
    if (!answerShape(current, msg.value).ok) return send(m, 'rejected', { itemId: current.itemId, reason: 'not-valid' });
    const entry = { owner: m.owner, attemptId: crypto.randomUUID(), sessionId: m.sessionId, itemId: current.itemId, value: msg.value, at: Date.now() };
    if (!WEAK.has('ack-before-keep')) {
      try { queue.keep(entry); } catch {
        $('notice').textContent = 'This device could not keep that answer, so it was not recorded. Try again.';
        note('not-kept', entry.attemptId);
        return send(m, 'rejected', { itemId: current.itemId, reason: 'not-kept' });
      }
    }
    m.state = 'pending';
    m.pendingId = entry.attemptId;
    m.waitingTimer = setTimeout(() => { if (!m.closed && m.pendingId === entry.attemptId) send(m, 'waiting', { itemId: entry.itemId }); }, LIMITS.waitingMs);
    m.sender.on(entry.attemptId, (outcome) => onOutcome(m, entry, outcome));
    m.sender.send(entry);
    return undefined;
  },

  async skipped(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m, 'not the current item', 'skipped');
    m.state = 'idle'; m.current = null; m.item = null;
    try { await sim('POST', `/sessions/${m.sessionId}/skip`, { itemId: msg.itemId }, m.owner); } catch { /* activity only; not an attempt */ }
    return undefined;
  },

  async 'hint-request'(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m, 'not the current item', 'hint-request');
    const { itemId } = m.current;
    let reply;
    try { reply = await sim('POST', `/sessions/${m.sessionId}/hint`, { itemId }, m.owner); } catch { return undefined; }
    if (!(await sameChild(m))) return undefined;
    const stillThatItem = m.current && m.current.itemId === itemId && (m.state === 'showing' || m.state === 'pending');
    if (stillThatItem && reply.text) send(m, 'hint', { itemId, text: reply.text });
    return undefined;
  },

  'pause-request'(m) { pause(m); },

  'save-state'(m, msg) {
    // Decoration only, at most 4,096 bytes, kept against this child, session, bundle and version.
    if (!stateOk(msg.state) && !WEAK.has('no-state-limit')) return drop(m, 'state too large or not plain data', 'save-state');
    try { localStorage.setItem(m.stateKey, JSON.stringify(msg.state)); } catch { /* decoration; losing it loses nothing that counts */ }
    return undefined;
  },

  announce(m, msg) {
    const now = performance.now();
    if (now - m.lastAnnounce < 1000 / LIMITS.announcePerSecond) return;    // too soon: ignored
    m.lastAnnounce = now;
    $('live').textContent = msg.text;            // as text, never as markup
  },

  error(m, msg) {
    note('bundle-error', msg.message);
    end(m, 'bundle-error', 'The game ran into a problem. Nothing you finished is lost.', WAY_OUT);
  },
};

function pause(m) {
  if (m.closed || m.paused || m.state === 'connecting' || m.state === 'starting') return;
  m.paused = true;
  send(m, 'pause');
  $('pause').hidden = true; $('resume').hidden = false;
  $('resume').focus();                          // keyboard focus comes out of the frame
}
function resume(m) {
  if (m.closed || !m.paused) return;
  m.paused = false;
  send(m, 'resume');
  $('resume').hidden = true; $('pause').hidden = false;
  m.frame.focus();
}

function onFrameLoad(m) {
  m.loads += 1;
  if (m.closed) return;
  if (m.loads > 1) {
    // Any second load means the page in the frame is no longer the one that was connected.
    if (!WEAK.has('no-reload-teardown')) end(m, 'reloaded', 'The game stopped.', WAY_OUT);
    return;
  }
  const channel = new MessageChannel();
  m.port = channel.port1;
  m.port.onmessage = (event) => receive(m, event.data);
  // The frame has no origin of its own, so this cannot be addressed to one. It carries nothing.
  m.frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [channel.port2]);
  H.sent.push({ mount: m.n, type: 'connect' });
  m.readyTimer = setTimeout(() => end(m, 'not-ready', 'The game did not start.', WAY_OUT), READY_MS);
}

function createMount({ owner, sessionId, sender, settings }) {
  H.mounts += 1;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', WEAK.has('no-sandbox') ? 'allow-scripts allow-same-origin' : 'allow-scripts');
  frame.title = 'Game';
  frame.src = `${BUNDLE_ORIGIN}/b/${BUNDLE.id}/${BUNDLE.version}/index.html${THEME ? `?t=${THEME}` : ''}`;
  const m = H.mount = {
    n: H.mounts, owner, state: 'connecting', paused: false, drops: 0, ended: null, loads: 0, item: null,
    sessionId, sender, settings, frame,
    port: null, closed: false,
    current: null,            // the item on screen, as the server issued it
    pendingId: null, waitingTimer: null, readyTimer: null,
    recent: [],               // times of the bundle's recent messages
    lastAnnounce: -Infinity,  // none yet: the first is shown at once, however soon after the page opened
    stateKey: `geks1:${owner}:${sessionId}:${BUNDLE.id}:${BUNDLE.version}`,
  };
  frame.addEventListener('load', () => onFrameLoad(m));
  // Only so a check can show that the private channel is what keeps other pages out.
  if (WEAK.has('listen-window')) window.addEventListener('message', (event) => { if (event.source === frame.contentWindow) receive(m, event.data); });
  $('frame-holder').replaceChildren(frame);
  $('notice').textContent = '';
  $('again').hidden = true; $('worksheet').hidden = true;
  return {
    end: (reason, message, offer) => end(m, reason, message, offer),
    pause: () => pause(m),
    resume: () => resume(m),
    settings(next) { Object.assign(settings, next); if (!m.closed && m.state !== 'connecting' && m.state !== 'starting') send(m, 'settings', { ...settings }); },
    leave() { if (!m.closed) { send(m, 'stop'); end(m, 'left', 'You left the game. Answers you locked in are kept.', ['again']); } },
  };
}

// The page.
const settings = { mode: params.get('mode') === 'calm' ? 'calm' : 'fast', reducedMotion: params.get('reduced') === '1', sound: true };
let mount = null;
let sender = null;

function stopAll() {
  if (mount) mount.end('owner-changed', '');
  mount = null;
}

// Each start-up is numbered. One that is still asking who is signed in when a newer one begins is
// out of date: its answer, or its failure, changes nothing on the page (Codex re-audit GH-R1).
let starts = 0;
async function start() {
  starts += 1;
  const mine = starts;
  const owner = await whoIsSignedIn();
  if (mine !== starts && !WEAK.has('no-start-check')) return;
  stopAll();
  if (sender && sender.owner !== owner) { sender.stop(); sender = null; }
  H.owner = owner ?? null;
  $('who').textContent = owner ? `Signed in: ${owner}` : 'Nobody is signed in';
  if (owner === undefined) { $('who').textContent = ''; $('notice').textContent = 'The game could not start. Check the connection and try again.'; $('again').hidden = false; return; }
  if (!owner) { $('notice').textContent = 'Nobody is signed in.'; return; }
  const sessionId = params.get(`s.${owner}`);
  if (!sessionId) { $('notice').textContent = 'There is no session for this child.'; return; }
  sender ??= createSender(owner);
  mount = createMount({ owner, sessionId, sender, settings: { ...settings } });
}

// Who is signed in changed: this page's mount ends at once, and the page starts again for whoever
// is signed in now. Called when another tab says so, and when a reply shows it (sameChild).
H.signInChanged = () => {
  stopAll();
  if (sender) { sender.stop(); sender = null; }
  return start();
};
window.addEventListener('storage', (event) => {
  if (event.key !== 'harness_signin' || WEAK.has('not-told')) return;
  H.signInChanged();
});

const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
$('pause').addEventListener('click', () => mount?.pause());
$('resume').addEventListener('click', () => mount?.resume());
$('leave').addEventListener('click', () => mount?.leave());
$('again').addEventListener('click', () => start());
$('sound').addEventListener('click', () => { settings.sound = !settings.sound; press('sound', settings.sound); mount?.settings({ sound: settings.sound }); });
$('calm').addEventListener('click', () => { settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); mount?.settings({ mode: settings.mode }); });
$('reduced').addEventListener('click', () => { settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); mount?.settings({ reducedMotion: settings.reducedMotion }); });
press('calm', settings.mode === 'calm'); press('reduced', settings.reducedMotion);

start();
