// AG-11 DS-5: Stripe verification under `inTurn` before permanently deleting a family.
// Never cancels subscriptions automatically and never trusts cached `free_access` or stored state
// when any Stripe reference (`customer_id`, `checkout_id`, `subscription_id`) exists on `family_billing`.
import { HttpError } from './http.js';
import { askStripe, StripeError } from './stripe.js';
import { rowOf, readRow, inTurn, subscriptionsOf } from './billing-state.js';

const TERMINAL_SUBSCRIPTIONS = new Set(['canceled', 'incomplete_expired']);
const CHECKOUT_STATUSES = new Set(['open', 'complete', 'expired']);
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

function validateCheckoutPage(page, { checkoutId, expectedCustomer, billingRef }) {
  if (!page || typeof page !== 'object' || Array.isArray(page)) throw new HttpError(503, 'billing_unavailable');
  if (page.id !== checkoutId || page.livemode !== false) throw new HttpError(503, 'billing_unavailable');
  if (page.object !== undefined && page.object !== 'checkout.session') throw new HttpError(503, 'billing_unavailable');
  if (page.mode !== 'subscription') throw new HttpError(503, 'billing_unavailable');
  if (!CHECKOUT_STATUSES.has(page.status)) throw new HttpError(503, 'billing_unavailable');
  if (expectedCustomer ? page.customer !== expectedCustomer : (typeof page.customer !== 'string' || page.customer.length === 0)) {
    throw new HttpError(503, 'billing_unavailable');
  }
  if (page.client_reference_id !== undefined && page.client_reference_id !== null && page.client_reference_id !== billingRef) {
    throw new HttpError(503, 'billing_unavailable');
  }
  return page;
}

function validateSubscription(sub, { expectedId = null, expectedCustomer = null } = {}) {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) throw new HttpError(503, 'billing_unavailable');
  if (typeof sub.id !== 'string' || sub.id.length === 0 || (expectedId && sub.id !== expectedId)) {
    throw new HttpError(503, 'billing_unavailable');
  }
  if (sub.livemode !== false) throw new HttpError(503, 'billing_unavailable');
  if (sub.object !== undefined && sub.object !== 'subscription') throw new HttpError(503, 'billing_unavailable');
  if (expectedCustomer ? sub.customer !== expectedCustomer : (typeof sub.customer !== 'string' || sub.customer.length === 0)) {
    throw new HttpError(503, 'billing_unavailable');
  }
  if (typeof sub.status !== 'string' || sub.status.length === 0 || !Array.isArray(sub.items?.data)) {
    throw new HttpError(503, 'billing_unavailable');
  }
  return sub;
}

async function expireOpenCheckout(c, row) {
  const ctx = { checkoutId: row.checkout_id, expectedCustomer: row.customer_id, billingRef: row.billing_ref };
  let rawPage;
  try {
    rawPage = await askStripe(c, 'GET', `/v1/checkout/sessions/${row.checkout_id}`);
  } catch (err) {
    if (err instanceof StripeError) throw new HttpError(503, 'billing_unavailable');
    throw err;
  }
  const page = validateCheckoutPage(rawPage, ctx);
  if (page.status === 'expired') return { subscription: null, customer: page.customer };
  if (page.status === 'complete') {
    if (typeof page.subscription !== 'string' || page.subscription.length === 0) throw new HttpError(409, 'billing_payment_pending');
    return { subscription: page.subscription, customer: page.customer };
  }
  try {
    const expiredRaw = await askStripe(c, 'POST', `/v1/checkout/sessions/${row.checkout_id}/expire`);
    const expired = validateCheckoutPage(expiredRaw, ctx);
    if (expired.status === 'expired') return { subscription: null, customer: expired.customer };
  } catch {
    try {
      const recheckRaw = await askStripe(c, 'GET', `/v1/checkout/sessions/${row.checkout_id}`);
      const recheck = validateCheckoutPage(recheckRaw, ctx);
      if (recheck.status === 'complete') throw new HttpError(409, 'billing_payment_pending');
      if (recheck.status === 'expired') return { subscription: null, customer: recheck.customer };
    } catch (err) {
      if (err instanceof HttpError && err.code === 'billing_payment_pending') throw err;
    }
    throw new HttpError(503, 'billing_unavailable');
  }
  throw new HttpError(503, 'billing_unavailable');
}

async function fetchAllSubscriptions(c, row, extraCustomer) {
  let subs = [];
  const listCustomer = row.customer_id ?? extraCustomer ?? null;
  if (listCustomer) {
    subs = await subscriptionsOf(c, listCustomer);
    for (const s of subs) validateSubscription(s, { expectedCustomer: listCustomer });
  }
  if (row.subscription_id) {
    const direct = await askStripe(c, 'GET', `/v1/subscriptions/${row.subscription_id}`);
    validateSubscription(direct, { expectedId: row.subscription_id, expectedCustomer: listCustomer });
    if (!listCustomer) {
      const more = await subscriptionsOf(c, direct.customer);
      for (const s of more) validateSubscription(s, { expectedCustomer: direct.customer });
      subs.push(...more);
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
      // The reason goes with the refusal: a page opened while payments were still on must not blame Stripe.
      if (!c.config.billing) throw new HttpError(503, 'billing_unavailable', { reason: 'payments_off' });
      const checkout = row.checkout_id ? await expireOpenCheckout(c, row) : { subscription: null, customer: null };
      let subs;
      try {
        subs = await fetchAllSubscriptions(c, row, checkout.customer);
      } catch (err) {
        if (err instanceof StripeError) throw new HttpError(503, 'billing_unavailable');
        if (err instanceof HttpError) throw err;
        throw err;
      }
      if (checkout.subscription && !subs.some((s) => s.id === checkout.subscription)) {
        throw new HttpError(409, 'billing_payment_pending');
      }
      const blocking = subs.find((s) => !TERMINAL_SUBSCRIPTIONS.has(s.status));
      if (blocking) throw new HttpError(409, 'billing_active', blockingDetails(blocking));
    }
    return onAuthorized({ turn, hints: row.hints, turnUntil: row.turn_until });
  });
}
