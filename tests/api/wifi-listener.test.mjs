// CL-10: the home Wi-Fi link as the real server offers it. The link listens on 127.0.0.1 only
// (GEK_TEST_WIFI_LOOPBACK), with a certificate made for this test: no real network, name or device.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runServer } from '../helpers/server.mjs';
import { Browser, openSignup, signUp } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { makeCertificate, wifiEnv, wifiRequest, WIFI_HOST } from '../helpers/wifi.mjs';

const dir = mkdtempSync(path.join(tmpdir(), 'gek-wifi-api-'));
const files = makeCertificate(dir);
let server;
test.before(async () => { server = await runServer({ env: wifiEnv(files) }); });
test.after(async () => { await server?.stop(); rmSync(dir, { recursive: true, force: true }); });
/** Try to start with these settings. Returns what the refused start said and what it left in its data folder. */
const exitOf = async (env) => {
  const data = mkdtempSync(path.join(dir, 'data-'));
  let started = null;
  try {
    started = await runServer({ env, args: ['--site-port', '0', '--api-port', '0', '--data', data] });
  } catch (err) {
    return { code: Number(/server exited with code (\d+)/.exec(err.message)?.[1]), output: err.message, left: readdirSync(data) };
  }
  await started.stop();
  throw new Error('the server started');
};

test('L1: without its settings the server has no home link, exactly as before', async () => {
  const plain = await runServer();
  try {
    assert.equal('wifiOrigin' in plain, false);
    assert.doesNotMatch(plain.output(), /Wi-Fi/);
  } finally { await plain.stop(); }
});

test('L2: with its settings the link serves the site and the API as one origin, by its exact name only', async () => {
  const port = new URL(server.wifiOrigin).port;
  assert.equal(server.wifiOrigin, `https://${WIFI_HOST}:${port}`);
  const page = await wifiRequest(server, files, '/');
  assert.equal(page.status, 200);
  assert.match(page.headers['content-type'], /text\/html/);
  // The game server is on the computer alone: the link's pages are given no game address, and its play page may frame nothing.
  assert.equal((await wifiRequest(server, files, '/config.js')).text, `export const API_ORIGIN = ${JSON.stringify(server.wifiOrigin)};\nexport const GAME_ORIGIN = null;\n`);
  const play = await wifiRequest(server, files, '/play.html?b=any-game.1');
  assert.equal(play.status, 200);
  assert.match(play.headers['content-security-policy'], /frame-src 'none';/);
  assert.match(play.headers['content-security-policy'], new RegExp(`connect-src 'self' ${server.wifiOrigin};`));
  assert.deepEqual((await wifiRequest(server, files, '/api/health')).json, { ok: true });
  // The computer's own two addresses are as they were.
  assert.equal(await (await fetch(`${server.siteOrigin}/config.js`)).text(), `export const API_ORIGIN = ${JSON.stringify(server.apiOrigin)};\nexport const GAME_ORIGIN = ${JSON.stringify(server.gameOrigin)};\n`);
  assert.match((await fetch(`${server.siteOrigin}/play.html?b=any-game.1`)).headers.get('content-security-policy'), new RegExp(`connect-src 'self' ${server.apiOrigin}; frame-src ${server.gameOrigin}/b/any-game/1/`));
  assert.equal((await fetch(`${server.apiOrigin}/api/health`)).status, 200);

  for (const host of [`127.0.0.1:${port}`, `localhost:${port}`, WIFI_HOST, `${WIFI_HOST}:8443`, `evil.example:${port}`, `${WIFI_HOST.toUpperCase()}:${port}`]) {
    for (const pathName of ['/', '/config.js', '/api/health']) {
      const res = await wifiRequest(server, files, pathName, { host });
      assert.deepEqual([res.status, res.text], [421, 'wrong host'], `${host} ${pathName}`);
    }
  }
  // Not over plain HTTP.
  await assert.rejects(new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: '/api/health', headers: { host: `${WIFI_HOST}:${port}` } }, (res) => { res.resume(); res.on('end', () => (res.statusCode === 200 ? resolve() : reject(new Error(`status ${res.statusCode}`)))); }).on('error', reject);
  }));
});

