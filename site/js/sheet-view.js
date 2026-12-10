// Lays out a lesson's reading sheet for a person to read: the teaching in order, then one block per
// question with its choices or answer boxes, its answer and why. The words all come from the sheet
// (sheet-read.js reads them); the plain sheet itself stays on the page under this view.
// Left out of this view, and still in the plain sheet: each answer box's short code, how many
// digits a box takes, a picture's drawing numbers, and the answer key as its author typed it.
import { h as element } from './ui.js';
import { readSheet, answersByField, chosenOptions } from './sheet-read.js';

const TYPE = {
  'number-entry': 'the child types a number',
  'choose-one': 'the child picks one',
  'choose-many': 'the child picks every right one',
  'multi-field': 'several answer boxes',
  'value-and-written': 'a number, and an explanation the parent reads',
  written: 'a written answer the parent reads',
  'build-number': 'the child builds a number',
  'number-words': 'the child writes a number in words',
};
const TEACHING = { goal: 'Goal and preparation', teach: 'The idea', worked: 'Worked examples' };
const WORKSHEET = { guided: 'Worksheet: guided practice', independent: 'Worksheet: on your own', apply: 'Worksheet: apply and explain', extension: 'Worksheet: extension' };
const DRAWN = 'Questions the checks draw from';

/** h() takes lists one deep; the parts here are lists of lists, so they are laid flat first. */
const h = (tag, attrs, ...children) => element(tag, attrs, children.flat(Infinity));
const labelled = (label, text, cls = '') => h('p', { class: cls }, h('strong', {}, `${label}: `), text);
const listOf = (items, cls = 'list') => h('ul', { class: cls }, items.map((item) => h('li', {}, item)));
/** A picture, as the words that describe it. The drawing itself is on the print pages. */
const picture = (figure) => (figure ? h('p', { class: 'sheet-picture' }, h('strong', {}, 'Picture: '), figure.description ?? figure.unread ?? JSON.stringify(figure)) : null);

function block(b) {
  if (b.kind === 'list') return [listOf(b.text.split(' | '), ''), picture(b.figure)];
  const at = b.kind === 'vocabulary' ? b.text.indexOf(': ') : -1;
  const words = at < 0 ? h('p', {}, b.text) : h('p', {}, h('strong', {}, b.text.slice(0, at)), b.text.slice(at));
  return [words, picture(b.figure)];
}

/** The teaching in the lesson's order. Steps that follow one another become one numbered list. */
function teachingPart(blocks) {
  const out = [];
  let section;
  let steps;
  for (const b of blocks) {
    if (b.section !== section) { section = b.section; out.push(h('h3', {}, TEACHING[section] ?? section ?? 'More')); steps = undefined; }
    if (b.kind !== 'step') { steps = undefined; out.push(...block(b)); continue; }
    if (!steps) { steps = h('ol', {}); out.push(steps); }
    steps.append(h('li', {}, b.text, picture(b.figure)));
  }
  return out;
}

function choices(question) {
  const options = question.data.options;
  const right = chosenOptions(question.answer, options);
  if (!right) return [listOf(options.map((o) => o.label), ''), labelled('Answer', question.answer)];
  return [h('ul', { class: 'sheet-choices' }, options.map((o) => (right.includes(o.label)
    ? h('li', { class: 'right' }, o.label, h('strong', {}, ' — right answer'))
    : h('li', {}, o.label))))];
}

function boxes(question) {
  const fields = question.data.fields;
  const answers = answersByField(question.answer, fields);
  if (!answers) return [listOf(fields.map((f) => f.label), ''), labelled('Answer', question.answer)];
  return [h('ul', { class: 'sheet-boxes' }, fields.map((f, i) => h('li', {}, `${f.label}: `, h('strong', {}, answers[i][1]))))];
}

