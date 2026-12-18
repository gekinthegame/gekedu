// AG-11 DS-5 & family delete: Stripe verification under inTurn, checkout expiry,
// terminal-only subscription allowlist, concurrent hints race, and full family erasure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildRichWorld, deleteFamilyWithKey } from '../helpers/data-safety-world.mjs';
import { FakeStripe } from '../helpers/fake-stripe.mjs';
import { MANIFEST_FILE, loadDeletionManifest, matchesDeletionTombstone } from '../../tools/lib/deletion-manifest.mjs';

test('DS-5: blocks active, non-terminal, unknown-has_more, free_access-with-sub, and mid-flight webhook hint races', async () => {
  const stripe = new FakeStripe();
  const w = await buildRichWorld({ stripe, includeBilling: true });
  try {
    // Subscribe family A through checkout + fake payment (subscription active).
    const co = await w.A.parent.post('/api/parent/billing/checkout', {});
    assert.equal(co.status, 200);
    const page = [...stripe.pages.values()][0];
    const sub = stripe.pay(page.id, w.clock.t);
    await w.A.parent.post('/api/parent/billing/refresh', {});

    // Even with free_access = 1, active subscription blocks family delete!
    w.db.sqlite.prepare('UPDATE family_billing SET free_access = 1 WHERE family_id = ?').run(w.A.familyId);
    const wrongPhrase = await deleteFamilyWithKey(w.A.parent, w.A.passkey, { confirmText: 'wrong' });
    assert.deepEqual([wrongPhrase.status, wrongPhrase.json.error], [400, 'confirmation_mismatch']);

    const blockedActive = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    assert.deepEqual([blockedActive.status, blockedActive.json.error], [409, 'billing_active']);
    assert.equal(blockedActive.json.scheduledCancel, false);

    // Scheduled cancellation returns scheduledCancel: true + endsAt, still blocking until canceled.
    sub.cancel_at_period_end = true;
    const blockedSched = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    assert.equal(blockedSched.status, 409);
    assert.equal(blockedSched.json.scheduledCancel, true);
    assert.equal(blockedSched.json.endsAt, sub.items.data[0].current_period_end * 1000);

    // Non-terminal statuses including incomplete / past_due / unpaid / paused / unknown all block;
    // even if price differs from our current price!
    sub.cancel_at_period_end = false;
    sub.items.data[0].price.id = 'price_legacy_other';
    for (const status of ['incomplete', 'past_due', 'unpaid', 'paused', 'trialing', 'mystery_state']) {
      sub.status = status;
      const r = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
      assert.deepEqual([r.status, r.json.error], [409, 'billing_active'], status);
    }

    // Malformed Stripe has_more (non-boolean) or outage fails closed 503 billing_unavailable.
    sub.status = 'canceled';
    sub.items.data[0].price.id = 'price_monthly';
    stripe.before = (m, p) => (m === 'GET' && p === '/v1/subscriptions' ? new Response(JSON.stringify({ data: [sub], has_more: 'yes' }), { status: 200 }) : undefined);
    assert.equal((await deleteFamilyWithKey(w.A.parent, w.A.passkey)).status, 503);
    stripe.before = null;

    // Open checkout session is expired cleanly; complete checkout without sub in list blocks.
    const co2 = await w.A.parent.post('/api/parent/billing/checkout', {});
    assert.equal(co2.status, 200);
    const openPage = [...stripe.pages.values()].find((p) => p.status === 'open');
    assert.ok(openPage);
    stripe.pages.set(openPage.id, { ...openPage, status: 'complete', subscription: 'sub_missing_yet' });
    assert.deepEqual((await deleteFamilyWithKey(w.A.parent, w.A.passkey)).status, 409);
    // Reset open page to genuinely open so delete expires it; meanwhile test webhook hints bump mid-flight!
    stripe.pages.set(openPage.id, { ...openPage, status: 'open', subscription: undefined });
    stripe.after = (m, p) => {
      if (m === 'GET' && p === '/v1/subscriptions') {
        w.db.sqlite.prepare('UPDATE family_billing SET hints = hints + 1 WHERE family_id = ?').run(w.A.familyId);
      }
    };
    const race = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    stripe.after = null;
    assert.deepEqual([race.status, race.json.error], [409, 'billing_state_changed']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));
  } finally { w.cleanup(); }
});

