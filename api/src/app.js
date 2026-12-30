// The GEK Education API. `handle(request, env)` is the whole application: it is what the local
// development server calls and what the hosted Worker will call. `env` supplies:
//   db             a D1-style database (prepare().bind().first()/all()/run(), batch())
//   config         the result of validateConfig()
//   clientAddress  the caller's network address, from a source the caller cannot choose (the
//                  connection locally, the hosting platform when hosted). Never from a request header.
//   now            optional () => milliseconds, defaults to Date.now
//   log            optional (message) => void for unexpected errors
//   packImportProblems  optional list of sentences about lesson files that could not be imported
//                  into the library; shown to the operator (local server only)
//   lessonImportProblems  the same for lesson folders in the new format (api/src/lessons.js)
//   gameImportProblems, gameChecker  the same two for game folders (api/src/games.js)
//   lessonChecker  the name of the lesson checker this server ran at start; a draft accepted by
//                  another checker cannot be released (local server only)
//   lessonMarking  the lesson checker's marking rules ({ TYPES }); without them a child can read a
//                  worksheet and no answer is taken (local server only)
//   stripeFetch    optional: takes the place of fetch for requests to Stripe (tests)
//   homeLink       optional: the home Wi-Fi link, { codes, origin, here } (local server only; api/src/home-link.js)
//   localHome      optional: the first family created on this database is recorded as this
//                  computer's own family (local server only; no longer decides where lessons go)
//
// Access rule: every route declares who may call it. Anything not declared is not reachable.
// Ownership rule: family-owned data is reached only through scope.js (see that file).
import { HttpError, readJson, readText, parseCookies, cookie } from './http.js';
import {
  randomToken, sha256Hex, equalSecret, pbkdf2Hex, newRecoveryCode, normalizeRecoveryCode,
} from './util.js';
import {
  WebAuthnError, newChallenge, registrationOptions, loginOptions, verifyRegistration, verifyAssertion,
} from './webauthn.js';
import { PICTURES, PICTURE_IDS, PICTURE_COUNT } from './pictures.js';
import { registerLearning } from './learning.js';
import { registerLibrary } from './library.js';
import { registerLessons } from './lessons.js';
import { registerGames } from './games.js';
import { registerGamePreviews } from './game-preview.js';
import { registerLessonLibrary } from './lesson-library.js';
import { registerChildLessons } from './child-lessons.js';
import { registerChildGames } from './child-games.js';
import { registerChildGameSittings } from './child-game-sittings.js';
import { registerWorksheetWork } from './worksheet-work.js';
import { registerStories } from './stories.js';
import { registerStoryMedia } from './story-media.js';
import { registerLessonPrint } from './lesson-print.js';
import { registerCurriculum } from './curriculum.js';
import { registerRecord } from './record.js';
import { registerDataExport } from './data-export.js';
import { registerDataDelete } from './data-delete.js';
import { endsIdle, idleEnded, removeIdle, idleFor, newlySignedIn, registerParentIdle } from './parent-idle.js';
import { registerBilling, billingOverview } from './billing.js';
import { registerHomeLink, closedOnHomeLink } from './home-link.js';
import { scoped, shared, crossFamily } from './scope.js';

const SESSION_COOKIE = 'gek_s';
// The operator's sign-in is a different cookie, so operator work never happens inside a family's
// session, and one person can be signed in as both in one browser without either acting as the other.
const OPERATOR_COOKIE = 'gek_o';
const cookieFor = (role) => (role.startsWith('operator') ? OPERATOR_COOKIE : SESSION_COOKIE);
const DEVICE_COOKIE = 'gek_d';
const DEVICE_COOKIE_SECONDS = 400 * 24 * 3600; // browsers cap cookie lifetime near 400 days
const CHALLENGE_MS = 5 * 60 * 1000;
const HOUR = 3600 * 1000;
const MAX_CHILDREN = 12;
/** The header a student page uses to say which child a request was prepared for. */
export const FOR_HEADER = 'x-gek-for';
/** The header on a reply that says which child it is for. */
export const AS_HEADER = 'x-gek-as';

const THROTTLE = {
  operatorSetup: { max: 5, lockMs: 15 * 60 * 1000 },
  student: { max: 5, lockMs: 5 * 60 * 1000 },
  // Recovery codes: counted against the requester's address. After each lock the next one doubles.
  recover: { max: 5, lockMs: 15 * 60 * 1000, maxLockMs: HOUR },
};
/** Sign-up budgets (docs/FAMILY_TRACK.md, "Sign-up"). Starting values. */
export const SIGNUP_LIMITS = Object.freeze({
  startsPerAddressPerHour: 5,
  familiesPerAddressPerDay: 3,
  unfinishedAtOnce: 30,
  familiesPerDay: 50,
});

// small helpers
const familyOf = (c) => scoped(c.db, { familyId: c.session.familyId });
const auditStmt = (c, event, detail = null, { role = c.session?.role ?? null, familyId = c.session?.familyId ?? null, childId = null } = {}) => (
  familyId
    ? scoped(c.db, { familyId }).stmt('INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) VALUES (@family, ?, ?, ?, ?, ?, ?)', childId, c.now, event, role, c.device?.id ?? null, detail)
    // An event that belongs to no family (operator work, a refused sign-in from nobody in particular).
    : crossFamily(c.db, 'operator').stmt('INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) VALUES (NULL, NULL, ?, ?, ?, NULL, ?)', c.now, event, role, detail)
);
const audit = (c, event, detail, who) => auditStmt(c, event, detail, who).run();

const text = (value, name, max) => {
  if (typeof value !== 'string') throw new HttpError(400, 'invalid_request', { field: name });
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > max) throw new HttpError(400, 'invalid_request', { field: name });
  return trimmed;
};
const pictureSequence = (value) => {
  if (!Array.isArray(value) || value.length !== PICTURE_COUNT || !value.every((id) => typeof id === 'string' && PICTURE_IDS.has(id))) {
    throw new HttpError(400, 'invalid_request', { field: 'pictures' });
  }
  return value.join('>');
};
const OPAQUE_ID = /^[A-Za-z0-9_-]{8,64}$/;
const opaqueId = (value, name) => {
  if (typeof value !== 'string' || !OPAQUE_ID.test(value)) throw new HttpError(400, 'invalid_request', { field: name });
  return value;
};
const addressHash = (c) => sha256Hex(`address:${c.address}`);
const setting = async (c, key) => (await shared(c.db).first('SELECT value FROM setting WHERE key = ?', key))?.value ?? null;
/** Both gates: the deployment allows sign-up, and the operator has switched it on. */
const signupOpen = async (c) => c.config.signup === 'allowed' && (await setting(c, 'signup_open')) === '1';

// throttling
/**
 * Take one attempt from the budget for `key` BEFORE the secret is checked, in a single statement.
 * Counting up front (not after a slow check) means requests that arrive together cannot all slip
 * past the limit: at most `max` guesses are ever evaluated per lock window. The attempt that uses
 * the last of the budget sets the lock immediately; it is still evaluated, and a correct answer
 * clears the throttle. Returns true when this attempt was the last one allowed.
 *
 * With `maxLockMs`, each lock is twice as long as the one before, up to that limit; the count of
 * earlier locks is kept under `${key}#locks` and forgotten after a day without one.
 */
