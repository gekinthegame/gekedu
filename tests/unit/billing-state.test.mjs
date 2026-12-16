// How the state of a family's subscription is kept true: notices, turns, what counts, what happens
// when nothing is heard (docs/PAYMENTS.md section 4; checks P3 to P6, P16, P17). Against a stand-in for Stripe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { givesAccess } from '../../api/src/billing-state.js';
import { DirectBrowser } from '../helpers/direct.mjs';
import { studentLogin, approveAndSetPictures } from '../helpers/client.mjs';
import { PACK, approveLesson } from '../helpers/lesson-family.mjs';
import { rows, reply } from '../helpers/lesson-library.mjs';
import { DAY, MINUTE, START, REFRESH, world, BUSY, held, forSubscriptions, look } from '../helpers/billing-world.mjs';

test('P3: a notice gets in only with a right, recent signature over exactly its text', () => world(async ({ stripe, clock, family, row, deliver, paid }) => {
  const parent = await family();
  const subscription = await paid(parent);
  const asked = stripe.requests.length;
  const good = await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t);
  const refused = [400, 'notice_refused'];
  const wrong = await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t, { secret: 'whsec_other' });
  assert.deepEqual(await deliver(wrong), refused);
  assert.deepEqual(await deliver({ text: good.text }), refused);
  assert.deepEqual(await deliver({ ...good, text: `${good.text} ` }), refused);
  for (const signature of ['', 't=,v1=', 'v1=ab', good.signature.replace(/t=\d+/, `t=${clock.t / 1000 - 1}`), good.signature.replace('v1=', 'v0=')]) assert.deepEqual(await deliver({ ...good, signature }), refused, signature);
  assert.deepEqual(await deliver(await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t - 5 * MINUTE - 1000)), refused);
  assert.deepEqual(await deliver(await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t, { livemode: true })), refused, 'a live notice');
  assert.deepEqual(await deliver({ ...good, text: 'x'.repeat(256 * 1024 + 1) }), [413, 'body_too_large']);
  assert.equal(stripe.requests.length, asked, 'nothing refused asked Stripe anything');
  // While a secret is being changed there are two signatures, and the right one may be either.
  const [time, right] = good.signature.split(',');
  assert.deepEqual(await deliver({ ...good, signature: `${time},${wrong.signature.split(',')[1]},${right}` }), [200, null]);
  assert.equal(stripe.requests.length, asked + 1);
  // A browser does not get in this way, with or without a signature.
  const before = row(parent);
  assert.deepEqual(await deliver(good, { origin: 'http://localhost:8090' }), [403, 'signature_required']);
  assert.deepEqual(await deliver(good, { origin: 'https://evil.example' }), [403, 'origin_not_allowed']);
  assert.deepEqual(row(parent), before);
}));

test('P4: a notice that comes twice, at once, out of order or about nobody we know leaves one right state', () => world(async ({ db, stripe, clock, family, row, deliver, paid }) => {
  const parent = await family();
  const subscription = await paid(parent);
  const asked = stripe.requests.length;
  const again = await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t, { id: 'evt_same' });
  const slow = held(stripe, forSubscriptions);
  const first = deliver(again);
  await slow.atStripe;
  assert.deepEqual(await deliver(again), BUSY, 'the second is told to come back');
  slow.letGo();
  assert.deepEqual(await first, [200, null]);
  const askedOnce = stripe.requests.length;
  assert.deepEqual(await deliver(again), [200, null]);
  assert.equal(stripe.requests.length, askedOnce, 'one already acted on asks nothing more');
  assert.ok(askedOnce > asked);
  assert.equal(rows(db, "SELECT * FROM billing_notice WHERE id = 'evt_same'").length, 1);
  // It has ended, and the notice of its beginning comes after the notice of its end.
  const begun = structuredClone(subscription);
  Object.assign(subscription, { status: 'canceled', ended_at: clock.t / 1000 });
  clock.t += 1000;
  assert.deepEqual(await deliver(await stripe.notice('customer.subscription.deleted', subscription, clock.t)), [200, null]);
  assert.deepEqual(await deliver(await stripe.notice('customer.subscription.created', begun, clock.t)), [200, null]);
  assert.equal(row(parent).status, 'canceled');
  // Others use the same Stripe account: their customers, and kinds that mean nothing here, change nothing.
  const still = [row(parent), rows(db, 'SELECT id FROM billing_notice').length, stripe.requests.length];
  for (const [type, object] of [['invoice.paid', { customer: 'cus_of_another_shop' }], ['payment_intent.succeeded', { customer: subscription.customer }], ['checkout.session.completed', { customer: null }]]) {
    assert.deepEqual(await deliver(await stripe.notice(type, object, clock.t)), [200, null]);
  }
  assert.deepEqual([row(parent), rows(db, 'SELECT id FROM billing_notice').length, stripe.requests.length], still);
}));

