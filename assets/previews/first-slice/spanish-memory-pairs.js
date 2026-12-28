(() => {
  'use strict';

  const DECKS = [
    {
      id: 'greetings',
      title: '¡Hola! Greetings & Polite Words',
      pairs: [
        ['¡Buenos días!', 'Good morning!'],
        ['¡Buenas tardes!', 'Good afternoon!'],
        ['¡Buenas noches!', 'Good night!'],
        ['Muchas gracias', 'Thank you very much'],
        ['Por favor', 'Please'],
        ['De nada', 'You\'re welcome'],
        ['¡Hasta mañana!', 'See you tomorrow!'],
        ['¿Cómo estás?', 'How are you?']
      ]
    },
    {
      id: 'familia',
      title: 'Mi Familia y Casa',
      pairs: [
        ['la familia', 'the family'],
        ['la casa', 'the house'],
        ['el perro', 'the dog'],
        ['el gato', 'the cat'],
        ['el libro', 'the book'],
        ['el agua', 'the water'],
        ['el sol', 'the sun'],
        ['la escuela', 'the school']
      ]
    },
    {
      id: 'numeros',
      title: 'Números y Colores',
      pairs: [
        ['uno', '1 (one)'],
        ['cinco', '5 (five)'],
        ['diez', '10 (ten)'],
        ['veinte', '20 (twenty)'],
        ['rojo', 'red'],
        ['azul', 'blue'],
        ['verde', 'green'],
        ['amarillo', 'yellow']
      ]
    }
  ];

  const stage = document.getElementById('stage');
  const guideImg = document.getElementById('guideImg');
  const guideMsg = document.getElementById('guideMsg');
  const statsText = document.getElementById('statsText');
  const cardsGrid = document.getElementById('cardsGrid');
  const peekBtn = document.getElementById('peekBtn');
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
    pairCount: 6,
    cards: [],
    flipped: [],
    locked: false,
    peeksLeft: 2,
    peeking: false,
    moves: 0,
    matchedPairs: 0,
    calmMode: false,
    paused: false,
    sfxOn: true,
    audioCtx: null,
    speechSupported: typeof window.speechSynthesis !== 'undefined',
    flipTimer: null,
    peekTimer: null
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

  function sfxFlip() { playTone(440, 560, 0.05, 'sine', 0.07); }
  function sfxMatch() { playTone(523, 880, 0.12, 'triangle', 0.11); }
  function sfxWin() {
    [523, 659, 784, 1046].forEach((n, idx) => setTimeout(() => playTone(n, n * 1.03, 0.14, 'triangle', 0.12), idx * 55));
  }

  function speakSpanish(text) {
    if (!state.sfxOn || !state.speechSupported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-MX';
    utter.rate = 0.88;
    window.speechSynthesis.speak(utter);
  }

  function startBoard(deckIdx, advanceSeed) {
    if (state.flipTimer) clearTimeout(state.flipTimer);
    if (state.peekTimer) clearTimeout(state.peekTimer);
    state.deckIdx = deckIdx;
    if (advanceSeed) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = mulberry32(state.seed);
    }
    const deck = DECKS[deckIdx];
    const chosenPairs = shuffle(deck.pairs).slice(0, state.pairCount);
    const rawCards = [];
    chosenPairs.forEach(([es, en], pairId) => {
      rawCards.push({ pairId, lang: 'es', text: es, meaning: `${es} = ${en}`, matched: false });
      rawCards.push({ pairId, lang: 'en', text: en, meaning: `${es} = ${en}`, matched: false });
    });
    state.cards = shuffle(rawCards);
    state.flipped = [];
    state.locked = false;
    state.peeksLeft = 2;
    state.peeking = false;
    state.moves = 0;
    state.matchedPairs = 0;
    guideImg.src = '../../themes/culture-spain/v1/guide-idle.png';
    guideMsg.textContent = `Deck: ${deck.title}. Flip any two cards to match Español and English!`;
    render();
  }

  function useMagnifierPeek() {
    if (state.paused || state.locked || state.peeksLeft <= 0 || state.peeking || state.matchedPairs >= state.pairCount) return;
    state.peeksLeft -= 1;
    state.peeking = true;
    guideMsg.textContent = 'Magnifier Peek! Study the board for 2.5 seconds.';
    render();
    state.peekTimer = setTimeout(() => {
      state.peeking = false;
      render();
    }, 2500);
  }

  function flipCard(idx) {
    if (state.paused || state.locked || state.peeking) return;
    const card = state.cards[idx];
    if (!card || card.matched || state.flipped.includes(idx)) return;
    state.flipped.push(idx);
    sfxFlip();
    if (card.lang === 'es') speakSpanish(card.text);

    if (state.flipped.length < 2) {
      render();
      return;
    }

    state.moves += 1;
    const [i1, i2] = state.flipped;
    const c1 = state.cards[i1];
    const c2 = state.cards[i2];
    if (c1.pairId === c2.pairId) {
      c1.matched = true;
      c2.matched = true;
      state.flipped = [];
      state.matchedPairs += 1;
      sfxMatch();
      guideImg.src = '../../themes/culture-spain/v1/guide-celebrate.png';
      guideMsg.textContent = `¡Excelente! ${c1.meaning}`;
      if (state.matchedPairs === state.pairCount) sfxWin();
      render();
    } else {
      state.locked = true;
      guideImg.src = '../../themes/culture-spain/v1/guide-encourage.png';
      guideMsg.textContent = 'Not a match yet—remember where each card sits!';
      render();
      state.flipTimer = setTimeout(() => {
        state.flipped = [];
        state.locked = false;
        guideImg.src = '../../themes/culture-spain/v1/guide-idle.png';
        render();
      }, state.calmMode ? 650 : 950);
    }
  }

  function render() {
    stage.classList.toggle('calm', state.calmMode);
    statsText.textContent = `Pairs: ${state.matchedPairs} / ${state.pairCount} · Moves: ${state.moves}`;
    peekBtn.textContent = `🔍 Magnifier Peek (${state.peeksLeft} left)`;
    peekBtn.disabled = state.paused || state.peeksLeft <= 0 || state.peeking || state.matchedPairs >= state.pairCount;

    const nodes = state.cards.map((card, idx) => {
      const faceUp = card.matched || state.peeking || state.flipped.includes(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = card.matched || state.paused || state.locked || state.peeking;
      btn.className = card.matched
        ? `mem-card matched ${card.lang}`
        : faceUp
          ? `mem-card faceup ${card.lang}`
          : 'mem-card facedown';
      const tag = document.createElement('span');
      tag.className = 'card-lang';
      const val = document.createElement('span');
      val.className = 'card-val';
      if (faceUp) {
        tag.textContent = card.lang === 'es' ? 'Español' : 'English';
        val.textContent = card.text;
      } else {
        tag.textContent = 'GEK';
        val.textContent = '★ ? ★';
      }
      btn.append(tag, val);
      btn.addEventListener('click', () => flipCard(idx));
      return btn;
    });
    cardsGrid.replaceChildren(...nodes);

    renderModal();
    updateToolbar();
  }

  function renderModal() {
    if (state.paused) {
      const h = document.createElement('h2');
      h.textContent = 'Memory Game Paused';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'modal-btn';
      b.textContent = 'Resume Game';
      b.addEventListener('click', togglePause);
      modalCard.replaceChildren(h, b);
      modalBackdrop.classList.add('open');
      return;
    }
    if (state.matchedPairs === state.pairCount) {
      const h = document.createElement('h2');
      h.textContent = '¡Fantástico! Board Matched!';
      const p = document.createElement('p');
      p.textContent = `You paired all ${state.pairCount} Spanish pairs of ${DECKS[state.deckIdx].title} in ${state.moves} moves!`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'modal-btn';
      b.textContent = 'Deal New Memory Board';
      b.addEventListener('click', () => startBoard(state.deckIdx, true));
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
    document.getElementById('sizeBtn').textContent = `Size: ${state.pairCount * 2} Cards`;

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
    document.getElementById(`deckBtn${idx}`).addEventListener('click', () => startBoard(idx, false));
  });
  document.getElementById('sizeBtn').addEventListener('click', () => {
    state.pairCount = state.pairCount === 6 ? 8 : 6;
    startBoard(state.deckIdx, false);
  });
  document.getElementById('calmBtn').addEventListener('click', () => { state.calmMode = !state.calmMode; render(); });
  document.getElementById('newBtn').addEventListener('click', () => startBoard(state.deckIdx, true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; render(); });
  peekBtn.addEventListener('click', useMagnifierPeek);

  document.addEventListener('keydown', (evt) => {
    const k = evt.key.toLowerCase();
    if (k === 'p') { evt.preventDefault(); togglePause(); return; }
    if (k === 'c') { evt.preventDefault(); state.calmMode = !state.calmMode; render(); return; }
    if (k === 'n') { evt.preventDefault(); startBoard(state.deckIdx, true); return; }
    if (k === 'm') { evt.preventDefault(); state.sfxOn = !state.sfxOn; render(); return; }
    if (k === 'k') { evt.preventDefault(); useMagnifierPeek(); }
  });

  startBoard(0, false);
})();