async function takeAttempt(c, key, { max, lockMs, maxLockMs = null }, { scopedDb = null, onlyIfSql = null, onlyIfArgs = [] } = {}) {
  const db = shared(c.db);
  const writer = scopedDb ?? db;
  const insertSql = onlyIfSql
    ? `INSERT INTO throttle (key, failures, locked_until, updated_at) SELECT ?, 1, 0, ? FROM (SELECT 1) WHERE ${onlyIfSql}
       ON CONFLICT(key) DO UPDATE SET failures = failures + 1, updated_at = excluded.updated_at
         WHERE throttle.locked_until <= excluded.updated_at
       RETURNING failures`
    : `INSERT INTO throttle (key, failures, locked_until, updated_at) VALUES (?, 1, 0, ?)
       ON CONFLICT(key) DO UPDATE SET failures = failures + 1, updated_at = excluded.updated_at
         WHERE throttle.locked_until <= excluded.updated_at
       RETURNING failures`;
  const row = await writer.first(insertSql, key, c.now, ...onlyIfArgs);
  if (!row || row.failures > max) {
    if (!row && scopedDb && onlyIfSql && !(await scopedDb.first(`SELECT 1 AS ok WHERE ${onlyIfSql}`, ...onlyIfArgs))) {
      throw new HttpError(401, 'wrong_pictures', { locked: false });
    }
    const lock = await db.first('SELECT locked_until FROM throttle WHERE key = ?', key);
    const until = lock && lock.locked_until > c.now ? lock.locked_until : c.now + lockMs;
    throw new HttpError(429, 'too_many_attempts', { retryAfterSeconds: Math.ceil((until - c.now) / 1000) });
  }
  if (row.failures === max) {
    let wait = lockMs;
    if (maxLockMs) {
      const levelKey = `${key}#locks`;
      const level = await db.first(
        `INSERT INTO throttle (key, failures, locked_until, updated_at) VALUES (?, 1, 0, ?)
         ON CONFLICT(key) DO UPDATE SET failures = CASE WHEN throttle.updated_at > ? THEN failures + 1 ELSE 1 END, updated_at = excluded.updated_at
         RETURNING failures`,
        levelKey, c.now, c.now - 24 * HOUR,
      );
      wait = Math.min(lockMs * 2 ** (level.failures - 1), maxLockMs);
    }
    await db.run('UPDATE throttle SET failures = 0, locked_until = ? WHERE key = ?', c.now + wait, key);
    return true;
  }
  return false;
}

// sessions, devices, challenges
/**
 * `onlyIf` ({ sql, args }) makes the insert conditional on a subquery that is evaluated inside the
 * same atomic batch, so authority that was withdrawn while a request was in flight cannot be used.
 * A session row always states whose it is; that is where every later request gets its family from.
 */
async function newSession(c, role, lifetimeMs, { familyId = null, childId = null, deviceId = null, onlyIf = null } = {}) {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const publicId = randomToken(12);
  const sql = `INSERT INTO session (token_hash, public_id, role, family_id, child_id, device_id, created_at, expires_at, active_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?${onlyIf ? ` WHERE ${onlyIf.sql}` : ''}`;
  const args = [tokenHash, publicId, role, familyId, childId, deviceId, c.now, c.now + lifetimeMs, endsIdle(role) ? c.now : null, ...(onlyIf?.args ?? [])];
  // The family written here comes from the server (a verified passkey, recovery code, or device).
  const statement = (role.startsWith('operator') ? crossFamily(c.db, 'operator') : crossFamily(c.db, 'resolve-session')).stmt(sql, ...args);
  const setCookie = cookie(cookieFor(role), token, { maxAgeSeconds: Math.ceil(lifetimeMs / 1000), secure: c.config.cookieSecure });
  return { statement, setCookie, tokenHash, publicId, expiresAt: c.now + lifetimeMs };
}

async function resolveDevice(c) {
  const token = c.cookies[DEVICE_COOKIE];
  if (!token) return null;
  const row = await crossFamily(c.db, 'resolve-device').first('SELECT id, family_id, label FROM device WHERE token_hash = ? AND revoked_at IS NULL', await sha256Hex(token));
  return row ? { id: row.id, familyId: row.family_id, label: row.label } : null;
}

async function resolveSession(c, cookieName = SESSION_COOKIE, again = false) {
  const token = c.cookies[cookieName];
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await crossFamily(c.db, 'resolve-session').first(
    'SELECT token_hash, public_id, role, family_id, child_id, device_id, expires_at, COALESCE(active_at, created_at) AS active_at FROM session WHERE token_hash = ?', tokenHash,
  );
  if (!row || row.expires_at <= c.now) return null;
  // A parent's and the operator's sign-in also end after a time without use. No request gets past this line with one that has.
  if (endsIdle(row.role) && idleEnded(c, row.active_at)) {
    // Lengthened between the two statements: it has not ended, so look at it again.
    return again || await removeIdle(c, tokenHash) ? null : resolveSession(c, cookieName, true);
  }
  // An operator sign-in is only ever read from the operator's cookie, and a family's from its own.
  if (cookieFor(row.role) !== cookieName) return null;
  // A student session is only valid on the approved computer it was created on, for that family.
  if (row.role === 'student' && (!c.device || c.device.id !== row.device_id || c.device.familyId !== row.family_id)) return null;
  return { tokenHash: row.token_hash, publicId: row.public_id, role: row.role, familyId: row.family_id, childId: row.child_id, deviceId: row.device_id, activeAt: row.active_at, expiresAt: row.expires_at };
}

async function newChallengeRow(c, purpose, { boundSession = null, familyId = null, data = null } = {}) {
  const id = randomToken(16);
  const challenge = newChallenge();
  await shared(c.db).run(
    'INSERT INTO challenge (id, purpose, challenge, bound_session, family_id, data, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    id, purpose, challenge, boundSession, familyId, data, c.now, c.now + CHALLENGE_MS,
  );
  return { id, challenge };
}

/**
 * Atomically consume a challenge. Each challenge can be used once, for one of the purposes named,
 * by the session it was issued to. The row says which purpose and which account it was made for.
 */
async function consumeChallenge(c, id, purposes, boundSession = null) {
  if (typeof id !== 'string' || id.length === 0 || id.length > 64) throw new HttpError(400, 'invalid_request');
  const marks = purposes.map(() => '?').join(', ');
  const row = await shared(c.db).first(
    `UPDATE challenge SET used_at = ?
     WHERE id = ? AND purpose IN (${marks}) AND used_at IS NULL AND expires_at > ?
       AND ((bound_session IS NULL AND ? IS NULL) OR bound_session = ?)
     RETURNING challenge, data, purpose, family_id`,
    c.now, id, ...purposes, c.now, boundSession, boundSession,
  );
  if (!row) throw new HttpError(400, 'challenge_invalid');
  return row;
}

const housekeeping = async (c) => {
  const db = crossFamily(c.db, 'housekeeping');
  // Sign-up challenges are kept for an hour so starts can be counted; everything else goes when it expires.
  await db.run("DELETE FROM challenge WHERE (purpose <> 'signup' AND expires_at <= ?) OR created_at <= ?", c.now, c.now - HOUR);
  await db.run('DELETE FROM delete_challenge WHERE expires_at <= ? OR (used_at IS NOT NULL AND used_at <= ?)', c.now, c.now - HOUR);
  await db.run("DELETE FROM session WHERE expires_at <= ? OR (role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?)", c.now, c.now - c.config.parentIdleMs);
  await db.run('DELETE FROM signup_log WHERE at <= ?', c.now - 24 * HOUR);
};

/** Verify a new passkey from the request, or refuse with one reply for every kind of failure. */
async function newKey(c, challenge, event) {
  try {
    return await verifyRegistration({ credential: c.body.credential, challenge, config: c.config });
  } catch (err) {
    if (!(err instanceof WebAuthnError)) throw err;
    await audit(c, event, err.message);
    throw new HttpError(400, 'passkey_rejected');
  }
}

// routes
const routes = [];
const route = (method, path, roles, handler, options = {}) => {
  const names = [];
  const pattern = new RegExp(`^${path.replace(/:([a-z]+)/g, (_, n) => { names.push(n); return '([^/]{1,200})'; })}$`);
  routes.push({ method, path, pattern, names, roles, handler, ...options });
};
const PUBLIC = null;
const PARENT = ['parent'];
const PARENT_OR_RECOVERY = ['parent', 'parent-recovery'];
const STUDENT = ['student'];
const OPERATOR = ['operator'];
const OPERATOR_OR_RECOVERY = ['operator', 'operator-recovery'];

/** Every route with who may call it, for the access checks (docs/FAMILY_TRACK.md, X1). */
export const routeTable = () => routes.map((r) => ({ method: r.method, path: r.path, roles: r.roles, approvedDevice: Boolean(r.approvedDevice) }));

// Says nothing about any family, or whether there are any.
route('GET', '/api/health', PUBLIC, async () => ({ ok: true }));

