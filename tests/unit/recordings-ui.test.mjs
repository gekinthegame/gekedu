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
      if (storeMode === 'unavailable') return { status: 200, json: { pack: basePack({ state: stateAfterRelease }), store: { available: false } } };
      if (storeMode === 'missing') return { status: 200, json: { pack: basePack({ state: stateAfterRelease }), store: { available: true, missing: ['s1.c2'], missingCount: 1 } } };
      return { status: 200, json: { pack: basePack({ state: stateAfterRelease }), store: { available: true, missing: [], missingCount: 0 } } };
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
      if (rev === 3) return { status: 200, json: { pack: basePack({ revision: 3, listenedBy: null, listenedOn: null }), store: { available: true, missing: [], missingCount: 0 } } };
      if (rev === 2) return { status: 200, json: { pack: basePack({ revision: 2, forThisIdentity: false, identity: '9988776655443322' }), store: { available: true, missing: [], missingCount: 0 } } };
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

test('REC-1: Open and Check again reconcile fresh pack state/identity and discard out-of-order replies', async () => {
  let oneMode = 'withdrawn';
  let slowResolve = null;
  let callNum = 0;
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      return {
        status: 200,
        json: {
          packs: [
            basePack({ storyId: 's1', revision: 1, state: 'draft', forThisIdentity: true }),
            basePack({ storyId: 's1', revision: 2, state: 'draft', forThisIdentity: true }),
          ],
          importProblems: [],
        },
      };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      const rev = Number(new URL(url, 'http://localhost').searchParams.get('revision'));
      if (rev === 1 && oneMode === 'withdrawn') {
        return { status: 200, json: { pack: basePack({ storyId: 's1', revision: 1, state: 'withdrawn', withdrawnAt: 1700000050000 }), store: { available: true, missing: [], missingCount: 0 } } };
      }
      if (rev === 2 && oneMode === 'draft') {
        return { status: 200, json: { pack: basePack({ storyId: 's1', revision: 2, state: 'draft', forThisIdentity: true }), store: { available: true, missing: [], missingCount: 0 } } };
      }
      if (rev === 2 && oneMode === 'replaced') {
        return { status: 200, json: { pack: basePack({ storyId: 's1', revision: 2, state: 'draft', forThisIdentity: false, identity: 'deadbeef1234567890' }), store: { available: true, missing: [], missingCount: 0 } } };
      }
      if (rev === 2 && oneMode === 'ooo') {
        callNum += 1;
        if (callNum === 1) {
          return new Promise((resolve) => { slowResolve = resolve; });
        }
        return { status: 200, json: { pack: basePack({ storyId: 's1', revision: 2, state: 'withdrawn', forThisIdentity: false, identity: 'deadbeef1234567890' }), store: { available: true, missing: [], missingCount: 0 } } };
      }
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const row = (rev) => findOne(card, (n) => n.getAttribute?.('data-revision') === String(rev) && n.getAttribute?.('data-story') === 's1');

  // Withdrawn before Open -> state flips to Withdrawn, no Release or Withdraw buttons
  await byClass(row(1), 'recording-open')[0].click();
  assert.equal(row(1).getAttribute('data-state'), 'withdrawn');
  assert.match(textOf(row(1)), /Withdrawn/);
  assert.equal(byClass(row(1), 'recording-release').length, 0);
  assert.equal(byClass(row(1), 'recording-withdraw').length, 0);

  // Open draft rev 2, then Check again sees forThisIdentity: false -> moved to #recordings-earlier, Release disabled
  oneMode = 'draft';
  await byClass(row(2), 'recording-open')[0].click();
  assert.equal(byClass(row(2), 'recording-release')[0].disabled, false);

  oneMode = 'replaced';
  await byClass(row(2), 'recording-open')[0].click();
  const earlier = byId(card, 'recordings-earlier');
  assert(earlier && findOne(earlier, (n) => n.getAttribute?.('data-revision') === '2'));
  assert.match(textOf(earlier), /deadbeef1234/);
  assert.equal(byClass(row(2), 'recording-release')[0].disabled, true);
  assert.match(textOf(row(2)), /Made for earlier files of this lesson\./);

  // Out-of-order Check again: slow stale draft arrives AFTER fast withdrawn reply -> discarded
  oneMode = 'ooo';
  const pSlow = byClass(row(2), 'recording-open')[0].click();
  const pFast = byClass(row(2), 'recording-open')[0].click();
  await pFast;
  assert.equal(row(2).getAttribute('data-state'), 'withdrawn');
  slowResolve({ status: 200, json: { pack: basePack({ storyId: 's1', revision: 2, state: 'draft', forThisIdentity: true }), store: { available: true, missing: [], missingCount: 0 } } });
  await pSlow;
  assert.equal(row(2).getAttribute('data-state'), 'withdrawn');
});

