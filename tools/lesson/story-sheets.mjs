// Format 2 only: the picture sheets of a story scene, the helper icons of its help, the marks that
// show where a moved piece sits, and a pinned picture placed on a teaching block
// (FORMAT2-SPEC-ELA-VISUALS-WIRING v3, sections 3.3, 3.7, 4.1, 4.5, 5.3 and 6.3). Rules V1 to V10.
//
// The server (api/src/stories.js, sheetsOf and marksOf) and the page (site/js/story-sheets.js,
// readSheets, readIcons and planMarks) each drop what is not well formed, without a word. This file
// is where a lesson is told: whatever passes here reaches a child whole, and draws.
//
//   checkSheetShapes  what each field holds, and whether it fits the pinned pack and the sheets on
//                     screen. Run with the story shape rules.
//   checkSheetCopy    what the words say: one printed source in one place, the covered picture's
//                     caption kept away, silence, a graph's data given once, and no adult term in
//                     what a child reads on a sheet (S14). Run only when every shape is sound.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { isObject, isList, whole, distinct, canon, textsIn, HEX64 } from './shapes.mjs';
import { phrase, contains, spoken, childCopy } from './story-text.mjs';
import { FORBIDDEN_KEYS } from './story-props.mjs';
import { classifyPairsInText } from '../lib/verify-scene-pictures.mjs';

/** Where the picture packs are kept. A test may name another folder (options.scenePictures). */
export const SCENE_PICTURES = fileURLToPath(new URL('../../assets/scene-pictures', import.meta.url));

const PACK_ID = /^(?:k|[1-5])-[a-z0-9][a-z0-9-]{0,40}$/;
const PICTURE_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
const SHORT_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
/** The page draws a `piece` as the pointer only when its id is this (site/js/story-sheets.js, pieceLook). */
const POINTER_ID = /^pointer(?:-|$)/;
const PIN_FIELDS = ['packId', 'version', 'manifestSha256'];
const PICTURE_FIELDS = ['key', 'type', 'width', 'height'];
const PICTURE_TYPES = ['svg', 'webp'];
const SHEET_FIELDS = ['heading', 'picture', 'equivalent', 'lines', 'caption', 'covered'];
const ICON_FIELDS = ['sheet', 'picture', 'equivalent'];
const MARK_FIELDS = ['spot', 'sheet', 'target'];
const TARGET_FIELDS = { heading: [], line: ['index'], picture: [], caption: [], anchor: ['name', 'x', 'y', 'slots', 'stepX'] };
const MOST_SHEETS = 3;
const MOST_LINES = 6;
const MOST_ICONS = 3;
const MOST_MARKS = 8;
const MOST_SIDE = 4096;
const MOST_SLOTS = 4;
const MOST_PLACED = 3;
const helpCues = ['pictureAfterMiss', 'pictureThatStays', 'childCanMove'];
/** The fields this file looks at on an `art`. stories.mjs takes them out before its own field check. */
const ART_FIELDS = ['sheets', 'stage', 'icons', 'marks'];

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const words = (value, least, most) => typeof value === 'string' && value.trim().length > 0 && value.length >= least && value.length <= most;
const shortId = (value) => typeof value === 'string' && SHORT_ID.test(value);
const fraction = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
const listOf = (value) => (Array.isArray(value) ? value.filter(isObject) : []);
const count = (text) => (text ? text.split(' ').length : 0);

/** A value without the named fields, for a field check that does not know them. Anything but an object is given back as it is. */
export function without(value, names) {
  return isObject(value) ? Object.fromEntries(Object.entries(value).filter(([name]) => !names.includes(name))) : value;
}
/** An `art` without the fields of this file. */
export const artView = (art) => without(art, ART_FIELDS);

/** An object with these fields and no other. A forbidden name is not reported here: P-M3 names it. */
function exact(code, where, value, required, optional, fail) {
  if (!isObject(value)) { fail(code, `${where}: must be an object`); return false; }
  for (const name of required) if (!Object.hasOwn(value, name)) fail(code, `${where}: "${name}" is missing`);
  for (const name of Object.keys(value)) {
    if (!required.includes(name) && !optional.includes(name) && !FORBIDDEN_KEYS.has(name)) fail(code, `${where}: "${name}" is not a field here`);
  }
  return true;
}

/**
 * No answer or marking field anywhere in a sheet, an icon, a mark or a placed picture (spec 5.6).
 * `key` is the one name with a second meaning: it is allowed at exactly `picture.key` of an entry.
 */
function scanEntries(list, where, fail, pictures) {
  const scan = (value, at, keyAllowed) => {
    if (Array.isArray(value)) { value.forEach((one, i) => scan(one, `${at}[${i}]`, false)); return; }
    if (!isObject(value)) return;
    for (const [name, inner] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(name) && !(keyAllowed && name === 'key')) fail('P-M3', `${at}: forbidden key "${name}"`);
      else scan(inner, `${at}.${name}`, false);
    }
  };
  if (!Array.isArray(list)) return;
  list.forEach((entry, i) => {
    if (!isObject(entry)) return;
    for (const [name, inner] of Object.entries(entry)) {
      const at = `${where}[${i}]`;
      if (FORBIDDEN_KEYS.has(name)) fail('P-M3', `${at}: forbidden key "${name}"`);
      else scan(inner, `${at}.${name}`, pictures && name === 'picture');
    }
  });
}

// ---------------------------------------------------------------------------------------------
// V1: the pin and the pack it names.

const withheldOf = (picture) => {
  const w = picture.withheld;
  const fine = isObject(w) && typeof w.text === 'string' && phrase(w.text) && isList(w.words, 1, 40) && w.words.every((word) => typeof word === 'string' && phrase(word));
  return fine ? w : null;
};

/**
 * The pack a lesson pins.
 * @returns {null | { broken: true } | { pictures: Map<string, object>, familyOf: (key: string) => object|null, relied: object[] }}
 *   null when the lesson pins none; `broken` when the pin or the pack is refused (V1 is reported).
 *   A family is a picture and its variants (`variantOf`). `familyOf` gives one only when it is
 *   protected: a member carries a `withheld` block, or the lesson lists a member in `protected`.
 *   `sound` says every member carries the same well-formed block. `relied` are the families the
 *   lesson lists.
 */
