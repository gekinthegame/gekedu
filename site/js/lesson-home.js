// The student's side of Phase 2a: today's lessons. One stage at a time is in lesson-session.js.
// Presentation is deliberately plain; story, sound cues, and celebrations arrive in Phase 2b.
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { h, show, showWait, addWarning, explain, act } from './ui.js';
import { queueState, flush, savedLesson, adoptLegacyWork, noteSeen, StorageError } from './outbox.js';
import { identity, moment, rememberedIdentity, forgetPageIdentity, forgetRemembered, noteSignOut, noteFoundName, settleSignOut, askBeforeOpening, supersede } from './identity.js';
import { hush } from './lesson-pictures.js';
import { STAGE_NAME, uuid, waitingNote, queueNotes, runSession, quietly } from './lesson-session.js';
import { worksheetScreen } from './worksheet.js';
import { printScreen } from './print-view.js';
import { fetchLessonStories, openStoryLesson, openLessonCheckScreen } from './story-player.js';

const NOT_SIGNED_OUT = 'Signing out did not work: the server cannot be reached and this computer cannot remember it. Close this window, and tell your grown-up.';
let leaving = null;   // the "I'm done" under way: a function that says whether this page still waits for it
/** True while "I'm done" is under way here. No other screen is drawn then; it draws the next one itself. */
export const childIsLeaving = () => leaving !== null && leaving();

/**
 * "I'm done". From the tap on, the child's page is gone and nothing on it can be used. What is
 * waiting is sent first. Then the server is asked to end this sign-in. If the
 * server cannot be reached, this browser records that it signed out, so that reloading or the
 * connection coming back never puts this child back in; the server is told as soon as it can be.
 * Waiting answers are never thrown away: they stay under this child's name for their next sign-in.
 *
 * Everything here is about the sign-in of the tap (findings CD-1 to CD-3): what is kept in storage
 * and what this page shows are each cleared only if they still belong to it.
 */
async function signOut(render, error) {
  const session = identity()?.session ?? null;
  const address = location.hash;
  supersede();   // whatever this page was still opening is not wanted any more
  const before = showWait();
  const began = moment();
  const stillHere = () => began === moment();
  // Someone signed in after the tap, so this sign-in is over already: the server ends it then.
  const replaced = () => { const kept = rememberedIdentity(); return kept !== null && (kept.session ?? null) !== session; };
  // Before anything is waited for, so that reloading or closing the page cannot undo the tap.
  const isNoted = replaced() || noteSignOut(session);
  leaving = stillHere;
  // Whoever is signed in after this signed in since, and is never opened here without "Continue" (CD-3).
  askBeforeOpening(true);
  try {
    await endChildSignIn({ session, replaced, isNoted });
  } catch (err) {
    if (!stillHere()) return;
    leaving = null;
    if (!replaced()) askBeforeOpening(false);
    // Still signed in: the page comes back, or the one of the address chosen meanwhile opens, and it is said there.
    const warning = err instanceof ApiError && err.status === 0 ? NOT_SIGNED_OUT : explain(err);
    if (location.hash === address) {
      show(before);
      error.textContent = warning;
    } else {
      await render();
      if (!replaced()) addWarning(warning);
    }
    return;
  } finally {
    if (leaving === stillHere) leaving = null;
  }
  if (!stillHere()) return;   // the page is somebody else's by now
  forgetPageIdentity();
  await render();
}

/**
 * The sign-in of the child on this page, when what was kept of it here does not name it (finding CD-4R5).
 * Null if a grown-up, nobody, or (`wrong_child`) another child is signed in by now: then this child's is over.
 */
async function signInOfThisChild() {
  try {
    const now = await api('GET', '/api/session', undefined, { anyScreen: true });
    return now.role === 'student' ? now.sessionId : null;
  } catch (err) {
    if (err instanceof ApiError && err.code === 'wrong_child') return null;
    throw err;
  }
}

/**
 * Send what is waiting and end this one sign-in, by its name and never any other. Throws if the server
 * did not end it and it could not be noted here.
 */