/** What the child answers with, and the answer the lesson accepts. */
function answerPart(question) {
  const data = question.data ?? {};
  if (Array.isArray(data.options)) return choices(question);
  if (Array.isArray(data.fields)) return boxes(question);
  const out = [];
  if (data.unread) out.push(labelled('Details', data.unread));
  if (question.answer !== undefined) out.push(labelled(data.valueLabel ?? 'Answer', question.answer.replace(/^value: /, ''), 'sheet-answer'));
  if (data.writtenLabel) out.push(labelled(data.writtenLabel, 'the parent reads what the child wrote'));
  if (question.unmarked) out.push(labelled('Answer', question.unmarked));
  return out;
}

function questionCard(question) {
  return h('article', { class: 'sheet-question', 'data-question': question.id ?? '' },
    h('p', { class: 'sheet-prompt' }, question.prompt ?? ''),
    h('p', { class: 'muted sheet-tag' }, [question.id, TYPE[question.type] ?? question.type].filter(Boolean).join(' · ')),
    picture(question.figure),
    question.hint ? labelled('Hint the child sees', question.hint) : null,
    answerPart(question),
    question.explanation ? labelled('Why', question.explanation) : null,
    question.looksFor.length ? [h('p', {}, h('strong', {}, 'The parent looks for:')), listOf(question.looksFor, '')] : null,
    question.sample ? labelled('A sample answer', question.sample) : null,
    question.other.map((text) => h('p', {}, text)),
    h('p', { class: 'muted sheet-tag' }, `Used in: ${question.usedIn.join('; ') || 'nowhere'}`));
}

const groupOf = (question) => WORKSHEET[/^worksheet (\w+) /.exec(question.usedIn[0] ?? '')?.[1]] ?? DRAWN;
/** The questions in the sheet's order, with a heading each time the place they are used changes. */
function questionsPart(questions) {
  const out = [];
  let group;
  for (const question of questions) {
    if (groupOf(question) !== group) { group = groupOf(question); out.push(h('h3', {}, group)); }
    out.push(questionCard(question));
  }
  return out;
}

function topPart(top) {
  return [
    top.standard ? labelled('Standard', top.standard.replace(/ {3}/, ': ')) : null,
    top.game ? labelled('Game', top.game) : null,
    top.notes.map((note) => h('p', { class: 'sheet-note' }, h('strong', {}, 'Note: '), note)),
    top.other.map((text) => h('p', { class: 'muted' }, text)),
    top.identity ? h('p', { class: 'muted sheet-tag' }, `Identity of the files this sheet was made from: ${top.identity}`) : null,
  ];
}

const part = (title, nodes) => (nodes.flat(Infinity).some(Boolean) ? [h('h2', {}, title), nodes] : null);
const sitting = (s) => h('li', {}, s.name ? h('strong', {}, `${s.name}: `) : null, s.rest, s.parts.length ? listOf(s.parts, '') : null);
const printFile = (file) => [h('p', {}, h('strong', {}, file.name)), listOf(file.lines.filter((l) => l !== ':'), '')];

/**
 * @param {string} sheet a reading sheet as plain text
 * @returns {HTMLElement} the same sheet laid out to read
 */
export function sheetView(sheet) {
  const read = readSheet(sheet);
  return h('div', { class: 'sheet-view', id: 'lesson-reading' },
    topPart(read.top),
    part('What the lesson teaches', teachingPart(read.teaching)),
    part('Every question a child could meet', questionsPart(read.questions)),
    part('How the checks choose their questions', [read.sittings.length ? h('ul', {}, read.sittings.map(sitting)) : null, read.pools.length ? [h('p', {}, h('strong', {}, 'The groups of questions they draw from:')), listOf(read.pools, '')] : null]),
    part('Worth a second look', [read.advisory.length ? [h('p', { class: 'muted' }, 'Places where a question shows one of its own answers. Often that is right (a number line for rounding shows the tens), so a person decides.'), listOf(read.advisory, '')] : null]),
    part('Counts', [read.counts.length ? listOf(read.counts, '') : null]),
    part('Words on the print pages that no rule compares', read.print.map(printFile)));
}
