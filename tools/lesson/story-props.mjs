// Format 2 interactive props validation (FORMAT2-PILOT-INTERACTIVE-PROPS-SPEC §2.1, §2.4, §6.1).
// Implements rules P-M1 to P-M5. `marks` may sit beside these fields on a miss (A3); what a mark
// must hold is rule V7, in story-sheets.mjs.
import { isList, isObject, isText, distinct } from './shapes.mjs';
import { childCopy } from './story-text.mjs';
import { numberRuleAccepts } from './marking.mjs';

export const MISS_OPTIONAL = Object.freeze([
  'stageMode',
  'interactionMode',
  'movableItems',
  'spots',
  'initialPlacements',
  'operations',
  'accessibleView',
  'marks',
]);

const STAGE_MODES = new Set(['preserve-givens', 'replace-after-trade']);
const INTERACTION_MODES = new Set([
  'place-value-align',
  'scaled-bar-compare',
  'base-ten-regroup',
  'inventory-transfer',
  'geometric-overlay',
  'separate-join',
  'area-outline-fill',
]);
const OPERATIONS = new Set([
  'move',
  'align-start',
  'compare-unmatched',
  'trade-ten-to-one',
  'open-ten-to-ones',
  'cover-toggle',
  'compare-overlay',
  'separate-join',
  'add-copy',
  'remove-copy',
]);
const ITEM_KINDS = new Set([
  'bar', 'note', 'cover', 'tray', 'gear', 'block', 'digit',
  'word', 'coin', 'bill', 'outline', 'slice', 'piece',
]);
const ITEM_SHAPES = new Set(['square', 'triangle', 'wedge', 'rect']);
const OVERLAY_MODES = new Set(['append-outside-cloth', 'bracket-inside-bar']);
const PROP_COMPANIONS = ['interactionMode', 'operations', 'initialPlacements', 'accessibleView'];
const ITEM_REQUIRED = ['id', 'label', 'kind'];
const ITEM_OPTIONAL = ['value', 'unitSize', 'group', 'shape', 'reusable', 'maxCopies', 'masked', 'overlayMode', 'additive'];
const SPOT_REQUIRED = ['id', 'label', 'capacity'];
const SPOT_OPTIONAL = ['role', 'scaleMax', 'gridCols', 'gridRows'];
const PLACEMENT_REQUIRED = ['itemId', 'spotId'];
const VIEW_OPTIONAL = ['announceMode', 'neverAnnounceTotals'];
export const FORBIDDEN_KEYS = new Set([
  'answer', 'correctSpot', 'expectedSpot', 'solution', 'targetValue', 'key', 'score', 'hint',
]);
const PROP_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
const MOST_ITEMS = 24;
const MOST_SPOTS = 8;

const isNonEmptyStr = (v) => typeof v === 'string' && v.trim().length > 0;
const WHOLE_NUMBER_RE = /(?<!\d[./])(?<![\d.])\d+(?!\d|[./]\d)/g;

function acceptsNumber(rule, n) {
  if (!isObject(rule)) return false;
  if ('is' in rule) return typeof rule.is === 'number' && Number.isFinite(rule.is) && numberRuleAccepts(rule, n);
  if ('oneOf' in rule) return Array.isArray(rule.oneOf) && numberRuleAccepts(rule, n);
  if ('from' in rule && 'to' in rule) return Number.isFinite(rule.from) && Number.isFinite(rule.to) && numberRuleAccepts(rule, n);
  return false;
}

function hostLenOf(it) {
  if (!isObject(it) || it.kind !== 'bar' || it.masked === true || it.additive === false) return null;
  if (Number.isFinite(it.unitSize) && it.unitSize > 0) return it.unitSize;
  if (Number.isFinite(it.value) && it.value > 0) return it.value;
  return null;
}

export const hasStructuredProps = (miss) => isObject(miss) && ('movableItems' in miss || 'spots' in miss);

