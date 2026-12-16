// A family's subscription with Stripe, in test mode (docs/PAYMENTS.md).
//
// Stripe holds the truth; family_billing holds its last answer. Nothing a browser says, and nothing a
// notice says, is taken for the state of a subscription: both only cause the question to be put to Stripe.
import { HttpError } from './http.js';
import { askStripe, readNotice, StripeError } from './stripe.js';
import { givesAccess, hasAccess } from './billing-access.js';
import { randomBytes, hex } from './util.js';
import { scoped, shared, crossFamily } from './scope.js';

const DAY = 24 * 3600 * 1000;
const HOUR = 3600 * 1000;
const PRICE_KEPT_MS = 10 * 60 * 1000;
/** States in which a subscription still exists, so that a second must not be begun. */
const STANDING = new Set(['active', 'trialing', 'past_due', 'unpaid', 'paused']);
/** The only places a parent is ever sent. */
const STRIPE_PAGES = ['https://checkout.stripe.com/', 'https://billing.stripe.com/'];
/** The notices that can mean a family's state has changed. */
const ABOUT_A_SUBSCRIPTION = /^(customer\.subscription\.|invoice\.(paid|payment_failed)$|checkout\.session\.(completed|async_payment_succeeded)$)/;

const needBilling = (c) => { if (!c.config.billing) throw new HttpError(404, 'not_found'); };
const familyDb = (c, familyId = c.session.familyId) => scoped(c.db, { familyId });
const ROW = 'SELECT * FROM family_billing WHERE family_id = @family';
const event = (c, q, name, detail = null) => q.stmt(
  'INSERT INTO audit_event (family_id, at, event, role, device_id, detail) VALUES (@family, ?, ?, ?, NULL, ?)', c.now, name, c.session?.role ?? null, detail,
);

/** The family's row, made now if it has none. */
async function billingRow(c, q) {
  await q.run('INSERT OR IGNORE INTO family_billing (family_id, billing_ref) VALUES (@family, ?)', hex(randomBytes(12)));
  return q.first(ROW);
}

// -- what Stripe says --

const inMs = (seconds) => (Number.isFinite(seconds) ? seconds * 1000 : null);
function described(subscription) {
  if (!subscription) return { id: null, status: null, paidUntil: null, endsAt: null };
  const ends = (subscription.items?.data ?? []).map((item) => item.current_period_end).filter(Number.isFinite);
  const paidUntil = ends.length ? inMs(Math.min(...ends)) : null;
  // Stripe says "ends" in one of two ways, depending on how the subscription is billed.
  const endsAt = inMs(subscription.ended_at) ?? inMs(subscription.cancel_at) ?? (subscription.cancel_at_period_end ? paidUntil : null);
  return { id: subscription.id, status: String(subscription.status), paidUntil, endsAt };
}

/** The subscription that counts: one that gives access before one that does not, then the newest. */
function bestOf(subscriptions) {
  const rank = (s) => (givesAccess(s.status) ? 2 : STANDING.has(s.status) ? 1 : 0);
  return [...subscriptions].sort((a, b) => rank(b) - rank(a) || b.created - a.created)[0] ?? null;
}

/**
 * Ask Stripe for this customer's subscriptions and store the answer, with `also` in the same write.
 * The answer is marked with the moment the question was put, and an older one never replaces a newer.
 */
async function settle(c, q, row, also = []) {
  const askedAt = c.clock();
  const { data } = await askStripe(c, 'GET', '/v1/subscriptions', { fields: { customer: row.customer_id, status: 'all', limit: 100 } });
  if (!Array.isArray(data) || data.some((s) => s.livemode !== false || s.customer !== row.customer_id)) throw new StripeError(false, 'not the answer asked for');
  const now = described(bestOf(data));
  const doubled = data.filter((s) => givesAccess(s.status)).length > 1 ? 1 : 0;
  await q.batch([
    q.stmt(
      `INSERT INTO audit_event (family_id, at, event, role, device_id, detail)
         SELECT @family, ?, 'billing_state', ?, NULL, ? FROM family_billing
         WHERE family_id = @family AND COALESCE(asked_at, 0) <= ? AND (status IS NOT ? OR ends_at IS NOT ?)`,
      c.now, c.session?.role ?? null, `${now.status ?? 'none'}${now.endsAt ? ', ending' : ''}`, askedAt, now.status, now.endsAt,
    ),
    q.stmt(
      `UPDATE family_billing SET subscription_id = ?, status = ?, paid_until = ?, ends_at = ?, doubled = ?, asked_at = ?
         WHERE family_id = @family AND COALESCE(asked_at, 0) <= ?`,
      now.id, now.status, now.paidUntil, now.endsAt, doubled, askedAt, askedAt,
    ),
    ...also,
  ]);
  return q.first(ROW);
}

