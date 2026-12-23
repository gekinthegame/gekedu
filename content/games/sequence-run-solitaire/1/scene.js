(() => {
  'use strict';

  // Sunny's card table: the trail run along the top, the answer cards in the hand below. Labels are laid
  // out whole at 18 px by layout.js. The counts are in words under the scene, so no small captions are drawn.
  // It only draws what core.js and game.js hand it; it sends nothing.
  const W = 960;
  const H = 340;
  const RUN = 8;
  const HAND = { x: 170, y: 122, w: 770, h: 190 };
  const STYLE = { inset: 26 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', star: 'art/counter-token.svg' };
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8'];
  const ROLE_TABLE = { tutorial: '#14532d', main: '#166534', bonus: '#3f6212', boss: '#7f1d1d' };

  let canvas = null;
  let ctx = null;
  const images = {};
  let cardBoxes = [];
  let clock = 0;
  let flight = 0;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, run: 0, runs: 0, boss: 0, bossMax: 5, bossCleared: false };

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

  function drawTable() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 60, 1600, 900 - 180, 0, 0, W, H);
    else { ctx.fillStyle = '#7c2d12'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(0, 0, W, H);
    box(150, 8, 800, 324, { r: 18, fill: ROLE_TABLE[view.role] || ROLE_TABLE.main, stroke: view.role === 'bonus' ? '#facc15' : '#78350f', line: view.role === 'bonus' ? 5 : 6 });
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = 170; x < 940; x += 22) ctx.fillRect(x, 12, 1, 316);
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  function drawCardFace(x, y, rank, glow) {
    box(x, y, 54, 74, { r: 8, fill: '#fffbeb', stroke: glow ? '#facc15' : '#a16207', line: glow ? 4 : 2 });
    text(rank, x + 6, y + 20, { color: '#9a3412', align: 'left' });
    const star = ready('star');
    if (star) ctx.drawImage(star, x + 13, y + 26, 28, 28);
  }

  function drawCardBack(x, y, color) {
    box(x, y, 54, 74, { r: 8, fill: color, stroke: '#fef3c7', line: 2 });
    ctx.strokeStyle = 'rgba(254,243,199,0.5)';
    ctx.lineWidth = 1;
    for (let i = 8; i < 54; i += 8) { ctx.beginPath(); ctx.moveTo(x + i, y + 4); ctx.lineTo(x + i, y + 70); ctx.stroke(); }
  }

  function drawRun() {
    const flying = flight > 0 && view.run > 0;
    for (let i = 0; i < RUN; i += 1) {
      const x = 178 + i * 62;
      if (i < view.run && !(flying && i === view.run - 1)) drawCardFace(x, 18, RANKS[i], i === view.run - 1 && view.outcome === 'right');
      else box(x, 18, 54, 74, { r: 8, fill: 'rgba(0,0,0,0.22)', stroke: 'rgba(254,243,199,0.45)' });
    }
    if (flying) {
      const t = 1 - flight / 0.6;
      drawCardFace(500 + (178 + (view.run - 1) * 62 - 500) * t, 200 + (18 - 200) * t, RANKS[view.run - 1], true);
    }
  }

  function drawSide() {
    if (view.role !== 'boss' && !view.bossCleared) {
      for (let i = 0; i < Math.min(view.runs, 6); i += 1) drawCardBack(800 + i * 8, 18, '#b45309');
      return;
    }
    const left = view.bossCleared ? 0 : view.bossMax - view.boss;
    for (let i = 0; i < left; i += 1) drawCardBack(720 + i * 12, 18, '#991b1b');
  }

  function drawHand() {
    cardBoxes = [];
    if (view.entry) {
      box(470, 150, 150, 132, { r: 10, fill: '#fffbeb', stroke: '#facc15', line: 4 });
      text('Your card', 545, 176, { font: '18px system-ui, sans-serif', color: '#7c2d12' });
      text(view.typed || '?', 545, 240, { font: 'bold 44px system-ui, sans-serif', color: '#7c2d12' });
      return;
    }
    if (!view.options.length) return;
    const laid = window.L5Layout.fit(ctx, view.options.map((o) => o.label), HAND, STYLE);
    view.options.forEach((option, i) => {
      const b = laid.boxes[i];
      const picked = option.id === view.chosen;
      const tried = view.tried.includes(option.id);
      const lift = picked && !view.still ? 4 : 0;
      box(b.x, b.y - lift, b.w, b.h, { r: 10, fill: tried ? '#e7e5e4' : '#fffbeb', stroke: picked ? '#facc15' : '#a16207', line: picked ? 4 : 2 });
      if (!laid.numbersOnly) text(String(i + 1), b.x + 13, b.y - lift + 24, { color: '#9a3412' });
      window.L5Layout.label(ctx, laid, { ...b, y: b.y - lift }, i, { left: b.x + 34, colour: tried ? '#78716c' : '#1c1917', numberColour: '#9a3412' });
      cardBoxes.push({ ...b, id: option.id });
    });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(170, 318, 760, 8, { r: 4, fill: 'rgba(0,0,0,0.35)' });
      box(170, 318, Math.max(6, 760 * view.deal), 8, { r: 4, fill: view.deal < 0.25 ? '#f87171' : '#fbbf24' });
    }
    const words = view.pending ? 'Card played…' : { right: '✓ Card fits the run!', retry: '✗ Not that card. Try again.', missed: 'That deal is done.' }[view.outcome];
    if (!words) return;
    box(410, 94, 320, 26, { r: 12, fill: view.outcome === 'right' ? '#166534' : '#7c2d12', stroke: '#fef3c7' });
    text(words, 570, 113);
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawTable();
    drawGuide();
    drawRun();
    drawSide();
    if (!view.finished) drawHand();
    drawClockAndBanner();
  }

  window.SolitaireScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, HAND, STYLE) : null),
    AREA: HAND,
    RUN,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      if (next.run > view.run && !next.still) flight = 0.6;
      view = { ...view, ...next };
      if (view.still) flight = 0;
      render();
    },
    advance(seconds) {
      clock += seconds;
      flight = Math.max(0, flight - seconds);
    },
    centreOf(id) {
      const b = cardBoxes.find((c) => c.id === id);
      return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
    },
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = cardBoxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y - 4 && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
