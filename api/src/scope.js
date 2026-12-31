// The one doorway to family-owned data (docs/FAMILY_TRACK.md, "Ownership").
//
// Every table that belongs to a family can be reached only through scoped(), which cannot be made
// without a family. SQL passed to it names the owner with two tokens instead of a "?":
//
//   @family   the signed-in family's id
//   @child    the signed-in child's id (student sessions), or a child the parent chose
//
// A statement that names a family-owned table without @family (or @child, for learning tables) is
// refused before it reaches the database, so a new query cannot forget the condition. The tokens
// take their values from the server's own session, never from anything a browser sent.
//
// The few look-ups that have to run before the family is known (finding a session by its cookie, a
// passkey by its id, a recovery code by its hash, creating a family) go through crossFamily(),
// which requires one of a fixed list of reasons. tools/check-scope.mjs fails the build if any
// other file touches the database directly.

/** Tables whose rows belong to one family. */
export const FAMILY_TABLES = ['family', 'parent', 'passkey', 'child', 'device', 'session', 'audit_event', 'pack_version', 'approval_request', 'approval_request_pair', 'family_billing', 'delete_challenge'];
/** Tables whose rows belong to one child of one family. */
export const LEARNING_TABLES = [
  'learning_session', 'attempt', 'mastery_day', 'mastery', 'review_schedule', 'activity_log', 'session_switch', 'session_switch_refused',
  'child_lesson', 'child_library_lesson', 'child_lesson_game', 'worksheet_try', 'worksheet_draft', 'record_entry',
  'child_game_sitting', 'child_game_start_key', 'child_game_item', 'child_game_hint', 'child_game_try', 'child_game_resume_pass',
  'story_progress', 'story_scene_tries',
];
/** Why a statement may run without a family. Each is used in exactly one place in app.js. */
export const CROSS_FAMILY_REASONS = new Set([
  'resolve-session',      // whose cookie is this?
  'resolve-device',       // which family approved this computer?
  'find-passkey',         // which account does this credential belong to?
  'find-recovery-code',   // which family does this recovery code belong to?
  'create-family',        // sign-up
  'find-billing-customer', // whose customer is this Stripe notice about?
  'operator',             // the operator's own account, and the count of families
  'housekeeping',         // deleting expired sessions and challenges; filling in start days at start-up
]);

const named = (sql, tables) => tables.filter((t) => new RegExp(`(?<![A-Za-z0-9_'.@])${t}(?![A-Za-z0-9_'])`).test(sql));

class ScopeError extends Error {}

/** Replace @family / @child with "?" and put their values in the right places among the arguments. */
function expand(sql, args, owner) {
  const values = [];
  let next = 0;
  const text = sql.replace(/\?|@family|@child/g, (token) => {
    if (token === '?') {
      if (next >= args.length) throw new ScopeError(`too few values for: ${sql}`);
      values.push(args[next]);
      next += 1;
    } else if (token === '@family') {
      values.push(owner.familyId);
    } else {
      if (!owner.childId) throw new ScopeError(`@child used without a child: ${sql}`);
      values.push(owner.childId);
    }
    return '?';
  });
  if (next !== args.length) throw new ScopeError(`too many values for: ${sql}`);
  return { text, values };
}

const helpers = (db, prepare) => ({
  first: (sql, ...args) => prepare(sql, args).first(),
  all: async (sql, ...args) => (await prepare(sql, args).all()).results,
  run: async (sql, ...args) => (await prepare(sql, args).run()).meta,
  stmt: (sql, ...args) => prepare(sql, args),
  batch: (statements) => db.batch(statements),
});

/**
 * Data access for one family, and optionally one child of it.
 * With a child, learning tables must be addressed with @child; without one, with @family.
 */
export function scoped(db, { familyId, childId = null }) {
  if (typeof familyId !== 'string' || familyId.length === 0) throw new ScopeError('scoped() needs a family');
  if (childId !== null && (typeof childId !== 'string' || childId.length === 0)) throw new ScopeError('scoped() was given an empty child');
  const owner = { familyId, childId };
  const prepare = (sql, args) => {
    const family = named(sql, FAMILY_TABLES);
    const learning = named(sql, LEARNING_TABLES);
    if ((family.length || learning.length) && !sql.includes('@family') && !sql.includes('@child')) {
      throw new ScopeError(`statement on ${[...family, ...learning].join(', ')} does not name its family: ${sql}`);
    }
    if (learning.length && childId && !sql.includes('@child')) {
      throw new ScopeError(`statement on ${learning.join(', ')} does not name its child: ${sql}`);
    }
    const { text, values } = expand(sql, args, owner);
    return db.prepare(text).bind(...values);
  };
  return { ...helpers(db, prepare), familyId, childId, withChild: (id) => scoped(db, { familyId, childId: id }) };
}

/** Data access for tables that belong to no family (settings, limits, challenges, the operator, the lesson library). */
export function shared(db) {
  const prepare = (sql, args) => {
    const owned = named(sql, [...FAMILY_TABLES, ...LEARNING_TABLES]);
    if (owned.length) throw new ScopeError(`statement on ${owned.join(', ')} must go through scoped(): ${sql}`);
    return db.prepare(sql).bind(...args);
  };
  return helpers(db, prepare);
}

/** A look-up or write that cannot know its family yet. `reason` must be one of CROSS_FAMILY_REASONS. */
export function crossFamily(db, reason) {
  if (!CROSS_FAMILY_REASONS.has(reason)) throw new ScopeError(`"${reason}" is not a permitted reason to reach across families`);
  return helpers(db, (sql, args) => db.prepare(sql).bind(...args));
}

export { ScopeError };
