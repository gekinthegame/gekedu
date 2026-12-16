// A parent is signed out after a time without use: the server's part (docs/PARENT_IDLE_SIGN_OUT.md,
// checks I1 to I7). The clock is the test's own and is moved by hand; nothing waits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { routeTable } from '../../api/src/app.js';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { DirectBrowser, config, memoryDatabase } from '../helpers/direct.mjs';
import { parentLogin, setupOperator, signUp } from '../helpers/client.mjs';
import { OPERATOR_CODE } from '../helpers/server.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { reply } from '../helpers/lesson-library.mjs';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const MINUTE = 60_000;
const LIMIT = 15 * MINUTE;
const HOUR = 60 * MINUTE;
const START = Date.UTC(2026, 11, 15, 15);
const sessionOf = async (browser) => (await browser.get('/api/session')).json;
const inUse = async (browser, session) => browser.post('/api/parent/active', { session: session ?? (await sessionOf(browser)).sessionId });
const refused = [401, 'not_signed_in'];

/** A family with its own clock; `run` gets { db, clock, parent, passkey, ... }. */
async function withFamily(run, options) {
  const db = memoryDatabase();
  const clock = { t: START };
  try { await run({ db, clock, ...await directFamily(db, clock, { bystander: false, ...options }) }); } finally { db.close(); }
}
/** The operator, signed in by the test's clock. */
async function operatorHere(db, clock) {
  db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL)').run(sha256(OPERATOR_CODE), clock.t + MINUTE);
  const desk = new DirectBrowser(db, clock);
  await setupOperator(desk);
  return desk;
}
const signIn = async (browser, passkey) => { const done = await parentLogin(browser, passkey); assert.equal(done.status, 200); return done.json; };

test('I1: without use a parent\'s sign-in works until just before 15 minutes, and at 15 minutes every parent route refuses it', () => withFamily(async ({ clock, parent, passkey }) => {
  assert.equal(config.parentIdleMs, LIMIT, 'the time when nothing is set');
  await signIn(parent, passkey);
  clock.t += LIMIT - 1;
  assert.equal((await parent.get('/api/parent/me')).status, 200);
  clock.t += 1;
  const routes = routeTable().filter((r) => r.roles?.includes('parent'));
  assert.ok(routes.length > 20);
  for (const route of routes) {
    const url = route.path.replace(/:[a-z]+/g, '1');
    assert.deepEqual(reply(await parent.request(route.method, url, ['GET', 'DELETE'].includes(route.method) ? undefined : {})), refused, `${route.method} ${route.path}`);
  }
  assert.equal((await sessionOf(parent)).role, null);
}));

test('I2: use moves the limit on, up to the 8-hour limit and never past it', () => withFamily(async ({ clock, parent, passkey }) => {
  await signIn(parent, passkey);
  const began = clock.t;
  while (clock.t + 14 * MINUTE < began + 8 * HOUR) {
    clock.t += 14 * MINUTE;
    const said = await inUse(parent);
    assert.deepEqual([said.status, said.json.idle], [200, { limitMs: LIMIT, leftMs: LIMIT }]);
  }
  clock.t = began + 8 * HOUR - 1;
  assert.equal((await inUse(parent)).status, 200);
  clock.t += 1;
  assert.deepEqual(reply(await parent.get('/api/parent/me')), refused);
}));

test('I2: a sign-in that has ended is not brought back, even by a message that was let in just before', () => withFamily(async ({ db, clock, parent, passkey }) => {
  const { sessionId } = await signIn(parent, passkey);
  clock.t += LIMIT;
  assert.deepEqual(reply(await inUse(parent, sessionId)), refused);
  clock.t -= 1;
  assert.equal((await inUse(parent, sessionId)).status, 200, 'the refused message had changed nothing');

  // The message is accepted; before it writes, something else happens to the sign-in.
  const meanwhile = (sql, ...args) => ({
    prepare: (text) => { if (text.startsWith('UPDATE session')) db.sqlite.prepare(sql).run(...args); return db.prepare(text); },
    batch: (statements) => db.batch(statements),
  });
  const activeAt = () => db.sqlite.prepare('SELECT active_at FROM session WHERE public_id = ?').get(sessionId)?.active_at;
  const later = clock.t + MINUTE;
  parent.db = meanwhile('UPDATE session SET active_at = ? WHERE public_id = ?', later, sessionId);
  assert.equal((await inUse(parent, sessionId)).status, 200);
  assert.equal(activeAt(), later, 'a message that is overtaken does not move the time back');
  for (const [column, value] of [['active_at', clock.t - LIMIT], ['expires_at', clock.t]]) {
    const before = { ...db.sqlite.prepare('SELECT active_at, expires_at FROM session WHERE public_id = ?').get(sessionId) };
    parent.db = meanwhile(`UPDATE session SET ${column} = ? WHERE public_id = ?`, value, sessionId);
    assert.deepEqual(reply(await inUse(parent, sessionId)), refused, `${column} ran out meanwhile`);
    db.sqlite.prepare('UPDATE session SET active_at = ?, expires_at = ? WHERE public_id = ?').run(before.active_at, before.expires_at, sessionId);
  }
  parent.db = meanwhile('DELETE FROM session WHERE public_id = ?', sessionId);
  assert.deepEqual(reply(await inUse(parent, sessionId)), refused);
  assert.equal(activeAt(), undefined, 'a deleted sign-in stays deleted');
}));

