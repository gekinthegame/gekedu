(function () {
  'use strict';

  const ROUNDS = [
    { q: 'Light the harbor station that welcomed immigrants (1892-1954)!', right: 'Ellis Island', bad: ['Mount Rushmore', 'Grand Canyon', 'Hoover Dam'], tip: 'Ellis Island in New York Harbor processed millions of arriving newcomers.' },
    { q: 'Light the year the Declaration of Independence was signed!', right: '1776', bad: ['1492', '1865', '1969'], tip: 'The Declaration of Independence was adopted on July 4, 1776.' },
    { q: 'Light the ocean touching Florida\'s east coast!', right: 'Atlantic Ocean', bad: ['Pacific Ocean', 'Arctic Ocean', 'Indian Ocean'], tip: 'The Atlantic Ocean lies directly east of Florida.' },
    { q: 'Light the written plan of U.S. government laws!', right: 'U.S. Constitution', bad: ['Compass Rose', 'Map Scale', 'Almanac'], tip: 'The U.S. Constitution sets up laws, branches, and citizen rights.' },
    { q: 'Light the New York Harbor gift standing for freedom (1886)!', right: 'Statue of Liberty', bad: ['Golden Gate', 'Space Needle', 'Alamo'], tip: 'The Statue of Liberty greets ships entering New York Harbor.' },
    { q: 'Light the U.S. national bird shown on the Great Seal!', right: 'Bald eagle', bad: ['Flamingo', 'Pelican', 'Blue jay'], tip: 'The bald eagle is a national symbol of the United States.' },
    { q: 'Light the map symbol that points North, South, East, West!', right: 'Compass rose', bad: ['Equator line', 'Price tag', 'Timeline'], tip: 'A compass rose helps readers tell direction on a map.' },
    { q: 'Light the state capital city of Florida!', right: 'Tallahassee', bad: ['Miami', 'Tampa', 'Jacksonville'], tip: 'Tallahassee is Florida\'s capital city.' },
    { q: 'Light the word for trading items without money!', right: 'Barter', bad: ['Salary', 'Deposit', 'Tax'], tip: 'Bartering means trading goods or services directly.' },
    { q: 'Light the span equal to 100 years!', right: 'Century', bad: ['Decade', 'Fortnight', 'Quarter'], tip: 'One century equals 100 years; one decade equals 10.' }
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/medieval-times/v1/backdrop.webp',
    idle: '../../themes/medieval-times/v1/guide-idle.png'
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
    return Number.isFinite(n) && n > 0 ? n : 148;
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
  const PAD_X = [430, 565, 700, 835];
  const PAD_Y = 432;
  const LAUNCH_X = 115;
  const LAUNCH_Y = 395;
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    rounds: [], rIdx: 0, angle: 45, power: 68, proj: null,
    lit: 0, score: 0, won: false, banner: 'Set Angle & Power, then launch your Starlight Beacon onto the right pad!',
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

  function startQuest() {
    state.rng = createRng(state.seed);
    state.rounds = shuffle(ROUNDS, state.rng).slice(0, 6).map(function (rd) {
      const raw = [{ text: rd.right, ok: true }].concat(rd.bad.map(function (b) { return { text: b, ok: false }; }));
      return { q: rd.q, tip: rd.tip, pads: shuffle(raw, state.rng) };
    });
    state.rIdx = 0; state.lit = 0; state.score = 0; state.won = false; state.proj = null;
    state.banner = 'Aim and launch the Starlight Beacon onto the matching pad!';
    syncSliders(); renderCalm();
  }

  function syncSliders() {
    document.getElementById('angSlider').value = String(state.angle);
    document.getElementById('powSlider').value = String(state.power);
    document.getElementById('angVal').textContent = String(state.angle);
    document.getElementById('powVal').textContent = String(state.power);
  }

  function launchVelocity() {
    const rad = (state.angle * Math.PI) / 180;
    const spd = 290 + (state.power / 100) * 430;
    return { vx: Math.cos(rad) * spd, vy: -Math.sin(rad) * spd };
  }

  function launchBeacon() {
    if (state.paused || state.won || state.proj || state.calm) return;
    const v = launchVelocity();
    state.proj = { x: LAUNCH_X, y: LAUNCH_Y, vx: v.vx, vy: v.vy };
    beep(540, 0.09, 'triangle');
  }

  function resolvePad(idx) {
    const rd = state.rounds[state.rIdx];
    const picked = rd.pads[idx];
    if (picked.ok) {
      state.lit += 1; state.score += 100;
      beep(820, 0.16, 'sine');
      if (state.lit >= state.rounds.length) {
        state.won = true; beep(980, 0.25, 'triangle');
        state.banner = 'All 6 Beacons Lit! Lanternkeep shines across history!';
      } else {
        state.rIdx += 1;
        state.banner = 'Beacon Lit (+100)! Aim for the next historical clue!';
      }
    } else {
      beep(240, 0.14, 'sawtooth');
      state.banner = '"' + picked.text + '" was not it. Tip: ' + rd.tip;
    }
    renderCalm();
  }

  function stepProj(dt) {
    const p = state.proj;
    if (!p) return;
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y >= PAD_Y - 12 && p.vy > 0) {
      for (let i = 0; i < PAD_X.length; i += 1) {
        if (Math.abs(p.x - PAD_X[i]) <= 56) {
          state.proj = null;
          resolvePad(i);
          return;
        }
      }
    }
    if (p.y > 495 || p.x > 960) {
      state.proj = null;
      beep(260, 0.1, 'sine');
      state.banner = 'Missed the stone pads — tweak Angle or Power and launch again!';
    }
  }

  function drawArcPreview() {
    const v = launchVelocity();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.65)';
    for (let i = 1; i <= 14; i += 1) {
      const t = i * 0.085;
      const px = LAUNCH_X + v.vx * t;
      const py = LAUNCH_Y + v.vy * t + 0.5 * 420 * t * t;
      if (py > 470) break;
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function wrapLines(text, max) {
    const words = text.split(' '), out = [];
    let cur = '';
    words.forEach(function (w) {
      if ((cur + ' ' + w).trim().length <= max) cur = (cur + ' ' + w).trim();
      else { if (cur) out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out;
  }

  function drawCanvas() {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 960, 540);
    if (imgs.backdrop && imgs.backdrop.complete) {
      ctx.globalAlpha = 0.28; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#1E293B'; ctx.fillRect(0, 452, 960, 40);
    ctx.fillStyle = '#475569'; ctx.fillRect(65, 395, 100, 58);
    ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(LAUNCH_X, LAUNCH_Y, 15, 0, Math.PI * 2); ctx.fill();

    if (!state.proj && !state.won) drawArcPreview();

    const rd = state.rounds[Math.min(state.rIdx, state.rounds.length - 1)];
    PAD_X.forEach(function (cx, idx) {
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(cx - 58, PAD_Y - 16, 116, 56, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      wrapLines(rd.pads[idx].text, 13).forEach(function (line, li) {
        ctx.fillText(line, cx, PAD_Y + 6 + li * 15);
      });
    });

    if (state.proj) {
      ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.arc(state.proj.x, state.proj.y, 13, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 74);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(rd.q, 480, 32);
    ctx.fillStyle = '#93C5FD'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText('Beacon ' + Math.min(state.lit + 1, 6) + '/6   |   Score: ' + state.score, 480, 58);

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 492, 960, 48);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText(state.banner, 480, 521);

    if (state.paused || state.won) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Catapult Paused' : 'All 6 Beacons Lit!', 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click anywhere to start a new quest', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const rd = state.rounds[Math.min(state.rIdx, state.rounds.length - 1)];
    document.getElementById('calmStats').textContent = 'Beacon ' + Math.min(state.lit + 1, 6) + ' / 6 · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.won ? 'Quest Complete! All 6 Beacons Lit!' : rd.q;
    document.getElementById('calmFeedback').textContent = state.banner;
    const row = document.getElementById('calmPads');
    row.innerHTML = '';
    if (state.won) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pad-btn'; b.textContent = 'Play New History Quest';
      b.addEventListener('click', function () { state.seed += 1; startQuest(); });
      row.appendChild(b); return;
    }
    rd.pads.forEach(function (pad, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pad-btn'; b.dataset.focusKey = 'pad-' + idx;
      b.textContent = (idx + 1) + '. ' + pad.text;
      b.addEventListener('click', function () { resolvePad(idx); });
      row.appendChild(b);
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
    if (!state.paused && !state.calm && !state.won) stepProj(dt);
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
        else if (r.action === 'restart') { state.seed += 1; startQuest(); }
        return;
      }
    }
    launchBeacon();
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
  }

  document.getElementById('angSlider').addEventListener('input', function () { state.angle = parseInt(this.value, 10); syncSliders(); });
  document.getElementById('powSlider').addEventListener('input', function () { state.power = parseInt(this.value, 10); syncSliders(); });
  document.getElementById('fireBtn').addEventListener('click', launchBeacon);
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
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startQuest(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (e.key === 'ArrowUp') { state.angle = Math.min(75, state.angle + 3); syncSliders(); }
    else if (e.key === 'ArrowDown') { state.angle = Math.max(20, state.angle - 3); syncSliders(); }
    else if (e.key === 'ArrowLeft') { state.power = Math.max(35, state.power - 4); syncSliders(); }
    else if (e.key === 'ArrowRight') { state.power = Math.min(100, state.power + 4); syncSliders(); }
    else if (e.key === ' ' && !state.calm) { e.preventDefault(); launchBeacon(); }
    else if (state.calm && k >= '1' && k <= '4') resolvePad(parseInt(k, 10) - 1);
  });

  startQuest();
  requestAnimationFrame(tick);
})();
