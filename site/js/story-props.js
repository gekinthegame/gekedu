// Format 2 interactive pilot props & retry-visual module (CONTRACT.md v3, #5069/#5075).
// Pure client-local scaffolding only: zero grading, zero API calls, zero persistence, zero answer leaks.
import { kitAssetId } from './story-ambient.js';

export const MAX_ACTIVE_TOKENS = 24;

export const ALLOWED_KINDS = new Set([
  'bar', 'note', 'cover', 'tray', 'gear', 'block', 'digit',
  'word', 'coin', 'bill', 'outline', 'slice', 'piece',
]);
export const ALLOWED_MODES = new Set([
  'place-value-align', 'scaled-bar-compare', 'base-ten-regroup',
  'inventory-transfer', 'geometric-overlay', 'separate-join', 'area-outline-fill',
]);
export const ALLOWED_OPS = new Set([
  'move', 'align-start', 'compare-unmatched', 'trade-ten-to-one', 'open-ten-to-ones',
  'cover-toggle', 'compare-overlay', 'separate-join', 'add-copy', 'remove-copy',
]);
export const ALLOWED_SHAPES = new Set(['square', 'triangle', 'wedge', 'rect']);
export const ALLOWED_OVERLAY_MODES = new Set(['append-outside-cloth', 'bracket-inside-bar']);
const ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const parseCount = (raw) => {
  const k = String(raw ?? '').toLowerCase();
  if (Object.hasOwn(NUMBER_WORDS, k)) return NUMBER_WORDS[k];
  const n = Number(k);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
};
const titleCase = (word) => (word ? `${word[0].toUpperCase()}${word.slice(1)}` : '');
const singularize = (word) => {
  const w = String(word ?? '').toLowerCase();
  if (w === 'boxes') return 'box';
  if (w.endsWith('s') && w.length > 1) return w.slice(0, -1);
  return w;
};
const roleLabel = (role) => {
  const id = kitAssetId(role) ?? role;
  return id.split('-').map(titleCase).join(' ');
};
const GUIDE_OR_BG_ROLES = new Set(['backdrop', 'cardBanner', 'guideIdle', 'guideEncourage', 'guideCelebrate']);
const CONTAINER_NOUN = /^(?:bins?|box(?:es)?|trays?|columns?|circles?|groups?|baskets?|bags?|jars?|cups?|buckets?|piles?|sides?)$/i;

// ---------- Retry-visual preservation & sentence-level deduplication (CONTRACT.md §3.1) ----------

export function normDesc(s) {
  return String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
}

export function splitSentences(s) {
  return String(s ?? '').split(/(?<=[.!?])\s+/).map((p) => p.trim()).filter(Boolean);
}

export function containsCue(haystack, cue) {
  const h = normDesc(haystack);
  const c = normDesc(cue);
  return Boolean(h && c && h.includes(c));
}

export function sentenceSet(s) {
  return new Set(splitSentences(s).map(normDesc).filter(Boolean));
}

export function composeStageDescription(scene) {
  const base = typeof scene?.art?.description === 'string' ? scene.art.description.trim() : '';
  const help = scene?.help ?? null;
  if (!help) return base;
  const missDesc = typeof help.art?.description === 'string' ? help.art.description.trim() : '';
  if (help.stageMode === 'replace-after-trade' && missDesc) return missDesc;
  const cue = typeof help.picture === 'string' ? help.picture.trim() : '';
  const parts = [];
  if (base) parts.push(base);
  if (missDesc && normDesc(missDesc) !== normDesc(base)) {
    // Keep only sentences that add new info not already in base AND not embedded in/containing cue.
    const extra = splitSentences(missDesc).filter((sent) => {
      const s = normDesc(sent);
      if (!s || containsCue(base, s)) return false;
      if (cue && (containsCue(cue, s) || containsCue(s, cue))) return false;
      return true;
    });
    if (extra.length) parts.push(extra.join(' '));
  }
  return parts.join(' ');
}

export function renderedHelpPicture(scene, stageText) {
  const cue = typeof scene?.help?.picture === 'string' ? scene.help.picture.trim() : '';
  if (!cue) return '';
  if (containsCue(stageText, cue)) return '';
  // Deduplicate sentence by sentence across displayed/accessible stage text and help cue.
  const stageSents = sentenceSet(stageText);
  const kept = splitSentences(cue).filter((sent) => {
    const s = normDesc(sent);
    return Boolean(s && !stageSents.has(s) && !containsCue(stageText, s));
  });
  return kept.join(' ').trim();
}

// ---------- Structured allow-listed model derivation (CONTRACT.md §2.1 & #5075) ----------

const isFiniteNum = (v) => typeof v === 'number' && Number.isFinite(v);

function projectPiece(item, index) {
  if (typeof item === 'string') return { id: `piece-${index + 1}`, label: item };
  const out = {
    id: typeof item?.id === 'string' && ID_RE.test(item.id) ? item.id : `piece-${index + 1}`,
    label: typeof item?.label === 'string' && item.label.trim() ? item.label : `Piece ${index + 1}`,
  };
  if (ALLOWED_KINDS.has(item?.kind)) out.kind = item.kind;
  if (isFiniteNum(item?.value)) out.value = item.value;
  if (isFiniteNum(item?.unitSize)) out.unitSize = item.unitSize;
  if (typeof item?.group === 'string' && item.group.trim()) out.group = item.group.trim();
  if (ALLOWED_SHAPES.has(item?.shape)) out.shape = item.shape;
  if (item?.reusable === true) {
    out.reusable = true;
    const mc = Number(item?.maxCopies);
    out.maxCopies = Number.isInteger(mc) && mc >= 1 && mc <= 9 ? mc : 9;
  }
  if (item?.masked === true) out.masked = true;
  if (ALLOWED_OVERLAY_MODES.has(item?.overlayMode)) out.overlayMode = item.overlayMode;
  if (item?.additive === false) out.additive = false;
  return out;
}

