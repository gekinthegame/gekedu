// CL-10: the home Wi-Fi link's settings and its door (tools/lib/wifi-link.mjs). No listener is opened.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ipv4, isPrivate, readWifiSettings, sameNetwork, wifiDoor } from '../../tools/lib/wifi-link.mjs';
import { makeCertificate } from '../helpers/wifi.mjs';

const dir = mkdtempSync(path.join(tmpdir(), 'gek-wifi-unit-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const files = makeCertificate(dir, 'family-mac.local');
const HOME = { en0: [{ family: 'IPv6', address: 'fe80::1', netmask: 'ffff:ffff:ffff:ffff::', internal: false }, { family: 'IPv4', address: '192.168.1.20', netmask: '255.255.255.0', internal: false }], lo0: [{ family: 'IPv4', address: '127.0.0.1', netmask: '255.0.0.0', internal: true }] };
const good = { GEK_WIFI_HOST: 'family-mac.local', GEK_WIFI_ADDRESS: '192.168.1.20', GEK_WIFI_CERT: files.cert, GEK_WIFI_KEY: files.key };
const read = (env, options = {}) => readWifiSettings(env, { interfaces: HOME, ...options });
const refused = (env, pattern, options) => assert.throws(() => read(env, options), pattern);

test('W1: with no setting the link is off, and with every setting right it is on', () => {
  assert.equal(read({}), null);
  assert.equal(read({ GEK_WIFI_HOST: '  ', GEK_WIFI_PORT: '' }), null);
  const on = read(good);
  assert.deepEqual([on.host, on.address, on.netmask, on.port], ['family-mac.local', '192.168.1.20', '255.255.255.0', 8443]);
  assert.ok(Object.isFrozen(on));
  assert.equal(read({ ...good, GEK_WIFI_PORT: '9443' }).port, 9443);
});

test('W1: some settings without the others are refused, naming every missing one; the link is never half on', () => {
  for (const name of Object.keys(good)) {
    const partial = { ...good };
    delete partial[name];
    refused(partial, new RegExp(`${name} is missing`));
  }
  refused({ GEK_WIFI_PORT: '8443' }, /GEK_WIFI_HOST is missing[\s\S]*GEK_WIFI_ADDRESS is missing[\s\S]*GEK_WIFI_CERT is missing[\s\S]*GEK_WIFI_KEY is missing/);
});

test('W2: only this computer\'s own private home-network address is accepted', () => {
  for (const address of ['8.8.8.8', '0.0.0.0', '127.0.0.1', '169.254.3.4', '172.32.0.1', '192.169.1.1', '192.168.1.020', '192.168.1', '::1', 'family-mac.local']) {
    refused({ ...good, GEK_WIFI_ADDRESS: address }, /must be a private home-network address/);
  }
  refused({ ...good, GEK_WIFI_ADDRESS: '192.168.1.21' }, /is not an address of this computer right now/);
  refused({ ...good, GEK_WIFI_ADDRESS: '10.0.0.5' }, /is not an address of this computer right now/);
  // Loopback is for the automated tests alone, and only when they say so.
  assert.equal(read({ ...good, GEK_WIFI_ADDRESS: '127.0.0.1', GEK_WIFI_PORT: '0' }, { loopbackForTests: true }).netmask, '255.0.0.0');
  refused({ ...good, GEK_WIFI_PORT: '0' }, /GEK_WIFI_PORT must be/);
});

test('W2: the name must be a plain .local name and the port an ordinary one', () => {
  for (const host of ['family-mac', 'Family-Mac.local', 'a.b.local', 'gekeducation.ninja', '192.168.1.20', '.local', '-x.local', 'x.local:8443']) {
    refused({ ...good, GEK_WIFI_HOST: host }, /GEK_WIFI_HOST must be/);
  }
  for (const port of ['80', '443', '1023', '65536', '84.43', 'https', '-1']) refused({ ...good, GEK_WIFI_PORT: port }, /GEK_WIFI_PORT must be/);
});

test('W3: the certificate and key must be real files, private, for this name, a pair, and valid today', () => {
  refused({ ...good, GEK_WIFI_CERT: 'cert.pem' }, /GEK_WIFI_CERT must be the absolute path/);
  refused({ ...good, GEK_WIFI_KEY: path.join(dir, 'none.pem') }, /GEK_WIFI_KEY: there is no file/);
  refused({ ...good, GEK_WIFI_CERT: dir }, /GEK_WIFI_CERT is not a file/);
  const text = path.join(dir, 'text.pem');
  writeFileSync(text, 'not a certificate', { mode: 0o600 });
  refused({ ...good, GEK_WIFI_CERT: text }, /GEK_WIFI_CERT is not a certificate/);
  refused({ ...good, GEK_WIFI_KEY: text }, /GEK_WIFI_KEY is not a private key/);
  const other = makeCertificate(dir, 'other-mac.local', { name: 'other' });
  refused({ ...good, GEK_WIFI_KEY: other.key }, /is not the key of the certificate/);
  refused({ ...good, GEK_WIFI_CERT: other.cert, GEK_WIFI_KEY: other.key }, /is not for family-mac\.local/);
  refused(good, /is not valid today/, { now: Date.now() + 30 * 24 * 3600 * 1000 });
  refused(good, /is not valid today/, { now: Date.now() - 24 * 3600 * 1000 });
  chmodSync(files.key, 0o644);
  try {
    refused(good, /can be read by other accounts/);
  } finally {
    chmodSync(files.key, 0o600);
  }
  assert.ok(read(good));
});

test('W4: addresses are read strictly, and "the same network" follows the mask', () => {
  assert.equal(ipv4('192.168.1.20'), 3232235796);
  for (const bad of ['192.168.1', '192.168.1.256', '192.168.01.1', ' 192.168.1.1', '::ffff:192.168.1.5', '', null, undefined, 3232235796]) assert.equal(ipv4(bad), null);
  assert.ok(isPrivate('10.1.2.3') && isPrivate('172.16.0.1') && isPrivate('172.31.255.255') && isPrivate('192.168.0.1'));
  assert.ok(!isPrivate('172.15.0.1') && !isPrivate('11.0.0.1') && !isPrivate('100.64.0.1'));
  assert.ok(sameNetwork('192.168.1.77', '192.168.1.20', '255.255.255.0'));
  assert.ok(sameNetwork('10.9.200.1', '10.9.1.1', '255.255.0.0'));
  assert.ok(sameNetwork('192.168.1.129', '192.168.1.200', '255.255.255.128'));
  for (const peer of ['192.168.2.77', '8.8.8.8', '::ffff:192.168.1.77', '::1', undefined, '192.168.1.77 ']) assert.equal(sameNetwork(peer, '192.168.1.20', '255.255.255.0'), false);
  assert.equal(sameNetwork('192.168.1.5', '192.168.1.200', '255.255.255.128'), false);
  assert.equal(sameNetwork('8.8.8.8', '192.168.1.20', '0.0.0.0'), false, 'a mask of nothing admits nobody');
  assert.equal(sameNetwork('192.168.1.77', '192.168.1.20', undefined), false);
});

test('W4: the door turns away callers from outside the home network and requests for any other name', () => {
  const door = wifiDoor({ host: 'family-mac.local', address: '192.168.1.20', netmask: '255.255.255.0', port: 8443 });
  const ask = (remoteAddress, host) => door({ socket: { remoteAddress }, headers: { host } });
  assert.equal(ask('192.168.1.77', 'family-mac.local:8443'), null);
  assert.deepEqual(ask('8.8.8.8', 'family-mac.local:8443'), { status: 403, text: 'not on the home network' });
  assert.deepEqual(ask('192.168.2.77', 'family-mac.local:8443'), { status: 403, text: 'not on the home network' });
  assert.deepEqual(ask(undefined, 'family-mac.local:8443'), { status: 403, text: 'not on the home network' });
  for (const host of ['192.168.1.20:8443', 'family-mac.local', 'family-mac.local:8444', 'evil.example:8443', 'FAMILY-MAC.local:8443', 'localhost:8443', undefined]) {
    assert.deepEqual(ask('192.168.1.77', host), { status: 421, text: 'wrong host' }, String(host));
  }
});
