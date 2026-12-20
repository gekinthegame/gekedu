// Lesson format part L5c (AG-12): child game sittings, lookup-first idempotent starts and tries,
// server marking, item-bound continue/skip/hint, and route registration.
// Pure API module: never imports tools/lesson/* (check K12). All queries use scoped() with @family/@child.
import { randomUUID } from 'node:crypto';
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { scoped } from './scope.js';
import { canonical } from './canonical.js';
import { workedAnswer } from './game-worked.js';
import {
  UUID_RE, ID_RE, MAX_STATE_BYTES, parseVersion, isPlainObject, parseJsonSafe,
  boundWorked, lessonFileJson, loadChildSitting, replayStartReply, dealItemsForStage, receiptFromTry,
} from './child-game-views.js';

export { practiceStagesOf, childGameHistory } from './child-game-views.js';

const START_CONFLICT_RE = /UNIQUE constraint failed:\s*child_game_(?:start_key|sitting)\.|start key must match its sitting target and mode|a child game sitting requires an approved lesson and active released game/i;
const START_NOT_OFFERED_RE = /a child game sitting requires an approved lesson and active released game/i;
const ATTEMPT_CONFLICT_RE = /UNIQUE constraint failed:\s*child_game_try\.|invalid child game attempt state/i;
const isStartConflict = (err) => START_CONFLICT_RE.test(String(err?.message));
const isAttemptConflict = (err) => ATTEMPT_CONFLICT_RE.test(String(err?.message));

async function readMappedStart(q, startKey) {
  return q.first(
    'SELECT * FROM child_game_start_key WHERE family_id = @family AND child_id = @child AND start_key = ?',
    startKey,
  );
}

async function readOpenSitting(q, lessonId, lessonVersion, stageName) {
  return q.first(
    `SELECT * FROM child_game_sitting
      WHERE family_id = @family AND child_id = @child AND lesson_id = ? AND lesson_version = ?
        AND stage_name = ? AND finished = 0 AND ended_at IS NULL`,
    lessonId, lessonVersion, stageName,
  );
}

async function joinOpenSitting(c, open, target) {
  if (open.mode !== target.mode) throw new HttpError(409, 'sitting_already_open');
  await c.q.run(
    `INSERT INTO child_game_start_key (family_id, child_id, start_key, lesson_id, lesson_version, stage_name, mode, sitting_id, created_at)
     VALUES (@family, @child, ?, ?, ?, ?, ?, ?, ?)`,
    target.startKey, open.lesson_id, open.lesson_version, open.stage_name, open.mode, open.id, c.now,
  );
  return replayStartReply(c, await loadChildSitting(c.q, open.id), { joined: true });
}

async function resolveStartKeyOrJoin(c, target) {
  const mapped = await readMappedStart(c.q, target.startKey);
  if (mapped) {
    if (mapped.lesson_id !== target.lessonId || mapped.lesson_version !== target.version
      || mapped.stage_name !== target.stage || mapped.mode !== target.mode) {
      throw new HttpError(409, 'start_key_conflict');
    }
    return replayStartReply(c, await loadChildSitting(c.q, mapped.sitting_id), { replayed: true });
  }
  const open = await readOpenSitting(c.q, target.lessonId, target.version, target.stage);
  if (open) return joinOpenSitting(c, open, target);
  return null;
}

async function loadApprovedGameAndStage(c, lessonId, version, stage) {
  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  const usable = c.config.allowTestPacks ? '' : 'AND l.test_lesson = 0';
  const lesson = await c.q.first(
    `SELECT cl.lesson_id, cl.version, cl.sha256
       FROM child_library_lesson cl
       JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
      WHERE cl.family_id = @family AND cl.child_id = @child AND cl.lesson_id = ? AND cl.version = ?
        AND cl.state = 'approved' AND l.state = 'released' ${usable}`,
    lessonId, version,
  );
  if (!lesson) throw new HttpError(404, 'not_found');

  const game = await c.q.first(
    `SELECT cg.game_id, cg.game_version, cg.manifest_sha256, g.state, g.manifest, g.item_types, g.roles
       FROM child_lesson_game cg
       JOIN library_game g ON g.game_id = cg.game_id AND g.version = cg.game_version
      WHERE cg.family_id = @family AND cg.child_id = @child AND cg.lesson_id = ? AND cg.lesson_version = ?`,
    lessonId, version,
  );
  if (!game || !game.game_id || game.state !== 'released') throw new HttpError(409, 'game_not_offered');

  const lessonJson = await lessonFileJson(c.q, lessonId, version, 'lesson.json');
  const practiceStages = c.env.lessonDealing.sittingsOf(lessonJson).filter((s) => s.kind === 'stage');
  if (practiceStages.length === 0) throw new HttpError(409, 'no_game_stage');
  const targetStage = practiceStages.find((s) => s.name === stage);
  if (!targetStage) throw new HttpError(400, 'unknown_stage');
  return { lesson, game, lessonJson, targetStage };
}