async function endChildSignIn({ session, replaced, isNoted }) {
  let named = session;
  let unknown = null;
  // Asked before anything else is waited for: whoever signs in during that wait has another sign-in.
  if (session === null) {
    try { named = await signInOfThisChild(); } catch (err) { unknown = err; }
    // Not if the child signed in again elsewhere meanwhile: it is that sign-in. Nor if nothing was noted: the page may have to come back.
    if (named !== null && isNoted && !replaced()) noteFoundName(named);
  }
  try { await flush(); } catch (err) { if (!isSuperseded(err)) throw err; }
  if (replaced()) return;
  const both = new Set([named, session]);   // the same one twice, unless its name had to be asked for
  try {
    if (unknown) throw unknown;
    if (named !== null) await api('POST', '/api/logout', { session: named }, { anyScreen: true, onlyThat: true });
  } catch (err) {
    if (replaced()) return;
    if (!isNoted) throw err;
    both.forEach(forgetRemembered);   // the note stays: the next start of the page tells the server
    return;
  }
  both.forEach(settleSignOut);
}

/** The server cannot be reached. Work that was already started can continue from this computer. */
function offlineHome(render, saved, queue) {
  const offlineError = h('p', { class: 'error', id: 'home-error', role: 'alert' });
  return show(h('div', { class: 'student' },
    h('h1', { id: 'offline-title' }, 'The server cannot be reached'),
    waitingNote(queue.waiting, 'offline'), queueNotes(queue),
    saved
      ? h('div', {}, h('p', {}, 'You can keep going with the lesson you started. Your answers will be kept here and sent later.'),
        h('button', { id: 'resume-offline', onclick: () => quietly(runSession(saved, render)) }, 'Keep going'))
      : h('p', {}, 'Ask a grown-up to check the internet, then try again.'),
    h('p', {}, h('button', { class: 'plain', id: 'retry-online', onclick: () => render() }, 'Try again')),
    // Signing out works without the server too: this computer remembers it (see signOut).
    offlineError,
    h('p', {}, h('button', { class: 'plain', id: 'student-logout', onclick: (e) => act(e.currentTarget, offlineError, () => signOut(render, offlineError)) }, "I'm done")),
  ));
}

/** One tap on a lesson card: start a step, go back to unfinished work, or leave the open work for something else. */
async function startWork({ render, error }, lesson, stage, sessionId) {
  // Anything still waiting is sent first, so no answer is left behind when work is set aside.
  // "Nothing waiting" only counts if the queue could actually be read and sent (audit finding
  // S0-F4): a queue this computer cannot read is not an empty queue.
  // This tap is for the child and the screen of this moment. After every wait below, on the server
  // or on this computer's storage, it stops if that has changed (audit finding QB-I1).
  const still = checkpoint();
  const sent = await flush();
  still();
  if (sent.reason === 'storage' || sent.damaged > 0) { error.textContent = 'This computer cannot check whether your answers are saved, so nothing was changed. Tell your grown-up.'; return; }
  // Answers held back because their own lesson's file is missing do not stop other work.
  if (sent.waiting > sent.held || sent.reason) { error.textContent = 'Your answers are still waiting to be saved. Try again when the server can be reached.'; return; }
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
    // A child is told nothing about paying (docs/PAYMENTS.md section 2).
    if (err instanceof ApiError && err.code === 'subscription_needed') { error.textContent = 'You cannot start this right now. Ask your grown-up to look at their page.'; return; }
    throw err;
  }
  // The count of answers the server holds goes with every "finished" sent for this step.
  try { await noteSeen(payload.session.id, payload.attempts.length); } catch (err) { if (!(err instanceof StorageError)) throw err; }
  still();
  await runSession(payload, render);
}

/** The one thing suggested first for a lesson. */
function mainOffer(lesson, go) {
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
  return body;
}

/** Everything else that may be done now: the check, a review, and other steps of the lesson. */
function otherOffers(lesson, go) {
  const check = lesson.check ?? {};
  const steps = lesson.lesson?.steps ?? [];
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
  return more;
}

