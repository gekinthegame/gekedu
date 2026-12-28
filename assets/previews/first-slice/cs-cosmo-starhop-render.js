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

  function drawSprite(ctx, img, cx, cy, w, h, flipX, angle) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (flipX) ctx.scale(-1, 1);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function drawBackdrop(ctx, arts, state, now) {
    const key = state.stage === 1 ? 'stage1' : (state.stage === 2 ? 'stage2' : 'stage3Boss');
    const bg = arts[key];
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      ctx.fillStyle = 'rgba(11, 16, 38, 0.14)';
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 12; i += 1) {
      const sx = ((i * 137 + now * 0.025) % 1320) - 20;
      const sy = 100 + (i * 53) % 420;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBoss(ctx, arts, state, now) {
    if (state.stage !== 3) return;
    const b = state.boss;
    const bob = state.status === 'won' ? 0 : Math.sin(now * 0.004) * 14;
    const img = state.status === 'won' ? arts.bossVictory : (b.hitTimer > 0 ? arts.bossHit : arts.bossIdle);
    drawSprite(ctx, img, b.x, b.y + bob, 240, 240, false, b.hitTimer > 0 ? Math.sin(now * 0.04) * 0.12 : Math.sin(now * 0.002) * 0.05);

    if (state.status !== 'won') {
      ctx.fillStyle = 'rgba(11, 16, 38, 0.9)';
      ctx.beginPath();
      ctx.roundRect(b.x - 108, b.y - 140 + bob, 216, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#A5B4FC';
      drawFittedText(ctx, 'ORBIT COMET · ' + b.hp + '/' + b.maxHp, b.x, b.y - 128 + bob, 198, 12);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(b.x - 86, b.y - 122 + bob, 172, 8);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(b.x - 86, b.y - 122 + bob, 172 * (b.hp / b.maxHp), 8);
    }
  }

  function drawCarriers(ctx, arts, state, now) {
    state.carriers.forEach(function (c, idx) {
      if (c.cleared) return;
      const near = Math.hypot(c.x - state.hero.x, c.y - state.hero.y) < 120;
      if (near) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 70, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSprite(ctx, arts.carrier, c.x, c.y - 6, 122, 122, false, Math.sin(now * 0.004 + idx) * 0.08);

      ctx.fillStyle = 'rgba(19, 27, 58, 0.94)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 110, c.y + 18, 220, 42, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawFittedText(ctx, '[' + (idx + 1) + '] ' + c.label, c.x, c.y + 45, 204, 15);

      state.hitRegions.push({ x: c.x - 110, y: c.y - 68, w: 220, h: 132, action: 'pick', idx: idx });
    });
  }

  function drawObstacles(ctx, arts, state, now) {
    if (state.stage !== 2) return;
    state.obstacles.forEach(function (ob) {
      drawSprite(ctx, arts.obstacle, ob.x, ob.y, 80, 80, false, now * 0.003);
    });
  }

  function drawHero(ctx, arts, state) {
    const h = state.hero;
    if (h.invuln > 0 && Math.floor(h.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.5;
    if (state.boostTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, ' + Math.min(1, state.boostTimer * 2.5) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 74, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (state.beam) {
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(state.beam.tx, state.beam.ty);
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    let img = state.boostTimer > 0 ? arts.dash : (Math.floor(h.anim * 6) % 2 === 1 ? arts.move2 : arts.move1);
    const tilt = Math.max(-0.22, Math.min(0.22, h.vy * 0.0004));
    drawSprite(ctx, img, h.x, h.y, 146, 146, h.facing < 0, tilt);
    ctx.globalAlpha = 1;
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(11, 16, 38, 0.9)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#6366F1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(1280, 74);
    ctx.stroke();

    ctx.fillStyle = '#4F46E5';
    ctx.beginPath();
    ctx.roundRect(16, 14, 160, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, 'STAGE ' + state.stage + ' / 3', 96, 44, 144, 18);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, state.prompt, 640, 45, 760, 21.5);

    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.roundRect(1042, 14, 222, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'Shields: ' + state.hearts + '  |  ' + state.score + ' pts', 1153, 43, 206, 16);

    const img = arts[state.commsMood] || arts.commsIdle;
    ctx.fillStyle = 'rgba(11, 16, 38, 0.92)';
    ctx.strokeStyle = state.commsMood === 'commsCelebrate' ? '#4ADE80' : (state.commsMood === 'commsEncourage' ? '#FBBF24' : '#38BDF8');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 588, 436, 114, 14);
    ctx.fill();
    ctx.stroke();
    drawSprite(ctx, img, 72, 645, 88, 88, false, 0);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STARHOP COMMS · COSMO', 128, 613);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14.5px system-ui, sans-serif';
    wrapLines(state.commsText, 35).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 128, 637 + i * 20);
    });
  }

  function drawOverlay(ctx, arts, state) {
    if (!state.paused && state.status === 'playing') return;
    if (state.paused) state.hitRegions = [];
    ctx.fillStyle = 'rgba(7, 10, 26, 0.85)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#131B3A';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(340, 175, 600, 345, 22);
    ctx.fill();
    ctx.stroke();

    if (state.status === 'won') drawSprite(ctx, arts.trophy, 640, 232, 92, 92, false, 0);

    const title = state.paused ? 'Mission Paused' : (state.status === 'won' ? 'Starhop Champions!' : 'Shields Recharging');
    const sub = state.paused ? 'Take a breather! Click anywhere or press P to resume.' : (state.status === 'won' ? 'Orbit the Ring-Comet is beaming under an aurora crown! Score: ' + state.score : 'Ready to retry Stage ' + state.stage + ' (your progress stays safe!)');
    const btn = state.paused ? 'Resume' : (state.status === 'won' ? 'Launch New Mission' : 'Retry Stage ' + state.stage);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, title, 640, state.status === 'won' ? 308 : 268, 540, 32);
    ctx.fillStyle = '#E2E8F0';
    drawFittedText(ctx, sub, 640, state.status === 'won' ? 356 : 326, 540, 18);
    ctx.fillStyle = '#4F46E5';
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
    drawBackdrop(ctx, arts, state, now);
    drawBoss(ctx, arts, state, now);
    drawObstacles(ctx, arts, state, now);
    drawCarriers(ctx, arts, state, now);
    drawHero(ctx, arts, state);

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

  window.COSMO_STARHOP_RENDER = { renderFrame: renderFrame };
})();
