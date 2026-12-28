(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/dinosaurs/v1/guide-idle.png',
    encourage: '../../themes/dinosaurs/v1/guide-encourage.png',
    celebrate: '../../themes/dinosaurs/v1/guide-celebrate.png'
  };

  const MODES = [
    { id: 'tens', label: 'Mental ±10 Steps', step: 10, min: 110, max: 390, start: 220 },
    { id: 'ones', label: 'Counting ±1 Steps', step: 1, min: 12, max: 45, start: 25 },
    { id: 'hundreds', label: 'Mental ±100 Steps', step: 100, min: 100, max: 900, start: 400 }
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
    return Number.isFinite(n) && n > 0 ? n : 173;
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
    modeIdx: 0, seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    peaks: [], deck: [], activeVal: 220, wildLeft: 1, wildArmed: false,
    chain: 0, score: 0, hintKey: '', won: false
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

  function stepWalkValue(cur, mode) {
    const up = cur + mode.step <= mode.max;
    const dn = cur - mode.step >= mode.min;
    if (up && dn) return state.rng() > 0.5 ? cur + mode.step : cur - mode.step;
    return up ? cur + mode.step : cur - mode.step;
  }

  function startRound() {
    state.rng = createRng(state.seed);
    const mode = MODES[state.modeIdx];
    const chain = [mode.start];
    for (let i = 0; i < 34; i += 1) chain.push(stepWalkValue(chain[chain.length - 1], mode));
    state.activeVal = chain[0];
    const cardPool = shuffle(chain.slice(1, 19), state.rng);
    state.deck = chain.slice(19);

    state.peaks = [];
    let cursor = 0;
    for (let p = 0; p < 3; p += 1) {
      const peak = [];
      for (let r = 0; r < 3; r += 1) {
        const row = [];
        for (let c = 0; c <= r; c += 1) {
          row.push({ val: cardPool[cursor], cleared: false });
          cursor += 1;
        }
        peak.push(row);
      }
      state.peaks.push(peak);
    }

    state.wildLeft = 1; state.wildArmed = false; state.chain = 0; state.score = 0;
    state.hintKey = ''; state.won = false;
    setGuide('idle', 'Tap any open peak card that is +' + mode.step + ' or -' + mode.step + ' from ' + state.activeVal + '!');
    render();
  }

  function isOpen(p, r, c) {
    const peak = state.peaks[p];
    if (peak[r][c].cleared) return false;
    if (r === 2) return true;
    return peak[r + 1][c].cleared && peak[r + 1][c + 1].cleared;
  }

  function remainingPeaks() {
    let left = 0;
    state.peaks.forEach(function (peak) {
      peak.forEach(function (row) {
        row.forEach(function (card) { if (!card.cleared) left += 1; });
      });
    });
    return left;
  }

  function clickPeakCard(p, r, c) {
    if (state.paused || state.won || !isOpen(p, r, c)) return;
    const card = state.peaks[p][r][c];
    const mode = MODES[state.modeIdx];
    const diff = Math.abs(card.val - state.activeVal);
    state.hintKey = '';

    if (diff === mode.step || state.wildArmed) {
      const usedWild = diff !== mode.step && state.wildArmed;
      if (usedWild) state.wildLeft -= 1;
      state.wildArmed = false;
      card.cleared = true;
      state.activeVal = card.val;
      state.chain += 1;
      state.score += 100 + state.chain * 25;
      beep(680 + Math.min(300, state.chain * 35), 0.12, 'sine');

      if (remainingPeaks() === 0) {
        state.won = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Dino TriPeaks Cleared! Final Score: ' + state.score + '!');
      } else {
        setGuide('celebrate', (usedWild ? 'Wild Jump to ' : 'Chain x' + state.chain + '! Matched ') + card.val + '! Next: ' + (card.val - mode.step) + ' or ' + (card.val + mode.step) + '.');
      }
      render('pk-' + p + '-' + r + '-' + c);
    } else {
      beep(240, 0.12, 'sawtooth');
      setGuide('encourage', card.val + ' is not ±' + mode.step + ' from ' + state.activeVal + ' (need ' + (state.activeVal - mode.step) + ' or ' + (state.activeVal + mode.step) + ').');
      render('pk-' + p + '-' + r + '-' + c);
    }
  }

  function drawCard() {
    if (state.paused || state.won || state.deck.length === 0) return;
    state.activeVal = state.deck.shift();
    state.chain = 0; state.wildArmed = false; state.hintKey = '';
    const mode = MODES[state.modeIdx];
    beep(460, 0.08, 'triangle');
    setGuide('idle', 'Drew ' + state.activeVal + '! Find ' + (state.activeVal - mode.step) + ' or ' + (state.activeVal + mode.step) + '.');
    render('drawBtn');
  }

  function armWild() {
    if (state.paused || state.won || state.wildLeft <= 0) return;
    state.wildArmed = !state.wildArmed;
    beep(620, 0.08, 'sine');
    setGuide('idle', state.wildArmed ? 'Wild Dino Jump ARMED! Tap ANY open peak card!' : 'Wild Jump cancelled.');
    render('wildBtn');
  }

  function showHint() {
    if (state.paused || state.won) return;
    const mode = MODES[state.modeIdx];
    for (let p = 0; p < 3; p += 1) {
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c <= r; c += 1) {
          if (isOpen(p, r, c) && Math.abs(state.peaks[p][r][c].val - state.activeVal) === mode.step) {
            state.hintKey = 'pk-' + p + '-' + r + '-' + c;
            setGuide('idle', 'Hint: Card ' + state.peaks[p][r][c].val + ' steps cleanly from ' + state.activeVal + '!');
            beep(600, 0.08, 'sine');
            render(state.hintKey);
            return;
          }
        }
      }
    }
    setGuide('encourage', 'No ±' + mode.step + ' step open right now — click Draw Card (D) or Wild Dino Jump (W)!');
    render('drawBtn');
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const tabs = document.getElementById('deckTabs');
    tabs.innerHTML = '';
    MODES.forEach(function (m, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bar-btn' + (i === state.modeIdx ? ' bar-btn-active' : '');
      b.textContent = m.label;
      b.addEventListener('click', function () { state.modeIdx = i; state.seed += 1; startRound(); });
      tabs.appendChild(b);
    });

    document.getElementById('leftStat').textContent = 'Peaks Left: ' + remainingPeaks();
    document.getElementById('chainStat').textContent = 'Chain: x' + state.chain;
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;
    document.getElementById('activeCard').textContent = String(state.activeVal);

    const drawBtn = document.getElementById('drawBtn');
    drawBtn.textContent = 'Draw Card (' + state.deck.length + ') [D]';
    drawBtn.disabled = state.deck.length === 0 || state.won;

    const wildBtn = document.getElementById('wildBtn');
    wildBtn.textContent = state.wildArmed ? 'Wild ARMED! Pick Any Card' : 'Wild Dino Jump (' + state.wildLeft + ') [W]';
    wildBtn.classList.toggle('bar-btn-active', state.wildArmed);
    wildBtn.disabled = state.wildLeft <= 0 || state.won;

    const wrap = document.getElementById('peaksWrap');
    wrap.innerHTML = '';
    for (let p = 0; p < 3; p += 1) {
      const pkDiv = document.createElement('div');
      pkDiv.className = 'peak';
      for (let r = 0; r < 3; r += 1) {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'peak-row';
        for (let c = 0; c <= r; c += 1) {
          const card = state.peaks[p][r][c];
          const open = isOpen(p, r, c);
          const key = 'pk-' + p + '-' + r + '-' + c;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'tri-card'; b.dataset.focusKey = key;
          if (card.cleared) b.classList.add('cleared');
          if (!card.cleared && !open) b.classList.add('locked');
          if (state.hintKey === key) b.classList.add('hinted');
          b.disabled = card.cleared || !open;
          b.textContent = String(card.val);
          b.addEventListener('click', function () { clickPeakCard(p, r, c); });
          rowDiv.appendChild(b);
        }
        pkDiv.appendChild(rowDiv);
      }
      wrap.appendChild(pkDiv);
    }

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

  document.getElementById('drawBtn').addEventListener('click', drawCard);
  document.getElementById('wildBtn').addEventListener('click', armWild);
  document.getElementById('hintBtn').addEventListener('click', showHint);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startRound(); });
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
    else if (k === 'd') drawCard();
    else if (k === 'w') armWild();
    else if (k === 'h') showHint();
  });

  startRound();
})();