test('P4: when Stripe does not answer or the write fails, the notice is refused and its second delivery does the work', () => world(async ({ db, stripe, clock, env, family, row, deliver, paid }) => {
  const parent = await family();
  const subscription = await paid(parent);
  subscription.status = 'past_due';
  const sent = await stripe.notice('invoice.payment_failed', { customer: subscription.customer }, clock.t);
  stripe.before = () => { throw new Error('no connection'); };
  assert.deepEqual(await deliver(sent), [502, 'stripe_unavailable']);
  stripe.before = null;
  env.db = { prepare: (sql) => db.prepare(sql), batch: async () => { throw new Error('the disk is full'); } };
  assert.deepEqual(await deliver(sent), [500, 'server_error']);
  delete env.db;
  assert.equal(row(parent).status, 'active');
  assert.deepEqual(await deliver(sent), [200, null]);
  assert.equal(row(parent).status, 'past_due');
}));

test('P5: only one request at a time speaks with Stripe for a family, so a later answer is always the later truth', () => world(async ({ db, stripe, clock, family, row, deliver, paid }) => {
  const parent = await family();
  const subscription = await paid(parent);
  const cancelled = () => { Object.assign(stripe.subscriptions[0], { status: 'canceled', ended_at: clock.t / 1000 }); };
  // Held before Stripe sees the question, with both clocks standing still: the cancellation comes in
  // between, its notice finds the turn taken, and the held question still gets the newer truth.
  const before = held(stripe, forSubscriptions, { unasked: true });
  const first = deliver(await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t));
  await before.atStripe;
  cancelled();
  assert.deepEqual(await deliver(await stripe.notice('customer.subscription.deleted', subscription, clock.t)), BUSY);
  before.letGo();
  assert.deepEqual(await first, [200, null]);
  assert.equal(row(parent).status, 'canceled');
  assert.deepEqual([row(parent).hints > row(parent).hints_answered, row(parent).turn], [true, null], 'the refused hint is remembered and the turn given back');

  // Held after Stripe answered "active", and gone for longer than a turn lasts: another takes over and
  // stores "canceled"; the old holder then writes nothing.
  Object.assign(stripe.subscriptions[0], { status: 'active', ended_at: null });
  const after = held(stripe, forSubscriptions);
  const old = await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t, { id: 'evt_old' });
  const overtaken = deliver(old);
  await after.atStripe;
  cancelled();
  clock.t += MINUTE - 1;
  const ended = await stripe.notice('customer.subscription.deleted', subscription, clock.t);
  assert.deepEqual(await deliver(ended), BUSY, 'the turn is not over yet');
  clock.t += 1;
  assert.deepEqual(await deliver(ended), [200, null]);
  after.letGo();
  assert.deepEqual(await overtaken, BUSY);
  assert.equal(row(parent).status, 'canceled');
  assert.deepEqual(rows(db, "SELECT id FROM billing_notice WHERE id = 'evt_old'"), [], 'the overtaken notice is not marked as done');
  assert.deepEqual(await deliver(old), [200, null]);
  assert.equal(row(parent).status, 'canceled');
}));

test('P6: which states give access', () => {
  for (const status of ['active', 'trialing', 'past_due']) assert.equal(givesAccess(status), true, status);
  for (const status of ['unpaid', 'paused', 'canceled', 'incomplete', 'incomplete_expired', 'a word Stripe adds later', null, undefined, '']) assert.equal(givesAccess(status), false, String(status));
});

