(() => {
  'use strict';

  // Rowan's catapult yard at Lanternkeep: answer targets in the field, a catapult that lobs a stone at the
  // target the child picks, and a wall of 10 lanterns that light one by one with right answers.
  // It only draws what core.js and game.js hand it; it sends nothing.
  const W = 960;
  const H = 340;
  const WALL = 10;
  const FIELD = { x: 300, y: 70, w: 640, h: 236 };
  const STYLE = { inset: 34, pad: 10 };
  const ARM = { x: 226, y: 262 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', token: 'art/counter-token.svg' };

  let canvas = null;
  let ctx = null;
  const images = {};
  let targets = [];
  let laid = null;
  let clock = 0;
  let flight = 0;
  let aim = null;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, lit: 0, walls: 0, boss: 0, bossMax: 5, bossCleared: false };

  function loadArt() {
    if (typeof Image !== 'function') return;
    for (const [key, src] of Object.entries(ART)) {
      const img = new Image();
      img.src = src;
      img.addEventListener('load', () => render());
      images[key] = img;
    }
  }
  const ready = (key) => (images[key] && images[key].complete && images[key].naturalWidth > 0 ? images[key] : null);

  function box(x, y, w, h, { r, fill, stroke, line = 2 }) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }

  function text(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#fef3c7', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  function layout() {
    if (view.entry) return { boxes: [{ x: 540, y: 120, w: 180, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawYard() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 140, 1600, 560, 0, 0, W, H);
    else { ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, W, H); }
    box(150, 8, 800, 324, { r: 18, fill: view.role === 'boss' ? 'rgba(69,10,10,0.7)' : 'rgba(23,37,84,0.62)', stroke: view.role === 'bonus' ? '#facc15' : '#94a3b8', line: view.role === 'bonus' ? 5 : 3 });
  }

  function drawWall() {
    box(170, 14, 760, 48, { r: 6, fill: '#57534e', stroke: '#292524' });
    for (let x = 178; x < 920; x += 36) box(x, 6, 24, 12, { r: 2, fill: '#57534e' });
    for (let i = 0; i < WALL; i += 1) {
      const x = 330 + i * 60;
      const on = i < view.lit;
      const glow = on && !view.still ? 0.75 + Math.sin(clock * 5 + i) * 0.25 : 1;
      ctx.beginPath();
      ctx.arc(x, 38, 13, 0, Math.PI * 2);
      ctx.fillStyle = on ? `rgba(250, 204, 21, ${glow})` : '#1c1917';
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  function drawCatapult() {
    box(176, 292, 104, 18, { r: 4, fill: '#78350f', stroke: '#451a03' });
    for (const x of [190, 266]) { ctx.beginPath(); ctx.arc(x, 312, 12, 0, Math.PI * 2); ctx.fillStyle = '#292524'; ctx.fill(); }
    const swing = flight > 0 ? -0.9 : 0;
    ctx.save();
    ctx.translate(250, 290);
    ctx.rotate(-0.5 + swing);
    box(-70, -6, 74, 10, { r: 4, fill: '#a16207', stroke: '#451a03' });
    ctx.beginPath();
    ctx.arc(-70, -6, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#57534e';
    ctx.fill();
    ctx.restore();
  }

  function drawStone() {
    if (!aim || flight <= 0) return;
    const t = 1 - flight / 0.7;
    const x = ARM.x + (aim.x - ARM.x) * t;
    const y = ARM.y + (aim.y - ARM.y) * t - Math.sin(Math.PI * t) * 150;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#a8a29e';
    ctx.fill();
    ctx.strokeStyle = '#292524';
    ctx.stroke();
  }

  function drawTargets() {
    targets = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((option, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(option.id);
      const picked = option.id === view.chosen;
      box(b.x, b.y, b.w, b.h, { r: 8, fill: tried ? '#d6d3d1' : '#fef3c7', stroke: picked ? '#facc15' : '#7f1d1d', line: picked ? 5 : 3 });
      if (!laid.numbersOnly) {
        ctx.beginPath();
        ctx.arc(b.x + 17, b.y + 20, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#b91c1c';
        ctx.fill();
      }
      if (!view.entry && !laid.numbersOnly) text(String(i + 1), b.x + 17, b.y + 27, { color: '#fef3c7' });
      if (view.entry) text(b.lines[0], b.x + b.w / 2, b.y + 64, { font: laid.font, color: '#292524' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 44, colour: tried ? '#78716c' : '#292524', numberColour: '#7f1d1d' });
      targets.push({ ...b, id: option.id });
    });
  }

  function drawTower() {
    if (view.role !== 'boss' && !view.bossCleared) return;
    const left = view.bossCleared ? 0 : view.bossMax - view.boss;
    for (let i = 0; i < view.bossMax; i += 1) box(184, 248 - i * 11, 88, 9, { r: 2, fill: i < left ? '#92400e' : 'rgba(146,64,14,0.15)', stroke: i < left ? '#451a03' : null });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(300, 326, 630, 5, { r: 3, fill: 'rgba(0,0,0,0.35)' });
      box(300, 326, Math.max(6, 630 * view.deal), 5, { r: 3, fill: view.deal < 0.25 ? '#f87171' : '#facc15' });
    }
    const words = view.pending ? ['The stone', 'flies…'] : { right: ['✓ A lantern', 'lights up!'], retry: ['✗ Not that', 'one. Again!'], missed: ['That one', 'is done.'] }[view.outcome];
    if (!words) return;
    box(162, 104, 132, 54, { r: 12, fill: view.outcome === 'right' ? '#166534' : '#7f1d1d', stroke: '#fef3c7' });
    words.forEach((line, n) => text(line, 228, 126 + n * 22));
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawYard();
    drawWall();
    drawGuide();
    drawCatapult();
    drawTower();
    laid = view.finished ? null : layout();
    if (laid) drawTargets();
    drawStone();
    drawClockAndBanner();
  }

  function centreOf(id) {
    const b = targets.find((t) => t.id === id);
    return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
  }

  window.CatapultScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    WALL,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      const launch = next.pending && !view.pending && !next.still;
      view = { ...view, ...next };
      if (launch) {
        const at = centreOf(view.entry ? 'entry' : view.chosen);
        aim = at ? { x: at[0], y: at[1] } : null;
        flight = aim ? 0.7 : 0;
      }
      if (view.still) flight = 0;
      render();
    },
    advance(seconds) {
      clock += seconds;
      flight = Math.max(0, flight - seconds);
    },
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
