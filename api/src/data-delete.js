// AG-11 DS-2 / DS-3 / DS-4: Child deletion and family account deletion with passkey
// reauthentication, transaction-scoped `deletion_auth`, exact historical audit matching, and billing check.
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { newChallenge, loginOptions, WebAuthnError } from './webauthn.js';
import { idleEnded } from './parent-idle.js';
import { scoped, shared } from './scope.js';
import { withVerifiedBillingForDelete } from './data-delete-billing.js';

const CHALLENGE_MS = 5 * 60 * 1000;
const FAMILY_CONFIRM_PHRASE = 'DELETE MY FAMILY';
const CHILD_ID = /^[A-Za-z0-9_-]{8,64}$/;
const LEGACY_SUFFIX_RE = /^.+ v\d+(?: [0-9a-f]{12})? for ([A-Za-z0-9_-]{8,64})$/;
const LEGACY_GAME_RE = /^.+ v\d+ for ([A-Za-z0-9_-]{8,64}): .+$/;
const LEGACY_AUDIT_EVENTS = [
  'lesson_carried_over', 'lesson_approved', 'lesson_stopped', 'lesson_brought_back',
  'child_lesson_given', 'child_lesson_stopped', 'child_lesson_brought_back', 'child_game_chosen',
];

function matchedChildIdForLegacyAudit(row) {
  if (typeof row.detail !== 'string') return null;
  const re = row.event === 'child_game_chosen' ? LEGACY_GAME_RE : LEGACY_SUFFIX_RE;
  return re.exec(row.detail)?.[1] ?? null;
}

async function legacyPasskeysForDevice(c, q) {
  if (!c.device || c.device.familyId !== c.session.familyId) return [];
  return (await q.all('SELECT id FROM passkey WHERE family_id = @family AND owner = \'family\' AND legacy = 1 ORDER BY created_at')).map((r) => r.id);
}

function requireLedger(c) {
  const ledger = c.env?.deletionLedger;
  if (!ledger || typeof ledger.stage !== 'function' || typeof ledger.commit !== 'function' || typeof ledger.rollback !== 'function') {
    throw new HttpError(503, 'deletion_ledger_unavailable');
  }
  return ledger;
}

async function readLedgerMeta(s) {
  const meta = await s.first('SELECT manifest_id, committed_count, last_op_id FROM deletion_ledger_meta WHERE id = 1');
  if (!meta) throw new HttpError(503, 'deletion_ledger_unavailable');
  return meta;
}

async function stageLedger(ledger, params) {
  try {
    return await ledger.stage(params);
  } catch {
    throw new HttpError(503, 'deletion_ledger_unavailable');
  }
}

async function settleLedger(c, fn) {
  try {
    await fn();
  } catch (err) {
    c.env?.log?.(`deletion ledger update failed: ${err.message}`);
  }
}

async function verifyDeleteChallenge(c, q, verifySignIn, { action, childId }) {
  const { challengeId } = c.body ?? {};
  if (typeof challengeId !== 'string' || challengeId.length === 0 || challengeId.length > 64) {
    throw new HttpError(400, 'invalid_request', { field: 'challengeId' });
  }
  const dc = await q.first(
    `UPDATE delete_challenge SET used_at = ?
      WHERE id = ? AND family_id = @family AND action = ? AND used_at IS NULL AND expires_at > ?
        AND bound_session = ? AND ((child_id IS NULL AND ? IS NULL) OR child_id = ?)
     RETURNING *`,
    c.now, challengeId, action, c.now, c.session.tokenHash, childId, childId,
  );
  if (!dc) throw new HttpError(400, 'challenge_invalid');
  let verified;
  try {
    verified = await verifySignIn(
      c,
      { challenge: dc.challenge, family_id: dc.family_id, data: dc.legacy_ids },
      { owner: 'family', legacy: dc.legacy_ids !== null },
    );
  } catch (err) {
    if (!(err instanceof WebAuthnError)) throw err;
    throw new HttpError(401, 'passkey_rejected');
  }
  if (verified.passkey.family_id !== c.session.familyId) throw new HttpError(401, 'passkey_rejected');
  return { dc, verified };
}

function throttleDeleteStmts(s, keys) {
  return keys.map((key) => s.stmt('DELETE FROM throttle WHERE key = ?', key));
}

function chunkedAuditDeleteStmts(q, ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const marks = chunk.map(() => '?').join(', ');
    out.push(q.stmt(`DELETE FROM audit_event WHERE family_id = @family AND id IN (${marks})`, ...chunk));
  }
  return out;
}