route('GET', '/api/session', PUBLIC, async (c) => {
  const s = c.session;
  // The operator's own sign-in in this browser, if any. It is separate from the family's.
  const operator = await resolveSession(c, OPERATOR_COOKIE);
  const legacy = c.device && !s
    ? await scoped(c.db, { familyId: c.device.familyId }).first('SELECT COUNT(*) AS n FROM passkey WHERE family_id = @family AND legacy = 1')
    : null;
  return {
    role: s?.role ?? null,
    // Not secret: names this sign-in so a later sign-out can say which one it means.
    sessionId: s?.publicId ?? null,
    // For a parent: how long without use ends this sign-in, and how much of that is left.
    idle: s?.role === 'parent' ? idleFor(c, s) : null,
    family: s?.familyId ?? null,
    child: s?.childId ?? null,
    deviceApproved: Boolean(c.device),
    // A passkey from before the update can be used on this approved computer.
    legacyPasskey: Boolean(legacy?.n),
    signupOpen: !c.env.homeLink?.here && await signupOpen(c),
    operator: operator?.role ?? null,
    operatorSessionId: operator?.publicId ?? null,
    operatorIdle: operator?.role === 'operator' ? idleFor(c, operator) : null,
    operatorSetUp: Boolean(await crossFamily(c.db, 'operator').first('SELECT 1 AS x FROM operator WHERE id = 1')),
    // Only where there is a home Wi-Fi link: which side of it this request came in on.
    ...(c.env.homeLink ? { homeLink: c.env.homeLink.here ? 'link' : 'computer' } : {}),
  };
});

// Ends the sign-in this browser holds. With `session`, ends it only if it is that one: a sign-out
// that was waiting while the server could not be reached must never end someone else's sign-in.
route('POST', '/api/logout', PUBLIC, async (c) => {
  const named = c.body.session === undefined ? null : opaqueId(c.body.session, 'session');
  // `operator: true` ends the operator's sign-in in this browser; otherwise the family's.
  const which = c.body.operator === true ? OPERATOR_COOKIE : SESSION_COOKIE;
  const session = which === OPERATOR_COOKIE ? await resolveSession(c, OPERATOR_COOKIE) : c.session;
  if (!session || (named && named !== session.publicId)) return { ok: true, ended: false };
  await c.db.batch([
    crossFamily(c.db, 'resolve-session').stmt('DELETE FROM session WHERE token_hash = ?', session.tokenHash),
    auditStmt(c, 'logout', null, { role: session.role, familyId: session.familyId }),
  ]);
  // The cookie is left alone: it names a sign-in that no longer exists, so it opens nothing. Every tab
  // shares it, and this reply may arrive after the next person has signed in; removing the cookie then
  // would sign that person out.
  return { ok: true, ended: true };
});

// -- sign-up: anyone may create a family, within the limits, while both gates are open --
const SIGNUP_OPEN_SQL = "(SELECT value FROM setting WHERE key = 'signup_open') = '1'";
route('POST', '/api/signup/begin', PUBLIC, async (c) => {
  if (c.session) throw new HttpError(409, 'signed_in');
  if (!(await signupOpen(c))) throw new HttpError(403, 'signup_closed');
  await housekeeping(c);
  const address = await addressHash(c);
  const id = randomToken(16);
  const challenge = newChallenge();
  const userHandle = randomToken(16);
  // Every limit is part of the one statement that takes the place, so requests that arrive
  // together cannot both take the last one.
  const made = await crossFamily(c.db, 'create-family').run(
    `INSERT INTO challenge (id, purpose, challenge, data, address_hash, created_at, expires_at)
     SELECT ?, 'signup', ?, ?, ?, ?, ?
     WHERE ${SIGNUP_OPEN_SQL}
       AND (SELECT COUNT(*) FROM challenge WHERE purpose = 'signup' AND address_hash = ? AND created_at > ?) < ?
       AND (SELECT COUNT(*) FROM challenge WHERE purpose = 'signup' AND used_at IS NULL AND expires_at > ?) < ?
       AND (SELECT COUNT(*) FROM signup_log WHERE address_hash = ? AND at > ?) < ?
       AND (SELECT COUNT(*) FROM signup_log WHERE at > ?) < ?`,
    id, challenge, userHandle, address, c.now, c.now + CHALLENGE_MS,
    address, c.now - HOUR, SIGNUP_LIMITS.startsPerAddressPerHour,
    c.now, SIGNUP_LIMITS.unfinishedAtOnce,
    address, c.now - 24 * HOUR, SIGNUP_LIMITS.familiesPerAddressPerDay,
    c.now - 24 * HOUR, SIGNUP_LIMITS.familiesPerDay,
  );
  if (made.changes !== 1) throw (await signupOpen(c)) ? new HttpError(429, 'signup_limited') : new HttpError(403, 'signup_closed');
  return { challengeId: id, publicKey: registrationOptions({ config: c.config, challenge, userHandle, existingIds: [], name: 'Parent' }) };
});

route('POST', '/api/signup/finish', PUBLIC, async (c) => {
  if (c.session) throw new HttpError(409, 'signed_in');
  if (typeof c.body.challengeId !== 'string' || c.body.challengeId.length > 64) throw new HttpError(400, 'invalid_request');
  const label = text(c.body.passkeyLabel ?? 'First passkey', 'passkeyLabel', 40);
  const pending = await shared(c.db).first(
    "SELECT challenge, data, address_hash FROM challenge WHERE id = ? AND purpose = 'signup' AND used_at IS NULL AND expires_at > ?", c.body.challengeId, c.now,
  );
  if (!pending) throw new HttpError(400, 'challenge_invalid');
  const key = await newKey(c, pending.challenge, 'signup_passkey_rejected');
  const familyId = randomToken(12);
  const recoveryCode = newRecoveryCode();
  const session = await newSession(c, 'parent', c.config.parentSessionMs, { familyId, onlyIf: { sql: 'EXISTS (SELECT 1 FROM family WHERE id = ?)', args: [familyId] } });
  const db = crossFamily(c.db, 'create-family');
  const made = 'EXISTS (SELECT 1 FROM family WHERE id = ?)';
  let results;
  try {
    // One atomic write. The family is created only if the challenge is still unused, both gates are
    // open, and the limits still hold at this moment; everything after it happens only if the
    // family was created. A failure anywhere leaves no family, parent, or passkey behind.
    results = await c.db.batch([
      db.stmt(
        `INSERT INTO family (id, created_at, origin, legacy_owner_child_id, legacy_owner_retired) SELECT ?, ?, 'signup', NULL, 1
         WHERE EXISTS (SELECT 1 FROM challenge WHERE id = ? AND purpose = 'signup' AND used_at IS NULL AND expires_at > ?)
           AND ${SIGNUP_OPEN_SQL} AND ? = 1
           AND (SELECT COUNT(*) FROM signup_log WHERE address_hash = ? AND at > ?) < ?
           AND (SELECT COUNT(*) FROM signup_log WHERE at > ?) < ?`,
        familyId, c.now, c.body.challengeId, c.now, c.config.signup === 'allowed' ? 1 : 0,
        pending.address_hash, c.now - 24 * HOUR, SIGNUP_LIMITS.familiesPerAddressPerDay, c.now - 24 * HOUR, SIGNUP_LIMITS.familiesPerDay,
      ),
      db.stmt(`UPDATE challenge SET used_at = ? WHERE id = ? AND ${made}`, c.now, c.body.challengeId, familyId),
      db.stmt(`INSERT INTO parent (family_id, user_handle, recovery_hash, recovery_created_at, created_at) SELECT ?, ?, ?, ?, ? WHERE ${made}`,
        familyId, pending.data, await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now, c.now, familyId),
      db.stmt(`INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at) SELECT ?, 'family', ?, 0, ?, ?, ?, ?, ? WHERE ${made}`,
        key.credentialId, familyId, label, key.alg, key.publicJwk, key.signCount, c.now, familyId),
      db.stmt(`INSERT INTO signup_log (address_hash, at) SELECT ?, ? WHERE ${made}`, pending.address_hash, c.now, familyId),
      session.statement,
      db.stmt(`INSERT INTO audit_event (family_id, at, event, role, device_id, detail) SELECT ?, ?, 'family_created', 'parent', NULL, NULL WHERE ${made}`, familyId, c.now, familyId),
      // On this computer's own installation, the first family is the one the draft files belong to.
      ...(c.env.localHome ? [db.stmt(`INSERT OR IGNORE INTO setting (key, value) SELECT 'home_family', ? WHERE ${made}`, familyId, familyId)] : []),
    ]);
  } catch (err) {
    // A passkey or handle that already exists, or any other failed statement: nothing was created.
    if (/constraint/i.test(String(err?.message))) throw new HttpError(400, 'passkey_rejected');
    throw err;
  }
  if (results[0].meta.changes !== 1) {
    if (!(await signupOpen(c))) throw new HttpError(403, 'signup_closed');
    const still = await shared(c.db).first("SELECT 1 AS x FROM challenge WHERE id = ? AND used_at IS NULL AND expires_at > ?", c.body.challengeId, c.now);
    throw still ? new HttpError(429, 'signup_limited') : new HttpError(400, 'challenge_invalid');
  }
  c.setCookies.push(session.setCookie);
  return { recoveryCode, ...newlySignedIn(c, session) };
});

