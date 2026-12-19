// Sign-in, sign-up, recovery, the parent dashboard, and the operator's page. The lesson itself is in
// lesson.js and the parent's lesson studio is in studio.js.
import { api, ApiError, onForeignReply, onSignInMoved, isSuperseded, checkpoint } from './api.js';
import { h, show, someoneElseScreen, explain, act } from './ui.js';
import { studentHome, childIsLeaving } from './lesson.js';
import { dashboard, forgetShownChild } from './parent-home.js';
import { addDeviceForm } from './home-link.js';
import { operatorView } from './operator-view.js';
import { now, watch, stopWatching, putAway, onIdleEnd, wasCleared, isShownElsewhere, onReopened, watchedSession, watchedWho, endSignIn } from './idle.js';
import { createPasskey, usePasskey, passkeysSupported } from './passkey.js';
import { setIdentity, moment, mustAsk, askBeforeOpening, closeRemembered, forgetPageIdentity, rememberedIdentity, forgetRemembered, settleSignOut, noteFoundName, signedOutSessions, mayBeUnnamed, isOver, signOutsFromNow, clearSignedOutMark, onIdentityChange, supersede, onSignInChange, onSignInEnded, acceptSignIn } from './identity.js';
import { reconcileRoster } from './storage-purge.js';

// student
const grownUps = () => h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'Grown-ups'));

/** Shown while this browser has signed out but the server has not yet been told. No lesson is shown. */
function signedOutScreen() {
  show(h('div', { class: 'student' },
    h('h1', { id: 'signed-out-title' }, 'You are signed out'),
    h('p', { id: 'signed-out-text' }, 'The server cannot be reached right now. When it can, you can sign in again.'),
    h('p', {}, h('button', { class: 'plain', id: 'retry-online', onclick: () => render() }, 'Try again')),
    grownUps(),
  ));
}

/**
 * Someone signed in or out in another tab while this tab showed a parent's or the operator's page.
 * The page is cleared at once, without waiting for the server; "Continue" asks who is signed in now.
 */
function signInChangedScreen() {
  show(
    h('h1', { id: 'signin-changed-title' }, 'The sign-in on this computer changed'),
    h('div', { class: 'card' },
      h('p', { id: 'signin-changed-text' }, 'Someone signed in or out in another window, so this page was cleared. Nothing was changed by clearing it.'),
      h('button', { id: 'signin-changed-continue', onclick: () => render() }, 'Continue')),
  );
}

/**
 * The parent or the operator (`who`) did not use this page for too long, or the longest time of a sign-in is over. It says
 * what this page did. The server ends the sign-in by its own clock, which this page cannot vouch for.
 */
function idleEndedScreen({ who, codeWasMade }) {
  // Also from the sign-up page: the family exists by now, so the way on is to sign in, not to make another.
  const signInAgain = () => { history.replaceState(history.state, '', `#/${who}`); return render(); };
  show(
    h('h1', { id: 'idle-ended-title', tabindex: '-1' }, 'This page was closed'),
    h('div', { class: 'card' },
      h('p', { id: 'idle-ended-text' }, 'It was not used for a while, or the sign-in had reached its longest time, so everything on it was cleared. Anything not yet sent was not kept.'),
      codeWasMade ? h('p', { id: 'idle-ended-code' }, 'A new recovery code was being made or shown. If you wrote it down, it works. If you did not, sign in and choose “Replace recovery code”.') : null,
      h('button', { id: 'idle-ended-signin', onclick: signInAgain }, 'Sign in again')),
  );
  document.getElementById('idle-ended-title').focus();
}

/**
 * The pictures were tapped and the server has not answered yet: { began, moved }. Another window can
 * learn of this sign-in and store it before this page does, so a change is only noted here (`moved`)
 * until the answer says whether it was this very sign-in.
 */
