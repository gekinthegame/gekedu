// Pure view, loading, dealing, and parent-history helpers for child game sittings (AG-12 L5c).
// Never imports tools/lesson/* (check K12). All queries use scoped() with @family/@child.
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { fromBase64 } from './lessons.js';
import { workedAnswer } from './game-worked.js';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
export const MAX_STATE_BYTES = 4096;
const MAX_EXPLANATION_CHARS = 600;
const SUPPORTED_TYPES = new Set(['build-number', 'number-entry', 'choose-one']);

export const ownerOf = (c) => `${c.session.familyId}.${c.session.childId}`;
export const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const parseJsonSafe = (raw, fallback = null) => (typeof raw === 'string' ? JSON.parse(raw) : fallback);

export function parseVersion(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 999999) throw new HttpError(404, 'not_found');
  return n;
}

export function boundWorked(worked) {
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
export function childSittingView(sitting, items, attemptCount, env, gameState) {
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

export async function lessonFileJson(q, lessonId, version, filePath) {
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

export async function loadChildSitting(q, sittingId) {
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

export function replayStartReply(c, loaded, extra = {}) {
  return {
    owner: ownerOf(c),
    sitting: childSittingView(loaded.sitting, loaded.items, loaded.attempts, c.env, loaded.gameState),
    ...extra,
  };
}

export function dealItemsForStage(c, lessonRow, lessonJson, targetStage, gameRow, seed) {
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

export function receiptFromTry(c, row, { replayed = false } = {}) {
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

function formatHistoryItem(it, tries, hints, keyEntries, lessonMarking) {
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
    const hintRows = await qChild.all(
      'SELECT item_id FROM child_game_hint WHERE family_id = @family AND child_id = @child AND sitting_id = ?',
      s.id,
    );
    const hints = new Set(hintRows.map((h) => h.item_id));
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
      items: items.map((it) => formatHistoryItem(it, tries, hints, keyEntries, lessonMarking)),
    });
  }
  return out;
}
