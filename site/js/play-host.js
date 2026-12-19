import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { onSignInChange, onSignInEnded, signInChangedElsewhere, acceptSignIn } from './identity.js';
import {
  $, req, consumeDraftMeta, parseTarget, writeRef, patchRef, refKeyFor, hideWorkedPanel, showWorkedPanel,
  setControlsDisabled, pauseMountUi, resumeMountUi, wireMountFrame, clearSignedOutUi,
  resetMountUi, buildPreviewFrame, mountInitialUi, showFinishedUi, makeMountState, bindHostControls,
  themeInfoFor, resolveInitialPreview,
} from './play-ui.js';
import {
  UNTIL_KEY, monoNow, readSessionActor, wasCleared, markCleared, onReopened, holdShownLock,
  admitSession, createDeadlineWatchers,
} from './play-deadlines.js';
import { startStudentHost } from './play-student.js';

const params = new URLSearchParams(location.search);
if (params.get('role') === 'student') {
  startStudentHost(params);
} else {
  startPreviewHost();
}

function startPreviewHost() {
const roleParam = params.get('role') === 'operator' ? 'operator' : 'parent';
const API_PREFIX = roleParam === 'operator' ? '/api/operator/game-previews' : '/api/parent/game-previews';
const ACTIVE_PATH = roleParam === 'operator' ? '/api/operator/active' : '/api/parent/active';
const settings = { mode: params.get('mode') === 'calm' ? 'calm' : 'fast', reducedMotion: params.get('reduced') === '1', sound: true };
const docDraft = consumeDraftMeta();
let mount = null;
let startSeq = 0;
let lastRefKey = null;
let keptOutOf = null;

function clearForSignOut(m, notice = 'Your sign-in changed or ended. Sign in again to continue.') {
  startSeq += 1;
  if (m) endMount(m, 'signed-out', notice, false, { signedOut: true });
  else clearSignedOutUi(notice);
}

const { scheduleDraftTimer, scheduleIdleTimer, heartbeat, checkActorNow, sameActor, enforceDeadlines, learnFromTabs } = createDeadlineWatchers({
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
  resetMountUi(m, message, allowRetry, signedOut);
  if (mount === m) mount = null;
}

function failMountRequest(m, err, reason, message) {
  if (m.closed) return;
  if (err.status === 401) clearForSignOut(m);
  else if (err.status === 409) endMount(m, 'preview-ended', 'This preview ended.', true);
  else endMount(m, reason, message, true);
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
    showFinishedUi(roleParam, stateData.completionRecorded);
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
    const readySentAt = monoNow();
    let fresh;
    try { fresh = await req('GET', `${API_PREFIX}/${m.sitting.id}`); } catch (err) {
      failMountRequest(m, err, 'cannot-start', 'Could not load preview state.');
      return undefined;
    }
    if (!(await sameActor(m))) return undefined;
    const s = fresh.sitting;
    m.sitting = s;
    scheduleDraftTimer(m, s.draftPassLeftMs, readySentAt);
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
      failMountRequest(m, err, 'cannot-continue', 'Could not load the next question.');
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

  'pause-request'(m) { pauseMountUi(m, send); },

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
  if (m.closed || !enforceDeadlines(m)) return undefined;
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

async function continueWorked(m) {
  if (!m || m.closed || !m.pendingContinue || !m.pendingContinueItemId || m.continueInFlight) return;
  m.continueInFlight = true;
  heartbeat(m);
  let fresh;
  try {
    fresh = await req('POST', `${API_PREFIX}/${m.sitting.id}/continue`, { itemId: m.pendingContinueItemId });
  } catch (err) {
    failMountRequest(m, err, 'cannot-continue', 'Could not advance after the worked answer.');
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
  if (m.closed) return;
  endMount(m, 'left', 'You left the preview.', true);
  $('who').textContent = '';
}

function createMount(actor, refKey, sitting, draftPass, draftSentAt) {
  const frame = buildPreviewFrame(sitting, draftPass);
  const m = makeMountState(actor, refKey, sitting, frame);
  m.releaseLock = holdShownLock(actor.sessionId);
  wireMountFrame(m, LIMITS.readyMs, (data) => receive(m, data), (reason, msg) => endMount(m, reason, msg, true));
  mountInitialUi(frame, actor.role);
  scheduleIdleTimer(m, actor.idle, actor.sentAt);
  scheduleDraftTimer(m, sitting.draftPassLeftMs, draftSentAt);
  return m.closed ? null : m;
}

async function revalidateLabel() {
  if (mount || !$('who').textContent.startsWith('Signed in')) return;
  const actor = await readSessionActor(roleParam);
  if (mount || actor === undefined) return;
  if (!actor || (await admitSession(roleParam, actor.sessionId)) !== 'open') clearSignedOutUi('Your sign-in ended.');
}

async function start({ restart = false, depth = 0 } = {}) {
  startSeq += 1;
  const mine = startSeq;
  keptOutOf = null;
  acceptSignIn();
  if (mount) { endMount(mount, 'restarted', '', false); mount = null; }
  setControlsDisabled(true);
  $('role-tag').textContent = roleParam === 'operator' ? 'Operator Preview' : 'Parent Preview';
  const actor = await readSessionActor(roleParam);
  if (mine !== startSeq) return;
  if (actor === undefined) { $('notice').textContent = 'Could not reach the server.'; $('again').hidden = false; return; }
  if (!actor) { clearSignedOutUi(`Sign in as ${roleParam} first.`); return; }

  const way = await admitSession(roleParam, actor.sessionId);
  if (mine !== startSeq) return;
  if (way === 'again' && depth < 2) { await start({ restart, depth: depth + 1 }); return; }
  if (way !== 'open') {
    if (way === 'passkey') keptOutOf = actor.sessionId;
    clearSignedOutUi('This page was closed. Sign in again to continue.');
    return;
  }
  if (actor.idle && Number.isFinite(actor.idle.leftMs) && monoNow() >= actor.sentAt + actor.idle.leftMs) {
    markCleared(roleParam, actor.sessionId);
    clearSignedOutUi('This page was closed. Sign in again to continue.');
    return;
  }

  const refKey = refKeyFor(roleParam, actor.key, parseTarget(params), params, settings.mode);
  lastRefKey = refKey;
  let started;
  try {
    started = await resolveInitialPreview({
      roleParam, apiPrefix: API_PREFIX, refKey, restart, params, docDraft, parseTarget: () => parseTarget(params), mode: settings.mode,
    });
  } catch (err) {
    if (mine === startSeq) {
      if (err.status === 401) clearSignedOutUi('Your sign-in ended.');
      else { $('notice').textContent = `Could not start preview (${err.code}).`; $('again').hidden = false; }
    }
    return;
  }
  if (mine !== startSeq) return;
  if (wasCleared(roleParam, actor.sessionId)) {
    if (depth < 2) await start({ restart: false, depth: depth + 1 });
    else clearSignedOutUi('This page was closed. Sign in again to continue.');
    return;
  }
  mount = createMount(actor, refKey, started.sitting, started.draftPass ?? docDraft.pass ?? null, started.sentAt);
}

onReopened(roleParam, () => { if (keptOutOf && !mount) start(); });
bindHostControls({
  untilKey: UNTIL_KEY[roleParam], settings, getMount: () => mount, enforceDeadlines, checkActorNow,
  onIdleFocus: revalidateLabel, learnFromTabs, onSignInChange, onSignInEnded, clearForSignOut,
  heartbeat, pauseMount: (m) => pauseMountUi(m, send), resumeMount: (m) => resumeMountUi(m, send),
  leaveMount, continueWorked, pushSettings,
  onAgain: () => {
    if (lastRefKey) writeRef(lastRefKey, null);
    if (params.get('draft') === '1') { location.reload(); return; }
    start({ restart: true });
  },
});
start();
}
