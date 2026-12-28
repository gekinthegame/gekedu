(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/ocean-explorers/v1/guide-idle.png',
    encourage: '../../themes/ocean-explorers/v1/guide-encourage.png',
    celebrate: '../../themes/ocean-explorers/v1/guide-celebrate.png'
  };

  const TREASURES = ['Pearl', 'Golden Shell', 'Compass', 'Starfish', 'Sea Crown', 'Reef Lantern'];

  const DECKS = [
    {
      id: 'colors',
      label: 'Colores × Cosas',
      rows: [
        { es: 'Rojo', en: 'Red' },
        { es: 'Azul', en: 'Blue' },
        { es: 'Verde', en: 'Green' },
        { es: 'Amarillo', en: 'Yellow' },
        { es: 'Morado', en: 'Purple' }
      ],
      cols: [
        { es: 'El Sol', en: 'Sun' },
        { es: 'El Pez', en: 'Fish' },
        { es: 'La Flor', en: 'Flower' },
        { es: 'El Gato', en: 'Cat' },
        { es: 'El Libro', en: 'Book' }
      ]
    },
    {
      id: 'days',
      label: 'Días × Números',
      rows: [
        { es: 'Lunes', en: 'Monday' },
        { es: 'Martes', en: 'Tuesday' },
        { es: 'Miércoles', en: 'Wednesday' },
        { es: 'Jueves', en: 'Thursday' },
        { es: 'Viernes', en: 'Friday' }
      ],
      cols: [
        { es: 'Uno', en: 'One' },
        { es: 'Dos', en: 'Two' },
        { es: 'Tres', en: 'Three' },
        { es: 'Cuatro', en: 'Four' },
        { es: 'Cinco', en: 'Five' }
      ]
    },
    {
      id: 'family',
      label: 'Familia × Animales',
      rows: [
        { es: 'Mamá', en: 'Mom' },
        { es: 'Papá', en: 'Dad' },
        { es: 'Hermano', en: 'Brother' },
        { es: 'Hermana', en: 'Sister' },
        { es: 'Abuela', en: 'Grandma' }
      ],
      cols: [
        { es: 'Perro', en: 'Dog' },
        { es: 'Pájaro', en: 'Bird' },
        { es: 'Tortuga', en: 'Turtle' },
        { es: 'Caballo', en: 'Horse' },
        { es: 'Rana', en: 'Frog' }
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
    return Number.isFinite(n) && n > 0 ? n : 64;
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

  let audioCtx = null;
  const state = {
    deckIdx: 0,
    seed: readSeed(),
    calm: false,
    paused: false,
    sound: true,
    peek: false,
    targets: [],
    targetIdx: 0,
    batteries: 12,
    pings: {},
    focusR: 0,
    focusC: 0,
    over: false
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

  function speakSpanish(phrase) {
    if (!state.sound || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = 'es-MX';
    u.rate = 0.88;
    window.speechSynthesis.speak(u);
  }

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function startReef() {
    const rng = createRng(state.seed);
    const coords = [];
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) coords.push({ r: r, c: c });
    }
    const picked = shuffle(coords, rng).slice(0, TREASURES.length);
    state.targets = picked.map(function (pt, idx) {
      return { r: pt.r, c: pt.c, name: TREASURES[idx], found: false };
    });
    state.targetIdx = 0;
    state.batteries = 12;
    state.pings = {};
    state.over = false;
    setGuide('idle', 'Read the English clue and ping the matching Spanish coordinate cell!');
    render();
  }

  function compassHint(fromR, fromC, toR, toC) {
    const parts = [];
    if (toR < fromR) parts.push('↑ North');
    else if (toR > fromR) parts.push('↓ South');
    if (toC < fromC) parts.push('← West');
    else if (toC > fromC) parts.push('→ East');
    return parts.join(' ');
  }

  function pingCell(r, c) {
    if (state.over || state.paused) return;
    state.focusR = r;
    state.focusC = c;
    const deck = DECKS[state.deckIdx];
    const t = state.targets[state.targetIdx];
    const key = r + '-' + c;

    if (r === t.r && c === t.c) {
      t.found = true;
      state.pings[key] = 'FOUND: ' + t.name;
      beep(820, 0.16, 'sine');
      state.targetIdx += 1;
      if (state.targetIdx >= state.targets.length) {
        state.over = true;
        beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Reef Complete! You found all 6 treasures! Click New Reef for another coordinates map.');
      } else {
        setGuide('celebrate', '¡Excelente! Found ' + t.name + ' at (' + deck.rows[r].es + ', ' + deck.cols[c].es + ')!');
      }
      render('cell-' + r + '-' + c);
      return;
    }

    state.batteries = Math.max(0, state.batteries - 1);
    const arrow = compassHint(r, c, t.r, t.c);
    state.pings[key] = arrow;
    beep(260, 0.12, 'sawtooth');
    if (state.batteries <= 0) {
      state.over = true;
      setGuide('encourage', 'Out of Sonar Batteries! You found ' + state.targetIdx + '/6 treasures. Click New Reef to recharge!');
    } else {
      setGuide('encourage', 'You pinged (' + deck.rows[r].es + ', ' + deck.cols[c].es + '). Sonar says: go ' + arrow + '!');
    }
    render('cell-' + r + '-' + c);
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const tabs = document.getElementById('deckTabs');
    tabs.innerHTML = '';
    DECKS.forEach(function (d, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-btn' + (idx === state.deckIdx ? ' bar-btn-active' : '');
      btn.textContent = d.label;
      btn.addEventListener('click', function () {
        state.deckIdx = idx;
        state.seed += 1;
        startReef();
      });
      tabs.appendChild(btn);
    });

    const deck = DECKS[state.deckIdx];
    const foundCount = state.targets.filter(function (x) { return x.found; }).length;
    document.getElementById('foundStat').textContent = 'Found: ' + foundCount + ' / ' + state.targets.length;
    document.getElementById('batStat').textContent = 'Batteries: ' + state.batteries;

    const clueEl = document.getElementById('clueText');
    if (state.targetIdx < state.targets.length) {
      const t = state.targets[state.targetIdx];
      clueEl.textContent = 'Find ' + t.name + ': "' + deck.rows[t.r].en + ' + ' + deck.cols[t.c].en + '"';
    } else {
      clueEl.textContent = 'All 6 Coral Reef Treasures Discovered!';
    }

    const table = document.getElementById('sonarTable');
    table.innerHTML = '';
    const corner = document.createElement('div');
    corner.className = 'hdr-cell';
    corner.textContent = 'Row \\ Col';
    table.appendChild(corner);

    deck.cols.forEach(function (col) {
      const hd = document.createElement('div');
      hd.className = 'hdr-cell';
      hd.textContent = col.es;
      if (state.peek) {
        const sub = document.createElement('span');
        sub.className = 'hdr-sub';
        sub.textContent = col.en;
        hd.appendChild(sub);
      }
      table.appendChild(hd);
    });

    deck.rows.forEach(function (row, r) {
      const rhd = document.createElement('div');
      rhd.className = 'hdr-cell';
      rhd.textContent = row.es;
      if (state.peek) {
        const sub = document.createElement('span');
        sub.className = 'hdr-sub';
        sub.textContent = row.en;
        rhd.appendChild(sub);
      }
      table.appendChild(rhd);

      deck.cols.forEach(function (_, c) {
        const key = r + '-' + c;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sonar-cell';
        btn.dataset.focusKey = 'cell-' + key;
        const mark = state.pings[key];
        const foundObj = state.targets.find(function (x) { return x.found && x.r === r && x.c === c; });
        if (foundObj) {
          btn.classList.add('found');
          btn.textContent = '★ ' + foundObj.name;
          btn.disabled = true;
        } else if (mark) {
          btn.classList.add('pinged');
          btn.textContent = mark;
        } else {
          btn.textContent = 'Ping';
        }
        btn.addEventListener('click', function () { pingCell(r, c); });
        table.appendChild(btn);
      });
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
    if (state.targetIdx >= state.targets.length) return;
    const deck = DECKS[state.deckIdx];
    const t = state.targets[state.targetIdx];
    speakSpanish(deck.rows[t.r].es + ', ' + deck.cols[t.c].es);
  });

  document.getElementById('peekBtn').addEventListener('click', function () {
    state.peek = !state.peek;
    this.classList.toggle('bar-btn-active', state.peek);
    this.setAttribute('aria-pressed', String(state.peek));
    render('peekBtn');
  });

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

  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startReef(); });
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'h') document.getElementById('peekBtn').click();
    else if (e.key === 'ArrowUp') { state.focusR = Math.max(0, state.focusR - 1); render('cell-' + state.focusR + '-' + state.focusC); }
    else if (e.key === 'ArrowDown') { state.focusR = Math.min(4, state.focusR + 1); render('cell-' + state.focusR + '-' + state.focusC); }
    else if (e.key === 'ArrowLeft') { state.focusC = Math.max(0, state.focusC - 1); render('cell-' + state.focusR + '-' + state.focusC); }
    else if (e.key === 'ArrowRight') { state.focusC = Math.min(4, state.focusC + 1); render('cell-' + state.focusR + '-' + state.focusC); }
  });

  startReef();
})();
