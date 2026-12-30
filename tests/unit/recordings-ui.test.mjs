// Unit/DOM tests for FORMAT2-IMPL-OPERATOR-RECORDINGS-UI (site/js/recordings.js + lessons.js hooks).
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Minimal offline DOM mock matching ui.js h() + show() expectations.
function makeNode(tag, text = '') {
  const attrs = new Map();
  const listeners = new Map();
  const node = {
    nodeType: tag === '#text' ? 3 : 1,
    tagName: tag.toUpperCase(),
    textContent: text,
    disabled: false,
    children: [],
    dataset: {},
    setAttribute(k, v) {
      attrs.set(k, String(v));
      if (k === 'id') node.id = String(v);
      if (k === 'disabled') node.disabled = true;
      if (k.startsWith('data-')) node.dataset[k.slice(5)] = String(v);
    },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    addEventListener(t, fn) {
      if (!listeners.has(t)) listeners.set(t, []);
      listeners.get(t).push(fn);
    },
    async click() {
      for (const fn of listeners.get('click') || []) {
        await fn({ currentTarget: node, preventDefault() {} });
      }
    },
    append(...items) {
      for (const it of items) node.children.push(it);
    },
    prepend(...items) {
      node.children.unshift(...items);
    },
    replaceChildren(...items) {
      node.children = [...items];
    },
  };
  return node;
}

class FakeNode {}
function textOf(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.nodeType === 3) return node.textContent;
  return node.children.length ? node.children.map(textOf).join('') : (node.textContent || '');
}
function findAll(root, pred, out = []) {
  if (!root || typeof root === 'string' || root.nodeType === 3) return out;
  if (pred(root)) out.push(root);
  for (const c of root.children || []) findAll(c, pred, out);
  return out;
}
function findOne(root, pred) {
  return findAll(root, pred)[0] ?? null;
}
function byId(root, id) {
  return findOne(root, (n) => n.getAttribute?.('id') === id);
}
function byClass(root, cls) {
  return findAll(root, (n) => (n.getAttribute?.('class') || '').split(/\s+/).includes(cls));
}

const appRoot = makeNode('div');
appRoot.setAttribute('id', 'app');

globalThis.Node = FakeNode;
globalThis.document = {
  getElementById: (id) => (id === 'app' ? appRoot : null),
  addEventListener() {},
  createElement: (tag) => {
    const n = makeNode(tag);
    Object.setPrototypeOf(n, FakeNode.prototype);
    return n;
  },
  createTextNode: (t) => {
    const n = makeNode('#text', String(t));
    Object.setPrototypeOf(n, FakeNode.prototype);
    return n;
  },
};
globalThis.window = { addEventListener() {}, location: { hash: '' } };

const calls = [];
let mockHandler = async () => ({ status: 200, json: {} });
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : undefined });
  const r = await mockHandler(String(url), init.method || 'GET', init.body ? JSON.parse(init.body) : undefined);
  return {
    ok: r.status >= 200 && r.status < 300,
    status: r.status,
    headers: { get: () => null },
    json: async () => r.json,
  };
};

const { ApiError } = await import('../../site/js/api.js');
const { refusalText, recordingsCard, recordingImportProblems } = await import('../../site/js/recordings.js');
const { operatorLessonsCard } = await import('../../site/js/lessons.js');

const basePack = (over = {}) => ({
  lessonId: 'grade-2/math/m2-l04',
  version: 3,
  identity: 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
  storyId: 's1',
  voiceId: 'af_heart',
  revision: 2,
  state: 'draft',
  displayName: 'Heart',
  listenedBy: 'Jay',
  listenedOn: '2026-12-30',
  clipCount: 4,
  forThisIdentity: true,
  ingestedAt: 1700000000000,
  releasedAt: null,
  withdrawnAt: null,
  ...over,
});

const f2Lesson = (over = {}) => ({
  lessonId: 'grade-2/math/m2-l04',
  version: 3,
  title: "Beeper's Gear Dispatch",
  standard: 'math/MA.2.AR.1.1',
  state: 'draft',
  sha256: 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
  changeId: 'chg-token-99',
  format: 2,
  hasGame: false,
  blockers: [],
  stories: [{ storyId: 's1', title: 'Who Has More?' }, { storyId: 's2', title: 'Empty Story' }],
  ...over,
});

