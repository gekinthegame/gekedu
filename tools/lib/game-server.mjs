// Shared bundle server & security headers (docs/GAME_INTEGRATION_CONTRACT.md section 5 and
// docs/LESSON_FORMAT_L5.md section 4). Used by both tools/dev-server.mjs (from the SQLite store +
// released theme kits) and harness/servers.mjs (from the test registry).
import http from 'node:http';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { TYPES, sha256 } from '../check-bundle.mjs';
import { fromBase64 } from '../../api/src/lessons.js';
import { endsIdle, idleEnded } from '../../api/src/parent-idle.js';

export const DENY_FEATURES = 'accelerometer=(), camera=(), display-capture=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=(), xr-spatial-tracking=()';
const PASS_RE = /^[A-Za-z0-9_-]{32,96}$/;
const THEME_RE = /^t=([a-z0-9-]{1,40})\.([0-9]{1,6})$/;
const sha256Hex = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

export function bundleCsp({ baseUrl, themeUrl = null, policy = [], framedBy = [], includeFrameAncestors = true, sandbox = true }) {
  const both = themeUrl ? `${baseUrl} ${themeUrl}` : baseUrl;
  const extra = (directive) => policy.filter((p) => p.directive === directive).map((p) => ` ${p.source}`).join('');
  return [
    "default-src 'none'",
    `script-src ${baseUrl}`,
    `style-src ${baseUrl}`,
    `img-src ${both}${extra('img-src')}`,
    `font-src ${both}${extra('font-src')}`,
    `media-src ${both}${extra('media-src')}`,
    `connect-src ${both}${extra('connect-src')}`,
    "frame-src 'none'",
    "child-src 'none'",
    "worker-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    ...(includeFrameAncestors ? [`frame-ancestors ${framedBy.join(' ')}`] : []),
    ...(sandbox ? ['sandbox allow-scripts'] : []),
  ].join('; ');
}

export function splitRequestUrl(rawUrl) {
  const at = rawUrl.indexOf('?');
  return {
    pathname: at === -1 ? rawUrl : rawUrl.slice(0, at),
    query: at === -1 ? null : rawUrl.slice(at + 1),
  };
}

export function cleanPathname(pathname) {
  return typeof pathname === 'string' && pathname.length > 0 && !/[%\\]|\/\/|\.\./.test(pathname);
}

export function parseThemeQuery(query, hasTheme) {
  if (query === null) return null;
  const m = THEME_RE.exec(query);
  if (!m) return undefined;
  const key = `${m[1]}.${m[2]}`;
  return hasTheme(key) ? { id: m[1], version: Number(m[2]), key } : undefined;
}

export function sendPlainRefusal(res, status) {
  res.writeHead(status, {
    'content-type': 'text/plain',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store',
  });
  res.end();
}

export function sendBundleFile(res, method, { bytes, type, csp = null }) {
  const headers = {
    'content-type': type,
    'content-length': bytes.length,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'permissions-policy': DENY_FEATURES,
    'access-control-allow-origin': '*',
    'cross-origin-resource-policy': 'cross-origin',
    'cache-control': 'no-store',
  };
  if (csp) headers['content-security-policy'] = csp;
  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : bytes);
}

/** Load released theme files from assets/themes/<id>/<version>/. Never serves unpublished directories. */
export function loadThemeAssets(themesDir) {
  const themes = new Map();
  if (!themesDir || !existsSync(themesDir)) return themes;
  for (const id of readdirSync(themesDir).sort()) {
    const idDir = path.join(themesDir, id);
    if (!lstatSync(idDir).isDirectory()) continue;
    for (const ver of readdirSync(idDir).sort()) {
      const verDir = path.join(idDir, ver);
      const vm = /^v?([0-9]+)$/.exec(ver);
      if (!lstatSync(verDir).isDirectory() || !vm) continue;
      const verNum = String(Number(vm[1]));
      const files = new Map();
      const walk = (dir, prefix = '') => {
        for (const name of readdirSync(dir).sort()) {
          const rel = prefix ? `${prefix}/${name}` : name;
          const full = path.join(dir, name);
          const stat = lstatSync(full);
          if (stat.isSymbolicLink()) continue;
          if (stat.isDirectory()) walk(full, rel);
          else if (stat.isFile() && Object.hasOwn(TYPES, path.extname(name))) {
            files.set(rel, { bytes: readFileSync(full), type: TYPES[path.extname(name)] });
          }
        }
      };
      walk(verDir);
      themes.set(`${id}.${verNum}`, files);
    }
  }
  return themes;
}

/**
 * Create the local game server on 127.0.0.1 for stored released bundles, released theme kits,
 * and revocable operator draft passes (/draft/<pass>/...). Every file's SHA-256 is verified
 * on each read (G11), and draft paths/passes are never echoed into errors or logs (G13).
 */
