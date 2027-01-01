// Pure verifier for scene-picture packs under assets/scene-pictures/<packId>/v<version>/.
// Implements SPEC.md §3.6 VP1–VP13 plus #5242 hardening (whole-number pairs, lowercase extra-pair
// rejection, compact "=" duplicate detection, multiline ambiguity rejection, strict <= 1e-9 VP11
// bounds, and 6-digit version folder alignment with tools/sync-site-pictures.mjs).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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

export function parseWebpSize(buf) {
  if (buf.length < 30) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height };
  }
  if (chunk === 'VP8L') {
    const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
    const width = 1 + (((b1 & 0x3f) << 8) | b0);
    const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return { width, height };
  }
  if (chunk === 'VP8 ') {
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  return null;
}

function parseXml(src) {
  const cleaned = src
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const root = { tag: '#root', attrs: {}, children: [], text: '' };
  const stack = [root];
  const tokenRe = /<(\/?)([a-zA-Z_:][\w:.-]*)((?:\s+[^<>]*?)?)(\/?)>|([^<]+)/g;
  let m;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m[5] !== undefined) {
      stack[stack.length - 1].text += m[5];
      continue;
    }
    const isClose = m[1] === '/';
    const tag = m[2];
    const attrStr = m[3] || '';
    const isSelf = m[4] === '/';
    if (isClose) {
      if (stack.length <= 1 || stack[stack.length - 1].tag !== tag) {
        throw new Error(`XML mismatch closing </${tag}>`);
      }
      stack.pop();
      continue;
    }
    const attrs = {};
    const attrRe = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let am;
    while ((am = attrRe.exec(attrStr)) !== null) {
      attrs[am[1]] = am[2] !== undefined ? am[2] : am[3];
    }
    const node = { tag, attrs, children: [], text: '' };
    stack[stack.length - 1].children.push(node);
    if (!isSelf) stack.push(node);
  }
  if (stack.length !== 1) throw new Error(`XML unclosed <${stack[stack.length - 1].tag}>`);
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
  const m = String(val).trim().match(/^([0-9]*\.?[0-9]+)(?:px)?$/i);
  return m ? Number(m[1]) : NaN;
}

function styleFontSize(styleStr) {
  if (!styleStr) return null;
  const m = /(?:^|;)\s*font-size\s*:\s*([^;]+)/i.exec(styleStr);
  return m ? parseFontSize(m[1]) : null;
}