test('DS-2 / DS-5 / DS-6: canceled subscription + open checkout expired allows complete family deletion preserving operator, notices & B', async () => {
  const stripe = new FakeStripe();
  const w = await buildRichWorld({ stripe, includeBilling: true });
  try {
    const co = await w.A.parent.post('/api/parent/billing/checkout', {});
    assert.equal(co.status, 200);
    const page1 = [...stripe.pages.values()][0];
    const sub = stripe.pay(page1.id, w.clock.t);
    // Seed billing_notice & signup challenge user_handle for scrub test.
    sub.status = 'canceled';
    const co2 = await w.A.parent.post('/api/parent/billing/checkout', {});
    assert.equal(co2.status, 200);
    const openPage = [...stripe.pages.values()].find((p) => p.status === 'open');
    const aUserHandle = w.db.sqlite.prepare('SELECT user_handle FROM parent WHERE family_id = ?').get(w.A.familyId).user_handle;
    w.db.sqlite.prepare("INSERT INTO challenge (id, purpose, challenge, data, address_hash, created_at, expires_at, used_at) VALUES ('old-su', 'signup', 'c', ?, 'addr', 1, 2, 1)").run(aUserHandle);
    w.db.sqlite.prepare("INSERT INTO setting (key, value) VALUES ('home_family', ?)").run(w.A.familyId);
    w.db.sqlite.prepare("INSERT INTO billing_notice (id, kind, at) VALUES ('evt_keep', 'customer.subscription.updated', 1)").run();

    const del = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    assert.deepEqual([del.status, del.json], [200, { deleted: true, familyId: w.A.familyId }]);
    assert.equal(stripe.pages.get(openPage.id).status, 'expired', 'open checkout expired during family delete');

    // Every family-A row across all tables is gone, plus parent game preview, home_family setting, and signup handle scrub.
    for (const tbl of ['family', 'parent', 'passkey', 'child', 'device', 'session', 'audit_event', 'pack_version', 'approval_request', 'approval_request_pair', 'family_billing', 'delete_challenge']) {
      assert.equal(w.db.sqlite.prepare(`SELECT COUNT(*) AS n FROM "${tbl}" WHERE ${tbl === 'family' ? 'id' : 'family_id'} = ?`).get(w.A.familyId).n, 0, tbl);
    }
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM game_preview_sitting WHERE actor_role = \'parent\' AND actor_id = ?').get(w.A.familyId).n, 0);
    assert.equal(w.db.sqlite.prepare("SELECT COUNT(*) AS n FROM setting WHERE key = 'home_family' AND value = ?").get(w.A.familyId).n, 0);
    assert.equal(w.db.sqlite.prepare("SELECT data FROM challenge WHERE id = 'old-su'").get().data, null);

    // Operator preview, global settings, billing_notice, signup_log, record_zone, and Family B are untouched.
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM game_preview_sitting WHERE id = ?').get(w.meta.opPreviewId).n, 1);
    assert.equal(w.db.sqlite.prepare("SELECT value FROM setting WHERE key = 'signup_open'").get().value, '1');
    assert.equal(w.db.sqlite.prepare("SELECT COUNT(*) AS n FROM billing_notice WHERE id = 'evt_keep'").get().n, 1);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.B.familyId));
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM deletion_auth').get().n, 0);
    assert.deepEqual(w.db.sqlite.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(w.db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');

    // Non-PII family tombstone written.
    const manifest = JSON.parse(readFileSync(path.join(w.dataDir, MANIFEST_FILE), 'utf8'));
    assert.equal(matchesDeletionTombstone(manifest, 'family', w.A.familyId), true);
  } finally { w.cleanup(); }
});

