// One stage of a lesson, one task per screen.
// Presentation is deliberately plain; story, sound cues, and celebrations arrive in Phase 2b.
import { ApiError, checkpoint, isSuperseded } from './api.js';
import { h, show, act } from './ui.js';
import { StorageError, queueState, keepAnswer, keepFinished, flushFor, sendNow, saveLesson, forgetLesson } from './outbox.js';
import { labelFor } from './queue.js';
import { canSpeak, say, hush, picture } from './lesson-pictures.js';
import { runStoryPlayer } from './story-player.js';

export const uuid = () => crypto.randomUUID();
export const STAGE_NAME = { learn: 'Learn', guided: 'Practice together', practice: 'Practice on your own', mastery: 'Show what you know', review: 'Review' };

export function waitingNote(count, reason) {
  if (count === 0) return null;
  const plural = count === 1 ? '1 answer is' : `${count} answers are`;
  const why = reason === 'signed-out' ? 'Sign in again to send them.' : 'They will be sent when the server can be reached.';
  return h('p', { class: 'waiting', id: 'waiting-note', role: 'status' }, `${plural} kept on this computer and not saved yet. ${why}`);
}
const NOT_COUNTED = (n) => `${n === 1 ? '1 answer was' : `${n} answers were`} not counted. Ask your grown-up to look at ${n === 1 ? 'it' : 'them'}.`;
const CANNOT_CHECK = 'This computer cannot check whether your answers are saved. Tell your grown-up.';
/** What the queue holds besides waiting answers: answers that were not counted, or a queue that cannot be read. */
export function queueNotes(state) {
  return [
    state.unreadable || state.damaged ? h('p', { class: 'error', id: 'queue-unreadable', role: 'alert' }, CANNOT_CHECK) : null,
    state.notCounted ? h('p', { class: 'error', id: 'not-counted-note', role: 'status' }, NOT_COUNTED(state.notCounted)) : null,
  ];
}

/** Nothing is waiting, nothing was left uncounted, and every record of the queue could be read. */
const nothingOpen = (state) => state.waiting === 0 && state.notCounted === 0 && !state.unreadable && !(state.damaged > 0);

/** A tap whose work was overtaken by a newer screen says nothing: the newer screen is already showing. */
export const quietly = (work) => work.catch((err) => { if (!isSuperseded(err)) throw err; });

// Every function below is given `s`, the stage on screen: { session, items, attempts, status, render }.
const keep = (s) => { try { saveLesson({ session: s.session, items: s.items, attempts: s.attempts }); } catch { /* reported when an answer cannot be kept */ } };
const triesFor = (s, item) => s.attempts.filter((a) => a.itemId === item.id);
const isRight = (item, answer) => (item.type === 'choice' ? answer.index === item.answer.index : answer.value === item.answer.equals);
const settled = (s, item) => {
  const tries = triesFor(s, item);
  if (s.session.assessment || item.type === 'explain') return tries.length > 0;
  return tries.some((a) => a.correct) || tries.length >= s.session.triesBeforeAnswer;
};
const answerText = (item) => (item.type === 'choice' ? item.options[item.answer.index] : String(item.answer.equals));

/**
 * The line under a question. "Saved." is said only when nothing is waiting, nothing was left
 * uncounted, and the whole queue could be read; otherwise it says which of those is the case.
 * Reading the queue takes time. If the child, the sign-in or the screen changes meanwhile, this
 * throws "superseded" and the caller stops, so nothing of this step is drawn after it
 * (audit finding QB-I1).
 */
async function showStatus(s, result) {
  const { status, attempts } = s;
  const still = checkpoint();
  const state = await queueState();
  still();
  const n = state.waiting;
  // A record that cannot be read is not an empty queue (audit finding QB-I2).
  const cannotCheck = state.unreadable || state.damaged > 0;
  status.className = `save-status ${nothingOpen(state) ? 'saved' : 'waiting'}`;
  status.dataset.notCounted = String(state.notCounted);
  if (result?.reason === 'storage') status.textContent = '';
  else if (cannotCheck) status.textContent = CANNOT_CHECK;
  else if (n > 0) status.textContent = `Not saved yet: ${n} ${n === 1 ? 'answer is' : 'answers are'} kept on this computer and will be sent ${result?.reason === 'signed-out' ? 'after you sign in again' : 'when the server can be reached'}.`;
  else if (state.notCounted > 0) status.textContent = NOT_COUNTED(state.notCounted);
  else status.textContent = attempts.length ? 'Saved.' : '';
}

/**
 * Keep one answer safe, then try to send it. Resolves to { ok: true, confirmed } or
 * { ok: false, why }. confirmed is true only when the server has said the answer is stored.
 */
