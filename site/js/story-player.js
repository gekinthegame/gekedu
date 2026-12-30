// Format 2 interactive storyboard player (owner Q1-Q7, Ace #4632/#4651/#4719/#4796, spec v2 5.2-5.3).
// Reuses existing site/js/api.js and site/js/ui.js conventions; keeps Format 1 lessons untouched.
//
// Guarantees:
//   * One scene at a time; never leaks future scenes or answers.
//   * Choice pictures join by optionId before any reordering; img uses alt="" aria-hidden="true"
//     with the label <span> as the sole accessible name, and removes itself cleanly on load error.
//   * Q3 stay-until-right: explicit press token sent on every answer; calm hints at miss 1/2,
//     calm line once at miss 3 (omitted cleanly when absent, e.g. Beeper's Gear Dispatch),
//     movable pieces from miss 3, Hear it again + Go to the check always open, Take a break +
//     Ask a grown-up from miss 3; zero auto-advance, lock, wait, shuffle, prune, timer, or try count.
//   * Q5 audio (Ace #4820 Option B): credentialed fetch() with { credentials: 'include' }, verifies
//     x-gek-as child response tag, aborts/discards stale clips on child/scene/voice switch, plays via
//     blob: object URL under media-src blob:, revokes every object URL on change/unmount, supports
//     pause/resume/replay, falls back to "Voice off · Captions on" on auth/network error, locks
//     captions on when sound is off/pending, and keeps hard silence on ELA checked text.
//   * Auto future voices (#4719): every released voice returned by the API appears automatically
//     in the voice switcher (af_heart default when available).
import { API_ORIGIN } from '../config.js';
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { owner, supersede } from './identity.js';
import { h, show, showOwned, onScreenReplace, explain, act } from './ui.js';
import { figureOf } from './worksheet-figures.js';
import { worksheetScreen } from './worksheet.js';
import {
  kitAssetId,
  themeAssetUrl,
  choicePictureUrl,
  resolveClipUrl,
  isMotionAllowed,
  applyMotionState,
  buildAmbientLayer,
} from './story-ambient.js';

export const DEFAULT_VOICE_ID = 'af_heart';
export const VOICE_PREF_KEY = 'gek_story_voice_v1';
export const MOTION_PREF_KEY = 'gek_story_motion_v1';
export const SOUND_PREF_KEY = 'gek_story_sound_v1';
export const CAPTIONS_PREF_KEY = 'gek_story_captions_v1';
export const VOICE_OFF_TEXT = 'Voice off · Captions on';
export const SILENT_CHECKED_TEXT = 'Read it on your own — audio is off for checked words.';

const uuid = () => crypto.randomUUID();
const enc = encodeURIComponent;

/** Safe preference reader; returns defaults if storage is unavailable or blocked. */
export function readStoryPrefs(storage = globalThis.localStorage) {
  const out = { voiceId: DEFAULT_VOICE_ID, motionPref: true, soundOn: true, captionsOn: true };
  if (!storage || typeof storage.getItem !== 'function') return out;
  try {
    const v = storage.getItem(VOICE_PREF_KEY);
    if (typeof v === 'string' && /^[a-z]{2}_[a-z0-9]{1,30}$/.test(v)) out.voiceId = v;
    const m = storage.getItem(MOTION_PREF_KEY);
    if (m === 'off') out.motionPref = false;
    else if (m === 'on') out.motionPref = true;
    const s = storage.getItem(SOUND_PREF_KEY);
    if (s === 'off') out.soundOn = false;
    const c = storage.getItem(CAPTIONS_PREF_KEY);
    if (c === 'off') out.captionsOn = false;
  } catch { /* ignore storage restrictions */ }
  return out;
}

/** Safe preference writer; never throws when storage is unavailable or full. */
export function writeStoryPrefs(partial = {}, storage = globalThis.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    if ('voiceId' in partial && typeof partial.voiceId === 'string') storage.setItem(VOICE_PREF_KEY, partial.voiceId);
    if ('motionPref' in partial) storage.setItem(MOTION_PREF_KEY, partial.motionPref ? 'on' : 'off');
    if ('soundOn' in partial) storage.setItem(SOUND_PREF_KEY, partial.soundOn ? 'on' : 'off');
    if ('captionsOn' in partial) storage.setItem(CAPTIONS_PREF_KEY, partial.captionsOn ? 'on' : 'off');
  } catch { /* ignore storage restrictions */ }
}

/**
 * Join each option with its picture strictly by optionId BEFORE any reordering (spec v2 5.2).
 * Exact kit roles stay in `key` and are looked up only in KIT_ROLE_FILES; `assetId` holds the
 * lower-case player-safe id (file basename without extension).
 */
export function joinOptionsWithPictures(question, theme = null) {
  const options = Array.isArray(question?.data?.options) ? question.data.options : [];
  const byId = new Map();
  if (Array.isArray(question?.pictures)) {
    for (const pic of question.pictures) {
      if (!pic || typeof pic.optionId !== 'string') continue;
      if (pic.from !== 'pack' && pic.from !== 'theme') continue;
      const url = choicePictureUrl(pic, question.choicePictures ?? null, theme);
      const assetId = pic.from === 'pack' ? pic.key : kitAssetId(pic.key);
      byId.set(pic.optionId, { from: pic.from, key: pic.key, assetId: assetId ?? null, url });
    }
  } else if (Array.isArray(question?.optionPictures) && question.optionPictures.length === options.length) {
    const from = question.choicePictures ? 'pack' : 'theme';
    options.forEach((opt, i) => {
      const key = question.optionPictures[i];
      if (typeof key !== 'string') return;
      const pic = { from, key };
      const url = choicePictureUrl(pic, question.choicePictures ?? null, theme);
      const assetId = from === 'pack' ? key : kitAssetId(key);
      byId.set(opt.id, { from, key, assetId: assetId ?? null, url });
    });
  }
  return options.map((opt) => ({
    id: opt.id,
    label: opt.label,
    picture: byId.get(opt.id) ?? null,
  }));
}

/** True when narration must stay strictly silent (e.g. ELA checked text). */
export function isSilentCheckedText(scene, narration = scene?.narration) {
  if (scene?.checkedText === true || scene?.silent === true) return true;
  if (narration?.silent === true || narration?.checkedText === true) return true;
  return false;
}

/** Released voices offered automatically to children (owner decision "2. auto", #4719). */
export function voiceOptionsFor(voices, currentVoiceId = null) {
  const list = Array.isArray(voices) ? voices.filter((v) => v && typeof v.voiceId === 'string') : [];
  const seen = new Set();
  const out = [];
  for (const v of list) {
    if (seen.has(v.voiceId)) continue;
    seen.add(v.voiceId);
    out.push({ voiceId: v.voiceId, displayName: typeof v.displayName === 'string' && v.displayName.trim() ? v.displayName.trim() : v.voiceId });
  }
  if (out.length === 0) return { options: [], selected: null };
  const selected = out.some((v) => v.voiceId === currentVoiceId)
    ? currentVoiceId
    : out.some((v) => v.voiceId === DEFAULT_VOICE_ID)
      ? DEFAULT_VOICE_ID
      : out[0].voiceId;
  return { options: out, selected };
}

/** Build an empty-alt decorative picture element that removes itself on load error (no substitution). */
export function createChoicePictureElement(picture, { size = 96, className = 'story-choice-img', doc = globalThis.document } = {}) {
  if (!picture?.url) return null;
  const img = doc.createElement('img');
  img.setAttribute('src', picture.url);
  img.setAttribute('alt', '');
  img.setAttribute('aria-hidden', 'true');
  img.setAttribute('width', String(size));
  img.setAttribute('height', String(size));
  img.setAttribute('class', className);
  img.addEventListener('error', () => { img.remove?.(); });
  return img;
}

/**
 * Build one <button> per option in lesson order with optional empty-alt <img> + <span> label.
 * Updates aria-pressed in place on existing nodes so keyboard focus never jumps off the button.
 */