// -- parent sign-in --
// Two ways in (docs/FAMILY_TRACK.md, "Passkeys"). Normal: the authenticator finds its own passkey
// and no credential ids are sent. Legacy: on a computer a family approved, that family's passkeys
// from before the update are named, because such a passkey may not be findable any other way.
route('POST', '/api/parent/login/begin', PUBLIC, async (c) => {
  await housekeeping(c);
  if (c.body.legacy === true) {
    const ids = c.device
      ? (await scoped(c.db, { familyId: c.device.familyId }).all('SELECT id FROM passkey WHERE family_id = @family AND legacy = 1 ORDER BY created_at')).map((r) => r.id)
      : [];
    if (ids.length === 0) throw new HttpError(409, 'no_legacy_passkey');
    const { id, challenge } = await newChallengeRow(c, 'login-legacy', { familyId: c.device.familyId, data: JSON.stringify(ids) });
    return { challengeId: id, publicKey: loginOptions({ config: c.config, challenge, credentialIds: ids }) };
  }
  const { id, challenge } = await newChallengeRow(c, 'login');
  return { challengeId: id, publicKey: loginOptions({ config: c.config, challenge, credentialIds: [] }) };
});

/**
 * Check a sign-in against the stored passkey of one kind of account, and the account it names.
 * Returns { passkey, signCount }. Every failure throws WebAuthnError.
 */
async function verifySignIn(c, row, { owner, legacy }) {
  const credential = c.body.credential;
  const credentialId = credential?.id;
  if (typeof credentialId !== 'string') throw new WebAuthnError('unknown passkey');
  const passkey = await crossFamily(c.db, 'find-passkey').first('SELECT id, owner, family_id, legacy, alg, public_jwk, sign_count FROM passkey WHERE id = ? AND owner = ?', credentialId, owner);
  if (!passkey) throw new WebAuthnError('unknown passkey');
  const account = owner === 'operator'
    ? await crossFamily(c.db, 'operator').first('SELECT user_handle FROM operator WHERE id = 1')
    : await scoped(c.db, { familyId: passkey.family_id }).first('SELECT user_handle FROM parent WHERE family_id = @family');
  if (!account) throw new WebAuthnError('unknown passkey');
  // From here on the account is known, so a refusal is recorded in that family's own security log.
  const refuse = (message) => { const err = new WebAuthnError(message); err.familyId = passkey.family_id; return err; };
  const handle = credential.response?.userHandle ?? null;
  if (handle !== null && typeof handle !== 'string') throw refuse('malformed user handle');
  if (legacy) {
    // The challenge was made for one account and a fixed list of its older passkeys.
    const allowed = JSON.parse(row.data);
    if (passkey.family_id !== row.family_id || passkey.legacy !== 1 || !allowed.includes(passkey.id)) throw new WebAuthnError('passkey not allowed for this sign-in');
    // An older passkey may return no user handle. One that is returned must still be the account's.
    if (handle !== null && !(await equalSecret(handle, account.user_handle))) throw refuse('user handle mismatch');
  } else {
    // The authenticator chose the passkey, so it must say whose it is, and that must match.
    if (handle === null) throw refuse('user handle missing');
    if (!(await equalSecret(handle, account.user_handle))) throw refuse('user handle mismatch');
  }
  try {
    const result = await verifyAssertion({ credential, challenge: row.challenge, config: c.config, passkey });
    return { passkey, signCount: result.signCount };
  } catch (err) {
    if (err instanceof WebAuthnError) err.familyId = passkey.family_id;
    throw err;
  }
}

route('POST', '/api/parent/login/finish', PUBLIC, async (c) => {
  const row = await consumeChallenge(c, c.body.challengeId, ['login', 'login-legacy']);
  let verified;
  try {
    verified = await verifySignIn(c, row, { owner: 'family', legacy: row.purpose === 'login-legacy' });
  } catch (err) {
    if (!(err instanceof WebAuthnError)) throw err;
    await audit(c, 'parent_login_rejected', err.message, { role: null, familyId: err.familyId ?? null });
    throw new HttpError(401, 'passkey_rejected');
  }
  const familyId = verified.passkey.family_id;
  const db = scoped(c.db, { familyId });
  const session = await newSession(c, 'parent', c.config.parentSessionMs, { familyId });
  await c.db.batch([
    db.stmt('UPDATE passkey SET sign_count = ?, last_used_at = ? WHERE id = ? AND family_id = @family', verified.signCount, c.now, verified.passkey.id),
    session.statement,
    auditStmt(c, 'parent_login', null, { role: 'parent', familyId }),
  ]);
  c.setCookies.push(session.setCookie);
  return { ok: true, ...newlySignedIn(c, session) };
});

// -- recovery: a limited session that can only add a passkey --
/**
 * Start recovery for an account found by its code. Wrong codes are counted against the requester's
 * address before anything is looked up: a wrong code names no family, so there is nothing of any
 * family's to lock, and a request over the limit is refused whatever code it carries.
 */
async function recover(c, { kind }) {
  const operator = kind === 'operator';
  const key = `${operator ? 'oprecover' : 'recover'}:${await addressHash(c)}`;
  const locked = await takeAttempt(c, key, THROTTLE.recover);
  const supplied = normalizeRecoveryCode(c.body.recoveryCode);
  const suppliedHash = await sha256Hex(supplied);
  const reject = async () => {
    await audit(c, operator ? 'operator_recovery_rejected' : 'recovery_rejected', locked ? 'locked' : null, { role: null, familyId: null });
    throw new HttpError(401, 'recovery_rejected');
  };
  if (supplied.length === 0) await reject();
  const account = operator
    ? await crossFamily(c.db, 'operator').first('SELECT 1 AS found FROM operator WHERE id = 1 AND recovery_hash = ?', suppliedHash)
    : await crossFamily(c.db, 'find-recovery-code').first('SELECT family_id FROM parent WHERE recovery_hash = ?', suppliedHash);
  if (!account) await reject();
  // The session is created only if the code is STILL the current one at the moment of writing, so a
  // code replaced while this request was in flight cannot open a recovery session.
  const session = operator
    ? await newSession(c, 'operator-recovery', c.config.recoverySessionMs, { onlyIf: { sql: 'EXISTS (SELECT 1 FROM operator WHERE id = 1 AND recovery_hash = ?)', args: [suppliedHash] } })
    : await newSession(c, 'parent-recovery', c.config.recoverySessionMs, {
      familyId: account.family_id, onlyIf: { sql: 'EXISTS (SELECT 1 FROM parent WHERE family_id = ? AND recovery_hash = ?)', args: [account.family_id, suppliedHash] },
    });
  const [created] = await c.db.batch([session.statement]);
  if (created.meta.changes !== 1) await reject();
  await shared(c.db).run('DELETE FROM throttle WHERE key = ? OR key = ?', key, `${key}#locks`);
  await audit(c, operator ? 'operator_recovery_started' : 'recovery_started', null, { role: operator ? 'operator-recovery' : 'parent-recovery', familyId: operator ? null : account.family_id });
  c.setCookies.push(session.setCookie);
  return { ok: true };
}
route('POST', '/api/parent/recover', PUBLIC, (c) => recover(c, { kind: 'parent' }));

