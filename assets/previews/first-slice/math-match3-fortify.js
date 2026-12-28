(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/medieval-times/v1/guide-idle.png',
    celebrate: '../../themes/medieval-times/v1/guide-celebrate.png',
    encourage: '../../themes/medieval-times/v1/guide-encourage.png'
  };

  const FAMILIES = [
    { val: 12, color: '#38BDF8', forms: ['6+6', '8+4', '10+2', '12'] },
    { val: 15, color: '#4ADE80', forms: ['7+8', '10+5', '9+6', '15'] },
    { val: 20, color: '#FACC15', forms: ['10+10', '14+6', '12+8', '20'] },
    { val: 100, color: '#F472B6', forms: ['50+50', '60+40', '90+10', '100'] }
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
    return Number.isFinite(n) && n > 0 ? n : 221;
  }

  let audioCtx = null;
  const SIZE = 5;
  const state = {
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    grid: [], selected: null, hintCells: [], wave: 1, clearsInWave: 0, score: 0, won: false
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

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function makeTile(excludeVal) {
    const pool = excludeVal ? FAMILIES.filter(function (f) { return f.val !== excludeVal; }) : FAMILIES;
    const fam = pool[Math.floor(state.rng() * pool.length)];
    return { val: fam.val, color: fam.color, text: fam.forms[Math.floor(state.rng() * fam.forms.length)] };
  }

  function findMatches(g) {
    const hits = {};
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        const v = g[r][c].val;
        if (c <= SIZE - 3 && g[r][c + 1].val === v && g[r][c + 2].val === v) {
          hits[r + ',' + c] = hits[r + ',' + (c + 1)] = hits[r + ',' + (c + 2)] = [r, c];
        }
        if (r <= SIZE - 3 && g[r + 1][c].val === v && g[r + 2][c].val === v) {
          hits[r + ',' + c] = hits[(r + 1) + ',' + c] = hits[(r + 2) + ',' + c] = [r, c];
        }
      }
    }
    return Object.keys(hits).map(function (k) { const p = k.split(','); return [parseInt(p[0], 10), parseInt(p[1], 10)]; });
  }

  function swapCells(a, b) {
    const tmp = state.grid[a.r][a.c];
    state.grid[a.r][a.c] = state.grid[b.r][b.c];
    state.grid[b.r][b.c] = tmp;
  }

  function findFirstValidSwap() {
    const dirs = [[0, 1], [1, 0]];
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        for (let d = 0; d < dirs.length; d += 1) {
          const nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (nr >= SIZE || nc >= SIZE) continue;
          swapCells({ r: r, c: c }, { r: nr, c: nc });
          const ok = findMatches(state.grid).length > 0;
          swapCells({ r: r, c: c }, { r: nr, c: nc });
          if (ok) return [{ r: r, c: c }, { r: nr, c: nc }];
        }
      }
    }
    return null;
  }

  function fillNoInitialMatches() {
    for (let tries = 0; tries < 25; tries += 1) {
      state.grid = Array.from({ length: SIZE }, function (_, r) {
        return Array.from({ length: SIZE }, function (__, c) {
          let bad = null;
          if (c >= 2 && state.grid[r] && state.grid[r][c - 1].val === state.grid[r][c - 2].val) bad = state.grid[r][c - 1].val;
          return makeTile(bad);
        });
      });
      while (findMatches(state.grid).length > 0) {
        findMatches(state.grid).forEach(function (pt) { state.grid[pt[0]][pt[1]] = makeTile(state.grid[pt[0]][pt[1]].val); });
      }
      if (findFirstValidSwap()) return;
    }
  }

  function startMatch() {
    state.rng = createRng(state.seed);
    state.selected = null; state.hintCells = []; state.wave = 1; state.clearsInWave = 0;
    state.score = 0; state.won = false;
    fillNoInitialMatches();
    setGuide('idle', 'Swap 2 adjacent tiles to make 3 matching equivalents and power the Lantern Turret!');
    render();
  }

  function refillCleared(matches) {
    matches.forEach(function (pt) { state.grid[pt[0]][pt[1]] = null; });
    for (let c = 0; c < SIZE; c += 1) {
      const col = [];
      for (let r = SIZE - 1; r >= 0; r -= 1) if (state.grid[r][c]) col.push(state.grid[r][c]);
      while (col.length < SIZE) col.push(makeTile());
      for (let r = SIZE - 1; r >= 0; r -= 1) state.grid[r][c] = col[SIZE - 1 - r];
    }
  }

  function clickTile(r, c) {
    if (state.paused || state.won) return;
    state.hintCells = [];
    if (!state.selected) {
      state.selected = { r: r, c: c };
      beep(520, 0.06, 'triangle');
      render('m3-' + r + '-' + c);
      return;
    }
    const prev = state.selected;
    state.selected = null;
    if (prev.r === r && prev.c === c) { render('m3-' + r + '-' + c); return; }
    if (Math.abs(prev.r - r) + Math.abs(prev.c - c) !== 1) {
      state.selected = { r: r, c: c }; render('m3-' + r + '-' + c); return;
    }

    swapCells(prev, { r: r, c: c });
    let matches = findMatches(state.grid);
    if (!matches.length) {
      swapCells(prev, { r: r, c: c });
      beep(240, 0.12, 'sawtooth');
      setGuide('encourage', 'No 3-in-a-row equivalent match there! Look for 12, 15, 20, or 100 lines.');
      render('m3-' + r + '-' + c);
      return;
    }

    let totalCleared = 0;
    while (matches.length) {
      totalCleared += matches.length;
      refillCleared(matches);
      matches = findMatches(state.grid);
    }
    state.score += totalCleared * 40;
    state.clearsInWave += 1;
    beep(800, 0.14, 'sine');
    if (state.clearsInWave >= 2) {
      state.wave += 1; state.clearsInWave = 0;
      if (state.wave > 5) {
        state.won = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Lanternkeep Defended! All 5 Number-Cloud Waves pushed back!');
      } else {
        setGuide('celebrate', 'Turret Fired (' + totalCleared + ' tiles)! Welcome to Wave ' + state.wave + '/5!');
      }
    } else {
      setGuide('celebrate', 'Turret hit for ' + totalCleared + ' equivalent tiles (+' + (totalCleared * 40) + ')!');
    }
    if (!state.won && !findFirstValidSwap()) fillNoInitialMatches();
    render('m3-' + r + '-' + c);
  }

  function showHint() {
    if (state.paused || state.won) return;
    const sw = findFirstValidSwap();
    if (!sw) { fillNoInitialMatches(); render('hintBtn'); return; }
    state.hintCells = [sw[0].r + ',' + sw[0].c, sw[1].r + ',' + sw[1].c];
    setGuide('idle', 'Hint: Swap the two green-highlighted tiles!');
    beep(600, 0.08, 'sine');
    render('m3-' + sw[0].r + '-' + sw[0].c);
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    document.getElementById('waveStat').textContent = 'Wave: ' + Math.min(state.wave, 5) + ' / 5';
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;

    const fk = document.getElementById('familyKey');
    fk.innerHTML = '';
    FAMILIES.forEach(function (f) {
      const sp = document.createElement('span');
      sp.className = 'fam-pill'; sp.style.backgroundColor = f.color;
      sp.textContent = 'Value ' + f.val;
      fk.appendChild(sp);
    });

    const gridEl = document.getElementById('m3Grid');
    gridEl.innerHTML = '';
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        const t = state.grid[r][c];
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'm3-tile';
        b.dataset.focusKey = 'm3-' + r + '-' + c;
        b.style.backgroundColor = t.color;
        b.textContent = t.text;
        if (state.selected && state.selected.r === r && state.selected.c === c) b.classList.add('selected');
        if (state.hintCells.indexOf(r + ',' + c) >= 0) b.classList.add('hinted');
        b.addEventListener('click', function () { clickTile(r, c); });
        gridEl.appendChild(b);
      }
    }
    if (prev) {
      const target = document.querySelector('[data-focus-key="' + prev + '"]');
      if (target) target.focus();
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

  document.getElementById('hintBtn').addEventListener('click', showHint);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startMatch(); });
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
    else if (k === 'h') showHint();
  });

  startMatch();
})();
