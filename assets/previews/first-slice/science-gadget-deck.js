(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/robots-and-inventors/v1/guide-idle.png',
    encourage: '../../themes/robots-and-inventors/v1/guide-encourage.png',
    celebrate: '../../themes/robots-and-inventors/v1/guide-celebrate.png'
  };

  const ALL_CARDS = [
    'Water', 'Cold Freeze', 'Heat Energy', 'Sunlight', 'Soil',
    'Magnet', 'Pull Force', 'Rain Gauge', 'Thermometer', 'Seeds'
  ];

  const BLUEPRINTS = [
    {
      floor: 'Floor 1 · Matter Workshop (SC.2.P.8)',
      title: 'Freeze Liquid Water into Solid Ice!',
      req: ['Water', 'Cold Freeze'],
      tip: 'Cooling liquid water removes heat until it freezes into solid ice.'
    },
    {
      floor: 'Floor 1 · Matter Workshop (SC.2.P.8)',
      title: 'Turn Water into Rising Steam Vapor!',
      req: ['Water', 'Heat Energy'],
      tip: 'Adding heat turns liquid water into invisible water vapor.'
    },
    {
      floor: 'Floor 2 · Living Conservatory (SC.2.L.17)',
      title: 'Sprout Seeds in Healthy Dirt!',
      req: ['Seeds', 'Soil'],
      tip: 'Plant roots grow in rich soil to anchor the sprout.'
    },
    {
      floor: 'Floor 2 · Living Conservatory (SC.2.L.17)',
      title: 'Help Green Leaves Make Plant Food!',
      req: ['Water', 'Sunlight'],
      tip: 'Green leaves combine water and sunlight energy to grow.'
    },
    {
      floor: 'Floor 3 · Forces & Weather Tower (SC.2.P.13 & SC.2.E.7)',
      title: 'Lift Steel Paperclips Without Touching!',
      req: ['Magnet', 'Pull Force'],
      tip: 'A magnet applies an invisible pull force onto steel and iron.'
    },
    {
      floor: 'Floor 3 · Forces & Weather Tower (SC.2.P.13 & SC.2.E.7)',
      title: 'Measure Both Rainfall & Air Temperature!',
      req: ['Rain Gauge', 'Thermometer'],
      tip: 'A rain gauge measures rain inches and a thermometer measures temperature.'
    }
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
    return Number.isFinite(n) && n > 0 ? n : 255;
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
    bpIdx: 0, hand: [], selected: [], hintIdx: [], score: 0, won: false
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

  function dealHand() {
    const bp = BLUEPRINTS[Math.min(state.bpIdx, BLUEPRINTS.length - 1)];
    const decoys = shuffle(ALL_CARDS.filter(function (c) { return bp.req.indexOf(c) === -1; }), state.rng).slice(0, 3);
    state.hand = shuffle(bp.req.concat(decoys), state.rng);
    state.selected = [];
    state.hintIdx = [];
  }

  function startTower() {
    state.rng = createRng(state.seed);
    state.bpIdx = 0; state.score = 0; state.won = false;
    dealHand();
    setGuide('idle', 'Select 2 matching Science Cards below, then press Power Machine!');
    render();
  }

  function toggleCard(idx) {
    if (state.paused || state.won) return;
    state.hintIdx = [];
    const pos = state.selected.indexOf(idx);
    if (pos >= 0) state.selected.splice(pos, 1);
    else {
      if (state.selected.length >= 2) state.selected.shift();
      state.selected.push(idx);
    }
    beep(520, 0.06, 'triangle');
    render('card-' + idx);
  }

  function powerMachine() {
    if (state.paused || state.won) return;
    if (state.selected.length !== 2) {
      setGuide('encourage', 'Pick 2 cards from your hand before powering the machine!');
      beep(280, 0.1, 'sine');
      return;
    }
    const bp = BLUEPRINTS[state.bpIdx];
    const picked = [state.hand[state.selected[0]], state.hand[state.selected[1]]];
    const ok = bp.req.every(function (r) { return picked.indexOf(r) >= 0; });

    if (ok) {
      state.score += 150;
      beep(820, 0.16, 'sine');
      state.bpIdx += 1;
      if (state.bpIdx >= BLUEPRINTS.length) {
        state.won = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Tower Complete! All 6 Sprocket Workshop inventions powered!');
      } else {
        setGuide('celebrate', 'Invention Powered (+150)! Advancing to Blueprint ' + (state.bpIdx + 1) + '...');
        dealHand();
      }
      render('powerBtn');
    } else {
      beep(240, 0.14, 'sawtooth');
      setGuide('encourage', picked[0] + ' + ' + picked[1] + ' does not fit. Tip: ' + bp.tip);
      state.selected = [];
      render('card-0');
    }
  }

  function showHint() {
    if (state.paused || state.won) return;
    const bp = BLUEPRINTS[state.bpIdx];
    const idx = state.hand.indexOf(bp.req[0]);
    if (idx >= 0) {
      state.hintIdx = [idx];
      setGuide('idle', 'Hint: One needed card is "' + bp.req[0] + '"!');
      beep(600, 0.08, 'sine');
      render('card-' + idx);
    }
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const bp = BLUEPRINTS[Math.min(state.bpIdx, BLUEPRINTS.length - 1)];
    document.getElementById('bpStat').textContent = 'Blueprint: ' + Math.min(state.bpIdx + 1, 6) + ' / 6';
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;
    document.getElementById('bpFloor').textContent = state.won ? 'Workshop Complete!' : bp.floor;
    document.getElementById('bpTitle').textContent = state.won ? 'All 6 Inventions Running!' : bp.title;

    const grid = document.getElementById('handGrid');
    grid.innerHTML = '';
    state.hand.forEach(function (name, i) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'deck-card' + (state.selected.indexOf(i) >= 0 ? ' selected' : '') + (state.hintIdx.indexOf(i) >= 0 ? ' hinted' : '');
      b.dataset.focusKey = 'card-' + i;
      b.disabled = state.won;
      b.innerHTML = '<span style="font-size:12px;color:#7DD3FC;">Key [' + (i + 1) + ']</span><span>' + name + '</span>';
      b.addEventListener('click', function () { toggleCard(i); });
      grid.appendChild(b);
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

  document.getElementById('powerBtn').addEventListener('click', powerMachine);
  document.getElementById('drawBtn').addEventListener('click', function () {
    if (state.paused || state.won) return;
    dealHand(); beep(460, 0.08, 'triangle');
    setGuide('idle', 'Shuffled a fresh 5-card hand!'); render('drawBtn');
  });
  document.getElementById('hintBtn').addEventListener('click', showHint);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startTower(); });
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
    else if (k === 'h') showHint();
    else if (k === 'd') document.getElementById('drawBtn').click();
    else if (k === ' ') { e.preventDefault(); powerMachine(); }
    else if (k >= '1' && k <= '5') toggleCard(parseInt(k, 10) - 1);
  });

  startTower();
})();
