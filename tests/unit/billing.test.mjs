// A family's subscription (docs/PAYMENTS.md, checks P1 to P12), against a stand-in for Stripe. The
// application's own handler runs; nothing leaves this computer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { handle } from '../../api/src/app.js';
import { validateConfig, ConfigError } from '../../api/src/config.js';
import { givesAccess } from '../../api/src/billing-access.js';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { DirectBrowser, memoryDatabase } from '../helpers/direct.mjs';
import { signUp, studentLogin, approveAndSetPictures } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { PACK, approveLesson } from '../helpers/lesson-family.mjs';
import { operatorOf, LESSON, rows, reply } from '../helpers/lesson-library.mjs';
import { FakeStripe, SETTINGS } from '../helpers/fake-stripe.mjs';

const DAY = 24 * 3600 * 1000;
const MINUTE = 60 * 1000;
const START = Date.parse('2026-12-15T15:00:00Z');
const config = validateConfig(SETTINGS);
const CHECKOUT = '/api/parent/billing/checkout';
const REFRESH = '/api/parent/billing/refresh';
const NEEDED = [402, 'subscription_needed'];

/** One family, a stand-in for Stripe and a clock. `log` is everything the server wrote down. */
async function world(run) {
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
const look = async (parent) => (await parent.get('/api/parent/billing')).json;

test('P1: with billing off nothing is different: the routes do not exist, nothing is limited, and Stripe is not asked', () => world(async ({ stripe, db, family, env, deliver }) => {
  env.config = validateConfig({ ...SETTINGS, BILLING: undefined });
  assert.equal(env.config.billing, null);
  const parent = await family();
  assert.deepEqual(reply(await parent.get('/api/parent/billing')), [404, 'not_found']);
  for (const way of [CHECKOUT, REFRESH, '/api/parent/billing/portal']) assert.deepEqual(reply(await parent.post(way, {})), [404, 'not_found']);
  assert.deepEqual(await deliver(await stripe.notice('invoice.paid', { customer: 'cus_1' }, START)), [404, 'not_found']);
  const desk = Object.assign(await operatorOf(db), { env });
  assert.equal('billing' in (await desk.get('/api/operator/overview')).json, false);
  assert.deepEqual(reply(await desk.put('/api/operator/free-access', { reference: 'a'.repeat(24), on: true })), [404, 'not_found']);
  await approveLesson(parent);
  assert.equal(stripe.requests.length, 0);
}));

test('P2: a live key, a missing setting or a wrong one stops the start, and the message never shows a key', () => {
  for (const [name, value] of [['STRIPE_SECRET_KEY', 'sk_live_verysecret'], ['STRIPE_SECRET_KEY', 'rk_live_verysecret'], ['STRIPE_SECRET_KEY', undefined], ['STRIPE_WEBHOOK_SECRET', 'verysecret'], ['STRIPE_WEBHOOK_SECRET', undefined], ['STRIPE_PRICE', '25'], ['STRIPE_PRICE', undefined], ['BILLING', 'live'], ['BILLING', 'on']]) {
    assert.throws(() => validateConfig({ ...SETTINGS, [name]: value }), (err) => err instanceof ConfigError && err.message.includes(name) && !err.message.includes('verysecret'), `${name}=${value}`);
  }
});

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
  assert.deepEqual(await Promise.all([deliver(again), deliver(again)]), [[200, null], [200, null]]);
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

test('P5: an answer to an earlier question that arrives last does not replace a later one', () => world(async ({ stripe, clock, family, row, deliver, paid }) => {
  const parent = await family();
  const subscription = await paid(parent);
  let letGo;
  const waiting = new Promise((go) => { letGo = go; });
  let reached;
  const atStripe = new Promise((go) => { reached = go; });
  stripe.after = async () => { stripe.after = null; reached(); await waiting; };
  const slow = deliver(await stripe.notice('invoice.paid', { customer: subscription.customer }, clock.t));
  await atStripe;
  clock.t += 1000;
  Object.assign(subscription, { status: 'canceled', ended_at: clock.t / 1000 });
  stripe.subscriptions[0] = structuredClone(subscription);
  assert.deepEqual(await deliver(await stripe.notice('customer.subscription.deleted', subscription, clock.t)), [200, null]);
  letGo();
  assert.deepEqual(await slow, [200, null]);
  assert.equal(row(parent).status, 'canceled');
}));

test('P6: which states give access', () => {
  for (const status of ['active', 'trialing', 'past_due']) assert.equal(givesAccess(status), true, status);
  for (const status of ['unpaid', 'paused', 'canceled', 'incomplete', 'incomplete_expired', 'a word Stripe adds later', null, undefined, '']) assert.equal(givesAccess(status), false, String(status));
});

test('a parent subscribes, sees what was paid for, ends it and begins again', () => world(async ({ stripe, clock, family, paid }) => {
  const parent = await family();
  const first = await look(parent);
  assert.deepEqual([first.access, first.freeAccess, first.status, first.canSubscribe, first.canManage], [false, false, null, true, false]);
  assert.deepEqual(first.price, { amount: 2500, currency: 'usd' });
  assert.deepEqual(reply(await parent.post('/api/parent/billing/portal', {})), [409, 'no_subscription']);
  const subscription = await paid(parent);
  const now = await look(parent);
  assert.deepEqual([now.access, now.status, now.paidUntil, now.endsAt, now.canSubscribe, now.canManage, now.price], [true, 'active', START + 30 * DAY, null, false, true, null]);
  assert.match((await parent.post('/api/parent/billing/portal', {})).json.url, /^https:\/\/billing\.stripe\.com\/p\/session\//);
  // Stripe says "ends" in two ways; both are read, and access lasts to the end of the paid time.
  for (const way of [{ cancel_at_period_end: true, cancel_at: null }, { cancel_at_period_end: false, cancel_at: (START + 30 * DAY) / 1000 }]) {
    Object.assign(subscription, way);
    clock.t += 1000;
    const ending = (await parent.post(REFRESH, {})).json;
    assert.deepEqual([ending.access, ending.status, ending.endsAt], [true, 'active', START + 30 * DAY]);
  }
  clock.t = START + 30 * DAY + 1000;
  Object.assign(subscription, { status: 'canceled', ended_at: clock.t / 1000 });
  const parentAgain = parent;
  parentAgain.clock = { t: START + 5000 };   // the same sign-in, so that this test need not sign in again
  const over = (await parentAgain.post(REFRESH, {})).json;
  assert.deepEqual([over.access, over.status, over.canSubscribe], [false, 'canceled', true]);
  assert.equal((await parentAgain.post(CHECKOUT, {})).status, 200);
}));

test('P7: another family, a child and someone signed out reach none of it', () => world(async ({ db, browser, family, row, paid }) => {
  const mine = await family();
  await paid(mine);
  const before = row(mine);
  const theirs = await family();
  const seen = await look(theirs);
  assert.equal(seen.status, null);
  assert.notEqual(seen.reference, before.billing_ref);
  for (const body of [{ customer: before.customer_id }, { familyId: mine.familyId, reference: before.billing_ref }]) await theirs.post(REFRESH, body);
  assert.equal(JSON.stringify(await look(theirs)).includes(before.customer_id), false);
  assert.deepEqual(row(mine), before);
  await approveAndSetPictures(mine);
  assert.equal((await studentLogin(mine, mine.childId)).status, 200);
  for (const [who, refused] of [[mine, [403, 'forbidden']], [browser(), [401, 'not_signed_in']]]) {
    assert.deepEqual(reply(await who.get('/api/parent/billing')), refused);
    for (const way of [CHECKOUT, REFRESH, '/api/parent/billing/portal']) assert.deepEqual(reply(await who.post(way, {})), refused);
    assert.notEqual((await who.put('/api/operator/free-access', { reference: before.billing_ref, on: true })).status, 200);
  }
  assert.deepEqual(rows(db, 'SELECT free_access FROM family_billing WHERE free_access = 1'), []);
}));

test('P8: pressing Subscribe twice makes one customer and leaves one page open; a family that has a subscription cannot begin another', () => world(async ({ stripe, clock, family, row, deliver }) => {
  const parent = await family();
  const open = () => [...stripe.pages.values()].filter((p) => p.status === 'open').map((p) => p.id);
  assert.equal((await parent.post(CHECKOUT, {})).status, 200);
  assert.equal((await parent.post(CHECKOUT, {})).status, 200);
  assert.deepEqual([stripe.customers.size, open()], [1, [row(parent).checkout_id]]);
  // Exactly at once: the first is held while its page is being made, and the second does everything meanwhile.
  let letGo;
  const waiting = new Promise((go) => { letGo = go; });
  let reached;
  const atStripe = new Promise((go) => { reached = go; });
  stripe.after = async (_method, asked) => { if (asked !== '/v1/checkout/sessions') return; stripe.after = null; reached(); await waiting; };
  const slow = parent.post(CHECKOUT, {});
  await atStripe;
  assert.equal((await parent.post(CHECKOUT, {})).status, 200);
  letGo();
  assert.deepEqual(reply(await slow), [409, 'checkout_open_elsewhere']);
  assert.deepEqual([stripe.customers.size, open()], [1, [row(parent).checkout_id]]);
  // Paid, and no notice has come yet: the second press finds it out by asking.
  stripe.pay(row(parent).checkout_id, clock.t);
  assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [409, 'already_subscribed']);
  for (const status of ['past_due', 'unpaid', 'paused', 'trialing']) {
    stripe.subscriptions[0].status = status;
    assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [409, 'already_subscribed'], status);
  }
  // Two all the same (begun by hand at Stripe): the one that gives access counts, and the operator is told.
  stripe.subscriptions[0].status = 'past_due';
  clock.t += 1000;
  const second = stripe.subscribe(row(parent).customer_id, clock.t);
  await deliver(await stripe.notice('customer.subscription.created', second, clock.t));
  assert.deepEqual([row(parent).doubled, row(parent).subscription_id], [1, second.id]);
  second.status = 'canceled';
  await parent.post(REFRESH, {});
  assert.deepEqual([row(parent).doubled, row(parent).status], [0, 'past_due']);
}));

