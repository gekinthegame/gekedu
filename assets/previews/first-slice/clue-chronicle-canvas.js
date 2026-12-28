/* Shared 60-FPS Canvas Renderer, Hit-Testing, Sparkles & Input Wiring */
window.CLUE_CHRONICLE_CANVAS = (() => {
  'use strict';

  const W = 1280;
  const H = 720;

  function syncDpi(canvas, ctx) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function registerRegion(state, id, box, onClick) {
    state.hitRegions.push({ id, x: box.x, y: box.y, w: box.w, h: box.h, onClick });
  }

  function drawBackdrop(ctx, art, state, theme) {
    const bg = art.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, W, H);
      ctx.fillStyle = 'rgba(11, 18, 32, 0.56)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);
    }
    const grad = ctx.createRadialGradient(state.pointerX, state.pointerY, 12, state.pointerX, state.pointerY, 220);
    grad.addColorStop(0, theme.spotlightInner);
    grad.addColorStop(1, theme.spotlightOuter);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawTopHud(ctx, lib, cfg) {
    const { state, chapter, data, theme, itemList } = cfg;
    lib.drawRoundedRect(ctx, { x: 34, y: 20, w: 1212, h: 70, r: 14, fill: 'rgba(15, 23, 42, 0.90)', stroke: '#334155', lineW: 2 });
    ctx.textAlign = 'left';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = theme.titleColor;
    ctx.fillText(`${chapter.code} · ${chapter.title}`, 56, 50);
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(data.mapTitle, 56, 73);
    if (theme.showProgressDots) {
      const total = Math.max(1, itemList.length);
      for (let i = 0; i < total; i += 1) {
        const cx = 820 + i * 38;
        const done = state.phase === 'victory' || i < cfg.itemIndex || (i === cfg.itemIndex && state.phase === 'feedback' && state.feedbackOk);
        const cur = i === cfg.itemIndex && state.phase !== 'victory';
        ctx.beginPath();
        ctx.arc(cx, 55, 13, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#22C55E' : cur ? '#F59E0B' : '#1E293B';
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = done || cur ? '#0F172A' : '#CBD5E1';
        ctx.font = '900 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), cx, 60);
      }
    }
    lib.drawRoundedRect(ctx, { x: 1070, y: 32, w: 156, h: 46, r: 10, fill: '#1E293B', stroke: theme.accent, lineW: 1.5 });
    ctx.fillStyle = theme.streakText;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Streak: ${state.streak}`, 1148, 61);
  }

  function drawGuidePanel(ctx, lib, cfg) {
    const { state, art, chapter, data, theme, maxPips } = cfg;
    const imgKey = state.phase === 'victory' || (state.phase === 'feedback' && state.feedbackOk)
      ? 'guideCelebrate'
      : (state.phase === 'feedback' && !state.feedbackOk ? 'guideEncourage' : 'guideIdle');
    const img = art[imgKey];
    lib.drawRoundedRect(ctx, { x: 34, y: 108, w: 250, h: theme.guideHeight, r: 18, fill: 'rgba(15, 23, 42, 0.88)', stroke: theme.accent, lineW: 2.5 });
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(48, 122, 222, theme.guideImgH, 12);
      ctx.clip();
      ctx.drawImage(img, 48, 122, 222, theme.guideImgH);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = theme.titleColor;
    ctx.fillText(`Guide: ${data.guideName}`, 159, theme.guideNameY);
    const guideLine = state.phase === 'feedback' ? state.feedbackTitle : chapter.goal;
    lib.drawWrappedText(ctx, { text: guideLine, x: 159, y: theme.guideGoalY, maxW: 220, lineH: 19.5, font: '700 13.5px system-ui, sans-serif', color: '#CBD5E1', align: 'center' });
    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(theme.shieldLabel, 159, theme.shieldLabelY);
    for (let i = 0; i < maxPips; i += 1) {
      ctx.beginPath();
      ctx.arc(114 + i * 45, theme.shieldY, 12, 0, Math.PI * 2);
      ctx.fillStyle = i < state.pips ? theme.pipActive : '#334155';
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawChoiceCards(ctx, lib, cfg, item) {
    const { state, theme } = cfg;
    item.choices.forEach((choiceText, idx) => {
      const y = 326 + idx * 78;
      const isHover = state.hoverTarget === `choice-${idx}`;
      const isSolved = state.phase === 'feedback' && state.feedbackOk && idx === item.correctIndex;
      const fill = isSolved ? '#DCFCE7' : isHover ? theme.hoverFill : '#F8FAFC';
      const stroke = isSolved ? '#16A34A' : isHover ? theme.hoverStroke : '#0F172A';
      lib.drawRoundedRect(ctx, { x: 334, y, w: 882, h: 64, r: 12, fill, stroke, lineW: 2.5 });
      lib.drawRoundedRect(ctx, { x: 350, y: y + 14, w: 36, h: 36, r: 8, fill: '#0F172A' });
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), 368, y + 38);
      lib.drawWrappedText(ctx, { text: choiceText, x: 404, y: y + 39, maxW: 790, lineH: 22, font: '800 19px system-ui, sans-serif', color: '#0F172A' });
      registerRegion(state, `choice-${idx}`, { x: 334, y, w: 882, h: 64 }, () => cfg.onChoice(idx));
    });
  }

  function drawSequenceBoard(ctx, lib, cfg, item) {
    const { state, theme } = cfg;
    cfg.slotTitles.forEach((lbl, slotIdx) => {
      const sx = 334 + slotIdx * 298;
      const picked = state.seqOrder[slotIdx];
      lib.drawRoundedRect(ctx, { x: sx, y: 286, w: 286, h: 88, r: 12, fill: picked !== undefined ? theme.slotFill : '#F1F5F9', stroke: theme.hoverStroke, lineW: 2 });
      ctx.fillStyle = theme.badgeText;
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, sx + 12, 307);
      const txt = picked !== undefined ? item.shuffledCards[picked].text : cfg.slotPlaceholder;
      lib.drawWrappedText(ctx, { text: txt, x: sx + 12, y: 329, maxW: 262, lineH: 18, font: '700 13.5px system-ui, sans-serif', color: '#0F172A' });
    });
    item.shuffledCards.forEach((entry, idx) => {
      const y = 388 + idx * 56;
      const slotNum = state.seqOrder.indexOf(idx);
      const isHover = state.hoverTarget === `seq-${idx}`;
      lib.drawRoundedRect(ctx, { x: 334, y, w: 882, h: 48, r: 10, fill: slotNum >= 0 ? '#DBEAFE' : isHover ? theme.hoverFill : '#F8FAFC', stroke: '#0F172A', lineW: 2 });
      lib.drawRoundedRect(ctx, { x: 346, y: y + 8, w: 34, h: 32, r: 8, fill: slotNum >= 0 ? theme.seqActive : '#0F172A' });
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slotNum >= 0 ? `✓${slotNum + 1}` : String(idx + 1), 363, y + 30);
      lib.drawWrappedText(ctx, { text: entry.text, x: 394, y: y + 30, maxW: 804, lineH: 18, font: '700 16px system-ui, sans-serif', color: '#0F172A' });
      registerRegion(state, `seq-${idx}`, { x: 334, y, w: 882, h: 48 }, () => cfg.onToggleSeq(idx));
    });
    if (state.phase === 'playing') {
      const canCheck = state.seqOrder.length === item.shuffledCards.length;
      lib.drawRoundedRect(ctx, { x: 334, y: 566, w: 220, h: 44, r: 10, fill: canCheck ? '#0F766E' : '#94A3B8', stroke: '#0F172A', lineW: 2 });
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.checkSeqLabel, 444, 594);
      if (canCheck) registerRegion(state, 'seq-submit', { x: 334, y: 566, w: 220, h: 44 }, cfg.onSubmitSeq);
      lib.drawRoundedRect(ctx, { x: 570, y: 566, w: 150, h: 44, r: 10, fill: '#E2E8F0', stroke: '#0F172A', lineW: 2 });
      ctx.fillStyle = '#0F172A';
      ctx.fillText(cfg.clearSeqLabel, 645, 594);
      if (state.seqOrder.length > 0) registerRegion(state, 'seq-clear', { x: 570, y: 566, w: 150, h: 44 }, cfg.onClearSeq);
    }
  }

  function drawPlayCard(ctx, lib, cfg) {
    const { state, item, itemList, theme } = cfg;
    if (!item) return;
    lib.drawRoundedRect(ctx, { x: 306, y: 108, w: 940, h: 578, r: 18, fill: 'rgba(255, 255, 255, 0.96)', stroke: theme.accent, lineW: 3 });
    lib.drawRoundedRect(ctx, { x: 334, y: 128, w: theme.badgeW, h: 32, r: 999, fill: theme.badgeFill, stroke: theme.accent, lineW: 1.5 });
    ctx.fillStyle = theme.badgeText;
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.badgeText, 334 + theme.badgeW / 2, 149);
    ctx.fillStyle = '#475569';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${cfg.itemNoun} ${cfg.itemIndex + 1} of ${itemList.length}`, 1216, 150);
    lib.drawWrappedText(ctx, { text: item.prompt, x: 334, y: 194, maxW: 880, lineH: 30, font: '800 23px system-ui, sans-serif', color: '#0F172A' });
    if (item.kind === 'choice') drawChoiceCards(ctx, lib, cfg, item);
    else drawSequenceBoard(ctx, lib, cfg, item);
    if (state.phase === 'feedback') {
      const ok = state.feedbackOk;
      lib.drawRoundedRect(ctx, { x: 334, y: 566, w: 650, h: 96, r: 12, fill: ok ? '#DCFCE7' : '#FEF3C7', stroke: ok ? '#16A34A' : '#D97706', lineW: 2.5 });
      ctx.fillStyle = ok ? '#14532D' : '#78350F';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.feedbackTitle, 352, 594);
      lib.drawWrappedText(ctx, { text: state.feedbackBody, x: 352, y: 620, maxW: 616, lineH: 21, font: '700 15.5px system-ui, sans-serif', color: ok ? '#14532D' : '#78350F' });
      lib.drawRoundedRect(ctx, { x: 1002, y: 586, w: 214, h: 56, r: 12, fill: '#0F766E', stroke: '#0F172A', lineW: 2.5 });
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? (cfg.itemIndex + 1 >= itemList.length ? cfg.finishCanvasLabel : cfg.nextCanvasLabel) : 'Try Again', 1109, 621);
      registerRegion(state, 'continue', { x: 1002, y: 586, w: 214, h: 56 }, cfg.onContinue);
    }
  }

  function drawVictoryPanel(ctx, lib, cfg) {
    const { state, chapter, itemList, theme } = cfg;
    lib.drawRoundedRect(ctx, { x: 306, y: 108, w: 940, h: 578, r: 18, fill: 'rgba(255, 255, 255, 0.97)', stroke: '#16A34A', lineW: 3.5 });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#15803D';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(cfg.victoryHeading, 776, 210);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(chapter.title, 776, 258);
    ctx.fillStyle = '#334155';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(cfg.victorySummary(itemList.length), 776, 326);
    lib.drawRoundedRect(ctx, { x: 516, y: 404, w: 240, h: 60, r: 12, fill: '#0F766E', stroke: '#0F172A', lineW: 2.5 });
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(cfg.newCanvasLabel, 636, 441);
    registerRegion(state, 'victory-new', { x: 516, y: 404, w: 240, h: 60 }, cfg.onNew);
    lib.drawRoundedRect(ctx, { x: 788, y: 404, w: 240, h: 60, r: 12, fill: theme.accent, stroke: '#0F172A', lineW: 2.5 });
    ctx.fillStyle = '#0F172A';
    ctx.fillText(cfg.nextChapterCanvasLabel, 908, 441);
    registerRegion(state, 'victory-next', { x: 788, y: 404, w: 240, h: 60 }, cfg.onNextChapter);
  }

  function drawPauseAndSparkles(ctx, lib, cfg) {
    const { state, theme } = cfg;
    state.sparkles = state.sparkles.filter((sp) => {
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.08;
      sp.life -= 1;
      if (sp.life <= 0) return false;
      ctx.globalAlpha = sp.life / sp.maxLife;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });
    if (state.paused) {
      state.hitRegions = [];
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(0, 0, W, H);
      lib.drawRoundedRect(ctx, { x: 410, y: 250, w: 460, h: 200, r: 18, fill: '#FFFFFF', stroke: theme.accent, lineW: 3.5 });
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.pauseHeading, 640, 325);
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillStyle = '#334155';
      ctx.fillText('Click anywhere or press P to resume.', 640, 368);
      registerRegion(state, 'resume-overlay', { x: 0, y: 0, w: W, h: H }, cfg.onTogglePause);
      state.pauseDrawn = true;
    }
  }

  function renderCanvasScene(canvas, ctx, lib, buildCfg) {
    const cfg = buildCfg();
    const { state, art, chapter } = cfg;
    state.tick += 1;
    if (state.calmMode || (state.paused && state.pauseDrawn)) return;
    state.hitRegions = [];
    syncDpi(canvas, ctx);
    ctx.clearRect(0, 0, W, H);
    drawBackdrop(ctx, art, state, cfg.theme);
    drawTopHud(ctx, lib, cfg);
    drawGuidePanel(ctx, lib, cfg);
    if (cfg.drawExtraLeft) cfg.drawExtraLeft(ctx, lib, cfg);
    if (state.phase === 'victory') drawVictoryPanel(ctx, lib, cfg);
    else drawPlayCard(ctx, lib, cfg);
    drawPauseAndSparkles(ctx, lib, cfg);
  }

  function bindInput(canvas, lib, hooks) {
    function toCanvasCoords(evt) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((evt.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((evt.clientY - rect.top) / Math.max(1, rect.height)) * H
      };
    }

    canvas.addEventListener('pointermove', (evt) => {
      const pt = toCanvasCoords(evt);
      hooks.state.pointerX = pt.x;
      hooks.state.pointerY = pt.y;
      const hit = lib.hitTestRegions(hooks.state.hitRegions, pt);
      hooks.state.hoverTarget = hit ? hit.id : null;
    });

    canvas.addEventListener('pointerdown', (evt) => {
      const hit = lib.hitTestRegions(hooks.state.hitRegions, toCanvasCoords(evt));
      if (hit) hit.onClick();
    });

    document.addEventListener('keydown', (evt) => {
      const key = evt.key.toLowerCase();
      if (key === 'p') { evt.preventDefault(); hooks.onTogglePause(); return; }
      if (key === 'c') { evt.preventDefault(); hooks.onToggleCalm(); return; }
      if (key === 'n') { evt.preventDefault(); hooks.onRestart(); return; }
      if (key === 'm') { evt.preventDefault(); hooks.onToggleMute(); return; }
      if (hooks.state.paused) return;
      if (key === '1' || key === '2' || key === '3') {
        const idx = parseInt(key, 10) - 1;
        const item = hooks.currentItem();
        if (!item || hooks.state.phase !== 'playing') return;
        if (item.kind === 'choice') hooks.onChoice(idx);
        else hooks.onToggleSeq(idx);
        return;
      }
      if (key === 'enter') {
        if (hooks.state.phase === 'feedback') { evt.preventDefault(); hooks.onContinue(); return; }
        const item = hooks.currentItem();
        if (hooks.state.phase === 'playing' && item && item.kind === 'sequence' && hooks.state.seqOrder.length === item.shuffledCards.length) {
          evt.preventDefault();
          hooks.onSubmitSeq();
        }
      }
    });
  }

  return { renderCanvasScene, bindInput };
})();
