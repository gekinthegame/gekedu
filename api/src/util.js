// Small helpers that work unchanged in Node and in a Cloudflare Worker (Web Crypto only).

const encoder = new TextEncoder();
export const utf8 = (s) => encoder.encode(s);

export function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64url(str) {
  if (typeof str !== 'string' || str.length > 100000 || !/^[A-Za-z0-9_-]*$/.test(str) || str.length % 4 === 1) {
    throw new Error('invalid base64url');
  }
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
/** The bytes of an even-length lower-case hex text. */
export const fromHex = (text) => Uint8Array.from(text.match(/../g) ?? [], (pair) => parseInt(pair, 16));
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
export const randomToken = (n = 32) => b64url(randomBytes(n));

export async function sha256(data) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? utf8(data) : data));
}
export const sha256Hex = async (data) => hex(await sha256(data));

/** Constant-time comparison of two byte arrays. */
export function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}
/** Constant-time comparison of two secrets by their hashes. */
export async function equalSecret(a, b) {
  return equalBytes(await sha256(String(a)), await sha256(String(b)));
}

export function concatBytes(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// 100,000 is the highest PBKDF2 iteration count a Cloudflare Worker accepts.
export const PBKDF2_ITERATIONS = 100000;
export async function pbkdf2Hex(secret, saltB64url, iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', utf8(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64url(saltB64url), iterations }, key, 256,
  );
  return hex(new Uint8Array(bits));
}

// Recovery codes: 25 characters from an alphabet without look-alikes (125 bits).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newRecoveryCode() {
  const bytes = randomBytes(25);
  const chars = [...bytes].map((b) => CODE_ALPHABET[b % 32]);
  return [0, 5, 10, 15, 20].map((i) => chars.slice(i, i + 5).join('')).join('-');
}
export const normalizeRecoveryCode = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
