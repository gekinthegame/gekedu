(function () {
  'use strict';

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
    return Number.isFinite(n) && n > 0 ? n : 801;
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
  const sfx = {
    enabled: true,
    tone: function (f1, f2, dur, type, vol) {
      if (!sfx.enabled) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(f1, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), audioCtx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    },
    splash: function () { sfx.tone(360, 740, 0.11, 'sine', 0.12); },
    pick: function () { sfx.tone(560, 1080, 0.15, 'triangle', 0.15); },
    jet: function () { sfx.tone(720, 1480, 0.18, 'sine', 0.16); },
    miss: function () { sfx.tone(210, 90, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(640, 900, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  // Safe single-pronunciation General American vowel teams only
  const STAGE1_ITEMS = [
    { prompt: 'Grab the word with "oo" as in MOON!', ok: 'spoon', bad: ['book', 'foot'], tip: 'moon, spoon, and boot share the long /oo/ sound.' },
    { prompt: 'Grab the word with "ea" as in EAT!', ok: 'beach', bad: ['head', 'bread'], tip: 'eat, beach, and leaf share the long /ee/ sound.' },
    { prompt: 'Grab the word with "ow" as in SNOW!', ok: 'glow', bad: ['town', 'owl'], tip: 'snow and glow share the long /o/ sound.' },
    { prompt: 'Grab the word with "oi / oy" as in BOY!', ok: 'coin', bad: ['soup', 'boot'], tip: 'coin, boil, and toy share the /oi/ sound!' },
    { prompt: 'Grab the word with "ou" as in OUT!', ok: 'cloud', bad: ['snow', 'foot'], tip: 'cloud, mouth, and out share the /ou/ sound!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'UN- means "not". What does UNHAPPY mean?', ok: 'Not happy', bad: ['Very funny', 'Happy again'], tip: 'Prefix un- means not or opposite: unhappy = not happy.' },
    { prompt: 'RE- means "again". What does REHEAT mean?', ok: 'Heat again', bad: ['Freeze cold', 'Never warm'], tip: 'Prefix re- means again: reheat = heat again.' },
    { prompt: '-FUL means "full of". What does CAREFUL mean?', ok: 'Full of care', bad: ['Without care', 'Moving fast'], tip: 'Suffix -ful means full of: careful = full of care!' },
    { prompt: 'PRE- means "before". What is a PRETEST?', ok: 'Before a test', bad: ['After school', 'With a friend'], tip: 'Prefix pre- means before: pretest happens before the main test!' },
    { prompt: '-LESS means "without". What does FEARLESS mean?', ok: 'Without fear', bad: ['Sleepy', 'Very small'], tip: 'Suffix -less means without: fearless = without fear.' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Which part tells WHERE and WHEN a story happens?', ok: 'Setting', bad: ['Index', 'Glossary'], tip: 'The setting tells where and when a story takes place!' },
    { prompt: 'BOSS: In "Pip forgot his hat, so his fur got wet", what is the EFFECT?', ok: 'Fur got wet', bad: ['Lost a spoon', 'Left at noon'], tip: 'The effect is what happened as a result: his fur got wet.' },
    { prompt: 'BOSS: What do we call the big message or central point of a text?', ok: 'Main Idea', bad: ['Page Number', 'Back Cover'], tip: 'The main idea tells what the whole passage is mostly about!' },
    { prompt: 'BOSS: "The timid turtle hid inside its shell." TIMID means...', ok: 'Shy', bad: ['Loud', 'Giant'], tip: 'Hiding inside its shell gives a clue that timid means shy!' },
    { prompt: 'BOSS: Which word means almost the SAME as "glad"?', ok: 'Joyful', bad: ['Heavy', 'Broken'], tip: 'Glad and joyful are synonyms with almost the same meaning!' }
  ];

  const ART_PATHS = {
    stage1: '../../games/animals/v1/stage-1.webp',
    stage2: '../../games/animals/v1/stage-2.webp',
    stage3Boss: '../../games/animals/v1/stage-3-boss.webp',
    move1: '../../games/animals/v1/guide-move-1.png',
    move2: '../../games/animals/v1/guide-move-2.png',
    dash: '../../games/animals/v1/guide-dash.png',
    bossIdle: '../../games/animals/v1/boss-idle.png',
    bossHit: '../../games/animals/v1/boss-hit.png',
    bossVictory: '../../games/animals/v1/boss-victory.png',
    carrier: '../../games/animals/v1/carrier.svg',
    obstacle: '../../games/animals/v1/obstacle.svg',
    trophy: '../../games/animals/v1/trophy-badge.svg',
    commsIdle: '../../themes/animals/v1/guide-idle.png',
    commsEncourage: '../../themes/animals/v1/guide-encourage.png',
    commsCelebrate: '../../themes/animals/v1/guide-celebrate.png'
  };

  window.PIP_RIVER_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
