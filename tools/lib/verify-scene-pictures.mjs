// Pure verifier for scene-picture packs under assets/scene-pictures/<packId>/v<version>/.
// Implements SPEC.md §3.6 VP1–VP13 plus #5242 hardening (whole-number pairs, lowercase extra-pair
// rejection, compact "=" duplicate detection, multiline ambiguity rejection, strict <= 1e-9 VP11
// bounds, and 6-digit version folder alignment with tools/sync-site-pictures.mjs).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const SAFE_PACK_ID = /^(?:k|[1-5])-[a-z0-9][a-z0-9-]{0,40}$/;
export const SAFE_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
export const VERSION_FOLDER = /^v([1-9][0-9]{0,5})$/;
export const PACK_TYPES = Object.freeze(['svg', 'webp']);
export const ALLOWED_KINDS = Object.freeze(new Set(['map', 'graph', 'drawing', 'photo', 'icon']));
export const MAX_FILE_BYTES = 200_000;
export const MAX_PACK_BYTES = 1_000_000;
const HEX64 = /^[0-9a-f]{64}$/;
const EPS = 1e-9;

const NON_CATEGORY_WORDS = new Set([
  'scale', 'ticks', 'tick', 'block', 'blocks', 'step', 'steps',
  'trip', 'trips', 'bat', 'bats', 'otter', 'otters', 'day', 'days',
  'month', 'months', 'up', 'to', 'at', 'from', 'equals', 'has', 'had',
  'is', 'was', 'are', 'were', 'with', 'starting', 'graph', 'cave',
  'arch', 'titled', 'bottom', 'even', 'seen', 'each', 'in', 'the',
  'and', 'or', 'of', 'most', 'fewest', 'a', 'an', 'bar', 'horizontal',
  'vertical', 'row', 'rows', 'line', 'lines', 'number', 'numbers', 'value',
  'values', 'label', 'labels', 'count', 'counts',
]);

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const verifiedWebpDigests = new Set();

function decodeWebpWithPil(buf, expectedW, expectedH) {
  const digest = sha256(buf);
  if (verifiedWebpDigests.has(digest)) return { ok: true };
  const py = [
    'import io, sys',
    'try:',
    '  from PIL import Image',
    'except ImportError:',
    '  sys.exit(42)',
    'try:',
    '  im = Image.open(io.BytesIO(sys.stdin.buffer.read()))',
    '  if im.format != "WEBP": sys.exit(2)',
    '  im.load()',
    '  print(f"{im.size[0]}x{im.size[1]}")',
    'except Exception:',
    '  sys.exit(3)',
  ].join('\n');
  try {
    const out = execFileSync('python3', ['-c', py], { input: buf, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
    if (out !== `${expectedW}x${expectedH}`) {
      return { ok: false, reason: 'WebP full decode failed or dimensions mismatch' };
    }
    verifiedWebpDigests.add(digest);
    return { ok: true };
  } catch (err) {
    // Fail closed: never pass header-only checks when the full decoder is absent.
    if (err.status === 42 || err.code === 'ENOENT') {
      return { ok: false, reason: 'cannot fully decode WebP: python3/Pillow decoder unavailable' };
    }
    return { ok: false, reason: 'WebP full decode failed or dimensions mismatch' };
  }
}

function parseWebpHeader(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 20) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const riffSize = buf.readUInt32LE(4);
  if (riffSize < 12 || riffSize + 8 !== buf.length) return null;

  let pos = 12;
  let width = null;
  let height = null;
  let hasImagePayload = false;

  while (pos < buf.length) {
    if (pos + 8 > buf.length) return null;
    const chunkType = buf.toString('ascii', pos, pos + 4);
    const chunkSize = buf.readUInt32LE(pos + 4);
    const dataStart = pos + 8;
    const dataEnd = dataStart + chunkSize;
    const paddedEnd = dataEnd + (chunkSize & 1);
    if (dataEnd > buf.length || paddedEnd > buf.length) return null;

    if (chunkType === 'VP8X') {
      if (chunkSize !== 10 || width !== null) return null;
      width = 1 + (buf[dataStart + 4] | (buf[dataStart + 5] << 8) | (buf[dataStart + 6] << 16));
      height = 1 + (buf[dataStart + 7] | (buf[dataStart + 8] << 8) | (buf[dataStart + 9] << 16));
    } else if (chunkType === 'VP8L') {
      if (chunkSize <= 5 || buf[dataStart] !== 0x2f) return null;
      const b0 = buf[dataStart + 1], b1 = buf[dataStart + 2], b2 = buf[dataStart + 3], b3 = buf[dataStart + 4];
      const w = 1 + (((b1 & 0x3f) << 8) | b0);
      const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      if (width === null) { width = w; height = h; }
      else if (width !== w || height !== h) return null;
      hasImagePayload = true;
    } else if (chunkType === 'VP8 ') {
      if (chunkSize <= 10) return null;
      // RFC 6386 §9.1 keyframe header & first-partition bounds check.
      const frameTag = buf[dataStart] | (buf[dataStart + 1] << 8) | (buf[dataStart + 2] << 16);
      const frameType = frameTag & 1;
      const version = (frameTag >> 1) & 7;
      const firstPartSize = frameTag >> 5;
      if (frameType !== 0 || version > 3) return null;
      if (10 + firstPartSize >= chunkSize) return null;
      if (buf[dataStart + 3] !== 0x9d || buf[dataStart + 4] !== 0x01 || buf[dataStart + 5] !== 0x2a) return null;
      const w = buf.readUInt16LE(dataStart + 6) & 0x3fff;
      const h = buf.readUInt16LE(dataStart + 8) & 0x3fff;
      if (width === null) { width = w; height = h; }
      else if (width !== w || height !== h) return null;
      hasImagePayload = true;
    }
    pos = paddedEnd;
  }

  if (!hasImagePayload || !width || !height) return null;
  return { width, height };
}

export function parseWebpSize(buf) {
  const size = parseWebpHeader(buf);
  if (!size) return null;
  if (!decodeWebpWithPil(buf, size.width, size.height).ok) return null;
  return size;
}

function isValidXmlCharCode(cp) {
  return cp === 0x9 || cp === 0xa || cp === 0xd
    || (cp >= 0x20 && cp <= 0xd7ff)
    || (cp >= 0xe000 && cp <= 0xfffd)
    || (cp >= 0x10000 && cp <= 0x10ffff);
}

function checkXmlEntities(str, where) {
  // Reject bare '&' not starting a well-formed XML entity reference, invalid XML 1.0 Char refs, raw '<', or ']]>'.
  if (str.includes('<')) throw new Error(`XML raw "<" in ${where}`);
  if (str.includes(']]>')) throw new Error(`XML forbidden "]]>" in ${where}`);
  const ampRe = /&/g;
  let m;
  while ((m = ampRe.exec(str)) !== null) {
    const rest = str.slice(m.index);
    const em = rest.match(/^&(?:amp|lt|gt|quot|apos|#([0-9]+)|#x([0-9a-fA-F]+));/);
    if (!em) {
      throw new Error(`XML unescaped "&" in ${where}`);
    }
    if (em[1] !== undefined || em[2] !== undefined) {
      const cp = em[1] !== undefined ? Number.parseInt(em[1], 10) : Number.parseInt(em[2], 16);
      if (!Number.isSafeInteger(cp) || !isValidXmlCharCode(cp)) {
        throw new Error(`XML invalid character reference "${em[0]}" in ${where}`);
      }
    }
  }
}

function parseXml(src) {
  if (/<!(?:DOCTYPE|ENTITY)\b/i.test(src)) throw new Error('XML forbidden DOCTYPE/ENTITY');
  // Strip optional leading XML declaration only at start of file.
  let cleaned = src.replace(/^\uFEFF?<\?xml\b[^?]*\?>/, '');
  // Reject comments containing "--" inside body.
  cleaned = cleaned.replace(/<!--([\s\S]*?)-->/g, (_, body) => {
    if (body.includes('--') || body.endsWith('-')) throw new Error('XML invalid comment body');
    return '';
  });
  if (cleaned.includes('<!--') || cleaned.includes('-->')) throw new Error('XML unclosed comment');

  const root = { tag: '#root', attrs: Object.create(null), children: [], text: '' };
  const stack = [root];
  const tokenRe = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^<>]*?)?)(\/?)>|([^<]+)|</g;
  let m;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m[0] === '<') throw new Error('XML malformed tag or raw "<"');
    if (m[5] !== undefined) {
      checkXmlEntities(m[5], 'text node');
      stack[stack.length - 1].text += m[5];
      continue;
    }
    const isClose = m[1] === '/';
    const tag = m[2];
    const attrStr = m[3] || '';
    const isSelf = m[4] === '/';
    if (isClose) {
      if (attrStr.trim() || isSelf) throw new Error(`XML invalid closing tag </${tag}>`);
      if (stack.length <= 1 || stack[stack.length - 1].tag !== tag) {
        throw new Error(`XML mismatch closing </${tag}>`);
      }
      stack.pop();
      continue;
    }
    const attrs = Object.create(null);
    const attrRe = /\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let consumed = 0;
    let am;
    while ((am = attrRe.exec(attrStr)) !== null) {
      if (am.index !== consumed) {
        throw new Error(`XML malformed or bare attribute in <${tag}> near "${attrStr.slice(consumed).trim()}"`);
      }
      consumed = am.index + am[0].length;
      const name = am[1];
      const val = am[2] !== undefined ? am[2] : am[3];
      if (Object.hasOwn(attrs, name)) throw new Error(`XML duplicate attribute "${name}" on <${tag}>`);
      checkXmlEntities(val, `attribute "${name}" on <${tag}>`);
      attrs[name] = val;
    }
    if (attrStr.slice(consumed).trim().length > 0) {
      throw new Error(`XML malformed or bare attribute in <${tag}> near "${attrStr.slice(consumed).trim()}"`);
    }
    const node = { tag, attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!isSelf) stack.push(node);
  }
  if (stack.length !== 1) throw new Error(`XML unclosed <${stack[stack.length - 1].tag}>`);
  if (root.text.trim().length > 0) throw new Error('XML unexpected text outside root element');
  return root.children;
}

