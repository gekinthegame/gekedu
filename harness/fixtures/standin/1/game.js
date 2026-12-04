// A plain stand-in game for the integration contract. No art, no engine, no sound.
// It draws what the host sends and reports what the child does. It holds no questions, grades
// nothing, stores nothing and requests nothing.
(() => {
  'use strict';
  const BUNDLE = { id: 'standin', version: 1 };
  const TICK_MS = 100;
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, kids = []) => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids); return n; };

  let port = null;
  let mode = 'fast';
  let reduced = false;
  let paused = false;
  let stopped = false;
  let item = null;        // the item on screen
  let pending = false;    // an answer is with the host
  let progress = { done: 0, total: null };
  let streak = 0;         // decoration only
  let countdown = null;   // ticks left to answer, fast mode only
  let advance = null;     // ticks until the next item is asked for, fast mode only
  let between = false;    // an item is finished and the next has not been asked for
  const ADVANCE_TICKS = 6;
  let moverAt = 0;

  const send = (type, fields = {}) => { if (port && !stopped) port.postMessage({ gek: 1, type, ...fields }); };

  window.addEventListener('message', (event) => {
    if (port || event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.gek !== 1 || data.type !== 'connect' || !event.ports || !event.ports[0]) return;
    port = event.ports[0];
    port.onmessage = (m) => handle(m.data);
    send('ready', { contract: 1, id: BUNDLE.id, version: BUNDLE.version });
  });

  function handle(msg) {
    if (!msg || msg.gek !== 1 || stopped) return;
    switch (msg.type) {
      case 'init': return init(msg);
      case 'pause': paused = true; return draw();
      case 'resume': paused = false; draw(); if (between && mode === 'calm') $('next').focus(); return undefined;
      case 'settings': return applySettings(msg);
      case 'stop': return stop();
      case 'item': return show(msg);
      case 'waiting': if (pending) $('feedback').textContent = 'Saving…'; return undefined;
      case 'rejected': return rejected(msg);
      case 'result': return result(msg);
      case 'hint': $('hint').textContent = `Help: ${msg.text}`; return undefined;
      case 'finished': return finished(msg);
      default: return undefined;
    }
  }

  function applySettings(msg) {
    reduced = msg.reducedMotion;
    // A change of mode applies from the next item at the latest; here, at once when nothing is pending.
    mode = msg.mode;
    if (mode === 'calm') countdown = null;
    offerNext();
    draw();
  }

  // Between two items there is always a way on, whatever the mode and however it was reached:
  // fast mode asks for the next item by itself after a moment; calm mode shows "Next" and waits.
  // Called when an item ends and whenever the mode changes, so a change of mode cannot leave
  // neither in place.
  function offerNext() {
    if (!between) return;
    if (mode === 'fast') { $('next').hidden = true; if (advance === null) advance = ADVANCE_TICKS; } else { advance = null; $('next').hidden = false; }
  }

  function askForNext() {
    if (!between || paused || stopped) return;      // nothing is asked for while paused
    between = false; advance = null;
    $('next').hidden = true;
    send('need-item');
  }

  function init(msg) {
    applySettings(msg);
    $('label').hidden = !msg.preview;
    progress = { done: msg.done ?? 0, total: msg.total ?? null };
    if (msg.state && msg.state.v === 1 && Number.isInteger(msg.state.streak)) streak = msg.state.streak;
    if (msg.theme && msg.theme.files.length > 0) { $('badge').src = msg.theme.base + msg.theme.files[0]; $('badge').hidden = false; }
    draw();
    send('need-item');
  }

  function show(msg) {
    item = msg; pending = false; advance = null; between = false;
    countdown = mode === 'fast' ? (msg.role === 'bonus' ? 20 : 200) : null;
    $('prompt').textContent = msg.prompt;
    $('feedback').textContent = msg.tryNumber > 1 ? `Try ${msg.tryNumber}.` : '';
    $('hint').textContent = '';
    $('next').hidden = true;
    $('ask-hint').hidden = false;
    build(msg);
    draw();
    send('announce', { text: `Question ${progress.done + 1}${progress.total ? ` of ${progress.total}` : ''}` });
  }

  function build(msg) {
    const work = $('work');
    work.replaceChildren();
    if (msg.itemType === 'number-entry') {
      const input = el('input', { id: 'number', type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: msg.data.maxDigits });
      input.setAttribute('aria-label', 'Your number');
      const go = el('button', { id: 'lock', type: 'button', textContent: 'Lock in' });
      const submit = () => { if (/^[0-9]+$/.test(input.value)) answer({ number: Number(input.value) }); else $('feedback').textContent = 'Type a number first.'; };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      go.addEventListener('click', submit);
      work.append(el('div', { className: 'row' }, [input, go]));
      input.focus();
    } else if (msg.itemType === 'build-number') {
      const counts = { hundreds: 0, tens: 0, ones: 0 };
      for (const piece of msg.data.pieces) {
        const count = el('span', { className: 'count', id: `count-${piece}`, textContent: '0' });
        const change = (by) => () => { counts[piece] = Math.max(0, Math.min(msg.data.caps[piece], counts[piece] + by)); count.textContent = String(counts[piece]); };
        const less = el('button', { type: 'button', id: `less-${piece}`, textContent: '−' });
        less.setAttribute('aria-label', `One fewer ${piece}`);
        const more = el('button', { type: 'button', id: `more-${piece}`, textContent: '+' });
        more.setAttribute('aria-label', `One more ${piece}`);
        less.addEventListener('click', change(-1));
        more.addEventListener('click', change(1));
        work.append(el('div', { className: 'row' }, [el('span', { className: 'name', textContent: piece }), less, count, more]));
      }
      const go = el('button', { id: 'lock', type: 'button', textContent: 'Lock in' });
      go.addEventListener('click', () => answer({ ...counts }));
      work.append(el('div', { className: 'row' }, [go]));
      work.querySelector('button').focus();
    }
  }

  function answer(value) {
    if (!item || pending || paused) return;
    pending = true;
    $('feedback').textContent = 'Locked in…';
    draw();
    send('answer', { itemId: item.itemId, value });
  }

  function rejected(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    $('feedback').textContent = msg.reason === 'not-kept' ? 'That answer was not recorded.' : 'That is not a possible answer here.';
    draw();
  }

  function result(msg) {
    if (!item || msg.itemId !== item.itemId) return;
    pending = false;
    // Right or wrong is said in words and a mark, never by colour alone, and only now.
    $('feedback').textContent = `${msg.correct ? '✓ Right.' : '✗ Not yet.'}${msg.feedback ? ` ${msg.feedback}` : ''}${msg.reveal ? ` Answer: ${msg.reveal}` : ''}`;
    streak = msg.correct ? streak + 1 : 0;
    send('save-state', { state: { v: 1, streak } });
    if (msg.done) {
      progress.done += 1;
      item = null;
      $('work').replaceChildren();
      $('ask-hint').hidden = true;
      countdown = null;
      between = true;
      offerNext();
      if (mode === 'calm' && !paused) $('next').focus();
    } else if (mode === 'fast') {
      countdown = 200;
    }
    draw();
  }

  function finished(msg) {
    item = null; pending = false; countdown = null; advance = null; between = false;
    $('work').replaceChildren();
    $('ask-hint').hidden = true; $('next').hidden = true;
    $('prompt').textContent = 'All done.';
    $('feedback').textContent = `Questions finished: ${msg.summary.done}.${msg.summary.text ? ` ${msg.summary.text}` : ''}`;
    draw();
  }

  function stop() {
    stopped = true;
    clearInterval(clock);
    $('work').replaceChildren();
    $('prompt').textContent = 'Stopped.';
  }

  function draw() {
    $('progress').textContent = `Finished ${progress.done}${progress.total ? ` of ${progress.total}` : ''}${paused ? ' (paused)' : ''}`;
    $('streak').textContent = streak > 0 ? `Streak: ${streak}` : '';
    const fast = mode === 'fast';
    $('timer').hidden = !(fast && countdown !== null);
    if (countdown !== null) { $('timer').textContent = `Time left: ${Math.ceil(countdown / 10)}`; $('timer').dataset.ticks = String(countdown); }
    $('mover').hidden = !fast || reduced;
    $('mover').textContent = `${' '.repeat(moverAt)}>`;
    $('mover').dataset.at = String(moverAt);
    for (const control of $('work').querySelectorAll('button, input')) control.disabled = pending || paused;
    $('ask-hint').disabled = pending || paused;
    $('next').disabled = paused;
  }

  // One clock. While paused or while an answer is pending, no deadline runs and nothing that
  // matters moves; in fast mode the decoration keeps moving during a wait, but not while paused.
  const clock = setInterval(() => {
    if (stopped || paused) return;
    if (mode === 'fast' && !reduced) moverAt = (moverAt + 1) % 20;
    if (!pending) {
      if (countdown !== null && item) {
        countdown -= 1;
        if (countdown <= 0) {
          const id = item.itemId;
          item = null; countdown = null;
          $('work').replaceChildren();
          $('feedback').textContent = 'Time ran out.';
          send('skipped', { itemId: id, reason: 'timeout' });
          between = true;
          offerNext();
        }
      }
      if (advance !== null) { advance -= 1; if (advance <= 0) askForNext(); }
    }
    draw();
  }, TICK_MS);

  $('next').addEventListener('click', askForNext);
  $('ask-hint').addEventListener('click', () => { if (item && !pending && !paused) send('hint-request', { itemId: item.itemId }); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') send('pause-request'); });
})();
