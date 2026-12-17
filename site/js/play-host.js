import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { onSignInChange, onSignInEnded, signInChangedElsewhere, acceptSignIn } from './identity.js';
import {
  $, req, readRef, writeRef, hideWorkedPanel, showWorkedPanel,
  setControlsDisabled, frameUrl, themeInfoFor, press,
} from './play-ui.js';

const params = new URLSearchParams(location.search);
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
let lastRefKey = null;

const refKeyFor = (actorKey) => {
  const target = parseTarget();
  const base = `${target.gameId}.${target.gameVersion}:${params.get('lessonId') ?? ''}.${params.get('lessonVersion') ?? 1}:${params.get('stage') ?? ''}`;
  return `gek_play_ref_v1:${roleParam}:${actorKey}:${base}`;
};

async function readSessionActor() {
  try {
    const s = await req('GET', '/api/session');
    if (roleParam === 'operator') {
      return s.operator === 'operator' && s.operatorSessionId
        ? { role: 'operator', sessionId: s.operatorSessionId, key: s.operatorSessionId, idle: s.operatorIdle ?? null }
        : null;
    }
    return s.role === 'parent' && s.sessionId && s.family
      ? { role: 'parent', sessionId: s.sessionId, key: `${s.family}:${s.sessionId}`, idle: s.idle ?? null }
      : null;
  } catch {
    return undefined;
  }
}

function scheduleIdleTimer(m, idle) {
  clearTimeout(m.idleTimer);
  if (!idle || !Number.isFinite(idle.leftMs)) return;
  m.idleTimer = setTimeout(async () => {
    if (m.closed) return;
    const now = await readSessionActor();
    if (!m.closed && (!now || now.key !== m.actorKey)) clearForSignOut(m);
  }, Math.max(250, idle.leftMs + 50));
}

function heartbeat(m) {
  if (!m || m.closed || !m.actorSessionId) return;
  req('POST', ACTIVE_PATH, { session: m.actorSessionId })
    .then((data) => { if (!m.closed && data?.idle) scheduleIdleTimer(m, data.idle); })
    .catch((err) => {
      if (!m.closed && (err.status === 401 || err.status === 409)) clearForSignOut(m);
    });
}

function clearForSignOut(m, notice = 'Your sign-in changed or ended. Sign in again to continue.') {
  startSeq += 1;
  if (m) endMount(m, 'signed-out', notice, false, { signedOut: true });
}

async function sameActor(m) {
  if (m.closed) return false;
  if (signInChangedElsewhere()) { clearForSignOut(m); return false; }
  const now = await readSessionActor();
  if (m.closed) return false;
  if (now && now.key === m.actorKey) return true;
  if (now === undefined) endMount(m, 'cannot-continue', 'Lost connection. Answers already checked were saved.', true);
  else clearForSignOut(m);
  return false;
}

const effectiveSettings = (m) => ({ ...settings, mode: m.noClock ? 'calm' : settings.mode });
const pushSettings = (m) => {
  if (m && !m.closed && m.state !== 'connecting' && m.state !== 'starting') send(m, 'settings', effectiveSettings(m));
};

function endMount(m, reason, message, allowRetry, { signedOut = false } = {}) {
  if (m.closed) return;
  m.closed = true;
  m.state = 'ended';
  clearTimeout(m.readyTimer);
  clearTimeout(m.waitingTimer);
  clearTimeout(m.idleTimer);
  if (m.port) { try { m.port.onmessage = null; m.port.close(); } catch { /* already closed */ } }
  m.frame.inert = false;
  m.frame.remove();
  hideWorkedPanel();
  $('live').textContent = '';
  $('notice').textContent = message ?? '';
  $('again').hidden = signedOut || !allowRetry;
  $('resume').hidden = true;
  $('pause').hidden = false;
  if (signedOut) { $('who').textContent = 'Not signed in'; setControlsDisabled(true); }
  if (mount === m) mount = null;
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
  if (m.drops >= LIMITS.dropsBeforeEnd) endMount(m, 'misbehaved', 'The preview stopped because the game sent unexpected messages.', true);
}

