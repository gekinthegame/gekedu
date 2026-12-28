(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/culture-mexico/v1/guide-idle.png',
    encourage: '../../themes/culture-mexico/v1/guide-encourage.png',
    celebrate: '../../themes/culture-mexico/v1/guide-celebrate.png'
  };

  const TRAILS = [
    {
      id: 'greetings',
      label: 'Greetings & Politeness',
      rows: [
        { en: 'Hello!', ok: '¡Hola!', bad: ['¡Adiós!', 'Gracias'] },
        { en: 'Good morning!', ok: 'Buenos días', bad: ['Buenas noches', 'Por favor'] },
        { en: 'Good afternoon!', ok: 'Buenas tardes', bad: ['Buenos días', 'De nada'] },
        { en: 'Good night!', ok: 'Buenas noches', bad: ['¡Hola!', 'Mucho gusto'] },
        { en: 'Please', ok: 'Por favor', bad: ['Gracias', 'Perdón'] },
        { en: 'Thank you', ok: 'Gracias', bad: ['¡Adiós!', 'Sí'] },
        { en: 'You are welcome', ok: 'De nada', bad: ['Por favor', '¿Cómo estás?'] },
        { en: 'Goodbye!', ok: '¡Adiós!', bad: ['Buenos días', 'Me llamo'] }
      ]
    },
    {
      id: 'simon',
      label: 'Simón Dice Actions',
      rows: [
        { en: 'Stand up!', ok: 'Levántate', bad: ['Siéntate', 'Camina'] },
        { en: 'Sit down!', ok: 'Siéntate', bad: ['Salta', 'Escucha'] },
        { en: 'Listen!', ok: 'Escucha', bad: ['Mira', 'Corre'] },
        { en: 'Look!', ok: 'Mira', bad: ['Canta', 'Dibuja'] },
        { en: 'Jump!', ok: 'Salta', bad: ['Duerme', 'Lee'] },
        { en: 'Walk!', ok: 'Camina', bad: ['Escucha', 'Siéntate'] },
        { en: 'Raise your hand!', ok: 'Levanta la mano', bad: ['Abre el libro', 'Cierra la puerta'] },
        { en: 'Open the book!', ok: 'Abre el libro', bad: ['Salta', 'Mira'] }
      ]
    },
    {
      id: 'colors',
      label: 'Colors, Food & Family',
      rows: [
        { en: 'Red', ok: 'Rojo', bad: ['Azul', 'Verde'] },
        { en: 'Blue', ok: 'Azul', bad: ['Amarillo', 'Negro'] },
        { en: 'Green', ok: 'Verde', bad: ['Blanco', 'Naranja'] },
        { en: 'Water', ok: 'El agua', bad: ['El pan', 'La manzana'] },
        { en: 'Apple', ok: 'La manzana', bad: ['La leche', 'El queso'] },
        { en: 'Milk', ok: 'La leche', bad: ['El sol', 'El libro'] },
        { en: 'Mom', ok: 'Mamá', bad: ['Hermano', 'Abuelo'] },
        { en: 'Friend', ok: 'Amigo / Amiga', bad: ['Casa', 'Escuela'] }
      ]
    }
  ];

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
    return Number.isFinite(n) && n > 0 ? n : 162;
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  let audioCtx = null;
  const state = {
    trailIdx: 0, seed: readSeed(), calm: false, paused: false, sound: true,
    steps: [], rowIdx: 0, shields: 3, won: false, lost: false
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

  function speakSpanish(phrase) {
    if (!state.sound || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = 'es-MX'; u.rate = 0.88;
    window.speechSynthesis.speak(u);
  }

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function startClimb() {
    const rng = createRng(state.seed);
    const trail = TRAILS[state.trailIdx];
    state.steps = trail.rows.map(function (r) {
      const stones = shuffle(
        [{ text: r.ok, ok: true, state: 'idle' }].concat(r.bad.map(function (b) { return { text: b, ok: false, state: 'idle' }; })),
        rng
      );
      return { en: r.en, okText: r.ok, stones: stones };
    });
    state.rowIdx = 0; state.shields = 3; state.won = false; state.lost = false;
    setGuide('idle', 'Step on the matching Spanish stone on Row 1 to climb!');
    render();
  }

  function stepStone(row, idx) {
    if (state.paused || state.won || state.lost || row !== state.rowIdx) return;
    const step = state.steps[row];
    const stone = step.stones[idx];
    if (stone.ok) {
      stone.state = 'cleared';
      state.rowIdx += 1;
      beep(780, 0.14, 'sine');
      if (state.rowIdx >= state.steps.length) {
        state.won = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', '¡Bravo! You reached the Summit Chest across all 8 rows!');
      } else {
        setGuide('celebrate', '¡Muy bien! "' + step.en + '" = "' + step.okText + '". Keep climbing!');
      }
      render('stone-' + state.rowIdx + '-0');
    } else {
      stone.state = 'wobbled';
      state.shields = Math.max(0, state.shields - 1);
      beep(240, 0.14, 'sawtooth');
      if (state.shields <= 0) {
        state.lost = true;
        setGuide('encourage', 'Round shields used! Press New Climb to recharge (your trail skills stay strong!).');
      } else {
        setGuide('encourage', '"' + stone.text + '" wobbled! Try another stone for "' + step.en + '".');
      }
      render('stone-' + row + '-' + idx);
    }
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const tabs = document.getElementById('deckTabs');
    tabs.innerHTML = '';
    TRAILS.forEach(function (t, i) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bar-btn' + (i === state.trailIdx ? ' bar-btn-active' : '');
      b.textContent = t.label;
      b.addEventListener('click', function () { state.trailIdx = i; state.seed += 1; startClimb(); });
      tabs.appendChild(b);
    });

    document.getElementById('stepStat').textContent = 'Row: ' + Math.min(state.rowIdx + 1, 8) + ' / 8';
    document.getElementById('pipStat').textContent = 'Shields: ' + state.shields;
    const active = state.steps[Math.min(state.rowIdx, state.steps.length - 1)];
    document.getElementById('promptText').textContent = state.won ? 'Summit Reached!' : 'Step on: "' + active.en + '"';

    const rowsEl = document.getElementById('obbyRows');
    rowsEl.innerHTML = '';
    state.steps.forEach(function (step, r) {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'obby-row';
      const isCur = r === state.rowIdx && !state.won && !state.lost;
      const tag = document.createElement('div');
      tag.className = 'row-tag' + (isCur ? ' active' : '');
      tag.textContent = r === 7 ? 'Row 8 ★' : 'Row ' + (r + 1);
      rowDiv.appendChild(tag);

      step.stones.forEach(function (st, c) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'stone-btn'; b.dataset.focusKey = 'stone-' + r + '-' + c;
        if (st.state === 'cleared') b.classList.add('cleared');
        if (st.state === 'wobbled') b.classList.add('wobbled');
        if (isCur && st.state === 'idle') b.classList.add('active');
        b.disabled = !isCur || st.state !== 'idle';
        b.textContent = isCur ? '[' + (c + 1) + '] ' + st.text : st.text;
        b.addEventListener('click', function () { stepStone(r, c); });
        rowDiv.appendChild(b);
      });
      rowsEl.appendChild(rowDiv);
    });

    if (prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target && !target.disabled) target.focus();
    }
  }

  function togglePause() {
    state.paused = !state.paused;
    document.getElementById('pauseOverlay').classList.toggle('open', state.paused);
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
    if (state.paused) document.getElementById('resumeBtn').focus();
  }

  document.getElementById('speakBtn').addEventListener('click', function () {
    if (state.rowIdx < state.steps.length) speakSpanish(state.steps[state.rowIdx].okText);
  });
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startClimb(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);
  document.getElementById('calmBtn').addEventListener('click', function () {
    state.calm = !state.calm;
    document.getElementById('stage').classList.toggle('calm', state.calm);
    this.classList.toggle('bar-btn-calm-on', state.calm);
    this.setAttribute('aria-pressed', String(state.calm));
    this.textContent = state.calm ? 'Calm Mode: ON' : 'Calm Mode: OFF';
  });
  document.getElementById('sfxBtn').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    this.textContent = state.sound ? 'Sound: ON' : 'Sound: OFF';
  });

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k >= '1' && k <= '3') stepStone(state.rowIdx, parseInt(k, 10) - 1);
  });

  startClimb();
})();