test('only a subscription to our price counts, however many others the customer has, and all of them are read', () => world(async ({ stripe, clock, family, row, paid }) => {
  const parent = await family();
  const mine = await paid(parent);
  const refresh = async () => { const res = await parent.post(REFRESH, {}); return res.status === 200 ? [res.json.access, res.json.status, res.json.paidUntil] : reply(res); };
  const { customer } = mine;
  // Another shop uses the same Stripe account.
  mine.status = 'canceled';
  const other = stripe.subscribe(customer, clock.t);
  other.items.data[0].price.id = 'price_of_another_shop';
  assert.deepEqual((await refresh()).slice(0, 2), [false, 'canceled']);
  const mixed = stripe.subscribe(customer, clock.t);
  mixed.items.data.push({ price: { id: 'price_of_another_shop' }, current_period_end: clock.t / 1000 + 86400 });
  assert.deepEqual((await refresh()).slice(0, 2), [false, 'canceled']);
  // Ours is the oldest of 23 and comes last, over several answers.
  mine.status = 'active';
  for (let i = 0; i < 20; i += 1) stripe.subscribe(customer, clock.t + i, { status: 'canceled' });
  stripe.pageSize = 4;
  assert.deepEqual(await refresh(), [true, 'active', START + 30 * DAY]);
  // Of two of ours that give access, the one paid for longest.
  stripe.subscribe(customer, clock.t, { days: 60 });
  assert.deepEqual(await refresh(), [true, 'active', START + 60 * DAY]);
  // More than can be read, or an answer that makes no sense, is no answer: what was stored stays.
  stripe.pageSize = 1;
  assert.deepEqual(await refresh(), [502, 'stripe_unavailable']);
  stripe.pageSize = 100;
  for (const wrong of [{ livemode: true }, { customer: undefined }, { items: null }, { status: null }]) {
    stripe.before = (method, asked) => (asked === '/v1/subscriptions' ? new Response(JSON.stringify({ data: [{ ...mine, ...wrong }], has_more: false })) : undefined);
    assert.deepEqual(await refresh(), [502, 'stripe_unavailable'], JSON.stringify(wrong));
  }
  assert.deepEqual([row(parent).status, row(parent).paid_until], ['active', START + 60 * DAY]);
}));

test('P16: every notice was lost and the parent never comes back: what a child begins still rests on an answer that is checked', () => world(async ({ db, stripe, clock, env, family, row, paid }) => {
  const parent = await family();
  await approveAndSetPictures(parent);
  const subscription = await paid(parent);
  await approveLesson(parent);
  const child = new DirectBrowser(db, clock);
  child.env = env;
  child.cookies.set('gek_d', parent.cookies.get('gek_d'));
  const begins = async () => {
    assert.equal((await studentLogin(child, parent.childId)).status, 200);
    const asked = stripe.requests.length;
    // A step that is not available yet: the subscription is looked at first, so the refusal says which it was.
    const res = await child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'practice' });
    return [res.json.error, stripe.requests.length - asked];
  };
  const GOES_ON = 'stage_not_available';
  const NOT = 'subscription_needed';
  assert.deepEqual(await begins(), [GOES_ON, 0], 'a fresh answer is not asked for again');
  clock.t = START + DAY + 1;
  assert.deepEqual(await begins(), [GOES_ON, 1], 'a day old: asked');
  // It is cancelled, and no notice of it ever comes.
  Object.assign(subscription, { status: 'canceled', ended_at: clock.t / 1000 });
  clock.t += DAY + 1;
  assert.deepEqual(await begins(), [NOT, 1]);
  // It is begun again, and no notice of that comes either: the refusal is looked at again.
  Object.assign(subscription, { status: 'active', ended_at: null });
  assert.deepEqual(await begins(), [NOT, 0], 'not more than once a minute');
  clock.t += MINUTE;
  assert.deepEqual(await begins(), [GOES_ON, 1]);

  // Stripe cannot be reached: access lasts until three days after the paid time, with a question every ten minutes.
  stripe.before = () => { throw new Error('no connection'); };
  clock.t = START + 30 * DAY;
  assert.deepEqual(await begins(), [GOES_ON, 1]);
  assert.deepEqual(await begins(), [GOES_ON, 0]);
  assert.equal((await look(parent)).error ?? null, 'not_signed_in');
  clock.t = START + 33 * DAY;
  assert.deepEqual(await begins(), [GOES_ON, 1]);
  clock.t += 10 * MINUTE;
  assert.deepEqual(await begins(), [NOT, 1]);
  assert.equal(row(parent).status, 'active', 'nothing was guessed');
  // It can be reached again, and the next month was paid.
  stripe.before = null;
  subscription.items.data[0].current_period_end += 30 * 86400;
  clock.t += 10 * MINUTE;
  assert.deepEqual(await begins(), [GOES_ON, 1]);
}));

