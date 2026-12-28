(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/medieval-times/v1/guide-idle.png',
    encourage: '../../themes/medieval-times/v1/guide-encourage.png',
    celebrate: '../../themes/medieval-times/v1/guide-celebrate.png'
  };

  const DECKS = [
    {
      id: 'compounds', label: 'Compound Words (ELA.2.V.1.2)',
      rule: 'Pair two halves that join into one real compound word!',
      pairs: [['sun','flower','sunflower'],['rain','bow','rainbow'],['cup','cake','cupcake'],['book','shelf','bookshelf'],['star','fish','starfish'],['back','pack','backpack'],['tooth','brush','toothbrush'],['fire','fly','firefly'],['tree','house','treehouse'],['foot','ball','football']]
    },
    {
      id: 'synonyms', label: 'Synonyms (ELA.2.V.1.3)',
      rule: 'Pair two words that have the same or almost the same meaning!',
      pairs: [['big','huge','big = huge'],['fast','quick','fast = quick'],['glad','happy','glad = happy'],['tiny','small','tiny = small'],['quiet','silent','quiet = silent'],['smart','clever','smart = clever'],['leap','jump','leap = jump'],['cold','chilly','cold = chilly'],['start','begin','start = begin'],['loud','noisy','loud = noisy']]
    },
    {
      id: 'vowels', label: 'Vowel-Team Twins (ELA.2.F.1.3)',
      rule: 'Pair two words with the exact same vowel-team sound!',
      pairs: [['moon','spoon','oo (moon)'],['book','foot','oo (book)'],['eat','beach','ea (eat)'],['bread','head','ea (bread)'],['great','break','ea (great)'],['out','cloud','ou (out)'],['cow','town','ow (cow)'],['snow','grow','ow (snow)'],['coin','boy','oi / oy sound'],['soup','group','ou (soup)']]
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
    return Number.isFinite(n) && n > 0 ? n : 42;
  }

  function shuffle(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  let audioCtx = null;
  const state = {
    deckIdx: 0, roundSeed: readSeed(), calm: false, paused: false, sound: true,
    pyramid: [], stock: [], waste: [], selected: null, hintKeys: [], matched: 0, score: 0, lastResult: ''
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

  function setGuide(mood, text) {
    const img = document.getElementById('guideImg');
    const msg = document.getElementById('guideMsg');
    img.src = ASSETS[mood] || ASSETS.idle;
    msg.textContent = text;
  }

  function buildGame() {
    const deck = DECKS[state.deckIdx];
    const rng = createRng(state.roundSeed);
    const cards = [];
    deck.pairs.forEach(function (pair, pairId) {
      cards.push({ id: pairId + '-a', pairId: pairId, word: pair[0], result: pair[2] });
      cards.push({ id: pairId + '-b', pairId: pairId, word: pair[1], result: pair[2] });
    });
    const shuffled = shuffle(cards, rng);
    state.pyramid = [];
    let cursor = 0;
    for (let r = 0; r < 4; r += 1) {
      const row = [];
      for (let c = 0; c <= r; c += 1) {
        const card = shuffled[cursor];
        cursor += 1;
        row.push({ card: card, row: r, col: c, cleared: false });
      }
      state.pyramid.push(row);
    }
    state.stock = shuffled.slice(cursor);
    state.waste = [];
    state.selected = null;
    state.hintKeys = [];
    state.matched = 0;
    state.score = 0;
    state.lastResult = '';
    setGuide('idle', deck.rule);
    render();
  }

  function isExposed(r, c) {
    const slot = state.pyramid[r][c];
    if (slot.cleared) return false;
    if (r === 3) return true;
    return state.pyramid[r + 1][c].cleared && state.pyramid[r + 1][c + 1].cleared;
  }

  function cardByRef(ref) {
    if (!ref) return null;
    if (ref.zone === 'waste') return state.waste.length ? state.waste[state.waste.length - 1] : null;
    return state.pyramid[ref.r][ref.c].card;
  }

  function clearRef(ref) {
    if (ref.zone === 'waste') {
      state.waste.pop();
    } else {
      state.pyramid[ref.r][ref.c].cleared = true;
    }
  }

  function refKey(ref) {
    return ref.zone === 'waste' ? 'waste' : 'p-' + ref.r + '-' + ref.c;
  }

  function handleCardClick(ref) {
    if (state.paused) return;
    if (ref.zone === 'pyr' && !isExposed(ref.r, ref.c)) return;
    const card = cardByRef(ref);
    if (!card) return;
    state.hintKeys = [];

    if (!state.selected) {
      state.selected = ref;
      beep(520, 0.08, 'triangle');
      setGuide('idle', 'Selected "' + card.word + '". Now pick its matching partner!');
      render(refKey(ref));
      return;
    }

    if (refKey(state.selected) === refKey(ref)) {
      state.selected = null;
      render(refKey(ref));
      return;
    }

    const first = cardByRef(state.selected);
    if (first && first.pairId === card.pairId) {
      clearRef(state.selected);
      clearRef(ref);
      state.selected = null;
      state.matched += 1;
      state.score += 100;
      state.lastResult = first.word + ' + ' + card.word + ' (' + card.result + ')';
      beep(740, 0.14, 'sine');
      if (state.matched === 10) {
        beep(980, 0.22, 'triangle');
        setGuide('celebrate', 'Huzzah! You cleared the entire Lanternkeep Pyramid! Press New Pyramid for another deal.');
      } else {
        setGuide('celebrate', 'Matched! ' + state.lastResult);
      }
    } else {
      beep(240, 0.12, 'sawtooth');
      setGuide('encourage', '"' + first.word + '" and "' + card.word + '" are not a pair. Try another exposed card or Draw!');
      state.selected = null;
    }
    render();
  }

  function drawFromReserve() {
    if (state.paused) return;
    state.selected = null;
    state.hintKeys = [];
    if (state.stock.length > 0) {
      state.waste.push(state.stock.shift());
      beep(460, 0.07, 'sine');
    } else if (state.waste.length > 0) {
      state.stock = state.waste.slice();
      state.waste = [];
      beep(380, 0.09, 'triangle');
      setGuide('idle', 'Recycled the Reserve pile! Keep pairing cards.');
    }
    render('drawBtn');
  }

  function collectVisibleRefs() {
    const list = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c <= r; c += 1) {
        if (isExposed(r, c)) list.push({ zone: 'pyr', r: r, c: c, card: state.pyramid[r][c].card });
      }
    }
    if (state.waste.length) {
      list.push({ zone: 'waste', card: state.waste[state.waste.length - 1] });
    }
    return list;
  }

  function showHint() {
    if (state.paused) return;
    const exposed = collectVisibleRefs();
    for (let i = 0; i < exposed.length; i += 1) {
      for (let j = i + 1; j < exposed.length; j += 1) {
        if (exposed[i].card.pairId === exposed[j].card.pairId) {
          state.hintKeys = [refKey(exposed[i]), refKey(exposed[j])];
          setGuide('idle', 'Hint: Try pairing "' + exposed[i].card.word + '" with "' + exposed[j].card.word + '"!');
          beep(600, 0.08, 'sine');
          render('hintBtn');
          return;
        }
      }
    }
    setGuide('encourage', 'No exposed pair right now — click Draw Card (D) to check the Reserve!');
    render('drawBtn');
  }

  function makeCardButton(card, key, opts) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'p-card';
    btn.dataset.focusKey = key;
    if (opts.cleared) btn.classList.add('cleared');
    if (opts.locked) {
      btn.classList.add('locked');
      btn.disabled = true;
    }
    if (state.selected && refKey(state.selected) === key) btn.classList.add('selected');
    if (state.hintKeys.indexOf(key) >= 0) btn.classList.add('hinted');
    const tag = document.createElement('span');
    tag.className = 'p-tag';
    tag.textContent = opts.locked ? 'Covered' : 'Open';
    const word = document.createElement('span');
    word.textContent = card.word;
    btn.appendChild(tag);
    btn.appendChild(word);
    btn.addEventListener('click', function () {
      handleCardClick(opts.ref);
    });
    return btn;
  }

  function renderTabs() {
    const tabs = document.getElementById('deckTabs');
    tabs.innerHTML = '';
    DECKS.forEach(function (d, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-btn' + (idx === state.deckIdx ? ' bar-btn-active' : '');
      btn.textContent = d.label;
      btn.dataset.focusKey = 'deck-' + idx;
      btn.addEventListener('click', function () {
        state.deckIdx = idx;
        state.roundSeed += 1;
        buildGame();
      });
      tabs.appendChild(btn);
    });
  }

  function render(preserveKey) {
    const prevKey = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    renderTabs();
    document.getElementById('pairsStat').textContent = 'Pairs: ' + state.matched + ' / 10';
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;
    document.getElementById('stockCount').textContent = String(state.stock.length);
    document.getElementById('matchedSummary').textContent = state.lastResult || 'None cleared yet';

    const drawBtn = document.getElementById('drawBtn');
    drawBtn.textContent = state.stock.length > 0 ? 'Draw Card (D)' : (state.waste.length > 0 ? 'Recycle Reserve (D)' : 'Reserve Empty');
    drawBtn.disabled = state.stock.length === 0 && state.waste.length === 0;

    const rowsEl = document.getElementById('pyramidRows');
    rowsEl.innerHTML = '';
    for (let r = 0; r < 4; r += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'pyr-row';
      for (let c = 0; c <= r; c += 1) {
        const slot = state.pyramid[r][c];
        const open = isExposed(r, c);
        rowEl.appendChild(makeCardButton(slot.card, 'p-' + r + '-' + c, {
          cleared: slot.cleared,
          locked: !slot.cleared && !open,
          ref: { zone: 'pyr', r: r, c: c }
        }));
      }
      rowsEl.appendChild(rowEl);
    }

    const wasteEl = document.getElementById('wasteSlot');
    wasteEl.innerHTML = '';
    if (state.waste.length > 0) {
      const top = state.waste[state.waste.length - 1];
      wasteEl.appendChild(makeCardButton(top, 'waste', { cleared: false, locked: false, ref: { zone: 'waste' } }));
    } else {
      const empty = document.createElement('button');
      empty.type = 'button';
      empty.className = 'p-card locked';
      empty.disabled = true;
      empty.textContent = 'Empty';
      wasteEl.appendChild(empty);
    }

    if (prevKey) {
      const target = document.querySelector('[data-focus-key="' + prevKey + '"]');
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

  document.getElementById('newBtn').addEventListener('click', function () {
    state.roundSeed += 1;
    buildGame();
  });
  document.getElementById('drawBtn').addEventListener('click', drawFromReserve);
  document.getElementById('hintBtn').addEventListener('click', showHint);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('resumeBtn').addEventListener('click', togglePause);

  document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'p') togglePause();
    else if (k === 'd') drawFromReserve();
    else if (k === 'h') showHint();
  });

  buildGame();
})();
