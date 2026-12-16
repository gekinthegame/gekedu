// Whether a family may be given something new (docs/PAYMENTS.md, section 3).
import { HttpError } from './http.js';
import { scoped } from './scope.js';

/** Stripe's states that give access. `past_due`: Stripe is still trying the card. Any other word gives none. */
const GIVES_ACCESS = new Set(['active', 'trialing', 'past_due']);
export const givesAccess = (status) => GIVES_ACCESS.has(status);

/** With billing off, every family has access. `row` is the family's row in family_billing, if it has one. */
export const hasAccess = (c, row) => !c.config.billing || row?.free_access === 1 || givesAccess(row?.status);

/** Refuse what is new to a family without access. What it was already given stays open to it. */
export async function requireAccess(c) {
  if (!c.config.billing) return;
  const row = await scoped(c.db, { familyId: c.session.familyId }).first('SELECT free_access, status FROM family_billing WHERE family_id = @family');
  if (!hasAccess(c, row)) throw new HttpError(402, 'subscription_needed');
}
