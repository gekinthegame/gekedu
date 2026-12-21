// Student mode for /play.html (AG-12 L5c).
// Identity comes strictly from reconciled pending sign-outs + /api/session + /api/student/me.
import { LIMITS } from './game-protocol.js';
import { api, ApiError, onForeignReply } from './api.js';
import {
  setIdentity, identity, forgetPageIdentity, isOver,
  onIdentityChange, onSignInChange, onSignInEnded, acceptSignIn,
} from './identity.js';
import {
  $, consumeResumeMeta, readRef, patchRef, hideWorkedPanel, setControlsDisabled,
  pauseMountUi, resumeMountUi, wireMountFrame, resetMountUi,
  buildPreviewFrame, makeMountState, press, reclaimWorkedFocus,
} from './play-ui.js';
import {
  clearStudentScreen, reconcileStudentSession, performStudentSignOut,
  queueReadyForSitting, checkStudentSessionOnFocus,
} from './play-student-session.js';
import { createStudentProtocol } from './play-student-handlers.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function flushPendingSkip(sittingId, refKey, initialSitting, owner, isStillCurrent) {
  const pendingSkip = readRef(refKey)?.pendingSkip;
  if (pendingSkip?.sittingId !== sittingId) return;
  if (initialSitting.item?.itemId === pendingSkip.itemId && !initialSitting.noClock) {
    try {
      await api('POST', `/api/student/game-sittings/${encodeURIComponent(sittingId)}/skip`, { itemId: pendingSkip.itemId }, { as: owner });
      initialSitting.noClock = true;
      patchRef(refKey, { pendingSkip: null });
    } catch (err) {
      if (!isStillCurrent()) return;
      if (err instanceof ApiError && err.status === 409) patchRef(refKey, { pendingSkip: null });
    }
  } else {
    patchRef(refKey, { pendingSkip: null });
  }
}

