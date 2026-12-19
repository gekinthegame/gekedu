// Lesson format part L5c (AG-12): child game sittings, lookup-first idempotent starts and tries,
// server marking, item-bound continue/skip/hint, and parent game history.
// Pure API module: never imports tools/lesson/* (check K12). All queries use scoped() with @family/@child.
import { randomUUID } from 'node:crypto';
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { scoped } from './scope.js';
import { canonical } from './canonical.js';
import { fromBase64 } from './lessons.js';
import { workedAnswer } from './game-worked.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const MAX_STATE_BYTES = 4096;
const MAX_EXPLANATION_CHARS = 600;
const SUPPORTED_TYPES = new Set(['build-number', 'number-entry', 'choose-one']);

const ownerOf = (c) => `${c.session.familyId}.${c.session.childId}`;
const parseVersion = (value) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 999999) throw new HttpError(404, 'not_found');
  return n;
};
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isConflict = (err) => /constraint|abort|unique/i.test(String(err?.message));

const parseJsonSafe = (raw, fallback = null) => (typeof raw === 'string' ? JSON.parse(raw) : fallback);

function boundWorked(worked) {
  if (!worked) return null;
  const explanation = typeof worked.explanation === 'string' && worked.explanation.length > MAX_EXPLANATION_CHARS
    ? worked.explanation.slice(0, MAX_EXPLANATION_CHARS)
    : (worked.explanation ?? '');
  return { ...worked, explanation };
}

function itemForGame(item) {
  return {
    itemId: item.item_id,
    role: item.role,
    itemType: item.item_type,
    prompt: item.prompt,
    data: parseJsonSafe(item.data_json, {}),
    tryNumber: item.tries_used + 1,
  };
}

function themePayload(sitting, env) {
  if (!sitting.theme_id || !sitting.theme_version) return null;
  const files = typeof env?.themeFiles === 'function' ? env.themeFiles(sitting.theme_id, sitting.theme_version) : [];
  return { id: sitting.theme_id, version: sitting.theme_version, files };
}

/** Public child-safe view of a game sitting. Never exposes keys or explanations before completion/3rd miss. */
function childSittingView(sitting, items, attemptCount, env, gameState) {
  const current = sitting.finished === 0 ? items.find((it) => it.idx === sitting.current_index) ?? null : null;
  const pendingContinue = Boolean(current && current.pending_continue === 1 && current.worked_json);
  const worked = pendingContinue ? boundWorked(parseJsonSafe(current.worked_json)) : null;
  const itemTypes = [...new Set(items.map((it) => it.item_type))];
  return {
    id: sitting.id,
    lessonId: sitting.lesson_id,
    lessonVersion: sitting.lesson_version,
    stageName: sitting.stage_name,
    gameId: sitting.game_id,
    gameVersion: sitting.game_version,
    entry: sitting.entry || 'index.html',
    mode: sitting.mode,
    itemTypes,
    theme: themePayload(sitting, env),
    withdrawn: gameState === 'withdrawn',
    savedState: parseJsonSafe(sitting.saved_state, null),
    total: sitting.item_count,
    done: sitting.finished === 1 ? sitting.item_count : sitting.current_index,
    attempts: attemptCount,
    finished: sitting.finished === 1,
    ended: sitting.ended_at !== null,
    noClock: Boolean(current?.no_clock),
    pendingContinue,
    pendingContinueItemId: pendingContinue ? current.item_id : null,
    worked,
    item: current && !pendingContinue && current.settled === 0 ? itemForGame(current) : null,
  };
}

async function lessonFileJson(q, lessonId, version, filePath) {
  const row = await q.first(
    'SELECT content FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND path = ?',
    lessonId, version, filePath,
  );
  if (!row) throw new HttpError(409, 'content_unavailable');
  return JSON.parse(new TextDecoder().decode(fromBase64(row.content)));
}

/** Practice stage names for a lesson JSON, strictly excluding mastery checks (G4). */
export function practiceStagesOf(lessonJson, lessonDealing) {
  if (!lessonDealing || !lessonJson) return [];
  return lessonDealing.sittingsOf(lessonJson).filter((s) => s.kind === 'stage').map((s) => s.name);
}