export function scenePack({ lesson, options }, fail) {
  if (!Object.hasOwn(lesson, 'scenePictures')) return null;
  const pin = lesson.scenePictures;
  const no = (message) => { fail('V1', `scenePictures: ${message}`); return { broken: true }; };
  if (!isObject(pin)) return no('must be an object');
  const names = Object.keys(pin);
  const missing = PIN_FIELDS.filter((name) => !names.includes(name));
  const extra = names.filter((name) => !PIN_FIELDS.includes(name) && name !== 'protected');
  if (missing.length > 0) return no(`"${missing[0]}" is missing`);
  if (extra.length > 0) return no(`"${extra[0]}" is not a field of the pin`);
  const exactPin = typeof pin.packId === 'string' && PACK_ID.test(pin.packId) && whole(pin.version, 1, 999_999) && typeof pin.manifestSha256 === 'string' && HEX64.test(pin.manifestSha256);
  if (!exactPin) return no('must pin an exact packId, whole-number version and manifestSha256 ("latest" is not allowed)');
  const listed = 'protected' in pin ? pin.protected : [];
  if ('protected' in pin && !(isList(listed, 1, 4) && listed.every((key) => typeof key === 'string' && PICTURE_KEY.test(key)) && distinct(listed))) {
    return no('protected must list 1 to 4 different picture keys');
  }
  const named = `pack ${pin.packId} version ${pin.version}`;
  let manifest;
  try {
    const bytes = readFileSync(path.join(options.scenePictures ?? SCENE_PICTURES, pin.packId, `v${pin.version}`, 'manifest.json'));
    if (sha(bytes) !== pin.manifestSha256) return no(`the manifest of ${named} on this computer does not have the pinned hash`);
    manifest = JSON.parse(bytes.toString('utf8'));
  } catch {
    return no(`cannot read the manifest of ${named}`);
  }
  if (!isObject(manifest) || manifest.packId !== pin.packId || manifest.version !== pin.version || !isObject(manifest.pictures)) return no(`the manifest read is not that of ${named}`);
  const pictures = new Map(Object.entries(manifest.pictures).filter(([key, picture]) => PICTURE_KEY.test(key) && isObject(picture)));
  for (const key of listed) if (!pictures.has(key)) return no(`protected names "${key}", which is not a picture of ${named}`);

  const rootOf = (key) => {
    const seen = new Set();
    let at = key;
    while (!seen.has(at) && typeof pictures.get(at).variantOf === 'string' && pictures.has(pictures.get(at).variantOf)) { seen.add(at); at = pictures.get(at).variantOf; }
    return at;
  };
  const members = new Map();
  for (const key of pictures.keys()) {
    const root = rootOf(key);
    members.set(root, [...(members.get(root) ?? []), key]);
  }
  const families = new Map();
  for (const [root, keys] of members) {
    if (!keys.some((key) => 'withheld' in pictures.get(key) || listed.includes(key))) continue;
    const blocks = keys.map((key) => withheldOf(pictures.get(key)));
    const sound = blocks.every(Boolean) && blocks.every((block) => canon(block) === canon(blocks[0]));
    const family = { root, keys, withheld: blocks.find(Boolean) ?? null, sound, listed: keys.some((key) => listed.includes(key)) };
    for (const key of keys) families.set(key, family);
  }
  const relied = [...new Set(listed.map((key) => families.get(key)))];
  // The lesson's side of the bargain (spec 4.5, rule 2): it fails even when pack and pin agree.
  for (const family of relied) {
    if (!family.sound) fail('V6', `scenePictures: the lesson relies on ${family.keys.join(' and ')} being protected, and ${named} no longer gives every one of them the same withheld words`);
  }
  return { pictures, familyOf: (key) => families.get(key) ?? null, relied };
}

// ---------------------------------------------------------------------------------------------
// V2 and V3: a picture and its words, against the pack.

/** The pack's own record of a picture a lesson names, or null. `use` is 'sheet', 'icon' or 'block'. */
function pictureOf(value, where, pack, use, fail) {
  const names = isObject(value) ? Object.keys(value).filter((name) => name === 'key' || !FORBIDDEN_KEYS.has(name)) : [];
  const fine = isObject(value) && names.length === PICTURE_FIELDS.length && PICTURE_FIELDS.every((name) => Object.hasOwn(value, name)) &&
    typeof value.key === 'string' && PICTURE_KEY.test(value.key) && PICTURE_TYPES.includes(value.type) && whole(value.width, 1, MOST_SIDE) && whole(value.height, 1, MOST_SIDE);
  if (!fine) { fail('V2', `${where}: a picture is exactly key, type ("svg" or "webp"), width and height (whole numbers from 1 to ${MOST_SIDE})`); return null; }
  if (!pack) { fail('V2', `${where}: names the picture "${value.key}", and the lesson pins no scenePictures pack`); return null; }
  if (pack.broken) return null;
  const known = pack.pictures.get(value.key);
  if (!known) { fail('V2', `${where}: "${value.key}" is not a picture of the pinned pack`); return null; }
  if (known.type !== value.type || known.width !== value.width || known.height !== value.height) {
    fail('V2', `${where}: "${value.key}" is ${known.type}, ${known.width} by ${known.height} in the pack; the lesson says ${value.type}, ${value.width} by ${value.height}`);
  }
  if (use === 'icon' && known.kind !== 'icon') fail('V2', `${where}: a help icon names a picture of kind "icon"; "${value.key}" is a ${known.kind}`);
  if (use !== 'icon' && known.kind === 'icon') fail('V2', `${where}: "${value.key}" is an icon, and an icon is shown only as a help icon`);
  return known;
}

function equivalentOf(holder, where, known, fail) {
  if (!('equivalent' in holder)) fail('V3', `${where}: a picture needs its words in "equivalent"`);
  else if (!words(holder.equivalent, 5, 600)) fail('V3', `${where}: equivalent must be 5 to 600 characters`);
  else if (known && holder.equivalent !== known.alt) fail('V3', `${where}: equivalent must be the pack's description of the picture, character for character`);
}

// ---------------------------------------------------------------------------------------------
// V4 (and the parts of V6 that one sheet shows by itself): the sheets of one art.

/**
 * The sheets of one art, for the checks that need the sheets on screen. `sound` is false when the
 * list itself is refused (V4): which sheets a child would see is then not known, so nothing is said
 * about an icon or a mark that names one.
 */
