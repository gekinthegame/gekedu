#!/usr/bin/env node
// Local development server. Runs the public site and the private API as two separate origins on
// this computer only, mirroring the hosted arrangement (site on one origin, API on another).
//
//   node tools/dev-server.mjs [--site-port 8090] [--api-port 8787] [--data .local-data-v2]
//
// Settings may also come from the environment (SITE_PORT, API_PORT, GEK_DATA_DIR, OPERATOR_SETUP_CODE,
// SIGNUP, SCHOOL_TZ, PARENT_SESSION_SECONDS, PARENT_IDLE_SECONDS, STUDENT_SESSION_SECONDS, RECOVERY_SESSION_SECONDS).
// The home Wi-Fi link is off unless GEK_WIFI_HOST, GEK_WIFI_ADDRESS, GEK_WIFI_CERT and GEK_WIFI_KEY are given (docs/HOME_WIFI.md).
// Port 0 picks a free port. When ready, prints one line starting with "GEK_READY " and JSON.
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync, writeFileSync, realpathSync, readdirSync, openSync, closeSync, rmSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, assertCleanDeletionAuth } from '../api/src/app.js';
import { backfillStartDays } from '../api/src/learning.js';
import { checkZone, ZoneError } from '../api/src/record-days.js';
import { importLibraryDrafts } from '../api/src/library.js';
import { importLessonDrafts } from '../api/src/lessons.js';
import { importGameDrafts } from '../api/src/games.js';
import { validateConfig, ConfigError } from '../api/src/config.js';
import { endsIdle, idleEnded } from '../api/src/parent-idle.js';
import { assertSafePreFamilyUpgrade, reconcileDeletionManifest, createDeletionLedger } from './lib/deletion-manifest.mjs';
import { LocalD1 } from './lib/sqlite-d1.mjs';
import { migrate, keptText, upgradeFailureText } from './lib/migrate.mjs';
import { backupBefore, pendingMigrations } from './lib/backup.mjs';
import { loadAllowlist, checkPublishableFile } from './check-publishable.mjs';
import { wifiFromEnvironment, openWifiLink } from './lib/wifi-listener.mjs';
import { createAppGameServer } from './lib/game-server.mjs';
import { localClipStore, takeInInstalled } from './lib/story-media-local.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1'; // loopback only: nothing on the network can reach this server
const BOUND_SERVERS = [];
// How long each part of this start took, for the ready line: a test that times out can then say where the time went.
const startedAt = Date.now();
const steps = {};
let stepFrom = startedAt;
const step = (name) => { const now = Date.now(); steps[name] = now - stepFrom; stepFrom = now; };

function fail(message) {
  for (const s of BOUND_SERVERS) { try { s.close(); } catch { /* closing */ } }
  console.error(`\nCannot start: ${message}\n`);
  process.exit(2);
}

function option(name, envName, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1) {
    if (process.argv[i + 1] === undefined) fail(`--${name} needs a value`);
    return process.argv[i + 1];
  }
  return process.env[envName] ?? fallback;
}
function port(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 65535) fail(`${name} must be a port number from 0 to 65535 (got "${value}")`);
  return n;
}

const sitePortWanted = port(option('site-port', 'SITE_PORT', '8090'), 'site port');
const apiPortWanted = port(option('api-port', 'API_PORT', '8787'), 'API port');
const gamePortWanted = port(option('game-port', 'GAME_PORT', process.env.GEK_TEST_CONTROL ? '0' : '8191'), 'game port');
const dataDir = path.resolve(ROOT, option('data', 'GEK_DATA_DIR', '.local-data-v2'));
// The home Wi-Fi link: checked before anything is opened. A wrong setting changes nothing.
let wifi = null;
try { wifi = wifiFromEnvironment(process.env); } catch (err) { fail(`${err.message}\n\nNothing was changed.`); }

// The superseded build's data must never be opened or migrated by this application.
const oldData = path.join(ROOT, '.local-data');
const oldRoots = [oldData, ...(existsSync(oldData) ? [realpathSync(oldData)] : [])];
const insideOld = (dir) => oldRoots.some((old) => dir === old || dir.startsWith(`${old}${path.sep}`));
// Checked both as written and with symbolic links resolved, before anything is created.
const nearestExisting = (dir) => (existsSync(dir) ? realpathSync(dir) : path.join(nearestExisting(path.dirname(dir)), path.basename(dir)));
if (insideOld(dataDir) || insideOld(nearestExisting(dataDir))) {
  fail(`the data directory "${dataDir}" belongs to the superseded build. This application uses .local-data-v2/ and never opens the old data.`);
}
mkdirSync(dataDir, { recursive: true, mode: 0o700 });