async function beginChildDelete(c) {
  const childId = c.params.id;
  if (!CHILD_ID.test(childId)) throw new HttpError(404, 'not_found');
  const confirmName = c.body?.confirmName;
  if (typeof confirmName !== 'string' || confirmName.length === 0) throw new HttpError(400, 'confirmation_mismatch');

  const q = scoped(c.db, { familyId: c.session.familyId });
  const child = await q.first('SELECT id, display_name FROM child WHERE id = ? AND family_id = @family', childId);
  if (!child) throw new HttpError(404, 'not_found');
  if (child.display_name !== confirmName) throw new HttpError(409, 'target_changed');

  const useLegacy = c.body?.legacy === true;
  const legacyIds = await legacyPasskeysForDevice(c, q);
  if (useLegacy && legacyIds.length === 0) throw new HttpError(409, 'no_legacy_passkey');

  const id = randomToken(16);
  const challenge = newChallenge();
  const liveNow = c.clock();
  const idleCutoff = liveNow - c.config.parentIdleMs;
  const res = await q.run(
    `INSERT INTO delete_challenge
       (id, action, family_id, child_id, target_name, bound_session, challenge, legacy_ids, created_at, expires_at, used_at)
     SELECT ?, 'child-delete', ch.family_id, ch.id, ch.display_name, ?, ?, ?, ?, ?, NULL
       FROM child ch
       JOIN session s ON s.token_hash = ? AND s.family_id = ch.family_id AND s.role = 'parent'
         AND s.expires_at > ? AND COALESCE(s.active_at, s.created_at) > ?
      WHERE ch.family_id = @family AND ch.id = ? AND ch.display_name = ?`,
    id, c.session.tokenHash, challenge, useLegacy ? JSON.stringify(legacyIds) : null, c.now, c.now + CHALLENGE_MS,
    c.session.tokenHash, liveNow, idleCutoff, childId, confirmName,
  );
  if (res.changes !== 1) {
    const after = await q.first('SELECT display_name FROM child WHERE id = ? AND family_id = @family', childId);
    if (!after) throw new HttpError(404, 'not_found');
    if (after.display_name !== confirmName) throw new HttpError(409, 'target_changed');
    throw new HttpError(401, 'not_signed_in');
  }
  return {
    challengeId: id,
    publicKey: loginOptions({ config: c.config, challenge, credentialIds: useLegacy ? legacyIds : [] }),
    hasLegacyPasskey: legacyIds.length > 0,
    childId,
    targetName: confirmName,
  };
}

function buildChildDeleteBatch(c, q, s, { dc, verified, childId, confirmName, legacyAuditIds, throttleKeys, liveNow, idleCutoff, manifestId, opId }) {
  return [
    q.stmt(
      `INSERT INTO deletion_auth (id, kind, family_id, child_id)
       VALUES (1, 'child',
         (SELECT ch.family_id
            FROM child ch
            JOIN delete_challenge d ON d.id = ? AND d.family_id = ch.family_id AND d.action = 'child-delete'
              AND d.child_id = ch.id AND d.used_at = ? AND d.expires_at > ?
            JOIN session s ON s.token_hash = d.bound_session AND s.family_id = ch.family_id AND s.role = 'parent'
              AND s.expires_at > ? AND COALESCE(s.active_at, s.created_at) > ?
            JOIN deletion_ledger_meta m ON m.id = 1 AND m.manifest_id = ?
           WHERE ch.family_id = @family AND ch.id = ? AND ch.display_name = d.target_name AND d.target_name = ?),
         ?)`,
      dc.id, dc.used_at, liveNow, liveNow, idleCutoff, manifestId, childId, confirmName, childId,
    ),
    q.stmt('UPDATE passkey SET sign_count = ?, last_used_at = ? WHERE id = ? AND family_id = @family', verified.signCount, liveNow, verified.passkey.id),
    q.stmt(
      `UPDATE approval_request SET retired_at = ?, pairs = 0, payload_sha256 = 'retired'
        WHERE family_id = @family AND retired_at IS NULL
          AND EXISTS (SELECT 1 FROM approval_request_pair p WHERE p.family_id = @family AND p.request_id = approval_request.id AND p.child_id = ?)`,
      liveNow, childId,
    ),
    q.stmt('DELETE FROM approval_request_pair WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM session_switch WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM session_switch_refused WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM attempt WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM mastery_day WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM mastery WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM review_schedule WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM activity_log WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM learning_session WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM record_entry WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM worksheet_try WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM worksheet_draft WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM story_scene_tries WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM story_progress WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_resume_pass WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_try WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_hint WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_item WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_start_key WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_game_sitting WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_lesson_game WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_library_lesson WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM child_lesson WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM session WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM delete_challenge WHERE family_id = @family AND child_id = ?', childId),
    q.stmt('DELETE FROM audit_event WHERE family_id = @family AND child_id = ?', childId),
    ...chunkedAuditDeleteStmts(q, legacyAuditIds),
    ...throttleDeleteStmts(s, throttleKeys),
    q.stmt('UPDATE family SET legacy_owner_child_id = NULL, legacy_owner_retired = 1 WHERE id = @family AND legacy_owner_child_id = ?', childId),
    q.stmt('DELETE FROM child WHERE family_id = @family AND id = ?', childId),
    q.stmt('INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) VALUES (@family, NULL, ?, \'child_deleted\', \'parent\', NULL, NULL)', liveNow),
    s.stmt('UPDATE deletion_ledger_meta SET committed_count = committed_count + 1, last_op_id = ? WHERE id = 1 AND manifest_id = ?', opId, manifestId),
    s.stmt('DELETE FROM deletion_auth WHERE id = 1'),
  ];
}