function projectSpot(spot, index, itemCount) {
  if (typeof spot === 'string') {
    const defaultCap = CONTAINER_NOUN.test(spot) ? Math.max(1, itemCount) : 1;
    return { id: `spot-${index + 1}`, label: spot, capacity: defaultCap };
  }
  const rawCap = Number(spot?.capacity);
  const label = typeof spot?.label === 'string' && spot.label.trim() ? spot.label : `Spot ${index + 1}`;
  const defaultCap = CONTAINER_NOUN.test(label) ? Math.max(1, itemCount) : 1;
  const out = {
    id: typeof spot?.id === 'string' && ID_RE.test(spot.id) ? spot.id : `spot-${index + 1}`,
    label,
    capacity: Number.isInteger(rawCap) && rawCap >= 1 ? Math.min(MAX_ACTIVE_TOKENS, rawCap) : defaultCap,
  };
  if (typeof spot?.role === 'string' && spot.role.trim()) out.role = spot.role.trim();
  if (isFiniteNum(spot?.scaleMax) && spot.scaleMax > 0) out.scaleMax = spot.scaleMax;
  if (Number.isInteger(spot?.gridCols) && spot.gridCols >= 1) out.gridCols = spot.gridCols;
  if (Number.isInteger(spot?.gridRows) && spot.gridRows >= 1) out.gridRows = spot.gridRows;
  return out;
}

/**
 * Derive honest movable pieces and destination spots from allow-listed structured fields,
 * explicit cue counts, or non-guide `art.layers`. Returns null for unstructured text-only cues
 * (Ace #4921 Option B). Never copies forbidden keys (`answer`, `solution`, `key`, `score`, `hint`).
 */
export function deriveMovableModel(help) {
  if (!help) return null;
  if (Array.isArray(help.movableItems) && help.movableItems.length > 0) {
    const pieces = help.movableItems.slice(0, MAX_ACTIVE_TOKENS).map((it, i) => projectPiece(it, i));
    const rawSpots = Array.isArray(help.spots) && help.spots.length > 0 ? help.spots : null;
    const spots = rawSpots
      ? rawSpots.slice(0, 8).map((sp, i) => projectSpot(sp, i, pieces.length))
      : pieces.map((_, i) => ({ id: `spot-${i + 1}`, label: `Spot ${i + 1}`, capacity: 1 }));
    // When spots were supplied as strings or without explicit capacity on multi-item spots, preserve legacy multi-item cap.
    if (rawSpots) {
      rawSpots.slice(0, 8).forEach((sp, i) => {
        if (typeof sp === 'string' && pieces.length > rawSpots.length) spots[i].capacity = pieces.length;
        else if (sp && typeof sp === 'object' && !(Number.isInteger(Number(sp.capacity)) && Number(sp.capacity) >= 1) && pieces.length > rawSpots.length) {
          spots[i].capacity = pieces.length;
        }
      });
    }
    const pieceIds = new Set(pieces.map((p) => p.id));
    const spotCap = new Map(spots.map((s) => [s.id, s.capacity]));
    const occ = new Map();
    const initialPlacements = [];
    const seenInitial = new Set();
    if (Array.isArray(help.initialPlacements)) {
      for (const pl of help.initialPlacements) {
        if (!pl || !pieceIds.has(pl.itemId) || !spotCap.has(pl.spotId) || seenInitial.has(pl.itemId)) continue;
        const next = (occ.get(pl.spotId) ?? 0) + 1;
        if (next > spotCap.get(pl.spotId)) continue;
        occ.set(pl.spotId, next);
        seenInitial.add(pl.itemId);
        initialPlacements.push({ itemId: pl.itemId, spotId: pl.spotId });
      }
    }
    const ops = Array.isArray(help.operations)
      ? [...new Set(help.operations.filter((op) => ALLOWED_OPS.has(op)))]
      : ['move'];
    const hasStructured = Boolean(
      help.interactionMode
      || Array.isArray(help.operations)
      || Array.isArray(help.initialPlacements)
      || help.accessibleView
      || pieces.some((p) => p.kind || p.reusable || p.masked || p.overlayMode || isFiniteNum(p.unitSize)),
    );
    if (!hasStructured) return { pieces, spots };
    return {
      pieces,
      spots,
      interactionMode: ALLOWED_MODES.has(help.interactionMode) ? help.interactionMode : null,
      operations: ops.length > 0 ? ops : ['move'],
      initialPlacements,
      accessibleView: help.accessibleView && typeof help.accessibleView === 'object'
        ? {
          announceMode: help.accessibleView.announceMode === 'neutral-action-only' ? 'neutral-action-only' : 'neutral-action-only',
          neverAnnounceTotals: help.accessibleView.neverAnnounceTotals !== false,
        }
        : { announceMode: 'neutral-action-only', neverAnnounceTotals: true },
    };
  }
  const text = typeof help.movable === 'string' ? help.movable : '';
  const pieceMatch = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})\s+(cards?|pieces?|counters?|tokens?|tiles?|blocks?|bars?|bolts?|events?|dots?|items?|stickers?|numbers?|shapes?|buttons?)\b/i.exec(text);
  if (pieceMatch) {
    const count = parseCount(pieceMatch[1]);
    if (count) {
      const noun = titleCase(singularize(pieceMatch[2]));
      const pieces = Array.from({ length: count }, (_, i) => ({ id: `piece-${i + 1}`, label: `${noun} ${i + 1}` }));
      const spotMatch = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,2})\s+(spots?|slots?|box(?:es)?|bins?|spaces?|places?|circles?|trays?|columns?)\b/i.exec(text);
      const spotCount = spotMatch ? (parseCount(spotMatch[1]) ?? count) : count;
      const spotNoun = spotMatch ? titleCase(singularize(spotMatch[2])) : 'Spot';
      const capacity = spotCount < count || CONTAINER_NOUN.test(spotNoun) ? count : 1;
      const spots = Array.from({ length: spotCount }, (_, i) => ({ id: `spot-${i + 1}`, label: `${spotNoun} ${i + 1}`, capacity }));
      return { pieces, spots };
    }
  }
  const layers = Array.isArray(help.art?.layers)
    ? help.art.layers.filter((r) => typeof r === 'string' && !GUIDE_OR_BG_ROLES.has(r) && Boolean(kitAssetId(r)))
    : [];
  if (layers.length > 0) {
    const counts = new Map();
    for (const r of layers) counts.set(r, (counts.get(r) ?? 0) + 1);
    const seen = new Map();
    const pieces = layers.map((r, i) => {
      const next = (seen.get(r) ?? 0) + 1;
      seen.set(r, next);
      const suffix = counts.get(r) > 1 ? ` ${next}` : '';
      return { id: `layer-${i + 1}`, label: `${roleLabel(r)}${suffix}` };
    });
    const spots = pieces.map((_, i) => ({ id: `spot-${i + 1}`, label: `Spot ${i + 1}`, capacity: 1 }));
    return { pieces, spots };
  }
  return null;
}