async function record(s, item, answer) {
  const { session, attempts } = s;
  const body = { attemptId: uuid(), itemId: item.id, answer, clientAt: Date.now() };
  const local = session.assessment || item.type === 'explain' ? {} : { correct: isRight(item, answer) };
  const op = { opId: body.attemptId, kind: 'attempt', sessionId: session.id, body, local };
  const still = checkpoint();
  let stored = true;
  try {
    const kept = await keepAnswer(op, labelFor(session, STAGE_NAME[session.stage], item, answer));
    still();
    // This step is being finished, is finished, or was stopped on another screen of this computer.
    // The answer is kept as not counted, never sent, and never shown as waiting or saved.
    if (!kept.admitted) { await showStatus(s); return { ok: false, why: kept.why === 'stopped' ? 'stopped' : 'closed-here' }; }
  } catch (err) { if (!(err instanceof StorageError)) throw err; stored = false; }
  let reply;
  let result;
  if (stored) {
    result = await flushFor(op.opId);
    reply = result.reply;
  } else {
    // This computer cannot keep the answer, so it only counts if the server takes it right now.
    try { reply = await sendNow(op); } catch (err) {
      if (!(err instanceof ApiError) || isSuperseded(err)) throw err;
      // Refused by the server, with nowhere on this computer to keep a note of it.
      return { ok: false, why: err.status >= 400 && err.status < 500 && err.status !== 401 && err.status !== 403 && err.status !== 408 && err.status !== 429 ? 'refused-unkept' : 'storage' };
    }
  }
  still();
  if (reply?.refused) { await showStatus(s, result); return { ok: false, why: reply.refused }; }
  attempts.push({ attemptId: body.attemptId, itemId: item.id, answer, correct: reply?.correct ?? local.correct });
  keep(s);
  await showStatus(s, result);
  // The server says if this work was set aside elsewhere (another tab or computer). The answer is saved all the same.
  return { ok: true, confirmed: Boolean(reply), setAside: reply?.sessionState === 'set-aside' };
}

const leave = async (s) => { hush(); await s.render(); };
/** This step was set aside on another screen. Nothing is lost; this screen stops showing it. */
function standDown(s) {
  hush();
  forgetLesson();
  show(h('div', { class: 'student' },
    h('h1', { id: 'set-aside-title' }, 'This part was set aside'),
    h('p', { id: 'set-aside-text' }, 'It was set aside on another screen. Your answers are saved, and you can go back to it from your lessons.'),
    h('button', { id: 'set-aside-continue', onclick: () => s.render() }, 'Continue')));
}
function frame(s, position, ...content) {
  const { session, status } = s;
  return show(h('div', { class: 'lesson', 'data-stage': session.stage, 'data-session': session.id },
    h('div', { class: 'row spread lesson-top' },
      h('p', { class: 'muted', id: 'lesson-where' }, `${session.title} · ${STAGE_NAME[session.stage]}${position ? ` · ${position}` : ''}`),
      h('button', { class: 'plain small', id: 'stop-for-now', onclick: () => leave(s) }, 'Stop for now')),
    ...content, status));
}

async function finish(s) {
  const { session } = s;
  hush();
  const op = { opId: uuid(), kind: 'complete', sessionId: session.id, body: {} };
  const still = checkpoint();
  let result;
  let reply;
  try {
    const kept = await keepFinished(op);
    still();
    if (!kept.kept) return cannotContinue(s);
    result = await flushFor(op.opId);
    reply = result.reply;
  } catch (err) {
    if (!(err instanceof StorageError)) throw err;
    try { reply = await sendNow(op); } catch (sendError) { if (isSuperseded(sendError)) throw sendError; reply = null; }
    result = { reason: reply ? null : 'storage' };
  }
  still();
  if (!reply || reply.refused) return notFinished(s, result, reply?.refused);
  forgetLesson();
  // The step and its answers are saved: the server said so. Whatever else this computer still
  // holds (an answer that was not counted, a record it cannot read, answers of another step that
  // are waiting) is said on this screen too, and then "Saved." alone is not said (audit finding
  // QB-R1). The queue is read for that; a change of child, sign-in or screen meanwhile stops here.
  const state = await queueState();
  still();
  const clean = nothingOpen(state);
  const next = reply.next;
  let headline = `You finished: ${STAGE_NAME[session.stage]}`;
  let line = '';
  if (session.assessment) {
    // Said plainly, after the check is over. Nothing during the check hinted at the result.
    if (next.mastered && session.stage === 'mastery') { headline = 'You have mastered this!'; line = 'You passed the check on two different days.'; }
    else if (reply.passed) { headline = 'You passed the check'; line = session.stage === 'mastery' ? 'Come back on another day for the second check.' : 'Good remembering.'; }
    else { headline = 'Check finished'; line = session.stage === 'mastery' ? 'Next, we will practice some more.' : 'We will look at this again soon.'; }
  }
  show(h('div', { class: 'student' },
    h('h1', { id: 'stage-done' }, headline),
    line ? h('p', { id: 'stage-done-text' }, line) : null,
    h('p', { class: `save-status ${clean ? 'saved' : 'waiting'}`, id: 'done-saved' }, clean ? 'Saved.' : 'This part is finished and saved.'),
    waitingNote(state.waiting, result.reason), queueNotes(state),
    h('button', { id: 'stage-continue', onclick: () => leave(s) }, 'Continue')));
}