async function finishChildDelete(c, verifySignIn) {
  const childId = c.params.id;
  if (!CHILD_ID.test(childId)) throw new HttpError(404, 'not_found');
  const confirmName = c.body?.confirmName;
  if (typeof confirmName !== 'string' || confirmName.length === 0) throw new HttpError(400, 'confirmation_mismatch');

  const q = scoped(c.db, { familyId: c.session.familyId });
  const existing = await q.first('SELECT id, display_name FROM child WHERE id = ? AND family_id = @family', childId);
  if (!existing) throw new HttpError(404, 'not_found');

  const { dc, verified } = await verifyDeleteChallenge(c, q, verifySignIn, { action: 'child-delete', childId });
  if (confirmName !== dc.target_name) throw new HttpError(400, 'confirmation_mismatch');
  if (existing.display_name !== dc.target_name) throw new HttpError(409, 'target_changed');

  const ledger = requireLedger(c);
  const familyRow = await q.first('SELECT legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = @family');
  const clearedLegacyOwner = familyRow?.legacy_owner_retired === 0 && familyRow?.legacy_owner_child_id === childId;
  const legacyMarks = LEGACY_AUDIT_EVENTS.map(() => '?').join(', ');
  const legacyAuditRows = await q.all(
    `SELECT id, event, detail FROM audit_event WHERE family_id = @family AND child_id IS NULL AND event IN (${legacyMarks})`,
    ...LEGACY_AUDIT_EVENTS,
  );
  const legacyAuditIds = legacyAuditRows.filter((r) => matchedChildIdForLegacyAudit(r) === childId).map((r) => r.id);
  const devices = await q.all('SELECT id FROM device WHERE family_id = @family');
  const throttleKeys = devices.map((d) => `student:${d.id}:${childId}`);
  const s = shared(c.db);
  const meta = await readLedgerMeta(s);

  const pending = await stageLedger(ledger, {
    kind: 'child',
    id: childId,
    at: c.clock(),
    expectedManifestId: meta.manifest_id,
    minCommittedCount: meta.committed_count,
    expectedLastOpId: meta.last_op_id,
  });
  try {
    const atWrite = c.clock();
    const idleCutoff = atWrite - c.config.parentIdleMs;
    await q.batch(buildChildDeleteBatch(c, q, s, {
      dc, verified, childId, confirmName, legacyAuditIds, throttleKeys,
      liveNow: atWrite, idleCutoff, manifestId: meta.manifest_id, opId: pending.opId,
    }));
  } catch (err) {
    await settleLedger(c, () => ledger.rollback(pending.opId, c.clock(), { expectedManifestId: meta.manifest_id }));
    if (!/constraint/i.test(String(err?.message))) throw err;
    const stillChild = await q.first('SELECT display_name FROM child WHERE id = ? AND family_id = @family', childId);
    if (!stillChild) throw new HttpError(404, 'not_found');
    if (stillChild.display_name !== dc.target_name) throw new HttpError(409, 'target_changed');
    throw new HttpError(409, 'delete_refused');
  }
  await settleLedger(c, () => ledger.commit(pending.opId, c.clock(), { expectedManifestId: meta.manifest_id }));
  return { deleted: true, familyId: c.session.familyId, childId, clearedLegacyOwner };
}

