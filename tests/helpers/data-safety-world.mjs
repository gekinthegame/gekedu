// Test fixtures for AG-11 (data-safety): builds rich two-family and migrated databases,
// operator/parent game previews, approvals, worksheet work, learning records, and child/family deletes.
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DirectBrowser, config as baseConfig, seedLibrary } from './direct.mjs';
import { directFamily, beforeSessionActive, PACK } from './lesson-family.mjs';
import { studentLogin, PICTURES, WRONG_PICTURES } from './client.mjs';
import { LESSON, L, importLessons, operatorOf, lessonRow } from './lesson-library.mjs';
import { GAME, importGames, named, previewed, releaseGame, releaseLesson } from './game-library.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { GAMES_CHECKED_BY } from '../../tools/lib/game-folders.mjs';
import { TYPES } from '../../tools/lesson/marking.mjs';
import { dealSitting, itemsOf, sittingsOf } from '../../tools/lesson/draws.mjs';
import { SETTINGS } from './fake-stripe.mjs';
import { ROOT } from './server.mjs';
import { createDeletionLedger, reconcileDeletionManifest } from '../../tools/lib/deletion-manifest.mjs';

export const sha256Hex = (text) => createHash('sha256').update(text).digest('hex');

const lessonDealing = { dealSitting, itemsOf, sittingsOf };
const lessonMarking = { TYPES };

/** Delete a child through the full two-step passkey flow; returns HTTP response. */
export async function deleteChildWithKey(browser, auth, childId, { legacy = false, confirmName } = {}) {
  const name = confirmName === undefined
    ? browser.db?.sqlite?.prepare('SELECT display_name FROM child WHERE id = ?').get(childId)?.display_name
    : confirmName;
  const begin = await browser.post(`/api/parent/children/${childId}/delete/begin`, {
    ...(legacy ? { legacy: true } : {}),
    ...(name !== null && name !== undefined ? { confirmName: name } : {}),
  });
  if (begin.status !== 200) return begin;
  const credential = await auth.get(begin.json.publicKey, browser.origin);
  return browser.post(`/api/parent/children/${childId}/delete/finish`, {
    challengeId: begin.json.challengeId,
    credential,
    ...(name !== null && name !== undefined ? { confirmName: name } : {}),
  });
}

/** Delete the family through the full two-step passkey flow; returns HTTP response. */
export async function deleteFamilyWithKey(browser, auth, { legacy = false, confirmText = 'DELETE MY FAMILY' } = {}) {
  const begin = await browser.post('/api/parent/family/delete/begin', legacy ? { legacy: true } : {});
  if (begin.status !== 200) return begin;
  const credential = await auth.get(begin.json.publicKey, browser.origin);
  return browser.post('/api/parent/family/delete/finish', {
    challengeId: begin.json.challengeId,
    credential,
    confirmText,
  });
}

export function attachEnv(browser, extra) {
  Object.assign(browser.env, { lessonDealing, lessonMarking, ...extra });
  return browser;
}

/** Seed a released lesson with a released bound game, plus an operator preview sitting. */
export async function seedLessonAndGame(db, envExtra = {}) {
  const opSess = await operatorOf(db);
  attachEnv(opSess, { gameChecker: GAMES_CHECKED_BY, ...envExtra });
  assert.deepEqual((await importLessons(db, [(f) => { f.lesson.title = 'TEST LESSON with a game'; }], { settings: opSess.env.config ?? baseConfig })).problems, []);
  assert.deepEqual((await importGames(db, [null])).problems, []);
  previewed(db);
  const g = named(db, 1);
  assert.equal((await releaseGame(opSess, g.manifestSha256, 1)).status, 200);
  const sha = lessonRow(db, 1).sha256;
  assert.equal((await releaseLesson(opSess, sha)).status, 200);
  const started = await opSess.post('/api/operator/game-previews', {
    gameId: GAME, gameVersion: 1, lessonId: LESSON, lessonVersion: 1, mode: 'fast',
  });
  assert.equal(started.status, 200, JSON.stringify(started.json));
  return { opSess, opPreviewId: started.json.sitting.id, game: g, lesson: { lessonId: LESSON, version: 1, sha256: sha } };
}

