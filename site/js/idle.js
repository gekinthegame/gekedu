// A parent is signed out after a time without use: the page's part (docs/PARENT_IDLE_SIGN_OUT.md).
//
// The server decides when a parent's sign-in ends. This page holds the time the server last gave it,
// tells the server when a person uses the page, warns before the time is up, and clears itself when
// it is. It never ends a sign-in by itself: a tab that knows less than another can clear only itself.
import { api, ApiError } from './api.js';
import { h, act } from './ui.js';

// { session, until }: the confirmed time, shared by this browser's tabs. An opaque id and a time.
const UNTIL_KEY = 'gek_parent_until_v1';
// { session }: the sign-in whose screen was cleared for want of use. The server may still hold it, if
// its answer to our last "in use" was lost; this browser does not go back into it without a passkey.
const CLEARED_KEY = 'gek_parent_cleared_v1';
const MINUTE = 60_000;
/** Presses this soon after the warning opens were aimed at what was there before. */
const SETTLE_MS = 500;

// The computer's clock can be set back while a page is open, and the browser's running clock may stand
// still while the computer sleeps. This one moves on by whichever of the two moved further, so it never
// goes back and never stands still.
let time = Date.now();
let seenClock = time;
let seenRunning = performance.now();
/** The time by which a parent's sign-in is counted on this page. */
export function now() {
  const clock = Date.now();
  const running = performance.now();
  time += Math.max(clock - seenClock, running - seenRunning);
  seenClock = clock;
  seenRunning = running;
  return time;
}

/** What is being watched: { session, limit, until, endsAt, toldAt, usedAt }, or null when no parent's screen is showing. */
let watched = null;
let warning = null;
let timer = null;
let ended = null;
/**
 * Called when the time is up, with { codeWasMade, byChoice }. The screen must be cleared at once.
 * `byChoice`: the parent pressed "Sign out now" in the warning, and the server has ended the sign-in.
 */
export const onIdleEnd = (handler) => { ended = handler; };

const warnMs = () => Math.min(MINUTE, watched.limit / 2);
const tellMs = () => Math.min(MINUTE, watched.limit / 5);

function shareTime() {
  try { localStorage.setItem(UNTIL_KEY, JSON.stringify({ session: watched.session, until: watched.until })); } catch { /* storage refused: this tab counts alone */ }
}
/** Take a later time another tab was given for this same sign-in, if it is one the server could have given. */
function learnFromTabs() {
  let other = null;
  try { other = JSON.parse(localStorage.getItem(UNTIL_KEY)); } catch { /* unreadable: nothing to learn */ }
  if (other?.session !== watched.session || !Number.isFinite(other.until)) return;
  if (other.until > watched.until && other.until <= Math.min(now() + watched.limit, watched.endsAt)) watched.until = other.until;
}

/** Was this sign-in's screen cleared here for want of use? It must then be ended, not shown again. */
export function wasCleared(session) {
  try { return JSON.parse(localStorage.getItem(CLEARED_KEY))?.session === session; } catch { return false; }
}

/** Call `handler` when another tab takes away the note of a cleared screen, because its sign-in is in use there. */
export function onReopened(handler) {
  window.addEventListener('storage', (event) => { if (event.key === CLEARED_KEY && event.newValue === null) handler(); });
}

// While a tab shows a parent's screen it holds a lock named after the sign-in. The browser gives the
// lock up by itself when the tab is closed or breaks, so unlike a note in storage it is never out of date.
const lockOf = (session) => `gek_parent_shown_${session}`;
let letGo = null;
function holdLock(session) {
  const held = new Promise((release) => { letGo = release; });
  navigator.locks?.request(lockOf(session), { mode: 'shared' }, () => held).catch(() => { /* no locks here: other tabs take this one for closed */ });
}
/** Does another tab still show this sign-in's screen? It may be waiting for the server to confirm its use. */
export async function isShownElsewhere(session) {
  try { return (await navigator.locks.query()).held.some((lock) => lock.name === lockOf(session)); } catch { return false; }
}

/** The sign-in whose screen this tab is showing, or null. */
export const watchedSession = () => watched?.session ?? null;

let codesAsked = 0;
/** Wait for a reply that brings a new recovery code. If the time runs out meanwhile, the parent must be told of that code. */
export async function bringingCode(reply) {
  codesAsked += 1;
  try { return await reply; } finally { codesAsked -= 1; }
}

/** The server has just confirmed that a person is using this sign-in in this tab, so another tab's clearing does not close it. */
function reopen(session) {
  try { if (wasCleared(session)) localStorage.removeItem(CLEARED_KEY); } catch { /* storage refused: there is no note */ }
}

/** The time is up: forget the sign-in, then clear the screen. Nothing is sent. */
function end({ byChoice = false } = {}) {
  const codeWasMade = codesAsked > 0 || Boolean(document.getElementById('recovery-code'));
  try { localStorage.setItem(CLEARED_KEY, JSON.stringify({ session: watched.session })); } catch { /* storage refused: see the design, section 5 */ }
  stopWatching();
  ended?.({ codeWasMade, byChoice });
}

/**
 * Watch the parent's sign-in that a reply described, counting from when its request was sent.
 * @param {{ sessionId: string, idle: { limitMs: number, leftMs: number, endsInMs: number } }} reply
 * @param {number} sentAt
 * @returns {boolean} false if the time is already up: the screen was cleared, and nothing may be drawn over it
 */