function sheetsShape(list, where, pack, fail) {
  let sound = true;
  const form = (message) => { sound = false; fail('V4', message); };
  if (!isList(list, 1, MOST_SHEETS)) { form(`${where}: sheets must list 1 to ${MOST_SHEETS} sheets`); return { sheets: [], sound }; }
  const out = [];
  const seen = new Set();
  for (const [i, sheet] of list.entries()) {
    const at = `${where} sheet ${isObject(sheet) && shortId(sheet.id) ? sheet.id : i + 1}`;
    if (!exact('V4', at, sheet, ['id'], SHEET_FIELDS, (code, message) => form(message))) { sound = false; continue; }
    if (!shortId(sheet.id)) { form(`${at}: id must be 1 to 32 lower-case letters, digits and dashes`); continue; }
    if (seen.has(sheet.id)) { form(`${where}: two sheets share the id "${sheet.id}"`); continue; }
    seen.add(sheet.id);
    out.push(sheet);
    if ('heading' in sheet && !words(sheet.heading, 1, 24)) form(`${at}: heading must be 1 to 24 characters`);
    const card = 'lines' in sheet;
    if (card === 'picture' in sheet) { form(`${at}: a sheet is a picture or a text card; it needs exactly one of "picture" and "lines"`); continue; }
    if (card) {
      if (!(isList(sheet.lines, 1, MOST_LINES) && sheet.lines.every((line) => words(line, 1, 120)))) form(`${at}: lines must list 1 to ${MOST_LINES} lines of 1 to 120 characters`);
      for (const name of ['equivalent', 'caption', 'covered']) if (name in sheet) form(`${at}: "${name}" belongs to a picture sheet, not a text card`);
      continue;
    }
    const known = pictureOf(sheet.picture, at, pack, 'sheet', fail);
    equivalentOf(sheet, at, known, fail);
    if ('caption' in sheet && !words(sheet.caption, 1, 120)) form(`${at}: caption must be 1 to 120 characters`);
    if ('covered' in sheet && sheet.covered !== true) form(`${at}: covered can only be the value true`);
    if ('covered' in sheet && 'caption' in sheet) fail('V6', `${at}: a picture is covered or captioned, never both`);
    if (!known) continue;
    const family = pack.familyOf(sheet.picture.key);
    if (!family) {
      if ('covered' in sheet) fail('V6', `${at}: only a protected picture is covered, and "${sheet.picture.key}" is not one`);
      continue;
    }
    if (!family.sound && !family.listed) fail('V6', `${at}: the pack does not give ${family.keys.join(' and ')} the same withheld words`);
    if (!('covered' in sheet) && !('caption' in sheet)) fail('V6', `${at}: "${sheet.picture.key}" is protected; show it covered, or with its approved caption`);
    if ('caption' in sheet && family.withheld && sheet.caption !== family.withheld.text) fail('V6', `${at}: the caption of "${sheet.picture.key}" must be the pack's withheld sentence, character for character`);
  }
  const pictured = out.filter((sheet) => 'picture' in sheet);
  if (pictured.length >= 2 && pictured.some((sheet) => !('heading' in sheet))) form(`${where}: with two or more picture sheets, each needs a heading`);
  return { sheets: out, sound };
}

// ---------------------------------------------------------------------------------------------
// V7: what only help may hold.

function iconsShape(icons, where, onScreen, pack, fail) {
  if (!isList(icons, 1, MOST_ICONS)) { fail('V7', `${where}: icons must list 1 to ${MOST_ICONS} icons`); return; }
  const ids = onScreen && new Set(onScreen.map((sheet) => sheet.id));
  const seen = new Set();
  for (const [i, icon] of icons.entries()) {
    const at = `${where} icon ${i + 1}`;
    if (!exact('V7', at, icon, ICON_FIELDS, [], fail)) continue;
    if (!shortId(icon.sheet) || (ids && !ids.has(icon.sheet))) fail('V7', `${at}: names the sheet "${String(icon.sheet)}", which is not on screen`);
    else if (seen.has(icon.sheet)) fail('V7', `${at}: two icons name the sheet "${icon.sheet}"`);
    seen.add(icon.sheet);
    equivalentOf(icon, at, pictureOf(icon.picture, at, pack, 'icon', fail), fail);
  }
}

/** Where one target sits and how many pieces it holds, or null when it is not well formed. Whether it fits `sheet` is reported either way. */
function targetOf(target, at, sheet, pack, fail) {
  if (!isObject(target) || typeof target.on !== 'string' || !Object.hasOwn(TARGET_FIELDS, target.on)) {
    fail('V7', `${at}: target.on must be heading, line, picture, caption or anchor`);
    return null;
  }
  const allowed = ['on', ...TARGET_FIELDS[target.on]];
  const extra = Object.keys(target).filter((name) => !allowed.includes(name) && !FORBIDDEN_KEYS.has(name));
  if (extra.length > 0) { fail('V7', `${at}: a "${target.on}" target has no field "${extra[0]}"`); return null; }
  const pictured = sheet && 'picture' in sheet;
  if (target.on === 'heading') {
    if (sheet && !('heading' in sheet)) fail('V7', `${at}: the sheet "${sheet.id}" has no heading to mark`);
    return { place: 'heading', holds: 1 };
  }
  if (target.on === 'line') {
    if (!whole(target.index, 0, MOST_LINES - 1)) { fail('V7', `${at}: a "line" target needs index, a whole number from 0`); return null; }
    if (sheet && !(Array.isArray(sheet.lines) && target.index < sheet.lines.length)) fail('V7', `${at}: the sheet "${sheet.id}" has no line ${target.index}`);
    return { place: `line ${target.index}`, holds: 1 };
  }
  if (target.on === 'picture') {
    if (sheet && !pictured) fail('V7', `${at}: the sheet "${sheet.id}" has no picture to mark`);
    return { place: 'picture', holds: 1 };
  }
  if (target.on === 'caption') {
    if (sheet && !(pictured && 'caption' in sheet && !('covered' in sheet))) fail('V7', `${at}: a caption target needs a picture sheet with a caption that is not covered`);
    return { place: 'caption', holds: 1 };
  }
  const { name, x, y, slots } = target;
  const formed = typeof name === 'string' && PICTURE_KEY.test(name) && fraction(x) && fraction(y) && whole(slots, 1, MOST_SLOTS) &&
    (slots === 1 ? !Object.hasOwn(target, 'stepX') : fraction(target.stepX) && target.stepX > 0);
  if (!formed) { fail('V7', `${at}: an anchor target is name, x and y (0 to 1), slots (1 to ${MOST_SLOTS}), and stepX only when slots is over 1`); return null; }
  if (sheet && !pictured) fail('V7', `${at}: the sheet "${sheet.id}" has no picture to hold an anchor`);
  else if (sheet && pack && !pack.broken) {
    const anchors = pack.pictures.get(sheet.picture?.key)?.anchors;
    const known = isObject(anchors) && Object.hasOwn(anchors, name) && isObject(anchors[name]) ? anchors[name] : null;
    if (!known) fail('V7', `${at}: the picture on sheet "${sheet.id}" has no anchor "${name}"`);
    else if (known.x !== x || known.y !== y || known.slots !== slots || (slots > 1 && known.stepX !== target.stepX)) fail('V7', `${at}: the numbers of anchor "${name}" differ from the pack's`);
  }
  return { place: `anchor ${name}`, holds: slots };
}

