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
    return Number.isFinite(n) && n > 0 ? n : 301;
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
    grab: function () { sfx.tone(540, 940, 0.12, 'sine', 0.14); },
    drop: function () { sfx.tone(440, 880, 0.16, 'triangle', 0.16); },
    zap: function () { sfx.tone(840, 400, 0.08, 'sine', 0.11); },
    deflect: function () { sfx.tone(720, 1640, 0.16, 'sine', 0.17); },
    bossHit: function () { sfx.tone(280, 120, 0.09, 'sawtooth', 0.12); },
    comms: function () {
      sfx.tone(784, 1046, 0.06, 'sine', 0.08);
      setTimeout(function () { sfx.tone(1046, 1318, 0.07, 'triangle', 0.07); }, 55);
    },
    wrong: function () { sfx.tone(210, 95, 0.22, 'sawtooth', 0.14); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.16, 'triangle', 0.15); }, idx * 70);
      });
    }
  };

  const WAVE1_STEPS = [
    {
      prompt: 'Rescue 3 pods with "oo" as in MOON!',
      ok: ['moon', 'spoon', 'boot'],
      bad: ['book', 'foot', 'bread'],
      tip: 'Listen for the long /oo/ sound as in moon, spoon, and boot.'
    },
    {
      prompt: 'Rescue 3 pods with "ea" as in EAT!',
      ok: ['eat', 'beach', 'leaf'],
      bad: ['head', 'snow', 'cow'],
      tip: 'Listen for the long /ee/ sound as in eat, beach, and leaf.'
    },
    {
      prompt: 'Rescue 3 pods with "ow" as in SNOW!',
      ok: ['snow', 'grow', 'bowl'],
      bad: ['town', 'owl', 'coin'],
      tip: 'Listen for the long /o/ sound as in snow, grow, and bowl.'
    }
  ];

  const WAVE2_STEPS = [
    { base: 'sun', prompt: 'Deliver the partner for "sun + ?" to Vault Dock!', ok: ['flower'], bad: ['cloud', 'spoon', 'beach'], result: 'sunflower', tip: 'sun + flower = sunflower!' },
    { base: 'rain', prompt: 'Deliver the partner for "rain + ?" to Vault Dock!', ok: ['bow'], bad: ['tooth', 'bread', 'soil'], result: 'rainbow', tip: 'rain + bow = rainbow!' },
    { base: 'book', prompt: 'Deliver the partner for "book + ?" to Vault Dock!', ok: ['shelf'], bad: ['house', 'green', 'boil'], result: 'bookshelf', tip: 'book + shelf = bookshelf!' },
    { base: 'star', prompt: 'Deliver the partner for "star + ?" to Vault Dock!', ok: ['fish'], bad: ['mouth', 'steak', 'toy'], result: 'starfish', tip: 'star + fish = starfish!' }
  ];

  const WAVE3_STEPS = [
    {
      prompt: 'Zap the 3 ACTION VERBS with Pulse Beam!',
      ok: ['sprint', 'sketch', 'climb'],
      bad: ['lantern', 'smooth', 'feather'],
      tip: 'Action verbs tell what someone or something does.'
    },
    {
      prompt: 'Zap 3 SYNONYMS for "happy"!',
      ok: ['glad', 'joyful', 'cheerful'],
      bad: ['heavy', 'quiet', 'wooden'],
      tip: 'Synonyms are words with almost the same meaning.'
    },
    {
      prompt: 'Zap the 3 ADJECTIVES (describing words)!',
      ok: ['gentle', 'sunny', 'smooth'],
      bad: ['gallop', 'harbor', 'turtle'],
      tip: 'Adjectives describe a noun, such as gentle, sunny, and smooth.'
    }
  ];

  const BOSS_VOLLEYS = [
    { prompt: 'Deflect the "ou" (as in OUT) word orb!', ok: 'cloud', bad: ['soup', 'book'], tip: 'cloud has the /ou/ sound as in out!' },
    { prompt: 'Deflect the compound partner for "cup + ?"', ok: 'cake', bad: ['rock', 'jump'], tip: 'cup + cake = cupcake!' },
    { prompt: 'Deflect the synonym for "tiny"!', ok: 'small', bad: ['loud', 'tall'], tip: 'tiny and small mean almost the same thing.' },
    { prompt: 'Deflect the "ea" (as in GREAT) word orb!', ok: 'break', bad: ['head', 'beach'], tip: 'great, break, and steak share the /ā/ vowel-team sound.' },
    { prompt: 'Deflect the "oi / oy" word orb!', ok: 'coin', bad: ['group', 'clown'], tip: 'coin has the /oi/ sound as in boy and toy!' },
    { prompt: 'Deflect the compound partner for "back + ?"', ok: 'pack', bad: ['leaf', 'snow'], tip: 'back + pack = backpack!' }
  ];

  const ART_PATHS = {
    backdrop: 'sky-scout-backdrop.jpg',
    drone: 'sky-scout-drone-top.png',
    pod: 'sky-scout-crate-pod.png',
    dock: 'sky-scout-vault-dock.png',
    boss: 'sky-scout-boss-zeppelin.png',
    noraIdle: '../../themes/detectives/v1/guide-idle.png',
    noraEncourage: '../../themes/detectives/v1/guide-encourage.png',
    noraCelebrate: '../../themes/detectives/v1/guide-celebrate.png'
  };

  window.SKY_SCOUT_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    WAVE1_STEPS: WAVE1_STEPS,
    WAVE2_STEPS: WAVE2_STEPS,
    WAVE3_STEPS: WAVE3_STEPS,
    BOSS_VOLLEYS: BOSS_VOLLEYS,
    ART_PATHS: ART_PATHS
  };
})();
