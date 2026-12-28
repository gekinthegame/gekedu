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
    return Number.isFinite(n) && n > 0 ? n : 1101;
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
    clank: function () { sfx.tone(320, 180, 0.1, 'square', 0.08); },
    hoist: function () { sfx.tone(480, 960, 0.15, 'triangle', 0.14); },
    zap: function () { sfx.tone(720, 1480, 0.18, 'sine', 0.16); },
    miss: function () { sfx.tone(210, 90, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(680, 960, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: 'Which robot sensor detects how BRIGHT a room is?', ok: 'Light Sensor', bad: ['Rubber Tire', 'Copper Gear'], tip: 'A Light Sensor measures brightness so robots can react to light!' },
    { prompt: 'Which simple machine helps Beeper\'s rover roll smoothly?', ok: 'Wheel & Axle', bad: ['Paper Sticker', 'Foam Block'], tip: 'A Wheel & Axle reduces friction to help rovers roll across the floor!' },
    { prompt: 'Breaking a giant coding task into small pieces is...', ok: 'Decomposition', bad: ['Overheating', 'Erasing All'], tip: 'Decomposition splits one big problem into easier, bite-sized steps!' },
    { prompt: 'Which part feels when a robot gently bumps a wall?', ok: 'Touch Sensor', bad: ['Speaker Horn', 'LED Lamp'], tip: 'A touch sensor lets robots detect physical contact or button presses.' },
    { prompt: 'Which spinning part turns wheels and gears inside Beeper?', ok: 'Electric Motor', bad: ['Clipboard', 'Eraser'], tip: 'Motors turn electrical energy into spinning motion!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'Conditional rule: "IF it rains outside, THEN wear..."', ok: 'Raincoat', bad: ['Swim Goggles', 'Snow Sled'], tip: 'An IF-THEN rule checks a condition (raining) before choosing the action!' },
    { prompt: 'In brushing-teeth SEQUENCE, what comes FIRST?', ok: 'Put Paste on Brush', bad: ['Rinse Cup Away', 'Sleep in Bed'], tip: 'Sequence means putting algorithm steps in the exact order they must happen!' },
    { prompt: 'REPEAT 3 [Beep! Blink!] makes Beeper beep how many times?', ok: '3 Beeps', bad: ['1 Beep', '6 Beeps'], tip: 'REPEAT 3 runs both actions 3 times in a row!' },
    { prompt: 'Why do engineers test a prototype BEFORE finishing?', ok: 'Find & Fix Bugs', bad: ['Skip Instructions', 'Hide Screens'], tip: 'Testing helps inventors catch and debug small problems early!' },
    { prompt: 'Saving your blueprint to tablet memory stores...', ok: 'Digital Data', bad: ['Real Sawdust', 'Rainwater'], tip: 'Computers save drawings, text, and code cleanly as digital data!' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Pick the STRONGEST made-up PRACTICE passcode:', ok: 'Practice: Gear7#Bot', bad: ['Practice: 1111', 'Practice: code'], tip: 'Strong practice passcodes mix letters, numbers, and symbols (never share personal info)!' },
    { prompt: 'BOSS: An online chat asks for your HOME ADDRESS. You should...', ok: 'Never Share It', bad: ['Type Street Now', 'Send Map Photo'], tip: 'Keep your full name, school, and home address private — ask a trusted adult!' },
    { prompt: 'BOSS: When leaving feedback on a friend\'s robot design, be...', ok: 'Kind & Helpful', bad: ['Rude & Mean', 'Secretive'], tip: 'Good digital citizens speak kindly and help teammates improve!' },
    { prompt: 'BOSS: Before downloading an unfamiliar file, always...', ok: 'Ask Trusted Adult', bad: ['Click Immediately', 'Turn Off Help'], tip: 'Asking a parent or teacher keeps your tablet safe from tricky software.' },
    { prompt: 'BOSS: If you use a classmate\'s robot drawing, you should...', ok: 'Give Them Credit', bad: ['Claim You Made It', 'Hide Their Name'], tip: 'Giving credit respects the creator who worked hard on that art or code!' }
  ];

  const ART_PATHS = {
    backdrop: '../../themes/robots-and-inventors/v1/backdrop.webp',
    claw: '../../games/forge-constructor/v1/crane-claw.svg',
    chute: '../../games/forge-constructor/v1/supply-chute.svg',
    platform: '../../games/forge-constructor/v1/forge-platform.svg',
    trophy: '../../themes/robots-and-inventors/v1/badge.svg',
    commsIdle: '../../themes/robots-and-inventors/v1/guide-idle.png',
    commsEncourage: '../../themes/robots-and-inventors/v1/guide-encourage.png',
    commsCelebrate: '../../themes/robots-and-inventors/v1/guide-celebrate.png'
  };

  window.BEEPER_FORGE_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
