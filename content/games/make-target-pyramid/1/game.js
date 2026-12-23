// Target Pyramid. A tray of stone blocks stands beside a pyramid that is being built. Each block is
// one of the answers the host sent. The child picks a block and places it; the host says whether
// it was right. The sun crossing the sky is only the clock made visible; in a still game it stays put.
// This file holds no questions and no answers, grades nothing, stores nothing and requests nothing.
(() => {
  'use strict';
  const BUNDLE = { id: 'make-target-pyramid', version: 1 };
  const TICK_MS = 100;
  const RUN_LEN = 5;        // right answers that make one finished pyramid
  const BOSS_LEN = 3;       // right answers that set the great capstone
  const CREW_MAX = 12;
  const ADVANCE_TICKS = 16; // fast mode: the pause before the next question is asked for
  const LIMIT = { tutorial: null, main: 600, bonus: 300, boss: 600 }; // ticks to answer, fast mode
  const NAMES = { tutorial: 'First stones', main: 'Building', bonus: 'Quick lift', boss: 'Great capstone' };
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, kids = []) => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids); return n; };

  let port = null;
  let lastSaid = 0;
  let saying = [];
  let started = false;
  // Everything the picture needs. crew, blocks, pyramids and gold are decoration and are what is saved.
  const view = {
    mode: 'fast', reduced: false, still: false, paused: false, stopped: false, ended: false,
    item: null, pending: false, between: false, selected: -1, entry: '', result: null,
    time: null, limit: null, advance: null, done: 0, total: null,
    crew: 1, blocks: 0, pyramids: 0, gold: 0, goldShown: 0, goldLen: BOSS_LEN, rowLen: RUN_LEN, frame: 0,
  };

  const send = (type, fields = {}) => { if (port && !view.stopped) port.postMessage({ gek: 1, type, ...fields }); };
  const save = () => send('save-state', { state: { v: 1, crew: view.crew, blocks: view.blocks, pyramids: view.pyramids, gold: view.gold } });

  // At most one announcement a second, each of 200 characters or fewer. Longer words are cut at
  // a space into pieces that follow one another. Newer words replace any that are still waiting.
  function say(text) {
    saying = [];
    let rest = text.trim();
    while (rest.length > 200) {
      const space = rest.lastIndexOf(' ', 200);
      const cut = space > 80 ? space : 200;
      saying.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    if (rest) saying.push(rest);
    flushSay();
  }
  function flushSay() {
    if (saying.length === 0 || Date.now() - lastSaid < 1100) return;
    lastSaid = Date.now();
    send('announce', { text: saying.shift() });
  }

  window.addEventListener('message', (event) => {
    if (port || event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.gek !== 1 || data.type !== 'connect' || !event.ports || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = (m) => handle(m.data);
    send('ready', { contract: 1, id: BUNDLE.id, version: BUNDLE.version });
  });

  function handle(msg) {
    if (!msg || msg.gek !== 1 || view.stopped) return undefined;
    switch (msg.type) {
      case 'init': return init(msg);
      case 'pause': view.paused = true; window.PyramidSound.quiet(); return draw();
      case 'resume': return resume();
      case 'settings': return applySettings(msg);
      case 'stop': return stop();
      case 'item': return show(msg);
      case 'waiting': if (view.pending) $('feedback').textContent = 'Saving…'; return undefined;
      case 'rejected': return rejected(msg);
      case 'result': return result(msg);
      case 'hint': return hinted(msg);
      case 'finished': return finished(msg);
      default: return undefined;
    }
  }

  // Help is shown and also read out, through the same one-a-second path as everything else said.
  function hinted(msg) {
    $('hint').textContent = `Help: ${msg.text}`;
    say(`Help: ${msg.text}`);
  }

  function resume() {
    view.paused = false;
    window.PyramidSound.wake();
    draw();
    if (view.between && view.still) $('next').focus();
  }

  // Calm mode and "less motion" are the same to this game: nothing moves by itself and no clock runs.
  // A change that leaves the game moving, such as sound on or off, never touches a running or paused clock.
  function applySettings(msg) {
    const was = view.still;
    view.mode = msg.mode;
    view.reduced = msg.reducedMotion === true;
    view.still = view.mode === 'calm' || view.reduced;
    window.PyramidSound.set(msg.sound !== false);
    if (view.still) view.time = null;
    else if (was && view.item && !view.pending && view.result === null) startClock();
    offerNext();
    draw();
  }

  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  function restore(state) {
    if (!state || state.v !== 1) return;
    if (whole(state.crew, CREW_MAX) && state.crew >= 1) view.crew = state.crew;
    if (whole(state.blocks, RUN_LEN - 1)) view.blocks = state.blocks;
    if (whole(state.pyramids, 9999)) view.pyramids = state.pyramids;
    if (whole(state.gold, BOSS_LEN - 1)) { view.gold = state.gold; view.goldShown = state.gold; }
  }

  function init(msg) {
    started = true;
    restore(msg.state);
    view.done = msg.done ?? 0;
    view.total = msg.total ?? null;
    $('label').hidden = !msg.preview;
    applySettings(msg);
    send('need-item');
  }

  // The clock for one question. It is set again for each try, and never runs when the game is still.
  function startClock() {
    view.limit = view.still ? null : Object.hasOwn(LIMIT, view.item.role) ? LIMIT[view.item.role] : LIMIT.main;
    view.time = view.limit;
  }

  function show(msg) {
    Object.assign(view, { item: msg, pending: false, between: false, advance: null, selected: -1, entry: '', result: null });
    view.goldShown = view.gold;
    startClock();
    $('prompt').textContent = msg.prompt;
    $('feedback').textContent = msg.tryNumber > 1 ? `Try ${msg.tryNumber}.` : '';
    $('hint').textContent = '';
    $('next').hidden = true;
    $('ask-hint').hidden = false;
    $('go').hidden = false;
    build(msg);
    draw();
    const where = `Question ${view.done + 1}${view.total ? ` of ${view.total}` : ''}`;
    say(`${NAMES[msg.role] ?? NAMES.main}. ${where}. ${msg.itemType === 'choose-one' ? `${msg.data.options.length} blocks.` : 'One block with a number on it.'}`);
  }

  // The answers are real buttons with their whole text, so no word is ever cut to fit the picture.
  // The picture shows the same blocks by number.
  function build(msg) {
    const work = $('work');
    work.replaceChildren();
    work.className = msg.itemType === 'number-entry' ? 'entry' : '';
    if (msg.itemType === 'choose-one') {
      msg.data.options.forEach((option, i) => {
        const b = el('button', { type: 'button', className: 'choice', id: `choice-${i}` }, [
          el('span', { className: 'num', textContent: String(i + 1) }), el('span', { className: 'text', textContent: option.label }),
        ]);
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `Block ${i + 1}: ${option.label}`);
        b.addEventListener('click', () => { select(i); $('go').focus(); });
        work.append(b);
      });
      $('choice-0').focus();
    } else {
      const input = el('input', { id: 'number', type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: msg.data.maxDigits });
      input.setAttribute('aria-label', 'Your number for the block');
      input.addEventListener('input', () => type(input.value.replace(/[^0-9]/g, '')));
      work.append(input);
      for (const key of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫']) {
        const b = el('button', { type: 'button', className: 'key', textContent: key });
        if (key === '⌫') b.setAttribute('aria-label', 'Rub out one digit');
        b.addEventListener('click', () => type(key === '⌫' ? view.entry.slice(0, -1) : view.entry + key));
        work.append(b);
      }
      input.focus();
    }
  }

  function type(text) {
    if (!view.item || view.item.itemType !== 'number-entry' || view.pending || view.paused) return;
    view.entry = text.slice(0, view.item.data.maxDigits);
    if ($('number').value !== view.entry) $('number').value = view.entry;
    view.result = null;
    draw();
  }

  function select(i) {
    if (!view.item || view.item.itemType !== 'choose-one' || view.pending || view.paused) return;
    if (i < 0 || i >= view.item.data.options.length) return;
    view.selected = i;
    view.result = null;
    window.PyramidSound.play('pick', i);
    draw();
  }

  // A pick made with a number or arrow key takes the keyboard to that answer's button, so that
  // Enter there, and then on the button that sends, acts on the answer the screen shows as picked.
  function pickByKey(i) {
    select(i);
    if (view.selected === i && !view.pending && !view.paused) $(`choice-${i}`).focus();
  }

  // The one place an answer leaves the game. Picking a block is not an answer; placing it is.
  function go() {
    if (!view.item || view.pending || view.paused) return;
    let value;
    if (view.item.itemType === 'choose-one') {
      if (view.selected < 0) { $('feedback').textContent = 'Pick a block first.'; return; }
      value = { option: view.item.data.options[view.selected].id };
    } else {
      if (!/^[0-9]+$/.test(view.entry)) { $('feedback').textContent = 'Type a number first.'; return; }
      value = { number: Number(view.entry) };
    }
    view.pending = true;
    view.result = null;
    $('feedback').textContent = 'Locked in…';
    window.PyramidSound.play('lock');
    draw();
    send('answer', { itemId: view.item.itemId, value });
  }

  // After a try that did not finish the question, put the keyboard back on the answers.
  function refocus() {
    if (view.paused || !view.item) return;
    if (view.item.itemType === 'choose-one') $(`choice-${Math.max(0, view.selected)}`).focus(); else $('number').focus();
  }

  function rejected(msg) {
    if (!view.item || msg.itemId !== view.item.itemId) return;
    view.pending = false;
    startClock();
    $('feedback').textContent = msg.reason === 'not-kept' ? 'That answer was not recorded. Try again.' : 'That is not a possible answer here.';
    draw();
    refocus();
  }

  // Decoration that follows the host's word. What is saved is where the next question starts:
  // a finished pyramid saves blocks 0 and one more pyramid, and a set capstone saves gold 0.
  function reward(boss) {
    view.crew = Math.min(CREW_MAX, view.crew + 1);
    if (boss) {
      view.gold += 1;
      view.goldShown = view.gold;
      if (view.gold >= BOSS_LEN) { view.gold = 0; view.pyramids += 1; return 'The great capstone is set.'; }
      return `Gold stone ${view.gold} of ${BOSS_LEN} is set.`;
    }
    view.blocks += 1;
    if (view.blocks >= RUN_LEN) { view.blocks = 0; view.pyramids += 1; return 'Pyramid finished. The capstone is on.'; }
    return '';
  }

  function result(msg) {
    if (!view.item || msg.itemId !== view.item.itemId) return;
    view.pending = false;
    view.result = msg.correct;
    const extra = msg.correct ? reward(view.item.role === 'boss') : '';
    // Right or wrong is said in words and a mark, never by colour alone, and only now.
    const said = `${msg.correct ? '✓ Right.' : '✗ Not yet.'}${msg.feedback ? ` ${msg.feedback}` : ''}${msg.reveal ? ` Answer: ${msg.reveal}` : ''}${extra ? ` ${extra}` : ''}`;
    window.PyramidSound.play(msg.correct ? 'right' : 'wrong');
    save();
    if (msg.done) {
      view.done += 1;
      view.item = null;
      view.time = null;
      $('work').replaceChildren();
      $('ask-hint').hidden = true;
      $('go').hidden = true;
      view.between = true;
      offerNext();
      $('feedback').textContent = said;
      if (view.still && !view.paused) $('next').focus();
    } else {
      $('feedback').textContent = `${said} Try again.`;
      startClock();
      draw();
      refocus();
    }
    say(`${said}${msg.done ? '' : ' Try again.'} Crew of ${view.crew}.`);
    draw();
  }

  // Between two questions there is always a way on: fast mode asks by itself after a moment,
  // and a still game shows "Next" and waits.
  function offerNext() {
    if (!view.between) return;
    if (view.still) { view.advance = null; $('next').hidden = false; } else { $('next').hidden = true; if (view.advance === null) view.advance = ADVANCE_TICKS; }
  }

  function askForNext() {
    if (!view.between || view.paused || view.stopped) return;
    view.between = false;
    view.advance = null;
    $('next').hidden = true;
    send('need-item');
  }

  function timedOut() {
    const id = view.item.itemId;
    Object.assign(view, { item: null, time: null, selected: -1, entry: '', between: true });
    $('work').replaceChildren();
    $('ask-hint').hidden = true;
    $('go').hidden = true;
    $('feedback').textContent = 'The sun set before a block was picked. No answer was sent.';
    send('skipped', { itemId: id, reason: 'timeout' });
    say('Time ran out. No answer was sent.');
    offerNext();
  }

  function finished(msg) {
    Object.assign(view, { item: null, pending: false, between: false, time: null, advance: null, selected: -1, result: true, ended: true, gold: 0, goldShown: 0 });
    $('work').replaceChildren();
    for (const id of ['ask-hint', 'go', 'next']) $(id).hidden = true;
    $('prompt').textContent = 'The building is done. Well done.';
    const text = `Questions finished: ${msg.summary.done}.${msg.summary.text ? ` ${msg.summary.text}` : ''}`;
    $('feedback').textContent = text;
    save();
    window.PyramidSound.play('end');
    say(`The building is done. ${text}`);
    draw();
  }

  function stop() {
    view.stopped = true;
    clearInterval(clock);
    window.PyramidSound.quiet();
    $('work').replaceChildren();
    for (const id of ['ask-hint', 'go', 'next']) $(id).hidden = true;
    $('prompt').textContent = 'Stopped.';
  }

  function draw() {
    const role = view.item ? NAMES[view.item.role] ?? NAMES.main : view.ended ? 'Finished' : '';
    $('role').textContent = role;
    $('progress').textContent = `Finished ${view.done}${view.total ? ` of ${view.total}` : ''}${view.paused ? ' (paused)' : ''}`;
    const gold = view.item && view.item.role === 'boss' ? ` · Gold stones ${view.goldShown} of ${BOSS_LEN}` : '';
    $('crew').textContent = `Crew ${view.crew} · Blocks ${view.blocks} of ${RUN_LEN} · Pyramids ${view.pyramids}${gold}`;
    $('timer').hidden = view.time === null;
    if (view.time !== null) $('timer').textContent = `Time left: ${Math.ceil(view.time / 10)}`;
    const locked = view.pending || view.paused;
    for (const control of $('work').querySelectorAll('button, input')) control.disabled = locked;
    $('work').querySelectorAll('.choice').forEach((b, i) => b.setAttribute('aria-pressed', String(i === view.selected)));
    $('go').disabled = locked;
    $('go').textContent = view.item && view.item.itemType === 'choose-one' && view.selected >= 0 ? `Place block ${view.selected + 1}` : 'Place';
    $('ask-hint').disabled = locked;
    $('next').disabled = view.paused;
    const tray = view.item && view.item.itemType === 'choose-one' ? `${view.item.data.options.length} blocks.` : '';
    $('scene').setAttribute('aria-label', `The pyramid and the tray of blocks. ${tray} ${view.selected >= 0 ? `Block ${view.selected + 1} is picked.` : ''}`.trim());
    window.PyramidScene.draw($('scene'), view);
  }

  // One clock. While paused nothing moves. While an answer is with the host no deadline runs.
  const clock = setInterval(() => {
    if (view.stopped) return;
    flushSay();
    if (view.paused) return;
    if (!view.still) view.frame += 1;
    if (!view.pending) {
      if (view.item && view.time !== null) {
        view.time -= 1;
        if (view.time <= 0) timedOut();
      }
      if (view.advance !== null) { view.advance -= 1; if (view.advance <= 0) askForNext(); }
    }
    draw();
  }, TICK_MS);

  $('go').addEventListener('click', go);
  $('next').addEventListener('click', askForNext);
  $('ask-hint').addEventListener('click', () => { if (view.item && !view.pending && !view.paused) send('hint-request', { itemId: view.item.itemId }); });
  $('scene').addEventListener('click', (e) => { const i = window.PyramidScene.blockAt($('scene'), e.clientX, view); if (i >= 0) { select(i); $('go').focus(); } });
  window.addEventListener('resize', draw);
  document.addEventListener('pointerdown', () => window.PyramidSound.unlock(), { once: true });
  document.addEventListener('keydown', (e) => {
    window.PyramidSound.unlock();
    if (e.key === 'Escape') { if (started && !view.ended && !view.paused) send('pause-request'); return; }
    const choosing = view.item && view.item.itemType === 'choose-one';
    if (choosing && /^[1-6]$/.test(e.key)) { pickByKey(Number(e.key) - 1); return; }
    if (choosing && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const n = view.item.data.options.length;
      const on = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      pickByKey(view.selected < 0 ? 0 : (view.selected + (on ? 1 : n - 1)) % n);
      return;
    }
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') go();
  });
  window.gekTargetPyramid = { view };
})();
