// Roles, origins, approved devices, student sign-in, and session lifetimes over real HTTP
// (checks C5, C6, C7, C8, C9).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { runServer, sleep } from '../helpers/server.mjs';
import {
  Browser, setupFamily, parentLogin, approveAndSetPictures, studentLogin, PICTURES, WRONG_PICTURES,
} from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

let server;
const passkey = new SoftAuthenticator();
let laptop;      // a browser profile the parent approves as the student's device
let recoveryCode;

// Every route that only the full parent session may use.
const PARENT_ROUTES = [
  ['GET', '/api/parent/me'],
  ['GET', '/api/parent/audit'],
  ['DELETE', '/api/parent/passkeys/some-id'],
  ['POST', '/api/parent/recovery-code/rotate', {}],
  ['POST', '/api/parent/devices/approve', { label: 'Sneaky' }],
  ['POST', '/api/parent/devices/some-id/revoke', {}],
  ['POST', '/api/parent/children', { displayName: 'Another' }],
  ['PUT', '/api/parent/children/some-child-id', { displayName: 'Changed', pictures: PICTURES }],
  ['POST', '/api/parent/children/some-child-id/unlock', {}],
];
const PARENT_OR_RECOVERY_ROUTES = [
  ['POST', '/api/parent/passkeys/begin', {}],
  ['POST', '/api/parent/passkeys/finish', { challengeId: 'x', credential: {}, label: 'x' }],
];

before(async () => {
  server = await runServer();
  laptop = new Browser(server);
  recoveryCode = await setupFamily(laptop, passkey);
  await approveAndSetPictures(laptop, 'Family laptop');
  await laptop.post('/api/logout');
});
after(async () => { await server.stop(); });

async function studentOn(browser) {
  const res = await studentLogin(browser, laptop.childId);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  return browser;
}
/** A new profile that carries the laptop's device approval but no session. */
function laptopProfile() {
  const b = new Browser(server);
  b.cookies.set('gek_d', laptop.cookies.get('gek_d'));
  return b;
}

test('anonymous requests cannot read parent records or perform parent operations', async () => {
  const anon = new Browser(server);
  for (const [method, path, body] of [...PARENT_ROUTES, ...PARENT_OR_RECOVERY_ROUTES, ['GET', '/api/student/me']]) {
    const res = await anon.request(method, path, body);
    assert.equal(res.status, 401, `${method} ${path}`);
    assert.deepEqual(res.json, { error: 'not_signed_in' }, `${method} ${path}`);
  }
});

test('a signed-in student cannot read parent records or perform parent operations', async () => {
  const student = await studentOn(laptopProfile());
  assert.equal((await student.get('/api/session')).json.role, 'student');
  for (const [method, path, body] of [...PARENT_ROUTES, ...PARENT_OR_RECOVERY_ROUTES]) {
    const res = await student.request(method, path, body);
    assert.equal(res.status, 403, `${method} ${path}`);
    assert.deepEqual(res.json, { error: 'forbidden' }, `${method} ${path}`);
  }
  // Nothing was changed by those attempts.
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  const me = (await parent.get('/api/parent/me')).json;
  assert.deepEqual(me.children.map((k) => k.displayName), ['Test Student']);
  assert.equal(me.devices.length, 1);
  assert.equal(me.passkeys.length, 1);
  assert.equal((await studentOn(laptopProfile()).then((b) => b.get('/api/student/me'))).json.displayName, 'Test Student');
});

test('a parent session is not a student session', async () => {
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  const res = await parent.get('/api/student/me');
  assert.equal(res.status, 403);
});

test('public responses contain no family information', async () => {
  const anon = new Browser(server);
  for (const path of ['/api/health', '/api/session']) {
    const res = await anon.get(path);
    assert.equal(res.status, 200, path);
    assert.equal(JSON.stringify(res.json).includes('Test Student'), false, path);
  }
  // The list of children is only for a computer a family approved; anyone else learns nothing.
  assert.deepEqual([(await anon.get('/api/student/children')).status, (await anon.get('/api/student/children')).json], [403, { error: 'device_not_approved' }]);
  assert.equal((await anon.get('/api/student/pictures')).status, 404, 'the old public picture list is gone');
  assert.equal((await anon.get('/api/nothing-here')).status, 404);
  assert.equal((await anon.get('/somewhere-else')).status, 404);
  assert.equal((await anon.request('PATCH', '/api/session', {})).status, 405);
});

