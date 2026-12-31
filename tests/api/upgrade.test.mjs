// Upgrading an installation that held one family (docs/FAMILY_TRACK.md checks X9, X9a, X9b).
//
// A database is built as the earlier code left it, with a parent, two passkeys, a child with
// pictures, an approved computer, an approved lesson, finished and unfinished work. The real server
// is then started on it, over HTTP, exactly as `npm start` would be after the update.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import { existsSync, readFileSync, copyFileSync, rmSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { contentFingerprint } from '../../tools/lib/backup.mjs';
import { runServer, OPERATOR_CODE, START_LIMIT_MS, sleep, takeStartSlot, withStartSlot } from '../helpers/server.mjs';
import { Browser, parentLogin, setupOperator, signUp, studentLogin, approveAndSetPictures } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { preUpgradeFamily, OLD_PACK } from '../helpers/pre-upgrade.mjs';
import { right } from '../helpers/lesson-family.mjs';

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const fingerprintOf = (file) => { const db = new DatabaseSync(file, { readOnly: true }); try { return contentFingerprint(db); } finally { db.close(); } };
/** Start the server and wait for it to exit (used when it is expected to refuse to start). */
const startAndExit = (args, env = {}) => withStartSlot(() => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'dev-server.mjs'), ...args], { cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, ...env } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
}));

