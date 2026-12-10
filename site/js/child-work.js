// The parent's reading of one child's work on a worksheet (docs/LESSON_FORMAT_L3.md section 4):
// every question with the key's answer and why, what the parent looks for in written work, and
// every try the child made, in order. Nothing here is ever shown to a child.
import { api } from './api.js';
import { h, show, when } from './ui.js';

const SECTION = { guided: 'Guided practice', independent: 'Practice on your own', apply: 'Apply and explain', extension: 'Extension' };
const RESULT = { right: 'right', wrong: 'not right', kept: 'kept for you to read' };
const withUnit = (text, thing) => ('unit' in thing ? `${text} ${thing.unit}` : String(text));

/** A child's answer in words a parent can read, using the question's own labels. */
export function answerWords(q, answer) {
  const d = q.data;
  if ('option' in answer) return d.options.find((o) => o.id === answer.option)?.label ?? answer.option;
  if ('options' in answer) return d.options.filter((o) => answer.options.includes(o.id)).map((o) => o.label).join('; ') || 'nothing chosen';
  if ('fields' in answer) return d.fields.map((f) => `${f.label}: ${withUnit(answer.fields[f.id], f)}`).join('; ');
  if ('hundreds' in answer) return `${answer.hundreds} hundreds, ${answer.tens} tens, ${answer.ones} ones`;
  if ('words' in answer) return answer.words;
  if ('number' in answer) return withUnit(answer.number, d);
  return '';
}

function tryLine(q, t) {
  const wrong = t.wrongFields ? ` (not right: ${q.data.fields.filter((f) => t.wrongFields.includes(f.id)).map((f) => f.label).join('; ')})` : '';
  const said = answerWords(q, t.answer);
  return h('li', { 'data-result': t.result },
    said ? h('span', {}, `${said} — `) : null, h('strong', {}, RESULT[t.result]), wrong, h('span', { class: 'muted' }, ` ${when(t.at)}`),
    'text' in t.answer ? h('blockquote', { class: 'work-words' }, t.answer.text) : null);
}

/** The key's answer for a question, with each box's label where there are several. */
function keyWords(q) {
  const label = (field) => q.data.fields?.find((f) => f.id === field)?.label ?? (field === 'value' ? q.data.valueLabel : field);
  return q.answers.map((a) => (a.field ? `${label(a.field)}: ${a.text}` : a.text)).join('; ');
}

function questionBlock(q, number) {
  return h('article', { class: 'work-question', 'data-question': q.id, 'data-tries': String(q.tries.length) },
    h('p', { class: 'sheet-prompt' }, `${number}. ${q.prompt}`),
    q.answers?.length ? h('p', {}, h('strong', {}, 'The answer: '), keyWords(q)) : null,
    q.explanation ? h('p', {}, h('strong', {}, 'Why: '), q.explanation) : null,
    q.guide ? [h('p', {}, h('strong', {}, 'Look for:')), h('ul', {}, q.guide.map((g) => h('li', {}, g)))] : null,
    q.sample ? h('p', {}, h('strong', {}, 'A sample answer: '), q.sample) : null,
    q.tries.length ? [h('p', {}, h('strong', {}, q.tries.length === 1 ? 'One try:' : `${q.tries.length} tries, in order:`)), h('ol', { class: 'work-tries' }, q.tries.map((t) => tryLine(q, t)))]
      : h('p', { class: 'muted work-none' }, 'No try yet.'));
}

function summary(sections) {
  const all = Object.values(sections).flat();
  const tried = all.filter((q) => q.tries.length > 0);
  const marked = tried.filter((q) => q.tries[0].result !== 'kept');
  return `Tried ${tried.length} of ${all.length} questions. Right at the first try: ${marked.filter((q) => q.tries[0].result === 'right').length} of the ${marked.length} that are marked. A worksheet is practice: it does not count toward mastery.`;
}

/** Show one child's work on one lesson version. `back` returns to the lesson. */
export async function childWorkScreen(child, lesson, back) {
  const work = await api('GET', `/api/parent/children/${encodeURIComponent(child.id)}/child-lessons/${encodeURIComponent(lesson.lessonId)}/${lesson.version}/work`);
  const state = work.withdrawn ? 'This lesson version has been withdrawn; the work that was done is kept.' : work.state === 'stopped' ? 'This lesson is stopped for this child; the work that was done is kept.' : null;
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'work-title' }, `${child.displayName}: ${work.title}`), h('button', { class: 'plain', id: 'work-back', onclick: () => back() }, 'Back')),
    h('section', { class: 'card', id: 'child-work' },
      h('p', { id: 'work-summary' }, summary(work.sections)),
      state ? h('p', { class: 'muted', id: 'work-state' }, state) : null,
      h('p', { class: 'muted' }, 'Only answers your child had checked, or saved for you, are here. What is typed and not checked is not.'),
      Object.entries(work.sections).flatMap(([name, questions]) => [h('h2', {}, SECTION[name] ?? name), ...questions.map((q, i) => questionBlock(q, i + 1))])),
  );
  window.scrollTo(0, 0);
}
