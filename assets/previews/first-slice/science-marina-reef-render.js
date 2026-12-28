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

  function drawBackdrop(ctx, arts, state, now) {
    const bg = arts.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      const tint = state.stage === 1 ? 'rgba(6, 78, 99, 0.14)' : (state.stage === 2 ? 'rgba(8, 51, 68, 0.34)' : 'rgba(12, 24, 58, 0.48)');
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      ctx.fillStyle = '#0369A1';
      ctx.fillRect(0, 0, 1280, 720);
    }

    // Drifting underwater light particles
    ctx.fillStyle = 'rgba(165, 243, 252, 0.32)';
    for (let i = 0; i < 10; i += 1) {
      const bx = (i * 135 + Math.sin(now * 0.001 + i) * 35) % 1280;
      const by = 680 - ((now * 0.045 + i * 75) % 580);
      ctx.beginPath();
      ctx.arc(bx, by, 4 + (i % 4) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawClamBoss(ctx, state, now) {
    if (state.stage !== 3) return;
    const b = state.boss;
    const bob = state.status === 'won' ? 0 : Math.sin(now * 0.004) * 12;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    if (b.hitTimer > 0) ctx.rotate(Math.sin(now * 0.05) * 0.12);

    // Rainbow halo if won
    if (state.status === 'won') {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 118, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Bottom shell
    ctx.fillStyle = '#EC4899';
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 26, 98, 56, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Pearl Core
    const pg = ctx.createRadialGradient(-8, -8, 4, 0, 0, 34);
    pg.addColorStop(0, '#FFFFFF');
    pg.addColorStop(0.65, '#A5F3FC');
    pg.addColorStop(1, '#38BDF8');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 2, 34, 0, Math.PI * 2);
    ctx.fill();

    // Top ridged shell
    const openOffset = b.hitTimer > 0 ? -24 : (state.status === 'won' ? -18 : -6);
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.ellipse(0, openOffset, 98, 58, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Goofy eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-26, openOffset - 18, 13, 0, Math.PI * 2);
    ctx.arc(26, openOffset - 18, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-24, openOffset - 18, 6, 0, Math.PI * 2);
    ctx.arc(28, openOffset - 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (state.status !== 'won') {
      ctx.fillStyle = 'rgba(4, 21, 36, 0.9)';
      ctx.beginPath();
      ctx.roundRect(b.x - 114, b.y - 122 + bob, 228, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#67E8F9';
      drawFittedText(ctx, 'CAPTAIN WHIRLPOOL · ' + b.hp + '/' + b.maxHp, b.x, b.y - 110 + bob, 210, 11.5);
      ctx.fillStyle = '#0B3252';
      ctx.fillRect(b.x - 86, b.y - 104 + bob, 172, 8);
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(b.x - 86, b.y - 104 + bob, 172 * (b.hp / b.maxHp), 8);
    }
  }

  function drawSubmarine(ctx, arts, state, now) {
    const h = state.hero;
    if (h.invuln > 0 && Math.floor(h.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.5;
    if (state.sonarTimer > 0) {
      const r = 185 * (1 - state.sonarTimer / 0.36);
      ctx.strokeStyle = 'rgba(253, 224, 71, ' + (state.sonarTimer * 2.5) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(h.x, h.y, Math.max(25, r), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (state.beam) {
      ctx.save();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(state.beam.tx, state.beam.ty);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.facing < 0) ctx.scale(-1, 1);
    ctx.rotate(Math.max(-0.2, Math.min(0.2, h.vy * 0.0004)));

    // Periscope & Brass Propeller
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(8, -36); ctx.lineTo(8, -58); ctx.lineTo(24, -58);
    ctx.stroke();
    const spin = Math.sin(now * 0.025) * 18;
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-76, -8, 12, 16);
    ctx.fillRect(-84, -spin, 10, spin * 2);

    // Sub Hull
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 68, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Porthole showing Marina inside
    ctx.save();
    ctx.beginPath();
    ctx.arc(16, -2, 24, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#082F49';
    ctx.fillRect(-10, -28, 56, 56);
    const portrait = arts[state.commsMood] || arts.commsIdle;
    if (portrait && portrait.complete && portrait.naturalWidth > 0) {
      ctx.drawImage(portrait, -8, -26, 48, 48);
    }
    ctx.restore();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(16, -2, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawCarriers(ctx, arts, state, now) {
    state.carriers.forEach(function (c, idx) {
      if (c.cleared) return;
      const near = Math.hypot(c.x - state.hero.x, c.y - state.hero.y) < 130;
      if (near) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 70, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawSprite(ctx, arts.carrier, c.x, c.y - 6, 122, 122, Math.sin(now * 0.003 + idx) * 0.06);

      ctx.fillStyle = 'rgba(8, 35, 58, 0.94)';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(c.x - 104, c.y + 18, 208, 42, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawFittedText(ctx, '[' + (idx + 1) + '] ' + c.label, c.x, c.y + 45, 192, 15.5);

      state.hitRegions.push({ x: c.x - 104, y: c.y - 68, w: 208, h: 132, action: 'pick', idx: idx });
    });
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(4, 21, 36, 0.9)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#22D3EE';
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

    ctx.fillStyle = '#0B3252';
    ctx.beginPath();
    ctx.roundRect(1042, 14, 222, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'O2: ' + state.hearts + '  |  ' + state.score + ' pts', 1153, 43, 206, 16);

    const img = arts[state.commsMood] || arts.commsIdle;
    ctx.fillStyle = 'rgba(4, 21, 36, 0.92)';
    ctx.strokeStyle = state.commsMood === 'commsCelebrate' ? '#4ADE80' : (state.commsMood === 'commsEncourage' ? '#FBBF24' : '#22D3EE');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 588, 436, 114, 14);
    ctx.fill();
    ctx.stroke();
    drawSprite(ctx, img, 72, 645, 88, 88, 0);
    ctx.fillStyle = '#67E8F9';
    ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('REEF SUB · MARINA', 128, 613);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 14.5px system-ui, sans-serif';
    wrapLines(state.commsText, 35).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 128, 637 + i * 20);
    });
  }

  function drawOverlay(ctx, arts, state) {
    if (!state.paused && state.status === 'playing') return;
    if (state.paused) state.hitRegions = [];
    ctx.fillStyle = 'rgba(3, 14, 24, 0.85)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#08233A';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(340, 175, 600, 345, 22);
    ctx.fill();
    ctx.stroke();

    if (state.status === 'won') drawSprite(ctx, arts.trophy, 640, 232, 92, 92, 0);

    const title = state.paused ? 'Dive Paused' : (state.status === 'won' ? 'Coral Cove Champions!' : 'O2 Shields Recharging');
    const sub = state.paused ? 'Catch your breath! Click anywhere or press P to resume.' : (state.status === 'won' ? 'Captain Whirlpool opened a glowing pearl rainbow! Score: ' + state.score : 'Ready to retry Stage ' + state.stage + ' (your progress stays safe!)');
    const btn = state.paused ? 'Resume' : (state.status === 'won' ? 'Start New Dive' : 'Retry Stage ' + state.stage);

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
    drawBackdrop(ctx, arts, state, now);
    drawClamBoss(ctx, state, now);
    if (state.stage === 2) {
      state.obstacles.forEach(function (ob) {
        drawSprite(ctx, arts.obstacle, ob.x, ob.y, 82, 82, now * 0.006);
      });
    }
    drawCarriers(ctx, arts, state, now);
    drawSubmarine(ctx, arts, state, now);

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

  window.MARINA_REEF_RENDER = { renderFrame: renderFrame };
})();
