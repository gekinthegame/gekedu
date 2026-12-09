// The register of figure kinds (docs/LESSON_FORMAT.md section 3.6). A kind has three things: its
// data rules, its description rule, and a print verifier that reads the marked drawing on a print
// page and confirms it shows the lesson's data. The verifier reads the drawing's marked structure
// and coordinates, not its pixels.
import { fields, isText, isList, whole, distinct, norm, mentionsNumber } from './shapes.mjs';
import { elementsIn, textOf, isElement } from './html.mjs';
import { DOT_FIGURES } from './figures-dots.mjs';
import { wordsValue, countsOf } from './words.mjs';

const number = (text) => (/^-?\d+(\.\d+)?$/.test(String(text ?? '').trim()) ? Number(text) : null);
const marked = (root, attr) => elementsIn(root).filter((el) => attr in el.attrs);
const ticksOf = (f) => Array.from({ length: (f.max - f.min) / f.step + 1 }, (_, i) => f.min + i * f.step);

function numberLineData(bad, where, f) {
  if (!fields(bad, where, f, ['kind', 'description', 'min', 'max', 'step', 'labels'], ['point'])) return;
  const ends = whole(f.min, 0, 1_000_000) && whole(f.max, 0, 1_000_000) && whole(f.step, 1, 1_000_000) && f.min < f.max;
  if (!ends || (f.max - f.min) % f.step !== 0 || (f.max - f.min) / f.step > 100) { bad(`${where}: a number line needs whole numbers min below max, and a step that divides the line into at most 100 parts`); return; }
  const ticks = ticksOf(f);
  const fine = isList(f.labels, 0, 101) && f.labels.every((v) => ticks.includes(v)) && distinct(f.labels) && f.labels.every((v, i) => i === 0 || v > f.labels[i - 1]);
  if (!fine) bad(`${where}: labels must list marks of the line, each once, from lowest to highest`);
  if ('point' in f && fields(bad, `${where} point`, f.point, ['name', 'at'])) {
    if (typeof f.point.name !== 'string' || !/^[B-HJ-Z]$/.test(f.point.name)) bad(`${where} point: name must be one capital letter, not A or I (they are also words)`);
    if (!whole(f.point.at, f.min, f.max)) bad(`${where} point: "at" must be a whole number on the line`);
  }
}
const COUNT = '(\\d+|[a-z]+(?:-[a-z]+)?)';
const valueOf = (text) => (text === undefined ? null : /^\d+$/.test(text) ? Number(text) : wordsValue(text));
const WHOLE = '(0|[1-9]\\d*)';
const FORM = new RegExp(`^(?:(?:at|on) ${WHOLE}|${COUNT} (?:${COUNT}-unit )?jumps?(?: of ${COUNT}(?: each)?)? (?:(?:to the )?(right|left) of|(after|before)) ${WHOLE})$`);
/**
 * Every sentence of the description that names the point, each a true placing or not. Sentences
 * are cut first, at ". ", "; ", "! ", "? " and the end; a question is not a placing. A sentence names the point when it holds
 * the point's letter as a word of its own, or "point" before the letter in any case. Such a
 * sentence must be, from its first word to its last, "Point P is" (or "sits") and one of the two
 * forms (docs/LESSON_FORMAT_SPEC.md section 3): "at 20", or "six jumps of 10 to the right of 0".
 * A jump with no size is a jump of one, and may only be written so where the marks are one apart.
 */
