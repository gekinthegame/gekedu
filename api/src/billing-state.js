// What Stripe says about a family's subscription, and how it is kept true (docs/PAYMENTS.md, section 4).
//
// Stripe holds the truth; family_billing holds its last answer. For one family only one request at a
// time may speak with Stripe: the one that holds the turn. It asks after it took the turn and writes
// only while the turn is still its own, so a later turn's answer is always the later truth. No two
// clocks are compared for that; a clock only says when a turn that was never given back is over.
import { HttpError } from './http.js';
import { askStripe, StripeError } from './stripe.js';
import { randomBytes, hex, randomToken } from './util.js';
import { scoped } from './scope.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TURN_MS = 60 * 1000;
const PAGE_OF_SUBSCRIPTIONS = 100;
const MOST_PAGES = 10;
/** How old an answer may be before something new is begun on it. */
const FRESH_MS = DAY;
/** After a question without an answer, how long until the next. */
const ASK_AGAIN_MS = 10 * MINUTE;
/** When Stripe cannot be reached, how long after the paid time access still lasts. */
const GRACE_MS = 3 * DAY;

/** Stripe's states that give access. `past_due`: Stripe is still trying the card. Any other word gives none. */
const GIVES_ACCESS = new Set(['active', 'trialing', 'past_due']);
export const givesAccess = (status) => GIVES_ACCESS.has(status);
/** States in which a subscription still exists, so that a second must not be begun. */
const STANDING = new Set([...GIVES_ACCESS, 'unpaid', 'paused']);
export const isStanding = (status) => STANDING.has(status);

export const familyDb = (c, familyId = c.session.familyId) => scoped(c.db, { familyId });
export const readRow = (q) => q.first('SELECT * FROM family_billing WHERE family_id = @family');
/** The family's row, made now if it has none. Its random reference is written before Stripe hears of the family. */
export async function rowOf(q) {
  await q.run('INSERT OR IGNORE INTO family_billing (family_id, billing_ref) VALUES (@family, ?)', hex(randomBytes(12)));
  return readRow(q);
}

/** Do `work(turn)` as the only one speaking with Stripe for this family. If another is, 503: ask again soon. */
export async function inTurn(c, q, work) {
  const turn = randomToken(12);
  const now = c.clock();
  const taken = await q.run('UPDATE family_billing SET turn = ?, turn_until = ? WHERE family_id = @family AND (turn IS NULL OR turn_until <= ?)', turn, now + TURN_MS, now);
  if (taken.changes !== 1) throw new HttpError(503, 'billing_busy');
  try { return await work(turn); } finally {
    await q.run('UPDATE family_billing SET turn = NULL, turn_until = NULL WHERE family_id = @family AND turn = ?', turn);
  }
}
/** Write only while the turn is still ours. A holder that was overtaken writes nothing. */
export async function writeInTurn(q, turn, sets, values, also = []) {
  const results = await q.batch([...also, q.stmt(`UPDATE family_billing SET ${sets} WHERE family_id = @family AND turn = ?`, ...values, turn)]);
  if (results.at(-1).meta.changes !== 1) throw new HttpError(503, 'billing_busy');
}

const inMs = (seconds) => (Number.isFinite(seconds) ? seconds * 1000 : null);
const unusable = () => new StripeError(false, 'an answer that cannot be read');

/** Every subscription of this customer, whatever its state. Too many to read is no answer, not a partial one. */
export async function subscriptionsOf(c, customer) {
  const found = [];
  const seenIds = new Set();
  let after;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const said = await askStripe(c, 'GET', '/v1/subscriptions', { fields: { customer, status: 'all', limit: PAGE_OF_SUBSCRIPTIONS, starting_after: after } });
    if (!Array.isArray(said?.data) || typeof said?.has_more !== 'boolean' || said.data.some((s) => s?.customer !== customer || s.livemode !== false || typeof s.id !== 'string' || typeof s.status !== 'string' || !Array.isArray(s.items?.data))) throw unusable();
    found.push(...said.data);
    if (said.has_more !== true) return found;
    after = said.data.at(-1)?.id;
    if (!after || seenIds.has(after)) throw unusable();
    seenIds.add(after);
  }
  throw unusable();
}