// one server per installation (audit finding F1-I3)
// Everything below that can refuse to start does so BEFORE the database is opened, backed up, or
// migrated, in this order:
//   1. the lock: another copy of this version is already running on this data;
//   2. the two ports: something (for instance the previous version, still running) is using them;
//   3. the database is open in another program (checked just before a migration, further down).
// A start that is refused changes nothing.
const lockFile = path.join(dataDir, 'server.lock');
let lockHeld = false;
let lease;
process.on('exit', () => {
  if (lockHeld) { try { rmSync(lockFile); } catch { /* already gone */ } }
  if (lease) lease.close();
});
// Ctrl+C at any point, including during start-up, ends through the 'exit' step above.
let shutdown = () => process.exit(0);
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
const running = (pid) => { try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; } };
function takeLock() {
  for (let tries = 0; tries < 2; tries += 1) {
    try {
      const fd = openSync(lockFile, 'wx', 0o600);
      writeFileSync(fd, JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
      closeSync(fd);
      lockHeld = true;
      return;
    } catch (err) {
      if (err.code !== 'EEXIST') fail(`cannot write ${lockFile}: ${err.message}`);
    }
    let holder = null;
    try { holder = JSON.parse(readFileSync(lockFile, 'utf8')).pid; } catch { /* unreadable: treated as held */ }
    if (Number.isInteger(holder) && !running(holder)) { try { rmSync(lockFile); } catch { /* someone else removed it */ } continue; }
    fail(`this application is already running on this data${Number.isInteger(holder) ? ` (process ${holder})` : ''}. Stop it first (Ctrl+C in its terminal), then start again.
`
      + `Nothing was changed. If you are sure it is not running, delete the file ${lockFile} and start again.`);
  }
  fail(`cannot take ${lockFile}. Nothing was changed.`);
}
// Hold a kernel-managed SQLite lock for the process lifetime, separately from the family database.
// Without it, two starts can both read a dead PID and one can unlink the other's replacement lock.
// This file must remain in place, even after a crash; the OS releases the lock when its owner dies.
try {
  lease = new DatabaseSync(path.join(dataDir, 'server-lease.sqlite'));
  lease.exec('PRAGMA busy_timeout = 0; BEGIN EXCLUSIVE');
} catch (err) {
  if (err.errcode === 5 || err.errcode === 6) fail('this application is already running on this data. Stop it first. Nothing was changed.');
  fail(`cannot take the installation lease: ${err.message}. Nothing was changed.`);
}
takeLock();

const listen = (server, wanted, host) => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(wanted, host, () => resolve(server.address().port));
});
const listenOrFail = (server, wanted, name, host = HOST) => listen(server, wanted, host).then((p) => { BOUND_SERVERS.push(server); return p; }).catch((err) => fail(
  err.code === 'EADDRINUSE'
    ? `${name} port ${wanted} is already in use. If this application is already running (an earlier version included), stop it first (Ctrl+C in its terminal). Nothing was changed.`
    : err.message,
));
// All three ports are reserved now; the servers answer "starting" until everything below is ready.
const starting = (req, res) => { res.writeHead(503, { 'content-type': 'text/plain', 'retry-after': '1' }); res.end('starting'); };
let siteHandler = starting;
let apiHandler = starting;
let gameHandler = starting;
const siteServer = http.createServer((req, res) => siteHandler(req, res));
const apiServer = http.createServer((req, res) => apiHandler(req, res));
const gameServer = http.createServer((req, res) => gameHandler(req, res));
const sitePort = await listenOrFail(siteServer, sitePortWanted, 'site');
const apiPort = await listenOrFail(apiServer, apiPortWanted, 'API');
const gamePort = await listenOrFail(gameServer, gamePortWanted, 'game');
const siteOrigin = `http://localhost:${sitePort}`;
const apiOrigin = `http://localhost:${apiPort}`;
const gameOrigin = `http://127.0.0.1:${gamePort}`;
// The home Wi-Fi link, if it is on: one more listener in this same process, on the home network's address only.
const link = wifi && await openWifiLink(wifi, listenOrFail);

