(() => {
  'use strict';

  const DATA = window.MAGNIFIER_BEAT_DATA;
  if (!DATA || !Array.isArray(DATA.chapters) || DATA.chapters.length === 0) return;

  const W = 1280;
  const H = 720;
  const ROUNDS_PER_RUN = 10;
  const MAX_PIPS = 5;
  const RING_Y = 582;
  const DISC_START_Y = 258;
  const HIT_ZONE_MIN = 472;
  const HIT_ZONE_MAX = 650;
  const LANE_X = [355, 575, 795, 1015];
  const LANE_W = 198;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const calmOverlay = document.getElementById('calmOverlay');
  const calmBtn = document.getElementById('calmBtn');
  const sfxBtn = document.getElementById('sfxBtn');
  const voiceBtn = document.getElementById('voiceBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const chapterSelect = document.getElementById('chapterSelect');
  const worksheetLink = document.getElementById('worksheetLink');
  const brandBadge = document.getElementById('brandBadge');
  const statusReadout = document.getElementById('statusReadout');
  const graderLogEl = document.getElementById('graderLog');

  const ART = {};
  const ART_PATHS = {
    backdrop: '../../themes/detectives/v1/backdrop.webp',
    guideIdle: '../../themes/detectives/v1/guide-idle.png',
    guideEncourage: '../../themes/detectives/v1/guide-encourage.png',
    guideCelebrate: '../../themes/detectives/v1/guide-celebrate.png',
    badge: '../../themes/detectives/v1/badge.svg',
    token: '../../themes/detectives/v1/counter-token.svg'
  };
  for (const [k, src] of Object.entries(ART_PATHS)) {
    const img = new Image();
    img.src = src;
    ART[k] = img;
  }

  function makePrng(seed) {
    let t = (seed >>> 0) || 1;
    return () => {
      t += 0x6D2B79F5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parseInitialSeed() {
    const raw = new URLSearchParams(window.location.search).get('seed');
    const parsed = raw ? Number.parseInt(raw, 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : ((Date.now() & 0xFFFFFF) || 1337);
  }

  const state = {
    rng: makePrng(parseInitialSeed()),
    chapterIndex: 0,
    prevFirstWord: {},
    queue: [],
    roundIndex: 0,
    score: 0,
    stars: 0,
    streak: 0,
    bestStreak: 0,
    pips: MAX_PIPS,
    discY: DISC_START_Y,
    discSpeed: 64,
    phase: 'playing', // playing | feedback | victory
    paused: false,
    calmMode: false,
    sfxOn: true,
    voiceOn: false,
    noraMood: 'idle', // idle | encourage | celebrate
    moodTimer: 0,
    feedbackTimer: 0,
    feedbackText: 'Spot the clue and tap lane 1–4 when the disc enters the glowing ring!',
    feedbackTone: 'info', // info | good | retry
    laneFlash: [0, 0, 0, 0],
    hoverLane: -1,
    particles: [],
    attempts: []
  };

  let audioCtx = null;

  function playTone(f1, f2, dur, type, gainVal) {
    if (!state.sfxOn) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(f1, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(50, f2), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(gainVal || 0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function sfxHit() {
    [523.25, 659.25, 783.99].forEach((n, i) => {
      setTimeout(() => playTone(n, n * 1.03, 0.12, 'triangle', 0.12), i * 45);
    });
  }

  function sfxMiss() {
    playTone(230, 145, 0.18, 'sine', 0.11);
  }

  function sfxVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      setTimeout(() => playTone(n, n * 1.04, 0.18, 'triangle', 0.14), i * 75);
    });
  }

  function speakText(text) {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.94;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(state.rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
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

  function activeChapter() {
    return DATA.chapters[state.chapterIndex];
  }

  function currentItem() {
    return state.queue[state.roundIndex] || null;
  }

  function clearNode(node) {
    if (node) node.replaceChildren();
  }

  function recordAttempt(kind, detail) {
    const item = currentItem();
    state.attempts.unshift({
      chapter: activeChapter().id,
      round: state.roundIndex + 1,
      word: item ? item.word : '',
      result: kind,
      detail
    });
    if (state.attempts.length > 10) state.attempts.length = 10;
    graderLogEl.textContent = JSON.stringify(state.attempts, null, 2);
  }

  function spawnSparkles(x, y, color) {
    for (let i = 0; i < 16; i += 1) {
      const ang = (Math.PI * 2 * i) / 16 + state.rng() * 0.25;
      const spd = 70 + state.rng() * 140;
      state.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: 0.65, maxLife: 0.65, color
      });
    }
  }

  function startChapter(index, forceNewFirst) {
    state.chapterIndex = index;
    const ch = activeChapter();
    let pool = shuffle(ch.items);
    const prev = state.prevFirstWord[ch.id];
    if (forceNewFirst && prev && pool.length > 1 && pool[0].word === prev) {
      const swapIdx = pool.findIndex((it) => it.word !== prev);
      if (swapIdx > 0) {
        const tmp = pool[0];
        pool[0] = pool[swapIdx];
        pool[swapIdx] = tmp;
      }
    }
    state.queue = pool.slice(0, Math.min(ROUNDS_PER_RUN, pool.length));
    state.prevFirstWord[ch.id] = state.queue[0] ? state.queue[0].word : '';
    state.roundIndex = 0;
    state.score = 0;
    state.stars = 0;
    state.streak = 0;
    state.pips = MAX_PIPS;
    state.phase = 'playing';
    state.paused = false;
    state.noraMood = 'idle';
    state.discY = DISC_START_Y;
    state.discSpeed = 58;
    state.feedbackTone = 'info';
    state.feedbackText = `Case ${ch.code}: Tap lane 1–4 when the clue reaches the Magnifier Ring!`;
    brandBadge.textContent = `Reading · ${ch.code}`;
    worksheetLink.href = ch.worksheetHref;
    pauseBtn.textContent = '⏸ Pause';
    if (state.voiceOn && currentItem()) speakText(`${currentItem().word}. ${currentItem().sentence}`);
    renderCalmCard();
    updateStatusReadout();
  }

  function updateStatusReadout() {
    const ch = activeChapter();
    statusReadout.textContent = `${ch.label} · Clue ${Math.min(state.roundIndex + 1, state.queue.length)}/${state.queue.length} · Stars: ${state.stars} · Streak: ${state.streak}`;
  }

  function advanceRound() {
    if (state.roundIndex + 1 >= state.queue.length) {
      state.phase = 'victory';
      state.noraMood = 'celebrate';
      state.feedbackTone = 'good';
      state.feedbackText = `Case Vault Unlocked! ${state.stars} Stars earned with best streak ${state.bestStreak}.`;
      sfxVictory();
      renderCalmCard();
      updateStatusReadout();
      return;
    }
    state.roundIndex += 1;
    state.phase = 'playing';
    state.pips = MAX_PIPS;
    state.discY = DISC_START_Y;
    state.discSpeed = Math.min(82, 58 + state.roundIndex * 2.5);
    state.noraMood = 'idle';
    state.feedbackTone = 'info';
    state.feedbackText = 'Read the sentence clue and match the glowing word!';
    if (state.voiceOn && currentItem()) speakText(`${currentItem().word}. ${currentItem().sentence}`);
    renderCalmCard();
    updateStatusReadout();
  }

  function submitLane(laneIdx, fromCalm) {
    if (state.paused || state.phase !== 'playing') return;
    const item = currentItem();
    const ch = activeChapter();
    if (!item) return;

    state.laneFlash[laneIdx] = 0.35;
    if (!fromCalm && state.discY < HIT_ZONE_MIN - 95) {
      state.feedbackTone = 'info';
      state.feedbackText = 'Wait a moment until the clue disc glides closer to the bottom ring!';
      return;
    }

    if (laneIdx === item.lane) {
      const inFocus = !fromCalm && state.discY >= HIT_ZONE_MIN && state.discY <= HIT_ZONE_MAX;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.stars += 1;
      state.score += inFocus ? 120 : 100;
      state.noraMood = 'celebrate';
      state.moodTimer = 1.4;
      state.phase = 'feedback';
      state.feedbackTimer = fromCalm ? 999 : 1.45;
      state.feedbackTone = 'good';
      state.feedbackText = `${inFocus ? 'Perfect beat! ' : 'Case cracked! '}${item.why}`;
      spawnSparkles(LANE_X[laneIdx], RING_Y, ch.lanes[laneIdx].color);
      sfxHit();
      recordAttempt('correct', item.why);
      renderCalmCard(true);
      updateStatusReadout();
      return;
    }

    state.streak = 0;
    state.pips = Math.max(0, state.pips - 1);
    state.noraMood = 'encourage';
    state.moodTimer = 1.2;
    state.feedbackTone = 'retry';
    state.feedbackText = `Not quite! Clue: ${item.why}`;
    sfxMiss();
    recordAttempt('retry', `Picked lane ${laneIdx + 1}, expected lane ${item.lane + 1}`);
    if (!fromCalm && state.pips === 0) {
      state.pips = MAX_PIPS;
      state.discY = DISC_START_Y;
      state.feedbackText = `Shields refilled! Look closely: ${item.why}`;
    } else if (!fromCalm) {
      state.discY = Math.max(DISC_START_Y, state.discY - 90);
    }
    renderCalmCard(false);
    updateStatusReadout();
  }

  function laneLabelForItem(ch, item, idx) {
    if (item && Array.isArray(item.choices) && item.choices[idx]) {
      return { main: item.choices[idx], sub: ch.lanes[idx].label };
    }
    return { main: ch.lanes[idx].label, sub: ch.lanes[idx].sub };
  }

  function renderCalmCard(solvedRound) {
    if (!state.calmMode) return;
    const ch = activeChapter();
    const item = currentItem();
    const titleEl = document.getElementById('calmTitle');
    const codeEl = document.getElementById('calmCode');
    const metaEl = document.getElementById('calmMeta');
    const sentEl = document.getElementById('calmSentence');
    const choicesEl = document.getElementById('calmChoices');
    const fbEl = document.getElementById('calmFeedback');
    const nextBtn = document.getElementById('calmNextBtn');

    codeEl.textContent = ch.code;
    clearNode(choicesEl);

    if (state.phase === 'victory') {
      titleEl.textContent = 'Magnifier Case Vault Unlocked!';
      metaEl.textContent = `Completed ${state.queue.length} clues · Stars: ${state.stars} · Best Streak: ${state.bestStreak}`;
      sentEl.textContent = 'Nora says: Wonderful detective work! Play another round or try the next lesson.';
      fbEl.textContent = state.feedbackText;
      fbEl.style.color = '#0F766E';
      nextBtn.hidden = false;
      nextBtn.textContent = 'Play New Word Set';
      return;
    }

    if (!item) return;
    titleEl.textContent = `Clue ${state.roundIndex + 1} of ${state.queue.length} — Word: "${item.word}"`;
    metaEl.textContent = `${ch.label} · Stars: ${state.stars} · Round Shields: ${state.pips}/${MAX_PIPS}`;
    sentEl.textContent = item.sentence;

    ch.lanes.forEach((lane, idx) => {
      const text = laneLabelForItem(ch, item, idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calm-btn';
      btn.disabled = Boolean(solvedRound);
      btn.textContent = `${idx + 1}. ${text.main} (${text.sub})`;
      btn.addEventListener('click', () => submitLane(idx, true));
      choicesEl.appendChild(btn);
    });

    fbEl.textContent = state.feedbackText;
    fbEl.style.color = state.feedbackTone === 'retry' ? '#B45309' : '#0F766E';
    nextBtn.hidden = !solvedRound;
    nextBtn.textContent = 'Next Clue →';
  }

  function wrapLines(text, maxWidth, font) {
    ctx.font = font;
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxWidth) current = test;
      else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawRoundedRect(x, y, w, h, r, fill, stroke, lineW) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW || 2;
      ctx.stroke();
    }
  }

  function drawHudAndGuide(ch, item) {
    // Backdrop image
    if (ART.backdrop.complete && ART.backdrop.naturalWidth > 0) {
      ctx.drawImage(ART.backdrop, 0, 0, W, H);
      ctx.fillStyle = 'rgba(6, 20, 28, 0.72)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#071B24';
      ctx.fillRect(0, 0, W, H);
    }

    // Left Nora Guide Card
    drawRoundedRect(20, 20, 218, 680, 18, 'rgba(11, 32, 39, 0.92)', '#2DD4BF', 2.5);
    if (ART.badge.complete && ART.badge.naturalWidth > 0) {
      ctx.drawImage(ART.badge, 34, 32, 40, 40);
    }
    ctx.fillStyle = '#5EEAD4';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Magnifier Club', 82, 50);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(`Clue ${Math.min(state.roundIndex + 1, state.queue.length)} of ${state.queue.length}`, 82, 68);

    const guideImg = state.noraMood === 'celebrate'
      ? ART.guideCelebrate
      : state.noraMood === 'encourage'
        ? ART.guideEncourage
        : ART.guideIdle;
    if (guideImg.complete && guideImg.naturalWidth > 0) {
      ctx.drawImage(guideImg, 36, 92, 186, 186);
    }

    // Score & Round Shields
    drawRoundedRect(34, 288, 190, 96, 12, '#06131A', '#155E75', 1.5);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`★ Stars: ${state.stars}/${state.queue.length}`, 48, 316);
    ctx.fillStyle = '#99F6E4';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`Streak: ${state.streak}  (Best ${state.bestStreak})`, 48, 341);

    // Shield pips
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 12.5px system-ui, sans-serif';
    ctx.fillText('Round Shields:', 48, 368);
    for (let i = 0; i < MAX_PIPS; i += 1) {
      ctx.beginPath();
      ctx.arc(148 + i * 14, 363, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = i < state.pips ? '#34D399' : '#334155';
      ctx.fill();
    }

    // Nora Speech Bubble
    const bubbleBorder = state.feedbackTone === 'good'
      ? '#34D399'
      : state.feedbackTone === 'retry'
        ? '#FBBF24'
        : '#38BDF8';
    drawRoundedRect(34, 400, 190, 280, 14, '#081C24', bubbleBorder, 2);
    ctx.fillStyle = bubbleBorder;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText('Nora says:', 48, 424);
    ctx.fillStyle = '#F8FAFC';
    const fbLines = wrapLines(state.feedbackText, 162, '700 13.5px system-ui, sans-serif');
    fbLines.slice(0, 11).forEach((ln, idx) => {
      ctx.fillText(ln, 48, 448 + idx * 20);
    });

    // Top Mystery Case Prompt Card
    drawRoundedRect(254, 20, 1006, 148, 18, 'rgba(11, 32, 39, 0.94)', '#38BDF8', 2.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5EEAD4';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(`${ch.label}  ·  ${ch.code}`, 276, 46);

    if (item && state.phase !== 'victory') {
      drawRoundedRect(1020, 32, 220, 44, 10, '#F59E0B', '#FDE68A', 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(item.word, 1130, 62);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      const sentLines = wrapLines(item.sentence, 960, '800 23px system-ui, sans-serif');
      sentLines.slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, 276, 94 + idx * 32);
      });
    }
  }

  function drawLanesAndDisc(ch, item) {
    drawRoundedRect(254, 184, 1006, 516, 18, 'rgba(6, 19, 26, 0.88)', '#155E75', 2);

    // Focus Beat Band
    ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
    ctx.fillRect(262, HIT_ZONE_MIN, 990, HIT_ZONE_MAX - HIT_ZONE_MIN);
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(262, HIT_ZONE_MIN);
    ctx.lineTo(1252, HIT_ZONE_MIN);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 4; i += 1) {
      const cx = LANE_X[i];
      const left = cx - LANE_W / 2;
      const lane = ch.lanes[i];
      const isHover = state.hoverLane === i;
      const flash = state.laneFlash[i];
      const bg = flash > 0
        ? 'rgba(45, 212, 191, 0.28)'
        : isHover
          ? 'rgba(56, 189, 248, 0.14)'
          : 'rgba(11, 32, 39, 0.72)';

      drawRoundedRect(left, 198, LANE_W, 488, 14, bg, lane.color, isHover ? 3 : 1.8);

      // Vertical center guide rail
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, 224);
      ctx.lineTo(cx, RING_Y - 46);
      ctx.stroke();

      // Target Magnifier Ring + Label Button
      ctx.beginPath();
      ctx.arc(cx, RING_Y, 38, 0, Math.PI * 2);
      ctx.fillStyle = flash > 0 ? lane.color : 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = lane.color;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = flash > 0 ? '#0F172A' : '#FFFFFF';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(lane.key, cx, RING_Y + 8);

      const text = laneLabelForItem(ch, item, i);
      drawRoundedRect(left + 8, 626, LANE_W - 16, 52, 10, '#0F172A', lane.color, 1.5);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 13.5px system-ui, sans-serif';
      const lines = wrapLines(text.main, LANE_W - 28, '800 13.5px system-ui, sans-serif');
      if (lines.length >= 2) {
        ctx.fillText(lines[0], cx, 646);
        ctx.fillText(lines[1], cx, 665);
      } else {
        ctx.fillText(text.main, cx, 650);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 11.5px system-ui, sans-serif';
        ctx.fillText(text.sub, cx, 668);
      }
    }

    // Falling Clue Disc (sweeps smoothly across the target lane — wait: centered above lanes so it NEVER gives away the answer lane!)
    if (item && state.phase !== 'victory') {
      const discX = 685;
      const inZone = state.discY >= HIT_ZONE_MIN && state.discY <= HIT_ZONE_MAX;
      drawRoundedRect(discX - 132, state.discY - 34, 264, 68, 34, inZone ? '#FBBF24' : '#0EA5E9', '#FFFFFF', 3);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.fillText(item.word, discX, state.discY + 9);

      ctx.fillStyle = inZone ? '#5EEAD4' : '#94A3B8';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillText(inZone ? 'NOW! Tap Lane 1, 2, 3, or 4!' : 'Read & get ready...', discX, state.discY - 44);
    }

    // Sparkles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawOverlays() {
    if (state.paused) {
      ctx.fillStyle = 'rgba(2, 10, 14, 0.8)';
      ctx.fillRect(0, 0, W, H);
      drawRoundedRect(410, 250, 460, 210, 18, '#0B2027', '#2DD4BF', 3);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText('Detective Break (Paused)', 640, 325);
      ctx.fillStyle = '#99F6E4';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText('Press P or click Pause to resume.', 640, 370);
      return;
    }
    if (state.phase === 'victory') {
      ctx.fillStyle = 'rgba(2, 10, 14, 0.78)';
      ctx.fillRect(254, 184, 1006, 516);
      drawRoundedRect(420, 270, 670, 310, 20, '#0B2027', '#FBBF24', 3);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDE68A';
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.fillText('Case Vault Unlocked!', 755, 345);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText(`Stars Earned: ${state.stars}/${state.queue.length}  ·  Best Streak: ${state.bestStreak}`, 755, 398);
      ctx.fillStyle = '#99F6E4';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText('Click anywhere on the board or press R for a fresh set of words!', 755, 445);
      drawRoundedRect(635, 482, 240, 52, 12, '#2DD4BF', '#FFFFFF', 2);
      ctx.fillStyle = '#042F2E';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.fillText('Play New Words', 755, 515);
    }
  }

  let lastTs = 0;
  function tick(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    if (!state.paused && !state.calmMode) {
      for (let i = 0; i < 4; i += 1) {
        if (state.laneFlash[i] > 0) state.laneFlash[i] = Math.max(0, state.laneFlash[i] - dt);
      }
      if (state.moodTimer > 0) {
        state.moodTimer -= dt;
        if (state.moodTimer <= 0 && state.phase === 'playing') state.noraMood = 'idle';
      }
      state.particles = state.particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      if (state.phase === 'playing') {
        state.discY += state.discSpeed * dt;
        if (state.discY > RING_Y + 46) {
          state.discY = DISC_START_Y;
          state.streak = 0;
          state.pips = Math.max(1, state.pips - 1);
          const item = currentItem();
          state.noraMood = 'encourage';
          state.moodTimer = 1.2;
          state.feedbackTone = 'retry';
          state.feedbackText = item ? `Glided past! Try again: ${item.why}` : 'Try again!';
          sfxMiss();
          updateStatusReadout();
        }
      } else if (state.phase === 'feedback') {
        state.feedbackTimer -= dt;
        if (state.feedbackTimer <= 0) advanceRound();
      }
    }

    const ch = activeChapter();
    const item = currentItem();
    drawHudAndGuide(ch, item);
    drawLanesAndDisc(ch, item);
    drawOverlays();
    window.requestAnimationFrame(tick);
  }

  function canvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * W,
      y: ((evt.clientY - rect.top) / rect.height) * H
    };
  }

  function laneAtX(x) {
    for (let i = 0; i < 4; i += 1) {
      if (x >= LANE_X[i] - LANE_W / 2 && x <= LANE_X[i] + LANE_W / 2) return i;
    }
    return -1;
  }

  canvas.addEventListener('pointermove', (evt) => {
    const pt = canvasCoords(evt);
    state.hoverLane = pt.y >= 190 ? laneAtX(pt.x) : -1;
  });

  canvas.addEventListener('pointerdown', (evt) => {
    if (state.phase === 'victory') {
      startChapter(state.chapterIndex, true);
      return;
    }
    const pt = canvasCoords(evt);
    const lane = laneAtX(pt.x);
    if (lane >= 0 && pt.y >= 190) submitLane(lane, false);
  });

  function toggleCalm(forceVal) {
    state.calmMode = typeof forceVal === 'boolean' ? forceVal : !state.calmMode;
    calmOverlay.classList.toggle('active', state.calmMode);
    calmBtn.classList.toggle('bar-btn-calm-on', state.calmMode);
    calmBtn.textContent = state.calmMode ? '🌿 Calm Mode: ON' : '🌿 Calm Mode: OFF';
    if (state.calmMode) renderCalmCard(state.phase === 'feedback');
  }

  function togglePause() {
    state.paused = !state.paused;
    pauseBtn.textContent = state.paused ? '▶ Resume' : '⏸ Pause';
    if (state.paused && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  DATA.chapters.forEach((ch, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = ch.label;
    chapterSelect.appendChild(opt);
  });

  chapterSelect.addEventListener('change', () => {
    startChapter(Number.parseInt(chapterSelect.value, 10) || 0, true);
  });
  document.getElementById('newSetBtn').addEventListener('click', () => startChapter(state.chapterIndex, true));
  pauseBtn.addEventListener('click', togglePause);
  calmBtn.addEventListener('click', () => toggleCalm());
  document.getElementById('calmNextBtn').addEventListener('click', () => {
    if (state.phase === 'victory') startChapter(state.chapterIndex, true);
    else advanceRound();
  });
  document.getElementById('calmVoiceBtn').addEventListener('click', () => {
    const item = currentItem();
    if (item) speakText(`${item.word}. ${item.sentence}`);
  });
  sfxBtn.addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    sfxBtn.textContent = state.sfxOn ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  });
  voiceBtn.addEventListener('click', () => {
    state.voiceOn = !state.voiceOn;
    voiceBtn.textContent = state.voiceOn ? '🗣 Voice: ON' : '🗣 Voice: OFF';
    if (!state.voiceOn && window.speechSynthesis) window.speechSynthesis.cancel();
    else if (currentItem()) speakText(`${currentItem().word}. ${currentItem().sentence}`);
  });
  document.getElementById('fullscreenBtn').addEventListener('click', () => {
    const el = document.getElementById('canvasFrame');
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });

  window.addEventListener('keydown', (evt) => {
    if (evt.target && (evt.target.tagName === 'SELECT' || evt.target.tagName === 'INPUT')) return;
    const key = evt.key.toLowerCase();
    if (key >= '1' && key <= '4') submitLane(Number.parseInt(key, 10) - 1, state.calmMode);
    else if (key === 'p') togglePause();
    else if (key === 'c') toggleCalm();
    else if (key === 'm') sfxBtn.click();
    else if (key === 'n' || (key === 'r' && state.phase === 'victory')) startChapter(state.chapterIndex, true);
  });

  startChapter(0, false);
  window.requestAnimationFrame(tick);
})();