function buildStartStatements(c, { sittingId, lesson, game, lessonJson, targetStage, mode, seed, dealt, startKey }) {
  const manifest = parseJsonSafe(game.manifest, {});
  const entry = typeof manifest?.entry === 'string' && manifest.entry.length > 0 ? manifest.entry : 'index.html';
  const themeId = lessonJson.theme?.themeId ?? null;
  const themeVersion = lessonJson.theme?.version ?? null;
  return [
    c.q.stmt(
      `INSERT INTO child_game_sitting
         (id, family_id, child_id, lesson_id, lesson_version, lesson_sha256, game_id, game_version,
          manifest_sha256, theme_id, theme_version, stage_name, entry, mode, seed, saved_state,
          current_index, item_count, finished, created_at, completed_at, ended_at)
       VALUES (?, @family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, 0, ?, NULL, NULL)`,
      sittingId, lesson.lesson_id, lesson.version, lesson.sha256, game.game_id, game.game_version,
      game.manifest_sha256, themeId, themeVersion, targetStage.name, entry, mode, seed, dealt.length, c.now,
    ),
    ...dealt.map((it) => c.q.stmt(
      `INSERT INTO child_game_item
         (family_id, child_id, sitting_id, idx, item_id, identity, role, item_type, prompt, data_json,
          hint, tries_used, no_clock, settled, pending_continue, worked_json)
       VALUES (@family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, NULL)`,
      sittingId, it.idx, it.itemId, it.identity, it.role, it.itemType, it.prompt, JSON.stringify(it.data), it.hint,
    )),
    c.q.stmt(
      `INSERT INTO child_game_start_key
         (family_id, child_id, start_key, lesson_id, lesson_version, stage_name, mode, sitting_id, created_at)
       VALUES (@family, @child, ?, ?, ?, ?, ?, ?, ?)`,
      startKey, lesson.lesson_id, lesson.version, targetStage.name, mode, sittingId, c.now,
    ),
  ];
}

async function startSitting(c) {
  const lessonId = c.params.lesson;
  const version = parseVersion(c.params.version);
  const { startKey, stage } = c.body;
  const mode = c.body.mode === undefined ? 'fast' : c.body.mode;
  if (typeof startKey !== 'string' || !UUID_RE.test(startKey)
    || typeof stage !== 'string' || !ID_RE.test(stage)
    || (mode !== 'fast' && mode !== 'calm')) {
    throw new HttpError(400, 'invalid_request');
  }
  const target = { lessonId, version, stage, mode, startKey };

  // Lookup-first replay before checking approval, withdrawal, game availability, or open sittings (L5C-D4).
  try {
    const existing = await resolveStartKeyOrJoin(c, target);
    if (existing) return existing;
  } catch (err) {
    if (err instanceof HttpError || !isStartConflict(err)) throw err;
    const retried = await resolveStartKeyOrJoin(c, target);
    if (retried) return retried;
    throw err;
  }

  const { lesson, game, lessonJson, targetStage } = await loadApprovedGameAndStage(c, lessonId, version, stage);
  const seed = randomToken(16);
  const dealt = dealItemsForStage(c, lesson, lessonJson, targetStage, game, seed);
  const sittingId = randomUUID();
  const stmts = buildStartStatements(c, { sittingId, lesson, game, lessonJson, targetStage, mode, seed, dealt, startKey });

  try {
    await c.q.batch(stmts);
  } catch (err) {
    if (!isStartConflict(err)) throw err;
    const retried = await resolveStartKeyOrJoin(c, target);
    if (retried) return retried;
    if (START_NOT_OFFERED_RE.test(String(err?.message))) throw new HttpError(409, 'game_not_offered');
    throw err;
  }
  return replayStartReply(c, await loadChildSitting(c.q, sittingId));
}

async function getSitting(c) {
  return replayStartReply(c, await loadChildSitting(c.q, c.params.id));
}