/** This step was stopped on this computer: a "finished" for it was refused for a reason that will not change. */
function cannotContinue(s) {
  forgetLesson();
  return show(h('div', { class: 'student' },
    h('h1', { id: 'finish-pending' }, 'This part cannot be continued here'),
    h('p', { id: 'finish-pending-text' }, 'Please tell your grown-up.'),
    h('button', { id: 'finish-retry', onclick: () => leave(s) }, 'Back')));
}

/** The "finished" was not confirmed. Say exactly that; nothing is called saved. */
async function notFinished(s, result, refused) {
  const still = checkpoint();
  const state = await queueState();
  still();
  // A question still has no answer the server counted. The copy kept here is out of date, so the
  // step is opened again from the server's own account of it.
  if (refused) forgetLesson();
  const text = refused === 'stage_incomplete'
    ? 'This part is not finished yet. A question still needs an answer. Go back to it from your lessons.'
    : refused
      ? 'Something does not match. Please tell your grown-up.'
      : result.reason === 'storage'
        ? 'Your answers could not be sent, and this computer cannot keep them. Do not close this page. Ask a grown-up to check the internet, then press Try again.'
        : 'Your answers are kept on this computer but are not saved yet. They will be sent when the server can be reached.';
  return show(h('div', { class: 'student' },
    h('h1', { id: 'finish-pending', 'data-refused': refused ?? '' }, refused ? 'This part could not be finished' : 'All done for now'),
    h('p', { id: 'finish-pending-text' }, text),
    waitingNote(state.waiting, result.reason), queueNotes(state),
    h('button', { id: 'finish-retry', onclick: () => quietly(refused ? leave(s) : finish(s)) }, refused ? 'Back' : 'Try again')));
}

const WHY_NOT = {
  // Only this one failure needs the child to stop and fetch help: nothing is safe anywhere.
  storage: 'Your answer is not saved. The server cannot be reached and this computer cannot keep it. Do not close this page. Ask a grown-up to check the internet, then press the button again.',
  'refused-unkept': 'That answer was not counted, and this computer could not keep a note of it. Please tell your grown-up.',
  'closed-here': 'This part is being finished, or is finished, on another screen. That answer was not counted.',
  stopped: 'This part cannot be continued here. That answer was not counted. Please tell your grown-up.',
};
const explainFailure = (q, outcome) => {
  q.problem.dataset.why = outcome.why;
  q.problem.textContent = WHY_NOT[outcome.why] ?? 'That answer was not counted. Please tell your grown-up.';
};

/** A teaching screen: read it, then go on. */
function explainScreen(s, q) {
  const { item, index, position, problem, hear } = q;
  const go = h('button', { id: 'next', onclick: (e) => act(e.currentTarget, problem, async () => {
    const outcome = await record(s, item, { seen: true });
    if (!outcome.ok) return explainFailure(q, outcome);
    if (outcome.setAside) return standDown(s);
    await step(s);
  }) }, index === s.items.length - 1 ? 'Finish' : 'Next');
  return frame(s, position, h('h1', { id: 'prompt' }, item.prompt), picture(item.visual),
    h('div', { class: 'explain', id: 'explain-text' }, item.text.split('\n').map((line) => h('p', {}, line))), h('div', { class: 'row' }, go, hear), problem);
}

const lock = ({ input, options }, locked) => {
  if (input) input.disabled = locked;
  if (options) for (const b of options.querySelectorAll('button')) b.disabled = locked;
};

