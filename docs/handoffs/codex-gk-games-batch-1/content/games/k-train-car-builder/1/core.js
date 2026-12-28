'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const {game, prize} = document.body.dataset;
  const stage = window.makeStage(document.querySelector('canvas'));
  const choices = byId('choices');
  const question = byId('prompt');
  const next = byId('next');
  const hint = byId('hint');
  const pause = byId('pause');
  const message = byId('message');
  let port, item, state, total, done, config;
  let phase = 'connecting';
  let paused = false;
  let speechTimer, lastSpeech = -Infinity;
  let lastHint = -Infinity;

  function send(type, fields) {
    port.postMessage({gek:1, type, ...fields});
  }

  function say(text) {
    clearTimeout(speechTimer);
    speechTimer = setTimeout(() => {
      lastSpeech = performance.now();
      const end = text.length <= 200 ? text.length : text.lastIndexOf(' ',200);
      const boundary = end > 0 ? end : 200;
      send('announce', {text:text.slice(0,boundary)});
      const rest = text.slice(boundary).trimStart();
      if (rest) say(rest);
    }, Math.max(0, lastSpeech + 1020 - performance.now()));
  }

  function restore(saved) {
    const valid = saved?.v === 1;
    const bossReached = valid && saved.bossReached === true;
    return {
      v:1, bossReached,
      boss:bossReached && [1,2].includes(saved.boss) ? saved.boss : 0,
      stars:valid && Number.isInteger(saved.stars) && saved.stars >= 0 && saved.stars <= 999 ? saved.stars : 0
    };
  }

  function badges() {
    const count = state.stars;
    byId('prizes').textContent = count + ' ' + prize + (count === 1 ? '' : 's');
    byId('progress').textContent = total ? done + ' / ' + total : '';
    byId('challenge').hidden = !state.bossReached;
    byId('challenge').textContent = 'Boss ' + state.boss + ' of 2';
    stage.paint(state, done, phase === 'finished');
  }

  function focusCurrent() {
    if (paused) return;
    if (phase === 'next') next.focus();
    else if (phase === 'showing' || phase === 'finished') question.focus();
  }

  function updateMotion() {
    stage.motion(!paused && !config.reducedMotion && config.mode === 'fast');
  }

  function setPause(on) {
    paused = on;
    byId('game').inert = on;
    byId('paused').hidden = !on;
    pause.disabled = on || phase === 'finished';
    updateMotion();
    if (!on && phase === 'idle') requestItem();
    else focusCurrent();
  }

  function requestItem() {
    if (paused || !['idle','next'].includes(phase)) return;
    clearTimeout(speechTimer);
    phase = 'requested';
    next.hidden = true;
    message.textContent = '';
    question.textContent = 'Getting ready…';
    send('need-item');
  }

  function answer(value, owner) {
    if (paused || phase !== 'showing' || item !== owner) return;
    clearTimeout(speechTimer);
    phase = 'pending';
    choices.inert = true;
    hint.disabled = true;
    send('answer', {itemId:item.itemId, value});
  }

  function addButton(label, value) {
    const owner = item;
    const button = document.createElement('button');
    writeText(button, label);
    button.addEventListener('click', () => answer(value, owner));
    choices.append(button);
  }

  function buildChoices() {
    choices.replaceChildren();
    if (item.itemType === 'number-entry') {
      const short = item.data.maxDigits === 1;
      choices.className = short ? 'tiles short' : 'tiles';
      for (let number = 0; number <= (short ? 9 : 20); number++) addButton(String(number), {number});
      return;
    }
    const options = item.data.options;
    const words = options.some(o => o.label.length > 14);
    choices.className = words ? 'words' : options.length === 4 ? 'four' : options.length % 3 === 0 ? 'three' : '';
    for (const option of options) addButton(option.label, {option:option.id});
  }

  function show(incoming) {
    item = incoming;
    phase = 'showing';
    if (item.role === 'boss' && !state.bossReached) {
      state.bossReached = true;
      send('save-state', {state});
    }
    badges();
    writeText(question, item.prompt);
    question.classList.toggle('long', item.prompt.length > 55);
    message.textContent = '';
    next.hidden = true;
    hint.disabled = hint.hidden = choices.inert = false;
    buildChoices();
    focusCurrent();
  }

  function retry(text) {
    phase = 'showing';
    choices.inert = hint.disabled = false;
    writeText(message, text);
    say(text);
    focusCurrent();
  }

  function result(m) {
    if (phase !== 'pending') return;
    if (!m.done) {
      stage.retry();
      return retry(m.feedback || 'Take another look. You can try again.');
    }
    if (m.correct) {
      state.stars++;
      if (item.role === 'boss') state.boss = Math.min(2, state.boss + 1);
    }
    done++;
    phase = 'next';
    send('save-state', {state});
    stage.travel(m.correct);
    badges();
    choices.replaceChildren();
    hint.hidden = true;
    next.hidden = false;
    const text = [m.correct ? 'You earned a ' + prize + '!' : 'Good effort.', m.feedback, m.reveal].filter(Boolean).join(' ');
    writeText(message, text);
    say(text);
    focusCurrent();
  }

  function finish(summary) {
    done = summary.done;
    phase = 'finished';
    choices.replaceChildren();
    next.hidden = hint.hidden = pause.disabled = true;
    badges();
    question.classList.remove('long');
    question.textContent = 'Trip complete!';
    const score = state.bossReached ? 'Boss ' + state.boss + ' of 2.' : '';
    const text = [byId('prizes').textContent + '.', score, summary.text].filter(Boolean).join(' ');
    writeText(message, text);
    say('Trip complete! ' + text);
    send('save-state', {state:restore(null)});
    focusCurrent();
  }

  function onItemMessage(m) {
    if (!item || item.itemId !== m.itemId) return;
    if (m.type === 'result') result(m);
    if (m.type === 'waiting' && phase === 'pending') message.textContent = 'Checking…';
    if (m.type === 'rejected') retry('That tap did not save. Please tap again.');
    if (m.type === 'hint' && phase === 'showing') {
      writeText(message, m.text);
      say(m.text);
    }
  }

  function start(m) {
    config = m;
    total = m.total;
    done = m.done || 0;
    state = restore(m.state);
    phase = 'idle';
    pause.disabled = false;
    updateMotion();
    badges();
    requestItem();
  }

  function stop() {
    phase = 'stopped';
    clearTimeout(speechTimer);
    stage.stop();
    port.close();
    pause.disabled = true;
    byId('game').inert = true;
  }

  function receive({data:m}) {
    if (m?.gek !== 1 || phase === 'stopped') return;
    if (m.type === 'stop') return stop();
    if (phase === 'starting') return m.type === 'init' && start(m);
    if (m.type === 'pause' || m.type === 'resume') return setPause(m.type === 'pause');
    if (m.type === 'settings') {
      config = m;
      return updateMotion();
    }
    if (phase === 'finished') return;
    if (m.type === 'finished') return finish(m.summary);
    if (m.type === 'item' && phase === 'requested') return show(m);
    if (phase === 'showing' || phase === 'pending') onItemMessage(m);
  }

  function askPause() {
    if (pause.disabled || paused) return;
    pause.disabled = true;
    send('pause-request');
  }
  next.addEventListener('click', requestItem);
  pause.addEventListener('click', askPause);
  hint.addEventListener('click', () => {
    if (paused || phase !== 'showing' || performance.now() - lastHint < 500) return;
    lastHint = performance.now();
    send('hint-request', {itemId:item.itemId});
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.repeat) askPause();
  });
  window.addEventListener('message', e => {
    if (port || e.source !== window.parent || e.data?.gek !== 1 || e.data.type !== 'connect' || !e.ports[0]) return;
    port = e.ports[0];
    port.onmessage = receive;
    phase = 'starting';
    send('ready', {contract:1, id:game, version:1});
  });
})();

