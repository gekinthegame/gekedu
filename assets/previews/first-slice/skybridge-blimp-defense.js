(() => {
  'use strict';

  // Skybridge UFO Skyline Defense (FL MA.2.NSO.1.3: Plot, Order & Compare to 1,000)
  const W = 1280;
  const H = 720;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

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

  const ART = {};
  const ART_PATHS = {
    skylineBg: 'ufo-skyline-backdrop.jpg',
    wideLaserTurret: 'blimp-wide-laser-turret.png',
    miniCannonTurret: 'blimp-mini-cannon-turret.png',
    ufoScout: 'ufo-saucer-scout.png',
    ufoLock: 'ufo-saucer-lock.png',
    bossMothership: 'ufo-boss-mothership.png',
    bossWin: '../../games/superheroes/v1/boss-victory.png',
    leoTalk: 'hq-leo-talk.png',
    leoCheer: 'hq-leo-cheer.png'
  };
  for (const [k, src] of Object.entries(ART_PATHS)) {
    const img = new Image();
    img.src = src;
    ART[k] = img;
  }

  let audioCtx = null;
  let sfxEnabled = true;

  function ensureAudio() {
    if (!sfxEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(f1, f2, dur, type = 'triangle', gainVal = 0.13) {
    const ac = ensureAudio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), ac.currentTime + dur);
    g.gain.setValueAtTime(gainVal, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function sfxZap() { playTone(820, 440, 0.08, 'sine', 0.12); }
  function sfxPop() { playTone(400, 1020, 0.15, 'triangle', 0.17); }
  function sfxBuild() {
    [440, 554, 659].forEach((n, i) => setTimeout(() => playTone(n, n * 1.04, 0.11, 'triangle', 0.14), i * 45));
  }
  function sfxFanfare() {
    [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => playTone(n, n * 1.03, 0.15, 'triangle', 0.16), i * 60));
  }
  function sfxDeflect() { playTone(740, 1680, 0.16, 'sine', 0.18); }
  function sfxWrong() { playTone(210, 90, 0.22, 'sawtooth', 0.14); }
  function sfxComms() {
    playTone(784, 1046, 0.055, 'sine', 0.08);
    setTimeout(() => playTone(1046, 1318, 0.065, 'triangle', 0.07), 55);
  }

  window.toggleSfx = function () {
    sfxEnabled = !sfxEnabled;
    const btn = document.getElementById('sfxBtn');
    if (btn) {
      btn.textContent = sfxEnabled ? '🔊 Sound: ON' : '🔇 Sound: MUTED';
      btn.setAttribute('aria-pressed', String(sfxEnabled));
    }
  };

  window.goFullscreen = function () {
    const el = document.getElementById('canvasFrame');
    if (!document.fullscreenElement && el && el.requestFullscreen) el.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  };

  function clearNode(el) {
    if (!el) return;
    if (typeof el.replaceChildren === 'function') el.replaceChildren();
    else if (Array.isArray(el.children)) el.children.length = 0;
  }

  function drawFittedText(text, x, y, maxW, maxPx, weight = 900) {
    const str = String(text || '');
    const minPx = Math.max(9.5, Math.round(maxPx * 0.68));
    let px = maxPx;
    ctx.textAlign = 'center';
    while (px > minPx) {
      ctx.font = `${weight} ${px}px system-ui, sans-serif`;
      if (ctx.measureText(str).width <= maxW) break;
      px -= 0.5;
    }
    ctx.font = `${weight} ${px}px system-ui, sans-serif`;
    ctx.fillText(str, x, y, maxW);
  }

  // Open-Sky UFO Altitude Lanes & Formation Anchors (NO conveyor belt track!)
  const SKY_BANDS = [156, 206, 256, 306, 356, 396];
  const ORDER_ANCHORS = [
    { x: 225, y: 215 },
    { x: 500, y: 315 },
    { x: 780, y: 215 },
    { x: 1055, y: 315 }
  ];

  // Foreground Rooftop Defense Battery: 1 Central Wide Laser Turret + ONLY 2 Flanking Smaller Cannon Turrets
  const WIDE_LASER_PIVOT_X = 0.3173;
  const MINI_CANNON_PIVOT_X = 0.3556;
  const LASER_BATTERY = { x: 615, y: 594, angle: -Math.PI * 0.5, fireCd: 0, recoil: 0 };
  const TOWER_PADS = [
    { id: 0, x: 245, y: 576, built: true, mode: '>', level: 1, range: 365, cd: 0, angle: -Math.PI * 0.42, recoil: 0, barrelAlt: 0 },
    { id: 1, x: 1060, y: 576, built: false, mode: '>', level: 1, range: 365, cd: 0, angle: -Math.PI * 0.58, recoil: 0, barrelAlt: 0 }
  ];

  const STAR_FIELD = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 197 + 43) % W,
    y: 104 + ((i * 131 + 19) % 380),
    r: 1.1 + (i % 3) * 0.65,
    phase: i * 0.85
  }));

  let WAVES = [];
  let BOSS_VOLLEYS = [];
  const waveSelect = document.getElementById('waveSelect');

  let calmMode = false;
  let paused = false;
  let focusCalmAfterRender = false;
  let waveSolvedVals = new Set();
  let plotRevealedTicks = new Set();
  function makeEmptyRunStats() {
    return {
      compare: 0,
      order: 0,
      plot: 0,
      volley: 0,
      completedWaves: new Set(),
      completedPlots: new Set(),
      bossEscortsDone: false,
      bossLocksDone: false,
      completedVolleys: new Set(),
      bossMathComplete: false,
      arcadeDefeated: false,
      skippedArcade: false,
    };
  }

  let runStats = makeEmptyRunStats();
  let phaseTimer = null;
  let pendingAdvance = null;
  let pendingDelay = 0;
  let pendingStartedAt = 0;
  let worldClock = 0;

  function clearPhaseTimer() {
    if (phaseTimer !== null) {
      clearTimeout(phaseTimer);
      phaseTimer = null;
    }
    pendingAdvance = null;
    pendingDelay = 0;
    pendingStartedAt = 0;
  }

  function armPhaseTimer(ms) {
    pendingDelay = Math.max(20, ms);
    pendingStartedAt = Date.now();
    phaseTimer = setTimeout(() => {
      if (paused) {
        phaseTimer = null;
        pendingDelay = 20;
        return;
      }
      const run = pendingAdvance;
      clearPhaseTimer();
      if (run) run();
    }, pendingDelay);
  }

  function schedulePhase(fn, ms) {
    clearPhaseTimer();
    pendingAdvance = fn;
    if (paused) {
      pendingDelay = Math.max(20, ms);
      return;
    }
    armPhaseTimer(ms);
  }

  function flushPendingPhase() {
    if (!pendingAdvance) return false;
    const run = pendingAdvance;
    clearPhaseTimer();
    run();
    return true;
  }

  function resetRunStats() {
    runStats = makeEmptyRunStats();
  }

  function markWaveValueSolved(val) {
    waveSolvedVals.add(val);
    spawnQueue = spawnQueue.filter((u) => u.val !== val);
    activeUfos = activeUfos.filter((u) => u.val !== val);
  }

  function endingSummaryInfo() {
    const wavesDone = runStats.completedWaves.size;
    const plotsDone = runStats.completedPlots.size;
    const volleysDone = runStats.completedVolleys.size;
    const allBossDone = runStats.bossEscortsDone && runStats.bossLocksDone && volleysDone === 6 && runStats.bossMathComplete;
    const anyAttempt = runStats.compare + runStats.order + runStats.plot + runStats.volley;
    const anyDone = wavesDone + plotsDone + volleysDone + (runStats.bossEscortsDone ? 1 : 0) + (runStats.bossLocksDone ? 1 : 0) + (runStats.arcadeDefeated ? 1 : 0);
    if (runStats.arcadeDefeated && !anyAttempt && anyDone === 1) {
      return {
        heading: 'Arcade Boss Defeated',
        detail: 'No math problems answered yet. Try Wave 1 to start practicing.',
      };
    }
    if (anyAttempt === 0 && anyDone === 0) {
      return {
        heading: 'Practice Session Ended',
        detail: 'No problems answered yet — FL MA.2.NSO.1.3 was not practiced.',
      };
    }
    if (wavesDone === 8 && plotsDone === 8 && allBossDone) {
      if (runStats.arcadeDefeated) {
        return {
          heading: '🏆 Skyline Saved — Local Run Complete!',
          detail: 'Completed all 8 waves, 8 plots, Math Boss & Arcade Boss (FL MA.2.NSO.1.3 preview).',
        };
      }
      return {
        heading: 'Math Practice Complete',
        detail: 'Completed all 8 waves, 8 plots & Math Boss (optional Arcade Boss skipped; local preview only).',
      };
    }
    const done = [`${wavesDone}/8 waves`, `${plotsDone}/8 plots`];
    if (runStats.bossEscortsDone) done.push('boss escorts');
    if (runStats.bossLocksDone) done.push('boss locks');
    if (volleysDone > 0) done.push(`${volleysDone}/6 volleys`);
    const missing = [];
    if (wavesDone < 8) missing.push(`${8 - wavesDone} wave${8 - wavesDone === 1 ? '' : 's'}`);
    if (plotsDone < 8) missing.push(`${8 - plotsDone} plot${8 - plotsDone === 1 ? '' : 's'}`);
    if (!runStats.bossEscortsDone) missing.push('boss escorts');
    if (!runStats.bossLocksDone) missing.push('boss locks');
    if (volleysDone < 6 || !runStats.bossMathComplete) missing.push(`${6 - volleysDone} volley${6 - volleysDone === 1 ? '' : 's'}`);
    const extra = runStats.arcadeDefeated ? ' · Arcade Boss defeated' : runStats.skippedArcade ? ' · optional Arcade Boss skipped' : '';
    return {
      heading: 'Practice Session Summary',
      detail: `Completed: ${done.join(', ')} · missing: ${missing.join(', ')}${extra} (local preview only).`,
    };
  }

  function setPaused(next) {
    const target = Boolean(next);
    if (target === paused) {
      const btnSame = document.getElementById('pauseBtn');
      if (btnSame) {
        btnSame.textContent = paused ? '▶ Resume' : '⏸ Pause';
        btnSame.setAttribute('aria-pressed', String(paused));
      }
      return;
    }
    paused = target;
    if (paused) {
      pointerDown = false;
      if (phaseTimer !== null) {
        pendingDelay = Math.max(20, pendingDelay - (Date.now() - pendingStartedAt));
        clearTimeout(phaseTimer);
        phaseTimer = null;
      }
    } else if (pendingAdvance && phaseTimer === null) {
      armPhaseTimer(pendingDelay || 20);
    }
    const btn = document.getElementById('pauseBtn');
    if (btn) {
      btn.textContent = paused ? '▶ Resume' : '⏸ Pause';
      btn.setAttribute('aria-pressed', String(paused));
    }
  }

  window.togglePause = function () {
    if (calmMode || mode === 'title' || mode === 'ending') return;
    setPaused(!paused);
  };
  let waveIdx = 0;
  let score = 0;
  let energy = 80;
  let streak = 0;
  let bestStreak = 0;
  let shakeTime = 0;
  let shieldRipple = 0;

  let mode = 'title'; // 'title' | 'defense' | 'plot' | 'boss' | 'arcade-boss' | 'ending'
  let activeUfos = [];
  let spawnQueue = [];
  let spawnTimer = 0;
  let orderStepIdx = 0;
  const shots = [];
  const shockRings = [];
  const particles = [];
  const floatTexts = [];
  let plotChallenge = null;

  const boss = {
    phase: 1,
    x: 980,
    y: 205,
    ruleText: '',
    pivot: 500,
    orderLocks: [],
    sortedOrder: [],
    orderIdx: 0,
    volleyIdx: 0,
    volleyOrb: null,
    railY: 325,
    targetY: 325,
    shieldFlash: 0,
    ringLitIdx: -1,
    ringWrongIdx: -1
  };

  const MOTHERSHIP_BAR_PALETTES = {
    5: { c0: '#A855F7', c1: '#F472B6', u0: '#0284C7', u1: '#38BDF8', border: '#E879F9', glow: '#E879F9' },
    4: { c0: '#0284C7', c1: '#67E8F9', u0: '#059669', u1: '#4ADE80', border: '#38BDF8', glow: '#38BDF8' },
    3: { c0: '#16A34A', c1: '#86EFAC', u0: '#D97706', u1: '#FDE047', border: '#4ADE80', glow: '#4ADE80' },
    2: { c0: '#D97706', c1: '#FEF08A', u0: '#BE123C', u1: '#FB7185', border: '#FACC15', glow: '#FACC15' },
    1: { c0: '#E11D48', c1: '#FDA4AF', u0: '#0F172A', u1: '#1E293B', border: '#FB7185', glow: '#FB7185' }
  };

  const arcadeBoss = {
    maxHp: 240,
    hp: 240,
    displayHp: 240,
    activeBar: 5,
    hitFlash: 0,
    koTimer: 0,
    x: 640,
    y: 218,
    flightT: 0,
    warpFlash: 0,
    warpCd: 5.4,
    shields: 10,
    maxShields: 10,
    turretX: 640,
    turretTargetX: 640,
    turretY: 590,
    turretAngle: -Math.PI * 0.5,
    stunTimer: 0,
    dashCd: 0,
    dashGlow: 0,
    fireCd: 0,
    wideBeamCd: 0,
    wideBeamMaxCd: 4.2,
    bombCd: 1.2,
    orbitalCd: 3.1,
    helperCd: 1.15,
    playerBolts: [],
    alienBombs: [],
    shieldDrones: [],
    orbitalBeams: [],
    keys: { left: false, right: false }
  };

  const ending = { active: false, timer: 0, rainbowR: 0 };
  const hqComms = { lastKey: '', popTimer: 0, talkTimer: 0, cheerTimer: 0 };
  let pointerPt = { x: 640, y: 290 };
  let pointerDown = false;
  const graderHistory = [];

  function requiredTowerMode() {
    if (mode === 'boss') return boss.phase === 1 ? '>' : null;
    const w = WAVES[waveIdx];
    if (!w) return '>';
    if (w.kind === 'filter') return w.op;
    if (w.kind === 'between') return '↔';
    return null;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uniqueNums(count, fn) {
    const s = new Set();
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < 300) {
      const v = fn();
      if (!s.has(v)) {
        s.add(v);
        out.push(v);
      }
    }
    return out;
  }

  function makePlotSpec(spanStart, spanSize) {
    const step = spanSize / 10;
    const choices = [1, 2, 3, 4, 6, 7, 8, 9];
    const tickIdx = choices[randInt(0, choices.length - 1)];
    return { min: spanStart, max: spanStart + spanSize, step, targetTick: tickIdx, value: spanStart + tickIdx * step };
  }

  function buildFilterWave(cfg) {
    const ufos = shuffleArr([
      ...cfg.targets.map((v) => ({ v, match: true })),
      ...cfg.safe.map((v) => ({ v, match: false }))
    ]);
    return {
      wave: cfg.wave,
      kind: cfg.op === '↔' ? 'between' : 'filter',
      op: cfg.op,
      pivot: cfg.pivot,
      ruleText: cfg.customRule || `ZAP UFOS ${cfg.op} ${cfg.pivot}`,
      check: (v) => (cfg.op === '>' ? v > cfg.pivot : v < cfg.pivot),
      blimps: ufos,
      plot: cfg.plot
    };
  }

  function buildOrderWave(wave, asc, ordered, plot) {
    const dirLabel = asc ? 'LEAST → GREATEST!' : 'GREATEST → LEAST!';
    return {
      wave,
      kind: asc ? 'order-asc' : 'order-desc',
      ruleText: `ZAP IN ORDER: ${dirLabel}`,
      ordered,
      blimps: shuffleArr(ordered.map((v) => ({ v, match: true }))),
      plot
    };
  }

  function buildBossVolleys() {
    const list = [];
    for (let i = 0; i < 6; i++) {
      if (i % 3 === 0) {
        const h = randInt(2, 9);
        const a = randInt(1, 8);
        const b = (a % 8) + 1;
        const left = 100 * h + 10 * a + b;
        const right = 100 * h + 10 * b + a;
        list.push({ orbLabel: `${left}  [ ? ]  ${right}`, ans: left < right ? 0 : 2 });
      } else if (i % 3 === 1) {
        const h = randInt(2, 9);
        const t = randInt(1, 8);
        const o = randInt(1, 9);
        const val = 100 * h + 10 * t + o;
        const right = i === 1 ? val : (Math.random() < 0.65 ? val : val + (Math.random() < 0.5 ? 10 : -10));
        list.push({ orbLabel: `${100 * h}+${10 * t}+${o} [ ? ] ${right}`, ans: val < right ? 0 : val === right ? 1 : 2 });
      } else {
        const left = i === 5 ? 1000 : randInt(200, 950);
        const right = i === 5 ? randInt(890, 999) : randInt(200, 950);
        const adjRight = left === right ? right - 15 : right;
        list.push({ orbLabel: `${left}  [ ? ]  ${adjRight}`, ans: left < adjRight ? 0 : 2 });
      }
    }
    return list;
  }

  function populateWaveSelectDropdown() {
    if (!waveSelect) return;
    clearNode(waveSelect);
    WAVES.forEach((w, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `W${w.wave}: ${w.ruleText}`;
      waveSelect.appendChild(opt);
    });
    const bOpt = document.createElement('option');
    bOpt.value = '8';
    bOpt.textContent = 'W9: ⚡ MATH + MOTHERSHIP BOSS';
    waveSelect.appendChild(bOpt);
    const aOpt = document.createElement('option');
    aOpt.value = '9';
    aOpt.textContent = 'W10: 🎮 5-BAR ARCADE BOSS';
    waveSelect.appendChild(aOpt);
  }

  function generateFreshDefenseRun() {
    const p1 = randInt(3, 6) * 100;
    const p2 = randInt(4, 7) * 100 + 50;
    const w3Nums = uniqueNums(4, () => randInt(110, 960)).sort((a, b) => a - b);
    const h4 = randInt(3, 8);
    const p4 = h4 * 100 + randInt(4, 6) * 10;
    const low5 = randInt(2, 4) * 100;
    const high5 = low5 + 300;
    const w6Nums = uniqueNums(4, () => randInt(120, 980)).sort((a, b) => b - a);
    const h7 = randInt(4, 8);
    const o7 = randInt(5, 9);
    const p7 = 100 * h7 + o7;
    const w7TSet = new Set([100 * h7 + randInt(0, o7 - 2), 10 * h7 + o7]);
    while (w7TSet.size < 4) w7TSet.add(randInt(200, p7 - 4));
    const w7SSet = new Set([100 * h7 + 10 * o7]);
    while (w7SSet.size < 3) w7SSet.add(randInt(p7 + 12, 995));
    const h8 = randInt(3, 8);
    const w8Nums = uniqueNums(4, () => h8 * 100 + randInt(2, 97)).sort((a, b) => a - b);

    const w5Wave = buildFilterWave({
      wave: 5,
      op: '↔',
      pivot: low5,
      targets: uniqueNums(5, () => randInt(low5 + 15, high5 - 15)),
      safe: [...uniqueNums(2, () => randInt(50, low5 - 15)), ...uniqueNums(2, () => randInt(high5 + 15, 995))],
      plot: makePlotSpec(low5, 100),
      customRule: `ZAP BETWEEN ${low5} & ${high5}`
    });
    w5Wave.low = low5;
    w5Wave.high = high5;
    w5Wave.check = (v) => v > low5 && v < high5;

    WAVES = [
      buildFilterWave({ wave: 1, op: '>', pivot: p1, targets: uniqueNums(4, () => randInt(p1 + 12, 985)), safe: uniqueNums(3, () => randInt(105, p1 - 15)), plot: makePlotSpec(0, 1000) }),
      buildFilterWave({ wave: 2, op: '<', pivot: p2, targets: uniqueNums(4, () => randInt(85, p2 - 12)), safe: uniqueNums(3, () => randInt(p2 + 12, 990)), plot: makePlotSpec(randInt(1, 7) * 100, 100) }),
      buildOrderWave(3, true, w3Nums, makePlotSpec(randInt(1, 8) * 100, 100)),
      buildFilterWave({ wave: 4, op: '>', pivot: p4, targets: uniqueNums(4, () => randInt(p4 + 3, h4 * 100 + 98)), safe: uniqueNums(3, () => randInt(h4 * 100 + 1, p4 - 3)), plot: makePlotSpec(0, 1000) }),
      w5Wave,
      buildOrderWave(6, false, w6Nums, makePlotSpec(randInt(2, 8) * 100, 100)),
      buildFilterWave({ wave: 7, op: '<', pivot: p7, targets: Array.from(w7TSet).slice(0, 4), safe: Array.from(w7SSet), plot: makePlotSpec(h7 * 100, 100) }),
      buildOrderWave(8, true, w8Nums, makePlotSpec(0, 1000))
    ];
    BOSS_VOLLEYS = buildBossVolleys();
    populateWaveSelectDropdown();
  }

  function logGrade(payload) {
    graderHistory.unshift({ timestamp: new Date().toISOString(), standardCode: 'math/MA.2.NSO.1.3', ...payload });
    const logEl = document.getElementById('graderLog');
    if (logEl) logEl.textContent = JSON.stringify(graderHistory.slice(0, 10), null, 2);
  }

  function spawnParticles(x, y, color, count = 16, speed = 220) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.25 + Math.random() * 0.85) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        r: 3 + Math.random() * 4.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function addFloat(x, y, text, color = '#FDE047', size = 21) {
    floatTexts.push({ x, y, vy: -52, text, color, size, life: 1.15, maxLife: 1.15 });
  }

  function createSkyUfoSpec(item, idx, isOrderWave, bandOffset = 0) {
    if (isOrderWave) {
      const anc = ORDER_ANCHORS[idx % ORDER_ANCHORS.length];
      return {
        id: idx + 1,
        val: item.v,
        match: true,
        hp: 2,
        maxHp: 2,
        flightKind: 'orbit',
        anchorX: anc.x,
        anchorY: anc.y,
        x: anc.x,
        y: anc.y - 35,
        flightT: idx * 1.1,
        phase: idx * 1.57,
        warpIn: 0.05,
        bankAngle: 0,
        recoil: 0
      };
    }
    const dir = idx % 2 === 0 ? 1 : -1;
    const baseY = SKY_BANDS[(idx * 2 + bandOffset) % SKY_BANDS.length];
    return {
      id: idx + 1,
      val: item.v,
      match: item.match,
      hp: item.match ? 2 : 1,
      maxHp: item.match ? 2 : 1,
      flightKind: 'sweep',
      dir,
      baseY,
      x: dir > 0 ? -75 : W + 75,
      y: baseY,
      speed: 102 + (idx % 3) * 14,
      swayAmp: 20 + (idx % 3) * 6,
      swayFreq: 1.55 + (idx % 3) * 0.28,
      flightT: 0,
      phase: idx * 1.23,
      warpIn: 1,
      bankAngle: dir * 0.08,
      recoil: 0
    };
  }

  function stageWaveState(idx) {
    clearPhaseTimer();
    setPaused(false);
    ending.active = false;
    waveIdx = Math.max(0, Math.min(WAVES.length - 1, idx));
    if (waveSelect) waveSelect.value = String(waveIdx);
    const w = WAVES[waveIdx];
    activeUfos = [];
    waveSolvedVals = new Set();
    plotRevealedTicks = new Set();
    orderStepIdx = 0;
    spawnQueue = w.blimps.map((b, i) => createSkyUfoSpec(b, i, w.kind.startsWith('order'), waveIdx));
    spawnTimer = 0.12;
    syncCalmUi();
  }

  function startDefenseWave(idx) {
    mode = 'defense';
    stageWaveState(idx);
  }
  window.startDefenseWave = startDefenseWave;

  window.jumpToDefenseWave = function (idx) {
    if (idx >= WAVES.length + 1) {
      window.startUfoArcadeBoss();
      return;
    }
    if (idx === WAVES.length) {
      window.startBossZeppelin();
      return;
    }
    startDefenseWave(idx);
  };

  window.restartDefenseRun = function () {
    ensureAudio();
    generateFreshDefenseRun();
    resetRunStats();
    graderHistory.length = 0;
    const logEl = document.getElementById('graderLog');
    if (logEl) logEl.textContent = '[]';
    score = 0;
    energy = 80;
    streak = 0;
    bestStreak = 0;
    setCalmFeedback('Select the matching answer at your own pace.');
    TOWER_PADS.forEach((p, idx) => {
      p.built = idx === 0;
      p.mode = '>';
      p.level = 1;
      p.range = 365;
      p.recoil = 0;
      p.angle = idx === 0 ? -Math.PI * 0.42 : -Math.PI * 0.58;
    });
    focusCalmAfterRender = calmMode;
    startDefenseWave(0);
    addFloat(W / 2, 220, '🎲 FRESH ALIEN UFO NUMBERS & RADAR LINES ROLLED!', '#6EE7B7', 25);
  };

  function serveComparisonVolley() {
    const v = BOSS_VOLLEYS[boss.volleyIdx];
    if (!v) return;
    boss.ringLitIdx = -1;
    boss.ringWrongIdx = -1;
    playTone(310, 540, 0.16, 'sawtooth', 0.13);
    boss.volleyOrb = {
      x: 1010,
      y: 315,
      vx: -430,
      vy: 0,
      state: 'incoming',
      targetLane: 1,
      volleyIdx: boss.volleyIdx,
      label: v.orbLabel,
      ans: v.ans
    };
  }

  function loadBossStage(stageNum) {
    clearPhaseTimer();
    setPaused(false);
    boss.phase = stageNum;
    waveSolvedVals = new Set();
    if (stageNum === 1) {
      const pivot = 500;
      const targets = [randInt(520, 690), randInt(710, 840), randInt(860, 990)];
      const decoys = [randInt(140, 320), randInt(350, 485)];
      boss.ruleText = 'BOSS PHASE 1/3: ZAP ESCORT UFOS > 500!';
      boss.pivot = pivot;
      const escortItems = shuffleArr([
        ...targets.map((v) => ({ v, match: true })),
        ...decoys.map((v) => ({ v, match: false }))
      ]);
      activeUfos = escortItems.map((b, i) => {
        const spec = createSkyUfoSpec(b, i, false, 2);
        spec.baseY = 250 + (i % 3) * 58;
        spec.x = 180 + i * 195;
        spec.y = spec.baseY;
        return spec;
      });
    } else if (stageNum === 2) {
      const baseH = randInt(2, 5);
      const locks = [
        baseH * 100 + randInt(4, 9),
        baseH * 100 + randInt(40, 89),
        (baseH + 2) * 100 + randInt(10, 49),
        (baseH + 3) * 100 + randInt(50, 95)
      ];
      boss.orderLocks = shuffleArr(locks).map((v, idx) => ({
        val: v,
        x: 520 + (idx % 2) * 215,
        y: 195 + Math.floor(idx / 2) * 165,
        popped: false,
        recoil: 0
      }));
      boss.sortedOrder = locks.slice().sort((a, b) => a - b);
      boss.orderIdx = 0;
      boss.ruleText = 'BOSS PHASE 2/3: ZAP SHIELD UFOS LEAST → GREATEST!';
      addFloat(W / 2, 165, '🛸 ZAP THE 4 SHIELD UFOS FROM LEAST TO GREATEST!', '#67E8F9', 25);
    } else {
      boss.volleyIdx = 0;
      boss.ringLitIdx = -1;
      boss.ringWrongIdx = -1;
      addFloat(W / 2, 165, '🛡️ PHASE 3: VOLLEY EACH MOTHERSHIP ORB INTO < , = , OR > !', '#FEF08A', 24);
      serveComparisonVolley();
    }
    syncCalmUi();
  }

  window.startBossZeppelin = function () {
    ensureAudio();
    mode = 'boss';
    ending.active = false;
    if (waveSelect) waveSelect.value = '8';
    activeUfos = [];
    spawnQueue = [];
    boss.phase = 1;
    boss.x = 640;
    boss.y = 165;
    boss.railY = 315;
    boss.targetY = 315;
    sfxFanfare();
    addFloat(W / 2, 180, '🛸 GIANT ALIEN MOTHERSHIP OVER THE SKYLINE! 🛸', '#FDE047', 27);
    loadBossStage(1);
  };

  function spawnArcadeShieldDrones(count) {
    arcadeBoss.shieldDrones = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      arcadeBoss.shieldDrones.push({
        offX: side * (175 + tier * 65),
        offY: 78 + tier * 34,
        x: arcadeBoss.x + side * 175,
        y: arcadeBoss.y + 78,
        hp: 3,
        maxHp: 3,
        phase: i * 1.7,
        recoil: 0
      });
    }
  }

  function enterUfoArcadeBoss(isReset = false) {
    clearPhaseTimer();
    ensureAudio();
    pointerDown = false;
    mode = 'arcade-boss';
    runStats.skippedArcade = false;
    ending.active = false;
    if (waveSelect) waveSelect.value = '9';
    activeUfos = [];
    spawnQueue = [];
    shots.length = 0;
    arcadeBoss.maxHp = 240;
    arcadeBoss.hp = 240;
    arcadeBoss.displayHp = 240;
    arcadeBoss.activeBar = 5;
    arcadeBoss.hitFlash = 0;
    arcadeBoss.koTimer = 0;
    arcadeBoss.x = 640;
    arcadeBoss.y = 215;
    arcadeBoss.flightT = 0;
    arcadeBoss.warpFlash = 0;
    arcadeBoss.warpCd = 5.2;
    arcadeBoss.shields = 10;
    arcadeBoss.maxShields = 10;
    arcadeBoss.turretX = 640;
    arcadeBoss.turretTargetX = 640;
    arcadeBoss.turretAngle = -Math.PI * 0.5;
    arcadeBoss.stunTimer = 0;
    arcadeBoss.dashCd = 0;
    arcadeBoss.dashGlow = 0;
    arcadeBoss.fireCd = 0;
    arcadeBoss.wideBeamCd = 0;
    arcadeBoss.bombCd = 1.15;
    arcadeBoss.orbitalCd = 3.0;
    arcadeBoss.helperCd = 1.1;
    arcadeBoss.playerBolts = [];
    arcadeBoss.alienBombs = [];
    arcadeBoss.shieldDrones = [];
    arcadeBoss.orbitalBeams = [];
    if (isReset) {
      sfxWrong();
      shakeTime = 0.35;
      addFloat(W / 2, 225, '⚡ SKYLINE DOME BREACHED — MOTHERSHIP RESET TO ×5 BARS!', '#FCA5A5', 25);
    } else {
      sfxFanfare();
      addFloat(W / 2, 215, '🎮 5-BAR ARCADE MOTHERSHIP SHOWDOWN! DEFEND THE SKYLINE!', '#FDE047', 26);
    }
    syncCalmUi();
  }

  window.startUfoArcadeBoss = function () {
    enterUfoArcadeBoss(false);
  };

  function pushWideLaserBlast(turretX, turretY, targetX, targetY) {
    const ang = Math.atan2(targetY - turretY, targetX - turretX);
    LASER_BATTERY.angle = ang;
    LASER_BATTERY.recoil = 1.0;
    const mx = turretX + Math.cos(ang) * 94;
    const my = turretY + Math.sin(ang) * 94;
    shots.push({ x1: mx, y1: my, x2: targetX, y2: targetY, kind: 'wide-laser', color: '#38BDF8', life: 0.21, maxLife: 0.21 });
    spawnParticles(mx, my, '#67E8F9', 8, 175);
  }

  function pushMiniCannonShot(pad, targetX, targetY) {
    const ang = Math.atan2(targetY - pad.y, targetX - pad.x);
    pad.angle = ang;
    pad.recoil = 1.0;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const offsets = pad.level >= 2 ? [-6.5, 6.5] : [pad.barrelAlt % 2 === 0 ? -6.5 : 6.5];
    pad.barrelAlt = (pad.barrelAlt || 0) + 1;
    for (const lat of offsets) {
      const mx = pad.x + Math.cos(ang) * 52 + nx * lat;
      const my = pad.y + Math.sin(ang) * 52 + ny * lat;
      shots.push({ x1: mx, y1: my, x2: targetX, y2: targetY, kind: 'cannon', color: pad.level >= 2 ? '#FEF08A' : '#38BDF8', life: 0.16, maxLife: 0.16 });
    }
  }

  function hitUfo(ufo, fromX, fromY, isAutoTower = false, towerPad = null) {
    const w = mode === 'boss' ? { kind: 'filter', check: (v) => v > 500, ruleText: boss.ruleText } : WAVES[waveIdx];
    if (isAutoTower && towerPad) {
      pushMiniCannonShot(towerPad, ufo.x, ufo.y);
    } else {
      pushWideLaserBlast(fromX, fromY, ufo.x, ufo.y);
    }

    if (w.kind === 'order-asc' || w.kind === 'order-desc') {
      if (!isAutoTower) runStats.order++;
      const expectedVal = w.ordered[orderStepIdx];
      if (ufo.val !== expectedVal) {
        if (!isAutoTower) {
          sfxWrong();
          ufo.recoil = 1.0;
          const dirTxt = w.kind === 'order-asc' ? 'smallest' : 'greatest';
          addFloat(ufo.x, ufo.y - 38, `Zap the ${dirTxt} remaining UFO first!`, '#FCA5A5', 19);
          logGrade({ wave: w.wave, task: w.kind, clicked: ufo.val, expected: expectedVal, correct: false });
        }
        return;
      }
    } else if (!ufo.match) {
      if (!isAutoTower) {
        runStats.compare++;
        sfxWrong();
        ufo.recoil = 1.0;
        addFloat(ufo.x, ufo.y - 36, `Safe Scout UFO (${ufo.val})! Check ${w.ruleText}!`, '#FCA5A5', 19);
        logGrade({ wave: mode === 'boss' ? 9 : w.wave, task: 'compare-filter', clicked: ufo.val, rule: w.ruleText, correct: false });
      }
      return;
    }

    ufo.hp -= 1;
    ufo.recoil = 1.0;
    sfxZap();
    spawnParticles(ufo.x, ufo.y, '#38BDF8', 10, 180);
    if (ufo.hp > 0) return;

    sfxPop();
    waveSolvedVals.add(ufo.val);
    const idx = activeUfos.indexOf(ufo);
    if (idx !== -1) activeUfos.splice(idx, 1);
    score += 40;
    energy += 18;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    shockRings.push({ x: ufo.x, y: ufo.y, r: 16, maxR: 92, color: '#4ADE80', life: 0.34, maxLife: 0.34 });
    spawnParticles(ufo.x, ufo.y, '#FDE047', 24, 265);
    spawnParticles(ufo.x, ufo.y, '#38BDF8', 16, 215);
    addFloat(ufo.x, ufo.y - 32, `ZAPPED ${ufo.val}! +40`, '#6EE7B7', 21);
    if (!isAutoTower) {
      if (w.kind !== 'order-asc' && w.kind !== 'order-desc') runStats.compare++;
      logGrade({ wave: mode === 'boss' ? 9 : w.wave, task: w.kind, popped: ufo.val, correct: true });
    }
    if (w.kind === 'order-asc' || w.kind === 'order-desc') orderStepIdx++;
  }

  function getPt(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H };
  }

  function handlePlotClick(pt) {
    const nlX = 180;
    const nlW = 920;
    const nlY = 415;
    if (pt.y < nlY - 85 || pt.y > nlY + 85 || pt.x < nlX - 35 || pt.x > nlX + nlW + 35) return;
    const tick = Math.max(0, Math.min(10, Math.round(((pt.x - nlX) / nlW) * 10)));
    const chosenVal = plotChallenge.min + tick * plotChallenge.step;
    const ok = tick === plotChallenge.targetTick;
    runStats.plot++;
    logGrade({ wave: WAVES[waveIdx].wave, task: 'number-line-plot', target: plotChallenge.value, selected: chosenVal, correct: ok });
    if (ok) {
      plotChallenge.solved = true;
      runStats.completedPlots.add(WAVES[waveIdx].wave);
      plotChallenge.flashTimer = 0.95;
      sfxFanfare();
      score += 120;
      energy += 25;
      spawnParticles(nlX + (tick / 10) * nlW, nlY, '#FEF08A', 36, 300);
      addFloat(nlX + (tick / 10) * nlW, nlY - 55, `🎯 UFO RADAR LOCKED AT ${plotChallenge.value}! +120`, '#FEF08A', 25);
      schedulePhase(() => {
        if (waveIdx < WAVES.length - 1) startDefenseWave(waveIdx + 1);
        else window.startBossZeppelin();
      }, 950);
    } else {
      sfxWrong();
      addFloat(nlX + (tick / 10) * nlW, nlY - 48, `That mark is ${chosenVal} — find ${plotChallenge.value}!`, '#FCA5A5', 21);
    }
  }

  function handleBossLockClick(pt) {
    for (const lk of boss.orderLocks) {
      if (lk.popped || Math.hypot((pt.x - lk.x) * 0.78, pt.y - lk.y) > 62) continue;
      const expected = boss.sortedOrder[boss.orderIdx];
      const ok = lk.val === expected;
      runStats.order++;
      pushWideLaserBlast(LASER_BATTERY.x, LASER_BATTERY.y, lk.x, lk.y);
      logGrade({ wave: 9, bossPhase: 2, task: 'boss-order-asc', clicked: lk.val, expected, correct: ok });
      if (ok) {
        lk.popped = true;
        boss.orderIdx++;
        sfxPop();
        score += 90;
        shockRings.push({ x: lk.x, y: lk.y, r: 16, maxR: 88, color: '#E879F9', life: 0.34, maxLife: 0.34 });
        spawnParticles(lk.x, lk.y, '#FEF08A', 28, 260);
        addFloat(lk.x, lk.y - 32, `🔓 SHIELD #${boss.orderIdx} (${lk.val})!`, '#6EE7B7', 22);
        if (boss.orderIdx >= boss.orderLocks.length) {
          runStats.bossLocksDone = true;
          schedulePhase(() => loadBossStage(3), 650);
        }
      } else {
        lk.recoil = 1.0;
        sfxWrong();
        addFloat(lk.x, lk.y - 36, 'Zap the SMALLEST remaining Shield UFO first!', '#FCA5A5', 20);
      }
      return true;
    }
    return false;
  }

  function handleTowerPadClick(pad) {
    const reqMode = requiredTowerMode();
    if (!pad.built) {
      if (energy >= 50) {
        energy -= 50;
        pad.built = true;
        pad.level = 1;
        pad.mode = reqMode || '>';
        sfxBuild();
        shockRings.push({ x: pad.x, y: pad.y, r: 12, maxR: 64, color: '#4ADE80', life: 0.30, maxLife: 0.30 });
        spawnParticles(pad.x, pad.y, '#38BDF8', 22, 200);
        addFloat(pad.x, pad.y - 44, `⚡ ROOFTOP CANNON [${pad.mode}] BUILT!`, '#67E8F9', 20);
      } else {
        sfxWrong();
        addFloat(pad.x, pad.y - 42, `Need 50⚡ Energy (Have ${energy}⚡)! Zap UFOs!`, '#FDE68A', 19);
      }
      return;
    }
    if (reqMode && pad.mode !== reqMode) {
      const modes = ['>', '<', '↔'];
      pad.mode = modes[(modes.indexOf(pad.mode) + 1) % modes.length];
      sfxBuild();
      spawnParticles(pad.x, pad.y, pad.mode === reqMode ? '#4ADE80' : '#FDE047', 16, 180);
      addFloat(pad.x, pad.y - 44, pad.mode === reqMode ? `✅ CANNON TUNED TO [ ${pad.mode} ]!` : `🔄 FILTER SET TO [ ${pad.mode} ]`, pad.mode === reqMode ? '#4ADE80' : '#FDE047', 20);
    } else if (pad.level === 1 && energy >= 60) {
      energy -= 60;
      pad.level = 2;
      pad.range += 65;
      sfxFanfare();
      shockRings.push({ x: pad.x, y: pad.y, r: 14, maxR: 76, color: '#FACC15', life: 0.32, maxLife: 0.32 });
      spawnParticles(pad.x, pad.y, '#FEF08A', 26, 230);
      addFloat(pad.x, pad.y - 44, '⚡ UPGRADED: LV.2 DUAL-CANNON!', '#FEF08A', 20);
    } else if (pad.level === 1) {
      sfxBuild();
      addFloat(pad.x, pad.y - 42, `Cannon [${pad.mode}]! Upgrade Lv.2 = 60⚡`, '#93C5FD', 18);
    } else {
      sfxBuild();
      addFloat(pad.x, pad.y - 42, `Lv.2 Dual-Cannon [${pad.mode}] Ready!`, '#6EE7B7', 18);
    }
  }

  function handleClickAt(pt) {
    if (paused || calmMode) return;
    ensureAudio();
    if (mode === 'title') {
      sfxBuild();
      startDefenseWave(0);
      return;
    }
    if (mode === 'ending' && ending.timer >= 1.8) {
      if (pt.y >= 496 && pt.y <= 570) {
        if (pt.x >= 325 && pt.x <= 620) window.restartDefenseRun();
        else if (pt.x >= 640 && pt.x <= 955) window.location.href = 'interactive-worksheets-studio.html';
      }
      return;
    }
    if (mode === 'plot' && plotChallenge && !plotChallenge.solved) {
      handlePlotClick(pt);
      return;
    }
    if (mode === 'arcade-boss') {
      if (pt.x >= 1012 && pt.x <= 1262 && pt.y >= 100 && pt.y <= 140) {
        fireArcadeOverchargeBeam();
        return;
      }
      if (pt.y >= 548) {
        arcadeBoss.turretTargetX = Math.max(315, Math.min(965, pt.x));
        return;
      }
      return;
    }
    if (mode === 'boss' && boss.phase === 2 && handleBossLockClick(pt)) return;
    if (mode === 'boss' && boss.phase === 3) {
      boss.targetY = Math.max(165, Math.min(465, pt.y));
      return;
    }
    for (let i = activeUfos.length - 1; i >= 0; i--) {
      const u = activeUfos[i];
      if (Math.hypot((pt.x - u.x) * 0.74, pt.y - u.y) <= 56) {
        LASER_BATTERY.angle = Math.atan2(u.y - LASER_BATTERY.y, u.x - LASER_BATTERY.x);
        hitUfo(u, LASER_BATTERY.x, LASER_BATTERY.y, false, null);
        return;
      }
    }
    for (const pad of TOWER_PADS) {
      if (Math.hypot(pt.x - pad.x, pt.y - pad.y) <= 46) {
        handleTowerPadClick(pad);
        return;
      }
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    if (paused || calmMode) return;
    pointerPt = getPt(e);
    pointerDown = true;
    handleClickAt(pointerPt);
  });
  canvas.addEventListener('mousemove', (e) => {
    if (paused || calmMode) return;
    pointerPt = getPt(e);
    LASER_BATTERY.angle = Math.atan2(pointerPt.y - LASER_BATTERY.y, pointerPt.x - LASER_BATTERY.x);
    if (mode === 'arcade-boss') {
      arcadeBoss.turretAngle = Math.atan2(pointerPt.y - arcadeBoss.turretY, pointerPt.x - arcadeBoss.turretX);
    }
    if (mode === 'boss' && boss.phase === 3) boss.targetY = Math.max(165, Math.min(465, pointerPt.y));
    if (mode === 'plot' && plotChallenge) {
      plotChallenge.hoverTick = Math.max(0, Math.min(10, Math.round(((pointerPt.x - 180) / 920) * 10)));
    }
  });
  canvas.addEventListener('contextmenu', (e) => {
    if (paused || calmMode) return;
    if (mode === 'arcade-boss') {
      e.preventDefault();
      pointerPt = getPt(e);
      triggerArcadeRailDash();
    }
  });
  window.addEventListener('mouseup', () => { pointerDown = false; });
  canvas.addEventListener('touchstart', (e) => {
    if (paused || calmMode) return;
    e.preventDefault();
    pointerPt = getPt(e);
    pointerDown = true;
    handleClickAt(pointerPt);
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (paused || calmMode) return;
    e.preventDefault();
    pointerPt = getPt(e);
    if (mode === 'arcade-boss') {
      arcadeBoss.turretAngle = Math.atan2(pointerPt.y - arcadeBoss.turretY, pointerPt.x - arcadeBoss.turretX);
    }
    if (mode === 'boss' && boss.phase === 3) boss.targetY = Math.max(165, Math.min(465, pointerPt.y));
  }, { passive: false });
  canvas.addEventListener('touchend', () => { pointerDown = false; });

  window.addEventListener('keydown', (e) => {
    const tgt = e.target;
    const isInteractive = tgt && (
      ['BUTTON', 'A', 'SELECT', 'INPUT', 'TEXTAREA', 'SUMMARY'].includes(tgt.tagName)
      || (typeof tgt.closest === 'function' && tgt.closest('.arcade-bar, #calmOverlay, details.parent-drawer'))
    );
    if (e.code === 'KeyP' && !isInteractive && !calmMode) {
      e.preventDefault();
      window.togglePause();
      return;
    }
    if (calmMode || paused) return;
    if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && !isInteractive) {
      e.preventDefault();
      ensureAudio();
      sfxBuild();
      startDefenseWave(0);
      return;
    }
    if (mode === 'arcade-boss') {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') arcadeBoss.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') arcadeBoss.keys.right = true;
      if (e.code === 'Space') { e.preventDefault(); triggerArcadeRailDash(); }
      if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        fireArcadeOverchargeBeam();
      }
      return;
    }
    if (mode === 'boss' && boss.phase === 3) {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); boss.targetY = Math.max(175, boss.targetY - 140); }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); boss.targetY = Math.min(455, boss.targetY + 140); }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') arcadeBoss.keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') arcadeBoss.keys.right = false;
  });

  function updateFxAndTimers(dt) {
    if (LASER_BATTERY.recoil > 0) LASER_BATTERY.recoil = Math.max(0, LASER_BATTERY.recoil - dt * 6.5);
    if (shieldRipple > 0) shieldRipple = Math.max(0, shieldRipple - dt * 2.2);
    for (const pad of TOWER_PADS) {
      if (pad.recoil > 0) pad.recoil = Math.max(0, pad.recoil - dt * 7.5);
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      shots[i].life -= dt;
      if (shots[i].life <= 0) shots.splice(i, 1);
    }
    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.life -= dt;
      sr.r += (sr.maxR - sr.r) * Math.min(1, dt * 14);
      if (sr.life <= 0) shockRings.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].y += floatTexts[i].vy * dt;
      floatTexts[i].life -= dt;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
    if (hqComms.popTimer > 0) hqComms.popTimer = Math.max(0, hqComms.popTimer - dt);
    if (hqComms.talkTimer > 0) hqComms.talkTimer = Math.max(0, hqComms.talkTimer - dt);
    if (hqComms.cheerTimer > 0) hqComms.cheerTimer = Math.max(0, hqComms.cheerTimer - dt);
  }

  function updateBossVolleyStep(dt) {
    boss.railY += (boss.targetY - boss.railY) * Math.min(1, dt * 12);
    if (boss.shieldFlash > 0) boss.shieldFlash = Math.max(0, boss.shieldFlash - dt * 2.5);
    const ringY = [175, 315, 455];
    const orb = boss.volleyOrb;
    if (!orb) return;

    if (orb.state === 'incoming') {
      orb.x += orb.vx * dt;
      orb.y += (boss.railY - orb.y) * Math.min(1, dt * 6.5);
      if (orb.x <= 285) {
        let best = 0;
        let bestD = Infinity;
        ringY.forEach((ry, idx) => { const d = Math.abs(boss.railY - ry); if (d < bestD) { bestD = d; best = idx; } });
        orb.state = 'returning';
        orb.targetLane = best;
        orb.vx = 1320;
        boss.shieldFlash = 1.0;
        sfxDeflect();
        spawnParticles(orb.x, orb.y, '#FEF08A', 28, 280);
        addFloat(310, boss.railY - 45, '🛡️ FORCE-FIELD VOLLEY!', '#FEF08A', 23);
      }
      return;
    }

    orb.x += orb.vx * dt;
    const destY = ringY[orb.targetLane];
    orb.y += (destY - orb.y) * Math.min(1, dt * 14);
    if (orb.x < 875) return;

    const vSpec = BOSS_VOLLEYS[boss.volleyIdx];
    if (!vSpec || orb.volleyIdx !== boss.volleyIdx || orb.label !== vSpec.orbLabel) {
      serveComparisonVolley();
      return;
    }
    const symbols = ['<', '=', '>'];
    const ok = orb.targetLane === vSpec.ans;
    runStats.volley++;
    logGrade({ wave: 9, bossPhase: 3, volley: boss.volleyIdx + 1, prompt: vSpec.orbLabel, selected: symbols[orb.targetLane], correct: ok });
    boss.volleyOrb = null;
    if (ok) {
      runStats.completedVolleys.add(boss.volleyIdx);
      boss.ringLitIdx = orb.targetLane;
      shakeTime = 0.25;
      sfxFanfare();
      score += 220;
      spawnParticles(875, destY, '#FEF08A', 44, 340);
      addFloat(760, destY - 34, `💥 VOLLEY ${boss.volleyIdx + 1}/${BOSS_VOLLEYS.length} HIT! +220`, '#FEF08A', 26);
      if (boss.volleyIdx < BOSS_VOLLEYS.length - 1) {
        boss.volleyIdx++;
        schedulePhase(() => { if (mode === 'boss' && boss.phase === 3) serveComparisonVolley(); }, 900);
      } else {
        runStats.bossMathComplete = true;
        schedulePhase(() => {
          score += 300;
          enterUfoArcadeBoss(false);
        }, 650);
      }
    } else {
      boss.ringWrongIdx = orb.targetLane;
      sfxWrong();
      addFloat(730, destY - 24, 'Check < , = , or > carefully! Serving again!', '#FDE68A', 21);
      schedulePhase(() => { if (mode === 'boss' && boss.phase === 3) serveComparisonVolley(); }, 800);
    }
  }

  function triggerArcadeRailDash() {
    if (arcadeBoss.dashCd > 0 || arcadeBoss.koTimer > 0) return;
    arcadeBoss.dashCd = 0.72;
    arcadeBoss.dashGlow = 0.36;
    arcadeBoss.stunTimer = 0;
    let dir = pointerPt.x >= arcadeBoss.turretX ? 1 : -1;
    const lockBeam = arcadeBoss.orbitalBeams[0];
    if (lockBeam && Math.abs(arcadeBoss.turretX - lockBeam.x) < 120) {
      dir = lockBeam.x > 640 ? -1 : 1;
    }
    let nextX = arcadeBoss.turretX + dir * 225;
    if (nextX < 315 || nextX > 965) nextX = arcadeBoss.turretX - dir * 225;
    arcadeBoss.turretTargetX = Math.max(315, Math.min(965, nextX));
    arcadeBoss.turretX = arcadeBoss.turretTargetX;
    sfxDeflect();
    shockRings.push({ x: arcadeBoss.turretX, y: arcadeBoss.turretY, r: 16, maxR: 78, color: '#67E8F9', life: 0.28, maxLife: 0.28 });
    addFloat(arcadeBoss.turretX, arcadeBoss.turretY - 58, '⚡ MAG-LEV DASH!', '#67E8F9', 20);
  }

  function damageSkylineDome(amount, label) {
    if (arcadeBoss.koTimer > 0 || arcadeBoss.dashGlow > 0.08) return;
    arcadeBoss.shields = Math.max(0, arcadeBoss.shields - amount);
    shieldRipple = 1.0;
    shakeTime = 0.24;
    sfxWrong();
    addFloat(W / 2, 488, `${label} (-${amount}🛡️ · ${arcadeBoss.shields}/${arcadeBoss.maxShields})`, '#FCA5A5', 21);
    if (arcadeBoss.shields > 0) return false;
    // Restart replaces both hazard lists. Stop walking the previous list immediately.
    enterUfoArcadeBoss(true);
    return true;
  }

  function damageArcadeMothership(rawDmg, hitX, hitY) {
    if (arcadeBoss.koTimer > 0 || arcadeBoss.hp <= 0) return;
    const shielded = arcadeBoss.shieldDrones.length > 0;
    const dmg = shielded ? rawDmg * 0.22 : rawDmg;
    const prevBar = Math.max(1, Math.ceil((arcadeBoss.hp / arcadeBoss.maxHp) * 5));
    arcadeBoss.hp = Math.max(0, arcadeBoss.hp - dmg);
    arcadeBoss.hitFlash = shielded ? 0.35 : 1.0;
    if (shielded && arcadeBoss.hp > 0) {
      spawnParticles(hitX, hitY, '#E879F9', 6, 150);
      return;
    }
    spawnParticles(hitX, hitY, '#FEF08A', 9, 200);
    if (arcadeBoss.hp <= 0) {
      arcadeBoss.koTimer = 0.01;
      runStats.arcadeDefeated = true;
      arcadeBoss.alienBombs = [];
      arcadeBoss.orbitalBeams = [];
      arcadeBoss.shieldDrones = [];
      shakeTime = 0.55;
      score += 800;
      sfxFanfare();
      shockRings.push({ x: arcadeBoss.x, y: arcadeBoss.y, r: 24, maxR: 260, color: '#FEF08A', life: 0.65, maxLife: 0.65 });
      spawnParticles(arcadeBoss.x, arcadeBoss.y, '#FDE047', 52, 360);
      addFloat(arcadeBoss.x, arcadeBoss.y - 40, '💥 ALIEN MOTHERSHIP DEFEATED! +800', '#FEF08A', 28);
      return;
    }
    const nextBar = Math.max(1, Math.ceil((arcadeBoss.hp / arcadeBoss.maxHp) * 5));
    arcadeBoss.activeBar = nextBar;
    if (nextBar < prevBar) {
      sfxFanfare();
      shakeTime = 0.32;
      shockRings.push({ x: arcadeBoss.x, y: arcadeBoss.y, r: 20, maxR: 165, color: '#E879F9', life: 0.42, maxLife: 0.42 });
      spawnArcadeShieldDrones(nextBar <= 2 ? 3 : 2);
      const barMsg = nextBar === 1 ? '💥 BAR 4 BROKEN — FINAL LIFE BAR (×1)!' : `💥 LIFE BAR BROKEN — ×${nextBar} BARS + SHIELD UFOS!`;
      addFloat(arcadeBoss.x, arcadeBoss.y - 54, barMsg, '#FEF08A', 24);
    }
  }

  function fireArcadeOverchargeBeam() {
    if (arcadeBoss.wideBeamCd > 0 || arcadeBoss.stunTimer > 0 || arcadeBoss.koTimer > 0) return;
    arcadeBoss.wideBeamCd = arcadeBoss.wideBeamMaxCd;
    LASER_BATTERY.recoil = 1.0;
    shakeTime = 0.22;
    sfxDeflect();
    const ang = Math.atan2(pointerPt.y - arcadeBoss.turretY, pointerPt.x - arcadeBoss.turretX);
    arcadeBoss.turretAngle = ang;
    const x1 = arcadeBoss.turretX + Math.cos(ang) * 90;
    const y1 = arcadeBoss.turretY + Math.sin(ang) * 90;
    const x2 = x1 + Math.cos(ang) * 980;
    const y2 = y1 + Math.sin(ang) * 980;
    shots.push({ x1, y1, x2, y2, kind: 'wide-laser', color: '#FEF08A', life: 0.34, maxLife: 0.34 });

    const distToSeg = (px, py) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };
    for (let i = arcadeBoss.alienBombs.length - 1; i >= 0; i--) {
      const bm = arcadeBoss.alienBombs[i];
      if (distToSeg(bm.x, bm.y) <= 58) {
        spawnParticles(bm.x, bm.y, '#4ADE80', 12, 200);
        arcadeBoss.alienBombs.splice(i, 1);
        score += 20;
      }
    }
    for (let i = arcadeBoss.shieldDrones.length - 1; i >= 0; i--) {
      const dr = arcadeBoss.shieldDrones[i];
      if (distToSeg(dr.x, dr.y) <= 64) {
        dr.hp = 0;
        shockRings.push({ x: dr.x, y: dr.y, r: 12, maxR: 72, color: '#E879F9', life: 0.3, maxLife: 0.3 });
        arcadeBoss.shieldDrones.splice(i, 1);
        score += 55;
      }
    }
    if (distToSeg(arcadeBoss.x, arcadeBoss.y) <= 135) {
      damageArcadeMothership(14, arcadeBoss.x, arcadeBoss.y);
      addFloat(arcadeBoss.x, arcadeBoss.y - 36, '⚡ PRISMATIC MEGA-BEAM!', '#FEF08A', 23);
    }
  }

  function spawnArcadeBombSalvo() {
    const enrage = 6 - arcadeBoss.activeBar;
    const count = enrage >= 4 ? 4 : enrage >= 2 ? 3 : 2;
    playTone(320, 180, 0.11, 'sawtooth', 0.09);
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.34;
      const aimX = arcadeBoss.turretX + (Math.random() - 0.5) * 240;
      const baseAng = Math.atan2(535 - (arcadeBoss.y + 42), aimX - arcadeBoss.x) + spread;
      const spd = 195 + enrage * 24;
      arcadeBoss.alienBombs.push({
        x: arcadeBoss.x + spread * 110,
        y: arcadeBoss.y + 44,
        vx: Math.cos(baseAng) * spd,
        vy: Math.max(120, Math.sin(baseAng) * spd),
        r: 15,
        spin: Math.random() * 6.28
      });
    }
  }

  function spawnArcadeOrbitalLaser() {
    const lockX = Math.max(315, Math.min(965, arcadeBoss.turretX));
    playTone(620, 880, 0.14, 'square', 0.09);
    arcadeBoss.orbitalBeams.push({
      x: lockX,
      warnTimer: arcadeBoss.activeBar <= 2 ? 0.96 : 1.18,
      fireTimer: 0.52,
      didHit: false
    });
    if (arcadeBoss.activeBar === 1) {
      const offset = lockX > 640 ? -210 : 210;
      arcadeBoss.orbitalBeams.push({ x: lockX + offset, warnTimer: 1.08, fireTimer: 0.52, didHit: false });
    }
  }

  function stepArcadeMothershipMotion(dt) {
    const enrage = 6 - arcadeBoss.activeBar;
    const speedMult = 1 + (enrage - 1) * 0.16;
    arcadeBoss.flightT += dt * speedMult;
    arcadeBoss.hitFlash = Math.max(0, arcadeBoss.hitFlash - dt * 4.2);
    arcadeBoss.warpFlash = Math.max(0, arcadeBoss.warpFlash - dt * 3.2);
    arcadeBoss.displayHp += (arcadeBoss.hp - arcadeBoss.displayHp) * Math.min(1, dt * 7.5);

    arcadeBoss.warpCd -= dt;
    if (arcadeBoss.warpCd <= 0 && arcadeBoss.activeBar <= 3) {
      arcadeBoss.warpCd = arcadeBoss.activeBar === 1 ? 3.4 : 4.6;
      arcadeBoss.flightT += 1.65;
      arcadeBoss.warpFlash = 1.0;
      shockRings.push({ x: arcadeBoss.x, y: arcadeBoss.y, r: 22, maxR: 120, color: '#E879F9', life: 0.28, maxLife: 0.28 });
    }

    arcadeBoss.x = 640 + Math.sin(arcadeBoss.flightT * 1.15) * 355;
    arcadeBoss.y = 212 + Math.sin(arcadeBoss.flightT * 2.3) * 44;

    arcadeBoss.bombCd -= dt;
    if (arcadeBoss.bombCd <= 0) {
      arcadeBoss.bombCd = Math.max(0.88, 1.68 - enrage * 0.16);
      spawnArcadeBombSalvo();
    }
    arcadeBoss.orbitalCd -= dt;
    if (arcadeBoss.orbitalCd <= 0) {
      arcadeBoss.orbitalCd = Math.max(2.35, 3.85 - enrage * 0.30);
      spawnArcadeOrbitalLaser();
    }
  }

  function stepArcadePlayerAndHelpers(dt) {
    arcadeBoss.dashCd = Math.max(0, arcadeBoss.dashCd - dt);
    arcadeBoss.dashGlow = Math.max(0, arcadeBoss.dashGlow - dt);
    arcadeBoss.stunTimer = Math.max(0, arcadeBoss.stunTimer - dt);
    arcadeBoss.wideBeamCd = Math.max(0, arcadeBoss.wideBeamCd - dt);
    arcadeBoss.fireCd = Math.max(0, arcadeBoss.fireCd - dt);

    const moveDir = (arcadeBoss.keys.right ? 1 : 0) - (arcadeBoss.keys.left ? 1 : 0);
    if (moveDir !== 0 && arcadeBoss.stunTimer <= 0) {
      arcadeBoss.turretTargetX = Math.max(315, Math.min(965, arcadeBoss.turretTargetX + moveDir * 490 * dt));
    }
    arcadeBoss.turretX += (arcadeBoss.turretTargetX - arcadeBoss.turretX) * Math.min(1, dt * 16);
    arcadeBoss.turretAngle = Math.atan2(pointerPt.y - arcadeBoss.turretY, pointerPt.x - arcadeBoss.turretX);

    if (pointerDown && arcadeBoss.fireCd <= 0 && arcadeBoss.stunTimer <= 0) {
      arcadeBoss.fireCd = 0.145;
      LASER_BATTERY.recoil = 0.72;
      sfxZap();
      const ang = arcadeBoss.turretAngle;
      const mx = arcadeBoss.turretX + Math.cos(ang) * 90;
      const my = arcadeBoss.turretY + Math.sin(ang) * 90;
      arcadeBoss.playerBolts.push({ x: mx, y: my, vx: Math.cos(ang) * 1160, vy: Math.sin(ang) * 1160, dmg: 1.6, life: 0.95 });
    }

    arcadeBoss.helperCd -= dt;
    if (arcadeBoss.helperCd <= 0 && arcadeBoss.alienBombs.length > 0) {
      arcadeBoss.helperCd = 1.45;
      const pad = TOWER_PADS[Math.floor(worldClock * 3) % TOWER_PADS.length];
      const lowBomb = arcadeBoss.alienBombs.find((bm) => bm.y > 260 && Math.hypot(bm.x - pad.x, bm.y - pad.y) <= 430);
      if (lowBomb) {
        pushMiniCannonShot(pad, lowBomb.x, lowBomb.y);
        spawnParticles(lowBomb.x, lowBomb.y, '#38BDF8', 10, 175);
        const bIdx = arcadeBoss.alienBombs.indexOf(lowBomb);
        if (bIdx !== -1) arcadeBoss.alienBombs.splice(bIdx, 1);
      }
    }
  }

  function stepArcadeBoltsAndBombs(dt) {
    for (let i = arcadeBoss.playerBolts.length - 1; i >= 0; i--) {
      const bt = arcadeBoss.playerBolts[i];
      bt.x += bt.vx * dt;
      bt.y += bt.vy * dt;
      bt.life -= dt;
      if (bt.life <= 0 || bt.x < -30 || bt.x > W + 30 || bt.y < -30 || bt.y > H + 30) {
        arcadeBoss.playerBolts.splice(i, 1);
        continue;
      }
      const hitBombIdx = arcadeBoss.alienBombs.findIndex((bm) => Math.hypot(bt.x - bm.x, bt.y - bm.y) <= bm.r + 13);
      if (hitBombIdx !== -1) {
        const bm = arcadeBoss.alienBombs[hitBombIdx];
        arcadeBoss.alienBombs.splice(hitBombIdx, 1);
        arcadeBoss.playerBolts.splice(i, 1);
        score += 20;
        spawnParticles(bm.x, bm.y, '#4ADE80', 12, 195);
        continue;
      }
      const hitDroneIdx = arcadeBoss.shieldDrones.findIndex((dr) => Math.hypot((bt.x - dr.x) * 0.8, bt.y - dr.y) <= 44);
      if (hitDroneIdx !== -1) {
        const dr = arcadeBoss.shieldDrones[hitDroneIdx];
        dr.hp -= 1;
        dr.recoil = 1.0;
        arcadeBoss.playerBolts.splice(i, 1);
        spawnParticles(bt.x, bt.y, '#E879F9', 9, 175);
        if (dr.hp <= 0) {
          sfxPop();
          score += 65;
          shockRings.push({ x: dr.x, y: dr.y, r: 12, maxR: 72, color: '#E879F9', life: 0.3, maxLife: 0.3 });
          arcadeBoss.shieldDrones.splice(hitDroneIdx, 1);
          if (arcadeBoss.shieldDrones.length === 0) addFloat(arcadeBoss.x, arcadeBoss.y + 70, '🔓 MOTHERSHIP SHIELD DOWN!', '#6EE7B7', 22);
        }
        continue;
      }
      if (Math.hypot((bt.x - arcadeBoss.x) * 0.64, bt.y - arcadeBoss.y) <= 84) {
        damageArcadeMothership(bt.dmg, bt.x, bt.y);
        arcadeBoss.playerBolts.splice(i, 1);
      }
    }

    for (let i = arcadeBoss.alienBombs.length - 1; i >= 0; i--) {
      const bm = arcadeBoss.alienBombs[i];
      bm.x += bm.vx * dt;
      bm.y += bm.vy * dt;
      bm.spin += dt * 5;
      if (Math.hypot(bm.x - arcadeBoss.turretX, bm.y - arcadeBoss.turretY) <= 52) {
        arcadeBoss.alienBombs.splice(i, 1);
        if (damageSkylineDome(1, '💥 PLASMA BOMB HIT TURRET!')) return;
      } else if (bm.y >= 526) {
        spawnParticles(bm.x, 526, '#FB7185', 16, 210);
        arcadeBoss.alienBombs.splice(i, 1);
        if (damageSkylineDome(1, '💥 PLASMA BOMB HIT SKYLINE DOME!')) return;
      }
    }
  }

  function stepArcadeDronesAndOrbitalBeams(dt) {
    for (const dr of arcadeBoss.shieldDrones) {
      dr.recoil = Math.max(0, dr.recoil - dt * 6);
      dr.x = Math.max(95, Math.min(W - 95, arcadeBoss.x + dr.offX + Math.sin(worldClock * 2.8 + dr.phase) * 32));
      dr.y = arcadeBoss.y + dr.offY + Math.cos(worldClock * 3.1 + dr.phase) * 16;
    }

    for (let i = arcadeBoss.orbitalBeams.length - 1; i >= 0; i--) {
      const ob = arcadeBoss.orbitalBeams[i];
      if (ob.warnTimer > 0) {
        ob.warnTimer -= dt;
        if (ob.warnTimer <= 0) {
          playTone(180, 92, 0.26, 'sawtooth', 0.16);
          shakeTime = Math.max(shakeTime, 0.18);
        }
        continue;
      }
      ob.fireTimer -= dt;
      if (!ob.didHit && Math.abs(arcadeBoss.turretX - ob.x) <= 50 && arcadeBoss.dashGlow <= 0.05) {
        ob.didHit = true;
        arcadeBoss.stunTimer = 1.0;
        addFloat(arcadeBoss.turretX, arcadeBoss.turretY - 62, '⚡ EMP STUN 1.0s! DODGE RAIL!', '#FCA5A5', 21);
        if (damageSkylineDome(2, '⚡ ORBITAL MEGA-LASER HIT!')) return;
      }
      if (ob.fireTimer <= 0) arcadeBoss.orbitalBeams.splice(i, 1);
    }
  }

  function updateArcadeBossArena(dt) {
    if (arcadeBoss.koTimer > 0) {
      arcadeBoss.koTimer += dt;
      arcadeBoss.displayHp = 0;
      if (Math.random() < 0.45) {
        spawnParticles(arcadeBoss.x + (Math.random() - 0.5) * 220, arcadeBoss.y + (Math.random() - 0.5) * 90, '#FEF08A', 10, 240);
      }
      if (arcadeBoss.koTimer >= 1.35) {
        mode = 'ending';
        ending.active = true;
        ending.timer = 0;
        ending.rainbowR = 40;
        sfxFanfare();
      }
      return;
    }
    stepArcadeMothershipMotion(dt);
    stepArcadePlayerAndHelpers(dt);
    stepArcadeBoltsAndBombs(dt);
    if (mode === 'arcade-boss') stepArcadeDronesAndOrbitalBeams(dt);
  }

  function stepSingleSkyUfo(u, dt) {
    u.flightT += dt;
    u.recoil = Math.max(0, u.recoil - dt * 6);
    if (u.warpIn < 1) u.warpIn = Math.min(1, u.warpIn + dt * 3.4);

    if (u.flightKind === 'orbit') {
      const prevX = u.x;
      u.x = u.anchorX + Math.sin(u.flightT * 1.28 + u.phase) * 46;
      u.y = u.anchorY + Math.sin(u.flightT * 2.15 + u.phase) * 22;
      const vx = (u.x - prevX) / Math.max(0.001, dt);
      u.bankAngle = Math.max(-0.15, Math.min(0.15, vx * 0.0014));
      return 'active';
    }

    u.x += u.dir * u.speed * dt;
    const rawY = u.baseY + Math.sin(u.flightT * u.swayFreq + u.phase) * u.swayAmp;
    const minY = mode === 'boss' && boss.phase === 1 ? 236 : 140;
    u.y = Math.max(minY, Math.min(418, rawY));
    const vy = Math.cos(u.flightT * u.swayFreq + u.phase) * u.swayAmp * u.swayFreq;
    u.bankAngle = Math.max(-0.18, Math.min(0.18, u.dir * 0.07 + vy * 0.0009));

    if ((u.dir > 0 && u.x > W + 86) || (u.dir < 0 && u.x < -86)) {
      if (u.match) {
        u.dir *= -1;
        u.x = u.dir > 0 ? -70 : W + 70;
        u.baseY = SKY_BANDS[randInt(0, SKY_BANDS.length - 1)];
        streak = 0;
        shieldRipple = 1.0;
        addFloat(W / 2, 465, `🛸 Target UFO ${u.val} banked around — Zap it!`, '#FDE68A', 19);
        return 'active';
      }
      waveSolvedVals.add(u.val);
      score += 20;
      addFloat(u.dir > 0 ? 1165 : 115, u.y, `Safe Pass (${u.val}) +20`, '#93C5FD', 17);
      return 'exited';
    }
    return 'active';
  }

  function updateSkylineUfosAndTurrets(dt) {
    if (spawnQueue.length > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const nextU = spawnQueue.shift();
        spawnTimer = nextU.flightKind === 'orbit' ? 0.24 : 1.15;
        activeUfos.push(nextU);
        if (nextU.flightKind === 'orbit') {
          shockRings.push({ x: nextU.anchorX, y: nextU.anchorY, r: 8, maxR: 62, color: '#38BDF8', life: 0.28, maxLife: 0.28 });
        }
      }
    }

    for (let i = activeUfos.length - 1; i >= 0; i--) {
      if (stepSingleSkyUfo(activeUfos[i], dt) === 'exited') activeUfos.splice(i, 1);
    }

    LASER_BATTERY.fireCd = Math.max(0, LASER_BATTERY.fireCd - dt);
    if (pointerDown && LASER_BATTERY.fireCd <= 0 && (mode === 'defense' || (mode === 'boss' && boss.phase === 1))) {
      for (let i = activeUfos.length - 1; i >= 0; i--) {
        const u = activeUfos[i];
        if (Math.hypot((pointerPt.x - u.x) * 0.74, pointerPt.y - u.y) <= 56) {
          LASER_BATTERY.fireCd = 0.21;
          LASER_BATTERY.angle = Math.atan2(u.y - LASER_BATTERY.y, u.x - LASER_BATTERY.x);
          hitUfo(u, LASER_BATTERY.x, LASER_BATTERY.y, false, null);
          break;
        }
      }
    }

    const reqMode = requiredTowerMode();
    if (reqMode) {
      for (const pad of TOWER_PADS) {
        if (!pad.built || pad.mode !== reqMode) continue;
        pad.cd = Math.max(0, pad.cd - dt);
        if (pad.cd > 0) continue;
        const target = activeUfos.find((u) => u.match && u.x >= 40 && u.x <= W - 40 && Math.hypot(u.x - pad.x, u.y - pad.y) <= pad.range);
        if (target) {
          pad.cd = pad.level >= 2 ? 0.62 : 1.05;
          pad.angle = Math.atan2(target.y - pad.y, target.x - pad.x);
          hitUfo(target, pad.x, pad.y, true, pad);
        }
      }
    }

    const remainingTargets = activeUfos.some((u) => u.match) || spawnQueue.some((u) => u.match);
    if (!remainingTargets) {
      activeUfos = [];
      if (mode === 'boss' && boss.phase === 1) {
        runStats.bossEscortsDone = true;
        loadBossStage(2);
      } else if (mode === 'defense') {
        const pl = WAVES[waveIdx].plot;
        runStats.completedWaves.add(WAVES[waveIdx].wave);
        mode = 'plot';
        plotRevealedTicks = new Set();
        plotChallenge = { ...pl, hoverTick: 5, solved: false, flashTimer: 0 };
        sfxFanfare();
        addFloat(W / 2, 180, `⚡ SKY WAVE ${WAVES[waveIdx].wave} CLEARED! PLOT THE SIGNAL UFO ON THE RADAR LINE!`, '#6EE7B7', 23);
        syncCalmUi();
      }
    }
  }

  function update(dt) {
    worldClock += dt;
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    updateFxAndTimers(dt);
    if (calmMode || paused || mode === 'title' || mode === 'plot') return;

    if (mode === 'ending') {
      ending.timer += dt;
      if (ending.rainbowR < 1750) ending.rainbowR += 950 * dt;
      if (Math.random() < 0.5) {
        const cols = ['#FDE047', '#38BDF8', '#4ADE80', '#F472B6', '#FB923C'];
        particles.push({
          x: Math.random() * W,
          y: -10,
          vx: (Math.random() - 0.5) * 90,
          vy: 95 + Math.random() * 100,
          r: 4.5,
          color: cols[Math.floor(Math.random() * cols.length)],
          life: 2.2,
          maxLife: 2.2
        });
      }
      return;
    }

    if (mode === 'arcade-boss') {
      updateArcadeBossArena(dt);
      return;
    }
    if (mode === 'boss' && boss.phase === 2) {
      boss.orderLocks.forEach((lk) => { lk.recoil = Math.max(0, lk.recoil - dt * 6); });
      return;
    }
    if (mode === 'boss' && boss.phase === 3) {
      updateBossVolleyStep(dt);
      return;
    }
    updateSkylineUfosAndTurrets(dt);
  }

  function drawCosmicSkylineBackdrop() {
    const bgImg = ART.skylineBg;
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      const skyG = ctx.createLinearGradient(0, 0, 0, H);
      skyG.addColorStop(0, '#040B24');
      skyG.addColorStop(0.65, '#1B1447');
      skyG.addColorStop(1, '#0F172A');
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, W, H);
    }

    // Dynamic stage atmosphere tint (Waves 4-6 warm dusk aurora, Waves 7-8 / Boss cosmic magenta nebula)
    if (mode === 'arcade-boss') {
      ctx.fillStyle = 'rgba(157, 23, 77, 0.18)';
      ctx.fillRect(0, 0, W, 540);
    } else if (mode === 'boss' || waveIdx >= 6) {
      ctx.fillStyle = 'rgba(126, 34, 206, 0.16)';
      ctx.fillRect(0, 0, W, 540);
    } else if (waveIdx >= 3 && mode !== 'ending') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.10)';
      ctx.fillRect(0, 0, W, 540);
    }

    // Twinkling cosmic stars + sweeping rooftop defense searchlights
    ctx.save();
    for (const st of STAR_FIELD) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(worldClock * 1.9 + st.phase));
      ctx.fillStyle = `rgba(224, 242, 254, ${tw.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const [bx, phase, col] of [[190, 0.3, 'rgba(56, 189, 248, 0.08)'], [1090, 2.1, 'rgba(168, 85, 247, 0.08)']]) {
      const ang = -Math.PI * 0.5 + Math.sin(worldClock * 0.65 + phase) * 0.42;
      ctx.save();
      ctx.translate(bx, 615);
      ctx.rotate(ang);
      const beamG = ctx.createLinearGradient(0, 0, 520, 0);
      beamG.addColorStop(0, col);
      beamG.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(520, -68); ctx.lineTo(520, 68); ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Translucent City Skyline Energy Dome Shield Horizon
    ctx.strokeStyle = shieldRipple > 0 ? `rgba(250, 204, 21, ${(0.35 + shieldRipple * 0.5).toFixed(3)})` : 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = shieldRipple > 0 ? 4 : 2.2;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -worldClock * 26;
    ctx.beginPath();
    ctx.moveTo(0, 528);
    ctx.quadraticCurveTo(W * 0.5, 472, W, 528);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawRooftopDefenseSpire(cx, topY, halfW, accentCol) {
    ctx.save();
    const roofY = topY + 18;
    const h = H - roofY;
    const bGrad = ctx.createLinearGradient(cx - halfW, roofY, cx + halfW, H);
    bGrad.addColorStop(0, '#1E293B');
    bGrad.addColorStop(0.45, '#0F172A');
    bGrad.addColorStop(1, '#020617');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.2;

    // Stepped futuristic skyscraper crown + armored rooftop cornice ledge
    ctx.beginPath();
    ctx.roundRect(cx - halfW, roofY + 12, halfW * 2, h, [8, 8, 0, 0]);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(cx - halfW - 7, roofY, (halfW + 7) * 2, 15, 5);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan architectural energy strips & warm/cyan skyscraper windows
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.fillRect(cx - 4, roofY + 20, 8, Math.max(12, h - 24));
    const cols = [-halfW + 10, halfW - 22];
    for (let wy = roofY + 26; wy < H - 14; wy += 18) {
      for (const wx of cols) {
        ctx.fillStyle = ((wy + Math.round(cx)) % 36 === 0) ? 'rgba(253, 224, 71, 0.78)' : 'rgba(103, 232, 249, 0.62)';
        ctx.fillRect(cx + wx, wy, 12, 6);
      }
    }
    ctx.restore();
  }

  function drawPolygonRing(cx, cy, sides, radius, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawAlienUfo(x, y, val, opts = {}) {
    const isShieldLock = Boolean(opts.isShieldLock);
    const recoil = opts.recoil || 0;
    const hpRatio = opts.hpRatio !== undefined ? opts.hpRatio : 1;
    const bankAngle = opts.bankAngle || 0;
    const warpSc = opts.warpIn !== undefined ? opts.warpIn : 1;
    const bob = Math.sin(worldClock * 4.4 + val * 0.17) * 3.4;
    const sc = (1 + recoil * 0.15) * (0.35 + 0.65 * warpSc);
    const uw = 142;
    const uh = 69;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(sc, sc);

    // Subtle alien anti-gravity tractor ring shimmer beneath the saucer
    const beamPulse = 0.18 + 0.10 * Math.sin(worldClock * 7 + val);
    const beamCol = isShieldLock ? `rgba(232, 121, 249, ${beamPulse.toFixed(3)})` : `rgba(56, 189, 248, ${beamPulse.toFixed(3)})`;
    ctx.fillStyle = beamCol;
    ctx.beginPath();
    ctx.moveTo(-22, 18); ctx.lineTo(22, 18); ctx.lineTo(38, 48); ctx.lineTo(-38, 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isShieldLock ? 'rgba(240, 171, 252, 0.45)' : 'rgba(74, 222, 128, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 38, 28, 6, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.save();
    ctx.rotate(bankAngle);
    const spr = isShieldLock ? ART.ufoLock : ART.ufoScout;
    if (spr && spr.complete && spr.naturalWidth > 0) {
      if (hpRatio < 1) {
        ctx.shadowColor = '#FDE047';
        ctx.shadowBlur = 14;
      }
      ctx.drawImage(spr, -uw / 2, -uh / 2, uw, uh);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = isShieldLock ? '#7E22CE' : '#0284C7';
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 4, 62, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // High-contrast dark-glass LED 3-digit number display mounted cleanly across the saucer core
    const numTxt = String(val);
    ctx.font = '900 22px system-ui, sans-serif';
    const boxW = Math.max(54, ctx.measureText(numTxt).width + 20);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.strokeStyle = hpRatio < 1 ? '#FDE047' : (isShieldLock ? '#F0ABFC' : '#4ADE80');
    ctx.lineWidth = 2.3;
    ctx.beginPath(); ctx.roundRect(-boxW / 2, -12, boxW, 27, 9); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(numTxt, 0, 9);

    if (!isShieldLock && hpRatio < 1) {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.94)';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(-40, -48, 80, 17, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.fillText('⚡ 1 HIT LEFT!', 0, -36);
    }
    ctx.restore();
  }

  function drawBuiltCannonTurret(pad, reqMode) {
    const isTuned = reqMode && pad.mode === reqMode;
    const needsTune = reqMode && pad.mode !== reqMode;

    // Upward sky-defense radar dome arc fanning above the rooftop cannon
    ctx.strokeStyle = isTuned ? 'rgba(56, 189, 248, 0.22)' : 'rgba(251, 191, 36, 0.16)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, pad.range, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = pad.level >= 2 ? '#FACC15' : (isTuned ? '#38BDF8' : '#F59E0B');
    ctx.lineWidth = pad.level >= 2 ? 3.4 : 2.6;
    drawPolygonRing(0, 0, 6, 32, Math.PI / 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isTuned ? 'rgba(14, 116, 144, 0.88)' : 'rgba(51, 65, 85, 0.88)';
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
    if (pad.level >= 2) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 37 + Math.sin(worldClock * 6) * 1.5, 0, Math.PI * 2); ctx.stroke();
    }

    const cw = pad.level >= 2 ? 100 : 92;
    const ch = pad.level >= 2 ? 64 : 59;
    const kick = (pad.recoil || 0) * 6.5;
    ctx.save();
    ctx.rotate(pad.angle);
    const cImg = ART.miniCannonTurret;
    if (cImg && cImg.complete && cImg.naturalWidth > 0) {
      ctx.drawImage(cImg, -MINI_CANNON_PIVOT_X * cw - kick, -ch / 2, cw, ch);
    } else {
      ctx.fillStyle = '#0E7490';
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-kick, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    const badgeTxt = pad.level >= 2 ? `★ ${pad.mode}` : `[ ${pad.mode} ]`;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.94)';
    ctx.strokeStyle = isTuned ? '#4ADE80' : '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-28, 26, 56, 20, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isTuned ? '#6EE7B7' : '#FEF08A';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeTxt, 0, 40.5);

    if (needsTune && mode !== 'title') {
      const pulse = 1 + Math.sin(worldClock * 7) * 0.08;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(-46, -56, 92, 20, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 10.8px system-ui, sans-serif';
      ctx.fillText(`CLICK → [${reqMode}]`, 0, -42);
      ctx.restore();
    } else if (!reqMode && mode !== 'title') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.beginPath(); ctx.roundRect(-46, -52, 92, 17, 6); ctx.fill();
      ctx.fillStyle = '#93C5FD';
      ctx.font = '800 9.8px system-ui, sans-serif';
      ctx.fillText('ORDER STANDBY', 0, -40);
    }
  }

  function drawUnbuiltCannonPad() {
    const canBuy = energy >= 50;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = canBuy ? '#4ADE80' : '#64748B';
    ctx.lineWidth = 2.6;
    drawPolygonRing(0, 0, 6, 33, Math.PI / 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = canBuy ? 'rgba(74, 222, 128, 0.76)' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -worldClock * 24;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = canBuy ? '#4ADE80' : '#CBD5E1';
    ctx.font = '900 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+ CANNON', 0, -2);
    ctx.fillStyle = canBuy ? '#FEF08A' : '#94A3B8';
    ctx.fillText('50⚡', 0, 12);
  }

  function drawSingleRooftopCannon(pad, reqMode) {
    drawRooftopDefenseSpire(pad.x, pad.y, 44, pad.built ? '#38BDF8' : '#475569');
    ctx.save();
    ctx.translate(pad.x, pad.y);
    const hoverG = ctx.createRadialGradient(0, 4, 6, 0, 4, 46);
    hoverG.addColorStop(0, pad.built ? 'rgba(56, 189, 248, 0.36)' : 'rgba(74, 222, 128, 0.25)');
    hoverG.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = hoverG;
    ctx.beginPath(); ctx.arc(0, 4, 46, 0, Math.PI * 2); ctx.fill();
    if (pad.built) drawBuiltCannonTurret(pad, reqMode);
    else drawUnbuiltCannonPad();
    ctx.restore();
  }

  function drawFuturisticWideLaserTurret(tx, ty, angle, opts = {}) {
    const recoil = opts.recoil || 0;
    const showSight = Boolean(opts.showSight);
    const onSkyscraper = opts.onSkyscraper !== false;
    if (onSkyscraper) drawRooftopDefenseSpire(tx, ty, 66, '#38BDF8');

    ctx.save();
    ctx.translate(tx, ty);
    const baseGlow = ctx.createRadialGradient(0, 6, 10, 0, 6, 78);
    baseGlow.addColorStop(0, 'rgba(56, 189, 248, 0.44)');
    baseGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath(); ctx.arc(0, 6, 78, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    drawPolygonRing(0, 0, 8, 56, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    drawPolygonRing(0, 0, 8, 45, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(worldClock * 1.4);
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.68)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    if (showSight && mode !== 'title') {
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -worldClock * 48;
      ctx.beginPath(); ctx.moveTo(96, 0); ctx.lineTo(290, 0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const lw = 164;
    const lh = 117;
    const kick = recoil * 11;
    ctx.save();
    ctx.rotate(angle);
    if (recoil > 0.15) {
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 18;
    }
    const lImg = ART.wideLaserTurret;
    if (lImg && lImg.complete && lImg.naturalWidth > 0) {
      ctx.drawImage(lImg, -WIDE_LASER_PIVOT_X * lw - kick, -lh / 2, lw, lh);
    } else {
      ctx.fillStyle = '#1D4ED8';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-36 - kick, -34, 72, 68, 14); ctx.fill(); ctx.stroke();
    }
    ctx.shadowBlur = 0;

    const lensPulse = 0.55 + 0.45 * Math.sin(worldClock * 9);
    ctx.fillStyle = `rgba(165, 243, 252, ${lensPulse.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(93 - kick, 0, 6.5 + recoil * 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function renderSkylineDefenseArena() {
    const reqMode = requiredTowerMode();
    for (const pad of TOWER_PADS) drawSingleRooftopCannon(pad, reqMode);

    drawFuturisticWideLaserTurret(LASER_BATTERY.x, LASER_BATTERY.y, LASER_BATTERY.angle, {
      recoil: LASER_BATTERY.recoil,
      showSight: true,
      onSkyscraper: true
    });

    for (const u of activeUfos) {
      drawAlienUfo(u.x, u.y, u.val, {
        recoil: u.recoil,
        hpRatio: u.hp / u.maxHp,
        bankAngle: u.bankAngle || 0,
        warpIn: u.warpIn
      });
    }

    if (mode !== 'title') {
      const hov = activeUfos.find((u) => Math.hypot((pointerPt.x - u.x) * 0.74, pointerPt.y - u.y) <= 56);
      if (hov) {
        ctx.save();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.ellipse(hov.x, hov.y + 2, 68, 36, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function renderNumberLinePlotBonus() {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(110, 150, 1060, 365, 22); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    drawFittedText(`🎯 SKYLINE RADAR LOCK: PLOT UFO ${plotChallenge.value}!`, W / 2, 208, 980, 28, 900);
    ctx.fillStyle = '#BAE6FD';
    drawFittedText('Click the exact tick mark on the Skyline Radar Number Line where this Signal UFO belongs!', W / 2, 244, 980, 17, 800);

    drawAlienUfo(W / 2, 300, plotChallenge.value);

    const nlX = 180;
    const nlW = 920;
    const nlY = 415;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(nlX, nlY); ctx.lineTo(nlX + nlW, nlY); ctx.stroke();

    for (let t = 0; t <= 10; t++) {
      const tx = nlX + (t / 10) * nlW;
      const isMajor = t === 0 || t === 5 || t === 10;
      const isHover = plotChallenge.hoverTick === t;
      ctx.strokeStyle = isHover ? '#FDE047' : '#38BDF8';
      ctx.lineWidth = isMajor || isHover ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(tx, nlY - (isMajor ? 22 : 14));
      ctx.lineTo(tx, nlY + (isMajor ? 22 : 14));
      ctx.stroke();

      if (isHover) {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.arc(tx, nlY, 11, 0, Math.PI * 2); ctx.fill();
      }
      if (isMajor || (plotChallenge.solved && t === plotChallenge.targetTick)) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(plotChallenge.min + t * plotChallenge.step), tx, nlY + 48);
      }
    }
  }

  function drawBossVolleyArena() {
    const ringY = [175, 315, 455];
    const symbols = ['<', '=', '>'];
    let aimed = 0;
    let bestD = Infinity;
    ringY.forEach((ry, idx) => { const d = Math.abs(boss.railY - ry); if (d < bestD) { bestD = d; aimed = idx; } });

    drawRooftopDefenseSpire(225, 495, 52, '#38BDF8');
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(225, 148); ctx.lineTo(225, 495); ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(225, 148); ctx.lineTo(225, 495); ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(318, boss.railY); ctx.lineTo(875, ringY[aimed]); ctx.stroke();
    ctx.restore();

    const volleyAng = Math.atan2(ringY[aimed] - boss.railY, 875 - 225) * 0.35;
    drawFuturisticWideLaserTurret(225, boss.railY, volleyAng, {
      recoil: boss.shieldFlash * 0.7,
      showSight: false,
      onSkyscraper: false
    });

    ctx.save();
    ctx.translate(225, boss.railY);
    ctx.strokeStyle = boss.shieldFlash > 0.2 ? '#FFFFFF' : '#67E8F9';
    ctx.lineWidth = boss.shieldFlash > 0.2 ? 8 : 5;
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(24, 0, 86, -0.78, 0.78); ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 3; i++) {
      const isLit = boss.ringLitIdx === i;
      const isWrong = boss.ringWrongIdx === i;
      const isAim = aimed === i;
      ctx.save();
      ctx.translate(875, ringY[i]);
      if (isLit) ctx.scale(1.22, 1.22);
      ctx.strokeStyle = isLit ? '#FFFFFF' : isWrong ? '#FB7185' : isAim ? '#FEF08A' : '#D97706';
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.ellipse(0, 0, 38, 50, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(symbols[i], 0, 11);
      ctx.restore();
    }

    const orb = boss.volleyOrb;
    if (orb) {
      ctx.save();
      ctx.translate(orb.x, orb.y);
      ctx.font = '900 18px system-ui, sans-serif';
      const tw = ctx.measureText(orb.label).width;
      ctx.fillStyle = orb.state === 'returning' ? '#15803D' : '#581C87';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-tw / 2 - 18, -26, tw + 36, 52, 26); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(orb.label, 0, 7);
      ctx.restore();
    }
  }

  function renderBossArena() {
    const mx = boss.phase === 1 ? 640 + Math.sin(worldClock * 1.1) * 140 : 1055;
    const my = (boss.phase === 1 ? 168 : 258) + Math.sin(worldClock * 2.3) * 13;

    if (boss.phase === 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      for (const lk of boss.orderLocks) {
        if (!lk.popped) {
          ctx.beginPath(); ctx.moveTo(mx - 60, my + 10); ctx.lineTo(lk.x, lk.y); ctx.stroke();
        }
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(mx, my);
    const mGlow = ctx.createRadialGradient(0, 10, 22, 0, 10, 195);
    mGlow.addColorStop(0, 'rgba(232, 121, 249, 0.38)');
    mGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath(); ctx.arc(0, 10, 195, 0, Math.PI * 2); ctx.fill();

    const mImg = ART.bossMothership;
    if (mImg && mImg.complete && mImg.naturalWidth > 0) {
      const mw = boss.phase === 1 ? 300 : 350;
      const mh = boss.phase === 1 ? 157 : 183;
      ctx.drawImage(mImg, -mw / 2, -mh / 2, mw, mh);
    } else {
      ctx.fillStyle = '#4C1D95';
      ctx.strokeStyle = '#F0ABFC';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, 130, 68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    if (boss.phase === 2) {
      for (const pad of TOWER_PADS) drawSingleRooftopCannon(pad, null);
      const aimAng = Math.atan2(pointerPt.y - LASER_BATTERY.y, pointerPt.x - LASER_BATTERY.x);
      drawFuturisticWideLaserTurret(LASER_BATTERY.x, LASER_BATTERY.y, aimAng, {
        recoil: LASER_BATTERY.recoil,
        showSight: true,
        onSkyscraper: true
      });
      for (const lk of boss.orderLocks) {
        if (!lk.popped) {
          drawAlienUfo(lk.x, lk.y + Math.sin(worldClock * 3 + lk.val) * 8, lk.val, {
            isShieldLock: true,
            recoil: lk.recoil
          });
        }
      }
      return;
    }

    if (boss.phase === 3) drawBossVolleyArena();
  }

  function drawArcadeShieldAndBeamHud() {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = arcadeBoss.shields <= 3 ? '#FB7185' : '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(22, 104, 270, 34, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🛡️ DOME', 32, 125);
    for (let i = 0; i < arcadeBoss.maxShields; i++) {
      const lit = i < arcadeBoss.shields;
      ctx.fillStyle = lit ? (arcadeBoss.shields <= 3 ? '#FB7185' : '#38BDF8') : 'rgba(51, 65, 85, 0.7)';
      ctx.beginPath(); ctx.roundRect(92 + i * 19, 113, 14, 16, 4); ctx.fill();
    }

    const ready = arcadeBoss.wideBeamCd <= 0 && arcadeBoss.stunTimer <= 0;
    const pct = 1 - Math.min(1, arcadeBoss.wideBeamCd / arcadeBoss.wideBeamMaxCd);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = ready ? '#FACC15' : '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(1012, 104, 248, 34, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ready ? 'rgba(250, 204, 21, 0.28)' : 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath(); ctx.roundRect(1015, 107, 242 * pct, 28, 8); ctx.fill();
    ctx.fillStyle = ready ? '#FEF08A' : '#94A3B8';
    drawFittedText(ready ? '⚡ WIDE BEAM READY [E]' : `⚡ BEAM CHARGING ${Math.ceil(arcadeBoss.wideBeamCd)}s`, 1136, 126, 232, 12.5, 900);
    ctx.restore();
  }

  function drawArcadeFiveLayerLifeBar() {
    const perBar = arcadeBoss.maxHp / 5;
    const activeIdx = arcadeBoss.hp <= 0 ? 1 : Math.max(1, Math.min(5, Math.ceil(arcadeBoss.hp / perBar)));
    const curPal = MOTHERSHIP_BAR_PALETTES[activeIdx];
    const baseHp = (activeIdx - 1) * perBar;
    const curPct = arcadeBoss.hp <= 0 ? 0 : Math.max(0, Math.min(1, (arcadeBoss.hp - baseHp) / perBar));
    const lagPct = arcadeBoss.hp <= 0 ? 0 : Math.max(curPct, Math.min(1, (arcadeBoss.displayHp - baseHp) / perBar));
    const barX = 304;
    const barY = 104;
    const barW = 696;
    const barH = 34;
    const inX = barX + 5;
    const inY = barY + 5;
    const inW = barW - 10;
    const inH = barH - 10;

    ctx.save();
    ctx.shadowColor = arcadeBoss.hitFlash > 0.15 ? '#FEF08A' : curPal.glow;
    ctx.shadowBlur = arcadeBoss.hitFlash > 0.15 ? 18 : 10;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = arcadeBoss.hitFlash > 0.15 ? '#FFFFFF' : curPal.border;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 12); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;

    if (activeIdx >= 2) {
      const nextPal = MOTHERSHIP_BAR_PALETTES[activeIdx - 1];
      const uG = ctx.createLinearGradient(inX, inY, inX + inW, inY);
      uG.addColorStop(0, nextPal.u0);
      uG.addColorStop(1, nextPal.u1);
      ctx.fillStyle = uG;
      ctx.beginPath(); ctx.roundRect(inX, inY, inW, inH, 8); ctx.fill();
    }
    if (lagPct > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(inX, inY, inW * lagPct, inH, 8); ctx.fill();
    }
    if (curPct > 0) {
      const hpG = ctx.createLinearGradient(inX, inY, inX + inW, inY);
      hpG.addColorStop(0, curPal.c0);
      hpG.addColorStop(1, curPal.c1);
      ctx.fillStyle = hpG;
      ctx.beginPath(); ctx.roundRect(inX, inY, inW * curPct, inH, 8); ctx.fill();
    }

    const pipCols = ['#FB7185', '#FACC15', '#4ADE80', '#38BDF8', '#E879F9'];
    for (let i = 0; i < 5; i++) {
      const lit = i < activeIdx;
      ctx.fillStyle = lit ? pipCols[i] : 'rgba(30, 41, 59, 0.85)';
      ctx.strokeStyle = lit ? '#FFFFFF' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(inX + 7 + i * 11, inY + 5, 8.5, 14, 2.5); ctx.fill(); ctx.stroke();
    }

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#020617';
    ctx.font = '900 13.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.strokeText(`×${activeIdx}`, inX + 66, barY + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`×${activeIdx}`, inX + 66, barY + 22);

    const shielded = arcadeBoss.shieldDrones.length > 0;
    const title = arcadeBoss.hp <= 0 ? '🏆 MOTHERSHIP DOWN!' : (shielded ? '🔒 MOTHERSHIP (ZAP SHIELD UFOS!)' : '🛸 ALIEN COMMAND MOTHERSHIP');
    ctx.font = '900 13.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(title, barX + barW / 2 + 12, barY + 22);
    ctx.fillStyle = shielded ? '#F0ABFC' : '#FEF08A';
    ctx.fillText(title, barX + barW / 2 + 12, barY + 22);

    const hpTxt = `${Math.ceil(arcadeBoss.hp)} / ${arcadeBoss.maxHp}`;
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.strokeText(hpTxt, barX + barW - 14, barY + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(hpTxt, barX + barW - 14, barY + 22);
    ctx.restore();
  }

  function drawArcadeSkylineRailAndTurrets() {
    for (const pad of TOWER_PADS) drawSingleRooftopCannon(pad, null);

    // Armored Skyline Horizontal Mag-Lev Defense Rail (x = 305..975)
    drawRooftopDefenseSpire(640, 610, 355, '#38BDF8');
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(310, arcadeBoss.turretY); ctx.lineTo(970, arcadeBoss.turretY); ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(310, arcadeBoss.turretY); ctx.lineTo(970, arcadeBoss.turretY); ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath(); ctx.roundRect(470, 666, 340, 22, 8); ctx.fill();
    ctx.fillStyle = '#7DD3FC';
    drawFittedText('MAG-LEV RAIL: [A/D] or [←/→] Slide  ·  [SPACE / R-CLICK] Dash', 640, 681, 326, 11.5, 800);
    ctx.restore();

    drawFuturisticWideLaserTurret(arcadeBoss.turretX, arcadeBoss.turretY, arcadeBoss.turretAngle, {
      recoil: LASER_BATTERY.recoil,
      showSight: arcadeBoss.stunTimer <= 0,
      onSkyscraper: false
    });

    if (arcadeBoss.dashGlow > 0.02) {
      ctx.save();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(arcadeBoss.turretX, arcadeBoss.turretY, 68, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (arcadeBoss.stunTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(arcadeBoss.turretX, arcadeBoss.turretY, 64, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  function drawArcadeProjectilesAndBeams() {
    ctx.save();
    for (const ob of arcadeBoss.orbitalBeams) {
      if (ob.warnTimer > 0) {
        const blink = 0.25 + 0.35 * Math.abs(Math.sin(worldClock * 18));
        ctx.fillStyle = `rgba(244, 63, 94, ${blink.toFixed(3)})`;
        ctx.fillRect(ob.x - 36, arcadeBoss.y + 40, 72, 560 - arcadeBoss.y);
        ctx.strokeStyle = '#FDA4AF';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(ob.x, arcadeBoss.y + 40);
        ctx.lineTo(ob.x, 600);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FEF08A';
        drawFittedText('⚠ DODGE RAIL!', ob.x, 515, 130, 14, 900);
      } else {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.50)';
        ctx.fillRect(ob.x - 34, arcadeBoss.y + 34, 68, 575 - arcadeBoss.y);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ob.x - 14, arcadeBoss.y + 34, 28, 575 - arcadeBoss.y);
      }
    }

    for (const bm of arcadeBoss.alienBombs) {
      ctx.save();
      ctx.translate(bm.x, bm.y);
      ctx.rotate(bm.spin);
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, bm.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#052E16';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.lineCap = 'round';
    for (const bt of arcadeBoss.playerBolts) {
      const ang = Math.atan2(bt.vy, bt.vx);
      const tx = bt.x - Math.cos(ang) * 24;
      const ty = bt.y - Math.sin(ang) * 24;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bt.x, bt.y); ctx.stroke();
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderArcadeBossArena() {
    drawArcadeSkylineRailAndTurrets();

    if (arcadeBoss.shieldDrones.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.62)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([9, 6]);
      for (const dr of arcadeBoss.shieldDrones) {
        ctx.beginPath(); ctx.moveTo(arcadeBoss.x, arcadeBoss.y + 18); ctx.lineTo(dr.x, dr.y); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(arcadeBoss.x, arcadeBoss.y);
    const mGlow = ctx.createRadialGradient(0, 8, 22, 0, 8, 205);
    mGlow.addColorStop(0, arcadeBoss.activeBar <= 2 ? 'rgba(244, 63, 94, 0.44)' : 'rgba(232, 121, 249, 0.38)');
    mGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath(); ctx.arc(0, 8, 205, 0, Math.PI * 2); ctx.fill();

    if (arcadeBoss.hitFlash > 0.2) {
      ctx.shadowColor = '#FEF08A';
      ctx.shadowBlur = 24;
    }
    const mImg = ART.bossMothership;
    if (mImg && mImg.complete && mImg.naturalWidth > 0) {
      ctx.drawImage(mImg, -182, -95, 364, 190);
    } else {
      ctx.fillStyle = '#581C87';
      ctx.beginPath(); ctx.ellipse(0, 0, 140, 72, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;

    if (arcadeBoss.shieldDrones.length > 0) {
      ctx.strokeStyle = 'rgba(240, 171, 252, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.ellipse(0, 4, 192, 96, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    for (const dr of arcadeBoss.shieldDrones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      const sc = 1 + dr.recoil * 0.14;
      ctx.scale(sc, sc);
      if (ART.ufoLock && ART.ufoLock.complete && ART.ufoLock.naturalWidth > 0) {
        ctx.drawImage(ART.ufoLock, -54, -26, 108, 52);
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(-26, -36, 52, 7);
      ctx.fillStyle = '#E879F9';
      ctx.fillRect(-25, -35, 50 * (dr.hp / dr.maxHp), 5);
      ctx.restore();
    }

    drawArcadeProjectilesAndBeams();
    drawArcadeShieldAndBeamHud();
    drawArcadeFiveLayerLifeBar();
  }

  function buildBossHqSpec() {
    if (boss.phase === 3) {
      const vSpec = BOSS_VOLLEYS[boss.volleyIdx];
      return {
        key: `bvol-${boss.volleyIdx}-${boss.ringWrongIdx}`,
        tag: `MOTHERSHIP VOLLEY ${boss.volleyIdx + 1}/${BOSS_VOLLEYS.length} · MOVE UP / DOWN!`,
        tagBg: '#7C3AED',
        glow: '#FACC15',
        lead: 'Volley orb into <, =, or > for:',
        pill: vSpec.orbLabel,
        pillBg: '#1D4ED8',
        pillFg: '#FFFFFF',
        tail: '!',
        cheer: boss.ringLitIdx !== -1
      };
    }
    if (boss.phase === 2) {
      return {
        key: `b2-${boss.orderIdx}`,
        tag: 'BOSS PHASE 2/3 · SHIELD UFOS!',
        tagBg: '#7C3AED',
        glow: '#E879F9',
        lead: 'Zap the 4 violet Shield UFOs:',
        pill: 'LEAST → GREATEST',
        pillBg: '#7C3AED',
        pillFg: '#FFFFFF',
        tail: `(${boss.orderIdx}/4)!`,
        cheer: false
      };
    }
    return {
      key: 'b1',
      tag: 'BOSS PHASE 1/3 · MOTHERSHIP ESCORTS!',
      tagBg: '#7C3AED',
      glow: '#C084FC',
      lead: 'Defend the skyline! Zap:',
      pill: 'UFOS > 500',
      pillBg: '#1D4ED8',
      pillFg: '#FFFFFF',
      tail: '!',
      cheer: false
    };
  }

  function buildUfoHqSpec() {
    if (mode === 'ending') {
      const won = runStats.arcadeDefeated;
      return {
        key: won ? 'ending' : 'practice-ended',
        tag: won ? 'SKYLINE SAFE! · LEO @ HQ' : 'PRACTICE · LEO @ HQ',
        tagBg: won ? '#15803D' : '#1D4ED8',
        glow: won ? '#FACC15' : '#67E8F9',
        lead: won ? 'AWESOME DEFENSE, COMMANDER! Alien Mothership defeated —' : 'Ready for more practice? Choose',
        pill: won ? 'VICTORY!' : 'PLAY AGAIN',
        pillBg: won ? '#F59E0B' : '#67E8F9',
        pillFg: '#0F172A',
        tail: '',
        cheer: won
      };
    }
    if (mode === 'plot' && plotChallenge) {
      return {
        key: `plot-${waveIdx}-${plotChallenge.solved}`,
        tag: plotChallenge.solved ? 'RADAR LOCKED! · LEO @ HQ' : 'SKYLINE RADAR BONUS · LEO @ HQ',
        tagBg: plotChallenge.solved ? '#15803D' : '#D97706',
        glow: '#FACC15',
        lead: plotChallenge.solved ? 'Direct radar lock on' : 'Click the exact tick mark to plot UFO',
        pill: String(plotChallenge.value),
        pillBg: '#F59E0B',
        pillFg: '#0F172A',
        tail: '!',
        cheer: Boolean(plotChallenge.solved)
      };
    }
    if (mode === 'arcade-boss') {
      const shCount = arcadeBoss.shieldDrones.length;
      return {
        key: `arc-${arcadeBoss.activeBar}-${shCount > 0}`,
        tag: `🎮 5-BAR ARCADE BOSS · ×${arcadeBoss.activeBar} BARS · 0 DOME = FULL RESET!`,
        tagBg: '#BE123C',
        glow: '#FB7185',
        lead: shCount > 0 ? 'Phase-Shield UP! Shoot the tethered:' : 'Hold Click to blast Bombs & Mothership! Dodge:',
        pill: shCount > 0 ? `${shCount} SHIELD UFOS` : 'A/D · R-CLICK · [E] BEAM',
        pillBg: shCount > 0 ? '#7C3AED' : '#E11D48',
        pillFg: '#FFFFFF',
        tail: '!',
        cheer: arcadeBoss.koTimer > 0
      };
    }
    if (mode === 'boss') return buildBossHqSpec();

    const w = WAVES[waveIdx];
    if (w.kind.startsWith('order')) {
      const doneSeq = w.ordered.slice(0, orderStepIdx).join('→');
      return {
        key: `ord-${waveIdx}-${orderStepIdx}`,
        tag: `LEO @ HQ · WAVE ${w.wave}/8 SKY ORDERING`,
        tagBg: '#D97706',
        glow: '#FACC15',
        lead: 'Zap hovering UFOs in order:',
        pill: w.kind === 'order-asc' ? 'LEAST → GREATEST' : 'GREATEST → LEAST',
        pillBg: '#F59E0B',
        pillFg: '#0F172A',
        tail: doneSeq ? `[${doneSeq}]` : '!',
        cheer: false
      };
    }
    const reqM = requiredTowerMode();
    const untuned = reqM && TOWER_PADS.some((p) => p.built && p.mode !== reqM);
    return {
      key: `def-${waveIdx}-${untuned}`,
      tag: untuned ? `TUNE CANNONS TO [${reqM}] · WAVE ${w.wave}/8` : `LEO @ HQ · WAVE ${w.wave}/8 SKYLINE DEFENSE`,
      tagBg: untuned ? '#D97706' : '#0284C7',
      glow: untuned ? '#FACC15' : '#38BDF8',
      lead: untuned ? `Click your rooftop cannon to set [${reqM}] & zap:` : 'Defend the skyline! Aim Laser & Cannons at:',
      pill: w.ruleText.replace(/^ZAP\s+/i, ''),
      pillBg: '#1D4ED8',
      pillFg: '#FFFFFF',
      tail: '!',
      cheer: false
    };
  }

  function drawLeoHqPortrait(hq) {
    const pCx = 62;
    const pCy = 55;
    const pR = 42;
    ctx.save();
    ctx.save();
    ctx.translate(pCx, pCy);
    ctx.rotate(worldClock * 0.9);
    ctx.strokeStyle = hqComms.popTimer > 0 ? '#FDE047' : hq.glow;
    ctx.lineWidth = 3;
    ctx.setLineDash([13, 8]);
    ctx.beginPath(); ctx.arc(0, 0, pR + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.beginPath(); ctx.arc(pCx, pCy, pR, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3.2; ctx.stroke();
    const leoImg = (hq.cheer || hqComms.cheerTimer > 0) ? ART.leoCheer : ART.leoTalk;
    const leoBob = hqComms.talkTimer > 0 ? Math.abs(Math.sin(worldClock * 18)) * 3.8 : Math.sin(worldClock * 3.2) * 1.6;
    if (leoImg && leoImg.complete && leoImg.naturalWidth > 0) ctx.drawImage(leoImg, pCx - 48, pCy - 52 - leoBob, 96, 96);
    ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(pCx - 36, pCy + 32, 72, 18, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A'; ctx.font = '900 10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('LEO · HQ', pCx, pCy + 45);
    ctx.restore();
  }

  function renderUfoHqAndScoreHud() {
    const hq = buildUfoHqSpec();
    if (hq.key !== hqComms.lastKey) {
      if (hqComms.lastKey !== '' && mode !== 'title') sfxComms();
      hqComms.lastKey = hq.key;
      hqComms.popTimer = 0.44;
      hqComms.talkTimer = 1.3;
    }
    drawLeoHqPortrait(hq);

    const bx = 124;
    const by = 10;
    const bw = 800;
    const bh = 86;
    const popSc = hqComms.popTimer > 0 ? 1 + Math.sin((hqComms.popTimer / 0.44) * Math.PI) * 0.046 : 1;
    ctx.save();
    ctx.translate(bx + bw * 0.25, by + bh * 0.5);
    ctx.scale(popSc, popSc);
    ctx.translate(-(bx + bw * 0.25), -(by + bh * 0.5));
    ctx.beginPath();
    ctx.moveTo(bx + 16, by); ctx.lineTo(bx + bw - 16, by); ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + 16);
    ctx.lineTo(bx + bw, by + bh - 16); ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 16, by + bh);
    ctx.lineTo(bx + 16, by + bh); ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 16);
    ctx.lineTo(bx, by + 64); ctx.lineTo(bx - 18, by + 54); ctx.lineTo(bx, by + 44);
    ctx.lineTo(bx, by + 16); ctx.quadraticCurveTo(bx, by, bx + 16, by); ctx.closePath();

    ctx.shadowColor = hqComms.popTimer > 0 ? '#FDE047' : hq.glow;
    ctx.shadowBlur = hqComms.popTimer > 0 ? 20 : 11;
    const bGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    bGrad.addColorStop(0, '#FFFFFF');
    bGrad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 6; ctx.strokeStyle = hqComms.popTimer > 0 ? '#FACC15' : hq.glow; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#0F172A'; ctx.stroke();

    const maxTagW = bw - 54;
    let tagPx = 12;
    while (tagPx > 9) {
      ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
      if (ctx.measureText(hq.tag).width <= maxTagW) break;
      tagPx -= 0.5;
    }
    ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
    const tagW = Math.min(bw - 30, ctx.measureText(hq.tag).width + 22);
    ctx.fillStyle = hq.tagBg;
    ctx.beginPath(); ctx.roundRect(bx + 15, by + 8, tagW, 22, 11); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(hq.tag, bx + 26, by + 23, tagW - 22);

    let fSz = 22;
    let leadW = 0;
    let pillW = 0;
    let tailW = 0;
    while (fSz >= 14) {
      ctx.font = `900 ${fSz}px system-ui, sans-serif`; leadW = ctx.measureText(hq.lead + ' ').width;
      ctx.font = `900 ${fSz + 1}px system-ui, sans-serif`; pillW = ctx.measureText(hq.pill).width + 24;
      ctx.font = `900 ${fSz}px system-ui, sans-serif`; tailW = hq.tail ? ctx.measureText(' ' + hq.tail).width : 0;
      if (leadW + pillW + tailW <= bw - 34) break;
      fSz -= 1;
    }
    const rY = by + 65;
    let cX = bx + 17;
    ctx.font = `900 ${fSz}px system-ui, sans-serif`; ctx.fillStyle = '#0F172A'; ctx.textAlign = 'left';
    ctx.fillText(hq.lead + ' ', cX, rY); cX += leadW;
    ctx.fillStyle = hq.pillBg; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(cX, rY - fSz - 4, pillW, fSz + 14, 9); ctx.fill(); ctx.stroke();
    ctx.font = `900 ${fSz + 1}px system-ui, sans-serif`; ctx.fillStyle = hq.pillFg; ctx.textAlign = 'center';
    ctx.fillText(hq.pill, cX + pillW / 2, rY + 1); cX += pillW;
    if (hq.tail) {
      ctx.font = `900 ${fSz}px system-ui, sans-serif`;
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText(' ' + hq.tail, cX, rY);
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = mode === 'boss' ? '#C084FC' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(938, 14, 324, 54, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDE047';
    drawFittedText(`⚡${energy}  ·  STREAK ${streak}x  ·  ${score}`, 1100, 47, 296, 17, 900);
    ctx.restore();
  }

  const UFO_OPENING_GUIDES = [
    {
      idx: '1',
      tint: '#38BDF8',
      pill: 'rgba(14, 116, 144, 0.55)',
      head: 'ZAP MATCHING UFOS',
      rows: ["Read Leo's rule at the top!", 'Click UFOs in the sky matching', '< , > , or Least → Greatest.'],
      foot: 'Let Safe Scout UFOs Pass'
    },
    {
      idx: '2',
      tint: '#FACC15',
      pill: 'rgba(146, 64, 14, 0.62)',
      head: '2 ROOFTOP CANNONS',
      rows: ['Build & tune the 2 skyline', 'Cannon Turrets (50⚡) to', 'auto-zap < or > alien UFOs!'],
      foot: 'Upgrade Cannons to Lv.2'
    },
    {
      idx: '3',
      tint: '#4ADE80',
      pill: 'rgba(20, 83, 45, 0.60)',
      head: 'RADAR & MOTHERSHIP',
      rows: ['Plot the Signal UFO on the', 'Skyline Radar Number Line &', 'beat the 5-Bar Arcade Boss!'],
      foot: '8 Waves + 5-Bar Arcade Boss'
    }
  ];

  function renderUfoOpeningScreen() {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const panelGrad = ctx.createLinearGradient(120, 72, 120, 648);
    panelGrad.addColorStop(0, 'rgba(15, 23, 42, 0.98)');
    panelGrad.addColorStop(1, 'rgba(23, 37, 84, 0.98)');
    ctx.fillStyle = panelGrad;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(120, 72, 1040, 576, 26); ctx.fill(); ctx.stroke();

    const leoAvatar = ART.leoCheer && ART.leoCheer.complete && ART.leoCheer.naturalWidth > 0 ? ART.leoCheer : ART.leoTalk;
    if (leoAvatar && leoAvatar.complete && leoAvatar.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(186, 150, 38, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A'; ctx.fill();
      ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3; ctx.stroke();
      ctx.clip();
      ctx.drawImage(leoAvatar, 144, 108, 84, 84);
      ctx.restore();
    }

    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(cx - 220, 94, 440, 32, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    drawFittedText('LEO @ HQ  ·  GRADE 2 MATH  ·  SKYLINE LASER DEFENSE', cx, 115, 412, 13.5, 900);

    ctx.fillStyle = '#FFFFFF';
    drawFittedText('SKYBRIDGE UFO SKYLINE DEFENSE', cx, 168, 790, 40, 900);

    ctx.fillStyle = '#BAE6FD';
    drawFittedText('Defend the city skyline! Compare & order 3-digit numbers to zap Alien UFOs in the sky!', cx, 206, 790, 18.5, 700);

    UFO_OPENING_GUIDES.forEach((g, col) => {
      const x0 = 154 + col * 332;
      const y0 = 232;
      const w0 = 308;
      const h0 = 236;
      const mx = x0 + w0 / 2;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
      ctx.strokeStyle = g.tint;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(x0, y0, w0, h0, 18); ctx.fill(); ctx.stroke();

      ctx.fillStyle = g.tint;
      ctx.beginPath(); ctx.arc(mx, y0 + 34, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      drawFittedText(g.idx, mx, y0 + 41, 28, 20, 900);

      ctx.fillStyle = g.tint;
      drawFittedText(g.head, mx, y0 + 82, w0 - 32, 19, 900);

      ctx.fillStyle = '#F8FAFC';
      g.rows.forEach((rowTxt, rIdx) => {
        drawFittedText(rowTxt, mx, y0 + 114 + rIdx * 26, w0 - 32, 16.5, 700);
      });

      ctx.fillStyle = g.pill;
      ctx.strokeStyle = g.tint;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(x0 + 18, y0 + 186, w0 - 36, 34, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      drawFittedText(g.foot, mx, y0 + 208, w0 - 52, 14, 800);
    });

    const startGrad = ctx.createLinearGradient(0, 492, 0, 560);
    startGrad.addColorStop(0, '#FDE047');
    startGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = startGrad;
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(cx - 230, 492, 460, 68, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    drawFittedText('▶  START UFO DEFENSE!', cx, 535, 424, 24, 900);

    ctx.fillStyle = '#CBD5E1';
    drawFittedText('Click or Tap Matching UFOs & Rooftop Cannons   ·   Press Space or Enter to Start   ·   Calm Mode anytime above', cx, 604, 968, 15.5, 700);
  }

  function renderEndingVictoryCard() {
    if (ending.rainbowR < 1750) {
      const rCols = ['#EF4444', '#F59E0B', '#FDE047', '#22C55E', '#38BDF8', '#A855F7'];
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - ending.rainbowR / 1750) * 0.65;
      rCols.forEach((rc, idx) => {
        ctx.strokeStyle = rc;
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(875, 260, Math.max(10, ending.rainbowR - idx * 14), 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();
    }
    if (ending.timer < 1.8) return;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(260, 128, 760, 468, 24); ctx.fill(); ctx.stroke();
    const portrait = runStats.arcadeDefeated ? ART.bossWin : ART.leoTalk;
    if (portrait && portrait.complete && portrait.naturalWidth > 0) {
      ctx.drawImage(portrait, W / 2 - 68, 144, 136, 136);
    }
    const summary = endingSummaryInfo();
    ctx.fillStyle = '#FEF08A';
    drawFittedText(summary.heading, W / 2, 318, 700, 34, 900);
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(`Final Score: ${score}   ·   Best Streak: ${bestStreak}x`, W / 2, 362, 700, 22, 800);
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 18px system-ui, sans-serif';
    const lines = [''];
    for (const word of summary.detail.split(' ')) {
      const last = lines.length - 1;
      const next = (lines[last] + ' ' + word).trim();
      if (ctx.measureText(next).width <= 686) lines[last] = next;
      else lines.push(word);
    }
    const top = 438 - (lines.length - 1) * 12;
    lines.forEach((line, i) => ctx.fillText(line, W / 2, top + 24 * i));

    ctx.fillStyle = '#F59E0B'; ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(330, 500, 285, 62, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    drawFittedText('↻ PLAY AGAIN', 472, 539, 255, 21, 900);

    ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#93C5FD'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(645, 500, 305, 62, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText('📝 OPEN WORKSHEETS', 797, 538, 275, 19, 900);
  }

  function drawLaserAndCannonShots() {
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of shots) {
      const alpha = Math.max(0, Math.min(1, s.life / Math.max(0.01, s.maxLife || 0.18)));
      ctx.globalAlpha = alpha;
      if (s.kind === 'wide-laser') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.46)';
        ctx.lineWidth = 24;
        ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 12;
        ctx.stroke();

        ctx.strokeStyle = '#FEF9C3';
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(s.x1, s.y1, 11, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s.x2, s.y2, 14, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();

        ctx.strokeStyle = s.color || '#FEF08A';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
    for (const sr of shockRings) {
      ctx.globalAlpha = Math.max(0, sr.life / sr.maxLife);
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

    drawCosmicSkylineBackdrop();

    if (mode === 'arcade-boss') renderArcadeBossArena();
    if (mode === 'boss') renderBossArena();
    if (mode === 'title' || mode === 'defense' || (mode === 'boss' && boss.phase === 1)) {
      renderSkylineDefenseArena();
    }
    if (mode === 'plot' && plotChallenge) renderNumberLinePlotBonus();

    drawLaserAndCannonShots();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const ft of floatTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.35));
      ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    if (mode === 'title') {
      renderUfoOpeningScreen();
    } else {
      renderUfoHqAndScoreHud();
      if (mode === 'ending') renderEndingVictoryCard();
    }
    if (paused && !calmMode) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FEF08A';
      drawFittedText('PAUSED', W / 2, H / 2 - 14, 420, 48, 900);
      ctx.fillStyle = '#E2E8F0';
      drawFittedText('Click Resume above or press P to continue', W / 2, H / 2 + 28, 620, 20, 700);
    }

    ctx.restore();
  }

  window.toggleCalmMode = function () {
    const flushed = flushPendingPhase();
    calmMode = !calmMode;
    setPaused(false);
    if (calmMode && mode === 'title') startDefenseWave(0);
    const ov = document.getElementById('calmOverlay');
    if (ov) ov.classList.toggle('active', calmMode);
    const frame = document.getElementById('canvasFrame');
    if (frame && frame.classList) frame.classList.toggle('calm-active', calmMode);
    const btn = document.getElementById('calmBtn');
    if (btn) {
      btn.textContent = calmMode ? '🌿 Calm Mode: ON' : '🌿 Calm Mode: OFF';
      btn.classList.toggle('bar-btn-calm-on', calmMode);
      btn.setAttribute('aria-pressed', String(calmMode));
    }
    if (calmMode) focusCalmAfterRender = true;
    else if (mode === 'boss' && boss.phase === 3) serveComparisonVolley();
    if (!flushed || calmMode) syncCalmUi();
  };

  function makeCalmChoiceButton(label, primary, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = primary ? 'calm-btn calm-btn-primary' : 'calm-btn';
    b.textContent = label;
    b.addEventListener('click', handler);
    return b;
  }

  function setCalmFeedback(msg) {
    const fb = document.getElementById('calmFeedback');
    if (fb) fb.textContent = msg;
  }

  function syncCalmPlotUi(titleEl, promptEl, ch) {
    const w = WAVES[waveIdx];
    titleEl.textContent = `Wave ${w.wave}/8 · Skyline Radar Number-Line Bonus`;
    promptEl.textContent = `Find ${plotChallenge.value} on the number line (${plotChallenge.min} to ${plotChallenge.max}, 10 equal steps of ${plotChallenge.step}):`;
    const wrap = document.createElement('div');
    wrap.className = 'calm-nl';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', `Number line from ${plotChallenge.min} to ${plotChallenge.max}, 11 equally spaced ticks`);
    const track = document.createElement('div');
    track.className = 'calm-nl-track';
    const buttons = [];
    for (let i = 0; i <= 10; i++) {
      const val = plotChallenge.min + i * plotChallenge.step;
      const isAnchor = i === 0 || i === 5 || i === 10;
      const revealed = plotRevealedTicks.has(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `calm-nl-tick${isAnchor ? ' anchor' : ''}${revealed ? ' wrong' : ''}`;
      if (btn.style) btn.style.left = `${i * 10}%`;
      btn.textContent = revealed ? String(val) : (isAnchor ? '◆' : '•');
      const posDesc = i === 0
        ? `start anchor ${plotChallenge.min}`
        : i === 10
          ? `end anchor ${plotChallenge.max}`
          : `tick ${i} of 10, ${i} equal interval${i === 1 ? '' : 's'} past ${plotChallenge.min}${isAnchor ? `, midpoint anchor ${val}` : ''}`;
      btn.setAttribute('aria-label', posDesc);
      btn.addEventListener('click', () => window.calmPickPlot(i));
      btn.addEventListener('keydown', (e) => {
        if (e.code === 'ArrowRight' && i < 10) { e.preventDefault(); buttons[i + 1]?.focus?.(); }
        if (e.code === 'ArrowLeft' && i > 0) { e.preventDefault(); buttons[i - 1]?.focus?.(); }
      });
      if (isAnchor) {
        const lbl = document.createElement('span');
        lbl.className = 'calm-nl-label';
        lbl.setAttribute('aria-hidden', 'true');
        lbl.textContent = String(val);
        btn.appendChild(lbl);
      }
      buttons.push(btn);
      track.appendChild(btn);
    }
    wrap.appendChild(track);
    ch.appendChild(wrap);
  }

  function syncCalmBossUi(titleEl, promptEl, ch) {
    if (boss.phase === 1) {
      const remaining = activeUfos.filter((u) => !waveSolvedVals.has(u.val));
      const item = remaining[0];
      if (!item) { loadBossStage(2); return; }
      titleEl.textContent = `Mothership Boss Phase 1/3 · ${remaining.length} left`;
      promptEl.textContent = `Escort UFO ${item.val}: Does it match "> ${boss.pivot}"?`;
      ch.appendChild(makeCalmChoiceButton('Yes — Zap Escort UFO!', true, () => window.calmPickBossEscort(true)));
      ch.appendChild(makeCalmChoiceButton('No — Safe Pass!', false, () => window.calmPickBossEscort(false)));
      return;
    }
    if (boss.phase === 2) {
      titleEl.textContent = 'Mothership Boss Phase 2/3 · Order Shield UFOs';
      const remaining = boss.orderLocks.filter((lk) => !lk.popped);
      promptEl.textContent = `Select Shield UFOs from LEAST to GREATEST (step ${boss.orderIdx + 1} of ${boss.sortedOrder.length}):`;
      remaining.forEach((lk) => {
        ch.appendChild(makeCalmChoiceButton(String(lk.val), true, () => window.calmPickBossOrder(lk.val)));
      });
      return;
    }
    const v = BOSS_VOLLEYS[boss.volleyIdx];
    if (!v) { enterUfoArcadeBoss(false); return; }
    titleEl.textContent = `Mothership Boss Phase 3/3 · Volley ${boss.volleyIdx + 1}/${BOSS_VOLLEYS.length}`;
    promptEl.textContent = `Choose < , = , or > to complete: ${v.orbLabel}`;
    ['<', '=', '>'].forEach((sym, idx) => {
      ch.appendChild(makeCalmChoiceButton(sym, true, () => window.calmPickBossVolley(idx)));
    });
  }

  function syncCalmUi() {
    if (!WAVES.length) return;
    const titleEl = document.getElementById('calmTitle');
    const promptEl = document.getElementById('calmPrompt');
    const ch = document.getElementById('calmChoices');
    if (!titleEl || !promptEl || !ch) return;
    clearNode(ch);

    if (mode === 'ending') {
      const summary = endingSummaryInfo();
      titleEl.textContent = summary.heading;
      promptEl.textContent = `Final Score: ${score} · Best Streak: ${bestStreak}x · ${summary.detail}`;
      ch.appendChild(makeCalmChoiceButton('↻ Play Again (New Numbers)', true, () => window.restartDefenseRun()));
      const ws = document.createElement('a');
      ws.className = 'calm-btn';
      ws.href = 'interactive-worksheets-studio.html';
      ws.textContent = '📝 Open Worksheets';
      ch.appendChild(ws);
      setCalmFeedback(summary.detail);
    } else if (mode === 'arcade-boss') {
      titleEl.textContent = '5-Bar Alien Mothership Arcade Boss · Calm Mode';
      promptEl.textContent = 'Switch Calm Mode OFF above to play the real-time 5-Bar Arcade Mothership, or end this practice session calmly below (skipped boss awards 0 points):';
      ch.appendChild(makeCalmChoiceButton('End Practice Session', true, () => {
        runStats.skippedArcade = true;
        focusCalmAfterRender = true;
        mode = 'ending';
        floatTexts.length = 0;
        ending.active = true;
        ending.timer = 1.9;
        ending.rainbowR = 1750;
        syncCalmUi();
      }));
    } else if (mode === 'plot' && plotChallenge) {
      syncCalmPlotUi(titleEl, promptEl, ch);
    } else if (mode === 'boss') {
      syncCalmBossUi(titleEl, promptEl, ch);
    } else {
      const w = WAVES[waveIdx];
      titleEl.textContent = `Wave ${w.wave}/8 · ${w.ruleText}`;
      if (w.kind.startsWith('order')) {
        const remaining = w.blimps.filter((b) => !waveSolvedVals.has(b.v));
        if (!remaining.length) {
          advanceCalmToPlot('Ordered accurately! Now plot the Signal UFO on the number line.');
          syncCalmPlotUi(titleEl, promptEl, ch);
        } else {
          promptEl.textContent = `Click the UFO numbers in order (${w.ruleText}) — Next step ${orderStepIdx + 1} of ${w.ordered.length}:`;
          remaining.forEach((b) => {
            ch.appendChild(makeCalmChoiceButton(String(b.v), true, () => window.calmPickOrder(b.v)));
          });
        }
      } else {
        const remaining = w.blimps.filter((b) => !waveSolvedVals.has(b.v));
        const sample = remaining[0];
        if (!sample) {
          advanceCalmToPlot('Wave cleared! Now plot the Signal UFO on the number line.');
          syncCalmPlotUi(titleEl, promptEl, ch);
        } else {
          promptEl.textContent = `Remaining ${remaining.length}/${w.blimps.length}: Does Alien UFO ${sample.v} match "${w.ruleText}"?`;
          ch.appendChild(makeCalmChoiceButton('Yes — Zap UFO!', true, () => window.calmPickFilter(true)));
          ch.appendChild(makeCalmChoiceButton('No — Safe Pass!', false, () => window.calmPickFilter(false)));
        }
      }
    }

    if (calmMode && focusCalmAfterRender) {
      focusCalmAfterRender = false;
      if (typeof promptEl.focus === 'function') promptEl.focus();
    }
  }

  function advanceCalmToPlot(msg) {
    setCalmFeedback(msg);
    runStats.completedWaves.add(WAVES[waveIdx].wave);
    mode = 'plot';
    plotRevealedTicks = new Set();
    plotChallenge = { ...WAVES[waveIdx].plot, hoverTick: 5, solved: false, flashTimer: 0 };
  }

  window.calmPickOrder = function (v) {
    const w = WAVES[waveIdx];
    const expected = w.ordered[orderStepIdx];
    const ok = v === expected;
    runStats.order++;
    focusCalmAfterRender = true;
    logGrade({ wave: w.wave, task: w.kind, mode: 'calm', clicked: v, expected, correct: ok });
    if (ok) {
      score += 40;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      markWaveValueSolved(v);
      orderStepIdx++;
      if (orderStepIdx >= w.ordered.length) {
        advanceCalmToPlot('Ordered accurately! Now plot the Signal UFO on the number line.');
      } else {
        setCalmFeedback(`Right! ${v} is next. Pick the next number in order.`);
      }
      syncCalmUi();
    } else {
      streak = 0;
      setCalmFeedback('Compare hundreds first, then tens, then ones!');
    }
  };

  window.calmPickFilter = function (ans) {
    const w = WAVES[waveIdx];
    const item = w.blimps.find((b) => !waveSolvedVals.has(b.v));
    if (!item) return;
    const ok = ans === item.match;
    runStats.compare++;
    focusCalmAfterRender = true;
    logGrade({ wave: w.wave, task: w.kind, mode: 'calm', value: item.v, selected: ans, correct: ok });
    if (ok) {
      score += 40;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      markWaveValueSolved(item.v);
      if (!w.blimps.some((b) => !waveSolvedVals.has(b.v))) {
        advanceCalmToPlot('Wave cleared! Now plot the Signal UFO on the number line.');
      } else {
        setCalmFeedback(`Spot-on for ${item.v}! Next UFO ready.`);
      }
      syncCalmUi();
    } else {
      streak = 0;
      setCalmFeedback('Check the hundreds and tens digits against the rule!');
    }
  };

  window.calmPickPlot = function (tickIdx) {
    if (!plotChallenge) return;
    const w = WAVES[waveIdx];
    const chosen = plotChallenge.min + tickIdx * plotChallenge.step;
    const ok = tickIdx === plotChallenge.targetTick;
    runStats.plot++;
    focusCalmAfterRender = true;
    logGrade({ wave: w.wave, task: 'number-line-plot', mode: 'calm', target: plotChallenge.value, selected: chosen, correct: ok });
    if (ok) {
      runStats.completedPlots.add(w.wave);
      score += 120;
      if (waveIdx < WAVES.length - 1) {
        setCalmFeedback(`Radar locked at ${chosen}! Loading Wave ${waveIdx + 2}/8.`);
        startDefenseWave(waveIdx + 1);
      } else {
        setCalmFeedback(`Radar locked at ${chosen}! Starting the Mothership Boss!`);
        window.startBossZeppelin();
      }
    } else {
      plotRevealedTicks.add(tickIdx);
      setCalmFeedback(`That tick is ${chosen} — find ${plotChallenge.value}!`);
      syncCalmUi();
    }
  };

  window.calmPickBossEscort = function (ans) {
    const item = activeUfos.find((u) => !waveSolvedVals.has(u.val));
    if (!item) return;
    const ok = ans === item.match;
    runStats.compare++;
    focusCalmAfterRender = true;
    logGrade({ wave: 9, bossPhase: 1, task: 'boss-compare-filter', mode: 'calm', value: item.val, selected: ans, correct: ok });
    if (ok) {
      score += 60;
      markWaveValueSolved(item.val);
      if (!activeUfos.some((u) => !waveSolvedVals.has(u.val))) {
        runStats.bossEscortsDone = true;
        setCalmFeedback('Escort wave cleared! Now order the 4 Shield UFOs.');
        loadBossStage(2);
      } else {
        setCalmFeedback(`Right call on ${item.val}!`);
        syncCalmUi();
      }
    } else {
      setCalmFeedback(`Compare ${item.val} with ${boss.pivot} carefully!`);
    }
  };

  window.calmPickBossOrder = function (val) {
    const expected = boss.sortedOrder[boss.orderIdx];
    const ok = val === expected;
    runStats.order++;
    focusCalmAfterRender = true;
    logGrade({ wave: 9, bossPhase: 2, task: 'boss-order-asc', mode: 'calm', clicked: val, expected, correct: ok });
    if (ok) {
      const lk = boss.orderLocks.find((x) => x.val === val);
      if (lk) lk.popped = true;
      boss.orderIdx++;
      score += 90;
      if (boss.orderIdx >= boss.orderLocks.length) {
        runStats.bossLocksDone = true;
        setCalmFeedback('Shields cleared! Now complete the 6 Force-Field comparisons.');
        loadBossStage(3);
      } else {
        setCalmFeedback(`Shield #${boss.orderIdx} (${val}) down!`);
        syncCalmUi();
      }
    } else {
      setCalmFeedback('Pick the SMALLEST remaining Shield UFO first!');
    }
  };

  window.calmPickBossVolley = function (laneIdx) {
    const v = BOSS_VOLLEYS[boss.volleyIdx];
    if (!v) return;
    const symbols = ['<', '=', '>'];
    const ok = laneIdx === v.ans;
    runStats.volley++;
    focusCalmAfterRender = true;
    logGrade({ wave: 9, bossPhase: 3, volley: boss.volleyIdx + 1, mode: 'calm', prompt: v.orbLabel, selected: symbols[laneIdx], correct: ok });
    if (ok) {
      runStats.completedVolleys.add(boss.volleyIdx);
      score += 220;
      if (boss.volleyIdx < BOSS_VOLLEYS.length - 1) {
        boss.volleyIdx++;
        serveComparisonVolley();
        setCalmFeedback('Volley hit! Next comparison ready.');
        syncCalmUi();
      } else {
        runStats.bossMathComplete = true;
        score += 300;
        setCalmFeedback('Math Mothership complete! Ready to end practice or play Arcade Boss.');
        enterUfoArcadeBoss(false);
      }
    } else {
      setCalmFeedback('Check < , = , or > carefully!');
    }
  };

  function bindUfoControls() {
    const bind = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el && typeof el.addEventListener === 'function') el.addEventListener(ev, fn);
    };
    bind('waveSelect', 'change', (e) => window.jumpToDefenseWave(Number(e.target.value)));
    bind('newNumbersBtn', 'click', () => window.restartDefenseRun());
    bind('bossBtn', 'click', () => window.startBossZeppelin());
    bind('arcadeBossBtn', 'click', () => window.startUfoArcadeBoss());
    bind('pauseBtn', 'click', () => window.togglePause());
    bind('sfxBtn', 'click', () => window.toggleSfx());
    bind('calmBtn', 'click', () => window.toggleCalmMode());
    bind('fullscreenBtn', 'click', () => window.goFullscreen());
  }

  generateFreshDefenseRun();
  stageWaveState(0);
  mode = 'title';
  bindUfoControls();
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches && !calmMode) {
    window.toggleCalmMode();
  }

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