test('SPEC A.5: all 9 refusal messages match verbatim', () => {
  assert.equal(refusalText(new ApiError(409, 'not_listened')), 'Nobody has recorded listening to these recordings. Make a new revision with the listening record.');
  assert.equal(refusalText(new ApiError(409, 'lesson_changed')), "This lesson's files changed after these recordings were made. They need a new pack for the files as they are now.");
  assert.equal(refusalText(new ApiError(409, 'media_unavailable')), 'This server has nowhere to keep recordings.');
  assert.equal(refusalText(new ApiError(409, 'clip_missing', { clipId: 's1.line2' })), 'A recording has not arrived, or is not the one the pack names: s1.line2.');
  assert.equal(refusalText(new ApiError(409, 'pack_withdrawn')), 'This revision was withdrawn. Make a new revision.');
  assert.equal(refusalText(new ApiError(409, 'pack_changed')), 'Someone else changed this at the same moment. Look again.');
  assert.equal(refusalText(new ApiError(404, 'not_found')), 'This pack is no longer here. Look again.');
  assert.equal(refusalText(new ApiError(400, 'invalid_request')), 'The page sent something this server did not accept. Load the page again.');
  assert.equal(refusalText(new ApiError(500, 'boom')), 'That did not work. Look again, and try once more.');
  assert.equal(refusalText(new ApiError(0, 'offline')), 'That did not work. Look again, and try once more.');
});

