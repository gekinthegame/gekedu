// Small shared helpers for every screen: building elements, showing a screen, and turning errors
// into sentences. Text is always set as text, never as HTML.
import { ApiError, isSuperseded } from './api.js';
import { isLeftOpen } from './identity.js';

const app = document.getElementById('app');

/** Build an element. Text is always set as text, never as HTML. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (name === 'onclick') el.addEventListener('click', value);
    else if (name === 'onsubmit') el.addEventListener('submit', value);
    else if (name === 'onchange') el.addEventListener('change', value);
    else if (value === true) el.setAttribute(name, '');
    else el.setAttribute(name, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}
const NOT_PUT_AWAY = 'Your lesson is still on this computer. Get your grown-up before anyone else uses it.';
const isNotPutAway = (node) => node.dataset?.notPutAway !== undefined;
/**
 * Replace the screen. Lists are flattened and empty entries skipped, as in h(). Every screen says so
 * as long as a lesson could not be put away, whichever screen comes next.
 */
export const show = (...nodes) => {
  app.replaceChildren(...nodes.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false && !isNotPutAway(n)));
  if (isLeftOpen()) app.prepend(h('p', { class: 'error', id: 'page-warning', role: 'alert', 'data-not-put-away': true }, NOT_PUT_AWAY));
};
/**
 * What stands there while the server is asked what comes next, so that nothing of whoever was here
 * stays on the screen. Returns what it replaced, for a caller that may have to put it back.
 */
export function showWait() {
  const before = [...app.childNodes];
  show(h('p', { class: 'muted', id: 'one-moment', role: 'status' }, 'One moment…'));
  return before;
}
/** Say something on top of whatever screen is showing. */
export const addWarning = (text) => app.prepend(h('p', { class: 'error', id: 'page-warning', role: 'alert' }, text));
/** Another tab signed someone else in on this computer. This tab stops, sends nothing, deletes nothing. */
export function someoneElseScreen(render) {
  show(h('div', { class: 'student' },
    h('h1', { id: 'someone-else-title' }, 'Someone else is signed in now'),
    h('p', { id: 'someone-else-text' }, 'This computer was signed in again in another window. Nothing here was changed.'),
    h('button', { id: 'someone-else-continue', onclick: () => render({ goOn: true }) }, 'Continue'),
  ));
}

export const when = (ms) => new Date(ms).toLocaleString();

export const MESSAGES = {
  offline: 'Cannot reach the server. Check that it is running, then try again.',
  setup_code_rejected: 'That setup code is not right, or it has run out. Check the code shown in the terminal; a new one is made each time the server starts.',
  signup_closed: 'New family accounts cannot be created here right now.',
  signup_limited: 'Too many new accounts have been started from here. Please try again later.',
  signed_in: 'You are already signed in.',
  no_legacy_passkey: 'This computer has no older passkey to use. Sign in with your passkey, or use your recovery code.',
  device_of_another_family: 'This computer is already approved by another family. It can belong to one family only.',
  too_many_children: 'No more children can be added to this family.',
  wrong_child: 'Someone else is signed in on this computer now.',
  child_required: 'Choose which child first.',
  too_many_attempts: 'Too many tries. Please wait a while before trying again.',
  passkey_rejected: 'That passkey was not accepted.',
  challenge_invalid: 'That took too long. Please try again.',
  recovery_rejected: 'That recovery code is not right.',
  already_set_up: 'Setup has already been completed.',
  last_passkey: 'You cannot remove your only passkey. Add another one first.',
  not_signed_in: 'Please sign in again.',
  forbidden: 'You are not allowed to do that.',
  invalid_request: 'Please check what you entered.',
  passkey_exists: 'That passkey is already registered.',
  stage_not_available: 'That part of the lesson is not ready yet.',
  content_unavailable: 'This lesson cannot be opened right now. Please tell your grown-up.',
  changed_since_preview: 'This lesson changed after you opened it. Look at it again first.',
  pack_invalid: 'This draft has problems and cannot be released.',
  not_a_draft: 'Only a draft can be released.',
  not_released: 'Only a released version can be withdrawn.',
  themes_not_available: 'Lessons with a theme cannot be released yet.',
  games_not_available: 'Lessons with a game cannot be released yet.',
  recheck_needed: 'This draft was accepted by an earlier lesson checker. Start the server again with its folder in place.',
  test_lessons_not_allowed: 'This server does not allow test lessons.',
  lesson_files_damaged: 'The stored files of this lesson do not match it. It was not released.',
  not_available: 'This lesson is not available: it has been withdrawn, or it is not released.',
  answering_unavailable: 'Answers cannot be checked right now. Tell your grown-up.',
  invalid_answer: 'That is not an answer this question can take. Look at the boxes again.',
  unknown_question: 'This question is not part of this worksheet any more. Go back and open it again.',
  too_many_tries: 'That is a lot of tries. Ask your grown-up to look at this one with you.',
  try_id_conflict: 'Something went wrong with that answer. Press the button again.',
  draft_changed: 'Your work changed on another screen. Go back and open the worksheet again.',
  different_lesson_in_family: 'Your family already has a different lesson under this number from before the library.',
  retired: 'That version was retired before the library and cannot be approved again.',
  request_id_conflict: 'That did not go through. Go back and try again.',
  subscription_needed: 'Your family needs a subscription for this. See “Subscription” at the top of the Parent page. Nothing was changed.',
  already_subscribed: 'Your family already has a subscription. Press “Check again” to see it.',
  payment_being_checked: 'Your payment is still being checked. Wait a moment, then press “Check again”. You do not need to pay again.',
  price_unavailable: 'You cannot subscribe at this moment. Nothing was changed. Please try again later.',
  no_subscription: 'There is nothing to manage yet.',
  billing_busy: 'Your subscription is being checked at this moment. Wait a moment, then try again.',
  stripe_unavailable: 'Stripe, the payment company, cannot be reached right now. Nothing was changed. Please try again later.',
  too_many_pairs: 'That is too many at once. Approve fewer lessons or children at a time.',
};
export function explain(err) {
  if (err instanceof ApiError) return MESSAGES[err.code] ?? 'Something went wrong. Please try again.';
  if (err?.name === 'NotAllowedError') return 'The passkey request was cancelled or timed out.';
  if (err?.name === 'InvalidStateError') return 'This passkey is already registered.';
  return 'Something went wrong. Please try again.';
}

/** Run an action from a button: disable it while running and show any error in `errorEl`. */
export async function act(button, errorEl, fn) {
  if (errorEl) errorEl.textContent = '';
  if (button) button.disabled = true;
  try {
    await fn();
  } catch (err) {
    // Work overtaken by a newer screen says nothing: the newer screen is already showing.
    if (isSuperseded(err)) return;
    if (errorEl) errorEl.textContent = explain(err);
    else console.error(err);
  } finally {
    if (button && button.isConnected) button.disabled = false;
  }
}