test('I3: what a page asks for does not count as use, and neither does asking who is signed in', () => withFamily(async ({ clock, parent, passkey }) => {
  await signIn(parent, passkey);
  for (let minute = 1; minute < 15; minute += 1) {
    clock.t += MINUTE;
    assert.equal((await parent.get('/api/parent/me')).status, 200);
    assert.equal((await parent.post('/api/parent/recovery-code/rotate')).status, 200);
    assert.equal((await sessionOf(parent)).idle.leftMs, LIMIT - minute * MINUTE);
  }
  clock.t += MINUTE;
  assert.deepEqual(reply(await parent.get('/api/parent/me')), refused);
}));

test('I4: use counts only for the sign-in it names, and only for a parent\'s', () => withFamily(async ({ db, clock, parent, passkey, student, familyId }) => {
  const first = await signIn(parent, passkey);
  const other = new DirectBrowser(db, clock);
  await signUp(other, new SoftAuthenticator());
  const theirs = await sessionOf(other);
  const times = () => JSON.stringify(db.sqlite.prepare('SELECT public_id, active_at, expires_at FROM session ORDER BY public_id').all());
  const before = times();
  clock.t += MINUTE;
  for (const session of [theirs.sessionId, '', null, undefined, 7, ['x']]) assert.deepEqual(reply(await parent.post('/api/parent/active', { session })), [409, 'different_sign_in']);
  assert.deepEqual(reply(await student.post('/api/parent/active', { session: first.sessionId })), [403, 'forbidden']);
  assert.deepEqual(reply(await new DirectBrowser(db, clock).post('/api/parent/active', { session: first.sessionId })), refused);
  const recovering = new DirectBrowser(db, clock);
  const { recoveryCode } = (await parent.post('/api/parent/recovery-code/rotate')).json;
  const during = times();
  assert.equal(during, before);
  assert.equal((await recovering.post('/api/parent/recover', { recoveryCode })).status, 200);
  assert.deepEqual(reply(await recovering.post('/api/parent/active', { session: (await sessionOf(recovering)).sessionId })), [403, 'forbidden']);
  const desk = await operatorHere(db, clock);
  assert.deepEqual(reply(await desk.post('/api/parent/active', { session: first.sessionId })), refused);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM session WHERE family_id = ? AND active_at > ?').get(familyId, START).n, 0);
}));

test('I5: a child\'s, the operator\'s and a recovery sign-in last as long as before', () => withFamily(async ({ db, clock, parent, passkey, student }) => {
  await signIn(parent, passkey);
  const { recoveryCode } = (await parent.post('/api/parent/recovery-code/rotate')).json;
  const recovering = new DirectBrowser(db, clock);
  assert.equal((await recovering.post('/api/parent/recover', { recoveryCode })).status, 200);
  const desk = await operatorHere(db, clock);
  const idle = { config: { ...config, parentIdleMs: 1000 } };   // far shorter than any of theirs
  for (const browser of [student, recovering, desk]) browser.env = { ...browser.env, ...idle };
  const began = clock.t;
  const lasts = async (browser, url, ms) => {
    clock.t = began + ms - 1;
    assert.equal((await browser.get(url)).status, 200, `${url} just before its limit`);
    clock.t = began + ms;
    assert.equal((await browser.get(url)).status, 401, `${url} at its limit`);
  };
  clock.t = began + 15 * MINUTE - 1;
  assert.equal((await recovering.post('/api/parent/passkeys/begin')).status, 200);
  clock.t += 1;
  assert.equal((await recovering.post('/api/parent/passkeys/begin')).status, 401);
  await lasts(desk, '/api/operator/overview', 8 * HOUR);
  await lasts(student, '/api/student/me', 12 * HOUR);
}));

