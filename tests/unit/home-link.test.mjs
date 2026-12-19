// CL-10: adding a phone or tablet over the home Wi-Fi link (api/src/home-link.js). The whole API is
// called directly with an in-memory database; no listener is opened and no real name is used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DirectBrowser, memoryDatabase, gatedDatabase, waitForGate, config as macConfig } from '../helpers/direct.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { signUp, parentLogin } from '../helpers/client.mjs';
import { validateConfig } from '../../api/src/config.js';
import { createHomeLinkCodes, closedOnHomeLink, HOME_LINK_CODE_MS, HOME_LINK_WRONG_CODES } from '../../api/src/home-link.js';
import { routeTable } from '../../api/src/app.js';

const LINK = 'https://gek-test.local:8443';
const linkConfig = validateConfig({ SITE_ORIGINS: LINK, SIGNUP: 'closed' });

/** One home with the link on: a parent signed in on the computer, another family beside it. */
async function home() {
  const db = memoryDatabase({ library: 'empty' });
  const clock = { t: Date.now() };
  const codes = createHomeLinkCodes();
  const onMac = () => { const b = new DirectBrowser(db, clock); b.env = { homeLink: { codes, origin: LINK, here: false } }; return b; };
  const onLink = () => {
    const b = new DirectBrowser(db, clock);
    b.origin = LINK; b.api = LINK;
    b.env = { config: linkConfig, homeLink: { codes, origin: LINK, here: true } };
    return b;
  };
  const mac = onMac();
  const macKey = new SoftAuthenticator();
  await signUp(mac, macKey);
  const other = onMac();
  await signUp(other, new SoftAuthenticator());
  const rowsOf = (table, family = mac.familyId) => db.sqlite.prepare(`SELECT * FROM ${table} WHERE family_id = ? ORDER BY 1`).all(family).map((r) => ({ ...r }));
  const askCode = async (browser = mac) => { const res = await browser.post('/api/parent/home-link/code'); assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json.code; };
  /** The phone's two steps. Returns the last reply and the phone's new passkey. */
  const enroll = async (phone, code, { key = new SoftAuthenticator(), finishCode = code } = {}) => {
    const begin = await phone.post('/api/home-link/begin', { code });
    if (begin.status !== 200) return { reply: begin, key };
    const credential = await key.create(begin.json.publicKey, LINK);
    return { reply: await phone.post('/api/home-link/finish', { code: finishCode, challengeId: begin.json.challengeId, credential, label: 'Pixel' }), key, begin };
  };
  return { db, clock, codes, onMac, onLink, mac, macKey, other, rowsOf, askCode, enroll };
}
const invalid = (res, why) => assert.deepEqual([res.status, res.json], [400, { error: 'code_invalid' }], why);

test('H1: a code from the signed-in parent lets a phone make its own passkey and sign in over the link', async () => {
  const h = await home();
  try {
    const made = await h.mac.post('/api/parent/home-link/code');
    assert.equal(made.status, 200);
    assert.match(made.json.code, /^[A-HJKMNP-TV-Z2-9]{5}-[A-HJKMNP-TV-Z2-9]{5}$/);
    assert.equal(made.json.link, LINK);
    assert.equal(made.json.expiresAt, h.clock.t + HOME_LINK_CODE_MS);
    assert.ok(!JSON.stringify(h.db.sqlite.prepare('SELECT * FROM audit_event').all()).includes(made.json.code), 'the code is not written to the database');

    const phone = h.onLink();
    const { reply, key, begin } = await h.enroll(phone, made.json.code.toLowerCase().replace('-', ' '));
    assert.equal(begin.json.publicKey.rp.id, 'gek-test.local');
    assert.equal(reply.status, 200, JSON.stringify(reply.json));
    assert.match(reply.headers.get('set-cookie'), /gek_s=[^;]+;.*Secure/i);
    const me = await phone.get('/api/parent/me');
    assert.equal(me.json.family, h.mac.familyId);
    assert.equal(me.json.children[0].id, h.mac.childId);
    assert.equal((await phone.get(`/api/parent/children/${h.other.childId}/record`)).status, 404, 'another family stays out of reach');

    // Signing out and in again on the phone works with the phone's own passkey.
    assert.equal((await phone.post('/api/logout')).status, 200);
    assert.equal((await parentLogin(phone, key)).status, 200);
    // A real passkey is only offered by its device for the name it was made on. The software one used
    // here signs for any name, so that separation is a check for the real devices, not for this test.
    const events = h.rowsOf('audit_event').map((e) => e.event);
    assert.ok(events.includes('home_link_code_made') && events.includes('home_link_passkey_added'));
  } finally { h.db.close(); }
});

