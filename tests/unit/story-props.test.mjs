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
  normDesc,
  splitSentences,
  sentenceSet,
  containsCue,
} = await import('../../site/js/story-props.js');
const { createStoryPlayer } = await import('../../site/js/story-player.js');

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
  assert.ok(cloth.querySelector('.story-bar-extra-tag'));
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
  assert.equal(grid.querySelectorAll('.is-filled').length, 3);
  assert.equal(grid.querySelectorAll('.is-empty').length, 1);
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

  // Wrong retry (3 -> 4): placement MUST stay preserved with no extra calm line!
  const input = mounted.querySelector('#story-number-input');
  input.value = '99';
  for (const fn of input.listeners.get('input') || []) fn({ target: input });
  await p.submitAnswer();
  assert.equal(mounted.querySelector('#story-calm-line'), null, 'no extra calm line at miss 4');
  assert.equal(mounted.querySelector('[data-spot-id="out-bin"]').querySelectorAll('.story-token').length, 1, 'placement preserved on wrong retry');
  assert.match(mounted.querySelector('#story-movable-status').textContent, /stayed where you put them/);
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
