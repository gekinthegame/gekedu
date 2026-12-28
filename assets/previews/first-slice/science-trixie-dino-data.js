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
    return Number.isFinite(n) && n > 0 ? n : 401;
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
    hop: function () { sfx.tone(360, 720, 0.11, 'sine', 0.12); },
    pick: function () { sfx.tone(580, 1080, 0.14, 'triangle', 0.15); },
    hit: function () { sfx.tone(720, 1440, 0.17, 'sine', 0.16); },
    miss: function () { sfx.tone(220, 95, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(660, 880, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.04, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Which keeps its OWN shape (a SOLID)?', ok: 'Sandstone Rock', bad: ['River Water', 'Steam Mist'], tip: 'Solids like rock and wood keep their own shape.' },
    { prompt: 'Which flows and takes its container shape (a LIQUID)?', ok: 'Spring Water', bad: ['Amber Stone', 'Iron Nail'], tip: 'Liquids flow smoothly to fit whatever cup holds them!' },
    { prompt: 'Which spreads out into the air (a GAS)?', ok: 'Warm Steam', bad: ['Pine Cone', 'Fern Leaf'], tip: 'Water vapor and steam are gases that spread into the air.' },
    { prompt: 'Adding HEAT to an ice cube makes it...', ok: 'Melt to Liquid', bad: ['Turn to Rock', 'Freeze Harder'], tip: 'Heat adds energy so solid ice melts into liquid water!' },
    { prompt: 'COOLING liquid water in a freezer makes it...', ok: 'Freeze to Ice', bad: ['Boil Away', 'Turn to Sand'], tip: 'Removing heat freezes liquid water into solid ice.' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'Which object will stick to Trixie\'s MAGNET?', ok: 'Steel Paperclip', bad: ['Wooden Stick', 'Rubber Ball'], tip: 'Magnets attract objects made of iron or steel!' },
    { prompt: 'Gravity always pulls falling pinecones...', ok: 'Down to Earth', bad: ['Sideways Left', 'Up to Clouds'], tip: 'Earth\'s gravity pulls objects downward toward the ground.' },
    { prompt: 'Kicking a soccer ball forward is a...', ok: 'Push Force', bad: ['Magnet Pull', 'Solid State'], tip: 'A push moves an object away from you.' },
    { prompt: 'Dark, rich HUMUS in soil comes from...', ok: 'Decayed Plants', bad: ['Plastic Caps', 'Broken Glass'], tip: 'Humus forms when dead leaves and plants break down into nutrients!' },
    { prompt: 'Water & wind slowly breaking rocks into pebbles is...', ok: 'Weathering', bad: ['Evaporation', 'Magnetism'], tip: 'Weathering wears big rocks down into smaller pieces over time.' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Which is a direct OBSERVATION using your eyes?', ok: 'Leaf is Green', bad: ['Dino Ate It', 'It Was Lonely'], tip: 'An observation is what you directly see, hear, or measure!' },
    { prompt: 'BOSS: A caterpillar changing into a butterfly is a...', ok: 'Life Cycle', bad: ['Rock Cycle', 'Magnet Pull'], tip: 'Living things grow and change through stages of a life cycle.' },
    { prompt: 'BOSS: Which tool measures how HOT or COLD the air is?', ok: 'Thermometer', bad: ['Ruler', 'Balance Scale'], tip: 'A thermometer measures temperature!' },
    { prompt: 'BOSS: Sunlight warms a puddle until liquid water becomes gas:', ok: 'Evaporation', bad: ['Freezing', 'Weathering'], tip: 'Evaporation happens when liquid water warms into water vapor!' },
    { prompt: 'BOSS: Plants need sunlight, air, water, and ___ to grow:', ok: 'Soil Nutrients', bad: ['Magnets', 'Thunder'], tip: 'Healthy soil gives plant roots water and nutrients!' }
  ];

  const ART_PATHS = {
    stage1: '../../games/dinosaurs/v1/stage-1.webp',
    stage2: '../../games/dinosaurs/v1/stage-2.webp',
    stage3Boss: '../../games/dinosaurs/v1/stage-3-boss.webp',
    move1: '../../games/dinosaurs/v1/guide-move-1.png',
    move2: '../../games/dinosaurs/v1/guide-move-2.png',
    dash: '../../games/dinosaurs/v1/guide-dash.png',
    bossIdle: '../../games/dinosaurs/v1/boss-idle.png',
    bossHit: '../../games/dinosaurs/v1/boss-hit.png',
    bossVictory: '../../games/dinosaurs/v1/boss-victory.png',
    carrier: '../../games/dinosaurs/v1/carrier.svg',
    obstacle: '../../games/dinosaurs/v1/obstacle.svg',
    trophy: '../../games/dinosaurs/v1/trophy-badge.svg',
    commsIdle: '../../themes/dinosaurs/v1/guide-idle.png',
    commsEncourage: '../../themes/dinosaurs/v1/guide-encourage.png',
    commsCelebrate: '../../themes/dinosaurs/v1/guide-celebrate.png'
  };

  window.TRIXIE_DINO_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