test('H2: nothing of the parent on the computer changes: sign-in, passkey and recovery code stay', async () => {
  const h = await home();
  try {
    const before = { parent: h.rowsOf('parent'), sessions: h.rowsOf('session').length, keys: h.rowsOf('passkey') };
    const phone = h.onLink();
    assert.equal((await h.enroll(phone, await h.askCode())).reply.status, 200);
    assert.equal((await h.mac.get('/api/parent/me')).status, 200, 'the parent on the computer is still signed in');
    assert.deepEqual(h.rowsOf('parent'), before.parent, 'the recovery code and the parent are unchanged');
    assert.equal(h.rowsOf('session').length, before.sessions + 1, 'one sign-in more, none fewer');
    for (const key of before.keys) assert.deepEqual(h.rowsOf('passkey').find((k) => k.id === key.id), key, 'the passkey made on the computer is unchanged');
    assert.equal(h.rowsOf('passkey').length, before.keys.length + 1);
    assert.equal((await parentLogin(h.onMac(), h.macKey)).status, 200, 'the computer\'s passkey still signs in on the computer');
    assert.equal(h.rowsOf('passkey', h.other.familyId).length, 1, 'the other family has no new passkey');
  } finally { h.db.close(); }
});

test('H3: a code works once', async () => {
  const h = await home();
  try {
    const code = await h.askCode();
    assert.equal((await h.enroll(h.onLink(), code)).reply.status, 200);
    invalid((await h.enroll(h.onLink(), code)).reply, 'the same code a second time');
    assert.equal(h.codes.size, 0);
    assert.equal(h.rowsOf('passkey').length, 2);

    // Two devices begin with one code; only the first to finish gets a passkey.
    const again = await h.askCode();
    const [first, second] = [h.onLink(), h.onLink()];
    const begins = [await first.post('/api/home-link/begin', { code: again }), await second.post('/api/home-link/begin', { code: again })];
    const keys = [new SoftAuthenticator(), new SoftAuthenticator()];
    const finish = async (phone, i) => phone.post('/api/home-link/finish', { code: again, challengeId: begins[i].json.challengeId, credential: await keys[i].create(begins[i].json.publicKey, LINK) });
    const replies = await Promise.all([finish(first, 0), finish(second, 1)]);
    assert.deepEqual(replies.map((r) => r.status).sort(), [200, 400]);
    assert.equal(h.rowsOf('passkey').length, 3);
  } finally { h.db.close(); }
});

test('H4: a code ends after five minutes, and asking again replaces the one before', async () => {
  const h = await home();
  try {
    const old = await h.askCode();
    h.clock.t += HOME_LINK_CODE_MS - 1000;
    assert.equal((await h.onLink().post('/api/home-link/begin', { code: old })).status, 200, 'still good just before the end');
    h.clock.t += 1000;
    invalid(await h.onLink().post('/api/home-link/begin', { code: old }), 'at five minutes');

    // A phone that began in time cannot finish late either.
    const late = await h.askCode();
    const phone = h.onLink();
    const begin = await phone.post('/api/home-link/begin', { code: late });
    const credential = await new SoftAuthenticator().create(begin.json.publicKey, LINK);
    h.clock.t += HOME_LINK_CODE_MS;
    assert.equal((await h.mac.post('/api/parent/active', { session: (await h.mac.get('/api/session')).json.sessionId })).status, 200);
    invalid(await phone.post('/api/home-link/finish', { code: late, challengeId: begin.json.challengeId, credential }), 'finished after the end');

    const first = await h.askCode();
    const second = await h.askCode();
    assert.notEqual(first, second);
    invalid(await h.onLink().post('/api/home-link/begin', { code: first }), 'the replaced code');
    assert.equal((await h.enroll(h.onLink(), second)).reply.status, 200);
    assert.equal(h.rowsOf('passkey').length, 2);
  } finally { h.db.close(); }
});

