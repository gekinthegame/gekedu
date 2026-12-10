// A child's worksheet in the new lesson format (docs/LESSON_FORMAT_L3.md): one long page in the
// author's order. The server sends the teaching and the worksheet's own questions and nothing of
// the key. Each question has its own "Check my answer": the server marks it and says right or not,
// never what the answer is. What is typed is saved as the child goes, and the page always says
// whether it is saved. On a server without the marking rules the page is for reading only.
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { h, show, act, explain } from './ui.js';
import { figureOf } from './worksheet-figures.js';
import { answerOf, draftFrom, draftOfAnswer, emptyDraft, feedbackFor, sameValue } from './worksheet-answers.js';
import { controlsFor } from './worksheet-controls.js';
import { draftSaver } from './worksheet-save.js';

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

/** What a question asks the child for, in words: shown when answers cannot be taken on this server. */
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

const NOT_SENT = 'This answer could not be sent, so it has not been checked. Your work is still on this screen. Try again.';

/**
 * The answering part of one question: its controls, the button, and what the child is told.
 * `page` holds the worksheet's address, its saver and the work the server sent.
 */
function answering(q, page) {
  const held = page.work.drafts[q.id] ?? null;
  const last = page.work.last[q.id] ?? null;
  // A draft the server holds is what the boxes show, and a cleared draft shows empty boxes. Only a
  // question with no draft at all (answered before drafts were kept) shows its last checked answer.
  const draft = held ? draftFrom(q, held.value) : last ? draftOfAnswer(q, last.answer) : emptyDraft(q);
  const feedback = h('p', { class: 'ws-feedback', role: 'status' });
  const say = (text, kind) => { feedback.textContent = text; feedback.dataset.kind = kind; };
  // One press is one try: sent again after a lost reply, it carries the same id and is stored once.
  let pending = null;
  const controls = controlsFor(q, draft, () => { say('', ''); page.saver.changed(q.id, draft); });
  const check = (e) => act(e.currentTarget, null, async () => {
    const read = answerOf(q, draft);
    if (read.problem) { say(read.problem, 'fix'); return; }
    if (!pending || !sameValue(pending.answer, read.answer)) pending = { tryId: crypto.randomUUID(), answer: read.answer };
    await page.saver.flush();
    let reply;
    try {
      reply = await api('POST', `${page.base}/tries`, { tryId: pending.tryId, questionId: q.id, answer: pending.answer, clientAt: Date.now() });
    } catch (err) {
      if (isSuperseded(err)) throw err;
      say(err instanceof ApiError && err.status !== 0 ? explain(err) : NOT_SENT, 'unsent');
      return;
    }
    const told = feedbackFor(q, reply, pending.answer);
    pending = null;
    say(told.text, told.good ? 'good' : 'again');
  });
  // On opening: what was last checked is shown as checked only if the boxes still hold that answer.
  const now = answerOf(q, draft);
  if (last && now.answer && sameValue(now.answer, last.answer)) { const told = feedbackFor(q, last, last.answer); say(told.text, told.good ? 'good' : 'again'); }
  page.resets.push(() => { Object.assign(draft, emptyDraft(q)); pending = null; controls.replaceWith(controlsFor(q, draft, () => { say('', ''); page.saver.changed(q.id, draft); })); say('', ''); });
  return h('div', { class: 'ws-answer' }, controls,
    h('p', {}, h('button', { type: 'button', class: 'ws-check', onclick: check }, q.type === 'written' ? 'Save my answer for my grown-up' : 'Check my answer')),
    feedback);
}

function question(q, number, page) {
  return h('article', { class: 'worksheet-question', 'data-question': q.id, 'data-type': q.type },
    h('p', { class: 'worksheet-prompt' }, h('span', { class: 'worksheet-number' }, `${number}. `), q.prompt),
    figureOf(q.figure),
    q.hint ? h('p', { class: 'hint worksheet-hint' }, h('strong', {}, 'Hint: '), q.hint) : null,
    page ? answering(q, page) : asksFor(q));
}

