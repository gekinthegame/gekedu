// An invented, plainly labelled TEST lesson in the lesson format, and a stand-in for the author's
// own print template. Used only by the lesson format tests. Nothing here is curriculum.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkBundle } from '../../tools/check-bundle.mjs';
import { checkLesson } from '../../tools/lesson/check.mjs';
import { itemsOf } from '../../tools/lesson/draws.mjs';
import { TYPES, printParts, answerSpaces } from '../../tools/lesson/marking.mjs';
import { ROOT } from './server.mjs';

export const STANDIN = path.join(ROOT, 'harness', 'fixtures', 'standin', '1');
const LINE = { kind: 'number-line', min: 20, max: 30, step: 1, labels: [20, 30] };
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const number = (id, prompt, more = {}) => ({ id, type: 'number-entry', prompt, data: { maxDigits: 2 }, ...more });
const options = (...labels) => ({ options: labels.map((label, i) => ({ id: `o${i + 1}`, label })) });

function gamePin() {
  const { manifest, manifestSha256 } = checkBundle(STANDIN);
  return { bundleId: manifest.id, version: manifest.version, manifestSha256, itemTypes: manifest.itemTypes, roles: manifest.roles };
}

function questions() {
  return [
    number('w-gp1', 'TEST QUESTION 1: What number is point P?', { hint: 'TEST HINT: count the jumps from 20.', figure: { ...LINE, point: { name: 'P', at: 26 }, description: 'TEST DESCRIPTION: a line from 20 to 30. Point P is six jumps right of 20.' } }),
    { id: 'w-gp2', type: 'multi-field', prompt: 'TEST QUESTION 2: Fill in each box about 53.', data: { fields: [
      { id: 'lower', label: 'TEST LABEL: the ten below', kind: 'number', maxDigits: 2 },
      { id: 'upper', label: 'TEST LABEL: the ten above', kind: 'number', maxDigits: 2, unit: 'TEST UNIT' },
      { id: 'sum', label: 'TEST LABEL: an addition for 8 and 7', kind: 'equation' },
      { id: 'words', label: 'TEST LABEL: 53 in words', kind: 'number-words' },
    ] } },
    { id: 'w-ip1', type: 'choose-one', prompt: 'TEST QUESTION 3: Which is the TEST CHOICE?', data: options('TEST CHOICE A', 'TEST CHOICE B', 'TEST CHOICE C') },
    { id: 'w-ip2', type: 'choose-many', prompt: 'TEST QUESTION 4: Choose ALL the even TEST CHOICES.', data: options('12', '15', '18', '21') },
    { id: 'w-ip3', type: 'number-words', prompt: 'TEST QUESTION 5: Write 345 in words.', data: {} },
    number('w-ip4', 'TEST QUESTION 6: Write a number that rounds to 40 and is below 40.', { data: { maxDigits: 2, unit: 'TEST UNIT' } }),
    { id: 'w-ip5', type: 'build-number', prompt: 'TEST QUESTION 7: Build two hundred thirty-four.', data: { shown: 'words', pieces: ['hundreds', 'tens', 'ones'], caps: { hundreds: 9, tens: 20, ones: 20 } } },
    { id: 'w-ae1', type: 'value-and-written', prompt: 'TEST QUESTION 8: TEST PERSON rounded 43 to 50. Find the true answer and explain.', data: { maxDigits: 2, valueLabel: 'TEST LABEL: 43 rounded', writtenLabel: 'TEST LABEL: explain' } },
    { id: 'w-ext1', type: 'written', prompt: 'TEST QUESTION 9: Explain how you round.', data: {} },
    ...range(1, 4).map((n) => number(`g-n${n}`, `TEST GAME QUESTION ${n}: What is ${n} more than 40?`)),
    { id: 'g-b1', type: 'build-number', prompt: 'TEST GAME QUESTION 5: Build 120 + 7.', data: { shown: 'expanded', pieces: ['hundreds', 'tens', 'ones'], caps: { hundreds: 3, tens: 15, ones: 15 } } },
    { id: 'c-m1', type: 'choose-many', prompt: 'TEST CHECK QUESTION A: Choose ALL the odd TEST CHOICES.', data: options('31', '32', '33') },
    { id: 'c-w1', type: 'number-words', prompt: 'TEST CHECK QUESTION B: Write 21 in words.', data: {} },
    { id: 'c-f1', type: 'multi-field', prompt: 'TEST CHECK QUESTION C: Fill in the box about 77.', data: { fields: [{ id: 'near', label: 'TEST LABEL: the nearest ten', kind: 'number', maxDigits: 2 }] } },
  ];
}