// Settings are checked before the database is opened: a wrong setting changes nothing either.
let config;
let wifiConfig = null;
try {
  const settings = {
    SCHOOL_TZ: process.env.SCHOOL_TZ,
    PARENT_SESSION_SECONDS: process.env.PARENT_SESSION_SECONDS,
    PARENT_IDLE_SECONDS: process.env.PARENT_IDLE_SECONDS,
    STUDENT_SESSION_SECONDS: process.env.STUDENT_SESSION_SECONDS,
    RECOVERY_SESSION_SECONDS: process.env.RECOVERY_SESSION_SECONDS,
    BILLING: process.env.BILLING,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_PRICE: process.env.STRIPE_PRICE,
    // The public half of the key that story recordings are signed with. Without it no new recording is taken in.
    STORY_PACK_KEY: process.env.STORY_PACK_KEY,
    // Phase 2a's lesson has no theme yet, so the local server allows test packs unless told not to.
    ALLOW_TEST_PACKS: process.argv.includes('--no-test-packs') ? '0' : (process.env.ALLOW_TEST_PACKS ?? '1'),
  };
  // This computer's own server allows sign-up; the operator's switch still has to be turned on.
  config = validateConfig({ ...settings, SITE_ORIGINS: siteOrigin, SIGNUP: process.env.SIGNUP ?? 'allowed' });
  // The home link has settings of its own. Payments and the home link are not offered together.
  if (link && config.billing) throw new ConfigError(['the home Wi-Fi link cannot be on while payments are on (BILLING)']);
  if (link) wifiConfig = validateConfig(link.settings(settings));
} catch (err) {
  fail(err instanceof ConfigError ? err.message : String(err));
}

step('listenMs');
const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
/**
 * True if no other program has this database open. Leaving write-ahead mode needs the database to
 * itself, so SQLite refuses while any other connection is open; the mode is put back at once.
 * This also catches a copy of this application that does not use the lock above (an earlier
 * version) running on other ports.
 */
function databaseIsOursAlone() {
  db.sqlite.exec('PRAGMA busy_timeout = 400');
  try {
    return db.sqlite.prepare('PRAGMA journal_mode = DELETE').get().journal_mode === 'delete';
  } catch {
    return false;
  } finally {
    db.sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000');
  }
}
const migrationDir = path.join(ROOT, 'api', 'migrations');
// Another time zone than the one noted is refused before anything is backed up or changed.
try {
  if (db.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'record_zone'").get() && await checkZone(db, config.schoolTz) === null) {
    // The zone is stored with the table itself, so this is no database this application made. Any zone noted now could move work to another day.
    throw new ZoneError('the time zone of the learning records is missing from the database. Put a backup back (docs/RESTORE.md).');
  }
} catch (err) {
  fail(err instanceof ZoneError ? `${err.message} Nothing was changed.` : String(err));
}
let migration;
let backupTaken = null;
let reconciledLedger = null;
const backupText = (kept) => (backupTaken ? `A checked backup${kept.length ? ' from before all of them' : ''} is at ${backupTaken.file}. ` : '');
try {
  // A database that already holds data is backed up, and the backup checked, before any migration
  // changes it (docs/FAMILY_TRACK.md, "Operator and upgrade"). A fresh database has nothing to keep.
  const pending = pendingMigrations(db, migrationDir);
  const hasData = pending.length > 0 && Boolean(db.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_migration'").get());
  if (hasData && !databaseIsOursAlone()) {
    throw new Error('the database is open in another program, and it has to be changed for this version. Stop every other copy of this application (Ctrl+C in its terminal) and anything else that has the database open, then start again.');
  }
  if (hasData && pending.includes('0006_families.sql')) assertSafePreFamilyUpgrade(dataDir);
  if (hasData) backupTaken = await backupBefore(db, dataDir, pending[0]);
  // GEK_TEST_FAIL_MIGRATION (tests only) makes the named migration fail partway, to prove the
  // database is left as it was.
  migration = migrate(db, migrationDir, {
    failAfter: process.env.GEK_TEST_FAIL_MIGRATION,
    // From the moment the learning record exists, its days are those of this zone, whatever happens later in this start.
    alongside: { '0013_learning_record.sql': () => db.sqlite.prepare('INSERT INTO record_zone (id, zone) VALUES (1, ?)').run(config.schoolTz) },
  });
} catch (err) {
  fail(`${err.message}\n\n${upgradeFailureText(err)} ${backupText(err.completed ?? [])}See docs/RESTORE.md.`);
}
// The deletion record is checked after the upgrade. A refusal here is no failed upgrade step: starting
// again is refused the same way until the cause is dealt with, and what was changed is said as it is.
try {
  await assertCleanDeletionAuth(db);
  reconciledLedger = await reconcileDeletionManifest(dataDir, db);
} catch (err) {
  const kept = migration.applied;
  const parts = [];
  if (kept.length) parts.push(keptText(kept));
  if (err.manifestPromoted > 0) {
    parts.push(`The deletion record file was changed: ${err.manifestPromoted === 1 ? 'one deletion that had been started was' : `${err.manifestPromoted} deletions that had been started were`} marked as finished.`);
  }
  if (parts.length === 0) parts.push('Nothing was changed.');
  parts.push('The check of the deletion record then refused to start the server. Starting again will be refused the same way until this is dealt with.');
  fail(`${err.message}\n\n${parts.join(' ')} ${backupText(kept)}See docs/RESTORE.md.`);
}

step('migrateMs');
// The operator is created with a one-time code shown in this terminal. While there is no operator, a
// new code is made each time the server starts. It is valid for 15 minutes, works once, and only
// its hash is stored. (Tests may fix it with OPERATOR_SETUP_CODE.)
const operatorExists = Boolean(db.sqlite.prepare('SELECT 1 FROM operator WHERE id = 1').get());
let operatorSetupCode = null;
if (!operatorExists) {
  operatorSetupCode = process.env.OPERATOR_SETUP_CODE ?? randomBytes(15).toString('base64url');
  db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL) ON CONFLICT (id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, used_at = NULL')
    .run(createHash('sha256').update(operatorSetupCode).digest('hex'), Date.now() + 15 * 60 * 1000);
}

const allowlist = loadAllowlist(ROOT);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};

