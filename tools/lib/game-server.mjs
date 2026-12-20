import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fromBase64 } from '../../api/src/lessons.js';
import { endsIdle, idleEnded } from '../../api/src/parent-idle.js';

export const DENY_FEATURES = 'accelerometer=(), camera=(), display-capture=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=(), xr-spatial-tracking=()';
const BUNDLE_TYPES = Object.freeze({
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary',
});
const PASS_RE = /^[A-Za-z0-9_-]{32,96}$/;
const THEME_RE = /^t=([a-z0-9-]{1,40})\.([0-9]{1,6})$/;
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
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
  return { pathname: at === -1 ? rawUrl : rawUrl.slice(0, at), query: at === -1 ? null : rawUrl.slice(at + 1) };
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
    'content-type': 'text/plain', 'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
  });
  res.end();
}

export function sendBundleFile(res, method, { bytes, type, csp = null }) {
  const headers = {
    'content-type': type, 'content-length': bytes.length,
    'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
    'permissions-policy': DENY_FEATURES, 'access-control-allow-origin': '*',
    'cross-origin-resource-policy': 'cross-origin', 'cache-control': 'no-store',
  };
  if (csp) headers['content-security-policy'] = csp;
  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : bytes);
}

function readThemeAssetHashes(verDir) {
  const manifestPath = path.join(verDir, 'theme.json');
  if (!existsSync(manifestPath) || !lstatSync(manifestPath).isFile()) return null;
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    return 'invalid';
  }
  if (!parsed || typeof parsed !== 'object' || !parsed.assets || typeof parsed.assets !== 'object') return null;
  const assetHashes = new Map();
  for (const entry of Object.values(parsed.assets)) {
    if (entry && typeof entry.path === 'string' && typeof entry.sha256 === 'string') {
      assetHashes.set(entry.path, entry.sha256);
    }
  }
  return assetHashes;
}

function collectThemeFiles(verDir, assetHashes) {
  const files = new Map();
  const walk = (dir, prefix = '') => {
    for (const name of readdirSync(dir).sort()) {
      const rel = prefix ? `${prefix}/${name}` : name;
      const full = path.join(dir, name);
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) { walk(full, rel); continue; }
      if (!stat.isFile() || !Object.hasOwn(BUNDLE_TYPES, path.extname(name))) continue;
      const bytes = readFileSync(full);
      const actualSha = sha256(bytes);
      const expectedSha = rel === 'theme.json'
        ? actualSha
        : (assetHashes ? assetHashes.get(rel) ?? null : actualSha);
      if (!expectedSha || actualSha !== expectedSha) continue;
      files.set(rel, { full, expectedSha, type: BUNDLE_TYPES[path.extname(name)] });
    }
  };
  walk(verDir);
  return files;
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
      const assetHashes = readThemeAssetHashes(verDir);
      if (assetHashes === 'invalid') continue;
      themes.set(`${id}.${Number(vm[1])}`, collectThemeFiles(verDir, assetHashes));
    }
  }
  return themes;
}

function readVerifiedThemeFile(asset) {
  if (!asset) return null;
  try {
    if (!existsSync(asset.full) || !lstatSync(asset.full).isFile()) return null;
    const bytes = readFileSync(asset.full);
    if (sha256(bytes) !== asset.expectedSha) return null;
    return { bytes, type: asset.type };
  } catch {
    return null;
  }
}

function createStoredLoader(db) {
  return (gameId, version, filePath, expectedManifestSha = null) => {
    const game = db.sqlite.prepare(
      'SELECT state, manifest, manifest_sha256 FROM library_game WHERE game_id = ? AND version = ?',
    ).get(gameId, version);
    if (!game) return null;
    if (sha256(Buffer.from(game.manifest, 'utf8')) !== game.manifest_sha256) return null;
    if (expectedManifestSha && game.manifest_sha256 !== expectedManifestSha) return null;
    if (!expectedManifestSha && game.state !== 'released') return null;
    let manifest;
    try { manifest = JSON.parse(game.manifest); } catch { return null; }
    const listed = (Array.isArray(manifest.files) && manifest.files.some((f) => f.path === filePath))
      || (Array.isArray(manifest.engines) && manifest.engines.some((e) => e.file === filePath));
    if (!listed) return null;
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
  };
}

