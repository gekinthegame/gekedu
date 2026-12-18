// A stand-in for Stripe (docs/PAYMENTS.md, section 6): it answers the requests api/src/stripe.js makes,
// in the shape Stripe uses, keeps customers, pages and subscriptions in memory, and can fail or wait
// when a test asks. Nothing leaves this computer.
import { signNotice } from '../../api/src/stripe.js';

export const SETTINGS = {
  SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed', ALLOW_TEST_PACKS: '1',
  BILLING: 'test', STRIPE_SECRET_KEY: 'sk_test_standin', STRIPE_WEBHOOK_SECRET: 'whsec_standin', STRIPE_PRICE: 'price_monthly',
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export class FakeStripe {
  constructor() {
    this.requests = [];
    this.customers = new Map();
    this.pages = new Map();
    this.subscriptions = [];
    this.onceOnly = new Map();
    this.price = { id: 'price_monthly', livemode: false, active: true, unit_amount: 2500, currency: 'usd', recurring: { interval: 'month', interval_count: 1 } };
    this.pageAddress = 'https://checkout.stripe.com/c/pay/';
    /** Set to a function (method, path) => Response | Promise | undefined to fail or delay a request. */
    this.before = null;
    /** How many subscriptions one answer holds at most. */
    this.pageSize = 100;
    this.n = 0;
    this.fetch = this.fetch.bind(this);
  }

  async fetch(url, { method, headers, body }) {
    const { pathname, searchParams, origin } = new URL(url);
    const form = new URLSearchParams(body ?? '');
    const request = { method, path: pathname, headers, fields: Object.fromEntries(body === undefined ? searchParams : form) };
    this.requests.push(request);
    if (origin !== 'https://api.stripe.com') throw new Error(`a request to ${origin}`);
    const instead = await this.before?.(method, pathname);
    if (instead) return instead;
    const once = headers['idempotency-key'];
    if (once && this.onceOnly.has(once)) return json(200, this.onceOnly.get(once));
    const [status, said] = this.answer(request);
    if (once && status === 200) this.onceOnly.set(once, said);
    // The answer is what was true when the question arrived, however late it is delivered.
    const reply = json(status, said);
    await this.after?.(method, pathname);
    return reply;
  }

  answer({ method, path, fields }) {
    const missing = [404, { error: { type: 'invalid_request_error', code: 'resource_missing', message: 'No such thing: someone@example.com' } }];
    if (method === 'GET' && path.startsWith('/v1/prices/')) return path.endsWith(this.price.id) ? [200, this.price] : missing;
    if (method === 'GET' && path === '/v1/subscriptions') {
      const all = this.subscriptions.filter((s) => s.customer === fields.customer && (fields.status === 'all' || s.status !== 'canceled')).reverse();
      const from = fields.starting_after ? all.findIndex((s) => s.id === fields.starting_after) + 1 : 0;
      const until = from + Math.min(Number(fields.limit ?? 10), this.pageSize);
      return [200, { data: structuredClone(all.slice(from, until)), has_more: until < all.length }];
    }
    const subAsked = /^\/v1\/subscriptions\/(\w+)$/.exec(path);
    if (method === 'GET' && subAsked) {
      const sub = this.subscriptions.find((s) => s.id === subAsked[1]);
      return sub ? [200, structuredClone(sub)] : missing;
    }
    const asked = /^\/v1\/checkout\/sessions\/(\w+)$/.exec(path);
    if (method === 'GET' && asked) { const page = this.pages.get(asked[1]); return page ? [200, { ...page, url: page.status === 'open' ? page.url : null }] : missing; }
    if (method !== 'POST') return missing;
    const expire = /^\/v1\/checkout\/sessions\/(\w+)\/expire$/.exec(path);
    if (expire) {
      const page = this.pages.get(expire[1]);
      if (!page) return missing;
      if (page.status !== 'open') return [400, { error: { type: 'invalid_request_error', code: 'checkout_session_not_open' } }];
      page.status = 'expired';
      return [200, { ...page, url: null }];
    }
    this.n += 1;
    if (path === '/v1/customers') {
      const customer = { id: `cus_${this.n}`, metadata: { billing_ref: fields['metadata[billing_ref]'] } };
      this.customers.set(customer.id, customer);
      return [200, customer];
    }
    if (path === '/v1/checkout/sessions') {
      const page = {
        id: `cs_test_${this.n}`, object: 'checkout.session', livemode: false,
        mode: fields.mode ?? 'subscription', status: 'open',
        customer: fields.customer, client_reference_id: fields.client_reference_id ?? null,
        url: `${this.pageAddress}cs_test_${this.n}`,
      };
      this.pages.set(page.id, page);
      return [200, page];
    }
    if (path === '/v1/billing_portal/sessions') return [200, { url: `https://billing.stripe.com/p/session/${this.n}` }];
    return missing;
  }

  /** What happens at Stripe when a parent pays on a page. */
  pay(pageId, at, more = {}) {
    const page = this.pages.get(pageId);
    if (page.status !== 'open') throw new Error('the page is not open');
    page.status = 'complete';
    const subscription = this.subscribe(page.customer, at, more);
    page.subscription = subscription.id;
    return subscription;
  }

  subscribe(customer, at, { status = 'active', days = 30, ...more } = {}) {
    this.n += 1;
    const subscription = {
      id: `sub_${this.n}`, livemode: false, customer, status, created: Math.floor(at / 1000), cancel_at: null, cancel_at_period_end: false, ended_at: null,
      items: { data: [{ price: { id: 'price_monthly' }, current_period_end: Math.floor(at / 1000) + days * 86400 }] }, ...more,
    };
    this.subscriptions.push(subscription);
    return subscription;
  }

  /** A notice as Stripe sends it: the text and its signature. */
  async notice(type, object, at, { id = `evt_${(this.n += 1)}`, livemode = false, secret = SETTINGS.STRIPE_WEBHOOK_SECRET } = {}) {
    const text = JSON.stringify({ id, type, livemode, data: { object } });
    return { text, signature: await signNotice(secret, text, Math.floor(at / 1000)) };
  }
}