/** Flag forbidden keys sitting directly on scene.miss as P-M3 (never masked by S8). */
export function checkDirectMissForbidden(miss, clip, fail) {
  const found = new Set();
  if (!isObject(miss)) return found;
  for (const k of Object.keys(miss)) {
    if (FORBIDDEN_KEYS.has(k)) {
      found.add(k);
      fail('P-M3', `${clip} miss: forbidden key "${k}"`);
    }
  }
  return found;
}

function scanForbidden(value, where, fail) {
  if (Array.isArray(value)) {
    value.forEach((el, i) => scanForbidden(el, `${where}[${i}]`, fail));
    return;
  }
  if (!isObject(value)) return;
  for (const [k, v] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(k)) fail('P-M3', `${where}: forbidden key "${k}"`);
    else scanForbidden(v, `${where}.${k}`, fail);
  }
}

function checkAllowedKeys(obj, where, required, optional, fail) {
  const allowed = new Set([...required, ...optional]);
  for (const req of required) {
    if (!(req in obj)) fail('P-M1', `${where}: "${req}" is missing`);
  }
  for (const k of Object.keys(obj)) {
    if (!allowed.has(k) && !FORBIDDEN_KEYS.has(k)) {
      fail('P-M1', `${where}: "${k}" is not a field of interactive props`);
    }
  }
}

/**
 * Shape checks P-M1, P-M2, P-M3 (forbidden keys), P-M4, and P-M5 for one scene.miss.
 */