const knownPrices = new Map();
/** What Stripe charges each month, or null if it cannot say now. Kept for ten minutes. */
async function priceNow(c) {
  const id = c.config.billing.price;
  const known = knownPrices.get(id);
  if (known && c.now - known.at < PRICE_KEPT_MS && c.now >= known.at) return known.price;
  try {
    const said = await askStripe(c, 'GET', `/v1/prices/${id}`);
    const right = said.livemode === false && said.active === true && Number.isInteger(said.unit_amount) && said.recurring?.interval === 'month' && (said.recurring.interval_count ?? 1) === 1;
    if (!right) { c.env.log?.('STRIPE_PRICE is not an active test price charged once a month.'); return null; }
    const price = { amount: said.unit_amount, currency: said.currency };
    knownPrices.set(id, { at: c.now, price });
    return price;
  } catch { return null; }
}

// -- the parent --

const shown = (c, row) => ({
  access: hasAccess(c, row),
  freeAccess: row.free_access === 1,
  reference: row.billing_ref,
  status: row.status,
  paidUntil: row.paid_until,
  endsAt: row.ends_at,
  canManage: Boolean(row.customer_id && row.subscription_id),
  canSubscribe: !STANDING.has(row.status),
});

async function billing(c) {
  needBilling(c);
  const q = familyDb(c);
  let row = await billingRow(c, q);
  // The paid time is long over and no notice has said what came of it: ask, but not at every look.
  const overdue = givesAccess(row.status) && row.paid_until !== null && row.paid_until < c.now - 3 * DAY && row.asked_at < c.now - HOUR;
  if (overdue) row = await settle(c, q, row).catch(() => row);
  return { ...shown(c, row), price: STANDING.has(row.status) ? null : await priceNow(c) };
}

async function refresh(c) {
  needBilling(c);
  const q = familyDb(c);
  const row = await billingRow(c, q);
  return shown(c, row.customer_id ? await settle(c, q, row) : row);
}

const toStripe = (url) => {
  if (!STRIPE_PAGES.some((page) => String(url).startsWith(page))) throw new StripeError(false, 'an address that is not Stripe\'s');
  return { url };
};
const backTo = (c, how) => `${c.request.headers.get('origin')}/#/parent?billing=${how}`;

/** The family's customer at Stripe. The same reference always gives the same customer, however often it is asked for. */
async function customerOf(c, q, row) {
  if (row.customer_id) return row;
  const customer = await askStripe(c, 'POST', '/v1/customers', { once: `customer-${row.billing_ref}`, fields: { metadata: { billing_ref: row.billing_ref } } });
  await q.run('UPDATE family_billing SET customer_id = ? WHERE family_id = @family AND customer_id IS NULL', customer.id);
  return q.first(ROW);
}

/** Close a Checkout page so that it can no longer be paid. One that is already closed or paid is left as it is. */
async function closeCheckout(c, id) {
  try { await askStripe(c, 'POST', `/v1/checkout/sessions/${id}/expire`); } catch (err) { if (!err.declined) throw err; }
}

async function checkout(c) {
  needBilling(c);
  const q = familyDb(c);
  let row = await customerOf(c, q, await billingRow(c, q));
  // First the old page is closed, then Stripe is asked: in this order a payment made meanwhile is seen.
  if (row.checkout_id) await closeCheckout(c, row.checkout_id);
  row = await settle(c, q, row);
  if (STANDING.has(row.status)) throw new HttpError(409, 'already_subscribed');
  const page = await askStripe(c, 'POST', '/v1/checkout/sessions', {
    fields: {
      mode: 'subscription',
      customer: row.customer_id,
      client_reference_id: row.billing_ref,
      line_items: [{ price: c.config.billing.price, quantity: 1 }],
      success_url: backTo(c, 'back'),
      cancel_url: backTo(c, 'left'),
    },
  });
  const [kept] = await q.batch([
    q.stmt('UPDATE family_billing SET checkout_id = ? WHERE family_id = @family AND checkout_id IS ?', page.id, row.checkout_id),
    event(c, q, 'billing_checkout_opened'),
  ]);
  if (kept.meta.changes !== 1) {
    // Another press was quicker. Its page is the one that stays open.
    await closeCheckout(c, page.id);
    throw new HttpError(409, 'checkout_open_elsewhere');
  }
  return toStripe(page.url);
}

