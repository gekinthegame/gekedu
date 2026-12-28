(function () {
  'use strict';

  const WAVES = [
    {
      rule: 'Wave 1: Zap ONLY HARDWARE orbs!',
      ok: ['Keyboard', 'Microphone', 'Monitor Screen', 'Touchpad'],
      bad: ['Drawing App', 'Browser Tab', 'Music Program', 'Game Software'],
      tip: 'Hardware parts are physical objects you can touch; apps are software.'
    },
    {
      rule: 'Wave 2: Zap ONLY SOFTWARE orbs!',
      ok: ['Writing App', 'Puzzle Game', 'Photo Editor', 'Web Browser'],
      bad: ['USB Cable', 'Power Plug', 'Speaker Box', 'Mouse Clicker'],
      tip: 'Software consists of programs and code instructions.'
    },
    {
      rule: 'Wave 3: Zap ONLY SAFE ONLINE habits!',
      ok: ['Ask Parent First', 'Practice: blue-otter-42', 'Log Out After Use', 'Keep Address Private'],
      bad: ['Share Home Street', 'Click Odd Pop-Up', 'Use 1234 Passcode', 'Open Stranger Link'],
      tip: 'Practice passcodes stay private and odd pop-ups always go to a trusted adult.'
    },
    {
      rule: 'Wave 4: Zap ONLY CODE & LOOP blocks!',
      ok: ['REPEAT 3 Times', 'IF Wall -> Turn', 'Fix Code Bug', 'Start Program Flag'],
      bad: ['Snack Break', 'Plastic Cup', 'Paper Pencil', 'Wooden Desk'],
      tip: 'Loops, conditionals, start flags, and debugging belong to programming!'
    }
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
    return Number.isFinite(n) && n > 0 ? n : 204;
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
  const PATH = [
    { x: 90, y: 170 }, { x: 310, y: 170 }, { x: 310, y: 375 },
    { x: 635, y: 375 }, { x: 635, y: 170 }, { x: 870, y: 170 }
  ];
  const TOWERS = [
    { x: 210, y: 270, on: false, cool: 0 },
    { x: 472, y: 265, on: false, cool: 0 },
    { x: 750, y: 275, on: false, cool: 0 }
  ];
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    waveIdx: 0, queue: [], activeOrbs: [], calmBatch: [], shields: 4, score: 0,
    status: 'playing', banner: 'Zap matching Data Orbs! Toggle Filter Towers to auto-zap.',
    spawnTimer: 0.4, zapLine: null, hitRegions: [], lastTs: 0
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

  function buildWaveQueue() {
    const w = WAVES[state.waveIdx];
    const items = shuffle(
      w.ok.map(function (t) { return { label: t, match: true }; })
        .concat(w.bad.map(function (t) { return { label: t, match: false }; })),
      state.rng
    );
    state.queue = items;
    state.activeOrbs = [];
    state.spawnTimer = 0.25;
    dealCalmBatch();
  }

  function dealCalmBatch() {
    state.calmBatch = state.queue.slice(0, 3);
    renderCalm();
  }

  function startDefense() {
    state.rng = createRng(state.seed);
    state.waveIdx = 0; state.shields = 4; state.score = 0; state.status = 'playing';
    TOWERS.forEach(function (t) { t.on = false; t.cool = 0; });
    buildWaveQueue();
    state.banner = WAVES[0].rule;
  }

  function advanceIfWaveDone() {
    if (state.status !== 'playing') return;
    if (state.queue.length === 0 && state.activeOrbs.length === 0) {
      state.waveIdx += 1;
      if (state.waveIdx >= WAVES.length) {
        state.status = 'won'; beep(980, 0.25, 'triangle');
        state.banner = 'Firewall Complete! All 4 Computer Science waves defended!';
      } else {
        beep(880, 0.18, 'triangle');
        buildWaveQueue();
        state.banner = WAVES[state.waveIdx].rule;
      }
      renderCalm();
    }
  }

  function posAlongPath(dist) {
    let rem = dist;
    for (let i = 0; i < PATH.length - 1; i += 1) {
      const a = PATH[i], b = PATH[i + 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (rem <= seg) {
        const t = rem / seg;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      rem -= seg;
    }
    return null;
  }

  function zapOrb(orb, fromX, fromY) {
    const w = WAVES[state.waveIdx];
    state.activeOrbs = state.activeOrbs.filter(function (o) { return o !== orb; });
    if (fromX !== undefined) state.zapLine = { x1: fromX, y1: fromY, x2: orb.x, y2: orb.y, life: 0.18 };
    if (orb.match) {
      state.score += 100;
      beep(800, 0.14, 'sine');
      state.banner = 'Zapped "' + orb.label + '" (+100)!';
    } else {
      state.shields = Math.max(0, state.shields - 1);
      beep(240, 0.14, 'sawtooth');
      state.banner = 'Oops — "' + orb.label + '" stays safe! ' + w.tip;
      if (state.shields <= 0) state.status = 'lost';
    }
    advanceIfWaveDone();
  }

  function resolveCalmOrb(idx) {
    if (state.status !== 'playing' || state.paused || idx >= state.calmBatch.length) return;
    const item = state.calmBatch[idx];
    const w = WAVES[state.waveIdx];
    state.queue = state.queue.filter(function (q) { return q !== item; });
    if (item.match) {
      state.score += 100; beep(800, 0.14, 'sine');
      state.banner = 'Filtered "' + item.label + '" (+100)!';
    } else {
      state.shields = Math.max(0, state.shields - 1); beep(240, 0.14, 'sawtooth');
      state.banner = '"' + item.label + '" does not match! ' + w.tip;
      if (state.shields <= 0) state.status = 'lost';
    }
    if (state.queue.length === 0) advanceIfWaveDone();
    else dealCalmBatch();
  }

  function passCalmBatch() {
    if (state.status !== 'playing' || state.paused) return;
    const missedMatch = state.calmBatch.find(function (x) { return x.match; });
    if (missedMatch) {
      state.shields = Math.max(0, state.shields - 1); beep(240, 0.14, 'sawtooth');
      state.banner = 'Wait! "' + missedMatch.label + '" matched the filter — zap it first!';
      if (state.shields <= 0) state.status = 'lost';
      renderCalm('passBtn');
      return;
    }
    state.queue.splice(0, state.calmBatch.length);
    beep(620, 0.1, 'triangle');
    state.banner = 'All clear — non-matching orbs safely passed!';
    if (state.queue.length === 0) advanceIfWaveDone();
    else dealCalmBatch();
  }

  function stepArcade(dt) {
    if (state.zapLine) { state.zapLine.life -= dt; if (state.zapLine.life <= 0) state.zapLine = null; }
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.queue.length > 0) {
      const next = state.queue.shift();
      state.activeOrbs.push({ label: next.label, match: next.match, dist: 0, x: PATH[0].x, y: PATH[0].y });
      state.spawnTimer = 2.4;
    }

    const surviving = [];
    state.activeOrbs.forEach(function (orb) {
      orb.dist += 68 * dt;
      const pt = posAlongPath(orb.dist);
      if (!pt) {
        if (orb.match) {
          state.shields = Math.max(0, state.shields - 1); beep(240, 0.14, 'sawtooth');
          state.banner = 'Matching "' + orb.label + '" slipped past core! Shield -1.';
          if (state.shields <= 0) state.status = 'lost';
        } else {
          state.score += 25;
        }
        return;
      }
      orb.x = pt.x; orb.y = pt.y;
      surviving.push(orb);
    });
    state.activeOrbs = surviving;

    TOWERS.forEach(function (tw) {
      if (tw.cool > 0) tw.cool -= dt;
      if (!tw.on || tw.cool > 0) return;
      const target = state.activeOrbs.find(function (o) { return o.match && Math.hypot(o.x - tw.x, o.y - tw.y) < 125; });
      if (target) { tw.cool = 1.4; zapOrb(target, tw.x, tw.y); }
    });
    advanceIfWaveDone();
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);
    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.25; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 42; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); PATH.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.stroke();
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4; ctx.stroke();

    TOWERS.forEach(function (tw, idx) {
      ctx.fillStyle = tw.on ? '#14532D' : '#1E293B';
      ctx.strokeStyle = tw.on ? '#4ADE80' : '#FBBF24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(tw.x - 42, tw.y - 26, 84, 52, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Filter ' + (idx + 1), tw.x, tw.y - 3);
      ctx.fillStyle = tw.on ? '#86EFAC' : '#FDE047';
      ctx.fillText(tw.on ? 'AUTO ON' : 'TAP TO ARM', tw.x, tw.y + 14);
      state.hitRegions.push({ x: tw.x - 42, y: tw.y - 26, w: 84, h: 52, action: 'tower-' + idx });
    });

    state.activeOrbs.forEach(function (orb, idx) {
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(orb.x - 66, orb.y - 24, 132, 48, 22); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(orb.label, orb.x, orb.y + 4);
      state.hitRegions.push({ x: orb.x - 66, y: orb.y - 24, w: 132, h: 48, action: 'orb-' + idx });
    });

    if (state.zapLine) {
      ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(state.zapLine.x1, state.zapLine.y1); ctx.lineTo(state.zapLine.x2, state.zapLine.y2); ctx.stroke();
    }

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 74);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(WAVES[Math.min(state.waveIdx, 3)].rule, 480, 32);
    ctx.fillStyle = '#7DD3FC'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText('Wave ' + Math.min(state.waveIdx + 1, 4) + '/4   |   Shields: ' + state.shields + '   |   Score: ' + state.score, 480, 58);
    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 490, 960, 50);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText(state.banner, 480, 520);

    if (state.paused || state.status !== 'playing') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      const title = state.paused ? 'Firewall Paused' : (state.status === 'won' ? 'Station Defended!' : 'Shields Depleted');
      ctx.fillText(title, 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click anywhere to start new defense', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmStats').textContent = 'Wave ' + Math.min(state.waveIdx + 1, 4) + ' / 4 · Shields: ' + state.shields + ' · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.status === 'playing' ? WAVES[Math.min(state.waveIdx, 3)].rule : 'Defense Complete!';
    document.getElementById('calmFeedback').textContent = state.banner;
    const orbsEl = document.getElementById('calmOrbs');
    orbsEl.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orb-card'; b.textContent = 'Play New Defense';
      b.addEventListener('click', function () { state.seed += 1; startDefense(); });
      orbsEl.appendChild(b); return;
    }
    state.calmBatch.forEach(function (it, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'orb-card'; b.dataset.focusKey = 'corb-' + idx;
      b.textContent = '[' + (idx + 1) + '] Zap: ' + it.label;
      b.addEventListener('click', function () { resolveCalmOrb(idx); });
      orbsEl.appendChild(b);
    });
    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target) target.focus();
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (!state.paused && !state.calm && state.status === 'playing') stepArcade(dt);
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
        else if (r.action === 'restart') { state.seed += 1; startDefense(); }
        else if (r.action.indexOf('orb-') === 0) zapOrb(state.activeOrbs[parseInt(r.action.slice(4), 10)], 480, 480);
        else if (r.action.indexOf('tower-') === 0) {
          const t = TOWERS[parseInt(r.action.slice(6), 10)]; t.on = !t.on; beep(540, 0.08, 'triangle');
        }
        return;
      }
    }
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
  }
  document.getElementById('passBtn').addEventListener('click', passCalmBatch);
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
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startDefense(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (state.calm && (k === '1' || k === '2' || k === '3')) resolveCalmOrb(parseInt(k, 10) - 1);
    else if (state.calm && k === '0') passCalmBatch();
  });

  startDefense();
  requestAnimationFrame(tick);
})();
