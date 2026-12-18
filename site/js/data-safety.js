// AG-11 DS-1 / DS-4 / DS-5 / DS-6: Parent data export, child deletion, and family deletion UI.
import { api, apiBlob, ApiError, isSuperseded } from './api.js';
import { h, show, when, act, explain } from './ui.js';
import { usePasskey } from './passkey.js';
import { stopWatching } from './idle.js';
import { supersede } from './identity.js';
import { purgeDeletedChild, purgeDeletedFamily } from './storage-purge.js';

const FAMILY_CONFIRM_PHRASE = 'DELETE MY FAMILY';
let storedWarning = null;

export function takeStorageWarning() {
  const w = storedWarning;
  storedWarning = null;
  return w;
}

const day = (ms) => new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
const canUseLegacy = (me) => Boolean(me.devices?.some((d) => d.thisDevice && d.revokedAt === null) && me.passkeys?.some((p) => p.legacy));

async function downloadExport(errorEl, statusEl) {
  if (statusEl) statusEl.textContent = '';
  const { blob, filename } = await apiBlob('/api/parent/export');
  const url = URL.createObjectURL(blob);
  try {
    const a = h('a', { href: url, download: filename, hidden: true });
    document.body.append(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (statusEl) statusEl.textContent = `Downloaded ${filename}.`;
  if (errorEl) errorEl.textContent = '';
}

function billingRefusalNode(err) {
  const data = err.data ?? {};
  const parts = [];
  if (data.scheduledCancel && data.endsAt) {
    parts.push(`Your Stripe subscription is scheduled to end on ${day(data.endsAt)}. Deleting your family account becomes available once that subscription has fully ended.`);
  } else {
    parts.push(explain(err));
  }
  const jump = h('button', {
    class: 'plain small', id: 'goto-billing-link', type: 'button',
    onclick: () => {
      const target = document.getElementById('billing');
      if (target) { target.scrollIntoView({ behavior: 'smooth' }); target.focus?.(); }
    },
  }, 'Go to Subscription');
  return h('div', { id: 'family-delete-billing-error', class: 'error', role: 'alert' }, h('p', {}, parts.join(' ')), jump);
}

function familyDeletedScreen(warning) {
  show(
    h('h1', { id: 'family-deleted-title', tabindex: '-1' }, 'Family account deleted'),
    warning ? h('p', { class: 'error', id: 'storage-purge-warning', role: 'alert' }, warning) : null,
    h('div', { class: 'card' },
      h('p', { id: 'family-deleted-text' }, 'Your family, children, lessons, answers, learning records, computers, and passkeys have been deleted from this server.'),
      h('p', { class: 'muted' }, 'Offline browsers keep any cached data until they reconnect and verify with the server or their storage is cleared. Any prior backups, downloaded exports, and Stripe billing records remain subject to their own retention policies.'),
      h('p', {}, h('a', { href: '#/', id: 'family-deleted-home' }, 'Return to home'))),
  );
  document.getElementById('family-deleted-title')?.focus();
}

export function openChildDeletePanel({ me, refresh }, child, triggerBtn) {
  document.getElementById('child-delete-dialog')?.remove();
  const panelError = h('p', { class: 'error', id: 'child-delete-error', role: 'alert' });
  const exportStatus = h('p', { class: 'ok', id: 'child-delete-export-status', role: 'status' });
  const close = () => {
    document.removeEventListener('keydown', onEsc);
    dialog.remove();
    triggerBtn?.focus();
  };
  const onEsc = (e) => { if (e.key === 'Escape') close(); };
  const submit = (legacy) => async (e) => act(e.currentTarget, panelError, async () => {
    const path = `/api/parent/children/${encodeURIComponent(child.id)}/delete`;
    const begin = await api('POST', `${path}/begin`, legacy ? { legacy: true } : {});
    const credential = await usePasskey(begin.publicKey);
    let res;
    try {
      res = await api('POST', `${path}/finish`, { challengeId: begin.challengeId, credential, confirmName: child.displayName });
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        panelError.textContent = 'Connection lost before confirmation arrived. Refresh this page to check whether the child was removed before trying again.';
        return;
      }
      throw err;
    }
    const purged = await purgeDeletedChild(res);
    storedWarning = purged.warning;
    close();
    await refresh();
  });

  const metaEl = h('p', { id: 'child-delete-meta', class: 'muted' },
    `Added ${when(child.createdAt)} · … · ID …${child.id.slice(-4)}`);
  const dialog = h('div', {
    class: 'card danger', id: 'child-delete-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'child-delete-title',
  },
  h('h3', { id: 'child-delete-title', tabindex: '-1' }, `Delete ${child.displayName}?`),
  metaEl,
  h('p', {}, 'This permanently erases this child’s lessons, answers, mastery records, and learning record on the server, and removes their saved copy in this browser once confirmed.'),
  h('p', { class: 'muted' }, 'Other approved browsers will clear saved offline work for this child after they reconnect and verify with the server, or if cleared locally. Any earlier backups and downloaded exports remain untouched.'),
  h('p', {}, h('button', {
    class: 'plain', id: 'child-delete-export', type: 'button',
    onclick: (e) => act(e.currentTarget, panelError, () => downloadExport(panelError, exportStatus)),
  }, 'Download family data first')),
  exportStatus,
  panelError,
  h('div', { class: 'row' },
    h('button', { id: 'confirm-child-delete', type: 'button', onclick: submit(false) }, 'Delete child with passkey'),
    canUseLegacy(me) ? h('button', { class: 'plain', id: 'confirm-child-delete-legacy', type: 'button', onclick: submit(true) }, 'Use passkey from before the update') : null,
    h('button', { class: 'plain', id: 'cancel-child-delete', type: 'button', onclick: close }, 'Cancel')));

  document.addEventListener('keydown', onEsc);
  const host = triggerBtn?.closest('.child') ?? document.getElementById('children-card');
  if (host) host.append(dialog);
  document.getElementById('child-delete-title')?.focus();
  Promise.all([api('GET', '/api/parent/packs'), api('GET', '/api/parent/child-lessons')]).then(([packsRes, libRes]) => {
    const oldCount = (packsRes.packs ?? []).filter((p) => p.children?.some((c) => c.id === child.id && c.state !== 'none')).length;
    const libCount = (libRes.lessons ?? []).filter((l) => l.childId === child.id).length;
    const n = oldCount + libCount;
    metaEl.textContent = `Added ${when(child.createdAt)} · ${n} ${n === 1 ? 'lesson' : 'lessons'} · ID …${child.id.slice(-4)}`;
  }).catch(() => {});
}

function buildFamilyDeletePanel(ctx, openerBtn) {
  const { me, forgetShownChild } = ctx;
  const errorBox = h('div', { id: 'family-delete-error-box' });
  const exportStatus = h('p', { class: 'ok', id: 'family-delete-export-status', role: 'status' });
  const phraseInput = h('input', { type: 'text', id: 'family-delete-phrase', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
  const close = () => {
    document.removeEventListener('keydown', onEsc);
    panel.remove();
    openerBtn?.focus();
  };
  const onEsc = (e) => { if (e.key === 'Escape') close(); };
  const submit = (legacy) => async (e) => {
    errorBox.replaceChildren();
    if (phraseInput.value !== FAMILY_CONFIRM_PHRASE) {
      errorBox.append(h('p', { class: 'error', role: 'alert' }, explain(new ApiError(400, 'confirmation_mismatch'))));
      return;
    }
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const begin = await api('POST', '/api/parent/family/delete/begin', legacy ? { legacy: true } : {});
      const credential = await usePasskey(begin.publicKey);
      const res = await api('POST', '/api/parent/family/delete/finish', {
        challengeId: begin.challengeId, credential, confirmText: phraseInput.value,
      });
      stopWatching();
      const purged = await purgeDeletedFamily({ familyId: res.familyId });
      supersede();
      forgetShownChild();
      document.removeEventListener('keydown', onEsc);
      familyDeletedScreen(purged.warning);
    } catch (err) {
      if (isSuperseded(err)) return;
      if (err instanceof ApiError && err.code === 'billing_active') errorBox.append(billingRefusalNode(err));
      else if (err instanceof ApiError && err.status === 0) errorBox.append(h('p', { class: 'error', role: 'alert' }, 'Connection lost before confirmation arrived. Refresh or sign in again to check whether your account still exists before trying again.'));
      else errorBox.append(h('p', { class: 'error', role: 'alert' }, explain(err)));
    } finally {
      btn.disabled = false;
    }
  };

  const panel = h('div', { id: 'family-delete-panel', role: 'dialog', 'aria-labelledby': 'family-delete-title' },
    h('h3', { id: 'family-delete-title', tabindex: '-1' }, 'Delete entire family account?'),
    h('p', {}, 'This permanently deletes all children, lessons, answers, learning records, computers, passkeys, recovery code, and parent game previews from this server.'),
    h('p', { class: 'muted' }, 'Unavailable or offline browsers keep any local data until cleared locally or verified on reconnect. Prior backups, downloaded exports, and Stripe billing records are not automatically erased.'),
    h('p', {}, h('button', {
      class: 'plain', id: 'family-delete-export', type: 'button',
      onclick: (e) => act(e.currentTarget, errorBox, () => downloadExport(errorBox, exportStatus)),
    }, 'Download family data first')),
    exportStatus,
    h('label', { for: 'family-delete-phrase' }, `Type ${FAMILY_CONFIRM_PHRASE} to confirm`),
    phraseInput,
    errorBox,
    h('div', { class: 'row' },
      h('button', { id: 'confirm-family-delete', type: 'button', onclick: submit(false) }, 'Delete family account with passkey'),
      canUseLegacy(me) ? h('button', { class: 'plain', id: 'confirm-family-delete-legacy', type: 'button', onclick: submit(true) }, 'Use passkey from before the update') : null,
      h('button', { class: 'plain', id: 'cancel-family-delete', type: 'button', onclick: close }, 'Cancel')));
  document.addEventListener('keydown', onEsc);
  return panel;
}

export function dataSafetyCards(ctx) {
  const { error } = ctx;
  const exportStatus = h('p', { class: 'ok', id: 'export-status', role: 'status' });
  const exportCard = h('section', { class: 'card', id: 'data-export-card' },
    h('h2', {}, 'Download family data'),
    h('p', {}, 'Download a JSON copy of your family’s children, lessons, answers, learning records, approved computer names, and billing summary.'),
    h('p', { class: 'muted' }, 'Temporary parent game previews, sign-in secrets, internal audit logs, and removed entry markers are not included.'),
    h('button', {
      class: 'plain', id: 'export-family-btn', type: 'button',
      onclick: (e) => act(e.currentTarget, error, () => downloadExport(error, exportStatus)),
    }, 'Download family data'),
    exportStatus);

  const panelHost = h('div', { id: 'family-delete-host' });
  const deleteCard = h('section', { class: 'card', id: 'delete-family-card' },
    h('h2', {}, 'Delete family account'),
    h('p', {}, 'Permanently delete this family account and all children’s records from this server.'),
    h('button', {
      class: 'plain', id: 'delete-family-btn', type: 'button',
      onclick: (e) => {
        const panel = buildFamilyDeletePanel(ctx, e.currentTarget);
        panelHost.replaceChildren(panel);
        document.getElementById('family-delete-title')?.focus();
      },
    }, 'Delete family account'),
    panelHost);

  return [exportCard, deleteCard];
}