function walkNode(node, fn, inherited) {
  const next = fn(node, inherited);
  for (const child of node.children) walkNode(child, fn, next);
}

function transformScale(transformStr) {
  if (!transformStr) return 1;
  let scale = 1;
  const fnRe = /(scale|matrix|translate|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let seen = 0;
  let remainder = transformStr;
  let m;
  while ((m = fnRe.exec(transformStr)) !== null) {
    seen += 1;
    remainder = remainder.replace(m[0], '');
    const fn = m[1];
    const nums = m[2].trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (nums.length === 0 || nums.some((n) => !Number.isFinite(n))) return NaN;
    if (fn === 'scale') {
      const sx = nums[0];
      const sy = nums.length > 1 ? nums[1] : sx;
      scale *= Math.min(Math.abs(sx), Math.abs(sy));
    } else if (fn === 'matrix') {
      if (nums.length !== 6) return NaN;
      const sx = Math.hypot(nums[0], nums[1]);
      const sy = Math.hypot(nums[2], nums[3]);
      scale *= Math.min(sx, sy);
    } else if (fn === 'skewX' || fn === 'skewY') {
      return NaN;
    }
  }
  if (seen === 0 && transformStr.trim().length > 0) return NaN;
  if (remainder.replace(/[\s,]+/g, '').length > 0) return NaN;
  return scale;
}

function parseFontSize(val) {
  if (val === undefined) return null;
  const s = String(val).trim();
  const m = s.match(/^([0-9]*\.?[0-9]+)(px|pt)?$/i);
  if (!m) return NaN;
  const num = Number(m[1]);
  if (!Number.isFinite(num) || num <= 0) return NaN;
  const unit = (m[2] || 'px').toLowerCase();
  return unit === 'pt' ? num * (96 / 72) : num;
}

const FONT_SHORTHAND_SKIP = new Set([
  'normal', 'italic', 'oblique', 'small-caps', 'bold', 'bolder', 'lighter',
  'ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed',
  'semi-expanded', 'expanded', 'extra-expanded', 'ultra-expanded',
  '100', '200', '300', '400', '500', '600', '700', '800', '900',
]);

function parseFontShorthandSize(val) {
  const tokens = String(val).trim().split(/\s+/).filter(Boolean);
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    const tl = t.toLowerCase();
    if (FONT_SHORTHAND_SKIP.has(tl)) { i += 1; continue; }
    // CSS Fonts 4 allows any <number [1,1000]> as font-weight (e.g., 550) and % as font-stretch.
    if (/^(?:\d+(?:\.\d+)?)$/.test(t)) {
      const n = Number(t);
      if (n >= 1 && n <= 1000) { i += 1; continue; }
      return NaN;
    }
    if (/^\d+(?:\.\d+)?%$/.test(t)) { i += 1; continue; }
    break;
  }
  if (i >= tokens.length) return NaN;
  const sizePart = tokens[i].split('/')[0];
  // In CSS font shorthand, font-size must carry an explicit supported length unit (px or pt).
  if (!/^(?:[0-9]*\.?[0-9]+)(?:px|pt)$/i.test(sizePart)) return NaN;
  return parseFontSize(sizePart);
}