test('P8: a first sign of two presses at once still makes one customer', () => world(async ({ stripe, family }) => {
  const parent = await family();
  await Promise.all([parent.post(CHECKOUT, {}), parent.post(CHECKOUT, {})]);
  assert.equal(stripe.customers.size, 1);
}));

test('P9: the page names no price, and only an address of Stripe\'s own is passed on', () => world(async ({ stripe, family }) => {
  const parent = await family();
  assert.equal((await parent.post(CHECKOUT, { price: 'price_cheap', amount: 1, quantity: 0 })).status, 200);
  const asked = stripe.requests.find((r) => r.path === '/v1/checkout/sessions').fields;
  assert.deepEqual([asked['line_items[0][price]'], asked['line_items[0][quantity]'], asked.mode], ['price_monthly', '1', 'subscription']);
  for (const address of ['https://checkout.stripe.com.evil.example/', 'http://checkout.stripe.com/', 'javascript:']) {
    stripe.pageAddress = address;
    assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [502, 'stripe_unavailable'], address);
  }
}));

test('a price that is not a monthly test price, or that Stripe cannot give, is not shown', () => world(async ({ stripe, clock, family }) => {
  const parent = await family();
  const changes = [{ livemode: true }, { active: false }, { unit_amount: null }, { recurring: null }, { recurring: { interval: 'year', interval_count: 1 } }, { recurring: { interval: 'month', interval_count: 3 } }];
  const right = stripe.price;
  clock.t += 11 * MINUTE;   // nothing remembered from another test
  for (const change of changes) {
    stripe.price = { ...right, ...change };
    assert.equal((await look(parent)).price, null, JSON.stringify(change));
  }
  stripe.price = right;
  assert.equal((await look(parent)).price.amount, 2500);
}));

