import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { onSignInChange, onSignInEnded, signInChangedElsewhere, acceptSignIn } from './identity.js';
import {
  $, req, consumeDraftMeta, writeRef, patchRef, refKeyFor, readSessionActor, hideWorkedPanel, showWorkedPanel,
  reclaimWorkedFocus, setControlsDisabled, frameUrl, themeInfoFor, press, createDeadlineWatchers, resolveInitialPreview,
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
const docDraft = consumeDraftMeta();
let mount = null;
let startSeq = 0;
let lastRefKey = null;

function clearForSignOut(m, notice = 'Your sign-in changed or ended. Sign in again to continue.') {
  startSeq += 1;
  if (m) endMount(m, 'signed-out', notice, false, { signedOut: true });
}

const { scheduleDraftTimer, scheduleIdleTimer, heartbeat, checkActorNow, sameActor } = createDeadlineWatchers({
  roleParam,
  apiPrefix: API_PREFIX,
  activePath: ACTIVE_PATH,
  signInChangedElsewhere,
  onSignOut: clearForSignOut,
  onDraftExpired: (m) => endMount(m, 'draft-expired', 'This draft preview expired.', true, { signedOut: false }),
  onLostConnection: (m) => endMount(m, 'cannot-continue', 'Lost connection. Answers already checked were saved.', true),
});

const effectiveSettings = (m) => ({ ...settings, mode: m.noClock ? 'calm' : settings.mode });
const pushSettings = (m) => {
  if (m && !m.closed && m.state !== 'connecting' && m.state !== 'starting') send(m, 'settings', effectiveSettings(m));
};

function blockFrameForWorked(m) {
  m.frame.inert = true;
  m.frame.tabIndex = -1;
  if (!m.paused && !m.workedPaused) {
    m.workedPaused = true;
    send(m, 'pause');
  }
}

function endMount(m, reason, message, allowRetry, { signedOut = false } = {}) {
  if (m.closed) return;
  m.closed = true;
  m.state = 'ended';
  clearTimeout(m.readyTimer);
  clearTimeout(m.waitingTimer);
  clearTimeout(m.idleTimer);
  clearTimeout(m.passTimer);
  if (m.port) { try { m.port.onmessage = null; m.port.close(); } catch { /* already closed */ } }
  m.frame.inert = false;
  m.frame.removeAttribute('tabindex');
  m.frame.remove();
  hideWorkedPanel();
  $('live').textContent = '';
  $('notice').textContent = message ?? '';
  $('again').hidden = signedOut || !allowRetry;
  $('resume').hidden = true;
  $('pause').hidden = false;
  if (signedOut) {
    patchRef(m.refKey, { pendingSkip: null });
    $('who').textContent = 'Not signed in';
    setControlsDisabled(true);
  }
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
    patchRef(m.refKey, { pendingSkip: null });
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
    blockFrameForWorked(m);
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
        if (err.status === 401) clearForSignOut(m);
        else if (err.status === 409) endMount(m, 'preview-ended', 'This preview ended.', true);
        else endMount(m, 'cannot-start', 'Could not load preview state.', true);
      }
      return undefined;
    }
    if (!(await sameActor(m))) return undefined;
    const s = fresh.sitting;
    m.sitting = s;
    scheduleDraftTimer(m, s.draftPassLeftMs);
    m.noClock = Boolean(s.noClock);
    m.pendingContinue = Boolean(s.pendingContinue && s.worked);
    m.pendingContinueItemId = s.pendingContinueItemId ?? null;
    if (m.pendingContinue) { m.frame.inert = true; m.frame.tabIndex = -1; }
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
    if (m.pendingContinue) {
      m.workedPaused = true;
      send(m, 'pause');
      showWorkedPanel(s.worked, true, m);
    }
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
        else if (err.status === 409) endMount(m, 'preview-ended', 'This preview ended.', true);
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
      blockFrameForWorked(m);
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
    patchRef(m.refKey, { pendingSkip: { sittingId: m.sitting.id, itemId: msg.itemId } });
    pushSettings(m);
    m.skipInFlight = req('POST', `${API_PREFIX}/${m.sitting.id}/skip`, { itemId: msg.itemId })
      .then(() => { patchRef(m.refKey, { pendingSkip: null }); })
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
  if (!m.workedPaused) send(m, 'pause');
  m.paused = true;
  m.workedPaused = false;
  $('pause').hidden = true;
  $('resume').hidden = false;
  $('resume').focus();
}

