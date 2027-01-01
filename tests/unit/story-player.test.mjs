// Unit and DOM tests for the Format 2 interactive storyboard player (site/js/story-*.js).
// Covers: KIT_ROLE_FILES parity with all 21 theme kits, URL safety, optionId picture binding
// (including reversed order, theme kit roles, error removal with zero fallback, focus preservation),
// dual motion gate, Q3 stay-until-right (misses 1/2/3/4+, calm line omitted for Beeper, explicit
// press token, stale silence, retry tryId reuse, zero try count/timer/prune), auto voices,
// Q5 credentialed fetch() + blob: audio (Ace #4820 Option B: x-gek-as check, abort/stale-rejection,
// 401 expiry fallback, pause/resume, replay, object-URL revocation, ELA silent checked-text gate),
// parent preview + child progress cards, and destroy() cleanup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Lightweight DOM stub so site/js/ui.js, story-player.js, and story-parent-preview.js run in Node.
class FakeClassList {
  constructor(el) { this.el = el; }
  _set() { return new Set((this.el.attrs.class || '').split(/\s+/).filter(Boolean)); }
  _save(s) { this.el.attrs.class = [...s].join(' '); }
  add(...names) { const s = this._set(); names.forEach((n) => s.add(n)); this._save(s); }
  remove(...names) { const s = this._set(); names.forEach((n) => s.delete(n)); this._save(s); }
  toggle(name, force) {
    const s = this._set();
    const on = force === undefined ? !s.has(name) : Boolean(force);
    if (on) s.add(name); else s.delete(name);
    this._save(s);
    return on;
  }
  contains(name) { return this._set().has(name); }
}

class FakeNode {}

class FakeText extends FakeNode {
  constructor(text) { super(); this.textContent = String(text); this.parentNode = null; }
  remove() { if (this.parentNode) this.parentNode._removeChild(this); }
}

class FakeElement extends FakeNode {
  constructor(tag, ns = null) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.ns = ns;
    this.attrs = {};
    this.dataset = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.disabled = false;
    this.hidden = false;
    this.value = '';
    this.classList = new FakeClassList(this);
    this.playCalls = 0;
    this.pauseCalls = 0;
    this.playReject = false;
    this.focusCalls = 0;
  }
  focus() {
    this.focusCalls += 1;
    if (globalThis.document) globalThis.document.activeElement = this;
  }
  setAttribute(name, value) {
    const str = String(value);
    this.attrs[name] = str;
    if (name === 'disabled') this.disabled = true;
    if (name === 'hidden') this.hidden = true;
    if (name.startsWith('data-')) {
      const key = name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
      this.dataset[key] = str;
    }
  }
  getAttribute(name) {
    if (name === 'disabled') return this.disabled ? '' : null;
    return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null;
  }
  hasAttribute(name) {
    if (name === 'disabled') return Boolean(this.disabled);
    return Object.hasOwn(this.attrs, name);
  }
  removeAttribute(name) {
    delete this.attrs[name];
    if (name === 'disabled') this.disabled = false;
    if (name === 'hidden') this.hidden = false;
    if (name === 'src') delete this.src;
  }
  get id() { return this.attrs.id || ''; }
  get className() { return this.attrs.class || ''; }
  set className(v) { this.attrs.class = String(v); }
  get textContent() {
    if (this._text !== undefined && this.children.length === 0) return this._text;
    return this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v);
  }
  append(...nodes) {
    for (const n of nodes) {
      if (n === null || n === undefined || n === false) continue;
      const node = n instanceof FakeNode ? n : new FakeText(n);
      node.parentNode = this;
      this.children.push(node);
    }
  }
  prepend(...nodes) {
    for (const n of [...nodes].reverse()) {
      if (n === null || n === undefined || n === false) continue;
      const node = n instanceof FakeNode ? n : new FakeText(n);
      node.parentNode = this;
      this.children.unshift(node);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this._text = undefined;
    this.append(...nodes);
  }
  _removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) this.children.splice(idx, 1);
    child.parentNode = null;
  }
  remove() { if (this.parentNode) this.parentNode._removeChild(this); }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const list = this.listeners.get(type);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }
  dispatch(type, event = {}) {
    const list = [...(this.listeners.get(type) ?? [])];
    const evt = { type, target: this, currentTarget: this, preventDefault() {}, ...event };
    for (const fn of list) fn(evt);
  }
  click() { this.dispatch('click'); }
  play() {
    this.playCalls += 1;
    if (this.playReject) return Promise.reject(new Error('blocked'));
    return Promise.resolve();
  }
  pause() { this.pauseCalls += 1; }
  _all() {
    const out = [];
    const walk = (node) => {
      if (!(node instanceof FakeElement)) return;
      out.push(node);
      for (const c of node.children) walk(c);
    };
    for (const c of this.children) walk(c);
    return out;
  }
  _matches(sel) {
    if (sel.startsWith('#')) return this.id === sel.slice(1);
    if (sel.startsWith('.')) return this.classList.contains(sel.slice(1));
    return this.tagName === sel.toUpperCase();
  }
  querySelector(sel) { return this._all().find((el) => el._matches(sel)) ?? null; }
  querySelectorAll(sel) { return this._all().filter((el) => el._matches(sel)); }
}

function createFakeEnv({ reducedMotion = false } = {}) {
  const appEl = new FakeElement('main');
  appEl.setAttribute('id', 'app');
  const winListeners = new Map();
  const storageMap = new Map();
  const createdAudio = [];
  const doc = {
    createElement: (tag) => {
      const el = new FakeElement(tag);
      if (String(tag).toLowerCase() === 'audio') createdAudio.push(el);
      return el;
    },
    createElementNS: (ns, tag) => new FakeElement(tag, ns),
    createTextNode: (t) => new FakeText(t),
    getElementById: (id) => (id === 'app' ? appEl : appEl.querySelector(`#${id}`)),
  };
  const win = {
    matchMedia: (q) => ({ matches: q.includes('reduce') ? reducedMotion : false }),
    scrollTo: () => {},
    addEventListener: (t, fn) => {
      if (!winListeners.has(t)) winListeners.set(t, []);
      winListeners.get(t).push(fn);
    },
    removeEventListener: (t, fn) => {
      const list = winListeners.get(t);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchKey: (key, target = new FakeElement('div')) => {
      const evt = { key, target, preventDefault() {} };
      for (const fn of [...(winListeners.get('keydown') ?? [])]) fn(evt);
    },
    listenerCount: (t) => (winListeners.get(t) ?? []).length,
  };
  const storage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
  };
  return { doc, win, storage, appEl, createdAudio };
}

const boot = createFakeEnv();
globalThis.Node = FakeNode;
globalThis.document = boot.doc;
globalThis.window = boot.win;
globalThis.localStorage = boot.storage;

const ambient = await import('../../site/js/story-ambient.js');
const playerMod = await import('../../site/js/story-player.js');
const parentMod = await import('../../site/js/story-parent-preview.js');

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

const sampleChoiceScene = ({ play = 1, press = null, misses = 0, solved = false, help = null, controls = ['hearAgain', 'goToCheck'], grownupTip = undefined, clipsPending = true, clipUrl = null, optionsOrder = ['a', 'b'], usePack = true, silent = false } = {}) => {
  const allOptions = {
    a: { id: 'a', label: 'Keyboard' },
    b: { id: 'b', label: 'Speakers' },
  };
  const question = {
    id: 'story-parts',
    type: 'choose-one',
    prompt: 'Which part lets you type words?',
    data: { options: optionsOrder.map((id) => allOptions[id]) },
    optionPictures: usePack ? ['keyboard', 'speakers'] : ['guideIdle', 'counterToken'],
    pictures: usePack
      ? [{ optionId: 'a', from: 'pack', key: 'keyboard' }, { optionId: 'b', from: 'pack', key: 'speakers' }]
      : [{ optionId: 'a', from: 'theme', key: 'guideIdle' }, { optionId: 'b', from: 'theme', key: 'counterToken' }],
    ...(usePack ? { choicePictures: { packId: 'k-computer-science', version: 1 } } : {}),
  };
  return {
    lessonId: 'k-cs-m1-l01',
    version: 1,
    storyId: 'parts-story',
    title: 'Meet the Parts',
    kind: 'story',
    play,
    sceneIndex: 1,
    sceneCount: 3,
    done: false,
    canAnswer: true,
    voiceId: clipsPending ? null : 'af_heart',
    clipsPending,
    theme: { themeId: 'robots-and-inventors', version: 1 },
    scene: {
      id: 'scene-2',
      ...(silent ? { checkedText: true } : {}),
      art: { backdrop: 'backdrop', description: 'Desk with computer parts.' },
      narration: { speaker: 'beeper', text: 'Look at the two parts on the desk.', clipUrl },
      action: { kind: 'question', question, solved, press },
      help,
      controls,
      ...(grownupTip ? { grownupTip } : {}),
    },
  };
};

function createFakeAudioEnv() {
  let nextBlob = 0;
  const created = [];
  const revoked = [];
  const fetches = [];
  const urlApi = {
    createObjectURL: () => {
      nextBlob += 1;
      const u = `blob:gek-test-${nextBlob}`;
      created.push(u);
      return u;
    },
    revokeObjectURL: (u) => { revoked.push(u); },
  };
  const makeResponse = ({ ok = true, status = 200, actor = 'fam1.child1', bytes = 'mp3' } = {}) => ({
    ok,
    status,
    headers: { get: (name) => (String(name).toLowerCase() === 'x-gek-as' ? actor : null) },
    blob: async () => ({ bytes }),
  });
  return { created, revoked, fetches, urlApi, makeResponse };
}

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

