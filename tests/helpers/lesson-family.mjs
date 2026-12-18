// A synthetic family with the first lesson approved, for tests that each need a fresh start.
// httpFamily() runs a separate server over real HTTP; directFamily() calls the API handler directly
// with a database and clock the test controls (for exact interleavings).
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { runServer } from './server.mjs';
import { Browser, setupFamily, signUp, parentLogin, approveAndSetPictures, studentLogin, bystanderFamily } from './client.mjs';
import { SoftAuthenticator } from './soft-authenticator.mjs';
import { DirectBrowser } from './direct.mjs';

export const PACK = 'math/MA.2.NSO.1.1';
export const P = encodeURIComponent(PACK);
export const DAY = 24 * 3600 * 1000;
export const LESSON_STEPS = ['learn', 'guided', 'practice'];

export const right = (item) => (item.type === 'choice' ? { index: item.answer.index } : item.type === 'number-entry' ? { value: item.answer.equals } : { seen: true });
export const wrong = (item) => (item.type === 'choice' ? { index: (item.answer.index + 1) % item.options.length } : item.type === 'number-entry' ? { value: item.answer.equals + 1 } : { seen: true });

async function ownData(request) {
  const res = await request;
  assert.equal(res.status, 200, `the signed-in family can read its own work: ${JSON.stringify(res.json)}`);
  return res.json;
}

/** The calls a test makes, bound to one parent and one student client. */
export function lessonCalls({ parent, student }) {
  const calls = {
    parent, student,
    lesson: async (who = student) => (await ownData(who.get('/api/student/today'))).lessons.find((l) => l.packId === PACK),
    overview: async (who = student) => ownData(parent.get(`/api/parent/learning?child=${who.childId}`)),
    detail: async (sid, who = student) => ownData(parent.get(`/api/parent/learning/sessions/${sid}?child=${who.childId}`)),
    /** Start, return to, or switch. `extra` may carry sessionId, switchId, setAside. */
    start: (stage, extra = {}, who = student) => who.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage, ...extra }),
    send: (sid, itemId, answer, extra = {}, who = student) => who.post(`/api/student/sessions/${sid}/attempts`, { attemptId: randomUUID(), itemId, answer, clientAt: Date.now(), ...extra }),
    complete: (sid, who = student) => who.post(`/api/student/sessions/${sid}/complete`, {}),
    /** Answer every question of an existing session (the first `wrongCount` wrongly) and maybe complete it. */
    async answerAll(sid, { wrongCount = 0, finish = true, only } = {}) {
      const { items } = await calls.detail(sid);
      for (const [i, item] of items.entries()) {
        if (only !== undefined && i >= only) break;
        const res = await calls.send(sid, item.itemId, i < wrongCount ? wrong(item) : right(item));
        assert.equal(res.status, 200, JSON.stringify(res.json));
      }
      if (!finish) return { items };
      const done = await calls.complete(sid);
      assert.equal(done.status, 200, JSON.stringify(done.json));
      return { items, done: done.json };
    },
    /** Start a step and play it. Returns { sid, started, done }. */
    async play(stage, options = {}, extra = {}) {
      const started = await calls.start(stage, extra);
      assert.equal(started.status, 200, `${stage}: ${JSON.stringify(started.json)}`);
      const sid = started.json.session.id;
      const result = await calls.answerAll(sid, options);
      return { sid, started: started.json, ...result };
    },
  };
  return calls;
}

/**
 * Fill a database as it stood before migration 0011 with today's handler, which writes the column
 * that migration adds: it is there while `fill` runs and gone afterwards.
 */
