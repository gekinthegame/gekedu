// tools/reset-operator.mjs: removing a lost operator from a local installation. Synthetic data only.
// The tool is run as a separate process against a real server's data directory, as the parent
// would run it; the server is then started again and used over HTTP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runServer, ROOT, OPERATOR_CODE } from '../helpers/server.mjs';
import { Browser, setupOperator, operatorLogin, signUp, parentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

const tool = (dataDir, ...args) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'reset-operator.mjs'), '--data', dataDir, ...args], { cwd: ROOT, env: { PATH: process.env.PATH }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
const OPERATOR_ONLY = {
  passkey: "owner = 'operator'", session: "role IN ('operator', 'operator-recovery')", challenge: "purpose LIKE 'operator-%'",
  throttle: "key = 'operator-setup' OR key LIKE 'operator-setup#%' OR key LIKE 'oprecover:%'",
};
/** Every row of every table, with the operator's own rows and the operator tables set apart. */
function snapshot(dataDir) {
  const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
    const rest = {};
    const operator = {};
    for (const t of tables) {
      if (t === 'operator' || t === 'operator_setup_code') { operator[t] = db.prepare(`SELECT * FROM ${t}`).all(); continue; }
      const mine = OPERATOR_ONLY[t];
      rest[t] = JSON.stringify(db.prepare(`SELECT * FROM "${t}" ${mine ? `WHERE NOT (${mine})` : ''} ORDER BY rowid`).all());
      if (mine) operator[t] = db.prepare(`SELECT * FROM "${t}" WHERE ${mine}`).all();
    }
    return { rest, operator };
  } finally { db.close(); }
}
const backups = (dataDir) => (existsSync(path.join(dataDir, 'backups')) ? readdirSync(path.join(dataDir, 'backups')) : []);