export function watchParent({ sessionId, idle }, sentAt) {
  if (watched?.session !== sessionId) {
    stopWatching();
    watched = { session: sessionId, limit: idle.limitMs, until: 0, endsAt: 0, toldAt: 0, usedAt: null };
    holdLock(sessionId);
  }
  watched.until = Math.max(watched.until, sentAt + idle.leftMs);
  watched.endsAt = sentAt + idle.endsInMs;
  shareTime();
  look();
  return watched !== null;
}

/** No parent's screen is showing any more, or the sign-in is another one. */
export function stopWatching() {
  clearTimeout(timer);
  watched = null;
  letGo?.();
  letGo = null;
  closeWarning();
}

/** Compare the time with the clock and do what is due. Safe to call at any moment. */
function look() {
  clearTimeout(timer);
  if (!watched) return;
  learnFromTabs();
  const left = watched.until - now();
  if (left <= 0) { end(); return; }
  if (left <= warnMs()) {
    watched.usedAt = null;
    openWarning(left);
    timer = setTimeout(look, left);
    return;
  }
  closeWarning();
  const tellIn = watched.usedAt === null ? Infinity : Math.max(0, watched.toldAt + tellMs() - now());
  if (tellIn === 0) tellWaitingUse();
  timer = setTimeout(look, Math.min(left - warnMs(), tellIn || Infinity));
}

/** Send use that is waiting, unless it is too old to speak of now (the computer slept meanwhile). */
function tellWaitingUse() {
  const fresh = now() - watched.usedAt <= tellMs() * 1.25;
  watched.usedAt = null;
  if (fresh) tell().catch(() => { /* not confirmed, so nothing is lengthened; the next use tries again */ });
}

/** Tell the server a person is using this sign-in. Only its answer lengthens the time. */
async function tell() {
  const { session } = watched;
  const sentAt = now();
  watched.toldAt = sentAt;
  try {
    const said = await api('POST', '/api/parent/active', { session }, { anyScreen: true });
    if (watched?.session !== session) return;   // cleared meanwhile: the lock stays
    reopen(session);
    watchParent(said, sentAt);
  } catch (err) {
    // The server had already ended it.
    if (err instanceof ApiError && err.status === 401 && watched?.session === session) end();
    throw err;
  }
}

/** A press, a key, the wheel or a finger anywhere on the page. */
function used(event) {
  if (!watched) return;
  if (now() >= watched.until) {
    look();
    if (watched) return;
    // The first press after the time was up finds the parent signed out, and does nothing else.
    event.stopImmediatePropagation();
    if (event.cancelable) event.preventDefault();
    return;
  }
  // A key held down is not a person, nor is a press made by a program; and the warning is answered only by its buttons.
  if (warning || event.repeat || !event.isTrusted) return;
  const first = watched.usedAt === null;
  watched.usedAt = now();
  if (first) look();
}

/** Count use in a document: this page, or a page shown in a frame of it. */
export function countUseIn(target) {
  for (const type of ['pointerdown', 'keydown', 'click']) target.addEventListener(type, used, { capture: true });
  for (const type of ['wheel', 'touchmove']) target.addEventListener(type, used, { capture: true, passive: true });
}

// -- the warning --

const inWords = (ms) => { const seconds = Math.max(1, Math.round(ms / 1000)); return seconds === 1 ? '1 second' : `${seconds} seconds`; };

function openWarning(left) {
  if (warning) return;
  const { session } = watched;
  const lasting = watched.endsAt > watched.until + 1000;   // false when the longest time a sign-in may last is what is running out
  const openedAt = now();
  const error = h('p', { class: 'error', id: 'idle-error', role: 'alert' });
  const onPress = (what) => (e) => { if (now() - openedAt >= SETTLE_MS) act(e.currentTarget, error, what); };
  const title = h('h2', { id: 'idle-title', tabindex: '-1', autofocus: true }, lasting ? 'Are you still there?' : 'Your sign-in is ending');
  warning = h('dialog', { class: 'idle-warning', id: 'idle-warning', role: 'alertdialog', 'aria-labelledby': 'idle-title', 'aria-describedby': 'idle-text' },
    title,
    h('p', { id: 'idle-text' }, lasting
      ? `This page has not been used for a while. You will be signed out in ${inWords(left)}.`
      : `You have been signed in for as long as one sign-in lasts. You will be signed out in ${inWords(left)}. Then sign in again to go on.`),
    h('div', { class: 'row' },
      lasting ? h('button', { id: 'idle-stay', type: 'button', onclick: onPress(tell) }, 'Stay signed in') : null,
      h('button', { class: 'plain', id: 'idle-leave', type: 'button', onclick: onPress(async () => { await api('POST', '/api/logout', { session }); end({ byChoice: true }); }) }, 'Sign out now')),
    error);
  // Escape must not answer it either. A browser may close a dialog on a second Escape all the same.
  warning.addEventListener('cancel', (e) => e.preventDefault());
  warning.addEventListener('close', (e) => { if (e.currentTarget === warning) warning.showModal(); });
  document.body.append(warning);
  // What is behind cannot be reached. The focus goes to the heading, so a key answers nothing.
  warning.showModal();
}
function closeWarning() {
  if (!warning) return;
  warning.close();   // gives the focus back to where it was
  warning.remove();
  warning = null;
}

// -- when to look --

countUseIn(window);
// Timers stop while the computer sleeps and run slowly in a hidden tab.
document.addEventListener('visibilitychange', look);
window.addEventListener('focus', look);
window.addEventListener('pageshow', look);
window.addEventListener('storage', (event) => { if (event.key === UNTIL_KEY) look(); });
