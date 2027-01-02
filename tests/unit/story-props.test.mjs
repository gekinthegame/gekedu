// Comprehensive tests for FORMAT2-IMPL-PLAYER-PROPS (site/js/story-props.js + story-player.js).
// Verifies CONTRACT.md v3 (#5069) and Chad #5075 geometry requirements across all 30 pilot scenes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const DESK_REPO = '/Users/quinonesfam/Desktop/gekeducation';
const MAP_PATH = path.join(DESK_REPO, 'docs/handoffs/ag-format2-pilot-props-contract-v3/PILOT_PROPS_MAP.json');

// Lightweight DOM mock supporting classList, style, dataset, activeElement focus tracking, and button clicks.
function makeDom() {
  const doc = { activeElement: null };
  class El {
    constructor(tag, text = '') {
      this.tagName = tag.toUpperCase();
      this.nodeType = tag === '#text' ? 3 : 1;
      this.textContent = text;
      this.children = [];
      this.attrs = new Map();
      this.listeners = new Map();
      this.dataset = {};
      this.style = {};
      this.disabled = false;
      this.hidden = false;
      this.classes = new Set();
      this.classList = {
        add: (...cs) => { for (const c of cs) if (c) this.classes.add(c); this.attrs.set('class', [...this.classes].join(' ')); },
        remove: (...cs) => { for (const c of cs) this.classes.delete(c); this.attrs.set('class', [...this.classes].join(' ')); },
        toggle: (c, force) => {
          const next = force === undefined ? !this.classes.has(c) : Boolean(force);
          if (next) this.classes.add(c); else this.classes.delete(c);
          this.attrs.set('class', [...this.classes].join(' '));
          return next;
        },
        contains: (c) => this.classes.has(c),
      };
    }
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
      if (k === 'class') { this.classes = new Set(String(v).split(/\s+/).filter(Boolean)); }
      if (k === 'id') this.id = String(v);
      if (k === 'disabled') this.disabled = true;
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = String(v);
      }
    }
    removeAttribute(k) {
      this.attrs.delete(k);
      if (k === 'disabled') this.disabled = false;
    }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      if (!this.listeners.has(type)) return;
      this.listeners.set(type, this.listeners.get(type).filter((x) => x !== fn));
    }
    append(...nodes) {
      for (const n of nodes) {
        if (n == null) continue;
        this.children.push(typeof n === 'string' ? new El('#text', n) : n);
      }
    }
    replaceChildren(...nodes) {
      this.children = [];
      this.append(...nodes);
    }
    focus() { doc.activeElement = this; }
    click() {
      if (this.disabled) return;
      for (const fn of this.listeners.get('click') || []) fn({ currentTarget: this, target: this, preventDefault() {} });
    }
    all() {
      const out = [this];
      for (const c of this.children) if (c.all) out.push(...c.all());
      return out;
    }
    matches(sel) {
      if (sel.startsWith('#')) return this.getAttribute('id') === sel.slice(1);
      if (sel.startsWith('.')) return this.classes.has(sel.slice(1));
      const am = /^\[([^=\]]+)="([^"]*)"\]$/.exec(sel);
      if (am) return this.getAttribute(am[1]) === am[2];
      const ae = /^\[([^=\]]+)\]$/.exec(sel);
      if (ae) return this.getAttribute(ae[1]) !== null;
      return this.tagName === sel.toUpperCase();
    }
    querySelectorAll(sel) { return this.all().filter((n) => n !== this && n.matches(sel)); }
    querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null; }
    fullText() {
      return this.nodeType === 3 ? this.textContent : (this.children.length ? this.children.map((c) => c.fullText()).join(' ') : this.textContent);
    }
    allAria() {
      return this.all().map((n) => n.getAttribute?.('aria-label') || '').filter(Boolean).join(' | ');
    }
  }
  doc.createElement = (tag) => new El(tag);
  doc.createElementNS = (_ns, tag) => new El(tag);
  doc.createTextNode = (text) => new El('#text', String(text));
  return { doc, El };
}

const bootDom = makeDom();
globalThis.document = { ...bootDom.doc, getElementById: () => null, addEventListener() {} };
globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { hash: '' }, matchMedia: () => ({ matches: false }) };

const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));
const gitShow = (ref, file) =>
  execFileSync('git', ['-C', DESK_REPO, 'show', `${ref}:${file}`], { encoding: 'utf8' });

const {
  MAX_ACTIVE_TOKENS,
  composeStageDescription,
  renderedHelpPicture,
  deriveMovableModel,
  computeBarGeometry,
  createPropsState,
  applyPropsOp,
  propsStateSnapshotKey,
  buildMovableTray,
  clonePropsState,
  layoutScaledRow,
  overlayBaseOnMat,
  NEEDS_BASE,
  normDesc,
  splitSentences,
  sentenceSet,
  containsCue,
} = await import('../../site/js/story-props.js');
const { createStoryPlayer } = await import('../../site/js/story-player.js');
const { stageWords } = await import('../../tools/lesson/story-sheets.mjs');

const buildHelp = (e, sc) => ({
  level: 3,
  canMove: true,
  movable: sc?.miss?.childCanMove ?? 'Move pieces.',
  stageMode: e.stageMode,
  interactionMode: e.interactionMode,
  movableItems: e.movableItems,
  spots: e.spots,
  initialPlacements: e.initialPlacements,
  operations: e.operations,
  accessibleView: { announceMode: 'neutral-action-only', neverAnnounceTotals: true },
  art: { backdrop: 'backdrop', description: e.childSafeMissArtOverride ?? sc?.miss?.art?.description ?? '' },
  picture: sc?.miss?.pictureAfterMiss ?? '',
});

test('all 30 pilot scenes derive structured models, execute full sequence + Undo rollback + Reset deep equality', () => {
  const byQ = new Map(map.questions.map((q) => [q.questionId, q]));
  assert.equal(byQ.size, 30);
  const modesSeen = new Set();
  const opsSeen = new Set();

  for (const lid of ['m2-l04', 'm1-l01', 'm2-l01', 'm3-l05', 'm4-l03']) {
    const lesson = JSON.parse(gitShow('4d34dbc1', `content/lessons/grade-2/math/${lid}/v3/lesson.json`));
    for (const story of lesson.stories) {
      for (const sc of story.scenes) {
        if (!sc.miss) continue;
        const qid = sc.action.questionId;
        const e = byQ.get(qid);
        assert.ok(e, `missing map entry for ${qid}`);
        modesSeen.add(e.interactionMode);

        // Inject forbidden keys to confirm deriveMovableModel drops them strictly.
        // Also supply numeric unitSize: 25 on more-3a extra-marker per #5075 (and assert missing unitSize is rejected!).
        const help = buildHelp(e, sc);
        if (qid === 'story-more-3a') {
          const rawM = deriveMovableModel(help);
          const rawSt = createPropsState(rawM);
          const rejected = applyPropsOp(rawSt, rawM, { op: 'move', itemId: 'extra-marker', to: 'bench-red' });
          assert.equal(rejected.ok, false, 'bracket-inside-bar without numeric unitSize must be refused even when label says "(25)"');
          help.movableItems = help.movableItems.map((it) => (it.id === 'extra-marker' ? { ...it, unitSize: 25 } : it));
        }
        help.movableItems = help.movableItems.map((it) => ({ ...it, answer: 999, solution: 'x', hint: 'nope', key: 'k' }));
        const model = deriveMovableModel(help);
        assert.ok(model, `deriveMovableModel failed on ${qid}`);
        assert.equal(model.pieces.length, e.movableItems.length);
        assert.equal(model.spots.length, e.spots.length);
        assert.equal(model.interactionMode, e.interactionMode);
        for (const p of model.pieces) {
          assert.equal('answer' in p, false);
          assert.equal('solution' in p, false);
          assert.equal('hint' in p, false);
          assert.equal('key' in p, false);
        }

        const st = createPropsState(model);
        const initialKey = propsStateSnapshotKey(st);
        const replaySnapshots = [];
        for (const step of e.achievableSequence) {
          opsSeen.add(step.op);
          replaySnapshots.push(propsStateSnapshotKey(st));
          const r = applyPropsOp(st, model, step);
          assert.equal(r.ok, true, `${qid} step ${JSON.stringify(step)} failed: ${r.message}`);
          assert.ok(st.tokens.size <= MAX_ACTIVE_TOKENS, `${qid} exceeded cap 24`);
        }

        // Exact final spot checks for key IP-1 scenarios
        const inSpot = (id) => [...st.spotOf.entries()].filter(([, sp]) => sp === id).map(([k]) => k);
        if (qid === 'story-more-2b') {
          assert.equal(inSpot('tens-row').length, 8);
          assert.equal(inSpot('ones-spot').length, 3);
          assert.equal(inSpot('trade-tray').length, 0);
          assert.equal(inSpot(null).length, 0);
        }
        if (qid === 'story-two-step-2') {
          assert.equal(inSpot('bench').length, 9, '6 trays + 3 unchanged singles stay on bench');
        }
        if (qid === 'story-hear-1') {
          assert.equal(inSpot('hundreds').length, 5);
          assert.equal(inSpot('tens').length, 1);
          assert.equal(inSpot('ones').length, 8);
        }
        if (qid === 'story-whole-1' || qid === 'story-whole-2') {
          assert.equal(inSpot('outline').length, 3);
          assert.ok(inSpot('outline').length < model.spots[0].capacity, 'outline capacity stays open at 3/4');
        }

        // Step-by-step Undo rollback matches every prior snapshot exactly!
        for (let i = replaySnapshots.length - 1; i >= 0; i -= 1) {
          const u = applyPropsOp(st, model, { op: 'undo' });
          assert.equal(u.ok, true, `${qid} undo ${i} failed`);
          assert.equal(propsStateSnapshotKey(st), replaySnapshots[i], `${qid} undo ${i} state mismatch`);
        }
        assert.equal(propsStateSnapshotKey(st), initialKey);

        // Re-run then Reset restores exact initial state
        for (const step of e.achievableSequence) applyPropsOp(st, model, step);
        const rst = applyPropsOp(st, model, { op: 'reset' });
        assert.equal(rst.ok, true);
        assert.equal(propsStateSnapshotKey(st), initialKey);
      }
    }
  }
  assert.equal(modesSeen.size, 7, 'expected all 7 interactionModes');
  assert.ok(opsSeen.has('move') && opsSeen.has('align-start') && opsSeen.has('compare-unmatched')
    && opsSeen.has('trade-ten-to-one') && opsSeen.has('open-ten-to-ones') && opsSeen.has('cover-toggle')
    && opsSeen.has('compare-overlay') && opsSeen.has('separate-join') && opsSeen.has('add-copy'));
});

