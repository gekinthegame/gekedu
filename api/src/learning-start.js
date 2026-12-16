// Starting a step, returning to unfinished work, or switching from the open work to something else.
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
import { requireAccess } from './billing-access.js';
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { CORRECTED_SEED_MARK } from './generators.js';
import { STAGES, materializeStage } from './packs.js';
import { packOf } from './library.js';
import { CHECKS_PER_DAY, LESSON_STAGES, UUID, NOT_WITHDRAWN, first, stmt, currentFor, today, sessionRow, sessionPayload } from './learning-base.js';
import { lessonState } from './learning-state.js';

/** One request, checked: what it names. Every helper below is given this as `t`. */
function tapOf(c) {
  const { sessionId, packId, stage } = c.body;
  if (typeof packId !== 'string' || packId.length > 80 || !STAGES.includes(stage)) throw new HttpError(400, 'invalid_request');
  const optionalId = (value, field) => {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string' || !UUID.test(value)) throw new HttpError(400, 'invalid_request', { field });
    return value;
  };
  return { c, sessionId, packId, stage, switchId: optionalId(c.body.switchId, 'switchId'), expectOpen: optionalId(c.body.setAside, 'setAside') };
}

const describeSession = async ({ c }, id, resumed = true) => ({ ...(await sessionPayload(c, await sessionRow(c, id))), resumed });
// Every answer to a request that carries a switch id is recorded under that id before it is
// given: a session handed back (even when nothing changed) in session_switch, a refusal in
// session_switch_refused. Sending the request again can then only describe that outcome
// (audit finding S0-F1). INSERT OR IGNORE: the write that made a change has already recorded it.
const switched = ({ c, switchId, packId }) => (switchId ? first(c.q, 'SELECT to_session FROM session_switch WHERE child_id = @child AND id = ? AND pack_id = ?', switchId, packId) : null);
const refused = ({ c, switchId, packId }) => (switchId ? first(c.q, 'SELECT 1 AS refused FROM session_switch_refused WHERE child_id = @child AND id = ? AND pack_id = ?', switchId, packId) : null);
// The recorded refusal, described as things stand now.
const recordedRefusal = async ({ c, packId }) => new HttpError(409, 'session_changed', { next: await lessonState(c, packId) });
// A session handed back without anything changing. The write records it only if this request
// has no outcome yet; whatever is recorded afterwards is the answer (re-audit of S0-F1).
const payloadOf = async (t, id, resumed = true) => {
  const { c, switchId, packId } = t;
  if (!switchId) return describeSession(t, id, resumed);
  await stmt(c.q,
    `INSERT OR IGNORE INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied)
         SELECT @family, @child, ?, ?, NULL, ?, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM session_switch_refused WHERE child_id = @child AND id = ?)`,
    switchId, packId, id, c.now, switchId,
  ).run();
  const recorded = await switched(t);
  if (recorded) return describeSession(t, recorded.to_session, recorded.to_session === id ? resumed : true);
  throw await recordedRefusal(t);
};
// A refusal. The write does nothing if a copy of this request was already answered with a
// session; in that case the session is the answer, and it is returned in place of the refusal.
class Answered { constructor(payload) { this.payload = payload; } }
const refuse = async (t, error) => {
  const { c, switchId, packId } = t;
  if (!switchId) return error;
  await stmt(c.q, 'INSERT OR IGNORE INTO session_switch_refused (family_id, child_id, id, pack_id, created_at) VALUES (@family, @child, ?, ?, ?)', switchId, packId, c.now).run();
  const recorded = await switched(t);
  return recorded ? new Answered(await describeSession(t, recorded.to_session)) : error;
};
const openNow = ({ c, packId }) => first(c.q, "SELECT * FROM learning_session WHERE child_id = @child AND pack_id = ? AND status = 'in-progress' AND set_aside = 0", packId);
const changed = async (t) => refuse(t, new HttpError(409, 'session_changed', { next: await lessonState(t.c, t.packId) }));
const notAvailable = async (t, next) => refuse(t, new HttpError(409, 'stage_not_available', { next: next ?? await lessonState(t.c, t.packId) }));

