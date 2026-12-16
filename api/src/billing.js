// A family's subscription with Stripe, in test mode: what the parent, Stripe and the operator can ask
// (docs/PAYMENTS.md). Nothing a browser says, and nothing a notice says, is taken for the state of a
// subscription: both only cause the question to be put to Stripe (api/src/billing-state.js).
import { HttpError } from './http.js';
import { askStripe, readNotice, StripeError } from './stripe.js';
import { familyDb, rowOf, readRow, inTurn, writeInTurn, settle, hint, freshRow, hasAccess, isStanding } from './billing-state.js';
import { shared, crossFamily } from './scope.js';

const PRICE_KEPT_MS = 10 * 60 * 1000;
/** What a family pays each month, as the owner decided on 2026-12-15. A price at Stripe that differs is neither shown nor charged. */
const PROMISED = Object.freeze({ amount: 2500, currency: 'usd' });
/** The only places a parent is ever sent. */
const STRIPE_PAGES = ['https://checkout.stripe.com/', 'https://billing.stripe.com/'];
/** The notices that can mean a family's state has changed. */
const ABOUT_A_SUBSCRIPTION = /^(customer\.subscription\.|invoice\.(paid|payment_failed)$|checkout\.session\.(completed|async_payment_succeeded)$)/;

const needBilling = (c) => { if (!c.config.billing) throw new HttpError(404, 'not_found'); };

const knownPrices = new Map();
/**
 * The price as Stripe holds it, or null if it is not the one the parents are promised. Throws if
 * Stripe cannot say now. A right one is kept for ten minutes.
 */
async function rightPrice(c) {
  const id = c.config.billing.price;
  const known = knownPrices.get(id);
  if (known && c.now - known.at < PRICE_KEPT_MS && c.now >= known.at) return known.price;
  const said = await askStripe(c, 'GET', `/v1/prices/${id}`);
  const { interval, interval_count: every = 1, usage_type: usage = 'licensed' } = said.recurring ?? {};
  const right = said.livemode === false && said.active === true && said.unit_amount === PROMISED.amount && said.currency === PROMISED.currency
    && interval === 'month' && every === 1 && usage === 'licensed';
  if (!right) { c.env.log?.('STRIPE_PRICE is not an active test price of 25 US dollars a month. Nobody can subscribe.'); return null; }
  knownPrices.set(id, { at: c.now, price: PROMISED });
  return PROMISED;
}
/** The price to show, or null if it cannot be shown now. */
const priceToShow = (c) => rightPrice(c).catch((err) => { if (err instanceof StripeError) return null; throw err; });

// -- the parent --

const shown = (c, row) => ({
  access: hasAccess(c, row),
  freeAccess: row.free_access === 1,
  reference: row.billing_ref,
  status: row.status,
  paidUntil: row.paid_until,
  endsAt: row.ends_at,
  // Stripe has been asked since it last answered: what is shown may be out of date.
  unchecked: row.tried_at !== null && row.tried_at > (row.answered_at ?? 0),
  canManage: Boolean(row.customer_id && row.subscription_id),
  canSubscribe: !isStanding(row.status),
});

async function billing(c) {
  needBilling(c);
  const q = familyDb(c);
  await rowOf(q);
  const row = await freshRow(c, q);
  return { ...shown(c, row), price: isStanding(row.status) ? null : await priceToShow(c) };
}

async function refresh(c) {
  needBilling(c);
  const q = familyDb(c);
  await rowOf(q);
  await inTurn(c, q, (turn) => settle(c, q, turn));
  return shown(c, await readRow(q));
}

const toStripe = (url) => {
  if (!STRIPE_PAGES.some((page) => String(url).startsWith(page))) throw new StripeError(false, 'an address that is not Stripe\'s');
  return { url };
};
const backTo = (c, how) => `${c.request.headers.get('origin')}/#/parent?billing=${how}`;

/**
 * The family's customer at Stripe. If the reply to the request that made one is lost, the same
 * reference gives the same customer again. After a day Stripe forgets that, and a second customer is
 * made: the first then has no page and no subscription, since neither is made before this is stored.
 */
async function customerOf(c, q, turn) {
  const row = await readRow(q);
  if (row.customer_id) return row;
  const customer = await askStripe(c, 'POST', '/v1/customers', { once: `customer-${row.billing_ref}`, fields: { metadata: { billing_ref: row.billing_ref } } });
  await writeInTurn(q, turn, 'customer_id = ?', [customer.id]);
  return readRow(q);
}

/**
 * The page on which this family pays. Nobody can pay on a page whose address was never given out, and
 * an address is given out only after it was stored in our turn; so at most one page that can be paid
 * exists: the stored one. While that is open it is given out again, and no other is made.
 */
async function checkout(c) {
  needBilling(c);
  // Before any address is given out, the stored page's included: whoever comes here without our page gets no other price.
  if (!await rightPrice(c)) throw new HttpError(503, 'price_unavailable');
  const q = familyDb(c);
  await rowOf(q);
  return inTurn(c, q, async (turn) => {
    const row = await customerOf(c, q, turn);
    // First the page, then the subscriptions: in this order a payment made in between is seen.
    const last = row.checkout_id ? await askStripe(c, 'GET', `/v1/checkout/sessions/${row.checkout_id}`) : null;
    const ours = await settle(c, q, turn);
    if (ours.some((s) => isStanding(s.status))) throw new HttpError(409, 'already_subscribed');
    if (last?.status === 'open') return toStripe(last.url);
    // Paid, but the subscription it made is not told of yet.
    if (last?.status === 'complete' && !ours.some((s) => s.id === last.subscription)) throw new HttpError(409, 'payment_being_checked');
    if (last && !['complete', 'expired'].includes(last.status)) throw new StripeError(false, 'a page in a state we do not know');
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
    const address = toStripe(page.url);
    await writeInTurn(q, turn, 'checkout_id = ?', [page.id], [
      q.stmt("INSERT INTO audit_event (family_id, at, event, role, device_id, detail) SELECT @family, ?, 'billing_checkout_opened', 'parent', NULL, NULL FROM family_billing WHERE family_id = @family AND turn = ?", c.now, turn),
    ]);
    return address;
  });
}

async function portal(c) {
  needBilling(c);
  const row = await readRow(familyDb(c));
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
  if (await shared(c.db).first('SELECT 1 AS x FROM billing_notice WHERE id = ?', said.id)) return { received: true };
  const owner = await crossFamily(c.db, 'find-billing-customer').first('SELECT family_id FROM family_billing WHERE customer_id = ?', customer);
  if (!owner) return { received: true };
  const q = familyDb(c, owner.family_id);
  // Kept first: if Stripe never delivers this again, the next thing that needs an answer asks for one.
  await hint(q);
  // If another holds the turn, Stripe does not answer or the write fails, this fails with it, and Stripe sends it again.
  await inTurn(c, q, (turn) => settle(c, q, turn, [
    q.stmt('INSERT OR IGNORE INTO billing_notice (id, kind, at) SELECT ?, ?, ? FROM family_billing WHERE family_id = @family AND turn = ?', said.id, said.type, c.now, turn),
  ]));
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