test('Chad #5075 geometry: numeric unitSize drives 25-within-62 bracket, rejects 80-within-62, keeps nonzero covered base under +29, allows alt bench, zero hidden totals', () => {
  // 1) more-3a with label carrying NO "25" wording — numeric unitSize: 25 alone sets width!
  const more3a = map.questions.find((q) => q.questionId === 'story-more-3a');
  const markerNoText = more3a.movableItems.map((it) => (
    it.id === 'extra-marker' ? { ...it, label: 'Extra segment marker', unitSize: 25 } : it
  ));
  const model3a = deriveMovableModel(buildHelp({ ...more3a, movableItems: markerNoText }));
  const { doc } = makeDom();
  const tray3a = buildMovableTray(buildHelp({ ...more3a, movableItems: markerNoText }), doc);

  // Place extra-marker onto Red bench (62) via real button clicks
  const markerBtn = tray3a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'extra-marker');
  markerBtn.click();
  const redSpotBtn = tray3a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-red');
  redSpotBtn.click();
  const bracketEl = tray3a.querySelector('.story-bar-bracket');
  assert.ok(bracketEl, 'bracket visual rendered inside 62 bar');
  assert.equal(bracketEl.getAttribute('data-bracket-span'), '25');
  assert.equal(bracketEl.getAttribute('data-host-units'), '62');
  assert.equal(bracketEl.style.width, `${((25 / 62) * 100).toFixed(4)}%`);
  // Zero hidden endpoint (37) or extended sum (87) anywhere in visible text or ARIA!
  assert.equal(/\b(37|87)\b/.test(tray3a.fullText() + ' ' + tray3a.allAria()), false);

  // Alternative bench selection: return marker and place on cloth-covered Blue bench
  const placedMarker = tray3a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-placed-spot') === 'bench-red');
  placedMarker.click();
  const blueSpotBtn = tray3a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-blue');
  blueSpotBtn.click();
  assert.equal(tray3a.querySelector('#story-movable-status').textContent.includes('Blue bench'), true);

  // 2) OUT-OF-BOUNDS rejection (#5075 dimension-check): misleading "(25)" label with numeric unitSize: 80 inside 62 bar MUST BE REFUSED!
  const badMarker = more3a.movableItems.map((it) => (
    it.id === 'extra-marker' ? { ...it, label: 'Extra segment marker (25)', unitSize: 80 } : it
  ));
  const badGeo = computeBarGeometry(
    [
      { id: 'red-bar', label: 'Red bar (62)', unitSize: 62 },
      { id: 'extra-marker', label: 'Extra segment marker (25)', overlayMode: 'bracket-inside-bar', additive: false, unitSize: 80 },
    ],
    { id: 'bench-red', scaleMax: 90 },
  );
  assert.ok(badGeo.errors.includes('bracket-exceeds-host:extra-marker:80>62'));

  const badTray = buildMovableTray(buildHelp({ ...more3a, movableItems: badMarker }), doc);
  badTray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'extra-marker').click();
  badTray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-red').click();
  assert.equal(badTray.querySelector('.story-bar-bracket'), null, 'out-of-bounds 80-unit bracket must NOT render');
  assert.equal(badTray.querySelector('#story-movable-status').textContent, 'That marker does not fit inside this bar.');
  assert.equal(doc.activeElement.getAttribute('data-piece-id'), 'extra-marker', 'focus stays on rejected marker');

  // 3) more-2a: nonzero matching covered base (54) under external +29 tag, zero 83 leak, alternative bench open
  const more2a = map.questions.find((q) => q.questionId === 'story-more-2a');
  const tray2a = buildMovableTray(buildHelp(more2a), doc);
  tray2a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'extra-badge').click();
  tray2a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-blue').click();
  const cloth = tray2a.querySelector('.story-bar-cloth');
  assert.ok(cloth, 'cloth-covered bar rendered');
  assert.equal(cloth.getAttribute('data-masked'), 'true');
  assert.equal(cloth.getAttribute('data-covered-base-units'), '54', 'nonzero covered base matches Red 54');
  assert.equal(cloth.style.width, `${((54 / 90) * 100).toFixed(4)}%`);
  assert.equal(cloth.querySelector('.story-bar-extra-tag'), null, '+29 tag sits strictly outside .story-bar-cloth');
  assert.ok(tray2a.querySelector('.story-bar-cloth-group').querySelector('.story-bar-extra-tag'));
  assert.equal(/\b83\b/.test(tray2a.fullText() + ' ' + tray2a.allAria()), false);
  // Alternative bench choice works too
  tray2a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-placed-spot') === 'bench-blue').click();
  tray2a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-red').click();
  assert.equal(tray2a.querySelector('#story-movable-status').textContent.includes('Red bench'), true);
});

test('hear-1 global cap-24 Add guard refuses 25th token, supports remove-copy and Undo at cap 24', () => {
  const hear1 = map.questions.find((q) => q.questionId === 'story-hear-1');
  const { doc } = makeDom();
  const tray = buildMovableTray(buildHelp(hear1), doc);
  const clickAdd = (id) => tray.querySelector(`#story-add-${id}`).click();
  for (let i = 0; i < 9; i += 1) clickAdd('block-h');
  for (let i = 0; i < 9; i += 1) clickAdd('block-t');
  for (let i = 0; i < 4; i += 1) clickAdd('block-o');
  assert.equal(tray.querySelectorAll('.story-token').length, 24);
  // At cap 24, Add control remains in DOM with aria-disabled="true" and refuses 25th token
  const addO = tray.querySelector('#story-add-block-o');
  assert.equal(addO.getAttribute('aria-disabled'), 'true');
  addO.click();
  assert.equal(tray.querySelectorAll('.story-token').length, 24);
  assert.match(tray.querySelector('#story-movable-status').textContent, /Board is full \(24 pieces\)/);
  // Remove works at cap 24 -> 23, Undo restores exact 24, Add re-enables at 23
  tray.querySelector('#story-remove-block-o').click();
  assert.equal(tray.querySelectorAll('.story-token').length, 23);
  assert.equal(tray.querySelector('#story-add-block-o').getAttribute('aria-disabled'), null);
  tray.querySelector('#story-movable-undo').click();
  assert.equal(tray.querySelectorAll('.story-token').length, 24);
  assert.equal(tray.querySelector('#story-add-block-o').getAttribute('aria-disabled'), 'true');
});

test('composeStageDescription and renderedHelpPicture produce 0/240 exact, embedded, or sentence repeats and keep all indispensableGivens', () => {
  const byQ = new Map(map.questions.map((q) => [q.questionId, q]));
  let states = 0;
  for (const lid of ['m2-l04', 'm1-l01', 'm2-l01', 'm3-l05', 'm4-l03']) {
    const lesson = JSON.parse(gitShow('4d34dbc1', `content/lessons/grade-2/math/${lid}/v3/lesson.json`));
    for (const story of lesson.stories) {
      for (const sc of story.scenes) {
        if (!sc.miss) continue;
        const e = byQ.get(sc.action.questionId);
        for (const level of [1, 2, 3, 4]) {
          for (const live of [true, false]) {
            states += 1;
            const picture = (level >= 2 && sc.miss.pictureThatStays) || sc.miss.pictureAfterMiss;
            const scene = {
              art: { description: e.childSafeBaseArtOverride ?? sc.art.description },
              help: {
                level,
                stageMode: e.stageMode,
                art: { description: e.childSafeMissArtOverride ?? sc.miss.art.description },
                picture,
              },
            };
            const stageText = composeStageDescription(scene);
            const cueText = renderedHelpPicture(scene, stageText);
            if (cueText) {
              assert.notEqual(normDesc(stageText), normDesc(cueText));
              assert.equal(containsCue(stageText, cueText), false, `embedded cue on ${e.questionId} L${level}`);
              const stSet = sentenceSet(stageText);
              const repeats = splitSentences(cueText).filter((s) => stSet.has(normDesc(s)));
              assert.deepEqual(repeats, [], `repeated sentence on ${e.questionId} L${level}: ${repeats}`);
            }
            const combined = normDesc(`${stageText} ${cueText}`);
            for (const g of e.indispensableGivens) {
              assert.ok(combined.includes(normDesc(g)), `missing given "${g}" on ${e.questionId} L${level}`);
            }
            // Zero literal keyed answer leaks on two-step-1/2 (83, 63)
            if (e.questionId === 'story-two-step-1') assert.equal(/\b83\b/.test(combined), false);
            if (e.questionId === 'story-two-step-2') assert.equal(/\b63\b/.test(combined), false);
          }
        }
      }
    }
  }
  assert.equal(states, 240);
});

