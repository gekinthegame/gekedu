import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { shared, crossFamily } from './scope.js';
import { fromBase64, pinOf } from './lessons.js';
import { gameRow, bindings } from './game-bindings.js';
import { previewReceiptStmt } from './games.js';
import { workedAnswer } from './game-worked.js';
import { canonical } from './canonical.js';

const DRAFT_PASS_MS = 30 * 60 * 1000;
const MAX_STATE_BYTES = 4096;
const ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const UUID_OR_ID = /^[A-Za-z0-9_-]{8,80}$/;

function parseVersion(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 999999) throw new HttpError(400, 'invalid_request');
  return n;
}

const actorIdentity = (c, role) => (role === 'operator' ? c.session.publicId : c.session.familyId);

async function lessonFileJson(db, lessonId, version, filePath) {
  const row = await db.first(
    'SELECT content FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND path = ?',
    lessonId, version, filePath,
  );
  if (!row) throw new HttpError(409, 'content_unavailable');
  return JSON.parse(new TextDecoder().decode(fromBase64(row.content)));
}

function gameSupportsStage(gameRowData, items) {
  const types = JSON.parse(gameRowData.item_types);
  const roles = JSON.parse(gameRowData.roles);
  return items.every((item) => types.includes(item.itemType) && roles.includes(item.role));
}

function resolveTargetStage(c, lessonJson, stage) {
  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  const stages = c.env.lessonDealing.sittingsOf(lessonJson).filter((s) => s.kind === 'stage');
  if (stages.length === 0) throw new HttpError(409, 'no_game_stage');
  const targetStage = stage ? stages.find((s) => s.name === stage) : stages[0];
  if (!targetStage) throw new HttpError(400, 'unknown_stage');
  return targetStage;
}

function prepareDealtItems(c, lessonRow, lessonJson, targetStage, gameRowData, seed) {
  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  const { dealSitting, itemsOf } = c.env.lessonDealing;
  const dealtBySegment = dealSitting(lessonJson, lessonRow.sha256, targetStage, seed);
  const byIdentity = itemsOf(lessonJson);
  const built = [];
  dealtBySegment.forEach((identities, segIdx) => {
    const role = targetStage.roles[segIdx] || 'main';
    for (const identity of identities) {
      const q = byIdentity.get(identity);
      if (!q || !['build-number', 'number-entry', 'choose-one'].includes(q.type)) {
        throw new HttpError(409, 'unsupported_game_item');
      }
      built.push({
        idx: built.length, itemId: `p-${built.length + 1}-${randomToken(4)}`,
        identity, role, itemType: q.type, prompt: q.prompt, data: q.data, hint: q.hint ?? null,
      });
    }
  });
  if (built.length === 0 || !gameSupportsStage(gameRowData, built)) throw new HttpError(409, 'game_lacks_parts');
  return { stageName: targetStage.name, items: built };
}

function itemPayload(row, sitting) {
  if (!row) return null;
  return {
    itemId: row.item_id, itemType: row.item_type, prompt: row.prompt,
    data: JSON.parse(row.data_json), tryNumber: row.tries_used + 1,
    role: row.role, index: row.idx + 1, of: sitting.item_count,
  };
}

