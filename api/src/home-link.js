// The home Wi-Fi link (docs/HOME_WIFI.md): a second, opt-in way to reach this computer's own server
// from a phone or tablet on the same home network. Local server only; a hosted deployment never
// supplies `env.homeLink`, and every route here then answers "not found".
//
// A passkey belongs to the name it was made on, so a passkey made on this computer (localhost) does
// not sign in on the home link. A parent who is signed in on this computer asks for a one-time code,
// reads it off this screen, and types it on the other device, which then makes its own passkey for
// the same family. Nothing of the parent's sign-in here, passkeys, or recovery code changes.
//
// `env.homeLink` is { codes, origin, here }: the store below, the link's exact origin, and whether
// this request arrived over the link (true) or on this computer (false).
import { HttpError } from './http.js';
import { randomBytes, sha256Hex } from './util.js';
import { registrationOptions } from './webauthn.js';
import { newlySignedIn } from './parent-idle.js';
import { scoped, crossFamily } from './scope.js';

export const HOME_LINK_CODE_MS = 5 * 60 * 1000;
/** Wrong codes allowed before every waiting code is thrown away. A parent then asks for a new one. */
export const HOME_LINK_WRONG_CODES = 5;
// No 0/O, 1/I/L or U: the code is read off one screen and typed on another.
const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const CODE_LENGTH = 10;

function newCode() {
  let out = '';
  // Bytes of 240 and over are skipped so that every letter is equally likely.
  while (out.length < CODE_LENGTH) {
    for (const b of randomBytes(CODE_LENGTH * 2)) {
      if (b < 240 && out.length < CODE_LENGTH) out += ALPHABET[b % ALPHABET.length];
    }
  }
  return `${out.slice(0, 5)}-${out.slice(5)}`;
}
const hashOf = (value) => sha256Hex(`home-link:${typeof value === 'string' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40) : ''}`);

/**
 * Waiting codes, kept in this process only. Only a hash of a code is kept. Stopping the server
 * forgets them all, which is safe: a parent asks for another.
 */
export function createHomeLinkCodes() {
  const waiting = new Map();
  let wrong = 0;
  const live = (hash, now) => {
    const entry = waiting.get(hash);
    if (entry && entry.expiresAt <= now) waiting.delete(hash);
    return waiting.get(hash) ?? null;
  };
  return {
    // A family has at most one waiting code.
    issue(hash, { familyId, sessionHash, now }) {
      for (const [key, entry] of waiting) if (entry.familyId === familyId || entry.expiresAt <= now) waiting.delete(key);
      waiting.set(hash, { familyId, sessionHash, expiresAt: now + HOME_LINK_CODE_MS });
      return waiting.get(hash).expiresAt;
    },
    find: live,
    /** Use a code up. It is gone whether or not what follows succeeds. */
    take(hash, now) {
      const entry = live(hash, now);
      waiting.delete(hash);
      return entry;
    },
    /** A code nobody was given. After a few, nothing that is waiting can be guessed any more. */
    wrong() {
      wrong += 1;
      if (wrong < HOME_LINK_WRONG_CODES) return;
      wrong = 0;
      waiting.clear();
    },
    get size() { return waiting.size; },
  };
}

/**
 * What the home link never serves, whoever asks: joining, the operator, recovery, paying, notices
 * from other servers, downloading or deleting a family's or a child's data, and game previews
 * (the game server is on the computer alone).
 */
const CLOSED_PREFIXES = ['/api/operator/', '/api/signup/', '/api/stripe/', '/api/parent/billing/', '/api/parent/family/delete/', '/api/parent/game-previews'];
const CLOSED_PATHS = new Set(['/api/parent/recover', '/api/parent/home-link/code', '/api/parent/export']);
const CHILD_DELETE = /^\/api\/parent\/children\/[^/]+\/delete\//;
export const closedOnHomeLink = (pathname) => CLOSED_PATHS.has(pathname) || CHILD_DELETE.test(pathname) || CLOSED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

/** The parent sign-in that asked for the code must still be alive when the code is used. */
const askerAlive = (c, entry) => ({
  sql: "EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND role = 'parent' AND family_id = ? AND expires_at > ? AND COALESCE(active_at, created_at) > ?)",
  args: [entry.sessionHash, entry.familyId, c.now, c.now - c.config.parentIdleMs],
});

