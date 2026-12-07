// What a lesson screen says aloud and draws.
import { h } from './ui.js';

const SVG = 'http://www.w3.org/2000/svg';

// Narration: the instruction is read aloud, and can be replayed.
export const canSpeak = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
export function say(text) {
  if (!canSpeak() || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}
export const hush = () => { if (canSpeak()) window.speechSynthesis.cancel(); };

/** Base-ten blocks: a 10-by-10 square for each hundred, a rod of ten for each ten, a cube for each one. */
function baseTen(value) {
  const u = 9; // one unit cube, in SVG units
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const ones = value % 10;
  const svg = document.createElementNS(SVG, 'svg');
  const rect = (x, y, w, hgt, cls) => {
    const r = document.createElementNS(SVG, 'rect');
    for (const [k, v] of Object.entries({ x, y, width: w, height: hgt, class: cls })) r.setAttribute(k, v);
    svg.append(r);
  };
  let x = 0;
  const perRow = 5;
  const flatRows = Math.ceil(hundreds / perRow);
  for (let i = 0; i < hundreds; i += 1) {
    const fx = (i % perRow) * (u * 10 + 8);
    const fy = Math.floor(i / perRow) * (u * 10 + 8);
    for (let r = 0; r < 10; r += 1) for (let c = 0; c < 10; c += 1) rect(fx + c * u, fy + r * u, u, u, 'flat');
  }
  const flatsWide = Math.min(hundreds, perRow) * (u * 10 + 8);
  const top = 0;
  x = flatsWide + (hundreds ? 6 : 0);
  for (let i = 0; i < tens; i += 1) {
    for (let r = 0; r < 10; r += 1) rect(x, top + r * u, u, u, 'rod');
    x += u + 5;
  }
  x += tens ? 6 : 0;
  for (let i = 0; i < ones; i += 1) rect(x + (i % 3) * (u + 4), top + Math.floor(i / 3) * (u + 4), u, u, 'one');
  const onesWide = ones ? Math.min(ones, 3) * (u + 4) : 0;
  const width = Math.max(x + onesWide, u);
  const height = Math.max(flatRows * (u * 10 + 8), (tens || ones) ? u * 10 : u, u);
  svg.setAttribute('viewBox', `-2 -2 ${width + 4} ${height + 4}`);
  svg.setAttribute('class', 'base-ten');
  svg.setAttribute('role', 'img');
  // The label says what kind of picture this is, not the number: the number is often the answer.
  svg.setAttribute('aria-label', `Base-ten blocks: ${hundreds} hundreds squares, ${tens} tens rods, ${ones} single ones`);
  svg.style.maxWidth = `${Math.min(46, (width + 4) / 11)}rem`;
  return svg;
}
/** The picture for a question or teaching screen. The parent's preview uses this same function. */
export const picture = (visual) => (visual?.kind === 'base-ten' ? h('div', { class: 'visual' }, baseTen(visual.value)) : null);
