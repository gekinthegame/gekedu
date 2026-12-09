// Sign-in, sign-up, recovery, the parent dashboard, and the operator's page. The lesson itself is in
// lesson.js and the parent's lesson studio is in studio.js.
import { api, ApiError, onForeignReply, onSignInMoved, isSuperseded } from './api.js';
import { h, show, when, explain, act } from './ui.js';
import { studentHome } from './lesson.js';
import { lessonsCard, learningCard, operatorLibraryCard } from './studio.js';
import { operatorLessonsCard, parentLessonsCard } from './lessons.js';
import { createPasskey, usePasskey, passkeysSupported } from './passkey.js';
import { setIdentity, forgetPageIdentity, rememberedIdentity, signedOutMark, clearSignedOutMark, onIdentityChange, supersede, onSignInChange, acceptSignIn } from './identity.js';

// ---- student ------------------------------------------------------------------------------------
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

/** Another tab signed someone else in on this computer. This tab stops, sends nothing, deletes nothing. */
function someoneElseScreen() {
  show(h('div', { class: 'student' },
    h('h1', { id: 'someone-else-title' }, 'Someone else is signed in now'),
    h('p', { id: 'someone-else-text' }, 'This computer was signed in again in another window. Nothing here was changed.'),
    h('button', { id: 'someone-else-continue', onclick: () => render() }, 'Continue'),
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
    try {
      const done = await api('POST', '/api/student/login', { childId: child.id, pictures: [...chosen] });
      // A deliberate sign-in replaces any earlier one here, including one that was only marked ended.
      clearSignedOutMark();
      setIdentity({ family: done.family, child: done.child, session: done.sessionId });
      await render();
    } catch (err) {
      if (isSuperseded(err)) return;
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

async function studentView() {
  // Start from what the server says, not from who this page was showing a moment ago.
  forgetPageIdentity();
  // "Signed out here" comes first: before any saved lesson is shown and before the sign-in cookie
  // is used for anything. The server is told which sign-in to end; only then is the mark removed.
  const mark = signedOutMark();
  if (mark) {
    try {
      await api('POST', '/api/logout', mark.session ? { session: mark.session } : {});
      clearSignedOutMark();
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) return signedOutScreen();
      throw err;
    }
  }
  let session;
  try {
    session = await api('GET', '/api/session');
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 0) throw err;
    // The server cannot be reached: the child who was signed in here can go on with a lesson
    // already started. Nobody signed in here means nothing to show.
    const remembered = rememberedIdentity();
    if (!remembered) return signedOutScreen();
    setIdentity(remembered);
    return studentHome(render, { offline: true });
  }
  if (session.role === 'student') {
    setIdentity({ family: session.family, child: session.child, session: session.sessionId });
    return studentHome(render);
  }
  setIdentity(null);
  let list = null;
  if (session.deviceApproved) {
    try { list = await api('GET', '/api/student/children'); } catch (err) { if (!(err instanceof ApiError) || err.code !== 'device_not_approved') throw err; }
  }
  if (!list || list.children.length === 0) {
    return show(h('div', { class: 'student' },
      h('h1', {}, 'Almost ready!'),
      h('p', { id: 'device-not-approved' }, 'This computer is not set up yet. Ask your grown-up to help.'),
      h('p', {}, h('a', { href: '#/parent', id: 'to-parent' }, 'Grown-ups: set up this computer')),
    ));
  }
  if (list.children.length === 1) return picturesScreen(list.children[0], list, false);
  // More than one child uses this computer: pick your name first, then your pictures.
  return show(h('div', { class: 'student' },
    h('h1', { id: 'who-title' }, 'Who is learning today?'),
    h('div', { class: 'who', id: 'who-list' }, list.children.map((child) => h('button', {
      type: 'button', class: 'child-choice', 'data-child': child.id, onclick: () => picturesScreen(child, list, true),
    }, child.displayName))),
    grownUps(),
  ));
}

// ---- parent -------------------------------------------------------------------------------------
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
          const done = await api('POST', '/api/signup/finish', { challengeId: begin.challengeId, credential });
          recoveryCodeScreen(done.recoveryCode, 'Your family account is ready');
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
    h('form', {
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
          const done = await api('POST', '/api/parent/passkeys/finish', { challengeId: begin.challengeId, credential, label: 'Recovery passkey' });
          recoveryCodeScreen(done.recoveryCode, 'You are back in');
        }),
      }, 'Create new passkey'),
      h('button', { class: 'plain', id: 'recovery-cancel', onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/logout'); await render(); }) }, 'Cancel'),
      error,
    ),
  );
}

