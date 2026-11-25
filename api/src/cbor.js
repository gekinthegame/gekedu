// Minimal CBOR decoder for WebAuthn structures (RFC 8949 subset).
// Supports unsigned/negative integers, byte strings, text strings, arrays, maps, false/true/null.
// Rejects indefinite lengths, tags, floats, and anything that runs past the input.

const MAX_DEPTH = 8;

export function decodeCbor(bytes, start = 0) {
  if (!(bytes instanceof Uint8Array)) throw new Error('cbor: input must be bytes');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = start;

  const need = (n) => { if (at + n > bytes.length) throw new Error('cbor: truncated'); };
  const readLength = (info) => {
    if (info < 24) return info;
    if (info === 24) { need(1); const v = view.getUint8(at); at += 1; return v; }
    if (info === 25) { need(2); const v = view.getUint16(at); at += 2; return v; }
    if (info === 26) { need(4); const v = view.getUint32(at); at += 4; return v; }
    if (info === 27) {
      need(8);
      const v = view.getBigUint64(at); at += 8;
      if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('cbor: integer too large');
      return Number(v);
    }
    throw new Error('cbor: unsupported length encoding');
  };

  const read = (depth) => {
    if (depth > MAX_DEPTH) throw new Error('cbor: nested too deeply');
    need(1);
    const first = bytes[at]; at += 1;
    const major = first >> 5;
    const info = first & 0x1f;
    if (major === 7) {
      if (info === 20) return false;
      if (info === 21) return true;
      if (info === 22) return null;
      throw new Error('cbor: unsupported simple value');
    }
    const n = readLength(info);
    switch (major) {
      case 0: return n;
      case 1: return -1 - n;
      case 2: { need(n); const v = bytes.slice(at, at + n); at += n; return v; }
      case 3: { need(n); const v = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(at, at + n)); at += n; return v; }
      case 4: { const arr = []; for (let i = 0; i < n; i += 1) arr.push(read(depth + 1)); return arr; }
      case 5: {
        const map = new Map();
        for (let i = 0; i < n; i += 1) {
          const key = read(depth + 1);
          if (typeof key !== 'number' && typeof key !== 'string') throw new Error('cbor: unsupported map key');
          if (map.has(key)) throw new Error('cbor: duplicate map key');
          map.set(key, read(depth + 1));
        }
        return map;
      }
      default: throw new Error('cbor: tags are not supported');
    }
  };

  const value = read(0);
  return { value, offset: at };
}