async function beginFamilyDelete(c) {
  const q = scoped(c.db, { familyId: c.session.familyId });
  const useLegacy = c.body?.legacy === true;
  const legacyIds = await legacyPasskeysForDevice(c, q);
  if (useLegacy && legacyIds.length === 0) throw new HttpError(409, 'no_legacy_passkey');

  const id = randomToken(16);
  const challenge = newChallenge();
  const liveNow = c.clock();
  const idleCutoff = liveNow - c.config.parentIdleMs;
  const res = await q.run(
    `INSERT INTO delete_challenge
       (id, action, family_id, child_id, target_name, bound_session, challenge, legacy_ids, created_at, expires_at, used_at)
     SELECT ?, 'family-delete', f.id, NULL, ?, ?, ?, ?, ?, ?, NULL
       FROM family f
       JOIN session s ON s.token_hash = ? AND s.family_id = f.id AND s.role = 'parent'
         AND s.expires_at > ? AND COALESCE(s.active_at, s.created_at) > ?
      WHERE f.id = @family`,
    id, FAMILY_CONFIRM_PHRASE, c.session.tokenHash, challenge, useLegacy ? JSON.stringify(legacyIds) : null, c.now, c.now + CHALLENGE_MS,
    c.session.tokenHash, liveNow, idleCutoff,
  );
  if (res.changes !== 1) throw new HttpError(401, 'not_signed_in');
  return {
    challengeId: id,
    publicKey: loginOptions({ config: c.config, challenge, credentialIds: useLegacy ? legacyIds : [] }),
    hasLegacyPasskey: legacyIds.length > 0,
    confirmPhrase: FAMILY_CONFIRM_PHRASE,
  };
}

function buildFamilyDeleteBatch(q, s, { dc, turn, hints, throttleKeys, liveNow, idleCutoff, manifestId, opId }) {
  return [
    q.stmt(
      `INSERT INTO deletion_auth (id, kind, family_id, child_id)
       VALUES (1, 'family',
         (SELECT f.id
            FROM family f
            JOIN delete_challenge d ON d.id = ? AND d.family_id = f.id AND d.action = 'family-delete'
              AND d.child_id IS NULL AND d.used_at = ? AND d.expires_at > ?
            JOIN session s ON s.token_hash = d.bound_session AND s.family_id = f.id AND s.role = 'parent'
              AND s.expires_at > ? AND COALESCE(s.active_at, s.created_at) > ?
            JOIN family_billing fb ON fb.family_id = f.id AND fb.turn = ? AND fb.turn_until > ? AND fb.hints = ?
            JOIN deletion_ledger_meta m ON m.id = 1 AND m.manifest_id = ?
           WHERE f.id = @family),
         NULL)`,
      dc.id, dc.used_at, liveNow, liveNow, idleCutoff, turn, liveNow, hints, manifestId,
    ),
    q.stmt("DELETE FROM game_preview_hint WHERE sitting_id IN (SELECT id FROM game_preview_sitting WHERE actor_role = 'parent' AND actor_id = @family)"),
    q.stmt("DELETE FROM game_preview_try WHERE sitting_id IN (SELECT id FROM game_preview_sitting WHERE actor_role = 'parent' AND actor_id = @family)"),
    q.stmt("DELETE FROM game_preview_item WHERE sitting_id IN (SELECT id FROM game_preview_sitting WHERE actor_role = 'parent' AND actor_id = @family)"),
    q.stmt("DELETE FROM game_preview_sitting WHERE actor_role = 'parent' AND actor_id = @family"),
    q.stmt('DELETE FROM approval_request_pair WHERE family_id = @family'),
    q.stmt('DELETE FROM approval_request WHERE family_id = @family'),
    q.stmt('DELETE FROM session_switch WHERE family_id = @family'),
    q.stmt('DELETE FROM session_switch_refused WHERE family_id = @family'),
    q.stmt('DELETE FROM attempt WHERE family_id = @family'),
    q.stmt('DELETE FROM mastery_day WHERE family_id = @family'),
    q.stmt('DELETE FROM mastery WHERE family_id = @family'),
    q.stmt('DELETE FROM review_schedule WHERE family_id = @family'),
    q.stmt('DELETE FROM activity_log WHERE family_id = @family'),
    q.stmt('DELETE FROM learning_session WHERE family_id = @family'),
    q.stmt('DELETE FROM record_entry WHERE family_id = @family'),
    q.stmt('DELETE FROM worksheet_try WHERE family_id = @family'),
    q.stmt('DELETE FROM worksheet_draft WHERE family_id = @family'),
    q.stmt('DELETE FROM story_scene_tries WHERE family_id = @family'),
    q.stmt('DELETE FROM story_progress WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_resume_pass WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_try WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_hint WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_item WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_start_key WHERE family_id = @family'),
    q.stmt('DELETE FROM child_game_sitting WHERE family_id = @family'),
    q.stmt('DELETE FROM child_lesson_game WHERE family_id = @family'),
    q.stmt('DELETE FROM child_library_lesson WHERE family_id = @family'),
    q.stmt('DELETE FROM child_lesson WHERE family_id = @family'),
    q.stmt('DELETE FROM pack_version WHERE family_id = @family'),
    ...throttleDeleteStmts(s, throttleKeys),
    q.stmt('DELETE FROM delete_challenge WHERE family_id = @family'),
    q.stmt('DELETE FROM challenge WHERE family_id = @family'),
    q.stmt("UPDATE challenge SET data = NULL WHERE purpose = 'signup' AND data = (SELECT user_handle FROM parent WHERE family_id = @family)"),
    q.stmt('DELETE FROM session WHERE family_id = @family'),
    q.stmt('DELETE FROM child WHERE family_id = @family'),
    q.stmt('DELETE FROM device WHERE family_id = @family'),
    q.stmt("DELETE FROM passkey WHERE family_id = @family AND owner = 'family'"),
    q.stmt('DELETE FROM family_billing WHERE family_id = @family'),
    q.stmt('DELETE FROM audit_event WHERE family_id = @family'),
    q.stmt('DELETE FROM parent WHERE family_id = @family'),
    q.stmt("DELETE FROM setting WHERE key = 'home_family' AND value = @family"),
    q.stmt('DELETE FROM family WHERE id = @family'),
    s.stmt('UPDATE deletion_ledger_meta SET committed_count = committed_count + 1, last_op_id = ? WHERE id = 1 AND manifest_id = ?', opId, manifestId),
    s.stmt('DELETE FROM deletion_auth WHERE id = 1'),
  ];
}

