// A parent's sign-in ends after a time without use (docs/PARENT_IDLE_SIGN_OUT.md). The page says when
// a person has used it; nothing else moves the time on, so a request alone is never proof of a
// person. The server's own clock decides, whatever a page does or fails to do.
import { crossFamily } from './scope.js';
import { HttpError } from './http.js';

/** Has a parent's sign-in, last used at `activeAt`, ended for want of use? */
export const idleEnded = (c, activeAt) => activeAt <= c.now - c.config.parentIdleMs;

/** What a page is told: lengths of time, never clock times, so that a wrong clock there does not matter. */
export const idleFor = (c, activeAt) => ({
  limitMs: c.config.parentIdleMs,
  leftMs: Math.max(0, Math.min(c.config.parentIdleMs, activeAt + c.config.parentIdleMs - c.now)),
});

/** For the replies that make a parent's sign-in: which one it is, and its time. */
export const newlySignedIn = (c, session) => ({ sessionId: session.publicId, idle: idleFor(c, c.now) });

export function registerParentIdle({ route, PARENT }) {
  // "A person is using this page." Names the sign-in it means, so a message sent late from a page
  // drawn for one parent cannot keep another parent signed in.
  route('POST', '/api/parent/active', PARENT, async (c) => {
    if (c.body.session !== c.session.publicId) throw new HttpError(409, 'different_sign_in');
    // One statement: the sign-in must still be alive, by both limits, at the moment of writing, so
    // one that has ended is never brought back; and the time of last use never moves back.
    const row = await crossFamily(c.db, 'resolve-session').first(
      `UPDATE session SET active_at = MAX(COALESCE(active_at, created_at), ?)
       WHERE token_hash = ? AND role = 'parent' AND expires_at > ? AND COALESCE(active_at, created_at) > ?
       RETURNING active_at`,
      c.now, c.session.tokenHash, c.now, c.now - c.config.parentIdleMs,
    );
    if (!row) throw new HttpError(401, 'not_signed_in');
    return { ok: true, sessionId: c.session.publicId, idle: idleFor(c, row.active_at) };
  });
}
