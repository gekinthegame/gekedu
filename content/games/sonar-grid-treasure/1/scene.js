(() => {
  'use strict';

  // Sonar Grid Treasure (#17): Ocean reef 5x5 sonar grid with rotating radar sweep,
  // glowing treasure ping markers, and calm whirlpool boss.
  const W = 960;
  const H = 340;
  const CAP = 10;
  const FIELD = { x: 256, y: 68, w: 684, h: 204 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = {
    backdrop: 'art/backdrop.webp',
    idle: 'art/guide-idle.png',
    encourage: 'art/guide-encourage.png',
    celebrate: 'art/guide-celebrate.png',
  };
  const PING_COLORS = ['#2dd4bf', '#38bdf8', '#fde047', '#34d399', '#818cf8', '#fb923c'];

  let [canvas, ctx, laid, clock, pingT] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false,
    outcome: null, deal: null, finished: false, pending: false, finds: 0, dives: 0,
    boss: 0, bossMax: 2, bossCleared: false,
  };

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
  const drawText = (s, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#ffffff', align = 'center' } = {}) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
  };
  function box(x, y, w, h, { r = 10, fill, stroke, line = 2 }) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }
  function layout() {
    if (view.entry) {
      return { boxes: [{ x: 498, y: 120, w: 200, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    }
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }
  function drawDial() {
    const dialX = 112;
    const dialY = 122;
    ctx.beginPath(); ctx.arc(dialX, dialY, 44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 78, 59, 0.72)'; ctx.fill();
    ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(dialX, dialY, 24, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.6)'; ctx.lineWidth = 2; ctx.stroke();
    if (!view.still) {
      const a = clock * 2.2;
      ctx.beginPath(); ctx.moveTo(dialX, dialY);
      ctx.lineTo(dialX + Math.cos(a) * 42, dialY + Math.sin(a) * 42);
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 3; ctx.stroke();
    }
    if (view.role === 'boss' && !view.bossCleared) {
      drawText(`${Math.max(0, view.bossMax - view.boss)} left`, dialX, dialY + 7, { color: '#fde047' });
    } else {
      drawText('PING', dialX, dialY + 7, { color: '#99f6e4' });
    }
    for (let i = 0; i < CAP; i += 1) {
      const found = i < view.finds;
      box(264 + i * 67, 16, 54, 34, { r: 7, fill: found ? '#0f766e' : 'rgba(15,23,42,0.58)', stroke: found ? '#fde047' : '#38bdf8', line: 2 });
      drawText(found ? '◆' : '·', 291 + i * 67, 40, { font: 'bold 20px system-ui, sans-serif', color: found ? '#fde047' : '#7dd3fc' });
    }
  }
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(15, 23, 42, 0.56)' : 'rgba(8, 47, 73, 0.46)';
    ctx.fillRect(0, 0, W, H);
    drawDial();

    // Guide diver on bottom-left
    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    if (guide) ctx.drawImage(guide, 18, 182 + (view.still ? 0 : Math.sin(clock * 2.3) * 3), 144, 144);

    // Subtle coordinate grid overlay behind choices
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 1.5;
    for (let gx = 0; gx <= 5; gx += 1) {
      const x = FIELD.x + (gx * FIELD.w) / 5;
      ctx.beginPath(); ctx.moveTo(x, FIELD.y); ctx.lineTo(x, FIELD.y + FIELD.h); ctx.stroke();
    }
    ctx.restore();

    box(256, 282, 684, 34, { r: 8, fill: 'rgba(8,47,73,0.72)', stroke: '#38bdf8', line: 2 });
    drawText(`Treasures pinged: ${view.finds} / ${CAP}  ·  Reef dives: ${view.dives}`, 598, 305, { color: '#e0f2fe' });

    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const tint = PING_COLORS[i % PING_COLORS.length];
        box(b.x, b.y, b.w, b.h, { r: 14, fill: tried ? '#334155' : 'rgba(12, 74, 110, 0.92)', stroke: picked ? '#fde047' : tint, line: picked ? 5 : 3 });
        if (!view.entry && !laid.numbersOnly) {
          box(b.x + 8, b.y + 8, 26, 26, { r: 13, fill: tint });
          drawText(String(i + 1), b.x + 21, b.y + 27, { color: '#0f172a' });
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + 62, { font: laid.font, color: '#f0fdfa' });
        else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#94a3b8' : '#f8fafc', numberColour: tint });
        targets.push({ ...b, id: opt.id });
      });
    }

    if (pingT > 0 && !view.still) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, pingT);
      ctx.beginPath();
      ctx.arc(FIELD.x + FIELD.w / 2, FIELD.y + FIELD.h / 2, 40 + (0.45 - pingT) * 420, 0, Math.PI * 2);
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }
    if (view.deal !== null) {
      box(FIELD.x, 326, FIELD.w, 6, { r: 3, fill: 'rgba(15,23,42,0.72)' });
      box(FIELD.x, 326, Math.max(6, FIELD.w * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#2dd4bf' });
    }
    const words = view.pending ? ['Pinging', 'sonar…'] : { right: ['✓ Chest', 'found!'], retry: ['✗ No', 'ping yet!'], missed: ['Signal', 'drifted'] }[view.outcome];
    if (words) {
      box(16, 16, 178, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#134e4a' : '#7f1d1d', stroke: '#99f6e4' });
      words.forEach((line, idx) => drawText(line, 105, 40 + idx * 22));
    }
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) pingT = 0.45; if (view.still) pingT = 0; render(); },
    advance(sec) { clock += sec; pingT = Math.max(0, pingT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
