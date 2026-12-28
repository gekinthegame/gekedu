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

  function drawBackdrop(ctx, arts, state) {
    const bg = arts.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      const tint = state.stage === 1 ? 'rgba(31, 17, 8, 0.12)' : (state.stage === 2 ? 'rgba(124, 45, 18, 0.22)' : 'rgba(67, 20, 7, 0.34)');
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(0, 0, 1280, 720);
    }
  }

  function drawTwisterBoss(ctx, state, now) {
    if (state.stage !== 3) return;
    const b = state.boss;
    const bob = state.status === 'won' ? 0 : Math.sin(now * 0.005) * 10;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    if (b.hitTimer > 0) ctx.rotate(Math.sin(now * 0.06) * 0.14);

    if (state.status === 'won') {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, -10, 110, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Swirl funnel tiers
    [
      { y: 58, w: 32, h: 14, c: '#D97706' },
      { y: 34, w: 54, h: 18, c: '#F59E0B' },
      { y: 6, w: 76, h: 22, c: '#FBBF24' },
      { y: -24, w: 86, h: 26, c: '#FDE68A' }
    ].forEach(function (ring, i) {
      ctx.fillStyle = ring.c;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3;
      const sx = Math.sin(now * 0.01 + i) * 6;
      ctx.beginPath();
      ctx.ellipse(sx, ring.y, ring.w, ring.h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Goofy eyes + smile + Cowboy Hat
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-20, -24, 12, 0, Math.PI * 2);
    ctx.arc(20, -24, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-18, -24, 5.5, 0, Math.PI * 2);
    ctx.arc(22, -24, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Cowboy hat brim & crown
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -52, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-28, -86, 56, 36, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (state.status !== 'won') {
      ctx.fillStyle = 'rgba(31, 17, 8, 0.9)';
      ctx.beginPath();
      ctx.roundRect(b.x - 114, b.y - 134 + bob, 228, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#FDBA74';
      drawFittedText(ctx, 'DUSTY TWISTER · ' + b.hp + '/' + b.maxHp, b.x, b.y - 122 + bob, 210, 11.5);
      ctx.fillStyle = '#432412';
      ctx.fillRect(b.x - 86, b.y - 116 + bob, 172, 8);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(b.x - 86, b.y - 116 + bob, 172 * (b.hp / b.maxHp), 8);
    }
  }

  function drawCarriers(ctx, arts, state, now) {
    state.carriers.forEach(function (c, idx) {
      if (c.cleared) return;
      const near = Math.hypot(c.x - state.aim.x, c.y - state.aim.y) < 110;
      if (near) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 70, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSprite(ctx, arts.carrier, c.x, c.y - 6, 122, 122, Math.sin(now * 0.003 + idx) * 0.05);

      ctx.fillStyle = 'rgba(45, 25, 12, 0.94)';
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 104, c.y + 18, 208, 42, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawFittedText(ctx, '[' + (idx + 1) + '] ' + c.label, c.x, c.y + 45, 192, 16);

      state.hitRegions.push({ x: c.x - 104, y: c.y - 68, w: 208, h: 132, action: 'pick', idx: idx });
    });
  }

  function drawLassoAndSunny(ctx, arts, state, now) {
    const sx = 640, sy = 555;
    // Dotted aim guide + reticle loop
    if (!state.rope.active && state.status === 'playing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(sx + 24, sy - 20);
      ctx.lineTo(state.aim.x, state.aim.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.aim.x, state.aim.y, 26 + Math.sin(now * 0.01) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Active thrown golden rope
    if (state.rope.active) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sx + 20, sy - 20);
      ctx.quadraticCurveTo((sx + state.rope.x) / 2, (sy + state.rope.y) / 2 - 40, state.rope.x, state.rope.y);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(state.rope.x, state.rope.y, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sunny avatar at Ranch Gate
    const img = arts[state.commsMood] || arts.commsIdle;
    drawSprite(ctx, img, sx, sy + Math.sin(now * 0.005) * 4, 152, 152, 0);
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(31, 17, 8, 0.9)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(1280, 74);
    ctx.stroke();

    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.roundRect(16, 14, 160, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, 'STAGE ' + state.stage + ' / 3', 96, 44, 144, 18);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, state.prompt, 640, 45, 760, 22);

    ctx.fillStyle = '#432412';
    ctx.beginPath();
    ctx.roundRect(1042, 14, 222, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'Badges: ' + state.hearts + '  |  ' + state.score + ' pts', 1153, 43, 206, 16);

    const img = arts[state.commsMood] || arts.commsIdle;
    ctx.fillStyle = 'rgba(31, 17, 8, 0.92)';
    ctx.strokeStyle = state.commsMood === 'commsCelebrate' ? '#4ADE80' : (state.commsMood === 'commsEncourage' ? '#FBBF24' : '#FB923C');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 588, 436, 114, 14);
    ctx.fill();
    ctx.stroke();
    drawSprite(ctx, img, 72, 645, 88, 88, 0);
    ctx.fillStyle = '#FDBA74';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('RANCH COMMS · SUNNY', 128, 613);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14.5px system-ui, sans-serif';
    wrapLines(state.commsText, 35).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 128, 637 + i * 20);
    });
  }

  function drawOverlay(ctx, arts, state) {
    if (!state.paused && state.status === 'playing') return;
    if (state.paused) state.hitRegions = [];
    ctx.fillStyle = 'rgba(20, 10, 4, 0.85)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#2D190C';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(340, 175, 600, 345, 22);
    ctx.fill();
    ctx.stroke();

    if (state.status === 'won') drawSprite(ctx, arts.trophy, 640, 232, 92, 92, 0);

    const title = state.paused ? 'Roundup Paused' : (state.status === 'won' ? 'Canyon Math Champions!' : 'Badges Recharging');
    const sub = state.paused ? 'Catch your breath! Click anywhere or press P to resume.' : (state.status === 'won' ? 'Dusty Twister calmed into a golden sunset rainbow! Score: ' + state.score : 'Ready to retry Stage ' + state.stage + ' (your progress stays safe!)');
    const btn = state.paused ? 'Resume' : (state.status === 'won' ? 'Start New Roundup' : 'Retry Stage ' + state.stage);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, title, 640, state.status === 'won' ? 308 : 268, 540, 32);
    ctx.fillStyle = '#E2E8F0';
    drawFittedText(ctx, sub, 640, state.status === 'won' ? 356 : 326, 540, 18);
    ctx.fillStyle = '#EA580C';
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
    drawBackdrop(ctx, arts, state);
    drawTwisterBoss(ctx, state, now);
    if (state.stage === 2) {
      state.obstacles.forEach(function (ob) {
        drawSprite(ctx, arts.obstacle, ob.x, ob.y, 82, 82, now * 0.008 * (ob.vx > 0 ? 1 : -1));
      });
    }
    drawCarriers(ctx, arts, state, now);
    drawLassoAndSunny(ctx, arts, state, now);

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

  window.SUNNY_LASSO_RENDER = { renderFrame: renderFrame };
})();
