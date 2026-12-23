(() => {
  'use strict';

  // Pip's spring meadow: answer leaves to slide to, and a chain that grows a link for every right answer.
  // It only draws what core.js and game.js hand it; it sends nothing. The counts are in words under the scene,
  // so the canvas draws no small captions.
  const W = 960;
  const H = 340;
  const REST = { x: 250, y: 296 };
  const FIELD = { x: 300, y: 14, w: 640, h: 242 };
  const STYLE = { inset: 30, pad: 10 };
  const ART = { backdrop: 'art/backdrop.webp', idle: 'art/guide-idle.png', encourage: 'art/guide-encourage.png', celebrate: 'art/guide-celebrate.png', token: 'art/counter-token.svg' };
  const ROLE_GRASS = { tutorial: '#3f6212', main: '#365314', bonus: '#4d7c0f', boss: '#422006' };

  let canvas = null;
  let ctx = null;
  const images = {};
  let leafBoxes = [];
  let clock = 0;
  let head = { ...REST };
  let path = [];
  let heading = 0;
  let laid = null;
  let view = { still: true, role: 'main', options: [], tried: [], chosen: null, typed: '', entry: false, outcome: null, deal: null, finished: false, pending: false, length: 3, boss: 0, bossMax: 5, bossCleared: false, target: null, eaten: null };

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

  function text(words, x, y, { font = 'bold 18px system-ui, sans-serif', color = '#fefce8', align = 'center' } = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
  }

  function layout() {
    if (view.entry) return { boxes: [{ x: 540, y: 80, w: 180, h: 90, lines: [view.typed || '?'] }], font: 'bold 38px system-ui, sans-serif', line: 40, pad: 10, numbersOnly: false };
    return view.options.length ? window.L5Layout.fit(ctx, view.options.map((o) => o.label), FIELD, STYLE) : { boxes: [] };
  }

  function targetPoint() {
    if (!view.target || !laid) return null;
    const at = view.entry ? 0 : view.options.findIndex((o) => o.id === view.target);
    const b = laid.boxes[at];
    return b ? { x: Math.max(190, b.x - 14), y: b.y + b.h / 2 } : null;
  }

  function drawMeadow() {
    const img = ready('backdrop');
    if (img) ctx.drawImage(img, 0, 120, 1600, 500, 0, 0, W, H);
    else { ctx.fillStyle = '#65a30d'; ctx.fillRect(0, 0, W, H); }
    box(150, 8, 800, 324, { r: 18, fill: `${ROLE_GRASS[view.role] ?? ROLE_GRASS.main}d9`, stroke: view.role === 'bonus' ? '#facc15' : '#1a2e05', line: view.role === 'bonus' ? 5 : 4 });
    ctx.fillStyle = 'rgba(254,252,232,0.06)';
    for (let x = 170; x < 940; x += 40) for (let y = 30; y < 320; y += 40) ctx.fillRect(x, y, 3, 3);
  }

  function drawGuide() {
    const pose = view.finished || view.outcome === 'right' ? 'celebrate' : view.outcome ? 'encourage' : 'idle';
    const img = ready(pose) || ready('idle');
    const bob = view.still ? 0 : Math.sin(clock * 3) * 3;
    if (img) ctx.drawImage(img, 0, 160 + bob, 150, 150);
  }

  function drawLeaves() {
    leafBoxes = [];
    const items = view.entry ? [{ id: 'entry' }] : view.options;
    items.forEach((option, i) => {
      const b = laid.boxes[i];
      if (!b || (view.eaten && option.id === view.eaten)) return;
      const tried = view.tried.includes(option.id);
      const picked = option.id === view.chosen;
      box(b.x, b.y, b.w, b.h, { r: Math.min(30, b.h / 2), fill: tried ? '#d6d3d1' : '#ecfccb', stroke: picked ? '#facc15' : '#4d7c0f', line: picked ? 4 : 2 });
      if (!view.entry && !laid.numbersOnly) text(String(i + 1), b.x + 16, b.y + 26, { color: '#365314' });
      if (view.entry) text(b.lines[0], b.x + b.w / 2, b.y + 60, { font: laid.font, color: '#1a2e05' });
      else window.L5Layout.label(ctx, laid, b, i, { left: b.x + 40, colour: tried ? '#78716c' : '#1a2e05', numberColour: '#365314' });
      leafBoxes.push({ ...b, id: option.id });
    });
  }

  // The body follows the path the head has taken: link i sits 15 px further back along it.
  function bodyPoints(count) {
    const points = [];
    let need = 15;
    let prev = head;
    for (const p of path) {
      let gap = Math.hypot(p.x - prev.x, p.y - prev.y);
      while (gap >= need && points.length < count) {
        const t = need / gap;
        prev = { x: prev.x + (p.x - prev.x) * t, y: prev.y + (p.y - prev.y) * t };
        points.push(prev);
        gap = Math.hypot(p.x - prev.x, p.y - prev.y);
        need = 15;
      }
      need -= gap;
      prev = p;
    }
    let back = { x: -Math.cos(heading), y: -Math.sin(heading) };
    while (points.length < count) {
      const last = points.at(-1) ?? head;
      let next = { x: last.x + back.x * 15, y: last.y + back.y * 15 };
      if (next.x < 172 || next.x > 940 || next.y < 24 || next.y > 316) { // fold the rest of the body back on itself
        back = { x: -back.x || 1, y: 0 };
        next = { x: Math.min(940, Math.max(172, last.x)), y: last.y > 60 ? last.y - 24 : last.y + 24 };
      }
      const wave = view.still ? 0 : Math.sin(points.length * 0.8 + clock * 4) * 3;
      points.push({ x: next.x, y: next.y + wave });
    }
    return points;
  }

  function drawSnake() {
    const links = Math.min(view.length, 40);
    const body = bodyPoints(links);
    for (let i = body.length - 1; i >= 0; i -= 1) {
      const p = body[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#0d9488' : '#14b8a6';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(head.x, head.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#0f766e';
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(head.x + Math.cos(heading) * 6 - Math.sin(heading) * 5 * side, head.y + Math.sin(heading) * 6 + Math.cos(heading) * 5 * side, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fefce8';
      ctx.fill();
    }
  }

  function drawKnot() {
    if (view.role !== 'boss' && !view.bossCleared) return;
    const untied = view.bossCleared ? view.bossMax : view.boss;
    box(780, 262, 160, 58, { r: 14, fill: '#78350f', stroke: '#fde68a' });
    for (let i = 0; i < view.bossMax; i += 1) {
      ctx.beginPath();
      ctx.moveTo(800 + i * 28, 282);
      ctx.bezierCurveTo(812 + i * 28, 292, 788 + i * 28, 302, 806 + i * 28, 314);
      ctx.strokeStyle = i >= untied ? '#84cc16' : 'rgba(132,204,22,0.18)';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  }

  function drawClockAndBanner() {
    if (view.deal !== null) {
      box(170, 324, 760, 6, { r: 3, fill: 'rgba(0,0,0,0.35)' });
      box(170, 324, Math.max(6, 760 * view.deal), 6, { r: 3, fill: view.deal < 0.25 ? '#f87171' : '#facc15' });
    }
    const words = view.pending ? 'Pip slides over…' : { right: '✓ Pip adds a link!', retry: '✗ Not that leaf. Try again.', missed: 'That one is done.' }[view.outcome];
    if (!words) return;
    box(420, 262, 300, 28, { r: 14, fill: view.outcome === 'right' ? '#166534' : '#713f12', stroke: '#fefce8' });
    text(words, 570, 281);
  }

  function render() {
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawMeadow();
    drawGuide();
    laid = view.finished ? null : layout();
    drawKnot();
    if (laid) drawLeaves();
    drawSnake();
    drawClockAndBanner();
  }

  function settle() {
    const goal = targetPoint() ?? REST;
    const dx = goal.x - head.x;
    const dy = goal.y - head.y;
    const far = Math.hypot(dx, dy);
    if (far < 1) return;
    heading = Math.atan2(dy, dx);
    if (view.still) {
      head = { ...goal };
      path = [];
      return;
    }
    path.unshift({ ...head });
    const step = Math.min(far, 40);
    head = { x: head.x + (dx / far) * step, y: head.y + (dy / far) * step };
    path = path.slice(0, 80);
  }

  window.SnakeScene = {
    layoutOf: (labels) => (ctx ? window.L5Layout.fit(ctx, labels, FIELD, STYLE) : null),
    AREA: FIELD,
    attach(el) {
      canvas = el;
      ctx = el && el.getContext ? el.getContext('2d') : null;
      if (ctx && Object.keys(images).length === 0) loadArt();
      render();
    },
    update(next) {
      view = { ...view, ...next };
      if (view.still) settle();
      render();
    },
    advance(seconds) {
      clock += seconds;
      settle();
    },
    centreOf(id) {
      const b = leafBoxes.find((c) => c.id === id);
      return b ? [b.x + b.w / 2, b.y + b.h / 2] : null;
    },
    hitTest(clientX, clientY) {
      if (!canvas || !canvas.getBoundingClientRect || view.entry) return null;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = ((clientX - r.left) / r.width) * W;
      const y = ((clientY - r.top) / r.height) * H;
      const hit = leafBoxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      return hit ? hit.id : null;
    },
  };
})();
