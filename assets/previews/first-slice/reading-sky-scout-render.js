(function () {
  'use strict';

  function drawFittedText(ctx, text, x, y, maxW, maxPx) {
    const str = String(text || '');
    let px = maxPx;
    const minPx = Math.max(10, Math.round(maxPx * 0.65));
    ctx.textAlign = 'center';
    while (px > minPx) {
      ctx.font = '900 ' + px + 'px system-ui, sans-serif';
      if (ctx.measureText(str).width <= maxW) break;
      px -= 0.5;
    }
    ctx.font = '900 ' + px + 'px system-ui, sans-serif';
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

  function drawImgCentered(ctx, img, cx, cy, w, h, angle) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function drawBackdrop(ctx, arts, now) {
    const bg = arts.backdrop;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, 1280, 720);
      ctx.fillStyle = 'rgba(7, 11, 20, 0.14)';
      ctx.fillRect(0, 0, 1280, 720);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, 720);
      grad.addColorStop(0, '#0EA5E9');
      grad.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 380 + now * 0.015) % 1480) - 100;
      const cy = 135 + (i % 2) * 58;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 85, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawVaultDock(ctx, arts, state, now) {
    if (state.wave > 2) return;
    const dx = state.dock.x;
    const dy = state.dock.y;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(now * 0.0012);
    ctx.strokeStyle = state.carrying ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = state.carrying ? 4 : 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawImgCentered(ctx, arts.dock, dx, dy, 190, 143, 0);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = state.carrying ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(dx - 88, dy + 54, 176, 36, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    const dockText = state.wave === 2 ? 'DROP: "' + state.step.base + ' + ?"' : 'VAULT DOCK';
    drawFittedText(ctx, dockText, dx, dy + 78, 160, 15);
  }

  function drawPodOrOrb(ctx, arts, pod, drone, isBossOrb) {
    const near = Math.hypot(pod.x - drone.x, pod.y - drone.y) < 125;
    if (near) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(pod.x, pod.y, 58, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isBossOrb) {
      const gr = ctx.createRadialGradient(pod.x - 10, pod.y - 10, 6, pod.x, pod.y, 46);
      gr.addColorStop(0, '#FDE047');
      gr.addColorStop(0.6, '#EC4899');
      gr.addColorStop(1, '#7E22CE');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(pod.x, pod.y, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      drawImgCentered(ctx, arts.pod, pod.x, pod.y - 6, 136, 89, Math.sin(pod.bob) * 0.07);
    }

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = pod.carrying ? '#4ADE80' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(pod.x - 58, pod.y - 20, 116, 32, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, pod.word, pod.x, pod.y + 2, 102, 18);
  }

  function drawBoss(ctx, arts, state, now) {
    if (state.wave !== 4) return;
    const b = state.boss;
    const bobY = b.y + Math.sin(now * 0.0025) * 8;
    if (b.flash > 0) ctx.globalAlpha = 0.72;
    drawImgCentered(ctx, arts.boss, b.x, bobY, 290, 224, b.tilt);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x - 124, bobY - 108, 248, 32, 10);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < b.maxHp; i += 1) {
      ctx.fillStyle = i < b.hp ? '#F472B6' : '#334155';
      ctx.beginPath();
      ctx.roundRect(b.x - 106 + i * 36, bobY - 100, 28, 16, 4);
      ctx.fill();
    }
  }

  function drawDrone(ctx, arts, state, now) {
    const d = state.drone;
    if (state.carrying) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.8)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y + 20);
      ctx.lineTo(state.carrying.x, state.carrying.y - 10);
      ctx.stroke();
    }
    if (state.pulseTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, ' + (state.pulseTimer * 2.5) + ')';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 130 * (1.1 - state.pulseTimer * 2), 0, Math.PI * 2);
      ctx.stroke();
    }
    const tilt = Math.max(-0.18, Math.min(0.18, d.vx * 0.00038));
    drawImgCentered(ctx, arts.drone, d.x, d.y, 154, 96, tilt);

    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(tilt);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 3;
    [[-46, -24], [46, -24], [-46, 24], [46, 24]].forEach(function (pt, idx) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 22, (now * 0.02 + idx) % (Math.PI * 2), ((now * 0.02 + idx) % (Math.PI * 2)) + 2.4);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawHudAndComms(ctx, arts, state) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, 0, 1280, 74);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(1280, 74);
    ctx.stroke();

    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(18, 14, 152, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawFittedText(ctx, 'WAVE ' + state.wave + ' / 4', 94, 44, 136, 19);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, state.missionPrompt, 640, 45, 760, 24);

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(1040, 14, 222, 46, 10);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    drawFittedText(ctx, 'Shields: ' + state.shields + '  |  ' + state.score + ' pts', 1151, 43, 206, 16);

    const portrait = arts[state.commsMood] || arts.noraIdle;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = state.commsMood === 'noraCelebrate' ? '#4ADE80' : (state.commsMood === 'noraEncourage' ? '#FBBF24' : '#38BDF8');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(18, 578, 430, 124, 14);
    ctx.fill();
    ctx.stroke();
    drawImgCentered(ctx, portrait, 74, 640, 92, 92, 0);
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HQ COMMS · NORA', 132, 606);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 15px system-ui, sans-serif';
    wrapLines(state.commsText, 34).slice(0, 3).forEach(function (line, i) {
      ctx.fillText(line, 132, 632 + i * 21);
    });
  }

  function drawOverlay(ctx, state) {
    if (!state.paused && state.status === 'playing') return;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.84)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(360, 210, 560, 280, 20);
    ctx.fill();
    ctx.stroke();

    const title = state.paused ? 'Flight Paused' : (state.status === 'won' ? 'Word-Storm Rescued!' : 'Shields Recharging');
    const sub = state.paused ? 'Catch your breath! Click anywhere to resume.' : (state.status === 'won' ? 'You defeated the Zeppelin! Final Score: ' + state.score : 'Ready to retry Wave ' + state.wave + ' (earned progress stays safe!)');
    const btn = state.paused ? 'Resume Flight' : (state.status === 'won' ? 'Play New Mission' : 'Retry Wave ' + state.wave);

    ctx.fillStyle = '#FDE047';
    drawFittedText(ctx, title, 640, 285, 500, 34);
    ctx.fillStyle = '#E2E8F0';
    drawFittedText(ctx, sub, 640, 340, 500, 19);
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.roundRect(490, 388, 300, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#052E16';
    drawFittedText(ctx, btn, 640, 424, 270, 22);
    state.hitRegions = [{ x: 0, y: 0, w: 1280, h: 720, action: state.paused ? 'resume' : (state.status === 'won' ? 'newgame' : 'retrywave') }];
  }

  function renderFrame(ctx, arts, state, now) {
    state.hitRegions = [];
    ctx.clearRect(0, 0, 1280, 720);
    drawBackdrop(ctx, arts, now);
    drawVaultDock(ctx, arts, state, now);

    state.particles.forEach(function (pt) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    drawBoss(ctx, arts, state, now);
    state.pods.forEach(function (pod) { drawPodOrOrb(ctx, arts, pod, state.drone, state.wave === 4); });
    drawDrone(ctx, arts, state, now);

    state.popups.forEach(function (pop) {
      ctx.fillStyle = pop.color;
      ctx.globalAlpha = Math.max(0, pop.life);
      drawFittedText(ctx, pop.text, pop.x, pop.y, 260, 24);
    });
    ctx.globalAlpha = 1;

    drawHudAndComms(ctx, arts, state);
    drawOverlay(ctx, state);
  }

  window.SKY_SCOUT_RENDER = { renderFrame: renderFrame };
})();
