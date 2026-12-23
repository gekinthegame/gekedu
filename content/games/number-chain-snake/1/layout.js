(() => {
  'use strict';

  // Places a question's 1 to 6 answers in an area of the canvas so that every label is shown whole, at
  // 18 px. It tries one row, then three, two and one columns, and takes the first in which every line fits.
  const FONT = 18;
  const LINE = 22;

  function wrap(ctx, words, width, font) {
    ctx.font = font;
    const lines = [];
    let line = '';
    for (const word of String(words).split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * @param ctx a 2D context, used only to measure text
   * @param labels the answers' labels, in order
   * @param area { x, y, w, h } in canvas units
   * @param style { gap, pad, inset, maxWidth }: inset is room kept free at the left of each box for its number
   * @returns { boxes: [{ x, y, w, h, lines }], font, line, numbersOnly }. A layout is taken only if every line
   *   fits its box and every box fits the area. When none does, the boxes hold only their numbers, drawn
   *   large, and the whole labels are read from the answer buttons under the game.
   */
  function fit(ctx, labels, area, { gap = 10, pad = 8, inset = 26, maxWidth = 260 } = {}) {
    const n = labels.length;
    const font = `${FONT}px system-ui, sans-serif`;
    const place = (cols) => {
      const rows = Math.ceil(n / cols);
      const w = Math.min(maxWidth * (cols === 1 ? 2.4 : 1.4), (area.w - gap * (cols - 1)) / cols);
      const inner = w - inset - pad * 2;
      const wrapped = labels.map((label) => wrap(ctx, label, inner, font));
      ctx.font = font;
      if (wrapped.some((lines) => lines.some((line) => ctx.measureText(line).width > inner))) return null;
      const h = Math.max(...wrapped.map((l) => l.length)) * LINE + pad * 2;
      const total = rows * h + gap * (rows - 1);
      if (total > area.h) return null;
      return { boxes: grid(wrapped, { cols, w, h, gap }, area), font, line: LINE, pad, numbersOnly: false };
    };
    for (const cols of new Set([n, 3, 2, 1].filter((c) => c >= 1 && c <= n))) {
      const placed = place(cols);
      if (placed) return placed;
    }
    const cols = Math.min(n, 3);
    const rows = Math.ceil(n / cols);
    const w = (area.w - gap * (cols - 1)) / cols;
    const h = Math.min(90, (area.h - gap * (rows - 1)) / rows);
    return { boxes: grid(labels.map(() => []), { cols, w, h, gap }, area), font, line: LINE, pad, numbersOnly: true };
  }

  function grid(wrapped, { cols, w, h, gap }, area) {
    const n = wrapped.length;
    const rows = Math.ceil(n / cols);
    const top = area.y + (area.h - (rows * h + gap * (rows - 1))) / 2;
    return wrapped.map((lines, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const left = area.x + (area.w - (inRow * w + gap * (inRow - 1))) / 2;
      return { x: left + (i % cols) * (w + gap), y: top + row * (h + gap), w, h, lines };
    });
  }

  /** Draws one box's words: its wrapped lines from `left`, or, when only numbers fit, its number, large. */
  function label(ctx, laid, box, index, { left, colour, numberColour }) {
    ctx.fillStyle = colour;
    if (laid.numbersOnly) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillStyle = numberColour;
      ctx.fillText(String(index + 1), box.x + box.w / 2, box.y + box.h / 2 + 4);
      ctx.font = `${FONT}px system-ui, sans-serif`;
      ctx.fillStyle = colour;
      ctx.fillText('read it below', box.x + box.w / 2, box.y + box.h / 2 + 26);
      return;
    }
    ctx.textAlign = 'left';
    ctx.font = laid.font;
    box.lines.forEach((line, n) => ctx.fillText(line, left, box.y + laid.pad + 17 + n * laid.line));
  }

  window.L5Layout = { fit, wrap, label, FONT };
})();