function picturePicker(pictures, count, onSave) {
  const chosen = [];
  const slots = h('div', { class: 'chosen' });
  const save = h('button', { id: 'save-pictures', disabled: true, onclick: () => onSave([...chosen]) }, 'Save pictures');
  const draw = () => {
    slots.replaceChildren(...Array.from({ length: count }, (_, i) => {
      const picture = pictures.find((p) => p.id === chosen[i]);
      return h('span', { class: picture ? 'filled' : '' }, picture ? picture.glyph : '');
    }));
    save.disabled = chosen.length !== count;
  };
  draw();
  return h('div', { id: 'picture-picker' },
    h('p', {}, `Choose ${count} pictures in order with your child. The order matters, and a picture may be used twice.`),
    slots,
    h('div', { class: 'pictures' }, pictures.map((p) => h('button', {
      type: 'button', 'data-id': p.id, 'aria-label': p.label, title: p.label,
      onclick: () => { if (chosen.length < count) { chosen.push(p.id); draw(); } },
    }, p.glyph))),
    h('div', { class: 'row' }, save, h('button', { class: 'plain', type: 'button', onclick: () => { chosen.length = 0; draw(); } }, 'Start over')),
  );
}

/** Which child's learning record the parent is looking at. Kept only for this page view. */
let shownChild = null;