test('whole-1/2 4x4 grid keeps Add/Place open at 3/4, shows uncovered area without leaking "1 missing", full spots stay in DOM with aria-disabled', () => {
  const whole1 = map.questions.find((q) => q.questionId === 'story-whole-1');
  const { doc } = makeDom();
  const tray = buildMovableTray(buildHelp(whole1), doc);
  for (const id of ['piece-1', 'piece-2', 'piece-3']) {
    tray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === id).click();
    tray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'outline').click();
  }
  const grid = tray.querySelector('.story-area-grid');
  assert.equal(grid.getAttribute('data-grid'), '4x4');
  assert.equal(grid.getAttribute('data-unit-count'), '16');
  assert.equal(grid.getAttribute('data-region-count'), '4');
  assert.equal(grid.querySelectorAll('.story-grid-region').length, 4);
  assert.equal(grid.querySelectorAll('.story-grid-unit').length, 16, 'renders 16 underlying square units');
  assert.equal(grid.querySelectorAll('.is-filled').filter((n) => n.classes.has('story-grid-region')).length, 3);
  assert.equal(grid.querySelectorAll('.is-empty').filter((n) => n.classes.has('story-grid-region')).length, 1);
  assert.equal(grid.querySelectorAll('.is-empty').filter((n) => n.classes.has('story-grid-unit')).length, 4);
  assert.match(tray.querySelector('#story-movable-status').textContent, /Uncovered area remains inside the outline\./, 'live status announces uncovered area on placement');
  const outlineBtn = tray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'outline');
  assert.equal(outlineBtn.getAttribute('aria-disabled'), null, 'Add/Place button stays open at 3/4');
  const txt = tray.fullText();
  assert.match(txt, /Uncovered area remains inside the outline\./);
  assert.equal(/\bmissing\b|\bno\b/i.test(txt), false);

  // Full spot stays in DOM with aria-disabled="true" & keeps focus on selected piece
  const coins1 = map.questions.find((q) => q.questionId === 'story-coins-1');
  const cTray = buildMovableTray(buildHelp(coins1), doc);
  cTray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'q-1').click();
  cTray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'slot-1').click();
  const slot1 = cTray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'slot-1');
  assert.ok(slot1, 'full spot button stays in DOM');
  assert.equal(slot1.getAttribute('aria-disabled'), 'true');
  assert.match(slot1.getAttribute('aria-label'), /\(full, 1 of 1\)/);
  cTray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'd-1').click();
  cTray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'slot-1').click();
  assert.equal(doc.activeElement.getAttribute('data-piece-id'), 'd-1', 'focus stays on selected piece on full spot');
  assert.match(cTray.querySelector('#story-movable-status').textContent, /is full/);
});

test('§5.2 player integration: wrong retry (3->4) keeps tray placements, silent resume unlocks immediately at initialPlacements, Tab order & exit gate intact', async () => {
  const start1 = map.questions.find((q) => q.questionId === 'story-start-1');
  const { doc } = makeDom();
  const makePayload = (misses, justMissed) => ({
    lessonId: 'grade-2/math/m2-l04',
    version: 3,
    storyId: 'at-the-start',
    title: 'At the Start',
    sceneIndex: 1,
    sceneCount: 4,
    play: 1,
    canAnswer: true,
    clipsPending: true,
    ...(justMissed ? { result: 'not-yet' } : {}),
    scene: {
      id: 'scene-2',
      art: { description: 'The bin holds 15 gears. 8 more came in.' },
      narration: { speaker: 'guide', text: 'How many were there at the start?' },
      controls: misses >= 3 ? ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp'] : ['hearAgain', 'goToCheck'],
      action: { kind: 'question', solved: false, press: 'p1', question: { id: 'story-start-1', type: 'number-entry', prompt: 'How many?', data: {} } },
      help: {
        level: Math.min(misses, 3),
        hint: { speaker: 'guide', text: 'Let the gears roll out.' },
        say: justMissed && misses === 3 ? 'calm' : null,
        canMove: misses >= 3,
        movable: 'Gears, in and out of the bin',
        stageMode: start1.stageMode,
        interactionMode: start1.interactionMode,
        movableItems: start1.movableItems,
        spots: start1.spots,
        initialPlacements: start1.initialPlacements,
        operations: start1.operations,
        art: { description: 'The gears that came in roll out.' },
        picture: 'The gears that came in roll out.',
      },
    },
  });

  let mounted = null;
  const p = createStoryPlayer(makePayload(3, false), {
    doc,
    win: { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) },
    storage: null,
    mount: (n) => { mounted = n; },
    transport: {
      resolveClip: () => null,
      answer: async () => makePayload(4, true),
    },
  });

  // Silent resume (level 3, justMissed=false): unlocked immediately, empty status, all 4 controls present
  assert.equal(mounted.querySelector('#story-movable-status').textContent, '');
  assert.ok(mounted.querySelector('#story-go-check'));
  assert.ok(mounted.querySelector('#story-take-break'));
  assert.ok(mounted.querySelector('#story-ask-grownup'));
  assert.equal(mounted.querySelectorAll('.story-token').length, 15);
  assert.equal(mounted.querySelector('[data-spot-id="out-bin"]').querySelectorAll('.story-token').length, 0);

  // Move g-1 from in-bin -> out-bin
  mounted.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'g-1').click();
  mounted.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'out-bin').click();
  assert.equal(mounted.querySelector('[data-spot-id="out-bin"]').querySelectorAll('.story-token').length, 1);

  // Wrong retry (3 -> 4): placement MUST stay preserved with no extra calm line and focus restored (never BODY)!
  const input = mounted.querySelector('#story-number-input');
  input.value = '99';
  for (const fn of input.listeners.get('input') || []) fn({ target: input });
  doc.activeElement = null;
  await p.submitAnswer();
  assert.equal(mounted.querySelector('#story-calm-line'), null, 'no extra calm line at miss 4');
  assert.equal(mounted.querySelector('[data-spot-id="out-bin"]').querySelectorAll('.story-token').length, 1, 'placement preserved on wrong retry');
  assert.match(mounted.querySelector('#story-movable-status').textContent, /stayed where you put them/);
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-feedback', 'wrong retry restores focus to feedback heading');
  // Native button types and §5.2 Tab order: tray -> board -> controls (Undo/Reset) -> status
  const movable = mounted.querySelector('.story-movable');
  const orderClasses = movable.children.map((c) => c.getAttribute('class'));
  assert.ok(orderClasses.indexOf('story-movable-tray') < orderClasses.indexOf('story-movable-board'));
  assert.ok(orderClasses.indexOf('story-movable-board') < orderClasses.indexOf('story-movable-controls'));
  assert.ok(orderClasses.indexOf('story-movable-controls') < orderClasses.indexOf('story-movable-status'));
  assert.ok(movable.querySelectorAll('button').every((b) => b.getAttribute('type') === 'button'));
  p.destroy();
});

test('Open ten-tray button on placed tray splits into 10 single gears and Undo restores the tray (story-more-3b)', () => {
  const more3b = map.questions.find((q) => q.questionId === 'story-more-3b');
  const { doc } = makeDom();
  const tray = buildMovableTray(buildHelp(more3b), doc);
  const openBtn = tray.querySelectorAll('.story-op-open-token').find((b) => b.getAttribute('data-open-piece-id') === 'rt-6');
  assert.ok(openBtn, 'Open button rendered for placed ten-tray');
  openBtn.click();
  assert.equal(tray.querySelectorAll('.story-token').length, 18, '5 trays + 12 singles + 1 cover = 18 tokens');
  tray.querySelector('#story-movable-undo').click();
  assert.equal(tray.querySelectorAll('.story-token').length, 9, 'Undo restores original 6 trays + 2 singles + 1 cover');
});

