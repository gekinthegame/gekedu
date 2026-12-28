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
    return Number.isFinite(n) && n > 0 ? n : 601;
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
    boost: function () { sfx.tone(420, 960, 0.12, 'sine', 0.11); },
    gate: function () { sfx.tone(600, 1200, 0.15, 'triangle', 0.15); },
    hit: function () { sfx.tone(760, 1520, 0.17, 'sine', 0.16); },
    miss: function () { sfx.tone(220, 95, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(700, 980, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Which is COMPUTER HARDWARE (a physical part you can touch)?', ok: 'Keyboard', bad: ['Painting App', 'Music Song'], tip: 'Hardware parts like keyboards and screens are physical tools you can touch.' },
    { prompt: 'Which is SOFTWARE (a program running on a screen)?', ok: 'Drawing App', bad: ['USB Mouse', 'Printer'], tip: 'Software is a program or app that gives instructions to the computer!' },
    { prompt: 'Which INPUT device sends your voice INTO a tablet?', ok: 'Microphone', bad: ['Speaker', 'Monitor'], tip: 'A microphone captures sound and sends it into the computer as input.' },
    { prompt: 'Which OUTPUT device plays sound OUT to your ears?', ok: 'Speakers', bad: ['Touchscreen', 'Keyboard'], tip: 'Speakers and printers send information out from the computer!' },
    { prompt: 'Which sends data wirelessly between space tablets?', ok: 'Wi-Fi Signal', bad: ['Wooden Ruler', 'Paperclip'], tip: 'Wi-Fi uses radio waves to connect devices without wires!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'Step-by-step instructions for Cosmo Bot are called an...', ok: 'Algorithm', bad: ['Screen Saver', 'Password'], tip: 'An algorithm is a clear list of ordered steps to solve a problem!' },
    { prompt: 'A mistake inside computer code is called a...', ok: 'Bug', bad: ['Loop', 'Icon'], tip: 'Coders call a mistake in instructions a bug — fixing it is debugging!' },
    { prompt: 'Which block repeats steps without writing them over?', ok: 'REPEAT Loop', bad: ['Delete Key', 'Volume Slider'], tip: 'A REPEAT loop runs the same steps again automatically!' },
    { prompt: 'Which made-up PRACTICE passcode is STRONGEST?', ok: 'Practice: BlueFrog!82', bad: ['Practice: 1234', 'Practice: abc'], tip: 'Strong practice passcodes mix letters, numbers, and symbols (never share personal info)!' },
    { prompt: 'Finding and fixing a coding mistake is called...', ok: 'Debugging', bad: ['Scrolling', 'Downloading'], tip: 'Debugging means testing step by step to fix bugs in your code!' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Strange pop-up says "CLICK TO WIN PRIZE!" What do you do?', ok: 'Ask Trusted Adult', bad: ['Type Real Name', 'Click Fast'], tip: 'Never click suspicious pop-ups or share personal info — ask a trusted adult!' },
    { prompt: 'BOSS: REPEAT 4 [Hop Forward] moves Cosmo how many hops?', ok: '4 Hops', bad: ['1 Hop', '9 Hops'], tip: 'REPEAT 4 runs the 1-hop instruction 4 times!' },
    { prompt: 'BOSS: Should you keep your real school & address private online?', ok: 'Keep Private', bad: ['Post Publicly', 'Tell Strangers'], tip: 'Always keep personal details like your full name, school, and address private!' },
    { prompt: 'BOSS: Clicking a mouse sends commands IN, so a mouse is...', ok: 'Input Device', bad: ['Output Screen', 'Battery Pack'], tip: 'Mice and keyboards send your choices IN to the computer.' },
    { prompt: 'BOSS: Which practice passcode follows safety rules (made-up example)?', ok: 'Practice: Star9#Orbit', bad: ['Practice: 0000', 'Your Street Name'], tip: 'Use clever made-up words + numbers + symbols, never real personal facts!' }
  ];

  const ART_PATHS = {
    stage1: '../../games/space-adventures/v1/stage-1.webp',
    stage2: '../../games/space-adventures/v1/stage-2.webp',
    stage3Boss: '../../games/space-adventures/v1/stage-3-boss.webp',
    move1: '../../games/space-adventures/v1/guide-move-1.png',
    move2: '../../games/space-adventures/v1/guide-move-2.png',
    dash: '../../games/space-adventures/v1/guide-dash.png',
    bossIdle: '../../games/space-adventures/v1/boss-idle.png',
    bossHit: '../../games/space-adventures/v1/boss-hit.png',
    bossVictory: '../../games/space-adventures/v1/boss-victory.png',
    carrier: '../../games/space-adventures/v1/carrier.svg',
    obstacle: '../../games/space-adventures/v1/obstacle.svg',
    trophy: '../../games/space-adventures/v1/trophy-badge.svg',
    commsIdle: '../../themes/space-adventures/v1/guide-idle.png',
    commsEncourage: '../../themes/space-adventures/v1/guide-encourage.png',
    commsCelebrate: '../../themes/space-adventures/v1/guide-celebrate.png'
  };

  window.COSMO_STARHOP_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
