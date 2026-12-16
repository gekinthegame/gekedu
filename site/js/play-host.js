// Application game host (docs/LESSON_FORMAT_L5.md sections 4 and 5, GC sections 5 to 8).
// Reuses site/js/game-protocol.js directly so one contract governs both host and tests.
import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { onSignInChange, onSignInEnded, signInChangedElsewhere, acceptSignIn } from './identity.js';
import { API_ORIGIN, GAME_ORIGIN } from '../config.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const roleParam = params.get('role') === 'operator' ? 'operator' : 'parent';
const API_PREFIX = roleParam === 'operator' ? '/api/operator/game-previews' : '/api/parent/game-previews';
const ACTIVE_PATH = roleParam === 'operator' ? '/api/operator/active' : '/api/parent/active';
const parseTarget = () => {
  const b = params.get('b');
  if (b && b.includes('.')) { const [gameId, ver] = b.split('.'); return { gameId, gameVersion: Number(ver) }; }
  return { gameId: params.get('gameId') ?? '', gameVersion: Number(params.get('gameVersion') ?? 1) };
};
const settings = { mode: params.get('mode') === 'calm' ? 'calm' : 'fast', reducedMotion: params.get('reduced') === '1', sound: true };
let mount = null;
let startSeq = 0;

class ApiFail extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }

