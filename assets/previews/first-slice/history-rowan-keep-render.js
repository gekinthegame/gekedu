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

  function drawBackdrop(ctx, arts, state) {
    const key = state.stage === 1 ? 'stage1' : (state.stage === 2 ? 'stage2' : 'stage3Boss');
    const bg = arts[key];
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      ctx.fillStyle = 'rgba(16, 23, 42, 0.14)';
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, 0, 1280, 720);
    }

    if (state.stage < 3) {
      // Overhead Timber Sky-Crane Beam across top playfield
      ctx.fillStyle = '#78350F';
      ctx.fillRect(90, 96, 1100, 18);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.strokeRect(90, 96, 1100, 18);

      // Rising Lanternkeep Tower on right pedestal
      const bx = 1155;
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx - 56, 622, 112, 22);
      for (let t = 0; t < state.towerTiers; t += 1) {
        const ty = 592 - t * 30;
        ctx.fillStyle = t % 2 === 0 ? '#CBD5E1' : '#94A3B8';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.fillRect(bx - 42, ty, 84, 30);
        ctx.strokeRect(bx - 42, ty, 84, 30);
        if (t % 2 === 1) {
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(bx, ty + 15, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (state.towerTiers > 0) {
        ctx.fillStyle = '#2563EB';
        const topY = 592 - state.towerTiers * 30;
        ctx.beginPath();
        ctx.moveTo(bx - 48, topY);
        ctx.lineTo(bx, topY - 40);
        ctx.lineTo(bx + 48, topY);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawBoss(ctx, arts, state, now) {
    if (state.stage !== 3) return;
    const b = state.boss;
    const bob = state.status === 'won' ? 0 : Math.sin(now * 0.004) * 10;
    const img = state.status === 'won' ? arts.bossVictory : (b.hitTimer > 0 ? arts.bossHit : arts.bossIdle);
    drawSprite(ctx, img, b.x, b.y + bob, 240, 240, false, b.hitTimer > 0 ? Math.sin(now * 0.04) * 0.1 : 0);

    if (state.status !== 'won') {
      ctx.fillStyle = 'rgba(16, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(b.x - 108, b.y - 140 + bob, 216, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#93C5FD';
      drawFittedText(ctx, 'BREEZY KEEP · ' + b.hp + '/' + b.maxHp, b.x, b.y - 128 + bob, 198, 12);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(b.x - 86, b.y - 122 + bob, 172, 8);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(b.x - 86, b.y - 122 + bob, 172 * (b.hp / b.maxHp), 8);
    }
  }

  function drawCarriers(ctx, arts, state, now) {
    state.carriers.forEach(function (c, idx) {
      if (c.cleared) return;
      if (state.stage < 3) {
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(c.x, 114);
        ctx.lineTo(c.x, c.y - 36);
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(c.x, 114, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      const near = Math.hypot(c.x - state.hero.x, c.y - state.hero.y) < 120;
      if (near) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 70, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSprite(ctx, arts.carrier, c.x, c.y - 6, 120, 120, false, Math.sin(now * 0.003 + idx) * 0.05);

      ctx.fillStyle = 'rgba(16, 23, 42, 0.94)';
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 104, c.y + 18, 208, 42, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawFittedText(ctx, '[' + (idx + 1) + '] ' + c.label, c.x, c.y + 45, 192, 15.5);

      state.hitRegions.push({ x: c.x - 104, y: c.y - 66, w: 208, h: 132, action: 'pick', idx: idx });
    });
  }

  function drawObstacles(ctx, arts, state, now) {
    if (state.stage !== 2) return;
    state.obstacles.forEach(function (ob) {
      drawSprite(ctx, arts.obstacle, ob.x, ob.y, 82, 82, false, now * 0.006 * (ob.vx > 0 ? 1 : -1));
    });
  }

  function drawHero(ctx, arts, state) {
    const h = state.hero;
    if (h.invuln > 0 && Math.floor(h.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.5;
    let img = arts.move1;
    if (!h.onGround || state.beamTimer > 0) img = arts.dash;
    else if (Math.abs(h.vx) > 25 && Math.floor(h.walkAnim * 8) % 2 === 1) img = arts.move2;

    if (state.beam) {
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y - 38);
      ctx.lineTo(state.beam.tx, state.beam.ty);
      ctx.stroke();
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    const sc = Math.max(0.45, 1 - (565 - h.y) / 360);
    ctx.beginPath();
    ctx.ellipse(h.x, 628, 48 * sc, 12 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    drawSprite(ctx, img, h.x, h.y, 148, 148, h.facing < 0, 0);
    ctx.globalAlpha = 1;
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(16, 23, 42, 0.9)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(1280, 74);
    ctx.stroke();

    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.roundRect(16, 14, 160, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, 'STAGE ' + state.stage + ' / 3', 96, 44, 144, 18);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, state.prompt, 640, 45, 760, 22);

    ctx.fillStyle = '#1E2C4F';
    ctx.beginPath();
    ctx.roundRect(1036, 14, 228, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'Lanterns: ' + state.hearts + '  |  ' + state.score + ' pts', 1150, 43, 212, 15.5);

    const img = arts[state.commsMood] || arts.commsIdle;
    ctx.fillStyle = 'rgba(16, 23, 42, 0.92)';
    ctx.strokeStyle = state.commsMood === 'commsCelebrate' ? '#4ADE80' : (state.commsMood === 'commsEncourage' ? '#FBBF24' : '#60A5FA');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 588, 436, 114, 14);
    ctx.fill();
    ctx.stroke();
    drawSprite(ctx, img, 72, 645, 88, 88, false, 0);
    ctx.fillStyle = '#93C5FD';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BUILDER GUILD · ROWAN', 128, 613);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14.5px system-ui, sans-serif';
    wrapLines(state.commsText, 35).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 128, 637 + i * 20);
    });
  }

  function drawOverlay(ctx, arts, state) {
    if (!state.paused && state.status === 'playing') return;
    if (state.paused) state.hitRegions = [];
    ctx.fillStyle = 'rgba(10, 15, 28, 0.84)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#17213B';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(340, 175, 600, 345, 22);
    ctx.fill();
    ctx.stroke();

    if (state.status === 'won') drawSprite(ctx, arts.trophy, 640, 232, 92, 92, false, 0);

    const title = state.paused ? 'Construction Paused' : (state.status === 'won' ? 'Lanternkeep Crowned!' : 'Lanterns Recharging');
    const sub = state.paused ? 'Catch your breath! Click anywhere or press P to resume.' : (state.status === 'won' ? 'Breezy is beaming under a rainbow arch! Score: ' + state.score : 'Ready to retry Stage ' + state.stage + ' (your built tiers stay safe!)');
    const btn = state.paused ? 'Resume' : (state.status === 'won' ? 'Build New Keep' : 'Retry Stage ' + state.stage);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, title, 640, state.status === 'won' ? 308 : 268, 540, 32);
    ctx.fillStyle = '#E2E8F0';
    drawFittedText(ctx, sub, 640, state.status === 'won' ? 356 : 326, 540, 18);
    ctx.fillStyle = '#2563EB';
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

  window.ROWAN_KEEP_RENDER = { renderFrame: renderFrame };
})();
