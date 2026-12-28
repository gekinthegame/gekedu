(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/colonial-times/v1/guide-idle.png',
    encourage: '../../themes/colonial-times/v1/guide-encourage.png',
    celebrate: '../../themes/colonial-times/v1/guide-celebrate.png'
  };

  const BRIDGES = { 4: 9, 10: 15, 14: 19, 18: 22 };

  const QUESTIONS = [
    { cat: 'Sources & Time', q: 'Which item is created by someone who lived through an event?', choices: ['A diary written during that day', 'A modern textbook from this year', 'A movie filmed 100 years later'], ans: 0, tip: 'Firsthand accounts like diaries and letters come from eyewitnesses.' },
    { cat: 'Sources & Time', q: 'Which word stands for a span of 10 years?', choices: ['Decade', 'Century', 'Week'], ans: 0, tip: 'A decade equals 10 years, while a century equals 100 years.' },
    { cat: 'Sources & Time', q: 'If you read a book written by a historian today about 1776, what kind of clue is it?', choices: ['Secondary source', 'Primary photograph', 'Eyewitness letter'], ans: 0, tip: 'Later summaries written by people who were not there are secondary sources.' },
    { cat: 'Sources & Time', q: 'How many years are in one century?', choices: ['100 years', '10 years', '1,000 years'], ans: 0, tip: 'One century equals 100 years.' },
    { cat: 'Maps & Globe', q: 'Which map tool shows North, South, East, and West?', choices: ['Compass rose', 'Map key', 'Scale bar'], ans: 0, tip: 'A compass rose points out cardinal directions.' },
    { cat: 'Maps & Globe', q: 'What tells you what symbols like trees or stars mean on a map?', choices: ['Map legend / key', 'Grid numbers', 'Globe stand'], ans: 0, tip: 'A map legend (key) explains every symbol.' },
    { cat: 'Maps & Globe', q: 'Which continent is the United States located on?', choices: ['North America', 'South America', 'Europe'], ans: 0, tip: 'Canada, the United States, and Mexico are in North America.' },
    { cat: 'Maps & Globe', q: 'Which ocean borders the east coast of Florida?', choices: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'], ans: 0, tip: 'The Atlantic Ocean touches Florida\'s eastern coast.' },
    { cat: 'Maps & Globe', q: 'What is the capital city of the United States?', choices: ['Washington, D.C.', 'New York City', 'Tallahassee'], ans: 0, tip: 'Washington, D.C. is the U.S. national capital.' },
    { cat: 'Maps & Globe', q: 'What are the 7 huge land areas on Earth called?', choices: ['Continents', 'Islands', 'Oceans'], ans: 0, tip: 'Earth has 7 continents and 5 named oceans.' },
    { cat: 'Colonial & Trade', q: 'Why was the Statue of Liberty a special sight for ships arriving in New York Harbor?', choices: ['It stood for freedom and a welcome', 'It measured ocean depth', 'It was a royal castle'], ans: 0, tip: 'From 1886 onward, the Statue of Liberty welcomed newcomers as a symbol of freedom.' },
    { cat: 'Colonial & Trade', q: 'Which harbor station welcomed millions of immigrants from 1892 to 1954?', choices: ['Ellis Island', 'Mount Rushmore', 'Grand Canyon'], ans: 0, tip: 'Ellis Island in New York Harbor served as a busy immigration station.' },
    { cat: 'Colonial & Trade', q: 'How did Colonial families get most candles and soap at home?', choices: ['They made them by hand', 'They ordered them by phone', 'They bought them at supermarkets'], ans: 0, tip: 'Colonial households spun yarn, dipped candles, and cooked over hearths.' },
    { cat: 'Colonial & Trade', q: 'Which word describes trading goods directly without using money?', choices: ['Barter', 'Budget', 'Savings'], ans: 0, tip: 'Bartering means swapping one item or service directly for another.' },
    { cat: 'Colonial & Trade', q: 'Cutting a neighbor\'s hair or teaching a piano lesson is a:', choices: ['Service', 'Good', 'Natural harbor'], ans: 0, tip: 'A service is helpful work someone does for others.' },
    { cat: 'Colonial & Trade', q: 'When many people want apples and the orchard only grew a few, there is:', choices: ['Scarcity', 'Surplus', 'Transportation'], ans: 0, tip: 'Scarcity happens when wants are bigger than limited supplies.' },
    { cat: 'Civics & Symbols', q: 'What do the 13 stripes on the United States flag represent?', choices: ['The original 13 colonies', 'The 13 largest rivers', 'The 13 oceans'], ans: 0, tip: 'Fifty stars stand for the 50 states; 13 stripes stand for the first 13 colonies.' },
    { cat: 'Civics & Symbols', q: 'Which written plan explains the basic laws and rules of the U.S. government?', choices: ['The U.S. Constitution', 'A harbor map', 'A weather chart'], ans: 0, tip: 'The Constitution sets up how our government works and protects rights.' },
    { cat: 'Civics & Symbols', q: 'What famous cracked bell in Philadelphia stands for freedom?', choices: ['The Liberty Bell', 'Big Ben', 'Golden Gate'], ans: 0, tip: 'The Liberty Bell is an American symbol of independence.' },
    { cat: 'Civics & Symbols', q: 'Who votes in a community election to choose city leaders?', choices: ['Adult citizens', 'Only mail trucks', 'Only young pets'], ans: 0, tip: 'Citizens age 18 and older vote to choose community and national leaders.' },
    { cat: 'Civics & Symbols', q: 'Why do communities have rules and laws?', choices: ['To keep people safe and fair', 'To stop parks from opening', 'To make bikes heavier'], ans: 0, tip: 'Fair laws protect rights and keep neighborhoods safe.' },
    { cat: 'Civics & Symbols', q: 'Which bird is a national symbol of the United States?', choices: ['Bald eagle', 'Flamingo', 'Penguin'], ans: 0, tip: 'The bald eagle appears on the Great Seal of the United States.' },
    { cat: 'Maps & Globe', q: 'Which state capital city is in northern Florida?', choices: ['Tallahassee', 'Orlando', 'Miami'], ans: 0, tip: 'Tallahassee is Florida\'s state capital.' },
    { cat: 'Colonial & Trade', q: 'A baker\'s loaf of bread or a wooden wagon is an example of a:', choices: ['Good', 'Service', 'Rule'], ans: 0, tip: 'Goods are physical items people grow, make, or buy.' }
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
    return Number.isFinite(n) && n > 0 ? n : 55;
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
    seed: readSeed(),
    rng: null,
    calm: false,
    paused: false,
    sound: true,
    youPos: 1,
    botPos: 1,
    qCursor: 0,
    deck: [],
    hand: [],
    activeCard: null,
    activeQuestion: null,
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

  function setGuide(mood, text) {
    document.getElementById('guideImg').src = ASSETS[mood] || ASSETS.idle;
    document.getElementById('guideMsg').textContent = text;
  }

  function dealCards() {
    const cats = shuffle(['Maps & Globe', 'Sources & Time', 'Civics & Symbols', 'Colonial & Trade'], state.rng);
    state.hand = [
      { steps: 2, cat: cats[0] },
      { steps: 3, cat: cats[1] },
      { steps: 5, cat: cats[2] }
    ];
  }

  function startRace() {
    state.rng = createRng(state.seed);
    state.deck = shuffle(QUESTIONS, state.rng);
    state.qCursor = 0;
    state.youPos = 1;
    state.botPos = 1;
    state.over = false;
    state.activeCard = null;
    state.activeQuestion = null;
    dealCards();
    setGuide('idle', 'Pick Move 2, 3, or 5! Aim to land directly on Golden Shortcut Bridges (4→9, 10→15, 14→19, 18→22).');
    document.getElementById('quizModal').classList.remove('open');
    render();
  }

  function nextQuestionForCat(cat) {
    for (let i = 0; i < state.deck.length; i += 1) {
      const idx = (state.qCursor + i) % state.deck.length;
      if (state.deck[idx].cat === cat) {
        state.qCursor = (idx + 1) % state.deck.length;
        return prepareQ(state.deck[idx]);
      }
    }
    const q = state.deck[state.qCursor % state.deck.length];
    state.qCursor += 1;
    return prepareQ(q);
  }

  function prepareQ(raw) {
    const pairs = raw.choices.map(function (c, i) { return { text: c, ok: i === raw.ans }; });
    const mixed = shuffle(pairs, state.rng);
    return { cat: raw.cat, q: raw.q, tip: raw.tip, options: mixed };
  }

  function openQuestion(card) {
    if (state.over || state.paused || state.activeQuestion) return;
    state.activeCard = card;
    state.activeQuestion = nextQuestionForCat(card.cat);
    document.getElementById('quizBadge').textContent = state.activeQuestion.cat + ' · Move ' + card.steps;
    document.getElementById('quizQ').textContent = state.activeQuestion.q;
    const optsEl = document.getElementById('quizOpts');
    optsEl.innerHTML = '';
    state.activeQuestion.options.forEach(function (opt, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      btn.textContent = (idx + 1) + '. ' + opt.text;
      btn.addEventListener('click', function () { answerQuestion(idx); });
      optsEl.appendChild(btn);
    });
    document.getElementById('quizModal').classList.add('open');
    optsEl.querySelector('button').focus();
  }

  function botStep() {
    if (state.over) return;
    const roll = 1 + Math.floor(state.rng() * 3);
    state.botPos = Math.min(24, state.botPos + roll);
    if (BRIDGES[state.botPos]) state.botPos = BRIDGES[state.botPos];
    if (state.botPos >= 24) {
      state.over = true;
      beep(320, 0.2, 'sine');
      setGuide('encourage', 'Clara reached Tile 24 Capitol first! Click New Race for a rematch.');
    }
    render();
  }

  function answerQuestion(optIdx) {
    const q = state.activeQuestion;
    const card = state.activeCard;
    if (!q || !card) return;
    const picked = q.options[optIdx];
    state.activeQuestion = null;
    state.activeCard = null;
    document.getElementById('quizModal').classList.remove('open');

    if (picked.ok) {
      state.youPos = Math.min(24, state.youPos + card.steps);
      let bridgeMsg = '';
      if (BRIDGES[state.youPos]) {
        const from = state.youPos;
        state.youPos = BRIDGES[from];
        bridgeMsg = ' Golden Bridge ' + from + '→' + state.youPos + '!';
      }
      beep(780, 0.16, 'sine');
      if (state.youPos >= 24) {
        state.over = true;
        beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Victory at the Capitol! You mastered History & Civics and beat Clara!');
      } else {
        setGuide('celebrate', 'Right! Moved +' + card.steps + ' to Tile ' + state.youPos + '.' + bridgeMsg);
      }
    } else {
      beep(240, 0.14, 'sawtooth');
      setGuide('encourage', 'Not quite — stay safely on Tile ' + state.youPos + '. Tip: ' + q.tip);
    }

    if (!state.over) {
      dealCards();
      setTimeout(botStep, state.calm ? 40 : 320);
    }
    render();
  }

  function snakeOrder() {
    const order = [];
    for (let row = 0; row < 4; row += 1) {
      const base = row * 6;
      const cols = row % 2 === 0 ? [1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1];
      cols.forEach(function (c) { order.push(base + c); });
    }
    return order;
  }

  function render() {
    document.getElementById('youPosStat').textContent = 'You: Tile ' + state.youPos + '/24';
    document.getElementById('botPosStat').textContent = 'Clara: Tile ' + state.botPos + '/24';

    const grid = document.getElementById('trailGrid');
    grid.innerHTML = '';
    snakeOrder().forEach(function (num) {
      const cell = document.createElement('div');
      cell.className = 'tile-cell';
      if (BRIDGES[num]) cell.classList.add('bridge');
      if (num === 24) cell.classList.add('finish');

      const label = document.createElement('div');
      label.textContent = num === 1 ? '1 Start' : (num === 24 ? '24 Capitol' : (BRIDGES[num] ? num + ' Bridge→' + BRIDGES[num] : 'Tile ' + num));
      cell.appendChild(label);

      const tokBox = document.createElement('div');
      tokBox.className = 'tokens';
      if (state.youPos === num) {
        const y = document.createElement('span');
        y.className = 'tok tok-you';
        y.textContent = 'YOU';
        tokBox.appendChild(y);
      }
      if (state.botPos === num) {
        const b = document.createElement('span');
        b.className = 'tok tok-clara';
        b.textContent = 'CLARA';
        tokBox.appendChild(b);
      }
      cell.appendChild(tokBox);
      grid.appendChild(cell);
    });

    const row = document.getElementById('cardsRow');
    row.innerHTML = '';
    state.hand.forEach(function (card) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-card';
      btn.disabled = state.over;
      const dest = Math.min(24, state.youPos + card.steps);
      const hint = BRIDGES[dest] ? ' (Lands on Bridge →' + BRIDGES[dest] + '!)' : '';
      const s = document.createElement('span');
      s.className = 'move-steps';
      s.textContent = 'Move +' + card.steps;
      const c = document.createElement('span');
      c.className = 'move-cat';
      c.textContent = card.cat + hint;
      btn.appendChild(s);
      btn.appendChild(c);
      btn.addEventListener('click', function () { openQuestion(card); });
      row.appendChild(btn);
    });
  }

  function togglePause() {
    state.paused = !state.paused;
    document.getElementById('pauseOverlay').classList.toggle('open', state.paused);
    const btn = document.getElementById('pauseBtn');
    btn.setAttribute('aria-pressed', String(state.paused));
    btn.textContent = state.paused ? 'Resume' : 'Pause';
    if (state.paused) document.getElementById('resumeBtn').focus();
  }

  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startRace(); });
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
    else if (state.activeQuestion && (k === '1' || k === '2' || k === '3')) {
      answerQuestion(parseInt(k, 10) - 1);
    }
  });

  startRace();
})();
