(() => {
  'use strict';

  const DATA = window.CHRONO_CHRONICLE_DATA;
  if (!DATA || !Array.isArray(DATA.chapters) || DATA.chapters.length === 0) return;

  const W = 1280;
  const H = 720;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const calmOverlay = document.getElementById('calmOverlay');
  const calmBtn = document.getElementById('calmBtn');
  const sfxBtn = document.getElementById('sfxBtn');
  const chapterSelect = document.getElementById('chapterSelect');
  const brandBadge = document.getElementById('brandBadge');
  const statusReadout = document.getElementById('statusReadout');
  const graderLogEl = document.getElementById('graderLog');

  const THEMES = {
    colonial: {
      backdrop: '../../themes/colonial-times/v1/backdrop.webp',
      idle: '../../themes/colonial-times/v1/guide-idle.png',
      encourage: '../../themes/colonial-times/v1/guide-encourage.png',
      celebrate: '../../themes/colonial-times/v1/guide-celebrate.png',
      badge: '../../themes/colonial-times/v1/badge.svg'
    },
    western: {
      backdrop: '../../themes/western-cowboys/v1/backdrop.webp',
      idle: '../../themes/western-cowboys/v1/guide-idle.png',
      encourage: '../../themes/western-cowboys/v1/guide-encourage.png',
      celebrate: '../../themes/western-cowboys/v1/guide-celebrate.png',
      badge: '../../themes/western-cowboys/v1/badge.svg'
    },
    superheroes: {
      backdrop: '../../themes/superheroes/v2/backdrop.webp',
      idle: '../../themes/superheroes/v2/guide-idle.png',
      encourage: '../../themes/superheroes/v2/guide-encourage.png',
      celebrate: '../../themes/superheroes/v2/guide-celebrate.png',
      badge: '../../themes/superheroes/v2/badge.svg'
    }
  };

  const ART = {};
  for (const [tKey, paths] of Object.entries(THEMES)) {
    ART[tKey] = {};
    for (const [aKey, src] of Object.entries(paths)) {
      const img = new Image();
      img.src = src;
      ART[tKey][aKey] = img;
    }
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
    return Number.isFinite(parsed) && parsed > 0 ? parsed : ((Date.now() & 0xFFFFFF) || 2026);
  }

  const state = {
    rng: makePrng(parseInitialSeed()),
    chapterIndex: 0,
    prevFirstDeckId: {},
    roundIndex: 0,
    totalRounds: 1,
    stars: 0,
    streak: 0,
    sfxOn: true,
    calmMode: false,
    mood: 'idle',
    feedback: 'Take your time! Read each card carefully and place it on the table.',
    feedbackTone: 'info',
    showDatesHint: false,
    completedChapter: false,
    hitRegions: [],
    attempts: [],
    // Mode-specific board state
    seqQueue: [],
    seqHand: [],
    seqSlots: [null, null, null, null],
    seqCheckedWrong: false,
    sortCards: [],
    sortIndex: 0,
    matchRounds: [],
    matchLeft: [],
    matchRight: [],
    matchSelectedLeft: -1,
    matchSolvedLeft: []
  };

  let audioCtx = null;

  function playTone(f1, f2, dur, wave, gainVal) {
    if (!state.sfxOn) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = wave || 'triangle';
    osc.frequency.setValueAtTime(f1, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, f2), audioCtx.currentTime + dur);
    g.gain.setValueAtTime(gainVal || 0.1, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function sfxPlace() { playTone(440, 587, 0.08, 'triangle', 0.09); }
  function sfxSuccess() {
    [523.25, 659.25, 783.99].forEach((n, i) => setTimeout(() => playTone(n, n * 1.03, 0.14, 'triangle', 0.12), i * 50));
  }
  function sfxHint() { playTone(250, 180, 0.16, 'sine', 0.1); }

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

  function nonTrivialShuffle(items, keyFn) {
    let out = shuffle(items);
    if (out.length > 1 && out.every((el, idx) => keyFn(el) === idx)) {
      const first = out.shift();
      out.push(first);
    }
    return out;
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

  function recordAttempt(action, result, detail) {
    state.attempts.unshift({
      chapter: activeChapter().id,
      round: state.roundIndex + 1,
      action,
      result,
      detail
    });
    if (state.attempts.length > 10) state.attempts.length = 10;
    graderLogEl.textContent = JSON.stringify(state.attempts, null, 2);
  }

  function loadSequenceRound() {
    const deck = state.seqQueue[state.roundIndex];
    const tagged = deck.cards.map((c, idx) => ({ ...c, order: idx }));
    state.seqHand = nonTrivialShuffle(tagged, (c) => c.order);
    state.seqSlots = [null, null, null, null];
    state.seqCheckedWrong = false;
    state.showDatesHint = false;
    state.mood = 'idle';
    state.feedbackTone = 'info';
    state.feedback = `${deck.title}: Place all 4 cards into Earliest (1) → Latest (4).`;
  }

  function loadMatchRound() {
    const rnd = state.matchRounds[state.roundIndex];
    const pairs = rnd.pairs.map((p, idx) => ({ ...p, pairId: idx }));
    state.matchLeft = shuffle(pairs);
    state.matchRight = nonTrivialShuffle(
      pairs.map((p) => ({ pairId: p.pairId, right: p.right })),
      (el) => state.matchLeft.findIndex((l) => l.pairId === el.pairId)
    );
    state.matchSelectedLeft = -1;
    state.matchSolvedLeft = [];
    state.mood = 'idle';
    state.feedbackTone = 'info';
    state.feedback = `${rnd.title}: Select a card on the left, then click its match on the right!`;
  }

  function startChapter(idx, avoidSameFirst) {
    state.chapterIndex = idx;
    const ch = activeChapter();
    state.roundIndex = 0;
    state.stars = 0;
    state.streak = 0;
    state.completedChapter = false;
    state.showDatesHint = false;
    brandBadge.textContent = `History · ${ch.code}`;

    if (ch.mode === 'sequence') {
      let decks = shuffle(ch.decks);
      const prev = state.prevFirstDeckId[ch.id];
      if (avoidSameFirst && prev && decks.length > 1 && decks[0].id === prev) {
        const swap = decks.findIndex((d) => d.id !== prev);
        if (swap > 0) [decks[0], decks[swap]] = [decks[swap], decks[0]];
      }
      state.seqQueue = decks;
      state.prevFirstDeckId[ch.id] = decks[0].id;
      state.totalRounds = decks.length;
      loadSequenceRound();
    } else if (ch.mode === 'sort') {
      let cards = shuffle(ch.cards);
      const prev = state.prevFirstDeckId[ch.id];
      if (avoidSameFirst && prev && cards.length > 1 && cards[0].title === prev) {
        const swap = cards.findIndex((c) => c.title !== prev);
        if (swap > 0) [cards[0], cards[swap]] = [cards[swap], cards[0]];
      }
      state.sortCards = cards.slice(0, 8);
      state.prevFirstDeckId[ch.id] = state.sortCards[0].title;
      state.sortIndex = 0;
      state.totalRounds = state.sortCards.length;
      state.mood = 'idle';
      state.feedbackTone = 'info';
      state.feedback = 'Decide if this source was made AT THE TIME (Primary) or LATER (Secondary).';
    } else {
      let rounds = shuffle(ch.rounds);
      const prev = state.prevFirstDeckId[ch.id];
      if (avoidSameFirst && prev && rounds.length > 1 && rounds[0].title === prev) {
        const swap = rounds.findIndex((r) => r.title !== prev);
        if (swap > 0) [rounds[0], rounds[swap]] = [rounds[swap], rounds[0]];
      }
      state.matchRounds = rounds;
      state.prevFirstDeckId[ch.id] = rounds[0].title;
      state.totalRounds = state.matchRounds.length;
      loadMatchRound();
    }
    updateStatus();
    renderCalmDesk();
  }

  function updateStatus() {
    const ch = activeChapter();
    const cur = Math.min(state.roundIndex + 1, state.totalRounds);
    statusReadout.textContent = `${ch.label} · Step ${cur}/${state.totalRounds} · Stars: ${state.stars} · Streak: ${state.streak}`;
  }

  function nextRoundOrFinish() {
    if (state.roundIndex + 1 >= state.totalRounds) {
      state.completedChapter = true;
      state.mood = 'celebrate';
      state.feedbackTone = 'good';
      state.feedback = `Chronicle Complete! Earned ${state.stars} stars with ${activeChapter().guideName}.`;
      sfxSuccess();
      updateStatus();
      renderCalmDesk();
      return;
    }
    state.roundIndex += 1;
    const ch = activeChapter();
    if (ch.mode === 'sequence') loadSequenceRound();
    else if (ch.mode === 'match') loadMatchRound();
    updateStatus();
    renderCalmDesk();
  }

  function handleSeqCardClick(handIdx) {
    if (state.completedChapter || activeChapter().mode !== 'sequence') return;
    const card = state.seqHand[handIdx];
    if (!card) return;
    const openSlot = state.seqSlots.findIndex((s) => s === null);
    if (openSlot < 0) return;
    state.seqSlots[openSlot] = card;
    state.seqHand[handIdx] = null;
    state.seqCheckedWrong = false;
    sfxPlace();
    renderCalmDesk();
  }

  function handleSeqSlotClick(slotIdx) {
    if (state.completedChapter || activeChapter().mode !== 'sequence') return;
    const card = state.seqSlots[slotIdx];
    if (!card) return;
    const openHand = state.seqHand.findIndex((c) => c === null);
    if (openHand >= 0) state.seqHand[openHand] = card;
    else state.seqHand.push(card);
    state.seqSlots[slotIdx] = null;
    state.seqCheckedWrong = false;
    sfxPlace();
    renderCalmDesk();
  }

  function undoLastSeq() {
    if (activeChapter().mode !== 'sequence' || state.completedChapter) return;
    for (let i = state.seqSlots.length - 1; i >= 0; i -= 1) {
      if (state.seqSlots[i]) {
        handleSeqSlotClick(i);
        return;
      }
    }
  }

  function checkSequence() {
    if (activeChapter().mode !== 'sequence' || state.completedChapter) return;
    if (state.seqSlots.some((s) => s === null)) {
      state.feedbackTone = 'info';
      state.feedback = 'Place all 4 cards into slots 1–4 before checking!';
      renderCalmDesk();
      return;
    }
    const allCorrect = state.seqSlots.every((c, idx) => c.order === idx);
    if (allCorrect) {
      state.stars += 1;
      state.streak += 1;
      state.mood = 'celebrate';
      state.feedbackTone = 'good';
      state.feedback = 'Timeline locked in exact chronological order! Great history detective work.';
      sfxSuccess();
      recordAttempt('sequence-check', 'correct', state.seqQueue[state.roundIndex].title);
      nextRoundOrFinish();
      return;
    }
    state.streak = 0;
    state.seqCheckedWrong = true;
    state.showDatesHint = true;
    state.mood = 'encourage';
    state.feedbackTone = 'retry';
    state.feedback = 'Some cards are out of order! Click a highlighted card to swap it, using the dates shown.';
    sfxHint();
    recordAttempt('sequence-check', 'retry', 'Out-of-order timeline cards');
    updateStatus();
    renderCalmDesk();
  }

  function handleSortChoice(binIdx) {
    if (state.completedChapter || activeChapter().mode !== 'sort') return;
    const card = state.sortCards[state.sortIndex];
    if (!card) return;
    if (binIdx === card.bin) {
      state.stars += 1;
      state.streak += 1;
      state.mood = 'celebrate';
      state.feedbackTone = 'good';
      state.feedback = `Correct! ${card.why}`;
      sfxSuccess();
      recordAttempt('sort', 'correct', card.title);
      if (state.sortIndex + 1 >= state.sortCards.length) {
        state.completedChapter = true;
        state.feedback = `Archive Complete! ${state.stars}/${state.sortCards.length} historical sources sorted.`;
      } else {
        state.sortIndex += 1;
        state.roundIndex = state.sortIndex;
      }
    } else {
      state.streak = 0;
      state.mood = 'encourage';
      state.feedbackTone = 'retry';
      state.feedback = `Look closer: ${card.why}`;
      sfxHint();
      recordAttempt('sort', 'retry', card.title);
    }
    updateStatus();
    renderCalmDesk();
  }

  function handleMatchLeft(leftIdx) {
    if (state.completedChapter || activeChapter().mode !== 'match') return;
    const item = state.matchLeft[leftIdx];
    if (!item || state.matchSolvedLeft.includes(item.pairId)) return;
    state.matchSelectedLeft = leftIdx;
    sfxPlace();
    renderCalmDesk();
  }

  function handleMatchRight(rightIdx) {
    if (state.completedChapter || activeChapter().mode !== 'match') return;
    if (state.matchSelectedLeft < 0) {
      state.feedbackTone = 'info';
      state.feedback = 'First select a card on the LEFT column, then pick its matching meaning on the right!';
      renderCalmDesk();
      return;
    }
    const leftItem = state.matchLeft[state.matchSelectedLeft];
    const rightItem = state.matchRight[rightIdx];
    if (!leftItem || !rightItem) return;

    if (leftItem.pairId === rightItem.pairId) {
      state.matchSolvedLeft.push(leftItem.pairId);
      state.matchSelectedLeft = -1;
      state.stars += 1;
      state.streak += 1;
      state.mood = 'celebrate';
      state.feedbackTone = 'good';
      state.feedback = `Matched: ${leftItem.left} → ${leftItem.right}`;
      sfxSuccess();
      recordAttempt('match', 'correct', leftItem.left);
      if (state.matchSolvedLeft.length >= state.matchLeft.length) {
        nextRoundOrFinish();
      } else {
        updateStatus();
        renderCalmDesk();
      }
      return;
    }

    state.streak = 0;
    state.mood = 'encourage';
    state.feedbackTone = 'retry';
    state.feedback = `Not a match for "${leftItem.left}". Re-read the descriptions on the right and try again!`;
    sfxHint();
    recordAttempt('match', 'retry', `${leftItem.left} != ${rightItem.right}`);
    updateStatus();
    renderCalmDesk();
  }

  function renderCalmDesk() {
    if (!state.calmMode) return;
    const ch = activeChapter();
    const titleEl = document.getElementById('calmTitle');
    const codeEl = document.getElementById('calmCode');
    const promptEl = document.getElementById('calmPrompt');
    const boardEl = document.getElementById('calmBoard');
    const fbEl = document.getElementById('calmFeedback');
    const actionBtn = document.getElementById('calmActionBtn');
    const undoBtnEl = document.getElementById('calmUndoBtn');

    codeEl.textContent = ch.code;
    boardEl.replaceChildren();
    actionBtn.hidden = true;
    undoBtnEl.hidden = true;

    if (state.completedChapter) {
      titleEl.textContent = 'Chronicle Chapter Complete!';
      promptEl.textContent = `${ch.guideName} says: Great historical thinking!`;
      fbEl.textContent = state.feedback;
      actionBtn.hidden = false;
      actionBtn.textContent = 'Shuffle New Deck';
      actionBtn.onclick = () => startChapter(state.chapterIndex, true);
      return;
    }

    if (ch.mode === 'sequence') {
      const deck = state.seqQueue[state.roundIndex];
      titleEl.textContent = `${deck.title} (${state.roundIndex + 1}/${state.totalRounds})`;
      promptEl.textContent = ch.promptPrefix;
      const slotsGrid = document.createElement('div');
      slotsGrid.className = 'calm-grid';
      state.seqSlots.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-btn';
        btn.textContent = c
          ? `Slot ${idx + 1}: ${state.showDatesHint ? `[${c.label}] ` : ''}${c.title}`
          : `Slot ${idx + 1}: (Empty — click a card below)`;
        btn.addEventListener('click', () => handleSeqSlotClick(idx));
        slotsGrid.appendChild(btn);
      });
      const handGrid = document.createElement('div');
      handGrid.className = 'calm-grid';
      state.seqHand.forEach((c, idx) => {
        if (!c) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-btn';
        btn.textContent = `Card ${idx + 1}: ${c.title} — ${c.detail}${state.showDatesHint ? ` (${c.label})` : ''}`;
        btn.addEventListener('click', () => handleSeqCardClick(idx));
        handGrid.appendChild(btn);
      });
      boardEl.append(slotsGrid, handGrid);
      actionBtn.hidden = false;
      actionBtn.textContent = 'Check Timeline Order';
      actionBtn.onclick = checkSequence;
      undoBtnEl.hidden = false;
      undoBtnEl.onclick = undoLastSeq;
    } else if (ch.mode === 'sort') {
      const card = state.sortCards[state.sortIndex];
      titleEl.textContent = `Evidence Card ${state.sortIndex + 1} of ${state.sortCards.length}: ${card.title}`;
      promptEl.textContent = card.detail;
      const grid = document.createElement('div');
      grid.className = 'calm-grid';
      ch.bins.forEach((b, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-btn';
        btn.textContent = `${idx + 1}. ${b.label} (${b.sub})`;
        btn.addEventListener('click', () => handleSortChoice(idx));
        grid.appendChild(btn);
      });
      boardEl.appendChild(grid);
    } else {
      const rnd = state.matchRounds[state.roundIndex];
      titleEl.textContent = `${rnd.title} (${state.roundIndex + 1}/${state.totalRounds})`;
      promptEl.textContent = ch.promptPrefix;
      const grid = document.createElement('div');
      grid.className = 'calm-grid';
      const leftCol = document.createElement('div');
      const rightCol = document.createElement('div');
      leftCol.style.display = 'grid';
      leftCol.style.gap = '8px';
      rightCol.style.display = 'grid';
      rightCol.style.gap = '8px';
      state.matchLeft.forEach((item, idx) => {
        const solved = state.matchSolvedLeft.includes(item.pairId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-btn';
        btn.disabled = solved;
        btn.textContent = `${solved ? '✓ ' : state.matchSelectedLeft === idx ? '▶ ' : ''}${item.left}`;
        btn.addEventListener('click', () => handleMatchLeft(idx));
        leftCol.appendChild(btn);
      });
      state.matchRight.forEach((item, idx) => {
        const solved = state.matchSolvedLeft.includes(item.pairId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-btn';
        btn.disabled = solved;
        btn.textContent = item.right;
        btn.addEventListener('click', () => handleMatchRight(idx));
        rightCol.appendChild(btn);
      });
      grid.append(leftCol, rightCol);
      boardEl.appendChild(grid);
    }
    fbEl.textContent = state.feedback;
    fbEl.style.color = state.feedbackTone === 'retry' ? '#B45309' : '#0F766E';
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

  function registerHit(x, y, w, h, onClick) {
    state.hitRegions.push({ x, y, w, h, onClick });
  }

  function drawGuidePanel(ch) {
    const pack = ART[ch.theme];
    if (pack.backdrop.complete && pack.backdrop.naturalWidth > 0) {
      ctx.drawImage(pack.backdrop, 0, 0, W, H);
      ctx.fillStyle = 'rgba(20, 14, 9, 0.78)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#1C130C';
      ctx.fillRect(0, 0, W, H);
    }

    drawRoundedRect(20, 20, 224, 680, 18, 'rgba(31, 22, 14, 0.94)', '#D97706', 2.5);
    if (pack.badge.complete && pack.badge.naturalWidth > 0) ctx.drawImage(pack.badge, 34, 30, 42, 42);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(`Guide: ${ch.guideName}`, 84, 49);
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(ch.code, 84, 67);

    const img = state.mood === 'celebrate' ? pack.celebrate : state.mood === 'encourage' ? pack.encourage : pack.idle;
    if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, 39, 88, 186, 186);

    drawRoundedRect(34, 286, 196, 78, 12, '#120D08', '#92400E', 1.5);
    ctx.fillStyle = '#FBBF24';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`★ Stars: ${state.stars}`, 48, 316);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`Streak: ${state.streak}  ·  Step ${Math.min(state.roundIndex + 1, state.totalRounds)}/${state.totalRounds}`, 48, 344);

    const tone = state.feedbackTone === 'good' ? '#34D399' : state.feedbackTone === 'retry' ? '#FBBF24' : '#38BDF8';
    drawRoundedRect(34, 380, 196, 300, 14, '#140E09', tone, 2);
    ctx.fillStyle = tone;
    ctx.font = '900 13.5px system-ui, sans-serif';
    ctx.fillText(`${ch.guideName} says:`, 48, 405);
    ctx.fillStyle = '#FEF3C7';
    wrapLines(state.feedback, 168, '700 13.5px system-ui, sans-serif').slice(0, 11).forEach((ln, idx) => {
      ctx.fillText(ln, 48, 430 + idx * 21);
    });
  }

  function drawSequenceTable(ch) {
    const deck = state.seqQueue[state.roundIndex];
    drawRoundedRect(262, 20, 998, 76, 16, 'rgba(31, 22, 14, 0.94)', '#D97706', 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`${deck.title} (${state.roundIndex + 1} of ${state.totalRounds})`, 284, 51);
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(ch.promptPrefix, 284, 76);

    // 4 Chronological Target Slots
    for (let i = 0; i < 4; i += 1) {
      const sx = 262 + i * 252;
      const card = state.seqSlots[i];
      const wrongSpot = state.seqCheckedWrong && card && card.order !== i;
      const border = wrongSpot ? '#EF4444' : card ? '#22C55E' : '#B45309';
      const fill = card ? '#FFFBEB' : 'rgba(28, 19, 12, 0.85)';
      drawRoundedRect(sx, 114, 240, 232, 14, fill, border, 3);

      drawRoundedRect(sx + 12, 126, 98, 26, 8, wrongSpot ? '#DC2626' : '#92400E', null, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 12.5px system-ui, sans-serif';
      ctx.fillText(i === 0 ? '1 · EARLIEST' : i === 3 ? '4 · LATEST' : `SLOT ${i + 1}`, sx + 61, 144);

      if (card) {
        if (state.showDatesHint) {
          drawRoundedRect(sx + 120, 126, 108, 26, 8, '#0F766E', null, 0);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(card.label, sx + 174, 144);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#1C1917';
        wrapLines(card.title, 214, '900 16px system-ui, sans-serif').slice(0, 2).forEach((ln, li) => {
          ctx.fillText(ln, sx + 14, 180 + li * 21);
        });
        ctx.fillStyle = '#44403C';
        wrapLines(card.detail, 214, '600 13px system-ui, sans-serif').slice(0, 5).forEach((ln, li) => {
          ctx.fillText(ln, sx + 14, 230 + li * 18);
        });
        registerHit(sx, 114, 240, 232, () => handleSeqSlotClick(i));
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#A8A29E';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.fillText('Click a card below', sx + 120, 224);
      }
    }

    // Hand Cards
    for (let i = 0; i < state.seqHand.length; i += 1) {
      const card = state.seqHand[i];
      const hx = 262 + i * 252;
      if (!card) {
        drawRoundedRect(hx, 376, 240, 232, 14, 'rgba(18, 13, 8, 0.35)', '#57534E', 1.5);
        continue;
      }
      drawRoundedRect(hx, 376, 240, 232, 14, '#FEF3C7', '#D97706', 2.5);
      drawRoundedRect(hx + 12, 388, 72, 26, 8, '#451A03', null, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDE68A';
      ctx.font = '900 12.5px system-ui, sans-serif';
      ctx.fillText(`KEY ${i + 1}`, hx + 48, 406);
      if (state.showDatesHint) {
        drawRoundedRect(hx + 120, 388, 108, 26, 8, '#0F766E', null, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(card.label, hx + 174, 406);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1C1917';
      wrapLines(card.title, 214, '900 16px system-ui, sans-serif').slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, hx + 14, 442 + li * 21);
      });
      ctx.fillStyle = '#44403C';
      wrapLines(card.detail, 214, '600 13px system-ui, sans-serif').slice(0, 5).forEach((ln, li) => {
        ctx.fillText(ln, hx + 14, 492 + li * 18);
      });
      registerHit(hx, 376, 240, 232, () => handleSeqCardClick(i));
    }

    // Check Timeline Button
    const ready = state.seqSlots.every((s) => s !== null);
    drawRoundedRect(580, 628, 360, 58, 14, ready ? '#16A34A' : '#44403C', '#FEF3C7', 2.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(ready ? '✓ Check Timeline Order (Enter)' : 'Place all 4 cards to check', 760, 664);
    if (ready) registerHit(580, 628, 360, 58, checkSequence);
  }

  function drawSortTable(ch) {
    const card = state.sortCards[state.sortIndex];
    drawRoundedRect(262, 20, 998, 76, 16, 'rgba(31, 22, 14, 0.94)', '#D97706', 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`Primary vs. Secondary Source Archive (${state.sortIndex + 1} of ${state.sortCards.length})`, 284, 51);
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('Was this evidence created AT THE TIME (Primary) or written LATER about the past (Secondary)?', 284, 76);

    // Center Source Card
    drawRoundedRect(420, 138, 680, 236, 18, '#FFFBEB', '#D97706', 3.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#92400E';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText('HISTORICAL EVIDENCE CARD', 760, 174);
    ctx.fillStyle = '#1C1917';
    wrapLines(card.title, 620, '900 26px system-ui, sans-serif').slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, 760, 220 + i * 32);
    });
    ctx.fillStyle = '#44403C';
    wrapLines(card.detail, 600, '700 18px system-ui, sans-serif').slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, 760, 294 + i * 26);
    });

    // Two Archive Trays
    ch.bins.forEach((b, idx) => {
      const bx = 286 + idx * 488;
      drawRoundedRect(bx, 424, 460, 226, 18, 'rgba(28, 19, 12, 0.92)', b.color, 3);
      drawRoundedRect(bx + 20, 444, 78, 32, 8, b.color, null, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.fillText(`KEY ${b.key}`, bx + 59, 465);
      ctx.fillStyle = '#FEF3C7';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillText(b.label, bx + 230, 524);
      ctx.fillStyle = '#D6D3D1';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(b.sub, bx + 230, 566);
      registerHit(bx, 424, 460, 226, () => handleSortChoice(idx));
    });
  }

  function drawMatchTable(ch) {
    const rnd = state.matchRounds[state.roundIndex];
    drawRoundedRect(262, 20, 998, 76, 16, 'rgba(31, 22, 14, 0.94)', '#38BDF8', 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#93C5FD';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`${rnd.title} (${state.roundIndex + 1} of ${state.totalRounds})`, 284, 51);
    ctx.fillStyle = '#E7E5E4';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(ch.promptPrefix, 284, 76);

    state.matchLeft.forEach((item, idx) => {
      const y = 122 + idx * 140;
      const solved = state.matchSolvedLeft.includes(item.pairId);
      const selected = state.matchSelectedLeft === idx;
      const fill = solved ? '#DCFCE7' : selected ? '#DBEAFE' : '#FFFBEB';
      const border = solved ? '#16A34A' : selected ? '#2563EB' : '#D97706';
      drawRoundedRect(280, y, 390, 118, 14, fill, border, selected ? 4 : 2.5);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0F172A';
      wrapLines(`${solved ? '✓ ' : ''}${item.left}`, 350, '900 20px system-ui, sans-serif').slice(0, 3).forEach((ln, li) => {
        ctx.fillText(ln, 302, y + 48 + li * 26);
      });
      if (!solved) registerHit(280, y, 390, 118, () => handleMatchLeft(idx));
    });

    state.matchRight.forEach((item, idx) => {
      const y = 122 + idx * 140;
      const solved = state.matchSolvedLeft.includes(item.pairId);
      const fill = solved ? '#DCFCE7' : '#F8FAFC';
      const border = solved ? '#16A34A' : '#475569';
      drawRoundedRect(710, y, 530, 118, 14, fill, border, 2.5);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      wrapLines(item.right, 490, '700 17px system-ui, sans-serif').slice(0, 3).forEach((ln, li) => {
        ctx.fillText(ln, 732, y + 42 + li * 24);
      });
      if (!solved) registerHit(710, y, 530, 118, () => handleMatchRight(idx));
    });
  }

  function drawVictoryOverlay() {
    ctx.fillStyle = 'rgba(12, 8, 5, 0.8)';
    ctx.fillRect(256, 100, 1008, 600);
    drawRoundedRect(410, 210, 700, 300, 20, '#1F160E', '#FBBF24', 3.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCD34D';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('Chronicle Chapter Complete!', 760, 290);
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(`Total Stars Earned: ${state.stars}  ·  Final Streak: ${state.streak}`, 760, 344);
    drawRoundedRect(630, 398, 260, 56, 12, '#D97706', '#FEF3C7', 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText('Shuffle New Deck', 760, 433);
    registerHit(630, 398, 260, 56, () => startChapter(state.chapterIndex, true));
  }

  function renderFrame() {
    state.hitRegions = [];
    syncDpi();
    const ch = activeChapter();
    drawGuidePanel(ch);
    if (state.completedChapter) drawVictoryOverlay();
    else if (ch.mode === 'sequence') drawSequenceTable(ch);
    else if (ch.mode === 'sort') drawSortTable(ch);
    else drawMatchTable(ch);
    window.requestAnimationFrame(renderFrame);
  }

  canvas.addEventListener('pointerdown', (evt) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * W;
    const y = ((evt.clientY - rect.top) / rect.height) * H;
    for (let i = state.hitRegions.length - 1; i >= 0; i -= 1) {
      const r = state.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        r.onClick();
        return;
      }
    }
  });

  DATA.chapters.forEach((ch, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = ch.label;
    chapterSelect.appendChild(opt);
  });

  chapterSelect.addEventListener('change', () => startChapter(Number.parseInt(chapterSelect.value, 10) || 0, true));
  document.getElementById('newDeckBtn').addEventListener('click', () => startChapter(state.chapterIndex, true));
  document.getElementById('undoBtn').addEventListener('click', undoLastSeq);
  document.getElementById('hintBtn').addEventListener('click', () => {
    state.showDatesHint = !state.showDatesHint;
    renderCalmDesk();
  });
  sfxBtn.addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    sfxBtn.textContent = state.sfxOn ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  });
  calmBtn.addEventListener('click', () => {
    state.calmMode = !state.calmMode;
    calmOverlay.classList.toggle('active', state.calmMode);
    calmBtn.classList.toggle('bar-btn-calm-on', state.calmMode);
    calmBtn.textContent = state.calmMode ? '🌿 Calm Mode: ON' : '🌿 Calm Mode: OFF';
    renderCalmDesk();
  });
  document.getElementById('fullscreenBtn').addEventListener('click', () => {
    const el = document.getElementById('canvasFrame');
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen();
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  });

  window.addEventListener('keydown', (evt) => {
    if (evt.target && (evt.target.tagName === 'SELECT' || evt.target.tagName === 'INPUT')) return;
    const ch = activeChapter();
    const k = evt.key.toLowerCase();
    if (k === 'c') calmBtn.click();
    else if (k === 'z') undoLastSeq();
    else if (k === 'h') document.getElementById('hintBtn').click();
    else if (k === 'enter' && ch.mode === 'sequence') checkSequence();
    else if (k >= '1' && k <= '4') {
      const idx = Number.parseInt(k, 10) - 1;
      if (ch.mode === 'sequence') handleSeqCardClick(idx);
      else if (ch.mode === 'sort' && idx < 2) handleSortChoice(idx);
    }
  });

  startChapter(0, false);
  window.requestAnimationFrame(renderFrame);
})();