test('PP1: equal-2 Overlay compares last-placed and explicitly selected wedges with real SVG paths, reversal, equality, and Undo', () => {
  const equal2 = map.questions.find((q) => q.questionId === 'story-equal-2');
  const { doc } = makeDom();
  const tray = buildMovableTray(buildHelp(equal2), doc);

  // Move C onto compare-mat -> Overlay compares C against A (NOT hardcoded B vs A!)
  tray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'slice-c').click();
  tray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'compare-mat').click();
  tray.querySelector('#story-op-overlay').click();
  assert.match(tray.querySelector('#story-movable-status').textContent, /Piece C .* extends past Piece A/);
  let svg = tray.querySelector('.story-wedge-svg');
  assert.ok(svg, 'real SVG wedge overlay rendered');
  assert.equal(svg.getAttribute('width'), '120');
  assert.equal(svg.getAttribute('height'), '120');
  assert.equal(svg.getAttribute('data-base-piece'), 'slice-a');
  assert.equal(svg.getAttribute('data-overlay-piece'), 'slice-c');
  assert.equal(svg.querySelectorAll('path').length, 2);
  assert.match(svg.getAttribute('aria-label'), /Piece C .* extends past Piece A/);
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-op-overlay', 'focus stays on Overlay');

  // Move D onto compare-mat -> Overlay compares D against A while A & B remain available!
  tray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'slice-d').click();
  tray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'compare-mat').click();
  tray.querySelector('#story-op-overlay').click();
  assert.match(tray.querySelector('#story-movable-status').textContent, /Piece D .* stops short of Piece A/);

  // Explicit equal comparison (Base: B, Compare: A) — exact same radius 52, apex (60,60), starting edge (60,8)!
  tray.querySelector('#story-ov-base-slice-b').click();
  tray.querySelector('#story-ov-cmp-slice-a').click();
  tray.querySelector('#story-op-overlay').click();
  assert.match(tray.querySelector('#story-movable-status').textContent, /Piece A .* edges line up with Piece B/);
  const eqSvg = tray.querySelector('.story-wedge-svg');
  const eqPaths = eqSvg.querySelectorAll('path').map((p) => p.getAttribute('d'));
  assert.equal(eqPaths[0], 'M 60 60 L 60 8 A 52 52 0 0 1 112.00 60.00 Z');
  assert.equal(eqPaths[1], eqPaths[0], 'equal wedges A and B must share identical radius 52, apex, and start edge');

  // Identical selection refusal (Base: A then Compare: A) must NEVER leave both pressed or silently draw D vs A!
  tray.querySelector('#story-ov-base-slice-a').click();
  assert.equal(tray.querySelector('#story-ov-base-slice-a').getAttribute('aria-pressed'), 'true');
  assert.equal(tray.querySelector('#story-ov-cmp-slice-a').getAttribute('aria-pressed'), 'false');
  assert.equal(tray.querySelector('#story-ov-cmp-slice-a').getAttribute('aria-disabled'), 'true');
  tray.querySelector('#story-ov-cmp-slice-a').click();
  assert.equal(tray.querySelector('#story-ov-cmp-slice-a').getAttribute('aria-pressed'), 'false');
  assert.match(tray.querySelector('#story-movable-status').textContent, /already the base piece/i);
  const pressedOverlay = tray.querySelectorAll('[data-overlay-role]').filter((b) => b.getAttribute('aria-pressed') === 'true');
  assert.deepEqual(pressedOverlay.map((b) => b.getAttribute('id')), ['story-ov-base-slice-a']);
  tray.querySelector('#story-op-overlay').click();
  assert.match(tray.querySelector('#story-movable-status').textContent, /Pick a different compare piece first\./);
  // Prior valid SVG (B vs A) stays untouched — never silently substitutes D vs A!
  assert.equal(tray.querySelector('.story-wedge-svg').getAttribute('data-base-piece'), 'slice-b');
  assert.equal(tray.querySelector('.story-wedge-svg').getAttribute('data-overlay-piece'), 'slice-a');
  // Direct op call also refuses identical base and compare items
  const eqModel = deriveMovableModel(buildHelp(equal2));
  const eqSt = createPropsState(eqModel);
  const selfRes = applyPropsOp(eqSt, eqModel, { op: 'compare-overlay', baseItemId: 'slice-a', overlayItemId: 'slice-a' });
  assert.equal(selfRes.ok, false);
  // Responsive CSS rule avoids phone mat overflow
  const css = fs.readFileSync(path.join(REPO_ROOT, 'site/css/story-player.css'), 'utf8');
  assert.match(css, /\.story-wedge-svg\s*\{[^}]*width:\s*min\(120px,\s*100%\)/s);

  // Explicit distinct reversal (Base: C, Compare: A)
  tray.querySelector('#story-ov-base-slice-c').click();
  tray.querySelector('#story-ov-cmp-slice-a').click();
  tray.querySelector('#story-op-overlay').click();
  assert.match(tray.querySelector('#story-movable-status').textContent, /Piece A .* stops short of Piece C/);

  // Undo restores previous overlay (A edges line up with B)
  tray.querySelector('#story-movable-undo').click();
  svg = tray.querySelector('.story-wedge-svg');
  assert.equal(svg.getAttribute('data-base-piece'), 'slice-b');
  assert.equal(svg.getAttribute('data-overlay-piece'), 'slice-a');
  // Never announce a count of unequal pieces
  assert.equal(/2\s+(?:pieces?|slices?)\s+do\s+not\s+match/i.test(tray.fullText()), false);
});

test('PP2: more-1a scaled rows, external +29 tag outside cloth, more-3a bracket ARIA, more-money-1 cumulative price bar, CSS common-origin rule', () => {
  const css = fs.readFileSync(path.join(REPO_ROOT, 'site/css/story-player.css'), 'utf8');
  assert.match(css, /\.story-movable-board\[data-aligned="true"\]\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);

  const { doc } = makeDom();
  // more-1a common-scale tray+gear rows (60 units) kept adjacent in .story-compare-rows with zero tokens between them
  const more1a = map.questions.find((q) => q.questionId === 'story-more-1a');
  const t1a = buildMovableTray(buildHelp(more1a), doc);
  const cmpStrip = t1a.querySelector('.story-compare-rows');
  assert.ok(cmpStrip, 'dedicated adjacent comparison strip rendered for more-1a');
  assert.equal(cmpStrip.querySelectorAll('.story-token').length, 0, 'no token buttons placed between Blue and Red rows');
  const rows = cmpStrip.querySelectorAll('.story-unit-row');
  assert.equal(rows.length, 2, 'Blue and Red scaled unit rows rendered adjacently');
  assert.equal(rows[0].querySelectorAll('.story-unit-seg').length, 12);
  assert.equal(rows[1].querySelectorAll('.story-unit-seg').length, 7);
  // Stop, Undo, and Reset MUST clear .is-aligned on all 4 alignable scenes (more-1a, more-1b, more-2a, more-3a)!
  for (const qid of ['story-more-1a', 'story-more-1b', 'story-more-2a', 'story-more-3a']) {
    const q = map.questions.find((x) => x.questionId === qid);
    const t = buildMovableTray(buildHelp(q), doc);
    const boardEl = t.querySelector('.story-movable-board');
    assert.equal(boardEl.classes.has('is-aligned'), false, `${qid} initially unaligned`);
    t.querySelector('#story-op-align').click();
    assert.equal(boardEl.classes.has('is-aligned'), true, `${qid} aligned ON`);
    assert.equal(boardEl.getAttribute('data-aligned'), 'true');
    t.querySelector('#story-op-align').click();
    assert.equal(boardEl.classes.has('is-aligned'), false, `${qid} Stop clears .is-aligned`);
    assert.equal(boardEl.getAttribute('data-aligned'), 'false');
    t.querySelector('#story-movable-undo').click();
    assert.equal(boardEl.classes.has('is-aligned'), true, `${qid} Undo restores aligned ON`);
    t.querySelector('#story-movable-undo').click();
    assert.equal(boardEl.classes.has('is-aligned'), false, `${qid} Undo clears .is-aligned`);
    t.querySelector('#story-op-align').click();
    t.querySelector('#story-movable-reset').click();
    assert.equal(boardEl.classes.has('is-aligned'), false, `${qid} Reset clears .is-aligned`);
    assert.equal(boardEl.getAttribute('data-aligned'), 'false');
  }

  // more-2a: +29 tag is a SIBLING strictly OUTSIDE .story-bar-cloth (NOT nested inside cloth!)
  const more2a = map.questions.find((q) => q.questionId === 'story-more-2a');
  const t2a = buildMovableTray(buildHelp(more2a), doc);
  t2a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'extra-badge').click();
  t2a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-blue').click();
  const cloth = t2a.querySelector('.story-bar-cloth');
  assert.equal(cloth.querySelector('.story-bar-extra-tag'), null, '+29 tag must NOT be nested inside .story-bar-cloth');
  const clothGroup = t2a.querySelector('.story-bar-cloth-group');
  assert.ok(clothGroup.querySelector('.story-bar-cloth') && clothGroup.querySelector('.story-bar-extra-tag'), 'cloth and +29 tag are siblings');

  // more-3a bracket accessible text exposes inside relationship without 37/87
  const more3a = map.questions.find((q) => q.questionId === 'story-more-3a');
  const items3a = more3a.movableItems.map((it) => (it.id === 'extra-marker' ? { ...it, unitSize: 25 } : it));
  const t3a = buildMovableTray(buildHelp({ ...more3a, movableItems: items3a }), doc);
  t3a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'extra-marker').click();
  t3a.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'bench-red').click();
  const br = t3a.querySelector('.story-bar-bracket');
  assert.match(br.getAttribute('aria-label'), /inside the 62 bar/);
  assert.equal(/\b(37|87)\b/.test(t3a.fullText() + ' ' + t3a.allAria()), false);

  // more-money-1 cumulative $54 price bar fill across Add, Remove, Undo, Reset
  const money1 = map.questions.find((q) => q.questionId === 'story-more-money-1');
  const tm = buildMovableTray(buildHelp(money1), doc);
  assert.equal(tm.querySelector('.story-price-fill').style.width, `${((30 / 54) * 100).toFixed(4)}%`);
  tm.querySelector('#story-add-outline-10').click();
  tm.querySelector('#story-add-outline-10').click();
  for (let i = 0; i < 4; i += 1) tm.querySelector('#story-add-outline-1').click();
  assert.equal(tm.querySelector('.story-price-fill').style.width, '100.0000%');
  assert.equal(/\b24\b/.test(tm.fullText() + ' ' + tm.allAria()), false);
  tm.querySelector('#story-remove-outline-1').click();
  assert.equal(tm.querySelector('.story-price-fill').style.width, `${((53 / 54) * 100).toFixed(4)}%`);
  tm.querySelector('#story-movable-undo').click();
  assert.equal(tm.querySelector('.story-price-fill').style.width, '100.0000%');
  tm.querySelector('#story-movable-reset').click();
  assert.equal(tm.querySelector('.story-price-fill').style.width, `${((30 / 54) * 100).toFixed(4)}%`);
});