let signingIn = null;
async function picturesScreen(child, { pictures, count }, many) {
  const chosen = [];
  const error = h('p', { class: 'error', id: 'picture-error', role: 'alert' });
  const slots = h('div', { class: 'chosen', id: 'chosen', 'aria-label': 'Pictures you picked' });
  const grid = h('div', { class: 'pictures' });
  const drawSlots = () => {
    slots.replaceChildren(...Array.from({ length: count }, (_, i) => {
      const picture = pictures.find((p) => p.id === chosen[i]);
      return h('span', { class: picture ? 'filled' : '' }, picture ? picture.glyph : '');
    }));
  };
  const setBusy = (busy) => { for (const b of grid.querySelectorAll('button')) b.disabled = busy; };
  const submit = async () => {
    setBusy(true);
    const mine = { began: moment(), moved: false, signedOutSince: signOutsFromNow() };
    signingIn = mine;
    try {
      const done = await api('POST', '/api/student/login', { childId: child.id, pictures: [...chosen] });
      signingIn = null;
      const kept = mine.moved ? rememberedIdentity() : null;
      if (kept && kept.session !== done.sessionId) { standAside(); return; }
      // Another window went on with this sign-in, or with a newer one, and has signed out of it since (CD-3R4).
      if (mine.signedOutSince()) { askBeforeOpening(true); await render(); return; }
      // A deliberate sign-in replaces any earlier one here, including one that was only marked ended.
      clearSignedOutMark();
      askBeforeOpening(false);
      setIdentity({ family: done.family, child: done.child, session: done.sessionId });
      await render();
    } catch (err) {
      if (signingIn === mine) signingIn = null;
      if (isSuperseded(err)) return;
      if (mine.moved) { standAside(); return; }
      chosen.length = 0;
      drawSlots();
      setBusy(false);
      if (err instanceof ApiError && err.code === 'wrong_pictures' && !err.data?.locked) error.textContent = 'Not quite. Try your pictures again.';
      else if (err instanceof ApiError && (err.code === 'too_many_attempts' || err.code === 'wrong_pictures')) error.textContent = "Let's take a break. Ask your grown-up for help.";
      else if (err instanceof ApiError && err.code === 'pictures_not_set') error.textContent = 'Your pictures are not chosen yet. Ask your grown-up for help.';
      else if (err instanceof ApiError && err.code === 'device_not_approved') await render();
      else error.textContent = explain(err);
    }
  };
  for (const picture of pictures) {
    grid.append(h('button', {
      type: 'button', 'data-id': picture.id, 'aria-label': picture.label, title: picture.label,
      onclick: () => {
        if (chosen.length >= count) return;
        error.textContent = '';
        chosen.push(picture.id);
        drawSlots();
        if (chosen.length === count) submit();
      },
    }, picture.glyph));
  }
  drawSlots();
  return show(h('div', { class: 'student' },
    many ? h('p', { id: 'picture-who' }, `Hello, ${child.displayName}!`) : null,
    h('h1', { id: 'picture-title' }, `Tap your ${count} secret pictures`),
    slots, error, grid,
    h('button', { class: 'plain', id: 'picture-clear', type: 'button', onclick: () => { chosen.length = 0; error.textContent = ''; drawSlots(); } }, 'Start over'),
    many ? h('p', {}, h('button', { class: 'plain', id: 'not-me', type: 'button', onclick: () => render() }, 'That is not me')) : null,
    grownUps(),
  ));
}

/**
 * Tell the server that this sign-in is over. Only the pages that show it are told of it. A note from before
 * sign-ins had names ends the child signed in by now, if any, and never a parent. If the note says which
 * child it was, no other child's sign-in is ended for it. The name that was found is kept before the server is
 * told: if that is lost, the next time is about the same sign-in.
 */
async function endSignedOut(session) {
  const named = session ?? (await api('GET', '/api/session').then((now) => (now.role === 'student' && mayBeUnnamed(`${now.family}.${now.child}`) ? now.sessionId : null)));
  if (named !== session) noteFoundName(named);
  if (named !== null) await api('POST', '/api/logout', { session: named }, { onlyThat: true });
  new Set([named, session]).forEach((one) => settleSignOut(one));
}

function showStudentChoices(list, purgeWarning) {
  if (!list || list.children.length === 0) {
    show(h('div', { class: 'student' },
      h('h1', {}, 'Almost ready!'),
      h('p', { id: 'device-not-approved' }, 'This computer is not set up yet. Ask your grown-up to help.'),
      h('p', {}, h('a', { href: '#/parent', id: 'to-parent' }, 'Grown-ups: set up this computer')),
    ));
  } else if (list.children.length === 1) {
    picturesScreen(list.children[0], list, false);
  } else {
    show(h('div', { class: 'student' },
      h('h1', { id: 'who-title' }, 'Who is learning today?'),
      h('div', { class: 'who', id: 'who-list' }, list.children.map((child) => h('button', {
        type: 'button', class: 'child-choice', 'data-child': child.id, onclick: () => picturesScreen(child, list, true),
      }, child.displayName))),
      grownUps(),
    ));
  }
  if (purgeWarning) document.getElementById('app')?.prepend(h('p', { class: 'error', id: 'storage-purge-warning', role: 'alert' }, purgeWarning));
}