export function registerHomeLink({ route, PUBLIC, PARENT, newChallengeRow, consumeChallenge, newKey, newSession, auditStmt, text }) {
  /** The home link, if this server has one. `overIt`: the route exists only for requests that came over the link. */
  const link = (c, overIt) => {
    const homeLink = c.env.homeLink;
    if (!homeLink || (overIt && !homeLink.here)) throw new HttpError(404, 'not_found');
    return homeLink;
  };
  const refuse = (homeLink) => {
    homeLink.codes.wrong();
    return new HttpError(400, 'code_invalid');
  };
  /** The waiting code named in the request, if its parent is still signed in on this computer. */
  const waitingFor = async (c, homeLink) => {
    const hash = await hashOf(c.body.code);
    const entry = homeLink.codes.find(hash, c.now);
    if (!entry) throw refuse(homeLink);
    const alive = askerAlive(c, entry);
    if (!await crossFamily(c.db, 'resolve-session').first(`SELECT 1 AS ok WHERE ${alive.sql}`, ...alive.args)) {
      homeLink.codes.take(hash, c.now);
      throw new HttpError(400, 'code_invalid');
    }
    return { hash, entry, alive };
  };

  // On this computer, signed in as a parent: a code to type on the phone or tablet. It is shown on
  // this screen only; it is never put in a link, and never written to a log or to the database.
  route('POST', '/api/parent/home-link/code', PARENT, async (c) => {
    const homeLink = link(c, false);
    const code = newCode();
    const expiresAt = homeLink.codes.issue(await hashOf(code), { familyId: c.session.familyId, sessionHash: c.session.tokenHash, now: c.now });
    await auditStmt(c, 'home_link_code_made').run();
    return { code, link: homeLink.origin, expiresAt };
  });

  // On the home link, signed in as nobody: the code starts a new passkey for that parent's family.
  route('POST', '/api/home-link/begin', PUBLIC, async (c) => {
    const homeLink = link(c, true);
    const { hash, entry } = await waitingFor(c, homeLink);
    const db = scoped(c.db, { familyId: entry.familyId });
    const parent = await db.first('SELECT user_handle FROM parent WHERE family_id = @family');
    const ids = (await db.all('SELECT id FROM passkey WHERE family_id = @family')).map((r) => r.id);
    const { id, challenge } = await newChallengeRow(c, 'register', { boundSession: `home-link:${hash}`, familyId: entry.familyId });
    return { challengeId: id, publicKey: registrationOptions({ config: c.config, challenge, userHandle: parent.user_handle, existingIds: ids, name: 'Parent' }) };
  });

  route('POST', '/api/home-link/finish', PUBLIC, async (c) => {
    const homeLink = link(c, true);
    const label = text(c.body.label ?? 'Phone or tablet', 'label', 40);
    const { hash, entry, alive } = await waitingFor(c, homeLink);
    const row = await consumeChallenge(c, c.body.challengeId, ['register'], `home-link:${hash}`);
    if (row.family_id !== entry.familyId) throw new HttpError(400, 'challenge_invalid');
    const key = await newKey(c, row.challenge, 'passkey_rejected');
    // The code is used up here, before anything is written, so it can never add a second passkey.
    if (!homeLink.codes.take(hash, c.now)) throw new HttpError(400, 'code_invalid');
    const familyId = entry.familyId;
    const db = scoped(c.db, { familyId });
    // Everything below is written only if the parent who asked is still signed in at that moment.
    const session = await newSession(c, 'parent', c.config.parentSessionMs, { familyId, onlyIf: alive });
    const made = 'EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND family_id = @family)';
    try {
      const [created] = await c.db.batch([
        session.statement,
        db.stmt(`INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at) SELECT ?, 'family', @family, 0, ?, ?, ?, ?, ? WHERE ${made}`,
          key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now, session.tokenHash),
        db.stmt(`INSERT INTO audit_event (family_id, at, event, role, device_id, detail) SELECT @family, ?, 'home_link_passkey_added', 'parent', NULL, ? WHERE ${made}`,
          c.now, label, session.tokenHash),
      ]);
      if (created.meta.changes !== 1) throw new HttpError(400, 'code_invalid');
    } catch (err) {
      // The credential id is already stored (by this or any other account). Same reply as any refusal.
      if (/constraint/i.test(String(err?.message))) throw new HttpError(400, 'passkey_rejected');
      throw err;
    }
    c.setCookies.push(session.setCookie);
    return { ok: true, ...newlySignedIn(c, session) };
  });
}