// Keep the author's boundaries, including thin spaces, newlines and separate sets.
// Each mark is available to assistive technology without stating the answer.
function writeText(node, text) {
  node.replaceChildren();
  for (const segment of text.split(/([●○](?:[ \u00a0\u2009\u202f]*[●○])*)/u)) {
    if (!/^[●○]/u.test(segment)) node.append(segment);
    else node.append(dotSet(segment));
  }
}

function dotSet(segment) {
  const set = document.createElement('span');
  set.className = 'dots';
  let group;
  for (const symbol of segment.match(/[●○]|[ \u00a0\u2009\u202f]{2,}/gu)) {
    if (symbol.length > 1) {
      group = null;
      continue;
    }
    if (!group || group.childElementCount === 5) {
      group = document.createElement('span');
      group.className = 'five';
      set.append(group);
    }
    const dot = document.createElement('canvas');
    dot.width = dot.height = 60;
    const ctx = dot.getContext('2d');
    ctx.fillStyle = '#143a70';
    ctx.beginPath();
    ctx.arc(30,30,30,0,2*Math.PI);
    ctx.fill();
    if (symbol === '○') {
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(30,30,21,0,2*Math.PI);
      ctx.fill();
    }
    dot.className = symbol === '●' ? 'dot' : 'dot open';
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', symbol === '●' ? 'dot' : 'ring');
    group.append(dot);
  }
  return set;
}
