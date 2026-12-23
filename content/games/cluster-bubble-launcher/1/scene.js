(() => {
  'use strict';

  // Cluster Bubble Launcher (#2): Giggle Grove bubble canopy with rising iridescent clusters,
  // launcher arc, pop bursts, and Giant Sneeze-Bubble boss.
  const W = 960;
  const H = 340;
  const CAP = 10;
  const FIELD = { x: 250, y: 66, w: 690, h: 206 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png' };
  const COLORS = ['#38bdf8', '#f472b6', '#4ade80', '#facc15', '#c084fc', '#fb923c'];

  let [canvas, ctx, laid, clock, popT, aim] = [null, null, null, 0, 0, null];
  const images = {};
  let targets = [];
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, pops: 0, clusters: 0, boss: 0, bossMax: 2, bossCleared: false };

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
  const drawText = (s, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#f8fafc', align = 'center' } = {}) => {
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
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = '#3b0764'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(88, 28, 135, 0.56)' : 'rgba(30, 27, 75, 0.45)';
    ctx.fillRect(0, 0, W, H);
    // Overhead popped-bubble meter
    for (let i = 0; i < CAP; i += 1) {
      const cx = 290 + i * 62;
      const g = ctx.createRadialGradient(cx - 4, 28, 2, cx, 32, 14);
      g.addColorStop(0, i < view.pops ? '#fef08a' : '#475569');
      g.addColorStop(1, i < view.pops ? '#ec4899' : '#1e293b');
      ctx.beginPath(); ctx.arc(cx, 32, 13, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.stroke();
    }
    const pose = view.bossCleared || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const guide = ready(pose) || ready('idle');
    if (guide) ctx.drawImage(guide, 14, 178 + (view.still ? 0 : Math.sin(clock * 3.1) * 4), 146, 146);
    // Bubble launcher nozzle
    box(540, 294, 108, 30, { r: 14, fill: '#9333ea', stroke: '#f0abfc', line: 3 });
    if (view.role === 'boss' && !view.bossCleared) {
      const left = Math.max(0, view.bossMax - view.boss);
      const r = 22 + left * 9;
      ctx.beginPath(); ctx.arc(118, 112, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.55)'; ctx.fill();
      ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3; ctx.stroke();
    }
    targets = [];
    laid = view.finished ? null : layout();
    if (laid) {
      const items = view.entry ? [{ id: 'entry' }] : view.options;
      items.forEach((opt, i) => {
        const b = laid.boxes[i];
        const tried = view.tried.includes(opt.id);
        const picked = opt.id === view.chosen;
        const bob = view.still ? 0 : Math.sin(clock * 2.5 + i * 1.3) * 4;
        const rim = COLORS[i % COLORS.length];
        box(b.x, b.y + bob, b.w, b.h, { r: Math.min(24, b.h / 2), fill: tried ? 'rgba(51,65,85,0.8)' : 'rgba(15,23,42,0.84)', stroke: picked ? '#fde047' : rim, line: picked ? 5 : 3 });
        if (!view.entry && !laid.numbersOnly) {
          ctx.beginPath(); ctx.arc(b.x + 19, b.y + bob + 21, 12, 0, Math.PI * 2); ctx.fillStyle = rim; ctx.fill();
          drawText(String(i + 1), b.x + 19, b.y + bob + 28, { color: '#0f172a' });
        }
        if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + bob + 62, { font: laid.font, color: '#fef08a' });
        else window.L5Layout.label(ctx, laid, { ...b, y: b.y + bob }, i, { left: b.x + 42, colour: tried ? '#94a3b8' : '#f8fafc', numberColour: rim });
        targets.push({ ...b, id: opt.id });
      });
    }
    if (aim && popT > 0) {
      const t = 1 - popT / 0.55;
      ctx.beginPath(); ctx.arc(594 + (aim[0] - 594) * t, 294 + (aim[1] - 294) * t, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a'; ctx.fill(); ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 3; ctx.stroke();
    }
    if (view.deal !== null) {
      box(250, 326, 690, 6, { r: 3, fill: 'rgba(15,23,42,0.7)' });
      box(250, 326, Math.max(6, 690 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#f472b6' });
    }
    const words = view.pending ? ['Launching', 'bubble…'] : { right: ['✓ Cluster', 'popped!'], retry: ['✗ Try a', 'new match!'], missed: ['Bubble', 'drifted'] }[view.outcome];
    if (words) {
      box(16, 16, 174, 58, { r: 12, fill: view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d', stroke: '#f8fafc' });
      words.forEach((line, idx) => drawText(line, 103, 40 + idx * 22));
    }
  }
  const centreOf = (id) => { const b = targets.find((t) => t.id === id); return b ? [b.x + b.w / 2, b.y + b.h / 2] : null; };
  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD, CAP,
    attach(el) { canvas = el; ctx = el && el.getContext ? el.getContext('2d') : null; if (ctx && !Object.keys(images).length) loadArt(); render(); },
    update(next) {
      const fire = next.pending && !view.pending && !next.still;
      view = { ...view, ...next };
      if (fire) { aim = centreOf(view.entry ? 'entry' : view.chosen); popT = aim ? 0.55 : 0; }
      if (view.still) popT = 0;
      render();
    },
    advance(sec) { clock += sec; popT = Math.max(0, popT - sec); },
    hitTest(cx, cy) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = ((cx - r.left) / r.width) * W; const y = ((cy - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
