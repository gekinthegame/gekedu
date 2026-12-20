// The exact shape of every message in the game and map integration contract
// (docs/GAME_INTEGRATION_CONTRACT.md, draft 3), and the table of what is legal when.
//
// Loaded both by Node (tests, the validator) and by the test host page in the browser, so it uses
// nothing but the language. This file is the published form of sections 6, 7, 9 and 12.
//
// A message is checked in this order: readable as plain data, size, depth, known type, exact
// fields. Whether it is legal *now* (the state table) is checked by the host that holds the state.

export const PROTOCOL = 1;

export const LIMITS = Object.freeze({
  messageBytes: 16384,      // UTF-8 bytes of the message written out as JSON
  depth: 6,
  perSecond: 30,            // messages a bundle may send in any one second
  dropsBeforeEnd: 20,       // dropped messages that end a mount
  stateBytes: 4096,         // UTF-8 bytes of a saved state written out as JSON
  readyMs: 15000,           // how long the host waits for `ready`
  waitingMs: 400,           // how long before the host says `waiting`
  promptChars: 300,
  textChars: 200,
  idChars: 60,
  places: 40,
  announcePerSecond: 1,
});

export const ITEM_TYPES = Object.freeze(['number-entry', 'choose-one', 'build-number']);
export const MODES = Object.freeze(['fast', 'calm']);
export const PLACE_STATES = Object.freeze(['open', 'done', 'locked', 'not-approved']);

// A very small shape language.
const fail = (why) => ({ ok: false, why });
const OK = Object.freeze({ ok: true });
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

export const t = {
  int: (min, max) => (v) => (Number.isSafeInteger(v) && v >= min && v <= max ? OK : fail(`a whole number from ${min} to ${max}`)),
  str: (max, min = 0) => (v) => (typeof v === 'string' && v.length >= min && v.length <= max ? OK : fail(`text of ${min} to ${max} characters`)),
  id: () => (v) => (typeof v === 'string' && /^[A-Za-z0-9._:-]{1,60}$/.test(v) ? OK : fail('an id')),
  bool: () => (v) => (typeof v === 'boolean' ? OK : fail('true or false')),
  one: (...values) => (v) => (values.includes(v) ? OK : fail(`one of ${values.join(', ')}`)),
  nullable: (inner) => (v) => (v === null ? OK : inner(v)),
  any: () => () => OK,     // plain data of any shape; size and depth are checked on the whole message
  list: (inner, min, max) => (v) => {
    if (!Array.isArray(v) || v.length < min || v.length > max) return fail(`a list of ${min} to ${max}`);
    for (const each of v) { const r = inner(each); if (!r.ok) return r; }
    return OK;
  },
  // An object with exactly these fields. A name ending in "?" may be left out.
  obj: (fields) => (v) => {
    if (!isPlain(v)) return fail('an object');
    const names = Object.keys(fields).map((k) => k.replace(/\?$/, ''));
    for (const key of Object.keys(v)) if (!names.includes(key)) return fail(`no field "${key}"`);
    for (const [key, check] of Object.entries(fields)) {
      const optional = key.endsWith('?');
      const name = optional ? key.slice(0, -1) : key;
      if (!(name in v)) { if (optional) continue; return fail(`the field "${name}"`); }
      const r = check(v[name]);
      if (!r.ok) return fail(`"${name}" to be ${r.why}`);
    }
    return OK;
  },
};

// What an item carries, and what an answer to it carries (section 9).
const option = t.obj({ id: t.id(), label: t.str(60, 1) });
export const ITEM_DATA = {
  'number-entry': t.obj({ maxDigits: t.int(1, 4), 'picture?': t.str(LIMITS.textChars) }),
  'choose-one': t.obj({ options: t.list(option, 2, 6) }),
  'build-number': t.obj({
    shown: t.one('digits', 'words', 'expanded'),
    pieces: t.list(t.one('hundreds', 'tens', 'ones'), 1, 3),
    caps: t.obj({ hundreds: t.int(0, 30), tens: t.int(0, 30), ones: t.int(0, 30) }),
  }),
};

/**
 * Is this value a possible answer to this item? Shape only: fields, ranges, ids the host issued.
 * Never whether it is the right answer; that is the server's alone (contract, section 8 rule 1).
 */
export function answerShape(item, value) {
  if (!isPlain(value)) return fail('an object');
  if (item.type === 'number-entry') {
    const r = t.obj({ number: t.int(0, 10 ** item.data.maxDigits - 1) })(value);
    return r;
  }
  if (item.type === 'choose-one') {
    const r = t.obj({ option: t.id() })(value);
    if (!r.ok) return r;
    return item.data.options.some((o) => o.id === value.option) ? OK : fail('an option that was offered');
  }
  if (item.type === 'build-number') {
    const cap = (piece) => (item.data.pieces.includes(piece) ? item.data.caps[piece] : 0);
    return t.obj({ hundreds: t.int(0, cap('hundreds')), tens: t.int(0, cap('tens')), ones: t.int(0, cap('ones')) })(value);
  }
  return fail('a known item type');
}

