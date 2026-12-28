(() => {
  'use strict';

  const COLORS = ['red', 'blue', 'green', 'gold'];
  const COLOR_LABELS = { red: 'Red', blue: 'Blue', green: 'Green', gold: 'Gold' };
  const WORDS_BY_CAT = {
    Noun: ['dragon', 'river', 'castle', 'lantern', 'kitten', 'library', 'planet', 'garden'],
    Verb: ['sparkle', 'giggle', 'explore', 'discover', 'dash', 'scribble', 'measure', 'bounce'],
    Adjective: ['fluffy', 'bright', 'clever', 'gentle', 'enormous', 'muddy', 'cheerful', 'cozy'],
    Compound: ['sunflower', 'backpack', 'starlight', 'treehouse', 'sailboat', 'rainbow', 'footstep', 'storybook']
  };
  const CATEGORIES = Object.keys(WORDS_BY_CAT);

  const stage = document.getElementById('stage');
  const guideImg = document.getElementById('guideImg');
  const guideMsg = document.getElementById('guideMsg');
  const botCountEl = document.getElementById('botCount');
  const deckLeftEl = document.getElementById('deckLeft');
  const discardSlot = document.getElementById('discardSlot');
  const handCardsEl = document.getElementById('handCards');
  const turnLabel = document.getElementById('turnLabel');
  const handCountEl = document.getElementById('handCount');
  const drawBtn = document.getElementById('drawBtn');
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
    deck: [],
    discard: [],
    activeColor: 'red',
    playerHand: [],
    botHand: [],
    turn: 'player', // 'player' | 'bot' | 'pick-color' | 'over'
    winner: '',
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

  function buildDeck() {
    const cards = [];
    let idCounter = 1;
    COLORS.forEach((color) => {
      CATEGORIES.forEach((cat, cIdx) => {
        const pool = WORDS_BY_CAT[cat];
        const w1 = pool[(COLORS.indexOf(color) * 2) % pool.length];
        const w2 = pool[(COLORS.indexOf(color) * 2 + 1) % pool.length];
        cards.push({ id: `c${idCounter++}`, color, category: cat, word: w1, action: null });
        cards.push({ id: `c${idCounter++}`, color, category: cat, word: w2, action: cIdx === 0 ? 'Skip' : null });
      });
    });
    for (let i = 0; i < 4; i += 1) {
      cards.push({ id: `w${idCounter++}`, color: 'wild', category: 'Wild', word: 'WILD COLOR', action: 'Wild' });
    }
    return shuffle(cards);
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

  function sfxPlay() { playTone(520, 740, 0.08, 'triangle', 0.11); }
  function sfxDraw() { playTone(320, 420, 0.07, 'sine', 0.08); }
  function sfxWin() {
    [523, 659, 784, 1046].forEach((n, idx) => setTimeout(() => playTone(n, n * 1.03, 0.14, 'triangle', 0.12), idx * 55));
  }

  function replenishDeckIfNeeded() {
    if (state.deck.length > 0 || state.discard.length <= 1) return;
    const top = state.discard.pop();
    state.deck = shuffle(state.discard);
    state.discard = [top];
  }

  function drawOneCard() {
    replenishDeckIfNeeded();
    return state.deck.pop() || null;
  }

  function topDiscard() {
    return state.discard[state.discard.length - 1];
  }

  function canPlay(card) {
    const top = topDiscard();
    if (!card || !top) return false;
    if (card.action === 'Wild') return true;
    if (card.color === state.activeColor) return true;
    if (card.category === top.category) return true;
    return false;
  }

  function startNewDeal(advanceSeed) {
    if (state.botTimer) clearTimeout(state.botTimer);
    if (advanceSeed) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = mulberry32(state.seed);
    }
    state.deck = buildDeck();
    state.playerHand = [];
    state.botHand = [];
    for (let i = 0; i < 6; i += 1) {
      state.playerHand.push(state.deck.pop());
      state.botHand.push(state.deck.pop());
    }
    let first = state.deck.pop();
    while (first && first.action === 'Wild') {
      state.deck.unshift(first);
      first = state.deck.pop();
    }
    state.discard = [first];
    state.activeColor = first.color;
    state.turn = 'player';
    state.winner = '';
    guideImg.src = '../../themes/monsters/v1/guide-idle.png';
    guideMsg.textContent = `Match ${COLOR_LABELS[state.activeColor]} OR the ${first.category} category!`;
    render();
  }

  function describeMatch(played, prevTop, prevColor) {
    if (played.action === 'Wild') return `Wild card! Color switched to ${COLOR_LABELS[state.activeColor]}.`;
    if (played.category === prevTop.category && played.color !== prevColor) {
      return `Category match! Both "${played.word}" and "${prevTop.word}" are ${played.category}s.`;
    }
    if (played.action === 'Skip') return `Skip card in ${COLOR_LABELS[state.activeColor]}! Bramble skips a turn.`;
    return `Matched ${COLOR_LABELS[state.activeColor]} with ${played.category} "${played.word}".`;
  }

  function playPlayerCard(index) {
    if (state.turn !== 'player' || state.paused) return;
    const card = state.playerHand[index];
    if (!canPlay(card)) return;
    const prevTop = topDiscard();
    const prevColor = state.activeColor;
    state.playerHand.splice(index, 1);
    state.discard.push(card);
    sfxPlay();

    if (state.playerHand.length === 0) {
      finishGame('player');
      return;
    }

    if (card.action === 'Wild') {
      state.turn = 'pick-color';
      guideImg.src = '../../themes/monsters/v1/guide-encourage.png';
      guideMsg.textContent = 'Pick the next card color!';
      render();
      return;
    }

    state.activeColor = card.color;
    const note = describeMatch(card, prevTop, prevColor);
    const yell = state.playerHand.length === 1 ? ' LAST CARD!' : '';
    guideImg.src = '../../themes/monsters/v1/guide-celebrate.png';
    guideMsg.textContent = `${note}${yell}`;

    if (card.action === 'Skip') {
      state.turn = 'player';
      render();
      return;
    }
    queueBotTurn();
  }

  function pickWildColor(color) {
    if (state.turn !== 'pick-color') return;
    state.activeColor = color;
    guideMsg.textContent = `Wild set to ${COLOR_LABELS[color]}! Bramble's turn.`;
    queueBotTurn();
  }

  function playerDraw() {
    if (state.turn !== 'player' || state.paused) return;
    const drawn = drawOneCard();
    sfxDraw();
    if (drawn) {
      state.playerHand.push(drawn);
      guideImg.src = '../../themes/monsters/v1/guide-idle.png';
      guideMsg.textContent = `You drew ${drawn.color === 'wild' ? 'a Wild card' : `${COLOR_LABELS[drawn.color]} "${drawn.word}" (${drawn.category})`}.`;
    }
    queueBotTurn();
  }

  function queueBotTurn() {
    state.turn = 'bot';
    render();
    const delay = state.calmMode ? 50 : 650;
    state.botTimer = setTimeout(runBotTurn, delay);
  }

  function runBotTurn() {
    if (state.paused || state.turn !== 'bot') return;
    const prevTop = topDiscard();
    const prevColor = state.activeColor;
    const playableIdx = state.botHand.findIndex((c) => canPlay(c));
    if (playableIdx >= 0) {
      const card = state.botHand.splice(playableIdx, 1)[0];
      state.discard.push(card);
      sfxPlay();
      if (state.botHand.length === 0) {
        finishGame('bot');
        return;
      }
      if (card.action === 'Wild') {
        const counts = {};
        state.botHand.forEach((c) => { if (c.color !== 'wild') counts[c.color] = (counts[c.color] || 0) + 1; });
        const bestColor = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || COLORS[0];
        state.activeColor = bestColor;
        guideMsg.textContent = `Bramble played Wild and picked ${COLOR_LABELS[bestColor]}! Your turn.`;
      } else {
        state.activeColor = card.color;
        const msg = describeMatch(card, prevTop, prevColor);
        if (card.action === 'Skip') {
          guideMsg.textContent = `Bramble played Skip (${card.word})! Bramble plays again.`;
          queueBotTurn();
          return;
        }
        guideMsg.textContent = `Bramble: ${msg} Your turn!`;
      }
    } else {
      const drawn = drawOneCard();
      sfxDraw();
      if (drawn) state.botHand.push(drawn);
      guideMsg.textContent = 'Bramble had no match and drew 1 card. Your turn!';
    }
    state.turn = 'player';
    guideImg.src = '../../themes/monsters/v1/guide-idle.png';
    render();
  }

  function finishGame(winner) {
    state.turn = 'over';
    state.winner = winner;
    sfxWin();
    guideImg.src = winner === 'player'
      ? '../../themes/monsters/v1/guide-celebrate.png'
      : '../../themes/monsters/v1/guide-encourage.png';
    guideMsg.textContent = winner === 'player'
      ? 'You emptied your hand first! Great grammar matching!'
      : 'Bramble finished first! Play another round to test your word strategy.';
    render();
  }

  function makeCardNode(card, overrideColor) {
    const el = document.createElement('div');
    el.className = `card ${overrideColor || card.color}`;
    const cat = document.createElement('span');
    cat.className = 'card-cat';
    cat.textContent = card.action === 'Skip' ? `${card.category} · SKIP` : card.category;
    const word = document.createElement('div');
    word.className = 'card-word';
    word.textContent = card.word;
    const foot = document.createElement('div');
    foot.className = 'card-foot';
    const left = document.createElement('span');
    left.textContent = card.color === 'wild' ? 'ANY' : COLOR_LABELS[overrideColor || card.color];
    const right = document.createElement('span');
    right.textContent = card.action || 'WORD';
    foot.append(left, right);
    el.append(cat, word, foot);
    return el;
  }

  function render() {
    stage.classList.toggle('calm', state.calmMode);
    botCountEl.textContent = `${state.botHand.length} card${state.botHand.length === 1 ? '' : 's'}`;
    deckLeftEl.textContent = `Deck: ${state.deck.length}`;
    handCountEl.textContent = `${state.playerHand.length} card${state.playerHand.length === 1 ? '' : 's'} in your hand`;

    const top = topDiscard();
    if (top) {
      discardSlot.replaceChildren(makeCardNode(top, top.color === 'wild' ? state.activeColor : top.color));
    }

    drawBtn.disabled = state.turn !== 'player' || state.paused;
    turnLabel.textContent = state.paused
      ? 'Paused'
      : state.turn === 'player'
        ? 'Your Turn — Highlighted cards match Color or Category!'
        : state.turn === 'bot'
          ? 'Bramble is thinking…'
          : state.turn === 'pick-color'
            ? 'Choose the Wild color!'
            : 'Match Complete!';

    const handNodes = state.playerHand.map((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const playable = state.turn === 'player' && !state.paused && canPlay(card);
      btn.className = `hand-btn ${playable ? 'playable' : ''}`;
      btn.disabled = !playable;
      btn.setAttribute('aria-label', `${COLOR_LABELS[card.color] || 'Wild'} ${card.category} ${card.word}`);
      btn.append(makeCardNode(card));
      btn.addEventListener('click', () => playPlayerCard(idx));
      return btn;
    });
    handCardsEl.replaceChildren(...handNodes);

    renderModal();
    updateToolbar();
  }

  function renderModal() {
    if (state.paused) {
      const h = document.createElement('h2');
      h.textContent = 'Game Paused';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-pick blue';
      btn.style.marginTop = '12px';
      btn.textContent = 'Resume Card Match';
      btn.addEventListener('click', togglePause);
      modalCard.replaceChildren(h, btn);
      modalBackdrop.classList.add('open');
      return;
    }
    if (state.turn === 'pick-color') {
      const h = document.createElement('h2');
      h.textContent = 'Choose New Color for Wild';
      const grid = document.createElement('div');
      grid.className = 'color-grid';
      COLORS.forEach((col) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `color-pick ${col}`;
        b.textContent = COLOR_LABELS[col];
        b.addEventListener('click', () => pickWildColor(col));
        grid.append(b);
      });
      modalCard.replaceChildren(h, grid);
      modalBackdrop.classList.add('open');
      return;
    }
    if (state.turn === 'over') {
      const h = document.createElement('h2');
      h.textContent = state.winner === 'player' ? 'You Won the Round!' : 'Bramble Won This Round!';
      const p = document.createElement('p');
      p.textContent = guideMsg.textContent;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'color-pick green';
      b.style.marginTop = '12px';
      b.textContent = 'Deal New Cards';
      b.addEventListener('click', () => startNewDeal(true));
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

  drawBtn.addEventListener('click', playerDraw);
  document.getElementById('calmBtn').addEventListener('click', () => { state.calmMode = !state.calmMode; render(); });
  document.getElementById('newBtn').addEventListener('click', () => startNewDeal(true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; render(); });

  document.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k === 'p') { evt.preventDefault(); togglePause(); return; }
    if (k === 'c') { evt.preventDefault(); state.calmMode = !state.calmMode; render(); return; }
    if (k === 'n') { evt.preventDefault(); startNewDeal(true); return; }
    if (k === 'm') { evt.preventDefault(); state.sfxOn = !state.sfxOn; render(); return; }
    if (state.paused) return;
    if (k === 'd') { playerDraw(); return; }
    if (/^[1-9]$/.test(k)) {
      const idx = parseInt(k, 10) - 1;
      if (idx < state.playerHand.length) playPlayerCard(idx);
    }
  });

  startNewDeal(false);
})();
