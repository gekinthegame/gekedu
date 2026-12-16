// The operator is signed out after a time without use, by the parent's rule and the same code
// (docs/PARENT_IDLE_SIGN_OUT.md, checks O1 to O5). The clock is the test's own and is moved by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { routeTable } from '../../api/src/app.js';
import { DirectBrowser, config, memoryDatabase } from '../helpers/direct.mjs';
import { operatorLogin, signUp } from '../helpers/client.mjs';
import { OPERATOR_CODE } from '../helpers/server.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { reply } from '../helpers/lesson-library.mjs';

const MINUTE = 60_000;
const LIMIT = config.parentIdleMs;
const HOUR = 60 * MINUTE;
const WHOLE = { limitMs: LIMIT, leftMs: LIMIT, endsInMs: 8 * HOUR };
const refused = [401, 'not_signed_in'];
const said = async (browser) => (await browser.get('/api/session')).json;
const inUse = async (browser, session) => browser.post('/api/operator/active', { session: session ?? (await said(browser)).operatorSessionId });
const overview = async (browser) => (await browser.get('/api/operator/overview')).status;

/** The operator has just been set up; `made` is what the reply said. */
async function atTheDesk(run) {
  const db = memoryDatabase();
  const clock = { t: Date.UTC(2026, 11, 15, 15) };
  try {
    db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL)').run(createHash('sha256').update(OPERATOR_CODE).digest('hex'), clock.t + MINUTE);
    const desk = new DirectBrowser(db, clock);
    const passkey = new SoftAuthenticator();
    const begin = (await desk.post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).json;
    const made = (await desk.post('/api/operator/setup/finish', { challengeId: begin.challengeId, credential: await passkey.create(begin.publicKey, desk.origin) })).json;
    await run({ db, clock, desk, passkey, made });
  } finally { db.close(); }
}

test('O1: without use the operator\'s sign-in works until just before 15 minutes, and at 15 minutes every operator route refuses it', () => atTheDesk(async ({ clock, desk }) => {
  clock.t += LIMIT - 1;
  assert.equal(await overview(desk), 200);
  clock.t += 1;
  const routes = routeTable().filter((r) => r.roles?.includes('operator'));
  assert.ok(routes.length >= 10 && routes.some((r) => r.path === '/api/operator/active'));
  for (const route of routes) {
    const url = route.path.replace(/:[a-z]+/gi, '1');
    assert.deepEqual(reply(await desk.request(route.method, url, ['GET', 'DELETE'].includes(route.method) ? undefined : {})), refused, `${route.method} ${route.path}`);
  }
  assert.equal((await said(desk)).operator, null);
}));

test('O2: use moves the limit on, never past the 8 hours; asking for pages does not; what has ended is gone', () => atTheDesk(async ({ db, clock, desk, made }) => {
  const began = clock.t;
  while (clock.t + 14 * MINUTE < began + 8 * HOUR) {
    clock.t += 14 * MINUTE;
    const endsInMs = began + 8 * HOUR - clock.t;
    const answer = await inUse(desk);
    assert.deepEqual([answer.status, answer.json.idle], [200, { limitMs: LIMIT, leftMs: Math.min(LIMIT, endsInMs), endsInMs }]);
  }
  clock.t = began + 8 * HOUR;
  assert.deepEqual(reply(await inUse(desk, made.sessionId)), refused);

  const passkey = new SoftAuthenticator();   // not the operator's: nothing is signed in by it
  assert.notEqual((await operatorLogin(desk, passkey).catch(() => ({ status: 401 }))).status, 200);
  assert.equal(await overview(desk), 401);
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM session WHERE role = 'operator' AND active_at > ?").get(clock.t).n, 0);
}));

test('O2: pages asked for do not count as use; use at the limit is refused and the sign-in is removed', () => atTheDesk(async ({ db, clock, desk, made }) => {
  for (let minute = 1; minute < 15; minute += 1) {
    clock.t += MINUTE;
    assert.equal(await overview(desk), 200);
    assert.equal((await said(desk)).operatorIdle.leftMs, LIMIT - minute * MINUTE);
  }
  // Let in just before the limit, written at it.
  clock.t += MINUTE - 1;
  const there = () => db.sqlite.prepare('SELECT COUNT(*) AS n FROM session WHERE public_id = ?').get(made.sessionId).n;
  let reads = 0;
  desk.db = { prepare: (text) => { if (text.startsWith('SELECT token_hash')) { reads += 1; queueMicrotask(() => { clock.t += 1; }); } return db.prepare(text); }, batch: (statements) => db.batch(statements) };
  assert.deepEqual(reply(await inUse(desk, made.sessionId)), refused);
  assert.ok(reads > 0);
  assert.equal(there(), 0);
}));

