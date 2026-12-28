(() => {
  'use strict';

  const W = 960;
  const H = 320;
  const CAP = 8;
  const FIELD = { x: 236, y: 66, w: 702, h: 186 };
  const STYLE = { inset: 36, pad: 10 };
  const ART = {
    backdrop: 'art/backdrop.webp',
    idle: 'art/guide-idle.png',
    encourage: 'art/guide-encourage.png',
    celebrate: 'art/guide-celebrate.png',
  };
  const COLORS = ['#0284c7', '#f97316', '#16a34a', '#9333ea', '#e11d48', '#ca8a04'];

  let [canvas, ctx, laid, clock, rollT, trainX] = [null, null, null, 0, 0, 260];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', prompt: '', options: [], tried: [], chosen: null,
    typed: '', entry: false, outcome: null, finished: false, pending: false,
    stops: 0, trips: 0, boss: 0, bossMax: 2, bossCleared: false,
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
  function box(x, y, w, h, { r = 12, fill, stroke, line = 2 }) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }
  function layout() {
    if (view.entry) {
      return { boxes: [{ x: 486, y: 184, w: 200, h: 66, lines: [view.typed === '' ? '?' : view.typed] }], font: 'bold 34px system-ui, sans-serif', line: 36, pad: 8, numbersOnly: false };
    }
    const dotCount = window.GKLayout.countPromptDots(view.prompt);
    const area = dotCount > 0 ? { x: 236, y: 162, w: 702, h: 98 } : FIELD;
    return view.options.length ? window.GKLayout.fit(ctx, view.options.map((o) => o.label), area, STYLE) : { boxes: [] };
  }
  function drawRailTrack() {
    box(246, 20, 682, 34, { r: 10, fill: 'rgba(30,41,59,0.8)', stroke: '#93c5fd' });
    for (let i = 0; i < CAP; i += 1) {
      const lit = i < view.stops;
      box(264 + i * 82, 26, 62, 22, { r: 6, fill: lit ? '#facc15' : '#475569', stroke: '#f8fafc', line: 2 });
    }
    const targetX = 276 + Math.min(view.stops, CAP - 1) * 82;
    const dx = targetX - trainX;
    trainX = view.still || Math.abs(dx) < 2 ? targetX : trainX + dx * 0.14;
    box(236, 276, 702, 32, { r: 10, fill: 'rgba(15,23,42,0.86)', stroke: '#38bdf8' });
    drawText(`Station stops: ${view.stops} / ${CAP}  ·  Story trips: ${view.trips}`, 587, 298, { color: '#e0f2fe' });
    box(256, 262, 662, 5, { r: 3, fill: 'rgba(147,197,253,0.45)' });
    box(trainX - 22, 250, 44, 18, { r: 5, fill: '#f97316', stroke: '#fef3c7', line: 2 });
    if (rollT > 0 && !view.still) {
      ctx.beginPath(); ctx.arc(trainX + 16, 244 - rollT * 16, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(248,250,252,0.85)'; ctx.fill();
    }
  }
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(49, 46, 129, 0.45)' : 'rgba(15, 23, 42, 0.36)';
    ctx.fillRect(0, 0, W, H);
    drawRailTrack();

    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    const gBob = view.still ? 0 : (view.outcome === 'right' ? Math.abs(Math.sin(clock * 6)) * -10 : Math.sin(clock * 2.2) * 3);
    if (guide) ctx.drawImage(guide, 18, 152 + gBob, 152, 152);
    if (view.role === 'boss' && !view.bossCleared) {
      box(24, 86, 176, 56, { r: 12, fill: '#312e81', stroke: '#fde047', line: 3 });
      drawText(`Tickets left: ${Math.max(0, view.bossMax - view.boss)}`, 112, 121, { font: 'bold 19px system-ui, sans-serif', color: '#fde047' });
    }

    const dotCount = window.GKLayout.countPromptDots(view.prompt);
    if (dotCount > 0 && !view.finished) {
      const frameArea = view.entry ? { x: 236, y: 66, w: 702, h: 108 } : { x: 236, y: 64, w: 702, h: 92 };
      window.GKLayout.drawTenFrames(ctx, dotCount, frameArea, { fill: '#38bdf8', stroke: '#0f172a' });
    }

    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const tint = COLORS[i % COLORS.length];
        box(b.x, b.y, b.w, b.h, { r: 14, fill: tried ? '#e2e8f0' : '#ffffff', stroke: picked ? '#facc15' : tint, line: picked ? 5 : 4 });
        if (!view.entry && !laid.numbersOnly) {
          box(b.x + 8, b.y + 8, 28, 28, { r: 14, fill: tint });
          drawText(String(i + 1), b.x + 22, b.y + 28);
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + 44, { font: laid.font, color: '#0f172a' });
        else window.GKLayout.label(ctx, laid, b, i, { left: b.x + 44, colour: tried ? '#64748b' : '#0f172a', numberColour: tint });
        targets.push({ ...b, id: opt.id });
      });
    }
    const words = view.pending ? ['Train', 'rolling…'] : { right: ['★ Next', 'stop!'], retry: ['Try', 'again!'], missed: ['Good', 'try!'] }[view.outcome];
    if (words) {
      box(16, 16, 184, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#92400e', stroke: '#e0f2fe' });
      words.forEach((line, idx) => drawText(line, 108, 40 + idx * 22));
    }
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.GKLayout.fit(ctx, labels, FIELD, STYLE) : null),
    CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) rollT = 0.6; if (view.still) rollT = 0; render(); },
    advance(sec) { clock += sec; rollT = Math.max(0, rollT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