function createDraftValidator(db, config, now) {
  return (passToken) => {
    if (!PASS_RE.test(passToken)) return null;
    const currentNow = now();
    const pass = db.sqlite.prepare(
      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND revoked_at IS NULL AND expires_at > ?',
    ).get(sha256Hex(passToken), currentNow);
    if (!pass) return null;
    const sess = db.sqlite.prepare(
      "SELECT rowid, role, created_at, expires_at, COALESCE(active_at, created_at) AS active_at FROM session WHERE token_hash = ? AND role = 'operator'",
    ).get(pass.session_token_hash);
    if (!sess || sess.expires_at <= currentNow) return null;
    if (endsIdle(sess.role) && idleEnded({ now: currentNow, config }, sess.active_at)) return null;
    const newer = db.sqlite.prepare(
      "SELECT 1 FROM session WHERE role = 'operator' AND token_hash <> ? AND (created_at > ? OR (created_at = ? AND rowid > ?))",
    ).get(pass.session_token_hash, sess.created_at, sess.created_at, sess.rowid);
    return newer ? null : pass;
  };
}

function createResumeValidator(db, now) {
  return (passToken) => {
    if (!PASS_RE.test(passToken)) return null;
    const currentNow = now();
    return db.sqlite.prepare(
      `SELECT p.game_id, p.game_version, p.manifest_sha256, p.theme_id, p.theme_version
         FROM child_game_resume_pass p
         JOIN child_game_sitting sit
           ON sit.id = p.sitting_id
          AND sit.family_id = p.family_id
          AND sit.child_id = p.child_id
          AND sit.game_id = p.game_id
          AND sit.game_version = p.game_version
          AND sit.manifest_sha256 = p.manifest_sha256
          AND sit.theme_id IS p.theme_id
          AND sit.theme_version IS p.theme_version
          AND sit.finished = 0
          AND sit.ended_at IS NULL
         JOIN session s
           ON s.token_hash = p.session_token_hash
          AND s.role = 'student'
          AND s.expires_at > ?
          AND s.family_id = p.family_id
          AND s.child_id = p.child_id
         JOIN device d
           ON d.id = s.device_id
          AND d.family_id = s.family_id
          AND d.revoked_at IS NULL
         JOIN library_game g
           ON g.game_id = p.game_id
          AND g.version = p.game_version
          AND g.manifest_sha256 = p.manifest_sha256
          AND g.state IN ('released', 'withdrawn')
        WHERE p.pass_hash = ?
          AND p.revoked_at IS NULL
          AND p.expires_at > ?`,
    ).get(currentNow, sha256Hex(passToken), currentNow) ?? null;
  };
}

