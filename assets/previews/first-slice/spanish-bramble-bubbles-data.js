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
    return Number.isFinite(n) && n > 0 ? n : 701;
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
    bounce: function () { sfx.tone(390, 780, 0.1, 'sine', 0.11); },
    pop: function () { sfx.tone(620, 1240, 0.14, 'triangle', 0.15); },
    tickle: function () { sfx.tone(760, 1520, 0.17, 'sine', 0.16); },
    miss: function () { sfx.tone(220, 95, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(660, 920, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    },
    speakEs: function (text) {
      if (!sfx.enabled || !window.speechSynthesis || !text) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(String(text));
        u.lang = 'es-MX';
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
      } catch (e) { /* Ignore unsupported speech engines cleanly */ }
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Find the match for "¡Hola!"', speak: 'Hola', ok: 'Hello!', bad: ['Goodbye!', 'Please!'], tip: '¡Hola! means Hello!' },
    { prompt: 'Find the match for "¡Buenos días!"', speak: 'Buenos días', ok: 'Good morning!', bad: ['Good night!', 'Thank you!'], tip: '¡Buenos días! is a cheerful Good morning!' },
    { prompt: 'Find the match for "¡Gracias!"', speak: 'Gracias', ok: 'Thank you!', bad: ['Excuse me!', 'Hello!'], tip: '¡Gracias! means Thank you!' },
    { prompt: 'Find the match for "¡Por favor!"', speak: 'Por favor', ok: 'Please!', bad: ['Later!', 'Sit down!'], tip: '¡Por favor! means Please!' },
    { prompt: 'Find the match for "¡Adiós!"', speak: 'Adiós', ok: 'Goodbye!', bad: ['Morning!', 'Welcome!'], tip: '¡Adiós! means Goodbye!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'Pop the color bubble for "rojo"!', speak: 'rojo', ok: 'Red', bad: ['Green', 'Blue'], tip: 'Rojo means the color Red!' },
    { prompt: 'Pop the color bubble for "azul"!', speak: 'azul', ok: 'Blue', bad: ['Yellow', 'Orange'], tip: 'Azul means the color Blue!' },
    { prompt: 'Pop the number bubble for "siete"!', speak: 'siete', ok: '7 (Seven)', bad: ['4 (Four)', '10 (Ten)'], tip: 'Uno, dos, tres, cuatro, cinco, seis, SIETE = 7!' },
    { prompt: 'Pop the animal bubble for "perro"!', speak: 'perro', ok: 'Dog', bad: ['Bird', 'Fish'], tip: 'El perro means the Dog!' },
    { prompt: 'Pop the animal bubble for "gato"!', speak: 'gato', ok: 'Cat', bad: ['Duck', 'Frog'], tip: 'El gato means the Cat!' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Simón dice "¡Salta!" Pop the action!', speak: 'Salta', ok: 'Jump!', bad: ['Sleep!', 'Whisper!'], tip: '¡Salta! means Jump!' },
    { prompt: 'BOSS: Simón dice "¡Escucha!" Pop the action!', speak: 'Escucha', ok: 'Listen!', bad: ['Draw!', 'Climb!'], tip: '¡Escucha! means Listen carefully!' },
    { prompt: 'BOSS: Pop the English match for "familia"!', speak: 'familia', ok: 'Family', bad: ['School', 'Mountain'], tip: 'La familia means Family!' },
    { prompt: 'BOSS: Pop the color match for "amarillo"!', speak: 'amarillo', ok: 'Yellow', bad: ['Purple', 'Brown'], tip: 'Amarillo means sunny Yellow!' },
    { prompt: 'BOSS: Pop the meaning of "amigo / amiga"!', speak: 'amigo', ok: 'Friend', bad: ['Pencil', 'Window'], tip: 'Amigo / Amiga means Friend!' }
  ];

  const ART_PATHS = {
    stage1: '../../games/monsters/v1/stage-1.webp',
    stage2: '../../games/monsters/v1/stage-2.webp',
    stage3Boss: '../../games/monsters/v1/stage-3-boss.webp',
    move1: '../../games/monsters/v1/guide-move-1.png',
    move2: '../../games/monsters/v1/guide-move-2.png',
    dash: '../../games/monsters/v1/guide-dash.png',
    bossIdle: '../../games/monsters/v1/boss-idle.png',
    bossHit: '../../games/monsters/v1/boss-hit.png',
    bossVictory: '../../games/monsters/v1/boss-victory.png',
    carrier: '../../games/monsters/v1/carrier.svg',
    obstacle: '../../games/monsters/v1/obstacle.svg',
    trophy: '../../games/monsters/v1/trophy-badge.svg',
    commsIdle: '../../themes/monsters/v1/guide-idle.png',
    commsEncourage: '../../themes/monsters/v1/guide-encourage.png',
    commsCelebrate: '../../themes/monsters/v1/guide-celebrate.png'
  };

  window.BRAMBLE_BUBBLES_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
