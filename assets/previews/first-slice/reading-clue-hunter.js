(() => {
  'use strict';

  const DATA = window.READING_CLUE_HUNTER_DATA;
  const LIB = window.CLUE_CHRONICLE_COMMON;
  const GFX = window.CLUE_CHRONICLE_CANVAS;
  if (!DATA || !LIB || !GFX || !Array.isArray(DATA.chapters) || !DATA.chapters.length) {
    throw new Error('Missing READING_CLUE_HUNTER_DATA, CLUE_CHRONICLE_COMMON, or CLUE_CHRONICLE_CANVAS');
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
    cases: [],
    caseIdx: 0,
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
    accent: '#F59E0B',
    titleColor: '#FCD34D',
    streakText: '#FDE68A',
    spotlightInner: 'rgba(251, 191, 36, 0.14)',
    spotlightOuter: 'rgba(251, 191, 36, 0)',
    showProgressDots: true,
    guideHeight: 444,
    guideImgH: 230,
    guideNameY: 378,
    guideGoalY: 405,
    shieldLabel: 'CASE SHIELDS',
    shieldLabelY: 498,
    shieldY: 524,
    pipActive: '#22C55E',
    hoverFill: '#FEF3C7',
    hoverStroke: '#D97706',
    slotFill: '#FEF3C7',
    seqActive: '#1D4ED8',
    badgeW: 280,
    badgeFill: '#FEF3C7',
    badgeText: '#92400E'
  };

  function currentCase() {
    return state.cases[state.caseIdx] || null;
  }

  function buildViewConfig(focusKey) {
    const chapter = DATA.chapters[state.chapterIdx];
    const item = currentCase();
    return {
      state,
      art: ART,
      data: DATA,
      chapter,
      theme: THEME,
      maxPips: MAX_PIPS,
      item,
      itemList: state.cases,
      itemNoun: 'Case',
      itemIndex: state.caseIdx,
      totalItems: state.cases.length,
      badgeText: item ? `${item.badge} · ${item.focusWord}` : '',
      slotTitles: ['1. Beginning', '2. Middle', '3. Ending'],
      slotPlaceholder: 'Pick a card below…',
      checkSeqLabel: 'Check Story Order',
      clearSeqLabel: 'Clear Order',
      nextLabel: 'Next Case',
      finishLabel: 'See Case Vault Summary',
      nextCanvasLabel: 'Next Case →',
      finishCanvasLabel: 'Finish Chapter',
      pausePrompt: 'Game Paused — Take your time, then click Resume (or press P) when ready.',
      resumeLabel: 'Resume Cases',
      pauseHeading: 'Game Paused',
      victoryTitle: `Case Vault Unlocked! Nora says: "Great detective work on ${chapter.title}!"`,
      victoryHeading: 'Case Vault Unlocked!',
      victoryStats: `Solved ${state.cases.length} cases · First-try solves: ${state.firstTrySolved}/${state.cases.length} · Best streak: ${state.bestStreak}`,
      victorySummary: (n) => `Cases Solved: ${n}/${n}  ·  First-Try Solves: ${state.firstTrySolved}/${n}  ·  Best Streak: ${state.bestStreak}`,
      newLabel: 'New Cases',
      nextChapterLabel: 'Next Chapter',
      newCanvasLabel: 'Play New Cases',
      nextChapterCanvasLabel: 'Next Chapter →',
      announcement: state.announcement,
      focusKey: focusKey || null,
      onChoice: handleChoiceAnswer,
      onToggleSeq: toggleSequenceCard,
      onSubmitSeq: submitSequence,
      onClearSeq: clearSequence,
      onContinue: continueFromFeedback,
      onTogglePause: togglePause,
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
    state.cases = pool.slice(0, Math.min(ROUND_COUNT, pool.length)).map((item) => LIB.prepareQuestionItem(item, state.rng));
    state.prevFirstByChapter[chapter.id] = state.cases[0] ? state.cases[0].id : null;
    state.caseIdx = 0;
    state.pips = MAX_PIPS;
    state.streak = 0;
    state.bestStreak = 0;
    state.firstTrySolved = 0;
    state.hadWrongOnCurrent = false;
    state.phase = 'playing';
    state.seqOrder = [];
    state.feedbackTitle = '';
    state.feedbackBody = '';
    state.announcement = `${chapter.title}. Case 1 of ${state.cases.length}.`;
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
        color: i % 2 === 0 ? '#FBBF24' : '#38BDF8'
      });
    }
  }

  function handleChoiceAnswer(idx) {
    const item = currentCase();
    if (!item || item.kind !== 'choice' || state.phase !== 'playing' || state.paused) return;
    LIB.stopSpeech(state);
    if (idx === item.correctIndex) {
      if (!state.hadWrongOnCurrent) state.firstTrySolved += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.phase = 'feedback';
      state.feedbackOk = true;
      state.feedbackTitle = 'Clue Cracked!';
      state.feedbackBody = item.explanation;
      state.announcement = `Clue Cracked! ${item.explanation}`;
      sfx.win();
      spawnSparkles(640, 320, 22);
    } else {
      markWrong(item.hint);
    }
    renderCalm('next-btn');
  }

  function markWrong(hint) {
    state.hadWrongOnCurrent = true;
    state.streak = 0;
    state.pips = Math.max(0, state.pips - 1);
    const note = state.pips === 0 ? ' Round shields refreshed—take a careful look and try this case again!' : '';
    if (state.pips === 0) state.pips = MAX_PIPS;
    state.phase = 'feedback';
    state.feedbackOk = false;
    state.feedbackTitle = 'Check the Clue Again';
    state.feedbackBody = `${hint}${note}`;
    state.announcement = `Check the Clue Again. ${state.feedbackBody}`;
    sfx.wrong();
  }

  function toggleSequenceCard(displayIdx) {
    const item = currentCase();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    const pos = state.seqOrder.indexOf(displayIdx);
    if (pos >= 0) {
      state.seqOrder.splice(pos, 1);
      state.announcement = `Removed card ${displayIdx + 1}. ${state.seqOrder.length} of ${item.shuffledCards.length} placed.`;
    } else if (state.seqOrder.length < item.shuffledCards.length) {
      state.seqOrder.push(displayIdx);
      state.announcement = `Placed card ${displayIdx + 1} in slot ${state.seqOrder.length} of ${item.shuffledCards.length}.`;
    }
    sfx.click();
    renderCalm(`seq-${displayIdx}`);
  }

  function clearSequence() {
    if (state.phase !== 'playing' || state.paused) return;
    state.seqOrder = [];
    state.announcement = 'Story order cleared.';
    sfx.click();
    renderCalm('seq-0');
  }

  function submitSequence() {
    const item = currentCase();
    if (!item || item.kind !== 'sequence' || state.phase !== 'playing' || state.paused) return;
    if (state.seqOrder.length !== item.shuffledCards.length) return;
    LIB.stopSpeech(state);
    if (state.seqOrder.every((dispIdx, slot) => item.shuffledCards[dispIdx].origIdx === slot)) {
      if (!state.hadWrongOnCurrent) state.firstTrySolved += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.phase = 'feedback';
      state.feedbackOk = true;
      state.feedbackTitle = 'Clue Cracked!';
      state.feedbackBody = item.explanation;
      state.announcement = `Clue Cracked! ${item.explanation}`;
      sfx.win();
      spawnSparkles(640, 320, 22);
    } else {
      state.seqOrder = [];
      markWrong(item.hint);
    }
    renderCalm('next-btn');
  }

  function continueFromFeedback() {
    if (state.phase !== 'feedback' || state.paused) return;
    if (state.feedbackOk) {
      if (state.caseIdx + 1 >= state.cases.length) {
        state.phase = 'victory';
        state.announcement = `Case Vault Unlocked! Solved ${state.cases.length} cases.`;
        sfx.win();
        spawnSparkles(640, 260, 32);
        renderCalm('victory-new');
        return;
      }
      state.caseIdx += 1;
      state.pips = MAX_PIPS;
      state.hadWrongOnCurrent = false;
      state.seqOrder = [];
      state.phase = 'playing';
      const next = currentCase();
      state.announcement = `Case ${state.caseIdx + 1} of ${state.cases.length}.`;
      renderCalm(next && next.kind === 'sequence' ? 'seq-0' : 'choice-0');
      return;
    }
    state.phase = 'playing';
    const cur = currentCase();
    state.announcement = 'Try again.';
    renderCalm(cur && cur.kind === 'sequence' ? 'seq-0' : 'choice-0');
  }

  function updateToolbar() {
    const chapter = DATA.chapters[state.chapterIdx];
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
    const wsLink = document.getElementById('worksheetLink');
    wsLink.href = chapter.worksheetHref;
    wsLink.textContent = chapter.worksheetLabel;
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
    state.announcement = state.paused ? 'Game paused.' : 'Game resumed.';
    updateToolbar();
    if (state.calmMode) renderCalm(state.paused ? 'resume-btn' : null);
  }

  function renderFrame() {
    GFX.renderCanvasScene(canvas, ctx, LIB, buildViewConfig);
    window.requestAnimationFrame(renderFrame);
  }

  GFX.bindInput(canvas, LIB, {
    state,
    currentItem: currentCase,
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
  document.getElementById('speakBtn').addEventListener('click', () => LIB.speakItem(state, currentCase()));
  document.getElementById('sfxBtn').addEventListener('click', () => { state.sfxOn = !state.sfxOn; updateToolbar(); });
  document.getElementById('fsBtn').addEventListener('click', () => {
    if (!document.fullscreenElement && canvasFrame.requestFullscreen) canvasFrame.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });

  startChapter(0, false);
  window.requestAnimationFrame(renderFrame);
})();