function applyDecl(slot, nextVal, nextImportant) {
  if (slot.value === null || nextImportant || !slot.important) {
    slot.value = nextVal;
    slot.important = nextImportant;
  }
}

function parseCssScaleValue(val) {
  const nums = String(val).trim().split(/\s+/).map(Number);
  return nums.length === 0 || nums.length > 2 || nums.some((n) => !Number.isFinite(n))
    ? NaN
    : Math.min(...nums.map(Math.abs));
}

function parseInlineDecls(styleStr) {
  const fsSlot = { value: null, important: false };
  const tfSlot = { value: null, important: false };
  const scSlot = { value: null, important: false };
  const zmSlot = { value: null, important: false };
  if (!styleStr) return { fontSize: null, transform: null, cssScale: 1 };
  for (const rawDecl of String(styleStr).split(';')) {
    const colon = rawDecl.indexOf(':');
    if (colon === -1) {
      if (rawDecl.trim()) return { fontSize: NaN, transform: null, cssScale: NaN };
      continue;
    }
    const prop = rawDecl.slice(0, colon).trim().toLowerCase();
    const rawVal = rawDecl.slice(colon + 1).trim();
    if (!prop || !rawVal) continue;
    // CSS Cascade §6.3 allows optional whitespace between '!' and 'important'.
    const isImportant = /\s*!\s*important\s*$/i.test(rawVal);
    const val = isImportant ? rawVal.replace(/\s*!\s*important\s*$/i, '').trim() : rawVal;
    if (!val) continue;
    if (prop === 'font-size') applyDecl(fsSlot, parseFontSize(val), isImportant);
    else if (prop === 'font') applyDecl(fsSlot, parseFontShorthandSize(val), isImportant);
    else if (prop === 'transform') applyDecl(tfSlot, val, isImportant);
    else if (prop === 'scale') applyDecl(scSlot, parseCssScaleValue(val), isImportant);
    else if (prop === 'zoom') {
      const z = Number(val);
      applyDecl(zmSlot, !Number.isFinite(z) || z <= 0 ? NaN : z, isImportant);
    }
  }
  const cssScale = (scSlot.value === null ? 1 : scSlot.value) * (zmSlot.value === null ? 1 : zmSlot.value);
  return { fontSize: fsSlot.value, transform: tfSlot.value, cssScale };
}

const CSS_UNESCAPE = (s) => s.replace(/\\([0-9a-f]{1,6})[ \t\n\r\f]?|\\([^\n\r\f0-9a-f])/gi, (_, hex, other) => {
  if (other !== undefined) return other;
  const code = parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
});

