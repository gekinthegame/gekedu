// Shared pieces for printed worksheet pages: text escaping and black-and-white number lines.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

const W = 560;
const PAD = 28;

function xAt(value, min, max) {
  return PAD + ((value - min) / (max - min)) * (W - 2 * PAD);
}

function describe(line) {
  const points = (line.marked || []).map((m) => (line.hideMarkedValue ? `Point ${m.label} is on the tick ${(m.value - line.min) / line.step} jumps to the right of ${line.min}` : `${m.label} is marked`));
  return `Number line from ${line.min} to ${line.max} with jumps of ${line.step}. ${points.join('. ')}.`;
}

// A number line with a tick for every step, a taller tick at every ten, and marked points.
// With hideMarkedValue only the two ends and the tens are labeled, so the child reads the point.
export function numberLineSvg(line) {
  const { min, max, step } = line;
  const parts = [`<line x1="${PAD}" y1="52" x2="${W - PAD}" y2="52" stroke="currentColor" stroke-width="2.4"/>`];
  for (let v = min; v <= max; v += step) {
    const x = xAt(v, min, max).toFixed(1);
    const isTen = v % 10 === 0;
    parts.push(`<line x1="${x}" y1="${isTen ? 38 : 44}" x2="${x}" y2="${isTen ? 66 : 60}" stroke="currentColor" stroke-width="${isTen ? 2.4 : 1.6}"/>`);
    if (isTen || !line.hideMarkedValue) {
      parts.push(`<text x="${x}" y="84" text-anchor="middle" font-family="sans-serif" font-size="${isTen ? 15 : 13}" font-weight="${isTen ? 800 : 500}" fill="currentColor">${v}</text>`);
    }
  }
  for (const m of line.marked || []) {
    const x = xAt(m.value, min, max).toFixed(1);
    parts.push(`<circle cx="${x}" cy="52" r="7" fill="currentColor"/>`);
    parts.push(`<text x="${x}" y="24" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="800" fill="currentColor">${esc(m.label)}</text>`);
  }
  return `<svg class="number-line" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 96" role="img" aria-label="${esc(describe(line))}">${parts.join('')}</svg>`;
}

// The Skyway from 0 to 100 with a beacon tower drawn at every ten.
export function beaconOverviewSvg() {
  const parts = [`<line x1="${PAD}" y1="70" x2="${W - PAD}" y2="70" stroke="currentColor" stroke-width="2.4"/>`];
  for (let v = 0; v <= 100; v += 10) {
    const x = xAt(v, 0, 100);
    parts.push(`<rect x="${(x - 5).toFixed(1)}" y="34" width="10" height="36" fill="none" stroke="currentColor" stroke-width="2"/>`);
    parts.push(`<path d="M${(x - 8).toFixed(1)} 34 L${x.toFixed(1)} 20 L${(x + 8).toFixed(1)} 34 Z" fill="currentColor"/>`);
    parts.push(`<text x="${x.toFixed(1)}" y="90" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="currentColor">${v}</text>`);
  }
  const label = 'The Skybridge Skyway from 0 to 100 with a beacon tower at every ten: 0, 10, 20, 30, 40, 50, 60, 70, 80, 90 and 100.';
  return `<svg class="number-line" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 100" role="img" aria-label="${label}">${parts.join('')}</svg>`;
}

// Ten-frames: each frame is two rows of five boxes. Filled dots and ringed dots are drawn
// differently (not by colour), so a frame can show "8 here and 2 moved in" in black and white.
export function tenFramesSvg(figure) {
  const box = 30;
  const gap = 26;
  const frameW = 5 * box;
  const width = figure.frames.length * frameW + (figure.frames.length - 1) * gap + 8;
  const parts = [];
  figure.frames.forEach((frame, f) => {
    const left = 4 + f * (frameW + gap);
    for (let i = 0; i < 10; i += 1) {
      const x = left + (i % 5) * box;
      const y = 4 + Math.floor(i / 5) * box;
      parts.push(`<rect x="${x}" y="${y}" width="${box}" height="${box}" fill="none" stroke="currentColor" stroke-width="2"/>`);
      const cx = x + box / 2;
      const cy = y + box / 2;
      if (i < frame.filled) parts.push(`<circle cx="${cx}" cy="${cy}" r="10" fill="currentColor"/>`);
      else if (i < frame.filled + (frame.ringed || 0)) parts.push(`<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="currentColor" stroke-width="3"/>`);
    }
    if (frame.caption) parts.push(`<text x="${left + frameW / 2}" y="${2 * box + 24}" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="currentColor">${esc(frame.caption)}</text>`);
  });
  return `<svg class="number-line" style="max-width: 420px" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${2 * box + 32}" role="img" aria-label="${esc(figure.description)}">${parts.join('')}</svg>`;
}

// Dots arranged in pairs: one column per pair, two rows. An odd count ends with a single ringed
// dot in the top row, the one left over, so the picture reads the same without colour.
export function pairsSvg(figure) {
  const step = 34;
  const cols = Math.ceil(figure.count / 2);
  const parts = [];
  for (let i = 0; i < figure.count; i += 1) {
    const col = Math.floor(i / 2);
    const cx = 20 + col * step;
    const cy = i % 2 === 0 ? 20 : 54;
    const leftOver = figure.count % 2 === 1 && i === figure.count - 1;
    parts.push(leftOver
      ? `<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="currentColor" stroke-width="3"/>`
      : `<circle cx="${cx}" cy="${cy}" r="12" fill="currentColor"/>`);
  }
  return `<svg class="number-line" style="max-width: ${Math.max(cols * step + 8, 120)}px" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * step + 8} 74" role="img" aria-label="${esc(figure.description)}">${parts.join('')}</svg>`;
}

// One entry point for every picture a lesson can ask for.
export function figureSvg(figure) {
  if (figure.kind === 'beacon-towers') return beaconOverviewSvg();
  if (figure.kind === 'ten-frames') return tenFramesSvg(figure);
  if (figure.kind === 'pairs') return pairsSvg(figure);
  if (figure.kind === 'number-line') return numberLineSvg(figure);
  throw new Error(`Unknown figure kind ${figure.kind}`);
}