async function portal(c) {
  needBilling(c);
  const row = await familyDb(c).first(ROW);
  if (!row?.customer_id) throw new HttpError(409, 'no_subscription');
  const page = await askStripe(c, 'POST', '/v1/billing_portal/sessions', { fields: { customer: row.customer_id, return_url: backTo(c, 'back') } });
  return toStripe(page.url);
}

// -- Stripe's notices --

async function notice(c) {
  needBilling(c);
  const said = await readNotice({ text: c.text, header: c.request.headers.get('stripe-signature'), secret: c.config.billing.webhookSecret, now: c.now });
  if (said.livemode !== false) throw new HttpError(400, 'notice_refused');
  const customer = said.data?.object?.customer;
  if (!ABOUT_A_SUBSCRIPTION.test(said.type) || typeof customer !== 'string') return { received: true };
  const notices = shared(c.db);
  if (await notices.first('SELECT 1 AS x FROM billing_notice WHERE id = ?', said.id)) return { received: true };
  const owner = await crossFamily(c.db, 'find-billing-customer').first('SELECT family_id FROM family_billing WHERE customer_id = ?', customer);
  if (!owner) return { received: true };
  // If Stripe does not answer, or the write fails, this fails with it, and Stripe sends the notice again.
  await settle(c, familyDb(c, owner.family_id), { customer_id: customer }, [
    notices.stmt('INSERT OR IGNORE INTO billing_notice (id, kind, at) VALUES (?, ?, ?)', said.id, said.type, c.now),
  ]);
  return { received: true };
}

// -- the operator --

/** Free access for the family whose parent reads out this reference. The operator learns nothing else about it. */
async function freeAccess(c) {
  needBilling(c);
  const { reference, on } = c.body;
  if (typeof reference !== 'string' || !/^[0-9a-f]{24}$/.test(reference)) throw new HttpError(400, 'invalid_request', { field: 'reference' });
  if (typeof on !== 'boolean') throw new HttpError(400, 'invalid_request', { field: 'on' });
  const op = crossFamily(c.db, 'operator');
  const [changed] = await c.db.batch([
    op.stmt('UPDATE family_billing SET free_access = ? WHERE billing_ref = ?', on ? 1 : 0, reference),
    op.stmt(
      `INSERT INTO audit_event (family_id, at, event, role, device_id, detail)
         SELECT family_id, ?, ?, 'operator', NULL, NULL FROM family_billing WHERE billing_ref = ?`,
      c.now, on ? 'free_access_given' : 'free_access_taken', reference,
    ),
  ]);
  if (changed.meta.changes !== 1) throw new HttpError(404, 'not_found');
  return { ok: true, on };
}

/** For the operator's overview: counts only, and the references that need repair by hand. */
export async function billingOverview(c) {
  if (!c.config.billing) return {};
  const op = crossFamily(c.db, 'operator');
  const states = await op.all('SELECT status, COUNT(*) AS n FROM family_billing WHERE status IS NOT NULL GROUP BY status ORDER BY status');
  return { billing: {
    states,
    freeAccess: (await op.first('SELECT COUNT(*) AS n FROM family_billing WHERE free_access = 1')).n,
    paidTwice: (await op.all('SELECT billing_ref FROM family_billing WHERE doubled = 1 ORDER BY billing_ref')).map((r) => r.billing_ref),
  } };
}

export function registerBilling({ route, PUBLIC, PARENT, OPERATOR }) {
  route('GET', '/api/parent/billing', PARENT, billing);
  route('POST', '/api/parent/billing/checkout', PARENT, checkout);
  route('POST', '/api/parent/billing/portal', PARENT, portal);
  route('POST', '/api/parent/billing/refresh', PARENT, refresh);
  route('PUT', '/api/operator/free-access', OPERATOR, freeAccess);
  // Stripe is not a browser: no Origin, no cookie. Its signature is what lets it in.
  route('POST', '/api/stripe/webhook', PUBLIC, notice, { signed: true });
}
