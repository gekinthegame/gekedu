// Ownership conditions that only show when two families differ, or when something changes between
// looking and writing (audit finding F1-I2, docs/FAMILY_TRACK.md check X11).
//
// Most separation tests give the bystander family the same lesson in the same state, so a query
// that forgets whose lesson it is reading can still return the right answer by luck. Here the two
// families deliberately differ (another version, another title, another state), or a second request
// lands in the gap between a check and the write that depends on it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase, packFiles, seedLibrary } from '../helpers/direct.mjs';
import { directFamily, beforeSessionActive, ownCopy, stopLesson, PACK } from '../helpers/lesson-family.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { ROOT } from '../helpers/server.mjs';
import { parentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

const lessonOf = async (who) => (await who.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
const rows = (db, sql, ...args) => db.sqlite.prepare(sql).all(...args).map((r) => ({ ...r }));

/** A lesson of family B's own, under the same pack id, with a title and text only family B has. */
function privateVersion(db, B, version, title = 'A title only family B has') {
  const pack = JSON.parse(packFiles[0].text);
  pack.version = version;
  pack.title = title;
  ownCopy(db, B.familyId, pack, { childIds: B.children });
  return pack;
}
/** Family A has the library's lesson. Family B has it too, unless `bOwn`: then B has only its own copy of version 1. */
async function twoFamilies(run, { bOwn = false } = {}) {
  const db = memoryDatabase();
  try {
    const A = await directFamily(db, null, { bystander: false });
    const B = await directFamily(db, null, { bystander: false, approve: !bOwn });
    await run({ db, A, B });
  } finally { db.close(); }
}

test("a stopped lesson keeps its own family's title, though another family has its own lesson under the same number with another title", () => twoFamilies(async ({ db, A, B }) => {
  const mine = (await lessonOf(A.student)).title;
  const theirs = privateVersion(db, B, 1);
  assert.equal((await stopLesson(A.parent, A.children[0])).status, 200);
  const lesson = await lessonOf(A.student);
  assert.equal(lesson.title, mine);
  assert.notEqual(lesson.title, theirs.title);
  assert.equal(JSON.stringify((await A.student.get('/api/student/today')).json).includes(theirs.title), false, "nothing of the other family's lesson is in the reply");
  assert.equal((await lessonOf(B.student)).title, theirs.title, 'the other family sees its own title');
}, { bOwn: true }));

test("a stopped lesson keeps its own family's title when the other family's lesson under that number was there first", async () => {
  // The same as above with the families in the other order, so that the other family's row is
  // the earlier one in the database: a look-up that forgot the family would find it first.
  const db = memoryDatabase();
  try {
    const B = await directFamily(db, null, { bystander: false, approve: false });
    const theirs = privateVersion(db, B, 1);
    const A = await directFamily(db, null, { bystander: false });
    const mine = (await lessonOf(A.student)).title;
    assert.notEqual(mine, theirs.title);
    assert.equal((await stopLesson(A.parent, A.children[0])).status, 200);
    assert.equal((await lessonOf(A.student)).title, mine);
    assert.equal(JSON.stringify((await A.student.get('/api/student/today')).json).includes(theirs.title), false);
  } finally { db.close(); }
});

test("a child starts a version their own family has approved for them, though another family has a newer one", () => twoFamilies(async ({ db, A, B }) => {
  const theirs = privateVersion(db, B, 2);
  const started = await A.student.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  assert.equal(started.status, 200, JSON.stringify(started.json));
  assert.equal(started.json.session.title === theirs.title, false);
  assert.deepEqual(rows(db, 'SELECT pack_version FROM learning_session WHERE family_id = ?', A.familyId), [{ pack_version: 1 }]);
  // And the other family's child gets theirs.
  const other = await B.student.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  assert.equal(other.status, 200, JSON.stringify(other.json));
  assert.equal(other.json.session.title, theirs.title);
  assert.deepEqual(rows(db, 'SELECT pack_version FROM learning_session WHERE family_id = ?', B.familyId), [{ pack_version: 2 }]);
}));

test("a lesson stopped between looking and writing is not started, though another family's identical lesson is still approved", () => twoFamilies(async ({ db, A, B }) => {
  // The start is paused at the moment it is about to create the session...
  const gate = gatedDatabase(db, (statements) => statements.some((s) => s.sql.includes('INSERT INTO learning_session')));
  const slow = new DirectBrowser(gate.db);
  slow.cookies = A.student.cookies; slow.as = A.student.as; slow.childId = A.student.childId;
  const pending = slow.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  await waitForGate(gate);
  // ...and in that gap the parent stops the lesson for that child. Family B's (same id, version, and text) stays approved.
  assert.equal((await stopLesson(A.parent, A.children[0])).status, 200);
  gate.release();
  const res = await pending;
  assert.equal(res.status, 409, JSON.stringify(res.json));
  assert.deepEqual(rows(db, 'SELECT id FROM learning_session WHERE family_id = ?', A.familyId), [], 'no session was created for the stopped lesson');
  assert.equal((await B.student.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' })).status, 200, "the other family's lesson is unaffected");
}));

test("a sign-in that finishes after its passkey was removed never touches a passkey another family now holds under that id", () => twoFamilies(async ({ db, A, B }) => {
  // Family A has two passkeys, so one can be removed.
  const spare = new SoftAuthenticator();
  const add = await A.parent.post('/api/parent/passkeys/begin');
  assert.equal((await A.parent.post('/api/parent/passkeys/finish', { challengeId: add.json.challengeId, credential: await spare.create(add.json.publicKey, A.parent.origin), label: 'Spare' })).status, 200);
  const [spareId] = [...spare.credentials.keys()];
  // A sign-in with the spare passkey is checked, then paused just before it is recorded...
  const gate = gatedDatabase(db, (statements) => statements[0].sql.includes('UPDATE passkey SET sign_count'));
  const pending = parentLogin(new DirectBrowser(gate.db), spare);
  await Promise.race([waitForGate(gate), pending.then((res) => {
    assert.equal(res.status, 200, 'the newly registered passkey must sign in as its family');
    throw new Error('sign-in finished without reaching the expected paused write');
  })]);
  // ...and in that gap family A removes that passkey, and a passkey with the same id appears in family B.
  assert.equal((await A.parent.request('DELETE', `/api/parent/passkeys/${encodeURIComponent(spareId)}`)).status, 200);
  db.sqlite.prepare("INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at, last_used_at) VALUES (?, 'family', ?, 0, 'Theirs', -7, '{}', 41, 1, NULL)").run(spareId, B.familyId);
  gate.release();
  await pending;
  assert.deepEqual(rows(db, 'SELECT family_id, sign_count, last_used_at FROM passkey WHERE id = ?', spareId), [{ family_id: B.familyId, sign_count: 41, last_used_at: null }], "the other family's passkey is exactly as it was");
}));

test("work kept from before the upgrade goes to the upgraded family's own first child, though another family has an older child", async () => {
  const dir = path.join(ROOT, 'api', 'migrations');
  const earlier = mkdtempSync(path.join(tmpdir(), 'gek-migrations-0015-'));
  const db = new LocalD1(':memory:');
  try {
    for (const name of readdirSync(dir).filter((f) => f < '0016')) cpSync(path.join(dir, name), path.join(earlier, name));
    migrate(db, earlier);
    db.sqlite.prepare("UPDATE setting SET value = '1' WHERE key = 'signup_open'").run();
    seedLibrary(db);
    const clock = { t: Date.parse('2026-12-01T15:00:00Z') };
    // Another family's child exists first (an earlier time on the clock, and an earlier row).
    const A = await beforeSessionActive(db, () => directFamily(db, clock)); // the bystander family is created before A
    const bystanderChild = rows(db, 'SELECT id FROM child WHERE family_id <> ? ORDER BY created_at, rowid LIMIT 1', A.familyId)[0].id;
    assert.equal(rows(db, 'SELECT id FROM child ORDER BY created_at, rowid LIMIT 1')[0].id, bystanderChild, 'the oldest child of all belongs to the other family');
    // Family A is the one that was here before families existed, then 0016 pins its legacy owner.
    db.sqlite.prepare("UPDATE family SET origin = 'migrated' WHERE id = ?").run(A.familyId);
    assert.deepEqual(migrate(db, dir).applied, ['0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
    const me = (await A.student.get('/api/student/me')).json;
    assert.equal(me.child, A.children[0]);
    assert.equal(me.adoptsLegacyWork, true);
  } finally {
    db.close();
    rmSync(earlier, { recursive: true, force: true });
  }
});

test("one family replacing its recovery code, or finishing a recovery, does not cancel another family's passkey registration", () => twoFamilies(async ({ db, A, B }) => {
  const beginB = async () => (await B.parent.post('/api/parent/passkeys/begin')).json;
  const finishB = async (begun) => (await B.parent.post('/api/parent/passkeys/finish', { challengeId: begun.challengeId, credential: await new SoftAuthenticator().create(begun.publicKey, B.parent.origin), label: 'Another key' })).status;
  // Family B is halfway through adding a passkey when family A replaces its recovery code.
  let begun = await beginB();
  const rotated = await A.parent.post('/api/parent/recovery-code/rotate');
  assert.equal(rotated.status, 200);
  assert.equal(await finishB(begun), 200, "family B's registration was not cancelled by family A's new recovery code");
  // And again while family A recovers its account and finishes with a new passkey.
  begun = await beginB();
  const recovering = new DirectBrowser(db);
  assert.equal((await recovering.post('/api/parent/recover', { recoveryCode: rotated.json.recoveryCode })).status, 200);
  const mine = (await recovering.post('/api/parent/passkeys/begin')).json;
  const done = await recovering.post('/api/parent/passkeys/finish', { challengeId: mine.challengeId, credential: await new SoftAuthenticator().create(mine.publicKey, recovering.origin), label: 'Recovery passkey' });
  assert.equal(done.status, 200, JSON.stringify(done.json));
  assert.equal(await finishB(begun), 200, "family B's registration was not cancelled by family A's recovery");
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM passkey WHERE family_id = ?', B.familyId)[0].n, 3);
}));