test('PP3: more-3b grouped cover covers whole covered-end + future moves; name-1/2 draw flush/spaced cracker rectangles with subordinate units', () => {
  const { doc } = makeDom();
  const more3b = map.questions.find((q) => q.questionId === 'story-more-3b');
  const t3b = buildMovableTray(buildHelp(more3b), doc);
  // Move cover-25 and rt-1 into covered-end, slide cover ON, then move rt-2 in -> entire group covered!
  for (const id of ['cover-25', 'rt-1']) {
    t3b.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === id).click();
    t3b.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'covered-end').click();
  }
  t3b.querySelector('#story-op-cover').click();
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-op-cover', 'focus restored on Cover');
  const covSpot = () => t3b.querySelector('[data-spot-id="covered-end"]');
  assert.equal(covSpot().getAttribute('data-covered'), 'true');
  assert.match(covSpot().fullText(), /Covered group/);
  assert.ok(covSpot().querySelectorAll('.story-token').every((b) => b.classes.has('is-covered')));
  // Moving another piece in later inherits covered styling & text
  t3b.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'rt-2').click();
  t3b.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'covered-end').click();
  assert.ok(covSpot().querySelectorAll('.story-token').every((b) => b.classes.has('is-covered')));
  assert.match(covSpot().querySelectorAll('.story-token')[0].getAttribute('aria-label'), /under cover/);
  // Lift cover restores entire group
  t3b.querySelector('#story-op-cover').click();
  assert.equal(covSpot().getAttribute('data-covered'), null);
  assert.ok(covSpot().querySelectorAll('.story-token').every((b) => !b.classes.has('is-covered')));

  // PP3: Early cover toggle BEFORE placing cloth -> place cloth on Red bench -> Lift clears ALL spots!
  const te = buildMovableTray(buildHelp(more3b), doc);
  te.querySelector('#story-op-cover').click();
  assert.equal(te.querySelector('[data-spot-id="covered-end"]').getAttribute('data-covered'), 'true');
  te.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'cover-25').click();
  te.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'red-bench').click();
  assert.equal(te.querySelector('[data-spot-id="covered-end"]').getAttribute('data-covered'), null, 'cover migrated off covered-end');
  assert.equal(te.querySelector('[data-spot-id="red-bench"]').getAttribute('data-covered'), 'true', 'cover followed cloth to red-bench');
  te.querySelector('#story-op-cover').click();
  assert.equal(te.querySelectorAll('.is-covered').length, 0, 'Lift clears every covered spot and token after early toggle');
  assert.equal(te.querySelector('#story-op-cover').textContent, 'Slide cover on');
  // Undo restores red-bench cover, Undo again restores tray + covered-end cover, Reset clears all
  te.querySelector('#story-movable-undo').click();
  assert.equal(te.querySelector('[data-spot-id="red-bench"]').getAttribute('data-covered'), 'true');
  assert.equal(te.querySelector('[data-spot-id="covered-end"]').getAttribute('data-covered'), null);
  te.querySelector('#story-movable-undo').click();
  assert.equal(te.querySelector('[data-spot-id="covered-end"]').getAttribute('data-covered'), 'true');
  assert.equal(te.querySelector('[data-spot-id="red-bench"]').getAttribute('data-covered'), null);
  te.querySelector('#story-movable-reset').click();
  assert.equal(te.querySelectorAll('.is-covered').length, 0);
  // Returning covered cloth to tray clears cover cleanly
  te.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'cover-25').click();
  te.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'red-bench').click();
  te.querySelector('#story-op-cover').click();
  assert.equal(te.querySelector('[data-spot-id="red-bench"]').getAttribute('data-covered'), 'true');
  te.querySelectorAll('.story-token').find((b) => b.getAttribute('data-placed-spot') === 'red-bench' && b.getAttribute('data-piece-id') === 'cover-25').click();
  assert.equal(te.querySelectorAll('.is-covered').length, 0, 'returning covered cloth lifts cover with no ghost group');

  // PP3: whole-1 & whole-2 render ZERO unrelated 1/4 .story-bar-track elements before or after moves!
  for (const wqId of ['story-whole-1', 'story-whole-2']) {
    const wq = map.questions.find((x) => x.questionId === wqId);
    const tw = buildMovableTray(buildHelp(wq), doc);
    assert.equal(tw.querySelectorAll('.story-bar-track').length, 0, `${wqId} initial has no stray bar track`);
    if (wqId === 'story-whole-1') {
      for (const pid of ['piece-1', 'piece-2', 'piece-3']) {
        tw.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === pid).click();
        tw.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'outline').click();
      }
      assert.equal(tw.querySelectorAll('.story-bar-track').length, 0, `${wqId} after moves has no stray bar track`);
    }
    assert.equal(tw.querySelectorAll('.story-grid-unit').length, 16);
  }

  // name-1 & name-2 flush / separated cracker rectangles with inner square units (4+4 and 2+2+2)
  for (const [qid, expectedUnits] of [['story-name-1', [4, 4]], ['story-name-2', [2, 2, 2]]]) {
    const q = map.questions.find((x) => x.questionId === qid);
    const tn = buildMovableTray(buildHelp(q), doc);
    assert.equal(tn.querySelector('.story-cracker-row').getAttribute('data-layout'), 'joined');
    assert.deepEqual(
      tn.querySelectorAll('.story-cracker-piece').map((p) => p.querySelectorAll('.story-cracker-unit').length),
      expectedUnits,
    );
    tn.querySelector('#story-op-separate-join').click();
    assert.equal(tn.querySelector('.story-cracker-row').getAttribute('data-layout'), 'apart');
    assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-op-separate-join', 'focus restored on Space apart');
  }
});

test('PP4 & PP5: non-full accessible names omit computed counts after moves; focus restored across refused clicks, Remove, and last Undo', () => {
  const { doc } = makeDom();
  const start1 = map.questions.find((q) => q.questionId === 'story-start-1');
  const ts = buildMovableTray(buildHelp(start1), doc);
  for (let i = 1; i <= 8; i += 1) {
    ts.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === `g-${i}`).click();
    ts.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'out-bin').click();
  }
  const axStart = ts.querySelectorAll('.story-spot-btn').map((b) => b.getAttribute('aria-label'));
  assert.ok(axStart.every((lbl) => !/\(\d+ here\)/.test(lbl)), `computed count leaked in AX: ${axStart}`);
  assert.equal(/\b7\b/.test(axStart.join(' ')), false, 'answer 7 must not appear in accessible spot names');

  const build1 = map.questions.find((q) => q.questionId === 'story-build-1');
  const tb = buildMovableTray(buildHelp(build1), doc);
  for (let i = 1; i <= 4; i += 1) {
    tb.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === `h-${i}`).click();
    tb.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'hundreds').click();
  }
  const axBuild = tb.querySelectorAll('.story-spot-btn').map((b) => b.getAttribute('aria-label'));
  assert.ok(axBuild.every((lbl) => !/\(\d+ here\)/.test(lbl)), `computed count leaked in AX: ${axBuild}`);
  assert.equal(/\b4\b/.test(axBuild.join(' ')), false, 'answer 4 must not appear in accessible spot names');

  // PP5: Refused Highlight click, Remove click, and last Undo keep focus on valid interactive controls (never null/BODY!)
  const more1b = map.questions.find((q) => q.questionId === 'story-more-1b');
  const t1b = buildMovableTray(buildHelp(more1b), doc);
  t1b.querySelector('#story-op-unmatched').click();
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-op-unmatched', 'refused Highlight keeps focus');

  const hear1 = map.questions.find((q) => q.questionId === 'story-hear-1');
  const th = buildMovableTray(buildHelp(hear1), doc);
  th.querySelector('#story-add-block-h').click();
  th.querySelector('#story-remove-block-h').click();
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-remove-block-h', 'Remove keeps focus');
  // Undo back to empty history -> focus moves off disabled Undo onto Reset or an enabled control!
  th.querySelector('#story-movable-undo').click();
  th.querySelector('#story-movable-undo').click();
  assert.equal(th.querySelector('#story-movable-undo').disabled, true);
  assert.ok(doc.activeElement && doc.activeElement.disabled !== true, 'last Undo moves focus to enabled control');

  // PP5: Moving a structured piece focuses the MOVED piece itself (never unrelated loose piece!)
  const zero1 = map.questions.find((q) => q.questionId === 'story-zero-1');
  const tz = buildMovableTray(buildHelp(zero1), doc);
  tz.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'digit-4').click();
  tz.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'hundreds').click();
  assert.equal(doc.activeElement?.getAttribute?.('data-piece-id'), 'digit-4', 'zero-1 placing 4 focuses 4, not 0');
  assert.equal(doc.activeElement?.getAttribute?.('data-placed-spot'), 'hundreds');
  tz.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'digit-0').click();
  tz.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'tens').click();
  assert.equal(doc.activeElement?.getAttribute?.('data-piece-id'), 'digit-0');

  const coins1 = map.questions.find((q) => q.questionId === 'story-coins-1');
  const tc = buildMovableTray(buildHelp(coins1), doc);
  tc.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'q-1').click();
  tc.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === 'slot-1').click();
  assert.equal(doc.activeElement?.getAttribute?.('data-piece-id'), 'q-1', 'coins-1 placing Quarter focuses Quarter');

  // PP5: more-2a Undo after selecting note-card and returning blue-cloth focuses blue-cloth (NOT note-card!)
  const more2a = map.questions.find((q) => q.questionId === 'story-more-2a');
  const t2a = buildMovableTray(buildHelp(more2a), doc);
  t2a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === 'note-card').click();
  t2a.querySelectorAll('.story-token').find((b) => b.getAttribute('data-placed-spot') === 'bench-blue' && b.getAttribute('data-piece-id') === 'blue-cloth').click();
  assert.equal(doc.activeElement?.getAttribute?.('data-piece-id'), 'blue-cloth', 'returning cloth focuses cloth');
  t2a.querySelector('#story-movable-undo').click();
  assert.equal(doc.activeElement?.getAttribute?.('data-piece-id'), 'blue-cloth', 'Undo restores focus to blue-cloth, not old note-card selection');
  assert.equal(doc.activeElement?.getAttribute?.('data-placed-spot'), 'bench-blue');
});

// ---------- #5120: the two cases left open at 767a503b ----------

const pieceBtn = (tray, id) => tray.querySelectorAll('.story-token').find((b) => b.getAttribute('data-piece-id') === id);
const spotBtnOf = (tray, id) => tray.querySelectorAll('.story-spot-btn').find((b) => b.getAttribute('data-spot-id') === id);
const statusOf = (tray) => tray.querySelector('#story-movable-status').textContent;
const pressedRoles = (tray) => tray.querySelectorAll('[data-overlay-role]')
  .filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('id')).sort();
// The way a child moves a piece: a piece in a spot goes back to the tray first, which also picks it up, and
// then it is placed. A piece already in the tray is picked up and placed.
const carry = (tray, id, spot) => {
  if (pieceBtn(tray, id).getAttribute('data-placed-spot')) pieceBtn(tray, id).click();
  if (pieceBtn(tray, id).getAttribute('aria-pressed') !== 'true') pieceBtn(tray, id).click();
  spotBtnOf(tray, spot).click();
};

