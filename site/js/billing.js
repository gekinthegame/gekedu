// The family's subscription, on the parent's page, and the operator's part of it (docs/PAYMENTS.md).
// Paying, cards and receipts are on Stripe's own pages: no script of Stripe's runs on this site, and
// nothing here knows a card. What is shown is what the server last heard from Stripe; that a parent
// came back from Stripe proves nothing, so then the server is told to ask.
import { api, ApiError, isSuperseded } from './api.js';
import { h, act, explain } from './ui.js';

const CAME_BACK = /[?&]billing=(back|left)\b/;
const day = (ms) => new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
/** An amount as Stripe writes it: in the smallest coin of its currency. */
function money({ amount, currency }) {
  const format = new Intl.NumberFormat(undefined, { style: 'currency', currency });
  return format.format(amount / 10 ** format.resolvedOptions().maximumFractionDigits);
}

const until = (ms) => (ms === null ? '' : ` until ${day(ms)}`);
/** The state in a sentence or two: [is it well, the words]. */
const STATES = {
  active: (b) => (b.endsAt === null
    ? [true, `Your family is subscribed.${b.paidUntil === null ? '' : ` It is paid until ${day(b.paidUntil)}, and then goes on by itself each month.`}`]
    : b.endsAt > (b.paidUntil ?? 0)
      // Stripe can be told to end one later than the month that is paid, and then it goes on charging until that day.
      ? [true, `Your subscription ends on ${day(b.endsAt)}. Until then it goes on as before, and so do its monthly payments.`]
      : [true, `You have ended your subscription. It still works${until(b.endsAt)}, and no more monthly payments will be taken.`]),
  trialing: (b) => [true, `Your family's subscription works${until(b.endsAt ?? b.paidUntil)}.`],
  past_due: () => [false, 'Your last payment did not go through. Everything still works for now. Please check your card at Stripe, so that your subscription does not end.'],
  unpaid: () => [false, 'Your payments did not go through, so your subscription has stopped. Please check your card at Stripe.'],
  paused: () => [false, 'Your subscription is paused.'],
  canceled: (b) => [false, `Your subscription ended${b.endsAt === null ? '' : ` on ${day(b.endsAt)}`}.`],
};
/** The states that give access while Stripe's answer is fresh enough (api/src/billing-state.js). */
const LETS_IN = new Set(['active', 'trialing', 'past_due']);
const NONE = () => [false, 'Your family has no subscription.'];

function sentence(b) {
  if (b.freeAccess) {
    return [true, b.canSubscribe
      ? 'Your family has free access. There is nothing to pay.'
      : 'Your family has free access, and a subscription as well. You do not need the subscription, and you can end it at Stripe.'];
  }
  // A state that gives access, but not confirmed for too long after the paid time: whatever it was, it no longer holds.
  if (!b.access && LETS_IN.has(b.status)) {
    return [false, b.status === 'past_due'
      ? 'Your last payment did not go through, and Stripe has not told us since whether it was put right. Please check your card at Stripe.'
      : 'Your paid time is over, and Stripe has not told us yet whether it goes on.'];
  }
  return (Object.hasOwn(STATES, b.status ?? '') ? STATES[b.status] : NONE)(b);
}

/** Draws the card again from `b`, the server's word. */
function draw(card, b, { note = '', ask }) {
  const error = h('p', { class: 'error', id: 'billing-error', role: 'alert' });
  const [well, words] = sentence(b);
  // Stripe's page opens in this tab, so that the way back ends on this page.
  const goTo = (what) => (e) => act(e.currentTarget, error, async () => { location.assign((await api('POST', `/api/parent/billing/${what}`, {})).url); });
  const offer = !b.freeAccess && b.canSubscribe;
  card.replaceChildren(
    h('h2', {}, 'Subscription'),
    h('p', { id: 'billing-state', class: well ? 'ok' : 'error', 'data-status': b.status ?? 'none' }, words),
    ...(b.access ? [] : [h('p', { id: 'billing-stopped' }, 'Until your family has a subscription, you cannot give new lessons and your children cannot begin new parts of a lesson. Nothing is deleted: everything already given can be finished, and you can see and print all of it.')]),
    ...(b.unchecked ? [h('p', { class: 'muted', id: 'billing-unchecked' }, 'Stripe could not be reached just now. This is what it told us last.')] : []),
    ...(note ? [h('p', { id: 'billing-note' }, note)] : []),
    ...(offer && b.price ? [h('p', { id: 'billing-price' }, h('strong', {}, `${money(b.price)} a month`), ' for the whole family, however many children. You can end it whenever you like.')] : []),
    ...(offer && !b.price ? [h('p', { id: 'billing-no-price' }, 'The price cannot be shown right now, so you cannot subscribe at this moment. Please try again later.')] : []),
    h('div', { class: 'row' },
      offer && b.price ? h('button', { id: 'billing-subscribe', onclick: goTo('checkout') }, 'Subscribe') : null,
      b.canManage ? h('button', { class: b.canSubscribe ? 'plain' : '', id: 'billing-manage', onclick: goTo('portal') }, b.canSubscribe ? 'Past payments' : 'Manage or cancel') : null,
      b.freeAccess && b.canSubscribe ? null : h('button', { class: 'plain', id: 'billing-check', onclick: (e) => act(e.currentTarget, error, () => ask(true)) }, 'Check again')),
    error,
    ...(offer || b.canManage ? [h('p', { class: 'muted' }, 'Paying and cards are on the pages of Stripe, the payment company. We never see your card.')] : []),
    h('p', { class: 'muted' }, 'Your billing reference, if you are asked for it: ', h('code', { id: 'billing-reference' }, b.reference)),
  );
}

