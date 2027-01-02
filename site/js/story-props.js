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

const WORD_CHAR = /[\p{L}\p{M}\p{N}_]/u;
const NUMBER_CHAR = /\p{N}/u;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function containsCue(haystack, cue) {
  const h = normDesc(haystack);
  const c = normDesc(cue);
  if (!h || !c) return false;
  const chars = [...c];
  const first = chars[0];
  const last = chars.at(-1);
  // Require word/number boundaries (and reject decimal, grouped, fraction, clock/ratio, and unit continuations).
  const before = NUMBER_CHAR.test(first)
    ? '(?<![\\p{L}\\p{M}\\p{N}_$¢]|\\p{N}[.,/:])'
    : WORD_CHAR.test(first)
      ? '(?<![\\p{L}\\p{M}\\p{N}_])'
      : '';
  const after = NUMBER_CHAR.test(last)
    ? '(?![\\p{L}\\p{M}\\p{N}_%¢]|[.,/:]\\p{N})'
    : WORD_CHAR.test(last)
      ? '(?![\\p{L}\\p{M}\\p{N}_])'
      : '';
  return new RegExp(`${before}${escapeRegex(c)}${after}`, 'u').test(h);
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
    coveredSpots: new Set(st.coveredSpots ?? []),
    coverSpotOf: new Map(st.coverSpotOf ?? []),
    layout: st.layout === 'apart' ? 'apart' : 'joined',
    overlays: st.overlays.map((pair) => [...pair]),
    overlayBaseId: st.overlayBaseId ?? null,
    overlayCompareId: st.overlayCompareId ?? null,
    overlayNeedsCompare: Boolean(st.overlayNeedsCompare),
    lastMovedToOverlayId: st.lastMovedToOverlayId ?? null,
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
    coveredSpots: [...(st.coveredSpots ?? [])].sort(),
    coverSpotOf: [...(st.coverSpotOf ?? new Map()).entries()].sort((a, b) => a[0].localeCompare(b[0])),
    layout: st.layout,
    overlays: st.overlays,
    overlayBaseId: st.overlayBaseId ?? null,
    overlayCompareId: st.overlayCompareId ?? null,
    overlayNeedsCompare: Boolean(st.overlayNeedsCompare),
    lastMovedToOverlayId: st.lastMovedToOverlayId ?? null,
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
  const overlayMat = model.spots.find((s) => s.role === 'overlay-stack');
  const initialWedges = overlayMat
    ? order.filter((id) => spotOf.get(id) === overlayMat.id && tokens.get(id)?.shape === 'wedge')
    : [];
  return {
    tokens,
    order,
    spotOf,
    copies,
    aligned: false,
    unmatchedOn: false,
    covered: new Set(),
    coveredSpots: new Set(),
    coverSpotOf: new Map(),
    layout: 'joined',
    overlays: [],
    overlayBaseId: initialWedges[0] ?? null,
    overlayCompareId: null,
    overlayNeedsCompare: false,
    lastMovedToOverlayId: null,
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

// The two roles on the compare mat, base and compare, belong to pieces that are on it. A piece that leaves
// the mat gives its role up. Nothing takes the role over for it: the child picks again.
function dropOverlayRoles(st, itemId) {
  st.overlays = st.overlays.filter(([a, b]) => a !== itemId && b !== itemId);
  if (st.overlayBaseId === itemId) st.overlayBaseId = null;
  if (st.overlayCompareId === itemId) {
    st.overlayCompareId = null;
    st.overlayNeedsCompare = false;
  }
  if (st.lastMovedToOverlayId === itemId) st.lastMovedToOverlayId = null;
}

/** The wedge that holds the base role, if it is on the compare mat now. */
export function overlayBaseOnMat(st, model) {
  const mat = model.spots.find((s) => s.role === 'overlay-stack');
  const tok = mat && st.overlayBaseId ? st.tokens.get(st.overlayBaseId) : null;
  return tok && tok.shape === 'wedge' && st.spotOf.get(tok.id) === mat.id ? tok : null;
}

export const NEEDS_BASE = 'Pick a base piece first.';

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
    const { _undoMeta: meta, ...snapshot } = prev;
    Object.assign(st, snapshot);
    // PP5: Restore focus from explicit per-operation Undo metadata instead of prior UI selection.
    const focusPieceId = meta?.affectedItemId && st.tokens.has(meta.affectedItemId)
      ? meta.affectedItemId
      : null;
    const focusControlId = meta?.controlId ?? null;
    return { ok: true, message: `Undid ${label}.`, focusPieceId, focusControlId };
  }

  if (action.op === 'reset') {
    const fresh = createPropsState(model);
    Object.assign(st, fresh);
    return { ok: true, message: 'All pieces returned to the start.' };
  }

  if (!ops.has(action.op)) return { ok: false, message: 'That action is not ready here.' };

  const pushUndo = (meta = null) => {
    const entry = clonePropsState(st);
    if (meta) entry._undoMeta = meta;
    st.history.push(entry);
  };

  if (action.op === 'move') {
    const tok = st.tokens.get(action.itemId);
    if (!tok) return { ok: false, message: 'Pick a piece first.' };
    if (action.to === null) {
      const fromSpot = st.spotOf.get(action.itemId);
      if (!fromSpot) return { ok: false, message: `${tok.label} is already in the tray.` };
      pushUndo({ op: 'move', affectedItemId: action.itemId, source: fromSpot, dest: null });
      st.spotOf.set(action.itemId, null);
      if (tok.kind === 'cover') {
        const trackedSpot = st.coverSpotOf.get(action.itemId) ?? fromSpot;
        if (trackedSpot) st.coveredSpots.delete(trackedSpot);
        st.coveredSpots.delete(fromSpot);
        st.coverSpotOf.delete(action.itemId);
      }
      st.covered.delete(action.itemId);
      dropOverlayRoles(st, action.itemId);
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
    pushUndo({ op: 'move', affectedItemId: action.itemId, source: curSpot ?? null, dest: action.to });
    // PP3: Migrate an active cover from its actual tracked group (even if started early from tray).
    if (tok.kind === 'cover' && st.covered.has(tok.id)) {
      const prevCoveredSpot = st.coverSpotOf.get(tok.id) ?? curSpot;
      if (prevCoveredSpot) st.coveredSpots.delete(prevCoveredSpot);
      st.coverSpotOf.set(tok.id, action.to);
      st.coveredSpots.add(action.to);
    }
    st.spotOf.set(action.itemId, action.to);
    dropOverlayRoles(st, action.itemId);
    // PP1: Track last-placed wedge on compare mat so Overlay compares the piece the child just moved!
    if (spot.role === 'overlay-stack' && tok.shape === 'wedge') {
      if (!overlayBaseOnMat(st, model)) {
        // No base is on the mat. It goes to a piece already there that holds no role, or to this piece when the
        // mat was empty. The piece that holds the compare role is never made the base here: only its own Base
        // button does that. If it is the only other piece, the base stays open and Overlay asks for one.
        const others = spotTokensIn(st, spot.id).filter((w) => w.shape === 'wedge' && w.id !== tok.id);
        const free = others.find((w) => w.id !== st.overlayCompareId);
        st.overlayBaseId = free ? free.id : (others.length === 0 ? tok.id : null);
      }
      if (tok.id !== st.overlayBaseId) {
        st.lastMovedToOverlayId = tok.id;
        st.overlayCompareId = tok.id;
        st.overlayNeedsCompare = false;
      }
    }
    st.selectedPieceId = null;
    st.lastAction = `move ${tok.label}`;
    let msg = `Placed ${tok.label} in ${spot.label}.`;
    // PP3: Carry neutral uncovered-area cue into live status on placement (no missing count).
    const nextCount = current.length + 1;
    if (model.interactionMode === 'area-outline-fill' && spot.role === 'area-grid' && nextCount < spot.capacity) {
      msg += ' Uncovered area remains inside the outline.';
    } else if (st.coveredSpots.has(action.to)) {
      msg += ' Under cover.';
    }
    return { ok: true, message: msg, movedId: action.itemId };
  }

  if (action.op === 'align-start') {
    pushUndo({ op: 'align-start', controlId: 'story-op-align' });
    st.aligned = action.value !== undefined ? Boolean(action.value) : !st.aligned;
    if (!st.aligned) st.unmatchedOn = false;
    st.lastAction = st.aligned ? 'line up' : 'stop lining up';
    return { ok: true, message: st.aligned ? 'Aligned at the left edge.' : 'Alignment turned off.' };
  }

  if (action.op === 'compare-unmatched') {
    if (!st.aligned) return { ok: false, message: 'Line up the bars from the left edge first.' };
    const placedBars = [...st.tokens.values()].filter((t) => st.spotOf.get(t.id) && !t.masked && t.additive !== false && isFiniteNum(t.unitSize) && t.unitSize > 0);
    if (placedBars.length < 2) return { ok: false, message: 'Place both bars before highlighting the unmatched part.' };
    pushUndo({ op: 'compare-unmatched', controlId: 'story-op-unmatched' });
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
    pushUndo({ op: 'trade-ten-to-one', affectedItemId: singles[0].id, controlId: 'story-op-trade' });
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
    pushUndo({ op: 'open-ten-to-ones', affectedItemId: targetId, source: spotId });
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
    const wasCovered = st.covered.has(coverTok.id);
    const coverSpotId = wasCovered
      ? (st.coverSpotOf.get(coverTok.id) ?? st.spotOf.get(coverTok.id) ?? model.spots.find((s) => s.role === 'removed')?.id ?? null)
      : (st.spotOf.get(coverTok.id) ?? model.spots.find((s) => s.role === 'removed')?.id ?? null);
    pushUndo({ op: 'cover-toggle', controlId: 'story-op-cover' });
    let on;
    if (wasCovered) {
      st.covered.delete(coverTok.id);
      if (coverSpotId) st.coveredSpots.delete(coverSpotId);
      st.coverSpotOf.delete(coverTok.id);
      on = false;
    } else {
      st.covered.add(coverTok.id);
      if (coverSpotId) {
        st.coverSpotOf.set(coverTok.id, coverSpotId);
        st.coveredSpots.add(coverSpotId);
      }
      on = true;
    }
    const spotLabel = coverSpotId ? (spotMap.get(coverSpotId)?.label ?? coverSpotId) : 'the group';
    st.lastAction = on ? 'slide cover on' : 'lift cover';
    return { ok: true, message: on ? `Cover placed over ${spotLabel}.` : `Cover lifted from ${spotLabel}.` };
  }

  if (action.op === 'compare-overlay') {
    const mat = model.spots.find((s) => s.role === 'overlay-stack');
    const wedges = mat ? spotTokensIn(st, mat.id).filter((t) => t.shape === 'wedge') : [];
    if (action.baseItemId && action.overlayItemId && action.baseItemId === action.overlayItemId) {
      return { ok: false, message: 'Pick two different pie pieces to compare.' };
    }
    let baseTok = action.baseItemId ? st.tokens.get(action.baseItemId) : null;
    let overTok = action.overlayItemId ? st.tokens.get(action.overlayItemId) : null;
    if (!baseTok || !overTok) {
      if (wedges.length < 2) return { ok: false, message: 'Move two pie pieces onto the compare mat to overlay them.' };
      const validOnMat = (id) => (id && wedges.find((w) => w.id === id)) || null;
      // PP1: Overlay never hands out the base. When the base piece has left the mat, it asks for one, and the
      // piece chosen to compare keeps that role.
      baseTok = validOnMat(st.overlayBaseId);
      if (!baseTok) return { ok: false, reason: 'needs-base', message: NEEDS_BASE };
      // PP1: Never silently substitute lastMovedToOverlayId after an explicit Base selection cleared Compare.
      if (st.overlayNeedsCompare && !validOnMat(st.overlayCompareId)) {
        return { ok: false, message: 'Pick a different compare piece first.' };
      }
      overTok = (st.overlayCompareId !== baseTok.id ? validOnMat(st.overlayCompareId) : null)
        ?? (st.lastMovedToOverlayId !== baseTok.id ? validOnMat(st.lastMovedToOverlayId) : null)
        ?? [...wedges].reverse().find((w) => w.id !== baseTok.id);
      if (!overTok || overTok.id === baseTok.id) {
        return { ok: false, message: 'Pick two different pie pieces to compare.' };
      }
    }
    pushUndo({ op: 'compare-overlay', controlId: 'story-op-overlay' });
    st.overlayBaseId = baseTok.id;
    st.overlayCompareId = overTok.id;
    st.overlayNeedsCompare = false;
    st.overlays.push([baseTok.id, overTok.id]);
    st.lastAction = 'overlay pieces';
    const bSize = isFiniteNum(baseTok.unitSize) ? baseTok.unitSize : (baseTok.value ?? 0);
    const oSize = isFiniteNum(overTok.unitSize) ? overTok.unitSize : (overTok.value ?? 0);
    const fit = oSize > bSize ? 'extends past' : oSize < bSize ? 'stops short of' : 'edges line up with';
    return { ok: true, message: `${overTok.label} ${fit} ${baseTok.label}.` };
  }

  if (action.op === 'separate-join') {
    pushUndo({ op: 'separate-join', controlId: 'story-op-separate-join' });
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
    const nextNum = used + 1;
    const cid = `${tpl.id}-c${nextNum}`;
    pushUndo({ op: 'add-copy', templateId: tpl.id, controlId: `story-add-${tpl.id}` });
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
    pushUndo({ op: 'remove-copy', affectedItemId: cid, templateId: tpl.id, controlId: `story-remove-${tpl.id}` });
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

/**
 * Lay the pieces of one row end to end on a scale that holds `scaleMax` units to a line. A row longer than
 * the scale goes on in a line below, from the same left edge and with the same size of unit, so nothing is
 * cut off and every line can be compared with every other. A piece that crosses the end of a line is drawn
 * in two parts. Returns the lines, each a list of { index, units, part, parts }: `index` is the piece's place
 * in `units`, `units` the length of this part. An empty row is one empty line.
 */
export function layoutScaledRow(units, scaleMax) {
  const lines = [[]];
  if (!isFiniteNum(scaleMax) || scaleMax <= 0) return lines;
  let room = scaleMax;
  units.forEach((size, index) => {
    let left = isFiniteNum(size) && size > 0 ? size : 1;
    const drawn = [];
    while (left > 0) {
      if (room <= 0) { lines.push([]); room = scaleMax; }
      const take = Math.min(left, room);
      const seg = { index, units: take, part: drawn.length + 1, parts: 1 };
      lines[lines.length - 1].push(seg);
      drawn.push(seg);
      left -= take;
      room -= take;
    }
    for (const seg of drawn) seg.parts = drawn.length;
  });
  return lines;
}

function setWidth(el, pct) {
  if (el?.style && isFiniteNum(pct)) {
    el.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(4)}%`;
  }
}

function wedgePath(cx, cy, r, frac) {
  const f = Math.max(0.01, Math.min(0.9999, frac));
  const angle = f * Math.PI * 2;
  const x = cx + r * Math.sin(angle);
  const y = cy - r * Math.cos(angle);
  const largeArc = f > 0.5 ? 1 : 0;
  return `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
}

function buildWedgeOverlaySvg(doc, baseTok, overTok, scaleMax) {
  const make = (tag) => (doc.createElementNS ? doc.createElementNS('http://www.w3.org/2000/svg', tag) : doc.createElement(tag));
  const bSize = isFiniteNum(baseTok.unitSize) ? baseTok.unitSize : (baseTok.value ?? 0);
  const oSize = isFiniteNum(overTok.unitSize) ? overTok.unitSize : (overTok.value ?? 0);
  const denom = isFiniteNum(scaleMax) && scaleMax > 0 ? scaleMax : 12;
  const fit = oSize > bSize ? 'extends past' : oSize < bSize ? 'stops short of' : 'edges line up with';
  const desc = `${overTok.label} ${fit} ${baseTok.label}.`;
  const svg = make('svg');
  svg.setAttribute('class', 'story-wedge-svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('width', '120');
  svg.setAttribute('height', '120');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', desc);
  svg.setAttribute('data-base-piece', baseTok.id);
  svg.setAttribute('data-overlay-piece', overTok.id);
  svg.setAttribute('data-base-units', String(bSize));
  svg.setAttribute('data-overlay-units', String(oSize));
  const ring = make('circle');
  ring.setAttribute('cx', '60'); ring.setAttribute('cy', '60'); ring.setAttribute('r', '52');
  ring.setAttribute('class', 'story-wedge-ring');
  svg.append(ring);
  const pBase = make('path');
  pBase.setAttribute('d', wedgePath(60, 60, 52, bSize / denom));
  pBase.setAttribute('class', 'story-wedge-base');
  svg.append(pBase);
  const pOver = make('path');
  // PP1: Equal apex (60,60), starting edge (60,8), and radius (52); distinguish via fill/stroke, never size!
  pOver.setAttribute('d', wedgePath(60, 60, 52, oSize / denom));
  pOver.setAttribute('class', 'story-wedge-compare');
  svg.append(pOver);
  return svg;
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
  const isTrayGearCompare = model.interactionMode === 'place-value-align'
    && model.spots.some((s) => s.role === 'aligned-row' && isFiniteNum(s.scaleMax) && s.scaleMax > 0);
  const compareRows = isTrayGearCompare ? doc.createElement('div') : null;
  if (compareRows) {
    compareRows.setAttribute('class', 'story-compare-rows');
    compareRows.setAttribute('role', 'group');
    compareRows.setAttribute('aria-label', 'Side-by-side scaled rows');
  }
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
    const tplRemBtns = new Map();
    const customBtns = new Map();
    let undoBtn = null;
    let resetBtn = null;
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
          redraw({ type: 'id', el: 'story-op-unmatched' });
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
          redraw(r.focusPieceId ? { type: 'placed', id: r.focusPieceId } : { type: 'id', el: 'story-op-trade' });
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
          redraw({ type: 'id', el: 'story-op-cover' });
        },
      }));
    }
    if (ops.has('compare-overlay')) {
      const mat = model.spots.find((s) => s.role === 'overlay-stack');
      const wedges = mat ? spotTokensIn(state, mat.id).filter((t) => t.shape === 'wedge') : [];
      const ready = wedges.length >= 2;
      // PP1: Let child pick explicit base & comparison wedges directly from available controls.
      for (const w of wedges) {
        const bId = `story-ov-base-${w.id}`;
        const bBtn = makeCtrl(bId, `Base: ${w.label}`, {
          pressed: state.overlayBaseId === w.id,
          onClick: () => {
            state.overlayBaseId = w.id;
            if (state.overlayCompareId === w.id) {
              state.overlayCompareId = null;
              state.overlayNeedsCompare = true;
              announce(`Base piece set to ${w.label}. Pick a different piece to compare.`);
            } else {
              announce(`Base piece set to ${w.label}.`);
            }
            redraw({ type: 'custom', id: bId });
          },
        });
        bBtn.setAttribute('data-overlay-role', 'base');
        bBtn.setAttribute('data-wedge-id', w.id);
        customBtns.set(bId, bBtn);
        opNodes.push(bBtn);

        const cId = `story-ov-cmp-${w.id}`;
        const sameAsBase = state.overlayBaseId === w.id;
        const cBtn = makeCtrl(cId, `Compare: ${w.label}`, {
          pressed: !sameAsBase && state.overlayCompareId === w.id,
          ariaDisabled: sameAsBase,
          onClick: () => {
            if (state.overlayBaseId === w.id) {
              announce(`${w.label} is already the base piece. Pick a different piece to compare.`);
              redraw({ type: 'custom', id: cId });
              return;
            }
            state.overlayCompareId = w.id;
            state.overlayNeedsCompare = false;
            announce(overlayBaseOnMat(state, model) ? `Compare piece set to ${w.label}.` : `Compare piece set to ${w.label}. ${NEEDS_BASE}`);
            redraw({ type: 'custom', id: cId });
          },
        });
        cBtn.setAttribute('data-overlay-role', 'compare');
        cBtn.setAttribute('data-wedge-id', w.id);
        customBtns.set(cId, cBtn);
        opNodes.push(cBtn);
      }
      opNodes.push(makeCtrl('story-op-overlay', 'Overlay on compare mat', {
        ariaDisabled: !ready || !overlayBaseOnMat(state, model) || Boolean(state.overlayNeedsCompare && !state.overlayCompareId),
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'compare-overlay' });
          announce(r.message);
          redraw({ type: 'id', el: 'story-op-overlay' });
        },
      }));
    }
    if (ops.has('separate-join')) {
      opNodes.push(makeCtrl('story-op-separate-join', state.layout === 'apart' ? 'Join whole' : 'Space apart', {
        pressed: state.layout === 'apart',
        onClick: () => {
          const r = applyPropsOp(state, model, { op: 'separate-join' });
          announce(r.message);
          redraw({ type: 'id', el: 'story-op-separate-join' });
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
            redraw({ type: 'rem-tpl', id: tpl.id });
          },
        });
        remBtn.setAttribute('data-template-remove', tpl.id);
        tplRemBtns.set(tpl.id, remBtn);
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
        } else if (r.focusControlId) {
          redraw({ type: 'id', el: r.focusControlId });
        } else if (state.history.length === 0) {
          // PP5: Last Undo disables Undo button — move focus cleanly to Reset or first piece, never BODY!
          const firstUnplaced = state.order.find((id) => state.tokens.has(id) && !state.spotOf.get(id));
          const firstPlaced = state.order.find((id) => state.tokens.has(id) && state.spotOf.get(id));
          redraw(firstUnplaced ? { type: 'piece', id: firstUnplaced } : (firstPlaced ? { type: 'placed', id: firstPlaced } : { type: 'reset' }));
        } else {
          redraw({ type: 'undo' });
        }
      },
    });
    resetBtn = makeCtrl('story-movable-reset', 'Reset', {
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
    // PP2: Clear .is-aligned whenever alignment is inactive (Stop, Undo, Reset).
    if (board.classList?.toggle) board.classList.toggle('is-aligned', state.aligned);
    else if (state.aligned) board.classList?.add?.('is-aligned');
    else board.classList?.remove?.('is-aligned');
    if (compareRows) {
      compareRows.setAttribute('data-aligned', String(state.aligned));
      if (compareRows.classList?.toggle) compareRows.classList.toggle('is-aligned', state.aligned);
      else if (state.aligned) compareRows.classList?.add?.('is-aligned');
      else compareRows.classList?.remove?.('is-aligned');
    }
    const compareRowNodes = [];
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
      const spotIsCovered = Boolean(state.coveredSpots?.has(s.id));
      const geo = computeBarGeometry(holders, s, { referenceUnits: refUnits });

      if (spotIsCovered) {
        box.classList?.add?.('is-covered');
        box.setAttribute('data-covered', 'true');
      }
      if (holders.length > 0) {
        box.classList?.add?.('has-piece');
        const lbl = doc.createElement('span');
        lbl.setAttribute('class', 'story-movable-spot-label');
        lbl.textContent = spotIsCovered ? `${s.label} (covered)` : s.label;
        box.append(lbl);
      }
      if (spotIsCovered) {
        const covNote = doc.createElement('span');
        covNote.setAttribute('class', 'story-cover-note');
        covNote.textContent = 'Covered group';
        box.append(covNote);
      }

      // PP2: more-1a comparable Blue/Red tray+gear rows kept adjacent in dedicated compareRows strip
      const isTrayGearRow = isTrayGearCompare && s.role === 'aligned-row' && isFiniteNum(s.scaleMax) && s.scaleMax > 0;
      // PP2: more-money-1 cumulative $54 price bar fill across bills + added $10/$1 outlines
      const moneyTokens = s.role === 'scaled-track' && isFiniteNum(s.scaleMax) && s.scaleMax > 0
        ? holders.filter((t) => (t.kind === 'bill' || t.kind === 'outline') && t.additive !== false && isFiniteNum(t.value) && t.value > 0)
        : [];
      const isSeparateJoinSpot = model.interactionMode === 'separate-join' && holders.some((t) => t.shape === 'rect');
      const isWedgeSpot = holders.length > 0 && holders.every((t) => t.shape === 'wedge');
      const isAreaFillMode = model.interactionMode === 'area-outline-fill';

      if (isTrayGearRow && compareRows) {
        const rowWrap = doc.createElement('div');
        rowWrap.setAttribute('class', 'story-compare-row');
        rowWrap.setAttribute('data-compare-spot', s.id);
        const rowLbl = doc.createElement('span');
        rowLbl.setAttribute('class', 'story-compare-row-label');
        rowLbl.textContent = s.label;
        rowWrap.append(rowLbl);
        // PP2: every piece on the bench is drawn. A row longer than the scale goes on in a line below, from the
        // same left edge and at the same size of unit, in place of being cut off at the end of the track.
        const sizes = holders.map((t) => (isFiniteNum(t.value) && t.value > 0 ? t.value : 1));
        const lines = layoutScaledRow(sizes, s.scaleMax);
        // Whole units sit on a grid of `scaleMax` equal columns, so a full line ends exactly at the track's end
        // and a unit is exactly as wide on every line. Sizes that are not whole numbers keep a share of the width.
        const onGrid = Number.isInteger(s.scaleMax) && sizes.every(Number.isInteger);
        const stack = doc.createElement('div');
        stack.setAttribute('class', 'story-bar-lines');
        stack.setAttribute('data-line-count', String(lines.length));
        lines.forEach((line, lineIndex) => {
          const track = doc.createElement('div');
          track.setAttribute('class', `story-bar-track${s.scaleMax === 60 ? ' story-scale-ticks' : ''}${lineIndex > 0 ? ' is-continued' : ''}`);
          track.setAttribute('data-scale-max', String(s.scaleMax));
          track.setAttribute('data-line', String(lineIndex + 1));
          const rowFill = doc.createElement('div');
          rowFill.setAttribute('class', `story-unit-row${onGrid ? ' is-grid' : ''}`);
          if (onGrid && rowFill.style) rowFill.style.gridTemplateColumns = `repeat(${s.scaleMax}, minmax(0, 1fr))`;
          for (const part of line) {
            const seg = doc.createElement('span');
            seg.setAttribute('class', `story-unit-seg ${sizes[part.index] >= 10 ? 'is-ten' : 'is-one'}${part.parts > 1 ? ' is-part' : ''}`);
            seg.setAttribute('aria-hidden', 'true');
            seg.setAttribute('data-seg-piece', holders[part.index].id);
            seg.setAttribute('data-seg-units', String(part.units));
            if (part.parts > 1) seg.setAttribute('data-seg-part', `${part.part}/${part.parts}`);
            if (onGrid && seg.style) seg.style.gridColumn = `span ${part.units}`;
            else setWidth(seg, (part.units / s.scaleMax) * 100);
            rowFill.append(seg);
          }
          track.append(rowFill);
          stack.append(track);
        });
        rowWrap.append(stack);
        compareRowNodes.push(rowWrap);
      } else if (moneyTokens.length > 0) {
        const track = doc.createElement('div');
        track.setAttribute('class', 'story-bar-track');
        track.setAttribute('data-scale-max', String(s.scaleMax));
        const totalMoney = moneyTokens.reduce((sum, t) => sum + t.value, 0);
        const fill = doc.createElement('div');
        fill.setAttribute('class', 'story-bar-fill story-price-fill');
        fill.setAttribute('data-price-scale', String(s.scaleMax));
        setWidth(fill, Math.min(100, (totalMoney / s.scaleMax) * 100));
        for (const t of moneyTokens) {
          const seg = doc.createElement('span');
          seg.setAttribute('class', `story-price-seg ${t.kind === 'bill' ? 'is-bill' : 'is-outline'}`);
          seg.setAttribute('aria-hidden', 'true');
          setWidth(seg, Math.min(100, (t.value / Math.max(totalMoney, 1)) * 100));
          fill.append(seg);
        }
        track.append(fill);
        box.append(track);
      } else if (isSeparateJoinSpot) {
        // PP3: Flush / separated cracker rectangles with strong outer borders & subordinate inner unit squares!
        const row = doc.createElement('div');
        row.setAttribute('class', 'story-cracker-row');
        row.setAttribute('data-layout', state.layout);
        for (const t of holders) {
          if (t.shape !== 'rect') continue;
          const pieceEl = doc.createElement('div');
          pieceEl.setAttribute('class', 'story-cracker-piece');
          pieceEl.setAttribute('data-piece-units', String(t.unitSize ?? 1));
          const units = Math.max(1, Math.min(12, t.unitSize ?? 1));
          for (let u = 0; u < units; u += 1) {
            const sq = doc.createElement('span');
            sq.setAttribute('class', 'story-cracker-unit');
            sq.setAttribute('aria-hidden', 'true');
            pieceEl.append(sq);
          }
          row.append(pieceEl);
        }
        box.append(row);
      } else if (!isWedgeSpot && !isAreaFillMode && (geo.hostUnits || geo.hasMaskedBase)) {
        // PP2: Scaled bar, cloth-covered base with EXTERNAL +29 tag sibling, and contained bracket visual
        const track = doc.createElement('div');
        track.setAttribute('class', `story-bar-track${geo.scaleMax === 60 ? ' story-scale-ticks' : ''}`);
        if (geo.scaleMax) track.setAttribute('data-scale-max', String(geo.scaleMax));
        if (geo.hostUnits) {
          const bar = doc.createElement('div');
          bar.setAttribute('class', 'story-bar-fill');
          bar.setAttribute('data-host-units', String(geo.hostUnits));
          setWidth(bar, geo.hostWidthPct);
          for (const br of geo.brackets) {
            const bracket = doc.createElement('div');
            bracket.setAttribute('class', 'story-bar-bracket');
            bracket.setAttribute('role', 'img');
            bracket.setAttribute('aria-label', `Extra segment marker sits inside the ${br.hostUnits} bar.`);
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
          // PP2 more-2a: Place external +29 tag as a SIBLING strictly OUTSIDE the cloth-covered matching base!
          const clothGroup = doc.createElement('div');
          clothGroup.setAttribute('class', 'story-bar-cloth-group');
          const cloth = doc.createElement('div');
          cloth.setAttribute('class', 'story-bar-cloth');
          cloth.setAttribute('data-masked', 'true');
          if (geo.coveredBaseUnits) cloth.setAttribute('data-covered-base-units', String(geo.coveredBaseUnits));
          setWidth(cloth, geo.coveredBaseWidthPct);
          clothGroup.append(cloth);
          for (const tag of geo.appendedTags) {
            const ext = doc.createElement('span');
            ext.setAttribute('class', 'story-bar-extra-tag');
            ext.setAttribute('data-extra-item', tag.itemId);
            ext.textContent = '+ extra';
            clothGroup.append(ext);
          }
          track.append(clothGroup);
        }
        box.append(track);
      }

      // PP3 whole-1/2: 4x4 grid = 4 selectable 2x2 regions holding 16 underlying square units!
      if (model.interactionMode === 'area-outline-fill' && s.role === 'area-grid') {
        const cols = s.gridCols ?? 4;
        const rows = s.gridRows ?? 4;
        const totalUnits = cols * rows;
        const unitsPerRegion = Math.max(1, Math.floor(totalUnits / capacity));
        const grid = doc.createElement('div');
        grid.setAttribute('class', 'story-area-grid');
        grid.setAttribute('data-grid', `${cols}x${rows}`);
        grid.setAttribute('data-unit-count', String(totalUnits));
        grid.setAttribute('data-region-count', String(capacity));
        for (let slotIdx = 0; slotIdx < capacity; slotIdx += 1) {
          const region = doc.createElement('div');
          const filled = slotIdx < holders.length;
          region.setAttribute('class', `story-grid-slot story-grid-region${filled ? ' is-filled' : ' is-empty'}`);
          region.setAttribute('aria-hidden', 'true');
          for (let u = 0; u < unitsPerRegion; u += 1) {
            const unit = doc.createElement('span');
            unit.setAttribute('class', `story-grid-unit${filled ? ' is-filled' : ' is-empty'}`);
            region.append(unit);
          }
          grid.append(region);
        }
        box.append(grid);
        if (holders.length > 0 && holders.length < capacity) {
          const gapNote = doc.createElement('span');
          gapNote.setAttribute('class', 'story-grid-gap-note');
          gapNote.textContent = 'Uncovered area remains inside the outline.';
          box.append(gapNote);
        }
      }

      // PP1 equal-1/2: Real non-zero SVG wedge overlay sharing apex & starting edge!
      if (s.role === 'overlay-stack' && state.overlays.length > 0) {
        const [lastBaseId, lastOverId] = state.overlays[state.overlays.length - 1];
        const baseTok = state.tokens.get(lastBaseId);
        const overTok = state.tokens.get(lastOverId);
        if (baseTok && overTok) {
          const ovWrap = doc.createElement('div');
          ovWrap.setAttribute('class', 'story-wedge-overlay');
          ovWrap.setAttribute('data-overlay-count', String(state.overlays.length));
          ovWrap.append(buildWedgeOverlaySvg(doc, baseTok, overTok, s.scaleMax ?? 12));
          box.append(ovWrap);
        }
      }

      // Placed tokens inside spot
      for (const piece of holders) {
        const isCovered = spotIsCovered || state.covered.has(piece.id);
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
        placedBtn.setAttribute('aria-label', `${piece.label} in ${s.label}${spotIsCovered ? ' (under cover)' : ''}. Activate to put back.`);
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

      // PP4: Spot button omits computed "(<N> here)" counts on non-full spots; keeps full-spot guard & announcement!
      const spotBtn = doc.createElement('button');
      spotBtn.setAttribute('type', 'button');
      spotBtn.setAttribute('class', 'plain story-spot-btn');
      spotBtn.setAttribute('data-spot-id', s.id);
      if (spotBtn.dataset) spotBtn.dataset.spotId = s.id;
      const fullNote = full ? ` (full, ${holders.length} of ${capacity})` : '';
      const coverNote = spotIsCovered ? ' (covered)' : '';
      if (full) spotBtn.setAttribute('aria-disabled', 'true');
      spotBtn.setAttribute('aria-label', state.selectedPieceId && !full && state.tokens.has(state.selectedPieceId)
        ? `Place ${state.tokens.get(state.selectedPieceId).label} in ${s.label}${coverNote}`
        : `${s.label}${full ? fullNote : (holders.length === 0 ? ' (empty)' : '')}${coverNote}`);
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
          redraw({ type: 'spot', id: s.id });
          return;
        }
        const selectedId = state.selectedPieceId;
        const r = applyPropsOp(state, model, { op: 'move', itemId: selectedId, to: s.id });
        announce(r.message);
        if (!r.ok) {
          redraw({ type: 'piece', id: selectedId });
          return;
        }
        // PP5: On structured props, focus the moved piece itself (CONTRACT.md §5.2 & #5112).
        // Keep legacy next-unplaced behavior only for unstructured string-cue trays.
        if (isStructured) {
          redraw({ type: 'placed', id: r.movedId });
        } else {
          const nextPiece = state.order.find((id) => state.tokens.has(id) && !state.spotOf.get(id));
          redraw(nextPiece ? { type: 'piece', id: nextPiece } : { type: 'placed', id: r.movedId });
        }
      });
      spotBtns.set(s.id, spotBtn);
      if (!full) openSpotBtns.push(spotBtn);
      box.append(spotBtn);
      spotNodes.push(box);
    }
    if (compareRows) compareRows.replaceChildren(...compareRowNodes);
    board.replaceChildren(...spotNodes);

    const resolveFallback = () => {
      const firstUnplaced = state.order.find((id) => state.tokens.has(id) && !state.spotOf.get(id));
      const firstPlaced = state.order.find((id) => state.tokens.has(id) && state.spotOf.get(id));
      const el = (firstUnplaced && trayBtns.get(firstUnplaced))
        || (firstPlaced && placedBtns.get(firstPlaced))
        || (resetBtn && !resetBtn.disabled ? resetBtn : null);
      el?.focus?.();
    };
    let focused = null;
    if (focusTarget?.type === 'piece') focused = trayBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'placed') focused = placedBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'spot') focused = spotBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'first-spot') focused = openSpotBtns[0];
    else if (focusTarget?.type === 'add-tpl') focused = tplAddBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'rem-tpl') focused = tplRemBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'custom') focused = customBtns.get(focusTarget.id);
    else if (focusTarget?.type === 'undo') focused = undoBtn;
    else if (focusTarget?.type === 'reset') focused = resetBtn;
    else if (focusTarget?.type === 'id' && focusTarget.el) {
      focused = [...opNodes, ...ctrlNodes].find((n) => n.getAttribute?.('id') === focusTarget.el);
    }
    if (focusTarget) {
      if (focused && !focused.disabled) focused.focus?.();
      else resolveFallback();
    }
    session?.onChange?.();
  };

  redraw();
  wrap.append(tray);
  if (opsBar.children.length > 0) wrap.append(opsBar);
  if (compareRows) wrap.append(compareRows);
  wrap.append(board);
  if (isStructured || model.pieces.length > 0) wrap.append(controlsBar);
  wrap.append(status);
  return wrap;
}
