(function () {
  'use strict';

  const ROUNDS = [
    [
      { id: 'oo-moon', label: 'oo (moon)', color: '#38BDF8', words: ['moon', 'spoon', 'boot', 'zoo', 'pool', 'tooth'] },
      { id: 'oo-book', label: 'oo (book)', color: '#4ADE80', words: ['book', 'foot', 'cook', 'wood', 'look', 'hook'] },
      { id: 'ea-eat', label: 'ea (eat)', color: '#FACC15', words: ['eat', 'sea', 'beach', 'leaf', 'team', 'peach'] },
      { id: 'ow-snow', label: 'ow (snow)', color: '#FB7185', words: ['snow', 'grow', 'slow', 'bowl', 'crow', 'throw'] }
    ],
    [
      { id: 'ea-bread', label: 'ea (bread)', color: '#F472B6', words: ['bread', 'head', 'thread', 'ready', 'heavy', 'weather'] },
      { id: 'ou-out', label: 'ou (out)', color: '#34D399', words: ['out', 'cloud', 'house', 'mouth', 'sound', 'round'] },
      { id: 'ow-cow', label: 'ow (cow)', color: '#FBBF24', words: ['cow', 'town', 'down', 'brown', 'clown', 'owl'] },
      { id: 'oi-oy', label: 'oi / oy (boy)', color: '#60A5FA', words: ['coin', 'soil', 'boil', 'boy', 'toy', 'joy'] }
    ]
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/space-adventures/v1/backdrop.webp',
    idle: '../../themes/space-adventures/v1/guide-idle.png'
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
    return Number.isFinite(n) && n > 0 ? n : 77;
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
  const COLS = 8, ROWS = 4, RAD = 36, LEFT_WALL = 136, RIGHT_WALL = 824;
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    roundIdx: 0, seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    grid: [], aimAngle: -Math.PI / 2, shot: null, ammo: null, nextAmmo: null,
    score: 0, won: false, statusText: 'Aim & pop bubbles with the SAME vowel-team sound!',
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

  function cellPos(r, c) {
    return { x: 205 + c * (RAD * 2 + 4) + (r % 2 === 1 ? RAD : 0), y: 112 + r * (RAD * 1.78) };
  }

  function pickAmmoFromRemaining() {
    const fams = ROUNDS[state.roundIdx];
    const activeIds = {};
    state.grid.forEach(function (row) { row.forEach(function (c) { if (c) activeIds[c.fam.id] = true; }); });
    const avail = fams.filter(function (f) { return activeIds[f.id]; });
    const pool = avail.length ? avail : fams;
    const fam = pool[Math.floor(state.rng() * pool.length)];
    return { fam: fam, word: fam.words[Math.floor(state.rng() * fam.words.length)] };
  }

  function buildBoard() {
    state.rng = createRng(state.seed);
    const fams = ROUNDS[state.roundIdx];
    const deck = [];
    for (let i = 0; i < ROWS * COLS; i += 1) {
      const fam = fams[i % fams.length];
      deck.push({ fam: fam, word: fam.words[Math.floor(i / fams.length) % fam.words.length] });
    }
    const mixed = shuffle(deck, state.rng);
    state.grid = Array.from({ length: ROWS }, function (_, r) {
      return mixed.slice(r * COLS, (r + 1) * COLS);
    });
    state.shot = null; state.score = 0; state.won = false;
    state.ammo = pickAmmoFromRemaining();
    state.nextAmmo = pickAmmoFromRemaining();
    state.statusText = 'Launch "' + state.ammo.word + '" into matching ' + state.ammo.fam.label + ' bubbles!';
    renderCalm();
  }

  function neighbors(r, c) {
    const deltas = r % 2 === 0
      ? [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]
      : [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]];
    return deltas.map(function (d) { return [r + d[0], c + d[1]]; }).filter(function (pt) {
      return pt[0] >= 0 && pt[0] < state.grid.length && pt[1] >= 0 && pt[1] < COLS;
    });
  }

  function collectConnected(queue, matchFam) {
    const seen = {};
    const list = [];
    while (queue.length) {
      const [r, c] = queue.shift();
      const key = r + ',' + c;
      if (seen[key]) continue;
      const cell = state.grid[r][c];
      if (!cell || (matchFam && cell.fam.id !== matchFam)) continue;
      seen[key] = true;
      list.push([r, c]);
      neighbors(r, c).forEach(function (n) { queue.push(n); });
    }
    return { seen: seen, list: list };
  }

  function popConnected(startR, startC, famId) {
    const res = collectConnected([[startR, startC]], famId);
    res.list.forEach(function (pt) { state.grid[pt[0]][pt[1]] = null; });
    return res.list.length;
  }

  function dropFloating() {
    const starts = [];
    for (let c = 0; c < COLS; c += 1) { if (state.grid[0][c]) starts.push([0, c]); }
    const anchored = collectConnected(starts, null).seen;
    let dropped = 0;
    for (let r = 0; r < state.grid.length; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (state.grid[r][c] && !anchored[r + ',' + c]) { state.grid[r][c] = null; dropped += 1; }
      }
    }
    return dropped;
  }

  function remainingCount() {
    return state.grid.reduce(function (sum, row) {
      return sum + row.filter(Boolean).length;
    }, 0);
  }

  function advanceAmmo() {
    state.ammo = state.nextAmmo;
    state.nextAmmo = pickAmmoFromRemaining();
    const exists = state.grid.some(function (row) {
      return row.some(function (c) { return c && c.fam.id === state.ammo.fam.id; });
    });
    if (!exists && remainingCount() > 0) state.ammo = pickAmmoFromRemaining();
  }

  function resolveBubbleHit(r, c, fam) {
    const target = state.grid[r][c];
    if (target && target.fam.id === fam.id) {
      const popped = popConnected(r, c, fam.id);
      const dropped = dropFloating();
      const pts = (popped + dropped) * 50;
      state.score += pts;
      beep(780, 0.14, 'sine');
      state.statusText = 'Popped ' + popped + (dropped ? ' + dropped ' + dropped : '') + ' bubbles! (+' + pts + ')';
    } else {
      beep(240, 0.12, 'sawtooth');
      state.statusText = 'Mismatch! "' + target.word + '" has ' + target.fam.label + ', not ' + fam.label + '.';
    }
    if (remainingCount() === 0) {
      state.won = true; beep(980, 0.25, 'triangle');
      state.statusText = 'Star Rocket Cleared! Final Score: ' + state.score;
    } else { advanceAmmo(); }
    renderCalm();
  }

  function attachShotNearest(sx, sy, bubble) {
    let best = null, bestDist = Infinity;
    for (let r = 0; r < state.grid.length; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (state.grid[r][c]) continue;
        const pos = cellPos(r, c), d = Math.hypot(sx - pos.x, sy - pos.y);
        if (d < bestDist) { bestDist = d; best = { r: r, c: c }; }
      }
    }
    if (best) state.grid[best.r][best.c] = { fam: bubble.fam, word: bubble.word };
    state.statusText = 'Missed match — try aiming at a ' + bubble.fam.label + ' cluster!';
    beep(240, 0.12, 'sawtooth'); advanceAmmo(); renderCalm();
  }

  function fireShot() {
    if (state.paused || state.won || state.shot || state.calm) return;
    state.shot = { x: 480, y: 472, vx: Math.cos(state.aimAngle) * 640, vy: Math.sin(state.aimAngle) * 640, bubble: state.ammo };
    beep(520, 0.08, 'triangle');
  }

  function updateShot(dt) {
    const s = state.shot;
    if (!s) return;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x <= LEFT_WALL + 22) { s.x = LEFT_WALL + 22; s.vx = Math.abs(s.vx); }
    if (s.x >= RIGHT_WALL - 22) { s.x = RIGHT_WALL - 22; s.vx = -Math.abs(s.vx); }
    for (let r = 0; r < state.grid.length; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const cell = state.grid[r][c];
        if (!cell) continue;
        const pos = cellPos(r, c);
        if (Math.hypot(s.x - pos.x, s.y - pos.y) <= RAD * 1.75) {
          state.shot = null;
          if (cell.fam.id === s.bubble.fam.id) resolveBubbleHit(r, c, s.bubble);
          else attachShotNearest(s.x, s.y, s.bubble);
          return;
        }
      }
    }
    if (s.y <= 92) { state.shot = null; attachShotNearest(s.x, 96, s.bubble); }
  }

  function drawAimLine() {
    let x = 480;
    let y = 472;
    let dx = Math.cos(state.aimAngle);
    const dy = Math.sin(state.aimAngle);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let step = 0; step < 32; step += 1) {
      x += dx * 16; y += dy * 16;
      if (x <= LEFT_WALL + 22 || x >= RIGHT_WALL - 22) dx = -dx;
      ctx.lineTo(x, y);
      if (y <= 115) break;
    }
    ctx.stroke(); ctx.setLineDash([]);
  }

  function drawBubble(x, y, rad, cell) {
    ctx.fillStyle = cell.fam.color;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#0F172A'; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(cell.word, x, y);
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);
    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.25; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'; ctx.fillRect(LEFT_WALL, 68, RIGHT_WALL - LEFT_WALL, 420);
    ctx.strokeStyle = '#818CF8'; ctx.lineWidth = 3; ctx.strokeRect(LEFT_WALL, 68, RIGHT_WALL - LEFT_WALL, 420);

    for (let r = 0; r < state.grid.length; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (!state.grid[r][c]) continue;
        const pos = cellPos(r, c);
        drawBubble(pos.x, pos.y, RAD - 2, state.grid[r][c]);
      }
    }
    if (!state.won) {
      drawAimLine();
      if (state.ammo) drawBubble(480, 472, 30, state.ammo);
      if (state.shot) drawBubble(state.shot.x, state.shot.y, 28, state.shot.bubble);
    }

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 62);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Match: "' + state.ammo.word + '"  [' + state.ammo.fam.label + ']   |   Score: ' + state.score + '   |   Left: ' + remainingCount(), 480, 38);
    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 492, 960, 48);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText(state.statusText, 480, 521);

    if (state.paused || state.won) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#818CF8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Launcher Paused' : 'Star Rocket Cleared!', 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click to deal a fresh board', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveFocus) {
    const prev = preserveFocus || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmStats').textContent = 'Score: ' + state.score + ' · Bubbles Left: ' + remainingCount();
    document.getElementById('calmTarget').textContent = state.won ? 'Board Cleared!' : 'Click a "' + state.ammo.fam.label + '" bubble matching "' + state.ammo.word + '"!';
    document.getElementById('calmFeedback').textContent = state.statusText;
    const gridEl = document.getElementById('calmGrid');
    gridEl.innerHTML = '';
    state.grid.forEach(function (row, r) {
      row.forEach(function (cell, c) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-bub' + (cell ? '' : ' popped');
        btn.dataset.focusKey = 'cb-' + r + '-' + c;
        if (cell) {
          btn.style.backgroundColor = cell.fam.color;
          btn.textContent = cell.word;
          btn.addEventListener('click', function () { resolveBubbleHit(r, c, state.ammo.fam); });
        } else { btn.disabled = true; }
        gridEl.appendChild(btn);
      });
    });
    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target && !target.disabled) target.focus();
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (!state.paused && !state.calm && !state.won) updateShot(dt);
    if (!state.calm) drawCanvas();
    requestAnimationFrame(tick);
  }

  canvas.addEventListener('mousemove', function (e) {
    const rect = canvas.getBoundingClientRect();
    const ang = Math.atan2(((e.clientY - rect.top) / rect.height) * 540 - 472, ((e.clientX - rect.left) / rect.width) * 960 - 480);
    if (ang <= -0.25 && ang >= -Math.PI + 0.25) state.aimAngle = ang;
  });
  canvas.addEventListener('click', function (e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const y = ((e.clientY - rect.top) / rect.height) * 540;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = state.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.action === 'resume') togglePause();
        else if (r.action === 'restart') { state.seed += 1; buildBoard(); }
        return;
      }
    }
    fireShot();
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
  document.getElementById('roundBtn').addEventListener('click', function () {
    state.roundIdx = (state.roundIdx + 1) % ROUNDS.length;
    this.textContent = 'Switch Round (' + (state.roundIdx + 1) + '/2)';
    state.seed += 1; buildBoard();
  });
  document.getElementById('sfxBtn').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    this.textContent = state.sound ? 'Sound: ON' : 'Sound: OFF';
  });
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; buildBoard(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (e.key === 'ArrowLeft') state.aimAngle = Math.max(-Math.PI + 0.25, state.aimAngle - 0.08);
    else if (e.key === 'ArrowRight') state.aimAngle = Math.min(-0.25, state.aimAngle + 0.08);
    else if (e.key === ' ' && !state.calm) { e.preventDefault(); fireShot(); }
  });
  buildBoard();
  requestAnimationFrame(tick);
})();