async function finishFamilyDelete(c, verifySignIn) {
  if (c.body?.confirmText !== FAMILY_CONFIRM_PHRASE) {
    throw new HttpError(400, 'confirmation_mismatch', { phrase: FAMILY_CONFIRM_PHRASE });
  }
  const q = scoped(c.db, { familyId: c.session.familyId });
  const { dc } = await verifyDeleteChallenge(c, q, verifySignIn, { action: 'family-delete', childId: null });
  if (dc.target_name !== FAMILY_CONFIRM_PHRASE) throw new HttpError(400, 'challenge_invalid');

  const ledger = requireLedger(c);
  const familyId = c.session.familyId;
  await withVerifiedBillingForDelete(c, q, async ({ turn, hints }) => {
    const beforeStage = c.clock();
    if (idleEnded({ ...c, now: beforeStage }, c.session.activeAt) || c.session.expiresAt <= beforeStage) {
      throw new HttpError(401, 'not_signed_in');
    }
    const [devices, children] = await Promise.all([
      q.all('SELECT id FROM device WHERE family_id = @family'),
      q.all('SELECT id FROM child WHERE family_id = @family'),
    ]);
    const throttleKeys = [];
    for (const d of devices) {
      for (const ch of children) throttleKeys.push(`student:${d.id}:${ch.id}`);
    }
    const s = shared(c.db);
    const meta = await readLedgerMeta(s);
    const pending = await stageLedger(ledger, {
      kind: 'family',
      id: familyId,
      at: c.clock(),
      expectedManifestId: meta.manifest_id,
      minCommittedCount: meta.committed_count,
      expectedLastOpId: meta.last_op_id,
    });
    try {
      const atWrite = c.clock();
      const idleCutoff = atWrite - c.config.parentIdleMs;
      await q.batch(buildFamilyDeleteBatch(q, s, {
        dc, turn, hints, throttleKeys,
        liveNow: atWrite, idleCutoff, manifestId: meta.manifest_id, opId: pending.opId,
      }));
    } catch (err) {
      await settleLedger(c, () => ledger.rollback(pending.opId, c.clock(), { expectedManifestId: meta.manifest_id }));
      if (!/constraint/i.test(String(err?.message))) throw err;
      throw new HttpError(409, 'billing_state_changed');
    }
    await settleLedger(c, () => ledger.commit(pending.opId, c.clock(), { expectedManifestId: meta.manifest_id }));
  });
  return { deleted: true, familyId };
}

export function registerDataDelete({ route, PARENT, verifySignIn }) {
  route('POST', '/api/parent/children/:id/delete/begin', PARENT, beginChildDelete);
  route('POST', '/api/parent/children/:id/delete/finish', PARENT, (c) => finishChildDelete(c, verifySignIn));
  route('POST', '/api/parent/family/delete/begin', PARENT, beginFamilyDelete);
  route('POST', '/api/parent/family/delete/finish', PARENT, (c) => finishFamilyDelete(c, verifySignIn));
}