// A request whose Host header is not this server's own name is refused (DNS-rebinding defence).
const hostOk = (req, p) => [`localhost:${p}`, `127.0.0.1:${p}`].includes(req.headers.host);

const pendingDraftPasses = new Map();
const sweepPendingPasses = (nowMs) => {
  for (const [k, v] of pendingDraftPasses) {
    if (v.expiresAt <= nowMs) pendingDraftPasses.delete(k);
  }
};
const claimDraftPass = ({ ticket, sessionTokenHash, gameId, gameVersion, manifestSha256, now = Date.now() }) => {
  sweepPendingPasses(now);
  if (typeof ticket !== 'string' || !pendingDraftPasses.has(ticket)) return null;
  const entry = pendingDraftPasses.get(ticket);
  pendingDraftPasses.delete(ticket);
  if (entry.expiresAt <= now || entry.sessionTokenHash !== sessionTokenHash || entry.gameId !== gameId
    || entry.gameVersion !== gameVersion || entry.manifestSha256 !== manifestSha256) return null;
  return { passHash: entry.passHash };
};
const readCookie = (req, name) => {
  const raw = req.headers.cookie ?? '';
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq !== -1 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
};
const resolveOperatorCookie = (req, nowMs) => {
  const token = readCookie(req, 'gek_o');
  if (!token) return null;
  const tokenHash = createHash('sha256').update(token, 'utf8').digest('hex');
  const sess = db.sqlite.prepare(
    "SELECT rowid, token_hash, public_id, role, created_at, expires_at, COALESCE(active_at, created_at) AS active_at FROM session WHERE token_hash = ? AND role = 'operator'",
  ).get(tokenHash);
  if (!sess || sess.expires_at <= nowMs || (endsIdle(sess.role) && idleEnded({ now: nowMs, config }, sess.active_at))) return null;
  const newer = db.sqlite.prepare(
    "SELECT 1 FROM session WHERE role = 'operator' AND token_hash <> ? AND (created_at > ? OR (created_at = ? AND rowid > ?))",
  ).get(sess.token_hash, sess.created_at, sess.created_at, sess.rowid);
  return newer ? null : sess;
};
const resolveStudentCookie = (req, nowMs) => {
  const token = readCookie(req, 'gek_s');
  const devToken = readCookie(req, 'gek_d');
  if (!token || !devToken) return null;
  const tokenHash = createHash('sha256').update(token, 'utf8').digest('hex');
  const devHash = createHash('sha256').update(devToken, 'utf8').digest('hex');
  const sess = db.sqlite.prepare(
    `SELECT s.token_hash, s.public_id, s.family_id, s.child_id, s.device_id, s.expires_at
       FROM session s
       JOIN device d ON d.id = s.device_id AND d.family_id = s.family_id AND d.revoked_at IS NULL
      WHERE s.token_hash = ? AND s.role = 'student' AND s.expires_at > ? AND d.token_hash = ?`,
  ).get(tokenHash, nowMs, devHash);
  return sess ?? null;
};
const UUID_PARAM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESUME_PASS_MS = 30 * 60_000;
const entryForManifest = (manifestText) => {
  try { return JSON.parse(manifestText).entry || 'index.html'; } catch { return 'index.html'; }
};
const resolvePlayFrameSrc = (req, reqUrl, nowMs) => {
  const bParam = reqUrl.searchParams.get('b');
  if (reqUrl.searchParams.get('role') === 'student') {
    const student = resolveStudentCookie(req, nowMs);
    const sittingId = reqUrl.searchParams.get('sitting') || reqUrl.searchParams.get('sittingId');
    if (!student || !sittingId || !UUID_PARAM_RE.test(sittingId)) return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
    const row = db.sqlite.prepare(
      `SELECT s.id, s.family_id, s.child_id, s.game_id, s.game_version, s.manifest_sha256,
              s.theme_id, s.theme_version, s.entry, g.state AS game_state, g.manifest
         FROM child_game_sitting s
         JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version AND g.manifest_sha256 = s.manifest_sha256
        WHERE s.id = ? AND s.family_id = ? AND s.child_id = ?
          AND s.finished = 0 AND s.ended_at IS NULL
          AND g.state IN ('released', 'withdrawn')`,
    ).get(sittingId, student.family_id, student.child_id);
    if (!row) return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
    const entry = row.entry || entryForManifest(row.manifest);
    if (row.game_state === 'released') {
      return { frameSrc: `${gameOrigin}/b/${row.game_id}/${row.game_version}/${entry}`, draftMeta: null, resumeMeta: null };
    }
    if (req.method !== 'GET') {
      return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
    }
    const pass = randomBytes(32).toString('base64url');
    const passHash = createHash('sha256').update(pass, 'utf8').digest('hex');
    const expiresAt = Math.min(nowMs + RESUME_PASS_MS, student.expires_at);
    db.sqlite.prepare(
      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)
        WHERE sitting_id = ? AND session_token_hash = ? AND revoked_at IS NULL`,
    ).run(nowMs, row.id, student.token_hash);
    db.sqlite.prepare(
      `INSERT INTO child_game_resume_pass
         (pass_hash, family_id, child_id, sitting_id, session_token_hash, game_id, game_version,
          manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    ).run(
      passHash, row.family_id, row.child_id, row.id, student.token_hash, row.game_id, row.game_version,
      row.manifest_sha256, row.theme_id, row.theme_version, nowMs, expiresAt,
    );
    return { frameSrc: `${gameOrigin}/resume/${pass}/${entry}`, draftMeta: null, resumeMeta: { pass } };
  }
  if (reqUrl.searchParams.get('draft') === '1') {
    const op = resolveOperatorCookie(req, nowMs);
    if (!op) return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
    let game = null;
    const sittingId = reqUrl.searchParams.get('sittingId');
    if (sittingId) {
      game = db.sqlite.prepare(
        "SELECT s.game_id, s.game_version, s.manifest_sha256, g.manifest FROM game_preview_sitting s JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version AND g.manifest_sha256 = s.manifest_sha256 WHERE s.id = ? AND s.actor_role = 'operator' AND s.actor_id = ? AND s.ended_at IS NULL",
      ).get(sittingId, op.public_id);
    } else {
      let gId = reqUrl.searchParams.get('gameId') ?? '';
      let gVer = Number(reqUrl.searchParams.get('gameVersion') ?? 1);
      if (bParam && /^[a-z0-9][a-z0-9-]{0,39}\.[0-9]{1,6}$/.test(bParam)) {
        const [idPart, verPart] = bParam.split('.');
        gId = idPart; gVer = Number(verPart);
      }
      if (gId && Number.isInteger(gVer) && gVer >= 1) {
        game = db.sqlite.prepare("SELECT game_id, version AS game_version, manifest_sha256, manifest FROM library_game WHERE game_id = ? AND version = ? AND state <> 'withdrawn'").get(gId, gVer);
      }
    }
    if (!game) return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
    const entry = entryForManifest(game.manifest);
    const pass = randomBytes(32).toString('base64url');
    const passHash = createHash('sha256').update(pass, 'utf8').digest('hex');
    const ticket = randomBytes(24).toString('base64url');
    sweepPendingPasses(nowMs);
    pendingDraftPasses.set(ticket, {
      passHash, sessionTokenHash: op.token_hash, gameId: game.game_id, gameVersion: game.game_version,
      manifestSha256: game.manifest_sha256, expiresAt: nowMs + 60_000,
    });
    return { frameSrc: `${gameOrigin}/draft/${pass}/${entry}`, draftMeta: { ticket, pass }, resumeMeta: null };
  }
  if (bParam && /^[a-z0-9][a-z0-9-]{0,39}\.[0-9]{1,6}$/.test(bParam)) {
    const [bId, bVer] = bParam.split('.');
    const row = db.sqlite.prepare("SELECT manifest FROM library_game WHERE game_id = ? AND version = ? AND state = 'released'").get(bId, Number(bVer));
    const entry = row ? entryForManifest(row.manifest) : 'index.html';
    return { frameSrc: `${gameOrigin}/b/${bId}/${bVer}/${entry}`, draftMeta: null, resumeMeta: null };
  }
  return { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
};

// site (public, static)
const siteFor = ({ allowed, origin, api, game }) => async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (!allowed(req)) return send(421, 'text/plain', 'wrong host');
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'method not allowed');
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, origin).pathname); } catch { return send(400, 'text/plain', 'bad request'); }
  if (pathname === '/') pathname = '/index.html';
  // The one difference from the published files: the API and game server addresses are this computer's, not the hosted ones.
  // Over the home Wi-Fi link there is no game address: the game server is on this computer alone.
  if (pathname === '/config.js') return send(200, TYPES['.js'], `export const API_ORIGIN = ${JSON.stringify(api)};\nexport const GAME_ORIGIN = ${JSON.stringify(game)};\n`);
  // Serve a file only if it passes the publish check's hard rules right now: no symbolic links or
  // hidden folders anywhere in the path, allowed type and size, no secret (including this
  // computer's setup code) in its text. Checked on every request, so a file that becomes unsafe
  // during development stops being served. The student's name is deliberately not part of this:
  // names collide with ordinary code ("Max" / max-width), and the publish check handles them as a
  // question for a person instead.
  try {
    const verdict = checkPublishableFile(ROOT, pathname, allowlist, { secrets: operatorSetupCode ? [operatorSetupCode] : [] });
    if (!verdict.ok) return send(404, 'text/plain', 'not found');
    if (pathname === '/play.html') {
      const reqUrl = new URL(req.url, origin);
      const { frameSrc, draftMeta, resumeMeta } = game ? resolvePlayFrameSrc(req, reqUrl, testControl.now()) : { frameSrc: "'none'", draftMeta: null, resumeMeta: null };
      res.writeHead(200, {
        'content-type': TYPES['.html'],
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
        'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self' ${api}; frame-src ${frameSrc}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'`,
      });
      if (req.method === 'HEAD') return res.end();
      let html = readFileSync(verdict.full, 'utf8');
      if (draftMeta) {
        const metaTags = `<meta name="gek-draft-ticket" content="${draftMeta.ticket}"><meta name="gek-draft-pass" content="${draftMeta.pass}">`;
        html = html.replace('</head>', () => `${metaTags}</head>`);
      }
      if (resumeMeta) {
        const metaTags = `<meta name="gek-resume-pass" content="${resumeMeta.pass}">`;
        html = html.replace('</head>', () => `${metaTags}</head>`);
      }
      return res.end(html);
    }
    return send(200, TYPES[path.extname(verdict.full).toLowerCase()] ?? 'application/octet-stream', readFileSync(verdict.full));
  } catch {
    return send(404, 'text/plain', 'not found');
  }
};

