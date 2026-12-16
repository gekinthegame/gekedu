// A grown-up's sign-in, a parent's or the operator's, ends after a time without use (docs/PARENT_IDLE_SIGN_OUT.md). The page says when
// a person has used it; nothing else moves the time on, so a request alone is never proof of a
// person. The server's own clock decides, whatever a page does or fails to do.
import { crossFamily } from './scope.js';
import { HttpError } from './http.js';

/** The kinds of sign-in that end this way. A child's and a recovery sign-in do not. */
export const endsIdle = (role) => role === 'parent' || role === 'operator';

/** Has a grown-up's sign-in, last used at `activeAt`, ended for want of use? */
export const idleEnded = (c, activeAt) => activeAt <= c.now - c.config.parentIdleMs;

/**
 * Remove a grown-up's sign-in that this request finds ended, before anyone is told that it has. A
 * message that was let in earlier and writes late then finds nothing to lengthen: once a sign-in has
 * been refused it stays refused. Returns false if it was lengthened meanwhile, so is not ended.
 */
export async function removeIdle(c, tokenHash) {
  const done = await crossFamily(c.db, 'resolve-session').run(
    "DELETE FROM session WHERE token_hash = ? AND role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?", tokenHash, c.now - c.config.parentIdleMs,
  );
  return done.changes > 0;
}

/** What a page is told: lengths of time, never clock times, so that a wrong clock there does not matter. */
export const idleFor = (c, { activeAt, expiresAt }) => {
  const endsInMs = Math.max(0, expiresAt - c.now);
  return { limitMs: c.config.parentIdleMs, leftMs: Math.max(0, Math.min(activeAt + c.config.parentIdleMs - c.now, endsInMs)), endsInMs };
};

/** For the replies that make a grown-up's sign-in: which one it is, and its time. */
export const newlySignedIn = (c, session) => ({ sessionId: session.publicId, idle: idleFor(c, { activeAt: c.now, expiresAt: session.expiresAt }) });

export function registerParentIdle({ route, PARENT, OPERATOR }) {
  // "A person is using this page." Names the sign-in it means, so a message sent late from a page
  // drawn for one parent cannot keep another parent signed in. The operator's comes with the
  // operator's own cookie, so neither can keep the other signed in.
  const inUse = async (c) => {
    if (c.body.session !== c.session.publicId) throw new HttpError(409, 'different_sign_in');
    // The time is taken again here, not from when the request came in: it may have been held up since.
    const now = c.clock();
    // One statement: the sign-in must still be alive, by both limits, at the moment of writing, so
    // one that has ended is never brought back; and the time of last use never moves back.
    const lengthen = () => crossFamily(c.db, 'resolve-session').first(
      `UPDATE session SET active_at = MAX(COALESCE(active_at, created_at), ?)
       WHERE token_hash = ? AND role IN ('parent', 'operator') AND expires_at > ? AND COALESCE(active_at, created_at) > ?
       RETURNING active_at AS activeAt, expires_at AS expiresAt`,
      now, c.session.tokenHash, now, now - c.config.parentIdleMs,
    );
    // Found ended here, it is removed before that is said, as everywhere else (removeIdle). If it was
    // not there to remove, another message lengthened it in between, at this same `now`: then it is
    // alive and is lengthened after all, unless it is gone or its 8 hours are over.
    let row = await lengthen();
    if (!row && !await removeIdle({ ...c, now }, c.session.tokenHash)) row = await lengthen();
    if (!row) throw new HttpError(401, 'not_signed_in');
    return { ok: true, sessionId: c.session.publicId, idle: idleFor({ ...c, now }, row) };
  };
  route('POST', '/api/parent/active', PARENT, inUse);
  route('POST', '/api/operator/active', OPERATOR, inUse);
}
