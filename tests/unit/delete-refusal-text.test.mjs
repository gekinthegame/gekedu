// Integration review I41-2: with payments off, a refused family deletion does not blame Stripe.
// The page module is loaded with the least a browser gives it, as no page is drawn here.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= { getElementById: () => null, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
const { deleteRefusalText } = await import('../../site/js/data-safety.js');
const { ApiError } = await import('../../site/js/api.js');

const unavailable = new ApiError(503, 'billing_unavailable', {});

test('I41-2: payments off, the check of an earlier payment record cannot finish: a plain local message', () => {
  const text = deleteRefusalText(unavailable, false);
  assert.equal(text, 'This computer cannot finish the account check. Nothing was deleted. Ask the person who manages this computer for help.');
  assert.doesNotMatch(text, /Stripe|subscription/i);
});

test('I41-2: payments on, a real outage still names Stripe and says nothing was deleted', () => {
  assert.match(deleteRefusalText(unavailable, true), /Stripe could not be reached right now.*Nothing was deleted/);
});

test('I41-2: other refusals read the same with payments on or off', () => {
  const wrong = new ApiError(400, 'confirmation_mismatch', {});
  assert.equal(deleteRefusalText(wrong, false), deleteRefusalText(wrong, true));
  assert.match(deleteRefusalText(wrong, false), /DELETE MY FAMILY/);
});
