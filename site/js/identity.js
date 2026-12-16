// Who is signed in as a student on this page, and whether this browser has signed out.
//
// Two small records are kept in this browser's storage. Neither is a secret: they hold opaque ids,
// never a name or a sign-in cookie.
//
//   gek_identity_v1    the child signed in here: { family, child, session }. It lets work continue
//                      when the server cannot be reached, and lets other tabs notice a change.
//   gek_signed_out_v1  "signed out here": { session }. Written when "I'm done" is pressed and kept
//                      until the server has ended that sign-in. The sign-in cookie can only be ended by the server,
//                      so until the server confirms, every page load checks this mark first and
//                      shows the sign-in screen instead of putting the previous child back in.
//                      It normally stands in gek_identity_v1 instead, as { left: session }, which
//                      needs no room of its own; this key is used only if that was refused.
//                      If the sign-in has no name here, the note says whose it was (`of`: "family.child");
//                      once the server has named it, a note with the name stands beside that one.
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

/** Set who this page is for. Returns false if it could not be recorded in storage. */
export function setIdentity(id) {
  const before = owner();
  current = { family: id.family, child: id.child, session: typeof id.session === 'string' ? id.session : null };
  if (owner() !== before) supersede();
  return tried(() => localStorage.setItem(IDENTITY_KEY, JSON.stringify(current)));
}

// "I'm done" was pressed here, or someone signed in in another window, and nobody has signed in here
// or pressed "Continue" since: whoever is signed in by now is not shown before "Continue". It holds
// from the tap on, whatever happens to the sign-out or to this page's address after it.
let asks = false;
export const mustAsk = () => asks;
export const askBeforeOpening = (yes) => { asks = yes; };
// The sign-ins this page has ended or found ended. Whatever storage still holds of them, nobody goes on with one here.
const ended = new Set();
const stored = () => { const id = read(IDENTITY_KEY); return valid(id) ? id : null; };
const isStored = (session) => { const id = stored(); return id !== null && (id.session ?? null) === session; };
const tried = (change) => { try { change(); return true; } catch { return false; } };
/** The child last signed in on this browser, from storage. Used only when the server cannot be reached. */
export function rememberedIdentity() {
  const id = stored();
  return id && !isOver(id.session ?? null) ? id : null;
}

/**
 * Forget this one sign-in: on this page for good, and in storage if it is still the one kept there.
 * A newer one, also of the same child, stays. Returns false if storage refused and still holds it.
 */
export function forgetRemembered(session) {
  ended.add(session);
  if (isStored(session)) tried(() => localStorage.removeItem(IDENTITY_KEY));
  return !isStored(session);
}

/**
 * The server says that nobody is signed in. What is still kept of a sign-in is closed by a note beside
 * it and taken away at a later start: this answer, and what this window reads of storage, can both be
 * older than a sign-in made in another window, and that one must not be lost.
 */
export function closeRemembered() {
  const id = stored();
  if (id === null) return;
  const session = id.session ?? null;
  ended.add(session);
  if (read(MARK_KEY) === null && tried(() => localStorage.setItem(MARK_KEY, JSON.stringify({ session, ...whose(session, `${id.family}.${id.child}`) })))) return;
  forgetRemembered(session);
}

// Where "signed out here" may be noted, the newest first. `names` says which sign-in the note is
// about, or null if there is none there. Unreadable storage counts as no note.
const named = (session, note) => ({ session: typeof session === 'string' && ID.test(session) ? session : null, of: typeof note.of === 'string' ? note.of : null, found: note.found === true });
// What a note adds when the sign-in has no name here: the child it was, so that no other child's is ended for it.
const whose = (session, child) => (session === null && child !== null ? { of: child } : {});
const inWindow = () => { try { return JSON.parse(sessionStorage.getItem(MARK_KEY)); } catch { return null; } };
const isObject = (note) => note !== null && typeof note === 'object';
// The name that was found for a sign-in noted without one, as this page knows it: also when storage refuses to keep it.
let foundHere = null;
const NOTES = [
  // In the place of the remembered child: shorter than what stood there, so it also fits when storage is full.
  { inPlace: true, whole: true, names: () => { const note = read(IDENTITY_KEY); return isObject(note) && Object.hasOwn(note, 'left') ? named(note.left, note) : null; }, remove: () => localStorage.removeItem(IDENTITY_KEY) },
  { whole: true, names: () => { const note = read(MARK_KEY); return isObject(note) ? named(note.session, note) : null; }, remove: () => localStorage.removeItem(MARK_KEY) },
  // Only for this window, and only when this browser's shared storage refuses both.
  { whole: false, names: () => { const note = inWindow(); return isObject(note) ? named(note.session, note) : null; }, remove: () => sessionStorage.removeItem(MARK_KEY) },
  { whole: false, names: () => (foundHere === null ? null : { session: foundHere, of: null, found: true }), remove: () => { foundHere = null; } },
];
// A note with a name that was found is about the sign-in without a name as well: it is the same one.
const namesOf = (note) => { const names = note.names(); return names === null ? [] : names.found ? [names.session, null] : [names.session]; };
// "Signed out here" as other windows wrote it while this page was open. The note itself can be gone by the time it matters.
const told = new Set();
window.addEventListener('storage', (event) => {
  if (event.key !== IDENTITY_KEY && event.key !== MARK_KEY) return;
  let note = null;
  try { note = JSON.parse(event.newValue); } catch { /* unreadable: no note */ }
  const session = isObject(note) ? (event.key === IDENTITY_KEY ? note.left : note.session) : null;
  if (typeof session === 'string') told.add(session);
});
const over = () => new Set([...ended, ...told, ...NOTES.flatMap(namesOf)]);
/** Did someone sign out of this sign-in on this browser, as far as this page can know? Then no late answer may open it again. */
export const isOver = (session) => over().has(session);
/**
 * Remember which sign-ins are over or kept here now. The returned function says whether any other has
 * been signed out of since: then an answer asked for before that is too old to open a child's page.
 */
