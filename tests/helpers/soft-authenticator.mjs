// A software passkey authenticator for HTTP tests. It builds the same structures a real
// authenticator does, using Node's crypto and its own CBOR encoder, so the server's verification is
// exercised by an independent implementation. Real browser behaviour is covered by the Chrome test.
import { webcrypto, createHash, randomBytes } from 'node:crypto';

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const sha256 = (data) => createHash('sha256').update(data).digest();

function cborHead(major, n) {
  if (n < 24) return Buffer.from([(major << 5) | n]);
  if (n < 256) return Buffer.from([(major << 5) | 24, n]);
  const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(n, 1); return b;
}
function cbor(value) {
  if (typeof value === 'number') return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
  if (typeof value === 'string') { const b = Buffer.from(value, 'utf8'); return Buffer.concat([cborHead(3, b.length), b]); }
  if (Buffer.isBuffer(value)) return Buffer.concat([cborHead(2, value.length), value]);
  if (value instanceof Map) return Buffer.concat([cborHead(5, value.size), ...[...value].flatMap(([k, v]) => [cbor(k), cbor(v)])]);
  throw new Error('unsupported cbor value');
}
function rawToDer(raw) {
  const int = (bytes) => {
    let v = Buffer.from(bytes);
    while (v.length > 1 && v[0] === 0 && !(v[1] & 0x80)) v = v.subarray(1);
    if (v[0] & 0x80) v = Buffer.concat([Buffer.from([0]), v]);
    return Buffer.concat([Buffer.from([0x02, v.length]), v]);
  };
  const body = Buffer.concat([int(raw.subarray(0, 32)), int(raw.subarray(32))]);
  return Buffer.concat([Buffer.from([0x30, body.length]), body]);
}

export class SoftAuthenticator {
  /** discoverable: false imitates an older passkey that can only be used when the site names it. */
  constructor({ discoverable = true } = {}) { this.credentials = new Map(); this.discoverable = discoverable; }

  /** navigator.credentials.create() for the given options, as the JSON the site would send. */
  async create(options, origin, tamper = {}) {
    const keys = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await webcrypto.subtle.exportKey('jwk', keys.publicKey);
    const id = randomBytes(32);
    const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, 'base64url')], [-3, Buffer.from(jwk.y, 'base64url')]]);
    const idLength = Buffer.alloc(2); idLength.writeUInt16BE(id.length);
    const authData = Buffer.concat([
      sha256(tamper.rpId ?? options.rp.id), Buffer.from([tamper.flags ?? 0x45]), Buffer.alloc(4), Buffer.alloc(16), idLength, id, cbor(cose),
    ]);
    const clientDataJSON = Buffer.from(JSON.stringify({
      type: tamper.type ?? 'webauthn.create', challenge: tamper.challenge ?? options.challenge, origin: tamper.origin ?? origin, crossOrigin: false,
    }));
    const attestationObject = cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData]]));
    this.credentials.set(b64url(id), { privateKey: keys.privateKey, counter: 0, rpId: options.rp.id, userHandle: options.user.id, discoverable: this.discoverable, publicJwk: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y } });
    return {
      id: b64url(id), rawId: b64url(id), type: 'public-key',
      response: { clientDataJSON: b64url(clientDataJSON), attestationObject: b64url(attestationObject) },
    };
  }

  /** navigator.credentials.get() for the given options. */
  async get(options, origin, tamper = {}) {
    const named = (options.allowCredentials ?? []).map((c) => c.id);
    // With no list, only a discoverable passkey can answer; `tamper.pick` chooses among several.
    const usable = named.length
      ? named.filter((id) => this.credentials.has(id))
      : [...this.credentials].filter(([, cred]) => cred.discoverable).map(([id]) => id);
    const chosen = tamper.pick ?? usable[0];
    const id = tamper.credentialId ?? chosen;
    const cred = this.credentials.get(chosen);
    if (!cred) throw new Error('authenticator has no credential');
    // A discoverable passkey says whose it is; an older one named by the site may say nothing.
    const userHandle = tamper.userHandle !== undefined ? tamper.userHandle : (cred.discoverable ? cred.userHandle : null);
    if (tamper.counter === undefined) cred.counter += 1;
    const counter = Buffer.alloc(4); counter.writeUInt32BE(tamper.counter ?? cred.counter);
    const authenticatorData = Buffer.concat([sha256(tamper.rpId ?? options.rpId), Buffer.from([tamper.flags ?? 0x05]), counter]);
    const clientDataJSON = Buffer.from(JSON.stringify({
      type: tamper.type ?? 'webauthn.get', challenge: tamper.challenge ?? options.challenge, origin: tamper.origin ?? origin, crossOrigin: false,
    }));
    const signed = Buffer.concat([authenticatorData, sha256(clientDataJSON)]);
    const raw = Buffer.from(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cred.privateKey, signed));
    const signature = rawToDer(raw);
    if (tamper.signature) signature[signature.length - 1] ^= 0x01;
    return {
      id, rawId: id, type: 'public-key',
      response: { clientDataJSON: b64url(clientDataJSON), authenticatorData: b64url(authenticatorData), signature: b64url(signature), userHandle },
    };
  }
}