test('KIT_ROLE_FILES matches every theme.json manifest across all 21 theme kits', () => {
  const themesDir = path.join(ROOT, 'assets', 'themes');
  let kits = 0;
  for (const themeId of readdirSync(themesDir).sort()) {
    const tPath = path.join(themesDir, themeId);
    if (!statSync(tPath).isDirectory()) continue;
    for (const ver of readdirSync(tPath).sort()) {
      const manifestPath = path.join(tPath, ver, 'theme.json');
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
      kits += 1;
      for (const [role, file] of Object.entries(ambient.KIT_ROLE_FILES)) {
        assert.equal(manifest.assets[role]?.path, file, `${themeId}/${ver} role ${role}`);
      }
      assert.deepEqual(Object.keys(manifest.assets).sort(), Object.keys(ambient.KIT_ROLE_FILES).sort());
    }
  }
  assert.equal(kits, 21);
  // Exact camelCase roles stay distinct from lowercase player-safe ids.
  assert.equal(ambient.kitAssetId('guideIdle'), 'guide-idle');
  assert.equal(ambient.kitAssetId('counterToken'), 'counter-token');
  assert.equal(ambient.kitFileFor('__proto__'), null);
});

test('URL builders enforce strict versioned paths and refuse unsafe inputs', () => {
  assert.equal(
    ambient.themeAssetUrl({ themeId: 'robots-and-inventors', version: 1 }, 'guideIdle'),
    'themes/robots-and-inventors/v1/guide-idle.png',
  );
  assert.equal(
    ambient.choicePictureUrl({ from: 'pack', key: 'keyboard' }, { packId: 'k-computer-science', version: 1 }, null),
    'choice-icons/k-computer-science/v1/keyboard.svg',
  );
  assert.equal(ambient.choicePictureUrl({ from: 'pack', key: '../evil' }, { packId: 'k-math', version: 1 }, null), null);
  assert.equal(ambient.choicePictureUrl({ from: 'pack', key: 'ok' }, { packId: 'k-math', version: 0 }, null), null);
  assert.equal(ambient.themeAssetUrl({ themeId: '../etc', version: 1 }, 'badge'), null);
  assert.equal(ambient.themeAssetUrl({ themeId: 'dinosaurs', version: 1 }, 'unknownRole'), null);
  assert.equal(
    ambient.resolveClipUrl('/api/student/story-media/l1/v1/abc/af_heart/r1/s1.c1.deadbeef.mp3', 'https://api.gekedu.com'),
    'https://api.gekedu.com/api/student/story-media/l1/v1/abc/af_heart/r1/s1.c1.deadbeef.mp3',
  );
  assert.equal(ambient.resolveClipUrl('https://evil.example/a.mp3', 'https://api.gekedu.com'), null);
  assert.equal(ambient.resolveClipUrl('/api/student/story-media/../secret.mp3', 'https://api.gekedu.com'), null);
});