function marksShape(miss, where, onScreen, pack, fail) {
  if (!('movableItems' in miss && 'spots' in miss)) { fail('V7', `${where}: marks show where a moved piece sits; they need movableItems and spots`); return; }
  if (!isList(miss.marks, 1, MOST_MARKS)) { fail('V7', `${where}: marks must list 1 to ${MOST_MARKS} marks`); return; }
  const spots = new Map(listOf(miss.spots).filter((spot) => typeof spot.id === 'string').map((spot) => [spot.id, spot]));
  const sheets = new Map((onScreen ?? []).map((sheet) => [sheet.id, sheet]));
  const marked = new Map();
  const taken = new Set();
  const wholePicture = new Set();
  const anchored = new Set();
  for (const [i, mark] of miss.marks.entries()) {
    const at = `${where} mark ${i + 1}`;
    if (!exact('V7', at, mark, MARK_FIELDS, [], fail)) continue;
    const spot = spots.get(mark.spot);
    const sheet = sheets.get(mark.sheet);
    if (!spot) fail('V7', `${at}: names the spot "${String(mark.spot)}", which this scene does not have`);
    else marked.set(spot.id, (marked.get(spot.id) ?? 0) + 1);
    if (!sheet && (onScreen || !shortId(mark.sheet))) fail('V7', `${at}: names the sheet "${String(mark.sheet)}", which is not on screen`);
    const target = targetOf(mark.target, at, sheet, pack, fail);
    if (!target) continue;
    if (spot && !(Number.isSafeInteger(spot.capacity) && spot.capacity >= 1 && spot.capacity <= target.holds)) {
      fail('V7', `${at}: the spot "${spot.id}" takes ${String(spot.capacity)} pieces, and its target holds ${target.holds}`);
    }
    if (!sheet) continue;
    const place = `${sheet.id} ${target.place}`;
    if (taken.has(place)) fail('V7', `${at}: two marks share the target ${target.place} of sheet "${sheet.id}"`);
    taken.add(place);
    if (mark.target.on === 'picture') wholePicture.add(sheet.id);
    if (mark.target.on === 'anchor') anchored.add(sheet.id);
  }
  for (const id of spots.keys()) {
    const n = marked.get(id) ?? 0;
    if (n !== 1) fail('V7', `${where}: the spot "${id}" has ${n === 0 ? 'no mark' : 'more than one mark'}; every spot has exactly one`);
  }
  for (const id of wholePicture) if (anchored.has(id)) fail('V7', `${where}: sheet "${id}" is marked both as a whole picture and at a point on it`);
  // A piece that says it is a pointer must be one the page draws as a pointer, not as a counter.
  for (const item of listOf(miss.movableItems)) {
    if (item.kind === 'piece' && typeof item.label === 'string' && contains(item.label, 'pointer') && !(typeof item.id === 'string' && POINTER_ID.test(item.id))) {
      fail('V7', `${where}: the piece "${String(item.id)}" is labelled as a pointer; on a sheet only the id "pointer" or "pointer-…" is drawn as one`);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// A pinned picture placed on a teaching block, with the link to the line that holds a graph's data.

const linesOf = (block) => block.text.split(/\r?\n/);

/** A graph's pairs, and whether its own description states them: 'complete', 'scale-only', or null when neither holds. */
function graphOf(known) {
  if (known.kind !== 'graph') return null;
  const pairs = isObject(known.data) ? known.data.pairs : null;
  let read;
  try { read = classifyPairsInText(known.alt, pairs); } catch { read = { mode: 'invalid', ok: false }; }
  return { pairs, mode: read.ok ? read.mode : null };
}
/** Why `text` does not hold every pair in order, as VP13 tests it; null when it does. */
const lacksPairs = (text, pairs) => {
  try {
    const read = classifyPairsInText(text, pairs);
    return read.ok && read.mode === 'complete' ? null : read.reason ?? 'the pairs are not all there';
  } catch {
    return 'the pairs could not be read';
  }
};

/**
 * Whether `text` gives every pair at all: each label followed by its own value, in any order, any
 * number of times, with or without other data beside them. This is the test for data given a second
 * time. It is looser than `lacksPairs` on purpose: a line that fails VP13 because it says the pairs
 * twice, or out of order, still says them. A value is read as VP13 reads one: a whole number with
 * no sign, and nothing joined to it ("40", "3.5", "3.0", "3,000", "3/4", "3%" and "4½" are not 4 or 3).
 */
function statesEvery(text, pairs) {
  const escaped = (label) => label.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return pairs.every(([label, value]) => {
    const said = new RegExp(`(?<![\\p{L}\\p{N}])${escaped(label)}[\\s,:=()]+(?:(?:has|had|is|was|with|only|about|almost|nearly|just|roughly|around)[\\s,:=()]+)*(\\d+)(?![.,]\\d)(?=[\\s,.;:!?)]|$)`, 'giu');
    return [...text.matchAll(said)].some((hit) => Number(hit[1]) === value);
  });
}

function blockPictures(block, pack, fail) {
  const at = `teaching block ${String(block.id)}`;
  if (typeof block.text !== 'string') { fail('V4', `${at}: only a block with text places pictures`); return; }
  if (!isList(block.pictures, 1, MOST_PLACED)) { fail('V4', `${at}: pictures must list 1 to ${MOST_PLACED} pictures`); return; }
  scanEntries(block.pictures, `${at}.pictures`, fail, true);
  const lines = linesOf(block);
  const seen = new Set();
  for (const [i, placed] of block.pictures.entries()) {
    const where = `${at} picture ${i + 1}`;
    if (!exact('V4', where, placed, ['picture', 'equivalent'], ['dataIn'], fail)) continue;
    const known = pictureOf(placed.picture, where, pack, 'block', fail);
    equivalentOf(placed, where, known, fail);
    const link = placed.dataIn;
    let linked = null;
    if ('dataIn' in placed) {
      const passage = block.kind === 'passage';
      const formed = isObject(link) && Object.keys(link).every((name) => ['block', 'line'].includes(name)) && Object.hasOwn(link, 'block') && Object.hasOwn(link, 'line') === passage;
      if (!formed) fail('V10', `${where}: dataIn is { "block" }, and in a passage { "block", "line" }`);
      else if (link.block !== block.id) fail('V10', `${where}: dataIn must name the block the picture is placed on, "${block.id}"`);
      else if (passage && !(whole(link.line, 0, lines.length - 1))) fail('V10', `${where}: dataIn.line must be a line of the passage, from 0 to ${lines.length - 1}`);
      else linked = passage ? lines[link.line] : block.text;
    }
    if (!known) continue;
    if (seen.has(placed.picture.key)) fail('V5', `${where}: "${placed.picture.key}" is placed twice on this block`);
    seen.add(placed.picture.key);
    if (pack.familyOf(placed.picture.key)) fail('V6', `${where}: "${placed.picture.key}" is protected; it is shown only on a story sheet, covered or with its approved caption`);
    const graph = graphOf(known);
    if (!graph) {
      if ('dataIn' in placed) fail('V10', `${where}: only a graph links to a line of data`);
      continue;
    }
    if (!graph.mode) { fail('V10', `${where}: the pack's description of "${placed.picture.key}" holds some of its data but not all, in order`); continue; }
    if (graph.mode === 'complete') {
      if ('dataIn' in placed) fail('V10', `${where}: the description of "${placed.picture.key}" states every value; it takes no dataIn link`);
      if (statesEvery(block.text, graph.pairs)) fail('V10', `${where}: the description of "${placed.picture.key}" states every value, and so does the text of this block; give the data once`);
    } else if (!('dataIn' in placed)) {
      fail('V10', `${where}: the description of "${placed.picture.key}" gives no value; link it to the line that does with dataIn`);
    } else if (linked !== null) {
      const why = lacksPairs(linked, graph.pairs);
      if (why) fail('V10', `${where}: the line dataIn names does not hold every value of "${placed.picture.key}", in order (${why})`);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The shape pass.

const clipOf = (lesson, story, i) => `${lesson.stories.length > 1 ? `${story.id}.` : ''}scene-${i + 1}`;

/**
 * Every new field, wherever a lesson wrote it. Nothing here assumes the story shape rules passed:
 * a part that is not an object is their finding, and is stepped over.
 */
export function checkSheetShapes(lesson, pack, fail) {
  for (const story of lesson.stories) {
    if (!isObject(story)) continue;
    if ('marks' in story) fail('V7', `story ${String(story.id)}: marks belong on a question's miss`);
    if (!Array.isArray(story.scenes)) continue;
    for (const [i, scene] of story.scenes.entries()) {
      if (!isObject(scene)) continue;
      const clip = clipOf(lesson, story, i);
      const art = isObject(scene.art) ? scene.art : {};
      const miss = isObject(scene.miss) ? scene.miss : null;
      const helpArt = miss && isObject(miss.art) ? miss.art : null;
      if ('marks' in scene) fail('V7', `${clip}: marks belong on the question's miss`);
      for (const [one, where] of [[art, clip], [helpArt ?? {}, `${clip} help art`]]) {
        if ('marks' in one) fail('V7', `${where}: marks belong on the question's miss, beside its pieces and spots`);
        scanEntries(one.sheets, `${where}.sheets`, fail, true);
        scanEntries(one.icons, `${where}.icons`, fail, true);
      }
      if ('stage' in art && art.stage !== 'plain') fail('V9', `${clip}: stage can only be "plain"`);
      if (helpArt && 'stage' in helpArt) fail('V9', `${clip} help art: the stage belongs to the scene's own art; help cannot set it`);
      if ('icons' in art) fail('V7', `${clip}: icons belong to help art only`);
      const none = { sheets: [], sound: true };
      const { sheets: base, sound: baseSound } = 'sheets' in art ? sheetsShape(art.sheets, clip, pack, fail) : none;
      const { sheets: help, sound: helpSound } = helpArt && 'sheets' in helpArt ? sheetsShape(helpArt.sheets, `${clip} help art`, pack, fail) : none;
      // Help art's own sheets are what is on screen while help shows them; otherwise the scene's stay.
      const onScreen = !(baseSound && helpSound) ? null : help.length > 0 ? help : base;
      if (helpArt && 'icons' in helpArt) iconsShape(helpArt.icons, `${clip} help art`, onScreen, pack, fail);
      if (miss && 'marks' in miss) {
        scanEntries(miss.marks, `${clip} miss.marks`, fail, false);
        marksShape(miss, `${clip} miss`, onScreen, pack, fail);
      }
      const usable = pack && !pack.broken;
      const inFamily = (sheet) => usable && typeof sheet.picture?.key === 'string' && Boolean(pack.familyOf(sheet.picture.key));
      const shown = base.some(inFamily);
      if (shown && helpArt && 'sheets' in helpArt) fail('V6', `${clip}: a scene that shows a protected picture gives help no sheets of its own`);
      if (help.some(inFamily)) fail('V6', `${clip} help art: a protected picture is never shown by help`);
      if (shown && art.stage !== 'plain') fail('V9', `${clip}: a scene that shows a protected picture sets stage "plain"`);
      if (art.stage === 'plain') {
        if (!(Array.isArray(art.layers) && art.layers.length === 0)) fail('V9', `${clip}: a plain stage has no layers`);
        if (helpArt && !(Array.isArray(helpArt.layers) && helpArt.layers.length === 0)) fail('V9', `${clip} help art: a plain stage has no layers`);
        if (helpArt && 'icons' in helpArt) fail('V9', `${clip} help art: a plain stage has no icons`);
      }
    }
  }
  const sections = isObject(lesson.teaching) ? Object.values(lesson.teaching) : [];
  for (const block of sections.flatMap((list) => listOf(list))) if ('pictures' in block) blockPictures(block, pack, fail);
}

// ---------------------------------------------------------------------------------------------
// The copy pass: V5, V6, V8 and V10. Every shape is sound when this runs.

const SENTENCE_END = /[.!?。！？]+["'\p{Pf}\p{Pe}]*(?=\s|$)/u;
const sentencesOf = (text) => text.split(SENTENCE_END).map(phrase).filter(Boolean);
/** A text and each sentence in it, as compared words. A lone word is no printed source by itself. */
const partsOf = (text) => [...new Set([phrase(text), ...sentencesOf(text)])].filter((part) => count(part) >= 2);
/** How often `part` stands in `text`, as whole words. */
function times(text, part) {
  const all = phrase(text).split(' ');
  const wanted = phrase(part).split(' ');
  let n = 0;
  for (let i = 0; i + wanted.length <= all.length; i++) if (wanted.every((word, j) => all[i + j] === word)) n++;
  return n;
}

/** What one scene prints: each text with where it is, and what kind of thing it is. */
function printed(scene, q) {
  const out = [];
  const add = (where, text, kind) => out.push({ where, text, kind });
  const sheets = (art, named) => {
    for (const sheet of art.sheets ?? []) {
      (sheet.lines ?? []).forEach((line, n) => add(`${named} "${sheet.id}" line ${n + 1}`, line, 'line'));
      if ('equivalent' in sheet) add(`the picture words of ${named} "${sheet.id}"`, sheet.equivalent, 'equivalent');
      if ('caption' in sheet) add(`the caption of ${named} "${sheet.id}"`, sheet.caption, 'caption');
    }
  };
  add('the picture description', scene.art.description, 'text');
  sheets(scene.art, 'sheet');
  if (scene.miss) {
    add('the help picture description', scene.miss.art.description, 'text');
    sheets(scene.miss.art, 'help sheet');
    (scene.miss.art.icons ?? []).forEach((icon) => add(`the icon words on sheet "${icon.sheet}"`, icon.equivalent, 'equivalent'));
    for (const cue of helpCues) add(`miss.${cue}`, scene.miss[cue], 'text');
  }
  if (q) add('the question', q.prompt, 'text');
  return out;
}

/** Words a child reads on a sheet by themselves: a line or a caption. */
const isSource = (entry) => entry.kind === 'line' || entry.kind === 'caption';

/** V5: one printed source, one place. */
function onePlace(clip, scene, texts, q, fail) {
  const told = new Set();
  const twice = (a, b) => {
    const pair = [a, b].sort().join(' | ');
    if (told.has(pair)) return;
    told.add(pair);
    fail('V5', a === b ? `${clip}: ${a} says the same sentence twice` : `${clip}: the same words are in ${a} and in ${b}; a printed source is in one place`);
  };
  // The same sentence twice. A sentence of one word counts when a sheet prints it as a sentence of
  // its own ("Stop!" twice on a card); a word that two longer sentences share is not a repeat.
  const places = new Map();
  for (const entry of texts) {
    for (const sentence of sentencesOf(entry.text)) places.set(sentence, [...(places.get(sentence) ?? []), entry]);
  }
  for (const [sentence, entries] of places) {
    if (entries.length < 2 || (count(sentence) < 2 && !entries.some(isSource))) continue;
    for (const other of entries.slice(1)) twice(entries[0].where, other.where);
  }
  // A whole line or caption of a sheet, or a sentence of one, inside another text is the same source again.
  for (const source of texts.filter(isSource)) {
    for (const other of texts) {
      if (other !== source && partsOf(source.text).some((part) => contains(other.text, part))) twice(source.where, other.where);
    }
  }
  if (q?.type !== 'choose-one') return;
  // The choices are compared apart, and against what is on screen at one time: the scene's own
  // sheets, and the sheets help puts in their place. A choice may give a sheet line back as a
  // response (the glossary meanings, the two covers) only when every choice is there, each exactly
  // once, in the order of the lines. A one-word choice counts like any other.
  const labels = q.data.options.map((option) => phrase(option.label));
  for (const [named, sheets] of [['the sheets', scene.art.sheets ?? []], ['the help sheets', scene.miss?.art.sheets ?? []]]) {
    const units = sheets.flatMap((sheet) => sheet.lines ?? []).flatMap((line) => {
      const sentences = sentencesOf(line);
      return sentences.length > 1 ? [phrase(line), ...sentences] : [phrase(line)];
    });
    const found = labels.map((label) => units.flatMap((unit, n) => (label && unit === label ? [n] : [])));
    if (found.every((at) => at.length === 0)) continue;
    const once = found.every((at) => at.length === 1);
    const inOrder = once && found.every((at, i) => i === 0 || found[i - 1][0] < at[0]);
    if (!inOrder) fail('V5', `${clip}: the choices may repeat lines of ${named} only when every choice is there, each exactly once and in the order of the lines`);
  }
  for (const entry of texts.filter((one) => one.kind === 'caption' || one.kind === 'equivalent')) {
    const sentences = sentencesOf(entry.text);
    const repeats = (label) => partsOf(entry.text).some((part) => contains(label, part)) || (entry.kind === 'caption' && sentences.includes(phrase(label)));
    if (q.data.options.some((option) => repeats(option.label))) fail('V5', `${clip}: a choice repeats ${entry.where}`);
  }
}

/**
 * V8: a sheet's printed words are read by the child, in silence. The clips of a scene are its own
 * line, its hint, and in a scene with a question the calm line, which is said at the third miss.
 * A card is read as it is printed, so its lines are also taken together, in order, and held to what
 * one line is held to: a clip that says "Forest Trail.", or "The first cover says Forest Trail.",
 * reads a cover that prints Forest on one line and Trail on the next. The calm line is the same in
 * every scene of a story, so across the lines of a card only a whole sentence of it is a reading.
 * The lines of two cards are never joined.
 */
function silentSheets(clip, story, scene, passages, fail) {
  const formsOf = (lines) => lines.filter(Boolean).flatMap((n) => [n.text, spoken(n)]);
  const authored = formsOf([scene.narration, scene.miss?.narration]);
  const clips = [...authored, ...formsOf([scene.miss ? story.calmLine : null])];
  const said = new Set(clips.flatMap(sentencesOf));
  // A sentence of the text is a sentence a clip says, or a spoken sentence of two words or more stands whole in the text.
  const saysSentence = (text) => sentencesOf(text).some((sentence) => said.has(sentence)) || [...said].some((sentence) => count(sentence) >= 2 && contains(text, sentence));
  // Two words or more of the text, all of it or a sentence of it, stand inside a longer sentence of one of these clips.
  const saysPart = (text, among) => partsOf(text).some((part) => among.some((clipText) => contains(clipText, part)));
  for (const [art, named] of [[scene.art, 'sheet'], [scene.miss?.art, 'help sheet']]) {
    for (const sheet of art?.sheets ?? []) {
      const card = `${named} "${sheet.id}"`;
      const caption = 'caption' in sheet ? [[`the caption of ${card}`, sheet.caption]] : [];
      const units = [...(sheet.lines ?? []).map((line, n) => [`${card} line ${n + 1}`, line]), ...caption];
      const whole = 'lines' in sheet ? [[card, sheet.lines.join(' ')]] : [];
      // A passage sentence may be broken over the lines of one card.
      for (const [where, text] of [...whole, ...caption]) {
        for (const [sentence, id] of passages) {
          if (contains(text, sentence)) { fail('V8', `${clip}: ${where} holds independent reading from ${id}`); break; }
        }
      }
      const read = units.filter(([, text]) => saysPart(text, clips) || saysSentence(text));
      for (const [where] of read) fail('V8', `${clip}: the narration reads ${where} aloud`);
      if (read.length === 0 && whole.some(([, text]) => saysPart(text, authored) || saysSentence(text))) fail('V8', `${clip}: the narration reads ${card} aloud, over its lines`);
    }
  }
}

// How the page reads a description when it puts two together (site/js/story-props.js: normDesc, splitSentences, containsCue).
const bareOf = (text) => String(text ?? '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
const cutOf = (text) => String(text ?? '').split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
const within = (all, part) => {
  const h = bareOf(all);
  const c = bareOf(part);
  if (!h || !c) return false;
  const chars = [...c];
  const first = chars[0];
  const last = chars.at(-1);
  const before = /\p{N}/u.test(first) ? '(?<![\\p{L}\\p{M}\\p{N}_$¢]|\\p{N}[.,/:])' : /[\p{L}\p{M}\p{N}_]/u.test(first) ? '(?<![\\p{L}\\p{M}\\p{N}_])' : '';
  const after = /\p{N}/u.test(last) ? '(?![\\p{L}\\p{M}\\p{N}_%¢]|[.,/:]\\p{N})' : /[\p{L}\p{M}\p{N}_]/u.test(last) ? '(?![\\p{L}\\p{M}\\p{N}_])' : '';
  return new RegExp(`${before}${c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${after}`, 'u').test(h);
};
const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');
const given = (value) => (typeof value === 'string' && value ? value : null);

/** The cue for the picture after `misses` wrong answers: the one after a miss, then from the second miss the one that stays (api/src/stories.js, helpOf). */
const cueAt = (miss, misses) => (misses >= 2 && given(miss.pictureThatStays) ? 'pictureThatStays' : 'pictureAfterMiss');

/**
 * The one paragraph the page prints on the stage once help shows, after `misses` wrong answers
 * (site/js/story-props.js, composeStageDescription): help's description alone when the stage is
 * replaced, otherwise the scene's description and after it the sentences of help's that neither
 * the scene's description nor the cue for that miss already holds. tests/unit holds this to the
 * page's own function.
 */
export function stageWords(scene, misses) {
  const miss = scene.miss;
  const base = trimmed(scene.art?.description);
  const own = trimmed(miss.art?.description);
  if (miss.stageMode === 'replace-after-trade' && own) return own;
  const cue = (given(miss[cueAt(miss, misses)]) ?? '').trim();
  const added = cutOf(own).filter((sentence) => bareOf(sentence) && !within(base, sentence) && !(cue && (within(cue, sentence) || within(sentence, cue))));
  return [base, added.join(' ')].filter(Boolean).join(' ');
}

/**
 * The name of the paragraph on the stage in help, for a message about these pairs: the scene's
 * description when it is all of the paragraph or gives the pairs by itself, help's when it is all
 * of the paragraph, and otherwise the two as the page joins them.
 */
function stageNamed(scene, stage, pairs) {
  const base = trimmed(scene.art.description);
  const own = trimmed(scene.miss.art.description);
  if (stage === base || (stage !== own && statesEvery(base, pairs))) return 'the picture description';
  if (stage === own) return 'the help picture description';
  return 'the picture description with the help picture description after it';
}

/**
 * V10 on a story sheet: a sheet has no link, so its graph must state its own data, and nothing a
 * child sees beside it states them again. What is seen together is one of two views: the scene
 * before any help, and the scene with its help, where help's own sheets take the place of the
 * scene's (site/js/story-sheets.js, sheetsOnScreen). What help prints changes with the misses, but
 * its sheets do not, so each thing help prints at any miss is beside the same sheets: the
 * paragraph on the stage, as it reads after the first miss and from the second (stageWords), the
 * three cues and the icon words. A text card is taken whole, its lines in order.
 */
function graphsOnce(clip, scene, q, pack, fail) {
  const question = q ? [['the question', q.prompt]] : [];
  const views = [{ named: 'sheet', sheets: scene.art.sheets ?? [], texts: [['the picture description', scene.art.description], ...question] }];
  if (scene.miss) {
    const own = scene.miss.art.sheets ?? [];
    views.push({
      named: own.length > 0 ? 'help sheet' : 'sheet',
      sheets: own.length > 0 ? own : scene.art.sheets ?? [],
      texts: [...[1, 2].map((misses) => stageWords(scene, misses)).map((stage) => [(pairs) => stageNamed(scene, stage, pairs), stage]),
        ...(scene.miss.art.icons ?? []).map((icon) => [`the icon words on sheet "${icon.sheet}"`, icon.equivalent]),
        ...helpCues.map((cue) => [`miss.${cue}`, scene.miss[cue]]), ...question],
    });
  }
  const told = new Set();
  const once = (message) => { if (!told.has(message)) { told.add(message); fail('V10', message); } };
  for (const view of views) {
    const beside = [...view.texts];
    for (const sheet of view.sheets) {
      const card = `${view.named} "${sheet.id}"`;
      if ('lines' in sheet) beside.push([card, sheet.lines.join(' ')]);
      if ('caption' in sheet) beside.push([`the caption of ${card}`, sheet.caption]);
      if ('equivalent' in sheet) beside.push([`the picture words of ${card}`, sheet.equivalent, sheet]);
    }
    for (const sheet of view.sheets) {
      const known = 'picture' in sheet ? pack.pictures.get(sheet.picture.key) : null;
      if (known?.kind !== 'graph') continue;
      const graph = graphOf(known);
      if (graph?.mode !== 'complete') {
        once(`${clip}: the description of "${sheet.picture.key}" does not state every value, and a story sheet cannot link to a line that does`);
        continue;
      }
      // The picture's own words are the one place its data is given.
      for (const [where, text, from] of beside) {
        if (from !== sheet && statesEvery(text, graph.pairs)) once(`${clip}: ${typeof where === 'function' ? where(graph.pairs) : where} states every value of "${sheet.picture.key}" again; give the data once`);
      }
    }
  }
}

/** S14: no adult term or code in what a child reads on a sheet: a heading, a line, a caption, or the words of a picture or an icon. */
function childWords(clip, scene, fail) {
  for (const [art, named] of [[scene.art, 'sheet'], [scene.miss?.art, 'help sheet']]) {
    for (const sheet of art?.sheets ?? []) {
      const at = `${clip} ${named} "${sheet.id}"`;
      if ('heading' in sheet) childCopy(sheet.heading, `${at} heading`, fail);
      (sheet.lines ?? []).forEach((line, n) => childCopy(line, `${at} line ${n + 1}`, fail));
      if ('caption' in sheet) childCopy(sheet.caption, `${at} caption`, fail);
      if ('equivalent' in sheet) childCopy(sheet.equivalent, `${at} picture words (the pack's description)`, fail);
    }
    for (const icon of art?.icons ?? []) childCopy(icon.equivalent, `${clip} icon on "${icon.sheet}" (the pack's description)`, fail);
  }
}

/** Everything one scene can show or speak (spec 4.5, rule 9). Ids and names are among them. */
function shownOrSpoken(story, scene, q) {
  const out = [...textsIn(scene), story.title, story.grownupTip, ...textsIn(story.calmLine ?? [])];
  // The question as a child is sent it (api/src/stories.js, questionOf): its prompt, its choices and its figure, with the figure's description.
  if (q) out.push(q.prompt, ...textsIn(q.data ?? []), ...textsIn(q.figure ?? []), ...('hint' in q ? [q.hint] : []));
  return out.filter((text) => typeof text === 'string');
}

/**
 * @param {object} ctx the checker's context, with its expanded questions
 * @param {object|null} pack what scenePack gave
 * @param {Map<string, string>} passages each protected passage sentence and its block (story-text.mjs)
 */
export function checkSheetCopy(ctx, pack, passages, fail) {
  const { lesson } = ctx;
  const shown = new Map(); // a protected family -> every scene sheet that shows one of its pictures
  const everySheet = [];
  for (const story of lesson.stories) {
    for (const [i, scene] of story.scenes.entries()) {
      const clip = clipOf(lesson, story, i);
      const base = scene.art.sheets ?? [];
      const help = scene.miss?.art.sheets ?? [];
      if (base.length + help.length + (scene.miss?.art.icons ?? []).length === 0) continue;
      const q = scene.action.kind === 'question' ? ctx.items.get(scene.action.questionId) ?? null : null;
      const texts = printed(scene, q);
      childWords(clip, scene, fail);
      onePlace(clip, scene, texts, q, fail);
      silentSheets(clip, story, scene, passages, fail);
      for (const sheet of [...base, ...help]) everySheet.push({ clip, sheet });
      if (!pack) continue;
      graphsOnce(clip, scene, q, pack, fail);
      const all = shownOrSpoken(story, scene, q);
      for (const sheet of base) {
        const family = 'picture' in sheet ? pack.familyOf(sheet.picture.key) : null;
        if (!family?.withheld) continue;
        shown.set(family, [...(shown.get(family) ?? []), { story, index: i, clip, sheet }]);
        const { text, words: banned } = family.withheld;
        if ('covered' in sheet) {
          for (const term of [text, ...banned]) {
            if (all.some((one) => contains(one, term))) fail('V6', `${clip}: "${term}" is withheld from the covered picture, and this scene shows or speaks it`);
          }
        } else {
          const n = all.reduce((sum, one) => sum + times(one, text), 0);
          if (n !== 1) fail('V6', `${clip}: the caption sentence is shown or spoken ${n} times here; it appears once, as the caption`);
        }
      }
    }
  }
  if (!pack) return;
  for (const family of new Set([...shown.keys(), ...pack.relied])) {
    if (!family.withheld) continue;
    // Only the approved caption, only on the family.
    for (const { clip, sheet } of everySheet) {
      const own = 'picture' in sheet && family.keys.includes(sheet.picture.key);
      // A card is read as it is printed: the sentence broken over two of its lines is still there.
      const texts = [...('lines' in sheet ? [sheet.lines.join(' ')] : []), ...('caption' in sheet && !own ? [sheet.caption] : [])];
      if (texts.some((one) => contains(one, family.withheld.text))) fail('V6', `${clip}: sheet "${sheet.id}" holds the withheld caption of ${family.keys.join(' and ')}`);
    }
  }
  for (const [family, places] of shown) {
    const reveals = places.filter((place) => 'caption' in place.sheet);
    const scenes = new Set(reveals.map((place) => place.clip));
    if (scenes.size !== 1) {
      fail('V6', `${family.keys.join(' and ')}: ${scenes.size === 0 ? 'no scene shows' : `${scenes.size} scenes show`} the picture with its caption; exactly one scene reveals it`);
      continue;
    }
    // Covered first, same picture: a different picture swapped into the earlier scene is refused.
    const { story, index, clip, sheet } = reveals[0];
    const before = index > 0 ? story.scenes[index - 1].art.sheets ?? [] : [];
    const same = before.length === 1 && before[0].covered === true && canon(before[0].picture) === canon(sheet.picture);
    if (story.scenes[index].art.sheets.length !== 1 || !same) {
      fail('V6', `${clip}: the scene directly before the reveal shows the same picture, covered, as its only sheet, and the reveal shows that one sheet alone`);
    }
  }
}