test('#5120 PP1: with the base piece gone, Overlay asks for a base and the chosen compare piece keeps its role', () => {
  const equal2 = map.questions.find((q) => q.questionId === 'story-equal-2');
  const { doc } = makeDom();
  const session = {};
  const tray = buildMovableTray(buildHelp(equal2), doc, session);
  const svgOf = () => tray.querySelector('.story-wedge-svg');

  // The review's steps: C beside A and B, Base A and Compare B, Overlay.
  carry(tray, 'slice-c', 'compare-mat');
  tray.querySelector('#story-ov-base-slice-a').click();
  tray.querySelector('#story-ov-cmp-slice-b').click();
  tray.querySelector('#story-op-overlay').click();
  assert.match(statusOf(tray), /^Piece B \(3 berries\) edges line up with Piece A \(3 berries\)\.$/);
  // A goes back to the tray. Its role goes with it, and the picture of A and B goes too.
  pieceBtn(tray, 'slice-a').click();
  assert.deepEqual(pressedRoles(tray), ['story-ov-cmp-slice-b'], 'B is still the compare piece; no piece is the base');
  assert.equal(svgOf(), null);
  // Compare B again. The child is told the base is missing, and B is the compare piece.
  tray.querySelector('#story-ov-cmp-slice-b').click();
  assert.equal(statusOf(tray), `Compare piece set to Piece B (3 berries). ${NEEDS_BASE}`);
  assert.deepEqual(pressedRoles(tray), ['story-ov-cmp-slice-b']);
  const before = propsStateSnapshotKey(session.state);
  const steps = session.state.history.length;
  // Overlay asks. It makes no piece the base, changes no role, draws nothing and adds nothing to Undo.
  assert.equal(tray.querySelector('#story-op-overlay').getAttribute('aria-disabled'), 'true');
  tray.querySelector('#story-op-overlay').click();
  assert.equal(statusOf(tray), NEEDS_BASE);
  assert.deepEqual(pressedRoles(tray), ['story-ov-cmp-slice-b']);
  assert.equal(propsStateSnapshotKey(session.state), before);
  assert.equal(session.state.history.length, steps);
  assert.equal(svgOf(), null);
  assert.equal(doc.activeElement?.getAttribute?.('id'), 'story-op-overlay', 'focus stays on Overlay');
  // The child picks the base. B is compared with it, in the direction that was chosen.
  tray.querySelector('#story-ov-base-slice-c').click();
  assert.equal(statusOf(tray), 'Base piece set to Piece C (4 berries).');
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-c', 'story-ov-cmp-slice-b']);
  assert.equal(tray.querySelector('#story-op-overlay').getAttribute('aria-disabled'), null);
  tray.querySelector('#story-op-overlay').click();
  assert.match(statusOf(tray), /^Piece B \(3 berries\) stops short of Piece C \(4 berries\)\.$/);
  assert.deepEqual([svgOf().getAttribute('data-base-piece'), svgOf().getAttribute('data-overlay-piece')], ['slice-c', 'slice-b']);
  assert.match(svgOf().getAttribute('aria-label'), /Piece B .* stops short of Piece C/);
  // Undo takes the picture away and leaves both chosen roles.
  tray.querySelector('#story-movable-undo').click();
  assert.equal(svgOf(), null);
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-c', 'story-ov-cmp-slice-b']);
  // Undo again brings A back as it was: the base, with B compared.
  tray.querySelector('#story-movable-undo').click();
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-a', 'story-ov-cmp-slice-b']);
  assert.deepEqual([svgOf().getAttribute('data-base-piece'), svgOf().getAttribute('data-overlay-piece')], ['slice-a', 'slice-b']);

  // The other role. The compare piece leaves: the base stays the base, and Overlay compares another piece with it.
  carry(tray, 'slice-d', 'compare-mat');
  tray.querySelector('#story-ov-cmp-slice-c').click();
  pieceBtn(tray, 'slice-c').click();
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-a']);
  tray.querySelector('#story-op-overlay').click();
  assert.match(statusOf(tray), /^Piece D \(2 berries\) stops short of Piece A \(3 berries\)\.$/);
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-a', 'story-ov-cmp-slice-d']);

  // A piece placed while the base is missing never turns the compare piece into the base.
  pieceBtn(tray, 'slice-a').click();
  pieceBtn(tray, 'slice-b').click();
  assert.deepEqual(pressedRoles(tray), ['story-ov-cmp-slice-d'], 'only D is on the mat, as the compare piece');
  carry(tray, 'slice-c', 'compare-mat');
  assert.deepEqual(pressedRoles(tray), ['story-ov-cmp-slice-c'], 'D is not made the base; the piece just placed is compared');
  tray.querySelector('#story-op-overlay').click();
  assert.equal(statusOf(tray), NEEDS_BASE);
  // A piece on the mat with no role may still take the missing base.
  carry(tray, 'slice-a', 'compare-mat');
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-d', 'story-ov-cmp-slice-a']);

  // Reset is the start again.
  tray.querySelector('#story-movable-reset').click();
  assert.deepEqual(pressedRoles(tray), ['story-ov-base-slice-a']);
  assert.equal(svgOf(), null);
  tray.querySelector('#story-op-overlay').click();
  assert.match(statusOf(tray), /^Piece B \(3 berries\) edges line up with Piece A \(3 berries\)\.$/);

  // The machine alone: a base that leaves the mat for another spot gives its role up too.
  const model = deriveMovableModel(buildHelp(equal2));
  const st = createPropsState(model);
  applyPropsOp(st, model, { op: 'move', itemId: 'slice-c', to: 'compare-mat' });
  assert.equal(overlayBaseOnMat(st, model)?.id, 'slice-a');
  applyPropsOp(st, model, { op: 'move', itemId: 'slice-a', to: 'side-pile' });
  assert.equal(overlayBaseOnMat(st, model), null);
  assert.deepEqual([st.overlayBaseId, st.overlayCompareId], [null, 'slice-c']);
  const asked = applyPropsOp(st, model, { op: 'compare-overlay' });
  assert.deepEqual([asked.ok, asked.reason, asked.message], [false, 'needs-base', NEEDS_BASE]);
  assert.deepEqual([st.overlayBaseId, st.overlayCompareId, st.overlays.length], [null, 'slice-c', 0]);
});