export function signOutsFromNow() {
  const known = over();
  const id = stored();
  if (id !== null) known.add(id.session ?? null);
  return () => [...over()].some((session) => !known.has(session));
}
// Sign-ins the server has ended for this page: their notes ask for nothing more here.
const settled = new Set();
const allNames = () => NOTES.map((note) => note.names()).filter((names) => names !== null);
/**
 * The sign-ins that "signed out here" is noted of and that the server has not ended for this page yet.
 * A note without a name asks for nothing more once the name was found.
 */
export function signedOutSessions() {
  const isFound = allNames().some((names) => names.found);
  return [...new Set(NOTES.flatMap(namesOf))].filter((session) => !settled.has(session) && !(session === null && isFound));
}
/** May a note without a name be about this child ("family.child")? One that does not say whose it is may be about any. */
export const mayBeUnnamed = (child) => allNames().some((names) => names.session === null && (names.of === null || names.of === child));
export function clearSignedOutMark() { for (const note of NOTES) if (note.names()) tried(note.remove); }

/** Record that this browser signed out of `session`, before anything is waited for. Returns false if it could be noted nowhere. */
export function noteSignOut(session) {
  const more = whose(session, owner());
  if (isStored(session) && tried(() => localStorage.setItem(IDENTITY_KEY, JSON.stringify({ left: session, ...more })))) return true;
  return noteBeside({ session, ...more });
}
function noteBeside(note) {
  const text = JSON.stringify({ ...note, at: Date.now() });
  return tried(() => localStorage.setItem(MARK_KEY, text)) || tried(() => sessionStorage.setItem(MARK_KEY, text));
}
/**
 * The server has named the sign-in that was noted without a name. From now on only that one is ended,
 * whoever signs in next, also after a reload (finding CD-4R5). The note without a name is not written
 * over: in its place a newer sign-in may stand that this window does not see yet.
 */
export function noteFoundName(session) { foundHere = session; noteBeside({ session, found: true }); }
/**
 * The sign-in is over on the server. Its notes go, unless this browser cannot forget it: then they
 * keep it closed. The note in the place of the remembered child is only no longer heeded here: windows
 * see each other's storage a little late, and taking it away could take a newer sign-in that stands
 * there by now. The next sign-in is written over it. A note that names no sign-in does go: telling the
 * server again at every start would end whatever sign-in there is by then.
 */
export function settleSignOut(session) {
  const wasFound = allNames().some((names) => names.session === session && names.found);
  const both = wasFound ? [session, null] : [session];
  if (both.map(forgetRemembered).includes(false)) return;
  for (const one of both) {
    settled.add(one);
    for (const note of NOTES) { const names = note.names(); if ((!note.inPlace || one === null) && names !== null && names.session === one) tried(note.remove); }
  }
}
/** True if a child signed out here, but another window could still go on with that lesson while there is no server. */
export function isLeftOpen() {
  const id = stored();
  if (id === null) return false;
  const isAbout = (note) => namesOf(note).includes(id.session ?? null);
  return (ended.has(id.session ?? null) || NOTES.some(isAbout)) && !NOTES.some((note) => note.whole && isAbout(note));
}

/** Call `handler` when another tab signs someone in or out on this browser. */
export function onIdentityChange(handler) {
  window.addEventListener('storage', (event) => {
    if (event.key !== IDENTITY_KEY && event.key !== MARK_KEY) return;
    if (event.key === MARK_KEY) {
      // A note about a sign-in this page does not show changes nothing here.
      let about = null;
      try { about = JSON.parse(event.newValue ?? event.oldValue)?.session ?? null; } catch { /* unreadable: heeded */ }
      if (about !== null && about !== (current?.session ?? null)) return;
    }
    if (event.key === IDENTITY_KEY) {
      const other = rememberedIdentity();
      // The same child again is nothing new, except on a page that child is leaving or has left.
      if ((other ? `${other.family}.${other.child}` : null) === owner() && !(other && asks)) return;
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