function lessonCard(home, lesson) {
  const go = (button, stage, sessionId = uuid()) => act(button, home.error, () => startWork(home, lesson, stage, sessionId));
  const body = mainOffer(lesson, go);
  const more = otherOffers(lesson, go);
  // A "finished" for this step was refused: the step stays open until its missing answer is given.
  const unfinished = lesson.action === 'resume' && home.queue.unfinished.includes(lesson.sessionId);
  return h('section', { class: 'card lesson-card', 'data-pack': lesson.packId, 'data-action': lesson.action },
    h('h2', {}, lesson.title), lesson.mastered ? h('p', { class: 'ok lesson-mastered' }, 'You have mastered this.') : null,
    unfinished ? h('p', { class: 'error lesson-unfinished', role: 'status' }, 'This part is not finished yet. A question still needs an answer.') : null, body,
    lesson.lesson?.optional && !lesson.mastered ? h('p', { class: 'muted lesson-optional' }, 'You passed a check, so the rest of this lesson is up to you.') : null,
    more.length ? h('div', { class: 'lesson-more' }, more) : null);
}

function gameStartKey(who, lessonId, version, stage, mode = 'fast') {
  const key = `gek_game_start_v1:${who}:${lessonId}.${version}:${stage}:${mode}`;
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const made = uuid();
    sessionStorage.setItem(key, made);
    return made;
  } catch {
    return uuid();
  }
}

function clearGameStartKey(who, lessonId, version, stage, mode = 'fast') {
  try { sessionStorage.removeItem(`gek_game_start_v1:${who}:${lessonId}.${version}:${stage}:${mode}`); } catch { /* ignore */ }
}

async function openGameStage(sheet, stageName, mode = 'fast') {
  const who = `${identity().family}.${identity().child}`;
  const startKey = gameStartKey(who, sheet.lessonId, sheet.version, stageName, mode);
  const res = await api(
    'POST',
    `/api/student/worksheets/${encodeURIComponent(sheet.lessonId)}/${sheet.version}/game-sittings`,
    { stage: stageName, mode, startKey },
  );
  clearGameStartKey(who, sheet.lessonId, sheet.version, stageName, mode);
  location.href = `/play.html?role=student&sitting=${encodeURIComponent(res.sitting.id)}`;
}

/** A lesson in the new format that this child was given: worksheet, print, and any offered/open game stages. */
function worksheetCard(render, error, sheet) {
  const openGameButtons = (sheet.openSittings ?? []).map((s) => h('button', {
    class: 'plain game-continue',
    'data-sitting': s.id,
    'data-stage': s.stageName,
    onclick: () => { supersede(); location.href = `/play.html?role=student&sitting=${encodeURIComponent(s.id)}`; },
  }, `Continue ${s.stageName} (${s.done}/${s.total})`));
  const openStages = new Set((sheet.openSittings ?? []).map((s) => s.stageName));
  const playButtons = sheet.currentGame?.available
    ? (sheet.currentGame.stages ?? [])
      .filter((stageName) => !openStages.has(stageName))
      .map((stageName) => h('button', {
        class: 'plain game-play',
        'data-stage': stageName,
        onclick: (e) => { supersede(); return act(e.currentTarget, error, () => openGameStage(sheet, stageName)); },
      }, `Play ${stageName}`))
    : [];
  const buttonRow = h('div', { class: 'row' },
    h('button', { class: 'worksheet-open', onclick: (e) => { supersede(); return act(e.currentTarget, error, () => worksheetScreen(render, sheet)); } }, 'Open the worksheet'),
    // The sheet on paper, as its author laid it out. The server sends a child the student sheet only (docs/LESSON_FORMAT_L4.md).
    h('button', { class: 'plain worksheet-print', onclick: (e) => { supersede(); return act(e.currentTarget, error, () => printScreen(`/api/student/worksheets/${encodeURIComponent(sheet.lessonId)}/${sheet.version}/print`, render)); } }, 'Print it'),
    ...openGameButtons,
    ...playButtons);
  if (sheet.format !== 1 && sheet.hasStories !== false) {
    const still = checkpoint();
    fetchLessonStories(sheet.lessonId, sheet.version).then((data) => {
      still();
      if (!data?.stories?.length) return;
      buttonRow.append(h('button', {
        class: 'plain story-open-lesson',
        'data-lesson': sheet.lessonId,
        onclick: (e) => {
          supersede();
          return act(e.currentTarget, error, () => openStoryLesson(sheet, render, {
            listData: data,
            onGoToCheck: () => openLessonCheckScreen(sheet, render, {
              startWork: (btn, errEl, lesson, stage, sessionId) => act(btn, errEl, () => startWork({ render, error: errEl }, lesson, stage, sessionId)),
              onOpenWorksheet: () => worksheetScreen(render, sheet),
            }),
          }));
        },
      }, data.stories.length === 1 ? 'Open story' : `Open stories (${data.stories.length})`));
    }).catch((err) => { if (!isSuperseded(err)) { /* keep Format 1 card untouched */ } });
  }
  return h('section', { class: 'card worksheet-card', 'data-lesson': sheet.lessonId, 'data-version': String(sheet.version) },
    h('h2', {}, sheet.title),
    // From this tap on, a worksheet asked for earlier is out of date: its slower reply must not
    // replace the one chosen now (audit finding L3a-R1).
    buttonRow);
}