// lesson files
// Files in content/packs/ are brought into the LIBRARY as drafts each time the server starts. The
// library belongs to no family. The operator previews a draft and releases that exact version;
// each parent then approves it for their own children. A released version is never replaced by a
// changed file (docs/FAMILY_TRACK_F2.md).
// (Tests only, never `npm start`: GEK_TEST_PACK_DIR names another folder of lesson files.)
const packDir = (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_PACK_DIR) || path.join(ROOT, 'content', 'packs');
const packFiles = existsSync(packDir)
  ? readdirSync(packDir).filter((f) => f.endsWith('.json')).sort().map((name) => ({ name, text: readFileSync(path.join(packDir, name), 'utf8') }))
  : [];
const packImportProblems = await importLibraryDrafts(db, packFiles, Date.now());
for (const problem of packImportProblems) console.error(`Lesson file not imported: ${problem}`);
step('packsMs');
// Lesson folders in the new format (docs/LESSON_FORMAT.md section 11) are checked here, by the
// lesson checker, each time the server starts; the ones it accepts become library drafts. Only the
// operator can release one, and nothing of them reaches a child.
// A lesson's theme pin is held to the theme kit in assets/themes.
// (Tests only, never `npm start`: GEK_TEST_LESSON_DIR names another folder of lesson folders, and
// GEK_TEST_THEME_DIR a folder of TEST theme kits.)
const themeKits = (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_THEME_DIR) || null;
const lessonDir = (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_LESSON_DIR) || path.join(ROOT, 'content', 'lessons');
// The lesson checker is an addition: if it or the standards list cannot be loaded, the server still
// starts for families, the operator is told, and no lesson can be released.
let lessonChecker = null;
let lessonImportProblems;
try {
  const { checkedLessonFolders, CHECKED_BY } = await import('./lib/lesson-folders.mjs');
  lessonImportProblems = await importLessonDrafts(db, config, checkedLessonFolders(lessonDir, themeKits ? { kits: themeKits } : {}), Date.now());
  lessonChecker = CHECKED_BY;
} catch (err) {
  lessonImportProblems = [`the lesson checker could not be run, so no lesson folder was read and none can be released: ${err.message}`];
}
step('lessonsMs');
// Story recordings (Lesson Format 2) are kept beside the database, in story-media/. The packs an
// install step has listed in its inventory are taken in here as drafts, after the lessons they
// were recorded for. Nothing is released by this, and this server writes nothing in that folder.
// A problem stops one file, never the start: the operator is told, and the story shows its captions.
const storyMedia = localClipStore(dataDir);
let storyPackImportProblems;
try {
  storyPackImportProblems = await takeInInstalled(db, config, dataDir, Date.now());
} catch (err) {
  storyPackImportProblems = [{ file: 'story-media', problem: `the recordings could not be read, so none was taken in: ${err.message}` }];
}
for (const { file, problem } of storyPackImportProblems) console.error(`Story recording not taken in: ${file}: ${problem}`);
step('storyPacksMs');
// Game folders (docs/LESSON_FORMAT_L5.md section 3) are checked and stored in the same way. Nothing
// of them is served yet, and no child can reach one. They too are an addition: without the bundle
// checker the server starts and no game can be released.
// (Tests only, never `npm start`: GEK_TEST_GAME_DIR names another folder of game folders.)
const gameDir = (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_GAME_DIR) || path.join(ROOT, 'content', 'games');
let gameChecker = null;
let gameImportProblems;
try {
  const { checkedGameFolders, GAMES_CHECKED_BY } = await import('./lib/game-folders.mjs');
  gameImportProblems = await importGameDrafts(db, checkedGameFolders(gameDir), Date.now());
  gameChecker = GAMES_CHECKED_BY;
} catch (err) {
  gameImportProblems = [`the game folders could not be read, so none can be released: ${err.message}`];
}
for (const problem of gameImportProblems) console.error(`Game folder not imported: ${problem}`);
step('gamesMs');
// The marking rules for a child's worksheet answers are the lesson checker's own. They too are an
// addition: without them the server starts, children can read their worksheets, and no answer is taken.
let lessonMarking = null;
let lessonDealing = null;
try {
  // (Tests only, never `npm start`: GEK_TEST_NO_MARKING starts the server as if the rules could not be loaded.)
  if (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_NO_MARKING) throw new Error('left out for a test');
  lessonMarking = { TYPES: (await import('./lesson/marking.mjs')).TYPES };
  const draws = await import('./lesson/draws.mjs');
  lessonDealing = { dealSitting: draws.dealSitting, itemsOf: draws.itemsOf, sittingsOf: draws.sittingsOf };
} catch (err) {
  console.error(`The marking rules could not be loaded, so children can read worksheets but not answer on them: ${err.message}`);
}
for (const problem of lessonImportProblems) console.error(`Lesson folder not imported: ${problem}`);
// Tests only (never `npm start`): the imported lessons are released at once, so a test that is not
// about the library does not have to set up an operator first.
if (process.env.GEK_TEST_CONTROL && process.env.GEK_TEST_SEED_PACKS !== '0') {
  db.sqlite.prepare("UPDATE library_pack SET state = 'released', released_at = ? WHERE state = 'draft'").run(Date.now());
}

