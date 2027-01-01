// Shared Format 2 story picture lookup table, URL builders, and dual-motion-gated ambient layer.
// The single copy of KIT_ROLE_FILES in site/: exact camelCase kit roles are kept as received and
// only ever looked up here; player-safe ids use the file name without its extension (spec v2 5.3).

export const KIT_ROLE_FILES = Object.freeze({
  backdrop: 'backdrop.webp',
  cardBanner: 'card-banner.webp',
  guideIdle: 'guide-idle.png',
  guideEncourage: 'guide-encourage.png',
  guideCelebrate: 'guide-celebrate.png',
  badge: 'badge.svg',
  counterToken: 'counter-token.svg',
});

const SAFE_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
const SAFE_PACK_ID = /^(?:k|[1-5])-[a-z0-9][a-z0-9-]{0,40}$/;
const SAFE_STORY_MEDIA = /^\/api\/(?:student|parent)\/story-media\/[A-Za-z0-9%._-]+(?:\/[A-Za-z0-9%._-]+)+$/;
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Whole version number >= 1. */
export const isSafeVersion = (value) => Number.isInteger(value) && value >= 1;

/** File name for an exact kit role, or null if unknown. */
export const kitFileFor = (role) => (typeof role === 'string' && Object.hasOwn(KIT_ROLE_FILES, role) ? KIT_ROLE_FILES[role] : null);

/** Lower-case player-safe id for a kit role (file basename without extension), or null. */
export function kitAssetId(role) {
  const file = kitFileFor(role);
  if (!file) return null;
  const dot = file.lastIndexOf('.');
  return dot > 0 ? file.slice(0, dot) : file;
}

/** Same-origin relative URL for a file inside a pinned theme kit version, or null. */
export function themeAssetUrl(theme, role) {
  if (!theme || typeof theme.themeId !== 'string' || !SAFE_KEY.test(theme.themeId) || !isSafeVersion(theme.version)) return null;
  const file = kitFileFor(role);
  return file ? `themes/${theme.themeId}/v${theme.version}/${file}` : null;
}

/** Same-origin relative URL for a choice picture from either a versioned SVG pack or a theme kit. */
export function choicePictureUrl(picture, choicePictures, theme) {
  if (!picture || typeof picture !== 'object' || typeof picture.key !== 'string') return null;
  if (picture.from === 'pack') {
    if (!choicePictures || typeof choicePictures.packId !== 'string' || !SAFE_PACK_ID.test(choicePictures.packId)) return null;
    if (!isSafeVersion(choicePictures.version) || !SAFE_KEY.test(picture.key)) return null;
    return `choice-icons/${choicePictures.packId}/v${choicePictures.version}/${picture.key}.svg`;
  }
  if (picture.from === 'theme') return themeAssetUrl(theme, picture.key);
  return null;
}

/** The two kinds of file a scene-picture pack may hold. */
const SCENE_PICTURE_TYPES = new Set(['svg', 'webp']);
/** The highest pack version: the version folder has at most six digits (tools/sync-site-pictures.mjs). */
export const MOST_SCENE_PICTURE_VERSION = 999999;

/**
 * Same-origin relative URL for one picture of a lesson's pinned scene-picture pack, or null.
 * Every part is held to a pattern, and nothing from the lesson is used as a free path.
 */
export function scenePictureUrl(picture, scenePictures) {
  if (!picture || typeof picture !== 'object' || !scenePictures || typeof scenePictures !== 'object') return null;
  const { packId, version } = scenePictures;
  if (typeof packId !== 'string' || !SAFE_PACK_ID.test(packId)) return null;
  if (!Number.isInteger(version) || version < 1 || version > MOST_SCENE_PICTURE_VERSION) return null;
  if (typeof picture.key !== 'string' || !SAFE_KEY.test(picture.key)) return null;
  if (typeof picture.type !== 'string' || !SCENE_PICTURE_TYPES.has(picture.type)) return null;
  return `scene-pictures/${packId}/v${version}/${picture.key}.${picture.type}`;
}

/** Resolve a server-provided relative story media clip URL against API_ORIGIN. */
export function resolveClipUrl(clipUrl, apiOrigin = '') {
  if (typeof clipUrl !== 'string' || !SAFE_STORY_MEDIA.test(clipUrl)) return null;
  if (clipUrl.includes('..') || clipUrl.includes('\\')) return null;
  if (typeof apiOrigin !== 'string') return null;
  return `${apiOrigin}${clipUrl}`;
}

