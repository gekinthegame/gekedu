// What the learning routes share: the rules' numbers, school days, and how a session is read.
// Every query goes through the request's doorway (scope.js): c.q. For a student it is that child
// of that family. For a parent it is their family, with the child they asked about.
import { HttpError } from './http.js';
import { ASSESSMENT_STAGES, TEST_EXEMPTION, materializeStage, itemForStudent } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';

/** Days after mastery (then after each passed review) until the next review is due. */
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
export const MAX_TRIES_STORED = 10;
/** New mastery checks the student may start in one school day (the parent's decision, 2026-11-23). */
export const CHECKS_PER_DAY = 2;
export const LESSON_STAGES = ['learn', 'guided', 'practice'];
export const TRIES_BEFORE_ANSWER_SHOWN = 3;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const SHA256 = /^[0-9a-f]{64}$/;
/** Child-and-lesson pairs one approval request may name. */
export const MAX_APPROVAL_PAIRS = 50;

// A family's version with its text. The text is the family's own copy or, for a pointer, the
// library's; the library row with the same pack, version and hash (if there is one) also says
// whether that exact lesson has been withdrawn.
export const PACK_SELECT = `SELECT p.family_id, p.pack_id, p.version, p.standard, p.title, p.state, p.sha256, p.library_sha256, p.imported_at, p.approved_at, p.retired_at,
       COALESCE(p.content, l.content) AS content, l.state AS library_state, l.withdrawn_at, l.withdrawn_reason
  FROM pack_version p LEFT JOIN library_pack l ON l.pack_id = p.pack_id AND l.version = p.version AND l.sha256 = p.sha256`;
/** Rule 3, for the family version aliased p. */
export const NOT_WITHDRAWN = "NOT EXISTS (SELECT 1 FROM library_pack w WHERE w.pack_id = p.pack_id AND w.version = p.version AND w.sha256 = p.sha256 AND w.state = 'withdrawn')";

/** A gap longer than this between two answers is a pause (stopped, page closed, away), not learning. */
export const IDLE_LIMIT_MS = 5 * 60 * 1000;

/**
 * An estimate of the minutes actually spent on a stage, for the parent's activity log.
 *
 * It adds up the gaps between one answer and the next, and leaves out any gap longer than
 * IDLE_LIMIT_MS, so "Stop for now", a closed page, or an overnight break is not counted as learning.
 * Between answers the browser's own answer times are used, because answers given while the server
 * was unreachable all arrive together; the server's times are used where the browser's are missing,
 * run backwards, or jump. The total can never exceed the time that really passed on the server's clock,
 * so a browser cannot report more than that. It is an estimate: the time before the first answer of
 * a stage worked entirely offline is not counted. Never used for scoring.
 */
export function activeMinutes(startedAt, attempts, now) {
  let total = 0;
  let previous = null;
  for (const a of attempts) {
    const counts = (gap) => gap !== null && gap >= 0 && gap <= IDLE_LIMIT_MS;
    const byServer = a.received_at - (previous ? previous.received_at : startedAt);
    const byBrowser = previous && a.client_at !== null && previous.client_at !== null ? a.client_at - previous.client_at : null;
    if (counts(byBrowser)) total += byBrowser;
    else if (counts(byServer)) total += byServer;
    previous = a;
  }
  const last = now - (previous ? previous.received_at : startedAt);
  if (last >= 0 && last <= IDLE_LIMIT_MS) total += last;
  total = Math.min(total, Math.max(0, now - startedAt));
  return Math.max(1, Math.round(total / 60000));
}

export function schoolDay(timeZone, ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const first = (q, sql, ...args) => q.first(sql, ...args);
export const all = (q, sql, ...args) => q.all(sql, ...args);
export const stmt = (q, sql, ...args) => q.stmt(sql, ...args);
export const CHILD_ID = /^[A-Za-z0-9_-]{8,64}$/;

export const packRow = (c, packId, version) => first(c.q, `${PACK_SELECT} WHERE p.family_id = @family AND p.pack_id = ? AND p.version = ?`, packId, version);
/** The newest version of a lesson this child may start work on now: the three rules. */
export const currentFor = (c, packId) => first(c.q,
  `${PACK_SELECT} JOIN child_lesson cl ON cl.pack_id = p.pack_id AND cl.version = p.version
     WHERE p.family_id = @family AND cl.child_id = @child AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}
     ORDER BY p.version DESC LIMIT 1`, packId);
/** Every lesson this child has been given, or has work on (so history and unfinished work stay reachable). */
export const packIdsFor = async (c) => (await all(c.q,
  'SELECT pack_id FROM child_lesson WHERE child_id = @child UNION SELECT pack_id FROM learning_session WHERE child_id = @child ORDER BY pack_id')).map((r) => r.pack_id);
export const today = (c) => schoolDay(c.config.schoolTz, c.now);
export const usable = (c, pack) => pack.themeExempt !== TEST_EXEMPTION || c.config.allowTestPacks;

/** 'open', 'set-aside', or 'completed'. Set-aside work is unfinished work that is not the open one. */
export const stateOf = (s) => (s.status === 'completed' ? 'completed' : s.set_aside === 1 ? 'set-aside' : 'open');

export async function sessionPayload(c, s) {
  const row = await packRow(c, s.pack_id, s.pack_version);
  // The session is pinned to exact bytes. If they are not what was pinned, stop rather than substitute.
  if (!row || row.sha256 !== s.pack_sha256) throw new HttpError(409, 'content_unavailable');
  const pack = packOf(row);
  const assessment = ASSESSMENT_STAGES.has(s.stage);
  const attempts = await all(c.q, 'SELECT id, item_id, try_number, answer, correct FROM attempt WHERE child_id = @child AND session_id = ? ORDER BY received_at, rowid', s.id);
  return {
    session: {
      id: s.id, packId: s.pack_id, packVersion: s.pack_version, packSha256: s.pack_sha256, title: pack.title,
      stage: s.stage, stageLabel: STAGE_LABEL[s.stage], status: s.status, state: stateOf(s), assessment,
      triesBeforeAnswer: assessment ? 1 : TRIES_BEFORE_ANSWER_SHOWN,
    },
    items: materializeStage(pack, s.stage, s.seed).map((item) => itemForStudent(item, s.stage)),
    // In an assessment the stored correctness is never sent to the browser.
    attempts: attempts.map((a) => ({ attemptId: a.id, itemId: a.item_id, tryNumber: a.try_number, answer: JSON.parse(a.answer), ...(assessment ? {} : { correct: a.correct === 1 }) })),
  };
}

export const sessionRow = async (c, id) => {
  if (typeof id !== 'string' || !UUID.test(id)) throw new HttpError(400, 'invalid_request', { field: 'sessionId' });
  return first(c.q, 'SELECT * FROM learning_session WHERE child_id = @child AND id = ?', id);
};

export function completionResult(s) {
  const assessment = ASSESSMENT_STAGES.has(s.stage);
  return {
    completed: true, sessionId: s.id, stage: s.stage, schoolDay: s.school_day,
    ...(assessment ? { passed: s.passed === 1, counted: s.counted === 1 } : {}),
  };
}
