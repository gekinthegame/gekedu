// The student's lesson: today's list, one session, each answer, and finishing a step.
// The server is the authority throughout: it chooses the questions, grades every answer against
// the approved text, and decides what counts.
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { ASSESSMENT_STAGES, materializeStage, passPercentOf, normaliseAnswer, gradeAnswer } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';
import {
  REVIEW_GAPS, MAX_TRIES_STORED, LESSON_STAGES, UUID, activeMinutes, addDays, first, all, stmt, packRow, packIdsFor, today,
  stateOf, sessionPayload, sessionRow, completionResult,
} from './learning-base.js';
import { lessonState } from './learning-state.js';
import { sameStoredValue } from './canonical.js';
import { startSession } from './learning-start.js';

async function todaysLessons(c) {
  const lessons = [];
  for (const packId of await packIdsFor(c)) lessons.push(await lessonState(c, packId));
  return { today: today(c), lessons };
}

async function session(c) {
  const s = await sessionRow(c, c.params.id);
  if (!s) throw new HttpError(404, 'not_found');
  return sessionPayload(c, s);
}

/** How many answers the server holds for a session. Answers are only ever added, so it only rises. */
const attemptCount = async (c, sessionId) => (await first(c.q, 'SELECT COUNT(*) AS n FROM attempt WHERE child_id = @child AND session_id = ?', sessionId)).n;

async function recordAttempt(c) {
  const s = await sessionRow(c, c.params.id);
  if (!s) throw new HttpError(404, 'not_found');
  const { attemptId, itemId, answer } = c.body;
  if (typeof attemptId !== 'string' || !UUID.test(attemptId) || typeof itemId !== 'string' || itemId.length > 60) throw new HttpError(400, 'invalid_request');
  const clientAt = Number.isSafeInteger(c.body.clientAt) && c.body.clientAt > 0 ? c.body.clientAt : null;
  const assessment = ASSESSMENT_STAGES.has(s.stage);
  // Any `correct` the browser sends is ignored; only the stored, server-graded value is used.
  // sessionState tells a screen that is still showing set-aside work to stand down. The answer is
  // stored either way: being set aside never causes an answer to be refused.
  const reply = async (a) => ({
    saved: true, attemptId: a.id, tryNumber: a.try_number, sessionState: stateOf(await sessionRow(c, s.id)), attempts: await attemptCount(c, s.id),
    ...(assessment ? {} : { correct: a.correct === 1 }),
  });
  const stored = () => first(c.q, 'SELECT * FROM attempt WHERE child_id = @child AND id = ?', attemptId);
  // An id sent again is the same attempt only if its session, item and stored value are the same.
  // The value is compared with what was stored after validation, so no lesson file is needed.
  const sameAttempt = (a) => {
    if (a.session_id !== s.id || a.item_id !== itemId) throw new HttpError(409, 'attempt_id_conflict');
    if (!sameStoredValue(JSON.parse(a.answer), answer)) throw new HttpError(409, 'attempt_id_conflict');
    return reply(a);
  };

  // Sending the same attempt again (a retry after a lost reply, or an offline queue) changes nothing.
  // This comes before the checks for a completed session and for a missing lesson file.
  const already = await stored();
  if (already) return sameAttempt(already);
  if (s.status !== 'in-progress') throw new HttpError(409, 'session_completed');

  const row = await packRow(c, s.pack_id, s.pack_version);
  if (!row || row.sha256 !== s.pack_sha256) throw new HttpError(409, 'content_unavailable');
  // Only an item that belongs to this session's pinned version, stage, and seed can be answered.
  const item = materializeStage(packOf(row), s.stage, s.seed).find((i) => i.id === itemId);
  if (!item) throw new HttpError(422, 'unknown_item');
  const normal = normaliseAnswer(item, answer);
  if (!normal) throw new HttpError(422, 'invalid_answer');
  const correct = gradeAnswer(item, normal) ? 1 : 0;

  let made;
  try {
    // The try number is taken inside the insert, so two answers arriving together get 1 and 2,
    // never the same number, and nothing is added once the session is completed.
    made = await first(c.q,
      `INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing)
         SELECT @family, @child, ?, ?, ?, n.next, ?, ?, ?, ?, n.next > 1, n.next = 1
         FROM (SELECT COALESCE(MAX(try_number), 0) + 1 AS next FROM attempt WHERE child_id = @child AND session_id = ? AND item_id = ?) AS n
         WHERE n.next <= ? AND EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress')
         RETURNING id, try_number, correct`,
      attemptId, s.id, itemId, JSON.stringify(normal), clientAt, c.now, correct, s.id, itemId, MAX_TRIES_STORED, s.id,
    );
  } catch (err) {
    const raced = await stored();
    if (raced) return sameAttempt(raced);
    throw err;
  }
  if (!made) {
    const now = await sessionRow(c, s.id);
    throw new HttpError(409, now.status === 'in-progress' ? 'too_many_tries' : 'session_completed');
  }
  return reply(made);
}

