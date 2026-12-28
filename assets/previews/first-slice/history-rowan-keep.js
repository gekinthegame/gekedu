(function () {
  'use strict';

  const DATA = window.ROWAN_KEEP_DATA;
  const RENDER = window.ROWAN_KEEP_RENDER;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = 1280, H = 720, FLOOR_Y = 565;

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
    stage: 1, stepIdx: 0, hearts: 4, score: 0, towerTiers: 0, status: 'playing',
    prompt: '', step: null,
    hero: { x: 520, y: FLOOR_Y, vx: 0, vy: 0, tx: null, onGround: true, facing: 1, walkAnim: 0, invuln: 0 },
    boss: { x: 640, y: 205, dir: 1, hp: 5, maxHp: 5, hitTimer: 0 },
    carriers: [], obstacles: [], particles: [], popups: [],
    beam: null, beamTimer: 0, commsMood: 'commsIdle', commsText: 'Hook the matching Crane Block onto the tower!',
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
      const spd = 70 + state.rng() * 190;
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
    const cols = [260, 620, 960];
    const ys = state.stage === 3 ? [350, 385, 350] : [265, 230, 265];
    state.carriers = choices.map(function (ch, idx) {
      return { label: ch.label, match: ch.match, x: cols[idx], y: ys[idx], baseY: ys[idx], vx: (idx % 2 === 0 ? 28 : -28), cleared: false };
    });
    renderCalm();
  }

  function startStage(num) {
    state.stage = num;
    state.stepIdx = 0;
    state.hearts = 4;
    state.status = 'playing';
    state.hero = { x: 520, y: FLOOR_Y, vx: 0, vy: 0, tx: null, onGround: true, facing: 1, walkAnim: 0, invuln: 0 };
    state.boss = { x: 640, y: 205, dir: 1, hp: 5, maxHp: 5, hitTimer: 0 };
    state.obstacles = num === 2 ? [
      { x: 240, y: 410, vx: 175 },
      { x: 960, y: 455, vx: -175 }
    ] : [];
    setupRound();
    setComms('commsIdle', num === 3 ? 'Breezy the Windmill-Keep is spinning! Hook matching lanterns!' : 'Stage ' + num + ': Leap to hook the right Crane Block!');
  }

  function startNewGame() {
    state.rng = DATA.createRng(state.seed);
    state.score = 0;
    state.towerTiers = 0;
    startStage(1);
  }

  function triggerLeap(targetX) {
    if (state.status !== 'playing' || state.paused) return;
    if (typeof targetX === 'number') state.hero.tx = targetX;
    if (state.hero.onGround || state.hero.y > 400) {
      state.hero.vy = -820;
      state.hero.onGround = false;
      DATA.sfx.leap();
      burst(state.hero.x, state.hero.y + 45, '#93C5FD', 7);
    }
  }

  function resolveChoice(c, isClickOrCalm) {
    if (state.status !== 'playing' || state.paused || c.cleared) return;
    if (isClickOrCalm && !state.calm) {
      state.hero.tx = c.x;
      state.hero.facing = c.x >= state.hero.x ? 1 : -1;
      triggerLeap(c.x);
    }
    if (!c.match) {
      c.cleared = true;
      state.hearts = Math.max(0, state.hearts - 1);
      DATA.sfx.miss();
      popup(c.x, c.y - 30, 'TRY AGAIN', '#FB7185');
      setComms('commsEncourage', '"' + c.label + '" isn\'t right — ' + state.step.tip);
      if (state.hearts <= 0) state.status = 'lost';
      renderCalm();
      return;
    }

    c.cleared = true;
    state.score += 120;
    popup(c.x, c.y - 35, '+120 TIER BUILT!', '#4ADE80');
    burst(c.x, c.y, '#FDE047', 20);
    if (state.stage < 3) {
      state.towerTiers += 1;
      DATA.sfx.stack();
      burst(1155, 592 - state.towerTiers * 30, '#F59E0B', 16);
      setComms('commsCelebrate', 'Huzzah! Stone block placed! ' + state.step.tip);
    } else {
      state.boss.hp = Math.max(0, state.boss.hp - 1);
      state.boss.hitTimer = 0.65;
      state.beam = { tx: state.boss.x, ty: state.boss.y };
      state.beamTimer = 0.28;
      DATA.sfx.beam();
      burst(state.boss.x, state.boss.y, '#93C5FD', 22);
      setComms('commsCelebrate', 'Steady sails! ' + state.step.tip);
    }

    state.stepIdx += 1;
    const total = DATA.STAGE_LISTS[state.stage].length;
    if (state.stage === 3 && state.boss.hp <= 0) {
      state.status = 'won';
      DATA.sfx.win();
      burst(state.boss.x, state.boss.y, '#FDE047', 40);
      setComms('commsCelebrate', 'Lanternkeep shines bright and Breezy is smiling!');
    } else if (state.stepIdx >= total) {
      startStage(state.stage + 1);
      return;
    } else {
      setupRound();
    }
    renderCalm();
  }

  function stepSimulation(dt) {
    const h = state.hero;
    let ax = 0;
    if (keys['arrowleft'] || keys['a']) ax -= 1;
    if (keys['arrowright'] || keys['d']) ax += 1;
    if (ax !== 0) {
      h.tx = null;
      h.vx = ax * 560;
      h.facing = ax > 0 ? 1 : -1;
    } else if (h.tx !== null) {
      const dx = h.tx - h.x;
      h.vx = Math.abs(dx) > 10 ? Math.max(-560, Math.min(560, dx * 6.5)) : 0;
      if (Math.abs(h.vx) > 20) h.facing = h.vx > 0 ? 1 : -1;
    } else {
      h.vx *= 0.82;
    }
    h.x = Math.max(70, Math.min(1180, h.x + h.vx * dt));
    h.walkAnim += dt * (Math.abs(h.vx) / 220);

    if (keys['arrowup'] || keys['w']) triggerLeap();
    h.vy += 1550 * dt;
    h.y += h.vy * dt;
    if (h.y >= FLOOR_Y) {
      h.y = FLOOR_Y;
      h.vy = 0;
      h.onGround = true;
    }
    if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);

    state.carriers.forEach(function (c, i) {
      if (c.cleared) return;
      c.x += c.vx * dt;
      if (c.x < 170 || c.x > 1030) c.vx = -c.vx;
      c.y = c.baseY + Math.sin(performance.now() * 0.003 + i) * 14;
      if (Math.hypot(c.x - h.x, c.y - h.y) < 78) resolveChoice(c, false);
    });

    state.obstacles.forEach(function (ob) {
      ob.x += ob.vx * dt;
      if (ob.x < 120 || ob.x > 1060) ob.vx = -ob.vx;
      if (h.invuln <= 0 && Math.hypot(ob.x - h.x, ob.y - h.y) < 60) {
        h.invuln = 1.3;
        h.vy = 240;
        DATA.sfx.miss();
        popup(h.x, h.y - 60, 'WIND GUST!', '#93C5FD');
      }
    });

    if (state.stage === 3) {
      state.boss.x += state.boss.dir * 130 * dt;
      if (state.boss.x < 240 || state.boss.x > 1040) state.boss.dir = -state.boss.dir;
      if (state.boss.hitTimer > 0) state.boss.hitTimer = Math.max(0, state.boss.hitTimer - dt);
    }
    if (state.beamTimer > 0) {
      state.beamTimer -= dt;
      if (state.beamTimer <= 0) state.beam = null;
    }

    state.particles = state.particles.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.3; return p.life > 0; });
    state.popups = state.popups.filter(function (p) { p.y -= 36 * dt; p.life -= dt; return p.life > 0; });
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmStats').textContent = 'Stage ' + state.stage + ' / 3 · Lanterns: ' + state.hearts + ' · Score: ' + state.score;
    document.getElementById('calmPrompt').textContent = state.status === 'playing' ? state.prompt : (state.status === 'won' ? 'Lanternkeep Crowned! Score: ' + state.score : 'Lanterns Recharging — Retry Stage ' + state.stage);
    document.getElementById('calmFeedback').textContent = state.commsText;
    const grid = document.getElementById('calmGrid');
    grid.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'calm-card'; b.dataset.focusKey = 'calm-reset';
      b.textContent = state.status === 'won' ? 'Build New Keep' : 'Retry Stage ' + state.stage;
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
    state.hero.tx = ((e.clientX - r.left) / r.width) * W;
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
    triggerLeap(x);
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
    else if (k === ' ' && !state.calm) { e.preventDefault(); triggerLeap(); }
    else if (!state.paused && k >= '1' && k <= '3') {
      const idx = parseInt(k, 10) - 1;
      if (state.carriers[idx]) resolveChoice(state.carriers[idx], true);
    }
  });
  document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  startNewGame();
  requestAnimationFrame(tick);
})();
