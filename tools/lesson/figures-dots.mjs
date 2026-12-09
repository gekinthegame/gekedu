// Two figure kinds made of dots, asked for by the curriculum author (Clapp0017): ten-frames and
// pairs. Each has its data rules, its description rule and a print verifier that reads the marked
// drawing's structure and coordinates (docs/LESSON_FORMAT_SPEC.md section 3).
import { fields, isList, whole, norm } from './shapes.mjs';
import { elementsIn, textOf } from './html.mjs';
import { countsOf } from './words.mjs';

const number = (text) => (/^-?\d+(\.\d+)?$/.test(String(text ?? '').trim()) ? Number(text) : null);
const marked = (root, attr) => elementsIn(root).filter((el) => attr in el.attrs);
const near = (a, b, slack) => a !== null && b !== null && Math.abs(a - b) <= slack;
/** A dot that reads without colour: a ringed one is an outline only, any other is filled in. */
const outline = (el) => el.attrs.fill === 'none' && (el.attrs.stroke ?? 'none') !== 'none';
const solid = (el) => el.attrs.fill !== 'none';
/** What every drawing of dots must be before its dots are looked at. */
function drawingProblems(svg) {
  if (svg.tag !== 'svg') return ['must be drawn as an svg'];
  const out = [];
  if ([svg, ...elementsIn(svg)].some((el) => 'transform' in el.attrs)) out.push('may not use transform (its places could not be read)');
  if (norm(textOf(svg)) !== '') out.push(`has words that the lesson's picture does not: "${norm(textOf(svg))}"`);
  return out;
}

function framesData(bad, where, f) {
  if (!fields(bad, where, f, ['kind', 'description', 'frames'])) return;
  const fine = isList(f.frames, 1, 4) && f.frames.every((fr) => fr !== null && typeof fr === 'object' && Object.keys(fr).sort().join() === 'filled,ringed' && whole(fr.filled, 0, 10) && whole(fr.ringed, 0, 10) && fr.filled + fr.ringed <= 10);
  if (!fine) bad(`${where}: ten-frames needs 1 to 4 frames, each { "filled", "ringed" } with at most 10 dots together`);
}
/** The number of frames, then frame by frame the counts that are not zero: "8 filled", "2 ringed". */
function framesDescription(bad, where, f) {
  const frames = countsOf(f.description, '(?:ten-)?frames?');
  if (frames.length === 0 || frames.some((n) => n !== f.frames.length)) bad(`${where}: the description must say how many frames there are (${f.frames.length})`);
  for (const kind of ['filled', 'ringed']) {
    const wanted = f.frames.map((frame) => frame[kind]).filter((n) => n > 0);
    if (countsOf(f.description, kind).join() !== wanted.join()) bad(`${where}: the description must give, frame by frame, the ${kind} dots that are drawn (${wanted.join(', ') || 'none'}), as in "8 ${kind}"`);
  }
}
/** The ten boxes of one drawn frame, in two even rows of five, or a sentence saying what is wrong. */
function drawnBoxes(group) {
  const boxes = marked(group, 'data-box').map((el) => ({ n: el.attrs['data-box'], x: number(el.attrs.x), y: number(el.attrs.y), w: number(el.attrs.width), h: number(el.attrs.height) }));
  if (boxes.map((b) => b.n).join() !== '1,2,3,4,5,6,7,8,9,10') return 'must hold exactly ten boxes, marked 1 to 10 in order';
  if (boxes.some((b) => b.x === null || b.y === null || !(b.w > 0) || !(b.h > 0))) return 'every box needs x, y, width and height';
  const gap = boxes[1].x - boxes[0].x;
  const rows = boxes.every((b, i) => near(b.x, boxes[0].x + (i % 5) * gap, gap * 0.02) && near(b.y, i < 5 ? boxes[0].y : boxes[5].y, 0.01));
  return gap > 0 && rows && boxes[5].y > boxes[0].y ? boxes : 'the boxes are not two even rows of five, the first row above the second';
}
function frameProblems(group, frame, name) {
  const boxes = drawnBoxes(group);
  if (typeof boxes === 'string') return [`${name} ${boxes}`];
  const out = [];
  const dots = marked(group, 'data-dot');
  const wanted = [...Array(frame.filled).fill('filled'), ...Array(frame.ringed).fill('ringed')];
  const inBox = boxes.map((b) => dots.filter((d) => near(number(d.attrs.cx), b.x + b.w / 2, b.w * 0.1) && near(number(d.attrs.cy), b.y + b.h / 2, b.h * 0.1)));
  const placed = inBox.map((found) => (found.length === 1 ? found[0].attrs['data-dot'] : found.length === 0 ? '' : 'several'));
  if (placed.join() !== [...wanted, ...Array(10 - wanted.length).fill('')].join() || inBox.flat().length !== dots.length) out.push(`${name} must show ${frame.filled} filled dots in its first boxes, then ${frame.ringed} ringed dots, each centred in its own box, and no others`);
  if (dots.some((d) => (d.attrs['data-dot'] === 'ringed' ? !outline(d) : !solid(d)))) out.push(`${name}: a ringed dot must be an outline (fill="none" and a stroke) and a filled dot filled in, so they read without colour`);
  return out;
}
function framesVerify(svg, f) {
  const out = drawingProblems(svg);
  if (svg.tag !== 'svg') return out;
  const groups = marked(svg, 'data-frame');
  if (groups.map((g) => g.attrs['data-frame']).join() !== f.frames.map((_, i) => i + 1).join()) return [...out, `${groups.length} frame(s) are drawn; the lesson has ${f.frames.length}, marked 1 to ${f.frames.length} in order`];
  for (const [i, frame] of f.frames.entries()) out.push(...frameProblems(groups[i], frame, `frame ${i + 1}`));
  if (marked(svg, 'data-dot').length !== groups.reduce((sum, g) => sum + marked(g, 'data-dot').length, 0)) out.push('a dot is drawn outside every frame');
  return out;
}

