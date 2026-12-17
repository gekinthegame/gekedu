import { API_ORIGIN, GAME_ORIGIN } from '../config.js';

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

export async function readSessionActor(roleParam) {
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

export function frameUrl(sitting, draftPass) {
  const entry = sitting.entry || 'index.html';
  const themeQ = sitting.theme ? `?t=${sitting.theme.id}.${sitting.theme.version}` : '';
  if (draftPass) return `${GAME_ORIGIN}/draft/${draftPass}/${entry}${themeQ}`;
  return `${GAME_ORIGIN}/b/${sitting.gameId}/${sitting.gameVersion}/${entry}${themeQ}`;
}

export const themeInfoFor = (s) => (
  s.theme ? { id: s.theme.id, version: s.theme.version, base: `${GAME_ORIGIN}/t/${s.theme.id}/${s.theme.version}/`, files: s.theme.files ?? [] } : null
);

export const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));

export function createDeadlineWatchers({ roleParam, apiPrefix, activePath, signInChangedElsewhere, onSignOut, onDraftExpired, onLostConnection }) {
  function scheduleDraftTimer(m, leftMs) {
    clearTimeout(m.passTimer);
    if (roleParam !== 'operator' || !Number.isFinite(leftMs)) return;
    const mySeq = (m.passSeq += 1);
    m.passTimer = setTimeout(() => { if (!m.closed && mySeq === m.passSeq) checkDraftDeadline(m); }, Math.max(250, Math.min(leftMs + 50, 2_000_000)));
  }

  async function checkDraftDeadline(m) {
    if (!m || m.closed || roleParam !== 'operator') return;
    try {
      const data = await req('GET', `${apiPrefix}/${m.sitting.id}`);
      if (!m.closed && Number.isFinite(data?.sitting?.draftPassLeftMs)) scheduleDraftTimer(m, data.sitting.draftPassLeftMs);
    } catch (err) {
      if (m.closed) return;
      if (err.status === 409) onDraftExpired(m);
      else if (err.status === 401) onSignOut(m);
      else scheduleDraftTimer(m, 5000);
    }
  }

  function scheduleIdleTimer(m, idle) {
    clearTimeout(m.idleTimer);
    if (!idle || !Number.isFinite(idle.leftMs)) return;
    const mySeq = (m.idleSeq += 1);
    m.idleTimer = setTimeout(async () => {
      if (m.closed || mySeq !== m.idleSeq) return;
      const now = await readSessionActor(roleParam);
      if (m.closed || mySeq !== m.idleSeq) return;
      if (now === undefined) { scheduleIdleTimer(m, { leftMs: 5000 }); return; }
      if (!now || now.key !== m.actorKey) { onSignOut(m); return; }
      scheduleIdleTimer(m, now.idle);
      if (roleParam === 'operator') checkDraftDeadline(m);
    }, Math.max(250, idle.leftMs + 50));
  }

  function heartbeat(m) {
    if (!m || m.closed || !m.actorSessionId) return;
    req('POST', activePath, { session: m.actorSessionId })
      .then((data) => {
        if (m.closed) return;
        if (data?.idle) scheduleIdleTimer(m, data.idle);
        if (roleParam === 'operator') checkDraftDeadline(m);
      })
      .catch((err) => { if (!m.closed && (err.status === 401 || err.status === 409)) onSignOut(m); });
  }

  async function checkActorNow(m) {
    if (!m || m.closed) return;
    if (signInChangedElsewhere()) { onSignOut(m); return; }
    const now = await readSessionActor(roleParam);
    if (m.closed || now === undefined) return;
    if (!now || now.key !== m.actorKey) { onSignOut(m); return; }
    scheduleIdleTimer(m, now.idle);
    if (roleParam === 'operator') await checkDraftDeadline(m);
  }

  async function sameActor(m) {
    if (m.closed) return false;
    if (signInChangedElsewhere()) { onSignOut(m); return false; }
    const now = await readSessionActor(roleParam);
    if (m.closed) return false;
    if (now && now.key === m.actorKey) { scheduleIdleTimer(m, now.idle); return true; }
    if (now === undefined) onLostConnection(m);
    else onSignOut(m);
    return false;
  }

  return { scheduleDraftTimer, scheduleIdleTimer, heartbeat, checkActorNow, sameActor };
}

export async function resolveInitialPreview({ roleParam, apiPrefix, refKey, restart, params, docDraft, parseTarget, mode }) {
  const explicitId = params.get('sittingId');
  let saved = restart ? null : readRef(refKey);
  if (restart) writeRef(refKey, null);
  const draftTicket = roleParam === 'operator' ? docDraft.ticket : null;
  let result = null;
  const resumeId = explicitId || saved?.sittingId || null;
  if (resumeId) {
    try {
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
    result = await req('POST', apiPrefix, {
      ...parseTarget(), lessonId: params.get('lessonId') ?? '', lessonVersion: Number(params.get('lessonVersion') ?? 1),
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
  return result;
}
