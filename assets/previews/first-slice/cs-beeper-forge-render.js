(function () {
  'use strict';

  function drawFittedText(ctx, text, x, y, maxW, maxPx, fontWeight) {
    const str = String(text || '');
    let px = maxPx;
    const minPx = Math.max(10, Math.round(maxPx * 0.62));
    const wgt = fontWeight || '900';
    ctx.textAlign = 'center';
    while (px > minPx) {
      ctx.font = wgt + ' ' + px + 'px system-ui, sans-serif';
      if (ctx.measureText(str).width <= maxW) break;
      px -= 0.5;
    }
    ctx.font = wgt + ' ' + px + 'px system-ui, sans-serif';
    ctx.fillText(str, x, y, maxW);
  }

  function wrapLines(text, maxChars) {
    const words = String(text || '').split(' ');
    const lines = [];
    let cur = '';
    words.forEach(function (w) {
      if ((cur + ' ' + w).trim().length <= maxChars) cur = (cur + ' ' + w).trim();
      else { if (cur) lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawSprite(ctx, img, cx, cy, w, h, angle) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function drawGear(ctx, cx, cy, r, color, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -r - 6, 10, 10);
    }
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0C1524';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorkshop(ctx, arts, state, now) {
    const bg = arts.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      ctx.fillStyle = state.stage === 3 ? 'rgba(12, 21, 36, 0.36)' : 'rgba(12, 21, 36, 0.16)';
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Steel Gantry Rail across top
    ctx.fillStyle = '#334155';
    ctx.fillRect(70, 98, 1140, 18);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(70, 98, 1140, 18);

    // Moving Brass Conveyor Track at bottom playfield
    drawSprite(ctx, arts.platform, 640, 520, 880, 120, 0);
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(75, 492, 1130, 48, 24);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      drawGear(ctx, 115 + i * 94, 516, 14, '#F59E0B', now * 0.004);
    }

    // Beeper Blueprint Machine Gear Tally (bottom-right corner bench)
    ctx.fillStyle = 'rgba(19, 33, 56, 0.9)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(1020, 588, 242, 114, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7DD3FC';
    drawFittedText(ctx, 'BLUEPRINT GEARS: ' + Math.min(10, state.gearsBuilt) + '/10', 1141, 614, 224, 13);
    for (let g = 0; g < 5; g += 1) {
      drawGear(ctx, 1052 + g * 44, 658, 13, g < state.gearsBuilt ? '#FBBF24' : '#334155', g < state.gearsBuilt ? now * 0.004 * (g % 2 ? -1 : 1) : 0);
    }
  }

  function drawSparkBotBoss(ctx, state, now) {
    if (state.stage !== 3) return;
    const b = state.boss;
    const bob = state.status === 'won' ? 0 : Math.sin(now * 0.004) * 10;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    if (b.hitTimer > 0) ctx.rotate(Math.sin(now * 0.05) * 0.12);

    if (state.status === 'won') {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 105, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -52); ctx.lineTo(0, -82);
    ctx.stroke();
    ctx.fillStyle = state.status === 'won' ? '#4ADE80' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -86, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-62, -52, 124, 98, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-44, -34, 88, 38, 12);
    ctx.fill();
    ctx.fillStyle = state.status === 'won' ? '#4ADE80' : '#FDE047';
    ctx.beginPath();
    ctx.arc(-18, -15, 9, 0, Math.PI * 2);
    ctx.arc(18, -15, 9, 0, Math.PI * 2);
    ctx.fill();

    drawGear(ctx, 0, 26, 15, '#F59E0B', now * 0.005);
    ctx.restore();

    if (state.status !== 'won') {
      ctx.fillStyle = 'rgba(12, 21, 36, 0.9)';
      ctx.beginPath();
      ctx.roundRect(b.x - 114, b.y - 134 + bob, 228, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#7DD3FC';
      drawFittedText(ctx, 'SPARK-BOT · ' + b.hp + '/' + b.maxHp, b.x, b.y - 122 + bob, 210, 11.5);
      ctx.fillStyle = '#1B2E4E';
      ctx.fillRect(b.x - 86, b.y - 116 + bob, 172, 8);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(b.x - 86, b.y - 116 + bob, 172 * (b.hp / b.maxHp), 8);
    }
  }

  function drawCarriers(ctx, arts, state) {
    state.carriers.forEach(function (c, idx) {
      if (c.cleared) return;
      const aligned = Math.abs(c.x - state.claw.x) < 75;
      if (aligned) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(c.x - 112, c.y - 62, 224, 118, 14);
        ctx.stroke();
      }
      drawSprite(ctx, arts.chute, c.x, c.y - 18, 86, 98, 0);

      ctx.fillStyle = 'rgba(19, 33, 56, 0.95)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 106, c.y + 4, 212, 42, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawFittedText(ctx, '[' + (idx + 1) + '] ' + c.label, c.x, c.y + 30, 196, 15.5);

      state.hitRegions.push({ x: c.x - 106, y: c.y - 62, w: 212, h: 114, action: 'pick', idx: idx });
    });
  }

  function drawClawAndBeam(ctx, arts, state) {
    const cl = state.claw;
    if (!cl.plunging && state.status === 'playing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(cl.x, cl.y + 45);
      ctx.lineTo(cl.x, 488);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cl.x, 116);
    ctx.lineTo(cl.x, cl.y - 34);
    ctx.stroke();

    drawSprite(ctx, arts.claw, cl.x, cl.y, 136, 102, 0);

    if (state.beam) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cl.x, cl.y + 20);
      ctx.lineTo(state.beam.tx, state.beam.ty);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(12, 21, 36, 0.9)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(1280, 74);
    ctx.stroke();

    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(16, 14, 160, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, 'STAGE ' + state.stage + ' / 3', 96, 44, 144, 18);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, state.prompt, 640, 45, 760, 21.5);

    ctx.fillStyle = '#1B2E4E';
    ctx.beginPath();
    ctx.roundRect(1042, 14, 222, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'Cells: ' + state.hearts + '  |  ' + state.score + ' pts', 1153, 43, 206, 16);

    const img = arts[state.commsMood] || arts.commsIdle;
    ctx.fillStyle = 'rgba(12, 21, 36, 0.92)';
    ctx.strokeStyle = state.commsMood === 'commsCelebrate' ? '#4ADE80' : (state.commsMood === 'commsEncourage' ? '#FBBF24' : '#38BDF8');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 588, 436, 114, 14);
    ctx.fill();
    ctx.stroke();
    drawSprite(ctx, img, 72, 645, 88, 88, 0);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FORGE BENCH · BEEPER', 128, 613);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14.5px system-ui, sans-serif';
    wrapLines(state.commsText, 35).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 128, 637 + i * 20);
    });
  }

  function drawOverlay(ctx, arts, state) {
    if (!state.paused && state.status === 'playing') return;
    if (state.paused) state.hitRegions = [];
    ctx.fillStyle = 'rgba(7, 13, 22, 0.85)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#132138';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(340, 175, 600, 345, 22);
    ctx.fill();
    ctx.stroke();

    if (state.status === 'won') drawSprite(ctx, arts.trophy, 640, 232, 92, 92, 0);

    const title = state.paused ? 'Forge Paused' : (state.status === 'won' ? 'Master Inventors!' : 'Power Cells Recharging');
    const sub = state.paused ? 'Catch your breath! Click anywhere or press P to resume.' : (state.status === 'won' ? 'Mega-Helper Bot is running smoothly! Score: ' + state.score : 'Ready to retry Stage ' + state.stage + ' (your built gears stay safe!)');
    const btn = state.paused ? 'Resume' : (state.status === 'won' ? 'Start New Blueprint' : 'Retry Stage ' + state.stage);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, title, 640, state.status === 'won' ? 308 : 268, 540, 32);
    ctx.fillStyle = '#E2E8F0';
    drawFittedText(ctx, sub, 640, state.status === 'won' ? 356 : 326, 540, 18);
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.roundRect(490, 412, 300, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, btn, 640, 448, 270, 22);
    state.hitRegions = [{ x: 0, y: 0, w: 1280, h: 720, action: state.paused ? 'resume' : (state.status === 'won' ? 'newgame' : 'retrystage') }];
  }

  function renderFrame(ctx, arts, state, now) {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 1280, 720);
    drawWorkshop(ctx, arts, state, now);
    drawSparkBotBoss(ctx, state, now);
    drawCarriers(ctx, arts, state);
    drawClawAndBeam(ctx, arts, state);

    state.particles.forEach(function (pt) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    state.popups.forEach(function (pop) {
      ctx.fillStyle = pop.color;
      ctx.globalAlpha = Math.max(0, pop.life);
      drawFittedText(ctx, pop.text, pop.x, pop.y, 260, 24);
    });
    ctx.globalAlpha = 1;

    drawHudAndComms(ctx, arts, state);
    drawOverlay(ctx, arts, state);
  }

  window.BEEPER_FORGE_RENDER = { renderFrame: renderFrame };
})();
