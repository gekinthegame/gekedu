(() => {
  'use strict';

  // Beeper's Sprocket Lab gate: a board of gears that swaps and clears a row of three for every right
  // answer, and a shield of 8 panels that each clear fortifies. It only draws what core.js and game.js
  // hand it; it sends nothing.
  const W = 960;
  const H = 340;
  const PANELS = 8;
  const COLS = 6;
  const ROWS = 5;
  const CELL = 28;
  const BOARD = { x: 176, y: 84 };
  const FIELD = { x: 362, y: 62, w: 578, h: 268 };
  const STYLE = { inset: 34, pad: 8, gap: 8 };
  const COLOURS = ['#f97316', '#22c55e', '#3b82f6', '#eab308', '#a855f7'];
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', token: 'art/counter-token.svg' };

  let canvas = null;
  let ctx = null;
  const images = {};
  let answers = [];
  let laid = null;
  let clock = 0;
  let flash = 0;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, panels: 0, shields: 0, cleared: 0, boss: 0, bossMax: 5, bossCleared: false };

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

  function text(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#ecfeff', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  // The gear in a cell after `cleared` clears: the same every time for the same count.
  const gearAt = (c, r, cleared) => (c * 7 + r * 3 + cleared * 5 + ((c + cleared) % 3) * r) % COLOURS.length;
  const clearedRow = (cleared) => cleared % ROWS;
  const clearedFrom = (cleared) => (cleared * 2) % (COLS - 2);

  function layout() {
    if (view.entry) return { boxes: [{ x: 590, y: 120, w: 180, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawLab() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 140, 1600, 560, 0, 0, W, H);
    else { ctx.fillStyle = '#0e7490'; ctx.fillRect(0, 0, W, H); }
    box(150, 8, 800, 324, { r: 18, fill: view.role === 'boss' ? 'rgba(76,5,25,0.72)' : 'rgba(8,51,68,0.7)', stroke: view.role === 'bonus' ? '#facc15' : '#67e8f9', line: view.role === 'bonus' ? 5 : 3 });
  }

  function drawShield() {
    for (let i = 0; i < PANELS; i += 1) {
      const on = i < view.panels;
      box(362 + i * 72, 14, 64, 34, { r: 8, fill: on ? '#22d3ee' : 'rgba(255,255,255,0.08)', stroke: on ? '#ecfeff' : 'rgba(236,254,255,0.4)' });
      if (on) text('▣', 394 + i * 72, 37, { font: 'bold 18px system-ui, sans-serif', color: '#083344' });
    }
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  function drawBoard() {
    const row = clearedRow(view.cleared);
    const from = clearedFrom(view.cleared);
    const showFlash = flash > 0 && view.cleared > 0;
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const x = BOARD.x + c * CELL + CELL / 2;
        const y = BOARD.y + r * CELL + CELL / 2;
        const matched = showFlash && r === clearedRow(view.cleared - 1) && c >= clearedFrom(view.cleared - 1) && c < clearedFrom(view.cleared - 1) + 3;
        ctx.beginPath();
        for (let k = 0; k < 16; k += 1) {
          const a = (Math.PI / 8) * k + (view.still ? 0 : clock * 0.6);
          const rad = k % 2 ? 9 : 12;
          if (k === 0) ctx.moveTo(x + rad * Math.cos(a), y + rad * Math.sin(a)); else ctx.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a));
        }
        ctx.closePath();
        ctx.fillStyle = matched ? '#ecfeff' : COLOURS[gearAt(c, r, view.cleared)];
        ctx.fill();
        ctx.strokeStyle = r === row && c >= from && c < from + 3 && !view.still ? 'rgba(236,254,255,0.55)' : '#083344';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function drawDrone() {
    if (view.role !== 'boss' && !view.bossCleared) return;
    const left = view.bossCleared ? 0 : view.bossMax - view.boss;
    const hover = view.still ? 0 : Math.sin(clock * 4) * 4;
    ctx.beginPath();
    ctx.ellipse(260, 256 + hover, 46, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = left ? '#be123c' : 'rgba(190,18,60,0.2)';
    ctx.fill();
    for (let i = 0; i < view.bossMax; i += 1) box(222 + i * 16, 251 + hover, 10, 10, { r: 2, fill: i < left ? '#fde68a' : 'rgba(253,230,138,0.2)' });
  }

  function drawAnswers() {
    answers = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((option, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(option.id);
      const picked = option.id === view.chosen;
      box(b.x, b.y, b.w, b.h, { r: 12, fill: tried ? '#d6d3d1' : '#ecfeff', stroke: picked ? '#facc15' : '#0e7490', line: picked ? 5 : 3 });
      if (!laid.numbersOnly) box(b.x + 6, b.y + 8, 22, 22, { r: 11, fill: '#0e7490' });
      if (!view.entry && !laid.numbersOnly) text(String(i + 1), b.x + 17, b.y + 26);
      if (view.entry) text(b.lines[0], b.x + b.w / 2, b.y + 64, { font: laid.font, color: '#083344' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#78716c' : '#083344', numberColour: '#0e7490' });
      answers.push({ ...b, id: option.id });
    });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(362, 54, 576, 5, { r: 3, fill: 'rgba(0,0,0,0.35)' });
      box(362, 54, Math.max(6, 576 * view.deal), 5, { r: 3, fill: view.deal < 0.25 ? '#f87171' : '#22d3ee' });
    }
    const words = view.pending ? ['Beeper', 'checks…'] : { right: ['✓ Gears match!', 'A panel is up.'], retry: ['✗ Not that one.', 'Try again.'], missed: ['That one', 'is done.'] }[view.outcome];
    if (!words) return;
    box(162, 276, 190, 48, { r: 12, fill: view.outcome === 'right' ? '#166534' : '#7f1d1d', stroke: '#ecfeff' });
    words.forEach((line, n) => text(line, 257, 297 + n * 21));
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawLab();
    drawShield();
    drawGuide();
    drawBoard();
    drawDrone();
    laid = view.finished ? null : layout();
    if (laid) drawAnswers();
    drawClockAndBanner();
  }

  window.FortifyScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    PANELS,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      if (next.cleared > view.cleared && !next.still) flash = 0.6;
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