test('optionId picture binding follows ids when options are reversed and removes broken images cleanly', () => {
  const env = createFakeEnv();
  // Options reversed (b before a) while pictures list a then b.
  const reversed = sampleChoiceScene({ optionsOrder: ['b', 'a'], usePack: true });
  const q = reversed.scene.action.question;
  const joined = playerMod.joinOptionsWithPictures(q, reversed.theme);
  assert.deepEqual(joined.map((o) => [o.id, o.label, o.picture.url]), [
    ['b', 'Speakers', 'choice-icons/k-computer-science/v1/speakers.svg'],
    ['a', 'Keyboard', 'choice-icons/k-computer-science/v1/keyboard.svg'],
  ]);

  // Real theme kit role stays camelCase in lookup and becomes lowercase basename in assetId.
  const themed = sampleChoiceScene({ usePack: false });
  const themedJoined = playerMod.joinOptionsWithPictures(themed.scene.action.question, themed.theme);
  assert.equal(themedJoined[0].picture.key, 'guideIdle');
  assert.equal(themedJoined[0].picture.assetId, 'guide-idle');
  assert.equal(themedJoined[0].picture.url, 'themes/robots-and-inventors/v1/guide-idle.png');

  // DOM contract: single <button data-option-id aria-pressed> with empty-alt <img> + <span> label.
  let chosen = null;
  const { group, buttons } = playerMod.buildChoiceButtons(q, reversed.theme, {
    doc: env.doc,
    onSelect: (id) => { chosen = id; },
  });
  assert.equal(buttons.length, 2);
  const firstBtn = buttons[0];
  assert.equal(firstBtn.dataset.optionId, 'b');
  const img = firstBtn.querySelector('img');
  const span = firstBtn.querySelector('span');
  assert.equal(img.getAttribute('alt'), '');
  assert.equal(img.getAttribute('aria-hidden'), 'true');
  assert.equal(img.getAttribute('width'), '96');
  assert.equal(img.getAttribute('height'), '96');
  assert.equal(img.getAttribute('src'), 'choice-icons/k-computer-science/v1/speakers.svg');
  assert.equal(span.textContent, 'Speakers');

  // Clicking updates aria-pressed IN PLACE on the exact same node (focus preserved).
  firstBtn.click();
  assert.equal(chosen, 'b');
  assert.equal(group.querySelectorAll('button')[0], firstBtn);
  assert.equal(firstBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(buttons[1].getAttribute('aria-pressed'), 'false');

  // Failed image removes itself leaving label-only working button with zero substitute image.
  img.dispatch('error');
  assert.equal(firstBtn.querySelector('img'), null);
  assert.equal(firstBtn.querySelector('span').textContent, 'Speakers');
  buttons[1].click();
  assert.equal(chosen, 'a');
  assert.equal(firstBtn.getAttribute('aria-pressed'), 'false');
});

test('dual motion gate pauses animations and hides ambient critters when OS reduced motion or toggle is off', () => {
  const osReduce = createFakeEnv({ reducedMotion: true });
  assert.equal(ambient.isMotionAllowed({ motionPref: true, win: osReduce.win }), false);
  const osNormal = createFakeEnv({ reducedMotion: false });
  assert.equal(ambient.isMotionAllowed({ motionPref: false, win: osNormal.win }), false);
  assert.equal(ambient.isMotionAllowed({ motionPref: true, win: osNormal.win }), true);

  const root = osNormal.doc.createElement('div');
  const layer = ambient.buildAmbientLayer({ art: { motion: 'gentle' }, theme: { themeId: 'dinosaurs', version: 1 }, motionOn: true, doc: osNormal.doc });
  root.append(layer);
  assert.ok(layer.querySelectorAll('svg').length >= 6);
  ambient.applyMotionState(root, false);
  assert.equal(root.classList.contains('story-reduced-motion'), true);
  assert.equal(root.dataset.motion, 'off');
  ambient.applyMotionState(root, true);
  assert.equal(root.classList.contains('story-reduced-motion'), false);
  assert.equal(root.dataset.motion, 'on');
});

test('Q3 stay-until-right loop: explicit press token, misses 1/2/3/4+, stale silence, retry tryId reuse, Option B blob audio, pause/resume, replay, and revoke', async () => {
  const env = createFakeEnv();
  const audioEnv = createFakeAudioEnv();
  const calls = [];
  let mounted = null;
  let missCount = 0;
  let currentPress = null;
  let failOnce = false;
  let sendStale = false;
  const clipA = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.main.1111.mp3';
  const clipHint = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.hint.2222.mp3';
  const clipCalm = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.calm.3333.mp3';

  const fetchFn = async (url, init) => {
    audioEnv.fetches.push({ url, credentials: init?.credentials, hasSignal: Boolean(init?.signal) });
    return audioEnv.makeResponse({ actor: 'fam1.child1' });
  };

  const makeHelp = (m, justMissed, includeCalm = true) => {
    if (m < 1) return null;
    const level = Math.min(m, 3);
    return {
      level,
      hint: { speaker: 'beeper', text: 'Look for the keys you press.', clipUrl: clipHint },
      say: justMissed && m <= 2 ? 'hint' : (justMissed && m === 3 && includeCalm ? 'calm' : null),
      art: { backdrop: 'backdrop', description: 'Desk closeup.' },
      picture: level >= 2 ? 'Keyboard stays glowing.' : 'Keys glow gently.',
      labels: level >= 2 ? ['letters', 'space bar'] : null,
      canMove: level >= 3,
      ...(level >= 3 ? { movable: 'Move the key tiles around.' } : {}),
      ...(justMissed && m === 3 && includeCalm ? { calmLine: { speaker: 'beeper', text: 'Take all the time you need. Now you can move things in the picture.', clipUrl: clipCalm } } : {}),
    };
  };

  const transport = {
    resolveClip: (u) => ambient.resolveClipUrl(u, 'https://api.gekedu.com'),
    getScene: async (_l, _v, _s, voice) => {
      calls.push({ getSceneVoice: voice });
      return sampleChoiceScene({ clipsPending: false, clipUrl: clipA, press: currentPress, misses: missCount, help: makeHelp(missCount, false) });
    },
    answer: async (_l, _v, _s, body) => {
      calls.push({ ...body });
      if (failOnce) { failOnce = false; throw new Error('offline'); }
      if (sendStale) {
        sendStale = false;
        return { saved: false, stale: true, result: 'not-yet', ...sampleChoiceScene({ clipsPending: false, clipUrl: clipA, press: currentPress, misses: missCount, help: makeHelp(missCount, false) }) };
      }
      if (body.answer.option === 'a') {
        currentPress = 'press-right';
        return { saved: true, result: 'right', ...sampleChoiceScene({ clipsPending: false, clipUrl: clipA, solved: true, press: null, help: makeHelp(missCount, false) }) };
      }
      missCount += 1;
      currentPress = `press-${missCount}`;
      const controls = missCount >= 3 ? ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp'] : ['hearAgain', 'goToCheck'];
      return {
        saved: true,
        result: 'not-yet',
        ...sampleChoiceScene({
          clipsPending: false,
          clipUrl: clipA,
          press: currentPress,
          misses: missCount,
          help: makeHelp(missCount, true, true),
          controls,
          grownupTip: missCount >= 3 ? 'Ask which part has letters.' : undefined,
        }),
      };
    },
    next: async () => sampleChoiceScene({ clipsPending: false, clipUrl: clipA, solved: false }),
    again: async () => sampleChoiceScene({ play: 2, clipsPending: false, clipUrl: clipA }),
  };

  const player = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: clipA }), {
    doc: env.doc,
    win: env.win,
    storage: env.storage,
    transport,
    fetch: fetchFn,
    urlApi: audioEnv.urlApi,
    getActor: () => 'fam1.child1',
    voices: [{ voiceId: 'af_heart', displayName: 'Heart' }, { voiceId: 'am_adam', displayName: 'Adam' }],
    mount: (node) => { mounted = node; },
    checkpoint: () => () => {},
  });
  await player.readyAudio();

  // Always-open controls before any miss; voice switcher shows auto-offered voices with af_heart default.
  assert.ok(mounted.querySelector('#story-hear-again'));
  assert.ok(mounted.querySelector('#story-go-check'));
  assert.equal(mounted.querySelector('#story-take-break'), null);
  assert.equal(mounted.querySelector('#story-ask-grownup'), null);
  assert.deepEqual(mounted.querySelector('#story-voice-select').querySelectorAll('option').map((o) => o.getAttribute('value')), ['af_heart', 'am_adam']);
  // Audio uses credentialed fetch() + blob: object URL with NO crossorigin attribute.
  assert.equal(env.createdAudio.length, 1);
  const audioEl = env.createdAudio[0];
  assert.equal(audioEl.hasAttribute('crossorigin'), false);
  assert.equal(audioEl.getAttribute('src'), 'blob:gek-test-1');
  assert.deepEqual(audioEnv.fetches[0], { url: `https://api.gekedu.com${clipA}`, credentials: 'include', hasSignal: true });
  assert.equal(audioEl.playCalls, 1);

  // Pause/resume works cleanly on the active blob URL.
  assert.equal(player.togglePauseResume(), true);
  assert.equal(audioEl.pauseCalls, 1);
  assert.equal(mounted.querySelector('#story-pause-resume').textContent, 'Resume');
  assert.equal(player.togglePauseResume(), true);
  assert.equal(audioEl.playCalls, 2);
  assert.equal(mounted.querySelector('#story-pause-resume').textContent, 'Pause');

  // Replay rewinds and plays the active blob URL without re-fetching.
  const fetchesBeforeReplay = audioEnv.fetches.length;
  audioEl.currentTime = 4.2;
  await player.replay();
  assert.equal(audioEnv.fetches.length, fetchesBeforeReplay);
  assert.equal(audioEl.currentTime, 0);
  assert.equal(audioEl.playCalls, 3);

  // Miss 1: explicit press: null (never omitted!), hint + pictureAfterMiss, no labels, no movable tray.
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.equal(Object.hasOwn(calls[0], 'press'), true);
  assert.equal(calls[0].press, null);
  assert.ok(mounted.querySelector('#story-help'));
  assert.equal(mounted.querySelectorAll('.story-help-labels').length, 0);
  assert.equal(mounted.querySelectorAll('.story-movable').length, 0);
  assert.equal(mounted.querySelectorAll('.story-choice').length, 2, 'wrong choices never pruned');
  assert.equal(audioEl.playCalls, 4);
  assert.equal(audioEl.getAttribute('src'), 'blob:gek-test-2');
  assert.ok(audioEnv.revoked.includes('blob:gek-test-1'), 'previous blob URL revoked');
  assert.equal(audioEnv.fetches.at(-1).url, `https://api.gekedu.com${clipHint}`);
  // Never displays try count.
  assert.equal(/\btries?\b|\battempt|\bmiss\b/i.test(mounted.textContent), false);

  // Offline failure followed by retry reuses the exact same tryId and press token.
  failOnce = true;
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.equal(calls[1].tryId, calls[2].tryId);
  assert.equal(calls[2].press, 'press-1');

  // Miss 2 shows labels + pictureThatStays, still no movable tray or break button.
  assert.equal(mounted.querySelectorAll('.story-help-labels').length, 1);
  assert.equal(mounted.querySelectorAll('.story-movable').length, 0);
  assert.equal(mounted.querySelector('#story-take-break'), null);
  assert.equal(audioEl.playCalls, 5);

  // Miss 3 shows calm line once, movable tray, Take a break, Ask a grown-up tip toggle.
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.ok(mounted.querySelector('#story-calm-line'));
  assert.equal(mounted.querySelectorAll('.story-movable').length, 1);
  assert.ok(mounted.querySelector('#story-take-break'));
  assert.ok(mounted.querySelector('#story-ask-grownup'));
  assert.equal(mounted.querySelector('#story-grownup-tip'), null);
  mounted.querySelector('#story-ask-grownup').click();
  assert.ok(mounted.querySelector('#story-grownup-tip'));
  assert.equal(audioEl.playCalls, 6);
  assert.equal(audioEnv.fetches.at(-1).url, `https://api.gekedu.com${clipCalm}`);

  // Miss 4+ plays nothing new (say: null).
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.equal(audioEl.playCalls, 6);

  // Stale reply updates silently without saying anything aloud and revokes the previous blob URL.
  sendStale = true;
  mounted.querySelectorAll('.story-choice')[1].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.equal(player.getState().stale, true);
  assert.equal(audioEl.playCalls, 6);

  // Voice switch calls getScene(?voice=...) and fetches the new clip via blob:.
  await player.switchVoice('am_adam');
  await flushMicrotasks();
  assert.ok(calls.some((c) => c.getSceneVoice === 'am_adam'));
  assert.equal(audioEl.playCalls, 7);

  // Right answer unlocks Next cleanly (no try count displayed).
  mounted.querySelectorAll('.story-choice')[0].click();
  await player.submitAnswer();
  await flushMicrotasks();
  assert.equal(player.getState().scene.action.solved, true);
  assert.ok(mounted.querySelector('#story-next'));

  // Cleanup removes keydown listener, empties DOM, and revokes every created blob URL.
  assert.equal(env.win.listenerCount('keydown'), 1);
  player.destroy();
  assert.equal(env.win.listenerCount('keydown'), 0);
  assert.equal(mounted.hidden, true);
  assert.equal(mounted.children.length, 0);
  assert.deepEqual([...audioEnv.revoked].sort(), [...audioEnv.created].sort(), 'every blob URL revoked');
});

test('Option B audio safety: child-switch abort, x-gek-as mismatch rejection, and 401 session-expiry caption fallback', async () => {
  // 1. In-flight audio aborted on destroy/child switch; late reply discarded unread.
  const env1 = createFakeEnv();
  const audio1 = createFakeAudioEnv();
  let aborted = false;
  let resolveFetch = null;
  let mounted = null;
  const p1 = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: '/api/student/story-media/l/v1/a/af_heart/r1/s.c.11.mp3' }), {
    doc: env1.doc,
    win: env1.win,
    storage: env1.storage,
    urlApi: audio1.urlApi,
    getActor: () => 'fam1.child1',
    fetch: (_url, init) => {
      init.signal?.addEventListener?.('abort', () => { aborted = true; });
      return new Promise((r) => { resolveFetch = r; });
    },
    mount: (n) => { mounted = n; },
    checkpoint: () => () => {},
  });
  p1.destroy();
  assert.equal(aborted, true, 'in-flight fetch aborted on unmount/switch');
  resolveFetch(audio1.makeResponse({ actor: 'fam1.child1' }));
  await flushMicrotasks();
  assert.equal(audio1.created.length, 0, 'late response never turned into a blob URL');

  // 2. Mismatched x-gek-as header rejected before playing audio.
  const env2 = createFakeEnv();
  const audio2 = createFakeAudioEnv();
  let foreignCalled = false;
  const p2 = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: '/api/student/story-media/l/v1/a/af_heart/r1/s.c.22.mp3' }), {
    doc: env2.doc,
    win: env2.win,
    storage: env2.storage,
    urlApi: audio2.urlApi,
    getActor: () => 'fam1.child1',
    onForeignReply: () => { foreignCalled = true; },
    fetch: async () => audio2.makeResponse({ actor: 'fam1.OTHER_CHILD' }),
    mount: (n) => { mounted = n; },
    checkpoint: () => () => {},
  });
  await p2.readyAudio();
  assert.equal(foreignCalled, true);
  assert.equal(audio2.created.length, 0);
  assert.equal(mounted.querySelector('#story-audio-status').textContent, playerMod.VOICE_OFF_TEXT);
  assert.equal(mounted.querySelector('#story-caption-text').hidden, false);
  p2.destroy();

  // 3. Session expiry (401) falls back cleanly to captions.
  const env3 = createFakeEnv();
  const audio3 = createFakeAudioEnv();
  const p3 = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: '/api/student/story-media/l/v1/a/af_heart/r1/s.c.33.mp3' }), {
    doc: env3.doc,
    win: env3.win,
    storage: env3.storage,
    urlApi: audio3.urlApi,
    getActor: () => 'fam1.child1',
    fetch: async () => audio3.makeResponse({ ok: false, status: 401 }),
    mount: (n) => { mounted = n; },
    checkpoint: () => () => {},
  });
  await p3.readyAudio();
  assert.equal(audio3.created.length, 0);
  assert.equal(mounted.querySelector('#story-audio-status').textContent, playerMod.VOICE_OFF_TEXT);
  assert.equal(mounted.querySelector('#story-caption-text').hidden, false);
  p3.destroy();
});

