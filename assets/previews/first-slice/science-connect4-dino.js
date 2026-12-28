(() => {
  'use strict';

  const ROWS = 6;
  const COLS = 7;

  const QUESTIONS = [
    { q: 'Earth\'s outer crust underneath soil, beaches, and oceans is made of:', a: 'Solid rock', d: ['Plastic foam', 'Compressed clouds'], note: 'Earth is made of rock beneath soil and oceans.' },
    { q: 'Which force pulls a dropped fossil rock downward toward the ground?', a: 'Gravity', d: ['Magnetism', 'Static wind'], note: 'Earth\'s gravity pulls objects toward the ground.' },
    { q: 'A magnet moves a steel paper clip through thin cardboard. What does this prove?', a: 'Magnets can attract certain metals without touching', d: ['Cardboard creates electricity', 'Wood is magnetic'], note: 'Magnetic force acts across gaps without touching.' },
    { q: 'How does soil slowly form over long periods of time?', a: 'Weathered rock bits mix with decaying leaves and plants', d: ['Plastic melts into sand', 'Rain freezes into pebbles'], note: 'Soil forms from broken-down rock plus organic matter (humus).' },
    { q: 'Tugging a wagon handle toward yourself is what kind of force?', a: 'A pull', d: ['A push', 'No force'], note: 'Pulls move objects closer; pushes move objects away.' },
    { q: 'You give a toy dino cart a stronger push than before. What happens?', a: 'It moves faster and rolls farther', d: ['It moves slower and stops early', 'Its weight disappears'], note: 'Greater force causes a greater change in motion.' },
    { q: 'Which state of matter keeps its own shape when moved between trays?', a: 'Solid', d: ['Liquid', 'Gas'], note: 'Solids keep their own shape; liquids and gases flow.' },
    { q: 'Pouring 1 cup of water from a tall glass into a wide bowl changes its:', a: 'Shape, while its volume stays 1 cup', d: ['Total amount to 2 cups', 'State into solid rock'], note: 'Liquids take their container\'s shape without changing volume.' },
    { q: 'Puddles on a sunny dinosaur trail dry up because liquid water turns into:', a: 'Invisible water vapor gas', d: ['Hard pebbles', 'Dry salt'], note: 'Sunlight warms liquid water into water vapor gas.' },
    { q: 'Which everyday tool measures temperature accurately in degrees?', a: 'A thermometer', d: ['A hand lens', 'A balance scale'], note: 'A thermometer measures how hot or cold matter is.' },
    { q: 'Which soil lets water drain straight through fastest because of large grain gaps?', a: 'Coarse sandy soil', d: ['Fine clay-rich humus', 'Thick mud'], note: 'Large spaces between sand grains let water pass quickly.' },
    { q: 'Which object will a bar magnet attract?', a: 'An iron nail', d: ['A wooden stick', 'A rubber eraser'], note: 'Magnets attract iron and steel, not wood or rubber.' },
    { q: 'Which sentence is a DIRECT observation you can see right now?', a: 'The fossil rock has three spiral ridges', d: ['A dino walked here on Tuesday', 'This rock feels happy'], note: 'Direct observations record only what your senses or tools detect.' },
    { q: 'Why do scientists repeat the same test multiple times?', a: 'To check that fair tests give results that agree', d: ['To guess randomly', 'To change the rules each try'], note: 'Repeated fair trials confirm that findings are reliable.' }
  ];

  const stage = document.getElementById('stage');
  const guideImg = document.getElementById('guideImg');
  const guideMsg = document.getElementById('guideMsg');
  const youScoreEl = document.getElementById('youScore');
  const botScoreEl = document.getElementById('botScore');
  const colBtnsEl = document.getElementById('colBtns');
  const gridBoardEl = document.getElementById('gridBoard');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initialSeed() {
    const raw = new URLSearchParams(window.location.search).get('seed');
    if (raw && /^-?\d+$/.test(raw.trim())) return parseInt(raw.trim(), 10) >>> 0;
    return (Date.now() & 0xffffffff) >>> 0;
  }

  const state = {
    seed: initialSeed(),
    rng: null,
    board: [],
    winCells: [],
    youWins: 0,
    botWins: 0,
    turn: 'player', // 'player' | 'quiz' | 'bot' | 'over'
    pendingCol: -1,
    activeQuiz: null,
    qQueue: [],
    winner: 0, // 0 none, 1 player, 2 bot, 3 draw
    calmMode: false,
    paused: false,
    sfxOn: true,
    audioCtx: null,
    botTimer: null
  };
  state.rng = mulberry32(state.seed);

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(state.rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function ensureAudio() {
    if (!state.sfxOn) return null;
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audioCtx = new AC();
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended') state.audioCtx.resume();
    return state.audioCtx;
  }

  function playTone(f1, f2, dur, wave, gainVal) {
    const ac = ensureAudio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f1, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, f2), ac.currentTime + dur);
    g.gain.setValueAtTime(gainVal, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function sfxDrop() { playTone(380, 180, 0.11, 'triangle', 0.12); }
  function sfxWrong() { playTone(220, 130, 0.18, 'triangle', 0.11); }
  function sfxWin() {
    [523, 659, 784, 1046].forEach((n, idx) => setTimeout(() => playTone(n, n * 1.03, 0.14, 'triangle', 0.12), idx * 55));
  }

  function nextQuiz() {
    if (state.qQueue.length === 0) state.qQueue = shuffle(QUESTIONS);
    const raw = state.qQueue.pop();
    const opts = shuffle([
      { text: raw.a, ok: true },
      { text: raw.d[0], ok: false },
      { text: raw.d[1], ok: false }
    ]);
    return { q: raw.q, opts, note: raw.note };
  }

  function startMatch(advanceSeed) {
    if (state.botTimer) clearTimeout(state.botTimer);
    if (advanceSeed) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = mulberry32(state.seed);
    }
    state.board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    state.winCells = [];
    state.turn = 'player';
    state.pendingCol = -1;
    state.activeQuiz = null;
    state.winner = 0;
    state.qQueue = shuffle(QUESTIONS);
    guideImg.src = '../../themes/dinosaurs/v1/guide-idle.png';
    guideMsg.textContent = 'Pick any column (1–7) and solve a Science card to drop your Gold Amber disc!';
    render();
  }

  function findDropRow(col) {
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (state.board[r][col] === 0) return r;
    }
    return -1;
  }

  function findWin(player) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        if (state.board[r][c] !== player) continue;
        for (const [dr, dc] of dirs) {
          const cells = [[r, c]];
          for (let k = 1; k < 4; k += 1) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || state.board[nr][nc] !== player) break;
            cells.push([nr, nc]);
          }
          if (cells.length === 4) return cells;
        }
      }
    }
    return null;
  }

  function boardIsFull() {
    return state.board[0].every((v) => v !== 0);
  }

  function chooseColumn(col) {
    if (state.turn !== 'player' || state.paused) return;
    if (findDropRow(col) < 0) return;
    state.pendingCol = col;
    state.activeQuiz = nextQuiz();
    state.turn = 'quiz';
    render();
  }

  function answerQuiz(idx) {
    if (state.turn !== 'quiz' || !state.activeQuiz || state.paused) return;
    const picked = state.activeQuiz.opts[idx];
    const note = state.activeQuiz.note;
    const col = state.pendingCol;
    state.pendingCol = -1;
    state.activeQuiz = null;

    if (picked.ok) {
      const r = findDropRow(col);
      if (r >= 0) state.board[r][col] = 1;
      sfxDrop();
      const win = findWin(1);
      if (win) {
        state.winCells = win;
        state.winner = 1;
        state.youWins += 1;
        state.turn = 'over';
        sfxWin();
        guideImg.src = '../../themes/dinosaurs/v1/guide-celebrate.png';
        guideMsg.textContent = `4 in a row! ${note}`;
        render();
        return;
      }
      if (boardIsFull()) {
        state.winner = 3;
        state.turn = 'over';
        guideMsg.textContent = 'Tie board! Full 7×6 grid filled.';
        render();
        return;
      }
      guideImg.src = '../../themes/dinosaurs/v1/guide-celebrate.png';
      guideMsg.textContent = `Disc dropped in Col ${col + 1}! ${note}`;
      queueBotTurn();
    } else {
      sfxWrong();
      guideImg.src = '../../themes/dinosaurs/v1/guide-encourage.png';
      guideMsg.textContent = `Not quite: ${note} Trixie drops next!`;
      queueBotTurn();
    }
  }

  function pickBotColumn() {
    const openCols = [];
    for (let c = 0; c < COLS; c += 1) {
      if (findDropRow(c) >= 0) openCols.push(c);
    }
    for (const c of openCols) {
      const r = findDropRow(c);
      state.board[r][c] = 2;
      const win = findWin(2);
      state.board[r][c] = 0;
      if (win) return c;
    }
    for (const c of openCols) {
      const r = findDropRow(c);
      state.board[r][c] = 1;
      const block = findWin(1);
      state.board[r][c] = 0;
      if (block) return c;
    }
    const order = [3, 2, 4, 1, 5, 0, 6];
    for (const c of order) {
      if (openCols.includes(c)) return c;
    }
    return openCols[0];
  }

  function queueBotTurn() {
    state.turn = 'bot';
    render();
    state.botTimer = setTimeout(runBotTurn, state.calmMode ? 50 : 600);
  }

  function runBotTurn() {
    if (state.paused || state.turn !== 'bot') return;
    const col = pickBotColumn();
    if (col === undefined) {
      state.winner = 3;
      state.turn = 'over';
      render();
      return;
    }
    const r = findDropRow(col);
    state.board[r][col] = 2;
    sfxDrop();
    const win = findWin(2);
    if (win) {
      state.winCells = win;
      state.winner = 2;
      state.botWins += 1;
      state.turn = 'over';
      sfxWin();
      guideImg.src = '../../themes/dinosaurs/v1/guide-encourage.png';
      guideMsg.textContent = 'Trixie connected 4! Try another round!';
      render();
      return;
    }
    if (boardIsFull()) {
      state.winner = 3;
      state.turn = 'over';
      guideMsg.textContent = 'Draw game! The whole fossil grid is full.';
      render();
      return;
    }
    state.turn = 'player';
    guideImg.src = '../../themes/dinosaurs/v1/guide-idle.png';
    render();
  }

  function render() {
    stage.classList.toggle('calm', state.calmMode);
    youScoreEl.textContent = `🟡 You: ${state.youWins}`;
    botScoreEl.textContent = `🔴 Trixie: ${state.botWins}`;

    const colNodes = [];
    for (let c = 0; c < COLS; c += 1) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'col-btn';
      b.textContent = `↓${c + 1}`;
      b.disabled = state.turn !== 'player' || state.paused || findDropRow(c) < 0;
      b.setAttribute('aria-label', `Drop in column ${c + 1}`);
      b.addEventListener('click', () => chooseColumn(c));
      colNodes.push(b);
    }
    colBtnsEl.replaceChildren(...colNodes);

    const winSet = new Set(state.winCells.map(([r, c]) => `${r},${c}`));
    const cellNodes = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const div = document.createElement('div');
        const val = state.board[r][c];
        div.className = `cell${val === 1 ? ' p1' : val === 2 ? ' p2' : ''}${winSet.has(`${r},${c}`) ? ' win' : ''}`;
        cellNodes.push(div);
      }
    }
    gridBoardEl.replaceChildren(...cellNodes);
    renderModal();
    updateToolbar();
  }

  function renderModal() {
    if (state.paused) {
      const h = document.createElement('h2');
      h.textContent = 'Match Paused';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt';
      b.textContent = 'Resume Fossil Drop';
      b.addEventListener('click', togglePause);
      modalCard.replaceChildren(h, b);
      modalBackdrop.classList.add('open');
      return;
    }
    if (state.turn === 'quiz' && state.activeQuiz) {
      const badge = document.createElement('span');
      badge.className = 'quiz-badge';
      badge.textContent = `Column ${state.pendingCol + 1} · Science Drop Check`;
      const qEl = document.createElement('p');
      qEl.className = 'quiz-q';
      qEl.textContent = state.activeQuiz.q;
      const list = document.createElement('div');
      list.className = 'quiz-opts';
      state.activeQuiz.opts.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'quiz-opt';
        const num = document.createElement('span');
        num.className = 'quiz-num';
        num.textContent = String(idx + 1);
        const txt = document.createElement('span');
        txt.textContent = opt.text;
        b.append(num, txt);
        b.addEventListener('click', () => answerQuiz(idx));
        list.append(b);
      });
      modalCard.replaceChildren(badge, qEl, list);
      modalBackdrop.classList.add('open');
      return;
    }
    if (state.turn === 'over') {
      const h = document.createElement('h2');
      h.textContent = state.winner === 1 ? 'You Connected 4!' : state.winner === 2 ? 'Trixie Connected 4!' : 'Draw Match!';
      const p = document.createElement('p');
      p.textContent = guideMsg.textContent;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt';
      b.textContent = 'Play New Match';
      b.addEventListener('click', () => startMatch(true));
      modalCard.replaceChildren(h, p, b);
      modalBackdrop.classList.add('open');
      return;
    }
    modalBackdrop.classList.remove('open');
  }

  function updateToolbar() {
    const calmBtn = document.getElementById('calmBtn');
    calmBtn.textContent = state.calmMode ? 'Calm Mode: ON' : 'Calm Mode: OFF';
    calmBtn.setAttribute('aria-pressed', String(state.calmMode));
    calmBtn.classList.toggle('bar-btn-calm-on', state.calmMode);

    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(state.paused));
    pauseBtn.classList.toggle('bar-btn-active', state.paused);

    const sfxBtn = document.getElementById('sfxBtn');
    sfxBtn.textContent = state.sfxOn ? 'Sound: ON' : 'Sound: MUTED';
    sfxBtn.setAttribute('aria-pressed', String(state.sfxOn));
  }

  function togglePause() {
    state.paused = !state.paused;
    if (!state.paused && state.turn === 'bot') queueBotTurn();
    else render();
  }

  document.getElementById('calmBtn').addEventListener('click', () => { state.calmMode = !state.calmMode; render(); });
  document.getElementById('newBtn').addEventListener('click', () => startMatch(true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; render(); });

  document.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k === 'p') { evt.preventDefault(); togglePause(); return; }
    if (k === 'c') { evt.preventDefault(); state.calmMode = !state.calmMode; render(); return; }
    if (k === 'n') { evt.preventDefault(); startMatch(true); return; }
    if (k === 'm') { evt.preventDefault(); state.sfxOn = !state.sfxOn; render(); return; }
    if (state.paused) return;
    if (state.turn === 'quiz' && (k === '1' || k === '2' || k === '3')) {
      answerQuiz(parseInt(k, 10) - 1);
      return;
    }
    if (state.turn === 'player' && /^[1-7]$/.test(k)) {
      chooseColumn(parseInt(k, 10) - 1);
    }
  });

  startMatch(false);
})();
