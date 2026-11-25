// The student's side of Phase 2a: today's lesson and one stage at a time, one task per screen.
// Presentation is deliberately plain; story, sound cues, and celebrations arrive in Phase 2b.
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { h, show, act } from './ui.js';
import { StorageError, pendingOps, pendingCount, enqueue, flush, flushFor, sendNow, savedLesson, saveLesson, forgetLesson, adoptLegacyWork } from './outbox.js';
import { identity, setIdentity, markSignedOut } from './identity.js';

const SVG = 'http://www.w3.org/2000/svg';
const uuid = () => crypto.randomUUID();
const STAGE_NAME = { learn: 'Learn', guided: 'Practice together', practice: 'Practice on your own', mastery: 'Show what you know', review: 'Review' };

// ---- narration: the instruction is read aloud, and can be replayed ------------------------------
const canSpeak = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
function say(text) {
  if (!canSpeak() || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}
const hush = () => { if (canSpeak()) window.speechSynthesis.cancel(); };

// ---- pictures -----------------------------------------------------------------------------------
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

// ---- home ---------------------------------------------------------------------------------------
function waitingNote(count, reason) {
  if (count === 0) return null;
  const plural = count === 1 ? '1 answer is' : `${count} answers are`;
  const why = reason === 'signed-out' ? 'Sign in again to send them.' : 'They will be sent when the server can be reached.';
  return h('p', { class: 'waiting', id: 'waiting-note', role: 'status' }, `${plural} kept on this computer and not saved yet. ${why}`);
}

/**
 * "I'm done". What is waiting is sent first. Then the server is asked to end this sign-in. If the
 * server cannot be reached, this browser records that it signed out, so that reloading or the
 * connection coming back never puts this child back in; the server is told as soon as it can be.
 * Waiting answers are never thrown away: they stay under this child's name for their next sign-in.
 */
async function signOut(render, error) {
  await flush();
  const session = identity()?.session ?? null;
  try {
    await api('POST', '/api/logout', session ? { session } : {});
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 0) throw err;
    if (!markSignedOut(session)) {
      error.textContent = 'Signing out did not work: the server cannot be reached and this computer cannot remember it. Close this window, and tell your grown-up.';
      return;
    }
  }
  setIdentity(null);
  await render();
}