route('POST', '/api/parent/passkeys/begin', PARENT_OR_RECOVERY, async (c) => {
  const db = familyOf(c);
  const parent = await db.first('SELECT user_handle FROM parent WHERE family_id = @family');
  const ids = (await db.all('SELECT id FROM passkey WHERE family_id = @family')).map((r) => r.id);
  const { id, challenge } = await newChallengeRow(c, 'register', { boundSession: c.session.tokenHash, familyId: c.session.familyId });
  return { challengeId: id, publicKey: registrationOptions({ config: c.config, challenge, userHandle: parent.user_handle, existingIds: ids, name: 'Parent' }) };
});

route('POST', '/api/parent/passkeys/finish', PARENT_OR_RECOVERY, async (c) => {
  const label = text(c.body.label ?? 'Passkey', 'label', 40);
  const row = await consumeChallenge(c, c.body.challengeId, ['register'], c.session.tokenHash);
  if (row.family_id !== c.session.familyId) throw new HttpError(400, 'challenge_invalid');
  const key = await newKey(c, row.challenge, 'passkey_rejected');
  const db = familyOf(c);
  const familyId = c.session.familyId;
  try {
    if (c.session.role === 'parent') {
      await c.db.batch([
        db.stmt("INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at) VALUES (?, 'family', @family, 0, ?, ?, ?, ?, ?)",
          key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now),
        auditStmt(c, 'passkey_added', label),
      ]);
      return { ok: true };
    }
    // Finishing recovery: the old recovery code and every other session of THIS family's parent stop
    // working, and this limited session is replaced by a full one. Every write below happens only
    // if this recovery session still exists at the moment of writing. Replacing the recovery code
    // deletes recovery sessions, so a recovery that was already under way when the code was replaced
    // cannot add a passkey, end the parent's session, or become a parent.
    const recoveryCode = newRecoveryCode();
    const stillValid = { sql: "EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND role = 'parent-recovery' AND family_id = ? AND expires_at > ?)", args: [c.session.tokenHash, familyId, c.now] };
    const session = await newSession(c, 'parent', c.config.parentSessionMs, { familyId, onlyIf: stillValid });
    const made = 'EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND family_id = @family)';
    const [created] = await c.db.batch([
      session.statement,
      db.stmt(`INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at) SELECT ?, 'family', @family, 0, ?, ?, ?, ?, ? WHERE ${made}`,
        key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now, session.tokenHash),
      db.stmt(`UPDATE parent SET recovery_hash = ?, recovery_created_at = ? WHERE family_id = @family AND ${made}`,
        await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now, session.tokenHash),
      db.stmt(`DELETE FROM session WHERE family_id = @family AND role IN ('parent', 'parent-recovery') AND token_hash <> ? AND ${made}`, session.tokenHash, session.tokenHash),
    ]);
    if (created.meta.changes !== 1) throw new HttpError(401, 'not_signed_in');
    await shared(c.db).run("DELETE FROM challenge WHERE purpose = 'register' AND family_id = ?", familyId);
    await audit(c, 'recovery_completed', label, { role: 'parent', familyId });
    c.setCookies.push(session.setCookie);
    return { ok: true, recoveryCode, ...newlySignedIn(c, session) };
  } catch (err) {
    // The credential id is already stored (by this or any other account). Same reply as any refusal.
    if (/constraint/i.test(String(err?.message))) throw new HttpError(400, 'passkey_rejected');
    throw err;
  }
});

// -- parent administration: everything here is this family's only --
const childLock = async (c, childId) => {
  const lock = await shared(c.db).first('SELECT MAX(locked_until) AS until FROM throttle WHERE key LIKE ?', `student:%:${childId}`);
  return lock?.until > c.now ? lock.until : null;
};

route('GET', '/api/parent/me', PARENT, async (c) => {
  const db = familyOf(c);
  const parent = await db.first('SELECT recovery_created_at FROM parent WHERE family_id = @family');
  const children = await db.all('SELECT id, display_name, pictures_set_at, created_at FROM child WHERE family_id = @family ORDER BY created_at, rowid');
  return {
    family: c.session.familyId,
    // Only where payments are on is the page told so; elsewhere it shows no sign of them.
    ...(c.config.billing ? { billing: true } : {}),
    passkeys: await db.all('SELECT id, label, legacy, created_at AS createdAt, last_used_at AS lastUsedAt FROM passkey WHERE family_id = @family ORDER BY created_at'),
    devices: (await db.all('SELECT id, label, approved_at AS approvedAt, revoked_at AS revokedAt, last_seen_at AS lastSeenAt FROM device WHERE family_id = @family ORDER BY approved_at'))
      .map((d) => ({ ...d, thisDevice: d.id === c.device?.id })),
    // A computer approved by another family cannot be approved by this one.
    deviceOfAnotherFamily: Boolean(c.device && c.device.familyId !== c.session.familyId),
    children: await Promise.all(children.map(async (k) => ({
      id: k.id, displayName: k.display_name, picturesSet: k.pictures_set_at !== null, lockedUntil: await childLock(c, k.id),
      createdAt: k.created_at,
    }))),
    pictures: PICTURES,
    pictureCount: PICTURE_COUNT,
    recoveryCodeCreatedAt: parent.recovery_created_at,
    schoolTimeZone: c.config.schoolTz,
  };
});

route('GET', '/api/parent/audit', PARENT, async (c) => ({
  events: await familyOf(c).all('SELECT at, event, role, device_id AS deviceId, detail FROM audit_event WHERE family_id = @family ORDER BY id DESC LIMIT 100'),
}));

route('DELETE', '/api/parent/passkeys/:id', PARENT, async (c) => {
  const db = familyOf(c);
  // The guard is in the statement itself so two concurrent deletions cannot remove the last passkey.
  const meta = await db.run('DELETE FROM passkey WHERE id = ? AND family_id = @family AND (SELECT COUNT(*) FROM passkey WHERE family_id = @family) > 1', c.params.id);
  if (meta.changes !== 1) {
    const exists = await db.first('SELECT 1 AS x FROM passkey WHERE id = ? AND family_id = @family', c.params.id);
    throw exists ? new HttpError(409, 'last_passkey') : new HttpError(404, 'not_found');
  }
  await audit(c, 'passkey_removed');
  return { ok: true };
});

route('POST', '/api/parent/recovery-code/rotate', PARENT, async (c) => {
  const db = familyOf(c);
  const recoveryCode = newRecoveryCode();
  await c.db.batch([
    db.stmt('UPDATE parent SET recovery_hash = ?, recovery_created_at = ? WHERE family_id = @family', await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now),
    // A recovery of THIS family already started with the old code ends here, with anything it had begun.
    shared(c.db).stmt("DELETE FROM challenge WHERE purpose = 'register' AND family_id = ? AND bound_session <> ?", c.session.familyId, c.session.tokenHash),
    db.stmt("DELETE FROM session WHERE family_id = @family AND role = 'parent-recovery'"),
    auditStmt(c, 'recovery_code_rotated'),
  ]);
  return { recoveryCode };
});

route('POST', '/api/parent/devices/approve', PARENT, async (c) => {
  if (c.device) {
    // A computer belongs to the one family that approved it.
    if (c.device.familyId !== c.session.familyId) throw new HttpError(409, 'device_of_another_family');
    return { id: c.device.id, alreadyApproved: true };
  }
  const label = text(c.body.label, 'label', 40);
  const id = randomToken(12);
  const token = randomToken(32);
  await c.db.batch([
    familyOf(c).stmt('INSERT INTO device (id, family_id, token_hash, label, approved_at) VALUES (?, @family, ?, ?, ?)', id, await sha256Hex(token), label, c.now),
    auditStmt(c, 'device_approved', label),
  ]);
  c.setCookies.push(cookie(DEVICE_COOKIE, token, { maxAgeSeconds: DEVICE_COOKIE_SECONDS, secure: c.config.cookieSecure }));
  return { id, alreadyApproved: false };
});