async function studentView() {
  // Start from what the server says, not from who this page was showing a moment ago.
  forgetPageIdentity();
  // "Signed out here" comes first: before any saved lesson is shown and before the sign-in cookie
  // is used for anything. The server is told which sign-ins to end; only then are their notes removed.
  // What this browser kept of them goes first: whatever fails after this, nobody can go on with it.
  const left = signedOutSessions();
  left.forEach(forgetRemembered);
  // Whoever is kept here besides is newer than the note, or than this page's start. They are never
  // shown here without "Continue", also when this window was not told of them (finding CD-3).
  const keptSignIn = () => rememberedIdentity()?.session ?? null;
  if (left.length > 0) askBeforeOpening(true);
  const atStart = mustAsk() ? null : keptSignIn();
  const someoneCame = () => keptSignIn() !== atStart;
  const askFirst = () => { askBeforeOpening(true); return someoneElseScreen(render); };
  for (const session of left) {
    try {
      await endSignedOut(session);
    } catch (err) {
      if (!someoneCame()) {
        if (err instanceof ApiError && err.status === 0) return signedOutScreen();
        throw err;
      }
      settleSignOut(session);   // the newer sign-in ended the one the note names
    }
  }
  let session;
  try {
    session = await api('GET', '/api/session');
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 0) throw err;
    // The server cannot be reached: the child who was signed in here can go on with a lesson
    // already started. Nobody signed in here means nothing to show.
    if (someoneCame()) return askFirst();
    const remembered = rememberedIdentity();
    if (!remembered) return signedOutScreen();
    setIdentity(remembered);
    return studentHome(render, { offline: true });
  }
  // Another window signed out of this very sign-in while the answer was on its way (CD-3R4).
  if (session.role === 'student' && isOver(session.sessionId)) {
    askBeforeOpening(true);
    try { await endSignedOut(session.sessionId); } catch (err) { if (err instanceof ApiError && err.status === 0) return signedOutScreen(); throw err; }
    return studentView();
  }
  // The server can know a newer sign-in before the window it was made in has stored it.
  if (someoneCame() || (mustAsk() && session.role === 'student')) return askFirst();
  if (session.role === 'student') {
    setIdentity({ family: session.family, child: session.child, session: session.sessionId });
    return studentHome(render);
  }
  closeRemembered();
  let list = null;
  let purgeWarning = null;
  if (session.deviceApproved) {
    const rosterStill = checkpoint();
    try { list = await api('GET', '/api/student/children'); } catch (err) { if (!(err instanceof ApiError) || err.code !== 'device_not_approved') throw err; }
    if (list?.family) {
      const reconciled = await reconcileRoster({ familyId: list.family, liveChildIds: list.children.map((c) => c.id), still: rosterStill });
      purgeWarning = reconciled.warning;
    }
  }
  showStudentChoices(list, purgeWarning);
}

// parent
function recoveryCodeScreen(code, title, { note = null } = {}) {
  const done = h('button', { id: 'recovery-continue', disabled: true, onclick: () => render() }, 'Continue');
  show(
    h('h1', {}, title),
    h('div', { class: 'card' },
      h('p', {}, 'This is your recovery code. It is the only way back in if you lose your passkey. It is shown once.'),
      h('p', {}, h('code', { class: 'secret', id: 'recovery-code' }, code)),
      h('p', {}, 'Write it down and keep it somewhere safe, away from this computer.'),
      note ? h('p', { class: 'muted' }, note) : null,
      h('label', {}, h('input', { type: 'checkbox', id: 'recovery-saved', onchange: (e) => { done.disabled = !e.currentTarget.checked; } }), 'I have written it down'),
      done,
    ),
  );
}
/** A reply that made a grown-up's sign-in brought a new recovery code. If it came too late to be shown, that is said instead. */
function newCode(who, done, sentAt, title, options) {
  if (watch(who, done, sentAt)) recoveryCodeScreen(done.recoveryCode, title, options);
  else idleEndedScreen({ who, codeWasMade: true });
}
const noPasskeys = () => (passkeysSupported() ? null : h('p', { class: 'error' }, 'This browser does not support passkeys.'));