export function buildChoiceButtons(question, theme, { selectedId = null, disabled = false, onSelect, doc = globalThis.document } = {}) {
  const group = doc.createElement('div');
  group.setAttribute('class', 'story-choices');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Answer choices');
  const joined = joinOptionsWithPictures(question, theme);
  const buttons = [];
  const updatePressed = (currentId) => {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.optionId === currentId));
    }
  };
  for (const opt of joined) {
    const btn = doc.createElement('button');
    btn.setAttribute('type', 'button');
    btn.setAttribute('class', 'story-choice');
    btn.setAttribute('data-option-id', opt.id);
    if (btn.dataset) btn.dataset.optionId = opt.id;
    btn.setAttribute('aria-pressed', String(opt.id === selectedId));
    if (disabled) btn.disabled = true;
    const img = createChoicePictureElement(opt.picture, { doc });
    if (img) btn.append(img);
    const label = doc.createElement('span');
    label.setAttribute('class', 'story-choice-label');
    label.textContent = opt.label;
    btn.append(label);
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      updatePressed(opt.id);
      onSelect?.(opt.id, btn);
    });
    buttons.push(btn);
    group.append(btn);
  }
  return { group, buttons, joined, updatePressed };
}

function guideRoleFor(payload) {
  const scene = payload?.scene;
  if (scene?.action?.kind === 'question' && scene.action.solved) return 'guideCelebrate';
  if (scene?.help) return 'guideEncourage';
  return 'guideIdle';
}

function guideAltFor(role) {
  if (role === 'guideCelebrate') return 'Story guide celebrating';
  if (role === 'guideEncourage') return 'Story guide cheering you on';
  return 'Story guide ready';
}

function buildStageVisual(payload, motionOn, doc) {
  const scene = payload?.scene ?? {};
  const art = scene.help?.art ?? scene.art ?? null;
  const theme = payload?.theme ?? null;
  const stage = doc.createElement('div');
  stage.setAttribute('class', 'story-stage');
  stage.setAttribute('aria-label', art?.description ?? 'Story scene picture');

  const backdropUrl = themeAssetUrl(theme, art?.backdrop ?? 'backdrop');
  if (backdropUrl) {
    const bg = doc.createElement('img');
    bg.setAttribute('src', backdropUrl);
    bg.setAttribute('alt', '');
    bg.setAttribute('aria-hidden', 'true');
    bg.setAttribute('class', 'story-backdrop');
    bg.addEventListener('error', () => { bg.remove?.(); });
    stage.append(bg);
  }

  const scrim = doc.createElement('div');
  scrim.setAttribute('class', 'story-stage-scrim');
  scrim.setAttribute('aria-hidden', 'true');
  stage.append(scrim);

  stage.append(buildAmbientLayer({ art, theme, motionOn, doc }));

  const guideRole = guideRoleFor(payload);
  const guideUrl = themeAssetUrl(theme, guideRole);
  const layers = Array.isArray(art?.layers) ? art.layers : [];
  if (layers.length > 0) {
    const layerWrap = doc.createElement('div');
    layerWrap.setAttribute('class', 'story-art-layers');
    layerWrap.setAttribute('aria-hidden', 'true');
    layers.forEach((role, index) => {
      const layerUrl = themeAssetUrl(theme, role);
      if (!layerUrl) return;
      const img = doc.createElement('img');
      img.setAttribute('src', layerUrl);
      img.setAttribute('alt', '');
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('class', 'story-layer-img');
      img.setAttribute('data-layer-role', role);
      img.setAttribute('data-layer-id', kitAssetId(role) ?? '');
      img.setAttribute('data-layer-index', String(index));
      img.addEventListener('error', () => { img.remove?.(); });
      layerWrap.append(img);
    });
    if (layerWrap.children.length > 0) stage.append(layerWrap);
  }
  if (guideUrl) {
    const guide = doc.createElement('img');
    guide.setAttribute('src', guideUrl);
    guide.setAttribute('alt', guideAltFor(guideRole));
    guide.setAttribute('class', 'story-guide');
    guide.setAttribute('data-guide-id', kitAssetId(guideRole) ?? '');
    guide.addEventListener('error', () => { guide.remove?.(); });
    stage.append(guide);
  }

  if (typeof art?.description === 'string' && art.description.trim()) {
    const desc = doc.createElement('p');
    desc.setAttribute('class', 'story-stage-desc');
    desc.textContent = art.description.trim();
    stage.append(desc);
  }
  return stage;
}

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

/**
 * Derive honest movable pieces and destination spots from structured fields, explicit cue counts,
 * or non-guide `art.layers`. Returns null when the cue is text-only with no explicit piece count,
 * so the UI never fabricates unrelated generic buttons (Ace #4921 Option B).
 */
export function deriveMovableModel(help) {
  if (!help) return null;
  if (Array.isArray(help.movableItems) && help.movableItems.length > 0) {
    const pieces = help.movableItems.map((item, i) => (
      typeof item === 'string'
        ? { id: `piece-${i + 1}`, label: item }
        : { id: String(item.id ?? `piece-${i + 1}`), label: String(item.label ?? `Piece ${i + 1}`) }
    ));
    const spots = Array.isArray(help.spots) && help.spots.length > 0
      ? help.spots.map((spot, i) => {
        if (typeof spot === 'string') return { id: `spot-${i + 1}`, label: spot, capacity: pieces.length > help.spots.length || CONTAINER_NOUN.test(spot) ? pieces.length : 1 };
        const rawCap = Number(spot.capacity);
        const defaultCap = pieces.length > help.spots.length || CONTAINER_NOUN.test(String(spot.label ?? '')) ? pieces.length : 1;
        return {
          id: String(spot.id ?? `spot-${i + 1}`),
          label: String(spot.label ?? `Spot ${i + 1}`),
          capacity: Number.isInteger(rawCap) && rawCap >= 1 ? rawCap : defaultCap,
        };
      })
      : pieces.map((_, i) => ({ id: `spot-${i + 1}`, label: `Spot ${i + 1}`, capacity: 1 }));
    return { pieces, spots };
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

function buildMovableTray(help, doc) {
  const wrap = doc.createElement('div');
  wrap.setAttribute('class', 'story-movable');
  const note = doc.createElement('p');
  note.setAttribute('class', 'story-help-movable-note');
  note.textContent = help?.movable || 'You can move things in the picture as you think.';
  wrap.append(note);
  const model = deriveMovableModel(help);
  if (!model) return wrap;

  const status = doc.createElement('p');
  status.setAttribute('class', 'story-movable-status');
  status.setAttribute('id', 'story-movable-status');
  status.setAttribute('role', 'status');
  const tray = doc.createElement('div');
  tray.setAttribute('class', 'story-movable-tray');
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', 'Moveable pieces');
  const board = doc.createElement('div');
  board.setAttribute('class', 'story-movable-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Spots');

  let selectedPieceId = null;
  const placed = new Map(); // pieceId -> spotId
  const pieceMap = new Map(model.pieces.map((p) => [p.id, p]));
  const spotMap = new Map(model.spots.map((s) => [s.id, s]));

  const announce = (msg) => { status.textContent = msg; };
  const redraw = (focusTarget = null) => {
    const trayBtns = new Map();
    const placedBtns = new Map();
    const openSpotBtns = [];
    const trayNodes = [];
    for (const p of model.pieces) {
      if (placed.has(p.id)) continue;
      const btn = doc.createElement('button');
      btn.setAttribute('type', 'button');
      btn.setAttribute('class', 'plain story-token');
      btn.setAttribute('data-piece-id', p.id);
      if (btn.dataset) btn.dataset.pieceId = p.id;
      btn.setAttribute('aria-pressed', String(selectedPieceId === p.id));
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        selectedPieceId = selectedPieceId === p.id ? null : p.id;
        announce(selectedPieceId ? `Selected ${p.label}. Pick a spot to place it.` : `Unselected ${p.label}.`);
        redraw(selectedPieceId ? { type: 'first-spot' } : { type: 'piece', id: p.id });
      });
      trayBtns.set(p.id, btn);
      trayNodes.push(btn);
    }
    tray.replaceChildren(...trayNodes);

    const spotNodes = [];
    for (const s of model.spots) {
      const box = doc.createElement('div');
      box.setAttribute('class', 'story-movable-spot');
      box.setAttribute('data-spot-id', s.id);
      if (box.dataset) box.dataset.spotId = s.id;
      const holders = model.pieces.filter((p) => placed.get(p.id) === s.id);
      const capacity = Number.isInteger(s.capacity) && s.capacity >= 1 ? s.capacity : 1;
      if (holders.length > 0) {
        box.classList.add('has-piece');
        const lbl = doc.createElement('span');
        lbl.setAttribute('class', 'story-movable-spot-label');
        lbl.textContent = s.label;
        box.append(lbl);
        for (const piece of holders) {
          const placedBtn = doc.createElement('button');
          placedBtn.setAttribute('type', 'button');
          placedBtn.setAttribute('class', 'plain story-token');
          placedBtn.setAttribute('data-piece-id', piece.id);
          placedBtn.setAttribute('data-placed-spot', s.id);
          if (placedBtn.dataset) { placedBtn.dataset.pieceId = piece.id; placedBtn.dataset.placedSpot = s.id; }
          placedBtn.setAttribute('aria-label', `${piece.label} in ${s.label}. Activate to put back.`);
          placedBtn.textContent = piece.label;
          placedBtn.addEventListener('click', () => {
            placed.delete(piece.id);
            selectedPieceId = piece.id;
            announce(`Returned ${piece.label} from ${s.label}.`);
            redraw({ type: 'piece', id: piece.id });
          });
          placedBtns.set(piece.id, placedBtn);
          box.append(placedBtn);
        }
      }
      if (holders.length < capacity) {
        const spotBtn = doc.createElement('button');
        spotBtn.setAttribute('type', 'button');
        spotBtn.setAttribute('class', 'plain story-spot-btn');
        spotBtn.setAttribute('data-spot-id', s.id);
        if (spotBtn.dataset) spotBtn.dataset.spotId = s.id;
        const countNote = holders.length > 0 ? ` (${holders.length} here)` : '';
        spotBtn.setAttribute('aria-label', selectedPieceId
          ? `Place ${pieceMap.get(selectedPieceId).label} in ${s.label}${countNote}`
          : `${s.label}${holders.length > 0 ? countNote : ' (empty)'}`);
        spotBtn.textContent = holders.length > 0 ? `Add to ${s.label}` : s.label;
        spotBtn.addEventListener('click', () => {
          if (!selectedPieceId) {
            announce(`Pick a piece first, then choose ${s.label}.`);
            return;
          }
          const movedId = selectedPieceId;
          placed.set(movedId, s.id);
          const moved = pieceMap.get(movedId);
          selectedPieceId = null;
          announce(`Placed ${moved.label} in ${spotMap.get(s.id).label}.`);
          const nextPiece = model.pieces.find((p) => !placed.has(p.id));
          redraw(nextPiece ? { type: 'piece', id: nextPiece.id } : { type: 'placed', id: movedId });
        });
        openSpotBtns.push(spotBtn);
        box.append(spotBtn);
      }
      spotNodes.push(box);
    }
    board.replaceChildren(...spotNodes);

    if (focusTarget?.type === 'piece') trayBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'placed') placedBtns.get(focusTarget.id)?.focus?.();
    else if (focusTarget?.type === 'first-spot') openSpotBtns[0]?.focus?.();
  };

  redraw();
  wrap.append(tray, board, status);
  return wrap;
}

