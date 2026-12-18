// AG-11 DS-1: Confirmed, target-specific browser cleanup for deleted children and families.
// Never infers deletion from ambiguous signals (role: null, deviceApproved: false, 403 device_not_approved,
// or lost HTTP replies). Purges only on confirmed 200 OK deletion responses or on a fresh 200 OK
// complete roster proven to belong to the exact family (res.family === familyId).
import { checkpoint, isSuperseded } from './api.js';
import { announceSignInChange, clearSignedOutMark, rememberedIdentity, settleSignOut } from './identity.js';
import { purgeOwnerQueue, purgeFamilyQueue } from './queue-store.js';

const LESSON_PREFIX = 'gek_lesson_v1:';
const OUTBOX_PREFIX = 'gek_outbox_v1:';
const LEGACY_KEYS = ['gek_lesson_v1', 'gek_outbox_v1'];
const PLAY_PREFIX = 'gek_play_ref_v1:parent:';

function safeJson(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function removeKeysBy(storage, predicate, warnings) {
  try {
    const matches = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && predicate(k)) matches.push(k);
    }
    for (const k of matches) storage.removeItem(k);
  } catch {
    warnings.push('storage-unavailable');
  }
}

function removeExactKeys(storage, keys, warnings) {
  for (const k of keys) {
    try { storage.removeItem(k); } catch { warnings.push('storage-unavailable'); }
  }
}

function clearIdentityIf(matchFn, warnings) {
  try {
    const rawId = localStorage.getItem('gek_identity_v1');
    const id = rawId ? safeJson(rawId) : null;
    if (id && matchFn(id.family, id.child, id.session)) {
      if (typeof id.session === 'string') settleSignOut(id.session);
      localStorage.removeItem('gek_identity_v1');
    }
    const rawMark = localStorage.getItem('gek_signed_out_v1');
    const mark = rawMark ? safeJson(rawMark) : null;
    const [markFam, markChild] = typeof mark?.of === 'string' ? mark.of.split('.') : [null, null];
    if (mark && (matchFn(markFam, markChild, mark.session) || matchFn(id?.family, id?.child, mark.session))) {
      clearSignedOutMark();
    }
  } catch {
    warnings.push('storage-unavailable');
  }
}

/**
 * Purge local browser data for one confirmed-deleted child (`200 OK { deleted: true, ... }`).
 * Unlabelled legacy keys (`gek_lesson_v1`, `gek_outbox_v1`) are cleared ONLY when `clearedLegacyOwner` is true.
 */
export async function purgeDeletedChild({ familyId, childId, clearedLegacyOwner = false, announce = true }) {
  const still = checkpoint();
  const warnings = [];
  const ownerKey = `${familyId}.${childId}`;
  still();
  removeExactKeys(localStorage, [`${LESSON_PREFIX}${ownerKey}`, `${OUTBOX_PREFIX}${ownerKey}`], warnings);
  if (clearedLegacyOwner) removeExactKeys(localStorage, LEGACY_KEYS, warnings);
  clearIdentityIf((f, ch) => f === familyId && ch === childId, warnings);
  try {
    still();
    await purgeOwnerQueue(ownerKey);
  } catch (err) {
    if (isSuperseded(err)) throw err;
    warnings.push('queue-unavailable');
  }
  if (announce) announceSignInChange();
  return { ok: warnings.length === 0, warning: warnings.length ? 'The child was deleted on the server, but some offline browser data could not be removed cleanly.' : null };
}

/**
 * Purge local browser data for one confirmed-deleted family (`200 OK { deleted: true, familyId }`).
 * Preserves operator preview refs (`gek_play_ref_v1:operator:*`) and all other-family data.
 */
export async function purgeDeletedFamily({ familyId }) {
  const still = checkpoint();
  const warnings = [];
  still();
  const famPrefix = `${familyId}.`;
  removeKeysBy(localStorage, (k) => k.startsWith(`${LESSON_PREFIX}${famPrefix}`) || k.startsWith(`${OUTBOX_PREFIX}${famPrefix}`), warnings);
  removeKeysBy(sessionStorage, (k) => k.startsWith(`${PLAY_PREFIX}${familyId}:`), warnings);
  clearIdentityIf((f) => f === familyId, warnings);
  try {
    still();
    await purgeFamilyQueue(familyId);
  } catch (err) {
    if (isSuperseded(err)) throw err;
    warnings.push('queue-unavailable');
  }
  announceSignInChange();
  return { ok: warnings.length === 0, warning: warnings.length ? 'Your family account was deleted on the server, but some offline browser data could not be removed cleanly.' : null };
}

/**
 * Called ONLY after a fresh `200 OK` complete roster whose `family` matches `familyId`.
 * Removes locally stored offline data for any child of that family omitted from `liveChildIds`.
 */
export async function reconcileRoster({ familyId, liveChildIds }) {
  if (typeof familyId !== 'string' || !Array.isArray(liveChildIds)) return;
  const still = checkpoint();
  const live = new Set(liveChildIds);
  const removedChildren = new Set();
  const prefix = `${familyId}.`;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i) ?? '';
      for (const base of [LESSON_PREFIX, OUTBOX_PREFIX]) {
        if (k.startsWith(`${base}${prefix}`)) {
          const childId = k.slice(base.length + prefix.length);
          if (childId && !live.has(childId)) removedChildren.add(childId);
        }
      }
    }
    const id = rememberedIdentity();
    if (id && id.family === familyId && !live.has(id.child)) removedChildren.add(id.child);
  } catch { return; }

  for (const childId of removedChildren) {
    try {
      still();
      await purgeDeletedChild({ familyId, childId, clearedLegacyOwner: false, announce: false });
    } catch (err) {
      if (isSuperseded(err)) return;
    }
  }
}