// test controls
// Only when GEK_TEST_CONTROL names a file (the automated tests do; `npm start` never does). The file
// may hold {"clockOffsetMs": n, "failSql": "text", "failTimes": n}: the clock offset lets a test
// reach "the next school day", and failSql makes the next statements containing that text fail, to
// prove a failed write leaves nothing half-saved.
const controlFile = process.env.GEK_TEST_CONTROL;
const readControl = () => {
  if (!controlFile || !existsSync(controlFile)) return {};
  // A test may be half-way through writing the file; that read counts as no controls, and says so.
  try { return JSON.parse(readFileSync(controlFile, 'utf8')); } catch (err) { console.error(`test controls not read: ${err.message}`); return {}; }
};
const testControl = { now: () => Date.now() + (Number(readControl().clockOffsetMs) || 0) };
if (controlFile) {
  db.beforeExecute = (sql) => {
    const control = readControl();
    if (!control.failSql || !(control.failTimes > 0) || !sql.includes(control.failSql)) return;
    writeFileSync(controlFile, JSON.stringify({ ...control, failTimes: control.failTimes - 1 }));
    throw new Error(`forced test failure on: ${control.failSql}`);
  };
}

// (Tests only, never `npm start`: GEK_TEST_STRIPE is the port of a stand-in for Stripe on this
// computer. Every request for Stripe then goes there, and none leaves this computer.)
const standInPort = controlFile && process.env.GEK_TEST_STRIPE ? port(process.env.GEK_TEST_STRIPE, 'GEK_TEST_STRIPE') : null;
const stripeFetch = standInPort === null ? undefined : (url, request) => fetch(Object.assign(new URL(url), { protocol: 'http:', host: `${HOST}:${standInPort}` }), request);

