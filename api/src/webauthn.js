// WebAuthn (passkey) registration and sign-in verification on Web Crypto.
//
// Policy: user verification is required; attestation statements are not checked (we ask for
// attestation "none" because we only need proof of possession of the key, not of the device model);
// ES256 and RS256 keys are accepted.
import { decodeCbor } from './cbor.js';
import { b64url, fromB64url, sha256, equalBytes, concatBytes, randomToken } from './util.js';

const FLAG_UP = 0x01; // user present
const FLAG_UV = 0x04; // user verified
const FLAG_AT = 0x40; // attested credential data included

export class WebAuthnError extends Error {}
const must = (cond, message) => { if (!cond) throw new WebAuthnError(message); };

export const newChallenge = () => randomToken(32);

export function registrationOptions({ config, challenge, userHandle, existingIds, name = 'Parent' }) {
  return {
    challenge,
    rp: { name: config.rpName, id: config.rpId },
    // The name is a fixed word, never anything personal. It is what the passkey manager shows.
    user: { id: userHandle, name: name.toLowerCase(), displayName: name },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    // Discoverable, so sign-in never has to send a list of credential ids (docs/FAMILY_TRACK.md).
    authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    attestation: 'none',
    excludeCredentials: existingIds.map((id) => ({ type: 'public-key', id })),
    timeout: 120000,
  };
}

export function loginOptions({ config, challenge, credentialIds }) {
  return {
    challenge,
    rpId: config.rpId,
    allowCredentials: credentialIds.map((id) => ({ type: 'public-key', id })),
    userVerification: 'required',
    timeout: 120000,
  };
}