async function loadChildSitting(q, sittingId) {
  if (typeof sittingId !== 'string' || !UUID_RE.test(sittingId)) throw new HttpError(404, 'not_found');
  const sitting = await q.first(
    `SELECT s.*, g.state AS game_state
       FROM child_game_sitting s
       JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version
      WHERE s.family_id = @family AND s.child_id = @child AND s.id = ?`,
    sittingId,
  );
  if (!sitting) throw new HttpError(404, 'not_found');
  const items = await q.all(
    'SELECT * FROM child_game_item WHERE family_id = @family AND child_id = @child AND sitting_id = ? ORDER BY idx',
    sitting.id,
  );
  const countRow = await q.first(
    'SELECT COUNT(*) AS n FROM child_game_try WHERE family_id = @family AND child_id = @child AND sitting_id = ?',
    sitting.id,
  );
  return { sitting, items, attempts: countRow?.n ?? 0, gameState: sitting.game_state };
}

function replayStartReply(c, loaded, extra = {}) {
  return {
    owner: ownerOf(c),
    sitting: childSittingView(loaded.sitting, loaded.items, loaded.attempts, c.env, loaded.gameState),
    ...extra,
  };
}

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

function dealItemsForStage(c, lessonRow, lessonJson, targetStage, gameRow, seed) {
  const { dealSitting, itemsOf } = c.env.lessonDealing;
  const dealtBySegment = dealSitting(lessonJson, lessonRow.sha256, targetStage, seed);
  const byIdentity = itemsOf(lessonJson);
  const allowedTypes = parseJsonSafe(gameRow.item_types, []);
  const allowedRoles = parseJsonSafe(gameRow.roles, []);
  const built = [];
  dealtBySegment.forEach((identities, segIdx) => {
    const role = targetStage.roles[segIdx] || 'main';
    for (const identity of identities) {
      const q = byIdentity.get(identity);
      if (!q || !SUPPORTED_TYPES.has(q.type)) throw new HttpError(409, 'unsupported_game_item');
      if (!allowedTypes.includes(q.type) || !allowedRoles.includes(role)) throw new HttpError(409, 'game_lacks_parts');
      built.push({
        idx: built.length,
        itemId: `g-${built.length + 1}-${randomToken(4)}`,
        identity,
        role,
        itemType: q.type,
        prompt: q.prompt,
        data: q.data,
        hint: q.hint ?? null,
      });
    }
  });
  if (built.length === 0) throw new HttpError(409, 'no_game_stage');
  return built;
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
    if (err instanceof HttpError || !isConflict(err)) throw err;
    const retried = await resolveStartKeyOrJoin(c, target);
    if (retried) return retried;
    throw new HttpError(409, 'sitting_already_open');
  }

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

  const seed = randomToken(16);
  const dealt = dealItemsForStage(c, lesson, lessonJson, targetStage, game, seed);
  const manifest = parseJsonSafe(game.manifest, {});
  const entry = typeof manifest?.entry === 'string' && manifest.entry.length > 0 ? manifest.entry : 'index.html';
  const themeId = lessonJson.theme?.themeId ?? null;
  const themeVersion = lessonJson.theme?.version ?? null;
  const sittingId = randomUUID();

  try {
    await c.q.batch([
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
    ]);
  } catch (err) {
    if (!isConflict(err)) throw err;
    const retried = await resolveStartKeyOrJoin(c, target);
    if (retried) return retried;
    throw new HttpError(409, 'game_not_offered');
  }
  return replayStartReply(c, await loadChildSitting(c.q, sittingId));
}

async function getSitting(c) {
  return replayStartReply(c, await loadChildSitting(c.q, c.params.id));
}

