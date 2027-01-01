// The picture sheets of a Format 2 story scene: the map, the glossary card, the graph, the covered
// picture. Drawn by the child's story page and by the parent's preview from the same payload
// fields, so the owner previews what a child sees.
//
// What this module keeps:
//   * A sheet is rebuilt from the scene payload every time it is drawn. Nothing is carried from one
//     scene to the next.
//   * Every picture address is built by scenePictureUrl, from a pinned pack and a safe key. Every
//     word reaches the page as text, never as markup.
//   * One equivalent per picture at every moment: the picture's alt while its words are hidden, the
//     paragraph while they are shown. A picture that fails to load is removed and its words shown.
//   * Sheets keep their size while help arrives: the room for a helper icon, for a marker beside a
//     line and for the tab on a picture is there from the start.
//   * Markers and empty places are pictures of what the tray already says, so they are hidden from
//     assistive technology and never take the focus. The tray stays the one set of controls.
//   * Marks are drawn all together or not at all. A set that does not fit the sheets on screen
//     draws nothing, because a partial set of empty places would single some sheets out.
//   * Every sheet has a name for a reader that speaks: its heading, or a plain name of its own
//     that says nothing of what the picture shows.
//   * Nothing here sends a request, and nothing here moves the page when a piece moves. The child
//     asks to see the sheet, and asks to come back.
import { scenePictureUrl } from './story-ambient.js';

/** Draft wording: each is new and waits for the owner's approval. */
export const SHOW_WORDS_TEXT = 'Show the words for this picture';
export const VISIT_TEXT = 'Look at the sheets';
export const RETURN_TEXT = 'Back to the pieces';
// Draft signs on a chip, for the owner to decide. Neither is a letter or a digit, so neither can be
// read as the start of a word on the sheet or as a count: a lone note, and the pointer.
export const NOTE_MARK_TEXT = '\u2261';
export const POINTER_MARK_TEXT = '\u25C6';
// Draft names, spoken and never drawn: what a sheet with no heading is called when the focus is on
// it. They say what kind of sheet it is and nothing of what is on it, so a covered picture's
// caption stays withheld.
export const PICTURE_SHEET_NAME = 'Picture sheet';
export const WORDS_SHEET_NAME = 'Word sheet';
/** How a view with a failed picture is named in evidence. Written on the block, never shown. */
export const FALLBACK_NOTE = 'fallback, movement not proved';

export const SHEETS_SWITCH_PX = 688;
export const ICON_SIDE_PX = 40;
export const MARK_SIDE_PX = 24;

const SHEET_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
const ANCHOR_NAME = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MOST_SHEETS = 3;
const MOST_LINES = 6;
const MOST_ICONS = 3;
const MOST_MARKS = 8;
const MOST_SIDE = 4096;
const MOST_PLACES = 4;

const words = (value, least, most) => (typeof value === 'string' && value.length >= least && value.length <= most ? value : null);
const side = (value) => Number.isInteger(value) && value >= 1 && value <= MOST_SIDE;
const fraction = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;

/** A picture the page may draw: its size, and its address or null when none can be built. */
function pictureOf(picture, scenePictures) {
  if (!picture || typeof picture !== 'object' || !side(picture.width) || !side(picture.height)) return null;
  return { url: scenePictureUrl(picture, scenePictures), width: picture.width, height: picture.height };
}

/**
 * The sheets of one art, as the page draws them. The server has already filtered them; the page
 * reads them again because the same player is fed by other sources too (a preview, a saved copy).
 */
