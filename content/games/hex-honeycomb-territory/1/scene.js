(() => {
  'use strict';

  // Bramble's honeycomb: answer hexes on the right, and a grove of small hexes on the left that grows by one
  // cell for every right answer. It only draws what core.js and game.js hand it; it sends nothing. The counts
  // are in words under the scene, so the canvas draws no small captions.
  const W = 960;
  const H = 340;
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', token: 'art/counter-token.svg' };
  const COLS = 8;
  const ROWS = 6;
  const SMALL = 15;
  const FIELD = { x: 424, y: 16, w: 516, h: 296 };
  const STYLE = { inset: 34, pad: 10, maxWidth: 250 };

  let canvas = null;
  let ctx = null;
  const images = {};
  let tileBoxes = [];
  let laid = null;
  let clock = 0;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, claimed: 0, groves: 0, boss: 0, bossMax: 5, fresh: -1, bossCleared: false };

  // The grove fills from its middle outwards: cells in order of distance from the centre cell.
  const CELLS = [];
  for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) CELLS.push({ x: 196 + c * SMALL * 1.75, y: 52 + r * SMALL * 2.02 + (c % 2) * SMALL * 1.01 });
  const centre = CELLS[Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2)];
  const ORDER = CELLS.map((cell, i) => i).sort((a, b) => Math.hypot(CELLS[a].x - centre.x, CELLS[a].y - centre.y) - Math.hypot(CELLS[b].x - centre.x, CELLS[b].y - centre.y));
  const RIVAL = ORDER.slice(-5);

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

  function hexPath(cx, cy, r) {
    ctx.beginPath();
    for (let k = 0; k < 6; k += 1) {
      const a = (Math.PI / 3) * k;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function paint({ fill, stroke, line = 2 }) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }

  function text(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#f5f3ff', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  // An answer tile: a box with pointed ends, like a stretched hex.
  function tilePath(x, y, w, h) {
    const tip = Math.min(18, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + tip, y);
    ctx.lineTo(x + w - tip, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w - tip, y + h);
    ctx.lineTo(x + tip, y + h);
    ctx.lineTo(x, y + h / 2);
    ctx.closePath();
  }

  function layout() {
    if (view.entry) return { boxes: [{ x: 590, y: 110, w: 190, h: 100, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawBackdrop() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 150, 1600, 500, 0, 0, W, H);
    else { ctx.fillStyle = '#6d28d9'; ctx.fillRect(0, 0, W, H); }
    ctx.beginPath();
    ctx.roundRect(150, 8, 800, 324, 18);
    paint({ fill: view.role === 'boss' ? 'rgba(76,5,25,0.78)' : 'rgba(46,16,101,0.72)', stroke: view.role === 'bonus' ? '#f59e0b' : '#a78bfa', line: view.role === 'bonus' ? 5 : 3 });
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  function drawGrove() {
    const owned = new Set(ORDER.slice(0, view.claimed));
    const rivals = view.role === 'boss' && !view.bossCleared ? new Set(RIVAL.slice(view.boss)) : new Set();
    CELLS.forEach((cell, i) => {
      hexPath(cell.x, cell.y, SMALL);
      const fill = rivals.has(i) ? '#be123c' : owned.has(i) ? '#f59e0b' : 'rgba(237,233,254,0.18)';
      paint({ fill, stroke: 'rgba(237,233,254,0.55)', line: 1.5 });
    });
    if (view.fresh >= 0 && !view.still) {
      const cell = CELLS[ORDER[view.fresh]];
      hexPath(cell.x, cell.y, SMALL + 4 + Math.sin(clock * 8) * 3);
      paint({ stroke: '#fde68a', line: 3 });
    }
    const star = ready('token');
    if (star) ctx.drawImage(star, centre.x - 10, centre.y - 10, 20, 20);
  }

  function drawTiles() {
    tileBoxes = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((option, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(option.id);
      const picked = option.id === view.chosen;
      tilePath(b.x, b.y, b.w, b.h);
      paint({ fill: tried ? '#d6d3d1' : '#fef3c7', stroke: picked ? '#f59e0b' : '#7c3aed', line: picked ? 5 : 3 });
      if (!view.entry && !laid.numbersOnly) text(String(i + 1), b.x + 24, b.y + 27, { color: '#6d28d9' });
      if (view.entry) text(b.lines[0], b.x + b.w / 2, b.y + 64, { font: laid.font, color: '#2e1065' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 44, colour: tried ? '#78716c' : '#2e1065', numberColour: '#6d28d9' });
      tileBoxes.push({ ...b, id: option.id });
    });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      ctx.beginPath();
      ctx.roundRect(170, 326, 760, 5, 3);
      paint({ fill: 'rgba(0,0,0,0.35)' });
      ctx.beginPath();
      ctx.roundRect(170, 326, Math.max(6, 760 * view.deal), 5, 3);
      paint({ fill: view.deal < 0.25 ? '#f87171' : '#f59e0b' });
    }
    const words = view.pending ? 'Bramble checks…' : { right: '✓ A new grove hex!', retry: '✗ Not that hex. Again!', missed: 'That one is done.' }[view.outcome];
    if (!words) return;
    ctx.beginPath();
    ctx.roundRect(158, 12, 260, 28, 13);
    paint({ fill: view.outcome === 'right' ? '#166534' : '#4c1d95', stroke: '#f5f3ff' });
    text(words, 288, 32);
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBackdrop();
    drawGuide();
    drawGrove();
    laid = view.finished ? null : layout();
    if (laid) drawTiles();
    drawClockAndBanner();
  }

  window.HexScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CELLS: CELLS.length,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      view = { ...view, ...next };
      render();
    },
    advance(seconds) {
      clock += seconds;
    },
    centreOf(id) {
      const b = tileBoxes.find((t) => t.id === id);
      return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
    },
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = tileBoxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
