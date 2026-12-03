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

// ---- the simulated lesson server ----------------------------------------------------------------
class Refused extends Error { constructor(kind, code) { super(code); this.kind = kind; this.code = code; } }
async function sim(method, path, body, as) {
  let reply;
  try {
    reply = await fetch(`/sim${path}`, {
      method, credentials: 'same-origin',
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(as ? { 'x-as': as } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new Refused('network', 'no_connection'); }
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

// ---- sending what is waiting ---------------------------------------------------------------------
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

// ---- one showing of a bundle ----------------------------------------------------------------------
function createMount({ owner, sessionId, sender, settings }) {
  H.mounts += 1;
  const M = H.mount = { n: H.mounts, owner, state: 'connecting', paused: false, drops: 0, ended: null, loads: 0, item: null };
  let port = null;
  let closed = false;
  let current = null;       // the item on screen, as the server issued it
  let pendingId = null;
  let waitingTimer = null;
  let readyTimer = null;
  const recent = [];        // times of the bundle's recent messages
  let lastAnnounce = 0;
  const stateKey = `geks1:${owner}:${sessionId}:${BUNDLE.id}:${BUNDLE.version}`;

  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', WEAK.has('no-sandbox') ? 'allow-scripts allow-same-origin' : 'allow-scripts');
  frame.title = 'Game';
  frame.src = `${BUNDLE_ORIGIN}/b/${BUNDLE.id}/${BUNDLE.version}/index.html${THEME ? `?t=${THEME}` : ''}`;

  function end(reason, message, offer = []) {
    if (closed) return;
    closed = true;
    M.ended = reason; M.state = 'ended';
    H.ended.push({ mount: M.n, reason });
    note('mount-ended', reason);
    clearTimeout(waitingTimer); clearTimeout(readyTimer);
    if (pendingId) sender.off(pendingId);
    if (port) { try { port.onmessage = null; port.close(); } catch { /* already closed */ } }
    frame.remove();
    $('notice').textContent = message ?? '';
    $('again').hidden = !offer.includes('again');
    $('worksheet').hidden = !offer.includes('worksheet');
    $('resume').hidden = true; $('pause').hidden = false;
  }

  function send(type, fields = {}) {
    if (closed || !port) return;
    const message = { gek: 1, type, ...fields };
    const checked = checkMessage(FROM_HOST, message);
    if (!checked.ok || !HOST_LEGAL[type].includes(M.state)) { H.hostBugs.push({ type, state: M.state, why: checked.why ?? 'not legal now' }); return; }
    H.sent.push({ mount: M.n, type, ...(fields.itemId ? { itemId: fields.itemId } : {}) });
    port.postMessage(message);
  }

  function drop(why, type) {
    M.drops += 1;
    H.drops.push({ mount: M.n, why, type: type ?? null, state: M.state });
    if (M.drops >= LIMITS.dropsBeforeEnd && !WEAK.has('no-drop-limit')) end('misbehaved', 'The game stopped because it was not behaving as it should.', ['again', 'worksheet']);
  }

  function receive(data) {
    if (closed) return;                       // queued events after the channel closed are discarded
    const now = performance.now();
    while (recent.length > 0 && now - recent[0] > 1000) recent.shift();
    recent.push(now);
    if (recent.length > LIMITS.perSecond && !WEAK.has('no-rate-limit')) return drop('rate');
    let checked;
    try { checked = WEAK.has('no-validate') ? { ok: true, type: data?.type } : checkMessage(FROM_BUNDLE, data); } catch { checked = { ok: false, why: 'unreadable' }; }
    if (!checked.ok) { if (checked.unknown) return undefined; return drop(checked.why, typeof data?.type === 'string' ? data.type.slice(0, 40) : null); }
    const { type } = checked;
    if (!WEAK.has('no-state-check') && !legalNow(type, { state: M.state, paused: M.paused, kind: 'game', mode: settings.mode })) return drop('not legal now', type);
    return handlers[type](data);
  }

  const still = () => !closed;
  const handlers = {
    async ready(msg) {
      clearTimeout(readyTimer);
      if (msg.id !== BUNDLE.id || msg.version !== BUNDLE.version) return end('wrong-bundle', 'The game that loaded is not the one that was asked for.', ['again', 'worksheet']);
      M.state = 'starting';
      // Before anything is shown: whatever this child still has waiting is sent, and only then is
      // the server asked where the session stands. `init` is built from the server's answer alone.
      if (!WEAK.has('no-flush-on-resume')) {
        const flushed = await sender.flush();
        if (!still()) return undefined;
        if (flushed.signedOut) return end('signed-out', 'Please sign in again.', []);
        if (flushed.stopped) return undefined;
      }
      let at;
      try { at = await sim('GET', `/sessions/${sessionId}/state`, null, owner); } catch (err) {
        if (!still()) return undefined;
        return end('cannot-start', err.kind === 'signed-out' ? 'Please sign in again.' : 'The game could not start. Check the connection and try again.', ['again', 'worksheet']);
      }
      if (!still()) return undefined;
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(stateKey)); } catch { saved = null; }
      if (!stateOk(saved)) saved = null;
      send('init', {
        ...settings, preview: false, state: saved,
        theme: THEME ? { id: THEME.split('.')[0], version: Number(THEME.split('.')[1]), base: `${BUNDLE_ORIGIN}/t/${THEME.split('.')[0]}/${THEME.split('.')[1]}/`, files: ['badge.svg'] } : null,
        itemTypes: at.itemTypes, total: at.total, done: at.done,
      });
      M.state = 'idle';
      const refused = queue.refusals(owner).entries.filter((e) => e.sessionId === sessionId);
      if (refused.length > 0) $('notice').textContent = `${refused.length} earlier answer(s) could not be recorded (${refused[0].code}). They were not counted.`;
      return undefined;
    },

    async 'need-item'() {
      M.state = 'requested';
      let at;
      try { at = await sim('GET', `/sessions/${sessionId}/state`, null, owner); } catch {
        if (!still()) return undefined;
        return end('cannot-continue', 'The game lost its connection. Nothing you finished is lost.', ['again', 'worksheet']);
      }
      if (!still()) return undefined;
      if (at.finished) { send('finished', { summary: { done: at.done } }); M.state = 'finished'; current = null; M.item = null; return undefined; }
      current = at.item; M.item = current.itemId;
      // The item's kind travels as `itemType`: `type` is the message's own name.
      const { type: itemType, ...rest } = current;
      send('item', { itemType, ...rest });
      M.state = 'showing';
      return undefined;
    },

    async answer(msg) {
      if (!current || msg.itemId !== current.itemId) return drop('not the current item', 'answer');
      // Shape only. Whether the answer is right is never looked at here.
      if (!answerShape(current, msg.value).ok) return send('rejected', { itemId: current.itemId, reason: 'not-valid' });
      const entry = { owner, attemptId: crypto.randomUUID(), sessionId, itemId: current.itemId, value: msg.value, at: Date.now() };
      if (!WEAK.has('ack-before-keep')) {
        try { queue.keep(entry); } catch {
          $('notice').textContent = 'This device could not keep that answer, so it was not recorded. Try again.';
          note('not-kept', entry.attemptId);
          return send('rejected', { itemId: current.itemId, reason: 'not-kept' });
        }
      }
      M.state = 'pending';
      pendingId = entry.attemptId;
      const itemId = current.itemId;
      waitingTimer = setTimeout(() => { if (still() && pendingId === entry.attemptId) send('waiting', { itemId }); }, LIMITS.waitingMs);
      sender.on(entry.attemptId, async (outcome) => {
        if (!still() || pendingId !== entry.attemptId) return;      // never shown in another mount
        if (outcome.waiting) { $('notice').textContent = 'Saving… waiting for the connection.'; return; }
        // Checked when the reply arrives, in case this page was never told that someone else
        // signed in: a result is only ever shown to the child who gave the answer.
        if (!WEAK.has('no-owner-check')) {
          const now = await whoIsSignedIn();
          if (!still()) return;
          if (now !== owner) { H.signInChanged(); return; }
        }
        clearTimeout(waitingTimer);
        sender.off(entry.attemptId); pendingId = null;
        if (outcome.stored) {
          $('notice').textContent = '';
          const { correct, done, feedback, reveal, tryNumber } = outcome.reply;
          send('result', { itemId, correct, done, ...(feedback ? { feedback } : {}), ...(reveal ? { reveal } : {}) });
          if (done) { M.state = 'idle'; current = null; M.item = null; } else { M.state = 'showing'; current = { ...current, tryNumber: tryNumber + 1 }; }
        } else if (outcome.signedOut) {
          end('signed-out', 'Please sign in again. Your answer is kept and will be sent when you do.', []);
        } else if (outcome.refused) {
          end('refused', `That answer could not be recorded (${outcome.refused}). It was not counted.`, ['again', 'worksheet']);
        }
      });
      sender.send(entry);
      return undefined;
    },

    async skipped(msg) {
      if (!current || msg.itemId !== current.itemId) return drop('not the current item', 'skipped');
      M.state = 'idle'; current = null; M.item = null;
      try { await sim('POST', `/sessions/${sessionId}/skip`, { itemId: msg.itemId }, owner); } catch { /* activity only; not an attempt */ }
      return undefined;
    },

    async 'hint-request'(msg) {
      if (!current || msg.itemId !== current.itemId) return drop('not the current item', 'hint-request');
      const itemId = current.itemId;
      let reply;
      try { reply = await sim('POST', `/sessions/${sessionId}/hint`, { itemId }, owner); } catch { return undefined; }
      if (still() && current && current.itemId === itemId && reply.text) send('hint', { itemId, text: reply.text });
      return undefined;
    },

    'pause-request'() { pause(); },

    'save-state'(msg) {
      // Decoration only, at most 4,096 bytes, kept against this child, session, bundle and version.
      if (!stateOk(msg.state) && !WEAK.has('no-state-limit')) return drop('state too large or not plain data', 'save-state');
      try { localStorage.setItem(stateKey, JSON.stringify(msg.state)); } catch { /* decoration; losing it loses nothing that counts */ }
      return undefined;
    },

    announce(msg) {
      const now = performance.now();
      if (now - lastAnnounce < 1000 / LIMITS.announcePerSecond) return;    // too soon: ignored
      lastAnnounce = now;
      $('live').textContent = msg.text;            // as text, never as markup
    },

    error(msg) {
      note('bundle-error', msg.message);
      end('bundle-error', 'The game ran into a problem. Nothing you finished is lost.', ['again', 'worksheet']);
    },
  };

  function pause() {
    if (closed || M.paused || M.state === 'connecting' || M.state === 'starting') return;
    M.paused = true;
    send('pause');
    $('pause').hidden = true; $('resume').hidden = false;
    $('resume').focus();                          // keyboard focus comes out of the frame
  }
  function resume() {
    if (closed || !M.paused) return;
    M.paused = false;
    send('resume');
    $('resume').hidden = true; $('pause').hidden = false;
    frame.focus();
  }

  frame.addEventListener('load', () => {
    M.loads += 1;
    if (closed) return;
    if (M.loads > 1) {
      // Any second load means the page in the frame is no longer the one that was connected.
      if (!WEAK.has('no-reload-teardown')) end('reloaded', 'The game stopped.', ['again', 'worksheet']);
      return;
    }
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = (event) => receive(event.data);
    // The frame has no origin of its own, so this cannot be addressed to one. It carries nothing.
    frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [channel.port2]);
    H.sent.push({ mount: M.n, type: 'connect' });
    readyTimer = setTimeout(() => end('not-ready', 'The game did not start.', ['again', 'worksheet']), READY_MS);
  });

  // Only so a check can show that the private channel is what keeps other pages out.
  const onWindowMessage = (event) => { if (event.source === frame.contentWindow) receive(event.data); };
  if (WEAK.has('listen-window')) window.addEventListener('message', onWindowMessage);

  $('frame-holder').replaceChildren(frame);
  $('notice').textContent = '';
  $('again').hidden = true; $('worksheet').hidden = true;

  return {
    end, pause, resume,
    settings(next) { Object.assign(settings, next); if (!closed && M.state !== 'connecting' && M.state !== 'starting') send('settings', { ...settings }); },
    leave() { if (!closed) { send('stop'); end('left', 'You left the game. Answers you locked in are kept.', ['again']); } },
    get closed() { return closed; },
  };
}

// ---- the page ----------------------------------------------------------------------------------------
const settings = { mode: params.get('mode') === 'calm' ? 'calm' : 'fast', reducedMotion: params.get('reduced') === '1', sound: true };
let mount = null;
let sender = null;

async function whoIsSignedIn() {
  try { return (await sim('GET', '/me')).child; } catch { return null; }
}

async function start() {
  const owner = await whoIsSignedIn();
  if (mount) mount.end('owner-changed', '');
  if (sender && sender.owner !== owner) { sender.stop(); sender = null; }
  H.owner = owner;
  $('who').textContent = owner ? `Signed in: ${owner}` : 'Nobody is signed in';
  if (!owner) { $('notice').textContent = 'Nobody is signed in.'; mount = null; return; }
  const sessionId = params.get(`s.${owner}`);
  if (!sessionId) { $('notice').textContent = 'There is no session for this child.'; mount = null; return; }
  sender ??= createSender(owner);
  mount = createMount({ owner, sessionId, sender, settings: { ...settings } });
}

// Another tab signed someone in or out: this page's mount ends at once.
window.addEventListener('storage', (event) => {
  if (event.key !== 'harness_signin' || WEAK.has('not-told')) return;
  if (mount) mount.end('owner-changed', '');
  if (sender) { sender.stop(); sender = null; }
  start();
});
H.signInChanged = () => { if (mount) mount.end('owner-changed', ''); if (sender) { sender.stop(); sender = null; } return start(); };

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