test('P10: without access only what is new stops; with access it goes on, and nothing was lost', () => world(async ({ db, stripe, clock, env, family, paid }) => {
  const parent = await family();
  await approveAndSetPictures(parent);
  const subscription = await paid(parent);
  await approveLesson(parent);
  const child = new DirectBrowser(db, clock);
  child.env = env;
  child.cookies.set('gek_d', parent.cookies.get('gek_d'));
  assert.equal((await studentLogin(child, parent.childId)).status, 200);
  const started = await child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  assert.equal(started.status, 200);

  Object.assign(subscription, { status: 'canceled', ended_at: clock.t / 1000 });
  clock.t += 1000;
  assert.equal((await parent.post(REFRESH, {})).json.access, false);
  const kept = rows(db, 'SELECT * FROM learning_session');
  // New: refused on the server.
  assert.deepEqual(reply(await parent.post('/api/parent/lessons/approve', {})), NEEDED);
  assert.deepEqual(reply(await parent.post('/api/parent/child-lessons/give', { lessonId: LESSON })), NEEDED);
  // What was given: still there to read and to finish.
  for (const way of ['/api/parent/me', '/api/parent/learning', '/api/parent/library', '/api/parent/curriculum', '/api/parent/child-lessons']) assert.equal((await parent.get(way)).status, 200, way);
  assert.equal((await child.get('/api/student/today')).status, 200);
  assert.equal((await child.get('/api/student/worksheets')).status, 200);
  const item = started.json.items[0];
  const answered = await child.post(`/api/student/sessions/${started.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: item.id, answer: { seen: true } });
  assert.equal(answered.status, 200);
  for (const rest of started.json.items.slice(1)) await child.post(`/api/student/sessions/${started.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: rest.id, answer: { seen: true } });
  assert.equal((await child.post(`/api/student/sessions/${started.json.session.id}/complete`, {})).status, 200);
  const next = () => child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'guided' });
  assert.deepEqual(reply(await next()), NEEDED);
  assert.equal(rows(db, 'SELECT * FROM learning_session').length, kept.length);

  stripe.subscribe(subscription.customer, clock.t);
  clock.t += 1000;
  assert.equal((await parent.post(REFRESH, {})).json.access, true);
  assert.equal((await next()).status, 200);
}));

