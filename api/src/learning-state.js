// What comes next for one lesson and one child.
// Two separate offers are worked out: the lesson's own steps, and the check. The mastery check
// can be started whatever steps have been done (docs/PHASE_2B.md, slice 0). The top-level
// action/stage is the one thing suggested first, kept for the lesson list and the parent's view.
import { packOf } from './library.js';
import { CHECKS_PER_DAY, LESSON_STAGES, PACK_SELECT, addDays, first, all, packRow, currentFor, today, usable } from './learning-base.js';

const checksStartedOn = async (c, standard, day) => (await first(c.q,
  "SELECT COUNT(*) AS n FROM learning_session WHERE child_id = @child AND standard = ? AND stage = 'mastery' AND (started_day = ? OR (started_day IS NULL AND school_day = ?))",
  standard, day, day,
)).n;

/** What is stored about one lesson for this child. */
async function lessonFacts(c, packId) {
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
  return { packId, day, standard, mastered, passDays, unfinished, open, current, titleRow, usableNow, done, optional: Boolean(mastered) || passDays.length > 0 };
}
const unfinishedOf = (f, stage) => f.unfinished.find((u) => u.stage === stage) ?? null;

// The lesson's own steps. Once a check has been passed they are optional, never required again.
function lessonSteps(f) {
  const { done, usableNow, optional } = f;
  const timesDone = (stage) => done.filter((d) => d.stage === stage).length;
  return LESSON_STAGES.map((stage, i) => {
    const u = unfinishedOf(f, stage);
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
}

// The check: a mastery check until the standard is mastered, then spaced reviews.
async function lessonCheck(c, f) {
  const { day, standard, mastered, passDays, usableNow } = f;
  let check;
  if (mastered) {
    const u = unfinishedOf(f, 'review');
    const schedule = await first(c.q, 'SELECT due_day FROM review_schedule WHERE child_id = @child AND standard = ?', standard);
    if (u) check = { kind: 'review', action: 'resume', sessionId: u.id, setAside: u.set_aside === 1 };
    else if (!usableNow) check = { kind: 'review', action: 'unavailable', reason: 'waiting-on-content' };
    else if (!schedule) check = { kind: 'review', action: 'wait', reason: 'no-review-scheduled' };
    else if (schedule.due_day <= day) check = { kind: 'review', action: 'start' };
    else check = { kind: 'review', action: 'wait', reason: 'review-not-due', until: schedule.due_day };
  } else {
    const u = unfinishedOf(f, 'mastery');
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
  return check;
}

/** The one thing suggested first, from the steps and the check. */
function suggestion(f, base, steps, check) {
  const { open, unfinished, current, usableNow, mastered, optional, done } = f;
  const checkStage = check.kind;
  const firstTimeThrough = steps.find((step) => step.timesDone === 0) ?? null;
  const fromCheck = () => {
    if (check.action === 'start') return { ...base, action: 'start', stage: checkStage, packVersion: current.version };
    if (check.action === 'resume') return { ...base, action: 'resume', stage: checkStage, sessionId: check.sessionId, packVersion: unfinishedOf(f, checkStage).pack_version };
    if (check.action === 'wait') return { ...base, action: 'wait', reason: check.reason, ...(check.until ? { until: check.until } : {}) };
    return { ...base, action: 'unavailable', reason: check.reason };
  };
  const fromStep = (step) => (step.sessionId
    ? { ...base, action: 'resume', stage: step.stage, sessionId: step.sessionId, packVersion: unfinishedOf(f, step.stage).pack_version }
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

export async function lessonState(c, packId) {
  const f = await lessonFacts(c, packId);
  const { standard, day, mastered, passDays, open, unfinished, titleRow, optional } = f;
  const steps = lessonSteps(f);
  const check = await lessonCheck(c, f);
  const describe = (u) => ({ sessionId: u.id, stage: u.stage, packVersion: u.pack_version, setAside: u.set_aside === 1, answers: u.answers });
  const base = {
    packId, standard, title: titleRow?.title ?? packId, today: day, mastered: Boolean(mastered), passDays: passDays.length,
    open: open ? describe(open) : null, setAside: unfinished.filter((u) => u.set_aside === 1).map(describe),
    lesson: { optional, steps }, check,
  };
  return suggestion(f, base, steps, check);
}