test('student sign-in requires a device the parent approved', async () => {
  const stranger = new Browser(server);
  const res = await stranger.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES });
  assert.equal(res.status, 403);
  assert.equal(res.json.error, 'device_not_approved');
  assert.equal(stranger.cookies.has('gek_s'), false);

  const forged = new Browser(server);
  forged.cookies.set('gek_d', 'A'.repeat(43));
  assert.equal((await forged.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES })).json.error, 'device_not_approved');
  assert.equal((await forged.get('/api/session')).json.deviceApproved, false);

  const approved = laptopProfile();
  assert.equal((await approved.get('/api/session')).json.deviceApproved, true);
  await studentOn(approved);
  assert.equal((await approved.get('/api/student/me')).json.displayName, 'Test Student');
});

test('a student session only works on the device it was created on', async () => {
  const student = await studentOn(laptopProfile());
  const elsewhere = new Browser(server);
  elsewhere.cookies.set('gek_s', student.cookies.get('gek_s'));
  assert.equal((await elsewhere.get('/api/student/me')).status, 401);
  assert.equal((await elsewhere.get('/api/session')).json.role, null);
});

test('wrong or malformed pictures are refused', async () => {
  const b = laptopProfile();
  const wrong = await b.post('/api/student/login', { childId: laptop.childId, pictures: WRONG_PICTURES });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.json.error, 'wrong_pictures');
  assert.equal(b.cookies.has('gek_s'), false);
  for (const pictures of [undefined, [], ['sun'], ['sun', 'cat', 'rocket', 'apple', 'dog'], ['sun', 'cat', 'rocket', 'unicorn'], 'sun,cat,rocket,apple', [1, 2, 3, 4]]) {
    const res = await b.post('/api/student/login', { childId: laptop.childId, pictures });
    assert.equal(res.status, 400, JSON.stringify(pictures));
  }
  // Order matters.
  assert.equal((await b.post('/api/student/login', { childId: laptop.childId, pictures: [...PICTURES].reverse() })).status, 401);
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  assert.equal((await parent.post(`/api/parent/children/${laptop.childId}/unlock`)).status, 200);
});

test('five wrong tries lock student sign-in on that device until the parent unlocks it', async () => {
  const b = laptopProfile();
  for (let i = 0; i < 4; i += 1) assert.equal((await b.post('/api/student/login', { childId: laptop.childId, pictures: WRONG_PICTURES })).status, 401);
  const fifth = await b.post('/api/student/login', { childId: laptop.childId, pictures: WRONG_PICTURES });
  assert.equal(fifth.status, 401);
  assert.equal(fifth.json.locked, true);
  const locked = await b.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES });
  assert.equal(locked.status, 429, 'the right pictures do not work while locked');
  assert.equal(b.cookies.has('gek_s'), false);

  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  assert.ok((await parent.get('/api/parent/me')).json.children[0].lockedUntil > Date.now());
  assert.equal((await parent.post(`/api/parent/children/${laptop.childId}/unlock`)).status, 200);
  assert.equal((await parent.get('/api/parent/me')).json.children[0].lockedUntil, null);
  await studentOn(b);
});