function sections(sheet, page) {
  const out = [];
  let n = 0;
  const section = (name, title, body) => { n += 1; out.push(h('section', { class: 'worksheet-section', 'data-section': name }, h('h2', {}, `${n}. ${title}`), body)); };
  for (const [name, title] of TEACHING) section(name, title, teachingBlocks(sheet.teaching[name]));
  for (const [name, title] of PRACTICE) if (name in sheet.worksheet) section(name, title, sheet.worksheet[name].map((q, i) => question(q, i + 1, page)));
  return out;
}

const SAVE_TEXT = {
  saved: 'Your work is saved.',
  saving: 'Saving…',
  unsaved: 'Not saved yet: the server cannot be reached. Your work is still on this screen.',
};

/** The bar that says whether the work is saved, with "Try saving again" and "Clear my answers". */
function saveBar(page) {
  const state = h('span', { id: 'worksheet-save', role: 'status', 'data-state': 'saved' }, SAVE_TEXT.saved);
  const retry = h('button', { type: 'button', class: 'plain small', id: 'worksheet-save-retry', hidden: true, onclick: () => page.saver.flush() }, 'Try saving again');
  const error = h('span', { class: 'error', id: 'worksheet-clear-error', role: 'alert' });
  let armed = false;
  const clear = h('button', { type: 'button', class: 'plain small', id: 'worksheet-clear' }, 'Clear my answers');
  // Two presses, as in the author's preview. The boxes are emptied only once the server has done it.
  clear.addEventListener('click', () => {
    if (!armed) { armed = true; clear.textContent = 'Press again to clear every answer'; return undefined; }
    return act(clear, error, async () => {
      await page.saver.flush();
      const reply = await api('POST', `${page.base}/clear`, {});
      page.saver.cleared(reply.drafts);
      page.resets.splice(0).forEach((reset) => reset());
      armed = false;
      clear.textContent = 'Clear my answers';
    });
  });
  page.tell = (name) => { state.textContent = SAVE_TEXT[name]; state.dataset.state = name; retry.hidden = name !== 'unsaved'; };
  return h('div', { class: 'worksheet-bar', id: 'worksheet-bar' }, state, retry, clear, error);
}

/** Open one worksheet for the child who is signed in. `render` goes back to the child's home. */
export async function worksheetScreen(render, { lessonId, version }) {
  const still = checkpoint();
  const base = `/api/student/worksheets/${encodeURIComponent(lessonId)}/${version}`;
  const sheet = await api('GET', base);
  const work = sheet.canAnswer ? await api('GET', `${base}/work`) : null;
  still();
  const page = work ? { base, work, resets: [], tell: () => {} } : null;
  if (page) page.saver = draftSaver(base, work.drafts, (name) => page.tell(name));
  const note = h('p', { class: 'error', id: 'worksheet-leave-note', role: 'alert' });
  let warned = false;
  // Leaving sends what is waiting first. If that cannot be saved, the child is told, and a second press leaves anyway.
  const leave = (e) => act(e.currentTarget, null, async () => {
    if (page) {
      await page.saver.flush();
      if (page.saver.unsaved() && !warned) { warned = true; note.textContent = 'Your latest answers are not saved yet. Press Back again to leave anyway.'; return; }
      page.saver.stop();
    }
    await render();
  });
  show(h('div', { class: 'student worksheet', id: 'worksheet' },
    h('div', { class: 'row spread' }, h('h1', { id: 'worksheet-title' }, sheet.title), h('button', { class: 'plain', id: 'worksheet-back', onclick: leave }, 'Back')),
    note,
    page ? saveBar(page) : h('p', { class: 'worksheet-note', id: 'worksheet-read-only', role: 'note' }, 'You can read this lesson here. Answers cannot be checked on this screen right now. Work the questions on paper, or talk them through with your grown-up.'),
    sections(sheet, page),
    h('p', {}, h('button', { class: 'plain', id: 'worksheet-back-end', onclick: leave }, 'Back to my lessons'))));
  window.scrollTo(0, 0);
}
