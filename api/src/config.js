// Configuration validation. The same function validates local settings and hosted Worker variables.
// It reports every problem at once and never returns a partly valid configuration.

export class ConfigError extends Error {
  constructor(problems) {
    super(`Invalid configuration:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.problems = problems;
  }
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

function seconds(raw, name, fallback, problems, { min = 1, max = 86400 } = {}) {
  if (raw === undefined || raw === '') return fallback * 1000;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    problems.push(`${name} must be a whole number of seconds from ${min} to ${max} (got "${raw}")`);
    return fallback * 1000;
  }
  return n * 1000;
}

/**
 * Payments (docs/PAYMENTS.md): off, or with Stripe's test mode. There is no live setting. A message
 * about a key never shows the key.
 */
function billingFrom(raw, problems) {
  const mode = String(raw.BILLING ?? 'off').trim().toLowerCase();
  if (mode === 'off' || mode === '') return null;
  if (mode !== 'test') { problems.push('BILLING must be "off" or "test"'); return null; }
  const need = (name, shape, what) => {
    const value = String(raw[name] ?? '').trim();
    if (!shape.test(value)) problems.push(`${name} must be ${what}`);
    return value;
  };
  const billing = {
    secretKey: need('STRIPE_SECRET_KEY', /^(sk|rk)_test_[A-Za-z0-9]+$/, 'a Stripe test key (it begins with sk_test_ or rk_test_); a live key is refused'),
    webhookSecret: need('STRIPE_WEBHOOK_SECRET', /^whsec_[A-Za-z0-9+/=]+$/, 'the signing secret of the Stripe webhook (it begins with whsec_)'),
    price: need('STRIPE_PRICE', /^price_[A-Za-z0-9]+$/, 'the id of the monthly Stripe price (it begins with price_)'),
  };
  return Object.freeze(billing);
}

/**
 * @param {Record<string, string|undefined>} raw
 * @returns validated, frozen configuration
 */
export function validateConfig(raw) {
  const problems = [];

  const siteOrigins = [];
  const hosts = [];
  const list = String(raw.SITE_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.length === 0) problems.push('SITE_ORIGINS is required (comma-separated list of exact site origins, for example https://gekedu.com)');
  for (const item of list) {
    let url;
    try { url = new URL(item); } catch { problems.push(`SITE_ORIGINS entry "${item}" is not a URL`); continue; }
    if (url.origin !== item) { problems.push(`SITE_ORIGINS entry "${item}" must be an origin only, with no path or trailing slash (expected "${url.origin}")`); continue; }
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname))) {
      problems.push(`SITE_ORIGINS entry "${item}" must use https (http is allowed only for localhost)`);
      continue;
    }
    siteOrigins.push(url.origin);
    hosts.push(url.hostname);
  }
  const secure = siteOrigins.length > 0 && siteOrigins.every((o) => o.startsWith('https:'));
  if (siteOrigins.some((o) => o.startsWith('https:')) && !secure) {
    problems.push('SITE_ORIGINS must not mix https origins with http://localhost origins');
  }

  const rpId = String(raw.RP_ID ?? hosts[0] ?? '').trim().toLowerCase();
  if (hosts.length) {
    if (!/^[a-z0-9.-]+$/.test(rpId)) problems.push(`RP_ID "${rpId}" is not a host name`);
    for (const host of hosts) {
      if (host !== rpId && !host.endsWith(`.${rpId}`)) {
        problems.push(`RP_ID "${rpId}" must equal or be a parent domain of site host "${host}"; passkeys would not work`);
      }
    }
  }

  // Whether this deployment allows families to sign up at all. Closed unless deliberately allowed:
  // the local server allows it; a hosted deployment allows it only as a release step (family slice
  // F4). The operator's own switch must be on as well (docs/FAMILY_TRACK.md, "Sign-up").
  const signup = String(raw.SIGNUP ?? 'closed').trim().toLowerCase();
  if (!['allowed', 'closed'].includes(signup)) problems.push(`SIGNUP must be "allowed" or "closed" (got "${raw.SIGNUP}")`);

  const schoolTz = String(raw.SCHOOL_TZ ?? 'America/New_York');
  try { new Intl.DateTimeFormat('en-US', { timeZone: schoolTz }); } catch { problems.push(`SCHOOL_TZ "${schoolTz}" is not a known time zone`); }

  const parentSessionMs = seconds(raw.PARENT_SESSION_SECONDS, 'PARENT_SESSION_SECONDS', 8 * 3600, problems);
  // A parent, and the operator, is signed out after this long without use, within the limit above (docs/PARENT_IDLE_SIGN_OUT.md).
  // The warning takes the last minute, or half of a short time. Below 10 seconds nobody could answer it.
  const parentIdleMs = seconds(raw.PARENT_IDLE_SECONDS, 'PARENT_IDLE_SECONDS', 15 * 60, problems);
  if (parentIdleMs < 10_000) problems.push('PARENT_IDLE_SECONDS must be at least 10, so that the warning can be answered');
  const studentSessionMs = seconds(raw.STUDENT_SESSION_SECONDS, 'STUDENT_SESSION_SECONDS', 12 * 3600, problems);
  const recoverySessionMs = seconds(raw.RECOVERY_SESSION_SECONDS, 'RECOVERY_SESSION_SECONDS', 15 * 60, problems, { max: 3600 });

  // Packs with no theme exist only for Phase 2a testing. They are off unless explicitly allowed.
  const rawTest = String(raw.ALLOW_TEST_PACKS ?? '').trim().toLowerCase();
  if (!['', '0', '1', 'true', 'false'].includes(rawTest)) problems.push(`ALLOW_TEST_PACKS must be 1 or 0 (got "${raw.ALLOW_TEST_PACKS}")`);
  const allowTestPacks = rawTest === '1' || rawTest === 'true';

  const billing = billingFrom(raw, problems);

  // The public half of the key that voice packs are signed with (Lesson Format 2). Without it no
  // voice pack is taken in, and stories are read from their captions.
  const storyPackKey = String(raw.STORY_PACK_KEY ?? '').trim();
  if (storyPackKey !== '' && !/^[A-Za-z0-9_-]{43}$/.test(storyPackKey)) problems.push('STORY_PACK_KEY must be an Ed25519 public key: 32 bytes in base64url, with no padding');

  if (problems.length) throw new ConfigError(problems);
  return Object.freeze({
    siteOrigins: Object.freeze(siteOrigins),
    rpId,
    rpName: 'GEK Education',
    signup,
    schoolTz,
    parentSessionMs,
    parentIdleMs,
    studentSessionMs,
    recoverySessionMs,
    cookieSecure: secure,
    allowTestPacks,
    billing,
    storyPackKey: storyPackKey === '' ? null : storyPackKey,
  });
}
