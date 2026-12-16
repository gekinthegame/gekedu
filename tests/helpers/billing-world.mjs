// A family, a stand-in for Stripe and a clock, for the tests of payments (docs/PAYMENTS.md).
import assert from 'node:assert/strict';
import { handle } from '../../api/src/app.js';
import { validateConfig } from '../../api/src/config.js';
import { DirectBrowser, memoryDatabase } from './direct.mjs';
import { signUp } from './client.mjs';
import { SoftAuthenticator } from './soft-authenticator.mjs';
import { FakeStripe, SETTINGS } from './fake-stripe.mjs';

export const DAY = 24 * 3600 * 1000;
export const MINUTE = 60 * 1000;
export const START = Date.parse('2026-12-15T15:00:00Z');
export const config = validateConfig(SETTINGS);
export const CHECKOUT = '/api/parent/billing/checkout';
export const REFRESH = '/api/parent/billing/refresh';
export const NEEDED = [402, 'subscription_needed'];

/** One family, a stand-in for Stripe and a clock. `log` is everything the server wrote down. */
export async function world(run) {
  const db = memoryDatabase();
  const stripe = new FakeStripe();
  const clock = { t: START };
  const log = [];
  const env = { config, stripeFetch: stripe.fetch, log: (line) => log.push(String(line)) };
  const browser = (address) => Object.assign(new DirectBrowser(db, clock, { address }), { env });
  const family = async () => { const parent = browser(); await signUp(parent, new SoftAuthenticator()); return parent; };
  const row = (parent) => ({ ...db.sqlite.prepare('SELECT * FROM family_billing WHERE family_id = ?').get(parent.familyId) });
  const deliver = async ({ text, signature }, headers = {}) => {
    const response = await handle(new Request('http://localhost:8787/api/stripe/webhook', { method: 'POST', body: text, headers: { ...(signature ? { 'stripe-signature': signature } : {}), ...headers } }), { db, clientAddress: 'stripe', now: () => clock.t, ...env });
    return [response.status, (await response.json()).error ?? null];
  };
  /** Subscribe and pay, as a parent would, up to the notice. */
  const paid = async (parent, more) => {
    const opened = await parent.post(CHECKOUT, {});
    assert.equal(opened.status, 200);
    const subscription = stripe.pay(opened.json.url.split('/').at(-1), clock.t, more);
    assert.deepEqual(await deliver(await stripe.notice('customer.subscription.created', subscription, clock.t)), [200, null]);
    return subscription;
  };
  try { await run({ db, stripe, clock, log, env, browser, family, row, deliver, paid }); } finally { db.close(); }
}
export const BUSY = [503, 'billing_busy'];
/** Hold the first answer for which `which` is true, once Stripe has made it (or, with `unasked`, before Stripe sees the question). */
export function held(stripe, which, { unasked = false } = {}) {
  const when = unasked ? 'before' : 'after';
  let letGo;
  let reached;
  const waiting = new Promise((go) => { letGo = go; });
  const atStripe = new Promise((go) => { reached = go; });
  stripe[when] = async (method, asked) => { if (!which(method, asked)) return; stripe[when] = null; reached(); await waiting; };
  return { atStripe, letGo };
}
export const forSubscriptions = (method, asked) => asked === '/v1/subscriptions';
export const look = async (parent) => (await parent.get('/api/parent/billing')).json;

