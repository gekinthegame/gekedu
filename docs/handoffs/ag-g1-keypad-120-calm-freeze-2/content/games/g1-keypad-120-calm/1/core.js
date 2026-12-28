(() => {
  'use strict';

  const TICK_MS = 100;
  const AUTO_NEXT_TICKS = 14;
  const $ = (id) => document.getElementById(id);
  const audio = () => window.GKAudio;
  const controls = () => window.GKControls;

  let [game, scene, port, ticker] = [null, null, null, null];
  let [initialized, paused, stopped, finished, pending, reducedMotion] = [false, false, false, false, false, false];
  let [mode, item, role, between, advance, keypad] = ['fast', null, 'main', false, null, null];
  let progress = { done: 0, total: null };
  let [chosen, tried, typed, outcome, reaction] = [null, [], '', null, 0];
  let quiet = false;

  const blocked = () => !item || pending || paused || stopped || finished;
  const still = () => mode === 'calm' || reducedMotion;

  function send(type, fields = {}) {
    if (port && !stopped) port.postMessage({ gek: 1, type, ...fields });
  }

  const announcer = window.GKAnnounce.create({ send, canSend: () => initialized && !stopped });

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
      case 'hint': {
        const words = `Help: ${msg.text}`;
        $('hint').textContent = words;
        return announcer.push(words);
      }
      case 'finished': return onFinished(msg);
      default: return undefined;
    }
  }

  function applySettings(msg) {
    reducedMotion = Boolean(msg.reducedMotion);
    mode = msg.mode === 'calm' ? 'calm' : 'fast';
    audio()?.setEnabled(Boolean(msg.sound));
    if (mode === 'calm' && reaction > 0) reaction = Infinity;
    else if (reaction === Infinity) reaction = reducedMotion ? 8 : 16;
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
    keypad = null;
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
    advance = mode === 'fast' ? (advance ?? AUTO_NEXT_TICKS) : null;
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
    game.onItem?.(role);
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
    const fit = msg.itemType === 'choose-one' ? scene.layoutOf(msg.data.options.map((o) => o.label)) : null;
    document.body.classList.toggle('answers-first', Boolean(fit && fit.numbersOnly));
    draw();
    window.scrollTo?.(0, 0);
    focusFirst();
    const of = progress.total ? ` of ${progress.total}` : '';
    announcer.push(`${game.roleLabels[role]}. Question ${progress.done + 1}${of}. ${msg.prompt}`, true);
  }

  function buildWork(msg) {
    const work = $('work');
    work.replaceChildren();
    keypad = null;
    if (msg.itemType === 'choose-one') {
      controls()?.buildChoices({ work, item: msg, onPick: pick, onFocus: (id) => { if (!quiet) { chosen = id; draw(); } } });
    } else if (msg.itemType === 'number-entry') {
      keypad = controls()?.buildNumberTiles({
        work, item: msg, isBlocked: blocked, feedbackEl: $('feedback'), playLabel: game.playLabel,
        onTyped: (value) => { if (!blocked()) { typed = value; draw(); } },
        onSubmit: submit,
      }) || null;
    } else {
      $('feedback').textContent = 'This game cannot show that kind of question.';
    }
  }

  const optionIndex = (id) => (item?.itemType === 'choose-one' ? item.data.options.findIndex((o) => o.id === id) : -1);

  function focusNumberEnd() {
    const inp = $('number');
    if (!inp || inp.disabled) return;
    quiet = true;
    inp.focus({ preventScroll: true });
    const end = inp.value.length;
    inp.setSelectionRange?.(end, end);
    quiet = false;
  }

  function focusFirst() {
    if (paused || stopped) return;
    const candidates = [$('number'), $(`choice-${Math.max(1, optionIndex(chosen) + 1)}`)];
    const target = candidates.find((el) => el && !el.disabled);
    quiet = true;
    if (target) target.focus({ preventScroll: true });
    quiet = false;
  }

  function pick(optionId) {
    if (blocked() || item.itemType !== 'choose-one') return;
    chosen = optionId;
    audio()?.playTap();
    submit({ option: optionId });
  }

  function submit(value) {
    if (blocked()) return;
    pending = true;
    outcome = null;
    reaction = 0;
    if (value.option) tried = [...tried, value.option];
    $('feedback').textContent = game.sentWords ?? 'Here we go…';
    audio()?.playSend();
    draw();
    send('answer', { itemId: item.itemId, value });
  }

  function onRejected(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    if (item.itemType === 'choose-one') tried = tried.slice(0, -1);
    $('feedback').textContent = msg.reason === 'not-kept' ? 'That answer was not recorded. Try again.' : 'Please pick one of the choices.';
    draw();
    focusFirst();
  }

  function onResult(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    const head = msg.correct ? '✓ Yay! Right.' : msg.done ? 'Good try!' : 'Almost! Let’s try again.';
    const words = `${head}${msg.feedback ? ` ${msg.feedback}` : ''}${msg.reveal ? ` Answer: ${msg.reveal}` : ''}`;
    outcome = msg.correct ? 'right' : msg.done ? 'missed' : 'retry';
    reaction = mode === 'calm' ? Infinity : reducedMotion ? 8 : 16;
    const extra = msg.correct ? game.onRight(role, still()) : game.onWrong?.(role, msg.done);
    const full = extra ? `${words} ${extra}` : words;
    $('feedback').textContent = full;
    if (!paused) {
      if (msg.correct) audio()?.playRight();
      else audio()?.playTryAgain();
    }
    send('save-state', { state: { v: 1, ...game.saveFields() } });
    announcer.push(full);
    if (!msg.done) { draw(); focusFirst(); return; }
    progress.done += 1;
    [item, between] = [null, true];
    clearWork();
    offerNext();
    draw();
    if (mode === 'calm' && !paused) $('next').focus();
  }

  function onFinished(msg) {
    finished = true;
    item = null;
    pending = false;
    [advance, between, outcome, reaction] = [null, false, null, 0];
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
    $('progress').textContent = `Done ${progress.done}${of}${paused ? ' (paused)' : ''}`;
    const stars = game.stars();
    $('streak').textContent = stars > 0 ? `Stars: ${stars}` : '';
    $('streak').hidden = stars <= 0;
    for (const control of $('work').querySelectorAll('button, input')) control.disabled = pending || paused || stopped;
    for (const btn of $('work').querySelectorAll('.choice')) btn.classList.toggle('chosen', btn.dataset.option === chosen);
    $('ask-hint').disabled = pending || paused || stopped;
    $('next').disabled = paused || stopped;
    $('pause-btn').disabled = paused || stopped || !initialized || finished;
    $('status-line').textContent = game.statusLine();
    scene.update({
      mode, reducedMotion, still: still(), role, prompt: item?.prompt || '',
      options: item?.itemType === 'choose-one' ? item.data.options : [],
      chosen, tried, typed, entry: item?.itemType === 'number-entry',
      outcome: reaction > 0 ? outcome : null,
      finished, paused, pending, ...game.view(),
    });
  }

  function moveChoice(step) {
    if (blocked() || item.itemType !== 'choose-one') return;
    const count = item.data.options.length;
    const at = (optionIndex(chosen) + step + count) % count;
    chosen = item.data.options[at].id;
    $(`choice-${at + 1}`)?.focus();
    draw();
  }

  function handleKeyDown(e) {
    audio()?.unlock();
    const typing = e.target === $('number');
    if (e.key === 'Escape' && initialized && !paused && !stopped && !finished) { send('pause-request'); return; }
    if (blocked() || typing) return;
    if (item.itemType === 'number-entry' && keypad) {
      if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[0-9]$/.test(e.key)) {
        e.preventDefault();
        keypad.appendDigit(e.key);
        focusNumberEnd();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === 'Backspace') {
        e.preventDefault();
        keypad.backspace();
        focusNumberEnd();
      } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        keypad.submit();
      }
      return;
    }
    const choices = item.itemType === 'choose-one' ? item.data.options : [];
    if (/^[1-6]$/.test(e.key) && Number(e.key) <= choices.length) pick(choices[Number(e.key) - 1].id);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); moveChoice(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); moveChoice(-1); }
  }

  function start(config) {
    game = config;
    scene = config.scene;
    ticker = setInterval(() => {
      announcer.flush();
      if (stopped || paused) return;
      if (mode === 'fast' && Number.isFinite(reaction) && reaction > 0) reaction -= 1;
      if (!pending && advance !== null && (advance -= 1) <= 0) askForNext();
      if (!still()) scene.advance(TICK_MS / 1000);
      draw();
    }, TICK_MS);
    $('stage-canvas').addEventListener('click', (e) => {
      audio()?.unlock();
      const hit = scene.hitTest(e.clientX, e.clientY);
      if (hit) pick(hit);
    });
    $('console').addEventListener('focusin', (e) => {
      if (!quiet) e.target.scrollIntoView?.({ block: 'nearest' });
    });
    $('next').addEventListener('click', () => { audio()?.unlock(); askForNext(); });
    $('ask-hint').addEventListener('click', () => {
      audio()?.unlock();
      if (!blocked()) send('hint-request', { itemId: item.itemId });
    });
    $('pause-btn').addEventListener('click', () => {
      audio()?.unlock();
      if (initialized && !paused && !stopped && !finished) send('pause-request');
    });
    document.addEventListener('keydown', handleKeyDown);
  }

  window.GKCore = { start };
})();