function placingsOf(f) {
  const name = f.point.name;
  const named = new RegExp(`(^|[^A-Za-z])${name}(?![A-Za-z])|[Pp][Oo][Ii][Nn][Tt][Ss]?\\s*${name.toLowerCase()}(?![A-Za-z])`);
  const lead = new RegExp(`^[Pp]oint ${name} (?:is|sits) `);
  const drawn = [f.min, f.max, ...f.labels];
  const cut = norm(f.description).split(/([.;!?])(?:\s|$)/);
  const sentences = cut.filter((_, i) => i % 2 === 0).map((words, i) => (cut[2 * i + 1] === '?' ? `${words}?` : words).trim());
  return sentences.filter((sentence) => named.test(sentence)).map((sentence) => {
    const read = lead.test(sentence) ? FORM.exec(sentence.replace(lead, '')) : null;
    if (!read) return false;
    const [, at, count, unitSize, ofSize, side, order, anchor] = read;
    if (at !== undefined) return Number(at) === f.point.at;
    const sized = unitSize !== undefined || ofSize !== undefined;
    const size = unitSize !== undefined && ofSize !== undefined ? null : sized ? valueOf(unitSize ?? ofSize) : f.step === 1 ? 1 : null;
    const jumps = valueOf(count);
    const sign = side === 'right' || order === 'after' ? 1 : -1;
    return jumps > 0 && size > 0 && drawn.includes(Number(anchor)) && Number(anchor) + sign * jumps * size === f.point.at;
  });
}
function numberLineDescription(bad, where, f) {
  for (const end of [f.min, f.max]) if (!mentionsNumber(f.description, end)) bad(`${where}: the description must say where the line ends (${end})`);
  if (!f.point) return;
  const name = f.point.name;
  const placings = placingsOf(f);
  if (placings.length === 0) bad(`${where}: the description must name point ${name} and say where it sits, in a sentence of its own: "Point ${name} is at <its whole number>." or "Point ${name} is <count> jumps of <size> to the right of <a number drawn on the line>." (or left)`);
  else if (placings.includes(false)) bad(`${where}: a sentence that names point ${name} is not a true placing in one of the two forms. Such a sentence must be, from its first word to its last, "Point ${name} is at <its whole number>" or "Point ${name} is <count> jumps of <size> to the right (or left) of <a number drawn on the line>"`);
}
/** The ticks of a drawn number line, each with the place it is drawn at, or a sentence saying what is wrong. */
function drawnTicks(svg, f) {
  const ticks = marked(svg, 'data-tick').map((el) => ({ value: number(el.attrs['data-tick']), x: number(el.attrs.x1), x2: number(el.attrs.x2) }));
  const wanted = ticksOf(f);
  if (ticks.map((t) => t.value).join() !== wanted.join()) return `the marks drawn are ${ticks.map((t) => t.value).join(', ') || 'none'}; the lesson's line has ${wanted.join(', ')}`;
  if (ticks.some((t) => t.x === null || t.x !== t.x2)) return 'every mark must be an upright line with x1 and x2';
  const gap = ticks[1].x - ticks[0].x;
  const even = gap > 0 && ticks.every((t, i) => Math.abs(t.x - (ticks[0].x + i * gap)) <= gap * 0.02);
  return even ? { ticks, gap } : 'the marks are not drawn evenly from left to right';
}
function numberLineVerify(svg, f) {
  const out = [];
  if (svg.tag !== 'svg') return ['a number line must be drawn as an svg'];
  if ([svg, ...elementsIn(svg)].some((el) => 'transform' in el.attrs)) out.push('a drawn number line may not use transform (its places could not be read)');
  const drawn = drawnTicks(svg, f);
  if (typeof drawn === 'string') return [...out, drawn];
  const { ticks, gap } = drawn;
  const placeOf = (value) => ticks[0].x + ((value - f.min) / f.step) * gap;
  const labels = marked(svg, 'data-label');
  if (labels.map((el) => el.attrs['data-label']).join() !== f.labels.join()) out.push(`the labels drawn are ${labels.map((el) => el.attrs['data-label']).join(', ') || 'none'}; the lesson's are ${f.labels.join(', ') || 'none'}`);
  for (const el of labels) {
    const value = number(el.attrs['data-label']);
    const x = number(el.attrs.x);
    if (norm(textOf(el)) !== String(value)) out.push(`the label for ${value} reads "${norm(textOf(el))}"`);
    if (value === null || x === null || Math.abs(x - placeOf(value)) >= gap / 2) out.push(`the label ${el.attrs['data-label']} is not drawn at its own mark`);
  }
  const points = marked(svg, 'data-point');
  const names = marked(svg, 'data-point-name');
  if (points.length !== (f.point ? 1 : 0)) out.push(f.point ? `point ${f.point.name} must be drawn exactly once` : 'a point is drawn that the lesson does not have');
  else if (f.point) {
    const cx = number(points[0].attrs.cx);
    if (points[0].attrs['data-point'] !== f.point.name) out.push(`the point is named ${points[0].attrs['data-point']}; the lesson's is ${f.point.name}`);
    if (cx === null || Math.abs(cx - placeOf(f.point.at)) > gap * 0.1) out.push(`point ${f.point.name} is not drawn where the lesson puts it`);
  }
  if (names.some((el) => !f.point || norm(textOf(el)) !== f.point.name)) out.push('a point name is drawn that is not the lesson\'s');
  const stray = elementsIn(svg).filter((el) => el.tag === 'text' && !('data-label' in el.attrs) && !('data-point-name' in el.attrs));
  if (stray.length > 0) out.push(`the drawing has words that are not the lesson's labels: "${norm(textOf(stray[0]))}"`);
  return out;
}

