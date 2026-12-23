(() => {
  'use strict';

  // Skybridge Drone Drop (L5 #12b): Quarry sandbag seawall with flying drone, delivery/dump trucks,
  // 100/10/1 build-number stacks, choose-one/number-entry cards, and Super Surge boss barrier.
  const W = 960;
  const H = 340;
  const SEAWALL = 10;
  const FIELD = { x: 250, y: 66, w: 690, h: 206 };
  const STYLE = { inset: 34, pad: 10 };
  const ART = {
    backdrop: 'art/backdrop.webp',
    drone: 'art/skybridge-drone-top.png',
    truck: 'art/quarry-truck-top.png',
    dump: 'art/quarry-dump-truck-top.png',
    surge: 'art/super-surge-idle.png',
    surgeWin: 'art/super-surge-win.png',
    leoTalk: 'art/hq-leo-talk.png',
    leoCheer: 'art/hq-leo-cheer.png',
  };

  let [canvas, ctx, laid, clock, dropAnim] = [null, null, null, 0, 0];
  const images = {};
  let targets = [];
  let view = {
    still: true, role: 'main', options: [], tried: [], chosen: null, typed: '',
    entry: false, building: false, build: { hundreds: 0, tens: 0, ones: 0, pieces: [], caps: {} },
    outcome: null, deal: null, finished: false, pending: false,
    bags: 0, walls: 0, boss: 0, bossMax: 2, bossCleared: false,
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

  function box(x, y, w, h, { r = 8, fill, stroke, line = 2 }) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
  }

  function drawText(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#f8fafc', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  function drawBuildStacks() {
    const b = view.build || { hundreds: 0, tens: 0, ones: 0, pieces: [] };
    const total = 100 * b.hundreds + 10 * b.tens + b.ones;
    box(256, 74, 676, 192, { r: 14, fill: 'rgba(15, 23, 42, 0.84)', stroke: '#38bdf8', line: 3 });
    const cols = [
      { key: 'hundreds', label: '100s', count: b.hundreds, color: '#f59e0b', x: 274 },
      { key: 'tens', label: '10s', count: b.tens, color: '#38bdf8', x: 494 },
      { key: 'ones', label: '1s', count: b.ones, color: '#4ade80', x: 714 },
    ];
    cols.forEach((c) => {
      const enabled = (b.pieces || []).includes(c.key);
      box(c.x, 90, 198, 128, { r: 10, fill: enabled ? 'rgba(30,41,59,0.92)' : 'rgba(30,41,59,0.35)', stroke: enabled ? c.color : '#64748b', line: 2 });
      drawText(`${c.label}: ${c.count}`, c.x + 99, 114, { color: enabled ? '#fef3c7' : '#94a3b8' });
      const shown = Math.min(c.count, 30);
      for (let i = 0; i < shown; i += 1) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const bx = c.x + 11 + col * 17 + (col >= 5 ? 6 : 0);
        const by = 128 + row * 22;
        box(bx, by, 14, 14, { r: 3, fill: c.color, stroke: '#0f172a', line: 1.5 });
      }
      if (c.count > 30) drawText(`+${c.count - 30} more`, c.x + 99, 210, { color: '#fef3c7' });
    });
    drawText(`Seawall build total: ${total}`, 594, 248, { font: 'bold 22px system-ui, sans-serif', color: '#fde047' });
  }

  function layout() {
    if (view.building) return null;
    if (view.entry) return { boxes: [{ x: 495, y: 118, w: 200, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function drawSceneArt() {
    const bg = ready('backdrop');
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = view.role === 'boss' ? 'rgba(30, 58, 138, 0.54)' : 'rgba(12, 74, 110, 0.44)';
    ctx.fillRect(0, 0, W, H);
    box(250, 14, 690, 38, { r: 10, fill: 'rgba(15, 23, 42, 0.82)', stroke: '#38bdf8' });
    for (let i = 0; i < SEAWALL; i += 1) {
      box(270 + i * 66, 22, 54, 22, { r: 5, fill: i < view.bags ? '#f59e0b' : '#334155', stroke: '#fef3c7', line: 1.5 });
    }
    const leo = ready(view.bossCleared || view.outcome === 'right' ? 'leoCheer' : 'leoTalk');
    if (leo) ctx.drawImage(leo, 14, 184, 138, 138);
    if (ready('truck')) ctx.drawImage(ready('truck'), 166, 266, 96, 62);
    if (ready('dump')) ctx.drawImage(ready('dump'), 836, 266, 96, 62);
    const droneX = view.still ? 550 : 550 + Math.sin(clock * 2.1) * 90;
    const droneY = view.still ? 270 : 272 + (dropAnim > 0 ? Math.sin(dropAnim * 8) * 10 : Math.sin(clock * 3.5) * 4);
    if (ready('drone')) ctx.drawImage(ready('drone'), droneX - 36, droneY - 22, 72, 54);
    if (view.role === 'boss' || view.bossCleared) {
      const surge = ready(view.bossCleared ? 'surgeWin' : 'surge');
      if (surge) ctx.drawImage(surge, 48, 56, 152, 114);
    }
  }

  function drawChoices() {
    targets = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((opt, i) => {
      const b = laid.boxes[i];
      const tried = view.tried.includes(opt.id);
      const picked = opt.id === view.chosen;
      box(b.x, b.y, b.w, b.h, {
        r: 10,
        fill: tried ? '#cbd5e1' : picked ? '#fde68a' : '#fef3c7',
        stroke: picked ? '#d97706' : '#0c4a6e',
        line: picked ? 4 : 2.5,
      });
      if (!view.entry && !laid.numbersOnly) {
        ctx.beginPath();
        ctx.arc(b.x + 19, b.y + 21, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#0369a1';
        ctx.fill();
        drawText(String(i + 1), b.x + 19, b.y + 28, { color: '#ffffff' });
      }
      if (view.entry) drawText(b.lines[0], b.x + b.w / 2, b.y + 62, { font: laid.font, color: '#0f172a' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 42, colour: tried ? '#475569' : '#0f172a', numberColour: '#0369a1' });
      targets.push({ ...b, id: opt.id });
    });
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(250, 326, 690, 6, { r: 3, fill: 'rgba(15,23,42,0.75)' });
      box(250, 326, Math.max(6, 690 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#fb7185' : '#facc15' });
    }
    const words = view.pending ? ['Drone', 'dropping…'] : { right: ['✓ Seawall', 'reinforced!'], retry: ['✗ Recount', 'the bags!'], missed: ['Wave', 'passed'] }[view.outcome];
    if (words) {
      const fill = view.pending ? '#1e3a5f' : view.outcome === 'right' ? '#14532d' : '#7f1d1d';
      box(16, 16, 174, 58, { r: 12, fill, stroke: '#fef3c7' });
      words.forEach((line, idx) => drawText(line, 103, 40 + idx * 22));
    }
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawSceneArt();
    if (!view.finished) {
      if (view.building) drawBuildStacks();
      else {
        laid = layout();
        if (laid) drawChoices();
      }
    }
    drawClockAndBanner();
  }

  window.GameScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    CAP: SEAWALL,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      const go = next.pending && !view.pending && !next.still;
      view = { ...view, ...next };
      if (go) dropAnim = 0.7;
      if (view.still) dropAnim = 0;
      render();
    },
    advance(sec) { clock += sec; dropAnim = Math.max(0, dropAnim - sec); },
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry || view.building) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = targets.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
