// The parent's lessons and the student's lesson. Registered into the router by app.js.
//
// Since family slice F2 (docs/FAMILY_TRACK_F2.md) a lesson reaches a child only when that child's
// parent approved that exact version for that child. A family's pack_version row is either an own
// copy (the text) or a pointer to the library (no text); what each child may work on is in
// child_lesson. THE THREE RULES for starting work, checked at the moment the start is written:
//   1. the child has a child_lesson row for the version in state 'approved';
//   2. the family's pack_version row is 'approved';
//   3. no library version with the same pack, version and hash is withdrawn.
//
// The server is the authority throughout: it pins the pack version when a session starts, chooses
// the questions, grades every answer against the approved text, and decides what counts.
import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { scoped, crossFamily } from './scope.js';
import {
  STAGES, ASSESSMENT_STAGES, TEST_EXEMPTION, materializeStage, passPercentOf,
  itemForStudent, normaliseAnswer, gradeAnswer,
} from './packs.js';
import { STAGE_LABEL, packOf, checkContent, previewOf } from './library.js';

/** Days after mastery (then after each passed review) until the next review is due. */
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
const MAX_TRIES_STORED = 10;
/** New mastery checks the student may start in one school day (the parent's decision, 2026-11-23). */
export const CHECKS_PER_DAY = 2;
const LESSON_STAGES = ['learn', 'guided', 'practice'];
const TRIES_BEFORE_ANSWER_SHOWN = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA256 = /^[0-9a-f]{64}$/;
/** Child-and-lesson pairs one approval request may name. */
export const MAX_APPROVAL_PAIRS = 50;

// A family's version with its text. The text is the family's own copy or, for a pointer, the
// library's; the library row with the same pack, version and hash (if there is one) also says
// whether that exact lesson has been withdrawn.
const PACK_SELECT = `SELECT p.family_id, p.pack_id, p.version, p.standard, p.title, p.state, p.sha256, p.library_sha256, p.imported_at, p.approved_at, p.retired_at,
       COALESCE(p.content, l.content) AS content, l.state AS library_state, l.withdrawn_at, l.withdrawn_reason
  FROM pack_version p LEFT JOIN library_pack l ON l.pack_id = p.pack_id AND l.version = p.version AND l.sha256 = p.sha256`;
/** Rule 3, for the family version aliased p. */
const NOT_WITHDRAWN = "NOT EXISTS (SELECT 1 FROM library_pack w WHERE w.pack_id = p.pack_id AND w.version = p.version AND w.sha256 = p.sha256 AND w.state = 'withdrawn')";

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