test('Beeper omission (no calmLine on miss 3), pending captions fallback, and ELA checked-text hard silence', () => {
  const env = createFakeEnv();
  let mounted = null;
  const beeperMiss3 = sampleChoiceScene({
    clipsPending: true,
    press: 'press-3',
    misses: 3,
    controls: ['hearAgain', 'goToCheck', 'takeBreak', 'askGrownUp'],
    grownupTip: 'Count tens then ones.',
    help: {
      level: 3,
      hint: { speaker: 'beeper', text: 'Count the trays first.', clipUrl: null },
      say: null,
      art: { backdrop: 'backdrop', description: 'Gears.' },
      picture: 'Trays stay grouped.',
      labels: ['8 tens', '3 ones'],
      canMove: true,
      movable: 'Move single gears into a tray.',
    },
  });
  const player = playerMod.createStoryPlayer(beeperMiss3, {
    doc: env.doc,
    win: env.win,
    storage: env.storage,
    voices: [],
    mount: (node) => { mounted = node; },
    checkpoint: () => () => {},
  });
  assert.equal(mounted.querySelector('#story-calm-line'), null, 'calm line omitted when absent (Beeper)');
  assert.equal(mounted.querySelector('#story-audio-status').textContent, playerMod.VOICE_OFF_TEXT);
  assert.equal(mounted.querySelector('#story-words-toggle').disabled, true, 'captions stay locked on when sound is pending');
  assert.equal(mounted.querySelector('#story-caption-text').hidden, false);
  player.destroy();

  // Hard silence on ELA checked text.
  const silentEnv = createFakeEnv();
  const silentPlayer = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: '/api/student/story-media/l/v1/a/af_heart/r1/s.c.11.mp3', silent: true }), {
    doc: silentEnv.doc,
    win: silentEnv.win,
    storage: silentEnv.storage,
    voices: [{ voiceId: 'af_heart', displayName: 'Heart' }],
    mount: (node) => { mounted = node; },
    checkpoint: () => () => {},
  });
  assert.equal(mounted.querySelector('#story-hear-again').disabled, true);
  assert.equal(mounted.querySelector('#story-audio-status').textContent, playerMod.SILENT_CHECKED_TEXT);
  assert.equal(mounted.querySelector('#story-caption-text').hidden, false);
  assert.equal(silentEnv.createdAudio.length, 0, 'no audio element created or played for silent checked text');
  silentPlayer.destroy();
});

// Spec slice S9: the stage description reaches a reader once. It is printed as a paragraph inside
// the stage, so it must not also be the stage's accessible name or any other attribute there.
const NAMING_ATTRS = ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-description', 'title', 'alt'];

function countIn(haystack, needle) {
  return needle ? String(haystack).split(needle).length - 1 : 0;
}

function stageReadings(root, text) {
  const nodes = [root, ...root._all()];
  const inAttrs = [];
  for (const el of nodes) {
    for (const name of NAMING_ATTRS) {
      const value = el.getAttribute(name);
      if (value !== null && countIn(value, text) > 0) inAttrs.push(`${el.tagName.toLowerCase()}[${name}]`);
    }
  }
  return { printed: countIn(root.textContent, text), inAttrs };
}

test('S9 stage named once: the printed description is not repeated as a label, through help and a redraw, and a bare stage keeps its short label', () => {
  const mountPlayer = (payload) => {
    const env = createFakeEnv();
    const box = { node: null, mounts: 0 };
    const player = playerMod.createStoryPlayer(payload, {
      doc: env.doc,
      win: env.win,
      storage: env.storage,
      voices: [],
      mount: (node) => { box.node = node; box.mounts += 1; },
      checkpoint: () => () => {},
    });
    return { player, box };
  };
  const assertNamedOnce = (root, expected, where) => {
    const stages = root.querySelectorAll('.story-stage');
    assert.equal(stages.length, 1, `${where}: one stage`);
    const stage = stages[0];
    for (const name of ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-description', 'title', 'role']) {
      assert.equal(stage.hasAttribute(name), false, `${where}: stage carries no ${name}`);
    }
    const paras = stage.querySelectorAll('.story-stage-desc');
    assert.equal(paras.length, 1, `${where}: one description paragraph`);
    assert.equal(paras[0].tagName, 'P', `${where}: the description is a paragraph`);
    assert.equal(paras[0].textContent, expected, `${where}: the paragraph holds the description`);
    assert.equal(paras[0].hasAttribute('aria-hidden'), false, `${where}: the paragraph is not hidden from a reader`);
    assert.equal(paras[0].hidden, false, `${where}: the paragraph is shown`);
    const inStage = stageReadings(stage, expected);
    assert.deepEqual(inStage, { printed: 1, inAttrs: [] }, `${where}: read once inside the stage`);
    assert.deepEqual(stageReadings(root, expected).inAttrs, [], `${where}: no attribute anywhere on the screen repeats it`);
    return stage;
  };

  // 1. Plain scene, then a redraw of the same scene.
  const plain = mountPlayer(sampleChoiceScene());
  assertNamedOnce(plain.box.node, 'Desk with computer parts.', 'plain scene');
  assert.equal(stageReadings(plain.box.node, 'Desk with computer parts.').printed, 1, 'plain scene: printed once on the whole screen');
  const mountsBefore = plain.box.mounts;
  plain.player.setVoices([]);
  assert.ok(plain.box.mounts > mountsBefore, 'setVoices redraws the screen');
  assertNamedOnce(plain.box.node, 'Desk with computer parts.', 'plain scene after a redraw');
  plain.player.destroy();

  // 2. Help art adds a sentence: the stage prints the composed description, still once.
  const helpScene = (extra = {}) => sampleChoiceScene({
    press: 'press-1',
    misses: 1,
    help: {
      level: 1,
      hint: { speaker: 'beeper', text: 'Look at the keys.', clipUrl: null },
      say: null,
      art: { backdrop: 'backdrop', description: 'A hand rests on the keys.' },
      picture: 'Keys have letters.',
      ...extra,
    },
  });
  const helped = mountPlayer(helpScene());
  const helpedStage = assertNamedOnce(helped.box.node, 'Desk with computer parts. A hand rests on the keys.', 'first miss');
  assert.deepEqual(stageReadings(helpedStage, 'Desk with computer parts.'), { printed: 1, inAttrs: [] }, 'first miss: the base sentence is read once');
  assert.deepEqual(stageReadings(helpedStage, 'A hand rests on the keys.'), { printed: 1, inAttrs: [] }, 'first miss: the help sentence is read once');
  helped.player.destroy();

  // 3. Help art that replaces the picture: only the new description, once.
  const traded = mountPlayer(helpScene({ level: 2, stageMode: 'replace-after-trade' }));
  const tradedStage = assertNamedOnce(traded.box.node, 'A hand rests on the keys.', 'replaced picture');
  assert.deepEqual(stageReadings(tradedStage, 'Desk with computer parts.'), { printed: 0, inAttrs: [] }, 'replaced picture: the old description is gone');
  traded.player.destroy();

  // 4. No description (missing, empty, or only spaces): no paragraph, and the short label once.
  for (const [where, art] of [
    ['missing description', { backdrop: 'backdrop' }],
    ['empty description', { backdrop: 'backdrop', description: '' }],
    ['blank description', { backdrop: 'backdrop', description: '   ' }],
  ]) {
    const payload = sampleChoiceScene();
    payload.scene.art = art;
    const bare = mountPlayer(payload);
    const stages = bare.box.node.querySelectorAll('.story-stage');
    assert.equal(stages.length, 1, `${where}: one stage`);
    assert.equal(stages[0].querySelectorAll('.story-stage-desc').length, 0, `${where}: no description paragraph`);
    assert.equal(stages[0].getAttribute('aria-label'), 'Story scene picture', `${where}: the stage keeps its short label`);
    assert.deepEqual(stageReadings(stages[0], 'Story scene picture'), { printed: 0, inAttrs: ['div[aria-label]'] }, `${where}: the short label is given once and not printed`);
    bare.player.destroy();
  }
});

