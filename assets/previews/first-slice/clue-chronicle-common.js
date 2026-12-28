/* Shared PRNG, Question Shuffle, Audio, Speech, Canvas & Accessible Calm Helpers */
window.CLUE_CHRONICLE_COMMON = (() => {
  'use strict';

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
    const shuffled = shuffleWithRng(indexed, rng);
    if (shuffled.every((entry, idx) => entry.origIdx === idx) && shuffled.length > 1) {
      shuffled.push(shuffled.shift());
    }
    return shuffled;
  }

  function prepareQuestionItem(rawItem, rng) {
    if (rawItem.kind === 'sequence') {
      return { ...rawItem, shuffledCards: buildSequencePermutation(rawItem.cards, rng) };
    }
    if (rawItem.kind === 'choice' && Array.isArray(rawItem.choices)) {
      const order = shuffleWithRng(rawItem.choices.map((_, i) => i), rng);
      return {
        ...rawItem,
        choices: order.map((idx) => rawItem.choices[idx]),
        correctIndex: order.indexOf(rawItem.correctIndex)
      };
    }
    return { ...rawItem };
  }

  function drawRoundedRect(ctx, opts) {
    ctx.beginPath();
    ctx.roundRect(opts.x, opts.y, opts.w, opts.h, opts.r || 0);
    if (opts.fill) {
      ctx.fillStyle = opts.fill;
      ctx.fill();
    }
    if (opts.stroke) {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.lineW || 2;
      ctx.stroke();
    }
  }

  function wrapLines(ctx, text, maxW, font) {
    ctx.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxW) {
        line = test;
      } else {
        if (line) lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrappedText(ctx, opts) {
    const lines = wrapLines(ctx, opts.text, opts.maxW, opts.font);
    ctx.font = opts.font;
    ctx.fillStyle = opts.color;
    ctx.textAlign = opts.align || 'left';
    lines.forEach((ln, idx) => ctx.fillText(ln, opts.x, opts.y + idx * opts.lineH));
    return lines.length;
  }

  function hitTestRegions(regions, pt) {
    for (let i = regions.length - 1; i >= 0; i -= 1) {
      const r = regions[i];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) return r;
    }
    return null;
  }

  function createAudioHelper(state) {
    function ensureAudio() {
      if (!state.sfxOn) return null;
      if (!state.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) state.audioCtx = new AC();
      }
      if (state.audioCtx && state.audioCtx.state === 'suspended') state.audioCtx.resume();
      return state.audioCtx;
    }

    function playTone(tone) {
      const ac = ensureAudio();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = tone.wave;
      osc.frequency.setValueAtTime(tone.f1, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(50, tone.f2), ac.currentTime + tone.dur);
      gain.gain.setValueAtTime(tone.gain, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + tone.dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + tone.dur);
    }

    return {
      click: () => playTone({ f1: 560, f2: 680, dur: 0.06, wave: 'sine', gain: 0.08 }),
      wrong: () => playTone({ f1: 240, f2: 140, dur: 0.18, wave: 'triangle', gain: 0.11 }),
      win: () => {
        [523, 659, 784, 1046].forEach((n, idx) => {
          setTimeout(() => playTone({ f1: n, f2: n * 1.03, dur: 0.13, wave: 'triangle', gain: 0.12 }), idx * 55);
        });
      }
    };
  }

  function stopSpeech(state) {
    if (state.speechSupported) window.speechSynthesis.cancel();
  }

  function speakItem(state, item) {
    if (!state.speechSupported || !item) return;
    window.speechSynthesis.cancel();
    const parts = [item.prompt];
    if (item.kind === 'choice') {
      item.choices.forEach((c, idx) => parts.push(`Option ${idx + 1}: ${c}`));
    } else if (item.shuffledCards) {
      item.shuffledCards.forEach((c, idx) => parts.push(`Card ${idx + 1}: ${c.text}`));
    }
    const utter = new SpeechSynthesisUtterance(parts.join('. '));
    utter.rate = 0.94;
    window.speechSynthesis.speak(utter);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeBtn(opts) {
    const btn = el('button', opts.className, opts.text);
    btn.type = 'button';
    if (opts.focusKey) btn.dataset.focusKey = opts.focusKey;
    if (opts.disabled) btn.disabled = true;
    btn.addEventListener('click', opts.onClick);
    return btn;
  }

  function buildCalmHeader(cfg, chapter) {
    const top = el('div', 'calm-top');
    const rightText = cfg.state.phase === 'victory'
      ? `Complete: ${cfg.totalItems}/${cfg.totalItems}`
      : `${cfg.itemNoun} ${cfg.itemIndex + 1} of ${cfg.totalItems} · Streak ${cfg.state.streak}`;
    top.append(el('span', '', `${chapter.code} · ${chapter.title}`), el('span', 'calm-badge', rightText));
    return top;
  }

  function buildCalmChoiceList(item, cfg) {
    const list = el('div', 'calm-choices');
    item.choices.forEach((choiceText, idx) => {
      const btn = makeBtn({
        className: 'calm-choice-btn',
        focusKey: `choice-${idx}`,
        disabled: cfg.state.phase !== 'playing',
        onClick: () => cfg.onChoice(idx)
      });
      btn.append(el('span', 'calm-num', String(idx + 1)), el('span', '', choiceText));
      list.append(btn);
    });
    return list;
  }

  function buildCalmSequenceBoard(item, cfg) {
    const wrap = el('div');
    const slots = el('div', 'calm-slots');
    cfg.slotTitles.forEach((label, slotIdx) => {
      const box = el('div', 'calm-slot');
      const picked = cfg.state.seqOrder[slotIdx];
      const text = picked !== undefined ? item.shuffledCards[picked].text : cfg.slotPlaceholder;
      box.append(el('strong', '', label), el('span', '', text));
      slots.append(box);
    });

    const list = el('div', 'calm-choices');
    item.shuffledCards.forEach((entry, idx) => {
      const placed = cfg.state.seqOrder.indexOf(idx);
      const btn = makeBtn({
        className: 'calm-choice-btn',
        focusKey: `seq-${idx}`,
        disabled: cfg.state.phase !== 'playing',
        onClick: () => cfg.onToggleSeq(idx)
      });
      btn.setAttribute('aria-pressed', String(placed >= 0));
      btn.append(el('span', 'calm-num', placed >= 0 ? `✓${placed + 1}` : String(idx + 1)), el('span', '', entry.text));
      list.append(btn);
    });

    const actRow = el('div', 'calm-row-actions');
    actRow.append(
      makeBtn({
        className: 'calm-action-btn',
        text: cfg.checkSeqLabel,
        focusKey: 'seq-submit',
        disabled: cfg.state.phase !== 'playing' || cfg.state.seqOrder.length !== item.shuffledCards.length,
        onClick: cfg.onSubmitSeq
      }),
      makeBtn({
        className: 'calm-action-btn secondary',
        text: cfg.clearSeqLabel,
        focusKey: 'seq-clear',
        disabled: cfg.state.phase !== 'playing' || cfg.state.seqOrder.length === 0,
        onClick: cfg.onClearSeq
      })
    );
    wrap.append(slots, list, actRow);
    return wrap;
  }

  function buildCalmFeedback(cfg) {
    const fb = el('div', `calm-feedback ${cfg.state.feedbackOk ? 'ok' : 'warn'}`);
    fb.setAttribute('role', 'status');
    fb.append(el('strong', '', `${cfg.state.feedbackTitle} `), el('span', '', cfg.state.feedbackBody));
    const nextLabel = cfg.state.feedbackOk
      ? (cfg.itemIndex + 1 >= cfg.totalItems ? cfg.finishLabel : cfg.nextLabel)
      : 'Try Again';
    const nextRow = el('div', 'calm-row-actions');
    nextRow.append(makeBtn({ className: 'calm-action-btn', text: nextLabel, focusKey: 'next-btn', onClick: cfg.onContinue }));
    const box = el('div');
    box.append(fb, nextRow);
    return box;
  }

  function restoreCalmFocus(stageEl, desiredKey) {
    if (!desiredKey) return false;
    const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(desiredKey) : desiredKey;
    const target = stageEl.querySelector(`[data-focus-key="${escaped}"]`);
    if (target && !target.disabled) {
      target.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  function renderCalmView(stageEl, liveEl, cfg) {
    const active = document.activeElement;
    const currentKey = active && active.dataset ? active.dataset.focusKey : null;
    const desiredFocus = cfg.focusKey || currentKey;
    const card = el('div', 'calm-card');
    card.append(buildCalmHeader(cfg, cfg.chapter));

    if (cfg.state.paused) {
      card.append(
        el('p', 'calm-prompt', cfg.pausePrompt),
        makeBtn({ className: 'calm-action-btn', text: cfg.resumeLabel, focusKey: 'resume-btn', onClick: cfg.onTogglePause })
      );
      stageEl.replaceChildren(card);
      restoreCalmFocus(stageEl, desiredFocus || 'resume-btn');
      if (liveEl && cfg.announcement) liveEl.textContent = cfg.announcement;
      return;
    }

    if (cfg.state.phase === 'victory') {
      const row = el('div', 'calm-row-actions');
      row.append(
        makeBtn({ className: 'calm-action-btn', text: cfg.newLabel, focusKey: 'victory-new', onClick: cfg.onNew }),
        makeBtn({ className: 'calm-action-btn secondary', text: cfg.nextChapterLabel, focusKey: 'victory-next', onClick: cfg.onNextChapter })
      );
      card.append(el('p', 'calm-prompt', cfg.victoryTitle), el('p', '', cfg.victoryStats), row);
      stageEl.replaceChildren(card);
      restoreCalmFocus(stageEl, desiredFocus || 'victory-new');
      if (liveEl && cfg.announcement) liveEl.textContent = cfg.announcement;
      return;
    }

    const item = cfg.item;
    card.append(el('span', 'calm-badge', cfg.badgeText));
    const promptEl = el('p', 'calm-prompt', item.prompt);
    promptEl.style.marginTop = '12px';
    card.append(promptEl);
    card.append(item.kind === 'choice' ? buildCalmChoiceList(item, cfg) : buildCalmSequenceBoard(item, cfg));
    if (cfg.state.phase === 'feedback') card.append(buildCalmFeedback(cfg));

    stageEl.replaceChildren(card);
    if (!restoreCalmFocus(stageEl, desiredFocus) && cfg.state.phase === 'feedback') {
      restoreCalmFocus(stageEl, 'next-btn');
    }
    if (liveEl && cfg.announcement) liveEl.textContent = cfg.announcement;
  }

  return {
    mulberry32,
    initialSeed,
    shuffleWithRng,
    prepareQuestionItem,
    drawRoundedRect,
    drawWrappedText,
    hitTestRegions,
    createAudioHelper,
    stopSpeech,
    speakItem,
    renderCalmView
  };
})();
