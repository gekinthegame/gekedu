(() => {
  const W = 1280;
  const H = 720;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  function clearDomNode(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function makeDomEl(tag, opts = {}, children = []) {
    const el = document.createElement(tag);
    if (opts.className) el.className = opts.className;
    if (opts.text !== undefined) el.textContent = String(opts.text);
    if (opts.type) el.type = opts.type;
    if (opts.value !== undefined) el.value = String(opts.value);
    if (opts.style) Object.assign(el.style, opts.style);
    if (opts.attrs) {
      for (const [k, v] of Object.entries(opts.attrs)) el.setAttribute(k, String(v));
    }
    if (opts.onClick) el.addEventListener('click', opts.onClick);
    for (const child of children) {
      if (child) el.appendChild(child);
    }
    return el;
  }

  function syncDpi() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', syncDpi);
  syncDpi();

  const ART = {};
  const ART_PATHS = {
    droneTop: 'skybridge-drone-top.png',
    quarryTruck: 'quarry-truck-top.png',
    commandStation: 'command-station-pad-top.png',
    unbundleStation: 'unbundle-station-top.png',
    dumpTruck: 'quarry-dump-truck-top.png',
    supplyFerry: 'harbor-supply-ferry-top.png',
    rescueBoat: 'harbor-rescue-boat-top.png',
    cargoFreighter: 'outer-cargo-freighter-top.png',
    craneBarge: 'offshore-crane-barge-top.png',
    surgeVortex: 'super-surge-vortex.png',
    surgeFace: 'super-surge-face.png',
    surgeIdle: 'super-surge-idle.png',
    surgeWin: 'super-surge-win.png',
    leoTalk: 'hq-leo-talk.png',
    leoCheer: 'hq-leo-cheer.png'
  };
  for (const [k, src] of Object.entries(ART_PATHS)) {
    const img = new Image();
    img.src = src;
    ART[k] = img;
  }

  let audioCtx = null;
  let sfxEnabled = true;

  function ensureAudio() {
    if (!sfxEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, endFreq, dur, type = 'triangle', gainVal = 0.14) {
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), ac.currentTime + dur);
      g.gain.setValueAtTime(gainVal, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Web Audio unavailable in headless or restricted context
    }
  }

  function sfxGrab() { playTone(540, 920, 0.11, 'sine', 0.15); }
  function sfxComms() {
    playTone(784, 1046, 0.055, 'sine', 0.08);
    setTimeout(() => playTone(1046, 1318, 0.065, 'triangle', 0.07), 55);
  }
  function sfxDrop(kind) {
    const base = kind === 100 ? 260 : kind === 10 ? 420 : 620;
    playTone(base, base * 1.45, 0.14, 'triangle', 0.18);
  }
  function sfxSplit() {
    playTone(980, 320, 0.22, 'sawtooth', 0.12);
    setTimeout(() => playTone(540, 1080, 0.18, 'sine', 0.14), 60);
  }
  function sfxFizz() { playTone(190, 75, 0.28, 'sawtooth', 0.16); }
  function sfxEvade() {
    playTone(340, 920, 0.16, 'sine', 0.14);
    setTimeout(() => playTone(660, 1280, 0.11, 'triangle', 0.09), 32);
  }
  function sfxBoatHorn() {
    playTone(220, 216, 0.24, 'sawtooth', 0.12);
    setTimeout(() => playTone(277, 274, 0.32, 'triangle', 0.14), 130);
  }
  function sfxBundleCompose(isHundred) {
    const notes = isHundred ? [523, 659, 784, 1046] : [440, 554, 659];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, n * 1.06, 0.14, 'triangle', 0.15), idx * 52);
    });
  }
  function sfxHurricaneThrow() {
    playTone(340, 115, 0.34, 'sawtooth', 0.17);
    setTimeout(() => playTone(620, 240, 0.22, 'triangle', 0.14), 55);
  }
  function sfxArcadePew(triple = false) {
    playTone(triple ? 960 : 820, triple ? 420 : 340, 0.075, 'triangle', 0.08);
  }
  function sfxBossHit() {
    playTone(260, 130, 0.07, 'sawtooth', 0.10);
  }
  function sfxWinWave() {
    [523, 659, 784, 1046].forEach((n, i) => {
      setTimeout(() => playTone(n, n * 1.03, 0.16, 'triangle', 0.16), i * 75);
    });
  }

  window.toggleSfx = function () {
    sfxEnabled = !sfxEnabled;
    const btn = document.getElementById('sfxBtn');
    if (btn) btn.textContent = sfxEnabled ? '🔊 Sound: ON' : '🔇 Sound: MUTED';
  };

  window.goFullscreen = function () {
    const el = document.getElementById('canvasFrame');
    if (!document.fullscreenElement && el && el.requestFullscreen) el.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  };

  const WAVES = [];
  const BOSS_VOLLEYS = [[], [], []];
  let prevWave1Title = '';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function buildShuffledGate(prompt, correctOpt, distractors) {
    const picked = [];
    for (const d of distractors) {
      if (d !== correctOpt && !picked.includes(d)) picked.push(d);
      if (picked.length === 2) break;
    }
    const lanes = [correctOpt, picked[0], picked[1]];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      const tmp = lanes[i];
      lanes[i] = lanes[j];
      lanes[j] = tmp;
    }
    return { prompt, lanes, ans: lanes.indexOf(correctOpt) };
  }

  function makeWave(cfg) {
    return {
      wave: cfg.wave,
      level: cfg.level,
      lessonCode: cfg.lessonCode,
      std: cfg.std,
      title: cfg.title,
      op: cfg.op,
      lead: cfg.lead,
      subtitle: cfg.subtitle,
      startCounts: cfg.startCounts,
      target: cfg.target,
      caps: cfg.caps || { h: 10, t: 40, o: 40 },
      harborSpec: cfg.harborSpec || null,
      gate: cfg.gate ? buildShuffledGate(cfg.gate[0], cfg.gate[1], cfg.gate[2]) : null
    };
  }

  function buildM2L01Waves(claim) {
    const std = 'math/MA.2.NSO.2.3';
    const lessonCode = 'M2-L01';
    const w1 = claim(() => {
      const t1 = randInt(2, 5), o1 = randInt(4, 8), t2 = randInt(1, Math.min(4, 8 - t1)), o2 = randInt(11 - o1, 9);
      const a = 10 * t1 + o1, b = 10 * t2 + o2, target = a + b, tensSum = 10 * (t1 + t2), onesSum = o1 + o2;
      const gate = [`HOW DOES REGROUPING ONES SOLVE ${a} + ${b}?`, `${tensSum} + ${onesSum} = ${target}`, [`${tensSum} + ${onesSum - 10} = ${target - 10}`, `${tensSum + 10} + ${onesSum} = ${target + 10}`, `${tensSum - 10} + ${onesSum} = ${target - 10}`]];
      return makeWave({
        wave: 1, level: 1, lessonCode, std, title: `${a} + ${b}`, op: 'add',
        lead: `${a} bags on wall — ADD ${b} more:`,
        subtitle: `${a} bags ALREADY on Seawall (${t1} Bundles + ${o1} Bags)! Airlift +${b} MORE from Truck Conveyor!`,
        startCounts: { h: 0, t: t1, o: o1 }, target, gate
      });
    }, true);

    const w2 = claim(() => {
      const sub = 10 * randInt(2, 7) + randInt(2, 8);
      return makeWave({
        wave: 2, level: 1, lessonCode, std, title: `100 - ${sub}`, op: 'sub',
        lead: `100 on wall — UNBUNDLE & REMOVE ${sub}:`,
        subtitle: `100-Pallet on wall! Drop [100] on UNBUNDLE PAD (→ ten 10s), drop 1 [10] (→ ten 1s), & return ${sub} to QUARRY!`,
        startCounts: { h: 1, t: 0, o: 0 }, target: 100 - sub, caps: { h: 1, t: 40, o: 40 }
      });
    });

    const w3 = claim(() => {
      const t1 = randInt(6, 9), o1 = randInt(1, 5), t2 = randInt(2, t1 - 2), o2 = randInt(o1 + 2, 9);
      const a = 10 * t1 + o1, b = 10 * t2 + o2, target = a - b;
      const dOpts = [`${a} + ${b} = ${a + b}`, `${10 * t2} + ${target} = ${10 * t2 + target}`, `${b} + ${target + 10} = ${a + 10}`];
      return makeWave({
        wave: 3, level: 1, lessonCode, std, title: `${a} - ${b}`, op: 'sub',
        lead: `${a} on wall — UNBUNDLE & REMOVE ${b}:`,
        subtitle: `${a} bags on wall (${t1} Bundles, ${o1} Bags)! Unbundle 1 [10] Bundle → 10 Bags, then return ${b} bags to QUARRY!`,
        startCounts: { h: 0, t: t1, o: o1 }, target,
        gate: [`WHICH ADDITION EQUATION CHECKS ${a} - ${b} = ${target}?`, `${b} + ${target} = ${a}`, dOpts]
      });
    });
    return [w1, w2, w3];
  }

  function buildM2L04Waves(claim) {
    const std = 'math/MA.2.AR.1.1';
    const lessonCode = 'M2-L04';
    const spots = ['South Steps', 'Lighthouse Pier', 'Boardwalk Dock', 'Dune Pier'];
    const piers = ['Pier B', 'Rescue Slip B', 'South Dock', 'Harbor Slip'];
    const noHund = { h: 0, t: 40, o: 40 };

    const w4 = claim(() => {
      const loc = spots[randInt(0, spots.length - 1)];
      if (Math.random() < 0.50) {
        const t1 = randInt(3, 5), o1 = randInt(3, 7);
        const t2 = randInt(2, 8 - t1), o2 = randInt(11 - o1, 9);
        const a = 10 * t1 + o1, b = 10 * t2 + o2, target = a + b;
        return makeWave({
          wave: 4, level: 2, lessonCode, std, title: `${a} + ${b} more`, op: 'add',
          lead: `North Pier needs ${b} MORE than ${loc} (${a}):`,
          subtitle: `Twin-Pier Compare: ${loc} has ${a} bags! North Pier starts at ${a} and needs +${b} MORE from the Harbor Supply Truck!`,
          startCounts: { h: 0, t: t1, o: o1 }, target, caps: noHund,
          harborSpec: { mode: 'compare', rel: 'more', eastName: loc.toUpperCase(), eastCount: a, diff: b },
          gate: [`NORTH PIER HAS ${b} MORE THAN ${loc.toUpperCase()} (${a}). EQUATION:`, `${a} + ${b} = ${target}`, [`${a} - ${b} = ${Math.abs(a - b)}`, `${10 * t1} + ${10 * t2} = ${10 * (t1 + t2)}`, `${a} + ${b} = ${target - 10}`]]
        });
      }
      const t1 = randInt(5, 6), o1 = randInt(1, 5), t2 = randInt(1, 2), o2 = randInt(o1 + 2, 8);
      const a = 10 * t1 + o1, b = 10 * t2 + o2, target = a - b;
      return makeWave({
        wave: 4, level: 2, lessonCode, std, title: `${a} - ${b} fewer`, op: 'sub',
        lead: `${loc} (${a}) has ${b} MORE than North Pier:`,
        subtitle: `Twin-Pier Compare: ${loc} (${a} bags) has ${b} MORE than North Pier! Unbundle & drop ${b} extra bags onto the Harbor Cargo Boat!`,
        startCounts: { h: 0, t: t1, o: o1 }, target, caps: noHund,
        harborSpec: { mode: 'compare', rel: 'fewer', eastName: loc.toUpperCase(), eastCount: a, diff: b },
        gate: [`${loc.toUpperCase()} HAS ${a} (${b} MORE THAN NORTH PIER). NORTH PIER =`, `${a} - ${b} = ${target}`, [`${a} + ${b} = ${a + b}`, `${10 * t1} - ${10 * t2} = ${10 * (t1 - t2)}`, `${a} - ${b} = ${target + 10}`]]
      });
    });

    const buildTwoStepWave = (wave, a, b, c, pier, gate) => {
      const s1 = a + b;
      const target = s1 - c;
      const lead = wave === 5 ? `Step 1: ${a} + ${b} on Pier → Step 2: ${c} to Boat` : `Step 1: ${a} + ${b} → Step 2: Unbundle & Load ${c}`;
      const verb = wave === 5 ? 'transfer' : 'unbundle & load';
      return makeWave({
        wave, level: 2, lessonCode, std, title: `${a} + ${b} - ${c}`, op: 'mix', lead,
        subtitle: `Live 2-Step Story: Add +${b} Truck bags to North Pier (${a} + ${b}), then ${verb} ${c} bags onto the Rescue Boat at ${pier}!`,
        startCounts: { h: 0, t: Math.floor(a / 10), o: a % 10 }, target, caps: noHund,
        harborSpec: { mode: 'twostep', eastName: pier.toUpperCase(), startA: a, addB: b, step1Total: s1, transferC: c },
        gate
      });
    };

    const w5 = claim(() => {
      const t1 = randInt(3, 5), o1 = randInt(4, 8), t2 = randInt(2, 8 - t1), o2 = randInt(11 - o1, 9);
      const a = 10 * t1 + o1, b = 10 * t2 + o2, s1 = a + b, c = 10 * randInt(1, 3), target = s1 - c;
      const pier = piers[randInt(0, piers.length - 1)];
      return buildTwoStepWave(5, a, b, c, pier, [`STEP 1 IS ${a} + ${b} = ${s1}. WHAT IS STEP 2?`, `${s1} - ${c} = ${target}`, [`${s1} + ${c} = ${s1 + c}`, `${s1 - 10} - ${c} = ${target - 10}`, `${a} + ${c} = ${a + c}`]]);
    });

    const w6 = claim(() => {
      const t1 = randInt(2, 4), o1 = randInt(4, 7), t2 = randInt(4, 8 - t1);
      const o2 = randInt(Math.max(11 - o1, 4), Math.min(9, 15 - o1));
      const a = 10 * t1 + o1, b = 10 * t2 + o2, s1 = a + b;
      const c = 10 * randInt(1, 2) + randInt(Math.max(6, (s1 % 10) + 2), 9);
      const pier = piers[randInt(0, piers.length - 1)];
      return buildTwoStepWave(6, a, b, c, pier, [`WHICH HARBOR STORY MATCHES ${a} + ${b} - ${c}?`, `${a} bags + ${b} Truck bags, ${c} loaded on Rescue Boat`, [`${b} bags minus ${a}, minus ${c}`, `${a} bags + ${b} bags + ${c} more`, `${a} bags minus ${c}, minus ${b}`]]);
    });
    return [w4, w5, w6];
  }

  function build3DigitAddWave(claim, wave, level, hMin, hMax, galeMode) {
    const h1 = randInt(hMin, hMax), t1 = randInt(5, 8), o1 = randInt(5, 9);
    const h2 = randInt(hMin, hMax), t2 = randInt(10 - t1, 7), o2 = randInt(11 - o1, 9);
    const a = 100 * h1 + 10 * t1 + o1, b = 100 * h2 + 10 * t2 + o2, target = a + b;
    const hSum = 100 * (h1 + h2), tSum = 10 * (t1 + t2), oSum = o1 + o2;
    return claim(() => makeWave({
      wave, level, lessonCode: 'M2-L05', std: 'math/MA.2.NSO.2.4', title: `${a} + ${b}`, op: 'add',
      lead: galeMode ? `Mega-Dam ${a} — ADD ${b} from Cargo Ships:` : `Mega-Dam ${a} — ADD ${b} (10s Auto-Bundle!):`,
      subtitle: galeMode
        ? `OUTER MEGA-DAM GALE: ${a} bags on Dam! Airlift +${b} from Sailing Cargo Ships (10 ones → [10], 10 tens → [100])!`
        : `Outer Harbor Mega-Dam: ${a} bags on Floodgates! Airlift +${b} from Sailing Cargo Ships & watch 10s auto-bundle!`,
      startCounts: { h: h1, t: t1, o: o1 }, target,
      gate: [
        galeMode ? `PLACE-VALUE SUM OF ${a} + ${b} (${hSum} + ${tSum} + ${oSum}):` : `ADD BY PLACE VALUE: ${hSum} + ${tSum} + ${oSum} = ?`,
        String(target),
        [String(target - 100), String(target - 10), String(target + 10)]
      ]
    }));
  }

  function buildM2L05Waves(claim) {
    const std = 'math/MA.2.NSO.2.4';
    const lessonCode = 'M2-L05';
    const w7 = build3DigitAddWave(claim, 7, 3, 1, 3, false);
    const w8 = claim(() => {
      const h1 = randInt(3, 6), t1 = randInt(0, 3), o1 = randInt(1, 4);
      const h2 = randInt(1, h1 - 2), t2 = randInt(t1 + 2, 7), o2 = randInt(o1 + 2, 9);
      const a = 100 * h1 + 10 * t1 + o1, b = 100 * h2 + 10 * t2 + o2;
      return makeWave({
        wave: 8, level: 3, lessonCode, std, title: `${a} - ${b}`, op: 'sub',
        lead: `Mega-Dam ${a} — UNBUNDLE & REMOVE ${b}:`,
        subtitle: `Outer Mega-Dam: ${a} bags on Floodgates! Unbundle [100] & [10] at Crane Barge, then drop ${b} into Offshore Crane Ship!`,
        startCounts: { h: h1, t: t1, o: o1 }, target: a - b
      });
    });
    const w9 = build3DigitAddWave(claim, 9, 4, 2, 4, true);
    const w10 = claim(() => {
      const h1 = randInt(4, 7), t1 = randInt(3, 6), o1 = randInt(1, 4);
      const h2 = randInt(1, h1 - 3), t2 = randInt(1, t1 - 1), o2 = randInt(o1 + 3, 9);
      const a = 100 * h1 + 10 * t1 + o1, b = 100 * h2 + 10 * t2 + o2, maxHund = (h1 - h2) - 1;
      return makeWave({
        wave: 10, level: 4, lessonCode, std, title: `${a} - ${b}`, op: 'sub',
        lead: `Mega-Dam ${a} — -${b} (MAX ${maxHund} Pallets):`,
        subtitle: `FINAL MEGA-DAM SURGE: ${a} bags! Drop ${b} into Offshore Crane Ship & Unbundle so <= ${maxHund} Pallets remain!`,
        startCounts: { h: h1, t: t1, o: o1 }, target: a - b, caps: { h: maxHund, t: 40, o: 40 }
      });
    });
    return [w7, w8, w9, w10];
  }

  const lessonSelect = document.getElementById('lessonSelect');
  const waveSelect = document.getElementById('waveSelect');

  function syncWaveAndLessonDropdowns() {
    if (waveSelect) waveSelect.value = String(waveIdx);
    if (lessonSelect) lessonSelect.value = waveIdx < 3 ? '0' : waveIdx < 6 ? '3' : '6';
  }

  function populateWaveDropdown() {
    if (!waveSelect) return;
    clearDomNode(waveSelect);
    WAVES.forEach((w, idx) => {
      waveSelect.appendChild(makeDomEl('option', {
        value: idx,
        text: `W${w.wave} (${w.lessonCode}): ${w.title}`
      }));
    });
    syncWaveAndLessonDropdowns();
  }

  function makeBossVolley(lessonCode, std, prompt, correctOpt, distractors) {
    return { lessonCode, std, ...buildShuffledGate(prompt, correctOpt, distractors) };
  }

  function buildM2L01BossVolleys() {
    const std = 'math/MA.2.NSO.2.3', lc = 'M2-L01';
    const t1 = randInt(2, 5), o1 = randInt(4, 8), t2 = randInt(1, 8 - t1), o2 = randInt(11 - o1, 9);
    const a1 = 10 * t1 + o1, b1 = 10 * t2 + o2, s1 = a1 + b1;
    const sub2 = 10 * randInt(2, 7) + randInt(2, 8), d2 = 100 - sub2;
    const st1 = randInt(6, 9), so1 = randInt(1, 5), st2 = randInt(2, st1 - 2), so2 = randInt(so1 + 2, 9);
    const a3 = 10 * st1 + so1, b3 = 10 * st2 + so2, d3 = a3 - b3;
    const ct1 = randInt(5, 8), co1 = randInt(2, 5), ct2 = randInt(2, ct1 - 2), co2 = randInt(co1 + 2, 9);
    const a4 = 10 * ct1 + co1, b4 = 10 * ct2 + co2, d4 = a4 - b4;
    return [
      makeBossVolley(lc, std, `HARBOR BEACON 1/4: ${a1} + ${b1} = ?`, String(s1), [String(s1 - 10), String(s1 + 10), String(s1 - 1)]),
      makeBossVolley(lc, std, `HARBOR BEACON 2/4: 100 - ${sub2} = ?`, String(d2), [String(d2 + 10), String(d2 - 10), String(d2 + 2)]),
      makeBossVolley(lc, std, `HARBOR BEACON 3/4: ${a3} - ${b3} = ?`, String(d3), [String(10 * (st1 - st2) + (so2 - so1)), String(d3 + 10), String(d3 - 10)]),
      makeBossVolley(lc, std, `BEACON 4/4: WHICH ADDITION CHECKS ${a4} - ${b4} = ${d4}?`, `${b4} + ${d4} = ${a4}`, [`${a4} + ${b4} = ${a4 + b4}`, `${10 * ct2} + ${d4} = ${10 * ct2 + d4}`, `${b4} + ${d4 + 10} = ${a4 + 10}`])
    ];
  }

  function buildM2L04BossVolleys() {
    const std = 'math/MA.2.AR.1.1', lc = 'M2-L04';
    const a1 = 10 * randInt(5, 6) + randInt(2, 5), b1 = 10 * randInt(1, 2) + randInt(6, 8), d1 = a1 - b1;
    const tot2 = 10 * randInt(6, 8) + randInt(2, 5), b2 = 10 * randInt(2, 3) + randInt(6, 8), d2 = tot2 - b2;
    const t3 = randInt(3, 4), o3 = randInt(5, 8), b3 = 10 * randInt(3, 8 - t3) + randInt(11 - o3, 9);
    const a3 = 10 * t3 + o3, c3 = randInt(14, 24), d3 = a3 + b3 - c3;
    const a4 = 10 * randInt(2, 4) + randInt(4, 7), b4 = 10 * randInt(3, 4) + randInt(5, 8), c4 = randInt(12, 22);
    return [
      makeBossVolley(lc, std, `PIER A HAS ${a1} BAGS (${b1} MORE THAN PIER B). PIER B = ?`, String(d1), [String(a1 + b1), String(d1 + 10), String(d1 - 10)]),
      makeBossVolley(lc, std, `START UNKNOWN: ? + ${b2} MORE BAGS = ${tot2} BAGS`, String(d2), [String(d2 + 10), String(d2 - 10), String(b2)]),
      makeBossVolley(lc, std, `2-STEP: ${a3} BAGS + ${b3} BAGS, THEN ${c3} MOVED = ?`, String(d3), [String(a3 + b3), String(d3 + 10), String(d3 - 10)]),
      makeBossVolley(lc, std, `EQUATION FOR: ${a4} BAGS, +${b4} NOON, ${c4} MOVED?`, `${a4} + ${b4} - ${c4}`, [`${a4} - ${b4} - ${c4}`, `${a4} + ${b4} + ${c4}`, `${b4} - ${a4} - ${c4}`])
    ];
  }

  function buildM2L05BossVolleys() {
    const std = 'math/MA.2.NSO.2.4', lc = 'M2-L05';
    const h1 = randInt(2, 4), t1 = randInt(5, 8), o1 = randInt(5, 9);
    const a1 = 100 * h1 + 10 * t1 + o1, b1 = 100 * randInt(1, 3) + 10 * randInt(10 - t1, 7) + randInt(11 - o1, 9), s1 = a1 + b1;
    const sh1 = randInt(4, 6), st1 = randInt(1, 3), so1 = randInt(1, 4);
    const a2 = 100 * sh1 + 10 * st1 + so1, b2 = 100 * randInt(1, sh1 - 2) + 10 * randInt(st1 + 2, 7) + randInt(so1 + 2, 9), d2 = a2 - b2;
    const zh1 = randInt(4, 7), zo1 = randInt(2, 6), a3 = 100 * zh1 + zo1;
    const b3 = 100 * randInt(1, zh1 - 2) + 10 * randInt(3, 7) + randInt(zo1 + 2, 9), d3 = a3 - b3;
    const uh = randInt(3, 8), uo = randInt(2, 7), uNum = 100 * uh + uo;
    return [
      makeBossVolley(lc, std, `HARBOR BEACON 1/4: ${a1} + ${b1} = ?`, String(s1), [String(s1 - 100), String(s1 - 10), String(s1 + 10)]),
      makeBossVolley(lc, std, `HARBOR BEACON 2/4: ${a2} - ${b2} = ?`, String(d2), [String(d2 + 100), String(d2 + 10), String(d2 - 10)]),
      makeBossVolley(lc, std, `ACROSS ZERO TENS: ${a3} - ${b3} = ?`, String(d3), [String(d3 + 10), String(d3 + 100), String(d3 - 10)]),
      makeBossVolley(lc, std, `UNBUNDLE 1 TEN FROM ${uNum} (${10 * uh} TENS, ${uo} ONES):`, `${100 * (uh - 1)} + 90 + ${10 + uo}`, [`${100 * uh} + 90 + ${10 + uo}`, `${100 * (uh - 1)} + 100 + ${10 + uo}`, `${100 * (uh - 1)} + 80 + ${uo}`])
    ];
  }

  function generateFreshDroneWaves() {
    const usedTitles = new Set();
    const claim = (fn, avoidPrevW1 = false) => {
      let item = fn();
      for (let tries = 0; tries < 40; tries++) {
        const matchesOperand = new RegExp(`\\b${item.target}\\b`).test(item.title);
        if (!matchesOperand && !usedTitles.has(item.title) && (!avoidPrevW1 || item.title !== prevWave1Title)) break;
        item = fn();
      }
      usedTitles.add(item.title);
      return item;
    };
    const nextWaves = [
      ...buildM2L01Waves(claim),
      ...buildM2L04Waves(claim),
      ...buildM2L05Waves(claim)
    ];
    prevWave1Title = nextWaves[0].title;
    WAVES.splice(0, WAVES.length, ...nextWaves);
    BOSS_VOLLEYS[0] = buildM2L01BossVolleys();
    BOSS_VOLLEYS[1] = buildM2L04BossVolleys();
    BOSS_VOLLEYS[2] = buildM2L05BossVolleys();
    populateWaveDropdown();
  }

  // Bird's-eye coastal boardwalk (north/top), sandy beach (mid), and shoreline seawall trench (south/bottom)
  const DECK = { x: 36, y: 104, w: 1208, h: 572 };
  const BELT1_Y = 168;
  const BELT2_Y = 258;
  const BELT_HALF_H = 25;
  const CONVEYOR_START_X = 272;
  const CONVEYOR_END_X = 1134;
  const PRISM = { x: 640, y: 368, r: 52 };
  const LAUNCH_BTN = { x: 128, y: 374, r: 52 };
  const RECYCLER = { x: 1158, y: 444, r: 50 };
  const stationFx = { unbundleAnimT: 0, dumpBounceT: 0 };
  const FORGE_BAYS = {
    h: { x: 212, y: 454, w: 282, h: 196, label: '100-PALLET LEVEE (100)', val: 100 },
    t: { x: 508, y: 454, w: 282, h: 196, label: '10-BUNDLE LEVEE (10)', val: 10 },
    o: { x: 804, y: 454, w: 266, h: 196, label: '1-SANDBAG LEVEE (1)', val: 1 }
  };
  const HARBOR_PIER_BAYS = {
    t: { x: 214, y: 454, w: 254, h: 196, label: 'NORTH PIER · 10s DECK', val: 10 },
    o: { x: 476, y: 454, w: 254, h: 196, label: 'NORTH PIER · 1s DECK', val: 1 }
  };
  const HARBOR_EAST_PIER = { x: 774, y: 454, w: 298, h: 196 };
  const harborStory = {
    active: false,
    mode: 'none',
    stage: 1,
    boatY: 770,
    boatTargetY: 470,
    boatDockFlash: 0,
    boatTens: 0,
    boatOnes: 0
  };

  const FREIGHTER_W = 336;
  const FREIGHTER_H = 95;
  const FREIGHTER_PAD_RATIOS = [-0.1056, 0.0611, 0.2181];
  const megaDam = {
    active: false,
    ships: [],
    gustLanes: [],
    gustCd: 4.6,
    bundleFlashT: 0,
    palletFlashT: 0
  };

  function isHarborPiersWave(w = WAVES[waveIdx]) {
    return Boolean(w && w.lessonCode === 'M2-L04');
  }

  function isMegaDamWave(w = WAVES[waveIdx]) {
    return Boolean(w && w.lessonCode === 'M2-L05');
  }

  function getActiveForgeBays(w = WAVES[waveIdx]) {
    return isHarborPiersWave(w) ? HARBOR_PIER_BAYS : FORGE_BAYS;
  }

  function isInsideRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  const DRONE_BOUNDS = { minX: 84, maxX: W - 84, minY: 124, maxY: 642 };

  let calmMode = false;
  let calmInGate = false;
  let calmInBoss = false;
  let calmBossLessonIdx = 0;
  let calmBossIdx = 0;
  let phase = 'title';
  let waveIdx = 0;
  let score = 0;
  let combo = 0;
  let shields = 3;
  let stormTimer = 65;
  let attemptNum = 0;
  let shakeTime = 0;
  let worldClock = 0;

  const drone = {
    x: 640,
    y: 368,
    vx: 0,
    vy: 0,
    targetX: 640,
    targetY: 368,
    usingPointer: false,
    pitch: 0,
    roll: 0,
    bankX: 0,
    bankY: 0,
    rotorSpin: 0,
    swoopT: 0,
    beamPulse: 0,
    stunTimer: 0,
    tumbleTimer: 0,
    tumbleAngle: 0,
    tumbleSpinVel: 0,
    knockVx: 0,
    knockVy: 0,
    bumpInvuln: 0,
    evadeTimer: 0,
    evadeCd: 0,
    evadeVx: 0,
    evadeVy: 0,
    evadeSpinDir: 1,
    evadeTrail: [],
    held: null
  };

  let counts = { h: 0, t: 0, o: 0 };
  let beltItems = [];
  let airDrops = [];
  let hazards = [];
  let particles = [];
  let floatTexts = [];
  let laserBeams = [];
  let rainSplashes = [];
  let lostPackages = [];

  const SURGE_BOUNDS = { minX: 165, maxX: 1115, minY: 148, maxY: 585 };
  const SURGE_BUMP_R = 68;

  const MAX_ARCADE_BOSS_SHIELDS = 10;
  const LESSON_BOSS_META = [
    { lessonCode: 'M2-L01', std: 'math/MA.2.NSO.2.3', bossName: 'SUPER SURGE MK I', title: 'Add & Sub Within 100', maxHp: 200, barHp: 40, finalWaveIdx: 2, nextWaveIdx: 3, nextLabel: 'M2-L04 (⚓ HARBOR TWIN-PIERS & RESCUE BOAT)' },
    { lessonCode: 'M2-L04', std: 'math/MA.2.AR.1.1', bossName: 'SUPER SURGE MK II', title: '1- & 2-Step Stories', maxHp: 275, barHp: 55, finalWaveIdx: 5, nextWaveIdx: 6, nextLabel: 'M2-L05 (🌊 OUTER HARBOR MEGA-DAM & CARGO SHIPS)' },
    { lessonCode: 'M2-L05', std: 'math/MA.2.NSO.2.4', bossName: 'SUPER SURGE MK III', title: '3-Digit Within 1,000', maxHp: 350, barHp: 70, finalWaveIdx: 9, nextWaveIdx: -1, nextLabel: '' }
  ];
  const BOSS_RING_PADS = [
    { x: 285, y: 520 },
    { x: 640, y: 542 },
    { x: 995, y: 520 }
  ];
  const BOSS_TURBINE_PADS = [
    { x: 195, y: 230, label: 'NW' },
    { x: 1085, y: 230, label: 'NE' },
    { x: 205, y: 562, label: 'SW' },
    { x: 1075, y: 562, label: 'SE' }
  ];
  const bossFight = {
    active: false,
    lessonIdx: 0,
    subPhase: 'math',
    volleyIdx: 0,
    beaconsLit: 0,
    litPadIdx: -1,
    wrongPadIdx: -1,
    padFlashT: 0,
    shockR: 0,
    hp: 200,
    maxHp: 200,
    displayHp: 200,
    barHp: 40,
    hitFlash: 0,
    moveTimer: 0,
    shields: 5,
    maxShields: 5,
    freezeTimer: 0,
    fireCd: 0,
    solarSplitCd: 0,
    tripleTimer: 0,
    starTimer: 3.2,
    barStarsMask: 0,
    turbineChargeCd: 2.2,
    maxTurbineCd: 4.2,
    pulseCd: 0,
    pulseRingR: 0,
    pulseRingX: 0,
    pulseRingY: 0,
    sunAuraT: 0,
    atkTimer: 1.15,
    atkStep: 0,
    chargedTurbineIdx: 0,
    koTimer: 0,
    koPopTimer: 0,
    eddies: [],
    squallLanes: [],
    sunOrbs: [],
    solarBolts: [],
    rewardedLessons: new Set()
  };
  let pointerDown = false;

  function lessonIdxForWave(idx) {
    return idx < 3 ? 0 : idx < 6 ? 1 : 2;
  }

  function isLessonFinalWave(idx) {
    return idx === 2 || idx === 5 || idx === 9;
  }

  const boss = {
    x: 1060,
    y: 165,
    vx: -78,
    vy: 84,
    wayX: 960,
    wayY: 310,
    wayTimer: 2.2,
    rainSplashCd: 0,
    dropCooldown: 4.2,
    mood: 'idle',
    hitTimer: 0,
    spinAngle: 0,
    innerSpinAngle: 0
  };
  const hqComms = { lastKey: '', popTimer: 0, talkTimer: 0, cheerTimer: 0 };
  const dash = {
    speed: 88, prompt: '', lanes: [], ans: 0, targets: [], spawnGrace: 0,
    solved: false, litIdx: -1, wrongIdx: -1, clearTimer: 0, glowPulse: 0,
    shockX: 0, shockY: 0, shockR: 0
  };
  const keys = {};
  const graderHistory = [];

  function logGrade(payload) {
    graderHistory.unshift({ timestamp: new Date().toISOString(), ...payload });
    const logEl = document.getElementById('graderLog');
    if (logEl) logEl.textContent = JSON.stringify(graderHistory.slice(0, 10), null, 2);
  }

  function spawnParticles(x, y, color, n = 16, spd = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.85) * spd;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: 3 + Math.random() * 5,
        color,
        life: 0.42 + Math.random() * 0.34,
        maxLife: 0.76
      });
    }
  }

  function addFloatText(x, y, text, color = '#FDE047', size = 21) {
    floatTexts.push({ x, y, vy: -58, text, color, size, life: 1.15, maxLife: 1.15 });
  }

  function populateMegaDamCargoShips() {
    megaDam.ships = [
      { lane: 1, x: 320, y: 162, vx: 78, dir: 1, slots: [100, 100, 10] },
      { lane: 1, x: 1080, y: 162, vx: 78, dir: 1, slots: [100, 10, 100] },
      { lane: 2, x: 960, y: 254, vx: -86, dir: -1, slots: [10, 1, 1] },
      { lane: 2, x: 200, y: 254, vx: -86, dir: -1, slots: [1, 10, 1] }
    ];
    megaDam.ships.forEach((sh, sIdx) => {
      sh.slots.forEach((kind, padIdx) => {
        const padDx = sh.dir * FREIGHTER_PAD_RATIOS[padIdx] * FREIGHTER_W;
        beltItems.push({
          belt: sh.lane,
          shipIdx: sIdx,
          padIdx,
          padDx,
          x: sh.x + padDx,
          y: sh.y,
          vx: sh.vx,
          kind,
          reloadT: 0,
          bob: sIdx * 1.4
        });
      });
    });
  }

  function populateInitialBelts() {
    beltItems = [];
    const w = WAVES[waveIdx];
    if (isMegaDamWave(w)) {
      populateMegaDamCargoShips();
      return;
    }
    const harbor = isHarborPiersWave(w);
    for (let i = 0; i < 6; i++) {
      const kind = harbor ? (i % 3 === 2 ? 1 : 10) : (i % 2 === 0 ? 100 : 10);
      beltItems.push({ belt: 1, x: CONVEYOR_START_X + 24 + i * 140, y: BELT1_Y, vx: 86, kind, bob: Math.random() * 6 });
    }
    for (let i = 0; i < 7; i++) {
      const kind = i % 3 === 0 ? 10 : 1;
      beltItems.push({ belt: 2, x: CONVEYOR_START_X + 32 + i * 122, y: BELT2_Y, vx: -98, kind, bob: Math.random() * 6 });
    }
    if (w.level >= 2) {
      beltItems.push({ belt: 2, x: 960, y: BELT2_Y, vx: -98, kind: 'eddy', bob: 0 });
    }
  }

  function resetHarborStoryForWave(w) {
    const hs = w && w.harborSpec;
    harborStory.active = Boolean(hs);
    harborStory.mode = hs ? hs.mode : 'none';
    harborStory.stage = 1;
    harborStory.boatY = 770;
    harborStory.boatTargetY = 470;
    harborStory.boatDockFlash = 0;
    harborStory.boatTens = 0;
    harborStory.boatOnes = 0;
    megaDam.active = isMegaDamWave(w);
    megaDam.ships = [];
    megaDam.gustLanes = [];
    megaDam.gustCd = 4.6;
    megaDam.bundleFlashT = 0;
    megaDam.palletFlashT = 0;
  }

  function startWave(idx) {
    waveIdx = Math.max(0, Math.min(WAVES.length - 1, idx));
    syncWaveAndLessonDropdowns();
    const w = WAVES[waveIdx];
    const sc = w.startCounts || { h: 0, t: 0, o: 0 };
    counts = { h: sc.h, t: sc.t, o: sc.o };
    resetHarborStoryForWave(w);
    shields = 3;
    stormTimer = 65;
    attemptNum = 0;
    calmInGate = false;
    drone.held = null;
    drone.vx = 0;
    drone.vy = 0;
    drone.pitch = 0;
    drone.roll = 0;
    drone.bankX = 0;
    drone.bankY = 0;
    drone.swoopT = 0;
    drone.beamPulse = 0;
    drone.stunTimer = 0;
    drone.tumbleTimer = 0;
    drone.tumbleAngle = 0;
    drone.tumbleSpinVel = 0;
    drone.knockVx = 0;
    drone.knockVy = 0;
    drone.bumpInvuln = 0;
    drone.evadeTimer = 0;
    drone.evadeCd = 0;
    drone.evadeVx = 0;
    drone.evadeVy = 0;
    drone.evadeTrail = [];
    airDrops = [];
    hazards = [];
    laserBeams = [];
    rainSplashes = [];
    lostPackages = [];
    boss.x = drone.x < 820 ? 1060 : 250;
    boss.y = 165;
    boss.vx = drone.x < 820 ? -78 : 78;
    boss.vy = 84;
    boss.wayX = drone.x < 820 ? 940 : 360;
    boss.wayY = 320;
    boss.wayTimer = 2.2;
    boss.mood = 'idle';
    boss.dropCooldown = 4.4;
    bossFight.active = false;
    calmInBoss = false;
    phase = 'forge';
    populateInitialBelts();
    if (isHarborPiersWave(w)) {
      addFloatText(W / 2, 234, w.harborSpec.mode === 'twostep'
        ? '⚓ HARBOR TWIN-PIERS: COMPLETE STEP 1 ON NORTH PIER TO SUMMON THE RESCUE BOAT!'
        : `⚓ HARBOR TWIN-PIERS: COMPARE NORTH PIER SIDE-BY-SIDE WITH ${w.harborSpec.eastName}!`, '#67E8F9', 21);
    } else if (isMegaDamWave(w)) {
      addFloatText(W / 2, 318, w.op === 'add'
        ? '🌊 OUTER HARBOR MEGA-DAM: AIRLIFT FROM SAILING CARGO SHIPS — 10s AUTO-BUNDLE!'
        : '🌊 OUTER HARBOR MEGA-DAM: UNBUNDLE AT CRANE BARGE & DROP SUBTRACTED LOADS ON CRANE SHIP!', '#67E8F9', 20);
    }
    syncCalmUi();
  }
  window.startWave = startWave;

  function spawnBossTripleStarPowerup() {
    for (let tries = 0; tries < 10; tries++) {
      const ox = 250 + Math.random() * 780;
      const oy = 250 + Math.random() * 290;
      if (Math.hypot(ox - drone.x, oy - drone.y) > 150 && Math.hypot(ox - boss.x, oy - boss.y) > 130) {
        const ang = Math.random() * Math.PI * 2;
        bossFight.sunOrbs.push({ x: ox, y: oy, vx: Math.cos(ang) * 72, vy: Math.sin(ang) * 62, isStar: true, pulse: Math.random() * 6 });
        return;
      }
    }
    bossFight.sunOrbs.push({ x: drone.x < 640 ? 920 : 360, y: 470, vx: 64, vy: -52, isStar: true, pulse: 0 });
  }

  function enterBossArcadeStage(isReset = false) {
    const meta = LESSON_BOSS_META[bossFight.lessonIdx];
    pointerDown = false;
    bossFight.subPhase = 'arcade';
    bossFight.beaconsLit = 4;
    bossFight.litPadIdx = -1;
    bossFight.wrongPadIdx = -1;
    bossFight.eddies = [];
    bossFight.squallLanes = [];
    bossFight.sunOrbs = [];
    bossFight.solarBolts = [];
    bossFight.hp = meta.maxHp;
    bossFight.maxHp = meta.maxHp;
    bossFight.displayHp = meta.maxHp;
    bossFight.barHp = meta.barHp;
    bossFight.hitFlash = 0;
    bossFight.moveTimer = 0;
    bossFight.maxShields = MAX_ARCADE_BOSS_SHIELDS;
    bossFight.shields = MAX_ARCADE_BOSS_SHIELDS;
    bossFight.freezeTimer = 0;
    bossFight.fireCd = 0;
    bossFight.solarSplitCd = 0;
    bossFight.tripleTimer = 0;
    bossFight.starTimer = 3.4;
    bossFight.barStarsMask = 0;
    bossFight.turbineChargeCd = 2.4;
    bossFight.atkTimer = 1.15;
    bossFight.atkStep = 0;
    bossFight.chargedTurbineIdx = 0;
    bossFight.sunAuraT = 0;
    boss.x = 640;
    boss.y = 236;
    drone.x = 640;
    drone.y = 495;
    drone.targetX = 640;
    drone.targetY = 495;
    drone.vx = 0;
    drone.vy = 0;
    drone.tumbleTimer = 0;
    drone.stunTimer = 0;
    drone.bumpInvuln = 1.2;
    if (isReset) {
      sfxHurricaneThrow();
      spawnParticles(boss.x, boss.y, '#67E8F9', 42, 360);
      addFloatText(W / 2, 214, '⚡ ALL SHIELDS LOST — ARCADE BOSS RESET TO ×5 BARS!', '#67E8F9', 25);
    } else {
      sfxWinWave();
      spawnParticles(boss.x, boss.y, '#FEF08A', 42, 340);
      addFloatText(W / 2, 214, `🎮 5-BAR ARCADE BOSS: HOLD [CLICK / SPACE] TO BLAST ${meta.bossName}!`, '#FEF08A', 24);
    }
  }

  function startLessonBossBattle(lIdx, arcadeOnly = false) {
    const cleanIdx = Math.max(0, Math.min(2, lIdx));
    const meta = LESSON_BOSS_META[cleanIdx];
    waveIdx = meta.finalWaveIdx;
    syncWaveAndLessonDropdowns();
    calmInGate = false;
    calmInBoss = false;
    airDrops = [];
    hazards = [];
    laserBeams = [];
    lostPackages = [];
    drone.held = null;
    drone.x = 640;
    drone.y = 435;
    drone.targetX = 640;
    drone.targetY = 435;
    drone.vx = 0;
    drone.vy = 0;
    drone.tumbleTimer = 0;
    drone.stunTimer = 0;
    drone.bumpInvuln = 1.0;
    drone.evadeTimer = 0;
    drone.evadeCd = 0;
    drone.evadeVx = 0;
    drone.evadeVy = 0;
    drone.evadeTrail = [];
    boss.x = 640;
    boss.y = 228;
    boss.vx = 110;
    boss.vy = 0;
    boss.mood = 'idle';
    bossFight.active = true;
    bossFight.lessonIdx = cleanIdx;
    bossFight.volleyIdx = 0;
    bossFight.beaconsLit = 0;
    bossFight.litPadIdx = -1;
    bossFight.wrongPadIdx = -1;
    bossFight.padFlashT = 0;
    bossFight.shockR = 0;
    bossFight.pulseCd = 0;
    bossFight.pulseRingR = 0;
    bossFight.koTimer = 0;
    bossFight.eddies = [];
    bossFight.squallLanes = [];
    bossFight.sunOrbs = [];
    bossFight.solarBolts = [];
    bossFight.freezeTimer = 0;
    bossFight.fireCd = 0;
    bossFight.solarSplitCd = 0;
    bossFight.tripleTimer = 0;
    bossFight.hitFlash = 0;
    bossFight.maxShields = 5;
    bossFight.shields = 5;
    bossFight.hp = meta.maxHp;
    bossFight.maxHp = meta.maxHp;
    bossFight.displayHp = meta.maxHp;
    bossFight.barHp = meta.barHp;
    phase = 'boss';
    if (arcadeOnly) {
      enterBossArcadeStage(false);
    } else {
      bossFight.subPhase = 'math';
      bossFight.atkTimer = 1.8;
      sfxComms();
      addFloatText(W / 2, 238, `⚡ ${meta.lessonCode} BOSS STAGE 1: LOCK 4 GOLDEN HARBOR BEACONS!`, '#FDE047', 26);
    }
    syncCalmUi();
  }

  window.startDroneMathBoss = function () {
    ensureAudio();
    const lIdx = lessonIdxForWave(waveIdx);
    if (calmMode) {
      waveIdx = LESSON_BOSS_META[lIdx].finalWaveIdx;
      syncWaveAndLessonDropdowns();
      calmInGate = false;
      calmInBoss = true;
      calmBossLessonIdx = lIdx;
      calmBossIdx = 0;
      syncCalmUi();
      return;
    }
    startLessonBossBattle(lIdx, false);
  };

  window.startDroneArcadeBoss = function () {
    ensureAudio();
    const lIdx = lessonIdxForWave(waveIdx);
    if (calmMode) window.toggleCalmMode();
    startLessonBossBattle(lIdx, true);
  };

  function rollNewDroneNumbers(startIdx) {
    const defaultStart = (phase === 'title' || phase === 'victory')
      ? 0
      : (waveIdx < 3 ? 0 : waveIdx < 6 ? 3 : 6);
    const nextIdx = typeof startIdx === 'number' ? startIdx : defaultStart;
    bossFight.rewardedLessons.clear();
    generateFreshDroneWaves();
    score = 0;
    combo = 0;
    startWave(nextIdx);
    sfxComms();
    const w = WAVES[waveIdx];
    addFloatText(W / 2, 236, `🎲 ${w.lessonCode}: FRESH QUESTIONS ROLLED!`, '#6EE7B7', 25);
    const msgEl = document.getElementById('calmMsg');
    if (msgEl) msgEl.textContent = `Leo @ HQ: Fresh ${w.lessonCode} (${w.std.replace('math/', '')}) questions rolled!`;
  }
  window.rollNewDroneNumbers = rollNewDroneNumbers;

  function isBlockCaged(kind) {
    const w = WAVES[waveIdx];
    if (kind === 100 && counts.h >= w.caps.h) return true;
    if (kind === 10 && counts.t >= w.caps.t) return true;
    return false;
  }

  function findHoveredBeltItem(px, py, maxR = 54) {
    let best = null;
    let bestIdx = -1;
    let bestD = maxR;
    const minGrabX = isMegaDamWave() ? 52 : CONVEYOR_START_X - 8;
    const maxGrabX = isMegaDamWave() ? W - 52 : CONVEYOR_END_X + 16;
    for (let i = 0; i < beltItems.length; i++) {
      const b = beltItems[i];
      if (b.reloadT && b.reloadT > 0) continue;
      if (b.x < minGrabX || b.x > maxGrabX) continue;
      const d = Math.hypot(px - b.x, py - b.y);
      if (d < bestD) {
        bestD = d;
        best = b;
        bestIdx = i;
      }
    }
    return best ? { item: best, idx: bestIdx, dist: bestD } : null;
  }

  function getRequiredBayKey(kind) {
    return kind === 100 ? 'h' : kind === 10 ? 't' : 'o';
  }

  function getShortBayName(key) {
    if (isHarborPiersWave()) {
      return key === 't' ? 'NORTH PIER 10s DECK' : key === 'o' ? 'NORTH PIER 1s DECK' : 'NORTH PIER';
    }
    if (isMegaDamWave()) {
      return key === 'h' ? 'GATE 1 (100s DAM)' : key === 't' ? 'GATE 2 (10s DAM)' : 'GATE 3 (1s DAM)';
    }
    return key === 'h' ? '100-PALLET LEVEE' : key === 't' ? '10-BUNDLE LEVEE' : '1-SANDBAG LEVEE';
  }

  function findHoveredForgeBay(px, py) {
    for (const [key, bay] of Object.entries(getActiveForgeBays())) {
      if (px >= bay.x && px <= bay.x + bay.w && py >= bay.y && py <= bay.y + bay.h) {
        return { key, bay };
      }
    }
    return null;
  }

  function spawnSplitAirDrops(sourceX, sourceY, childKind, targetBayKey) {
    const activeBays = getActiveForgeBays();
    const bay = activeBays[targetBayKey] || FORGE_BAYS[targetBayKey];
    for (let i = 0; i < 10; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const destX = bay.x + 48 + col * ((bay.w - 96) / 4);
      const destY = bay.y + 78 + row * 56;
      airDrops.push({
        kind: childKind,
        startX: sourceX,
        startY: sourceY,
        x: sourceX,
        y: sourceY,
        destX,
        destY,
        t: 0,
        dur: 0.34 + i * 0.022,
        targetBay: targetBayKey
      });
    }
  }

  function triggerSplitBeam(sourceX, sourceY, kind) {
    if (kind !== 100 && kind !== 10) return false;
    const w = WAVES[waveIdx];
    const isHundred = kind === 100;
    const destKey = isHundred ? 't' : 'o';
    const destLabel = isHundred ? 'Tens' : 'Ones';
    if (counts[destKey] + 10 > w.caps[destKey]) {
      addFloatText(sourceX, sourceY - 22, `${destLabel} Pad (${w.caps[destKey]}) Full!`, '#FCA5A5', 20);
      sfxFizz();
      return false;
    }
    sfxSplit();
    stationFx.unbundleAnimT = 0.85;
    laserBeams.push({ x1: PRISM.x, y1: PRISM.y, x2: sourceX, y2: sourceY, life: 0.32 });
    spawnParticles(sourceX, sourceY, isHundred ? '#F59E0B' : '#38BDF8', isHundred ? 26 : 22, isHundred ? 260 : 240);
    addFloatText(sourceX, sourceY - 26, isHundred ? 'UNBUNDLED! 100-PALLET -> 10 BUNDLES!' : 'UNBUNDLED! 10-BUNDLE -> 10 SANDBAGS!', isHundred ? '#FDE047' : '#67E8F9', 22);
    spawnSplitAirDrops(sourceX, sourceY, isHundred ? 10 : 1, destKey);
    score += isHundred ? 30 : 25;
    return true;
  }

  function tryDropOnHarborEastPier(item, dx, dy) {
    if (!harborStory.active || !isInsideRect(dx, dy, HARBOR_EAST_PIER)) return false;
    const hs = WAVES[waveIdx].harborSpec;
    if (harborStory.mode === 'compare') {
      playTone(330, 210, 0.10, 'sine', 0.11);
      addFloatText(dx, dy - 26, `${hs.eastName} (${hs.eastCount} bags) is the reference pier — drop on NORTH PIER!`, '#FDE047', 18);
      return true;
    }
    if (harborStory.stage === 1) {
      playTone(330, 210, 0.10, 'sine', 0.11);
      addFloatText(dx, dy - 26, `Finish STEP 1 on NORTH PIER (${hs.startA} + ${hs.addB}) first to summon the Rescue Boat!`, '#FDE047', 18);
      return true;
    }
    if (item.kind !== 10 && item.kind !== 1) {
      sfxFizz();
      addFloatText(dx, dy - 26, 'Rescue Boat takes [10] Bundles & [1] Sandbags!', '#FCA5A5', 18);
      return true;
    }
    drone.held = null;
    drone.swoopT = 0.28;
    drone.beamPulse = 0.34;
    airDrops.push({
      kind: item.kind,
      startX: dx,
      startY: dy,
      x: dx,
      y: dy,
      destX: Math.max(HARBOR_EAST_PIER.x + 86, Math.min(HARBOR_EAST_PIER.x + HARBOR_EAST_PIER.w - 86, dx)),
      destY: Math.max(552, Math.min(614, dy)),
      t: 0,
      dur: 0.16,
      targetBay: 'boat'
    });
    sfxDrop(item.kind);
    return true;
  }

  function tryGrabFromHarborRescueBoat(dx, dy) {
    if (!harborStory.active || harborStory.mode !== 'twostep' || harborStory.stage !== 2) return false;
    if (!isInsideRect(dx, dy, HARBOR_EAST_PIER)) return false;
    if (harborStory.boatTens <= 0 && harborStory.boatOnes <= 0) return false;
    const pickKind = (dx < HARBOR_EAST_PIER.x + HARBOR_EAST_PIER.w * 0.5 && harborStory.boatTens > 0)
      ? 10
      : (harborStory.boatOnes > 0 ? 1 : 10);
    if (pickKind === 10) harborStory.boatTens -= 1;
    else harborStory.boatOnes -= 1;
    drone.held = { kind: pickKind };
    drone.swoopT = 0.30;
    drone.beamPulse = 0.35;
    sfxGrab();
    addFloatText(dx, dy - 18, `Airlifted [${pickKind}] off Rescue Boat`, '#BAE6FD', 18);
    return true;
  }

  function dropHeldBlockAtDrone() {
    if (!drone.held) return;
    const item = drone.held;
    const dx = drone.x;
    const dy = drone.y;
    const requiredKey = getRequiredBayKey(item.kind);
    const reqName = getShortBayName(requiredKey);

    if (Math.hypot(dx - RECYCLER.x, dy - RECYCLER.y) <= RECYCLER.r + 34) {
      drone.held = null;
      drone.swoopT = 0.28;
      stationFx.dumpBounceT = 0.45;
      spawnParticles(RECYCLER.x, RECYCLER.y, '#FDE68A', 16, 175);
      spawnParticles(RECYCLER.x, RECYCLER.y, '#D97706', 10, 140);
      const dropMsg = isHarborPiersWave()
        ? `Loaded ${item.kind} onto Harbor Cargo Boat`
        : isMegaDamWave()
          ? `Loaded ${item.kind} onto Offshore Crane Ship`
          : `Loaded ${item.kind} into Quarry Dump Truck`;
      addFloatText(RECYCLER.x - 18, RECYCLER.y - 46, dropMsg, '#FDE68A', 18);
      playTone(400, 180, 0.14, 'sine', 0.12);
      return;
    }

    if (Math.hypot(dx - PRISM.x, dy - PRISM.y) <= PRISM.r + 34) {
      if (item.kind === 100 || item.kind === 10) {
        if (triggerSplitBeam(PRISM.x, PRISM.y, item.kind)) {
          drone.held = null;
          drone.swoopT = 0.28;
        }
      } else {
        sfxFizz();
        addFloatText(dx, dy - 26, `Single Sandbag [1] cannot unbundle — fly over ${getShortBayName('o')}!`, '#FDE047', 18);
      }
      return;
    }

    if (Math.hypot(dx - LAUNCH_BTN.x, dy - LAUNCH_BTN.y) <= LAUNCH_BTN.r + 22) {
      playTone(330, 210, 0.10, 'sine', 0.11);
      addFloatText(dx, dy - 26, `Drop [${item.kind}] over ${reqName} before Sealing!`, '#FDE047', 18);
      return;
    }

    if (tryDropOnHarborEastPier(item, dx, dy)) return;

    const hovBay = findHoveredForgeBay(dx, dy);
    if (!hovBay) {
      drone.swoopT = 0.16;
      playTone(330, 210, 0.10, 'sine', 0.11);
      addFloatText(dx, dy - 26, `Fly over ${reqName} to drop [${item.kind}]!`, '#FDE047', 19);
      return;
    }

    if (hovBay.key !== requiredKey) {
      shakeTime = 0.16;
      sfxFizz();
      addFloatText(dx, dy - 26, `Wrong Deck! Fly [${item.kind}] over ${reqName}!`, '#FCA5A5', 19);
      return;
    }

    const w = WAVES[waveIdx];
    if (counts[requiredKey] >= w.caps[requiredKey]) {
      shakeTime = 0.18;
      sfxFizz();
      addFloatText(dx, dy - 26, `${reqName} CAPPED AT ${w.caps[requiredKey]}! Fly to UNBUNDLE PAD!`, '#FDE047', 19);
      return;
    }

    const activeBays = getActiveForgeBays(w);
    const reqBay = activeBays[requiredKey] || FORGE_BAYS[requiredKey];
    drone.held = null;
    drone.swoopT = 0.28;
    drone.beamPulse = 0.34;
    airDrops.push({
      kind: item.kind,
      startX: dx,
      startY: dy,
      x: dx,
      y: dy,
      destX: Math.max(reqBay.x + 28, Math.min(reqBay.x + reqBay.w - 28, dx)),
      destY: Math.max(reqBay.y + 52, Math.min(reqBay.y + reqBay.h - 24, dy)),
      t: 0,
      dur: 0.16,
      targetBay: requiredKey
    });
    sfxDrop(item.kind);
  }

  function grabWithDroneTractor() {
    const dx = drone.x;
    const dy = drone.y;
    if (Math.hypot(dx - LAUNCH_BTN.x, dy - LAUNCH_BTN.y) <= LAUNCH_BTN.r + 22) {
      attemptLaunchCore();
      return;
    }

    const beltHit = findHoveredBeltItem(dx, dy, 58);
    if (beltHit) {
      const b = beltHit.item;
      drone.swoopT = 0.30;
      drone.beamPulse = 0.35;
      if (b.kind === 'eddy' || b.kind === 'fizz') {
        beltItems.splice(beltHit.idx, 1);
        drone.stunTimer = 0.85;
        sfxFizz();
        spawnParticles(b.x, b.y, '#22D3EE', 20, 220);
        addFloatText(b.x, b.y - 16, 'SURGE WHIRLPOOL! Rotors Splashed 0.8s!', '#A5F3FC', 19);
        return;
      }
      drone.held = { kind: b.kind };
      if (typeof b.shipIdx === 'number') {
        b.reloadT = 2.1;
      } else {
        b.x = b.belt === 1 ? CONVEYOR_END_X + 40 : CONVEYOR_START_X - 40;
      }
      sfxGrab();
      spawnParticles(dx, dy, '#38BDF8', 14, 165);
      return;
    }

    const bayHit = findHoveredForgeBay(dx, dy);
    if (bayHit && counts[bayHit.key] > 0) {
      counts[bayHit.key] -= 1;
      drone.held = { kind: bayHit.bay.val };
      drone.swoopT = 0.30;
      drone.beamPulse = 0.35;
      sfxGrab();
      addFloatText(dx, dy - 18, `Airlifted ${bayHit.bay.val}`, '#BAE6FD', 18);
      return;
    }

    if (tryGrabFromHarborRescueBoat(dx, dy)) return;

    drone.swoopT = 0.22;
    drone.beamPulse = 0.25;
    playTone(460, 310, 0.08, 'sine', 0.09);
    addFloatText(dx, dy - 22, 'Fly over a Conveyor Block to Grab!', '#BAE6FD', 17);
  }

  function findHoveredBossRingPad(px, py) {
    for (let i = 0; i < BOSS_RING_PADS.length; i++) {
      if (Math.hypot(px - BOSS_RING_PADS[i].x, py - BOSS_RING_PADS[i].y) <= 70) return i;
    }
    return -1;
  }

  function hurtBossShield(reasonText) {
    if (bossFight.subPhase === 'arcade') {
      if (drone.bumpInvuln > 0 || bossFight.freezeTimer > 0 || drone.evadeTimer > 0) return false;
      bossFight.shields -= 1;
      if (bossFight.shields <= 0) {
        pointerDown = false;
        spawnParticles(drone.x, drone.y, '#67E8F9', 28, 290);
        enterBossArcadeStage(true);
        return true;
      }
      bossFight.freezeTimer = 1.0;
      drone.bumpInvuln = 1.45;
      drone.vx = 0;
      drone.vy = 0;
      drone.targetX = drone.x;
      drone.targetY = drone.y;
      shakeTime = 0.24;
      sfxFizz();
      playTone(880, 250, 0.22, 'triangle', 0.13);
      boss.mood = 'laugh';
      boss.hitTimer = 0.9;
      spawnParticles(drone.x, drone.y, '#67E8F9', 24, 260);
      addFloatText(drone.x, Math.max(170, drone.y - 44), `❄️ FROZEN 1s! (${bossFight.shields}/${bossFight.maxShields} SHIELDS)`, '#67E8F9', 20);
      return false;
    }
    bossFight.shields -= 1;
    drone.bumpInvuln = 1.25;
    shakeTime = 0.26;
    sfxFizz();
    boss.mood = 'laugh';
    boss.hitTimer = 1.0;
    addFloatText(W / 2, 340, reasonText, '#FCA5A5', 22);
    if (bossFight.shields <= 0) {
      bossFight.shields = bossFight.maxShields;
      addFloatText(W / 2, 376, '⚡ DRONE BEACON SHIELDS RECHARGED! KEEP GOING, PILOT!', '#93C5FD', 20);
    }
    return false;
  }

  function spawnBarBreakEyeWallNova() {
    const count = 8 + bossFight.lessonIdx * 2;
    const base = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const ang = base + (i / count) * Math.PI * 2;
      bossFight.eddies.push({ x: boss.x, y: boss.y, vx: Math.cos(ang) * 265, vy: Math.sin(ang) * 265, r: 16, kind: 'orb', bounces: 0 });
    }
  }

  function calmBossGale(amount, srcX, srcY, label = '', showBeam = false) {
    if (bossFight.subPhase !== 'arcade' || bossFight.hp <= 0) return;
    const unitBarHp = bossFight.barHp || Math.round(bossFight.maxHp / 5);
    const prevBar = Math.ceil(bossFight.hp / unitBarHp);
    bossFight.hp = Math.max(0, Math.round((bossFight.hp - amount) * 10) / 10);
    const nextBar = bossFight.hp > 0 ? Math.ceil(bossFight.hp / unitBarHp) : 0;
    bossFight.hitFlash = 1.0;
    boss.mood = 'hit';
    boss.hitTimer = showBeam ? 0.55 : 0.25;
    if (showBeam) {
      shakeTime = Math.max(shakeTime, 0.18);
      sfxWinWave();
      laserBeams.push({ x1: srcX, y1: srcY, x2: boss.x, y2: boss.y, life: 0.36 });
      spawnParticles(boss.x, boss.y, '#FEF08A', 24, 280);
    } else {
      sfxBossHit();
    }
    if (label) addFloatText(srcX, Math.max(175, srcY - 24), label, '#FEF08A', 20);
    if (bossFight.hp > 0 && nextBar < prevBar) {
      shakeTime = 0.30;
      spawnParticles(boss.x, boss.y, '#FEF08A', 34, 340);
      spawnBarBreakEyeWallNova();
      addFloatText(
        boss.x, Math.max(172, boss.y - 58),
        nextBar === 1 ? '💥 BAR 4 BROKEN — FINAL LIFE BAR (×1)!' : `💥 LIFE BAR BROKEN — ×${nextBar} BARS LEFT!`,
        '#FEF08A', 23
      );
    }
    if (bossFight.hp <= 0) {
      bossFight.hp = 0;
      bossFight.subPhase = 'ko';
      bossFight.koTimer = 1.65;
      bossFight.koPopTimer = 0;
      bossFight.eddies = [];
      bossFight.squallLanes = [];
      bossFight.sunOrbs = [];
      bossFight.solarBolts = [];
      boss.mood = 'win';
      const meta = LESSON_BOSS_META[bossFight.lessonIdx];
      const bonus = bossFight.rewardedLessons.has(bossFight.lessonIdx) ? 0 : 1000;
      bossFight.rewardedLessons.add(bossFight.lessonIdx);
      score += bonus;
      hqComms.cheerTimer = 2.4;
      shakeTime = 0.48;
      sfxWinWave();
      spawnParticles(boss.x, boss.y, '#FEF08A', 58, 420);
      spawnParticles(boss.x, boss.y, '#38BDF8', 42, 340);
      addFloatText(W / 2, 248, `🌈 ${meta.lessonCode} SUPER SURGE CALMED TO A BREEZE!${bonus > 0 ? ' +1,000' : ''}`, '#FEF08A', 26);
      logGrade({ wave: WAVES[waveIdx].wave, lessonCode: meta.lessonCode, standardCode: meta.std, mode: 'pure-arcade-boss-60fps', task: 'arcade-boss-ko', bossMaxHp: bossFight.maxHp, correct: true });
    }
  }

  function evaluateBossBeaconChoice(padIdx) {
    if (bossFight.padFlashT > 0 || bossFight.subPhase !== 'math') return;
    const volleys = BOSS_VOLLEYS[bossFight.lessonIdx];
    const v = volleys[bossFight.volleyIdx];
    if (!v) return;
    const chosenOpt = v.lanes[padIdx];
    const ok = padIdx === v.ans;
    logGrade({
      wave: WAVES[waveIdx].wave,
      lessonCode: v.lessonCode,
      standardCode: v.std,
      mode: 'fast-60fps-birds-eye-drone',
      task: 'boss-beacon-volley',
      prompt: v.prompt,
      selectedOption: chosenOpt,
      correct: ok
    });
    const pad = BOSS_RING_PADS[padIdx];
    if (ok) {
      bossFight.litPadIdx = padIdx;
      bossFight.wrongPadIdx = -1;
      bossFight.padFlashT = 0.55;
      bossFight.shockR = 46;
      bossFight.beaconsLit += 1;
      score += 150;
      boss.mood = 'hit';
      boss.hitTimer = 0.85;
      hqComms.cheerTimer = 1.2;
      sfxWinWave();
      laserBeams.push({ x1: pad.x, y1: pad.y, x2: boss.x, y2: boss.y, life: 0.48 });
      spawnParticles(pad.x, pad.y, '#FEF08A', 34, 300);
      addFloatText(pad.x, pad.y - 46, `⚡ HARBOR BEACON ${bossFight.beaconsLit}/4 LOCKED! +150`, '#FEF08A', 22);
    } else {
      bossFight.wrongPadIdx = padIdx;
      bossFight.litPadIdx = -1;
      bossFight.padFlashT = 0.55;
      hurtBossShield(`Wrong Beacon (${chosenOpt})! Re-check & try again!`);
    }
  }

  function triggerDroneSunWavePulse() {
    if (bossFight.pulseCd > 0) return;
    bossFight.pulseCd = 0.38;
    const rad = 135;
    bossFight.pulseRingR = 24;
    bossFight.pulseRingX = drone.x;
    bossFight.pulseRingY = drone.y;
    drone.swoopT = 0.24;
    drone.beamPulse = 0.30;
    sfxSplit();
    for (let i = bossFight.eddies.length - 1; i >= 0; i--) {
      const ed = bossFight.eddies[i];
      if (Math.hypot(ed.x - drone.x, ed.y - drone.y) <= rad) {
        bossFight.eddies.splice(i, 1);
        score += 20;
        spawnParticles(ed.x, ed.y, '#67E8F9', 14, 190);
        addFloatText(ed.x, ed.y - 12, '☀️ SPOUT DISPERSED! +20', '#A5F3FC', 17);
      }
    }
  }

  function fireDroneSolarBlaster() {
    if (phase !== 'boss' || bossFight.subPhase !== 'arcade' || bossFight.freezeTimer > 0 || bossFight.fireCd > 0) return;
    bossFight.fireCd = 0.115;
    drone.beamPulse = 0.14;
    const ang = Math.atan2(boss.y - drone.y, boss.x - drone.x);
    const isTriple = bossFight.tripleTimer > 0;
    sfxArcadePew(isTriple);
    const specs = isTriple
      ? [
          { off: 0, color: '#FEF08A', core: '#FFFFFF' },
          { off: -0.19, color: '#F472B6', core: '#FEF08A' },
          { off: 0.19, color: '#38BDF8', core: '#FFFFFF' }
        ]
      : [{ off: 0, color: '#38BDF8', core: '#FEF08A' }];
    for (const sp of specs) {
      const a = ang + sp.off;
      bossFight.solarBolts.push({
        x: drone.x + Math.cos(a) * 26,
        y: drone.y + Math.sin(a) * 26,
        vx: Math.cos(a) * 1060,
        vy: Math.sin(a) * 1060,
        r: 9,
        dmg: 1,
        color: sp.color,
        core: sp.core,
        kind: 'bolt'
      });
    }
  }

  function fireDroneSolarSplitBeam() {
    if (phase !== 'boss' || bossFight.subPhase !== 'arcade' || bossFight.freezeTimer > 0 || bossFight.solarSplitCd > 0) return false;
    bossFight.solarSplitCd = 3.0;
    bossFight.sunAuraT = Math.max(bossFight.sunAuraT, 0.45);
    const ang = Math.atan2(boss.y - drone.y, boss.x - drone.x);
    sfxSplit();
    spawnParticles(drone.x, drone.y, '#E879F9', 14, 230);
    bossFight.solarBolts.push({
      x: drone.x + Math.cos(ang) * 30,
      y: drone.y + Math.sin(ang) * 30,
      vx: Math.cos(ang) * 1360,
      vy: Math.sin(ang) * 1360,
      r: 19,
      dmg: 1.5,
      color: '#C084FC',
      core: '#FEF08A',
      kind: 'split'
    });
    return true;
  }

  function fireBossAction() {
    if (drone.stunTimer > 0 || drone.tumbleTimer > 0 || bossFight.freezeTimer > 0) return;
    if (bossFight.subPhase === 'math') {
      const padIdx = findHoveredBossRingPad(drone.x, drone.y);
      if (padIdx !== -1) {
        evaluateBossBeaconChoice(padIdx);
        return;
      }
      triggerDroneSunWavePulse();
      return;
    }
    if (bossFight.subPhase === 'arcade') {
      fireDroneSolarBlaster();
    }
  }

  function advanceFromLessonClear() {
    const meta = LESSON_BOSS_META[bossFight.lessonIdx];
    if (meta && meta.nextWaveIdx >= 0) startWave(meta.nextWaveIdx);
    else rollNewDroneNumbers(0);
  }

  function startGoldenRingTargetHunt(gate) {
    const longOpts = gate.lanes.some((s) => s.length > 16);
    const baseSpd = longOpts ? 76 : 90;
    const onLeft = drone.x <= W * 0.5;
    const xs = onLeft ? [565, 835, 1035] : [715, 445, 245];
    const ys = [245, 395, 535];
    const dirX = onLeft ? 1 : -1;
    const dirs = [[0.82 * dirX, 0.57], [-0.75 * dirX, 0.66], [-0.85 * dirX, -0.52]];

    phase = 'gatedash';
    drone.held = null;
    drone.vx = 0;
    drone.vy = 0;
    drone.targetX = drone.x;
    drone.targetY = drone.y;

    dash.speed = baseSpd;
    dash.prompt = gate.prompt;
    dash.lanes = gate.lanes;
    dash.ans = gate.ans;
    dash.spawnGrace = 0.42;
    dash.solved = false;
    dash.litIdx = -1;
    dash.wrongIdx = -1;
    dash.clearTimer = 0;
    dash.glowPulse = 0;
    dash.shockR = 0;
    dash.targets = [0, 1, 2].map((idx) => ({
      idx,
      x: xs[idx],
      y: ys[idx],
      vx: dirs[idx][0] * baseSpd,
      vy: dirs[idx][1] * baseSpd,
      spin: idx * 2.1,
      bob: idx * 1.9,
      wrongCd: 0
    }));
  }

  function firePrimaryAction() {
    ensureAudio();
    if (phase === 'title') { startWave(0); return; }
    if (phase === 'lessonclear') { advanceFromLessonClear(); return; }
    if (phase === 'victory') { rollNewDroneNumbers(0); return; }
    if (phase === 'boss') { fireBossAction(); return; }
    if (phase === 'gatedash') {
      if (!dash.solved && drone.stunTimer <= 0 && drone.tumbleTimer <= 0) {
        let near = null;
        let bestD = 84;
        for (const t of dash.targets) {
          const d = Math.hypot(drone.x - t.x, drone.y - t.y);
          if (t.wrongCd <= 0 && d <= bestD) { bestD = d; near = t; }
        }
        if (near) collectGoldenRingTarget(near);
      }
      return;
    }
    if (phase !== 'forge' || drone.stunTimer > 0 || drone.tumbleTimer > 0) return;

    if (drone.held) dropHeldBlockAtDrone();
    else grabWithDroneTractor();
  }

  function computeEvasiveDashVector(aimPt) {
    let ix = 0;
    let iy = 0;
    if (keys.ArrowLeft || keys.KeyA) ix -= 1;
    if (keys.ArrowRight || keys.KeyD) ix += 1;
    if (keys.ArrowUp || keys.KeyW) iy -= 1;
    if (keys.ArrowDown || keys.KeyS) iy += 1;
    if (ix !== 0 || iy !== 0) {
      const km = Math.hypot(ix, iy) || 1;
      return { ux: ix / km, uy: iy / km };
    }
    if (aimPt && Math.hypot(aimPt.x - drone.x, aimPt.y - drone.y) >= 26) {
      const dx = aimPt.x - drone.x;
      const dy = aimPt.y - drone.y;
      const dm = Math.hypot(dx, dy) || 1;
      return { ux: dx / dm, uy: dy / dm };
    }
    const tDist = Math.hypot(drone.targetX - drone.x, drone.targetY - drone.y);
    if (drone.usingPointer && tDist >= 26) {
      return { ux: (drone.targetX - drone.x) / tDist, uy: (drone.targetY - drone.y) / tDist };
    }
    const vSpd = Math.hypot(drone.vx, drone.vy);
    if (vSpd > 55) {
      return { ux: drone.vx / vSpd, uy: drone.vy / vSpd };
    }
    let ax = drone.x - boss.x;
    let ay = drone.y - boss.y;
    if (Math.hypot(ax, ay) < 8) { ax = drone.x < W * 0.5 ? 1 : -1; ay = -0.35; }
    if ((drone.x < DRONE_BOUNDS.minX + 95 && ax < 0) || (drone.x > DRONE_BOUNDS.maxX - 95 && ax > 0)) {
      ax = -ax * 0.4 + (drone.x < W * 0.5 ? 140 : -140);
    }
    if ((drone.y < DRONE_BOUNDS.minY + 80 && ay < 0) || (drone.y > DRONE_BOUNDS.maxY - 80 && ay > 0)) {
      ay = -ay * 0.4 + (drone.y < 380 ? 140 : -140);
    }
    const am = Math.hypot(ax, ay) || 1;
    return { ux: ax / am, uy: ay / am };
  }

  function disperseNearbyEddiesOnEvade(radius) {
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      if (Math.hypot(hz.x - drone.x, hz.y - drone.y) <= radius) {
        spawnParticles(hz.x, hz.y, '#22D3EE', 14, 210);
        hazards.splice(i, 1);
      }
    }
    if (phase === 'boss' && bossFight.subPhase === 'math') {
      for (let i = bossFight.eddies.length - 1; i >= 0; i--) {
        const ed = bossFight.eddies[i];
        if (Math.hypot(ed.x - drone.x, ed.y - drone.y) <= radius) {
          spawnParticles(ed.x, ed.y, '#67E8F9', 12, 195);
          bossFight.eddies.splice(i, 1);
        }
      }
    }
  }

  function triggerDroneEvasiveManeuver(aimPt = null) {
    ensureAudio();
    if (calmMode || (phase !== 'forge' && phase !== 'gatedash' && phase !== 'boss')) return;
    if (drone.tumbleTimer > 0 || (phase === 'boss' && bossFight.freezeTimer > 0)) return;
    const inArcadeBoss = phase === 'boss' && bossFight.subPhase === 'arcade';
    if (inArcadeBoss) fireDroneSolarSplitBeam();
    if (drone.evadeCd > 0) {
      playTone(300, 250, 0.06, 'sine', 0.06);
      return;
    }
    const { ux, uy } = computeEvasiveDashVector(aimPt);
    drone.stunTimer = 0;
    drone.evadeTimer = 0.28;
    drone.evadeCd = inArcadeBoss ? 0.92 : 0.72;
    drone.bumpInvuln = Math.max(drone.bumpInvuln, inArcadeBoss ? 0.42 : 0.54);
    drone.evadeVx = ux * 860;
    drone.evadeVy = uy * 860;
    drone.evadeSpinDir = ux >= 0 ? 1 : -1;
    drone.evadeTrail = [{ x: drone.x, y: drone.y, life: 0.22 }];
    sfxEvade();
    disperseNearbyEddiesOnEvade(92);
    spawnParticles(drone.x, drone.y, '#67E8F9', 18, 250);
    spawnParticles(drone.x, drone.y, '#FEF08A', 8, 170);
    addFloatText(drone.x, drone.y - 30, inArcadeBoss ? '💨 EVASIVE ROLL + ☀️ SOLAR BEAM!' : '💨 EVASIVE MANEUVER!', '#67E8F9', 19);
  }

  function hurtShield(reasonText) {
    shields -= 1;
    combo = 0;
    shakeTime = 0.30;
    sfxFizz();
    boss.mood = 'laugh';
    boss.hitTimer = 1.1;
    addFloatText(W / 2, 336, reasonText, '#FCA5A5', 23);
    if (shields <= 0) {
      shields = 3;
      stormTimer = 65;
      addFloatText(W / 2, 374, 'DRONE SHIELDS RECHARGED! Keep building this wave!', '#93C5FD', 20);
    }
  }

  function evaluateWaveSealCheck(w, total, capsOk) {
    if (harborStory.active && harborStory.mode === 'twostep' && !calmMode) {
      const hs = w.harborSpec;
      const boatTot = harborStory.boatTens * 10 + harborStory.boatOnes;
      if (harborStory.stage === 1) {
        return { ok: false, msg: `STEP 1 FIRST! Stack ${hs.startA} + ${hs.addB} bags on NORTH PIER (${total} now) to summon Rescue Boat!` };
      }
      if (boatTot !== hs.transferC) {
        return {
          ok: false,
          msg: boatTot < hs.transferC
            ? `RESCUE BOAT NEEDS ${hs.transferC} BAGS (${boatTot} loaded)! Move bags from North Pier to ${hs.eastName}!`
            : `RESCUE BOAT OVERLOADED (${boatTot}/${hs.transferC} bags)! Pick extra bags off ${hs.eastName}!`
        };
      }
      if (!capsOk || total !== w.target) {
        return {
          ok: false,
          msg: total < w.target
            ? `NORTH PIER TOO LOW (${total} bags)! Airlift more bags onto North Pier!`
            : `NORTH PIER HAS EXTRA BAGS (${total})! Drop extra bags on Harbor Cargo Boat!`
        };
      }
      return { ok: true, msg: '' };
    }
    if (capsOk && total === w.target) return { ok: true, msg: '' };
    const noun = isHarborPiersWave(w) ? 'NORTH PIER' : 'WALL';
    const msg = !capsOk
      ? 'SEAWALL BAY OVER CAP! Check CAP badge & use UNBUNDLE PAD!'
      : total < w.target
        ? `${noun} TOO LOW (${total} bags)! Re-check ${w.title} & airlift more!`
        : `${noun} OVERLOADED (${total} bags)! Re-check ${w.title} & return extra!`;
    return { ok: false, msg };
  }

  function attemptLaunchCore() {
    if (airDrops.length > 0) {
      addFloatText(W / 2, 420, 'Wait 1 sec for beamed blocks to land!', '#FDE047', 20);
      return;
    }
    const w = WAVES[waveIdx];
    attemptNum++;
    const total = counts.h * 100 + counts.t * 10 + counts.o;
    const capsOk = counts.h <= w.caps.h && counts.t <= w.caps.t && counts.o <= w.caps.o;
    const verdict = evaluateWaveSealCheck(w, total, capsOk);
    const ok = verdict.ok;

    logGrade({
      wave: w.wave,
      standardCode: w.std,
      mode: calmMode ? 'calm-turn-based' : 'fast-60fps-birds-eye-drone',
      task: 'forge-construction',
      prompt: w.title,
      attemptNumber: attemptNum,
      blocks: { hundreds: counts.h, tens: counts.t, ones: counts.o },
      evaluatedValue: total,
      ...(ok ? { targetValue: w.target } : {}),
      correct: ok
    });

    if (!ok) {
      hurtShield(verdict.msg);
      return;
    }

    sfxWinWave();
    combo++;
    score += 150 + combo * 25;
    boss.mood = 'hit';
    boss.hitTimer = 1.5;
    // Defensive Sea-Wall Floodgate Wave-Shield lights along the top harbor crest (never shoots at villain!)
    laserBeams.push({ x1: DECK.x + 28, y1: DECK.y + 8, x2: DECK.x + DECK.w - 28, y2: DECK.y + 8, life: 0.55 });
    spawnParticles(W / 2, DECK.y + 12, '#38BDF8', 38, 320);

    if (!calmMode && w.gate) {
      startGoldenRingTargetHunt(w.gate);
      addFloatText(W / 2, 260, '✨ FLOODGATE SEALED! COLLECT THE MATCHING GOLDEN RING!', '#FDE047', 26);
    } else {
      completeCurrentWave();
    }
  }

  function completeCurrentWave() {
    if (isLessonFinalWave(waveIdx)) {
      startLessonBossBattle(lessonIdxForWave(waveIdx), false);
      return;
    }
    if (waveIdx < WAVES.length - 1) {
      phase = 'waveclear';
      setTimeout(() => { if (phase === 'waveclear') startWave(waveIdx + 1); }, 1250);
    } else {
      phase = 'victory';
      boss.mood = 'win';
      sfxWinWave();
    }
  }

  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((clientX - rect.left) / rect.width) * W, y: ((clientY - rect.top) / rect.height) * H };
  }

  function setDronePointerTarget(p) {
    drone.usingPointer = true;
    drone.targetX = Math.max(DRONE_BOUNDS.minX, Math.min(DRONE_BOUNDS.maxX, p.x));
    drone.targetY = Math.max(DRONE_BOUNDS.minY, Math.min(DRONE_BOUNDS.maxY, p.y));
  }

  canvas.addEventListener('mousemove', (e) => {
    setDronePointerTarget(canvasCoords(e));
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) { e.preventDefault(); triggerDroneEvasiveManeuver(canvasCoords(e)); return; }
    pointerDown = true;
    const p = canvasCoords(e);
    if (phase === 'title' || phase === 'victory' || phase === 'lessonclear') {
      firePrimaryAction();
      return;
    }
    setDronePointerTarget(p);
    firePrimaryAction();
  });

  window.addEventListener('mouseup', () => { pointerDown = false; });
  window.addEventListener('blur', () => { pointerDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    pointerDown = true;
    const p = canvasCoords(e);
    if (phase === 'title' || phase === 'victory' || phase === 'lessonclear') {
      firePrimaryAction();
      return;
    }
    setDronePointerTarget(p);
    if (phase === 'gatedash') return;
    if (phase === 'boss' || Math.hypot(p.x - drone.x, p.y - drone.y) <= 88) {
      firePrimaryAction();
    }
  }, { passive: false });

  canvas.addEventListener('touchend', () => { pointerDown = false; });
  canvas.addEventListener('touchcancel', () => { pointerDown = false; });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    setDronePointerTarget(canvasCoords(e));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (calmMode) return;
    keys[e.code] = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      if (document.activeElement === document.body || document.activeElement === canvas) e.preventDefault();
    }
    if (e.code === 'Space') {
      if (phase !== 'gatedash') firePrimaryAction();
    } else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      triggerDroneEvasiveManeuver(null);
    } else if (e.code === 'Enter' || e.code === 'KeyF') {
      if (phase === 'title') startWave(0);
      else if (phase === 'lessonclear') advanceFromLessonClear();
      else if (phase === 'boss') fireBossAction();
      else if (phase === 'forge') attemptLaunchCore();
      else if (phase === 'victory') rollNewDroneNumbers(0);
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  function updateAmbientEffects(dt) {
    worldClock += dt;
    drone.rotorSpin += dt * 34;
    if (!calmMode) {
      const surgeBoost = (boss.mood === 'laugh' || (phase === 'forge' && boss.dropCooldown < 0.8)) ? 8.4 : (boss.mood === 'win' ? 1.8 : 4.6);
      // Counter-clockwise hurricane rotation (negative canvas angle in +Y-down coordinates!)
      boss.spinAngle = (boss.spinAngle - dt * surgeBoost) % (Math.PI * 2);
      boss.innerSpinAngle = (boss.innerSpinAngle - dt * surgeBoost * 1.48) % (Math.PI * 2);
    }
    for (let i = rainSplashes.length - 1; i >= 0; i--) {
      rainSplashes[i].life -= dt;
      if (rainSplashes[i].life <= 0) rainSplashes.splice(i, 1);
    }
    for (let i = lostPackages.length - 1; i >= 0; i--) {
      const lp = lostPackages[i];
      lp.x += lp.vx * dt;
      lp.y += lp.vy * dt;
      lp.vy += 260 * dt;
      lp.rot += lp.vrot * dt;
      lp.life -= dt;
      if (lp.life <= 0) lostPackages.splice(i, 1);
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (drone.swoopT > 0) drone.swoopT = Math.max(0, drone.swoopT - dt);
    if (drone.beamPulse > 0) drone.beamPulse = Math.max(0, drone.beamPulse - dt);
    if (stationFx.unbundleAnimT > 0) stationFx.unbundleAnimT = Math.max(0, stationFx.unbundleAnimT - dt);
    if (stationFx.dumpBounceT > 0) stationFx.dumpBounceT = Math.max(0, stationFx.dumpBounceT - dt);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.25, dt);
      p.vy *= Math.pow(0.25, dt);
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = laserBeams.length - 1; i >= 0; i--) {
      laserBeams[i].life -= dt;
      if (laserBeams[i].life <= 0) laserBeams.splice(i, 1);
    }
    if (hqComms.popTimer > 0) hqComms.popTimer = Math.max(0, hqComms.popTimer - dt);
    if (hqComms.talkTimer > 0) hqComms.talkTimer = Math.max(0, hqComms.talkTimer - dt);
    if (hqComms.cheerTimer > 0) hqComms.cheerTimer = Math.max(0, hqComms.cheerTimer - dt);
  }

  function collectGoldenRingTarget(t) {
    if (dash.solved || t.wrongCd > 0) return;
    const chosen = t.idx;
    const w = WAVES[waveIdx];
    const ok = chosen === dash.ans;
    logGrade({
      wave: w.wave,
      standardCode: w.std,
      mode: 'fast-60fps-birds-eye-drone',
      task: 'sky-gate-written-form',
      selectedOption: dash.lanes[chosen],
      correct: ok
    });
    if (ok) {
      dash.solved = true;
      dash.litIdx = chosen;
      dash.wrongIdx = -1;
      dash.clearTimer = 0.72;
      dash.shockX = t.x;
      dash.shockY = t.y;
      dash.shockR = 46;
      drone.swoopT = 0.30;
      drone.beamPulse = 0.36;
      hqComms.cheerTimer = 1.45;
      sfxWinWave();
      score += 100;
      spawnParticles(t.x, t.y, '#FEF08A', 40, 340);
      spawnParticles(t.x, t.y, '#F59E0B', 24, 240);
      addFloatText(t.x, Math.max(180, t.y - 38), `✨ GOLDEN RING COLLECTED! +100 (${dash.lanes[chosen]})`, '#FEF08A', 24);
    } else {
      dash.wrongIdx = chosen;
      t.wrongCd = 1.15;
      const dx = t.x - drone.x;
      const dy = t.y - drone.y;
      const d = Math.hypot(dx, dy) || 1;
      t.vx = (dx / d) * dash.speed;
      t.vy = (dy / d) * dash.speed;
      t.x = Math.max(215, Math.min(1065, t.x + (dx / d) * 34));
      t.y = Math.max(220, Math.min(565, t.y + (dy / d) * 34));
      hurtShield(`Wrong Golden Ring (${dash.lanes[chosen]})! Collect the matching Ring!`);
    }
  }

  function stepMovingRingTargetsPhysics(dt) {
    const minX = 215, maxX = 1065, minY = 220, maxY = 565;
    for (const t of dash.targets) {
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.spin += dt * 2.3;
      t.bob += dt * 3.6;
      if (t.wrongCd > 0) {
        t.wrongCd = Math.max(0, t.wrongCd - dt);
        if (t.wrongCd <= 0 && dash.wrongIdx === t.idx) dash.wrongIdx = -1;
      }
      if (t.x < minX) { t.x = minX; t.vx = Math.abs(t.vx); }
      if (t.x > maxX) { t.x = maxX; t.vx = -Math.abs(t.vx); }
      if (t.y < minY) { t.y = minY; t.vy = Math.abs(t.vy); }
      if (t.y > maxY) { t.y = maxY; t.vy = -Math.abs(t.vy); }
    }

    const minSep = 215;
    for (let i = 0; i < dash.targets.length; i++) {
      for (let j = i + 1; j < dash.targets.length; j++) {
        const a = dash.targets[i];
        const b = dash.targets[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < minSep) {
          const push = (minSep - dist) * 0.5;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x = Math.max(minX, Math.min(maxX, a.x - ux * push));
          a.y = Math.max(minY, Math.min(maxY, a.y - uy * push));
          b.x = Math.max(minX, Math.min(maxX, b.x + ux * push));
          b.y = Math.max(minY, Math.min(maxY, b.y + uy * push));
          a.vx -= ux * 60 * dt;
          a.vy -= uy * 60 * dt;
          b.vx += ux * 60 * dt;
          b.vy += uy * 60 * dt;
        }
      }
    }

    for (const t of dash.targets) {
      const spd = Math.hypot(t.vx, t.vy) || 1;
      if (spd < dash.speed * 0.8 || spd > dash.speed * 1.15) {
        t.vx = (t.vx / spd) * dash.speed;
        t.vy = (t.vy / spd) * dash.speed;
      }
    }
  }

  function updateSkyGateDash(dt) {
    updateDroneFlight2D(dt);
    if (dash.solved) {
      dash.glowPulse += dt * 5;
      dash.shockR += 520 * dt;
      dash.clearTimer -= dt;
      const hit = dash.targets[dash.litIdx];
      if (hit) {
        hit.x += (drone.x - hit.x) * Math.min(1, dt * 14);
        hit.y += (drone.y - hit.y) * Math.min(1, dt * 14);
      }
      if (dash.clearTimer <= 0) completeCurrentWave();
      return;
    }

    if (dash.spawnGrace > 0) dash.spawnGrace = Math.max(0, dash.spawnGrace - dt);
    stepMovingRingTargetsPhysics(dt);

    if (dash.spawnGrace <= 0) {
      for (const t of dash.targets) {
        if (t.wrongCd <= 0 && Math.hypot(drone.x - t.x, drone.y - t.y) <= 58) {
          collectGoldenRingTarget(t);
          break;
        }
      }
    }
  }

  function updateDroneTumbleStep(dt) {
    drone.tumbleTimer = Math.max(0, drone.tumbleTimer - dt);
    drone.tumbleAngle += drone.tumbleSpinVel * dt;
    drone.tumbleSpinVel *= Math.pow(0.08, dt);
    let nx = drone.x + drone.knockVx * dt;
    let ny = drone.y + drone.knockVy * dt;
    if (nx < DRONE_BOUNDS.minX) { nx = DRONE_BOUNDS.minX; drone.knockVx = Math.abs(drone.knockVx) * 0.72; }
    if (nx > DRONE_BOUNDS.maxX) { nx = DRONE_BOUNDS.maxX; drone.knockVx = -Math.abs(drone.knockVx) * 0.72; }
    if (ny < DRONE_BOUNDS.minY) { ny = DRONE_BOUNDS.minY; drone.knockVy = Math.abs(drone.knockVy) * 0.72; }
    if (ny > DRONE_BOUNDS.maxY) { ny = DRONE_BOUNDS.maxY; drone.knockVy = -Math.abs(drone.knockVy) * 0.72; }
    drone.x = nx;
    drone.y = ny;
    drone.vx = drone.knockVx;
    drone.vy = drone.knockVy;
    drone.targetX = nx;
    drone.targetY = ny;
    const decay = Math.pow(0.055, dt);
    drone.knockVx *= decay;
    drone.knockVy *= decay;
    const targetPitch = Math.max(-1, Math.min(1, drone.vy / 280)) * 0.36;
    const targetRoll = Math.max(-1, Math.min(1, drone.vx / 280)) * 0.36;
    drone.pitch += (targetPitch - drone.pitch) * Math.min(1, dt * 15);
    drone.roll += (targetRoll - drone.roll) * Math.min(1, dt * 15);
    drone.bankX = drone.roll;
    drone.bankY = drone.pitch;
    if (drone.tumbleTimer <= 0) {
      drone.tumbleAngle = 0;
      drone.tumbleSpinVel = 0;
    }
  }

  function stepDroneEvasiveDash(dt) {
    drone.evadeTimer = Math.max(0, drone.evadeTimer - dt);
    const prevX = drone.x;
    const prevY = drone.y;
    drone.x = Math.max(DRONE_BOUNDS.minX, Math.min(DRONE_BOUNDS.maxX, drone.x + drone.evadeVx * dt));
    drone.y = Math.max(DRONE_BOUNDS.minY, Math.min(DRONE_BOUNDS.maxY, drone.y + drone.evadeVy * dt));
    if ((drone.x === DRONE_BOUNDS.minX && drone.evadeVx < 0) || (drone.x === DRONE_BOUNDS.maxX && drone.evadeVx > 0)) {
      drone.evadeVx *= -0.45;
    }
    if ((drone.y === DRONE_BOUNDS.minY && drone.evadeVy < 0) || (drone.y === DRONE_BOUNDS.maxY && drone.evadeVy > 0)) {
      drone.evadeVy *= -0.45;
    }
    const drag = Math.pow(0.22, dt);
    drone.evadeVx *= drag;
    drone.evadeVy *= drag;
    drone.vx = drone.evadeVx;
    drone.vy = drone.evadeVy;
    drone.targetX = drone.x;
    drone.targetY = drone.y;
    const lastPt = drone.evadeTrail[drone.evadeTrail.length - 1];
    if (!lastPt || Math.hypot(drone.x - lastPt.x, drone.y - lastPt.y) >= 22) {
      drone.evadeTrail.push({ x: prevX, y: prevY, life: 0.20 });
      if (drone.evadeTrail.length > 6) drone.evadeTrail.shift();
    }
    disperseNearbyEddiesOnEvade(72);
    const targetPitch = Math.max(-1, Math.min(1, drone.vy / 280)) * 0.36;
    const targetRoll = Math.max(-1, Math.min(1, drone.vx / 280)) * 0.42;
    drone.pitch += (targetPitch - drone.pitch) * Math.min(1, dt * 16);
    drone.roll += (targetRoll - drone.roll) * Math.min(1, dt * 16);
    drone.bankX = drone.roll;
    drone.bankY = drone.pitch;
  }

  function updateDroneFlight2D(dt) {
    if (drone.stunTimer > 0) drone.stunTimer = Math.max(0, drone.stunTimer - dt);
    if (drone.bumpInvuln > 0) drone.bumpInvuln = Math.max(0, drone.bumpInvuln - dt);
    if (drone.evadeCd > 0) drone.evadeCd = Math.max(0, drone.evadeCd - dt);
    for (let i = drone.evadeTrail.length - 1; i >= 0; i--) {
      drone.evadeTrail[i].life -= dt;
      if (drone.evadeTrail[i].life <= 0) drone.evadeTrail.splice(i, 1);
    }
    if (drone.tumbleTimer > 0) {
      drone.evadeTimer = 0;
      updateDroneTumbleStep(dt);
      return;
    }
    if (drone.evadeTimer > 0) {
      stepDroneEvasiveDash(dt);
      return;
    }
    if (Math.abs(drone.tumbleAngle) > 0.005) {
      drone.tumbleAngle *= Math.pow(0.001, dt);
    } else {
      drone.tumbleAngle = 0;
    }
    let ix = 0;
    let iy = 0;
    if (keys.ArrowLeft || keys.KeyA) ix -= 1;
    if (keys.ArrowRight || keys.KeyD) ix += 1;
    if (keys.ArrowUp || keys.KeyW) iy -= 1;
    if (keys.ArrowDown || keys.KeyS) iy += 1;

    if (ix !== 0 || iy !== 0) {
      drone.usingPointer = false;
      const mag = Math.hypot(ix, iy) || 1;
      const accel = 2600;
      drone.vx += (ix / mag) * accel * dt;
      drone.vy += (iy / mag) * accel * dt;
      const spd = Math.hypot(drone.vx, drone.vy);
      if (spd > 560) {
        drone.vx = (drone.vx / spd) * 560;
        drone.vy = (drone.vy / spd) * 560;
      }
    } else if (drone.usingPointer) {
      drone.vx = Math.max(-820, Math.min(820, (drone.targetX - drone.x) * 12));
      drone.vy = Math.max(-820, Math.min(820, (drone.targetY - drone.y) * 12));
    } else {
      const damp = Math.pow(0.0012, dt);
      drone.vx *= damp;
      drone.vy *= damp;
    }

    if (drone.stunTimer > 0) {
      drone.vx *= 0.28;
      drone.vy *= 0.28;
    }
    const prevX = drone.x;
    const prevY = drone.y;
    drone.x = Math.max(DRONE_BOUNDS.minX, Math.min(DRONE_BOUNDS.maxX, drone.x + drone.vx * dt));
    drone.y = Math.max(DRONE_BOUNDS.minY, Math.min(DRONE_BOUNDS.maxY, drone.y + drone.vy * dt));
    const safeDt = Math.max(dt, 1 / 240);
    const effVx = (drone.x - prevX) / safeDt;
    const effVy = (drone.y - prevY) / safeDt;
    // Negative effVy = moving forward (-Y): pitch < 0 (front nose dips slightly forward, rear tail lifts).
    // Positive effVy = moving back (+Y): pitch > 0 (front nose tilts slightly up/back, rear tail dips).
    // Negative effVx = turning/moving left (-X): roll < 0 (left rotors dip slightly down, right rotors lift).
    // Positive effVx = turning/moving right (+X): roll > 0 (right rotors dip slightly down, left rotors lift).
    const targetPitch = Math.max(-1, Math.min(1, effVy / 320)) * 0.34;
    const targetRoll = Math.max(-1, Math.min(1, effVx / 320)) * 0.34;
    drone.pitch += (targetPitch - drone.pitch) * Math.min(1, dt * 13);
    drone.roll += (targetRoll - drone.roll) * Math.min(1, dt * 13);
    drone.bankX = drone.roll;
    drone.bankY = drone.pitch;
  }

  function pickNextSurgeWaypoint() {
    for (let tries = 0; tries < 8; tries++) {
      const wx = SURGE_BOUNDS.minX + Math.random() * (SURGE_BOUNDS.maxX - SURGE_BOUNDS.minX);
      const wy = SURGE_BOUNDS.minY + Math.random() * (SURGE_BOUNDS.maxY - SURGE_BOUNDS.minY);
      // Avoid parking directly on top of the Seal Floodgate pad so the player always has an opening
      if (Math.hypot(wx - LAUNCH_BTN.x, wy - LAUNCH_BTN.y) > 135 && Math.hypot(wx - boss.x, wy - boss.y) > 180) {
        boss.wayX = wx;
        boss.wayY = wy;
        boss.wayTimer = 2.1 + Math.random() * 1.4;
        return;
      }
    }
    boss.wayX = boss.x < 640 ? 960 : 320;
    boss.wayY = boss.y < 360 ? 495 : 195;
    boss.wayTimer = 2.4;
  }

  function triggerDroneHurricaneThrow() {
    const dx = drone.x - boss.x;
    const dy = drone.y - boss.y;
    const dist = Math.hypot(dx, dy);
    const nx = dist > 1 ? dx / dist : -0.8;
    const ny = dist > 1 ? dy / dist : 0.6;
    // Counter-clockwise hurricane tangent whip vector (ny, -nx) blended with radial outward push (nx, ny)
    const tx = ny;
    const ty = -nx;
    const rawFx = nx * 0.74 + tx * 0.67;
    const rawFy = ny * 0.74 + ty * 0.67;
    const fMag = Math.hypot(rawFx, rawFy) || 1;
    const flingSpd = 770;

    drone.x = Math.max(DRONE_BOUNDS.minX, Math.min(DRONE_BOUNDS.maxX, boss.x + nx * (SURGE_BUMP_R + 8)));
    drone.y = Math.max(DRONE_BOUNDS.minY, Math.min(DRONE_BOUNDS.maxY, boss.y + ny * (SURGE_BUMP_R + 8)));
    drone.knockVx = (rawFx / fMag) * flingSpd;
    drone.knockVy = (rawFy / fMag) * flingSpd;
    drone.vx = drone.knockVx;
    drone.vy = drone.knockVy;
    drone.targetX = drone.x;
    drone.targetY = drone.y;
    drone.tumbleTimer = 0.68;
    drone.tumbleSpinVel = -20.5;
    drone.bumpInvuln = 1.35;
    shakeTime = 0.30;
    boss.mood = 'laugh';
    boss.hitTimer = 1.25;
    sfxHurricaneThrow();
    spawnParticles(drone.x, drone.y, '#67E8F9', 26, 290);

    if (drone.held) {
      const lostKind = drone.held.kind;
      drone.held = null;
      lostPackages.push({
        kind: lostKind,
        x: drone.x,
        y: drone.y,
        vx: (tx * 0.82 - nx * 0.35) * 390,
        vy: (ty * 0.82 - ny * 0.35) * 390 - 90,
        rot: 0,
        vrot: -13.5,
        life: 0.85,
        maxLife: 0.85
      });
      spawnParticles(drone.x, drone.y, '#FDE047', 18, 230);
      addFloatText(drone.x, drone.y - 30, `🌀 SUPER SURGE BUMP! LOST [${lostKind}] SANDBAG!`, '#FCA5A5', 21);
    } else {
      addFloatText(drone.x, drone.y - 30, '🌀 WHOOSH! THROWN BY SUPER SURGE!', '#67E8F9', 21);
    }
  }

  function updateSuperSurgeBoardFlight(dt, w) {
    boss.wayTimer -= dt;
    if (boss.wayTimer <= 0 || Math.hypot(boss.wayX - boss.x, boss.wayY - boss.y) < 56) {
      pickNextSurgeWaypoint();
    }
    const cruiseSpd = 148 + w.level * 15;
    const toWx = boss.wayX - boss.x;
    const toWy = boss.wayY - boss.y;
    const wDist = Math.hypot(toWx, toWy) || 1;
    const desVx = (toWx / wDist) * cruiseSpd;
    const desVy = (toWy / wDist) * cruiseSpd;
    boss.vx += (desVx - boss.vx) * Math.min(1, dt * 2.8);
    boss.vy += (desVy - boss.vy) * Math.min(1, dt * 2.8);
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;

    if (boss.x < SURGE_BOUNDS.minX) { boss.x = SURGE_BOUNDS.minX; boss.vx = Math.abs(boss.vx); }
    if (boss.x > SURGE_BOUNDS.maxX) { boss.x = SURGE_BOUNDS.maxX; boss.vx = -Math.abs(boss.vx); }
    if (boss.y < SURGE_BOUNDS.minY) { boss.y = SURGE_BOUNDS.minY; boss.vy = Math.abs(boss.vy); }
    if (boss.y > SURGE_BOUNDS.maxY) { boss.y = SURGE_BOUNDS.maxY; boss.vy = -Math.abs(boss.vy); }

    boss.rainSplashCd -= dt;
    if (boss.rainSplashCd <= 0) {
      boss.rainSplashCd = 0.045;
      const ang = Math.random() * Math.PI * 2;
      const rad = 14 + Math.random() * 76;
      rainSplashes.push({
        x: boss.x + Math.cos(ang) * rad,
        y: boss.y + Math.sin(ang) * rad + 8,
        maxR: 6 + Math.random() * 5,
        life: 0.36,
        maxLife: 0.36
      });
    }

    if (drone.tumbleTimer <= 0 && drone.bumpInvuln <= 0 && Math.hypot(drone.x - boss.x, drone.y - boss.y) < SURGE_BUMP_R) {
      triggerDroneHurricaneThrow();
    }
  }

  function updateBeltsHazardsAndDrops(dt, w) {
    updateSuperSurgeBoardFlight(dt, w);
    if (boss.hitTimer > 0) {
      boss.hitTimer -= dt;
      if (boss.hitTimer <= 0) boss.mood = 'idle';
    }
    if (w.level >= 2) {
      boss.dropCooldown -= dt;
      if (boss.dropCooldown <= 0) {
        boss.dropCooldown = Math.max(3.1, 5.5 - w.level * 0.45);
        const angleToDrone = Math.atan2(drone.y - boss.y, drone.x - boss.x);
        const spd = 120 + w.level * 16;
        hazards.push({
          x: boss.x,
          y: boss.y,
          vx: Math.cos(angleToDrone) * spd,
          vy: Math.sin(angleToDrone) * spd,
          r: 19
        });
      }
    }

    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      hz.x += hz.vx * dt;
      hz.y += hz.vy * dt;
      if (Math.hypot(hz.x - drone.x, hz.y - drone.y) < hz.r + 28 && drone.stunTimer <= 0 && drone.bumpInvuln <= 0 && drone.evadeTimer <= 0) {
        hazards.splice(i, 1);
        drone.stunTimer = 0.85;
        sfxFizz();
        spawnParticles(drone.x, drone.y, '#22D3EE', 18, 200);
        addFloatText(drone.x, drone.y - 24, 'SURGE SPRAY! Rotors Splashed 0.8s!', '#A5F3FC', 19);
        continue;
      }
      if (hz.y > H + 36 || hz.x < -36 || hz.x > W + 36) hazards.splice(i, 1);
    }

    if (isMegaDamWave(w)) {
      stepMegaDamCargoShips(dt);
    } else {
      for (let i = beltItems.length - 1; i >= 0; i--) {
        const b = beltItems[i];
        b.x += b.vx * dt;
        b.bob += dt * 4;
        if (b.belt === 1 && b.x > CONVEYOR_END_X + 10) {
          b.x = CONVEYOR_START_X;
          if (isHarborPiersWave(w)) {
            b.kind = Math.random() < 0.72 ? 10 : 1;
          } else {
            const cnt100 = beltItems.filter((it) => it.kind === 100).length;
            b.kind = cnt100 < 3 ? 100 : (Math.random() < 0.52 ? 100 : 10);
          }
        } else if (b.belt === 2 && b.x < CONVEYOR_START_X - 10) {
          b.x = CONVEYOR_END_X;
          const cnt1 = beltItems.filter((it) => it.kind === 1).length;
          if (cnt1 < 4) b.kind = 1;
          else if (w.level >= 2 && Math.random() < 0.14) b.kind = 'eddy';
          else b.kind = Math.random() < 0.6 ? 1 : 10;
        }
      }
    }

    for (let i = airDrops.length - 1; i >= 0; i--) {
      const ad = airDrops[i];
      ad.t += dt;
      const u = Math.min(1, ad.t / ad.dur);
      const ease = 1 - Math.pow(1 - u, 2);
      ad.x = ad.startX + (ad.destX - ad.startX) * ease;
      ad.y = ad.startY + (ad.destY - ad.startY) * ease;
      if (u >= 1) {
        airDrops.splice(i, 1);
        if (ad.targetBay === 'boat') {
          if (ad.kind === 10) harborStory.boatTens += 1;
          else harborStory.boatOnes += 1;
          score += 10;
          spawnParticles(ad.destX, ad.destY, '#FDE047', 10, 145);
          addFloatText(ad.destX, ad.destY - 14, `+${ad.kind} BOAT`, '#FEF08A', 17);
        } else if (counts[ad.targetBay] < w.caps[ad.targetBay]) {
          counts[ad.targetBay] += 1;
          score += 10;
          spawnParticles(ad.destX, ad.destY, '#60A5FA', 8, 130);
          addFloatText(ad.destX, ad.destY - 14, `+${ad.kind}`, '#FFFFFF', 17);
        }
      }
    }
    stepHarborTwoStepEvents(dt, w);
    stepMegaDamAutoBundlingAndGusts(dt, w);
  }

  function stepMegaDamCargoShips(dt) {
    for (const sh of megaDam.ships) {
      sh.x += sh.vx * dt;
      if (sh.dir > 0 && sh.x > W + 220) sh.x -= 1520;
      else if (sh.dir < 0 && sh.x < -220) sh.x += 1520;
    }
    for (const b of beltItems) {
      const sh = megaDam.ships[b.shipIdx];
      if (!sh) continue;
      b.bob += dt * 3;
      b.x = sh.x + b.padDx;
      b.y = sh.y + Math.sin(worldClock * 2.6 + b.shipIdx) * 2.2;
      if (b.reloadT > 0) {
        b.reloadT = Math.max(0, b.reloadT - dt);
        if (b.reloadT <= 0) {
          b.kind = sh.slots[b.padIdx];
          if (b.x > 40 && b.x < W - 40) spawnParticles(b.x, b.y, '#FDE047', 8, 120);
        }
      }
    }
  }

  function stepMegaDamAutoBundlingAndGusts(dt, w) {
    if (!megaDam.active) return;
    if (megaDam.bundleFlashT > 0) megaDam.bundleFlashT = Math.max(0, megaDam.bundleFlashT - dt);
    if (megaDam.palletFlashT > 0) megaDam.palletFlashT = Math.max(0, megaDam.palletFlashT - dt);

    if (w.op === 'add' && airDrops.length === 0) {
      if (counts.o >= 10 && counts.t < w.caps.t) {
        counts.o -= 10;
        megaDam.bundleFlashT = 0.95;
        sfxBundleCompose(false);
        const srcX = FORGE_BAYS.o.x + 120, srcY = FORGE_BAYS.o.y + 104;
        const dstX = FORGE_BAYS.t.x + 140, dstY = FORGE_BAYS.t.y + 104;
        laserBeams.push({ x1: srcX, y1: srcY, x2: dstX, y2: dstY, life: 0.36 });
        airDrops.push({ kind: 10, startX: srcX, startY: srcY, x: srcX, y: srcY, destX: dstX, destY: dstY, t: 0, dur: 0.24, targetBay: 't' });
        score += 35;
        spawnParticles(srcX, srcY, '#38BDF8', 22, 220);
        addFloatText(660, 430, '⚡ COMPOSED NEW TEN! 10 BAGS → 1 [10] BUNDLE! +35', '#67E8F9', 20);
      } else if (counts.t >= 10 && counts.h < w.caps.h) {
        counts.t -= 10;
        megaDam.palletFlashT = 0.95;
        sfxBundleCompose(true);
        const srcX = FORGE_BAYS.t.x + 140, srcY = FORGE_BAYS.t.y + 104;
        const dstX = FORGE_BAYS.h.x + 140, dstY = FORGE_BAYS.h.y + 104;
        laserBeams.push({ x1: srcX, y1: srcY, x2: dstX, y2: dstY, life: 0.40 });
        airDrops.push({ kind: 100, startX: srcX, startY: srcY, x: srcX, y: srcY, destX: dstX, destY: dstY, t: 0, dur: 0.26, targetBay: 'h' });
        score += 50;
        spawnParticles(srcX, srcY, '#FACC15', 26, 250);
        addFloatText(500, 426, '🌟 COMPOSED NEW HUNDRED! 10 BUNDLES → 1 [100] PALLET! +50', '#FEF08A', 21);
      }
    }

    megaDam.gustCd -= dt;
    if (megaDam.gustCd <= 0) {
      megaDam.gustCd = 6.6;
      const gy = Math.max(304, Math.min(436, 312 + ((Math.round(worldClock * 37)) % 120)));
      megaDam.gustLanes.push({ y: gy, warnT: 1.35, fireT: 0.48, fired: false, evaded: false });
    }
    for (let i = megaDam.gustLanes.length - 1; i >= 0; i--) {
      const g = megaDam.gustLanes[i];
      if (g.warnT > 0) { g.warnT -= dt; continue; }
      if (!g.fired) { g.fired = true; playTone(260, 140, 0.24, 'sawtooth', 0.11); }
      g.fireT -= dt;
      if (Math.abs(drone.y - g.y) < 22) {
        if (drone.evadeTimer > 0 && !g.evaded) {
          g.evaded = true;
          score += 20;
          addFloatText(drone.x, drone.y - 28, '💨 EVADED OUTER-SEA TIDAL GUST! +20', '#67E8F9', 19);
        } else if (drone.evadeTimer <= 0 && drone.bumpInvuln <= 0 && drone.stunTimer <= 0 && drone.tumbleTimer <= 0) {
          drone.stunTimer = 0.68;
          drone.bumpInvuln = 1.05;
          sfxFizz();
          spawnParticles(drone.x, drone.y, '#67E8F9', 18, 210);
          addFloatText(drone.x, drone.y - 24, '🌊 OUTER-SEA TIDAL GUST! Right-Click / [E] to Evade!', '#A5F3FC', 19);
        }
      }
      if (g.fireT <= 0) megaDam.gustLanes.splice(i, 1);
    }
  }

  function stepHarborTwoStepEvents(dt, w) {
    if (!harborStory.active || harborStory.mode !== 'twostep') return;
    if (harborStory.boatDockFlash > 0) {
      harborStory.boatDockFlash = Math.max(0, harborStory.boatDockFlash - dt);
    }
    if (harborStory.stage === 2 && harborStory.boatY > harborStory.boatTargetY) {
      harborStory.boatY = Math.max(harborStory.boatTargetY, harborStory.boatY - 260 * dt);
    }
    if (harborStory.stage === 1 && airDrops.length === 0) {
      const northTot = counts.t * 10 + counts.o;
      const hs = w.harborSpec;
      if (northTot === hs.step1Total) {
        harborStory.stage = 2;
        harborStory.boatY = 760;
        harborStory.boatDockFlash = 1.4;
        score += 75;
        sfxBoatHorn();
        spawnParticles(472, 516, '#4ADE80', 26, 250);
        spawnParticles(923, 620, '#38BDF8', 22, 210);
        addFloatText(W / 2, 244, `⚓ STEP 1 LOCKED (${hs.step1Total} BAGS)! RESCUE BOAT ARRIVING AT ${hs.eastName}!`, '#4ADE80', 23);
      }
    }
  }

  function spawnBossArcadeAttack(hpRatio, rageMult) {
    bossFight.atkTimer = Math.max(0.66, (1.16 - bossFight.lessonIdx * 0.09) / rageMult);
    const pat = bossFight.atkStep % 4;
    bossFight.atkStep += 1;
    const baseAng = Math.atan2(drone.y - boss.y, drone.x - boss.x);

    if (pat === 0) {
      const spd = 335 + bossFight.lessonIdx * 28;
      bossFight.eddies.push({ x: boss.x, y: boss.y, vx: Math.cos(baseAng) * spd, vy: Math.sin(baseAng) * spd, r: 20, kind: 'ring', bounces: 0 });
      if (hpRatio < 0.55) {
        bossFight.eddies.push({ x: boss.x, y: boss.y, vx: Math.cos(baseAng + 0.24) * (spd - 30), vy: Math.sin(baseAng + 0.24) * (spd - 30), r: 16, kind: 'orb', bounces: 0 });
      }
      playTone(320, 175, 0.12, 'sawtooth', 0.10);
      return;
    }
    if (pat === 1) {
      const offsets = (hpRatio < 0.48 || bossFight.lessonIdx === 2) ? [-0.48, -0.24, 0, 0.24, 0.48] : [-0.30, 0, 0.30];
      const spd = 310 + bossFight.lessonIdx * 24;
      for (const off of offsets) {
        bossFight.eddies.push({ x: boss.x, y: boss.y, vx: Math.cos(baseAng + off) * spd, vy: Math.sin(baseAng + off) * spd, r: 16, kind: 'orb', bounces: 0 });
      }
      playTone(420, 210, 0.14, 'square', 0.09);
      return;
    }
    if (pat === 2) {
      const cross = bossFight.lessonIdx >= 1 || hpRatio < 0.62;
      const horizFirst = (bossFight.atkStep % 2) === 0;
      if (horizFirst || cross) {
        const ly = Math.max(185, Math.min(615, drone.y));
        bossFight.squallLanes.push({ vertical: false, pos: ly, warnT: 0.85, fireT: 0.40, fired: false });
      }
      if (!horizFirst || cross) {
        const lx = Math.max(145, Math.min(1135, drone.x));
        bossFight.squallLanes.push({ vertical: true, pos: lx, warnT: 0.85, fireT: 0.40, fired: false });
      }
      playTone(540, 760, 0.15, 'triangle', 0.10);
      return;
    }
    const spd = 285 + bossFight.lessonIdx * 22;
    for (const side of [-0.62, 0.62]) {
      const a = baseAng + side;
      bossFight.eddies.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 17, kind: 'spark', bounces: 2 });
    }
    playTone(280, 480, 0.12, 'sawtooth', 0.10);
  }

  function stepSingleBossEddyBounce(ed) {
    if (!ed.bounces || ed.bounces <= 0) return;
    let bounced = false;
    if (ed.x <= 78 && ed.vx < 0) { ed.x = 78; ed.vx = Math.abs(ed.vx); bounced = true; }
    else if (ed.x >= W - 78 && ed.vx > 0) { ed.x = W - 78; ed.vx = -Math.abs(ed.vx); bounced = true; }
    if (ed.y <= 156 && ed.vy < 0) { ed.y = 156; ed.vy = Math.abs(ed.vy); bounced = true; }
    else if (ed.y >= 654 && ed.vy > 0) { ed.y = 654; ed.vy = -Math.abs(ed.vy); bounced = true; }
    if (bounced) {
      ed.bounces -= 1;
      spawnParticles(ed.x, ed.y, '#FDE047', 6, 120);
    }
  }

  function updateBossEddiesAndSqualls(dt) {
    const invuln = drone.bumpInvuln > 0 || bossFight.freezeTimer > 0 || drone.evadeTimer > 0;
    for (let i = bossFight.eddies.length - 1; i >= 0; i--) {
      const ed = bossFight.eddies[i];
      ed.x += ed.vx * dt;
      ed.y += ed.vy * dt;
      stepSingleBossEddyBounce(ed);
      if (!invuln && Math.hypot(ed.x - drone.x, ed.y - drone.y) < ed.r + 24) {
        bossFight.eddies.splice(i, 1);
        if (hurtBossShield('🌀 WATER-SPOUT SPLASH! Press [Click / Space] to Disperse Spouts!')) return;
        continue;
      }
      if (ed.x < 24 || ed.x > W - 24 || ed.y < 96 || ed.y > H - 16) bossFight.eddies.splice(i, 1);
    }
    for (let i = bossFight.squallLanes.length - 1; i >= 0; i--) {
      const sq = bossFight.squallLanes[i];
      if (sq.warnT > 0) {
        sq.warnT -= dt;
        continue;
      }
      if (!sq.fired) { sq.fired = true; sfxHurricaneThrow(); shakeTime = Math.max(shakeTime, 0.14); }
      sq.fireT -= dt;
      const coord = sq.vertical ? drone.x : drone.y;
      const targetPos = sq.pos !== undefined ? sq.pos : sq.y;
      if (!invuln && Math.abs(coord - targetPos) < 25) {
        if (hurtBossShield('🌬️ TIDAL CROSS-SQUALL! Fly clear of dashed storm beams!')) return;
      }
      if (sq.fireT <= 0) bossFight.squallLanes.splice(i, 1);
    }
  }

  function updateBossMathStage(dt) {
    boss.x = 640 + Math.sin(worldClock * 1.15) * 330;
    boss.y = 222 + Math.cos(worldClock * 1.9) * 22;
    bossFight.atkTimer -= dt;
    if (bossFight.atkTimer <= 0) {
      bossFight.atkTimer = 2.15;
      const ang = Math.atan2(drone.y - boss.y, drone.x - boss.x);
      bossFight.eddies.push({ x: boss.x, y: boss.y + 18, vx: Math.cos(ang) * 145, vy: Math.sin(ang) * 145, r: 15, kind: 'orb', bounces: 0 });
    }
    if (bossFight.padFlashT > 0) {
      bossFight.shockR += 480 * dt;
      bossFight.padFlashT = Math.max(0, bossFight.padFlashT - dt);
      if (bossFight.padFlashT <= 0) {
        if (bossFight.litPadIdx !== -1) {
          bossFight.litPadIdx = -1;
          if (bossFight.beaconsLit >= 4) enterBossArcadeStage(false);
          else bossFight.volleyIdx += 1;
        } else if (bossFight.wrongPadIdx !== -1) {
          bossFight.wrongPadIdx = -1;
          const v = BOSS_VOLLEYS[bossFight.lessonIdx][bossFight.volleyIdx];
          if (v) {
            const corr = v.lanes[v.ans];
            const dists = v.lanes.filter((_, idx) => idx !== v.ans);
            const rebuilt = buildShuffledGate(v.prompt, corr, dists);
            v.lanes = rebuilt.lanes;
            v.ans = rebuilt.ans;
          }
        }
      }
    }
  }

  function updateBossSolarBoltsAndPowerups(dt) {
    for (let i = bossFight.solarBolts.length - 1; i >= 0; i--) {
      const b = bossFight.solarBolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const isSplit = b.kind === 'split';
      if (Math.hypot(b.x - boss.x, b.y - boss.y) <= (isSplit ? 78 : 68)) {
        bossFight.solarBolts.splice(i, 1);
        score += isSplit ? 25 : 15;
        spawnParticles(b.x, b.y, b.color, isSplit ? 18 : 9, isSplit ? 290 : 220);
        calmBossGale(b.dmg, b.x, b.y, isSplit ? '☀️ SOLAR BEAM! -1.5' : '', isSplit);
        if (bossFight.subPhase !== 'arcade') return;
        continue;
      }
      if (b.x < -40 || b.x > W + 40 || b.y < 40 || b.y > H + 40) bossFight.solarBolts.splice(i, 1);
    }

    for (let i = bossFight.sunOrbs.length - 1; i >= 0; i--) {
      const orb = bossFight.sunOrbs[i];
      if (!orb || bossFight.subPhase !== 'arcade') break;
      orb.pulse += dt * 5;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 170 || orb.x > W - 170) orb.vx *= -1;
      if (orb.y < 185 || orb.y > 595) orb.vy *= -1;
      if (Math.hypot(orb.x - drone.x, orb.y - drone.y) <= 52) {
        bossFight.sunOrbs.splice(i, 1);
        bossFight.tripleTimer = 6.5;
        bossFight.shields = Math.min(bossFight.maxShields, bossFight.shields + 1);
        score += 150;
        sfxWinWave();
        spawnParticles(orb.x, orb.y, '#FEF08A', 28, 280);
        addFloatText(orb.x, Math.max(175, orb.y - 26), '🌟 3X SOLAR-BLASTER +1 SHIELD!', '#FEF08A', 22);
      }
    }

    if (bossFight.turbineChargeCd > 0) {
      bossFight.turbineChargeCd = Math.max(0, bossFight.turbineChargeCd - dt);
    } else {
      const tb = BOSS_TURBINE_PADS[bossFight.chargedTurbineIdx];
      if (tb && bossFight.subPhase === 'arcade' && Math.hypot(tb.x - drone.x, tb.y - drone.y) <= 56) {
        bossFight.chargedTurbineIdx = (bossFight.chargedTurbineIdx + 1) % BOSS_TURBINE_PADS.length;
        bossFight.turbineChargeCd = bossFight.maxTurbineCd;
        score += 120;
        calmBossGale(8, tb.x, tb.y, `⚡ ${tb.label} SUN-TURBINE! -8`, true);
      }
    }
  }

  function updateBossArcadeStage(dt) {
    const hpRatio = bossFight.hp / Math.max(1, bossFight.maxHp);
    const rageMult = hpRatio < 0.35 ? 1.48 : hpRatio < 0.68 ? 1.22 : 1.0;
    const moveRate = (1.55 + bossFight.lessonIdx * 0.22) * rageMult;
    bossFight.moveTimer += dt * moveRate;
    const targetBx = 640 + Math.sin(bossFight.moveTimer * 1.06) * 395;
    const targetBy = 286 + Math.sin(bossFight.moveTimer * 1.68) * 112;
    boss.x += (targetBx - boss.x) * Math.min(1, dt * 6.5);
    boss.y += (targetBy - boss.y) * Math.min(1, dt * 6.5);

    if (drone.bumpInvuln <= 0 && bossFight.freezeTimer <= 0 && drone.evadeTimer <= 0 && Math.hypot(drone.x - boss.x, drone.y - boss.y) < SURGE_BUMP_R + 10) {
      if (hurtBossShield('🌀 EYE-WALL COLLISION!')) return;
      triggerDroneHurricaneThrow();
    }

    const wantShoot = pointerDown || Boolean(keys.Space || keys.Enter || keys.KeyZ || keys.KeyJ);
    if (wantShoot && bossFight.freezeTimer <= 0 && bossFight.fireCd <= 0) {
      fireDroneSolarBlaster();
    }

    bossFight.starTimer -= dt;
    if (bossFight.starTimer <= 0) {
      bossFight.starTimer = 4.2;
      if (bossFight.sunOrbs.length < 2) spawnBossTripleStarPowerup();
    }
    const barThresholds = [0.80, 0.60, 0.40, 0.20];
    for (let tIdx = 0; tIdx < barThresholds.length; tIdx++) {
      const bit = 1 << tIdx;
      if (hpRatio <= barThresholds[tIdx] && (bossFight.barStarsMask & bit) === 0) {
        bossFight.barStarsMask |= bit;
        spawnBossTripleStarPowerup();
      }
    }

    bossFight.atkTimer -= dt;
    if (bossFight.atkTimer <= 0) spawnBossArcadeAttack(hpRatio, rageMult);
    updateBossSolarBoltsAndPowerups(dt);
  }

  function updateBossBattle(dt) {
    if (boss.hitTimer > 0) {
      boss.hitTimer -= dt;
      if (boss.hitTimer <= 0 && bossFight.subPhase !== 'ko') boss.mood = 'idle';
    }
    if (bossFight.hitFlash > 0) bossFight.hitFlash = Math.max(0, bossFight.hitFlash - dt * 6.5);
    if (bossFight.fireCd > 0) bossFight.fireCd = Math.max(0, bossFight.fireCd - dt);
    if (bossFight.solarSplitCd > 0) bossFight.solarSplitCd = Math.max(0, bossFight.solarSplitCd - dt);
    if (bossFight.tripleTimer > 0) bossFight.tripleTimer = Math.max(0, bossFight.tripleTimer - dt);
    if (bossFight.pulseCd > 0) bossFight.pulseCd = Math.max(0, bossFight.pulseCd - dt);
    if (bossFight.sunAuraT > 0) bossFight.sunAuraT = Math.max(0, bossFight.sunAuraT - dt);
    if (bossFight.freezeTimer > 0) {
      bossFight.freezeTimer = Math.max(0, bossFight.freezeTimer - dt);
      if (bossFight.freezeTimer === 0 && bossFight.subPhase === 'arcade') {
        playTone(520, 1180, 0.14, 'triangle', 0.13);
        spawnParticles(drone.x, drone.y, '#67E8F9', 20, 250);
      }
    }
    if (bossFight.pulseRingR > 0) {
      bossFight.pulseRingR += 640 * dt;
      if (bossFight.pulseRingR > 210) bossFight.pulseRingR = 0;
    }
    bossFight.displayHp += (bossFight.hp - bossFight.displayHp) * Math.min(1, dt * 5.4);
    if (bossFight.subPhase === 'ko') {
      bossFight.displayHp = 0;
      bossFight.koTimer -= dt;
      bossFight.koPopTimer -= dt;
      if (bossFight.koPopTimer <= 0) {
        bossFight.koPopTimer = 0.13;
        const ex = boss.x + (Math.random() - 0.5) * 140, ey = boss.y + (Math.random() - 0.5) * 140;
        spawnParticles(ex, ey, '#FEF08A', 22, 300);
        spawnParticles(ex, ey, '#38BDF8', 16, 240);
        playTone(220 + Math.random() * 340, 90, 0.10, 'triangle', 0.11);
      }
      if (bossFight.koTimer <= 0) {
        bossFight.active = false;
        pointerDown = false;
        const meta = LESSON_BOSS_META[bossFight.lessonIdx];
        phase = meta.nextWaveIdx >= 0 ? 'lessonclear' : 'victory';
      }
      return;
    }
    if (bossFight.freezeTimer <= 0) updateDroneFlight2D(dt);
    updateBossEddiesAndSqualls(dt);
    if (bossFight.subPhase === 'math') updateBossMathStage(dt);
    else if (bossFight.subPhase === 'arcade') updateBossArcadeStage(dt);
  }

  function update(dt) {
    updateAmbientEffects(dt);
    if (calmMode || phase === 'waveclear' || phase === 'lessonclear' || phase === 'victory') return;
    if (phase === 'title') {
      drone.x = 430 + Math.cos(worldClock * 1.1) * 120;
      drone.y = 385 + Math.sin(worldClock * 2.2) * 38;
      boss.x = 920 + Math.cos(worldClock * 0.72) * 165;
      boss.y = 310 + Math.sin(worldClock * 0.95) * 145;
      for (const b of beltItems) {
        b.x += b.vx * dt * 0.6;
        if (b.belt === 1 && b.x > CONVEYOR_END_X + 10) b.x = CONVEYOR_START_X;
        if (b.belt === 2 && b.x < CONVEYOR_START_X - 10) b.x = CONVEYOR_END_X;
      }
      return;
    }
    if (phase === 'gatedash') {
      updateSkyGateDash(dt);
      return;
    }
    if (phase === 'boss') {
      updateBossBattle(dt);
      return;
    }

    const w = WAVES[waveIdx];
    stormTimer -= dt;
    if (stormTimer <= 0) {
      stormTimer = 65;
      hurtShield('Storm Surge Hit! Keep building—docked blocks preserved!');
    }
    updateDroneFlight2D(dt);
    updateBeltsHazardsAndDrops(dt, w);
  }

  function drawCoastalPalmCrown(px, py, radius) {
    const sway = Math.sin(worldClock * 3.1 + px * 0.02) * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sway);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    ctx.beginPath(); ctx.arc(5, 6, radius * 0.85, 0, Math.PI * 2); ctx.fill();
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = f % 2 === 0 ? '#15803D' : '#16A34A';
      ctx.beginPath();
      ctx.ellipse(radius * 0.52, 0, radius * 0.56, radius * 0.19, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#78350F';
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTopCoastalRoadBand(topCol, botCol, dashCol) {
    const roadG = ctx.createLinearGradient(0, 0, 0, 110);
    roadG.addColorStop(0, topCol);
    roadG.addColorStop(1, botCol);
    ctx.fillStyle = roadG;
    ctx.fillRect(0, 0, W, 110);
    ctx.strokeStyle = dashCol;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([22, 18]);
    ctx.beginPath(); ctx.moveTo(0, 98); ctx.lineTo(W, 98); ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHarborMarinaBackdrop() {
    drawTopCoastalRoadBand('#0F172A', '#1E293B', 'rgba(56, 189, 248, 0.45)');

    const bayG = ctx.createLinearGradient(0, 304, 0, H);
    bayG.addColorStop(0, '#0E7490');
    bayG.addColorStop(0.38, '#0284C7');
    bayG.addColorStop(0.76, '#0369A1');
    bayG.addColorStop(1, '#082F49');
    ctx.fillStyle = bayG;
    ctx.fillRect(0, 304, W, H - 304);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 2;
    for (let wy = 338; wy <= 666; wy += 36) {
      const drift = Math.sin(worldClock * 1.9 + wy * 0.04) * 18;
      for (let wx = 30 + drift; wx < W - 40; wx += 150) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 32, wy - 4.5, wx + 64, wy);
        ctx.stroke();
      }
    }

    for (const [bx, by, col] of [[46, 548, '#EF4444'], [1234, 562, '#22C55E']]) {
      const bob = Math.sin(worldClock * 3.4 + bx) * 3;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(bx, by + bob + 3, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by + bob, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  function drawHarborMarinaWharf() {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 47, 73, 0.48)';
    ctx.fillRect(0, 310, W, 16);

    const wharfG = ctx.createLinearGradient(0, 104, 0, 312);
    wharfG.addColorStop(0, '#78553A');
    wharfG.addColorStop(0.5, '#6B482E');
    wharfG.addColorStop(1, '#583922');
    ctx.fillStyle = wharfG;
    ctx.fillRect(0, 104, W, 208);

    ctx.strokeStyle = 'rgba(30, 15, 6, 0.44)';
    ctx.lineWidth = 1.3;
    for (let py = 120; py < 306; py += 18) {
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 303, W, 10);

    for (const gx of [LAUNCH_BTN.x - 38, PRISM.x - 42, RECYCLER.x - 38]) {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(gx, 304, 78, 24, 4); ctx.fill(); ctx.stroke();
    }

    for (let cx = 36; cx < W - 28; cx += 92) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cx - 8, 304, 16, 7, 3); ctx.fill(); ctx.stroke();
    }

    // Red-and-white Harbor Point Lighthouse beacon on upper-right headland
    const lx = 1236, ly = 142;
    const beamAng = Math.sin(worldClock * 1.4) * 0.45 + 2.35;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 135, beamAng - 0.24, beamAng + 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawOuterHarborSeaBackdrop() {
    const skyG = ctx.createLinearGradient(0, 0, 0, 108);
    skyG.addColorStop(0, '#020617');
    skyG.addColorStop(1, '#082F49');
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, W, 108);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 104); ctx.lineTo(W, 104); ctx.stroke();

    const seaG = ctx.createLinearGradient(0, 104, 0, H);
    seaG.addColorStop(0, '#082F49');
    seaG.addColorStop(0.45, '#0C4A6E');
    seaG.addColorStop(0.82, '#075985');
    seaG.addColorStop(1, '#020617');
    ctx.fillStyle = seaG;
    ctx.fillRect(0, 104, W, H - 104);

    // Animated open-ocean storm swells & whitecap crests
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.20)';
    ctx.lineWidth = 2.2;
    for (let wy = 132; wy <= 658; wy += 42) {
      const shift = Math.sin(worldClock * 2.3 + wy * 0.05) * 24;
      for (let wx = 20 + shift; wx < W - 30; wx += 140) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 34, wy - 5.5, wx + 68, wy);
        ctx.stroke();
      }
    }

    // Glowing offshore shipping-lane channel corridors (Eastbound 100s/10s & Westbound 10s/1s)
    ctx.save();
    for (const [ly, col] of [[162, 'rgba(250, 204, 21, 0.28)'], [254, 'rgba(56, 189, 248, 0.28)']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(16, ly - 38); ctx.lineTo(W - 16, ly - 38);
      ctx.moveTo(16, ly + 38); ctx.lineTo(W - 16, ly + 38);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Bird's-eye Coastal Boulevard (top), Golden Sandy Beach (middle), and Crashing Stormy Ocean Surf (bottom)
  function drawBirdsEyeCityBelow(scrollOffset = 0) {
    if (phase !== 'title' && isMegaDamWave()) {
      drawOuterHarborSeaBackdrop();
      return;
    }
    if (phase !== 'title' && isHarborPiersWave()) {
      drawHarborMarinaBackdrop();
      return;
    }
    drawTopCoastalRoadBand('#1E293B', '#334155', 'rgba(250, 204, 21, 0.55)');

    // 2. Sunlit Windswept Golden Sandy Beach (y = 308..646)
    const sandG = ctx.createLinearGradient(0, 308, 0, 656);
    sandG.addColorStop(0, '#DFBE82');
    sandG.addColorStop(0.42, '#EAD09D');
    sandG.addColorStop(0.78, '#C9A063');
    sandG.addColorStop(1, '#8C6B3F');
    ctx.fillStyle = sandG;
    ctx.fillRect(0, 308, W, 352);

    // Subtle wind-blown beach sand ripples & scattered coastal shells
    ctx.strokeStyle = 'rgba(146, 102, 49, 0.18)';
    ctx.lineWidth = 2;
    const rippleShift = (scrollOffset * 0.35) % 160;
    for (let ry = 344; ry <= 438; ry += 31) {
      for (let rx = -120 - rippleShift; rx < W + 120; rx += 160) {
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 46, ry - 6, rx + 92, ry + 1);
        ctx.stroke();
      }
    }
    for (const [sx, sy, col] of [[74, 434, '#FEF3C7'], [190, 422, '#FDE68A'], [462, 398, '#FED7AA'], [832, 412, '#FEF3C7'], [1096, 434, '#FBCFE8'], [1226, 488, '#FEF3C7']]) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Crashing Stormy Ocean Surf & Shoreline Foam (y = 630..720)
    const seaG = ctx.createLinearGradient(0, 628, 0, H);
    seaG.addColorStop(0, '#0E7490');
    seaG.addColorStop(0.45, '#0369A1');
    seaG.addColorStop(1, '#082F49');
    ctx.fillStyle = seaG;
    ctx.fillRect(0, 634, W, H - 634);

    for (let band = 0; band < 3; band++) {
      const surgeY = 638 + band * 22 + Math.sin(worldClock * 2.7 + band * 1.4) * 5.5;
      ctx.fillStyle = band === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(165, 243, 252, 0.26)';
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let wx = 0; wx <= W + 40; wx += 40) {
        const wy = surgeY + Math.sin(wx * 0.022 + worldClock * 3.4 + band * 1.9 + scrollOffset * 0.01) * 5;
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawRooftopForgeHelideck() {
    if (phase !== 'title' && isMegaDamWave()) return;
    if (phase !== 'title' && isHarborPiersWave()) {
      drawHarborMarinaWharf();
      return;
    }
    ctx.save();
    // Boardwalk drop-shadow cast onto upper sandy beach
    ctx.fillStyle = 'rgba(78, 46, 18, 0.34)';
    ctx.fillRect(0, 310, W, 15);

    // Classic Wooden Coastal Boardwalk Promenade (y = 104..312)
    const woodG = ctx.createLinearGradient(0, 104, 0, 312);
    woodG.addColorStop(0, '#A57449');
    woodG.addColorStop(0.5, '#93633B');
    woodG.addColorStop(1, '#7F522E');
    ctx.fillStyle = woodG;
    ctx.fillRect(0, 104, W, 208);

    // Individual vertical cedar boardwalk planks + nail rows
    for (let px = 0; px < W; px += 20) {
      if ((px / 20) % 3 === 0) {
        ctx.fillStyle = 'rgba(254, 243, 199, 0.07)';
        ctx.fillRect(px, 106, 19, 204);
      } else if ((px / 20) % 4 === 1) {
        ctx.fillStyle = 'rgba(41, 21, 8, 0.10)';
        ctx.fillRect(px, 106, 19, 204);
      }
      ctx.strokeStyle = 'rgba(45, 24, 10, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(px, 104); ctx.lineTo(px, 312); ctx.stroke();
    }
    ctx.fillStyle = '#5C3A1E';
    ctx.fillRect(0, 104, W, 7);
    ctx.fillRect(0, 305, W, 8);

    // 3 Wooden Beach-Access Stairways stepping down onto the sand toward the 3 mid-beach pads
    for (const sx of [LAUNCH_BTN.x - 36, PRISM.x - 40, RECYCLER.x - 36]) {
      const sw = sx === PRISM.x - 40 ? 80 : 72;
      ctx.fillStyle = '#8C5D36';
      ctx.strokeStyle = '#4A2C14';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(sx, 306, sw, 24, 4); ctx.fill(); ctx.stroke();
      for (let st = 1; st <= 3; st++) {
        ctx.beginPath(); ctx.moveTo(sx + 3, 306 + st * 6); ctx.lineTo(sx + sw - 3, 306 + st * 6); ctx.stroke();
      }
    }

    // White nautical boardwalk rope & bollard posts along the seaside boardwalk edge
    for (let bx = 24; bx < W - 16; bx += 68) {
      if (Math.abs(bx - LAUNCH_BTN.x) < 44 || Math.abs(bx - PRISM.x) < 48 || Math.abs(bx - RECYCLER.x) < 44) continue;
      if (bx + 68 < W - 16 && Math.abs(bx + 68 - LAUNCH_BTN.x) >= 44 && Math.abs(bx + 68 - PRISM.x) >= 48 && Math.abs(bx + 68 - RECYCLER.x) >= 44) {
        ctx.strokeStyle = '#E7D3B0';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, 309);
        ctx.quadraticCurveTo(bx + 34, 316, bx + 68, 309);
        ctx.stroke();
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(bx, 309, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Swaying coastal palm trees framing the boardwalk corners
    drawCoastalPalmCrown(38, 114, 24);
    drawCoastalPalmCrown(1242, 114, 25);
    drawCoastalPalmCrown(1244, 294, 22);
    ctx.restore();
  }

  function drawSandbagStrapsAndBadge(spec) {
    ctx.strokeStyle = spec.strapColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-spec.halfW, -spec.strapY); ctx.lineTo(spec.halfW, -spec.strapY);
    ctx.moveTo(-spec.halfW, spec.strapY); ctx.lineTo(spec.halfW, spec.strapY);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = spec.rimColor || spec.strapColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-spec.badgeW / 2, -spec.badgeH / 2, spec.badgeW, spec.badgeH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.textColor;
    ctx.font = `900 ${spec.fontPx}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(spec.label, 0, spec.fontPx * 0.36);
  }

  const BURLAP_SHADES = ['#D8AA6A', '#C89652', '#E2BD82', '#CFA05C'];

  function drawBurlapWallSandbag(cx, cy, bw, bh, tone = 0) {
    const hw = bw * 0.5;
    const hh = bh * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(28, 16, 6, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0.8, 1.8, hw * 0.96, hh * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = BURLAP_SHADES[tone & 3];
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.78, -hh * 0.86);
    ctx.quadraticCurveTo(0, -hh * 0.68, hw * 0.72, -hh * 0.84);
    ctx.quadraticCurveTo(hw * 1.04, 0, hw * 0.72, hh * 0.86);
    ctx.quadraticCurveTo(0, hh * 1.04, -hw * 0.78, hh * 0.86);
    ctx.quadraticCurveTo(-hw * 1.06, 0, -hw * 0.78, -hh * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.58, -hh * 0.44);
    ctx.quadraticCurveTo(0, -hh * 0.30, hw * 0.50, -hh * 0.44);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120, 53, 15, 0.42)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.52, hh * 0.14);
    ctx.lineTo(hw * 0.44, hh * 0.14);
    ctx.stroke();

    // Cinched twine tie-neck & flared burlap ear on right end
    ctx.fillStyle = BURLAP_SHADES[(tone + 1) & 3];
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(hw * 0.72, -hh * 0.30);
    ctx.lineTo(hw * 1.05, -hh * 0.52);
    ctx.lineTo(hw * 1.05, hh * 0.52);
    ctx.lineTo(hw * 0.72, hh * 0.30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hw * 0.71, -hh * 0.40);
    ctx.lineTo(hw * 0.71, hh * 0.40);
    ctx.stroke();
    ctx.restore();
  }

  function drawSandbagPallet100() {
    // Slatted timber quarry pallet stacked with 3 staggered rows of tied burlap sandbags
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(-25, -24, 50, 48, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#92400E';
    for (let sy = -19; sy <= 17; sy += 9) {
      ctx.fillRect(-26, sy, 52, 4);
    }
    for (let r = -1; r <= 1; r++) {
      const xOff = r === 0 ? 1.5 : -1.5;
      for (let c = -1; c <= 1; c++) {
        drawBurlapWallSandbag(c * 14 + xOff, r * 12, 14.5, 10.5, (r + c + 4) & 3);
      }
    }
    drawSandbagStrapsAndBadge({ halfW: 23, strapY: 11, strapColor: '#38BDF8', rimColor: '#FACC15', badgeW: 40, badgeH: 22, label: '100', fontPx: 16, textColor: '#FEF08A' });
  }

  function drawSandbagBundle10() {
    // 5 visibly stacked plump burlap sandbags strapped together into a 10-pack bundle
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-14, -23, 28, 46, 7); ctx.fill(); ctx.stroke();
    let idx = 0;
    for (let r = -16; r <= 16; r += 8) {
      drawBurlapWallSandbag(0, r, 23.5, 8.2, idx++);
    }
    drawSandbagStrapsAndBadge({ halfW: 13, strapY: 12, strapColor: '#22D3EE', rimColor: '#7DD3FC', badgeW: 26, badgeH: 20, label: '10', fontPx: 14.5, textColor: '#FFFFFF' });
  }

  function drawSingleSandbag1() {
    // Plump woven-burlap quarry sandbag with flared top tie-ears, twine cord wrap & number tag
    ctx.fillStyle = '#C89652';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -11);
    ctx.lineTo(-9, -16);
    ctx.lineTo(0, -13.5);
    ctx.lineTo(9, -16);
    ctx.lineTo(6, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D8AA6A';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-9.5, -10.5);
    ctx.quadraticCurveTo(0, -12.5, 9.5, -10.5);
    ctx.quadraticCurveTo(15.5, 1, 11.5, 13.5);
    ctx.quadraticCurveTo(0, 16.5, -11.5, 13.5);
    ctx.quadraticCurveTo(-15.5, 1, -9.5, -10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(-8.5, -10); ctx.lineTo(8.5, -10); ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.roundRect(-9, -5.5, 18, 17, 4.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1', 0, 8);
  }

  function drawBlockShapeTopDown(x, y, kind, scale = 1, caged = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    if (kind === 100) { ctx.beginPath(); ctx.roundRect(-22, -20, 48, 48, 7); ctx.fill(); }
    else if (kind === 10) { ctx.beginPath(); ctx.roundRect(-10, -21, 24, 46, 7); ctx.fill(); }
    else if (kind === 1) { ctx.beginPath(); ctx.ellipse(1, 2, 13, 14, 0, 0, Math.PI * 2); ctx.fill(); }

    if (kind === 100) {
      drawSandbagPallet100();
    } else if (kind === 10) {
      drawSandbagBundle10();
    } else if (kind === 1) {
      drawSingleSandbag1();
    } else if (kind === 'eddy' || kind === 'fizz') {
      ctx.save();
      ctx.rotate(worldClock * 5);
      ctx.fillStyle = '#0891B2';
      ctx.strokeStyle = '#A5F3FC';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0.4, Math.PI * 1.65); ctx.stroke();
      ctx.restore();
    }
    if (caged) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-26, -26, 52, 52);
      ctx.setLineDash([]);
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UNBUNDLE!', 0, -29);
    }
    ctx.restore();
  }

  function drawUConveyorFrame() {
    const x0 = CONVEYOR_START_X - 16;
    const x1 = CONVEYOR_END_X;
    const midY = (BELT1_Y + BELT2_Y) * 0.5;
    const midR = (BELT2_Y - BELT1_Y) * 0.5;
    const beltW = BELT_HALF_H * 2;

    ctx.save();
    // Steel support trestle legs resting on the wooden boardwalk
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    for (let lx = x0 + 55; lx <= x1 - 35; lx += 145) {
      ctx.beginPath();
      ctx.roundRect(lx - 7, BELT1_Y - BELT_HALF_H - 6, 14, (BELT2_Y - BELT1_Y) + beltW + 12, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Continuous U-loop steel conveyor casing + rubber belt path (emerging from truck -> 180 deg bend -> returning)
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = beltW + 7;
    ctx.beginPath();
    ctx.moveTo(x0, BELT1_Y);
    ctx.lineTo(x1, BELT1_Y);
    ctx.arc(x1, midY, midR, -Math.PI / 2, Math.PI / 2, false);
    ctx.lineTo(x0, BELT2_Y);
    ctx.stroke();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = beltW - 1;
    ctx.stroke();

    // Animated roller slats & directional chevrons along both straight lanes
    const slatStep = 36;
    for (const [by, dir] of [[BELT1_Y, 1], [BELT2_Y, -1]]) {
      const slatOff = ((worldClock * 88 * dir) % slatStep + slatStep) % slatStep;
      for (let sx = x0 + 16 + slatOff; sx < x1 - 6; sx += slatStep) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, by - BELT_HALF_H + 5);
        ctx.lineTo(sx, by + BELT_HALF_H - 5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 4 * dir, by - 7);
        ctx.lineTo(sx + 5 * dir, by);
        ctx.lineTo(sx - 4 * dir, by + 7);
        ctx.stroke();
      }
    }

    // Animated radial rollers around the 180-degree right-hand turnaround bend
    const arcSpin = (worldClock * 1.95) % (Math.PI / 4);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    for (let a = -Math.PI / 2 + arcSpin; a <= Math.PI / 2; a += Math.PI / 4) {
      ctx.beginPath();
      ctx.moveTo(x1 + Math.cos(a) * (midR - BELT_HALF_H + 5), midY + Math.sin(a) * (midR - BELT_HALF_H + 5));
      ctx.lineTo(x1 + Math.cos(a) * (midR + BELT_HALF_H - 5), midY + Math.sin(a) * (midR + BELT_HALF_H - 5));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawConveyorFeedHopper() {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(234, BELT1_Y - BELT_HALF_H - 6, 44, (BELT2_Y - BELT1_Y) + BELT_HALF_H * 2 + 12, 8);
    ctx.fill();
    ctx.stroke();
  }

  function drawVehicleRoofLabelBadge(text, rimCol, textCol, wBox) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(138 - wBox / 2, 118, wBox, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = textCol;
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 138, 132);
  }

  function drawQuarryTruckOnBoardwalk() {
    const harborMode = phase !== 'title' && isHarborPiersWave();
    ctx.save();
    drawConveyorFeedHopper();

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(250, BELT1_Y - 19, 28, 38);
    ctx.fillRect(250, BELT2_Y - 19, 28, 38);

    ctx.fillStyle = 'rgba(28, 16, 6, 0.44)';
    ctx.beginPath();
    ctx.roundRect(14, 159, 252, 108, 22);
    ctx.fill();

    const tImg = ART.quarryTruck;
    if (tImg && tImg.complete && tImg.naturalWidth > 0) {
      ctx.drawImage(tImg, 8, 152, 256, 105);
    } else {
      ctx.fillStyle = '#EAB308';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(14, 162, 88, 86, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0D9488';
      ctx.beginPath(); ctx.roundRect(102, 158, 154, 94, 8); ctx.fill(); ctx.stroke();
    }

    const beaconAlpha = (0.35 + 0.65 * Math.abs(Math.sin(worldClock * 7.5))).toFixed(3);
    ctx.fillStyle = `rgba(251, 191, 36, ${beaconAlpha})`;
    for (const by of [181, 228]) {
      ctx.beginPath(); ctx.arc(88, by, 9, 0, Math.PI * 2); ctx.fill();
    }
    drawVehicleRoofLabelBadge(
      harborMode ? '🚛 HARBOR SUPPLY TRUCK' : '🚛 QUARRY SANDBAG TRUCK',
      harborMode ? '#38BDF8' : '#FACC15',
      harborMode ? '#BAE6FD' : '#FEF08A',
      harborMode ? 176 : 168
    );
    ctx.restore();
  }

  function drawSingleSailingCargoFreighter(sh, sIdx) {
    const bobY = Math.sin(worldClock * 2.6 + sIdx) * 2.2;
    const cy = sh.y + bobY;
    ctx.save();
    ctx.translate(sh.x, cy);
    ctx.scale(sh.dir, 1);

    // Bow V-wake & stern propeller wash in open ocean water
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.50)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(FREIGHTER_W * 0.46, 0);
    ctx.lineTo(FREIGHTER_W * 0.24, -FREIGHTER_H * 0.56);
    ctx.moveTo(FREIGHTER_W * 0.46, 0);
    ctx.lineTo(FREIGHTER_W * 0.24, FREIGHTER_H * 0.56);
    ctx.stroke();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-FREIGHTER_W * 0.54, 0, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const fImg = ART.cargoFreighter;
    if (fImg && fImg.complete && fImg.naturalWidth > 0) {
      ctx.drawImage(fImg, -FREIGHTER_W / 2, -FREIGHTER_H / 2, FREIGHTER_W, FREIGHTER_H);
    } else {
      ctx.fillStyle = '#0F766E';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-FREIGHTER_W / 2, -FREIGHTER_H / 2, FREIGHTER_W, FREIGHTER_H, 28); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMegaDamSailingCargoShips() {
    megaDam.ships.forEach((sh, sIdx) => drawSingleSailingCargoFreighter(sh, sIdx));
    const hoveredHit = phase === 'forge' && !drone.held ? findHoveredBeltItem(drone.x, drone.y, 58) : null;
    for (const b of beltItems) {
      if (b.x < -30 || b.x > W + 30) continue;
      if (b.reloadT && b.reloadT > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }
      if (hoveredHit && hoveredHit.item === b) {
        ctx.save();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, 33 + Math.sin(worldClock * 12) * 2.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      const caged = (b.kind === 100 || b.kind === 10) && isBlockCaged(b.kind);
      drawBlockShapeTopDown(b.x, b.y, b.kind, 0.94, caged);
    }
  }

  function drawTopDownConveyorBelts() {
    if (phase !== 'title' && isMegaDamWave()) {
      drawMegaDamSailingCargoShips();
      return;
    }
    drawUConveyorFrame();

    const hoveredHit = phase === 'forge' && !drone.held ? findHoveredBeltItem(drone.x, drone.y, 58) : null;
    for (const b of beltItems) {
      if (b.x < CONVEYOR_START_X - 8 || b.x > CONVEYOR_END_X + 14) continue;
      if (hoveredHit && hoveredHit.item === b) {
        ctx.save();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 33 + Math.sin(worldClock * 12) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const caged = (b.kind === 100 || b.kind === 10) && isBlockCaged(b.kind);
      drawBlockShapeTopDown(b.x, b.y, b.kind, 1, caged);
    }

    drawQuarryTruckOnBoardwalk();
  }

  function drawTimberBeachMat(cx, cy, halfW, halfH) {
    ctx.save();
    ctx.fillStyle = 'rgba(92, 58, 28, 0.28)';
    ctx.beginPath(); ctx.roundRect(cx - halfW + 4, cy - halfH + 5, halfW * 2, halfH * 2, 10); ctx.fill();
    ctx.fillStyle = '#8C5E37';
    ctx.strokeStyle = '#4A2C14';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - halfW, cy - halfH, halfW * 2, halfH * 2, 9); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(45, 24, 10, 0.35)';
    ctx.lineWidth = 1.2;
    for (let px = cx - halfW + 14; px < cx + halfW; px += 14) {
      ctx.beginPath(); ctx.moveTo(px, cy - halfH + 2); ctx.lineTo(px, cy + halfH - 2); ctx.stroke();
    }
    ctx.restore();
  }

  function fillFittedText(text, x, y, maxW, maxPx, weight = 900) {
    const str = String(text || '');
    const minPx = Math.max(9.5, Math.round(maxPx * 0.68));
    let px = maxPx;
    ctx.textAlign = 'center';
    while (px > minPx) {
      ctx.font = `${weight} ${px}px system-ui, sans-serif`;
      if (ctx.measureText(str).width <= maxW) break;
      px -= 0.5;
    }
    ctx.font = `${weight} ${px}px system-ui, sans-serif`;
    ctx.fillText(str, x, y, maxW);
    return px;
  }

  function getWaveUnbundleNeed(w) {
    if (harborStory.active && harborStory.mode === 'twostep') {
      if (harborStory.stage === 1) return null;
      const hs = w.harborSpec;
      const boatRem = hs.transferC - (harborStory.boatTens * 10 + harborStory.boatOnes);
      const needOnes = boatRem > 0 ? (boatRem % 10) : 0;
      if (needOnes > 0 && counts.o < needOnes && counts.t >= 1) {
        return {
          kind: 10,
          step1: `Rescue Boat needs ${hs.transferC} bags (only ${counts.o} single bag${counts.o === 1 ? '' : 's'} on Pier)! Grab 1 [10] → Drop at UNBUNDLE STATION!`
        };
      }
      return null;
    }
    const tot = counts.h * 100 + counts.t * 10 + counts.o;
    if (counts.h > w.caps.h) {
      const needRemove = tot - w.target >= 100;
      return {
        kind: 100,
        step1: needRemove
          ? `${counts.h} Pallets > MAX ${w.caps.h}! Return [100] to QUARRY & Drop 1 [100] on UNBUNDLE PAD!`
          : `${counts.h} Pallets > MAX ${w.caps.h}! Pick up 1 [100] Pallet → Drop on UNBUNDLE PAD (ten 10s)!`
      };
    }
    if (w.caps.t < 30 && (counts.t > w.caps.t || (counts.t >= w.caps.t && tot < w.target))) {
      return {
        kind: 10,
        step1: `10s Levee hit MAX ${w.caps.t}! Grab 1 [10] Bundle → Drop on UNBUNDLE PAD (ten 1s)!`
      };
    }
    if (tot > w.target) {
      const rem = tot - w.target;
      const needO = rem % 10;
      const needT = Math.floor((rem % 100) / 10);
      if (counts.o < needO) {
        if (counts.t >= 1) {
          return {
            kind: 10,
            step1: `Only ${counts.o} single bag${counts.o === 1 ? '' : 's'}! Grab 1 [10] Bundle → Drop on UNBUNDLE PAD (ten 1s)!`
          };
        }
        if (counts.h >= 1) {
          return {
            kind: 100,
            step1: 'Grab 1 [100] Pallet → Drop on UNBUNDLE PAD (makes ten 10s)!'
          };
        }
      }
      if (counts.t < needT && counts.h >= 1) {
        return {
          kind: 100,
          step1: 'Grab 1 [100] Pallet → Drop on UNBUNDLE PAD to get 10 Ten-Bundles!'
        };
      }
    }
    return null;
  }

  function drawLeoUnbundleBeachBanner(w) {
    const need = getWaveUnbundleNeed(w);
    const holdingSplittable = Boolean(drone.held && (drone.held.kind === 100 || drone.held.kind === 10));
    const overPrism = Math.hypot(drone.x - PRISM.x, drone.y - PRISM.y) <= PRISM.r + 34;
    const highlight = Boolean(need || (holdingSplittable && (overPrism || isBlockCaged(drone.held.kind))));

    if (holdingSplittable && highlight && !overPrism) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -worldClock * 42;
      ctx.beginPath();
      ctx.moveTo(drone.x, drone.y);
      ctx.lineTo(PRISM.x, PRISM.y);
      ctx.stroke();
      ctx.restore();
    }

    let msg = 'LEO\'S TIP: Drop [100] or [10] at UNBUNDLE STATION to split · Right-Click / [E] = Evasive Maneuver!';
    if (holdingSplittable && overPrism) {
      msg = `LEO @ HQ: CLICK / TAP / PRESS [SPACE] NOW SO THE CREW UNBUNDLES [${drone.held.kind}] INTO 10 ${drone.held.kind === 100 ? 'BUNDLES (10s)' : 'SINGLE BAGS (1s)'}!`;
    } else if (holdingSplittable && highlight) {
      msg = `LEO @ HQ (STEP 2/3): FLY YOUR [${drone.held.kind}] TO THE CENTER UNBUNDLE STATION & CLICK / SPACE TO SPLIT!`;
    } else if (need) {
      msg = `LEO'S UNBUNDLE GUIDE: ${need.step1}`;
    }

    ctx.save();
    ctx.fillStyle = highlight ? 'rgba(120, 53, 15, 0.94)' : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = highlight ? '#FDE047' : '#38BDF8';
    ctx.lineWidth = highlight ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.roundRect(164, 289, 952, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = highlight ? '#FEF08A' : '#E2E8F0';
    fillFittedText(msg, 640, 304, 928, 11.5, 900);
    ctx.restore();
  }

  function drawUnbundleWorkStation(w) {
    const overPrism = Math.hypot(drone.x - PRISM.x, drone.y - PRISM.y) <= PRISM.r + 34;
    const need = getWaveUnbundleNeed(w);
    const workBurst = stationFx.unbundleAnimT > 0;
    const activeGlow = Boolean(need || overPrism || workBurst);
    const sw = 204, sh = 119;
    const jiggle = workBurst ? Math.sin(stationFx.unbundleAnimT * 36) * 2.2 : 0;

    ctx.save();
    ctx.translate(PRISM.x + jiggle, PRISM.y);
    ctx.fillStyle = 'rgba(41, 21, 8, 0.34)';
    ctx.beginPath(); ctx.roundRect(-sw / 2 + 4, -sh / 2 + 6, sw, sh, 14); ctx.fill();

    const uImg = ART.unbundleStation;
    if (uImg && uImg.complete && uImg.naturalWidth > 0) {
      ctx.drawImage(uImg, -sw / 2, -sh / 2, sw, sh);
    } else {
      drawTimberBeachMat(0, 0, 96, 56);
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const [wx, vest] of [[-52, '#F97316'], [52, '#84CC16']]) {
        ctx.fillStyle = vest;
        ctx.beginPath(); ctx.ellipse(wx, 0, 14, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(wx, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    if (activeGlow) {
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 16;
    }
    ctx.strokeStyle = overPrism ? '#FFFFFF' : '#FACC15';
    ctx.lineWidth = activeGlow ? 3.4 : 2.2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -worldClock * (workBurst ? 90 : 28);
    ctx.beginPath();
    ctx.arc(0, 0, 32 + Math.sin(worldClock * 7) * (activeGlow ? 2.2 : 0.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    if (workBurst) {
      for (let k = 0; k < 4; k++) {
        const a = worldClock * 11 + k * (Math.PI / 2);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 22, a, a + 0.65);
        ctx.stroke();
      }
    } else if (activeGlow) {
      const waveR = 14 + ((worldClock * 22) % 10);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.lineWidth = 2;
      for (const wx of [-48, 48]) {
        ctx.beginPath(); ctx.arc(wx, 0, waveR, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();

    if (phase !== 'title') {
      ctx.save();
      ctx.fillStyle = activeGlow ? 'rgba(120, 53, 15, 0.96)' : 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = overPrism ? '#FFFFFF' : '#FACC15';
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.roundRect(PRISM.x - 108, 423, 216, 28, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      fillFittedText('UNBUNDLE STATION · CREW', PRISM.x, 435, 200, 10.8, 900);
      ctx.fillStyle = '#FFFFFF';
      fillFittedText('Drop 100 → ten 10s · 10 → ten 1s', PRISM.x, 447, 200, 9.5, 800);
      ctx.restore();
    }
  }

  function drawCommandStationDeckAndRadar(sx, sy, sw, sh, readyGlow) {
    if (phase !== 'title' && isHarborPiersWave()) {
      for (const dyOff of [-7, 7]) {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(sx + sw - 16, sy + sh - 20 + dyOff); ctx.lineTo(212, 476 + dyOff); ctx.stroke();
        ctx.strokeStyle = readyGlow ? '#4ADE80' : '#EAB308';
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(sx + sw - 16, sy + sh - 20 + dyOff); ctx.lineTo(212, 476 + dyOff); ctx.stroke();
      }
    } else {
      for (const px of [sx + 34, sx + 48]) {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(px, sy + sh - 10); ctx.lineTo(px, 578); ctx.stroke();
        ctx.strokeStyle = readyGlow ? '#4ADE80' : '#EAB308';
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(px, sy + sh - 10); ctx.lineTo(px, 578); ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.beginPath(); ctx.roundRect(sx + 4, sy + 5, sw, sh, 16); ctx.fill();

    const cImg = ART.commandStation;
    if (cImg && cImg.complete && cImg.naturalWidth > 0) {
      ctx.drawImage(cImg, sx, sy, sw, sh);
    } else {
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0E7490';
      ctx.beginPath(); ctx.roundRect(sx + 6, sy + 18, 48, 86, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(LAUNCH_BTN.x, LAUNCH_BTN.y, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    const radX = sx + 33, radY = sy + 24;
    ctx.save();
    ctx.translate(radX, radY);
    ctx.rotate(worldClock * 2.5);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 8.5, -0.85, 0.85); ctx.stroke();
    ctx.strokeStyle = readyGlow ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke();
    ctx.restore();
  }

  function drawFloodgateCommandStation(w) {
    const curTotal = counts.h * 100 + counts.t * 10 + counts.o;
    const readyGlow = curTotal > 0 && counts.h <= w.caps.h && counts.t <= w.caps.t && counts.o <= w.caps.o;
    const overPad = Math.hypot(drone.x - LAUNCH_BTN.x, drone.y - LAUNCH_BTN.y) <= LAUNCH_BTN.r + 22;
    const sw = 180, sh = 122;
    const sx = LAUNCH_BTN.x - 0.648 * sw;
    const sy = LAUNCH_BTN.y - 0.4934 * sh;

    ctx.save();
    drawCommandStationDeckAndRadar(sx, sy, sw, sh, readyGlow);

    ctx.save();
    ctx.translate(LAUNCH_BTN.x, LAUNCH_BTN.y);
    const rimCol = readyGlow ? '#4ADE80' : overPad ? '#38BDF8' : '#FACC15';
    if (readyGlow || overPad) {
      ctx.shadowColor = rimCol;
      ctx.shadowBlur = 18;
    }
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = readyGlow ? 3.8 : 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 38 + Math.sin(worldClock * 6) * (readyGlow ? 2 : 0.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    const strobeOn = Math.sin(worldClock * 9) > -0.2;
    for (const [lx, ly] of [[-35, -35], [35, -35], [-35, 35], [35, 35]]) {
      ctx.fillStyle = readyGlow ? (strobeOn ? '#86EFAC' : '#16A34A') : (strobeOn ? '#67E8F9' : '#0284C7');
      ctx.beginPath(); ctx.arc(lx, ly, 3.6, 0, Math.PI * 2); ctx.fill();
    }

    ctx.strokeStyle = readyGlow ? 'rgba(134, 239, 172, 0.92)' : 'rgba(254, 240, 138, 0.78)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -13); ctx.lineTo(-11, 13);
    ctx.moveTo(11, -13); ctx.lineTo(11, 13);
    ctx.moveTo(-11, 0); ctx.lineTo(11, 0);
    ctx.stroke();
    if (phase !== 'title') {
      ctx.fillStyle = readyGlow ? '#BBF7D0' : '#FEF08A';
      fillFittedText(readyGlow ? 'READY!' : 'LAND PAD', 0, 27, 64, 9.5, 900);
    }
    ctx.restore();

    if (phase !== 'title') {
      ctx.fillStyle = readyGlow ? 'rgba(6, 78, 59, 0.96)' : 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = readyGlow ? '#4ADE80' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(14, 442, 188, 38, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = readyGlow ? '#86EFAC' : '#FEF08A';
      fillFittedText('COMMAND STATION', 108, 457, 174, 11, 900);
      ctx.fillStyle = '#FFFFFF';
      fillFittedText('LAND: SEAL FLOODGATE', 108, 473, 174, 10, 800);
    }
    ctx.restore();
  }

  function drawReturnHopperReticleAndSign(overRec, holding, yOff, titleText, subText) {
    if (holding || overRec) {
      ctx.strokeStyle = overRec ? '#FEF08A' : 'rgba(253, 224, 71, 0.74)';
      ctx.lineWidth = overRec ? 3.2 : 2;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -worldClock * 26;
      ctx.beginPath(); ctx.roundRect(RECYCLER.x - 29, RECYCLER.y - 37 + yOff, 58, 74, 8); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (phase !== 'title') {
      ctx.fillStyle = (overRec && holding) ? 'rgba(146, 64, 14, 0.96)' : 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = (overRec && holding) ? '#FEF08A' : '#F59E0B';
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.roundRect(RECYCLER.x - 78, 512, 156, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      fillFittedText(titleText, RECYCLER.x, 525, 144, 10.6, 900);
      ctx.fillStyle = '#FFFFFF';
      fillFittedText(subText, RECYCLER.x, 538, 144, 9.5, 800);
    }
  }

  function drawOffshoreCraneReturnShip() {
    const overRec = Math.hypot(drone.x - RECYCLER.x, drone.y - RECYCLER.y) <= RECYCLER.r + 34;
    const holding = Boolean(drone.held);
    const bobY = Math.sin(worldClock * 2.8) * 2.5 + (stationFx.dumpBounceT > 0 ? Math.sin(stationFx.dumpBounceT * 30) * 3 : 0);
    const bw = 92, bh = 212;
    const bx = RECYCLER.x - bw / 2;
    const by = 304 + bobY;

    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.44)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(RECYCLER.x, by + bh * 0.52, 56, 112, 0, 0, Math.PI * 2);
    ctx.stroke();

    const cImg = ART.craneBarge;
    if (cImg && cImg.complete && cImg.naturalWidth > 0) {
      ctx.drawImage(cImg, bx, by, bw, bh);
    } else {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx + 6, by + 6, bw - 12, bh - 12, 24); ctx.fill(); ctx.stroke();
    }
    drawReturnHopperReticleAndSign(overRec, holding, bobY, 'OFFSHORE CRANE SHIP', 'Drop Subtracted Bags (-)');
    ctx.restore();
  }

  function drawHarborMooredCargoBoat() {
    const overRec = Math.hypot(drone.x - RECYCLER.x, drone.y - RECYCLER.y) <= RECYCLER.r + 34;
    const holding = Boolean(drone.held);
    const bobY = Math.sin(worldClock * 2.7) * 2.6 + (stationFx.dumpBounceT > 0 ? Math.sin(stationFx.dumpBounceT * 30) * 3 : 0);
    const cy = 412 + bobY;
    const shipLen = 204;
    const shipBeam = 82;

    ctx.save();
    // Starboard wooden mooring finger-dock extending south from the boardwalk wharf
    drawHarborTimberPierBase(1210, 312, 24, 194, '#F59E0B');
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    for (const my of [356, 468]) {
      ctx.beginPath();
      ctx.moveTo(1214, my);
      ctx.quadraticCurveTo(1202, my + 6, RECYCLER.x + 36, my + bobY);
      ctx.stroke();
    }

    // Gentle harbor water wake ripples around the floating cargo boat hull
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.46)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(RECYCLER.x, cy + 4, 52, 108, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(RECYCLER.x, cy);
    ctx.rotate(Math.PI / 2);
    const fImg = ART.supplyFerry;
    if (fImg && fImg.complete && fImg.naturalWidth > 0) {
      ctx.drawImage(fImg, -shipLen / 2, -shipBeam / 2, shipLen, shipBeam);
    } else {
      ctx.fillStyle = '#1D4ED8';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-shipLen / 2, -shipBeam / 2, shipLen, shipBeam, 24); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    drawReturnHopperReticleAndSign(overRec, holding, bobY, 'HARBOR CARGO BOAT', 'Drop Extra Bags (-)');
    ctx.restore();
  }

  function drawQuarryDumpTruckStation() {
    if (phase !== 'title' && isMegaDamWave()) {
      drawOffshoreCraneReturnShip();
      return;
    }
    if (phase !== 'title' && isHarborPiersWave()) {
      drawHarborMooredCargoBoat();
      return;
    }
    const overRec = Math.hypot(drone.x - RECYCLER.x, drone.y - RECYCLER.y) <= RECYCLER.r + 34;
    const holding = Boolean(drone.held);
    const bounceY = stationFx.dumpBounceT > 0 ? Math.sin(stationFx.dumpBounceT * 30) * 3.2 : 0;
    const tw = 100, th = 194;
    const tx = RECYCLER.x - 0.4919 * tw;
    const ty = 313 + bounceY;

    ctx.save();
    // Compacted gravel & timber haul-road apron leading south from East boardwalk ramp
    ctx.fillStyle = 'rgba(100, 82, 56, 0.36)';
    ctx.strokeStyle = 'rgba(71, 51, 28, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(RECYCLER.x - 58, 312, 116, 198, 14); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(51, 35, 18, 0.28)';
    ctx.lineWidth = 6;
    ctx.setLineDash([9, 7]);
    for (const trx of [RECYCLER.x - 36, RECYCLER.x + 36]) {
      ctx.beginPath(); ctx.moveTo(trx, 316); ctx.lineTo(trx, 502); ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(28, 16, 6, 0.40)';
    ctx.beginPath(); ctx.roundRect(tx + 5, ty + 6, tw - 4, th - 4, 18); ctx.fill();

    const dImg = ART.dumpTruck;
    if (dImg && dImg.complete && dImg.naturalWidth > 0) {
      ctx.drawImage(dImg, tx, ty, tw, th);
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(tx + 12, ty + 6, tw - 24, 68, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.beginPath(); ctx.roundRect(tx + 8, ty + 78, tw - 16, 110, 8); ctx.fill(); ctx.stroke();
    }

    // Flashing dual amber hazard beacons on the Quarry Dump Truck cab roof
    const b1 = (0.35 + 0.65 * Math.abs(Math.sin(worldClock * 8.2))).toFixed(3);
    const b2 = (0.35 + 0.65 * Math.abs(Math.cos(worldClock * 8.2))).toFixed(3);
    ctx.fillStyle = `rgba(253, 224, 71, ${b1})`;
    ctx.beginPath(); ctx.arc(RECYCLER.x - 15, ty + 62, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(253, 224, 71, ${b2})`;
    ctx.beginPath(); ctx.arc(RECYCLER.x + 15, ty + 62, 6.5, 0, Math.PI * 2); ctx.fill();

    drawReturnHopperReticleAndSign(overRec, holding, bounceY, 'QUARRY DUMP TRUCK', 'Drop Extra Bags (-)');
    ctx.restore();
  }

  function drawFloatingHarborPontoon(cx, cy, pw, ph) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 47, 73, 0.45)';
    ctx.beginPath(); ctx.roundRect(cx - pw / 2 + 4, cy - ph / 2 + 6, pw, ph, 14); ctx.fill();
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - pw / 2 - 4, cy - ph / 2 + 6, pw + 8, ph - 12, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#78553A';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 12); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMegaDamTidalGustLanes() {
    if (!megaDam.active || megaDam.gustLanes.length === 0) return;
    for (const g of megaDam.gustLanes) {
      ctx.save();
      ctx.fillStyle = g.warnT > 0 ? 'rgba(56, 189, 248, 0.18)' : 'rgba(165, 243, 252, 0.45)';
      ctx.fillRect(36, g.y - 20, W - 72, 40);
      ctx.strokeStyle = g.warnT > 0 ? '#38BDF8' : '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(36, g.y - 20); ctx.lineTo(W - 36, g.y - 20);
      ctx.moveTo(36, g.y + 20); ctx.lineTo(W - 36, g.y + 20);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FEF08A';
      fillFittedText(
        g.warnT > 0 ? '⚠️ OUTER-SEA TIDAL GUST — FLY CLEAR OR RIGHT-CLICK EVADE!' : '🌊 TIDAL GUST WHOOSH!',
        W / 2, g.y + 5, 720, 12.5, 900
      );
      ctx.restore();
    }
  }

  function drawHarborPierTrestles() {
    for (const [cx, y1, pw] of [[112, 342, 46], [358, 456, 44], [640, 456, 46], [923, 456, 44]]) {
      drawHarborTimberPierBase(cx - pw / 2, 312, pw, y1 - 312, '#78350F');
    }
  }

  function drawMidDeckActionPads(w) {
    if (phase !== 'title' && isMegaDamWave(w)) {
      drawFloatingHarborPontoon(112, 376, 194, 130);
      drawFloatingHarborPontoon(PRISM.x, PRISM.y, 218, 128);
      drawMegaDamTidalGustLanes();
    } else if (phase !== 'title' && isHarborPiersWave(w)) {
      drawHarborPierTrestles();
      drawFloatingHarborPontoon(112, 376, 192, 128);
      drawFloatingHarborPontoon(PRISM.x, PRISM.y, 214, 126);
    }
    if (phase !== 'title') drawLeoUnbundleBeachBanner(w);
    drawFloodgateCommandStation(w);
    drawUnbundleWorkStation(w);
    drawQuarryDumpTruckStation();
  }

  function drawSeaWallTotalFooterBar() {
    const curTot = counts.h * 100 + counts.t * 10 + counts.o;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.95)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(140, 675, 1000, 38, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(120, 53, 15, 0.94)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(150, 680, 268, 28, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SEA-WALL TOTAL: ${curTot}`, 284, 701);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 16.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${counts.h} Pallets (${counts.h * 100})   +   ${counts.t} Bundles (${counts.t * 10})   +   ${counts.o} Bags (${counts.o})`, 774, 700);
    ctx.restore();
  }

  function drawSeawallRiprapAndSurf() {
    // Continuous coast-to-coast granite seawall toe, riprap armor boulders & breaking surf foam
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(0, 642, W, 16);

    const toeG = ctx.createLinearGradient(0, 632, 0, 650);
    toeG.addColorStop(0, '#64748B');
    toeG.addColorStop(1, '#334155');
    ctx.fillStyle = toeG;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.fillRect(0, 634, W, 15);
    ctx.beginPath();
    ctx.moveTo(0, 634); ctx.lineTo(W, 634);
    ctx.moveTo(0, 649); ctx.lineTo(W, 649);
    ctx.stroke();

    for (let sx = 24; sx < W; sx += 42) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(sx, 634); ctx.lineTo(sx, 649); ctx.stroke();
    }

    for (let rx = 14; rx < W - 8; rx += 34) {
      const rw = 14 + (rx % 3) * 3;
      const rh = 7 + (rx % 2) * 2;
      ctx.fillStyle = (rx / 34) % 2 === 0 ? '#475569' : '#64748B';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(rx, 650 + (rx % 3), rw * 0.5, rh * 0.5, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const foamPulse = 0.52 + 0.28 * Math.sin(worldClock * 3.4);
    ctx.strokeStyle = `rgba(240, 249, 255, ${foamPulse.toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let fx = 0; fx <= W; fx += 24) {
      const fy = 654 + Math.sin(fx * 0.045 + worldClock * 4.2) * 3.2;
      if (fx === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.stroke();
  }

  function drawSeawallSandbagWing(wx, ww) {
    // Heavy chiseled granite seawall base topped by 4 staggered brick-bond courses of plump burlap sandbags
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath(); ctx.roundRect(wx + 3, 554, ww, 92, 9); ctx.fill();

    const baseG = ctx.createLinearGradient(wx, 548, wx, 642);
    baseG.addColorStop(0, '#94A3B8');
    baseG.addColorStop(0.55, '#64748B');
    baseG.addColorStop(1, '#475569');
    ctx.fillStyle = baseG;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(wx, 548, ww, 92, 8); ctx.fill(); ctx.stroke();

    for (let bx = wx + 8; bx < wx + ww - 24; bx += 36) {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(bx, 616, 32, 20, 3.5); ctx.fill(); ctx.stroke();
    }

    const bagW = 32;
    const bagH = 14.5;
    for (let course = 0; course < 4; course++) {
      const cy = 609 - course * 13.5;
      const stagger = (course % 2) * (bagW * 0.48);
      let col = 0;
      for (let bx = wx + 20 + stagger; bx <= wx + ww - 18; bx += bagW - 2) {
        drawBurlapWallSandbag(bx, cy, bagW, bagH, course + col);
        col++;
      }
    }

    const postX = wx < 500 ? wx + ww - 14 : wx + 6;
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(postX, 544, 9, 24, 3); ctx.fill(); ctx.stroke();
  }

  function drawSeawallFlankAbutments() {
    ctx.save();
    drawSeawallRiprapAndSurf();
    drawSeawallSandbagWing(4, 194);
    drawSeawallSandbagWing(1082, 194);

    // 4 fortified granite-and-sandbag masonry buttress piers tying all 3 bays into one continuous seawall
    for (const px of [196, 494, 790, 1070]) {
      const pierG = ctx.createLinearGradient(px, 452, px + 16, 452);
      pierG.addColorStop(0, '#94A3B8');
      pierG.addColorStop(0.5, '#64748B');
      pierG.addColorStop(1, '#475569');
      ctx.fillStyle = pierG;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(px - 1, 452, 16, 196, 5); ctx.fill(); ctx.stroke();
      for (let py = 476; py <= 586; py += 36) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 14, py); ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.beginPath(); ctx.arc(px + 7, py - 14, 3.8, 0, Math.PI * 2); ctx.fill();
      }
      drawBurlapWallSandbag(px + 7, 628, 19, 11, 1);
      drawBurlapWallSandbag(px + 7, 616, 18, 10.5, 2);
    }
    ctx.restore();
  }

  function drawSeawallSandbagParapet(bay, key, countVal) {
    // 50px-tall ocean-facing Stone Sill & 3-Course Staggered Brick-Bond Burlap Sandbag Wall!
    const wallTop = bay.y + bay.h - 50;
    ctx.fillStyle = '#57534E';
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bay.x + 3, wallTop, bay.w - 6, 48, 6);
    ctx.fill();
    ctx.stroke();

    // Chiseled cut-granite coping blocks along the seaward base of the parapet
    for (let sx = bay.x + 8; sx < bay.x + bay.w - 26; sx += 38) {
      ctx.fillStyle = '#78716C';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(sx, bay.y + bay.h - 15, 34, 11, 2.5); ctx.fill(); ctx.stroke();
    }

    const cols = 8;
    const totalSlots = cols * 3;
    const perUnit = key === 'h' ? 8 : 3;
    const filled = countVal <= 0 ? 4 : Math.min(totalSlots, 8 + countVal * perUnit);
    const usableW = bay.w - 22;
    const stepX = usableW / cols;
    const bagW = stepX + 1.5;
    const bagH = 13.5;

    for (let course = 0; course < 3; course++) {
      const cy = (bay.y + bay.h - 19) - course * 11.5;
      const stagger = (course % 2) * (stepX * 0.42);
      const courseCols = course % 2 === 1 ? cols - 1 : cols;
      for (let c = 0; c < courseCols; c++) {
        const cx = bay.x + 11 + stepX * 0.5 + stagger + c * stepX;
        const edgeAnchor = course === 0 && (c <= 1 || c >= courseCols - 2);
        const slotIdx = course * cols + c;
        if (edgeAnchor || slotIdx < filled) {
          drawBurlapWallSandbag(cx, cy, bagW, bagH, course + c);
        } else if (course === 0 || countVal > 0) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.roundRect(cx - bagW * 0.44, cy - bagH * 0.42, bagW * 0.88, bagH * 0.84, 4);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
  }

  const LEVEE_BADGE_THEMES = {
    h: { title: '100s PALLETS', rim: '#FACC15', titleFg: '#FEF08A', pillBg: '#FEF08A', stencil: '100' },
    t: { title: '10s BUNDLES', rim: '#38BDF8', titleFg: '#7DD3FC', pillBg: '#BAE6FD', stencil: '10' },
    o: { title: '1s SANDBAGS', rim: '#FB923C', titleFg: '#FDBA74', pillBg: '#FED7AA', stencil: '1' }
  };

  function drawLeveeHeaderSignboard(key, bay, countVal, cap) {
    const th = LEVEE_BADGE_THEMES[key];
    const subtotal = countVal * bay.val;
    const showCap = (cap < 10 && cap > 0) || (key === 't' && cap < 30);
    const overCap = countVal > cap;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = overCap ? '#F87171' : th.rim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bay.x + 5, bay.y + 4, bay.w - 10, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = th.titleFg;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(th.title, bay.x + 13, bay.y + 23);

    let subTxt = `= ${subtotal} Bags`;
    let subColor = '#E2E8F0';
    if (overCap) {
      subTxt = cap === 0 ? 'UNBUNDLE TO 10s!' : `OVER MAX ${cap} — UNBUNDLE!`;
      subColor = '#FCA5A5';
    } else if (showCap) {
      subTxt = `= ${subtotal} · MAX ${cap}`;
      subColor = '#FDE047';
    } else if (cap === 0) {
      subTxt = '2-Digit Wave (0 Pallets)';
      subColor = '#94A3B8';
    }
    ctx.fillStyle = subColor;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(subTxt, bay.x + 13, bay.y + 41);

    const pillW = 64;
    const pillH = 36;
    const pillX = bay.x + bay.w - pillW - 9;
    const pillY = bay.y + 8;
    ctx.fillStyle = overCap ? '#FCA5A5' : th.pillBg;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(countVal), pillX + pillW / 2, pillY + 27);
  }

  function drawSingleSeawallTrenchBay(key, bay, w, hovBay, reqKey) {
    const cap = w.caps[key];
    const atCap = counts[key] >= cap;
    const isHovered = Boolean(hovBay && hovBay.key === key);
    const isReadyDrop = Boolean(drone.held && reqKey === key && isHovered && !atCap);
    const isWrongHover = Boolean(drone.held && reqKey !== key && isHovered);
    const isTargetBay = drone.held ? reqKey === key : (isHovered && counts[key] > 0);

    ctx.save();
    // Warm chiseled cut-limestone seawall rampart deck with ashlar stone masonry joints
    const trenchG = ctx.createLinearGradient(bay.x, bay.y + 48, bay.x, bay.y + bay.h - 46);
    trenchG.addColorStop(0, '#A69884');
    trenchG.addColorStop(0.52, '#8C7E6B');
    trenchG.addColorStop(1, '#716556');
    ctx.fillStyle = trenchG;
    ctx.strokeStyle = isReadyDrop ? '#34D399' : isWrongHover ? '#F87171' : isTargetBay ? '#FEF08A' : atCap ? '#FACC15' : '#D6C7B2';
    ctx.lineWidth = (isReadyDrop || isWrongHover || isTargetBay) ? 4.4 : 2.8;
    ctx.beginPath();
    ctx.roundRect(bay.x, bay.y, bay.w, bay.h, 10);
    ctx.fill();
    ctx.stroke();

    // Staggered ashlar stone block mortar lines across the seawall rampart deck
    ctx.strokeStyle = 'rgba(41, 37, 36, 0.36)';
    ctx.lineWidth = 1.4;
    for (let row = 0, gy = bay.y + 74; gy < bay.y + bay.h - 50; gy += 26, row++) {
      ctx.beginPath(); ctx.moveTo(bay.x + 8, gy); ctx.lineTo(bay.x + bay.w - 8, gy); ctx.stroke();
      const off = (row % 2) * 24;
      for (let gx = bay.x + 36 + off; gx < bay.x + bay.w - 18; gx += 48) {
        ctx.beginPath(); ctx.moveTo(gx, gy - 26); ctx.lineTo(gx, gy); ctx.stroke();
      }
    }

    if (isReadyDrop || isWrongHover) {
      ctx.fillStyle = isReadyDrop ? 'rgba(16, 185, 129, 0.32)' : 'rgba(220, 38, 38, 0.30)';
      ctx.beginPath(); ctx.roundRect(bay.x + 3, bay.y + 50, bay.w - 6, bay.h - 98, 7); ctx.fill();
    }

    // Stacked sandbag side-berm bolsters flanking the inner masonry walls of each levee bay
    for (let r = 0; r < 3; r++) {
      const by = bay.y + 66 + r * 24;
      drawBurlapWallSandbag(bay.x + 11, by, 17, 10.5, r);
      drawBurlapWallSandbag(bay.x + bay.w - 11, by, 17, 10.5, r + 1);
    }

    // Large painted place-value stencil on the cut-stone seawall rampart (100 / 10 / 1)
    ctx.font = '900 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = counts[key] === 0 ? 'rgba(254, 240, 138, 0.38)' : 'rgba(255, 255, 255, 0.20)';
    ctx.fillText(LEVEE_BADGE_THEMES[key].stencil, bay.x + bay.w / 2, bay.y + 116);

    drawLeveeHeaderSignboard(key, bay, counts[key], cap);
    drawSeawallSandbagParapet(bay, key, counts[key]);

    const n = counts[key];
    if (key === 'h') {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 44 + (i % 5) * 48, bay.y + 74 + Math.floor(i / 5) * 41, 100, 0.80);
    } else if (key === 't') {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 28 + (i % 12) * 20.5, bay.y + 70 + Math.floor(i / 12) * 30, 10, 0.74);
    } else {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 26 + (i % 10) * 23.8, bay.y + 67 + Math.floor(i / 10) * 23, 1, 0.78);
    }
    ctx.restore();
  }

  function drawHarborTimberPierBase(x, y, pw, ph, borderCol) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 47, 73, 0.50)';
    ctx.beginPath(); ctx.roundRect(x + 5, y + 7, pw, ph, 12); ctx.fill();

    const deckG = ctx.createLinearGradient(x, y, x, y + ph);
    deckG.addColorStop(0, '#9A6B3E');
    deckG.addColorStop(0.55, '#855830');
    deckG.addColorStop(1, '#6C4524');
    ctx.fillStyle = deckG;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.roundRect(x, y, pw, ph, 11); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(38, 19, 8, 0.38)';
    ctx.lineWidth = 1.3;
    for (let py = y + 54; py < y + ph - 16; py += 16) {
      ctx.beginPath(); ctx.moveTo(x + 8, py); ctx.lineTo(x + pw - 8, py); ctx.stroke();
    }
    for (let ky = y + 18; ky <= y + ph - 18; ky += 44) {
      for (const kx of [x + 8, x + pw - 8]) {
        ctx.fillStyle = '#451A03';
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(kx, ky, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHarborNorthPierDeckZone(key, bay, hovBay, reqKey) {
    const isHov = Boolean(hovBay && hovBay.key === key);
    const isReady = Boolean(drone.held && reqKey === key && isHov);
    const isWrong = Boolean(drone.held && reqKey !== key && isHov);
    const rim = key === 't' ? '#38BDF8' : '#FB923C';
    ctx.save();
    ctx.fillStyle = isReady ? 'rgba(16, 185, 129, 0.28)' : isWrong ? 'rgba(220, 38, 38, 0.28)' : 'rgba(15, 23, 42, 0.26)';
    ctx.strokeStyle = isReady ? '#34D399' : isWrong ? '#F87171' : isHov ? '#FEF08A' : rim;
    ctx.lineWidth = (isReady || isWrong || isHov) ? 3.4 : 2;
    ctx.beginPath(); ctx.roundRect(bay.x + 4, bay.y + 48, bay.w - 8, 116, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath(); ctx.roundRect(bay.x + 10, bay.y + 53, bay.w - 20, 24, 6); ctx.fill();
    ctx.fillStyle = key === 't' ? '#7DD3FC' : '#FDBA74';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(key === 't' ? '10s BUNDLES' : '1s SANDBAGS', bay.x + 18, bay.y + 70);
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'right';
    ctx.fillText(`${counts[key]} (${counts[key] * bay.val})`, bay.x + bay.w - 18, bay.y + 70);

    const n = counts[key];
    if (key === 't') {
      for (let i = 0; i < n; i++) {
        drawBlockShapeTopDown(bay.x + 28 + (i % 10) * 22, bay.y + 98 + Math.floor(i / 10) * 28, 10, 0.72);
      }
    } else {
      for (let i = 0; i < n; i++) {
        drawBlockShapeTopDown(bay.x + 26 + (i % 9) * 24.5, bay.y + 96 + Math.floor(i / 9) * 22, 1, 0.76);
      }
    }
    ctx.restore();
  }

  function drawHarborNorthPier(w, hovBay, reqKey) {
    const northTot = counts.t * 10 + counts.o;
    const hs = w.harborSpec;
    const goalNow = (hs.mode === 'twostep' && harborStory.stage === 1) ? hs.step1Total : w.target;
    const matched = northTot === goalNow;
    drawHarborTimberPierBase(206, 452, 532, 198, matched ? '#4ADE80' : '#FACC15');

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = matched ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(216, 458, 512, 38, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚓ NORTH PIER', 228, 483);

    // Live visual Tape-Diagram Bar (0..100 sandbags)
    const barX = 374, barW = 258, fillW = Math.min(1, northTot / 100) * barW;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.roundRect(barX, 466, barW, 22, 6); ctx.fill();
    if (fillW > 0) {
      ctx.fillStyle = matched ? '#22C55E' : '#0EA5E9';
      ctx.beginPath(); ctx.roundRect(barX, 466, fillW, 22, 6); ctx.fill();
    }
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hs.mode === 'twostep' && harborStory.stage === 1 ? `STEP 1 BAR: ${northTot} / 100` : `PIER BAR: ${northTot} / 100`, barX + barW / 2, 481);

    ctx.fillStyle = matched ? '#86EFAC' : '#FEF08A';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(646, 460, 74, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(String(northTot), 683, 485);

    drawHarborNorthPierDeckZone('t', HARBOR_PIER_BAYS.t, hovBay, reqKey);
    drawHarborNorthPierDeckZone('o', HARBOR_PIER_BAYS.o, hovBay, reqKey);

    const bagCount = Math.min(15, Math.max(4, Math.ceil(northTot / 6)));
    for (let i = 0; i < bagCount; i++) {
      drawBurlapWallSandbag(230 + i * 34, 632 - (i % 2) * 8, 31, 13, i);
    }
    ctx.restore();
  }

  function drawHarborEastComparisonPier(hs, northTot) {
    const ep = HARBOR_EAST_PIER;
    drawHarborTimberPierBase(ep.x, ep.y, ep.w, ep.h, '#38BDF8');
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(ep.x + 8, ep.y + 6, ep.w - 16, 40, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`⚓ ${hs.eastName}`, ep.x + 16, ep.y + 24);
    ctx.fillStyle = '#FDE047';
    ctx.font = '800 11.5px system-ui, sans-serif';
    ctx.fillText(hs.rel === 'more' ? `North needs +${hs.diff} MORE` : `Has +${hs.diff} MORE than North`, ep.x + 16, ep.y + 40);

    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(ep.x + ep.w - 72, ep.y + 9, 58, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(hs.eastCount), ep.x + ep.w - 43, ep.y + 34);

    const refT = Math.floor(hs.eastCount / 10);
    const refO = hs.eastCount % 10;
    for (let i = 0; i < refT; i++) {
      drawBlockShapeTopDown(ep.x + 30 + (i % 6) * 24, ep.y + 74 + Math.floor(i / 6) * 32, 10, 0.70);
    }
    for (let j = 0; j < refO; j++) {
      drawBlockShapeTopDown(ep.x + 186 + (j % 4) * 23, ep.y + 74 + Math.floor(j / 4) * 24, 1, 0.74);
    }

    // Side-by-Side Comparison Tape-Diagram Box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(ep.x + 12, ep.y + 136, ep.w - 24, 50, 8); ctx.fill(); ctx.stroke();
    const maxBar = 168;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.roundRect(ep.x + 96, ep.y + 144, Math.min(1, hs.eastCount / 100) * maxBar, 14, 4); ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath(); ctx.roundRect(ep.x + 96, ep.y + 164, Math.min(1, northTot / 100) * maxBar, 14, 4); ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`REF (${hs.eastCount})`, ep.x + 20, ep.y + 155);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(`NORTH (${northTot})`, ep.x + 20, ep.y + 175);
    ctx.restore();
  }

  function drawDockedRescueBoatAndCargo(ep, hs, boatTot) {
    const bob = Math.sin(worldClock * 3.2) * 2.5;
    const by = harborStory.boatY + bob;
    const bx = ep.x + ep.w / 2;
    const overBoat = isInsideRect(drone.x, drone.y, ep);
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - 42, by + 166);
    ctx.lineTo(bx, by + 186);
    ctx.lineTo(bx + 42, by + 166);
    ctx.stroke();

    const rImg = ART.rescueBoat;
    if (rImg && rImg.complete && rImg.naturalWidth > 0) {
      ctx.drawImage(rImg, bx - 54, by + 28, 108, 166);
    } else {
      ctx.fillStyle = '#EA580C';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx - 48, by + 34, 96, 154, 28); ctx.fill(); ctx.stroke();
    }

    for (let i = 0; i < harborStory.boatTens; i++) {
      drawBlockShapeTopDown(bx - 22 + (i % 3) * 22, by + 132 + Math.floor(i / 3) * 24, 10, 0.62);
    }
    for (let j = 0; j < harborStory.boatOnes; j++) {
      drawBlockShapeTopDown(bx - 26 + (j % 4) * 17, by + 158 + Math.floor(j / 4) * 16, 1, 0.62);
    }

    if (drone.held || overBoat || harborStory.boatDockFlash > 0) {
      ctx.strokeStyle = boatTot === hs.transferC ? '#4ADE80' : '#FEF08A';
      ctx.lineWidth = overBoat ? 3.4 : 2.2;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -worldClock * 28;
      ctx.beginPath(); ctx.roundRect(bx - 46, by + 108, 92, 74, 10); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawHarborEastRescueBoatSlip(hs) {
    const ep = HARBOR_EAST_PIER;
    const boatTot = harborStory.boatTens * 10 + harborStory.boatOnes;
    const done = harborStory.stage === 2 && boatTot === hs.transferC;
    ctx.save();
    // U-shaped timber marina finger-piers framing the open water Rescue Boat Slip
    drawHarborTimberPierBase(ep.x, ep.y, 26, ep.h, '#F59E0B');
    drawHarborTimberPierBase(ep.x + ep.w - 26, ep.y, 26, ep.h, '#F59E0B');
    ctx.fillStyle = 'rgba(8, 47, 73, 0.52)';
    ctx.fillRect(ep.x + 26, ep.y + 44, ep.w - 52, ep.h - 44);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = done ? '#4ADE80' : harborStory.stage === 2 ? '#FB923C' : '#64748B';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ep.x + 4, ep.y + 4, ep.w - 8, 42, 8); ctx.fill(); ctx.stroke();

    if (harborStory.stage === 1) {
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🚤 ${hs.eastName} · STEP 2`, ep.x + ep.w / 2, ep.y + 22);
      ctx.fillStyle = '#FDE047';
      ctx.font = '800 11.5px system-ui, sans-serif';
      ctx.fillText(`Waiting for Step 1 (${hs.startA} + ${hs.addB})`, ep.x + ep.w / 2, ep.y + 39);

      const pulseR = 20 + ((worldClock * 36) % 42);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(ep.x + ep.w / 2, ep.y + 126, pulseR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath(); ctx.roundRect(ep.x + 36, ep.y + 104, ep.w - 72, 46, 10); ctx.fill();
      ctx.fillStyle = '#67E8F9';
      fillFittedText('RESCUE BOAT EN ROUTE...', ep.x + ep.w / 2, ep.y + 123, ep.w - 88, 12.5, 900);
      ctx.fillStyle = '#E2E8F0';
      fillFittedText(`Finish Step 1 on North Pier!`, ep.x + ep.w / 2, ep.y + 140, ep.w - 88, 11, 800);
    } else {
      ctx.fillStyle = done ? '#86EFAC' : '#FDBA74';
      ctx.font = '900 14.5px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🚤 RESCUE BOAT', ep.x + 14, ep.y + 23);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11.5px system-ui, sans-serif';
      ctx.fillText(done ? 'Boat Loaded! Seal Pad!' : `Move ${hs.transferC} bags from Pier!`, ep.x + 14, ep.y + 40);

      ctx.fillStyle = done ? '#86EFAC' : '#FED7AA';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(ep.x + ep.w - 92, ep.y + 8, 82, 34, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${boatTot}/${hs.transferC}`, ep.x + ep.w - 51, ep.y + 32);

      drawDockedRescueBoatAndCargo(ep, hs, boatTot);
    }
    ctx.restore();
  }

  function drawHarborTwinPiersFooterBar(w) {
    const northTot = counts.t * 10 + counts.o;
    const hs = w.harborSpec;
    const boatTot = harborStory.boatTens * 10 + harborStory.boatOnes;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.95)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(140, 675, 1000, 38, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(14, 116, 144, 0.92)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(150, 680, 276, 28, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚓ NORTH PIER: ${northTot} BAGS`, 288, 700);

    const rightSummary = hs.mode === 'compare'
      ? `TWIN-PIER COMPARE  ·  ${hs.eastName}: ${hs.eastCount} Bags  (${hs.rel === 'more' ? 'North needs +' + hs.diff + ' MORE' : hs.eastName + ' has +' + hs.diff + ' MORE'})`
      : (harborStory.stage === 1
        ? `STEP 1/2: Stack ${hs.startA} + ${hs.addB} on North Pier   →   STEP 2/2: Rescue Boat Waiting`
        : `STEP 1 ✓ (${hs.step1Total})   ·   STEP 2 RESCUE BOAT: ${boatTot} / ${hs.transferC} Bags Loaded`);
    ctx.fillStyle = '#F8FAFC';
    fillFittedText(rightSummary, 782, 700, 680, 15.5, 800);
    ctx.restore();
  }

  function drawMegaDamLighthouseBastions() {
    ctx.save();
    drawSeawallRiprapAndSurf();
    for (const [bx, bw, sweepDir] of [[6, 190, 1], [1084, 190, -1]]) {
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(bx, 550, bw, 94, 10); ctx.fill(); ctx.stroke();

      for (let course = 0; course < 3; course++) {
        for (let sx = bx + 22 + (course % 2) * 14; sx <= bx + bw - 22; sx += 32) {
          drawBurlapWallSandbag(sx, 622 - course * 13, 30, 13.5, course);
        }
      }

      const tx = sweepDir > 0 ? bx + 54 : bx + bw - 54;
      const ty = 576;
      const ang = -Math.PI * 0.5 + Math.sin(worldClock * 1.5 + sweepDir) * 0.52;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 210, ang - 0.22, ang + 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawMegaDamFusionConduits(w) {
    const isAdd = w.op === 'add';
    ctx.save();
    for (const [px, flashT, label] of [[494, megaDam.palletFlashT, '10→100'], [790, megaDam.bundleFlashT, '10→10']]) {
      ctx.fillStyle = flashT > 0 ? '#FACC15' : '#334155';
      ctx.strokeStyle = flashT > 0 ? '#FEF08A' : '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(px - 2, 452, 18, 198, 6); ctx.fill(); ctx.stroke();
      if (isAdd) {
        ctx.fillStyle = flashT > 0 ? '#15803D' : 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = flashT > 0 ? '#86EFAC' : '#38BDF8';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(px - 25, 534, 64, 26, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        fillFittedText(`⚡ ${label}`, px + 7, 551, 56, 10.5, 900);
      }
    }
    ctx.restore();
  }

  function drawSingleMegaDamFloodgate(key, bay, w, hovBay, reqKey) {
    const cap = w.caps[key];
    const atCap = counts[key] >= cap;
    const isHov = Boolean(hovBay && hovBay.key === key);
    const isReady = Boolean(drone.held && reqKey === key && isHov && !atCap);
    const isWrong = Boolean(drone.held && reqKey !== key && isHov);
    const flash = (key === 'h' && megaDam.palletFlashT > 0) || (key === 't' && megaDam.bundleFlashT > 0);

    ctx.save();
    const gateG = ctx.createLinearGradient(bay.x, bay.y + 46, bay.x, bay.y + bay.h);
    gateG.addColorStop(0, '#334155');
    gateG.addColorStop(0.55, '#1E293B');
    gateG.addColorStop(1, '#0F172A');
    ctx.fillStyle = gateG;
    ctx.strokeStyle = flash ? '#FEF08A' : isReady ? '#34D399' : isWrong ? '#F87171' : isHov ? '#FEF08A' : '#38BDF8';
    ctx.lineWidth = (flash || isReady || isWrong || isHov) ? 4.4 : 2.8;
    ctx.beginPath(); ctx.roundRect(bay.x, bay.y, bay.w, bay.h, 10); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.6;
    for (let gx = bay.x + 36; gx < bay.x + bay.w - 20; gx += 46) {
      ctx.beginPath(); ctx.moveTo(gx, bay.y + 52); ctx.lineTo(gx, bay.y + bay.h - 48); ctx.stroke();
    }

    ctx.font = '900 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.fillText(LEVEE_BADGE_THEMES[key].stencil, bay.x + bay.w / 2, bay.y + 118);

    drawLeveeHeaderSignboard(key, bay, counts[key], cap);
    drawSeawallSandbagParapet(bay, key, counts[key]);

    const n = counts[key];
    if (key === 'h') {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 44 + (i % 5) * 48, bay.y + 74 + Math.floor(i / 5) * 41, 100, 0.80);
    } else if (key === 't') {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 28 + (i % 12) * 20.5, bay.y + 70 + Math.floor(i / 12) * 30, 10, 0.74);
    } else {
      for (let i = 0; i < n; i++) drawBlockShapeTopDown(bay.x + 26 + (i % 10) * 23.8, bay.y + 67 + Math.floor(i / 10) * 23, 1, 0.78);
    }
    ctx.restore();
  }

  function drawMegaDamPartialSumFooter() {
    const hVal = counts.h * 100, tVal = counts.t * 10, oVal = counts.o;
    const curTot = hVal + tVal + oVal;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.96)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(140, 675, 1000, 38, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(30, 58, 138, 0.95)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(150, 680, 282, 28, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🌊 MEGA-DAM TOTAL: ${curTot}`, 291, 700);

    ctx.fillStyle = '#F8FAFC';
    fillFittedText(
      `PARTIAL SUMS:  ${hVal} (${counts.h}×100)   +   ${tVal} (${counts.t}×10)   +   ${oVal} (${counts.o}×1)`,
      784, 700, 670, 16, 800
    );
    ctx.restore();
  }

  function drawTopDownForgeLandingBays(w) {
    if (phase !== 'title' && isMegaDamWave(w)) {
      drawMegaDamLighthouseBastions();
      const hovBay = findHoveredForgeBay(drone.x, drone.y);
      const reqKey = drone.held ? getRequiredBayKey(drone.held.kind) : null;
      for (const [key, bay] of Object.entries(FORGE_BAYS)) {
        drawSingleMegaDamFloodgate(key, bay, w, hovBay, reqKey);
      }
      drawMegaDamFusionConduits(w);
      drawMegaDamPartialSumFooter();
      return;
    }
    if (phase !== 'title' && isHarborPiersWave(w)) {
      const hovBay = findHoveredForgeBay(drone.x, drone.y);
      const reqKey = drone.held ? getRequiredBayKey(drone.held.kind) : null;
      drawHarborNorthPier(w, hovBay, reqKey);
      if (w.harborSpec.mode === 'compare') {
        drawHarborEastComparisonPier(w.harborSpec, counts.t * 10 + counts.o);
      } else {
        drawHarborEastRescueBoatSlip(w.harborSpec);
      }
      drawHarborTwinPiersFooterBar(w);
      return;
    }
    drawSeawallFlankAbutments();
    const hovBay = findHoveredForgeBay(drone.x, drone.y);
    const reqKey = drone.held ? getRequiredBayKey(drone.held.kind) : null;
    for (const [key, bay] of Object.entries(FORGE_BAYS)) {
      drawSingleSeawallTrenchBay(key, bay, w, hovBay, reqKey);
    }
    if (phase !== 'title') drawSeaWallTotalFooterBar();
  }

  function computeBossHoverHint() {
    if (bossFight.subPhase === 'math') {
      return findHoveredBossRingPad(drone.x, drone.y) !== -1
        ? '⚡ CLICK / TAP / SPACE: LOCK HARBOR BEACON!'
        : '✈️ FLY OVER MATCHING GOLDEN BEACON RING & CLICK / SPACE';
    }
    if (bossFight.subPhase === 'arcade') {
      if (bossFight.freezeTimer > 0) return `❄️ DRONE FROZEN ${bossFight.freezeTimer.toFixed(1)}s — SHIELDS ${bossFight.shields}/${bossFight.maxShields}!`;
      const tb = BOSS_TURBINE_PADS[bossFight.chargedTurbineIdx];
      if (tb && bossFight.turbineChargeCd <= 0 && Math.hypot(tb.x - drone.x, tb.y - drone.y) <= 105) {
        return `⚡ SWOOP IN: FIRE ${tb.label} SUN-TURBINE (-8 GALE)!`;
      }
      return bossFight.tripleTimer > 0
        ? `🌟 3X SOLAR-BLASTER (${Math.ceil(bossFight.tripleTimer)}s)! HOLD [CLICK / SPACE] TO BLAST!`
        : '☀️ HOLD [CLICK / SPACE] TO BLAST · [R-CLICK / E] ROLL + SOLAR BEAM!';
    }
    return '';
  }

  function computeDroneHoverHint() {
    if (phase === 'boss') return computeBossHoverHint();
    if (phase === 'gatedash') {
      if (dash.solved) return '✨ GOLDEN RING COLLECTED!';
      const nearRing = dash.targets.some((t) => t.wrongCd <= 0 && Math.hypot(drone.x - t.x, drone.y - t.y) <= 98);
      return nearRing ? '✨ FLY IN / CLICK: COLLECT GOLDEN RING!' : '✈️ FLY IN 2D TO COLLECT THE MATCHING GOLDEN RING!';
    }
    if (phase !== 'forge') return '';
    if (drone.held) {
      if (Math.hypot(drone.x - RECYCLER.x, drone.y - RECYCLER.y) <= RECYCLER.r + 34) {
        return isHarborPiersWave()
          ? `⛴️ DROP [${drone.held.kind}] ON HARBOR CARGO BOAT`
          : isMegaDamWave()
            ? `🚢 DROP [${drone.held.kind}] ON OFFSHORE CRANE SHIP`
            : `🚛 DROP [${drone.held.kind}] IN QUARRY DUMP TRUCK`;
      }
      if (Math.hypot(drone.x - PRISM.x, drone.y - PRISM.y) <= PRISM.r + 34 && (drone.held.kind === 100 || drone.held.kind === 10)) {
        return drone.held.kind === 100 ? '👷 CREW UNBUNDLE 100 → 10 BUNDLES!' : '👷 CREW UNBUNDLE 10 → 10 SANDBAGS!';
      }
      if (harborStory.active && harborStory.mode === 'twostep' && harborStory.stage === 2 && isInsideRect(drone.x, drone.y, HARBOR_EAST_PIER)) {
        return `🚤 CLICK / SPACE: LOAD [${drone.held.kind}] ONTO RESCUE BOAT!`;
      }
      const reqKey = getRequiredBayKey(drone.held.kind);
      const reqName = getShortBayName(reqKey);
      const hovBay = findHoveredForgeBay(drone.x, drone.y);
      const atCap = counts[reqKey] >= WAVES[waveIdx].caps[reqKey];
      if (hovBay && hovBay.key === reqKey) {
        return atCap ? '⚠️ AT MAX CAP — FLY TO UNBUNDLE STATION!' : `📥 CLICK / SPACE: DROP [${drone.held.kind}] ON ${reqName}!`;
      }
      if (hovBay && hovBay.key !== reqKey) {
        return `⚠️ WRONG DECK — FLY TO ${reqName}!`;
      }
      return (atCap && drone.held.kind !== 1) ? '👷 CAPPED — FLY TO UNBUNDLE STATION!' : `✈️ FLY OVER ${reqName} TO DROP`;
    }
    if (Math.hypot(drone.x - LAUNCH_BTN.x, drone.y - LAUNCH_BTN.y) <= LAUNCH_BTN.r + 22) return '🛬 LAND & CLICK / SPACE: SEAL FLOODGATE!';
    const beltHit = findHoveredBeltItem(drone.x, drone.y, 58);
    if (beltHit && beltHit.item.kind !== 'eddy' && beltHit.item.kind !== 'fizz') return `🎯 CLICK / SPACE: GRAB [${beltHit.item.kind}] SANDBAGS`;
    const bayHit = findHoveredForgeBay(drone.x, drone.y);
    if (bayHit && counts[bayHit.key] > 0) return `📤 CLICK / SPACE: PICK UP [${bayHit.bay.val}]`;
    if (harborStory.active && harborStory.mode === 'twostep' && harborStory.stage === 2 && isInsideRect(drone.x, drone.y, HARBOR_EAST_PIER)) {
      if (harborStory.boatTens > 0 || harborStory.boatOnes > 0) return '📤 CLICK / SPACE: PICK UP FROM RESCUE BOAT';
    }
    return '';
  }

  const DRONE_FOCAL = 200;
  const DRONE_SCRATCH_HALF = 84;
  let droneTiltScratch = null;
  let droneTiltCtx = null;

  function ensureDroneTiltScratch() {
    if (!droneTiltScratch) {
      droneTiltScratch = document.createElement('canvas');
      droneTiltScratch.width = DRONE_SCRATCH_HALF * 2;
      droneTiltScratch.height = DRONE_SCRATCH_HALF * 2;
      droneTiltCtx = droneTiltScratch.getContext('2d');
    }
    return droneTiltCtx;
  }

  function projectDronePitchStage(lx, ly, pitchRad) {
    const z1 = ly * Math.sin(pitchRad);
    const p1 = DRONE_FOCAL / (DRONE_FOCAL + z1);
    return {
      x1: lx * p1,
      y1: ly * Math.cos(pitchRad) * p1 + Math.sin(pitchRad) * 8.5,
      p1
    };
  }

  function projectDroneRollStage(x1, y1, rollRad) {
    const z2 = x1 * Math.sin(rollRad);
    const p2 = DRONE_FOCAL / (DRONE_FOCAL + z2);
    return {
      px: x1 * Math.cos(rollRad) * p2 + Math.sin(rollRad) * 8.5,
      py: y1 * p2,
      p2
    };
  }

  function projectDroneLocal3D(lx, ly, pitchRad, rollRad) {
    const st1 = projectDronePitchStage(lx, ly, pitchRad);
    const st2 = projectDroneRollStage(st1.x1, st1.y1, rollRad);
    return { px: st2.px, py: st2.py, persp: st1.p1 * st2.p2 };
  }

  function drawPitchedDroneSprite(dImg, pitchRad, rollRad) {
    const slices = 20;
    const imgW = dImg.naturalWidth;
    const imgH = dImg.naturalHeight;
    const half = 58;
    const sCtx = ensureDroneTiltScratch();
    sCtx.clearRect(0, 0, DRONE_SCRATCH_HALF * 2, DRONE_SCRATCH_HALF * 2);

    // Pass 1: Horizontal strips apply 3D forward/back pitch foreshortening onto scratch canvas
    for (let i = 0; i < slices; i++) {
      const t0 = i / slices;
      const t1 = (i + 1) / slices;
      const tm = (i + 0.5) / slices;
      const pTop = projectDronePitchStage(0, -half + t0 * (half * 2), pitchRad);
      const pBot = projectDronePitchStage(0, -half + t1 * (half * 2), pitchRad);
      const pMid = projectDronePitchStage(0, -half + tm * (half * 2), pitchRad);
      const stripW = (half * 2) * pMid.p1;
      const dh = Math.max(0.5, pBot.y1 - pTop.y1) + (i < slices - 1 ? 0.65 : 0);
      sCtx.drawImage(
        dImg, 0, t0 * imgH, imgW, imgH / slices,
        DRONE_SCRATCH_HALF - stripW / 2, DRONE_SCRATCH_HALF + pTop.y1, stripW, dh
      );
    }

    // Pass 2: Vertical strips apply 3D left/right roll foreshortening onto main canvas
    const span = 72;
    for (let j = 0; j < slices; j++) {
      const t0 = j / slices;
      const t1 = (j + 1) / slices;
      const tm = (j + 0.5) / slices;
      const x0 = -span + t0 * (span * 2);
      const x1 = -span + t1 * (span * 2);
      const xMid = -span + tm * (span * 2);
      const rLeft = projectDroneRollStage(x0, 0, rollRad);
      const rRight = projectDroneRollStage(x1, 0, rollRad);
      const rMid = projectDroneRollStage(xMid, 0, rollRad);
      const dw = Math.max(0.5, rRight.px - rLeft.px) + (j < slices - 1 ? 0.65 : 0);
      const stripH = (span * 2) * rMid.p2;
      ctx.drawImage(
        droneTiltScratch,
        DRONE_SCRATCH_HALF + x0, DRONE_SCRATCH_HALF - span, x1 - x0, span * 2,
        rLeft.px, -stripH / 2, dw, stripH
      );
    }
  }

  function drawDroneTiltWisps(pitchRad, rollRad) {
    const absPitch = Math.abs(pitchRad);
    const absRoll = Math.abs(rollRad);
    ctx.lineWidth = 2.2;
    if (absPitch >= 0.03) {
      const amt = Math.min(1, absPitch / 0.34);
      const forward = pitchRad < 0;
      const thrustY = forward ? 44 : -44;
      const tailDy = forward ? 8 * amt : -8 * amt;
      ctx.strokeStyle = `rgba(103, 232, 249, ${(0.36 * amt).toFixed(3)})`;
      for (const rx of [-32, 32]) {
        const p0 = projectDroneLocal3D(rx, thrustY, pitchRad, rollRad);
        ctx.beginPath();
        ctx.moveTo(p0.px - 6, p0.py);
        ctx.quadraticCurveTo(p0.px, p0.py + tailDy, p0.px + 6, p0.py);
        ctx.stroke();
      }
    }
    if (absRoll >= 0.03) {
      const amt = Math.min(1, absRoll / 0.34);
      const leaningLeft = rollRad < 0;
      const thrustX = leaningLeft ? 44 : -44;
      const tailDx = leaningLeft ? 8 * amt : -8 * amt;
      ctx.strokeStyle = `rgba(103, 232, 249, ${(0.36 * amt).toFixed(3)})`;
      for (const ry of [-32, 32]) {
        const p0 = projectDroneLocal3D(thrustX, ry, pitchRad, rollRad);
        ctx.beginPath();
        ctx.moveTo(p0.px, p0.py - 6);
        ctx.quadraticCurveTo(p0.px + tailDx, p0.py, p0.px, p0.py + 6);
        ctx.stroke();
      }
    }
  }

  function drawDronePitchCue(pitchRad, rollRad) {
    const tiltMag = Math.hypot(pitchRad, rollRad);
    if (tiltMag < 0.025) return;
    const leanAmt = Math.min(1, tiltMag / 0.34);
    const ux = rollRad / tiltMag;
    const uy = pitchRad / tiltMag;
    const tiltAng = Math.atan2(uy, ux) + Math.PI / 2;
    const pLift = projectDroneLocal3D(-ux * 18, -uy * 18, pitchRad, rollRad);
    const pDip = projectDroneLocal3D(ux * 18, uy * 18, pitchRad, rollRad);

    ctx.save();
    ctx.fillStyle = `rgba(254, 249, 195, ${(0.18 * leanAmt).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(pLift.px, pLift.py, 17 * pLift.persp, 6.5 * pLift.persp, tiltAng, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(2, 6, 23, ${(0.20 * leanAmt).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(pDip.px, pDip.py, 16 * pDip.persp, 6 * pDip.persp, tiltAng, 0, Math.PI * 2);
    ctx.fill();

    drawDroneTiltWisps(pitchRad, rollRad);
    ctx.restore();
  }

  function drawVectorQuadDroneBody(stunned, pitchRad, rollRad) {
    const armOffsets = [[-32, -32], [32, -32], [-32, 32], [32, 32]];
    const center = projectDroneLocal3D(0, 0, pitchRad, rollRad);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 6;
    for (const [ax, ay] of armOffsets) {
      const p = projectDroneLocal3D(ax, ay, pitchRad, rollRad);
      ctx.beginPath(); ctx.moveTo(center.px, center.py); ctx.lineTo(p.px, p.py); ctx.stroke();
    }
    for (const [ax, ay] of armOffsets) {
      const p = projectDroneLocal3D(ax, ay, pitchRad, rollRad);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = stunned ? '#E879F9' : '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.px, p.py, 20 * p.persp * Math.cos(rollRad), 20 * p.persp * Math.cos(pitchRad), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(center.px, center.py);
    ctx.scale(Math.cos(rollRad) * center.persp, Math.cos(pitchRad) * center.persp);
    ctx.fillStyle = stunned ? '#7E22CE' : '#1D4ED8';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-22, -24, 44, 48, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSpinningDroneRotors(offsets, bladeR, stunned, pitchRad, rollRad) {
    const cosPitch = Math.cos(pitchRad);
    const cosRoll = Math.cos(rollRad);
    for (let idx = 0; idx < offsets.length; idx++) {
      const [rx, ry] = offsets[idx];
      const proj = projectDroneLocal3D(rx, ry, pitchRad, rollRad);
      const dir = idx % 2 === 0 ? 1 : -1;
      const ang = drone.rotorSpin * dir + idx * 0.8;
      ctx.save();
      ctx.translate(proj.px, proj.py);
      ctx.scale(proj.persp * cosRoll, proj.persp * cosPitch);
      ctx.fillStyle = stunned ? 'rgba(232, 121, 249, 0.22)' : 'rgba(103, 232, 249, 0.20)';
      ctx.beginPath(); ctx.arc(0, 0, bladeR, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(ang);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-bladeR * 0.88, 0); ctx.lineTo(bladeR * 0.88, 0);
      ctx.moveTo(0, -bladeR * 0.88); ctx.lineTo(0, bladeR * 0.88);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDroneFloorReticle(drawX, drawY) {
    ctx.save();
    ctx.translate(drawX, drawY);
    const retR = 34 + Math.sin(worldClock * 8) * 2.5;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.lineWidth = drone.beamPulse > 0 ? 5.6 : 3.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(0, 0, retR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = drone.held ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = drone.beamPulse > 0 ? 3.8 : 2.2;
    ctx.beginPath(); ctx.arc(0, 0, retR, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    if (drone.beamPulse > 0 || drone.held) {
      const beamG = ctx.createRadialGradient(0, 0, 4, 0, 0, retR + 10);
      beamG.addColorStop(0, drone.held ? 'rgba(250, 204, 21, 0.34)' : 'rgba(14, 165, 233, 0.36)');
      beamG.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath(); ctx.arc(0, 0, retR + 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawDroneHoverHintPill(drawX, drawY, showReticle) {
    const hint = showReticle ? computeDroneHoverHint() : '';
    if (!hint) return;
    const accent = hint.startsWith('📥') ? '#6EE7B7' : hint.startsWith('⚠️') ? '#FCA5A5' : '#FEF08A';
    ctx.save();
    ctx.font = '900 11.5px system-ui, sans-serif';
    const hw = ctx.measureText(hint).width + 18;
    const hx = Math.max(hw / 2 + 18, Math.min(W - hw / 2 - 18, drawX));
    const hy = Math.max(106, drawY - 72);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.roundRect(hx - hw / 2, hy - 14, hw, 21, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.fillText(hint, hx, hy);
    ctx.restore();
  }

  function drawDroneEvasiveSlipstream(drawX, drawY) {
    if (drone.evadeTrail.length === 0 && drone.evadeTimer <= 0) return;
    ctx.save();
    for (let i = 0; i < drone.evadeTrail.length; i++) {
      const pt = drone.evadeTrail[i];
      const a = Math.max(0, Math.min(0.55, (pt.life / 0.22) * 0.50));
      const r = 18 + (i / Math.max(1, drone.evadeTrail.length)) * 16;
      ctx.strokeStyle = `rgba(103, 232, 249, ${a.toFixed(3)})`;
      ctx.fillStyle = `rgba(56, 189, 248, ${(a * 0.35).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - 6, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (drone.evadeTimer > 0) {
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(drawX, drawY - 8, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBirdsEyeDrone(drawX, drawY, showReticle = true) {
    const swoopFrac = drone.swoopT > 0 ? Math.sin((drone.swoopT / 0.30) * Math.PI) : 0;
    const alt = 1 - swoopFrac * 0.48;
    const droneScale = 0.96 + alt * 0.14;
    const stunned = drone.stunTimer > 0;
    const pitchRad = drone.pitch || 0;
    const rollRad = drone.roll || 0;
    const evadeSpin = drone.evadeTimer > 0 ? (1 - drone.evadeTimer / 0.28) * Math.PI * 2 * drone.evadeSpinDir : 0;

    if (showReticle) drawDroneFloorReticle(drawX, drawY);
    drawDroneEvasiveSlipstream(drawX, drawY);

    ctx.save();
    ctx.translate(drawX + 20 * alt + rollRad * 8, drawY + 24 * alt + pitchRad * 7);
    ctx.scale(droneScale * 0.92 * Math.cos(rollRad), droneScale * 0.92 * Math.cos(pitchRad));
    ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    if (drone.bumpInvuln > 0 && drone.evadeTimer <= 0 && drone.tumbleTimer <= 0 && Math.floor(worldClock * 20) % 2 === 0) {
      ctx.globalAlpha = 0.62;
    }
    ctx.translate(drawX, drawY - 8 * alt);
    ctx.scale(droneScale, droneScale);
    ctx.rotate(rollRad * 0.16 + (drone.tumbleAngle || 0) + evadeSpin);

    if (drone.held) {
      drawBlockShapeTopDown(Math.sin(rollRad) * 5, 6 + Math.sin(pitchRad) * 5, drone.held.kind, 0.92, isBlockCaged(drone.held.kind));
    }

    const rotorOffsets = [[-32, -32], [32, -32], [-32, 32], [32, 32]];
    const dImg = ART.droneTop;
    if (dImg && dImg.complete && dImg.naturalWidth > 0) {
      if (stunned) { ctx.shadowColor = '#E879F9'; ctx.shadowBlur = 18; }
      drawPitchedDroneSprite(dImg, pitchRad, rollRad);
      ctx.shadowBlur = 0;
    } else {
      drawVectorQuadDroneBody(stunned, pitchRad, rollRad);
    }
    drawDronePitchCue(pitchRad, rollRad);
    drawSpinningDroneRotors(rotorOffsets, 17, stunned, pitchRad, rollRad);

    if (drone.held) {
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-22, -13, 44, 24, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 13.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(drone.held.kind), 0, 4);
    }
    ctx.restore();
    drawDroneHoverHintPill(drawX, drawY, showReticle);
  }

  function buildLeoLiveForgeCoaching(w) {
    const need = getWaveUnbundleNeed(w);
    const overPrism = Math.hypot(drone.x - PRISM.x, drone.y - PRISM.y) <= PRISM.r + 34;
    const heldKind = drone.held ? drone.held.kind : 0;
    const splittable = heldKind === 100 || heldKind === 10;
    const tot = counts.h * 100 + counts.t * 10 + counts.o;

    if (splittable && overPrism) {
      return {
        key: `unb-3-${waveIdx}-${heldKind}`,
        tag: `LEO'S UNBUNDLE STEP 3/3: Click / Tap / Space NOW so Crew splits [${heldKind}] into 10 ${heldKind === 100 ? 'Bundles (10s)' : 'Bags (1s)'}!`,
        amber: true
      };
    }
    if (splittable && (need || isBlockCaged(heldKind))) {
      return {
        key: `unb-2-${waveIdx}-${heldKind}`,
        tag: `LEO'S UNBUNDLE STEP 2/3: Fly your [${heldKind}] to the UNBUNDLE STATION & Click / Space!`,
        amber: true
      };
    }
    if (need) {
      return {
        key: `unb-1-${waveIdx}-${need.kind}-${counts.h}-${counts.t}`,
        tag: `LEO'S UNBUNDLE STEP 1/3: ${need.step1}`,
        amber: true
      };
    }
    if (harborStory.active && harborStory.mode === 'twostep') {
      const hs = w.harborSpec;
      const boatTot = harborStory.boatTens * 10 + harborStory.boatOnes;
      if (harborStory.stage === 1) {
        return {
          key: `harbor-s1-${waveIdx}`,
          tag: `⚓ LEO @ HQ · M2-L04 HARBOR TWIN-PIERS · WAVE ${w.wave}/${WAVES.length} · STEP 1 OF 2 (SUMMON RESCUE BOAT!)`,
          amber: false
        };
      }
      return {
        key: `harbor-s2-${waveIdx}-${boatTot}`,
        tag: boatTot === hs.transferC
          ? `🚤 LEO @ HQ · RESCUE BOAT LOADED (${boatTot}/${hs.transferC})! LAND AT COMMAND STATION TO SEAL!`
          : `🚤 LEO @ HQ · STEP 2 OF 2: TRANSFER ${hs.transferC} BAGS FROM NORTH PIER ONTO RESCUE BOAT (${boatTot}/${hs.transferC})!`,
        amber: boatTot !== hs.transferC
      };
    }
    if (harborStory.active && harborStory.mode === 'compare') {
      return {
        key: `harbor-cmp-${waveIdx}`,
        tag: `⚓ LEO @ HQ · M2-L04 HARBOR TWIN-PIERS · COMPARE NORTH PIER vs ${w.harborSpec.eastName} (${w.harborSpec.eastCount} BAGS)!`,
        amber: w.op === 'sub'
      };
    }
    if (isMegaDamWave(w)) {
      const subDone = w.op === 'sub' && tot > w.target && counts.h <= w.caps.h;
      return {
        key: subDone ? `dam-rem-${waveIdx}` : `dam-${waveIdx}-${w.title}`,
        tag: subDone
          ? '🚢 LEO @ HQ · M2-L05 MEGA-DAM: Unbundle complete! Drop subtracted loads onto the OFFSHORE CRANE SHIP!'
          : (w.op === 'add'
            ? `🌊 LEO @ HQ · M2-L05 OUTER MEGA-DAM · WAVE ${w.wave}/${WAVES.length} · GRAB FROM CARGO SHIPS (10s AUTO-BUNDLE!)`
            : `🌊 LEO @ HQ · M2-L05 OUTER MEGA-DAM · WAVE ${w.wave}/${WAVES.length} · UNBUNDLE & DROP ON CRANE SHIP`),
        amber: w.op === 'sub' || w.caps.h < 10
      };
    }
    if (w.op === 'sub' && tot > w.target && counts.h <= w.caps.h) {
      return {
        key: `sub-rem-${waveIdx}`,
        tag: 'LEO @ HQ: Unbundle complete! Drop subtracted bags into the QUARRY DUMP TRUCK!',
        amber: false
      };
    }
    const modeNote = w.op === 'sub' ? 'REMOVE BAGS TO QUARRY' : w.op === 'mix' ? '2-STEP SEAWALL STORY' : 'ADD BAGS FROM TRUCK';
    return {
      key: `drone-${waveIdx}-${w.title}`,
      tag: `LEO @ HQ · ${w.lessonCode} (${w.std.replace('math/', '')}) · WAVE ${w.wave}/${WAVES.length} · ${modeNote}`,
      amber: w.op === 'sub' || w.caps.h < 10 || w.caps.t < 30
    };
  }

  function buildBossHqBannerSpec() {
    const meta = LESSON_BOSS_META[bossFight.lessonIdx];
    if (bossFight.subPhase === 'ko') {
      return {
        key: `boss-ko-${bossFight.lessonIdx}`,
        tag: `🌈 LEO @ HQ · ${meta.lessonCode} BOSS CALMED!`,
        tagBg: '#15803D', glow: '#4ADE80',
        lead: 'Super Surge turned into a', pill: 'SUNNY HARBOR BREEZE',
        pillBg: '#FACC15', pillFg: '#0F172A', tail: '!', cheer: true
      };
    }
    if (bossFight.subPhase === 'arcade') {
      const activeBars = bossFight.hp <= 0 ? 0 : Math.min(5, Math.ceil(bossFight.hp / Math.max(1, bossFight.barHp)));
      return {
        key: `boss-arc-${bossFight.lessonIdx}-${activeBars}`,
        tag: `☀️ LEO @ HQ · ${meta.lessonCode} 5-BAR ARCADE BOSS (×${activeBars} BARS · 0 SHIELDS = FULL RESET!)`,
        tagBg: '#E11D48', glow: '#FACC15',
        lead: 'Hold [Click / Space] to blast:', pill: `🌀 ${meta.bossName}`,
        pillBg: '#F59E0B', pillFg: '#0F172A', tail: '(R-Click/[E] Evade + Solar Beam!)', cheer: false
      };
    }
    const v = BOSS_VOLLEYS[bossFight.lessonIdx][bossFight.volleyIdx] || BOSS_VOLLEYS[bossFight.lessonIdx][0];
    return {
      key: `boss-math-${bossFight.lessonIdx}-${bossFight.volleyIdx}`,
      tag: `⚡ LEO @ HQ · ${meta.lessonCode} (${meta.std.replace('math/', '')}) BOSS STAGE 1/2 · BEACONS ${bossFight.beaconsLit}/4`,
      tagBg: '#7C3AED', glow: '#DDD6FE',
      lead: 'Fly to Beacon Ring:', pill: v ? v.prompt : 'Lock Beacon',
      pillBg: '#5B21B6', pillFg: '#FEF08A', tail: '& Click/Space!', cheer: false
    };
  }

  function buildHqBannerSpec(w) {
    if (phase === 'boss') return buildBossHqBannerSpec();
    if (phase === 'gatedash') {
      return {
        key: `dash-${waveIdx}`,
        tag: 'LEO @ HQ · COLLECT THE MOVING GOLDEN RING TARGET!',
        tagBg: '#D97706',
        glow: '#FACC15',
        lead: 'Fly your Sky-Drone to collect:',
        pill: dash.prompt.replace(/[!?]+$/, ''),
        pillBg: '#F59E0B',
        pillFg: '#0F172A',
        tail: '!',
        cheer: dash.solved
      };
    }
    const coach = buildLeoLiveForgeCoaching(w);
    if (harborStory.active && harborStory.mode === 'twostep') {
      const hs = w.harborSpec;
      const boatTot = harborStory.boatTens * 10 + harborStory.boatOnes;
      const inStep1 = harborStory.stage === 1;
      return {
        key: coach.key,
        tag: coach.tag,
        tagBg: coach.amber ? '#B45309' : (inStep1 ? '#0284C7' : '#15803D'),
        glow: coach.amber ? '#FCD34D' : '#4ADE80',
        lead: inStep1 ? `Step 1/2 — Add +${hs.addB} Truck bags to North Pier:` : `Step 2/2 — Move ${hs.transferC} Pier bags to Boat:`,
        pill: inStep1 ? `${hs.startA} + ${hs.addB} Bags` : `Boat ${boatTot}/${hs.transferC} (${hs.step1Total} - ${hs.transferC})`,
        pillBg: inStep1 ? '#1D4ED8' : '#EA580C',
        pillFg: '#FFFFFF',
        tail: '!',
        cheer: !inStep1 && boatTot === hs.transferC
      };
    }
    return {
      key: coach.key,
      tag: coach.tag,
      tagBg: coach.amber ? '#B45309' : '#0284C7',
      glow: coach.amber ? '#FCD34D' : '#38BDF8',
      lead: w.lead || 'Solve & stack sandbags on the Seawall:',
      pill: `${w.title} Sandbags`,
      pillBg: '#1D4ED8',
      pillFg: '#FFFFFF',
      tail: '!',
      cheer: false
    };
  }

  function renderDroneScoreAndShieldPanel() {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = phase === 'boss' ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(844, 10, 418, 78, 14); ctx.fill(); ctx.stroke();
    if (phase === 'boss' && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'ko')) {
      const barsLeft = bossFight.hp <= 0 ? 0 : Math.min(5, Math.ceil(bossFight.hp / Math.max(1, bossFight.barHp)));
      ctx.fillStyle = '#1E3A8A';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(858, 22, 186, 26, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(barsLeft > 0 ? `⚡ 5-BAR BOSS · ×${barsLeft} LEFT` : '🌈 BOSS CALMED!', 951, 39);
    } else {
      const maxPips = phase === 'boss' ? bossFight.maxShields : 3;
      const curPips = phase === 'boss' ? bossFight.shields : shields;
      const pipStep = phase === 'boss' ? 30 : 36;
      for (let i = 0; i < maxPips; i++) {
        const sx = 868 + i * pipStep;
        ctx.fillStyle = i < curPips ? '#2563EB' : 'rgba(71,85,105,0.4)';
        ctx.strokeStyle = i < curPips ? '#FACC15' : '#64748B';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(sx, 36, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 11.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(i < curPips ? '⚡' : '×', sx, 40.5);
      }
    }
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE: ${score}`, W - 34, 41);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.roundRect(858, 60, 390, 13, 6.5); ctx.fill();
    if (phase === 'boss') {
      const frac = bossFight.subPhase === 'math' ? (bossFight.beaconsLit / 4) : Math.max(0, 1 - bossFight.hp / bossFight.maxHp);
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath(); ctx.roundRect(858, 60, frac * 390, 13, 6.5); ctx.fill();
    } else {
      ctx.fillStyle = stormTimer > 15 ? '#38BDF8' : '#F97316';
      ctx.beginPath(); ctx.roundRect(858, 60, Math.max(0, (stormTimer / 65) * 390), 13, 6.5); ctx.fill();
    }
  }

  function renderLeoHqAndScoreHud(w) {
    const hq = buildHqBannerSpec(w);
    if (hq.key !== hqComms.lastKey) {
      if (hqComms.lastKey !== '' && phase !== 'title') sfxComms();
      hqComms.lastKey = hq.key;
      hqComms.popTimer = 0.42;
      hqComms.talkTimer = 1.25;
    }

    const pCx = 58, pCy = 52, pR = 40;
    ctx.save();
    ctx.beginPath(); ctx.arc(pCx, pCy, pR, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A'; ctx.fill();
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3; ctx.stroke();
    const leoImg = (hq.cheer || hqComms.cheerTimer > 0 || boss.mood === 'win') ? ART.leoCheer : ART.leoTalk;
    const leoBob = hqComms.talkTimer > 0 ? Math.abs(Math.sin(worldClock * 18)) * 3.5 : Math.sin(worldClock * 3) * 1.5;
    if (leoImg && leoImg.complete && leoImg.naturalWidth > 0) ctx.drawImage(leoImg, pCx - 45, pCy - 48 - leoBob, 90, 90);
    ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(pCx - 34, pCy + 30, 68, 17, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A'; ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('📡 LEO · HQ', pCx, pCy + 42);
    ctx.restore();

    const bx = 116, by = 8, bw = 716, bh = 84;
    const popSc = hqComms.popTimer > 0 ? 1 + Math.sin((hqComms.popTimer / 0.42) * Math.PI) * 0.045 : 1;
    ctx.save();
    ctx.translate(bx + bw * 0.25, by + bh * 0.5);
    ctx.scale(popSc, popSc);
    ctx.translate(-(bx + bw * 0.25), -(by + bh * 0.5));
    ctx.beginPath();
    ctx.moveTo(bx + 16, by); ctx.lineTo(bx + bw - 16, by); ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + 16);
    ctx.lineTo(bx + bw, by + bh - 16); ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 16, by + bh);
    ctx.lineTo(bx + 16, by + bh); ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 16);
    ctx.lineTo(bx, by + 62); ctx.lineTo(bx - 18, by + 52); ctx.lineTo(bx, by + 42);
    ctx.lineTo(bx, by + 16); ctx.quadraticCurveTo(bx, by, bx + 16, by); ctx.closePath();
    const bGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    bGrad.addColorStop(0, '#FFFFFF');
    bGrad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = bGrad; ctx.fill();
    ctx.lineWidth = 5.5; ctx.strokeStyle = hqComms.popTimer > 0 ? '#FACC15' : hq.glow; ctx.stroke();
    ctx.lineWidth = 2.8; ctx.strokeStyle = '#0F172A'; ctx.stroke();

    const maxTagTextW = bw - 52;
    let tagPx = 11.5;
    while (tagPx > 9) {
      ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
      if (ctx.measureText(hq.tag).width <= maxTagTextW) break;
      tagPx -= 0.5;
    }
    ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
    const tagTextW = Math.min(maxTagTextW, ctx.measureText(hq.tag).width);
    const tagW = Math.min(bw - 28, tagTextW + 22);
    ctx.fillStyle = hq.tagBg; ctx.beginPath(); ctx.roundRect(bx + 14, by + 7, tagW, 21, 10); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.fillText(hq.tag, bx + 25, by + 22, tagW - 22);

    let fSz = 21, leadW = 0, pillW = 0, tailW = 0;
    while (fSz >= 14) {
      ctx.font = `900 ${fSz}px system-ui, sans-serif`; leadW = ctx.measureText(hq.lead + ' ').width;
      ctx.font = `900 ${fSz + 1}px system-ui, sans-serif`; pillW = ctx.measureText(hq.pill).width + 22;
      ctx.font = `900 ${fSz}px system-ui, sans-serif`; tailW = hq.tail ? ctx.measureText(' ' + hq.tail).width : 0;
      if (leadW + pillW + tailW <= bw - 32) break;
      fSz -= 1;
    }
    const rY = by + 64;
    let cX = bx + 16;
    ctx.font = `900 ${fSz}px system-ui, sans-serif`; ctx.fillStyle = '#0F172A'; ctx.textAlign = 'left';
    ctx.fillText(hq.lead + ' ', cX, rY); cX += leadW;
    ctx.fillStyle = hq.pillBg; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(cX, rY - fSz - 3, pillW, fSz + 13, 9); ctx.fill(); ctx.stroke();
    ctx.font = `900 ${fSz + 1}px system-ui, sans-serif`; ctx.fillStyle = hq.pillFg; ctx.textAlign = 'center';
    ctx.fillText(hq.pill, cX + pillW / 2, rY + 1); cX += pillW;
    if (hq.tail) {
      ctx.font = `900 ${fSz}px system-ui, sans-serif`;
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText(' ' + hq.tail, cX, rY);
    }
    ctx.restore();
    renderDroneScoreAndShieldPanel();
  }

  function drawSingleMovingGoldenRingTarget(t) {
    const isLit = dash.litIdx === t.idx && dash.solved;
    const isWrong = t.wrongCd > 0;
    const isNear = !dash.solved && !isWrong && Math.hypot(drone.x - t.x, drone.y - t.y) <= 98;
    const bobY = Math.sin(t.bob) * 4;
    const ringR = 46;
    const sc = isLit
      ? Math.max(0.35, (dash.clearTimer / 0.72) * 1.24)
      : (isNear ? 1.07 : 1.0);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(t.x + 5, t.y + 18, 42 * sc, 24 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(t.x, t.y + bobY);
    ctx.scale(sc, sc);

    const halo = ctx.createRadialGradient(0, 0, 14, 0, 0, isLit ? 110 : 82);
    halo.addColorStop(0, isLit ? 'rgba(255, 255, 255, 0.92)' : isWrong ? 'rgba(248, 113, 113, 0.34)' : 'rgba(253, 224, 71, 0.34)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, isLit ? 110 : 82, 0, Math.PI * 2); ctx.fill();

    if (isNear) {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -worldClock * 32;
      ctx.beginPath(); ctx.arc(0, 0, ringR + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = isLit ? 'rgba(22, 101, 52, 0.72)' : isWrong ? 'rgba(127, 29, 29, 0.68)' : 'rgba(15, 23, 42, 0.56)';
    ctx.beginPath(); ctx.arc(0, 0, ringR - 4, 0, Math.PI * 2); ctx.fill();

    ctx.shadowColor = isLit ? '#FEF08A' : '#F59E0B';
    ctx.shadowBlur = isLit ? 24 : 10;
    ctx.strokeStyle = isLit ? '#4ADE80' : isWrong ? '#94A3B8' : '#B45309';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = isLit ? '#FEF08A' : isWrong ? '#FCA5A5' : '#FACC15';
    ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, ringR, -Math.PI * 0.78, -Math.PI * 0.18); ctx.stroke();

    for (let k = 0; k < 4; k++) {
      const a = t.spin * 0.4 + k * (Math.PI / 2);
      ctx.strokeStyle = isNear ? '#6EE7B7' : '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (ringR - 8), Math.sin(a) * (ringR - 8));
      ctx.lineTo(Math.cos(a) * (ringR + 8), Math.sin(a) * (ringR + 8));
      ctx.stroke();
    }

    for (const off of [0, Math.PI]) {
      const sa = t.spin + off;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * ringR, Math.sin(sa) * ringR, isLit ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const txt = dash.lanes[t.idx] || '';
    const fSize = txt.length > 26 ? 14.5 : txt.length > 16 ? 16.5 : 19;
    ctx.font = `900 ${fSize}px system-ui, sans-serif`;
    const tw = Math.max(84, Math.min(256, ctx.measureText(txt).width + 30));
    ctx.fillStyle = isLit ? 'rgba(20, 83, 45, 0.96)' : 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = isNear ? '#34D399' : isLit ? '#FEF08A' : '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-tw / 2, -19, tw, 38, 19);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLit ? '#FEF08A' : '#FFFFFF';
    fillFittedText(txt, 0, 6.5, tw - 22, fSize, 900);
    ctx.restore();
  }

  function renderBirdsEyeSkyGateFlight() {
    drawBirdsEyeCityBelow(0);
    drawRooftopForgeHelideck();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(W / 2 - 470, 110, 940, 42, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    fillFittedText(`✨ COLLECT THE GOLDEN RING: ${dash.prompt}`, W / 2, 138, 904, 20.5, 900);

    for (const t of dash.targets) {
      drawSingleMovingGoldenRingTarget(t);
    }

    if (dash.solved && dash.shockR > 0 && dash.shockR < 260) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - dash.shockR / 260);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(dash.shockX, dash.shockY, dash.shockR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    drawBirdsEyeDrone(drone.x, drone.y, true);
  }

  function drawSunnyBreezeCelebrationOverlay(isFinalVictory) {
    const meta = LESSON_BOSS_META[bossFight.lessonIdx];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = isFinalVictory ? '#FACC15' : '#4ADE80';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(W / 2 - 455, 118, 910, 456, 24); ctx.fill(); ctx.stroke();
    if (ART.surgeWin && ART.surgeWin.complete && ART.surgeWin.naturalWidth > 0) {
      ctx.drawImage(ART.surgeWin, W / 2 - 80, 138, 160, 160);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = isFinalVictory ? '#38BDF8' : '#4ADE80';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(
      isFinalVictory
        ? '🌈 ALL 3 LESSONS & 10 WAVES COMPLETE — HARBOR SAVED!'
        : `🌈 ${meta.lessonCode} (${meta.std.replace('math/', '')}) BOSS BATTLE COMPLETE!`,
      W / 2, 322
    );
    ctx.fillStyle = '#FDE047';
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.fillText(
      isFinalVictory ? 'SEA-WALL HELD — SUPER SURGE CALMED TO A BREEZE!' : 'SUPER SURGE PUSHED BACK TO SEA!',
      W / 2, 368
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(`Leo @ HQ: "Incredible flying, Pilot!" · Score: ${score}`, W / 2, 412);
    const btnW = isFinalVictory ? 360 : 530;
    ctx.fillStyle = isFinalVictory ? '#F59E0B' : '#22C55E';
    ctx.beginPath(); ctx.roundRect(W / 2 - btnW / 2, 446, btnW, 66, 16); ctx.fill();
    ctx.fillStyle = isFinalVictory ? '#0F172A' : '#052E16';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillText(isFinalVictory ? '↻ FLY AGAIN (FRESH NUMBERS)' : `▶ NEXT LESSON: ${meta.nextLabel}`, W / 2, 488);
    ctx.fillStyle = '#93C5FD';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('Click / Tap / Press [Enter] or [Space] to continue!', W / 2, 544);
  }

  const DRONE_OPENING_CARDS = [
    {
      num: '1',
      accent: '#38BDF8',
      pillBg: 'rgba(14, 116, 144, 0.55)',
      title: 'ADD OR REMOVE BAGS',
      lines: ['Wall bags start pre-built!', 'Grab from Conveyor (+) or', 'drop in Quarry Dump Truck (-).'],
      badge: '[100] Pallets · [10] · [1]'
    },
    {
      num: '2',
      accent: '#FACC15',
      pillBg: 'rgba(146, 64, 14, 0.62)',
      title: 'HOW TO UNBUNDLE',
      lines: ['Need smaller bags?', 'Bring [100] or [10] to Crew', 'at the UNBUNDLE STATION!'],
      badge: '100 → ten 10s · 10 → ten 1s'
    },
    {
      num: '3',
      accent: '#4ADE80',
      pillBg: 'rgba(20, 83, 45, 0.60)',
      title: 'SEAL & CALM BOSS',
      lines: ['Land at COMMAND STATION,', 'collect moving Golden Rings,', 'and calm Super Surge!'],
      badge: 'Landing Pad + 4 Beacons'
    }
  ];

  function drawDroneOpeningStepCard(card, sx, sy) {
    const sw = 308, sh = 236, cx = sx + sw / 2;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.strokeStyle = card.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 18); ctx.fill(); ctx.stroke();

    ctx.fillStyle = card.accent;
    ctx.beginPath(); ctx.arc(cx, sy + 34, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0F172A';
    fillFittedText(card.num, cx, sy + 41, 28, 20, 900);

    ctx.fillStyle = card.accent;
    fillFittedText(card.title, cx, sy + 82, sw - 32, 19, 900);

    ctx.fillStyle = '#F8FAFC';
    card.lines.forEach((ln, idx) => {
      fillFittedText(ln, cx, sy + 114 + idx * 26, sw - 32, 16.5, 700);
    });

    ctx.fillStyle = card.pillBg;
    ctx.strokeStyle = card.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(sx + 18, sy + 186, sw - 36, 34, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    fillFittedText(card.badge, cx, sy + 208, sw - 52, 14, 800);
  }

  function renderDroneOpeningScreen() {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2, cardX = 120, cardY = 72, cardW = 1040, cardH = 576;
    const bgGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.98)');
    bgGrad.addColorStop(1, 'rgba(23, 37, 84, 0.98)');
    ctx.fillStyle = bgGrad;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 26); ctx.fill(); ctx.stroke();

    const leoImg = ART.leoCheer && ART.leoCheer.complete && ART.leoCheer.naturalWidth > 0 ? ART.leoCheer : ART.leoTalk;
    if (leoImg && leoImg.complete && leoImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(186, 150, 38, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A'; ctx.fill();
      ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3; ctx.stroke();
      ctx.clip();
      ctx.drawImage(leoImg, 144, 108, 84, 84);
      ctx.restore();
    }

    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(cx - 210, 94, 420, 32, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    fillFittedText('LEO @ HQ  ·  GRADE 2 MATH  ·  2D SKY-DRONE', cx, 115, 392, 13.5, 900);

    ctx.fillStyle = '#FFFFFF';
    fillFittedText('QUARRY SANDBAG SEA-WALL DEFENSE', cx, 168, 790, 38, 900);

    ctx.fillStyle = '#BAE6FD';
    fillFittedText('Help Leo build the exact sandbag total on the Seawall to block Super Surge!', cx, 206, 790, 18.5, 700);

    DRONE_OPENING_CARDS.forEach((card, idx) => {
      drawDroneOpeningStepCard(card, 154 + idx * 332, 232);
    });

    const btnGrad = ctx.createLinearGradient(0, 492, 0, 560);
    btnGrad.addColorStop(0, '#FDE047');
    btnGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = btnGrad;
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(cx - 230, 492, 460, 68, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    fillFittedText('▶  START DRONE MISSION!', cx, 535, 424, 24, 900);

    ctx.fillStyle = '#CBD5E1';
    fillFittedText('Move: Mouse, Touch, or WASD  ·  Grab & Drop: Click / Space  ·  Evade: Right-Click or [E]', cx, 604, 968, 15.5, 700);
  }

  function renderPhaseOverlays(w) {
    if (phase === 'title') {
      renderDroneOpeningScreen();
    } else if (phase === 'waveclear') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FDE047';
      fillFittedText(`FLOODGATE ${w.wave} SEALED — SURGE BLOCKED!`, W / 2, H / 2, 1080, 44, 900);
    } else if (phase === 'lessonclear' || phase === 'victory') {
      drawSunnyBreezeCelebrationOverlay(phase === 'victory');
    }
  }

  function drawSuperSurgeSpinningVortex(cx, cy, recoilScale) {
    const vImg = ART.surgeVortex;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(recoilScale, recoilScale);

    // Expanding churning sea-foam wake rings on the water beneath Super Surge
    for (let k = 0; k < 2; k++) {
      const prog = (worldClock * 1.35 + k * 0.5) % 1;
      const wakeR = 36 + prog * 36;
      ctx.strokeStyle = `rgba(165, 243, 252, ${((1 - prog) * 0.42).toFixed(3)})`;
      ctx.lineWidth = 2.4 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(0, 4, wakeR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer 360-degree spinning hurricane disc with organic cyclone flex
    const flexX = 1 + Math.sin(worldClock * 7.4) * 0.032;
    const flexY = 1 - Math.sin(worldClock * 7.4) * 0.032;
    ctx.save();
    ctx.scale(flexX, flexY);
    ctx.rotate(boss.spinAngle);
    ctx.drawImage(vImg, -62, -62, 124, 124);
    ctx.restore();

    // Inner differential faster-spinning eye-wall ring (spins 1.48x faster for fluid depth!)
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.62;
    ctx.rotate(boss.innerSpinAngle);
    ctx.drawImage(vImg, -47, -47, 94, 94);
    ctx.restore();

    // Orbiting sea-foam wind streaks & water spray droplets whipping counter-clockwise around the cyclone
    for (let s = 0; s < 5; s++) {
      const ang = boss.spinAngle * 1.32 - s * ((Math.PI * 2) / 5);
      const rad = 50 + (s % 2) * 8 + Math.sin(worldClock * 6 + s) * 3;
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(34, 211, 238, 0.68)';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(0, 0, rad, ang - 0.46, ang);
      ctx.stroke();
      const dx = Math.cos(ang - 0.54) * (rad + 3);
      const dy = Math.sin(ang - 0.54) * (rad + 3);
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSuperSurgeRainSquall(cx, cy) {
    ctx.save();
    // Translucent dark-cyan hurricane rain canopy beneath & around Super Surge
    const mistG = ctx.createRadialGradient(cx, cy + 4, 20, cx, cy + 4, 102);
    mistG.addColorStop(0, 'rgba(8, 145, 178, 0.22)');
    mistG.addColorStop(0.68, 'rgba(14, 116, 144, 0.14)');
    mistG.addColorStop(1, 'rgba(14, 116, 144, 0)');
    ctx.fillStyle = mistG;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 102, 0, Math.PI * 2);
    ctx.fill();

    // 26 driving slanted raindrop needles whipping counter-clockwise around Super Surge
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const band = i % 3;
      const fallProg = (worldClock * (2.6 + band * 0.45) + i * 0.19) % 1;
      const orbitAng = -worldClock * (3.7 + band * 0.75) - i * 0.92;
      const rad = 30 + band * 23 + (1 - fallProg) * 14;
      const rx = cx + Math.cos(orbitAng) * rad;
      const ry = cy + Math.sin(orbitAng) * rad;
      // Counter-clockwise tangent (-sin, cos)? Wait: d/dt(cos(-w t), sin(-w t)) = (sin(ang), -cos(ang))?
      // At ang=0 (right, +X), counter-clockwise moves UP (-Y): (0, -1) = (sin(0), -cos(0))!
      const ccwTx = Math.sin(orbitAng);
      const ccwTy = -Math.cos(orbitAng);
      const streakDx = ccwTx * 7 - Math.cos(orbitAng) * 3;
      const streakDy = ccwTy * 7 + 8;
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(186, 230, 253, ${(0.42 + (1 - fallProg) * 0.38).toFixed(3)})`
        : `rgba(224, 242, 254, ${(0.35 + (1 - fallProg) * 0.36).toFixed(3)})`;
      ctx.lineWidth = i % 3 === 0 ? 2.0 : 1.5;
      ctx.beginPath();
      ctx.moveTo(rx - streakDx * 0.5, ry - streakDy * 0.5);
      ctx.lineTo(rx + streakDx * 0.5, ry + streakDy * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRainSplashesAndLostPackages() {
    for (const sp of rainSplashes) {
      const prog = 1 - sp.life / sp.maxLife;
      const r = 1.8 + prog * sp.maxR;
      ctx.fillStyle = `rgba(14, 116, 144, ${((1 - prog) * 0.28).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, r, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(240, 249, 255, ${((1 - prog) * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const lp of lostPackages) {
      const alpha = Math.max(0, Math.min(1, lp.life / 0.35));
      const sc = 0.55 + 0.42 * (lp.life / lp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(lp.x, lp.y);
      ctx.rotate(lp.rot);
      drawBlockShapeTopDown(0, 0, lp.kind, sc, false);
      ctx.restore();
    }
  }

  function drawSuperSurgeUprightFace(cx, cy, recoilScale) {
    const fImg = ART.surgeFace;
    if (!fImg || !fImg.complete || fImg.naturalWidth <= 0) return;
    const toDroneX = drone.x - cx;
    const toDroneY = drone.y - cy;
    const dist = Math.hypot(toDroneX, toDroneY) || 1;
    const lookX = (toDroneX / dist) * 2.6;
    const lookY = (toDroneY / dist) * 2.2;

    const laughing = boss.mood === 'laugh' || (phase === 'forge' && boss.dropCooldown < 0.65);
    const bounceY = laughing ? -Math.abs(Math.sin(worldClock * 22)) * 3.0 : 0;
    const shudderX = boss.mood === 'hit' ? Math.sin(worldClock * 42) * 3.2 : 0;
    const squashX = laughing ? 1.08 : (1 + Math.sin(worldClock * 4.6) * 0.028);
    const squashY = laughing ? 0.94 : (1 - Math.sin(worldClock * 4.6) * 0.028);

    ctx.save();
    ctx.translate(cx + lookX + shudderX, cy + lookY + bounceY);
    ctx.scale(recoilScale * squashX, recoilScale * squashY);
    // Keep face strictly upright in place (only tiny +-4 deg expressive head-tilt toward drone!)
    ctx.rotate((toDroneX / dist) * 0.075);
    ctx.drawImage(fImg, -20, -20, 40, 40);

    // Quick natural cartoon eye-blink every 3.8s
    const blinkPhase = worldClock % 3.8;
    if (blinkPhase > 3.68 && boss.mood !== 'hit') {
      ctx.fillStyle = '#1C98B4';
      ctx.beginPath();
      ctx.ellipse(-6.5, -2.5, 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.ellipse(6.5, -2.5, 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSuperSurgeBoss(scaleMult = 1) {
    const bobY = Math.sin(worldClock * 3.2) * 4.5;
    const cx = boss.x;
    const cy = boss.y + bobY;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.beginPath();
    ctx.ellipse(cx + 16 * scaleMult, cy + 44 * scaleMult, 48 * scaleMult, 25 * scaleMult, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (boss.mood === 'win') {
      const wImg = ART.surgeWin;
      if (wImg && wImg.complete && wImg.naturalWidth > 0) {
        const sz = 116 * scaleMult;
        ctx.drawImage(wImg, cx - sz / 2, cy - sz / 2, sz, sz);
      }
      return;
    }

    const recoilScale = (boss.mood === 'hit' ? 0.91 + Math.sin(worldClock * 28) * 0.05 : 1) * scaleMult;
    drawSuperSurgeRainSquall(cx, cy);
    const vImg = ART.surgeVortex;
    if (vImg && vImg.complete && vImg.naturalWidth > 0) {
      drawSuperSurgeSpinningVortex(cx, cy, recoilScale);
      drawSuperSurgeUprightFace(cx, cy, recoilScale);
    } else if (ART.surgeIdle && ART.surgeIdle.complete && ART.surgeIdle.naturalWidth > 0) {
      const sz = 108 * scaleMult;
      ctx.drawImage(ART.surgeIdle, cx - sz / 2, cy - sz / 2, sz, sz);
    }
  }

  function drawBossBoardwalkBeacons() {
    const xs = [290, 520, 760, 990];
    for (let i = 0; i < 4; i++) {
      const lit = i < bossFight.beaconsLit;
      ctx.save();
      ctx.fillStyle = lit ? 'rgba(22, 101, 52, 0.94)' : 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = lit ? '#4ADE80' : '#64748B';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(xs[i] - 72, 152, 144, 28, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = lit ? '#FEF08A' : '#CBD5E1';
      ctx.font = '900 12.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lit ? `⚡ BEACON ${i + 1} LIT` : `○ BEACON ${i + 1}/4`, xs[i], 171);
      ctx.restore();
    }
  }

  const SURGE_FIVE_BAR_PALETTES = {
    1: { c0: '#DC2626', c1: '#FB7185', u0: 'rgba(153, 27, 27, 0.80)', u1: 'rgba(220, 38, 38, 0.85)', border: '#FB7185', glow: '#F43F5E' },
    2: { c0: '#D97706', c1: '#FEF08A', u0: 'rgba(180, 83, 9, 0.78)', u1: 'rgba(245, 158, 11, 0.84)', border: '#FACC15', glow: '#F59E0B' },
    3: { c0: '#10B981', c1: '#84CC16', u0: 'rgba(5, 150, 105, 0.78)', u1: 'rgba(16, 185, 129, 0.84)', border: '#4ADE80', glow: '#10B981' },
    4: { c0: '#2563EB', c1: '#38BDF8', u0: 'rgba(29, 78, 216, 0.78)', u1: 'rgba(56, 189, 248, 0.84)', border: '#38BDF8', glow: '#0EA5E9' },
    5: { c0: '#9333EA', c1: '#F472B6', u0: 'rgba(126, 34, 206, 0.78)', u1: 'rgba(232, 121, 249, 0.84)', border: '#E879F9', glow: '#C084FC' }
  };

  function drawDroneArcadeShieldsAndBeamHud() {
    const shX = 36, shY = 108, shW = 258, shH = 34;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
    ctx.strokeStyle = bossFight.tripleTimer > 0 ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(shX, shY, shW, shH, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SHIELDS', shX + 10, shY + 22);
    for (let s = 0; s < bossFight.maxShields; s++) {
      const on = s < bossFight.shields;
      const sx = shX + 72 + s * 13;
      ctx.fillStyle = on ? '#38BDF8' : 'rgba(51, 65, 85, 0.72)';
      ctx.strokeStyle = on ? '#FEF08A' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(sx, shY + 8, 9.5, 18, 3.5); ctx.fill(); ctx.stroke();
    }
    if (bossFight.freezeTimer > 0 || bossFight.tripleTimer > 0) {
      ctx.fillStyle = bossFight.freezeTimer > 0 ? '#67E8F9' : '#FACC15';
      ctx.font = '900 10.8px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(bossFight.freezeTimer > 0 ? `❄️ ${bossFight.freezeTimer.toFixed(1)}s` : `3X ${Math.ceil(bossFight.tripleTimer)}s`, shX + shW - 8, shY + 22);
    }

    const sbX = 966, sbY = 108, sbW = 278, sbH = 34;
    const sbReady = bossFight.solarSplitCd <= 0;
    const sbPct = sbReady ? 1 : Math.max(0, Math.min(1, 1 - bossFight.solarSplitCd / 3.0));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
    ctx.strokeStyle = sbReady ? '#F0ABFC' : '#64748B';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(sbX, sbY, sbW, sbH, 11); ctx.fill(); ctx.stroke();
    if (sbPct > 0) {
      const sbG = ctx.createLinearGradient(sbX + 4, sbY, sbX + sbW - 4, sbY);
      sbG.addColorStop(0, sbReady ? '#7C3AED' : 'rgba(124, 58, 237, 0.55)');
      sbG.addColorStop(1, sbReady ? '#EC4899' : 'rgba(56, 189, 248, 0.55)');
      ctx.fillStyle = sbG;
      ctx.beginPath(); ctx.roundRect(sbX + 4, sbY + 4, (sbW - 8) * sbPct, sbH - 8, 8); ctx.fill();
    }
    ctx.fillStyle = sbReady ? '#FEF08A' : '#E2E8F0';
    fillFittedText(sbReady ? '☀️ SOLAR BEAM [R-CLICK / E]: READY!' : `☀️ SOLAR BEAM: ${bossFight.solarSplitCd.toFixed(1)}s`, sbX + sbW / 2, sbY + 21, sbW - 18, 11.5, 900);
  }

  function drawBossStormGaleMeter() {
    const meta = LESSON_BOSS_META[bossFight.lessonIdx];
    const unitBarHp = Math.max(1, bossFight.barHp || Math.round(bossFight.maxHp / 5));
    const activeBarIdx = bossFight.hp <= 0 ? 0 : Math.min(5, Math.ceil(bossFight.hp / unitBarHp));
    const barBaseHp = activeBarIdx > 0 ? (activeBarIdx - 1) * unitBarHp : 0;
    const hpInBar = activeBarIdx > 0 ? (bossFight.hp - barBaseHp) : 0;
    const curBarPct = Math.max(0, Math.min(1, hpInBar / unitBarHp));
    const lagInBar = activeBarIdx > 0 ? Math.max(hpInBar, bossFight.displayHp - barBaseHp) : 0;
    const curLagPct = Math.max(curBarPct, Math.min(1, lagInBar / unitBarHp));
    const curPal = SURGE_FIVE_BAR_PALETTES[activeBarIdx] || SURGE_FIVE_BAR_PALETTES[1];
    const barX = 308, barY = 108, barW = 644, barH = 34;
    const innerX = barX + 5, innerY = barY + 5, innerW = barW - 10, innerH = barH - 10;

    ctx.save();
    drawDroneArcadeShieldsAndBeamHud();
    ctx.shadowColor = bossFight.hitFlash > 0.1 ? '#FEF08A' : curPal.glow;
    ctx.shadowBlur = bossFight.hitFlash > 0.1 ? 18 : 10;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = bossFight.hitFlash > 0.15 ? '#FFFFFF' : curPal.border;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 12); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;

    if (activeBarIdx >= 2) {
      const nextPal = SURGE_FIVE_BAR_PALETTES[activeBarIdx - 1];
      const underG = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY);
      underG.addColorStop(0, nextPal.u0);
      underG.addColorStop(1, nextPal.u1);
      ctx.fillStyle = underG;
      ctx.beginPath(); ctx.roundRect(innerX, innerY, innerW, innerH, 8); ctx.fill();
    }
    if (curLagPct > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(innerX, innerY, innerW * curLagPct, innerH, 8); ctx.fill();
    }
    if (curBarPct > 0) {
      const hpG = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY);
      hpG.addColorStop(0, curPal.c0);
      hpG.addColorStop(1, curPal.c1);
      ctx.fillStyle = hpG;
      ctx.beginPath(); ctx.roundRect(innerX, innerY, innerW * curBarPct, innerH, 8); ctx.fill();
    }

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.44)';
    ctx.lineWidth = 1.5;
    for (let seg = 1; seg < 10; seg++) {
      const nx = innerX + (innerW * seg) / 10;
      ctx.beginPath(); ctx.moveTo(nx, innerY); ctx.lineTo(nx, innerY + innerH); ctx.stroke();
    }

    const pipColors = ['#FB7185', '#FACC15', '#4ADE80', '#38BDF8', '#E879F9'];
    for (let bIdx = 0; bIdx < 5; bIdx++) {
      const lit = bIdx < activeBarIdx;
      ctx.fillStyle = lit ? pipColors[bIdx] : 'rgba(30, 41, 59, 0.85)';
      ctx.strokeStyle = lit ? '#FFFFFF' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(innerX + 7 + bIdx * 11, innerY + 5, 8.5, 14, 2.5); ctx.fill(); ctx.stroke();
    }

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#020617';
    ctx.font = '900 13.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.strokeText(`×${activeBarIdx}`, innerX + 66, barY + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`×${activeBarIdx}`, innerX + 66, barY + 22);

    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const title = bossFight.subPhase === 'ko' ? `🌈 ${meta.bossName} — SUNNY!!` : `🌀 ${meta.bossName}`;
    ctx.strokeText(title, barX + barW / 2, barY + 22);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(title, barX + barW / 2, barY + 22);

    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'right';
    const hpDisp = Number.isInteger(bossFight.hp) ? String(bossFight.hp) : bossFight.hp.toFixed(1);
    const hpTxt = `${hpDisp} / ${bossFight.maxHp}`;
    ctx.strokeText(hpTxt, barX + barW - 14, barY + 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(hpTxt, barX + barW - 14, barY + 22);
    ctx.restore();
  }

  function drawBossSingleGoldenBeaconPad(pad, idx, v, hovIdx) {
    const isLit = bossFight.litPadIdx === idx;
    const isWrong = bossFight.wrongPadIdx === idx;
    const isHov = hovIdx === idx;
    const r = isHov ? 61 : 57;
    ctx.save();
    ctx.translate(pad.x, pad.y);
    const glow = ctx.createRadialGradient(0, 0, 14, 0, 0, 88);
    glow.addColorStop(0, isLit ? 'rgba(254, 240, 138, 0.85)' : 'rgba(253, 224, 71, 0.28)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = isLit ? 'rgba(22, 101, 52, 0.86)' : isWrong ? 'rgba(127, 29, 29, 0.84)' : 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isLit ? '#4ADE80' : isWrong ? '#F87171' : '#B45309';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isLit ? '#FEF08A' : isHov ? '#FFFFFF' : '#FACC15';
    ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    const spk = worldClock * 3.2 + idx * 2.1;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(Math.cos(spk) * r, Math.sin(spk) * r, 4, 0, Math.PI * 2); ctx.fill();

    const txt = (v && v.lanes[idx]) ? v.lanes[idx] : '';
    const fSz = txt.length > 18 ? 15.5 : 19;
    ctx.font = `900 ${fSz}px system-ui, sans-serif`;
    const tw = Math.max(82, ctx.measureText(txt).width + 28);
    ctx.fillStyle = isLit ? '#14532D' : '#0F172A';
    ctx.strokeStyle = isHov ? '#34D399' : '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(-tw / 2, -19, tw, 38, 19); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText(txt, 0, 6.5);
    ctx.restore();
  }

  function drawBossMathArena() {
    const v = BOSS_VOLLEYS[bossFight.lessonIdx][bossFight.volleyIdx];
    drawBossBoardwalkBeacons();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(W / 2 - 470, 108, 940, 38, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚡ ${v ? v.prompt : 'LOCK THE HARBOR BEACON!'}`, W / 2, 134);

    const hovIdx = findHoveredBossRingPad(drone.x, drone.y);
    for (let i = 0; i < 3; i++) {
      drawBossSingleGoldenBeaconPad(BOSS_RING_PADS[i], i, v, hovIdx);
      if (bossFight.litPadIdx === i && bossFight.shockR > 0 && bossFight.shockR < 240) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - bossFight.shockR / 240);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(BOSS_RING_PADS[i].x, BOSS_RING_PADS[i].y, bossFight.shockR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawBossTurbinesAndSunOrbs() {
    const chargeFrac = 1 - Math.max(0, Math.min(1, bossFight.turbineChargeCd / Math.max(0.1, bossFight.maxTurbineCd)));
    BOSS_TURBINE_PADS.forEach((tb, idx) => {
      const isNext = idx === bossFight.chargedTurbineIdx;
      const ready = isNext && bossFight.turbineChargeCd <= 0;
      ctx.save();
      ctx.translate(tb.x, tb.y);
      if (ready) { ctx.shadowColor = '#FACC15'; ctx.shadowBlur = 18; }
      ctx.fillStyle = ready ? 'rgba(120, 53, 15, 0.92)' : 'rgba(15, 23, 42, 0.80)';
      ctx.strokeStyle = ready ? '#FEF08A' : '#475569';
      ctx.lineWidth = ready ? 4.2 : 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      if (isNext && !ready) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeFrac);
        ctx.stroke();
      }
      ctx.fillStyle = ready ? '#FEF08A' : isNext ? '#FCD34D' : '#94A3B8';
      ctx.font = '900 11.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ready ? `⚡ ${tb.label} READY!` : `${tb.label} TURBINE`, 0, -3);
      ctx.font = '800 9.8px system-ui, sans-serif';
      ctx.fillText(ready ? '-8 GALE!' : (isNext ? `${Math.round(chargeFrac * 100)}%` : 'Standby'), 0, 13);
      ctx.restore();
    });

    for (const orb of bossFight.sunOrbs) {
      const sc = 1 + Math.sin(orb.pulse) * 0.09;
      ctx.save();
      ctx.translate(orb.x, orb.y);
      ctx.scale(sc, sc);
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌟 3X', 0, 4);
      ctx.restore();
    }
  }

  function drawBossEddiesAndSquallLanes() {
    for (const sq of bossFight.squallLanes) {
      const pos = sq.pos !== undefined ? sq.pos : sq.y;
      ctx.save();
      ctx.fillStyle = sq.warnT > 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(125, 211, 252, 0.56)';
      ctx.strokeStyle = sq.warnT > 0 ? '#38BDF8' : '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(sq.warnT > 0 ? [12, 8] : []);
      if (sq.vertical) {
        ctx.fillRect(pos - 22, 148, 44, H - 176);
        ctx.beginPath();
        ctx.moveTo(pos - 22, 148); ctx.lineTo(pos - 22, H - 28);
        ctx.moveTo(pos + 22, 148); ctx.lineTo(pos + 22, H - 28);
        ctx.stroke();
      } else {
        ctx.fillRect(42, pos - 22, W - 84, 44);
        ctx.beginPath();
        ctx.moveTo(42, pos - 22); ctx.lineTo(W - 42, pos - 22);
        ctx.moveTo(42, pos + 22); ctx.lineTo(W - 42, pos + 22);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (!sq.vertical) {
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 12.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sq.warnT > 0 ? '⚠️ TIDAL SQUALL BEAM — FLY CLEAR!' : '🌬️ STORM SQUALL!', W / 2, pos + 5);
      }
      ctx.restore();
    }
    for (const ed of bossFight.eddies) {
      if (ed.kind === 'ring') {
        ctx.save();
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(ed.x, ed.y, ed.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ed.x, ed.y, ed.r - 5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (ed.kind === 'spark') {
        ctx.save();
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(ed.x, ed.y, ed.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        drawBlockShapeTopDown(ed.x, ed.y, 'eddy', 0.92);
      }
    }
  }

  function drawBossSolarBoltsAndFreeze() {
    for (const b of bossFight.solarBolts) {
      const ang = Math.atan2(b.vy, b.vx);
      const isSplit = b.kind === 'split';
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.shadowColor = b.color;
      ctx.shadowBlur = isSplit ? 16 : 10;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, isSplit ? 24 : 15, isSplit ? 10 : 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.core;
      ctx.beginPath();
      ctx.ellipse(2, 0, isSplit ? 14 : 8, isSplit ? 5 : 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (bossFight.freezeTimer > 0) {
      ctx.save();
      ctx.translate(drone.x, drone.y - 6);
      ctx.fillStyle = 'rgba(103, 232, 249, 0.34)';
      ctx.strokeStyle = '#ECFEFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -54); ctx.lineTo(48, 0); ctx.lineTo(0, 54); ctx.lineTo(-48, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function renderBossBattleScene() {
    drawBirdsEyeCityBelow(0);
    drawRooftopForgeHelideck();
    drawRainSplashesAndLostPackages();
    if (bossFight.subPhase === 'math') {
      drawBossMathArena();
    } else {
      drawBossTurbinesAndSunOrbs();
    }
    drawBossEddiesAndSquallLanes();
    drawBossSolarBoltsAndFreeze();
    const bossScale = bossFight.subPhase === 'ko'
      ? 1.34
      : (bossFight.subPhase === 'arcade' ? 1.18 + 0.26 * (bossFight.hp / bossFight.maxHp) : 1.34);
    drawSuperSurgeBoss(bossScale);

    if (bossFight.pulseRingR > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - bossFight.pulseRingR / 210);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(bossFight.pulseRingX, bossFight.pulseRingY, bossFight.pulseRingR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (bossFight.sunAuraT > 0 || bossFight.tripleTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(drone.x, drone.y, 48 + Math.sin(worldClock * 12) * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    drawBirdsEyeDrone(drone.x, drone.y, true);
    if (bossFight.subPhase !== 'math') drawBossStormGaleMeter();
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    const w = WAVES[waveIdx];

    if (phase === 'gatedash') {
      renderBirdsEyeSkyGateFlight();
    } else if (phase === 'boss') {
      renderBossBattleScene();
    } else {
      drawBirdsEyeCityBelow(0);
      drawRooftopForgeHelideck();
      drawTopDownConveyorBelts();
      drawMidDeckActionPads(w);
      drawTopDownForgeLandingBays(w);
      drawRainSplashesAndLostPackages();

      for (const ad of airDrops) {
        const arcScale = 1 + Math.sin(Math.min(1, ad.t / ad.dur) * Math.PI) * 0.22;
        drawBlockShapeTopDown(ad.x, ad.y, ad.kind, 0.88 * arcScale);
      }
      for (const hz of hazards) drawBlockShapeTopDown(hz.x, hz.y, 'eddy', 1);

      drawSuperSurgeBoss();
      drawBirdsEyeDrone(drone.x, drone.y, phase === 'forge');
    }

    if (phase !== 'title') {
      renderLeoHqAndScoreHud(w);
    }

    for (const lb of laserBeams) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 7 * (lb.life / 0.35);
      ctx.beginPath(); ctx.moveTo(lb.x1, lb.y1); ctx.lineTo(lb.x2, lb.y2); ctx.stroke();
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const ft of floatTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.4));
      ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    renderPhaseOverlays(w);
    ctx.restore();
  }

  // Accessible untimed Calm Mode handlers (motion-free, zero innerHTML)
  window.toggleCalmMode = function () {
    calmMode = !calmMode;
    const w = WAVES[waveIdx];
    if (calmMode) {
      if (phase === 'title') startWave(0);
      while (airDrops.length > 0) {
        const ad = airDrops.pop();
        if (ad.targetBay === 'boat') {
          if (ad.kind === 10) harborStory.boatTens += 1;
          else harborStory.boatOnes += 1;
        } else if (counts[ad.targetBay] < w.caps[ad.targetBay]) {
          counts[ad.targetBay] += 1;
        }
      }
      if (phase === 'gatedash' && w.gate) calmInGate = true;
      if (phase === 'boss') {
        calmInBoss = true;
        calmBossLessonIdx = bossFight.lessonIdx;
        calmBossIdx = Math.min(3, bossFight.volleyIdx);
      }
    } else if (calmInBoss) {
      calmInBoss = false;
      startLessonBossBattle(calmBossLessonIdx, false);
      bossFight.volleyIdx = calmBossIdx;
      bossFight.beaconsLit = calmBossIdx;
    } else if (calmInGate && w.gate) {
      calmInGate = false;
      startGoldenRingTargetHunt(w.gate);
    }
    const frameEl = document.getElementById('canvasFrame');
    if (frameEl) frameEl.classList.toggle('calm-open', calmMode);
    document.getElementById('calmOverlay').classList.toggle('active', calmMode);
    const btn = document.getElementById('calmBtn');
    btn.textContent = calmMode ? '🌿 Calm Mode: ON' : '🌿 Calm Mode: OFF';
    btn.classList.toggle('bar-btn-calm-on', calmMode);
    syncCalmUi();
  };

  function renderCalmSkyGate(w) {
    const gb = document.getElementById('calmGateBox');
    if (!gb || !w.gate) return;
    gb.style.display = 'block';
    clearDomNode(gb);
    gb.appendChild(makeDomEl('div', {
      text: `Seawall sealed (${counts.h * 100 + counts.t * 10 + counts.o} sandbags)! ${w.gate.prompt}`,
      style: { fontWeight: '800', marginBottom: '8px' }
    }));
    w.gate.lanes.forEach((opt, idx) => {
      gb.appendChild(makeDomEl('button', {
        type: 'button',
        className: 'calm-btn calm-btn-primary',
        text: opt,
        style: { marginRight: '8px', marginBottom: '6px' },
        onClick: () => window.calmGatePick(idx)
      }));
    });
  }

  function renderCalmBossChallenge() {
    const gb = document.getElementById('calmGateBox');
    const v = BOSS_VOLLEYS[calmBossLessonIdx] && BOSS_VOLLEYS[calmBossLessonIdx][calmBossIdx];
    if (!gb || !v) return;
    gb.style.display = 'block';
    clearDomNode(gb);
    gb.appendChild(makeDomEl('div', {
      text: `⚡ ${v.lessonCode} Super Surge Boss Shield (Beacon ${calmBossIdx + 1}/4): ${v.prompt}`,
      style: { fontWeight: '900', color: '#5B21B6', marginBottom: '8px' }
    }));
    v.lanes.forEach((opt, idx) => {
      gb.appendChild(makeDomEl('button', {
        type: 'button',
        className: 'calm-btn calm-btn-primary',
        text: opt,
        style: { marginRight: '8px', marginBottom: '6px', background: '#6D28D9', borderColor: '#4C1D95' },
        onClick: () => window.calmBossPick(idx)
      }));
    });
  }

  window.calmBossPick = function (idx) {
    if (phase === 'victory' || !calmInBoss) return;
    const v = BOSS_VOLLEYS[calmBossLessonIdx][calmBossIdx];
    if (!v) return;
    const ok = idx === v.ans;
    logGrade({
      wave: WAVES[waveIdx].wave,
      lessonCode: v.lessonCode,
      standardCode: v.std,
      mode: 'calm-turn-based',
      task: 'boss-beacon-volley',
      prompt: v.prompt,
      selectedOption: v.lanes[idx],
      correct: ok
    });
    if (!ok) {
      document.getElementById('calmMsg').textContent = `Re-check Beacon ${calmBossIdx + 1}/4 carefully — no timer!`;
      return;
    }
    score += 150;
    if (calmBossIdx < 3) {
      calmBossIdx += 1;
      document.getElementById('calmMsg').textContent = `⚡ Harbor Beacon ${calmBossIdx}/4 locked! Next Beacon ready:`;
      syncCalmUi();
      return;
    }
    calmInBoss = false;
    const meta = LESSON_BOSS_META[calmBossLessonIdx];
    if (meta.nextWaveIdx >= 0) {
      document.getElementById('calmMsg').textContent = `🌈 ${meta.lessonCode} Super Surge Boss Calmed! Starting ${meta.nextLabel}!`;
      startWave(meta.nextWaveIdx);
    } else {
      phase = 'victory';
      boss.mood = 'win';
      document.getElementById('calmMsg').textContent = '🌈 Final Super Surge Boss Calmed — All 10 Waves & 3 Bosses Completed!';
      syncCalmUi();
    }
  };

  function syncCalmUi() {
    const w = WAVES[waveIdx];
    const isVictory = phase === 'victory';
    document.getElementById('calmStdBadge').textContent = `${w.lessonCode} · Wave ${w.wave}/10 · ${w.std}`;
    document.getElementById('calmBpTitle').textContent = isVictory
      ? 'Harbor Seawall Complete — Super Surge Calmed!'
      : isHarborPiersWave(w)
        ? `⚓ Harbor Twin-Piers Dispatch: ${w.title} Sandbags`
        : isMegaDamWave(w)
          ? `🌊 Outer Harbor Mega-Dam: ${w.title} Sandbags`
          : `Sea-Wall Order: ${w.title} Sandbags`;
    document.getElementById('calmRuleText').textContent = isVictory
      ? 'All 10 waves solved! Use Play Again below to start a fresh round.'
      : w.subtitle;
    const calmTot = counts.h * 100 + counts.t * 10 + counts.o;
    const calmCountsEl = document.getElementById('calmCountsLabel');
    if (calmCountsEl) {
      calmCountsEl.style.fontSize = '20px';
      calmCountsEl.style.color = '#0F172A';
      if (isHarborPiersWave(w) && w.harborSpec.mode === 'compare') {
        calmCountsEl.textContent = `North Pier Total: ${calmTot} (10s: ${counts.t}, 1s: ${counts.o}) · Compare vs ${w.harborSpec.eastName}: ${w.harborSpec.eastCount} Bags`;
      } else if (isHarborPiersWave(w) && w.harborSpec.mode === 'twostep') {
        const hs = w.harborSpec;
        const s1Note = calmTot === hs.step1Total ? `✓ Step 1 Reached (${hs.step1Total})! Now −${hs.transferC} for Rescue Boat!` : `Step 1 (${hs.startA} + ${hs.addB}) → Step 2 (−${hs.transferC} to Rescue Boat)`;
        calmCountsEl.textContent = `North Pier Total: ${calmTot} (10s: ${counts.t}, 1s: ${counts.o}) · ${s1Note}`;
      } else if (isMegaDamWave(w)) {
        calmCountsEl.textContent = `Mega-Dam Total: ${calmTot} — Partial Sums: ${counts.h * 100} (${counts.h}×100) + ${counts.t * 10} (${counts.t}×10) + ${counts.o} (${counts.o}×1)`;
      } else {
        calmCountsEl.textContent = `Seawall Total: ${calmTot} — 100s Levee: ${counts.h} (${counts.h * 100}) · 10s Levee: ${counts.t} (${counts.t * 10}) · 1s Levee: ${counts.o} (${counts.o})`;
      }
    }
    const tipEl = document.getElementById('calmUnbundleTip');
    if (tipEl) {
      const need = getWaveUnbundleNeed(w);
      if (isVictory) {
        tipEl.textContent = '📡 Leo @ HQ: Every seawall wave held strong! Click Play Again below anytime.';
      } else if (need) {
        tipEl.textContent = `✂ Leo's Unbundle Guide: Need smaller bags to subtract! Click "✂ Unbundle ${need.kind === 100 ? '100 → 10 Bundles' : '10 → 10 Bags'}" below, then use −100 / −10 / −1 to remove subtracted bags!`;
      } else if (w.op === 'sub') {
        tipEl.textContent = '📡 Leo @ HQ: Starting bags are on the wall! Use ✂ Unbundle for smaller pieces and −100 / −10 / −1 to remove subtracted bags.';
      } else {
        tipEl.textContent = '📡 Leo @ HQ: The starting pile is ALREADY built on the seawall! Use +100 / +10 / +1 to add new bags (or − to remove, and ✂ Unbundle / Strap to trade 10s).';
      }
    }
    const subBtn = document.getElementById('calmSubmitBtn');
    if (subBtn) subBtn.disabled = isVictory || calmInGate || calmInBoss;
    const rstBtn = document.getElementById('calmRestartBtn');
    if (rstBtn) rstBtn.style.display = isVictory ? 'inline-flex' : 'none';
    const gb = document.getElementById('calmGateBox');
    if (calmInBoss && !isVictory) {
      renderCalmBossChallenge();
    } else if (calmInGate && w.gate && !isVictory) {
      renderCalmSkyGate(w);
    } else if (gb) {
      gb.style.display = 'none';
      clearDomNode(gb);
    }
  }

  window.calmAdjust = function (k, d) {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    const next = counts[k] + d;
    if (next < 0) return;
    if (d > 0 && next > w.caps[k]) {
      document.getElementById('calmMsg').textContent = `Capped at ${w.caps[k]}! Use Unbundle.`;
      return;
    }
    counts[k] = next;
    syncCalmUi();
  };

  window.calmSplit100 = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    if (counts.h >= 1 && counts.t + 10 <= w.caps.t) { counts.h--; counts.t += 10; syncCalmUi(); }
  };
  window.calmBundle10 = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    if (counts.t >= 10 && counts.h + 1 <= w.caps.h) { counts.t -= 10; counts.h++; syncCalmUi(); }
  };
  window.calmSplit10 = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    if (counts.t >= 1 && counts.o + 10 <= w.caps.o) { counts.t--; counts.o += 10; syncCalmUi(); }
  };
  window.calmBundle1 = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    if (counts.o >= 10 && counts.t + 1 <= w.caps.t) { counts.o -= 10; counts.t++; syncCalmUi(); }
  };
  window.calmClear = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const sc = WAVES[waveIdx].startCounts || { h: 0, t: 0, o: 0 };
    counts = { h: sc.h, t: sc.t, o: sc.o };
    syncCalmUi();
  };

  window.calmRestart = function () {
    rollNewDroneNumbers(0);
  };

  window.calmSubmit = function () {
    if (calmInGate || calmInBoss || phase === 'victory') return;
    const w = WAVES[waveIdx];
    const total = counts.h * 100 + counts.t * 10 + counts.o;
    const capsOk = counts.h <= w.caps.h && counts.t <= w.caps.t && counts.o <= w.caps.o;
    const ok = capsOk && total === w.target;
    logGrade({
      wave: w.wave,
      standardCode: w.std,
      mode: 'calm-turn-based',
      prompt: w.title,
      blocks: { ...counts },
      evaluatedValue: total,
      ...(ok ? { targetValue: w.target } : {}),
      correct: ok
    });
    if (!ok) {
      document.getElementById('calmMsg').textContent = !capsOk
        ? 'A seawall bay is over its CAP! Use Unbundle or Strap to regroup.'
        : `Your seawall has ${total} sandbags (${total < w.target ? 'too few' : 'too many'}) — re-check: ${w.title}!`;
      return;
    }
    if (w.gate) {
      calmInGate = true;
      renderCalmSkyGate(w);
    } else {
      calmAdvance();
    }
  };

  window.calmGatePick = function (idx) {
    if (phase === 'victory' || !calmInGate) return;
    if (idx === WAVES[waveIdx].gate.ans) calmAdvance();
    else document.getElementById('calmMsg').textContent = 'Re-check each step of the problem carefully!';
  };

  function calmAdvance() {
    calmInGate = false;
    if (isLessonFinalWave(waveIdx)) {
      calmInBoss = true;
      calmBossLessonIdx = lessonIdxForWave(waveIdx);
      calmBossIdx = 0;
      document.getElementById('calmMsg').textContent = `⚡ Wave ${WAVES[waveIdx].wave} sealed! Lock 4 Harbor Beacons to calm Super Surge!`;
      syncCalmUi();
      return;
    }
    if (waveIdx < WAVES.length - 1) {
      document.getElementById('calmMsg').textContent = `Wave ${WAVES[waveIdx].wave} complete!`;
      startWave(waveIdx + 1);
    } else {
      phase = 'victory';
      boss.mood = 'win';
      document.getElementById('calmMsg').textContent = 'All 10 Waves completed!';
      syncCalmUi();
    }
  }

  function bindDroneDomControls() {
    const bind = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el && typeof el.addEventListener === 'function') el.addEventListener(ev, fn);
    };
    bind('lessonSelect', 'change', (e) => startWave(Number(e.target.value)));
    bind('waveSelect', 'change', (e) => startWave(Number(e.target.value)));
    bind('newNumbersBtn', 'click', () => window.rollNewDroneNumbers());
    bind('mathBossBtn', 'click', () => window.startDroneMathBoss());
    bind('arcadeBossBtn', 'click', () => window.startDroneArcadeBoss());
    bind('sfxBtn', 'click', () => window.toggleSfx());
    bind('calmBtn', 'click', () => window.toggleCalmMode());
    bind('fullscreenBtn', 'click', () => window.goFullscreen());
    bind('calmHPlusBtn', 'click', () => window.calmAdjust('h', 1));
    bind('calmHMinusBtn', 'click', () => window.calmAdjust('h', -1));
    bind('calmTPlusBtn', 'click', () => window.calmAdjust('t', 1));
    bind('calmTMinusBtn', 'click', () => window.calmAdjust('t', -1));
    bind('calmOPlusBtn', 'click', () => window.calmAdjust('o', 1));
    bind('calmOMinusBtn', 'click', () => window.calmAdjust('o', -1));
    bind('calmSplit100Btn', 'click', () => window.calmSplit100());
    bind('calmBundle10Btn', 'click', () => window.calmBundle10());
    bind('calmSplit10Btn', 'click', () => window.calmSplit10());
    bind('calmBundle1Btn', 'click', () => window.calmBundle1());
    bind('calmClearBtn', 'click', () => window.calmClear());
    bind('calmNewNumbersBtn', 'click', () => window.rollNewDroneNumbers());
    bind('calmBossBtn', 'click', () => window.startDroneMathBoss());
    bind('calmSubmitBtn', 'click', () => window.calmSubmit());
    bind('calmRestartBtn', 'click', () => window.calmRestart());
  }

  let lastTs = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    update(dt);
    render();
  }
  generateFreshDroneWaves();
  counts = { ...WAVES[0].startCounts };
  syncCalmUi();
  bindDroneDomControls();
  populateInitialBelts();
  requestAnimationFrame(frame);
})();
