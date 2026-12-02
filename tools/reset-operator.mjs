#!/usr/bin/env node
// Remove the operator account from this computer's installation, so that the next `npm start`
// prints a new one-time operator setup code. For an operator whose passkey and recovery code are
// both lost. It runs only here, on the local database, with the server stopped.
//
//   node tools/reset-operator.mjs [--data .local-data-v2]          says what it would do
//   node tools/reset-operator.mjs [--data .local-data-v2] --yes    does it
//
// What it removes: the operator's record, its passkeys, its recovery code, its sign-ins, its
// half-finished sign-in challenges, the used setup code, and the wrong-code counters for the
// operator page. What it leaves exactly as it was: every family, parent, child, computer, answer,
// record, lesson, approval, the lesson library and its history, the sign-up switch, and the log
// (one line is added to the log: `operator_reset`).
//
// Before changing anything it takes a checked backup, as an upgrade does. It refuses, changing
// nothing, if the server is running, if the database needs an upgrade, or if the backup fails.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LocalD1 } from './lib/sqlite-d1.mjs';
import { backupBefore, pendingMigrations, contentFingerprint } from './lib/backup.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function refuse(message) {
  console.error(`\nNot done: ${message}\n\nNothing was changed.\n`);
  process.exit(2);
}

// Every argument is checked before any folder is resolved, opened or locked (audit finding OR-I1):
// an argument this tool does not know, or a data folder given in a way it could misread, must
// never leave it working on the default installation instead of the one that was meant.
const USAGE = 'Use: node tools/reset-operator.mjs [--data <folder> | --data=<folder>] [--yes]';
let dataGiven = null;
let confirmed = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--yes') {
    if (confirmed) refuse(`--yes was given twice.\n${USAGE}`);
    confirmed = true;
  } else if (arg === '--data' || arg.startsWith('--data=')) {
    if (dataGiven !== null) refuse(`the data folder was given more than once.\n${USAGE}`);
    const value = arg === '--data' ? args[i += 1] : arg.slice('--data='.length);
    if (value === undefined || value === '' || value.startsWith('-')) refuse(`--data needs a folder.\n${USAGE}`);
    dataGiven = value;
  } else {
    refuse(`"${arg}" is not something this tool understands.\n${USAGE}`);
  }
}
const dataDir = path.resolve(ROOT, dataGiven ?? process.env.GEK_DATA_DIR ?? '.local-data-v2');

// The superseded build's data is never opened (the same rule as the server).
const oldData = path.join(ROOT, '.local-data');
const oldRoots = [oldData, ...(existsSync(oldData) ? [realpathSync(oldData)] : [])];
const insideOld = (dir) => oldRoots.some((old) => dir === old || dir.startsWith(`${old}${path.sep}`));
if (insideOld(dataDir) || (existsSync(dataDir) && insideOld(realpathSync(dataDir)))) refuse(`"${dataDir}" belongs to the superseded build, which this application never opens.`);

const dbFile = path.join(dataDir, 'gek.sqlite');
if (!existsSync(dbFile)) refuse(`there is no database at ${dbFile}.`);

// The server must be stopped: it holds this lease for as long as it runs, and the operating system
// releases it when the server ends, however it ends. This tool holds it while it works, so the
// server cannot start in the middle either.
const STOP_FIRST = 'the server is running on this data. Stop it first (Ctrl+C in its terminal), then run this again.';
let lease;
try {
  lease = new DatabaseSync(path.join(dataDir, 'server-lease.sqlite'));
  lease.exec('PRAGMA busy_timeout = 0; BEGIN EXCLUSIVE');
} catch (err) {
  refuse(err.errcode === 5 || err.errcode === 6 ? STOP_FIRST : `cannot take the installation lease: ${err.message}.`);
}
process.on('exit', () => { try { lease.close(); } catch { /* already closed */ } });
// A lock file left by a server that no longer exists is the server's to clear; one whose process
// is alive means a server is running.
const lockFile = path.join(dataDir, 'server.lock');
if (existsSync(lockFile)) {
  let holder = null;
  try { holder = JSON.parse(readFileSync(lockFile, 'utf8')).pid; } catch { /* unreadable: treated as held */ }
  const running = (pid) => { try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; } };
  if (!Number.isInteger(holder) || running(holder)) refuse(STOP_FIRST);
}

const db = new LocalD1(dbFile);
const sql = db.sqlite;
const one = (text, ...args) => sql.prepare(text).get(...args);

