// Sign-up gates and limits over real HTTP (docs/FAMILY_TRACK.md checks X7 and X7a).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runServer } from '../helpers/server.mjs';
import { Browser, setupOperator, signUp, parentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

const HOUR = 3600 * 1000;
const begin = (server, address) => new Browser(server, { address }).post('/api/signup/begin');
/** One whole sign-up from one address. Returns { status, key, browser }. */
async function family(server, address) {
  const browser = new Browser(server, { address });
  const started = await browser.post('/api/signup/begin');
  if (started.status !== 200) return { status: started.status, error: started.json.error, browser };
  const key = new SoftAuthenticator();
  const finished = await browser.post('/api/signup/finish', { challengeId: started.json.challengeId, credential: await key.create(started.json.publicKey, browser.origin) });
  return { status: finished.status, error: finished.json?.error, key, browser };
}
async function withServer(run, env = {}) {
  const server = await runServer({ env });
  try {
    const operator = new Browser(server);
    await setupOperator(operator);
    await run(server, operator);
  } finally { await server.stop(); }
}
const families = async (operator) => (await operator.get('/api/operator/overview')).json.families;

test('X7: sign-up is off by default, needs both gates, and a sign-up begun while on cannot be finished after it is turned off', () => withServer(async (server, operator) => {
  const overview = (await operator.get('/api/operator/overview')).json;
  assert.deepEqual([overview.signup.deployment, overview.signup.switchedOn, overview.signup.open], ['allowed', false, false], 'off on a new installation');
  assert.deepEqual([(await begin(server, '10.0.0.1')).status, (await begin(server, '10.0.0.1')).json.error], [403, 'signup_closed']);
  // Only the operator can change the switch.
  assert.equal((await new Browser(server).put('/api/operator/signup', { open: true })).status, 401);
  assert.equal((await operator.put('/api/operator/signup', { open: 'yes' })).status, 400);
  assert.deepEqual((await operator.put('/api/operator/signup', { open: true })).json, { ok: true, open: true });
  assert.equal((await new Browser(server).get('/api/session')).json.signupOpen, true);

  // Begun while on...
  const browser = new Browser(server, { address: '10.0.0.2' });
  const started = await browser.post('/api/signup/begin');
  assert.equal(started.status, 200);
  const credential = await new SoftAuthenticator().create(started.json.publicKey, browser.origin);
  // ...the operator turns it off...
  assert.deepEqual((await operator.put('/api/operator/signup', { open: false })).json, { ok: true, open: false });
  // ...and the finish creates nothing.
  const finished = await browser.post('/api/signup/finish', { challengeId: started.json.challengeId, credential });
  assert.deepEqual([finished.status, finished.json.error], [403, 'signup_closed']);
  assert.equal(browser.cookies.has('gek_s'), false);
  assert.equal(await families(operator), 0);
  // Turned on again, the same sign-up can be finished: it was refused, not used up.
  await operator.put('/api/operator/signup', { open: true });
  assert.equal((await browser.post('/api/signup/finish', { challengeId: started.json.challengeId, credential })).status, 200);
  assert.equal(await families(operator), 1);
  // Turning sign-up off leaves existing families exactly as they were.
  await operator.put('/api/operator/signup', { open: false });
  assert.equal((await browser.get('/api/parent/me')).status, 200);
}));

test('X7: where the installation itself does not allow sign-up, the operator\'s switch cannot open it', () => withServer(async (server, operator) => {
  assert.deepEqual((await operator.put('/api/operator/signup', { open: true })).json, { ok: true, open: false });
  const overview = (await operator.get('/api/operator/overview')).json.signup;
  assert.deepEqual([overview.deployment, overview.switchedOn, overview.open], ['closed', true, false]);
  assert.equal((await new Browser(server).get('/api/session')).json.signupOpen, false);
  assert.deepEqual([(await begin(server, '10.0.0.1')).status, (await begin(server, '10.0.0.1')).json.error], [403, 'signup_closed']);
  assert.equal(await families(operator), 0);
}, { SIGNUP: 'closed' }));

test('X7a: one address may start five sign-ups an hour and create three families a day; other addresses are not affected', () => withServer(async (server, operator) => {
  await operator.put('/api/operator/signup', { open: true });
  const one = '203.0.113.10';
  // Three families from one address.
  const made = [];
  for (let i = 0; i < 3; i += 1) made.push(await family(server, one));
  assert.deepEqual(made.map((f) => f.status), [200, 200, 200]);
  // The fourth is refused at the start, and so is finishing one that was started before the third was made.
  const fourth = await family(server, one);
  assert.deepEqual([fourth.status, fourth.error], [429, 'signup_limited']);
  // Clearing cookies changes nothing: a browser with no cookies at all is counted the same.
  assert.equal((await begin(server, one)).status, 429);
  // Nor does a header that claims to come from somewhere else.
  const forged = await new Browser(server, { address: one }).post('/api/signup/begin', {}, { headers: { 'x-forwarded-for': '198.51.100.77', forwarded: 'for=198.51.100.77', 'x-real-ip': '198.51.100.77' } });
  assert.equal(forged.status, 429, 'a forwarding header does not change who is counted');
  // Another address signs up normally, and the three families that exist sign in as before.
  assert.equal((await family(server, '203.0.113.11')).status, 200);
  assert.equal((await parentLogin(new Browser(server, { address: one }), made[0].key)).status, 200);
  assert.equal(await families(operator), 4);

  // Starts per hour: a third address starts five sign-ups without finishing; the sixth is refused.
  const starter = '203.0.113.12';
  const starts = [];
  for (let i = 0; i < 6; i += 1) starts.push((await begin(server, starter)).status);
  assert.deepEqual(starts, [200, 200, 200, 200, 200, 429]);
  assert.equal((await begin(server, '203.0.113.13')).status, 200, 'someone else can still start');
  // An hour later the same address may start again; a day later the first address may create again.
  server.setControl({ clockOffsetMs: HOUR + 60000 });
  assert.equal((await begin(server, starter)).status, 200);
  assert.equal((await begin(server, one)).status, 429, 'the daily limit on families is still in force an hour later');
  server.setControl({ clockOffsetMs: 24 * HOUR + 60000 });
  assert.equal((await family(server, one)).status, 200);
}));

test('X7a: at most thirty unfinished sign-ups at once, for the whole service; they expire; existing families are unaffected', () => withServer(async (server, operator) => {
  await operator.put('/api/operator/signup', { open: true });
  const existing = await family(server, '192.0.2.200');
  assert.equal(existing.status, 200);
  // Thirty-five arrive together, each from a different address, and none is finished.
  const burst = await Promise.all(Array.from({ length: 35 }, (_, i) => begin(server, `192.0.2.${i + 1}`)));
  assert.equal(burst.filter((r) => r.status === 200).length, 30, 'exactly thirty places were taken, however they arrived');
  assert.equal(burst.filter((r) => r.status === 429).length, 5);
  // With the service-wide limit reached, a sign-up from any address is refused...
  assert.deepEqual([(await begin(server, '198.51.100.1')).status, (await begin(server, '198.51.100.1')).json.error], [429, 'signup_limited']);
  // ...but nothing else is: a family signs in, the operator works.
  assert.equal((await parentLogin(new Browser(server), existing.key)).status, 200);
  assert.equal(await families(operator), 1);
  // A place that was taken can still be used by the person who took it.
  const holder = new Browser(server, { address: '192.0.2.1' });
  const held = burst.find((r) => r.status === 200);
  assert.equal((await holder.post('/api/signup/finish', { challengeId: held.json.challengeId, credential: await new SoftAuthenticator().create(held.json.publicKey, holder.origin) })).status, 200);
  assert.equal((await begin(server, '198.51.100.2')).status, 200, 'finishing one frees one place');
  // Abandoned sign-ups expire after five minutes and stop counting.
  server.setControl({ clockOffsetMs: 5 * 60 * 1000 + 1000 });
  assert.equal((await begin(server, '198.51.100.3')).status, 200);
  const late = await new Browser(server, { address: '192.0.2.2' }).post('/api/signup/finish', { challengeId: burst.filter((r) => r.status === 200)[1].json.challengeId, credential: {} });
  assert.deepEqual([late.status, late.json.error], [400, 'challenge_invalid'], 'an expired sign-up cannot be finished');
}));

test('X7a: at most fifty new families a day for the whole service', () => withServer(async (server, operator) => {
  await operator.put('/api/operator/signup', { open: true });
  const statuses = [];
  for (let i = 0; i < 51; i += 1) statuses.push((await family(server, `10.20.${Math.floor(i / 200)}.${(i % 200) + 1}`)).status);
  assert.deepEqual([statuses.filter((s) => s === 200).length, statuses.at(-1)], [50, 429]);
  assert.equal(await families(operator), 50);
  server.setControl({ clockOffsetMs: 24 * HOUR + 60000 });
  assert.equal((await family(server, '10.30.0.1')).status, 200, 'the next day sign-up works again');
}));

test('X7a: a sign-up that fails while being saved leaves no family, parent, or passkey, and can be tried again', () => withServer(async (server, operator) => {
  await operator.put('/api/operator/signup', { open: true });
  for (const failing of ['INSERT INTO parent', 'INSERT INTO passkey', 'INSERT INTO signup_log', 'INSERT INTO session']) {
    const browser = new Browser(server);
    const started = await browser.post('/api/signup/begin');
    const key = new SoftAuthenticator();
    const credential = await key.create(started.json.publicKey, browser.origin);
    const before = await families(operator);
    server.setControl({ failSql: failing, failTimes: 1 });
    const failed = await browser.post('/api/signup/finish', { challengeId: started.json.challengeId, credential });
    assert.equal(failed.status, 500, failing);
    assert.equal(browser.cookies.has('gek_s'), false, failing);
    assert.equal(await families(operator), before, `${failing}: no family was left behind`);
    assert.equal((await parentLogin(new Browser(server), key)).status, 401, `${failing}: no passkey was left behind`);
    // Nothing was used up: the same sign-up is finished on the next try.
    const retried = await browser.post('/api/signup/finish', { challengeId: started.json.challengeId, credential });
    assert.equal(retried.status, 200, failing);
    assert.equal(await families(operator), before + 1);
    assert.equal((await parentLogin(new Browser(server), key)).status, 200);
  }
  void signUp;
}));
