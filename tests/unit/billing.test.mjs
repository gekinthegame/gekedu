// What a parent, a child and the operator can do about a family's subscription (docs/PAYMENTS.md,
// checks P1, P2 and P7 to P12). Against a stand-in for Stripe; nothing leaves this computer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { validateConfig, ConfigError } from '../../api/src/config.js';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { DirectBrowser } from '../helpers/direct.mjs';
import { studentLogin, approveAndSetPictures } from '../helpers/client.mjs';
import { PACK, approveLesson } from '../helpers/lesson-family.mjs';
import { operatorOf, LESSON, rows, reply } from '../helpers/lesson-library.mjs';
import { SETTINGS } from '../helpers/fake-stripe.mjs';
import { DAY, MINUTE, START, CHECKOUT, REFRESH, NEEDED, world, BUSY, held, forSubscriptions, look } from '../helpers/billing-world.mjs';

test('P1: with billing off nothing is different: the routes do not exist, nothing is limited, and Stripe is not asked', () => world(async ({ stripe, db, family, env, deliver }) => {
  env.config = validateConfig({ ...SETTINGS, BILLING: undefined });
  assert.equal(env.config.billing, null);
  const parent = await family();
  assert.deepEqual(reply(await parent.get('/api/parent/billing')), [404, 'not_found']);
  assert.equal('billing' in (await parent.get('/api/parent/me')).json, false, 'the parent\'s page is not told of payments');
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

test('a parent subscribes, sees what was paid for, ends it and begins again', () => world(async ({ clock, family, paid }) => {
  const parent = await family();
  const first = await look(parent);
  assert.deepEqual([first.access, first.freeAccess, first.status, first.canSubscribe, first.canManage], [false, false, null, true, false]);
  assert.equal((await parent.get('/api/parent/me')).json.billing, true, 'the parent\'s page is told that payments are on');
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

test('P8: there is never more than one page a family can pay on, and none while it has a subscription', () => world(async ({ stripe, clock, family, row, deliver }) => {
  const parent = await family();
  const press = async () => { const res = await parent.post(CHECKOUT, {}); return res.status === 200 ? res.json.url : reply(res); };
  // Two presses at once: one is told to come back, and then gets the same page.
  const slow = held(stripe, (method, asked) => asked === '/v1/checkout/sessions');
  const first = press();
  await slow.atStripe;
  assert.deepEqual(await press(), BUSY);
  slow.letGo();
  const page = await first;
  assert.equal(await press(), page);
  assert.deepEqual([stripe.customers.size, stripe.pages.size], [1, 1]);

  // Closed without paying: a new one. The old can no longer be paid.
  stripe.pages.get(row(parent).checkout_id).status = 'expired';
  const next = await press();
  assert.notEqual(next, page);

  // Paid, and the subscription not told of yet: no second page meanwhile.
  const paidPage = stripe.pages.get(row(parent).checkout_id);
  Object.assign(paidPage, { status: 'complete', subscription: 'sub_coming' });
  assert.deepEqual(await press(), [409, 'payment_being_checked']);
  const subscription = stripe.subscribe(row(parent).customer_id, clock.t);
  paidPage.subscription = subscription.id;
  for (const status of ['active', 'past_due', 'unpaid', 'paused', 'trialing']) {
    subscription.status = status;
    assert.deepEqual(await press(), [409, 'already_subscribed'], status);
  }
  assert.equal(stripe.pages.size, 2);
  // Paid between the look at the page and the look at the subscriptions.
  subscription.status = 'canceled';
  const again = await press();
  assert.match(again, /cs_test_/);
  const between = held(stripe, forSubscriptions, { unasked: true });
  const late = press();
  await between.atStripe;
  stripe.pay(row(parent).checkout_id, clock.t);
  between.letGo();
  assert.deepEqual(await late, [409, 'already_subscribed']);

  // Two all the same, begun by hand at Stripe: the one with access counts, and the operator is told.
  stripe.subscriptions.at(-1).status = 'unpaid';
  const second = stripe.subscribe(row(parent).customer_id, clock.t);
  await deliver(await stripe.notice('customer.subscription.created', second, clock.t));
  assert.deepEqual([row(parent).doubled, row(parent).subscription_id, row(parent).status], [1, second.id, 'active']);
  second.status = 'canceled';
  await parent.post(REFRESH, {});
  assert.deepEqual([row(parent).doubled, row(parent).status], [0, 'unpaid']);
}));

test('P8: whatever is lost on the way, no page that was not stored is ever given out, and the next press goes on', () => world(async ({ db, stripe, clock, env, family, row }) => {
  const parent = await family();
  const press = async () => reply(await parent.post(CHECKOUT, {}));
  const lost = (path) => { stripe.after = async (_method, asked) => { if (asked === path) { stripe.after = null; throw new Error('the reply is lost'); } }; };
  // The customer was made and the reply lost: asking again gives the same one.
  lost('/v1/customers');
  assert.deepEqual(await press(), [502, 'stripe_unavailable']);
  assert.deepEqual([row(parent).customer_id, stripe.customers.size], [null, 1]);
  assert.match(row(parent).billing_ref, /^[0-9a-f]{24}$/);
  assert.deepEqual(await press(), [200, null]);
  assert.equal(stripe.customers.size, 1);
  stripe.pages.get(row(parent).checkout_id).status = 'expired';
  // The page was made and the reply lost, or it could not be stored: its address went nowhere.
  const stored = row(parent).checkout_id;
  lost('/v1/checkout/sessions');
  assert.deepEqual(await press(), [502, 'stripe_unavailable']);
  let writes = 0;
  env.db = { prepare: (sql) => db.prepare(sql), batch: (statements) => { writes += 1; if (writes === 3) throw new Error('the disk is full'); return db.batch(statements); } };
  assert.deepEqual(await press(), [500, 'server_error']);
  delete env.db;
  assert.equal(row(parent).checkout_id, stored);
  // Overtaken while the page was being made: it is not given out either.
  const slow = held(stripe, (method, asked) => asked === '/v1/checkout/sessions');
  const old = press();
  await slow.atStripe;
  clock.t += MINUTE;
  assert.deepEqual(await press(), [200, null]);
  const kept = row(parent).checkout_id;
  slow.letGo();
  assert.deepEqual(await old, BUSY);
  assert.equal(row(parent).checkout_id, kept);
}));

test('P9: the page names no price, and only an address of Stripe\'s own is passed on', () => world(async ({ stripe, family }) => {
  const parent = await family();
  assert.equal((await parent.post(CHECKOUT, { price: 'price_cheap', amount: 1, quantity: 0 })).status, 200);
  const asked = stripe.requests.find((r) => r.path === '/v1/checkout/sessions').fields;
  assert.deepEqual([asked['line_items[0][price]'], asked['line_items[0][quantity]'], asked.mode], ['price_monthly', '1', 'subscription']);
  for (const address of ['https://checkout.stripe.com.evil.example/', 'http://checkout.stripe.com/', 'javascript:']) {
    stripe.pageAddress = address;
    for (const page of stripe.pages.values()) page.status = 'expired';
    assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [502, 'stripe_unavailable'], address);
  }
}));

test('a price that is not 25 dollars a month, or that Stripe cannot give, is neither shown nor charged', () => world(async ({ stripe, clock, family }) => {
  const parent = await family();
  const changes = [{ livemode: true }, { active: false }, { unit_amount: null }, { recurring: null }, { recurring: { interval: 'year', interval_count: 1 } }, { recurring: { interval: 'month', interval_count: 3 } },
    { unit_amount: 2400 }, { currency: 'cad' }, { recurring: { interval: 'month', interval_count: 1, usage_type: 'metered' } }];
  const right = stripe.price;
  clock.t += 11 * MINUTE;   // nothing remembered from another test
  for (const change of changes) {
    stripe.price = { ...right, ...change };
    assert.equal((await look(parent)).price, null, JSON.stringify(change));
    assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [503, 'price_unavailable'], JSON.stringify(change));
  }
  stripe.before = (_method, asked) => { if (asked.startsWith('/v1/prices/')) throw new Error('no connection'); };
  assert.equal((await look(parent)).price, null);
  assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [502, 'stripe_unavailable']);
  assert.deepEqual([stripe.customers.size, stripe.pages.size], [0, 0], 'nothing was made at Stripe');
  stripe.before = null;
  stripe.price = right;
  assert.deepEqual((await look(parent)).price, { amount: 2500, currency: 'usd' });
  assert.equal((await parent.post(CHECKOUT, {})).status, 200);
  // An open page is not given out again either once its price is not the promised one.
  assert.equal((await parent.post('/api/parent/active', { session: (await parent.get('/api/session')).json.sessionId })).status, 200);
  clock.t += 11 * MINUTE;
  stripe.price = { ...right, active: false };
  assert.deepEqual(reply(await parent.post(CHECKOUT, {})), [503, 'price_unavailable']);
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

test('P11: every family that is there before the upgrade has free access after it, a new one has not', async () => {
  const dir = path.join(ROOT, 'api', 'migrations');
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0011-'));
  const db = new LocalD1(':memory:');
  try {
    for (const name of readdirSync(dir).filter((f) => f < '0012')) cpSync(path.join(dir, name), path.join(earlier, name));
    migrate(db, earlier);
    for (const [id, origin] of [['family-one', 'migrated'], ['family-two', 'signup']]) db.sqlite.prepare('INSERT INTO family (id, created_at, origin) VALUES (?, 1, ?)').run(id, origin);
    assert.deepEqual(migrate(db, dir).applied, ['0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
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