/** The child pressed Check, or Save answer in a check. */
async function checkAnswer(s, q) {
  const { session } = s;
  const { item, input, options, check, next, feedback, problem } = q;
  let answer;
  if (item.type === 'number-entry') {
    const text = input.value.trim();
    if (!/^\d{1,5}$/.test(text)) { problem.textContent = 'Type a number using digits.'; return; }
    answer = { value: Number(text) };
  } else {
    if (q.chosen === null) return;
    answer = { index: q.chosen };
  }
  const outcome = await record(s, item, answer);
  if (!outcome.ok) return explainFailure(q, outcome);
  if (outcome.setAside) return standDown(s);
  if (session.assessment) {
    // The same words whether the answer was right or wrong. They depend only on whether the
    // server has confirmed the answer: "saved" is never said for one that is still waiting.
    lock(q, true);
    feedback.replaceChildren(h('p', { id: 'neutral-ack', 'data-confirmed': String(outcome.confirmed) },
      outcome.confirmed ? 'Answer saved.' : 'Answer kept on this computer. It is not saved yet.'));
    check.replaceWith(next);
    return;
  }
  const tries = triesFor(s, item);
  if (tries.at(-1).correct) {
    lock(q, true);
    feedback.replaceChildren(h('p', { class: 'ok', id: 'feedback-right' }, 'Yes, that is right.'));
    check.replaceWith(next);
  } else if (tries.length >= session.triesBeforeAnswer) {
    lock(q, true);
    feedback.replaceChildren(h('p', { id: 'feedback-answer' }, `The answer is ${answerText(item)}.`));
    check.replaceWith(next);
  } else {
    feedback.replaceChildren(h('p', { id: 'feedback-retry' }, 'Not yet. Try again.'), item.hint ? h('p', { class: 'hint', id: 'hint' }, item.hint) : null);
    if (input) { input.value = ''; input.focus(); }
    if (options) { q.chosen = null; for (const b of options.querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); check.disabled = true; }
  }
}

/** The controls of a question that takes an answer, kept on `q`: input or options, and the Check button. */
function answerControls(s, q) {
  const { item } = q;
  q.chosen = null;
  q.input = item.type === 'number-entry'
    ? h('input', { type: 'text', id: 'answer-number', inputmode: 'numeric', autocomplete: 'off', maxlength: '5', 'aria-label': 'Your answer' })
    : null;
  q.options = item.type === 'choice'
    ? h('div', { class: 'choices', id: 'choices', role: 'group', 'aria-label': 'Choices' }, item.options.map((text, i) => h('button', {
      type: 'button', class: 'choice', 'data-index': String(i), 'aria-pressed': 'false',
      onclick: (e) => {
        q.chosen = i;
        for (const b of q.options.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        q.check.disabled = false;
      },
    }, text)))
    : null;
  q.check = h('button', { id: 'check', disabled: item.type === 'choice', onclick: (e) => act(e.currentTarget, q.problem, () => checkAnswer(s, q)) }, s.session.assessment ? 'Save answer' : 'Check');
  if (q.input) q.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !q.check.disabled && q.check.isConnected) q.check.click(); });
}

async function step(s) {
  const { session, items } = s;
  const index = items.findIndex((item) => !settled(s, item));
  if (index === -1) return finish(s);
  const item = items[index];
  const position = `${index + 1} of ${items.length}`;
  const feedback = h('div', { class: 'feedback', id: 'feedback', role: 'status' });
  const problem = h('p', { class: 'error', id: 'answer-error', role: 'alert' });
  const speech = item.narration ?? item.prompt;
  const hear = canSpeak() ? h('button', { class: 'plain small', id: 'hear-again', type: 'button', onclick: () => say(speech) }, 'Hear it') : null;
  say(speech);
  const next = h('button', { id: 'next', onclick: () => quietly(step(s)) }, index === items.length - 1 ? 'Finish' : 'Next');
  const q = { item, index, position, feedback, problem, hear, next };
  if (item.type === 'explain') return explainScreen(s, q);

  answerControls(s, q);
  const { input, options, check } = q;
  frame(s, position, h('h1', { id: 'prompt' }, item.prompt), picture(item.visual), input, options, feedback, h('div', { class: 'row' }, check, hear), problem);
  // Earlier tries at this question (after a reload or "Keep going") are shown, not lost.
  const earlier = triesFor(s, item);
  if (earlier.length && !session.assessment) {
    feedback.replaceChildren(h('p', { id: 'feedback-retry' }, `You have tried this ${earlier.length === 1 ? 'once' : `${earlier.length} times`}. Try again.`), item.hint ? h('p', { class: 'hint', id: 'hint' }, item.hint) : null);
  }
  if (input) input.focus();
  return undefined;
}

/**
 * @param payload { session, items, attempts } from the server, or the copy kept on this computer.
 */
export async function runSession(payload, render) {
  if (payload?.kind === 'story') return runStoryPlayer(payload, render);
  const { session, items } = payload;
  // attempts: everything the server has, plus answers still waiting in the outbox for this session.
  const attempts = [...payload.attempts];
  const still = checkpoint();
  const waiting = (await queueState()).answers.filter((op) => op.sessionId === session.id);
  still();
  for (const op of waiting) {
    if (!attempts.some((a) => a.attemptId === op.body.attemptId)) attempts.push({ attemptId: op.body.attemptId, itemId: op.body.itemId, answer: op.body.answer, correct: op.local?.correct });
  }
  const status = h('p', { class: 'save-status', id: 'save-status', role: 'status' });
  const s = { session, items, attempts, status, render };
  keep(s);
  await showStatus(s);
  await step(s);
}