// Every message, by who sends it.
const settings = { mode: t.one(...MODES), reducedMotion: t.bool(), sound: t.bool() };
const theme = t.nullable(t.obj({ id: t.id(), version: t.int(1, 9999), base: t.str(300, 1), files: t.list(t.str(120, 1), 0, 200) }));
const place = t.obj({ id: t.id(), label: t.str(60), state: t.one(...PLACE_STATES) });
const track = t.list(t.id(), 0, 200);
const vehicle = t.obj({ shape: t.id(), upgrades: t.list(t.id(), 0, 20) });
const item = {
  itemId: t.id(), itemType: t.one(...ITEM_TYPES), prompt: t.str(LIMITS.promptChars, 1), 'narration?': t.str(LIMITS.promptChars),
  data: t.any() /* checked against ITEM_DATA[itemType]; see ACROSS */, tryNumber: t.int(1, 99), 'role?': t.id(), 'index?': t.int(1, 999), 'of?': t.int(1, 999),
};

export const FROM_HOST = {
  connect: {},
  init: {
    ...settings, preview: t.bool(), theme, state: t.any(),
    // a game:
    'itemTypes?': t.list(t.one(...ITEM_TYPES), 1, ITEM_TYPES.length), 'total?': t.nullable(t.int(0, 999)), 'done?': t.int(0, 999),
    // a map:
    'places?': t.list(place, 0, LIMITS.places), 'track?': track, 'vehicle?': vehicle, 'race?': t.obj({ available: t.bool() }),
  },
  pause: {}, resume: {}, stop: {},
  settings,
  item,
  rejected: { itemId: t.id(), reason: t.one('not-kept', 'not-valid') },
  waiting: { itemId: t.id() },
  result: { itemId: t.id(), correct: t.bool(), done: t.bool(), 'feedback?': t.str(LIMITS.textChars), 'reveal?': t.str(LIMITS.textChars) },
  hint: { itemId: t.id(), text: t.str(LIMITS.promptChars, 1) },
  finished: { summary: t.obj({ done: t.int(0, 999), 'text?': t.str(LIMITS.textChars) }) },
  places: { places: t.list(place, 0, LIMITS.places) },
  track: { track },
  vehicle: { vehicle },
  'race-start': { drivers: t.int(0, 8), nickname: t.nullable(t.str(0)) },   // a nickname is always null in this version
  'race-refused': { text: t.str(LIMITS.textChars, 1) },
  'race-stop': { reason: t.str(LIMITS.textChars) },
};

export const FROM_BUNDLE = {
  ready: { contract: t.one(PROTOCOL), id: t.id(), version: t.int(1, 999999) },
  'pause-request': {},
  'save-state': { state: t.any() },
  announce: { text: t.str(LIMITS.textChars, 1) },
  error: { message: t.str(LIMITS.textChars) },
  // a game:
  'need-item': {},
  answer: { itemId: t.id(), value: t.any() },
  skipped: { itemId: t.id(), reason: t.one('timeout') },
  'hint-request': { itemId: t.id() },
  // a map:
  'enter-place': { placeId: t.id() },
  'race-request': {},
  'race-lap': { lap: t.int(1, 99), ms: t.int(0, 3600000) },
  'race-end': { laps: t.int(0, 99), ms: t.int(0, 3600000) },
};

// Checks that reach across the fields of one message. An item's `data` must be exactly what is
// published for its `itemType`: nothing missing, nothing extra, nothing of the wrong kind. This is
// part of checkMessage, so it applies wherever a message is checked before it is sent or acted on.
const ACROSS = new Map([
  [FROM_HOST.item, (m) => { const r = ITEM_DATA[m.itemType](m.data); return r.ok ? OK : fail(`"data" to be ${r.why}`); }],
]);

/** UTF-8 bytes of a value written out as JSON, or -1 if it cannot be written out. */
export function jsonBytes(value) {
  let text;
  try { text = JSON.stringify(value); } catch { return -1; }
  if (typeof text !== 'string') return -1;
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    if (c < 0x80) bytes += 1; else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff) { bytes += 4; i += 1; } else bytes += 3;
  }
  return bytes;
}

/**
 * Is this plain data: only objects made of own fields, lists, text, finite numbers, true, false and
 * null, no deeper than the limit, and not referring to itself? Dates, maps, typed arrays, class
 * instances, NaN and Infinity are not plain data.
 */
