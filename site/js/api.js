// Talks to the private API. The browser sends the sign-in cookies itself; this page never sees them.
import { API_ORIGIN } from '../config.js';
import { owner, moment } from './identity.js';

export class ApiError extends Error {
  constructor(status, code, data = null) {
    super(code);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

/** Work begun before the child, the sign-in, or the screen changed. Its reply is never used. */
export const isSuperseded = (err) => err instanceof ApiError && err.code === 'superseded';
/**
 * Remember this moment. The returned function throws if the child, the sign-in, or the screen has
 * changed since, so that work begun for one child can never finish on another child's screen.
 */
export function checkpoint(began = moment()) {
  return () => { if (began !== moment()) throw new ApiError(409, 'superseded'); };
}

let foreignReply = () => {};
/** Called when a reply turns out to be for a different child than the one this page is showing. */
export const onForeignReply = (handler) => { foreignReply = handler; };

/**
 * @param options.as "family.child": the child a request was prepared for, when that is not simply
 *   the child this page is showing (a queued answer keeps the owner it was written under).
 */
export async function api(method, path, body, { as } = {}) {
  const headers = body === undefined ? {} : { 'content-type': 'application/json' };
  const actor = as ?? owner();
  const stillWanted = checkpoint();
  // A change made from a child's page says which child it was prepared for. The server refuses it,
  // before writing anything, if a different child is signed in by the time it arrives.
  if (method !== 'GET' && path.startsWith('/api/student/') && path !== '/api/student/login' && actor) headers['x-gek-for'] = actor;
  let res;
  try {
    res = await fetch(`${API_ORIGIN}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    stillWanted();
    throw new ApiError(0, 'offline');
  }
  const data = await res.json().catch(() => null);
  // A reply that arrives after the child, the sign-in, or the screen changed is dropped unread,
  // even when it is correctly addressed to the child who asked (audit finding F1-I1).
  stillWanted();
  // Every reply to a signed-in child names that child. One meant for somebody else is never used.
  const replyFor = res.headers.get('x-gek-as');
  if (replyFor && actor && replyFor !== actor) {
    foreignReply();
    throw new ApiError(409, 'wrong_child');
  }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'error', data);
  return data;
}
