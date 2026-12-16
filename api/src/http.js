// HTTP helpers shared by every route.

export class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const MAX_BODY_BYTES = 64 * 1024;

/** Read a JSON object body. An absent body is an empty object. */
export async function readJson(request) {
  const text = await request.text();
  if (text.length === 0) return {};
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'body_too_large');
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, 'json_required');
  let body;
  try { body = JSON.parse(text); } catch { throw new HttpError(400, 'invalid_json'); }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'invalid_json');
  return body;
}

/** The body exactly as it came, for a notice whose signature covers every character. */
export async function readText(request, maxBytes) {
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > maxBytes) throw new HttpError(413, 'body_too_large');
  return new TextDecoder().decode(bytes);
}

export function parseCookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    const name = part.slice(0, eq).trim();
    if (!(name in out)) out[name] = part.slice(eq + 1).trim();
  }
  return out;
}

export function cookie(name, value, { maxAgeSeconds, secure }) {
  const attrs = [`${name}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSeconds}`];
  if (secure) attrs.push('Secure');
  return attrs.join('; ');
}
