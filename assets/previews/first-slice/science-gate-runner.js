(function () {
  'use strict';

  const QUESTIONS = [
    { rule: 'Swim through a SOLID!', right: 'Ice cube', bad: ['Orange juice', 'Air in a balloon'], tip: 'A solid keeps its own shape unless melted or cut.' },
    { rule: 'Swim through a LIQUID!', right: 'River water', bad: ['Wooden paddle', 'Helium gas'], tip: 'Liquids flow and take the shape of their container.' },
    { rule: 'Swim through a GAS!', right: 'Steam from cocoa', bad: ['Granite rock', 'Apple juice'], tip: 'Gases spread out to fill the space around them.' },
    { rule: 'Swim through an OBSERVATION (using senses)!', right: 'The leaf is green and smooth', bad: ['The plant is probably thirsty', 'A deer must have walked by'], tip: 'An observation is what you see, hear, feel, or measure directly.' },
    { rule: 'Swim through an INFERENCE (a smart guess)!', right: 'The ground is wet, so it likely rained', bad: ['The thermometer reads 75 degrees', 'The pebble has 4 smooth sides'], tip: 'An inference explains what might have happened from clues.' },
    { rule: 'Swim through a MAGNET-ATTRACTED item!', right: 'Steel paperclip', bad: ['Rubber eraser', 'Wooden toothpick'], tip: 'Magnets attract objects made of iron or steel.' },
    { rule: 'Swim through a PUSH force!', right: 'Shoving a sled forward', bad: ['Tugging a wagon handle', 'Gravity pulling an acorn down'], tip: 'A push moves an object away from you.' },
    { rule: 'Swim through a PULL force!', right: 'Tugging a rope toward you', bad: ['Pushing a heavy door open', 'Kicking a soccer ball'], tip: 'A pull brings an object closer to you.' },
    { rule: 'Swim through a NON-MAGNETIC item!', right: 'Plastic button', bad: ['Iron nail', 'Steel spoon'], tip: 'Plastic and wood are not pulled by magnets.' },
    { rule: 'Swim through a LIVING THING!', right: 'Cypress fern', bad: ['River pebble', 'Sunbeam'], tip: 'Living things grow, need food or sunlight, and reproduce.' },
    { rule: 'Swim through a BASIC NEED of animals!', right: 'Clean water', bad: ['Video game', 'Plastic toy'], tip: 'Animals need food, water, air, and shelter to survive.' },
    { rule: 'Swim through how SOIL forms!', right: 'Weathered rocks + dead leaves', bad: ['Frozen ocean water', 'Melted plastic'], tip: 'Soil is made of tiny broken-down rocks and decaying plant matter.' },
    { rule: 'Swim through GRAVITY at work!', right: 'A dropped acorn falls down', bad: ['Two magnets push apart', 'Wind blows a kite sideways'], tip: 'Gravity pulls objects toward the center of Earth.' },
    { rule: 'Swim through REVERSIBLE melting!', right: 'Warm wax turns liquid, cools solid', bad: ['Baking dough into bread', 'Burning a campfire log'], tip: 'Melting and freezing can often be undone by cooling or warming.' },
    { rule: 'Swim through a FAIR SCIENCE TEST!', right: 'Keep ramp height the same on both tries', bad: ['Change two things at once', 'Guess without measuring'], tip: 'Changing only one thing at a time makes an investigation fair.' },
    { rule: 'Swim through SOLAR ENERGY!', right: 'Sun warming spring water', bad: ['Battery powering a toy', 'Hands rubbing cold clay'], tip: 'The Sun gives Earth light and heat energy.' },
    { rule: 'Swim through a LIQUID becoming a SOLID!', right: 'Water freezing into ice', bad: ['Butter melting in a pan', 'Puddle drying in the sun'], tip: 'Cooling removes heat so liquids can freeze into solids.' },
    { rule: 'Swim through an INSECT (6 legs)!', right: 'Dragonfly', bad: ['Spider (8 legs)', 'Earthworm (0 legs)'], tip: 'Insects have 6 legs and 3 main body parts.' }
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/animals/v1/backdrop.webp',
    idle: '../../themes/animals/v1/guide-idle.png',
    encourage: '../../themes/animals/v1/guide-encourage.png',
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
    return Number.isFinite(n) && n > 0 ? n : 17;
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const LANE_X = [210, 480, 750];
  let audioCtx = null;

  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) {
    const im = new Image();
    im.src = IMG_PATHS[k];
    imgs[k] = im;
  });

  const state = {
    seed: readSeed(), calm: false, paused: false, sound: true, lane: 1, squad: 1, shields: 3, score: 0,
    gateIdx: 0, gateY: 112, speed: 62, status: 'playing', gates: [],
    bannerText: 'Steer Pip into the matching science gate!', bannerMood: 'idle', hitRegions: [], lastTs: 0
  };

  function beep(freq, dur, type) {
    if (!state.sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function buildRun() {
    const rng = createRng(state.seed);
    state.gates = shuffle(QUESTIONS, rng).slice(0, 10).map(function (q) {
      return { rule: q.rule, tip: q.tip, lanes: shuffle([{ text: q.right, ok: true }, { text: q.bad[0], ok: false }, { text: q.bad[1], ok: false }], rng) };
    });
    state.lane = 1; state.squad = 1; state.shields = 3; state.score = 0; state.gateIdx = 0; state.gateY = 112;
    state.status = 'playing'; state.bannerMood = 'idle'; state.bannerText = 'Steer Pip into the matching science gate!';
    renderCalm();
  }

  function resolveLane(chosenLane) {
    if (state.status !== 'playing' || state.paused) return;
    const g = state.gates[state.gateIdx];
    const picked = g.lanes[chosenLane];
    if (picked.ok) {
      state.squad += 1;
      state.score += 100;
      state.bannerMood = 'celebrate';
      state.bannerText = 'Splash-tastic! "' + picked.text + '" matches! Squad +1 otter!';
      beep(780, 0.14, 'sine');
    } else {
      state.shields = Math.max(0, state.shields - 1);
      state.bannerMood = 'encourage';
      const rightOpt = g.lanes.find(function (x) { return x.ok; });
      state.bannerText = 'Try next gate: "' + rightOpt.text + '" was right. ' + g.tip;
      beep(240, 0.14, 'sawtooth');
    }

    if (state.shields <= 0) {
      state.status = 'lost';
      renderCalm();
      return;
    }
    state.gateIdx += 1;
    state.gateY = 112;
    if (state.gateIdx >= state.gates.length) {
      state.status = 'won';
      beep(980, 0.25, 'triangle');
    }
    renderCalm();
  }

  function renderCalm(preserveFocus) {
    const prev = preserveFocus || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('calmGuideImg').src = IMG_PATHS[state.bannerMood] || IMG_PATHS.idle;
    const gateNum = Math.min(state.gateIdx + 1, state.gates.length);
    document.getElementById('calmStats').textContent = 'Gate ' + gateNum + ' / ' + state.gates.length + ' · Otter Squad: ' + state.squad + ' · Shields: ' + state.shields + ' · Score: ' + state.score;
    document.getElementById('calmFeedback').textContent = state.bannerText;

    const lanesEl = document.getElementById('calmLanes');
    lanesEl.innerHTML = '';
    const ruleEl = document.getElementById('calmRule');

    if (state.status !== 'playing') {
      ruleEl.textContent = state.status === 'won' ? 'Springs Complete! Pip\'s Otter Squad made it!' : 'Out of Round Shields — Ready to Try Again?';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'lane-btn';
      retry.dataset.focusKey = 'calm-retry';
      retry.textContent = state.status === 'won' ? 'Play Another River Run' : 'Retry Run (Keep Stars)';
      retry.addEventListener('click', function () {
        state.seed += 1;
        buildRun();
      });
      lanesEl.appendChild(retry);
    } else {
      const g = state.gates[state.gateIdx];
      ruleEl.textContent = g.rule;
      g.lanes.forEach(function (opt, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lane-btn';
        btn.dataset.focusKey = 'lane-' + idx;
        const badge = document.createElement('span');
        badge.className = 'lane-num';
        badge.textContent = 'Lane ' + (idx + 1) + ' (Key ' + (idx + 1) + ')';
        const txt = document.createElement('span');
        txt.textContent = opt.text;
        btn.appendChild(badge);
        btn.appendChild(txt);
        btn.addEventListener('click', function () {
          state.lane = idx;
          resolveLane(idx);
        });
        lanesEl.appendChild(btn);
      });
    }

    if (state.calm && prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target) target.focus();
    }
  }

  function wrapLines(text, maxChars) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    words.forEach(function (w) {
      if ((cur + ' ' + w).trim().length <= maxChars) {
        cur = (cur + ' ' + w).trim();
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawOverlayCard(title, sub, btnLabel, actionId) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(220, 145, 520, 240, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 28px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(title, 480, 210);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(sub, 480, 255);
    ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.roundRect(360, 295, 240, 52, 12); ctx.fill();
    ctx.fillStyle = '#052E16'; ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(btnLabel, 480, 328);
    state.hitRegions.push({ x: 360, y: 295, w: 240, h: 52, action: actionId });
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);

    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.28;
      ctx.drawImage(imgs.backdrop, 0, 0, 960, 540);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = '#0369A1';
    ctx.fillRect(85, 86, 790, 398);
    for (let i = 0; i < 3; i += 1) {
      const lx = LANE_X[i] - 110;
      ctx.fillStyle = i === state.lane ? 'rgba(56, 189, 248, 0.28)' : 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(lx, 88, 220, 394);
      ctx.strokeStyle = i === state.lane ? '#FDE047' : '#7DD3FC';
      ctx.lineWidth = i === state.lane ? 3 : 1.5;
      ctx.strokeRect(lx, 88, 220, 394);
      state.hitRegions.push({ x: lx, y: 88, w: 220, h: 394, action: 'lane-' + i });
    }

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 960, 82);
    const g = state.gates[Math.min(state.gateIdx, state.gates.length - 1)];
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 23px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.status === 'playing' ? g.rule : 'Springs Run Summary', 480, 34);
    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('Gate ' + Math.min(state.gateIdx + 1, 10) + '/10   |   Squad: ' + state.squad + ' Otters   |   Shields: ' + state.shields + '   |   Score: ' + state.score, 480, 64);

    if (state.status === 'playing') {
      g.lanes.forEach(function (opt, idx) {
        const cx = LANE_X[idx];
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx - 100, state.gateY, 200, 74, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 16px system-ui, sans-serif';
        const lines = wrapLines(opt.text, 20);
        lines.forEach(function (line, li) {
          ctx.fillText(line, cx, state.gateY + 32 + li * 20);
        });
      });
    }

    const px = LANE_X[state.lane];
    const otter = imgs[state.bannerMood] || imgs.idle;
    if (otter && otter.complete) {
      ctx.drawImage(otter, px - 34, 404, 68, 68);
    }
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('Squad x' + state.squad, px, 400);

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 488, 960, 52);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.bannerText, 480, 519);

    if (state.paused) {
      state.hitRegions = [];
      drawOverlayCard('River Run Paused', 'Catch your breath! Click anywhere to resume.', 'Resume Run', 'resume');
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: 'resume' }];
    } else if (state.status === 'won') {
      state.hitRegions = [];
      drawOverlayCard('Springs Finish Reached!', 'Otter Squad: ' + state.squad + ' | Final Score: ' + state.score, 'Play New Run', 'restart');
    } else if (state.status === 'lost') {
      state.hitRegions = [];
      drawOverlayCard('Shields Used This Round', 'No stars lost! Ready for another river run?', 'Retry Run', 'restart');
    }
  }

  function tick(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;
    if (!state.paused && !state.calm && state.status === 'playing') {
      state.gateY += state.speed * dt;
      if (state.gateY >= 338) resolveLane(state.lane);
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
        else if (r.action === 'restart') { state.seed += 1; buildRun(); }
        else if (r.action.indexOf('lane-') === 0) {
          state.lane = parseInt(r.action.slice(5), 10);
          beep(460, 0.05, 'triangle');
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

  document.getElementById('newBtn').addEventListener('click', function () {
    state.seed += 1;
    buildRun();
  });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'arrowleft' || k === 'a') { state.lane = Math.max(0, state.lane - 1); }
    else if (k === 'arrowright' || k === 'd') { state.lane = Math.min(2, state.lane + 1); }
    else if (k === '1' || k === '2' || k === '3') {
      const idx = parseInt(k, 10) - 1;
      state.lane = idx;
      if (state.calm) resolveLane(idx);
    }
  });

  buildRun();
  requestAnimationFrame(tick);
})();
