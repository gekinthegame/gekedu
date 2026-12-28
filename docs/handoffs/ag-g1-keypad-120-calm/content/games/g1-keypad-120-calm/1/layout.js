(() => {
  'use strict';

  const FONT = 18;
  const LINE = 24;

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

  function fit(ctx, labels, area, { gap = 12, pad = 10, inset = 34, maxWidth = 280 } = {}) {
    const n = labels.length;
    const font = `bold ${FONT}px system-ui, sans-serif`;
    const place = (cols) => {
      const rows = Math.ceil(n / cols);
      const w = Math.min(maxWidth * (cols === 1 ? 2.4 : 1.4), (area.w - gap * (cols - 1)) / cols);
      const inner = w - inset - pad * 2;
      const wrapped = labels.map((label) => wrap(ctx, label, inner, font));
      ctx.font = font;
      if (wrapped.some((lines) => lines.some((line) => ctx.measureText(line).width > inner))) return null;
      const h = Math.max(58, Math.max(...wrapped.map((l) => l.length)) * LINE + pad * 2);
      if (rows * h + gap * (rows - 1) > area.h) return null;
      return { boxes: grid(wrapped, { cols, w, h, gap }, area), font, line: LINE, pad, numbersOnly: false };
    };
    for (const cols of new Set([Math.min(n, 2), n, 3, 1].filter((c) => c >= 1 && c <= n))) {
      const placed = place(cols);
      if (placed) return placed;
    }
    const cols = Math.min(n, 3);
    const rows = Math.ceil(n / cols);
    const w = (area.w - gap * (cols - 1)) / cols;
    const h = Math.min(86, (area.h - gap * (rows - 1)) / rows);
    return { boxes: grid(labels.map(() => []), { cols, w, h, gap }, area), font, line: LINE, pad, numbersOnly: true };
  }

  function label(ctx, laid, box, index, { left, colour, numberColour }) {
    ctx.fillStyle = colour;
    if (laid.numbersOnly) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillStyle = numberColour;
      ctx.fillText(String(index + 1), box.x + box.w / 2, box.y + box.h / 2 + 2);
      ctx.font = `${FONT}px system-ui, sans-serif`;
      ctx.fillStyle = colour;
      ctx.fillText('read below', box.x + box.w / 2, box.y + box.h / 2 + 24);
      return;
    }
    ctx.textAlign = 'left';
    ctx.font = laid.font;
    box.lines.forEach((line, n) => ctx.fillText(line, left, box.y + laid.pad + 22 + n * laid.line));
  }

  function countPromptDots(prompt) {
    const s = String(prompt || '');
    const first = s.indexOf('●');
    if (first === -1) return 0;
    if (s.includes('○') || /\(no dots\)/i.test(s)) return 0;
    if (/[^\s●]/.test(s.slice(first, s.lastIndexOf('●') + 1))) return 0;
    if ((s.match(/:/g) || []).length > 1) return 0;
    const matches = s.match(/●/g);
    return matches ? Math.min(matches.length, 20) : 0;
  }

  function drawTenFrames(ctx, total, area, { fill = '#facc15', stroke = '#1e293b', frameBg = 'rgba(255,255,255,0.88)' } = {}) {
    if (!total || total <= 0) return;
    const frames = total > 10 ? 2 : 1;
    const gap = 16;
    const cell = 38;
    const fw = cell * 5 + 16;
    const fh = cell * 2 + 16;
    const fullW = frames * fw + (frames - 1) * gap;
    const startX = area.x + (area.w - fullW) / 2;
    const startY = area.y + Math.max(4, (area.h - fh) / 2);
    let left = total;
    for (let f = 0; f < frames; f += 1) {
      const fx = startX + f * (fw + gap);
      const count = Math.min(10, left);
      left -= count;
      ctx.beginPath();
      ctx.roundRect(fx, startY, fw, fh, 12);
      ctx.fillStyle = frameBg;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let i = 0; i < 10; i += 1) {
        const cx = fx + 8 + (i % 5) * cell + cell / 2;
        const cy = startY + 8 + Math.floor(i / 5) * cell + cell / 2;
        ctx.beginPath();
        ctx.roundRect(cx - 16, cy - 16, 32, 32, 6);
        ctx.strokeStyle = 'rgba(100,116,139,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (i < count) {
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  window.GKLayout = { fit, wrap, label, countPromptDots, drawTenFrames, FONT };
})();
