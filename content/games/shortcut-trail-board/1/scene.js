(() => {
  'use strict';

  // Samuel's town trail: 24 spaces from the harbor to the town hall, walked one leg per right answer. Three
  // legs end on a golden bridge that skips ahead. It only draws what core.js and game.js hand it; it sends nothing.
  const W = 960;
  const H = 340;
  const COLS = 6;
  const ROWS = 4;
  const CELL = 36;
  const HALF = 15;
  const BOARD = { x: 160, y: 84 };
  const FIELD = { x: 390, y: 62, w: 550, h: 268 };
  const STYLE = { inset: 34, pad: 8, gap: 8 };
  // Each leg ends on space `to`; a bridge leg then skips to space `bridge`.
  const LEGS = [{ to: 2 }, { to: 3 }, { to: 4, bridge: 9 }, { to: 10, bridge: 15 }, { to: 17 }, { to: 18, bridge: 22 }, { to: 23 }, { to: 24 }];
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', token: 'art/counter-token.svg' };

  let canvas = null;
  let ctx = null;
  const images = {};
  let answers = [];
  let laid = null;
  let clock = 0;
  let flash = 0;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, legs: 0, trips: 0, walked: 0, boss: 0, bossMax: 5, bossCleared: false };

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

  function text(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#f8fafc', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  const spaceAfter = (legs) => (legs > 0 ? LEGS[legs - 1].bridge ?? LEGS[legs - 1].to : 1);

  // Spaces snake up the board from the harbor (bottom left) to the town hall.
  function centre(space) {
    const i = space - 1;
    const r = Math.floor(i / COLS);
    const c = r % 2 === 0 ? i % COLS : COLS - 1 - (i % COLS);
    return [BOARD.x + c * CELL + CELL / 2, BOARD.y + (ROWS - 1 - r) * CELL + CELL / 2];
  }

  function layout() {
    if (view.entry) return { boxes: [{ x: 590, y: 120, w: 180, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawTown() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 140, 1600, 560, 0, 0, W, H);
    else { ctx.fillStyle = '#1e40af'; ctx.fillRect(0, 0, W, H); }
    box(150, 8, 800, 324, { r: 18, fill: view.role === 'boss' ? 'rgba(30,27,75,0.74)' : 'rgba(15,23,42,0.68)', stroke: view.role === 'bonus' ? '#facc15' : '#d97706', line: view.role === 'bonus' ? 5 : 3 });
  }

  // One box per leg, showing the space it ends on. A bridge leg also has a small arch over its number, so the
  // bridge is not shown by colour alone.
  function drawLegs() {
    LEGS.forEach((leg, i) => {
      const on = i < view.legs;
      const x = 390 + i * 69;
      box(x, 10, 62, 40, { r: 8, fill: on ? '#d97706' : 'rgba(255,255,255,0.08)', stroke: on ? '#fde68a' : 'rgba(248,250,252,0.4)' });
      if (leg.bridge) {
        ctx.beginPath();
        ctx.arc(x + 31, 36, 18, Math.PI * 1.2, Math.PI * 1.8);
        ctx.strokeStyle = on ? '#78350f' : '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      text(String(leg.bridge ?? leg.to), x + 31, 43, { color: on ? '#0f172a' : '#e2e8f0' });
    });
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  // A bridge runs through the gaps between spaces, so it never covers a number: up the gap on the right of a
  // column, or across the gap between two rows.
  function bridgePath(leg) {
    const [x1, y1] = centre(leg.to);
    const [x2, y2] = centre(leg.bridge);
    if (x1 === x2) return [x1 + HALF, y1, x1 + HALF + CELL / 2, (y1 + y2) / 2, x2 + HALF, y2];
    return [x1, y1 - HALF, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2 + HALF];
  }

  function drawBridges() {
    for (const leg of LEGS.filter((l) => l.bridge)) {
      const [x1, y1, cx, cy, x2, y2] = bridgePath(leg);
      const lit = flash > 0 && spaceAfter(view.legs) === leg.bridge;
      for (const [colour, width] of [['#78350f', 7], [lit ? '#fef9c3' : '#facc15', 4]]) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  }

  function drawBoard() {
    for (let space = 1; space <= COLS * ROWS; space += 1) {
      const [x, y] = centre(space);
      const end = space === 1 || space === COLS * ROWS;
      box(x - HALF, y - HALF, HALF * 2, HALF * 2, { r: 6, fill: end ? '#fde68a' : '#f8fafc', stroke: LEGS.some((l) => l.to === space && l.bridge) ? '#d97706' : '#1e3a8a', line: 2 });
      text(String(space), x, y + 6, { color: '#0f172a' });
    }
    drawBridges();
    const [x, y] = centre(spaceAfter(view.legs));
    const hop = view.still ? 0 : Math.abs(Math.sin(clock * 4)) * 4;
    const token = ready('token');
    if (token) ctx.drawImage(token, x - 14, y - 16 - hop, 28, 28);
    else box(x - 11, y - 13 - hop, 22, 22, { r: 11, fill: '#b45309', stroke: '#f8fafc' });
    const label = { color: '#fde68a', align: 'left' };
    text('Harbor', BOARD.x, BOARD.y + ROWS * CELL + 18, label);
    text('Town hall', BOARD.x, BOARD.y - 6, label);
  }

  function drawRiver() {
    if (view.role !== 'boss' && !view.bossCleared) return;
    const set = view.bossCleared ? view.bossMax : view.boss;
    const ripple = view.still ? 0 : Math.sin(clock * 3) * 2;
    box(160, 252 + ripple, 216, 28, { r: 10, fill: '#1d4ed8', stroke: '#93c5fd' });
    for (let i = 0; i < view.bossMax; i += 1) box(222 + i * 30, 258 + ripple, 24, 16, { r: 8, fill: i < set ? '#a8a29e' : 'rgba(168,162,158,0.25)' });
    text(set < view.bossMax ? `${set}/${view.bossMax}` : '✓', 191, 272 + ripple);
  }

  function drawAnswers() {
    answers = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((option, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(option.id);
      const picked = option.id === view.chosen;
      box(b.x, b.y, b.w, b.h, { r: 12, fill: tried ? '#d6d3d1' : '#f8fafc', stroke: picked ? '#facc15' : '#1e3a8a', line: picked ? 5 : 3 });
      if (!laid.numbersOnly) box(b.x + 6, b.y + 8, 22, 22, { r: 11, fill: '#1e3a8a' });
      if (!view.entry && !laid.numbersOnly) text(String(i + 1), b.x + 17, b.y + 26);
      if (view.entry) text(b.lines[0], b.x + b.w / 2, b.y + 64, { font: laid.font, color: '#0f172a' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#78716c' : '#0f172a', numberColour: '#1e3a8a' });
      answers.push({ ...b, id: option.id });
    });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(390, 54, 550, 5, { r: 3, fill: 'rgba(0,0,0,0.35)' });
      box(390, 54, Math.max(6, 550 * view.deal), 5, { r: 3, fill: view.deal < 0.25 ? '#f87171' : '#fbbf24' });
    }
    const words = view.pending ? ['Samuel', 'checks…'] : { right: ['✓ Right!', 'Samuel walks on.'], retry: ['✗ Not that one.', 'Try again.'], missed: ['That one', 'is done.'] }[view.outcome];
    if (!words) return;
    box(162, 276, 190, 48, { r: 12, fill: view.outcome === 'right' ? '#166534' : '#7f1d1d', stroke: '#f8fafc' });
    words.forEach((line, n) => text(line, 257, 297 + n * 21));
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawTown();
    drawLegs();
    drawGuide();
    drawBoard();
    drawRiver();
    laid = view.finished ? null : layout();
    if (laid) drawAnswers();
    drawClockAndBanner();
  }

  window.TrailScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    LEGS,
    spaceAfter,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      if (next.walked > view.walked && !next.still) flash = 0.6;
      view = { ...view, ...next };
      if (view.still) flash = 0;
      render();
    },
    advance(seconds) {
      clock += seconds;
      flash = Math.max(0, flash - seconds);
    },
    centreOf(id) {
      const b = answers.find((a) => a.id === id);
      return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
    },
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = answers.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
