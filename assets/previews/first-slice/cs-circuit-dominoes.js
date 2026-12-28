(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/robots-and-inventors/v1/guide-idle.png',
    encourage: '../../themes/robots-and-inventors/v1/guide-encourage.png',
    celebrate: '../../themes/robots-and-inventors/v1/guide-celebrate.png'
  };

  const ALL_PAIRS = [
    { deck: 'hardware', id: 'hw', a: 'Keyboard', b: 'Hardware', note: 'A keyboard is physical hardware you can touch.' },
    { deck: 'hardware', id: 'sw', a: 'Drawing App', b: 'Software', note: 'A drawing app is a software program.' },
    { deck: 'hardware', id: 'wifi4', a: '4 Wi-Fi Bars', b: 'Strong Signal', note: 'Four full bars mean a strong wireless signal.' },
    { deck: 'hardware', id: 'wifi0', a: '0 Wi-Fi Bars', b: 'No Signal', note: 'Zero bars mean the device is offline.' },
    { deck: 'hardware', id: 'in1', a: 'Microphone', b: 'Audio Input', note: 'A microphone sends sound into the computer.' },
    { deck: 'hardware', id: 'out1', a: 'Printer', b: 'Paper Output', note: 'A printer outputs words onto paper.' },
    { deck: 'hardware', id: 'care', a: 'Two Hands', b: 'Carry Safely', note: 'Carry tablets with two hands and no drinks nearby.' },
    { deck: 'hardware', id: 'bat', a: 'Low Battery', b: 'Plug Charger', note: 'A low battery symbol warns it needs power.' },
    { deck: 'safety', id: 'run', a: 'Start Flag', b: 'Run Code', note: 'Clicking Start begins the program.' },
    { deck: 'safety', id: 'bug', a: 'Code Bug', b: 'Fix Error', note: 'Debugging means finding and fixing a mistake in code.' },
    { deck: 'safety', id: 'rep', a: 'REPEAT 3', b: 'Do 3 Times', note: 'A repeat loop runs the steps multiple times.' },
    { deck: 'safety', id: 'if', a: 'IF Wall Ahead', b: 'Turn Right', note: 'Conditionals choose actions when a rule is true.' },
    { deck: 'safety', id: 'pass', a: 'Practice Passcode', b: 'Keep Private', note: 'Even practice passcodes show why real passwords stay private.' },
    { deck: 'safety', id: 'adult', a: 'Pop-Up Message', b: 'Ask Trusted Adult', note: 'Check with a grown-up before clicking unknown pop-ups.' },
    { deck: 'safety', id: 'addr', a: 'Home Address', b: 'Never Share Online', note: 'Keep personal details like your home address private.' },
    { deck: 'safety', id: 'brk', a: 'Long Screen Time', b: 'Take Active Break', note: 'Healthy habits balance screen time with active play.' }
  ];

  const DECK_TABS = [
    { id: 'all', label: 'All Sprocket Mix' },
    { id: 'hardware', label: 'Hardware & Signals' },
    { id: 'safety', label: 'Code & Cyber Safety' }
  ];

  function createRng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function readSeed() {
    const n = parseInt(new URLSearchParams(window.location.search).get('seed'), 10);
    return Number.isFinite(n) && n > 0 ? n : 31;
  }

  function shuffle(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  let audioCtx = null;
  const state = {
    deckId: 'all', seed: readSeed(), calm: false, paused: false, sound: true,
    chain: [], player: [], bot: [], stock: [], selectedIdx: -1, hintIdx: -1, over: false, passes: 0
  };

  function beep(freq, dur, type) {
    if (!state.sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function buildTiles(pairs, rng) {
    const list = [];
    const n = pairs.length;
    for (let i = 0; i < n; i += 1) {
      const cur = pairs[i];
      const next = pairs[(i + 1) % n];
      const flip = rng() > 0.5;
      list.push({
        left: flip ? { pairId: cur.id, text: cur.a, note: cur.note } : { pairId: next.id, text: next.b, note: next.note },
        right: flip ? { pairId: next.id, text: next.b, note: next.note } : { pairId: cur.id, text: cur.a, note: cur.note }
      });
      list.push({
        left: { pairId: cur.id, text: cur.b, note: cur.note },
        right: { pairId: next.id, text: next.a, note: next.note }
      });
    }
    return shuffle(list, rng);
  }

  function startMatch() {
    const rng = createRng(state.seed);
    const pool = state.deckId === 'all' ? ALL_PAIRS.slice(0, 10) : ALL_PAIRS.filter(function (p) { return p.deck === state.deckId; });
    const tiles = buildTiles(pool, rng);
    state.chain = [tiles.shift()];
    state.player = tiles.splice(0, 5);
    state.bot = tiles.splice(0, 5);
    state.stock = tiles;
    state.selectedIdx = -1; state.hintIdx = -1; state.over = false; state.passes = 0;
    setGuide('idle', 'Click a domino tile in your hand to match an equivalent pair on either chain end!');
    render();
  }

  function leftEnd() {
    return state.chain[0].left;
  }

  function rightEnd() {
    return state.chain[state.chain.length - 1].right;
  }

  function matches(halfA, halfB) {
    return halfA.pairId === halfB.pairId && halfA.text !== halfB.text;
  }

  function canFitLeft(tile) {
    const target = leftEnd();
    return matches(tile.right, target) || matches(tile.left, target);
  }

  function canFitRight(tile) {
    const target = rightEnd();
    return matches(tile.left, target) || matches(tile.right, target);
  }

  function placeOnLeft(tile) {
    const target = leftEnd();
    const oriented = matches(tile.right, target) ? tile : { left: tile.right, right: tile.left };
    state.chain.unshift(oriented);
    return target.note;
  }

  function placeOnRight(tile) {
    const target = rightEnd();
    const oriented = matches(tile.left, target) ? tile : { left: tile.right, right: tile.left };
    state.chain.push(oriented);
    return target.note;
  }

  function finishCheck() {
    if (state.player.length === 0) {
      state.over = true;
      beep(960, 0.25, 'triangle');
      setGuide('celebrate', 'Circuit Complete! You emptied your domino rack first and beat Beeper!');
      return true;
    }
    if (state.bot.length === 0) {
      state.over = true;
      beep(340, 0.18, 'sine');
      setGuide('encourage', 'Beeper finished its tiles first this round! Try New Match for a rematch.');
      return true;
    }
    if (state.passes >= 2) {
      state.over = true;
      const win = state.player.length <= state.bot.length;
      setGuide(win ? 'celebrate' : 'encourage', win ? 'No more moves! You win with fewer tiles left (' + state.player.length + ' vs ' + state.bot.length + ')!' : 'No more moves! Beeper edged out (' + state.bot.length + ' vs ' + state.player.length + ').');
      return true;
    }
    return false;
  }

  function runBotTurn() {
    if (state.over) return;
    for (let i = 0; i < state.bot.length; i += 1) {
      const tile = state.bot[i];
      const fitR = canFitRight(tile);
      if (fitR || canFitLeft(tile)) {
        state.bot.splice(i, 1);
        if (fitR) placeOnRight(tile);
        else placeOnLeft(tile);
        state.passes = 0;
        if (!finishCheck()) setGuide('idle', 'Beeper snapped a domino on the ' + (fitR ? 'right' : 'left') + ' end. Your turn!');
        render();
        return;
      }
    }
    if (state.stock.length > 0) {
      state.bot.push(state.stock.shift());
      state.passes = 0;
      setGuide('idle', 'Beeper had no match and drew from Sprocket Stock. Your turn!');
    } else {
      state.passes += 1;
      if (!finishCheck()) setGuide('idle', 'Beeper passed! Your turn.');
    }
    render();
  }

  function playTileToEnd(idx, side) {
    if (state.over || state.paused) return;
    const tile = state.player[idx];
    const ok = side === 'left' ? canFitLeft(tile) : canFitRight(tile);
    if (!ok) {
      beep(240, 0.12, 'sawtooth');
      setGuide('encourage', 'That domino does not form an equivalence pair with the ' + side + ' end yet.');
      return;
    }
    state.player.splice(idx, 1);
    const note = side === 'left' ? placeOnLeft(tile) : placeOnRight(tile);
    state.selectedIdx = -1;
    state.hintIdx = -1;
    state.passes = 0;
    beep(740, 0.14, 'sine');
    setGuide('celebrate', 'Connected! ' + note);
    if (!finishCheck()) {
      render();
      setTimeout(runBotTurn, state.calm ? 50 : 320);
      return;
    }
    render();
  }

  function selectHandTile(idx) {
    if (state.over || state.paused) return;
    const tile = state.player[idx];
    const fitL = canFitLeft(tile);
    const fitR = canFitRight(tile);
    if (!fitL && !fitR) {
      beep(240, 0.1, 'sawtooth');
      setGuide('encourage', '"' + tile.left.text + ' | ' + tile.right.text + '" does not match either end. Try another tile or Draw Tile (D)!');
      state.selectedIdx = -1;
      render('hand-' + idx);
      return;
    }
    if (fitL && !fitR) {
      playTileToEnd(idx, 'left');
      return;
    }
    if (fitR && !fitL) {
      playTileToEnd(idx, 'right');
      return;
    }
    state.selectedIdx = idx;
    beep(540, 0.08, 'triangle');
    setGuide('idle', 'Both ends match! Click Left End or Right End to snap your domino.');
    render('leftEndBtn');
  }

  function handleDrawOrPass() {
    if (state.over || state.paused) return;
    state.selectedIdx = -1;
    state.hintIdx = -1;
    if (state.stock.length > 0) {
      state.player.push(state.stock.shift());
      state.passes = 0;
      beep(460, 0.08, 'sine');
      setGuide('idle', 'Drew a new domino from Sprocket Stock!');
      render('drawBtn');
    } else {
      state.passes += 1;
      setGuide('idle', 'Sprocket Stock is empty — you passed turn to Beeper.');
      if (!finishCheck()) {
        render();
        setTimeout(runBotTurn, state.calm ? 50 : 280);
        return;
      }
      render();
    }
  }

  function showHint() {
    if (state.over || state.paused) return;
    for (let i = 0; i < state.player.length; i += 1) {
      if (canFitLeft(state.player[i]) || canFitRight(state.player[i])) {
        state.hintIdx = i;
        setGuide('idle', 'Hint: Tile #' + (i + 1) + ' (' + state.player[i].left.text + ' | ' + state.player[i].right.text + ') connects!');
        beep(600, 0.08, 'sine');
        render('hand-' + i);
        return;
      }
    }
    setGuide('encourage', 'No hand tiles match right now — click Draw Tile (D)!');
    render('drawBtn');
  }

  function renderDominoNode(tile, isButton, idx) {
    const el = document.createElement(isButton ? 'button' : 'div');
    if (isButton) {
      el.type = 'button';
      el.className = 'domino-btn' + (idx === state.selectedIdx ? ' selected' : '') + (idx === state.hintIdx ? ' hinted' : '');
      el.dataset.focusKey = 'hand-' + idx;
      el.addEventListener('click', function () { selectHandTile(idx); });
    } else {
      el.className = 'domino-tile';
    }
    const leftDiv = document.createElement('div');
    leftDiv.className = 'domino-half';
    leftDiv.textContent = tile.left.text;
    const rightDiv = document.createElement('div');
    rightDiv.className = 'domino-half';
    rightDiv.textContent = tile.right.text;
    el.appendChild(leftDiv);
    el.appendChild(rightDiv);
    return el;
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const tabs = document.getElementById('deckTabs');
    tabs.innerHTML = '';
    DECK_TABS.forEach(function (t) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bar-btn' + (t.id === state.deckId ? ' bar-btn-active' : '');
      b.textContent = t.label;
      b.addEventListener('click', function () { state.deckId = t.id; state.seed += 1; startMatch(); });
      tabs.appendChild(b);
    });
    document.getElementById('handStat').textContent = 'You: ' + state.player.length;
    document.getElementById('botStat').textContent = 'Beeper: ' + state.bot.length;
    document.getElementById('boneStat').textContent = 'Stock: ' + state.stock.length;
    const lBtn = document.getElementById('leftEndBtn');
    const rBtn = document.getElementById('rightEndBtn');
    const sel = state.selectedIdx >= 0 ? state.player[state.selectedIdx] : null;
    lBtn.textContent = 'Left End: ' + leftEnd().text;
    rBtn.textContent = 'Right End: ' + rightEnd().text;
    lBtn.classList.toggle('ready', Boolean(sel && canFitLeft(sel)));
    rBtn.classList.toggle('ready', Boolean(sel && canFitRight(sel)));
    const chainEl = document.getElementById('trackChain');
    chainEl.innerHTML = '';
    state.chain.forEach(function (t) { chainEl.appendChild(renderDominoNode(t, false, -1)); });
    const handEl = document.getElementById('handGrid');
    handEl.innerHTML = '';
    state.player.forEach(function (t, i) { handEl.appendChild(renderDominoNode(t, true, i)); });
    document.getElementById('drawBtn').textContent = state.stock.length > 0 ? 'Draw Tile (' + state.stock.length + ') [D]' : 'Pass Turn [D]';
    if (prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target && !target.disabled) target.focus();
    }
  }

  function togglePause() {
    state.paused = !state.paused;
    document.getElementById('pauseOverlay').classList.toggle('open', state.paused);
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
    if (state.paused) document.getElementById('resumeBtn').focus();
  }

  document.getElementById('leftEndBtn').addEventListener('click', function () { if (state.selectedIdx >= 0) playTileToEnd(state.selectedIdx, 'left'); });
  document.getElementById('rightEndBtn').addEventListener('click', function () { if (state.selectedIdx >= 0) playTileToEnd(state.selectedIdx, 'right'); });
  document.getElementById('drawBtn').addEventListener('click', handleDrawOrPass);
  document.getElementById('hintBtn').addEventListener('click', showHint);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startMatch(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);
  document.getElementById('calmBtn').addEventListener('click', function () {
    state.calm = !state.calm;
    document.getElementById('stage').classList.toggle('calm', state.calm);
    this.classList.toggle('bar-btn-calm-on', state.calm);
    this.setAttribute('aria-pressed', String(state.calm));
    this.textContent = state.calm ? 'Calm Mode: ON' : 'Calm Mode: OFF';
  });
  document.getElementById('sfxBtn').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    this.textContent = state.sound ? 'Sound: ON' : 'Sound: OFF';
  });

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'd') handleDrawOrPass();
    else if (k === 'h') showHint();
    else if (k >= '1' && k <= '9') {
      const idx = parseInt(k, 10) - 1;
      if (idx < state.player.length) selectHandTile(idx);
    }
  });

  startMatch();
})();
