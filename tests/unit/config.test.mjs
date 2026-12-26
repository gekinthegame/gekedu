// Configuration validation (check C13) and the low-level decoders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateConfig, ConfigError } from '../../api/src/config.js';
import { decodeCbor } from '../../api/src/cbor.js';
import { derToRawSignature, WebAuthnError } from '../../api/src/webauthn.js';
import { fromB64url, b64url, newRecoveryCode, normalizeRecoveryCode } from '../../api/src/util.js';

const good = { SITE_ORIGINS: 'https://gekedu.com' };
const problems = (raw) => {
  try { validateConfig(raw); } catch (err) { assert.ok(err instanceof ConfigError); return err.problems.join(' | '); }
  return null;
};

test('a valid hosted configuration is accepted with secure cookies', () => {
  const c = validateConfig(good);
  assert.deepEqual([...c.siteOrigins], ['https://gekedu.com']);
  assert.equal(c.rpId, 'gekedu.com');
  assert.equal(c.cookieSecure, true);
  assert.equal(c.schoolTz, 'America/New_York');
  assert.equal(c.parentSessionMs, 8 * 3600 * 1000);
  assert.throws(() => { c.rpId = 'x'; }, TypeError, 'configuration is frozen');
});

test('a local configuration is accepted without secure cookies', () => {
  const c = validateConfig({ ...good, SITE_ORIGINS: 'http://localhost:8080' });
  assert.equal(c.rpId, 'localhost');
  assert.equal(c.cookieSecure, false);
});

test('invalid settings are all reported', () => {
  assert.match(problems({ SIGNUP: 'maybe' }), /SITE_ORIGINS is required[^]*SIGNUP must be/);
  assert.match(problems({ ...good, SITE_ORIGINS: 'http://gekedu.com' }), /must use https/);
  assert.match(problems({ ...good, SITE_ORIGINS: 'https://gekedu.com/' }), /origin only/);
  assert.match(problems({ ...good, SITE_ORIGINS: 'https://gekedu.com/app' }), /origin only/);
  assert.match(problems({ ...good, SITE_ORIGINS: '*' }), /not a URL/);
  assert.match(problems({ ...good, SITE_ORIGINS: 'https://gekedu.com,http://localhost:8080' }), /must not mix/);
  assert.match(problems({ ...good, RP_ID: 'example.com' }), /RP_ID/);
  assert.match(problems({ ...good, RP_ID: 'edu.com' }), /RP_ID/);
  assert.match(problems({ ...good, SIGNUP: 'open' }), /SIGNUP must be "allowed" or "closed"/);
  assert.match(problems({ ...good, SCHOOL_TZ: 'Mars/Olympus' }), /time zone/);
  assert.match(problems({ ...good, PARENT_SESSION_SECONDS: '0' }), /PARENT_SESSION_SECONDS/);
  for (const tooShort of ['0', '1', '9']) assert.match(problems({ ...good, PARENT_IDLE_SECONDS: tooShort }), /PARENT_IDLE_SECONDS/);
  assert.equal(validateConfig({ ...good, PARENT_IDLE_SECONDS: '10' }).parentIdleMs, 10_000);
  assert.match(problems({ ...good, STUDENT_SESSION_SECONDS: 'forever' }), /STUDENT_SESSION_SECONDS/);
  assert.match(problems({ ...good, RECOVERY_SESSION_SECONDS: '99999' }), /RECOVERY_SESSION_SECONDS/);
  assert.equal(problems({ ...good, SITE_ORIGINS: 'https://www.gekedu.com', RP_ID: 'gekedu.com' }), null);
});