function signUpScreen(session) {
  const error = h('p', { class: 'error', id: 'parent-error', role: 'alert' });
  if (!session.signupOpen) {
    return show(h('h1', {}, 'Create a family account'),
      h('div', { class: 'card' }, h('p', { id: 'signup-closed' }, 'New family accounts cannot be created here right now.')),
      h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'Back to sign-in')));
  }
  return show(
    h('h1', {}, 'Create a family account'),
    h('div', { class: 'card' },
      h('p', {}, 'This creates an account for your family. You sign in with a passkey: your fingerprint, face, or this computer’s password. No email address or name is asked for.'),
      h('p', {}, 'After this you add your children and approve the computers they may use.'),
      h('p', {}, h('button', {
        id: 'signup-submit',
        onclick: (e) => act(e.currentTarget, error, async () => {
          const begin = await api('POST', '/api/signup/begin');
          const credential = await createPasskey(begin.publicKey);
          const sentAt = now();
          const done = await api('POST', '/api/signup/finish', { challengeId: begin.challengeId, credential });
          newCode('parent', done, sentAt, 'Your family account is ready');
        }),
      }, 'Create my passkey')),
      error, noPasskeys()),
    h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'I already have an account')),
  );
}

function signInScreen(session) {
  const error = h('p', { class: 'error', id: 'parent-error', role: 'alert' });
  const recovery = h('input', { type: 'text', id: 'recovery-input', autocomplete: 'off', spellcheck: 'false' });
  const recoverButton = h('button', { class: 'plain', id: 'recovery-submit', type: 'submit' }, 'Use recovery code');
  const signIn = (legacy) => (e) => act(e.currentTarget, error, async () => {
    const begin = await api('POST', '/api/parent/login/begin', legacy ? { legacy: true } : {});
    const credential = await usePasskey(begin.publicKey);
    await api('POST', '/api/parent/login/finish', { challengeId: begin.challengeId, credential });
    await render();
  });
  show(
    h('h1', {}, 'Parent sign-in'),
    h('div', { class: 'card' },
      h('button', { id: 'parent-signin', onclick: signIn(false) }, 'Sign in with passkey'),
      // A passkey made before this site held several families may only work when the site names
      // it, which it does only on a computer that family approved.
      session.legacyPasskey ? h('p', {},
        h('button', { class: 'plain', id: 'parent-signin-legacy', onclick: signIn(true) }, 'Use a passkey from before the update'),
        h('span', { class: 'muted' }, ' Try this if the first button finds no passkey.')) : null,
      error,
    ),
    // Over the home Wi-Fi link the recovery code is not taken; a code from the computer adds this device instead.
    session.homeLink === 'link' ? addDeviceForm(error, render) : h('form', {
      class: 'card',
      onsubmit: (e) => {
        e.preventDefault();
        act(recoverButton, error, async () => {
          await api('POST', '/api/parent/recover', { recoveryCode: recovery.value });
          await render();
        });
      },
    },
    h('h2', {}, 'Lost your passkey?'),
    h('label', { for: 'recovery-input' }, 'Recovery code'), recovery,
    h('p', {}, recoverButton)),
    session.signupOpen ? h('p', {}, h('a', { href: '#/signup', id: 'to-signup' }, 'New here? Create a family account')) : null,
    h('p', { class: 'muted' }, h('a', { href: '#/' }, 'Back to student sign-in')),
  );
}