function entries() {
  const told = (answer) => ({ answer, explanation: 'TEST EXPLANATION.' });
  const out = {
    'w-gp1': told({ is: 26 }),
    'w-gp2': told({ lower: { is: 50 }, upper: { is: 60 }, sum: { operator: '+', numbers: [8, 7, 15], sample: '8 + 7 = 15' }, words: { words: 'fifty-three' } }),
    'w-ip1': told('o2'),
    'w-ip2': told(['o1', 'o3']),
    'w-ip3': told({ words: 'three hundred forty-five' }),
    'w-ip4': told({ from: 35, to: 39 }),
    'w-ip5': told(234),
    'w-ae1': { ...told({ is: 40 }), guide: ['TEST GUIDE: says 43 rounds to 40.', 'TEST GUIDE: counts the jumps.'], sample: 'TEST SAMPLE: 43 is 3 jumps from 40.' },
    'w-ext1': { guide: ['TEST GUIDE: names the two tens.'] },
    'g-b1': told(127),
    'c-m1': told(['o1', 'o3']),
    'c-w1': told({ words: 'twenty-one' }),
    'c-f1': told({ near: { is: 80 } }),
  };
  for (const n of range(1, 4)) out[`g-n${n}`] = told({ is: 40 + n });
  for (const n of range(1, 8)) out[`g-fam/r${n}`] = told({ is: 20 + n });
  for (const n of range(1, 12)) out[`c-fam/r${n}`] = told({ is: 50 + n });
  return out;
}

/** A complete TEST lesson: every item type, both figure kinds, a pinned game, pools drawn more than once. */
export function baseLesson() {
  const lesson = {
    format: 1, lessonId: 'grade-2/math/test-lesson', version: 1, grade: 2, subject: 'math', map: 1, position: 4,
    title: 'TEST LESSON: invented content for the checker', skillId: 'test.math.rounding', standard: 'math/MA.2.NSO.1.4',
    prerequisites: ['math/MA.2.NSO.1.3'], habits: ['math/MA.K12.MTR.4.1'], themeExempt: 'lesson-format-test', game: gamePin(), video: null,
    teaching: {
      goal: [{ id: 't-goal', kind: 'text', text: 'TEST GOAL: I can do the TEST THING.' }, { id: 't-word', kind: 'vocabulary', term: 'TEST WORD', meaning: 'TEST MEANING of the word.' }],
      teach: [{ id: 't-idea', kind: 'text', text: 'TEST IDEA: look at the line from 20 to 30.', figure: { ...LINE, description: 'TEST DESCRIPTION: a line from 20 to 30 with a mark at every one.' } }, { id: 't-list', kind: 'list', items: ['TEST POINT one.', 'TEST POINT two.'] }],
      worked: [{ id: 't-step1', kind: 'step', text: 'TEST WORKED STEP: 37 is 3 jumps from 40, so 37 rounds to 40.' }, { id: 't-step2', kind: 'step', text: 'TEST WORKED STEP: these blocks show 234.', figure: { kind: 'base-ten', hundreds: 2, tens: 3, ones: 4, description: 'TEST DESCRIPTION: 2 hundreds, 3 tens and 4 ones.' } },
        { id: 't-step3', kind: 'step', text: 'TEST WORKED STEP: these frames show 8 and 2 more, then 4.', figure: { kind: 'ten-frames', frames: [{ filled: 8, ringed: 2 }, { filled: 4, ringed: 0 }], description: 'TEST DESCRIPTION: Two ten-frames. First frame: 8 filled dots and 2 ringed dots. Second frame: 4 filled dots.' } },
        { id: 't-step4', kind: 'step', text: 'TEST WORKED STEP: these dots are in pairs.', figure: { kind: 'pairs', count: 11, description: 'TEST DESCRIPTION: 11 dots drawn in pairs: 5 pairs, and 1 dot with no partner.' } }],
    },
    questions: questions(),
    families: [
      { id: 'g-fam', type: 'number-entry', prompt: 'TEST GAME FAMILY: What is 10 more than {n}?', data: { maxDigits: 2 }, rows: range(1, 8).map((n) => ({ id: `r${n}`, values: { n: 10 + n } })) },
      { id: 'c-fam', type: 'number-entry', prompt: 'TEST CHECK FAMILY: What is 10 less than {n}?', data: { maxDigits: 2 }, rows: range(1, 12).map((n) => ({ id: `r${n}`, values: { n: 60 + n } })) },
    ],
    pools: { 'game-pool': range(1, 8).map((n) => `g-fam/r${n}`), 'check-pool': range(1, 12).map((n) => `c-fam/r${n}`) },
    worksheet: { guided: ['w-gp1', 'w-gp2'], independent: ['w-ip1', 'w-ip2', 'w-ip3', 'w-ip4', 'w-ip5'], apply: ['w-ae1'], extension: ['w-ext1'] },
    stages: [
      { name: 'stage-1', scene: 'test-scene', segments: [{ role: 'main', draw: { named: ['g-n1'] } }, { role: 'main', draw: { pool: 'game-pool', count: 4 } }, { role: 'bonus', draw: { named: ['g-b1'] } }, { role: 'main', draw: { pool: 'game-pool', count: 4 } }] },
      { name: 'stage-2', segments: [{ role: 'main', draw: { named: ['g-n2', 'g-n3', 'g-n4'] } }] },
    ],
    checks: {
      mastery: { passPercent: 80, draws: [{ pool: 'check-pool', count: 6 }, { named: ['c-m1', 'c-w1'] }] },
      review: { passPercent: 75, draws: [{ pool: 'check-pool', count: 4 }, { named: ['c-f1'] }] },
    },
    print: { student: ['print/student.html', 'print/student-large.html'], guide: 'print/parent-guide.html' },
  };
  return { lesson, key: { format: 1, lessonId: lesson.lessonId, version: 1, entries: entries() } };
}