export function startStudentHost(params) {
  const settings = { mode: params.get('mode') === 'calm' ? 'calm' : 'fast', reducedMotion: params.get('reduced') === '1', sound: true };
  const sittingId = params.get('sitting') || params.get('sittingId') || '';
  const resumePass = consumeResumeMeta();
  let mount = null;
  let startSeq = 0;
  let activeActor = null;
  let leaving = false;

  document.title = 'GEK Game Practice';
  $('role-tag').textContent = 'Game Practice';
  $('leave').textContent = 'Back to lessons';
  $('again').hidden = true;
  press('calm', settings.mode === 'calm');
  press('reduced', settings.reducedMotion);

  const isCurrent = (seq, m = null) => seq === startSeq && !leaving
    && (!m || (!m.closed && identity()?.session === m.actorSessionId && activeActor?.owner === m.actorKey));

  function endMount(m, message, { signedOut = false, allowBack = true } = {}) {
    if (!m || m.closed) return;
    m.closed = true;
    m.state = 'ended';
    resetMountUi(m, message, false, signedOut);
    if (mount === m) mount = null;
    $('leave').textContent = 'Back to lessons';
    $('leave').disabled = !allowBack;
    if (!signedOut) {
      const logout = $('student-logout');
      if (logout) { logout.hidden = false; logout.disabled = false; }
    }
  }

  function clearForSignOut(m, notice = 'Your sign-in changed or ended. Sign in again to continue.') {
    startSeq += 1;
    activeActor = null;
    forgetPageIdentity();
    if (m) endMount(m, notice, { signedOut: true, allowBack: true });
    else clearStudentScreen(notice, { showBack: true });
  }

  const proto = createStudentProtocol({ settings, getSeq: () => startSeq, isCurrent, endMount, clearForSignOut });

  function mountFrameFor(actor, refKey, initialSitting) {
    const frame = buildPreviewFrame(initialSitting, null, resumePass, 'Game practice');
    const m = makeMountState(actor, refKey, initialSitting, frame);
    mount = m;
    wireMountFrame(m, LIMITS.readyMs, (data) => proto.receive(m, data), (_reason, msg) => endMount(m, msg));
    $('frame-holder').replaceChildren(frame);
    $('notice').textContent = '';
    $('again').hidden = true;
    hideWorkedPanel();
    setControlsDisabled(false);
    $('leave').disabled = false;
    $('leave').textContent = 'Back to lessons';
    const logout = $('student-logout');
    logout.hidden = false;
    logout.disabled = false;
  }

  async function studentSignOut() {
    if (leaving) return;
    leaving = true;
    const session = activeActor?.sessionId ?? identity()?.session ?? null;
    startSeq += 1;
    activeActor = null;
    await performStudentSignOut({
      session,
      stopActiveMount: (msg) => {
        if (mount) { proto.send(mount, 'stop'); resetMountUi(mount, msg, false, true); mount = null; }
        else clearStudentScreen(msg, { showBack: false });
      },
      onFailure: (msg) => { leaving = false; clearStudentScreen(msg, { showBack: true }); },
    });
  }

  function bindEvents() {
    const onFocus = () => {
      const seq = startSeq;
      checkStudentSessionOnFocus({
        actor: activeActor,
        isStillCurrent: () => seq === startSeq && !leaving,
        onMismatch: () => clearForSignOut(mount),
      });
    };
    onSignInChange(() => clearForSignOut(mount));
    onIdentityChange(() => { if (activeActor || mount) clearForSignOut(mount); });
    onSignInEnded((sid) => { if ((mount && mount.actorSessionId === sid) || (activeActor && activeActor.sessionId === sid)) clearForSignOut(mount); });
    onForeignReply(() => clearForSignOut(mount));
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onFocus);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) onFocus(); });
    window.addEventListener('blur', () => {
      if (mount?.pendingContinue && !mount.closed && document.activeElement === mount.frame) {
        setTimeout(() => reclaimWorkedFocus(mount), 0);
      }
    });
    $('pause').addEventListener('click', () => pauseMountUi(mount, proto.send));
    $('resume').addEventListener('click', () => resumeMountUi(mount, proto.send));
    $('leave').addEventListener('click', () => {
      if (mount && !mount.closed) { proto.send(mount, 'stop'); endMount(mount, 'Game paused.', { allowBack: true }); }
      location.href = '/';
    });
    $('student-logout').addEventListener('click', () => { studentSignOut(); });
    $('worked-continue').addEventListener('click', () => proto.continueWorked(mount));
    $('sound').addEventListener('click', () => { settings.sound = !settings.sound; press('sound', settings.sound); proto.pushSettings(mount); });
    $('calm').addEventListener('click', () => { settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); proto.pushSettings(mount); });
    $('reduced').addEventListener('click', () => { settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); proto.pushSettings(mount); });
  }

  async function loadInitialSitting(seq, actor) {
    if (!UUID_RE.test(sittingId)) { $('notice').textContent = 'Could not open this game. Go back to lessons.'; return null; }
    const gate = await queueReadyForSitting(() => isCurrent(seq), sittingId);
    if (!isCurrent(seq)) return null;
    if (gate.signedOut) { clearForSignOut(null); return null; }
    if (!gate.ok) {
      $('notice').textContent = 'Your saved game answer is still waiting to be sent. Go back to lessons and try again when connected.';
      return null;
    }
    try {
      const initial = await api('GET', `/api/student/game-sittings/${encodeURIComponent(sittingId)}`, undefined, { as: actor.owner });
      if (!isCurrent(seq)) return null;
      if (initial.owner !== actor.owner) { clearForSignOut(null); return null; }
      if (initial.sitting.finished) { $('notice').textContent = 'You already finished this game stage.'; return null; }
      if (initial.sitting.withdrawn && !resumePass) { $('notice').textContent = 'Reload this page to resume your game safely.'; return null; }
      return initial.sitting;
    } catch (err) {
      if (!isCurrent(seq)) return null;
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.code === 'wrong_child')) clearForSignOut(null);
      else $('notice').textContent = 'Could not open this game. Go back to lessons.';
      return null;
    }
  }

  async function start() {
    startSeq += 1;
    const seq = startSeq;
    acceptSignIn();
    clearStudentScreen('Checking sign-in…', { showBack: true });
    const entry = await reconcileStudentSession(() => seq === startSeq && !leaving);
    if (seq !== startSeq || leaving || entry.state === 'stale') return;
    if (entry.state !== 'ready') { clearStudentScreen(entry.message, { showBack: true }); return; }

    const { session } = entry;
    setIdentity({ family: session.family, child: session.child, session: session.sessionId });
    const owner = `${session.family}.${session.child}`;
    const actor = { role: 'student', key: owner, owner, sessionId: session.sessionId, family: session.family, child: session.child };
    activeActor = actor;

    let me;
    try { me = await api('GET', '/api/student/me', undefined, { as: owner }); } catch {
      if (seq === startSeq) clearStudentScreen('Could not confirm who is signed in. Go back to lessons and try again.');
      return;
    }
    if (!isCurrent(seq) || isOver(session.sessionId)) { if (seq === startSeq) clearForSignOut(null); return; }

    const initialSitting = await loadInitialSitting(seq, actor);
    if (!initialSitting || !isCurrent(seq)) return;
    const refKey = `gek_play_student_v1:${owner}:${sittingId}`;
    await flushPendingSkip(sittingId, refKey, initialSitting, owner, () => isCurrent(seq));
    if (!isCurrent(seq)) return;
    const logout = $('student-logout');
    logout.hidden = false;
    logout.disabled = false;
    $('who').textContent = `Hello, ${me.displayName}!`;
    mountFrameFor(actor, refKey, initialSitting);
  }

  bindEvents();
  start();
}
