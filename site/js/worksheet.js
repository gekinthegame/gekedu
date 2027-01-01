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
import { leaving } from './worksheet-leave.js';

const TEACHING = [['goal', 'Goal and preparation'], ['teach', 'Learn the idea'], ['worked', 'Worked examples']];
const PRACTICE = [['guided', 'Guided practice'], ['independent', 'Practice on your own'], ['apply', 'Apply and explain'], ['extension', 'Extension']];
const FIELD_KIND = { number: 'a number', 'number-words': 'a number in words', equation: 'a number sentence' };
const withUnit = (text, thing) => ('unit' in thing ? `${text} (in ${thing.unit})` : text);

// The words of a reading passage's name and of its two buttons. Each is a draft until the owner approves it.
const PASSAGE_NAME = 'The sample page';
const PASSAGE_LOOK = 'Look at the sample page';
const PASSAGE_BACK = 'Back to the question';

/**
 * A reading passage: one named region with a paragraph for each line, so ten lines stay ten lines.
 * The child reads it in silence, so nothing in it offers to read it aloud. `passages` is given the
 * way to the region, for the questions that ask about it.
 *
 * Going there and coming back move the focus and the view and nothing else. The page's address is
 * left alone: a change to it redraws the whole page (app.js), which would lose what a child typed.
 */
function passage(b, passages) {
  const nameId = `worksheet-passage-name-${passages.size + 1}`;
  let asked = null;
  const back = h('button', { type: 'button', class: 'plain small ws-passage-back', hidden: true }, PASSAGE_BACK);
  const region = h('section', { class: 'worksheet-passage', 'data-passage': b.id, tabindex: '-1', 'aria-labelledby': nameId },
    h('h3', { id: nameId }, PASSAGE_NAME),
    b.text.split(/\r?\n/).map((line) => h('p', {}, line)),
    h('div', { class: 'ws-passage-return' }, back));
  // On a wide screen the save bar stays at the top of the window, over the page. The passage stops this far below it.
  const GAP = 8;
  const stuckBar = () => { const bar = document.getElementById('worksheet-bar'); return bar && getComputedStyle(bar).position === 'sticky' ? bar : null; };
  /** Bring the top of the region to just below the save bar. Returns where in the window it is then. */
  const place = () => {
    const bar = stuckBar();
    region.style.scrollMarginTop = `${(bar ? Math.ceil(bar.getBoundingClientRect().height) : 0) + GAP}px`;
    region.scrollIntoView({ block: 'start' });
    return region.getBoundingClientRect().top;
  };
  // The save bar grows when it has more to say: a save that failed adds a line and a button. The
  // browser keeps the words on show where they are, so the taller bar covers the passage's name.
  // While the passage is still where the button put it, it is moved down to below the bar again.
  // Once the child has scrolled, the view is theirs and is left alone.
  let barWatch = null;
  const unwatch = () => { barWatch?.disconnect(); barWatch = null; };
  const watchBar = (putAt) => {
    unwatch();
    const bar = document.getElementById('worksheet-bar');
    if (!bar || typeof ResizeObserver !== 'function') return;
    let at = putAt;
    barWatch = new ResizeObserver(() => {
      if (!region.isConnected || asked === null) { unwatch(); return; }
      const stuck = stuckBar();
      const top = region.getBoundingClientRect().top;
      if (!stuck || top >= stuck.getBoundingClientRect().bottom + GAP - 1) return;
      if (Math.abs(top - at) > 1) { unwatch(); return; }
      at = place();
    });
    barWatch.observe(bar);
  };
  // Back goes to the button that was pressed last. Until one is pressed there is no question to go back to.
  back.addEventListener('click', () => {
    const to = asked;
    asked = null;
    unwatch();
    if (to?.isConnected) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'center' }); }
    back.hidden = true;
  });
  passages.set(b.id, (from) => {
    asked = from;
    back.hidden = false;
    region.focus({ preventScroll: true });
    watchBar(place());
  });
  return [region, figureOf(b.figure)];
}

function block(b, passages) {
  if (b.kind === 'passage') return passage(b, passages);
  if (b.kind === 'list') return [h('ul', {}, b.items.map((item) => h('li', {}, item))), figureOf(b.figure)];
  if (b.kind === 'vocabulary') return [h('p', { class: 'worksheet-word' }, h('strong', {}, b.term), `: ${b.meaning}`), figureOf(b.figure)];
  return [h('p', {}, b.text), figureOf(b.figure)];
}