function makeHttpTransport(apiOrigin) {
  const withVoice = (path, voiceId) => (voiceId ? `${path}?voice=${enc(voiceId)}` : path);
  return {
    getScene: (lessonId, version, storyId, voiceId) => api('GET', withVoice(`/api/student/stories/${enc(lessonId)}/${version}/${enc(storyId)}/scene`, voiceId)),
    answer: (lessonId, version, storyId, body, voiceId) => api('POST', withVoice(`/api/student/stories/${enc(lessonId)}/${version}/${enc(storyId)}/answer`, voiceId), body),
    next: (lessonId, version, storyId, body, voiceId) => api('POST', withVoice(`/api/student/stories/${enc(lessonId)}/${version}/${enc(storyId)}/next`, voiceId), body),
    again: (lessonId, version, storyId, body, voiceId) => api('POST', withVoice(`/api/student/stories/${enc(lessonId)}/${version}/${enc(storyId)}/again`, voiceId), body),
    resolveClip: (clipUrl) => resolveClipUrl(clipUrl, apiOrigin),
  };
}

/**
 * Create a reusable Format 2 storyboard player controller.
 * Accepts an optional `transport` (defaults to the live signed-in API), `doc`, `win`, `storage`,
 * and `mount` renderer so it works cleanly in the live site, Studio offline fallbacks, and Node tests.
 */