test('parent preview and child story progress cards render pins, auto voices, pictures, and Q2/S10 notices', async () => {
  const env = createFakeEnv();
  const audioEnv = createFakeAudioEnv();
  const card = parentMod.buildParentStoriesCard({
    lessonId: 'k-cs-m1-l01',
    version: 1,
    theme: { themeId: 'robots-and-inventors', version: 1 },
    choicePictures: { packId: 'k-computer-science', version: 1 },
    stories: [{
      storyId: 'parts',
      title: 'Meet the Parts',
      skill: 'Name computer parts',
      namedIdea: 'input and output',
      grownupTip: 'Point to the real keyboard.',
      calmLine: null,
      clipsPending: false,
      voices: [{ voiceId: 'af_heart', displayName: 'Heart' }, { voiceId: 'ef_dora', displayName: 'Dora' }],
      scenes: [{
        id: 's1',
        narration: { speaker: 'beeper', text: 'There are 2 parts.', spoken: 'There are two parts.', clipUrl: '/api/parent/story-media/k-cs-m1-l01/v1/abc/af_heart/r1/parts.s1.11.mp3' },
        action: {
          kind: 'question',
          question: {
            id: 'q1',
            type: 'choose-one',
            prompt: 'Which lets you type?',
            data: { options: [{ id: 'b', label: 'Speakers' }, { id: 'a', label: 'Keyboard' }] },
            choicePictures: { packId: 'k-computer-science', version: 1 },
            pictures: [{ optionId: 'a', from: 'pack', key: 'keyboard' }, { optionId: 'b', from: 'pack', key: 'speakers' }],
          },
          answers: [{ text: 'Keyboard' }],
          explanation: 'A keyboard has letter keys.',
        },
        miss: {
          narration: { speaker: 'beeper', text: 'Look for keys.', clipUrl: null },
          pictureAfterMiss: 'Keys glow.',
          pictureThatStays: 'Keys stay lit.',
          labels: ['letters'],
          childCanMove: 'Tile cards',
        },
      }],
    }],
  }, {
    apiOrigin: 'https://api.gekedu.com',
    doc: env.doc,
    urlApi: audioEnv.urlApi,
    fetchFn: async (url, init) => {
      audioEnv.fetches.push({ url, credentials: init?.credentials });
      return audioEnv.makeResponse({});
    },
  });

  assert.ok(card.querySelector('#parent-stories-pins').textContent.includes('robots-and-inventors v1'));
  assert.ok(card.querySelector('#parent-stories-pins').textContent.includes('k-computer-science v1'));
  assert.ok(card.textContent.includes('Heart, Dora'));
  assert.ok(card.textContent.includes('automatically'));
  assert.ok(card.textContent.includes('Spoken form: There are two parts.'));
  // Zero direct cross-origin <audio src> before click; clicking fetches with credentials and plays blob:.
  assert.equal(card.querySelector('audio'), null);
  const clipBtn = card.querySelector('.parent-story-audio-btn');
  assert.equal(clipBtn.getAttribute('data-clip-url'), 'https://api.gekedu.com/api/parent/story-media/k-cs-m1-l01/v1/abc/af_heart/r1/parts.s1.11.mp3');
  clipBtn.click();
  await flushMicrotasks();
  assert.deepEqual(audioEnv.fetches[0], { url: 'https://api.gekedu.com/api/parent/story-media/k-cs-m1-l01/v1/abc/af_heart/r1/parts.s1.11.mp3', credentials: 'include' });
  const audio = card.querySelector('audio');
  assert.equal(audio.getAttribute('src'), 'blob:gek-test-1');
  assert.equal(audio.hasAttribute('crossorigin'), false);
  clipBtn.click();
  assert.deepEqual(audioEnv.revoked, ['blob:gek-test-1']);
  const optionImgs = card.querySelectorAll('img');
  assert.equal(optionImgs[0].getAttribute('src'), 'choice-icons/k-computer-science/v1/speakers.svg');
  assert.equal(optionImgs[1].getAttribute('src'), 'choice-icons/k-computer-science/v1/keyboard.svg');
  assert.equal(optionImgs[0].getAttribute('alt'), '');

  const progress = parentMod.buildChildStoriesCard({
    stories: [{
      storyId: 'parts',
      title: 'Meet the Parts',
      sceneCount: 3,
      started: true,
      sceneIndex: 1,
      timesFinished: 0,
      scenes: [{ sceneId: 's1', tries: 2, misses: 1, lastAt: 1700000000000 }],
    }],
  }, { doc: env.doc });
  assert.ok(progress.textContent.includes('never count toward mastery'));
  assert.ok(progress.textContent.includes('At scene 2 of 3'));
  assert.ok(progress.textContent.includes('s1: 2 tries, 1 misses'));
  assert.equal(parentMod.buildParentStoriesCard({ stories: [] }, { doc: env.doc }), null);
});

test('Chad #4839 regressions: host screen transition stops audio, aborts fetch, removes key handlers, and revokes parent preview URLs', async () => {
  const identity = await import('../../site/js/identity.js');
  const ui = await import('../../site/js/ui.js');
  const actor = 'family01.student1';
  const signIn = () => identity.setIdentity({ family: 'family01', child: 'student1' });
  const clip = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.main.1111.mp3';
  const audible = () => sampleChoiceScene({ clipsPending: false, clipUrl: clip });
  const make = (env, audio, options = {}) => playerMod.createStoryPlayer(audible(), {
    doc: env.doc, win: env.win, storage: env.storage, urlApi: audio.urlApi,
    fetch: async () => audio.makeResponse({ actor }), ...options,
  });

  // 1. Live player torn down automatically when someoneElseScreen replaces #app.
  signIn();
  {
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    const p = make(env, audio);
    await p.readyAudio();
    const a = env.createdAudio[0];
    const pauses = a.pauseCalls;
    identity.forgetPageIdentity();
    ui.someoneElseScreen(() => {});
    assert.ok(boot.appEl.querySelector('#someone-else-title'));
    assert.ok(a.pauseCalls - pauses >= 1, 'audio paused on host screen transition');
    assert.equal(audio.revoked.length, 1, 'blob URL revoked on host screen transition');
    assert.equal(env.win.listenerCount('keydown'), 0, 'keydown listener removed on host screen transition');
    env.win.dispatchKey('r');
    await flushMicrotasks();
    assert.equal(a.playCalls, 1, 'pressing R after sign-in screen cannot replay prior child clip');
    signIn();
  }

  // 2. Pending audio fetch aborted on host screen transition (zero late blobs).
  {
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    let signal = null;
    let resolve = null;
    const p = make(env, audio, {
      fetch: (_url, init) => { signal = init.signal; return new Promise((r) => { resolve = r; }); },
    });
    identity.forgetPageIdentity();
    ui.someoneElseScreen(() => {});
    assert.equal(signal.aborted, true, 'pending fetch aborted on screen switch');
    resolve(audio.makeResponse({ actor }));
    await p.readyAudio();
    assert.equal(audio.created.length, 0, 'zero late blobs created');
    signIn();
  }

  // 3. Parent preview blob URL revoked when ui.show replaces the screen.
  {
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    const card = parentMod.buildParentStoriesCard({
      stories: [{
        storyId: 's',
        title: 'Story',
        voices: [],
        scenes: [{ id: 's1', narration: { speaker: 'beeper', text: 'Hi', clipUrl: clip.replace('/student/', '/parent/') }, action: { kind: 'next', label: 'Next' } }],
      }],
    }, { doc: env.doc, urlApi: audio.urlApi, fetchFn: async () => audio.makeResponse() });
    ui.show(card);
    card.querySelector('.parent-story-audio-btn').click();
    await flushMicrotasks();
    assert.equal(audio.created.length, 1);
    identity.supersede();
    ui.show(boot.doc.createElement('p'));
    assert.equal(audio.revoked.length, 1, 'parent preview blob URL revoked on screen replacement');
  }
});

test('Chad #4839 regressions: strict x-gek-as tag and forced visible captions on error with saved captions off', async () => {
  const identity = await import('../../site/js/identity.js');
  const actor = 'family01.student1';
  const clip = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.main.2222.mp3';
  identity.setIdentity({ family: 'family01', child: 'student1' });

  // Missing x-gek-as tag must refuse playback and keep captions visible.
  {
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    env.storage.setItem(playerMod.CAPTIONS_PREF_KEY, 'off');
    const p = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: clip }), {
      doc: env.doc, win: env.win, storage: env.storage, urlApi: audio.urlApi,
      fetch: async () => audio.makeResponse({ actor: null }),
    });
    await p.readyAudio();
    assert.equal(env.createdAudio.length, 0);
    assert.equal(audio.created.length, 0);
    assert.equal(boot.appEl.querySelector('#story-caption-text').hidden, false);
    assert.equal(boot.appEl.querySelector('#story-words-toggle').disabled, true);
    assert.equal(boot.appEl.querySelector('#story-words-toggle').getAttribute('aria-pressed'), 'true');
    p.destroy();
  }

  // Missing captured child identity must refuse playback.
  {
    identity.forgetPageIdentity();
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    const p = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: clip }), {
      doc: env.doc, win: env.win, storage: env.storage, urlApi: audio.urlApi,
      fetch: async () => audio.makeResponse({ actor }),
    });
    await p.readyAudio();
    assert.equal(audio.created.length, 0);
    identity.setIdentity({ family: 'family01', child: 'student1' });
    p.destroy();
  }

  // 401, network error, and play() rejection all force captions visible when saved pref was off.
  for (const mode of ['401', 'network', 'play-reject']) {
    const env = createFakeEnv();
    const audio = createFakeAudioEnv();
    env.storage.setItem(playerMod.CAPTIONS_PREF_KEY, 'off');
    const p = playerMod.createStoryPlayer(sampleChoiceScene({ clipsPending: false, clipUrl: clip }), {
      doc: env.doc, win: env.win, storage: env.storage, urlApi: audio.urlApi,
      fetch: async () => {
        if (mode === '401') return audio.makeResponse({ ok: false, status: 401 });
        if (mode === 'network') throw new Error('offline');
        return audio.makeResponse({ actor });
      },
      mount: (node) => {
        if (mode === 'play-reject') {
          const orig = env.doc.createElement;
          env.doc.createElement = (tag) => {
            const el = orig(tag);
            if (String(tag).toLowerCase() === 'audio') el.playReject = true;
            return el;
          };
        }
        boot.appEl.replaceChildren(node);
      },
    });
    await p.readyAudio();
    assert.equal(boot.appEl.textContent.includes(playerMod.VOICE_OFF_TEXT), true, mode);
    assert.equal(boot.appEl.querySelector('#story-caption-text').hidden, false, `${mode} forces caption visible`);
    assert.equal(boot.appEl.querySelector('#story-words-toggle').disabled, true, `${mode} locks words toggle`);
    p.destroy();
  }
});

