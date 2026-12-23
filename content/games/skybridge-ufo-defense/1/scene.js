(() => {
  'use strict';

  // Skybridge UFO Skyline Defense (L5 #8): night skyline with central laser turret, flanking rooftop
  // cannons, 10 skyline shield domes, hovering numbered saucers, and the Alien Mothership boss.
  const W = 960;
  const H = 340;
  const SHIELDS = 10;
  const FIELD = { x: 250, y: 66, w: 690, h: 206 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = {
    backdrop: 'art/backdrop.webp',
    ufo: 'art/ufo-saucer-scout.png',
    ufoLock: 'art/ufo-saucer-lock.png',
    boss: 'art/ufo-boss-mothership.png',
    laser: 'art/blimp-wide-laser-turret.png',
    cannon: 'art/blimp-mini-cannon-turret.png',
    leoTalk: 'art/hq-leo-talk.png',
    leoCheer: 'art/hq-leo-cheer.png',
    win: 'art/boss-victory.png',
  };

  let [canvas, ctx, laid, clock, beamTime, beamTarget] = [null, null, null, 0, 0, null];
  const images = {};
  let targets = [];
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, shields: 0, waves: 0, boss: 0, bossMax: 2, bossCleared: false };

  function loadArt() {
    if (typeof Image !== 'function') return;
    for (const [k, src] of Object.entries(ART)) {
      const img = new Image();
      img.src = src;
      img.addEventListener('load', () => render());
      images[k] = img;
    }
  }
  const ready = (k) => (images[k] && images[k].complete && images[k].naturalWidth > 0 ? images[k] : null);

  function box(x, y, w, h, { r = 8, fill, stroke, line = 2 }) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }

  function drawText(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#f8fafc', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  function layout() {
    if (view.entry) return { boxes: [{ x: 495, y: 118, w: 200, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawSkyAndShields() {
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = '#07142d'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(49, 10, 48, 0.56)' : 'rgba(7, 17, 38, 0.5)';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < SHIELDS; i += 1) {
      const cx = 290 + i * 62;
      const lit = i < view.shields;
      ctx.beginPath();
      ctx.arc(cx, 32, 13, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#38bdf8' : 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      ctx.strokeStyle = lit ? '#e0f2fe' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  function drawTurretsAndLeo() {
    const leoKey = view.bossCleared || view.outcome === 'right' ? 'leoCheer' : 'leoTalk';
    const leo = ready(leoKey);
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (leo) ctx.drawImage(leo, 14, 184 + bob, 138, 138);
    const cannon = ready('cannon');
    if (cannon) {
      ctx.drawImage(cannon, 176, 266, 62, 62);
      ctx.drawImage(cannon, 876, 266, 62, 62);
    }
    const laser = ready('laser');
    if (laser) ctx.drawImage(laser, 536, 258, 92, 78);
    if (view.role === 'boss' && !view.bossCleared) {
      const ms = ready('boss');
      const mb = view.still ? 0 : Math.sin(clock * 2.4) * 5;
      if (ms) ctx.drawImage(ms, 70, 56 + mb, 168, 96);
      const left = Math.max(0, view.bossMax - view.boss);
      for (let i = 0; i < view.bossMax; i += 1) {
        box(86 + i * 72, 160, 64, 12, { r: 4, fill: i < left ? '#e879f9' : 'rgba(15,23,42,0.5)', stroke: '#f8fafc', line: 1.5 });
      }
    }
    if (view.bossCleared && ready('win')) ctx.drawImage(ready('win'), 410, 82, 160, 160);
  }

  function drawTargets() {
    targets = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((opt, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(opt.id);
      const picked = opt.id === view.chosen;
      const hover = view.still ? 0 : Math.sin(clock * 2.8 + i * 1.1) * 3;
      const ufo = ready(view.role === 'boss' ? 'ufoLock' : 'ufo');
      if (ufo && !laid.numbersOnly) ctx.drawImage(ufo, b.x + b.w / 2 - 36, b.y - 20 + hover, 72, 26);
      box(b.x, b.y + hover, b.w, b.h, {
        r: 12,
        fill: tried ? '#334155' : picked ? '#0369a1' : '#0f172a',
        stroke: picked ? '#fde047' : view.role === 'boss' ? '#e879f9' : '#38bdf8',
        line: picked ? 4 : 2.5,
      });
      if (!view.entry && !laid.numbersOnly) {
        ctx.beginPath();
        ctx.arc(b.x + 19, b.y + hover + 21, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        drawText(String(i + 1), b.x + 19, b.y + hover + 28);
      }
      if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + hover + 62, { font: laid.font, color: '#fef08a' });
      else window.L5Layout.label(ctx, laid, { ...b, y: b.y + hover }, i, { left: b.x + 42, colour: tried ? '#94a3b8' : '#f8fafc', numberColour: '#fde047' });
      targets.push({ ...b, id: opt.id });
    });
  }

  function drawBeamAndHud() {
    if (beamTarget && beamTime > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, beamTime / 0.35);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(582, 274);
      ctx.lineTo(beamTarget[0], beamTarget[1]);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    if (view.deal !== null) {
      box(250, 326, 690, 6, { r: 3, fill: 'rgba(15,23,42,0.75)' });
      box(250, 326, Math.max(6, 690 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#38bdf8' });
    }
    const words = view.pending ? ['Beam', 'firing…'] : { right: ['✓ UFO', 'zapped!'], retry: ['✗ Check', 'the rule!'], missed: ['Shield', 'moved on'] }[view.outcome];
    if (words) {
      box(16, 18, 170, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#f8fafc' });
      words.forEach((line, idx) => drawText(line, 101, 42 + idx * 22));
    }
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawSkyAndShields();
    drawTurretsAndLeo();
    laid = view.finished ? null : layout();
    if (laid) drawTargets();
    drawBeamAndHud();
  }

  const centreOf = (id) => {
    const b = targets.find((t) => t.id === id);
    return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
  };

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CAP: SHIELDS,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      const fire = next.pending && !view.pending && !next.still;
      view = { ...view, ...next };
      if (fire) {
        beamTarget = centreOf(view.entry ? 'entry' : view.chosen);
        beamTime = beamTarget ? 0.45 : 0;
      }
      if (view.still) beamTime = 0;
      render();
    },
    advance(sec) { clock += sec; beamTime = Math.max(0, beamTime - sec); },
    centreOf,
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