function resumableGameCard(item) {
  return h('section', { class: 'card resumable-game-card', 'data-sitting': item.id, 'data-lesson': item.lessonId },
    h('h2', {}, item.lessonTitle),
    h('p', {}, `Unfinished game: ${item.stageName} (${item.done}/${item.total}).`),
    h('div', { class: 'row' },
      h('button', {
        class: 'plain game-continue',
        'data-sitting': item.id,
        onclick: () => { supersede(); location.href = `/play.html?role=student&sitting=${encodeURIComponent(item.id)}`; },
      }, 'Continue game')));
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
    const kept = await queueState();
    still();
    return offlineHome(render, saved, kept);
  }

  const [me, todayData, worksheetData] = await Promise.all([api('GET', '/api/student/me'), api('GET', '/api/student/today'), api('GET', '/api/student/worksheets')]);
  const worksheets = worksheetData.worksheets ?? [];
  const resumableGames = worksheetData.resumableGames ?? [];
  still();
  // Work kept here from before each child had their own storage belongs to one child only.
  if (me.adoptsLegacyWork) {
    // The old list is sent with this child's own from now on, straight away, like any other waiting
    // answers. If that settled anything, this screen is drawn again from what the server now has.
    // (Each old entry is then on record, so this happens once.)
    adoptLegacyWork();
    const taken = await flush();
    still();
    if (taken.results.size > 0) return studentHome(render);
    sync = taken;
    try { saved = savedLesson(); } catch { /* reported above */ }
  }
  const queue = await queueState();
  still();
  const error = h('p', { class: 'error', id: 'home-error', role: 'alert' });
  show(h('div', { class: 'student' },
    h('h1', { id: 'student-hello' }, `Hello, ${me.displayName}!`),
    storageBroken ? h('p', { class: 'error', id: 'storage-warning', role: 'alert' }, 'This computer cannot keep work safe while the internet is off. Tell your grown-up.') : null,
    waitingNote(queue.waiting, sync.reason), queueNotes(queue),
    todayData.lessons.length ? todayData.lessons.map((lesson) => lessonCard({ render, error, queue }, lesson)) : (worksheets.length || resumableGames.length) ? null : h('p', { id: 'no-lessons' }, 'Your lessons are coming soon.'),
    worksheets.map((sheet) => worksheetCard(render, error, sheet)),
    resumableGames.length ? h('div', { id: 'resumable-games' }, h('h2', {}, 'Games in progress'), resumableGames.map(resumableGameCard)) : null,
    error,
    h('button', { class: 'plain', id: 'student-logout', onclick: (e) => act(e.currentTarget, error, () => signOut(render, error)) }, "I'm done"),
  ));
}