function findExternalUrls(text, allowSvgNs = false) {
  const stripped = allowSvgNs
    ? text.replace(/xmlns(?::xlink)?\s*=\s*["']http:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xlink)["']/g, '')
    : text;
  const hits = [];
  for (const m of stripped.matchAll(/(?:https?:|ftp:|file:|javascript:|data:|\/\/[a-z0-9.-]+)/gi)) {
    hits.push(m[0]);
  }
  for (const m of stripped.matchAll(/url\(\s*["']?([^"')]+)/gi)) {
    if (!m[1].trim().startsWith('#')) hits.push(`url(${m[1]})`);
  }
  return hits;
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

/**
 * VP13 ordered numeric label-value pair classifier (hardened per #5242).
 * - Preserves trailing non-numeric interpretation sentences ("July had the most, and June the fewest.").
 * - Splits sentences only on sentence-ending punctuation followed by whitespace or EOF so decimals
 *   ("6.5") stay inside one token and are rejected.
 * - Normalizes newlines inside sentences so cross-line ambiguity ("June, 4\nor 9.") is rejected.
 * - Matches compact "=" / ":" / "," / space bindings so duplicate "June=4." is caught.
 * - Scans lowercase and uppercase extra numeric pairs ("august, 2." / "August, 2.").
 */
export function classifyPairsInText(text, pairs) {
  if (typeof text !== 'string') return { mode: 'invalid', ok: false, reason: 'text must be a string' };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const expectedLabels = pairs.map(([l]) => l.toLowerCase());
  const expectedLabelSet = new Set(expectedLabels);
  const labelAlt = pairs.map(([l]) => esc(l)).join('|');
  const labelRe = new RegExp(`\\b(${labelAlt})\\b`, 'gi');

  // Scale-only iff zero expected labels appear anywhere in text.
  if ((text.match(labelRe) || []).length === 0) {
    return { mode: 'scale-only', ok: true, reason: 'no pair labels present' };
  }

  // Split into sentences only at punctuation followed by whitespace or EOF (keeps decimals intact).
  // Also preserve multiline text across non-sentence-ending newlines so "\nor 9." stays in-clause.
  const sentences = [];
  const rawSentences = text.split(/(?<=[.!?])(?=\s|$)/);
  let cursor = 0;
  for (const raw of rawSentences) {
    if (raw.trim()) sentences.push({ text: raw.replace(/\s+/g, ' '), offset: cursor });
    cursor += raw.length;
  }

  const foundPairs = [];
  const seenCounts = new Map(expectedLabels.map((l) => [l, 0]));

  for (const s of sentences) {
    const sentText = s.text;
    const localHits = [];
    const localLabelRe = new RegExp(`\\b(${labelAlt})\\b`, 'gi');
    let lm;
    while ((lm = localLabelRe.exec(sentText)) !== null) {
      localHits.push({ label: lm[1], lower: lm[1].toLowerCase(), start: lm.index, end: lm.index + lm[0].length });
    }
    if (localHits.length === 0) continue;

    for (let i = 0; i < localHits.length; i += 1) {
      const hit = localHits[i];
      const nextStart = i + 1 < localHits.length ? localHits[i + 1].start : sentText.length;
      const tail = sentText.slice(hit.end, nextStart);
      // Require at least one separator char (space, comma, colon, or =) before optional linking word.
      const bind = tail.match(/^([\s,:=]+)(?:(?:has|had|is|was|with)[\s,:=]+)?(\d+(?:\.\d+)?)(.*)/i);
      if (!bind) {
        // Reject residual cross-line / clause ambiguity like "June, or 4." or orphan "or 9." right after a label.
        if (/^[\s,:=]*(?:or|\/)\s*\d/i.test(tail)) {
          return { mode: 'invalid', ok: false, reason: `ambiguous value clause after "${hit.label}": "${tail.trim()}"` };
        }
        continue;
      }
      const numToken = bind[2];
      const rest = bind[3];
      // Reject decimal values (e.g. "May, 6.5.") — whole integer counts only.
      if (numToken.includes('.') || /^\.\d/.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `non-integer numeric value after "${hit.label}": "${numToken}"` };
      }
      // Reject ambiguous alternatives ("9 or 4", "4/9", "6 and 7", "4 - 5", "4 to 5") or extra digits in same clause.
      if (/^\s*(?:or|\/|and|-|to)\s*\d/i.test(rest) || /(?:^|[\s,;/])(?:or|\/)\s*\d/i.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `ambiguous value clause after "${hit.label}": "${bind[0].trim()}"` };
      }
      if (/\d/.test(rest)) {
        return { mode: 'invalid', ok: false, reason: `multiple numeric values after "${hit.label}": "${bind[0].trim()}"` };
      }
      seenCounts.set(hit.lower, (seenCounts.get(hit.lower) || 0) + 1);
      foundPairs.push({ label: hit.label, lower: hit.lower, value: Number(numToken), pos: s.offset + hit.start });
    }
  }

  // Catch any residual "or 9." / "/ 4." orphan alternative clause in a sentence after the data starts.
  for (const s of sentences) {
    if (/^\s*(?:or|\/)\s*\d/i.test(s.text)) {
      return { mode: 'invalid', ok: false, reason: `residual ambiguous clause across sentence/line break: "${s.text.trim()}"` };
    }
  }

  // Catch extra unexpected numeric pairs (case-insensitive, incl. lowercase "august, 2." and compact "pine=5.").
  const extraPairRe = /(?:^\s*|[:.,;]\s+|\band\s+)([A-Za-z]+)(?:[\s,:=]+(?:has|had|is|was)[\s,:=]+|[\s,:=]+)(\d+(?:\.\d+)?)\b/gi;
  for (const s of sentences) {
    extraPairRe.lastIndex = 0;
    let em;
    while ((em = extraPairRe.exec(s.text)) !== null) {
      const w = em[1].toLowerCase();
      if (!expectedLabelSet.has(w) && !NON_CATEGORY_WORDS.has(w)) {
        return { mode: 'invalid', ok: false, reason: `extra unexpected numeric pair "${em[1]} ${em[2]}"` };
      }
    }
  }

  for (const [label] of pairs) {
    const c = seenCounts.get(label.toLowerCase()) || 0;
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
    if (got.lower !== expLabel.toLowerCase()) {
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

  // VP8 manifest external URLs
  const manifestUrls = findExternalUrls(manifestRaw, false);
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
      const size = parseWebpSize(buf);
      if (!size) errors.push(`${label}: VP4 ${key} invalid WebP magic/header`);
      else if (size.width !== pic.width || size.height !== pic.height) {
        errors.push(`${label}: VP5 ${key} WebP size ${size.width}x${size.height} != manifest ${pic.width}x${pic.height}`);
      }
    } else {
      const text = buf.toString('utf8');
      if (!text.trim().startsWith('<svg')) errors.push(`${label}: VP4 ${key} does not start with <svg`);
      const extUrls = findExternalUrls(text, true);
      if (extUrls.length) errors.push(`${label}: VP8 ${key} external URLs in SVG: ${extUrls.join(', ')}`);
      let tree;
      try {
        tree = parseXml(text);
      } catch (e) {
        errors.push(`${label}: VP4 ${key} invalid XML: ${e.message}`);
        continue;
      }
      const svgRoot = tree.find((n) => n.tag === 'svg');
      if (!svgRoot) { errors.push(`${label}: VP4 ${key} missing <svg> root`); continue; }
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
        for (const [ak, av] of Object.entries(node.attrs)) {
          if (/^on/i.test(ak)) errors.push(`${label}: VP7 ${key} forbidden handler ${ak}`);
          if (/javascript\s*:/i.test(av)) errors.push(`${label}: VP7 ${key} forbidden javascript: in ${ak}`);
        }
        const attrFs = parseFontSize(node.attrs['font-size']);
        const inlineFs = styleFontSize(node.attrs.style);
        const fsLocal = inlineFs !== null ? inlineFs : attrFs;
        if (node.attrs['font-size'] !== undefined && Number.isNaN(attrFs)) {
          errors.push(`${label}: VP12 ${key} unparseable font-size "${node.attrs['font-size']}"`);
        }
        if (inlineFs !== null && Number.isNaN(inlineFs)) {
          errors.push(`${label}: VP12 ${key} unparseable inline style font-size "${node.attrs.style}"`);
        }
        const scaleLocal = transformScale(node.attrs.transform);
        if (Number.isNaN(scaleLocal)) {
          errors.push(`${label}: VP12 ${key} unparseable transform "${node.attrs.transform}"`);
        }
        const effFs = fsLocal !== null && !Number.isNaN(fsLocal) ? fsLocal : inh.fontSize;
        const effScale = inh.scale * (Number.isNaN(scaleLocal) ? 1 : scaleLocal);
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

    // VP13 graph data + print partner binding
    if (pic.kind === 'graph') {
      if (!isPlainObject(pic.data) || typeof pic.data.unit !== 'string' || !pic.data.unit.trim() || !Array.isArray(pic.data.pairs) || pic.data.pairs.length === 0) {
        errors.push(`${label}: VP13 ${key} missing data.unit or non-empty data.pairs`);
      } else if (pic.data.pairs.some((row) => !Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !row[0].trim() || typeof row[1] !== 'number' || !Number.isFinite(row[1]))) {
        errors.push(`${label}: VP13 ${key} data.pairs entries must be [label, finite number]`);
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
          const cScreen = Array.isArray(pic.data?.pairs) ? classifyPairsInText(pic.alt, pic.data.pairs) : { mode: 'invalid' };
          const cPrint = Array.isArray(pp.data?.pairs) ? classifyPairsInText(pp.alt, pp.data.pairs) : { mode: 'invalid' };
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
          const cScreen = Array.isArray(sp.data?.pairs) ? classifyPairsInText(sp.alt, sp.data.pairs) : { mode: 'invalid' };
          const cPrint = Array.isArray(pic.data?.pairs) ? classifyPairsInText(pic.alt, pic.data.pairs) : { mode: 'invalid' };
          if (cScreen.mode !== cPrint.mode || sp.alt !== pic.alt) {
            errors.push(`${label}: VP13 ${key} alt/mode (${cPrint.mode}) differs from "${pic.printOf}" (${cScreen.mode})`);
          }
        }
      }
    }
  }

  // VP3: flat folder — no unindexed files, no subdirectories, no symlinks
  for (const name of fs.readdirSync(packDir).sort()) {
    if (name.startsWith('.')) continue;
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