/** A teaching section's blocks. Steps that follow one another become one numbered list. */
function teachingBlocks(blocks, passages) {
  const out = [];
  let steps = null;
  for (const b of blocks) {
    if (b.kind !== 'step') { steps = null; out.push(...block(b, passages)); continue; }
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
const OTHER_SCREEN = 'This answer was changed on another screen, so what is here is not saved. Which one do you want to keep?';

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
  // Counts what the child does to this question: every change to the boxes, every clearing and
  // every choice between two screens. A reply that was asked for before the latest of these is for
  // a question that has moved on, and is not used (audit finding L3b-R5).
  let turn = 0;
  const changed = () => { turn += 1; say('', ''); page.exit.edited(); page.saver.changed(q.id, draft); };
  let controls = controlsFor(q, draft, changed);
  /** Show `next` in fresh boxes. Used every time the answers are cleared, and when another screen's answer is taken. */
  const fill = (next) => {
    Object.assign(draft, next);
    pending = null;
    const made = controlsFor(q, draft, changed);
    controls.replaceWith(made);
    controls = made;
    say('', '');
  };
  const check = (e) => act(e.currentTarget, null, async () => {
    const read = answerOf(q, draft);
    if (read.problem) { say(read.problem, 'fix'); return; }
    if (!pending || !sameValue(pending.answer, read.answer)) pending = { tryId: crypto.randomUUID(), answer: read.answer };
    const sent = pending;
    await page.saver.flush();
    let reply;
    try {
      reply = await api('POST', `${page.base}/tries`, { tryId: sent.tryId, questionId: q.id, answer: sent.answer, clientAt: Date.now() });
    } catch (err) {
      if (isSuperseded(err)) throw err;
      say(err instanceof ApiError && err.status !== 0 ? explain(err) : NOT_SENT, 'unsent');
      return;
    }
    if (pending === sent) pending = null;
    // The verdict is for the answer that was sent. If the boxes were changed or cleared while it
    // was on its way, they no longer hold that answer and nothing is said of them (audit finding L3b-R4).
    const now = answerOf(q, draft);
    if (!now.answer || !sameValue(now.answer, sent.answer)) return;
    const told = feedbackFor(q, reply, sent.answer);
    say(told.text, told.good ? 'good' : 'again');
  });
  // On opening: what was last checked is shown as checked only if the boxes still hold that answer.
  const now = answerOf(q, draft);
  if (last && now.answer && sameValue(now.answer, last.answer)) { const told = feedbackFor(q, last, last.answer); say(told.text, told.good ? 'good' : 'again'); }

  // A save refused because the server holds another answer (a second screen): the child chooses.
  const choiceError = h('span', { class: 'error', role: 'alert' });
  const choice = h('div', { class: 'ws-other-screen', role: 'alert', hidden: true });
  const keepMine = (e) => act(e.currentTarget, choiceError, async () => { turn += 1; choice.hidden = true; await page.saver.keepMine(q.id, draft); });
  const takeOther = (e) => act(e.currentTarget, choiceError, async () => {
    turn += 1;
    const chosenAt = turn;
    const other = (await api('GET', `${page.base}/work`)).drafts[q.id];
    // The child typed, cleared or chose again while the other answer was being fetched: what they
    // did last stands. Typing leaves the question still asking; a clearing has already answered it.
    if (turn !== chosenAt) return;
    fill(other ? draftFrom(q, other.value) : emptyDraft(q));
    page.saver.tookOther(q.id, other?.revision ?? 0);
    choice.hidden = true;
  });
  choice.append(h('p', {}, OTHER_SCREEN),
    h('p', { class: 'row' }, h('button', { type: 'button', class: 'plain small ws-keep-mine', onclick: keepMine }, 'Keep what is on this screen'), h('button', { type: 'button', class: 'plain small ws-take-other', onclick: takeOther }, 'Use the other one')),
    choiceError);
  page.otherScreen.set(q.id, () => { choice.hidden = false; });
  page.resets.push(() => { turn += 1; fill(emptyDraft(q)); choice.hidden = true; });
  return h('div', { class: 'ws-answer' }, controls,
    h('p', {}, h('button', { type: 'button', class: 'ws-check', onclick: check }, q.type === 'written' ? 'Save my answer for my grown-up' : 'Check my answer')),
    feedback, choice);
}

/** The button that takes a child from a question to the reading passage it asks about. Drawn only when that passage is on the page. */
function lookAtPassage(q, passages) {
  const go = passages.get(q.passageId);
  if (!go) return null;
  return h('p', { class: 'ws-passage-link' }, h('button', { type: 'button', class: 'plain small ws-passage-look', onclick: (e) => go(e.currentTarget) }, PASSAGE_LOOK));
}

function question(q, number, page, passages) {
  return h('article', { class: 'worksheet-question', 'data-question': q.id, 'data-type': q.type },
    h('p', { class: 'worksheet-prompt' }, h('span', { class: 'worksheet-number' }, `${number}. `), q.prompt),
    lookAtPassage(q, passages),
    figureOf(q.figure),
    q.hint ? h('p', { class: 'hint worksheet-hint' }, h('strong', {}, 'Hint: '), q.hint) : null,
    page ? answering(q, page) : asksFor(q));
}

function sections(sheet, page) {
  const out = [];
  let n = 0;
  const section = (name, title, body) => { n += 1; out.push(h('section', { class: 'worksheet-section', 'data-section': name }, h('h2', {}, `${n}. ${title}`), body)); };
  // The teaching is drawn first, so every reading passage is known before a question asks for one.
  const passages = new Map();
  for (const [name, title] of TEACHING) section(name, title, teachingBlocks(sheet.teaching[name], passages));
  for (const [name, title] of PRACTICE) if (name in sheet.worksheet) section(name, title, sheet.worksheet[name].map((q, i) => question(q, i + 1, page, passages)));
  return out;
}

const SAVE_TEXT = {
  saved: 'Your work is saved.',
  saving: 'Saving…',
  unsaved: 'Not saved yet: the server cannot be reached. Your work is still on this screen.',
  'other-screen': 'Not saved yet: an answer was changed on another screen. Look for the message under that question.',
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
      page.resets.forEach((reset) => reset());
      armed = false;
      clear.textContent = 'Clear my answers';
    });
  });
  // `why` is kept on the bar, unseen: the kind of failure behind "Not saved yet" (audit finding L3b-T2).
  page.tell = (name, why = '') => { state.textContent = SAVE_TEXT[name]; state.dataset.state = name; state.dataset.why = why; retry.hidden = name !== 'unsaved'; };
  return h('div', { class: 'worksheet-bar', id: 'worksheet-bar' }, state, retry, clear, error);
}