export function createStoryPlayer(initialPayload, options = {}) {
  const doc = options.doc ?? globalThis.document;
  const win = options.win ?? globalThis.window;
  const storage = options.storage ?? globalThis.localStorage;
  const apiOrigin = options.apiOrigin ?? API_ORIGIN;
  const transport = options.transport ?? makeHttpTransport(apiOrigin);
  const onExit = options.onExit ?? (() => {});
  const onGoToCheck = options.onGoToCheck ?? onExit;
  const screenToken = {};
  const usesHostShow = !options.mount;
  const mount = options.mount ?? ((node) => showOwned(screenToken, node));
  const checkLive = options.checkpoint ?? checkpoint;
  const fetchFn = options.fetch ?? ((...args) => globalThis.fetch(...args));
  const urlApi = options.urlApi ?? globalThis.URL;
  const currentActor = options.getActor ?? owner;
  const requireChildTag = options.requireChildTag !== false;
  const onForeign = options.onForeignReply ?? (() => {});

  const prefs = readStoryPrefs(storage);
  const hasSavedVoice = (() => {
    try { return Boolean(storage?.getItem?.(VOICE_PREF_KEY)); } catch { return false; }
  })();
  let state = initialPayload;
  let voices = Array.isArray(options.voices) ? options.voices : (Array.isArray(initialPayload?.voices) ? initialPayload.voices : []);
  let desiredVoiceId = hasSavedVoice ? prefs.voiceId : (initialPayload?.voiceId ?? prefs.voiceId);
  let selectedChoiceId = null;
  let numberDraft = '';
  let pendingPress = null;
  let grownupOpen = false;
  let keyboardMode = false;
  let feedbackText = '';
  let feedbackKind = '';
  let audioStatus = '';
  let clipUnavailable = false;
  let audioEl = null;
  let audioAbort = null;
  let audioSeq = 0;
  let playSeq = 0;
  let activeMediaCleanup = null;
  let actionSeq = 0;
  let activeBlobUrl = null;
  let activeClipKey = null;
  let isPaused = false;
  let rootEl = null;
  let destroyed = false;

  const currentMotionOn = () => isMotionAllowed({ motionPref: prefs.motionPref, win });
  const canUseSound = (narration) => {
    if (isSilentCheckedText(state?.scene, narration)) return false;
    if (!prefs.soundOn || state?.clipsPending || clipUnavailable) return false;
    return Boolean(transport.resolveClip(narration?.clipUrl));
  };
  const captionsVisible = (narration) => {
    // Words always stay visible when sound is off, pending, unavailable, or silent checked text.
    if (!canUseSound(narration)) return true;
    return prefs.captionsOn;
  };

  function retireMediaListeners() {
    if (activeMediaCleanup) {
      try { activeMediaCleanup(); } catch { /* ignore */ }
      activeMediaCleanup = null;
    }
  }

  function revokeActiveBlob() {
    retireMediaListeners();
    if (activeBlobUrl) {
      try { urlApi?.revokeObjectURL?.(activeBlobUrl); } catch { /* ignore */ }
      activeBlobUrl = null;
    }
    activeClipKey = null;
  }

  function abortPendingAudio() {
    audioSeq += 1;
    playSeq += 1;
    if (audioAbort) {
      try { audioAbort.abort(); } catch { /* ignore */ }
      audioAbort = null;
    }
  }

  function stopAudio({ revoke = true } = {}) {
    abortPendingAudio();
    if (audioEl) {
      try { audioEl.pause?.(); } catch { /* ignore */ }
      if (revoke) {
        try { audioEl.removeAttribute?.('src'); } catch { /* ignore */ }
      }
    }
    isPaused = false;
    if (revoke) revokeActiveBlob();
  }

  function ensureAudio() {
    if (destroyed) return null;
    if (!audioEl) {
      audioEl = doc.createElement('audio');
      audioEl.setAttribute('preload', 'none');
      // Plays local blob: URLs only (media-src blob:, Ace #4820 Option B); never set crossorigin.
    }
    return audioEl;
  }

  function bindMediaListeners(audio, boundSeq, boundUrl) {
    retireMediaListeners();
    let retired = false;
    const isCurrent = () => !retired && !destroyed && boundSeq === audioSeq && Boolean(boundUrl) && boundUrl === activeBlobUrl && audio === audioEl;
    const onError = () => {
      if (!isCurrent()) return;
      fallBackToCaptions();
    };
    const onEnded = () => {
      if (!isCurrent()) return;
      playSeq += 1;
      isPaused = false;
      syncPauseButton();
    };
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);
    activeMediaCleanup = () => {
      retired = true;
      audio.removeEventListener?.('error', onError);
      audio.removeEventListener?.('ended', onEnded);
    };
  }

  function syncPauseButton() {
    const btn = rootEl?.querySelector?.('#story-pause-resume');
    if (!btn) return;
    const hasActive = Boolean(activeBlobUrl) && canUseSound(state?.scene?.narration);
    btn.disabled = !hasActive;
    btn.setAttribute('aria-pressed', String(isPaused));
    btn.textContent = isPaused ? 'Resume' : 'Pause';
  }

  function syncWordsButton() {
    const btn = rootEl?.querySelector?.('#story-words-toggle');
    if (!btn) return;
    const allowed = canUseSound(state?.scene?.narration);
    btn.disabled = !allowed;
    btn.setAttribute('aria-pressed', String(captionsVisible(state?.scene?.narration)));
  }

  function fallBackToCaptions() {
    clipUnavailable = true;
    revokeActiveBlob();
    isPaused = false;
    audioStatus = VOICE_OFF_TEXT;
    syncAudioNote();
    syncCaptionsVisibility();
    syncWordsButton();
    syncPauseButton();
  }

  async function startPlayback(audio, myLoadSeq = audioSeq, myBlobUrl = activeBlobUrl) {
    const myPlaySeq = ++playSeq;
    const stillActive = () => !destroyed
      && myLoadSeq === audioSeq
      && myPlaySeq === playSeq
      && Boolean(myBlobUrl)
      && myBlobUrl === activeBlobUrl
      && audio === audioEl;
    try {
      const p = audio.play?.();
      if (p && typeof p.then === 'function') {
        await p;
      }
      // Drop stale play() resolutions after a pause, resume, replay, voice, or scene change (#4928 3a).
      if (!stillActive()) return false;
      isPaused = false;
      syncPauseButton();
      return true;
    } catch {
      if (!stillActive()) return false;
      fallBackToCaptions();
      return false;
    }
  }

  function togglePauseResume() {
    if (destroyed || !activeBlobUrl || !audioEl) return false;
    if (isPaused) {
      isPaused = false;
      syncPauseButton();
      startPlayback(audioEl, audioSeq, activeBlobUrl);
      return true;
    }
    // Invalidate any pending play() attempt so its late AbortError cannot cancel a later resume (#4928 3a).
    playSeq += 1;
    try { audioEl.pause?.(); } catch { /* ignore */ }
    isPaused = true;
    syncPauseButton();
    return true;
  }

  async function playClip(narration, { silent = false, replay = false } = {}) {
    if (destroyed) return false;
    if (isSilentCheckedText(state?.scene, narration)) {
      stopAudio({ revoke: true });
      audioStatus = SILENT_CHECKED_TEXT;
      syncAudioNote();
      syncCaptionsVisibility();
      syncPauseButton();
      return false;
    }
    if (silent) return false;
    const url = transport.resolveClip(narration?.clipUrl);
    if (!prefs.soundOn || state?.clipsPending || !url) {
      stopAudio({ revoke: true });
      audioStatus = VOICE_OFF_TEXT;
      syncAudioNote();
      syncCaptionsVisibility();
      syncPauseButton();
      return false;
    }

    if (replay) {
      clipUnavailable = false;
      syncWordsButton();
      syncCaptionsVisibility();
    }
    // Replay of the already-fetched active clip rewinds, rebinds fresh listeners, and plays without re-fetching.
    if (replay && activeBlobUrl && activeClipKey === url && audioEl) {
      const replaySeq = ++audioSeq;
      bindMediaListeners(audioEl, replaySeq, activeBlobUrl);
      try { audioEl.currentTime = 0; } catch { /* ignore */ }
      audioStatus = '';
      syncAudioNote();
      return startPlayback(audioEl, replaySeq, activeBlobUrl);
    }

    stopAudio({ revoke: true });
    const seq = audioSeq;
    const actor = currentActor();
    const still = checkLive();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    audioAbort = controller;
    let res;
    let blob;
    try {
      res = await fetchFn(url, {
        method: 'GET',
        credentials: 'include',
        ...(controller ? { signal: controller.signal } : {}),
      });
    } catch (err) {
      if (destroyed || seq !== audioSeq || err?.name === 'AbortError') return false;
      fallBackToCaptions();
      return false;
    }
    // Drop stale replies if the scene, voice, child, or screen changed while fetching.
    if (destroyed || seq !== audioSeq) return false;
    try { still(); } catch (err) { if (isSuperseded(err)) return false; throw err; }
    if (!res || !res.ok) {
      fallBackToCaptions();
      return false;
    }
    // Require captured child identity and matching response tag on authenticated student audio (#4839).
    const replyFor = res.headers?.get?.('x-gek-as') ?? null;
    if (requireChildTag && (!actor || !replyFor || replyFor !== actor)) {
      stopAudio({ revoke: true });
      if (replyFor && actor && replyFor !== actor) onForeign();
      fallBackToCaptions();
      return false;
    }
    try {
      blob = await res.blob();
    } catch {
      if (destroyed || seq !== audioSeq) return false;
      fallBackToCaptions();
      return false;
    }
    if (destroyed || seq !== audioSeq) return false;
    try { still(); } catch (err) { if (isSuperseded(err)) return false; throw err; }
    if (audioAbort === controller) audioAbort = null;

    let objectUrl;
    try {
      objectUrl = urlApi?.createObjectURL?.(blob) ?? null;
    } catch {
      objectUrl = null;
    }
    if (!objectUrl) {
      fallBackToCaptions();
      return false;
    }
    const audio = ensureAudio();
    if (!audio || destroyed || seq !== audioSeq) {
      try { urlApi?.revokeObjectURL?.(objectUrl); } catch { /* ignore */ }
      return false;
    }
    clipUnavailable = false;
    revokeActiveBlob();
    activeBlobUrl = objectUrl;
    activeClipKey = url;
    audioStatus = '';
    syncAudioNote();
    syncCaptionsVisibility();
    syncWordsButton();
    bindMediaListeners(audio, seq, objectUrl);
    audio.setAttribute('src', objectUrl);
    if ('src' in audio) audio.src = objectUrl;
    return startPlayback(audio, seq, objectUrl);
  }

  function formatAudioStatus() {
    if (audioStatus) return audioStatus;
    if (isSilentCheckedText(state?.scene)) return SILENT_CHECKED_TEXT;
    if (state?.clipsPending || !prefs.soundOn || !transport.resolveClip(state?.scene?.narration?.clipUrl)) return VOICE_OFF_TEXT;
    return '';
  }

  function syncAudioNote() {
    const el = rootEl?.querySelector?.('#story-audio-status');
    if (!el) return;
    const text = formatAudioStatus();
    el.textContent = text;
    el.hidden = text === '';
  }

  function syncCaptionsVisibility() {
    const box = rootEl?.querySelector?.('#story-caption-text');
    if (box) box.hidden = !captionsVisible(state?.scene?.narration);
  }

  function narrationToPlayOnReply(reply, { isAnswerReply = false } = {}) {
    if (reply?.stale) return null;
    if (isAnswerReply && reply.result === 'not-yet' && reply.scene?.help) {
      if (reply.scene.help.say === 'calm' && reply.scene.help.calmLine) return reply.scene.help.calmLine;
      if (reply.scene.help.say === 'hint' && reply.scene.help.hint) return reply.scene.help.hint;
      return null;
    }
    return reply?.scene?.narration ?? null;
  }

  function applyState(nextState, { isAnswerReply = false, isSceneChange = false } = {}) {
    if (destroyed || !nextState) return;
    const prevSceneId = state?.scene?.id;
    const prevPlay = state?.play;
    state = nextState;
    if (isSceneChange || state.scene?.id !== prevSceneId || state.play !== prevPlay) {
      selectedChoiceId = null;
      numberDraft = '';
      pendingPress = null;
      grownupOpen = false;
      feedbackText = '';
      feedbackKind = '';
      clipUnavailable = false;
      audioStatus = '';
    }
    if (state.stale) {
      // Any definitive stale reply retires pendingPress so the next submission uses the new token (#4839).
      pendingPress = null;
      if (isAnswerReply) {
        feedbackText = '';
        feedbackKind = '';
      }
    } else if (isAnswerReply) {
      if (state.result === 'right') {
        feedbackText = 'Yes, that is right.';
        feedbackKind = 'right';
        pendingPress = null;
      } else if (state.result === 'not-yet') {
        selectedChoiceId = null;
        numberDraft = '';
        feedbackText = 'Not yet. Take your time and try again.';
        feedbackKind = 'not-yet';
        pendingPress = null;
      }
    }
    const line = narrationToPlayOnReply(state, { isAnswerReply });
    render();
    if (state.stale) {
      stopAudio();
      return;
    }
    if (line && (isSceneChange || isAnswerReply)) playClip(line);
  }

  async function submitAnswer(problemEl, buttonEl) {
    const scene = state?.scene;
    const q = scene?.action?.question;
    if (!q || !state.canAnswer) return;
    let answer;
    if (q.type === 'number-entry') {
      const cleaned = String(numberDraft ?? '').trim();
      if (!/^\d{1,5}$/.test(cleaned)) {
        if (problemEl) problemEl.textContent = 'Type a number using digits.';
        return;
      }
      answer = { number: Number(cleaned) };
    } else if (q.type === 'choose-one') {
      if (!selectedChoiceId) {
        if (problemEl) problemEl.textContent = 'Choose an answer first.';
        return;
      }
      answer = { option: selectedChoiceId };
    } else {
      return;
    }
    const samePending = pendingPress
      && pendingPress.sceneId === scene.id
      && pendingPress.play === state.play
      && JSON.stringify(pendingPress.answer) === JSON.stringify(answer);
    const pressValue = scene.action.press ?? null;
    if (!samePending) {
      pendingPress = {
        tryId: uuid(),
        sceneId: scene.id,
        play: state.play,
        press: pressValue,
        answer,
      };
    }
    const body = {
      tryId: pendingPress.tryId,
      sceneId: pendingPress.sceneId,
      play: pendingPress.play,
      // Always sent explicitly (null or UUID string), never omitted (#4718 / F2-S18).
      press: pendingPress.press,
      answer: pendingPress.answer,
    };
    const mySeq = ++actionSeq;
    const still = checkLive();
    const run = async () => {
      const reply = await transport.answer(state.lessonId, state.version, state.storyId, body, desiredVoiceId);
      still();
      if (destroyed || mySeq !== actionSeq) return;
      applyState(reply, { isAnswerReply: true });
    };
    if (buttonEl && problemEl) return act(buttonEl, problemEl, run);
    try {
      await run();
    } catch (err) {
      if (isSuperseded(err)) return;
      if (problemEl) problemEl.textContent = err instanceof ApiError ? explain(err) : 'Could not send that answer. Try again.';
    }
  }

  async function goNext(problemEl, buttonEl) {
    const mySeq = ++actionSeq;
    const still = checkLive();
    const run = async () => {
      const reply = await transport.next(state.lessonId, state.version, state.storyId, {
        sceneId: state.scene.id,
        play: state.play,
      }, desiredVoiceId);
      still();
      if (destroyed || mySeq !== actionSeq) return;
      applyState(reply, { isSceneChange: true });
    };
    if (buttonEl && problemEl) return act(buttonEl, problemEl, run);
    try {
      await run();
    } catch (err) {
      if (isSuperseded(err)) return;
      if (problemEl) problemEl.textContent = err instanceof ApiError ? explain(err) : 'Could not move on right now. Try again.';
    }
  }

  async function readAgain(problemEl, buttonEl) {
    const mySeq = ++actionSeq;
    const still = checkLive();
    const run = async () => {
      const reply = await transport.again(state.lessonId, state.version, state.storyId, { play: state.play }, desiredVoiceId);
      still();
      if (destroyed || mySeq !== actionSeq) return;
      applyState(reply, { isSceneChange: true });
    };
    if (buttonEl && problemEl) return act(buttonEl, problemEl, run);
    try {
      await run();
    } catch (err) {
      if (isSuperseded(err)) return;
      if (problemEl) problemEl.textContent = err instanceof ApiError ? explain(err) : 'Could not restart right now. Try again.';
    }
  }

  async function switchVoice(voiceId, problemEl) {
    const mySeq = ++actionSeq;
    desiredVoiceId = voiceId;
    prefs.voiceId = voiceId;
    clipUnavailable = false;
    audioStatus = '';
    writeStoryPrefs({ voiceId }, storage);
    const still = checkLive();
    try {
      const reply = await transport.getScene(state.lessonId, state.version, state.storyId, voiceId);
      still();
      if (destroyed || mySeq !== actionSeq) return;
      applyState(reply, { isSceneChange: false });
      playClip(reply?.scene?.narration);
    } catch (err) {
      if (isSuperseded(err)) return;
      if (destroyed || mySeq !== actionSeq) return;
      if (problemEl) problemEl.textContent = err instanceof ApiError ? explain(err) : 'Could not switch voice right now.';
    }
  }

  function handleKeydown(e) {
    if (destroyed) return;
    const tag = e?.target?.tagName?.toUpperCase?.() ?? '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const key = String(e?.key ?? '').toLowerCase();
    if (key === 'r') {
      e.preventDefault?.();
      playClip(state?.scene?.narration, { replay: true });
    } else if (key === 'm') {
      e.preventDefault?.();
      prefs.soundOn = !prefs.soundOn;
      writeStoryPrefs({ soundOn: prefs.soundOn }, storage);
      if (!prefs.soundOn) stopAudio();
      render();
    } else if (key === 'c') {
      e.preventDefault?.();
      if (canUseSound(state?.scene?.narration)) {
        prefs.captionsOn = !prefs.captionsOn;
        writeStoryPrefs({ captionsOn: prefs.captionsOn }, storage);
        syncCaptionsVisibility();
      }
    } else if (key === 'k') {
      e.preventDefault?.();
      keyboardMode = !keyboardMode;
      rootEl?.classList?.toggle('story-keyboard-mode', keyboardMode);
    }
  }

  function buildHelpPanel(scene, controlsSet) {
    const help = scene?.help;
    if (!help) return null;
    const panel = doc.createElement('div');
    panel.setAttribute('class', 'story-help');
    panel.setAttribute('id', 'story-help');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Helpful clue');

    if (help.hint?.text) {
      const p = doc.createElement('p');
      p.setAttribute('class', 'story-help-hint');
      p.textContent = help.hint.text;
      panel.append(p);
    }
    if (help.calmLine?.text) {
      const p = doc.createElement('p');
      p.setAttribute('class', 'story-help-calm');
      p.setAttribute('id', 'story-calm-line');
      p.textContent = help.calmLine.text;
      panel.append(p);
    }
    if (help.picture) {
      const p = doc.createElement('p');
      p.setAttribute('class', 'story-help-picture');
      p.textContent = help.picture;
      panel.append(p);
    }
    if (Array.isArray(help.labels) && help.labels.length > 0) {
      const ul = doc.createElement('ul');
      ul.setAttribute('class', 'story-help-labels');
      ul.setAttribute('aria-label', 'Picture labels');
      for (const lbl of help.labels) {
        const li = doc.createElement('li');
        li.textContent = lbl;
        ul.append(li);
      }
      panel.append(ul);
    }
    if (help.canMove) {
      panel.append(buildMovableTray(help, doc));
    }
    if (controlsSet.has('askGrownUp') && grownupOpen && scene.grownupTip) {
      const tip = doc.createElement('div');
      tip.setAttribute('class', 'story-grownup-tip');
      tip.setAttribute('id', 'story-grownup-tip');
      const heading = doc.createElement('strong');
      heading.textContent = 'Tip for a grown-up: ';
      const text = doc.createElement('span');
      text.textContent = scene.grownupTip;
      tip.append(heading, text);
      panel.append(tip);
    }
    return panel;
  }

  function render() {
    if (destroyed || !state) return null;
    const scene = state.scene ?? {};
    const narration = scene.narration ?? {};
    const action = scene.action ?? {};
    const controlsList = Array.isArray(scene.controls) ? scene.controls : ['hearAgain', 'goToCheck'];
    const controlsSet = new Set(controlsList);
    const problemEl = h('p', { class: 'error', id: 'story-error', role: 'alert' });
    const motionOn = currentMotionOn();
    const { options: voiceList, selected: selectedVoice } = voiceOptionsFor(voices, desiredVoiceId ?? state.voiceId ?? prefs.voiceId);
    const soundAllowed = canUseSound(narration);
    const isSilent = isSilentCheckedText(scene, narration);

    const root = doc.createElement('div');
    root.setAttribute('class', `story-player${keyboardMode ? ' story-keyboard-mode' : ''}`);
    root.setAttribute('data-story', state.storyId ?? '');
    root.setAttribute('data-scene', scene.id ?? '');
    root.setAttribute('data-play', String(state.play ?? 1));
    applyMotionState(root, motionOn);

    // Top bar: title/scene location + voice switcher + sound/captions/motion controls
    const topbar = doc.createElement('div');
    topbar.setAttribute('class', 'story-topbar');
    const headingGroup = doc.createElement('div');
    headingGroup.setAttribute('class', 'story-heading-group');
    const where = doc.createElement('p');
    where.setAttribute('class', 'story-where');
    where.setAttribute('id', 'story-where');
    where.textContent = `Scene ${(state.sceneIndex ?? 0) + 1} of ${state.sceneCount ?? 1}`;
    const title = doc.createElement('h1');
    title.setAttribute('class', 'story-title');
    title.setAttribute('id', 'story-title');
    title.textContent = state.title ?? 'Story';
    headingGroup.append(where, title);
    topbar.append(headingGroup);

    const toolbar = doc.createElement('div');
    toolbar.setAttribute('class', 'story-toolbar');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Sound and reading options');

    const voiceWrap = doc.createElement('span');
    voiceWrap.setAttribute('class', 'story-voice-wrap');
    const voiceLabel = doc.createElement('label');
    voiceLabel.setAttribute('for', 'story-voice-select');
    voiceLabel.textContent = 'Voice';
    const voiceSelect = doc.createElement('select');
    voiceSelect.setAttribute('id', 'story-voice-select');
    voiceSelect.setAttribute('class', 'story-voice-select');
    voiceSelect.setAttribute('aria-label', 'Choose story voice');
    if (voiceList.length === 0 || state.clipsPending) {
      const opt = doc.createElement('option');
      opt.setAttribute('value', '');
      opt.textContent = VOICE_OFF_TEXT;
      voiceSelect.append(opt);
      voiceSelect.disabled = true;
    } else {
      for (const v of voiceList) {
        const opt = doc.createElement('option');
        opt.setAttribute('value', v.voiceId);
        opt.textContent = v.displayName;
        if (v.voiceId === selectedVoice) opt.setAttribute('selected', '');
        voiceSelect.append(opt);
      }
      voiceSelect.addEventListener('change', () => {
        switchVoice(voiceSelect.value, problemEl);
      });
    }
    voiceWrap.append(voiceLabel, voiceSelect);
    toolbar.append(voiceWrap);

    const soundBtn = doc.createElement('button');
    soundBtn.setAttribute('type', 'button');
    soundBtn.setAttribute('id', 'story-sound-toggle');
    soundBtn.setAttribute('class', 'plain');
    soundBtn.setAttribute('aria-pressed', String(prefs.soundOn));
    soundBtn.textContent = prefs.soundOn ? 'Sound On' : 'Muted';
    soundBtn.addEventListener('click', () => {
      prefs.soundOn = !prefs.soundOn;
      writeStoryPrefs({ soundOn: prefs.soundOn }, storage);
      if (!prefs.soundOn) stopAudio();
      else { clipUnavailable = false; audioStatus = ''; }
      render();
    });
    toolbar.append(soundBtn);

    const wordsBtn = doc.createElement('button');
    wordsBtn.setAttribute('type', 'button');
    wordsBtn.setAttribute('id', 'story-words-toggle');
    wordsBtn.setAttribute('class', 'plain');
    wordsBtn.setAttribute('aria-pressed', String(captionsVisible(narration)));
    wordsBtn.disabled = !soundAllowed;
    wordsBtn.textContent = 'Words';
    wordsBtn.addEventListener('click', () => {
      if (!soundAllowed) return;
      prefs.captionsOn = !prefs.captionsOn;
      writeStoryPrefs({ captionsOn: prefs.captionsOn }, storage);
      wordsBtn.setAttribute('aria-pressed', String(captionsVisible(narration)));
      syncCaptionsVisibility();
    });
    toolbar.append(wordsBtn);

    const motionBtn = doc.createElement('button');
    motionBtn.setAttribute('type', 'button');
    motionBtn.setAttribute('id', 'story-motion-toggle');
    motionBtn.setAttribute('class', 'plain');
    motionBtn.setAttribute('aria-pressed', String(motionOn));
    motionBtn.textContent = motionOn ? 'Motion On' : 'Motion Off';
    motionBtn.addEventListener('click', () => {
      prefs.motionPref = !prefs.motionPref;
      writeStoryPrefs({ motionPref: prefs.motionPref }, storage);
      const nextOn = currentMotionOn();
      applyMotionState(root, nextOn);
      motionBtn.setAttribute('aria-pressed', String(nextOn));
      motionBtn.textContent = nextOn ? 'Motion On' : 'Motion Off';
    });
    toolbar.append(motionBtn);
    topbar.append(toolbar);
    root.append(topbar);

    const audioNote = doc.createElement('p');
    audioNote.setAttribute('id', 'story-audio-status');
    audioNote.setAttribute('class', 'story-audio-status');
    audioNote.setAttribute('role', 'status');
    const initialAudioText = formatAudioStatus();
    audioNote.textContent = initialAudioText;
    audioNote.hidden = initialAudioText === '';
    root.append(audioNote);

    // Stage picture + ambient layer
    root.append(buildStageVisual(state, motionOn, doc));

    // Scene dots (location only)
    const dots = doc.createElement('div');
    dots.setAttribute('class', 'story-dots');
    dots.setAttribute('id', 'story-dots');
    dots.setAttribute('aria-label', 'Story scenes');
    const total = Number.isInteger(state.sceneCount) && state.sceneCount > 0 ? state.sceneCount : 1;
    const idx = Number.isInteger(state.sceneIndex) ? state.sceneIndex : 0;
    for (let i = 0; i < total; i += 1) {
      const dot = doc.createElement('span');
      dot.setAttribute('class', `story-dot${i === idx ? ' is-current' : i < idx ? ' is-visited' : ''}`);
      dot.setAttribute('aria-label', `Scene ${i + 1}${i === idx ? ' (now)' : ''}`);
      dots.append(dot);
    }
    root.append(dots);

    // Narration caption box
    const caption = doc.createElement('div');
    caption.setAttribute('class', 'story-caption');
    caption.setAttribute('aria-label', 'Story words');
    if (narration.speaker) {
      const speaker = doc.createElement('p');
      speaker.setAttribute('class', 'story-speaker');
      speaker.textContent = narration.speaker;
      caption.append(speaker);
    }
    const captionText = doc.createElement('p');
    captionText.setAttribute('class', 'story-caption-text');
    captionText.setAttribute('id', 'story-caption-text');
    captionText.textContent = narration.text ?? '';
    captionText.hidden = !captionsVisible(narration);
    caption.append(captionText);
    root.append(caption);

    // Action area
    const actionBox = doc.createElement('section');
    actionBox.setAttribute('class', 'story-action');
    actionBox.setAttribute('id', 'story-action');
    actionBox.setAttribute('aria-label', 'Your turn');

    if (action.kind === 'question') {
      const q = action.question ?? {};
      const prompt = doc.createElement('h2');
      prompt.setAttribute('class', 'story-prompt');
      prompt.setAttribute('id', 'story-prompt');
      prompt.textContent = q.prompt ?? '';
      actionBox.append(prompt);
      if (q.figure) {
        const fig = figureOf(q.figure);
        if (fig) actionBox.append(fig);
      }

      const solved = Boolean(action.solved);
      if (q.type === 'choose-one') {
        const built = buildChoiceButtons(q, state.theme, {
          selectedId: selectedChoiceId,
          disabled: solved || !state.canAnswer,
          doc,
          onSelect: (id) => {
            selectedChoiceId = id;
            if (problemEl) problemEl.textContent = '';
          },
        });
        actionBox.append(built.group);
      } else if (q.type === 'number-entry') {
        const row = doc.createElement('div');
        row.setAttribute('class', 'story-number-row');
        const input = doc.createElement('input');
        input.setAttribute('type', 'text');
        input.setAttribute('id', 'story-number-input');
        input.setAttribute('class', 'story-number-input');
        input.setAttribute('inputmode', 'numeric');
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('maxlength', String(q.data?.maxDigits ?? 5));
        input.setAttribute('aria-label', 'Your answer');
        input.value = numberDraft;
        input.disabled = solved || !state.canAnswer;
        input.addEventListener('input', () => {
          numberDraft = input.value;
          if (problemEl) problemEl.textContent = '';
        });
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !solved && state.canAnswer) {
            e.preventDefault?.();
            submitAnswer(problemEl, checkBtn);
          }
        });
        row.append(input);
        if (q.data?.unit) {
          const unit = doc.createElement('span');
          unit.textContent = q.data.unit;
          row.append(unit);
        }
        actionBox.append(row);
      }

      const checkBtn = doc.createElement('button');
      checkBtn.setAttribute('type', 'button');
      checkBtn.setAttribute('id', 'story-check');
      checkBtn.textContent = 'Check';
      if (!solved) {
        if (!state.canAnswer) {
          checkBtn.disabled = true;
          const note = doc.createElement('p');
          note.setAttribute('class', 'muted');
          note.textContent = 'Answers cannot be checked right now. You can read along.';
          actionBox.append(note);
        }
        checkBtn.addEventListener('click', () => { submitAnswer(problemEl, checkBtn); });
        actionBox.append(checkBtn);
      } else {
        const nextBtn = doc.createElement('button');
        nextBtn.setAttribute('type', 'button');
        nextBtn.setAttribute('id', 'story-next');
        nextBtn.textContent = state.done ? 'Read again' : (idx === total - 1 ? 'Finish' : 'Next');
        nextBtn.addEventListener('click', () => {
          if (state.done) readAgain(problemEl, nextBtn);
          else goNext(problemEl, nextBtn);
        });
        actionBox.append(nextBtn);
      }

      if (feedbackText || solved) {
        const fb = doc.createElement('p');
        fb.setAttribute('class', 'story-feedback');
        fb.setAttribute('id', 'story-feedback');
        fb.setAttribute('role', 'status');
        const kind = solved ? 'right' : feedbackKind;
        if (fb.dataset) fb.dataset.kind = kind;
        fb.textContent = feedbackText || (solved ? 'Yes, that is right.' : '');
        actionBox.append(fb);
      }

      const helpPanel = buildHelpPanel(scene, controlsSet);
      if (helpPanel) actionBox.append(helpPanel);
    } else if (state.done) {
      const doneBtn = doc.createElement('button');
      doneBtn.setAttribute('type', 'button');
      doneBtn.setAttribute('id', 'story-again');
      doneBtn.textContent = 'Read again';
      doneBtn.addEventListener('click', () => { readAgain(problemEl, doneBtn); });
      actionBox.append(doneBtn);
    } else {
      const nextBtn = doc.createElement('button');
      nextBtn.setAttribute('type', 'button');
      nextBtn.setAttribute('id', 'story-next');
      nextBtn.textContent = action.label || (idx === total - 1 ? 'Finish' : 'Next');
      nextBtn.addEventListener('click', () => { goNext(problemEl, nextBtn); });
      actionBox.append(nextBtn);
    }
    root.append(actionBox);

    // Footer controls: Hear it again & Go to the check ALWAYS open; Take a break & Ask a grown-up from miss 3.
    const footer = doc.createElement('div');
    footer.setAttribute('class', 'story-footer-controls');
    footer.setAttribute('role', 'group');
    footer.setAttribute('aria-label', 'Story controls');

    const hearBtn = doc.createElement('button');
    hearBtn.setAttribute('type', 'button');
    hearBtn.setAttribute('id', 'story-hear-again');
    hearBtn.setAttribute('class', 'plain');
    hearBtn.disabled = isSilent;
    hearBtn.textContent = 'Hear it again';
    hearBtn.addEventListener('click', () => { playClip(state?.scene?.narration, { replay: true }); });
    footer.append(hearBtn);

    const pauseBtn = doc.createElement('button');
    pauseBtn.setAttribute('type', 'button');
    pauseBtn.setAttribute('id', 'story-pause-resume');
    pauseBtn.setAttribute('class', 'plain');
    pauseBtn.setAttribute('aria-pressed', String(isPaused));
    pauseBtn.disabled = !activeBlobUrl || !soundAllowed;
    pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
    pauseBtn.addEventListener('click', () => { togglePauseResume(); });
    footer.append(pauseBtn);

    const checkExitBtn = doc.createElement('button');
    checkExitBtn.setAttribute('type', 'button');
    checkExitBtn.setAttribute('id', 'story-go-check');
    checkExitBtn.setAttribute('class', 'plain');
    checkExitBtn.textContent = 'Go to the check';
    checkExitBtn.addEventListener('click', () => {
      destroy();
      onGoToCheck();
    });
    footer.append(checkExitBtn);

    if (controlsSet.has('takeBreak')) {
      const breakBtn = doc.createElement('button');
      breakBtn.setAttribute('type', 'button');
      breakBtn.setAttribute('id', 'story-take-break');
      breakBtn.setAttribute('class', 'plain');
      breakBtn.textContent = 'Take a break';
      breakBtn.addEventListener('click', () => {
        destroy();
        onExit();
      });
      footer.append(breakBtn);
    }

    if (controlsSet.has('askGrownUp')) {
      const grownupBtn = doc.createElement('button');
      grownupBtn.setAttribute('type', 'button');
      grownupBtn.setAttribute('id', 'story-ask-grownup');
      grownupBtn.setAttribute('class', 'plain');
      grownupBtn.setAttribute('aria-expanded', String(grownupOpen));
      grownupBtn.textContent = 'Ask a grown-up';
      grownupBtn.addEventListener('click', () => {
        grownupOpen = !grownupOpen;
        render();
      });
      footer.append(grownupBtn);
    }

    const backBtn = doc.createElement('button');
    backBtn.setAttribute('type', 'button');
    backBtn.setAttribute('id', 'story-back');
    backBtn.setAttribute('class', 'plain');
    backBtn.textContent = 'Back to lessons';
    backBtn.addEventListener('click', () => {
      destroy();
      onExit();
    });
    footer.append(backBtn);
    root.append(footer);
    root.append(problemEl);

    const kbHint = doc.createElement('p');
    kbHint.setAttribute('class', 'story-keyboard-hint');
    kbHint.textContent = 'Shortcuts: R replay · M sound · C words · K keyboard highlight';
    root.append(kbHint);

    rootEl = root;
    syncAudioNote();
    mount(root);
    return root;
  }

  const handlePageHide = () => { destroy(); };
  const unregisterScreen = usesHostShow ? onScreenReplace(destroy, screenToken) : null;

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    actionSeq += 1;
    unregisterScreen?.();
    stopAudio({ revoke: true });
    audioEl = null;
    try { win?.removeEventListener?.('keydown', handleKeydown); } catch { /* ignore */ }
    try { win?.removeEventListener?.('pagehide', handlePageHide); } catch { /* ignore */ }
    if (rootEl) {
      rootEl.replaceChildren?.();
      rootEl.hidden = true;
      rootEl = null;
    }
  }

  try { win?.addEventListener?.('keydown', handleKeydown); } catch { /* ignore */ }
  try { win?.addEventListener?.('pagehide', handlePageHide); } catch { /* ignore */ }
  render();
  const initialAudio = !state?.stale ? playClip(state?.scene?.narration) : Promise.resolve(false);

  return {
    getState: () => state,
    setVoices: (nextVoices) => { voices = Array.isArray(nextVoices) ? nextVoices : []; if (!destroyed) render(); },
    render,
    destroy,
    readyAudio: () => initialAudio,
    replay: () => playClip(state?.scene?.narration, { replay: true }),
    togglePauseResume,
    submitAnswer: () => submitAnswer(rootEl?.querySelector?.('#story-error') ?? null, rootEl?.querySelector?.('#story-check') ?? null),
    goNext: () => goNext(rootEl?.querySelector?.('#story-error') ?? null, rootEl?.querySelector?.('#story-next') ?? null),
    readAgain: () => readAgain(rootEl?.querySelector?.('#story-error') ?? null, rootEl?.querySelector?.('#story-again') ?? null),
    switchVoice: (voiceId) => switchVoice(voiceId, rootEl?.querySelector?.('#story-error') ?? null),
  };
}