export function checkMissPropsShape(lesson, miss, clip, fail) {
  if (!isObject(miss)) return;
  const where = `${clip} miss`;

  // P-M4: stageMode is optional and permitted even when no structured props exist.
  if ('stageMode' in miss && !STAGE_MODES.has(miss.stageMode)) {
    fail('P-M4', `${where}: stageMode must be "preserve-givens" or "replace-after-trade"`);
  }

  const hasItems = 'movableItems' in miss;
  const hasSpots = 'spots' in miss;

  // Recursive P-M3 forbidden key scan across any supplied props sub-structures.
  for (const sub of ['movableItems', 'spots', 'initialPlacements', 'accessibleView']) {
    if (sub in miss) scanForbidden(miss[sub], `${where}.${sub}`, fail);
  }

  if (hasItems !== hasSpots) {
    fail('P-M1', `${where}: movableItems and spots must both be present or both be absent`);
    return;
  }

  if (!hasItems) {
    for (const key of PROP_COMPANIONS) {
      if (key in miss) fail('P-M1', `${where}: ${key} requires both movableItems and spots`);
    }
    if (lesson.interactivePropsRequired === true) {
      fail('P-M5', `${where}: interactivePropsRequired is true but movableItems/spots are missing`);
    }
    return;
  }

  // Both movableItems and spots are present.
  if (!isList(miss.movableItems, 1, MOST_ITEMS)) {
    fail('P-M1', `${where}: movableItems must list 1 to ${MOST_ITEMS} items`);
    return;
  }
  if (!isList(miss.spots, 1, MOST_SPOTS)) {
    fail('P-M1', `${where}: spots must list 1 to ${MOST_SPOTS} spots`);
    return;
  }

  // Required companions when paired.
  if (!('interactionMode' in miss)) {
    fail('P-M1', `${where}: interactionMode is required with movableItems/spots`);
  } else if (!INTERACTION_MODES.has(miss.interactionMode)) {
    fail('P-M2', `${where}: unknown interactionMode "${String(miss.interactionMode)}"`);
  }

  if (!('operations' in miss)) {
    fail('P-M1', `${where}: operations is required with movableItems/spots`);
  } else if (
    !Array.isArray(miss.operations) ||
    miss.operations.length === 0 ||
    !miss.operations.every((op) => typeof op === 'string' && OPERATIONS.has(op)) ||
    !distinct(miss.operations)
  ) {
    fail('P-M2', `${where}: operations must be a non-empty list of distinct allowed operations`);
  }

  // Items (P-M1 / P-M2)
  const itemIds = new Set();
  let hasReusable = false;
  for (const [i, it] of miss.movableItems.entries()) {
    const iw = `${where}.movableItems[${i}]`;
    if (!isObject(it)) { fail('P-M1', `${iw}: must be an object`); continue; }
    checkAllowedKeys(it, iw, ITEM_REQUIRED, ITEM_OPTIONAL, fail);
    if (typeof it.id !== 'string' || !PROP_ID.test(it.id)) {
      fail('P-M2', `${iw}: id must match ^[a-z0-9][a-z0-9-]{0,31}$`);
    } else if (itemIds.has(it.id)) {
      fail('P-M2', `${iw}: duplicate item id "${it.id}"`);
    } else {
      itemIds.add(it.id);
    }
    if (!isText(it.label, 48)) fail('P-M2', `${iw}: label must be 1 to 48 characters`);
    if (!ITEM_KINDS.has(it.kind)) fail('P-M2', `${iw}: unknown kind "${String(it.kind)}"`);
    if ('shape' in it && !ITEM_SHAPES.has(it.shape)) fail('P-M2', `${iw}: unknown shape "${String(it.shape)}"`);
    if ('value' in it && !Number.isFinite(it.value)) fail('P-M1', `${iw}: value must be a finite number`);
    if ('unitSize' in it && (!Number.isFinite(it.unitSize) || it.unitSize <= 0)) {
      fail('P-M1', `${iw}: unitSize must be a positive finite number`);
    }
    if ('group' in it && !isNonEmptyStr(it.group)) fail('P-M1', `${iw}: group must be a non-empty string`);
    for (const flag of ['reusable', 'masked', 'additive']) {
      if (flag in it && typeof it[flag] !== 'boolean') fail('P-M1', `${iw}: ${flag} must be a boolean`);
    }
    if (it.reusable === true) {
      hasReusable = true;
      if (!Number.isSafeInteger(it.maxCopies) || it.maxCopies < 1 || it.maxCopies > 9) {
        fail('P-M1', `${iw}: reusable item requires integer maxCopies from 1 to 9`);
      }
    } else if ('maxCopies' in it && (!Number.isSafeInteger(it.maxCopies) || it.maxCopies < 1 || it.maxCopies > 9)) {
      fail('P-M1', `${iw}: maxCopies must be an integer from 1 to 9`);
    }
    if ('overlayMode' in it && !OVERLAY_MODES.has(it.overlayMode)) {
      fail('P-M1', `${iw}: overlayMode must be "append-outside-cloth" or "bracket-inside-bar"`);
    }
  }

  // Spots (P-M1 / P-M2)
  const hasOpen = Array.isArray(miss.operations) && miss.operations.includes('open-ten-to-ones');
  const minUnit = Math.min(
    ...miss.movableItems.map((it) => (isObject(it) && Number.isInteger(it.unitSize) && it.unitSize >= 1 ? it.unitSize : Infinity)),
  );
  const spotCap = new Map();
  for (const [i, sp] of miss.spots.entries()) {
    const sw = `${where}.spots[${i}]`;
    if (!isObject(sp)) { fail('P-M1', `${sw}: must be an object`); continue; }
    checkAllowedKeys(sp, sw, SPOT_REQUIRED, SPOT_OPTIONAL, fail);
    if (typeof sp.id !== 'string' || !PROP_ID.test(sp.id)) {
      fail('P-M2', `${sw}: id must match ^[a-z0-9][a-z0-9-]{0,31}$`);
    } else if (spotCap.has(sp.id)) {
      fail('P-M2', `${sw}: duplicate spot id "${sp.id}"`);
    }
    if (!isText(sp.label, 48)) fail('P-M2', `${sw}: label must be 1 to 48 characters`);
    if ('role' in sp && !isNonEmptyStr(sp.role)) fail('P-M1', `${sw}: role must be a non-empty string`);
    if ('scaleMax' in sp && (!Number.isFinite(sp.scaleMax) || sp.scaleMax <= 0)) {
      fail('P-M1', `${sw}: scaleMax must be a positive finite number`);
    }
    for (const dim of ['gridCols', 'gridRows']) {
      if (dim in sp && (!Number.isSafeInteger(sp[dim]) || sp[dim] < 1)) {
        fail('P-M1', `${sw}: ${dim} must be a positive integer`);
      }
    }
    const gridCap =
      miss.interactionMode === 'area-outline-fill' &&
      sp.role === 'area-grid' &&
      Number.isInteger(sp.gridCols) && sp.gridCols >= 1 &&
      Number.isInteger(sp.gridRows) && sp.gridRows >= 1 &&
      Number.isFinite(minUnit)
        ? Math.floor((sp.gridCols * sp.gridRows) / minUnit)
        : 0;
    const maxCapAllowed = hasReusable || hasOpen ? MOST_ITEMS : Math.min(MOST_ITEMS, Math.max(miss.movableItems.length, gridCap));
    if (!Number.isSafeInteger(sp.capacity) || sp.capacity < 1 || sp.capacity > maxCapAllowed) {
      fail('P-M1', `${sw}: capacity ${String(sp.capacity)} must be an integer from 1 to ${maxCapAllowed}`);
    }
    if (typeof sp.id === 'string' && PROP_ID.test(sp.id) && !spotCap.has(sp.id)) {
      spotCap.set(sp.id, Number.isSafeInteger(sp.capacity) ? sp.capacity : 0);
    }
  }

  // initialPlacements (P-M1)
  const initialSpotOf = new Map();
  if ('initialPlacements' in miss) {
    if (!isList(miss.initialPlacements, 0, MOST_ITEMS)) {
      fail('P-M1', `${where}: initialPlacements must be an array of at most ${MOST_ITEMS} entries`);
    } else {
      const placedItems = new Set();
      const occ = new Map();
      for (const [i, pl] of miss.initialPlacements.entries()) {
        const pw = `${where}.initialPlacements[${i}]`;
        if (!isObject(pl)) { fail('P-M1', `${pw}: must be an object`); continue; }
        checkAllowedKeys(pl, pw, PLACEMENT_REQUIRED, [], fail);
        if (!itemIds.has(pl.itemId)) fail('P-M1', `${pw}: unknown itemId "${String(pl.itemId)}"`);
        if (!spotCap.has(pl.spotId)) fail('P-M1', `${pw}: unknown spotId "${String(pl.spotId)}"`);
        if (typeof pl.itemId === 'string' && placedItems.has(pl.itemId)) {
          fail('P-M1', `${pw}: duplicate initial placement for itemId "${pl.itemId}"`);
        }
        placedItems.add(pl.itemId);
        if (itemIds.has(pl.itemId) && spotCap.has(pl.spotId) && !initialSpotOf.has(pl.itemId)) {
          initialSpotOf.set(pl.itemId, pl.spotId);
        }
        if (spotCap.has(pl.spotId)) {
          const next = (occ.get(pl.spotId) ?? 0) + 1;
          occ.set(pl.spotId, next);
          if (next > spotCap.get(pl.spotId)) {
            fail('P-M1', `${pw}: initialPlacements exceeds capacity on spot "${pl.spotId}"`);
          }
        }
      }
    }
  }

  // Bracket-inside-bar numeric bound (#5075, PC-2): for an initially placed bracket, match
  // site/js/story-props.js:253 — pick the FIRST token on initialSpot in movableItems order
  // with masked !== true, additive !== false, and positive finite unitSize (regardless of kind).
  // Fall back to co-located value-only host bars, then scene-wide eligible host bars if none exist.
  //
  // A reusable item is a template, not a token: the player starts with no copy of it and ignores
  // any initial placement that names it (site/js/story-props.js createPropsState, spotTokensIn).
  // So a template starts on no spot, whether it would be the host or is itself the bracket (#5350).
  const startsOn = (x) => (isObject(x) && x.reusable !== true ? initialSpotOf.get(x.id) : undefined);
  const sceneHostLens = miss.movableItems.map(hostLenOf).filter((n) => n !== null);
  for (const [i, it] of miss.movableItems.entries()) {
    if (!isObject(it) || it.overlayMode !== 'bracket-inside-bar') continue;
    const span = 'unitSize' in it ? it.unitSize : ('value' in it ? it.value : undefined);
    if (span === undefined) continue;
    if (!Number.isFinite(span) || span <= 0) {
      fail('P-M1', `${where}.movableItems[${i}]: bracket-inside-bar span must be a positive finite number`);
      continue;
    }
    const initialSpot = startsOn(it);
    if (initialSpot) {
      const playerHost = miss.movableItems.find((h) => (
        startsOn(h) === initialSpot &&
        h.masked !== true &&
        h.additive !== false &&
        Number.isFinite(h.unitSize) &&
        h.unitSize > 0
      ));
      if (playerHost) {
        if (span > playerHost.unitSize) {
          fail('P-M1', `${where}.movableItems[${i}]: bracket-inside-bar span ${span} exceeds co-located host "${playerHost.id}" on "${initialSpot}" (${playerHost.unitSize})`);
        }
        continue;
      }
      const coLocatedValueBarLens = miss.movableItems
        .filter((bar) => startsOn(bar) === initialSpot)
        .map(hostLenOf)
        .filter((n) => n !== null);
      if (coLocatedValueBarLens.length > 0) {
        const maxHost = Math.max(...coLocatedValueBarLens);
        if (span > maxHost) {
          fail('P-M1', `${where}.movableItems[${i}]: bracket-inside-bar span ${span} exceeds co-located host bar on "${initialSpot}" ${maxHost}`);
        }
        continue;
      }
    }
    if (sceneHostLens.length > 0) {
      const maxHost = Math.max(...sceneHostLens);
      if (span > maxHost) {
        fail('P-M1', `${where}.movableItems[${i}]: bracket-inside-bar span ${span} exceeds host bar ${maxHost}`);
      }
    }
  }

  // accessibleView (P-M1)
  if ('accessibleView' in miss) {
    const aw = `${where}.accessibleView`;
    if (!isObject(miss.accessibleView)) {
      fail('P-M1', `${aw}: must be a plain object`);
    } else {
      checkAllowedKeys(miss.accessibleView, aw, [], VIEW_OPTIONAL, fail);
      if ('announceMode' in miss.accessibleView && !isNonEmptyStr(miss.accessibleView.announceMode)) {
        fail('P-M1', `${aw}: announceMode must be a non-empty string`);
      }
      if ('neverAnnounceTotals' in miss.accessibleView && typeof miss.accessibleView.neverAnnounceTotals !== 'boolean') {
        fail('P-M1', `${aw}: neverAnnounceTotals must be a boolean`);
      }
    }
  }
}