/** What the first tries of this step add up to. Refused if a question has no first try. */
async function stageResult(c, s, pack) {
  const items = materializeStage(pack, s.stage, s.seed);
  // First tries only. They are append-only, so what is read here cannot change before the write.
  const firstTries = await all(c.q, 'SELECT item_id, correct FROM attempt WHERE child_id = @child AND session_id = ? AND try_number = 1', s.id);
  const answered = new Map(firstTries.map((a) => [a.item_id, a.correct]));
  const missing = items.filter((i) => !answered.has(i.id)).length;
  if (missing > 0 || answered.size !== items.length) throw new HttpError(409, 'stage_incomplete', { missing, required: items.length, attempts: await attemptCount(c, s.id) });

  const required = items.length;
  const firstTryCorrect = items.filter((i) => answered.get(i.id) === 1).length;
  const percent = Math.floor((100 * firstTryCorrect) / required);
  const assessment = ASSESSMENT_STAGES.has(s.stage);
  const passed = assessment ? percent >= passPercentOf(pack, s.stage) : true;
  const day = today(c);
  const token = randomToken(12);
  const timing = await all(c.q, 'SELECT received_at, client_at FROM attempt WHERE child_id = @child AND session_id = ? ORDER BY received_at, rowid', s.id);
  const minutes = activeMinutes(s.started_at, timing, c.now);
  // A mastery check may be taken before the lesson. The log says so; it never claims a step.
  const stepsDone = s.stage === 'mastery'
    ? (await all(c.q, "SELECT DISTINCT stage FROM learning_session WHERE child_id = @child AND standard = ? AND status = 'completed' AND stage IN ('learn', 'guided', 'practice')", s.standard)).length
    : LESSON_STAGES.length;
  const beforeLesson = stepsDone < LESSON_STAGES.length ? '; taken before the lesson was finished' : '';
  const summary = s.stage === 'learn'
    ? `${STAGE_LABEL.learn}: ${required} screens`
    : `${STAGE_LABEL[s.stage]}: ${firstTryCorrect} of ${required} right on the first try (${percent}%)${assessment ? (passed ? ', passed' : ', not yet passed') : ''}${beforeLesson}`;
  return { required, firstTryCorrect, percent, passed, day, token, minutes, summary };
}