test('I6: a sign-in from before the upgrade keeps its row and ends by the time it was made', async () => {
  const dir = path.join(ROOT, 'api', 'migrations');
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0010-'));
  const db = new LocalD1(':memory:');
  try {
    for (const name of readdirSync(dir).filter((f) => f < '0011')) cpSync(path.join(dir, name), path.join(earlier, name));
    migrate(db, earlier);
    db.sqlite.prepare("INSERT INTO family (id, created_at, origin) VALUES ('family-before', ?, 'signup')").run(START);
    db.sqlite.prepare("INSERT INTO session (token_hash, public_id, role, family_id, created_at, expires_at) VALUES (?, 'old-session', 'parent', 'family-before', ?, ?)").run(sha256('an-old-token'), START, START + 8 * HOUR);
    const before = { ...db.sqlite.prepare('SELECT * FROM session').get() };
    assert.deepEqual(migrate(db, dir).applied, ['0011_session_active.sql']);
    assert.deepEqual({ ...db.sqlite.prepare('SELECT * FROM session').get() }, { ...before, active_at: null });
    const clock = { t: START + LIMIT - 1 };
    const browser = new DirectBrowser(db, clock);
    browser.cookies.set('gek_s', 'an-old-token');
    assert.deepEqual((await sessionOf(browser)).idle, { limitMs: LIMIT, leftMs: 1 });
    clock.t += 1;
    assert.equal((await sessionOf(browser)).role, null);
    clock.t -= 1;
    assert.equal((await inUse(browser)).status, 200, 'use moves an old sign-in on as well');
    clock.t += LIMIT - 1;
    assert.equal((await sessionOf(browser)).role, 'parent');
  } finally {
    db.close();
    rmSync(earlier, { recursive: true, force: true });
  }
});

test('I7: only a parent is told the time left; the replies that sign a parent in say it too', () => withFamily(async ({ db, clock, parent, passkey, student }) => {
  const whole = { limitMs: LIMIT, leftMs: LIMIT };
  const made = await signIn(parent, passkey);
  const now = await sessionOf(parent);
  assert.deepEqual([made.sessionId, made.idle, now.sessionId, now.idle], [now.sessionId, whole, now.sessionId, whole]);
  clock.t += 5 * MINUTE;
  assert.deepEqual((await sessionOf(parent)).idle, { limitMs: LIMIT, leftMs: 10 * MINUTE });
  assert.equal((await sessionOf(student)).idle, null);
  assert.equal((await sessionOf(new DirectBrowser(db, clock))).idle, null);

  // Sign-up, and a finished recovery.
  const other = new DirectBrowser(db, clock);
  const key = new SoftAuthenticator();
  const begin = (await other.post('/api/signup/begin')).json;
  const signedUp = (await other.post('/api/signup/finish', { challengeId: begin.challengeId, credential: await key.create(begin.publicKey, other.origin) })).json;
  assert.deepEqual([signedUp.sessionId, signedUp.idle], [(await sessionOf(other)).sessionId, whole]);
  const recovering = new DirectBrowser(db, clock);
  assert.equal((await recovering.post('/api/parent/recover', { recoveryCode: signedUp.recoveryCode })).status, 200);
  assert.equal((await sessionOf(recovering)).idle, null);
  const again = (await recovering.post('/api/parent/passkeys/begin')).json;
  const finished = (await recovering.post('/api/parent/passkeys/finish', { challengeId: again.challengeId, credential: await new SoftAuthenticator().create(again.publicKey, recovering.origin) })).json;
  assert.deepEqual([finished.sessionId, finished.idle], [(await sessionOf(recovering)).sessionId, whole]);
}));

test('a sign-out for want of use is recorded as that, only for a parent; ended sign-ins are cleared away', () => withFamily(async ({ db, clock, parent, passkey, student, familyId }) => {
  const events = () => db.sqlite.prepare("SELECT event, role FROM audit_event WHERE family_id = ? AND event IN ('logout', 'parent_idle_signed_out') ORDER BY id").all(familyId).map((r) => `${r.role} ${r.event}`);
  const { sessionId } = await signIn(parent, passkey);
  assert.deepEqual((await parent.post('/api/logout', { session: sessionId, idle: true })).json, { ok: true, ended: true });
  await signIn(parent, passkey);
  await parent.post('/api/logout', {});
  await student.post('/api/logout', { idle: true });
  assert.deepEqual(events(), ['parent parent_idle_signed_out', 'parent logout', 'student logout']);

  const stale = new DirectBrowser(db, clock);
  const old = await signIn(stale, passkey);
  const left = () => db.sqlite.prepare('SELECT COUNT(*) AS n FROM session WHERE public_id = ?').get(old.sessionId).n;
  clock.t += LIMIT - 1;
  await parent.post('/api/parent/login/begin', {});
  assert.equal(left(), 1);
  clock.t += 1;
  await parent.post('/api/parent/login/begin', {});
  assert.equal(left(), 0);
}));