test('wrong picture guesses sent all at once cannot exceed the five-try limit', async () => {
  // Audit finding F3: the budget is taken before the pictures are checked, so a burst cannot all
  // be evaluated before any failure is counted.
  const b = laptopProfile();
  const burst = await Promise.all(Array.from({ length: 40 }, () => laptopProfile().post('/api/student/login', { childId: laptop.childId, pictures: WRONG_PICTURES })));
  const evaluated = burst.filter((r) => r.status === 401).length;
  const refused = burst.filter((r) => r.status === 429).length;
  assert.equal(evaluated, 5, 'exactly the five-try budget was evaluated');
  assert.equal(refused, 35, 'every other guess was refused without being checked');
  assert.equal(burst.some((r) => r.setCookie.some((c) => c.startsWith('gek_s=') && !c.startsWith('gek_s=;'))), false);
  assert.equal((await b.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES })).status, 429, 'the device is locked afterwards');

  // The lock is per device, and the parent can still unlock it.
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  assert.equal((await parent.post(`/api/parent/children/${laptop.childId}/unlock`)).status, 200);

  // A burst that contains the right answer: at most five are checked, and the right one signs in.
  const mixed = await Promise.all([
    ...Array.from({ length: 3 }, () => laptopProfile().post('/api/student/login', { childId: laptop.childId, pictures: WRONG_PICTURES })),
    b.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES }),
  ]);
  assert.deepEqual(mixed.map((r) => r.status).sort(), [200, 401, 401, 401]);
  assert.equal((await b.get('/api/student/me')).status, 200);
  await parent.post(`/api/parent/children/${laptop.childId}/unlock`);
});

test('changing the pictures signs the student out and the old pictures stop working', async () => {
  const student = await studentOn(laptopProfile());
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  const next = ['moon', 'moon', 'kite', 'fish'];
  assert.equal((await parent.put(`/api/parent/children/${laptop.childId}`, { pictures: next })).status, 200);
  assert.equal((await student.get('/api/student/me')).status, 401);
  const b = laptopProfile();
  assert.equal((await b.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES })).status, 401);
  assert.equal((await b.post('/api/student/login', { childId: laptop.childId, pictures: next })).status, 200);
  assert.equal((await parent.put(`/api/parent/children/${laptop.childId}`, { pictures: ['sun', 'unicorn', 'cat', 'dog'] })).status, 400);
  assert.equal((await parent.put(`/api/parent/children/${laptop.childId}`, {})).status, 400);
  assert.equal((await parent.put(`/api/parent/children/${laptop.childId}`, { pictures: PICTURES })).status, 200);
});

test('requests from other origins are refused, for reads and writes', async () => {
  for (const origin of ['https://evil.example', 'http://localhost:1', server.siteOrigin.replace('localhost', '127.0.0.1'), `${server.siteOrigin}.evil.example`, 'null']) {
    const evil = laptopProfile();
    evil.origin = origin;
    for (const [method, path, body] of [['GET', '/api/health'], ['GET', '/api/session'], ['GET', '/api/parent/me'], ['POST', '/api/student/login', { childId: laptop.childId, pictures: PICTURES }], ['POST', '/api/logout', {}]]) {
      const res = await evil.request(method, path, body);
      assert.equal(res.status, 403, `${origin} ${method} ${path}`);
      assert.equal(res.json.error, 'origin_not_allowed');
      assert.equal(res.headers.get('access-control-allow-origin'), null, `${origin} is never granted CORS access`);
      assert.equal(res.setCookie.length, 0);
    }
  }
});

test('writes with no Origin header are refused; a signed-in session does not help', async () => {
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  const noOrigin = new Browser(server, { origin: null });
  for (const [k, v] of parent.cookies) noOrigin.cookies.set(k, v);
  noOrigin.cookies.set('gek_d', laptop.cookies.get('gek_d'));
  for (const [method, path, body] of [
    ['POST', '/api/parent/recovery-code/rotate', {}], ['PUT', `/api/parent/children/${laptop.childId}`, { displayName: 'Changed' }],
    ['POST', '/api/parent/devices/approve', { label: 'x' }], ['DELETE', '/api/parent/passkeys/x'],
    ['POST', '/api/student/login', { childId: laptop.childId, pictures: PICTURES }], ['POST', '/api/logout', {}], ['POST', '/api/signup/begin', {}], ['POST', '/api/operator/setup/begin', {}],
  ]) {
    const res = await noOrigin.request(method, path, body);
    assert.equal(res.status, 403, `${method} ${path}`);
    assert.equal(res.json.error, 'origin_required');
  }
  assert.equal((await parent.get('/api/parent/me')).json.children[0].displayName, 'Test Student');
  assert.equal((await parent.get('/api/parent/me')).status, 200, 'the session was not logged out by the refused request');
});