function parseClientData(encoded, { type, challenge, config }) {
  const bytes = fromB64url(encoded);
  let data;
  try { data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { must(false, 'client data is not JSON'); }
  must(data && typeof data === 'object', 'client data is not an object');
  must(data.type === type, 'wrong ceremony type');
  must(typeof data.challenge === 'string' && equalBytes(new TextEncoder().encode(data.challenge), new TextEncoder().encode(challenge)), 'challenge mismatch');
  must(typeof data.origin === 'string' && config.siteOrigins.includes(data.origin), 'origin not allowed');
  must(data.crossOrigin !== true, 'cross-origin ceremony not allowed');
  return bytes;
}

async function parseAuthenticatorData(authData, config) {
  must(authData instanceof Uint8Array && authData.length >= 37, 'authenticator data too short');
  must(equalBytes(authData.subarray(0, 32), await sha256(config.rpId)), 'relying party mismatch');
  const flags = authData[32];
  must((flags & FLAG_UP) !== 0, 'user presence missing');
  must((flags & FLAG_UV) !== 0, 'user verification missing');
  const signCount = new DataView(authData.buffer, authData.byteOffset + 33, 4).getUint32(0);
  return { flags, signCount };
}

function coseToJwk(cose) {
  must(cose instanceof Map, 'public key is not a COSE map');
  const kty = cose.get(1);
  const alg = cose.get(3);
  if (kty === 2 && alg === -7) {
    const x = cose.get(-2);
    const y = cose.get(-3);
    must(cose.get(-1) === 1 && x instanceof Uint8Array && y instanceof Uint8Array && x.length === 32 && y.length === 32, 'unsupported EC key');
    return { alg, jwk: { kty: 'EC', crv: 'P-256', x: b64url(x), y: b64url(y) } };
  }
  if (kty === 3 && alg === -257) {
    const n = cose.get(-1);
    const e = cose.get(-2);
    must(n instanceof Uint8Array && e instanceof Uint8Array && n.length >= 256 && e.length >= 1 && e.length <= 8, 'unsupported RSA key');
    return { alg, jwk: { kty: 'RSA', n: b64url(n), e: b64url(e) } };
  }
  must(false, 'unsupported key algorithm');
  return null;
}

function importKey(alg, jwk) {
  if (alg === -7) return crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  if (alg === -257) return crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  throw new WebAuthnError('unsupported key algorithm');
}

/** Convert an ASN.1 DER ECDSA signature to the fixed-width r||s form Web Crypto expects. */
export function derToRawSignature(der, size = 32) {
  let at = 0;
  const readLen = () => {
    must(at < der.length, 'bad signature');
    let len = der[at]; at += 1;
    if (len & 0x80) {
      const n = len & 0x7f;
      must(n === 1 && at < der.length, 'bad signature');
      len = der[at]; at += 1;
    }
    return len;
  };
  const readInt = () => {
    must(der[at] === 0x02, 'bad signature'); at += 1;
    const len = readLen();
    must(len > 0 && at + len <= der.length, 'bad signature');
    let v = der.subarray(at, at + len); at += len;
    while (v.length > 1 && v[0] === 0) v = v.subarray(1);
    must(v.length <= size, 'bad signature');
    const out = new Uint8Array(size);
    out.set(v, size - v.length);
    return out;
  };
  must(der instanceof Uint8Array && der[at] === 0x30, 'bad signature'); at += 1;
  const total = readLen();
  must(at + total === der.length, 'bad signature');
  const r = readInt();
  const s = readInt();
  must(at === der.length, 'bad signature');
  return concatBytes(r, s);
}

/** Verify a new passkey. Returns what must be stored. Throws WebAuthnError on any problem. */
export async function verifyRegistration({ credential, challenge, config }) {
  try {
    must(credential && typeof credential === 'object' && credential.type === 'public-key', 'not a public-key credential');
    const response = credential.response;
    must(response && typeof response === 'object', 'missing response');
    parseClientData(response.clientDataJSON, { type: 'webauthn.create', challenge, config });
    const attestation = decodeCbor(fromB64url(response.attestationObject));
    const attBytes = fromB64url(response.attestationObject);
    must(attestation.offset === attBytes.length && attestation.value instanceof Map, 'malformed attestation');
    const authData = attestation.value.get('authData');
    const { flags, signCount } = await parseAuthenticatorData(authData, config);
    must((flags & FLAG_AT) !== 0, 'no credential in registration');
    must(authData.length >= 55, 'authenticator data too short');
    const idLength = new DataView(authData.buffer, authData.byteOffset + 53, 2).getUint16(0);
    must(idLength >= 1 && idLength <= 1023 && authData.length > 55 + idLength, 'bad credential id');
    const credentialId = b64url(authData.subarray(55, 55 + idLength));
    must(credential.id === credentialId, 'credential id mismatch');
    const key = decodeCbor(authData, 55 + idLength);
    const { alg, jwk } = coseToJwk(key.value);
    await importKey(alg, jwk); // proves the key is usable before we store it
    return { credentialId, alg, publicJwk: JSON.stringify(jwk), signCount };
  } catch (err) {
    if (err instanceof WebAuthnError) throw err;
    throw new WebAuthnError(`malformed registration: ${err.message}`);
  }
}

/** Verify a sign-in with a stored passkey. Returns the new signature counter. */
export async function verifyAssertion({ credential, challenge, config, passkey }) {
  try {
    must(credential && typeof credential === 'object' && credential.type === 'public-key', 'not a public-key credential');
    must(credential.id === passkey.id, 'credential id mismatch');
    const response = credential.response;
    must(response && typeof response === 'object', 'missing response');
    const clientData = parseClientData(response.clientDataJSON, { type: 'webauthn.get', challenge, config });
    const authData = fromB64url(response.authenticatorData);
    const { signCount } = await parseAuthenticatorData(authData, config);
    const signed = concatBytes(authData, await sha256(clientData));
    const key = await importKey(passkey.alg, JSON.parse(passkey.public_jwk));
    const signature = fromB64url(response.signature);
    const ok = passkey.alg === -7
      ? await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRawSignature(signature), signed)
      : await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, signature, signed);
    must(ok, 'signature invalid');
    // A counter that fails to increase means the key may have been copied. Authenticators that do
    // not keep a counter (synced passkeys) always report zero, which is allowed.
    if (signCount !== 0 || passkey.sign_count !== 0) must(signCount > passkey.sign_count, 'signature counter went backwards');
    return { signCount };
  } catch (err) {
    if (err instanceof WebAuthnError) throw err;
    throw new WebAuthnError(`malformed assertion: ${err.message}`);
  }
}
