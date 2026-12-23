import { API_ORIGIN, GAME_ORIGIN } from '../config.js';
import { monoNow } from './play-deadlines.js';

export const $ = (id) => document.getElementById(id);

export class ApiFail extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export async function req(method, path, body) {
  const init = {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  let reply;
  try {
    reply = await fetch(`${API_ORIGIN}${path}`, init);
  } catch {
    throw new ApiFail(0, 'no_connection');
  }
  const data = await reply.json().catch(() => null);
  if (reply.ok && data) return data;
  throw new ApiFail(reply.status, data?.error ?? `http_${reply.status}`);
}

export function consumeDraftMeta() {
  const readMeta = (name) => {
    const el = document.querySelector(`meta[name="${name}"]`);
    const content = el?.getAttribute('content') || null;
    el?.remove();
    return content;
  };
  return { ticket: readMeta('gek-draft-ticket'), pass: readMeta('gek-draft-pass') };
}

export function consumeResumeMeta() {
  const el = document.querySelector('meta[name="gek-resume-pass"]');
  const content = el?.getAttribute('content') || null;
  el?.remove();
  return content;
}

export function parseTarget(params) {
  const b = params.get('b');
  if (b && b.includes('.')) {
    const [gameId, ver] = b.split('.');
    return { gameId, gameVersion: Number(ver) };
  }
  return { gameId: params.get('gameId') ?? '', gameVersion: Number(params.get('gameVersion') ?? 1) };
}

export function readRef(k) {
  try {
    const v = sessionStorage.getItem(k);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export function writeRef(k, val) {
  try {
    if (val) sessionStorage.setItem(k, JSON.stringify(val));
    else sessionStorage.removeItem(k);
  } catch {
    /* storage blocked */
  }
}

export function patchRef(k, patch) {
  if (!k) return;
  const prev = readRef(k);
  const next = prev ? { ...prev, ...patch } : { ...patch };
  if (next.pendingSkip === null) delete next.pendingSkip;
  if (Object.keys(next).length === 0) writeRef(k, null);
  else writeRef(k, next);
}

export function refKeyFor(roleParam, actorKey, target, params, mode) {
  const base = `${target.gameId}.${target.gameVersion}:${params.get('lessonId') ?? ''}.${params.get('lessonVersion') ?? 1}:${params.get('stage') ?? ''}:${mode}`;
  return `gek_play_ref_v1:${roleParam}:${actorKey}:${base}`;
}

export function hideWorkedPanel() {
  $('worked-panel').hidden = true;
  $('worked-continue').hidden = true;
  $('worked-heading').textContent = 'Worked answer';
  $('worked-answer').textContent = '';
  $('worked-explanation').textContent = '';
}

export function reclaimWorkedFocus(m) {
  if (!m || m.closed || !m.pendingContinue) return;
  const btn = $('worked-continue');
  if (!btn || btn.hidden) return;
  if (document.activeElement !== btn) {
    try { m.frame.blur(); } catch { /* ignore cross-origin blur failure */ }
    window.focus();
    btn.focus();
  }
}

export function showWorkedPanel(worked, blocking, m = null) {
  if (!worked) return;
  $('worked-heading').textContent = blocking ? 'Answer explanation — press Continue to go on' : 'Answer check';
  $('worked-answer').textContent = worked.answerText ?? '';
  $('worked-explanation').textContent = worked.explanation ?? '';
  $('worked-panel').hidden = false;
  $('worked-continue').hidden = !blocking;
  if (blocking) reclaimWorkedFocus(m);
}

export function setControlsDisabled(disabled) {
  for (const id of ['pause', 'resume', 'leave', 'sound', 'calm', 'reduced']) $(id).disabled = disabled;
}

export function setPauseUi(paused) {
  $('pause').hidden = paused;
  $('resume').hidden = !paused;
}

export function pauseMountUi(m, send) {
  if (!m || m.closed || m.paused || m.state === 'connecting' || m.state === 'starting') return;
  if (!m.workedPaused) send(m, 'pause');
  m.paused = true;
  m.workedPaused = false;
  setPauseUi(true);
  $('resume').focus();
}

export function resumeMountUi(m, send) {
  if (!m || m.closed || !m.paused) return;
  m.paused = false;
  setPauseUi(false);
  if (m.pendingContinue) { m.workedPaused = true; reclaimWorkedFocus(m); return; }
  send(m, 'resume');
  m.frame.focus();
}

export function wireMountFrame(m, readyMs, onMessage, onError) {
  m.frame.addEventListener('load', () => {
    m.loads += 1;
    if (m.closed) return;
    if (m.loads > 1) { onError('reloaded', 'The preview stopped because the frame reloaded.'); return; }
    const channel = new MessageChannel();
    m.port = channel.port1;
    m.port.onmessage = (event) => onMessage(event.data);
    m.frame.contentWindow.postMessage({ gek: 1, type: 'connect' }, '*', [channel.port2]);
    m.readyTimer = setTimeout(() => onError('not-ready', 'The game did not answer in time.'), readyMs);
  });
}

export function clearSignedOutUi(notice) {
  hideWorkedPanel();
  $('live').textContent = '';
  $('who').textContent = 'Not signed in';
  $('notice').textContent = notice ?? '';
  $('again').hidden = true;
  setPauseUi(false);
  setControlsDisabled(true);
}

export function resetMountUi(m, message, allowRetry, signedOut) {
  clearTimeout(m.readyTimer);
  clearTimeout(m.waitingTimer);
  clearTimeout(m.idleTimer);
  clearTimeout(m.idlePreTimer);
  clearTimeout(m.passTimer);
  m.releaseLock?.();
  m.releaseLock = null;
  if (m.port) { try { m.port.onmessage = null; m.port.close(); } catch { /* already closed */ } }
  m.frame.inert = false;
  m.frame.removeAttribute('tabindex');
  m.frame.remove();
  if (signedOut) {
    patchRef(m.refKey, { pendingSkip: null });
    clearSignedOutUi(message);
    return;
  }
  hideWorkedPanel();
  $('live').textContent = '';
  $('notice').textContent = message ?? '';
  $('again').hidden = !allowRetry;
  setPauseUi(false);
  setControlsDisabled(true);
}

export function frameUrl(sitting, draftPass, resumePass = null) {
  const entry = sitting.entry || 'index.html';
  const themeQ = sitting.theme ? `?t=${sitting.theme.id}.${sitting.theme.version}` : '';
  if (draftPass) return `${GAME_ORIGIN}/draft/${draftPass}/${entry}${themeQ}`;
  if (resumePass) return `${GAME_ORIGIN}/resume/${resumePass}/${entry}${themeQ}`;
  return `${GAME_ORIGIN}/b/${sitting.gameId}/${sitting.gameVersion}/${entry}${themeQ}`;
}

export function buildPreviewFrame(sitting, draftPass, resumePass = null, title = 'Game preview') {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.title = title;
  frame.src = frameUrl(sitting, draftPass, resumePass);
  return frame;
}

export function mountInitialUi(frame, role) {
  $('frame-holder').replaceChildren(frame);
  $('notice').textContent = '';
  $('again').hidden = true;
  hideWorkedPanel();
  $('who').textContent = `Signed in (${role})`;
  setControlsDisabled(false);
}

export function showFinishedUi(roleParam, completionRecorded) {
  $('again').hidden = false;
  $('notice').textContent = roleParam === 'operator' && completionRecorded
    ? 'Preview finished and recorded for release.'
    : 'Preview finished.';
}

export function makeMountState(actor, refKey, sitting, frame) {
  return {
    actorKey: actor.key, actorSessionId: actor.sessionId, refKey, sitting,
    frame, port: null, closed: false, paused: false, workedPaused: false, state: 'connecting', loads: 0, drops: 0,
    current: null, pendingId: null, waitingTimer: null, readyTimer: null, idleTimer: null, idlePreTimer: null,
    idleUntil: null, idleEndsAt: null, idleLimitMs: null, lastIdleSentAt: -Infinity,
    passTimer: null, draftUntil: null, lastDraftSentAt: -Infinity,
    skipInFlight: null, noClock: Boolean(sitting.noClock),
    pendingContinue: Boolean(sitting.pendingContinue && sitting.worked),
    pendingContinueItemId: sitting.pendingContinueItemId ?? null, deferredNeedItem: false, recent: [], lastAnnounce: -Infinity,
  };
}

export function bindHostControls({
  untilKey, settings, getMount, enforceDeadlines, checkActorNow, onIdleFocus, learnFromTabs,
  onSignInChange, onSignInEnded, clearForSignOut, heartbeat, pauseMount, resumeMount,
  leaveMount, continueWorked, pushSettings, onAgain,
}) {
  const gateExpiredInput = (event) => {
    const m = getMount();
    if (!m || m.closed || enforceDeadlines(m)) return;
    event.stopImmediatePropagation();
    if (event.cancelable) event.preventDefault();
  };
  for (const type of ['pointerdown', 'keydown', 'click']) window.addEventListener(type, gateExpiredInput, { capture: true });

  const onReturn = () => { const m = getMount(); if (m) checkActorNow(m); else onIdleFocus?.(); };
  onSignInChange(() => clearForSignOut(getMount()));
  onSignInEnded((sid) => { const m = getMount(); if (m && m.actorSessionId === sid) clearForSignOut(m); });
  window.addEventListener('blur', () => { const m = getMount(); if (m?.pendingContinue && !m.closed && document.activeElement === m.frame) setTimeout(() => reclaimWorkedFocus(m), 0); });
  window.addEventListener('focus', onReturn);
  window.addEventListener('pageshow', onReturn);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) onReturn(); });
  window.addEventListener('storage', (event) => { const m = getMount(); if (m && !m.closed && event.key === untilKey) learnFromTabs(m); });