// API (private)
const apiFor = ({ allowed, origin, settings, testAddress, homeLink, localHome }) => async (req, res) => {
  try {
    if (!allowed(req)) { res.writeHead(421).end('wrong host'); return; }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1024 * 1024) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const request = new Request(new URL(req.url, origin), { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined });
    // Who is calling, for the sign-up and recovery limits: the address of the connection itself.
    // Headers such as X-Forwarded-For are never read. Under test control only, a test may name an
    // address so that it can act as several different callers.
    const clientAddress = (testAddress && controlFile && req.headers['x-test-address']) || req.socket.remoteAddress || 'unknown';
    const response = await handle(request, {
      db, config: settings, clientAddress, now: testControl.now, packImportProblems, lessonImportProblems, lessonChecker, storyMedia, storyPackImportProblems, gameImportProblems, gameChecker, lessonMarking, lessonDealing, claimDraftPass, themeFiles: (id, ver) => gameApp.themeFiles(id, ver), stripeFetch, deletionLedger: createDeletionLedger(dataDir, { expectedManifestId: reconciledLedger?.manifestId ?? null }), localHome, homeLink, log: (m) => console.error(m),
    });
    const out = {};
    response.headers.forEach((value, name) => { if (name !== 'set-cookie') out[name] = value; });
    const cookies = response.headers.getSetCookie();
    if (cookies.length) out['set-cookie'] = cookies;
    res.writeHead(response.status, out);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
};

