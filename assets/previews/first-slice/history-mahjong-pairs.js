(() => {
  'use strict';

  const DECKS = [
    {
      id: 'maps',
      title: 'Maps & Globe (SS.2.G.1)',
      pairs: [
        ['Compass Rose', 'Shows N, S, E, W directions'],
        ['Equator', '0° line around Earth\'s middle'],
        ['Tallahassee', 'Capital city of Florida'],
        ['Washington, D.C.', 'Capital of the United States'],
        ['North America', 'Our continent'],
        ['Map Key / Legend', 'Explains map symbols'],
        ['Globe', '3D round model of Earth'],
        ['Atlantic & Pacific', 'Oceans east & west of the U.S.']
      ]
    },
    {
      id: 'econ',
      title: 'Economics & Trade (SS.2.E.1)',
      pairs: [
        ['Goods', 'Physical items people buy (food, hats)'],
        ['Services', 'Helpful work (haircuts, repairs)'],
        ['Scarcity', 'Limited resources for many wants'],
        ['Producer', 'Person who makes goods or services'],
        ['Consumer', 'Person who buys or uses goods'],
        ['Trade', 'Exchanging goods between people/nations'],
        ['Saving', 'Keeping money for a future goal'],
        ['Supply & Demand', 'How much is made vs. wanted']
      ]
    },
    {
      id: 'history',
      title: 'History & U.S. Symbols (SS.2.A & CG)',
      pairs: [
        ['Primary Source', '1898 firsthand diary or photo'],
        ['Secondary Source', 'Modern textbook written later'],
        ['Decade', 'A period of 10 years'],
        ['Century', 'A period of 100 years'],
        ['Statue of Liberty', '1886 gift from France'],
        ['Ellis Island', 'Harbor arrival station (1892–1954)'],
        ['Bald Eagle', 'U.S. national bird symbol'],
        ['U.S. Constitution', 'Highest plan of U.S. laws']
      ]
    }
  ];

  const SLOTS = [
    // Layer 0: 3x4 grid (12 tiles)
    ...Array.from({ length: 12 }, (_, idx) => ({
      layer: 0,
      row: Math.floor(idx / 4),
      col: idx % 4
    })),
    // Layer 1: 2x2 center cap (4 tiles) covering (0,1), (0,2), (1,1), (1,2)
    { layer: 1, row: 0, col: 1 },
    { layer: 1, row: 0, col: 2 },
    { layer: 1, row: 1, col: 1 },
    { layer: 1, row: 1, col: 2 }
  ];

  const stage = document.getElementById('stage');
  const guideImg = document.getElementById('guideImg');
  const guideMsg = document.getElementById('guideMsg');
  const pairStats = document.getElementById('pairStats');
  const boardContainer = document.getElementById('boardContainer');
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
    deckIdx: 0,
    tiles: [],
    selectedIdx: -1,
    hintPair: [],
    moves: 0,
    calmMode: false,
    paused: false,
    sfxOn: true,
    audioCtx: null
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

  function sfxMatch() { playTone(523, 784, 0.12, 'triangle', 0.11); }
  function sfxWrong() { playTone(220, 140, 0.15, 'triangle', 0.10); }
  function sfxWin() {
    [523, 659, 784, 1046].forEach((n, idx) => setTimeout(() => playTone(n, n * 1.03, 0.14, 'triangle', 0.12), idx * 55));
  }

  function startDeck(deckIdx, advanceSeed) {
    state.deckIdx = deckIdx;
    if (advanceSeed) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = mulberry32(state.seed);
    }
    const deck = DECKS[deckIdx];
    const cards = [];
    deck.pairs.forEach(([term, match], pairId) => {
      cards.push({ pairId, role: 'term', text: term, fact: `${term} = ${match}` });
      cards.push({ pairId, role: 'match', text: match, fact: `${term} = ${match}` });
    });
    const shuffled = shuffle(cards);
    state.tiles = SLOTS.map((slot, idx) => ({
      ...slot,
      ...shuffled[idx],
      cleared: false
    }));
    state.selectedIdx = -1;
    state.hintPair = [];
    state.moves = 0;
    guideImg.src = '../../themes/western-cowboys/v1/guide-idle.png';
    guideMsg.textContent = `Deck: ${deck.title}. Click any two FREE matching tiles!`;
    render();
  }

  function isTileFree(idx) {
    const t = state.tiles[idx];
    if (!t || t.cleared) return false;
    if (state.calmMode) return true;
    const covered = state.tiles.some((other) => !other.cleared && other.layer > t.layer && other.row === t.row && other.col === t.col);
    if (covered) return false;
    const hasLeft = state.tiles.some((other) => !other.cleared && other.layer === t.layer && other.row === t.row && other.col === t.col - 1);
    const hasRight = state.tiles.some((other) => !other.cleared && other.layer === t.layer && other.row === t.row && other.col === t.col + 1);
    return !hasLeft || !hasRight;
  }

  function findFreeMatchingPair() {
    const freeIndices = state.tiles.map((_, i) => i).filter((i) => isTileFree(i));
    for (let i = 0; i < freeIndices.length; i += 1) {
      for (let j = i + 1; j < freeIndices.length; j += 1) {
        if (state.tiles[freeIndices[i]].pairId === state.tiles[freeIndices[j]].pairId) {
          return [freeIndices[i], freeIndices[j]];
        }
      }
    }
    return [];
  }

  function shuffleRemainingTiles() {
    if (state.paused) return;
    const openIndices = state.tiles.map((_, i) => i).filter((i) => !state.tiles[i].cleared);
    if (openIndices.length <= 1) return;
    const payloads = shuffle(openIndices.map((i) => ({
      pairId: state.tiles[i].pairId,
      role: state.tiles[i].role,
      text: state.tiles[i].text,
      fact: state.tiles[i].fact
    })));
    openIndices.forEach((tileIdx, pIdx) => {
      Object.assign(state.tiles[tileIdx], payloads[pIdx]);
    });
    state.selectedIdx = -1;
    state.hintPair = [];
    guideMsg.textContent = 'Remaining tiles shuffled! Find a matching pair.';
    render();
  }

  function triggerHint() {
    if (state.paused) return;
    const pair = findFreeMatchingPair();
    if (pair.length === 2) {
      state.hintPair = pair;
      guideMsg.textContent = 'Sunny lit up a free matching pair in pink!';
      render();
    } else {
      shuffleRemainingTiles();
    }
  }

  function clickTile(idx) {
    if (state.paused || !isTileFree(idx)) return;
    state.hintPair = [];
    if (state.selectedIdx === idx) {
      state.selectedIdx = -1;
      render();
      return;
    }
    if (state.selectedIdx < 0) {
      state.selectedIdx = idx;
      render();
      return;
    }
    state.moves += 1;
    const first = state.tiles[state.selectedIdx];
    const second = state.tiles[idx];
    if (first.pairId === second.pairId) {
      first.cleared = true;
      second.cleared = true;
      state.selectedIdx = -1;
      sfxMatch();
      guideImg.src = '../../themes/western-cowboys/v1/guide-celebrate.png';
      guideMsg.textContent = `Match! ${first.fact}`;
      const leftPairs = state.tiles.filter((t) => !t.cleared).length / 2;
      if (leftPairs === 0) sfxWin();
      else if (findFreeMatchingPair().length === 0) shuffleRemainingTiles();
      render();
    } else {
      state.selectedIdx = -1;
      sfxWrong();
      guideImg.src = '../../themes/western-cowboys/v1/guide-encourage.png';
      guideMsg.textContent = `"${first.text}" and "${second.text}" do not match. Try another pair!`;
      render();
    }
  }

  function render() {
    stage.classList.toggle('calm', state.calmMode);
    const remainingPairs = state.tiles.filter((t) => !t.cleared).length / 2;
    pairStats.textContent = `Pairs Left: ${remainingPairs} / 8 · Moves: ${state.moves}`;

    boardContainer.className = state.calmMode ? 'calm-list' : 'pyramid-box';
    const nodes = [];
    state.tiles.forEach((tile, idx) => {
      if (tile.cleared) return;
      const free = isTileFree(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !free || state.paused;
      const classes = ['tile-btn', tile.role, `layer${tile.layer}`, free ? 'free' : 'blocked'];
      if (state.calmMode) classes.push('calm-tile');
      if (state.selectedIdx === idx) classes.push('selected');
      if (state.hintPair.includes(idx)) classes.push('hinted');
      btn.className = classes.join(' ');
      if (!state.calmMode) {
        const leftPx = tile.col * 184 + (tile.layer === 1 ? -8 : 0) + 14;
        const topPx = tile.row * 126 + (tile.layer === 1 ? -10 : 0) + 18;
        btn.style.left = `${leftPx}px`;
        btn.style.top = `${topPx}px`;
      }
      const tag = document.createElement('span');
      tag.className = 'tile-tag';
      tag.textContent = tile.role === 'term' ? 'Concept' : 'Meaning';
      const txt = document.createElement('span');
      txt.className = 'tile-text';
      txt.textContent = tile.text;
      const foot = document.createElement('span');
      foot.className = 'tile-tag';
      foot.textContent = free ? 'OPEN' : 'LOCKED';
      btn.append(tag, txt, foot);
      btn.addEventListener('click', () => clickTile(idx));
      nodes.push(btn);
    });
    boardContainer.replaceChildren(...nodes);

    renderModal(remainingPairs);
    updateToolbar();
  }

  function renderModal(remainingPairs) {
    if (state.paused) {
      const h = document.createElement('h2');
      h.textContent = 'Pyramid Paused';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'modal-btn';
      b.textContent = 'Resume Game';
      b.addEventListener('click', togglePause);
      modalCard.replaceChildren(h, b);
      modalBackdrop.classList.add('open');
      return;
    }
    if (remainingPairs === 0) {
      const h = document.createElement('h2');
      h.textContent = 'Pyramid Cleared!';
      const p = document.createElement('p');
      p.textContent = `You matched all 8 pairs of ${DECKS[state.deckIdx].title} in ${state.moves} moves!`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'modal-btn';
      b.textContent = 'Play New Pyramid';
      b.addEventListener('click', () => startDeck(state.deckIdx, true));
      modalCard.replaceChildren(h, p, b);
      modalBackdrop.classList.add('open');
      return;
    }
    modalBackdrop.classList.remove('open');
  }

  function updateToolbar() {
    DECKS.forEach((_, idx) => {
      document.getElementById(`deckBtn${idx}`).classList.toggle('bar-btn-active', idx === state.deckIdx);
    });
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
    render();
  }

  DECKS.forEach((_, idx) => {
    document.getElementById(`deckBtn${idx}`).addEventListener('click', () => startDeck(idx, false));
  });
  document.getElementById('calmBtn').addEventListener('click', () => { state.calmMode = !state.calmMode; render(); });
  document.getElementById('newBtn').addEventListener('click', () => startDeck(state.deckIdx, true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; render(); });
  document.getElementById('hintBtn').addEventListener('click', triggerHint);
  document.getElementById('shuffleBtn').addEventListener('click', shuffleRemainingTiles);

  document.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k === 'p') { evt.preventDefault(); togglePause(); return; }
    if (k === 'c') { evt.preventDefault(); state.calmMode = !state.calmMode; render(); return; }
    if (k === 'n') { evt.preventDefault(); startDeck(state.deckIdx, true); return; }
    if (k === 'm') { evt.preventDefault(); state.sfxOn = !state.sfxOn; render(); return; }
    if (k === 'h') { evt.preventDefault(); triggerHint(); return; }
    if (k === 's') { evt.preventDefault(); shuffleRemainingTiles(); }
  });

  startDeck(0, false);
})();