test('Chad #4839 regressions: voice persists across actions, out-of-order switchVoice discarded, stale retires pendingPress', async () => {
  const identity = await import('../../site/js/identity.js');
  const actor = 'family01.student1';
  identity.setIdentity({ family: 'family01', child: 'student1' });
  const savedFetch = globalThis.fetch;
  try {
    // 1. Voice query sent on scene, answer, next, and again.
    const initial = sampleChoiceScene();
    const voices = ['af_heart', 'am_adam', 'bf_emma'].map((voiceId) => ({ voiceId, displayName: voiceId }));
    const requests = [];
    globalThis.fetch = async (url) => {
      const u = new URL(url, 'https://example.invalid');
      const voiceId = u.searchParams.get('voice') ?? 'af_heart';
      requests.push([u.pathname.split('/').pop(), voiceId]);
      return { ok: true, headers: { get: () => actor }, json: async () => ({ ...initial, voiceId, clipsPending: false }) };
    };
    const p = playerMod.createStoryPlayer(initial, { voices });
    await p.switchVoice('am_adam');
    boot.appEl.querySelector('.story-choice').click();
    await p.submitAnswer();
    await p.goNext();
    await p.readAgain();
    assert.deepEqual(requests.map((pair) => pair[1]), ['am_adam', 'am_adam', 'am_adam', 'am_adam']);

    // Out-of-order slow switchVoice cannot overwrite a newer switchVoice.
    const pending = [];
    globalThis.fetch = (url) => {
      const u = new URL(url, 'https://example.invalid');
      const voiceId = u.searchParams.get('voice');
      return new Promise((resolve) => {
        pending.push({ voiceId, resolve: () => resolve({ ok: true, headers: { get: () => actor }, json: async () => ({ ...initial, voiceId, clipsPending: false }) }) });
      });
    };
    const slow = p.switchVoice('af_heart');
    const fast = p.switchVoice('bf_emma');
    pending[1].resolve();
    await fast;
    pending[0].resolve();
    await slow;
    assert.equal(p.getState().voiceId, 'bf_emma', 'out-of-order earlier voice reply discarded');
    p.destroy();

    // 2. Definitive stale reply retires pendingPress so next submit uses new server press token and fresh tryId.
    const replies = [];
    const calls = [];
    globalThis.fetch = async (_url, init) => {
      calls.push(JSON.parse(init.body));
      return { ok: true, headers: { get: () => actor }, json: async () => replies.shift() };
    };
    const p2 = playerMod.createStoryPlayer(sampleChoiceScene());
    const newer = '00000000-0000-4000-8000-000000000001';
    boot.appEl.querySelector('.story-choice').click();
    for (let i = 0; i < 2; i += 1) {
      replies.push({ ...sampleChoiceScene({ press: newer }), stale: true, saved: false, result: 'not-yet' });
      await p2.submitAnswer();
    }
    assert.equal(p2.getState().scene.action.press, newer);
    assert.equal(calls[1].press, newer, 'second submission uses new server press token');
    assert.notEqual(calls[1].tryId, calls[0].tryId, 'second submission uses a fresh tryId');
    p2.destroy();
  } finally {
    globalThis.fetch = savedFetch;
  }
});

test('Chad #4839/#4863/#4928 regressions: ordered art layers with repeats, multi-capacity bins with focus, Option B text-only cues, and shared worksheet check route with recovery', async () => {
  const payload = sampleChoiceScene({ help: { level: 3, canMove: true, movable: 'Move two cards into the two spots.' } });
  payload.scene.art.layers = ['counterToken', 'counterToken', 'badge'];
  const realSheet = (canAnswer = false) => ({
    lessonId: payload.lessonId,
    version: payload.version,
    title: 'Meet the Parts',
    canAnswer,
    teaching: {
      goal: [{ kind: 'text', text: 'Name parts.' }],
      teach: [{ kind: 'text', text: 'A keyboard types.' }],
      worked: [{ kind: 'text', text: 'Tap keys.' }],
    },
    worksheet: {
      guided: [{ id: 'g1', type: 'number-entry', prompt: 'How many parts are on the desk?', data: {} }],
    },
  });
  let exits = 0;
  const savedFetch = globalThis.fetch;
  const apiCalls = [];
  let mode = 'read-only';
  let deferredSheet = null;
  globalThis.fetch = async (url) => {
    const u = String(url);
    apiCalls.push(u);
    if (mode === 'sheet-deferred' && !u.endsWith('/work')) {
      return new Promise((resolve) => { deferredSheet = resolve; });
    }
    if (mode === 'sheet-fail' && !u.endsWith('/work')) {
      return { ok: false, status: 503, headers: { get: () => 'family01.student1' }, json: async () => ({ error: 'offline' }) };
    }
    if (mode === 'work-fail' && u.endsWith('/work')) {
      return { ok: false, status: 503, headers: { get: () => 'family01.student1' }, json: async () => ({ error: 'offline' }) };
    }
    if (u.endsWith('/work')) {
      return { ok: true, headers: { get: () => 'family01.student1' }, json: async () => ({ drafts: {}, last: {} }) };
    }
    return { ok: true, headers: { get: () => 'family01.student1' }, json: async () => realSheet(mode === 'work-fail' || mode === 'answerable') };
  };
  try {
    const p = playerMod.runStoryPlayer(payload, () => { exits += 1; });
    const stage = boot.appEl.querySelector('.story-stage');
    const sources = stage.querySelectorAll('img').map((img) => img.getAttribute('src'));
    assert.deepEqual(sources, [
      'themes/robots-and-inventors/v1/backdrop.webp',
      'themes/robots-and-inventors/v1/counter-token.svg',
      'themes/robots-and-inventors/v1/counter-token.svg',
      'themes/robots-and-inventors/v1/badge.svg',
      'themes/robots-and-inventors/v1/guide-encourage.png',
    ], 'renders every ordered art layer including repeats');

    // Exact two cards & two spots with focus restoration on select -> spot, place -> next piece, return -> piece.
    const pieces = boot.appEl.querySelectorAll('.story-token');
    assert.deepEqual(pieces.map((b) => b.textContent), ['Card 1', 'Card 2']);
    pieces[0].click();
    assert.equal(boot.appEl.querySelector('.story-token').getAttribute('aria-pressed'), 'true');
    assert.equal(boot.doc.activeElement.getAttribute('data-spot-id'), 'spot-1', 'selecting piece focuses first open spot');
    boot.appEl.querySelectorAll('.story-spot-btn')[1].click();
    assert.ok(boot.appEl.querySelector('#story-movable-status').textContent.includes('Placed Card 1 in Spot 2'));
    assert.equal(boot.doc.activeElement.getAttribute('data-piece-id'), 'piece-2', 'placing piece focuses next unplaced piece');
    const placedBtn = boot.appEl.querySelectorAll('.story-token').find((b) => b.getAttribute('data-placed-spot') === 'spot-2');
    assert.ok(placedBtn, 'piece visibly moved into destination spot');
    placedBtn.click();
    assert.ok(boot.appEl.querySelector('#story-movable-status').textContent.includes('Returned Card 1 from Spot 2'));
    assert.equal(boot.doc.activeElement.getAttribute('data-piece-id'), 'piece-1', 'returning piece focuses returned piece');

    // Direct runStoryPlayer -> Go to the check mounts the REAL worksheet question (never summary-only, never /today, /sessions, /tries, or generic render).
    boot.appEl.querySelector('#story-go-check').click();
    await flushMicrotasks();
    await flushMicrotasks();
    assert.equal(exits, 0, 'Go to the check does not route to generic lesson list');
    assert.ok(boot.appEl.querySelector('#worksheet'), 'real worksheet screen mounted');
    assert.ok(boot.appEl.textContent.includes('How many parts are on the desk?'));
    assert.ok(apiCalls.some((u) => u.includes(`/api/student/worksheets/${payload.lessonId}/${payload.version}`)));
    assert.equal(apiCalls.some((u) => u.includes('/today') || u.includes('/sessions') || u.includes('/tries')), false);
    p.destroy();

    // Failing worksheet GET keeps reachable screen with live alert, Back, and Retry -> Retry succeeds.
    mode = 'sheet-fail';
    const pFail1 = playerMod.runStoryPlayer(payload, () => { exits += 1; });
    boot.appEl.querySelector('#story-go-check').click();
    await flushMicrotasks();
    await flushMicrotasks();
    assert.ok(boot.appEl.querySelector('#story-check-screen'));
    assert.ok(boot.appEl.querySelector('#story-check-back'));
    assert.equal(boot.appEl.querySelector('#story-check-retry').hidden, false);
    assert.ok(boot.appEl.querySelector('#story-check-error').textContent.length > 0);
    mode = 'answerable';
    boot.appEl.querySelector('#story-check-retry').click();
    await flushMicrotasks();
    await flushMicrotasks();
    assert.ok(boot.appEl.querySelector('#worksheet'), 'Retry recovers to real answerable worksheet');
    assert.ok(boot.appEl.textContent.includes('How many parts are on the desk?'));
    pFail1.destroy();

    // Failing /work GET after canAnswer:true worksheet GET keeps reachable screen with Back and Retry.
    mode = 'work-fail';
    const pFail2 = playerMod.runStoryPlayer(payload, () => { exits += 1; });
    boot.appEl.querySelector('#story-go-check').click();
    await flushMicrotasks();
    await flushMicrotasks();
    assert.ok(boot.appEl.querySelector('#story-check-screen'));
    assert.ok(boot.appEl.querySelector('#story-check-back'));
    assert.equal(boot.appEl.querySelector('#story-check-retry').hidden, false);
    assert.ok(boot.appEl.querySelector('#story-check-error').textContent.length > 0);
    pFail2.destroy();

    // Pressing Back while worksheet GET is pending invalidates the late reply.
    mode = 'sheet-deferred';
    const pBack = playerMod.runStoryPlayer(payload, () => { exits += 1; });
    boot.appEl.querySelector('#story-go-check').click();
    await flushMicrotasks();
    assert.ok(boot.appEl.querySelector('#story-check-back'));
    boot.appEl.querySelector('#story-check-back').click();
    const exitsAfterBack = exits;
    assert.equal(exitsAfterBack, 1);
    deferredSheet({ ok: true, headers: { get: () => 'family01.student1' }, json: async () => realSheet(false) });
    await flushMicrotasks();
    await flushMicrotasks();
    assert.equal(boot.appEl.querySelector('#worksheet'), null, 'late reply after Back never overwrites screen');
    pBack.destroy();

    // Multi-capacity bins: "Move four counters into two bins." places ALL 4 counters without stalling after 2.
    const pBins = playerMod.createStoryPlayer(sampleChoiceScene({ help: { level: 3, canMove: true, movable: 'Move four counters into two bins.' } }));
    assert.equal(boot.appEl.querySelectorAll('.story-token').length, 4);
    for (let i = 0; i < 4; i += 1) {
      const nextToken = boot.appEl.querySelector('.story-movable-tray').querySelectorAll('.story-token')[0];
      assert.ok(nextToken, `counter ${i + 1} still in tray`);
      nextToken.click();
      const bins = boot.appEl.querySelectorAll('.story-spot-btn');
      assert.ok(bins.length === 2, 'both bins stay open as multi-capacity destinations');
      bins[i % 2].click();
    }
    assert.equal(boot.appEl.querySelector('.story-movable-tray').querySelectorAll('.story-token').length, 0, 'all 4 counters placed');
    assert.equal(boot.appEl.querySelector('.story-movable-board').querySelectorAll('.story-token').length, 4, 'all 4 counters visible in bins');
    assert.equal(boot.doc.activeElement.getAttribute('data-piece-id'), 'piece-4', 'final placement focuses placed piece');
    pBins.destroy();

    // Option B (Ace #4921): unstructured text-only cues with guide-only art render guidance only (zero fabricated buttons).
    for (const cue of ['Slide gears onto the tray.', 'the bars, to line them up.', 'Slide the marker along the picture.']) {
      const pText = playerMod.createStoryPlayer(sampleChoiceScene({
        help: { level: 3, canMove: true, movable: cue, art: { backdrop: 'backdrop', layers: ['guideEncourage'], description: 'Guide only.' } },
      }));
      assert.equal(boot.appEl.querySelectorAll('.story-token').length, 0, cue);
      assert.ok(boot.appEl.textContent.includes(cue), cue);
      pText.destroy();
    }
  } finally {
    globalThis.fetch = savedFetch;
  }
});