const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const part = (role, text, tag = 'span') => `<${tag} data-part="${role}">${esc(text)}</${tag}>`;

const dot = (kind, cx, cy, more = '') => `<circle data-dot="${kind}"${more} cx="${cx}" cy="${cy}" r="7" ${kind === 'ringed' || kind === 'left-over' ? 'fill="none" stroke="#000"' : 'fill="#000"'}/>`;
function drawFrames(f, label) {
  const frames = f.frames.map((frame, n) => {
    const place = (i) => [10 + n * 120 + (i % 5) * 20, 10 + Math.floor(i / 5) * 20];
    const boxes = range(0, 9).map((i) => `<rect data-box="${i + 1}" x="${place(i)[0]}" y="${place(i)[1]}" width="20" height="20" fill="none" stroke="#000"/>`);
    const dots = range(0, frame.filled + frame.ringed - 1).map((i) => dot(i < frame.filled ? 'filled' : 'ringed', place(i)[0] + 10, place(i)[1] + 10));
    return `<g data-frame="${n + 1}">${[...boxes, ...dots].join('')}</g>`;
  });
  return `<svg data-figure="ten-frames" ${label} viewBox="0 0 500 60">${frames.join('')}</svg>`;
}
function drawPairs(f, label) {
  const pairs = Math.floor(f.count / 2);
  const dots = range(1, pairs).flatMap((c) => [dot('paired', 20 + (c - 1) * 30, 20, ` data-column="${c}" data-row="top"`), dot('paired', 20 + (c - 1) * 30, 50, ` data-column="${c}" data-row="bottom"`)]);
  if (f.count % 2 === 1) dots.push(dot('left-over', 20 + pairs * 30, 20, ` data-column="${pairs + 1}" data-row="top"`));
  return `<svg data-figure="pairs" ${label} viewBox="0 0 420 70">${dots.join('')}</svg>`;
}

export function drawFigure(f) {
  const label = `role="img" aria-label="${esc(f.description)}"`;
  if (f.kind === 'ten-frames') return drawFrames(f, label);
  if (f.kind === 'pairs') return drawPairs(f, label);
  if (f.kind === 'base-ten') return `<div data-figure="base-ten" ${label}>${['hundreds', 'tens', 'ones'].map((p) => `<i data-piece="${p}"></i>`.repeat(f[p])).join('')}</div>`;
  const x = (value) => 20 + ((value - f.min) / f.step) * 30;
  const ticks = range(0, (f.max - f.min) / f.step).map((i) => f.min + i * f.step).map((v) => `<line data-tick="${v}" x1="${x(v)}" x2="${x(v)}" y1="30" y2="50"/>`);
  const labels = f.labels.map((v) => `<text data-label="${v}" x="${x(v)}" y="70" text-anchor="middle">${v}</text>`);
  const point = f.point ? [`<circle data-point="${f.point.name}" cx="${x(f.point.at)}" cy="40" r="5"/>`, `<text data-point-name x="${x(f.point.at)}" y="20">${f.point.name}</text>`] : [];
  return `<svg data-figure="number-line" ${label} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80"><line x1="20" x2="${x(f.max)}" y1="40" y2="40"/>${[...ticks, ...labels, ...point].join('')}</svg>`;
}