/**
 * Copy & literal keyed-answer leakage check (P-M3 + S14) for scenes WITH structured props.
 * Never runs on non-props scenes, preserving compatibility with existing v3 lessons.
 */
export function checkPropsCopy(ctx, scene, clip, fail) {
  const miss = scene?.miss;
  if (!hasStructuredProps(miss)) return;
  const qid = scene.action?.questionId;
  const q = ctx.items.get(qid);
  const rule = q?.type === 'number-entry' ? ctx.key.entries[qid]?.answer : null;

  const checkAnswerLeak = (text, where) => {
    if (!rule || typeof text !== 'string') return;
    WHOLE_NUMBER_RE.lastIndex = 0;
    for (const m of text.matchAll(WHOLE_NUMBER_RE)) {
      const n = Number(m[0]);
      if (Number.isSafeInteger(n) && n >= 10 && acceptsNumber(rule, n)) {
        fail('P-M3', `${where}: leaks literal keyed answer ${n}`);
        return;
      }
    }
  };

  checkAnswerLeak(miss.art.description, `${clip} miss.art.description`);
  for (const it of miss.movableItems) {
    childCopy(it.label, `${clip} miss.movableItems.${it.id}`, fail);
    checkAnswerLeak(it.label, `${clip} miss.movableItems.${it.id}`);
  }
  for (const sp of miss.spots) {
    childCopy(sp.label, `${clip} miss.spots.${sp.id}`, fail);
    checkAnswerLeak(sp.label, `${clip} miss.spots.${sp.id}`);
  }
}
