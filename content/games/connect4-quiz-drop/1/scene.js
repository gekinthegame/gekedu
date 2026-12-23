(() => {
  'use strict';

  // Connect4 Quiz Drop (#14): Dinosaurs canyon board with 7x6 gravity disc rack,
  // animated disc drop glow, and Trixie Bot boss challenge.
  const W = 960;
  const H = 340;
  const CAP = 8;
  const FIELD = { x: 256, y: 68, w: 684, h: 204 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = {
    backdrop: 'art/backdrop.webp',
    idle: 'art/guide-idle.png',
    encourage: 'art/guide-encourage.png',
    celebrate: 'art/guide-celebrate.png',
  };
  const DISC_COLORS = ['#f97316', '#0ea5e9', '#eab308', '#22c55e', '#a855f7', '#ec4899'];

  let [canvas, ctx, laid, clock, dropT] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false,
    outcome: null, deal: null, finished: false, pending: false, discs: 0, racks: 0,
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
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(67, 20, 7, 0.56)' : 'rgba(20, 83, 45, 0.44)';
    ctx.fillRect(0, 0, W, H);

    // Top 8-column mini Connect-4 rack showing discs dropped
    box(264, 12, 668, 46, { r: 10, fill: '#1d4ed8', stroke: '#93c5fd', line: 3 });
    for (let i = 0; i < CAP; i += 1) {
      const cx = 310 + i * 82;
      const filled = i < view.discs;
      const dropY = filled && i === view.discs - 1 && dropT > 0 && !view.still ? 35 - dropT * 30 : 35;
      ctx.beginPath();
      ctx.arc(cx, dropY, 16, 0, Math.PI * 2);
      ctx.fillStyle = filled ? (i % 2 === 0 ? '#facc15' : '#fb923c') : 'rgba(15,23,42,0.55)';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Left guide & Trixie Bot boss meter
    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    if (guide) ctx.drawImage(guide, 14, 178 + (view.still ? 0 : Math.sin(clock * 2.6) * 3), 148, 148);
    if (view.role === 'boss' && !view.bossCleared) {
      const left = Math.max(0, view.bossMax - view.boss);
      box(32, 86, 182, 66, { r: 12, fill: '#7c2d12', stroke: '#facc15', line: 3 });
      drawText(`Trixie: ${left} left`, 123, 126, { font: 'bold 20px system-ui, sans-serif', color: '#fde047' });
    }

    // Decorative bottom slot rail
    box(256, 282, 684, 34, { r: 8, fill: 'rgba(29,78,216,0.72)', stroke: '#93c5fd', line: 2 });
    drawText(`Discs dropped: ${view.discs} / ${CAP}  ·  4-in-a-row racks: ${view.racks}`, 598, 305, { color: '#f8fafc' });

    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const yOff = picked && !view.still ? 4 : 0;
        const tint = DISC_COLORS[i % DISC_COLORS.length];
        box(b.x, b.y + yOff, b.w, b.h, { r: 16, fill: tried ? '#475569' : '#eff6ff', stroke: picked ? '#facc15' : tint, line: picked ? 5 : 4 });
        if (!view.entry && !laid.numbersOnly) {
          ctx.beginPath();
          ctx.arc(b.x + 21, b.y + yOff + 21, 13, 0, Math.PI * 2);
          ctx.fillStyle = tint;
          ctx.fill();
          drawText(String(i + 1), b.x + 21, b.y + yOff + 27);
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + yOff + 62, { font: laid.font, color: '#0f172a' });
        else window.L5Layout.label(ctx, laid, { ...b, y: b.y + yOff }, i, { left: b.x + 42, colour: tried ? '#cbd5e1' : '#0f172a', numberColour: tint });
        targets.push({ ...b, id: opt.id });
      });
    }

    if (dropT > 0 && !view.still) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, dropT);
      box(FIELD.x, FIELD.y, FIELD.w, FIELD.h, { r: 16, stroke: '#facc15', line: 6 });
      ctx.restore();
    }
    if (view.deal !== null) {
      box(FIELD.x, 326, FIELD.w, 6, { r: 3, fill: 'rgba(15,23,42,0.72)' });
      box(FIELD.x, 326, Math.max(6, FIELD.w * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#4ade80' });
    }
    const rightWords = view.discs >= CAP ? ['✓ Four', 'lined up!'] : ['✓ Disc', 'dropped!'];
    const words = view.pending ? ['Dropping', 'disc…'] : { right: rightWords, retry: ['✗ Try', 'another!'], missed: ['Slot', 'blocked'] }[view.outcome];
    if (words) {
      box(16, 16, 178, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#f8fafc' });
      words.forEach((line, idx) => drawText(line, 105, 40 + idx * 22));
    }
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) dropT = 0.45; if (view.still) dropT = 0; render(); },
    advance(sec) { clock += sec; dropT = Math.max(0, dropT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
