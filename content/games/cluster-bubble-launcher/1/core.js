(() => {
  'use strict';

  // Shared L5 section 6 host-bridge runtime (connect, init, item, answer, result, hint, pause,
  // settings, stop, finished). Holds zero questions, zero answers, and zero browser storage.
  const TICK_MS = 100;
  const ADVANCE_TICKS = 10;
  const $ = (id) => document.getElementById(id);
  const audio = () => window.L5Audio;
  const controls = () => window.L5Controls;

  let game = null;
  let ticker = null;
  let scene = null;
  let port = null;
  let [initialized, paused, stopped, finished, pending, reducedMotion] = [false, false, false, false, false, false];
  let mode = 'fast';
  let item = null;
  let progress = { done: 0, total: null };
  let [countdown, advance, between] = [null, null, false];
  let role = 'main';
  let [chosen, tried, typed, outcome, reaction] = [null, [], '', null, 0];
  let build = { hundreds: 0, tens: 0, ones: 0, pieces: [], caps: {} };
  let quiet = false;

  const blocked = () => !item || pending || paused || stopped || finished;
  const still = () => mode === 'calm' || reducedMotion;
  const ticksFor = (r) => game.dealTicks[r] ?? game.dealTicks.main;

  function send(type, fields = {}) {
    if (port && !stopped) port.postMessage({ gek: 1, type, ...fields });
  }

  const announcer = window.L5Announce.create({
    send,
    canSend: () => initialized && !stopped,
  });

  window.addEventListener('message', (event) => {
    if (port || !game || event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.gek !== 1 || data.type !== 'connect' || !event.ports || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = (e) => handle(e.data);
    send('ready', { contract: 1, id: game.id, version: game.version });
  });

  function handle(msg) {
    if (!msg || msg.gek !== 1 || stopped) return undefined;
    switch (msg.type) {
      case 'init': return onInit(msg);
      case 'pause': return setPaused(true);
      case 'resume': return setPaused(false);
      case 'settings': return applySettings(msg);
      case 'stop': return onStop();
      case 'item': return showItem(msg);
      case 'waiting':
        if (pending) $('feedback').textContent = 'Saving…';
        return draw();
      case 'rejected': return onRejected(msg);
      case 'result': return onResult(msg);
      case 'hint':
        $('hint').textContent = `Help: ${msg.text}`;
        return announcer.push(`Help: ${msg.text}`);
      case 'finished': return onFinished(msg);
      default: return undefined;
    }
  }

  function applySettings(msg) {
    reducedMotion = Boolean(msg.reducedMotion);
    mode = msg.mode === 'calm' ? 'calm' : 'fast';
    audio()?.setEnabled(Boolean(msg.sound));
    if (mode === 'calm') {
      countdown = null;
      if (reaction > 0) reaction = Infinity;
    } else if (reaction === Infinity) {
      reaction = reducedMotion ? 6 : 14;
    }
    if (mode === 'fast' && item && !pending && countdown === null) {
      countdown = ticksFor(role);
    }
    offerNext();
    draw();
  }

  function onInit(msg) {
    initialized = true;
    finished = false;
    scene.attach($('stage-canvas'));
    applySettings(msg);
    $('label').hidden = !msg.preview;
    progress = { done: msg.done ?? 0, total: msg.total ?? null };
    if (msg.state && msg.state.v === 1) game.restore(msg.state);
    const badge = $('badge');
    if (msg.theme && Array.isArray(msg.theme.files) && msg.theme.files.length > 0 && msg.theme.base) {
      badge.addEventListener('error', () => { badge.hidden = true; }, { once: true });
      badge.src = msg.theme.base + msg.theme.files[0];
      badge.hidden = false;
    }
    draw();
    send('need-item');
  }

  function setPaused(on) {
    paused = on;
    audio()?.setPaused(on);
    $('paused-banner').hidden = !on;
    document.body.classList.toggle('paused', on);
    draw();
    if (!on && between && mode === 'calm') $('next').focus();
  }

  function clearWork() {
    $('work').replaceChildren();
    document.body.classList.remove('answers-first');
    $('ask-hint').hidden = true;
    $('next').hidden = true;
  }

  function onStop() {
    stopped = true;
    announcer.clear();
    clearInterval(ticker);
    audio()?.stop();
    clearWork();
    $('pause-btn').disabled = true;
    $('prompt').textContent = 'Stopped.';
    draw();
  }

  function offerNext() {
    if (!between) return;
    $('next').hidden = mode === 'fast';
    advance = mode === 'fast' ? (advance ?? ADVANCE_TICKS) : null;
  }

  function askForNext() {
    if (!between || paused || stopped || finished) return;
    [between, advance, outcome, reaction] = [false, null, null, 0];
    $('next').hidden = true;
    send('need-item');
  }

  function showItem(msg) {
    item = msg;
    pending = false;
    between = false;
    advance = null;
    role = game.roleLabels[msg.role] ? msg.role : 'main';
    [chosen, tried, typed, outcome, reaction] = [null, [], '', null, 0];
    build = { hundreds: 0, tens: 0, ones: 0, pieces: msg.data?.pieces || [], caps: msg.data?.caps || {} };
    game.onItem?.(role);
    countdown = mode === 'fast' ? ticksFor(role) : null;
    $('role-badge').textContent = game.roleLabels[role];
    $('prompt').textContent = msg.prompt;
    const note = $('picture-note');
    note.textContent = msg.itemType === 'number-entry' && msg.data.picture ? msg.data.picture : '';
    note.hidden = !note.textContent;
    $('feedback').textContent = msg.tryNumber > 1 ? `Try ${msg.tryNumber}.` : '';
    $('hint').textContent = '';
    $('next').hidden = true;
    $('ask-hint').hidden = false;
    buildWork(msg);
    answersFirst(msg);
    draw();
    focusFirst();
    const of = progress.total ? ` of ${progress.total}` : '';
    announcer.push(`${game.roleLabels[role]}. Question ${progress.done + 1}${of}. ${msg.prompt}`, true);
  }

  function answersFirst(msg) {
    const fit = msg.itemType === 'choose-one' ? scene.layoutOf(msg.data.options.map((o) => o.label)) : null;
    document.body.classList.toggle('answers-first', Boolean(fit && fit.numbersOnly));
  }

  function buildWork(msg) {
    const work = $('work');
    work.replaceChildren();
    if (msg.itemType === 'choose-one') {
      controls()?.buildChoices({ work, item: msg, onPick: pick, onFocus: (id) => { if (!quiet) { chosen = id; draw(); } } });
    } else if (msg.itemType === 'number-entry') {
      controls()?.buildNumberEntry({
        work, item: msg, isBlocked: blocked, feedbackEl: $('feedback'), playLabel: game.playLabel,
        onTyped: (value) => { if (!blocked()) { typed = value; draw(); } },
        onSubmit: submit,
      });
    } else if (msg.itemType === 'build-number' && controls()?.buildNumberForge) {
      controls().buildNumberForge({
        work, item: msg, isBlocked: blocked, playLabel: game.playLabel,
        onBuild: (next) => { if (!blocked()) { build = next; draw(); } },
        onSubmit: submit,
      });
    } else {
      $('feedback').textContent = 'This game cannot show that kind of question.';
    }
  }

  const optionIndex = (id) => (item?.itemType === 'choose-one' ? item.data.options.findIndex((o) => o.id === id) : -1);

  function focusFirst() {
    if (paused || stopped) return;
    const candidates = [
      $('number'),
      $('hundreds-plus'),
      $('tens-plus'),
      $('ones-plus'),
      $(`choice-${Math.max(1, optionIndex(chosen) + 1)}`),
    ];
    const target = candidates.find((el) => el && !el.disabled);
    quiet = true;
    if (target) target.focus();
    quiet = false;
  }

  function pick(optionId) {
    if (blocked() || item.itemType !== 'choose-one') return;
    chosen = optionId;
    audio()?.playPick();
    submit({ option: optionId });
  }

  function submit(value) {
    if (blocked()) return;
    pending = true;
    outcome = null;
    reaction = 0;
    if (value.option) tried = [...tried, value.option];
    $('feedback').textContent = game.sentWords ?? 'Sent…';
    audio()?.playLock();
    game.onSubmit?.(value);
    draw();
    send('answer', { itemId: item.itemId, value });
  }

  function onRejected(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    if (item.itemType === 'choose-one') tried = tried.slice(0, -1);
    $('feedback').textContent = msg.reason === 'not-kept' ? 'That answer was not recorded. Try it again.' : 'That answer cannot be used here.';
    draw();
    focusFirst();
  }

  function onResult(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    const head = msg.correct ? '✓ Right.' : msg.done ? '✗ Out of tries.' : '✗ Not yet. Try again.';
    const words = `${head}${msg.feedback ? ` ${msg.feedback}` : ''}${msg.reveal ? ` Answer: ${msg.reveal}` : ''}`;
    $('feedback').textContent = words;
    outcome = msg.correct ? 'right' : msg.done ? 'missed' : 'retry';
    reaction = mode === 'calm' ? Infinity : reducedMotion ? 6 : 14;
    const extra = msg.correct ? game.onRight(role, still()) : game.onWrong?.(role, msg.done);
    if (!paused) {
      if (msg.correct) audio()?.playRight();
      else audio()?.playRetry();
    }
    send('save-state', { state: { v: 1, ...game.saveFields() } });
    announcer.push(extra ? `${words} ${extra}` : words);
    if (!msg.done) {
      if (mode === 'fast') countdown = ticksFor(role);
      draw();
      focusFirst();
      return;
    }
    progress.done += 1;
    [item, countdown, between] = [null, null, true];
    clearWork();
    offerNext();
    draw();
    if (mode === 'calm' && !paused) $('next').focus();
  }

  function onFinished(msg) {
    finished = true;
    [reaction, outcome] = [0, null];
    item = null;
    pending = false;
    [countdown, advance, between] = [null, null, false];
    clearWork();
    $('picture-note').hidden = true;
    $('role-badge').textContent = 'Round finished';
    $('prompt').textContent = 'Round finished.';
    const base = `Questions finished: ${msg.summary.done}.${msg.summary.text ? ` ${msg.summary.text}` : ''}`;
    const extra = game.onFinished?.(role);
    const full = extra ? `${base} ${extra}` : base;
    $('feedback').textContent = full;
    if (!paused) audio()?.playFinish();
    send('save-state', { state: { v: 1, ...game.saveFields() } });
    announcer.push(full, true);
    draw();
  }

  function draw() {
    const of = progress.total ? ` of ${progress.total}` : '';
    $('progress').textContent = `Finished ${progress.done}${of}${paused ? ' (paused)' : ''}`;
    const streak = game.streak();
    $('streak').textContent = streak > 0 ? `Streak: ${streak}` : '';
    $('streak').hidden = streak <= 0;
    const timer = $('timer');
    timer.hidden = !(mode === 'fast' && countdown !== null);
    if (countdown !== null) timer.textContent = `Time left: ${Math.ceil(countdown / 10)}s`;
    for (const control of $('work').querySelectorAll('button, input')) {
      const limit = control.dataset?.atLimit === 'true';
      control.disabled = pending || paused || stopped || limit;
    }
    for (const btn of $('work').querySelectorAll('.choice')) btn.classList.toggle('chosen', btn.dataset.option === chosen);
    $('ask-hint').disabled = pending || paused || stopped;
    $('next').disabled = paused || stopped;
    $('pause-btn').disabled = paused || stopped || !initialized || finished;
    $('status-line').textContent = game.statusLine();
    scene.update({
      mode, reducedMotion, still: still(), role,
      options: item?.itemType === 'choose-one' ? item.data.options : [],
      chosen, tried, typed, entry: item?.itemType === 'number-entry',
      building: item?.itemType === 'build-number', build,
      outcome: reaction > 0 ? outcome : null,
      deal: countdown === null ? null : countdown / ticksFor(role),
      finished, paused, pending, ...game.view(),
    });
  }

  function timeOut() {
    const id = item.itemId;
    item = null;
    countdown = null;
    clearWork();
    $('feedback').textContent = 'Time ran out. The next question is coming.';
    game.onWrong?.(role, true);
    send('save-state', { state: { v: 1, ...game.saveFields() } });
    send('skipped', { itemId: id, reason: 'timeout' });
    announcer.push('Time ran out.');
    between = true;
    offerNext();
  }

  function moveChoice(step) {
    if (blocked() || item.itemType !== 'choose-one') return;
    const count = item.data.options.length;
    const at = (optionIndex(chosen) + step + count) % count;
    chosen = item.data.options[at].id;
    $(`choice-${at + 1}`)?.focus();
    draw();
  }

  function start(config) {
    game = config;
    scene = config.scene;
    ticker = setInterval(() => {
      announcer.flush();
      if (stopped || paused) return;
      if (mode === 'fast' && Number.isFinite(reaction) && reaction > 0) reaction -= 1;
      if (!pending) {
        if (countdown !== null && item && mode === 'fast') {
          countdown -= 1;
          if (countdown <= 0) timeOut();
        }
        if (advance !== null && (advance -= 1) <= 0) askForNext();
      }
      if (!still()) scene.advance(TICK_MS / 1000);
      draw();
    }, TICK_MS);
    $('stage-canvas').addEventListener('click', (e) => {
      audio()?.unlock();
      const hit = scene.hitTest(e.clientX, e.clientY);
      if (hit) pick(hit);
    });
    $('console').addEventListener('focusin', (e) => e.target.scrollIntoView?.({ block: 'nearest' }));
    $('next').addEventListener('click', () => { audio()?.unlock(); askForNext(); });
    $('ask-hint').addEventListener('click', () => {
      audio()?.unlock();
      if (!blocked()) send('hint-request', { itemId: item.itemId });
    });
    $('pause-btn').addEventListener('click', () => {
      audio()?.unlock();
      if (initialized && !paused && !stopped && !finished) send('pause-request');
    });
    document.addEventListener('keydown', (e) => {
      audio()?.unlock();
      const typing = e.target === $('number');
      const choices = item?.itemType === 'choose-one' ? item.data.options : [];
      if (e.key === 'Escape' && initialized && !paused && !stopped && !finished) send('pause-request');
      else if (!typing && /^[1-6]$/.test(e.key) && Number(e.key) <= choices.length) pick(choices[Number(e.key) - 1].id);
      else if (!typing && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) { e.preventDefault(); moveChoice(1); }
      else if (!typing && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) { e.preventDefault(); moveChoice(-1); }
    });
  }

  window.L5Core = { start };
})();