if (pendingMigrations(db, path.join(ROOT, 'api', 'migrations')).length > 0) refuse('this database has not been upgraded to this version yet. Run `npm start` once, stop it, then run this again.');
// An earlier version of the application running on other ports does not use the lease. Leaving
// write-ahead mode needs the database to itself, so SQLite refuses while anything else has it open.
sql.exec('PRAGMA busy_timeout = 400');
let alone = false;
try { alone = one('PRAGMA journal_mode = DELETE').journal_mode === 'delete'; } catch { /* busy: not alone */ } finally { try { sql.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000'); } catch { /* still busy */ } }
if (!alone) refuse('the database is open in another program. Stop every copy of this application and anything else that has the database open, then run this again.');

if (!one('SELECT 1 AS x FROM operator WHERE id = 1')) {
  console.log('\nThere is no operator on this installation, so there is nothing to remove.\nStart the server with `npm start`: it prints a one-time operator setup code.\n');
  process.exit(0);
}

// Everything this tool may touch. Any other table must come out identical, row for row.
const TOUCHED = ['operator', 'operator_setup_code', 'passkey', 'session', 'challenge', 'throttle', 'audit_event'];
const OPERATOR_ROWS = {
  operator: 'SELECT COUNT(*) AS n FROM operator',
  passkey: "SELECT COUNT(*) AS n FROM passkey WHERE owner = 'operator'",
  session: "SELECT COUNT(*) AS n FROM session WHERE role IN ('operator', 'operator-recovery')",
  challenge: "SELECT COUNT(*) AS n FROM challenge WHERE purpose LIKE 'operator-%'",
};
const found = Object.fromEntries(Object.entries(OPERATOR_ROWS).map(([k, q]) => [k, one(q).n]));
const kept = (table, where) => one(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`).n;
const others = () => ({
  passkey: kept('passkey', "owner <> 'operator'"),
  session: kept('session', "role NOT IN ('operator', 'operator-recovery')"),
  challenge: kept('challenge', "purpose NOT LIKE 'operator-%'"),
  throttle: kept('throttle', "key <> 'operator-setup' AND key NOT LIKE 'operator-setup#%' AND key NOT LIKE 'oprecover:%'"),
  audit_event: kept('audit_event', '1 = 1'),
});

console.log(`\nOperator found on ${dataDir}: ${found.passkey} passkey(s), ${found.session} sign-in(s).`);
if (!confirmed) {
  console.log('\nThis would remove the operator account, its passkeys, its recovery code and its sign-ins,\nafter taking a checked backup. Families, children, work, lessons and the library are not touched.\nThe next `npm start` would print a new one-time operator setup code.\n\nNothing was changed. To do it, run this again with --yes\n');
  process.exit(0);
}

const untouchedBefore = contentFingerprint(sql);
const othersBefore = others();
let backup;
try {
  backup = await backupBefore(db, dataDir, `operator-reset-${new Date().toISOString().replace(/[:.]/g, '-')}`);
} catch (err) {
  refuse(`the backup could not be made or did not match the database (${err.message}).`);
}

const fingerprintWithout = () => {
  // The same row-by-row fingerprint as the backup check, over the tables this tool never writes.
  const hashes = {};
  for (const table of Object.keys(untouchedBefore.tables)) {
    if (TOUCHED.includes(table)) continue;
    hashes[table] = JSON.stringify(sql.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all(), (k, v) => (typeof v === 'bigint' ? String(v) : v instanceof Uint8Array ? Buffer.from(v).toString('hex') : v));
  }
  return hashes;
};
const restBefore = fingerprintWithout();

sql.exec('BEGIN IMMEDIATE');
try {
  sql.exec(`
    DELETE FROM session   WHERE role IN ('operator', 'operator-recovery');
    DELETE FROM challenge WHERE purpose LIKE 'operator-%';
    DELETE FROM passkey   WHERE owner = 'operator';
    DELETE FROM operator;
    DELETE FROM operator_setup_code;
    DELETE FROM throttle  WHERE key = 'operator-setup' OR key LIKE 'operator-setup#%' OR key LIKE 'oprecover:%';
  `);
  sql.prepare("INSERT INTO audit_event (family_id, at, event, role, device_id, detail) VALUES (NULL, ?, 'operator_reset', NULL, NULL, 'local tool')").run(Date.now());

  // Checked before it is kept: the operator is gone, and nothing else moved.
  const left = Object.fromEntries(Object.entries(OPERATOR_ROWS).map(([k, q]) => [k, one(q).n]));
  if (Object.values(left).some((n) => n !== 0)) throw new Error('operator rows were left behind');
  const othersAfter = others();
  othersAfter.audit_event -= 1;
  if (JSON.stringify(othersAfter) !== JSON.stringify(othersBefore)) throw new Error('rows that do not belong to the operator would have changed');
  const restAfter = fingerprintWithout();
  for (const table of Object.keys(restBefore)) if (restAfter[table] !== restBefore[table]) throw new Error(`the table ${table} would have changed`);
  const broken = sql.prepare('PRAGMA foreign_key_check').all();
  if (broken.length > 0) throw new Error('a reference between tables would have been broken');
  sql.exec('COMMIT');
} catch (err) {
  try { sql.exec('ROLLBACK'); } catch { /* nothing open */ }
  refuse(`${err.message}. The checked backup is at ${backup.file}.`);
}
db.sqlite.close();

console.log(`\nDone. The operator account was removed.\n\n  Backup taken first: ${backup.file}\n\nNext:\n  1. npm start\n  2. Open the operator page it names and enter the one-time code it prints (valid for 15 minutes).\n  3. Save the new passkey, and write the new recovery code down somewhere safe.\n\nTo undo this instead, see docs/RESTORE.md ("Removing a lost operator").\n`);