test('Chad #4863/#4928 3a regressions: late voice rejection, interrupted resume abort, and stale reused-element callbacks', async () => {
  const identity = await import('../../site/js/identity.js');
  const actor = 'family01.student1';
  identity.setIdentity({ family: 'family01', child: 'student1' });
  const env = createFakeEnv();
  const audioEnv = createFakeAudioEnv();
  const pendingPlays = [];
  const savedListeners = [];
  let audioElRef = null;
  let audioCreated = 0;
  const origCreate = env.doc.createElement;
  env.doc.createElement = (tag) => {
    const el = origCreate(tag);
    if (String(tag).toLowerCase() === 'audio') {
      audioCreated += 1;
      audioElRef = el;
      const origAdd = el.addEventListener.bind(el);
      el.addEventListener = (type, fn) => {
        savedListeners.push({ type, fn, loadCount: pendingPlays.length });
        origAdd(type, fn);
      };
      el.play = () => {
        el.playCalls += 1;
        return new Promise((resolve, reject) => pendingPlays.push({ resolve, reject }));
      };
    }
    return el;
  };
  const clip1 = '/api/student/story-media/l1/v1/abc/af_heart/r1/s2.main.1111.mp3';
  const clip2 = '/api/student/story-media/l1/v1/abc/am_adam/r1/s2.main.2222.mp3';
  const initial = sampleChoiceScene({ clipsPending: false, clipUrl: clip1 });
  const p = playerMod.createStoryPlayer(initial, {
    doc: env.doc,
    win: env.win,
    storage: env.storage,
    urlApi: audioEnv.urlApi,
    voices: [{ voiceId: 'af_heart', displayName: 'Heart' }, { voiceId: 'am_adam', displayName: 'Adam' }],
    fetch: async () => audioEnv.makeResponse({ actor }),
    transport: {
      getScene: async (_l, _v, _s, voiceId) => ({
        ...initial,
        voiceId,
        scene: { ...initial.scene, narration: { ...initial.scene.narration, clipUrl: clip2 } },
      }),
      answer: async () => initial,
      next: async () => initial,
      again: async () => initial,
      resolveClip: (c) => (c ? `https://api.gekedu.com${c}` : null),
    },
  });
  await flushMicrotasks();
  assert.equal(audioCreated, 1);
  assert.equal(pendingPlays.length, 1);
  pendingPlays[0].resolve();
  await flushMicrotasks();

  // Order 1: Pause -> Resume (pending) -> Pause -> earlier Resume rejects AbortError.
  p.togglePauseResume(); // Pause
  p.togglePauseResume(); // Resume (pendingPlays[1])
  p.togglePauseResume(); // Pause again
  pendingPlays[1].reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
  await flushMicrotasks();
  assert.deepEqual(audioEnv.revoked, [], 'interrupted resume never revokes active clip');
  assert.equal(boot.appEl.querySelector('#story-pause-resume').disabled, false);
  assert.equal(boot.appEl.querySelector('#story-pause-resume').textContent, 'Resume');
  assert.equal(boot.appEl.querySelector('#story-audio-status').textContent, '');

  // Order 2: Pause -> Resume (pending) -> Pause -> Resume succeeds -> earlier Resume rejects AbortError.
  p.togglePauseResume(); // Resume (pendingPlays[2])
  p.togglePauseResume(); // Pause
  p.togglePauseResume(); // Resume again (pendingPlays[3])
  pendingPlays[3].resolve();
  await flushMicrotasks();
  pendingPlays[2].reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
  await flushMicrotasks();
  assert.deepEqual(audioEnv.revoked, [], 'late abort after newer resume keeps blob alive');
  assert.equal(boot.appEl.querySelector('#story-pause-resume').disabled, false);
  assert.equal(boot.appEl.querySelector('#story-pause-resume').textContent, 'Pause');

  // Switch voice; save voice-1 callbacks and invoke them after voice 2 is paused.
  const v1Callbacks = savedListeners.filter((l) => l.loadCount === 0);
  await p.switchVoice('am_adam');
  await flushMicrotasks();
  pendingPlays[pendingPlays.length - 1].resolve();
  await flushMicrotasks();
  assert.deepEqual(audioEnv.revoked, ['blob:gek-test-1']);
  p.togglePauseResume(); // Pause voice 2
  assert.equal(boot.appEl.querySelector('#story-pause-resume').textContent, 'Resume');
  for (const cb of v1Callbacks) cb.fn();
  await flushMicrotasks();
  assert.equal(boot.appEl.querySelector('#story-pause-resume').textContent, 'Resume', 'voice-1 ended callback ignored');
  assert.deepEqual(audioEnv.revoked, ['blob:gek-test-1'], 'voice-1 error callback ignored');
  assert.equal(boot.appEl.querySelector('#story-audio-status').textContent, '');

  // Genuine active media error on voice 2 still falls back to captions cleanly.
  audioElRef.dispatch('error');
  await flushMicrotasks();
  assert.deepEqual(audioEnv.revoked, ['blob:gek-test-1', 'blob:gek-test-2']);
  assert.equal(boot.appEl.querySelector('#story-audio-status').textContent, playerMod.VOICE_OFF_TEXT);
  assert.equal(boot.appEl.querySelector('#story-pause-resume').disabled, true);
  p.destroy();
});

