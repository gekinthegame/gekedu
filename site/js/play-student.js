// Student mode for /play.html (AG-12 L5c).
// Identity comes strictly from /api/session + /api/student/me, never from URL query params.
// Never calls parent/operator preview or /api/parent/active endpoints.
import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { api, ApiError, isSuperseded, onForeignReply } from './api.js';
import {
  setIdentity, identity, forgetPageIdentity, forgetRemembered,
  noteSignOut, settleSignOut, askBeforeOpening, supersede, onIdentityChange, onSignInChange, onSignInEnded, acceptSignIn,
} from './identity.js';
import { flush, flushFor, keepGameAttempt, queueState, waitingForSitting, StorageError } from './outbox.js';
import {
  $, consumeResumeMeta, readRef, patchRef, hideWorkedPanel, showWorkedPanel, setControlsDisabled,
  setPauseUi, pauseMountUi, resumeMountUi, wireMountFrame, resetMountUi,
  buildPreviewFrame, makeMountState, themeInfoFor, press, reclaimWorkedFocus,
} from './play-ui.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clearStudentScreen(message, { showBack = true } = {}) {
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

  const isCurrent = (seq, m = null) => seq === startSeq && !leaving && (!m || (!m.closed && identity()?.session === m.actorSessionId && activeActor?.owner === m.actorKey));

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
    if (m) endMount(m, notice, { signedOut: true, allowBack: true });
    else clearStudentScreen(notice, { showBack: true });
  }

  function send(m, type, fields = {}) {
    if (m.closed || !m.port) return;
    const message = { gek: 1, type, ...fields };
    const checked = checkMessage(FROM_HOST, message);
    if (!checked.ok || !HOST_LEGAL[type].includes(m.state)) {
      endMount(m, 'The game stopped because of a host error.');
      return;
    }
    m.port.postMessage(message);
  }

  function drop(m) {
    m.drops += 1;
    if (m.drops >= LIMITS.dropsBeforeEnd) endMount(m, 'The game stopped because of unexpected messages.');
  }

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

  function showStudentFinished(m) {
    $('notice').textContent = 'Great work! You finished this game stage.';
    $('again').hidden = true;
    setPauseUi(false);
    setControlsDisabled(true);
    $('leave').disabled = false;
    $('leave').textContent = 'Back to lessons';
    const logout = $('student-logout');
    if (logout) { logout.hidden = false; logout.disabled = false; }
    m.state = 'finished';
    m.current = null;
  }

  function deliverStateOrItem(m, stateData) {
    if (m.closed) return;
    if (stateData.finished) {
      m.noClock = false;
      patchRef(m.refKey, { pendingSkip: null });
      send(m, 'finished', { summary: { done: stateData.done } });
      if (!m.closed) showStudentFinished(m);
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
    send(m, 'item', stateData.item);
    if (m.closed) return;
    m.current = stateData.item;
    m.state = 'showing';
  }

  async function queueReadyForSitting(seq, id) {
    const sent = await flush();
    if (!isCurrent(seq)) return { ok: false, stale: true };
    if (sent.reason === 'signed-out') return { ok: false, signedOut: true };
    const qs = await queueState();
    if (!isCurrent(seq)) return { ok: false, stale: true };
    const waitCount = await waitingForSitting(id).catch(() => -1);
    if (!isCurrent(seq)) return { ok: false, stale: true };
    if (sent.reason === 'storage' || qs.unreadable || waitCount !== 0) return { ok: false, waiting: true };
    return { ok: true };
  }

  async function fetchFreshSitting(seq, m) {
    const gate = await queueReadyForSitting(seq, m.sitting.id);
    if (!isCurrent(seq, m)) return null;
    if (gate.signedOut) { clearForSignOut(m); return null; }
    if (!gate.ok) {
      pauseMountUi(m, send);
      $('notice').textContent = 'Your saved game answer is still waiting to be sent. Go back to lessons and try again when connected.';
      return null;
    }
    try {
      const fresh = await api('GET', `/api/student/game-sittings/${encodeURIComponent(m.sitting.id)}`, undefined, { as: m.actorKey });
      if (!isCurrent(seq, m)) return null;
      if (fresh.owner !== m.actorKey) { clearForSignOut(m); return null; }
      return fresh.sitting;
    } catch (err) {
      if (isSuperseded(err) || !isCurrent(seq, m)) return null;
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.code === 'wrong_child')) {
        clearForSignOut(m);
      } else {
        endMount(m, 'Could not load the game right now. Go back to lessons and try again.');
      }
      return null;
    }
  }

  function applyAttemptReply(m, itemId, reply) {
    const blocked = Boolean(reply.pendingContinue && reply.worked);
    if (blocked) {
      m.pendingContinue = true;
      m.pendingContinueItemId = itemId;
      blockFrameForWorked(m);
    }
    send(m, 'result', {
      itemId,
      correct: reply.correct,
      done: reply.done,
      ...(reply.reveal ? { reveal: reply.reveal } : {}),
    });
    if (m.closed) return;
    if (blocked) showWorkedPanel(reply.worked, true, m);
    else if (reply.worked) showWorkedPanel(reply.worked, false, m);
    if (reply.done) { m.state = 'idle'; m.current = null; }
    else { m.state = 'showing'; m.current = { ...m.current, tryNumber: reply.tryNumber + 1 }; }
  }

  const handlers = {
    async ready(m, msg) {
      const seq = startSeq;
      clearTimeout(m.readyTimer);
      if (msg.id !== m.sitting.gameId || msg.version !== m.sitting.gameVersion) {
        return endMount(m, 'The loaded game did not match what was requested.');
      }
      m.state = 'starting';
      const s = await fetchFreshSitting(seq, m);
      if (!s || !isCurrent(seq, m)) return undefined;
      m.sitting = s;
      m.noClock = Boolean(s.noClock);
      m.pendingContinue = Boolean(s.pendingContinue && s.worked);
      m.pendingContinueItemId = s.pendingContinueItemId ?? null;
      if (m.pendingContinue) { m.frame.inert = true; m.frame.tabIndex = -1; }
      send(m, 'init', {
        ...effectiveSettings(m),
        preview: false,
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
      const seq = startSeq;
      m.state = 'requested';
      if (m.pendingContinue) { m.deferredNeedItem = true; return undefined; }
      if (m.skipInFlight) { await m.skipInFlight; if (!isCurrent(seq, m)) return undefined; }
      const s = await fetchFreshSitting(seq, m);
      if (!s || !isCurrent(seq, m)) return undefined;
      deliverStateOrItem(m, s);
      return undefined;
    },

    async answer(m, msg) {
      const seq = startSeq;
      if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
      if (!answerShape({ ...m.current, type: m.current.itemType }, msg.value).ok) {
        return send(m, 'rejected', { itemId: m.current.itemId, reason: 'not-valid' });
      }
      const itemId = m.current.itemId;
      const attemptId = crypto.randomUUID();
      m.state = 'pending';
      m.pendingId = attemptId;
      const label = { title: m.sitting.stageName, step: 'Game practice', question: m.current.prompt, answer: JSON.stringify(msg.value) };

      let kept;
      try {
        kept = await keepGameAttempt({ sittingId: m.sitting.id, attemptId, itemId, value: msg.value, label });
      } catch (err) {
        if (!isCurrent(seq, m) || m.pendingId !== attemptId) return undefined;
        m.pendingId = null;
        m.state = 'showing';
        send(m, 'rejected', { itemId, reason: 'not-kept' });
        if (err instanceof StorageError) {
          pauseMountUi(m, send);
          $('notice').textContent = 'This computer could not keep your answer safe, so the game paused.';
        }
        return undefined;
      }
      if (!isCurrent(seq, m) || m.pendingId !== attemptId) return undefined;
      if (!kept?.admitted) {
        m.pendingId = null;
        m.state = 'showing';
        send(m, 'rejected', { itemId, reason: 'not-kept' });
        pauseMountUi(m, send);
        $('notice').textContent = 'Could not keep your answer on this computer, so the game paused.';
        return undefined;
      }

      // Waiting timer starts only AFTER durable IndexedDB admission succeeds (L5C-D3).
      m.waitingTimer = setTimeout(() => {
        if (!m.closed && m.pendingId === attemptId) send(m, 'waiting', { itemId });
      }, LIMITS.waitingMs);

      let result;
      try {
        result = await flushFor(attemptId);
      } catch (err) {
        clearTimeout(m.waitingTimer);
        if (isSuperseded(err) || !isCurrent(seq, m) || m.pendingId !== attemptId) return undefined;
        m.pendingId = null;
        endMount(m, 'Your answer is saved on this computer and waiting to be sent.');
        return undefined;
      }
      clearTimeout(m.waitingTimer);
      if (!isCurrent(seq, m) || m.pendingId !== attemptId) return undefined;
      m.pendingId = null;

      if (result.reason === 'signed-out') { clearForSignOut(m); return undefined; }
      if (result.reply?.refused) {
        if (result.reply.refused === 'invalid_answer') {
          m.state = 'showing';
          send(m, 'rejected', { itemId, reason: 'not-valid' });
          return undefined;
        }
        endMount(m, `This answer could not be counted (${result.reply.refused}). Go back to lessons to continue.`);
        return undefined;
      }
      if (!result.reply) {
        endMount(m, 'Your answer is saved on this computer and waiting to be sent. You can go back to lessons and finish later.');
        return undefined;
      }
      applyAttemptReply(m, itemId, result.reply);
      return undefined;
    },

    skipped(m, msg) {
      const seq = startSeq;
      if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
      m.state = 'idle';
      m.current = null;
      m.noClock = true;
      patchRef(m.refKey, { pendingSkip: { sittingId: m.sitting.id, itemId: msg.itemId } });
      pushSettings(m);
      m.skipInFlight = api('POST', `/api/student/game-sittings/${encodeURIComponent(m.sitting.id)}/skip`, { itemId: msg.itemId }, { as: m.actorKey })
        .then(() => { if (isCurrent(seq, m)) patchRef(m.refKey, { pendingSkip: null }); })
        .catch((err) => {
          if (isSuperseded(err) || !isCurrent(seq, m)) return;
          if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.code === 'wrong_child')) clearForSignOut(m);
          else endMount(m, 'Could not save calm mode right now. Go back to lessons and try again.');
        })
        .finally(() => { m.skipInFlight = null; });
      return undefined;
    },

    async 'hint-request'(m, msg) {
      const seq = startSeq;
      if (!m.current || msg.itemId !== m.current.itemId) return drop(m);
      const { itemId } = m.current;
      let reply;
      try {
        reply = await api('POST', `/api/student/game-sittings/${encodeURIComponent(m.sitting.id)}/hint`, { itemId }, { as: m.actorKey });
      } catch {
        return undefined;
      }
      if (!isCurrent(seq, m)) return undefined;
      if (m.current && m.current.itemId === itemId && (m.state === 'showing' || m.state === 'pending') && reply.text) {
        send(m, 'hint', { itemId, text: reply.text });
      }
      return undefined;
    },

    'pause-request'(m) { pauseMountUi(m, send); },

    'save-state'(m, msg) {
      if (!stateOk(msg.state)) return drop(m);
      api('POST', `/api/student/game-sittings/${encodeURIComponent(m.sitting.id)}/state`, { state: msg.state }, { as: m.actorKey }).catch(() => {});
      return undefined;
    },

    announce(m, msg) {
      const now = performance.now();
      if (now - m.lastAnnounce < 1000 / LIMITS.announcePerSecond) return;
      m.lastAnnounce = now;
      $('live').textContent = msg.text;
    },

    error(m) { endMount(m, 'The game reported an error. Go back to lessons to try again.'); },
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

  async function continueWorked(m) {
    const seq = startSeq;
    if (!m || m.closed || !m.pendingContinue || !m.pendingContinueItemId || m.continueInFlight) return;
    m.continueInFlight = true;
    let fresh;
    try {
      fresh = await api('POST', `/api/student/game-sittings/${encodeURIComponent(m.sitting.id)}/continue`, { itemId: m.pendingContinueItemId }, { as: m.actorKey });
    } catch (err) {
      if (!isSuperseded(err) && isCurrent(seq, m)) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.code === 'wrong_child')) clearForSignOut(m);
        else endMount(m, 'Could not continue right now. Go back to lessons and try again.');
      }
      return;
    } finally {
      m.continueInFlight = false;
    }
    if (!isCurrent(seq, m)) return;
    m.pendingContinue = false;
    m.pendingContinueItemId = null;
    m.frame.inert = false;
    m.frame.removeAttribute('tabindex');
    hideWorkedPanel();
    if (m.workedPaused && !m.paused) { m.workedPaused = false; send(m, 'resume'); }
    m.frame.focus();
    if (m.deferredNeedItem) { m.deferredNeedItem = false; deliverStateOrItem(m, fresh.sitting); }
  }

  function leaveStudent() {
    if (mount && !mount.closed) {
      send(mount, 'stop');
      endMount(mount, 'Game paused.', { allowBack: true });
    }
    location.href = '/';
  }

  async function studentSignOut() {
    if (leaving) return;
    leaving = true;
    const session = activeActor?.sessionId ?? identity()?.session ?? null;
    startSeq += 1;
    supersede();
    const isNoted = noteSignOut(session);
    askBeforeOpening(true);
    if (mount) {
      send(mount, 'stop');
      resetMountUi(mount, 'Signing out…', false, true);
      mount = null;
    } else {
      clearStudentScreen('Signing out…', { showBack: false });
    }
    try { await flush(); } catch { /* waiting entries remain under owner for next sign-in */ }
    try {
      if (session !== null) await api('POST', '/api/logout', { session }, { anyScreen: true, onlyThat: true });
      settleSignOut(session);
      forgetPageIdentity();
    } catch {
      if (!isNoted) {
        leaving = false;
        askBeforeOpening(false);
        clearStudentScreen('Signing out did not work. Close this window and tell your grown-up.', { showBack: true });
        return;
      }
      forgetRemembered(session);
      forgetPageIdentity();
    }
    location.href = '/';
  }

  async function checkSessionOnFocus() {
    const actor = activeActor;
    if (!actor || leaving) return;
    const seq = startSeq;
    try {
      const s = await api('GET', '/api/session', undefined, { anyScreen: true });
      if (seq !== startSeq || leaving) return;
      if (s.role !== 'student' || s.sessionId !== actor.sessionId || `${s.family}.${s.child}` !== actor.owner) {
        clearForSignOut(mount);
      }
    } catch { /* offline keeps waiting answers safe under owner */ }
  }

  onSignInChange(() => clearForSignOut(mount));
  onIdentityChange(() => { if (activeActor && identity()?.session !== activeActor.sessionId) clearForSignOut(mount); });
  onSignInEnded((sid) => { if (mount && mount.actorSessionId === sid) clearForSignOut(mount); });
  onForeignReply(() => clearForSignOut(mount));
  window.addEventListener('focus', () => { checkSessionOnFocus(); });
  window.addEventListener('pageshow', () => { checkSessionOnFocus(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkSessionOnFocus(); });
  window.addEventListener('blur', () => {
    if (mount?.pendingContinue && !mount.closed && document.activeElement === mount.frame) {
      setTimeout(() => reclaimWorkedFocus(mount), 0);
    }
  });
  $('pause').addEventListener('click', () => pauseMountUi(mount, send));
  $('resume').addEventListener('click', () => resumeMountUi(mount, send));
  $('leave').addEventListener('click', leaveStudent);
  $('student-logout').addEventListener('click', () => { studentSignOut(); });
  $('worked-continue').addEventListener('click', () => continueWorked(mount));
  $('sound').addEventListener('click', () => { settings.sound = !settings.sound; press('sound', settings.sound); pushSettings(mount); });
  $('calm').addEventListener('click', () => { settings.mode = settings.mode === 'calm' ? 'fast' : 'calm'; press('calm', settings.mode === 'calm'); pushSettings(mount); });
  $('reduced').addEventListener('click', () => { settings.reducedMotion = !settings.reducedMotion; press('reduced', settings.reducedMotion); pushSettings(mount); });

  async function start() {
    startSeq += 1;
    const seq = startSeq;
    acceptSignIn();
    setControlsDisabled(true);
    $('leave').disabled = false;
    let session;
    try {
      session = await api('GET', '/api/session', undefined, { anyScreen: true });
    } catch {
      if (seq === startSeq) clearStudentScreen('Could not reach the server. Go back to lessons and try again.');
      return;
    }
    if (seq !== startSeq) return;
    if (session.role !== 'student' || !session.family || !session.child || !session.sessionId) {
      clearStudentScreen('Sign in as a student first.');
      return;
    }
    const idObj = { family: session.family, child: session.child, session: session.sessionId };
    setIdentity(idObj);
    const actor = {
      role: 'student',
      key: `${session.family}.${session.child}`,
      owner: `${session.family}.${session.child}`,
      sessionId: session.sessionId,
      family: session.family,
      child: session.child,
    };
    activeActor = actor;

    let me;
    try {
      me = await api('GET', '/api/student/me', undefined, { as: actor.owner });
    } catch {
      if (seq === startSeq) clearStudentScreen('Could not confirm who is signed in. Go back to lessons and try again.');
      return;
    }
    if (!isCurrent(seq)) return;

    const logout = $('student-logout');
    logout.hidden = false;
    logout.disabled = false;
    $('who').textContent = `Hello, ${me.displayName}!`;

    if (!UUID_RE.test(sittingId)) {
      $('notice').textContent = 'Could not open this game. Go back to lessons.';
      return;
    }

    const gate = await queueReadyForSitting(seq, sittingId);
    if (!isCurrent(seq)) return;
    if (gate.signedOut) { clearForSignOut(null); return; }
    if (!gate.ok) {
      $('notice').textContent = 'Your saved game answer is still waiting to be sent. Go back to lessons and try again when connected.';
      return;
    }

    let initial;
    try {
      initial = await api('GET', `/api/student/game-sittings/${encodeURIComponent(sittingId)}`, undefined, { as: actor.owner });
    } catch (err) {
      if (!isCurrent(seq)) return;
      if (err instanceof ApiError && (err.status === 401 || err.status === 403 || err.code === 'wrong_child')) clearForSignOut(null);
      else $('notice').textContent = 'Could not open this game. Go back to lessons.';
      return;
    }
    if (!isCurrent(seq)) return;
    if (initial.owner !== actor.owner) { clearForSignOut(null); return; }
    if (initial.sitting.finished) {
      $('notice').textContent = 'You already finished this game stage.';
      return;
    }
    if (initial.sitting.withdrawn && !resumePass) {
      $('notice').textContent = 'Reload this page to resume your game safely.';
      return;
    }

    const refKey = `gek_play_student_v1:${actor.owner}:${sittingId}`;
    const pendingSkip = readRef(refKey)?.pendingSkip;
    if (pendingSkip?.sittingId === sittingId) {
      if (initial.sitting.item?.itemId === pendingSkip.itemId && !initial.sitting.noClock) {
        try {
          await api('POST', `/api/student/game-sittings/${encodeURIComponent(sittingId)}/skip`, { itemId: pendingSkip.itemId }, { as: actor.owner });
          initial.sitting.noClock = true;
          patchRef(refKey, { pendingSkip: null });
        } catch (err) {
          if (!isCurrent(seq)) return;
          if (err instanceof ApiError && err.status === 409) patchRef(refKey, { pendingSkip: null });
        }
      } else {
        patchRef(refKey, { pendingSkip: null });
      }
    }
    if (!isCurrent(seq)) return;
    const frame = buildPreviewFrame(initial.sitting, null, resumePass, 'Game practice');
    const m = makeMountState(actor, refKey, initial.sitting, frame);
    mount = m;
    wireMountFrame(m, LIMITS.readyMs, (data) => receive(m, data), (_reason, msg) => endMount(m, msg));
    $('frame-holder').replaceChildren(frame);
    $('notice').textContent = '';
    $('again').hidden = true;
    hideWorkedPanel();
    setControlsDisabled(false);
    $('leave').disabled = false;
    $('leave').textContent = 'Back to lessons';
    logout.hidden = false;
    logout.disabled = false;
  }

  start();
}
