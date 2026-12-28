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
    return Number.isFinite(n) && n > 0 ? n : 1001;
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
    whip: function () { sfx.tone(520, 240, 0.11, 'sine', 0.12); },
    reel: function () { sfx.tone(520, 1040, 0.16, 'triangle', 0.15); },
    hit: function () { sfx.tone(740, 1480, 0.18, 'sine', 0.16); },
    miss: function () { sfx.tone(210, 90, 0.2, 'sawtooth', 0.13); },
    comms: function () { sfx.tone(620, 880, 0.08, 'sine', 0.08); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (n, idx) {
        setTimeout(function () { sfx.tone(n, n * 1.03, 0.17, 'triangle', 0.15); }, idx * 75);
      });
    }
  };

  const STAGE1_ITEMS = [
    { prompt: '2 Quarters (25¢ each) + 1 Dime (10¢) equals...', ok: '60¢', bad: ['45¢', '75¢'], tip: '25 + 25 + 10 = 60 cents!' },
    { prompt: '1 Quarter (25¢) + 3 Nickels (5¢ each) equals...', ok: '40¢', bad: ['35¢', '55¢'], tip: '25 + 5 + 5 + 5 = 40 cents!' },
    { prompt: '3 Dimes (10¢ each) + 4 Pennies (1¢ each) equals...', ok: '34¢', bad: ['70¢', '43¢'], tip: '30 + 4 = 34 cents!' },
    { prompt: '4 Quarters make how many cents (1 dollar)?', ok: '100¢ ($1.00)', bad: ['80¢', '50¢'], tip: 'Four 25¢ quarters equal 100¢, or $1.00!' },
    { prompt: '1 Quarter + 2 Dimes + 1 Nickel equals...', ok: '50¢', bad: ['40¢', '65¢'], tip: '25 + 20 + 5 = 50 cents!' }
  ];

  const STAGE2_ITEMS = [
    { prompt: 'A clock shows "quarter past 3". What time is it?', ok: '3:15', bad: ['3:45', '2:45'], tip: 'A quarter of an hour is 15 minutes, so quarter past 3 is 3:15!' },
    { prompt: 'A clock shows "half past 7". What time is it?', ok: '7:30', bad: ['7:15', '8:30'], tip: 'Half an hour is 30 minutes: half past 7 is 7:30!' },
    { prompt: 'What number has 4 hundreds + 3 tens + 8 ones?', ok: '438', bad: ['483', '348'], tip: '400 + 30 + 8 = 438!' },
    { prompt: 'Which expanded form equals 652?', ok: '600 + 50 + 2', bad: ['600 + 20 + 5', '500 + 60 + 2'], tip: 'In 652, 6 is hundreds (600), 5 is tens (50), 2 is ones (2).' },
    { prompt: 'What time is 5 minutes BEFORE 9:00?', ok: '8:55', bad: ['9:05', '8:45'], tip: '5 minutes before 9:00 is 8:55!' }
  ];

  const STAGE3_ITEMS = [
    { prompt: 'BOSS: Lasso the EVEN number (can be paired by 2s)!', ok: '248', bad: ['247', '315'], tip: 'Even numbers end in 0, 2, 4, 6, or 8 — so 248 is even!' },
    { prompt: 'BOSS: What is 100 MORE than 375?', ok: '475', bad: ['385', '275'], tip: 'Adding 100 increases the hundreds digit by 1: 375 + 100 = 475!' },
    { prompt: 'BOSS: What is 10 LESS than 512?', ok: '502', bad: ['412', '522'], tip: 'Subtracting 10 lowers the tens digit by 1: 512 - 10 = 502!' },
    { prompt: 'BOSS: Solve 24 + 18 in your frontier head!', ok: '42', bad: ['32', '52'], tip: '24 + 10 = 34, and 34 + 8 = 42!' },
    { prompt: 'BOSS: Solve 50 - 17!', ok: '33', bad: ['43', '27'], tip: '50 - 10 = 40, and 40 - 7 = 33!' }
  ];

  const ART_PATHS = {
    backdrop: '../../themes/western-cowboys/v1/backdrop.webp',
    carrier: '../../games/western-cowboys/v1/carrier.svg',
    obstacle: '../../games/western-cowboys/v1/obstacle.svg',
    trophy: '../../games/western-cowboys/v1/trophy-badge.svg',
    commsIdle: '../../themes/western-cowboys/v1/guide-idle.png',
    commsEncourage: '../../themes/western-cowboys/v1/guide-encourage.png',
    commsCelebrate: '../../themes/western-cowboys/v1/guide-celebrate.png'
  };

  window.SUNNY_LASSO_DATA = {
    createRng: createRng,
    readSeed: readSeed,
    shuffle: shuffle,
    sfx: sfx,
    STAGE_LISTS: { 1: STAGE1_ITEMS, 2: STAGE2_ITEMS, 3: STAGE3_ITEMS },
    ART_PATHS: ART_PATHS
  };
})();
