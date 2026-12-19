// Helpers for the home Wi-Fi link's tests. Nothing here listens on a real network: the link under
// test is on 127.0.0.1, and its certificate is made for the test and thrown away with its folder.
import { spawnSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { chmodSync, readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';

export const WIFI_HOST = 'gek-test.local';

/** A self-signed certificate and key for `host` in `dir`. Returns their absolute paths. */
export function makeCertificate(dir, host = WIFI_HOST, { name = 'wifi', days = 2 } = {}) {
  const cert = path.join(dir, `${name}-cert.pem`);
  const key = path.join(dir, `${name}-key.pem`);
  const made = spawnSync('openssl', [
    'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', String(days),
    '-keyout', key, '-out', cert, '-subj', `/CN=${host}`, '-addext', `subjectAltName=DNS:${host}`,
  ], { encoding: 'utf8' });
  if (made.status !== 0) throw new Error(`openssl could not make a test certificate: ${made.stderr}`);
  chmodSync(key, 0o600);
  return { cert, key };
}

/** The settings that switch the link on for a test server, on this computer alone. */
export const wifiEnv = (files, extra = {}) => ({
  GEK_TEST_WIFI_LOOPBACK: '1', GEK_WIFI_HOST: WIFI_HOST, GEK_WIFI_ADDRESS: '127.0.0.1', GEK_WIFI_PORT: '0',
  GEK_WIFI_CERT: files.cert, GEK_WIFI_KEY: files.key, ...extra,
});

/**
 * One request to the link of a running test server, as a device that trusts the test certificate
 * and found the computer by its name. `host` replaces the Host header, to act as a wrong name.
 */
export function wifiRequest(server, files, pathName, { method = 'GET', headers = {}, body, host } = {}) {
  const { port, hostname } = new URL(server.wifiOrigin);
  return new Promise((resolve, reject) => {
    const req = https.request({
      host: '127.0.0.1', port, path: pathName, method, servername: hostname, ca: readFileSync(files.cert),
      headers: { host: host ?? `${hostname}:${port}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch { /* not JSON */ }
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
}

/**
 * Switches that let the tests' own Chrome reach the link on this computer: the test name leads to
 * 127.0.0.1, and this one test certificate (by the fingerprint of its key) counts as trusted.
 */
export function chromeForWifi(files, host = WIFI_HOST) {
  const key = new X509Certificate(readFileSync(files.cert)).publicKey.export({ type: 'spki', format: 'der' });
  return [`--host-resolver-rules=MAP ${host} 127.0.0.1`, `--ignore-certificate-errors-spki-list=${createHash('sha256').update(key).digest('base64')}`];
}