/** Fetch a lesson's Format 2 stories list; returns null on 404 (server without Format 2) or empty. */
export async function fetchLessonStories(lessonId, version) {
  try {
    const data = await api('GET', `/api/student/stories/${enc(lessonId)}/${version}`);
    return Array.isArray(data?.stories) && data.stories.length > 0 ? data : null;
  } catch (err) {
    if (isSuperseded(err)) throw err;
    if (err instanceof ApiError && err.status === 404) return null;
    return null;
  }
}

/**
 * Route "Go to the check" directly to this lesson version's REAL worksheet screen with a reachable
 * waiting view, live error alert, Retry, Back, and late-reply cancellation on both home and direct
 * dispatch entry paths (#4928 Item 5 / Ace #4921). Leaving the story spends zero attempts.
 */
export async function openLessonCheckScreen(ref, render, options = {}) {
  const openWorksheet = options.openWorksheet ?? worksheetScreen;
  const still = (options.checkpoint ?? checkpoint)();
  const screenToken = {};
  let active = true;
  const cancel = () => { active = false; };
  const unregister = onScreenReplace(cancel, screenToken);
  const errorEl = h('p', { class: 'error', id: 'story-check-error', role: 'alert' });
  const statusEl = h('p', { class: 'muted', id: 'story-check-status', role: 'status' }, 'Opening worksheet…');
  const retryBtn = h('button', {
    type: 'button',
    id: 'story-check-retry',
    onclick: () => {
      cancel();
      unregister();
      supersede();
      return openLessonCheckScreen(ref, render, options);
    },
  }, 'Try again');
  retryBtn.hidden = true;
  const backBtn = h('button', {
    type: 'button',
    class: 'plain',
    id: 'story-check-back',
    onclick: () => {
      cancel();
      unregister();
      supersede();
      return render();
    },
  }, 'Back to lessons');
  showOwned(screenToken, h('section', {
    class: 'story-check-screen',
    id: 'story-check-screen',
    'data-lesson': ref?.lessonId ?? '',
    'data-version': String(ref?.version ?? ''),
  },
    h('div', { class: 'row spread' },
      h('h1', { id: 'story-check-title' }, ref?.title ?? 'Worksheet and check'),
      backBtn),
    statusEl,
    errorEl,
    retryBtn));
  if (!ref?.lessonId || !Number.isInteger(ref?.version) || ref.version < 1) {
    unregister();
    statusEl.textContent = 'This lesson’s worksheet is not open right now. Leaving the story does not count as a try or mastery.';
    return;
  }
  try {
    await openWorksheet(render, { lessonId: ref.lessonId, version: ref.version, title: ref.title });
    if (!active) return;
    still();
    unregister();
  } catch (err) {
    if (!active || isSuperseded(err)) return;
    unregister();
    statusEl.textContent = 'Could not open this lesson’s worksheet right now. Leaving the story does not count as a try or mastery.';
    errorEl.textContent = err instanceof ApiError ? explain(err) : 'Cannot reach the server. Check your connection and try again.';
    retryBtn.hidden = false;
  }
}