const PIECES = ['hundreds', 'tens', 'ones'];
function baseTenData(bad, where, f) {
  if (!fields(bad, where, f, ['kind', 'description', ...PIECES])) return;
  if (!whole(f.hundreds, 0, 9) || !whole(f.tens, 0, 30) || !whole(f.ones, 0, 30) || f.hundreds + f.tens + f.ones === 0) bad(`${where}: a base-ten picture needs hundreds (0 to 9), tens and ones (0 to 30), and at least one piece`);
}
/** Each count is held to its own piece: "2 hundreds" for two hundreds, and no other count of hundreds. */
function baseTenDescription(bad, where, f) {
  for (const piece of PIECES) {
    const given = countsOf(f.description, `${piece.slice(0, -1)}s?`);
    if (f[piece] > 0 && !given.includes(f[piece])) bad(`${where}: the description must say how many ${piece} are drawn (${f[piece]})`);
    if (given.some((n) => n !== f[piece])) bad(`${where}: the description gives ${given.find((n) => n !== f[piece])} ${piece}; the picture has ${f[piece]}`);
  }
}
function baseTenVerify(root, f) {
  const out = [];
  const pieces = marked(root, 'data-piece').map((el) => el.attrs['data-piece']);
  for (const piece of PIECES) {
    const count = pieces.filter((p) => p === piece).length;
    if (count !== f[piece]) out.push(`${count} ${piece} are drawn; the lesson has ${f[piece]}`);
  }
  if (pieces.some((p) => !PIECES.includes(p))) out.push('a piece is drawn that is not hundreds, tens or ones');
  if (norm(textOf(root)) !== '') out.push(`the drawing has words that the lesson's picture does not: "${norm(textOf(root))}"`);
  return out;
}

export const FIGURES = Object.freeze({
  'number-line': { data: numberLineData, description: numberLineDescription, verify: numberLineVerify },
  'base-ten': { data: baseTenData, description: baseTenDescription, verify: baseTenVerify },
  ...DOT_FIGURES,
});
export const FIGURE_KINDS = Object.freeze(Object.keys(FIGURES));

/** The data rules of one figure's kind. */
export function figureDataProblems(bad, where, figure) {
  const kind = figure?.kind;
  if (!Object.hasOwn(FIGURES, kind ?? '')) bad(`${where}: "${kind}" is not a registered figure kind (${FIGURE_KINDS.join(', ')})`);
  else FIGURES[kind].data(bad, where, figure);
}

/** The description rule of one figure's kind. Only a figure whose data is sound is looked at. */
export function figureDescriptionProblems(bad, where, figure) {
  const unsound = [];
  figureDataProblems((message) => unsound.push(message), where, figure);
  if (unsound.length > 0) return;
  if (!isText(figure.description, 400)) bad(`${where}: a figure needs a description in words`);
  else FIGURES[figure.kind].description(bad, where, figure);
}

/** A drawn figure on a print page against the lesson's figure. */
export function verifyDrawing(el, figure) {
  if (!isElement(el)) return ['is not an element'];
  const out = [];
  if (el.attrs['data-figure'] !== figure.kind) return [`is marked as "${el.attrs['data-figure']}"; the lesson's figure is a ${figure.kind}`];
  if (el.attrs.role !== 'img' || norm(el.attrs['aria-label'] ?? '') !== norm(figure.description)) out.push('must have role="img" and the lesson\'s description as its aria-label, word for word');
  return [...out, ...FIGURES[figure.kind].verify(el, figure)];
}
