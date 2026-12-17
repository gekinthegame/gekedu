import { req } from './play-ui.js';

export const UNTIL_KEY = { parent: 'gek_parent_until_v1', operator: 'gek_operator_until_v1' };
export const CLEARED_KEY = { parent: 'gek_parent_cleared_v1', operator: 'gek_operator_cleared_v1' };

const MAX_TIMER_MS = 2_000_000;
const lockNameFor = (session) => `gek_parent_shown_${session}`;

let monoTime = Date.now();
let seenClock = monoTime;
let seenPerf = performance.now();

/** Monotonic clock immune to wall-clock setbacks and sleep pauses. */
export function monoNow() {
  const clock = Date.now();
  const perf = performance.now();
  monoTime += Math.max(clock - seenClock, perf - seenPerf);
  seenClock = clock;
  seenPerf = perf;
  return monoTime;
}

/** Fetches the current session actor and stamps the request send time. */
export async function readSessionActor(roleParam, nowFn = monoNow) {
  const sentAt = nowFn();
  try {
    const s = await req('GET', '/api/session');
    if (roleParam === 'operator') {
      return s.operator === 'operator' && s.operatorSessionId
        ? { role: 'operator', sessionId: s.operatorSessionId, key: s.operatorSessionId, idle: s.operatorIdle ?? null, sentAt }
        : null;
    }
    return s.role === 'parent' && s.sessionId && s.family
      ? { role: 'parent', sessionId: s.sessionId, key: `${s.family}:${s.sessionId}`, idle: s.idle ?? null, sentAt }
      : null;
  } catch {
    return undefined;
  }
}

/** True if this exact sign-in was cleared on this browser after its idle limit. */
export function wasCleared(roleParam, session) {
  if (!session) return false;
  try { return JSON.parse(localStorage.getItem(CLEARED_KEY[roleParam]))?.session === session; } catch { return false; }
}

/** Records that this sign-in's screen was cleared here so reload cannot reopen an unconfirmed cookie. */
export function markCleared(roleParam, session) {
  if (!session) return;
  try { localStorage.setItem(CLEARED_KEY[roleParam], JSON.stringify({ session })); } catch { /* storage refused */ }
}

/** Clears the local lock for this exact sign-in after the server confirms active use in this tab. */
export function reopenCleared(roleParam, session) {
  try { if (wasCleared(roleParam, session)) localStorage.removeItem(CLEARED_KEY[roleParam]); } catch { /* storage refused */ }
}

/** Calls `handler` when another tab lifts the cleared-session lock for `roleParam`. */
export function onReopened(roleParam, handler) {
  window.addEventListener('storage', (event) => {
    if (event.key === CLEARED_KEY[roleParam] && event.newValue === null) handler();
  });
}

/** Holds a shared Web Lock while a tab shows `session`, returning a release function. */
export function holdShownLock(session) {
  if (!session) return null;
  let letGo = null;
  const held = new Promise((release) => { letGo = release; });
  navigator.locks?.request(lockNameFor(session), { mode: 'shared' }, () => held)
    .catch(() => { /* no locks here: other tabs take this one for closed */ });
  return () => { letGo?.(); letGo = null; };
}

/** True if another tab currently holds the shared shown lock for `session`. */
export async function isShownElsewhere(session) {
  if (!session) return false;
  try {
    return (await navigator.locks.query()).held.some((lock) => lock.name === lockNameFor(session));
  } catch {
    return false;
  }
}

/** Ends one named sign-in on the server without disturbing a newer sign-in. */
export function endClearedSession(roleParam, session, requestFn = req) {
  return requestFn('POST', '/api/logout', roleParam === 'operator' ? { session, operator: true } : { session });
}

/** Enforces the shared cleared-session lock before admitting a session to preview or re-check. */
export async function admitSession(roleParam, session, {
  checkCleared = wasCleared,
  shownElsewhere = isShownElsewhere,
  endSession = endClearedSession,
} = {}) {
  if (!session || !checkCleared(roleParam, session)) return 'open';
  const shown = await shownElsewhere(session);
  if (!checkCleared(roleParam, session)) return 'again';
  if (shown) return 'passkey';
  try {
    await endSession(roleParam, session);
    return 'again';
  } catch {
    return 'blocked';
  }
}

