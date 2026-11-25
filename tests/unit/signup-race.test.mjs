// Sign-up when requests truly overlap (docs/FAMILY_TRACK.md checks X7 and X7a, the timing cases).
// These drive the full API handler with one request paused immediately before its atomic write,
// another run in the gap, and the first then released. They are controlled interleavings of the
// handler on local SQLite, not evidence about a hosted database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

const count = (db, table) => db.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
const isFamilyWrite = (statements) => statements[0].sql.includes('INSERT INTO family');
/** A sign-up taken as far as the passkey, ready to be finished. */
async function started(db, address) {
  const browser = new DirectBrowser(db, null, { address });
  const begin = await browser.post('/api/signup/begin');
  assert.equal(begin.status, 200, JSON.stringify(begin.json));
  const key = new SoftAuthenticator();
  return { browser, key, body: { challengeId: begin.json.challengeId, credential: await key.create(begin.json.publicKey, browser.origin) } };
}
const paused = (db, signup) => {
  const gate = gatedDatabase(db, isFamilyWrite);
  signup.browser.db = gate.db;
  return gate;
};
async function withDatabase(run) {
  const db = memoryDatabase();
  try { await run(db); } finally { db.close(); }
}

test('X7: sign-up is turned off while a finish is paused before its write: nothing is created', () => withDatabase(async (db) => {
  const signup = await started(db, '10.1.1.1');
  const gate = paused(db, signup);
  const pending = signup.browser.post('/api/signup/finish', signup.body);
  await waitForGate(gate);
  db.sqlite.prepare("UPDATE setting SET value = '0' WHERE key = 'signup_open'").run();
  gate.release();
  const res = await pending;
  assert.deepEqual([res.status, res.json.error], [403, 'signup_closed']);
  assert.deepEqual([count(db, 'family'), count(db, 'parent'), count(db, 'passkey'), count(db, 'session'), count(db, 'signup_log')], [0, 0, 0, 0, 0]);
  assert.equal(signup.browser.cookies.has('gek_s'), false);
}));

test('X7: two different sign-ups finishing at the same moment make two separate families', () => withDatabase(async (db) => {
  const a = await started(db, '10.1.1.1');
  const b = await started(db, '10.1.1.2');
  const gate = paused(db, a);
  const pendingA = a.browser.post('/api/signup/finish', a.body);
  await waitForGate(gate);
  const resB = await b.browser.post('/api/signup/finish', b.body);
  gate.release();
  const resA = await pendingA;
  assert.deepEqual([resA.status, resB.status], [200, 200]);
  const families = db.sqlite.prepare('SELECT family_id, user_handle, recovery_hash FROM parent ORDER BY rowid').all();
  assert.equal(families.length, 2);
  assert.equal(new Set(families.flatMap((f) => [f.family_id, f.user_handle, f.recovery_hash])).size, 6, 'no id, handle, or recovery code is shared');
  assert.notEqual(resA.json.recoveryCode, resB.json.recoveryCode);
  const [meA, meB] = [(await a.browser.get('/api/parent/me')).json, (await b.browser.get('/api/parent/me')).json];
  assert.notEqual(meA.family, meB.family);
  assert.deepEqual([meA.passkeys.length, meB.passkeys.length], [1, 1]);
}));

test('X7a: the same sign-up finished twice at the same moment makes one family', () => withDatabase(async (db) => {
  const signup = await started(db, '10.1.1.1');
  const twin = new DirectBrowser(db, null, { address: '10.1.1.1' });
  const gate = paused(db, signup);
  const pending = signup.browser.post('/api/signup/finish', signup.body);
  await waitForGate(gate);
  const first = await twin.post('/api/signup/finish', signup.body);
  gate.release();
  const second = await pending;
  assert.deepEqual([first.status, second.status, second.json.error], [200, 400, 'challenge_invalid']);
  assert.deepEqual([count(db, 'family'), count(db, 'parent'), count(db, 'passkey'), count(db, 'signup_log')], [1, 1, 1, 1]);
  assert.equal(signup.browser.cookies.has('gek_s'), false, 'the copy that lost was given no sign-in');
}));

test('X7a: two sign-ups racing for the last family an address may create today: one is made, one is refused', () => withDatabase(async (db) => {
  const address = '10.9.9.9';
  for (let i = 0; i < 2; i += 1) {
    const done = await started(db, address);
    assert.equal((await done.browser.post('/api/signup/finish', done.body)).status, 200);
  }
  // Both were started while a place was left. Only one can have it.
  const a = await started(db, address);
  const b = await started(db, address);
  const gate = paused(db, a);
  const pendingA = a.browser.post('/api/signup/finish', a.body);
  await waitForGate(gate);
  const resB = await b.browser.post('/api/signup/finish', b.body);
  gate.release();
  const resA = await pendingA;
  assert.deepEqual([resB.status, resA.status, resA.json.error], [200, 429, 'signup_limited']);
  assert.deepEqual([count(db, 'family'), count(db, 'parent'), count(db, 'passkey')], [3, 3, 3]);
  assert.equal(a.browser.cookies.has('gek_s'), false);
}));