/** Open the student's story list for a Format 2 lesson, or launch straight into a chosen story. */
export async function openStoryLesson(sheet, render, options = {}) {
  const still = checkpoint();
  const listData = options.listData ?? await api('GET', `/api/student/stories/${enc(sheet.lessonId)}/${sheet.version}`);
  still();
  const stories = Array.isArray(listData?.stories) ? listData.stories : [];
  if (stories.length === 0) return render();
  const errorEl = h('p', { class: 'error', id: 'story-list-error', role: 'alert' });
  const goToCheck = options.onGoToCheck ?? (() => openLessonCheckScreen(sheet, render, options));
  const startStory = async (story, btn) => act(btn, errorEl, async () => {
    const sCheck = checkpoint();
    const prefs = readStoryPrefs();
    const qs = prefs.voiceId ? `?voice=${enc(prefs.voiceId)}` : '';
    const scenePayload = await api('GET', `/api/student/stories/${enc(sheet.lessonId)}/${sheet.version}/${enc(story.storyId)}/scene${qs}`);
    sCheck();
    createStoryPlayer(scenePayload, {
      voices: story.voices ?? [],
      onExit: () => render(),
      onGoToCheck: goToCheck,
    });
  });

  show(h('div', { class: 'story-list' },
    h('div', { class: 'row spread' },
      h('h1', { id: 'story-list-title' }, sheet.title ?? 'Stories'),
      h('button', { class: 'plain', id: 'story-list-back', onclick: () => render() }, 'Back')),
    h('p', { class: 'muted' }, 'Stories help you learn the idea before practice or the check. You can always come back or go straight to the check.'),
    h('div', { class: 'story-list-items' }, stories.map((story) => h('article', { class: 'story-list-item', 'data-story': story.storyId },
      h('div', {},
        h('h3', {}, story.title),
        h('p', { class: 'muted' }, story.done ? 'Finished — ready to read again' : `Scene ${(story.sceneIndex ?? 0) + 1} of ${story.sceneCount}`)),
      h('button', {
        type: 'button',
        class: 'story-open',
        'data-story': story.storyId,
        onclick: (e) => startStory(story, e.currentTarget),
      }, story.done ? 'Read again' : (story.sceneIndex > 0 ? 'Continue' : 'Start'))))),
    errorEl));
}

/** Direct dispatch hook used by lesson-session.js when payload.kind === 'story'. */
export function runStoryPlayer(payload, render, options = {}) {
  return createStoryPlayer(payload, {
    ...options,
    onExit: options.onExit ?? (() => render()),
    onGoToCheck: options.onGoToCheck ?? (() => openLessonCheckScreen({
      lessonId: payload?.lessonId,
      version: payload?.version,
      packId: payload?.packId,
      title: payload?.title,
    }, render, options)),
  });
}
