// Who is signed in as a student on this page, and whether this browser has signed out.
//
// Two small records are kept in this browser's storage. Neither is a secret: they hold opaque ids,
// never a name or a sign-in cookie.
//
//   gek_identity_v1    the child signed in here: { family, child, session }. It lets work continue
//                      when the server cannot be reached, and lets other tabs notice a change.
//   gek_signed_out_v1  "signed out here": { session }. Written when "I'm done" is pressed while the
//                      server cannot be reached. The sign-in cookie can only be ended by the server,
//                      so until the server confirms, every page load checks this mark first and
//                      shows the sign-in screen instead of putting the previous child back in.
//
//   gek_signin_v1      a random value that is replaced whenever anyone signs in or out in this
//                      browser: a parent, a child or the operator. It names nobody. A grown-up's page
//                      open in another tab sees it change and stops showing what it had (audit
//                      finding F2-I1): the sign-in cookie is shared by every tab, so a page drawn
//                      for one parent must not stay, or be finished, once another has signed in.
//
// Anyone using this same browser profile can read or remove these by hand; they are a safeguard
// against mix-ups on a shared computer, not secrecy (docs/FAMILY_TRACK.md, "Browser storage").
const IDENTITY_KEY = 'gek_identity_v1';
const MARK_KEY = 'gek_signed_out_v1';
const SIGNIN_KEY = 'gek_signin_v1';
const ID = /^[A-Za-z0-9_-]{8,64}$/;

let current = null;
// Counts every moment after which work begun earlier must not be used: a different child here, a
// sign-out, a new screen. A reply or a half-finished screen from before the latest count is dropped
// (audit finding F1-I1).
let generation = 0;
export const moment = () => generation;
/** Everything begun before now is out of date. */
export function supersede() { generation += 1; }

const read = (key) => {
  try { const raw = localStorage.getItem(key); return raw === null ? null : JSON.parse(raw); } catch { return null; }
};
const valid = (id) => Boolean(id) && typeof id === 'object' && ID.test(id.family ?? '') && ID.test(id.child ?? '');

/** "family.child" for the child this page is showing, or null. */
export const owner = () => (current ? `${current.family}.${current.child}` : null);
export const identity = () => current;

/** Forget who this page was showing, without touching what is stored. Used before asking the server who is signed in. */
export function forgetPageIdentity() { current = null; supersede(); }

/** Set (or clear) who this page is for. Returns false if it could not be recorded in storage. */
export function setIdentity(id) {
  const before = owner();
  current = valid(id) ? { family: id.family, child: id.child, session: typeof id.session === 'string' ? id.session : null } : null;
  if (owner() !== before) supersede();
  try {
    if (current) localStorage.setItem(IDENTITY_KEY, JSON.stringify(current)); else localStorage.removeItem(IDENTITY_KEY);
    return true;
  } catch { return false; }
}
/** The child last signed in on this browser, from storage. Used only when the server cannot be reached. */
export function rememberedIdentity() {
  const id = read(IDENTITY_KEY);
  return valid(id) ? id : null;
}

/**
 * Forget this one sign-in in storage, if it is still the one kept there. A newer one, also of the
 * same child, stays. Returns false if storage refused and it is still kept.
 */
export function forgetRemembered(session) {
  const isKept = () => { const kept = rememberedIdentity(); return kept !== null && (kept.session ?? null) === session; };
  if (isKept()) try { localStorage.removeItem(IDENTITY_KEY); } catch { /* storage refused: the answer says so */ }
  return !isKept();
}

/** The "signed out here" mark, or null. Unreadable storage counts as no mark. */
export function signedOutMark() {
  const mark = read(MARK_KEY);
  return mark && typeof mark === 'object' ? { session: typeof mark.session === 'string' && ID.test(mark.session) ? mark.session : null } : null;
}
/** Record that this browser signed out of `session`. Returns false if the mark could not be written. */
export function markSignedOut(session) {
  try {
    localStorage.setItem(MARK_KEY, JSON.stringify({ session: session ?? null, at: Date.now() }));
    return localStorage.getItem(MARK_KEY) !== null;
  } catch { return false; }
}
export function clearSignedOutMark() { try { localStorage.removeItem(MARK_KEY); } catch { /* nothing to clear */ } }

/** Call `handler` when another tab signs someone in or out on this browser. */
export function onIdentityChange(handler) {
  window.addEventListener('storage', (event) => {
    if (event.key !== IDENTITY_KEY && event.key !== MARK_KEY) return;
    if (event.key === IDENTITY_KEY) {
      const other = rememberedIdentity();
      if ((other ? `${other.family}.${other.child}` : null) === owner()) return;
    }
    handler();
  });
}

// The sign-in value this tab last set itself or has already acted on. A different value in storage
// means another tab signed someone in or out since.
const readSignIn = () => { try { return localStorage.getItem(SIGNIN_KEY); } catch { return null; } };
let seenSignIn = readSignIn();
/**
 * Say, to every other tab, that who is signed in here is changing or has changed. Says nothing about
 * who. Returns the value written, for isLatestChange().
 */
export function announceSignInChange() {
  try { localStorage.setItem(SIGNIN_KEY, crypto.randomUUID()); } catch { /* storage refused: other tabs are not told */ }
  seenSignIn = readSignIn();
  return seenSignIn;
}
/** Is the change announced with this value still the latest one in this browser? */
export const isLatestChange = (value) => readSignIn() === value;
// Written and taken away again at once, so it is never kept: one named sign-in has ended.
const ENDED_KEY = 'gek_signin_ended_v1';
/**
 * Say that this one sign-in has ended. For a sign-out that is over only after someone has signed in
 * since: whoever that is must not be disturbed, but a tab still showing the old sign-in must be told.
 */
export function announceSignInEnded(session) {
  try { localStorage.setItem(ENDED_KEY, session); localStorage.removeItem(ENDED_KEY); } catch { /* storage refused: other tabs are not told */ }
}
/** Call `handler(session)` when another tab says that one sign-in has ended. */
export function onSignInEnded(handler) {
  window.addEventListener('storage', (event) => { if (event.key === ENDED_KEY && event.newValue) handler(event.newValue); });
}
/** True if another tab signed someone in or out and this tab has not yet acted on it. */
export const signInChangedElsewhere = () => readSignIn() !== seenSignIn;
/** This tab has acted on the latest change: what it draws from now on is asked for afresh. */
export function acceptSignIn() { seenSignIn = readSignIn(); }
/** Call `handler` when another tab announces a sign-in or sign-out (or this browser's storage is cleared). */
export function onSignInChange(handler) {
  window.addEventListener('storage', (event) => { if ((event.key === SIGNIN_KEY || event.key === null) && signInChangedElsewhere()) handler(); });
}