route('POST', '/api/parent/devices/:id/revoke', PARENT, async (c) => {
  const db = familyOf(c);
  const [update] = await c.db.batch([
    db.stmt('UPDATE device SET revoked_at = ? WHERE id = ? AND family_id = @family AND revoked_at IS NULL', c.now, c.params.id),
    db.stmt('DELETE FROM session WHERE family_id = @family AND device_id = ?', c.params.id),
  ]);
  if (update.meta.changes !== 1) throw new HttpError(404, 'not_found');
  await shared(c.db).run('DELETE FROM throttle WHERE key LIKE ?', `student:${c.params.id}:%`);
  await audit(c, 'device_revoked', c.params.id);
  return { ok: true };
});

route('POST', '/api/parent/children', PARENT, async (c) => {
  const displayName = text(c.body.displayName, 'displayName', 40);
  const id = randomToken(12);
  const [made] = await c.db.batch([
    // The limit is part of the insert, so two requests cannot both add the last child allowed.
    familyOf(c).stmt('INSERT INTO child (id, family_id, display_name, created_at) SELECT ?, @family, ?, ? WHERE (SELECT COUNT(*) FROM child WHERE family_id = @family) < ?', id, displayName, c.now, MAX_CHILDREN),
    familyOf(c).stmt("INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) SELECT @family, ?, ?, 'child_added', ?, ?, NULL WHERE EXISTS (SELECT 1 FROM child WHERE id = ? AND family_id = @family)", id, c.now, c.session.role, c.device?.id ?? null, id),
  ]);
  if (made.meta.changes !== 1) throw new HttpError(409, 'too_many_children');
  return { id };
});

