(() => {
  'use strict';

  // Mahjong Pyramid Tiles (#16): Frontier canyon tabletop with beveled 3D tile stack clearing
  // toward the golden capstone and layered tile-match animations.
  const W = 960;
  const H = 340;
  const CAP = 10;
  const FIELD = { x: 250, y: 66, w: 690, h: 206 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png' };

  let [canvas, ctx, laid, clock, glowT] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, tiles: 0, pyramids: 0, boss: 0, bossMax: 2, bossCleared: false };

  function loadArt() {
    if (typeof Image !== 'function') return;
    for (const [k, src] of Object.entries(ART)) {
      const img = new Image(); img.src = src; img.addEventListener('load', () => render()); images[k] = img;
    }
  }
  const ready = (k) => (images[k] && images[k].complete && images[k].naturalWidth > 0 ? images[k] : null);
  const drawText = (s, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#1c1917', align = 'center' } = {}) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
  };
  function box(x, y, w, h, { r = 8, fill, stroke, line = 2 }) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }
  function layout() {
    if (view.entry) return { boxes: [{ x: 495, y: 118, w: 200, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(69, 26, 3, 0.62)' : 'rgba(41, 37, 36, 0.48)';
    ctx.fillRect(0, 0, W, H);
    // 4-3-2-1 Pyramid progress tracker (10 beveled tiles)
    const rows = [4, 3, 2, 1]; let idx = 0;
    for (let r = 0; r < rows.length; r += 1) {
      const n = rows[r]; const startX = 110 - (n * 30) / 2; const y = 128 - r * 18;
      for (let c = 0; c < n; c += 1) {
        const cleared = idx < view.tiles;
        box(startX + c * 30, y, 26, 15, { r: 3, fill: cleared ? '#facc15' : '#fef3c7', stroke: cleared ? '#92400e' : '#78350f', line: 2 });
        idx += 1;
      }
    }
    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    if (guide) ctx.drawImage(guide, 14, 178 + (view.still ? 0 : Math.sin(clock * 2.5) * 3), 146, 146);
    // Golden boss capstone progress bars
    if (view.role === 'boss' && !view.bossCleared) {
      const left = Math.max(0, view.bossMax - view.boss);
      for (let i = 0; i < view.bossMax; i += 1) box(380 + i * 176, 24, 164, 18, { r: 6, fill: i < left ? '#d97706' : 'rgba(28,25,23,0.5)', stroke: '#fef3c7', line: 2 });
    } else {
      for (let i = 0; i < CAP; i += 1) box(270 + i * 64, 24, 52, 20, { r: 5, fill: i < view.tiles ? '#facc15' : '#57534e', stroke: '#fef3c7', line: 1.5 });
    }
    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        // 3D beveled tile shadow + ivory face
        box(b.x + 4, b.y + 5, b.w, b.h, { r: 10, fill: '#92400e' });
        box(b.x, b.y, b.w, b.h, { r: 10, fill: tried ? '#d6d3d1' : picked ? '#fde68a' : '#fef3c7', stroke: picked ? '#f59e0b' : '#78350f', line: picked ? 4 : 2.5 });
        if (!view.entry && !laid.numbersOnly) {
          ctx.beginPath(); ctx.arc(b.x + 19, b.y + 21, 12, 0, Math.PI * 2); ctx.fillStyle = '#b45309'; ctx.fill();
          drawText(String(i + 1), b.x + 19, b.y + 28, { color: '#fef3c7' });
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + 62, { font: laid.font, color: '#451a03' });
        else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#57534e' : '#1c1917', numberColour: '#92400e' });
        targets.push({ ...b, id: opt.id });
      });
    }
    if (glowT > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(0.4, glowT * 0.6); ctx.fillStyle = '#fde047'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    if (view.deal !== null) {
      box(250, 326, 690, 6, { r: 3, fill: 'rgba(15,23,42,0.7)' });
      box(250, 326, Math.max(6, 690 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#facc15' });
    }
    const words = view.pending ? ['Matching', 'tiles…'] : { right: ['✓ Pair', 'cleared!'], retry: ['✗ Check', 'that pair!'], missed: ['Tile', 'passed'] }[view.outcome];
    if (words) {
      box(16, 16, 174, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#fef3c7' });
      words.forEach((line, idx) => drawText(line, 103, 40 + idx * 22, { color: '#fef3c7' }));
    }
  }
  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD, CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.outcome === 'right' && view.outcome !== 'right' && !next.still; view = { ...view, ...next }; if (go) glowT = 0.45; if (view.still) glowT = 0; render(); },
    advance(sec) { clock += sec; glowT = Math.max(0, glowT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