export function readSheets(art, scenePictures = null) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(art?.sheets) ? art.sheets : []) {
    if (out.length === MOST_SHEETS) break;
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !SHEET_ID.test(raw.id) || seen.has(raw.id)) continue;
    const equivalent = words(raw.equivalent, 5, 600);
    const picture = equivalent ? pictureOf(raw.picture, scenePictures) : null;
    const given = Array.isArray(raw.lines) ? raw.lines.slice(0, MOST_LINES) : [];
    const lines = given.length > 0 && given.every((line) => words(line, 1, 120)) ? given : null;
    if (!picture && !lines) continue;
    seen.add(raw.id);
    const covered = Boolean(picture) && raw.covered === true;
    out.push({
      id: raw.id,
      heading: words(raw.heading, 1, 24),
      picture,
      equivalent: picture ? equivalent : null,
      lines,
      caption: picture && !Object.hasOwn(raw, 'covered') ? words(raw.caption, 1, 120) : null,
      covered,
    });
  }
  return out;
}

/** The helper icons of a help art, each on a sheet that is on screen. Any that does not fit drops them all. */
export function readIcons(helpArt, sheets, scenePictures = null) {
  const given = Array.isArray(helpArt?.icons) ? helpArt.icons : [];
  if (given.length === 0 || given.length > MOST_ICONS) return [];
  const onScreen = new Set(sheets.map((sheet) => sheet.id));
  const seen = new Set();
  const out = [];
  for (const raw of given) {
    const equivalent = words(raw?.equivalent, 5, 600);
    const picture = pictureOf(raw?.picture, scenePictures);
    if (!equivalent || !picture?.url || !onScreen.has(raw.sheet) || seen.has(raw.sheet)) return [];
    seen.add(raw.sheet);
    out.push({ sheet: raw.sheet, url: picture.url, equivalent });
  }
  return out;
}

function anchorOf(target) {
  if (typeof target.name !== 'string' || !ANCHOR_NAME.test(target.name) || !fraction(target.x) || !fraction(target.y)) return null;
  if (!Number.isInteger(target.slots) || target.slots < 1 || target.slots > MOST_PLACES) return null;
  if (target.slots === 1) return { name: target.name, x: target.x, y: target.y, slots: 1, stepX: 0 };
  if (!fraction(target.stepX) || target.stepX <= 0) return null;
  return { name: target.name, x: target.x, y: target.y, slots: target.slots, stepX: target.stepX };
}

/**
 * Where each spot of the tray is shown on the sheets, in the tray's spot order; or null when the
 * marks do not fit. They fit only when every spot has exactly one mark, each mark names a sheet on
 * screen and a place that sheet has, no two marks share a place, no spot holds more pieces than its
 * place shows, and no picture is marked both as a whole and at points on it: a piece on the whole
 * picture and a piece on one part of it would say two different things about the same artwork.
 */
export function planMarks(sheets, marks, model) {
  const spots = Array.isArray(model?.spots) ? model.spots : [];
  if (!Array.isArray(marks) || marks.length === 0 || marks.length > MOST_MARKS || spots.length !== marks.length) return null;
  const sheetOf = new Map(sheets.map((sheet) => [sheet.id, sheet]));
  const spotOf = new Map(spots.map((spot) => [spot.id, spot]));
  if (spotOf.size !== spots.length) return null;
  const bySpot = new Map();
  const taken = new Set();
  for (const mark of marks) {
    const spot = spotOf.get(mark?.spot);
    const sheet = sheetOf.get(mark?.sheet);
    const target = mark?.target;
    if (!spot || !sheet || !target || typeof target !== 'object' || bySpot.has(spot.id)) return null;
    const entry = { spot, sheet: sheet.id, on: target.on, holds: 1 };
    let place = target.on;
    if (target.on === 'heading') {
      if (!sheet.heading) return null;
    } else if (target.on === 'line') {
      if (!sheet.lines || !Number.isInteger(target.index) || target.index < 0 || target.index >= sheet.lines.length) return null;
      entry.index = target.index;
      place = `line ${target.index}`;
    } else if (target.on === 'picture') {
      if (!sheet.picture) return null;
    } else if (target.on === 'caption') {
      if (!sheet.picture || !sheet.caption) return null;
    } else if (target.on === 'anchor') {
      const anchor = sheet.picture ? anchorOf(target) : null;
      if (!anchor) return null;
      entry.anchor = anchor;
      entry.holds = anchor.slots;
      place = `anchor ${anchor.name}`;
    } else {
      return null;
    }
    if (!Number.isInteger(spot.capacity) || spot.capacity < 1 || spot.capacity > entry.holds) return null;
    if (taken.has(`${sheet.id} ${place}`)) return null;
    taken.add(`${sheet.id} ${place}`);
    bySpot.set(spot.id, entry);
  }
  const plan = spots.map((spot) => bySpot.get(spot.id));
  const whole = new Set(plan.filter((entry) => entry.on === 'picture').map((entry) => entry.sheet));
  if (plan.some((entry) => entry.on === 'anchor' && whole.has(entry.sheet))) return null;
  return plan;
}

