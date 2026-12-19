// The home Wi-Fi link's settings and its door (docs/HOME_WIFI.md). Off unless all of its settings are
// given. Nothing here opens a listener; tools/dev-server.mjs does, with what this file returns.
//
//   GEK_WIFI_HOST     this computer's name on the home network, e.g. family-mac.local
//   GEK_WIFI_ADDRESS  this computer's private IPv4 address on the home network, e.g. 192.168.1.20
//   GEK_WIFI_CERT     absolute path of the certificate for that name (PEM)
//   GEK_WIFI_KEY      absolute path of its private key (PEM), readable by this account only
//   GEK_WIFI_PORT     optional, 8443 unless given
import { createPrivateKey, X509Certificate } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import path from 'node:path';

const NAMES = ['GEK_WIFI_HOST', 'GEK_WIFI_ADDRESS', 'GEK_WIFI_CERT', 'GEK_WIFI_KEY'];
const HOST_NAME = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.local$/;

/** The four numbers of an IPv4 address written the plain way, as one number; null for anything else. */
export function ipv4(text) {
  const parts = typeof text === 'string' ? text.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/) : null;
  if (!parts) return null;
  const numbers = parts.slice(1).map(Number);
  if (numbers.some((n, i) => n > 255 || String(n) !== parts[i + 1])) return null;
  return numbers.reduce((sum, n) => sum * 256 + n, 0);
}

const within = (address, base, bits) => Math.floor(address / 2 ** (32 - bits)) === Math.floor(ipv4(base) / 2 ** (32 - bits));
/** 10.x.x.x, 172.16-31.x.x or 192.168.x.x: an address that only exists inside a home or office network. */
export const isPrivate = (text) => {
  const address = ipv4(text);
  return address !== null && (within(address, '10.0.0.0', 8) || within(address, '172.16.0.0', 12) || within(address, '192.168.0.0', 16));
};

/** True if `peer` is an IPv4 address on the same network as `address`, by that network's mask. */
export function sameNetwork(peer, address, netmask) {
  const [p, a, m] = [ipv4(peer), ipv4(address), ipv4(netmask)];
  if (p === null || a === null || m === null || m === 0) return false;
  // Whole numbers up to 2^32: the bitwise operators would make them negative, so the comparison is by octet.
  const octet = (n, i) => Math.floor(n / 256 ** (3 - i)) % 256;
  return [0, 1, 2, 3].every((i) => (octet(p, i) & octet(m, i)) === (octet(a, i) & octet(m, i)));
}

function fileProblem(value, name, what) {
  if (!path.isAbsolute(value)) return `${name} must be the absolute path of ${what}`;
  let stat;
  try { stat = statSync(value); } catch { return `${name}: there is no file at that path`; }
  return stat.isFile() ? null : `${name} is not a file`;
}

function certificateProblems({ certFile, keyFile, host, now }) {
  let cert;
  let key;
  try { cert = new X509Certificate(readFileSync(certFile)); } catch { return ['GEK_WIFI_CERT is not a certificate (PEM)']; }
  try { key = createPrivateKey(readFileSync(keyFile)); } catch { return ['GEK_WIFI_KEY is not a private key (PEM)']; }
  const problems = [];
  if (!cert.checkPrivateKey(key)) problems.push('GEK_WIFI_KEY is not the key of the certificate in GEK_WIFI_CERT');
  // The name must be among the certificate's own alternative names; a subject name alone is not read.
  if (cert.checkHost(host, { subject: 'never', wildcards: false }) !== host) problems.push(`the certificate in GEK_WIFI_CERT is not for ${host}`);
  if (Date.parse(cert.validFrom) > now || Date.parse(cert.validTo) <= now) problems.push('the certificate in GEK_WIFI_CERT is not valid today');
  return problems;
}

/**
 * The home Wi-Fi link's settings, checked: null when none is given (the link is off), an object when
 * all are right. Anything else throws one Error that lists every problem; nothing is ever half on.
 *
 * `loopbackForTests` lets the automated tests use 127.0.0.1 and port 0, so that no test ever listens
 * on a real network. It is never set by `npm start`.
 */
export function readWifiSettings(env, { interfaces = networkInterfaces(), now = Date.now(), loopbackForTests = false } = {}) {
  const given = [...NAMES, 'GEK_WIFI_PORT'].filter((name) => String(env[name] ?? '').trim() !== '');
  if (given.length === 0) return null;
  const value = Object.fromEntries([...NAMES, 'GEK_WIFI_PORT'].map((name) => [name, String(env[name] ?? '').trim()]));
  const problems = NAMES.filter((name) => value[name] === '').map((name) => `${name} is missing (the home Wi-Fi link needs all of ${NAMES.join(', ')})`);

  const host = value.GEK_WIFI_HOST;
  if (host !== '' && !HOST_NAME.test(host)) problems.push('GEK_WIFI_HOST must be this computer\'s name on the home network, in small letters, ending in .local (for example family-mac.local)');

  const address = value.GEK_WIFI_ADDRESS;
  let netmask = null;
  if (address !== '') {
    const loopback = loopbackForTests && address === '127.0.0.1';
    if (!loopback && !isPrivate(address)) {
      problems.push('GEK_WIFI_ADDRESS must be a private home-network address (10.x.x.x, 172.16-31.x.x or 192.168.x.x)');
    } else {
      const own = Object.values(interfaces).flat().find((i) => i && i.family === 'IPv4' && i.address === address && (loopback || !i.internal));
      if (!own) problems.push(`GEK_WIFI_ADDRESS ${address} is not an address of this computer right now`);
      else netmask = own.netmask;
    }
  }

  const port = value.GEK_WIFI_PORT === '' ? 8443 : Number(value.GEK_WIFI_PORT);
  if (!Number.isInteger(port) || port > 65535 || (port < 1024 && !(loopbackForTests && port === 0))) {
    problems.push('GEK_WIFI_PORT must be a port number from 1024 to 65535');
  }

  const files = [['GEK_WIFI_CERT', 'the certificate file'], ['GEK_WIFI_KEY', 'the private key file']]
    .filter(([name]) => value[name] !== '').map(([name, what]) => fileProblem(value[name], name, what)).filter(Boolean);
  problems.push(...files);
  if (files.length === 0 && value.GEK_WIFI_CERT !== '' && value.GEK_WIFI_KEY !== '') {
    if ((statSync(value.GEK_WIFI_KEY).mode & 0o077) !== 0) problems.push('GEK_WIFI_KEY can be read by other accounts on this computer; make it readable by you only (chmod 600)');
    if (host !== '' && HOST_NAME.test(host)) problems.push(...certificateProblems({ certFile: value.GEK_WIFI_CERT, keyFile: value.GEK_WIFI_KEY, host, now }));
  }

  if (problems.length) throw new Error(`The home Wi-Fi link is not set up correctly:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  return Object.freeze({ host, address, netmask, port, cert: readFileSync(value.GEK_WIFI_CERT), key: readFileSync(value.GEK_WIFI_KEY) });
}

/**
 * The door of the home link. Returns null for a request that may come in, or { status, text } for
 * one that is turned away: a caller from outside the home network, or one that did not ask for this
 * computer by its exact name and port.
 */
export function wifiDoor({ host, address, netmask, port }) {
  const wanted = `${host}:${port}`;
  return (req) => {
    if (!sameNetwork(req.socket.remoteAddress, address, netmask)) return { status: 403, text: 'not on the home network' };
    if (req.headers.host !== wanted) return { status: 421, text: 'wrong host' };
    return null;
  };
}
