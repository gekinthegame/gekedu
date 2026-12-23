// Draws the pyramid, the tray of blocks, the sun and the crew. It is given what to show and decides nothing.
// All drawing is in page pixels, so text on the canvas is the size it says: 20px or more.
(() => {
  'use strict';
  const INK = '#1b1b1b';
  const PAPER = '#fffbe8';
  const STONE = '#e3d2a4';
  const GOLD = '#f2d56b';
  const SUN = '#f6c945';
  const TRAY = ['#e9dcc0', '#d9e4c4', '#e6d3c6', '#d6dfe8', '#eadfb2', '#dcd6e8'];
  const GAP = 8;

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

  const count = (view) => (view.item && view.item.itemType === 'choose-one' ? view.item.data.options.length : 1);
  const siteWidth = (w) => (w < 500 ? 112 : Math.min(260, Math.round(w * 0.3)));

  function box(g, rect, fill, line = 2) {
    if (fill) {
      g.fillStyle = fill;
      g.fillRect(...rect);
    }
    g.lineWidth = line;
    g.strokeStyle = INK;
    g.strokeRect(...rect);
  }

  function words(g, text, x, y, size) {
    g.font = `700 ${size}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = INK;
    g.fillText(text, x, y);
  }

  // Where the tray's blocks sit: one row to the right of the pyramid, the same for drawing and for a tap.
  function tray(w, n) {
    const from = siteWidth(w) + 12;
    const room = w - from - 12;
    const wide = n === 1 ? Math.min(200, room) : Math.min(110, (room - (n - 1) * GAP) / n);
    return { wide, left: from + (room - (n * wide + (n - 1) * GAP)) / 2, from };
  }

  // The pyramid so far. A placed stone is solid; a place still empty is a dashed outline.
  // The great capstone is a small pyramid of three gold stones, each with a star.
  function pyramid(g, view, { w, h, boss }) {
    const site = siteWidth(w);
    const wide = (site - 16) / 3;
    const high = Math.min(36, (h - 88) / 3);
    const rows = boss ? [2, 1] : [3, 2];
    const placed = view.ended ? 5 : boss ? view.goldShown : view.blocks;
    let seen = 0;
    rows.forEach((n, r) => {
      for (let j = 0; j < n; j += 1) {
        const rect = [8 + (site - 16 - n * wide) / 2 + j * wide, h - 46 - high - r * high, wide, high];
        const solid = seen < placed;
        g.setLineDash(solid ? [] : [6, 5]);
        box(g, rect, solid ? (boss ? GOLD : STONE) : null, 2);
        g.setLineDash([]);
        if (solid && boss) words(g, '★', rect[0] + wide / 2, rect[1] + high / 2 + 1, 20);
        seen += 1;
      }
    });
    if (boss) return;
    // The capstone goes on by itself when the fifth stone is placed; here it shows at the end.
    const top = h - 46 - 3 * high;
    g.setLineDash(view.ended ? [] : [6, 5]);
    g.beginPath();
    g.moveTo(8 + (site - 16) / 2 - wide / 2, top + high);
    g.lineTo(8 + (site - 16) / 2, top + 4);
    g.lineTo(8 + (site - 16) / 2 + wide / 2, top + high);
    g.closePath();
    if (view.ended) { g.fillStyle = GOLD; g.fill(); }
    g.lineWidth = 2;
    g.strokeStyle = INK;
    g.stroke();
    g.setLineDash([]);
  }

  // The sun: it crosses the sky as the time for the question runs, and stays at the start in a still game.
  function sun(g, view, w) {
    const from = siteWidth(w) + 26;
    const part = view.item && view.time !== null && view.limit ? 1 - view.time / view.limit : 0;
    g.setLineDash([4, 8]);
    g.lineWidth = 2;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(from, 22);
    g.lineTo(w - 26, 22);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = SUN;
    g.beginPath();
    g.arc(from + part * (w - 26 - from), 22, 11, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // One block on the tray: its number, or the typed number, and after the host's word a mark above it.
  function block(g, [x, y, wide, high], { text, mark, chosen, colour }) {
    box(g, [x, y, wide, high], colour, chosen ? 6 : 2);
    if (chosen) box(g, [x + 7, y + 7, wide - 14, high - 14], null, 2);
    const cx = x + wide / 2;
    const cy = y + high / 2;
    if (mark && high >= 56) {
      words(g, mark, cx, cy - 13, 22);
      words(g, text, cx, cy + 13, 22);
    } else {
      words(g, mark ? `${text}${mark}` : text, cx, cy + 1, text.length > 3 ? 20 : 24);
    }
  }

  function blocks(g, view, { w, top, high }) {
    const n = count(view);
    const { wide, left } = tray(w, n);
    const typing = view.item.itemType === 'number-entry';
    for (let i = 0; i < n; i += 1) {
      const chosen = typing ? view.pending || view.result !== null : view.selected === i;
      // In a moving game the picked block lifts a little, as if on a rope. A still game keeps it down.
      const lift = chosen && !view.still && !view.paused && view.frame % 10 < 5 ? 3 : 0;
      const look = {
        text: typing ? (view.entry === '' ? '?' : view.entry) : String(i + 1),
        mark: chosen && view.result !== null ? (view.result ? '✓' : '✗') : '',
        chosen,
        colour: typing ? PAPER : TRAY[i % TRAY.length],
      };
      block(g, [left + i * (wide + GAP), top - lift, wide, high], look);
    }
  }

  // The crew: one small builder for each right answer so far, up to what fits.
  function crew(g, view, { w, from, y }) {
    const room = Math.max(0, Math.floor((w - 12 - from) / 20));
    const up = view.ended || view.result === true;
    for (let i = 0; i < Math.min(view.crew, room); i += 1) {
      const x = w - 22 - i * 20;
      const hop = !view.still && !view.paused && (view.frame + i) % 10 < 2 ? 2 : 0;
      g.fillStyle = TRAY[i % TRAY.length];
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.fillRect(x - 6, y + 12 - hop, 12, 16);
      g.strokeRect(x - 6, y + 12 - hop, 12, 16);
      g.beginPath();
      g.arc(x, y + 6 - hop, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (!up) continue;
      g.beginPath();
      g.moveTo(x - 6, y + 15 - hop);
      g.lineTo(x - 10, y + 3 - hop);
      g.moveTo(x + 6, y + 15 - hop);
      g.lineTo(x + 10, y + 3 - hop);
      g.stroke();
    }
  }

  function draw(canvas, view) {
    const { g, w, h } = fit(canvas);
    g.clearRect(0, 0, w, h);
    const boss = Boolean(view.item && view.item.role === 'boss');
    pyramid(g, view, { w, h, boss });
    sun(g, view, w);
    const top = 42;
    const high = Math.max(40, Math.min(110, h - top - 46));
    if (view.item) blocks(g, view, { w, top, high });
    const y = h - 38;
    // A mark for each finished pyramid, where there is room; the ribbon above says the count in words.
    const shown = w >= 500 ? Math.min(view.pyramids, 5) : 0;
    for (let i = 0; i < shown; i += 1) words(g, '▲', 22 + i * 24, y + 20, 20);
    crew(g, view, { w, from: Math.max(siteWidth(w), 22 + shown * 24) + 12, y });
    if (view.paused) {
      box(g, [w / 2 - 80, h / 2 - 22, 160, 44], PAPER, 3);
      words(g, 'Paused', w / 2, h / 2 + 1, 24);
    }
  }

  /** Which block on the tray a point on the canvas is over, or -1 when there are no blocks to choose. */
  function blockAt(canvas, clientX, view) {
    if (!view.item || view.item.itemType !== 'choose-one') return -1;
    const rect = canvas.getBoundingClientRect();
    const n = count(view);
    const { wide, left } = tray(rect.width, n);
    const x = clientX - rect.left - left;
    const i = Math.floor(x / (wide + GAP));
    return x >= 0 && i < n && x - i * (wide + GAP) <= wide ? i : -1;
  }

  window.PyramidScene = { draw, blockAt };
})();
