(function () {
  'use strict';

  const DATA = window.SUNNY_LASSO_DATA;
  const RENDER = window.SUNNY_LASSO_RENDER;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 720, SUNNY_X = 640, SUNNY_Y = 555;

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
    stage: 1, stepIdx: 0, hearts: 4, score: 0, status: 'playing',
    prompt: '', step: null,
    aim: { x: 640, y: 270 },
    rope: { active: false, x: SUNNY_X, y: SUNNY_Y, tx: 640, ty: 270, progress: 0, targetCarrier: null },
    boss: { x: 640, y: 190, dir: 1, hp: 5, maxHp: 5, hitTimer: 0 },
    carriers: [], obstacles: [], particles: [], popups: [],
    commsMood: 'commsIdle', commsText: 'Aim Sunny\'s Golden Lasso and click to whip & reel in!',
    hitRegions: [], lastTs: 0
  };

  function setComms(mood, text) {
    state.commsMood = mood;
    state.commsText = text;
    document.getElementById('calmGuideImg').src = DATA.ART_PATHS[mood] || DATA.ART_PATHS.commsIdle;
    DATA.sfx.comms();
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < (count || 16); i += 1) {
      const a = state.rng() * Math.PI * 2;
      const spd = 70 + state.rng() * 195;
      state.particles.push({ x: x, y: y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 4 + state.rng() * 4, life: 0.9, color: color });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x: x, y: y, text: text, color: color || '#4ADE80', life: 1.1 });
  }

  function setupRound() {
    const list = DATA.STAGE_LISTS[state.stage];
    const item = list[state.stepIdx % list.length];
    state.step = item;
    state.prompt = item.prompt;
    const choices = DATA.shuffle(
      [{ label: item.ok, match: true }].concat(item.bad.map(function (b) { return { label: b, match: false }; })),
      state.rng
    );
    const cols = [265, 640, 1015];
    const ys = state.stage === 3 ? [355, 415, 355] : [250, 215, 250];
    state.carriers = choices.map(function (ch, idx) {
      return { label: ch.label, match: ch.match, x: cols[idx], y: ys[idx], baseY: ys[idx], vx: (idx === 1 ? 34 : -34), cleared: false };
    });
    renderCalm();
  }

  function startStage(num) {
    state.stage = num;
    state.stepIdx = 0;
    state.hearts = 4;
    state.status = 'playing';
    state.rope.active = false;
    state.boss = { x: 640, y: 190, dir: 1, hp: 5, maxHp: 5, hitTimer: 0 };
    state.obstacles = num === 2 ? [
      { x: 260, y: 405, vx: 170 },
      { x: 1020, y: 435, vx: -170 }
    ] : [];
    setupRound();
    setComms('commsIdle', num === 3 ? 'Dusty Twister whirled in! Lasso the right Math Crate!' : 'Stage ' + num + ': Aim and whip Sunny\'s Lasso to reel in answers!');
  }

  function startNewGame() {
    state.rng = DATA.createRng(state.seed);
    state.score = 0;
    startStage(1);
  }

  function throwLasso(tx, ty, directCarrier) {
    if (state.status !== 'playing' || state.paused || state.rope.active) return;
    DATA.sfx.whip();
    state.rope = { active: true, x: SUNNY_X, y: SUNNY_Y, tx: tx, ty: ty, progress: 0, targetCarrier: directCarrier || null };
  }

  function resolveChoice(c, isClickOrCalm) {
    if (state.status !== 'playing' || state.paused || c.cleared) return;
    if (isClickOrCalm && !state.calm && !state.rope.active) {
      state.aim.x = c.x; state.aim.y = c.y;
      throwLasso(c.x, c.y, c);
      return;
    }
    if (!c.match) {
      c.cleared = true;
      state.hearts = Math.max(0, state.hearts - 1);
      DATA.sfx.miss();
      popup(c.x, c.y - 30, 'CHECK MATH!', '#FB7185');
      setComms('commsEncourage', '"' + c.label + '" isn\'t right — ' + state.step.tip);
      if (state.hearts <= 0) state.status = 'lost';
      renderCalm();
      return;
    }

    c.cleared = true;
    state.score += 120;
    popup(c.x, c.y - 35, '+120 ROUNDUP!', '#4ADE80');
    burst(c.x, c.y, '#FDE047', 20);
    if (state.stage === 3) {
      state.boss.hp = Math.max(0, state.boss.hp - 1);
      state.boss.hitTimer = 0.65;
      DATA.sfx.hit();
      burst(state.boss.x, state.boss.y, '#FB923C', 24);
      setComms('commsCelebrate', 'Yeehaw! Bullseye lasso hit! ' + state.step.tip);
    } else {
      DATA.sfx.reel();
      setComms('commsCelebrate', 'Nice roundup! ' + state.step.tip);
    }

    state.stepIdx += 1;
    const total = DATA.STAGE_LISTS[state.stage].length;
    if (state.stage === 3 && state.boss.hp <= 0) {
      state.status = 'won';
      DATA.sfx.win();
      burst(state.boss.x, state.boss.y, '#FDE047', 40);
      setComms('commsCelebrate', 'Frontier champions! Dusty Twister calmed into sunshine!');
    } else if (state.stepIdx >= total) {
      startStage(state.stage + 1);
      return;
    } else {
      setupRound();
    }
    renderCalm();
  }

  function stepSimulation(dt) {
    if (keys['arrowleft'] || keys['a']) state.aim.x = Math.max(120, state.aim.x - 560 * dt);
    if (keys['arrowright'] || keys['d']) state.aim.x = Math.min(1160, state.aim.x + 560 * dt);
    if (keys['arrowup'] || keys['w']) state.aim.y = Math.max(150, state.aim.y - 440 * dt);
    if (keys['arrowdown'] || keys['s']) state.aim.y = Math.min(480, state.aim.y + 440 * dt);

    state.carriers.forEach(function (c, i) {
      if (c.cleared) return;
      c.x += c.vx * dt;
      if (c.x < 160 || c.x > 1120) c.vx = -c.vx;
      c.y = c.baseY + Math.sin(performance.now() * 0.003 + i) * 14;
    });

    state.obstacles.forEach(function (ob) {
      ob.x += ob.vx * dt;
      if (ob.x < 100 || ob.x > 1180) ob.vx = -ob.vx;
    });

    if (state.rope.active) {
      state.rope.progress += dt * 4.8;
      const t = Math.min(1, state.rope.progress);
      state.rope.x = SUNNY_X + (state.rope.tx - SUNNY_X) * t;
      state.rope.y = SUNNY_Y + (state.rope.ty - SUNNY_Y) * t;

      // Check tumbleweed block unless targeting a crate via direct click
      let blocked = false;
      if (!state.rope.targetCarrier) {
        state.obstacles.forEach(function (ob) {
          if (Math.hypot(ob.x - state.rope.x, ob.y - state.rope.y) < 48) blocked = true;
        });
      }
      if (blocked) {
        state.rope.active = false;
        DATA.sfx.miss();
        popup(state.rope.x, state.rope.y - 24, 'TUMBLEWEED!', '#FDBA74');
      } else if (t >= 1) {
        state.rope.active = false;
        let hit = state.rope.targetCarrier;
        if (!hit) {
          let bestD = 98;
          state.carriers.forEach(function (c) {
            if (c.cleared) return;
            const d = Math.hypot(c.x - state.rope.x, c.y - state.rope.y);
            if (d < bestD) { bestD = d; hit = c; }
          });
        }
        if (hit && !hit.cleared) resolveChoice(hit, false);
        else popup(state.rope.x, state.rope.y - 20, 'SWISH!', '#FDE047');
      }
    }

    if (state.stage === 3) {
      state.boss.x += state.boss.dir * 125 * dt;
      if (state.boss.x < 240 || state.boss.x > 1040) state.boss.dir = -state.boss.dir;
      if (state.boss.hitTimer > 0) state.boss.hitTimer = Math.max(0, state.boss.hitTimer - dt);
    }

    state.particles = state.particles.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.3; return p.life > 0; });
    state.popups = state.popups.filter(function (p) { p.y -= 36 * dt; p.life -= dt; return p.life > 0; });
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmStats').textContent = 'Stage ' + state.stage + ' / 3 · Badges: ' + state.hearts + ' · Score: ' + state.score;
    document.getElementById('calmPrompt').textContent = state.status === 'playing' ? state.prompt : (state.status === 'won' ? 'Canyon Math Champions! Score: ' + state.score : 'Badges Recharging — Retry Stage ' + state.stage);
    document.getElementById('calmFeedback').textContent = state.commsText;
    const grid = document.getElementById('calmGrid');
    grid.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'calm-card'; b.dataset.focusKey = 'calm-reset';
      b.textContent = state.status === 'won' ? 'Start New Roundup' : 'Retry Stage ' + state.stage;
      b.addEventListener('click', function () {
        if (state.status === 'won') { state.seed += 1; startNewGame(); }
        else startStage(state.stage);
      });
      grid.appendChild(b); return;
    }
    state.carriers.forEach(function (c, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'calm-card'; b.dataset.focusKey = 'cc-' + idx;
      b.disabled = c.cleared;
      b.textContent = '[' + (idx + 1) + '] ' + c.label;
      b.addEventListener('click', function () { resolveChoice(c, true); });
      grid.appendChild(b);
    });
    if (state.calm && prev) {
      const t = document.querySelector('[data-focus-key="' + prev + '"]');
      if (t) t.focus();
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
    if (state.paused) return;
    const r = canvas.getBoundingClientRect();
    state.aim.x = Math.max(110, Math.min(1170, ((e.clientX - r.left) / r.width) * W));
    state.aim.y = Math.max(140, Math.min(480, ((e.clientY - r.top) / r.height) * H));
  });

  canvas.addEventListener('click', function (e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const hr = state.hitRegions[i];
      if (x >= hr.x && x <= hr.x + hr.w && y >= hr.y && y <= hr.y + hr.h) {
        if (hr.action === 'resume') togglePause();
        else if (hr.action === 'newgame') { state.seed += 1; startNewGame(); }
        else if (hr.action === 'retrystage') startStage(state.stage);
        else if (hr.action === 'pick' && state.carriers[hr.idx]) resolveChoice(state.carriers[hr.idx], true);
        return;
      }
    }
    throwLasso(x, y, null);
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
  document.getElementById('stageBtn').addEventListener('click', function () {
    if (state.status === 'lost') startStage(state.stage);
    else startStage((state.stage % 3) + 1);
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
    else if (k === ' ' && !state.calm) { e.preventDefault(); throwLasso(state.aim.x, state.aim.y, null); }
    else if (!state.paused && k >= '1' && k <= '3') {
      const idx = parseInt(k, 10) - 1;
      if (state.carriers[idx]) resolveChoice(state.carriers[idx], true);
    }
  });
  document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  startNewGame();
  requestAnimationFrame(tick);
})();