function pairsData(bad, where, f) {
  if (fields(bad, where, f, ['kind', 'description', 'count']) && !whole(f.count, 0, 25)) bad(`${where}: pairs needs a count from 0 to 25`);
}
/** "11 dots … 5 pairs … 1 dot with no partner": the count, the pairs, and the dot left over when there is one. */
function pairsDescription(bad, where, f) {
  const odd = f.count % 2 === 1;
  const dots = countsOf(f.description, 'dots?');
  const pairs = countsOf(f.description, 'pairs?');
  if (!dots.includes(f.count) || dots.some((n) => n !== f.count && !(odd && n === 1))) bad(`${where}: the description must give the count as "${f.count} dots", and no other count of dots`);
  if (pairs.length === 0 || pairs.some((n) => n !== Math.floor(f.count / 2))) bad(`${where}: the description must give the number of pairs (${Math.floor(f.count / 2)})`);
  if (odd && (dots.filter((n) => n === 1).length < (f.count === 1 ? 2 : 1) || !/no partner|left over|left-over|alone/i.test(f.description))) bad(`${where}: the description must say that 1 dot has no partner`);
}
function pairsVerify(svg, f) {
  const out = drawingProblems(svg);
  if (svg.tag !== 'svg') return out;
  const pairs = Math.floor(f.count / 2);
  const dots = marked(svg, 'data-dot').map((el) => ({ el, kind: el.attrs['data-dot'], column: number(el.attrs['data-column']), row: el.attrs['data-row'], cx: number(el.attrs.cx), cy: number(el.attrs.cy) }));
  const places = dots.map((d) => `${d.kind} ${d.column} ${d.row}`).sort().join('; ');
  const wanted = [...Array.from({ length: pairs }, (_, i) => [`paired ${i + 1} top`, `paired ${i + 1} bottom`]).flat(), ...(f.count % 2 === 1 ? [`left-over ${pairs + 1} top`] : [])].sort().join('; ');
  if (places !== wanted) return [...out, `must show ${pairs} pair(s), one dot on top and one below in each of the first ${pairs} columns${f.count % 2 === 1 ? ', and one left-over dot alone on top of the next column' : ', and no left-over dot'}`];
  const at = (column, row) => dots.find((d) => d.column === column && d.row === row);
  const first = at(1, 'top');
  const gap = dots.some((d) => d.column === 2) ? at(2, 'top').cx - first.cx : 1;
  const bottom = at(1, 'bottom')?.cy ?? null;
  const placed = dots.every((d) => near(d.cx, first.cx + (d.column - 1) * gap, Math.abs(gap) * 0.02) && near(d.cy, d.row === 'top' ? first.cy : bottom, 0.01));
  if (dots.length > 0 && !(placed && gap > 0 && (bottom === null || bottom > first.cy))) out.push('the dots are not in even columns from left to right, two level rows, each pair one above the other');
  if (dots.some((d) => (d.kind === 'left-over' ? !outline(d.el) : !solid(d.el)))) out.push('the left-over dot must be an outline (fill="none" and a stroke) and paired dots filled in, so they read without colour');
  return out;
}

export const DOT_FIGURES = Object.freeze({
  'ten-frames': { data: framesData, description: framesDescription, verify: framesVerify },
  pairs: { data: pairsData, description: pairsDescription, verify: pairsVerify },
});