function resumeMount(m) {
  if (!m || m.closed || !m.paused) return;
  m.paused = false;
  $('resume').hidden = true;
  $('pause').hidden = false;
  if (m.pendingContinue) { m.workedPaused = true; reclaimWorkedFocus(m); return; }
  send(m, 'resume');
  m.frame.focus();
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
  m.frame.removeAttribute('tabindex');
  hideWorkedPanel();
  if (m.workedPaused && !m.paused) { m.workedPaused = false; send(m, 'resume'); }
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
    frame, port: null, closed: false, paused: false, workedPaused: false, state: 'connecting', loads: 0, drops: 0,
    current: null, pendingId: null, waitingTimer: null, readyTimer: null, idleTimer: null, idleSeq: 0,
    passTimer: null, passSeq: 0, skipInFlight: null, noClock: Boolean(sitting.noClock),
    pendingContinue: Boolean(sitting.pendingContinue && sitting.worked),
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
  scheduleDraftTimer(m, sitting.draftPassLeftMs);
  return m;
}

async function start({ restart = false } = {}) {
  startSeq += 1;
  const mine = startSeq;
  acceptSignIn();
  if (mount) { endMount(mount, 'restarted', '', false); mount = null; }
  setControlsDisabled(false);
  $('role-tag').textContent = roleParam === 'operator' ? 'Operator Preview' : 'Parent Preview';
  const actor = await readSessionActor(roleParam);
  if (mine !== startSeq) return;
  if (actor === undefined) { $('notice').textContent = 'Could not reach the server.'; $('again').hidden = false; return; }
  if (!actor) { $('who').textContent = 'Not signed in'; $('notice').textContent = `Sign in as ${roleParam} first.`; setControlsDisabled(true); return; }
  $('who').textContent = `Signed in (${actor.role})`;

  const refKey = refKeyFor(roleParam, actor.key, parseTarget(), params, settings.mode);
  lastRefKey = refKey;
  let started;
  try {
    started = await resolveInitialPreview({
      roleParam, apiPrefix: API_PREFIX, refKey, restart, params, docDraft, parseTarget, mode: settings.mode,
    });
  } catch (err) {
    if (mine === startSeq) {
      if (err.status === 401) { $('who').textContent = 'Not signed in'; $('notice').textContent = 'Your sign-in ended.'; setControlsDisabled(true); }
      else { $('notice').textContent = `Could not start preview (${err.code}).`; $('again').hidden = false; }
    }
    return;
  }
  if (mine !== startSeq) return;
  mount = createMount(actor, refKey, started.sitting, started.draftPass ?? docDraft.pass ?? null);
}

const stopForSignOut = () => clearForSignOut(mount);
onSignInChange(stopForSignOut);
onSignInEnded((sid) => { if (mount && mount.actorSessionId === sid) clearForSignOut(mount); });
window.addEventListener('blur', () => { if (mount?.pendingContinue && !mount.closed && document.activeElement === mount.frame) setTimeout(() => reclaimWorkedFocus(mount), 0); });
window.addEventListener('focus', () => checkActorNow(mount));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkActorNow(mount); });

$('pause').addEventListener('click', () => { heartbeat(mount); pauseMount(mount); });
$('resume').addEventListener('click', () => { heartbeat(mount); resumeMount(mount); });
$('leave').addEventListener('click', () => leaveMount(mount));
$('worked-continue').addEventListener('click', () => continueWorked(mount));
$('again').addEventListener('click', () => {
  if (lastRefKey) writeRef(lastRefKey, null);
  if (params.get('draft') === '1') { location.reload(); return; }
  start({ restart: true });
});
$('sound').addEventListener('click', () => { heartbeat(mount); settings.sound = !settings.sound; press('sound', settings.sound); pushSettings(mount); });
$('calm').addEventListener('click', () => { heartbeat(mount); settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); pushSettings(mount); });
$('reduced').addEventListener('click', () => { heartbeat(mount); settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); pushSettings(mount); });
press('calm', settings.mode === 'calm');
press('reduced', settings.reducedMotion);
start();
