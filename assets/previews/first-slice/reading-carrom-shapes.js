(function () {
  'use strict';

  const ROUNDS = [
    { rule: 'Pocket all 3 NOUNS (people, places, or things)!', ok: ['lantern', 'harbor', 'turtle'], bad: ['sprint', 'bright', 'slowly'], tip: 'A noun names a person, place, animal, or thing.' },
    { rule: 'Pocket all 3 ACTION VERBS!', ok: ['gallop', 'sketch', 'climb'], bad: ['feather', 'pebble', 'purple'], tip: 'Action verbs tell what someone or something does.' },
    { rule: 'Pocket all 3 ADJECTIVES (describing words)!', ok: ['gentle', 'sunny', 'smooth'], bad: ['jump', 'wagon', 'bake'], tip: 'Adjectives describe how a noun looks, feels, or sounds.' },
    { rule: 'Pocket all 3 "oo" (moon sound) words!', ok: ['moon', 'spoon', 'boot'], bad: ['book', 'foot', 'head'], tip: 'Listen for the long /oo/ sound as in moon and spoon.' },
    { rule: 'Pocket all 3 "ea" (eat sound) words!', ok: ['eat', 'beach', 'leaf'], bad: ['bread', 'snow', 'grow'], tip: 'Listen for the long /ee/ sound as in eat, beach, and leaf.' }
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/detectives/v1/backdrop.webp',
    idle: '../../themes/detectives/v1/guide-idle.png'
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
    return Number.isFinite(n) && n > 0 ? n : 139;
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
  const BOARD = { x: 150, y: 74, w: 660, h: 406 };
  const POCKETS = [
    { x: 174, y: 98 }, { x: 786, y: 98 },
    { x: 174, y: 456 }, { x: 786, y: 456 }
  ];
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    roundIdx: 0, pucks: [], striker: { x: 480, y: 422, vx: 0, vy: 0, r: 22 },
    aimAngle: -Math.PI / 2, score: 0, won: false, banner: 'Aim Nora\'s striker puck and pocket the 3 matching words!',
    hitRegions: [], lastTs: 0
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

  function resetStriker() {
    state.striker = { x: 480, y: 422, vx: 0, vy: 0, r: 22 };
  }

  function setupRound() {
    const rd = ROUNDS[state.roundIdx];
    const items = shuffle(
      rd.ok.map(function (w) { return { word: w, match: true }; })
        .concat(rd.bad.map(function (w) { return { word: w, match: false }; })),
      state.rng
    );
    const spots = [
      [350, 200], [480, 178], [610, 200],
      [365, 290], [480, 270], [595, 290]
    ];
    state.pucks = items.map(function (it, i) {
      return { word: it.word, match: it.match, x: spots[i][0], y: spots[i][1], vx: 0, vy: 0, r: 27, pocketed: false };
    });
    resetStriker();
    state.banner = rd.rule;
    renderCalm();
  }

  function startMatch() {
    state.rng = createRng(state.seed);
    state.roundIdx = 0; state.score = 0; state.won = false;
    setupRound();
  }

  function moving() {
    if (Math.hypot(state.striker.vx, state.striker.vy) > 6) return true;
    return state.pucks.some(function (p) { return !p.pocketed && Math.hypot(p.vx, p.vy) > 6; });
  }

  function shootStriker() {
    if (state.paused || state.won || state.calm || moving()) return;
    state.striker.vx = Math.cos(state.aimAngle) * 690;
    state.striker.vy = Math.sin(state.aimAngle) * 690;
    beep(520, 0.08, 'triangle');
  }

  function collidePair(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy), minD = a.r + b.r;
    if (dist === 0 || dist >= minD) return;
    const nx = dx / dist, ny = dy / dist;
    const overlap = (minD - dist) * 0.5;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const kx = a.vx - b.vx, ky = a.vy - b.vy;
    const dot = kx * nx + ky * ny;
    if (dot > 0) {
      a.vx -= dot * nx * 0.92; a.vy -= dot * ny * 0.92;
      b.vx += dot * nx * 0.92; b.vy += dot * ny * 0.92;
      beep(380, 0.04, 'sine');
    }
  }

  function pocketPuck(p) {
    const rd = ROUNDS[state.roundIdx];
    if (p.match) {
      p.pocketed = true; p.vx = 0; p.vy = 0;
      state.score += 100;
      beep(800, 0.14, 'sine');
      state.banner = 'Pocketed "' + p.word + '"! (+100)';
      const left = state.pucks.filter(function (x) { return x.match && !x.pocketed; }).length;
      if (left === 0) {
        state.roundIdx += 1;
        if (state.roundIdx >= ROUNDS.length) {
          state.won = true; beep(980, 0.25, 'triangle');
          state.banner = 'Carrom Champion! Cleared all 5 rounds!';
        } else {
          beep(880, 0.2, 'triangle');
          setupRound();
          return;
        }
      }
    } else {
      p.x = 480; p.y = 250; p.vx = 0; p.vy = 0;
      beep(240, 0.14, 'sawtooth');
      state.banner = '"' + p.word + '" does not match! ' + rd.tip;
    }
    renderCalm();
  }

  function stepPhysics(dt) {
    const bodies = [state.striker].concat(state.pucks.filter(function (p) { return !p.pocketed; }));
    const drag = Math.pow(0.24, dt);
    bodies.forEach(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vx *= drag; b.vy *= drag;
      if (Math.hypot(b.vx, b.vy) < 6) { b.vx = 0; b.vy = 0; }
      if (b.x < BOARD.x + b.r) { b.x = BOARD.x + b.r; b.vx = Math.abs(b.vx) * 0.85; }
      if (b.x > BOARD.x + BOARD.w - b.r) { b.x = BOARD.x + BOARD.w - b.r; b.vx = -Math.abs(b.vx) * 0.85; }
      if (b.y < BOARD.y + b.r) { b.y = BOARD.y + b.r; b.vy = Math.abs(b.vy) * 0.85; }
      if (b.y > BOARD.y + BOARD.h - b.r) { b.y = BOARD.y + BOARD.h - b.r; b.vy = -Math.abs(b.vy) * 0.85; }
    });
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) collidePair(bodies[i], bodies[j]);
    }
    state.pucks.forEach(function (p) {
      if (p.pocketed) return;
      if (POCKETS.some(function (pk) { return Math.hypot(p.x - pk.x, p.y - pk.y) < 32; })) pocketPuck(p);
    });
    if (!moving() && state.striker.y !== 422) resetStriker();
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);
    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.22; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#D97706'; ctx.fillRect(BOARD.x - 12, BOARD.y - 12, BOARD.w + 24, BOARD.h + 24);
    ctx.fillStyle = '#FEF3C7'; ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    POCKETS.forEach(function (pk) {
      ctx.fillStyle = '#0F172A'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 24, 0, Math.PI * 2); ctx.fill();
    });

    if (!moving() && !state.won) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(state.striker.x, state.striker.y);
      ctx.lineTo(state.striker.x + Math.cos(state.aimAngle) * 180, state.striker.y + Math.sin(state.aimAngle) * 180);
      ctx.stroke(); ctx.setLineDash([]);
    }

    state.pucks.forEach(function (p) {
      if (p.pocketed) return;
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.word, p.x, p.y);
    });

    ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.striker.x, state.striker.y, state.striker.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 62);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Round ' + Math.min(state.roundIdx + 1, 5) + '/5: ' + ROUNDS[Math.min(state.roundIdx, 4)].rule + '  |  Score: ' + state.score, 480, 38);
    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 492, 960, 48);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText(state.banner, 480, 521);

    if (state.paused || state.won) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Carrom Paused' : 'Carrom Champion!', 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click anywhere to play again', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const rd = ROUNDS[Math.min(state.roundIdx, ROUNDS.length - 1)];
    document.getElementById('calmStats').textContent = 'Round ' + Math.min(state.roundIdx + 1, 5) + ' / 5 · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.won ? 'All 5 Rounds Cleared!' : rd.rule;
    document.getElementById('calmFeedback').textContent = state.banner;
    const grid = document.getElementById('calmPucks');
    grid.innerHTML = '';
    if (state.won) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'puck-btn'; b.textContent = 'Play New Carrom Match';
      b.addEventListener('click', function () { state.seed += 1; startMatch(); });
      grid.appendChild(b); return;
    }
    state.pucks.forEach(function (p, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'puck-btn' + (p.pocketed ? ' pocketed' : '');
      b.dataset.focusKey = 'pk-' + i; b.disabled = p.pocketed;
      b.textContent = p.pocketed ? '✓ ' + p.word : p.word;
      b.addEventListener('click', function () { pocketPuck(p); });
      grid.appendChild(b);
    });
    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target && !target.disabled) target.focus();
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.035, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (!state.paused && !state.calm && !state.won) stepPhysics(dt);
    if (!state.calm) drawCanvas();
    requestAnimationFrame(tick);
  }

  canvas.addEventListener('mousemove', function (e) {
    if (moving()) return;
    const rect = canvas.getBoundingClientRect();
    const ang = Math.atan2(((e.clientY - rect.top) / rect.height) * 540 - state.striker.y, ((e.clientX - rect.left) / rect.width) * 960 - state.striker.x);
    if (ang <= -0.15 && ang >= -Math.PI + 0.15) state.aimAngle = ang;
  });
  canvas.addEventListener('click', function (e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const y = ((e.clientY - rect.top) / rect.height) * 540;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = state.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.action === 'resume') togglePause();
        else if (r.action === 'restart') { state.seed += 1; startMatch(); }
        return;
      }
    }
    shootStriker();
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
  }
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
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startMatch(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (e.key === 'ArrowLeft' && !moving()) state.striker.x = Math.max(240, state.striker.x - 18);
    else if (e.key === 'ArrowRight' && !moving()) state.striker.x = Math.min(720, state.striker.x + 18);
    else if (e.key === 'ArrowUp') state.aimAngle = Math.max(-Math.PI + 0.15, state.aimAngle - 0.08);
    else if (e.key === 'ArrowDown') state.aimAngle = Math.min(-0.15, state.aimAngle + 0.08);
    else if (e.key === ' ' && !state.calm) { e.preventDefault(); shootStriker(); }
  });

  startMatch();
  requestAnimationFrame(tick);
})();
