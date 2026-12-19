// Talks to the private API. The browser sends the sign-in cookies itself; this page never sees them.
import { API_ORIGIN } from '../config.js';
import { owner, moment, announceSignInChange, isLatestChange, announceSignInEnded, signInChangedElsewhere } from './identity.js';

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

let foreignReply = null;
/** Called when a reply turns out to be for a different child than the one this page is showing. */
export const onForeignReply = (handler) => { foreignReply = handler; };

// Requests that change who is signed in in this browser. Every tab shares the sign-in cookies, so
// each of these is announced to the other tabs, before it is sent and again when it is over.
const SIGN_IN_CHANGES = new Set([
  '/api/logout', '/api/student/login',
  '/api/signup/finish', '/api/parent/login/finish', '/api/parent/recover', '/api/parent/passkeys/finish', '/api/home-link/finish',
  '/api/parent/family/delete/finish',
  '/api/operator/setup/finish', '/api/operator/login/finish', '/api/operator/recover', '/api/operator/passkeys/finish',
]);
const forGrownUp = (path) => path.startsWith('/api/parent/') || path.startsWith('/api/operator/');
let signInMoved = null;
/** Called when a grown-up's reply arrives after the sign-in changed in another tab. The reply is not used. */
export const onSignInMoved = (handler) => { signInMoved = handler; };

/**
 * @param options.as "family.child": the child a request was prepared for, when that is not simply
 *   the child this page is showing (a queued answer keeps the owner it was written under).
 * @param options.anyScreen the reply is wanted whatever screen is showing when it comes: it is about
 *   the sign-in, not about a screen.
 * @param options.onlyThat a child's sign-out that names its sign-in. It can end no other, so only the
 *   pages that still show that one are told (finding CD-4R4): it may be sent long after the tap, and
 *   again at every start, while a grown-up is at work in another tab.
 */
export async function api(method, path, body, { as, anyScreen = false, onlyThat = false } = {}) {
  const headers = body === undefined ? {} : { 'content-type': 'application/json' };
  const actor = as ?? owner();
  const stillWanted = checkpoint();
  // A change made from a child's page says which child it was prepared for. The server refuses it,
  // before writing anything, if a different child is signed in by the time it arrives.
  if (method !== 'GET' && path.startsWith('/api/student/') && path !== '/api/student/login' && actor) headers['x-gek-for'] = actor;
  const changesSignIn = method === 'POST' && SIGN_IN_CHANGES.has(path);
  const announced = changesSignIn && !onlyThat ? announceSignInChange() : null;
  // A parent's or the operator's reply is used only if no other tab signed anyone in or out
  // meanwhile: it was made for whoever was signed in when it was asked for (F2-I1). The other
  // tab's announcement normally clears this page first; this is the check at the moment of use.
  const sameSignIn = () => {
    if (!forGrownUp(path) || !signInChangedElsewhere()) return;
    signInMoved?.();
    throw new ApiError(409, 'superseded');
  };
  let res = null;
  let data = null;
  try {
    res = await fetch(`${API_ORIGIN}${path}`, {
      method,
      credentials: 'include',
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    data = await res.json().catch(() => null);
  } catch {
    res = null;
  }
  try {
    // A reply that arrives after the child, the sign-in, or the screen changed is dropped unread,
    // even when it is correctly addressed to the child who asked (audit finding F1-I1).
    if (!anyScreen) stillWanted();
    sameSignIn();
  } finally {
    // Whether or not a reply came back, the server may have acted: tell the other tabs again. A
    // sign-out that names its sign-in can have ended only that one; if someone signed in since, only
    // the tabs that still show the old one are told.
    if (changesSignIn) {
      if (path === '/api/logout' && body?.session && (onlyThat || !isLatestChange(announced))) announceSignInEnded(body.session);
      else announceSignInChange();
    }
  }
  if (!res) throw new ApiError(0, 'offline');
  // Every reply to a signed-in child names that child. One meant for somebody else is never used.
  const replyFor = res.headers.get('x-gek-as');
  if (replyFor && actor && replyFor !== actor) {
    foreignReply?.();
    throw new ApiError(409, 'wrong_child');
  }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'error', data);
  return data;
}

function dispositionFilename(header, fallback) {
  if (typeof header !== 'string') return fallback;
  const match = /filename="([^"]+)"/.exec(header);
  if (!match || !match[1]) return fallback;
  const safe = match[1].replace(/[/\\]/g, '_');
  return safe.length > 0 ? safe : fallback;
}

/** Fetch an attachment download (export JSON) while enforcing all cross-tab and superseding checks. */
export async function apiBlob(path, fallbackName = 'gek-family-export.json') {
  const stillWanted = checkpoint();
  const checkFresh = () => {
    stillWanted();
    if (forGrownUp(path) && signInChangedElsewhere()) {
      signInMoved?.();
      throw new ApiError(409, 'superseded');
    }
  };
  let res = null;
  try {
    res = await fetch(`${API_ORIGIN}${path}`, { method: 'GET', credentials: 'include' });
  } catch { res = null; }
  checkFresh();
  if (!res) throw new ApiError(0, 'offline');
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    checkFresh();
    throw new ApiError(res.status, data?.error ?? 'error', data);
  }
  const blob = await res.blob();
  checkFresh();
  return { blob, filename: dispositionFilename(res.headers.get('content-disposition'), fallbackName) };
}