route('PUT', '/api/parent/children/:id', PARENT, async (c) => {
  const db = familyOf(c);
  const childId = c.params.id;
  // Another family's child and a child that does not exist get the same reply.
  if (!(await db.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const statements = [];
  if (c.body.displayName !== undefined) {
    statements.push(db.stmt('UPDATE child SET display_name = ? WHERE id = ? AND family_id = @family', text(c.body.displayName, 'displayName', 40), childId));
  }
  let clearLock = false;
  if (c.body.pictures !== undefined) {
    const salt = randomToken(16);
    const hash = await pbkdf2Hex(pictureSequence(c.body.pictures), salt);
    // Changing the pictures signs that child out everywhere and clears any lockout.
    statements.push(
      db.stmt('UPDATE child SET picture_hash = ?, picture_salt = ?, pictures_set_at = ? WHERE id = ? AND family_id = @family', hash, salt, c.now, childId),
      db.stmt("DELETE FROM session WHERE family_id = @family AND role = 'student' AND child_id = ?", childId),
      auditStmt(c, 'student_pictures_changed', null, { childId }),
    );
    clearLock = true;
  }
  if (statements.length === 0) throw new HttpError(400, 'invalid_request');
  await c.db.batch(statements);
  if (clearLock) await shared(c.db).run('DELETE FROM throttle WHERE key LIKE ?', `student:%:${childId}`);
  return { ok: true };
});

route('POST', '/api/parent/children/:id/unlock', PARENT, async (c) => {
  if (!(await familyOf(c).first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', c.params.id))) throw new HttpError(404, 'not_found');
  await shared(c.db).run('DELETE FROM throttle WHERE key LIKE ?', `student:%:${c.params.id}`);
  await familyOf(c).run("INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) SELECT @family, ?, ?, 'student_unlocked', ?, ?, NULL WHERE EXISTS (SELECT 1 FROM child WHERE id = ? AND family_id = @family)", c.params.id, c.now, c.session.role, c.device?.id ?? null, c.params.id);
  return { ok: true };
});

// -- a child signing in, on a computer their family approved --
// The names shown are the children of the one family that approved this computer, and nothing
// else. A computer that is not approved gets the same reply whatever families exist.
route('GET', '/api/student/children', PUBLIC, async (c) => {
  if (!c.device) throw new HttpError(403, 'device_not_approved');
  const rows = await scoped(c.db, { familyId: c.device.familyId }).all('SELECT id, display_name, pictures_set_at FROM child WHERE family_id = @family ORDER BY created_at, rowid');
  return {
    family: c.device.familyId,
    children: rows.map((k) => ({ id: k.id, displayName: k.display_name, picturesSet: k.pictures_set_at !== null })),
    pictures: PICTURES,
    count: PICTURE_COUNT,
  };
}, { approvedDevice: true });

route('POST', '/api/student/login', PUBLIC, async (c) => {
  // The approved computer is the first factor. Without it the pictures are never even checked.
  if (!c.device) throw new HttpError(403, 'device_not_approved');
  const familyId = c.device.familyId;
  const db = scoped(c.db, { familyId });
  const sequence = pictureSequence(c.body.pictures);
  const childId = typeof c.body.childId === 'string' && OPAQUE_ID.test(c.body.childId) ? c.body.childId : null;
  // Only a child of the family that approved this computer can sign in here. Anyone else's id is
  // treated exactly like wrong pictures.
  const child = childId ? await db.first('SELECT id, picture_hash, picture_salt FROM child WHERE id = ? AND family_id = @family', childId) : null;
  if (!child) throw new HttpError(401, 'wrong_pictures', { locked: false });
  if (!child.picture_hash) throw new HttpError(409, 'pictures_not_set');
  const key = `student:${c.device.id}:${child.id}`;
  const locked = await takeAttempt(c, key, THROTTLE.student, {
    scopedDb: db,
    onlyIfSql: 'EXISTS (SELECT 1 FROM child WHERE family_id = @family AND id = ?)',
    onlyIfArgs: [child.id],
  });
  if (!(await equalSecret(await pbkdf2Hex(sequence, child.picture_salt), child.picture_hash))) {
    await db.run(
      "INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) SELECT @family, ?, ?, 'student_login_rejected', NULL, ?, ? WHERE EXISTS (SELECT 1 FROM child WHERE family_id = @family AND id = ?)",
      child.id, c.now, c.device?.id ?? null, locked ? 'locked' : null, child.id,
    );
    throw new HttpError(401, 'wrong_pictures', { locked });
  }
  const session = await newSession(c, 'student', c.config.studentSessionMs, { familyId, childId: child.id, deviceId: c.device.id });
  try {
    await c.db.batch([
      // One child at a time per computer: an earlier student sign-in from here ends now, so it
      // cannot be picked up again later (docs/FAMILY_TRACK.md, "Browser storage").
      db.stmt("DELETE FROM session WHERE family_id = @family AND role = 'student' AND device_id = ?", c.device.id),
      session.statement,
      db.stmt('UPDATE device SET last_seen_at = ? WHERE id = ? AND family_id = @family', c.now, c.device.id),
      auditStmt(c, 'student_login', null, { role: 'student', familyId, childId: child.id }),
    ]);
  } catch (err) {
    if (/constraint|does not exist/i.test(String(err?.message))) throw new HttpError(401, 'wrong_pictures', { locked: false });
    throw err;
  }
  await shared(c.db).run('DELETE FROM throttle WHERE key = ?', key);
  c.setCookies.push(session.setCookie);
  return { ok: true, family: familyId, child: child.id, sessionId: session.publicId };
}, { approvedDevice: true });

route('GET', '/api/student/me', STUDENT, async (c) => {
  const child = await scoped(c.db, { familyId: c.session.familyId }).first('SELECT display_name, created_at FROM child WHERE id = ? AND family_id = @family', c.session.childId);
  const family = await scoped(c.db, { familyId: c.session.familyId }).first(
    'SELECT origin, legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = @family',
  );
  return {
    displayName: child.display_name, family: c.session.familyId, child: c.session.childId, sessionId: c.session.publicId,
    // Work kept in this browser from before families existed belongs strictly to the pinned child.
    adoptsLegacyWork: family.origin === 'migrated' && family.legacy_owner_retired === 0
      && family.legacy_owner_child_id !== null && family.legacy_owner_child_id === c.session.childId,
  };
});

// -- the operator: no family, no family data --
route('POST', '/api/operator/setup/begin', PUBLIC, async (c) => {
  const op = crossFamily(c.db, 'operator');
  if (await op.first('SELECT 1 AS x FROM operator WHERE id = 1')) throw new HttpError(409, 'already_set_up');
  const locked = await takeAttempt(c, 'operator-setup', THROTTLE.operatorSetup);
  const stored = await shared(c.db).first('SELECT code_hash FROM operator_setup_code WHERE id = 1 AND used_at IS NULL AND expires_at > ?', c.now);
  const supplied = typeof c.body.setupCode === 'string' ? c.body.setupCode.trim() : '';
  if (!stored || supplied.length === 0 || !(await equalSecret(await sha256Hex(supplied), stored.code_hash))) {
    await audit(c, 'operator_setup_code_rejected', locked ? 'locked' : null, { role: null, familyId: null });
    throw new HttpError(401, 'setup_code_rejected');
  }
  await shared(c.db).run('DELETE FROM throttle WHERE key = ?', 'operator-setup');
  const userHandle = randomToken(16);
  const { id, challenge } = await newChallengeRow(c, 'operator-setup', { data: JSON.stringify({ userHandle, codeHash: stored.code_hash }) });
  return { challengeId: id, publicKey: registrationOptions({ config: c.config, challenge, userHandle, existingIds: [], name: 'Operator' }) };
});

route('POST', '/api/operator/setup/finish', PUBLIC, async (c) => {
  const label = text(c.body.passkeyLabel ?? 'Operator passkey', 'passkeyLabel', 40);
  const row = await consumeChallenge(c, c.body.challengeId, ['operator-setup']);
  const { userHandle, codeHash } = JSON.parse(row.data);
  const key = await newKey(c, row.challenge, 'operator_setup_passkey_rejected');
  const recoveryCode = newRecoveryCode();
  const op = crossFamily(c.db, 'operator');
  const session = await newSession(c, 'operator', c.config.parentSessionMs, { onlyIf: { sql: 'EXISTS (SELECT 1 FROM operator WHERE id = 1 AND user_handle = ?)', args: [userHandle] } });
  try {
    // One atomic write. The operator row allows exactly one operator, so a second setup fails as a
    // whole; the code is used up in the same write and the path is closed from then on.
    const [made] = await c.db.batch([
      op.stmt(`INSERT INTO operator (id, user_handle, recovery_hash, recovery_created_at, created_at) SELECT 1, ?, ?, ?, ?
               WHERE EXISTS (SELECT 1 FROM operator_setup_code WHERE id = 1 AND code_hash = ? AND used_at IS NULL AND expires_at > ?)`,
        userHandle, await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now, c.now, codeHash, c.now),
      op.stmt("INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at) SELECT ?, 'operator', NULL, 0, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM operator WHERE id = 1 AND user_handle = ?)",
        key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now, userHandle),
      shared(c.db).stmt('UPDATE operator_setup_code SET used_at = ? WHERE id = 1 AND code_hash = ?', c.now, codeHash),
      session.statement,
      auditStmt(c, 'operator_created', null, { role: 'operator', familyId: null }),
    ]);
    if (made.meta.changes !== 1) throw new HttpError(401, 'setup_code_rejected');
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (/constraint/i.test(String(err?.message))) throw new HttpError(409, 'already_set_up');
    throw err;
  }
  c.setCookies.push(session.setCookie);
  return { recoveryCode, ...newlySignedIn(c, session) };
});

route('POST', '/api/operator/login/begin', PUBLIC, async (c) => {
  await housekeeping(c);
  const { id, challenge } = await newChallengeRow(c, 'operator-login');
  return { challengeId: id, publicKey: loginOptions({ config: c.config, challenge, credentialIds: [] }) };
});

route('POST', '/api/operator/login/finish', PUBLIC, async (c) => {
  const row = await consumeChallenge(c, c.body.challengeId, ['operator-login']);
  let verified;
  try {
    verified = await verifySignIn(c, row, { owner: 'operator', legacy: false });
  } catch (err) {
    if (!(err instanceof WebAuthnError)) throw err;
    await audit(c, 'operator_login_rejected', err.message, { role: null, familyId: null });
    throw new HttpError(401, 'passkey_rejected');
  }
  const session = await newSession(c, 'operator', c.config.parentSessionMs);
  await c.db.batch([
    crossFamily(c.db, 'operator').stmt("UPDATE passkey SET sign_count = ?, last_used_at = ? WHERE id = ? AND owner = 'operator'", verified.signCount, c.now, verified.passkey.id),
    session.statement,
    auditStmt(c, 'operator_login', null, { role: 'operator', familyId: null }),
  ]);
  c.setCookies.push(session.setCookie);
  return { ok: true, ...newlySignedIn(c, session) };
});

route('POST', '/api/operator/recover', PUBLIC, (c) => recover(c, { kind: 'operator' }));

route('POST', '/api/operator/passkeys/begin', OPERATOR_OR_RECOVERY, async (c) => {
  const op = crossFamily(c.db, 'operator');
  const operator = await op.first('SELECT user_handle FROM operator WHERE id = 1');
  const ids = (await op.all("SELECT id FROM passkey WHERE owner = 'operator'")).map((r) => r.id);
  const { id, challenge } = await newChallengeRow(c, 'operator-register', { boundSession: c.session.tokenHash });
  return { challengeId: id, publicKey: registrationOptions({ config: c.config, challenge, userHandle: operator.user_handle, existingIds: ids, name: 'Operator' }) };
});

route('POST', '/api/operator/passkeys/finish', OPERATOR_OR_RECOVERY, async (c) => {
  const label = text(c.body.label ?? 'Passkey', 'label', 40);
  const row = await consumeChallenge(c, c.body.challengeId, ['operator-register'], c.session.tokenHash);
  const key = await newKey(c, row.challenge, 'operator_passkey_rejected');
  const op = crossFamily(c.db, 'operator');
  const insert = "INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at)";
  try {
    if (c.session.role === 'operator') {
      await c.db.batch([
        op.stmt(`${insert} VALUES (?, 'operator', NULL, 0, ?, ?, ?, ?, ?)`, key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now),
        auditStmt(c, 'operator_passkey_added', label),
      ]);
      return { ok: true };
    }
    // Finishing the operator's recovery, with the same rules as a parent's.
    const recoveryCode = newRecoveryCode();
    const stillValid = { sql: "EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND role = 'operator-recovery' AND expires_at > ?)", args: [c.session.tokenHash, c.now] };
    const session = await newSession(c, 'operator', c.config.parentSessionMs, { onlyIf: stillValid });
    const made = 'EXISTS (SELECT 1 FROM session WHERE token_hash = ?)';
    const [created] = await c.db.batch([
      session.statement,
      op.stmt(`${insert} SELECT ?, 'operator', NULL, 0, ?, ?, ?, ?, ? WHERE ${made}`, key.credentialId, label, key.alg, key.publicJwk, key.signCount, c.now, session.tokenHash),
      op.stmt(`UPDATE operator SET recovery_hash = ?, recovery_created_at = ? WHERE id = 1 AND ${made}`, await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now, session.tokenHash),
      op.stmt(`DELETE FROM session WHERE role IN ('operator', 'operator-recovery') AND token_hash <> ? AND ${made}`, session.tokenHash, session.tokenHash),
    ]);
    if (created.meta.changes !== 1) throw new HttpError(401, 'not_signed_in');
    await shared(c.db).run("DELETE FROM challenge WHERE purpose = 'operator-register'");
    await audit(c, 'operator_recovery_completed', label, { role: 'operator', familyId: null });
    c.setCookies.push(session.setCookie);
    return { ok: true, recoveryCode, ...newlySignedIn(c, session) };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (/constraint/i.test(String(err?.message))) throw new HttpError(400, 'passkey_rejected');
    throw err;
  }
});

// All the operator can see about families is how many there are.
route('GET', '/api/operator/overview', OPERATOR, async (c) => {
  const op = crossFamily(c.db, 'operator');
  return {
    families: (await op.first('SELECT COUNT(*) AS n FROM family')).n,
    signup: { deployment: c.config.signup, switchedOn: (await setting(c, 'signup_open')) === '1', open: await signupOpen(c), limits: SIGNUP_LIMITS },
    passkeys: await op.all("SELECT id, label, created_at AS createdAt, last_used_at AS lastUsedAt FROM passkey WHERE owner = 'operator' ORDER BY created_at"),
    recoveryCodeCreatedAt: (await op.first('SELECT recovery_created_at FROM operator WHERE id = 1')).recovery_created_at,
    ...await billingOverview(c),
  };
});

route('PUT', '/api/operator/signup', OPERATOR, async (c) => {
  if (typeof c.body.open !== 'boolean') throw new HttpError(400, 'invalid_request', { field: 'open' });
  await c.db.batch([
    shared(c.db).stmt("UPDATE setting SET value = ? WHERE key = 'signup_open'", c.body.open ? '1' : '0'),
    auditStmt(c, c.body.open ? 'signup_switched_on' : 'signup_switched_off'),
  ]);
  return { ok: true, open: await signupOpen(c) };
});

route('DELETE', '/api/operator/passkeys/:id', OPERATOR, async (c) => {
  const op = crossFamily(c.db, 'operator');
  const meta = await op.run("DELETE FROM passkey WHERE id = ? AND owner = 'operator' AND (SELECT COUNT(*) FROM passkey WHERE owner = 'operator') > 1", c.params.id);
  if (meta.changes !== 1) {
    const exists = await op.first("SELECT 1 AS x FROM passkey WHERE id = ? AND owner = 'operator'", c.params.id);
    throw exists ? new HttpError(409, 'last_passkey') : new HttpError(404, 'not_found');
  }
  await audit(c, 'operator_passkey_removed');
  return { ok: true };
});

route('POST', '/api/operator/recovery-code/rotate', OPERATOR, async (c) => {
  const op = crossFamily(c.db, 'operator');
  const recoveryCode = newRecoveryCode();
  await c.db.batch([
    op.stmt('UPDATE operator SET recovery_hash = ?, recovery_created_at = ? WHERE id = 1', await sha256Hex(normalizeRecoveryCode(recoveryCode)), c.now),
    shared(c.db).stmt("DELETE FROM challenge WHERE purpose = 'operator-register' AND bound_session <> ?", c.session.tokenHash),
    op.stmt("DELETE FROM session WHERE role = 'operator-recovery'"),
    auditStmt(c, 'operator_recovery_code_rotated'),
  ]);
  return { recoveryCode };
});

// -- the library (operator), each family's lessons, and the lesson itself --
registerLibrary({ route, OPERATOR });
registerLessons({ route, OPERATOR });
registerGames({ route, OPERATOR });
registerGamePreviews({ route, OPERATOR, PARENT });
registerLessonLibrary({ route, PARENT });
registerChildLessons({ route, PARENT, STUDENT });
registerChildGames({ route, PARENT });
registerChildGameSittings({ route, STUDENT });
registerWorksheetWork({ route, PARENT, STUDENT });
registerStories({ route, PARENT, STUDENT });
registerStoryMedia({ route, PARENT, STUDENT, OPERATOR });
registerLessonPrint({ route, PARENT, STUDENT, OPERATOR });
registerCurriculum({ route, PARENT });
registerParentIdle({ route, PARENT, OPERATOR });
registerRecord({ route, PARENT });
registerBilling({ route, PUBLIC, PARENT, OPERATOR });
registerHomeLink({ route, PUBLIC, PARENT, newChallengeRow, consumeChallenge, newKey, newSession, auditStmt, text });
registerLearning({ route, PARENT, STUDENT });
registerDataExport({ route, PARENT });
registerDataDelete({ route, PARENT, verifySignIn });

export async function assertCleanDeletionAuth(db) {
  const row = await shared(db).first('SELECT COUNT(*) AS n FROM deletion_auth');
  if (row && row.n > 0) throw new Error('deletion_auth is not empty on startup');
}

// request handling
const SAFE_METHODS = new Set(['GET', 'HEAD']);
const MAX_NOTICE_BYTES = 256 * 1024;

function respond(status, body, { cors = {}, setCookies = [], extra = {} } = {}) {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    vary: 'Origin',
    ...cors,
    ...extra,
  });
  for (const value of setCookies) headers.append('set-cookie', value);
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

export async function handle(request, env) {
  const { db, config } = env;
  const clock = env.now ?? Date.now;
  const now = clock();
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  const originAllowed = origin !== null && config.siteOrigins.includes(origin);
  // Only an exact allowed origin is ever granted credentialed cross-origin access.
  const cors = originAllowed
    ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-expose-headers': `${AS_HEADER}, content-disposition` }
    : {};
  const c = {
    request, env, db, config, now, clock, url, setCookies: [], params: {}, body: {}, session: null, device: null,
    // Supplied by the host from the connection itself. A request header is never consulted.
    address: typeof env.clientAddress === 'string' && env.clientAddress.length > 0 ? env.clientAddress.slice(0, 100) : 'unknown',
  };
  // Every reply to a signed-in child says which child it is for, so a page showing someone else
  // can tell that it is not theirs.
  const tag = () => (c.session?.role === 'student' ? { [AS_HEADER]: `${c.session.familyId}.${c.session.childId}` } : {});
  try {
    if (!url.pathname.startsWith('/api/')) throw new HttpError(404, 'not_found');
    // Over the home Wi-Fi link some routes do not exist at all (home-link.js).
    if (env.homeLink?.here && closedOnHomeLink(url.pathname)) throw new HttpError(404, 'not_found');
    if (origin !== null && !originAllowed) throw new HttpError(403, 'origin_not_allowed');
    if (request.method === 'OPTIONS') {
      return respond(204, null, {
        cors: { ...cors, 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': `content-type, ${FOR_HEADER}`, 'access-control-max-age': '600' },
      });
    }
    // A notice from another server carries a signature and no Origin. Its route takes no cookie, and
    // a browser, which always sends an Origin, does not get in this way.
    const signed = origin === null && routes.find((r) => r.signed && r.method === request.method && r.pattern.test(url.pathname));
    if (signed) {
      c.text = await readText(request, MAX_NOTICE_BYTES);
      return respond(200, await signed.handler(c));
    }
    // State-changing requests must come from a page on an allowed origin. Browsers always send
    // Origin on such requests, so its absence means the request did not come from our site.
    if (!SAFE_METHODS.has(request.method) && !originAllowed) throw new HttpError(403, 'origin_required');

    const candidates = routes.filter((r) => r.pattern.test(url.pathname));
    if (candidates.length === 0) throw new HttpError(404, 'not_found');
    const matched = candidates.find((r) => r.method === request.method);
    if (matched?.signed) throw new HttpError(403, 'signature_required');
    if (!matched) throw new HttpError(405, 'method_not_allowed');
    matched.pattern.exec(url.pathname).slice(1).forEach((value, i) => { c.params[matched.names[i]] = decodeURIComponent(value); });

    c.cookies = parseCookies(request);
    c.device = await resolveDevice(c);
    c.session = await resolveSession(c, url.pathname.startsWith('/api/operator/') ? OPERATOR_COOKIE : SESSION_COOKIE);
    if (matched.roles !== PUBLIC) {
      if (!c.session) throw new HttpError(401, 'not_signed_in');
      if (!matched.roles.includes(c.session.role)) throw new HttpError(403, 'forbidden');
    }
    // A request from a child's page that changes something says which child it was prepared for.
    // If that is not the child signed in now, it is refused here, before anything is written. What
    // the request says is only compared with what the server knows; it never selects whose data
    // is used (docs/FAMILY_TRACK.md, "Browser storage").
    if (matched.roles === STUDENT && !SAFE_METHODS.has(request.method)) {
      if (request.headers.get(FOR_HEADER) !== `${c.session.familyId}.${c.session.childId}`) throw new HttpError(409, 'wrong_child');
    }
    if (!SAFE_METHODS.has(request.method)) c.body = await readJson(request);
    const body = await matched.handler(c);
    if (body?.__raw) {
      return new Response(body.body, {
        status: body.status ?? 200,
        headers: new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...cors, ...body.headers, ...tag() }),
      });
    }
    return respond(200, body, { cors, setCookies: c.setCookies, extra: tag() });
  } catch (err) {
    if (err instanceof HttpError) return respond(err.status, { error: err.code, ...err.extra }, { cors, extra: tag() });
    env.log?.(`unexpected error on ${request.method} ${url.pathname}: ${err?.stack ?? err}`);
    return respond(500, { error: 'server_error' }, { cors });
  }
}