/** Create the 127.0.0.1 game server handler for released bundles, released theme kits, draft passes, and withdrawn-game resume passes. */
export function createAppGameServer({ db, config, siteOrigin, now = Date.now, themesDir }) {
  const themeAssets = loadThemeAssets(themesDir);
  const loadStoredGameFile = createStoredLoader(db);
  const validDraftPass = createDraftValidator(db, config, now);
  const validResumePass = createResumeValidator(db, now);
  let origin = '';

  const themeUrlFor = (query, isEntry, pinnedTheme = null) => {
    if (query !== null) {
      if (!isEntry) return undefined;
      const parsed = parseThemeQuery(query, (k) => themeAssets.has(k));
      if (!parsed) return undefined;
      if (pinnedTheme && (parsed.id !== pinnedTheme.id || parsed.version !== pinnedTheme.version)) return undefined;
      return `${origin}/t/${parsed.id}/${parsed.version}/`;
    }
    if (isEntry && pinnedTheme?.id && pinnedTheme?.version && themeAssets.has(`${pinnedTheme.id}.${pinnedTheme.version}`)) {
      return `${origin}/t/${pinnedTheme.id}/${pinnedTheme.version}/`;
    }
    return null;
  };

  function handleRequest(req, res) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendPlainRefusal(res, 405);
    const { pathname, query } = splitRequestUrl(req.url);
    if (!cleanPathname(pathname)) return sendPlainRefusal(res, 404);

    const themeMatch = /^\/t\/([a-z0-9-]{1,40})\/([0-9]{1,6})\/(.+)$/.exec(pathname);
    if (themeMatch) {
      if (query !== null) return sendPlainRefusal(res, 404);
      const map = themeAssets.get(`${themeMatch[1]}.${themeMatch[2]}`);
      if (!map || (map.has('theme.json') && !readVerifiedThemeFile(map.get('theme.json')))) return sendPlainRefusal(res, 404);
      const asset = readVerifiedThemeFile(map.get(themeMatch[3]));
      return asset ? sendBundleFile(res, req.method, asset) : sendPlainRefusal(res, 404);
    }

    const pubMatch = /^\/b\/([a-z0-9][a-z0-9-]{0,39})\/([0-9]{1,6})\/(.+)$/.exec(pathname);
    if (pubMatch) {
      const version = Number(pubMatch[2]);
      const file = Number.isInteger(version) && version >= 1 ? loadStoredGameFile(pubMatch[1], version, pubMatch[3]) : null;
      const themeUrl = file ? themeUrlFor(query, file.entry) : undefined;
      if (!file || themeUrl === undefined) return sendPlainRefusal(res, 404);
      const csp = file.entry ? bundleCsp({ baseUrl: `${origin}/b/${pubMatch[1]}/${version}/`, themeUrl, policy: file.policy, framedBy: [siteOrigin] }) : null;
      return sendBundleFile(res, req.method, { bytes: file.bytes, type: file.type, csp });
    }

    const draftMatch = /^\/draft\/([A-Za-z0-9_-]{32,96})\/(.+)$/.exec(pathname);
    if (draftMatch) {
      const pass = validDraftPass(draftMatch[1]);
      const file = pass ? loadStoredGameFile(pass.game_id, pass.game_version, draftMatch[2], pass.manifest_sha256) : null;
      const pinned = pass?.theme_id && pass?.theme_version ? { id: pass.theme_id, version: pass.theme_version } : { id: null, version: null };
      const themeUrl = file ? themeUrlFor(query, file.entry, pinned) : undefined;
      if (!file || themeUrl === undefined) return sendPlainRefusal(res, 404);
      const csp = file.entry ? bundleCsp({ baseUrl: `${origin}/draft/${draftMatch[1]}/`, themeUrl, policy: file.policy, framedBy: [siteOrigin] }) : null;
      return sendBundleFile(res, req.method, { bytes: file.bytes, type: file.type, csp });
    }

    const resumeMatch = /^\/resume\/([A-Za-z0-9_-]{32,96})\/(.+)$/.exec(pathname);
    if (resumeMatch) {
      const pass = validResumePass(resumeMatch[1]);
      const file = pass ? loadStoredGameFile(pass.game_id, pass.game_version, resumeMatch[2], pass.manifest_sha256) : null;
      const pinned = pass?.theme_id && pass?.theme_version ? { id: pass.theme_id, version: pass.theme_version } : { id: null, version: null };
      const themeUrl = file ? themeUrlFor(query, file.entry, pinned) : undefined;
      if (!file || themeUrl === undefined) return sendPlainRefusal(res, 404);
      const csp = file.entry ? bundleCsp({ baseUrl: `${origin}/resume/${resumeMatch[1]}/`, themeUrl, policy: file.policy, framedBy: [siteOrigin] }) : null;
      return sendBundleFile(res, req.method, { bytes: file.bytes, type: file.type, csp });
    }

    return sendPlainRefusal(res, 404);
  }

  return {
    handleRequest,
    setOrigin(nextOrigin) { origin = nextOrigin; },
    themeExists(id, version) { return themeAssets.has(`${id}.${version}`); },
    themeFiles(id, version) {
      const map = themeAssets.get(`${id}.${version}`);
      return map ? [...map.keys()].filter((k) => k !== 'theme.json') : [];
    },
  };
}
