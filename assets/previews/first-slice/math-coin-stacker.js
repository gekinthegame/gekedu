(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/western-cowboys/v1/guide-idle.png',
    encourage: '../../themes/western-cowboys/v1/guide-encourage.png',
    celebrate: '../../themes/western-cowboys/v1/guide-celebrate.png'
  };

  const COINS = [
    { id: 'quarter', name: 'Quarter', val: 25 },
    { id: 'dime', name: 'Dime', val: 10 },
    { id: 'nickel', name: 'Nickel', val: 5 },
    { id: 'penny', name: 'Penny', val: 1 }
  ];

  const TARGETS = [35, 41, 50, 56, 65, 75, 81, 85, 90, 96, 45, 62];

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
    return Number.isFinite(n) && n > 0 ? n : 125;
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let audioCtx = null;
  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    queueMode: true, vaults: [], queue: [], selectedCoinIdx: 0,
    completed: 0, pips: 3, score: 0, history: [], over: false
  };

  function beep(freq, dur, type) {
    if (!state.sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  }

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function nextTarget() {
    const pool = shuffle(TARGETS, state.rng);
    return pool[0];
  }

  function pickUsefulCoin() {
    const diffs = state.vaults.map(function (v) {
      return v.target - v.coins.reduce(function (s, c) { return s + c.val; }, 0);
    });
    const maxNeed = Math.max.apply(null, diffs);
    const fits = COINS.filter(function (c) { return c.val <= maxNeed; });
    const pool = fits.length ? fits : [COINS[3]];
    return pool[Math.floor(state.rng() * pool.length)];
  }

  function startMint() {
    state.rng = createRng(state.seed);
    const t = shuffle(TARGETS, state.rng);
    state.vaults = ['Vault A', 'Vault B', 'Vault C'].map(function (label, i) {
      return { label: label, target: t[i], coins: [] };
    });
    state.queue = [pickUsefulCoin(), pickUsefulCoin(), pickUsefulCoin()];
    state.selectedCoinIdx = 0; state.completed = 0; state.pips = 3; state.score = 0;
    state.history = []; state.over = false;
    setGuide('idle', 'Pick a coin below, then click a Vault to build its exact cent target!');
    render();
  }

  function currentCoinsList() {
    return state.queueMode ? state.queue : COINS;
  }

  function dropCoin(vaultIdx) {
    if (state.over || state.paused) return;
    const tray = currentCoinsList();
    const coin = tray[state.selectedCoinIdx] || tray[0];
    const v = state.vaults[vaultIdx];
    const sum = v.coins.reduce(function (s, c) { return s + c.val; }, 0);
    if (sum + coin.val > v.target) {
      state.pips = Math.max(0, state.pips - 1);
      beep(240, 0.14, 'sawtooth');
      if (state.pips <= 0) {
        state.over = true;
        setGuide('encourage', 'Round pips used! Click New Mint to try again (you keep your stars!).');
      } else {
        setGuide('encourage', sum + '¢ + ' + coin.val + '¢ = ' + (sum + coin.val) + '¢, over ' + v.target + '¢! Try another vault or coin.');
      }
      render('vault-' + vaultIdx);
      return;
    }

    v.coins.push(coin);
    state.history.push({ vaultIdx: vaultIdx });
    if (state.queueMode) state.queue[state.selectedCoinIdx] = pickUsefulCoin();
    const newSum = sum + coin.val;

    if (newSum === v.target) {
      state.completed += 1;
      state.score += 150;
      state.history = state.history.filter(function (h) { return h.vaultIdx !== vaultIdx; });
      beep(820, 0.16, 'sine');
      if (state.completed >= 6) {
        state.over = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Frontier Mint Master! All 6 coin vaults sealed at exact value!');
      } else {
        v.target = nextTarget();
        v.coins = [];
        setGuide('celebrate', v.label + ' sealed at exact ' + newSum + '¢! New target ready: ' + v.target + '¢.');
      }
    } else {
      beep(560, 0.08, 'triangle');
      setGuide('idle', v.label + ' is now at ' + newSum + '¢ / ' + v.target + '¢ (' + (v.target - newSum) + '¢ left).');
    }
    render('vault-' + vaultIdx);
  }

  function undoCoin() {
    if (state.over || state.paused || !state.history.length) return;
    const last = state.history.pop();
    const removed = state.vaults[last.vaultIdx].coins.pop();
    beep(400, 0.08, 'sine');
    setGuide('idle', 'Took back ' + removed.val + '¢ from ' + state.vaults[last.vaultIdx].label + '.');
    render('undoBtn');
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('vaultStat').textContent = 'Vaults: ' + state.completed + ' / 6';
    document.getElementById('pipStat').textContent = 'Pips: ' + state.pips;
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;
    document.getElementById('undoBtn').disabled = state.history.length === 0;

    const vGrid = document.getElementById('vaultsGrid');
    vGrid.innerHTML = '';
    state.vaults.forEach(function (v, idx) {
      const sum = v.coins.reduce(function (s, c) { return s + c.val; }, 0);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'vault-col'; btn.dataset.focusKey = 'vault-' + idx;
      btn.disabled = state.over;
      const head = document.createElement('div');
      head.innerHTML = '<strong>' + v.label + '</strong>';
      const tgt = document.createElement('div');
      tgt.className = 'vault-target'; tgt.textContent = sum + '¢ / ' + v.target + '¢';
      const stack = document.createElement('div');
      stack.className = 'coin-stack';
      v.coins.forEach(function (c) {
        const sp = document.createElement('span');
        sp.className = 'mini-coin' + (c.val === 1 ? ' penny' : '');
        sp.textContent = c.val + '¢';
        stack.appendChild(sp);
      });
      const hint = document.createElement('span');
      hint.style.fontSize = '12px'; hint.style.color = '#7DD3FC';
      hint.textContent = 'Need ' + (v.target - sum) + '¢ · Key ' + ['Q', 'W', 'E'][idx];
      btn.appendChild(head); btn.appendChild(tgt); btn.appendChild(stack); btn.appendChild(hint);
      btn.addEventListener('click', function () { dropCoin(idx); });
      vGrid.appendChild(btn);
    });

    const trayEl = document.getElementById('coinTray');
    trayEl.innerHTML = '';
    currentCoinsList().forEach(function (c, i) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'coin-btn' + (c.val === 1 ? ' penny' : '') + (i === state.selectedCoinIdx ? ' selected' : '');
      b.dataset.focusKey = 'coin-' + i;
      b.textContent = '[' + (i + 1) + '] ' + c.name + ' (' + c.val + '¢)';
      b.addEventListener('click', function () { state.selectedCoinIdx = i; render('coin-' + i); });
      trayEl.appendChild(b);
    });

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

  document.getElementById('modeBtn').addEventListener('click', function () {
    state.queueMode = !state.queueMode; state.selectedCoinIdx = 0;
    this.textContent = state.queueMode ? 'Mode: Conveyor Queue' : 'Mode: Free Mint';
    render('modeBtn');
  });
  document.getElementById('undoBtn').addEventListener('click', undoCoin);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startMint(); });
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
    else if (k === 'u') undoCoin();
    else if (k === 'q') dropCoin(0); else if (k === 'w') dropCoin(1); else if (k === 'e') dropCoin(2);
    else if (k >= '1' && k <= '4') {
      const i = parseInt(k, 10) - 1;
      if (i < currentCoinsList().length) { state.selectedCoinIdx = i; render('coin-' + i); }
    }
  });

  startMint();
})();
