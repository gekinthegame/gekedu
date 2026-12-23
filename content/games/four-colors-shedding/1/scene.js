(() => {
  'use strict';

  // Four-Colors Shedding (#20): Detectives Club card table with bold 4-color UNO-style cards,
  // animated card-slam arc onto the discard pile, and Wild-Card Bot boss.
  const W = 960;
  const H = 340;
  const CAP = 10;
  const FIELD = { x: 250, y: 66, w: 690, h: 206 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png' };
  const DECK = ['#dc2626', '#2563eb', '#16a34a', '#ca8a04', '#9333ea', '#0891b2'];

  let [canvas, ctx, laid, clock, slamT] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, shed: 0, hands: 0, boss: 0, bossMax: 2, bossCleared: false };

  function loadArt() {
    if (typeof Image !== 'function') return;
    for (const [k, src] of Object.entries(ART)) {
      const img = new Image(); img.src = src; img.addEventListener('load', () => render()); images[k] = img;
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
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(76, 29, 149, 0.54)' : 'rgba(6, 78, 59, 0.48)';
    ctx.fillRect(0, 0, W, H);
    // Remaining hand-card fan pips (sheds down visually)
    for (let i = 0; i < CAP; i += 1) {
      box(274 + i * 64, 18, 48, 32, { r: 6, fill: i < view.shed ? DECK[i % 4] : 'rgba(15,23,42,0.5)', stroke: '#f8fafc', line: 2 });
    }
    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    if (guide) ctx.drawImage(guide, 14, 178 + (view.still ? 0 : Math.sin(clock * 2.8) * 3), 146, 146);
    // Center discard wild pile badge
    if (view.role === 'boss' && !view.bossCleared) {
      const left = Math.max(0, view.bossMax - view.boss);
      box(68, 86, 98, 70, { r: 12, fill: '#581c87', stroke: '#fde047', line: 3 });
      drawText(`${left} left`, 117, 128, { font: 'bold 20px system-ui, sans-serif', color: '#fde047' });
    }
    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const lift = picked && !view.still ? -6 : 0;
        const tint = DECK[i % DECK.length];
        box(b.x, b.y + lift, b.w, b.h, { r: 14, fill: tried ? '#475569' : '#f8fafc', stroke: picked ? '#fde047' : tint, line: picked ? 5 : 4 });
        if (!view.entry && !laid.numbersOnly) {
          box(b.x + 8, b.y + lift + 8, 26, 26, { r: 6, fill: tint });
          drawText(String(i + 1), b.x + 21, b.y + lift + 27);
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + lift + 62, { font: laid.font, color: '#0f172a' });
        else window.L5Layout.label(ctx, laid, { ...b, y: b.y + lift }, i, { left: b.x + 42, colour: tried ? '#cbd5e1' : '#0f172a', numberColour: tint });
        targets.push({ ...b, id: opt.id });
      });
    }
    if (slamT > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(0.6, slamT); box(250, 66, 690, 206, { r: 14, stroke: '#fde047', line: 6 }); ctx.restore();
    }
    if (view.deal !== null) {
      box(250, 326, 690, 6, { r: 3, fill: 'rgba(15,23,42,0.7)' });
      box(250, 326, Math.max(6, 690 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#4ade80' });
    }
    const words = view.pending ? ['Playing', 'card…'] : { right: ['✓ Card', 'played!'], retry: ['✗ No', 'match yet!'], missed: ['Turn', 'passed'] }[view.outcome];
    if (words) {
      box(16, 16, 174, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#f8fafc' });
      words.forEach((line, idx) => drawText(line, 103, 40 + idx * 22));
    }
  }
  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD, CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) slamT = 0.4; if (view.still) slamT = 0; render(); },
    advance(sec) { clock += sec; slamT = Math.max(0, slamT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
