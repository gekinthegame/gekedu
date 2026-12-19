// Integration review I41-2: a family that once opened a checkout, on a server where payments were
// switched off afterwards. Deleting stays refused, nothing is asked of Stripe, and the parent is not
// told that payments exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRichWorld, deleteFamilyWithKey } from '../helpers/data-safety-world.mjs';
import { FakeStripe } from '../helpers/fake-stripe.mjs';

test('I41-2: payments switched off after a checkout: deletion is refused without a call to Stripe', async () => {
  const stripe = new FakeStripe();
  const w = await buildRichWorld({ stripe, includeBilling: true });
  try {
    assert.equal((await w.A.parent.post('/api/parent/billing/checkout', {})).status, 200);
    const familiesBefore = w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM family').get().n;

    w.A.parent.env.config = { ...w.A.parent.env.config, billing: null };
    const asked = stripe.requests.length;
    const me = await w.A.parent.get('/api/parent/me');
    assert.equal(me.status, 200);
    assert.ok(!me.json.billing, 'the page is not told that payments are on');

    const refused = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    assert.deepEqual([refused.status, refused.json.error, refused.json.reason], [503, 'billing_unavailable', 'payments_off'], 'the refusal carries its reason');
    assert.equal(stripe.requests.length, asked, 'nothing was asked of Stripe');
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM family').get().n, familiesBefore, 'the family is still there');
  } finally {
    w.cleanup();
  }
});