function receiptFromTry(c, row, { replayed = false } = {}) {
  const done = row.done === 1;
  const correct = row.correct === 1;
  const worked = done ? boundWorked(parseJsonSafe(row.worked_json)) : null;
  return {
    saved: true,
    ...(replayed ? { replayed: true } : {}),
    owner: ownerOf(c),
    sittingId: row.sitting_id,
    attemptId: row.attempt_id,
    itemId: row.item_id,
    tryNumber: row.try_number,
    correct,
    done,
    pendingContinue: !correct && done,
    ...(done && worked ? { worked, ...(worked.gameMessage ? { reveal: worked.gameMessage } : {}) } : {}),
  };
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

async function recordAttempt(c) {
  const sittingId = c.params.id;
  const { attemptId, itemId, value } = c.body;
  if (typeof attemptId !== 'string' || !UUID_RE.test(attemptId)
    || typeof itemId !== 'string' || !ID_RE.test(itemId)
    || !isPlainObject(value)) {
    throw new HttpError(400, 'invalid_request');
  }
  const canonicalValue = canonical(value);

  // Lookup-first replay BEFORE checking finished or current item (L5C-D4).
  const loaded = await loadChildSitting(c.q, sittingId);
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
  if (!keyEntry) throw new HttpError(409, 'content_unavailable');
  const question = { id: item.item_id, type: item.item_type, data: parseJsonSafe(item.data_json, {}) };
  const marker = c.env.lessonMarking.TYPES[item.item_type];
  if (!marker) throw new HttpError(409, 'content_unavailable');
  const marked = marker.mark(question, keyEntry, value);
  if (!marked.ok) throw new HttpError(422, 'invalid_answer');

  const tryNumber = item.tries_used + 1;
  const done = marked.correct || tryNumber >= 3;
  const pendingContinue = !marked.correct && done;
  const scored = tryNumber === 1 ? 1 : 0;
  const hintRow = await c.q.first(
    'SELECT 1 AS x FROM child_game_hint WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?',
    loaded.sitting.id, itemId,
  );
  const assisted = hintRow ? 1 : 0;
  const worked = done ? boundWorked(workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct })) : null;
  const workedJson = worked ? JSON.stringify(worked) : null;
  const nextIndex = marked.correct ? loaded.sitting.current_index + 1 : loaded.sitting.current_index;
  const isFinished = marked.correct && nextIndex >= loaded.sitting.item_count;

  const stmts = [
    c.q.stmt(
      `INSERT INTO child_game_try
         (id, family_id, child_id, sitting_id, item_id, attempt_id, try_number, value_json,
          canonical_value, correct, done, scored, assisted, worked_json, created_at)
       VALUES (?, @family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(), loaded.sitting.id, itemId, attemptId, tryNumber, JSON.stringify(value),
      canonicalValue, marked.correct ? 1 : 0, done ? 1 : 0, scored, assisted, workedJson, c.now,
    ),
    c.q.stmt(
      `UPDATE child_game_item
          SET tries_used = ?, settled = ?, pending_continue = ?, worked_json = ?
        WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?`,
      tryNumber, done ? 1 : 0, pendingContinue ? 1 : 0, workedJson, loaded.sitting.id, itemId,
    ),
    c.q.stmt(
      `UPDATE child_game_sitting
          SET current_index = ?, finished = ?, completed_at = ?
        WHERE family_id = @family AND child_id = @child AND id = ?`,
      nextIndex, isFinished ? 1 : 0, isFinished ? c.now : null, loaded.sitting.id,
    ),
  ];
  if (isFinished) {
    stmts.push(c.q.stmt(
      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)
        WHERE family_id = @family AND child_id = @child AND sitting_id = ?`,
      c.now, loaded.sitting.id,
    ));
  }

  try {
    await c.q.batch(stmts);
  } catch (err) {
    if (!isConflict(err)) throw err;
    const raced = await lookupAttemptReceipt(c, loaded.sitting.id, attemptId, itemId, canonicalValue);
    if (raced) return raced;
    const after = await loadChildSitting(c.q, loaded.sitting.id);
    if (after.sitting.finished === 1 || after.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
    const nowItem = after.items.find((it) => it.idx === after.sitting.current_index);
    throw new HttpError(409, nowItem?.pending_continue === 1 ? 'pending_continue' : 'wrong_item');
  }

  return receiptFromTry(c, {
    sitting_id: loaded.sitting.id,
    attempt_id: attemptId,
    item_id: itemId,
    try_number: tryNumber,
    correct: marked.correct ? 1 : 0,
    done: done ? 1 : 0,
    worked_json: workedJson,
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
  if (target.idx !== loaded.sitting.current_index || target.pending_continue !== 1) {
    throw new HttpError(409, 'not_pending_continue');
  }
  const nextIdx = loaded.sitting.current_index + 1;
  const doneAll = nextIdx >= loaded.sitting.item_count;
  const stmts = [
    c.q.stmt(
      `UPDATE child_game_item SET pending_continue = 0
        WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?`,
      loaded.sitting.id, target.item_id,
    ),
    c.q.stmt(
      `UPDATE child_game_sitting SET current_index = ?, finished = ?, completed_at = ?
        WHERE family_id = @family AND child_id = @child AND id = ?`,
      nextIdx, doneAll ? 1 : 0, doneAll ? c.now : null, loaded.sitting.id,
    ),
  ];
  if (doneAll) {
    stmts.push(c.q.stmt(
      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)
        WHERE family_id = @family AND child_id = @child AND sitting_id = ?`,
      c.now, loaded.sitting.id,
    ));
  }
  await c.q.batch(stmts);
  return replayStartReply(c, await loadChildSitting(c.q, loaded.sitting.id));
}

async function skipTimeout(c) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const loaded = await loadChildSitting(c.q, c.params.id);
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const item = loaded.items.find((it) => it.idx === loaded.sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1) throw new HttpError(409, 'not_the_current_item');
  await c.q.run(
    `UPDATE child_game_item SET no_clock = 1
      WHERE family_id = @family AND child_id = @child AND sitting_id = ? AND item_id = ?`,
    loaded.sitting.id, itemId,
  );
  return { ok: true, itemId, noClock: true };
}

async function giveHint(c) {
  const { itemId } = c.body;
  if (typeof itemId !== 'string' || !ID_RE.test(itemId)) throw new HttpError(400, 'invalid_request');
  const loaded = await loadChildSitting(c.q, c.params.id);
  if (loaded.sitting.finished === 1 || loaded.sitting.ended_at !== null) throw new HttpError(409, 'sitting_finished');
  const item = loaded.items.find((it) => it.idx === loaded.sitting.current_index);
  if (!item || item.item_id !== itemId || item.settled === 1) throw new HttpError(409, 'not_the_current_item');
  await c.q.run(
    `INSERT OR IGNORE INTO child_game_hint (family_id, child_id, sitting_id, item_id, created_at)
     VALUES (@family, @child, ?, ?, ?)`,
    loaded.sitting.id, itemId, c.now,
  );
  return { text: item.hint ?? null };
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

/** Parent-only read of all game sittings for one child on one lesson version (including stopped/withdrawn). */
export async function childGameHistory(qChild, lessonRow, keyEntries, lessonMarking) {
  const sittings = await qChild.all(
    `SELECT s.*, g.title AS game_title, g.state AS game_state
       FROM child_game_sitting s
       JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version
      WHERE s.family_id = @family AND s.child_id = @child AND s.lesson_id = ? AND s.lesson_version = ?
      ORDER BY s.created_at, s.id`,
    lessonRow.lesson_id, lessonRow.version,
  );
  if (sittings.length === 0) return [];
  const out = [];
  for (const s of sittings) {
    const items = await qChild.all(
      'SELECT * FROM child_game_item WHERE family_id = @family AND child_id = @child AND sitting_id = ? ORDER BY idx',
      s.id,
    );
    const tries = await qChild.all(
      'SELECT * FROM child_game_try WHERE family_id = @family AND child_id = @child AND sitting_id = ? ORDER BY item_id, try_number',
      s.id,
    );
    const hints = new Set(
      (await qChild.all(
        'SELECT item_id FROM child_game_hint WHERE family_id = @family AND child_id = @child AND sitting_id = ?',
        s.id,
      )).map((h) => h.item_id),
    );
    out.push({
      id: s.id,
      stageName: s.stage_name,
      mode: s.mode,
      gameId: s.game_id,
      gameVersion: s.game_version,
      gameTitle: s.game_title,
      gameWithdrawn: s.game_state === 'withdrawn',
      finished: s.finished === 1,
      createdAt: s.created_at,
      completedAt: s.completed_at,
      items: items.map((it) => {
        const data = parseJsonSafe(it.data_json, {});
        const keyEntry = keyEntries?.[it.identity] ?? null;
        const itemTries = tries.filter((t) => t.item_id === it.item_id).map((t) => ({
          tryNumber: t.try_number,
          value: parseJsonSafe(t.value_json, {}),
          correct: t.correct === 1,
          done: t.done === 1,
          scored: t.scored === 1,
          assisted: t.assisted === 1,
          worked: parseJsonSafe(t.worked_json, null),
          at: t.created_at,
        }));
        const answerInfo = keyEntry && lessonMarking?.TYPES?.[it.item_type]
          ? workedAnswer({ itemType: it.item_type, data, keyEntry, value: {}, correct: false })
          : null;
        return {
          idx: it.idx,
          itemId: it.item_id,
          identity: it.identity,
          itemType: it.item_type,
          prompt: it.prompt,
          data,
          answerText: answerInfo?.answerText ?? '',
          explanation: typeof keyEntry?.explanation === 'string' ? keyEntry.explanation : '',
          hintUsed: hints.has(it.item_id),
          noClock: it.no_clock === 1,
          tries: itemTries,
        };
      }),
    });
  }
  return out;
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
