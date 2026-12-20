// AG-11 DS-1 through DS-6: Parent data export, child deletion, and family deletion UI.
import { api, apiBlob, ApiError, checkpoint, isSuperseded } from './api.js';
import { h, show, when, act, explain } from './ui.js';
import { usePasskey } from './passkey.js';
import { stopWatching } from './idle.js';
import { supersede, signInChangedElsewhere } from './identity.js';
import { purgeDeletedChild, purgeDeletedFamily, reconcileRoster } from './storage-purge.js';

const FAMILY_CONFIRM_PHRASE = 'DELETE MY FAMILY';
let storedWarning = null;
let activeClose = null;

export function takeStorageWarning() {
  const w = storedWarning;
  storedWarning = null;
  return w;
}

const day = (ms) => new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
const canUseLegacy = (me) => Boolean(me.devices?.some((d) => d.thisDevice && d.revokedAt === null) && me.passkeys?.some((p) => p.legacy));

function createFlowGuard(getNode, triggerBtn) {
  activeClose?.();
  const stillScreen = checkpoint();
  const state = { closed: false, submitted: false, abortCtrl: new AbortController() };
  let observer = null;
  const detach = () => {
    document.removeEventListener('keydown', onEsc);
    window.removeEventListener('hashchange', onHash);
    observer?.disconnect();
    observer = null;
  };
  const close = (force = false) => {
    if (state.closed || (!force && state.submitted)) return;
    state.closed = true;
    if (activeClose === forceClose) activeClose = null;
    state.abortCtrl.abort();
    detach();
    getNode()?.remove();
    if (!force) triggerBtn?.focus();
  };
  const forceClose = () => close(true);
  const onEsc = (e) => { if (e.key === 'Escape' && !state.submitted) close(false); };
  const onHash = () => close(false);
  document.addEventListener('keydown', onEsc);
  window.addEventListener('hashchange', onHash);
  const appRoot = document.getElementById('app');
  if (appRoot && typeof MutationObserver === 'function') {
    observer = new MutationObserver(() => {
      const node = getNode();
      if (node && !node.isConnected) forceClose();
    });
    observer.observe(appRoot, { childList: true, subtree: true });
  }
  activeClose = forceClose;
  return {
    get closed() { return state.closed; },
    get submitted() { return state.submitted; },
    abortCtrl: state.abortCtrl,
    markSubmitted() { state.submitted = true; },
    clearSubmitted() { state.submitted = false; },
    close: () => close(false),
    forceClose,
    isAlive() {
      const node = getNode();
      if (state.closed || !node?.isConnected || signInChangedElsewhere()) return false;
      try { stillScreen(); return true; } catch { return false; }
    },
  };
}