export function createAppGameServer({ db, config, siteOrigin, now = Date.now, themesDir }) {
  const themeAssets = loadThemeAssets(themesDir);

  function loadStoredGameFile(gameId, version, filePath, expectedManifestSha = null) {
    const game = db.sqlite.prepare(
      'SELECT state, manifest, manifest_sha256 FROM library_game WHERE game_id = ? AND version = ?',
    ).get(gameId, version);
    if (!game) return null;
    if (sha256(Buffer.from(game.manifest, 'utf8')) !== game.manifest_sha256) return null;
    if (expectedManifestSha && game.manifest_sha256 !== expectedManifestSha) return null;
    if (!expectedManifestSha && game.state !== 'released') return null;
    let manifest;
    try { manifest = JSON.parse(game.manifest); } catch { return null; }
    if (!Array.isArray(manifest.files) || !manifest.files.some((f) => f.path === filePath)) return null;
    const row = db.sqlite.prepare(
      `SELECT f.type, f.sha256, c.content
         FROM library_game_file f
         JOIN library_game_content c ON c.sha256 = f.sha256
         WHERE f.game_id = ? AND f.version = ? AND f.path = ?`,
    ).get(gameId, version, filePath);
    if (!row) return null;
    const bytes = fromBase64(row.content);
    if (sha256(bytes) !== row.sha256) return null;
    return { bytes, type: row.type, entry: filePath === (manifest.entry || 'index.html'), policy: manifest.policy ?? [] };
  }

  function validDraftPass(passToken) {
    if (!PASS_RE.test(passToken)) return null;
    const currentNow = now();
    const passHash = sha256Hex(passToken);
    const pass = db.sqlite.prepare(
      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND revoked_at IS NULL AND expires_at > ?',
    ).get(passHash, currentNow);
    if (!pass) return null;
    const sess = db.sqlite.prepare(
      "SELECT rowid, role, created_at, expires_at, COALESCE(active_at, created_at) AS active_at FROM session WHERE token_hash = ? AND role = 'operator'",
    ).get(pass.session_token_hash);
    if (!sess || sess.expires_at <= currentNow) return null;
    if (endsIdle(sess.role) && idleEnded({ now: currentNow, config }, sess.active_at)) return null;
    const newer = db.sqlite.prepare(
      "SELECT 1 FROM session WHERE role = 'operator' AND token_hash <> ? AND (created_at > ? OR (created_at = ? AND rowid > ?))",
    ).get(pass.session_token_hash, sess.created_at, sess.created_at, sess.rowid);
    if (newer) return null;
    return pass;
  }

  let origin = '';
  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendPlainRefusal(res, 405);
    const { pathname, query } = splitRequestUrl(req.url);
    if (!cleanPathname(pathname)) return sendPlainRefusal(res, 404);

    // 1. Public released theme kits: /t/<id>/<version>/<file>
    const themeMatch = /^\/t\/([a-z0-9-]{1,40})\/([0-9]{1,6})\/(.+)$/.exec(pathname);
    if (themeMatch) {
      if (query !== null) return sendPlainRefusal(res, 404);
      const asset = themeAssets.get(`${themeMatch[1]}.${themeMatch[2]}`)?.get(themeMatch[3]);
      if (!asset) return sendPlainRefusal(res, 404);
      return sendBundleFile(res, req.method, asset);
    }

    // 2. Public released game bundles: /b/<gameId>/<version>/<file>
    const pubMatch = /^\/b\/([a-z0-9][a-z0-9-]{0,39})\/([0-9]{1,6})\/(.+)$/.exec(pathname);
    if (pubMatch) {
      const [, gameId, verText, filePath] = pubMatch;
      const version = Number(verText);
      if (!Number.isInteger(version) || version < 1) return sendPlainRefusal(res, 404);
      const file = loadStoredGameFile(gameId, version, filePath);
      if (!file) return sendPlainRefusal(res, 404);
      let themeUrl = null;
      if (query !== null) {
        if (!file.entry) return sendPlainRefusal(res, 404);
        const parsed = parseThemeQuery(query, (k) => themeAssets.has(k));
        if (!parsed) return sendPlainRefusal(res, 404);
        themeUrl = `${origin}/t/${parsed.id}/${parsed.version}/`;
      }
      const csp = file.entry
        ? bundleCsp({ baseUrl: `${origin}/b/${gameId}/${version}/`, themeUrl, policy: file.policy, framedBy: [siteOrigin] })
        : null;
      return sendBundleFile(res, req.method, { bytes: file.bytes, type: file.type, csp });
    }

    // 3. Operator draft preview passes (256-bit bearer pass, SHA-256 stored): /draft/<pass>/<file>
    const draftMatch = /^\/draft\/([A-Za-z0-9_-]{32,96})\/(.+)$/.exec(pathname);
    if (draftMatch) {
      const [, passToken, filePath] = draftMatch;
      const pass = validDraftPass(passToken);
      if (!pass) return sendPlainRefusal(res, 404);
      const file = loadStoredGameFile(pass.game_id, pass.game_version, filePath, pass.manifest_sha256);
      if (!file) return sendPlainRefusal(res, 404);
      let themeUrl = null;
      if (query !== null) {
        if (!file.entry) return sendPlainRefusal(res, 404);
        const parsed = parseThemeQuery(query, (k) => themeAssets.has(k));
        if (!parsed) return sendPlainRefusal(res, 404);
        themeUrl = `${origin}/t/${parsed.id}/${parsed.version}/`;
      } else if (file.entry && pass.theme_id && pass.theme_version && themeAssets.has(`${pass.theme_id}.${pass.theme_version}`)) {
        themeUrl = `${origin}/t/${pass.theme_id}/${pass.theme_version}/`;
      }
      const csp = file.entry
        ? bundleCsp({ baseUrl: `${origin}/draft/${passToken}/`, themeUrl, policy: file.policy, framedBy: [siteOrigin] })
        : null;
      return sendBundleFile(res, req.method, { bytes: file.bytes, type: file.type, csp });
    }

    return sendPlainRefusal(res, 404);
  });

  return {
    server,
    setOrigin(nextOrigin) { origin = nextOrigin; },
    themeExists(id, version) { return themeAssets.has(`${id}.${version}`); },
    themeFiles(id, version) {
      const map = themeAssets.get(`${id}.${version}`);
      return map ? [...map.keys()] : [];
    },
  };
}