/**
 * The subscription card. It is empty at first and fills when the server answers, so a slow answer
 * from Stripe never keeps the rest of the parent's page waiting. With billing off it goes away.
 */
export function billingCard() {
  const card = h('section', { class: 'card', id: 'billing', 'aria-live': 'polite', hidden: true });
  const cameBack = CAME_BACK.exec(location.hash)?.[1] ?? null;
  const say = (...nodes) => { card.replaceChildren(h('h2', {}, 'Subscription'), ...nodes); card.hidden = false; };
  /** Ask the server; with `atStripe`, it asks Stripe first even if it has a fresh answer. */
  const ask = async (atStripe, note = () => '') => {
    let trouble = null;
    if (atStripe) {
      try { await api('POST', '/api/parent/billing/refresh', {}); } catch (err) {
        if (!(err instanceof ApiError) || !['stripe_unavailable', 'billing_busy'].includes(err.code)) throw err;
        trouble = err;
      }
    }
    const b = await api('GET', '/api/parent/billing');
    draw(card, b, { note: trouble ? explain(trouble) : note(b), ask });
    card.hidden = false;
  };
  const first = async () => {
    if (cameBack === 'back') say(h('p', { id: 'billing-checking', role: 'status' }, 'Checking with Stripe…'));
    try {
      await ask(cameBack === 'back', (b) => (cameBack === 'back' && !b.access && b.canSubscribe ? 'Stripe does not show a subscription yet. If you have just paid, wait a moment and press “Check again”.' : ''));
      // Asked once: drawing this page again, or reloading it, does not count as coming back again.
      if (cameBack) history.replaceState(history.state, '', '#/parent');
    } catch (err) {
      if (isSuperseded(err)) return;
      if (err instanceof ApiError && err.status === 404) { card.remove(); return; }
      const error = h('p', { class: 'error', id: 'billing-error', role: 'alert' }, explain(err));
      say(error, h('button', { class: 'plain', id: 'billing-again', onclick: () => first() }, 'Try again'));
    }
  };
  first();
  return card;
}

/** The operator's part: how many families are in which state, and free access by reference. Nothing when billing is off. */
export function operatorBillingCard(billing) {
  if (!billing) return null;
  const error = h('p', { class: 'error', id: 'free-access-error', role: 'alert' });
  const done = h('p', { class: 'ok', id: 'free-access-done', role: 'status' });
  const count = h('strong', { id: 'free-access-count' }, String(billing.freeAccess));
  const reference = h('input', { type: 'text', id: 'free-access-reference', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
  const set = (on) => (e) => act(e.currentTarget, error, async () => {
    done.textContent = '';
    const given = reference.value.replace(/\s/g, '').toLowerCase();
    try { await api('PUT', '/api/operator/free-access', { reference: given, on }); } catch (err) {
      if (!(err instanceof ApiError) || ![400, 404].includes(err.status)) throw err;
      error.textContent = 'No family has that reference. Check it with the parent. Nothing was changed.';
      return;
    }
    done.textContent = `${on ? 'Free access given to' : 'Free access taken from'} the family with the reference ${given}.`;
    count.textContent = String((await api('GET', '/api/operator/overview')).billing.freeAccess);
  });
  return h('section', { class: 'card', id: 'operator-billing' },
    h('h2', {}, 'Subscriptions (test mode)'),
    billing.states.length
      ? h('ul', { class: 'list', id: 'billing-states' }, billing.states.map(({ status, n }) => h('li', { 'data-status': status }, `${status.replaceAll('_', ' ')}: ${n}`)))
      : h('p', { class: 'muted', id: 'billing-states' }, 'No family has subscribed yet.'),
    h('p', {}, 'Families with free access: ', count),
    billing.paidTwice.length ? h('div', { id: 'paid-twice' },
      h('p', { class: 'error' }, 'These families have more than one subscription and may be paying twice. Look for the reference at Stripe and end one:'),
      h('ul', { class: 'list' }, billing.paidTwice.map((ref) => h('li', {}, h('code', {}, ref))))) : null,
    h('h3', {}, 'Free access'),
    h('label', { for: 'free-access-reference' }, 'The billing reference the parent reads out from their page'), reference,
    h('div', { class: 'row' },
      h('button', { id: 'free-access-give', onclick: set(true) }, 'Give free access'),
      h('button', { class: 'plain', id: 'free-access-take', onclick: set(false) }, 'Take free access away')),
    error, done);
}