test('the operator gives and takes free access by the reference the parent reads out, and learns only counts', () => world(async ({ db, env, clock, family, row, paid }) => {
  const parent = await family();
  const { reference } = await look(parent);
  const desk = Object.assign(await operatorOf(db), { clock, env });
  const set = (body) => desk.put('/api/operator/free-access', body);
  for (const body of [{}, { reference, on: 'yes' }, { reference: 'x', on: true }]) assert.equal((await set(body)).status, 400);
  assert.deepEqual(reply(await set({ reference: 'f'.repeat(24), on: true })), [404, 'not_found']);
  assert.deepEqual((await set({ reference, on: true })).json, { ok: true, on: true });
  assert.deepEqual([(await look(parent)).access, (await look(parent)).freeAccess], [true, true]);
  assert.deepEqual((await desk.get('/api/operator/overview')).json.billing, { states: [], freeAccess: 1, paidTwice: [] });
  assert.equal((await set({ reference, on: false })).status, 200);
  assert.equal((await look(parent)).access, false);
  await paid(parent);
  db.sqlite.prepare('UPDATE family_billing SET doubled = 1').run();
  const overview = (await desk.get('/api/operator/overview')).json;
  assert.deepEqual(overview.billing, { states: [{ status: 'active', n: 1 }], freeAccess: 0, paidTwice: [reference] });
  for (const secret of [parent.familyId, row(parent).customer_id]) assert.equal(JSON.stringify(overview).includes(secret), false);
  const events = (await parent.get('/api/parent/audit')).json.events.map((e) => e.event);
  for (const name of ['free_access_given', 'free_access_taken', 'billing_checkout_opened', 'billing_state']) assert.ok(events.includes(name), name);
}));