export function plainData(value, limit = LIMITS.depth) {
  const seen = new Set();
  const walk = (v, depth) => {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
    if (typeof v === 'number') return Number.isFinite(v);
    if (typeof v !== 'object') return false;
    if (depth > limit || seen.has(v)) return false;
    seen.add(v);
    let ok;
    if (Array.isArray(v)) ok = v.every((each) => walk(each, depth + 1));
    else ok = isPlain(v) && Object.values(v).every((each) => walk(each, depth + 1));
    seen.delete(v);
    return ok;
  };
  return walk(value, 1);
}

/**
 * Check one message against the table for its sender.
 * @returns {{ ok: true, type: string } | { ok: false, why: string, unknown?: true }}
 *   `unknown: true` means a type this contract does not name: ignored, not counted as a fault.
 */
export function checkMessage(table, message) {
  if (!plainData(message)) return fail('not plain data');
  if (!isPlain(message)) return fail('not an object');
  const bytes = jsonBytes(message);
  if (bytes < 0 || bytes > LIMITS.messageBytes) return fail('too large');
  if (message.gek !== PROTOCOL || typeof message.type !== 'string') return fail('not a message of this contract');
  if (!Object.hasOwn(table, message.type)) return { ok: false, why: 'unknown type', unknown: true };
  const { gek: _protocol, type, ...rest } = message;
  let r = t.obj(table[type])(rest);
  if (r.ok && ACROSS.has(table[type])) r = ACROSS.get(table[type])(rest);
  return r.ok ? { ok: true, type } : fail(`${type}: expected ${r.why}`);
}

/** A saved state is plain data of at most 4,096 UTF-8 bytes written out. */
export function stateOk(state) {
  if (!plainData(state)) return false;
  const bytes = jsonBytes(state);
  return bytes >= 0 && bytes <= LIMITS.stateBytes;
}

// What a bundle may send, and when.
// The host's states for one mount:
//   connecting  `connect` sent; nothing but `ready` is legal
//   starting    `ready` received; the host is building `init`
//   idle        no item is showing
//   requested   the bundle asked for the item; the host has not sent it yet
//   showing     an item is on screen and can be answered
//   pending     an answer was sent and its result has not come back
//   finished    the host sent `finished`
//   roam / race a map
// `paused` is separate: while paused, a bundle may only save state, announce, or report an error.
const AFTER_INIT = ['idle', 'requested', 'showing', 'pending', 'finished', 'roam', 'race'];
export const BUNDLE_LEGAL = Object.freeze({
  ready: { states: ['connecting'] },
  'save-state': { states: AFTER_INIT, whilePaused: true },
  announce: { states: AFTER_INIT, whilePaused: true },
  error: { states: ['connecting', 'starting', ...AFTER_INIT], whilePaused: true },
  'pause-request': { states: ['idle', 'requested', 'showing', 'pending', 'roam', 'race'] },
  'need-item': { states: ['idle'], kind: 'game' },
  answer: { states: ['showing'], kind: 'game' },
  skipped: { states: ['showing'], kind: 'game', mode: 'fast' },
  'hint-request': { states: ['showing'], kind: 'game' },
  'enter-place': { states: ['roam'], kind: 'map' },
  'race-request': { states: ['roam'], kind: 'map' },
  'race-lap': { states: ['race'], kind: 'map' },
  'race-end': { states: ['race'], kind: 'map' },
});

/** May a bundle of this kind send this type in this state? */
export function legalNow(type, { state, paused, kind, mode }) {
  const rule = BUNDLE_LEGAL[type];
  if (!rule || !rule.states.includes(state)) return false;
  if (paused && !rule.whilePaused) return false;
  if (rule.kind && rule.kind !== kind) return false;
  if (rule.mode && rule.mode !== mode) return false;
  return true;
}

// What the host may send, and when. The host checks itself against this, and against the shapes
// above, before every send. A message of its own that fails either check is never sent: the host
// ends the mount with reason `host-error`, shows its own message, and offers "try again" and the
// worksheet. Nothing is left waiting for a message that will not come.
export const HOST_LEGAL = Object.freeze({
  connect: ['connecting'],
  init: ['starting'],
  pause: AFTER_INIT, resume: AFTER_INIT, settings: AFTER_INIT,
  stop: ['connecting', 'starting', ...AFTER_INIT],
  item: ['requested'],
  rejected: ['pending', 'showing'],
  waiting: ['pending'],
  result: ['pending'],
  hint: ['showing', 'pending'],
  finished: ['idle', 'requested', 'showing'],
  places: ['roam', 'race'], track: ['roam', 'race'], vehicle: ['roam', 'race'],
  'race-start': ['roam'], 'race-refused': ['roam'], 'race-stop': ['race'],
});