test('REC-2: always re-read after lesson_changed, clip_missing, lost reply, and lock controls on failed refresh', async () => {
  calls.length = 0;
  let postMode = 'lesson_changed';
  let getMode = 'ok';
  let serverState = 'draft';
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      if (getMode === 'fail') return { status: 500, json: { error: 'down' } };
      return { status: 200, json: { packs: [basePack({ state: serverState })], importProblems: [] } };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      return { status: 200, json: { pack: basePack({ state: serverState }), store: { available: true, missing: [], missingCount: 0 } } };
    }
    if (method === 'POST' && url.endsWith('/release')) {
      if (postMode === 'lesson_changed') return { status: 409, json: { error: 'lesson_changed' } };
      if (postMode === 'clip_missing') return { status: 409, json: { error: 'clip_missing', clipId: 's1.bad' } };
      if (postMode === 'lost_after_commit') {
        serverState = 'released';
        throw new TypeError('network dropped');
      }
      serverState = 'released';
      return { status: 200, json: { ok: true, state: 'released', changed: true } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const row = () => findOne(card, (n) => n.getAttribute?.('data-revision') === '2');
  const getCount = () => calls.filter((c) => c.method === 'GET' && c.url.includes('/api/operator/story-packs?')).length;

  // 1) lesson_changed -> rereads server, invalidates stale Release button, keeps verbatim alert
  await byClass(row(), 'recording-open')[0].click();
  let g0 = getCount();
  await byClass(row(), 'recording-release')[0].click();
  assert.equal(getCount(), g0 + 1);
  assert.equal(byClass(row(), 'recording-release').length, 0);
  assert.equal(textOf(byId(card, 'recordings-error')), "This lesson's files changed after these recordings were made. They need a new pack for the files as they are now.");

  // 2) clip_missing -> rereads server, invalidates stale Release button, preserves clipId
  postMode = 'clip_missing';
  await byClass(row(), 'recording-open')[0].click();
  g0 = getCount();
  await byClass(row(), 'recording-release')[0].click();
  assert.equal(getCount(), g0 + 1);
  assert.equal(byClass(row(), 'recording-release').length, 0);
  assert.equal(textOf(byId(card, 'recordings-error')), 'A recording has not arrived, or is not the one the pack names: s1.bad.');

  // 3) Lost reply after commit + working refresh -> shows true Released state with lost-reply notice
  postMode = 'lost_after_commit';
  await byClass(row(), 'recording-open')[0].click();
  g0 = getCount();
  await byClass(row(), 'recording-release')[0].click();
  assert.equal(getCount(), g0 + 1);
  assert.equal(row().getAttribute('data-state'), 'released');
  assert.match(textOf(byId(card, 'recordings-error')), /reply was lost/i);

  // 4) Failed refresh after action -> locks Open control, displays unconfirmed-refresh message + recoverable Refresh button
  serverState = 'draft';
  const card2 = await recordingsCard(f2Lesson());
  const row2 = () => findOne(card2, (n) => n.getAttribute?.('data-revision') === '2');
  await byClass(row2(), 'recording-open')[0].click();
  postMode = 'ok';
  getMode = 'fail';
  await byClass(row2(), 'recording-release')[0].click();
  assert.match(textOf(byId(card2, 'recordings-error')), /could not be confirmed/i);
  assert.equal(byClass(row2(), 'recording-open')[0].disabled, true);
  assert.equal(byClass(row2(), 'recording-release').length, 0);
  const refreshBtn = byId(card2, 'recordings-refresh');
  assert(refreshBtn, 'expected recoverable Refresh button');

  // Recover via Refresh button once server answers
  getMode = 'ok';
  await refreshBtn.click();
  assert.equal(byId(card2, 'recordings-refresh'), null);
  assert.equal(row2().getAttribute('data-state'), 'released');
  assert.equal(byClass(row2(), 'recording-open')[0].disabled, false);
});

test('REC-3: earlier and unlisted aggregate groups identify stories visually and accessibly before Withdraw and ban Release', async () => {
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      return {
        status: 200,
        json: {
          packs: [
            basePack({ storyId: 'zeta-retired', state: 'released', forThisIdentity: false, identity: '1122334455667788', voiceId: 'af_heart', revision: 1 }),
            basePack({ storyId: 'alpha-retired', state: 'released', forThisIdentity: false, identity: '1122334455667788', voiceId: 'af_heart', revision: 1 }),
            basePack({ storyId: 'unlisted-b', state: 'draft', forThisIdentity: true, voiceId: 'af_heart', revision: 1 }),
            basePack({ storyId: 'unlisted-a', state: 'draft', forThisIdentity: true, voiceId: 'af_heart', revision: 1 }),
          ],
          importProblems: [],
        },
      };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      const qs = new URL(url, 'http://localhost').searchParams;
      const storyId = qs.get('story');
      const earlier = storyId.endsWith('retired');
      return {
        status: 200,
        json: {
          pack: basePack({ storyId, state: earlier ? 'released' : 'draft', forThisIdentity: !earlier, identity: earlier ? '1122334455667788' : basePack().identity, revision: 1 }),
          store: { available: true, missing: [], missingCount: 0 },
        },
      };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const earlier = byId(card, 'recordings-earlier');
  const earlierGroups = byClass(earlier, 'recording-story-group');
  assert.deepEqual(earlierGroups.map((g) => g.getAttribute('data-story')), ['alpha-retired', 'zeta-retired']);
  assert.match(textOf(earlierGroups[0]), /Story: alpha-retired/);
  assert.match(textOf(earlierGroups[1]), /Story: zeta-retired/);
  assert.match(textOf(earlierGroups[0]), /112233445566/);

  await byClass(earlierGroups[0], 'recording-open')[0].click();
  await byClass(earlierGroups[1], 'recording-open')[0].click();
  const wA = byClass(byId(card, 'recordings-earlier'), 'recording-withdraw')[0].getAttribute('aria-label');
  const wZ = byClass(byId(card, 'recordings-earlier'), 'recording-withdraw')[1].getAttribute('aria-label');
  assert.match(wA, /alpha-retired/);
  assert.match(wZ, /zeta-retired/);

  const other = byId(card, 'recordings-other');
  const otherGroups = byClass(other, 'recording-story-group');
  assert.deepEqual(otherGroups.map((g) => g.getAttribute('data-story')), ['unlisted-a', 'unlisted-b']);
  await byClass(otherGroups[0], 'recording-open')[0].click();
  assert.equal(byClass(byId(card, 'recordings-other'), 'recording-release')[0].disabled, true);
  assert.match(textOf(byId(card, 'recordings-other')), /This story is not listed in these lesson files\./);
});

test('REC-4: Load more uses exact A.5 refusal wording and preserves loaded rows and cursor for retry', async () => {
  let failPage2 = true;
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?') && !url.includes('cursor=')) {
      return { status: 200, json: { packs: [basePack({ storyId: 's1', revision: 2 })], importProblems: [], next: 'cur-2' } };
    }
    if (method === 'GET' && url.includes('cursor=cur-2')) {
      if (failPage2) return { status: 400, json: { error: 'invalid_request' } };
      return { status: 200, json: { packs: [basePack({ storyId: 's1', revision: 1 })], importProblems: [] } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  assert.equal(byClass(card, 'recording-pack').length, 1);

  await byId(card, 'recordings-load-more').click();
  assert.equal(textOf(byId(card, 'recordings-error')), 'The page sent something this server did not accept. Load the page again.');
  assert.equal(byClass(card, 'recording-pack').length, 1);
  assert(byId(card, 'recordings-load-more'), 'cursor button must stay available for retry');

  failPage2 = false;
  await byId(card, 'recordings-load-more').click();
  assert.equal(textOf(byId(card, 'recordings-error')), '');
  assert.equal(byClass(card, 'recording-pack').length, 2);
  assert.equal(byId(card, 'recordings-load-more'), null);
});

test('REC-1 v3: pending and failed Check again invalidate prior presence check and Release eligibility', async () => {
  let resolveRecheck = null;
  let mode = 'ok';
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      return { status: 200, json: { packs: [basePack({ revision: 1, clipCount: 1 })], importProblems: [] } };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      if (mode === 'ok') return { status: 200, json: { pack: basePack({ revision: 1, clipCount: 1 }), store: { available: true, missing: [], missingCount: 0 } } };
      if (mode === 'hold') return new Promise((resolve) => { resolveRecheck = resolve; });
      if (mode === 'fail503') return { status: 503, json: { error: 'unavailable' } };
      return { status: 200, json: { pack: basePack({ revision: 1, clipCount: 1 }), store: { available: true, missing: ['c1'], missingCount: 1 } } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const row = () => findOne(card, (n) => n.getAttribute?.('data-revision') === '1');
  await byClass(row(), 'recording-open')[0].click();
  assert.match(textOf(row()), /All 1 recording is here/);
  assert.equal(byClass(row(), 'recording-release')[0].disabled, false);

  // While Check again is pending -> old availability & Release are gone immediately
  mode = 'hold';
  const p = byClass(row(), 'recording-open')[0].click();
  assert.equal(byClass(row(), 'recording-store-status').length, 0);
  assert.equal(byClass(row(), 'recording-release').length, 0);
  assert.match(textOf(row()), /Checking…/);
  assert.equal(byClass(row(), 'recording-open')[0].disabled, true);
  resolveRecheck({ status: 200, json: { pack: basePack({ revision: 1, clipCount: 1 }), store: { available: true, missing: ['c1'], missingCount: 1 } } });
  await p;
  assert.equal(byClass(row(), 'recording-release')[0].disabled, true);

  // Re-open ok, then fail Check again with 503 -> old availability & Release cleared, retry via Open available
  mode = 'ok';
  await byClass(row(), 'recording-open')[0].click();
  assert.equal(byClass(row(), 'recording-release')[0].disabled, false);
  mode = 'fail503';
  await byClass(row(), 'recording-open')[0].click();
  assert.equal(byClass(row(), 'recording-store-status').length, 0);
  assert.equal(byClass(row(), 'recording-release').length, 0);
  assert.match(textOf(row()), /Not checked yet/);
  assert.equal(byClass(row(), 'recording-open')[0].disabled, false);
  assert.equal(textOf(byId(card, 'recordings-error')), 'That did not work. Look again, and try once more.');

  // Retry succeeds cleanly and restores availability
  mode = 'ok';
  await byClass(row(), 'recording-open')[0].click();
  assert.match(textOf(row()), /All 1 recording is here/);
  assert.equal(byClass(row(), 'recording-release')[0].disabled, false);
});

test('REC-4 v3: paging lock survives Open redraw and prevents duplicate page-2 requests / stale rewind', async () => {
  let resolveP2 = null;
  let page2Hits = 0;
  const page1Packs = Array.from({ length: 50 }, (_, i) => basePack({ revision: 101 - i }));
  const page2Packs = Array.from({ length: 50 }, (_, i) => basePack({ revision: 51 - i }));
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?') && !url.includes('cursor=')) {
      return { status: 200, json: { packs: page1Packs, importProblems: [], next: 'cur-2' } };
    }
    if (method === 'GET' && url.includes('cursor=cur-2')) {
      page2Hits += 1;
      return new Promise((resolve) => { resolveP2 = resolve; });
    }
    if (method === 'GET' && url.includes('cursor=cur-3')) {
      return { status: 200, json: { packs: [basePack({ revision: 1 })], importProblems: [] } };
    }
    if (method === 'GET' && url.includes('/api/operator/story-packs/one?')) {
      return { status: 200, json: { pack: basePack({ revision: 101 }), store: { available: true, missing: [], missingCount: 0 } } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const p2Promise = byId(card, 'recordings-load-more').click();
  assert.equal(byId(card, 'recordings-load-more').disabled, true);
  // Open rev 101 triggers redraw while page 2 is still in flight -> Load more MUST stay disabled!
  const rev101 = findOne(card, (n) => n.getAttribute?.('data-revision') === '101');
  await byClass(rev101, 'recording-open')[0].click();
  assert.equal(byId(card, 'recordings-load-more').disabled, true);
  // Clicking disabled guard path does nothing
  await byId(card, 'recordings-load-more').click();
  assert.equal(page2Hits, 1);

  resolveP2({ status: 200, json: { packs: page2Packs, importProblems: [], next: 'cur-3' } });
  await p2Promise;
  assert.equal(byClass(card, 'recording-pack').length, 100);
  await byId(card, 'recordings-load-more').click();
  assert.equal(byClass(card, 'recording-pack').length, 101);
  assert.equal(byId(card, 'recordings-load-more'), null);
  const s2 = findOne(card, (n) => n.getAttribute?.('data-story') === 's2' && (n.getAttribute?.('class') || '').includes('recording-story'));
  assert.equal(textOf(byClass(s2, 'recording-empty')[0]), 'No recording yet');
});

test('SPEC A.4 v3: initial list GET failure shows unknown status (never No recording yet) and recovers via Refresh', async () => {
  let failFirst = true;
  mockHandler = async (url, method) => {
    if (method === 'GET' && url.includes('/api/operator/story-packs?')) {
      if (failFirst) return { status: 400, json: { error: 'invalid_request' } };
      return { status: 200, json: { packs: [basePack({ revision: 1 })], importProblems: [] } };
    }
    return { status: 404, json: { error: 'not_found' } };
  };

  const card = await recordingsCard(f2Lesson());
  const empties = byClass(card, 'recording-empty').map(textOf);
  assert(empties.length >= 2 && empties.every((t) => !/No recording yet/i.test(t) && /Could not check/i.test(t)), `unexpected empty text: ${empties}`);
  assert.equal(textOf(byId(card, 'recordings-error')), 'The page sent something this server did not accept. Load the page again.');
  assert(byId(card, 'recordings-refresh'), 'expected Refresh button');

  failFirst = false;
  await byId(card, 'recordings-refresh').click();
  assert.equal(byClass(card, 'recording-pack').length, 1);
  const s2 = findOne(card, (n) => n.getAttribute?.('data-story') === 's2' && (n.getAttribute?.('class') || '').includes('recording-story'));
  assert.equal(textOf(byClass(s2, 'recording-empty')[0]), 'No recording yet');
  assert.equal(byId(card, 'recordings-refresh'), null);
});