  $('pause').addEventListener('click', () => { heartbeat(getMount()); pauseMount(getMount()); });
  $('resume').addEventListener('click', () => { heartbeat(getMount()); resumeMount(getMount()); });
  $('leave').addEventListener('click', () => leaveMount(getMount()));
  $('worked-continue').addEventListener('click', () => continueWorked(getMount()));
  $('again').addEventListener('click', onAgain);
  $('sound').addEventListener('click', () => { heartbeat(getMount()); settings.sound = !settings.sound; press('sound', settings.sound); pushSettings(getMount()); });
  $('calm').addEventListener('click', () => { heartbeat(getMount()); settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); pushSettings(getMount()); });
  $('reduced').addEventListener('click', () => { heartbeat(getMount()); settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); pushSettings(getMount()); });
  press('calm', settings.mode === 'calm');
  press('reduced', settings.reducedMotion);
}

export const themeInfoFor = (s) => (
  s.theme ? { id: s.theme.id, version: s.theme.version, base: `${GAME_ORIGIN}/t/${s.theme.id}/${s.theme.version}/`, files: s.theme.files ?? [] } : null
);

export const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));

export async function resolveInitialPreview({ roleParam, apiPrefix, refKey, restart, params, docDraft, parseTarget: targetFn, mode }) {
  const explicitId = params.get('sittingId');
  let saved = restart ? null : readRef(refKey);
  if (restart) writeRef(refKey, null);
  const draftTicket = roleParam === 'operator' ? docDraft.ticket : null;
  let result = null;
  let sentAt = monoNow();
  const resumeId = explicitId || saved?.sittingId || null;
  if (resumeId) {
    try {
      sentAt = monoNow();
      const path = roleParam === 'operator' ? `${apiPrefix}/${resumeId}/resume` : `${apiPrefix}/${resumeId}`;
      result = await req(roleParam === 'operator' ? 'POST' : 'GET', path, roleParam === 'operator' ? (draftTicket ? { draftTicket } : {}) : undefined);
    } catch (err) {
      if (explicitId || (err.status !== 404 && err.status !== 409)) throw err;
      saved = null;
      writeRef(refKey, null);
    }
  }
  if (!result) {
    const startKey = saved?.startKey || crypto.randomUUID();
    writeRef(refKey, { startKey });
    sentAt = monoNow();
    result = await req('POST', apiPrefix, {
      ...targetFn(), lessonId: params.get('lessonId') ?? '', lessonVersion: Number(params.get('lessonVersion') ?? 1),
      ...(params.get('stage') ? { stage: params.get('stage') } : {}), mode, startKey,
      ...(draftTicket ? { draftTicket } : {}),
    });
    patchRef(refKey, { sittingId: result.sitting.id, startKey });
  }
  const pendingSkip = saved?.pendingSkip;
  if (pendingSkip?.sittingId === result.sitting.id) {
    if (!result.sitting.finished && !result.sitting.ended && result.sitting.item?.itemId === pendingSkip.itemId && !result.sitting.noClock) {
      try {
        await req('POST', `${apiPrefix}/${result.sitting.id}/skip`, { itemId: pendingSkip.itemId });
        result.sitting.noClock = true;
        patchRef(refKey, { pendingSkip: null });
      } catch (err) {
        if (err.status === 409) patchRef(refKey, { pendingSkip: null });
        else throw err;
      }
    } else {
      patchRef(refKey, { pendingSkip: null });
    }
  }
  return { ...result, sentAt };
}
