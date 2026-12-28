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
  const COLORS = ['#16a34a', '#ea580c', '#0284c7', '#ca8a04', '#9333ea', '#e11d48'];

  let [canvas, ctx, laid, clock, hopT, hopperX] = [null, null, null, 0, 0, 260];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', prompt: '', options: [], tried: [], chosen: null,
    typed: '', entry: false, outcome: null, finished: false, pending: false,
    sprouts: 0, beds: 0, boss: 0, bossMax: 2, bossCleared: false,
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
  function drawGardenTrack() {
    for (let i = 0; i < CAP; i += 1) {
      const sx = 280 + i * 82;
      const lit = i < view.sprouts;
      const bob = lit && !view.still ? Math.sin(clock * 2.5 + i * 0.6) * 2 : 0;
      ctx.beginPath(); ctx.arc(sx, 36 + bob, 18, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#facc15' : 'rgba(15,23,42,0.5)'; ctx.fill();
      ctx.strokeStyle = lit ? '#15803d' : '#e2e8f0'; ctx.lineWidth = 3; ctx.stroke();
      drawText(lit ? '✿' : '•', sx, 43 + bob, { font: 'bold 20px system-ui, sans-serif', color: lit ? '#14532d' : '#cbd5e1' });
    }
    const targetX = 280 + Math.min(view.sprouts, CAP - 1) * 82;
    const dx = targetX - hopperX;
    hopperX = view.still || Math.abs(dx) < 2 ? targetX : hopperX + dx * 0.16;
    const hopY = hopT > 0 && !view.still ? Math.sin(hopT * Math.PI * 2.5) * 18 : 0;
    box(236, 276, 702, 32, { r: 10, fill: 'rgba(20,83,45,0.82)', stroke: '#86efac' });
    drawText(`Seeds bloomed: ${view.sprouts} / ${CAP}  ·  Garden beds: ${view.beds}`, 587, 298, { color: '#fef9c3' });
    box(256, 260, 662, 6, { r: 3, fill: 'rgba(134,239,172,0.4)' });
    ctx.beginPath(); ctx.arc(hopperX, 262 - hopY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a'; ctx.fill();
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#166534'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(67, 20, 7, 0.42)' : 'rgba(20, 83, 45, 0.34)';
    ctx.fillRect(0, 0, W, H);
    drawGardenTrack();

    const guide = ready(view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle') || ready('idle');
    const gBob = view.still ? 0 : (view.outcome === 'right' ? Math.abs(Math.sin(clock * 6)) * -10 : Math.sin(clock * 2.2) * 3);
    if (guide) ctx.drawImage(guide, 18, 152 + gBob, 152, 152);
    if (view.role === 'boss' && !view.bossCleared) {
      box(24, 86, 176, 56, { r: 12, fill: '#7c2d12', stroke: '#fde047', line: 3 });
      drawText(`Water left: ${Math.max(0, view.bossMax - view.boss)}`, 112, 121, { font: 'bold 19px system-ui, sans-serif', color: '#fde047' });
    }

    const dotCount = window.GKLayout.countPromptDots(view.prompt);
    if (dotCount > 0 && !view.finished) {
      const frameArea = view.entry ? { x: 236, y: 66, w: 702, h: 108 } : { x: 236, y: 64, w: 702, h: 92 };
      window.GKLayout.drawTenFrames(ctx, dotCount, frameArea, { fill: '#f59e0b', stroke: '#14532d' });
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
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + 44, { font: laid.font, color: '#14532d' });
        else window.GKLayout.label(ctx, laid, b, i, { left: b.x + 44, colour: tried ? '#64748b' : '#0f172a', numberColour: tint });
        targets.push({ ...b, id: opt.id });
      });
    }
    const words = view.pending ? ['Hopping', 'over…'] : { right: ['✿ Seed', 'bloomed!'], retry: ['Try', 'again!'], missed: ['Good', 'try!'] }[view.outcome];
    if (words) {
      box(16, 16, 184, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#92400e', stroke: '#fef9c3' });
      words.forEach((line, idx) => drawText(line, 108, 40 + idx * 22));
    }
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.GKLayout.fit(ctx, labels, FIELD, STYLE) : null),
    CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) { const go = next.pending && !view.pending && !next.still; view = { ...view, ...next }; if (go) hopT = 0.5; if (view.still) hopT = 0; render(); },
    advance(sec) { clock += sec; hopT = Math.max(0, hopT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