export async function studentHome(render, { offline = false } = {}) {
  hush();
  // This screen is for the child signed in at this moment. If that changes while it is being
  // prepared, it is abandoned before anything is drawn, kept, or adopted (audit finding F1-I1).
  const still = checkpoint();
  let sync = { reason: null };
  if (!offline) {
    sync = await flush();
    still();
    if (sync.reason === 'offline') offline = true;
  }
  let saved = null;
  let storageBroken = false;
  try { saved = savedLesson(); } catch { storageBroken = true; }

  if (offline) {
    const offlineError = h('p', { class: 'error', id: 'home-error', role: 'alert' });
    // The server cannot be reached. Work that was already started can continue from this computer.
    return show(h('div', { class: 'student' },
      h('h1', { id: 'offline-title' }, 'The server cannot be reached'),
      waitingNote(pendingCount(), 'offline'),
      saved
        ? h('div', {}, h('p', {}, 'You can keep going with the lesson you started. Your answers will be kept here and sent later.'),
          h('button', { id: 'resume-offline', onclick: () => runSession(saved, render) }, 'Keep going'))
        : h('p', {}, 'Ask a grown-up to check the internet, then try again.'),
      h('p', {}, h('button', { class: 'plain', id: 'retry-online', onclick: () => render() }, 'Try again')),
      // Signing out works without the server too: this computer remembers it (see signOut).
      offlineError,
      h('p', {}, h('button', { class: 'plain', id: 'student-logout', onclick: (e) => act(e.currentTarget, offlineError, () => signOut(render, offlineError)) }, "I'm done")),
    ));
  }

  const [me, todayData] = await Promise.all([api('GET', '/api/student/me'), api('GET', '/api/student/today')]);
  still();
  // Work kept here from before each child had their own storage belongs to one child only.
  if (me.adoptsLegacyWork) {
    // Answers taken up from the old queue are sent straight away, like any others that were waiting.
    // Then this screen is drawn again from what the server now has. (The old queue is gone, so
    // this happens once.)
    if (adoptLegacyWork()) { await flush(); still(); return studentHome(render); }
    try { saved = savedLesson(); } catch { /* reported above */ }
  }
  const error = h('p', { class: 'error', id: 'home-error', role: 'alert' });
  const card = (lesson) => {
    // Start a step, go back to unfinished work, or leave the open work for something else.
    const go = (button, stage, sessionId = uuid()) => act(button, error, async () => {
      // Anything still waiting is sent first, so no answer is left behind when work is set aside.
      // "Nothing waiting" only counts if the queue could actually be read and sent (audit finding
      // S0-F4): a queue this computer cannot read is not an empty queue.
      const sent = await flush();
      if (sent.reason === 'storage') { error.textContent = 'This computer cannot check whether your answers are saved, so nothing was changed. Tell your grown-up.'; return; }
      if (sent.pending > 0 || sent.reason) { error.textContent = 'Your answers are still waiting to be saved. Try again when the server can be reached.'; return; }
      const leaving = lesson.open && lesson.open.stage !== stage ? { setAside: lesson.open.sessionId } : {};
      // switchId names this one tap, so sending it twice can never undo a later choice.
      let payload;
      try {
        payload = await api('POST', '/api/student/sessions', { sessionId, packId: lesson.packId, stage, switchId: uuid(), ...leaving });
      } catch (err) {
        if (isSuperseded(err)) throw err;
        // Something changed since this list was drawn (another screen started or finished work, or
        // today's tries are used). Nothing was changed by this tap; show the list as it is now.
        if (err instanceof ApiError && err.status === 409 && ['stage_not_available', 'session_changed'].includes(err.code)) return render();
        throw err;
      }
      await runSession(payload, render);
    });
    const check = lesson.check ?? {};
    const steps = lesson.lesson?.steps ?? [];
    let body;
    if (lesson.action === 'resume') {
      const isOpen = lesson.open?.sessionId === lesson.sessionId;
      body = [h('p', {}, isOpen ? `You are in the middle of: ${STAGE_NAME[lesson.stage]}.` : `You set this aside: ${STAGE_NAME[lesson.stage]}.`),
        h('button', { class: 'lesson-go', 'data-action': 'resume', 'data-stage': lesson.stage, onclick: (e) => go(e.currentTarget, lesson.stage, lesson.sessionId) }, isOpen ? 'Keep going' : 'Go back to it')];
    } else if (lesson.action === 'start') {
      body = [h('p', {}, `Next: ${STAGE_NAME[lesson.stage]}.`),
        h('button', { class: 'lesson-go', 'data-action': 'start', 'data-stage': lesson.stage, onclick: (e) => go(e.currentTarget, lesson.stage) }, 'Start')];
    } else if (lesson.action === 'wait') {
      const text = lesson.reason === 'next-check-another-day'
        ? 'You passed today’s check. Come back on another day for the second one.'
        : lesson.reason === 'tries-used-today' ? 'You have used today’s two tries at the check. It opens again tomorrow.'
          : lesson.reason === 'review-not-due' ? 'Nothing to do today. A review is coming up later.' : 'Nothing to do today.';
      body = [h('p', { class: 'lesson-wait' }, text)];
    } else {
      body = [h('p', { class: 'lesson-wait' }, 'This lesson is not ready right now.')];
    }

    // The check can be tried at any time, whatever steps of the lesson have been done.
    const more = [];
    const main = lesson.action === 'start' || lesson.action === 'resume' ? lesson.stage : null;
    if (check.kind === 'mastery' && main !== 'mastery') {
      if (check.action === 'start') {
        more.push(h('button', { class: 'plain check-go', 'data-stage': 'mastery', 'data-action': 'start', onclick: (e) => go(e.currentTarget, 'mastery') }, 'Try the check'),
          h('span', { class: 'muted check-tries' }, check.triesLeft === 1 ? ' You can start the check 1 more time today.' : ` You can start the check ${check.triesLeft} more times today.`));
      } else if (check.action === 'resume') {
        more.push(h('button', { class: 'plain check-go', 'data-stage': 'mastery', 'data-action': 'resume', onclick: (e) => go(e.currentTarget, 'mastery', check.sessionId) }, 'Go back to the check'));
      } else if (check.action === 'wait' && lesson.action !== 'wait') {
        more.push(h('p', { class: 'muted check-wait' }, check.reason === 'tries-used-today'
          ? 'You have used today’s two tries at the check. It opens again tomorrow.'
          : 'You passed today’s check. The next one opens on another day.'));
      }
    }
    // After mastery the check is a review. A review that is due, or one that was set aside, stays
    // reachable while other (optional) work is open (audit finding S0-F2).
    if (check.kind === 'review' && main !== 'review') {
      if (check.action === 'start') {
        more.push(h('button', { class: 'plain check-go', 'data-stage': 'review', 'data-action': 'start', onclick: (e) => go(e.currentTarget, 'review') }, 'Do your review'));
      } else if (check.action === 'resume') {
        more.push(h('button', { class: 'plain check-go', 'data-stage': 'review', 'data-action': 'resume', onclick: (e) => go(e.currentTarget, 'review', check.sessionId) }, 'Go back to your review'));
      }
    }
    // Other steps of the lesson: work that was set aside, and steps that may be done (again).
    const others = steps.filter((step) => step.startable && step.stage !== main && (step.state !== 'not-done' || lesson.lesson.optional));
    for (const step of others) {
      const label = step.state === 'set-aside' ? `Go back to: ${STAGE_NAME[step.stage]}` : step.state === 'done' ? `${STAGE_NAME[step.stage]} again` : STAGE_NAME[step.stage];
      more.push(h('button', { class: 'plain small step-go', 'data-stage': step.stage, 'data-state': step.state, onclick: (e) => go(e.currentTarget, step.stage, step.sessionId ?? uuid()) }, label));
    }
    return h('section', { class: 'card lesson-card', 'data-pack': lesson.packId, 'data-action': lesson.action },
      h('h2', {}, lesson.title), lesson.mastered ? h('p', { class: 'ok lesson-mastered' }, 'You have mastered this.') : null, body,
      lesson.lesson?.optional && !lesson.mastered ? h('p', { class: 'muted lesson-optional' }, 'You passed a check, so the rest of this lesson is up to you.') : null,
      more.length ? h('div', { class: 'lesson-more' }, more) : null);
  };

  show(h('div', { class: 'student' },
    h('h1', { id: 'student-hello' }, `Hello, ${me.displayName}!`),
    storageBroken ? h('p', { class: 'error', id: 'storage-warning', role: 'alert' }, 'This computer cannot keep work safe while the internet is off. Tell your grown-up.') : null,
    waitingNote(pendingCount(), sync.reason),
    todayData.lessons.length ? todayData.lessons.map(card) : h('p', { id: 'no-lessons' }, 'Your lessons are coming soon.'),
    error,
    h('button', { class: 'plain', id: 'student-logout', onclick: (e) => act(e.currentTarget, error, () => signOut(render, error)) }, "I'm done"),
  ));
}