async function lookupAttemptReceipt(c, sittingId, attemptId, itemId, canonicalValue) {
  const existing = await c.q.first(
    'SELECT * FROM child_game_try WHERE family_id = @family AND child_id = @child AND attempt_id = ?',
    attemptId,
  );
  if (!existing) return null;
  if (existing.sitting_id !== sittingId || existing.item_id !== itemId || existing.canonical_value !== canonicalValue) {
    throw new HttpError(409, 'attempt_id_conflict');
  }
  return receiptFromTry(c, existing, { replayed: true });
}

function buildAttemptWrite(c, { loaded, itemId, attemptId, value, canonicalValue, marked, tryNumber, done, pendingContinue, assisted, workedJson }) {
  const nextIndex = marked.correct ? loaded.sitting.current_index + 1 : loaded.sitting.current_index;
  const isFinished = marked.correct && nextIndex >= loaded.sitting.item_count;
  const stmts = [
    c.q.stmt(
      `INSERT INTO child_game_try
         (id, family_id, child_id, sitting_id, item_id, attempt_id, try_number, value_json,
          canonical_value, correct, done, scored, assisted, worked_json, created_at)
       VALUES (?, @family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(), loaded.sitting.id, itemId, attemptId, tryNumber, JSON.stringify(value),
      canonicalValue, marked.correct ? 1 : 0, done ? 1 : 0, tryNumber === 1 ? 1 : 0, assisted, workedJson, c.now,
    ),
    c.q.stmt(
      `UPDATE child_game_item
          SET tries_used = ?, settled = ?, pending_continue = ?, worked_json = ?
        WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ? AND settled = 0`,
      tryNumber, done ? 1 : 0, pendingContinue ? 1 : 0, workedJson, loaded.sitting.id, itemId,
    ),
    c.q.stmt(
      `UPDATE child_game_sitting
          SET current_index = ?, finished = ?, completed_at = ?
        WHERE family_id = @family AND child_id = @child AND id = ?
          AND current_index = ? AND finished = 0 AND ended_at IS NULL`,
      nextIndex, isFinished ? 1 : 0, isFinished ? c.now : null, loaded.sitting.id, loaded.sitting.current_index,
    ),
  ];
  if (isFinished) {
    stmts.push(c.q.stmt(
      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)
        WHERE family_id = @family AND child_id = @child AND sitting_id = ?`,
      c.now, loaded.sitting.id,
    ));
  }
  return stmts;
}

