(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/monsters/v1/guide-idle.png',
    encourage: '../../themes/monsters/v1/guide-encourage.png',
    celebrate: '../../themes/monsters/v1/guide-celebrate.png'
  };

  const QUESTIONS = [
    { cat: 'Life & Habitats', q: 'What are the 4 main stages of a butterfly life cycle in order?', choices: ['Egg → Caterpillar → Chrysalis → Butterfly', 'Butterfly → Egg → Seed → Chrysalis', 'Pupa → Tadpole → Frog → Leaf'], ans: 0, tip: 'A butterfly starts as an egg, grows as a caterpillar, transforms in a chrysalis, and emerges.' },
    { cat: 'Life & Habitats', q: 'Which young animal hatches in water with gills and grows legs to live on land?', choices: ['Frog (tadpole)', 'Robin', 'Squirrel'], ans: 0, tip: 'Frogs begin life as water-breathing tadpoles before growing lungs and legs.' },
    { cat: 'Life & Habitats', q: 'Why does a duck have webbed feet?', choices: ['To paddle smoothly in ponds', 'To climb tall oak trees', 'To dig deep desert tunnels'], ans: 0, tip: 'Webbed feet act like natural paddles in water habitats.' },
    { cat: 'Life & Habitats', q: 'How does a cactus survive in a dry desert habitat?', choices: ['Its thick stem stores water', 'It needs snow every week', 'It swims to rainy ponds'], ans: 0, tip: 'Cactus stems hold moisture and spines protect the plant.' },
    { cat: 'Life & Habitats', q: 'What do green plant leaves need from the Sun to make food?', choices: ['Sunlight energy', 'Frozen snow', 'Loud music'], ans: 0, tip: 'Plants use sunlight, water, and air to make their own food.' },
    { cat: 'Life & Habitats', q: 'Which habitat provides coral reefs, salty water, and sea turtles?', choices: ['Ocean habitat', 'Arctic tundra', 'Desert dunes'], ans: 0, tip: 'Coral reefs thrive in warm, salty ocean waters.' },
    { cat: 'Life & Habitats', q: 'How do polar bears stay warm in icy Arctic habitats?', choices: ['Thick fur and a layer of fat (blubber)', 'Thin summer feathers', 'Sitting on hot sand'], ans: 0, tip: 'Thick coats and blubber insulate polar animals from freezing air and water.' },
    { cat: 'Life & Habitats', q: 'Which animal uses sharp flat front teeth to cut branches and build pond dams?', choices: ['Beaver', 'Butterfly', 'Goldfish'], ans: 0, tip: 'Beavers shape wetland habitats with lodges and dams.' },
    { cat: 'Life & Habitats', q: 'Why do animals migrate or move to a warmer place before winter?', choices: ['To find food and mild weather', 'To forget how to swim', 'To turn into rocks'], ans: 0, tip: 'Birds and monarch butterflies travel seasonally to stay fed and warm.' },
    { cat: 'Life & Habitats', q: 'What holds a plant firmly in soil and takes in water and nutrients?', choices: ['Roots', 'Petals', 'Seeds'], ans: 0, tip: 'Roots anchor the plant and absorb water from the soil.' },
    { cat: 'Weather & Seasons', q: 'Which weather tool measures how hot or cold the air is?', choices: ['Thermometer', 'Rain gauge', 'Wind vane'], ans: 0, tip: 'A thermometer measures temperature in degrees.' },
    { cat: 'Weather & Seasons', q: 'What happens to a shallow puddle on a sunny, warm afternoon?', choices: ['Water evaporates into the air', 'Water turns into solid granite', 'Water sinks to the moon'], ans: 0, tip: 'Sun warmth turns liquid water into invisible water vapor (evaporation).' },
    { cat: 'Weather & Seasons', q: 'Which tool catches falling rain so scientists can measure how many inches fell?', choices: ['Rain gauge', 'Thermometer', 'Compass'], ans: 0, tip: 'A rain gauge collects and measures rainfall.' },
    { cat: 'Weather & Seasons', q: 'What kind of weather tool spins or points to show wind direction?', choices: ['Wind vane', 'Magnifier', 'Balance scale'], ans: 0, tip: 'A wind vane points toward the direction wind is blowing from.' },
    { cat: 'Weather & Seasons', q: 'During which season do many trees drop colorful leaves and days grow cooler in North America?', choices: ['Fall (Autumn)', 'Summer', 'Spring'], ans: 0, tip: 'Autumn brings cooler air and falling leaves after summer.' },
    { cat: 'Weather & Seasons', q: 'Why does dry soil feel warm in direct afternoon sunlight and cool in shade?', choices: ['Sunlight warms surfaces directly', 'Shade makes wind freeze solid', 'Soil glows in the dark'], ans: 0, tip: 'The Sun radiates heat energy onto land and water.' },
    { cat: 'Weather & Seasons', q: 'What are tiny liquid water droplets floating high in the sky grouped together called?', choices: ['Clouds', 'Shadows', 'Pebbles'], ans: 0, tip: 'Clouds form when cooled water vapor condenses into tiny droplets.' },
    { cat: 'Weather & Seasons', q: 'Where should you seek shelter indoors if thunder and lightning approach?', choices: ['Inside a sturdy building away from windows', 'Under a tall single oak tree', 'Standing inside a swimming pool'], ans: 0, tip: 'Stay indoors and out of water during thunderstorms.' },
    { cat: 'Life & Habitats', q: 'Which part of a flowering plant helps scatter seeds when animals eat sweet fruit?', choices: ['Fruit', 'Root hairs', 'Bark'], ans: 0, tip: 'Fruits protect seeds and help animals carry them to new spots.' },
    { cat: 'Life & Habitats', q: 'What is a shelter for a wild squirrel high in an oak tree?', choices: ['A leaf nest (drey) or tree hollow', 'An ocean coral', 'A desert sand dune'], ans: 0, tip: 'Tree hollows and twig nests keep squirrels safe from wind and rain.' },
    { cat: 'Weather & Seasons', q: 'In which season do buds sprout on trees and baby birds hatch?', choices: ['Spring', 'Winter', 'Mid-winter'], ans: 0, tip: 'Spring warmth wakes dormant seeds and buds.' },
    { cat: 'Weather & Seasons', q: 'How can families prepare safely before a strong summer hurricane or storm?', choices: ['Pack flashlights, water, and bring outdoor toys inside', 'Leave windows wide open in the wind', 'Swim in ocean waves during lightning'], ans: 0, tip: 'Emergency kits and securing loose outdoor items protect homes.' },
    { cat: 'Life & Habitats', q: 'Which adaptation helps a chameleon hide safely on green branches?', choices: ['Camouflage skin color', 'Loud trumpet calls', 'Heavy turtle shell'], ans: 0, tip: 'Camouflage lets animals blend into leaves or bark.' },
    { cat: 'Weather & Seasons', q: 'What is moving air around Earth called?', choices: ['Wind', 'Soil', 'Magnetism'], ans: 0, tip: 'Wind is air moving across Earth\'s surface.' }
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
    return Number.isFinite(n) && n > 0 ? n : 88;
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

  function hexToCube(r, c) {
    const q = c - Math.floor(r / 2);
    return { x: q, z: r, y: -q - r };
  }

  function hexDist(r1, c1, r2, c2) {
    const a = hexToCube(r1, c1);
    const b = hexToCube(r2, c2);
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
  }

  let audioCtx = null;
  const state = {
    seed: readSeed(),
    rng: null,
    calm: false,
    paused: false,
    sound: true,
    board: [],
    selected: null,
    pendingMove: null,
    activeQuestion: null,
    qDeck: [],
    qCursor: 0,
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

  function startMatch() {
    state.rng = createRng(state.seed);
    state.qDeck = shuffle(QUESTIONS, state.rng);
    state.qCursor = 0;
    state.board = [];
    for (let r = 0; r < 5; r += 1) {
      state.board.push([0, 0, 0, 0, 0]);
    }
    state.board[0][0] = 1;
    state.board[4][4] = 1;
    state.board[0][4] = 2;
    state.board[4][0] = 2;
    state.selected = null;
    state.pendingMove = null;
    state.activeQuestion = null;
    state.over = false;
    document.getElementById('quizModal').classList.remove('open');
    setGuide('idle', 'Click an Emerald hex, then pick a Green (Clone) or Blue (Jump) spot!');
    render();
  }

  function allMovesFor(player) {
    const moves = [];
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (state.board[r][c] !== player) continue;
        for (let tr = 0; tr < 5; tr += 1) {
          for (let tc = 0; tc < 5; tc += 1) {
            if (state.board[tr][tc] !== 0) continue;
            const d = hexDist(r, c, tr, tc);
            if (d === 1 || d === 2) moves.push({ fr: r, fc: c, tr: tr, tc: tc, dist: d });
          }
        }
      }
    }
    return moves;
  }

  function applyBoardMove(move, player) {
    if (move.dist === 2) state.board[move.fr][move.fc] = 0;
    state.board[move.tr][move.tc] = player;
    const foe = player === 1 ? 2 : 1;
    let flips = 0;
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (state.board[r][c] === foe && hexDist(move.tr, move.tc, r, c) === 1) {
          state.board[r][c] = player;
          flips += 1;
        }
      }
    }
    return flips;
  }

  function countPieces() {
    let p1 = 0;
    let p2 = 0;
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 5; c += 1) {
        if (state.board[r][c] === 1) p1 += 1;
        else if (state.board[r][c] === 2) p2 += 1;
      }
    }
    return { p1: p1, p2: p2 };
  }

  function checkWinner() {
    const cnt = countPieces();
    const p1Moves = allMovesFor(1).length;
    const p2Moves = allMovesFor(2).length;
    if (cnt.p1 + cnt.p2 === 25 || cnt.p1 === 0 || cnt.p2 === 0 || (p1Moves === 0 && p2Moves === 0)) {
      state.over = true;
      const win = cnt.p1 >= cnt.p2;
      beep(win ? 960 : 320, 0.25, 'triangle');
      setGuide(win ? 'celebrate' : 'encourage', win ? 'Habitat Champion! You won ' + cnt.p1 + ' to ' + cnt.p2 + '!' : 'Bramble claimed ' + cnt.p2 + ' to ' + cnt.p1 + '! Press New Board for a rematch.');
      return true;
    }
    return false;
  }

  function botTurn() {
    if (state.over) return;
    const moves = allMovesFor(2);
    if (!moves.length) {
      checkWinner();
      render();
      return;
    }
    let best = moves[0];
    let bestScore = -1;
    moves.forEach(function (m) {
      let score = m.dist === 1 ? 2 : 1;
      for (let r = 0; r < 5; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          if (state.board[r][c] === 1 && hexDist(m.tr, m.tc, r, c) === 1) score += 2;
        }
      }
      if (score > bestScore) { bestScore = score; best = m; }
    });
    const flips = applyBoardMove(best, 2);
    if (!checkWinner()) {
      setGuide('idle', 'Bramble ' + (best.dist === 1 ? 'cloned' : 'jumped') + (flips ? ' and flipped ' + flips + '!' : '.') + ' Your turn!');
    }
    render();
  }

  function openQuestion(move) {
    state.pendingMove = move;
    const raw = state.qDeck[state.qCursor % state.qDeck.length];
    state.qCursor += 1;
    const pairs = raw.choices.map(function (c, i) { return { text: c, ok: i === raw.ans }; });
    state.activeQuestion = { cat: raw.cat, q: raw.q, tip: raw.tip, options: shuffle(pairs, state.rng) };

    document.getElementById('quizBadge').textContent = state.activeQuestion.cat + (move.dist === 1 ? ' · Clone' : ' · Jump');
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

  function answerQuestion(optIdx) {
    const q = state.activeQuestion;
    const move = state.pendingMove;
    if (!q || !move) return;
    const picked = q.options[optIdx];
    state.activeQuestion = null;
    state.pendingMove = null;
    state.selected = null;
    document.getElementById('quizModal').classList.remove('open');

    if (picked.ok) {
      const flips = applyBoardMove(move, 1);
      beep(800, 0.16, 'sine');
      setGuide('celebrate', 'Nice! Hex claimed' + (flips ? ' and flipped ' + flips + ' Amber!' : '!'));
    } else {
      beep(240, 0.14, 'sawtooth');
      setGuide('encourage', 'Missed that move — Bramble keeps its hexes. Tip: ' + q.tip);
    }

    if (!checkWinner()) setTimeout(botTurn, state.calm ? 40 : 320);
    render();
  }

  function handleHexClick(r, c) {
    if (state.over || state.paused || state.activeQuestion) return;
    const val = state.board[r][c];
    if (val === 1) {
      state.selected = { r: r, c: c };
      beep(520, 0.07, 'triangle');
      setGuide('idle', 'Pick a glowing Green (Clone) or Blue (Jump) hex to answer & move!');
      render('hex-' + r + '-' + c);
      return;
    }
    if (val === 0 && state.selected) {
      const d = hexDist(state.selected.r, state.selected.c, r, c);
      if (d === 1 || d === 2) {
        openQuestion({ fr: state.selected.r, fc: state.selected.c, tr: r, tc: c, dist: d });
      } else {
        setGuide('encourage', 'Too far! Choose a Green (1-step) or Blue (2-step) hex next to your piece.');
      }
    }
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const cnt = countPieces();
    document.getElementById('p1Stat').textContent = 'You (Emerald): ' + cnt.p1;
    document.getElementById('p2Stat').textContent = 'Bramble (Amber): ' + cnt.p2;

    const rowsEl = document.getElementById('hexRows');
    rowsEl.innerHTML = '';
    for (let r = 0; r < 5; r += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'hex-row' + (r % 2 === 1 ? ' odd' : '');
      for (let c = 0; c < 5; c += 1) {
        const val = state.board[r][c];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hex-btn';
        btn.dataset.focusKey = 'hex-' + r + '-' + c;
        if (val === 1) {
          btn.classList.add('p1');
          btn.textContent = 'YOU';
          if (state.selected && state.selected.r === r && state.selected.c === c) btn.classList.add('selected');
        } else if (val === 2) {
          btn.classList.add('p2');
          btn.textContent = 'BOT';
          btn.disabled = true;
        } else if (state.selected) {
          const d = hexDist(state.selected.r, state.selected.c, r, c);
          if (d === 1) { btn.classList.add('clone'); btn.textContent = 'Clone'; }
          else if (d === 2) { btn.classList.add('jump'); btn.textContent = 'Jump'; }
          else btn.textContent = '·';
        } else {
          btn.textContent = '·';
        }
        btn.addEventListener('click', function () { handleHexClick(r, c); });
        rowEl.appendChild(btn);
      }
      rowsEl.appendChild(rowEl);
    }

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
    else if (state.activeQuestion && (k === '1' || k === '2' || k === '3')) {
      answerQuestion(parseInt(k, 10) - 1);
    }
  });

  startMatch();
})();