export async function beforeSessionActive(db, fill) {
  const hasActiveAt = db.sqlite.prepare("SELECT 1 FROM pragma_table_info('session') WHERE name = 'active_at'").get();
  if (!hasActiveAt) db.exec('ALTER TABLE session ADD COLUMN active_at INTEGER');
  db.exec(`
    ALTER TABLE family ADD COLUMN legacy_owner_child_id TEXT;
    ALTER TABLE family ADD COLUMN legacy_owner_retired INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE audit_event ADD COLUMN child_id TEXT;
    ALTER TABLE approval_request ADD COLUMN retired_at INTEGER;
    CREATE TABLE delete_challenge (id TEXT PRIMARY KEY, action TEXT NOT NULL, family_id TEXT NOT NULL, child_id TEXT, target_name TEXT NOT NULL, bound_session TEXT NOT NULL, challenge TEXT NOT NULL, legacy_ids TEXT, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER);
  `);
  try { return await fill(); } finally {
    db.exec(`
      DROP TABLE delete_challenge;
      ALTER TABLE approval_request DROP COLUMN retired_at;
      ALTER TABLE audit_event DROP COLUMN child_id;
      ALTER TABLE family DROP COLUMN legacy_owner_retired;
      ALTER TABLE family DROP COLUMN legacy_owner_child_id;
    `);
    if (!hasActiveAt) db.exec('ALTER TABLE session DROP COLUMN active_at');
  }
}