async function resolveAttemptConflict(c, { loaded, item, tryNumber, hadHint, attemptId, itemId, canonicalValue, cause }) {
  const raced = await lookupAttemptReceipt(c, loaded.sitting.id, attemptId, itemId, canonicalValue);
  if (raced) return raced;
  const after = await loadChildSitting(c.q, loaded.sitting.id);
  if (after.sitting.finished === 1 || after.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const nowItem = after.items.find((it) => it.idx === after.sitting.current_index);
  if (nowItem?.pending_continue === 1) throw new HttpError(409, 'pending_continue');
  if (!nowItem || nowItem.item_id !== itemId || nowItem.settled === 1) throw new HttpError(409, 'wrong_item');
  const winnerTry = await c.q.first(
    'SELECT attempt_id FROM child_game_try WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ? AND try_number = ?',
    loaded.sitting.id, itemId, tryNumber,
  );
  const nowHint = Boolean(await c.q.first(
    'SELECT 1 AS x FROM child_game_hint WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?',
    loaded.sitting.id, itemId,
  ));
  if (nowItem.tries_used !== item.tries_used || winnerTry || nowHint !== hadHint) {
    throw new HttpError(409, 'try_conflict');
  }
  throw cause;
}

async function recordAttempt(c) {
  const { attemptId, itemId, value } = c.body;
  if (typeof attemptId !== 'string' || !UUID_RE.test(attemptId)
    || typeof itemId !== 'string' || !ID_RE.test(itemId)
    || !isPlainObject(value)) {
    throw new HttpError(400, 'invalid_request');
  }
  const canonicalValue = canonical(value);
  const loaded = await loadChildSitting(c.q, c.params.id);
  const replayed = await lookupAttemptReceipt(c, loaded.sitting.id, attemptId, itemId, canonicalValue);
  if (replayed) return replayed;

  if (!c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const item = loaded.items.find((it) => it.idx === loaded.sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {
    throw new HttpError(409, item?.pending_continue === 1 ? 'pending_continue' : 'wrong_item');
  }

  const keyEntries = (await lessonFileJson(c.q, loaded.sitting.lesson_id, loaded.sitting.lesson_version, 'key.json')).entries;
  const keyEntry = keyEntries?.[item.identity];
  const marker = c.env.lessonMarking.TYPES[item.item_type];
  if (!keyEntry || !marker) throw new HttpError(409, 'content_unavailable');
  const question = { id: item.item_id, type: item.item_type, data: parseJsonSafe(item.data_json, {}) };
  const marked = marker.mark(question, keyEntry, value);
  if (!marked.ok) throw new HttpError(422, 'invalid_answer');

  const tryNumber = item.tries_used + 1;
  const done = marked.correct || tryNumber >= 3;
  const pendingContinue = !marked.correct && done;
  const hintRow = await c.q.first(
    'SELECT 1 AS x FROM child_game_hint WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?',
    loaded.sitting.id, itemId,
  );
  const worked = done ? boundWorked(workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct })) : null;
  const workedJson = worked ? JSON.stringify(worked) : null;
  const stmts = buildAttemptWrite(c, {
    loaded, itemId, attemptId, value, canonicalValue, marked, tryNumber, done, pendingContinue,
    assisted: hintRow ? 1 : 0, workedJson,
  });

  try {
    await c.q.batch(stmts);
  } catch (err) {
    if (!isAttemptConflict(err)) throw err;
    return resolveAttemptConflict(c, {
      loaded, item, tryNumber, hadHint: Boolean(hintRow), attemptId, itemId, canonicalValue, cause: err,
    });
  }
  return receiptFromTry(c, {
    sitting_id: loaded.sitting.id, attempt_id: attemptId, item_id: itemId, try_number: tryNumber,
    correct: marked.correct ? 1 : 0, done: done ? 1 : 0, worked_json: workedJson,
  });
}

async function ackContinue(c) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const loaded = await loadChildSitting(c.q, c.params.id);
  const target = loaded.items.find((it) => it.item_id === itemId);
  if (!target) throw new HttpError(404, 'not_found');
  if (target.idx < loaded.sitting.current_index) {
    if (target.worked_json) return replayStartReply(c, loaded, { replayed: true });
    throw new HttpError(409, 'not_pending_continue');
  }
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  if (target.idx !== loaded.sitting.current_index || target.pending_continue !== 1) {
    throw new HttpError(409, 'not_pending_continue');
  }
  const curIdx = loaded.sitting.current_index;
  const nextIdx = curIdx + 1;
  const doneAll = nextIdx >= loaded.sitting.item_count;
  const stmts = [
    c.q.stmt(
      `UPDATE child_game_sitting SET current_index = ?, finished = ?, completed_at = ?
        WHERE family_id = @family AND child_id = @child AND id = ?
          AND finished = 0 AND ended_at IS NULL AND current_index = ?
          AND EXISTS (
            SELECT 1 FROM child_game_item i
             WHERE i.family_id = @family AND i.child_id = @child AND i.sitting_id = child_game_sitting.id
               AND i.idx = ? AND i.item_id = ? AND i.pending_continue = 1
          )`,
      nextIdx, doneAll ? 1 : 0, doneAll ? c.now : null, loaded.sitting.id, curIdx, curIdx, target.item_id,
    ),
    c.q.stmt(
      `UPDATE child_game_item SET pending_continue = 0
        WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ? AND idx = ? AND pending_continue = 1
          AND EXISTS (
            SELECT 1 FROM child_game_sitting s
             WHERE s.family_id = @family AND s.child_id = @child AND s.id = child_game_item.sitting_id
               AND s.current_index = ?
          )`,
      loaded.sitting.id, target.item_id, curIdx, nextIdx,
    ),
  ];
  if (doneAll) {
    stmts.push(c.q.stmt(
      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)
        WHERE family_id = @family AND child_id = @child AND sitting_id = ?
          AND EXISTS (
            SELECT 1 FROM child_game_sitting s
             WHERE s.family_id = @family AND s.child_id = @child AND s.id = child_game_resume_pass.sitting_id
               AND s.finished = 1
          )`,
      c.now, loaded.sitting.id,
    ));
  }
  const results = await c.q.batch(stmts);
  if (results[0]?.meta?.changes === 1) {
    return replayStartReply(c, await loadChildSitting(c.q, loaded.sitting.id));
  }
  const after = await loadChildSitting(c.q, loaded.sitting.id);
  const afterTarget = after.items.find((it) => it.item_id === itemId);
  if (afterTarget?.worked_json && (afterTarget.idx < after.sitting.current_index || after.sitting.finished === 1)) {
    return replayStartReply(c, after, { replayed: true });
  }
  if (after.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  throw new HttpError(409, 'not_pending_continue');
}

async function skipTimeout(c) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const loaded = await loadChildSitting(c.q, c.params.id);
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const item = loaded.items.find((it) => it.idx === loaded.sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {
    throw new HttpError(409, 'not_the_current_item');
  }
  const meta = await c.q.run(
    `UPDATE child_game_item SET no_clock = 1
      WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?
        AND settled = 0 AND pending_continue = 0
        AND EXISTS (
          SELECT 1 FROM child_game_sitting s
           WHERE s.family_id = @family AND s.child_id = @child AND s.id = child_game_item.sitting_id
             AND s.finished = 0 AND s.ended_at IS NULL AND s.current_index = child_game_item.idx
        )`,
    loaded.sitting.id, itemId,
  );
  if (meta.changes !== 1) {
    const after = await loadChildSitting(c.q, loaded.sitting.id);
    if (after.sitting.finished === 1 || after.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
    throw new HttpError(409, 'not_the_current_item');
  }
  return { ok: true, itemId, noClock: true };
}

async function giveHint(c) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const loaded = await loadChildSitting(c.q, c.params.id);
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const item = loaded.items.find((it) => it.idx === loaded.sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {
    throw new HttpError(409, 'not_the_current_item');
  }
  const meta = await c.q.run(
    `INSERT OR IGNORE INTO child_game_hint (family_id, child_id, sitting_id, item_id, created_at)
     SELECT @family, @child, i.sitting_id, i.item_id, ?
       FROM child_game_item i
       JOIN child_game_sitting s
         ON s.family_id = i.family_id AND s.child_id = i.child_id AND s.id = i.sitting_id
      WHERE i.family_id = @family AND i.child_id = @child
        AND i.sitting_id = ? AND i.item_id = ?
        AND i.settled = 0 AND i.pending_continue = 0
        AND s.finished = 0 AND s.ended_at IS NULL AND s.current_index = i.idx`,
    c.now, loaded.sitting.id, itemId,
  );
  if (meta.changes === 1) return { text: item.hint ?? null };
  const stillOpen = await c.q.first(
    `SELECT i.hint
       FROM child_game_item i
       JOIN child_game_sitting s
         ON s.family_id = i.family_id AND s.child_id = i.child_id AND s.id = i.sitting_id
      WHERE i.family_id = @family AND i.child_id = @child
        AND i.sitting_id = ? AND i.item_id = ?
        AND i.settled = 0 AND i.pending_continue = 0
        AND s.finished = 0 AND s.ended_at IS NULL AND s.current_index = i.idx`,
    loaded.sitting.id, itemId,
  );
  if (stillOpen) return { text: stillOpen.hint ?? null };
  const after = await loadChildSitting(c.q, loaded.sitting.id);
  if (after.sitting.finished === 1 || after.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  throw new HttpError(409, 'not_the_current_item');
}

async function saveDecoration(c) {
  const raw = JSON.stringify(c.body.state ?? null);
  if (typeof raw !== 'string' || Buffer.byteLength(raw, 'utf8') > MAX_STATE_BYTES) {
    throw new HttpError(400, 'invalid_request');
  }
  const loaded = await loadChildSitting(c.q, c.params.id);
  await c.q.run(
    'UPDATE child_game_sitting SET saved_state = ? WHERE family_id = @family AND child_id = @child AND id = ?',
    raw, loaded.sitting.id,
  );
  return { ok: true };
}

export function registerChildGameSittings({ route: plainRoute, STUDENT }) {
  const route = (method, path, handler) => plainRoute(method, path, STUDENT, (c) => {
    c.q = scoped(c.db, { familyId: c.session.familyId, childId: c.session.childId });
    return handler(c);
  });
  route('POST', '/api/student/worksheets/:lesson/:version/game-sittings', startSitting);
  route('GET', '/api/student/game-sittings/:id', getSitting);
  route('POST', '/api/student/game-sittings/:id/attempts', recordAttempt);
  route('POST', '/api/student/game-sittings/:id/continue', ackContinue);
  route('POST', '/api/student/game-sittings/:id/skip', skipTimeout);
  route('POST', '/api/student/game-sittings/:id/hint', giveHint);
  route('POST', '/api/student/game-sittings/:id/state', saveDecoration);
}
