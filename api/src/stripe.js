// Speaking with Stripe (docs/PAYMENTS.md): asking it something, and checking that a notice is its own.
// Modelled on the Idle Athlete commerce Worker: plain fetch, form bodies, no library.
import { HttpError } from './http.js';
import { utf8, hex, fromHex, equalBytes } from './util.js';

const API = 'https://api.stripe.com';
/** The version this code is written for. Stripe answers in this version whatever the account's default is. */
export const STRIPE_VERSION = '2025-03-31.basil';
const NOTICE_MAX_AGE_SECONDS = 300;
const TIMEOUT_MS = 10_000;

/** Stripe said no, or did not answer. `declined` is true only if it answered and the request itself was refused. */
export class StripeError extends HttpError {
  constructor(declined, reason) {
    super(502, 'stripe_unavailable');
    this.declined = declined;
    this.reason = reason;
  }
}

function addFields(form, name, value) {
  if (value === undefined || value === null) return;
  if (typeof value !== 'object') { form.append(name, String(value)); return; }
  for (const [key, inner] of Object.entries(value)) addFields(form, name ? `${name}[${key}]` : key, inner);
}
export function formBody(fields) {
  const form = new URLSearchParams();
  addFields(form, '', fields);
  return form;
}

/**
 * Put one request to Stripe. `c.env.stripeFetch` takes the place of fetch in tests.
 * @param {{ fields?: object, once?: string }} [more] `once`: the same word twice does the thing only once
 */
export async function askStripe(c, method, path, { fields, once } = {}) {
  const headers = { authorization: `Bearer ${c.config.billing.secretKey}`, 'stripe-version': STRIPE_VERSION };
  if (once) headers['idempotency-key'] = once;
  const query = method === 'GET' && fields ? `?${formBody(fields)}` : '';
  const request = { method, headers, signal: AbortSignal.timeout(TIMEOUT_MS) };
  if (method !== 'GET') {
    headers['content-type'] = 'application/x-www-form-urlencoded';
    request.body = formBody(fields ?? {}).toString();
  }
  let response;
  let said;
  try {
    response = await (c.env.stripeFetch ?? fetch)(`${API}${path}${query}`, request);
    said = await response.json();
  } catch {
    throw new StripeError(false, 'no answer');
  }
  if (response.ok) return said;
  // Stripe's own sentence can hold what a customer typed, so only its short code is kept.
  const reason = `${response.status} ${String(said?.error?.code ?? said?.error?.type ?? 'error').slice(0, 60)}`;
  c.env.log?.(`Stripe refused ${method} ${path.replace(/\/[a-z]+_[A-Za-z0-9_]+/g, '/…')}: ${reason}`);
  throw new StripeError(response.status >= 400 && response.status < 500 && response.status !== 429, reason);
}

async function signatureOf(secret, text) {
  const key = await crypto.subtle.importKey('raw', utf8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, utf8(text)));
}
/** The header Stripe would send with this text. Used by the tests and by the stand-in for Stripe. */
export const signNotice = async (secret, text, atSeconds) => `t=${atSeconds},v1=${hex(await signatureOf(secret, `${atSeconds}.${text}`))}`;

/** Is this text a notice from Stripe, signed lately? Returns the notice, or refuses. Several signatures may be given; one must match. */
export async function readNotice({ text, header, secret, now }) {
  const refuse = () => { throw new HttpError(400, 'notice_refused'); };
  const parts = String(header ?? '').split(',').map((part) => part.trim().split('='));
  const at = parts.find(([name]) => name === 't')?.[1] ?? '';
  if (!/^\d{1,12}$/.test(at) || Math.abs(now / 1000 - Number(at)) > NOTICE_MAX_AGE_SECONDS) refuse();
  const expected = await signatureOf(secret, `${at}.${text}`);
  const given = parts.filter(([name, value]) => name === 'v1' && /^[0-9a-f]{64}$/.test(value ?? ''));
  if (!given.some(([, value]) => equalBytes(fromHex(value), expected))) refuse();
  let notice = null;
  try { notice = JSON.parse(text); } catch { refuse(); }
  if (typeof notice?.id !== 'string' || typeof notice.type !== 'string') refuse();
  return notice;
}