// ---------- Numeric bar & cloth-covered overlay geometry (#5075) ----------

/**
 * Compute & validate bar, cloth-covered base, and bracket geometry on one numeric scale.
 * Never prints derived hidden endpoints (e.g., 62-25=37) in text or attributes.
 * Rejects any `bracket-inside-bar` whose numeric `unitSize` is invalid or wider than its host bar!
 */
export function computeBarGeometry(spotTokens, spot = {}, { referenceUnits = null } = {}) {
  const scaleMax = isFiniteNum(spot.scaleMax) && spot.scaleMax > 0 ? spot.scaleMax : null;
  const host = spotTokens.find((t) => !t.masked && t.additive !== false && isFiniteNum(t.unitSize) && t.unitSize > 0) ?? null;
  const maskedBase = spotTokens.find((t) => t.masked === true) ?? null;
  const displayedUnits = spotTokens.reduce(
    (sum, t) => (t.additive !== false && isFiniteNum(t.unitSize) && t.unitSize > 0 ? sum + t.unitSize : sum),
    0,
  );
  const matchingBaseUnits = maskedBase
    ? (isFiniteNum(referenceUnits) && referenceUnits > 0 ? referenceUnits : (scaleMax ? Math.max(1, Math.round(scaleMax * 0.5)) : null))
    : null;
  const brackets = [];
  const appendedTags = [];
  const errors = [];

  for (const t of spotTokens) {
    if (t.overlayMode === 'bracket-inside-bar') {
      const span = isFiniteNum(t.unitSize) && t.unitSize > 0 ? t.unitSize : null;
      if (span === null) {
        errors.push(`invalid-bracket-span:${t.id}`);
      } else if (host && span > host.unitSize) {
        errors.push(`bracket-exceeds-host:${t.id}:${span}>${host.unitSize}`);
      } else if (host) {
        const denom = scaleMax ?? host.unitSize;
        brackets.push({
          itemId: t.id,
          spanUnits: span,
          hostUnits: host.unitSize,
          scaleMax: denom,
          hostWidthPct: (host.unitSize / denom) * 100,
          spanWidthPct: (span / host.unitSize) * 100,
          spanOnScalePct: (span / denom) * 100,
          anchor: 'end', // positioned from end edge so host-span difference is never computed/exposed
        });
      } else if (maskedBase) {
        brackets.push({ itemId: t.id, spanUnits: span, hostUnits: null, masked: true });
      }
    } else if (t.overlayMode === 'append-outside-cloth') {
      if (maskedBase && !(isFiniteNum(matchingBaseUnits) && matchingBaseUnits > 0)) {
        errors.push(`missing-covered-base:${t.id}`);
      } else {
        const denom = scaleMax ?? matchingBaseUnits ?? host?.unitSize ?? 1;
        appendedTags.push({
          itemId: t.id,
          coveredBaseUnits: maskedBase ? matchingBaseUnits : (host?.unitSize ?? null),
          matchesReference: Boolean(maskedBase),
          scaleMax: denom,
          baseWidthPct: maskedBase && matchingBaseUnits ? (matchingBaseUnits / denom) * 100 : null,
        });
      }
    }
  }

  return {
    scaleMax,
    displayedUnits,
    hostUnits: host ? host.unitSize : null,
    hostWidthPct: host && (scaleMax ?? host.unitSize) ? (host.unitSize / (scaleMax ?? host.unitSize)) * 100 : null,
    hasMaskedBase: Boolean(maskedBase),
    coveredBaseUnits: matchingBaseUnits,
    coveredBaseWidthPct: maskedBase && matchingBaseUnits && (scaleMax ?? matchingBaseUnits)
      ? (matchingBaseUnits / (scaleMax ?? matchingBaseUnits)) * 100
      : null,
    brackets,
    appendedTags,
    errors,
  };
}

// ---------- Pure stateful props machine (all 10 operations, Undo, Reset, cap 24) ----------

export function clonePropsState(st) {
  return {
    tokens: new Map([...st.tokens].map(([k, v]) => [k, { ...v }])),
    order: [...st.order],
    spotOf: new Map(st.spotOf),
    copies: new Map(st.copies),
    aligned: Boolean(st.aligned),
    unmatchedOn: Boolean(st.unmatchedOn),
    covered: new Set(st.covered),
    layout: st.layout === 'apart' ? 'apart' : 'joined',
    overlays: st.overlays.map((pair) => [...pair]),
    selectedPieceId: st.selectedPieceId ?? null,
    seq: st.seq ?? 0,
    lastAction: st.lastAction ?? '',
  };
}