test('O3: a parent\'s use does not keep the operator signed in, nor the other way round, also in one browser', () => atTheDesk(async ({ clock, desk, made }) => {
  assert.equal((await desk.put('/api/operator/signup', { open: true })).status, 200);
  await signUp(desk, new SoftAuthenticator());
  const both = await said(desk);
  assert.deepEqual([both.role, both.operator, both.operatorSessionId], ['parent', 'operator', made.sessionId]);
  assert.notEqual(both.sessionId, both.operatorSessionId);
  assert.deepEqual(reply(await desk.post('/api/operator/active', { session: both.sessionId })), [409, 'different_sign_in']);
  assert.deepEqual(reply(await desk.post('/api/parent/active', { session: both.operatorSessionId })), [409, 'different_sign_in']);
  clock.t += 10 * MINUTE;
  assert.equal((await desk.post('/api/parent/active', { session: both.sessionId })).status, 200);
  clock.t += 5 * MINUTE;
  const after = await said(desk);
  assert.deepEqual([after.role, after.idle.leftMs, after.operator, after.operatorSessionId, after.operatorIdle], ['parent', 10 * MINUTE, null, null, null]);
}));

test('O4: the replies that sign the operator in say which sign-in it is and its time; a recovery sign-in keeps its own 15 minutes and is told none', () => atTheDesk(async ({ db, clock, desk, passkey, made }) => {
  assert.deepEqual([made.sessionId, made.idle], [(await said(desk)).operatorSessionId, WHOLE]);
  const login = (await operatorLogin(desk, passkey)).json;
  assert.deepEqual([login.sessionId, login.idle], [(await said(desk)).operatorSessionId, WHOLE]);
  assert.equal((await said(new DirectBrowser(db, clock))).operatorIdle, null);

  const recovering = new DirectBrowser(db, clock);
  assert.equal((await recovering.post('/api/operator/recover', { recoveryCode: made.recoveryCode })).status, 200);
  const during = await said(recovering);
  assert.deepEqual([during.operator, during.operatorIdle], ['operator-recovery', null]);
  assert.deepEqual(reply(await inUse(recovering)), [403, 'forbidden']);
  recovering.env = { ...recovering.env, config: { ...config, parentIdleMs: 1000 } };
  clock.t += 15 * MINUTE - 1;
  const begin = (await recovering.post('/api/operator/passkeys/begin')).json;
  recovering.env = { ...recovering.env, config };
  const done = (await recovering.post('/api/operator/passkeys/finish', { challengeId: begin.challengeId, credential: await new SoftAuthenticator().create(begin.publicKey, recovering.origin) })).json;
  assert.deepEqual([done.sessionId, done.idle], [(await said(recovering)).operatorSessionId, WHOLE]);
}));

test('O5: a sign-in from before the upgrade ends by the time it was made; one that ended is cleared away; a named sign-out ends only that one', () => atTheDesk(async ({ db, clock, desk, passkey, made }) => {
  const left = (id) => db.sqlite.prepare('SELECT COUNT(*) AS n FROM session WHERE public_id = ?').get(id).n;
  db.sqlite.prepare('UPDATE session SET active_at = NULL').run();
  clock.t += LIMIT - 1;
  const visitor = new DirectBrowser(db, clock);
  await visitor.post('/api/operator/login/begin', {});
  assert.deepEqual([left(made.sessionId), (await said(desk)).operatorIdle.leftMs], [1, 1]);
  clock.t += 1;
  await visitor.post('/api/operator/login/begin', {});
  assert.equal(left(made.sessionId), 0);

  const { sessionId } = (await operatorLogin(desk, passkey)).json;
  assert.equal((await desk.post('/api/logout', { operator: true, session: made.sessionId })).json.ended, false);
  assert.equal(await overview(desk), 200);
  assert.equal((await desk.post('/api/logout', { operator: true, session: sessionId })).json.ended, true);
  assert.equal(await overview(desk), 401);
}));
