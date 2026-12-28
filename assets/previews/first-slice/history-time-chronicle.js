(() => {
  'use strict';

  const DATA = window.HISTORY_TIME_CHRONICLE_DATA;
  const LIB = window.CLUE_CHRONICLE_COMMON;
  const GFX = window.CLUE_CHRONICLE_CANVAS;
  if (!DATA || !LIB || !GFX || !Array.isArray(DATA.chapters) || !DATA.chapters.length) {
    throw new Error('Missing HISTORY_TIME_CHRONICLE_DATA, CLUE_CHRONICLE_COMMON, or CLUE_CHRONICLE_CANVAS');
  }

  const ROUND_COUNT = 6;
  const MAX_PIPS = 3;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const calmOverlay = document.getElementById('calmOverlay');
  const calmLive = document.getElementById('calmLive');
  const calmStage = document.getElementById('calmStage');
  const canvasFrame = document.getElementById('canvasFrame');

  const state = {
    seed: LIB.initialSeed(),
    rng: null,
    chapterIdx: 0,
    prevFirstByChapter: {},
    stops: [],
    stopIdx: 0,
    shipProgress: 0,
    pips: MAX_PIPS,
    streak: 0,
    bestStreak: 0,
    firstTrySolved: 0,
    hadWrongOnCurrent: false,
    phase: 'playing',
    feedbackOk: false,
    feedbackTitle: '',
    feedbackBody: '',
    announcement: '',
    seqOrder: [],
    calmMode: false,
    paused: false,
    pauseDrawn: false,
    sfxOn: true,
    pointerX: 640,
    pointerY: 360,
    hoverTarget: null,
    hitRegions: [],
    sparkles: [],
    audioCtx: null,
    speechSupported: typeof window.speechSynthesis !== 'undefined',
    tick: 0
  };
  state.rng = LIB.mulberry32(state.seed);
  const sfx = LIB.createAudioHelper(state);

  const ART = {};
  Object.entries(DATA.themeAssets).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    ART[key] = img;
  });

  const THEME = {
    accent: '#38BDF8', titleColor: '#7DD3FC', streakText: '#BAE6FD',
    spotlightInner: 'rgba(56, 189, 248, 0.14)', spotlightOuter: 'rgba(56, 189, 248, 0)',
    showProgressDots: false, guideHeight: 452, guideImgH: 224, guideNameY: 372, guideGoalY: 398,
    shieldLabel: 'LANTERN SHIELDS', shieldLabelY: 502, shieldY: 528, pipActive: '#F59E0B',
    hoverFill: '#E0F2FE', hoverStroke: '#0284C7', slotFill: '#E0F2FE', seqActive: '#0369A1',
    badgeW: 300, badgeFill: '#E0F2FE', badgeText: '#075985'
  };

  function currentStop() {
    return state.stops[state.stopIdx] || null;
  }

  function drawHarborRoute(drawCtx, lib) {
    lib.drawRoundedRect(drawCtx, { x: 34, y: 576, w: 250, h: 110, r: 16, fill: 'rgba(15, 23, 42, 0.90)', stroke: '#38BDF8', lineW: 2 });
    drawCtx.textAlign = 'center';
    drawCtx.font = '800 12px system-ui, sans-serif';
    drawCtx.fillStyle = '#7DD3FC';
    drawCtx.fillText('HARBOR VOYAGE ROUTE', 159, 598);
    const startX = 58;
    const endX = 260;
    const lineY = 636;
    drawCtx.strokeStyle = '#38BDF8';
    drawCtx.lineWidth = 4;
    drawCtx.beginPath();
    drawCtx.moveTo(startX, lineY);
    drawCtx.lineTo(endX, lineY);
    drawCtx.stroke();
    const total = Math.max(2, state.stops.length);
    const targetProgress = state.phase === 'victory' ? total - 1 : state.stopIdx;
    state.shipProgress += (targetProgress - state.shipProgress) * 0.14;
    for (let i = 0; i < total; i += 1) {
      const px = startX + ((endX - startX) * i) / (total - 1);
      const done = state.phase === 'victory' || i < state.stopIdx || (i === state.stopIdx && state.phase === 'feedback' && state.feedbackOk);
      drawCtx.beginPath();
      drawCtx.arc(px, lineY, 9, 0, Math.PI * 2);
      drawCtx.fillStyle = done ? '#22C55E' : i === state.stopIdx ? '#F59E0B' : '#1E293B';
      drawCtx.fill();
      drawCtx.strokeStyle = '#F8FAFC';
      drawCtx.lineWidth = 2;
      drawCtx.stroke();
    }
    const shipX = startX + ((endX - startX) * state.shipProgress) / (total - 1);
    const bob = state.calmMode ? 0 : Math.sin(state.tick * 0.08) * 2.5;
    drawCtx.fillStyle = '#FCD34D';
    drawCtx.beginPath();
    drawCtx.moveTo(shipX - 11, lineY - 14 + bob);
    drawCtx.lineTo(shipX + 11, lineY - 14 + bob);
    drawCtx.lineTo(shipX + 7, lineY - 6 + bob);
    drawCtx.lineTo(shipX - 7, lineY - 6 + bob);
    drawCtx.closePath();
    drawCtx.fill();
    drawCtx.fillStyle = '#FFFFFF';
    drawCtx.beginPath();
    drawCtx.moveTo(shipX - 1, lineY - 28 + bob);
    drawCtx.lineTo(shipX + 9, lineY - 16 + bob);
    drawCtx.lineTo(shipX - 1, lineY - 16 + bob);
    drawCtx.closePath();
    drawCtx.fill();
    drawCtx.fillStyle = '#CBD5E1';
    drawCtx.font = '700 12.5px system-ui, sans-serif';
    drawCtx.fillText(state.phase === 'victory' ? 'All 6 Piers Logged!' : `Pier ${state.stopIdx + 1} of ${state.stops.length}`, 159, 670);
  }

  function buildViewConfig(focusKey) {
    const chapter = DATA.chapters[state.chapterIdx];
    const item = currentStop();
    return {
      state, art: ART, data: DATA, chapter, theme: THEME, maxPips: MAX_PIPS,
      item, itemList: state.stops, itemNoun: 'Harbor Stop', itemIndex: state.stopIdx,
      totalItems: state.stops.length,
      badgeText: item ? `${item.badge} · ${item.focusSkill}` : '',
      slotTitles: ['1. Earliest', '2. Middle', '3. Most Recent'],
      slotPlaceholder: 'Pick an event below…',
      checkSeqLabel: 'Check Timeline', clearSeqLabel: 'Clear Timeline',
      nextLabel: 'Sail to Next Pier', finishLabel: 'See Voyage Log',
      nextCanvasLabel: 'Sail Next →', finishCanvasLabel: 'Finish Voyage',
      pausePrompt: 'Voyage Paused — Take your time, then click Resume (or press P) when ready.',
      resumeLabel: 'Resume Voyage', pauseHeading: 'Voyage Paused',
      victoryTitle: `Harbor Chronicle Complete! Samuel says: "Fine navigating through ${chapter.title}!"`,
      victoryHeading: 'Harbor Chronicle Complete!',
      victoryStats: `Stops completed: ${state.stops.length} · First-try logs: ${state.firstTrySolved}/${state.stops.length} · Best streak: ${state.bestStreak}`,
      victorySummary: (n) => `Stops Logged: ${n}/${n}  ·  First-Try Logs: ${state.firstTrySolved}/${n}  ·  Best Streak: ${state.bestStreak}`,
      newLabel: 'New Expedition', nextChapterLabel: 'Next Era',
      newCanvasLabel: 'New Expedition', nextChapterCanvasLabel: 'Next Era →',
      announcement: state.announcement, focusKey: focusKey || null,
      drawExtraLeft: drawHarborRoute,
      onChoice: handleChoiceAnswer, onToggleSeq: toggleSequenceCard,
      onSubmitSeq: submitSequence, onClearSeq: clearSequence,
      onContinue: continueFromFeedback, onTogglePause: togglePause,
      onNew: () => startChapter(state.chapterIdx, true, 'choice-0'),
      onNextChapter: () => startChapter((state.chapterIdx + 1) % DATA.chapters.length, true, 'choice-0')
    };
  }

  function renderCalm(focusKey) {
    if (state.calmMode) LIB.renderCalmView(calmStage, calmLive, buildViewConfig(focusKey));
  }

  function startChapter(chapterIdx, advanceRng, focusKey) {
    state.chapterIdx = chapterIdx;
    const chapter = DATA.chapters[chapterIdx];
    if (advanceRng) {
      state.seed = (state.seed + 0x9e3779b9) >>> 0;
      state.rng = LIB.mulberry32(state.seed);
    }
    const prevFirst = state.prevFirstByChapter[chapter.id] || null;
    const pool = LIB.shuffleWithRng(chapter.items, state.rng);
    if (prevFirst && pool.length > 1 && pool[0].id === prevFirst) {
      const swapIdx = 1 + Math.floor(state.rng() * (pool.length - 1));
      [pool[0], pool[swapIdx]] = [pool[swapIdx], pool[0]];
    }
    state.stops = pool.slice(0, Math.min(ROUND_COUNT, pool.length)).map((item) => LIB.prepareQuestionItem(item, state.rng));
    state.prevFirstByChapter[chapter.id] = state.stops[0] ? state.stops[0].id : null;
    state.stopIdx = 0;
    state.shipProgress = 0;
    state.pips = MAX_PIPS;
    state.streak = 0;
    state.bestStreak = 0;
    state.firstTrySolved = 0;
    state.hadWrongOnCurrent = false;
    state.phase = 'playing';
    state.seqOrder = [];
    state.feedbackTitle = '';
    state.feedbackBody = '';
    state.announcement = `${chapter.title}. Harbor Stop 1 of ${state.stops.length}.`;
    state.pauseDrawn = false;
    LIB.stopSpeech(state);
    updateToolbar();
    renderCalm(focusKey);
  }

  function spawnSparkles(cx, cy, count) {
    if (state.calmMode) return;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + state.rng() * 0.4;
      const spd = 1.6 + state.rng() * 3.4;
      state.sparkles.push({
        x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.2,
        life: 36 + Math.floor(state.rng() * 18), maxLife: 54,
        color: i % 2 === 0 ? '#38BDF8' : '#FCD34D'
      });
    }
  }

  function markSolved(explanation) {
    if (!state.hadWrongOnCurrent) state.firstTrySolved += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    state.phase = 'feedback';
    state.feedbackOk = true;
    state.feedbackTitle = 'Chronicle Logged!';
    state.feedbackBody = explanation;
    state.announcement = `Chronicle Logged! ${explanation}`;
    sfx.win();
    spawnSparkles(640, 320, 22);
  }

  function markWrong(hint) {
    state.hadWrongOnCurrent = true;
    state.streak = 0;
    state.pips = Math.max(0, state.pips - 1);
    const note = state.pips === 0 ? ' Lantern shields relit—read the clue carefully and try again!' : '';
    if (state.pips === 0) state.pips = MAX_PIPS;
    state.phase = 'feedback';
    state.feedbackOk = false;
    state.feedbackTitle = 'Check the History Clue';
    state.feedbackBody = `${hint}${note}`;
    state.announcement = `Check the History Clue. ${state.feedbackBody}`;
    sfx.wrong();
  }

  function handleChoiceAnswer(idx) {
    const item = currentStop();
    if (!item || item.kind !== 'choice' || state.phase !== 'playing' || state.paused) return;
    LIB.stopSpeech(state);
    if (idx === item.correctIndex) markSolved(item.explanation);
    else markWrong(item.hint);
    renderCalm('next-btn');
  }

  function toggleSequenceCard(displayIdx) {
    const item = currentStop();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    const pos = state.seqOrder.indexOf(displayIdx);
    if (pos >= 0) {
      state.seqOrder.splice(pos, 1);
      state.announcement = `Removed event ${displayIdx + 1}. ${state.seqOrder.length} of ${item.shuffledCards.length} placed.`;
    } else if (state.seqOrder.length < item.shuffledCards.length) {
      state.seqOrder.push(displayIdx);
      state.announcement = `Placed event ${displayIdx + 1} in slot ${state.seqOrder.length} of ${item.shuffledCards.length}.`;
    }
    sfx.click();
    renderCalm(`seq-${displayIdx}`);
  }

  function clearSequence() {
    if (state.phase !== 'playing' || state.paused) return;
    state.seqOrder = [];
    state.announcement = 'Timeline cleared.';
    sfx.click();
    renderCalm('seq-0');
  }

  function submitSequence() {
    const item = currentStop();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    if (state.seqOrder.length !== item.shuffledCards.length) return;
    LIB.stopSpeech(state);
    if (state.seqOrder.every((dispIdx, slot) => item.shuffledCards[dispIdx].origIdx === slot)) {
      markSolved(item.explanation);
    } else {
      state.seqOrder = [];
      markWrong(item.hint);
    }
    renderCalm('next-btn');
  }

  function continueFromFeedback() {
    if (state.phase !== 'feedback' || state.paused) return;
    if (state.feedbackOk) {
      if (state.stopIdx + 1 >= state.stops.length) {
        state.phase = 'victory';
        state.announcement = `Harbor Chronicle Complete! Stops completed: ${state.stops.length}.`;
        sfx.win();
        spawnSparkles(640, 260, 32);
        renderCalm('victory-new');
        return;
      }
      state.stopIdx += 1;
      state.pips = MAX_PIPS;
      state.hadWrongOnCurrent = false;
      state.seqOrder = [];
      state.phase = 'playing';
      const next = currentStop();
      state.announcement = `Harbor Stop ${state.stopIdx + 1} of ${state.stops.length}.`;
      renderCalm(next && next.kind === 'sequence' ? 'seq-0' : 'choice-0');
      return;
    }
    state.phase = 'playing';
    const cur = currentStop();
    state.announcement = 'Try again.';
    renderCalm(cur && cur.kind === 'sequence' ? 'seq-0' : 'choice-0');
  }

  function updateToolbar() {
    DATA.chapters.forEach((_, idx) => {
      const btn = document.getElementById(`chapBtn${idx}`);
      if (btn) btn.classList.toggle('bar-btn-active', idx === state.chapterIdx);
    });
    const calmBtn = document.getElementById('calmBtn');
    calmBtn.textContent = state.calmMode ? 'Calm Mode: ON' : 'Calm Mode: OFF';
    calmBtn.setAttribute('aria-pressed', String(state.calmMode));
    calmBtn.classList.toggle('bar-btn-calm-on', state.calmMode);
    const pauseBtn = document.getElementById('pauseBtn');
    pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(state.paused));
    pauseBtn.classList.toggle('bar-btn-active', state.paused);
    const sfxBtn = document.getElementById('sfxBtn');
    sfxBtn.textContent = state.sfxOn ? 'Sound: ON' : 'Sound: MUTED';
    sfxBtn.setAttribute('aria-pressed', String(state.sfxOn));
    document.getElementById('speakBtn').disabled = !state.speechSupported;
  }

  function toggleCalmMode() {
    state.calmMode = !state.calmMode;
    calmOverlay.hidden = !state.calmMode;
    calmOverlay.classList.toggle('active', state.calmMode);
    canvasFrame.classList.toggle('calm-active', state.calmMode);
    state.pauseDrawn = false;
    updateToolbar();
    if (state.calmMode) renderCalm();
  }

  function togglePause() {
    state.paused = !state.paused;
    state.pauseDrawn = false;
    if (state.paused) LIB.stopSpeech(state);
    state.announcement = state.paused ? 'Voyage paused.' : 'Voyage resumed.';
    updateToolbar();
    if (state.calmMode) renderCalm(state.paused ? 'resume-btn' : null);
  }

  function renderFrame() {
    GFX.renderCanvasScene(canvas, ctx, LIB, buildViewConfig);
    window.requestAnimationFrame(renderFrame);
  }

  GFX.bindInput(canvas, LIB, {
    state,
    currentItem: currentStop,
    onTogglePause: togglePause,
    onToggleCalm: toggleCalmMode,
    onRestart: () => startChapter(state.chapterIdx, true),
    onToggleMute: () => { state.sfxOn = !state.sfxOn; updateToolbar(); },
    onChoice: handleChoiceAnswer,
    onToggleSeq: toggleSequenceCard,
    onSubmitSeq: submitSequence,
    onContinue: continueFromFeedback
  });

  DATA.chapters.forEach((_, idx) => {
    const btn = document.getElementById(`chapBtn${idx}`);
    if (btn) btn.addEventListener('click', () => startChapter(idx, false));
  });
  document.getElementById('calmBtn').addEventListener('click', toggleCalmMode);
  const narrowCalmBtn = document.getElementById('narrowCalmBtn');
  if (narrowCalmBtn) narrowCalmBtn.addEventListener('click', () => { if (!state.calmMode) toggleCalmMode(); });
  document.getElementById('newBtn').addEventListener('click', () => startChapter(state.chapterIdx, true));
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('speakBtn').addEventListener('click', () => LIB.speakItem(state, currentStop()));
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; updateToolbar(); });
  document.getElementById('fsBtn').addEventListener('click', () => {
    if (!document.fullscreenElement && canvasFrame.requestFullscreen) canvasFrame.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });

  startChapter(0, false);
  window.requestAnimationFrame(renderFrame);
})();