test('a lost operator is removed with the server stopped, and nothing else changes', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-opreset-'));
  let server = await runServer({ args: ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir] });
  // The same two ports afterwards, so the family's passkey (bound to the site address) still works.
  const ports = ['--site-port', String(new URL(server.siteOrigin).port), '--api-port', String(new URL(server.apiOrigin).port), '--game-port', String(new URL(server.gameOrigin).port), '--data', dataDir];
  const parentKey = new SoftAuthenticator();
  try {
    const desk = new Browser(server);
    const lost = await setupOperator(desk);
    assert.equal((await desk.put('/api/operator/signup', { open: true })).status, 200);
    const family = new Browser(server);
    await signUp(family, parentKey, { children: ['Ada', 'Ben'] });
    // A wrong recovery code leaves a counter on the operator page, which the reset also clears.
    assert.equal((await new Browser(server).post('/api/operator/recover', { recoveryCode: 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA' })).status, 401);

    // While the server runs, the tool refuses and changes nothing.
    const whileRunning = snapshot(dataDir);
    const refused = tool(dataDir, '--yes');
    assert.equal(refused.code, 2, refused.out);
    assert.match(refused.out, /server is running/);
    assert.match(refused.out, /Nothing was changed/);
    assert.deepEqual(snapshot(dataDir), whileRunning);
    assert.deepEqual(backups(dataDir), []);
    assert.equal((await desk.get('/api/operator/overview')).status, 200, 'the operator is still signed in');

    server.child.kill('SIGTERM');
    await server.exited;
    const before = snapshot(dataDir);
    assert.equal(before.operator.operator.length, 1);
    assert.equal(before.operator.passkey.length, 1);
    assert.ok(before.operator.session.length >= 1);
    assert.ok(before.operator.throttle.length >= 1);

    // Without --yes it only says what it would do.
    const dry = tool(dataDir);
    assert.equal(dry.code, 0, dry.out);
    assert.match(dry.out, /Nothing was changed/);
    assert.deepEqual(snapshot(dataDir), before);
    assert.deepEqual(backups(dataDir), []);

    const done = tool(dataDir, '--yes');
    assert.equal(done.code, 0, done.out);
    const after = snapshot(dataDir);
    for (const [table, rows] of Object.entries(after.operator)) assert.deepEqual(rows, [], `no operator rows left in ${table}`);
    // Everything else is the same row for row, except the one line added to the log.
    const logBefore = JSON.parse(before.rest.audit_event);
    const logAfter = JSON.parse(after.rest.audit_event);
    assert.deepEqual(logAfter.slice(0, -1), logBefore);
    assert.equal(logAfter.at(-1).event, 'operator_reset');
    assert.equal(logAfter.at(-1).family_id, null);
    for (const table of Object.keys(before.rest)) if (table !== 'audit_event') assert.equal(after.rest[table], before.rest[table], `${table} is unchanged`);
    // The backup is the database as it was, operator included.
    const made = backups(dataDir);
    assert.equal(made.length, 1);
    assert.match(made[0], /^before-operator-reset-.*\.sqlite$/);
    const copy = new DatabaseSync(path.join(dataDir, 'backups', made[0]), { readOnly: true });
    assert.equal(copy.prepare('SELECT COUNT(*) AS n FROM operator').get().n, 1);
    assert.equal(copy.prepare("SELECT COUNT(*) AS n FROM passkey WHERE owner = 'operator'").get().n, 1);
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    copy.close();
    assert.equal(done.out.includes(lost.recoveryCode), false);

    // Run again: nothing to do, and no second backup.
    const again = tool(dataDir, '--yes');
    assert.equal(again.code, 0, again.out);
    assert.match(again.out, /no operator/);
    assert.equal(backups(dataDir).length, 1);

    // The server starts and offers operator setup again; the old operator's things open nothing.
    server = await runServer({ args: ports });
    assert.equal(server.operatorSetUp, false);
    assert.deepEqual(server.migrationsApplied, []);
    assert.equal((await new Browser(server).get('/api/session')).json.signupOpen, true, 'the sign-up switch is as the operator left it');
    desk.api = server.apiOrigin;
    assert.equal((await desk.get('/api/operator/overview')).status, 401, 'the old operator sign-in is gone');
    assert.notEqual((await operatorLogin(new Browser(server), lost.passkey)).status, 200, 'the old operator passkey is refused');
    assert.equal((await new Browser(server).post('/api/operator/recover', { recoveryCode: lost.recoveryCode })).status, 401, 'the old recovery code is refused');
    // The family signs in as before and still has its children.
    const home = new Browser(server);
    assert.equal((await parentLogin(home, parentKey)).status, 200);
    assert.deepEqual((await home.get('/api/parent/me')).json.children.map((k) => k.displayName).sort(), ['Ada', 'Ben']);
    // A new operator is made with the new one-time code, and can sign in.
    const fresh = new Browser(server);
    const made2 = await setupOperator(fresh, new SoftAuthenticator(), OPERATOR_CODE);
    assert.equal((await fresh.get('/api/operator/overview')).status, 200);
    assert.notEqual(made2.recoveryCode, lost.recoveryCode);
    assert.equal((await operatorLogin(new Browser(server), made2.passkey)).status, 200);
  } finally {
    if (server.child.exitCode === null) server.child.kill('SIGTERM');
    await server.exited;
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('the reset refuses the superseded data folder and a folder with no database', () => {
  const empty = mkdtempSync(path.join(tmpdir(), 'gek-opreset-empty-'));
  try {
    const none = tool(empty, '--yes');
    assert.equal(none.code, 2);
    assert.match(none.out, /no database/);
    assert.deepEqual(readdirSync(empty), [], 'nothing is created');
    const old = tool(path.join(ROOT, '.local-data'), '--yes');
    assert.equal(old.code, 2);
    assert.match(old.out, /superseded build/);
  } finally { rmSync(empty, { recursive: true, force: true }); }
});

// ---- audit finding OR-I1 and the isolated refusals ---------------------------------------------
/** A stopped installation with an operator, made by the real server. */
async function stoppedInstallation() {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-opreset-'));
  const server = await runServer({ args: ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir] });
  try { await setupOperator(new Browser(server)); } finally { server.child.kill('SIGTERM'); await server.exited; }
  return dataDir;
}
const toolWith = (args, env = {}) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'reset-operator.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
const operators = (dataDir) => snapshot(dataDir).operator.operator.length;
/** Everything in the folder that a run could add or change: rows, backups, and the files present. */
const state = (dataDir) => ({ rows: snapshot(dataDir), backups: backups(dataDir), files: readdirSync(dataDir).filter((f) => !/-(wal|shm|journal)$/.test(f)).sort() });

test('OR-I1: the tool works only on the installation it was told, and refuses arguments it could misread', async () => {
  const named = await stoppedInstallation();
  const fallback = await stoppedInstallation();
  const env = { GEK_DATA_DIR: fallback };
  try {
    const before = { named: state(named), fallback: state(fallback) };
    const untouched = (what) => {
      assert.deepEqual(state(named), before.named, `${what}: the named installation is untouched`);
      assert.deepEqual(state(fallback), before.fallback, `${what}: the other installation is untouched`);
    };
    // Each of these is refused before any folder is opened or locked.
    const malformed = [
      ['--data'], ['--data', '--yes'], ['--data=', '--yes'], ['--data', '', '--yes'], ['--yes', '--data'],
      ['--data', named, '--data', fallback, '--yes'], [`--data=${named}`, '--data', named, '--yes'], [`--data=${named}`, `--data=${named}`, '--yes'],
      ['--yes', '--yes'], [named, '--yes'], ['--data', named, 'extra', '--yes'], ['--Data', named, '--yes'], ['--data-dir', named, '--yes'],
      [`--dat=${named}`, '--yes'], ['-data', named, '--yes'], ['--yes=true'], ['--force'], ['--data', named, '--yes', '--dry-run'], ['-y'],
    ];
    for (const args of malformed) {
      const r = toolWith(args, env);
      assert.equal(r.code, 2, `${JSON.stringify(args)}: ${r.out}`);
      assert.match(r.out, /Nothing was changed/);
      untouched(JSON.stringify(args));
    }
    // --data=<folder> names the installation: that one is reset, the environment's one is not.
    const equals = toolWith([`--data=${named}`, '--yes'], env);
    assert.equal(equals.code, 0, equals.out);
    assert.ok(equals.out.includes(named));
    assert.equal(operators(named), 0);
    assert.deepEqual(state(fallback), before.fallback, 'the installation named only by the environment is untouched');
    // With no --data, the environment's folder is the one used (as the server does).
    const byEnv = toolWith(['--yes'], env);
    assert.equal(byEnv.code, 0, byEnv.out);
    assert.ok(byEnv.out.includes(fallback));
    assert.equal(operators(fallback), 0);
  } finally {
    rmSync(named, { recursive: true, force: true });
    rmSync(fallback, { recursive: true, force: true });
  }
});

test('each sign of a running server refuses the reset on its own', async () => {
  const dataDir = await stoppedInstallation();
  const { writeFileSync } = await import('node:fs');
  try {
    const before = state(dataDir);
    const refusedUntouched = (what, pattern) => {
      const r = tool(dataDir, '--yes');
      assert.equal(r.code, 2, `${what}: ${r.out}`);
      assert.match(r.out, pattern, what);
      assert.match(r.out, /Nothing was changed/);
      assert.deepEqual(state(dataDir).rows, before.rows, `${what}: no row changed`);
      assert.deepEqual(state(dataDir).backups, [], `${what}: no backup made`);
    };
    // 1. The lease alone: no lock file, nobody has the family database open.
    const lease = new DatabaseSync(path.join(dataDir, 'server-lease.sqlite'));
    lease.exec('BEGIN EXCLUSIVE');
    refusedUntouched('lease held', /server is running/);
    lease.exec('ROLLBACK');
    lease.close();
    // 2. The lock file alone, naming a process that is alive (this one).
    writeFileSync(path.join(dataDir, 'server.lock'), JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
    refusedUntouched('live lock file', /server is running/);
    // An unreadable lock file is treated as held.
    writeFileSync(path.join(dataDir, 'server.lock'), 'not json');
    refusedUntouched('unreadable lock file', /server is running/);
    rmSync(path.join(dataDir, 'server.lock'));
    // 3. Another program with the database open, and neither lock.
    const reader = new DatabaseSync(path.join(dataDir, 'gek.sqlite'));
    reader.exec('BEGIN');
    reader.prepare('SELECT COUNT(*) AS n FROM operator').get();
    refusedUntouched('database open elsewhere', /open in another program/);
    reader.exec('ROLLBACK');
    reader.close();
    // With all three gone it runs.
    const done = tool(dataDir, '--yes');
    assert.equal(done.code, 0, done.out);
    assert.equal(operators(dataDir), 0);
  } finally { rmSync(dataDir, { recursive: true, force: true }); }
});
