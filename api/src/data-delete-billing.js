// AG-11 DS-5: Stripe verification under `inTurn` before permanently deleting a family.
// Never cancels subscriptions automatically and never trusts cached `free_access` or stored state
// when any Stripe reference (`customer_id`, `checkout_id`, `subscription_id`) exists on `family_billing`.
import { HttpError } from './http.js';
import { askStripe, StripeError } from './stripe.js';
import { rowOf, readRow, inTurn, subscriptionsOf } from './billing-state.js';

const TERMINAL_SUBSCRIPTIONS = new Set(['canceled', 'incomplete_expired']);
const IN_MS = (seconds) => (Number.isFinite(seconds) ? seconds * 1000 : null);

function blockingDetails(sub) {
  const scheduledCancel = Boolean(sub.cancel_at_period_end || sub.cancel_at);
  const itemEnd = IN_MS(sub.items?.data?.[0]?.current_period_end);
  const endsAt = IN_MS(sub.cancel_at) ?? (sub.cancel_at_period_end ? itemEnd : null);
  return {
    status: sub.status,
    scheduledCancel,
    endsAt,
  };
}

async function expireOpenCheckout(c, checkoutId) {
  let page;
  try {
    page = await askStripe(c, 'GET', `/v1/checkout/sessions/${checkoutId}`);
  } catch (err) {
    if (err instanceof StripeError) throw new HttpError(503, 'billing_unavailable');
    throw err;
  }
  if (!page || typeof page.status !== 'string' || page.livemode !== false) throw new HttpError(503, 'billing_unavailable');
  if (page.status === 'expired') return null;
  if (page.status === 'complete') {
    if (typeof page.subscription !== 'string' || page.subscription.length === 0) throw new HttpError(409, 'billing_payment_pending');
    return page.subscription;
  }
  if (page.status === 'open') {
    try {
      const expired = await askStripe(c, 'POST', `/v1/checkout/sessions/${checkoutId}/expire`);
      if (expired?.status === 'expired') return null;
    } catch {
      // Check once more if it completed while expiring; otherwise fail closed.
      try {
        const recheck = await askStripe(c, 'GET', `/v1/checkout/sessions/${checkoutId}`);
        if (recheck?.status === 'complete') throw new HttpError(409, 'billing_payment_pending');
        if (recheck?.status === 'expired') return null;
      } catch (err) {
        if (err instanceof HttpError && err.code === 'billing_payment_pending') throw err;
      }
      throw new HttpError(503, 'billing_unavailable');
    }
    throw new HttpError(503, 'billing_unavailable');
  }
  throw new HttpError(503, 'billing_unavailable');
}

async function fetchAllSubscriptions(c, row) {
  let subs = [];
  if (row.customer_id) {
    subs = await subscriptionsOf(c, row.customer_id);
  }
  if (row.subscription_id && !subs.some((s) => s.id === row.subscription_id)) {
    const direct = await askStripe(c, 'GET', `/v1/subscriptions/${row.subscription_id}`);
    if (!direct || typeof direct.id !== 'string' || typeof direct.status !== 'string' || direct.livemode !== false) {
      throw new HttpError(503, 'billing_unavailable');
    }
    subs.push(direct);
  }
  return subs;
}

/**
 * Serialize family deletion against checkout/refresh/webhook turns via `inTurn`.
 * Runs `onAuthorized({ turn, hints })` while still holding `turn` if deletion is permitted.
 */
export async function withVerifiedBillingForDelete(c, q, onAuthorized) {
  await rowOf(q);
  return inTurn(c, q, async (turn) => {
    const row = await readRow(q);
    if (!row) throw new HttpError(404, 'not_found');
    const hasStripeRefs = Boolean(row.customer_id || row.checkout_id || row.subscription_id);
    if (hasStripeRefs) {
      if (!c.config.billing) throw new HttpError(503, 'billing_unavailable');
      const expectedSub = row.checkout_id ? await expireOpenCheckout(c, row.checkout_id) : null;
      let subs;
      try {
        subs = await fetchAllSubscriptions(c, row);
      } catch (err) {
        if (err instanceof StripeError) throw new HttpError(503, 'billing_unavailable');
        throw err;
      }
      if (expectedSub && !subs.some((s) => s.id === expectedSub)) throw new HttpError(409, 'billing_payment_pending');
      const blocking = subs.find((s) => !TERMINAL_SUBSCRIPTIONS.has(s.status));
      if (blocking) throw new HttpError(409, 'billing_active', blockingDetails(blocking));
    }
    return onAuthorized({ turn, hints: row.hints, turnUntil: row.turn_until });
  });
}