/** True when the OS/browser prefers reduced motion. */
export function prefersReducedMotion(win = globalThis.window) {
  try {
    return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

/** Dual motion gate: allowed only when the child/parent toggle is on AND OS reduced motion is off. */
export function isMotionAllowed({ motionPref = true, win = globalThis.window } = {}) {
  return motionPref !== false && !prefersReducedMotion(win);
}

/** Apply the explicit motion class onto the player root without touching focus or recreating controls. */
export function applyMotionState(rootEl, motionOn) {
  if (!rootEl) return;
  const enabled = Boolean(motionOn);
  rootEl.classList?.toggle('story-reduced-motion', !enabled);
  if (rootEl.dataset) rootEl.dataset.motion = enabled ? 'on' : 'off';
}

function svgEl(doc, tag, attrs = {}) {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  return el;
}

function decorateSvg(doc, { width, height, viewBox, className, style }, draw) {
  const svg = svgEl(doc, 'svg', { width, height, viewBox, class: className, 'aria-hidden': 'true', focusable: 'false' });
  if (style && svg.setAttribute) svg.setAttribute('style', style);
  draw(svg);
  return svg;
}

/**
 * Reusable decorative ambient background layer for Format 2 storyboard scenes.
 * Includes swaying foliage, floating light motes, twinkling sparkles, and innocent roaming/peeking
 * critters (.ambient-critter) that pause and hide automatically under the dual motion gate.
 */
export function buildAmbientLayer({ art = null, theme = null, motionOn = true, doc = globalThis.document } = {}) {
  const layer = doc.createElement('div');
  layer.setAttribute('class', 'ambient-layer');
  layer.setAttribute('aria-hidden', 'true');
  if (layer.dataset) {
    layer.dataset.motion = motionOn ? 'on' : 'off';
    if (theme?.themeId && SAFE_KEY.test(theme.themeId)) layer.dataset.theme = theme.themeId;
  }
  const hasSparkle = !art?.motion || art.motion !== 'still';
  if (!hasSparkle) return layer;

  // Swaying foliage (left & right top edges)
  layer.append(decorateSvg(doc, {
    width: 56, height: 56, viewBox: '0 0 64 64',
    className: 'ambient-item ambient-sway', style: 'top:-4px;left:10px;',
  }, (svg) => {
    svg.append(svgEl(doc, 'path', { d: 'M32 2 C22 18 14 34 26 54 C38 40 46 22 32 2 Z', fill: '#4ade80', opacity: '0.78' }));
    svg.append(svgEl(doc, 'path', { d: 'M32 6 L28 50', stroke: '#15803d', 'stroke-width': '2', fill: 'none' }));
  }));

  layer.append(decorateSvg(doc, {
    width: 48, height: 48, viewBox: '0 0 64 64',
    className: 'ambient-item ambient-sway-bottom', style: 'bottom:6px;right:14px;',
  }, (svg) => {
    svg.append(svgEl(doc, 'path', { d: 'M12 58 C18 38 30 22 50 12 C46 32 34 48 12 58 Z', fill: '#86efac', opacity: '0.72' }));
    svg.append(svgEl(doc, 'path', { d: 'M14 56 L46 16', stroke: '#166534', 'stroke-width': '2', fill: 'none' }));
  }));

  // Light motes and sparkles
  layer.append(decorateSvg(doc, {
    width: 28, height: 28, viewBox: '0 0 32 32',
    className: 'ambient-item ambient-twinkle', style: 'top:18%;right:18%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'path', { d: 'M16 2 L19 13 L30 16 L19 19 L16 30 L13 19 L2 16 L13 13 Z', fill: '#fde047', opacity: '0.9' }));
  }));

  layer.append(decorateSvg(doc, {
    width: 22, height: 22, viewBox: '0 0 32 32',
    className: 'ambient-item ambient-float', style: 'top:34%;left:22%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'circle', { cx: 16, cy: 16, r: 9, fill: '#fef9c3', opacity: '0.75' }));
  }));

  layer.append(decorateSvg(doc, {
    width: 24, height: 24, viewBox: '0 0 32 32',
    className: 'ambient-item ambient-drift', style: 'top:24%;left:48%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'circle', { cx: 16, cy: 16, r: 7, fill: '#bae6fd', opacity: '0.7' }));
  }));

  // Innocent surprise critters: hidden automatically when motion is reduced or off.
  layer.append(decorateSvg(doc, {
    width: 30, height: 30, viewBox: '0 0 36 36',
    className: 'ambient-item ambient-peek ambient-critter', style: 'top:-2px;right:30%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'line', { x1: 18, y1: 0, x2: 18, y2: 16, stroke: '#475569', 'stroke-width': '1.5' }));
    svg.append(svgEl(doc, 'circle', { cx: 18, cy: 20, r: 6, fill: '#334155' }));
    svg.append(svgEl(doc, 'circle', { cx: 16, cy: 19, r: 1.4, fill: '#ffffff' }));
    svg.append(svgEl(doc, 'circle', { cx: 20, cy: 19, r: 1.4, fill: '#ffffff' }));
  }));

  layer.append(decorateSvg(doc, {
    width: 32, height: 28, viewBox: '0 0 40 32',
    className: 'ambient-item ambient-drift ambient-critter', style: 'bottom:22%;left:34%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'ellipse', { cx: 13, cy: 15, rx: 9, ry: 7, fill: '#fda4af', opacity: '0.88' }));
    svg.append(svgEl(doc, 'ellipse', { cx: 27, cy: 15, rx: 9, ry: 7, fill: '#fcd34d', opacity: '0.88' }));
    svg.append(svgEl(doc, 'rect', { x: 18.5, y: 10, width: 3, height: 14, rx: 1.5, fill: '#334155' }));
  }));

  layer.append(decorateSvg(doc, {
    width: 24, height: 24, viewBox: '0 0 32 32',
    className: 'ambient-item ambient-float ambient-critter', style: 'bottom:14%;right:28%;',
  }, (svg) => {
    svg.append(svgEl(doc, 'circle', { cx: 16, cy: 17, r: 8, fill: '#ef4444' }));
    svg.append(svgEl(doc, 'circle', { cx: 16, cy: 9, r: 4, fill: '#1e293b' }));
    svg.append(svgEl(doc, 'circle', { cx: 13, cy: 16, r: 1.6, fill: '#1e293b' }));
    svg.append(svgEl(doc, 'circle', { cx: 19, cy: 19, r: 1.6, fill: '#1e293b' }));
  }));

  return layer;
}