test('H5: the code stops working when the parent who asked is no longer signed in on the computer', async () => {
  const h = await home();
  try {
    const signedOut = await h.askCode();
    assert.equal((await h.mac.post('/api/logout')).status, 200);
    invalid(await h.onLink().post('/api/home-link/begin', { code: signedOut }), 'after sign-out');
    assert.equal(h.codes.size, 0);

    // Signed out between the phone's two steps: nothing is written.
    assert.equal((await parentLogin(h.mac, h.macKey)).status, 200);
    const code = await h.askCode();
    const phone = h.onLink();
    const begin = await phone.post('/api/home-link/begin', { code });
    const credential = await new SoftAuthenticator().create(begin.json.publicKey, LINK);
    assert.equal((await h.mac.post('/api/logout')).status, 200);
    invalid(await phone.post('/api/home-link/finish', { code, challengeId: begin.json.challengeId, credential }), 'signed out in between');
    assert.equal(h.rowsOf('passkey').length, 1);
    assert.equal((await phone.get('/api/parent/me')).status, 401);

    // Signed out in the very moment the phone's passkey is being written: still nothing is written.
    assert.equal((await parentLogin(h.mac, h.macKey)).status, 200);
    const raced = await h.askCode();
    const racer = h.onLink();
    const started = await racer.post('/api/home-link/begin', { code: raced });
    const racing = await new SoftAuthenticator().create(started.json.publicKey, LINK);
    const gate = gatedDatabase(h.db, (statements) => statements[0].sql.includes('INSERT INTO session'));
    racer.db = gate.db;
    const finishing = racer.post('/api/home-link/finish', { code: raced, challengeId: started.json.challengeId, credential: racing });
    await waitForGate(gate);
    assert.equal((await h.mac.post('/api/logout')).status, 200);
    gate.release();
    invalid(await finishing, 'signed out while the passkey was being written');
    assert.equal(h.rowsOf('passkey').length, 1);
    assert.equal(h.rowsOf('session').length, 0, 'no sign-in was made for the phone');
    assert.equal((await racer.get('/api/parent/me')).status, 401);

    // Left unused past the idle limit: the same.
    assert.equal((await parentLogin(h.mac, h.macKey)).status, 200);
    const idle = await h.askCode();
    const savedIdle = macConfig.parentIdleMs;
    assert.ok(savedIdle > HOME_LINK_CODE_MS, 'the default idle limit outlasts a code, so a short one is used here');
    const short = validateConfig({ SITE_ORIGINS: LINK, SIGNUP: 'closed', PARENT_IDLE_SECONDS: '60' });
    const impatient = h.onLink();
    impatient.env = { ...impatient.env, config: short };
    h.clock.t += 61_000;
    invalid(await impatient.post('/api/home-link/begin', { code: idle }), 'the asker has been idle too long');
  } finally { h.db.close(); }
});

test('H6: wrong codes are refused, and after a few every waiting code is thrown away', async () => {
  const h = await home();
  try {
    const code = await h.askCode();
    for (const bad of ['AAAAA-AAAAA', '', undefined, 12345, { a: 1 }, `${code}X`, code.slice(0, 9)]) {
      if (h.codes.size === 0) break;
      invalid(await h.onLink().post('/api/home-link/begin', { code: bad }), `wrong code ${JSON.stringify(bad)}`);
    }
    assert.equal(h.codes.size, 0, `after ${HOME_LINK_WRONG_CODES} wrong codes nothing is waiting`);
    invalid(await h.onLink().post('/api/home-link/begin', { code }), 'the real code no longer works');
    assert.equal((await h.enroll(h.onLink(), await h.askCode())).reply.status, 200, 'a new code works');

    // One code's challenge cannot be finished with another family's code.
    const mine = await h.askCode();
    const theirs = await h.askCode(h.other);
    const phone = h.onLink();
    const begin = await phone.post('/api/home-link/begin', { code: mine });
    const credential = await new SoftAuthenticator().create(begin.json.publicKey, LINK);
    assert.equal((await phone.post('/api/home-link/finish', { code: theirs, challengeId: begin.json.challengeId, credential })).status, 400);
    assert.equal(h.rowsOf('passkey', h.other.familyId).length, 1);
  } finally { h.db.close(); }
});

test('H7: a request from any other origin is refused on both sides', async () => {
  const h = await home();
  try {
    const code = await h.askCode();
    const fromMacPage = h.onLink();
    fromMacPage.origin = 'http://localhost:8090';
    assert.deepEqual([(await fromMacPage.post('/api/home-link/begin', { code })).status, (await fromMacPage.post('/api/home-link/begin', { code })).json.error], [403, 'origin_not_allowed']);
    for (const origin of ['https://gek-test.local', 'https://gek-test.local:8444', 'http://gek-test.local:8443', 'https://evil.example:8443', 'https://192.168.1.20:8443']) {
      const b = h.onLink();
      b.origin = origin;
      assert.equal((await b.post('/api/home-link/begin', { code })).json.error, 'origin_not_allowed', origin);
    }
    const noOrigin = h.onLink();
    noOrigin.origin = null;
    assert.equal((await noOrigin.post('/api/home-link/begin', { code })).json.error, 'origin_required');
    const fromLinkPage = h.onMac();
    fromLinkPage.origin = LINK;
    fromLinkPage.cookies = new Map(h.mac.cookies);
    assert.equal((await fromLinkPage.post('/api/parent/home-link/code')).json.error, 'origin_not_allowed');
    // A passkey made for another origin is not accepted by the link.
    const phone = h.onLink();
    const begin = await phone.post('/api/home-link/begin', { code });
    const credential = await new SoftAuthenticator().create(begin.json.publicKey, 'https://evil.example:8443');
    assert.equal((await phone.post('/api/home-link/finish', { code, challengeId: begin.json.challengeId, credential })).json.error, 'passkey_rejected');
    assert.equal(h.rowsOf('passkey').length, 1);
    assert.equal(h.codes.size, 1, 'a refused passkey does not use the code up');
  } finally { h.db.close(); }
});