function recoveryScreen() {
  const error = h('p', { class: 'error', id: 'parent-error', role: 'alert' });
  show(
    h('h1', {}, 'Create a new passkey'),
    h('div', { class: 'card' },
      h('p', {}, 'Your recovery code was accepted. Create a new passkey to finish. You will get a new recovery code, and the old one will stop working.'),
      h('button', {
        id: 'recovery-new-passkey',
        onclick: (e) => act(e.currentTarget, error, async () => {
          const begin = await api('POST', '/api/parent/passkeys/begin');
          const credential = await createPasskey(begin.publicKey);
          const sentAt = now();
          const done = await api('POST', '/api/parent/passkeys/finish', { challengeId: begin.challengeId, credential, label: 'Recovery passkey' });
          newCode('parent', done, sentAt, 'You are back in');
        }),
      }, 'Create new passkey'),
      h('button', { class: 'plain', id: 'recovery-cancel', onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/logout'); await render(); }) }, 'Cancel'),
      error,
    ),
  );
}

/** The sign-in this page was cleared of, while another tab still shows it and it must not be ended. */
let keptOutOf = null;
/**
 * May this page show the screen of this grown-up's sign-in? 'open': yes. 'passkey': ask for the
 * passkey. 'again': something changed, so ask the server once more who is signed in.
 */
async function wayIn(who, session) {
  if (!wasCleared(who, session)) return 'open';
  // Its screen was cleared here for want of use, so this way in is closed. If another tab still shows
  // it, that tab may be waiting for the server's word that it is in use: the sign-in is left to it,
  // and this page asks for the passkey. If not, it is ended, and then we ask again.
  const still = checkpoint();
  const shown = await isShownElsewhere(session);
  still();
  if (!wasCleared(who, session)) return 'again';
  if (shown) {
    keptOutOf = session;
    return 'passkey';
  }
  await endSignIn(who, session);
  return 'again';
}

async function parentView() {
  const sentAt = now();
  const session = await api('GET', '/api/session');
  if (session.role === 'parent') {
    const way = await wayIn('parent', session.sessionId);
    if (way === 'again') return parentView();
    if (way === 'passkey') return signInScreen(session);
    if (!watch('parent', session, sentAt)) return null;   // the reply came too late: the screen says so already
    return dashboard({ render, recoveryCodeScreen, homeLink: session.homeLink });
  }
  stopWatching();
  if (session.role === 'parent-recovery') return recoveryScreen();
  if (location.hash.startsWith('#/signup')) return signUpScreen(session);
  return signInScreen(session);
}

// router
async function render({ retry = true, goOn = false } = {}) {
  // "I'm done" is under way: it ends by drawing whatever the address names then (findings CD-1, CD-2).
  if (childIsLeaving()) return;
  if (goOn) askBeforeOpening(false);
  // A new screen: whatever an earlier screen was still waiting for is no longer wanted, and who is
  // signed in is asked afresh, so a change made in another tab before now is already accounted for.
  supersede();
  acceptSignIn();
  keptOutOf = null;
  if (watchedWho() !== null && watchedWho() !== grownUpHere()) putAway();
  try {
    if (location.hash.startsWith('#/operator')) await operatorView({ render, recoveryCodeScreen, newCode, wayIn, noPasskeys });
    else if (location.hash.startsWith('#/parent') || location.hash.startsWith('#/signup')) await parentView();
    else await studentView();
  } catch (err) {
    // A session that ended between two requests: draw the screen again from the current state.
    if (retry && err instanceof ApiError && err.status === 401) { await render({ retry: false }); return; }
    // A reply meant for another child was discarded; the screen for that is already showing.
    // Work overtaken by a newer screen stops quietly; the newer screen draws itself.
    if (isSuperseded(err) || (err instanceof ApiError && err.code === 'wrong_child')) return;
    show(h('h1', {}, 'Something went wrong'), h('p', { class: 'error', id: 'fatal-error' }, explain(err)), h('button', { onclick: () => render() }, 'Try again'));
  }
}

/** Whose page the address names: 'operator', 'parent', or null for a child's. */
const grownUpHere = () => (location.hash.startsWith('#/operator') ? 'operator' : ['#/parent', '#/signup'].some((prefix) => location.hash.startsWith(prefix)) ? 'parent' : null);
const onStudentPage = () => grownUpHere() === null;
// Another tab signed someone in or out on this computer, or a reply arrived that was meant for a
// different child: this tab stops showing what it had. It sends nothing and deletes nothing.
// Whatever it was waiting for is dropped when it arrives (forgetPageIdentity moves the moment on).
const standAside = () => { if (onStudentPage()) { forgetPageIdentity(); askBeforeOpening(true); someoneElseScreen(render); } };
onIdentityChange(() => { if (signingIn?.began === moment()) signingIn.moved = true; else standAside(); });
onForeignReply(standAside);
// Another tab signed someone in or out (a parent, a child or the operator) while this tab showed a
// grown-up's page. The sign-in cookies are shared by every tab, so what this page shows, and
// whatever it is waiting for, belonged to a sign-in that may no longer be the one in force: the
// page is cleared and everything begun before now is dropped when it arrives (F2-I1). A child's
// page is not touched by this; it has its own rule just above.
const signInMovedElsewhere = () => {
  if (onStudentPage()) return;
  stopWatching();
  acceptSignIn();
  supersede();
  forgetShownChild();
  signInChangedScreen();
};
// A sign-out was over only after someone else had signed in: only a page of the sign-in it ended is cleared.
onSignInEnded((session) => { if (watchedSession() === session) signInMovedElsewhere(); });
// The other tab's use was confirmed, so the sign-in is in use and this page may show it again.
onReopened(() => { if (keptOutOf) render(); });
// A grown-up's time without use is up (docs/PARENT_IDLE_SIGN_OUT.md): the page is cleared at once, and
// whatever it was waiting for is dropped when it arrives.
onIdleEnd((what) => {
  supersede();
  forgetShownChild();
  if (what.byChoice) { putAway(); render(); } else idleEndedScreen(what);
});
onSignInChange(signInMovedElsewhere);
onSignInMoved(signInMovedElsewhere);
window.addEventListener('hashchange', () => render());
// Back from Stripe with the browser's Back button: the page may be the very one that was left, as it was then.
window.addEventListener('pageshow', (event) => { if (event.persisted && grownUpHere() === 'parent') render(); });
render();
