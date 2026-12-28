(function () {
  'use strict';

  const QUESTIONS = [
    { q: 'Which one is computer HARDWARE you can touch?', right: 'Keyboard', bad: ['Drawing App', 'Browser Tab'], tip: 'Hardware includes physical parts like keyboards, mice, and monitors.' },
    { q: 'Which one is SOFTWARE that runs on a device?', right: 'Music Player App', bad: ['Monitor Stand', 'Power Cord'], tip: 'Software is the set of programs and instructions running on hardware.' },
    { q: 'What do 4 full Wi-Fi bars mean?', right: 'Strong Signal', bad: ['Low Battery', 'Device Asleep'], tip: 'Full signal bars mean a strong wireless network connection.' },
    { q: 'What do 0 signal bars with a slash mean?', right: 'No Connection', bad: ['Volume Muted', 'Fast Upload'], tip: 'Zero bars with a slash mean the device is disconnected from Wi-Fi.' },
    { q: 'Which block repeats steps 4 times cleanly?', right: 'REPEAT 4', bad: ['STOP ALL', 'VOLUME UP'], tip: 'A repeat loop avoids copying the same step over and over.' },
    { q: 'What does debugging a program mean?', right: 'Fixing an error', bad: ['Unplugging screen', 'Deleting keyboard'], tip: 'Debugging means finding and repairing mistakes in code.' },
    { q: 'With a practice passcode like "sun-otter-9", who can know real ones?', right: 'Only Parents & You', bad: ['Everyone Online', 'Strangers in Chat'], tip: 'Keep real passwords private with your parents only.' },
    { q: 'What should you do if a strange pop-up asks for your street name?', right: 'Ask a Grown-Up', bad: ['Type It Quickly', 'Share With Friends'], tip: 'Never share home details online; ask a parent for help.' },
    { q: 'How should you carry a classroom tablet safely?', right: 'With Two Hands', bad: ['By Its Screen Corner', 'Beside an Open Cup'], tip: 'Use two hands and keep food and drinks away from devices.' },
    { q: 'Which device sends sound INPUT into a computer?', right: 'Microphone', bad: ['Paper Printer', 'Desk Lamp'], tip: 'Microphones capture audio input from the room.' },
    { q: 'Which practice passcode is safest to copy as an example?', right: 'blue-river-42 (practice)', bad: ['1234', 'abc'], tip: 'Longer multi-word practice passcodes are harder to guess.' },
    { q: 'If code checks "IF wall ahead THEN turn", what is that?', right: 'A Conditional', bad: ['A Speaker', 'A Printer'], tip: 'Conditionals make decisions based on whether a rule is true.' }
  ];

  const IMG_PATHS = {
    backdrop: '../../themes/robots-and-inventors/v1/backdrop.webp',
    idle: '../../themes/robots-and-inventors/v1/guide-idle.png'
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
    return Number.isFinite(n) && n > 0 ? n : 112;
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
  const BUMPERS = [{ x: 250, y: 185, r: 58 }, { x: 480, y: 165, r: 58 }, { x: 710, y: 185, r: 58 }];
  let audioCtx = null;
  const imgs = {};
  Object.keys(IMG_PATHS).forEach(function (k) { const im = new Image(); im.src = IMG_PATHS[k]; imgs[k] = im; });

  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    prompts: [], pIdx: 0, balls: 5, score: 0, status: 'playing',
    ball: null, flipL: 0, flipR: 0, banner: 'Press Space or Launch to fire the energy ball!', hitRegions: [], lastTs: 0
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

  function startMatch() {
    state.rng = createRng(state.seed);
    state.prompts = shuffle(QUESTIONS, state.rng).slice(0, 8).map(function (item) {
      return { q: item.q, tip: item.tip, opts: shuffle([{ text: item.right, ok: true }, { text: item.bad[0], ok: false }, { text: item.bad[1], ok: false }], state.rng) };
    });
    state.pIdx = 0; state.balls = 5; state.score = 0; state.status = 'playing';
    state.ball = null; state.banner = 'Launch the energy ball and bounce off the matching bumper!';
    renderCalm();
  }

  function launchBall() {
    if (state.paused || state.status !== 'playing' || state.ball || state.calm) return;
    const angle = -Math.PI / 2 + (state.rng() - 0.5) * 0.45;
    state.ball = { x: 480, y: 405, vx: Math.cos(angle) * 380, vy: -440, r: 14, cool: 0 };
    beep(540, 0.08, 'triangle');
  }

  function hitBumper(idx) {
    if (state.status !== 'playing' || state.paused) return;
    const cur = state.prompts[state.pIdx];
    const picked = cur.opts[idx];
    if (picked.ok) {
      state.score += 150;
      state.pIdx += 1;
      beep(820, 0.16, 'sine');
      if (state.pIdx >= state.prompts.length) {
        state.status = 'won'; state.ball = null; beep(980, 0.25, 'triangle');
        state.banner = 'Vault Unlocked! All 8 Sprocket signals solved!';
      } else {
        state.banner = 'Vault Charge +150! Next prompt ready!';
      }
    } else {
      beep(240, 0.14, 'sawtooth');
      state.banner = 'Wrong bumper ("' + picked.text + '"). Tip: ' + cur.tip;
    }
    renderCalm();
  }

  function stepPhysics(dt) {
    if (state.flipL > 0) state.flipL = Math.max(0, state.flipL - dt);
    if (state.flipR > 0) state.flipR = Math.max(0, state.flipR - dt);
    const b = state.ball;
    if (!b) return;
    if (b.cool > 0) b.cool -= dt;
    b.vy += 310 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < 134 + b.r) { b.x = 134 + b.r; b.vx = Math.abs(b.vx) * 0.92; }
    if (b.x > 826 - b.r) { b.x = 826 - b.r; b.vx = -Math.abs(b.vx) * 0.92; }
    if (b.y < 88 + b.r) { b.y = 88 + b.r; b.vy = Math.abs(b.vy) * 0.92; }

    BUMPERS.forEach(function (bmp, idx) {
      const dx = b.x - bmp.x, dy = b.y - bmp.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bmp.r + b.r && dist > 0) {
        const nx = dx / dist, ny = dy / dist;
        b.x = bmp.x + nx * (bmp.r + b.r + 2);
        b.y = bmp.y + ny * (bmp.r + b.r + 2);
        b.vx = nx * 360; b.vy = ny * 360;
        if (b.cool <= 0) { b.cool = 0.38; hitBumper(idx); }
      }
    });

    if (b.y > 410 && b.y < 452) {
      if (b.x > 250 && b.x < 465) {
        b.y = 408;
        b.vy = state.flipL > 0 ? -520 : -240;
        b.vx += state.flipL > 0 ? 110 : 40;
        beep(440, 0.06, 'triangle');
      } else if (b.x > 495 && b.x < 710) {
        b.y = 408;
        b.vy = state.flipR > 0 ? -520 : -240;
        b.vx += state.flipR > 0 ? -110 : -40;
        beep(440, 0.06, 'triangle');
      }
    }

    if (b.y > 492) {
      state.ball = null;
      state.balls = Math.max(0, state.balls - 1);
      beep(210, 0.14, 'sawtooth');
      if (state.balls <= 0) state.status = 'lost';
      else state.banner = 'Ball drained — Press Space or Launch for next ball!';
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
      ctx.globalAlpha = 0.22; ctx.drawImage(imgs.backdrop, 0, 0, 960, 540); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.fillRect(130, 82, 700, 405);
    ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4; ctx.strokeRect(130, 82, 700, 405);

    const cur = state.prompts[Math.min(state.pIdx, state.prompts.length - 1)];
    BUMPERS.forEach(function (bmp, idx) {
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bmp.x, bmp.y, bmp.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.font = 'bold 13.5px system-ui, sans-serif'; ctx.textAlign = 'center';
      wrapLines(cur.opts[idx].text, 13).forEach(function (line, li) {
        ctx.fillText(line, bmp.x, bmp.y - 6 + li * 17);
      });
    });

    ctx.lineCap = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#38BDF8';
    ctx.beginPath(); ctx.moveTo(270, 425); ctx.lineTo(445, state.flipL > 0 ? 395 : 445); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(690, 425); ctx.lineTo(515, state.flipR > 0 ? 395 : 445); ctx.stroke();

    if (state.ball) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath(); ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, 960, 76);
    ctx.fillStyle = '#FDE047'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(cur.q, 480, 32);
    ctx.fillStyle = '#67E8F9'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText('Vault ' + Math.min(state.pIdx + 1, 8) + '/8   |   Balls: ' + state.balls + '   |   Score: ' + state.score, 480, 58);

    ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 490, 960, 50);
    ctx.fillStyle = '#E2E8F0'; ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillText(state.banner, 480, 520);

    if (state.paused || state.status !== 'playing') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1E293B'; ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(240, 165, 480, 200, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047'; ctx.font = 'bold 26px system-ui, sans-serif';
      const title = state.paused ? 'Pinball Paused' : (state.status === 'won' ? 'Vault Unlocked!' : 'Out of Energy Balls');
      ctx.fillText(title, 480, 235);
      ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.paused ? 'Click anywhere to resume' : 'Click anywhere to start a new table', 480, 290);
      state.hitRegions = [{ x: 0, y: 0, w: 960, h: 540, action: state.paused ? 'resume' : 'restart' }];
    }
  }

  function renderCalm(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const cur = state.prompts[Math.min(state.pIdx, state.prompts.length - 1)];
    document.getElementById('calmStats').textContent = 'Vault ' + Math.min(state.pIdx + 1, 8) + ' / 8 · Score: ' + state.score;
    document.getElementById('calmRule').textContent = state.status === 'playing' ? cur.q : 'Table Complete!';
    document.getElementById('calmFeedback').textContent = state.banner;
    const row = document.getElementById('calmBumpers');
    row.innerHTML = '';
    if (state.status !== 'playing') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bumper-btn'; b.textContent = 'Play New Pinball Table';
      b.addEventListener('click', function () { state.seed += 1; startMatch(); });
      row.appendChild(b); return;
    }
    cur.opts.forEach(function (opt, idx) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bumper-btn'; b.dataset.focusKey = 'bmp-' + idx;
      b.textContent = (idx + 1) + '. ' + opt.text;
      b.addEventListener('click', function () { hitBumper(idx); });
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
    if (!state.paused && !state.calm && state.status === 'playing') stepPhysics(dt);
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
        else if (r.action === 'restart') { state.seed += 1; startMatch(); }
        return;
      }
    }
    if (!state.ball) launchBall();
    else if (x < 480) state.flipL = 0.22; else state.flipR = 0.22;
  });

  function togglePause() {
    state.paused = !state.paused;
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
  }

  document.getElementById('flipLBtn').addEventListener('click', function () { state.flipL = 0.24; });
  document.getElementById('flipRBtn').addEventListener('click', function () { state.flipR = 0.24; });
  document.getElementById('launchBtn').addEventListener('click', launchBall);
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
    else if (k === 'arrowleft' || k === 'a' || k === 'z') state.flipL = 0.24;
    else if (k === 'arrowright' || k === 'd' || k === '/') state.flipR = 0.24;
    else if (k === ' ') { e.preventDefault(); launchBall(); }
    else if (state.calm && (k === '1' || k === '2' || k === '3')) hitBumper(parseInt(k, 10) - 1);
  });

  startMatch();
  requestAnimationFrame(tick);
})();
