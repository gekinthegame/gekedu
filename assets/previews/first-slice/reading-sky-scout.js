(function () {
  'use strict';

  const DATA = window.SKY_SCOUT_DATA;
  const RENDER = window.SKY_SCOUT_RENDER;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 720;

  function syncDpi() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', syncDpi);
  syncDpi();

  const arts = {};
  Object.keys(DATA.ART_PATHS).forEach(function (k) {
    const im = new Image();
    im.src = DATA.ART_PATHS[k];
    arts[k] = im;
  });

  const keys = {};
  const state = {
    seed: DATA.readSeed(), rng: null, calm: false, paused: false,
    wave: 1, stepIdx: 0, shields: 4, score: 0, status: 'playing',
    missionPrompt: '', step: null,
    drone: { x: 260, y: 400, vx: 0, vy: 0, tx: null, ty: null },
    dock: { x: 1110, y: 555 },
    boss: { x: 640, y: 190, dir: 1, hp: 6, maxHp: 6, flash: 0, tilt: 0 },
    pods: [], carrying: null, particles: [], popups: [],
    pulseTimer: 0, commsMood: 'noraIdle', commsText: 'Fly to matching pods and press Space or Click!',
    hitRegions: [], lastTs: 0
  };

  function setComms(mood, text) {
    state.commsMood = mood;
    state.commsText = text;
    DATA.sfx.comms();
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < (count || 14); i += 1) {
      const ang = state.rng() * Math.PI * 2;
      const spd = 60 + state.rng() * 190;
      state.particles.push({ x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 4 + state.rng() * 4, life: 0.9, color: color });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x: x, y: y, text: text, color: color || '#4ADE80', life: 1.1 });
  }

  function spawnPodsFromStep(okList, badList, yBase) {
    const items = DATA.shuffle(
      okList.map(function (w) { return { word: w, match: true }; })
        .concat(badList.map(function (w) { return { word: w, match: false }; })),
      state.rng
    );
    const cols = items.length <= 3 ? [320, 640, 960] : items.length <= 4 ? [240, 480, 720, 960] : [200, 420, 640, 860, 1080, 320];
    state.pods = items.map(function (it, i) {
      const rowY = yBase + (i >= 3 && items.length > 4 ? 145 : (i % 2) * 85);
      const px = items.length === 6 ? (i < 3 ? 280 + i * 320 : 280 + (i - 3) * 320) : cols[i];
      return { word: it.word, match: it.match, x: px, y: rowY, vx: (state.rng() - 0.5) * 44, vy: (state.rng() - 0.5) * 24, bob: state.rng() * 6, cleared: false };
    });
  }

  function setupSubStep() {
    state.carrying = null;
    if (state.wave === 1) {
      const s = DATA.WAVE1_STEPS[state.stepIdx];
      state.step = s; state.missionPrompt = s.prompt;
      spawnPodsFromStep(s.ok, s.bad, 190);
    } else if (state.wave === 2) {
      const s = DATA.WAVE2_STEPS[state.stepIdx];
      state.step = s; state.missionPrompt = s.prompt;
      spawnPodsFromStep(s.ok, s.bad, 210);
    } else if (state.wave === 3) {
      const s = DATA.WAVE3_STEPS[state.stepIdx];
      state.step = s; state.missionPrompt = s.prompt;
      spawnPodsFromStep(s.ok, s.bad, 195);
    } else {
      const v = DATA.BOSS_VOLLEYS[state.stepIdx % DATA.BOSS_VOLLEYS.length];
      state.step = v; state.missionPrompt = 'BOSS: ' + v.prompt;
      spawnPodsFromStep([v.ok], v.bad, 340);
    }
    renderCalm();
  }

  function startWave(waveNum) {
    state.wave = waveNum;
    state.stepIdx = 0;
    state.shields = 4;
    state.status = 'playing';
    state.boss.hp = state.boss.maxHp = 6;
    state.boss.flash = 0;
    state.drone = { x: 260, y: 450, vx: 0, vy: 0, tx: null, ty: null };
    setupSubStep();
    const intro = waveNum === 4 ? 'BOSS ALERT! Deflect the matching Word Orb back into the Zeppelin!' : 'Wave ' + waveNum + ' ready! Use Tractor Beam or Pulse Beam on matching pods!';
    setComms('noraIdle', intro);
  }

  function startNewGame() {
    state.rng = DATA.createRng(state.seed);
    state.score = 0;
    startWave(1);
  }

  function advanceAfterGoal() {
    const counts = { 1: DATA.WAVE1_STEPS.length, 2: DATA.WAVE2_STEPS.length, 3: DATA.WAVE3_STEPS.length, 4: DATA.BOSS_VOLLEYS.length };
    if (state.wave < 4) {
      const okLeft = state.pods.some(function (p) { return p.match && !p.cleared; });
      if (okLeft) return;
      state.stepIdx += 1;
      if (state.stepIdx >= counts[state.wave]) startWave(state.wave + 1);
      else setupSubStep();
    } else {
      if (state.boss.hp <= 0) {
        state.status = 'won'; DATA.sfx.win();
        burst(state.boss.x, state.boss.y, '#FDE047', 40);
        setComms('noraCelebrate', 'Zeppelin scrambled no more! You rescued Sky-Harbor!');
      } else {
        state.stepIdx += 1;
        setupSubStep();
      }
    }
  }

  function resolvePodChoice(pod, isCalmAction) {
    if (state.status !== 'playing' || state.paused || pod.cleared) return;
    if (!pod.match) {
      state.shields = Math.max(0, state.shields - 1);
      DATA.sfx.wrong();
      popup(pod.x, pod.y - 24, 'TRY AGAIN', '#FB7185');
      setComms('noraEncourage', '"' + pod.word + '" does not match! ' + state.step.tip);
      if (state.shields <= 0) state.status = 'lost';
      renderCalm();
      return;
    }

    if (state.wave <= 2 && !isCalmAction && !state.carrying) {
      state.carrying = pod;
      DATA.sfx.grab();
      setComms('noraIdle', 'Got "' + pod.word + '"! Fly to the Vault Dock (bottom right) to deliver!');
      return;
    }

    pod.cleared = true;
    state.pods = state.pods.filter(function (p) { return !p.cleared; });
    if (state.wave === 4) {
      state.boss.hp = Math.max(0, state.boss.hp - 1);
      state.boss.flash = 0.25;
      DATA.sfx.deflect(); DATA.sfx.bossHit();
      burst(state.boss.x, state.boss.y, '#F472B6', 24);
      popup(state.boss.x, state.boss.y + 40, 'SHIELD HIT! +200', '#FDE047');
      state.score += 200;
      setComms('noraCelebrate', 'Direct deflect! "' + pod.word + '" cracked a Zeppelin shield!');
    } else {
      const pts = state.wave === 2 ? 150 : 120;
      state.score += pts;
      DATA.sfx.drop();
      burst(pod.x, pod.y, '#4ADE80', 18);
      const label = state.wave === 2 ? state.step.result.toUpperCase() + '!' : '+' + pts + '!';
      popup(pod.x, pod.y - 20, label, '#4ADE80');
      setComms('noraCelebrate', state.wave === 2 ? state.step.tip : 'Nice rescue! "' + pod.word + '" cleared!');
    }
    advanceAfterGoal();
    renderCalm();
  }

  function triggerArcadeAction() {
    if (state.paused || state.status !== 'playing' || state.calm) return;
    if (state.carrying) {
      if (Math.hypot(state.drone.x - state.dock.x, state.drone.y - state.dock.y) < 145) {
        const pod = state.carrying;
        state.carrying = null;
        pod.cleared = true;
        state.pods = state.pods.filter(function (p) { return !p.cleared; });
        state.score += 150;
        DATA.sfx.drop();
        burst(state.dock.x, state.dock.y, '#4ADE80', 22);
        popup(state.dock.x, state.dock.y - 50, state.wave === 2 ? state.step.result.toUpperCase() + '!' : 'DELIVERED +150', '#4ADE80');
        setComms('noraCelebrate', state.wave === 2 ? state.step.tip : 'Delivered "' + pod.word + '" to Vault Dock!');
        advanceAfterGoal();
      } else {
        setComms('noraIdle', 'Fly closer to the Vault Dock circle (bottom right) to drop "' + state.carrying.word + '"!');
      }
      return;
    }

    state.pulseTimer = 0.35;
    if (state.wave >= 3) DATA.sfx.zap();
    let closest = null;
    let bestD = 155;
    state.pods.forEach(function (pod) {
      const d = Math.hypot(pod.x - state.drone.x, pod.y - state.drone.y);
      if (d < bestD) { bestD = d; closest = pod; }
    });
    if (closest) resolvePodChoice(closest, state.wave >= 3);
  }

  function stepSimulation(dt) {
    const dr = state.drone;
    let ax = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    let ay = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    if (ax !== 0 || ay !== 0) {
      dr.tx = null; dr.ty = null;
      dr.vx = ax * 460; dr.vy = ay * 420;
    } else if (dr.tx !== null) {
      const dx = dr.tx - dr.x, dy = dr.ty - dr.y;
      dr.vx = dx * 5.2; dr.vy = dy * 5.2;
    } else {
      dr.vx *= 0.85; dr.vy *= 0.85;
    }
    dr.x = Math.max(70, Math.min(1210, dr.x + dr.vx * dt));
    dr.y = Math.max(120, Math.min(640, dr.y + dr.vy * dt));
    if (state.carrying) { state.carrying.x = dr.x; state.carrying.y = dr.y + 72; }

    state.pods.forEach(function (pod) {
      if (pod === state.carrying) return;
      pod.bob += dt * 3;
      pod.x += pod.vx * dt; pod.y += pod.vy * dt;
      if (pod.x < 110 || pod.x > 1170) pod.vx = -pod.vx;
      if (pod.y < 150 || pod.y > 495) pod.vy = -pod.vy;
    });

    if (state.wave === 4) {
      state.boss.x += state.boss.dir * 115 * dt;
      if (state.boss.x < 240 || state.boss.x > 1040) state.boss.dir = -state.boss.dir;
      state.boss.tilt = state.boss.dir * 0.04;
      if (state.boss.flash > 0) state.boss.flash = Math.max(0, state.boss.flash - dt);
    }
    if (state.pulseTimer > 0) state.pulseTimer = Math.max(0, state.pulseTimer - dt);

    state.particles = state.particles.filter(function (pt) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt * 1.3;
      return pt.life > 0;
    });
    state.popups = state.popups.filter(function (p) { p.y -= 36 * dt; p.life -= dt; return p.life > 0; });
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmStats').textContent = 'Wave ' + state.wave + ' / 4 · Shields: ' + state.shields + ' · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.status === 'playing' ? state.missionPrompt : (state.status === 'won' ? 'Victory! Sky-Harbor Rescued!' : 'Shields Recharging — Retry Wave');
    document.getElementById('calmFeedback').textContent = state.commsText;
    const grid = document.getElementById('calmPods');
    grid.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'calm-pod'; b.dataset.focusKey = 'calm-reset';
      b.textContent = state.status === 'won' ? 'Play New Sky-Scout Mission' : 'Retry Wave ' + state.wave;
      b.addEventListener('click', function () {
        if (state.status === 'won') { state.seed += 1; startNewGame(); }
        else startWave(state.wave);
      });
      grid.appendChild(b); return;
    }
    state.pods.forEach(function (pod, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'calm-pod'; b.dataset.focusKey = 'cp-' + idx;
      b.textContent = '[' + (idx + 1) + '] ' + pod.word;
      b.addEventListener('click', function () { resolvePodChoice(pod, true); });
      grid.appendChild(b);
    });
    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target) target.focus();
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.04, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (!state.paused && !state.calm && state.status === 'playing') stepSimulation(dt);
    if (!state.calm) RENDER.renderFrame(ctx, arts, state, ts);
    requestAnimationFrame(tick);
  }

  canvas.addEventListener('mousemove', function (e) {
    const r = canvas.getBoundingClientRect();
    state.drone.tx = ((e.clientX - r.left) / r.width) * W;
    state.drone.ty = ((e.clientY - r.top) / r.height) * H;
  });

  canvas.addEventListener('click', function (e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const hr = state.hitRegions[i];
      if (x >= hr.x && x <= hr.x + hr.w && y >= hr.y && y <= hr.y + hr.h) {
        if (hr.action === 'resume') togglePause();
        else if (hr.action === 'newgame') { state.seed += 1; startNewGame(); }
        else if (hr.action === 'retrywave') startWave(state.wave);
        return;
      }
    }
    state.drone.tx = x; state.drone.ty = y;
    triggerArcadeAction();
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause (P)';
  }

  document.getElementById('calmBtn').addEventListener('click', function () {
    state.calm = !state.calm;
    document.getElementById('canvasFrame').classList.toggle('calm-active', state.calm);
    this.classList.toggle('bar-btn-calm-on', state.calm);
    this.setAttribute('aria-pressed', String(state.calm));
    this.textContent = state.calm ? 'Calm Mode: ON' : 'Calm Mode: OFF';
    renderCalm();
  });
  document.getElementById('waveBtn').addEventListener('click', function () {
    if (state.status === 'lost') startWave(state.wave);
    else startWave((state.wave % 4) + 1);
  });
  document.getElementById('sfxBtn').addEventListener('click', function () {
    DATA.sfx.enabled = !DATA.sfx.enabled;
    this.setAttribute('aria-pressed', String(DATA.sfx.enabled));
    this.textContent = DATA.sfx.enabled ? 'Sound: ON' : 'Sound: OFF';
  });
  document.getElementById('fullBtn').addEventListener('click', function () {
    const el = document.getElementById('canvasFrame');
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === 'p') togglePause();
    else if (k === ' ' && !state.calm) { e.preventDefault(); triggerArcadeAction(); }
    else if (state.calm && k >= '1' && k <= '6') {
      const idx = parseInt(k, 10) - 1;
      if (state.pods[idx]) resolvePodChoice(state.pods[idx], true);
    }
  });
  document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  startNewGame();
  requestAnimationFrame(tick);
})();