test('CORS is granted only to the exact site origin, with credentials', async () => {
  const b = new Browser(server);
  const ok = await b.get('/api/health');
  assert.equal(ok.headers.get('access-control-allow-origin'), server.siteOrigin);
  assert.equal(ok.headers.get('access-control-allow-credentials'), 'true');
  assert.match(ok.headers.get('vary'), /Origin/);
  const preflight = await b.request('OPTIONS', '/api/parent/children', undefined, { headers: { 'access-control-request-method': 'PUT' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), server.siteOrigin);
  assert.match(preflight.headers.get('access-control-allow-headers'), /x-gek-for/, "a child's page may say which child a request is for");
  const evil = new Browser(server, { origin: 'https://evil.example' });
  const refused = await evil.request('OPTIONS', '/api/parent/children', undefined, { headers: { 'access-control-request-method': 'PUT' } });
  assert.equal(refused.status, 403);
  assert.equal(refused.headers.get('access-control-allow-origin'), null);
  // No Origin at all (for example curl): reads work but get no CORS grant.
  const plain = await new Browser(server, { origin: null }).get('/api/health');
  assert.equal(plain.status, 200);
  assert.equal(plain.headers.get('access-control-allow-origin'), null);
});

test('request bodies must be JSON objects of a sane size', async () => {
  const b = laptopProfile();
  assert.equal((await b.request('POST', '/api/student/login', undefined, { rawBody: 'pictures=sun', headers: { 'content-type': 'application/x-www-form-urlencoded' } })).status, 415);
  assert.equal((await b.request('POST', '/api/student/login', undefined, { rawBody: '{not json', headers: { 'content-type': 'application/json' } })).status, 400);
  assert.equal((await b.request('POST', '/api/student/login', undefined, { rawBody: '[1,2]', headers: { 'content-type': 'application/json' } })).status, 400);
  assert.equal((await b.request('POST', '/api/student/login', undefined, { rawBody: JSON.stringify({ pad: 'x'.repeat(70000) }), headers: { 'content-type': 'application/json' } })).status, 413);
});

test('forged or altered cookies are refused', async () => {
  const student = await studentOn(laptopProfile());
  const real = student.cookies.get('gek_s');
  for (const value of ['', 'A'.repeat(43), `${real.slice(0, -1)}${real.at(-1) === 'A' ? 'B' : 'A'}`, `${real}x`, real.toUpperCase()]) {
    const b = laptopProfile();
    b.cookies.set('gek_s', value);
    assert.equal((await b.get('/api/student/me')).status, 401, value.slice(0, 8));
    assert.equal((await b.get('/api/parent/me')).status, 401);
  }
});

test('the parent sees devices and can approve a second one', async () => {
  const tablet = new Browser(server);
  await parentLogin(tablet, passkey);
  assert.equal((await tablet.post('/api/parent/devices/approve', {})).status, 400, 'a label is required');
  const approved = await tablet.post('/api/parent/devices/approve', { label: 'Tablet' });
  assert.equal(approved.status, 200);
  assert.equal(approved.json.alreadyApproved, false);
  const line = approved.setCookie.find((c) => c.startsWith('gek_d='));
  assert.match(line, /HttpOnly/);
  assert.match(line, /SameSite=Lax/);
  assert.equal((await tablet.post('/api/parent/devices/approve', { label: 'Tablet again' })).json.alreadyApproved, true);
  const devices = (await tablet.get('/api/parent/me')).json.devices;
  assert.deepEqual(devices.map((d) => [d.label, d.thisDevice, d.revokedAt]), [['Family laptop', false, null], ['Tablet', true, null]]);
  assert.equal(JSON.stringify(devices).includes(tablet.cookies.get('gek_d')), false, 'device tokens are never listed');
});

test('revoking a device ends its student session and blocks sign-in from it', async () => {
  const parent = new Browser(server);
  await parentLogin(parent, passkey);
  const tabletId = (await parent.get('/api/parent/me')).json.devices.find((d) => d.label === 'Tablet').id;
  const tablet = new Browser(server);
  await parentLogin(tablet, passkey);
  // Re-create the tablet's approved profile: approve a fresh device so we hold its cookie.
  const second = new Browser(server);
  await parentLogin(second, passkey);
  const secondId = (await second.post('/api/parent/devices/approve', { label: 'Second tablet' })).json.id;
  await second.post('/api/logout');
  const student = await studentOn(second);
  assert.equal((await student.get('/api/student/me')).status, 200);

  assert.equal((await parent.post(`/api/parent/devices/${secondId}/revoke`)).status, 200);
  assert.equal((await student.get('/api/student/me')).status, 401, 'the existing session stopped working');
  assert.equal((await student.get('/api/session')).json.deviceApproved, false);
  const again = await second.post('/api/student/login', { childId: laptop.childId, pictures: PICTURES });
  assert.equal(again.status, 403);
  assert.equal(again.json.error, 'device_not_approved');
  assert.equal((await parent.post(`/api/parent/devices/${secondId}/revoke`)).status, 404, 'already revoked');
  assert.equal((await parent.post('/api/parent/devices/unknown/revoke')).status, 404);
  assert.equal((await parent.post(`/api/parent/devices/${tabletId}/revoke`)).status, 200);

  // The other approved device is unaffected.
  await studentOn(laptopProfile());
  const devices = (await parent.get('/api/parent/me')).json.devices;
  assert.equal(devices.filter((d) => d.revokedAt === null).length, 1);
  const events = (await parent.get('/api/parent/audit')).json.events.map((e) => e.event);
  for (const expected of ['device_approved', 'device_revoked', 'student_login', 'student_login_rejected', 'student_unlocked', 'student_pictures_changed']) {
    assert.ok(events.includes(expected), expected);
  }
});

test('sessions stop working when their lifetime ends', async () => {
  const short = await runServer({ env: { PARENT_SESSION_SECONDS: '2', STUDENT_SESSION_SECONDS: '2', RECOVERY_SESSION_SECONDS: '2' } });
  try {
    const key = new SoftAuthenticator();
    const parent = new Browser(short);
    const code = await setupFamily(parent, key);
    await approveAndSetPictures(parent);
    const student = new Browser(short);
    student.cookies.set('gek_d', parent.cookies.get('gek_d'));
    assert.equal((await studentLogin(student, parent.childId)).status, 200);
    const recovering = new Browser(short);
    assert.equal((await recovering.post('/api/parent/recover', { recoveryCode: code })).status, 200);
    const begin = await recovering.post('/api/parent/passkeys/begin');
    assert.equal(begin.status, 200);

    assert.equal((await parent.get('/api/parent/me')).status, 200);
    assert.equal((await student.get('/api/student/me')).status, 200);
    await sleep(2300);
    // The cookies are still sent; the server refuses them.
    assert.ok(parent.cookies.has('gek_s') && student.cookies.has('gek_s') && recovering.cookies.has('gek_s'));
    assert.equal((await parent.get('/api/parent/me')).status, 401);
    assert.equal((await parent.post('/api/parent/recovery-code/rotate')).status, 401);
    assert.equal((await student.get('/api/student/me')).status, 401);
    assert.equal((await recovering.post('/api/parent/passkeys/begin')).status, 401);
    const late = await recovering.post('/api/parent/passkeys/finish', { challengeId: begin.json.challengeId, credential: await new SoftAuthenticator().create(begin.json.publicKey, recovering.origin), label: 'Late' });
    assert.equal(late.status, 401);
    assert.equal((await parent.get('/api/session')).json.role, null);
    // Signing in again works; the device approval outlives the session.
    assert.equal((await parentLogin(parent, key)).status, 200);
    assert.equal((await studentLogin(student, parent.childId)).status, 200);
  } finally {
    await short.stop();
  }
});
