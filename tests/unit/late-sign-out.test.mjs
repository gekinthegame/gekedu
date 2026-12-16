// A sign-out's reply that arrives late must not sign out the person who signed in meanwhile
// (docs/PARENT_IDLE_SIGN_OUT.md, check I19). Every tab of a browser shares the sign-in cookies, so
// whatever a late reply does to a cookie, it does to the newest sign-in.
//
// The browser's part is modelled: one jar of cookies, and a sign-out whose reply the jar is given
// only when the test says so. The server's part is the real handler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DirectBrowser, memoryDatabase } from '../helpers/direct.mjs';
import { operatorLogin, parentLogin, studentLogin, approveAndSetPictures, signUp } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { operatorOf } from '../helpers/lesson-library.mjs';

const role = async (browser) => (await browser.get('/api/session')).json;

/** Ask to sign out; the server acts at once. Returns a function that delivers the reply to the jar. */
async function signOutWithHeldReply(browser, body = {}) {
  const tab = new DirectBrowser(browser.db, browser.clock ?? undefined);
  for (const [name, value] of browser.cookies) tab.cookies.set(name, value);

  let lines = [];
  tab.keepCookies = (received) => { lines = received; };
  const done = await tab.post('/api/logout', body);
  assert.deepEqual(done.json, { ok: true, ended: true });
  return { deliver: () => browser.keepCookies(lines) };
}

/** Two families; the first has an approved computer and a child with pictures. */
async function families() {
  const db = memoryDatabase();
  const key = new SoftAuthenticator();
  const jar = new DirectBrowser(db);
  await signUp(jar, key);
  await approveAndSetPictures(jar);
  const otherKey = new SoftAuthenticator();
  const other = new DirectBrowser(db);
  await signUp(other, otherKey);
  return { db, jar, key, otherKey, other };
}

test('I19: the reply to one parent\'s sign-out arrives after another parent signed in: the newcomer stays signed in, the old sign-in stays ended', async () => {
  const { db, jar, otherKey, other } = await families();
  try {
    const old = jar.cookies.get('gek_s');
    const reply = await signOutWithHeldReply(jar, { session: (await role(jar)).sessionId });
    assert.equal((await parentLogin(jar, otherKey)).status, 200);
    const { sessionId } = await role(jar);
    reply.deliver();
    const now = await role(jar);
    assert.deepEqual([now.role, now.family, now.sessionId], ['parent', other.familyId, sessionId]);
    assert.equal((await jar.get('/api/parent/me')).status, 200);
    const thief = new DirectBrowser(db);
    thief.cookies.set('gek_s', old);
    assert.equal((await thief.get('/api/parent/me')).status, 401);
  } finally { db.close(); }
});

test('I19: the same when a child signed in meanwhile', async () => {
  const { db, jar } = await families();
  try {
    const reply = await signOutWithHeldReply(jar);
    assert.equal((await studentLogin(jar, jar.childId)).status, 200);
    reply.deliver();
    assert.equal((await role(jar)).role, 'student');
    assert.equal((await jar.get('/api/student/me')).status, 200);
  } finally { db.close(); }
});

test('I19: the same for the operator, and neither sign-out touches the other\'s sign-in', async () => {
  const { db, jar } = await families();
  try {
    const desk = await operatorOf(db);
    for (const [name, value] of jar.cookies) desk.cookies.set(name, value);
    assert.equal((await role(desk)).operator, 'operator');
    const reply = await signOutWithHeldReply(desk, { operator: true });
    assert.deepEqual([(await role(desk)).operator, (await role(desk)).role], [null, 'parent']);
    assert.equal((await operatorLogin(desk, desk.passkey)).status, 200);
    reply.deliver();
    assert.deepEqual([(await role(desk)).operator, (await role(desk)).role], ['operator', 'parent']);
    assert.equal((await desk.get('/api/operator/overview')).status, 200);
  } finally { db.close(); }
});

test('with nobody signing in afterwards, a sign-out leaves a browser that opens nothing, and the next sign-in works', async () => {
  const { db, jar, key } = await families();
  try {
    assert.equal((await jar.post('/api/logout', {})).json.ended, true);
    assert.deepEqual([(await role(jar)).role, (await jar.get('/api/parent/me')).status, (await jar.get('/api/student/me')).status], [null, 401, 401]);
    assert.deepEqual((await jar.post('/api/logout', {})).json, { ok: true, ended: false });
    assert.ok(jar.cookies.has('gek_d'), 'the approved computer is kept');
    assert.equal((await parentLogin(jar, key)).status, 200);
    assert.equal((await role(jar)).role, 'parent');
  } finally { db.close(); }
});