function drawBlock(block) {
  const parts = block.kind === 'list' ? `<ul>${block.items.map((t) => part('item', t, 'li')).join('')}</ul>` : block.kind === 'vocabulary' ? `${part('term', block.term, 'b')} ${part('meaning', block.meaning)}` : part(block.kind, block.text, 'p');
  return `<div data-block="${block.id}">${parts}${block.figure ? drawFigure(block.figure) : ''}</div>`;
}

function drawQuestion(item, number) {
  const spaces = answerSpaces(item);
  const space = (name = '') => `<span data-answer-space${name ? `="${name}"` : ''}></span>`;
  let named = 0;
  const body = printParts(item).map(([role, text]) => {
    const tail = (role === 'field-label' || role === 'value-label' || role === 'written-label') && Array.isArray(spaces) ? space(spaces[named++]) : '';
    return part(role, text, role === 'prompt' ? 'p' : 'span') + tail;
  });
  return `<div data-question="${item.identity}" data-number="${number}">${part('number', `${number}.`)}${body.join('')}${item.hint ? part('hint', item.hint, 'p') : ''}${item.figure ? drawFigure(item.figure) : ''}${spaces === 'some' ? space() : ''}</div>`;
}

const page = (title, body) => `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="sheet.css"></head>\n<body>\n<h1>${title}</h1>\n${body}\n</body></html>\n`;
const section = (name, inner) => `<section data-section="${name}">\n${inner.join('\n')}\n</section>`;

/** The print pages a careful author's template would make from the lesson and key. */
export function renderPages({ lesson, key }) {
  const items = itemsOf(lesson);
  const sheet = (title) => page(title, [
    '<p>TEST NAME LINE: ________</p>',
    ...['goal', 'teach', 'worked'].map((s) => section(s, lesson.teaching[s].map(drawBlock))),
    ...['guided', 'independent', 'apply', 'extension'].filter((s) => s in lesson.worksheet).map((s) => section(s, lesson.worksheet[s].map((id, i) => drawQuestion(items.get(id), i + 1)))),
  ].join('\n'));
  const answer = (id) => {
    const entry = key.entries[id];
    const answers = TYPES[items.get(id).type].answers(items.get(id), entry).map((a) => `<span data-part="answer"${a.field ? ` data-field="${a.field}"` : ''}>${esc(a.text)}</span>`);
    const rest = [...('explanation' in entry ? [part('explanation', entry.explanation, 'p')] : []), ...(entry.guide ?? []).map((g) => part('guide', g, 'li')), ...('sample' in entry ? [part('sample', entry.sample, 'p')] : [])];
    return `<div data-answer="${id}">${[...answers, ...rest].join('')}</div>`;
  };
  const worksheet = ['guided', 'independent', 'apply', 'extension'].flatMap((s) => lesson.worksheet[s] ?? []);
  const pages = { 'print/sheet.css': 'body { font-family: sans-serif; }\n', [lesson.print.guide]: page('TEST PARENT GUIDE', worksheet.map(answer).join('\n')) };
  for (const [i, rel] of lesson.print.student.entries()) pages[rel] = sheet(`TEST STUDENT SHEET ${i + 1}`);
  return pages;
}

/**
 * Writes a lesson folder to a temporary place.
 * @param {(f: { lesson: object, key: object }) => void} [change] changes the lesson before its pages are made
 * @param {(pages: Record<string, string>, f: object) => void} [changePages] changes the finished pages
 * @returns {string} the folder
 */
export function writeLesson(change = () => {}, changePages = () => {}) {
  const f = baseLesson();
  change(f);
  let pages = {};
  try { pages = renderPages(f); } catch { pages = {}; }
  const files = { 'lesson.json': `${JSON.stringify(f.lesson, null, 2)}\n`, 'key.json': `${JSON.stringify(f.key, null, 2)}\n`, ...pages };
  changePages(files, f);
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-lesson-'));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

/** Builds a changed lesson, checks it, and removes the folder. */
export function checked(change, changePages, options = {}) {
  const dir = writeLesson(change, changePages);
  try { return checkLesson(dir, options); } finally { rmSync(dir, { recursive: true, force: true }); }
}
