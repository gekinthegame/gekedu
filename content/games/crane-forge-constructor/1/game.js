(() => {
  'use strict';

  const BUNDLE = { id: 'crane-forge-constructor', version: 1 };
  const TICK_MS = 100;
  const FAST_TICKS = 450;
  const BONUS_TICKS = 250;
  const ADVANCE_TICKS = 8;
  const ANNOUNCE_MIN_GAP_MS = 1050;
  const ROLE_LABELS = {
    tutorial: 'Briefing',
    main: 'Bridge Wave',
    bonus: 'Timed Bonus',
    boss: 'Storm Boss',
  };

  const $ = (id) => document.getElementById(id);
  const audio = () => window.ForgeAudio;
  const renderer = () => window.ForgeRenderer;
  const controls = () => window.ForgeControls;

  let port = null;
  let initialized = false;
  let mode = 'fast';
  let reducedMotion = false;
  let sound = false;
  let paused = false;
  let stopped = false;
  let finishedState = false;
  let item = null;
  let pending = false;
  let progress = { done: 0, total: null };
  let streak = 0;
  let sparks = 0;
  let countdown = null;
  let advance = null;
  let between = false;
  let moverAt = 0;
  let lastAnnounceAt = -ANNOUNCE_MIN_GAP_MS;
  let pendingAnnouncement = null;
  let counts = { hundreds: 0, tens: 0, ones: 0 };
  let typedValue = '';
  let sceneRole = 'main';
  let bossPhase = 'none';
  let novaX = 180;
  let jumpTicks = 0;
  let aimedUnit = null;
  let outcomeKind = null;
  let reactionTicks = 0;
  let beamUnit = null;
  let beamTicks = 0;

  function send(type, fields = {}) {
    if (port && !stopped) {
      port.postMessage({ gek: 1, type, ...fields });
    }
  }

  function flushAnnounce() {
    if (!pendingAnnouncement || stopped || !initialized) return;
    const now = Date.now();
    if (now - lastAnnounceAt < ANNOUNCE_MIN_GAP_MS) return;
    lastAnnounceAt = now;
    const text = pendingAnnouncement;
    pendingAnnouncement = null;
    send('announce', { text });
  }

  function queueAnnounce(rawText) {
    if (!rawText || stopped || !initialized) return;
    pendingAnnouncement = String(rawText).slice(0, 200);
    flushAnnounce();
  }

  window.addEventListener('message', (event) => {
    if (port || event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.gek !== 1 || data.type !== 'connect' || !event.ports || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = (msgEvent) => handleMessage(msgEvent.data);
    send('ready', { contract: 1, id: BUNDLE.id, version: BUNDLE.version });
  });

  function handleMessage(msg) {
    if (!msg || msg.gek !== 1 || stopped) return;
    switch (msg.type) {
      case 'init': return onInit(msg);
      case 'pause': return onPause();
      case 'resume': return onResume();
      case 'settings': return applySettings(msg);
      case 'stop': return onStop();
      case 'item': return showItem(msg);
      case 'waiting':
        if (pending) $('feedback').textContent = 'Saving…';
        draw();
        return undefined;
      case 'rejected': return onRejected(msg);
      case 'result': return onResult(msg);
      case 'hint':
        $('hint').textContent = `Help: ${msg.text}`;
        queueAnnounce(`Help: ${msg.text}`);
        return undefined;
      case 'finished': return onFinished(msg);
      default: return undefined;
    }
  }

  function applySettings(msg) {
    reducedMotion = Boolean(msg.reducedMotion);
    sound = Boolean(msg.sound);
    mode = msg.mode === 'calm' ? 'calm' : 'fast';
    audio()?.setEnabled(sound);
    if (mode === 'calm') {
      countdown = null;
      if (reactionTicks > 0) reactionTicks = Infinity;
    } else if (reactionTicks === Infinity) {
      reactionTicks = reducedMotion ? 6 : 14;
    }
    offerNext();
    draw();
  }

  function offerNext() {
    if (!between) return;
    if (mode === 'fast') {
      $('next').hidden = true;
      if (advance === null) advance = ADVANCE_TICKS;
    } else {
      advance = null;
      $('next').hidden = false;
    }
  }

  function askForNext() {
    if (!between || paused || stopped || finishedState) return;
    clearCalmOutcome();
    between = false;
    advance = null;
    $('next').hidden = true;
    send('need-item');
  }

  function focusFirstEnabled() {
    if (paused || stopped) return;
    const numberInput = $('number');
    if (numberInput && !numberInput.disabled) {
      numberInput.focus();
      return;
    }
    const work = $('work');
    if (!work) return;
    for (const btn of work.querySelectorAll('button')) {
      if (!btn.disabled) {
        btn.focus();
        return;
      }
    }
  }

  function clearCalmOutcome() {
    if (mode === 'calm' && reactionTicks > 0) {
      reactionTicks = 0;
      outcomeKind = null;
    }
  }

  function onInit(msg) {
    initialized = true;
    finishedState = false;
    renderer()?.attach($('stage-canvas'));
    applySettings(msg);
    $('label').hidden = !msg.preview;
    progress = { done: msg.done ?? 0, total: msg.total ?? null };
    if (msg.state && msg.state.v === 1) {
      if (Number.isInteger(msg.state.streak) && msg.state.streak >= 0) streak = msg.state.streak;
      if (Number.isInteger(msg.state.sparks) && msg.state.sparks >= 0) sparks = msg.state.sparks;
    }
    const badge = $('badge');
    if (msg.theme && Array.isArray(msg.theme.files) && msg.theme.files.length > 0 && msg.theme.base) {
      badge.addEventListener('error', () => { badge.hidden = true; }, { once: true });
      badge.src = msg.theme.base + msg.theme.files[0];
      badge.hidden = false;
    }
    draw();
    send('need-item');
  }

  function onPause() {
    paused = true;
    audio()?.setPaused(true);
    $('paused-banner').hidden = false;
    draw();
  }

  function onResume() {
    paused = false;
    audio()?.setPaused(false);
    $('paused-banner').hidden = true;
    draw();
    if (between && mode === 'calm') {
      $('next').focus();
    }
  }

  function onStop() {
    stopped = true;
    pendingAnnouncement = null;
    clearInterval(clock);
    audio()?.stop();
    $('work').replaceChildren();
    $('ask-hint').hidden = true;
    $('next').hidden = true;
    $('pause-btn').disabled = true;
    $('prompt').textContent = 'Stopped.';
    draw();
  }

  function itemTicks(target) {
    return target?.role === 'bonus' ? BONUS_TICKS : FAST_TICKS;
  }

  function showItem(msg) {
    item = msg;
    pending = false;
    advance = null;
    between = false;
    counts = { hundreds: 0, tens: 0, ones: 0 };
    typedValue = '';
    sceneRole = msg.role || 'main';
    bossPhase = sceneRole === 'boss' ? 'idle' : 'none';
    outcomeKind = null;
    reactionTicks = 0;
    beamUnit = null;
    beamTicks = 0;
    jumpTicks = 0;
    countdown = mode === 'fast' ? itemTicks(msg) : null;

    $('role-badge').textContent = ROLE_LABELS[sceneRole] || 'Wave';
    $('prompt').textContent = msg.prompt;
    const pic = $('picture-note');
    if (msg.itemType === 'number-entry' && msg.data?.picture) {
      pic.textContent = msg.data.picture;
      pic.hidden = false;
    } else {
      pic.textContent = '';
      pic.hidden = true;
    }
    $('feedback').textContent = msg.tryNumber > 1 ? `Try ${msg.tryNumber}.` : '';
    $('hint').textContent = '';
    $('next').hidden = true;
    $('ask-hint').hidden = false;
    buildWork(msg);
    draw();
    aimedUnit = renderer()?.nearestUnit(novaX) || null;
    draw();
    focusFirstEnabled();
    queueAnnounce(`Question ${progress.done + 1}${progress.total ? ` of ${progress.total}` : ''}`);
  }

  function changePiece(piece, delta) {
    if (!item || pending || paused || stopped || item.itemType !== 'build-number') return;
    const pieces = item.data.pieces || [];
    if (!pieces.includes(piece)) return;
    clearCalmOutcome();
    const next = Math.max(0, Math.min(item.data.caps[piece], counts[piece] + delta));
    if (next === counts[piece]) return;
    counts[piece] = next;
    const label = $(`count-${piece}`);
    if (label) label.textContent = String(next);
    if (delta > 0) {
      beamUnit = piece;
      beamTicks = 3;
      audio()?.playZap(piece);
    }
    draw();
  }

  function splitPiece(fromPiece, toPiece) {
    if (!item || pending || paused || stopped || item.itemType !== 'build-number') return;
    const pieces = item.data.pieces || [];
    if (!pieces.includes(fromPiece) || !pieces.includes(toPiece)) return;
    if (counts[fromPiece] < 1 || counts[toPiece] + 10 > item.data.caps[toPiece]) return;
    clearCalmOutcome();
    counts[fromPiece] -= 1;
    counts[toPiece] += 10;
    const fromEl = $(`count-${fromPiece}`);
    const toEl = $(`count-${toPiece}`);
    if (fromEl) fromEl.textContent = String(counts[fromPiece]);
    if (toEl) toEl.textContent = String(counts[toPiece]);
    beamUnit = toPiece;
    beamTicks = 4;
    audio()?.playSplit();
    draw();
  }

  function buildWork(msg) {
    const work = $('work');
    work.replaceChildren();
    if (msg.itemType === 'number-entry') {
      controls()?.buildNumberEntry({
        work,
        item: msg,
        isBlocked: () => pending || paused || stopped,
        feedbackEl: $('feedback'),
        onTyped: (value) => {
          audio()?.unlock();
          if (pending || paused || stopped || !initialized || finishedState) return;
          clearCalmOutcome();
          typedValue = value;
          draw();
        },
        onSubmit: submitAnswer,
      });
    } else if (msg.itemType === 'build-number') {
      const pieces = msg.data.pieces || [];
      controls()?.buildBuildNumber({
        work,
        item: msg,
        onChangePiece: changePiece,
        onSplitPiece: splitPiece,
        onClear: () => {
          if (pending || paused || stopped) return;
          clearCalmOutcome();
          counts = { hundreds: 0, tens: 0, ones: 0 };
          for (const piece of pieces) {
            const countEl = $(`count-${piece}`);
            if (countEl) countEl.textContent = '0';
          }
          draw();
        },
        onSubmit: () => submitAnswer({
          hundreds: pieces.includes('hundreds') ? counts.hundreds : 0,
          tens: pieces.includes('tens') ? counts.tens : 0,
          ones: pieces.includes('ones') ? counts.ones : 0,
        }),
      });
    }
  }

  function submitAnswer(value) {
    if (!item || pending || paused || stopped) return;
    pending = true;
    outcomeKind = null;
    reactionTicks = 0;
    $('feedback').textContent = 'Locked in…';
    audio()?.playLock();
    draw();
    send('answer', { itemId: item.itemId, value });
  }

  function onRejected(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    $('feedback').textContent =
      msg.reason === 'not-kept' ? 'That answer was not recorded.' : 'That is not a possible answer here.';
    draw();
    focusFirstEnabled();
  }

  function onResult(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    const prefix = msg.correct ? '✓ Right.' : msg.done ? '✗ Out of tries.' : '✗ Not yet. Try again.';
    const extra = msg.feedback ? ` ${msg.feedback}` : '';
    const reveal = msg.reveal ? ` Answer: ${msg.reveal}` : '';
    const summaryText = `${prefix}${extra}${reveal}`;
    $('feedback').textContent = summaryText;

    streak = msg.correct ? streak + 1 : 0;
    if (msg.correct) sparks += 1;
    outcomeKind = msg.correct ? 'right' : msg.done ? 'missed' : 'retry';
    reactionTicks = mode === 'calm' ? Infinity : (reducedMotion ? 6 : 14);
    if (sceneRole === 'boss' && msg.correct) bossPhase = 'hit';
    if (!paused) {
      if (msg.correct) audio()?.playRight();
      else audio()?.playRetry();
    }
    send('save-state', { state: { v: 1, streak, sparks } });
    queueAnnounce(summaryText);

    if (msg.done) {
      progress.done += 1;
      item = null;
      $('work').replaceChildren();
      $('ask-hint').hidden = true;
      countdown = null;
      between = true;
      offerNext();
      if (mode === 'calm' && !paused) $('next').focus();
    } else {
      if (mode === 'fast') countdown = itemTicks(item);
      draw();
      focusFirstEnabled();
      return;
    }
    draw();
  }

  function onFinished(msg) {
    finishedState = true;
    item = null;
    pending = false;
    countdown = null;
    advance = null;
    between = false;
    if (sceneRole === 'boss') bossPhase = 'victory';
    $('work').replaceChildren();
    $('ask-hint').hidden = true;
    $('next').hidden = true;
    $('picture-note').hidden = true;
    $('role-badge').textContent = 'Complete';
    $('prompt').textContent = 'All done.';
    const note = msg.summary.text ? ` ${msg.summary.text}` : '';
    const msgText = `Questions finished: ${msg.summary.done}.${note}`;
    $('feedback').textContent = msgText;
    if (!paused) audio()?.playFinish();
    queueAnnounce(msgText);
    draw();
  }

  function drawStatusText() {
    const statusEl = $('scene-status');
    if (pending) {
      statusEl.textContent = 'Locked in · Saving…';
      statusEl.hidden = false;
    } else if (reactionTicks > 0 && outcomeKind) {
      statusEl.textContent =
        outcomeKind === 'right' ? '✓ Span locked!' : outcomeKind === 'retry' ? '✗ Try again' : '✗ Item done';
      statusEl.hidden = false;
    } else {
      statusEl.textContent = '';
      statusEl.hidden = true;
    }
    $('bay-summary').textContent = `Bridge bay: ${counts.hundreds} hundreds · ${counts.tens} tens · ${counts.ones} ones`;
  }

  function draw() {
    $('progress').textContent = `Finished ${progress.done}${progress.total ? ` of ${progress.total}` : ''}${paused ? ' (paused)' : ''}`;
    const streakEl = $('streak');
    streakEl.textContent = streak > 0 ? `Streak: ${streak}` : '';
    streakEl.hidden = streak <= 0;

    const fast = mode === 'fast';
    const timerEl = $('timer');
    timerEl.hidden = !(fast && countdown !== null);
    if (countdown !== null) {
      timerEl.textContent = `Time left: ${Math.ceil(countdown / 10)}s`;
      timerEl.dataset.ticks = String(countdown);
    }

    const moverEl = $('mover');
    moverEl.hidden = !fast || reducedMotion;
    moverEl.textContent = `${' '.repeat(moverAt)}>`;
    moverEl.dataset.at = String(moverAt);

    for (const control of $('work').querySelectorAll('button, input')) {
      control.disabled = pending || paused || stopped;
    }
    if (item?.itemType === 'build-number' && !pending && !paused && !stopped) {
      const splitH = $('split-hundreds');
      if (splitH) splitH.disabled = counts.hundreds < 1 || counts.tens + 10 > item.data.caps.tens;
      const splitT = $('split-tens');
      if (splitT) splitT.disabled = counts.tens < 1 || counts.ones + 10 > item.data.caps.ones;
      for (const piece of item.data.pieces || []) {
        const lessBtn = $(`less-${piece}`);
        const moreBtn = $(`more-${piece}`);
        if (lessBtn) lessBtn.disabled = counts[piece] <= 0;
        if (moreBtn) moreBtn.disabled = counts[piece] >= item.data.caps[piece];
      }
    }

    const navBlocked = pending || paused || stopped || !initialized || finishedState;
    $('move-left').disabled = navBlocked;
    $('move-right').disabled = navBlocked;
    $('nova-jump').disabled = navBlocked;
    $('ask-hint').disabled = pending || paused || stopped;
    $('next').disabled = paused || stopped;
    $('pause-btn').disabled = paused || stopped || !initialized || finishedState;

    drawStatusText();
    renderer()?.update({
      mode, reducedMotion, paused, pending, finished: finishedState,
      sceneRole, bossPhase, item, counts, typedValue,
      novaX, jumpTicks, aimedUnit, outcomeKind, reactionTicks, beamUnit, beamTicks,
    });
  }

  function moveNova(delta) {
    if (pending || paused || stopped || !initialized || finishedState) return;
    clearCalmOutcome();
    novaX = Math.max(120, Math.min(760, novaX + delta));
    aimedUnit = renderer()?.nearestUnit(novaX) || null;
    draw();
  }

  function triggerJumpZap() {
    if (pending || paused || stopped || !initialized || finishedState) return;
    clearCalmOutcome();
    if (!reducedMotion) jumpTicks = 6;
    audio()?.playJump();
    const target = renderer()?.nearestUnit(novaX);
    if (item?.itemType === 'build-number' && target) changePiece(target, 1);
    else draw();
  }

  const clock = setInterval(() => {
    flushAnnounce();
    if (stopped || paused) return;
    if (mode === 'fast' && !reducedMotion) moverAt = (moverAt + 1) % 8;
    if (beamTicks > 0) beamTicks -= 1;
    if (jumpTicks > 0) jumpTicks -= 1;
    if (mode === 'fast' && Number.isFinite(reactionTicks) && reactionTicks > 0) {
      reactionTicks -= 1;
      if (reactionTicks === 0) outcomeKind = null;
    }
    if (!pending) {
      if (countdown !== null && item) {
        countdown -= 1;
        if (countdown <= 0) {
          const timedOutId = item.itemId;
          item = null;
          countdown = null;
          $('work').replaceChildren();
          $('ask-hint').hidden = true;
          $('feedback').textContent = 'Time ran out.';
          send('skipped', { itemId: timedOutId, reason: 'timeout' });
          queueAnnounce('Time ran out.');
          between = true;
          offerNext();
        }
      }
      if (advance !== null) {
        advance -= 1;
        if (advance <= 0) askForNext();
      }
    }
    renderer()?.advance(TICK_MS / 1000);
    draw();
  }, TICK_MS);

  $('work')?.addEventListener('click', () => audio()?.unlock());
  $('move-left')?.addEventListener('click', () => { audio()?.unlock(); moveNova(-65); });
  $('move-right')?.addEventListener('click', () => { audio()?.unlock(); moveNova(65); });
  $('nova-jump')?.addEventListener('click', () => { audio()?.unlock(); triggerJumpZap(); });
  $('stage-canvas')?.addEventListener('click', (e) => {
    audio()?.unlock();
    if (pending || paused || stopped || !initialized || finishedState) return;
    if (!item || item.itemType !== 'build-number') return;
    const hit = renderer()?.hitTest(e.clientX, e.clientY);
    if (hit) {
      novaX = hit.x;
      aimedUnit = hit.unit;
      changePiece(hit.unit, 1);
    }
  });
  $('next')?.addEventListener('click', () => { audio()?.unlock(); askForNext(); });
  $('ask-hint')?.addEventListener('click', () => {
    audio()?.unlock();
    if (item && !pending && !paused && !stopped && !finishedState) {
      clearCalmOutcome();
      send('hint-request', { itemId: item.itemId });
    }
  });
  $('pause-btn')?.addEventListener('click', () => {
    audio()?.unlock();
    if (initialized && !paused && !stopped && !finishedState) send('pause-request');
  });
  document.addEventListener('keydown', (e) => {
    audio()?.unlock();
    if (e.key === 'Escape' && initialized && !paused && !stopped && !finishedState) send('pause-request');
    else if (e.key === 'ArrowLeft' && e.target !== $('number')) moveNova(-65);
    else if (e.key === 'ArrowRight' && e.target !== $('number')) moveNova(65);
    else if (e.key === ' ' && e.target === document.body) triggerJumpZap();
  });
})();
