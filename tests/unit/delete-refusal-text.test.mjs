// Integration review I41-2: a refused family deletion blames Stripe only when Stripe was asked.
// The server's reason at that moment decides, whatever the page knew when it was opened.
// The page module is loaded with the least a browser gives it, as no page is drawn here.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= { getElementById: () => null, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
const { deleteRefusalText } = await import('../../site/js/data-safety.js');
const { ApiError } = await import('../../site/js/api.js');

const paymentsOff = new ApiError(503, 'billing_unavailable', { error: 'billing_unavailable', reason: 'payments_off' });
const outage = new ApiError(503, 'billing_unavailable', { error: 'billing_unavailable' });

test('I41-2: payments off, also on a page opened while they were on: a plain local message', () => {
  const text = deleteRefusalText(paymentsOff);
  assert.equal(text, 'This computer cannot finish the account check. Nothing was deleted. Ask the person who manages this computer for help.');
  assert.doesNotMatch(text, /Stripe|subscription/i);
});

test('I41-2: a real outage, also on a page opened while payments were off, names Stripe and says nothing was deleted', () => {
  assert.match(deleteRefusalText(outage), /Stripe could not be reached right now.*Nothing was deleted/);
});

test('I41-2: other refusals keep their own words', () => {
  assert.match(deleteRefusalText(new ApiError(400, 'confirmation_mismatch', {})), /DELETE MY FAMILY/);
});
