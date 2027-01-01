#!/usr/bin/env node
// Browser check for the sheets of a Format 2 story scene (spec slice S4), in real Chrome.
//
// The page is the site's own story player and parent preview, under the site's own
// Content-Security-Policy and stylesheets. Every reply it is given comes from the real story routes
// (tests/helpers/story-sheets-fixture.mjs), for an invented TEST lesson whose scenes are:
//   gears 1  a scene with no sheets, on the theme kit's stage
//   gears 2  three sheets (a map, a text card, a graph) on a plain stage; helper icons from the
//            second miss; from the third, seven pieces and six spots, one of every kind of place
//   gears 3  one covered picture on a plain stage; from the third miss, three points on it
//   gears 4  the same picture with its caption
//   crate 1  one sheet under the kit's stage; its help brings a sheet of its own
// The pictures are the reviewed pack's own files. The words are invented.
//
//   node tests/browser/story-sheets.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { sleep } from '../helpers/server.mjs';
import { startSheetsFixture, PACK, REAL, MANIFEST_SHA256, CAPTION, WORDS, SHEETS_2, ICONS_2, SPOTS_2, PIECES_2, SPOTS_3, NOTE_1, SPOTS_CARD } from '../helpers/story-sheets-fixture.mjs';

requireChrome();
const { steps, step } = stepRunner();
const SHOW = 'Show the words for this picture';
const VISIT = 'Look at the sheets';
const RETURN = 'Back to the pieces';
const WIDTHS = [320, 390, 765, 766, 768, 1040];
const TEXT_SIZES = [15, 16, 20, 32];
const SCREENS = [[320, 568], [390, 844], [1040, 800]];
const PLACES_2 = SPOTS_2.reduce((sum, spot) => sum + spot.capacity, 0);
const near = (a, b, by = 0.6) => Math.abs(a - b) <= by;

let browser;
let fixture;
let page;
let failed = false;

const size = async (width, height = 900) => { await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await sleep(60); };
const textSize = async (px) => { await page.eval(`document.documentElement.style.fontSize = ${JSON.stringify(px ? `${px}px` : '')}`); await sleep(60); };
/** Wait until every picture on the page has either loaded or failed, and the page has drawn. */
const settled = async () => {
  await page.eval(`(async () => {
    for (let i = 0; i < 100 && [...document.images].some((img) => !img.complete); i += 1) await new Promise((r) => setTimeout(r, 30));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
};
/** Everything measured about the sheets on screen. Boxes are in page coordinates. */
const measure = () => page.eval(`(() => {
  const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; };
  const block = document.querySelector('.story-player > .story-sheets');
  return {
    view: innerWidth, pageWidth: document.documentElement.scrollWidth, scrollY,
    block: block ? { ...box(block), marks: block.dataset.marks, movement: block.dataset.movement ?? null, icons: block.dataset.icons ?? null } : null,
    sheets: [...document.querySelectorAll('.story-player > .story-sheets .story-sheet')].map((a) => {
      const img = a.querySelector('.story-sheet-picture > img');
      const btn = a.querySelector('.story-sheet-words-btn');
      const words = a.querySelector('.story-sheet-words');
      const icon = a.querySelector('.story-sheet-icon');
      return {
        id: a.dataset.sheet, box: box(a), card: box(a.querySelector('.story-sheet-card')), failed: a.dataset.picture === 'failed',
        heading: a.querySelector('h3')?.textContent ?? null,
        img: img ? { ...box(img), src: img.getAttribute('src'), alt: img.getAttribute('alt'), drawn: img.naturalWidth > 0, width: img.getAttribute('width'), height: img.getAttribute('height') } : null,
        button: btn ? { ...box(btn), hidden: btn.hidden, expanded: btn.getAttribute('aria-expanded'), text: btn.textContent, id: btn.id, controls: btn.getAttribute('aria-controls'), labelledby: btn.getAttribute('aria-labelledby') } : null,
        words: words ? { hidden: words.hidden, text: words.textContent, id: words.id } : null,
        icon: icon ? { ...box(icon), alt: icon.getAttribute('alt'), src: icon.getAttribute('src'), drawn: icon.naturalWidth > 0 } : null,
        caption: a.querySelector('.story-sheet-caption')?.textContent ?? null,
        cover: Boolean(a.querySelector('.story-sheet-cover')),
        lines: [...a.querySelectorAll('.story-sheet-line')].map((p) => p.textContent),
        rows: [...a.querySelectorAll('.story-mark-row')].map((li) => ({ spot: li.dataset.markSpot, label: li.querySelector('.story-mark-row-label').textContent, places: li.querySelectorAll('.story-mark').length })),
        // Where every drawn word of the sheet is: one box per line of text, a place's own digit left out.
        texts: (() => {
          const out = [];
          const walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.nodeValue.trim() || node.parentElement.closest('.story-mark')) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) out.push({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, of: node.nodeValue.trim().slice(0, 24) });
          }
          return out;
        })(),
      };
    }),
    marks: [...document.querySelectorAll('.story-mark')].map((m) => {
      const style = getComputedStyle(m);
      // The sign a chip carries, as drawn: the box of its text, if it has any.
      const sign = (() => {
        if (!m.firstChild) return null;
        const range = document.createRange();
        range.selectNodeContents(m);
        const r = range.getBoundingClientRect();
        return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, colour: style.color, size: style.fontSize };
      })();
      const kind = ['note', 'pointer', 'counter'].filter((one) => m.classList.contains('is-' + one));
      return { spot: m.dataset.markSpot, place: Number(m.dataset.markPlace), filled: m.classList.contains('is-filled'), note: m.classList.contains('is-note'), kind: kind.join(' ') || null, classes: m.className, sign, fill: style.backgroundColor, piece: m.dataset.pieceId ?? null, text: m.textContent,
        hidden: m.closest('[aria-hidden="true"]') !== null, box: box(m), sheet: m.closest('.story-sheet').dataset.sheet, onPicture: m.dataset.markAt === 'picture',
        look: [style.width, style.height, style.borderTopStyle, style.borderTopWidth, style.borderTopColor, style.backgroundColor, style.borderRadius].join(' ') };
    }),
    stage: { plain: document.querySelector('.story-stage')?.classList.contains('is-plain') ?? null, pictures: document.querySelectorAll('.story-stage img').length, ambient: document.querySelectorAll('.story-stage .story-ambient, .story-stage .story-stage-scrim').length },
    tray: { above: Boolean(document.querySelector('.story-player > .story-sheets + #story-sheet-tray .story-movable')), inHelp: Boolean(document.querySelector('#story-help .story-movable')), mode: document.querySelector('.story-movable')?.dataset.interactionMode ?? null },
    focus: document.activeElement?.id || document.activeElement?.dataset?.pieceId || document.activeElement?.dataset?.spotId || document.activeElement?.tagName,
  };
})()`);
/** What the tray itself says: which pieces sit in which spot, in the tray's order. */
const trayState = () => page.eval(`(() => {
  const out = {};
  for (const btn of document.querySelectorAll('.story-movable button[data-spot-id]')) out[btn.dataset.spotId] = [];
  for (const btn of document.querySelectorAll('.story-movable [data-placed-spot]')) out[btn.dataset.placedSpot].push(btn.dataset.pieceId);
  return out;
})()`);
const status = () => page.text('#story-movable-status');
const place = async (piece, spot) => {
  // A piece that has just come back to the tray is still the chosen one; pressing it again would let go of it.
  const chosen = await page.eval(`document.querySelector('.story-movable button[data-piece-id="${piece}"]:not([data-placed-spot])')?.getAttribute('aria-pressed') === 'true'`);
  if (!chosen) await page.click(`.story-movable button[data-piece-id="${piece}"]:not([data-placed-spot])`);
  await page.click(`.story-movable button[data-spot-id="${spot}"]`);
};
const putBack = (piece) => page.click(`.story-movable button[data-piece-id="${piece}"][data-placed-spot]`);
/** The markers on the sheets say exactly what the tray says. */
async function markersMatchTray(when) {
  const [seen, tray] = [await measure(), await trayState()];
  for (const [spot, pieces] of Object.entries(tray)) {
    const drawn = seen.marks.filter((m) => m.spot === spot).sort((a, b) => a.place - b.place);
    assert.deepEqual(drawn.map((m) => m.piece), [...pieces, ...Array(drawn.length - pieces.length).fill(null)], `${when}: the places of ${spot}`);
  }
  assert.equal(seen.marks.filter((m) => m.filled).length, Object.values(tray).flat().length, `${when}: as many filled places as placed pieces`);
  return seen;
}
const level = () => page.eval('window.player.getState().scene.help?.level ?? 0');
/** Send one answer the way a child does: fill it in and press Check. */
async function press(value) {
  const before = await page.eval('window.calls');
  if (typeof value === 'number') await page.type('#story-number-input', String(value));
  else await page.click(`.story-choice[data-option-id="${value}"]`);
  await page.click('#story-check');
  for (let i = 0; i < 200 && (await page.eval('window.calls')) === before; i += 1) await sleep(25);
  await sleep(80);
  await settled();
}
const go = async (selector) => {
  const before = await page.eval('window.calls');
  await page.click(selector);
  for (let i = 0; i < 200 && (await page.eval('window.calls')) === before; i += 1) await sleep(25);
  await sleep(80);
  await settled();
};
const open = async (story) => { await page.eval(`window.openStory(${JSON.stringify(story)})`); await sleep(80); await settled(); };
/** Load the page from nothing (a picture already drawn is kept by the page, blocked or not), then open the story. */
const REFUSED = [];
const load = async () => {
  REFUSED.push(...(await page.eval('window.refused ?? []').catch(() => [])));
  await page.send('Page.navigate', { url: `${fixture.origin}/?${Date.now()}` });
  await sleep(100);
  for (let i = 0; i < 200 && !(await page.eval('window.fixtureReady === true').catch(() => false)); i += 1) await sleep(50);
};
const reopen = async (story) => { await load(); await open(story); };
const sceneId = () => page.eval('window.player.getState().scene.id');
/** The accessibility tree's own view of one element. */
async function axOf(selector) {
  const { result } = await page.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` });
  const { nodes } = await page.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
  return { ignored: nodes[0].ignored, role: nodes[0].role?.value ?? null, name: nodes[0].name?.value ?? null };
}
/** Every name, value and description the accessibility tree holds for the page. */
async function axText() {
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  return nodes.filter((n) => !n.ignored).flatMap((n) => [n.name?.value, n.value?.value, n.description?.value]).filter((v) => typeof v === 'string').join('\n');
}
/** Everything a child could be shown or told: the text, and every alt, title and aria- value. */
const allWords = () => page.eval(`(() => {
  const out = [document.querySelector('#app').innerText];
  for (const el of document.querySelectorAll('#app *')) for (const attr of el.attributes) if (attr.name === 'alt' || attr.name === 'title' || attr.name.startsWith('aria-')) out.push(attr.value);
  return out.join('\\n');
})()`);
const key = async (name, code, keyCode, text) => {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: keyCode, ...(text ? { text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: keyCode });
  await sleep(40);
};
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a, b, by = 0.5) => a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by;
const since = (from, test) => fixture.requests.slice(from).filter((r) => test(r.path));
const LOOKS = {};    // the look of each kind of place, as first seen: empty, counter, note, pointer
const NOTE_SIGN = '\u2261';
const POINTER_SIGN = '\u25C6';
/** A filled place is the chip its piece calls for: the class, the sign on it, and the sign drawn inside the chip in a colour that is not the chip's own. */
function checkChip(mark, kind, text, label) {
  assert.deepEqual([mark.filled, mark.kind, mark.classes, mark.text, mark.hidden], [true, kind, `story-mark is-filled is-${kind}`, text, true], `${label}: ${mark.spot}/${mark.place} is a ${kind} chip`);
  if (text === '') { assert.equal(mark.sign, null, `${label}: a counter carries no sign`); return; }
  assert.ok(mark.sign && mark.sign.w >= 4 && mark.sign.h >= 4, `${label}: the sign on ${mark.spot} is drawn (${JSON.stringify(mark.sign)})`);
  assert.ok(inside(mark.sign, mark.box, 1), `${label}: the sign is inside its 24 px chip (${JSON.stringify(mark.sign)} in ${JSON.stringify(mark.box)})`);
  assert.notEqual(mark.sign.colour, mark.fill, `${label}: the sign is not the colour of its chip`);
}
const LAYOUT = [];   // the widths table, printed at the end
const MOVES = [];    // what was in view, per screen, printed at the end

