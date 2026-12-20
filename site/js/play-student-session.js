// Session reconciliation, sign-out, queue gating, and screen clearing for student game host (AG-12 L5c).
import { api } from './api.js';
import {
  forgetPageIdentity, forgetRemembered, rememberedIdentity, closeRemembered,
  signedOutSessions, mayBeUnnamed, noteFoundName, noteSignOut, settleSignOut,
  isOver, mustAsk, askBeforeOpening, supersede,
} from './identity.js';
import { flush, queueState, waitingForSitting } from './outbox.js';
import { $, hideWorkedPanel, setPauseUi, setControlsDisabled } from './play-ui.js';

export function clearStudentScreen(message, { showBack = true } = {}) {
  hideWorkedPanel();
  $('live').textContent = '';
  $('who').textContent = 'Not signed in';
  $('notice').textContent = message ?? '';
  $('again').hidden = true;
  setPauseUi(false);
  setControlsDisabled(true);
  $('leave').disabled = !showBack;
  $('leave').textContent = 'Back to lessons';
  const logout = $('student-logout');
  if (logout) { logout.hidden = true; logout.disabled = true; }
}

/** Tell the server this departure is over without affecting any newer sign-in. */
export async function endSignedOut(session) {
  let named = session;
  if (named === null) {
    const now = await api('GET', '/api/session', undefined, { anyScreen: true });
    named = now.role === 'student' && mayBeUnnamed(`${now.family}.${now.child}`) ? now.sessionId : null;
  }
  if (named !== session) noteFoundName(named);
  if (named !== null) await api('POST', '/api/logout', { session: named }, { anyScreen: true, onlyThat: true });
  new Set([named, session]).forEach((one) => settleSignOut(one));
}

/** Reconcile pending local sign-outs before calling setIdentity() or showing any child UI (L5C-I1). */
export async function reconcileStudentSession(isStillCurrent, depth = 0) {
  forgetPageIdentity();
  const left = signedOutSessions();
  left.forEach(forgetRemembered);
  const keptSignIn = () => rememberedIdentity()?.session ?? null;
  if (left.length > 0) askBeforeOpening(true);
  const atStart = mustAsk() ? null : keptSignIn();
  const someoneCame = () => keptSignIn() !== atStart;

  for (const oldSession of left) {
    try {
      await endSignedOut(oldSession);
    } catch {
      if (!isStillCurrent()) return { state: 'stale' };
      if (!someoneCame()) {
        return { state: 'signed-out', message: 'You are signed out. Try again when connected.' };
      }
      settleSignOut(oldSession);
    }
  }
  if (!isStillCurrent()) return { state: 'stale' };

  let session;
  try {
    session = await api('GET', '/api/session', undefined, { anyScreen: true });
  } catch {
    return { state: 'error', message: 'Could not reach the server. Go back to lessons and try again.' };
  }
  if (!isStillCurrent()) return { state: 'stale' };

  if (session.role === 'student' && isOver(session.sessionId)) {
    askBeforeOpening(true);
    try {
      await endSignedOut(session.sessionId);
    } catch {
      return { state: 'signed-out', message: 'You are signed out. Try again when connected.' };
    }
    if (!isStillCurrent()) return { state: 'stale' };
    if (depth < 2) return reconcileStudentSession(isStillCurrent, depth + 1);
    return { state: 'signed-out', message: 'You are signed out. Sign in again to continue.' };
  }
  if (someoneCame() || (mustAsk() && session.role === 'student')) {
    askBeforeOpening(true);
    return { state: 'someone-else', message: 'Someone else signed in on this computer. Go back to lessons to continue.' };
  }
  if (session.role !== 'student' || !session.family || !session.child || !session.sessionId) {
    closeRemembered();
    return { state: 'signed-out', message: 'Sign in as a student first.' };
  }
  return { state: 'ready', session };
}

/** Flush safely, note departure first, and end only this session without touching a newer sibling sign-in. */
export async function performStudentSignOut({ session, stopActiveMount, onFailure }) {
  const replaced = () => {
    const kept = rememberedIdentity();
    return kept !== null && (kept.session ?? null) !== session;
  };
  supersede();
  const isNoted = replaced() || noteSignOut(session);
  askBeforeOpening(true);
  stopActiveMount('Signing out…');
  try { await flush(); } catch { /* waiting entries remain under owner for next sign-in */ }
  try {
    if (session !== null) await api('POST', '/api/logout', { session }, { anyScreen: true, onlyThat: true });
    settleSignOut(session);
    forgetPageIdentity();
  } catch {
    if (!replaced()) {
      if (!isNoted) {
        askBeforeOpening(false);
        onFailure('Signing out did not work. Close this window and tell your grown-up.');
        return false;
      }
      forgetRemembered(session);
      forgetPageIdentity();
      clearStudentScreen('You are signed out. Try again when connected.', { showBack: true });
      return true;
    } else {
      forgetPageIdentity();
    }
  }
  if (replaced()) {
    clearStudentScreen('Someone else signed in on this computer. Go back to lessons to continue.', { showBack: true });
    return true;
  }
  location.href = '/';
  return true;
}

export async function queueReadyForSitting(isStillCurrent, id) {
  const sent = await flush();
  if (!isStillCurrent()) return { ok: false, stale: true };
  if (sent.reason === 'signed-out') return { ok: false, signedOut: true };
  const qs = await queueState();
  if (!isStillCurrent()) return { ok: false, stale: true };
  const waitCount = await waitingForSitting(id).catch(() => -1);
  if (!isStillCurrent()) return { ok: false, stale: true };
  if (sent.reason === 'storage' || qs.unreadable || waitCount !== 0) return { ok: false, waiting: true };
  return { ok: true };
}

export async function checkStudentSessionOnFocus({ actor, isStillCurrent, onMismatch }) {
  if (!actor) return;
  try {
    const s = await api('GET', '/api/session', undefined, { anyScreen: true });
    if (!isStillCurrent()) return;
    if (s.role !== 'student' || s.sessionId !== actor.sessionId || `${s.family}.${s.child}` !== actor.owner) {
      onMismatch();
    }
  } catch { /* offline keeps waiting answers safe under owner */ }
}