test('X9: the existing family carries over: sign-ins, pictures, computer, lesson, and every piece of work', async () => {
  const old = await preUpgradeFamily();
  let server;
  try {
    server = await runServer({ args: old.args });
    assert.deepEqual(server.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
    assert.equal(server.operatorSetUp, false);
    // A checked backup of the pre-upgrade database was taken first, and it is the old database.
    assert.equal(server.backup.kept, false);
    assert.equal(fingerprintOf(server.backup.file).sha256, old.fingerprint.sha256, 'the backup holds exactly what was there before');
    for (let i = 0; i < 40 && !server.output().includes('Press Ctrl+C'); i += 1) await sleep(25);
    assert.match(server.output(), /Backup taken before the upgrade/);
    assert.match(server.output(), /Everyone signs in again once/);
    assert.equal(server.output().includes(old.studentName), false, 'nothing about the family is printed');

    const laptop = () => { const b = new Browser(server); b.cookies.set('gek_d', old.deviceCookie); return b; };
    // Nobody is signed in after the upgrade, and sign-up is off.
    const state = (await laptop().get('/api/session')).json;
    assert.deepEqual([state.role, state.deviceApproved, state.legacyPasskey, state.signupOpen], [null, true, true, false]);
    const stale = new Browser(server);
    stale.cookies.set('gek_s', 'an-old-parent-session');
    assert.equal((await stale.get('/api/parent/me')).status, 401, 'sessions from before the upgrade are not carried over');

    // The newer kind of passkey signs in the normal way, from any browser.
    const anywhere = new Browser(server);
    assert.equal((await parentLogin(anywhere, old.passkeys.discoverable)).status, 200);
    const me = (await anywhere.get('/api/parent/me')).json;
    assert.deepEqual(me.children.map((k) => [k.displayName, k.picturesSet]), [[old.studentName, true]]);
    assert.deepEqual(me.passkeys.map((p) => [p.label, p.legacy]), [['Laptop passkey', 1], ['Security key', 1]]);
    assert.deepEqual(me.devices.map((d) => [d.label, d.revokedAt]), [['Family laptop', null]]);
    const child = me.children[0].id;

    // The older kind cannot be found by the authenticator on its own...
    const begin = await new Browser(server).post('/api/parent/login/begin');
    assert.deepEqual(begin.json.publicKey.allowCredentials, []);
    await assert.rejects(() => old.passkeys.named.get(begin.json.publicKey, server.siteOrigin), /no credential/);
    // ...and a browser that is not this family's approved computer is not told its id.
    const strange = await new Browser(server).post('/api/parent/login/begin', { legacy: true });
    assert.deepEqual([strange.status, strange.json], [409, { error: 'no_legacy_passkey' }]);
    // On the family's approved computer the site names that family's older passkeys, and it works,
    // although such a passkey says nothing about whose it is.
    const home = laptop();
    const named = await home.post('/api/parent/login/begin', { legacy: true });
    assert.deepEqual(named.json.publicKey.allowCredentials.map((c) => c.id).sort(), me.passkeys.map((p) => p.id).sort());
    const assertion = await old.passkeys.named.get(named.json.publicKey, home.origin);
    assert.equal(assertion.response.userHandle, null);
    assert.equal((await home.post('/api/parent/login/finish', { challengeId: named.json.challengeId, credential: assertion })).status, 200);
    assert.equal((await home.get('/api/parent/me')).json.family, me.family);
    // If it does say whose it is, that must be right.
    assert.equal((await parentLogin(laptop(), old.passkeys.named, { userHandle: 'bm90LXRoZS1yaWdodC1oYW5kbGU' }, { legacy: true })).status, 401);
    assert.equal((await parentLogin(laptop(), old.passkeys.named, { userHandle: old.userHandle }, { legacy: true })).status, 200);

    // The recovery code, the child's pictures, the lesson, and the work.
    const recovering = new Browser(server);
    assert.equal((await recovering.post('/api/parent/recover', { recoveryCode: old.recoveryCode })).status, 200);
    assert.equal((await recovering.get('/api/session')).json.family, me.family);
    await recovering.post('/api/logout');
    assert.deepEqual((await anywhere.get('/api/parent/packs')).json.packs.map((p) => [p.packId, p.version, p.state]), [[OLD_PACK, 1, 'approved']]);
    const record = (await anywhere.get('/api/parent/learning')).json;
    assert.deepEqual(record.sessions.map((s) => [s.id, s.stage, s.status, s.attempts]).sort(), [[old.work.guidedId, 'guided', 'in-progress', 2], [old.work.learnId, 'learn', 'completed', 4]].sort());
    assert.deepEqual(record.activityLog.map((e) => [e.sessionId, e.summary, e.minutes]), [[old.work.learnId, 'Learn: 4 screens', 4]]);
    assert.deepEqual((await anywhere.get(`/api/parent/learning/sessions/${old.work.learnId}`)).json.attempts.map((a) => a.attemptId), old.work.learnAttempts, 'answer ids are unchanged');

    const student = laptop();
    student.childId = child;
    assert.equal((await studentLogin(student, child)).status, 200);
    assert.equal((await student.get('/api/student/me')).json.adoptsLegacyWork, true, 'work kept in this browser from before belongs to this child');
    const lesson = (await student.get('/api/student/today')).json.lessons.find((l) => l.packId === OLD_PACK);
    assert.deepEqual([lesson.action, lesson.stage, lesson.sessionId, lesson.open.answers], ['resume', 'guided', old.work.guidedId, 2]);
    // The child carries on where they stopped: an answer already given is recognised by its old id...
    const { items } = (await anywhere.get(`/api/parent/learning/sessions/${old.work.guidedId}`)).json;
    const again = await student.post(`/api/student/sessions/${old.work.guidedId}/attempts`, { attemptId: old.work.guidedAttempts[0], itemId: items[0].itemId, answer: right(items[0]) });
    assert.deepEqual([again.status, again.json.tryNumber], [200, 1], 'a repeated answer from before the upgrade is still the same answer');
    // ...and the rest are answered and the step finished.
    for (const item of items.slice(2)) assert.equal((await student.post(`/api/student/sessions/${old.work.guidedId}/attempts`, { attemptId: randomUUID(), itemId: item.itemId, answer: right(item) })).status, 200);
    assert.equal((await student.post(`/api/student/sessions/${old.work.guidedId}/complete`, {})).status, 200);
    // Finished work from before is still final.
    const late = await student.post(`/api/student/sessions/${old.work.learnId}/attempts`, { attemptId: randomUUID(), itemId: 'x', answer: { seen: true } });
    assert.deepEqual([late.status, late.json.error], [409, 'session_completed']);

    // X9b: the operator is created on the upgraded installation, without touching the parent's session.
    const desk = new Browser(server);
    assert.equal((await new Browser(server).post('/api/operator/setup/begin', { setupCode: 'not-the-code' })).status, 401);
    await setupOperator(desk);
    assert.equal((await anywhere.get('/api/parent/me')).status, 200, 'the parent who signed in after the upgrade is still signed in');
    assert.equal((await anywhere.get('/api/operator/overview')).status, 401, 'and is not the operator');
    assert.equal((await desk.get('/api/parent/me')).status, 401, 'the operator is not a parent');
    assert.equal((await desk.get('/api/operator/overview')).json.families, 1);
    assert.equal((await new Browser(server).post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).status, 409, 'the code worked once and the path is closed');

    // A second family joins. Its approved computer is not told the first family's older passkey ids.
    assert.equal((await desk.put('/api/operator/signup', { open: true })).status, 200);
    const other = new Browser(server);
    await signUp(other, new SoftAuthenticator(), { children: ['Newcomer'] });
    await approveAndSetPictures(other, 'Their laptop');
    const theirs = new Browser(server);
    theirs.cookies.set('gek_d', other.cookies.get('gek_d'));
    assert.deepEqual([(await theirs.get('/api/session')).json.legacyPasskey, (await theirs.post('/api/parent/login/begin', { legacy: true })).status], [false, 409]);
    assert.deepEqual((await other.get('/api/parent/packs')).json.packs, [], 'the new family has none of the first family\'s lessons');
    assert.equal((await other.get('/api/parent/library')).json.packs.length > 0, true, 'and is offered what the library has released');
    assert.deepEqual((await other.get('/api/parent/learning')).json.sessions, [], "the new family sees none of the first family's work");

    // The parent adds a new passkey and removes the old ones. Normal sign-in still works on the
    // approved computer, and the older-passkey path is no longer offered there.
    const fresh = new SoftAuthenticator();
    const add = await anywhere.post('/api/parent/passkeys/begin');
    assert.equal((await anywhere.post('/api/parent/passkeys/finish', { challengeId: add.json.challengeId, credential: await fresh.create(add.json.publicKey, anywhere.origin), label: 'New passkey' })).status, 200);
    // A passkey made after the update cannot be used through the older-passkey path.
    const mixed = await laptop().post('/api/parent/login/begin', { legacy: true });
    const viaLegacy = await fresh.get({ ...mixed.json.publicKey, allowCredentials: [] }, server.siteOrigin);
    assert.equal((await laptop().post('/api/parent/login/finish', { challengeId: mixed.json.challengeId, credential: viaLegacy })).status, 401);
    for (const p of me.passkeys) assert.equal((await anywhere.delete(`/api/parent/passkeys/${encodeURIComponent(p.id)}`)).status, 200);
    assert.equal((await laptop().get('/api/session')).json.legacyPasskey, false);
    assert.equal((await laptop().post('/api/parent/login/begin', { legacy: true })).status, 409);
    assert.equal((await parentLogin(laptop(), fresh)).status, 200);
    assert.equal((await parentLogin(new Browser(server), old.passkeys.discoverable)).status, 401, 'a removed passkey no longer signs in');
  } finally {
    if (server) { server.child.kill('SIGTERM'); await server.exited; }
    old.remove();
  }
});

test('X9a: if the upgrade fails partway, nothing is changed, the server refuses to start, and trying again works', async () => {
  const old = await preUpgradeFamily();
  const file = path.join(old.dataDir, 'gek.sqlite');
  try {
    const failed = await startAndExit(old.args, { GEK_TEST_FAIL_MIGRATION: '0006_families.sql' });
    assert.equal(failed.code, 2, failed.output);
    assert.match(failed.output, /Cannot start: migration 0006_families\.sql failed/);
    assert.match(failed.output, /Nothing was changed\. A checked backup is at .*before-0006_families\.sqlite/);
    assert.equal(failed.output.includes('GEK_READY'), false);
    // Same schema, same rows in every table, and the database is sound. (The files themselves are
    // not compared byte for byte: SQLite may rewrite its companion files without changing content.)
    const after = fingerprintOf(file);
    assert.equal(after.sha256, old.fingerprint.sha256);
    assert.deepEqual(after.tables, old.fingerprint.tables);
    const check = new DatabaseSync(file, { readOnly: true });
    assert.deepEqual(check.prepare('PRAGMA integrity_check').all().map((r) => Object.values(r)[0]), ['ok']);
    assert.deepEqual(check.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(check.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name IN ('family', 'child') OR name LIKE 'old_%'").get().n, 0, 'no table of the new layout was left behind');
    assert.deepEqual(check.prepare('SELECT name FROM schema_migration ORDER BY name').all().map((r) => r.name).at(-1), '0005_one_switch_outcome.sql');
    check.close();
    const backup = path.join(old.dataDir, 'backups', 'before-0006_families.sqlite');
    assert.equal(fingerprintOf(backup).sha256, old.fingerprint.sha256);
    const backupHash = sha(backup);

    // It fails the same way each time it is tried, and the first backup is the one that is kept.
    const again = await startAndExit(old.args, { GEK_TEST_FAIL_MIGRATION: '0006_families.sql' });
    assert.equal(again.code, 2);
    assert.equal(sha(backup), backupHash, 'the first backup was not replaced');
    assert.equal(fingerprintOf(file).sha256, old.fingerprint.sha256);

    // Without the fault, starting again completes the upgrade, still keeping that first backup.
    const server = await runServer({ args: old.args });
    try {
      assert.deepEqual(server.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
      assert.deepEqual([server.backup.kept, sha(backup)], [true, backupHash]);
      assert.equal((await parentLogin(new Browser(server), old.passkeys.discoverable)).status, 200);
    } finally { server.child.kill('SIGTERM'); await server.exited; }

    // Restoring, as written in docs/RESTORE.md: with the server stopped, put the backup in place of
    // the database and remove the two companion files that belonged to the newer one.
    copyFileSync(backup, file);
    for (const companion of [`${file}-wal`, `${file}-shm`]) rmSync(companion, { force: true });
    const restored = fingerprintOf(file);
    assert.equal(restored.sha256, old.fingerprint.sha256, 'the restored database is the pre-upgrade one, row for row');
    assert.equal(existsSync(backup), true);
    // The restored database is one the upgrade can be run on again.
    const rerun = await runServer({ args: old.args });
    try {
      assert.deepEqual(rerun.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
      assert.equal((await new Browser(rerun).post('/api/parent/recover', { recoveryCode: old.recoveryCode })).status, 200);
    } finally { rerun.child.kill('SIGTERM'); await rerun.exited; }
  } finally {
    old.remove();
  }
});

test('X9b: the operator setup code runs out, and the operator has a recovery of its own', async () => {
  const server = await runServer();
  try {
    // Sixteen minutes after the server started, the code no longer works.
    server.setControl({ clockOffsetMs: 16 * 60 * 1000 });
    assert.deepEqual([(await new Browser(server).post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).status], [401]);
    server.setControl({ clockOffsetMs: 0 });
    const desk = new Browser(server);
    const { passkey, recoveryCode } = await setupOperator(desk);
    assert.equal((await desk.put('/api/operator/signup', { open: true })).status, 200);
    const parent = new Browser(server);
    const parentCode = await signUp(parent, new SoftAuthenticator(), { children: ['Kid'] });

    // A family's recovery code is not the operator's, and the operator's is not a family's.
    assert.equal((await new Browser(server).post('/api/operator/recover', { recoveryCode: parentCode })).status, 401);
    assert.equal((await new Browser(server).post('/api/parent/recover', { recoveryCode })).status, 401);
    const recovering = new Browser(server);
    assert.equal((await recovering.post('/api/operator/recover', { recoveryCode })).status, 200);
    assert.deepEqual([(await recovering.get('/api/session')).json.operator, (await recovering.get('/api/session')).json.role], ['operator-recovery', null]);
    // The limited operator session can add a passkey and nothing else.
    for (const [method, route, body] of [['GET', '/api/operator/overview'], ['PUT', '/api/operator/signup', { open: false }], ['POST', '/api/operator/recovery-code/rotate', {}], ['DELETE', '/api/operator/passkeys/abc']]) {
      assert.deepEqual([(await recovering.request(method, route, body)).status], [403], `${method} ${route}`);
    }
    assert.equal((await recovering.get('/api/parent/me')).status, 401);
    const replacement = new SoftAuthenticator();
    const begin = await recovering.post('/api/operator/passkeys/begin');
    const finish = await recovering.post('/api/operator/passkeys/finish', { challengeId: begin.json.challengeId, credential: await replacement.create(begin.json.publicKey, recovering.origin), label: 'Replacement' });
    assert.equal(finish.status, 200);
    assert.match(finish.json.recoveryCode, /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
    assert.equal((await recovering.get('/api/operator/overview')).status, 200, 'the limited session became a full one');
    assert.equal((await desk.get('/api/operator/overview')).status, 401, "the operator's other sessions were ended");
    assert.equal((await parent.get('/api/parent/me')).status, 200, "the family's session was not");
    assert.equal((await new Browser(server).post('/api/operator/recover', { recoveryCode })).status, 401, 'the old operator code no longer works');
    assert.equal((await new Browser(server).post('/api/parent/recover', { recoveryCode: parentCode })).status, 200, "the family's code still does");
    // Both operator passkeys sign in; the last one cannot be removed.
    const { passkeys } = (await recovering.get('/api/operator/overview')).json;
    assert.equal(passkeys.length, 2);
    assert.equal((await recovering.delete(`/api/operator/passkeys/${encodeURIComponent(passkeys[0].id)}`)).status, 200);
    assert.deepEqual([(await recovering.delete(`/api/operator/passkeys/${encodeURIComponent(passkeys[1].id)}`)).json.error], ['last_passkey']);
    void passkey;
  } finally {
    await server.stop();
  }
});

// Audit finding F1-I3: a start that is refused changes nothing.
/** The pre-upgrade database is exactly as it was: same rows, same five migrations, no backup made. */
function assertUntouched(old) {
  assert.equal(fingerprintOf(path.join(old.dataDir, 'gek.sqlite')).sha256, old.fingerprint.sha256, 'every table and row is as it was');
  const db = new DatabaseSync(path.join(old.dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schema_migration').get().n, 5);
    assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'student'").get(), 'the old tables are still there');
    assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'operator_setup_code'").get(), undefined, 'no operator setup was begun');
  } finally { db.close(); }
  assert.equal(existsSync(path.join(old.dataDir, 'backups')), false, 'no backup was made, because nothing was about to change');
  assert.equal(existsSync(path.join(old.dataDir, 'server.lock')), false, 'the refused start left no lock behind');
}

test('F1-I3: when a port is already in use (the earlier version still running), the upgrade does not begin', async () => {
  const old = await preUpgradeFamily();
  // Something else is answering on the site port, as the earlier version would be.
  const occupied = http.createServer((req, res) => res.end('the earlier version'));
  await new Promise((resolve) => { occupied.listen(0, '127.0.0.1', resolve); });
  try {
    const taken = String(occupied.address().port);
    for (const args of [
      ['--site-port', taken, '--api-port', '0', '--game-port', '0'],
      ['--site-port', '0', '--api-port', taken, '--game-port', '0'],
      ['--site-port', '0', '--api-port', '0', '--game-port', taken],
    ]) {
      const refused = await startAndExit([...args, '--data', old.dataDir]);
      assert.equal(refused.code, 2);
      assert.match(refused.output, /port \d+ is already in use/);
      assert.match(refused.output, /stop it first/);
      assert.match(refused.output, /Nothing was changed/);
      assert.equal(refused.output.includes('GEK_READY'), false);
      assertUntouched(old);
    }
    // With the port free again the upgrade runs.
    await new Promise((resolve) => { occupied.close(resolve); });
    const server = await runServer({ args: old.args });
    try { assert.deepEqual(server.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']); } finally { await server.stop(); }
  } finally {
    if (occupied.listening) await new Promise((resolve) => { occupied.close(resolve); });
    old.remove();
  }
});

test('F1-I3: when another program has the database open (on any ports), the upgrade does not begin', async () => {
  const old = await preUpgradeFamily();
  // The earlier version, running on ports this start does not ask for, holds the database open.
  const elsewhere = new DatabaseSync(path.join(old.dataDir, 'gek.sqlite'));
  elsewhere.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  try {
    const refused = await startAndExit(old.args);
    assert.equal(refused.code, 2);
    assert.match(refused.output, /the database is open in another program/);
    assert.match(refused.output, /Nothing was changed/);
    assert.equal(refused.output.includes('GEK_READY'), false);
    // The other program can still read its own tables: nothing under it was changed.
    assert.equal(elsewhere.prepare('SELECT COUNT(*) AS n FROM student').get().n, 1);
    elsewhere.close();
    assertUntouched(old);
    const server = await runServer({ args: old.args });
    try { assert.deepEqual(server.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']); } finally { await server.stop(); }
  } finally {
    try { elsewhere.close(); } catch { /* already closed */ }
    old.remove();
  }
});

test('F1-I3: a second copy on the same data is refused and changes nothing; a lock left by a dead process does not block', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-lock-'));
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const lock = path.join(dataDir, 'server.lock');
  let first;
  try {
    first = await runServer({ args });
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, first.child.pid);
    const before = fingerprintOf(path.join(dataDir, 'gek.sqlite')).sha256;
    const second = await startAndExit(args, { OPERATOR_SETUP_CODE: 'a-different-code-9876543210' });
    assert.equal(second.code, 2);
    assert.match(second.output, /already running on this data/);
    assert.match(second.output, /Nothing was changed/);
    assert.equal(fingerprintOf(path.join(dataDir, 'gek.sqlite')).sha256, before, 'the refused copy did not replace the operator setup code or anything else');
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, first.child.pid, "the first copy's lock is still its own");
    // The first copy is unaffected, and its setup code still works.
    assert.equal((await new Browser(first).get('/api/health')).status, 200);
    assert.equal((await new Browser(first).post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).status, 200);
    // Stopping it removes the lock.
    first.child.kill('SIGTERM');
    await first.exited;
    assert.equal(existsSync(lock), false);

    // A lock left behind by a process that no longer exists (a crash, a power cut) does not block.
    const gone = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))']).stdout.toString();
    writeFileSync(lock, JSON.stringify({ pid: Number(gone), startedAt: 1 }));
    const after = await startAndExit(args);
    assert.equal(after.code, 0, after.output);
    assert.match(after.output, /GEK_READY/);
    // A lock whose owner is running does (this test process stands in for it).
    writeFileSync(lock, JSON.stringify({ pid: process.pid, startedAt: 1 }));
    const blocked = await startAndExit(args);
    assert.equal(blocked.code, 2);
    assert.match(blocked.output, new RegExp(`process ${process.pid}`));
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, process.pid, "a refused start never removes someone else's lock");
  } finally {
    if (first && first.child.exitCode === null) { first.child.kill('SIGTERM'); await first.exited; }
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('F1-I3: simultaneous starts reclaiming a dead PID have one owner, including after a crash', async () => {
  const old = await preUpgradeFamily();
  const lock = path.join(old.dataDir, 'server.lock');
  const children = [];
  let restarted;
  try {
    const gone = Number(spawnSync(process.execPath, ['-e', 'process.stdout.write(String(process.pid))']).stdout);
    writeFileSync(lock, JSON.stringify({ pid: gone }));
    // The four starts stay simultaneous. Together they hold one start slot, so that the other test files'
    // starts do not pile on top of them.
    const freeSlot = await takeStartSlot();
    const starts = Array.from({ length: 4 }, () => {
      const child = spawn(process.execPath, [path.join(ROOT, 'tools/dev-server.mjs'), ...old.args], {
        cwd: ROOT, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE },
      });
      const exited = new Promise((resolve) => child.on('exit', resolve));
      const state = { child, exited, output: '' };
      children.push(state);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`start hung: ${state.output}`)), START_LIMIT_MS);
        const done = (value) => { clearTimeout(timer); resolve({ ...state, ...value }); };
        child.stdout.on('data', (chunk) => {
          state.output += chunk;
          const ready = state.output.split('\n').find((s) => s.startsWith('GEK_READY '));
          if (ready) done({ ready: JSON.parse(ready.slice(10)) });
        });
        child.stderr.on('data', (chunk) => { state.output += chunk; });
        exited.then((code) => done({ code }));
        child.on('error', (err) => { clearTimeout(timer); reject(err); });
      });
    });
    const results = await Promise.all(starts).finally(freeSlot);
    const owners = results.filter((r) => r.ready);
    assert.equal(owners.length, 1, 'exactly one start may own and migrate the installation');
    for (const loser of results.filter((r) => !r.ready)) {
      assert.equal(loser.code, 2, loser.output);
      assert.match(loser.output, /already running on this data/);
    }
    const winner = owners[0];
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, winner.child.pid);
    assert.equal((await fetch(`${winner.ready.apiOrigin}/api/health`)).status, 200);
    assert.equal(fingerprintOf(winner.ready.backup.file).sha256, old.fingerprint.sha256);
    winner.child.kill('SIGKILL');
    await winner.exited;
    assert.equal(existsSync(lock), true, 'a crash leaves the PID file behind');
    restarted = await runServer({ args: old.args });
    assert.deepEqual(restarted.migrationsApplied, []);
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, restarted.child.pid);
  } finally {
    for (const { child } of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    await Promise.all(children.map((c) => c.exited));
    if (restarted) await restarted.stop();
    old.remove();
  }
});