/** The sheets are in one of the two layouts, by the block's own width; pictures keep the widths the spec asks. */
function checkLayout(seen, label, count = seen.sheets.length) {
  assert.ok(seen.pageWidth <= seen.view, `${label}: the page scrolls sideways (${seen.pageWidth} > ${seen.view})`);
  const across = seen.sheets.every((s) => near(s.box.y, seen.sheets[0].box.y)) && count > 1;
  assert.equal(across, count > 1 && seen.block.w >= 688, `${label}: side by side exactly when the block is 688 px or wider (it is ${seen.block.w})`);
  for (const sheet of seen.sheets) {
    assert.ok(inside(sheet.box, seen.block), `${label}: sheet ${sheet.id} is inside the block`);
    if (across) assert.ok(near(sheet.box.w, (seen.block.w - 8 * (count - 1)) / count), `${label}: equal columns with 8 px gaps`);
    else if (count > 1) assert.ok(near(sheet.box.w, seen.block.w), `${label}: a stacked sheet is as wide as the block`);
    if (!sheet.img) continue;
    assert.ok(near(sheet.img.w, sheet.card.w - 4), `${label}: the picture of ${sheet.id} is 4 px narrower than its card (${sheet.img.w} in ${sheet.card.w})`);
    assert.ok(near(sheet.img.h / sheet.img.w, sheet.img.height / sheet.img.width, 0.01), `${label}: the picture of ${sheet.id} keeps its shape`);
    if (across) assert.ok(sheet.img.w >= 220, `${label}: three across, the picture of ${sheet.id} is ${sheet.img.w} px`);
    assert.ok(sheet.img.w * 0.056 >= 12, `${label}: a 5.6% label on ${sheet.id} would be ${(sheet.img.w * 0.056).toFixed(2)} px`);
  }
  return across;
}
/** Each marker is 24 px, inside its sheet, clear of every other marker and of what must be read on its picture. */
function checkMarkerBoxes(seen, label) {
  for (const mark of seen.marks) {
    const sheet = seen.sheets.find((s) => s.id === mark.sheet);
    assert.ok(near(mark.box.w, 24, 0.05) && near(mark.box.h, 24, 0.05), `${label}: the place ${mark.spot}/${mark.place} is ${mark.box.w} x ${mark.box.h}`);
    assert.ok(inside(mark.box, sheet.box), `${label}: the place ${mark.spot}/${mark.place} is inside its sheet`);
    assert.ok(inside(mark.box, { x: 0, y: 0, w: seen.view, h: Infinity }), `${label}: the place ${mark.spot}/${mark.place} is inside the page`);
    for (const other of seen.marks) if (other !== mark) assert.ok(!overlap(mark.box, other.box), `${label}: ${mark.spot}/${mark.place} overlaps ${other.spot}/${other.place}`);
    for (const text of sheet.texts ?? []) assert.ok(!overlap(mark.box, text), `${label}: the place ${mark.spot}/${mark.place} covers the words "${text.of}"`);
    if (!mark.onPicture) {
      if (sheet.img) assert.ok(!overlap(mark.box, sheet.img), `${label}: ${mark.spot}, which is not a point on the picture, is clear of the artwork`);
      continue;
    }
    const real = Object.values(REAL).find((one) => sheet.img.src.endsWith(`/${one.key}.${one.type}`));
    assert.ok(inside(mark.box, sheet.img), `${label}: the place ${mark.spot}/${mark.place} is on its picture`);
    for (const [x, y, w, h] of real.evidence) {
      const rect = { x: sheet.img.x + x * sheet.img.w, y: sheet.img.y + y * sheet.img.h, w: w * sheet.img.w, h: h * sheet.img.h };
      assert.ok(!overlap(mark.box, rect), `${label}: ${mark.spot}/${mark.place} covers something to be read on ${real.key} (${[x, y, w, h]})`);
    }
  }
}