function sittingView(sitting, items, env, pass = null, now = null) {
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

async function verifyActiveDraftPass(c, db, passHash) {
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

async function loadSitting(c, actorRole, { allowEndedRead = false } = {}) {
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

async function resolveStartTarget(c, db, actorRole) {
  const { gameId, gameVersion, lessonId, lessonVersion, stage, mode } = c.body;
  if (typeof gameId !== 'string' || typeof lessonId !== 'string') throw new HttpError(400, 'invalid_request');
  const gVer = parseVersion(gameVersion);
  const lVer = parseVersion(lessonVersion);
  const chosenMode = mode === undefined ? 'fast' : mode;
  if (chosenMode !== 'fast' && chosenMode !== 'calm') throw new HttpError(400, 'invalid_request', { field: 'mode' });

  const lesson = await db.first('SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ?', lessonId, lVer);
  if (!lesson || lesson.state === 'withdrawn') throw new HttpError(404, 'not_found');
  if (actorRole === 'parent' && lesson.state !== 'released') throw new HttpError(404, 'not_found');

  const game = await gameRow(db, gameId, gVer);
  if (!game || game.state === 'withdrawn') throw new HttpError(404, 'not_found');
  if (actorRole === 'parent') {
    if (game.state !== 'released') throw new HttpError(404, 'not_found');
    const offered = await bindings(db, { lesson, releasedOnly: true });
    if (!offered.some((b) => b.gameId === gameId && b.version === gVer && b.manifestSha256 === game.manifest_sha256)) {
      throw new HttpError(409, 'game_not_offered');
    }
  }
  const lessonJson = await lessonFileJson(db, lessonId, lVer, 'lesson.json');
  const pin = await pinOf(db, lesson);
  if (pin && pin.gameId !== gameId) throw new HttpError(409, 'wrong_game_for_lesson');
  const targetStage = resolveTargetStage(c, lessonJson, typeof stage === 'string' ? stage : null);
  const entry = JSON.parse(game.manifest).entry || 'index.html';
  return { lesson, lessonJson, game, entry, chosenMode, targetStage };
}

async function claimOrMakePass(c, sitting) {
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

async function resumeOperatorSitting(c, db, sitting, oldPass) {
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

async function startPreview(c, actorRole) {
  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  const startKey = c.body.startKey ?? null;
  if (startKey !== null && (typeof startKey !== 'string' || !UUID_OR_ID.test(startKey))) throw new HttpError(400, 'invalid_request');
  const db = shared(c.db);
  const { lesson, lessonJson, game, entry, chosenMode, targetStage } = await resolveStartTarget(c, db, actorRole);

  if (startKey) {
    const existing = await db.first(
      'SELECT * FROM game_preview_sitting WHERE actor_role = ? AND actor_id = ? AND start_key = ?',
      actorRole, actorIdentity(c, actorRole), startKey,
    );
    if (existing) {
      if (existing.game_id !== game.game_id || existing.game_version !== game.version
        || existing.lesson_id !== lesson.lesson_id || existing.lesson_version !== lesson.version
        || existing.stage_name !== targetStage.name || existing.mode !== chosenMode) {
        throw new HttpError(409, 'start_key_conflict');
      }
      if (existing.ended_at !== null) throw new HttpError(409, 'preview_ended');
      if (actorRole === 'operator') {
        const loaded = await loadSitting({ ...c, params: { id: existing.id } }, 'operator');
        return resumeOperatorSitting(c, db, loaded.sitting, loaded.pass);
      }
      const items = await db.all('SELECT * FROM game_preview_item WHERE sitting_id = ? ORDER BY idx', existing.id);
      return { sitting: sittingView(existing, items, c.env, null, c.now) };
    }
  }

  const seed = randomToken(16);
  const dealt = prepareDealtItems(c, lesson, lessonJson, targetStage, game, seed);
  const sittingId = randomToken(16);
  const themeId = lessonJson.theme?.themeId ?? null;
  const themeVersion = lessonJson.theme?.version ?? null;
  const stmts = [];
  let draftPass = null;
  let passHash = null;

  if (actorRole === 'operator') {
    ({ passHash, draftPass } = await claimOrMakePass(c, {
      game_id: game.game_id, game_version: game.version, manifest_sha256: game.manifest_sha256,
    }));
    stmts.push(
      db.stmt('UPDATE game_draft_pass SET revoked_at = ? WHERE revoked_at IS NULL AND session_token_hash <> ?', c.now, c.session.tokenHash),
      db.stmt(
        `INSERT INTO game_draft_pass (pass_hash, owner_public_id, session_token_hash, game_id, game_version, manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        passHash, c.session.publicId, c.session.tokenHash, game.game_id, game.version, game.manifest_sha256,
        themeId, themeVersion, c.now, c.now + DRAFT_PASS_MS,
      ),
    );
  }

  stmts.push(
    db.stmt(
      `INSERT INTO game_preview_sitting
         (id, actor_role, actor_id, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256,
          theme_id, theme_version, stage_name, entry, mode, seed, start_key, pass_hash, saved_state, current_index, item_count,
          finished, completion_recorded, created_at, completed_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, 0, 0, ?, NULL, NULL)`,
      sittingId, actorRole, actorIdentity(c, actorRole), game.game_id, game.version, game.manifest_sha256,
      lesson.lesson_id, lesson.version, lesson.sha256, themeId, themeVersion, dealt.stageName, entry,
      chosenMode, seed, startKey, passHash, dealt.items.length, c.now,
    ),
    ...dealt.items.map((it) => db.stmt(
      `INSERT INTO game_preview_item
         (sitting_id, idx, item_id, identity, role, item_type, prompt, data_json, hint, tries_used, no_clock, settled, pending_continue, worked_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, NULL)`,
      sittingId, it.idx, it.itemId, it.identity, it.role, it.itemType, it.prompt, JSON.stringify(it.data), it.hint,
    )),
  );
  await db.batch(stmts);
  const loaded = await loadSitting({ ...c, params: { id: sittingId } }, actorRole);
  return {
    sitting: sittingView(loaded.sitting, loaded.items, c.env, loaded.pass, c.now),
    ...(draftPass ? { draftPass } : {}),
  };
}

function completionStmts(c, db, sitting) {
  if (sitting.actor_role !== 'operator' || sitting.completion_recorded === 1) return [];
  const receiptId = `gp-${sitting.id}`;
  return [
    previewReceiptStmt(c.db, {
      id: receiptId, madeBy: sitting.actor_id, gameId: sitting.game_id, gameVersion: sitting.game_version,
      manifestSha256: sitting.manifest_sha256, lessonId: sitting.lesson_id, lessonVersion: sitting.lesson_version,
      lessonSha256: sitting.lesson_sha256, now: c.now,
    }),
    db.stmt(
      `UPDATE game_preview_sitting
          SET completion_recorded = CASE WHEN EXISTS (
            SELECT 1 FROM library_game_preview
             WHERE id = ? AND game_id = ? AND game_version = ? AND manifest_sha256 = ?
               AND lesson_id = ? AND lesson_version = ? AND lesson_sha256 = ?
          ) THEN 1 ELSE 0 END
        WHERE id = ?`,
      receiptId, sitting.game_id, sitting.game_version, sitting.manifest_sha256,
      sitting.lesson_id, sitting.lesson_version, sitting.lesson_sha256, sitting.id,
    ),
  ];
}

async function recordAttempt(c, actorRole) {
  const { attemptId, itemId, value } = c.body;
  if (typeof attemptId !== 'string' || !UUID_OR_ID.test(attemptId) || typeof itemId !== 'string' || !ID_RE.test(itemId) || value === null || typeof value !== 'object') {
    throw new HttpError(400, 'invalid_request');
  }
  if (!c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  const { db, sitting, items } = await loadSitting(c, actorRole);
  const canonicalValue = canonical(value);
  const existing = await db.first('SELECT * FROM game_preview_try WHERE sitting_id = ? AND attempt_id = ?', sitting.id, attemptId);
  if (existing) {
    if (existing.item_id !== itemId || existing.canonical_value !== canonicalValue) throw new HttpError(409, 'attempt_id_conflict');
    const worked = existing.worked_json ? JSON.parse(existing.worked_json) : null;
    return {
      saved: true, attemptId, itemId, tryNumber: existing.try_number,
      correct: existing.correct === 1, done: existing.done === 1,
      pendingContinue: !existing.correct && existing.done === 1,
      ...(worked ? { worked, ...(worked.gameMessage ? { reveal: worked.gameMessage } : {}) } : {}),
    };
  }
  if (sitting.finished === 1) throw new HttpError(409, 'session_completed');
  const item = items.find((it) => it.idx === sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {
    throw new HttpError(409, 'not_the_current_item');
  }
  const keyEntries = (await lessonFileJson(db, sitting.lesson_id, sitting.lesson_version, 'key.json')).entries;
  const keyEntry = keyEntries[item.identity];
  const question = { id: item.item_id, type: item.item_type, data: JSON.parse(item.data_json) };
  const marked = c.env.lessonMarking.TYPES[item.item_type].mark(question, keyEntry, value);
  if (!marked.ok) throw new HttpError(422, 'invalid_answer');

  const tryNumber = item.tries_used + 1;
  const done = marked.correct || tryNumber >= 3;
  const pendingContinue = !marked.correct && done;
  const worked = done ? workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct }) : null;
  const workedJson = worked ? JSON.stringify(worked) : null;
  const advanceIndex = marked.correct ? sitting.current_index + 1 : sitting.current_index;
  const isFinished = marked.correct && advanceIndex >= sitting.item_count;

  await db.batch([
    db.stmt(
      `INSERT INTO game_preview_try (id, sitting_id, item_id, attempt_id, try_number, value_json, canonical_value, correct, done, worked_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomToken(12), sitting.id, itemId, attemptId, tryNumber, JSON.stringify(value), canonicalValue,
      marked.correct ? 1 : 0, done ? 1 : 0, workedJson, c.now,
    ),
    db.stmt(
      'UPDATE game_preview_item SET tries_used = ?, settled = ?, pending_continue = ?, worked_json = ? WHERE sitting_id = ? AND item_id = ?',
      tryNumber, done ? 1 : 0, pendingContinue ? 1 : 0, workedJson, sitting.id, itemId,
    ),
    db.stmt(
      'UPDATE game_preview_sitting SET current_index = ?, finished = ?, completed_at = ? WHERE id = ?',
      advanceIndex, isFinished ? 1 : 0, isFinished ? c.now : null, sitting.id,
    ),
    ...(isFinished ? completionStmts(c, db, sitting) : []),
  ]);
  return {
    saved: true, attemptId, itemId, tryNumber, correct: marked.correct, done, pendingContinue,
    ...(worked ? { worked, ...(worked.gameMessage ? { reveal: worked.gameMessage } : {}) } : {}),
  };
}

async function ackContinue(c, actorRole) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const { db, sitting, items, pass } = await loadSitting(c, actorRole);
  const target = items.find((it) => it.item_id === itemId);
  if (!target) throw new HttpError(404, 'not_found');
  if (target.idx < sitting.current_index) {
    if (target.worked_json) return { sitting: sittingView(sitting, items, c.env, pass, c.now), replayed: true };
    throw new HttpError(409, 'not_pending_continue');
  }
  if (target.idx !== sitting.current_index || target.pending_continue !== 1) {
    throw new HttpError(409, 'not_pending_continue');
  }
  const nextIdx = sitting.current_index + 1;
  const doneAll = nextIdx >= sitting.item_count;
  await db.batch([
    db.stmt('UPDATE game_preview_item SET pending_continue = 0 WHERE sitting_id = ? AND item_id = ?', sitting.id, target.item_id),
    db.stmt('UPDATE game_preview_sitting SET current_index = ?, finished = ?, completed_at = ? WHERE id = ?', nextIdx, doneAll ? 1 : 0, doneAll ? c.now : null, sitting.id),
    ...(doneAll ? completionStmts(c, db, sitting) : []),
  ]);
  const fresh = await loadSitting(c, actorRole);
  return { sitting: sittingView(fresh.sitting, fresh.items, c.env, fresh.pass, c.now) };
}

async function skipTimeout(c, actorRole) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const { db, sitting, items } = await loadSitting(c, actorRole);
  if (sitting.finished === 1) throw new HttpError(409, 'session_completed');
  const item = items.find((it) => it.idx === sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1) throw new HttpError(409, 'not_the_current_item');
  await db.run('UPDATE game_preview_item SET no_clock = 1 WHERE sitting_id = ? AND item_id = ?', sitting.id, itemId);
  return { ok: true, itemId, noClock: true };
}

async function giveHint(c, actorRole) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const { db, sitting, items } = await loadSitting(c, actorRole);
  if (sitting.finished === 1) throw new HttpError(409, 'session_completed');
  const item = items.find((it) => it.idx === sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1) throw new HttpError(409, 'not_the_current_item');
  await db.run('INSERT INTO game_preview_hint (sitting_id, item_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', sitting.id, itemId, c.now);
  return { text: item.hint ?? null };
}

async function saveDecoration(c, actorRole) {
  const raw = JSON.stringify(c.body.state ?? null);
  if (typeof raw !== 'string' || Buffer.byteLength(raw, 'utf8') > MAX_STATE_BYTES) throw new HttpError(400, 'invalid_request');
  const { db, sitting } = await loadSitting(c, actorRole);
  await db.run('UPDATE game_preview_sitting SET saved_state = ? WHERE id = ?', raw, sitting.id);
  return { ok: true };
}

async function endPreview(c, actorRole) {
  const { db, sitting } = await loadSitting(c, actorRole, { allowEndedRead: true });
  const stmts = [db.stmt('UPDATE game_preview_sitting SET ended_at = COALESCE(ended_at, ?) WHERE id = ?', c.now, sitting.id)];
  if (sitting.pass_hash) stmts.push(db.stmt('UPDATE game_draft_pass SET revoked_at = COALESCE(revoked_at, ?) WHERE pass_hash = ?', c.now, sitting.pass_hash));
  await db.batch(stmts);
  return { ok: true };
}

export function registerGamePreviews({ route, OPERATOR, PARENT }) {
  const mountRole = (prefix, role, actorRole) => {
    route('POST', prefix, role, (c) => startPreview(c, actorRole));
    route('GET', `${prefix}/:id`, role, async (c) => {
      const { sitting, items, pass } = await loadSitting(c, actorRole);
      return { sitting: sittingView(sitting, items, c.env, pass, c.now) };
    });
    route('POST', `${prefix}/:id/attempts`, role, (c) => recordAttempt(c, actorRole));
    route('POST', `${prefix}/:id/continue`, role, (c) => ackContinue(c, actorRole));
    route('POST', `${prefix}/:id/skip`, role, (c) => skipTimeout(c, actorRole));
    route('POST', `${prefix}/:id/hint`, role, (c) => giveHint(c, actorRole));
    route('POST', `${prefix}/:id/state`, role, (c) => saveDecoration(c, actorRole));
    route('POST', `${prefix}/:id/end`, role, (c) => endPreview(c, actorRole));
  };
  mountRole('/api/operator/game-previews', OPERATOR, 'operator');
  route('POST', '/api/operator/game-previews/:id/resume', OPERATOR, async (c) => {
    const { db, sitting, pass } = await loadSitting(c, 'operator');
    return resumeOperatorSitting(c, db, sitting, pass);
  });
  mountRole('/api/parent/game-previews', PARENT, 'parent');
}