function readStoredUntil(roleParam) {
  try {
    const raw = localStorage.getItem(UNTIL_KEY[roleParam]);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredUntil(roleParam, session, until) {
  if (!session || !Number.isFinite(until)) return;
  try {
    const prev = readStoredUntil(roleParam);
    if (prev?.session === session && prev.until >= until) return;
    localStorage.setItem(UNTIL_KEY[roleParam], JSON.stringify({ session, until }));
  } catch {
    /* storage refused: this tab counts alone */
  }
}

/** Manages strict local idle/draft cutoffs counted from request send time without offline grace extensions. */
export function createDeadlineWatchers({
  roleParam,
  apiPrefix,
  activePath,
  signInChangedElsewhere,
  onSignOut,
  onDraftExpired,
  onLostConnection,
  nowFn = monoNow,
  readActor = (r) => readSessionActor(r, nowFn),
  requestFn = req,
  readStorage = readStoredUntil,
  writeStorage = writeStoredUntil,
  markClearedFn = markCleared,
  reopenClearedFn = reopenCleared,
}) {
  function syncFromTabs(m) {
    if (!m || m.closed || m.idleUntil === null) return false;
    const other = readStorage(roleParam);
    if (other?.session !== m.actorSessionId || !Number.isFinite(other.until)) return false;
    const limit = Number.isFinite(m.idleLimitMs) ? nowFn() + m.idleLimitMs : Infinity;
    const cap = Math.min(limit, m.idleEndsAt ?? Infinity);
    if (other.until <= m.idleUntil || other.until > cap) return false;
    m.idleUntil = other.until;
    return true;
  }

  function enforceDeadlines(m) {
    if (!m || m.closed) return false;
    syncFromTabs(m);
    const now = nowFn();
    if (m.idleUntil !== null && now >= m.idleUntil) {
      markClearedFn(roleParam, m.actorSessionId);
      onSignOut(m, 'This page was closed. Sign in again to continue.');
      return false;
    }
    if (roleParam === 'operator' && m.draftUntil !== null && now >= m.draftUntil) {
      onDraftExpired(m);
      return false;
    }
    return true;
  }

  function armIdleTimers(m) {
    clearTimeout(m.idleTimer);
    clearTimeout(m.idlePreTimer);
    if (!enforceDeadlines(m) || m.idleUntil === null) return;
    const left = m.idleUntil - nowFn();
    const delay = Math.min(Math.max(1, left), MAX_TIMER_MS);
    m.idleTimer = setTimeout(() => {
      if (!m.closed && enforceDeadlines(m)) armIdleTimers(m);
    }, delay);
    const margin = Math.min(1500, Math.floor((m.idleLimitMs ?? left) * 0.2));
    if (left > margin + 250) {
      m.idlePreTimer = setTimeout(() => {
        if (!m.closed) checkActorNow(m);
      }, Math.min(Math.max(250, left - margin), MAX_TIMER_MS));
    }
  }

  function armDraftTimer(m) {
    clearTimeout(m.passTimer);
    if (roleParam !== 'operator' || !enforceDeadlines(m) || m.draftUntil === null) return;
    const left = m.draftUntil - nowFn();
    m.passTimer = setTimeout(() => {
      if (!m.closed && enforceDeadlines(m)) armDraftTimer(m);
    }, Math.min(Math.max(1, left), MAX_TIMER_MS));
  }

  function scheduleIdleTimer(m, idle, sentAt) {
    if (!m || m.closed || !idle || !Number.isFinite(idle.leftMs)) return;
    const at = Number.isFinite(sentAt) ? sentAt : nowFn();
    if (at < m.lastIdleSentAt) return;
    m.lastIdleSentAt = at;
    m.idleEndsAt = Number.isFinite(idle.endsInMs) ? at + idle.endsInMs : Infinity;
    m.idleUntil = Math.min(at + idle.leftMs, m.idleEndsAt);
    if (Number.isFinite(idle.limitMs)) m.idleLimitMs = idle.limitMs;
    if (m.actorSessionId) writeStorage(roleParam, m.actorSessionId, m.idleUntil);
    armIdleTimers(m);
  }

  function scheduleDraftTimer(m, leftMs, sentAt) {
    if (!m || m.closed || roleParam !== 'operator' || !Number.isFinite(leftMs)) return;
    const at = Number.isFinite(sentAt) ? sentAt : nowFn();
    if (at < m.lastDraftSentAt) return;
    m.lastDraftSentAt = at;
    m.draftUntil = at + leftMs;
    armDraftTimer(m);
  }

  async function checkDraftDeadline(m) {
    if (!m || roleParam !== 'operator' || !enforceDeadlines(m)) return;
    const sentAt = nowFn();
    try {
      const data = await requestFn('GET', `${apiPrefix}/${m.sitting.id}`);
      if (!enforceDeadlines(m)) return;
      if (Number.isFinite(data?.sitting?.draftPassLeftMs)) {
        scheduleDraftTimer(m, data.sitting.draftPassLeftMs, sentAt);
      }
    } catch (err) {
      if (m.closed) return;
      if (err.status === 409) onDraftExpired(m);
      else if (err.status === 401) onSignOut(m);
      else enforceDeadlines(m);
    }
  }

  function heartbeat(m) {
    if (!enforceDeadlines(m) || !m.actorSessionId) return;
    const sentAt = nowFn();
    requestFn('POST', activePath, { session: m.actorSessionId })
      .then((data) => {
        if (!enforceDeadlines(m)) return;
        reopenClearedFn(roleParam, m.actorSessionId);
        if (data?.idle) scheduleIdleTimer(m, data.idle, sentAt);
        if (!m.closed && roleParam === 'operator') checkDraftDeadline(m);
      })
      .catch((err) => {
        if (m.closed) return;
        if (err.status === 401 || err.status === 409) onSignOut(m);
        else enforceDeadlines(m);
      });
  }

  async function checkActorNow(m) {
    if (!enforceDeadlines(m)) return;
    if (signInChangedElsewhere()) { onSignOut(m); return; }
    const now = await readActor(roleParam);
    if (!enforceDeadlines(m) || now === undefined) return;
    if (!now || now.key !== m.actorKey) { onSignOut(m); return; }
    scheduleIdleTimer(m, now.idle, now.sentAt);
    if (!m.closed && roleParam === 'operator') await checkDraftDeadline(m);
  }

  async function sameActor(m) {
    if (!enforceDeadlines(m)) return false;
    if (signInChangedElsewhere()) { onSignOut(m); return false; }
    const now = await readActor(roleParam);
    if (!enforceDeadlines(m)) return false;
    if (now && now.key === m.actorKey) {
      scheduleIdleTimer(m, now.idle, now.sentAt);
      return !m.closed;
    }
    if (now === undefined) onLostConnection(m);
    else onSignOut(m);
    return false;
  }

  function learnFromTabs(m) {
    if (syncFromTabs(m)) armIdleTimers(m);
  }

  return { scheduleDraftTimer, scheduleIdleTimer, heartbeat, checkActorNow, sameActor, enforceDeadlines, learnFromTabs };
}
