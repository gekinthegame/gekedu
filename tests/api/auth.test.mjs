// Family sign-up, passkey sign-in, recovery, and passkey management over real HTTP.
// Phase 1 checks C2 to C4, and the family track's X7b (passkeys) and X7c (recovery), with two
// synthetic families on one server throughout (docs/FAMILY_TRACK.md).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { runServer, OPERATOR_CODE } from '../helpers/server.mjs';
import { Browser, openSignup, signUp, parentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

let server;
const passkey = new SoftAuthenticator();     // family A
const passkeyB = new SoftAuthenticator();    // family B
let recoveryCode;
let recoveryCodeB;
let familyA;
let familyB;
const signedIn = async (key = passkey) => { const b = new Browser(server); assert.equal((await parentLogin(b, key)).status, 200); return b; };

before(async () => { server = await runServer(); });
after(async () => { await server.stop(); });

test('a fresh server says nothing about accounts, and nobody can sign up until the operator allows it', async () => {
  const b = new Browser(server);
  assert.deepEqual((await b.get('/api/health')).json, { ok: true });
  assert.deepEqual((await b.get('/api/session')).json, {
    role: null, sessionId: null, idle: null, family: null, child: null, deviceApproved: false, legacyPasskey: false, signupOpen: false, operator: null, operatorSessionId: null, operatorIdle: null, operatorSetUp: false,
  });
  const begin = await b.post('/api/signup/begin');
  assert.deepEqual([begin.status, begin.json], [403, { error: 'signup_closed' }]);
  assert.equal((await b.post('/api/parent/recover', { recoveryCode: 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA' })).status, 401);
  // The path that used to create the one family is gone.
  assert.equal((await b.post('/api/setup/begin', { setupCode: OPERATOR_CODE })).status, 404);
});

test('sign-up refuses forged or replayed passkey registrations and creates nothing', async () => {
  const b = new Browser(server);
  await openSignup(b);
  const cases = [
    ['wrong origin', { origin: 'https://evil.example' }],
    ['wrong challenge', { challenge: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' }],
    ['wrong ceremony type', { type: 'webauthn.get' }],
    ['wrong relying party', { rpId: 'evil.example' }],
    ['no user verification', { flags: 0x41 }],
  ];
  for (const [name, tamper] of cases) {
    const fresh = new Browser(server);
    const begin = await fresh.post('/api/signup/begin');
    assert.equal(begin.status, 200, name);
    assert.deepEqual(begin.json.publicKey.excludeCredentials, [], 'sign-up names no existing credential');
    assert.equal(begin.json.publicKey.authenticatorSelection.residentKey, 'required');
    const credential = await new SoftAuthenticator().create(begin.json.publicKey, fresh.origin, tamper);
    const finish = await fresh.post('/api/signup/finish', { challengeId: begin.json.challengeId, credential });
    assert.deepEqual([finish.status, finish.json.error], [400, 'passkey_rejected'], name);
    assert.equal(fresh.cookies.has('gek_s'), false, name);
  }
  const unknown = await b.post('/api/signup/finish', { challengeId: 'nope', credential: {} });
  assert.equal(unknown.json.error, 'challenge_invalid');
});

test('signing up creates a family for its parent and returns a recovery code once', async () => {
  const a = new Browser(server);
  recoveryCode = await signUp(a, passkey, { children: ['Test Student'] });
  familyA = a.familyId;
  // Finish both fixtures before inspecting either family's records. A leaked list must fail its
  // own assertion, without leaving later tests with an authenticator that was never registered.
  const b = new Browser(server);
  recoveryCodeB = await signUp(b, passkeyB, { children: ['Other Student'] });
  familyB = b.familyId;
  assert.match(recoveryCode, /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
  assert.equal((await a.get('/api/session')).json.role, 'parent');
  const me = (await a.get('/api/parent/me')).json;
  assert.equal(me.passkeys.length, 1);
  assert.deepEqual(me.children.map((k) => [k.displayName, k.picturesSet]), [['Test Student', false]]);
  assert.deepEqual(me.devices, [], 'a new family has no computers');
  assert.equal(JSON.stringify(me).includes(recoveryCode), false, 'the recovery code is never returned again');
  assert.ok(a.cookies.get('gek_s').length >= 40);

  assert.notEqual(familyA, familyB);
  assert.notEqual(recoveryCode, recoveryCodeB);
  assert.deepEqual((await b.get('/api/parent/me')).json.children.map((k) => k.displayName), ['Other Student'], 'each family sees only its own child');
});

test('the same sign-up finished twice makes one family; a signed-in parent cannot sign up again', async () => {
  const b = new Browser(server);
  const begin = await b.post('/api/signup/begin');
  const key = new SoftAuthenticator();
  const credential = await key.create(begin.json.publicKey, b.origin);
  const again = new Browser(server);
  const first = await b.post('/api/signup/finish', { challengeId: begin.json.challengeId, credential });
  const second = await again.post('/api/signup/finish', { challengeId: begin.json.challengeId, credential });
  assert.deepEqual([first.status, second.status, second.json.error], [200, 400, 'challenge_invalid']);
  assert.equal(again.cookies.has('gek_s'), false);
  assert.equal((await b.post('/api/signup/begin')).status, 409, 'already signed in');
  // If the reply with the recovery code was lost, the parent signs in and makes a new one.
  const later = new Browser(server);
  assert.equal((await parentLogin(later, key)).status, 200);
  assert.equal((await later.post('/api/parent/recovery-code/rotate')).status, 200);
});

test('the session cookie is HttpOnly and SameSite=Lax', async () => {
  const b = new Browser(server);
  const res = await parentLogin(b, passkey);
  assert.equal(res.status, 200);
  const line = res.setCookie.find((c) => c.startsWith('gek_s='));
  assert.match(line, /HttpOnly/);
  assert.match(line, /SameSite=Lax/);
  assert.match(line, /Path=\//);
});

test('X7b: passkey sign-in names no credentials, and each passkey opens only its own family', async () => {
  const b = new Browser(server);
  assert.equal((await b.get('/api/parent/me')).status, 401);
  const begin = await b.post('/api/parent/login/begin');
  assert.deepEqual(begin.json.publicKey.allowCredentials, [], 'no credential ids are sent to a signed-out browser');
  assert.equal(JSON.stringify(begin.json).includes(familyA) || JSON.stringify(begin.json).includes(familyB), false);
  assert.equal((await (await signedIn(passkey)).get('/api/parent/me')).json.family, familyA);
  assert.equal((await (await signedIn(passkeyB)).get('/api/parent/me')).json.family, familyB);

  // One authenticator that holds a passkey for each of the two families signs each into its own.
  const shared = new SoftAuthenticator();
  for (const key of [passkey, passkeyB]) {
    const parent = await signedIn(key);
    const add = await parent.post('/api/parent/passkeys/begin');
    assert.equal((await parent.post('/api/parent/passkeys/finish', { challengeId: add.json.challengeId, credential: await shared.create(add.json.publicKey, parent.origin), label: 'Shared key' })).status, 200);
  }
  const [forA, forB] = [...shared.credentials.keys()];
  const viaA = new Browser(server);
  assert.equal((await parentLogin(viaA, shared, { pick: forA })).status, 200);
  assert.equal((await viaA.get('/api/parent/me')).json.family, familyA);
  const viaB = new Browser(server);
  assert.equal((await parentLogin(viaB, shared, { pick: forB })).status, 200);
  assert.equal((await viaB.get('/api/parent/me')).json.family, familyB);

  // The passkey must say whose it is, and it must be right.
  const handleOfB = shared.credentials.get(forB).userHandle;
  for (const [name, tamper] of [['missing user handle', { userHandle: null }], ["another family's user handle", { pick: forA, userHandle: handleOfB }], ['a made-up user handle', { userHandle: 'bm90LWEtcmVhbC1oYW5kbGU' }]]) {
    const refused = new Browser(server);
    const res = await parentLogin(refused, shared, tamper);
    assert.deepEqual([res.status, res.json.error], [401, 'passkey_rejected'], name);
    assert.equal(refused.cookies.has('gek_s'), false, name);
  }
  // A computer nobody approved is offered no older-passkey sign-in.
  assert.deepEqual([(await b.post('/api/parent/login/begin', { legacy: true })).status, (await b.get('/api/session')).json.legacyPasskey], [409, false]);
});

test('sign-in refuses tampered, forged, and replayed assertions', async () => {
  const cases = [
    ['tampered signature', { signature: true }],
    ['wrong origin', { origin: 'https://evil.example' }],
    ['wrong challenge', { challenge: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' }],
    ['wrong ceremony type', { type: 'webauthn.create' }],
    ['wrong relying party', { rpId: 'evil.example' }],
    ['no user verification', { flags: 0x01 }],
    ['unknown passkey', { credentialId: 'bm90LWEtcmVhbC1jcmVkZW50aWFs' }],
    ['counter rollback', { counter: 1 }],
  ];
  for (const [name, tamper] of cases) {
    const b = new Browser(server);
    const res = await parentLogin(b, passkey, tamper);
    assert.equal(res.status, 401, name);
    assert.equal(res.json.error, 'passkey_rejected', name);
    assert.equal(b.cookies.has('gek_s'), false, name);
    assert.equal((await b.get('/api/parent/me')).status, 401, name);
  }
  // A different authenticator that never registered cannot sign in, even naming a real credential.
  const stranger = new SoftAuthenticator();
  const b = new Browser(server);
  const begin = await b.post('/api/parent/login/begin');
  await stranger.create({ rp: { id: 'localhost' }, user: { id: 'x' }, challenge: 'x' }, b.origin);
  const realId = [...passkey.credentials.keys()][0];
  const forged = await stranger.get(begin.json.publicKey, b.origin, { credentialId: realId, userHandle: passkey.credentials.get(realId).userHandle });
  assert.equal((await b.post('/api/parent/login/finish', { challengeId: begin.json.challengeId, credential: forged })).status, 401);

  // A valid assertion cannot be replayed: its challenge is single-use.
  const b2 = new Browser(server);
  const begin2 = await b2.post('/api/parent/login/begin');
  const credential = await passkey.get(begin2.json.publicKey, b2.origin);
  assert.equal((await b2.post('/api/parent/login/finish', { challengeId: begin2.json.challengeId, credential })).status, 200);
  const replay = await new Browser(server).post('/api/parent/login/finish', { challengeId: begin2.json.challengeId, credential });
  assert.deepEqual([replay.status, replay.json.error], [400, 'challenge_invalid']);
});

test('X7b: a challenge works only for the purpose and the account it was made for', async () => {
  const a = await signedIn(passkey);
  const b = await signedIn(passkeyB);
  // A registration begun by family A cannot be finished by family B, or by a signed-out browser.
  const begin = await a.post('/api/parent/passkeys/begin');
  const body = async () => ({ challengeId: begin.json.challengeId, credential: await new SoftAuthenticator().create(begin.json.publicKey, a.origin), label: 'Crossed' });
  assert.deepEqual([(await b.post('/api/parent/passkeys/finish', await body())).status, (await new Browser(server).post('/api/parent/passkeys/finish', await body())).status], [400, 401]);
  assert.equal(JSON.stringify(begin.json.publicKey.excludeCredentials).includes([...passkeyB.credentials.keys()][0]), false, "another family's credential is never named");
  // A sign-in challenge cannot be used to sign up, and a sign-up challenge cannot be used to sign in.
  const login = await new Browser(server).post('/api/parent/login/begin');
  const asSignup = await new Browser(server).post('/api/signup/finish', { challengeId: login.json.challengeId, credential: await new SoftAuthenticator().create({ rp: { id: 'localhost' }, user: { id: 'x' }, challenge: login.json.publicKey.challenge }, a.origin) });
  assert.deepEqual([asSignup.status, asSignup.json.error], [400, 'challenge_invalid']);
  const signup = await new Browser(server).post('/api/signup/begin');
  const asLogin = await new Browser(server).post('/api/parent/login/finish', { challengeId: signup.json.challengeId, credential: await passkey.get({ ...login.json.publicKey, challenge: signup.json.publicKey.challenge }, a.origin) });
  assert.deepEqual([asLogin.status, asLogin.json.error], [400, 'challenge_invalid']);
  // An operator sign-in challenge cannot sign a parent in, and a family's passkey is not an operator's.
  const op = await new Browser(server).post('/api/operator/login/begin');
  const crossed = await new Browser(server).post('/api/parent/login/finish', { challengeId: op.json.challengeId, credential: await passkey.get(op.json.publicKey, a.origin) });
  assert.deepEqual([crossed.status, crossed.json.error], [400, 'challenge_invalid']);
  const asOperator = await new Browser(server).post('/api/operator/login/finish', { challengeId: op.json.challengeId, credential: await passkey.get(op.json.publicKey, a.origin) });
  assert.deepEqual([asOperator.status, asOperator.json.error], [401, 'passkey_rejected']);
});

test('a second passkey can be added and removed, but the last passkey cannot be removed', async () => {
  const b = await signedIn(passkey);
  const second = new SoftAuthenticator();
  const begin = await b.post('/api/parent/passkeys/begin');
  assert.equal(begin.status, 200);
  const before = (await b.get('/api/parent/me')).json.passkeys;
  assert.equal(begin.json.publicKey.excludeCredentials.length, before.length);

  // Another session of the same family cannot finish a registration it did not begin.
  const other = await signedIn(passkey);
  const stolen = await other.post('/api/parent/passkeys/finish', { challengeId: begin.json.challengeId, credential: await new SoftAuthenticator().create(begin.json.publicKey, b.origin), label: 'Stolen' });
  assert.deepEqual([stolen.status, stolen.json.error], [400, 'challenge_invalid']);

  const again = await b.post('/api/parent/passkeys/begin');
  const finish = await b.post('/api/parent/passkeys/finish', { challengeId: again.json.challengeId, credential: await second.create(again.json.publicKey, b.origin), label: 'Backup key' });
  assert.equal(finish.status, 200);
  assert.equal(finish.json.recoveryCode, undefined);
  const list = (await b.get('/api/parent/me')).json.passkeys;
  assert.equal(list.length, before.length + 1);
  assert.equal((await parentLogin(new Browser(server), second)).status, 200);

  // Family B cannot remove family A's passkey; it gets the same reply as for one that does not exist.
  const backup = list.find((p) => p.label === 'Backup key');
  const crossed = await (await signedIn(passkeyB)).delete(`/api/parent/passkeys/${encodeURIComponent(backup.id)}`);
  assert.deepEqual([crossed.status, crossed.json], [404, { error: 'not_found' }]);
  assert.equal((await b.delete(`/api/parent/passkeys/${encodeURIComponent(backup.id)}`)).status, 200);
  assert.equal((await parentLogin(new Browser(server), second)).status, 401);
  for (const p of list.filter((x) => x.id !== backup.id).slice(1)) assert.equal((await b.delete(`/api/parent/passkeys/${encodeURIComponent(p.id)}`)).status, 200);
  const [last] = (await b.get('/api/parent/me')).json.passkeys;
  const refuse = await b.delete(`/api/parent/passkeys/${encodeURIComponent(last.id)}`);
  assert.deepEqual([refuse.status, refuse.json.error], [409, 'last_passkey'], "a family's last passkey stays, however many other families have");
  assert.equal((await b.delete('/api/parent/passkeys/unknown')).status, 404);
  assert.equal((await b.get('/api/parent/me')).json.passkeys.length, 1);
});

test('X7c: a wrong code is refused the same way whatever it is, and the right code opens only a limited session', async () => {
  const b = new Browser(server);
  const unknown = await b.post('/api/parent/recover', { recoveryCode: 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA' });
  const empty = await b.post('/api/parent/recover', {});
  assert.deepEqual([unknown.status, unknown.json, empty.status, empty.json], [401, { error: 'recovery_rejected' }, 401, { error: 'recovery_rejected' }]);
  assert.equal(b.cookies.has('gek_s'), false);

  // Lower case and missing dashes are accepted; the code alone finds its family.
  const ok = await b.post('/api/parent/recover', { recoveryCode: recoveryCode.toLowerCase().replaceAll('-', ' ') });
  assert.equal(ok.status, 200);
  const state = (await b.get('/api/session')).json;
  assert.deepEqual([state.role, state.family], ['parent-recovery', familyA]);
  // The limited session cannot read or change anything except adding a passkey.
  for (const [method, path, body] of [
    ['GET', '/api/parent/me'], ['GET', '/api/parent/audit'], ['GET', '/api/parent/packs'], ['GET', '/api/parent/learning'],
    ['POST', '/api/parent/devices/approve', { label: 'x' }], ['POST', '/api/parent/devices/some-id/revoke', {}],
    ['POST', '/api/parent/children', { displayName: 'x' }], ['PUT', '/api/parent/children/some-child-id', { displayName: 'x' }],
    ['POST', '/api/parent/recovery-code/rotate', {}], ['POST', '/api/parent/children/some-child-id/unlock', {}],
    ['DELETE', '/api/parent/passkeys/abc'], ['GET', '/api/student/me'],
  ]) {
    const res = await b.request(method, path, body);
    assert.equal(res.status, 403, `${method} ${path}`);
    assert.deepEqual(res.json, { error: 'forbidden' }, `${method} ${path}`);
  }
  // A family's sign-in, of any kind, is not a sign-in to the operator's side at all.
  for (const [method, path, body] of [['GET', '/api/operator/overview'], ['PUT', '/api/operator/signup', { open: false }], ['POST', '/api/operator/passkeys/begin', {}]]) {
    const res = await b.request(method, path, body);
    assert.deepEqual([res.status, res.json], [401, { error: 'not_signed_in' }], `${method} ${path}`);
  }
});

test("X7c: finishing recovery replaces the code and ends that family's other sessions; the other family is untouched", async () => {
  const existing = await signedIn(passkey);
  const otherFamily = await signedIn(passkeyB);

  const b = new Browser(server);
  assert.equal((await b.post('/api/parent/recover', { recoveryCode })).status, 200);
  const replacement = new SoftAuthenticator();
  const begin = await b.post('/api/parent/passkeys/begin');
  const finish = await b.post('/api/parent/passkeys/finish', { challengeId: begin.json.challengeId, credential: await replacement.create(begin.json.publicKey, b.origin), label: 'Replacement' });
  assert.equal(finish.status, 200);
  const newCode = finish.json.recoveryCode;
  assert.match(newCode, /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
  assert.notEqual(newCode, recoveryCode);

  assert.equal((await b.get('/api/session')).json.role, 'parent');
  assert.equal((await b.get('/api/parent/me')).json.family, familyA);
  assert.equal((await existing.get('/api/parent/me')).status, 401, "family A's other parent sessions were ended");
  assert.equal((await otherFamily.get('/api/parent/me')).status, 200, 'family B stays signed in');
  const old = await new Browser(server).post('/api/parent/recover', { recoveryCode });
  const never = await new Browser(server).post('/api/parent/recover', { recoveryCode: 'BBBBB-BBBBB-BBBBB-BBBBB-BBBBB' });
  assert.deepEqual([old.status, old.json], [never.status, never.json], 'a replaced code and a code that never existed get the same reply');
  assert.equal((await parentLogin(new Browser(server), replacement)).status, 200);
  assert.equal((await new Browser(server).post('/api/parent/recover', { recoveryCode: recoveryCodeB })).status, 200, "family B's code still works");

  // The parent can also replace the code while signed in.
  const rotated = await b.post('/api/parent/recovery-code/rotate');
  assert.equal(rotated.status, 200);
  assert.equal((await new Browser(server).post('/api/parent/recover', { recoveryCode: newCode })).status, 401);
  const fresh = new Browser(server);
  assert.equal((await fresh.post('/api/parent/recover', { recoveryCode: rotated.json.recoveryCode })).status, 200);
  assert.equal((await fresh.get('/api/session')).json.family, familyA);
  recoveryCode = rotated.json.recoveryCode;
});

test('replacing the recovery code ends a recovery that had already started with the old code', async () => {
  // Audit finding F2. Someone holding the old code has opened a limited session and begun adding a
  // passkey; the signed-in parent then replaces the code.
  const parent = await signedIn(passkey);
  const holder = new Browser(server);
  assert.equal((await holder.post('/api/parent/recover', { recoveryCode })).status, 200);
  const intruderKey = new SoftAuthenticator();
  const begun = await holder.post('/api/parent/passkeys/begin');
  assert.equal(begun.status, 200);
  const credential = await intruderKey.create(begun.json.publicKey, holder.origin);
  const before = (await parent.get('/api/parent/me')).json.passkeys.length;
  // Family B has a recovery of its own under way; replacing A's code must not disturb it.
  const holderB = new Browser(server);
  assert.equal((await holderB.post('/api/parent/recover', { recoveryCode: recoveryCodeB })).status, 200);

  const rotated = await parent.post('/api/parent/recovery-code/rotate');
  assert.equal(rotated.status, 200);

  const finish = await holder.post('/api/parent/passkeys/finish', { challengeId: begun.json.challengeId, credential, label: 'Intruder' });
  assert.equal(finish.status, 401, 'the outstanding registration cannot be finished');
  assert.equal(finish.json.recoveryCode, undefined);
  assert.equal((await holder.post('/api/parent/passkeys/begin')).status, 401, 'the limited session is gone');
  assert.equal((await holder.get('/api/session')).json.role, null);
  assert.equal((await new Browser(server).post('/api/parent/recover', { recoveryCode })).status, 401, 'the old code is refused');
  assert.equal((await holderB.post('/api/parent/passkeys/begin')).status, 200, "family B's recovery goes on");

  const me = await parent.get('/api/parent/me');
  assert.equal(me.status, 200, "the parent's own session is untouched");
  assert.equal(me.json.passkeys.length, before, 'no passkey was added');
  assert.equal((await parentLogin(new Browser(server), intruderKey)).status, 401, 'the intruder passkey cannot sign in');
  recoveryCode = rotated.json.recoveryCode;
});

test('X7c: wrong recovery codes are limited by who is asking; a parent somewhere else still recovers', async () => {
  const guesser = new Browser(server, { address: '203.0.113.7' });
  const logBefore = (await (await signedIn(passkey)).get('/api/parent/audit')).json.events.filter((e) => e.event === 'recovery_rejected').length;
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await guesser.post('/api/parent/recover', { recoveryCode: `WRONG-WRONG-WRONG-WRONG-WRON${i}` })).status, 401);
  }
  // Over the limit, the request is refused before the code is looked at, right or wrong.
  const lockedRight = await guesser.post('/api/parent/recover', { recoveryCode });
  const lockedWrong = await new Browser(server, { address: '203.0.113.7' }).post('/api/parent/recover', { recoveryCode: 'WRONG-WRONG-WRONG-WRONG-WRONG' });
  assert.deepEqual([lockedRight.status, lockedRight.json.error, lockedWrong.status, lockedWrong.json.error], [429, 'too_many_attempts', 429, 'too_many_attempts']);
  assert.ok(lockedRight.json.retryAfterSeconds > 0);
  assert.equal(guesser.cookies.has('gek_s'), false);
  // Nobody's family was locked: from another address both families' codes still work, and so do passkeys.
  for (const code of [recoveryCode, recoveryCodeB]) {
    const elsewhere = new Browser(server, { address: '198.51.100.9' });
    assert.equal((await elsewhere.post('/api/parent/recover', { recoveryCode: code })).status, 200);
    await elsewhere.post('/api/logout');
  }
  assert.equal((await parentLogin(new Browser(server), passkey)).status, 200);
  // The guesses named no family, so they are in no family's log.
  const logAfter = (await (await signedIn(passkey)).get('/api/parent/audit')).json.events.filter((e) => e.event === 'recovery_rejected').length;
  assert.equal(logAfter, logBefore);
});

test('logout ends the session; the old cookie stops working; a named sign-out ends only the sign-in it names', async () => {
  const b = await signedIn(passkey);
  const stolen = new Browser(server);
  stolen.cookies.set('gek_s', b.cookies.get('gek_s'));
  assert.equal((await stolen.get('/api/parent/me')).status, 200);
  // A sign-out that names some other sign-in does nothing to this one.
  const named = await b.post('/api/logout', { session: 'some-other-sign-in' });
  assert.deepEqual([named.status, named.json.ended, (await b.get('/api/parent/me')).status], [200, false, 200]);
  const mine = (await b.get('/api/session')).json.sessionId;
  const ended = await b.post('/api/logout', { session: mine });
  assert.deepEqual([ended.status, ended.json.ended], [200, true]);
  // The cookie itself stays and opens nothing: see tests/unit/late-sign-out.test.mjs.
  assert.deepEqual([b.cookies.get('gek_s') === stolen.cookies.get('gek_s'), (await b.get('/api/parent/me')).status], [true, 401]);
  assert.equal((await stolen.get('/api/parent/me')).status, 401);
  assert.equal((await b.get('/api/session')).json.role, null);
});

test("each family's security log holds its own events, no other family's, and no secrets", async () => {
  const a = await signedIn(passkey);
  const { events } = (await a.get('/api/parent/audit')).json;
  const names = new Set(events.map((e) => e.event));
  for (const expected of ['parent_login', 'parent_login_rejected', 'recovery_started', 'recovery_completed', 'passkey_added', 'passkey_removed', 'logout']) {
    assert.ok(names.has(expected), expected);
  }
  // Each forged sign-in above was refused for the reason it was built to trigger, not by accident.
  const reasons = new Set(events.filter((e) => e.event === 'parent_login_rejected').map((e) => e.detail));
  for (const reason of ['challenge mismatch', 'origin not allowed', 'relying party mismatch', 'signature counter went backwards', 'signature invalid', 'user verification missing', 'wrong ceremony type', 'user handle missing', 'user handle mismatch']) {
    assert.ok(reasons.has(reason), reason);
  }
  const dump = JSON.stringify(events);
  assert.equal(dump.includes(recoveryCode), false);
  assert.equal(dump.includes(OPERATOR_CODE), false);
  // Family B's log has B's events only: it never finished a recovery or removed a passkey.
  const other = (await (await signedIn(passkeyB)).get('/api/parent/audit')).json.events;
  assert.ok(other.some((e) => e.event === 'family_created'));
  assert.equal(other.some((e) => e.event === 'recovery_completed' || e.event === 'passkey_removed'), false);
});
