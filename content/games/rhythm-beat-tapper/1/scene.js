// Draws the beat line, the drum pads and the song. It is given what to show and decides nothing.
// All drawing is in page pixels, so text on the canvas is the size it says: 20px or more.
(() => {
  'use strict';
  const INK = '#1b1b1b';
  const PAPER = '#fffbe8';
  const SKIN = '#fff';
  const PADS = ['#cfe0f7', '#f7d6cf', '#d3ecd9', '#e6d7f3', '#f6e7b9', '#d5ecef'];
  const BEATS = 8;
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

  function box(g, rect, fill, line = 2) {
    g.fillStyle = fill;
    g.fillRect(...rect);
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

  // Where the pads sit: one row across the picture, the same for drawing and for a tap.
  function row(w, n) {
    const wide = n === 1 ? Math.min(220, w - 24) : Math.min(120, (w - 24 - (n - 1) * GAP) / n);
    const left = (w - (n * wide + (n - 1) * GAP)) / 2;
    return { wide, left };
  }

  // The beat line: eight boxes. The clock lights them one by one; a still game lights none.
  function beatLine(g, view, w) {
    const each = (w - 24 - (BEATS - 1) * 4) / BEATS;
    const lit = view.item && view.time !== null && view.limit ? Math.min(BEATS - 1, Math.floor((1 - view.time / view.limit) * BEATS)) : -1;
    for (let i = 0; i < BEATS; i += 1) {
      const x = 12 + i * (each + 4);
      box(g, [x, 10, each, 24], i <= lit ? INK : PAPER, 2);
      if (i === lit) box(g, [x - 2, 6, each + 4, 32], INK, 2);
    }
  }

  // One pad: its number, or the typed number, and after the host's word a mark above it.
  function pad(g, [x, y, wide, high], { text, mark, chosen, colour }) {
    box(g, [x, y, wide, high], colour, chosen ? 6 : 2);
    if (chosen) {
      g.lineWidth = 2;
      g.strokeRect(x + 7, y + 7, wide - 14, high - 14);
    }
    const cx = x + wide / 2;
    const cy = y + high / 2;
    if (mark && high >= 56) {
      words(g, mark, cx, cy - 13, 22);
      words(g, text, cx, cy + 13, 22);
    } else {
      words(g, mark ? `${text}${mark}` : text, cx, cy + 1, text.length > 3 ? 20 : 24);
    }
  }

  function pads(g, view, { w, top, high }) {
    const n = count(view);
    const { wide, left } = row(w, n);
    const typing = view.item.itemType === 'number-entry';
    // In a moving game the pads breathe in and out with the beat. A still game keeps them still.
    const squeeze = !view.still && !view.paused && view.frame % 10 < 2 ? 2 : 0;
    for (let i = 0; i < n; i += 1) {
      const chosen = typing ? view.pending || view.result !== null : view.selected === i;
      const look = {
        text: typing ? (view.entry === '' ? '?' : view.entry) : String(i + 1),
        mark: chosen && view.result !== null ? (view.result ? '✓' : '✗') : '',
        chosen,
        colour: typing ? SKIN : PADS[i % PADS.length],
      };
      pad(g, [left + i * (wide + GAP) + squeeze, top + squeeze, wide - 2 * squeeze, high - 2 * squeeze], look);
    }
  }

  // The song so far: one slot for each note still to play, a note in each one played.
  function song(g, view, y, boss) {
    const slots = boss ? view.encoreLen : view.barLen;
    const filled = view.ended ? slots : boss ? view.encoreShown : view.notes;
    for (let i = 0; i < slots; i += 1) {
      box(g, [12 + i * 32, y, 28, 30], i < filled ? PAPER : SKIN, boss ? 3 : 2);
      if (i < filled) words(g, '♪', 26 + i * 32, y + 16, 20);
    }
    return 12 + slots * 32;
  }

  // The band: one small player for each right answer so far, up to what fits.
  function band(g, view, { w, from, y }) {
    const room = Math.max(0, Math.floor((w - 12 - from - 12) / 20));
    const up = view.ended || view.result === true;
    for (let i = 0; i < Math.min(view.band, room); i += 1) {
      const x = w - 22 - i * 20;
      const hop = !view.still && !view.paused && (view.frame + i) % 10 < 2 ? 2 : 0;
      g.fillStyle = PADS[i % PADS.length];
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.fillRect(x - 6, y + 12 - hop, 12, 16);
      g.strokeRect(x - 6, y + 12 - hop, 12, 16);
      g.beginPath();
      g.arc(x, y + 6 - hop, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (up) {
        g.beginPath();
        g.moveTo(x - 6, y + 15 - hop);
        g.lineTo(x - 10, y + 3 - hop);
        g.moveTo(x + 6, y + 15 - hop);
        g.lineTo(x + 10, y + 3 - hop);
        g.stroke();
      }
    }
  }

  function draw(canvas, view) {
    const { g, w, h } = fit(canvas);
    g.clearRect(0, 0, w, h);
    const boss = Boolean(view.item && view.item.role === 'boss');
    beatLine(g, view, w);
    const top = 46;
    const high = Math.max(40, h - top - 46);
    if (view.item) pads(g, view, { w, top, high });
    else if (view.ended) pad(g, [w / 2 - 60, top, 120, high], { text: '♪', mark: '✓', chosen: true, colour: PAPER });
    const y = h - 38;
    let from = song(g, view, y, boss);
    // Stars for finished songs, where there is room; the ribbon above says the full count in words.
    if (w >= 500) for (let i = 0; i < Math.min(view.songs, 5); i += 1) { words(g, '★', from + 16 + i * 24, y + 16, 20); }
    if (w >= 500) from += Math.min(view.songs, 5) * 24 + 8;
    band(g, view, { w, from, y });
    if (view.paused) {
      box(g, [w / 2 - 80, h / 2 - 22, 160, 44], PAPER, 3);
      words(g, 'Paused', w / 2, h / 2 + 1, 24);
    }
  }

  /** Which pad a point on the canvas is over, or -1 when there are no pads to choose. */
  function padAt(canvas, clientX, view) {
    if (!view.item || view.item.itemType !== 'choose-one') return -1;
    const rect = canvas.getBoundingClientRect();
    const n = count(view);
    const { wide, left } = row(rect.width, n);
    const x = clientX - rect.left - left;
    const i = Math.floor(x / (wide + GAP));
    return x >= 0 && i < n && x - i * (wide + GAP) <= wide ? i : -1;
  }

  window.BeatScene = { draw, padAt };
})();
