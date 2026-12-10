// Draws a lesson's figures on the device from the lesson's own figure data
// (docs/LESSON_FORMAT.md section 3.6): a number line, ten-frames, dots in pairs, base-ten blocks.
// Each drawing carries the author's description as its text alternative, and the description is
// also written under it, so nothing depends on seeing the drawing. A kind this file does not know
// is shown by its description alone.
import { h } from './ui.js';

const SVG = 'http://www.w3.org/2000/svg';
/** An SVG element with its attributes and children. Text is set as text. */
function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  for (const child of children.flat()) el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  return el;
}
const drawing = (width, height, kind, parts) => s('svg', { viewBox: `0 0 ${width} ${height}`, class: `figure-drawing figure-${kind}`, 'aria-hidden': 'true', focusable: 'false' }, parts);

/** Drawing units for each label of a number line, and how wide one unit is kept on the screen, so a label is never drawn small. */
const LABEL_ROOM = 34;
const REM_PER_UNIT = 0.053125;

function numberLine(f) {
  // A line with many labels is drawn wider, not smaller (audit finding L3a-V2); it slides inside its box.
  const width = Math.max(640, 60 + f.labels.length * LABEL_ROOM);
  const [left, right, y] = [30, width - 30, 62];
  const count = (f.max - f.min) / f.step;
  const x = (value) => left + ((value - f.min) / (f.max - f.min)) * (right - left);
  const parts = [s('line', { x1: left, y1: y, x2: right, y2: y, class: 'line' })];
  for (let i = 0; i <= count; i += 1) {
    const value = f.min + i * f.step;
    const labelled = f.labels.includes(value);
    parts.push(s('line', { x1: x(value), y1: y - (labelled ? 10 : 6), x2: x(value), y2: y + (labelled ? 10 : 6), class: 'tick' }));
    if (labelled) parts.push(s('text', { x: x(value), y: y + 30, class: 'label' }, value));
  }
  if (f.point) parts.push(s('circle', { cx: x(f.point.at), cy: y, r: 7, class: 'point' }), s('text', { x: x(f.point.at), y: y - 20, class: 'point-name' }, f.point.name));
  const svg = drawing(width, 104, 'number-line', parts);
  svg.style.minWidth = `${width * REM_PER_UNIT}rem`;
  return svg;
}

/** A dot: filled, or a ring when it is drawn as an outline. */
const dot = (cx, cy, r, ring) => s('circle', { cx, cy, r, class: ring ? 'dot ring' : 'dot' });

function tenFrames(f) {
  const [cell, gap] = [34, 26];
  const parts = [];
  f.frames.forEach((frame, n) => {
    const left = 4 + n * (5 * cell + gap);
    for (let i = 0; i < 10; i += 1) {
      const [cx, cy] = [left + (i % 5) * cell, 4 + Math.floor(i / 5) * cell];
      parts.push(s('rect', { x: cx, y: cy, width: cell, height: cell, class: 'cell' }));
      if (i < frame.filled + frame.ringed) parts.push(dot(cx + cell / 2, cy + cell / 2, 11, i >= frame.filled));
    }
  });
  return drawing(f.frames.length * (5 * cell + gap) - gap + 8, 2 * cell + 8, 'ten-frames', parts);
}

function pairs(f) {
  const step = 34;
  const columns = Math.ceil(f.count / 2);
  const parts = [];
  for (let i = 0; i < f.count; i += 1) {
    const alone = f.count % 2 === 1 && i === f.count - 1;
    parts.push(dot(20 + Math.floor(i / 2) * step, 20 + (i % 2) * step, 11, alone));
  }
  return drawing(Math.max(columns, 1) * step + 6, 2 * step + 6, 'pairs', parts);
}

function baseTen(f) {
  const u = 8;
  const parts = [];
  let x = 4;
  for (let i = 0; i < f.hundreds; i += 1) { parts.push(s('rect', { x, y: 4, width: 10 * u, height: 10 * u, class: 'flat' })); x += 10 * u + 8; }
  for (let i = 0; i < f.tens; i += 1) { parts.push(s('rect', { x, y: 4, width: u, height: 10 * u, class: 'rod' })); x += u + 5; }
  x += f.tens ? 6 : 0;
  for (let i = 0; i < f.ones; i += 1) parts.push(s('rect', { x: x + Math.floor(i / 10) * (u + 4), y: 4 + (i % 10) * u, width: u, height: u, class: 'one' }));
  return drawing(x + Math.ceil(f.ones / 10) * (u + 4) + 4, 10 * u + 8, 'base-ten', parts);
}

const KINDS = { 'number-line': numberLine, 'ten-frames': tenFrames, pairs, 'base-ten': baseTen };

/**
 * @param {object | undefined} figure a figure from the lesson, or nothing
 * @returns {HTMLElement | null} the drawing with its description under it
 */
export function figureOf(figure) {
  if (!figure) return null;
  const draw = Object.hasOwn(KINDS, figure.kind) ? KINDS[figure.kind] : null;
  // On a narrow screen the drawing keeps a readable size and slides sideways inside its own box
  // (audit finding L3a-V1); the box can be reached and slid with the keyboard.
  const box = draw ? h('div', { class: 'figure-scroll', tabindex: '0', role: 'group', 'aria-label': 'Drawing. The words under it say the same.' }, draw(figure)) : null;
  return h('figure', { class: 'worksheet-figure', 'data-kind': figure.kind }, box, h('figcaption', {}, figure.description));
}
