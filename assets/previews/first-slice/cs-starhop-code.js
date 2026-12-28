(() => {
  'use strict';

  const DATA = window.CS_STARHOP_CODE_DATA;
  if (!DATA || !Array.isArray(DATA.chapters) || DATA.chapters.length === 0) {
    throw new Error('Missing CS_STARHOP_CODE_DATA');
  }

  const W = 1280;
  const H = 720;
  const ROUND_COUNT = 6;
  const MAX_PIPS = 3;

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
    beacons: [],
    beaconIdx: 0,
    pips: MAX_PIPS,
    streak: 0,
    bestStreak: 0,
    firstTrySolved: 0,
    hadWrongOnCurrent: false,
    phase: 'playing',
    feedbackOk: false,
    feedbackTitle: '',
    feedbackBody: '',
    previewPath: [],
    seqOrder: [],
    calmMode: false,
    paused: false,
    sfxOn: true,
    hoverTarget: null,
    hitRegions: [],
    stars: [],
    audioCtx: null,
    speechSupported: typeof window.speechSynthesis !== 'undefined',
    tick: 0
  };
  state.rng = mulberry32(state.seed);
  for (let i = 0; i < 36; i += 1) {
    state.stars.push({
      x: 30 + state.rng() * 1220,
      y: 25 + state.rng() * 670,
      r: 1.2 + state.rng() * 2.1,
      phase: state.rng() * Math.PI * 2
    });
  }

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
    state.beacons = pool.slice(0, Math.min(ROUND_COUNT, pool.length)).map((item) => prepareItem(item, state.rng));
    state.prevFirstByChapter[chapter.id] = state.beacons[0] ? state.beacons[0].id : null;
    state.beaconIdx = 0;
    state.pips = MAX_PIPS;
    state.streak = 0;
    state.bestStreak = 0;
    state.firstTrySolved = 0;
    state.hadWrongOnCurrent = false;
    state.phase = 'playing';
    state.seqOrder = [];
    state.previewPath = [];
    state.feedbackTitle = '';
    state.feedbackBody = '';
    stopSpeech();
    updateToolbar();
    if (state.calmMode) renderCalm();
  }

  function currentBeacon() {
    return state.beacons[state.beaconIdx] || null;
  }

  function traceGridSteps(grid, steps) {
    const path = [[grid.start[0], grid.start[1]]];
    let r = grid.start[0];
    let c = grid.start[1];
    const rockSet = new Set(grid.rocks.map(([rr, cc]) => `${rr},${cc}`));
    for (const step of steps) {
      if (step === 'R') c += 1;
      else if (step === 'L') c -= 1;
      else if (step === 'U') r -= 1;
      else if (step === 'D') r += 1;
      if (r < 0 || r >= grid.rows || c < 0 || c >= grid.cols || rockSet.has(`${r},${c}`)) {
        break;
      }
      path.push([r, c]);
    }
    return path;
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

  function sfxClick() { playTone(620, 760, 0.05, 'sine', 0.08); }
  function sfxWrong() { playTone(220, 120, 0.18, 'triangle', 0.11); }
  function sfxLaunch() {
    [523, 659, 880, 1175].forEach((n, idx) => {
      setTimeout(() => playTone(n, n * 1.03, 0.12, 'triangle', 0.11), idx * 50);
    });
  }

  function stopSpeech() {
    if (state.speechSupported) window.speechSynthesis.cancel();
  }

  function speakPrompt() {
    const item = currentBeacon();
    if (!state.speechSupported || !item) return;
    window.speechSynthesis.cancel();
    const parts = [item.prompt];
    if (item.kind === 'choice') {
      item.choices.forEach((c, idx) => parts.push(`Option ${idx + 1}: ${c}`));
    } else if (item.kind === 'grid') {
      item.choices.forEach((c, idx) => parts.push(`Program ${idx + 1}: ${c.label}`));
    } else if (item.shuffledCards) {
      item.shuffledCards.forEach((c, idx) => parts.push(`Step ${idx + 1}: ${c.text}`));
    }
    const utter = new SpeechSynthesisUtterance(parts.join('. '));
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  }

  function handleChoiceOrGridAnswer(idx) {
    const item = currentBeacon();
    if (!item || (item.kind !== 'choice' && item.kind !== 'grid') || state.phase !== 'playing' || state.paused) return;
    if (item.kind === 'grid') {
      state.previewPath = traceGridSteps(item.grid, item.choices[idx].steps);
    }
    if (idx === item.correctIndex) markSolved(item.explanation);
    else markWrong(item.hint);
  }

  function toggleSequenceCard(displayIdx) {
    const item = currentBeacon();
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
    const item = currentBeacon();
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
    state.feedbackTitle = 'Beacon Online!';
    state.feedbackBody = explanation;
    sfxLaunch();
    if (state.calmMode) renderCalm();
  }

  function markWrong(hint) {
    stopSpeech();
    state.hadWrongOnCurrent = true;
    state.streak = 0;
    state.pips = Math.max(0, state.pips - 1);
    const note = state.pips === 0 ? ' Rover shields recharged—debug and try again!' : '';
    if (state.pips === 0) state.pips = MAX_PIPS;
    state.phase = 'feedback';
    state.feedbackOk = false;
    state.feedbackTitle = 'Debug & Try Again';
    state.feedbackBody = `${hint}${note}`;
    sfxWrong();
    if (state.calmMode) renderCalm();
  }

  function continueFromFeedback() {
    if (state.phase !== 'feedback' || state.paused) return;
    if (state.feedbackOk) {
      if (state.beaconIdx + 1 >= state.beacons.length) {
        state.phase = 'victory';
        sfxLaunch();
      } else {
        state.beaconIdx += 1;
        state.pips = MAX_PIPS;
        state.hadWrongOnCurrent = false;
        state.seqOrder = [];
        state.previewPath = [];
        state.phase = 'playing';
      }
    } else {
      state.previewPath = [];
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

  function buildCalmGridTable(item) {
    const table = document.createElement('table');
    table.className = 'calm-grid';
    table.setAttribute('aria-label', '4 by 4 rover grid');
    const pathSet = new Set(state.previewPath.map(([r, c]) => `${r},${c}`));
    const rockSet = new Set(item.grid.rocks.map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < item.grid.rows; r += 1) {
      const tr = document.createElement('tr');
      for (let c = 0; c < item.grid.cols; c += 1) {
        const td = document.createElement('td');
        if (pathSet.has(`${r},${c}`)) td.className = 'path';
        if (r === item.grid.start[0] && c === item.grid.start[1]) td.textContent = '🤖';
        else if (r === item.grid.goal[0] && c === item.grid.goal[1]) td.textContent = '⭐';
        else if (rockSet.has(`${r},${c}`)) td.textContent = '🪨';
        else if (pathSet.has(`${r},${c}`)) td.textContent = '•';
        tr.append(td);
      }
      table.append(tr);
    }
    return table;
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
      ? `Mission Complete: ${state.beacons.length}/${state.beacons.length}`
      : `Beacon ${state.beaconIdx + 1} of ${state.beacons.length} · Streak ${state.streak}`;
    top.append(leftTop, rightTop);
    card.append(top);

    if (state.paused) {
      const pTitle = document.createElement('p');
      pTitle.className = 'calm-prompt';
      pTitle.textContent = 'Mission Paused — Click Resume (or press P) when ready.';
      const resumeBtn = document.createElement('button');
      resumeBtn.type = 'button';
      resumeBtn.className = 'calm-action-btn';
      resumeBtn.textContent = 'Resume Mission';
      resumeBtn.addEventListener('click', togglePause);
      card.append(pTitle, resumeBtn);
      calmOverlay.replaceChildren(card);
      return;
    }

    if (state.phase === 'victory') {
      const vTitle = document.createElement('p');
      vTitle.className = 'calm-prompt';
      vTitle.textContent = `Starhop Mission Complete! Cosmo says: "Great coding on ${chapter.title}!"`;
      const stats = document.createElement('p');
      stats.textContent = `Beacons powered: ${state.beacons.length} · First-try solves: ${state.firstTrySolved}/${state.beacons.length} · Best streak: ${state.bestStreak}`;
      const row = document.createElement('div');
      row.className = 'calm-row-actions';
      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'calm-action-btn';
      again.textContent = 'New Mission';
      again.addEventListener('click', () => startChapter(state.chapterIdx, true));
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'calm-action-btn secondary';
      nextBtn.textContent = 'Next Chapter';
      nextBtn.addEventListener('click', () => startChapter((state.chapterIdx + 1) % DATA.chapters.length, true));
      row.append(again, nextBtn);
      card.append(vTitle, stats, row);
      calmOverlay.replaceChildren(card);
      return;
    }

    const item = currentBeacon();
    const badge = document.createElement('span');
    badge.className = 'calm-badge';
    badge.textContent = `${item.badge} · ${item.focusSkill}`;
    const prompt = document.createElement('p');
    prompt.className = 'calm-prompt';
    prompt.style.marginTop = '12px';
    prompt.textContent = item.prompt;
    card.append(badge, prompt);

    if (item.kind === 'grid') {
      const wrap = document.createElement('div');
      wrap.className = 'calm-grid-wrap';
      const list = document.createElement('div');
      list.className = 'calm-choices';
      item.choices.forEach((choiceObj, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-choice-btn';
        btn.disabled = state.phase !== 'playing';
        const num = document.createElement('span');
        num.className = 'calm-num';
        num.textContent = String(idx + 1);
        const txt = document.createElement('span');
        txt.textContent = choiceObj.label;
        btn.append(num, txt);
        btn.addEventListener('click', () => handleChoiceOrGridAnswer(idx));
        list.append(btn);
      });
      wrap.append(buildCalmGridTable(item), list);
      card.append(wrap);
    } else if (item.kind === 'choice') {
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
        btn.addEventListener('click', () => handleChoiceOrGridAnswer(idx));
        list.append(btn);
      });
      card.append(list);
    } else {
      const slotTitles = ['1. First', '2. Next', '3. Last'];
      const slots = document.createElement('div');
      slots.className = 'calm-slots';
      slotTitles.forEach((label, slotIdx) => {
        const box = document.createElement('div');
        box.className = 'calm-slot';
        const heading = document.createElement('strong');
        heading.textContent = label;
        const body = document.createElement('span');
        const picked = state.seqOrder[slotIdx];
        body.textContent = picked !== undefined ? item.shuffledCards[picked].text : 'Pick a step below…';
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
      nextBtn.textContent = state.feedbackOk ? (state.beaconIdx + 1 >= state.beacons.length ? 'See Mission Summary' : 'Next Beacon') : 'Try Again';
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

  function drawOrbitTrack() {
    drawRoundedRect(34, 574, 250, 112, 16, 'rgba(7, 11, 25, 0.90)', '#A78BFA', 2);
    ctx.fillStyle = '#DDD6FE';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STARHOP ORBIT BEACONS', 159, 598);

    const solvedCount = state.phase === 'victory'
      ? state.beacons.length
      : state.beaconIdx + (state.phase === 'feedback' && state.feedbackOk ? 1 : 0);

    for (let i = 0; i < state.beacons.length; i += 1) {
      const bx = 62 + i * 38;
      ctx.beginPath();
      ctx.arc(bx, 632, 12, 0, Math.PI * 2);
      ctx.fillStyle = i < solvedCount ? '#22C55E' : i === state.beaconIdx && state.phase !== 'victory' ? '#A78BFA' : '#1E1B4B';
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(`${solvedCount} of ${state.beacons.length} Beacons Online`, 159, 670);
  }

  function drawGuidePanel() {
    const imgKey = state.phase === 'victory' || (state.phase === 'feedback' && state.feedbackOk)
      ? 'guideCelebrate'
      : (state.phase === 'feedback' && !state.feedbackOk ? 'guideEncourage' : 'guideIdle');
    const img = ART[imgKey];
    drawRoundedRect(34, 108, 250, 452, 18, 'rgba(7, 11, 25, 0.88)', '#A78BFA', 2.5);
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
    ctx.fillStyle = '#C4B5FD';
    ctx.fillText('Guide: Cosmo', 159, 372);
    const guideLine = state.phase === 'feedback' ? state.feedbackTitle : DATA.chapters[state.chapterIdx].goal;
    drawWrappedText(guideLine, 159, 398, 220, 19, '700 13.5px system-ui, sans-serif', '#CBD5E1', 'center');

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText('ROVER SHIELDS', 159, 502);
    for (let i = 0; i < MAX_PIPS; i += 1) {
      const px = 114 + i * 45;
      ctx.beginPath();
      ctx.arc(px, 528, 12, 0, Math.PI * 2);
      ctx.fillStyle = i < state.pips ? '#A78BFA' : '#312E81';
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawTopHud(chapter) {
    drawRoundedRect(34, 20, 1212, 70, 14, 'rgba(7, 11, 25, 0.90)', '#312E81', 2);
    ctx.textAlign = 'left';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = '#DDD6FE';
    ctx.fillText(`${chapter.code} · ${chapter.title}`, 56, 50);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(DATA.mapTitle, 56, 73);

    drawRoundedRect(1070, 32, 156, 46, 10, '#0F1733', '#A78BFA', 1.5);
    ctx.fillStyle = '#DDD6FE';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Streak: ${state.streak}`, 1148, 61);
  }

  function drawGridPuzzle(item) {
    const gx = 334;
    const gy = 278;
    const cell = 64;
    const gridW = item.grid.cols * cell;
    const gridH = item.grid.rows * cell;
    drawRoundedRect(gx - 6, gy - 6, gridW + 12, gridH + 12, 12, '#0F172A', '#6366F1', 2.5);

    const pathSet = new Set(state.previewPath.map(([r, c]) => `${r},${c}`));
    const rockSet = new Set(item.grid.rocks.map(([r, c]) => `${r},${c}`));

    for (let r = 0; r < item.grid.rows; r += 1) {
      for (let c = 0; c < item.grid.cols; c += 1) {
        const cx = gx + c * cell;
        const cy = gy + r * cell;
        const onPath = pathSet.has(`${r},${c}`);
        drawRoundedRect(cx + 3, cy + 3, cell - 6, cell - 6, 8, onPath ? '#1D4ED8' : '#1E293B', '#475569', 1);
        ctx.font = '28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        if (r === item.grid.start[0] && c === item.grid.start[1]) {
          ctx.fillText('🤖', cx + cell / 2, cy + 42);
        } else if (r === item.grid.goal[0] && c === item.grid.goal[1]) {
          ctx.fillText('⭐', cx + cell / 2, cy + 42);
        } else if (rockSet.has(`${r},${c}`)) {
          ctx.fillText('🪨', cx + cell / 2, cy + 42);
        } else if (onPath) {
          ctx.fillStyle = '#93C5FD';
          ctx.beginPath();
          ctx.arc(cx + cell / 2, cy + cell / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    item.choices.forEach((choiceObj, idx) => {
      const y = 286 + idx * 82;
      const isHover = state.hoverTarget === `grid-${idx}`;
      const isCorrectShown = state.phase === 'feedback' && state.feedbackOk && idx === item.correctIndex;
      const fill = isCorrectShown ? '#DCFCE7' : isHover ? '#EDE9FE' : '#F8FAFC';
      const stroke = isCorrectShown ? '#16A34A' : isHover ? '#6D28D9' : '#0F172A';
      drawRoundedRect(626, y, 590, 68, 12, fill, stroke, 2.5);
      drawRoundedRect(640, y + 16, 36, 36, 8, '#0F172A', null, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), 658, y + 40);
      drawWrappedText(choiceObj.label, 692, y + 40, 504, 21, '800 18px system-ui, sans-serif', '#0F172A', 'left');
      registerRegion(`grid-${idx}`, 626, y, 590, 68, () => handleChoiceOrGridAnswer(idx));
    });
  }

  function drawChoiceCards(item) {
    item.choices.forEach((choiceText, idx) => {
      const y = 326 + idx * 78;
      const isHover = state.hoverTarget === `choice-${idx}`;
      const isCorrectShown = state.phase === 'feedback' && state.feedbackOk && idx === item.correctIndex;
      const fill = isCorrectShown ? '#DCFCE7' : isHover ? '#EDE9FE' : '#F8FAFC';
      const stroke = isCorrectShown ? '#16A34A' : isHover ? '#6D28D9' : '#0F172A';
      drawRoundedRect(334, y, 882, 64, 12, fill, stroke, 2.5);
      drawRoundedRect(350, y + 14, 36, 36, 8, '#0F172A', null, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), 368, y + 38);
      drawWrappedText(choiceText, 404, y + 39, 790, 22, '800 19px system-ui, sans-serif', '#0F172A', 'left');
      registerRegion(`choice-${idx}`, 334, y, 882, 64, () => handleChoiceOrGridAnswer(idx));
    });
  }

  function drawSequenceBoard(item) {
    const slotLabels = ['1. First', '2. Next', '3. Last'];
    slotLabels.forEach((lbl, slotIdx) => {
      const sx = 334 + slotIdx * 298;
      const picked = state.seqOrder[slotIdx];
      drawRoundedRect(sx, 286, 286, 88, 12, picked !== undefined ? '#EDE9FE' : '#F1F5F9', '#7C3AED', 2);
      ctx.fillStyle = '#5B21B6';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, sx + 12, 307);
      const txt = picked !== undefined ? item.shuffledCards[picked].text : 'Click a step below…';
      drawWrappedText(txt, sx + 12, 329, 262, 18, '700 13.5px system-ui, sans-serif', '#0F172A', 'left');
    });

    item.shuffledCards.forEach((entry, idx) => {
      const y = 388 + idx * 56;
      const slotNum = state.seqOrder.indexOf(idx);
      const isHover = state.hoverTarget === `seq-${idx}`;
      drawRoundedRect(334, y, 882, 48, 10, slotNum >= 0 ? '#DBEAFE' : isHover ? '#EDE9FE' : '#F8FAFC', '#0F172A', 2);
      drawRoundedRect(346, y + 8, 34, 32, 8, slotNum >= 0 ? '#5B21B6' : '#0F172A', null, 0);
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
    const item = currentBeacon();
    if (!item) return;
    drawRoundedRect(306, 108, 940, 578, 18, 'rgba(255, 255, 255, 0.96)', '#A78BFA', 3);

    drawRoundedRect(334, 128, 300, 32, 999, '#EDE9FE', '#8B5CF6', 1.5);
    ctx.fillStyle = '#5B21B6';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${item.badge} · ${item.focusSkill}`, 484, 149);

    ctx.fillStyle = '#475569';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Beacon ${state.beaconIdx + 1} of ${state.beacons.length}`, 1216, 150);

    drawWrappedText(item.prompt, 334, 194, 880, 30, '800 22.5px system-ui, sans-serif', '#0F172A', 'left');

    if (item.kind === 'grid') drawGridPuzzle(item);
    else if (item.kind === 'choice') drawChoiceCards(item);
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
      ctx.fillText(ok ? (state.beaconIdx + 1 >= state.beacons.length ? 'Finish Mission' : 'Next Beacon →') : 'Debug Again', 1109, 621);
      registerRegion('continue', 1002, 586, 214, 56, continueFromFeedback);
    }
  }

  function drawVictoryPanel(chapter) {
    drawRoundedRect(306, 108, 940, 578, 18, 'rgba(255, 255, 255, 0.97)', '#16A34A', 3.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#15803D';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('Starhop Mission Complete!', 776, 210);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(chapter.title, 776, 258);
    ctx.fillStyle = '#334155';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Beacons Powered: ${state.beacons.length}/${state.beacons.length}  ·  First-Try Solves: ${state.firstTrySolved}/${state.beacons.length}  ·  Best Streak: ${state.bestStreak}`, 776, 326);

    drawRoundedRect(516, 404, 240, 60, 12, '#0F766E', '#0F172A', 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText('New Mission', 636, 441);
    registerRegion('victory-new', 516, 404, 240, 60, () => startChapter(state.chapterIdx, true));

    drawRoundedRect(788, 404, 240, 60, 12, '#A78BFA', '#0F172A', 2.5);
    ctx.fillStyle = '#1E1038';
    ctx.fillText('Next Chapter →', 908, 441);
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
      ctx.fillStyle = 'rgba(7, 11, 25, 0.56)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#070B19';
      ctx.fillRect(0, 0, W, H);
    }

    if (!state.calmMode && !state.paused) {
      state.stars.forEach((st) => {
        const alpha = 0.35 + 0.35 * Math.sin(state.tick * 0.04 + st.phase);
        ctx.fillStyle = `rgba(224, 231, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const chapter = DATA.chapters[state.chapterIdx];
    drawTopHud(chapter);
    drawGuidePanel();
    drawOrbitTrack();

    if (state.phase === 'victory') drawVictoryPanel(chapter);
    else drawPlayCard();

    if (state.paused) {
      ctx.fillStyle = 'rgba(7, 11, 25, 0.84)';
      ctx.fillRect(0, 0, W, H);
      drawRoundedRect(410, 250, 460, 200, 18, '#FFFFFF', '#A78BFA', 3.5);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Mission Paused', 640, 325);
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
      const item = currentBeacon();
      if (!item || state.phase !== 'playing') return;
      if (item.kind === 'choice' || item.kind === 'grid') handleChoiceOrGridAnswer(idx);
      else toggleSequenceCard(idx);
      return;
    }
    if (key === 'enter') {
      if (state.phase === 'feedback') {
        evt.preventDefault();
        continueFromFeedback();
      } else if (state.phase === 'playing') {
        const item = currentBeacon();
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
  document.getElementById('speakBtn').addEventListener('click', speakPrompt);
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
