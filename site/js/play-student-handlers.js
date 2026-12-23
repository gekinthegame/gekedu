// Message protocol handlers and frame state transitions for student game play (AG-12 L5c).
import { LIMITS, FROM_HOST, FROM_BUNDLE, HOST_LEGAL, checkMessage, legalNow, answerShape, stateOk } from './game-protocol.js';
import { api, ApiError, isSuperseded } from './api.js';
import { keepGameAttempt, flushFor, StorageError } from './outbox.js';
import {
  $, patchRef, hideWorkedPanel, showWorkedPanel, setPauseUi, setControlsDisabled, pauseMountUi, themeInfoFor,
} from './play-ui.js';
import { queueReadyForSitting } from './play-student-session.js';

export function createStudentProtocol(ctx) {
  const { settings, getSeq, isCurrent, endMount, clearForSignOut } = ctx;
  const effectiveSettings = (m) => ({ ...settings, mode: m.noClock ? 'calm' : settings.mode });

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

  function pushSettings(m) {
    if (m && !m.closed && m.state !== 'connecting' && m.state !== 'starting') send(m, 'settings', effectiveSettings(m));
  }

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

  async function fetchFreshSitting(seq, m) {
    const gate = await queueReadyForSitting(() => isCurrent(seq, m), m.sitting.id);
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

  function rejectNotKept(m, itemId, notice) {
    m.pendingId = null;
    m.state = 'showing';
    send(m, 'rejected', { itemId, reason: 'not-kept' });
    if (notice) {
      pauseMountUi(m, send);
      $('notice').textContent = notice;
    }
  }

  async function submitAttempt(seq, m, itemId, attemptId) {
    // Waiting timer starts only AFTER durable IndexedDB admission succeeds (L5C-D3).
    m.waitingTimer = setTimeout(() => {
      if (!m.closed && m.pendingId === attemptId) send(m, 'waiting', { itemId });
    }, LIMITS.waitingMs);

    let result;
    try {
      result = await flushFor(attemptId);
    } catch (err) {
      clearTimeout(m.waitingTimer);
      if (isSuperseded(err) || !isCurrent(seq, m) || m.pendingId !== attemptId) return;
      m.pendingId = null;
      endMount(m, 'Your answer is saved on this computer and waiting to be sent.');
      return;
    }
    clearTimeout(m.waitingTimer);
    if (!isCurrent(seq, m) || m.pendingId !== attemptId) return;
    m.pendingId = null;
    if (result.reason === 'signed-out') { clearForSignOut(m); return; }
    if (result.reply?.refused) {
      if (result.reply.refused === 'invalid_answer') {
        m.state = 'showing';
        send(m, 'rejected', { itemId, reason: 'not-valid' });
      } else {
        endMount(m, `This answer could not be counted (${result.reply.refused}). Go back to lessons to continue.`);
      }
      return;
    }
    if (!result.reply) {
      endMount(m, 'Your answer is saved on this computer and waiting to be sent. You can go back to lessons and finish later.');
      return;
    }
    applyAttemptReply(m, itemId, result.reply);
  }

  const handlers = {
    async ready(m, msg) {
      const seq = getSeq();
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
      const seq = getSeq();
      m.state = 'requested';
      if (m.pendingContinue) { m.deferredNeedItem = true; return undefined; }
      if (m.skipInFlight) { await m.skipInFlight; if (!isCurrent(seq, m)) return undefined; }
      const s = await fetchFreshSitting(seq, m);
      if (!s || !isCurrent(seq, m)) return undefined;
      deliverStateOrItem(m, s);
      return undefined;
    },

    async answer(m, msg) {
      const seq = getSeq();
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
        rejectNotKept(m, itemId, err instanceof StorageError ? 'This computer could not keep your answer safe, so the game paused.' : '');
        return undefined;
      }
      if (!isCurrent(seq, m) || m.pendingId !== attemptId) return undefined;
      if (!kept?.admitted) {
        rejectNotKept(m, itemId, 'Could not keep your answer on this computer, so the game paused.');
        return undefined;
      }
      await submitAttempt(seq, m, itemId, attemptId);
      return undefined;
    },

    skipped(m, msg) {
      const seq = getSeq();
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
      const seq = getSeq();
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
    const seq = getSeq();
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

  return { send, pushSettings, receive, continueWorked };
}