/**
 * The spoken name of each sheet that has no heading, by sheet id. A sheet with a heading is named
 * by it and is not in the map. Two unnamed sheets of one kind also say where they stand among the
 * sheets on screen, so no two share a name.
 */
export function sheetNames(sheets) {
  const plain = sheets.map((sheet) => (sheet.heading ? null : sheet.picture ? PICTURE_SHEET_NAME : WORDS_SHEET_NAME));
  const names = new Map();
  sheets.forEach((sheet, index) => {
    const name = plain[index];
    if (!name) return;
    const shared = plain.filter((one) => one === name).length > 1;
    names.set(sheet.id, shared ? `${name}, ${index + 1} of ${sheets.length}` : name);
  });
  return names;
}

/** Which sheets a scene shows: the help art's own while help shows them, otherwise the scene's. */
export function sheetsOnScreen(art, helpArt, scenePictures = null) {
  const own = readSheets(helpArt, scenePictures);
  return own.length > 0 ? own : readSheets(art, scenePictures);
}

function el(doc, tag, attrs = {}, text = null) {
  const node = doc.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  if (text !== null) node.textContent = text;
  return node;
}

/** One place for a piece: an empty outline until a piece is shown in it. */
function markPlace(doc, spotId, place) {
  return el(doc, 'span', { class: 'story-mark is-empty', 'aria-hidden': 'true', 'data-mark-spot': spotId, 'data-mark-place': place });
}

/**
 * What a piece looks like in a place: a note and the pointer are labelled chips, a counter is a
 * plain round one. The pointer and a counter are both of kind `piece`; the pointer is the piece
 * whose id is `pointer` (or starts `pointer-`), as the lesson's own pieces name it.
 */
export function pieceLook(piece) {
  if (piece?.kind === 'note') return 'note';
  return typeof piece?.id === 'string' && /^pointer(?:-|$)/.test(piece.id) ? 'pointer' : 'counter';
}

/**
 * The label each piece's chip carries, by piece id. Two to nine notes are numbered in the tray's
 * order so they can be told apart; a lone note and the pointer carry a plain sign. None is a
 * letter or a word of the lesson. A counter has no label.
 */
export function pieceLabels(pieces) {
  const list = Array.isArray(pieces) ? pieces : [];
  const notes = list.filter((piece) => pieceLook(piece) === 'note');
  const numbered = notes.length > 1 && notes.length < 10;
  const labels = new Map();
  for (const piece of list) {
    const look = pieceLook(piece);
    if (look === 'note') labels.set(piece.id, numbered ? String(notes.indexOf(piece) + 1) : NOTE_MARK_TEXT);
    else if (look === 'pointer') labels.set(piece.id, POINTER_MARK_TEXT);
  }
  return labels;
}

function showPiece(node, piece, label) {
  const filled = Boolean(piece);
  node.setAttribute('class', `story-mark ${filled ? `is-filled is-${pieceLook(piece)}` : 'is-empty'}`);
  if (filled) node.setAttribute('data-piece-id', piece.id);
  else node.removeAttribute('data-piece-id');
  node.textContent = filled && label ? label : '';
}

