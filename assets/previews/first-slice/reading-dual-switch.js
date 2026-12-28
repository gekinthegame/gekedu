(function () {
  'use strict';

  const ASSETS = {
    idle: '../../themes/detectives/v1/guide-idle.png',
    encourage: '../../themes/detectives/v1/guide-encourage.png',
    celebrate: '../../themes/detectives/v1/guide-celebrate.png'
  };

  const CHAMBERS = [
    {
      prompt: 'Activate the true CAUSE & EFFECT pair!',
      leftLabel: 'Switch A (Cause)', rightLabel: 'Switch B (Effect)',
      leftOk: 'Dark storm clouds pour heavy rain',
      leftBad: ['A quiet cat naps on a rug', 'A clock sits on a shelf'],
      rightOk: 'Rain puddles form on the sidewalk',
      rightBad: ['Snowflakes turn into wooden blocks', 'The library books fly to Mars'],
      tip: 'Ask: which event happened first (cause) and made the second happen (effect)?'
    },
    {
      prompt: 'Activate the true CAUSE & EFFECT pair!',
      leftLabel: 'Switch A (Cause)', rightLabel: 'Switch B (Effect)',
      leftOk: 'Maya forgot to water the potted fern all week',
      leftBad: ['Maya sharpened two yellow pencils', 'Maya read a chapter about whales'],
      rightOk: 'The fern leaves drooped and felt dry',
      rightBad: ['The kitchen table turned purple', 'The bicycle grew three wings'],
      tip: 'Plants droop when they do not get enough water.'
    },
    {
      prompt: 'Activate the matching STORY PROBLEM & SOLUTION!',
      leftLabel: 'Switch A (Problem)', rightLabel: 'Switch B (Solution)',
      leftOk: 'The classroom harbor map tore down the middle',
      leftBad: ['The chalkboard was already clean', 'Lunch boxes sat neatly in a row'],
      rightOk: 'Tape the two halves carefully together from the back',
      rightBad: ['Hide the pieces under a snowbank', 'Wait for an oak tree to grow maps'],
      tip: 'A solution directly fixes the problem in a helpful way.'
    },
    {
      prompt: 'Activate the matching STORY PROBLEM & SOLUTION!',
      leftLabel: 'Switch A (Problem)', rightLabel: 'Switch B (Solution)',
      leftOk: 'Leo lost one mitten before his chilly morning walk',
      leftBad: ['Leo tied both sneaker laces tightly', 'Leo finished reading his science book'],
      rightOk: 'Check the coat basket and borrow a warm spare pair',
      rightBad: ['Wear a paper bag on his bicycle bell', 'Open the freezer door for heat'],
      tip: 'Check which Switch B cleanly solves losing a mitten.'
    },
    {
      prompt: 'Activate the matching PREFIX WORD & MEANING!',
      leftLabel: 'Switch A (Prefix + Base)', rightLabel: 'Switch B (Meaning)',
      leftOk: 'un + lock = unlock',
      leftBad: ['un + cloud = shoe', 'pre + apple = wagon'],
      rightOk: 'Open something that was locked',
      rightBad: ['Lock something two more times', 'Paint a door bright yellow'],
      tip: 'The prefix un- often means "not" or "reverse the action."'
    },
    {
      prompt: 'Activate the matching PREFIX WORD & MEANING!',
      leftLabel: 'Switch A (Prefix + Base)', rightLabel: 'Switch B (Meaning)',
      leftOk: 're + build = rebuild',
      leftBad: ['re + puddle = umbrella', 'un + river = pebble'],
      rightOk: 'Build something all over again',
      rightBad: ['Throw the blocks away forever', 'Melt stone in the ocean'],
      tip: 'The prefix re- means "do again."'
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
    return Number.isFinite(n) && n > 0 ? n : 238;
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
    seed: readSeed(), rng: null, calm: false, paused: false, sound: true,
    rooms: [], rIdx: 0, selL: -1, selR: -1, score: 0, won: false, doorOpen: false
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

  function startTemple() {
    state.rng = createRng(state.seed);
    state.rooms = CHAMBERS.map(function (c) {
      return {
        prompt: c.prompt, leftLabel: c.leftLabel, rightLabel: c.rightLabel, tip: c.tip,
        lefts: shuffle([{ text: c.leftOk, ok: true }].concat(c.leftBad.map(function (t) { return { text: t, ok: false }; })), state.rng),
        rights: shuffle([{ text: c.rightOk, ok: true }].concat(c.rightBad.map(function (t) { return { text: t, ok: false }; })), state.rng)
      };
    });
    state.rIdx = 0; state.selL = -1; state.selR = -1; state.score = 0; state.won = false; state.doorOpen = false;
    setGuide('idle', 'Pick Switch A (Left) and Switch B (Right), then pull Test Switches!');
    render();
  }

  function testSwitches() {
    if (state.paused || state.won) return;
    if (state.selL < 0 || state.selR < 0) {
      setGuide('encourage', 'Pick BOTH a Left Switch A and a Right Switch B before pulling the lever!');
      beep(280, 0.1, 'sine');
      return;
    }
    const rm = state.rooms[state.rIdx];
    const okL = rm.lefts[state.selL].ok;
    const okR = rm.rights[state.selR].ok;
    if (okL && okR) {
      state.score += 150;
      state.doorOpen = true;
      beep(820, 0.16, 'sine');
      if (state.rIdx + 1 >= state.rooms.length) {
        state.won = true; beep(980, 0.25, 'triangle');
        setGuide('celebrate', 'Golden Vault Master! You opened all 6 chambers!');
        render('testBtn');
      } else {
        setGuide('celebrate', 'Click! Vault door unlocked! Moving to Chamber ' + (state.rIdx + 2) + '...');
        render('testBtn');
        setTimeout(function () {
          state.rIdx += 1; state.selL = -1; state.selR = -1; state.doorOpen = false;
          render('swL-0');
        }, state.calm ? 80 : 420);
      }
    } else {
      beep(240, 0.14, 'sawtooth');
      setGuide('encourage', (okL ? 'Switch A looks good, check Switch B! ' : (!okL && okR ? 'Switch B looks good, check Switch A! ' : 'Check both switches! ')) + rm.tip);
      render('testBtn');
    }
  }

  function renderSwitches(containerId, items, selIdx, prefix, keyOffset) {
    const box = document.getElementById(containerId);
    box.innerHTML = '';
    items.forEach(function (it, idx) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw-btn' + (idx === selIdx ? ' on' : '');
      b.dataset.focusKey = prefix + '-' + idx;
      b.textContent = '[' + (idx + 1 + keyOffset) + '] ' + it.text;
      b.disabled = state.won;
      b.addEventListener('click', function () {
        if (prefix === 'swL') state.selL = idx; else state.selR = idx;
        beep(520, 0.06, 'triangle');
        render(prefix + '-' + idx);
      });
      box.appendChild(b);
    });
  }

  function render(preserveKey) {
    const prev = preserveKey || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.focusKey);
    const rm = state.rooms[Math.min(state.rIdx, state.rooms.length - 1)];
    document.getElementById('roomStat').textContent = 'Chamber: ' + Math.min(state.rIdx + 1, 6) + ' / 6';
    document.getElementById('scoreStat').textContent = 'Score: ' + state.score;
    document.getElementById('chamberTitle').textContent = state.won ? 'All 6 Chambers Unlocked!' : rm.prompt;
    document.getElementById('leftTitle').textContent = rm.leftLabel;
    document.getElementById('rightTitle').textContent = rm.rightLabel;

    const door = document.getElementById('vaultDoor');
    door.className = 'vault-door' + (state.doorOpen || state.won ? ' open' : '');
    door.textContent = state.doorOpen || state.won ? 'OPEN!' : 'SEALED';

    renderSwitches('leftOpts', rm.lefts, state.selL, 'swL', 0);
    renderSwitches('rightOpts', rm.rights, state.selR, 'swR', 3);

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

  document.getElementById('testBtn').addEventListener('click', testSwitches);
  document.getElementById('newBtn').addEventListener('click', function () { state.seed += 1; startTemple(); });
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
    else if (k === ' ') { e.preventDefault(); testSwitches(); }
    else if (k >= '1' && k <= '3') { state.selL = parseInt(k, 10) - 1; render('swL-' + state.selL); }
    else if (k >= '4' && k <= '6') { state.selR = parseInt(k, 10) - 4; render('swR-' + state.selR); }
  });

  startTemple();
})();
