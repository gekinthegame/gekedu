    // Skybridge Number Forge runtime (60 FPS Canvas 2D)
    const W = 1280, H = 720;
    const DECK_Y = 548;
    const NOVA_X = 215;
    // Chapter 3 (M1-L05) Vertical Skyscraper Climb Geometry!
    const SKYSCRAPER_L = 260, SKYSCRAPER_R = 1020, SKYSCRAPER_W = 760, SKYSCRAPER_CX = 640;
    const CLIMB_MIN_X = 310, CLIMB_MAX_X = 970, CLIMB_BASE_Y = 572, CLIMB_VAULT_DUR = 1.12;
    const CLIMB_STRAIGHT_HIT_HALF_W = 64;
    const VERT_RING_COLS_X = [390, 640, 890];
    const MAX_ARCADE_SHIELDS = 10;
    const CH1_HOLD_X = 285, CH2_HOLD_X = 335, CH3_HOLD_Y = 232;
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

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
      bg1: '../../games/superheroes/v1/stage-1.webp',
      bg2: '../../games/superheroes/v1/stage-2.webp',
      bg3: '../../games/superheroes/v1/stage-3-boss.webp',
      nova1: 'nova-run-1.png',
      nova2: 'nova-run-2.png',
      nova3: 'nova-run-3.png',
      nova4: 'nova-run-4.png',
      novaDash: '../../games/superheroes/v1/guide-dash.png',
      bossIdle: '../../games/superheroes/v1/boss-idle.png',
      bossHit: '../../games/superheroes/v1/boss-hit.png',
      bossWin: '../../games/superheroes/v1/boss-victory.png',
      leoTalk: 'hq-leo-talk.png',
      leoCheer: 'hq-leo-cheer.png',
      minion100: 'minion-cloud-100.png',
      minion10: 'minion-cloud-10.png',
      minion1: 'minion-cloud-1.png',
      minionSplit: 'minion-cloud-split.png',
      whirlwind100: 'minion-whirlwind-100.png',
      whirlwind10: 'minion-whirlwind-10.png',
      whirlwind1: 'minion-whirlwind-1.png',
      whirlwindSplit: 'minion-whirlwind-split.png'
    };
    for (const [k, src] of Object.entries(ART_PATHS)) {
      const img = new Image();
      img.src = src;
      ART[k] = img;
    }

    // Offline WebAudio Arcade Synth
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
    function playTone(f1, f2, dur, type = 'triangle', gainVal = 0.14) {
      const ac = ensureAudio();
      if (!ac) return;
      try {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, ac.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), ac.currentTime + dur);
        g.gain.setValueAtTime(gainVal, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + dur);
      } catch {
        // WebAudio oscillator unavailable or blocked before gesture
      }
    }
    function sfxPew(step) {
      const f = step === 100 ? 310 : step === 10 ? 480 : 680;
      playTone(f * 1.4, f, 0.09, 'sine', 0.15);
    }
    function sfxBlockFinish() { playTone(520, 1040, 0.18, 'triangle', 0.18); }
    function sfxSplit() {
      playTone(140, 620, 0.24, 'sawtooth', 0.18);
      playTone(95, 52, 0.34, 'triangle', 0.22);
      [523, 784, 1046, 1568].forEach((f, i) => setTimeout(() => playTone(f, f * 1.08, 0.16, 'triangle', 0.16), 45 + i * 42));
    }
    function sfxElectricReset() {
      playTone(680, 190, 0.22, 'sawtooth', 0.15);
      setTimeout(() => playTone(320, 960, 0.18, 'square', 0.11), 55);
      setTimeout(() => playTone(520, 1240, 0.16, 'triangle', 0.14), 115);
    }
    function sfxLock() {
      [523, 659, 784, 1046].forEach((n, i) => setTimeout(() => playTone(n, n * 1.03, 0.15, 'triangle', 0.16), i * 60));
    }
    function sfxFlip() { playTone(350, 1140, 0.34, 'sine', 0.17); }
    function sfxWarn() { playTone(210, 85, 0.22, 'sawtooth', 0.14); }
    function sfxComms() {
      playTone(784, 1046, 0.055, 'sine', 0.08);
      setTimeout(() => playTone(1046, 1318, 0.065, 'triangle', 0.07), 55);
    }
    function sfxArcadePew(triple = false) {
      playTone(triple ? 980 : 860, triple ? 420 : 360, 0.065, 'triangle', 0.11);
    }
    function sfxBossHit() {
      playTone(240, 120, 0.08, 'sawtooth', 0.13);
      playTone(620, 920, 0.06, 'square', 0.07);
    }
    function sfxPowerup() {
      [523, 659, 784, 1046, 1318].forEach((n, i) => setTimeout(() => playTone(n, n * 1.06, 0.11, 'triangle', 0.15), i * 42));
    }
    function sfxBossKo() {
      playTone(180, 55, 0.45, 'sawtooth', 0.22);
      [523, 659, 784, 1046, 1318, 1568].forEach((n, i) => setTimeout(() => playTone(n, n * 1.05, 0.18, 'triangle', 0.17), 110 + i * 75));
    }

    window.toggleSfx = function () {
      sfxEnabled = !sfxEnabled;
      document.getElementById('sfxBtn').textContent = sfxEnabled ? '🔊 Sound: ON' : '🔇 Sound: MUTED';
    };
    window.goFullscreen = function () {
      const el = document.getElementById('canvasFrame');
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    };

    // Number-word lookup tables and procedural ring builders
    const ONES_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const TENS_WORDS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    function numberToWords(n) {
      if (n === 0) return 'zero';
      if (n === 1000) return 'one thousand';
      const parts = [];
      const h = Math.floor(n / 100);
      const rem = n % 100;
      if (h > 0) parts.push(ONES_WORDS[h] + ' hundred');
      if (rem > 0) {
        if (rem < 20) parts.push(ONES_WORDS[rem]);
        else {
          const t = Math.floor(rem / 10);
          const o = rem % 10;
          parts.push(o > 0 ? `${TENS_WORDS[t]}-${ONES_WORDS[o]}` : TENS_WORDS[t]);
        }
      }
      return parts.join(' ');
    }

    function randInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function shuffleArr(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function buildRingSpec(prompt, correctStr, candidateDistractors, pill = '') {
      const uniq = [];
      for (const d of candidateDistractors) {
        const s = String(d);
        if (s && s !== String(correctStr) && !uniq.includes(s)) uniq.push(s);
      }
      while (uniq.length < 2) {
        const fallback = String(randInt(101, 998));
        if (fallback !== String(correctStr) && !uniq.includes(fallback)) uniq.push(fallback);
      }
      const opts = shuffleArr([String(correctStr), uniq[0], uniq[1]]);
      return { prompt, pill, options: opts, ans: opts.indexOf(String(correctStr)) };
    }

    // Chapter metadata for M1-L01 (NSO.1.1), M1-L02 (NSO.1.2), and M1-L05 (NSO.2.2)
    const CHAPTER_META = {
      1: {
        id: 1,
        lessonCode: 'M1-L01',
        std: 'math/MA.2.NSO.1.1',
        shortTitle: 'Read & Build 0–1,000',
        bossName: 'STATIC STORM CLOUD MK I',
        barHp: 40,
        bossHp: 200,
        unlockBanner: '',
        nextUnlockLabel: '🚀 Play Lesson 2: M1-L02 (🏙️ City Skyline Defense + 🏃 Run/Jump & ⚡ Split-Beam!)',
        victoryUnlockNote: 'NEW MISSION UNLOCKED FOR LESSON 2: 🏙️ PROTECT THE CITY SKYLINE FROM LIGHTNING WHIRLWINDS!'
      },
      2: {
        id: 2,
        lessonCode: 'M1-L02',
        std: 'math/MA.2.NSO.1.2',
        shortTitle: 'City Skyline Whirlwind Defense',
        bossName: 'STATIC STORM CLOUD MK II',
        barHp: 55,
        bossHp: 275,
        unlockBanner: '🏙️ PROTECT THE CITY SKYLINE! MOVE [A/D] · JUMP [Space] · SHOOT [W/▲] · SPLIT [S/▼]!',
        nextUnlockLabel: '🚀 Play Lesson 3: M1-L05 (🏢 Skyscraper Climb · ±10/±100 Sky-Shifts!)',
        victoryUnlockNote: 'NEW MISSION UNLOCKED FOR LESSON 3: 🏢 CLIMB THE STORM SKYSCRAPER (±10 / ±100 SKY-SHIFTS)!'
      },
      3: {
        id: 3,
        lessonCode: 'M1-L05',
        std: 'math/MA.2.NSO.2.2',
        shortTitle: 'Skyscraper Climb (±10 & ±100)',
        bossName: 'STATIC STORM CLOUD MK III',
        barHp: 70,
        bossHp: 350,
        unlockBanner: '🏢 CLIMB THE SKYSCRAPER! MOVE [A/D] · VAULT [Space] · SHOOT UP [W/▲] · SPLIT [S/▼]!',
        nextUnlockLabel: '',
        victoryUnlockNote: '🏆 ALL 3 SKYBRIDGE NUMBER FORGE LESSONS MASTERED!'
      }
    };
    let chapterNum = 1;
    let titleScreenOpen = true;
    function isRunnerControlUnlocked() {
      return chapterNum >= 2;
    }
    function isVerticalClimb() {
      return chapterNum === 3;
    }

    let WAVES = [];
    let BOSS_PHASES = [];
    let BOSS_VOLLEYS = [];
    const waveSelect = document.getElementById('waveSelect');
    const chapterSelect = document.getElementById('chapterSelect');

    function clearDomNode(el) {
      if (!el) return;
      if (typeof el.replaceChildren === 'function') {
        el.replaceChildren();
      } else if (Array.isArray(el.children)) {
        el.children.length = 0;
      }
    }

    function makeDomEl(tag, props = {}, children = []) {
      const node = document.createElement(tag);
      if (props.className) node.className = props.className;
      if (props.type) node.type = props.type;
      if (props.value !== undefined) node.value = String(props.value);
      if (props.text !== undefined) node.textContent = String(props.text);
      if (props.colSpan) node.colSpan = props.colSpan;
      if (props.style && node.style) Object.assign(node.style, props.style);
      if (props.onClick) {
        if (typeof node.addEventListener === 'function') node.addEventListener('click', props.onClick);
        else node.onclick = props.onClick;
      }
      if (typeof node.appendChild === 'function') {
        for (const ch of children) {
          if (ch) node.appendChild(ch);
        }
      }
      return node;
    }

    function populateWaveDropdown() {
      clearDomNode(waveSelect);
      WAVES.forEach((w, idx) => {
        waveSelect.appendChild(makeDomEl('option', { value: idx, text: `W${w.wave}: ${w.bp}` }));
      });
      waveSelect.appendChild(makeDomEl('option', { value: WAVES.length, text: 'Boss: ⚡ Volleys + Arcade Battle' }));
      if (chapterSelect) chapterSelect.value = String(chapterNum);
    }

    function pWord(n, singular) {
      return `${n} ${n === 1 ? singular : singular + 's'}`;
    }

    function createRunClaimer() {
      const usedTargets = new Set();
      const claim = (fn) => {
        for (let tries = 0; tries < 60; tries++) {
          const res = fn();
          if (!usedTargets.has(res.num)) {
            usedTargets.add(res.num);
            return res;
          }
        }
        return fn();
      };
      return { usedTargets, claim };
    }

    function makePlaceWordsRing(claim, scrambled = false) {
      const c = claim(() => {
        const h = randInt(1, 9);
        let t = randInt(1, 9); if (t === h) t = (t % 9) + 1;
        let o = randInt(1, 9); while (o === h || o === t) o = (o % 9) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const hStr = pWord(c.h, 'hundred'), tStr = pWord(c.t, 'ten'), oStr = pWord(c.o, 'one');
      const expr = scrambled
        ? (Math.random() < 0.5 ? `${tStr} + ${hStr} + ${oStr}` : `${oStr} + ${hStr} + ${tStr}`)
        : `${hStr} + ${tStr} + ${oStr}`;
      return buildRingSpec(`FLY THROUGH ${expr.toUpperCase()}!`, String(c.num), [
        String(100 * c.h + 10 * c.o + c.t),
        String(100 * c.t + 10 * c.h + c.o),
        String(100 * c.o + 10 * c.t + c.h)
      ], expr);
    }

    function makeZeroPlaceWordsRing(claim, zeroKind) {
      if (zeroKind === 'tens') {
        const c = claim(() => {
          const h = randInt(2, 9);
          let o = randInt(1, 9); if (o === h) o = (o % 9) + 1;
          return { h, o, num: 100 * h + o };
        });
        const expr = `${pWord(c.h, 'hundred')} + ${pWord(c.o, 'one')}`;
        return buildRingSpec(`FLY THROUGH ${expr.toUpperCase()}!`, String(c.num), [
          String(10 * c.h + c.o), String(100 * c.h + 10 * c.o), String(100 * c.o + c.h)
        ], expr);
      }
      const c = claim(() => {
        const h = randInt(2, 9);
        let t = randInt(1, 9); if (t === h) t = (t % 9) + 1;
        return { h, t, num: 100 * h + 10 * t };
      });
      const expr = `${pWord(c.h, 'hundred')} + ${pWord(c.t, 'ten')}`;
      return buildRingSpec(`FLY THROUGH ${expr.toUpperCase()}!`, String(c.num), [
        String(10 * c.h + c.t), String(100 * c.h + c.t), String(100 * c.t + 10 * c.h)
      ], expr);
    }

    function makeExpandedToDigitsRing(claim, scrambled = false) {
      const c = claim(() => {
        const h = randInt(1, 9);
        let t = randInt(2, 9); if (t === h) t = (t % 8) + 2;
        let o = randInt(1, 9); while (o === h || o === t) o = (o % 9) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const expr = scrambled
        ? (Math.random() < 0.5 ? `${10 * c.t} + ${100 * c.h} + ${c.o}` : `${c.o} + ${100 * c.h} + ${10 * c.t}`)
        : `${100 * c.h} + ${10 * c.t} + ${c.o}`;
      return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [
        String(100 * c.h + 10 * c.o + c.t),
        String(100 * c.t + 10 * c.h + c.o),
        String(100 * c.o + 10 * c.t + c.h)
      ], expr);
    }

    function makeWordToDigitsRing(claim, kind = 'full') {
      if (kind === 'decade') {
        const c = claim(() => { const h = randInt(2, 9), t = randInt(2, 9); return { h, t, num: 100 * h + 10 * t }; });
        const wStr = `"${numberToWords(c.num)}"`;
        return buildRingSpec(`FLY THROUGH ${wStr.toUpperCase()}!`, String(c.num), [
          String(100 * c.h + c.t), String(10 * c.h + c.t), String(100 * c.t + 10 * c.h)
        ], wStr);
      }
      if (kind === 'teen') {
        const c = claim(() => { const h = randInt(2, 9), o = randInt(3, 9); return { h, o, num: 100 * h + 10 + o }; });
        const wStr = `"${numberToWords(c.num)}"`;
        return buildRingSpec(`FLY THROUGH ${wStr.toUpperCase()}!`, String(c.num), [
          String(100 * c.h + 10 * c.o), String(100 * c.h + 10 * c.o + 1), String(100 * c.h + c.o)
        ], wStr);
      }
      const c = claim(() => {
        const h = randInt(2, 9);
        let t = randInt(2, 9); if (t === h) t = (t % 8) + 2;
        let o = randInt(1, 9); while (o === h || o === t) o = (o % 9) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const wStr = `"${numberToWords(c.num)}"`;
      return buildRingSpec(`FLY THROUGH ${wStr.toUpperCase()}!`, String(c.num), [
        String(100 * c.h + 10 * c.o + c.t), String(100 * c.t + 10 * c.h + c.o), `${c.h}0${10 * c.t + c.o}`
      ], wStr);
    }

    function buildRegroupWayRing(promptPrefix, num, correctExpr, distractors) {
      return buildRingSpec(`${promptPrefix} ${num}!`, correctExpr, distractors, `Regrouped Way for ${num}`);
    }

    function makeRegroupRing(claim, mode) {
      const pickHT = () => claim(() => { const h = randInt(2, 8), t = randInt(2, 7); return { h, t, num: 100 * h + 10 * t }; });
      const pickHTO = (tMin, tMax) => claim(() => {
        const h = randInt(2, 8), t = randInt(tMin, tMax), o = randInt(2, 8);
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const pickHO = () => claim(() => { const h = randInt(3, 8), o = randInt(2, 8); return { h, o, num: 100 * h + o }; });

      if (mode === 'decadeSumToDigits') {
        const c = pickHT(), expr = `${100 * (c.h - 1)} + ${100 + 10 * c.t}`;
        return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [String(100 * (c.h - 1) + 10 * c.t), String(100 * (c.h + 1) + 10 * c.t), String(100 * c.h + c.t)], expr);
      }
      if (mode === 'digitsToDecadeSum') {
        const c = pickHT();
        return buildRegroupWayRing('FLY THROUGH AN EQUAL REGROUPED WAY FOR', c.num, `${100 * (c.h - 1)} + ${100 + 10 * c.t}`, [`${100 * (c.h - 1)} + ${10 * c.t}`, `${100 * c.h} + ${100 + 10 * c.t}`, `${100 * (c.h - 1)} + ${10 + c.t}`]);
      }
      if (mode === 'hundSumToDigits') {
        const c = pickHTO(1, 6), expr = `${100 * (c.h - 1)} + ${100 + 10 * c.t} + ${c.o}`;
        return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [String(100 * (c.h - 1) + 10 * c.t + c.o), String(100 * (c.h + 1) + 10 * c.t + c.o), String(100 * c.h + 10 * c.o + c.t)], expr);
      }
      if (mode === 'digitsToHundSum') {
        const c = pickHTO(1, 6);
        return buildRegroupWayRing('FLY THROUGH THE REGROUPED WAY FOR', c.num, `${100 * (c.h - 1)} + ${100 + 10 * c.t} + ${c.o}`, [`${100 * (c.h - 1)} + ${10 * c.t} + ${c.o}`, `${100 * c.h} + ${100 + 10 * c.t} + ${c.o}`, `${100 * (c.h - 1)} + ${10 * c.t} + ${10 + c.o}`]);
      }
      if (mode === 'tensSumToDigits') {
        const c = pickHTO(2, 7), expr = `${100 * c.h} + ${10 * (c.t - 1)} + ${10 + c.o}`;
        return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [String(100 * c.h + 10 * (c.t - 1) + c.o), String(100 * c.h + 10 * (c.t + 1) + c.o), String(100 * c.h + 10 * c.o + c.t)], expr);
      }
      if (mode === 'digitsToTensSum') {
        const c = pickHTO(2, 7);
        return buildRegroupWayRing('FLY THROUGH THE REGROUPED WAY FOR', c.num, `${100 * c.h} + ${10 * (c.t - 1)} + ${10 + c.o}`, [`${100 * c.h} + ${10 * c.t} + ${10 + c.o}`, `${100 * c.h} + ${c.t - 1} + ${10 + c.o}`, `${100 * c.h} + ${10 * (c.t - 1)} + ${c.o}`]);
      }
      const c = pickHO();
      if (mode === 'acrossZeroToDigits') {
        const expr = `${100 * (c.h - 1)} + 90 + ${10 + c.o}`;
        return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [String(100 * (c.h - 1) + 90 + c.o), String(100 * c.h + 10 + c.o), String(100 * (c.h - 1) + c.o)], expr);
      }
      const expr = `${100 * (c.h - 1)} + 100 + ${c.o}`;
      return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [String(100 * (c.h - 1) + 10 + c.o), String(100 * c.h + 10 * c.o), String(100 * (c.h - 1) + c.o)], expr);
    }

    function makeShiftRing(claim, delta, crossBoundary = false) {
      const c = claim(() => {
        if (crossBoundary && delta === 10) {
          const base = 100 * randInt(1, 8) + 90 + randInt(1, 9);
          return { base, num: base + 10 };
        }
        if (crossBoundary && delta === -10) {
          const base = 100 * randInt(2, 9) + randInt(1, 9);
          return { base, num: base - 10 };
        }
        const h = delta === 100 ? randInt(1, 8) : delta === -100 ? randInt(2, 9) : randInt(2, 8);
        const t = delta === 10 ? randInt(1, 7) : delta === -10 ? randInt(2, 8) : randInt(0, 9);
        const base = 100 * h + 10 * t + randInt(1, 9);
        return { base, num: base + delta };
      });
      const label = delta === 10 ? `10 MORE than ${c.base}`
        : delta === -10 ? `10 LESS than ${c.base}`
          : delta === 100 ? `100 MORE than ${c.base}` : `100 LESS than ${c.base}`;
      const wrongPlace = Math.abs(delta) === 10
        ? (delta > 0 ? c.base + 100 : Math.max(10, c.base - 100))
        : (delta > 0 ? c.base + 10 : c.base - 10);
      return buildRingSpec(`FLY THROUGH ${label.toUpperCase()}!`, String(c.num), [
        String(c.base - delta), String(wrongPlace), String(delta > 0 ? c.base + 1 : c.base - 1)
      ], label);
    }

    function makeTwoDigitReadingRing(claim) {
      const c = claim(() => {
        const t = randInt(2, 9);
        let o = randInt(1, 9);
        if (o === t) o = (o % 9) + 1;
        return { t, o, num: 10 * t + o };
      });
      if (Math.random() < 0.5) {
        const expr = `${10 * c.t} + ${c.o}`;
        return buildRingSpec(`FLY THROUGH ${expr}!`, String(c.num), [
          String(10 * c.o + c.t),
          String(100 * c.t + c.o),
          String(c.t + c.o)
        ], expr);
      }
      const wStr = `"${numberToWords(c.num)}"`;
      return buildRingSpec(`FLY THROUGH ${wStr.toUpperCase()} IN DIGITS!`, String(c.num), [
        String(10 * c.o + c.t),
        String(100 * c.t + c.o),
        String(10 * c.t)
      ], wStr);
    }

    function buildChapter1Waves(claim, usedTargets) {
      const w1 = claim(() => { const h = randInt(1, 4), t = randInt(2, 5), o = randInt(2, 6); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const w2 = claim(() => {
        const h = randInt(2, 6), t = randInt(2, 6);
        let o = randInt(1, 6); if (o === t) o = (o % 6) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const w3 = claim(() => { const h = randInt(2, 7), o = randInt(2, 8); return { h, o, num: 100 * h + o }; });
      const w4 = claim(() => {
        const h = randInt(3, 7);
        let t = randInt(2, 7); if (t === h) t = (t % 7) + 2;
        let o = randInt(2, 7); while (o === h || o === t) o = (o % 7) + 2;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const w4Orders = [`${10 * w4.t} + ${100 * w4.h} + ${w4.o}`, `${w4.o} + ${100 * w4.h} + ${10 * w4.t}`, `${10 * w4.t} + ${w4.o} + ${100 * w4.h}`];
      const w4Bp = w4Orders[randInt(0, w4Orders.length - 1)];
      const w5 = claim(() => { const h = randInt(3, 8), o = randInt(3, 9); return { h, o, num: 100 * h + 10 + o }; });
      const w6Pool = [1000, 900, 800, 740, 860, 650, 920, 780, 530];
      const w6Num = w6Pool[randInt(0, w6Pool.length - 1)];
      usedTargets.add(w6Num);
      const w6H = Math.floor(w6Num / 100), w6T = Math.floor((w6Num % 100) / 10);
      const w6Blocks = w6Num === 1000 ? [{ val: 1000, step: 100 }]
        : (w6T > 0 ? [{ val: 100 * w6H, step: 100 }, { val: 10 * w6T, step: 10 }, { val: w6T, step: 1, decoy: true }]
          : [{ val: 100 * w6H, step: 100 }, { val: 10 * w6H, step: 10, decoy: true }]);
      const w6Distractors = w6Num === 1000 ? ['100', '10,000']
        : (w6T > 0 ? [String(100 * w6H + w6T), String(10 * w6H + w6T)] : [String(10 * w6H), '1,000']);
      const cTeen = claim(() => { const h = randInt(2, 9); let o = randInt(2, 9); if (o === h) o = (o % 8) + 2; return { h, o, num: 100 * h + 10 + o }; });
      const teenExpr = `${pWord(cTeen.h, 'hundred')} + 1 ten + ${pWord(cTeen.o, 'one')}`;
      const w5TeenPlace = buildRingSpec(`FLY THROUGH ${teenExpr.toUpperCase()}!`, String(cTeen.num), [String(100 * cTeen.h + 10 * cTeen.o + 1), String(100 * cTeen.h + 10 * cTeen.o), String(100 + 10 * cTeen.h + cTeen.o)], teenExpr);
      const zeroRing = buildRingSpec('FLY THROUGH "ZERO" IN DIGITS!', '0', ['10', '100', '1,000'], '"zero"');
      const std = 'math/MA.2.NSO.1.1', caps = { h: 10, t: 30, o: 30 };

      return [
        { wave: 1, level: 1, std, bp: String(w1.num), target: w1.num, caps, hint: `Shoot ${100 * w1.h}, ${10 * w1.t}, and ${w1.o} down to 0!`, blocks: [{ val: 100 * w1.h, step: 100 }, { val: 10 * w1.t, step: 10 }, { val: w1.o, step: 1 }], hoopList: [buildRingSpec(`JUMP THROUGH ${w1.num} IN EXPANDED FORM!`, `${100 * w1.h} + ${10 * w1.t} + ${w1.o}`, [`${10 * w1.h} + ${10 * w1.t} + ${w1.o}`, `${100 * w1.h} + ${10 * w1.o} + ${w1.t}`, `${w1.h} + ${w1.t} + ${w1.o}`], `${w1.num} in Expanded Form`), makePlaceWordsRing(claim, false), makeTwoDigitReadingRing(claim)] },
        { wave: 2, level: 1, std, bp: String(w2.num), target: w2.num, caps, hint: `Shoot ${100 * w2.h}, ${10 * w2.t}, and ${w2.o} down to 0!`, blocks: [{ val: 100 * w2.h, step: 100 }, { val: 10 * w2.t, step: 10 }, { val: w2.o, step: 1 }], hoopList: [buildRingSpec(`FLY THROUGH ${w2.num} IN WORD FORM!`, numberToWords(w2.num), [numberToWords(100 * w2.h + 10 * w2.o + w2.t), numberToWords(100 * w2.h + w2.o), numberToWords(100 * w2.t + 10 * w2.h + w2.o)], `${w2.num} in Word Form`), makeWordToDigitsRing(claim, 'full'), makeExpandedToDigitsRing(claim, false)] },
        { wave: 3, level: 2, std, bp: `"${numberToWords(w3.num)}"`, target: w3.num, caps, hint: `Zero-Tens Alert! Skip the decoy ${10 * w3.o} cloud!`, blocks: shuffleArr([{ val: 100 * w3.h, step: 100 }, { val: 10 * w3.o, step: 10, decoy: true }, { val: w3.o, step: 1 }]), hoopList: [buildRingSpec(`LEAP THROUGH "${numberToWords(w3.num).toUpperCase()}" IN DIGITS!`, String(w3.num), [String(10 * w3.h + w3.o), String(100 * w3.h + 10 * w3.o), `${w3.h}00${w3.o}`], `"${numberToWords(w3.num)}"`), makeZeroPlaceWordsRing(claim, 'tens'), zeroRing] },
        { wave: 4, level: 2, std, bp: w4Bp, target: w4.num, caps, hint: `Unscramble ${w4Bp} by place value!`, blocks: shuffleArr([{ val: 100 * w4.h, step: 100 }, { val: 10 * w4.t, step: 10 }, { val: w4.o, step: 1 }]), hoopList: [buildRingSpec(`FLY THROUGH THE WORD FORM OF ${w4.num}!`, numberToWords(w4.num), [numberToWords(100 * w4.t + 10 * w4.h + w4.o), numberToWords(100 * w4.h + w4.o), numberToWords(100 * w4.h + 10 * w4.o + w4.t)], `${w4.num} in Word Form`), makeExpandedToDigitsRing(claim, true), makePlaceWordsRing(claim, true)] },
        { wave: 5, level: 3, std, bp: `"${numberToWords(w5.num)}"`, target: w5.num, caps, hint: `Teen vs -ty Alert! Skip the ${10 * w5.o} decoy cloud!`, blocks: shuffleArr([{ val: 100 * w5.h, step: 100 }, { val: 10, step: 10 }, { val: 10 * w5.o, step: 10, decoy: true }, { val: w5.o, step: 1 }]), hoopList: [buildRingSpec(`FLY THROUGH THE EXPANDED FORM OF ${w5.num}!`, `${100 * w5.h} + 10 + ${w5.o}`, [`${100 * w5.h} + ${10 * w5.o} + 1`, `${100 * w5.h} + ${10 + w5.o} + ${w5.o}`, `${10 * w5.h} + 10 + ${w5.o}`], `${w5.num} in Expanded Form`), makeWordToDigitsRing(claim, 'teen'), w5TeenPlace] },
        { wave: 6, level: 4, std, bp: `"${numberToWords(w6Num)}"`, target: w6Num, caps, hint: `Build "${numberToWords(w6Num)}"!`, blocks: w6Blocks, hoopList: [buildRingSpec(`FLY THROUGH "${numberToWords(w6Num).toUpperCase()}"!`, w6Num === 1000 ? '1,000' : String(w6Num), w6Distractors, `"${numberToWords(w6Num)}"`), makeWordToDigitsRing(claim, 'decade'), makeZeroPlaceWordsRing(claim, 'ones')] }
      ];
    }

    function buildChapter1Volleys(claim) {
      const v1 = claim(() => { const h = randInt(2, 8), t = randInt(2, 8), o = randInt(1, 8); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const v2 = claim(() => { const h = randInt(3, 9), o = randInt(2, 9); return { h, o, num: 100 * h + o }; });
      const v3 = claim(() => {
        const h = randInt(1, 9);
        let t = randInt(1, 9); if (t === h) t = (t % 9) + 1;
        let o = randInt(1, 9); while (o === h || o === t) o = (o % 9) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const v4 = claim(() => {
        const h = randInt(3, 9);
        let t = randInt(2, 8); if (t === h) t = (t % 8) + 1;
        let o = randInt(2, 9); while (o === h || o === t) o = (o % 8) + 1;
        return { h, t, o, num: 100 * h + 10 * t + o };
      });
      const v5 = claim(() => {
        const h = randInt(1, 9);
        let t = randInt(1, 9); if (t === h) t = (t % 9) + 1;
        let o = randInt(1, 9); while (o === h || o === t) o = (o % 9) + 1;
        const z = Math.random() < 0.45;
        return { h, t: z ? 0 : t, o, num: 100 * h + (z ? 0 : 10 * t) + o, z };
      });
      const finalePool = [
        { label: 'one thousand', ans: '1,000', dist: ['100', '10,000'] },
        { label: '900 + 100', ans: '1,000', dist: ['910', '901'] },
        { label: '800 + 200', ans: '1,000', dist: ['820', '802'] },
        { label: '700 + 300', ans: '1,000', dist: ['730', '703'] },
        { label: '500 + 500', ans: '1,000', dist: ['550', '505'] }
      ];
      const fin = finalePool[randInt(0, finalePool.length - 1)];
      const r1 = buildRingSpec('', String(v1.num), [String(100 * v1.h + 10 * v1.o + v1.t), String(100 * v1.h + v1.o), String(100 * v1.t + 10 * v1.h + v1.o)]);
      const r2 = buildRingSpec('', String(v2.num), [String(10 * v2.h + v2.o), String(100 * v2.h + 10 * v2.o), String(100 * v2.o + v2.h)]);
      const r3 = buildRingSpec('', String(v3.num), [String(100 * v3.h + 10 * v3.o + v3.t), String(100 * v3.t + 10 * v3.h + v3.o), String(100 * v3.h + v3.o)]);
      const r4 = buildRingSpec('', String(v4.num), [String(100 * v4.o + 10 * v4.h + v4.t), String(100 * v4.t + 10 * v4.h + v4.o), String(100 * v4.h + 10 * v4.o + v4.t)]);
      const r5 = buildRingSpec('', String(v5.num), v5.z
        ? [String(100 * v5.h + 10 * v5.o), String(10 * v5.h + v5.o), String(100 * v5.o + v5.h)]
        : [String(100 * v5.t + 10 * v5.h + v5.o), String(100 * v5.h + 10 * v5.o + v5.t), String(100 * v5.o + 10 * v5.h + v5.t)]);
      const r6 = buildRingSpec('', fin.ans, fin.dist);
      const std = 'math/MA.2.NSO.1.1';
      const v4Label = Math.random() < 0.5 ? `${v4.o} + ${100 * v4.h} + ${10 * v4.t}` : `${10 * v4.t} + ${100 * v4.h} + ${v4.o}`;
      const v5Label = v5.z ? `${pWord(v5.h, 'hundred')} + ${pWord(v5.o, 'one')}` : `${pWord(v5.t, 'ten')} + ${pWord(v5.h, 'hundred')} + ${pWord(v5.o, 'one')}`;

      return [
        { std, orbLabel: `${100 * v1.h} + ${10 * v1.t} + ${v1.o}`, speedVx: -275, options: r1.options, ans: r1.ans },
        { std, orbLabel: numberToWords(v2.num), speedVx: -155, options: r2.options, ans: r2.ans },
        { std, orbLabel: `${pWord(v3.h, 'hundred')} + ${pWord(v3.t, 'ten')} + ${pWord(v3.o, 'one')}`, speedVx: -145, options: r3.options, ans: r3.ans },
        { std, orbLabel: v4Label, speedVx: -225, options: r4.options, ans: r4.ans },
        { std, orbLabel: v5Label, speedVx: -145, options: r5.options, ans: r5.ans },
        { std, orbLabel: fin.label, speedVx: -175, options: r6.options, ans: r6.ans }
      ];
    }

    function buildChapter2Waves(claim) {
      const c1 = claim(() => { const h = randInt(2, 6), t = randInt(2, 5); return { h, t, num: 100 * h + 10 * t }; });
      const c2 = claim(() => { const h = randInt(2, 5), t = randInt(1, 5), o = randInt(2, 6); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const c3 = claim(() => { const h = randInt(1, 4), t = randInt(3, 6), o = randInt(2, 6); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const c4 = claim(() => { const h = randInt(2, 5), t = randInt(2, 5), o = randInt(2, 7); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const c5 = claim(() => { const h = randInt(3, 6), o = randInt(2, 7); return { h, o, num: 100 * h + o }; });
      const c6 = claim(() => { const h = randInt(2, 5), t = randInt(2, 5), o = randInt(2, 6); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const std = 'math/MA.2.NSO.1.2';
      const rg = (m) => makeRegroupRing(claim, m);

      return [
        { wave: 1, level: 2, std, bp: `${c1.num} (Split 100 -> 10 Tens!)`, target: c1.num, caps: { h: c1.h - 1, t: 35, o: 30 }, hint: 'Press ⚡ SPLIT-BEAM [S / Down] on purple [100] so it counts down by 10s!', blocks: [{ val: 100 * (c1.h - 1), step: 100 }, { val: 100, step: 100, armored: true }, { val: 10 * c1.t, step: 10 }], hoopList: [buildRegroupWayRing('FLY THROUGH AN EQUAL REGROUPED WAY FOR', c1.num, `${100 * (c1.h - 1)} + ${100 + 10 * c1.t}`, [`${100 * (c1.h - 1)} + ${10 * c1.t}`, `${100 * c1.h} + ${100 + 10 * c1.t}`, `${100 * (c1.h - 1)} + ${10 + c1.t}`]), rg('decadeSumToDigits'), rg('digitsToDecadeSum')] },
        { wave: 2, level: 2, std, bp: `${c2.num} (Max ${c2.h - 1} Hundreds!)`, target: c2.num, caps: { h: c2.h - 1, t: 35, o: 30 }, hint: 'Split-Beam the Armored [100] into 10 Tens!', blocks: [{ val: 100 * (c2.h - 1), step: 100 }, { val: 100, step: 100, armored: true }, { val: 10 * c2.t, step: 10 }, { val: c2.o, step: 1 }], hoopList: [buildRegroupWayRing('FLY THROUGH THE REGROUPED WAY FOR', c2.num, `${100 * (c2.h - 1)} + ${100 + 10 * c2.t} + ${c2.o}`, [`${100 * (c2.h - 1)} + ${10 * c2.t} + ${c2.o}`, `${100 * c2.h} + ${100 + 10 * c2.t} + ${c2.o}`, `${100 * (c2.h - 1)} + ${10 * c2.t} + ${10 + c2.o}`]), rg('hundSumToDigits'), rg('digitsToHundSum')] },
        { wave: 3, level: 3, std, bp: `${c3.num} (Max ${c3.t - 1} Tens!)`, target: c3.num, caps: { h: c3.h, t: c3.t - 1, o: 35 }, hint: 'Split-Beam the Armored [10] into 10 Ones!', blocks: [{ val: 100 * c3.h, step: 100 }, { val: 10 * (c3.t - 1), step: 10 }, { val: 10, step: 10, armored: true }, { val: c3.o, step: 1 }], hoopList: [buildRegroupWayRing('FLY THROUGH THE REGROUPED WAY FOR', c3.num, `${100 * c3.h} + ${10 * (c3.t - 1)} + ${10 + c3.o}`, [`${100 * c3.h} + ${10 * c3.t} + ${10 + c3.o}`, `${100 * c3.h} + ${c3.t - 1} + ${10 + c3.o}`, `${100 * c3.h} + ${10 * (c3.t - 1)} + ${c3.o}`]), rg('tensSumToDigits'), rg('digitsToTensSum')] },
        { wave: 4, level: 3, std, bp: `${100 * (c4.h - 1)} + ${100 + 10 * c4.t} + ${c4.o}`, target: c4.num, caps: { h: 10, t: 35, o: 30 }, hint: `Compose ${100 * (c4.h - 1)} + ${100 + 10 * c4.t} + ${c4.o} into ${c4.num}!`, blocks: [{ val: 100 * c4.h, step: 100 }, { val: 10 * c4.t, step: 10 }, { val: c4.o, step: 1 }], hoopList: [rg('hundSumToDigits'), rg('tensSumToDigits'), rg('digitsToHundSum')] },
        { wave: 5, level: 4, std, bp: `${c5.num} (Split Across Zero Tens!)`, target: c5.num, caps: { h: c5.h - 1, t: 35, o: 30 }, hint: 'Split-Beam the Armored [100] into 10 Tens!', blocks: [{ val: 100 * (c5.h - 1), step: 100 }, { val: 100, step: 100, armored: true }, { val: c5.o, step: 1 }], hoopList: [buildRingSpec(`WHICH REGROUPED SUM EQUALS ${c5.num}?`, `${100 * (c5.h - 1)} + 100 + ${c5.o}`, [`${100 * (c5.h - 1)} + 10 + ${c5.o}`, `${100 * c5.h} + 100 + ${c5.o}`, `${100 * (c5.h - 1)} + ${10 * c5.o}`], `Regrouped Sum for ${c5.num}`), rg('acrossZeroToDigits'), rg('zeroHundToDigits')] },
        { wave: 6, level: 4, std, bp: `${c6.num} (Split + Decoy Alert!)`, target: c6.num, caps: { h: c6.h - 1, t: 35, o: 30 }, hint: `Split-Beam [100] into Tens & skip the decoy ${c6.t} whirlwind!`, blocks: shuffleArr([{ val: 100 * (c6.h - 1), step: 100 }, { val: 100, step: 100, armored: true }, { val: 10 * c6.t, step: 10 }, { val: c6.o, step: 1 }, { val: c6.t, step: 1, decoy: true }]), hoopList: [rg('digitsToTensSum'), rg('acrossZeroToDigits'), rg('hundSumToDigits')] }
      ];
    }

    function buildChapter2Volleys(claim) {
      const bv1 = claim(() => { const h = randInt(2, 8), t = randInt(2, 7); return { h, t, num: 100 * h + 10 * t }; });
      const bv2 = claim(() => { const h = randInt(2, 8), t = randInt(1, 6), o = randInt(2, 8); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const bv3 = claim(() => { const h = randInt(2, 8), t = randInt(2, 7), o = randInt(2, 8); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const bv4 = claim(() => { const h = randInt(3, 8), o = randInt(2, 8); return { h, o, num: 100 * h + o }; });
      const bv5 = claim(() => { const h = randInt(3, 8), o = randInt(2, 8); return { h, o, num: 100 * h + o }; });
      const bv6 = claim(() => { const h = randInt(3, 8), t = randInt(2, 6), o = randInt(2, 7); return { h, t, o, num: 100 * h + 10 * t + o }; });
      const r1 = buildRingSpec('', String(bv1.num), [String(100 * (bv1.h - 1) + 10 * bv1.t), String(100 * (bv1.h + 1) + 10 * bv1.t), String(100 * bv1.h + bv1.t)]);
      const r2 = buildRingSpec('', String(bv2.num), [String(100 * (bv2.h - 1) + 10 * bv2.t + bv2.o), String(100 * (bv2.h + 1) + 10 * bv2.t + bv2.o), String(100 * bv2.h + 10 * bv2.o + bv2.t)]);
      const r3 = buildRingSpec('', String(bv3.num), [String(100 * bv3.h + 10 * (bv3.t - 1) + bv3.o), String(100 * bv3.h + 10 * (bv3.t + 1) + bv3.o), String(100 * bv3.h + 10 * bv3.o + bv3.t)]);
      const r4 = buildRingSpec('', String(bv4.num), [String(100 * (bv4.h - 1) + 90 + bv4.o), String(100 * bv4.h + 10 + bv4.o), String(100 * (bv4.h - 1) + bv4.o)]);
      const r5 = buildRingSpec('', String(bv5.num), [String(100 * (bv5.h - 1) + 10 + bv5.o), String(100 * bv5.h + 10 * bv5.o), String(100 * (bv5.h - 1) + bv5.o)]);
      const r6 = buildRingSpec('', `${100 * (bv6.h - 1)} + ${100 + 10 * bv6.t} + ${bv6.o}`, [`${100 * (bv6.h - 1)} + ${10 * bv6.t} + ${bv6.o}`, `${100 * bv6.h} + ${100 + 10 * bv6.t} + ${bv6.o}`, `${100 * (bv6.h - 1)} + ${10 * bv6.t} + ${10 + bv6.o}`]);
      const std = 'math/MA.2.NSO.1.2';

      return [
        { std, orbLabel: `${100 * (bv1.h - 1)} + ${100 + 10 * bv1.t}`, speedVx: -245, options: r1.options, ans: r1.ans },
        { std, orbLabel: `${100 * (bv2.h - 1)} + ${100 + 10 * bv2.t} + ${bv2.o}`, speedVx: -215, options: r2.options, ans: r2.ans },
        { std, orbLabel: `${100 * bv3.h} + ${10 * (bv3.t - 1)} + ${10 + bv3.o}`, speedVx: -215, options: r3.options, ans: r3.ans },
        { std, orbLabel: `${100 * (bv4.h - 1)} + 90 + ${10 + bv4.o}`, speedVx: -205, options: r4.options, ans: r4.ans },
        { std, orbLabel: `${100 * (bv5.h - 1)} + 100 + ${bv5.o}`, speedVx: -215, options: r5.options, ans: r5.ans },
        { std, orbLabel: `Regroup ${bv6.num}`, speedVx: -195, options: r6.options, ans: r6.ans }
      ];
    }

    function buildChapter3WavesAndVolleys(claim) {
      const s1 = claim(() => { const h = randInt(2, 5), t = randInt(2, 5), o = randInt(2, 6); const base = 100 * h + 10 * t + o; return { h, t: t + 1, o, base, num: base + 10 }; });
      const s2 = claim(() => { const h = randInt(2, 6), t = randInt(3, 6), o = randInt(2, 6); const base = 100 * h + 10 * t + o; return { h, t: t - 1, o, base, num: base - 10 }; });
      const s3 = claim(() => { const h = randInt(2, 5), t = randInt(2, 5), o = randInt(2, 6); const base = 100 * h + 10 * t + o; return { h: h + 1, t, o, base, num: base + 100 }; });
      const s4 = claim(() => { const h = randInt(3, 6), t = randInt(2, 5), o = randInt(2, 6); const base = 100 * h + 10 * t + o; return { h: h - 1, t, o, base, num: base - 100 }; });
      const s5 = claim(() => { const baseH = randInt(2, 5), o = randInt(2, 7); const base = 100 * baseH + 90 + o; return { h: baseH + 1, o, base, num: base + 10 }; });
      const s6 = claim(() => { const baseH = randInt(3, 6), o = randInt(2, 6); const base = 100 * baseH + o; return { h: baseH - 1, t: 9, o, base, num: base - 10 }; });
      const std = 'math/MA.2.NSO.2.2', caps = { h: 10, t: 30, o: 30 };
      const sr = (d, cb) => makeShiftRing(claim, d, cb);

      const waves = [
        { wave: 1, level: 2, std, bp: `10 MORE than ${s1.base}`, target: s1.num, caps, hint: `Add 1 Ten to ${s1.base} -> build ${s1.num} (skip the ${10 * (s1.t - 1)} decoy)!`, blocks: shuffleArr([{ val: 100 * s1.h, step: 100 }, { val: 10 * s1.t, step: 10 }, { val: 10 * (s1.t - 1), step: 10, decoy: true }, { val: s1.o, step: 1 }]), hoopList: [sr(10, false), sr(100, false), sr(-10, false)] },
        { wave: 2, level: 2, std, bp: `10 LESS than ${s2.base}`, target: s2.num, caps, hint: `Subtract 1 Ten from ${s2.base} -> build ${s2.num}!`, blocks: shuffleArr([{ val: 100 * s2.h, step: 100 }, { val: 10 * s2.t, step: 10 }, { val: 10 * (s2.t + 1), step: 10, decoy: true }, { val: s2.o, step: 1 }]), hoopList: [sr(-10, false), sr(10, false), sr(-100, false)] },
        { wave: 3, level: 3, std, bp: `100 MORE than ${s3.base}`, target: s3.num, caps, hint: `Add 1 Hundred to ${s3.base} -> build ${s3.num}!`, blocks: shuffleArr([{ val: 100 * s3.h, step: 100 }, { val: 100 * (s3.h - 1), step: 100, decoy: true }, { val: 10 * s3.t, step: 10 }, { val: s3.o, step: 1 }]), hoopList: [sr(100, false), sr(-100, false), sr(10, false)] },
        { wave: 4, level: 3, std, bp: `100 LESS than ${s4.base}`, target: s4.num, caps, hint: `Subtract 1 Hundred from ${s4.base} -> build ${s4.num}!`, blocks: shuffleArr([{ val: 100 * s4.h, step: 100 }, { val: 100 * (s4.h + 1), step: 100, decoy: true }, { val: 10 * s4.t, step: 10 }, { val: s4.o, step: 1 }]), hoopList: [sr(-100, false), sr(100, false), sr(-10, false)] },
        { wave: 5, level: 4, std, bp: `10 MORE than ${s5.base} (Split 100!)`, target: s5.num, caps: { h: s5.h - 1, t: 35, o: 30 }, hint: `10 MORE than ${s5.base} crosses into ${s5.num}! Split-Beam [100] into 10 Tens!`, blocks: [{ val: 100 * (s5.h - 1), step: 100 }, { val: 100, step: 100, armored: true }, { val: s5.o, step: 1 }], hoopList: [sr(10, true), sr(100, false), sr(-10, true)] },
        { wave: 6, level: 4, std, bp: `10 LESS than ${s6.base}`, target: s6.num, caps, hint: `10 LESS than ${s6.base} crosses back to ${s6.num}!`, blocks: shuffleArr([{ val: 100 * s6.h, step: 100 }, { val: 90, step: 10 }, { val: 100 * (s6.h + 1), step: 100, decoy: true }, { val: s6.o, step: 1 }]), hoopList: [sr(-10, true), sr(10, true), sr(-100, false)] }
      ];
      const svDefs = [sr(10, false), sr(-10, false), sr(100, false), sr(-100, false), sr(10, true), sr(-10, true)];
      const volleys = svDefs.map((sv, idx) => ({
        std, orbLabel: sv.pill, speedVx: idx >= 4 ? -195 : -220, options: sv.options, ans: sv.ans
      }));
      return { waves, volleys };
    }

    function generateFreshRun() {
      const { usedTargets, claim } = createRunClaimer();
      if (chapterNum === 1) {
        WAVES = buildChapter1Waves(claim, usedTargets);
        BOSS_VOLLEYS = buildChapter1Volleys(claim);
      } else if (chapterNum === 2) {
        WAVES = buildChapter2Waves(claim);
        BOSS_VOLLEYS = buildChapter2Volleys(claim);
      } else {
        const ch3 = buildChapter3WavesAndVolleys(claim);
        WAVES = ch3.waves;
        BOSS_VOLLEYS = ch3.volleys;
      }
      WAVES.forEach((w) => { w.hoops = w.hoopList[0]; });
      BOSS_PHASES = [];
      populateWaveDropdown();
    }

    // Live State
    let calmMode = false;
    let calmCounts = { h: 0, t: 0, o: 0 };
    let calmRingIdx = 0;
    let calmInRings = false;
    let worldClock = 0;
    let scrollDist = 0;
    let scrollSpeed = 52;
    let waveIdx = 0;
    let score = 0;
    let arcadeActionPts = 0;
    let streak = 0;
    let bestStreak = 0;
    let shields = 3;
    let shakeTime = 0;
    let runToken = 0;
    const scheduledTimers = new Set();
    const sessionCompletedChapters = new Set();

    function invalidatePendingTimers() {
      runToken += 1;
      for (const id of scheduledTimers) clearTimeout(id);
      scheduledTimers.clear();
    }

    function scheduleGuardedTimeout(ms, expectedVolleyIdx, fn) {
      const capturedToken = runToken;
      const id = setTimeout(() => {
        scheduledTimers.delete(id);
        if (runToken !== capturedToken) return;
        if (expectedVolleyIdx !== null && (!bossFight.active || bossFight.subPhase !== 'volley' || bossFight.volleyIdx !== expectedVolleyIdx)) {
          return;
        }
        fn();
      }, ms);
      scheduledTimers.add(id);
      return id;
    }

    generateFreshRun();

    const bossFight = {
      active: false,
      phaseNum: 1,       // 1 | 2 | 3
      subPhase: 'clouds',// 'clouds' | 'rings' | 'volley' | 'arcade' | 'boss-ko'
      beaconsLit: 0,     // 0..3
      counts: { h: 0, t: 0, o: 0 },
      hazards: [],       // Dodgable static rings in Phases 1 & 2
      hazardCooldown: 2.2,
      volleyIdx: 0,
      volleyOrb: null,   // { x, y, vx, vy, state: 'incoming'|'returning', targetLane, label }
      ringLitIdx: -1,
      ringWrongIdx: -1,
      ringFlash: 0,
      // Arcade boss life-bar state (5 stacked bars)
      barHp: 40,
      hp: 200,
      maxHp: 200,
      displayHp: 200,
      bx: 1055,
      by: 295,
      hitFlash: 0,
      recoilX: 0,
      atkTimer: 1.1,
      atkStep: 0,
      moveTimer: 0,
      starTimer: 1.8,
      starSpawnCount: 0,
      barStarsMask: 0,
      halfStarDropped: false,
      lowStarDropped: false,
      koTimer: 0,
      koPopTimer: 0
    };

    const ending = {
      active: false,
      timer: 0,
      rainbowR: 0,
      archX: 980,
      archY: -130,
      archPassed: false
    };

    const nova = {
      x: NOVA_X, y: DECK_Y, vy: 0, rot: 0, rotSpeed: 0,
      state: 'run', animTimer: 0, auraTimer: 0, afterimages: [], hoopTargetY: 325, hoopTargetX: 640,
      climbVaultT: 0, climbSpinT: 0, climbFace: 1,
      arcadeShields: MAX_ARCADE_SHIELDS, invuln: 0, arcadeFreezeTimer: 0, arcadeFireCd: 0, arcadeSplitCd: 0, runnerFireCd: 0, freezeImmune: 0, tripleTimer: 0, muzzleFlash: 0
    };

    let chasm = null;
    let skyBlocks = [];      // Floating multi-hit countdown blocks anchored above the chasm!
    let droppingParts = [];  // Individual bridge parts falling from shot blocks into the bridge!
    let laserShots = [];     // Visual energy beams from Nova to the shot block!
    let megaSplitBeams = []; // Dramatic multi-layer prismatic hyper-cannon FX for Split-Beam!
    let armorShards = [];    // Shattering crystalline purple armor shards!
    let electricArcs = [];   // Crackling electric lightning chains when clouds reset in place!
    let electricRings = [];  // Expanding electric recharge shockwaves around reset clouds!
    let bossShots = [];      // Storm Cloud bolts aimed at Nova & deflected by her Force Field!
    let arcadeBolts = [];    // Nova's rapid-fire Starlight Plasma Bolts in Pure Arcade Boss mode!
    let arcadeHazards = [];  // Captain Static's dodgable rings, spread orbs & deck sparks!
    let arcadeBeams = [];    // Telegraphed horizontal Storm Lasers in Pure Arcade Boss mode!
    let arcadePowerups = []; // Collectible Golden Triple-Star Blaster power-ups!
    let staticGroundBolts = []; // Deck-skimming Static Freeze-Bolts during Lesson 2+ runner waves (NEVER in Boss Battles!)
    let staticBoltCd = 2.4;
    let staticChargeTimer = 0;
    const freezeState = {
      active: false,
      counter: 0,
      spec: null,      // { key, waveNum, std, prompt, options, ans, correctOpt }
      graceTimer: 0,
      statusMsg: ''
    };
    const heldKeys = new Set();
    let arcadeMouseActive = false;
    let climbMouseActive = false;
    let climbTargetX = SKYSCRAPER_CX;
    const autoResetNotice = { timer: 0, reason: '' };
    let historyStack = [];   // Tracks { key, blockRef, step } for clean Undo if a decoy was shot!
    let hoopSet = null;
    let particles = [];
    let speedLines = [];
    let floatTexts = [];
    const boss = { x: 1120, y: 120, mood: 'idle', timer: 0 };
    const hqComms = { lastKey: '', popTimer: 0, talkTimer: 0, cheerTimer: 0 };
    const graderHistory = [];
    const problemRecords = new Map();
    let problemOrderList = [];
    const chapterKoRewarded = new Set();
    const chapterEndingRewarded = new Set();
    let reportCardOpen = false;
    let reportFilter = 'all';

    function formatCountsWords(c) {
      const hPart = `${c.h} ${c.h === 1 ? 'hundred' : 'hundreds'}`;
      const tPart = `${c.t} ${c.t === 1 ? 'ten' : 'tens'}`;
      const oPart = `${c.o} ${c.o === 1 ? 'one' : 'ones'}`;
      return `${hPart}, ${tPart}, ${oPart}`;
    }

    function getRequiredWaveCounts(w) {
      const hStd = Math.floor(w.target / 100);
      const tStd = Math.floor((w.target % 100) / 10);
      const oStd = w.target % 10;
      if (w.caps.h < hStd) {
        return { h: w.caps.h, t: tStd + (hStd - w.caps.h) * 10, o: oStd };
      }
      if (w.caps.t < tStd) {
        return { h: hStd, t: w.caps.t, o: oStd + (tStd - w.caps.t) * 10 };
      }
      return { h: hStd, t: tStd, o: oStd };
    }

    function formatExpectedBridgeAnswer(w) {
      const hStd = Math.floor(w.target / 100);
      const tStd = Math.floor((w.target % 100) / 10);
      const req = getRequiredWaveCounts(w);
      if (w.caps.h < hStd || w.caps.t < tStd) {
        return `${w.target} (${formatCountsWords(req)})`;
      }
      return `${w.target}`;
    }

    function bridgeProblemMeta(w) {
      const stageNoun = chapterNum === 3 ? 'Floor' : chapterNum === 2 ? 'Skyline' : 'Bridge';
      const actionVerb = chapterNum === 3 ? 'Climb Floor' : chapterNum === 2 ? 'Protect Skyline' : 'Build Bridge';
      return {
        key: `c${chapterNum}-w${w.wave}-bridge`,
        category: 'bridge',
        stageLabel: `Ch.${chapterNum} W${w.wave} · ${stageNoun}`,
        standardCode: w.std,
        question: `${actionVerb}: ${w.bp}`,
        correctAnswer: formatExpectedBridgeAnswer(w)
      };
    }

    function ringProblemMeta(w, rNum, rTot, spec, correctOpt) {
      const cleanQ = spec.pill || spec.prompt
        .replace(/^(SUN-BEACON #\d:\s*)?(JUMP|FLY|LEAP)\s+THROUGH\s+(THE\s+|AN\s+)?/i, '')
        .replace(/^WHICH\s+/i, '')
        .replace(/[!?]+$/, '');
      return {
        key: `c${chapterNum}-w${w.wave}-ring-${rNum}`,
        category: 'ring',
        stageLabel: `Ch.${chapterNum} W${w.wave} · Ring ${rNum}/${rTot}`,
        standardCode: w.std,
        question: `Fly through: ${cleanQ}`,
        correctAnswer: correctOpt
      };
    }

    function volleyProblemMeta(vIdx, vTot, vSpec, correctOpt) {
      return {
        key: `c${chapterNum}-boss-volley-${vIdx + 1}`,
        category: 'volley',
        stageLabel: `Ch.${chapterNum} Boss · Volley ${vIdx + 1}/${vTot}`,
        standardCode: vSpec.std,
        question: `Deflect: ${vSpec.orbLabel}`,
        correctAnswer: correctOpt
      };
    }

    function freezeProblemMeta(spec) {
      return {
        key: spec.key,
        category: 'freeze',
        stageLabel: `Ch.${chapterNum} W${spec.waveNum} · Unfreeze #${spec.num}`,
        standardCode: spec.std,
        question: `Static Unfreeze: ${spec.prompt}`,
        correctAnswer: spec.correctOpt
      };
    }

    function wrapFreezeSpec(wNum, std, ring, correctOpt) {
      return {
        key: `c${chapterNum}-freeze-${freezeState.counter}`,
        num: freezeState.counter,
        waveNum: wNum,
        std,
        prompt: ring.prompt,
        options: ring.options,
        ans: ring.ans,
        correctOpt: String(correctOpt)
      };
    }

    function generateChapter3FreezeProblem(wNum) {
      const deltas = [10, -10, 100, -100, 10, -10];
      const delta = deltas[randInt(0, deltas.length - 1)];
      const cross = Math.abs(delta) === 10 && Math.random() < 0.45;
      let base = 345;
      if (cross && delta === 10) base = 100 * randInt(2, 8) + 90 + randInt(1, 9);
      else if (cross && delta === -10) base = 100 * randInt(2, 9) + randInt(1, 9);
      else {
        const h = delta === 100 ? randInt(1, 8) : delta === -100 ? randInt(2, 9) : randInt(2, 8);
        const t = delta === 10 ? randInt(1, 7) : delta === -10 ? randInt(2, 8) : randInt(1, 8);
        base = 100 * h + 10 * t + randInt(1, 9);
      }
      const ansVal = base + delta;
      const phrase = delta === 10 ? `10 MORE than ${base}`
        : delta === -10 ? `10 LESS than ${base}`
          : delta === 100 ? `100 MORE than ${base}` : `100 LESS than ${base}`;
      const wrongPlace = Math.abs(delta) === 10
        ? (delta > 0 ? base + 100 : Math.max(10, base - 100))
        : (delta > 0 ? base + 10 : base - 10);
      const ring = buildRingSpec(`What is ${phrase}?`, String(ansVal), [String(base - delta), String(wrongPlace), String(base + (delta > 0 ? 1 : -1))]);
      return wrapFreezeSpec(wNum, 'math/MA.2.NSO.2.2', ring, ansVal);
    }

    function generateFreezeProblem() {
      freezeState.counter += 1;
      const wNum = WAVES[waveIdx] ? WAVES[waveIdx].wave : 1;
      if (chapterNum === 3) return generateChapter3FreezeProblem(wNum);

      const std = 'math/MA.2.NSO.1.2';
      const kind = randInt(0, 3);
      if (kind === 0) {
        const h = randInt(2, 8), t = randInt(1, 6), o = randInt(2, 8), num = 100 * h + 10 * t + o;
        const expr = `${100 * (h - 1)} + ${100 + 10 * t} + ${o}`;
        return wrapFreezeSpec(wNum, std, buildRingSpec(`What number equals ${expr}?`, String(num), [String(100 * (h - 1) + 10 * t + o), String(100 * (h + 1) + 10 * t + o), String(100 * h + 10 * o + t)]), num);
      }
      if (kind === 1) {
        const h = randInt(2, 8), t = randInt(2, 7), o = randInt(2, 8), num = 100 * h + 10 * t + o;
        const correctExpr = `${100 * h} + ${10 * (t - 1)} + ${10 + o}`;
        return wrapFreezeSpec(wNum, std, buildRingSpec(`Which regrouped sum equals ${num}?`, correctExpr, [`${100 * h} + ${10 * t} + ${10 + o}`, `${100 * h} + ${10 * (t - 1)} + ${o}`, `${100 * (h - 1)} + ${10 * (t - 1)} + ${10 + o}`]), correctExpr);
      }
      if (kind === 2) {
        const h = randInt(3, 8), o = randInt(2, 8), num = 100 * h + o;
        const expr = `${100 * (h - 1)} + 90 + ${10 + o}`;
        return wrapFreezeSpec(wNum, std, buildRingSpec(`What number equals ${expr}?`, String(num), [String(100 * (h - 1) + 90 + o), String(100 * h + 10 + o), String(100 * (h - 1) + o)]), num);
      }
      const h = randInt(2, 8), t = randInt(2, 7), num = 100 * h + 10 * t;
      const correctExpr = `${100 * (h - 1)} + ${100 + 10 * t}`;
      return wrapFreezeSpec(wNum, std, buildRingSpec(`Which regrouped sum equals ${num}?`, correctExpr, [`${100 * (h - 1)} + ${10 * t}`, `${100 * h} + ${100 + 10 * t}`, `${100 * (h - 1)} + ${10 + t}`]), correctExpr);
    }

    let modalReturnFocusEl = null;

    function getVisibleModalFocusables(modalEl) {
      if (!modalEl || typeof modalEl.querySelectorAll !== 'function') return [];
      const nodes = modalEl.querySelectorAll('button:not([disabled]), [href], select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
      return Array.from(nodes).filter((el) => {
        if (!el || (el.style && el.style.display === 'none')) return false;
        if (typeof window.getComputedStyle === 'function') {
          const cs = window.getComputedStyle(el);
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
        }
        return true;
      });
    }

    function syncModalBackgroundInert() {
      const modalOpen = Boolean(reportCardOpen || freezeState.active);
      const selectors = ['header.arcade-bar', 'section.drawer-wrap', '#gameCanvas', '#calmOverlay'];
      if (typeof document.querySelector === 'function') {
        for (const sel of selectors) {
          const el = document.querySelector(sel);
          if (!el) continue;
          el.inert = modalOpen;
          if (typeof el.setAttribute === 'function') {
            if (modalOpen) el.setAttribute('aria-hidden', 'true');
            else if (typeof el.removeAttribute === 'function') el.removeAttribute('aria-hidden');
          }
        }
      }
      const freezeOv = document.getElementById('freezeOverlay');
      if (freezeOv) freezeOv.inert = Boolean(reportCardOpen);
    }

    function focusModalPrimaryControl(overlayId, preferredId = '') {
      const ov = document.getElementById(overlayId);
      if (!ov) return;
      if (preferredId) {
        const pref = document.getElementById(preferredId);
        if (pref && pref.style && pref.style.display !== 'none' && typeof pref.focus === 'function') {
          pref.focus();
          return;
        }
      }
      const list = getVisibleModalFocusables(ov);
      if (list.length > 0 && typeof list[0].focus === 'function') list[0].focus();
    }

    function restoreModalFocus() {
      if (reportCardOpen || freezeState.active) return;
      const target = modalReturnFocusEl;
      modalReturnFocusEl = null;
      if (target && typeof target.focus === 'function') target.focus();
    }

    function clearStaticBoltsAndFreeze() {
      const wasFrozen = freezeState.active;
      staticGroundBolts = [];
      staticChargeTimer = 0;
      staticBoltCd = chapterNum === 3 ? 3.1 : 3.5;
      freezeState.active = false;
      freezeState.spec = null;
      const ov = document.getElementById('freezeOverlay');
      if (ov) ov.classList.remove('active');
      syncModalBackgroundInert();
      if (wasFrozen) restoreModalFocus();
    }

    function renderFreezeOverlay() {
      const ov = document.getElementById('freezeOverlay');
      if (!ov || !freezeState.active || !freezeState.spec) return;
      if (!modalReturnFocusEl && !reportCardOpen && document.activeElement) {
        modalReturnFocusEl = document.activeElement;
      }
      document.getElementById('freezePromptText').textContent = freezeState.spec.prompt;
      const keyBadges = ['[1] or [A / ◀]', '[2] or [W / ▲]', '[3] or [D / ▶]'];
      const choicesBox = document.getElementById('freezeChoicesBox');
      clearDomNode(choicesBox);
      freezeState.spec.options.forEach((opt, idx) => {
        choicesBox.appendChild(
          makeDomEl('button', {
            type: 'button',
            className: 'freeze-choice-btn',
            onClick: () => answerStaticFreeze(idx)
          }, [
            makeDomEl('span', { text: opt }),
            makeDomEl('span', { className: 'freeze-key-hint', text: keyBadges[idx] })
          ])
        );
      });
      document.getElementById('freezeStatusMsg').textContent = freezeState.statusMsg ||
        'Tip: Jump over Static Bolts with Spacebar so you do not get frozen!';
      ov.classList.add('active');
      syncModalBackgroundInert();
      focusModalPrimaryControl('freezeOverlay');
    }

    function triggerStaticFreeze() {
      if (bossFight.active || hoopSet || ending.active || !isRunnerControlUnlocked()) return;
      ensureAudio();
      pointerDown = false;
      heldKeys.clear();
      staticGroundBolts = [];
      staticChargeTimer = 0;
      freezeState.active = true;
      freezeState.graceTimer = 0.35;
      freezeState.spec = generateFreezeProblem();
      freezeState.statusMsg = '';
      shakeTime = 0.28;
      playTone(760, 180, 0.24, 'sawtooth', 0.16);
      setTimeout(() => playTone(420, 210, 0.18, 'square', 0.12), 60);
      spawnParticles(nova.x, nova.y - 48, '#67E8F9', 28, 260);
      spawnParticles(nova.x, nova.y - 48, '#C084FC', 20, 220);
      addFloat(nova.x + 80, nova.y - 95, '❄️⚡ STATIC FREEZE! SOLVE TO UNFREEZE!', '#67E8F9', 23);
      renderFreezeOverlay();
    }
    window.triggerStaticFreeze = triggerStaticFreeze;

    function answerStaticFreeze(choiceIdx) {
      if (!freezeState.active || !freezeState.spec) return;
      ensureAudio();
      const spec = freezeState.spec;
      const chosenOpt = spec.options[choiceIdx];
      if (chosenOpt === undefined) return;
      const ok = choiceIdx === spec.ans;
      const res = recordProblemAttempt(freezeProblemMeta(spec), chosenOpt, ok);
      logGrade({
        chapter: chapterNum,
        wave: spec.waveNum,
        standardCode: spec.std,
        mode: 'static-freeze-recovery',
        task: 'static-unfreeze-problem',
        attemptNumber: res.tries,
        prompt: spec.prompt,
        selected: chosenOpt,
        correct: ok
      });

      if (ok) {
        freezeState.active = false;
        freezeState.spec = null;
        const ov = document.getElementById('freezeOverlay');
        if (ov) ov.classList.remove('active');
        syncModalBackgroundInert();
        restoreModalFocus();
        nova.freezeImmune = 2.0;
        staticBoltCd = chapterNum === 3 ? 4.8 : 5.4;
        hqComms.cheerTimer = 1.2;
        sfxSplit();
        const pts = res.firstTry ? 80 : 40;
        arcadeActionPts += pts;
        for (let s = 0; s < 16; s++) {
          const ang = (s / 16) * Math.PI * 2;
          const spd = 180 + Math.random() * 220;
          armorShards.push({
            x: nova.x,
            y: nova.y - 52,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 50,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 14,
            size: 8 + Math.random() * 6,
            color: s % 2 === 0 ? '#67E8F9' : '#E879F9',
            life: 0.62,
            maxLife: 0.62
          });
        }
        spawnParticles(nova.x, nova.y - 52, '#FEF08A', 28, 300);
        addFloat(nova.x + 80, nova.y - 95, `⚡ UNLEASHED! STATIC SHATTERED! +${pts}`, '#FEF08A', 24);
      } else {
        sfxWarn();
        shakeTime = 0.20;
        reshuffleRingLanes(spec);
        freezeState.statusMsg = '⚡ Still frozen! Check each place value carefully — choices reshuffled!';
        renderFreezeOverlay();
      }
    }
    window.answerStaticFreeze = answerStaticFreeze;

    function updateReportBarBadge() {
      const btn = document.getElementById('reportBarBtn');
      if (!btn) return;
      let solvedCnt = 0;
      for (const r of problemOrderList) if (r.solved) solvedCnt++;
      btn.textContent = `📊 Report Card (${solvedCnt})`;
    }

    function recordProblemAttempt(meta, chosenAnswer, isCorrect) {
      let rec = problemRecords.get(meta.key);
      if (rec && rec.solved) {
        return { rec, tries: rec.attempts.length, firstTry: false, alreadySolved: true };
      }
      if (!rec) {
        rec = {
          key: meta.key,
          chapter: chapterNum,
          order: problemOrderList.length + 1,
          category: meta.category,
          stageLabel: meta.stageLabel,
          standardCode: meta.standardCode,
          question: meta.question,
          correctAnswer: meta.correctAnswer,
          attempts: [],
          solved: false,
          rewardGranted: false,
          pointsEarned: 0
        };
        problemRecords.set(meta.key, rec);
        problemOrderList.push(rec);
      } else {
        rec.correctAnswer = meta.correctAnswer;
      }

      rec.attempts.push({ chosen: String(chosenAnswer), correct: Boolean(isCorrect) });
      const tries = rec.attempts.length;
      const firstTry = Boolean(isCorrect) && tries === 1 && !rec.solved;
      if (isCorrect && !rec.solved) {
        rec.solved = true;
      } else if (!isCorrect) {
        streak = 0;
      }
      updateReportBarBadge();
      if (reportCardOpen) renderReportCard();
      return { rec, tries, firstTry, alreadySolved: false };
    }

    function awardLessonSolveOnce(rec, category, firstTry) {
      if (rec && rec.rewardGranted) return rec.pointsEarned || 0;
      if (firstTry) {
        streak++;
        bestStreak = Math.max(bestStreak, streak);
      }
      let pts = 0;
      if (category === 'bridge') pts = firstTry ? (200 + streak * 25) : 120;
      else if (category === 'ring') pts = firstTry ? (150 + streak * 15) : 90;
      else if (category === 'volley') pts = firstTry ? (250 + streak * 25) : 150;
      score += pts;
      if (rec) {
        rec.rewardGranted = true;
        rec.pointsEarned = pts;
      }
      return pts;
    }

    function resetReportTracker() {
      problemRecords.clear();
      problemOrderList = [];
      chapterKoRewarded.clear();
      chapterEndingRewarded.clear();
      reportFilter = 'all';
      closeReportCard();
      updateReportBarBadge();
    }

    function setReportFilter(flt) {
      reportFilter = flt;
      renderReportCard();
    }
    window.setReportFilter = setReportFilter;

    function computeReportHeadlines(chMeta, isVictory, solvedList, solvedCount, firstTryPct) {
      const chSolved = solvedList.filter((r) => (r.chapter || chapterNum) === chapterNum);
      const chBridges = chSolved.filter((r) => r.category === 'bridge').length;
      const chRings = chSolved.filter((r) => r.category === 'ring').length;
      const chVolleys = chSolved.filter((r) => r.category === 'volley').length;
      const chReqSolved = chBridges + chRings + chVolleys;
      const fullPractice = chBridges >= 6 && chRings >= 18 && chVolleys >= 6;
      if (isVictory && fullPractice) sessionCompletedChapters.add(chapterNum);
      const allThreeDone = sessionCompletedChapters.has(1) && sessionCompletedChapters.has(2) && sessionCompletedChapters.has(3);

      if (!isVictory) {
        return {
          subTag: `Local Session Preview (Not Saved to Server) · ${chMeta.lessonCode}: ${chMeta.shortTitle}`,
          heading: `📊 SESSION REPORT CARD (${chReqSolved}/30 LESSON PROBLEMS)`,
          rank: solvedCount === 0 ? '🚀 Session In Progress (Local Preview)' : `🛡️ Session Progress · ${firstTryPct}% 1st-Try`
        };
      }
      if (fullPractice) {
        return {
          subTag: allThreeDone
            ? 'Local Session Complete (Not Saved to Server) · All 3 Chapters Practiced in This Tab'
            : `Local Session Complete (Not Saved to Server) · ${chMeta.lessonCode} Practice Finished (30/30 Problems)`,
          heading: `🏆 ${chMeta.lessonCode} PRACTICE COMPLETE — SESSION REPORT (LOCAL PREVIEW)`,
          rank: firstTryPct >= 90 ? `🌟 Gold Session Accuracy · ${firstTryPct}% 1st-Try`
            : firstTryPct >= 75 ? `⚡ Silver Session Accuracy · ${firstTryPct}% 1st-Try` : `🛡️ Session Practice · ${firstTryPct}% 1st-Try`
        };
      }
      return {
        subTag: `Preview Shortcut Run (Not Saved to Server) · ${chReqSolved}/30 ${chMeta.lessonCode} Math Problems Solved`,
        heading: `🎮 ${chMeta.lessonCode} ARCADE PREVIEW COMPLETE (${chReqSolved}/30 MATH SOLVED)`,
        rank: chReqSolved === 0 ? '🎮 Arcade Preview Only (0/30 Math Solved)' : `🔧 Partial Session (${chReqSolved}/30 Math · ${firstTryPct}% 1st-Try)`
      };
    }

    function renderReportHeaderAndKpis(solvedList, multiTryList) {
      const totalProblems = problemOrderList.length;
      const solvedCount = solvedList.length;
      const firstTryCount = solvedList.filter((r) => r.attempts.length === 1).length;
      const totalAttempts = problemOrderList.reduce((acc, r) => acc + r.attempts.length, 0);
      const firstTryPct = solvedCount > 0 ? Math.round((firstTryCount / solvedCount) * 100) : 0;
      const avgTries = solvedCount > 0 ? (solvedList.reduce((a, r) => a + r.attempts.length, 0) / solvedCount).toFixed(2) : '0.00';
      const bridgesSolved = solvedList.filter((r) => r.category === 'bridge').length;
      const ringsSolved = solvedList.filter((r) => r.category === 'ring').length;
      const freezesSolved = solvedList.filter((r) => r.category === 'freeze').length;
      const volleysSolved = solvedList.filter((r) => r.category === 'volley').length;
      const stdStats = (code) => {
        const items = solvedList.filter((r) => r.standardCode === code);
        const ft = items.filter((r) => r.attempts.length === 1).length;
        return { solved: items.length, ft, pct: items.length > 0 ? Math.round((ft / items.length) * 100) : 0 };
      };
      const nso11 = stdStats('math/MA.2.NSO.1.1'), nso12 = stdStats('math/MA.2.NSO.1.2'), nso22 = stdStats('math/MA.2.NSO.2.2');
      const chMeta = CHAPTER_META[chapterNum], isVictory = Boolean(ending.active);
      const headlines = computeReportHeadlines(chMeta, isVictory, solvedList, solvedCount, firstTryPct);

      document.getElementById('reportSubTag').textContent = headlines.subTag;
      document.getElementById('reportHeading').textContent = headlines.heading;
      document.getElementById('reportRankPill').textContent = headlines.rank;

      const showResume = !isVictory;
      document.getElementById('reportResumeTopBtn').style.display = showResume ? 'inline-flex' : 'none';
      document.getElementById('reportResumeBottomBtn').style.display = showResume ? 'inline-flex' : 'none';
      const nextChBtn = document.getElementById('reportNextChapterBtn');
      if (nextChBtn) {
        nextChBtn.style.display = (isVictory && chapterNum < 3) ? 'inline-flex' : 'none';
        if (isVictory && chapterNum < 3) nextChBtn.textContent = chMeta.nextUnlockLabel;
      }

      const kpiGrid = document.getElementById('reportKpiGrid');
      clearDomNode(kpiGrid);
      const makeKpiCard = (label, valText, subText) => makeDomEl('div', { className: 'report-kpi' }, [
        makeDomEl('div', { className: 'report-kpi-label', text: label }),
        makeDomEl('div', { className: 'report-kpi-val', text: valText }),
        makeDomEl('div', { className: 'report-kpi-sub', text: subText })
      ]);
      const stageWord = chapterNum === 3 ? 'Floors' : chapterNum === 2 ? 'Skylines' : 'Bridges';
      const unfreezeNote = freezesSolved > 0 ? ` · ${freezesSolved} Unfreeze` : '';
      const ptsSub = arcadeActionPts > 0
        ? `Calm/Fast Equal · +${arcadeActionPts.toLocaleString()} Arcade Stunt`
        : `Calm/Fast Equal · Best Streak: ${bestStreak}x`;
      kpiGrid.appendChild(makeKpiCard('Lesson Points', score.toLocaleString(), ptsSub));
      kpiGrid.appendChild(makeKpiCard('1st-Try Accuracy', solvedCount > 0 ? `${firstTryPct}%` : '—', `${firstTryCount} of ${solvedCount} on 1st attempt`));
      kpiGrid.appendChild(makeKpiCard('Problems Solved', String(solvedCount), `${bridgesSolved} ${stageWord} · ${ringsSolved} Rings${unfreezeNote} · ${volleysSolved} Boss`));
      kpiGrid.appendChild(makeKpiCard('Total Attempts', String(totalAttempts), `Avg ${avgTries} tries / solved`));
      const fmtStd = (lbl, s) => makeDomEl('div', { text: `${lbl}: ${s.solved ? `${s.ft}/${s.solved} (${s.pct}%)` : '—'}` });
      kpiGrid.appendChild(makeDomEl('div', { className: 'report-kpi' }, [
        makeDomEl('div', { className: 'report-kpi-label', text: 'Standards (1st-Try)' }),
        makeDomEl('div', { className: 'report-kpi-val', style: { fontSize: '13.5px', lineHeight: '1.32', marginTop: '2px' } }, [fmtStd('NSO.1.1', nso11), fmtStd('NSO.1.2', nso12), fmtStd('NSO.2.2', nso22)])
      ]));
      return { totalProblems, multiCount: multiTryList.length };
    }

    function renderReportFilterButtons(totalProblems, multiCount) {
      const cntCat = (cat) => problemOrderList.filter((r) => r.category === cat).length;
      const bCnt = cntCat('bridge');
      const filterDefs = [
        { id: 'all', label: `All Problems (${totalProblems})` },
        { id: 'multi', label: `⚠️ Took 2+ Attempts (${multiCount})` },
        { id: 'bridge', label: chapterNum === 3 ? `🏢 Skyscraper Floors (${bCnt})` : chapterNum === 2 ? `🏙️ City Skylines (${bCnt})` : `🌉 Bridges (${bCnt})` },
        { id: 'ring', label: `✨ Golden Rings (${cntCat('ring')})` },
        { id: 'freeze', label: `❄️ Static Unfreeze (${cntCat('freeze')})` },
        { id: 'volley', label: `⚡ Boss Volleys (${cntCat('volley')})` }
      ];
      const filterBar = document.getElementById('reportFilterBar');
      clearDomNode(filterBar);
      for (const f of filterDefs) {
        filterBar.appendChild(makeDomEl('button', {
          type: 'button',
          className: `report-filter-btn${reportFilter === f.id ? ' active' : ''}`,
          text: f.label,
          onClick: () => setReportFilter(f.id)
        }));
      }
    }

    function renderReportCard() {
      const solvedList = problemOrderList.filter((r) => r.solved);
      const multiTryList = problemOrderList.filter((r) => r.attempts.length >= 2 || (r.attempts.length >= 1 && !r.solved));
      const { totalProblems, multiCount } = renderReportHeaderAndKpis(solvedList, multiTryList);
      renderReportFilterButtons(totalProblems, multiCount);

      const filtered = problemOrderList.filter((r) => {
        if (reportFilter === 'multi') return r.attempts.length >= 2 || (r.attempts.length >= 1 && !r.solved);
        if (reportFilter === 'bridge' || reportFilter === 'ring' || reportFilter === 'freeze' || reportFilter === 'volley') return r.category === reportFilter;
        return true;
      });
      const tbody = document.getElementById('reportTableBody');
      clearDomNode(tbody);
      if (filtered.length === 0) {
        const emptyText = totalProblems === 0
          ? 'No problems recorded yet — build a Skybridge span or fly through Golden Rings to begin tracking!'
          : 'Zero problems in this filter! Every problem so far was solved on the 1st attempt!';
        tbody.appendChild(makeDomEl('tr', {}, [makeDomEl('td', { colSpan: 6, text: emptyText, style: { textAlign: 'center', padding: '22px', color: '#94A3B8', fontWeight: '800' } })]));
        return;
      }
      for (const r of filtered) {
        const tries = r.attempts.length;
        const stageClass = r.category === 'ring' ? 'ring' : r.category === 'volley' ? 'volley' : r.category === 'freeze' ? 'freeze' : '';
        const trailChildren = [];
        r.attempts.forEach((att, idx) => {
          const prefix = tries > 1 ? `#${idx + 1} ` : '';
          trailChildren.push(makeDomEl('span', { className: att.correct ? 'att-chip att-right' : 'att-chip att-wrong', text: `${prefix}${att.correct ? '✓' : '✗'} ${att.chosen}` }));
          if (idx < tries - 1) trailChildren.push(makeDomEl('span', { className: 'att-arrow', text: '→' }));
        });
        const badgeClass = !r.solved ? 'tries-badge tries-pending' : tries === 1 ? 'tries-badge tries-1' : tries === 2 ? 'tries-badge tries-2' : 'tries-badge tries-3plus';
        const badgeText = !r.solved ? `In progress (${tries})` : tries === 1 ? '⭐ 1 attempt' : tries === 2 ? '2 attempts' : `${tries} attempts`;
        tbody.appendChild(makeDomEl('tr', { className: (tries >= 2 || !r.solved) ? 'row-multi' : '' }, [
          makeDomEl('td', { text: r.order, style: { fontWeight: '900', color: '#94A3B8' } }),
          makeDomEl('td', {}, [makeDomEl('span', { className: `stage-pill${stageClass ? ` ${stageClass}` : ''}`, text: r.stageLabel }), makeDomEl('span', { className: 'std-micro', text: r.standardCode.replace('math/', '') })]),
          makeDomEl('td', { text: r.question, style: { fontWeight: '800' } }),
          makeDomEl('td', {}, [makeDomEl('div', { className: 'att-trail' }, trailChildren)]),
          makeDomEl('td', { className: 'report-correct-cell', text: r.correctAnswer, style: { fontWeight: '800', color: '#86EFAC' } }),
          makeDomEl('td', {}, [makeDomEl('span', { className: badgeClass, text: badgeText })])
        ]));
      }
    }

    function openReportCard() {
      if (!reportCardOpen && !freezeState.active && document.activeElement) {
        modalReturnFocusEl = document.activeElement;
      }
      reportCardOpen = true;
      pointerDown = false;
      holdFireCooldown = 0;
      renderReportCard();
      document.getElementById('reportOverlay').classList.add('active');
      syncModalBackgroundInert();
      focusModalPrimaryControl('reportOverlay', ending.active ? 'reportPlayAgainBtn' : 'reportResumeTopBtn');
    }
    window.openReportCard = openReportCard;

    function closeReportCard() {
      const wasOpen = reportCardOpen;
      reportCardOpen = false;
      const el = document.getElementById('reportOverlay');
      if (el) el.classList.remove('active');
      syncModalBackgroundInert();
      if (wasOpen) restoreModalFocus();
    }
    window.closeReportCard = closeReportCard;

    function toggleReportCard() {
      if (reportCardOpen) closeReportCard();
      else openReportCard();
    }
    window.toggleReportCard = toggleReportCard;

    // Pointer hold-to-autofire state (makes shooting 7, 8, or 10 hits effortless and super fun!)
    let pointerDown = false;
    let pointerPt = { x: 640, y: 300 };
    let holdFireCooldown = 0;

    function logGrade(payload) {
      graderHistory.unshift({ timestamp: new Date().toISOString(), ...payload });
      document.getElementById('graderLog').textContent = JSON.stringify(graderHistory.slice(0, 10), null, 2);
    }

    function spawnParticles(x, y, color, count = 16, speed = 220) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.25 + Math.random() * 0.85) * speed;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, r: 3 + Math.random() * 5, color, life: 0.45 + Math.random() * 0.35, maxLife: 0.8 });
      }
    }

    function addFloat(x, y, text, color = '#FDE047', size = 22) {
      floatTexts.push({ x, y, vy: -58, text, color, size, life: 1.15, maxLife: 1.15 });
    }

    function makeSkyBlockItem(b, i, pos, isWhirlwind) {
      return {
        id: i, relX: pos.relX, relY: pos.relY, x: pos.x, y: pos.y,
        val: b.val, initialVal: b.val, step: b.step, initialStep: b.step,
        armored: Boolean(b.armored), needsSplit: Boolean(b.armored),
        splitUsed: false, decoy: Boolean(b.decoy), isWhirlwind,
        recoil: 0, bobPhase: i * 1.4, plunging: false, done: false
      };
    }

    function createWaveHoopSet(ringIdx, spec, ringTotal, startX = 1260) {
      const vert = isVerticalClimb();
      nova.hoopTargetY = 316;
      if (vert) nova.hoopTargetX = SKYSCRAPER_CX;
      return {
        x: vert ? SKYSCRAPER_CX : startX,
        y: -85,
        ringIdx,
        ringTotal,
        prompt: spec.prompt,
        pill: spec.pill || '',
        options: [...spec.options],
        ans: spec.ans,
        passed: false,
        solved: false,
        spun: false,
        descending: false,
        litIdx: -1,
        wrongIdx: -1,
        glowPulse: 0,
        shockR: 0
      };
    }

    function layoutWaveSkyBlockSpecs(blockSpecs, anchorX) {
      const n = blockSpecs.length;
      if (isVerticalClimb()) {
        return blockSpecs.map((b, i) => {
          const colX = n === 1 ? SKYSCRAPER_CX : 355 + (i / (n - 1)) * 570;
          const stagY = (i % 2 === 0) ? 0 : 28;
          return makeSkyBlockItem(b, i, { relX: colX, relY: stagY, x: colX, y: 158 + stagY }, ((i + waveIdx) % 2 === 1));
        });
      }
      const cw = chasm ? chasm.w : 460;
      return blockSpecs.map((b, i) => {
        const offsetX = n === 1 ? cw / 2 : 55 + (i / (n - 1)) * (cw - 110);
        const offsetY = chapterNum === 2 ? ((i % 2 === 0) ? -258 : -202) : ((i % 2 === 0) ? -235 : -175);
        return makeSkyBlockItem(b, i, { relX: offsetX, relY: offsetY, x: anchorX + offsetX, y: DECK_Y + offsetY }, chapterNum === 2);
      });
    }

    function spawnWaveChasm(idx, startX = 1060) {
      invalidatePendingTimers();
      bossFight.active = false;
      ending.active = false;
      hoopSet = null;
      calmInRings = false;
      calmRingIdx = 0;
      calmCounts = { h: 0, t: 0, o: 0 };
      clearStaticBoltsAndFreeze();
      waveIdx = ((idx % WAVES.length) + WAVES.length) % WAVES.length;
      waveSelect.value = String(waveIdx);
      const w = WAVES[waveIdx];
      historyStack = [];
      droppingParts = [];

      if (isVerticalClimb()) {
        chasm = { x: SKYSCRAPER_L, y: -45, w: SKYSCRAPER_W, counts: { h: 0, t: 0, o: 0 }, locked: false, scrollHeld: false, resolved: false, failed: false };
      } else {
        chasm = { x: startX, y: DECK_Y, w: 460, counts: { h: 0, t: 0, o: 0 }, locked: false, scrollHeld: false, resolved: false, failed: false };
      }
      skyBlocks = layoutWaveSkyBlockSpecs(w.blocks, startX);
      syncCalmUi();
    }

    function clearArcadeEntities() {
      arcadeBolts = [];
      arcadeHazards = [];
      arcadeBeams = [];
      arcadePowerups = [];
      nova.muzzleFlash = 0;
      nova.invuln = 0;
      nova.arcadeFreezeTimer = 0;
      nova.arcadeSplitCd = 0;
      nova.freezeImmune = 0;
      nova.climbVaultT = 0;
      nova.climbSpinT = 0;
      clearStaticBoltsAndFreeze();
    }

    function startBossFight() {
      titleScreenOpen = false;
      invalidatePendingTimers();
      ensureAudio();
      closeReportCard();
      ending.active = false;
      chasm = null;
      hoopSet = null;
      droppingParts = [];
      historyStack = [];
      bossShots = [];
      clearArcadeEntities();
      waveSelect.value = String(WAVES.length);
      bossFight.active = true;
      bossFight.beaconsLit = 0;
      bossFight.allVolleysSolved = false;
      bossFight.koRewardGranted = false;
      bossFight.hazards = [];
      bossFight.hazardCooldown = 2.4;
      if (isVerticalClimb()) {
        nova.x = SKYSCRAPER_CX;
        nova.hoopTargetX = SKYSCRAPER_CX;
        nova.y = 556;
      } else {
        nova.x = NOVA_X;
        nova.hoopTargetY = 316;
        nova.y = 370;
      }
      nova.state = 'bossfly';
      nova.rot = 0;
      sfxLock();
      addFloat(W / 2, 180, '🛡️ STAGE 1: SHATTER THE STORM BARRIER (6 VOLLEYS)! ⚡', '#FDE047', 27);
      loadBossPhase(3);
    }
    window.startBossFight = startBossFight;

    function startArcadeBossBattle(isReset = false) {
      titleScreenOpen = false;
      invalidatePendingTimers();
      const resetMode = isReset === true;
      ensureAudio();
      closeReportCard();
      ending.active = false;
      chasm = null;
      hoopSet = null;
      skyBlocks = [];
      droppingParts = [];
      bossShots = [];
      clearArcadeEntities();
      waveSelect.value = String(WAVES.length);

      const chMeta = CHAPTER_META[chapterNum];
      bossFight.active = true;
      bossFight.phaseNum = 3;
      bossFight.subPhase = 'arcade';
      bossFight.beaconsLit = 3;
      bossFight.allVolleysSolved = true;
      if (!resetMode) bossFight.koRewardGranted = false;
      bossFight.volleyOrb = null;
      bossFight.barHp = chMeta.barHp;
      bossFight.maxHp = chMeta.bossHp;
      bossFight.hp = chMeta.bossHp;
      bossFight.displayHp = chMeta.bossHp;
      bossFight.bx = isVerticalClimb() ? SKYSCRAPER_CX : 1045;
      bossFight.by = isVerticalClimb() ? 136 : 300;
      bossFight.hitFlash = 0;
      bossFight.recoilX = 0;
      bossFight.atkTimer = isVerticalClimb() ? 1.85 : 1.15;
      bossFight.atkStep = 0;
      bossFight.moveTimer = 0;
      bossFight.starTimer = 1.8;
      bossFight.starSpawnCount = 0;
      bossFight.barStarsMask = 0;
      bossFight.halfStarDropped = false;
      bossFight.lowStarDropped = false;
      bossFight.koTimer = 0;
      bossFight.koPopTimer = 0;

      nova.x = isVerticalClimb() ? SKYSCRAPER_CX : 240;
      nova.y = isVerticalClimb() ? 562 : 355;
      nova.vy = 0;
      nova.rot = 0;
      nova.rotSpeed = 0;
      nova.state = 'bossfly';
      nova.arcadeShields = MAX_ARCADE_SHIELDS;
      nova.invuln = resetMode ? 1.1 : 0.8;
      nova.arcadeFreezeTimer = 0;
      nova.arcadeFireCd = 0;
      nova.arcadeSplitCd = 0;
      nova.tripleTimer = 0;
      nova.auraTimer = 0;
      nova.shieldTimer = 0;
      nova.shieldFlash = 0;
      arcadeMouseActive = false;

      if (resetMode) {
        sfxElectricReset();
        shakeTime = 0.32;
        spawnParticles(bossFight.bx, bossFight.by, '#67E8F9', 42, 360);
        spawnParticles(nova.x, nova.y - 54, '#FEF08A', 36, 300);
        addFloat(W / 2, isVerticalClimb() ? 205 : 185, '⚡ ALL SHIELDS LOST — ARCADE BOSS RESET!', '#67E8F9', 26);
      } else {
        sfxSplit();
        shakeTime = 0.28;
        spawnParticles(bossFight.bx, bossFight.by, '#FEF08A', 48, 380);
        spawnParticles(bossFight.bx, bossFight.by, '#E879F9', 36, 320);
        addFloat(W / 2, isVerticalClimb() ? 205 : 185, `🎮 PURE ARCADE BOSS! MANEUVER & CLEAR ${chMeta.bossName}!`, '#FEF08A', 27);
      }
      syncCalmUi();
    }
    window.startArcadeBossBattle = startArcadeBossBattle;

    function jumpToArcadeBoss() {
      startArcadeBossBattle();
    }
    window.jumpToArcadeBoss = jumpToArcadeBoss;

    function fireArcadeBlaster() {
      if (!bossFight.active || bossFight.subPhase !== 'arcade' || nova.arcadeFreezeTimer > 0) return;
      const vert = isVerticalClimb();
      const mx = vert ? nova.x : nova.x + 48;
      const my = vert ? nova.y - 94 : nova.y - 54;
      nova.muzzleFlash = 0.09;
      const isTriple = nova.tripleTimer > 0;
      sfxArcadePew(isTriple);
      if (isTriple) {
        const spreads = vert
          ? [
              { vx: 0, vy: -1080, color: '#FEF08A', core: '#FFFFFF' },
              { vx: -195, vy: -1040, color: '#F472B6', core: '#FEF08A' },
              { vx: 195, vy: -1040, color: '#38BDF8', core: '#FFFFFF' }
            ]
          : [
              { vx: 1080, vy: 0, color: '#FEF08A', core: '#FFFFFF' },
              { vx: 1040, vy: -195, color: '#F472B6', core: '#FEF08A' },
              { vx: 1040, vy: 195, color: '#38BDF8', core: '#FFFFFF' }
            ];
        for (const sp of spreads) {
          arcadeBolts.push({ x: mx, y: my, vx: sp.vx, vy: sp.vy, r: 9, color: sp.color, core: sp.core, dmg: 1 });
        }
      } else {
        arcadeBolts.push({ x: mx, y: my, vx: vert ? 0 : 1080, vy: vert ? -1080 : 0, r: 9, color: '#38BDF8', core: '#FEF08A', dmg: 1 });
      }
    }
    window.fireArcadeBlaster = fireArcadeBlaster;

    function fireArcadeSplitBeam() {
      if (!bossFight.active || bossFight.subPhase !== 'arcade' || nova.arcadeFreezeTimer > 0) return false;
      ensureAudio();
      if (nova.arcadeSplitCd > 0) {
        playTone(300, 220, 0.08, 'sine', 0.08);
        addFloat(nova.x + (isVerticalClimb() ? 0 : 70), nova.y - 92, `⚡ SPLIT-BEAM: ${nova.arcadeSplitCd.toFixed(1)}s`, '#E9D5FF', 17);
        return false;
      }
      const vert = isVerticalClimb();
      nova.arcadeSplitCd = 3.0;
      const mx = vert ? nova.x : nova.x + 50;
      const my = vert ? nova.y - 96 : nova.y - 54;
      nova.muzzleFlash = 0.16;
      nova.auraTimer = Math.max(nova.auraTimer, 0.45);
      sfxSplit();
      spawnParticles(mx, my, '#E879F9', 16, 240);
      spawnParticles(mx, my, '#FEF08A', 12, 200);
      arcadeBolts.push({
        x: mx,
        y: my,
        vx: vert ? 0 : 1360,
        vy: vert ? -1360 : 0,
        r: 20,
        color: '#C084FC',
        core: '#FEF08A',
        dmg: 1.5,
        kind: 'split'
      });
      return true;
    }
    window.fireArcadeSplitBeam = fireArcadeSplitBeam;

    function loadBossPhase(pNum) {
      bossFight.phaseNum = pNum;
      bossFight.counts = { h: 0, t: 0, o: 0 };
      bossFight.hazards = [];
      historyStack = [];
      droppingParts = [];

      if (pNum <= 2 && BOSS_PHASES.length >= pNum) {
        bossFight.subPhase = 'clouds';
        const bpData = BOSS_PHASES[pNum - 1];
        skyBlocks = bpData.blocks.map((b, i) => ({
          id: i,
          relX: 595 + i * 155,
          relY: i === 1 ? 345 : 225,
          x: 595 + i * 155,
          y: i === 1 ? 345 : 225,
          val: b.val,
          initialVal: b.val,
          step: b.step,
          initialStep: b.step,
          armored: Boolean(b.armored),
          needsSplit: Boolean(b.armored),
          splitUsed: false,
          decoy: Boolean(b.decoy),
          recoil: 0,
          bobPhase: i * 1.7,
          plunging: false,
          done: false
        }));
      } else {
        // Boss volley barrier state
        bossFight.subPhase = 'volley';
        bossFight.allVolleysSolved = false;
        skyBlocks = [];
        bossFight.volleyIdx = 0;
        bossFight.ringLitIdx = -1;
        bossFight.ringWrongIdx = -1;
        serveBossVolley();
      }
      syncCalmUi();
    }

    function serveBossVolley() {
      const vSpec = BOSS_VOLLEYS[bossFight.volleyIdx];
      if (!vSpec) {
        bossFight.volleyOrb = null;
        return;
      }
      bossFight.ringLitIdx = -1;
      bossFight.ringWrongIdx = -1;
      bossFight.ringFlash = 0;
      playTone(300, 520, 0.18, 'sawtooth', 0.13);
      if (isVerticalClimb()) {
        spawnParticles(SKYSCRAPER_CX, 130, '#E879F9', 22, 220);
        bossFight.volleyOrb = {
          x: SKYSCRAPER_CX,
          y: 132,
          vx: 0,
          vy: Math.round(Math.abs(vSpec.speedVx || 215) * 0.46),
          state: 'incoming',
          targetLane: 1,
          volleyIdx: bossFight.volleyIdx,
          label: vSpec.orbLabel,
          options: [...vSpec.options],
          ans: vSpec.ans
        };
        return;
      }
      spawnParticles(1020, 290, '#E879F9', 22, 220);
      bossFight.volleyOrb = {
        x: 1020,
        y: 316,
        vx: vSpec.speedVx || -240,
        vy: 0,
        state: 'incoming',
        targetLane: 1,
        volleyIdx: bossFight.volleyIdx,
        label: vSpec.orbLabel,
        options: [...vSpec.options],
        ans: vSpec.ans
      };
    }

    function startGrandEnding() {
      invalidatePendingTimers();
      bossFight.active = false;
      chasm = null;
      hoopSet = null;
      skyBlocks = [];
      droppingParts = [];
      clearArcadeEntities();
      ending.active = true;
      ending.timer = 0;
      ending.postArchTimer = 0;
      ending.reportOpened = false;
      ending.rainbowR = 40;
      ending.archX = 1120;
      ending.archY = -130;
      ending.archPassed = false;
      boss.mood = 'win';
      boss.timer = 999;
      if (isVerticalClimb()) {
        nova.x = SKYSCRAPER_CX;
        nova.y = 545;
        nova.state = 'hoopfly';
        nova.vy = 0;
        nova.rot = 0;
        nova.rotSpeed = 0;
      } else {
        nova.x = NOVA_X;
        nova.state = 'flip';
        nova.vy = -420;
        nova.rot = 0;
        nova.rotSpeed = Math.PI * 2.5;
      }
      nova.auraTimer = 3.5;
      const endPts = chapterEndingRewarded.has(chapterNum) ? 0 : 500;
      chapterEndingRewarded.add(chapterNum);
      score += endPts;
      sfxLock();
      setTimeout(() => sfxLock(), 240);
      spawnParticles(isVerticalClimb() ? SKYSCRAPER_CX : 885, 220, '#FEF08A', 55, 420);
      spawnParticles(isVerticalClimb() ? SKYSCRAPER_CX : 885, 220, '#38BDF8', 40, 350);
      const chMeta = CHAPTER_META[chapterNum];
      addFloat(W / 2, 205, `🌈 ${chMeta.bossName} TURNED SUNNY! ${isVerticalClimb() ? 'SKYSCRAPER SUMMIT REACHED!' : 'SKYBRIDGE SAVED!'}${endPts > 0 ? ' +500' : ''}`, '#FEF08A', 29);
    }

    function clampRunnerMouseX(rawX) {
      return isVerticalClimb()
        ? Math.max(CLIMB_MIN_X, Math.min(CLIMB_MAX_X, rawX))
        : Math.max(85, Math.min(960, rawX));
    }

    function resetNovaForStage() {
      pointerDown = false;
      nova.climbVaultT = 0;
      nova.climbSpinT = 0;
      nova.climbFace = 1;
      climbMouseActive = false;
      climbTargetX = isVerticalClimb() ? SKYSCRAPER_CX : NOVA_X;
      arcadeMouseActive = false;
      autoResetNotice.timer = 0;
      autoResetNotice.reason = '';
      nova.rot = 0;
      nova.rotSpeed = 0;
      nova.vy = 0;
      nova.state = 'run';
      if (isVerticalClimb()) {
        nova.x = SKYSCRAPER_CX;
        nova.y = CLIMB_BASE_Y;
        nova.hoopTargetX = SKYSCRAPER_CX;
      } else {
        nova.x = NOVA_X;
        nova.y = DECK_Y;
      }
    }

    function restartFullGame() {
      titleScreenOpen = false;
      invalidatePendingTimers();
      ensureAudio();
      generateFreshRun();
      score = 0;
      arcadeActionPts = 0;
      streak = 0;
      bestStreak = 0;
      shields = 3;
      sessionCompletedChapters.delete(chapterNum);
      ending.active = false;
      ending.reportOpened = false;
      bossFight.active = false;
      hoopSet = null;
      clearArcadeEntities();
      resetReportTracker();
      resetNovaForStage();
      spawnWaveChasm(0, 960);
      const chMeta = CHAPTER_META[chapterNum];
      addFloat(W / 2, 200, `🎲 ${chMeta.lessonCode}: FRESH NUMBERS ROLLED!`, '#6EE7B7', 25);
    }
    window.restartFullGame = restartFullGame;

    function switchChapter(nextCh, keepScore = false) {
      titleScreenOpen = false;
      invalidatePendingTimers();
      ensureAudio();
      chapterNum = Math.max(1, Math.min(3, Number(nextCh) || 1));
      if (chapterSelect) chapterSelect.value = String(chapterNum);
      generateFreshRun();
      if (!keepScore) {
        score = 0;
        arcadeActionPts = 0;
        streak = 0;
        bestStreak = 0;
        sessionCompletedChapters.clear();
        resetReportTracker();
      } else {
        closeReportCard();
      }
      shields = 3;
      ending.active = false;
      ending.reportOpened = false;
      bossFight.active = false;
      hoopSet = null;
      clearArcadeEntities();
      resetNovaForStage();
      spawnWaveChasm(0, 960);
      const chMeta = CHAPTER_META[chapterNum];
      sfxLock();
      addFloat(
        W / 2,
        195,
        chMeta.unlockBanner || `🚀 LESSON 1 (${chMeta.lessonCode}): ${chMeta.shortTitle.toUpperCase()}!`,
        '#FEF08A',
        24
      );
    }
    window.switchChapter = switchChapter;

    function advanceToNextChapter() {
      if (chapterNum < 3) {
        switchChapter(chapterNum + 1, true);
      }
    }
    window.advanceToNextChapter = advanceToNextChapter;

    window.jumpToWave = function (idx) {
      titleScreenOpen = false;
      hoopSet = null;
      clearArcadeEntities();
      closeReportCard();
      if (idx >= WAVES.length) {
        startBossFight();
        return;
      }
      bossFight.active = false;
      ending.active = false;
      resetNovaForStage();
      spawnWaveChasm(idx, 980);
    };

    function computeRemainingBuildDecomposition(c, w) {
      if (c.h > w.caps.h || c.t > w.caps.t || c.o > w.caps.o) return null;
      const total = c.h * 100 + c.t * 10 + c.o;
      if (total > w.target) return null;
      const rem = w.target - total;
      const addH = Math.min(Math.floor(rem / 100), w.caps.h - c.h);
      const remAfterH = rem - addH * 100;
      const addT = Math.min(Math.floor(remAfterH / 10), w.caps.t - c.t);
      const addO = remAfterH - addT * 10;
      if (c.o + addO > w.caps.o) return null;
      return { addH, addT, addO };
    }

    function checkBridgeComplete() {
      if (!chasm || chasm.locked || chasm.failed || droppingParts.length > 0) return;
      const w = WAVES[waveIdx];
      const c = chasm.counts;
      const total = c.h * 100 + c.t * 10 + c.o;
      if (total === w.target && c.h <= w.caps.h && c.t <= w.caps.t && c.o <= w.caps.o) {
        chasm.locked = true;
        chasm.scrollHeld = false;
        if (isVerticalClimb() && chasm.y < 72) chasm.y = 72;
        staticGroundBolts = [];
        staticChargeTimer = 0;
        sfxLock();
        nova.auraTimer = 2.2;
        const fxY = isVerticalClimb() ? Math.max(145, chasm.y + 20) : DECK_Y + 10;
        spawnParticles(chasm.x + chasm.w / 2, fxY, '#FDE047', 36, 300);
        addFloat(
          chasm.x + chasm.w / 2,
          isVerticalClimb() ? Math.max(155, chasm.y + 42) : (chapterNum === 2 ? DECK_Y - 125 : DECK_Y - 75),
          isVerticalClimb()
            ? `🏢 FLOOR UNLOCKED (${w.target})! CLIMBING UP!`
            : (chapterNum === 2 ? `🛡️ SKYLINE PROTECTED (${w.target})! DOME LOCKED!` : `⚡ BRIDGE BUILT (${w.target})! CHARGING UP!`),
          '#6EE7B7',
          26
        );

        let triesNow = 1;
        if (!chasm.attemptLogged) {
          chasm.attemptLogged = true;
          const res = recordProblemAttempt(bridgeProblemMeta(w), `${total} (${formatCountsWords(c)})`, true);
          chasm.solvedFirstTry = res.firstTry;
          triesNow = res.tries;
          awardLessonSolveOnce(res.rec, 'bridge', res.firstTry);
        }
        logGrade({
          wave: w.wave,
          standardCode: w.std,
          mode: 'fast-sidescroll-countdown-60fps',
          task: 'countdown-bridge-build',
          attemptNumber: triesNow,
          blocks: { hundreds: c.h, tens: c.t, ones: c.o },
          evaluatedValue: total,
          targetValue: w.target,
          correct: true
        });
        return;
      }
      const req = getRequiredWaveCounts(w);
      const reachable = computeRemainingBuildDecomposition(c, w);
      const exceedsFastReq = !chasm.fromCalmSplit && (c.h > req.h || c.t > req.t || c.o > req.o);
      if (!reachable || exceedsFastReq) {
        resetCloudsInPlace({ autoReason: 'overload', attemptedCounts: { ...c } });
      }
    }

    function canShootCloudsNow() {
      if (bossFight.active) return bossFight.subPhase === 'clouds';
      return Boolean(chasm && !chasm.locked && !chasm.resolved);
    }

    function checkBossCloudsComplete() {
      if (!bossFight.active || bossFight.subPhase !== 'clouds' || droppingParts.length > 0) return;
      const bp = BOSS_PHASES[bossFight.phaseNum - 1];
      const c = bossFight.counts;
      const total = c.h * 100 + c.t * 10 + c.o;
      if (total > bp.target) {
        resetCloudsInPlace({ autoReason: 'overload' });
        addFloat(W / 2, 200, `Too high! Watch out for decoy clouds—need ${bp.bp}!`, '#FCA5A5', 22);
        return;
      }
      if (total === bp.target && c.h <= bp.caps.h && c.t <= bp.caps.t && c.o <= bp.caps.o) {
        sfxLock();
        arcadeActionPts += 180;
        logGrade({ wave: 11, bossPhase: bossFight.phaseNum, standardCode: bp.std, mode: 'fast-boss-60fps', blocks: { ...c }, evaluatedValue: total, targetValue: bp.target, correct: true });
        bossFight.subPhase = 'rings';
        skyBlocks = [];
        bossFight.hazards = [];
        hoopSet = {
          x: 1240,
          prompt: bp.hoops.prompt,
          options: bp.hoops.options,
          ans: bp.hoops.ans,
          passed: false,
          solved: false,
          descending: false,
          litIdx: -1,
          wrongIdx: -1,
          glowPulse: 0,
          shockR: 0
        };
        addFloat(W / 2, 185, `⚡ STORM LOCK SHATTERED! FLY THROUGH THE GOLDEN RING!`, '#6EE7B7', 26);
      }
    }

    function checkPreShotReset(blk, bayKey) {
      if (bossFight.active || !chasm) return false;
      if (blk.decoy) {
        sfxWarn();
        resetCloudsInPlace({ autoReason: 'decoy', targetBlk: blk, wrongLabel: `Shot decoy [${blk.initialVal}]` });
        return true;
      }
      const w = WAVES[waveIdx];
      const req = getRequiredWaveCounts(w);
      const effCounts = { h: chasm.counts.h, t: chasm.counts.t, o: chasm.counts.o };
      for (const dp of droppingParts) effCounts[dp.key] += 1;
      effCounts[bayKey] += 1;
      const reachable = computeRemainingBuildDecomposition(effCounts, w);
      const exceedsFastReq = !chasm.fromCalmSplit && (effCounts.h > req.h || effCounts.t > req.t || effCounts.o > req.o);
      if (!reachable || exceedsFastReq) {
        sfxWarn();
        resetCloudsInPlace({ autoReason: 'overload', attemptedCounts: effCounts });
        return true;
      }
      return false;
    }

    function shootSkyBlock(blk) {
      ensureAudio();
      if (!blk || blk.done || blk.plunging || !canShootCloudsNow()) return;
      laserShots.push({
        x1: isVerticalClimb() ? nova.x : nova.x + 36,
        y1: isVerticalClimb() ? nova.y - 88 : nova.y - 54,
        x2: isVerticalClimb() ? nova.x : blk.x,
        y2: isVerticalClimb() ? blk.y + 34 : blk.y,
        color: blk.armored ? '#C084FC' : (blk.step === 100 ? '#60A5FA' : blk.step === 10 ? '#22D3EE' : '#FACC15'),
        life: 0.14
      });
      if (blk.armored) {
        sfxWarn();
        blk.recoil = 1.0;
        addFloat(blk.x, blk.y - 44, '🔒 ARMORED! Press [S / ▼] or Right-Click to SPLIT-BEAM!', '#E9D5FF', 19);
        return;
      }
      if (blk.val <= 0) return;
      const dropVal = blk.step;
      const bayKey = dropVal === 100 ? 'h' : dropVal === 10 ? 't' : 'o';
      if (checkPreShotReset(blk, bayKey)) return;

      autoResetNotice.timer = 0;
      if (chasm) chasm.resetAtZero = false;
      blk.val = Math.max(0, blk.val - dropVal);
      blk.recoil = 1.0;
      sfxPew(dropVal);
      spawnParticles(blk.x, blk.y + 18, dropVal === 100 ? '#60A5FA' : dropVal === 10 ? '#22D3EE' : '#FDE047', 10, 160);
      addFloat(blk.x, blk.y - 38, `-${dropVal}!`, '#FFFFFF', 19);
      const destXOffset = isVerticalClimb()
        ? (bayKey === 'h' ? 140 : bayKey === 't' ? 370 : 590)
        : (bayKey === 'h' ? 85 : bayKey === 't' ? 230 : 375);
      droppingParts.push({
        kind: dropVal, key: bayKey, x: blk.x,
        y: isVerticalClimb() ? blk.y - 18 : blk.y + 24,
        vy: isVerticalClimb() ? -520 : 140,
        destXOffset, sourceBlock: blk, isFinalPlunge: blk.val === 0
      });
      if (blk.val === 0) {
        blk.plunging = true;
        sfxBlockFinish();
        spawnParticles(blk.x, blk.y, '#FDE047', 22, 240);
      }
    }

    function findAimedSkyBlock() {
      if (!canShootCloudsNow()) return null;
      let bestBlk = null;
      // Chapter 3 Skyscraper Climb: NO automatic aim — Nova ONLY hits a cloud strictly straight above her!
      let bestDist = isVerticalClimb() ? CLIMB_STRAIGHT_HIT_HALF_W : Infinity;
      for (const b of skyBlocks) {
        if (b.done || b.plunging || b.val <= 0) continue;
        const d = Math.abs(b.x - nova.x);
        if (d <= bestDist && (bestBlk === null || d < bestDist)) {
          bestDist = d;
          bestBlk = b;
        }
      }
      return bestBlk;
    }

    function shootAimedSkyBlock() {
      if (!canShootCloudsNow()) return;
      if (!isRunnerControlUnlocked()) {
        // In Lesson 1 Nova is fixed at NOVA_X, so pick leftmost active non-decoy cloud (or any active cloud)
        let first = skyBlocks.find((b) => !b.done && !b.plunging && !b.decoy && b.val > 0);
        if (!first) first = skyBlocks.find((b) => !b.done && !b.plunging && b.val > 0);
        if (first) shootSkyBlock(first);
        return;
      }
      const blk = findAimedSkyBlock();
      if (blk) {
        shootSkyBlock(blk);
      } else if (isVerticalClimb()) {
        // Fire straight UP into open sky when no cloud is directly above Nova (zero auto-aim)!
        ensureAudio();
        laserShots.push({
          x1: nova.x,
          y1: nova.y - 88,
          x2: nova.x,
          y2: 48,
          color: '#38BDF8',
          life: 0.13
        });
        sfxPew(10);
      }
    }
    window.shootAimedSkyBlock = shootAimedSkyBlock;

    function triggerRunnerJump() {
      if (!isRunnerControlUnlocked()) return;
      if (bossFight.active || hoopSet || calmMode || reportCardOpen) return;
      if (isVerticalClimb()) {
        if (nova.climbVaultT <= 0 && nova.state === 'run') {
          ensureAudio();
          nova.state = 'jump';
          nova.climbVaultT = CLIMB_VAULT_DUR;
          nova.rot = 0;
          nova.rotSpeed = 0;
          playTone(340, 790, 0.14, 'sine', 0.13);
          spawnParticles(nova.x, nova.y - 44, '#38BDF8', 14, 175);
        }
        return;
      }
      if (nova.state === 'run' || (nova.y >= DECK_Y - 4 && nova.vy >= 0)) {
        ensureAudio();
        nova.state = 'jump';
        nova.vy = -655;
        nova.rot = 0;
        nova.rotSpeed = 0;
        playTone(330, 740, 0.13, 'sine', 0.13);
        spawnParticles(nova.x, DECK_Y - 2, '#38BDF8', 12, 165);
      }
    }
    window.triggerRunnerJump = triggerRunnerJump;

    function shootByStep(stepSize) {
      if (!canShootCloudsNow()) return;
      let target = skyBlocks.find((b) => !b.done && !b.plunging && !b.armored && !b.decoy && b.step === stepSize && b.val > 0);
      if (!target) target = skyBlocks.find((b) => !b.done && !b.plunging && b.step === stepSize && b.val > 0);
      if (target) shootSkyBlock(target);
    }

    function spawnSplitArmorShards(blk, vertClimb) {
      megaSplitBeams.push({
        x1: vertClimb ? nova.x : nova.x + 38, y1: vertClimb ? nova.y - 88 : nova.y - 54,
        targetBlk: blk, straightUp: vertClimb, x2: vertClimb ? nova.x : blk.x, y2: blk.y,
        life: 0.58, maxLife: 0.58, shockR: 18
      });
      for (let s = 0; s < 16; s++) {
        const ang = (s / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const spd = 190 + Math.random() * 240;
        armorShards.push({
          x: blk.x, y: blk.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60,
          rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 14,
          size: 8 + Math.random() * 7, color: s % 3 === 0 ? '#FEF08A' : s % 2 === 0 ? '#E879F9' : '#A855F7',
          life: 0.68, maxLife: 0.68
        });
      }
      spawnParticles(blk.x, blk.y, '#FACC15', 38, 340);
      spawnParticles(blk.x, blk.y, '#67E8F9', 24, 260);
      addFloat(blk.x, blk.y - 58, `⚡ MEGA SPLIT-BEAM! Shoot ${blk.val} by ${blk.step}s!`, '#FEF08A', 24);
    }

    function fireSplitBeamAtBlock(specificBlk = null) {
      ensureAudio();
      if (!canShootCloudsNow()) return;
      const vertClimb = isVerticalClimb();
      const aimedBlk = isRunnerControlUnlocked()
        ? findAimedSkyBlock()
        : skyBlocks.find((b) => !b.done && !b.plunging && b.val > 0);
      const targetBlk = specificBlk || aimedBlk;

      if (vertClimb && !targetBlk) {
        megaSplitBeams.push({ x1: nova.x, y1: nova.y - 88, targetBlk: null, straightUp: true, x2: nova.x, y2: 48, life: 0.30, maxLife: 0.30, shockR: 12 });
        playTone(300, 210, 0.1, 'sine', 0.1);
        return;
      }

      const waveHasSplit = chapterNum >= 2 && skyBlocks.some((b) => b.needsSplit);
      const isValidSplitTarget = Boolean(waveHasSplit && targetBlk && targetBlk.needsSplit && targetBlk.armored && !targetBlk.splitUsed && !targetBlk.done && !targetBlk.plunging);
      if (!isValidSplitTarget) {
        if (targetBlk) {
          megaSplitBeams.push({ x1: vertClimb ? nova.x : nova.x + 38, y1: vertClimb ? nova.y - 88 : nova.y - 54, targetBlk, straightUp: vertClimb, x2: vertClimb ? nova.x : targetBlk.x, y2: targetBlk.y, life: 0.34, maxLife: 0.34, shockR: 14 });
        }
        sfxWarn();
        resetCloudsInPlace({ autoReason: waveHasSplit ? 'wrong-split' : 'no-split-needed', wrongLabel: targetBlk ? `Wrong Split-Beam on [${targetBlk.val}]` : 'Split-Beam used when not needed' });
        return;
      }

      autoResetNotice.timer = 0;
      targetBlk.step = targetBlk.step === 100 ? 10 : 1;
      targetBlk.armored = false;
      targetBlk.splitUsed = true;
      targetBlk.recoil = 1.65;
      shakeTime = 0.26;
      nova.auraTimer = 0.95;
      sfxSplit();
      spawnSplitArmorShards(targetBlk, vertClimb);
      arcadeActionPts += 30;
    }

    function recordCloudResetAttempt(opts, autoReason) {
      if (!chasm || chasm.locked) return;
      const effCounts = opts.attemptedCounts ? { ...opts.attemptedCounts } : { h: chasm.counts.h, t: chasm.counts.t, o: chasm.counts.o };
      if (!opts.attemptedCounts) {
        for (const dp of droppingParts) effCounts[dp.key] += 1;
      }
      const effTotal = effCounts.h * 100 + effCounts.t * 10 + effCounts.o;
      if (chasm.dripScore) chasm.dripScore = 0;
      if (effTotal <= 0 && !autoReason) return;
      const w = WAVES[waveIdx];
      const attemptText = opts.wrongLabel
        ? `${opts.wrongLabel} · Auto-Reset`
        : `${effTotal} (${formatCountsWords(effCounts)} · ${autoReason ? 'Auto-Reset' : 'Reset'})`;
      const res = recordProblemAttempt(bridgeProblemMeta(w), attemptText, false);
      logGrade({
        wave: w.wave, standardCode: w.std,
        mode: isVerticalClimb() ? 'fast-vertical-climb-60fps' : 'fast-sidescroll-countdown-60fps',
        task: autoReason ? `auto-cloud-reset-${autoReason}` : 'countdown-bridge-reset',
        attemptNumber: res.tries,
        blocks: { hundreds: effCounts.h, tens: effCounts.t, ones: effCounts.o },
        evaluatedValue: effTotal, targetValue: w.target, correct: false
      });
      chasm.resetAtZero = true;
    }

    function resetCloudsInPlace(opts = {}) {
      ensureAudio();
      if (!canShootCloudsNow() || skyBlocks.length === 0) return;
      const autoReason = opts && opts.autoReason ? String(opts.autoReason) : '';
      if (autoReason) {
        nova.runnerFireCd = 0.48;
        holdFireCooldown = 0.48;
        autoResetNotice.timer = 1.85;
        autoResetNotice.reason = autoReason;
      }
      recordCloudResetAttempt(opts, autoReason);

      droppingParts = [];
      historyStack = [];
      if (chasm) {
        chasm.counts = { h: 0, t: 0, o: 0 };
        chasm.locked = false;
        chasm.fromCalmSplit = false;
        if (!bossFight.active && WAVES[waveIdx] && skyBlocks.length !== WAVES[waveIdx].blocks.length) {
          skyBlocks = layoutWaveSkyBlockSpecs(WAVES[waveIdx].blocks, chasm.x);
        }
      }
      calmCounts = { h: 0, t: 0, o: 0 };
      if (bossFight.active && bossFight.subPhase === 'clouds') bossFight.counts = { h: 0, t: 0, o: 0 };

      sfxElectricReset();
      shakeTime = 0.22;
      boss.mood = 'idle';
      boss.timer = 1.0;

      let prevPt = { x: isVerticalClimb() ? 1130 : boss.x - 24, y: isVerticalClimb() ? 156 : boss.y + 16 };
      for (const blk of skyBlocks) {
        blk.val = blk.initialVal;
        blk.step = blk.initialStep || blk.step;
        blk.armored = Boolean(blk.needsSplit);
        blk.splitUsed = false;
        blk.done = false;
        blk.plunging = false;
        blk.recoil = 1.45;
        electricArcs.push({ x1: prevPt.x, y1: prevPt.y, targetBlk: blk, life: 0.52, maxLife: 0.52, color: '#67E8F9' });
        if (chasm) {
          electricArcs.push({ x1: chasm.x + chasm.w * 0.5, y1: isVerticalClimb() ? Math.max(135, chasm.y + 18) : DECK_Y + 6, targetBlk: blk, life: 0.44, maxLife: 0.44, color: '#FDE047' });
        }
        electricRings.push({ blk, r: 16, life: 0.50, maxLife: 0.50 });
        spawnParticles(blk.x, blk.y, '#38BDF8', 22, 260);
        spawnParticles(blk.x, blk.y, '#FDE047', 16, 210);
        prevPt = { x: blk.x, y: blk.y };
      }

      const pluralUpper = chapterNum === 3 ? 'CLOUDS & WHIRLWINDS' : (chapterNum === 2 ? 'WHIRLWINDS' : 'CLOUDS');
      const singUpper = (opts.targetBlk && opts.targetBlk.isWhirlwind) ? 'WHIRLWIND' : (chapterNum === 2 ? 'WHIRLWIND' : 'CLOUD');
      const reasonMap = {
        'wrong-split': `⚡ WRONG SPLIT-BEAM TARGET — ${pluralUpper} AUTO-RESET!`,
        'no-split-needed': `⚡ NO SPLIT-BEAM NEEDED — ${pluralUpper} AUTO-RESET!`,
        decoy: `⚡ DECOY ${singUpper} HIT — ${pluralUpper} AUTO-RESET!`,
        overload: `⚡ TOO HIGH — ${pluralUpper} AUTO-RESET!`
      };
      const defaultBanner = chapterNum === 3 ? '⚡ ELECTRIC STORM SURGE — CLOUDS & WHIRLWINDS RECHARGED!'
        : chapterNum === 2 ? '⚡ ELECTRIC VORTEX SURGE — WHIRLWINDS RECHARGED!' : '⚡ ELECTRIC STORM SURGE — CLOUDS RECHARGED!';
      addFloat(W / 2, 205, reasonMap[autoReason] || defaultBanner, reasonMap[autoReason] ? '#FCA5A5' : '#67E8F9', 24);
    }

    function sfxDeflect() {
      playTone(740, 1680, 0.16, 'sine', 0.18);
      setTimeout(() => playTone(980, 1960, 0.18, 'triangle', 0.15), 40);
    }

    function triggerForceFieldBolt() {
      nova.shieldTimer = 1.1;
      nova.shieldFlash = 0.25;
      nova.shieldShockR = 0;
      spawnParticles(boss.x - 24, boss.y + 18, '#E879F9', 16, 190);
      playTone(320, 180, 0.14, 'sawtooth', 0.12);
      bossShots.push({
        x: boss.x - 28,
        y: boss.y + 20,
        vx: -2300,
        vy: 520,
        speed: 2550,
        deflected: false,
        skyLife: 0.42,
        trail: []
      });
    }

    function launchVictoryTrick(firstTry = true) {
      sfxFlip();
      hqComms.cheerTimer = 1.65;
      const curWave = WAVES[waveIdx];
      const bRec = curWave ? problemRecords.get(bridgeProblemMeta(curWave).key) : null;
      const pts = awardLessonSolveOnce(bRec, 'bridge', firstTry);
      boss.mood = 'idle';
      boss.timer = 1.5;
      spawnParticles(nova.x, nova.y - 20, '#FDE047', 34, 310);

      // Activate Nova's Force Field & have Captain Static fire a Storm Bolt to deflect!
      triggerForceFieldBolt();

      const tagSuffix = firstTry ? `1ST TRY! +${pts}` : `+${pts}`;
      if (isVerticalClimb()) {
        nova.climbSpinT = 0.72;
        nova.auraTimer = 1.7;
        addFloat(SKYSCRAPER_CX, nova.y - 125, `🚀 SKY-CLIMB TURBO BOOST! (${tagSuffix})`, '#6EE7B7', 26);
        return;
      }
      if (streak % 3 === 1 || !firstTry) {
        nova.state = 'chargejump';
        nova.vy = -590;
        nova.rot = 0;
        nova.rotSpeed = 0;
        nova.auraTimer = 1.5;
        addFloat(nova.x + 150, nova.y - 125, `⚡ POWER CHARGE LEAP! (${tagSuffix})`, '#FDE047', 26);
      } else if (streak % 3 === 2) {
        nova.state = 'flip';
        nova.vy = -640;
        nova.rot = 0;
        nova.rotSpeed = Math.PI * 2.35;
        nova.auraTimer = 1.6;
        addFloat(nova.x + 155, nova.y - 135, `🌟 360° SKY-FLIP! (${streak}x · +${pts})`, '#6EE7B7', 27);
      } else {
        nova.state = 'doubleflip';
        nova.vy = -690;
        nova.rot = 0;
        nova.rotSpeed = Math.PI * 4.5;
        nova.auraTimer = 1.9;
        addFloat(nova.x + 165, nova.y - 145, `🔥 720° HYPER-NOVA DOUBLE FLIP!! (+${pts})`, '#F472B6', 28);
      }
    }

    // Pointer & Keyboard Controls
    function getPt(e) {
      const r = canvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H };
    }

    function findHitSkyBlock(pt) {
      for (const blk of skyBlocks) {
        if (blk.done || blk.plunging) continue;
        if (Math.abs(pt.x - blk.x) <= 78 && Math.abs(pt.y - blk.y) <= 68) return blk;
      }
      return null;
    }

    function getActivePads() {
      if (chapterNum < 2) {
        return [{ id: 'reset', x: 1118, y: 681, w: 248, h: 46, color: '#0284C7', border: '#67E8F9', label: '⚡ RESET CLOUDS [R]' }];
      }
      if (chapterNum === 2) {
        return [
          { id: 'jump', x: 666, y: 681, w: 176, h: 46, color: '#0F766E', border: '#5EEAD4', label: '🦘 JUMP [SPACE]' },
          { id: 'split', x: 874, y: 681, w: 196, h: 46, color: '#7C3AED', border: '#FDE047', label: '⚡ SPLIT [S / ▼]' },
          { id: 'reset', x: 1118, y: 681, w: 248, h: 46, color: '#0284C7', border: '#67E8F9', label: '⚡ RESET WHIRLWINDS [R]' }
        ];
      }
      return [
        { id: 'jump', x: 666, y: 681, w: 176, h: 46, color: '#0F766E', border: '#5EEAD4', label: '🦘 VAULT [SPACE]' },
        { id: 'split', x: 874, y: 681, w: 196, h: 46, color: '#7C3AED', border: '#FDE047', label: '⚡ SPLIT [S / ▼]' },
        { id: 'reset', x: 1118, y: 681, w: 248, h: 46, color: '#0284C7', border: '#67E8F9', label: '⚡ RESET CLOUDS [R]' }
      ];
    }

    function triggerPointAction(pt, isHoldRepeat = false) {
      ensureAudio();
      if (reportCardOpen) return;
      if (ending.active) return;
      if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
        if (nova.arcadeFreezeTimer > 0) return;
        if (!isHoldRepeat && bossFight.subPhase === 'arcade') {
          const hitTopGauge = pt.x >= 960 && pt.y >= 104 && pt.y <= 156;
          const hitBottomSplitBtn = pt.x >= 988 && pt.x <= 1244 && pt.y >= 654 && pt.y <= 708;
          if (hitTopGauge || hitBottomSplitBtn) {
            fireArcadeSplitBeam();
            return;
          }
        }
        if (pt.y < 638) {
          if (isVerticalClimb() || pt.x < 920) arcadeMouseActive = true;
          if (!isHoldRepeat && bossFight.subPhase === 'arcade' && nova.arcadeFireCd <= 0) {
            nova.arcadeFireCd = 0.115;
            fireArcadeBlaster();
          }
        }
        return;
      }
      if (hoopSet || (bossFight.active && bossFight.subPhase === 'volley')) {
        if (isVerticalClimb()) {
          nova.hoopTargetX = Math.max(CLIMB_MIN_X, Math.min(CLIMB_MAX_X, pt.x));
        } else {
          nova.hoopTargetY = Math.max(165, Math.min(468, pt.y));
        }
        return;
      }
      // 1. Bottom Helper Pads first (when clicking in bottom bar!)
      if (!isHoldRepeat) {
        for (const pad of getActivePads()) {
          if (pt.x >= pad.x - pad.w / 2 && pt.x <= pad.x + pad.w / 2 && pt.y >= pad.y - pad.h / 2 && pt.y <= pad.y + pad.h / 2) {
            if (pad.id === 'jump') triggerRunnerJump();
            else if (pad.id === 'split') fireSplitBeamAtBlock();
            else if (pad.id === 'reset') resetCloudsInPlace();
            return;
          }
        }
      }
      // 2. Chapter 3 Skyscraper Climb: NO automatic aim — move Nova toward mouse & shoot strictly straight UP from Nova!
      if (isVerticalClimb() && !bossFight.active && pt.y < 638) {
        climbMouseActive = true;
        climbTargetX = clampRunnerMouseX(pt.x);
        if (canShootCloudsNow()) {
          shootAimedSkyBlock();
        }
        return;
      }
      // 3. Direct hit on a Floating Countdown Block (Chapters 1 & 2)!
      const blk = findHitSkyBlock(pt);
      if (blk) {
        if (isRunnerControlUnlocked() && pt.y < 638) {
          climbMouseActive = true;
          climbTargetX = clampRunnerMouseX(pt.x);
        }
        shootSkyBlock(blk);
        return;
      }
      // 4. Chapter 2 Skyline Defense: move Nova horizontally to mouse & shoot aligned target!
      if (isRunnerControlUnlocked() && !bossFight.active && pt.y < 638) {
        climbMouseActive = true;
        climbTargetX = clampRunnerMouseX(pt.x);
        if (canShootCloudsNow()) {
          let bestBlk = null, bestDist = Infinity;
          for (const b of skyBlocks) {
            if (b.done || b.plunging || b.val <= 0) continue;
            const d = Math.abs(b.x - climbTargetX);
            if (d < bestDist) { bestDist = d; bestBlk = b; }
          }
          if (bestBlk) shootSkyBlock(bestBlk);
        }
        return;
      }
      if (bossFight.active && bossFight.subPhase === 'clouds' && pt.x < 500 && pt.y < 620) {
        nova.hoopTargetY = Math.max(155, Math.min(485, pt.y));
      }
    }

    canvas.addEventListener('mousedown', (e) => {
      if (titleScreenOpen && !calmMode && !reportCardOpen) {
        ensureAudio();
        titleScreenOpen = false;
        sfxLock();
        return;
      }
      const pt = getPt(e);
      pointerPt = pt;
      if (isRunnerControlUnlocked() && !bossFight.active && !hoopSet && !ending.active && !freezeState.active && !calmMode && !reportCardOpen && pt.y < 638) {
        climbMouseActive = true;
        climbTargetX = clampRunnerMouseX(pt.x);
      }
      if (e.button === 2) {
        e.preventDefault();
        if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
          if (bossFight.subPhase === 'arcade') fireArcadeSplitBeam();
          return;
        }
        if (isVerticalClimb()) {
          // Chapter 3 Skyscraper Climb: NO automatic aim — fire Split-Beam strictly straight UP from Nova!
          fireSplitBeamAtBlock(null);
          return;
        }
        let blk = findHitSkyBlock(pt);
        if (!blk && isRunnerControlUnlocked() && pt.y < 638) {
          let bestD = Infinity;
          for (const b of skyBlocks) {
            if (b.done || b.plunging || b.val <= 0) continue;
            const d = Math.abs(b.x - climbTargetX);
            if (d < bestD) { bestD = d; blk = b; }
          }
        }
        fireSplitBeamAtBlock(blk);
        return;
      }
      pointerDown = true;
      holdFireCooldown = 0.16;
      triggerPointAction(pt, false);
    });
    function syncPointerMoveTarget() {
      if (bossFight.active && bossFight.subPhase === 'arcade' && pointerPt.y < 638 && (isVerticalClimb() || pointerPt.x < 920)) {
        if (nova.arcadeFreezeTimer <= 0) arcadeMouseActive = true;
      } else if (hoopSet || (bossFight.active && bossFight.subPhase === 'volley')) {
        if (isVerticalClimb()) nova.hoopTargetX = Math.max(CLIMB_MIN_X, Math.min(CLIMB_MAX_X, pointerPt.x));
        else nova.hoopTargetY = Math.max(165, Math.min(468, pointerPt.y));
      } else if (isRunnerControlUnlocked() && !bossFight.active && !ending.active && !freezeState.active && !calmMode && !reportCardOpen && pointerPt.y < 638) {
        climbMouseActive = true;
        climbTargetX = clampRunnerMouseX(pointerPt.x);
      } else if (bossFight.active && bossFight.subPhase === 'clouds' && pointerPt.x < 500 && pointerPt.y < 620) {
        nova.hoopTargetY = Math.max(155, Math.min(485, pointerPt.y));
      }
    }

    function releaseHeldPointer() {
      pointerDown = false;
      holdFireCooldown = 0;
    }

    canvas.addEventListener('mousemove', (e) => {
      pointerPt = getPt(e);
      syncPointerMoveTarget();
    });
    window.addEventListener('mouseup', releaseHeldPointer);
    window.addEventListener('pointercancel', releaseHeldPointer);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (titleScreenOpen && !calmMode && !reportCardOpen) {
        ensureAudio();
        titleScreenOpen = false;
        sfxLock();
        return;
      }
      pointerPt = getPt(e);
      if (isRunnerControlUnlocked() && !bossFight.active && !hoopSet && !ending.active && !freezeState.active && !calmMode && !reportCardOpen && pointerPt.y < 638) {
        climbMouseActive = true;
        climbTargetX = clampRunnerMouseX(pointerPt.x);
      }
      pointerDown = true;
      holdFireCooldown = 0.16;
      triggerPointAction(pointerPt, false);
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      pointerPt = getPt(e);
      syncPointerMoveTarget();
    }, { passive: false });
    canvas.addEventListener('touchcancel', releaseHeldPointer);
    window.addEventListener('touchend', releaseHeldPointer);
    window.addEventListener('touchcancel', releaseHeldPointer);

    function trapModalTabNavigation(e) {
      if (!(reportCardOpen || freezeState.active)) return false;
      if (e.key !== 'Tab' && e.code !== 'Tab') return false;
      const modalId = reportCardOpen ? 'reportOverlay' : 'freezeOverlay';
      const modalEl = document.getElementById(modalId);
      const list = getVisibleModalFocusables(modalEl);
      if (list.length === 0) return false;
      const active = document.activeElement;
      const idx = list.indexOf(active);
      if (idx === -1) {
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0].focus();
        return true;
      }
      if (e.shiftKey && idx === 0) {
        e.preventDefault();
        list[list.length - 1].focus();
        return true;
      }
      if (!e.shiftKey && idx === list.length - 1) {
        e.preventDefault();
        list[0].focus();
        return true;
      }
      return false;
    }

    window.addEventListener('keydown', (e) => {
      if (trapModalTabNavigation(e)) return;
      if (e.code === 'Escape' && reportCardOpen && !ending.active) {
        closeReportCard();
        return;
      }
      heldKeys.add(e.code);
      if (calmMode || reportCardOpen) return;
      if (titleScreenOpen) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          ensureAudio();
          titleScreenOpen = false;
          sfxLock();
        }
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code)) {
        if (document.activeElement === document.body || document.activeElement === canvas) e.preventDefault();
      }
      if (freezeState.active) {
        if (e.repeat || freezeState.graceTimer > 0) return;
        if (e.code === 'Digit1' || e.code === 'KeyA' || e.code === 'ArrowLeft') answerStaticFreeze(0);
        else if (e.code === 'Digit2' || e.code === 'KeyW' || e.code === 'ArrowUp') answerStaticFreeze(1);
        else if (e.code === 'Digit3' || e.code === 'KeyD' || e.code === 'ArrowRight') answerStaticFreeze(2);
        return;
      }
      if (ending.active && e.code === 'Enter') {
        restartFullGame();
        return;
      }
      if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
        if (nova.arcadeFreezeTimer > 0) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          arcadeMouseActive = false;
        }
        if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'KeyJ') && bossFight.subPhase === 'arcade') {
          ensureAudio();
          if (nova.arcadeFireCd <= 0) {
            nova.arcadeFireCd = 0.115;
            fireArcadeBlaster();
          }
        }
        return;
      }
      if (hoopSet || bossFight.active) {
        if (isVerticalClimb()) {
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            nova.hoopTargetX = Math.max(390, nova.hoopTargetX - 250);
            if (hoopSet || bossFight.subPhase === 'volley') return;
          }
          if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            nova.hoopTargetX = Math.min(890, nova.hoopTargetX + 250);
            if (hoopSet || bossFight.subPhase === 'volley') return;
          }
          if (hoopSet || bossFight.subPhase === 'volley') return;
        } else {
          if (e.code === 'ArrowUp' || e.code === 'KeyW') {
            nova.hoopTargetY = Math.max(178, nova.hoopTargetY - 138);
            if (hoopSet || bossFight.subPhase === 'volley') return;
          }
          if (e.code === 'ArrowDown' || e.code === 'KeyS') {
            nova.hoopTargetY = Math.min(454, nova.hoopTargetY + 138);
            if (hoopSet || bossFight.subPhase === 'volley') return;
          }
        }
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!e.repeat && nova.runnerFireCd <= 0) {
          nova.runnerFireCd = 0.13;
          shootAimedSkyBlock();
        }
        return;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        if (!e.repeat) fireSplitBeamAtBlock();
        return;
      }
      if (e.code === 'Space') {
        if (!e.repeat) triggerRunnerJump();
        return;
      }
      if (e.code === 'Digit1') shootByStep(100);
      else if (e.code === 'Digit2') shootByStep(10);
      else if (e.code === 'Digit3') shootByStep(1);
      else if (e.code === 'Backspace' || e.code === 'KeyR') resetCloudsInPlace();
    });
    window.addEventListener('keyup', (e) => { heldKeys.delete(e.code); });
    window.addEventListener('blur', () => { heldKeys.clear(); releaseHeldPointer(); });
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          heldKeys.clear();
          releaseHeldPointer();
        }
      });
    }

    // 60-FPS simulation helpers and main update step
    function updateBasicParticlesAndHq(dt) {
      for (let i = armorShards.length - 1; i >= 0; i--) {
        const sh = armorShards[i];
        sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 520 * dt; sh.rot += sh.vrot * dt; sh.life -= dt;
        if (sh.life <= 0) armorShards.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 380 * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        floatTexts[i].y += floatTexts[i].vy * dt; floatTexts[i].life -= dt;
        if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
      }
      if (hqComms.popTimer > 0) hqComms.popTimer = Math.max(0, hqComms.popTimer - dt);
      if (hqComms.talkTimer > 0) hqComms.talkTimer = Math.max(0, hqComms.talkTimer - dt);
      if (hqComms.cheerTimer > 0) hqComms.cheerTimer = Math.max(0, hqComms.cheerTimer - dt);
    }

    function computeChasmDesiredSpeed(vertClimb) {
      if (chasm.locked) {
        chasm.scrollHeld = false;
        return vertClimb ? 250 : 430;
      }
      if (vertClimb) {
        if (chasm.scrollHeld || chasm.y >= CH3_HOLD_Y) {
          chasm.scrollHeld = true;
          chasm.y = CH3_HOLD_Y;
          return 0;
        }
        return chasm.y > CH3_HOLD_Y - 56 ? Math.max(8, ((CH3_HOLD_Y - chasm.y) / 56) * 30) : 30;
      }
      if (chapterNum === 2) {
        const nBlk = skyBlocks.length;
        const stepX = nBlk <= 1 ? 0 : Math.min(165, 480 / (nBlk - 1));
        const spanW = (nBlk - 1) * stepX;
        const curGroupX = Math.max(150, Math.min(720, chasm.x + (chasm.w - spanW) * 0.5));
        const firstWhirlX = nBlk <= 1 ? curGroupX + 180 : curGroupX;
        const lastWhirlX = firstWhirlX + spanW;
        if (chasm.scrollHeld || chasm.x <= CH2_HOLD_X || (lastWhirlX <= 930 && firstWhirlX - nova.x <= 110)) {
          chasm.scrollHeld = true;
          if (chasm.x < CH2_HOLD_X) chasm.x = CH2_HOLD_X;
          return 0;
        }
        return chasm.x - CH2_HOLD_X < 120 ? Math.max(10, ((chasm.x - CH2_HOLD_X) / 120) * 50) : 50;
      }
      if (chasm.scrollHeld || chasm.x <= CH1_HOLD_X) {
        chasm.scrollHeld = true;
        chasm.x = CH1_HOLD_X;
        return 0;
      }
      return chasm.x - CH1_HOLD_X < 120 ? Math.max(10, ((chasm.x - CH1_HOLD_X) / 120) * 50) : 50;
    }

    function updateScrollAndSpeedLines(dt, vertClimb, inArcadeBoss) {
      let desiredSpeed = vertClimb ? 24 : 46;
      if (ending.active) desiredSpeed = vertClimb ? 135 : 210;
      else if (inArcadeBoss) desiredSpeed = vertClimb ? 125 : 310;
      else if (bossFight.active) desiredSpeed = vertClimb ? 95 : (bossFight.subPhase === 'rings' ? 330 : 235);
      else if (hoopSet) {
        const hasWords = /[a-z]{4,}/i.test(hoopSet.pill || '') || hoopSet.options.some((o) => o.length > 9);
        desiredSpeed = hoopSet.passed ? (vertClimb ? 220 : 360) : (vertClimb ? (hasWords ? 118 : 134) : (hasWords ? 245 : 285));
      } else if (chasm) {
        desiredSpeed = computeChasmDesiredSpeed(vertClimb);
      }

      if (chasm && chasm.scrollHeld && !chasm.locked) scrollSpeed = 0;
      else scrollSpeed += (desiredSpeed - scrollSpeed) * Math.min(1, dt * 6);
      scrollDist += scrollSpeed * dt;

      if (scrollSpeed > (vertClimb ? 215 : 200) && Math.random() < 0.65) {
        if (vertClimb) speedLines.push({ x: 35 + Math.random() * (W - 70), y: -110, len: 70 + Math.random() * 110, spd: scrollSpeed * 2.2, vert: true });
        else speedLines.push({ x: W + 40, y: 100 + Math.random() * 440, len: 70 + Math.random() * 110, spd: scrollSpeed * 2.2, vert: false });
      }
      for (let i = speedLines.length - 1; i >= 0; i--) {
        const sl = speedLines[i];
        if (sl.vert) {
          sl.y += sl.spd * dt;
          if (sl.y > H + 140) speedLines.splice(i, 1);
        } else {
          sl.x -= sl.spd * dt;
          if (sl.x < -160) speedLines.splice(i, 1);
        }
      }
    }

    function updateRunnerHorizontalInput(dt, vertClimb, inArcadeBoss) {
      let runnerMoveX = 0;
      const canControl = isRunnerControlUnlocked() && !inArcadeBoss && !bossFight.active && !hoopSet && !ending.active;
      if (!canControl) return 0;
      if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) runnerMoveX -= 1;
      if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) runnerMoveX += 1;

      if (vertClimb) {
        if (runnerMoveX !== 0) {
          climbMouseActive = false;
          nova.climbFace = runnerMoveX > 0 ? 1 : -1;
          nova.x = Math.max(CLIMB_MIN_X, Math.min(CLIMB_MAX_X, nova.x + runnerMoveX * 425 * dt));
        } else if (climbMouseActive) {
          const dxClimb = climbTargetX - nova.x;
          if (Math.abs(dxClimb) > 6) nova.climbFace = dxClimb > 0 ? 1 : -1;
          nova.x += dxClimb * Math.min(1, dt * 14);
          if (Math.abs(dxClimb) > 3) runnerMoveX = dxClimb > 0 ? 1 : -1;
        }
        if (heldKeys.has('Space') && nova.climbVaultT <= 0 && nova.state === 'run') triggerRunnerJump();
        return runnerMoveX;
      }

      if (runnerMoveX !== 0) {
        climbMouseActive = false;
        let nextX = Math.max(85, nova.x + runnerMoveX * 415 * dt);
        const capAtChasm = chapterNum !== 2 && chasm && !chasm.locked && !chasm.resolved && chasm.x > 165 && nova.y > DECK_Y - 28;
        nova.x = capAtChasm ? Math.min(Math.min(960, chasm.x - 28), nextX) : Math.min(960, nextX);
      } else if (chapterNum === 2 && chasm && chasm.locked && nova.x > 360) {
        nova.x += (245 - nova.x) * Math.min(1, dt * 4.5);
      } else if (climbMouseActive) {
        const dxRun = climbTargetX - nova.x;
        nova.x = Math.max(85, Math.min(960, nova.x + dxRun * Math.min(1, dt * 14)));
        if (Math.abs(dxRun) > 3) runnerMoveX = dxRun > 0 ? 1 : -1;
      }
      if (heldKeys.has('Space') && nova.state === 'run') triggerRunnerJump();
      return runnerMoveX;
    }

    function updateNovaArcadeFlight(dt, vertClimb) {
      nova.state = 'bossfly';
      if (bossFight.subPhase !== 'arcade') {
        nova.arcadeFreezeTimer = 0;
        nova.x += ((vertClimb ? SKYSCRAPER_CX : NOVA_X) - nova.x) * Math.min(1, dt * 5);
        nova.y += ((vertClimb ? 535 : 340) - nova.y) * Math.min(1, dt * 5);
        nova.rot *= Math.pow(0.02, dt);
      } else if (nova.arcadeFreezeTimer > 0) {
        nova.rot = 0;
      } else {
        let ix = 0, iy = 0;
        if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) ix -= 1;
        if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) ix += 1;
        if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) iy -= 1;
        if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) iy += 1;
        const minX = vertClimb ? 290 : 95, maxX = vertClimb ? 990 : 760;
        const minY = vertClimb ? 260 : 195, maxY = vertClimb ? 608 : 585;
        if (ix !== 0 || iy !== 0) {
          arcadeMouseActive = false;
          if (vertClimb && ix !== 0) nova.climbFace = ix > 0 ? 1 : -1;
          const mag = Math.hypot(ix, iy) || 1;
          nova.x = Math.max(minX, Math.min(maxX, nova.x + (ix / mag) * 445 * dt));
          nova.y = Math.max(minY, Math.min(maxY, nova.y + (iy / mag) * 445 * dt));
          nova.rot = vertClimb ? (ix / mag) * 0.16 : (iy / mag) * 0.16;
        } else if (arcadeMouseActive) {
          const tx = Math.max(minX, Math.min(maxX, vertClimb ? pointerPt.x : pointerPt.x - 18));
          const ty = Math.max(minY, Math.min(maxY, pointerPt.y + 54));
          const dx = tx - nova.x, dy = ty - nova.y;
          if (vertClimb && Math.abs(dx) > 6) nova.climbFace = dx > 0 ? 1 : -1;
          nova.x += dx * Math.min(1, dt * 11.5);
          nova.y += dy * Math.min(1, dt * 11.5);
          nova.rot = Math.max(-0.2, Math.min(0.2, (vertClimb ? dx : dy) * 0.002));
        } else {
          nova.rot *= Math.pow(0.02, dt);
        }
        const wantShoot = (pointerDown && pointerPt.y < 638) || heldKeys.has('Space') || heldKeys.has('Enter') || heldKeys.has('KeyZ') || heldKeys.has('KeyJ');
        if (wantShoot && nova.arcadeFireCd <= 0) {
          nova.arcadeFireCd = 0.115;
          fireArcadeBlaster();
        }
      }
      if (nova.arcadeFreezeTimer <= 0 && Math.random() < 0.8) {
        particles.push({
          x: vertClimb ? nova.x + (Math.random() - 0.5) * 18 : nova.x - 36,
          y: vertClimb ? nova.y - 12 : nova.y - 46,
          vx: vertClimb ? (Math.random() - 0.5) * 55 : -320,
          vy: vertClimb ? 280 : (Math.random() - 0.5) * 55,
          r: nova.tripleTimer > 0 ? 5.5 : 4.5,
          color: nova.tripleTimer > 0 ? '#FEF08A' : '#F59E0B',
          life: 0.26, maxLife: 0.26
        });
      }
    }

    function updateNovaRingOrVolleyFlight(dt, vertClimb) {
      if (nova.state !== 'bossflip') nova.state = bossFight.active ? 'bossfly' : 'hoopfly';
      let hx = 0;
      if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) hx -= 1;
      if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) hx += 1;

      if (vertClimb) {
        if (hx !== 0 && !ending.active) {
          nova.climbFace = hx > 0 ? 1 : -1;
          nova.hoopTargetX = Math.max(355, Math.min(925, nova.hoopTargetX + hx * 410 * dt));
        }
        const dx = (ending.active ? SKYSCRAPER_CX : nova.hoopTargetX) - nova.x;
        if (!ending.active && hx === 0 && Math.abs(dx) > 6) nova.climbFace = dx > 0 ? 1 : -1;
        nova.x += dx * Math.min(1, dt * 12);
        nova.y += ((bossFight.active ? 556 : 548) - nova.y) * Math.min(1, dt * 10);
        if (nova.state === 'bossflip') {
          nova.rot += nova.rotSpeed * dt;
          if (nova.rot >= Math.PI * 2) { nova.rot = 0; nova.rotSpeed = 0; nova.state = bossFight.active ? 'bossfly' : 'hoopfly'; }
        } else {
          nova.rot = Math.max(-0.22, Math.min(0.22, dx * 0.0022));
        }
        if (Math.random() < 0.72) particles.push({ x: nova.x + (Math.random() - 0.5) * 16, y: nova.y - 12, vx: (Math.random() - 0.5) * 45, vy: 280, r: 4.5, color: '#F59E0B', life: 0.28, maxLife: 0.28 });
        return;
      }

      if (hoopSet && isRunnerControlUnlocked()) {
        if (nova.x > 440) nova.x += (280 - nova.x) * Math.min(1, dt * 5);
        else if (hx !== 0) nova.x = Math.max(95, Math.min(440, nova.x + hx * 340 * dt));
      } else if (bossFight.active) {
        nova.x += (NOVA_X - nova.x) * Math.min(1, dt * 6);
      }
      const desiredFootY = nova.hoopTargetY + 54;
      nova.y += (desiredFootY - nova.y) * Math.min(1, dt * 12);
      if (nova.state === 'bossflip') {
        nova.rot += nova.rotSpeed * dt;
        if (nova.rot >= Math.PI * 2) { nova.rot = 0; nova.rotSpeed = 0; nova.state = bossFight.active ? 'bossfly' : 'hoopfly'; }
      } else {
        nova.rot = (desiredFootY - nova.y) * 0.0022;
      }
      if (Math.random() < 0.72) particles.push({ x: nova.x - 36, y: nova.y - 46, vx: -300, vy: (Math.random() - 0.5) * 45, r: 4.5, color: '#F59E0B', life: 0.28, maxLife: 0.28 });
    }

    function updateNovaTimersAndMotion(dt, vertClimb, inArcadeBoss, runnerMoveX) {
      let runFps = (scrollSpeed < 2 && runnerMoveX === 0 && nova.state === 'run') ? 0 : (scrollSpeed > 180 ? 13.5 : 10.5);
      if (runnerMoveX > 0) runFps += 3.0;
      else if (runnerMoveX < 0) runFps = Math.max(8.5, runFps - 1.5);
      const prevFrame = Math.floor(nova.animTimer) % 4;
      nova.animTimer += dt * runFps;
      const curFrame = Math.floor(nova.animTimer) % 4;
      const strideTick = curFrame !== prevFrame && (curFrame === 0 || curFrame === 2);

      if (nova.auraTimer > 0) nova.auraTimer = Math.max(0, nova.auraTimer - dt);
      if (nova.muzzleFlash > 0) nova.muzzleFlash = Math.max(0, nova.muzzleFlash - dt);
      if (nova.invuln > 0) nova.invuln = Math.max(0, nova.invuln - dt);
      if (nova.arcadeFreezeTimer > 0) {
        const prevFreeze = nova.arcadeFreezeTimer;
        nova.arcadeFreezeTimer = Math.max(0, nova.arcadeFreezeTimer - dt);
        if (prevFreeze > 0 && nova.arcadeFreezeTimer === 0 && inArcadeBoss && bossFight.subPhase === 'arcade') {
          playTone(520, 1180, 0.14, 'triangle', 0.13);
          spawnParticles(nova.x, nova.y - 54, '#67E8F9', 22, 260);
          spawnParticles(nova.x, nova.y - 54, '#FEF08A', 14, 210);
          addFloat(nova.x + 44, nova.y - 98, '⚡ UNFREEZE! GO!', '#67E8F9', 21);
        }
      }
      if (nova.tripleTimer > 0) nova.tripleTimer = Math.max(0, nova.tripleTimer - dt);
      if (nova.arcadeFireCd > 0) nova.arcadeFireCd = Math.max(0, nova.arcadeFireCd - dt);
      if (nova.arcadeSplitCd > 0) nova.arcadeSplitCd = Math.max(0, nova.arcadeSplitCd - dt);
      if (nova.climbSpinT > 0) nova.climbSpinT = Math.max(0, nova.climbSpinT - dt);

      if (vertClimb && !inArcadeBoss && !bossFight.active && !hoopSet && !ending.active) {
        if (nova.climbVaultT > 0) {
          nova.climbVaultT = Math.max(0, nova.climbVaultT - dt);
          nova.y = CLIMB_BASE_Y - Math.sin((1 - nova.climbVaultT / CLIMB_VAULT_DUR) * Math.PI) * 56;
          if (nova.climbVaultT === 0) { nova.y = CLIMB_BASE_Y; nova.state = 'run'; spawnParticles(nova.x, CLIMB_BASE_Y - 40, '#38BDF8', 12, 150); }
        } else {
          nova.state = 'run'; nova.y += (CLIMB_BASE_Y - nova.y) * Math.min(1, dt * 10); nova.vy = 0; nova.rot = 0;
          if (strideTick) particles.push({ x: nova.x + (curFrame === 0 ? 18 : -18), y: nova.y - 24, vx: (Math.random() - 0.5) * 40, vy: 85 + Math.random() * 50, r: 3, color: '#67E8F9', life: 0.24, maxLife: 0.24 });
        }
      } else if (nova.state === 'run' && !inArcadeBoss) {
        nova.y = DECK_Y; nova.vy = 0; nova.rot = 0;
        if (strideTick) {
          for (let d = 0; d < 3; d++) particles.push({ x: nova.x - 12 - Math.random() * 10, y: DECK_Y - 2, vx: -70 - Math.random() * 55, vy: -14 - Math.random() * 24, r: 2.5 + Math.random() * 2, color: '#BAE6FD', life: 0.24, maxLife: 0.24 });
        }
      }

      if (inArcadeBoss) updateNovaArcadeFlight(dt, vertClimb);
      else if ((hoopSet && !hoopSet.descending) || bossFight.active || (vertClimb && ending.active)) updateNovaRingOrVolleyFlight(dt, vertClimb);
      else if (!vertClimb && nova.state !== 'run') {
        nova.y += nova.vy * dt; nova.vy += 1280 * dt; nova.rot += nova.rotSpeed * dt;
        if (nova.state === 'jump') nova.rot = Math.max(-0.22, Math.min(0.22, nova.vy * 0.00028));
        else if (nova.state === 'landing') nova.rot *= Math.pow(0.02, dt);
        if (nova.state === 'flip' || nova.state === 'doubleflip') nova.afterimages.push({ x: nova.x, y: nova.y, rot: nova.rot, life: 0.18 });
        if (nova.y >= DECK_Y) { nova.y = DECK_Y; nova.vy = 0; nova.rot = 0; nova.rotSpeed = 0; nova.state = 'run'; spawnParticles(nova.x, DECK_Y, '#38BDF8', 16, 180); }
      }
      for (let i = nova.afterimages.length - 1; i >= 0; i--) {
        nova.afterimages[i].x -= scrollSpeed * dt * 0.6;
        nova.afterimages[i].life -= dt;
        if (nova.afterimages[i].life <= 0) nova.afterimages.splice(i, 1);
      }
    }

    function updateBossCloudsPhase(dt) {
      for (const blk of skyBlocks) {
        if (blk.done) continue;
        blk.bobPhase += dt * 3.2;
        blk.recoil = Math.max(0, blk.recoil - dt * 6);
        if (blk.plunging) {
          blk.y += 620 * dt;
          if (blk.y >= DECK_Y + 12) blk.done = true;
        } else {
          blk.x = blk.relX + Math.cos(blk.bobPhase * 0.7) * 14;
          blk.y = blk.relY + Math.sin(blk.bobPhase) * 16;
        }
      }
      bossFight.hazardCooldown -= dt;
      if (bossFight.hazardCooldown <= 0) {
        bossFight.hazardCooldown = 3.3;
        const lanes = [178, 316, 454];
        bossFight.hazards.push({ x: 1010, y: lanes[Math.floor(Math.random() * lanes.length)], vx: -285, r: 22 });
      }
      const ncy = nova.y - 54;
      for (let i = bossFight.hazards.length - 1; i >= 0; i--) {
        const hz = bossFight.hazards[i];
        hz.x += hz.vx * dt;
        if (Math.hypot(hz.x - nova.x, hz.y - ncy) < hz.r + 38) {
          bossFight.hazards.splice(i, 1);
          nova.shieldTimer = 0.45; nova.shieldFlash = 0.8;
          sfxWarn();
          spawnParticles(hz.x, hz.y, '#E879F9', 16, 200);
          addFloat(nova.x + 90, ncy - 30, 'Static Bump! Weave Up/Down!', '#F0ABFC', 19);
          continue;
        }
        if (hz.x < -60) bossFight.hazards.splice(i, 1);
      }
    }

    function resolveBossVolleyRingHit(orb, hitRingX, hitRingY, vertClimb) {
      const curIdx = bossFight.volleyIdx;
      const vSpec = BOSS_VOLLEYS[curIdx];
      if (!vSpec || bossFight.allVolleysSolved || !orb || orb.resolved) return;
      orb.resolved = true;
      const ok = orb.targetLane === vSpec.ans;
      const chosenVolleyOpt = vSpec.options[orb.targetLane];
      const vRes = recordProblemAttempt(volleyProblemMeta(curIdx, BOSS_VOLLEYS.length, vSpec, vSpec.options[vSpec.ans]), chosenVolleyOpt, ok);
      logGrade({ chapter: chapterNum, wave: WAVES.length + 1, bossStage: 1, volley: curIdx + 1, attemptNumber: vRes.tries, standardCode: vSpec.std, mode: vertClimb ? 'fast-vertical-boss-volley-60fps' : 'fast-boss-volley-60fps', prompt: vSpec.orbLabel, selected: chosenVolleyOpt, correct: ok });

      if (!ok) {
        bossFight.ringWrongIdx = orb.targetLane; bossFight.ringFlash = 0.8; bossFight.volleyOrb = null;
        sfxWarn();
        spawnParticles(hitRingX, hitRingY, '#FCA5A5', 22, 220);
        addFloat(vertClimb ? SKYSCRAPER_CX : 720, hitRingY + (vertClimb ? 42 : -24), `Aim for ${vSpec.orbLabel}! Serving Again!`, '#FDE68A', 22);
        reshuffleRingLanes(vSpec);
        scheduleGuardedTimeout(800, curIdx, () => {
          serveBossVolley();
        });
        return;
      }

      hqComms.cheerTimer = 1.25; bossFight.ringLitIdx = orb.targetLane; bossFight.ringFlash = 1.0; bossFight.volleyOrb = null;
      boss.mood = 'hit'; boss.timer = 1.4; shakeTime = 0.28; sfxLock();
      const vPts = awardLessonSolveOnce(vRes.rec, 'volley', vRes.firstTry);
      spawnParticles(hitRingX, hitRingY, '#FEF08A', 46, 360);
      spawnParticles(vertClimb ? SKYSCRAPER_CX : 1075, vertClimb ? 180 : 265, '#38BDF8', 32, 300);
      const newBeacons = Math.floor(((curIdx + 1) / BOSS_VOLLEYS.length) * 3);
      if (newBeacons > bossFight.beaconsLit) {
        bossFight.beaconsLit = newBeacons;
        addFloat(vertClimb ? SKYSCRAPER_CX : 1055, 145, `☀️ SUN-BEACON ${bossFight.beaconsLit}/3 LIT!`, '#FEF08A', 24);
      }
      addFloat(vertClimb ? hitRingX : 760, hitRingY + (vertClimb ? 42 : -34), `💥 VOLLEY ${curIdx + 1}/${BOSS_VOLLEYS.length} SMASH! +${vPts}`, '#FEF08A', 27);
      if (curIdx < BOSS_VOLLEYS.length - 1) {
        bossFight.volleyIdx = curIdx + 1;
        const nextIdx = bossFight.volleyIdx;
        scheduleGuardedTimeout(950, nextIdx, () => {
          serveBossVolley();
        });
      } else {
        bossFight.beaconsLit = 3;
        bossFight.allVolleysSolved = true;
        addFloat(W / 2, 240, '⚡ STORM BARRIER SHATTERED! CLEAR THE STATIC STORM CHARGE!', '#67E8F9', 26);
        scheduleGuardedTimeout(700, curIdx, () => {
          startArcadeBossBattle();
        });
      }
    }

    function updateBossVolleyPhase(dt, vertClimb) {
      nova.shieldTimer = 0.5;
      if (bossFight.ringFlash > 0) bossFight.ringFlash = Math.max(0, bossFight.ringFlash - dt * 2.2);
      const orb = bossFight.volleyOrb;
      if (!orb) return;
      const ringY = [178, 316, 454], vertRingY = 224, ncy = nova.y - 54;

      if (orb.state === 'incoming') {
        if (vertClimb) { orb.y += orb.vy * dt; orb.x += (nova.x - orb.x) * Math.min(1, dt * 6.5); }
        else { orb.x += orb.vx * dt; orb.y += (ncy - orb.y) * Math.min(1, dt * 6.5); }
        if (!(vertClimb ? (orb.y >= ncy - 68) : (orb.x <= nova.x + 74))) return;
        let bestLane = 0, bestDist = Infinity;
        const laneCenters = vertClimb ? VERT_RING_COLS_X : ringY;
        const refCoord = vertClimb ? nova.x : ncy;
        laneCenters.forEach((coord, idx) => { const d = Math.abs(refCoord - coord); if (d < bestDist) { bestDist = d; bestLane = idx; } });
        orb.state = 'returning'; orb.targetLane = bestLane;
        if (vertClimb) { orb.vy = -880; orb.vx = (VERT_RING_COLS_X[bestLane] - orb.x) * 2.4; }
        else { orb.vx = 1320; orb.vy = (ringY[bestLane] - orb.y) * 2.1; }
        nova.state = 'bossflip'; nova.rot = 0; nova.rotSpeed = Math.PI * 5; nova.shieldFlash = 1.0; nova.shieldShockR = 68;
        sfxDeflect();
        spawnParticles(orb.x, orb.y, '#FEF08A', 28, 300);
        addFloat(vertClimb ? nova.x : nova.x + 115, ncy - 44, '🛡️ FORCE-FIELD VOLLEY!', '#FEF08A', 24);
        return;
      }

      let hitRingX = 885, hitRingY = ringY[orb.targetLane], reached = false;
      if (vertClimb) {
        orb.y += orb.vy * dt; hitRingX = VERT_RING_COLS_X[orb.targetLane]; hitRingY = vertRingY;
        orb.x += (hitRingX - orb.x) * Math.min(1, dt * 14);
        reached = orb.y <= vertRingY;
      } else {
        orb.x += orb.vx * dt;
        orb.y += (hitRingY - orb.y) * Math.min(1, dt * 14);
        reached = orb.x >= 885;
      }
      if (reached) resolveBossVolleyRingHit(orb, hitRingX, hitRingY, vertClimb);
    }

    function updateArcadeBossMotionAndStars(dt, vertClimb, hpRatio, rageMult) {
      const moveRate = vertClimb ? 1.45 * (hpRatio < 0.35 ? 1.20 : hpRatio < 0.68 ? 1.10 : 1.0) : (1.55 + chapterNum * 0.2) * rageMult;
      bossFight.moveTimer += dt * moveRate;
      const targetBx = vertClimb ? SKYSCRAPER_CX + Math.sin(bossFight.moveTimer * 1.05) * 255 : 1030 + Math.cos(bossFight.moveTimer * 0.85) * 75;
      const targetBy = vertClimb ? 136 + Math.cos(bossFight.moveTimer * 1.6) * 26 : 325 + Math.sin(bossFight.moveTimer * 1.35) * 145;
      bossFight.bx += (targetBx - bossFight.bx) * Math.min(1, dt * 6);
      bossFight.by += (targetBy - bossFight.by) * Math.min(1, dt * 6);

      const spawnArcadeStarUpgrade = (spreadAcrossArena = false) => {
        bossFight.starSpawnCount = (bossFight.starSpawnCount || 0) + 1;
        const spawnVertX = spreadAcrossArena ? 335 + Math.random() * 610 : Math.max(335, Math.min(945, bossFight.bx + (Math.random() - 0.5) * 260));
        arcadePowerups.push(vertClimb
          ? { x: spawnVertX, y: bossFight.by + 45, vx: 0, vy: 95, bobPhase: Math.random() * Math.PI * 2, r: 22 }
          : { x: bossFight.bx - 60, y: 190 + Math.random() * 275, vx: -115, vy: 0, bobPhase: Math.random() * Math.PI * 2, r: 22 });
      };
      bossFight.starTimer -= dt;
      if (bossFight.starTimer <= 0) {
        bossFight.starTimer = 3.2;
        spawnArcadeStarUpgrade(((bossFight.starSpawnCount || 0) % 2 === 1));
      }
      const barThresholds = [0.80, 0.60, 0.40, 0.20];
      for (let tIdx = 0; tIdx < barThresholds.length; tIdx++) {
        const bit = 1 << tIdx;
        if (hpRatio <= barThresholds[tIdx] && ((bossFight.barStarsMask || 0) & bit) === 0) {
          bossFight.barStarsMask = (bossFight.barStarsMask || 0) | bit;
          spawnArcadeStarUpgrade(false);
        }
      }
    }

    function fireArcadeBossAttackPattern(vertClimb, hpRatio, rageMult) {
      const vertAtkRage = hpRatio < 0.35 ? 1.22 : hpRatio < 0.68 ? 1.10 : 1.0;
      bossFight.atkTimer = vertClimb ? Math.max(1.45, 1.95 / vertAtkRage) : Math.max(0.66, (1.18 - chapterNum * 0.09) / rageMult);
      const ncx = nova.x, ncy = nova.y - 54;
      const pat = bossFight.atkStep % (chapterNum >= 2 ? 4 : 3);
      bossFight.atkStep++;
      const spawnOx = vertClimb ? bossFight.bx : bossFight.bx - 68;
      const spawnOy = vertClimb ? bossFight.by + 58 : bossFight.by;

      if (pat === 0) {
        const ang = Math.atan2(ncy - spawnOy, ncx - spawnOx);
        const spd = vertClimb ? 210 : (340 + chapterNum * 28);
        arcadeHazards.push({ x: spawnOx, y: spawnOy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 21, kind: 'ring', bounce: false });
        if (hpRatio < (vertClimb ? 0.35 : 0.5)) {
          arcadeHazards.push({ x: spawnOx, y: spawnOy, vx: Math.cos(ang + 0.24) * (spd - 30), vy: Math.sin(ang + 0.24) * (spd - 30), r: 18, kind: 'orb', bounce: false });
        }
        playTone(320, 175, 0.12, 'sawtooth', 0.1);
        return;
      }
      if (pat === 1) {
        const baseAng = Math.atan2(ncy - spawnOy, ncx - spawnOx);
        const offsets = vertClimb ? (hpRatio < 0.35 ? [-0.50, -0.25, 0, 0.25, 0.50] : [-0.32, 0, 0.32]) : (hpRatio < 0.45 ? [-0.46, -0.23, 0, 0.23, 0.46] : [-0.30, 0, 0.30]);
        const spd = vertClimb ? 195 : (315 + chapterNum * 22);
        for (const off of offsets) arcadeHazards.push({ x: spawnOx, y: spawnOy, vx: Math.cos(baseAng + off) * spd, vy: Math.sin(baseAng + off) * spd, r: 16, kind: 'orb', bounce: false });
        playTone(420, 210, 0.14, 'square', 0.09);
        return;
      }
      if (pat === 2) {
        if (vertClimb) {
          const beamX = Math.max(320, Math.min(960, ncx));
          arcadeBeams.push({ vertical: true, x: beamX, w: 46, warnTimer: 1.15, maxWarn: 1.15, fireTimer: 0.38 });
          if (hpRatio < 0.35) arcadeBeams.push({ vertical: true, x: beamX > SKYSCRAPER_CX ? beamX - 220 : beamX + 220, w: 40, warnTimer: 1.15, maxWarn: 1.15, fireTimer: 0.38 });
        } else {
          const beamY = Math.max(155, Math.min(505, ncy));
          arcadeBeams.push({ vertical: false, y: beamY, h: 42, warnTimer: 0.85, maxWarn: 0.85, fireTimer: 0.40 });
          if (chapterNum === 3 && hpRatio < 0.5) arcadeBeams.push({ vertical: false, y: beamY > 330 ? beamY - 165 : beamY + 165, h: 38, warnTimer: 0.85, maxWarn: 0.85, fireTimer: 0.40 });
        }
        playTone(540, 760, 0.16, 'triangle', 0.1);
        return;
      }
      if (vertClimb) {
        for (const vxInit of [-145, 145]) arcadeHazards.push({ x: spawnOx, y: spawnOy, vx: vxInit, vy: 165 + Math.random() * 30, r: 17, kind: 'spark', wallBounce: true });
      } else {
        for (const vyInit of [-240, -90]) arcadeHazards.push({ x: bossFight.bx - 65, y: bossFight.by + 20, vx: -330 - Math.random() * 50, vy: vyInit, r: 17, kind: 'spark', bounce: true });
      }
      playTone(280, 480, 0.12, 'sawtooth', 0.1);
    }

    function updateArcadePlayerBolts(dt, vertClimb) {
      for (let i = arcadeBolts.length - 1; i >= 0; i--) {
        const b = arcadeBolts[i];
        b.x += b.vx * dt; b.y += b.vy * dt;
        const isSplitBolt = b.kind === 'split';
        const bossHitR = vertClimb ? (isSplitBolt ? 76 : 68) : (isSplitBolt ? 98 : 90);
        if (Math.hypot(b.x - bossFight.bx, b.y - bossFight.by) <= bossHitR) {
          arcadeBolts.splice(i, 1);
          const unitBarHp = bossFight.barHp || Math.round(bossFight.maxHp / 5);
          const prevBar = Math.ceil(bossFight.hp / unitBarHp);
          bossFight.hp = Math.max(0, Math.round((bossFight.hp - b.dmg) * 10) / 10);
          const nextBar = bossFight.hp > 0 ? Math.ceil(bossFight.hp / unitBarHp) : 0;
          bossFight.hitFlash = 1.0; bossFight.recoilX = isSplitBolt ? 22 : 14;
          boss.mood = 'hit'; boss.timer = isSplitBolt ? 0.36 : 0.25;
          arcadeActionPts += isSplitBolt ? 25 : 15;
          sfxBossHit();
          spawnParticles(b.x, b.y, b.color, isSplitBolt ? 22 : 10, isSplitBolt ? 310 : 240);
          if (isSplitBolt) {
            shakeTime = Math.max(shakeTime, 0.16);
            spawnParticles(b.x, b.y, '#FEF08A', 14, 260);
            addFloat(bossFight.bx - 78, b.y - 30, '⚡ SPLIT-BEAM! -1.5', '#F0ABFC', 20);
          }
          if (bossFight.hp > 0 && nextBar < prevBar) {
            shakeTime = 0.30;
            spawnParticles(bossFight.bx, bossFight.by, '#FEF08A', 34, 340);
            addFloat(bossFight.bx - 115, bossFight.by - 64, nextBar === 1 ? '💥 BAR 4 BROKEN — FINAL LIFE BAR (×1)!' : `💥 LIFE BAR BROKEN — ×${nextBar} BARS LEFT!`, '#FEF08A', 24);
          }
          if (bossFight.hp <= 0) {
            bossFight.hp = 0; bossFight.subPhase = 'boss-ko'; bossFight.koTimer = 1.45; bossFight.koPopTimer = 0;
            arcadeHazards = []; arcadeBeams = []; arcadePowerups = []; arcadeBolts = [];
            bossFight.koRewardGranted = true;
            if (!chapterKoRewarded.has(chapterNum)) { chapterKoRewarded.add(chapterNum); score += 1000; }
            hqComms.cheerTimer = 2.6; shakeTime = 0.55; sfxBossKo();
            spawnParticles(bossFight.bx, bossFight.by, '#FEF08A', 60, 440);
            spawnParticles(bossFight.bx, bossFight.by, '#38BDF8', 45, 360);
            addFloat(bossFight.bx - 120, bossFight.by - 70, '🌈 STORM CHARGE CLEARED — SUNNY SKY!! +1,000!', '#FEF08A', 30);
            logGrade({ chapter: chapterNum, lessonCode: CHAPTER_META[chapterNum].lessonCode, wave: WAVES.length + 1, mode: 'pure-arcade-boss-60fps', task: 'arcade-boss-ko', bossMaxHp: bossFight.maxHp, correct: true });
            break;
          }
          continue;
        }
        if (b.x > W + 60 || b.y < 30 || b.y > H - 30) arcadeBolts.splice(i, 1);
      }
    }

    function applyNovaArcadeDamageHit(hx, hy, vertClimb) {
      if (nova.invuln > 0 || nova.arcadeFreezeTimer > 0 || bossFight.subPhase !== 'arcade') return false;
      nova.arcadeShields -= 1;
      if (nova.arcadeShields <= 0) {
        spawnParticles(hx, hy, '#67E8F9', 24, 270);
        startArcadeBossBattle(true);
        return true;
      }
      nova.arcadeFreezeTimer = 1.0; nova.invuln = 1.45; arcadeMouseActive = false;
      nova.muzzleFlash = 0; nova.shieldTimer = 0; nova.shieldFlash = 0; shakeTime = 0.24;
      sfxWarn();
      playTone(880, 250, 0.22, 'triangle', 0.13);
      spawnParticles(hx, hy, '#67E8F9', 24, 270);
      spawnParticles(nova.x, nova.y - 54, '#ECFEFF', 16, 210);
      addFloat(vertClimb ? nova.x : nova.x + 85, nova.y - 92, `❄️ FROZEN 1s! (${nova.arcadeShields}/${MAX_ARCADE_SHIELDS} SHIELDS)`, '#67E8F9', 21);
      return false;
    }

    function updateArcadeEnemyHazardsAndPowerups(dt, vertClimb) {
      const ncx = nova.x, ncy = nova.y - 54;
      for (let i = arcadePowerups.length - 1; i >= 0; i--) {
        const p = arcadePowerups[i];
        if (!p) continue;
        p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.bobPhase += dt * 3.0;
        const px = vertClimb ? p.x + Math.sin(p.bobPhase) * 18 : p.x;
        const py = vertClimb ? p.y : p.y + Math.sin(p.bobPhase) * 16;
        if (Math.hypot(px - ncx, py - ncy) <= p.r + 44) {
          arcadePowerups.splice(i, 1);
          nova.tripleTimer = 6.5; nova.auraTimer = 6.5;
          nova.arcadeShields = Math.min(MAX_ARCADE_SHIELDS, nova.arcadeShields + 1);
          arcadeActionPts += 150; sfxPowerup();
          spawnParticles(px, py, '#FEF08A', 32, 300);
          addFloat(vertClimb ? ncx : ncx + 95, ncy - 50, '🌟 TRIPLE STAR-BLASTER! +150', '#FEF08A', 25);
          continue;
        }
        if (p.x < -60 || p.y > H + 60) arcadePowerups.splice(i, 1);
      }

      let resetTriggered = false;
      for (let i = arcadeHazards.length - 1; i >= 0; i--) {
        const hz = arcadeHazards[i];
        if (!hz) continue;
        hz.x += hz.vx * dt; hz.y += hz.vy * dt;
        if (hz.wallBounce && hz.x <= SKYSCRAPER_L + 28 && hz.vx < 0) {
          hz.x = SKYSCRAPER_L + 28; hz.vx = Math.abs(hz.vx); spawnParticles(hz.x, hz.y, '#FDE047', 6, 120);
        } else if (hz.wallBounce && hz.x >= SKYSCRAPER_R - 28 && hz.vx > 0) {
          hz.x = SKYSCRAPER_R - 28; hz.vx = -Math.abs(hz.vx); spawnParticles(hz.x, hz.y, '#FDE047', 6, 120);
        } else if (hz.bounce) {
          hz.vy += 680 * dt;
          if (hz.y >= DECK_Y - 18 && hz.vy > 0) { hz.y = DECK_Y - 18; hz.vy = -Math.abs(hz.vy) * 0.82; spawnParticles(hz.x, hz.y, '#FDE047', 6, 120); }
        }
        if (Math.hypot(hz.x - ncx, hz.y - ncy) <= hz.r + 30) {
          arcadeHazards.splice(i, 1);
          if (applyNovaArcadeDamageHit(hz.x, hz.y, vertClimb)) { resetTriggered = true; break; }
          continue;
        }
        if (hz.x < -70 || hz.x > W + 80 || hz.y < 20 || hz.y > H + 40) arcadeHazards.splice(i, 1);
      }
      if (resetTriggered) return;

      for (let i = arcadeBeams.length - 1; i >= 0; i--) {
        const bm = arcadeBeams[i];
        if (!bm) continue;
        if (bm.warnTimer > 0) {
          bm.warnTimer -= dt;
          if (bm.warnTimer <= 0) { playTone(190, 95, 0.24, 'sawtooth', 0.16); shakeTime = Math.max(shakeTime, 0.16); }
          continue;
        }
        bm.fireTimer -= dt;
        const hitVert = bm.vertical && ncy > bossFight.by + 30 && Math.abs(ncx - bm.x) <= bm.w * 0.5 + 22;
        const hitHoriz = !bm.vertical && ncx < bossFight.bx - 40 && Math.abs(ncy - bm.y) <= bm.h * 0.5 + 22;
        if ((hitVert && applyNovaArcadeDamageHit(bm.x, ncy, vertClimb)) || (hitHoriz && applyNovaArcadeDamageHit(ncx, bm.y, vertClimb))) break;
        if (bm.fireTimer <= 0) arcadeBeams.splice(i, 1);
      }
    }

    function updateBossFightSimulation(dt, vertClimb) {
      if (!bossFight.active) return;
      if (bossFight.subPhase === 'clouds') { updateBossCloudsPhase(dt); return; }
      if (bossFight.subPhase === 'volley') { updateBossVolleyPhase(dt, vertClimb); return; }
      if (bossFight.subPhase === 'arcade') {
        const hpRatio = bossFight.hp / Math.max(1, bossFight.maxHp);
        const rageMult = hpRatio < 0.35 ? 1.48 : hpRatio < 0.68 ? 1.22 : 1.0;
        bossFight.displayHp += (bossFight.hp - bossFight.displayHp) * Math.min(1, dt * 5.2);
        if (bossFight.hitFlash > 0) bossFight.hitFlash = Math.max(0, bossFight.hitFlash - dt * 6.5);
        if (bossFight.recoilX > 0) bossFight.recoilX = Math.max(0, bossFight.recoilX - dt * 55);
        updateArcadeBossMotionAndStars(dt, vertClimb, hpRatio, rageMult);
        bossFight.atkTimer -= dt;
        if (bossFight.atkTimer <= 0) fireArcadeBossAttackPattern(vertClimb, hpRatio, rageMult);
        updateArcadePlayerBolts(dt, vertClimb);
        if (bossFight.subPhase === 'arcade') updateArcadeEnemyHazardsAndPowerups(dt, vertClimb);
        return;
      }
      if (bossFight.subPhase === 'boss-ko') {
        bossFight.displayHp = 0;
        bossFight.hitFlash = Math.abs(Math.sin(worldClock * 28));
        bossFight.koTimer -= dt;
        bossFight.koPopTimer -= dt;
        if (bossFight.koPopTimer <= 0) {
          bossFight.koPopTimer = 0.13;
          const ex = bossFight.bx + (Math.random() - 0.5) * 150, ey = bossFight.by + (Math.random() - 0.5) * 150;
          spawnParticles(ex, ey, '#FEF08A', 24, 320);
          spawnParticles(ex, ey, '#38BDF8', 18, 260);
          spawnParticles(ex, ey, '#F472B6', 14, 220);
          playTone(220 + Math.random() * 340, 90, 0.11, 'triangle', 0.12);
        }
        if (bossFight.koTimer <= 0) startGrandEnding();
      }
    }

    function updateGrandEndingLoop(dt, vertClimb) {
      if (!ending.active) return;
      ending.timer += dt;
      if (ending.rainbowR < 1800) ending.rainbowR += 980 * dt;
      if (vertClimb) ending.archY += scrollSpeed * dt;
      else ending.archX -= scrollSpeed * dt;
      const passedNow = vertClimb ? (ending.archY >= nova.y - 54) : (ending.archX <= nova.x);
      if (!ending.archPassed && passedNow) {
        ending.archPassed = true; ending.postArchTimer = 0;
        sfxFlip(); sfxLock();
        if (vertClimb) nova.climbSpinT = 0.85;
        else { nova.state = 'doubleflip'; nova.vy = -620; nova.rot = 0; nova.rotSpeed = Math.PI * 4.2; }
        spawnParticles(nova.x, nova.y - 60, '#FDE047', 52, 360);
        floatTexts.push({ x: W / 2, y: 250, vy: -38, text: '🏆 CHAMPION FINISH! 🏆', color: '#FEF08A', size: 38, life: 1.75, maxLife: 1.75 });
      } else if (ending.archPassed) {
        ending.postArchTimer = (ending.postArchTimer || 0) + dt;
        if (!ending.reportOpened && ending.postArchTimer >= 1.8) { ending.reportOpened = true; openReportCard(); }
      }
      if (Math.random() < 0.55) {
        const cols = ['#FDE047', '#38BDF8', '#4ADE80', '#F472B6', '#FB923C'];
        particles.push({ x: Math.random() * W, y: -10, vx: -60 + (Math.random() - 0.5) * 90, vy: 80 + Math.random() * 110, r: 4 + Math.random() * 4, color: cols[Math.floor(Math.random() * cols.length)], life: 2.2, maxLife: 2.2 });
      }
    }

    function updateChasmBlocksAndDroppingParts(dt, vertClimb) {
      if (chasm && vertClimb) {
        chasm.y += scrollSpeed * dt;
        if (!chasm.locked && chasm.y >= CH3_HOLD_Y) { chasm.y = CH3_HOLD_Y; chasm.scrollHeld = true; }
        const floorDrawY = Math.max(48, chasm.y);
        for (const blk of skyBlocks) {
          if (blk.done) continue;
          blk.bobPhase += dt * 3.4; blk.recoil = Math.max(0, blk.recoil - dt * 6); blk.x = blk.relX;
          if (blk.plunging) { blk.y -= 620 * dt; if (blk.y <= floorDrawY + 18) blk.done = true; }
          else blk.y = Math.max(152, Math.min(372, floorDrawY + 110 + blk.relY)) + Math.sin(blk.bobPhase) * 6;
        }
      } else if (chasm) {
        chasm.x -= scrollSpeed * dt;
        const minHoldX = chapterNum === 2 ? CH2_HOLD_X : CH1_HOLD_X;
        if (!chasm.locked && chasm.x <= minHoldX) { chasm.x = minHoldX; chasm.scrollHeld = true; }
        const nBlk = skyBlocks.length, stepX = nBlk <= 1 ? 0 : Math.min(165, 480 / (nBlk - 1)), spanW = (nBlk - 1) * stepX;
        const runnerGroupX = chapterNum === 2 ? Math.max(150, Math.min(720, chasm.x + (chasm.w - spanW) * 0.5)) : Math.max(135, Math.min(390, Math.max(135, chasm.x - spanW - 65)));
        const fixedGroupX = Math.max(CH1_HOLD_X, Math.min(650, chasm.x));
        for (let i = 0; i < nBlk; i++) {
          const blk = skyBlocks[i];
          if (blk.done) continue;
          blk.bobPhase += dt * 3.4; blk.recoil = Math.max(0, blk.recoil - dt * 6);
          blk.x = isRunnerControlUnlocked() ? (nBlk === 1 ? runnerGroupX + 180 : runnerGroupX + i * stepX) : (fixedGroupX + blk.relX);
          if (blk.plunging) { blk.y += 620 * dt; if (blk.y >= DECK_Y + 12) blk.done = true; }
          else blk.y = DECK_Y + blk.relY + Math.sin(blk.bobPhase) * 7;
        }
      }

      for (let i = droppingParts.length - 1; i >= 0; i--) {
        const dp = droppingParts[i];
        if (chasm) dp.x += (chasm.x + dp.destXOffset - dp.x) * Math.min(1, dt * 10);
        else if (bossFight.active) dp.x += (680 - dp.x) * Math.min(1, dt * 7);
        if (vertClimb && chasm) {
          const destY = Math.max(60, chasm.y + 24);
          dp.y += dp.vy * dt; dp.vy -= 920 * dt;
          if (dp.y <= destY) {
            droppingParts.splice(i, 1);
            if (!chasm.resolved) { chasm.counts[dp.key] += 1; historyStack.push({ key: dp.key, blockRef: dp.sourceBlock, step: dp.kind }); arcadeActionPts += 10; spawnParticles(dp.x, destY, '#60A5FA', 9, 130); checkBridgeComplete(); }
          }
          continue;
        }
        dp.y += dp.vy * dt; dp.vy += 1250 * dt;
        if (dp.y < DECK_Y + 18) continue;
        droppingParts.splice(i, 1);
        if (chasm && !chasm.resolved) {
          chasm.counts[dp.key] += 1; historyStack.push({ key: dp.key, blockRef: dp.sourceBlock, step: dp.kind }); arcadeActionPts += 10; spawnParticles(dp.x, DECK_Y + 14, '#60A5FA', 9, 130); checkBridgeComplete();
        } else if (bossFight.active && bossFight.subPhase === 'clouds') {
          bossFight.counts[dp.key] += 1; historyStack.push({ key: dp.key, blockRef: dp.sourceBlock, step: dp.kind }); arcadeActionPts += 15; spawnParticles(dp.x, DECK_Y + 12, '#FDE047', 12, 160); checkBossCloudsComplete();
        }
      }
    }

    function updateStaticFreezeBolts(dt, vertClimb) {
      if (!isRunnerControlUnlocked() || bossFight.active || hoopSet || ending.active || !chasm || chasm.locked) {
        if (staticGroundBolts.length > 0 || staticChargeTimer > 0) { staticGroundBolts = []; staticChargeTimer = 0; }
        return;
      }
      if (!chasm.resolved && staticChargeTimer > 0) {
        staticChargeTimer -= dt;
        if (staticChargeTimer <= 0) {
          staticChargeTimer = 0;
          playTone(540, 260, 0.18, 'sawtooth', 0.13);
          spawnParticles(boss.x - 28, boss.y + 22, '#FEF08A', 18, 200);
          if (vertClimb) {
            const boltLaneX = Math.max(370, Math.min(910, nova.x));
            electricArcs.push({ x1: 1126, y1: 156, targetBlk: { x: boltLaneX, y: 68 }, life: 0.30, maxLife: 0.30, color: '#FEF08A' });
            staticGroundBolts.push({ x: boltLaneX, y: 68, vx: 0, vy: 108, halfW: 78, r: 22, vert: true, hurdled: false });
          } else {
            electricArcs.push({ x1: boss.x - 28, y1: boss.y + 22, targetBlk: { x: 1210, y: DECK_Y - 30 }, life: 0.30, maxLife: 0.30, color: '#FEF08A' });
            staticGroundBolts.push({ x: 1225, y: DECK_Y - 30, vx: -205, vy: 0, r: 22, vert: false, hurdled: false });
          }
        }
      } else if (!chasm.resolved && staticGroundBolts.length === 0) {
        staticBoltCd -= dt;
        if (staticBoltCd <= 0) { staticBoltCd = vertClimb ? 5.8 : 5.6; staticChargeTimer = 0.85; playTone(360, 720, 0.16, 'triangle', 0.11); }
      }

      for (let i = staticGroundBolts.length - 1; i >= 0; i--) {
        const sb = staticGroundBolts[i];
        sb.x += (sb.vx || 0) * dt; sb.y += (sb.vy || 0) * dt;
        if (Math.random() < 0.75) {
          particles.push({ x: sb.x + (sb.vert ? (Math.random() - 0.5) * 44 : 16), y: sb.y + (sb.vert ? -14 : (Math.random() - 0.5) * 18), vx: sb.vert ? (Math.random() - 0.5) * 35 : (55 + Math.random() * 55), vy: sb.vert ? -(55 + Math.random() * 55) : ((Math.random() - 0.5) * 35), r: 3.4, color: Math.random() < 0.55 ? '#FEF08A' : '#67E8F9', life: 0.26, maxLife: 0.26 });
        }
        if (sb.vert) {
          const climbBodyY = CLIMB_BASE_Y - 54;
          const vaultArc = nova.climbVaultT > 0 ? Math.sin((1 - nova.climbVaultT / CLIMB_VAULT_DUR) * Math.PI) : 0;
          if (Math.abs(sb.y - climbBodyY) <= 24) {
            if (vaultArc >= 0.22) sb.vaultedOver = true;
            else if (nova.freezeImmune <= 0 && Math.abs(sb.x - nova.x) <= (sb.halfW || 86)) { staticGroundBolts.splice(i, 1); triggerStaticFreeze(); break; }
          }
          if (!sb.hurdled && sb.y > climbBodyY + 26) {
            sb.hurdled = true;
            if (sb.vaultedOver || vaultArc >= 0.16) { arcadeActionPts += 40; playTone(660, 1120, 0.10, 'triangle', 0.11); spawnParticles(nova.x, climbBodyY - 12, '#FEF08A', 12, 160); addFloat(nova.x, climbBodyY - 64, '⚡ WALL-VAULTED! +40 STUNT', '#FEF08A', 21); }
          }
          if (sb.y > H + 70) staticGroundBolts.splice(i, 1);
          continue;
        }
        if (nova.freezeImmune <= 0 && Math.abs(sb.x - nova.x) <= 24 && nova.y > DECK_Y - 44) { staticGroundBolts.splice(i, 1); triggerStaticFreeze(); break; }
        if (!sb.hurdled && sb.x < nova.x - 32) {
          sb.hurdled = true;
          if (nova.y <= DECK_Y - 26) { arcadeActionPts += 40; playTone(660, 1120, 0.10, 'triangle', 0.11); spawnParticles(nova.x, DECK_Y - 22, '#FEF08A', 12, 160); addFloat(nova.x, nova.y - 78, '⚡ BOLT HURDLED! +40 STUNT', '#FEF08A', 21); }
        }
        if (sb.x < -70) staticGroundBolts.splice(i, 1);
      }
    }

    function updateChasmCrossingAndQueue(vertClimb) {
      const reachedLocked = chasm && chasm.locked && (vertClimb ? chasm.y >= 370 : chasm.x <= nova.x + 26);
      const reachedUnbuilt = chasm && !chasm.locked && ((!isRunnerControlUnlocked() && chasm.x <= nova.x + 26) || (chapterNum === 2 && chasm.x <= 125) || (vertClimb && chasm.y >= 468));
      if (chasm && !chasm.resolved && (reachedLocked || reachedUnbuilt)) {
        chasm.resolved = true;
        const w = WAVES[waveIdx], c = chasm.counts, total = c.h * 100 + c.t * 10 + c.o;
        if (!chasm.locked && total === w.target && c.h <= w.caps.h && c.t <= w.caps.t && c.o <= w.caps.o) {
          chasm.locked = true;
          if (!chasm.attemptLogged) { chasm.attemptLogged = true; chasm.solvedFirstTry = recordProblemAttempt(bridgeProblemMeta(w), `${total} (${formatCountsWords(c)})`, true).firstTry; }
        }
        if (chasm.locked) {
          launchVictoryTrick(chasm.solvedFirstTry !== false);
        } else {
          chasm.failed = true; streak = 0; shields = shields > 1 ? shields - 1 : 3;
          if (chasm.dripScore) chasm.dripScore = 0;
          let triesNow = 1;
          if (!(chasm.resetAtZero && total === 0)) {
            const chosenTxt = total === 0 ? '0 (No clouds cleared)' : `${total} (${formatCountsWords(c)})`;
            triesNow = recordProblemAttempt(bridgeProblemMeta(w), chosenTxt, false).tries;
          }
          logGrade({ wave: w.wave, standardCode: w.std, mode: vertClimb ? 'fast-vertical-climb-60fps' : 'fast-sidescroll-countdown-60fps', task: vertClimb ? 'skyscraper-floor-unlock' : 'countdown-bridge-build', attemptNumber: triesNow, blocks: { hundreds: c.h, tens: c.t, ones: c.o }, evaluatedValue: total, targetValue: w.target, correct: false });
          sfxWarn(); shakeTime = 0.24;
          if (!vertClimb) { nova.state = 'hoverjet'; nova.vy = -450; }
          const failMsg = vertClimb ? `🧗 Grapple-Save! Charged ${total} (Need ${w.target}) — Climb This Floor Again!`
            : chapterNum === 2 ? `🌪️ Whirlwind Gust! Shield at ${total} (Need ${w.target}) — Protect This Skyline!`
              : `Jet-Save! Built ${total} (Need ${w.target}) — Let's Try That Span Again!`;
          addFloat(vertClimb ? SKYSCRAPER_CX : nova.x + 210, DECK_Y - 105, failMsg, '#FCA5A5', 22);
        }
      }

      if (chasm && (vertClimb ? chasm.y > H + 70 : chasm.x + chasm.w < -60)) {
        const wasLocked = chasm.locked, w = WAVES[waveIdx];
        chasm = null; skyBlocks = [];
        if (!wasLocked) spawnWaveChasm(waveIdx, 1060);
        else if (w.hoopList && w.hoopList.length > 0) hoopSet = createWaveHoopSet(0, w.hoopList[0], w.hoopList.length, 1260);
        else advanceNextWave();
      }
    }

    function evaluateHoopSetPass(vertClimb, laneY, novaCenterY, rNum, rTot) {
      hoopSet.passed = true;
      let picked = 0, best = Infinity;
      const coords = vertClimb ? VERT_RING_COLS_X : laneY;
      const refVal = vertClimb ? nova.x : novaCenterY;
      coords.forEach((coord, idx) => { const d = Math.abs(refVal - coord); if (d < best) { best = d; picked = idx; } });

      const ok = picked === hoopSet.ans;
      const chosenRingOpt = hoopSet.options[picked], correctRingOpt = hoopSet.options[hoopSet.ans];
      const stdNow = bossFight.active ? BOSS_PHASES[bossFight.phaseNum - 1].std : WAVES[waveIdx].std;
      let ringTries = 1, ringFirstTry = ok, rRec = null;
      if (!bossFight.active) {
        const rRes = recordProblemAttempt(ringProblemMeta(WAVES[waveIdx], rNum, rTot, hoopSet, correctRingOpt), chosenRingOpt, ok);
        ringTries = rRes.tries; ringFirstTry = rRes.firstTry; rRec = rRes.rec;
      }
      logGrade({ wave: bossFight.active ? 11 : WAVES[waveIdx].wave, standardCode: stdNow, mode: vertClimb ? 'fast-vertical-climb-60fps' : 'fast-sidescroll-countdown-60fps', task: 'golden-ring-form-check', ringIndex: rNum, ringTotal: rTot, attemptNumber: ringTries, selected: chosenRingOpt, correct: ok });

      const fxRingX = vertClimb ? VERT_RING_COLS_X[picked] : hoopSet.x, fxRingY = vertClimb ? hoopSet.y : laneY[picked];
      if (ok) {
        hoopSet.solved = true; hqComms.cheerTimer = 1.45; hoopSet.litIdx = picked; hoopSet.shockR = 48; nova.auraTimer = 1.65; sfxLock();
        const rPts = bossFight.active ? (150 + (++streak) * 15) : awardLessonSolveOnce(rRec, 'ring', ringFirstTry);
        if (bossFight.active) { bestStreak = Math.max(bestStreak, streak); score += rPts; }
        spawnParticles(fxRingX, fxRingY, '#FEF08A', 42, 340);
        spawnParticles(fxRingX, fxRingY, '#F59E0B', 24, 240);
        addFloat(vertClimb ? fxRingX : nova.x + 175, fxRingY - 24, `✨ GOLDEN RING ${rNum}/${rTot} LIT UP! +${rPts}`, '#FEF08A', 26);
        triggerForceFieldBolt();
      } else {
        hoopSet.wrongIdx = picked; hoopSet.litIdx = -1; sfxWarn();
        spawnParticles(fxRingX, fxRingY, '#FCA5A5', 18, 210);
        addFloat(vertClimb ? SKYSCRAPER_CX : nova.x + 195, fxRingY - 20, `Try Ring ${rNum}/${rTot} Again! Lanes Reshuffling!`, '#FDE68A', 22);
      }
    }

    function updateHoopSetSimulation(dt, vertClimb) {
      if (!hoopSet) return;
      if (vertClimb) hoopSet.y += scrollSpeed * dt;
      else hoopSet.x -= scrollSpeed * dt;
      if (hoopSet.litIdx !== -1) { hoopSet.glowPulse += dt * 5; hoopSet.shockR += 520 * dt; }

      const laneY = [178, 316, 454], novaCenterY = nova.y - 54;
      const rNum = (hoopSet.ringIdx ?? 0) + 1, rTot = hoopSet.ringTotal ?? 1;
      const isFinalRing = bossFight.active || rNum >= rTot;
      if (!hoopSet.passed && (vertClimb ? (hoopSet.y >= novaCenterY - 6) : (hoopSet.x <= nova.x + 8))) {
        evaluateHoopSetPass(vertClimb, laneY, novaCenterY, rNum, rTot);
      }

      if (!vertClimb && hoopSet.solved) {
        if (!bossFight.active && isFinalRing && !hoopSet.descending && hoopSet.x < nova.x - 75) {
          hoopSet.descending = true; nova.state = 'flip'; nova.vy = -340; nova.rot = 0; nova.rotSpeed = Math.PI * 2.5;
        } else if (!bossFight.active && !isFinalRing && !hoopSet.spun && hoopSet.x < nova.x - 45) {
          hoopSet.spun = true; nova.state = 'bossflip'; nova.rot = 0; nova.rotSpeed = Math.PI * 4.5;
        } else if (bossFight.active && !hoopSet.descending && hoopSet.x < nova.x - 45) {
          hoopSet.descending = true; nova.state = 'bossflip'; nova.rot = 0; nova.rotSpeed = Math.PI * 4.5;
        }
      } else if (vertClimb && hoopSet.solved && !hoopSet.spun && hoopSet.y > novaCenterY + 36) {
        hoopSet.spun = true; nova.climbSpinT = 0.55;
      }

      if (!(vertClimb ? (hoopSet.y > H + 115) : (hoopSet.x < -170))) return;
      if (!hoopSet.solved) {
        reshuffleRingLanes(hoopSet);
        hoopSet.x = vertClimb ? SKYSCRAPER_CX : W + 150; hoopSet.y = -95;
        hoopSet.passed = false; hoopSet.litIdx = -1; hoopSet.wrongIdx = -1; hoopSet.glowPulse = 0; hoopSet.shockR = 0;
        return;
      }
      if (!bossFight.active && !isFinalRing) {
        const nextIdx = (hoopSet.ringIdx ?? 0) + 1;
        hoopSet = createWaveHoopSet(nextIdx, WAVES[waveIdx].hoopList[nextIdx], rTot, W + 135);
        return;
      }
      hoopSet = null;
      if (bossFight.active) {
        bossFight.beaconsLit += 1; boss.mood = 'hit'; boss.timer = 1.5; shakeTime = 0.25;
        addFloat(W / 2, 165, `☀️ SUN-BEACON ${bossFight.beaconsLit}/3 IGNITED!`, '#FEF08A', 28);
        loadBossPhase(bossFight.phaseNum + 1);
        return;
      }
      if (vertClimb) { nova.state = 'run'; nova.y = CLIMB_BASE_Y; }
      else if (nova.y < DECK_Y) nova.state = 'landing';
      else { nova.y = DECK_Y; nova.state = 'run'; }
      advanceNextWave();
    }

    function updateShieldDeflectAndFx(dt) {
      if (nova.shieldTimer > 0) nova.shieldTimer = Math.max(0, nova.shieldTimer - dt);
      if (nova.shieldFlash > 0) nova.shieldFlash = Math.max(0, nova.shieldFlash - dt * 2.8);
      if (nova.shieldShockR > 0) { nova.shieldShockR += 460 * dt; if (nova.shieldShockR > 210) nova.shieldShockR = 0; }

      const ncx = nova.x, ncy = nova.y - 54, shieldR = 68;
      for (let i = bossShots.length - 1; i >= 0; i--) {
        const bs = bossShots[i];
        bs.trail.push({ x: bs.x, y: bs.y, life: 0.16 });
        for (let t = bs.trail.length - 1; t >= 0; t--) { bs.trail[t].life -= dt; if (bs.trail[t].life <= 0) bs.trail.splice(t, 1); }
        if (!bs.deflected) {
          const dx = ncx - bs.x, dy = ncy - bs.y, dist = Math.hypot(dx, dy) || 1;
          bs.vx = (dx / dist) * bs.speed; bs.vy = (dy / dist) * bs.speed;
          bs.x += bs.vx * dt; bs.y += bs.vy * dt;
          if (Math.hypot(bs.x - ncx, bs.y - ncy) <= shieldR + 8) {
            bs.deflected = true;
            const hitAng = Math.atan2(bs.y - ncy, bs.x - ncx);
            nova.shieldHitAngle = hitAng; nova.shieldFlash = 1.0; nova.shieldTimer = Math.max(nova.shieldTimer || 0, 0.55); nova.shieldShockR = shieldR;
            boss.mood = 'hit'; boss.timer = 1.2;
            bs.x = ncx + Math.cos(hitAng) * shieldR; bs.y = ncy + Math.sin(hitAng) * shieldR;
            bs.vx = 720; bs.vy = -880;
            sfxDeflect(); arcadeActionPts += 50;
            spawnParticles(bs.x, bs.y, '#38BDF8', 24, 320); spawnParticles(bs.x, bs.y, '#FEF08A', 18, 260);
            addFloat(bs.x + 75, bs.y - 28, '🛡️ SHIELD DEFLECT! +50 STUNT', '#67E8F9', 23);
          }
        } else {
          bs.x += bs.vx * dt; bs.y += bs.vy * dt; bs.skyLife -= dt;
          if (bs.skyLife <= 0 || bs.y < 36) {
            spawnParticles(bs.x, Math.max(48, bs.y), '#FDE047', 26, 260);
            spawnParticles(bs.x, Math.max(48, bs.y), '#38BDF8', 18, 200);
            bossShots.splice(i, 1);
          }
        }
      }

      for (let i = laserShots.length - 1; i >= 0; i--) { laserShots[i].life -= dt; if (laserShots[i].life <= 0) laserShots.splice(i, 1); }
      for (let i = megaSplitBeams.length - 1; i >= 0; i--) {
        const mb = megaSplitBeams[i];
        mb.life -= dt; mb.shockR += 390 * dt;
        if (mb.targetBlk) { if (!mb.straightUp) mb.x2 = mb.targetBlk.x; mb.y2 = mb.targetBlk.y; }
        if (mb.life <= 0) megaSplitBeams.splice(i, 1);
      }
      for (let i = electricArcs.length - 1; i >= 0; i--) { electricArcs[i].life -= dt; if (electricArcs[i].life <= 0) electricArcs.splice(i, 1); }
      for (let i = electricRings.length - 1; i >= 0; i--) { electricRings[i].r += 240 * dt; electricRings[i].life -= dt; if (electricRings[i].life <= 0) electricRings.splice(i, 1); }
      updateBasicParticlesAndHq(dt);
    }

    function update(dt) {
      worldClock += dt;
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (autoResetNotice.timer > 0) autoResetNotice.timer = Math.max(0, autoResetNotice.timer - dt);
      if (boss.timer > 0) { boss.timer -= dt; if (boss.timer <= 0) boss.mood = 'idle'; }
      if (titleScreenOpen || calmMode || (reportCardOpen && !ending.active)) return;
      if (nova.freezeImmune > 0) nova.freezeImmune = Math.max(0, nova.freezeImmune - dt);

      if (freezeState.active) {
        if (freezeState.graceTimer > 0) freezeState.graceTimer = Math.max(0, freezeState.graceTimer - dt);
        updateBasicParticlesAndHq(dt);
        return;
      }

      const inArcadeBoss = bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko');
      if (pointerDown && !inArcadeBoss) {
        holdFireCooldown -= dt;
        if (holdFireCooldown <= 0) { holdFireCooldown = 0.13; triggerPointAction(pointerPt, true); }
      }

      const vertClimb = isVerticalClimb();
      updateScrollAndSpeedLines(dt, vertClimb, inArcadeBoss);
      const runnerMoveX = updateRunnerHorizontalInput(dt, vertClimb, inArcadeBoss);
      if (nova.runnerFireCd > 0) nova.runnerFireCd = Math.max(0, nova.runnerFireCd - dt);
      if (!inArcadeBoss && !bossFight.active && !hoopSet && !ending.active && (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) && nova.runnerFireCd <= 0) {
        nova.runnerFireCd = 0.125;
        shootAimedSkyBlock();
      }

      updateNovaTimersAndMotion(dt, vertClimb, inArcadeBoss, runnerMoveX);
      updateBossFightSimulation(dt, vertClimb);
      updateGrandEndingLoop(dt, vertClimb);
      updateChasmBlocksAndDroppingParts(dt, vertClimb);
      updateStaticFreezeBolts(dt, vertClimb);
      updateChasmCrossingAndQueue(vertClimb);
      updateHoopSetSimulation(dt, vertClimb);
      updateShieldDeflectAndFx(dt);
    }

    function reshuffleRingLanes(ringObj) {
      if (!ringObj || !Array.isArray(ringObj.options) || ringObj.options.length !== 3) return;
      const correctVal = ringObj.options[ringObj.ans];
      const perms = [
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0]
      ];
      const pick = perms[Math.floor(Math.random() * perms.length)];
      ringObj.options = pick.map((idx) => ringObj.options[idx]);
      ringObj.ans = ringObj.options.indexOf(correctVal);
    }

    function advanceNextWave() {
      if (waveIdx === WAVES.length - 1) {
        startBossFight();
      } else {
        spawnWaveChasm(waveIdx + 1, 1080);
      }
    }

    // Canvas 60 FPS backdrop, world, and character rendering helpers
    function drawMirroredParallaxBg(img) {
      if (!img || !img.complete || img.naturalWidth === 0) {
        ctx.fillStyle = '#0369A1';
        ctx.fillRect(0, 0, W, H);
        return;
      }
      for (let k = -1; k <= 2; k++) {
        const tileIndex = Math.floor((scrollDist * 0.3) / W) + k;
        const drawX = k * W - ((scrollDist * 0.3) % W);
        if (drawX > W || drawX + W < 0) continue;
        ctx.save();
        if (Math.abs(tileIndex) % 2 === 1) {
          ctx.translate(drawX + W, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, W, H);
        } else {
          ctx.drawImage(img, drawX, 0, W, H);
        }
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
      ctx.fillRect(0, 0, W, H);
    }

    function drawBridgePartRect(x, y, kind, w, h) {
      ctx.fillStyle = kind === 100 ? '#1D4ED8' : kind === 10 ? '#0E7490' : '#F59E0B';
      ctx.strokeStyle = kind === 1 ? '#0F172A' : '#E0F2FE';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = kind === 1 ? '#0F172A' : '#FFFFFF';
      ctx.font = `900 ${Math.min(12, h - 3)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(String(kind), x + w / 2, y + h / 2 + 4);
    }

    // Chapter 2 (M1-L02) bridge-free superhero city skyline & defense dome renderers
    function drawChapter2SkyAndHorizonClouds() {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, DECK_Y);
      if (ending.active) {
        skyGrad.addColorStop(0, '#0284C7');
        skyGrad.addColorStop(0.55, '#38BDF8');
        skyGrad.addColorStop(1, '#FEF08A');
      } else if (bossFight.active) {
        skyGrad.addColorStop(0, '#1E1B4B');
        skyGrad.addColorStop(0.52, '#4C1D95');
        skyGrad.addColorStop(0.82, '#0369A1');
        skyGrad.addColorStop(1, '#F472B6');
      } else {
        skyGrad.addColorStop(0, '#0C214F');
        skyGrad.addColorStop(0.45, '#1D4ED8');
        skyGrad.addColorStop(0.78, '#0EA5E9');
        skyGrad.addColorStop(1, '#FDE68A');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, DECK_Y + 4);

      const sunGlow = ctx.createRadialGradient(W * 0.56, DECK_Y - 55, 20, W * 0.56, DECK_Y - 55, 460);
      sunGlow.addColorStop(0, ending.active ? 'rgba(254, 249, 195, 0.72)' : 'rgba(254, 240, 138, 0.44)');
      sunGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 120, W, DECK_Y - 115);

      const cTile = 520;
      const cOff = (scrollDist * 0.10) % cTile;
      ctx.save();
      ctx.fillStyle = bossFight.active ? 'rgba(196, 181, 253, 0.24)' : 'rgba(255, 255, 255, 0.34)';
      const puffs = [[60, 420, 56], [115, 404, 68], [175, 418, 52], [310, 428, 48], [365, 410, 62], [422, 424, 46]];
      for (let bx = -cTile - cOff; bx < W + cTile; bx += cTile) {
        for (const [px, py, pr] of puffs) {
          ctx.beginPath();
          ctx.arc(bx + px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawChapter2FarSilhouette() {
      const farSpecs = [
        { x: 10, w: 68, h: 150, spire: 26 },
        { x: 88, w: 86, h: 118, dome: true },
        { x: 184, w: 64, h: 174, stepped: true },
        { x: 258, w: 94, h: 132, slant: true },
        { x: 362, w: 72, h: 162, spire: 22 },
        { x: 444, w: 98, h: 112, dome: false },
        { x: 552, w: 76, h: 144, stepped: true }
      ];
      const fTile = 640;
      const fOff = (scrollDist * 0.18) % fTile;
      ctx.save();
      for (let tx = -fTile - fOff; tx < W + fTile; tx += fTile) {
        for (const b of farSpecs) {
          const bx = tx + b.x;
          const by = DECK_Y - b.h;
          if (bx > W + 20 || bx + b.w < -20) continue;
          ctx.fillStyle = bossFight.active ? '#312E81' : '#1E3A8A';
          ctx.fillRect(bx, by, b.w, b.h);
          ctx.fillStyle = bossFight.active ? 'rgba(167, 139, 250, 0.35)' : 'rgba(125, 211, 252, 0.35)';
          ctx.fillRect(bx, by, 8, b.h);
          if (b.stepped) {
            ctx.fillStyle = bossFight.active ? '#312E81' : '#1E3A8A';
            ctx.fillRect(bx + 12, by - 22, b.w - 24, 22);
          } else if (b.dome) {
            ctx.beginPath();
            ctx.arc(bx + b.w / 2, by, b.w * 0.34, Math.PI, 0);
            ctx.fill();
          } else if (b.spire) {
            ctx.fillRect(bx + b.w / 2 - 3, by - b.spire, 6, b.spire);
          }
        }
      }
      ctx.restore();
    }

    function drawMidCityBuilding(b, bx, by) {
      ctx.fillStyle = b.body;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, b.w, b.h, [6, 6, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = b.hi;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(bx + 2, by + 3, 10, b.h - 4);
      ctx.globalAlpha = 1;

      if (b.roof === 'step') {
        ctx.fillStyle = b.body;
        ctx.fillRect(bx + 16, by - 16, b.w - 32, 16);
        ctx.strokeRect(bx + 16, by - 16, b.w - 32, 16);
      } else if (b.roof === 'dome') {
        ctx.fillStyle = '#0284C7';
        ctx.beginPath();
        ctx.arc(bx + b.w / 2, by, b.w * 0.3, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      } else if (b.roof === 'spire') {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + b.w / 2, by);
        ctx.lineTo(bx + b.w / 2, by - 22);
        ctx.stroke();
      }

      ctx.fillStyle = b.win;
      ctx.globalAlpha = 0.72;
      const cols = Math.max(2, Math.floor((b.w - 22) / 18));
      const rows = Math.max(2, Math.floor((b.h - 26) / 20));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r + c + b.x) % 5 === 0) continue;
          ctx.fillRect(bx + 13 + c * 18, by + 14 + r * 20, 9, 11);
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawChapter2MidCityscape() {
      const midSpecs = [
        { x: 14, w: 92, h: 116, body: '#1E293B', hi: '#38BDF8', win: '#FEF08A', roof: 'step' },
        { x: 122, w: 106, h: 92, body: '#0F4C81', hi: '#7DD3FC', win: '#FDE68A', roof: 'dome' },
        { x: 248, w: 84, h: 130, body: '#334155', hi: '#93C5FD', win: '#FEF08A', roof: 'spire' },
        { x: 356, w: 114, h: 86, body: '#1E3A8A', hi: '#60A5FA', win: '#FDE68A', roof: 'flat' },
        { x: 492, w: 96, h: 122, body: '#0F3460', hi: '#38BDF8', win: '#FEF08A', roof: 'step' },
        { x: 608, w: 104, h: 98, body: '#1E293B', hi: '#67E8F9', win: '#FDE68A', roof: 'dome' },
        { x: 730, w: 92, h: 112, body: '#334155', hi: '#93C5FD', win: '#FEF08A', roof: 'flat' }
      ];
      const mTile = 840;
      const mOff = (scrollDist * 0.34) % mTile;
      ctx.save();
      for (let tx = -mTile - mOff; tx < W + mTile; tx += mTile) {
        for (const b of midSpecs) {
          const bx = tx + b.x;
          const by = DECK_Y - b.h;
          if (bx > W + 30 || bx + b.w < -30) continue;
          drawMidCityBuilding(b, bx, by);
        }
        for (const treeX of [112, 344, 480, 720]) {
          const gx = tx + treeX;
          if (gx < -30 || gx > W + 30) continue;
          ctx.fillStyle = '#15803D';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(gx, DECK_Y - 14, 15, 0, Math.PI * 2);
          ctx.arc(gx - 11, DECK_Y - 9, 11, 0, Math.PI * 2);
          ctx.arc(gx + 11, DECK_Y - 9, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawChapter2CitySkylineBg() {
      drawChapter2SkyAndHorizonClouds();
      drawChapter2FarSilhouette();
      drawChapter2MidCityscape();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, 0, W, DECK_Y);
    }

    function drawChapter2CityBoulevard() {
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, DECK_Y, W, 96);

      ctx.fillStyle = '#334155';
      ctx.fillRect(0, DECK_Y, W, 20);
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, DECK_Y + 3, W, 9);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, DECK_Y, W, 4);

      const dStep = 76;
      const dOff = scrollDist % dStep;
      ctx.fillStyle = '#FACC15';
      for (let dx = -dStep - dOff; dx < W + dStep; dx += dStep) {
        ctx.fillRect(dx, DECK_Y + 14, 28, 3);
      }

      const aStep = 110;
      const aOff = scrollDist % aStep;
      for (let ax = -aStep - aOff; ax < W + aStep; ax += aStep) {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(ax, DECK_Y + 20, 18, 74);
        ctx.fillStyle = '#475569';
        ctx.fillRect(ax + 2, DECK_Y + 22, 4, 70);

        ctx.fillStyle = '#0B132B';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(ax + 28, DECK_Y + 30, 54, 44, [16, 16, 4, 4]);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.beginPath();
        ctx.roundRect(ax + 34, DECK_Y + 36, 42, 26, [12, 12, 2, 2]);
        ctx.fill();

        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.roundRect(ax + 26, DECK_Y + 68, 58, 10, 5);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawSkylineBuildingRoof(b, bx, by, protectedOk) {
      if (b.style === 'civic') {
        ctx.fillStyle = protectedOk ? '#FACC15' : '#38BDF8';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bx + b.bw * 0.5, by, 28, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx + b.bw * 0.5, by - 28);
        ctx.lineTo(bx + b.bw * 0.5, by - 40);
        ctx.stroke();
      } else if (b.style === 'deco') {
        ctx.fillStyle = b.pal.body;
        ctx.fillRect(bx + 14, by - 14, b.bw - 28, 14);
        ctx.strokeRect(bx + 14, by - 14, b.bw - 28, 14);
        ctx.fillStyle = b.pal.crown;
        ctx.fillRect(bx + b.bw * 0.5 - 3, by - 26, 6, 12);
      } else if (b.style === 'clock') {
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx + b.bw * 0.5, by + 20, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx + b.bw * 0.5, by + 20);
        ctx.lineTo(bx + b.bw * 0.5, by + 12);
        ctx.moveTo(bx + b.bw * 0.5, by + 20);
        ctx.lineTo(bx + b.bw * 0.5 + 6, by + 20);
        ctx.stroke();
      } else {
        ctx.fillStyle = b.pal.crown;
        ctx.fillRect(bx + 10, by - 7, b.bw - 20, 7);
        ctx.strokeRect(bx + 10, by - 7, b.bw - 20, 7);
      }
    }

    function drawSkylineLandmarkBuilding(b, bx, by, idx, protectedOk) {
      ctx.save();
      ctx.fillStyle = b.pal.body;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx, by, b.bw, b.bh, [7, 7, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = b.pal.trim;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(bx + 3, by + 4, 11, b.bh - 6);
      ctx.globalAlpha = 1;

      drawSkylineBuildingRoof(b, bx, by, protectedOk);

      const winStartY = b.style === 'clock' ? by + 38 : by + 14;
      const wCols = Math.max(2, Math.floor((b.bw - 18) / 17));
      const wRows = Math.max(2, Math.floor((DECK_Y - 22 - winStartY) / 18));
      for (let r = 0; r < wRows; r++) {
        for (let col = 0; col < wCols; col++) {
          const lit = protectedOk || ((r + col + idx) % 3 !== 0);
          ctx.fillStyle = protectedOk ? '#FEF08A' : (lit ? '#FDE68A' : 'rgba(15, 23, 42, 0.55)');
          ctx.fillRect(bx + 11 + col * 17, winStartY + r * 18, 10, 11);
        }
      }

      ctx.fillStyle = protectedOk ? '#FEF08A' : '#0F172A';
      ctx.strokeStyle = b.pal.trim;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(bx + b.bw * 0.5 - 10, DECK_Y - 18, 20, 18, [8, 8, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawSkylineForceFieldDome(domeCtx) {
      const { cx, cw, centerX, domeRx, domeRy, pct, protectedOk, overBuilt } = domeCtx;
      if (pct <= 0) return;
      const domeTopY = DECK_Y - domeRy * pct;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 32, domeTopY - 4, cw + 64, DECK_Y - domeTopY + 6);
      ctx.clip();

      const domeGrad = ctx.createRadialGradient(centerX, DECK_Y - 40, 24, centerX, DECK_Y - 20, domeRx);
      if (protectedOk) {
        domeGrad.addColorStop(0, 'rgba(254, 240, 138, 0.10)');
        domeGrad.addColorStop(0.7, 'rgba(52, 211, 153, 0.24)');
        domeGrad.addColorStop(1, 'rgba(253, 224, 71, 0.52)');
      } else if (overBuilt) {
        domeGrad.addColorStop(0, 'rgba(251, 113, 133, 0.14)');
        domeGrad.addColorStop(1, 'rgba(225, 29, 72, 0.45)');
      } else {
        domeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
        domeGrad.addColorStop(0.72, 'rgba(56, 189, 248, 0.24)');
        domeGrad.addColorStop(1, 'rgba(186, 230, 253, 0.52)');
      }
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.ellipse(centerX, DECK_Y, domeRx, domeRy, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = protectedOk ? 'rgba(254, 240, 138, 0.45)' : overBuilt ? 'rgba(253, 164, 175, 0.45)' : 'rgba(125, 211, 252, 0.40)';
      ctx.lineWidth = 2;
      for (const rScale of [0.38, 0.68]) {
        ctx.beginPath();
        ctx.ellipse(centerX, DECK_Y, domeRx * rScale, domeRy, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      ctx.shadowColor = protectedOk ? '#FDE047' : overBuilt ? '#FB7185' : '#38BDF8';
      ctx.shadowBlur = protectedOk ? 18 : 10;
      ctx.strokeStyle = protectedOk ? '#FEF08A' : overBuilt ? '#FB7185' : '#67E8F9';
      ctx.lineWidth = protectedOk ? 5 : 4;
      ctx.beginPath();
      ctx.ellipse(centerX, DECK_Y, domeRx, domeRy, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (!protectedOk) {
        const uy = Math.min(0.98, pct);
        const halfChord = domeRx * Math.sqrt(Math.max(0, 1 - uy * uy));
        ctx.save();
        ctx.strokeStyle = overBuilt ? '#FDA4AF' : '#FEF08A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(centerX - halfChord, domeTopY);
        ctx.lineTo(centerX + halfChord, domeTopY);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawSkylineShieldConsole(conCtx) {
      const { w, cx, cw, centerX, counts, total, protectedOk, overBuilt } = conCtx;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = protectedOk ? '#4ADE80' : overBuilt ? '#FB7185' : '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - 4, DECK_Y + 16, cw + 8, 60, 10);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < Math.min(counts.h, 10); i++) drawBridgePartRect(cx + 16 + (i % 4) * 34, DECK_Y + 24 + Math.floor(i / 4) * 18, 100, 31, 15);
      for (let i = 0; i < Math.min(counts.t, 21); i++) drawBridgePartRect(cx + 162 + (i % 7) * 19, DECK_Y + 24 + Math.floor(i / 7) * 15, 10, 17, 13);
      for (let i = 0; i < Math.min(counts.o, 18); i++) drawBridgePartRect(cx + 308 + (i % 6) * 20, DECK_Y + 24 + Math.floor(i / 6) * 15, 1, 17, 13);

      const shieldTxt = protectedOk
        ? `🛡️ SKYLINE PROTECTED! (${total})`
        : overBuilt
          ? `⚠️ SHIELD OVERLOAD: ${total} / ${w.target} — PRESS [R]`
          : `🛡️ CITY SHIELD: ${total} / ${w.target}`;
      ctx.font = '900 13px system-ui, sans-serif';
      const stW = ctx.measureText(shieldTxt).width + 24;
      ctx.fillStyle = protectedOk ? '#15803D' : overBuilt ? '#E11D48' : '#0F172A';
      ctx.strokeStyle = protectedOk ? '#FEF08A' : overBuilt ? '#FECDD3' : '#67E8F9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(centerX - stW / 2, DECK_Y - 6, stW, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(shieldTxt, centerX, DECK_Y + 9);

      if (protectedOk) {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.moveTo(cx + 4, DECK_Y);
        ctx.lineTo(cx + 56, DECK_Y - 16);
        ctx.lineTo(cx + 56, DECK_Y);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawChapter2ProtectedSkylineDistrict(w) {
      if (!chasm) return;
      const cx = chasm.x, cw = chasm.w, c = chasm.counts;
      const total = c.h * 100 + c.t * 10 + c.o;
      const overBuilt = total > w.target || c.h > w.caps.h || c.t > w.caps.t || c.o > w.caps.o;
      const pct = Math.min(1, total / Math.max(1, w.target));
      const protectedOk = chasm.locked;
      const centerX = cx + cw * 0.5;

      const palettes = [
        { body: '#1D4ED8', trim: '#93C5FD', crown: '#FACC15' },
        { body: '#0F766E', trim: '#5EEAD4', crown: '#FDE047' },
        { body: '#6D28D9', trim: '#DDD6FE', crown: '#38BDF8' },
        { body: '#B45309', trim: '#FDE68A', crown: '#38BDF8' },
        { body: '#0369A1', trim: '#7DD3FC', crown: '#F472B6' }
      ];
      const waveShift = (w.wave || 1) - 1;
      const bDefs = [
        { ox: 18, bw: 72, bh: 102 + ((waveShift * 9) % 20), style: 'deco', pal: palettes[(waveShift + 0) % 5] },
        { ox: 98, bw: 80, bh: 118 + ((waveShift * 7) % 16), style: 'glass', pal: palettes[(waveShift + 1) % 5] },
        { ox: 186, bw: 96, bh: 128, style: 'civic', pal: palettes[(waveShift + 2) % 5] },
        { ox: 290, bw: 76, bh: 112 + ((waveShift * 11) % 18), style: 'clock', pal: palettes[(waveShift + 3) % 5] },
        { ox: 374, bw: 68, bh: 98 + ((waveShift * 13) % 22), style: 'tech', pal: palettes[(waveShift + 4) % 5] }
      ];

      ctx.save();
      if (!protectedOk) {
        for (const blk of skyBlocks) {
          if (blk.done || blk.plunging) continue;
          ctx.save();
          ctx.strokeStyle = blk.armored ? 'rgba(240, 171, 252, 0.34)' : 'rgba(186, 230, 253, 0.32)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          const topY = blk.y + 62, botY = DECK_Y - 108;
          ctx.moveTo(blk.x, topY);
          const midSway = Math.sin(worldClock * 9 + blk.id * 2.1) * 18;
          ctx.quadraticCurveTo(blk.x + midSway, (topY + botY) * 0.5, Math.max(cx + 36, Math.min(cx + cw - 36, blk.x)), botY);
          ctx.stroke();
          ctx.restore();
        }
      }

      const domeRx = cw * 0.53, domeRy = 148;
      if (!protectedOk) {
        ctx.save();
        ctx.strokeStyle = overBuilt ? 'rgba(251, 113, 133, 0.65)' : 'rgba(103, 232, 249, 0.42)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.ellipse(centerX, DECK_Y, domeRx, domeRy, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      const stormJitter = protectedOk ? 0 : Math.sin(worldClock * 26) * 0.85;
      for (let idx = 0; idx < bDefs.length; idx++) {
        const b = bDefs[idx];
        const bx = cx + b.ox + (idx % 2 === 0 ? stormJitter : -stormJitter);
        drawSkylineLandmarkBuilding(b, bx, DECK_Y - b.bh, idx, protectedOk);
      }

      drawSkylineForceFieldDome({ cx, cw, centerX, domeRx, domeRy, pct, protectedOk, overBuilt });
      drawSkylineShieldConsole({ w, cx, cw, centerX, counts: c, total, protectedOk, overBuilt });
      ctx.restore();
    }

    // Chapter 3 (M1-L05) vertical upward-scrolling skyscraper climb renderers
    function drawSkyscraperOuterNightSky() {
      const skyG = ctx.createLinearGradient(0, 0, 0, H);
      if (ending.active) {
        skyG.addColorStop(0, '#0284C7');
        skyG.addColorStop(0.55, '#38BDF8');
        skyG.addColorStop(1, '#FEF08A');
      } else if (bossFight.active) {
        skyG.addColorStop(0, '#090418');
        skyG.addColorStop(0.5, '#1E1B4B');
        skyG.addColorStop(1, '#312E81');
      } else {
        skyG.addColorStop(0, '#040B1C');
        skyG.addColorStop(0.45, '#0F2557');
        skyG.addColorStop(0.82, '#1D4ED8');
        skyG.addColorStop(1, '#0EA5E9');
      }
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, W, H);

      const sideStars = [
        [44, 68], [118, 142], [210, 92], [74, 248], [186, 312], [52, 418], [218, 486],
        [1064, 78], [1148, 152], [1232, 96], [1088, 274], [1196, 344], [1058, 462], [1218, 512]
      ];
      for (let i = 0; i < sideStars.length; i++) {
        const [sx, sy] = sideStars[i];
        const syScroll = (sy + scrollDist * 0.05) % (H - 70);
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(worldClock * 3.1 + i * 1.3));
        ctx.fillStyle = `rgba(254, 249, 195, ${tw})`;
        ctx.beginPath();
        ctx.arc(sx, syScroll, (i % 3 === 0) ? 2.4 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      const cloudSpan = 420;
      const cloudDefs = [
        { x: 96, baseY: 90, r: 44 },
        { x: 192, baseY: 270, r: 36 },
        { x: 64, baseY: 380, r: 40 },
        { x: 1172, baseY: 130, r: 46 },
        { x: 1092, baseY: 305, r: 36 },
        { x: 1208, baseY: 410, r: 40 }
      ];
      for (const cd of cloudDefs) {
        const cy = ((cd.baseY + scrollDist * 0.16) % cloudSpan) * (H / cloudSpan);
        ctx.fillStyle = ending.active ? 'rgba(255, 255, 255, 0.42)' : 'rgba(186, 230, 253, 0.18)';
        ctx.beginPath();
        ctx.arc(cd.x, cy, cd.r, 0, Math.PI * 2);
        ctx.arc(cd.x - cd.r * 0.65, cy + 10, cd.r * 0.72, 0, Math.PI * 2);
        ctx.arc(cd.x + cd.r * 0.65, cy + 10, cd.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawSkyscraperFloorWindowRow(fy, flNum, layout) {
      const { bL, bR, bW, floorStep, colCount, innerL, colW, colGap } = layout;
      for (let c = 0; c < colCount; c++) {
        const wx = innerL + c * (colW + colGap);
        const wy = fy - floorStep + 18;
        const wh = floorStep - 22;
        const litSeed = (flNum * 7 + c * 13) % 11;
        const warmOffice = litSeed === 0 || litSeed === 4 || litSeed === 8;

        const glassG = ctx.createLinearGradient(wx, wy, wx + colW, wy + wh);
        if (warmOffice) {
          glassG.addColorStop(0, '#1E3A8A');
          glassG.addColorStop(0.55, '#0284C7');
          glassG.addColorStop(1, 'rgba(253, 224, 71, 0.42)');
        } else {
          glassG.addColorStop(0, '#0B192C');
          glassG.addColorStop(0.55, '#0F3460');
          glassG.addColorStop(1, '#164E63');
        }
        ctx.fillStyle = glassG;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(wx, wy, colW, wh, 5);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + colW * 0.5, wy);
        ctx.lineTo(wx + colW * 0.5, wy + wh);
        ctx.stroke();

        ctx.fillStyle = 'rgba(186, 230, 253, 0.12)';
        ctx.beginPath();
        ctx.moveTo(wx + 8, wy + 4);
        ctx.lineTo(wx + 32, wy + 4);
        ctx.lineTo(wx + 14, wy + wh - 4);
        ctx.lineTo(wx + 4, wy + wh - 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bL + 28, fy - 4, bW - 56, 18);
      ctx.fillStyle = '#334155';
      ctx.fillRect(bL + 28, fy - 4, bW - 56, 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.fillRect(bL + 34, fy + 11, bW - 68, 2);

      for (const px of [bL + 58, bR - 58]) {
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(px - 24, fy - 5, 48, 17, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#BAE6FD';
        ctx.font = '900 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`FL ${flNum}`, px, fy + 7);
      }
    }

    function drawSkyscraperCornerColumns(bL, bR, climbVisDist) {
      for (const side of [-1, 1]) {
        const gx = side === -1 ? bL : bR - 30;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(gx, 0, 30, H);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(gx, -2, 30, H + 4);

        const railX = side === -1 ? bL + 29 : bR - 29;
        ctx.strokeStyle = ending.active ? '#FDE047' : '#38BDF8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(railX, 0);
        ctx.lineTo(railX, H);
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        const rivStep = 32;
        const rivOff = climbVisDist % rivStep;
        for (let ry = -rivStep + rivOff; ry < H + rivStep; ry += rivStep) {
          ctx.beginPath();
          ctx.arc(gx + 15, ry, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawChapter3SkyscraperBg() {
      drawSkyscraperOuterNightSky();

      const bL = SKYSCRAPER_L, bR = SKYSCRAPER_R, bW = SKYSCRAPER_W;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bL - 10, 0, bW + 20, H);
      ctx.clip();

      const wallG = ctx.createLinearGradient(bL, 0, bR, 0);
      wallG.addColorStop(0, '#0F172A');
      wallG.addColorStop(0.08, '#1E293B');
      wallG.addColorStop(0.5, '#0F294A');
      wallG.addColorStop(0.92, '#1E293B');
      wallG.addColorStop(1, '#0F172A');
      ctx.fillStyle = wallG;
      ctx.fillRect(bL, 0, bW, H);

      const climbVisDist = scrollDist * 0.62;
      const floorStep = 96;
      const yOff = climbVisDist % floorStep;
      const colCount = 5;
      const innerL = bL + 42;
      const innerW = bW - 84;
      const colGap = 14;
      const colW = (innerW - colGap * (colCount - 1)) / colCount;
      const layout = { bL, bR, bW, floorStep, colCount, innerL, colW, colGap };

      for (let fy = -floorStep + yOff; fy < H + floorStep; fy += floorStep) {
        const worldFromStart = Math.max(0, climbVisDist + (H - fy));
        const flNum = 10 + Math.floor(worldFromStart / floorStep);
        drawSkyscraperFloorWindowRow(fy, flNum, layout);
      }

      drawSkyscraperCornerColumns(bL, bR, climbVisDist);
      ctx.restore();
    }

    function drawPowerFloorChargeBarAndCells(gateCtx) {
      const { cx, cw, drawY, counts, pct, locked, overBuilt, neon } = gateCtx;
      const barX = cx + 22, barY = drawY - 10, barW = cw - 44, barH = 15;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 7);
      ctx.fill();

      if (pct > 0) {
        const fillG = ctx.createLinearGradient(barX, barY, barX + barW, barY);
        if (locked) {
          fillG.addColorStop(0, '#22C55E');
          fillG.addColorStop(0.5, '#FEF08A');
          fillG.addColorStop(1, '#22C55E');
        } else if (overBuilt) {
          fillG.addColorStop(0, '#E11D48');
          fillG.addColorStop(1, '#FB7185');
        } else {
          fillG.addColorStop(0, '#2563EB');
          fillG.addColorStop(0.6, '#06B6D4');
          fillG.addColorStop(1, '#38BDF8');
        }
        ctx.fillStyle = fillG;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * pct, barH, 7);
        ctx.fill();
      }

      for (let i = 0; i < Math.min(counts.h, 10); i++) drawBridgePartRect(cx + 28 + i * 26, drawY + 10, 100, 24, 18);
      for (let i = 0; i < Math.min(counts.t, 16); i++) drawBridgePartRect(cx + 298 + i * 16, drawY + 11, 10, 14, 16);
      for (let i = 0; i < Math.min(counts.o, 12); i++) drawBridgePartRect(cx + 564 + i * 15, drawY + 11, 1, 13, 16);

      if (locked) {
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const bounceY = Math.sin(worldClock * 14) * 3;
        for (const ax of [360, 500, 640, 780, 920]) {
          ctx.fillText('▲', ax, drawY - 22 + bounceY);
        }
      }

      for (const bx of [cx + 6, cx + cw - 6]) {
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = locked ? '#FEF08A' : neon;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, drawY + 10, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = locked ? '#4ADE80' : overBuilt ? '#FB7185' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(bx, drawY + 10, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawChapter3PowerFloorGate(w) {
      if (!chasm) return;
      const drawY = Math.max(48, chasm.y);
      if (drawY > H + 90) return;

      const cx = SKYSCRAPER_L, cw = SKYSCRAPER_W, c = chasm.counts;
      const total = c.h * 100 + c.t * 10 + c.o;
      const overBuilt = total > w.target || c.h > w.caps.h || c.t > w.caps.t || c.o > w.caps.o;
      const pct = Math.min(1, total / Math.max(1, w.target));
      const neon = chasm.locked ? '#4ADE80' : overBuilt ? '#FB7185' : '#38BDF8';

      ctx.save();
      ctx.shadowColor = neon;
      ctx.shadowBlur = chasm.locked ? 18 : 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.strokeStyle = chasm.locked ? '#FDE047' : neon;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(cx + 12, drawY - 16, cw - 24, 52, 12);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      drawPowerFloorChargeBarAndCells({ cx, cw, drawY, counts: c, pct, locked: chasm.locked, overBuilt, neon });

      const pillTxt = chasm.locked
        ? `✅ FLOOR UNLOCKED! (${total} / ${w.target}) — CLIMB UP!`
        : overBuilt
          ? `⚠️ FLOOR OVERLOAD: ${total} / ${w.target} — PRESS [R]!`
          : `🏢 SKYSCRAPER FLOOR LOCK: ${total} / ${w.target}`;
      ctx.font = '900 13px system-ui, sans-serif';
      const pw = ctx.measureText(pillTxt).width + 26;
      ctx.fillStyle = chasm.locked ? '#15803D' : overBuilt ? '#BE123C' : '#0F172A';
      ctx.strokeStyle = chasm.locked ? '#FEF08A' : overBuilt ? '#FECDD3' : '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(SKYSCRAPER_CX - pw / 2, drawY - 36, pw, 23, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(pillTxt, SKYSCRAPER_CX, drawY - 20);
      ctx.restore();
    }

    function drawChapter1RoadwayDeckSegment(sx, ex, gapStart, gapEnd) {
      if (ex <= sx) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, DECK_Y - 10, ex - sx, H - DECK_Y + 20);
      ctx.clip();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(sx, DECK_Y, ex - sx, 92);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(sx, DECK_Y, ex - sx, 16);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(sx, DECK_Y, ex - sx, 5);
      const step = 80, gOff = scrollDist % step;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      for (let gx = -step - gOff; gx < W + step; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, DECK_Y + 18);
        ctx.lineTo(gx + 40, DECK_Y + 86);
        ctx.lineTo(gx + 80, DECK_Y + 18);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#F59E0B';
      if (ex === gapStart) ctx.fillRect(ex - 10, DECK_Y, 10, 90);
      if (sx === gapEnd) ctx.fillRect(sx, DECK_Y, 10, 90);
    }

    function drawChapter1SuspensionCables(spanCtx) {
      const { cx, cw, builtW, pct, overBuilt, txL, txR, spireY } = spanCtx;
      if (!chasm.locked) {
        ctx.strokeStyle = overBuilt ? 'rgba(251, 113, 133, 0.55)' : 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, DECK_Y + 4); ctx.lineTo(cx + cw, DECK_Y + 4);
        ctx.moveTo(cx, DECK_Y + 44); ctx.lineTo(cx + cw, DECK_Y + 44);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const spanTotal = txR - txL;
      const cableYAt = (xPos) => {
        const u = (xPos - txL) / spanTotal;
        return spireY + 4 * u * (1 - u) * 86;
      };

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(txL, spireY);
      for (let s = 1; s <= 24; s++) {
        const sx = txL + (spanTotal * s) / 24;
        ctx.lineTo(sx, cableYAt(sx));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (pct > 0) {
        const activeEnd = chasm.locked ? txR : (cx + builtW);
        ctx.save();
        ctx.shadowColor = chasm.locked ? '#FDE047' : '#38BDF8';
        ctx.shadowBlur = chasm.locked ? 14 : 8;
        ctx.strokeStyle = chasm.locked ? '#FDE047' : overBuilt ? '#FB7185' : '#38BDF8';
        ctx.lineWidth = chasm.locked ? 5 : 4;
        ctx.beginPath();
        ctx.moveTo(txL, spireY);
        for (let s = 1; s <= 24; s++) {
          const sx = txL + (spanTotal * s) / 24;
          if (sx <= activeEnd + 6) ctx.lineTo(sx, cableYAt(sx));
        }
        ctx.stroke();

        ctx.lineWidth = 2.4;
        ctx.strokeStyle = chasm.locked ? 'rgba(254, 240, 138, 0.88)' : 'rgba(103, 232, 249, 0.78)';
        for (let hx = cx + 26; hx < cx + builtW - 8; hx += 38) {
          ctx.beginPath();
          ctx.moveTo(hx, cableYAt(hx));
          ctx.lineTo(hx, DECK_Y);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawChapter1BridgeDeckSpan(cx, cw, builtW, overBuilt) {
      if (builtW <= 2) return;
      ctx.save();
      ctx.fillStyle = chasm.locked ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(cx, DECK_Y + 14, builtW, 56);

      ctx.strokeStyle = chasm.locked ? '#F59E0B' : overBuilt ? '#FB7185' : '#0284C7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let tx = cx; tx < cx + builtW - 12; tx += 38) {
        const nx = Math.min(cx + builtW, tx + 38);
        ctx.moveTo(tx, DECK_Y + 16);
        ctx.lineTo((tx + nx) / 2, DECK_Y + 66);
        ctx.lineTo(nx, DECK_Y + 16);
      }
      ctx.stroke();

      const deckGrad = ctx.createLinearGradient(cx, DECK_Y, cx + cw, DECK_Y);
      if (chasm.locked) {
        deckGrad.addColorStop(0, '#F59E0B');
        deckGrad.addColorStop(0.5, '#FEF08A');
        deckGrad.addColorStop(1, '#F59E0B');
      } else if (overBuilt) {
        deckGrad.addColorStop(0, '#E11D48');
        deckGrad.addColorStop(1, '#FB7185');
      } else {
        deckGrad.addColorStop(0, '#1D4ED8');
        deckGrad.addColorStop(0.6, '#06B6D4');
        deckGrad.addColorStop(1, '#38BDF8');
      }
      ctx.fillStyle = deckGrad;
      ctx.fillRect(cx, DECK_Y - 2, builtW, 17);

      ctx.strokeStyle = chasm.locked ? '#FEF08A' : '#67E8F9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, DECK_Y - 10);
      ctx.lineTo(cx + builtW, DECK_Y - 10);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      const cShift = (worldClock * 140) % 32;
      for (let bx = cx + cShift; bx < cx + builtW - 12; bx += 32) {
        ctx.beginPath();
        ctx.moveTo(bx, DECK_Y + 2);
        ctx.lineTo(bx + 7, DECK_Y + 6.5);
        ctx.lineTo(bx, DECK_Y + 11);
        ctx.stroke();
      }

      if (!chasm.locked) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx + builtW, DECK_Y + 5, 6 + Math.sin(worldClock * 20) * 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.moveTo(cx + 4, DECK_Y);
        ctx.lineTo(cx + 56, DECK_Y - 18);
        ctx.lineTo(cx + 56, DECK_Y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawChapter1FuturisticPylonTower(tx, spireY, charged, frontPortals) {
      const neon = charged ? '#FDE047' : '#38BDF8';
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(tx - 24, DECK_Y - 2, 48, 94, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = neon;
      ctx.fillRect(tx - 4, DECK_Y + 8, 8, 76);

      const tGrad = ctx.createLinearGradient(tx - 22, spireY, tx + 22, DECK_Y);
      tGrad.addColorStop(0, '#E2E8F0');
      tGrad.addColorStop(0.45, '#1E3A8A');
      tGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = tGrad;
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx - 22, DECK_Y);
      ctx.lineTo(tx - 11, spireY + 12);
      ctx.lineTo(tx + 11, spireY + 12);
      ctx.lineTo(tx + 22, DECK_Y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.strokeStyle = neon;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx - 12, DECK_Y);
      ctx.lineTo(tx - 12, DECK_Y - 46);
      ctx.arc(tx, DECK_Y - 46, 12, Math.PI, 0);
      ctx.lineTo(tx + 12, DECK_Y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = neon;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tx - 14, DECK_Y - 72); ctx.lineTo(tx + 14, DECK_Y - 72);
      ctx.moveTo(tx - 12, DECK_Y - 92); ctx.lineTo(tx + 12, DECK_Y - 92);
      ctx.stroke();

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, spireY + 12);
      ctx.lineTo(tx, spireY - 14);
      ctx.stroke();

      const orbR = charged ? 12 + Math.sin(worldClock * 14) * 2 : 9;
      const orbGlow = ctx.createRadialGradient(tx, spireY, 2, tx, spireY, orbR * 2.4);
      orbGlow.addColorStop(0, '#FFFFFF');
      orbGlow.addColorStop(0.4, neon);
      orbGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = orbGlow;
      ctx.beginPath(); ctx.arc(tx, spireY, orbR * 2.4, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = neon;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tx, spireY, orbR * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      frontPortals.push({ tx, neon });
    }

    function renderChapter1ChasmBridge(w, frontPortals) {
      if (!chasm || chapterNum !== 1) return;
      const cx = chasm.x, cw = chasm.w, c = chasm.counts;
      const total = c.h * 100 + c.t * 10 + c.o;
      const overBuilt = total > w.target;
      const pct = Math.min(1, total / Math.max(1, w.target));
      const builtW = cw * pct;
      const txL = cx - 14, txR = cx + cw + 14, spireY = DECK_Y - 122;

      drawChapter1SuspensionCables({ cx, cw, builtW, pct, overBuilt, txL, txR, spireY });
      drawChapter1BridgeDeckSpan(cx, cw, builtW, overBuilt);

      for (let i = 0; i < Math.min(c.h, 10); i++) drawBridgePartRect(cx + 16 + (i % 4) * 34, DECK_Y + 22 + Math.floor(i / 4) * 18, 100, 31, 15);
      for (let i = 0; i < Math.min(c.t, 21); i++) drawBridgePartRect(cx + 162 + (i % 7) * 19, DECK_Y + 22 + Math.floor(i / 7) * 15, 10, 17, 13);
      for (let i = 0; i < Math.min(c.o, 18); i++) drawBridgePartRect(cx + 308 + (i % 6) * 20, DECK_Y + 22 + Math.floor(i / 6) * 15, 1, 17, 13);

      drawChapter1FuturisticPylonTower(txL, spireY, chasm.locked, frontPortals);
      drawChapter1FuturisticPylonTower(txR, spireY, chasm.locked, frontPortals);
    }

    function renderWorldBackdropAndRoad(w, vertClimb, frontPortals) {
      if (vertClimb) {
        drawChapter3SkyscraperBg();
      } else if (chapterNum === 2) {
        drawChapter2CitySkylineBg();
      } else {
        const bgImg = ending.active ? ART.bg1 : bossFight.active ? ART.bg3 : (w.level === 1 ? ART.bg1 : w.level <= 3 ? ART.bg2 : ART.bg3);
        drawMirroredParallaxBg(bgImg);
      }
      if (ending.active) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.fillRect(0, 0, W, H);
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2.5;
      for (const sl of speedLines) {
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        if (sl.vert) ctx.lineTo(sl.x, sl.y + sl.len);
        else ctx.lineTo(sl.x + sl.len, sl.y);
        ctx.stroke();
      }

      if (vertClimb) {
        if (chasm) drawChapter3PowerFloorGate(w);
      } else if (chapterNum === 2) {
        drawChapter2CityBoulevard();
        if (chasm) drawChapter2ProtectedSkylineDistrict(w);
      } else {
        const gapStart = chasm ? chasm.x : -9999;
        const gapEnd = chasm ? chasm.x + chasm.w : -9999;
        if (chasm) {
          drawChapter1RoadwayDeckSegment(0, Math.max(0, gapStart), gapStart, gapEnd);
          drawChapter1RoadwayDeckSegment(Math.min(W, gapEnd), W, gapStart, gapEnd);
        } else {
          drawChapter1RoadwayDeckSegment(0, W, gapStart, gapEnd);
        }
        renderChapter1ChasmBridge(w, frontPortals);
      }
    }

    function drawAimedSkyBlockHalo(blk, isWhirlwind) {
      const pulseR = (isWhirlwind ? 76 : 72) + Math.sin(worldClock * 10) * 4;
      ctx.save();
      ctx.strokeStyle = blk.armored ? '#F0ABFC' : '#FEF08A';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, -4, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const tagLabel = blk.armored ? '🎯 [S / ▼] SPLIT!' : '🎯 [W / ▲] SHOOT!';
      ctx.font = '900 11.5px system-ui, sans-serif';
      const tw = ctx.measureText(tagLabel).width + 16;
      ctx.fillStyle = blk.armored ? '#7E22CE' : '#0F172A';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, isWhirlwind ? -100 : -96, tw, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.textAlign = 'center';
      ctx.fillText(tagLabel, 0, isWhirlwind ? -86 : -82);
      ctx.restore();
    }

    function drawWhirlwindLightningArc(blk, arcPulse, side) {
      const seed = arcPulse * 1.37 + side * 2.9 + blk.id;
      const j1 = Math.sin(seed * 3.1) * 7;
      const j2 = Math.cos(seed * 4.7) * 8;
      const j3 = Math.sin(seed * 6.3) * 6;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = blk.armored ? '#F0ABFC' : '#FACC15';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = blk.armored ? '#F0ABFC' : '#FDE047';
      ctx.lineWidth = 4.2 + blk.recoil * 2;
      ctx.beginPath();
      ctx.moveTo(side * 52, -56);
      ctx.lineTo(side * (44 + j1), -26);
      ctx.lineTo(side * (34 + j2), 4);
      ctx.lineTo(side * (20 + j3), 34);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    function drawWhirlwindMinionArt(blk, bgCol, bdCol) {
      ctx.save();
      ctx.rotate(Math.sin(worldClock * 6.4 + blk.id * 1.7) * 0.055);

      const windRings = [
        { y: -54, rx: 58, ry: 13, spd: 8.5, phase: 0.0 },
        { y: -12, rx: 44, ry: 10.5, spd: -10.2, phase: 1.9 },
        { y: 28, rx: 31, ry: 8, spd: 12.0, phase: 3.7 }
      ];
      const ringStroke = blk.armored ? 'rgba(240, 171, 252, 0.55)' : 'rgba(186, 230, 253, 0.52)';
      for (const wr of windRings) {
        ctx.save();
        ctx.strokeStyle = ringStroke;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, wr.y, wr.rx + blk.recoil * 6, wr.ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const wImg = blk.armored
        ? ART.whirlwindSplit
        : (blk.step === 100 ? ART.whirlwind100 : blk.step === 10 ? ART.whirlwind10 : ART.whirlwind1);
      if (wImg && wImg.complete && wImg.naturalWidth > 0) {
        ctx.shadowColor = blk.armored ? 'rgba(232, 121, 249, 0.52)' : 'rgba(253, 224, 71, 0.42)';
        ctx.shadowBlur = 14 + blk.recoil * 10;
        ctx.drawImage(wImg, -82, -88, 164, 164);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = bgCol;
        ctx.strokeStyle = bdCol;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-54, -64); ctx.lineTo(54, -64); ctx.lineTo(14, 58); ctx.lineTo(-14, 58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      for (const wr of windRings) {
        const ang = (worldClock * wr.spd + blk.id * 1.4 + wr.phase) % (Math.PI * 2);
        const a0 = ((ang % Math.PI) + Math.PI) % Math.PI;
        const span = 1.15;
        ctx.save();
        ctx.strokeStyle = blk.recoil > 0.1 ? '#FFFFFF' : (blk.armored ? '#F5D0FE' : '#E0F2FE');
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, wr.y, wr.rx + 3 + blk.recoil * 6, wr.ry + 1, 0, Math.max(0.08, a0 - span * 0.5), Math.min(Math.PI - 0.08, a0 + span * 0.5));
        ctx.stroke();
        ctx.restore();
      }

      const arcPulse = Math.floor(worldClock * 18 + blk.id * 3);
      if (Math.sin(worldClock * 15 + blk.id * 2.1) > -0.45 || blk.recoil > 0.05) drawWhirlwindLightningArc(blk, arcPulse, -1);
      if (Math.cos(worldClock * 14 + blk.id * 1.7) > -0.45 || blk.recoil > 0.05) drawWhirlwindLightningArc(blk, arcPulse, 1);
      ctx.restore();
    }

    function drawCloudLightningBolt(blk, bx, by, flip) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(flip, 1 + blk.recoil * 0.35);
      ctx.fillStyle = blk.recoil > 0.1 ? '#FFFFFF' : '#FDE047';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.lineTo(-13, 14);
      ctx.lineTo(-3, 14);
      ctx.lineTo(-9, 30);
      ctx.lineTo(10, 10);
      ctx.lineTo(1, 10);
      ctx.lineTo(7, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawStormCloudMinionArt(blk, bgCol, bdCol) {
      const boltFlicker = Math.sin(worldClock * 16 + blk.id * 2.3) > -0.35 || blk.recoil > 0.05;
      if (boltFlicker) {
        drawCloudLightningBolt(blk, -28, 48, 1);
        drawCloudLightningBolt(blk, 28, 48, -1);
      }
      if (blk.recoil > 0.15) drawCloudLightningBolt(blk, 0, 52, 1.18);

      const mImg = blk.armored
        ? ART.minionSplit
        : (blk.step === 100 ? ART.minion100 : blk.step === 10 ? ART.minion10 : ART.minion1);
      if (mImg && mImg.complete && mImg.naturalWidth > 0) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
        ctx.shadowBlur = 12;
        ctx.drawImage(mImg, -74, -84, 148, 148);
        ctx.shadowBlur = 0;

        const bulbPulse = 0.32 + Math.sin(worldClock * 9 + blk.id * 1.9) * 0.16 + blk.recoil * 0.52;
        for (const [bx, by] of [[-35.6, -70.5], [36.2, -71.0]]) {
          const bGlow = ctx.createRadialGradient(bx, by, 2, bx, by, 18 + blk.recoil * 8);
          bGlow.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, bulbPulse)})`);
          bGlow.addColorStop(0.45, `rgba(253, 224, 71, ${Math.min(0.85, bulbPulse * 0.85)})`);
          bGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = bGlow;
          ctx.beginPath(); ctx.arc(bx, by, 18 + blk.recoil * 8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = bgCol;
        ctx.strokeStyle = bdCol;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    function renderSingleSkyBlock(blk, isAimedBlk) {
      const isWhirlwind = Boolean(blk.isWhirlwind ?? (chapterNum === 2));
      ctx.save();
      const sx = 1 + blk.recoil * 0.15;
      const sy = 1 - blk.recoil * 0.08 + Math.sin(worldClock * 4 + blk.id) * 0.02;
      ctx.translate(blk.x, blk.y - blk.recoil * 8);
      ctx.scale(sx, sy);

      if (isAimedBlk) drawAimedSkyBlockHalo(blk, isWhirlwind);

      const bgCol = blk.armored ? '#6B21A8' : (blk.step === 100 ? '#1D4ED8' : blk.step === 10 ? '#0E7490' : '#D97706');
      const bdCol = blk.armored ? '#F0ABFC' : '#FDE047';
      if (isWhirlwind) drawWhirlwindMinionArt(blk, bgCol, bdCol);
      else drawStormCloudMinionArt(blk, bgCol, bdCol);

      const numTxt = blk.val === 1000 ? '1,000' : String(blk.val);
      const numY = isWhirlwind ? 25 : 34;
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 6.5;
      ctx.strokeText(numTxt, 0, numY);
      ctx.fillStyle = blk.recoil > 0.15 ? '#FEF08A' : '#FFFFFF';
      ctx.fillText(numTxt, 0, numY);

      const subTxt = blk.armored ? '🔒 SPLIT-BEAM ME!' : `-${blk.step} per shot`;
      const pillBoxY = isWhirlwind ? 45 : 43;
      const pillTextY = isWhirlwind ? 58 : 56;
      ctx.font = '900 11px system-ui, sans-serif';
      const sw = ctx.measureText(subTxt).width + 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = bdCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(-sw / 2, pillBoxY, sw, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = blk.armored ? '#FDE047' : '#E0F2FE';
      ctx.fillText(subTxt, 0, pillTextY);
      ctx.restore();
    }

    function renderSkyBlocksAndDrops(vertClimb) {
      const aimedCloud = (isRunnerControlUnlocked() && !vertClimb && !bossFight.active && !hoopSet) ? findAimedSkyBlock() : null;
      if (aimedCloud) {
        ctx.save();
        ctx.strokeStyle = aimedCloud.armored ? 'rgba(232, 121, 249, 0.72)' : 'rgba(253, 224, 71, 0.68)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(vertClimb ? nova.x : nova.x + 28, vertClimb ? nova.y - 88 : nova.y - 68);
        ctx.lineTo(aimedCloud.x, aimedCloud.y + 44);
        ctx.stroke();
        ctx.restore();
      }
      for (const blk of skyBlocks) {
        if (!blk.done) renderSingleSkyBlock(blk, aimedCloud === blk);
      }
      for (const dp of droppingParts) {
        drawBridgePartRect(dp.x - 22, dp.y - 12, dp.kind, 44, 24);
      }
    }

    function drawGoldenRingBackHalf(ringCtx) {
      const { rx, ry, backStart, backEnd, isLit, isWrong } = ringCtx;
      if (isLit) {
        const bloom = ctx.createRadialGradient(0, 0, 8, 0, 0, 118);
        bloom.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        bloom.addColorStop(0.35, 'rgba(254, 240, 138, 0.85)');
        bloom.addColorStop(0.7, 'rgba(245, 158, 11, 0.45)');
        bloom.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = bloom;
        ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill();
      } else {
        const softGlow = ctx.createRadialGradient(0, 0, 28, 0, 0, 76);
        softGlow.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
        softGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = softGlow;
        ctx.beginPath(); ctx.arc(0, 0, 76, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = isLit ? 'rgba(254, 249, 195, 0.55)' : isWrong ? 'rgba(127, 29, 29, 0.45)' : 'rgba(15, 23, 42, 0.46)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 4, ry - 4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isLit ? '#FFFFFF' : isWrong ? '#94A3B8' : '#D97706';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, backStart, backEnd);
      ctx.stroke();

      ctx.strokeStyle = isLit ? '#FEF08A' : isWrong ? '#CBD5E1' : '#FDE047';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, backStart, backEnd);
      ctx.stroke();
    }

    function drawGoldenRingFrontHalf(ringCtx) {
      const { i, rx, ry, frontStart, frontEnd, isLit, isReveal, isWrong, vertClimb } = ringCtx;
      ctx.shadowColor = isLit ? '#FEF08A' : '#F59E0B';
      ctx.shadowBlur = isLit ? 28 : 10;

      ctx.strokeStyle = isLit ? '#FACC15' : isReveal ? '#4ADE80' : isWrong ? '#64748B' : '#B45309';
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, frontStart, frontEnd);
      ctx.stroke();

      ctx.strokeStyle = isLit ? '#FFFFFF' : isReveal ? '#BBF7D0' : isWrong ? '#CBD5E1' : '#FACC15';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, frontStart, frontEnd);
      ctx.stroke();

      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (vertClimb) ctx.ellipse(0, 2, rx, ry, 0, Math.PI * 0.12, Math.PI * 0.88);
      else ctx.ellipse(-2, 0, rx, ry, 0, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
      ctx.shadowBlur = 0;

      const spkAngle = worldClock * 3 + i * 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(Math.cos(spkAngle) * rx, Math.sin(spkAngle) * ry, isLit ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      const txt = hoopSet.options[i];
      ctx.font = '900 18.5px system-ui, sans-serif';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = isLit ? 'rgba(22, 101, 52, 0.92)' : 'rgba(15, 23, 42, 0.86)';
      ctx.strokeStyle = isLit ? '#FEF08A' : '#FACC15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-tw / 2 - 14, -17, tw + 28, 34, 17);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isLit ? '#FEF08A' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(txt, 0, 6);
    }

    function drawGoldenRingsLayer(layer, vertClimb) {
      if (!hoopSet) return;
      const ringLanesY = [178, 316, 454];
      const rx = vertClimb ? 74 : 44, ry = vertClimb ? 35 : 58;
      const backStart = vertClimb ? Math.PI : Math.PI * 0.5;
      const backEnd = vertClimb ? Math.PI * 2 : Math.PI * 1.5;
      const frontStart = vertClimb ? 0 : -Math.PI * 0.5;
      const frontEnd = vertClimb ? Math.PI : Math.PI * 0.5;

      for (let i = 0; i < 3; i++) {
        const cx = vertClimb ? VERT_RING_COLS_X[i] : hoopSet.x;
        const cy = vertClimb ? hoopSet.y : ringLanesY[i];
        const isLit = hoopSet.litIdx === i && hoopSet.wrongIdx !== i;
        const isReveal = hoopSet.litIdx === i && hoopSet.wrongIdx !== -1;
        const isWrong = hoopSet.wrongIdx === i;
        const scale = isLit ? 1.18 + Math.sin(hoopSet.glowPulse * 3) * 0.05 : 1.0;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        const ringCtx = { i, rx, ry, backStart, backEnd, frontStart, frontEnd, isLit, isReveal, isWrong, vertClimb };
        if (layer === 'back') drawGoldenRingBackHalf(ringCtx);
        else drawGoldenRingFrontHalf(ringCtx);
        ctx.restore();

        if (layer === 'front' && isLit && hoopSet.shockR > 0 && hoopSet.shockR < 260) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - hoopSet.shockR / 260);
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, cy, hoopSet.shockR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    function renderBossBeaconsAndShockHazards(vertClimb) {
      if (bossFight.subPhase !== 'arcade' && bossFight.subPhase !== 'boss-ko') {
        for (let b = 0; b < 3; b++) {
          const bx = vertClimb ? (1086 + b * 64) : (990 + b * 66);
          const by = vertClimb ? 88 : 104;
          const lit = b < bossFight.beaconsLit;
          ctx.save();
          if (lit) {
            ctx.shadowColor = '#FEF08A';
            ctx.shadowBlur = 18;
          }
          ctx.fillStyle = lit ? '#FDE047' : 'rgba(30, 41, 59, 0.85)';
          ctx.strokeStyle = lit ? '#FFFFFF' : '#64748B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(bx, by - 20);
          ctx.lineTo(bx + 15, by);
          ctx.lineTo(bx, by + 20);
          ctx.lineTo(bx - 15, by);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      for (const hz of bossFight.hazards) {
        ctx.save();
        ctx.translate(hz.x, hz.y);
        ctx.rotate(worldClock * 4);
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(0, 0, hz.r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(126, 34, 206, 0.55)';
        ctx.beginPath(); ctx.arc(0, 0, hz.r - 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.font = '900 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', 0, 5);
        ctx.restore();
      }

      if (bossFight.subPhase === 'clouds') {
        const bp = BOSS_PHASES[bossFight.phaseNum - 1];
        const cTotal = bossFight.counts.h * 100 + bossFight.counts.t * 10 + bossFight.counts.o;
        const capPct = Math.min(1, cTotal / Math.max(1, bp.target));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect(510, DECK_Y + 12, 420, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.roundRect(513, DECK_Y + 15, Math.max(0, 414 * capPct), 16, 8); ctx.fill();
      }
    }

    function drawVolleyTargetRing(vSpec, i, aimedLane, vertClimb, vLanes) {
      const rx = vertClimb ? 70 : 38;
      const ry = vertClimb ? 34 : 54;
      const rcx = vertClimb ? VERT_RING_COLS_X[i] : 885;
      const rcy = vertClimb ? 224 : vLanes[i];
      const isLit = bossFight.ringLitIdx === i;
      const isWrong = bossFight.ringWrongIdx === i;
      const isAimed = aimedLane === i;
      ctx.save();
      ctx.translate(rcx, rcy);
      if (isLit) ctx.scale(1.22, 1.22);

      if (isLit || isAimed) {
        const g = ctx.createRadialGradient(0, 0, 12, 0, 0, isLit ? 96 : 68);
        g.addColorStop(0, isLit ? 'rgba(255,255,255,0.9)' : 'rgba(253,224,71,0.28)');
        g.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, isLit ? 96 : 68, 0, Math.PI * 2); ctx.fill();
      }

      ctx.strokeStyle = isLit ? '#FFFFFF' : isWrong ? '#FB7185' : isAimed ? '#FEF08A' : '#D97706';
      ctx.lineWidth = isAimed || isLit ? 13 : 10;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

      const txt = vSpec.options[i];
      ctx.font = '900 19px system-ui, sans-serif';
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = isLit ? 'rgba(22, 101, 52, 0.94)' : 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = isAimed ? '#FEF08A' : '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-tw / 2 - 12, -16, tw + 24, 32, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(txt, 0, 6);
      ctx.restore();
    }

    function drawVolleyEquationOrb(orb) {
      if (!orb) return;
      ctx.save();
      ctx.translate(orb.x, orb.y);
      const oGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 74);
      oGlow.addColorStop(0, '#FFFFFF');
      oGlow.addColorStop(0.45, orb.state === 'returning' ? '#FDE047' : '#C084FC');
      oGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = oGlow;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = orb.state === 'returning' ? '#15803D' : '#4C1D95';
      ctx.strokeStyle = orb.state === 'returning' ? '#FEF08A' : '#F0ABFC';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.font = '900 17px system-ui, sans-serif';
      const plusParts = /(hundred|ten)/.test(orb.label) && orb.label.split(' + ').length === 3 ? orb.label.split(' + ') : null;
      if (plusParts) {
        const line1 = `${plusParts[0]} + ${plusParts[1]}`;
        const line2 = `+ ${plusParts[2]}`;
        const boxW = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 28;
        ctx.fillStyle = orb.state === 'returning' ? 'rgba(21, 128, 61, 0.96)' : 'rgba(59, 7, 100, 0.95)';
        ctx.beginPath(); ctx.roundRect(-boxW / 2, -26, boxW, 52, 18); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(line1, 0, -4);
        ctx.fillText(line2, 0, 17);
      } else {
        const otw = ctx.measureText(orb.label).width;
        if (otw > 64) {
          ctx.fillStyle = orb.state === 'returning' ? 'rgba(21, 128, 61, 0.96)' : 'rgba(59, 7, 100, 0.95)';
          ctx.beginPath(); ctx.roundRect(-otw / 2 - 14, -17, otw + 28, 34, 17); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(orb.label, 0, 6);
      }
      ctx.restore();
    }

    function renderBossVolleyStage(vertClimb) {
      const vSpec = BOSS_VOLLEYS[bossFight.volleyIdx];
      const vLanes = [178, 316, 454];
      const ncy = nova.y - 54;
      let aimedLane = 0, bestD = Infinity;
      const laneCoords = vertClimb ? VERT_RING_COLS_X : vLanes;
      const refCoord = vertClimb ? nova.x : ncy;
      laneCoords.forEach((coord, idx) => {
        const d = Math.abs(refCoord - coord);
        if (d < bestD) { bestD = d; aimedLane = idx; }
      });

      if (!vertClimb) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.68)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(nova.x + 70, ncy);
        ctx.lineTo(885, vLanes[aimedLane]);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < 3; i++) {
        drawVolleyTargetRing(vSpec, i, aimedLane, vertClimb, vLanes);
      }
      drawVolleyEquationOrb(bossFight.volleyOrb);
    }

    function drawArcadeStormBeam(bm) {
      ctx.save();
      if (bm.vertical) {
        const topY = Math.max(70, bossFight.by + 20);
        const colH = 642 - topY;
        if (bm.warnTimer > 0) {
          const blink = 0.35 + 0.45 * Math.abs(Math.sin(worldClock * 22));
          ctx.fillStyle = `rgba(244, 63, 94, ${blink * 0.3})`;
          ctx.fillRect(bm.x - bm.w / 2, topY, bm.w, colH);
          ctx.strokeStyle = `rgba(253, 224, 71, ${blink})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([14, 10]);
          ctx.beginPath(); ctx.moveTo(bm.x, topY); ctx.lineTo(bm.x, 636); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#FEF08A';
          ctx.font = '900 13px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⚠️ DODGE!', bm.x, 628);
        } else {
          ctx.shadowColor = '#E879F9';
          ctx.shadowBlur = 24;
          ctx.fillStyle = 'rgba(192, 38, 211, 0.78)';
          ctx.fillRect(bm.x - bm.w / 2, topY, bm.w, colH);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(bm.x - bm.w * 0.28, topY, bm.w * 0.56, colH);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bm.x - bm.w * 0.12, topY, bm.w * 0.24, colH);
          ctx.shadowBlur = 0;
        }
      } else if (bm.warnTimer > 0) {
        const blink = 0.35 + 0.45 * Math.abs(Math.sin(worldClock * 22));
        ctx.fillStyle = `rgba(244, 63, 94, ${blink * 0.28})`;
        ctx.fillRect(0, bm.y - bm.h / 2, bossFight.bx, bm.h);
        ctx.strokeStyle = `rgba(253, 224, 71, ${blink})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.moveTo(0, bm.y); ctx.lineTo(bossFight.bx - 40, bm.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FEF08A';
        ctx.font = '900 14px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('⚠️ STORM LASER — DODGE!', 26, bm.y - bm.h / 2 - 6);
      } else {
        ctx.shadowColor = '#E879F9';
        ctx.shadowBlur = 24;
        ctx.fillStyle = 'rgba(192, 38, 211, 0.78)';
        ctx.fillRect(0, bm.y - bm.h / 2, bossFight.bx - 20, bm.h);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(0, bm.y - bm.h * 0.28, bossFight.bx - 20, bm.h * 0.56);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, bm.y - bm.h * 0.12, bossFight.bx - 20, bm.h * 0.24);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    function drawArcadeTripleStarPowerup(p, vertClimb) {
      const px = vertClimb ? p.x + Math.sin(p.bobPhase) * 16 : p.x;
      const py = vertClimb ? p.y : p.y + Math.sin(p.bobPhase) * 16;
      ctx.save();
      ctx.translate(px, py);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.45, 'rgba(250, 204, 21, 0.72)');
      g.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.rotate(worldClock * 3.2);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let s = 0; s < 10; s++) {
        const rad = s % 2 === 0 ? 22 : 10;
        const a = (s * Math.PI) / 5 - Math.PI / 2;
        if (s === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('3X', 0, 4);
      ctx.restore();
    }

    function drawArcadeBossHazard(hz) {
      ctx.save();
      ctx.translate(hz.x, hz.y);
      if (hz.kind === 'ring') {
        ctx.rotate(worldClock * 5);
        ctx.strokeStyle = '#E879F9';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(0, 0, hz.r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(126, 34, 206, 0.65)';
        ctx.beginPath(); ctx.arc(0, 0, hz.r - 6, 0, Math.PI * 2); ctx.fill();
      } else if (hz.kind === 'spark') {
        ctx.shadowColor = '#FACC15';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#FEF08A';
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, hz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.shadowColor = '#C084FC';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#F0ABFC';
        ctx.strokeStyle = '#7E22CE';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, hz.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(0, 0, hz.r * 0.42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function drawArcadeNovaBolt(b) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx));
      if (b.kind === 'split') {
        ctx.shadowColor = '#E879F9';
        ctx.shadowBlur = 22;
        ctx.fillStyle = 'rgba(192, 132, 252, 0.85)';
        ctx.beginPath(); ctx.roundRect(-84, -12, 108, 24, 12); ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.roundRect(-66, -7, 88, 14, 7); ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.roundRect(-52, -3.5, 72, 7, 3.5); ctx.fill();
        ctx.shadowBlur = 0;

        for (const strand of [-1, 1]) {
          ctx.strokeStyle = strand === 1 ? '#FDE047' : '#F472B6';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            const px = -78 + u * 98;
            const py = Math.sin(u * 8 - worldClock * 30) * 11 * strand;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(28, 0); ctx.lineTo(10, -11); ctx.lineTo(14, 0); ctx.lineTo(10, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.roundRect(-22, -6, 36, 12, 6); ctx.fill();
        ctx.fillStyle = b.core;
        ctx.beginPath(); ctx.roundRect(-12, -3, 22, 6, 3); ctx.fill();
      }
      ctx.restore();
    }

    function renderBossArcadeStage(vertClimb) {
      for (const bm of arcadeBeams) drawArcadeStormBeam(bm);
      for (const p of arcadePowerups) drawArcadeTripleStarPowerup(p, vertClimb);
      for (const hz of arcadeHazards) drawArcadeBossHazard(hz);
      for (const b of arcadeBolts) drawArcadeNovaBolt(b);
    }

    function renderBossArenaLayer(vertClimb) {
      if (!bossFight.active) return;
      renderBossBeaconsAndShockHazards(vertClimb);
      if (bossFight.subPhase === 'volley') renderBossVolleyStage(vertClimb);
      if (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko') renderBossArcadeStage(vertClimb);
    }

    function renderGrandEndingArchAndRainbow(vertClimb) {
      if (!ending.active) return;
      if (ending.rainbowR < 1750) {
        const rCols = ['#EF4444', '#F59E0B', '#FDE047', '#22C55E', '#38BDF8', '#A855F7'];
        const rCx = vertClimb ? SKYSCRAPER_CX : 885;
        const rCy = vertClimb ? 205 : 240;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - ending.rainbowR / 1750) * 0.65;
        rCols.forEach((rc, idx) => {
          ctx.strokeStyle = rc;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(rCx, rCy, Math.max(10, ending.rainbowR - idx * 14), 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();
      }

      if (vertClimb) {
        const ay = ending.archY;
        if (ay > -160 && ay < H + 130) {
          ctx.save();
          ctx.shadowColor = '#FEF08A';
          ctx.shadowBlur = 18;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(SKYSCRAPER_L + 42, ay + 48);
          ctx.lineTo(SKYSCRAPER_L + 42, ay - 16);
          ctx.quadraticCurveTo(SKYSCRAPER_CX, ay - 82, SKYSCRAPER_R - 42, ay - 16);
          ctx.lineTo(SKYSCRAPER_R - 42, ay + 48);
          ctx.stroke();
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 4.5;
          ctx.stroke();
          ctx.shadowBlur = 0;

          if (!ending.archPassed) {
            ctx.fillStyle = '#EF4444';
            ctx.fillRect(SKYSCRAPER_L + 48, ay, SKYSCRAPER_W - 96, 12);
          }

          const crestTxt = '🏆 SKYSCRAPER SUMMIT!';
          ctx.font = '900 16px system-ui, sans-serif';
          const cw = ctx.measureText(crestTxt).width + 28;
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(SKYSCRAPER_CX - cw / 2, ay - 64, cw, 30, 15);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.textAlign = 'center';
          ctx.fillText(crestTxt, SKYSCRAPER_CX, ay - 43);
          ctx.restore();
        }
      } else if (ending.archX > -140) {
        const ax = ending.archX;
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(ax - 55, DECK_Y);
        ctx.lineTo(ax - 55, DECK_Y - 140);
        ctx.arc(ax, DECK_Y - 140, 55, Math.PI, 0);
        ctx.lineTo(ax + 55, DECK_Y);
        ctx.stroke();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 4;
        ctx.stroke();
        if (!ending.archPassed) {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(ax - 52, DECK_Y - 58, 104, 12);
        }
        ctx.restore();
      }
    }

    function renderStormCloudBossSprite(vertClimb) {
      const bImg = (ending.active || boss.mood === 'win') ? ART.bossWin : (boss.mood === 'hit' || bossFight.hitFlash > 0.15) ? ART.bossHit : ART.bossIdle;
      if (!bImg || !bImg.complete || bImg.naturalWidth <= 0) return;

      if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
        const drawBx = bossFight.bx + bossFight.recoilX;
        const drawBy = bossFight.by;
        const bossSz = vertClimb ? 152 : 206;
        const halfBoss = bossSz * 0.5;
        ctx.save();
        if (bossFight.hitFlash > 0.05) {
          ctx.shadowColor = '#FEF08A';
          ctx.shadowBlur = 28 * bossFight.hitFlash;
        }
        ctx.drawImage(bImg, drawBx - halfBoss, drawBy - halfBoss, bossSz, bossSz);
        if (bossFight.hitFlash > 0.12) {
          ctx.globalAlpha = bossFight.hitFlash * 0.55;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(drawBx, drawBy, vertClimb ? 68 : 92, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (bossFight.active) {
        if (vertClimb) {
          const gy = 82 + Math.sin(worldClock * 2.6) * 7;
          ctx.drawImage(bImg, SKYSCRAPER_CX - 63, gy - 63, 126, 126);
        } else {
          const gy = 268 + Math.sin(worldClock * 2.6) * 24;
          ctx.drawImage(bImg, 1095 - 103, gy - 103, 206, 206);
        }
        return;
      }

      if (ending.active) {
        const ex = vertClimb ? 1148 : 1060;
        const ey = vertClimb ? 195 : 165;
        const winSz = vertClimb ? 124 : 150;
        ctx.drawImage(bImg, ex - winSz * 0.5, ey + Math.sin(worldClock * 2.5) * 8, winSz, winSz);
        return;
      }

      const idleBx = vertClimb ? 1148 : boss.x;
      const idleBy = vertClimb ? 148 : boss.y;
      ctx.drawImage(bImg, idleBx - 48, idleBy + Math.sin(worldClock * 3) * 7, 96, 96);
      if (staticChargeTimer > 0 && !bossFight.active) {
        const cPulse = 1 - staticChargeTimer / 0.85;
        ctx.save();
        ctx.shadowColor = '#FEF08A';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(idleBx - 16, idleBy + 42, 24 + cPulse * 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (vertClimb) ctx.roundRect(SKYSCRAPER_CX - 158, 10, 316, 34, 12);
        else ctx.roundRect(1026, DECK_Y - 54, 238, 34, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.font = '900 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        if (vertClimb) ctx.fillText('⚡ WALL BOLT DROPPING — VAULT [SPACE]!', SKYSCRAPER_CX, 32);
        else ctx.fillText('⚡ STATIC BOLT — JUMP [SPACE]!', 1145, DECK_Y - 32);
        ctx.restore();
      }
    }

    function drawStaticBoltActionPill(boxW, boxH, topY, label) {
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-boxW * 0.5, topY, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 11.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, topY + boxH - 6);
    }

    function drawVerticalWallSurgeBolt(sb) {
      const hw = sb.halfW || 86;
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = 20;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.beginPath();
      ctx.roundRect(-hw - 8, -16, (hw + 8) * 2, 32, 16);
      ctx.fill();
      ctx.shadowBlur = 0;

      for (const [col, lw] of [['#06B6D4', 7.5], ['#FACC15', 4.5], ['#FFFFFF', 2.2]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(-hw, 0);
        for (let seg = 1; seg < 8; seg++) {
          const sx = -hw + (hw * 2 * seg) / 8;
          const sy = Math.sin(worldClock * 36 + seg * 2.3) * 8;
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(hw, 0);
        ctx.stroke();
      }

      for (const nx of [-hw, 0, hw]) {
        const nr = nx === 0 ? sb.r : 11;
        ctx.fillStyle = nx === 0 ? '#FACC15' : '#38BDF8';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(nx, 0, nr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      drawStaticBoltActionPill(124, 21, -sb.r - 28, '⚡ VAULT [SPACE]!');
    }

    function drawHorizontalDeckStaticBolt(sb) {
      const pulse = 56 + Math.sin(worldClock * 18) * 6;
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, pulse);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      halo.addColorStop(0.35, 'rgba(254, 240, 138, 0.88)');
      halo.addColorStop(0.68, 'rgba(34, 211, 238, 0.52)');
      halo.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.beginPath();
      ctx.ellipse(6, 28, 38, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const [col, wLine] of [['#38BDF8', 7], ['#FEF08A', 4.5], ['#FFFFFF', 2.2]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = wLine;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let seg = 1; seg <= 4; seg++) {
          ctx.lineTo(seg * 16, (Math.random() - 0.5) * 18);
        }
        ctx.stroke();
      }

      ctx.shadowColor = '#FEF08A';
      ctx.shadowBlur = 28;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, sb.r + 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-2, -1, sb.r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      drawStaticBoltActionPill(68, 20, -sb.r - 27, '⚡ JUMP!');
    }

    function renderStaticGroundBolts() {
      for (const sb of staticGroundBolts) {
        ctx.save();
        ctx.translate(sb.x, sb.y);
        if (sb.vert) drawVerticalWallSurgeBolt(sb);
        else drawHorizontalDeckStaticBolt(sb);
        ctx.restore();
      }
    }

    function drawNovaClimbOrRunSprite(vertClimb, climbFaceDir, vaultArc) {
      ctx.save();
      if (vertClimb) {
        const vScale = 1 + vaultArc * 0.34;
        ctx.scale(vScale, vScale);
        const onWallClimbing = nova.state === 'run' && !bossFight.active && !hoopSet && !ending.active && vaultArc < 0.05;

        if (onWallClimbing) {
          const gripBob = Math.sin(nova.animTimer * 1.4) * 3;
          const grips = [[16 * climbFaceDir, -36 + gripBob], [-14 * climbFaceDir, 28 - gripBob]];
          for (const [gx, gy] of grips) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
            ctx.strokeStyle = '#67E8F9';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(gx, gy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.scale(climbFaceDir, 1);
          ctx.rotate(-1.08);
        } else {
          const jetH = 26 + Math.sin(worldClock * 34) * 7;
          const jetG = ctx.createLinearGradient(0, 32, 0, 32 + jetH);
          jetG.addColorStop(0, '#FFFFFF');
          jetG.addColorStop(0.45, '#38BDF8');
          jetG.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = jetG;
          ctx.beginPath();
          ctx.moveTo(-12, 34);
          ctx.lineTo(12, 34);
          ctx.lineTo(0, 34 + jetH);
          ctx.closePath();
          ctx.fill();

          const spinAng = nova.climbSpinT > 0 ? (1 - nova.climbSpinT / 0.72) * Math.PI * 2 : 0;
          ctx.scale(climbFaceDir, 1);
          ctx.rotate(-1.08 + spinAng);
        }
        const vSprite = ART.novaDash || ART.nova1;
        if (vSprite && vSprite.complete && vSprite.naturalWidth > 0) ctx.drawImage(vSprite, -60, -60, 120, 120);
      } else {
        ctx.rotate(nova.rot);
        const runFrames = [ART.nova1, ART.nova2, ART.nova3, ART.nova4];
        const nSprite = nova.state !== 'run' ? ART.novaDash : runFrames[Math.floor(nova.animTimer) % 4];
        if (nSprite && nSprite.complete && nSprite.naturalWidth > 0) ctx.drawImage(nSprite, -60, -60, 120, 120);
      }
      ctx.restore();
    }

    function drawNovaFreezeCrystal(isArcadeFrozen) {
      if (!freezeState.active && !isArcadeFrozen) return;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.44)';
      ctx.strokeStyle = '#ECFEFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(48, -36);
      ctx.lineTo(42, 46);
      ctx.lineTo(0, 60);
      ctx.lineTo(-42, 46);
      ctx.lineTo(-48, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -72); ctx.lineTo(0, 60);
      ctx.moveTo(-48, -36); ctx.lineTo(42, 46);
      ctx.moveTo(48, -36); ctx.lineTo(-42, 46);
      ctx.stroke();

      if (isArcadeFrozen) {
        const fTxt = `❄️ FROZEN ${nova.arcadeFreezeTimer.toFixed(1)}s`;
        ctx.font = '900 12px system-ui, sans-serif';
        const fw = ctx.measureText(fTxt).width + 18;
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-fw / 2, -98, fw, 22, 11);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ECFEFF';
        ctx.textAlign = 'center';
        ctx.fillText(fTxt, 0, -83);
      }
      ctx.restore();
    }

    function drawNovaHexForceField() {
      if ((nova.shieldTimer || 0) <= 0) return;
      const sAlpha = Math.min(1, (nova.shieldTimer || 0) * 2.5);
      const flash = nova.shieldFlash || 0;
      const sr = 68 + flash * 6;

      ctx.save();
      const fGrad = ctx.createRadialGradient(0, 0, sr * 0.35, 0, 0, sr);
      fGrad.addColorStop(0, `rgba(56, 189, 248, ${0.04 * sAlpha})`);
      fGrad.addColorStop(0.72, `rgba(56, 189, 248, ${(0.18 + flash * 0.32) * sAlpha})`);
      fGrad.addColorStop(1, `rgba(186, 230, 253, ${(0.62 + flash * 0.35) * sAlpha})`);
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = flash > 0.2 ? '#FFFFFF' : `rgba(103, 232, 249, ${0.9 * sAlpha})`;
      ctx.lineWidth = 3 + flash * 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, sr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.35 + flash * 0.45) * sAlpha})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const a = worldClock * 2.2 + (h * Math.PI) / 3;
        const hx = Math.cos(a) * (sr * 0.78);
        const hy = Math.sin(a) * (sr * 0.78);
        if (h === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      if (flash > 0.05) {
        const ha = nova.shieldHitAngle ?? -0.35;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 7 * flash;
        ctx.beginPath();
        ctx.arc(0, 0, sr + 2, ha - 0.65, ha + 0.65);
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderNovaCharacter(vertClimb) {
      const climbFaceDir = nova.climbFace === -1 ? -1 : 1;
      for (const ai of nova.afterimages) {
        ctx.save();
        ctx.globalAlpha = (ai.life / 0.18) * 0.42;
        ctx.translate(ai.x, ai.y - 54);
        if (vertClimb) ctx.scale(climbFaceDir, 1);
        ctx.rotate((vertClimb ? -1.08 : 0) + ai.rot);
        if (ART.novaDash && ART.novaDash.complete && ART.novaDash.naturalWidth > 0) ctx.drawImage(ART.novaDash, -58, -58, 116, 116);
        ctx.restore();
      }

      const vaultArc = (vertClimb && nova.climbVaultT > 0)
        ? Math.sin(Math.min(1, Math.max(0, 1 - nova.climbVaultT / CLIMB_VAULT_DUR)) * Math.PI)
        : 0;

      if (vertClimb) {
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${0.44 - vaultArc * 0.18})`;
        ctx.beginPath();
        ctx.ellipse(nova.x + 8 + vaultArc * 34, nova.y - 48 + vaultArc * 26, 26 + vaultArc * 8, 38 + vaultArc * 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (nova.state === 'run') {
        const runIdxShadow = Math.floor(nova.animTimer) % 4;
        const shW = (runIdxShadow === 0 || runIdxShadow === 2) ? 34 : 26;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
        ctx.beginPath();
        ctx.ellipse(nova.x + 2, DECK_Y + 2, shW, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      const isArcadeFrozen = nova.arcadeFreezeTimer > 0 && bossFight.active && bossFight.subPhase === 'arcade';
      const freezeShakeX = isArcadeFrozen ? Math.sin(worldClock * 52) * 1.8 : 0;
      ctx.translate(nova.x + freezeShakeX, nova.y - 53);
      if (!isArcadeFrozen && nova.invuln > 0 && bossFight.active && bossFight.subPhase === 'arcade') {
        ctx.globalAlpha = 0.58 + 0.42 * Math.sin(worldClock * 38);
      } else if (nova.freezeImmune > 0 && !bossFight.active) {
        ctx.globalAlpha = 0.68 + 0.32 * Math.sin(worldClock * 32);
      }
      if (nova.auraTimer > 0) {
        const r = 64 + Math.sin(worldClock * 18) * 7;
        const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
        aura.addColorStop(0, 'rgba(253, 224, 71, 0.68)');
        aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }

      drawNovaClimbOrRunSprite(vertClimb, climbFaceDir, vaultArc);
      drawNovaFreezeCrystal(isArcadeFrozen);

      if (nova.muzzleFlash > 0 && bossFight.active && bossFight.subPhase === 'arcade') {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(vertClimb ? 0 : 48, vertClimb ? -56 : -2, 16 * (nova.muzzleFlash / 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
      drawNovaHexForceField();
      ctx.restore();

      if ((nova.shieldShockR || 0) > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - nova.shieldShockR / 210);
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(nova.x, nova.y - 54, nova.shieldShockR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    function renderBossShotsAndFrontPortals(vertClimb, frontPortals) {
      for (const bs of bossShots) {
        ctx.save();
        if (bs.trail.length > 1) {
          ctx.strokeStyle = bs.deflected ? '#67E8F9' : '#E879F9';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(bs.trail[0].x, bs.trail[0].y);
          for (let t = 1; t < bs.trail.length; t++) {
            ctx.lineTo(bs.trail[t].x + (Math.random() - 0.5) * 8, bs.trail[t].y + (Math.random() - 0.5) * 8);
          }
          ctx.lineTo(bs.x, bs.y);
          ctx.stroke();
        }

        ctx.shadowColor = bs.deflected ? '#FEF08A' : '#C084FC';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = bs.deflected ? '#FDE047' : '#A855F7';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(bs.x, bs.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      drawGoldenRingsLayer('front', vertClimb);
      for (const tp of frontPortals) {
        ctx.save();
        ctx.fillStyle = '#1E3A8A';
        ctx.strokeStyle = tp.neon;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(tp.tx + 9, DECK_Y - 52, 10, 52, 3);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawMegaSplitBeam(mb) {
      const alpha = Math.max(0, mb.life / mb.maxLife);
      const dx = mb.x2 - mb.x1, dy = mb.y2 - mb.y1;
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';

      ctx.shadowColor = '#E879F9';
      ctx.shadowBlur = 26;
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
      ctx.lineWidth = 36 * alpha;
      ctx.beginPath(); ctx.moveTo(mb.x1, mb.y1); ctx.lineTo(mb.x2, mb.y2); ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 18 * alpha;
      ctx.beginPath(); ctx.moveTo(mb.x1, mb.y1); ctx.lineTo(mb.x2, mb.y2); ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 8 * alpha;
      ctx.beginPath(); ctx.moveTo(mb.x1, mb.y1); ctx.lineTo(mb.x2, mb.y2); ctx.stroke();
      ctx.shadowBlur = 0;

      for (const strand of [-1, 1]) {
        ctx.strokeStyle = strand === 1 ? '#FDE047' : '#F472B6';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const u = s / 24;
          const wave = Math.sin(u * 14 - worldClock * 32) * 18 * alpha * strand;
          const px = mb.x1 + dx * u - Math.sin(ang) * wave;
          const py = mb.y1 + dy * u + Math.cos(ang) * wave;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(mb.x1, mb.y1, 22 * alpha, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 5 * alpha;
      ctx.beginPath(); ctx.arc(mb.x2, mb.y2, mb.shockR, 0, Math.PI * 2); ctx.stroke();
      for (let r = 0; r < 6; r++) {
        const ra = (r * Math.PI) / 3 + (1 - alpha) * 1.1;
        ctx.beginPath();
        ctx.moveTo(mb.x2 + Math.cos(ra) * 18, mb.y2 + Math.sin(ra) * 18);
        ctx.lineTo(mb.x2 + Math.cos(ra) * (58 + (1 - alpha) * 70), mb.y2 + Math.sin(ra) * (58 + (1 - alpha) * 70));
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderBeamsShardsArcsAndParticles() {
      for (const ls of laserShots) {
        ctx.strokeStyle = ls.color;
        ctx.lineWidth = 6 * (ls.life / 0.16);
        ctx.beginPath(); ctx.moveTo(ls.x1, ls.y1); ctx.lineTo(ls.x2, ls.y2); ctx.stroke();
      }
      for (const mb of megaSplitBeams) drawMegaSplitBeam(mb);

      for (const sh of armorShards) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sh.life / sh.maxLife);
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.fillStyle = sh.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -sh.size);
        ctx.lineTo(sh.size * 0.75, 0);
        ctx.lineTo(0, sh.size);
        ctx.lineTo(-sh.size * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const ea of electricArcs) {
        const tx = ea.targetBlk ? ea.targetBlk.x : ea.x1;
        const ty = ea.targetBlk ? ea.targetBlk.y : ea.y1;
        const alpha = Math.max(0, ea.life / ea.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = ea.color;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = ea.color;
        ctx.lineWidth = 5.5 * alpha;
        ctx.beginPath();
        ctx.moveTo(ea.x1, ea.y1);
        for (let s = 1; s < 9; s++) {
          const u = s / 9;
          ctx.lineTo(ea.x1 + (tx - ea.x1) * u + (Math.random() - 0.5) * 38, ea.y1 + (ty - ea.y1) * u + (Math.random() - 0.5) * 38);
        }
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2 * alpha;
        ctx.stroke();
        ctx.restore();
      }

      for (const er of electricRings) {
        if (!er.blk) continue;
        const alpha = Math.max(0, er.life / er.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 4.5 * alpha;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(er.blk.x, er.blk.y, er.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const ft of floatTexts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / 0.35));
        ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    function hqCard(key, tag, palette, copy, cheer = false) {
      return {
        key,
        tag,
        tagBg: palette[0],
        glow: palette[1],
        lead: copy.lead,
        pill: copy.pill,
        pillBg: palette[2],
        pillFg: palette[3] || '#FFFFFF',
        tail: copy.tail ?? '',
        cheer
      };
    }

    function buildBossOrEndingHqMsg(vertClimb) {
      const greenGold = ['#15803D', '#FACC15', '#F59E0B', '#0F172A'];
      if (ending.active) {
        if (ending.archPassed) {
          const heroPill = vertClimb ? 'SKYSCRAPER HERO!' : chapterNum === 2 ? 'CITY SKYLINE HERO!' : 'SKYBRIDGE HERO!';
          return hqCard('ending-passed', '🏆 CHAMPION FINISH! · LEO @ HQ', greenGold, {
            lead: 'CHAMPION FINISH!! Way to go, Nova —',
            pill: heroPill
          }, true);
        }
        const endLead = vertClimb
          ? 'WE REACHED THE SUMMIT! Boost up through the'
          : chapterNum === 2
            ? 'EVERY CITY SKYLINE IS SAFE! Sprint through the'
            : 'WE SAVED SKYBRIDGE CITY! Sprint through the';
        return hqCard('ending', '🌈 MISSION COMPLETE · LEO @ HQ', greenGold, {
          lead: endLead,
          pill: vertClimb ? 'SUMMIT ARCH!' : 'GOLDEN ARCH!'
        }, true);
      }

      if (bossFight.active && bossFight.subPhase === 'boss-ko') {
        return hqCard('boss-ko', '🌈 STORM CHARGE CLEARED — SUNNY SKY!! · LEO @ HQ', greenGold, {
          lead: 'STORM CLOUD IS TURNING SUNNY —',
          pill: '+1,000 SUNNY CLEAR!'
        }, true);
      }

      if (bossFight.active && bossFight.subPhase === 'arcade') {
        const chMeta = CHAPTER_META[chapterNum];
        if (nova.arcadeFreezeTimer > 0) {
          return hqCard(`arcade-frozen-${chapterNum}`, '❄️⚡ STATIC HIT! · NOVA FROZEN FOR 1 SECOND!', ['#0284C7', '#67E8F9', '#0284C7'], {
            lead: 'Hold tight — thawing out in',
            pill: `${nova.arcadeFreezeTimer.toFixed(1)}s`,
            tail: 'then dodge & blast!'
          });
        }
        const arcLead = nova.tripleTimer > 0
          ? 'TRIPLE BLASTER ACTIVE! Drain the'
          : (vertClimb ? 'Rooftop showdown — aim UP & drain the' : 'No math left — maneuver & shoot the');
        return hqCard(`arcade-${chapterNum}-${nova.tripleTimer > 0 ? '3x' : 'std'}`, `🎮 ARCADE BOSS · ${chMeta.bossName}`, ['#E11D48', '#FACC15', '#E11D48'], {
          lead: arcLead,
          pill: 'BOSS LIFE BAR',
          tail: 'to ZERO!'
        }, nova.tripleTimer > 0);
      }

      if (bossFight.active && bossFight.subPhase === 'volley') {
        const vSpec = BOSS_VOLLEYS[bossFight.volleyIdx];
        const moveDir = vertClimb ? 'LEFT / RIGHT' : 'UP / DOWN';
        return hqCard(`volley-${bossFight.volleyIdx}-${bossFight.ringWrongIdx}`, `🛡️ BOSS VOLLEY ${bossFight.volleyIdx + 1}/${BOSS_VOLLEYS.length} · MOVE ${moveDir}!`, ['#7C3AED', '#FACC15', '#1D4ED8'], {
          lead: vertClimb ? 'Deflect UP' : 'Deflect',
          pill: vSpec.orbLabel,
          tail: 'into its Ring!'
        });
      }
      return null;
    }

    function buildRingOrCloudBossHqMsg(vertClimb) {
      if (hoopSet) {
        const rNum = (hoopSet.ringIdx ?? 0) + 1;
        const rTot = hoopSet.ringTotal ?? 1;
        if (hoopSet.solved) {
          return hqCard(`ring-ok-${waveIdx}-${rNum}-${bossFight.phaseNum}`, `✨ GOLDEN RING ${rNum}/${rTot} LIT UP! · LEO @ HQ`, ['#15803D', '#FACC15', '#F59E0B', '#0F172A'], {
            lead: rNum < rTot ? `BULLSEYE! Ring ${rNum + 1}/${rTot} incoming —` : 'ALL 3 RINGS CLEARED! Force-Field —',
            pill: '+120 BONUS!'
          }, true);
        }
        const cleanPrompt = hoopSet.pill || hoopSet.prompt
          .replace(/^(SUN-BEACON #\d:\s*)?(JUMP|FLY|LEAP)\s+THROUGH\s+(THE\s+|AN\s+)?/i, '')
          .replace(/^WHICH\s+/i, '')
          .replace(/[!?]+$/, '');
        const ringTag = hoopSet.wrongIdx !== -1
          ? `🔄 RING ${rNum}/${rTot} RE-SCROLLING · NEW LANE ORDER!`
          : `✨ GOLDEN RINGS ${rNum}/${rTot} · STEER ${vertClimb ? 'LEFT / RIGHT' : 'UP / DOWN'}!`;
        return hqCard(`ring-${waveIdx}-${rNum}-${bossFight.phaseNum}-${hoopSet.wrongIdx}`, ringTag, ['#D97706', '#FACC15', '#F59E0B', '#0F172A'], {
          lead: vertClimb ? 'Boost Nova up through' : 'Fly Nova through',
          pill: cleanPrompt,
          tail: '!'
        });
      }

      if (bossFight.active && bossFight.subPhase === 'clouds') {
        const bp = BOSS_PHASES[bossFight.phaseNum - 1];
        const bc = bossFight.counts;
        const bTotal = bc.h * 100 + bc.t * 10 + bc.o;
        const armBlk = skyBlocks.find((b) => !b.done && b.armored);
        if (bTotal > bp.target || bc.h > bp.caps.h || bc.t > bp.caps.t) {
          return hqCard(`boss-over-${bossFight.phaseNum}`, '⚠️ DECOY CLOUD HIT! · LEO @ HQ', ['#E11D48', '#FB7185', '#E11D48'], {
            lead: 'Whoa, decoy cloud! Click',
            pill: '↶ UNDO EXTRA [R]',
            tail: 'right now!'
          });
        }
        if (armBlk) {
          return hqCard(`boss-arm-${bossFight.phaseNum}`, `🚨 BOSS ROUND ${bossFight.phaseNum}/3 · SPLIT-BEAM FIRST!`, ['#7C3AED', '#E879F9', '#7C3AED'], {
            lead: `Hit purple [${armBlk.val}] with ⚡ SPLIT-BEAM [Space] for`,
            pill: String(bp.target),
            tail: '!'
          });
        }
        return hqCard(`boss-cld-${bossFight.phaseNum}`, `🚨 STORM SPIRE BOSS · ROUND ${bossFight.phaseNum}/3`, ['#7C3AED', '#C084FC', '#1D4ED8'], {
          lead: 'Zap the storm clouds down to 0 for Beacon',
          pill: bp.bp,
          tail: '!'
        });
      }
      return null;
    }

    function buildWaveHqMsg(w, vertClimb) {
      if (freezeState.active && freezeState.spec) {
        return hqCard(`frozen-${freezeState.spec.key}`, '❄️⚡ NOVA STATIC-FROZEN! · SOLVE TO SHATTER!', ['#0284C7', '#67E8F9', '#F59E0B', '#0F172A'], {
          lead: 'Solve the popup problem to break free & remember:',
          pill: vertClimb ? 'VAULT [SPACE]' : 'JUMP [SPACE]',
          tail: vertClimb ? 'over Wall Bolts!' : 'over Static Bolts!'
        });
      }
      if (chasm && chasm.locked) {
        const lockTag = vertClimb ? '🏢 FLOOR UNLOCKED! · LEO @ HQ' : chapterNum === 2 ? '🛡️ SKYLINE PROTECTED! · LEO @ HQ' : '✅ BRIDGE BUILT! · LEO @ HQ';
        const lockLead = vertClimb
          ? 'Floor unlocked, Nova! Climb up into'
          : chapterNum === 2
            ? 'City skyline shielded, Nova! Get ready for'
            : 'Awesome bridge, Nova! Get ready for';
        return hqCard(`locked-${waveIdx}`, lockTag, ['#15803D', '#4ADE80', '#F59E0B', '#0F172A'], {
          lead: lockLead,
          pill: '3 GOLDEN RING SETS!'
        }, true);
      }

      const armBlk = skyBlocks.find((b) => !b.done && b.armored);
      const isReadingForm = w.bp.startsWith('"') || w.bp.includes('+');
      const cleanBp = (w.caps.h < 10 || w.caps.t < 30) ? String(w.target) : w.bp;
      if (autoResetNotice.timer > 0) {
        const isSplitErr = autoResetNotice.reason === 'wrong-split' || autoResetNotice.reason === 'no-split-needed';
        const nounCap = chapterNum === 2 ? 'Whirlwinds' : 'Clouds';
        const rstTag = isSplitErr
          ? '⚡ AUTO-RESET! · WRONG SPLIT-BEAM TARGET'
          : (chapterNum === 2 ? '⚡ AUTO-RESET! · EXTRA WHIRLWIND HIT' : '⚡ AUTO-RESET! · EXTRA CLOUD HIT');
        const rstLead = isSplitErr
          ? (armBlk ? `Only Split-Beam purple [${armBlk.val}]! ${nounCap} reset for` : `No Split-Beam needed! ${nounCap} reset for`)
          : `${nounCap} auto-reset! Skip decoys & zap to 0 for`;
        return hqCard(`autoreset-${waveIdx}-${autoResetNotice.reason}`, rstTag, ['#E11D48', '#FB7185', '#E11D48'], {
          lead: rstLead,
          pill: cleanBp,
          tail: '!'
        });
      }
      if (armBlk) {
        return hqCard(`arm-${waveIdx}`, `⚡ SPLIT-BEAM NEEDED · WAVE ${w.wave}`, ['#7C3AED', '#E879F9', '#7C3AED'], {
          lead: `Press ⚡ SPLIT-BEAM [S / Down] on purple [${armBlk.val}] for`,
          pill: String(w.target),
          tail: '!'
        });
      }
      const waveLead = vertClimb
        ? 'Zap clouds & whirlwinds to 0 to unlock'
        : chapterNum === 2
          ? (isReadingForm ? 'Zap whirlwinds to shield the city skyline:' : 'Zap lightning whirlwinds to 0 to shield')
          : (isReadingForm ? 'Read carefully & zap clouds to build' : 'Shoot the thunderclouds to 0 to build');
      return hqCard(`wave-${waveIdx}`, `📡 LEO @ HQ · ${vertClimb ? 'FLOOR' : 'WAVE'} ${w.wave} INSTRUCTIONS`, ['#0284C7', '#38BDF8', '#1D4ED8'], {
        lead: waveLead,
        pill: cleanBp,
        tail: '!'
      });
    }

    function buildHqMsg(w, vertClimb) {
      return buildBossOrEndingHqMsg(vertClimb) || buildRingOrCloudBossHqMsg(vertClimb) || buildWaveHqMsg(w, vertClimb);
    }

    function wrapCanvasWords(rawText, maxW, fontSpec) {
      const clean = String(rawText || '').trim();
      if (!clean) return [];
      ctx.font = fontSpec;
      const words = clean.split(/\s+/);
      const lines = [];
      let cur = '';
      for (const wd of words) {
        const cand = cur ? `${cur} ${wd}` : wd;
        if (cur && ctx.measureText(cand).width > maxW) {
          lines.push(cur);
          cur = wd;
        } else {
          cur = cand;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    }

    function drawLeoHologramPortrait(hq, pCx, pCy, pR) {
      ctx.save();
      ctx.save();
      ctx.translate(pCx, pCy);
      ctx.rotate(worldClock * 0.9);
      ctx.strokeStyle = hqComms.popTimer > 0 ? '#FDE047' : hq.glow;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 8]);
      ctx.beginPath(); ctx.arc(0, 0, pR + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath(); ctx.arc(pCx, pCy, pR, 0, Math.PI * 2);
      const pGrad = ctx.createRadialGradient(pCx, pCy - 8, 6, pCx, pCy, pR);
      pGrad.addColorStop(0, '#0EA5E9');
      pGrad.addColorStop(0.7, '#1E3A8A');
      pGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.clip();
      const scanY = pCy - pR + ((worldClock * 55) % (pR * 2));
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.fillRect(pCx - pR, scanY, pR * 2, 6);
      ctx.restore();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(pCx, pCy, pR, 0, Math.PI * 2); ctx.stroke();

      const useCheer = hq.cheer || hqComms.cheerTimer > 0;
      const leoImg = useCheer ? ART.leoCheer : ART.leoTalk;
      const leoBob = hqComms.talkTimer > 0 ? Math.abs(Math.sin(worldClock * 18)) * 4 : Math.sin(worldClock * 3.2) * 1.8;
      if (leoImg && leoImg.complete && leoImg.naturalWidth > 0) {
        ctx.drawImage(leoImg, pCx - 50, pCy - 54 - leoBob, 100, 100);
      }

      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(pCx - 38, pCy + 34, 76, 19, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('📡 LEO · HQ', pCx, pCy + 47);
      ctx.restore();
    }

    function measureVerticalHqCard(hq, innerMaxW) {
      const tagSegments = String(hq.tag || '').split(' · ');
      const tagLines = [];
      for (const seg of tagSegments) {
        for (const wl of wrapCanvasWords(seg, innerMaxW - 14, '900 11px system-ui, sans-serif')) tagLines.push(wl);
      }
      const leadLines = wrapCanvasWords(hq.lead, innerMaxW, '900 16.5px system-ui, sans-serif');
      let pillFontPx = 19.5;
      let pillLines = [String(hq.pill || '')];
      while (pillFontPx >= 13.5) {
        pillLines = wrapCanvasWords(hq.pill, innerMaxW - 18, `900 ${pillFontPx}px system-ui, sans-serif`);
        ctx.font = `900 ${pillFontPx}px system-ui, sans-serif`;
        const widest = pillLines.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 0);
        if (widest <= innerMaxW - 16 && pillLines.length <= 3) break;
        pillFontPx -= 1;
      }
      const tailClean = String(hq.tail || '').trim();
      const tailLines = (tailClean && tailClean !== '!') ? wrapCanvasWords(tailClean, innerMaxW, '900 16.5px system-ui, sans-serif') : [];
      return { tagLines, leadLines, pillLines, pillFontPx, tailLines };
    }

    function traceVerticalHqBubble(bx, by, bw, bh, pCx) {
      const r = 16;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(pCx - 13, by);
      ctx.lineTo(pCx, by - 14);
      ctx.lineTo(pCx + 13, by);
      ctx.lineTo(bx + bw - r, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
      ctx.lineTo(bx + bw, by + bh - r);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
    }

    function drawVerticalHqSpeechCard(hq, pCx, popScale) {
      const bx = 14, by = 134, bw = 232;
      const { tagLines, leadLines, pillLines, pillFontPx, tailLines } = measureVerticalHqCard(hq, bw - 28);
      const tagBoxH = 10 + tagLines.length * 15;
      const leadBlockH = leadLines.length * 21;
      const pillLineH = pillFontPx + 5;
      const pillBoxH = 14 + pillLines.length * pillLineH;
      const tailBlockH = tailLines.length > 0 ? (8 + tailLines.length * 21) : 0;
      const bh = 14 + tagBoxH + 12 + leadBlockH + 10 + pillBoxH + tailBlockH + 16;

      ctx.save();
      ctx.translate(bx + bw * 0.5, by + bh * 0.35);
      ctx.scale(popScale, popScale);
      ctx.translate(-(bx + bw * 0.5), -(by + bh * 0.35));

      ctx.shadowColor = hqComms.popTimer > 0 ? '#FDE047' : hq.glow;
      ctx.shadowBlur = hqComms.popTimer > 0 ? 20 : 12;
      const bubGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      bubGrad.addColorStop(0, '#FFFFFF');
      bubGrad.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = bubGrad;
      traceVerticalHqBubble(bx, by, bw, bh, pCx);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = 6;
      ctx.strokeStyle = hqComms.popTimer > 0 ? '#FACC15' : hq.glow;
      ctx.stroke();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      let curY = by + 12;
      ctx.fillStyle = hq.tagBg;
      ctx.beginPath(); ctx.roundRect(bx + 10, curY, bw - 20, tagBoxH, 10); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      tagLines.forEach((ln, idx) => ctx.fillText(ln, bx + bw / 2, curY + 16 + idx * 15));
      curY += tagBoxH + 12;

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 16.5px system-ui, sans-serif';
      leadLines.forEach((ln, idx) => ctx.fillText(ln, bx + bw / 2, curY + 15 + idx * 21));
      curY += leadBlockH + 10;

      ctx.fillStyle = hq.pillBg;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(bx + 11, curY, bw - 22, pillBoxH, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hq.pillFg;
      ctx.font = `900 ${pillFontPx}px system-ui, sans-serif`;
      pillLines.forEach((ln, idx) => ctx.fillText(ln, bx + bw / 2, curY + pillFontPx + 3 + idx * pillLineH));
      curY += pillBoxH;

      if (tailLines.length > 0) {
        curY += 8;
        ctx.fillStyle = '#0F172A';
        ctx.font = '900 16.5px system-ui, sans-serif';
        tailLines.forEach((ln, idx) => ctx.fillText(ln, bx + bw / 2, curY + 15 + idx * 21));
      }
      ctx.restore();
    }

    function traceHorizontalHqBubble(bx, by, bw, bh) {
      const r = 18;
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.lineTo(bx + bw - r, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
      ctx.lineTo(bx + bw, by + bh - r);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
      ctx.lineTo(bx + r, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
      ctx.lineTo(bx, by + 67);
      ctx.lineTo(bx - 20, by + 56);
      ctx.lineTo(bx, by + 45);
      ctx.lineTo(bx, by + r);
      ctx.quadraticCurveTo(bx, by, bx + r, by);
      ctx.closePath();
    }

    function drawHorizontalHqSpeechBanner(hq, popScale) {
      const bx = 128, by = 10, bw = 824, bh = 90;
      ctx.save();
      ctx.translate(bx + bw * 0.25, by + bh * 0.5);
      ctx.scale(popScale, popScale);
      ctx.translate(-(bx + bw * 0.25), -(by + bh * 0.5));

      ctx.shadowColor = hqComms.popTimer > 0 ? '#FDE047' : hq.glow;
      ctx.shadowBlur = hqComms.popTimer > 0 ? 22 : 12;
      const bubGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
      bubGrad.addColorStop(0, '#FFFFFF');
      bubGrad.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = bubGrad;
      traceHorizontalHqBubble(bx, by, bw, bh);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.lineWidth = 6.5;
      ctx.strokeStyle = hqComms.popTimer > 0 ? '#FACC15' : hq.glow;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      const maxTagW = bw - 56;
      let tagPx = 12.5;
      while (tagPx > 9.5) {
        ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
        if (ctx.measureText(hq.tag).width <= maxTagW) break;
        tagPx -= 0.5;
      }
      ctx.font = `900 ${tagPx}px system-ui, sans-serif`;
      const tagW = Math.min(bw - 32, ctx.measureText(hq.tag).width + 24);
      ctx.fillStyle = hq.tagBg;
      ctx.beginPath(); ctx.roundRect(bx + 16, by + 8, tagW, 23, 11); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(hq.tag, bx + 28, by + 24, tagW - 24);

      let fSize = 23, leadW = 0, pillW = 0, tailW = 0;
      while (fSize >= 16) {
        ctx.font = `900 ${fSize}px system-ui, sans-serif`;
        leadW = ctx.measureText(hq.lead + ' ').width;
        ctx.font = `900 ${fSize + 2}px system-ui, sans-serif`;
        pillW = ctx.measureText(hq.pill).width + 26;
        ctx.font = `900 ${fSize}px system-ui, sans-serif`;
        tailW = hq.tail ? ctx.measureText(' ' + hq.tail).width : 0;
        if (leadW + pillW + tailW <= bw - 36) break;
        fSize -= 1;
      }

      const rowY = by + 68;
      let curX = bx + 18;
      ctx.font = `900 ${fSize}px system-ui, sans-serif`;
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText(hq.lead + ' ', curX, rowY);
      curX += leadW;

      ctx.fillStyle = hq.pillBg;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(curX, rowY - fSize - 4, pillW, fSize + 15, 10); ctx.fill(); ctx.stroke();

      ctx.font = `900 ${fSize + 2}px system-ui, sans-serif`;
      ctx.fillStyle = hq.pillFg;
      ctx.textAlign = 'center';
      ctx.fillText(hq.pill, curX + pillW / 2, rowY + 1);
      curX += pillW;

      if (hq.tail) {
        ctx.font = `900 ${fSize}px system-ui, sans-serif`;
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'left';
        ctx.fillText(' ' + hq.tail, curX, rowY);
      }
      ctx.restore();
    }

    function renderLeoHqComms(w, vertClimb) {
      const hq = buildHqMsg(w, vertClimb);
      if (hq.key !== hqComms.lastKey) {
        if (hqComms.lastKey !== '') sfxComms();
        hqComms.lastKey = hq.key;
        hqComms.popTimer = 0.44;
        hqComms.talkTimer = 1.3;
      }
      const pCx = vertClimb ? 130 : 64;
      const pCy = vertClimb ? 64 : 57;
      const pR = vertClimb ? 45 : 44;
      drawLeoHologramPortrait(hq, pCx, pCy, pR);

      const popScale = hqComms.popTimer > 0 ? 1 + Math.sin((hqComms.popTimer / 0.44) * Math.PI) * 0.048 : 1;
      if (vertClimb) drawVerticalHqSpeechCard(hq, pCx, popScale);
      else drawHorizontalHqSpeechBanner(hq, popScale);
    }

    function renderTopRightScorePill(vertClimb) {
      const scX = vertClimb ? 1032 : 968;
      const scW = vertClimb ? 236 : 294;
      const scCx = scX + scW / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = bossFight.active ? '#C084FC' : '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(scX, 14, scW, 48, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.font = vertClimb ? '900 15.5px system-ui, sans-serif' : '900 18.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
        ctx.fillText(`ARCADE BOSS · ${score}`, scCx, 44);
      } else if (bossFight.active) {
        const sunTxt = `${'☀️'.repeat(bossFight.beaconsLit)}${'○'.repeat(3 - bossFight.beaconsLit)}`;
        ctx.fillText(`BEACONS ${sunTxt} · ${score}`, scCx, 44);
      } else {
        ctx.fillText(`STREAK ${streak}x · SCORE ${score}`, scCx, 44);
      }
      ctx.restore();
    }

    function drawArcadeShieldsGauge(vertClimb) {
      const shX = vertClimb ? 1032 : 36;
      const shY = vertClimb ? 72 : 108;
      const shW = vertClimb ? 236 : 258;
      const shH = 34;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = nova.tripleTimer > 0 ? '#FACC15' : '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(shX, shY, shW, shH, 11); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.font = '900 11.5px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('SHIELDS', shX + 10, shY + 22);
      const pipStartX = shX + (vertClimb ? 68 : 72);
      const pipStep = vertClimb ? 11.5 : 13;
      const pipW = vertClimb ? 8.5 : 9.5;
      for (let s = 0; s < MAX_ARCADE_SHIELDS; s++) {
        const on = s < nova.arcadeShields;
        const sx = pipStartX + s * pipStep;
        ctx.fillStyle = on ? '#38BDF8' : 'rgba(51, 65, 85, 0.7)';
        ctx.strokeStyle = on ? '#FEF08A' : '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(sx, shY + 8, pipW, 18, 3.5); ctx.fill(); ctx.stroke();
      }
      if (nova.arcadeFreezeTimer > 0) {
        ctx.fillStyle = '#67E8F9';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`❄️ ${nova.arcadeFreezeTimer.toFixed(1)}s`, shX + shW - 8, shY + 22);
      } else if (nova.tripleTimer > 0) {
        ctx.fillStyle = '#FACC15';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`3X ${Math.ceil(nova.tripleTimer)}s`, shX + shW - 8, shY + 22);
      }
    }

    function drawArcadeFiveStackBossBar(vertClimb, chMeta, barState) {
      const { activeBarIdx, curBarPct, curLagPct, barPalettes, curPal } = barState;
      const barX = vertClimb ? 272 : 308, barY = vertClimb ? 12 : 108;
      const barW = vertClimb ? 736 : 644, barH = 34;

      ctx.shadowColor = bossFight.hitFlash > 0.1 ? '#FEF08A' : curPal.glow;
      ctx.shadowBlur = bossFight.hitFlash > 0.1 ? 18 : 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = bossFight.hitFlash > 0.15 ? '#FFFFFF' : curPal.border;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 12); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      const innerX = barX + 5, innerY = barY + 5, innerW = barW - 10, innerH = barH - 10;
      if (activeBarIdx >= 2) {
        const nextPal = barPalettes[activeBarIdx - 1];
        const underGrad = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY);
        underGrad.addColorStop(0, nextPal.u0);
        underGrad.addColorStop(1, nextPal.u1);
        ctx.fillStyle = underGrad;
        ctx.beginPath(); ctx.roundRect(innerX, innerY, innerW, innerH, 8); ctx.fill();
      }
      if (curLagPct > 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.roundRect(innerX, innerY, innerW * curLagPct, innerH, 8); ctx.fill();
      }
      if (curBarPct > 0) {
        const hpGrad = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY);
        hpGrad.addColorStop(0, curPal.c0);
        hpGrad.addColorStop(1, curPal.c1);
        ctx.fillStyle = hpGrad;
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

      ctx.font = '900 13.5px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.5;
      ctx.strokeText(`×${activeBarIdx}`, innerX + 66, barY + 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`×${activeBarIdx}`, innerX + 66, barY + 22);

      ctx.font = '900 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      const barTitle = bossFight.subPhase === 'boss-ko' ? `🌈 ${chMeta.bossName} — SUNNY!!` : `⚡ ${chMeta.bossName}`;
      ctx.strokeText(barTitle, barX + barW / 2, barY + 22);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(barTitle, barX + barW / 2, barY + 22);

      ctx.font = '900 12.5px system-ui, sans-serif';
      ctx.textAlign = 'right';
      const hpDisp = Number.isInteger(bossFight.hp) ? String(bossFight.hp) : bossFight.hp.toFixed(1);
      const hpNumTxt = `${hpDisp} / ${bossFight.maxHp}`;
      ctx.strokeText(hpNumTxt, barX + barW - 14, barY + 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(hpNumTxt, barX + barW - 14, barY + 22);
    }

    function drawArcadeSplitCooldownGauge(vertClimb) {
      const sbX = vertClimb ? 1032 : 968, sbY = vertClimb ? 116 : 108;
      const sbW = vertClimb ? 236 : 294, sbH = 34;
      const sbReady = nova.arcadeSplitCd <= 0;
      const sbPct = sbReady ? 1 : Math.max(0, Math.min(1, 1 - nova.arcadeSplitCd / 3.0));
      ctx.shadowColor = sbReady ? '#E879F9' : 'transparent';
      ctx.shadowBlur = sbReady ? 12 : 0;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = sbReady ? '#F0ABFC' : '#64748B';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(sbX, sbY, sbW, sbH, 11); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;

      if (sbPct > 0) {
        const sbGrad = ctx.createLinearGradient(sbX + 4, sbY, sbX + sbW - 4, sbY);
        sbGrad.addColorStop(0, sbReady ? '#7C3AED' : 'rgba(124, 58, 237, 0.55)');
        sbGrad.addColorStop(1, sbReady ? '#EC4899' : 'rgba(56, 189, 248, 0.55)');
        ctx.fillStyle = sbGrad;
        ctx.beginPath(); ctx.roundRect(sbX + 4, sbY + 4, (sbW - 8) * sbPct, sbH - 8, 8); ctx.fill();
      }
      ctx.font = vertClimb ? '900 10.8px system-ui, sans-serif' : '900 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 3.2;
      const sbLabel = sbReady ? '⚡ SPLIT-BEAM [RIGHT-CLICK]: READY!' : `⚡ SPLIT-BEAM COOLDOWN: ${nova.arcadeSplitCd.toFixed(1)}s`;
      ctx.strokeText(sbLabel, sbX + sbW / 2, sbY + 21);
      ctx.fillStyle = sbReady ? '#FEF08A' : '#E2E8F0';
      ctx.fillText(sbLabel, sbX + sbW / 2, sbY + 21);
    }

    function renderArcadeBossHud(vertClimb) {
      if (!bossFight.active || (bossFight.subPhase !== 'arcade' && bossFight.subPhase !== 'boss-ko')) return;
      const chMeta = CHAPTER_META[chapterNum];
      const unitBarHp = Math.max(1, bossFight.barHp || chMeta.barHp || Math.round(bossFight.maxHp / 5));
      const activeBarIdx = bossFight.hp <= 0 ? 0 : Math.min(5, Math.ceil(bossFight.hp / unitBarHp));
      const barBaseHp = activeBarIdx > 0 ? (activeBarIdx - 1) * unitBarHp : 0;
      const hpInBar = activeBarIdx > 0 ? (bossFight.hp - barBaseHp) : 0;
      const curBarPct = Math.max(0, Math.min(1, hpInBar / unitBarHp));
      const lagInBar = activeBarIdx > 0 ? Math.max(hpInBar, bossFight.displayHp - barBaseHp) : 0;
      const curLagPct = Math.max(curBarPct, Math.min(1, lagInBar / unitBarHp));

      const barPalettes = {
        1: { c0: '#DC2626', c1: '#FB7185', u0: 'rgba(153, 27, 27, 0.80)', u1: 'rgba(220, 38, 38, 0.85)', border: '#FB7185', glow: '#F43F5E' },
        2: { c0: '#D97706', c1: '#FEF08A', u0: 'rgba(180, 83, 9, 0.78)', u1: 'rgba(245, 158, 11, 0.84)', border: '#FACC15', glow: '#F59E0B' },
        3: { c0: '#10B981', c1: '#84CC16', u0: 'rgba(5, 150, 105, 0.78)', u1: 'rgba(16, 185, 129, 0.84)', border: '#4ADE80', glow: '#10B981' },
        4: { c0: '#2563EB', c1: '#38BDF8', u0: 'rgba(29, 78, 216, 0.78)', u1: 'rgba(56, 189, 248, 0.84)', border: '#38BDF8', glow: '#0EA5E9' },
        5: { c0: '#9333EA', c1: '#F472B6', u0: 'rgba(126, 34, 206, 0.78)', u1: 'rgba(232, 121, 249, 0.84)', border: '#E879F9', glow: '#C084FC' }
      };
      const curPal = barPalettes[activeBarIdx] || barPalettes[1];

      ctx.save();
      drawArcadeShieldsGauge(vertClimb);
      drawArcadeFiveStackBossBar(vertClimb, chMeta, { activeBarIdx, curBarPct, curLagPct, barPalettes, curPal });
      drawArcadeSplitCooldownGauge(vertClimb);
      ctx.restore();
    }

    function drawFooterBannerText(text, fontPx) {
      ctx.fillStyle = '#FEF08A';
      ctx.font = `900 ${fontPx}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(text, W / 2, 687);
    }

    function drawLeftFooterLine(text, x, y, color, weightAndSize) {
      ctx.fillStyle = color;
      ctx.font = `${weightAndSize} system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(text, x, y);
    }

    function renderRunnerActionPadsAndHints(w, vertClimb) {
      const splitAvailable = skyBlocks.some((b) => b.needsSplit && b.armored && !b.splitUsed && !b.done && !b.plunging);
      const cCur = chasm ? chasm.counts : { h: 0, t: 0, o: 0 };
      const curBuilt = cCur.h * 100 + cCur.t * 10 + cCur.o;
      const needResetGlow = chasm && (curBuilt > w.target || cCur.h > w.caps.h || cCur.t > w.caps.t || cCur.o > w.caps.o);
      for (const pad of getActivePads()) {
        ctx.save();
        const isSplitPad = pad.id === 'split';
        const isResetPad = pad.id === 'reset';
        if (isSplitPad && !splitAvailable) ctx.globalAlpha = 0.38;
        if (isSplitPad && splitAvailable) {
          ctx.shadowColor = '#E879F9';
          ctx.shadowBlur = 16;
        } else if (isResetPad && needResetGlow) {
          ctx.shadowColor = '#FB7185';
          ctx.shadowBlur = 18;
        }
        ctx.fillStyle = (isSplitPad && !splitAvailable) ? '#334155' : (isResetPad && needResetGlow) ? '#E11D48' : pad.color;
        ctx.strokeStyle = (isSplitPad && splitAvailable) ? '#FDE047' : (isResetPad && needResetGlow) ? '#FEF08A' : pad.border;
        ctx.lineWidth = (isSplitPad && splitAvailable) || (isResetPad && needResetGlow) ? 3.2 : 2.2;
        ctx.beginPath(); ctx.roundRect(pad.x - pad.w / 2, pad.y - pad.h / 2, pad.w, pad.h, 12); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 15.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pad.label, pad.x, pad.y + 6);
        ctx.restore();
      }
      if (chapterNum === 1) {
        drawLeftFooterLine('📘 Ch.1 (M1-L01): Tap or click clouds to count down to 0 · Steer through 3 Golden Rings!', 28, 686, '#E2E8F0', '800 13.5px');
      } else {
        drawLeftFooterLine(
          vertClimb ? '🧗 Move: Mouse or A/D · Shoot Up: Tap/Click or W/▲' : '🏃 Move: Mouse or A/D · Shoot: Tap/Click or W/▲',
          24, 674, '#FEF08A', '900 13.5px'
        );
        drawLeftFooterLine(
          chapterNum === 2 ? '🏙️ M1-L02: Split [R-Click/S] · Jump [Space or Button →]' : '🏢 M1-L05: Split [R-Click/S] · Vault [Space or Button →]',
          24, 696, '#A7F3D0', '800 12px'
        );
      }
    }

    function renderBottomQuickActionBar(w, vertClimb) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(0, 642, W, 78);
      if (bossFight.active && (bossFight.subPhase === 'arcade' || bossFight.subPhase === 'boss-ko')) {
        drawLeftFooterLine(
          vertClimb
            ? '🕹️ Fly: WASD / Arrows / Mouse · 🔥 Shoot Up: Tap/Click or Space · ⚡ Split-Beam: R-Click or Button →'
            : '🕹️ Move: WASD / Arrows / Mouse · 🔥 Shoot: Tap/Click or Space · ⚡ Split-Beam: R-Click or Button →',
          24, 686, '#FEF08A', '900 14.5px'
        );
        const sbReady = nova.arcadeSplitCd <= 0 && bossFight.subPhase === 'arcade';
        ctx.fillStyle = sbReady ? '#7C3AED' : '#334155';
        ctx.strokeStyle = sbReady ? '#FDE047' : '#64748B';
        ctx.lineWidth = sbReady ? 3 : 2;
        ctx.beginPath(); ctx.roundRect(992, 658, 248, 46, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = sbReady ? '#FEF08A' : '#CBD5E1';
        ctx.font = '900 14.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sbReady ? '⚡ FIRE SPLIT-BEAM!' : `⚡ SPLIT (${nova.arcadeSplitCd.toFixed(1)}s)`, 1116, 686);
      } else if (bossFight.active && bossFight.subPhase === 'volley') {
        drawFooterBannerText(
          vertClimb
            ? '🛡️ VOLLEY ROUND (1 OF 2): STEER LEFT / RIGHT TO DEFLECT ALL 6 EQUATION ORBS UPWARD — THEN ARCADE BOSS!'
            : '🛡️ VOLLEY ROUND (1 OF 2): STEER UP / DOWN TO DEFLECT ALL 6 EQUATION ORBS — THEN ARCADE BOSS!',
          18
        );
      } else if (hoopSet) {
        const rNum = (hoopSet.ringIdx ?? 0) + 1;
        const rTot = hoopSet.ringTotal ?? 1;
        drawFooterBannerText(
          vertClimb
            ? `✨ GOLDEN SKY-RINGS (${rNum} OF ${rTot}) — STEER NOVA LEFT / RIGHT (A/D, ARROWS, OR MOUSE) UP THROUGH THE MATCHING RING!`
            : `✨ GOLDEN SKY-RINGS (${rNum} OF ${rTot}) — STEER NOVA UP / DOWN (MOUSE OR ARROW KEYS) THROUGH THE MATCHING RING!`,
          17.5
        );
      } else if (!ending.active) {
        renderRunnerActionPadsAndHints(w, vertClimb);
      }
    }

    const FORGE_TITLE_STEPS = [
      {
        step: '1',
        rim: '#38BDF8',
        chip: 'rgba(14, 116, 144, 0.56)',
        heading: 'ZAP CLOUDS TO ZERO',
        copy: ['Tap or shoot matching', '100, 10, and 1 clouds', 'to build each bridge!'],
        note: 'Skip Extra Decoy Clouds'
      },
      {
        step: '2',
        rim: '#FACC15',
        chip: 'rgba(146, 64, 14, 0.62)',
        heading: 'USE SPLIT-BEAM',
        copy: ['See a purple cloud?', 'Hit it with SPLIT-BEAM', 'to split 100 → 10s or 10 → 1s!'],
        note: 'Right-Click  or  [S / Down]'
      },
      {
        step: '3',
        rim: '#4ADE80',
        chip: 'rgba(20, 83, 45, 0.60)',
        heading: 'RINGS & STORM BOSS',
        copy: ['Jump [Space] over bolts,', 'steer through 3 Golden Rings,', 'and calm the Storm Boss!'],
        note: '3 Lessons · Fresh Numbers'
      }
    ];

    function drawFittedForgeLine(str, x, y, maxW, maxPx, weight = 900) {
      const txt = String(str || '');
      const minPx = Math.max(10, Math.round(maxPx * 0.68));
      let px = maxPx;
      ctx.textAlign = 'center';
      while (px > minPx) {
        ctx.font = `${weight} ${px}px system-ui, sans-serif`;
        if (ctx.measureText(txt).width <= maxW) break;
        px -= 0.5;
      }
      ctx.font = `${weight} ${px}px system-ui, sans-serif`;
      ctx.fillText(txt, x, y, maxW);
    }

    function renderForgeOpeningScreen() {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(0, 0, W, H);

      const cx = W / 2;
      const g = ctx.createLinearGradient(120, 72, 120, 648);
      g.addColorStop(0, 'rgba(15, 23, 42, 0.98)');
      g.addColorStop(1, 'rgba(23, 37, 84, 0.98)');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.roundRect(120, 72, 1040, 576, 26); ctx.fill(); ctx.stroke();

      const heroImg = ART.leoCheer && ART.leoCheer.complete && ART.leoCheer.naturalWidth > 0 ? ART.leoCheer : ART.leoTalk;
      if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath(); ctx.arc(186, 150, 38, 0, Math.PI * 2);
        ctx.fillStyle = '#0F172A'; ctx.fill();
        ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3; ctx.stroke();
        ctx.clip();
        ctx.drawImage(heroImg, 144, 108, 84, 84);
        ctx.restore();
      }

      ctx.fillStyle = '#1E3A8A';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(cx - 220, 94, 440, 32, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      drawFittedForgeLine('LEO & NOVA  ·  GRADE 2 MATH  ·  SIDE-SCROLLER', cx, 115, 412, 13.5, 900);

      ctx.fillStyle = '#FFFFFF';
      drawFittedForgeLine('SKYBRIDGE NUMBER FORGE', cx, 168, 790, 40, 900);

      ctx.fillStyle = '#BAE6FD';
      drawFittedForgeLine('Help Nova zap place-value clouds to build bridges and calm the Storm Cloud!', cx, 206, 790, 18.5, 700);

      FORGE_TITLE_STEPS.forEach((item, idx) => {
        const sx = 154 + idx * 332, sy = 232, sw = 308, sh = 236, midX = sx + sw / 2;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
        ctx.strokeStyle = item.rim;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 18); ctx.fill(); ctx.stroke();

        ctx.fillStyle = item.rim;
        ctx.beginPath(); ctx.arc(midX, sy + 34, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0F172A';
        drawFittedForgeLine(item.step, midX, sy + 41, 28, 20, 900);

        ctx.fillStyle = item.rim;
        drawFittedForgeLine(item.heading, midX, sy + 82, sw - 32, 19, 900);

        ctx.fillStyle = '#F8FAFC';
        item.copy.forEach((ln, lineIdx) => {
          drawFittedForgeLine(ln, midX, sy + 114 + lineIdx * 26, sw - 32, 16.5, 700);
        });

        ctx.fillStyle = item.chip;
        ctx.strokeStyle = item.rim;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(sx + 18, sy + 186, sw - 36, 34, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        drawFittedForgeLine(item.note, midX, sy + 208, sw - 52, 14, 800);
      });

      const cta = ctx.createLinearGradient(0, 492, 0, 560);
      cta.addColorStop(0, '#FDE047');
      cta.addColorStop(1, '#F59E0B');
      ctx.fillStyle = cta;
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.roundRect(cx - 230, 492, 460, 68, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0F172A';
      drawFittedForgeLine('▶  START SKYBRIDGE RUN!', cx, 535, 424, 24, 900);

      ctx.fillStyle = '#CBD5E1';
      drawFittedForgeLine('Tap or Click Clouds to Shoot   ·   Jump: Space   ·   Steer Rings: Mouse or Arrows   ·   Calm Mode anytime above', cx, 604, 968, 15.5, 700);
    }

    function render() {
      ctx.save();
      if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

      const w = WAVES[waveIdx];
      const vertClimb = isVerticalClimb();
      const frontPortals = [];

      renderWorldBackdropAndRoad(w, vertClimb, frontPortals);
      renderSkyBlocksAndDrops(vertClimb);
      drawGoldenRingsLayer('back', vertClimb);
      renderBossArenaLayer(vertClimb);
      renderGrandEndingArchAndRainbow(vertClimb);
      renderStormCloudBossSprite(vertClimb);
      renderStaticGroundBolts();
      renderNovaCharacter(vertClimb);
      renderBossShotsAndFrontPortals(vertClimb, frontPortals);
      renderBeamsShardsArcsAndParticles();
      if (titleScreenOpen) {
        renderForgeOpeningScreen();
      } else {
        renderLeoHqComms(w, vertClimb);
        renderTopRightScorePill(vertClimb);
        renderArcadeBossHud(vertClimb);
        renderBottomQuickActionBar(w, vertClimb);
      }

      ctx.restore();
    }

    // Accessible untimed Calm Mode handlers across all 3 chapters + boss volleys + completion
    function setCalmBuilderVisible(visible) {
      const box = document.getElementById('calmBuilderBox');
      if (box && box.style) box.style.display = visible ? '' : 'none';
    }

    function syncFastHoopFromCalm() {
      const w = WAVES[waveIdx];
      if (!w || !w.hoopList || !w.hoopList[calmRingIdx]) return;
      chasm = null;
      skyBlocks = [];
      droppingParts = [];
      hoopSet = createWaveHoopSet(calmRingIdx, w.hoopList[calmRingIdx], w.hoopList.length, 1260);
    }

    function blockMatchesSplitStep(blk, step) {
      if (blk.step === step) return true;
      if (!blk.needsSplit) return false;
      return (blk.initialStep === 100 && step === 10) || (blk.initialStep === 10 && step === 1);
    }

    function assignSplitTargetToBlock(blk, pt, usedBlocks) {
      usedBlocks.add(blk);
      pt.assigned = true;
      blk.armored = false;
      blk.splitUsed = Boolean(blk.needsSplit);
      blk.step = pt.step;
      blk.val = pt.val;
      blk.done = false;
    }

    function applySplitRemainderToSkyBlocks(w, remDecomp) {
      const positiveTargets = [
        { step: 100, val: remDecomp.addH * 100, assigned: false },
        { step: 10, val: remDecomp.addT * 10, assigned: false },
        { step: 1, val: remDecomp.addO, assigned: false }
      ].filter((pt) => pt.val > 0);

      const nonDecoys = skyBlocks.filter((b) => !b.decoy);
      if (positiveTargets.length > nonDecoys.length) {
        const rebuiltSpecs = [
          ...positiveTargets.map((pt) => ({ val: pt.val, step: pt.step, armored: false, decoy: false })),
          ...w.blocks.filter((b) => b.decoy).map((b) => ({ ...b }))
        ];
        skyBlocks = layoutWaveSkyBlockSpecs(rebuiltSpecs, chasm ? chasm.x : 1060);
        return;
      }

      const usedBlocks = new Set();
      for (const pt of positiveTargets) {
        const exact = nonDecoys.find((b) => !usedBlocks.has(b) && blockMatchesSplitStep(b, pt.step));
        if (exact) assignSplitTargetToBlock(exact, pt, usedBlocks);
      }
      for (const pt of positiveTargets) {
        if (pt.assigned) continue;
        const fallback = nonDecoys.find((b) => !usedBlocks.has(b));
        if (fallback) assignSplitTargetToBlock(fallback, pt, usedBlocks);
      }
      for (const blk of nonDecoys) {
        if (!usedBlocks.has(blk)) {
          blk.armored = false;
          blk.splitUsed = Boolean(blk.needsSplit);
          blk.val = 0;
          blk.done = true;
        }
      }
    }

    function syncFastChasmFromCalmCounts() {
      if (!chasm || chasm.locked || bossFight.active || ending.active || calmInRings) return;
      const w = WAVES[waveIdx];
      droppingParts = [];
      historyStack = [];
      chasm.counts = { h: calmCounts.h, t: calmCounts.t, o: calmCounts.o };
      if (skyBlocks.length !== w.blocks.length) {
        skyBlocks = layoutWaveSkyBlockSpecs(w.blocks, chasm.x);
      } else {
        for (const blk of skyBlocks) {
          blk.val = blk.initialVal;
          blk.step = blk.initialStep || blk.step;
          blk.armored = Boolean(blk.needsSplit);
          blk.splitUsed = false;
          blk.plunging = false;
          blk.done = false;
        }
      }
      const req = getRequiredWaveCounts(w);
      const remDecomp = computeRemainingBuildDecomposition(calmCounts, w);
      const isCalmSplitState = Boolean(remDecomp) && (calmCounts.h > req.h || calmCounts.t > req.t || calmCounts.o > req.o);
      chasm.fromCalmSplit = isCalmSplitState;
      if (isCalmSplitState) {
        applySplitRemainderToSkyBlocks(w, remDecomp);
        return;
      }
      let remH = calmCounts.h, remT = calmCounts.t, remO = calmCounts.o;
      for (const blk of skyBlocks) {
        if (blk.decoy || blk.armored) continue;
        if (blk.step === 100 && remH > 0) { const take = Math.min(remH, Math.floor(blk.val / 100)); blk.val -= take * 100; remH -= take; }
        else if (blk.step === 10 && remT > 0) { const take = Math.min(remT, Math.floor(blk.val / 10)); blk.val -= take * 10; remT -= take; }
        else if (blk.step === 1 && remO > 0) { const take = Math.min(remO, blk.val); blk.val -= take; remO -= take; }
      }
      for (const blk of skyBlocks) {
        if (blk.decoy || !blk.armored) continue;
        if (blk.initialStep === 100 && remT > 0) {
          blk.armored = false; blk.splitUsed = true; blk.step = 10;
          const take = Math.min(remT, Math.floor(blk.val / 10)); blk.val -= take * 10; remT -= take;
        } else if (blk.initialStep === 10 && remO > 0) {
          blk.armored = false; blk.splitUsed = true; blk.step = 1;
          const take = Math.min(remO, blk.val); blk.val -= take; remO -= take;
        }
      }
      for (const blk of skyBlocks) {
        if (!blk.decoy && blk.val <= 0) { blk.val = 0; blk.done = true; }
      }
    }

    function reconcileActiveHoopBeforeCalm() {
      const w = WAVES[waveIdx];
      const ringTot = (w && w.hoopList) ? w.hoopList.length : (hoopSet.ringTotal || 1);
      const curIdx = hoopSet.ringIdx || 0;
      if (hoopSet.solved) {
        if (curIdx < ringTot - 1) {
          const nextIdx = curIdx + 1;
          hoopSet = createWaveHoopSet(nextIdx, w.hoopList[nextIdx], ringTot, 1260);
          calmInRings = true;
          calmRingIdx = nextIdx;
        } else {
          hoopSet = null;
          calmInRings = false;
          calmRingIdx = 0;
          if (waveIdx >= WAVES.length - 1) startBossFight();
          else spawnWaveChasm(waveIdx + 1, 1060);
        }
        return;
      }
      if (hoopSet.passed && w && w.hoopList && w.hoopList[curIdx]) {
        reshuffleRingLanes(w.hoopList[curIdx]);
        hoopSet = createWaveHoopSet(curIdx, w.hoopList[curIdx], ringTot, 1260);
      }
      calmInRings = true;
      calmRingIdx = curIdx;
    }

    function reconcileFastStateIntoCalm() {
      clearStaticBoltsAndFreeze();
      if (bossFight.active) {
        if (bossFight.subPhase === 'volley' && bossFight.allVolleysSolved) {
          startArcadeBossBattle();
        } else if (bossFight.subPhase === 'boss-ko') {
          startGrandEnding();
          ending.archPassed = true;
          ending.reportOpened = true;
          openReportCard();
        }
        return;
      }
      if (ending.active) return;
      if (hoopSet) {
        reconcileActiveHoopBeforeCalm();
        return;
      }
      if (chasm && !chasm.locked && droppingParts.length > 0) {
        for (const dp of droppingParts) chasm.counts[dp.key] += 1;
        droppingParts = [];
        checkBridgeComplete();
      }
      if (chasm && chasm.locked) {
        const w = WAVES[waveIdx];
        const bRec = w ? problemRecords.get(bridgeProblemMeta(w).key) : null;
        awardLessonSolveOnce(bRec, 'bridge', chasm.solvedFirstTry !== false);
        if (w && w.hoopList && w.hoopList.length > 0) {
          calmInRings = true;
          calmRingIdx = 0;
        } else {
          calmAdvance();
        }
        return;
      }
      calmInRings = false;
      calmRingIdx = 0;
      calmCounts = chasm ? { ...chasm.counts } : { h: 0, t: 0, o: 0 };
    }

    function toggleCalmMode() {
      titleScreenOpen = false;
      calmMode = !calmMode;
      invalidatePendingTimers();
      if (calmMode) {
        reconcileFastStateIntoCalm();
      } else if (bossFight.active && bossFight.subPhase === 'volley') {
        if (bossFight.allVolleysSolved) startArcadeBossBattle();
        else serveBossVolley();
      } else if (!bossFight.active && !ending.active && calmInRings) {
        syncFastHoopFromCalm();
      } else if (!bossFight.active && !ending.active) {
        syncFastChasmFromCalmCounts();
        checkBridgeComplete();
      }
      const calmOv = document.getElementById('calmOverlay');
      if (calmOv) {
        calmOv.classList.toggle('active', calmMode);
        if (calmMode) calmOv.scrollTop = 0;
      }
      const frameEl = document.getElementById('canvasFrame');
      if (frameEl && frameEl.classList) frameEl.classList.toggle('calm-open', calmMode);
      const btn = document.getElementById('calmBtn');
      if (btn) {
        btn.textContent = calmMode ? '🌿 Calm Mode: ON' : '🌿 Calm Mode: OFF';
        btn.classList.toggle('bar-btn-calm-on', calmMode);
      }
      syncCalmUi();
    }
    window.toggleCalmMode = toggleCalmMode;

    function syncCalmUi() {
      const chMeta = CHAPTER_META[chapterNum];
      const gb = document.getElementById('calmGateBox');
      if (ending.active) {
        setCalmBuilderVisible(false);
        document.getElementById('calmStdBadge').textContent = `${chMeta.lessonCode} Complete · ${chMeta.std}`;
        document.getElementById('calmBpTitle').textContent = `🏆 ${chMeta.lessonCode} Complete!`;
        document.getElementById('calmRuleText').textContent = 'Chapter complete! Open your Report Card below or start a fresh run.';
        gb.style.display = 'block';
        clearDomNode(gb);
        gb.appendChild(makeDomEl('button', {
          type: 'button',
          className: 'calm-btn calm-btn-launch',
          text: '📊 Open Report Card',
          onClick: () => openReportCard()
        }));
        return;
      }
      if (bossFight.active) {
        setCalmBuilderVisible(false);
        document.getElementById('calmStdBadge').textContent = `${chMeta.lessonCode} Boss · ${chMeta.std}`;
        if (bossFight.subPhase === 'volley') {
          const vSpec = BOSS_VOLLEYS[bossFight.volleyIdx];
          document.getElementById('calmBpTitle').textContent = `Boss Volley ${bossFight.volleyIdx + 1} of ${BOSS_VOLLEYS.length}: ${vSpec.orbLabel}`;
          document.getElementById('calmRuleText').textContent = 'Choose the matching ring at your own pace (no motion required).';
          document.getElementById('calmCountsLabel').textContent = 'Boss Force-Field Volley Mode';
          gb.style.display = 'block';
          clearDomNode(gb);
          gb.appendChild(makeDomEl('div', {
            text: `🛡️ Deflect "${vSpec.orbLabel}" into its matching Ring:`,
            style: { fontWeight: '800', marginBottom: '8px' }
          }));
          vSpec.options.forEach((opt, idx) => {
            gb.appendChild(makeDomEl('button', {
              type: 'button',
              className: 'calm-btn calm-btn-primary',
              text: opt,
              style: { marginRight: '8px', marginBottom: '6px' },
              onClick: () => window.calmVolleyPick(idx)
            }));
          });
        } else {
          document.getElementById('calmBpTitle').textContent = `🎮 ${chMeta.bossName} — Storm Barrier Cleared!`;
          document.getElementById('calmRuleText').textContent = 'All math volleys solved! Switch Calm Mode OFF to play the real-time Arcade Boss, or complete calmly below:';
          document.getElementById('calmCountsLabel').textContent = 'Accessible Motion-Free Boss Completion';
          gb.style.display = 'block';
          clearDomNode(gb);
          gb.appendChild(makeDomEl('button', {
            type: 'button',
            className: 'calm-btn calm-btn-launch',
            text: '🏆 Complete Boss Showdown & Open Report Card',
            onClick: () => window.calmCompleteArcadeBoss()
          }));
        }
        return;
      }
      const w = WAVES[waveIdx];
      const isSkyline = chapterNum === 2;
      const isSkyscraper = isVerticalClimb();
      document.getElementById('calmStdBadge').textContent = `${chMeta.lessonCode} · ${isSkyscraper ? 'Floor' : 'Wave'} ${w.wave}/${WAVES.length} · ${w.std}`;
      if (calmInRings && w.hoopList && w.hoopList.length > 0) {
        setCalmBuilderVisible(false);
        document.getElementById('calmBpTitle').textContent = `✨ Golden Sky-Rings (${calmRingIdx + 1} of ${w.hoopList.length})`;
        document.getElementById('calmRuleText').textContent = 'Choose the matching Golden Ring answer at your own pace:';
        renderCalmRingGate();
        return;
      }
      setCalmBuilderVisible(true);
      calmRingIdx = 0;
      document.getElementById('calmBpTitle').textContent = `${isSkyscraper ? 'Skyscraper Floor' : isSkyline ? 'City Skyline Shield' : 'Bridge Target'}: ${w.bp}`;
      document.getElementById('calmRuleText').textContent = w.hint;
      document.getElementById('calmCountsLabel').textContent = `${calmCounts.h} Hundreds · ${calmCounts.t} Tens · ${calmCounts.o} Ones`;
      const submitBtn = document.getElementById('calmSubmitBtn');
      if (submitBtn) submitBtn.textContent = isSkyscraper ? '🏢 Unlock Skyscraper Floor!' : isSkyline ? '🛡️ Lock Skyline Shield!' : '⚡ Lock Bridge Span!';
      gb.style.display = 'none';
      clearDomNode(gb);
    }
    window.calmVolleyPick = function (idx) {
      if (!bossFight.active || bossFight.subPhase !== 'volley' || bossFight.allVolleysSolved) return;
      invalidatePendingTimers();
      const vSpec = BOSS_VOLLEYS[bossFight.volleyIdx];
      const ok = idx === vSpec.ans;
      const chosenOpt = vSpec.options[idx];
      const correctOpt = vSpec.options[vSpec.ans];
      const vRes = recordProblemAttempt(volleyProblemMeta(bossFight.volleyIdx, BOSS_VOLLEYS.length, vSpec, correctOpt), chosenOpt, ok);
      logGrade({ chapter: chapterNum, wave: WAVES.length + 1, bossStage: 1, volley: bossFight.volleyIdx + 1, standardCode: vSpec.std, mode: 'calm-turn-based', prompt: vSpec.orbLabel, selected: chosenOpt, correct: ok });
      if (ok) {
        awardLessonSolveOnce(vRes.rec, 'volley', vRes.firstTry);
        const newBeacons = Math.floor(((bossFight.volleyIdx + 1) / BOSS_VOLLEYS.length) * 3);
        if (newBeacons > bossFight.beaconsLit) bossFight.beaconsLit = newBeacons;
        if (bossFight.volleyIdx < BOSS_VOLLEYS.length - 1) {
          bossFight.volleyIdx++;
          serveBossVolley();
          document.getElementById('calmMsg').textContent = `💥 Volley ${bossFight.volleyIdx}/${BOSS_VOLLEYS.length} cleared! Next volley:`;
          syncCalmUi();
        } else {
          bossFight.allVolleysSolved = true;
          startArcadeBossBattle();
          document.getElementById('calmMsg').textContent = '🎉 All 6 Boss Volleys solved!';
        }
      } else {
        reshuffleRingLanes(vSpec);
        serveBossVolley();
        syncCalmUi();
        document.getElementById('calmMsg').textContent = `Check ${vSpec.orbLabel} carefully — choices reshuffled!`;
      }
    };
    window.calmCompleteArcadeBoss = function () {
      if (ending.active) return;
      bossFight.koRewardGranted = true;
      if (!chapterKoRewarded.has(chapterNum)) {
        chapterKoRewarded.add(chapterNum);
        score += 1000;
      }
      startGrandEnding();
      ending.archPassed = true;
      ending.reportOpened = true;
      openReportCard();
      if (calmMode) syncCalmUi();
    };
    window.calmAdjust = function (k, d) {
      if (calmInRings) return;
      const w = WAVES[waveIdx];
      const next = calmCounts[k] + d;
      if (next < 0) return;
      if (next > w.caps[k]) { document.getElementById('calmMsg').textContent = `Capped at ${w.caps[k]}! Use Split-Beam or smaller blocks.`; return; }
      calmCounts[k] = next;
      syncFastChasmFromCalmCounts();
      syncCalmUi();
    };
    window.calmSplit100 = function () {
      if (calmInRings) return;
      const w = WAVES[waveIdx];
      if (calmCounts.h >= 1 && calmCounts.t + 10 <= w.caps.t) { calmCounts.h--; calmCounts.t += 10; syncFastChasmFromCalmCounts(); syncCalmUi(); }
    };
    window.calmSplit10 = function () {
      if (calmInRings) return;
      const w = WAVES[waveIdx];
      if (calmCounts.t >= 1 && calmCounts.o + 10 <= w.caps.o) { calmCounts.t--; calmCounts.o += 10; syncFastChasmFromCalmCounts(); syncCalmUi(); }
    };
    window.calmClear = function () {
      if (calmInRings) return;
      calmCounts = { h: 0, t: 0, o: 0 };
      syncFastChasmFromCalmCounts();
      syncCalmUi();
    };
    function renderCalmRingGate() {
      const w = WAVES[waveIdx];
      const spec = w.hoopList[calmRingIdx];
      const gb = document.getElementById('calmGateBox');
      gb.style.display = 'block';
      clearDomNode(gb);
      gb.appendChild(makeDomEl('div', {
        text: `✨ Golden Ring ${calmRingIdx + 1} of ${w.hoopList.length}: ${spec.prompt}${spec.pill ? ` ${spec.pill}` : ''}`,
        style: { fontWeight: '800', marginBottom: '8px' }
      }));
      spec.options.forEach((opt, idx) => {
        gb.appendChild(makeDomEl('button', {
          type: 'button',
          className: 'calm-btn calm-btn-primary',
          text: opt,
          style: { marginRight: '8px', marginBottom: '6px' },
          onClick: () => window.calmHoopPick(idx)
        }));
      });
    }
    window.calmSubmit = function () {
      if (calmInRings || bossFight.active || ending.active) return;
      const w = WAVES[waveIdx];
      const total = calmCounts.h * 100 + calmCounts.t * 10 + calmCounts.o;
      const ok = calmCounts.h <= w.caps.h && calmCounts.t <= w.caps.t && calmCounts.o <= w.caps.o && total === w.target;
      const bRes = recordProblemAttempt(bridgeProblemMeta(w), `${total} (${formatCountsWords(calmCounts)})`, ok);
      logGrade({ wave: w.wave, standardCode: w.std, mode: 'calm-turn-based', attemptNumber: bRes.tries, blocks: { ...calmCounts }, evaluatedValue: total, targetValue: w.target, correct: ok });
      const isSkyline = chapterNum === 2;
      const isSkyscraper = isVerticalClimb();
      if (!ok) {
        const targetLbl = isSkyscraper ? 'Skyscraper Floor' : isSkyline ? 'Skyline Shield' : 'Bridge Target';
        document.getElementById('calmMsg').textContent = `Your blocks make ${total}; ${targetLbl} needs ${w.target}.`;
        return;
      }
      if (chasm) {
        chasm.locked = true;
        chasm.attemptLogged = true;
        chasm.solvedFirstTry = bRes.firstTry;
      }
      awardLessonSolveOnce(bRes.rec, 'bridge', bRes.firstTry);
      if (w.hoopList && w.hoopList.length > 0) {
        calmInRings = true;
        calmRingIdx = 0;
        const okPrefix = isSkyscraper ? 'Skyscraper Floor unlocked at' : isSkyline ? 'City Skyline shielded at' : 'Bridge matched';
        document.getElementById('calmMsg').textContent = `${okPrefix} ${w.target}! Complete the 3 Golden Ring checks:`;
        syncCalmUi();
      } else calmAdvance();
    };
    window.calmHoopPick = function (idx) {
      if (!calmInRings) return;
      const w = WAVES[waveIdx];
      const spec = w.hoopList[calmRingIdx];
      const ok = idx === spec.ans;
      const chosenOpt = spec.options[idx];
      const correctOpt = spec.options[spec.ans];
      const rRes = recordProblemAttempt(ringProblemMeta(w, calmRingIdx + 1, w.hoopList.length, spec, correctOpt), chosenOpt, ok);
      logGrade({ wave: w.wave, standardCode: w.std, mode: 'calm-turn-based', task: 'golden-ring-form-check', ringIndex: calmRingIdx + 1, ringTotal: w.hoopList.length, attemptNumber: rRes.tries, selected: chosenOpt, correct: ok });
      if (ok) {
        awardLessonSolveOnce(rRes.rec, 'ring', rRes.firstTry);
        if (calmRingIdx < w.hoopList.length - 1) {
          calmRingIdx++;
          document.getElementById('calmMsg').textContent = `✨ Golden Ring ${calmRingIdx}/${w.hoopList.length} cleared! Next ring:`;
          syncCalmUi();
        } else {
          calmAdvance();
        }
      } else {
        reshuffleRingLanes(spec);
        syncCalmUi();
        document.getElementById('calmMsg').textContent = 'Check each place value carefully — choices reshuffled!';
      }
    };
    function calmAdvance() {
      calmCounts = { h: 0, t: 0, o: 0 };
      calmRingIdx = 0;
      calmInRings = false;
      hoopSet = null;
      const isSkyline = chapterNum === 2;
      const isSkyscraper = isVerticalClimb();
      if (waveIdx >= WAVES.length - 1) {
        startBossFight();
        document.getElementById('calmMsg').textContent = isSkyscraper
          ? 'All 6 Skyscraper Floors & Golden Rings unlocked! Entering Rooftop Boss Volleys:'
          : isSkyline
            ? 'All 6 City Skylines & Golden Rings protected! Entering Boss Volleys:'
            : 'All 6 Skybridge spans & Golden Rings locked! Entering Boss Volleys:';
        return;
      }
      const next = waveIdx + 1;
      spawnWaveChasm(next, 1060);
      const itemLbl = isSkyscraper ? 'Skyscraper Floor' : isSkyline ? 'City Skyline' : 'Bridge';
      document.getElementById('calmMsg').textContent = `${itemLbl} & all 3 Golden Rings locked! Advanced to ${isSkyscraper ? 'Floor' : 'Wave'} ${WAVES[next].wave}.`;
    }

    function bindDomControlEvents() {
      const bind = (id, ev, fn) => {
        const el = document.getElementById(id);
        if (el && typeof el.addEventListener === 'function') el.addEventListener(ev, fn);
      };
      bind('chapterSelect', 'change', (e) => switchChapter(Number(e.target.value)));
      bind('waveSelect', 'change', (e) => window.jumpToWave(Number(e.target.value)));
      bind('newNumbersBtn', 'click', () => restartFullGame());
      bind('mathBossBtn', 'click', () => startBossFight());
      bind('arcadeBossBtn', 'click', () => jumpToArcadeBoss());
      bind('reportBarBtn', 'click', () => toggleReportCard());
      bind('sfxBtn', 'click', () => window.toggleSfx());
      bind('calmBtn', 'click', () => toggleCalmMode());
      bind('fullscreenBtn', 'click', () => window.goFullscreen());
      bind('calmHPlusBtn', 'click', () => window.calmAdjust('h', 1));
      bind('calmHMinusBtn', 'click', () => window.calmAdjust('h', -1));
      bind('calmTPlusBtn', 'click', () => window.calmAdjust('t', 1));
      bind('calmTMinusBtn', 'click', () => window.calmAdjust('t', -1));
      bind('calmOPlusBtn', 'click', () => window.calmAdjust('o', 1));
      bind('calmOMinusBtn', 'click', () => window.calmAdjust('o', -1));
      bind('calmSplit100Btn', 'click', () => window.calmSplit100());
      bind('calmSplit10Btn', 'click', () => window.calmSplit10());
      bind('calmClearBtn', 'click', () => window.calmClear());
      bind('calmSubmitBtn', 'click', () => window.calmSubmit());
      bind('reportResumeTopBtn', 'click', () => closeReportCard());
      bind('reportResumeBottomBtn', 'click', () => closeReportCard());
      bind('reportNextChapterBtn', 'click', () => advanceToNextChapter());
      bind('reportPlayAgainBtn', 'click', () => restartFullGame());
      bind('reportPrintBtn', 'click', () => { if (typeof window.print === 'function') window.print(); });
    }

    bindDomControlEvents();
    spawnWaveChasm(0, 960);
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches && !calmMode) {
      toggleCalmMode();
    }
    let lastTs = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
