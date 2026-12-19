// The home Wi-Fi link's listener, opened by tools/dev-server.mjs when the link's settings are given
// (docs/HOME_WIFI.md). One HTTPS listener on the home network's address only, in the server's own
// process, behind the door of wifi-link.mjs from the first moment it listens.
import https from 'node:https';
import { createHomeLinkCodes } from '../../api/src/home-link.js';
import { readWifiSettings, wifiDoor } from './wifi-link.mjs';

/**
 * The link's settings, or null when none is given; throws when they are wrong or incomplete.
 * Tests only, never `npm start`: GEK_TEST_WIFI_LOOPBACK lets the link listen on this computer alone.
 */
export const wifiFromEnvironment = (env) => readWifiSettings(env, { loopbackForTests: Boolean(env.GEK_TEST_CONTROL) && env.GEK_TEST_WIFI_LOOPBACK === '1' });

const plain = (res, status, text) => { res.writeHead(status, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end(text); };

/**
 * Open the link's listener. Until `serve` is called it answers 503.
 * @param {(server: object, port: number, name: string, host: string) => Promise<number>} listen
 */
export async function openWifiLink(wifi, listen) {
  let handler = (req, res) => plain(res, 503, 'starting');
  let door = () => ({ status: 503, text: 'starting' });
  const server = https.createServer({ cert: wifi.cert, key: wifi.key, minVersion: 'TLSv1.2' }, (req, res) => {
    const refused = door(req);
    return refused ? plain(res, refused.status, refused.text) : handler(req, res);
  });
  const port = await listen(server, wifi.port, 'home Wi-Fi', wifi.address);
  const origin = `https://${wifi.host}:${port}`;
  door = wifiDoor({ ...wifi, port });
  // Codes for adding a phone or tablet are kept in this process only (api/src/home-link.js).
  const codes = createHomeLinkCodes();
  return {
    server,
    origin,
    /** The link's own settings: its one exact origin, passkeys for its own name, no joining, no payments. */
    settings: (shared) => ({ ...shared, BILLING: 'off', SITE_ORIGINS: origin, SIGNUP: 'closed' }),
    /** What the API is told on each side (`env.homeLink`). */
    onComputer: { codes, origin, here: false },
    overLink: { codes, origin, here: true },
    /** Site and API are one origin over the link. */
    serve(site, api) { handler = (req, res) => (req.url.startsWith('/api/') ? api : site)(req, res); },
  };
}