try {
  fixture = await startSheetsFixture();
  browser = await launchChrome();
  page = await browser.openPage('story-sheets');
  await size(1040);
  await load();
  console.log(`Chrome ${browser.version.product}; pictures: ${PACK.packId} v${PACK.version}, manifest ${MANIFEST_SHA256}`);
  for (const real of Object.values(REAL)) console.log(`  ${real.key}.${real.type} ${real.width}x${real.height} ${real.sha256}`);

  let base;   // scene 2's sheets before any help, at 320 and at 1040 px: what every later state is held to
  const sizesAt = async () => {
    const out = {};
    for (const width of [320, 1040]) { await size(width); out[width] = (await measure()).sheets.map((s) => [s.id, s.box.w, s.box.h, s.card.w, s.card.h]); }
    return out;
  };

  await step('a scene with no sheets draws none, on the kit stage as before', async () => {
    await open('gears');
    assert.equal(await sceneId(), 'scene-1');
    const seen = await measure();
    assert.equal(seen.block, null);
    assert.equal(seen.stage.plain, false);
    assert.ok(seen.stage.ambient >= 1, 'the kit stage keeps its moving layer and scrim');
    assert.ok(since(0, (p) => p.startsWith('/themes/')).length >= 1, 'the kit stage asks for its pictures (so a plain stage asking for none is told apart)');
    assert.equal(since(0, (p) => p.startsWith('/scene-pictures/')).length, 0);
  });

  await step('three sheets are drawn under a plain stage, above the question, as the markup the spec gives', async () => {
    const from = fixture.requests.length;
    await go('#story-next');
    assert.equal(await sceneId(), 'scene-2');
    const seen = await measure();
    assert.deepEqual(seen.stage, { plain: true, pictures: 0, ambient: 0 }, 'a plain stage draws nothing of the kit');
    assert.equal(since(from, (p) => p.startsWith('/themes/')).length, 0, 'and asks for nothing of the kit');
    assert.deepEqual(since(from, (p) => p.startsWith('/scene-pictures/')).map((r) => r.path), [`/scene-pictures/${PACK.packId}/v${PACK.version}/paths.svg`, `/scene-pictures/${PACK.packId}/v${PACK.version}/trips.svg`]);
    assert.deepEqual(seen.sheets.map((s) => [s.id, s.heading]), SHEETS_2.map((s) => [s.id, s.heading]), 'list order');
    const [map, glossary, graph] = seen.sheets;
    assert.deepEqual([map.img.src, map.img.width, map.img.height, map.img.alt, map.img.drawn], [`scene-pictures/${PACK.packId}/v${PACK.version}/paths.svg`, '320', '430', WORDS.map, true]);
    assert.deepEqual([graph.img.width, graph.img.height, graph.img.alt, graph.img.drawn], ['320', '520', WORDS.graph, true]);
    assert.deepEqual(map.button, { ...map.button, hidden: false, expanded: 'false', text: SHOW, id: 'sheet-map-b', controls: 'sheet-map-words', labelledby: 'sheet-map-b sheet-map-h' });
    assert.deepEqual(map.words, { hidden: true, text: WORDS.map, id: 'sheet-map-words' });
    assert.equal(map.caption, SHEETS_2[0].caption);
    assert.deepEqual([glossary.img, glossary.button, glossary.lines], [null, null, SHEETS_2[1].lines], 'a text card is its heading and one paragraph per line');
    assert.deepEqual([seen.marks.length, seen.tray.mode, seen.sheets.filter((s) => s.icon).length, seen.block.marks], [0, null, 0, 'none'], 'nothing of help before a miss');
    // Reading order: the stage's description, the sheets in list order, the question, the answer, Check.
    const order = await page.eval(`(() => {
      const all = [...document.querySelectorAll('#app *')];
      const at = (sel) => all.indexOf(document.querySelector(sel));
      return ['.story-stage-desc', '[data-sheet="map"]', '[data-sheet="glossary"]', '[data-sheet="graph"]', '#story-prompt', '#story-number-input', '#story-check'].map(at);
    })()`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b), `reading order ${order}`);
    assert.ok(order.every((at) => at >= 0));
    assert.equal(await page.eval("document.querySelector('.story-stage').getAttribute('aria-label')"), null, 'the stage is described once, by its paragraph');
    assert.equal((await axOf('#sheet-map-b')).name, `${SHOW} TEST Map`);
    assert.equal((await axOf('#sheet-graph-b')).name, `${SHOW} TEST Graph`, 'two same-worded buttons are told apart by name');
    base = await sizesAt();
    await page.shot('01-scene-2-base-1040');
  });

  await step('two layouts only, switched by the block\'s own width in pixels, at six widths and four text sizes', async () => {
    for (const width of WIDTHS) {
      for (const px of TEXT_SIZES) {
        await size(width); await textSize(px);
        const seen = await measure();
        const across = checkLayout(seen, `${width} px screen, ${px} px text`);
        LAYOUT.push({ screen: width, text: px, block: +seen.block.w.toFixed(2), layout: across ? 'three across' : 'stacked', pictures: seen.sheets.filter((s) => s.img).map((s) => +s.img.w.toFixed(2)).join(' / ') });
        for (const sheet of seen.sheets.filter((s) => s.button)) assert.ok(sheet.button.w >= 44 && sheet.button.h >= 44, `the words button of ${sheet.id} is ${sheet.button.w} x ${sheet.button.h}`);
      }
    }
    const at = (screen, text) => LAYOUT.find((row) => row.screen === screen && row.text === text);
    assert.deepEqual([at(765, 16).layout, at(766, 16).layout], ['stacked', 'three across'], 'the two sides of the switch at the default text size');
    assert.ok(at(765, 16).block < 688 && at(766, 16).block >= 688);
    assert.ok(LAYOUT.filter((row) => row.text === 15 && row.screen <= 768).every((row) => row.layout === 'stacked'), 'at 15 px text the block never reaches 688 px on these screens');
    await size(320); await textSize(32);
    await page.shot('02-scene-2-320-text-32');
    await textSize(0); await size(1040);
  });

  await step('the words of a picture: one equivalent at a time, by keyboard, with nothing sent', async () => {
    const from = fixture.requests.length;
    const state = async () => { const map = (await measure()).sheets[0]; return [map.button.expanded, map.words.hidden, map.img.alt, await page.eval('document.activeElement.id')]; };
    await page.eval("document.querySelector('#sheet-map-b').focus()");
    assert.deepEqual(await state(), ['false', true, WORDS.map, 'sheet-map-b']);
    await key('Enter', 'Enter', 13, '\r');
    assert.deepEqual(await state(), ['true', false, '', 'sheet-map-b'], 'Enter shows the words, empties the alt and leaves the focus on the button');
    assert.equal((await axOf('#sheet-map-b')).name, `${SHOW} TEST Map`, 'the button keeps its name; its pressed state is aria-expanded');
    assert.equal((await measure()).sheets[2].img.alt, WORDS.graph, 'the other picture keeps its own alt');
    await page.shot('03-words-shown-1040');
    await key(' ', 'Space', 32, ' ');
    assert.deepEqual(await state(), ['false', true, WORDS.map, 'sheet-map-b'], 'Space hides them and the alt returns');
    await page.click('#sheet-graph-b');
    const graph = (await measure()).sheets[2];
    assert.deepEqual([graph.button.expanded, graph.words.hidden, graph.img.alt], ['true', false, '']);
    assert.equal(fixture.requests.length, from, 'showing and hiding the words sends nothing');
    const ring = await page.eval("(() => { const b = document.querySelector('#sheet-map-b'); b.focus(); return b.matches(':focus-visible') ? getComputedStyle(b).outlineStyle + ' ' + getComputedStyle(b).boxShadow : 'no ring'; })()");
    assert.notEqual(ring, 'no ring');
    assert.ok(!/^none none$/.test(ring), `a focus ring is drawn (${ring})`);
  });

  await step('help keeps the same sheets at the same size: nothing at the first miss, icons at the second', async () => {
    await press(73);
    assert.equal(await level(), 1);
    let seen = await measure();
    assert.deepEqual([seen.sheets.filter((s) => s.icon).length, seen.marks.length, seen.tray.mode, seen.stage.plain, seen.stage.pictures], [0, 0, null, true, 0], 'first miss: no icon, no place, no tray, and the stage is still plain');
    assert.deepEqual([seen.sheets[2].button.expanded, seen.sheets[2].img.alt], ['true', ''], 'the words a child opened stay open through a wrong answer');
    await page.click('#sheet-graph-b');   // closed again, so the sizes below are compared like with like
    assert.deepEqual(await sizesAt(), base, 'the sheets are the size they were');
    await press(73);
    assert.equal(await level(), 2);
    seen = await measure();
    assert.deepEqual(seen.sheets.map((s) => [s.id, s.icon?.alt, s.icon?.src, s.icon?.drawn]), ICONS_2.map((icon) => [icon.sheet, icon.equivalent, `scene-pictures/${PACK.packId}/v${PACK.version}/${icon.picture.key}.svg`, true]), 'second miss: each sheet has its icon, named by its own words');
    for (const sheet of seen.sheets) assert.ok(near(sheet.icon.w, 40, 0.05) && near(sheet.icon.h, 40, 0.05) && inside(sheet.icon, sheet.card), `the icon of ${sheet.id} is 40 px and on its sheet`);
    const offsets = seen.sheets.map((s) => [+(s.card.x + s.card.w - s.icon.x).toFixed(1), +(s.icon.y - s.card.y).toFixed(1)]);
    assert.deepEqual(offsets[1], offsets[0]); assert.deepEqual(offsets[2], offsets[0], 'the icons sit at the same place on each sheet');
    assert.deepEqual([seen.marks.length, seen.tray.mode, seen.stage.plain], [0, null, true], 'still no place and no tray');
    assert.deepEqual(await sizesAt(), base, 'the sheets are the size they were');
    await page.shot('04-second-miss-icons-1040');
  });

  await step('third miss: every place shows the same empty outline at once, the tray comes directly after the sheets, and the screen reader is told nothing twice', async () => {
    await press(73);
    assert.equal(await level(), 3);
    const seen = await measure();
    assert.deepEqual(seen.tray, { above: true, inHelp: false, mode: 'inventory-transfer' });
    assert.equal(seen.block.marks, 'shown');
    assert.equal(seen.marks.length, PLACES_2, 'one place for each piece a spot holds');
    assert.deepEqual(SPOTS_2.map((spot) => seen.marks.filter((m) => m.spot === spot.id).length), SPOTS_2.map((spot) => spot.capacity));
    assert.ok(seen.marks.every((m) => !m.filled && m.piece === null && m.text === ''), 'none is filled to begin with');
    assert.equal(new Set(seen.marks.map((m) => m.look)).size, 1, `every outline looks the same (${[...new Set(seen.marks.map((m) => m.look))].join(' | ')})`);
    assert.ok(seen.marks.every((m) => m.hidden), 'every place is hidden from assistive technology');
    for (const spot of SPOTS_2) assert.equal((await axOf(`.story-mark[data-mark-spot="${spot.id}"]`)).ignored, true, `the accessibility tree leaves out the place of ${spot.id}`);
    const tree = await axText();
    for (const spot of SPOTS_2) assert.equal(tree.split(spot.label).length - 1 >= 1, true, `the tray names ${spot.label}`);
    assert.deepEqual(await sizesAt(), base, 'the sheets are the size they were before any help');
    assert.deepEqual(seen.sheets.map((s) => s.icon?.drawn), [true, true, true], 'the icons stay');
    // Controls: one button per piece and per spot, Undo and Reset, nothing to add or remove.
    const controls = await page.eval(`(() => ({ pieces: document.querySelectorAll('.story-movable-tray button[data-piece-id]').length, spots: document.querySelectorAll('.story-movable-board button[data-spot-id]').length, undo: Boolean(document.querySelector('#story-movable-undo')), reset: Boolean(document.querySelector('#story-movable-reset')), other: document.querySelectorAll('.story-movable [data-template-add], .story-movable [data-template-remove]').length }))()`);
    assert.deepEqual(controls, { pieces: PIECES_2.length, spots: SPOTS_2.length, undo: true, reset: true, other: 0 });
    const order = await page.eval(`(() => { const all = [...document.querySelectorAll('#app *')]; return ['.story-sheets', '#story-sheet-tray', '#sheets-visit', '#story-prompt', '#story-check'].map((sel) => all.indexOf(document.querySelector(sel))); })()`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b)); assert.ok(order.every((at) => at >= 0), `the tray and its visit button come after the sheets and before the question (${order})`);
    await page.shot('05-third-miss-empty-places-1040');
  });

  await step('the markers follow the tray through every move, return, Undo and Reset; nothing is sent and the page is not taken to the sheet', async () => {
    const from = fixture.requests.length;
    await size(390, 844);
    await page.eval("document.querySelector('#story-sheet-tray').scrollIntoView({ block: 'start' })");
    const brought = await page.eval('window.broughtIntoView');
    await markersMatchTray('before any move');
    const moves = [['note-a', 'map-head'], ['note-b', 'gloss-line'], ['counter-1', 'moss-row'], ['counter-2', 'moss-row'], ['counter-3', 'moss-row'], ['counter-4', 'moss-row'], ['counter-5', 'scale']];
    for (const [piece, spot] of moves) {
      await place(piece, spot);
      const seen = await markersMatchTray(`after ${piece} to ${spot}`);
      assert.equal(seen.focus, piece, 'the focus is on the piece that moved, in the tray');
    }
    let seen = await measure();
    assert.deepEqual(seen.marks.filter((m) => m.spot === 'moss-row').map((m) => m.piece), ['counter-1', 'counter-2', 'counter-3', 'counter-4'], 'a row fills in order from its first place');
    assert.deepEqual(seen.marks.filter((m) => m.note).map((m) => [m.piece, m.text]), [['note-a', '1'], ['note-b', '2']], 'a note is a chip; a counter is round');
    for (const mark of seen.marks.filter((m) => m.filled)) checkChip(mark, mark.piece.startsWith('note-') ? 'note' : 'counter', { 'note-a': '1', 'note-b': '2' }[mark.piece] ?? '', 'two notes and five counters');
    // What is told by the look alone: a filled place is not an empty one, and a note is not a counter.
    const looks = (which) => [...new Set(seen.marks.filter(which).map((m) => m.look))];
    const [emptyLook, roundLook, noteLook] = [looks((m) => !m.filled), looks((m) => m.filled && !m.note), looks((m) => m.note)];
    assert.deepEqual([emptyLook.length, roundLook.length, noteLook.length], [1, 1, 1], 'one look for each kind of place');
    assert.equal(new Set([emptyLook[0], roundLook[0], noteLook[0]]).size, 3, `empty, counter and note are three different looks (${emptyLook[0]} / ${roundLook[0]} / ${noteLook[0]})`);
    Object.assign(LOOKS, { empty: emptyLook[0], counter: roundLook[0], note: noteLook[0] });
    assert.match(LOOKS.counter, / 50%$/, 'a counter is round');
    // A full row refuses one more, and says so; the sheets do not change.
    await putBack('counter-5');
    await markersMatchTray('after counter 5 comes back');
    await place('counter-5', 'moss-row');
    assert.match(await status(), /TEST Moss row is full/);
    await markersMatchTray('after a full row refuses one more');
    await page.click('#story-movable-undo');
    seen = await markersMatchTray('after Undo');
    assert.deepEqual((await trayState()).scale, ['counter-5'], 'Undo takes back exactly the last move: counter 5 is on the scale again');
    await page.click('#story-movable-reset');
    seen = await markersMatchTray('after Reset');
    assert.equal(seen.marks.filter((m) => m.filled).length, 0);
    assert.equal(await page.eval('window.broughtIntoView'), brought, 'no move, return, Undo or Reset asks for anything to be scrolled into view');
    assert.equal(fixture.requests.length, from, 'a move, a return, Undo and Reset send nothing');
    for (const [piece, spot] of moves) await place(piece, spot);
    await size(1040);
    await page.shot('06-pieces-placed-1040');
  });

  await step('a marker never covers what must be read, at every width and text size, with the row full', async () => {
    for (const width of WIDTHS) {
      for (const px of TEXT_SIZES) {
        await size(width); await textSize(px);
        const seen = await measure();
        assert.equal(seen.marks.filter((m) => m.filled).length, 7);
        checkLayout(seen, `${width} px, ${px} px text, pieces placed`);
        checkMarkerBoxes(seen, `${width} px, ${px} px text`);
      }
    }
    await size(766); await textSize(0);
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('07-narrowest-three-across-766');
    await size(320); await textSize(32);
    await page.eval("document.querySelector('[data-sheet=\"graph\"]').scrollIntoView({ block: 'start' })");
    await page.shot('08-graph-full-row-320-text-32');
    await textSize(0); await size(1040);
  });

  await step('the sheet is visited on request and the child comes back to the control they left', async () => {
    const from = fixture.requests.length;
    for (const [width, height] of SCREENS) {
      await size(width, height);
      await page.click('#story-movable-reset');
      await page.eval("document.querySelector('.story-movable button[data-piece-id=\"note-a\"]').scrollIntoView({ block: 'center' })");
      const inView = () => page.eval(`(() => { const b = document.querySelector('.story-mark[data-mark-spot="map-head"]').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })()`);
      const focusInView = () => page.eval(`(() => { const b = document.activeElement.getBoundingClientRect(); return Boolean(document.activeElement.closest('.story-movable')) && b.top >= 0 && b.bottom <= innerHeight; })()`);
      const [before, scrollBefore, broughtBefore] = [await inView(), await page.eval('scrollY'), await page.eval('window.broughtIntoView')];
      await place('note-a', 'map-head');
      const [after, scrollAfter, focusAfter] = [await inView(), await page.eval('scrollY'), (await measure()).focus];
      // The page never takes the child to the sheet on a move. The browser itself may scroll a little
      // to keep the focused tray control on screen (on a short screen the board is below the pieces).
      assert.equal(await page.eval('window.broughtIntoView'), broughtBefore, `${width} x ${height}: the move asks for nothing to be scrolled into view`);
      assert.equal(focusAfter, 'note-a');
      assert.equal(await focusInView(), true, `${width} x ${height}: the focused tray control is on screen after the move`);
      if (!before) assert.equal(after, false, `${width} x ${height}: a place that was off screen is not brought on screen by the move`);
      assert.match(await status(), /TEST Note A/);
      await page.eval("document.querySelector('#sheets-visit').focus()");
      await key('Enter', 'Enter', 13, '\r');
      assert.equal(await page.eval('window.broughtIntoView'), broughtBefore + 1, 'the visit brings the place into view, once');
      const visit = await page.eval(`(() => { const a = document.activeElement; const back = a.querySelector?.('.story-sheet-return'); return { focus: a.dataset?.sheet ?? a.tagName, name: a.getAttribute('aria-labelledby'), back: back?.textContent ?? null, backBox: back ? [back.getBoundingClientRect().width, back.getBoundingClientRect().height] : null, returns: document.querySelectorAll('.story-sheet-return').length }; })()`);
      assert.deepEqual([visit.focus, visit.name, visit.back, visit.returns], ['map', 'sheet-map-h', RETURN, 1], `${width} x ${height}: the focus goes to the sheet that changed, which offers the way back`);
      assert.ok(visit.backBox[0] >= 44 && visit.backBox[1] >= 44);
      assert.equal(await inView(), true, `${width} x ${height}: the place is in view after the visit`);
      assert.equal((await axOf('.story-mark[data-mark-spot="map-head"]')).ignored, true, 'the marker itself is still not in the accessibility tree');
      await key('Tab', 'Tab', 9);
      assert.equal(await page.eval("document.activeElement.classList.contains('story-sheet-return')"), true, 'Tab from the sheet reaches the way back first');
      await key('Enter', 'Enter', 13, '\r');
      const home = await page.eval(`(() => { const a = document.activeElement; const b = a.getBoundingClientRect(); return { piece: a.dataset?.pieceId ?? null, placed: a.dataset?.placedSpot ?? null, inTray: Boolean(a.closest('.story-movable')), inView: b.top >= 0 && b.bottom <= innerHeight, returns: document.querySelectorAll('.story-sheet-return').length }; })()`);
      assert.deepEqual(home, { piece: 'note-a', placed: 'map-head', inTray: true, inView: true, returns: 0 }, `${width} x ${height}: back on the live tray control for the piece that moved, and the way back is gone`);
      await markersMatchTray(`${width} x ${height}: after the visit`);
      MOVES.push({ screen: `${width} x ${height}`, 'place in view before move': before, 'scroll on move, px (focus kept on screen)': scrollAfter - scrollBefore, 'place in view after move': after, 'focus after move': `tray: ${focusAfter}`, 'in view after visit': true, 'focus after return': 'tray: note-a' });
    }
    assert.equal(fixture.requests.length, from, 'visiting and returning send nothing');
    await size(390, 844);
    await page.click('#sheets-visit');
    await page.shot('09-visit-390');
    await page.click('.story-sheet-return');
    await size(1040);
  });

  await step('a further wrong answer in the same scene keeps the pieces, their markers and the open words', async () => {
    await page.click('#story-movable-reset');
    for (const [piece, spot] of [['note-a', 'map-caption'], ['counter-1', 'moss-row'], ['counter-2', 'moss-row'], ['counter-3', 'map-whole']]) await place(piece, spot);
    await page.click('#sheet-map-b');
    const before = await markersMatchTray('before the fourth wrong answer');
    const trayBefore = await trayState();
    await press(73);
    assert.equal(await level(), 3);
    const after = await markersMatchTray('after the fourth wrong answer');
    assert.deepEqual(await trayState(), trayBefore, 'the placements are unchanged');
    assert.deepEqual(after.marks.map((m) => [m.spot, m.place, m.piece, m.box]), before.marks.map((m) => [m.spot, m.place, m.piece, m.box]), 'each marker is where it was');
    assert.equal(await status(), 'Still here — your pieces stayed where you put them.');
    assert.equal(after.focus, 'story-feedback');
    assert.deepEqual([after.sheets[0].button.expanded, after.sheets[0].img.alt, after.tray.above], ['true', '', true]);
    assert.equal((await markersMatchTray('whole-picture place')).marks.find((m) => m.spot === 'map-whole').piece, 'counter-3');
    await page.shot('10-after-fourth-wrong-answer-1040');
  });

  await step('a picture that cannot be drawn: its words stand in, the other places work, and each point gets a row — fallback, movement not proved', async () => {
    fixture.blocked.add('trips.svg');
    await reopen('gears');
    assert.equal(await level(), 3, 'a fresh visit at the third level');
    let seen = await measure();
    assert.equal(seen.block.movement, 'fallback, movement not proved');
    const [map, , graph] = seen.sheets;
    assert.deepEqual([graph.failed, graph.img, graph.button.hidden, graph.words.hidden, graph.words.text], [true, null, true, false, WORDS.graph], 'the failed picture is gone, its words are shown and there is nothing to switch back to');
    assert.deepEqual(graph.rows, [{ spot: 'moss-row', label: 'TEST Moss row', places: 4 }, { spot: 'scale', label: 'TEST Scale', places: 1 }], 'one row for each point of the picture, in spot order, with the spot\'s own label');
    assert.deepEqual([map.failed, map.img.drawn, map.img.alt, map.button.hidden], [false, true, WORDS.map, false], 'the other picture is untouched');
    assert.equal(seen.marks.length, PLACES_2);
    assert.equal(new Set(seen.marks.map((m) => m.look)).size, 1, 'a place in a row is the same outline as every other place');
    assert.ok(seen.marks.every((m) => m.hidden && !m.filled), 'a fresh visit starts from the empty board');
    assert.equal(await status(), '', 'and the tray says nothing yet');
    for (const [piece, spot] of [['counter-1', 'moss-row'], ['counter-2', 'moss-row'], ['note-a', 'scale'], ['counter-5', 'map-head'], ['note-b', 'gloss-line'], ['counter-3', 'map-whole'], ['counter-4', 'map-caption']]) {
      await place(piece, spot);
      await markersMatchTray(`picture blocked, after ${piece} to ${spot}`);
    }
    // In a row a chip is the same chip: a numbered note keeps its number, a counter stays plain and round.
    seen = await measure();
    const inRows = seen.marks.filter((m) => m.sheet === 'graph' && m.filled);
    assert.deepEqual(inRows.map((m) => [m.spot, m.place, m.piece, m.onPicture]), [['moss-row', 0, 'counter-1', false], ['moss-row', 1, 'counter-2', false], ['scale', 0, 'note-a', false]]);
    for (const mark of inRows) checkChip(mark, mark.piece === 'note-a' ? 'note' : 'counter', mark.piece === 'note-a' ? '1' : '', 'picture blocked, in a row');
    assert.deepEqual([...new Set(inRows.map((m) => m.look))].sort(), [LOOKS.counter, LOOKS.note].sort(), 'and looks as it does on a picture');
    for (const width of [320, 766, 1040]) {
      await size(width);
      seen = await measure();
      assert.ok(seen.pageWidth <= seen.view);
      checkMarkerBoxes({ ...seen, marks: seen.marks.map((m) => ({ ...m, onPicture: false })), sheets: seen.sheets.map((s) => ({ ...s, img: s.id === 'graph' ? null : s.img })) }, `picture blocked, ${width} px`);
      for (const mark of seen.marks.filter((m) => m.sheet === 'graph')) assert.ok(inside(mark.box, seen.sheets[2].card), 'a row\'s places are on the card');
    }
    await page.click('#story-movable-undo');
    await markersMatchTray('picture blocked, after Undo');
    await page.eval("document.querySelector('[data-sheet=\"graph\"]').scrollIntoView({ block: 'start' })");
    await page.shot('11-graph-blocked-fallback-rows-1040');
    fixture.blocked.delete('trips.svg');
  });

  await step('one icon that cannot be drawn takes the others with it, and no sheet changes size', async () => {
    fixture.blocked.add('icon-glossary.svg');
    await reopen('gears');
    const seen = await measure();
    assert.deepEqual([seen.sheets.map((s) => s.icon), seen.block.icons, seen.block.movement], [[null, null, null], 'none', null]);
    assert.deepEqual(await sizesAt(), base);
    fixture.blocked.delete('icon-glossary.svg');
    await reopen('gears');
    assert.deepEqual((await measure()).sheets.map((s) => s.icon?.drawn), [true, true, true]);
  });

  const noCaption = async (when) => {
    for (const [where, words] of [['the page', await allWords()], ['the accessibility tree', await axText()]]) {
      assert.equal(words.includes(CAPTION), false, `${when}: the caption is in ${where}`);
      assert.equal(/zebra/i.test(words), false, `${when}: a word of the caption is in ${where}`);
    }
  };
  const coveredLooks = async (when, { blocked = false } = {}) => {
    const seen = await measure();
    assert.equal(seen.sheets.length, 1, when);
    const [bird] = seen.sheets;
    assert.deepEqual([bird.id, bird.heading, bird.caption, bird.cover, bird.lines.length], ['bird', null, null, true, 0], `${when}: one covered picture, no heading, no caption`);
    assert.deepEqual(seen.stage, { plain: true, pictures: 0, ambient: 0 }, `${when}: the stage is plain`);
    if (!blocked) assert.deepEqual([bird.img.src, bird.img.width, bird.img.height, bird.img.drawn], [`scene-pictures/${PACK.packId}/v${PACK.version}/bird-perch.webp`, '1024', '768', true]);
    await noCaption(when);
    return seen;
  };

  await step('the next scene is built from its own payload: one covered picture, nothing of the last scene, and no kit picture at any miss count', async () => {
    await press(83);
    const from = fixture.requests.length;
    await go('#story-next');
    assert.equal(await sceneId(), 'scene-3');
    let seen = await coveredLooks('no miss');
    assert.deepEqual([seen.marks.length, seen.tray.mode, seen.block.marks, await page.eval("document.querySelectorAll('.story-sheet-icon, .story-sheet-return, .story-mark-row').length")], [0, null, 'none', 0], 'no place, tray, icon or row is left over from the scene before');
    for (const width of WIDTHS) { await size(width); checkLayout(await measure(), `covered picture, ${width} px`, 1); }
    await size(1040);
    assert.ok((await measure()).sheets[0].card.w <= 1024 * 2 + 4);
    for (let miss = 1; miss <= 4; miss += 1) {
      await press('o1');
      assert.equal(await level(), Math.min(miss, 3));
      seen = await coveredLooks(`miss ${miss}`);
      await page.click('#sheet-bird-b');
      await noCaption(`miss ${miss}, words shown`);
      assert.deepEqual([(await measure()).sheets[0].img.alt, (await measure()).sheets[0].words.text], ['', WORDS.bird]);
      await page.click('#sheet-bird-b');
      assert.deepEqual([seen.marks.length, seen.tray.above], miss >= 3 ? [3, true] : [0, false], `miss ${miss}: places and tray only from the third miss`);
    }
    assert.equal(since(from, (p) => p.startsWith('/themes/')).length, 0, 'nothing of the kit was asked for, with help and without');
    // The pointer on each of the picture's three points in turn, at every width and text size.
    for (const spot of SPOTS_3) {
      await place('pointer', spot.id);
      for (const width of WIDTHS) {
        for (const px of [16, 32]) {
          await size(width); await textSize(px);
          const now = await markersMatchTray(`pointer on ${spot.id}`);
          checkMarkerBoxes(now, `pointer on ${spot.id}, ${width} px, ${px} px text`);
          checkChip(now.marks.find((m) => m.spot === spot.id), 'pointer', POINTER_SIGN, `pointer on ${spot.id}, ${width} px, ${px} px text`);
        }
      }
      await textSize(0); await size(1040);
      await putBack('pointer');
    }
    await place('pointer', 'head');
    // The pointer is a labelled chip of its own: not a counter, not a note, not an empty place.
    const pointerAt = async (when, spot = 'head') => {
      const now = await markersMatchTray(when);
      assert.deepEqual(now.marks.map((m) => [m.spot, m.filled]), SPOTS_3.map((one) => [one.id, one.id === spot]), when);
      for (const mark of now.marks.filter((m) => !m.filled)) assert.deepEqual([mark.classes, mark.text, mark.sign, mark.look], ['story-mark is-empty', '', null, LOOKS.empty], `${when}: an empty place is the same empty outline, with no sign`);
      if (spot) checkChip(now.marks.find((m) => m.spot === spot), 'pointer', POINTER_SIGN, when);
      return now;
    };
    LOOKS.pointer = (await pointerAt('the pointer on the head')).marks.find((m) => m.filled).look;
    assert.equal(new Set(Object.values(LOOKS)).size, 4, `empty, counter, note and pointer are four different looks (${JSON.stringify(LOOKS)})`);
    assert.doesNotMatch(LOOKS.pointer, / 50%$/, 'the pointer\'s chip is not round');
    await putBack('pointer');
    await pointerAt('the pointer back in the tray', null);
    await page.click('#story-movable-undo');
    await pointerAt('the pointer after Undo');
    await page.click('#story-movable-reset');
    await pointerAt('the pointer after Reset', null);
    await place('pointer', 'arch');
    await pointerAt('the pointer on the arch', 'arch');
    await putBack('pointer');
    await place('pointer', 'head');
    await press('o1');
    await pointerAt('the pointer after a further wrong answer');
    assert.equal(await status(), 'Still here — your pieces stayed where you put them.');
    await noCaption('the pointer on the head');
    assert.equal((await axOf('.story-mark.is-filled')).ignored, true, 'the pointer\'s chip is not in the accessibility tree');
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('12-covered-picture-third-miss-1040');
    await size(320);
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('13-covered-picture-third-miss-320');
    await size(1040);
    fixture.blocked.add('bird-perch.webp');
    await reopen('gears');
    seen = await coveredLooks('picture blocked', { blocked: true });
    assert.deepEqual([seen.sheets[0].failed, seen.sheets[0].words.hidden, seen.sheets[0].rows.map((r) => r.spot), seen.block.movement], [true, false, SPOTS_3.map((s) => s.id), 'fallback, movement not proved']);
    // With the picture gone the pointer is the same chip, in the row of the spot it was put on.
    for (const spot of SPOTS_3) {
      await place('pointer', spot.id);
      const now = await pointerAt(`picture blocked, the pointer in the row of ${spot.id}`, spot.id);
      assert.deepEqual([now.marks.find((m) => m.filled).onPicture, now.marks.find((m) => m.filled).look], [false, LOOKS.pointer]);
      await putBack('pointer');
      await pointerAt(`picture blocked, the pointer back from the row of ${spot.id}`, null);
    }
    await place('pointer', 'head');
    await press('o1');
    await pointerAt('picture blocked, after a further wrong answer');
    await noCaption('picture blocked, the pointer in a row');
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('13b-covered-picture-blocked-pointer-in-its-row-1040');
    await page.click('#story-movable-reset');
    await pointerAt('picture blocked, after Reset', null);
    fixture.blocked.delete('bird-perch.webp');
    await reopen('gears');
  });

  await step('the caption shows once, under the same picture, and is gone again when the covered scene is reached on a second reading', async () => {
    await press('o2');
    await go('#story-next');
    assert.equal(await sceneId(), 'scene-4');
    let seen = await measure();
    assert.deepEqual([seen.sheets.length, seen.sheets[0].caption, seen.sheets[0].cover, seen.sheets[0].img.src, seen.stage.plain], [1, CAPTION, false, `scene-pictures/${PACK.packId}/v${PACK.version}/bird-perch.webp`, true]);
    assert.equal((await page.eval("document.querySelector('#app').innerText")).split(CAPTION).length - 1, 1, 'the caption is on the page exactly once');
    assert.equal(await page.eval("document.querySelector('.story-sheet-picture').nextElementSibling.className"), 'story-sheet-caption', 'directly under the picture');
    assert.deepEqual([seen.marks.length, seen.tray.mode], [0, null], 'nothing of the covered scene\'s help is left');
    await page.shot('14-caption-scene-1040');
    await go('#story-next');
    await go('#story-again');
    assert.equal(await sceneId(), 'scene-1');
    assert.equal((await measure()).block, null);
    await go('#story-next');
    seen = await measure();
    assert.deepEqual([seen.sheets.length, seen.marks.length, seen.sheets.filter((s) => s.icon).length, seen.tray.mode, seen.sheets[0].button.expanded], [3, 0, 0, null, 'false'], 'second reading of scene 2: no help, no icon, no place, words closed');
    await press(83);
    await go('#story-next');
    assert.equal(await sceneId(), 'scene-3');
    await coveredLooks('second reading, after the caption was seen');
    await page.click('#sheet-bird-b');
    await noCaption('second reading, words shown');
  });

  await step('a scene may keep the kit stage above its sheet; a lone sheet is no wider than twice its picture; help\'s own sheets take the place of the scene\'s', async () => {
    const from = fixture.requests.length;
    await open('crate');
    let seen = await measure();
    assert.equal(seen.stage.plain, false);
    assert.ok(since(from, (p) => p.startsWith('/themes/')).length >= 1, 'the kit stage is drawn as before');
    assert.deepEqual(seen.sheets.map((s) => s.id), ['graph']);
    assert.ok(near(seen.sheets[0].card.w, 320 * 2 + 4) && near(seen.sheets[0].img.w, 640), `at 1040 px the lone sheet stops at twice its picture (${seen.sheets[0].card.w})`);
    for (const width of WIDTHS) { await size(width); checkLayout(await measure(), `lone sheet, ${width} px`, 1); }
    await size(1040);
    const order = await page.eval(`(() => { const all = [...document.querySelectorAll('#app *')]; return ['.story-stage', '.story-sheets', '#story-prompt'].map((sel) => all.indexOf(document.querySelector(sel))); })()`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    await page.shot('15-kit-stage-with-one-sheet-1040');
    await press(74);
    seen = await measure();
    assert.deepEqual(seen.sheets.map((s) => [s.id, s.heading, s.lines]), [['card', 'TEST Help card', ['TEST HELP LINE one.', 'TEST HELP LINE two.']]], 'while help shows, its own sheet is the one on screen');
    assert.equal(await page.eval("document.querySelectorAll('[id=\"sheet-graph-b\"], .story-sheet-picture').length"), 0, 'and nothing of the scene\'s own sheet is left in the page');
  });

  await step('a lone note is a labelled chip too: on a heading and on a line, through a return, Undo, Reset and a further wrong answer', async () => {
    const [note] = NOTE_1;
    assert.equal((await measure()).marks.length, 0, 'first miss: no place');
    await press(74);
    assert.equal((await measure()).marks.length, 0, 'second miss: no place');
    await press(74);
    const noteAt = async (when, spot) => {
      const now = await markersMatchTray(when);
      assert.deepEqual(now.marks.map((m) => [m.spot, m.sheet, m.filled]), SPOTS_CARD.map((one) => [one.id, 'card', one.id === spot]), when);
      for (const mark of now.marks.filter((m) => !m.filled)) assert.deepEqual([mark.classes, mark.text, mark.sign, mark.look], ['story-mark is-empty', '', null, LOOKS.empty], `${when}: an empty place is the same empty outline, with no sign`);
      if (spot) {
        const chip = now.marks.find((m) => m.spot === spot);
        checkChip(chip, 'note', NOTE_SIGN, when);
        assert.equal(chip.look, LOOKS.note, `${when}: a lone note is the same chip as a numbered one`);
      }
      return now;
    };
    const first = await noteAt('third miss', null);
    assert.deepEqual([first.tray.above, first.tray.inHelp, first.block.marks], [true, false, 'shown']);
    const from = fixture.requests.length;
    for (const spot of SPOTS_CARD) {
      await place(note.id, spot.id);
      for (const [width, px] of [[320, 16], [320, 32], [766, 16], [1040, 16], [1040, 32]]) {
        await size(width); await textSize(px);
        const now = await noteAt(`the note on ${spot.id}, ${width} px, ${px} px text`, spot.id);
        assert.ok(now.pageWidth <= now.view);
        checkMarkerBoxes(now, `the note on ${spot.id}, ${width} px, ${px} px text`);
      }
      await textSize(0); await size(1040);
      await putBack(note.id);
      await noteAt(`the note back from ${spot.id}`, null);
    }
    await page.click('#story-movable-undo');
    await noteAt('the note after Undo', 'card-two');
    await page.click('#story-movable-reset');
    await noteAt('the note after Reset', null);
    await place(note.id, 'card-head');
    assert.equal(fixture.requests.length, from, 'nothing is sent');
    await press(74);
    await noteAt('the note after a further wrong answer', 'card-head');
    assert.equal(await status(), 'Still here — your pieces stayed where you put them.');
    assert.equal((await page.eval("document.querySelector('#app').innerText")).includes(NOTE_SIGN), true, 'the sign is drawn text');
    assert.equal((await axOf('.story-mark.is-filled')).ignored, true, 'and the chip is not in the accessibility tree');
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('15b-lone-note-on-help-card-1040');
    await size(320);
    await page.eval("document.querySelector('.story-sheets').scrollIntoView({ block: 'start' })");
    await page.shot('15c-lone-note-on-help-card-320');
    await size(1040);
  });

  await step('the parent preview draws the same sheets, icons and empty places, and names the pack', async () => {
    const from = fixture.requests.length;
    await page.eval('window.openPreview()'); await sleep(100); await settled();
    const seen = await page.eval(`(() => {
      const ids = [...document.querySelectorAll('#app [id]')].map((el) => el.id);
      const scene = (story, id) => document.querySelector('[data-story="' + story + '"] .parent-story-scene[data-scene="' + id + '"]');
      const of = (el) => ({ blocks: el.querySelectorAll('.story-sheets').length, sheets: [...el.querySelectorAll('.story-sheet')].map((a) => a.dataset.sheet), icons: [...el.querySelectorAll('.story-sheet-icon')].map((i) => i.alt), places: el.querySelectorAll('.story-mark.is-empty').length, filled: el.querySelectorAll('.story-mark.is-filled').length,
        drawn: [...el.querySelectorAll('.story-sheet-picture > img')].every((img) => img.naturalWidth > 0), cover: el.querySelectorAll('.story-sheet-cover').length, caption: el.querySelector('.story-sheet-caption')?.textContent ?? null, notes: [...el.querySelectorAll('.parent-story-sheets > .muted')].map((p) => p.textContent), text: el.innerText });
      return { pins: document.querySelector('#parent-stories-pins').textContent, duplicateIds: ids.filter((id, i) => ids.indexOf(id) !== i), hiddenMarks: [...document.querySelectorAll('.story-mark')].every((m) => m.closest('[aria-hidden="true"]')),
        one: of(scene('gears', 'scene-1')), two: of(scene('gears', 'scene-2')), three: of(scene('gears', 'scene-3')), four: of(scene('gears', 'scene-4')), crate: of(scene('crate', 'scene-1')), pageWidth: document.documentElement.scrollWidth, view: innerWidth };
    })()`);
    assert.match(seen.pins, new RegExp(`Scene pictures: ${PACK.packId} v${PACK.version}`));
    assert.equal(seen.pins.includes(MANIFEST_SHA256), false, 'the pin\'s hash is not shown');
    assert.deepEqual(seen.duplicateIds, [], 'no two elements of the preview share an id');
    assert.equal(seen.one.blocks, 0);
    assert.deepEqual([seen.two.blocks, seen.two.sheets, seen.two.icons, seen.two.places, seen.two.filled, seen.two.drawn], [1, ['map', 'glossary', 'graph'], ICONS_2.map((i) => i.equivalent), PLACES_2, 0, true]);
    assert.deepEqual(seen.two.notes, ['Sheets the child sees: The small helper pictures show from the second miss. The empty places for pieces show from the third miss.']);
    assert.match(seen.two.text, /Plain stage: no backdrop, moving layer or guide picture in this scene\./);
    assert.deepEqual([seen.three.blocks, seen.three.sheets, seen.three.cover, seen.three.caption, seen.three.places, seen.three.drawn], [1, ['bird'], 1, null, 3, true]);
    assert.equal(seen.three.text.includes(CAPTION), false);
    assert.deepEqual([seen.four.blocks, seen.four.caption, seen.four.cover], [1, CAPTION, 0]);
    assert.deepEqual([seen.crate.blocks, seen.crate.sheets, seen.crate.notes, seen.crate.places, seen.crate.filled], [2, ['graph', 'card'], ['Sheets the child sees:', 'Sheets while help shows: The empty places for pieces show from the third miss.'], SPOTS_CARD.length, 0]);
    assert.equal(seen.hiddenMarks, true);
    await page.click('#pv0-sheet-map-b');
    assert.deepEqual(await page.eval("[document.querySelector('#pv0-sheet-map-words').hidden, document.querySelector('#pv0-sheet-map-b').getAttribute('aria-expanded'), document.querySelector('#pv0-sheet-map-b').getAttribute('aria-labelledby')]"), [false, 'true', 'pv0-sheet-map-b pv0-sheet-map-h'], 'the words button works in the preview too, under ids of its own');
    assert.equal(since(from, (p) => p.startsWith('/bridge')).length, 1, 'the preview is one request; showing words sends nothing');
    await page.shot('16-parent-preview-1040');
    await size(320);
    const narrow = await page.eval('[document.documentElement.scrollWidth, innerWidth]');
    assert.ok(narrow[0] <= narrow[1], `the preview does not scroll sideways at 320 px (${narrow})`);
    await size(1040);
  });

  await step('no refusal by the page\'s policy comes from the sheets', async () => {
    const refused = [...REFUSED, ...(await page.eval('window.refused'))];
    assert.deepEqual([...new Set(refused.map((r) => `${r.what} ${r.file}`))], refused.length > 0 ? ['style-src-attr /js/story-ambient.js'] : [], 'the only refusals are the kit stage\'s moving layer, as on dev');
    assert.deepEqual(fixture.requests.filter((r) => r.method !== 'GET' && !r.path.startsWith('/bridge ')), []);
    const sent = fixture.requests.filter((r) => r.path === '/bridge answer');
    assert.ok(sent.length >= 10);
    for (const one of sent) assert.deepEqual(Object.keys(one.body).sort(), ['answer', 'play', 'press', 'sceneId', 'tryId'], 'an answer carries no placement and no marker');
    assert.equal(/note-a|counter-|moss-row|pointer|map-head|question|card-head/.test(JSON.stringify(sent)), false);
  });
} catch (err) {
  failed = true;
  if (!/^\s+(ok|FAIL)/.test(String(err?.message))) console.error(err?.stack ?? err);
} finally {
  if (LAYOUT.length > 0) { console.log('\nWidths table (scene 2, three sheets):'); console.table(LAYOUT); }
  if (MOVES.length > 0) { console.log('\nMoves, by screen:'); console.table(MOVES); }
  // On dev the kit stage's moving layer sets a style attribute (site/js/story-ambient.js, decorateSvg),
  // which the site's policy refuses. That is not part of this slice: it is counted and reported, and
  // any other problem on the page fails the check.
  const known = (page?.problems ?? []).filter((text) => /Applying inline style violates/.test(text));
  const other = (page?.problems ?? []).filter((text) => !known.includes(text));
  if (known.length > 0) console.log(`\nKnown on dev, not from the sheets: ${known.length} inline-style refusals by the page's policy, all from the kit stage's moving layer.`);
  if (other.length > 0) { failed = true; console.error(`Page problems:\n  ${other.join('\n  ')}`); }
  await browser?.close().catch(() => {});
  await fixture?.close().catch(() => {});
}
console.log(failed ? `\nFAILED after ${steps.length} steps.` : `\nAll ${steps.length} steps passed.`);
process.exit(failed ? 1 : 0);
