// The published site names its API host in two files. If only one is changed, the browser's
// Content-Security-Policy blocks every API call. These checks catch a half-done change of address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateConfig } from '../../api/src/config.js';

const read = (rel) => readFileSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url)), 'utf8');

const apiOrigin = () => {
  const found = /^export const API_ORIGIN = '([^']*)';$/m.exec(read('site/config.js'));
  assert.ok(found, 'site/config.js declares API_ORIGIN as a quoted string');
  return found[1];
};

const cspDirectives = () => {
  const html = read('site/index.html');
  const metas = html.match(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/g) ?? [];
  assert.equal(metas.length, 1, 'site/index.html has exactly one Content-Security-Policy');
  return /content="([^"]*)"/.exec(metas[0])[1].split(';').map((d) => d.trim().split(/\s+/));
};

const directiveSources = (name) => {
  const found = cspDirectives().filter((d) => d[0] === name);
  assert.equal(found.length, 1, `the policy has exactly one ${name}`);
  return found[0].slice(1);
};

// The address the owner chose. Stated here on its own, so that both files going back to an old
// address together is caught as well as one of them going back alone.
const INTENDED_API_ORIGIN = 'https://api.gekedu.com';

test('site/config.js names the intended https API origin', () => {
  const origin = apiOrigin();
  assert.equal(origin, INTENDED_API_ORIGIN);
  const url = new URL(origin);
  assert.equal(url.origin, origin, 'an origin only, with no path or trailing slash');
  assert.equal(url.protocol, 'https:');
});

test('the Content-Security-Policy in site/index.html allows the API host of site/config.js and nothing unexpected', () => {
  const sources = directiveSources('connect-src');
  assert.ok(sources.includes(apiOrigin()), `connect-src ${JSON.stringify(sources)} must list ${apiOrigin()}`);
  // The whole list, in order: the site itself, the API, and any port of this computer for local use.
  assert.deepEqual(sources, ["'self'", INTENDED_API_ORIGIN, 'http://localhost:*']);
  // Narration playback (Q5, Ace #4820 Option B): credentialed fetch() + blob: only; img-src stays 'self' data:.
  assert.deepEqual(directiveSources('media-src'), ['blob:']);
  assert.deepEqual(directiveSources('img-src'), ["'self'", 'data:']);
});

test('the API host is on the same domain as the site, so SameSite=Lax cookies are sent', () => {
  const apiHost = new URL(apiOrigin()).hostname;
  assert.ok(apiHost.startsWith('api.'), 'the API host is api.<site domain>');
  const siteHost = apiHost.slice('api.'.length);
  const c = validateConfig({ SITE_ORIGINS: `https://${siteHost},https://www.${siteHost}` });
  assert.equal(c.rpId, siteHost);
  assert.ok(apiHost.endsWith(`.${c.rpId}`));
});