/** A bystander family that has approved the lesson and left Learn open with one answer given. */
async function busyBystander(browser) {
  const { parent, child } = await bystanderFamily(browser);
  await approveLesson(parent);
  const started = await child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  assert.equal(started.status, 200);
  assert.equal((await child.post(`/api/student/sessions/${started.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: started.json.items[0].id, answer: { seen: true } })).status, 200);
}


/**
 * Give a family an OWN COPY of a lesson version, approved, as a family that approved it before the
 * library existed has (written directly; no route creates one any more). `childIds` get it too.
 */
export function ownCopy(db, familyId, pack, { childIds = [], now = 1, text = JSON.stringify(pack) } = {}) {
  const sha256 = createHash('sha256').update(text).digest('hex');
  db.sqlite.prepare("INSERT INTO pack_version (family_id, pack_id, version, standard, title, state, content, sha256, library_sha256, imported_at, approved_at) VALUES (?, ?, ?, ?, ?, 'approved', ?, ?, NULL, ?, ?)")
    .run(familyId, pack.packId, pack.version, pack.standard ?? pack.packId, pack.title, text, sha256, now, now);
  for (const childId of childIds) {
    db.sqlite.prepare("INSERT INTO child_lesson (family_id, child_id, pack_id, version, state, approved_at, changed_at, change_id) VALUES (?, ?, ?, ?, 'approved', ?, ?, 'test-own-copy')")
      .run(familyId, childId, pack.packId, pack.version, now, now);
  }
  return { text, sha256 };
}
export const stopLesson = (parent, childId, version = 1) => parent.post(`/api/parent/children/${childId}/lessons/${P}/${version}/stop`, {});
export const bringBack = (parent, childId, version = 1) => parent.post(`/api/parent/children/${childId}/lessons/${P}/${version}/bring-back`, {});

/**
 * The signed-in parent previews the released lesson and approves exactly what was read, for every
 * child of the family (or the children named). Each step is asserted.
 */
export async function approveLesson(parent, { childIds = null, version = 1 } = {}) {
  const preview = await parent.get(`/api/parent/library/${P}/${version}`);
  assert.equal(preview.status, 200, `the released lesson: ${preview.status} ${JSON.stringify(preview.json)}`);
  const children = childIds ?? (await ownData(parent.get('/api/parent/library'))).children.map((k) => k.id);
  const approved = await parent.post('/api/parent/lessons/approve', { requestId: randomUUID(), items: [{ packId: PACK, version, sha256: preview.json.pack.sha256, childIds: children }] });
  assert.equal(approved.status, 200, `approving the lesson: ${JSON.stringify(approved.json)}`);
  return preview.json.pack;
}
/**
 * A fresh server over HTTP with one family. Remember to call stop().
 * `server` may be an already running server, to put a further family on it (then stop() does nothing).
 * `children` names the family's children; the student client is the first of them.
 */
export async function httpFamily({ server: existing = null, children = ['Test Student'], bystander = true } = {}) {
  const server = existing ?? await runServer();
  const passkey = new SoftAuthenticator();
  const laptop = new Browser(server);
  // A server this helper started is stopped if the family cannot be prepared (anywhere below), so
  // a failed set-up ends the test run instead of leaving it waiting.
  const prepare = async (step) => { try { return await step(); } catch (err) { if (!existing) await server.stop(); throw err; } };
  await prepare(async () => {
    if (existing) await signUp(laptop, passkey, { children }); else await setupFamily(laptop, passkey, { children, bystander: false });
    // A second family with the same lesson approved and a step of it under way (check X12).
    if (!existing && bystander) await busyBystander(laptop);
    await approveAndSetPictures(laptop, 'Family laptop');
    await approveLesson(laptop);
    await laptop.post('/api/logout');
  });
  let offset = 0;
  const family = { server, passkey, laptop, familyId: laptop.familyId, children: laptop.children, stop: () => (existing ? null : server.stop()) };
  /** A signed-in client for one child of this family, on the family laptop. */
  family.studentFor = async (childId) => {
    const client = new Browser(server);
    client.cookies.set('gek_d', laptop.cookies.get('gek_d'));
    client.childId = childId;
    assert.equal((await studentLogin(client, childId)).status, 200);
    return client;
  };
  /** New parent and student sessions (sessions end when the clock moves by days). */
  family.signIn = async () => {
    family.parent = new Browser(server);
    assert.equal((await parentLogin(family.parent, passkey)).status, 200);
    family.student = await family.studentFor(laptop.childId);
    Object.assign(family, lessonCalls(family));
  };
  /** A student session on a second approved computer. */
  family.secondComputer = async () => {
    const desk = new Browser(server);
    assert.equal((await parentLogin(desk, passkey)).status, 200);
    assert.equal((await desk.post('/api/parent/devices/approve', { label: 'Second computer' })).status, 200);
    const other = new Browser(server);
    other.cookies.set('gek_d', desk.cookies.get('gek_d'));
    other.childId = laptop.childId;
    assert.equal((await studentLogin(other, laptop.childId)).status, 200);
    return other;
  };
  family.setClock = (ms, extra = {}) => { offset = ms; server.setControl({ clockOffsetMs: offset, ...extra }); };
  family.goToDay = async (n, extra = {}) => { family.setClock(n * DAY, extra); await family.signIn(); };
  family.failNext = (failSql, failTimes = 1) => server.setControl({ clockOffsetMs: offset, failSql, failTimes });
  await prepare(() => family.signIn());
  return family;
}

/** The same family against a database the test owns. `clock` is { t } or null. */
export async function directFamily(db, clock = null, { children = ['Test Student'], bystander = true, approve = true } = {}) {
  const parent = new DirectBrowser(db, clock);
  // Another family is already there, with the same lesson approved and a step under way (check X12).
  if (bystander && !db.sqlite.prepare('SELECT 1 FROM family').get()) await busyBystander(parent);
  const passkey = new SoftAuthenticator();
  await signUp(parent, passkey, { children });
  await approveAndSetPictures(parent);
  if (approve) await approveLesson(parent);
  const studentFor = async (childId) => {
    const client = new DirectBrowser(db, clock);
    client.cookies.set('gek_d', parent.cookies.get('gek_d'));
    client.childId = childId;
    assert.equal((await studentLogin(client, childId)).status, 200);
    return client;
  };
  const student = await studentFor(parent.childId);
  const calls = lessonCalls({ parent, student });
  /** A child of this family signed in on a further approved computer of their own (one child per computer at a time). */
  const ownComputer = async (childId) => {
    const desk = new DirectBrowser(db, clock);
    assert.equal((await parentLogin(desk, passkey)).status, 200);
    assert.equal((await desk.post('/api/parent/devices/approve', { label: 'Another computer' })).status, 200);
    const client = new DirectBrowser(db, clock);
    client.cookies.set('gek_d', desk.cookies.get('gek_d'));
    client.childId = childId;
    assert.equal((await studentLogin(client, childId)).status, 200);
    client.signIn = async () => assert.equal((await studentLogin(client, childId)).status, 200);
    return Object.assign(client, { calls: lessonCalls({ parent, student: client }) });
  };
  Object.assign(calls, { passkey, studentFor, ownComputer, familyId: parent.familyId, children: parent.children });
  /** Sign both in again (sessions end when the test's clock moves by a day). */
  calls.signIn = async () => {
    assert.equal((await parentLogin(parent, passkey)).status, 200);
    assert.equal((await studentLogin(student, parent.childId)).status, 200);
  };
  return calls;
}