test('L3: over the real link a parent\'s code adds a phone, and joining, the operator and recovery are not there', async () => {
  const origin = server.wifiOrigin;
  await openSignup(new Browser(server));
  const mac = new Browser(server);
  await signUp(mac, new SoftAuthenticator());
  const made = await mac.post('/api/parent/home-link/code');
  assert.equal(made.status, 200, JSON.stringify(made.json));
  assert.equal(made.json.link, origin);
  assert.doesNotMatch(server.output(), new RegExp(made.json.code), 'the code is not printed by the server');

  const post = (pathName, body, headers = {}) => wifiRequest(server, files, pathName, { method: 'POST', body, headers: { origin, ...headers } });
  for (const pathName of ['/api/signup/begin', '/api/operator/login/begin', '/api/operator/setup/begin', '/api/parent/recover', '/api/parent/home-link/code', '/api/stripe/webhook', '/api/parent/family/delete/begin', '/api/parent/children/x1234567/delete/begin', '/api/parent/game-previews']) {
    assert.deepEqual([(await post(pathName, {})).status, (await post(pathName, {})).json], [404, { error: 'not_found' }], pathName);
  }
  assert.deepEqual([(await wifiRequest(server, files, '/api/parent/export')).status, (await mac.get('/api/parent/export')).status], [404, 200], 'the family\'s data is downloaded on the computer only');
  assert.equal((await post('/api/home-link/begin', { code: made.json.code }, { origin: server.siteOrigin })).json.error, 'origin_not_allowed');
  assert.equal((await mac.post('/api/home-link/begin', { code: made.json.code })).status, 404, 'not on the computer\'s own address');

  const begin = await post('/api/home-link/begin', { code: made.json.code });
  assert.equal(begin.status, 200, begin.text);
  assert.equal(begin.json.publicKey.rp.id, WIFI_HOST);
  const credential = await new SoftAuthenticator().create(begin.json.publicKey, origin);
  const finish = await post('/api/home-link/finish', { code: made.json.code, challengeId: begin.json.challengeId, credential });
  assert.equal(finish.status, 200, finish.text);
  const cookie = finish.headers['set-cookie'].find((line) => line.startsWith('gek_s='));
  assert.match(cookie, /; Secure/);
  const me = await wifiRequest(server, files, '/api/parent/me', { headers: { cookie: cookie.split(';')[0] } });
  assert.equal(me.json.family, mac.familyId);
  assert.equal((await mac.get('/api/parent/me')).status, 200, 'the parent on the computer is still signed in');
  assert.equal((await post('/api/home-link/begin', { code: made.json.code })).json.error, 'code_invalid', 'the code worked once');
});

test('L4: a wrong or partial setting, or payments switched on, stops the start and changes nothing', async () => {
  const partial = await exitOf({ GEK_WIFI_HOST: WIFI_HOST });
  assert.equal(partial.code, 2);
  assert.match(partial.output, /GEK_WIFI_ADDRESS is missing[\s\S]*GEK_WIFI_CERT is missing[\s\S]*GEK_WIFI_KEY is missing[\s\S]*Nothing was changed/);
  assert.deepEqual(partial.left, [], 'no lock, lease or database was made');

  const real = await exitOf({ ...wifiEnv(files), GEK_WIFI_ADDRESS: '8.8.8.8' });
  assert.equal(real.code, 2);
  assert.match(real.output, /must be a private home-network address/);
  // Loopback is refused unless the tests' own switch is on.
  const loop = await exitOf({ ...wifiEnv(files), GEK_TEST_WIFI_LOOPBACK: '' });
  assert.equal(loop.code, 2);
  assert.match(loop.output, /must be a private home-network address/);

  const paying = await exitOf({ ...wifiEnv(files), BILLING: 'test', STRIPE_SECRET_KEY: 'sk_test_abc', STRIPE_WEBHOOK_SECRET: 'whsec_abc', STRIPE_PRICE: 'price_abc' });
  assert.equal(paying.code, 2);
  assert.match(paying.output, /cannot be on while payments are on/);
  assert.equal(paying.left.includes('gek.sqlite'), false, 'the database was not made');
});

test('L5: stopping the server closes the link with it', async () => {
  const s = await runServer({ env: wifiEnv(files) });
  const dataDir = s.dataDir;
  assert.equal((await wifiRequest(s, files, '/api/health')).status, 200);
  await s.stop();
  await assert.rejects(wifiRequest(s, files, '/api/health'), /ECONNREFUSED/);
  assert.equal(existsSync(dataDir), false);
});