test('the apex and www site addresses are accepted together under one RP_ID', () => {
  const both = 'https://gekedu.com,https://www.gekedu.com';
  const c = validateConfig({ SITE_ORIGINS: both });
  assert.deepEqual([...c.siteOrigins], ['https://gekedu.com', 'https://www.gekedu.com']);
  assert.equal(c.rpId, 'gekedu.com', 'RP_ID defaults to the first host, so the apex must be listed first');
  assert.equal(validateConfig({ SITE_ORIGINS: both, RP_ID: 'gekedu.com' }).rpId, 'gekedu.com');
  // With www first and no RP_ID, the default would be www.gekedu.com, which the apex is not under.
  assert.match(problems({ SITE_ORIGINS: 'https://www.gekedu.com,https://gekedu.com' }), /RP_ID "www\.gekedu\.com" must equal or be a parent domain of site host "gekedu\.com"/);
  assert.equal(problems({ SITE_ORIGINS: 'https://www.gekedu.com,https://gekedu.com', RP_ID: 'gekedu.com' }), null);
});

test('two different domains cannot share one deployment', () => {
  // A passkey belongs to one RP_ID, so there is no overlap period for a change of address.
  const oldAndNew = 'https://gekedu.com,https://gekeducation.ninja';
  const refusal = /must equal or be a parent domain of site host/;
  assert.match(problems({ SITE_ORIGINS: oldAndNew }), refusal);
  assert.match(problems({ SITE_ORIGINS: oldAndNew, RP_ID: 'gekedu.com' }), refusal);
  assert.match(problems({ SITE_ORIGINS: oldAndNew, RP_ID: 'gekeducation.ninja' }), refusal);
  assert.match(problems({ SITE_ORIGINS: 'https://gekeducation.ninja,https://gekedu.com' }), refusal);
  // No common parent rescues it: a bare top-level name is not under either host's own domain.
  assert.match(problems({ SITE_ORIGINS: oldAndNew, RP_ID: 'com' }), refusal);
});

test('CBOR decoder rejects truncated, oversized, and unsupported input', () => {
  assert.deepEqual(decodeCbor(new Uint8Array([0x18, 0x2a])).value, 42);
  assert.equal(decodeCbor(new Uint8Array([0x26])).value, -7);
  assert.equal(decodeCbor(new Uint8Array([0xa1, 0x01, 0x02])).value.get(1), 2);
  for (const bytes of [[0x18], [0x42, 0x01], [0xa1, 0x01], [0x5f, 0xff], [0xc0, 0x00], [0xfb, 0, 0, 0, 0, 0, 0, 0, 0], [0xa2, 0x01, 0x02, 0x01, 0x03], [0x9b, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]]) {
    assert.throws(() => decodeCbor(new Uint8Array(bytes)), /cbor/, JSON.stringify(bytes));
  }
  const nested = new Uint8Array(20).fill(0x81);
  assert.throws(() => decodeCbor(nested), /cbor/);
});

test('DER signature conversion rejects malformed signatures', () => {
  const der = new Uint8Array([0x30, 0x06, 0x02, 0x01, 0x05, 0x02, 0x01, 0x07]);
  const raw = derToRawSignature(der);
  assert.equal(raw.length, 64);
  assert.equal(raw[31], 5);
  assert.equal(raw[63], 7);
  for (const bad of [[], [0x30], [0x31, 0x06, 0x02, 0x01, 0x05, 0x02, 0x01, 0x07], [0x30, 0x06, 0x02, 0x01, 0x05, 0x02, 0x01], [0x30, 0x07, 0x02, 0x01, 0x05, 0x02, 0x01, 0x07, 0x00], [0x30, 0x03, 0x02, 0x01, 0x05]]) {
    assert.throws(() => derToRawSignature(new Uint8Array(bad)), WebAuthnError, JSON.stringify(bad));
  }
});

test('base64url and recovery-code helpers', () => {
  assert.deepEqual([...fromB64url(b64url(new Uint8Array([0, 255, 16, 32])))], [0, 255, 16, 32]);
  for (const bad of ['a+b', 'a/b', 'abc=', 'a', 42, null]) assert.throws(() => fromB64url(bad));
  const code = newRecoveryCode();
  assert.match(code, /^([A-HJ-NP-Z2-9]{5}-){4}[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(normalizeRecoveryCode(` ${code.toLowerCase()} `), code.replaceAll('-', ''));
  assert.notEqual(newRecoveryCode(), code);
});
