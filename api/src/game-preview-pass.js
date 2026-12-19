import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { shared, crossFamily } from './scope.js';

export const DRAFT_PASS_MS = 30 * 60 * 1000;
export const UUID_OR_ID = /^[A-Za-z0-9_-]{8,80}$/;

export const actorIdentity = (c, role) => (role === 'operator' ? c.session.publicId : c.session.familyId);

function itemPayload(row, sitting) {
  if (!row) return null;
  return {
    itemId: row.item_id, itemType: row.item_type, prompt: row.prompt,
    data: JSON.parse(row.data_json), tryNumber: row.tries_used + 1,
    role: row.role, index: row.idx + 1, of: sitting.item_count,
  };
}

/** Shapes a sitting row, its items, and optional active draft pass into an API payload. */
export function sittingView(sitting, items, env, pass = null, now = null) {
  const active = sitting.finished ? null : items.find((it) => it.idx === sitting.current_index) ?? null;
  const pendingWorked = active && active.pending_continue === 1 && active.worked_json
    ? JSON.parse(active.worked_json)
    : null;
  const theme = sitting.theme_id ? {
    id: sitting.theme_id,
    version: sitting.theme_version,
    files: env?.themeFiles?.(sitting.theme_id, sitting.theme_version) ?? [],
  } : null;
  return {
    id: sitting.id,
    actorRole: sitting.actor_role,
    gameId: sitting.game_id,
    gameVersion: sitting.game_version,
    manifestSha256: sitting.manifest_sha256,
    entry: sitting.entry || 'index.html',
    lessonId: sitting.lesson_id,
    lessonVersion: sitting.lesson_version,
    lessonSha256: sitting.lesson_sha256,
    theme,
    stageName: sitting.stage_name,
    itemTypes: [...new Set(items.map((it) => it.item_type))],
    mode: sitting.mode,
    done: sitting.current_index,
    total: sitting.item_count,
    finished: sitting.finished === 1,
    ended: sitting.ended_at !== null,
    completionRecorded: sitting.completion_recorded === 1,
    draftPassLeftMs: pass && Number.isFinite(now) ? Math.max(0, pass.expires_at - now) : null,
    savedState: sitting.saved_state ? JSON.parse(sitting.saved_state) : null,
    item: pendingWorked ? null : itemPayload(active, sitting),
    noClock: active ? active.no_clock === 1 : false,
    pendingContinue: Boolean(pendingWorked),
    pendingContinueItemId: pendingWorked ? active.item_id : null,
    worked: pendingWorked,
  };
}

/** Verifies that an operator draft pass is unrevoked, unexpired, and bound to the newest operator session. */
export async function verifyActiveDraftPass(c, db, passHash) {
  const pass = await db.first('SELECT * FROM game_draft_pass WHERE pass_hash = ?', passHash);
  if (!pass || pass.revoked_at !== null || pass.expires_at <= c.now || pass.session_token_hash !== c.session.tokenHash) {
    throw new HttpError(409, 'preview_ended');
  }
  const opDb = crossFamily(c.db, 'operator');
  const sess = await opDb.first('SELECT rowid, created_at FROM session WHERE token_hash = ?', pass.session_token_hash);
  if (!sess) throw new HttpError(409, 'preview_ended');
  const newer = await opDb.first(
    "SELECT 1 FROM session WHERE role = 'operator' AND token_hash <> ? AND (created_at > ? OR (created_at = ? AND rowid > ?))",
    pass.session_token_hash, sess.created_at, sess.created_at, sess.rowid,
  );
  if (newer) throw new HttpError(409, 'preview_ended');
  return pass;
}

/** Loads a preview sitting owned by the current actor and verifies any operator draft pass. */
export async function loadSitting(c, actorRole, { allowEndedRead = false } = {}) {
  const db = shared(c.db);
  const sitting = await db.first(
    'SELECT * FROM game_preview_sitting WHERE id = ? AND actor_role = ? AND actor_id = ?',
    c.params.id, actorRole, actorIdentity(c, actorRole),
  );
  if (!sitting) throw new HttpError(404, 'not_found');
  if (!allowEndedRead && sitting.ended_at !== null) throw new HttpError(409, 'preview_ended');
  const pass = sitting.pass_hash ? await verifyActiveDraftPass(c, db, sitting.pass_hash) : null;
  const items = await db.all('SELECT * FROM game_preview_item WHERE sitting_id = ? ORDER BY idx', sitting.id);
  return { db, sitting, items, pass };
}

/** Claims a single-use browser draft ticket or mints a new draft pass for direct API callers. */
export async function claimOrMakePass(c, sitting) {
  const ticket = c.body?.draftTicket ?? null;
  if (ticket !== null) {
    if (typeof ticket !== 'string' || !UUID_OR_ID.test(ticket)) throw new HttpError(400, 'invalid_request');
    const claimed = c.env.claimDraftPass?.({
      ticket, sessionTokenHash: c.session.tokenHash, gameId: sitting.game_id,
      gameVersion: sitting.game_version, manifestSha256: sitting.manifest_sha256, now: c.now,
    });
    if (!claimed) throw new HttpError(409, 'invalid_draft_ticket');
    return { passHash: claimed.passHash, draftPass: null };
  }
  const draftPass = randomToken(32);
  return { passHash: await sha256Hex(draftPass), draftPass };
}

/** Rotates an operator sitting's draft pass within its original expiry deadline. */
export async function resumeOperatorSitting(c, db, sitting, oldPass) {
  const { passHash: newHash, draftPass: newPass } = await claimOrMakePass(c, sitting);
  await db.batch([
    db.stmt('UPDATE game_draft_pass SET revoked_at = COALESCE(revoked_at, ?) WHERE pass_hash = ?', c.now, oldPass.pass_hash),
    db.stmt(
      `INSERT INTO game_draft_pass (pass_hash, owner_public_id, session_token_hash, game_id, game_version, manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      newHash, c.session.publicId, c.session.tokenHash, sitting.game_id, sitting.game_version, sitting.manifest_sha256,
      sitting.theme_id, sitting.theme_version, c.now, oldPass.expires_at,
    ),
    db.stmt('UPDATE game_preview_sitting SET pass_hash = ? WHERE id = ?', newHash, sitting.id),
  ]);
  const fresh = await loadSitting({ ...c, params: { id: sitting.id } }, 'operator');
  return {
    sitting: sittingView(fresh.sitting, fresh.items, c.env, fresh.pass, c.now),
    ...(newPass ? { draftPass: newPass } : {}),
  };
}
