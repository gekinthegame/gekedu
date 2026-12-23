// Draws the road, the gates and the squad. It is given what to show and decides nothing.
// All drawing is in page pixels, so text on the canvas is the size it says: 20px or more.
(() => {
  'use strict';
  const INK = '#1b1b1b';
  const ROAD = '#f1dfb8';
  const STONE = '#d9d4c7';
  const PAPER = '#fffbe8';
  const TEAM = ['#2a5db0', '#b0452a', '#2f7d4f', '#7a3fa0'];
  const GATE_W = 92;

  function fit(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(canvas.clientWidth));
    const h = Math.max(1, Math.round(canvas.clientHeight));
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const g = canvas.getContext('2d');
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { g, w, h };
  }

  const lanes = (view) => (view.item ? (view.item.itemType === 'choose-one' ? view.item.data.options.length : 1) : 1);

  function box(g, rect, fill, line = 2) {
    g.fillStyle = fill;
    g.fillRect(...rect);
    g.lineWidth = line;
    g.strokeStyle = INK;
    g.strokeRect(...rect);
  }

  function words(g, text, x, y, size, align = 'center') {
    g.font = `700 ${size}px system-ui, sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = INK;
    g.fillText(text, x, y);
  }

  // One gate: two posts, a top beam and a plate that carries its number, or the typed number.
  function gate(g, { x, cy, laneH }, { plate, mark, chosen, boss }) {
    const h = Math.min(laneH - 4, 64);
    const top = cy - h / 2;
    box(g, [x, top, 12, h], STONE);
    box(g, [x + GATE_W - 12, top, 12, h], STONE);
    if (boss) for (let i = 0; i < 3; i += 1) box(g, [x + 6 + i * 30, top - 5, 20, 8], STONE);
    box(g, [x + 12, top + 2, GATE_W - 24, h - 4], PAPER, chosen ? 5 : 2);
    words(g, plate, x + GATE_W / 2, cy + 1, plate.length > 2 ? 20 : Math.max(20, Math.min(24, h - 4)));
    if (mark) words(g, mark, x - 22, cy + 1, 24);
  }

  function runner(g, x, y, { colour, arms, k, step }) {
    g.fillStyle = colour;
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - 2 * k, y + 5 * k);
    g.lineTo(x - 2 * k - step, y + 9 * k);
    g.moveTo(x + 2 * k, y + 5 * k);
    g.lineTo(x + 2 * k + step, y + 9 * k);
    g.stroke();
    g.fillRect(x - 4 * k, y - 4 * k, 8 * k, 9 * k);
    g.strokeRect(x - 4 * k, y - 4 * k, 8 * k, 9 * k);
    g.beginPath();
    g.arc(x, y - 8 * k, 4 * k, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (arms) {
      g.beginPath();
      g.moveTo(x - 4 * k, y - 2 * k);
      g.lineTo(x - 8 * k, y - 10 * k);
      g.moveTo(x + 4 * k, y - 2 * k);
      g.lineTo(x + 8 * k, y - 10 * k);
      g.stroke();
    }
  }

  // The squad stands three deep. It hops and steps only when the game is allowed to move.
  function squad(g, view, x, y, bob, k) {
    const rows = 3;
    for (let i = 0; i < view.squad; i += 1) {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const beat = Math.sin((view.frame + i * 3) / 2.5);
      const look = { colour: TEAM[i % TEAM.length], arms: view.ended || view.result === true, k, step: bob ? beat * 2 : 0 };
      runner(g, x - col * 13 * k, y + (row - 1) * 13 * k + look.step, look);
    }
  }

  // Up to five flags in the corner; the ribbon above the picture says the full count in words.
  function flags(g, count, top) {
    for (let i = 0; i < Math.min(count, 5); i += 1) {
      const x = 8 + i * 18;
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x, top + 22);
      g.stroke();
      g.fillStyle = TEAM[i % TEAM.length];
      g.beginPath();
      g.moveTo(x, top);
      g.lineTo(x + 13, top + 5);
      g.lineTo(x, top + 10);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }

  // The castle gate's three chains: one more is drawn loose for each right answer there.
  function chains(g, view, x, h) {
    for (let i = 0; i < view.bossLen; i += 1) {
      const loose = i < view.bossShown;
      box(g, [x - 110 + i * 32, h - 34, 26, 28], loose ? PAPER : INK);
      if (loose) words(g, '✓', x - 97 + i * 32, h - 19, 20);
    }
  }

  function draw(canvas, view) {
    const { g, w, h } = fit(canvas);
    g.clearRect(0, 0, w, h);
    const n = lanes(view);
    const laneH = h / n;
    const gateX = w - GATE_W - 12;
    const k = w < 500 ? 1.1 : 1.6;
    const startX = Math.min(150, w * 0.26);
    const boss = Boolean(view.item && view.item.role === 'boss');
    for (let i = 0; i < n; i += 1) {
      const cy = laneH * (i + 0.5);
      const chosen = view.selected === i || (n === 1 && view.item && view.item.itemType === 'number-entry' && (view.pending || view.result !== null));
      const roadH = Math.min(laneH - 10, 34);
      box(g, [startX, cy - roadH / 2, gateX - startX, roadH], ROAD, chosen ? 5 : 2);
      g.setLineDash([14, 12]);
      g.lineWidth = 2;
      g.strokeStyle = '#8a7a52';
      g.beginPath();
      g.moveTo(startX + 10, cy);
      g.lineTo(gateX - 60, cy);
      g.stroke();
      g.setLineDash([]);
      if (chosen) words(g, '▶', gateX - 46, cy + 1, 20);
      if (!view.item) continue;
      const plate = view.item.itemType === 'choose-one' ? String(i + 1) : (view.entry === '' ? '?' : view.entry);
      const mark = chosen && view.result !== null ? (view.result ? '✓' : '✗') : '';
      gate(g, { x: gateX, cy, laneH }, { plate, mark, chosen, boss });
    }
    if (view.ended) gate(g, { x: gateX, cy: h / 2, laneH: h }, { plate: '✓', mark: '', chosen: true, boss: true });
    const onLane = view.item && view.selected >= 0 && (view.pending || view.result !== null);
    const laneY = onLane ? laneH * (view.selected + 0.5) : h / 2;
    const far = gateX - 70;
    const x = startX - 16 + Math.max(0, Math.min(1, view.sx)) * (far - startX + 16);
    squad(g, view, x, laneY, !view.still && !view.paused, k);
    flags(g, view.flags, h - 28);
    if (boss || view.bossShown > 0) chains(g, view, gateX, h);
    if (view.paused) {
      box(g, [w / 2 - 80, h / 2 - 22, 160, 44], PAPER, 3);
      words(g, 'Paused', w / 2, h / 2 + 1, 24);
    }
  }

  /** Which lane a point on the canvas is in, or -1 when there are no gates to choose. */
  function laneAt(canvas, clientY, view) {
    if (!view.item || view.item.itemType !== 'choose-one') return -1;
    const rect = canvas.getBoundingClientRect();
    const n = lanes(view);
    const i = Math.floor(((clientY - rect.top) / rect.height) * n);
    return i >= 0 && i < n ? i : -1;
  }

  window.GateScene = { draw, laneAt };
})();