test('H8: each side has only its own routes, and the link never offers joining, the operator, recovery or payments', async () => {
  const h = await home();
  try {
    const code = await h.askCode();
    const notFound = (res, what) => assert.deepEqual([res.status, res.json], [404, { error: 'not_found' }], what);
    // On the computer the link's routes do not exist; over the link a code cannot be asked for.
    notFound(await h.onMac().post('/api/home-link/begin', { code }), 'begin on the computer');
    notFound(await h.onMac().post('/api/home-link/finish', { code }), 'finish on the computer');
    const phone = h.onLink();
    assert.equal((await h.enroll(phone, code)).reply.status, 200);
    notFound(await phone.post('/api/parent/home-link/code'), 'a code asked for over the link');

    // The page is told which side it is on, and over the link joining is never said to be open.
    const says = async (b) => { const s = (await b.get('/api/session')).json; return [s.homeLink, s.signupOpen]; };
    assert.deepEqual([await says(h.onMac()), await says(h.onLink())], [['computer', true], ['link', false]]);
    assert.deepEqual(await says(new DirectBrowser(h.db, h.clock)), [undefined, true]);
    // Not even if the link's own settings were to allow joining.
    const lax = h.onLink();
    lax.env = { ...lax.env, config: validateConfig({ SITE_ORIGINS: LINK, SIGNUP: 'allowed' }) };
    assert.deepEqual(await says(lax), ['link', false]);

    const closed = routeTable().filter((r) => closedOnHomeLink(r.path));
    for (const prefix of ['/api/signup/', '/api/operator/', '/api/stripe/', '/api/parent/billing/']) assert.ok(closed.some((r) => r.path.startsWith(prefix)), prefix);
    assert.ok(closed.some((r) => r.path === '/api/parent/recover'));
    // Downloading or deleting a family's or a child's data, and game previews, are for the computer itself.
    const open = routeTable().filter((r) => !closedOnHomeLink(r.path)).map((r) => r.path);
    for (const pathName of ['/api/parent/export', '/api/parent/family/delete/begin', '/api/parent/family/delete/finish', '/api/parent/children/:id/delete/begin', '/api/parent/children/:id/delete/finish', '/api/parent/game-previews', '/api/parent/game-previews/:id/attempts']) {
      assert.ok(closed.some((r) => r.path === pathName), pathName);
    }
    assert.equal(open.filter((p) => /export|delete\/|game-previews/.test(p)).length, 0, 'none of those is left open');
    assert.ok(open.includes('/api/parent/children/:id'), 'a child can still be changed over the link');
    assert.ok(closed.length >= 25);
    for (const r of closed) {
      const pathName = r.path.replace(/:[a-z]+/g, 'x1234567');
      notFound(await phone.request(r.method, pathName, ['GET', 'DELETE'].includes(r.method) ? undefined : {}), `${r.method} ${r.path} over the link`);
      const bare = h.onLink();
      bare.origin = null;
      notFound(await bare.request(r.method, pathName, ['GET', 'DELETE'].includes(r.method) ? undefined : {}), `${r.method} ${r.path} over the link with no origin`);
    }
    assert.equal(routeTable().filter((r) => !closedOnHomeLink(r.path) && /signup|operator|recover$|stripe/.test(r.path)).length, 0, 'nothing of that kind is left open');

    // With no home link at all (a hosted deployment, or the link switched off) none of it exists.
    const off = new DirectBrowser(h.db, h.clock);
    off.cookies = new Map(h.mac.cookies);
    notFound(await off.post('/api/parent/home-link/code'), 'a code with the link off');
    notFound(await off.post('/api/home-link/begin', { code }), 'begin with the link off');
    const stray = new DirectBrowser(h.db, h.clock);
    stray.origin = LINK; stray.api = LINK;
    stray.env = { config: linkConfig };
    notFound(await stray.post('/api/home-link/begin', { code }), 'the link\'s settings without the link');
  } finally { h.db.close(); }
});