test('SPEC A.2 & B.2: format 1 skips recordings card; format 2 mounts between game & release; changeId operator-only', async () => {
  calls.length = 0;
  mockHandler = async (url) => {
    if (url.endsWith('/api/operator/story-packs')) {
      return { status: 200, json: { packs: [], importProblems: [{ file: 'bad.json', problem: 'Unreadable pack' }] } };
    }
    if (url.endsWith('/grade-2%2Fmath%2Fm1-l01/1')) {
      return { status: 200, json: { lesson: f2Lesson({ lessonId: 'grade-2/math/m1-l01', version: 1, format: 1, stories: [], changeId: 'chg-f1' }), sheet: 's', files: [] } };
    }
    if (url.endsWith('/grade-2%2Fmath%2Fm2-l04/3')) {
      return { status: 200, json: { lesson: f2Lesson(), sheet: 's', files: [] } };
    }
    if (url.includes('/api/operator/story-packs?')) {
      return { status: 200, json: { packs: [basePack()], importProblems: [] } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const homeCard = await operatorLessonsCard(async () => {}, Promise.resolve({
    lessons: [
      f2Lesson({ lessonId: 'grade-2/math/m1-l01', version: 1 }),
      f2Lesson(),
    ],
    importProblems: ['lesson problem 1'],
  }));
  assert.match(textOf(byId(homeCard, 'lesson-import-problems')), /lesson problem 1/);
  assert.match(textOf(byId(homeCard, 'recording-import-problems')), /bad\.json: Unreadable pack/);

  // Open Format 1 lesson -> no #lesson-recordings, no filtered /story-packs?lesson= call, changeId shown
  const btns = byClass(homeCard, 'lesson-open');
  calls.length = 0;
  await btns[0].click();
  assert.equal(byId(appRoot, 'lesson-recordings'), null);
  assert.equal(textOf(byId(appRoot, 'lesson-change-id')), 'Change id: chg-f1');
  assert.equal(calls.some((c) => c.url.includes('story-packs')), false);

  // Open Format 2 lesson -> #lesson-recordings present BEFORE Release card; changeId shown; no <audio>
  await btns[1].click();
  const kids = appRoot.children;
  const recIdx = kids.findIndex((n) => n.getAttribute?.('id') === 'lesson-recordings');
  const relIdx = kids.findIndex((n) => textOf(n).includes('Release this version'));
  assert(recIdx >= 0 && relIdx > recIdx, `expected recordings before release (recIdx=${recIdx}, relIdx=${relIdx})`);
  assert.equal(textOf(byId(appRoot, 'lesson-change-id')), 'Change id: chg-token-99');
  assert.equal(findAll(appRoot, (n) => n.tagName === 'AUDIO').length, 0);
});

test('SPEC A.3/A.4/A.6: paging empty wording, earlier-files group, Not checked yet, Open, Release/Withdraw, re-read on action', async () => {
  calls.length = 0;
  let stateAfterRelease = 'draft';
  let storeMode = 'ok';
  mockHandler = async (url, method, body) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?') && !url.includes('cursor=')) {
      return {
        status: 200,
        json: {
          packs: [
            basePack({ storyId: 's1', revision: 1, state: 'draft', listenedBy: null, listenedOn: null }),
            basePack({ storyId: 's1', revision: 2, state: stateAfterRelease }),
            basePack({ storyId: 'retired-story', revision: 1, forThisIdentity: false, identity: '1122334455667788' }),
          ],
          importProblems: [],
          next: 'cursor-page-2',
        },
      };
    }
    if (method === 'GET' && url.includes('cursor=cursor-page-2')) {
      return { status: 200, json: { packs: [], importProblems: [] } };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      if (storeMode === 'unavailable') return { status: 200, json: { pack: basePack(), store: { available: false } } };
      if (storeMode === 'missing') return { status: 200, json: { pack: basePack(), store: { available: true, missing: ['s1.c2'], missingCount: 1 } } };
      return { status: 200, json: { pack: basePack(), store: { available: true, missing: [], missingCount: 0 } } };
    }
    if (method === 'POST' && url.endsWith('/api/operator/story-packs/release')) {
      assert.equal(body.revision, 2);
      stateAfterRelease = 'released';
      return { status: 200, json: { ok: true, state: 'released', changed: true } };
    }
    if (method === 'POST' && url.endsWith('/api/operator/story-packs/withdraw')) {
      stateAfterRelease = 'withdrawn';
      return { status: 200, json: { ok: true, state: 'withdrawn', changed: true } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  assert.match(textOf(byId(card, 'recordings-three-acts')), /releasing the lesson is done on this same screen, separately/);
  // Before Open: summary shows "Not checked yet" and /one has NOT been called
  assert.match(textOf(card), /Not checked yet/);
  assert.equal(calls.some((c) => c.url.includes('/one?')), false);
  // While cursor remains, empty story reads "No recording on this page"
  const s2 = findOne(card, (n) => n.getAttribute?.('data-story') === 's2' && (n.getAttribute?.('class') || '').includes('recording-story'));
  assert.equal(textOf(byClass(s2, 'recording-empty')[0]), 'No recording on this page');
  // Earlier files group retains retired-story with identity prefix
  const earlier = byId(card, 'recordings-earlier');
  assert(earlier && textOf(earlier).includes('Recordings for earlier files of this lesson') && textOf(earlier).includes('112233445566'));

  // Load page 2 -> cursor cleared -> empty story reads "No recording yet"
  await byId(card, 'recordings-load-more').click();
  const s2After = findOne(card, (n) => n.getAttribute?.('data-story') === 's2' && (n.getAttribute?.('class') || '').includes('recording-story'));
  assert.equal(textOf(byClass(s2After, 'recording-empty')[0]), 'No recording yet');

  // Open revision 2 with unavailable store -> Release disabled + distinct message
  storeMode = 'unavailable';
  const rev2Open = () => findOne(card, (n) => n.getAttribute?.('data-revision') === '2' && n.getAttribute?.('data-story') === 's1');
  await byClass(rev2Open(), 'recording-open')[0].click();
  assert.match(textOf(rev2Open()), /This server has nowhere to keep recordings/);
  assert.equal(byClass(rev2Open(), 'recording-release')[0].disabled, true);

  // Open revision 2 with 1 missing clip -> Release disabled + missing clip id
  storeMode = 'missing';
  await byClass(rev2Open(), 'recording-open')[0].click();
  assert.match(textOf(rev2Open()), /1 of 4 have not arrived: s1\.c2/);
  assert.equal(byClass(rev2Open(), 'recording-release')[0].disabled, true);

  // Open revision 2 with all clips present -> Release enabled, exact copy shown
  storeMode = 'ok';
  await byClass(rev2Open(), 'recording-open')[0].click();
  assert.match(textOf(rev2Open()), /All 4 recordings are here/);
  assert.match(textOf(rev2Open()), /It replaces the revision of this voice released until now for this story\./);
  assert.match(textOf(rev2Open()), /Another voice may play, or the story goes on with captions\./);
  assert.equal(byClass(rev2Open(), 'recording-release')[0].disabled, false);

  // Release -> triggers POST then re-reads GET summary list (state becomes Released)
  const beforeGets = calls.filter((c) => c.method === 'GET' && c.url.includes('/api/operator/story-packs?')).length;
  await byClass(rev2Open(), 'recording-release')[0].click();
  const afterGets = calls.filter((c) => c.method === 'GET' && c.url.includes('/api/operator/story-packs?')).length;
  assert.equal(afterGets, beforeGets + 1);
  assert.equal(rev2Open().getAttribute('data-state'), 'released');

  // Re-open released revision 2 -> Withdraw present, Release absent -> Withdraw triggers re-read
  await byClass(rev2Open(), 'recording-open')[0].click();
  assert.equal(byClass(rev2Open(), 'recording-release').length, 0);
  await byClass(rev2Open(), 'recording-withdraw')[0].click();
  assert.equal(rev2Open().getAttribute('data-state'), 'withdrawn');
});

test('recordingImportProblems returns null when clean', async () => {
  mockHandler = async () => ({ status: 200, json: { packs: [], importProblems: [] } });
  assert.equal(await recordingImportProblems(), null);
});

test('Release disabled reasons: not listened, earlier files, withdrawn lesson; pack_changed refreshes while keeping alert', async () => {
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      return {
        status: 200,
        json: {
          packs: [
            basePack({ storyId: 's1', revision: 3, listenedBy: null, listenedOn: null }),
            basePack({ storyId: 's1', revision: 2, forThisIdentity: false, identity: '9988776655443322' }),
            basePack({ storyId: 's1', revision: 1 }),
          ],
          importProblems: [],
        },
      };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      const rev = Number(new URL(url, 'http://localhost').searchParams.get('revision'));
      return { status: 200, json: { pack: basePack({ revision: rev }), store: { available: true, missing: [], missingCount: 0 } } };
    }
    if (method === 'POST' && url.endsWith('/release')) {
      return { status: 409, json: { error: 'pack_changed' } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  // Withdrawn lesson disables even listened/valid draft pack
  const wCard = await recordingsCard(f2Lesson({ state: 'withdrawn' }));
  const wR1 = () => findOne(wCard, (n) => n.getAttribute?.('data-revision') === '1');
  await byClass(wR1(), 'recording-open')[0].click();
  assert.equal(byClass(wR1(), 'recording-release')[0].disabled, true);
  assert.match(textOf(wR1()), /This lesson version was withdrawn\./);

  // Draft lesson checks unlistened, earlier files, and pack_changed alert+refresh
  const dCard = await recordingsCard(f2Lesson({ state: 'draft' }));
  const dR3 = () => findOne(dCard, (n) => n.getAttribute?.('data-revision') === '3');
  await byClass(dR3(), 'recording-open')[0].click();
  assert.equal(byClass(dR3(), 'recording-release')[0].disabled, true);
  assert.match(textOf(dR3()), /Nobody has recorded listening to this\. It cannot be released\./);

  const dR2 = () => findOne(dCard, (n) => n.getAttribute?.('data-revision') === '2');
  await byClass(dR2(), 'recording-open')[0].click();
  assert.equal(byClass(dR2(), 'recording-release')[0].disabled, true);
  assert.match(textOf(dR2()), /Made for earlier files of this lesson\./);

  const dR1 = () => findOne(dCard, (n) => n.getAttribute?.('data-revision') === '1');
  await byClass(dR1(), 'recording-open')[0].click();
  const getsBefore = calls.filter((c) => c.method === 'GET' && c.url.includes('/api/operator/story-packs?')).length;
  await byClass(dR1(), 'recording-release')[0].click();
  const getsAfter = calls.filter((c) => c.method === 'GET' && c.url.includes('/api/operator/story-packs?')).length;
  assert.equal(getsAfter, getsBefore + 1);
  assert.equal(textOf(byId(dCard, 'recordings-error')), 'Someone else changed this at the same moment. Look again.');
});