test('#5120 PP1: in every state a child can reach on the two pie scenes, no piece changes role unless the child acts on it', () => {
  const sizeOf = { 'slice-a': 3, 'slice-b': 3, 'slice-c': 4, 'slice-d': 2 };
  for (const qid of ['story-equal-1', 'story-equal-2']) {
    const q = map.questions.find((x) => x.questionId === qid);
    const help = buildHelp(q);
    const model = deriveMovableModel(help);
    const ids = model.pieces.map((piece) => piece.id);
    const DEPTH = Number(process.env.OVERLAY_DEPTH ?? 1);
    // A state here is where the pieces are, the roles, and the last comparisons made (DEPTH of them). Undo is left out of
    // the walk (it only goes back to a state already walked) and so is the piece picked up from the tray.
    const trimmed = (st) => { const c = clonePropsState(st); c.overlays = c.overlays.slice(-DEPTH); c.selectedPieceId = null; c.history = []; return c; };
    const start = trimmed(createPropsState(model));
    const seen = new Set([propsStateSnapshotKey(start)]);
    const queue = [start];
    let moves = 0; let refusals = 0; let comparisons = 0; let askedForBase = 0;
    while (queue.length > 0) {
      const from = queue.shift();
      // What can be pressed in this state.
      const { doc } = makeDom();
      const probe = buildMovableTray(help, doc, { state: trimmed(from) });
      const actions = [];
      for (const b of probe.querySelectorAll('.story-token')) {
        const id = b.getAttribute('data-piece-id');
        if (b.getAttribute('data-placed-spot')) actions.push({ kind: 'back', id });
        else for (const s of model.spots) actions.push({ kind: 'place', id, spot: s.id });
      }
      for (const b of probe.querySelectorAll('[data-overlay-role]')) actions.push({ kind: b.getAttribute('data-overlay-role'), id: b.getAttribute('data-wedge-id') });
      actions.push({ kind: 'overlay' });
      for (const action of actions) {
        const dom = makeDom();
        const session = { state: trimmed(from) };
        const tray = buildMovableTray(help, dom.doc, session);
        const st = session.state;
        const was = { key: propsStateSnapshotKey(st), base: st.overlayBaseId, compare: st.overlayCompareId, baseOnMat: overlayBaseOnMat(st, model)?.id ?? null, pressed: pressedRoles(tray), steps: st.history.length };
        const overlayOff = tray.querySelector('#story-op-overlay').getAttribute('aria-disabled') === 'true';
        if (action.kind === 'back') pieceBtn(tray, action.id).click();
        else if (action.kind === 'place') { pieceBtn(tray, action.id).click(); spotBtnOf(tray, action.spot).click(); }
        else if (action.kind === 'base') tray.querySelector(`#story-ov-base-${action.id}`).click();
        else if (action.kind === 'compare') tray.querySelector(`#story-ov-cmp-${action.id}`).click();
        else tray.querySelector('#story-op-overlay').click();
        moves += 1;
        st.selectedPieceId = null;
        const where = `${qid} ${JSON.stringify(action)} from ${was.key}`;
        const mat = model.spots.find((s) => s.role === 'overlay-stack').id;
        const onMat = (id) => st.spotOf.get(id) === mat;
        // 1. A role is held only by a piece on the mat, and never both roles by one piece.
        if (st.overlayBaseId) assert(onMat(st.overlayBaseId), `base off the mat: ${where}`);
        if (st.overlayCompareId) assert(onMat(st.overlayCompareId), `compare off the mat: ${where}`);
        assert(!st.overlayBaseId || st.overlayBaseId !== st.overlayCompareId, `one piece in both roles: ${where}`);
        // 2. What is shown as pressed is the state.
        assert.deepEqual(pressedRoles(tray), [st.overlayBaseId && `story-ov-base-${st.overlayBaseId}`, st.overlayCompareId && `story-ov-cmp-${st.overlayCompareId}`].filter(Boolean).sort(), `pressed controls differ from the roles: ${where}`);
        // 3. A piece goes from one role to the other only by its own button.
        for (const id of ids) {
          if (was.compare === id && st.overlayBaseId === id) assert(action.kind === 'base' && action.id === id, `compare piece made the base: ${where}`);
          if (was.base === id && st.overlayCompareId === id) assert.fail(`base piece made the compare piece: ${where}`);
          // A piece that is not acted on gains the base only when it held no role and the base was missing.
          if (st.overlayBaseId === id && was.base !== id && action.id !== id) assert(action.kind === 'place' && was.baseOnMat === null && was.compare !== id, `base handed to a piece not acted on: ${where}`);
        }
        if (action.kind === 'overlay') {
          const said = statusOf(tray);
          const svg = tray.querySelector('.story-wedge-svg');
          if (propsStateSnapshotKey(st) === was.key && st.history.length === was.steps) {
            // 4. A refusal changes nothing, was shown as not ready, and with no base on the mat it asks for one.
            refusals += 1;
            assert(overlayOff, `Overlay refused while shown as ready: ${where}`);
            if (was.baseOnMat === null && ids.filter(onMat).length >= 2) { askedForBase += 1; assert.equal(said, NEEDS_BASE, where); }
            assert.deepEqual(pressedRoles(tray), was.pressed, where);
          } else {
            // 5. A comparison keeps every role that was held, and shows and says exactly those two pieces.
            comparisons += 1;
            assert(!overlayOff, `Overlay worked while shown as not ready: ${where}`);
            assert.equal(st.overlayBaseId, was.baseOnMat, `Overlay changed the base: ${where}`);
            assert(was.baseOnMat, `Overlay chose a base itself: ${where}`);
            if (was.compare) assert.equal(st.overlayCompareId, was.compare, `Overlay changed the compare piece: ${where}`);
            assert.deepEqual([svg.getAttribute('data-base-piece'), svg.getAttribute('data-overlay-piece')], [st.overlayBaseId, st.overlayCompareId], where);
            const b = st.tokens.get(st.overlayBaseId); const o = st.tokens.get(st.overlayCompareId);
            const fit = sizeOf[o.id] > sizeOf[b.id] ? 'extends past' : sizeOf[o.id] < sizeOf[b.id] ? 'stops short of' : 'edges line up with';
            assert.equal(said, `${o.label} ${fit} ${b.label}.`, where);
          }
        } else if (action.kind === 'base' || action.kind === 'compare') {
          // 6. A role button changes roles only. It moves nothing and adds nothing to Undo.
          assert.equal(st.history.length, was.steps, where);
          assert.deepEqual([...st.spotOf], [...trimmed(from).spotOf], where);
        }
        const next = trimmed(st);
        const key = propsStateSnapshotKey(next);
        if (!seen.has(key)) { seen.add(key); queue.push(next); }
      }
    }
    console.log(`${qid}: ${seen.size} states, ${moves} presses, ${comparisons} comparisons, ${refusals} Overlay refusals, ${askedForBase} of them asking for a base`);
    assert(seen.size > 500 && comparisons > 100 && askedForBase > 10, 'the walk reached the states it is for');
  }
});

test('#5120 PP2: a row longer than the scale goes on in a line below, at the same scale, with nothing cut off', () => {
  // The layout alone.
  const total = (line) => line.reduce((sum, seg) => sum + seg.units, 0);
  const blue = [10, 10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1];
  assert.deepEqual(layoutScaledRow([], 60), [[]]);
  assert.deepEqual(layoutScaledRow(blue, 60).map(total), [57]);
  assert.deepEqual(layoutScaledRow([...blue, 1, 1, 1], 60).map(total), [60], 'an exact fit is one full line, with no empty line after it');
  assert.deepEqual(layoutScaledRow([...blue, 1, 1, 1, 1], 60).map(total), [60, 1], 'the first unit past the scale starts the next line');
  const withTen = layoutScaledRow([...blue, 10], 60);
  assert.deepEqual(withTen.map(total), [60, 7]);
  assert.deepEqual([withTen[0].at(-1), withTen[1][0]], [{ index: 12, units: 3, part: 1, parts: 2 }, { index: 12, units: 7, part: 2, parts: 2 }], 'the ten that crosses the end is drawn in two parts');
  assert.deepEqual(layoutScaledRow([...blue, 10, 10], 60).map(total), [60, 17]);
  assert.deepEqual(layoutScaledRow([...blue, 10, 10, 10, 1, 1, 1, 1], 60).map(total), [60, 31], 'all 19 pieces on one bench');
  assert.deepEqual(layoutScaledRow([130], 60).map(total), [60, 60, 10]);
  // Any order of any of the 19 pieces: every unit is drawn once, and every line but the last is full.
  let seed = 5120;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let run = 0; run < 2000; run += 1) {
    const pieces = [...blue, 10, 10, 10, 1, 1, 1, 1].filter(() => rand() < 0.7).sort(() => rand() - 0.5);
    const lines = layoutScaledRow(pieces, 60);
    const sum = pieces.reduce((a, b) => a + b, 0);
    assert.equal(lines.map(total).reduce((a, b) => a + b, 0), sum);
    assert.equal(lines.length, Math.max(1, Math.ceil(sum / 60)));
    lines.forEach((line, i) => assert.equal(total(line), i < lines.length - 1 ? 60 : sum - 60 * (lines.length - 1)));
    pieces.forEach((size, index) => assert.equal(lines.flat().filter((seg) => seg.index === index).reduce((a, seg) => a + seg.units, 0), size));
  }

  // The page. Each line is read as the units drawn on it: every piece spans that many of the 60 equal columns.
  const more1a = map.questions.find((q) => q.questionId === 'story-more-1a');
  const { doc } = makeDom();
  const tray = buildMovableTray(buildHelp(more1a), doc);
  const rows = () => Object.fromEntries(tray.querySelectorAll('.story-compare-row').map((row) => [row.getAttribute('data-compare-spot'),
    row.querySelectorAll('.story-bar-track').map((track) => track.querySelectorAll('.story-unit-seg').reduce((sum, seg) => sum + Number(seg.getAttribute('data-seg-units')), 0))]));
  const check = (blueLines, redLines, why) => {
    assert.deepEqual(rows(), { 'bench-blue': blueLines, 'bench-red': redLines }, why);
    for (const track of tray.querySelectorAll('.story-compare-row .story-bar-track')) {
      const row = track.querySelector('.story-unit-row');
      assert(row.classes.has('is-grid') && row.style.gridTemplateColumns === 'repeat(60, minmax(0, 1fr))', `${why}: 60 equal columns`);
      let filled = 0;
      for (const seg of track.querySelectorAll('.story-unit-seg')) {
        assert.equal(seg.style.gridColumn, `span ${seg.getAttribute('data-seg-units')}`, why);
        assert.equal(seg.style.width, undefined, `${why}: no width of its own`);
        filled += Number(seg.getAttribute('data-seg-units'));
      }
      assert(filled <= 60, `${why}: a line is filled past its end (${filled} units)`);
      assert.equal(track.getAttribute('data-scale-max'), '60');
      assert(track.classes.has('story-scale-ticks'), `${why}: every line carries the same ticks`);
    }
    // Every piece is still a button in a spot or the tray, and the rows print no number.
    assert.equal(new Set(tray.querySelectorAll('.story-token').map((b) => b.getAttribute('data-piece-id'))).size, 19, why);
    assert.equal(/\d/.test(tray.querySelector('.story-compare-rows').fullText()), false, why);
    assert.equal(tray.querySelector('.story-compare-rows').querySelectorAll('.story-token').length, 0);
  };
  check([57], [34], 'the start');
  // The review's step: line up, then Red ten-tray 1 to the Blue bench.
  tray.querySelector('#story-op-align').click();
  carry(tray, 'rt-1', 'bench-blue');
  assert.equal(statusOf(tray), 'Placed Red ten-tray 1 in Blue bench (square).');
  check([60, 7], [24], 'one red ten on the blue bench');
  const lines = tray.querySelectorAll('.story-compare-row')[0].querySelectorAll('.story-bar-track');
  assert.deepEqual(lines.map((t) => [t.getAttribute('data-line'), t.classes.has('is-continued')]), [['1', false], ['2', true]]);
  assert.deepEqual(tray.querySelectorAll('.story-unit-seg').filter((seg) => seg.getAttribute('data-seg-piece') === 'rt-1').map((seg) => [seg.getAttribute('data-seg-units'), seg.getAttribute('data-seg-part')]), [['3', '1/2'], ['7', '2/2']]);
  // A second ten.
  carry(tray, 'rt-2', 'bench-blue');
  check([60, 17], [14], 'two red tens on the blue bench');
  // Undo goes back a step at a time: each carry is two steps, back to the tray and into the spot.
  tray.querySelector('#story-movable-undo').click();
  tray.querySelector('#story-movable-undo').click();
  check([60, 7], [24], 'after undoing the second ten');
  tray.querySelector('#story-movable-undo').click();
  tray.querySelector('#story-movable-undo').click();
  check([57], [34], 'after undoing the first ten');
  // The exact fit and the first unit past it.
  for (const id of ['rg-1', 'rg-2', 'rg-3']) carry(tray, id, 'bench-blue');
  check([60], [31], 'exactly 60 units on the blue bench');
  assert.equal(tray.querySelectorAll('.story-compare-row')[0].querySelector('.story-bar-lines').getAttribute('data-line-count'), '1');
  carry(tray, 'rg-4', 'bench-blue');
  check([60, 1], [30], 'the first unit past the scale');
  // The other way: blue pieces to the red bench, until red is the long row.
  tray.querySelector('#story-movable-reset').click();
  check([57], [34], 'after Reset');
  assert.equal(tray.querySelector('.story-compare-rows').classes.has('is-aligned'), false);
  carry(tray, 'bt-1', 'bench-red');
  check([47], [44], 'one blue ten on the red bench');
  carry(tray, 'bt-2', 'bench-red');
  carry(tray, 'bt-3', 'bench-red');
  check([27], [60, 4], 'three blue tens on the red bench');
  // Everything on one bench.
  for (const id of more1a.movableItems.map((item) => item.id).filter((id) => id.startsWith('r'))) carry(tray, id, 'bench-blue');
  for (const id of ['bt-1', 'bt-2', 'bt-3']) carry(tray, id, 'bench-blue');
  check([60, 31], [0], 'all 19 pieces on the blue bench');
  tray.querySelector('#story-movable-reset').click();
  check([57], [34], 'after the last Reset');

  const css = fs.readFileSync(path.join(REPO_ROOT, 'site/css/story-player.css'), 'utf8');
  assert.match(css, /\.story-bar-lines\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(css, /\.story-unit-row\.is-grid\s*\{[^}]*display:\s*grid/s);
  assert.match(css, /\.story-unit-row\.is-grid \.story-unit-seg\s*\{[^}]*min-width:\s*0/s);

  // Sizes that are not whole numbers keep a share of the width, on lines that still end at the scale.
  const halves = { ...more1a, movableItems: more1a.movableItems.map((item) => (item.id === 'rg-1' ? { ...item, value: 2.5 } : item)) };
  const odd = buildMovableTray(buildHelp(halves), makeDom().doc);
  assert.deepEqual(odd.querySelectorAll('.story-compare-row').map((row) => [row.getAttribute('data-compare-spot'), row.querySelector('.story-unit-row').classes.has('is-grid')]),
    [['bench-blue', true], ['bench-red', false]], 'only the row that holds the odd size leaves the grid');
  assert.equal(odd.querySelectorAll('.story-unit-seg').find((seg) => seg.getAttribute('data-seg-piece') === 'rg-1').style.width, `${((2.5 / 60) * 100).toFixed(4)}%`);
});