async function req(method, path, body) {
  const init = {
    method, credentials: 'include', cache: 'no-store',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  let reply;
  try { reply = await fetch(`${API_ORIGIN}${path}`, init); } catch { throw new ApiFail(0, 'no_connection'); }
  const data = await reply.json().catch(() => null);
  if (reply.ok && data) return data;
  throw new ApiFail(reply.status, data?.error ?? `http_${reply.status}`);
}
const heartbeat = () => req('POST', ACTIVE_PATH, {}).catch(() => {});

async function readSessionActor() {
  try {
    const s = await req('GET', '/api/session');
    if (roleParam === 'operator') {
      return s.operator === 'operator' && s.operatorSessionId ? { role: 'operator', sessionId: s.operatorSessionId, key: s.operatorSessionId } : null;
    }
    return s.role === 'parent' && s.sessionId && s.family ? { role: 'parent', sessionId: s.sessionId, key: `${s.family}:${s.sessionId}` } : null;
  } catch {
    return undefined;
  }
}

async function sameActor(m) {
  if (m.closed) return false;
  if (signInChangedElsewhere()) { endMount(m, 'signed-out', 'Your sign-in changed or ended. Sign in again to continue.', false); return false; }
  const now = await readSessionActor();
  if (m.closed) return false;
  if (now && now.key === m.actorKey) return true;
  if (now === undefined) endMount(m, 'cannot-continue', 'Lost connection. Answers already checked were saved.', true);
  else endMount(m, 'signed-out', 'Your sign-in changed or ended. Sign in again to continue.', false);
  return false;
}

function hideWorkedPanel() {
  $('worked-panel').hidden = true;
  $('worked-continue').hidden = true;
  $('worked-answer').textContent = '';
  $('worked-explanation').textContent = '';
}

function showWorkedPanel(worked, blocking) {
  if (!worked) return;
  $('worked-heading').textContent = blocking ? 'Answer explanation — press Continue to go on' : 'Answer check';
  $('worked-answer').textContent = worked.answerText ?? '';
  $('worked-explanation').textContent = worked.explanation ?? '';
  $('worked-panel').hidden = false;
  $('worked-continue').hidden = !blocking;
  if (blocking) $('worked-continue').focus();
}

function effectiveSettings(m) {
  return { ...settings, mode: m.noClock ? 'calm' : settings.mode };
}

function pushSettings(m) {
  if (m && !m.closed && m.state !== 'connecting' && m.state !== 'starting') {
    send(m, 'settings', effectiveSettings(m));
  }
}

function endMount(m, reason, message, allowRetry) {
  if (m.closed) return;
  m.closed = true;
  m.state = 'ended';
  clearTimeout(m.readyTimer);
  clearTimeout(m.waitingTimer);
  if (m.port) { try { m.port.onmessage = null; m.port.close(); } catch { /* already closed */ } }
  m.frame.remove();
  $('notice').textContent = message ?? '';
  $('again').hidden = !allowRetry;
  $('resume').hidden = true;
  $('pause').hidden = false;
}

function send(m, type, fields = {}) {
  if (m.closed || !m.port) return;
  const message = { gek: 1, type, ...fields };
  const checked = checkMessage(FROM_HOST, message);
  if (!checked.ok || !HOST_LEGAL[type].includes(m.state)) {
    endMount(m, 'host-error', 'The preview stopped because of a host error.', true);
    return;
  }
  m.port.postMessage(message);
}

function drop(m) {
  m.drops += 1;
  if (m.drops >= LIMITS.dropsBeforeEnd) {
    endMount(m, 'misbehaved', 'The preview stopped because the game sent unexpected messages.', true);
  }
}

async function deliverStateOrItem(m, stateData) {
  if (m.closed) return;
  if (stateData.finished) {
    m.noClock = false;
    send(m, 'finished', { summary: { done: stateData.done } });
    if (!m.closed) { m.state = 'finished'; m.current = null; }
    $('notice').textContent = roleParam === 'operator' && stateData.completionRecorded
      ? 'Preview finished and recorded for release.'
      : 'Preview finished.';
    return;
  }
  if (stateData.pendingContinue && stateData.worked) {
    m.pendingContinue = true;
    showWorkedPanel(stateData.worked, true);
    return;
  }
  const prevNoClock = m.noClock;
  m.noClock = Boolean(stateData.noClock);
  if (prevNoClock !== m.noClock) pushSettings(m);
  hideWorkedPanel();
  const { item } = stateData;
  send(m, 'item', item);
  if (m.closed) return;
  m.current = item;
  m.state = 'showing';
}

const handlers = {
  async ready(m, msg) {
    clearTimeout(m.readyTimer);
    if (msg.id !== m.sitting.gameId || msg.version !== m.sitting.gameVersion) {
      return endMount(m, 'wrong-bundle', 'The loaded game did not match what was requested.', true);
    }
    m.state = 'starting';
    let fresh;
    try { fresh = await req('GET', `${API_PREFIX}/${m.sitting.id}`); } catch {
      if (!m.closed) endMount(m, 'cannot-start', 'Could not load preview state.', true);
      return undefined;
    }
    if (!(await sameActor(m))) return undefined;
    const s = fresh.sitting;
    m.sitting = s;
    m.noClock = Boolean(s.noClock);
    m.pendingContinue = Boolean(s.pendingContinue && s.worked);
    const theme = s.theme ? { id: s.theme.id, version: s.theme.version, base: `${GAME_ORIGIN}/t/${s.theme.id}/${s.theme.version}/`, files: ['badge.svg'] } : null;
    send(m, 'init', {
      ...effectiveSettings(m),
      preview: true,
      state: stateOk(s.savedState) ? s.savedState : null,
      theme,
      itemTypes: m.itemTypes,
      total: s.total,
      done: s.done,
    });
    if (m.closed) return undefined;
    m.state = 'idle';
    if (m.pendingContinue) showWorkedPanel(s.worked, true);
    return undefined;
  },

  async 'need-item'(m) {
    m.state = 'requested';
    if (m.pendingContinue) { m.deferredNeedItem = true; return undefined; }
    let fresh;
    try { fresh = await req('GET', `${API_PREFIX}/${m.sitting.id}`); } catch {
      if (!m.closed) endMount(m, 'cannot-continue', 'Could not load the next question.', true);
      return undefined;
    }
    if (!(await sameActor(m))) return undefined;
    await deliverStateOrItem(m, fresh.sitting);
    return undefined;
  },

  async answer(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
    if (!answerShape({ ...m.current, type: m.current.itemType }, msg.value).ok) {
      return send(m, 'rejected', { itemId: m.current.itemId, reason: 'not-valid' });
    }
    heartbeat();
    m.state = 'pending';
    const itemId = m.current.itemId;
    m.pendingId = crypto.randomUUID();
    const myAttemptId = m.pendingId;
    m.waitingTimer = setTimeout(() => {
      if (!m.closed && m.pendingId === myAttemptId) send(m, 'waiting', { itemId });
    }, LIMITS.waitingMs);

    let reply;
    try {
      reply = await req('POST', `${API_PREFIX}/${m.sitting.id}/attempts`, { attemptId: myAttemptId, itemId, value: msg.value });
    } catch (err) {
      clearTimeout(m.waitingTimer);
      if (m.closed || m.pendingId !== myAttemptId) return undefined;
      m.pendingId = null;
      if (err.status === 422) {
        m.state = 'showing';
        send(m, 'rejected', { itemId, reason: 'not-valid' });
        return undefined;
      }
      endMount(m, 'refused', `Answer could not be checked (${err.code}).`, true);
      return undefined;
    }
    clearTimeout(m.waitingTimer);
    if (!(await sameActor(m)) || m.pendingId !== myAttemptId) return undefined;
    m.pendingId = null;

    if (reply.pendingContinue && reply.worked) {
      m.pendingContinue = true;
      showWorkedPanel(reply.worked, true);
    } else if (reply.worked) {
      showWorkedPanel(reply.worked, false);
    }
    send(m, 'result', {
      itemId,
      correct: reply.correct,
      done: reply.done,
      ...(reply.feedback ? { feedback: reply.feedback } : {}),
      ...(reply.reveal ? { reveal: reply.reveal } : {}),
    });
    if (m.closed) return undefined;
    if (reply.done) {
      m.state = 'idle';
      m.current = null;
    } else {
      m.state = 'showing';
      m.current = { ...m.current, tryNumber: reply.tryNumber + 1 };
    }
    return undefined;
  },

  async skipped(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
    m.state = 'idle';
    m.current = null;
    try { await req('POST', `${API_PREFIX}/${m.sitting.id}/skip`, { itemId: msg.itemId }); } catch { /* stay recoverable */ }
    return undefined;
  },

  async 'hint-request'(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
    const { itemId } = m.current;
    let reply;
    try { reply = await req('POST', `${API_PREFIX}/${m.sitting.id}/hint`, { itemId }); } catch { return undefined; }
    if (!(await sameActor(m))) return undefined;
    if (m.current && m.current.itemId === itemId && (m.state === 'showing' || m.state === 'pending') && reply.text) {
      send(m, 'hint', { itemId, text: reply.text });
    }
    return undefined;
  },

  'pause-request'(m) { pauseMount(m); },

  'save-state'(m, msg) {
    if (!stateOk(msg.state)) return drop(m);
    req('POST', `${API_PREFIX}/${m.sitting.id}/state`, { state: msg.state }).catch(() => {});
    return undefined;
  },

  announce(m, msg) {
    const now = performance.now();
    if (now - m.lastAnnounce < 1000 / LIMITS.announcePerSecond) return;
    m.lastAnnounce = now;
    $('live').textContent = msg.text;
  },

  error(m) { endMount(m, 'bundle-error', 'The game reported an error.', true); },
};

function receive(m, data) {
  if (m.closed) return undefined;
  const now = performance.now();
  while (m.recent.length > 0 && now - m.recent[0] > 1000) m.recent.shift();
  m.recent.push(now);
  if (m.recent.length > LIMITS.perSecond) return drop(m);
  let checked;
  try { checked = checkMessage(FROM_BUNDLE, data); } catch { checked = { ok: false }; }
  if (!checked.ok) { return checked.unknown ? undefined : drop(m); }
  const modeForCheck = m.noClock ? 'calm' : settings.mode;
  if (!legalNow(checked.type, { state: m.state, paused: m.paused, kind: 'game', mode: modeForCheck })) return drop(m);
  return handlers[checked.type](m, data);
}

function pauseMount(m) {
  if (!m || m.closed || m.paused || m.state === 'connecting' || m.state === 'starting') return;
  m.paused = true;
  send(m, 'pause');
  $('pause').hidden = true;
  $('resume').hidden = false;
  $('resume').focus();
}

function resumeMount(m) {
  if (!m || m.closed || !m.paused) return;
  m.paused = false;
  send(m, 'resume');
  $('resume').hidden = true;
  $('pause').hidden = false;
  m.frame.focus();
}

async function continueWorked(m) {
  if (!m || m.closed || !m.pendingContinue) return;
  heartbeat();
  let fresh;
  try { fresh = await req('POST', `${API_PREFIX}/${m.sitting.id}/continue`, {}); } catch {
    if (!m.closed) endMount(m, 'cannot-continue', 'Could not advance after the worked answer.', true);
    return;
  }
  if (!(await sameActor(m))) return;
  m.pendingContinue = false;
  hideWorkedPanel();
  m.frame.focus();
  if (m.deferredNeedItem) {
    m.deferredNeedItem = false;
    await deliverStateOrItem(m, fresh.sitting);
  }
}

async function leaveMount(m) {
  if (!m || m.closed) return;
  heartbeat();
  send(m, 'stop');
  try { await req('POST', `${API_PREFIX}/${m.sitting.id}/end`, {}); } catch { /* server revokes on idle/logout too */ }
  endMount(m, 'left', 'You left the preview. Your progress in this preview is kept until you close or restart.', true);
}

function frameUrl(sitting, draftPass) {
  const themeQ = sitting.theme ? `?t=${sitting.theme.id}.${sitting.theme.version}` : '';
  if (draftPass) return `${GAME_ORIGIN}/draft/${draftPass}/index.html${themeQ}`;
  return `${GAME_ORIGIN}/b/${sitting.gameId}/${sitting.gameVersion}/index.html${themeQ}`;
}

function createMount(actor, sitting, draftPass) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.title = 'Game preview';
  frame.src = frameUrl(sitting, draftPass);
  const m = {
    actorKey: actor.key, actorSessionId: actor.sessionId, sitting, itemTypes: ['build-number', 'number-entry', 'choose-one'],
    frame, port: null, closed: false, paused: false, state: 'connecting', loads: 0, drops: 0,
    current: null, pendingId: null, waitingTimer: null, readyTimer: null,
    noClock: Boolean(sitting.noClock), pendingContinue: Boolean(sitting.pendingContinue && sitting.worked),
    deferredNeedItem: false, recent: [], lastAnnounce: 0,
  };
  frame.addEventListener('load', () => {
    m.loads += 1;
    if (m.closed) return;
    if (m.loads > 1) { endMount(m, 'reloaded', 'The preview stopped because the frame reloaded.', true); return; }
    const channel = new MessageChannel();
    m.port = channel.port1;
    m.port.onmessage = (event) => receive(m, event.data);
    m.frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [channel.port2]);
    m.readyTimer = setTimeout(() => endMount(m, 'not-ready', 'The game did not answer in time.', true), LIMITS.readyMs);
  });
  $('frame-holder').replaceChildren(frame);
  $('notice').textContent = '';
  $('again').hidden = true;
  hideWorkedPanel();
  return m;
}

