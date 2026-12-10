// A child's worksheet in the new lesson format (docs/LESSON_FORMAT_L3.md, slice L3a): one long
// page in the author's order, to read. The server sends the teaching and the worksheet's own
// questions and nothing of the key. Answering on the screen is slice L3b and is not here: the
// page says so, and shows each question with what it asks for.
import { api, checkpoint } from './api.js';
import { h, show } from './ui.js';
import { figureOf } from './worksheet-figures.js';

const TEACHING = [['goal', 'Goal and preparation'], ['teach', 'Learn the idea'], ['worked', 'Worked examples']];
const PRACTICE = [['guided', 'Guided practice'], ['independent', 'Practice on your own'], ['apply', 'Apply and explain'], ['extension', 'Extension']];
const FIELD_KIND = { number: 'a number', 'number-words': 'a number in words', equation: 'a number sentence' };
const withUnit = (text, thing) => ('unit' in thing ? `${text} (in ${thing.unit})` : text);

function block(b) {
  if (b.kind === 'list') return [h('ul', {}, b.items.map((item) => h('li', {}, item))), figureOf(b.figure)];
  if (b.kind === 'vocabulary') return [h('p', { class: 'worksheet-word' }, h('strong', {}, b.term), `: ${b.meaning}`), figureOf(b.figure)];
  return [h('p', {}, b.text), figureOf(b.figure)];
}

/** A teaching section's blocks. Steps that follow one another become one numbered list. */
function teachingBlocks(blocks) {
  const out = [];
  let steps = null;
  for (const b of blocks) {
    if (b.kind !== 'step') { steps = null; out.push(...block(b)); continue; }
    if (!steps) { steps = h('ol', { class: 'worksheet-steps' }); out.push(steps); }
    steps.append(h('li', {}, b.text, figureOf(b.figure)));
  }
  return out;
}

/** What a question asks the child for, in words. Slice L3b puts the controls here. */
function asksFor(q) {
  const d = q.data;
  if (Array.isArray(d.options)) return [h('p', { class: 'muted' }, q.type === 'choose-many' ? 'Choose every correct answer.' : 'Choose one answer.'), h('ul', { class: 'worksheet-options' }, d.options.map((o) => h('li', {}, o.label)))];
  if (Array.isArray(d.fields)) return [h('ul', { class: 'worksheet-fields' }, d.fields.map((f) => h('li', {}, withUnit(f.label, f), h('span', { class: 'muted' }, ` — ${FIELD_KIND[f.kind] ?? f.kind}`))))];
  if (q.type === 'value-and-written') return [h('ul', { class: 'worksheet-fields' }, h('li', {}, withUnit(d.valueLabel, d), h('span', { class: 'muted' }, ' — a number')), h('li', {}, d.writtenLabel, h('span', { class: 'muted' }, ' — in your own words')))];
  if (q.type === 'written') return [h('p', { class: 'muted' }, 'Answer in your own words.')];
  if (q.type === 'number-words') return [h('p', { class: 'muted' }, 'Answer with a number in words.')];
  if (q.type === 'build-number') return [h('p', { class: 'muted' }, `Build the number with ${d.pieces.join(', ')}.`)];
  return [h('p', { class: 'muted' }, withUnit('Answer with a number.', d))];
}

function question(q, number) {
  return h('article', { class: 'worksheet-question', 'data-question': q.id, 'data-type': q.type },
    h('p', { class: 'worksheet-prompt' }, h('span', { class: 'worksheet-number' }, `${number}. `), q.prompt),
    figureOf(q.figure),
    q.hint ? h('p', { class: 'hint worksheet-hint' }, h('strong', {}, 'Hint: '), q.hint) : null,
    asksFor(q));
}

function sections(sheet) {
  const out = [];
  let n = 0;
  const section = (name, title, body) => { n += 1; out.push(h('section', { class: 'worksheet-section', 'data-section': name }, h('h2', {}, `${n}. ${title}`), body)); };
  for (const [name, title] of TEACHING) section(name, title, teachingBlocks(sheet.teaching[name]));
  for (const [name, title] of PRACTICE) if (name in sheet.worksheet) section(name, title, sheet.worksheet[name].map((q, i) => question(q, i + 1)));
  return out;
}

/** Open one worksheet for the child who is signed in. `render` goes back to the child's home. */
export async function worksheetScreen(render, { lessonId, version }) {
  const still = checkpoint();
  const sheet = await api('GET', `/api/student/worksheets/${encodeURIComponent(lessonId)}/${version}`);
  still();
  show(h('div', { class: 'student worksheet', id: 'worksheet' },
    h('div', { class: 'row spread' }, h('h1', { id: 'worksheet-title' }, sheet.title), h('button', { class: 'plain', id: 'worksheet-back', onclick: () => render() }, 'Back')),
    sheet.canAnswer ? null : h('p', { class: 'worksheet-note', id: 'worksheet-read-only', role: 'note' }, 'You can read this lesson here. You cannot type your answers on this screen yet. Work the questions on paper, or talk them through with your grown-up.'),
    sections(sheet),
    h('p', {}, h('button', { class: 'plain', id: 'worksheet-back-end', onclick: () => render() }, 'Back to my lessons'))));
  window.scrollTo(0, 0);
}
