// The parent's own screen once signed in: the family's lessons, the curriculum, each child's
// learning record, and the family's children, computers, passkeys and recovery code.
// Moved out of app.js unchanged in behaviour; app.js routes here.
import { api, checkpoint } from './api.js';
import { h, show, when, act } from './ui.js';
import { lessonsCard, learningCard } from './studio.js';
import { parentLessonsCard } from './curriculum.js';
import { createPasskey } from './passkey.js';
import { billingCard } from './billing.js';
import { recordCard } from './record.js';
import { homeLinkCard } from './home-link.js';
import { putAway, watchedSession, bringingCode } from './idle.js';
import { reconcileRoster } from './storage-purge.js';
import { dataSafetyCards, openChildDeletePanel, takeStorageWarning } from './data-safety.js';

/** Ends the sign-in this page shows, and no other, however late the server gets to it. */
const signOut = () => { const session = watchedSession(); return api('POST', '/api/logout', session ? { session } : {}); };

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
/** Called when the sign-in changed: the next parent starts with no child chosen. */
export const forgetShownChild = () => { shownChild = null; };

/** One block per child. The first keeps the ids the single-child screens always had. */
function childBlock(ctx, k, first) {
  const { me, error, refresh } = ctx;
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
    // Deleting is done on the computer itself, not over the home Wi-Fi link.
    ctx.homeLink === 'link' ? null : h('button', {
      class: 'plain small child-delete', 'data-delete-child': k.id, type: 'button',
      onclick: (e) => openChildDeletePanel(ctx, k, e.currentTarget),
    }, 'Delete child'),
    pickerHost,
  );
}


/** The children of the family, and the form that adds one. */
function childrenCard(ctx) {
  const { me, error, refresh } = ctx;
  const newChild = h('input', { type: 'text', id: 'child-name', autocomplete: 'off', maxlength: '40', required: true });
  const addChild = h('button', { id: 'add-child', type: 'submit' }, 'Add child');
  return h('section', { class: 'card', id: 'children-card' },
    h('h2', {}, me.children.length === 1 ? 'Student' : 'Children'),
    me.children.length === 0 ? h('p', { id: 'no-children' }, 'Add your child to begin. Only a first name is needed; it is kept private and is never part of the public site.') : null,
    me.children.map((k, i) => childBlock(ctx, k, i === 0)),
    h('form', {
      onsubmit: (e) => {
        e.preventDefault();
        act(addChild, error, async () => { await api('POST', '/api/parent/children', { displayName: newChild.value }); await refresh(); });
      },
    },
    h('label', { for: 'child-name' }, me.children.length ? "Another child's first name" : "Child's first name"), newChild,
    h('p', {}, addChild)),
  );
}

/** The computers a child of this family may sign in on. */
function devicesCard({ me, error, refresh }) {
  const thisDevice = me.devices.find((d) => d.thisDevice && d.revokedAt === null);
  const activeDevices = me.devices.filter((d) => d.revokedAt === null);
  const deviceLabel = h('input', { type: 'text', id: 'device-label', maxlength: '40', value: 'Family laptop' });
  return h('section', { class: 'card' },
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
  );
}

/** The parent's passkeys. */
function passkeysCard({ me, error, refresh }) {
  return h('section', { class: 'card' },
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
  );
}

/**
 * @param {() => Promise<void>} render draws the page again from the current state
 * @param {(code: string, title: string) => void} recoveryCodeScreen shows a new recovery code once
 * @param {'computer'|'link'|undefined} homeLink which side of the home Wi-Fi link this page is on, if there is one
 */
export async function dashboard({ render, recoveryCodeScreen, homeLink }) {
  const still = checkpoint();
  const [me, audit] = await Promise.all([api('GET', '/api/parent/me'), api('GET', '/api/parent/audit')]);
  const reconcileResult = await reconcileRoster({ familyId: me.family, liveChildIds: me.children.map((k) => k.id), still });
  const storageWarning = takeStorageWarning() ?? reconcileResult.warning;
  const child = me.children.find((k) => k.id === shownChild) ?? me.children[0] ?? null;
  shownChild = child?.id ?? null;
  const [lessons, learning, newLessons] = await Promise.all([lessonsCard(render), child ? learningCard(render, child) : null, parentLessonsCard(render)]);
  const error = h('p', { class: 'error', id: 'parent-error', role: 'alert' });
  const refresh = async () => { await render(); };
  const ctx = { me, error, refresh, render, forgetShownChild, homeLink };

  show(
    h('div', { class: 'row spread' },
      h('h1', { id: 'dashboard-title' }, 'Parent'),
      h('button', { class: 'plain', id: 'parent-logout', onclick: (e) => act(e.currentTarget, error, async () => { await signOut(); putAway(); await refresh(); }) }, 'Sign out'),
    ),
    storageWarning ? h('p', { class: 'error', id: 'storage-purge-warning', role: 'alert' }, storageWarning) : null,
    error,

    // Paying is done on the computer itself, not over the home Wi-Fi link.
    homeLink === 'link' ? null : billingCard(),
    lessons,
    newLessons,
    me.children.length > 1 ? h('p', { id: 'child-switch' }, 'Show the learning record of: ', me.children.map((k) => h('button', {
      class: `plain small pick-child${k.id === shownChild ? ' current' : ''}`, 'data-child': k.id, 'aria-pressed': String(k.id === shownChild),
      onclick: () => { shownChild = k.id; refresh(); },
    }, k.displayName))) : null,
    learning,
    recordCard(me.children, render, error),

    childrenCard(ctx),
    devicesCard(ctx),
    passkeysCard(ctx),
    homeLink === 'computer' ? homeLinkCard(error) : null,

    h('section', { class: 'card' },
      h('h2', {}, 'Recovery code'),
      h('p', {}, `Created ${when(me.recoveryCodeCreatedAt)}. It is not shown again.`),
      h('button', { class: 'plain', id: 'rotate-recovery', onclick: (e) => act(e.currentTarget, error, async () => { const r = await bringingCode(api('POST', '/api/parent/recovery-code/rotate')); recoveryCodeScreen(r.recoveryCode, 'New recovery code'); }) }, 'Replace recovery code'),
    ),

    h('details', { class: 'card' },
      h('summary', {}, 'Recent sign-in activity'),
      h('ul', { class: 'list', id: 'audit-list' }, audit.events.slice(0, 25).map((e) => h('li', {}, h('span', {}, e.event.replaceAll('_', ' ')), h('span', { class: 'muted' }, when(e.at))))),
    ),
    // Downloading and deleting the family's data are done on the computer itself, not over the home Wi-Fi link.
    ...(homeLink === 'link' ? [] : dataSafetyCards(ctx)),
    // Handing the computer to a child ends the parent's session first. The approved-computer
    // cookie is separate and stays, so a child can still sign in with pictures.
    h('p', { class: 'muted' }, h('button', {
      class: 'plain', id: 'to-student',
      onclick: (e) => act(e.currentTarget, error, async () => { await signOut(); location.hash = '#/'; await render(); }),
    }, 'Sign out and go to student sign-in')),
  );
}
