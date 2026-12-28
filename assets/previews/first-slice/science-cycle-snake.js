(function () {
  'use strict';

  const CHAINS = [
    { title: 'Butterfly Life Cycle', steps: ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'], tip: 'Butterflies start as eggs, hatch as caterpillars, form a chrysalis, and emerge.' },
    { title: 'Frog Life Cycle', steps: ['Frog Eggs', 'Tadpole', 'Froglet', 'Adult Frog'], tip: 'Frogs hatch as swimming tadpoles, grow legs as froglets, then hop onto land.' },
    { title: 'Plant Life Cycle', steps: ['Seed', 'Sprout', 'Leafy Stem', 'Flower'], tip: 'Seeds sprout roots and shoots, grow leaves, and bloom flowers.' },
    { title: 'Water Cycle', steps: ['Sun Warms', 'Vapor Rises', 'Cloud Forms', 'Rain Falls'], tip: 'Warmth evaporates water into vapor, which cools into clouds and falls as rain.' },
    { title: 'Seasons in Order', steps: ['Spring', 'Summer', 'Fall', 'Winter'], tip: 'Spring warms buds into summer, cools in fall, and brings chilly winter.' }
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/animals/v1/backdrop.webp',
    idle: '../../themes/animals/v1/guide-idle.png',
    celebrate: '../../themes/animals/v1/guide-celebrate.png'
  };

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
    return Number.isFinite(n) && n > 0 ? n : 101;
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const COLS = 16, ROWS = 9, CELL_W = 54, CELL_H = 44, OFF_X = 48, OFF_Y = 82;
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    chains: [], chainIdx: 0, stepIdx: 0, shields: 3, score: 0, status: 'playing',
    snake: [{ x: 2, y: 4 }, { x: 1, y: 4 }], dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 },
    orbs: [], banner: 'Steer Pip to eat the FIRST stage of the cycle!', hitRegions: [], accMs: 0, lastTs: 0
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

  function placeOrbs() {
    const spots = [];
    for (let x = 3; x < COLS - 1; x += 1) {
      for (let y = 1; y < ROWS - 1; y += 1) spots.push({ x: x, y: y });
    }
    const chosen = shuffle(spots, state.rng);
    const chain = state.chains[state.chainIdx];
    const orbList = chain.steps.map(function (label, order) {
      const pt = chosen[order * 2];
      return { x: pt.x, y: pt.y, label: label, order: order, collected: false };
    });
    state.orbs = shuffle(orbList, state.rng);
  }

  function startChain() {
    state.stepIdx = 0;
    state.snake = [{ x: 1, y: 4 }, { x: 0, y: 4 }];
    state.dir = { x: 1, y: 0 };
    state.nextDir = { x: 1, y: 0 };
    placeOrbs();
    const c = state.chains[state.chainIdx];
    state.banner = 'Cycle ' + (state.chainIdx + 1) + '/3: ' + c.title + ' — Collect the first stage!';
    renderCalm();
  }

  function startRun() {
    state.rng = createRng(state.seed);
    state.chains = shuffle(CHAINS, state.rng).slice(0, 3);
    state.chainIdx = 0; state.shields = 3; state.score = 0; state.status = 'playing';
    startChain();
  }

  function setDir(dx, dy) {
    if (dx === -state.dir.x && dy === -state.dir.y) return;
    state.nextDir = { x: dx, y: dy };
  }

  function collectOrb(orb) {
    const chain = state.chains[state.chainIdx];
    if (orb.order === state.stepIdx) {
      orb.collected = true;
      state.stepIdx += 1;
      state.score += 100;
      beep(740, 0.12, 'sine');
      state.banner = 'Nice! Collected "' + orb.label + '" (' + state.stepIdx + '/4).';
      if (state.stepIdx >= chain.steps.length) {
        state.chainIdx += 1;
        if (state.chainIdx >= state.chains.length) {
          state.status = 'won'; beep(980, 0.25, 'triangle');
          state.banner = 'Meadow Master! You completed all 3 Science cycles!';
        } else {
          beep(880, 0.18, 'triangle');
          startChain();
          return;
        }
      }
      renderCalm();
      return true;
    }
    state.shields = Math.max(0, state.shields - 1);
    beep(240, 0.14, 'sawtooth');
    state.banner = '"' + orb.label + '" is not step ' + (state.stepIdx + 1) + '. Tip: ' + chain.tip;
    if (state.shields <= 0) state.status = 'lost';
    renderCalm();
    return false;
  }

  function stepSnake() {
    if (state.status !== 'playing' || state.paused || state.calm) return;
    state.dir = state.nextDir;
    const head = state.snake[0];
    let nx = head.x + state.dir.x;
    let ny = head.y + state.dir.y;
    if (nx < 0) nx = COLS - 1; else if (nx >= COLS) nx = 0;
    if (ny < 0) ny = ROWS - 1; else if (ny >= ROWS) ny = 0;

    const hitOrb = state.orbs.find(function (o) { return !o.collected && o.x === nx && o.y === ny; });
    state.snake.unshift({ x: nx, y: ny });
    if (hitOrb) {
      const ok = collectOrb(hitOrb);
      if (!ok) state.snake.pop();
    } else {
      state.snake.pop();
    }
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);
    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.25; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'; ctx.fillRect(OFF_X, OFF_Y, COLS * CELL_W, ROWS * CELL_H);
    ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 3; ctx.strokeRect(OFF_X, OFF_Y, COLS * CELL_W, ROWS * CELL_H);

    state.orbs.forEach(function (o) {
      if (o.collected) return;
      const cx = OFF_X + o.x * CELL_W + CELL_W / 2;
      const cy = OFF_Y + o.y * CELL_H + CELL_H / 2;
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(o.label, cx, cy - 24);
    });

    state.snake.forEach(function (seg, idx) {
      const x = OFF_X + seg.x * CELL_W + 6;
      const y = OFF_Y + seg.y * CELL_H + 4;
      ctx.fillStyle = idx === 0 ? '#4ADE80' : '#16A34A';
      ctx.beginPath(); ctx.roundRect(x, y, CELL_W - 12, CELL_H - 8, 10); ctx.fill();
      if (idx === 0 && imgs.idle && imgs.idle.complete) ctx.drawImage(imgs.idle, x + 4, y + 1, 34, 34);
    });

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 74);
    const cur = state.chains[Math.min(state.chainIdx, state.chains.length - 1)];
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Cycle ' + Math.min(state.chainIdx + 1, 3) + '/3: ' + cur.title + ' (Step ' + (state.stepIdx + 1) + ' of 4)', 480, 32);
    ctx.fillStyle = '#86EFAC'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText('Shields: ' + state.shields + '   |   Score: ' + state.score, 480, 58);
    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 486, 960, 54);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.banner, 480, 518);

    if (state.paused || state.status !== 'playing') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      const title = state.paused ? 'Arena Paused' : (state.status === 'won' ? 'All 3 Cycles Completed!' : 'Shields Used This Round');
      ctx.fillText(title, 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click anywhere for a fresh run', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const cur = state.chains[Math.min(state.chainIdx, state.chains.length - 1)];
    document.getElementById('calmStats').textContent = 'Cycle ' + Math.min(state.chainIdx + 1, 3) + ' / 3 · Step ' + Math.min(state.stepIdx + 1, 4) + ' / 4 · Shields: ' + state.shields + ' · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.status === 'playing' ? cur.title + ': Pick stage ' + (state.stepIdx + 1) + '!' : 'Run Complete!';
    document.getElementById('calmFeedback').textContent = state.banner;
    const grid = document.getElementById('calmOrbs');
    grid.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orb-btn'; b.textContent = 'Play New Science Run';
      b.addEventListener('click', function () { state.seed += 1; startRun(); });
      grid.appendChild(b); return;
    }
    state.orbs.forEach(function (o, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orb-btn' + (o.collected ? ' done' : '');
      b.dataset.focusKey = 'orb-' + idx;
      b.disabled = o.collected;
      b.textContent = o.collected ? '✓ ' + o.label : o.label;
      b.addEventListener('click', function () { collectOrb(o); });
      grid.appendChild(b);
    });
    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target && !target.disabled) target.focus();
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(100, ts - state.lastTs);
    state.lastTs = ts;
    if (!state.paused && !state.calm && state.status === 'playing') {
      state.accMs += dt;
      if (state.accMs >= 260) { state.accMs = 0; stepSnake(); }
    }
    if (!state.calm) drawCanvas();
    requestAnimationFrame(tick);
  }

  canvas.addEventListener('click', function (e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const y = ((e.clientY - rect.top) / rect.height) * 540;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = state.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.action === 'resume') togglePause();
        else if (r.action === 'restart') { state.seed += 1; startRun(); }
        return;
      }
    }
    const hx = OFF_X + state.snake[0].x * CELL_W + CELL_W / 2;
    const hy = OFF_Y + state.snake[0].y * CELL_H + CELL_H / 2;
    if (Math.abs(x - hx) > Math.abs(y - hy)) setDir(x > hx ? 1 : -1, 0);
    else setDir(0, y > hy ? 1 : -1);
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
  }

  document.querySelectorAll('[data-dir]').forEach(function (b) {
    b.addEventListener('click', function () {
      const d = b.dataset.dir;
      if (d === 'up') setDir(0, -1); else if (d === 'down') setDir(0, 1);
      else if (d === 'left') setDir(-1, 0); else if (d === 'right') setDir(1, 0);
    });
  });

  document.getElementById('calmBtn').addEventListener('click', function () {
    state.calm = !state.calm;
    document.getElementById('canvasFrame').classList.toggle('calm-active', state.calm);
    this.classList.toggle('bar-btn-calm-on', state.calm);
    this.setAttribute('aria-pressed', String(state.calm));
    this.textContent = state.calm ? 'Calm Mode: ON' : 'Calm Mode: OFF';
    renderCalm();
  });
  document.getElementById('sfxBtn').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    this.textContent = state.sound ? 'Sound: ON' : 'Sound: OFF';
  });
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startRun(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'arrowup' || k === 'w') { e.preventDefault(); setDir(0, -1); }
    else if (k === 'arrowdown' || k === 's') { e.preventDefault(); setDir(0, 1); }
    else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); setDir(-1, 0); }
    else if (k === 'arrowright' || k === 'd') { e.preventDefault(); setDir(1, 0); }
  });

  startRun();
  requestAnimationFrame(tick);
})();