test('when the paid time is long over and nothing was heard, opening the page asks Stripe, at most once an hour; with no answer access stays', () => world(async ({ stripe, clock, family, row, paid, db }) => {
  const parent = await family();
  await paid(parent);
  const set = (until, askedAt) => db.sqlite.prepare('UPDATE family_billing SET paid_until = ?, asked_at = ?').run(until, askedAt);
  const asks = async () => { const before = stripe.requests.length; await look(parent); return stripe.requests.length - before; };
  set(clock.t - 2 * DAY, clock.t - 2 * DAY);
  assert.equal(await asks(), 0, 'Stripe may still be trying');
  set(clock.t - 4 * DAY, clock.t - MINUTE);
  assert.equal(await asks(), 0, 'asked a moment ago');
  set(clock.t - 4 * DAY, clock.t - 4 * DAY);
  stripe.before = () => { throw new Error('no connection'); };
  assert.equal((await look(parent)).access, true);
  stripe.before = null;
  stripe.subscriptions[0].status = 'unpaid';
  assert.equal(await asks(), 1);
  assert.equal(row(parent).status, 'unpaid');
}));

test('P11: every family that is there before the upgrade has free access after it, a new one has not', async () => {
  const dir = path.join(ROOT, 'api', 'migrations');
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0011-'));
  const db = new LocalD1(':memory:');
  try {
    for (const name of readdirSync(dir).filter((f) => f < '0012')) cpSync(path.join(dir, name), path.join(earlier, name));
    migrate(db, earlier);
    for (const [id, origin] of [['family-one', 'migrated'], ['family-two', 'signup']]) db.sqlite.prepare('INSERT INTO family (id, created_at, origin) VALUES (?, 1, ?)').run(id, origin);
    assert.deepEqual(migrate(db, dir).applied, ['0012_billing.sql']);
    const made = rows(db, 'SELECT family_id, billing_ref, free_access, status FROM family_billing ORDER BY family_id');
    assert.deepEqual(made.map((r) => [r.family_id, r.free_access, r.status]), [['family-one', 1, null], ['family-two', 1, null]]);
    for (const r of made) assert.match(r.billing_ref, /^[0-9a-f]{24}$/);
    assert.notEqual(made[0].billing_ref, made[1].billing_ref);
  } finally {
    db.close();
    rmSync(earlier, { recursive: true, force: true });
  }
});

test('P12: Stripe is told the reference, the price and where to return, and no more; the log holds no key and nothing a customer typed', () => world(async ({ stripe, log, family, paid }) => {
  const parent = await family();
  await paid(parent);
  await parent.post('/api/parent/billing/portal', {});
  await look(parent);
  const names = new Set(stripe.requests.flatMap((r) => Object.keys(r.fields)));
  assert.deepEqual([...names].sort(), ['cancel_url', 'client_reference_id', 'customer', 'limit', 'line_items[0][price]', 'line_items[0][quantity]', 'metadata[billing_ref]', 'mode', 'return_url', 'status', 'success_url']);
  const all = JSON.stringify(stripe.requests);
  for (const secret of [parent.familyId, parent.childId, 'Test Student', parent.address]) assert.equal(all.includes(secret), false, 'something of the family was sent');
  for (const r of stripe.requests) assert.equal(r.headers['stripe-version'], '2025-03-31.basil');
  stripe.before = () => new Response(JSON.stringify({ error: { code: 'card_declined', message: 'The card of someone@example.com' } }), { status: 402 });
  const refused = await parent.post('/api/parent/billing/portal', {});
  assert.deepEqual(reply(refused), [502, 'stripe_unavailable']);
  const written = `${log.join('\n')}${JSON.stringify(refused.json)}`;
  assert.match(written, /card_declined/);
  assert.doesNotMatch(written, /someone@|sk_test|whsec|cus_/);
}));