test('#5381: containsCue, composeStageDescription, renderedHelpPicture, and stageWords honor word and number boundaries', () => {
  // Non-matches: numeric prefixes/continuations, words inside longer words, Unicode, currency/units, clocks/ratios/fractions.
  const noMatch = [
    ['The other sign says Bark, 30 trips.', 'Bark, 3.'],
    ['The other sign says Bark, 40 trips.', 'Bark, 3.'],
    ['Bark, 3.0.', 'Bark, 3.'],
    ['Bark, 3.5.', 'Bark, 3.'],
    ['Bark, 3,000.', 'Bark, 3.'],
    ['Bark, 3,000,000.', 'Bark, 3,000.'],
    ['Bark, 3/4.', 'Bark, 3.'],
    ['Bark, 3:30.', 'Bark, 3.'],
    ['Bark, 3%.', 'Bark, 3.'],
    ['Bark, 3¢.', 'Bark, 3.'],
    ['Bark, 3a.', 'Bark, 3.'],
    ['Row 13.', '3.'],
    ['Row 1.3.', '3.'],
    ['Row 1,3.', '3.'],
    ['Ratio 1/3.', '3.'],
    ['Ratio 1:3.', '3.'],
    ['Cost is $3.', '3.'],
    ['Price is $30.', '$3.'],
    ['Price is $3.50.', '$3.'],
    ['Value is 10.5.', '0.5.'],
    ['Value is 0.5.', '5.'],
    ['Count is 150%.', '50%.'],
    ['A caterpillar crawls.', 'cat'],
    ['A bobcat sleeps.', 'cat'],
    ['Leaves scatter fast.', 'cat'],
    ['Try cat_nip now.', 'cat'],
    ['Two cafés open.', 'café'],
    ['', 'Bark, 3.'],
    ['Bark, 3.', ''],
    ['   ', 'Bark, 3.'],
    [null, 'Bark, 3.'],
    ['Bark, 3.', undefined],
  ];
  for (const [haystack, cue] of noMatch) {
    assert.equal(containsCue(haystack, cue), false, `expected false for ${JSON.stringify([haystack, cue])}`);
  }

  // Matches: genuine duplicates/clauses across punctuation, whitespace, case, quotes, parens, and later occurrences.
  const yesMatch = [
    ['Bark, 3.', 'Bark, 3.'],
    ['The chart shows Bark, 3.', 'Bark, 3.'],
    ['The chart shows (Bark, 3) today.', 'Bark, 3.'],
    ['The chart shows “Bark, 3.”', 'Bark, 3.'],
    ['Bark, 3. 20 left.', 'Bark, 3.'],
    ['Bark, 3, and Moss, 2.', 'Bark, 3.'],
    ['Look at Bark, 3! Next line.', 'Bark, 3.'],
    ['Bark, 30. Next, Bark, 3.', 'Bark, 3.'],
    ['  BARK,   3!  ', 'bark, 3'],
    ['Step 3. 4 more.', '3.'],
    ['Row 3: blue.', 'Row 3'],
    ['Total $3.00 paid.', '$3.00'],
    ['Bark, 3,000 trips.', 'Bark, 3,000.'],
    ['Bark, 3.0.', 'Bark, 3.0'],
    ['A café, open now.', 'café'],
    ['Try a + b (c)? Now.', 'a + b (c)?'],
    ['50% off today.', '50%'],
  ];
  for (const [haystack, cue] of yesMatch) {
    assert.equal(containsCue(haystack, cue), true, `expected true for ${JSON.stringify([haystack, cue])}`);
  }

  // renderedHelpPicture keeps "Bark, 3." against 30 and 40, and still strips genuine repeats.
  const cue = 'Look at this row. Bark, 3.';
  for (const stage of [
    'The other sign says Bark, 30 trips.',
    'The other sign says Bark, 40 trips.',
    'The other sign says Bark, 3.5 trips.',
    'The other sign says Bark, 3,000 trips.',
  ]) {
    assert.equal(renderedHelpPicture({ help: { picture: cue } }, stage), cue);
  }
  assert.equal(renderedHelpPicture({ help: { picture: cue } }, 'The chart shows Bark, 3.'), 'Look at this row.');
  assert.equal(renderedHelpPicture({ help: { picture: cue } }, 'Look at this row. Bark, 3!'), '');
  assert.equal(renderedHelpPicture({ help: { picture: 'A cat.' } }, 'A caterpillar crawls.'), 'A cat.');
  assert.equal(renderedHelpPicture({ help: { picture: 'A cat.' } }, 'A cat, sitting.'), '');

  // composeStageDescription keeps non-matching sentences and still deduplicates real repeats.
  assert.equal(
    composeStageDescription({
      art: { description: 'The other sign says Bark, 30 trips.' },
      help: { stageMode: 'preserve-givens', art: { description: 'Bark, 3. Grass, 4.' }, picture: '' },
    }),
    'The other sign says Bark, 30 trips. Bark, 3. Grass, 4.',
  );
  assert.equal(
    composeStageDescription({
      art: { description: 'The other sign says Bark, 3.0 trips.' },
      help: { stageMode: 'preserve-givens', art: { description: 'Bark, 3. Grass, 4.' }, picture: 'Bark, 30 trips.' },
    }),
    'The other sign says Bark, 3.0 trips. Bark, 3. Grass, 4.',
  );
  assert.equal(
    composeStageDescription({
      art: { description: 'The chart shows Bark, 3.' },
      help: { stageMode: 'preserve-givens', art: { description: 'Bark, 3. Grass, 4.' }, picture: '' },
    }),
    'The chart shows Bark, 3. Grass, 4.',
  );
  assert.equal(
    composeStageDescription({
      art: { description: 'A caterpillar crawls.' },
      help: { stageMode: 'preserve-givens', art: { description: 'Look at the cat.' }, picture: 'caterpillar' },
    }),
    'A caterpillar crawls. Look at the cat.',
  );

  // stageWords (checker) and composeStageDescription (player) stay identical on every boundary case.
  const bases = ['The other sign says Bark, 30 trips.', 'The other sign says Bark, 3.5 trips.', 'The other sign says Bark, 3,000 trips.', 'The chart shows Bark, 3.', 'A caterpillar crawls.'];
  const helps = ['Bark, 3. Grass, 4.', 'Bark, 3.0. Grass, 4.', 'cat', 'The cat rests.'];
  const cues = [undefined, 'Bark, 3.', 'Bark, 30 trips.', 'caterpillar', 'A cat.'];
  for (const stageMode of [undefined, 'preserve-givens', 'replace-after-trade']) {
    for (const base of bases) {
      for (const helpDesc of helps) {
        for (const pictureAfterMiss of cues) {
          for (const pictureThatStays of cues) {
            const scene = { art: { description: base }, miss: { art: { description: helpDesc }, pictureAfterMiss, pictureThatStays, ...(stageMode ? { stageMode } : {}) } };
            for (const misses of [1, 2, 3, 4]) {
              const sent = (v) => (typeof v === 'string' && v ? v : null);
              const picture = (Math.min(misses, 3) >= 2 && sent(pictureThatStays)) || sent(pictureAfterMiss);
              const child = { art: { description: base }, help: { art: { description: helpDesc }, picture, stageMode: stageMode ?? 'preserve-givens' } };
              assert.equal(stageWords(scene, misses), composeStageDescription(child), JSON.stringify({ stageMode, base, helpDesc, pictureAfterMiss, pictureThatStays, misses }));
            }
          }
        }
      }
    }
  }
});