async function deliverStateOrItem(m, stateData) {
  if (m.closed) return;
  if (stateData.finished) {
    m.noClock = false;
    send(m, 'finished', { summary: { done: stateData.done } });
    if (!m.closed) { m.state = 'finished'; m.current = null; }
    $('again').hidden = false;
    $('notice').textContent = roleParam === 'operator' && stateData.completionRecorded
      ? 'Preview finished and recorded for release.'
      : 'Preview finished.';
    return;
  }
  if (stateData.pendingContinue && stateData.worked) {
    m.pendingContinue = true;
    m.pendingContinueItemId = stateData.pendingContinueItemId;
    m.frame.inert = true;
    showWorkedPanel(stateData.worked, true, m);
    return;
  }
  const wantNoClock = Boolean(stateData.noClock);
  if (wantNoClock !== m.noClock || wantNoClock) { m.noClock = wantNoClock; pushSettings(m); }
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
    try { fresh = await req('GET', `${API_PREFIX}/${m.sitting.id}`); } catch (err) {
      if (!m.closed) {
        if (err.status === 401 || err.status === 409) clearForSignOut(m);
        else endMount(m, 'cannot-start', 'Could not load preview state.', true);
      }
      return undefined;
    }
    if (!(await sameActor(m))) return undefined;
    const s = fresh.sitting;
    m.sitting = s;
    m.noClock = Boolean(s.noClock);
    m.pendingContinue = Boolean(s.pendingContinue && s.worked);
    m.pendingContinueItemId = s.pendingContinueItemId ?? null;
    if (m.pendingContinue) m.frame.inert = true;
    send(m, 'init', {
      ...effectiveSettings(m),
      preview: true,
      state: stateOk(s.savedState) ? s.savedState : null,
      theme: themeInfoFor(s),
      itemTypes: s.itemTypes,
      total: s.total,
      done: s.done,
    });
    if (m.closed) return undefined;
    m.state = 'idle';
    if (m.pendingContinue) showWorkedPanel(s.worked, true, m);
    return undefined;
  },

  async 'need-item'(m) {
    m.state = 'requested';
    if (m.pendingContinue) { m.deferredNeedItem = true; return undefined; }
    if (m.skipInFlight) { await m.skipInFlight; if (m.closed) return undefined; }
    let fresh;
    try { fresh = await req('GET', `${API_PREFIX}/${m.sitting.id}`); } catch (err) {
      if (!m.closed) {
        if (err.status === 401) clearForSignOut(m);
        else endMount(m, 'cannot-continue', 'Could not load the next question.', true);
      }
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
    heartbeat(m);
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
      if (err.status === 422) { m.state = 'showing'; send(m, 'rejected', { itemId, reason: 'not-valid' }); return undefined; }
      if (err.status === 401) { clearForSignOut(m); return undefined; }
      endMount(m, 'refused', `Answer could not be checked (${err.code}).`, true);
      return undefined;
    }
    clearTimeout(m.waitingTimer);
    if (!(await sameActor(m)) || m.pendingId !== myAttemptId) return undefined;
    m.pendingId = null;

    const blocked = Boolean(reply.pendingContinue && reply.worked);
    if (blocked) {
      m.pendingContinue = true;
      m.pendingContinueItemId = itemId;
      m.frame.inert = true;
    }
    send(m, 'result', {
      itemId, correct: reply.correct, done: reply.done,
      ...(reply.feedback ? { feedback: reply.feedback } : {}),
      ...(reply.reveal ? { reveal: reply.reveal } : {}),
    });
    if (m.closed) return undefined;
    if (blocked) showWorkedPanel(reply.worked, true, m);
    else if (reply.worked) showWorkedPanel(reply.worked, false, m);
    if (reply.done) { m.state = 'idle'; m.current = null; }
    else { m.state = 'showing'; m.current = { ...m.current, tryNumber: reply.tryNumber + 1 }; }
    return undefined;
  },

  skipped(m, msg) {
    if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
    m.state = 'idle';
    m.current = null;
    m.noClock = true;
    pushSettings(m);
    m.skipInFlight = req('POST', `${API_PREFIX}/${m.sitting.id}/skip`, { itemId: msg.itemId })
      .catch((err) => {
        if (!m.closed) {
          if (err.status === 401) clearForSignOut(m);
          else endMount(m, 'cannot-continue', 'Could not save timeout state.', true);
        }
      })
      .finally(() => { m.skipInFlight = null; });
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
  if (!checked.ok) return checked.unknown ? undefined : drop(m);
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
  if (!m.pendingContinue) m.frame.focus();
}

async function continueWorked(m) {
  if (!m || m.closed || !m.pendingContinue || !m.pendingContinueItemId || m.continueInFlight) return;
  m.continueInFlight = true;
  heartbeat(m);
  let fresh;
  try {
    fresh = await req('POST', `${API_PREFIX}/${m.sitting.id}/continue`, { itemId: m.pendingContinueItemId });
  } catch (err) {
    if (!m.closed) {
      if (err.status === 401) clearForSignOut(m);
      else endMount(m, 'cannot-continue', 'Could not advance after the worked answer.', true);
    }
    return;
  } finally {
    m.continueInFlight = false;
  }
  if (!(await sameActor(m))) return;
  m.pendingContinue = false;
  m.pendingContinueItemId = null;
  m.frame.inert = false;
  hideWorkedPanel();
  m.frame.focus();
  if (m.deferredNeedItem) { m.deferredNeedItem = false; await deliverStateOrItem(m, fresh.sitting); }
}