// ---- one stage ----------------------------------------------------------------------------------
/**
 * @param payload { session, items, attempts } from the server, or the copy kept on this computer.
 */
async function runSession(payload, render) {
  const { session, items } = payload;
  // attempts: everything the server has, plus answers still waiting in the outbox for this session.
  const attempts = [...payload.attempts];
  let waiting = [];
  try { waiting = pendingOps().filter((op) => op.kind === 'attempt' && op.sessionId === session.id); } catch { /* storage unavailable */ }
  for (const op of waiting) {
    if (!attempts.some((a) => a.attemptId === op.body.attemptId)) attempts.push({ attemptId: op.body.attemptId, itemId: op.body.itemId, answer: op.body.answer, correct: op.local?.correct });
  }
  const keep = () => { try { saveLesson({ session, items, attempts }); } catch { /* reported when an answer cannot be kept */ } };
  keep();

  const triesFor = (item) => attempts.filter((a) => a.itemId === item.id);
  const isRight = (item, answer) => (item.type === 'choice' ? answer.index === item.answer.index : answer.value === item.answer.equals);
  const settled = (item) => {
    const tries = triesFor(item);
    if (session.assessment || item.type === 'explain') return tries.length > 0;
    return tries.some((a) => a.correct) || tries.length >= session.triesBeforeAnswer;
  };
  const answerText = (item) => (item.type === 'choice' ? item.options[item.answer.index] : String(item.answer.equals));

  const status = h('p', { class: 'save-status', id: 'save-status', role: 'status' });
  const showStatus = (result) => {
    const n = pendingCount();
    status.className = `save-status ${n ? 'waiting' : 'saved'}`;
    if (result?.reason === 'storage') status.textContent = '';
    else if (n === 0) status.textContent = attempts.length ? 'Saved.' : '';
    else status.textContent = `Not saved yet: ${n} ${n === 1 ? 'answer is' : 'answers are'} kept on this computer and will be sent ${result?.reason === 'signed-out' ? 'after you sign in again' : 'when the server can be reached'}.`;
  };

  /**
   * Keep one answer safe, then try to send it. Resolves to { ok: true, confirmed } or
   * { ok: false, why }. confirmed is true only when the server has said the answer is stored.
   */
  async function record(item, answer) {
    const body = { attemptId: uuid(), itemId: item.id, answer, clientAt: Date.now() };
    const local = session.assessment || item.type === 'explain' ? {} : { correct: isRight(item, answer) };
    const op = { opId: body.attemptId, kind: 'attempt', sessionId: session.id, body, local };
    const still = checkpoint();
    let stored = true;
    try { enqueue(op); } catch (err) { if (!(err instanceof StorageError)) throw err; stored = false; }
    let reply;
    let result;
    if (stored) {
      result = await flushFor(op.opId);
      reply = result.reply;
    } else {
      // This computer cannot keep the answer, so it only counts if the server takes it right now.
      try { reply = await sendNow(op); } catch (err) {
        if (!(err instanceof ApiError) || isSuperseded(err)) throw err;
        return { ok: false, why: 'storage' };
      }
    }
    still();
    if (reply?.refused) { showStatus(result); return { ok: false, why: reply.refused }; }
    attempts.push({ attemptId: body.attemptId, itemId: item.id, answer, correct: reply?.correct ?? local.correct });
    keep();
    showStatus(result);
    // The server says if this work was set aside elsewhere (another tab or computer). The answer is saved all the same.
    return { ok: true, confirmed: Boolean(reply), setAside: reply?.sessionState === 'set-aside' };
  }

  const leave = async () => { hush(); await render(); };
  /** This step was set aside on another screen. Nothing is lost; this screen stops showing it. */
  const standDown = () => {
    hush();
    forgetLesson();
    show(h('div', { class: 'student' },
      h('h1', { id: 'set-aside-title' }, 'This part was set aside'),
      h('p', { id: 'set-aside-text' }, 'It was set aside on another screen. Your answers are saved, and you can go back to it from your lessons.'),
      h('button', { id: 'set-aside-continue', onclick: () => render() }, 'Continue')));
  };
  const frame = (position, ...content) => show(h('div', { class: 'lesson', 'data-stage': session.stage, 'data-session': session.id },
    h('div', { class: 'row spread lesson-top' },
      h('p', { class: 'muted', id: 'lesson-where' }, `${session.title} · ${STAGE_NAME[session.stage]}${position ? ` · ${position}` : ''}`),
      h('button', { class: 'plain small', id: 'stop-for-now', onclick: leave }, 'Stop for now')),
    ...content, status));

  async function finish() {
    hush();
    const op = { opId: uuid(), kind: 'complete', sessionId: session.id, body: {} };
    const still = checkpoint();
    let result;
    let reply;
    try {
      enqueue(op);
      result = await flushFor(op.opId);
      reply = result.reply;
    } catch (err) {
      if (!(err instanceof StorageError)) throw err;
      try { reply = await sendNow(op); } catch (sendError) { if (isSuperseded(sendError)) throw sendError; reply = null; }
      result = { reason: reply ? null : 'storage' };
    }
    still();
    if (!reply || reply.refused) {
      // Not confirmed. Say exactly that; the work stays on this computer and is sent later.
      const refused = reply?.refused;
      return show(h('div', { class: 'student' },
        h('h1', { id: 'finish-pending' }, refused ? 'This part could not be finished' : 'All done for now'),
        h('p', { id: 'finish-pending-text' }, refused
          ? 'Something does not match. Please tell your grown-up.'
          : result.reason === 'storage'
            ? 'Your answers could not be sent, and this computer cannot keep them. Do not close this page. Ask a grown-up to check the internet, then press Try again.'
            : 'Your answers are kept on this computer but are not saved yet. They will be sent when the server can be reached.'),
        waitingNote(pendingCount(), result.reason),
        h('button', { id: 'finish-retry', onclick: () => (refused ? leave() : finish()) }, refused ? 'Back' : 'Try again')));
    }
    forgetLesson();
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
      h('p', { class: 'save-status saved', id: 'done-saved' }, 'Saved.'),
      h('button', { id: 'stage-continue', onclick: leave }, 'Continue')));
  }

  async function step() {
    const index = items.findIndex((item) => !settled(item));
    if (index === -1) return finish();
    const item = items[index];
    const position = `${index + 1} of ${items.length}`;
    const feedback = h('div', { class: 'feedback', id: 'feedback', role: 'status' });
    const problem = h('p', { class: 'error', id: 'answer-error', role: 'alert' });
    const speech = item.narration ?? item.prompt;
    const hear = canSpeak() ? h('button', { class: 'plain small', id: 'hear-again', type: 'button', onclick: () => say(speech) }, 'Hear it') : null;
    say(speech);

    // Only this one failure needs the child to stop and fetch help: nothing is safe anywhere.
    const explainFailure = (outcome) => {
      problem.textContent = outcome.why === 'storage'
        ? 'Your answer is not saved. The server cannot be reached and this computer cannot keep it. Do not close this page. Ask a grown-up to check the internet, then press the button again.'
        : 'That answer could not be saved. Please tell your grown-up.';
    };
    const next = h('button', { id: 'next', onclick: () => step() }, index === items.length - 1 ? 'Finish' : 'Next');

    if (item.type === 'explain') {
      const go = h('button', { id: 'next', onclick: (e) => act(e.currentTarget, problem, async () => {
        const outcome = await record(item, { seen: true });
        if (!outcome.ok) return explainFailure(outcome);
        if (outcome.setAside) return standDown();
        await step();
      }) }, index === items.length - 1 ? 'Finish' : 'Next');
      return frame(position, h('h1', { id: 'prompt' }, item.prompt), picture(item.visual),
        h('div', { class: 'explain', id: 'explain-text' }, item.text.split('\n').map((line) => h('p', {}, line))), h('div', { class: 'row' }, go, hear), problem);
    }

    let chosen = null;
    const input = item.type === 'number-entry'
      ? h('input', { type: 'text', id: 'answer-number', inputmode: 'numeric', autocomplete: 'off', maxlength: '5', 'aria-label': 'Your answer' })
      : null;
    const options = item.type === 'choice'
      ? h('div', { class: 'choices', id: 'choices', role: 'group', 'aria-label': 'Choices' }, item.options.map((text, i) => h('button', {
        type: 'button', class: 'choice', 'data-index': String(i), 'aria-pressed': 'false',
        onclick: (e) => {
          chosen = i;
          for (const b of options.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
          check.disabled = false;
        },
      }, text)))
      : null;
    const lock = (locked) => {
      if (input) input.disabled = locked;
      if (options) for (const b of options.querySelectorAll('button')) b.disabled = locked;
    };
    const check = h('button', { id: 'check', disabled: item.type === 'choice', onclick: (e) => act(e.currentTarget, problem, async () => {
      let answer;
      if (item.type === 'number-entry') {
        const text = input.value.trim();
        if (!/^\d{1,5}$/.test(text)) { problem.textContent = 'Type a number using digits.'; return; }
        answer = { value: Number(text) };
      } else {
        if (chosen === null) return;
        answer = { index: chosen };
      }
      const outcome = await record(item, answer);
      if (!outcome.ok) return explainFailure(outcome);
      if (outcome.setAside) return standDown();
      if (session.assessment) {
        // The same words whether the answer was right or wrong. They depend only on whether the
        // server has confirmed the answer: "saved" is never said for one that is still waiting.
        lock(true);
        feedback.replaceChildren(h('p', { id: 'neutral-ack', 'data-confirmed': String(outcome.confirmed) },
          outcome.confirmed ? 'Answer saved.' : 'Answer kept on this computer. It is not saved yet.'));
        check.replaceWith(next);
        return;
      }
      const tries = triesFor(item);
      if (tries.at(-1).correct) {
        lock(true);
        feedback.replaceChildren(h('p', { class: 'ok', id: 'feedback-right' }, 'Yes, that is right.'));
        check.replaceWith(next);
      } else if (tries.length >= session.triesBeforeAnswer) {
        lock(true);
        feedback.replaceChildren(h('p', { id: 'feedback-answer' }, `The answer is ${answerText(item)}.`));
        check.replaceWith(next);
      } else {
        feedback.replaceChildren(h('p', { id: 'feedback-retry' }, 'Not yet. Try again.'), item.hint ? h('p', { class: 'hint', id: 'hint' }, item.hint) : null);
        if (input) { input.value = ''; input.focus(); }
        if (options) { chosen = null; for (const b of options.querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); check.disabled = true; }
      }
    }) }, session.assessment ? 'Save answer' : 'Check');
    if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !check.disabled && check.isConnected) check.click(); });

    frame(position, h('h1', { id: 'prompt' }, item.prompt), picture(item.visual), input, options, feedback, h('div', { class: 'row' }, check, hear), problem);
    // Earlier tries at this question (after a reload or "Keep going") are shown, not lost.
    const earlier = triesFor(item);
    if (earlier.length && !session.assessment) {
      feedback.replaceChildren(h('p', { id: 'feedback-retry' }, `You have tried this ${earlier.length === 1 ? 'once' : `${earlier.length} times`}. Try again.`), item.hint ? h('p', { class: 'hint', id: 'hint' }, item.hint) : null);
    }
    if (input) input.focus();
    return undefined;
  }

  showStatus();
  await step();
}