async function completionWrites(c, s, pack, result, seen) {
  const { firstTryCorrect, percent, passed, day, token, minutes, summary } = result;

  // Everything below is one atomic write. The first statement completes the session only if it is
  // still in progress, still has a first try for every item and, when the request named how many
  // answers it had seen, still holds exactly that many. Every later statement applies only
  // if THIS request's token is the one that completed it, so a duplicate or simultaneous request
  // writes nothing, and a failure anywhere leaves the session exactly as it was.
  const mine = 'EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND completion_token = ?)';
  const masteryPass = s.stage === 'mastery' && passed ? 1 : 0;
  const writes = [
    stmt(c.q,
      `UPDATE learning_session
         SET status = 'completed', set_aside = 0, completed_at = ?, school_day = ?, completion_token = ?, first_try_correct = ?, percent = ?, passed = ?,
             counted = CASE WHEN ? = 1 AND NOT EXISTS (SELECT 1 FROM mastery_day WHERE child_id = @child AND standard = ? AND school_day = ?) THEN 1 ELSE 0 END
         WHERE child_id = @child AND id = ? AND status = 'in-progress'
           AND (SELECT COUNT(*) FROM attempt WHERE child_id = @child AND session_id = ? AND try_number = 1) = required
           AND (? IS NULL OR (SELECT COUNT(*) FROM attempt WHERE child_id = @child AND session_id = ?) = ?)`,
      c.now, day, token, firstTryCorrect, percent, passed ? 1 : 0, masteryPass, s.standard, day, s.id, s.id, seen, s.id, seen,
    ),
  ];
  if (masteryPass) {
    writes.push(
      // One counted pass per school day: a second pass on the same day is kept but adds no day.
      stmt(c.q, `INSERT INTO mastery_day (family_id, child_id, standard, school_day, session_id, percent) SELECT @family, @child, ?, ?, ?, ? WHERE ${mine} ON CONFLICT (child_id, standard, school_day) DO NOTHING`,
        s.standard, day, s.id, percent, s.id, token),
      // Mastery needs passes on two different school days.
      stmt(c.q, `INSERT INTO mastery (family_id, child_id, standard, mastered_at, mastered_day, session_id) SELECT @family, @child, ?, ?, ?, ?
                    WHERE ${mine} AND (SELECT COUNT(*) FROM mastery_day WHERE child_id = @child AND standard = ?) >= 2 ON CONFLICT (child_id, standard) DO NOTHING`,
        s.standard, c.now, day, s.id, s.id, token, s.standard),
      stmt(c.q, `INSERT INTO review_schedule (family_id, child_id, standard, due_day, step, updated_at) SELECT @family, @child, ?, ?, 0, ?
                    WHERE ${mine} AND EXISTS (SELECT 1 FROM mastery WHERE child_id = @child AND standard = ?) ON CONFLICT (child_id, standard) DO NOTHING`,
        s.standard, addDays(day, REVIEW_GAPS[0]), c.now, s.id, token, s.standard),
    );
  }
  if (s.stage === 'review') {
    const schedule = await first(c.q, 'SELECT step FROM review_schedule WHERE child_id = @child AND standard = ?', s.standard);
    const step = passed ? Math.min((schedule?.step ?? 0) + 1, REVIEW_GAPS.length - 1) : 0;
    writes.push(stmt(c.q, `UPDATE review_schedule SET step = ?, due_day = ?, updated_at = ?, last_session_id = ? WHERE child_id = @child AND standard = ? AND ${mine}`,
      step, addDays(day, REVIEW_GAPS[step]), c.now, s.id, s.standard, s.id, token));
  }
  writes.push(stmt(c.q,
    `INSERT INTO activity_log (family_id, child_id, session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at)
       SELECT @family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${mine}`,
    s.id, day, s.standard, s.pack_id, s.pack_version, pack.title, s.stage, summary, minutes, c.now, s.id, token,
  ));
  return writes;
}

/** The count a "finished" names, or null when it names none (an older page). */
function seenOf(body) {
  if (!Object.hasOwn(body, 'seen')) return null;
  if (!Number.isSafeInteger(body.seen) || body.seen < 0) throw new HttpError(400, 'invalid_request', { field: 'seen' });
  return body.seen;
}

/** Why the completing write changed nothing, looked up afresh. */
async function notCompleted(c, s, required, seen) {
  const attempts = await attemptCount(c, s.id);
  const firstTries = (await first(c.q, 'SELECT COUNT(*) AS n FROM attempt WHERE child_id = @child AND session_id = ? AND try_number = 1', s.id)).n;
  if (seen === null || firstTries < required) return new HttpError(409, 'stage_incomplete', { required, attempts });
  // Every question has a first try, so the only condition left is the count: an answer was stored
  // after this "finished" was sent.
  return new HttpError(409, 'session_changed', { attempts });
}

async function complete(c) {
  const seen = seenOf(c.body);
  let s = await sessionRow(c, c.params.id);
  if (!s) throw new HttpError(404, 'not_found');
  const finish = async (row) => ({ ...completionResult(row), next: await lessonState(c, row.pack_id) });
  // Completing twice describes the result that was committed the first time, whatever was seen.
  if (s.status === 'completed') return finish(s);

  const row = await packRow(c, s.pack_id, s.pack_version);
  if (!row || row.sha256 !== s.pack_sha256) throw new HttpError(409, 'content_unavailable');
  const pack = packOf(row);
  const result = await stageResult(c, s, pack);
  await c.q.batch(await completionWrites(c, s, pack, result, seen));

  s = await sessionRow(c, s.id);
  if (s.status !== 'completed') throw await notCompleted(c, s, result.required, seen);
  return finish(s);
}

export function registerStudent(route, STUDENT) {
  route('GET', '/api/student/today', STUDENT, todaysLessons);
  route('POST', '/api/student/sessions', STUDENT, startSession);
  route('GET', '/api/student/sessions/:id', STUDENT, session);
  route('POST', '/api/student/sessions/:id/attempts', STUDENT, recordAttempt);
  route('POST', '/api/student/sessions/:id/complete', STUDENT, complete);
}
