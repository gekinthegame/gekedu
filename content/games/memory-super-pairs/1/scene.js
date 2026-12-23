(() => {
  'use strict';

  // Memory Super Pairs (#25): Spanish courtyard mosaic with flip-pair memory cards,
  // golden sparkle match animation, and star-flip boss deck.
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
  const PAIR_COLORS = ['#ea580c', '#0284c7', '#16a34a', '#db2777', '#ca8a04', '#7c3aed'];

  let [canvas, ctx, laid, clock, flipT] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false,
    outcome: null, deal: null, finished: false, pending: false, matched: 0, decks: 0,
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
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#7c2d12'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(88, 28, 135, 0.56)' : 'rgba(124, 45, 18, 0.44)';
    ctx.fillRect(0, 0, W, H);

    // Top row: 10 miniature paired tile pips showing deck progress
    for (let i = 0; i < CAP; i += 1) {
      const lit = i < view.matched;
      const x = 266 + i * 66;
      const wobble = lit && !view.still ? Math.sin(clock * 3 + i * 0.7) * 2 : 0;
      box(x, 16 + wobble, 52, 34, { r: 7, fill: lit ? '#fef3c7' : 'rgba(30,41,59,0.6)', stroke: lit ? PAIR_COLORS[i % PAIR_COLORS.length] : '#e2e8f0', line: 3 });
      drawText(lit ? '★' : '◆', x + 26, 40 + wobble, { color: lit ? PAIR_COLORS[i % PAIR_COLORS.length] : '#cbd5e1' });
    }

    // Left pedestal: guide character + boss flip-star badge
    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    if (guide) ctx.drawImage(guide, 16, 178 + (view.still ? 0 : Math.sin(clock * 2.5) * 3), 148, 148);
    if (view.role === 'boss' && !view.bossCleared) {
      const left = Math.max(0, view.bossMax - view.boss);
      box(34, 86, 176, 66, { r: 12, fill: '#4c1d95', stroke: '#fde047', line: 3 });
      drawText(`Star pairs: ${left}`, 122, 126, { font: 'bold 20px system-ui, sans-serif', color: '#fde047' });
    }

    // Subtle decorative background tile arches
    for (let i = 0; i < 4; i += 1) {
      box(266 + i * 168, 286, 148, 30, { r: 8, fill: 'rgba(255,247,237,0.18)', stroke: 'rgba(253,224,71,0.45)', line: 2 });
    }
    drawText(`Pairs matched: ${view.matched} / ${CAP}`, 600, 307, { color: '#fef9c3' });

    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const scale = flipT > 0 && picked && !view.still ? 0.85 + 0.15 * Math.cos(flipT * Math.PI * 3) : 1;
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const tint = PAIR_COLORS[i % PAIR_COLORS.length];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, 1);
        ctx.translate(-cx, -cy);
        box(b.x, b.y, b.w, b.h, { r: 14, fill: tried ? '#475569' : '#fffbeb', stroke: picked ? '#fde047' : tint, line: picked ? 5 : 3 });
        if (!view.entry && !laid.numbersOnly) {
          box(b.x + 8, b.y + 8, 26, 26, { r: 7, fill: tint });
          drawText(String(i + 1), b.x + 21, b.y + 27);
        }
        if (view.entry) drawText(b.lines[0], cx, b.y + 62, { font: laid.font, color: '#451a03' });
        else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#cbd5e1' : '#1e293b', numberColour: tint });
        ctx.restore();
        targets.push({ ...b, id: opt.id });
      });
    }

    if (view.outcome === 'right' && flipT > 0 && !view.still) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, flipT);
      box(FIELD.x, FIELD.y, FIELD.w, FIELD.h, { r: 14, stroke: '#fde047', line: 6 });
      ctx.restore();
    }
    if (view.deal !== null) {
      box(FIELD.x, 326, FIELD.w, 6, { r: 3, fill: 'rgba(15,23,42,0.72)' });
      box(FIELD.x, 326, Math.max(6, FIELD.w * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#fbbf24' });
    }
    const words = view.pending ? ['Flipping', 'pair…'] : { right: ['✓ Pair', 'matched!'], retry: ['✗ Flip', 'again!'], missed: ['Card', 'covered'] }[view.outcome];
    if (words) {
      box(16, 16, 178, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#fef3c7' });
      words.forEach((line, idx) => drawText(line, 105, 40 + idx * 22));
    }
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) flipT = 0.45; if (view.still) flipT = 0; render(); },
    advance(sec) { clock += sec; flipT = Math.max(0, flipT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