test('DS-I7: mismatched Stripe checkout, expire, retry, and direct subscription responses fail closed 503', async () => {
  const stripe = new FakeStripe();
  const w = await buildRichWorld({ stripe, includeBilling: true });
  try {
    const co = await w.A.parent.post('/api/parent/billing/checkout', {});
    assert.equal(co.status, 200);
    const openPage = [...stripe.pages.values()][0];

    // 1. Mismatched expired checkout belonging to another customer/ID on GET while ours is open -> 503.
    stripe.before = (m, p) => {
      if (m === 'GET' && p === `/v1/checkout/sessions/${openPage.id}`) {
        return new Response(JSON.stringify({ id: 'cs_other', object: 'checkout.session', livemode: false, mode: 'subscription', status: 'expired', customer: 'cus_other' }), { status: 200 });
      }
      return undefined;
    };
    const r1 = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    stripe.before = null;
    assert.deepEqual([r1.status, r1.json.error], [503, 'billing_unavailable']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));

    // 2. Wrong mode or wrong customer returned on /expire AND retry GET -> 503.
    stripe.before = (m, p) => {
      if (p.startsWith(`/v1/checkout/sessions/${openPage.id}`)) {
        if (m === 'POST') return new Response(JSON.stringify({ ...openPage, status: 'expired', mode: 'payment' }), { status: 200 });
        return new Response(JSON.stringify({ ...openPage, status: 'expired', customer: 'cus_wrong' }), { status: 200 });
      }
      return undefined;
    };
    const r2 = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    stripe.before = null;
    assert.deepEqual([r2.status, r2.json.error], [503, 'billing_unavailable']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));

    // 3. Mismatched canceled direct subscription (different customer / ID) -> 503.
    w.db.sqlite.prepare('UPDATE family_billing SET checkout_id = NULL, subscription_id = ? WHERE family_id = ?').run('sub_direct_expected', w.A.familyId);
    stripe.before = (m, p) => {
      if (m === 'GET' && p === '/v1/subscriptions/sub_direct_expected') {
        return new Response(JSON.stringify({ id: 'sub_other', object: 'subscription', livemode: false, customer: 'cus_wrong', status: 'canceled', items: { data: [] } }), { status: 200 });
      }
      return undefined;
    };
    const r3 = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    stripe.before = null;
    assert.deepEqual([r3.status, r3.json.error], [503, 'billing_unavailable']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));

    // 4. Same subscription ID: list says canceled, direct read says active or unknown (either order) -> 409 billing_active.
    const cusId = w.db.sqlite.prepare('SELECT customer_id FROM family_billing WHERE family_id = ?').get(w.A.familyId).customer_id;
    const subId = 'sub_conflict_1';
    w.db.sqlite.prepare('UPDATE family_billing SET checkout_id = NULL, subscription_id = ? WHERE family_id = ?').run(subId, w.A.familyId);
    const makeSub = (status) => ({
      id: subId, object: 'subscription', livemode: false, customer: cusId, status,
      items: { data: [{ price: { id: 'price_monthly' }, current_period_end: Math.floor(w.clock.t / 1000) + 3600 }] },
    });
    for (const [listStatus, directStatus] of [['canceled', 'active'], ['canceled', 'unknown_future_state'], ['active', 'canceled']]) {
      stripe.before = (m, p) => {
        if (m === 'GET' && p === '/v1/subscriptions') return new Response(JSON.stringify({ data: [makeSub(listStatus)], has_more: false }), { status: 200 });
        if (m === 'GET' && p === `/v1/subscriptions/${subId}`) return new Response(JSON.stringify(makeSub(directStatus)), { status: 200 });
        return undefined;
      };
      const conflict = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
      stripe.before = null;
      assert.deepEqual([conflict.status, conflict.json.error], [409, 'billing_active'], `${listStatus}/${directStatus}`);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));
    }

    // 5. No customer_id stored on family_billing: direct read returns active while customer list returns canceled -> 409 billing_active.
    w.db.sqlite.prepare('UPDATE family_billing SET customer_id = NULL, checkout_id = NULL, subscription_id = ? WHERE family_id = ?').run(subId, w.A.familyId);
    stripe.before = (m, p) => {
      if (m === 'GET' && p === `/v1/subscriptions/${subId}`) return new Response(JSON.stringify(makeSub('active')), { status: 200 });
      if (m === 'GET' && p === '/v1/subscriptions') return new Response(JSON.stringify({ data: [makeSub('canceled')], has_more: false }), { status: 200 });
      return undefined;
    };
    const noCus = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    stripe.before = null;
    assert.deepEqual([noCus.status, noCus.json.error], [409, 'billing_active']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));
  } finally { w.cleanup(); }
});

test('DS-I9: advancing clock past billing turn_until during ledger stage rolls back and preserves family', async () => {
  const stripe = new FakeStripe();
  const w = await buildRichWorld({ stripe, includeBilling: true });
  try {
    const realLedger = w.A.parent.env.deletionLedger;
    w.A.parent.env.deletionLedger = {
      ...realLedger,
      stage: async (params) => {
        const staged = await realLedger.stage(params);
        const turnUntil = w.db.sqlite.prepare('SELECT turn_until FROM family_billing WHERE family_id = ?').get(w.A.familyId).turn_until;
        w.clock.t = turnUntil + 1000;
        return staged;
      },
    };
    try {
      const expired = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
      assert.deepEqual([expired.status, expired.json.error], [409, 'billing_state_changed']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));
      const manifest = loadDeletionManifest(w.dataDir).data;
      assert.equal(manifest.entries.some((e) => e.state === 'rolled_back'), true);
      assert.equal(matchesDeletionTombstone(manifest, 'family', w.A.familyId), false);
    } finally {
      w.A.parent.env.deletionLedger = realLedger;
    }
  } finally { w.cleanup(); }
});