async function start() {
  startSeq += 1;
  const mine = startSeq;
  acceptSignIn();
  if (mount) { endMount(mount, 'restarted', '', false); mount = null; }
  $('role-tag').textContent = roleParam === 'operator' ? 'Operator Preview' : 'Parent Preview';
  const actor = await readSessionActor();
  if (mine !== startSeq) return;
  if (actor === undefined) { $('notice').textContent = 'Could not reach the server.'; $('again').hidden = false; return; }
  if (!actor) { $('who').textContent = 'Not signed in'; $('notice').textContent = `Sign in as ${roleParam} first.`; return; }
  $('who').textContent = `Signed in (${actor.role})`;
  const existingId = params.get('sittingId');
  let started;
  try {
    started = existingId
      ? await req('GET', `${API_PREFIX}/${existingId}`)
      : await req('POST', API_PREFIX, { ...parseTarget(), lessonId: params.get('lessonId') ?? '', lessonVersion: Number(params.get('lessonVersion') ?? 1), ...(params.get('stage') ? { stage: params.get('stage') } : {}), mode: settings.mode });
  } catch (err) {
    if (mine === startSeq) { $('notice').textContent = `Could not start preview (${err.code}).`; $('again').hidden = false; }
    return;
  }
  if (mine !== startSeq) return;
  mount = createMount(actor, started.sitting, started.draftPass ?? null);
}

const stopForSignOut = () => { if (mount) endMount(mount, 'signed-out', 'Your sign-in changed or ended. Sign in again to continue.', false); };
onSignInChange(stopForSignOut);
onSignInEnded((sid) => { if (mount && mount.actorSessionId === sid) stopForSignOut(); });

const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
$('pause').addEventListener('click', () => { heartbeat(); pauseMount(mount); });
$('resume').addEventListener('click', () => { heartbeat(); resumeMount(mount); });
$('leave').addEventListener('click', () => leaveMount(mount));
$('worked-continue').addEventListener('click', () => continueWorked(mount));
$('again').addEventListener('click', () => { heartbeat(); start(); });
$('sound').addEventListener('click', () => { heartbeat(); settings.sound = !settings.sound; press('sound', settings.sound); pushSettings(mount); });
$('calm').addEventListener('click', () => { heartbeat(); settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); pushSettings(mount); });
$('reduced').addEventListener('click', () => { heartbeat(); settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); pushSettings(mount); });
press('calm', settings.mode === 'calm');
press('reduced', settings.reducedMotion);
start();
