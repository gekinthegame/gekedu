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
    return Number.isFinite(n) && n > 0 ? n : 501;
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
    leap: function () { sfx.tone(330, 660, 0.11, 'sine', 0.12); },
    stack: function () { sfx.tone(520, 980, 0.15, 'triangle', 0.15); },
    beam: function () { sfx.tone(740, 1480, 0.18, 'sine', 0.16); },
    miss: function () { sfx.tone(210, 90, 0.21, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(620, 860, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Which map tool shows North, South, East, and West?', ok: 'Compass Rose', bad: ['Map Scale', 'Time Line'], tip: 'A Compass Rose points to North, South, East, and West!' },
    { prompt: 'Which box explains what map symbols mean?', ok: 'Map Key / Legend', bad: ['Compass Needle', 'Equator'], tip: 'A Map Key (Legend) tells what each icon or symbol stands for.' },
    { prompt: 'Florida has water on THREE sides, so it is a...', ok: 'Peninsula', bad: ['Island', 'Desert'], tip: 'A peninsula is land surrounded by water on three sides!' },
    { prompt: 'How many large CONTINENTS are on Earth?', ok: '7 Continents', bad: ['3 Continents', '12 Continents'], tip: 'Earth has 7 continents and 5 major oceans.' },
    { prompt: 'The imaginary line around the middle of a globe is the...', ok: 'Equator', bad: ['Prime Canal', 'Harbor'], tip: 'The Equator circles the middle of Earth!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'A letter written BY someone AT the event is a...', ok: 'Primary Source', bad: ['Science Fiction', 'Blank Map'], tip: 'Diaries, letters, and photos from the event are Primary Sources!' },
    { prompt: 'A history book written LATER summarizing past events is a...', ok: 'Secondary Source', bad: ['Primary Artifact', 'Map Key'], tip: 'Textbooks and encyclopedias written later are Secondary Sources.' },
    { prompt: 'A haircut, teaching, or mail delivery is a...', ok: 'Service', bad: ['Good (Object)', 'Natural Lake'], tip: 'Services are helpful actions people do for others; Goods are things we buy.' },
    { prompt: 'Which item is a human NEED for living safely?', ok: 'Clean Water', bad: ['Video Game', 'Toy Castle'], tip: 'Needs include clean water, food, shelter, and clothing.' },
    { prompt: 'Rules and laws help keep communities...', ok: 'Safe & Fair', bad: ['Empty', 'Frozen'], tip: 'Fair community laws protect people and solve disagreements peacefully.' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Which harbor landmark welcomed newcomers from 1892–1954?', ok: 'Ellis Island', bad: ['Mount Rushmore', 'Grand Canyon'], tip: 'Millions of immigrants arrived through Ellis Island (1892–1954)!' },
    { prompt: 'BOSS: Which U.S. symbol in New York Harbor holds a glowing torch?', ok: 'Statue of Liberty', bad: ['Liberty Bell', 'Golden Gate'], tip: 'The Statue of Liberty welcomes visitors with her torch of freedom.' },
    { prompt: 'BOSS: Ordering events from oldest to newest creates a...', ok: 'Timeline', bad: ['Compass', 'Peninsula'], tip: 'A timeline shows events in chronological order from earliest to latest!' },
    { prompt: 'BOSS: Someone who grows food or makes crafts to sell is a...', ok: 'Producer', bad: ['Consumer Only', 'Passenger'], tip: 'Producers make goods or grow crops; Consumers buy and use them.' },
    { prompt: 'BOSS: Where do U.S. lawmakers meet to write national laws?', ok: 'U.S. Capitol', bad: ['Fire Station', 'Town Bakery'], tip: 'Congress meets in the U.S. Capitol building in Washington, D.C.!' }
  ];

  const ART_PATHS = {
    stage1: '../../games/medieval-times/v1/stage-1.webp',
    stage2: '../../games/medieval-times/v1/stage-2.webp',
    stage3Boss: '../../games/medieval-times/v1/stage-3-boss.webp',
    move1: '../../games/medieval-times/v1/guide-move-1.png',
    move2: '../../games/medieval-times/v1/guide-move-2.png',
    dash: '../../games/medieval-times/v1/guide-dash.png',
    bossIdle: '../../games/medieval-times/v1/boss-idle.png',
    bossHit: '../../games/medieval-times/v1/boss-hit.png',
    bossVictory: '../../games/medieval-times/v1/boss-victory.png',
    carrier: '../../games/medieval-times/v1/carrier.svg',
    obstacle: '../../games/medieval-times/v1/obstacle.svg',
    trophy: '../../games/medieval-times/v1/trophy-badge.svg',
    commsIdle: '../../themes/medieval-times/v1/guide-idle.png',
    commsEncourage: '../../themes/medieval-times/v1/guide-encourage.png',
    commsCelebrate: '../../themes/medieval-times/v1/guide-celebrate.png'
  };

  window.ROWAN_KEEP_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