// ---------------------------------------------------------------------------------------------
// The page's policy refuses style attributes (#5310, #5319, #5323)

/** Where each item of the moving layer stood when its place was a style attribute (dev, d3c34162). */
const AMBIENT_PLACES = [
  ['ambient-at-leaf-top', 'ambient-item ambient-sway', 'top: -4px; left: 10px;'],
  ['ambient-at-leaf-bottom', 'ambient-item ambient-sway-bottom', 'bottom: 6px; right: 14px;'],
  ['ambient-at-sparkle', 'ambient-item ambient-twinkle', 'top: 18%; right: 18%;'],
  ['ambient-at-mote', 'ambient-item ambient-float', 'top: 34%; left: 22%;'],
  ['ambient-at-mote-far', 'ambient-item ambient-drift', 'top: 24%; left: 48%;'],
  ['ambient-at-spider', 'ambient-item ambient-peek ambient-critter', 'top: -2px; right: 30%;'],
  ['ambient-at-butterfly', 'ambient-item ambient-drift ambient-critter', 'bottom: 22%; left: 34%;'],
  ['ambient-at-ladybird', 'ambient-item ambient-float ambient-critter', 'bottom: 14%; right: 28%;'],
];

test('the moving layer stands its eight items by class: no style attribute is written, and each class keeps the place the item had', () => {
  const env = createFakeEnv();
  const layer = ambient.buildAmbientLayer({ art: { motion: 'gentle' }, theme: { themeId: 'dinosaurs', version: 1 }, motionOn: true, doc: env.doc });
  const items = layer.querySelectorAll('svg');
  assert.deepEqual(items.map((svg) => svg.className), AMBIENT_PLACES.map(([at, rest]) => `${rest} ${at}`), 'eight items, in the order they were drawn before, each with one place');
  for (const el of [layer, ...layer._all()]) assert.equal(el.hasAttribute('style'), false, `${el.tagName}.${el.className} carries no style attribute`);
  assert.deepEqual([layer.className, layer.getAttribute('aria-hidden'), layer.dataset.motion, layer.dataset.theme], ['ambient-layer', 'true', 'on', 'dinosaurs']);
  assert.ok(items.every((svg) => svg.getAttribute('aria-hidden') === 'true' && svg.getAttribute('focusable') === 'false' && svg.children.length >= 1), 'each is still a drawn, decorative picture');
  assert.equal(ambient.buildAmbientLayer({ art: { motion: 'still' }, doc: env.doc }).querySelectorAll('svg').length, 0, 'a still scene draws none');

  // Each place is one rule in the stylesheet, with exactly the two offsets the item had.
  const css = readFileSync(path.join(ROOT, 'site/css/story-player.css'), 'utf8');
  for (const [at, , place] of AMBIENT_PLACES) {
    const rules = [...css.matchAll(new RegExp(`\\.${at}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1].replace(/\s+/g, ' ').trim());
    assert.deepEqual(rules, [place], `.${at}`);
  }
  assert.deepEqual([...new Set([...css.matchAll(/\.ambient-at-[a-z-]+/g)].map((m) => m[0].slice(1)))].sort(), AMBIENT_PLACES.map(([at]) => at).sort(), 'no place is left over in the stylesheet, and none is missing');
  assert.match(css.slice(css.indexOf('.ambient-item {'), css.indexOf('}', css.indexOf('.ambient-item {'))), /position:\s*absolute/, 'a place is an offset of an absolutely placed item');

  // No story module writes a style attribute or a style sheet of its own: the policy would refuse it.
  for (const file of ['story-ambient.js', 'story-player.js', 'story-sheets.js', 'story-props.js', 'story-parent-preview.js']) {
    const js = readFileSync(path.join(ROOT, 'site/js', file), 'utf8');
    assert.equal(/setAttribute\(\s*['"]style['"]|cssText|createElement\(\s*['"]style['"]\)|style\s*=\s*['"`]/.test(js), false, `${file} writes no style attribute`);
  }
});

// ---------------------------------------------------------------------------------------------
// The voice picker (#5310 follow-up, #5323)

test('the voice picker draws the chosen voice on a face that wraps, and the real picker over it is still the one control', async () => {
  const env = createFakeEnv();
  let mounted = null;
  const switched = [];
  const LONG = 'TEST Voice with a long name that has to wrap';
  const voices = [{ voiceId: 'af_heart', displayName: 'Heart' }, { voiceId: 'am_adam', displayName: LONG }];
  const open = (payload, list) => playerMod.createStoryPlayer(payload, {
    doc: env.doc, win: env.win, storage: env.storage, voices: list,
    transport: { resolveClip: () => null, getScene: async (_l, _v, _s, voice) => { switched.push(voice); return { ...payload, voiceId: voice }; } },
    mount: (node) => { mounted = node; }, checkpoint: () => () => {}, getActor: () => 'fam1.child1', requireChildTag: false,
  });
  const parts = () => {
    const wrap = mounted.querySelector('.story-voice-wrap');
    const picker = wrap.querySelector('.story-voice-picker');
    return { wrap, picker, select: picker.querySelector('select'), face: picker.querySelector('.story-voice-face') };
  };
  const shape = ({ wrap, picker }) => [wrap.children.map((el) => `${el.tagName}.${el.className}`), picker.children.map((el) => `${el.tagName}.${el.className}`)];

  // No voice to offer: the picker is off, and its face says so in full.
  const off = open(sampleChoiceScene(), voices);
  let now = parts();
  assert.deepEqual(shape(now), [['LABEL.', 'SPAN.story-voice-picker'], ['SELECT.story-voice-select', 'SPAN.story-voice-face']], 'the label, then the picker: the real control first, its face directly after it');
  assert.deepEqual([now.select.disabled, now.select.id, now.select.getAttribute('aria-label'), now.wrap.querySelector('label').getAttribute('for')], [true, 'story-voice-select', 'Choose story voice', 'story-voice-select']);
  assert.deepEqual([now.face.textContent, now.face.getAttribute('aria-hidden'), now.face.children.length], [playerMod.VOICE_OFF_TEXT, 'true', 0], 'the face is the words of the one option, as text, and is hidden from readers: the picker itself says them');
  assert.equal(mounted.querySelectorAll('select').length, 1, 'one picker');
  off.destroy();

  // Voices offered: the face shows the chosen one's name, and follows the picker when it changes.
  const on = open(sampleChoiceScene({ clipsPending: false }), voices);
  now = parts();
  assert.deepEqual(shape(now), [['LABEL.', 'SPAN.story-voice-picker'], ['SELECT.story-voice-select', 'SPAN.story-voice-face']]);
  assert.deepEqual([now.select.disabled, now.select.querySelectorAll('option').map((o) => [o.getAttribute('value'), o.textContent, o.hasAttribute('selected')])], [false, [['af_heart', 'Heart', true], ['am_adam', LONG, false]]]);
  assert.equal(now.face.textContent, 'Heart');
  now.select.value = 'am_adam';
  now.select.dispatch('change');
  assert.equal(now.face.textContent, LONG, 'the face changes at once, before any reply');
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(switched, ['am_adam'], 'and the change is still the picker\'s own: the voice is switched once');
  now = parts();
  assert.deepEqual([now.face.textContent, now.select.querySelectorAll('option').filter((o) => o.hasAttribute('selected')).map((o) => o.getAttribute('value'))], [LONG, ['am_adam']], 'drawn again after the reply, the face and the picker agree');
  on.destroy();

  // The stylesheet: the face wraps and is never cut; the picker covers it, unseen, and lends it its focus ring.
  const css = readFileSync(path.join(ROOT, 'site/css/story-player.css'), 'utf8');
  const rule = (selector) => { const at = css.indexOf(`${selector} {`); assert.ok(at >= 0, `${selector} has a rule`); return css.slice(at, css.indexOf('}', at)); };
  assert.match(rule('.story-voice-face'), /overflow-wrap:\s*anywhere/);
  assert.match(rule('.story-voice-face'), /min-height:\s*48px/);
  assert.equal(/nowrap|text-overflow|overflow(-x|-y)?:\s*(hidden|clip)|max-height|-webkit-line-clamp/.test(rule('.story-voice-face')), false, 'no rule cuts the face\'s words off');
  assert.equal(/nowrap|text-overflow|overflow(-x|-y)?:\s*(hidden|clip)/.test(rule('.story-voice-picker')), false);
  assert.match(rule('.story-voice-picker'), /position:\s*relative/);
  assert.match(rule('.story-voice-picker'), /max-width:\s*min\(14rem, 100%\)/, 'never wider than the toolbar');
  for (const want of [/position:\s*absolute/, /inset:\s*0/, /width:\s*100%/, /height:\s*100%/, /opacity:\s*0/]) assert.match(rule('.story-voice-select'), want);
  assert.equal(/display:\s*none|visibility:\s*hidden|pointer-events:\s*none/.test(rule('.story-voice-select')), false, 'the real picker is unseen, not gone: it still takes the press and the focus');
  assert.match(rule('.story-voice-select:focus-visible + .story-voice-face'), /outline:\s*3px solid var\(--focus\)/);
  assert.ok(css.includes('.story-voice-select:disabled + .story-voice-face {'), 'a picker that is off looks off');
});