/** Bring a question that was changed on another screen into view, at the two buttons that settle it. */
function showQuestion(id) {
  const choose = document.querySelector(`.worksheet-question[data-question="${CSS.escape(id)}"] .ws-keep-mine`);
  choose?.focus({ preventScroll: true });
  choose?.scrollIntoView({ block: 'center' });
}

/** Open one worksheet for the child who is signed in. `render` goes back to the child's home. */
export async function worksheetScreen(render, { lessonId, version }) {
  const still = checkpoint();
  const base = `/api/student/worksheets/${encodeURIComponent(lessonId)}/${version}`;
  const sheet = await api('GET', base);
  const work = sheet.canAnswer ? await api('GET', `${base}/work`) : null;
  still();
  const page = work ? { base, work, resets: [], otherScreen: new Map(), tell: () => {} } : null;
  if (page) page.saver = draftSaver(base, work.drafts, (name, why) => { page.tell(name, why); page.exit.told(name); }, (id) => page.otherScreen.get(id)?.());
  if (page) page.exit = leaving(page.saver, showQuestion, render);
  const leave = page ? page.exit.back : (e) => act(e.currentTarget, null, render);
  show(h('div', { class: 'student worksheet', id: 'worksheet' },
    h('div', { class: 'row spread' }, h('h1', { id: 'worksheet-title' }, sheet.title), h('button', { class: 'plain', id: 'worksheet-back', onclick: leave }, 'Back')),
    page ? saveBar(page) : h('p', { class: 'worksheet-note', id: 'worksheet-read-only', role: 'note' }, 'You can read this lesson here. Answers cannot be checked on this screen right now. Work the questions on paper, or talk them through with your grown-up.'),
    sections(sheet, page),
    h('p', {}, h('button', { class: 'plain', id: 'worksheet-back-end', onclick: leave }, 'Back to my lessons'))));
  window.scrollTo(0, 0);
}