async function seedPre0016Families(db, clock, envOpts) {
  let A; let B; let meta;
  await beforeSessionActive(db, async () => {
    meta = await seedLessonAndGame(db, { clock, ...envOpts });
    B = await directFamily(db, clock, { bystander: false, children: ['Beni', 'Cyprian'] });
    A = await directFamily(db, clock, { bystander: false, children: ['Ada', 'Sam'] });
    await A.parent.post('/api/parent/children', { displayName: 'Ada' });
    const allA = (await A.parent.get('/api/parent/me')).json.children;
    A.children = allA.map((c) => c.id);
    for (const cid of A.children.slice(1)) await A.parent.put(`/api/parent/children/${cid}`, { pictures: PICTURES });

    const packMeta = (await A.parent.get(`/api/parent/library/${encodeURIComponent(PACK)}/1`)).json.pack;
    const reqMixed = randomUUID();
    const resMix = await A.parent.post('/api/parent/lessons/approve', {
      requestId: reqMixed,
      items: [{ packId: PACK, version: 1, sha256: packMeta.sha256, childIds: [A.children[0], A.children[1]] }],
    });
    assert.equal(resMix.status, 200);
    A.mixedRequestId = reqMixed;
    A.mixedPayloadPack = packMeta;

    await A.play('learn');
    await A.play('guided');
    await A.play('mastery');
    db.sqlite.prepare('INSERT INTO session_switch_refused (family_id, child_id, id, pack_id, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(A.familyId, A.children[0], randomUUID(), PACK, clock.t);
    db.sqlite.prepare("UPDATE family SET origin = 'migrated' WHERE id = ?").run(A.familyId);
  });
  return { A, B, meta };
}

async function seedPost0016Work(db, clock, { A, B, meta }, envOpts) {
  const seedEnv = { ...envOpts, config: { ...baseConfig, billing: null } };
  for (const br of [A.parent, A.student, B.parent, B.student]) attachEnv(br, seedEnv);
  A.studentFor2 = async (childId) => {
    const c = attachEnv(new DirectBrowser(db, clock), envOpts);
    c.cookies.set('gek_d', A.parent.cookies.get('gek_d'));
    assert.equal((await studentLogin(c, childId)).status, 200);
    return c;
  };
  assert.equal((await A.parent.post('/api/parent/child-lessons/give', {
    lessonId: meta.lesson.lessonId, version: meta.lesson.version, sha256: meta.lesson.sha256,
    childIds: [A.children[0], A.children[1]], game: meta.game,
  })).status, 200);

  const ws = (await A.student.get(`/api/student/worksheets/${L}/1`)).json;
  const q = Object.values(ws.worksheet).flat().find((x) => x.id);
  assert.ok(q, 'released lesson has a worksheet question');
  const draftVal = q.type === 'number-entry'
    ? { number: 26 }
    : q.type === 'build-number'
      ? { hundreds: 0, tens: 4, ones: 2 }
      : { option: q.data?.options?.[0]?.id ?? 'o1' };
  assert.equal((await A.student.post(`/api/student/worksheets/${L}/1/drafts`, { questionId: q.id, value: draftVal, base: 0 })).status, 200);
  assert.equal((await A.student.post(`/api/student/worksheets/${L}/1/tries`, { tryId: randomUUID(), questionId: q.id, answer: draftVal })).status, 200);
  assert.equal((await A.parent.post(`/api/parent/children/${A.children[0]}/record/entries`, {
    id: randomUUID(), day: '2026-12-17', kind: 'reading', title: 'Read ch 1', readings: ['Book 1'], revision: 1,
  })).status, 200);

  const pPrev = await A.parent.post('/api/parent/game-previews', {
    gameId: meta.game.gameId, gameVersion: meta.game.version, lessonId: meta.lesson.lessonId, lessonVersion: meta.lesson.version, mode: 'fast',
  });
  assert.equal(pPrev.status, 200);
  const pItem = pPrev.json.sitting.item;
  const pVal = pItem.itemType === 'number-entry' ? { number: 1 } : pItem.itemType === 'build-number' ? { hundreds: 0, tens: 0, ones: 1 } : { option: 'o1' };
  await A.parent.post(`/api/parent/game-previews/${pPrev.json.sitting.id}/attempts`, { attemptId: randomUUID(), itemId: pItem.itemId, value: pVal });
  await A.parent.post(`/api/parent/game-previews/${pPrev.json.sitting.id}/hint`, { itemId: pItem.itemId });
  await A.parent.post('/api/student/login', { childId: A.children[0], pictures: WRONG_PICTURES });
  for (const br of [A.parent, A.student, B.parent, B.student]) attachEnv(br, envOpts);
  return pPrev.json.sitting.id;
}

/** Build a rich two-family DB starting on pre-0016 schema, then applying 0016 so legacy pin backfills naturally. */
export async function buildRichWorld({ stripe = null, includeBilling = false } = {}) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-world-'));
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-ds-mig-'));
  const migDir = path.join(ROOT, 'api', 'migrations');
  for (const f of readdirSync(migDir).filter((n) => n < '0016')) cpSync(path.join(migDir, f), path.join(earlier, f));

  const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
  const clock = { t: Date.parse('2026-12-17T12:00:00Z') };
  const billingConfig = includeBilling ? { secretKey: SETTINGS.STRIPE_SECRET_KEY, webhookSecret: SETTINGS.STRIPE_WEBHOOK_SECRET, price: SETTINGS.STRIPE_PRICE } : null;
  const envOpts = {
    config: { ...baseConfig, billing: billingConfig },
    stripeFetch: stripe?.fetch,
    deletionLedger: createDeletionLedger(dataDir),
  };

  try {
    migrate(db, earlier, { alongside: { '0013_learning_record.sql': () => db.sqlite.prepare("INSERT INTO record_zone (id, zone) VALUES (1, 'America/New_York')").run() } });
  } finally {
    rmSync(earlier, { recursive: true, force: true });
  }
  db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
  seedLibrary(db);

  const world = await seedPre0016Families(db, clock, envOpts);
  assert.deepEqual(migrate(db, migDir).applied, ['0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
  const reconciled = await reconcileDeletionManifest(dataDir, db);
  envOpts.deletionLedger = createDeletionLedger(dataDir, { expectedManifestId: reconciled.manifestId });
  const parentPreviewId = await seedPost0016Work(db, clock, world, envOpts);

  return {
    dataDir, db, clock, ...world, envOpts, parentPreviewId,
    cleanup: () => { db.close(); rmSync(dataDir, { recursive: true, force: true }); },
  };
}

/** Seed all 3 IndexedDB queue stores (ops, sessions, old) for one child owner in Chrome. */
export const idbPutAll = async (page, ownerKey, opId) => page.eval(`new Promise((resolve, reject) => {
  const req = indexedDB.open('gek_queue_v2', 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('ops')) {
      const ops = db.createObjectStore('ops', { keyPath: 'seq', autoIncrement: true });
      ops.createIndex('byOp', ['owner', 'opId'], { unique: true });
      ops.createIndex('byOwner', 'owner');
    }
    if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: ['owner', 'sessionId'] });
    if (!db.objectStoreNames.contains('old')) {
      const old = db.createObjectStore('old', { keyPath: ['list', 'owner', 'opId', 'kind', 'sessionId', 'digest'] });
      old.createIndex('byOwner', 'owner');
      old.createIndex('byOp', ['owner', 'opId']);
    }
  };
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const db = req.result;
    const tx = db.transaction(['ops', 'sessions', 'old'], 'readwrite');
    tx.objectStore('ops').add({ owner: ${JSON.stringify(ownerKey)}, opId: ${JSON.stringify(opId)}, kind: 'attempt', sessionId: 's1', body: {}, state: 'waiting' });
    tx.objectStore('sessions').put({ owner: ${JSON.stringify(ownerKey)}, sessionId: 's1', seen: 1 });
    tx.objectStore('old').put({ list: 'child', owner: ${JSON.stringify(ownerKey)}, opId: ${JSON.stringify(`old-${opId}`)}, kind: 'attempt', sessionId: 's1', digest: 'd1', state: 'refused', at: 1 });
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => reject(tx.error);
  };
})`);

/** Count rows across all 3 IndexedDB queue stores for one child owner in Chrome. */
export const idbCountAll = (page, ownerKey) => page.eval(`new Promise((resolve, reject) => {
  const req = indexedDB.open('gek_queue_v2', 1);
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const db = req.result;
    const tx = db.transaction(['ops', 'sessions', 'old'], 'readonly');
    let opsN = 0; let sessN = 0; let oldN = 0;
    tx.objectStore('ops').index('byOwner').getAll(${JSON.stringify(ownerKey)}).onsuccess = (e) => { opsN = e.target.result.length; };
    tx.objectStore('sessions').getAll().onsuccess = (e) => { sessN = e.target.result.filter((r) => r.owner === ${JSON.stringify(ownerKey)}).length; };
    tx.objectStore('old').index('byOwner').getAll(${JSON.stringify(ownerKey)}).onsuccess = (e) => { oldN = e.target.result.length; };
    tx.oncomplete = () => { db.close(); resolve({ opsN, sessN, oldN }); };
  };
})`);

/** Intercept HTTP responses matching `urlPattern` (optionally filtered by method) over CDP Fetch. */
export async function withResponsePause(page, urlPattern, fn, { method = null } = {}) {
  const paused = [];
  const waiters = [];
  const handler = (msg) => {
    if (msg.sessionId !== page.sessionId || msg.method !== 'Fetch.requestPaused') return;
    if (method && msg.params.request?.method !== method) {
      page.send('Fetch.continueRequest', { requestId: msg.params.requestId }).catch(() => {});
      return;
    }
    paused.push(msg.params);
    while (waiters.length) waiters.shift()();
  };
  page.cdp.listeners.push(handler);
  await page.send('Fetch.enable', { patterns: [{ urlPattern, requestStage: 'Response' }] });
  const nextPaused = async () => {
    while (!paused.length) await new Promise((r) => waiters.push(r));
    return paused.shift();
  };
  const cont = (p) => page.send('Fetch.continueRequest', { requestId: p.requestId });
  const fail = (p, errorReason = 'ConnectionReset') => page.send('Fetch.failRequest', { requestId: p.requestId, errorReason });
  const fulfill = (p, { responseCode = 200, headers = [{ name: 'content-type', value: 'application/json' }], body = '' } = {}) =>
    page.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode, responseHeaders: headers, body: Buffer.from(body).toString('base64') });
  try {
    return await fn({ nextPaused, cont, fail, fulfill });
  } finally {
    const idx = page.cdp.listeners.indexOf(handler);
    if (idx !== -1) page.cdp.listeners.splice(idx, 1);
    for (const p of paused) await cont(p).catch(() => {});
    await page.send('Fetch.disable').catch(() => {});
  }
}