export function propsStateSnapshotKey(st) {
  return JSON.stringify({
    tokens: [...st.tokens.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    spotOf: [...st.spotOf.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    copies: [...st.copies.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    aligned: Boolean(st.aligned),
    unmatchedOn: Boolean(st.unmatchedOn),
    covered: [...st.covered].sort(),
    layout: st.layout,
    overlays: st.overlays,
  });
}

export function createPropsState(model) {
  const tokens = new Map();
  const order = [];
  const spotOf = new Map();
  const copies = new Map();
  for (const p of model.pieces) {
    if (p.reusable) {
      copies.set(p.id, 0);
    } else {
      tokens.set(p.id, { ...p });
      order.push(p.id);
      spotOf.set(p.id, null);
    }
  }
  for (const pl of model.initialPlacements ?? []) {
    if (spotOf.has(pl.itemId)) spotOf.set(pl.itemId, pl.spotId);
  }
  return {
    tokens,
    order,
    spotOf,
    copies,
    aligned: false,
    unmatchedOn: false,
    covered: new Set(),
    layout: 'joined',
    overlays: [],
    selectedPieceId: null,
    seq: 0,
    lastAction: '',
    history: [],
  };
}

const spotTokensIn = (st, spotId) => {
  const out = [];
  for (const id of st.order) {
    if (st.tokens.has(id) && st.spotOf.get(id) === spotId) out.push(st.tokens.get(id));
  }
  return out;
};

const findReferenceBarUnits = (st) => {
  for (const id of st.order) {
    const t = st.tokens.get(id);
    if (t && !t.masked && t.additive !== false && isFiniteNum(t.unitSize) && t.unitSize > 0) return t.unitSize;
  }
  return null;
};

function defaultSpotForTemplate(model, tpl) {
  if (tpl.kind === 'block') {
    if (tpl.value === 100) return model.spots.find((s) => s.role === 'place-hundreds') ?? model.spots[0];
    if (tpl.value === 10) return model.spots.find((s) => s.role === 'place-tens') ?? model.spots[0];
    if (tpl.value === 1) return model.spots.find((s) => s.role === 'place-ones') ?? model.spots[0];
  }
  if (tpl.kind === 'outline') {
    return model.spots.find((s) => s.role === 'scaled-track') ?? model.spots[0];
  }
  return model.spots[0];
}

/** Apply one atomic action to `st` (mutates in place, pushing an Undo snapshot on success). */
export function applyPropsOp(st, model, action) {
  const ops = new Set(model.operations ?? ['move']);
  const spotMap = new Map(model.spots.map((s) => [s.id, s]));
  const tplMap = new Map(model.pieces.filter((p) => p.reusable).map((p) => [p.id, p]));
  const refUnits = findReferenceBarUnits(st);

  if (action.op === 'undo') {
    if (st.history.length === 0) return { ok: false, message: 'Nothing to undo.' };
    const prev = st.history.pop();
    const label = st.lastAction || 'last move';
    Object.assign(st, prev);
    return { ok: true, message: `Undid ${label}.`, focusPieceId: prev.selectedPieceId };
  }

  if (action.op === 'reset') {
    const fresh = createPropsState(model);
    Object.assign(st, fresh);
    return { ok: true, message: 'All pieces returned to the start.' };
  }

  if (!ops.has(action.op)) return { ok: false, message: 'That action is not ready here.' };

  const pushUndo = () => {
    st.history.push(clonePropsState(st));
  };

  if (action.op === 'move') {
    const tok = st.tokens.get(action.itemId);
    if (!tok) return { ok: false, message: 'Pick a piece first.' };
    if (action.to === null) {
      const fromSpot = st.spotOf.get(action.itemId);
      if (!fromSpot) return { ok: false, message: `${tok.label} is already in the tray.` };
      pushUndo();
      st.spotOf.set(action.itemId, null);
      st.covered.delete(action.itemId);
      st.overlays = st.overlays.filter(([a, b]) => a !== action.itemId && b !== action.itemId);
      st.selectedPieceId = action.itemId;
      st.lastAction = `move ${tok.label}`;
      return { ok: true, message: `Returned ${tok.label} from ${spotMap.get(fromSpot)?.label ?? fromSpot}.`, focus: { type: 'piece', id: action.itemId } };
    }
    const spot = spotMap.get(action.to);
    if (!spot) return { ok: false, message: 'Pick a spot.' };
    const curSpot = st.spotOf.get(action.itemId);
    if (curSpot === action.to) return { ok: false, message: `${tok.label} is already in ${spot.label}.` };
    const current = spotTokensIn(st, action.to);
    if (current.length >= spot.capacity) {
      return { ok: false, reason: 'full', message: `${spot.label} is full. Remove a piece or use Reset.` };
    }
    // #5075: Validate bracket span against host bar BEFORE committing move!
    const geo = computeBarGeometry([...current, tok], spot, { referenceUnits: refUnits });
    if (geo.errors.some((e) => e.startsWith('bracket-exceeds-host:') || e.startsWith('invalid-bracket-span:'))) {
      return { ok: false, reason: 'bounds', message: 'That marker does not fit inside this bar.' };
    }
    pushUndo();
    st.spotOf.set(action.itemId, action.to);
    st.overlays = st.overlays.filter(([a, b]) => a !== action.itemId && b !== action.itemId);
    st.selectedPieceId = null;
    st.lastAction = `move ${tok.label}`;
    return { ok: true, message: `Placed ${tok.label} in ${spot.label}.`, movedId: action.itemId };
  }

  if (action.op === 'align-start') {
    pushUndo();
    st.aligned = action.value !== undefined ? Boolean(action.value) : !st.aligned;
    if (!st.aligned) st.unmatchedOn = false;
    st.lastAction = st.aligned ? 'line up' : 'stop lining up';
    return { ok: true, message: st.aligned ? 'Aligned at the left edge.' : 'Alignment turned off.' };
  }

  if (action.op === 'compare-unmatched') {
    if (!st.aligned) return { ok: false, message: 'Line up the bars from the left edge first.' };
    const placedBars = [...st.tokens.values()].filter((t) => st.spotOf.get(t.id) && !t.masked && t.additive !== false && isFiniteNum(t.unitSize) && t.unitSize > 0);
    if (placedBars.length < 2) return { ok: false, message: 'Place both bars before highlighting the unmatched part.' };
    pushUndo();
    st.unmatchedOn = action.value !== undefined ? Boolean(action.value) : !st.unmatchedOn;
    st.lastAction = 'unmatched highlight';
    return { ok: true, message: st.unmatchedOn ? 'Unmatched section highlighted.' : 'Unmatched highlight cleared.' };
  }

  if (action.op === 'trade-ten-to-one') {
    const frame = model.spots.find((s) => s.id === action.fromSpot || s.role === 'ten-frame');
    const tensSpot = model.spots.find((s) => s.id === action.toSpot || s.role === 'place-tens');
    if (!frame || !tensSpot) return { ok: false, message: 'No ten-tray spot is ready here.' };
    const singles = spotTokensIn(st, frame.id).filter((t) => t.value === 1);
    if (singles.length !== 10) return { ok: false, message: 'Put ten single gears into the ten-tray first.' };
    if (spotTokensIn(st, tensSpot.id).length >= tensSpot.capacity) {
      return { ok: false, reason: 'full', message: `${tensSpot.label} is full. Remove a piece or use Reset.` };
    }
    pushUndo();
    const removeIds = new Set(singles.map((s) => s.id));
    for (const id of removeIds) { st.tokens.delete(id); st.spotOf.delete(id); }
    st.order = st.order.filter((id) => !removeIds.has(id));
    st.seq += 1;
    const tid = `made-ten-${st.seq}`;
    st.tokens.set(tid, { id: tid, label: `New ten-tray ${st.seq}`, kind: 'tray', value: 10 });
    st.order.push(tid);
    st.spotOf.set(tid, tensSpot.id);
    st.selectedPieceId = null;
    st.lastAction = 'trade ten single gears';
    return { ok: true, message: 'Traded ten single gears for one ten-tray.', focusPieceId: tid };
  }

  if (action.op === 'open-ten-to-ones') {
    const targetId = action.itemId ?? st.selectedPieceId;
    const trayTok = targetId ? st.tokens.get(targetId) : null;
    if (!trayTok || trayTok.value !== 10) return { ok: false, message: 'Pick one ten-tray first to open it.' };
    const spotId = action.spotId ?? st.spotOf.get(targetId);
    const spot = spotId ? spotMap.get(spotId) : null;
    if (!spot) return { ok: false, message: 'Place that ten-tray in a spot before opening it.' };
    if (st.tokens.size - 1 + 10 > MAX_ACTIVE_TOKENS) {
      return { ok: false, reason: 'cap', message: 'Board is full (24 pieces). Remove a piece or use Undo.' };
    }
    if (spotTokensIn(st, spotId).length - 1 + 10 > spot.capacity) {
      return { ok: false, reason: 'full', message: `${spot.label} needs room for ten single gears.` };
    }
    pushUndo();
    st.tokens.delete(targetId);
    st.spotOf.delete(targetId);
    st.order = st.order.filter((id) => id !== targetId);
    const newIds = [];
    for (let i = 1; i <= 10; i += 1) {
      const sid = `${targetId}-s${i}`;
      st.tokens.set(sid, { id: sid, label: `Single gear ${i}`, kind: 'gear', value: 1 });
      st.order.push(sid);
      st.spotOf.set(sid, spotId);
      newIds.push(sid);
    }
    st.selectedPieceId = null;
    st.lastAction = 'open ten-tray';
    return { ok: true, message: 'Opened one ten-tray into ten single gears.', focusPieceId: newIds[0] };
  }

  if (action.op === 'cover-toggle') {
    const coverTok = action.itemId
      ? st.tokens.get(action.itemId)
      : [...st.tokens.values()].find((t) => t.kind === 'cover');
    if (!coverTok) return { ok: false, message: 'No cover piece is ready.' };
    pushUndo();
    let on;
    if (st.covered.has(coverTok.id)) {
      st.covered.delete(coverTok.id);
      on = false;
    } else {
      st.covered.add(coverTok.id);
      on = true;
    }
    st.lastAction = on ? 'slide cover on' : 'lift cover';
    return { ok: true, message: on ? 'Cover placed over moved piece.' : 'Cover lifted.' };
  }

  if (action.op === 'compare-overlay') {
    let baseTok = action.baseItemId ? st.tokens.get(action.baseItemId) : null;
    let overTok = action.overlayItemId ? st.tokens.get(action.overlayItemId) : null;
    if (!baseTok || !overTok) {
      const mat = model.spots.find((s) => s.role === 'overlay-stack');
      const wedges = mat ? spotTokensIn(st, mat.id).filter((t) => t.shape === 'wedge') : [];
      if (wedges.length < 2) return { ok: false, message: 'Move two pie pieces onto the compare mat to overlay them.' };
      [baseTok, overTok] = wedges;
    }
    pushUndo();
    st.overlays.push([baseTok.id, overTok.id]);
    st.lastAction = 'overlay pieces';
    const bSize = isFiniteNum(baseTok.unitSize) ? baseTok.unitSize : (baseTok.value ?? 0);
    const oSize = isFiniteNum(overTok.unitSize) ? overTok.unitSize : (overTok.value ?? 0);
    const fit = oSize > bSize ? 'extends past' : oSize < bSize ? 'stops short of' : 'edges line up with';
    return { ok: true, message: `${overTok.label} ${fit} ${baseTok.label}.` };
  }

  if (action.op === 'separate-join') {
    pushUndo();
    st.layout = action.state === 'apart' || action.state === 'joined'
      ? action.state
      : (st.layout === 'apart' ? 'joined' : 'apart');
    st.lastAction = st.layout === 'apart' ? 'space apart' : 'join whole';
    return { ok: true, message: st.layout === 'apart' ? 'Pieces separated.' : 'Pieces joined into one outline.' };
  }

  if (action.op === 'add-copy') {
    const tpl = tplMap.get(action.itemId);
    if (!tpl) return { ok: false, message: 'Pick a reusable piece.' };
    const spot = spotMap.get(action.to) ?? defaultSpotForTemplate(model, tpl);
    if (!spot) return { ok: false, message: 'Pick a spot.' };
    const used = st.copies.get(tpl.id) ?? 0;
    if (st.tokens.size >= MAX_ACTIVE_TOKENS) {
      return { ok: false, reason: 'cap', message: 'Board is full (24 pieces). Remove a piece or use Undo.' };
    }
    if (used >= tpl.maxCopies) {
      return { ok: false, reason: 'max', message: `All ${tpl.maxCopies} ${tpl.label} copies are already out.` };
    }
    if (spotTokensIn(st, spot.id).length >= spot.capacity) {
      return { ok: false, reason: 'full', message: `${spot.label} is full. Remove a piece or use Reset.` };
    }
    pushUndo();
    const nextNum = used + 1;
    const cid = `${tpl.id}-c${nextNum}`;
    st.copies.set(tpl.id, nextNum);
    st.tokens.set(cid, { ...tpl, id: cid, label: `${tpl.label} ${nextNum}`, reusable: false, templateId: tpl.id });
    st.order.push(cid);
    st.spotOf.set(cid, spot.id);
    st.lastAction = `add ${tpl.label}`;
    return { ok: true, message: `Added one ${tpl.label} to ${spot.label}.`, focusPieceId: cid };
  }

  if (action.op === 'remove-copy') {
    const tpl = tplMap.get(action.itemId);
    if (!tpl) return { ok: false, message: 'Pick a reusable piece.' };
    const used = st.copies.get(tpl.id) ?? 0;
    if (used < 1) return { ok: false, message: `No ${tpl.label} copies to remove.` };
    const cid = `${tpl.id}-c${used}`;
    pushUndo();
    st.tokens.delete(cid);
    st.spotOf.delete(cid);
    st.order = st.order.filter((id) => id !== cid);
    st.copies.set(tpl.id, used - 1);
    st.lastAction = `remove ${tpl.label}`;
    return { ok: true, message: `Removed one ${tpl.label}.` };
  }

  return { ok: false, message: 'Could not do that right now.' };
}

// ---------- Accessible DOM renderer (CONTRACT.md §2.2, §5.2, #5075) ----------

function setWidth(el, pct) {
  if (el?.style && isFiniteNum(pct)) {
    el.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(4)}%`;
  }
}

export function buildMovableTray(help, doc = globalThis.document, session = null) {
  const wrap = doc.createElement('div');
  wrap.setAttribute('class', 'story-movable');
  const note = doc.createElement('p');
  note.setAttribute('class', 'story-help-movable-note');
  note.textContent = help?.movable || 'You can move things in the picture as you think.';
  wrap.append(note);
  const model = deriveMovableModel(help);
  if (!model) return wrap;

  const isStructured = Boolean(model.interactionMode || model.operations);
  const ops = new Set(model.operations ?? ['move']);
  const state = session?.state ?? createPropsState(model);
  if (session) session.state = state;

  wrap.setAttribute('data-interaction-mode', model.interactionMode ?? 'legacy');
  const status = doc.createElement('p');
  status.setAttribute('class', 'story-movable-status');
  status.setAttribute('id', 'story-movable-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');
  if (session?.initialStatus) {
    status.textContent = session.initialStatus;
    session.initialStatus = '';
  }

  const opsBar = doc.createElement('div');
  opsBar.setAttribute('class', 'story-movable-ops');
  opsBar.setAttribute('role', 'group');
  opsBar.setAttribute('aria-label', 'Piece actions');
  const tray = doc.createElement('div');
  tray.setAttribute('class', 'story-movable-tray');
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', 'Moveable pieces');
  const board = doc.createElement('div');
  board.setAttribute('class', 'story-movable-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Spots');
  const controlsBar = doc.createElement('div');
  controlsBar.setAttribute('class', 'story-movable-controls');
  controlsBar.setAttribute('role', 'group');
  controlsBar.setAttribute('aria-label', 'Undo and reset');

  const announce = (msg) => { status.textContent = msg; };

  const redraw = (focusTarget = null) => {
    const trayBtns = new Map();
    const placedBtns = new Map();
    const spotBtns = new Map();
    const openSpotBtns = [];
    const tplAddBtns = new Map();
    let undoBtn = null;
    let firstTrayPieceId = null;

    // 1. Operation controls (Undo, Reset, plus declared ops)
    const opNodes = [];
    const ctrlNodes = [];
    const makeCtrl = (id, label, { ariaLabel, pressed, disabled, ariaDisabled, onClick }) => {
      const btn = doc.createElement('button');
      btn.setAttribute('type', 'button');
      btn.setAttribute('class', 'plain story-op-btn');
      if (id) btn.setAttribute('id', id);
      if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
      if (pressed !== undefined) btn.setAttribute('aria-pressed', String(Boolean(pressed)));
      if (disabled) btn.disabled = true;
      if (ariaDisabled) btn.setAttribute('aria-disabled', 'true');
      btn.textContent = label;
      btn.addEventListener('click', onClick);
      return btn;
    };

    if (ops.has('align-start')) {
      opNodes.push(makeCtrl('story-op-align', state.aligned ? 'Stop lining up' : 'Line up from left edge', {
        pressed: state.aligned,
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'align-start' });
          announce(r.message);
          redraw({ type: 'id', el: 'story-op-align' });
        },
      }));
    }
    if (ops.has('compare-unmatched')) {
      opNodes.push(makeCtrl('story-op-unmatched', state.unmatchedOn ? 'Hide unmatched part' : 'Highlight unmatched part', {
        pressed: state.unmatchedOn,
        ariaDisabled: !state.aligned,
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'compare-unmatched' });
          announce(r.message);
          redraw();
        },
      }));
    }
    if (ops.has('trade-ten-to-one')) {
      const frame = model.spots.find((s) => s.role === 'ten-frame');
      const ready = frame && spotTokensIn(state, frame.id).filter((t) => t.value === 1).length === 10;
      opNodes.push(makeCtrl('story-op-trade', 'Fill a ten-tray', {
        ariaDisabled: !ready,
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'trade-ten-to-one' });
          announce(r.message);
          redraw(r.focusPieceId ? { type: 'placed', id: r.focusPieceId } : null);
        },
      }));
    }
    if (ops.has('cover-toggle')) {
      const cov = [...state.tokens.values()].find((t) => t.kind === 'cover');
      const isCov = Boolean(cov && state.covered.has(cov.id));
      opNodes.push(makeCtrl('story-op-cover', isCov ? 'Lift cover' : 'Slide cover on', {
        pressed: isCov,
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'cover-toggle' });
          announce(r.message);
          redraw();
        },
      }));
    }
    if (ops.has('compare-overlay')) {
      const mat = model.spots.find((s) => s.role === 'overlay-stack');
      const ready = mat && spotTokensIn(state, mat.id).filter((t) => t.shape === 'wedge').length >= 2;
      opNodes.push(makeCtrl('story-op-overlay', 'Overlay on compare mat', {
        ariaDisabled: !ready,
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'compare-overlay' });
          announce(r.message);
          redraw();
        },
      }));
    }
    if (ops.has('separate-join')) {
      opNodes.push(makeCtrl('story-op-separate-join', state.layout === 'apart' ? 'Join whole' : 'Space apart', {
        pressed: state.layout === 'apart',
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'separate-join' });
          announce(r.message);
          redraw();
        },
      }));
    }

    // Reusable template Add / Remove controls (strict global cap 24!)
    for (const tpl of model.pieces.filter((p) => p.reusable)) {
      const used = state.copies.get(tpl.id) ?? 0;
      const targetSpot = defaultSpotForTemplate(model, tpl);
      const addBlocked = state.tokens.size >= MAX_ACTIVE_TOKENS
        || used >= tpl.maxCopies
        || (targetSpot && spotTokensIn(state, targetSpot.id).length >= targetSpot.capacity);
      if (ops.has('add-copy')) {
        const addBtn = makeCtrl(`story-add-${tpl.id}`, `Add one ${tpl.label}`, {
          ariaLabel: addBlocked && state.tokens.size >= MAX_ACTIVE_TOKENS
            ? `Add one ${tpl.label} (board full, 24 of 24)`
            : `Add one ${tpl.label}`,
          ariaDisabled: addBlocked,
          onClick: () => {
            const r = applyPropsOp(state, model, { op: 'add-copy', itemId: tpl.id, to: targetSpot?.id });
            announce(r.message);
            redraw({ type: 'add-tpl', id: tpl.id });
          },
        });
        addBtn.setAttribute('data-template-add', tpl.id);
        tplAddBtns.set(tpl.id, addBtn);
        opNodes.push(addBtn);
      }
      if (ops.has('remove-copy')) {
        const remBtn = makeCtrl(`story-remove-${tpl.id}`, `Remove one ${tpl.label}`, {
          ariaLabel: `Remove one ${tpl.label}`,
          ariaDisabled: used < 1,
          onClick: () => {
            const r = applyPropsOp(state, model, { op: 'remove-copy', itemId: tpl.id });
            announce(r.message);
            redraw();
          },
        });
        remBtn.setAttribute('data-template-remove', tpl.id);
        opNodes.push(remBtn);
      }
    }
    opsBar.replaceChildren(...opNodes);

    // Undo & Reset buttons
    undoBtn = makeCtrl('story-movable-undo', 'Undo', {
      ariaLabel: 'Undo last move',
      disabled: state.history.length === 0,
      ariaDisabled: state.history.length === 0,
      onClick: () => {
        const r = applyPropsOp(state, model, { op: 'undo' });
        announce(r.message);
        if (r.focusPieceId && state.tokens.has(r.focusPieceId)) {
          redraw({ type: state.spotOf.get(r.focusPieceId) ? 'placed' : 'piece', id: r.focusPieceId });
        } else {
          redraw({ type: 'undo' });
        }
      },
    });
    const resetBtn = makeCtrl('story-movable-reset', 'Reset', {
      ariaLabel: 'Reset pieces',
      onClick: () => {
        const r = applyPropsOp(state, model, { op: 'reset' });
        announce(r.message);
        const firstUnplaced = state.order.find((id) => state.tokens.has(id) && !state.spotOf.get(id));
        const firstPlaced = state.order.find((id) => state.tokens.has(id) && state.spotOf.get(id));
        redraw(firstUnplaced ? { type: 'piece', id: firstUnplaced } : (firstPlaced ? { type: 'placed', id: firstPlaced } : null));
      },
    });
    ctrlNodes.push(undoBtn, resetBtn);
    controlsBar.replaceChildren(...ctrlNodes);

    // 2. Unplaced tray pieces
    const trayNodes = [];
    for (const id of state.order) {
      const p = state.tokens.get(id);
      if (!p || state.spotOf.get(id)) continue;
      if (!firstTrayPieceId) firstTrayPieceId = id;
      const btn = doc.createElement('button');
      btn.setAttribute('type', 'button');
      btn.setAttribute('class', 'plain story-token');
      btn.setAttribute('data-piece-id', p.id);
      if (btn.dataset) btn.dataset.pieceId = p.id;
      btn.setAttribute('aria-pressed', String(state.selectedPieceId === p.id));
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        state.selectedPieceId = state.selectedPieceId === p.id ? null : p.id;
        announce(state.selectedPieceId ? `Selected ${p.label}. Pick a spot to place it.` : `Unselected ${p.label}.`);
        redraw(state.selectedPieceId ? { type: 'first-spot' } : { type: 'piece', id: p.id });
      });
      trayBtns.set(p.id, btn);
      trayNodes.push(btn);
    }
    tray.replaceChildren(...trayNodes);

    // 3. Destination spots + scaled/cloth/bracket/wedge/cracker/4x4 grid visuals
    const refUnits = findReferenceBarUnits(state);
    board.setAttribute('data-aligned', String(state.aligned));
    board.setAttribute('data-layout', state.layout);
    if (state.aligned) board.classList?.add?.('is-aligned');
    const spotNodes = [];
    for (const s of model.spots) {
      const box = doc.createElement('div');
      box.setAttribute('class', 'story-movable-spot');
      box.setAttribute('data-spot-id', s.id);
      if (s.role) box.setAttribute('data-role', s.role);
      if (box.dataset) box.dataset.spotId = s.id;
      const holders = spotTokensIn(state, s.id);
      const capacity = s.capacity;
      const full = holders.length >= capacity;
      const geo = computeBarGeometry(holders, s, { referenceUnits: refUnits });

      if (holders.length > 0) {
        box.classList?.add?.('has-piece');
        const lbl = doc.createElement('span');
        lbl.setAttribute('class', 'story-movable-spot-label');
        lbl.textContent = s.label;
        box.append(lbl);
      }

      // Scaled bar, cloth-covered base, and in-bounds bracket visual (#5075)
      if (geo.hostUnits || geo.hasMaskedBase) {
        const track = doc.createElement('div');
        track.setAttribute('class', 'story-bar-track');
        if (geo.scaleMax) track.setAttribute('data-scale-max', String(geo.scaleMax));
        if (geo.hostUnits) {
          const bar = doc.createElement('div');
          bar.setAttribute('class', 'story-bar-fill');
          bar.setAttribute('data-host-units', String(geo.hostUnits));
          setWidth(bar, geo.hostWidthPct);
          for (const br of geo.brackets) {
            const bracket = doc.createElement('div');
            bracket.setAttribute('class', 'story-bar-bracket');
            bracket.setAttribute('data-bracket-item', br.itemId);
            bracket.setAttribute('data-bracket-span', String(br.spanUnits));
            bracket.setAttribute('data-host-units', String(br.hostUnits));
            setWidth(bracket, br.spanWidthPct);
            bar.append(bracket);
          }
          if (state.unmatchedOn && state.aligned) {
            const otherHost = model.spots
              .filter((os) => os.id !== s.id)
              .map((os) => computeBarGeometry(spotTokensIn(state, os.id), os, { referenceUnits: refUnits }).hostUnits)
              .find((u) => isFiniteNum(u) && u > 0 && u < geo.hostUnits);
            if (otherHost) {
              const unmatched = doc.createElement('div');
              unmatched.setAttribute('class', 'story-bar-unmatched');
              unmatched.setAttribute('aria-hidden', 'true');
              setWidth(unmatched, ((geo.hostUnits - otherHost) / geo.hostUnits) * 100);
              bar.append(unmatched);
            }
          }
          track.append(bar);
        }
        if (geo.hasMaskedBase) {
          const cloth = doc.createElement('div');
          cloth.setAttribute('class', 'story-bar-cloth');
          cloth.setAttribute('data-masked', 'true');
          if (geo.coveredBaseUnits) cloth.setAttribute('data-covered-base-units', String(geo.coveredBaseUnits));
          setWidth(cloth, geo.coveredBaseWidthPct);
          for (const tag of geo.appendedTags) {
            const ext = doc.createElement('span');
            ext.setAttribute('class', 'story-bar-extra-tag');
            ext.setAttribute('data-extra-item', tag.itemId);
            ext.textContent = '+ extra';
            cloth.append(ext);
          }
          track.append(cloth);
        }
        box.append(track);
      }

      // Area-outline 4x4 grid (whole-1/2): keep uncovered slot visible without announcing "1 missing"
      if (model.interactionMode === 'area-outline-fill' && s.role === 'area-grid') {
        const grid = doc.createElement('div');
        grid.setAttribute('class', 'story-area-grid');
        grid.setAttribute('data-grid', `${s.gridCols ?? 2}x${s.gridRows ?? 2}`);
        for (let slotIdx = 0; slotIdx < capacity; slotIdx += 1) {
          const cell = doc.createElement('span');
          const filled = slotIdx < holders.length;
          cell.setAttribute('class', `story-grid-slot${filled ? ' is-filled' : ' is-empty'}`);
          cell.setAttribute('aria-hidden', 'true');
          grid.append(cell);
        }
        box.append(grid);
        if (holders.length > 0 && holders.length < capacity) {
          const gapNote = doc.createElement('span');
          gapNote.setAttribute('class', 'story-grid-gap-note');
          gapNote.textContent = 'Uncovered area remains inside the outline.';
          box.append(gapNote);
        }
      }

      // Geometric overlay wedges indicator (equal-1/2)
      if (s.role === 'overlay-stack' && state.overlays.length > 0) {
        const ovWrap = doc.createElement('div');
        ovWrap.setAttribute('class', 'story-wedge-overlay');
        ovWrap.setAttribute('data-overlay-count', String(state.overlays.length));
        ovWrap.setAttribute('aria-hidden', 'true');
        box.append(ovWrap);
      }

      // Placed tokens inside spot
      for (const piece of holders) {
        const isCovered = state.covered.has(piece.id);
        const placedBtn = doc.createElement('button');
        placedBtn.setAttribute('type', 'button');
        placedBtn.setAttribute('class', `plain story-token${isCovered ? ' is-covered' : ''}`);
        placedBtn.setAttribute('data-piece-id', piece.id);
        placedBtn.setAttribute('data-placed-spot', s.id);
        if (placedBtn.dataset) { placedBtn.dataset.pieceId = piece.id; placedBtn.dataset.placedSpot = s.id; }
        const canSelectOpen = ops.has('open-ten-to-ones') && piece.value === 10;
        if (canSelectOpen) {
          placedBtn.setAttribute('aria-pressed', String(state.selectedPieceId === piece.id));
        }
        placedBtn.setAttribute('aria-label', `${piece.label} in ${s.label}. Activate to put back.`);
        placedBtn.textContent = piece.label;
        placedBtn.addEventListener('click', () => {
          const r = applyPropsOp(state, model, { op: 'move', itemId: piece.id, to: null });
          announce(r.message);
          redraw({ type: 'piece', id: piece.id });
        });
        placedBtns.set(piece.id, placedBtn);
        box.append(placedBtn);
        if (ops.has('open-ten-to-ones') && piece.value === 10) {
          const openTenBtn = doc.createElement('button');
          openTenBtn.setAttribute('type', 'button');
          openTenBtn.setAttribute('class', 'plain story-op-open-token');
          openTenBtn.setAttribute('data-open-piece-id', piece.id);
          openTenBtn.setAttribute('aria-label', `Open ${piece.label} into ten single gears`);
          openTenBtn.textContent = `Open ${piece.label}`;
          openTenBtn.addEventListener('click', () => {
            const r = applyPropsOp(state, model, { op: 'open-ten-to-ones', itemId: piece.id, spotId: s.id });
            announce(r.message);
            redraw(r.focusPieceId ? { type: 'placed', id: r.focusPieceId } : { type: 'placed', id: piece.id });
          });
          box.append(openTenBtn);
        }
      }

      // Spot button: ALWAYS stays in DOM! Full spots carry aria-disabled="true" & (full, N of N).
      const spotBtn = doc.createElement('button');
      spotBtn.setAttribute('type', 'button');
      spotBtn.setAttribute('class', 'plain story-spot-btn');
      spotBtn.setAttribute('data-spot-id', s.id);
      if (spotBtn.dataset) spotBtn.dataset.spotId = s.id;
      const countNote = full
        ? ` (full, ${holders.length} of ${capacity})`
        : (holders.length > 0 ? ` (${holders.length} here)` : '');
      if (full) spotBtn.setAttribute('aria-disabled', 'true');
      spotBtn.setAttribute('aria-label', state.selectedPieceId && !full && state.tokens.has(state.selectedPieceId)
        ? `Place ${state.tokens.get(state.selectedPieceId).label} in ${s.label}${countNote}`
        : `${s.label}${holders.length > 0 ? countNote : ' (empty)'}`);
      spotBtn.textContent = full ? `${s.label} (full)` : (holders.length > 0 ? `Add to ${s.label}` : s.label);
      spotBtn.addEventListener('click', () => {
        if (full) {
          announce(`${s.label} is full. Remove a piece or use Reset.`);
          redraw(state.selectedPieceId && state.tokens.has(state.selectedPieceId)
            ? { type: 'piece', id: state.selectedPieceId }
            : { type: 'spot', id: s.id });
          return;
        }
        if (!state.selectedPieceId || !state.tokens.has(state.selectedPieceId)) {
          announce(`Pick a piece first, then choose ${s.label}.`);
          return;
        }
        const selectedId = state.selectedPieceId;
        const r = applyPropsOp(state, model, { op: 'move', itemId: selectedId, to: s.id });
        announce(r.message);
        if (!r.ok) {
          redraw({ type: 'piece', id: selectedId });
          return;
        }
        const nextPiece = state.order.find((id) => state.tokens.has(id) && !state.spotOf.get(id));
        redraw(nextPiece ? { type: 'piece', id: nextPiece } : { type: 'placed', id: r.movedId });
      });
      spotBtns.set(s.id, spotBtn);
      if (!full) openSpotBtns.push(spotBtn);
      box.append(spotBtn);
      spotNodes.push(box);
    }
    board.replaceChildren(...spotNodes);

    if (focusTarget?.type === 'piece') trayBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'placed') placedBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'spot') spotBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'first-spot') openSpotBtns[0]?.focus?.();
    else if (focusTarget?.type === 'add-tpl') tplAddBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'undo') undoBtn?.focus?.();
    else if (focusTarget?.type === 'id' && focusTarget.el) {
      [...opNodes, ...ctrlNodes].find((n) => n.getAttribute?.('id') === focusTarget.el)?.focus?.();
    }
  };

  redraw();
  wrap.append(tray);
  if (opsBar.children.length > 0) wrap.append(opsBar);
  wrap.append(board);
  if (isStructured || model.pieces.length > 0) wrap.append(controlsBar);
  wrap.append(status);
  return wrap;
}