// ---- school days --------------------------------------------------------------------------------
export function schoolDay(timeZone, ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Fill in the start day of unfinished sessions created before migration 0003. Completed sessions
 * are final and are not touched; for those, the completion day stands in when tries are counted.
 */
export async function backfillStartDays(rawDb, timeZone) {
  // A start-up job over every family's unfinished sessions; each row is updated under its own owner.
  const rows = await crossFamily(rawDb, 'housekeeping').all("SELECT family_id, child_id, id, started_at FROM learning_session WHERE started_day IS NULL AND status = 'in-progress'");
  for (const row of rows) {
    await scoped(rawDb, { familyId: row.family_id, childId: row.child_id }).run(
      "UPDATE learning_session SET started_day = ? WHERE child_id = @child AND id = ? AND started_day IS NULL AND status = 'in-progress'", schoolDay(timeZone, row.started_at), row.id,
    );
  }
  return rows.length;
}

export function registerLearning({ route: plainRoute, PARENT, STUDENT }) {
  // Every query below goes through the request's doorway (scope.js): c.q. For a student it is that
  // child of that family. For a parent it is their family, with the child they asked about.
  const first = (q, sql, ...args) => q.first(sql, ...args);
  const all = (q, sql, ...args) => q.all(sql, ...args);
  const stmt = (q, sql, ...args) => q.stmt(sql, ...args);
  const CHILD_ID = /^[A-Za-z0-9_-]{8,64}$/;
  /** Which child a parent's request is about: the one named, or the only one. Always their own. */
  async function parentChild(c) {
    const family = scoped(c.db, { familyId: c.session.familyId });
    const wanted = c.url.searchParams.get('child');
    if (wanted !== null) {
      // Another family's child and a child that does not exist get the same reply.
      if (!CHILD_ID.test(wanted) || !(await family.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', wanted))) throw new HttpError(404, 'not_found');
      return wanted;
    }
    const children = await family.all('SELECT id FROM child WHERE family_id = @family ORDER BY created_at, rowid LIMIT 2');
    if (children.length === 1) return children[0].id;
    throw new HttpError(children.length === 0 ? 404 : 400, children.length === 0 ? 'no_children' : 'child_required');
  }
  const route = (method, path, roles, handler) => plainRoute(method, path, roles, async (c) => {
    const { familyId, childId } = c.session;
    if (roles === STUDENT) c.q = scoped(c.db, { familyId, childId });
    else if (path.startsWith('/api/parent/learning')) c.q = scoped(c.db, { familyId, childId: await parentChild(c) });
    else c.q = scoped(c.db, { familyId });
    return handler(c);
  });

  const packRow = (c, packId, version) => first(c.q, `${PACK_SELECT} WHERE p.family_id = @family AND p.pack_id = ? AND p.version = ?`, packId, version);
  /** The newest version of a lesson this child may start work on now: the three rules. */
  const currentFor = (c, packId) => first(c.q,
    `${PACK_SELECT} JOIN child_lesson cl ON cl.pack_id = p.pack_id AND cl.version = p.version
     WHERE p.family_id = @family AND cl.child_id = @child AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}
     ORDER BY p.version DESC LIMIT 1`, packId);
  /** Every lesson this child has been given, or has work on (so history and unfinished work stay reachable). */
  const packIdsFor = async (c) => (await all(c.q,
    'SELECT pack_id FROM child_lesson WHERE child_id = @child UNION SELECT pack_id FROM learning_session WHERE child_id = @child ORDER BY pack_id')).map((r) => r.pack_id);
  const today = (c) => schoolDay(c.config.schoolTz, c.now);
  const usable = (c, pack) => pack.themeExempt !== TEST_EXEMPTION || c.config.allowTestPacks;

  // ---- what comes next for one lesson ------------------------------------------------------------
  // Two separate offers are worked out: the lesson's own steps, and the check. The mastery check
  // can be started whatever steps have been done (docs/PHASE_2B.md, slice 0). The top-level
  // action/stage is the one thing suggested first, kept for the lesson list and the parent's view.
  const checksStartedOn = async (c, standard, day) => (await first(c.q,
    "SELECT COUNT(*) AS n FROM learning_session WHERE child_id = @child AND standard = ? AND stage = 'mastery' AND (started_day = ? OR (started_day IS NULL AND school_day = ?))",
    standard, day, day,
  )).n;

  async function lessonState(c, packId) {
    const day = today(c);
    const standard = packId;
    const mastered = await first(c.q, 'SELECT mastered_day FROM mastery WHERE child_id = @child AND standard = ?', standard);
    const passDays = (await all(c.q, 'SELECT school_day FROM mastery_day WHERE child_id = @child AND standard = ? ORDER BY school_day', standard)).map((r) => r.school_day);
    // Unfinished work: at most one open, any others set aside (at most one per step).
    const unfinished = await all(c.q,
      `SELECT s.id, s.stage, s.pack_version, s.set_aside, (SELECT COUNT(*) FROM attempt a WHERE a.child_id = s.child_id AND a.session_id = s.id) AS answers
       FROM learning_session s WHERE s.child_id = @child AND s.pack_id = ? AND s.status = 'in-progress' ORDER BY s.started_at, s.rowid`,
      packId,
    );
    const open = unfinished.find((u) => u.set_aside === 0) ?? null;
    const current = await currentFor(c, packId);
    // The title is the one of a version this child has: the open work's, the current one's, or the
    // newest this child was given or worked on. Never another family's, and never a sibling's version.
    const titleRow = open ? await packRow(c, packId, open.pack_version) : current
      ?? await first(c.q,
        `${PACK_SELECT} WHERE p.family_id = @family AND p.pack_id = ?
           AND (EXISTS (SELECT 1 FROM child_lesson x WHERE x.child_id = @child AND x.pack_id = p.pack_id AND x.version = p.version)
             OR EXISTS (SELECT 1 FROM learning_session s WHERE s.child_id = @child AND s.pack_id = p.pack_id AND s.pack_version = p.version))
         ORDER BY p.version DESC LIMIT 1`, packId);
    const usableNow = Boolean(current && usable(c, packOf(current)));
    const done = await all(c.q, "SELECT stage, passed, school_day FROM learning_session WHERE child_id = @child AND standard = ? AND status = 'completed' ORDER BY completed_at, rowid", standard);
    const unfinishedOf = (stage) => unfinished.find((u) => u.stage === stage) ?? null;
    const describe = (u) => ({ sessionId: u.id, stage: u.stage, packVersion: u.pack_version, setAside: u.set_aside === 1, answers: u.answers });

    // The lesson's own steps. Once a check has been passed they are optional, never required again.
    const optional = Boolean(mastered) || passDays.length > 0;
    const timesDone = (stage) => done.filter((d) => d.stage === stage).length;
    const steps = LESSON_STAGES.map((stage, i) => {
      const u = unfinishedOf(stage);
      const times = timesDone(stage);
      // In order the first time through; a finished step can be repeated; after a pass, any step.
      const inOrder = LESSON_STAGES.slice(0, i).every((earlier) => timesDone(earlier) > 0);
      return {
        stage, timesDone: times, state: u ? (u.set_aside ? 'set-aside' : 'open') : times ? 'done' : 'not-done',
        sessionId: u?.id ?? null, answers: u?.answers ?? 0,
        // Unfinished work can always be returned to, even after its pack is retired.
        startable: u ? true : usableNow && (optional || inOrder),
      };
    });
    const firstTimeThrough = steps.find((step) => step.timesDone === 0) ?? null;

    // The check: a mastery check until the standard is mastered, then spaced reviews.
    let check;
    if (mastered) {
      const u = unfinishedOf('review');
      const schedule = await first(c.q, 'SELECT due_day FROM review_schedule WHERE child_id = @child AND standard = ?', standard);
      if (u) check = { kind: 'review', action: 'resume', sessionId: u.id, setAside: u.set_aside === 1 };
      else if (!usableNow) check = { kind: 'review', action: 'unavailable', reason: 'waiting-on-content' };
      else if (!schedule) check = { kind: 'review', action: 'wait', reason: 'no-review-scheduled' };
      else if (schedule.due_day <= day) check = { kind: 'review', action: 'start' };
      else check = { kind: 'review', action: 'wait', reason: 'review-not-due', until: schedule.due_day };
    } else {
      const u = unfinishedOf('mastery');
      const startedToday = await checksStartedOn(c, standard, day);
      const latestPassDay = passDays.at(-1);
      // An unfinished check is returned to, never replaced by fresh questions; that uses no try.
      if (u) check = { kind: 'mastery', action: 'resume', sessionId: u.id, setAside: u.set_aside === 1 };
      else if (!usableNow) check = { kind: 'mastery', action: 'unavailable', reason: 'waiting-on-content' };
      // Only one pass counts per school day, so after a pass the next check waits for a new day.
      else if (latestPassDay && latestPassDay >= day) check = { kind: 'mastery', action: 'wait', reason: 'next-check-another-day', until: addDays(latestPassDay, 1) };
      else if (startedToday >= CHECKS_PER_DAY) check = { kind: 'mastery', action: 'wait', reason: 'tries-used-today', until: addDays(day, 1) };
      else check = { kind: 'mastery', action: 'start' };
      check.triesToday = startedToday;
      check.triesLeft = Math.max(0, CHECKS_PER_DAY - startedToday);
      check.triesPerDay = CHECKS_PER_DAY;
    }
    const checkStage = check.kind;

    const base = {
      packId, standard, title: titleRow?.title ?? packId, today: day, mastered: Boolean(mastered), passDays: passDays.length,
      open: open ? describe(open) : null, setAside: unfinished.filter((u) => u.set_aside === 1).map(describe),
      lesson: { optional, steps }, check,
    };
    const fromCheck = () => {
      if (check.action === 'start') return { ...base, action: 'start', stage: checkStage, packVersion: current.version };
      if (check.action === 'resume') return { ...base, action: 'resume', stage: checkStage, sessionId: check.sessionId, packVersion: unfinishedOf(checkStage).pack_version };
      if (check.action === 'wait') return { ...base, action: 'wait', reason: check.reason, ...(check.until ? { until: check.until } : {}) };
      return { ...base, action: 'unavailable', reason: check.reason };
    };
    const fromStep = (step) => (step.sessionId
      ? { ...base, action: 'resume', stage: step.stage, sessionId: step.sessionId, packVersion: unfinishedOf(step.stage).pack_version }
      : { ...base, action: 'start', stage: step.stage, packVersion: current.version });

    // Work that is open always comes first, and continues on the version it was started with.
    if (open) return { ...base, action: 'resume', stage: open.stage, sessionId: open.id, packVersion: open.pack_version };
    if (!usableNow && unfinished.length === 0) return { ...base, action: 'unavailable', reason: 'waiting-on-content' };
    if (mastered || optional) return fromCheck();
    // Not passed yet: the lesson is suggested first, the first time through.
    if (firstTimeThrough) return firstTimeThrough.startable ? fromStep(firstTimeThrough) : fromCheck();
    // After a check that was not passed, practice is suggested again; the check stays available.
    const lastMastery = done.findLastIndex((d) => d.stage === 'mastery');
    const lastPractice = done.findLastIndex((d) => d.stage === 'practice');
    const practice = steps.find((step) => step.stage === 'practice');
    if (lastMastery !== -1 && !done[lastMastery].passed && lastPractice < lastMastery && practice.startable) return fromStep(practice);
    return fromCheck();
  }

  /** 'open', 'set-aside', or 'completed'. Set-aside work is unfinished work that is not the open one. */
  const stateOf = (s) => (s.status === 'completed' ? 'completed' : s.set_aside === 1 ? 'set-aside' : 'open');

  async function sessionPayload(c, s) {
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

  const sessionRow = async (c, id) => {
    if (typeof id !== 'string' || !UUID.test(id)) throw new HttpError(400, 'invalid_request', { field: 'sessionId' });
    return first(c.q, 'SELECT * FROM learning_session WHERE child_id = @child AND id = ?', id);
  };

  function completionResult(s) {
    const assessment = ASSESSMENT_STAGES.has(s.stage);
    return {
      completed: true, sessionId: s.id, stage: s.stage, schoolDay: s.school_day,
      ...(assessment ? { passed: s.passed === 1, counted: s.counted === 1 } : {}),
    };
  }

  // ================================= parent: lessons ==============================================
  const withdrawnOf = (row) => (row.library_state === 'withdrawn' ? { at: row.withdrawn_at, reason: row.withdrawn_reason } : null);
  const describePack = (c, row) => ({
    packId: row.pack_id, version: row.version, title: row.title, standard: row.standard, state: row.state, sha256: row.sha256,
    importedAt: row.imported_at, approvedAt: row.approved_at, retiredAt: row.retired_at,
    // Where the family got it: the library, or its own copy from before the library existed.
    source: row.library_sha256 ? 'library' : 'own', withdrawn: withdrawnOf(row),
    ...checkContent(c.config, row),
  });
  const packVersion = (c) => {
    const n = Number(c.params.version);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
    return n;
  };
  const familyChildren = (c) => all(c.q, 'SELECT id, display_name FROM child WHERE family_id = @family ORDER BY created_at, rowid');

  // Every version this family has taken, and for each of its children whether that child has it.
  route('GET', '/api/parent/packs', PARENT, async (c) => {
    const children = await familyChildren(c);
    const given = await all(c.q, 'SELECT child_id, pack_id, version, state FROM child_lesson WHERE family_id = @family');
    const stateOfChild = new Map(given.map((g) => [`${g.child_id}|${g.pack_id}|${g.version}`, g.state]));
    const rows = await all(c.q, `${PACK_SELECT} WHERE p.family_id = @family ORDER BY p.pack_id, p.version DESC`);
    return {
      children: children.map((k) => ({ id: k.id, displayName: k.display_name })),
      packs: rows.map((row) => ({
        ...describePack(c, row),
        children: children.map((k) => ({ id: k.id, state: stateOfChild.get(`${k.id}|${row.pack_id}|${row.version}`) ?? 'none' })),
      })),
    };
  });

  route('GET', '/api/parent/packs/:pack/:version', PARENT, async (c) => {
    const row = await packRow(c, c.params.pack, packVersion(c));
    if (!row) throw new HttpError(404, 'not_found');
    // The parent's preview shows every screen with its answer.
    return { pack: describePack(c, row), preview: previewOf(c.config, row) };
  });

  // Released library versions this family has not taken. No lesson text is in the list.
  route('GET', '/api/parent/library', PARENT, async (c) => ({
    children: (await familyChildren(c)).map((k) => ({ id: k.id, displayName: k.display_name })),
    packs: (await all(c.q,
      `SELECT l.pack_id, l.version, l.title, l.standard, l.sha256, l.released_at,
              EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version) AS different
       FROM library_pack l
       WHERE l.state = 'released'
         AND NOT EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version AND p.sha256 = l.sha256)
       ORDER BY l.standard, l.pack_id, l.version DESC`,
    )).map((r) => ({
      packId: r.pack_id, version: r.version, title: r.title, standard: r.standard, sha256: r.sha256, releasedAt: r.released_at,
      // The family holds another lesson under this number from before the library: not approvable here.
      differentInFamily: r.different === 1,
    })),
  }));

  // A parent may read released library versions; nothing of any family is in a library row.
  const releasedRow = (c, packId, version) => first(c.q,
    "SELECT l.* FROM library_pack l WHERE l.pack_id = ? AND l.version = ? AND l.state = 'released'", packId, version);

  route('GET', '/api/parent/library/:pack/:version', PARENT, async (c) => {
    const row = await releasedRow(c, c.params.pack, packVersion(c));
    if (!row) throw new HttpError(404, 'not_found');
    return {
      pack: { packId: row.pack_id, version: row.version, title: row.title, standard: row.standard, sha256: row.sha256, releasedAt: row.released_at, ...checkContent(c.config, row) },
      preview: previewOf(c.config, row),
    };
  });

  // An audit entry that is written only if THIS request made the change it describes: the change
  // stamped the child's row with `changeId` in the same atomic write.
  const auditIfChanged = (c, event, detail, childId, packId, version, changeId) => stmt(c.q,
    `INSERT INTO audit_event (family_id, at, event, role, device_id, detail)
     SELECT @family, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM child_lesson WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND change_id = ?)`,
    c.now, event, c.session.role, c.device?.id ?? null, detail, childId, packId, version, changeId,
  );

  // Approve lessons for children. Body: { requestId, items: [{ packId, version, sha256, childIds: [...] }] }
  //   requestId  chosen by the browser for one press of the button; sending the same request again
  //              changes nothing, and the same id with different contents is refused
  //   sha256     the exact bytes the parent previewed
  //
  // Two paths, decided per item by what the family already has:
  //   the family HAS this pack and version (an own copy or a pointer): the hash must be the family
  //     row's, the row approved, and rule 3 must hold; only child_lesson rows are written;
  //   the family does NOT have it: the library row must be released with that hash; the family's
  //     pointer row is inserted, then the child_lesson rows.
  //
  // Everything is one atomic write, and all of it or none of it happens. The write ends by
  // recording the request with `applied` computed as "every pair named is now approved for that
  // child on an approved family version with that hash that is not withdrawn"; the table accepts
  // only 1, so if anything did not line up the whole write, audit entries included, is undone.
  route('POST', '/api/parent/lessons/approve', PARENT, async (c) => {
    const { requestId, items } = c.body;
    if (typeof requestId !== 'string' || !UUID.test(requestId)) throw new HttpError(400, 'invalid_request', { field: 'requestId' });
    if (!Array.isArray(items) || items.length < 1 || items.length > MAX_APPROVAL_PAIRS) throw new HttpError(400, 'invalid_request', { field: 'items' });
    const pairs = [];
    for (const item of items) {
      if (!item || typeof item.packId !== 'string' || item.packId.length < 1 || item.packId.length > 80 || !Number.isInteger(item.version) || item.version < 1
        || typeof item.sha256 !== 'string' || !SHA256.test(item.sha256) || !Array.isArray(item.childIds) || item.childIds.length < 1) {
        throw new HttpError(400, 'invalid_request', { field: 'items' });
      }
      for (const childId of item.childIds) {
        if (typeof childId !== 'string' || !CHILD_ID.test(childId)) throw new HttpError(400, 'invalid_request', { field: 'childIds' });
        pairs.push({ childId, packId: item.packId, version: item.version, sha256: item.sha256 });
      }
    }
    if (pairs.length > MAX_APPROVAL_PAIRS) throw new HttpError(400, 'too_many_pairs', { max: MAX_APPROVAL_PAIRS });
    const keyOf = (p) => `${p.childId}|${p.packId}|${p.version}`;
    // The same child and lesson named twice, or one lesson named with two hashes, is a malformed request.
    if (new Set(pairs.map(keyOf)).size !== pairs.length) throw new HttpError(400, 'invalid_request', { field: 'items', reason: 'duplicate' });
    const versions = new Map();
    for (const p of pairs) {
      const key = `${p.packId}|${p.version}`;
      if (versions.has(key) && versions.get(key).sha256 !== p.sha256) throw new HttpError(400, 'invalid_request', { field: 'items', reason: 'duplicate' });
      versions.set(key, p);
    }
    const payload = await sha256Hex(pairs.map((p) => `${keyOf(p)}|${p.sha256}`).sort().join('\n'));

    // This exact request was already applied. Describe that; never apply it again, so an old
    // request cannot undo a Stop made after it.
    const recorded = async () => {
      const row = await first(c.q, 'SELECT payload_sha256, pairs FROM approval_request WHERE family_id = @family AND id = ?', requestId);
      if (!row) return null;
      if (row.payload_sha256 !== payload) throw new HttpError(409, 'request_id_conflict');
      return { ok: true, approved: row.pairs, repeated: true };
    };
    const before = await recorded();
    if (before) return before;

    // Another family's child and a child that does not exist get the same reply.
    for (const childId of new Set(pairs.map((p) => p.childId))) {
      if (!(await first(c.q, 'SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
    }
    /** Why an item cannot be approved as things stand now, or null. */
    const refusal = async () => {
      for (const p of versions.values()) {
        const item = { packId: p.packId, version: p.version };
        const held = await packRow(c, p.packId, p.version);
        const library = await first(c.q, 'SELECT l.state, l.sha256 FROM library_pack l WHERE l.pack_id = ? AND l.version = ?', p.packId, p.version);
        if (held) {
          if (held.state !== 'approved') return new HttpError(409, 'retired', { item });
          if (held.sha256 !== p.sha256) return new HttpError(409, library?.sha256 === p.sha256 ? 'different_lesson_in_family' : 'changed_since_preview', { item });
          if (held.library_state === 'withdrawn') return new HttpError(409, 'not_available', { item });
        } else {
          if (!library) return new HttpError(404, 'not_found', { item });
          if (library.state !== 'released') return new HttpError(409, 'not_available', { item });
          if (library.sha256 !== p.sha256) return new HttpError(409, 'changed_since_preview', { item });
        }
      }
      return null;
    };
    const stopped = await refusal();
    if (stopped) throw stopped;

    const writes = [];
    for (const p of pairs) {
      // The pairs of this request, each for a child of this family only.
      writes.push(stmt(c.q,
        'INSERT INTO approval_request_pair (family_id, request_id, child_id, pack_id, version, sha256) SELECT @family, ?, k.id, ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family',
        requestId, p.packId, p.version, p.sha256, p.childId));
    }
    for (const p of versions.values()) {
      // The family takes a released library version it does not have yet, as a pointer.
      writes.push(stmt(c.q,
        `INSERT INTO pack_version (family_id, pack_id, version, standard, title, state, content, sha256, library_sha256, imported_at, approved_at)
         SELECT @family, l.pack_id, l.version, l.standard, l.title, 'approved', NULL, l.sha256, l.sha256, ?, ?
         FROM library_pack l
         WHERE l.pack_id = ? AND l.version = ? AND l.sha256 = ? AND l.state = 'released'
           AND NOT EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version)`,
        c.now, c.now, p.packId, p.version, p.sha256));
    }
    for (const p of pairs) {
      const changeId = randomToken(12);
      writes.push(
        stmt(c.q,
          // For a child of this family only. Whether the lesson may be approved at all is decided
          // once, by the guard at the end of this write. (A family that does not hold the version
          // cannot give it to a child: the database refuses the row, and the write is undone.)
          `INSERT INTO child_lesson (family_id, child_id, pack_id, version, state, approved_at, changed_at, change_id)
           SELECT @family, k.id, ?, ?, 'approved', ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family
           ON CONFLICT (child_id, pack_id, version) DO UPDATE SET state = 'approved', changed_at = excluded.changed_at, change_id = excluded.change_id
             WHERE child_lesson.state = 'stopped'`,
          p.packId, p.version, c.now, c.now, changeId, p.childId),
        auditIfChanged(c, 'lesson_approved', `${p.packId} v${p.version} ${p.sha256.slice(0, 12)} for ${p.childId}`, p.childId, p.packId, p.version, changeId),
      );
    }
    // The guard. It always runs, and `applied` is always 0 or 1.
    writes.push(stmt(c.q,
      `INSERT INTO approval_request (family_id, id, created_at, pairs, payload_sha256, applied)
       VALUES (@family, ?, ?, ?, ?, (
         SELECT COUNT(*) FROM approval_request_pair rp
           JOIN child_lesson cl ON cl.child_id = rp.child_id AND cl.pack_id = rp.pack_id AND cl.version = rp.version
           JOIN pack_version p ON p.family_id = rp.family_id AND p.pack_id = rp.pack_id AND p.version = rp.version
         WHERE rp.family_id = @family AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}
       ) = ?)`,
      requestId, c.now, pairs.length, payload, requestId, pairs.length));
    try {
      await c.q.batch(writes);
    } catch (err) {
      if (!/constraint/i.test(String(err?.message))) throw err;      // a real failure, not a lost race
      // Nothing was written. Either a copy of this request got there first, or something changed
      // between the look and the write: say which.
      const replay = await recorded();
      if (replay) return replay;
      throw (await refusal()) ?? new HttpError(409, 'not_available');
    }
    return { ok: true, approved: pairs.length, repeated: false };
  });

  /** The child named in the path, if it is this family's; and their row for the version named. */
  const childLesson = async (c) => {
    const childId = c.params.id;
    if (!CHILD_ID.test(childId) || !(await first(c.q, 'SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
    const version = packVersion(c);
    const read = () => first(c.q, 'SELECT state, change_id FROM child_lesson WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ?', childId, c.params.pack, version);
    const row = await read();
    if (!row) throw new HttpError(404, 'not_found');
    return { childId, packId: c.params.pack, version, read };
  };

  // Stop a lesson for one child: no new work starts for that child; started work can be finished.
  // Nothing of the child's earlier work, mastery or reviews changes. Stopping twice changes nothing.
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/stop', PARENT, async (c) => {
    const { childId, packId, version, read } = await childLesson(c);
    const changeId = randomToken(12);
    await c.q.batch([
      stmt(c.q, "UPDATE child_lesson SET state = 'stopped', changed_at = ?, change_id = ? WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'approved'",
        c.now, changeId, childId, packId, version),
      auditIfChanged(c, 'lesson_stopped', `${packId} v${version} for ${childId}`, childId, packId, version, changeId),
    ]);
    const open = await first(c.q, "SELECT COUNT(*) AS n FROM learning_session WHERE family_id = @family AND child_id = ? AND pack_id = ? AND pack_version = ? AND status = 'in-progress'", childId, packId, version);
    const now = await read();
    return { ok: true, state: now.state, changed: now.change_id === changeId, sessionsStillOpen: open.n };
  });

  // Bring a stopped lesson back for one child. Rules 2 and 3 are checked at the moment of writing.
  // The order of the answers:
  //   1. A version that is withdrawn, or retired in this family, is refused (409 not_available)
  //      whatever the child's state, including a child for whom it is still approved. Nothing is written.
  //   2. Otherwise a stopped lesson becomes approved (changed: true), recorded once.
  //   3. Otherwise it was already approved: nothing changes and nothing is recorded (changed: false).
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/bring-back', PARENT, async (c) => {
    const { childId, packId, version, read } = await childLesson(c);
    const changeId = randomToken(12);
    await c.q.batch([
      stmt(c.q,
        `UPDATE child_lesson SET state = 'approved', changed_at = ?, change_id = ?
         WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'
           AND EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = child_lesson.pack_id AND p.version = child_lesson.version AND p.state = 'approved' AND ${NOT_WITHDRAWN})`,
        c.now, changeId, childId, packId, version),
      auditIfChanged(c, 'lesson_brought_back', `${packId} v${version} for ${childId}`, childId, packId, version, changeId),
    ]);
    const now = await read();
    const changed = now.change_id === changeId;
    if (!changed) {
      const usable = await first(c.q, `SELECT 1 AS x FROM pack_version p WHERE p.family_id = @family AND p.pack_id = ? AND p.version = ? AND p.state = 'approved' AND ${NOT_WITHDRAWN}`, packId, version);
      if (!usable || now.state !== 'approved') throw new HttpError(409, 'not_available');
    }
    return { ok: true, state: now.state, changed };
  });

  // ================================= parent: what happened =======================================
  route('GET', '/api/parent/learning', PARENT, async (c) => {
    const lessons = [];
    for (const packId of await packIdsFor(c)) {
      lessons.push({
        ...(await lessonState(c, packId)),
        passDayList: (await all(c.q, 'SELECT school_day, percent FROM mastery_day WHERE child_id = @child AND standard = ? ORDER BY school_day', packId)).map((r) => ({ day: r.school_day, percent: r.percent })),
        masteredDay: (await first(c.q, 'SELECT mastered_day FROM mastery WHERE child_id = @child AND standard = ?', packId))?.mastered_day ?? null,
        review: await first(c.q, 'SELECT due_day AS dueDay, step FROM review_schedule WHERE child_id = @child AND standard = ?', packId),
      });
    }
    const sessions = await all(c.q,
      `SELECT s.id, s.pack_id AS packId, s.pack_version AS packVersion, s.stage, s.status, s.started_at AS startedAt, s.completed_at AS completedAt,
              s.school_day AS schoolDay, s.started_day AS startedDay, s.set_aside AS setAside, s.required, s.first_try_correct AS firstTryCorrect, s.percent, s.passed, s.counted,
              (SELECT COUNT(*) FROM attempt a WHERE a.child_id = s.child_id AND a.session_id = s.id) AS attempts
       FROM learning_session s WHERE s.child_id = @child ORDER BY s.started_at DESC, s.rowid DESC LIMIT 200`,
    );
    const activityLog = await all(c.q,
      `SELECT school_day AS schoolDay, standard, title, stage, summary, minutes, pack_version AS packVersion, session_id AS sessionId, created_at AS createdAt
       FROM activity_log WHERE child_id = @child ORDER BY id DESC LIMIT 300`,
    );
    return { today: today(c), lessons, sessions, activityLog };
  });

  route('GET', '/api/parent/learning/sessions/:id', PARENT, async (c) => {
    const s = await sessionRow(c, c.params.id);
    if (!s) throw new HttpError(404, 'not_found');
    const pack = packOf(await packRow(c, s.pack_id, s.pack_version));
    const list = materializeStage(pack, s.stage, s.seed);
    const items = Object.fromEntries(list.map((item) => [item.id, item]));
    const attempts = await all(c.q, 'SELECT * FROM attempt WHERE child_id = @child AND session_id = ? ORDER BY received_at, rowid', s.id);
    const expected = (item) => (item.type === 'choice' ? item.options[item.answer.index] : item.type === 'number-entry' ? String(item.answer.equals) : null);
    return {
      // Every question of this sitting, in order, with the approved answer. Parent only.
      items: list.map((item) => ({ itemId: item.id, type: item.type, prompt: item.prompt, expected: expected(item), answer: item.answer ?? null, options: item.options ?? null })),
      session: {
        id: s.id, packId: s.pack_id, packVersion: s.pack_version, packSha256: s.pack_sha256, title: pack.title, stage: s.stage,
        stageLabel: STAGE_LABEL[s.stage], status: s.status, state: stateOf(s), startedAt: s.started_at, completedAt: s.completed_at, schoolDay: s.school_day,
        required: s.required, firstTryCorrect: s.first_try_correct, percent: s.percent, passed: s.passed, counted: s.counted,
      },
      attempts: attempts.map((a) => {
        const item = items[a.item_id];
        const answer = JSON.parse(a.answer);
        const shown = (value) => (item.type === 'choice' ? item.options[value.index] : item.type === 'number-entry' ? String(value.value ?? value.equals) : 'viewed');
        return {
          attemptId: a.id, itemId: a.item_id, prompt: item.prompt, tryNumber: a.try_number, given: shown(answer),
          expected: item.type === 'explain' ? null : shown(item.answer), correct: a.correct === 1, scoreBearing: a.score_bearing === 1,
          assisted: a.assisted === 1, receivedAt: a.received_at, clientAt: a.client_at,
        };
      }),
    };
  });

  // ================================= student: the lesson ==========================================
  route('GET', '/api/student/today', STUDENT, async (c) => {
    const lessons = [];
    for (const packId of await packIdsFor(c)) lessons.push(await lessonState(c, packId));
    return { today: today(c), lessons };
  });

  // Start a step, return to unfinished work, or switch from the open work to something else.
  //
  // Body: { sessionId, packId, stage, switchId?, setAside? }
  //   sessionId  chosen by the browser; names the new session, or existing work to return to
  //   switchId   chosen by the browser for one tap; sending the same request again changes nothing
  //   setAside   the id of the session the browser believes is open and wants set aside
  //
  // Everything that changes is one atomic write. The write ends by recording the switch with
  // `applied` computed as "the destination is now the open session"; the table only accepts 1, so
  // if anything did not line up the whole write is undone and every session is as it was.
  //
  // A request that carries a switch id has exactly one recorded outcome: a session handed back
  // (session_switch) or a refusal (session_switch_refused). The database allows an id only one of
  // the two (migration 0005), and decides which at the moment of writing, so two copies of one
  // request that overlap are both answered with the same, recorded outcome.
  route('POST', '/api/student/sessions', STUDENT, async (c) => {
    const { sessionId, packId, stage } = c.body;
    if (typeof packId !== 'string' || packId.length > 80 || !STAGES.includes(stage)) throw new HttpError(400, 'invalid_request');
    const optionalId = (value, field) => {
      if (value === undefined || value === null) return null;
      if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(400, 'invalid_request', { field });
      return value;
    };
    const switchId = optionalId(c.body.switchId, 'switchId');
    const expectOpen = optionalId(c.body.setAside, 'setAside');
    const describeSession = async (id, resumed = true) => ({ ...(await sessionPayload(c, await sessionRow(c, id))), resumed });
    // Every answer to a request that carries a switch id is recorded under that id before it is
    // given: a session handed back (even when nothing changed) in session_switch, a refusal in
    // session_switch_refused. Sending the request again can then only describe that outcome
    // (audit finding S0-F1). INSERT OR IGNORE: the write that made a change has already recorded it.
    const switched = () => (switchId ? first(c.q, 'SELECT to_session FROM session_switch WHERE child_id = @child AND id = ? AND pack_id = ?', switchId, packId) : null);
    const refused = () => (switchId ? first(c.q, 'SELECT 1 AS refused FROM session_switch_refused WHERE child_id = @child AND id = ? AND pack_id = ?', switchId, packId) : null);
    // The recorded refusal, described as things stand now.
    const recordedRefusal = async () => new HttpError(409, 'session_changed', { next: await lessonState(c, packId) });
    // A session handed back without anything changing. The write records it only if this request
    // has no outcome yet; whatever is recorded afterwards is the answer (re-audit of S0-F1).
    const payloadOf = async (id, resumed = true) => {
      if (!switchId) return describeSession(id, resumed);
      await stmt(c.q,
        `INSERT OR IGNORE INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied)
         SELECT @family, @child, ?, ?, NULL, ?, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM session_switch_refused WHERE child_id = @child AND id = ?)`,
        switchId, packId, id, c.now, switchId,
      ).run();
      const recorded = await switched();
      if (recorded) return describeSession(recorded.to_session, recorded.to_session === id ? resumed : true);
      throw await recordedRefusal();
    };
    // A refusal. The write does nothing if a copy of this request was already answered with a
    // session; in that case the session is the answer, and it is returned in place of the refusal.
    class Answered { constructor(payload) { this.payload = payload; } }
    const refuse = async (error) => {
      if (!switchId) return error;
      await stmt(c.q, 'INSERT OR IGNORE INTO session_switch_refused (family_id, child_id, id, pack_id, created_at) VALUES (@family, @child, ?, ?, ?)', switchId, packId, c.now).run();
      const recorded = await switched();
      return recorded ? new Answered(await describeSession(recorded.to_session)) : error;
    };
    const openNow = () => first(c.q, "SELECT * FROM learning_session WHERE child_id = @child AND pack_id = ? AND status = 'in-progress' AND set_aside = 0", packId);
    const changed = async () => refuse(new HttpError(409, 'session_changed', { next: await lessonState(c, packId) }));
    const notAvailable = async (next) => refuse(new HttpError(409, 'stage_not_available', { next: next ?? await lessonState(c, packId) }));

    const run = async () => {
    let dest = await sessionRow(c, sessionId);
    if (dest && dest.pack_id !== packId) throw new HttpError(409, 'session_id_conflict');
    // This exact tap was already answered. Describe that answer as things stand now; never carry
    // it out again, so an old request cannot undo a choice made after it.
    const before = await switched();
    if (before) return describeSession(before.to_session);
    if (await refused()) throw await recordedRefusal();
    // An unfinished session for this step is returned to. It is never replaced by a fresh one
    // (for a check, that would mean fresh questions).
    if (!dest) dest = await first(c.q, "SELECT * FROM learning_session WHERE child_id = @child AND pack_id = ? AND stage = ? AND status = 'in-progress'", packId, stage);

    const open = await openNow();
    const recordSwitch = (fromId, toId) => stmt(c.q,
      `INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied)
       VALUES (@family, @child, ?, ?, ?, ?, ?, (SELECT COUNT(*) FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 0))`,
      switchId ?? `auto-${randomToken(12)}`, packId, fromId, toId, c.now, toId,
    );
    const setAsideOpen = (toId) => stmt(c.q,
      // Only if it is still the open session, and only if the destination really is unfinished.
      `UPDATE learning_session SET set_aside = 1
       WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 0
         AND EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1)`,
      open.id, toId,
    );
    const bringForward = (toId) => stmt(c.q,
      `UPDATE learning_session SET set_aside = 0
       WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1
         AND NOT EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND pack_id = ? AND status = 'in-progress' AND set_aside = 0)`,
      toId, packId,
    );
    /** Run the write. A write that did not line up (someone else got there first) changes nothing. */
    const attempt = async (writes, toId) => {
      try {
        await c.q.batch(writes);
      } catch (err) {
        if (!/constraint/i.test(String(err?.message))) throw err;      // a real failure, not a lost race
        const replay = await switched();
        if (replay) return describeSession(replay.to_session);
        // A copy of this request was refused while this one was waiting to write. The refusal was
        // recorded first, so it stands: this write was undone as a whole.
        if (await refused()) throw await recordedRefusal();
        const now = await sessionRow(c, toId);
        if (now && now.status === 'in-progress' && now.set_aside === 0) return payloadOf(toId);   // the same request, sent twice
        const other = await openNow();
        if (other && other.stage === stage) return payloadOf(other.id);   // another start of this same step won: continue that one
        throw await changed();
      }
      return describeSession(toId, false);
    };

    if (dest) {
      if (dest.status === 'completed' || dest.set_aside === 0) return payloadOf(dest.id);
      // Returning to work that was set aside.
      // Other work is open and this request did not name it: the screen that sent it is out of
      // date. It may not set aside work it does not know about. Nothing changes; it is told what
      // is true now.
      if (open && open.id !== expectOpen) throw await changed();
      const result = await attempt([...(open ? [setAsideOpen(dest.id)] : []), bringForward(dest.id), recordSwitch(open?.id ?? null, dest.id)], dest.id);
      return { ...result, resumed: true };
    }

    // A new session.
    if (typeof sessionId !== 'string' || !UUID.test(sessionId)) throw new HttpError(400, 'invalid_request', { field: 'sessionId' });
    const state = await lessonState(c, packId);
    const allowed = LESSON_STAGES.includes(stage)
      ? state.lesson.steps.find((step) => step.stage === stage).startable
      : state.check.kind === stage && state.check.action === 'start';
    if (!allowed) throw await notAvailable(state);
    if (open && open.id !== expectOpen) throw await changed();   // as above: an out-of-date screen sets nothing aside

    const row = await currentFor(c, packId);
    if (!row) throw await notAvailable(state);
    const pack = packOf(row);
    const seed = randomToken(9);
    const required = materializeStage(pack, stage, seed).length;
    const day = today(c);
    // The three rules are part of the write that creates the session (see the top of this file), so
    // a Stop, a retirement or a withdrawal that lands between the look and the write stops the start.
    // The limits on a new mastery check are part of the write that creates it, so they hold across
    // pack versions, across computers, and for requests that arrive together. A check that is not
    // created uses no try.
    const checkRule = stage === 'mastery'
      ? {
        sql: ` AND (SELECT COUNT(*) FROM learning_session WHERE child_id = @child AND standard = ? AND stage = 'mastery' AND (started_day = ? OR (started_day IS NULL AND school_day = ?))) < ?
               AND NOT EXISTS (SELECT 1 FROM mastery_day WHERE child_id = @child AND standard = ? AND school_day = ?)
               AND NOT EXISTS (SELECT 1 FROM mastery WHERE child_id = @child AND standard = ?)`,
        args: [row.standard, day, day, CHECKS_PER_DAY, row.standard, day, row.standard],
      }
      : stage === 'review'
        ? {
          // A review is created only if one is due at the moment of writing (audit finding S0-F3):
          // a request that saw "due" a moment ago must not create a second review after the first
          // was finished and the schedule moved on.
          sql: ` AND EXISTS (SELECT 1 FROM mastery WHERE child_id = @child AND standard = ?)
                 AND EXISTS (SELECT 1 FROM review_schedule WHERE child_id = @child AND standard = ? AND due_day <= ?)`,
          args: [row.standard, row.standard, day],
        }
        : { sql: '', args: [] };
    const create = stmt(c.q,
      // Created set aside when other work is open, so the "one open" rule is never broken mid-write.
      `INSERT INTO learning_session (family_id, child_id, id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status, started_at, started_day, set_aside)
       SELECT @family, @child, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in-progress', ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM child_lesson WHERE child_id = @child AND pack_id = ? AND version = ? AND state = 'approved')
         AND EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = ? AND p.version = ? AND p.state = 'approved' AND p.sha256 = ? AND ${NOT_WITHDRAWN})${checkRule.sql}`,
      sessionId, packId, row.version, row.sha256, row.standard, stage, seed, required, c.session.deviceId, c.now, day, open ? 1 : 0,
      packId, row.version, packId, row.version, row.sha256, ...checkRule.args,
    );
    const writes = open
      ? [create, setAsideOpen(sessionId), bringForward(sessionId), recordSwitch(open.id, sessionId)]
      : [create, recordSwitch(null, sessionId)];
    try {
      return await attempt(writes, sessionId);
    } catch (err) {
      // Nothing was created (the rules changed between looking and writing): say what is true now.
      // (The refusal is already recorded under this request's switch id.)
      if (err instanceof HttpError && err.code === 'session_changed') throw new HttpError(409, 'stage_not_available', { next: err.extra?.next ?? await lessonState(c, packId) });
      throw err;
    }
    };
    try {
      return await run();
    } catch (err) {
      if (err instanceof Answered) return err.payload;   // the recorded outcome was a session
      throw err;
    }
  });

  route('GET', '/api/student/sessions/:id', STUDENT, async (c) => {
    const s = await sessionRow(c, c.params.id);
    if (!s) throw new HttpError(404, 'not_found');
    return sessionPayload(c, s);
  });

  route('POST', '/api/student/sessions/:id/attempts', STUDENT, async (c) => {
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
      saved: true, attemptId: a.id, tryNumber: a.try_number, sessionState: stateOf(await sessionRow(c, s.id)),
      ...(assessment ? {} : { correct: a.correct === 1 }),
    });
    const stored = () => first(c.q, 'SELECT * FROM attempt WHERE child_id = @child AND id = ?', attemptId);
    const sameAttempt = (a) => {
      if (a.session_id !== s.id || a.item_id !== itemId) throw new HttpError(409, 'attempt_id_conflict');
      return reply(a);
    };

    // Sending the same attempt again (a retry after a lost reply, or an offline queue) changes nothing.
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
  });

  route('POST', '/api/student/sessions/:id/complete', STUDENT, async (c) => {
    let s = await sessionRow(c, c.params.id);
    if (!s) throw new HttpError(404, 'not_found');
    const finish = async (row) => ({ ...completionResult(row), next: await lessonState(c, row.pack_id) });
    // Completing twice describes the result that was committed the first time.
    if (s.status === 'completed') return finish(s);

    const row = await packRow(c, s.pack_id, s.pack_version);
    if (!row || row.sha256 !== s.pack_sha256) throw new HttpError(409, 'content_unavailable');
    const pack = packOf(row);
    const items = materializeStage(pack, s.stage, s.seed);
    // First tries only. They are append-only, so what is read here cannot change before the write.
    const firstTries = await all(c.q, 'SELECT item_id, correct FROM attempt WHERE child_id = @child AND session_id = ? AND try_number = 1', s.id);
    const answered = new Map(firstTries.map((a) => [a.item_id, a.correct]));
    const missing = items.filter((i) => !answered.has(i.id)).length;
    if (missing > 0 || answered.size !== items.length) throw new HttpError(409, 'stage_incomplete', { missing, required: items.length });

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

    // Everything below is one atomic write. The first statement completes the session only if it is
    // still in progress and still has a first try for every item. Every later statement applies only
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
           AND (SELECT COUNT(*) FROM attempt WHERE child_id = @child AND session_id = ? AND try_number = 1) = required`,
        c.now, day, token, firstTryCorrect, percent, passed ? 1 : 0, masteryPass, s.standard, day, s.id, s.id,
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
    await c.q.batch(writes);

    s = await sessionRow(c, s.id);
    if (s.status !== 'completed') throw new HttpError(409, 'stage_incomplete', { required });
    return finish(s);
  });
}