async function leaveMount(m) {
  if (!m || m.closed) return;
  heartbeat(m);
  writeRef(m.refKey, null);
  send(m, 'stop');
  try { await req('POST', `${API_PREFIX}/${m.sitting.id}/end`, {}); } catch { /* server revokes on idle/logout too */ }
  endMount(m, 'left', 'You left the preview.', true);
}

function createMount(actor, refKey, sitting, draftPass) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.title = 'Game preview';
  frame.src = frameUrl(sitting, draftPass);
  const m = {
    actorKey: actor.key, actorSessionId: actor.sessionId, refKey, sitting,
    frame, port: null, closed: false, paused: false, state: 'connecting', loads: 0, drops: 0,
    current: null, pendingId: null, waitingTimer: null, readyTimer: null, idleTimer: null, skipInFlight: null,
    noClock: Boolean(sitting.noClock), pendingContinue: Boolean(sitting.pendingContinue && sitting.worked),
    pendingContinueItemId: sitting.pendingContinueItemId ?? null, deferredNeedItem: false, recent: [], lastAnnounce: 0,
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
  scheduleIdleTimer(m, actor.idle);
  return m;
}

async function resolveInitialPreview(actor, refKey, restart) {
  const explicitId = params.get('sittingId');
  const saved = restart ? null : readRef(refKey);
  if (restart) writeRef(refKey, null);
  const resumeId = explicitId || saved?.sittingId || null;
  if (resumeId) {
    try {
      const path = roleParam === 'operator' ? `${API_PREFIX}/${resumeId}/resume` : `${API_PREFIX}/${resumeId}`;
      return await req(roleParam === 'operator' ? 'POST' : 'GET', path, roleParam === 'operator' ? {} : undefined);
    } catch (err) {
      if (explicitId || (err.status !== 404 && err.status !== 409)) throw err;
      writeRef(refKey, null);
    }
  }
  const startKey = saved?.startKey || crypto.randomUUID();
  writeRef(refKey, { startKey });
  const started = await req('POST', API_PREFIX, {
    ...parseTarget(), lessonId: params.get('lessonId') ?? '', lessonVersion: Number(params.get('lessonVersion') ?? 1),
    ...(params.get('stage') ? { stage: params.get('stage') } : {}), mode: settings.mode, startKey,
  });
  writeRef(refKey, { sittingId: started.sitting.id, startKey });
  return started;
}

async function start({ restart = false } = {}) {
  startSeq += 1;
  const mine = startSeq;
  acceptSignIn();
  if (mount) { endMount(mount, 'restarted', '', false); mount = null; }
  setControlsDisabled(false);
  $('role-tag').textContent = roleParam === 'operator' ? 'Operator Preview' : 'Parent Preview';
  const actor = await readSessionActor();
  if (mine !== startSeq) return;
  if (actor === undefined) { $('notice').textContent = 'Could not reach the server.'; $('again').hidden = false; return; }
  if (!actor) { $('who').textContent = 'Not signed in'; $('notice').textContent = `Sign in as ${roleParam} first.`; setControlsDisabled(true); return; }
  $('who').textContent = `Signed in (${actor.role})`;

  const refKey = refKeyFor(actor.key);
  lastRefKey = refKey;
  let started;
  try {
    started = await resolveInitialPreview(actor, refKey, restart);
  } catch (err) {
    if (mine === startSeq) {
      if (err.status === 401) { $('who').textContent = 'Not signed in'; $('notice').textContent = 'Your sign-in ended.'; setControlsDisabled(true); }
      else { $('notice').textContent = `Could not start preview (${err.code}).`; $('again').hidden = false; }
    }
    return;
  }
  if (mine !== startSeq) return;
  mount = createMount(actor, refKey, started.sitting, started.draftPass ?? null);
}

const stopForSignOut = () => clearForSignOut(mount);
onSignInChange(stopForSignOut);
onSignInEnded((sid) => { if (mount && mount.actorSessionId === sid) clearForSignOut(mount); });

$('pause').addEventListener('click', () => { heartbeat(mount); pauseMount(mount); });
$('resume').addEventListener('click', () => { heartbeat(mount); resumeMount(mount); });
$('leave').addEventListener('click', () => leaveMount(mount));
$('worked-continue').addEventListener('click', () => continueWorked(mount));
$('again').addEventListener('click', () => {
  if (params.get('draft') === '1') { if (lastRefKey) writeRef(lastRefKey, null); location.reload(); return; }
  start({ restart: true });
});
$('sound').addEventListener('click', () => { heartbeat(mount); settings.sound = !settings.sound; press('sound', settings.sound); pushSettings(mount); });
$('calm').addEventListener('click', () => { heartbeat(mount); settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); pushSettings(mount); });
$('reduced').addEventListener('click', () => { heartbeat(mount); settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); pushSettings(mount); });
press('calm', settings.mode === 'calm');
press('reduced', settings.reducedMotion);
start();