async function dashboard() {
  const [me, audit] = await Promise.all([api('GET', '/api/parent/me'), api('GET', '/api/parent/audit')]);
  const child = me.children.find((k) => k.id === shownChild) ?? me.children[0] ?? null;
  shownChild = child?.id ?? null;
  const [lessons, learning, newLessons] = await Promise.all([lessonsCard(render), child ? learningCard(render, child) : null, parentLessonsCard(render)]);
  const error = h('p', { class: 'error', id: 'parent-error', role: 'alert' });
  const refresh = async () => { await render(); };
  const thisDevice = me.devices.find((d) => d.thisDevice && d.revokedAt === null);
  const activeDevices = me.devices.filter((d) => d.revokedAt === null);
  const deviceLabel = h('input', { type: 'text', id: 'device-label', maxlength: '40', value: 'Family laptop' });
  const newChild = h('input', { type: 'text', id: 'child-name', autocomplete: 'off', maxlength: '40', required: true });
  const addChild = h('button', { id: 'add-child', type: 'submit' }, 'Add child');

  // One block per child. The first keeps the ids the single-child screens always had.
  const childBlock = (k, first) => {
    const pickerHost = h('div', {});
    const id = (name) => (first ? { id: name } : {});
    return h('div', { class: 'child', 'data-child': k.id },
      h('p', {}, 'Name: ', h('strong', { class: 'child-name', ...id('dash-student-name') }, k.displayName)),
      h('p', { class: `child-pictures-status ${k.picturesSet ? 'ok' : 'error'}`, ...id('pictures-status') }, k.picturesSet ? 'Secret pictures are set.' : 'Secret pictures are not chosen yet.'),
      k.lockedUntil ? h('p', { class: 'error child-locked', ...id('student-locked') }, `Picture sign-in is locked until ${when(k.lockedUntil)} after too many wrong tries. `,
        h('button', { class: 'small child-unlock', ...id('unlock-student'), onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', `/api/parent/children/${encodeURIComponent(k.id)}/unlock`); await refresh(); }) }, 'Unlock now')) : null,
      h('button', {
        class: 'plain child-set-pictures', ...id('set-pictures'),
        onclick: () => pickerHost.replaceChildren(picturePicker(me.pictures, me.pictureCount, (pictures) => act(null, error, async () => {
          await api('PUT', `/api/parent/children/${encodeURIComponent(k.id)}`, { pictures });
          await refresh();
        }))),
      }, k.picturesSet ? 'Change pictures' : 'Choose pictures'),
      pickerHost,
    );
  };

  show(
    h('div', { class: 'row spread' },
      h('h1', { id: 'dashboard-title' }, 'Parent'),
      h('button', { class: 'plain', id: 'parent-logout', onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/logout'); await refresh(); }) }, 'Sign out'),
    ),
    error,

    lessons,
    newLessons,
    me.children.length > 1 ? h('p', { id: 'child-switch' }, 'Show the learning record of: ', me.children.map((k) => h('button', {
      class: `plain small pick-child${k.id === shownChild ? ' current' : ''}`, 'data-child': k.id, 'aria-pressed': String(k.id === shownChild),
      onclick: () => { shownChild = k.id; refresh(); },
    }, k.displayName))) : null,
    learning,

    h('section', { class: 'card', id: 'children-card' },
      h('h2', {}, me.children.length === 1 ? 'Student' : 'Children'),
      me.children.length === 0 ? h('p', { id: 'no-children' }, 'Add your child to begin. Only a first name is needed; it is kept private and is never part of the public site.') : null,
      me.children.map((k, i) => childBlock(k, i === 0)),
      h('form', {
        onsubmit: (e) => {
          e.preventDefault();
          act(addChild, error, async () => { await api('POST', '/api/parent/children', { displayName: newChild.value }); await refresh(); });
        },
      },
      h('label', { for: 'child-name' }, me.children.length ? "Another child's first name" : "Child's first name"), newChild,
      h('p', {}, addChild)),
    ),

    h('section', { class: 'card' },
      h('h2', {}, 'Computers your children may use'),
      thisDevice
        ? h('p', { class: 'ok', id: 'device-status' }, `This computer is approved as “${thisDevice.label}”.`)
        : me.deviceOfAnotherFamily
          ? h('p', { class: 'error', id: 'device-status' }, 'This computer is approved by another family, so it cannot be approved for yours. A computer belongs to one family.')
          : h('div', {},
            h('p', { class: 'error', id: 'device-status' }, 'This computer is not approved for student sign-in.'),
            h('label', { for: 'device-label' }, 'Name for this computer'), deviceLabel,
            h('p', {}, h('button', { id: 'approve-device', onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/parent/devices/approve', { label: deviceLabel.value }); await refresh(); }) }, 'Approve this computer'))),
      activeDevices.length ? h('ul', { class: 'list', id: 'device-list' }, activeDevices.map((d) => h('li', {},
        h('span', {}, d.label, d.thisDevice ? ' (this computer)' : '', h('span', { class: 'muted' }, ` — approved ${when(d.approvedAt)}`)),
        h('button', { class: 'plain small revoke-device', 'data-id': d.id, onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', `/api/parent/devices/${encodeURIComponent(d.id)}/revoke`); await refresh(); }) }, 'Remove'),
      ))) : null,
    ),

    h('section', { class: 'card' },
      h('h2', {}, 'Your passkeys'),
      h('ul', { class: 'list', id: 'passkey-list' }, me.passkeys.map((p) => h('li', {},
        h('span', {}, p.label, p.legacy ? h('span', { class: 'muted' }, ' (from before the update)') : null, h('span', { class: 'muted' }, ` — added ${when(p.createdAt)}`)),
        h('button', { class: 'plain small remove-passkey', disabled: me.passkeys.length < 2, onclick: (e) => act(e.currentTarget, error, async () => { await api('DELETE', `/api/parent/passkeys/${encodeURIComponent(p.id)}`); await refresh(); }) }, 'Remove'),
      ))),
      me.passkeys.some((p) => p.legacy) ? h('p', { class: 'muted', id: 'legacy-note' }, 'A passkey from before the update may only work on a computer you have approved. Add a new passkey here so you can sign in anywhere.') : null,
      me.passkeys.length < 2 ? h('p', { class: 'muted' }, 'Add a second passkey on another device so losing one does not lock you out.') : null,
      h('button', {
        class: 'plain', id: 'add-passkey',
        onclick: (e) => act(e.currentTarget, error, async () => {
          const begin = await api('POST', '/api/parent/passkeys/begin');
          const credential = await createPasskey(begin.publicKey);
          await api('POST', '/api/parent/passkeys/finish', { challengeId: begin.challengeId, credential, label: `Passkey ${me.passkeys.length + 1}` });
          await refresh();
        }),
      }, 'Add a passkey'),
    ),

    h('section', { class: 'card' },
      h('h2', {}, 'Recovery code'),
      h('p', {}, `Created ${when(me.recoveryCodeCreatedAt)}. It is not shown again.`),
      h('button', { class: 'plain', id: 'rotate-recovery', onclick: (e) => act(e.currentTarget, error, async () => { const r = await api('POST', '/api/parent/recovery-code/rotate'); recoveryCodeScreen(r.recoveryCode, 'New recovery code'); }) }, 'Replace recovery code'),
    ),

    h('details', { class: 'card' },
      h('summary', {}, 'Recent sign-in activity'),
      h('ul', { class: 'list', id: 'audit-list' }, audit.events.slice(0, 25).map((e) => h('li', {}, h('span', {}, e.event.replaceAll('_', ' ')), h('span', { class: 'muted' }, when(e.at))))),
    ),
    // Handing the computer to a child ends the parent's session first. The approved-computer
    // cookie is separate and stays, so a child can still sign in with pictures.
    h('p', { class: 'muted' }, h('button', {
      class: 'plain', id: 'to-student',
      onclick: (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/logout'); location.hash = '#/'; await render(); }),
    }, 'Sign out and go to student sign-in')),
  );
}

async function parentView() {
  const session = await api('GET', '/api/session');
  if (session.role === 'parent') return dashboard();
  if (session.role === 'parent-recovery') return recoveryScreen();
  if (location.hash.startsWith('#/signup')) return signUpScreen(session);
  return signInScreen(session);
}

// ---- operator: runs the service, belongs to no family, sees no family's records ------------------
async function operatorView() {
  const session = await api('GET', '/api/session');
  const error = h('p', { class: 'error', id: 'operator-error', role: 'alert' });
  const signOut = (e) => act(e.currentTarget, error, async () => { await api('POST', '/api/logout', { operator: true }); await render(); });
  const newPasskey = async (label) => {
    const begin = await api('POST', '/api/operator/passkeys/begin');
    return api('POST', '/api/operator/passkeys/finish', { challengeId: begin.challengeId, credential: await createPasskey(begin.publicKey), label });
  };

  if (!session.operatorSetUp) {
    const code = h('input', { type: 'password', id: 'operator-code', autocomplete: 'off', required: true });
    const button = h('button', { id: 'operator-setup', type: 'submit' }, 'Create the operator passkey');
    return show(
      h('h1', {}, 'Set up the operator'),
      h('form', {
        class: 'card',
        onsubmit: (e) => {
          e.preventDefault();
          act(button, error, async () => {
            const begin = await api('POST', '/api/operator/setup/begin', { setupCode: code.value });
            const done = await api('POST', '/api/operator/setup/finish', { challengeId: begin.challengeId, credential: await createPasskey(begin.publicKey) });
            recoveryCodeScreen(done.recoveryCode, 'The operator is set up', { note: "This code is the operator's own. It is separate from any family's recovery code." });
          });
        },
      },
      h('p', {}, 'The operator runs this service: it decides whether new families may sign up. It is a separate account from any family and cannot see any family’s children or records.'),
      h('label', { for: 'operator-code' }, 'One-time setup code'), code,
      h('p', { class: 'muted' }, 'Shown in the terminal where the server was started. It works once and for 15 minutes; restart the server for a new one.'),
      h('p', {}, button), error, noPasskeys()),
    );
  }

  if (session.operator === 'operator-recovery') {
    return show(
      h('h1', {}, 'Create a new operator passkey'),
      h('div', { class: 'card' },
        h('p', {}, "The operator's recovery code was accepted. Create a new passkey to finish. You will get a new recovery code."),
        h('button', { id: 'operator-new-passkey', onclick: (e) => act(e.currentTarget, error, async () => { const done = await newPasskey('Recovery passkey'); recoveryCodeScreen(done.recoveryCode, 'The operator is back in'); }) }, 'Create new passkey'),
        h('button', { class: 'plain', id: 'operator-cancel', onclick: signOut }, 'Cancel'),
        error),
    );
  }

  if (session.operator !== 'operator') {
    const recovery = h('input', { type: 'text', id: 'operator-recovery-input', autocomplete: 'off', spellcheck: 'false' });
    const recoverButton = h('button', { class: 'plain', id: 'operator-recovery-submit', type: 'submit' }, 'Use recovery code');
    return show(
      h('h1', {}, 'Operator sign-in'),
      h('div', { class: 'card' },
        h('button', {
          id: 'operator-signin',
          onclick: (e) => act(e.currentTarget, error, async () => {
            const begin = await api('POST', '/api/operator/login/begin');
            await api('POST', '/api/operator/login/finish', { challengeId: begin.challengeId, credential: await usePasskey(begin.publicKey) });
            await render();
          }),
        }, 'Sign in with the operator passkey'),
        error),
      h('form', {
        class: 'card',
        onsubmit: (e) => { e.preventDefault(); act(recoverButton, error, async () => { await api('POST', '/api/operator/recover', { recoveryCode: recovery.value }); await render(); }); },
      },
      h('h2', {}, 'Lost the operator passkey?'),
      h('label', { for: 'operator-recovery-input' }, "Operator's recovery code"), recovery,
      h('p', {}, recoverButton)),
      h('p', { class: 'muted' }, h('a', { href: '#/parent' }, 'Parent sign-in')),
    );
  }

  const [data, library, newLessons] = await Promise.all([api('GET', '/api/operator/overview'), operatorLibraryCard(render), operatorLessonsCard(render)]);
  const { signup } = data;
  const setSignup = (open) => (e) => act(e.currentTarget, error, async () => { await api('PUT', '/api/operator/signup', { open }); await render(); });
  return show(
    h('div', { class: 'row spread' },
      h('h1', { id: 'operator-title' }, 'Operator'),
      h('button', { class: 'plain', id: 'operator-logout', onclick: signOut }, 'Sign out')),
    error,
    h('section', { class: 'card' },
      h('h2', {}, 'Families'),
      h('p', {}, 'Families with an account: ', h('strong', { id: 'family-count' }, String(data.families))),
      h('p', { class: 'muted' }, 'The operator can see how many families there are, and nothing else about them: no names, children, lessons, answers, or records.')),
    library,
    newLessons,
    h('section', { class: 'card' },
      h('h2', {}, 'New family sign-up'),
      h('p', { id: 'signup-state', class: signup.open ? 'ok' : 'error' }, signup.open ? 'Sign-up is ON: anyone who can reach this site can create a family account.' : 'Sign-up is OFF: nobody can create a family account.'),
      signup.deployment !== 'allowed' ? h('p', { class: 'error', id: 'signup-deployment' }, 'This installation is set not to allow sign-up at all. The switch below has no effect until that setting is changed where the service is run.') : null,
      signup.switchedOn
        ? h('button', { id: 'signup-off', onclick: setSignup(false) }, 'Turn sign-up off')
        : h('button', { id: 'signup-on', onclick: setSignup(true) }, 'Turn sign-up on'),
      h('p', { class: 'muted' }, `Limits: ${signup.limits.familiesPerAddressPerDay} new families a day from one network address, ${signup.limits.familiesPerDay} a day in all.`)),
    h('section', { class: 'card' },
      h('h2', {}, 'Operator passkeys'),
      h('ul', { class: 'list', id: 'operator-passkeys' }, data.passkeys.map((p) => h('li', {},
        h('span', {}, p.label, h('span', { class: 'muted' }, ` — added ${when(p.createdAt)}`)),
        h('button', { class: 'plain small', disabled: data.passkeys.length < 2, onclick: (e) => act(e.currentTarget, error, async () => { await api('DELETE', `/api/operator/passkeys/${encodeURIComponent(p.id)}`); await render(); }) }, 'Remove')))),
      h('button', { class: 'plain', id: 'operator-add-passkey', onclick: (e) => act(e.currentTarget, error, async () => { await newPasskey(`Operator passkey ${data.passkeys.length + 1}`); await render(); }) }, 'Add a passkey')),
    h('section', { class: 'card' },
      h('h2', {}, "Operator's recovery code"),
      h('p', {}, `Created ${when(data.recoveryCodeCreatedAt)}. It is not shown again.`),
      h('button', { class: 'plain', id: 'operator-rotate', onclick: (e) => act(e.currentTarget, error, async () => { const r = await api('POST', '/api/operator/recovery-code/rotate'); recoveryCodeScreen(r.recoveryCode, "New operator recovery code"); }) }, 'Replace recovery code')),
  );
}

// ---- router -------------------------------------------------------------------------------------
async function render(retry = true) {
  // A new screen: whatever an earlier screen was still waiting for is no longer wanted, and who is
  // signed in is asked afresh, so a change made in another tab before now is already accounted for.
  supersede();
  acceptSignIn();
  try {
    if (location.hash.startsWith('#/operator')) await operatorView();
    else if (location.hash.startsWith('#/parent') || location.hash.startsWith('#/signup')) await parentView();
    else await studentView();
  } catch (err) {
    // A session that ended between two requests: draw the screen again from the current state.
    if (retry && err instanceof ApiError && err.status === 401) { await render(false); return; }
    // A reply meant for another child was discarded; the screen for that is already showing.
    // Work overtaken by a newer screen stops quietly; the newer screen draws itself.
    if (isSuperseded(err) || (err instanceof ApiError && err.code === 'wrong_child')) return;
    show(h('h1', {}, 'Something went wrong'), h('p', { class: 'error', id: 'fatal-error' }, explain(err)), h('button', { onclick: () => render() }, 'Try again'));
  }
}

const onStudentPage = () => !['#/parent', '#/signup', '#/operator'].some((prefix) => location.hash.startsWith(prefix));
// Another tab signed someone in or out on this computer, or a reply arrived that was meant for a
// different child: this tab stops showing what it had. It sends nothing and deletes nothing.
// Whatever it was waiting for is dropped when it arrives (forgetPageIdentity moves the moment on).
const standAside = () => { if (onStudentPage()) { forgetPageIdentity(); someoneElseScreen(); } };
onIdentityChange(standAside);
onForeignReply(standAside);
// Another tab signed someone in or out (a parent, a child or the operator) while this tab showed a
// grown-up's page. The sign-in cookies are shared by every tab, so what this page shows, and
// whatever it is waiting for, belonged to a sign-in that may no longer be the one in force: the
// page is cleared and everything begun before now is dropped when it arrives (F2-I1). A child's
// page is not touched by this; it has its own rule just above.
const signInMovedElsewhere = () => {
  if (onStudentPage()) return;
  acceptSignIn();
  supersede();
  shownChild = null;
  signInChangedScreen();
};
onSignInChange(signInMovedElsewhere);
onSignInMoved(signInMovedElsewhere);
window.addEventListener('hashchange', () => render());
render();