/** Ours: exactly one thing in it, and that at our price. Anything else this customer may have gives no access here. */
const isOurs = (c, s) => s.items.data.length === 1 && s.items.data[0].price?.id === c.config.billing.price;
const periodEnd = (s) => inMs(s.items.data[0].current_period_end);
const rank = (s) => (givesAccess(s.status) ? 2 : isStanding(s.status) ? 1 : 0);
/** The one that counts: with access first, then still standing, then paid for longest, then newest. */
const inOrder = (a, b) => rank(b) - rank(a) || (periodEnd(b) ?? 0) - (periodEnd(a) ?? 0) || b.created - a.created || (a.id < b.id ? 1 : -1);

function described(subscription) {
  if (!subscription) return { id: null, status: null, paidUntil: null, endsAt: null };
  const paidUntil = periodEnd(subscription);
  if (givesAccess(subscription.status) && paidUntil === null) throw unusable();
  // Stripe says "ends" in one of two ways, depending on how the subscription is billed.
  const endsAt = inMs(subscription.ended_at) ?? inMs(subscription.cancel_at) ?? (subscription.cancel_at_period_end ? paidUntil : null);
  return { id: subscription.id, status: subscription.status, paidUntil, endsAt };
}

/** Ask Stripe, in our turn, and store the answer with `also` in one write. Returns the subscriptions of ours it told of. */
export async function settle(c, q, turn, also = []) {
  const row = await readRow(q);
  if (!row.customer_id) return [];
  await writeInTurn(q, turn, 'tried_at = ?', [c.clock()]);
  const ours = (await subscriptionsOf(c, row.customer_id)).filter((s) => isOurs(c, s)).sort(inOrder);
  const now = described(ours[0]);
  const doubled = ours.filter((s) => isStanding(s.status)).length > 1 ? 1 : 0;
  await writeInTurn(q, turn,
    'subscription_id = ?, status = ?, paid_until = ?, ends_at = ?, doubled = ?, answered_at = ?, hints_answered = ?',
    [now.id, now.status, now.paidUntil, now.endsAt, doubled, c.clock(), row.hints],
    [
      q.stmt(
        `INSERT INTO audit_event (family_id, at, event, role, device_id, detail)
           SELECT @family, ?, 'billing_state', ?, NULL, ? FROM family_billing
           WHERE family_id = @family AND turn = ? AND (status IS NOT ? OR ends_at IS NOT ?)`,
        c.now, c.session?.role ?? null, `${now.status ?? 'none'}${now.endsAt ? ', ending' : ''}`, turn, now.status, now.endsAt,
      ),
      ...also,
    ]);
  return ours;
}

/** Something said the state may have changed. Kept, so that it is not lost if nobody can ask now. */
export const hint = (q) => q.run('UPDATE family_billing SET hints = hints + 1 WHERE family_id = @family');

/** With billing off, every family has access. Once the paid time is over by more than the grace, an unchecked answer gives none. */
export function hasAccess(c, row) {
  if (!c.config.billing || row?.free_access === 1) return true;
  return givesAccess(row?.status) && c.now <= row.paid_until + GRACE_MS;
}

/** Can the stored answer be relied on for something new? */
function isFresh(c, row) {
  if (row.hints > row.hints_answered || row.answered_at === null || c.now - row.answered_at > FRESH_MS) return false;
  if (!givesAccess(row.status)) return c.now - row.answered_at < MINUTE;   // a refusal is looked at again before it is repeated
  return c.now < row.paid_until;
}

/** The row, after asking Stripe if the stored answer is not fresh. Without an answer, the row as it was. */
export async function freshRow(c, q) {
  const row = await readRow(q);
  if (!row || row.free_access === 1 || !row.customer_id || isFresh(c, row)) return row;
  const unanswered = row.tried_at !== null && row.tried_at > (row.answered_at ?? 0);
  if (unanswered && c.now - row.tried_at < ASK_AGAIN_MS) return row;
  try { await inTurn(c, q, (turn) => settle(c, q, turn)); } catch (err) {
    if (!(err instanceof HttpError)) throw err;
  }
  return readRow(q);
}

/** Refuse what is new to a family without access. What it was already given stays open to it. */
export async function requireAccess(c) {
  if (!c.config.billing) return;
  if (!hasAccess(c, await freshRow(c, familyDb(c)))) throw new HttpError(402, 'subscription_needed');
}
