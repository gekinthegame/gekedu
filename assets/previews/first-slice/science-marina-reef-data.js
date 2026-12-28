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
    return Number.isFinite(n) && n > 0 ? n : 901;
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
    sonar: function () { sfx.tone(880, 1320, 0.14, 'sine', 0.12); },
    scoop: function () { sfx.tone(540, 1080, 0.15, 'triangle', 0.15); },
    beam: function () { sfx.tone(720, 1440, 0.18, 'sine', 0.16); },
    miss: function () { sfx.tone(210, 90, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(660, 940, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Fish use ___ to breathe oxygen dissolved in ocean water:', ok: 'Gills', bad: ['Feathers', 'Roots'], tip: 'Gills let fish take oxygen straight out of water!' },
    { prompt: 'A rocky reef full of tiny nooks gives sea animals...', ok: 'Food & Shelter', bad: ['Snowstorms', 'Hot Lava'], tip: 'Coral reefs provide safe hiding shelter and food for thousands of species!' },
    { prompt: 'Sea turtles steer swiftly through currents using flat...', ok: 'Flippers', bad: ['Antlers', 'Wheels'], tip: 'Streamlined flippers work like paddles for swimming in the ocean.' },
    { prompt: 'Ocean kelp & algae make their own food using...', ok: 'Sunlight', bad: ['Moon Rocks', 'Sand'], tip: 'Just like land plants, kelp uses sunlight energy to make food!' },
    { prompt: 'Thick BLUBBER helps whales stay warm inside...', ok: 'Cold Deep Water', bad: ['Sunny Deserts', 'Dry Attic'], tip: 'Blubber acts like an insulated coat against chilly ocean depths!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'Sun heats ocean surface water until water vapor rises as...', ok: 'Evaporation', bad: ['Freezing', 'Erosion'], tip: 'Heat from the Sun evaporates ocean water into invisible water vapor!' },
    { prompt: 'Cooling water vapor forms fluffy sky clouds through...', ok: 'Condensation', bad: ['Evaporation', 'Magnetism'], tip: 'When water vapor cools up high, it condenses into tiny cloud droplets!' },
    { prompt: 'Raindrops falling from heavy ocean clouds back down are...', ok: 'Precipitation', bad: ['Condensation', 'Gravity Loss'], tip: 'Rain, snow, and hail falling from clouds are precipitation!' },
    { prompt: 'Which tool measures how FAST the ocean wind is blowing?', ok: 'Anemometer', bad: ['Thermometer', 'Rain Gauge'], tip: 'An anemometer spins in the breeze to measure wind speed!' },
    { prompt: 'Rivers carry rainwater back downhill toward the...', ok: 'Salty Ocean', bad: ['Dry Moon', 'Brick Chimney'], tip: 'Streams and rivers complete the water cycle by flowing back to the sea!' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: In an ocean food chain, which organism is a PRODUCER?', ok: 'Green Kelp', bad: ['Hungry Shark', 'Sea Otter'], tip: 'Kelp and algae produce their own food using sunlight!' },
    { prompt: 'BOSS: A parrotfish eating algae off coral is a...', ok: 'Consumer', bad: ['Producer', 'Magnet'], tip: 'Animals cannot make food from sunlight, so they are consumers.' },
    { prompt: 'BOSS: Which object is LESS dense than water and FLOATS?', ok: 'Cork Float', bad: ['Iron Anchor', 'Lead Weight'], tip: 'Cork and light wood float near the surface, while dense iron sinks!' },
    { prompt: 'BOSS: Which heavy metal object SINKS down to the sandy floor?', ok: 'Steel Anchor', bad: ['Foam Buoy', 'Pine Twig'], tip: 'Heavy steel anchors are denser than water so they sink and hold boats!' },
    { prompt: 'BOSS: How do Ocean Explorers help protect sea habitats?', ok: 'Clean Plastic Up', bad: ['Dump Oil', 'Break Coral'], tip: 'Keeping trash and plastics out keeps reefs safe and healthy!' }
  ];

  const ART_PATHS = {
    backdrop: '../../themes/ocean-explorers/v1/backdrop.webp',
    carrier: '../../games/ocean-explorers/v1/carrier.svg',
    obstacle: '../../games/ocean-explorers/v1/obstacle.svg',
    trophy: '../../games/ocean-explorers/v1/trophy-badge.svg',
    commsIdle: '../../themes/ocean-explorers/v1/guide-idle.png',
    commsEncourage: '../../themes/ocean-explorers/v1/guide-encourage.png',
    commsCelebrate: '../../themes/ocean-explorers/v1/guide-celebrate.png'
  };

  window.MARINA_REEF_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