const recordSwitch = ({ c, switchId, packId }, fromId, toId) => stmt(c.q,
  `INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied)
       VALUES (@family, @child, ?, ?, ?, ?, ?, (SELECT COUNT(*) FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 0))`,
  switchId ?? `auto-${randomToken(12)}`, packId, fromId, toId, c.now, toId,
);
const setAsideOpen = ({ c }, open, toId) => stmt(c.q,
  // Only if it is still the open session, and only if the destination really is unfinished.
  `UPDATE learning_session SET set_aside = 1
       WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 0
         AND EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1)`,
  open.id, toId,
);
const bringForward = ({ c, packId }, toId) => stmt(c.q,
  `UPDATE learning_session SET set_aside = 0
       WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1
         AND NOT EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND pack_id = ? AND status = 'in-progress' AND set_aside = 0)`,
  toId, packId,
);
/** Run the write. A write that did not line up (someone else got there first) changes nothing. */
const attempt = async (t, writes, toId) => {
  const { c, stage } = t;
  try {
    await c.q.batch(writes);
  } catch (err) {
    if (!/constraint/i.test(String(err?.message))) throw err;      // a real failure, not a lost race
    const replay = await switched(t);
    if (replay) return describeSession(t, replay.to_session);
    // A copy of this request was refused while this one was waiting to write. The refusal was
    // recorded first, so it stands: this write was undone as a whole.
    if (await refused(t)) throw await recordedRefusal(t);
    const now = await sessionRow(c, toId);
    if (now && now.status === 'in-progress' && now.set_aside === 0) return payloadOf(t, toId);   // the same request, sent twice
    const other = await openNow(t);
    if (other && other.stage === stage) return payloadOf(t, other.id);   // another start of this same step won: continue that one
    throw await changed(t);
  }
  return describeSession(t, toId, false);
};

// Returning to work that was set aside, or to work that is open or already finished.
async function returnTo(t, dest, open) {
  const { expectOpen } = t;
  if (dest.status === 'completed' || dest.set_aside === 0) return payloadOf(t, dest.id);
  // Returning to work that was set aside.
  // Other work is open and this request did not name it: the screen that sent it is out of
  // date. It may not set aside work it does not know about. Nothing changes; it is told what
  // is true now.
  if (open && open.id !== expectOpen) throw await changed(t);
  const result = await attempt(t, [...(open ? [setAsideOpen(t, open, dest.id)] : []), bringForward(t, dest.id), recordSwitch(t, open?.id ?? null, dest.id)], dest.id);
  return { ...result, resumed: true };
}

async function startNew(t, open) {
  const { c, sessionId, packId, stage, expectOpen } = t;
  await requireAccess(c);
  // A new session.
  if (typeof sessionId !== 'string' || !UUID.test(sessionId)) throw new HttpError(400, 'invalid_request', { field: 'sessionId' });
  const state = await lessonState(c, packId);
  const allowed = LESSON_STAGES.includes(stage)
    ? state.lesson.steps.find((step) => step.stage === stage).startable
    : state.check.kind === stage && state.check.action === 'start';
  if (!allowed) throw await notAvailable(t, state);
  if (open && open.id !== expectOpen) throw await changed(t);   // as above: an out-of-date screen sets nothing aside

  const row = await currentFor(c, packId);
  if (!row) throw await notAvailable(t, state);
  const pack = packOf(row);
  // Marked, so that this session's questions use the corrected generators (see generators.js).
  const seed = `${CORRECTED_SEED_MARK}${randomToken(9)}`;
  const required = materializeStage(pack, stage, seed).length;
  const day = today(c);
  // The three rules are part of the write that creates the session (see the top of learning.js), so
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
    ? [create, setAsideOpen(t, open, sessionId), bringForward(t, sessionId), recordSwitch(t, open.id, sessionId)]
    : [create, recordSwitch(t, null, sessionId)];
  try {
    return await attempt(t, writes, sessionId);
  } catch (err) {
    // Nothing was created (the rules changed between looking and writing): say what is true now.
    // (The refusal is already recorded under this request's switch id.)
    if (err instanceof HttpError && err.code === 'session_changed') throw new HttpError(409, 'stage_not_available', { next: err.extra?.next ?? await lessonState(c, packId) });
    throw err;
  }
}

async function run(t) {
  const { c, sessionId, packId, stage } = t;
  let dest = await sessionRow(c, sessionId);
  if (dest && dest.pack_id !== packId) throw new HttpError(409, 'session_id_conflict');
  // This exact tap was already answered. Describe that answer as things stand now; never carry
  // it out again, so an old request cannot undo a choice made after it.
  const before = await switched(t);
  if (before) return describeSession(t, before.to_session);
  if (await refused(t)) throw await recordedRefusal(t);
  // An unfinished session for this step is returned to. It is never replaced by a fresh one
  // (for a check, that would mean fresh questions).
  if (!dest) dest = await first(c.q, "SELECT * FROM learning_session WHERE child_id = @child AND pack_id = ? AND stage = ? AND status = 'in-progress'", packId, stage);

  const open = await openNow(t);
  return dest ? returnTo(t, dest, open) : startNew(t, open);
}

export async function startSession(c) {
  const t = tapOf(c);
  try {
    return await run(t);
  } catch (err) {
    if (err instanceof Answered) return err.payload;   // the recorded outcome was a session
    throw err;
  }
}