const EXTERNAL_SCHEME_RE = /(?:^|[\s"'(<\[=,:;])((?:https?:\/\/|wss?:\/\/|ftp:\/\/|file:\/\/|javascript:|mailto:|tel:|blob:|urn:|data:[a-z0-9.+-]+\/[a-z0-9.+-]+[;,]|data:base64|\/\/[a-z0-9.-]+))/gi;
const MANIFEST_REL_REF_RE = /(?:\.\.\/|\.\/|\b[a-z0-9_-]+\.(?:svg|webp|png|jpg|jpeg|gif|html|htm|js|css|json)(?:#[^\s"'.,)]*)?)/gi;
const REF_ATTRS = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'poster', 'cite', 'longdesc']);

function findExternalUrls(text, allowSvgNs = false, checkRelativeFiles = false) {
  const stripped = allowSvgNs
    ? text.replace(/xmlns(?::xlink)?\s*=\s*["']http:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xlink)["']/g, '')
    : text;
  const decoded = CSS_UNESCAPE(stripped);
  const hits = [];
  for (const hay of [stripped, decoded]) {
    for (const m of hay.matchAll(EXTERNAL_SCHEME_RE)) hits.push(m[1]);
    for (const m of hay.matchAll(/url\(\s*["']?([^"')]+)/gi)) {
      if (!m[1].trim().startsWith('#')) hits.push(`url(${m[1]})`);
    }
    if (checkRelativeFiles) {
      for (const m of hay.matchAll(MANIFEST_REL_REF_RE)) hits.push(m[0]);
    }
  }
  return [...new Set(hits)];
}

function isSameDocFragment(val) {
  return /^#[A-Za-z0-9_.:-]+$/.test(String(val).trim());
}

function wholeWordPresent(text, word) {
  const normText = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const normWord = word.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
  if (!normWord) return false;
  return new RegExp(`(?:^|\\s)${normWord.replace(/\s+/g, '\\s+')}(?:$|\\s)`).test(normText);
}

function rectsOverlap(a, b) {
  return a[0] < b[0] + b[2] - EPS && a[0] + a[2] > b[0] + EPS
    && a[1] < b[1] + b[3] - EPS && a[1] + a[3] > b[1] + EPS;
}

function pairsEqual(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length
    && a.every((row, i) => Array.isArray(row) && Array.isArray(b[i]) && row.length === 2 && row[0] === b[i][0] && row[1] === b[i][1]);
}

/**
 * Width-based VP11 square footprint in normalized [0, 1] coordinates.
 * SPEC §3.6: square reaching 0.06 of picture width each way from the slot center.
 */
export function vp11Footprint(anchor, slotIdx, width, height) {
  const halfW = 0.06;
  const halfH = (0.06 * width) / height;
  const sx = anchor.x + slotIdx * (anchor.stepX || 0);
  const sy = anchor.y;
  return [sx - halfW, sy - halfH, halfW * 2, halfH * 2];
}

function isValidPairs(pairs) {
  return Array.isArray(pairs)
    && pairs.length > 0
    && pairs.every((row) => Array.isArray(row) && row.length === 2 && typeof row[0] === 'string' && row[0].trim().length > 0 && typeof row[1] === 'number' && Number.isFinite(row[1]));
}

/**
 * VP13 ordered numeric label-value pair classifier (hardened per #5242 and #5253).
 * - Guards missing, empty, blank-label, or malformed pairs immediately (zero-width loop safe).
 * - Preserves trailing non-numeric interpretation sentences ("July had the most, and June the fewest.").
 * - Splits sentences only on sentence-ending punctuation followed by whitespace or EOF so decimals
 *   ("6.5") stay inside one token and are rejected.
 * - Rejects partial/suffixed numeric tokens ("4½", "4x"), modifiers hiding competing values
 *   ("Grass has only 1 block."), compact "=" duplicates ("June=4."), multiline ambiguity ("\nor 9."),
 *   and lowercase/uppercase/prepositional extra numeric pairs ("august, 2.", "For pine, 2.").
 */
export function classifyPairsInText(text, pairs) {
  if (typeof text !== 'string') return { mode: 'invalid', ok: false, reason: 'text must be a string' };
  if (!isValidPairs(pairs)) return { mode: 'invalid', ok: false, reason: 'data.pairs must be a non-empty array of [non-empty label, finite number]' };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const expectedLabels = pairs.map(([l]) => l.trim().toLowerCase());
  const expectedLabelSet = new Set(expectedLabels);
  const labelAlt = pairs.map(([l]) => esc(l.trim())).join('|');
  const labelRe = new RegExp(`\\b(${labelAlt})\\b`, 'gi');

  // Scale-only iff zero expected labels appear anywhere in text.
  if ((text.match(labelRe) || []).length === 0) {
    return { mode: 'scale-only', ok: true, reason: 'no pair labels present' };
  }

  // Split into sentences only at punctuation followed by whitespace or EOF (keeps decimals intact).
  const sentences = [];
  const rawSentences = text.split(/(?<=[.!?])(?=\s|$)/);
  let cursor = 0;
  for (const raw of rawSentences) {
    if (raw.trim()) sentences.push({ text: raw.replace(/\s+/g, ' '), offset: cursor });
    cursor += raw.length;
  }

  // Reject any Unicode vulgar fraction anywhere (catches both "4½" and spaced "4 ½").
  if (/[\u00BC-\u00BE\u2150-\u215E]/u.test(text)) {
    return { mode: 'invalid', ok: false, reason: 'non-whole Unicode fraction found in graph text' };
  }

  const foundPairs = [];
  const seenCounts = new Map(expectedLabels.map((l) => [l, 0]));

  for (const s of sentences) {
    const sentText = s.text;
    const localHits = [];
    const localLabelRe = new RegExp(`\\b(${labelAlt})\\b`, 'gi');
    let lm;
    while ((lm = localLabelRe.exec(sentText)) !== null) {
      if (lm[0].length === 0) break;
      localHits.push({ label: lm[1], lower: lm[1].toLowerCase(), start: lm.index, end: lm.index + lm[0].length });
    }
    if (localHits.length === 0) continue;

    for (let i = 0; i < localHits.length; i += 1) {
      const hit = localHits[i];
      const nextStart = i + 1 < localHits.length ? localHits[i + 1].start : sentText.length;
      const tail = sentText.slice(hit.end, nextStart);
      // Require separator (incl. "(" and ")"). Allow optional linking/modifier words. Capture optional sign (incl. spaced sign).
      const bind = tail.match(/^([\s,:=()]+)(?:(?:has|had|is|was|with|only|about|almost|nearly|just|roughly|around)[\s,:=()]+)*([+\-\u2212\u00B1]?\s*\d+(?:\.\d+)?)([^\s,.;:!?)]*)(.*)/iu);
      if (!bind) {
        if (/^[\s,:=()]*?(?:or|\/)\s*[+\-\u2212\u00B1]?\s*\d/iu.test(tail)) {
          return { mode: 'invalid', ok: false, reason: `ambiguous value clause after "${hit.label}": "${tail.trim()}"` };
        }
        // Reject any other numeric claim attached to a known label (e.g. "Grass count: 1.", "Grass value: 1.").
        if (/\d/.test(tail)) {
          return { mode: 'invalid', ok: false, reason: `unaccounted numeric claim after "${hit.label}": "${tail.trim()}"` };
        }
        continue;
      }
      const numToken = bind[2];
      const suffix = bind[3];
      const rest = bind[4];
      // Reject signed values (e.g. "-1", "+4", "−1", "±2").
      if (/^[+\-\u2212\u00B1]/u.test(numToken)) {
        return { mode: 'invalid', ok: false, reason: `signed numeric value after "${hit.label}": "${numToken}"` };
      }
      // Reject non-whole numeric tokens such as "4½", "4x", "4%", "4/2".
      if (suffix.length > 0) {
        return { mode: 'invalid', ok: false, reason: `non-whole numeric token after "${hit.label}": "${numToken}${suffix}"` };
      }
      // Reject decimal values (e.g. "May, 6.5.") — whole integer counts only.
      if (numToken.includes('.') || /^\.\d/.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `non-integer numeric value after "${hit.label}": "${numToken}"` };
      }
      // Reject ambiguous alternatives ("9 or 4", "4/9", "6 and 7", "4 - 5", "4 to 5") or extra digits in same clause.
      if (/^\s*(?:or|\/|and|-|\u2013|to)\s*[+\-\u2212\u00B1]?\d/iu.test(rest) || /(?:^|[\s,;/])(?:or|\/)\s*[+\-\u2212\u00B1]?\d/iu.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `ambiguous value clause after "${hit.label}": "${bind[0].trim()}"` };
      }
      if (/\d/.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `multiple numeric values after "${hit.label}": "${bind[0].trim()}"` };
      }
      seenCounts.set(hit.lower, (seenCounts.get(hit.lower) || 0) + 1);
      foundPairs.push({ label: hit.label, lower: hit.lower, value: Number(numToken), pos: s.offset + hit.start });
    }
  }

  // Catch any residual "or 9." / "/ 4." orphan alternative clause across sentence/line breaks.
  for (const s of sentences) {
    if (/^\s*(?:or|\/)\s*[+\-\u2212\u00B1]?\d/iu.test(s.text)) {
      return { mode: 'invalid', ok: false, reason: `residual ambiguous clause across sentence/line break: "${s.text.trim()}"` };
    }
  }

  // Catch extra unexpected numeric pairs anywhere (incl. "(Pine, 2.)", "Pine count: 2.", "Pine, − 2.", "august, 2.", "pine=5.").
  const extraPairRe = /(?:^|[\s,.;:!?()])([A-Za-z]+)([\s,:=()]+(?:(?:has|had|is|was|only|with|about|almost|nearly|just|roughly|around|count|counts|value|values|total|totals)[\s,:=()]+)*)([+\-\u2212\u00B1]?\s*\d+(?:\.\d+)?)([^\s,.;:!?)]*)/giu;
  for (const s of sentences) {
    extraPairRe.lastIndex = 0;
    let em;
    while ((em = extraPairRe.exec(s.text)) !== null) {
      if (em[0].length === 0) break;
      const w = em[1].toLowerCase();
      if (!expectedLabelSet.has(w) && !NON_CATEGORY_WORDS.has(w)) {
        return { mode: 'invalid', ok: false, reason: `extra unexpected numeric pair "${em[1]} ${em[3]}${em[4]}"` };
      }
    }
  }

  for (const [label] of pairs) {
    const c = seenCounts.get(label.trim().toLowerCase()) || 0;
    if (c !== 1) {
      return { mode: 'invalid', ok: false, reason: `numeric pair for "${label}" appeared ${c} times (expected 1)` };
    }
  }
  if (foundPairs.length !== pairs.length) {
    return { mode: 'invalid', ok: false, reason: `found ${foundPairs.length} numeric pairs, expected ${pairs.length}` };
  }
  for (let i = 0; i < pairs.length; i += 1) {
    const [expLabel, expVal] = pairs[i];
    const got = foundPairs[i];
    if (got.lower !== expLabel.trim().toLowerCase()) {
      return { mode: 'invalid', ok: false, reason: `pair ${i} out of order: got "${got.label}", expected "${expLabel}"` };
    }
    if (got.value !== expVal) {
      return { mode: 'invalid', ok: false, reason: `pair "${expLabel}" value mismatch: got ${got.value}, expected ${expVal}` };
    }
  }
  return { mode: 'complete', ok: true, reason: `all ${pairs.length} numeric pairs matched once in order` };
}

function checkAnchors(label, key, pic) {
  const errors = [];
  if (pic.evidence !== undefined) {
    if (!Array.isArray(pic.evidence)) {
      errors.push(`${label}: VP11 ${key} evidence must be an array`);
    } else {
      for (const [ri, r] of pic.evidence.entries()) {
        if (!Array.isArray(r) || r.length !== 4 || r.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
          errors.push(`${label}: VP11 ${key} evidence[${ri}] invalid rect`);
        } else if (r[0] < -EPS || r[1] < -EPS || r[2] <= 0 || r[3] <= 0 || r[0] + r[2] > 1 + EPS || r[1] + r[3] > 1 + EPS) {
          errors.push(`${label}: VP11 ${key} evidence[${ri}] out of [0,1] bounds: ${JSON.stringify(r)}`);
        }
      }
    }
  }
  if (pic.anchors !== undefined) {
    if (!isPlainObject(pic.anchors)) {
      errors.push(`${label}: VP11 ${key} anchors must be an object`);
      return errors;
    }
    const anchorEntries = Object.entries(pic.anchors);
    if (anchorEntries.length === 1) {
      errors.push(`${label}: VP11 ${key} has lone anchor (must have >= 2 or none)`);
    }
    if (!Array.isArray(pic.evidence) || pic.evidence.length === 0) {
      errors.push(`${label}: VP11 ${key} has anchors without non-empty evidence list`);
    }
    const footprints = [];
    for (const [aname, a] of anchorEntries) {
      if (!SAFE_KEY.test(aname)) errors.push(`${label}: VP11 ${key} invalid anchor name "${aname}"`);
      if (!isPlainObject(a)) { errors.push(`${label}: VP11 ${key} anchor "${aname}" must be an object`); continue; }
      if (typeof a.x !== 'number' || !Number.isFinite(a.x) || a.x < 0 || a.x > 1 || typeof a.y !== 'number' || !Number.isFinite(a.y) || a.y < 0 || a.y > 1) {
        errors.push(`${label}: VP11 ${key} anchor "${aname}" x/y out of [0,1]`);
        continue;
      }
      if (!Number.isInteger(a.slots) || a.slots < 1 || a.slots > 4) {
        errors.push(`${label}: VP11 ${key} anchor "${aname}" slots must be integer 1..4`);
        continue;
      }
      if (a.slots > 1 && (typeof a.stepX !== 'number' || !Number.isFinite(a.stepX) || a.stepX < 0.12)) {
        errors.push(`${label}: VP11 ${key} anchor "${aname}" stepX missing or < 0.12`);
      }
      for (let s = 0; s < a.slots; s += 1) {
        const fp = vp11Footprint(a, s, pic.width, pic.height);
        if (fp[0] < -EPS || fp[1] < -EPS || fp[0] + fp[2] > 1 + EPS || fp[1] + fp[3] > 1 + EPS) {
          errors.push(`${label}: VP11 ${key} anchor "${aname}" slot ${s} footprint leaves picture (${pic.width}x${pic.height}): ${JSON.stringify(fp.map((n) => Number(n.toFixed(6))))}`);
        }
        for (const prev of footprints) {
          if (rectsOverlap(fp, prev.fp)) {
            errors.push(`${label}: VP11 ${key} anchor "${aname}" slot ${s} overlaps "${prev.label}"`);
          }
        }
        for (const [ri, ev] of (Array.isArray(pic.evidence) ? pic.evidence : []).entries()) {
          if (Array.isArray(ev) && ev.length === 4 && rectsOverlap(fp, ev)) {
            errors.push(`${label}: VP11 ${key} anchor "${aname}" slot ${s} overlaps evidence[${ri}]`);
          }
        }
        footprints.push({ label: `${aname}[${s}]`, fp });
      }
    }
  }
  return errors;
}

/**
 * Verify one versioned scene-picture pack directory: <packsRoot>/<packId>/v<version>/.
 * Returns { errors, packId, version, fileCount, totalBytes }.
 */
export function verifyScenePicturePack(packDir, { label = packDir } = {}) {
  const errors = [];
  const verFolder = path.basename(packDir);
  const idFolder = path.basename(path.dirname(packDir));
  const verMatch = VERSION_FOLDER.exec(verFolder);
  if (!SAFE_PACK_ID.test(idFolder)) errors.push(`${label}: VP1 invalid pack folder id "${idFolder}"`);
  if (!verMatch) errors.push(`${label}: VP1 invalid version folder "${verFolder}" (expected v1..v999999)`);
  const folderVersion = verMatch ? Number(verMatch[1]) : null;

  const manifestPath = path.join(packDir, 'manifest.json');
  let manifestStat;
  try { manifestStat = fs.lstatSync(manifestPath); } catch { manifestStat = null; }
  if (!manifestStat || manifestStat.isSymbolicLink() || !manifestStat.isFile()) {
    errors.push(`${label}: VP1 missing regular manifest.json`);
    return { errors, packId: idFolder, version: folderVersion, fileCount: 0, totalBytes: 0 };
  }

  const manifestRaw = fs.readFileSync(manifestPath, 'utf8');
  let manifest;
  try {
    manifest = JSON.parse(manifestRaw);
  } catch (e) {
    errors.push(`${label}: VP1 invalid JSON in manifest.json: ${e.message}`);
    return { errors, packId: idFolder, version: folderVersion, fileCount: 0, totalBytes: 0 };
  }
  if (!isPlainObject(manifest)) {
    errors.push(`${label}: VP1 manifest.json must be a JSON object`);
    return { errors, packId: idFolder, version: folderVersion, fileCount: 0, totalBytes: 0 };
  }

  // VP1 schema, folder match, mutable fields ban
  if (manifest.schema !== 1) errors.push(`${label}: VP1 schema must be integer 1 (got ${JSON.stringify(manifest.schema)})`);
  if (manifest.packId !== idFolder) errors.push(`${label}: VP1 packId "${manifest.packId}" does not match folder "${idFolder}"`);
  if (!Number.isInteger(manifest.version) || manifest.version < 1 || (folderVersion !== null && manifest.version !== folderVersion)) {
    errors.push(`${label}: VP1 version ${JSON.stringify(manifest.version)} does not match folder "${verFolder}"`);
  }
  if ('reviewStatus' in manifest || 'approved' in manifest || 'audioStatus' in manifest) {
    errors.push(`${label}: VP1 manifest.json must not contain mutable status fields`);
  }
  if (!isPlainObject(manifest.pictures) || Object.keys(manifest.pictures).length === 0) {
    errors.push(`${label}: VP1 manifest.json requires non-empty "pictures" object`);
    return { errors, packId: idFolder, version: folderVersion, fileCount: 0, totalBytes: 0 };
  }

  // VP8 manifest external URLs, schemes (incl. mailto:), and relative file references (../, .svg, etc.)
  const manifestUrls = findExternalUrls(manifestRaw, false, true);
  if (manifestUrls.length) errors.push(`${label}: VP8 external URLs in manifest.json: ${manifestUrls.join(', ')}`);

  const pics = manifest.pictures;
  const expectedFiles = new Set(['manifest.json']);
  let totalBytes = 0;
  let fileCount = 0;

  for (const [key, pic] of Object.entries(pics)) {
    if (!SAFE_KEY.test(key)) { errors.push(`${label}: VP4 invalid key "${key}"`); continue; }
    if (!isPlainObject(pic)) { errors.push(`${label}: VP1 picture "${key}" must be an object`); continue; }
    if ('reviewStatus' in pic || 'approved' in pic || 'audioStatus' in pic) {
      errors.push(`${label}: VP1 picture "${key}" must not contain mutable status fields`);
    }
    if (!PACK_TYPES.includes(pic.type)) { errors.push(`${label}: VP4 ${key} invalid type "${pic.type}"`); continue; }
    if (!ALLOWED_KINDS.has(pic.kind)) errors.push(`${label}: VP4 ${key} invalid kind "${pic.kind}"`);
    const expectedMime = pic.type === 'svg' ? 'image/svg+xml' : 'image/webp';
    if (pic.mimeType !== expectedMime) errors.push(`${label}: VP4 ${key} mimeType "${pic.mimeType}" != "${expectedMime}"`);
    if (typeof pic.sha256 !== 'string' || !HEX64.test(pic.sha256)) errors.push(`${label}: VP2 ${key} invalid sha256`);
    if (!Number.isSafeInteger(pic.bytes) || pic.bytes < 1) errors.push(`${label}: VP2 ${key} invalid bytes`);
    if (!Number.isInteger(pic.width) || pic.width < 1 || !Number.isInteger(pic.height) || pic.height < 1) {
      errors.push(`${label}: VP5 ${key} invalid manifest dimensions ${pic.width}x${pic.height}`);
    }

    const fileName = `${key}.${pic.type}`;
    expectedFiles.add(fileName);
    const filePath = path.join(packDir, fileName);
    let stat;
    try { stat = fs.lstatSync(filePath); } catch { stat = null; }
    if (!stat || stat.isSymbolicLink() || !stat.isFile()) {
      errors.push(`${label}: VP2 ${key} missing regular file ${fileName}`);
      continue;
    }
    const buf = fs.readFileSync(filePath);
    fileCount += 1;
    totalBytes += buf.length;
    if (buf.length !== pic.bytes) errors.push(`${label}: VP2 ${key} bytes ${buf.length} != manifest ${pic.bytes}`);
    const digest = sha256(buf);
    if (digest !== pic.sha256) errors.push(`${label}: VP2 ${key} sha256 ${digest} != manifest ${pic.sha256}`);

    // VP9 size caps
    if (buf.length > MAX_FILE_BYTES) errors.push(`${label}: VP9 ${key} exceeds ${MAX_FILE_BYTES} bytes (${buf.length})`);

    // VP6 alt length
    if (typeof pic.alt !== 'string' || pic.alt.length < 5 || pic.alt.length > 600) {
      errors.push(`${label}: VP6 ${key} alt length invalid (${pic.alt?.length})`);
    }

    // VP4 format + VP5 dims + VP7/VP8/VP12
    if (pic.type === 'webp') {
      const size = parseWebpHeader(buf);
      if (!size) errors.push(`${label}: VP4 ${key} invalid WebP magic/header`);
      else {
        const full = decodeWebpWithPil(buf, size.width, size.height);
        if (!full.ok) errors.push(`${label}: VP4 ${key} ${full.reason}`);
        else if (size.width !== pic.width || size.height !== pic.height) {
          errors.push(`${label}: VP5 ${key} WebP size ${size.width}x${size.height} != manifest ${pic.width}x${pic.height}`);
        }
      }
    } else {
      const text = buf.toString('utf8');
      if (!text.trim().startsWith('<svg')) errors.push(`${label}: VP4 ${key} does not start with <svg`);
      const extUrls = findExternalUrls(text, true, true);
      if (extUrls.length) errors.push(`${label}: VP8 ${key} external URLs in SVG: ${extUrls.join(', ')}`);
      let tree;
      try {
        tree = parseXml(text);
      } catch (e) {
        errors.push(`${label}: VP4 ${key} invalid XML: ${e.message}`);
        continue;
      }
      if (tree.length !== 1 || tree[0].tag !== 'svg') {
        errors.push(`${label}: VP4 ${key} must contain exactly one <svg> root document (found ${tree.length})`);
        continue;
      }
      const svgRoot = tree[0];
      const wAttr = Number(svgRoot.attrs.width);
      const hAttr = Number(svgRoot.attrs.height);
      const vbParts = (svgRoot.attrs.viewBox || '').trim().split(/[\s,]+/).map(Number);
      if (vbParts.length !== 4 || vbParts.some((n) => !Number.isFinite(n)) || vbParts[2] <= 0 || vbParts[3] <= 0) {
        errors.push(`${label}: VP5 ${key} invalid viewBox "${svgRoot.attrs.viewBox}"`);
      } else if (wAttr !== pic.width || hAttr !== pic.height || vbParts[2] !== pic.width || vbParts[3] !== pic.height) {
        errors.push(`${label}: VP5 ${key} SVG dims ${wAttr}x${hAttr} viewBox=${vbParts[2]}x${vbParts[3]} != ${pic.width}x${pic.height}`);
      }
      const vbW = vbParts.length === 4 && vbParts[2] > 0 ? vbParts[2] : pic.width;
      walkNode(svgRoot, (node, inh) => {
        const tag = node.tag.toLowerCase();
        if (['script', 'foreignobject', 'image', 'style'].includes(tag)) {
          errors.push(`${label}: VP7 ${key} forbidden tag <${node.tag}>`);
        }
        // VP8: inspect address-bearing attributes and text nodes directly
        if (node.text && node.text.trim()) {
          const textUrls = findExternalUrls(node.text, false, true);
          if (textUrls.length) errors.push(`${label}: VP8 ${key} external URL in <${node.tag}> text: ${textUrls.join(', ')}`);
        }
        for (const [ak, av] of Object.entries(node.attrs)) {
          const akLower = ak.toLowerCase();
          if (/^on/i.test(ak)) errors.push(`${label}: VP7 ${key} forbidden handler ${ak}`);
          if (/javascript\s*:/i.test(av)) errors.push(`${label}: VP7 ${key} forbidden javascript: in ${ak}`);
          if (REF_ATTRS.has(akLower)) {
            if (!isSameDocFragment(av)) {
              errors.push(`${label}: VP8 ${key} external or non-fragment reference in ${ak}="${av}"`);
            }
          } else if (akLower === 'xml:base' || akLower === 'base') {
            if (av.trim() !== '' && !isSameDocFragment(av)) {
              errors.push(`${label}: VP8 ${key} external or non-fragment ${ak}="${av}"`);
            }
          } else if (akLower !== 'xmlns' && akLower !== 'xmlns:xlink') {
            const attrUrls = findExternalUrls(av, false, true);
            if (attrUrls.length) errors.push(`${label}: VP8 ${key} external URL in ${ak}: ${attrUrls.join(', ')}`);
          }
        }
        const attrFs = parseFontSize(node.attrs['font-size']);
        const inline = parseInlineDecls(node.attrs.style);
        const fsLocal = inline.fontSize !== null ? inline.fontSize : attrFs;
        if (node.attrs['font-size'] !== undefined && Number.isNaN(attrFs)) {
          errors.push(`${label}: VP12 ${key} unparseable font-size "${node.attrs['font-size']}"`);
        }
        if (inline.fontSize !== null && Number.isNaN(inline.fontSize)) {
          errors.push(`${label}: VP12 ${key} unparseable inline style font/font-size "${node.attrs.style}"`);
        }
        const effectiveTransform = inline.transform !== null ? inline.transform : node.attrs.transform;
        const scaleLocal = transformScale(effectiveTransform);
        if (Number.isNaN(scaleLocal) || Number.isNaN(inline.cssScale)) {
          errors.push(`${label}: VP12 ${key} unparseable transform/scale "${effectiveTransform ?? node.attrs.style}"`);
        }
        const effFs = fsLocal !== null && !Number.isNaN(fsLocal) ? fsLocal : inh.fontSize;
        const effScale = inh.scale
          * (Number.isNaN(scaleLocal) ? 1 : scaleLocal)
          * (Number.isNaN(inline.cssScale) ? 1 : inline.cssScale);
        if ((pic.kind === 'map' || pic.kind === 'graph') && (tag === 'text' || tag === 'tspan')) {
          if (effFs === null || Number.isNaN(effFs) || Number.isNaN(effScale)) {
            errors.push(`${label}: VP12 ${key} <${node.tag}> has no resolvable font-size`);
          } else {
            const actual = effFs * effScale;
            const pct = actual / vbW;
            if (pct < 0.056) {
              errors.push(`${label}: VP12 ${key} <${node.tag}> "${node.text.trim()}" size ${actual.toFixed(2)} (${(pct * 100).toFixed(2)}%) < 5.60% of ${vbW}`);
            }
          }
        }
        return { fontSize: effFs, scale: effScale };
      }, { fontSize: null, scale: 1 });
    }

    // VP10 protection
    if (pic.withheld !== undefined) {
      if (!isPlainObject(pic.withheld) || typeof pic.withheld.text !== 'string' || pic.withheld.text.length < 10) {
        errors.push(`${label}: VP10 ${key} withheld.text must be string >= 10 chars`);
      }
      if (!isPlainObject(pic.withheld) || !Array.isArray(pic.withheld.words) || pic.withheld.words.length === 0) {
        errors.push(`${label}: VP10 ${key} withheld.words must be non-empty array`);
      } else {
        for (const w of pic.withheld.words) {
          if (typeof w !== 'string' || !w.trim()) {
            errors.push(`${label}: VP10 ${key} withheld.words contains invalid entry`);
            continue;
          }
          if (typeof pic.alt === 'string' && wholeWordPresent(pic.alt, w)) {
            errors.push(`${label}: VP10 ${key} alt leaks withheld word "${w}"`);
          }
          if (typeof pic.longDesc === 'string' && wholeWordPresent(pic.longDesc, w)) {
            errors.push(`${label}: VP10 ${key} longDesc leaks withheld word "${w}"`);
          }
        }
      }
    }
    if (pic.variantOf !== undefined) {
      const parent = pics[pic.variantOf];
      if (!isPlainObject(parent)) {
        errors.push(`${label}: VP10 ${key} variantOf missing picture "${pic.variantOf}"`);
      } else if (JSON.stringify(pic.withheld) !== JSON.stringify(parent.withheld)) {
        errors.push(`${label}: VP10 ${key} withheld block differs from variantOf "${pic.variantOf}"`);
      }
    }

    // VP11 anchors & evidence
    errors.push(...checkAnchors(label, key, pic));

    // VP13 graph data + print partner binding (guarded against empty/malformed pairs before classifying)
    if (pic.kind === 'graph') {
      const hasValidData = isPlainObject(pic.data) && typeof pic.data.unit === 'string' && pic.data.unit.trim().length > 0 && isValidPairs(pic.data.pairs);
      if (!isPlainObject(pic.data) || typeof pic.data.unit !== 'string' || !pic.data.unit.trim() || !Array.isArray(pic.data.pairs) || pic.data.pairs.length === 0) {
        errors.push(`${label}: VP13 ${key} missing data.unit or non-empty data.pairs`);
      } else if (!isValidPairs(pic.data.pairs)) {
        errors.push(`${label}: VP13 ${key} data.pairs entries must be [non-empty label, finite number]`);
      } else {
        const cls = classifyPairsInText(pic.alt, pic.data.pairs);
        if (!cls.ok) errors.push(`${label}: VP13 ${key} alt invalid: ${cls.reason}`);
      }
      if (pic.printVariant !== undefined) {
        const pp = pics[pic.printVariant];
        if (!isPlainObject(pp)) {
          errors.push(`${label}: VP13 ${key} printVariant missing picture "${pic.printVariant}"`);
        } else {
          if (pp.printOf !== key) errors.push(`${label}: VP13 ${pic.printVariant} printOf "${pp.printOf}" != "${key}"`);
          if (pp.data?.unit !== pic.data?.unit) errors.push(`${label}: VP13 ${pic.printVariant} unit "${pp.data?.unit}" != "${pic.data?.unit}"`);
          if (!pairsEqual(pp.data?.pairs, pic.data?.pairs)) errors.push(`${label}: VP13 ${pic.printVariant} pairs differ from "${key}"`);
          const cScreen = hasValidData ? classifyPairsInText(pic.alt, pic.data.pairs) : { mode: 'invalid' };
          const cPrint = isValidPairs(pp.data?.pairs) ? classifyPairsInText(pp.alt, pp.data.pairs) : { mode: 'invalid' };
          if (cScreen.mode !== cPrint.mode || pp.alt !== pic.alt) {
            errors.push(`${label}: VP13 ${pic.printVariant} alt/mode (${cPrint.mode}) differs from "${key}" (${cScreen.mode})`);
          }
        }
      }
      if (pic.printOf !== undefined) {
        const sp = pics[pic.printOf];
        if (!isPlainObject(sp)) {
          errors.push(`${label}: VP13 ${key} printOf missing picture "${pic.printOf}"`);
        } else {
          if (sp.printVariant !== key) errors.push(`${label}: VP13 ${pic.printOf} printVariant "${sp.printVariant}" != "${key}"`);
          if (sp.data?.unit !== pic.data?.unit) errors.push(`${label}: VP13 ${key} unit "${pic.data?.unit}" != "${sp.data?.unit}"`);
          if (!pairsEqual(sp.data?.pairs, pic.data?.pairs)) errors.push(`${label}: VP13 ${key} pairs differ from "${pic.printOf}"`);
          const cScreen = isValidPairs(sp.data?.pairs) ? classifyPairsInText(sp.alt, sp.data.pairs) : { mode: 'invalid' };
          const cPrint = hasValidData ? classifyPairsInText(pic.alt, pic.data.pairs) : { mode: 'invalid' };
          if (cScreen.mode !== cPrint.mode || sp.alt !== pic.alt) {
            errors.push(`${label}: VP13 ${key} alt/mode (${cPrint.mode}) differs from "${pic.printOf}" (${cScreen.mode})`);
          }
        }
      }
    }
  }

  // VP3: flat folder — include ALL entries (including dot-prefixed/hidden files!)
  for (const name of fs.readdirSync(packDir).sort()) {
    const full = path.join(packDir, name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink()) errors.push(`${label}: VP3 symbolic link not allowed: ${name}`);
    else if (stat.isDirectory()) errors.push(`${label}: VP3 subdirectory not allowed in flat pack folder: ${name}`);
    else if (!expectedFiles.has(name)) errors.push(`${label}: VP3 unindexed extra file: ${name}`);
  }

  // VP9 total pack cap
  if (totalBytes > MAX_PACK_BYTES) errors.push(`${label}: VP9 total pack bytes ${totalBytes} > ${MAX_PACK_BYTES}`);

  return { errors, packId: manifest.packId, version: manifest.version, fileCount, totalBytes };
}

/**
 * Walk assets/scene-pictures/<packId>/v<version>/ and verify every pack found.
 * Returns { errors, packs }.
 */
export function verifyAllScenePicturePacks(packsRoot, { repoRoot = path.dirname(path.dirname(packsRoot)) } = {}) {
  const errors = [];
  const packs = [];
  if (!fs.existsSync(packsRoot)) return { errors, packs };
  for (const packId of fs.readdirSync(packsRoot).sort()) {
    if (packId.startsWith('.')) continue;
    const idDir = path.join(packsRoot, packId);
    const idStat = fs.lstatSync(idDir);
    if (idStat.isSymbolicLink() || !idStat.isDirectory()) {
      errors.push(`${path.relative(repoRoot, idDir)}: VP1 not a real pack folder`);
      continue;
    }
    if (!SAFE_PACK_ID.test(packId)) {
      errors.push(`${path.relative(repoRoot, idDir)}: VP1 invalid packId folder "${packId}"`);
      continue;
    }
    for (const ver of fs.readdirSync(idDir).sort()) {
      if (ver.startsWith('.')) continue;
      const verDir = path.join(idDir, ver);
      const verStat = fs.lstatSync(verDir);
      if (verStat.isSymbolicLink() || !verStat.isDirectory()) {
        errors.push(`${path.relative(repoRoot, verDir)}: VP1 not a real version folder`);
        continue;
      }
      if (!VERSION_FOLDER.test(ver)) {
        errors.push(`${path.relative(repoRoot, verDir)}: VP1 invalid version folder "${ver}" (expected v1..v999999)`);
        continue;
      }
      const res = verifyScenePicturePack(verDir, { label: path.relative(repoRoot, verDir) });
      errors.push(...res.errors);
      packs.push(res);
    }
  }
  return { errors, packs };
}
