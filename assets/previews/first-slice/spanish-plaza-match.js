(() => {
  'use strict';

  const DATA = window.SPANISH_PLAZA_MATCH_DATA;
  if (!DATA || !Array.isArray(DATA.chapters) || DATA.chapters.length === 0) {
    throw new Error('Missing SPANISH_PLAZA_MATCH_DATA');
  }

  const W = 1280;
  const H = 720;
  const ROUND_COUNT = 6;
  const MAX_PIPS = 3;
  const BANNER_COLORS = ['#FB7185', '#FBBF24', '#34D399', '#38BDF8', '#A78BFA', '#F97316'];

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const calmOverlay = document.getElementById('calmOverlay');
  const canvasFrame = document.getElementById('canvasFrame');

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initialSeed() {
    const raw = new URLSearchParams(window.location.search).get('seed');
    if (raw && /^-?\d+$/.test(raw.trim())) return parseInt(raw.trim(), 10) >>> 0;
    return (Date.now() & 0xffffffff) >>> 0;
  }

  const state = {
    seed: initialSeed(),
    rng: null,
    chapterIdx: 0,
    prevFirstByChapter: {},
    stops: [],
    stopIdx: 0,
    pips: MAX_PIPS,
    streak: 0,
    bestStreak: 0,
    firstTrySolved: 0,
    hadWrongOnCurrent: false,
    phase: 'playing',
    feedbackOk: false,
    feedbackTitle: '',
    feedbackBody: '',
    seqOrder: [],
    calmMode: false,
    paused: false,
    sfxOn: true,
    hoverTarget: null,
    hitRegions: [],
    confetti: [],
    audioCtx: null,
    speechSupported: typeof window.speechSynthesis !== 'undefined',
    tick: 0
  };
  state.rng = mulberry32(state.seed);

  const ART = {};
  Object.entries(DATA.themeAssets).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    ART[key] = img;
  });

  function syncDpi() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function shuffleWithRng(list, rng) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildSequencePermutation(cards, rng) {
    const indexed = cards.map((text, origIdx) => ({ text, origIdx }));
    let shuffled = shuffleWithRng(indexed, rng);
    if (shuffled.every((entry, idx) => entry.origIdx === idx) && shuffled.length > 1) {
      const first = shuffled.shift();
      shuffled.push(first);
    }
    return shuffled;
  }

  function prepareItem(rawItem, rng) {
    if (rawItem.kind === 'sequence') {
      return { ...rawItem, shuffledCards: buildSequencePermutation(rawItem.cards, rng) };
    }
    return { ...rawItem };
  }

  function startChapter(chapterIdx, advanceRng) {
    state.chapterIdx = chapterIdx;
    const chapter = DATA.chapters[chapterIdx];
    if (advanceRng) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = mulberry32(state.seed);
    }
    const prevFirst = state.prevFirstByChapter[chapter.id] || null;
    let pool = shuffleWithRng(chapter.items, state.rng);
    if (prevFirst && pool.length > 1 && pool[0].id === prevFirst) {
      const swapIdx = 1 + Math.floor(state.rng() * (pool.length - 1));
      const tmp = pool[0];
      pool[0] = pool[swapIdx];
      pool[swapIdx] = tmp;
    }
    state.stops = pool.slice(0, Math.min(ROUND_COUNT, pool.length)).map((item) => prepareItem(item, state.rng));
    state.prevFirstByChapter[chapter.id] = state.stops[0] ? state.stops[0].id : null;
    state.stopIdx = 0;
    state.pips = MAX_PIPS;
    state.streak = 0;
    state.bestStreak = 0;
    state.firstTrySolved = 0;
    state.hadWrongOnCurrent = false;
    state.phase = 'playing';
    state.seqOrder = [];
    state.feedbackTitle = '';
    state.feedbackBody = '';
    stopSpeech();
    updateToolbar();
    if (state.calmMode) renderCalm();
  }

  function currentStop() {
    return state.stops[state.stopIdx] || null;
  }

  function ensureAudio() {
    if (!state.sfxOn) return null;
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audioCtx = new AC();
    }
    if (state.audioCtx && state.audioCtx.state === 'suspended') state.audioCtx.resume();
    return state.audioCtx;
  }

  function playTone(f1, f2, dur, wave, gainVal) {
    const ac = ensureAudio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(f1, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(50, f2), ac.currentTime + dur);
    gain.gain.setValueAtTime(gainVal, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function sfxClick() { playTone(560, 680, 0.06, 'sine', 0.08); }
  function sfxWrong() { playTone(220, 130, 0.18, 'triangle', 0.11); }
  function sfxFiesta() {
    [523, 659, 784, 1046].forEach((n, idx) => {
      setTimeout(() => playTone(n, n * 1.03, 0.13, 'triangle', 0.11), idx * 55);
    });
  }

  function stopSpeech() {
    if (state.speechSupported) window.speechSynthesis.cancel();
  }

  function speakSpanish() {
    const item = currentStop();
    if (!state.speechSupported || !item) return;
    window.speechSynthesis.cancel();
    const phrase = item.spanishPhrase || item.focusPhrase || item.prompt;
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = 'es-MX';
    utter.rate = 0.88;
    window.speechSynthesis.speak(utter);
  }

  function spawnConfetti(cx, cy, count) {
    if (state.calmMode) return;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + state.rng() * 0.4;
      const spd = 1.6 + state.rng() * 3.4;
      state.confetti.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        life: 36 + Math.floor(state.rng() * 18),
        maxLife: 54,
        color: BANNER_COLORS[i % BANNER_COLORS.length]
      });
    }
  }

  function handleChoiceAnswer(idx) {
    const item = currentStop();
    if (!item || item.kind !== 'choice' || state.phase !== 'playing' || state.paused) return;
    if (idx === item.correctIndex) markSolved(item.explanation);
    else markWrong(item.hint);
  }

  function toggleSequenceCard(displayIdx) {
    const item = currentStop();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    const pos = state.seqOrder.indexOf(displayIdx);
    if (pos >= 0) state.seqOrder.splice(pos, 1);
    else if (state.seqOrder.length < item.shuffledCards.length) state.seqOrder.push(displayIdx);
    sfxClick();
    if (state.calmMode) renderCalm();
  }

  function clearSequence() {
    if (state.phase !== 'playing' || state.paused) return;
    state.seqOrder = [];
    sfxClick();
    if (state.calmMode) renderCalm();
  }

  function submitSequence() {
    const item = currentStop();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    if (state.seqOrder.length !== item.shuffledCards.length) return;
    const ok = state.seqOrder.every((dispIdx, slot) => item.shuffledCards[dispIdx].origIdx === slot);
    if (ok) markSolved(item.explanation);
    else {
      state.seqOrder = [];
      markWrong(item.hint);
    }
  }

  function markSolved(explanation) {
    stopSpeech();
    if (!state.hadWrongOnCurrent) state.firstTrySolved += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    state.phase = 'feedback';
    state.feedbackOk = true;
    state.feedbackTitle = '¡Excelente!';
    state.feedbackBody = explanation;
    sfxFiesta();
    spawnConfetti(640, 320, 24);
    if (state.calmMode) renderCalm();
  }

  function markWrong(hint) {
    stopSpeech();
    state.hadWrongOnCurrent = true;
    state.streak = 0;
    state.pips = Math.max(0, state.pips - 1);
    const note = state.pips === 0 ? ' Plaza shields refreshed—try this phrase again!' : '';
    if (state.pips === 0) state.pips = MAX_PIPS;
    state.phase = 'feedback';
    state.feedbackOk = false;
    state.feedbackTitle = 'Intenta Otra Vez (Try Again)';
    state.feedbackBody = `${hint}${note}`;
    sfxWrong();
    if (state.calmMode) renderCalm();
  }

  function continueFromFeedback() {
    if (state.phase !== 'feedback' || state.paused) return;
    if (state.feedbackOk) {
      if (state.stopIdx + 1 >= state.stops.length) {
        state.phase = 'victory';
        sfxFiesta();
        spawnConfetti(640, 260, 34);
      } else {
        state.stopIdx += 1;
        state.pips = MAX_PIPS;
        state.hadWrongOnCurrent = false;
        state.seqOrder = [];
        state.phase = 'playing';
      }
    } else {
      state.phase = 'playing';
    }
    if (state.calmMode) renderCalm();
  }

  function updateToolbar() {
    DATA.chapters.forEach((_, idx) => {
      const btn = document.getElementById(`chapBtn${idx}`);
      if (btn) btn.classList.toggle('bar-btn-active', idx === state.chapterIdx);
    });
    const calmBtn = document.getElementById('calmBtn');
    if (calmBtn) {
      calmBtn.textContent = state.calmMode ? 'Calm Mode: ON' : 'Calm Mode: OFF';
      calmBtn.setAttribute('aria-pressed', String(state.calmMode));
      calmBtn.classList.toggle('bar-btn-calm-on', state.calmMode);
    }
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
      pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', String(state.paused));
      pauseBtn.classList.toggle('bar-btn-active', state.paused);
    }
    const sfxBtn = document.getElementById('sfxBtn');
    if (sfxBtn) {
      sfxBtn.textContent = state.sfxOn ? 'Sound: ON' : 'Sound: MUTED';
      sfxBtn.setAttribute('aria-pressed', String(state.sfxOn));
    }
    const speakBtn = document.getElementById('speakBtn');
    if (speakBtn) speakBtn.disabled = !state.speechSupported;
  }

  function toggleCalmMode() {
    state.calmMode = !state.calmMode;
    calmOverlay.hidden = !state.calmMode;
    calmOverlay.classList.toggle('active', state.calmMode);
    updateToolbar();
    if (state.calmMode) renderCalm();
  }

  function togglePause() {
    state.paused = !state.paused;
    if (state.paused) stopSpeech();
    updateToolbar();
    if (state.calmMode) renderCalm();
  }

  function renderCalm() {
    const chapter = DATA.chapters[state.chapterIdx];
    const card = document.createElement('div');
    card.className = 'calm-card';

    const top = document.createElement('div');
    top.className = 'calm-top';
    const leftTop = document.createElement('span');
    leftTop.textContent = `${chapter.code} · ${chapter.title}`;
    const rightTop = document.createElement('span');
    rightTop.className = 'calm-badge';
    rightTop.textContent = state.phase === 'victory'
      ? `Plaza Complete: ${state.stops.length}/${state.stops.length}`
      : `Card ${state.stopIdx + 1} of ${state.stops.length} · Streak ${state.streak}`;
    top.append(leftTop, rightTop);
    card.append(top);

    if (state.paused) {
      const pTitle = document.createElement('p');
      pTitle.className = 'calm-prompt';
      pTitle.textContent = 'Plaza Paused — Click Resume (or press P) whenever you are ready.';
      const resumeBtn = document.createElement('button');
      resumeBtn.type = 'button';
      resumeBtn.className = 'calm-action-btn';
      resumeBtn.textContent = 'Resume Plaza';
      resumeBtn.addEventListener('click', togglePause);
      card.append(pTitle, resumeBtn);
      calmOverlay.replaceChildren(card);
      return;
    }

    if (state.phase === 'victory') {
      const vTitle = document.createElement('p');
      vTitle.className = 'calm-prompt';
      vTitle.textContent = `¡Bravo! Plaza Complete! Mateo says: "¡Muy bien on ${chapter.title}!"`;
      const stats = document.createElement('p');
      stats.textContent = `Cards matched: ${state.stops.length} · First-try matches: ${state.firstTrySolved}/${state.stops.length} · Best streak: ${state.bestStreak}`;
      const row = document.createElement('div');
      row.className = 'calm-row-actions';
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'calm-action-btn';
      again.textContent = 'New Plaza';
      again.addEventListener('click', () => startChapter(state.chapterIdx, true));
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'calm-action-btn secondary';
      nextBtn.textContent = 'Next Topic';
      nextBtn.addEventListener('click', () => startChapter((state.chapterIdx + 1) % DATA.chapters.length, true));
      row.append(again, nextBtn);
      card.append(vTitle, stats, row);
      calmOverlay.replaceChildren(card);
      return;
    }

    const item = currentStop();
    const badge = document.createElement('span');
    badge.className = 'calm-badge';
    badge.textContent = `${item.badge} · ${item.focusPhrase}`;
    const prompt = document.createElement('p');
    prompt.className = 'calm-prompt';
    prompt.style.marginTop = '12px';
    prompt.textContent = item.prompt;
    card.append(badge, prompt);

    if (item.kind === 'choice') {
      const list = document.createElement('div');
      list.className = 'calm-choices';
      item.choices.forEach((choiceText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-choice-btn';
        btn.disabled = state.phase !== 'playing';
        const num = document.createElement('span');
        num.className = 'calm-num';
        num.textContent = String(idx + 1);
        const txt = document.createElement('span');
        txt.textContent = choiceText;
        btn.append(num, txt);
        btn.addEventListener('click', () => handleChoiceAnswer(idx));
        list.append(btn);
      });
      card.append(list);
    } else {
      const slotTitles = ['1. First', '2. Middle', '3. Last'];
      const slots = document.createElement('div');
      slots.className = 'calm-slots';
      slotTitles.forEach((label, slotIdx) => {
        const box = document.createElement('div');
        box.className = 'calm-slot';
        const heading = document.createElement('strong');
        heading.textContent = label;
        const body = document.createElement('span');
        const picked = state.seqOrder[slotIdx];
        body.textContent = picked !== undefined ? item.shuffledCards[picked].text : 'Pick a card below…';
        box.append(heading, body);
        slots.append(box);
      });
      card.append(slots);

      const list = document.createElement('div');
      list.className = 'calm-choices';
      item.shuffledCards.forEach((entry, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-choice-btn';
        btn.disabled = state.phase !== 'playing';
        const placedSlot = state.seqOrder.indexOf(idx);
        const num = document.createElement('span');
        num.className = 'calm-num';
        num.textContent = placedSlot >= 0 ? `✓${placedSlot + 1}` : String(idx + 1);
        const txt = document.createElement('span');
        txt.textContent = entry.text;
        btn.append(num, txt);
        btn.addEventListener('click', () => toggleSequenceCard(idx));
        list.append(btn);
      });
      card.append(list);

      const actRow = document.createElement('div');
      actRow.className = 'calm-row-actions';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'calm-action-btn';
      checkBtn.textContent = 'Check Order';
      checkBtn.disabled = state.phase !== 'playing' || state.seqOrder.length !== item.shuffledCards.length;
      checkBtn.addEventListener('click', submitSequence);
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'calm-action-btn secondary';
      clearBtn.textContent = 'Clear Order';
      clearBtn.disabled = state.phase !== 'playing' || state.seqOrder.length === 0;
      clearBtn.addEventListener('click', clearSequence);
      actRow.append(checkBtn, clearBtn);
      card.append(actRow);
    }

    if (state.phase === 'feedback') {
      const fb = document.createElement('div');
      fb.className = `calm-feedback ${state.feedbackOk ? 'ok' : 'warn'}`;
      const strong = document.createElement('strong');
      strong.textContent = `${state.feedbackTitle} `;
      const span = document.createElement('span');
      span.textContent = state.feedbackBody;
      fb.append(strong, span);
      const nextRow = document.createElement('div');
      nextRow.className = 'calm-row-actions';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'calm-action-btn';
      nextBtn.textContent = state.feedbackOk ? (state.stopIdx + 1 >= state.stops.length ? 'See Fiesta Summary' : 'Next Card') : 'Try Again';
      nextBtn.addEventListener('click', continueFromFeedback);
      nextRow.append(nextBtn);
      card.append(fb, nextRow);
    }

    calmOverlay.replaceChildren(card);
  }

  function drawRoundedRect(x, y, w, h, r, fill, stroke, lineW) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 2; ctx.stroke(); }
  }

  function wrapLines(text, maxW, font) {
    ctx.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW) line = test;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrappedText(text, x, y, maxW, lineH, font, color, align) {
    const lines = wrapLines(text, maxW, font);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    lines.forEach((ln, idx) => ctx.fillText(ln, x, y + idx * lineH));
    return lines.length;
  }

  function registerRegion(id, x, y, w, h, onClick) {
    state.hitRegions.push({ id, x, y, w, h, onClick });
  }

  function drawPapelPicadoBanner() {
    drawRoundedRect(34, 574, 250, 112, 16, 'rgba(26, 15, 31, 0.90)', '#FB7185', 2);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PLAZA PAPEL PICADO', 159, 598);

    const solvedCount = state.phase === 'victory'
      ? state.stops.length
      : state.stopIdx + (state.phase === 'feedback' && state.feedbackOk ? 1 : 0);

    for (let i = 0; i < state.stops.length; i += 1) {
      const fx = 55 + i * 36;
      const fy = 614;
      const lit = i < solvedCount;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 28, fy);
      ctx.lineTo(fx + 28, fy + 36);
      ctx.lineTo(fx + 14, fy + 26);
      ctx.lineTo(fx, fy + 36);
      ctx.closePath();
      ctx.fillStyle = lit ? BANNER_COLORS[i % BANNER_COLORS.length] : '#3B2248';
      ctx.fill();
      ctx.strokeStyle = i === state.stopIdx && state.phase !== 'victory' ? '#FBBF24' : '#F8FAFC';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(`${solvedCount} of ${state.stops.length} Flags Lit`, 159, 672);
  }

  function drawGuidePanel() {
    const imgKey = state.phase === 'victory' || (state.phase === 'feedback' && state.feedbackOk)
      ? 'guideCelebrate'
      : (state.phase === 'feedback' && !state.feedbackOk ? 'guideEncourage' : 'guideIdle');
    const img = ART[imgKey];
    drawRoundedRect(34, 108, 250, 452, 18, 'rgba(26, 15, 31, 0.88)', '#FB7185', 2.5);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(48, 122, 222, 224, 12);
      ctx.clip();
      ctx.drawImage(img, 48, 122, 222, 224);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = '#F9A8D4';
    ctx.fillText('Guide: Mateo', 159, 372);
    const guideLine = state.phase === 'feedback' ? state.feedbackTitle : DATA.chapters[state.chapterIdx].goal;
    drawWrappedText(guideLine, 159, 398, 220, 19, '700 13.5px system-ui, sans-serif', '#E2E8F0', 'center');

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText('PLAZA SHIELDS', 159, 502);
    for (let i = 0; i < MAX_PIPS; i += 1) {
      const px = 114 + i * 45;
      ctx.beginPath();
      ctx.arc(px, 528, 12, 0, Math.PI * 2);
      ctx.fillStyle = i < state.pips ? '#FB7185' : '#3B2248';
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawTopHud(chapter) {
    drawRoundedRect(34, 20, 1212, 70, 14, 'rgba(26, 15, 31, 0.90)', '#5B2E6E', 2);
    ctx.textAlign = 'left';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = '#FDE68A';
    ctx.fillText(`${chapter.code} · ${chapter.title}`, 56, 50);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(DATA.mapTitle, 56, 73);

    drawRoundedRect(1070, 32, 156, 46, 10, '#271730', '#FB7185', 1.5);
    ctx.fillStyle = '#FECDD3';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Streak: ${state.streak}`, 1148, 61);
  }

  function drawChoiceCards(item) {
    item.choices.forEach((choiceText, idx) => {
      const y = 326 + idx * 78;
      const isHover = state.hoverTarget === `choice-${idx}`;
      const isCorrectShown = state.phase === 'feedback' && state.feedbackOk && idx === item.correctIndex;
      const fill = isCorrectShown ? '#DCFCE7' : isHover ? '#FFE4E6' : '#F8FAFC';
      const stroke = isCorrectShown ? '#16A34A' : isHover ? '#BE123C' : '#0F172A';
      drawRoundedRect(334, y, 882, 64, 12, fill, stroke, 2.5);
      drawRoundedRect(350, y + 14, 36, 36, 8, '#0F172A', null, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), 368, y + 38);
      drawWrappedText(choiceText, 404, y + 39, 790, 22, '800 19px system-ui, sans-serif', '#0F172A', 'left');
      registerRegion(`choice-${idx}`, 334, y, 882, 64, () => handleChoiceAnswer(idx));
    });
  }

  function drawSequenceBoard(item) {
    const slotLabels = ['1. First', '2. Middle', '3. Last'];
    slotLabels.forEach((lbl, slotIdx) => {
      const sx = 334 + slotIdx * 298;
      const picked = state.seqOrder[slotIdx];
      drawRoundedRect(sx, 286, 286, 88, 12, picked !== undefined ? '#FFE4E6' : '#F1F5F9', '#E11D48', 2);
      ctx.fillStyle = '#9F1239';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, sx + 12, 307);
      const txt = picked !== undefined ? item.shuffledCards[picked].text : 'Click a card below…';
      drawWrappedText(txt, sx + 12, 329, 262, 18, '700 13.5px system-ui, sans-serif', '#0F172A', 'left');
    });

    item.shuffledCards.forEach((entry, idx) => {
      const y = 388 + idx * 56;
      const slotNum = state.seqOrder.indexOf(idx);
      const isHover = state.hoverTarget === `seq-${idx}`;
      drawRoundedRect(334, y, 882, 48, 10, slotNum >= 0 ? '#DBEAFE' : isHover ? '#FFE4E6' : '#F8FAFC', '#0F172A', 2);
      drawRoundedRect(346, y + 8, 34, 32, 8, slotNum >= 0 ? '#BE123C' : '#0F172A', null, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slotNum >= 0 ? `✓${slotNum + 1}` : String(idx + 1), 363, y + 30);
      drawWrappedText(entry.text, 394, y + 30, 804, 18, '700 16px system-ui, sans-serif', '#0F172A', 'left');
      registerRegion(`seq-${idx}`, 334, y, 882, 48, () => toggleSequenceCard(idx));
    });

    if (state.phase === 'playing') {
      const canCheck = state.seqOrder.length === item.shuffledCards.length;
      drawRoundedRect(334, 566, 220, 44, 10, canCheck ? '#0F766E' : '#94A3B8', '#0F172A', 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Check Order', 444, 594);
      if (canCheck) registerRegion('seq-submit', 334, 566, 220, 44, submitSequence);

      drawRoundedRect(570, 566, 150, 44, 10, '#E2E8F0', '#0F172A', 2);
      ctx.fillStyle = '#0F172A';
      ctx.fillText('Clear Order', 645, 594);
      if (state.seqOrder.length > 0) registerRegion('seq-clear', 570, 566, 150, 44, clearSequence);
    }
  }

  function drawPlayCard() {
    const item = currentStop();
    if (!item) return;
    drawRoundedRect(306, 108, 940, 578, 18, 'rgba(255, 255, 255, 0.96)', '#FB7185', 3);

    drawRoundedRect(334, 128, 310, 32, 999, '#FFE4E6', '#FB7185', 1.5);
    ctx.fillStyle = '#9F1239';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${item.badge} · ${item.focusPhrase}`, 489, 149);

    ctx.fillStyle = '#475569';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Card ${state.stopIdx + 1} of ${state.stops.length}`, 1216, 150);

    drawWrappedText(item.prompt, 334, 194, 880, 30, '800 23px system-ui, sans-serif', '#0F172A', 'left');

    if (item.kind === 'choice') drawChoiceCards(item);
    else drawSequenceBoard(item);

    if (state.phase === 'feedback') {
      const ok = state.feedbackOk;
      drawRoundedRect(334, 566, 650, 96, 12, ok ? '#DCFCE7' : '#FEF3C7', ok ? '#16A34A' : '#D97706', 2.5);
      ctx.fillStyle = ok ? '#14532D' : '#78350F';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.feedbackTitle, 352, 594);
      drawWrappedText(state.feedbackBody, 352, 620, 616, 21, '700 15.5px system-ui, sans-serif', ok ? '#14532D' : '#78350F', 'left');

      drawRoundedRect(1002, 586, 214, 56, 12, '#0F766E', '#0F172A', 2.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? (state.stopIdx + 1 >= state.stops.length ? 'Finish Plaza' : 'Next Card →') : 'Try Again', 1109, 621);
      registerRegion('continue', 1002, 586, 214, 56, continueFromFeedback);
    }
  }

  function drawVictoryPanel(chapter) {
    drawRoundedRect(306, 108, 940, 578, 18, 'rgba(255, 255, 255, 0.97)', '#16A34A', 3.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#15803D';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('¡Bravo! Plaza Complete!', 776, 210);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(chapter.title, 776, 258);
    ctx.fillStyle = '#334155';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Cards Matched: ${state.stops.length}/${state.stops.length}  ·  First-Try Matches: ${state.firstTrySolved}/${state.stops.length}  ·  Best Streak: ${state.bestStreak}`, 776, 326);

    drawRoundedRect(516, 404, 240, 60, 12, '#0F766E', '#0F172A', 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText('Play New Plaza', 636, 441);
    registerRegion('victory-new', 516, 404, 240, 60, () => startChapter(state.chapterIdx, true));

    drawRoundedRect(788, 404, 240, 60, 12, '#FB7185', '#0F172A', 2.5);
    ctx.fillStyle = '#2A0812';
    ctx.fillText('Next Topic →', 908, 441);
    registerRegion('victory-next', 788, 404, 240, 60, () => startChapter((state.chapterIdx + 1) % DATA.chapters.length, true));
  }

  function renderFrame() {
    state.tick += 1;
    state.hitRegions = [];
    syncDpi();
    ctx.clearRect(0, 0, W, H);

    const bg = ART.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, W, H);
      ctx.fillStyle = 'rgba(26, 15, 31, 0.56)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#1A0F1F';
      ctx.fillRect(0, 0, W, H);
    }

    const chapter = DATA.chapters[state.chapterIdx];
    drawTopHud(chapter);
    drawGuidePanel();
    drawPapelPicadoBanner();

    if (state.phase === 'victory') drawVictoryPanel(chapter);
    else drawPlayCard();

    state.confetti = state.confetti.filter((sp) => {
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.08;
      sp.life -= 1;
      if (sp.life <= 0) return false;
      ctx.globalAlpha = sp.life / sp.maxLife;
      ctx.fillStyle = sp.color;
      ctx.fillRect(sp.x - 4, sp.y - 4, 8, 8);
      ctx.globalAlpha = 1;
      return true;
    });

    if (state.paused) {
      ctx.fillStyle = 'rgba(26, 15, 31, 0.84)';
      ctx.fillRect(0, 0, W, H);
      drawRoundedRect(410, 250, 460, 200, 18, '#FFFFFF', '#FB7185', 3.5);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Plaza Paused', 640, 325);
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillStyle = '#334155';
      ctx.fillText('Click anywhere or press P to resume.', 640, 368);
      registerRegion('resume-overlay', 0, 0, W, H, togglePause);
    }

    window.requestAnimationFrame(renderFrame);
  }

  function toCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((evt.clientY - rect.top) / Math.max(1, rect.height)) * H
    };
  }

  canvas.addEventListener('pointermove', (evt) => {
    const pt = toCanvasCoords(evt);
    const hit = state.hitRegions.find((r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h);
    state.hoverTarget = hit ? hit.id : null;
  });

  canvas.addEventListener('pointerdown', (evt) => {
    const pt = toCanvasCoords(evt);
    const hit = state.hitRegions.find((r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h);
    if (hit) hit.onClick();
  });

  document.addEventListener('keydown', (evt) => {
    const key = evt.key.toLowerCase();
    if (key === 'p') { evt.preventDefault(); togglePause(); return; }
    if (key === 'c') { evt.preventDefault(); toggleCalmMode(); return; }
    if (key === 'n') { evt.preventDefault(); startChapter(state.chapterIdx, true); return; }
    if (key === 'm') { evt.preventDefault(); state.sfxOn = !state.sfxOn; updateToolbar(); return; }
    if (state.paused) return;

    if (key === '1' || key === '2' || key === '3') {
      const idx = parseInt(key, 10) - 1;
      const item = currentStop();
      if (!item || state.phase !== 'playing') return;
      if (item.kind === 'choice') handleChoiceAnswer(idx);
      else toggleSequenceCard(idx);
      return;
    }
    if (key === 'enter') {
      if (state.phase === 'feedback') {
        evt.preventDefault();
        continueFromFeedback();
      } else if (state.phase === 'playing') {
        const item = currentStop();
        if (item && item.kind === 'sequence' && state.seqOrder.length === item.shuffledCards.length) {
          evt.preventDefault();
          submitSequence();
        }
      }
    }
  });

  DATA.chapters.forEach((_, idx) => {
    const btn = document.getElementById(`chapBtn${idx}`);
    if (btn) btn.addEventListener('click', () => startChapter(idx, false));
  });
  document.getElementById('calmBtn').addEventListener('click', toggleCalmMode);
  document.getElementById('newBtn').addEventListener('click', () => startChapter(state.chapterIdx, true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('speakBtn').addEventListener('click', speakSpanish);
  document.getElementById('sfxBtn').addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    updateToolbar();
  });
  document.getElementById('fsBtn').addEventListener('click', () => {
    if (!document.fullscreenElement && canvasFrame.requestFullscreen) canvasFrame.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });

  startChapter(0, false);
  window.requestAnimationFrame(renderFrame);
})();