/**
 * Draw a scene's sheets. Returns null when there is none to draw.
 *
 *   art, helpArt     the scene's own art and, while help shows, the help's art
 *   marks, model     the help's marks and the tray's model (deriveMovableModel), from the third miss
 *   scenePictures    the lesson's pack pin, { packId, version }
 *   idBase           start of every id, so two blocks on one page never share one
 *   shown            a Set of sheet ids whose words are showing; kept by the caller for one scene
 *
 * The result holds `block` (the element), `usable` (the marks are drawn), `sync(state)` (show the
 * tray's state on the sheets) and `visitButton(tray)` (the button that goes to the sheets and back).
 */
export function buildSheetsBlock({ art = null, helpArt = null, marks = null, model = null, scenePictures = null, doc = globalThis.document, idBase = 'sheet', shown = new Set() } = {}) {
  const sheets = sheetsOnScreen(art, helpArt, scenePictures);
  if (sheets.length === 0) return null;
  const icons = readIcons(helpArt, sheets, scenePictures);
  const plan = planMarks(sheets, marks, model);
  const usable = Boolean(plan);

  const block = el(doc, 'div', { class: 'story-sheets', id: `${idBase}s`, 'data-count': sheets.length, 'data-marks': usable ? 'shown' : 'none' });
  const grid = el(doc, 'div', { class: 'story-sheets-grid', 'data-count': sheets.length });
  block.append(grid);

  const failed = new Set();
  const noteFallback = () => {
    if (usable && failed.size > 0) block.setAttribute('data-movement', FALLBACK_NOTE);
  };
  const iconNodes = [];
  const dropIcons = () => {
    for (const node of iconNodes.splice(0)) node.remove?.();
    block.setAttribute('data-icons', 'none');
  };
  /** spot id -> the places of that spot, in filling order. */
  const places = new Map();
  const articles = new Map();
  const names = sheetNames(sheets);

  for (const sheet of sheets) {
    const base = `${idBase}-${sheet.id}`;
    // The sheet is the card and the room above it, where the tab of a whole-picture place stands.
    const article = el(doc, 'article', { class: 'story-sheet', 'data-sheet': sheet.id });
    if (names.has(sheet.id)) article.setAttribute('aria-label', names.get(sheet.id));
    const card = el(doc, 'div', { class: 'story-sheet-card' });
    articles.set(sheet.id, { article, card });
    const mine = (plan ?? []).filter((entry) => entry.sheet === sheet.id);
    const icon = icons.find((one) => one.sheet === sheet.id) ?? null;

    const onPicture = mine.find((entry) => entry.on === 'picture');
    if (onPicture) {
      const tab = el(doc, 'span', { class: 'story-mark-tab', 'aria-hidden': 'true' });
      const node = markPlace(doc, onPicture.spot.id, 0);
      places.set(onPicture.spot.id, [node]);
      tab.append(node);
      article.append(tab);
    }
    article.append(card);

    if (sheet.heading || icon) {
      // The heading's row always has room for a marker and for a helper icon, filled or not, so
      // the sheet is the same size before help and with it.
      const head = el(doc, 'div', { class: 'story-sheet-head' });
      if (sheet.heading) {
        head.append(el(doc, 'h3', { class: 'story-sheet-heading', id: `${base}-h` }, sheet.heading));
        article.setAttribute('aria-labelledby', `${base}-h`);
      }
      const markSlot = el(doc, 'span', { class: 'story-sheet-slot is-mark' });
      const onHeading = mine.find((entry) => entry.on === 'heading');
      if (onHeading) {
        const node = markPlace(doc, onHeading.spot.id, 0);
        places.set(onHeading.spot.id, [node]);
        markSlot.append(node);
      }
      const iconSlot = el(doc, 'span', { class: 'story-sheet-slot is-icon' });
      if (icon) {
        const img = el(doc, 'img', { class: 'story-sheet-icon', src: icon.url, width: ICON_SIDE_PX, height: ICON_SIDE_PX, alt: icon.equivalent });
        // One icon that cannot be drawn takes the others with it: every sheet is treated alike.
        img.addEventListener('error', dropIcons);
        iconNodes.push(img);
        iconSlot.append(img);
      }
      head.append(markSlot, iconSlot);
      card.append(head);
    }

    let frame = null;
    let img = null;
    let button = null;
    let wordsEl = null;
    if (sheet.picture) {
      frame = el(doc, 'div', { class: 'story-sheet-picture' });
      if (sheet.picture.url) {
        img = el(doc, 'img', { src: sheet.picture.url, width: sheet.picture.width, height: sheet.picture.height, alt: sheet.equivalent });
        frame.append(img);
      }
      for (const entry of mine.filter((one) => one.on === 'anchor')) {
        const nodes = [];
        for (let place = 0; place < entry.spot.capacity; place += 1) {
          const node = markPlace(doc, entry.spot.id, place);
          // Kept apart from the class, which is rewritten each time the tray's state is drawn.
          node.setAttribute('data-mark-at', 'picture');
          // The anchor's point is the middle of the first place; later places run sideways.
          if (node.style) {
            node.style.left = `${((entry.anchor.x + place * entry.anchor.stepX) * 100).toFixed(4)}%`;
            node.style.top = `${(entry.anchor.y * 100).toFixed(4)}%`;
          }
          nodes.push(node);
          frame.append(node);
        }
        places.set(entry.spot.id, nodes);
      }
      card.append(frame);

      if (sheet.covered) {
        card.append(el(doc, 'div', { class: 'story-sheet-cover', 'aria-hidden': 'true' }));
      } else if (sheet.caption) {
        const caption = el(doc, 'p', { class: 'story-sheet-caption' }, sheet.caption);
        const onCaption = mine.find((entry) => entry.on === 'caption');
        if (onCaption) {
          const node = markPlace(doc, onCaption.spot.id, 0);
          places.set(onCaption.spot.id, [node]);
          caption.prepend(node);
        }
        card.append(caption);
      }

      button = el(doc, 'button', { type: 'button', class: 'plain story-sheet-words-btn', id: `${base}-b`, 'aria-expanded': 'false', 'aria-controls': `${base}-words` }, SHOW_WORDS_TEXT);
      // Two such buttons on one screen are told apart by their sheet's heading.
      if (sheet.heading) button.setAttribute('aria-labelledby', `${base}-b ${base}-h`);
      wordsEl = el(doc, 'p', { class: 'story-sheet-words', id: `${base}-words` }, sheet.equivalent);
      wordsEl.hidden = true;
      card.append(button, wordsEl);
    }

    if (sheet.lines) {
      sheet.lines.forEach((line, index) => {
        const p = el(doc, 'p', { class: 'story-sheet-line' }, line);
        const onLine = mine.find((entry) => entry.on === 'line' && entry.index === index);
        if (onLine) {
          const node = markPlace(doc, onLine.spot.id, 0);
          places.set(onLine.spot.id, [node]);
          p.prepend(node);
        }
        card.append(p);
      });
    }

    if (sheet.picture) {
      const setWords = (on) => {
        wordsEl.hidden = !on;
        button.setAttribute('aria-expanded', String(on));
        if (img) img.setAttribute('alt', on ? '' : sheet.equivalent);
        if (on) shown.add(sheet.id);
        else shown.delete(sheet.id);
      };
      // The picture cannot be drawn: its words stand in for it, and there is nothing to switch back to.
      const fail = () => {
        if (failed.has(sheet.id)) return;
        failed.add(sheet.id);
        img?.remove?.();
        img = null;
        frame.hidden = true;
        wordsEl.hidden = false;
        button.hidden = true;
        button.setAttribute('aria-expanded', 'true');
        article.setAttribute('data-picture', 'failed');
        // An anchor has nowhere to go without its picture: each anchored spot gets a row of its own.
        const anchored = mine.filter((entry) => entry.on === 'anchor');
        if (anchored.length > 0) {
          const rows = el(doc, 'ul', { class: 'story-mark-rows', 'aria-hidden': 'true' });
          for (const entry of anchored) {
            const row = el(doc, 'li', { class: 'story-mark-row', 'data-mark-spot': entry.spot.id });
            for (const node of places.get(entry.spot.id) ?? []) {
              node.removeAttribute('data-mark-at');
              if (node.style) { node.style.left = ''; node.style.top = ''; }
              row.append(node);
            }
            row.append(el(doc, 'span', { class: 'story-mark-row-label' }, entry.spot.label));
            rows.append(row);
          }
          card.append(rows);
        }
        noteFallback();
      };
      button.addEventListener('click', () => { if (!failed.has(sheet.id)) setWords(wordsEl.hidden); });
      if (img) img.addEventListener('error', fail);
      else fail();
      if (img && shown.has(sheet.id)) setWords(true);
    }
    grid.append(article);
  }

  // A lone sheet is never drawn wider than twice its picture.
  if (sheets.length === 1 && sheets[0].picture && grid.style) grid.style.maxWidth = `${sheets[0].picture.width * 2 + 4}px`;

  const labels = pieceLabels(model?.pieces);

  /** The pieces in one spot, in the tray's order, as that state (or a step of its history) has them. */
  const holdersOf = (state, spotId) => (state.order ?? []).filter((id) => state.tokens?.has(id) && state.spotOf.get(id) === spotId);
  const lastOf = (list) => (list.length > 0 ? list[list.length - 1].spot.id : null);
  /** What each spot of the plan holds, as one state of the tray (or one step of its history) has it. */
  const tellingOf = (state) => new Map(plan.map((entry) => [entry.spot.id, holdersOf(state, entry.spot.id).join(' ')]));
  /** The spots that differ between two tellings of the tray, and those of them that took a piece in. */
  const movedBetween = (before, now) => {
    const changed = plan.filter((entry) => before.get(entry.spot.id) !== now.get(entry.spot.id));
    const gained = changed.filter((entry) => {
      const had = new Set(before.get(entry.spot.id).split(' '));
      return now.get(entry.spot.id).split(' ').some((id) => id !== '' && !had.has(id));
    });
    return { changed, gained };
  };
  /**
   * Of the spots that differ between two tellings, the one to show: the last that took a piece in,
   * so a piece moved from one spot to another is found where it went; or, when none did (a piece
   * went back to the tray), the last that changed.
   */
  const lastMoved = (before, now) => {
    const { changed, gained } = movedBetween(before, now);
    return lastOf(gained) ?? lastOf(changed);
  };
  let held = null;
  let lastChanged = null;
  /** Show the tray's state on the sheets. The tray's model is the only state; this only draws it. */
  const sync = (state) => {
    if (!usable || !state?.spotOf) return;
    const now = new Map();
    for (const entry of plan) {
      const holders = holdersOf(state, entry.spot.id);
      now.set(entry.spot.id, holders.join(' '));
      (places.get(entry.spot.id) ?? []).forEach((node, place) => {
        const piece = holders[place] ? state.tokens.get(holders[place]) : null;
        showPiece(node, piece, piece ? labels.get(piece.id) ?? '' : '');
      });
    }
    if (held) {
      // On the block that is on screen the visit follows the move just made, a piece taken back
      // included: the child sees the place it left.
      lastChanged = lastMoved(held, now) ?? lastChanged;
    } else {
      // The sheets were drawn again over a tray already in use (a further wrong answer in the same
      // scene). Now the child is taken to a place that holds a piece whenever one does, never to
      // an empty sheet while a piece stands on another. In order: the spot the last move changed,
      // if it still holds a piece; the newest destination in the tray's own Undo history that
      // still holds one; any spot that holds one. Only with nothing down at all is an empty place
      // shown: the one the last move emptied.
      const steps = [...(Array.isArray(state.history) ? state.history.filter((step) => step?.spotOf).map(tellingOf) : []), now];
      const filled = (spotId) => spotId !== null && now.get(spotId) !== '';
      const last = steps.length > 1 ? lastMoved(steps[steps.length - 2], now) : null;
      let shown = filled(last) ? last : null;
      for (let at = steps.length - 1; at > 0 && shown === null; at -= 1) {
        shown = lastOf(movedBetween(steps[at - 1], steps[at]).gained.filter((entry) => filled(entry.spot.id)));
      }
      lastChanged = shown ?? lastOf(plan.filter((entry) => filled(entry.spot.id))) ?? last;
    }
    held = now;
  };

  /**
   * The one button that takes the child to the sheets, for when the place is off the screen. It
   * moves the focus to the sheet and offers a way back to the tray control last used. Moving a
   * piece never does this by itself.
   */
  const visitButton = (tray) => {
    if (!usable) return null;
    const wrap = el(doc, 'p', { class: 'story-visit' });
    const visit = el(doc, 'button', { type: 'button', class: 'plain', id: `${idBase}s-visit` }, VISIT_TEXT);
    wrap.append(visit);
    let lastControl = null;
    const keyOf = (node) => {
      if (!node?.getAttribute || node.tagName !== 'BUTTON') return null;
      const piece = node.getAttribute('data-piece-id');
      if (piece) return node.getAttribute('data-placed-spot') ? `[data-piece-id="${piece}"][data-placed-spot]` : `[data-piece-id="${piece}"]:not([data-placed-spot])`;
      const spot = node.getAttribute('data-spot-id');
      if (spot) return `button[data-spot-id="${spot}"]`;
      const id = node.getAttribute('id');
      return id ? `#${id}` : null;
    };
    tray?.addEventListener?.('focusin', (event) => { lastControl = keyOf(event.target) ?? lastControl; });
    let back = null;
    const leave = () => {
      back?.remove?.();
      back = null;
    };
    visit.addEventListener('click', () => {
      leave();
      const spotId = lastChanged ?? plan[0].spot.id;
      const entry = plan.find((one) => one.spot.id === spotId) ?? plan[0];
      const { article, card } = articles.get(entry.sheet);
      const place = (places.get(entry.spot.id) ?? [])[0] ?? article;
      const from = lastControl;
      back = el(doc, 'button', { type: 'button', class: 'plain story-sheet-return' }, RETURN_TEXT);
      back.addEventListener('click', () => {
        leave();
        const control = (from ? tray?.querySelector?.(from) : null) ?? visit;
        control.focus?.();
      });
      card.prepend(back);
      article.setAttribute('tabindex', '-1');
      article.focus?.({ preventScroll: true });
      // At once, with no animation: the place itself, or its sheet when the place is not drawn.
      (place.scrollIntoView ? place : article).scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: 'instant' });
      // The way back stays at the top of the screen while its sheet is on it (the stylesheet holds
      // it there). On a short screen that could put it over the place. Where the screen has room
      // for both, the page moves just far enough for the place to stand clear below it. Where it
      // has not, the place is what the child asked to see: the way back is let go of the top of
      // the screen and is the first thing in its sheet, one Tab away.
      const [over, under] = [back.getBoundingClientRect?.(), place.getBoundingClientRect?.()];
      if (over && under && over.left < under.right && under.left < over.right && over.top < under.bottom && under.top < over.bottom + 8) {
        const screen = doc.defaultView?.innerHeight;
        if (screen < over.bottom + 8 + under.height + 8) back.classList.add('is-loose');
        else doc.defaultView?.scrollBy?.({ top: under.top - (over.bottom + 8), left: 0, behavior: 'instant' });
      }
    });
    return wrap;
  };

  return { block, usable, sheets, hasIcons: icons.length > 0, sync, visitButton };
}
