// Draws the peak with its chain of steps, the stepping stones, the cloud and the team.
// It is given what to show and decides nothing. All drawing is in page pixels, so text on the
// canvas is the size it says: 20px or more.
(() => {
  'use strict';
  const INK = '#1b1b1b';
  const PAPER = '#fffbe8';
  const ROCK = '#cfd6cf';
  const SNOW = '#fff';
  const STONES = ['#dfe3d6', '#e3dccf', '#d5e0e3', '#e4d9e0', '#e6e2c6', '#d6e4d8'];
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

  function words(g, text, x, y, size) {
    g.font = `700 ${size}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = INK;
    g.fillText(text, x, y);
  }

  function shape(g, points, fill, line = 2) {
    g.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    g.lineWidth = line;
    g.strokeStyle = INK;
    g.stroke();
  }

  // Where the stones sit: one row to the right of the peak, the same for drawing and for a tap.
  function stones(w, n) {
    const from = siteWidth(w) + 12;
    const room = w - from - 12;
    const wide = n === 1 ? Math.min(200, room) : Math.min(110, (room - (n - 1) * GAP) / n);
    return { wide, left: from + (room - (n * wide + (n - 1) * GAP)) / 2 };
  }

  // The peak and the chain of steps up its left side. A step already taken is solid; one still to
  // take is a dashed outline. A climber stands on the last step taken, and a flag flies at the end.
  function peak(g, view, { w, h, boss }) {
    const site = siteWidth(w);
    const foot = h - 46;
    const tip = [8 + (site - 16) / 2, 40];
    shape(g, [[8, foot], tip, [site - 8, foot]], ROCK);
    shape(g, [[tip[0] - 14, 40 + (foot - 40) * 0.2], tip, [tip[0] + 14, 40 + (foot - 40) * 0.2]], SNOW);
    const n = boss ? view.summitLen : view.climbLen;
    const taken = view.ended ? n : boss ? view.summitShown : view.steps;
    for (let i = 0; i < n; i += 1) {
      const part = (i + 0.6) / (n + 0.4);
      const x = 8 + (tip[0] - 8) * part;
      const y = foot - (foot - 40) * part;
      g.setLineDash(i < taken ? [] : [5, 4]);
      shape(g, [[x - 16, y], [x - 16, y - 10], [x + 2, y - 10], [x + 2, y]], i < taken ? PAPER : null, boss ? 3 : 2);
      g.setLineDash([]);
      if (i !== taken - 1) continue;
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x - 7, y - 24, 5, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 10, y - 19, 6, 9);
    }
    if (!view.ended) return;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(tip[0], tip[1]);
    g.lineTo(tip[0], tip[1] - 24);
    g.stroke();
    shape(g, [[tip[0], tip[1] - 24], [tip[0] + 16, tip[1] - 18], [tip[0], tip[1] - 12]], PAPER);
  }

  // The cloud: it crosses the sky as the time for the question runs, and stays at the start in a still game.
  function cloud(g, view, w) {
    const from = siteWidth(w) + 34;
    const part = view.item && view.time !== null && view.limit ? 1 - view.time / view.limit : 0;
    const x = from + part * (w - 40 - from);
    g.fillStyle = SNOW;
    g.strokeStyle = INK;
    g.lineWidth = 2;
    for (const [dx, r] of [[-12, 9], [0, 12], [13, 8]]) {
      g.beginPath();
      g.arc(x + dx, 22 - (r - 8) / 2, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  // One stepping stone: its number, or the typed number, and after the host's word a mark above it.
  function stone(g, [x, y, wide, high], { text, mark, chosen, colour }) {
    const cx = x + wide / 2;
    const cy = y + high / 2;
    const ring = (inset, line) => {
      g.beginPath();
      g.ellipse(cx, cy, Math.max(1, wide / 2 - inset), Math.max(1, high / 2 - inset), 0, 0, Math.PI * 2);   // never a negative radius, however small the picture
      if (inset === 0) { g.fillStyle = colour; g.fill(); }
      g.lineWidth = line;
      g.strokeStyle = INK;
      g.stroke();
    };
    ring(0, chosen ? 6 : 2);
    if (chosen) ring(8, 2);
    if (mark && high >= 56) {
      words(g, mark, cx, cy - 13, 22);
      words(g, text, cx, cy + 13, 22);
    } else {
      words(g, mark ? `${text}${mark}` : text, cx, cy + 1, text.length > 3 ? 20 : 24);
    }
  }

  function row(g, view, { w, top, high }) {
    const n = count(view);
    const { wide, left } = stones(w, n);
    const typing = view.item.itemType === 'number-entry';
    for (let i = 0; i < n; i += 1) {
      const chosen = typing ? view.pending || view.result !== null : view.selected === i;
      // In a moving game the stones bob a little, one after another. A still game keeps them still.
      const bob = !view.still && !view.paused && (view.frame + i * 2) % 12 < 3 ? 2 : 0;
      const look = {
        text: typing ? (view.entry === '' ? '?' : view.entry) : String(i + 1),
        mark: chosen && view.result !== null ? (view.result ? '✓' : '✗') : '',
        chosen,
        colour: typing ? PAPER : STONES[i % STONES.length],
      };
      stone(g, [left + i * (wide + GAP), top + bob, wide, high], look);
    }
  }

  // The team: one small climber for each right answer so far, up to what fits.
  function team(g, view, { w, from, y }) {
    const room = Math.max(0, Math.floor((w - 12 - from) / 20));
    const up = view.ended || view.result === true;
    for (let i = 0; i < Math.min(view.team, room); i += 1) {
      const x = w - 22 - i * 20;
      g.fillStyle = STONES[i % STONES.length];
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.fillRect(x - 6, y + 12, 12, 16);
      g.strokeRect(x - 6, y + 12, 12, 16);
      g.beginPath();
      g.arc(x, y + 6, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (!up) continue;
      g.beginPath();
      g.moveTo(x - 6, y + 15);
      g.lineTo(x - 10, y + 3);
      g.moveTo(x + 6, y + 15);
      g.lineTo(x + 10, y + 3);
      g.stroke();
    }
  }

  function draw(canvas, view) {
    const { g, w, h } = fit(canvas);
    g.clearRect(0, 0, w, h);
    const boss = Boolean(view.item && view.item.role === 'boss');
    peak(g, view, { w, h, boss });
    cloud(g, view, w);
    const top = 44;
    const high = Math.max(40, Math.min(100, h - top - 46));
    if (view.item) row(g, view, { w, top, high });
    const y = h - 38;
    // A mark for each peak climbed, where there is room; the ribbon above says the count in words.
    const shown = w >= 500 ? Math.min(view.peaks, 5) : 0;
    for (let i = 0; i < shown; i += 1) words(g, '▲', 22 + i * 24, y + 20, 20);
    team(g, view, { w, from: Math.max(siteWidth(w), 22 + shown * 24) + 12, y });
    if (view.paused) {
      g.fillStyle = PAPER;
      g.fillRect(w / 2 - 80, h / 2 - 22, 160, 44);
      g.lineWidth = 3;
      g.strokeStyle = INK;
      g.strokeRect(w / 2 - 80, h / 2 - 22, 160, 44);
      words(g, 'Paused', w / 2, h / 2 + 1, 24);
    }
  }

  /** Which stone a point on the canvas is over, or -1 when there are no stones to choose. */
  function stoneAt(canvas, clientX, view) {
    if (!view.item || view.item.itemType !== 'choose-one') return -1;
    const rect = canvas.getBoundingClientRect();
    const n = count(view);
    const { wide, left } = stones(rect.width, n);
    const x = clientX - rect.left - left;
    const i = Math.floor(x / (wide + GAP));
    return x >= 0 && i < n && x - i * (wide + GAP) <= wide ? i : -1;
  }

  window.StepScene = { draw, stoneAt };
})();