async function downloadExport(errorEl, statusEl) {
  const stillWanted = checkpoint();
  const checkFresh = () => {
    stillWanted();
    if (signInChangedElsewhere()) throw new ApiError(409, 'superseded');
  };
  if (statusEl?.isConnected) statusEl.textContent = '';
  const { blob, filename } = await apiBlob('/api/parent/export');
  checkFresh();
  const url = URL.createObjectURL(blob);
  try {
    const a = h('a', { href: url, download: filename, hidden: true });
    document.body.append(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (statusEl?.isConnected) statusEl.textContent = `Downloaded ${filename}.`;
  if (errorEl?.isConnected) errorEl.textContent = '';
}

function billingRefusalNode(err) {
  const data = err.data ?? {};
  const text = (data.scheduledCancel && data.endsAt)
    ? `Your Stripe subscription is scheduled to end on ${day(data.endsAt)}. Deleting your family account becomes available once that subscription has fully ended.`
    : explain(err);
  const jump = h('button', {
    class: 'plain small', id: 'goto-billing-link', type: 'button',
    onclick: () => {
      const target = document.getElementById('billing');
      if (target) { target.scrollIntoView({ behavior: 'smooth' }); target.focus?.(); }
    },
  }, 'Go to Subscription');
  return h('div', { id: 'family-delete-billing-error', class: 'error', role: 'alert' }, h('p', {}, text), jump);
}

/**
 * Why deleting the family was refused. Where payments are off, nothing asked Stripe: the server could
 * not finish its check of an earlier payment record, so Stripe is not blamed for it.
 */
export function deleteRefusalText(err) {
  // The server's reason at this moment decides, not what this page knew when it was opened: payments
  // may have been switched on or off since.
  if (err instanceof ApiError && err.code === 'billing_unavailable' && err.data?.reason === 'payments_off') {
    return 'This computer cannot finish the account check. Nothing was deleted. Ask the person who manages this computer for help.';
  }
  return explain(err);
}

/** Stripe's records are named only where payments are on (`me.billing`). */
const andStripe = (billing) => (billing ? ', and Stripe billing records' : '');
const keptElsewhere = (billing) => (billing ? 'Prior backups, downloaded exports' : 'Prior backups and downloaded exports');

function familyDeletedScreen(warning, billing) {
  show(
    h('h1', { id: 'family-deleted-title', tabindex: '-1' }, 'Family account deleted'),
    warning ? h('p', { class: 'error', id: 'storage-purge-warning', role: 'alert' }, warning) : null,
    h('div', { class: 'card' },
      h('p', { id: 'family-deleted-text' }, 'Your family, children, lessons, answers, learning records, computers, and passkeys have been deleted from this server.'),
      h('p', { class: 'muted' }, `Offline browsers keep any cached data until they reconnect and verify with the server or their storage is cleared. Any ${keptElsewhere(billing).toLowerCase()}${andStripe(billing)} remain subject to their own retention policies.`),
      h('p', {}, h('a', { href: '#/', id: 'family-deleted-home' }, 'Return to home'))),
  );
  document.getElementById('family-deleted-title')?.focus();
}

function familyUncertainScreen(render) {
  show(
    h('div', { id: 'family-delete-uncertain-screen' },
      h('h1', { id: 'family-delete-uncertain-title', tabindex: '-1' }, 'Account deletion status unknown'),
      h('div', { class: 'card' },
        h('p', { id: 'family-delete-uncertain-text', role: 'alert' },
          'Connection was lost before confirmation arrived. Your previous dashboard view has been cleared, and local offline data has been preserved until your account status can be verified.'),
        h('button', {
          id: 'family-uncertain-check', type: 'button',
          onclick: () => { location.hash = '#/parent'; return render(); },
        }, 'Sign in to check'))),
  );
  document.getElementById('family-delete-uncertain-title')?.focus();
}

function childUncertainScreen(render) {
  show(
    h('div', { id: 'child-delete-uncertain-screen' },
      h('h1', { id: 'delete-uncertain-title', tabindex: '-1' }, 'Could not confirm whether this child was removed'),
      h('div', { class: 'card' },
        h('p', { role: 'alert' }, 'Connection was lost before confirmation arrived. Local offline data was kept unchanged until the server roster can be checked.'),
        h('button', { id: 'child-uncertain-check', type: 'button', onclick: () => render() }, 'Check account status'))),
  );
  document.getElementById('delete-uncertain-title')?.focus();
}

async function handleLostChildReply(guard, { me, refresh, render, forgetShownChild }) {
  guard.forceClose();
  supersede();
  forgetShownChild();
  const checkStill = checkpoint();
  show(h('h1', { id: 'delete-verifying-title', tabindex: '-1' }, 'Checking account status…'));
  try {
    const fresh = await api('GET', '/api/parent/me', undefined, { anyScreen: true });
    checkStill();
    if (fresh?.family !== me.family) { childUncertainScreen(render); return; }
    const reconciled = await reconcileRoster({ familyId: fresh.family, liveChildIds: fresh.children.map((k) => k.id), still: checkStill });
    if (reconciled.warning) storedWarning = reconciled.warning;
    await refresh();
  } catch (err) {
    if (isSuperseded(err)) return;
    childUncertainScreen(render);
  }
}

function handleLostFamilyReply(guard, { render, forgetShownChild }) {
  guard.forceClose();
  stopWatching();
  supersede();
  forgetShownChild();
  familyUncertainScreen(render);
}

function createDeleteControls({ me, guard, errorEl, exportId, cancelId, primaryId, primaryLabel, legacyId }) {
  const exportStatus = h('p', { class: 'ok', id: `${exportId}-status`, role: 'status' });
  const statusEl = h('p', { class: 'muted', id: statusIdOf(primaryId), role: 'status' });
  const exportBtn = h('button', {
    class: 'plain', id: exportId, type: 'button',
    onclick: (e) => act(e.currentTarget, errorEl, () => downloadExport(errorEl, exportStatus)),
  }, 'Download family data first');
  const cancelBtn = h('button', { class: 'plain', id: cancelId, type: 'button', onclick: () => guard.close() }, 'Cancel');
  const primaryBtn = h('button', { id: primaryId, type: 'button' }, primaryLabel);
  const legacyBtn = canUseLegacy(me)
    ? h('button', { class: 'plain', id: legacyId, type: 'button' }, 'Use passkey from before the update')
    : null;
  const setInFlight = (busy) => {
    primaryBtn.disabled = busy;
    if (legacyBtn) legacyBtn.disabled = busy;
    exportBtn.disabled = busy;
  };
  const bindSubmit = (makeHandler) => {
    primaryBtn.addEventListener('click', makeHandler(false));
    legacyBtn?.addEventListener('click', makeHandler(true));
  };
  return { exportStatus, statusEl, exportBtn, cancelBtn, primaryBtn, legacyBtn, setInFlight, bindSubmit };
}

function statusIdOf(primaryId) {
  return primaryId === 'confirm-child-delete' ? 'child-delete-status' : 'family-delete-status';
}

export function openChildDeletePanel(ctx, child, triggerBtn) {
  const { me, refresh } = ctx;
  document.getElementById('child-delete-dialog')?.remove();
  let dialogEl = null;
  const guard = createFlowGuard(() => dialogEl, triggerBtn);
  const panelError = h('p', { class: 'error', id: 'child-delete-error', role: 'alert' });
  const ui = createDeleteControls({
    me, guard, errorEl: panelError,
    exportId: 'child-delete-export', cancelId: 'cancel-child-delete',
    primaryId: 'confirm-child-delete', primaryLabel: 'Delete child with passkey',
    legacyId: 'confirm-child-delete-legacy',
  });

  ui.bindSubmit((legacy) => async () => {
    panelError.textContent = '';
    ui.setInFlight(true);
    try {
      const path = `/api/parent/children/${encodeURIComponent(child.id)}/delete`;
      const begin = await api('POST', `${path}/begin`, { confirmName: child.displayName, ...(legacy ? { legacy: true } : {}) });
      if (!guard.isAlive()) return;
      if (begin.childId !== child.id || begin.targetName !== child.displayName) {
        panelError.textContent = explain(new ApiError(409, 'target_changed'));
        return;
      }
      const credential = await usePasskey(begin.publicKey, { signal: guard.abortCtrl.signal });
      if (!guard.isAlive()) return;
      guard.markSubmitted();
      ui.cancelBtn.disabled = true;
      ui.statusEl.textContent = 'Removing child…';
      let res;
      try {
        res = await api('POST', `${path}/finish`, { challengeId: begin.challengeId, credential, confirmName: child.displayName });
      } catch (err) {
        if (err instanceof ApiError && err.status === 0) { await handleLostChildReply(guard, ctx); return; }
        throw err;
      }
      if (isSuperseded(res)) return;
      if (res?.deleted !== true || res.familyId !== me.family || res.childId !== child.id || typeof res.clearedLegacyOwner !== 'boolean') {
        await handleLostChildReply(guard, ctx);
        return;
      }
      const purged = await purgeDeletedChild(res);
      storedWarning = purged.warning;
      guard.forceClose();
      await refresh();
    } catch (err) {
      if (guard.closed && err?.name === 'AbortError') return;
      if (isSuperseded(err) || guard.closed) return;
      guard.clearSubmitted();
      ui.cancelBtn.disabled = false;
      ui.statusEl.textContent = '';
      panelError.textContent = explain(err);
    } finally {
      if (!guard.closed && !guard.submitted) ui.setInFlight(false);
    }
  });

  dialogEl = h('div', {
    class: 'card danger', id: 'child-delete-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'child-delete-title',
  },
  h('h3', { id: 'child-delete-title', tabindex: '-1' }, `Delete ${child.displayName}?`),
  h('p', { id: 'child-delete-meta', class: 'muted' }, `Added ${when(child.createdAt)} · … · ID …${child.id.slice(-4)}`),
  h('p', {}, 'This permanently erases this child’s lessons, answers, mastery records, and learning record on the server, and removes their saved copy in this browser once confirmed.'),
  h('p', { class: 'muted' }, 'Other approved browsers will clear saved offline work for this child after they reconnect and verify with the server, or if cleared locally. Any earlier backups and downloaded exports remain untouched.'),
  h('p', {}, ui.exportBtn),
  ui.exportStatus,
  ui.statusEl,
  panelError,
  h('div', { class: 'row' }, ui.primaryBtn, ui.legacyBtn, ui.cancelBtn));
  (document.getElementById('app') ?? document.body).append(dialogEl);
  document.getElementById('child-delete-title')?.focus();
}

function buildFamilyDeletePanel(ctx, openerBtn) {
  const { me, forgetShownChild } = ctx;
  let panelEl = null;
  const guard = createFlowGuard(() => panelEl, openerBtn);
  const errorBox = h('div', { id: 'family-delete-error-box' });
  const phraseInput = h('input', { type: 'text', id: 'family-delete-phrase', autocomplete: 'off', spellcheck: 'false', maxlength: '40' });
  const ui = createDeleteControls({
    me, guard, errorEl: errorBox,
    exportId: 'family-delete-export', cancelId: 'cancel-family-delete',
    primaryId: 'confirm-family-delete', primaryLabel: 'Delete family account with passkey',
    legacyId: 'confirm-family-delete-legacy',
  });

  ui.bindSubmit((legacy) => async () => {
    errorBox.replaceChildren();
    if (phraseInput.value !== FAMILY_CONFIRM_PHRASE) {
      errorBox.append(h('p', { class: 'error', role: 'alert' }, explain(new ApiError(400, 'confirmation_mismatch'))));
      return;
    }
    ui.setInFlight(true);
    try {
      const begin = await api('POST', '/api/parent/family/delete/begin', legacy ? { legacy: true } : {});
      if (!guard.isAlive()) return;
      const credential = await usePasskey(begin.publicKey, { signal: guard.abortCtrl.signal });
      if (!guard.isAlive()) return;
      guard.markSubmitted();
      ui.cancelBtn.disabled = true;
      phraseInput.disabled = true;
      ui.statusEl.textContent = 'Deleting family account…';
      let res;
      try {
        res = await api('POST', '/api/parent/family/delete/finish', {
          challengeId: begin.challengeId, credential, confirmText: phraseInput.value,
        });
      } catch (err) {
        if (err instanceof ApiError && err.status === 0) { handleLostFamilyReply(guard, ctx); return; }
        throw err;
      }
      if (isSuperseded(res)) return;
      if (res?.deleted !== true || res.familyId !== me.family) {
        handleLostFamilyReply(guard, ctx);
        return;
      }
      stopWatching();
      const purged = await purgeDeletedFamily({ familyId: res.familyId });
      supersede();
      forgetShownChild();
      guard.forceClose();
      familyDeletedScreen(purged.warning, ctx.me.billing);
    } catch (err) {
      if (guard.closed && err?.name === 'AbortError') return;
      if (isSuperseded(err) || guard.closed) return;
      guard.clearSubmitted();
      ui.cancelBtn.disabled = false;
      phraseInput.disabled = false;
      ui.statusEl.textContent = '';
      if (err instanceof ApiError && err.code === 'billing_active') errorBox.append(billingRefusalNode(err));
      else errorBox.append(h('p', { class: 'error', role: 'alert' }, deleteRefusalText(err)));
    } finally {
      if (!guard.closed && !guard.submitted) ui.setInFlight(false);
    }
  });

  panelEl = h('div', { id: 'family-delete-panel', role: 'dialog', 'aria-labelledby': 'family-delete-title' },
    h('h3', { id: 'family-delete-title', tabindex: '-1' }, 'Delete entire family account?'),
    h('p', {}, 'This permanently deletes all children, lessons, answers, learning records, computers, passkeys, recovery code, and parent game previews from this server.'),
    h('p', { class: 'muted' }, `Unavailable or offline browsers keep any local data until cleared locally or verified on reconnect. ${keptElsewhere(ctx.me.billing)}${andStripe(ctx.me.billing)} are not automatically erased.`),
    h('p', {}, ui.exportBtn),
    ui.exportStatus,
    h('label', { for: 'family-delete-phrase' }, `Type ${FAMILY_CONFIRM_PHRASE} to confirm`),
    phraseInput,
    ui.statusEl,
    errorBox,
    h('div', { class: 'row' }, ui.primaryBtn, ui.legacyBtn, ui.cancelBtn));
  return panelEl;
}

export function dataSafetyCards(ctx) {
  const { error } = ctx;
  const exportStatus = h('p', { class: 'ok', id: 'export-status', role: 'status' });
  const exportCard = h('section', { class: 'card', id: 'data-export-card' },
    h('h2', {}, 'Download family data'),
    h('p', {}, ctx.me.billing
      ? 'Download a JSON copy of your family’s children, lessons, answers, learning records, approved computer names, and billing summary.'
      : 'Download a JSON copy of your family’s children, lessons, answers, learning records, and approved computer names.'),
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