const gameApp = createAppGameServer({
  db,
  config,
  siteOrigin,
  now: testControl.now,
  themesDir: themeKits || path.join(ROOT, 'assets', 'themes'),
});
gameApp.setOrigin(gameOrigin);

// Unfinished sessions from before the open-check change get their start day (docs/PHASE_2B.md, slice 0).
await backfillStartDays(db, config.schoolTz);

// Everything is ready: the three servers start answering.
siteHandler = siteFor({ allowed: (req) => hostOk(req, sitePort), origin: siteOrigin, api: apiOrigin, game: gameOrigin });
apiHandler = apiFor({ allowed: (req) => hostOk(req, apiPort), origin: apiOrigin, settings: config, testAddress: true, localHome: true, homeLink: link?.onComputer });
gameHandler = gameApp.handleRequest;
// Over the link the door has already been passed, and the page is told that site and API are one origin.
// The game server stays on this computer alone, so over the link no game is offered.
link?.serve(
  siteFor({ allowed: () => true, origin: link.origin, api: link.origin, game: null }),
  apiFor({ allowed: () => true, origin: link.origin, settings: wifiConfig, testAddress: false, localHome: false, homeLink: link.overLink }),
);

step('restMs');
// Nothing about any family is printed here. The step times are of this start only.
console.log(`GEK_READY ${JSON.stringify({ siteOrigin, apiOrigin, gameOrigin, ...(link ? { wifiOrigin: link.origin } : {}), dataDir, operatorSetUp: operatorExists, migrationsApplied: migration.applied, backup: backupTaken ? { file: backupTaken.file, kept: backupTaken.kept } : null, startMs: Date.now() - startedAt, steps })}`);
console.log(`\nGEK Education (local development)\n  Site: ${siteOrigin}\n  API:  ${apiOrigin}\n  Game: ${gameOrigin}\n  Data: ${dataDir}`);
if (link) console.log(`  Home Wi-Fi link (this home network only): ${link.origin}`);
if (backupTaken) console.log(`  Backup taken before the upgrade: ${backupTaken.file}`);
if (migration.applied.includes('0006_families.sql') && backupTaken) console.log('\n  This installation was upgraded to support several families. Everyone signs in again once.');
if (migration.applied.includes('0013_learning_record.sql') && backupTaken) console.log('\n  A parent can now keep and print a learning record. Nothing a family has was changed.');
if (migration.applied.includes('0011_session_active.sql') && backupTaken) console.log('\n  A parent is now signed out after a time without use. Nothing a family has was changed.');
if (migration.applied.includes('0010_worksheet_work.sql') && backupTaken) console.log('\n  A child can now answer a worksheet on the screen, and the answers are kept. Nothing a family has was changed.');
if (migration.applied.includes('0009_child_lessons.sql') && backupTaken) console.log('\n  A parent can now give a lesson in the new format to a child. Nothing a family has was changed.');
if (migration.applied.includes('0008_lessons.sql') && backupTaken) console.log('\n  This installation can now hold lessons in the new format. Nothing a family has was changed.');
if (migration.applied.includes('0007_library.sql') && backupTaken) console.log('\n  This installation now has a lesson library. Lessons each child already had are kept; new lesson files are\n  drafts for the operator to release (open the operator page), and each parent approves them child by child.');
if (!operatorExists) console.log(`\n  Operator setup: open ${siteOrigin}/#/operator and enter this one-time code (valid for 15 minutes):\n\n      ${operatorSetupCode}\n`);
console.log('  Press Ctrl+C to stop.\n');

shutdown = () => { siteServer.close(); apiServer.close(); gameServer.close(); link?.server.close(); db.close(); process.exit(0); };
