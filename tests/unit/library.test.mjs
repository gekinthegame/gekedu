// Family slice F2: the lesson library and each child's approvals (docs/FAMILY_TRACK_F2.md, checks
// L1 to L11, L16 and L19). The full API handler is called directly with a database the test owns,
// so a request can be paused at the moment it is about to write and another run in the gap.
//
// Families here are synthetic. "Own copy" means a lesson a family approved before the library
// existed: its row holds the text itself (written directly by ownCopy(); no route creates one).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase, packFiles } from '../helpers/direct.mjs';
import { directFamily, approveLesson, ownCopy, stopLesson, bringBack, lessonCalls, PACK, P, right } from '../helpers/lesson-family.mjs';
import { setupOperator } from '../helpers/client.mjs';
import { OPERATOR_CODE } from '../helpers/server.mjs';
import { importLibraryDrafts } from '../../api/src/library.js';
import { FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';
import { MAX_APPROVAL_PAIRS } from '../../api/src/learning.js';

const TEXT = packFiles[0].text;
const SHA = createHash('sha256').update(TEXT).digest('hex');
const rows = (db, sql, ...args) => db.sqlite.prepare(sql).all(...args).map((r) => ({ ...r }));
const count = (db, sql, ...args) => db.sqlite.prepare(sql).get(...args).n;
const lessonOf = async (who) => (await who.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
const startStep = (who, stage = 'learn', extra = {}) => who.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage, ...extra });
const approve = (parent, items, requestId = randomUUID()) => parent.post('/api/parent/lessons/approve', { requestId, items });
const item = (childIds, version = 1, sha256 = SHA) => ({ packId: PACK, version, sha256, childIds });
const reply = (res) => [res.status, res.json?.error ?? null];
const events = (db, familyId, event) => count(db, 'SELECT COUNT(*) AS n FROM audit_event WHERE family_id = ? AND event = ?', familyId, event);

/** Every row a family owns, as text, for "nothing of this family changed" (sign-ins come and go, so not those). */
function familyRows(db, familyId) {
  const out = {};
  for (const table of [...FAMILY_TABLES, ...LEARNING_TABLES]) {
    if (table === 'session') continue;
    out[table] = rows(db, `SELECT * FROM ${table} WHERE ${table === 'family' ? 'id' : 'family_id'} = ? ORDER BY rowid`, familyId).map(({ last_seen_at, last_used_at, sign_count, ...rest }) => rest);
  }
  return JSON.stringify(out);
}
/** A child's learning records only. */
const learningRows = (db, childId) => JSON.stringify(LEARNING_TABLES.filter((t) => t !== 'child_lesson').map((t) => rows(db, `SELECT * FROM ${t} WHERE child_id = ? ORDER BY rowid`, childId)));

/** The operator, signed in on a browser of their own. */
async function operatorOf(db) {
  db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL)').run(createHash('sha256').update(OPERATOR_CODE).digest('hex'), Date.now() + 600000);
  const desk = new DirectBrowser(db);
  await setupOperator(desk);
  return desk;
}
/** A further version of the lesson, as a library draft; `release` it as the operator would. */
async function addVersion(db, version, { title = `Version ${version} of the lesson`, release = null } = {}) {
  const text = TEXT.replace('"version": 1', `"version": ${version}`).replace('Read and write numbers to 1,000', title);
  assert.notEqual(text, TEXT);
  assert.deepEqual(await importLibraryDrafts(db, [{ name: `v${version}.json`, text }], Date.now()), []);
  const sha256 = createHash('sha256').update(text).digest('hex');
  if (release) assert.equal((await release.post(`/api/operator/library/${P}/${version}/release`, { sha256 })).status, 200);
  return { text, sha256, title };
}
const withdraw = (desk, version = 1, reason = 'A mistake in question 3') => desk.post(`/api/operator/library/${P}/${version}/withdraw`, { reason });
/** The same signed-in person, but every write of theirs for which `pause` is true waits at the database. */
function slowAs(db, who, pause) {
  const gate = gatedDatabase(db, pause);
  const slow = new DirectBrowser(gate.db);
  slow.cookies = who.cookies; slow.as = who.as; slow.childId = who.childId;
  return { gate, slow };
}
const writes = (text) => (statements) => statements.some((s) => s.sql.includes(text));
async function world(run, options = {}) {
  const db = memoryDatabase(options);
  try { await run(db); } finally { db.close(); }
}
/** A family with two children, each on a computer of their own; nothing approved unless asked. */
async function twoChildren(db, { approveFor = 'none' } = {}) {
  const F = await directFamily(db, null, { children: ['First child', 'Second child'], bystander: false, approve: false });
  const [one, two] = F.children;
  if (approveFor !== 'none') await approveLesson(F.parent, { childIds: approveFor === 'both' ? [one, two] : [one] });
  return { F, one, two, first: await F.ownComputer(one), second: await F.ownComputer(two) };
}

// ---- L1, L2, L2a ------------------------------------------------------------------------------------
test('L1, L2: a release reaches no child; an approval is for the one child named, not a sibling or another family', () => world(async (db) => {
  const { F, one, two, first, second } = await twoChildren(db);
  const B = await directFamily(db, null, { bystander: false, approve: false });
  // Released, offered to both parents, and in no child's lessons.
  for (const parent of [F.parent, B.parent]) assert.deepEqual((await parent.get('/api/parent/library')).json.packs.map((p) => [p.packId, p.version]), [[PACK, 1]]);
  for (const child of [first, second, B.student]) {
    assert.deepEqual((await child.get('/api/student/today')).json.lessons, []);
    assert.deepEqual(reply(await startStep(child)), [409, 'stage_not_available']);
  }
  const bBefore = familyRows(db, B.familyId);
  const secondBefore = learningRows(db, two);

  await approveLesson(F.parent, { childIds: [one] });
  assert.equal((await startStep(first)).status, 200, 'the child it was approved for can start');
  assert.equal(await lessonOf(second), undefined, 'the sibling is not shown it');
  assert.deepEqual(reply(await startStep(second)), [409, 'stage_not_available']);
  assert.deepEqual(reply(await startStep(B.student)), [409, 'stage_not_available']);
  assert.deepEqual(rows(db, 'SELECT child_id, state FROM child_lesson'), [{ child_id: one, state: 'approved' }]);
  assert.equal(learningRows(db, two), secondBefore);
  assert.equal(familyRows(db, B.familyId), bBefore, 'not one row of the other family changed');
  assert.deepEqual([events(db, F.familyId, 'lesson_approved'), events(db, B.familyId, 'lesson_approved')], [1, 0]);
  // The parent's list says, child by child, who has it.
  const [taken] = (await F.parent.get('/api/parent/packs')).json.packs;
  assert.deepEqual(taken.children, [{ id: one, state: 'approved' }, { id: two, state: 'none' }]);
}));

test("L2a: an approval, a stop, or a bring-back that names another family's child writes nothing and looks like a child that does not exist", () => world(async (db) => {
  const A = await directFamily(db, null, { bystander: false, approve: false });
  const B = await directFamily(db, null, { bystander: false });
  const theirs = B.children[0];
  const nobody = 'child-that-does-not-exist';
  const before = [familyRows(db, A.familyId), familyRows(db, B.familyId)];
  for (const childIds of [[theirs], [nobody], [A.children[0], theirs], [theirs, A.children[0]]]) {
    assert.deepEqual(reply(await approve(A.parent, [item(childIds)])), [404, 'not_found'], JSON.stringify(childIds));
  }
  for (const action of [stopLesson, bringBack]) {
    assert.deepEqual([reply(await action(A.parent, theirs)), reply(await action(A.parent, nobody))], [[404, 'not_found'], [404, 'not_found']]);
  }
  assert.deepEqual([familyRows(db, A.familyId), familyRows(db, B.familyId)], before, 'nothing was written in either family');
  assert.deepEqual([count(db, 'SELECT COUNT(*) AS n FROM approval_request'), count(db, 'SELECT COUNT(*) AS n FROM approval_request_pair')], [1, 1], "only family B's own approval is recorded");
}));

// ---- L3 --------------------------------------------------------------------------------------------
test('L3: a release names the exact bytes; a draft that changed since the look, even at the last moment, is not released', () => world(async (db) => {
  const desk = await operatorOf(db);
  const list = (await desk.get('/api/operator/library')).json;
  assert.deepEqual(list.packs.map((p) => [p.packId, p.version, p.state, p.problems]), [[PACK, 1, 'draft', []]]);
  const preview = (await desk.get(`/api/operator/library/${P}/1`)).json;
  assert.ok(preview.preview.guided.items.every((i) => i.answer), 'the operator preview shows every answer');
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/release`, {})), [409, 'changed_since_preview']);
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/release`, { sha256: 'f'.repeat(64) })), [409, 'changed_since_preview']);
  assert.equal((await desk.post(`/api/operator/library/${P}/9/release`, { sha256: SHA })).status, 404);
  assert.deepEqual(reply(await withdraw(desk)), [409, 'not_released'], 'a draft cannot be withdrawn');
  // A release that passed its look is paused just before its write, and the draft file is replaced in the gap.
  const { gate, slow } = slowAs(db, desk, writes("SET state = 'released'"));
  const pending = slow.post(`/api/operator/library/${P}/1/release`, { sha256: SHA });
  await waitForGate(gate);
  const edited = TEXT.replace('Read and write numbers to 1,000', 'Edited after the look');
  assert.deepEqual(await importLibraryDrafts(db, [{ name: 'edited.json', text: edited }], Date.now()), []);
  gate.release();
  assert.deepEqual(reply(await pending), [409, 'changed_since_preview']);
  assert.deepEqual(rows(db, 'SELECT state, title, released_at FROM library_pack'), [{ state: 'draft', title: 'Edited after the look', released_at: null }]);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM library_event WHERE event = 'released'"), 0, 'nothing was recorded as released');
  // Released with the hash of what is there now; a second release is refused and recorded once.
  const sha256 = createHash('sha256').update(edited).digest('hex');
  assert.equal((await desk.post(`/api/operator/library/${P}/1/release`, { sha256 })).json.pack.state, 'released');
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/release`, { sha256 })), [409, 'not_a_draft']);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM library_event WHERE event = 'released'"), 1);
  // A withdrawal needs a reason, happens once, and cannot be undone.
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/withdraw`, { reason: '  ' })), [400, 'invalid_request']);
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/withdraw`, { reason: 'x'.repeat(201) })), [400, 'invalid_request']);
  assert.equal((await withdraw(desk)).json.pack.state, 'withdrawn');
  assert.deepEqual(reply(await withdraw(desk)), [409, 'not_released']);
  assert.deepEqual(reply(await withdraw(desk, 7)), [404, 'not_found']);
  assert.deepEqual(reply(await desk.post(`/api/operator/library/${P}/1/release`, { sha256 })), [409, 'not_a_draft']);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM library_event WHERE event = 'withdrawn'"), 1);
}, { library: 'drafts' }));

// Audit finding F2-I2: the hash a release names, the draft that is checked, and the write are bound to
// the same bytes. Each case replaces the draft while the release waits to write.
test('L3: a release never releases bytes it did not check, whichever way the request and a replaced draft differ', async () => {
  const variant = (change) => { const pack = JSON.parse(TEXT); change(pack); const text = JSON.stringify(pack); return { text, sha256: createHash('sha256').update(text).digest('hex') }; };
  const replacements = {
    'a valid edit': variant((pack) => { pack.title = 'Edited after the look'; }),
    'an invalid lesson': variant((pack) => { delete pack.stages.mastery; }),
    'a lesson that pins a theme': variant((pack) => { delete pack.themeExempt; pack.theme = { themeId: 'superheroes', version: 1, manifestSha256: 'a'.repeat(64) }; }),
  };
  for (const [what, B] of Object.entries(replacements)) {
    assert.notEqual(B.sha256, SHA);
    const stillDraft = (db, sha256, message) => {
      assert.deepEqual(rows(db, 'SELECT state, sha256, released_at FROM library_pack'), [{ state: 'draft', sha256, released_at: null }], `${what}: ${message}`);
      assert.equal(count(db, "SELECT COUNT(*) AS n FROM library_event WHERE event = 'released'"), 0, `${what}: nothing is recorded as released`);
    };
    // The request names A, A is stored and checked; B replaces it before the write.
    await world(async (db) => {
      const desk = await operatorOf(db);
      const { gate, slow } = slowAs(db, desk, writes("SET state = 'released'"));
      const pending = slow.post(`/api/operator/library/${P}/1/release`, { sha256: SHA });
      await waitForGate(gate);
      assert.deepEqual(await importLibraryDrafts(db, [{ name: 'replacement.json', text: B.text }], Date.now()), []);
      gate.release();
      assert.deepEqual(reply(await pending), [409, 'changed_since_preview'], `${what}: asked for A, replaced by B`);
      stillDraft(db, B.sha256, 'the replacement is still a draft');
      // Released only by a request that names what is stored and passes the check on it.
      const res = await desk.post(`/api/operator/library/${P}/1/release`, { sha256: B.sha256 });
      if (what === 'a valid edit') {
        assert.equal(res.status, 200);
        assert.deepEqual(rows(db, "SELECT detail FROM library_event WHERE event = 'released'"), [{ detail: B.sha256.slice(0, 12) }], 'the record names the bytes that were checked and released');
        assert.deepEqual(res.json.pack.problems, []);
      } else {
        assert.deepEqual(reply(res), [409, what === 'an invalid lesson' ? 'pack_invalid' : 'themes_not_available']);
        stillDraft(db, B.sha256, 'a replacement that fails the check is never released');
      }
    }, { library: 'drafts' });
    // The request names B while A is stored: refused at the look, before anything is checked or written.
    await world(async (db) => {
      const desk = await operatorOf(db);
      let reachedTheWrite = false;
      const { slow } = slowAs(db, desk, (statements) => { if (writes("SET state = 'released'")(statements)) reachedTheWrite = true; return false; });
      assert.deepEqual(reply(await slow.post(`/api/operator/library/${P}/1/release`, { sha256: B.sha256 })), [409, 'changed_since_preview'], `${what}: asked for B while A is stored`);
      assert.equal(reachedTheWrite, false, `${what}: a request naming other bytes does not reach the write`);
      stillDraft(db, SHA, 'the stored draft is untouched');
      // ...and still refused when B then replaces A: B was never looked at as the stored draft by this request.
      assert.deepEqual(await importLibraryDrafts(db, [{ name: 'replacement.json', text: B.text }], Date.now()), []);
      stillDraft(db, B.sha256, 'the replacement is a draft');
    }, { library: 'drafts' });
  }
});

test('a draft with problems, a lesson that pins a theme, and a test lesson where those are not allowed cannot be released', () => world(async (db) => {
  const desk = await operatorOf(db);
  const draft = async (version, change) => {
    const pack = { ...JSON.parse(TEXT), version };
    change(pack);
    const text = JSON.stringify(pack);
    await importLibraryDrafts(db, [{ name: `v${version}.json`, text }], Date.now());
    return createHash('sha256').update(text).digest('hex');
  };
  const release = (version, sha256, env = {}) => { desk.env = env; return desk.post(`/api/operator/library/${P}/${version}/release`, { sha256 }); };
  // A lesson whose text does not pass validation.
  const broken = await draft(2, (pack) => { delete pack.stages.mastery; });
  const refused = await release(2, broken);
  assert.deepEqual(reply(refused), [409, 'pack_invalid']);
  assert.equal(refused.json.problems.length > 0, true);
  // A lesson that pins a theme: themes do not run yet (they join the library in Phase 2b slice 1).
  const themed = await draft(3, (pack) => { delete pack.themeExempt; pack.theme = { themeId: 'superheroes', version: 1, manifestSha256: 'a'.repeat(64) }; });
  assert.deepEqual(reply(await release(3, themed)), [409, 'themes_not_available']);
  // A plain test lesson, on a server that does not allow test lessons.
  const { validateConfig } = await import('../../api/src/config.js');
  const strict = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed' });
  assert.deepEqual(reply(await release(1, SHA, { config: strict })), [409, 'pack_invalid']);
  assert.deepEqual(rows(db, 'SELECT version, state FROM library_pack ORDER BY version'), [{ version: 1, state: 'draft' }, { version: 2, state: 'draft' }, { version: 3, state: 'draft' }]);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM library_event WHERE event = 'released'"), 0);
  assert.equal((await release(1, SHA)).status, 200, 'the same lesson is released where test lessons are allowed');
}, { library: 'drafts' }));

// ---- L4 --------------------------------------------------------------------------------------------
test('L4: approving several is all or nothing, is recorded once, and a resent request never applies again', () => world(async (db) => {
  const desk = await operatorOf(db);
  assert.equal((await desk.post(`/api/operator/library/${P}/1/release`, { sha256: SHA })).status, 200);
  const v2 = await addVersion(db, 2, { release: desk });
  const v3 = await addVersion(db, 3, { release: desk });
  const { F, one, two } = await twoChildren(db);
  const all = [item([one, two]), item([one, two], 2, v2.sha256), item([one], 3, v3.sha256)];
  const nothing = () => assert.deepEqual(
    [count(db, 'SELECT COUNT(*) AS n FROM pack_version'), count(db, 'SELECT COUNT(*) AS n FROM child_lesson'), events(db, F.familyId, 'lesson_approved'),
      count(db, 'SELECT COUNT(*) AS n FROM approval_request'), count(db, 'SELECT COUNT(*) AS n FROM approval_request_pair')], [0, 0, 0, 0, 0]);

  // Malformed requests.
  assert.deepEqual(reply(await approve(F.parent, [item(Array.from({ length: MAX_APPROVAL_PAIRS + 1 }, (_, i) => `made-up-child-${i}`))])), [400, 'too_many_pairs']);
  assert.deepEqual(reply(await approve(F.parent, [item([one]), item([one])])), [400, 'invalid_request'], 'the same child and lesson twice');
  assert.deepEqual(reply(await approve(F.parent, [item([one]), item([two], 1, v2.sha256)])), [400, 'invalid_request'], 'one lesson named with two hashes');
  assert.deepEqual(reply(await approve(F.parent, [])), [400, 'invalid_request']);
  // One mismatched item among several approves none, and names it.
  const mismatched = await approve(F.parent, [all[0], item([one, two], 2, v3.sha256), all[2]]);
  assert.deepEqual([reply(mismatched), mismatched.json.item], [[409, 'changed_since_preview'], { packId: PACK, version: 2 }]);
  nothing();

  // Paused: the request passes its look, waits just before its write, and one of its lessons is withdrawn.
  const { gate, slow } = slowAs(db, F.parent, writes('INSERT INTO approval_request '));
  const pending = approve(slow, all);
  await waitForGate(gate);
  assert.equal((await withdraw(desk, 2)).status, 200);
  gate.release();
  const refused = await pending;
  assert.deepEqual([reply(refused), refused.json.item], [[409, 'not_available'], { packId: PACK, version: 2 }]);
  nothing();
  // One withdrawn item among several, seen at the first look, also approves none, and is named.
  const seen = await approve(F.parent, all);
  assert.deepEqual([reply(seen), seen.json.item], [[409, 'not_available'], { packId: PACK, version: 2 }]);
  nothing();

  // Without the withdrawn version: three pairs, one write, one audit entry each.
  const good = [all[0], all[2]];
  const requestId = randomUUID();
  const done = await approve(F.parent, good, requestId);
  assert.deepEqual([done.status, done.json.approved, done.json.repeated], [200, 3, false]);
  assert.deepEqual(rows(db, 'SELECT version, COUNT(*) AS n FROM child_lesson GROUP BY version'), [{ version: 1, n: 2 }, { version: 3, n: 1 }]);
  assert.deepEqual([events(db, F.familyId, 'lesson_approved'), count(db, 'SELECT COUNT(*) AS n FROM approval_request')], [3, 1]);
  // The same request again changes nothing; the same id with other contents is refused.
  const again = await approve(F.parent, good, requestId);
  assert.deepEqual([again.status, again.json.repeated], [200, true]);
  assert.deepEqual(reply(await approve(F.parent, [all[0]], requestId)), [409, 'request_id_conflict']);
  // A Stop made after the request stands, even when the old request arrives again.
  assert.equal((await stopLesson(F.parent, one)).json.state, 'stopped');
  assert.equal((await approve(F.parent, good, requestId)).json.repeated, true);
  assert.deepEqual(rows(db, 'SELECT state FROM child_lesson WHERE child_id = ? AND version = 1', one), [{ state: 'stopped' }], 'the old request did not undo the stop');
  assert.deepEqual(rows(db, 'SELECT state FROM child_lesson WHERE child_id = ? AND version = 3', one), [{ state: 'approved' }], 'and the stop was of version 1 only');
  assert.equal(events(db, F.familyId, 'lesson_approved'), 3);
  // Two copies of one new request arriving together: applied once.
  const twin = randomUUID();
  const both = await Promise.all([approve(F.parent, [item([two], 3, v3.sha256)], twin), approve(F.parent, [item([two], 3, v3.sha256)], twin)]);
  assert.deepEqual(both.map((r) => r.status), [200, 200]);
  assert.deepEqual([events(db, F.familyId, 'lesson_approved'), count(db, 'SELECT COUNT(*) AS n FROM approval_request WHERE id = ?', twin)], [4, 1]);
  // A fresh request for a child who already has the lesson is fine and adds no audit entry.
  assert.equal((await approve(F.parent, [item([two], 3, v3.sha256)])).status, 200);
  assert.equal(events(db, F.familyId, 'lesson_approved'), 4);
}, { library: 'drafts' }));

// ---- L5, L5a ---------------------------------------------------------------------------------------
test('L5, L5a: a stop is one child\'s; a bring-back restores new work; neither touches the child\'s records, and each is recorded once', () => world(async (db) => {
  const desk = await operatorOf(db);
  const { F, one, two, first, second } = await twoChildren(db, { approveFor: 'both' });
  const B = await directFamily(db, null, { bystander: false });
  // The first child finishes Learn and leaves Guided practice under way.
  const calls = lessonCalls({ parent: F.parent, student: first });
  await calls.play('learn');
  const open = await calls.start('guided');
  assert.equal(open.status, 200);
  const records = learningRows(db, one);
  const others = [learningRows(db, two), familyRows(db, B.familyId)];

  const stopped = await stopLesson(F.parent, one);
  assert.deepEqual([stopped.status, stopped.json.state, stopped.json.changed, stopped.json.sessionsStillOpen], [200, 'stopped', true, 1]);
  assert.deepEqual([(await stopLesson(F.parent, one)).json.changed, events(db, F.familyId, 'lesson_stopped')], [false, 1], 'stopping twice changes nothing and is recorded once');
  assert.equal(learningRows(db, one), records, "the child's work, mastery and reviews are untouched by the stop");
  // No new work for that child; the started step is finished; the sibling and the other family carry on.
  const state = await lessonOf(first);
  assert.deepEqual([state.action, state.stage], ['resume', 'guided']);
  assert.equal(state.lesson.steps.find((s) => s.stage === 'learn').startable, false);
  await calls.answerAll(open.json.session.id);
  assert.deepEqual(reply(await calls.start('practice')), [409, 'stage_not_available']);
  assert.equal((await startStep(second)).status, 200);
  assert.equal((await startStep(B.student)).status, 200);
  assert.equal(familyRows(db, B.familyId).length > 0 && learningRows(db, two) !== others[0], true);

  const afterStop = learningRows(db, one);
  const back = await bringBack(F.parent, one);
  assert.deepEqual([back.status, back.json.state, back.json.changed], [200, 'approved', true]);
  assert.deepEqual([(await bringBack(F.parent, one)).json.changed, events(db, F.familyId, 'lesson_brought_back')], [false, 1], 'bringing back twice changes nothing and is recorded once');
  assert.equal(learningRows(db, one), afterStop, 'nor by the bring-back');
  assert.equal((await calls.start('practice')).status, 200, 'new work starts again');
  assert.equal(events(db, B.familyId, 'lesson_stopped') + events(db, B.familyId, 'lesson_brought_back'), 0);

  // A stopped lesson that has since been withdrawn cannot be brought back, and nothing is written.
  assert.equal((await stopLesson(F.parent, two)).json.state, 'stopped');
  assert.equal((await withdraw(desk)).status, 200);
  const before = familyRows(db, F.familyId);
  assert.deepEqual(reply(await bringBack(F.parent, two)), [409, 'not_available']);
  // The refusal comes first, whatever the child's state: the first child still has it approved,
  // and is not told "nothing to do" about a lesson that can no longer be brought back.
  assert.equal(rows(db, 'SELECT state FROM child_lesson WHERE child_id = ?', one)[0].state, 'approved');
  assert.deepEqual(reply(await bringBack(F.parent, one)), [409, 'not_available']);
  assert.equal(familyRows(db, F.familyId), before, 'neither refusal wrote anything');
  assert.equal(events(db, F.familyId, 'lesson_brought_back'), 1);
}));

test("L5a: a bring-back is for the one child and the one version named", () => world(async (db) => {
  const desk = await operatorOf(db);
  const v2 = await addVersion(db, 2, { release: desk });
  const { F, one, two } = await twoChildren(db, { approveFor: 'both' });
  assert.equal((await approve(F.parent, [item([one], 2, v2.sha256)])).status, 200);
  for (const [child, version] of [[one, 1], [one, 2], [two, 1]]) assert.equal((await stopLesson(F.parent, child, version)).json.state, 'stopped');
  assert.equal((await bringBack(F.parent, one, 1)).json.state, 'approved');
  assert.deepEqual(rows(db, 'SELECT child_id, version, state FROM child_lesson ORDER BY child_id = ? DESC, version', one),
    [{ child_id: one, version: 1, state: 'approved' }, { child_id: one, version: 2, state: 'stopped' }, { child_id: two, version: 1, state: 'stopped' }]);
  assert.equal(events(db, F.familyId, 'lesson_brought_back'), 1);
}));

// ---- L6, L7 ----------------------------------------------------------------------------------------
test('L6, L7: a withdrawal stops new work on that exact lesson everywhere, lets started work finish, and writes nothing in any family', () => world(async (db) => {
  const desk = await operatorOf(db);
  const pack = JSON.parse(TEXT);
  // B points at the library's version 1. A has its own copy of exactly that lesson. C has a different
  // lesson of its own under the same number. D has a lesson of its own that the library never held.
  const B = await directFamily(db, null, { bystander: false });
  const [A, C, D] = [await directFamily(db, null, { bystander: false, approve: false }), await directFamily(db, null, { bystander: false, approve: false }), await directFamily(db, null, { bystander: false, approve: false })];
  ownCopy(db, A.familyId, pack, { childIds: A.children, text: TEXT });
  const cPack = { ...pack, title: "Family C's own lesson" };
  const cCopy = ownCopy(db, C.familyId, cPack, { childIds: C.children });
  const dCopy = ownCopy(db, D.familyId, { ...pack, version: 4, title: "Family D's own lesson" }, { childIds: D.children });
  assert.notEqual(cCopy.sha256, SHA);
  const families = [A, B, C, D];
  // Each of A's and B's children has a step under way.
  const open = {};
  for (const f of [A, B]) {
    const started = await startStep(f.student);
    assert.equal(started.status, 200, JSON.stringify(started.json));
    open[f.familyId] = started.json;
  }
  const before = families.map((f) => familyRows(db, f.familyId));

  assert.equal((await withdraw(desk)).status, 200);
  assert.deepEqual(families.map((f) => familyRows(db, f.familyId)), before, 'L7: every row of every family is as it was');

  for (const f of [A, B]) {
    // The parent is told, with the date and the reason, and can neither approve nor bring it back.
    const [mine] = (await f.parent.get('/api/parent/packs')).json.packs;
    assert.deepEqual([mine.withdrawn.reason, typeof mine.withdrawn.at], ['A mistake in question 3', 'number']);
    assert.deepEqual(reply(await approve(f.parent, [item(f.children)])), [409, 'not_available']);
    // Started work finishes and is graded from the pinned text; nothing new starts.
    const { session, items } = open[f.familyId];
    assert.equal((await f.student.post(`/api/student/sessions/${session.id}/attempts`, { attemptId: randomUUID(), itemId: items[0].id, answer: { seen: true } })).status, 200);
    for (const it of items.slice(1)) assert.equal((await f.student.post(`/api/student/sessions/${session.id}/attempts`, { attemptId: randomUUID(), itemId: it.id, answer: { seen: true } })).status, 200);
    assert.equal((await f.student.post(`/api/student/sessions/${session.id}/complete`, {})).status, 200);
    assert.deepEqual(reply(await startStep(f.student, 'guided')), [409, 'stage_not_available']);
    assert.deepEqual([(await lessonOf(f.student)).action, (await lessonOf(f.student)).reason], ['unavailable', 'waiting-on-content']);
    assert.equal((await stopLesson(f.parent, f.children[0])).status, 200);
    assert.deepEqual(reply(await bringBack(f.parent, f.children[0])), [409, 'not_available']);
  }
  // A new family is not offered it, and cannot approve it by name.
  const late = await directFamily(db, null, { bystander: false, approve: false });
  assert.deepEqual((await late.parent.get('/api/parent/library')).json.packs, []);
  assert.equal((await late.parent.get(`/api/parent/library/${P}/1`)).status, 404);
  const tooLate = await approve(late.parent, [item(late.children)]);
  assert.deepEqual([reply(tooLate), tooLate.json.item], [[409, 'not_available'], { packId: PACK, version: 1 }]);

  // C and D are unaffected: no notice, new work starts, stop and bring back work.
  for (const [f, version, sha] of [[C, 1, cCopy.sha256], [D, 4, dCopy.sha256]]) {
    const [mine] = (await f.parent.get('/api/parent/packs')).json.packs;
    assert.deepEqual([mine.withdrawn, mine.source], [null, 'own']);
    assert.equal((await startStep(f.student)).status, 200);
    assert.equal((await stopLesson(f.parent, f.children[0], version)).json.state, 'stopped');
    assert.equal((await bringBack(f.parent, f.children[0], version)).json.state, 'approved');
    assert.equal((await approve(f.parent, [item(f.children, version, sha)])).status, 200);
  }
}));

// ---- L8 --------------------------------------------------------------------------------------------
test('L8: at the moment of writing, a stop refuses that child only; a withdrawal refuses everyone on that exact lesson', () => world(async (db) => {
  const desk = await operatorOf(db);
  const { F, one, two, first, second } = await twoChildren(db, { approveFor: 'both' });
  const A = await directFamily(db, null, { bystander: false, approve: false });
  ownCopy(db, A.familyId, JSON.parse(TEXT), { childIds: A.children, text: TEXT });
  const sessions = () => count(db, 'SELECT COUNT(*) AS n FROM learning_session');
  const paused = async (who) => {
    const { gate, slow } = slowAs(db, who, writes('INSERT INTO learning_session'));
    const pending = startStep(slow);
    await waitForGate(gate);
    return { gate, pending };
  };

  // A stop for the first child, with both siblings' starts waiting to write.
  let a = await paused(first);
  let b = await paused(second);
  assert.equal((await stopLesson(F.parent, one)).status, 200);
  a.gate.release(); b.gate.release();
  assert.deepEqual([(await a.pending).status, (await b.pending).status], [409, 200], 'the stopped child is refused; the sibling starts');
  assert.deepEqual(rows(db, 'SELECT child_id FROM learning_session'), [{ child_id: two }]);
  assert.equal((await bringBack(F.parent, one)).status, 200);

  // A withdrawal, with a start of each sibling and of the other family's same-hash own copy waiting to write.
  a = await paused(first);
  const c = await paused(A.student);
  assert.equal((await withdraw(desk)).status, 200);
  a.gate.release(); c.gate.release();
  assert.deepEqual([(await a.pending).status, (await c.pending).status], [409, 409], 'nobody starts new work on the withdrawn lesson');
  assert.equal(sessions(), 1);
}));

test('L8: an approval or a bring-back that was about to be written when the lesson was withdrawn writes nothing', () => world(async (db) => {
  const desk = await operatorOf(db);
  const { F, one, two } = await twoChildren(db, { approveFor: 'one' });
  assert.equal((await stopLesson(F.parent, one)).status, 200);
  const before = familyRows(db, F.familyId);
  const approving = slowAs(db, F.parent, writes('INSERT INTO approval_request '));
  const pendingApproval = approve(approving.slow, [item([two])]);
  await waitForGate(approving.gate);
  const bringing = slowAs(db, F.parent, writes("SET state = 'approved'"));
  const pendingBack = bringBack(bringing.slow, one);
  await waitForGate(bringing.gate);
  assert.equal((await withdraw(desk)).status, 200);
  approving.gate.release(); bringing.gate.release();
  assert.deepEqual([reply(await pendingApproval), reply(await pendingBack)], [[409, 'not_available'], [409, 'not_available']]);
  assert.equal(familyRows(db, F.familyId), before, 'nothing was written, audit entries included');
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM approval_request WHERE created_at > 1') > 1, false);
}));

test('L8: an approval for a child who already has the lesson, about to be recorded when the lesson was withdrawn, is refused and not recorded', () => world(async (db) => {
  const desk = await operatorOf(db);
  const F = await directFamily(db, null, { bystander: false });
  const before = familyRows(db, F.familyId);
  const { gate, slow } = slowAs(db, F.parent, writes('INSERT INTO approval_request '));
  const pending = approve(slow, [item(F.children)]);
  await waitForGate(gate);
  assert.equal((await withdraw(desk)).status, 200);
  gate.release();
  const refused = await pending;
  assert.deepEqual([reply(refused), refused.json.item], [[409, 'not_available'], { packId: PACK, version: 1 }]);
  assert.equal(familyRows(db, F.familyId), before, 'the request is not recorded as applied, and nothing else changed');
}));

test('L8: stopping the version a start was about to use refuses it, though an older version is still approved for that child', () => world(async (db) => {
  const desk = await operatorOf(db);
  const v2 = await addVersion(db, 2, { release: desk });
  const F = await directFamily(db, null, { bystander: false });
  const child = F.children[0];
  assert.equal((await approve(F.parent, [item([child], 2, v2.sha256)])).status, 200);
  const { gate, slow } = slowAs(db, F.student, writes('INSERT INTO learning_session'));
  const pending = startStep(slow);
  await waitForGate(gate);
  assert.equal((await stopLesson(F.parent, child, 2)).status, 200);
  gate.release();
  assert.equal((await pending).status, 409, 'the start that had chosen version 2 is refused');
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM learning_session'), 0);
  assert.equal((await startStep(F.student)).json.session.packVersion, 1, 'and the next start uses version 1');
}));

test('L8, L16: a version retired under the old rule starts no new work, even at the moment of writing, and cannot be approved or brought back', () => world(async (db) => {
  const F = await directFamily(db, null, { children: ['One', 'Two'], bystander: false, approve: false });
  const [one, two] = F.children;
  ownCopy(db, F.familyId, JSON.parse(TEXT), { childIds: [one], text: TEXT });
  // Another family has the library's version 1 (the same pack, version and text), approved, throughout.
  const B = await directFamily(db, null, { bystander: false });
  const retire = () => db.sqlite.prepare("UPDATE pack_version SET state = 'retired', retired_at = 5 WHERE family_id = ?").run(F.familyId);
  const first = await F.ownComputer(one);
  // A start, and an approval for the second child, have each passed their look and wait to write...
  const starting = slowAs(db, first, writes('INSERT INTO learning_session'));
  const pendingStart = startStep(starting.slow);
  await waitForGate(starting.gate);
  const approving = slowAs(db, F.parent, writes('INSERT INTO approval_request '));
  const pendingApproval = approve(approving.slow, [item([two])]);
  await waitForGate(approving.gate);
  // ...when the version is retired (as only the upgrade's older data can be: no page retires any more).
  retire();
  starting.gate.release(); approving.gate.release();
  assert.deepEqual([(await pendingStart).status, reply(await pendingApproval)], [409, [409, 'retired']]);
  assert.deepEqual([count(db, 'SELECT COUNT(*) AS n FROM learning_session WHERE family_id = ?', F.familyId), count(db, 'SELECT COUNT(*) AS n FROM child_lesson WHERE child_id = ?', two), count(db, 'SELECT COUNT(*) AS n FROM approval_request WHERE family_id = ?', F.familyId)], [0, 0, 0]);
  // Afterwards: nothing is on offer to the child, and a stopped child cannot be brought back.
  assert.deepEqual([(await lessonOf(first)).action, (await lessonOf(first)).reason], ['unavailable', 'waiting-on-content']);
  // A retired version is refused first, whatever the child's state: here the child still has it approved.
  const untouched = familyRows(db, F.familyId);
  assert.deepEqual(reply(await bringBack(F.parent, one)), [409, 'not_available'], "the other family's approved version does not make this family's retired one usable");
  assert.equal(familyRows(db, F.familyId), untouched);
  assert.equal((await stopLesson(F.parent, one)).json.state, 'stopped');
  assert.deepEqual(reply(await bringBack(F.parent, one)), [409, 'not_available']);
  assert.equal((await startStep(B.student)).status, 200, "the other family's lesson is its own");
}));

test('two families may use the same request id; each request is its own', () => world(async (db) => {
  const A = await directFamily(db, null, { children: ['A1', 'A2'], bystander: false, approve: false });
  const B = await directFamily(db, null, { bystander: false, approve: false });
  const requestId = randomUUID();
  const mine = await approve(A.parent, [item(A.children)], requestId);
  const theirs = await approve(B.parent, [item(B.children)], requestId);
  assert.deepEqual([mine.status, mine.json.approved, mine.json.repeated, theirs.status, theirs.json.approved, theirs.json.repeated], [200, 2, false, 200, 1, false]);
  assert.equal((await approve(B.parent, [item(B.children)], requestId)).json.repeated, true);
  assert.deepEqual(rows(db, 'SELECT family_id, pairs FROM approval_request ORDER BY rowid'), [{ family_id: A.familyId, pairs: 2 }, { family_id: B.familyId, pairs: 1 }]);
}));

// ---- L9 --------------------------------------------------------------------------------------------
test('L9: started work stays on its version; new work uses the newest version approved for that child that passes the three rules', () => world(async (db) => {
  const desk = await operatorOf(db);
  const { F, one, two, first, second } = await twoChildren(db, { approveFor: 'both' });
  const calls = lessonCalls({ parent: F.parent, student: first });
  const learn = await calls.start('learn');
  assert.equal(learn.json.session.packVersion, 1);
  // Version 2 is released, and approved for the first child only.
  const v2 = await addVersion(db, 2, { release: desk });
  assert.equal((await approve(F.parent, [item([one], 2, v2.sha256)])).status, 200);
  assert.deepEqual([(await lessonOf(first)).packVersion, (await lessonOf(first)).action], [1, 'resume'], 'the open work is still version 1');
  await calls.answerAll(learn.json.session.id);
  const guided = await calls.start('guided');
  assert.deepEqual([guided.json.session.packVersion, guided.json.session.title], [2, v2.title], 'new work uses version 2');
  assert.equal((await startStep(second)).json.session.packVersion, 1, 'the sibling, not approved for version 2, stays on version 1');
  // Version 2 is withdrawn: the open version 2 work finishes; new work goes back to version 1.
  assert.equal((await withdraw(desk, 2)).status, 200);
  await calls.answerAll(guided.json.session.id);
  assert.equal((await calls.start('practice')).json.session.packVersion, 1);
  // Version 1 is stopped for the first child: nothing new, and the sibling is unaffected throughout.
  assert.equal((await stopLesson(F.parent, one)).status, 200);
  assert.deepEqual([(await lessonOf(first)).action, (await lessonOf(first)).packVersion], ['resume', 1]);
  assert.equal((await lessonOf(second)).open.packVersion, 1);
  assert.deepEqual(rows(db, 'SELECT pack_version, COUNT(*) AS n FROM learning_session WHERE child_id = ? GROUP BY pack_version', one), [{ pack_version: 1, n: 2 }, { pack_version: 2, n: 1 }]);
  assert.equal(two.length > 0, true);
}));

test("the title a child sees is of a version that child has, not a sibling's newer one", () => world(async (db) => {
  const desk = await operatorOf(db);
  const v2 = await addVersion(db, 2, { release: desk });
  const { F, one, two, first, second } = await twoChildren(db, { approveFor: 'one' });
  // The sibling has version 2, with its own title, and work on it. The first child has version 1, stopped.
  assert.equal((await approve(F.parent, [item([two], 2, v2.sha256)])).status, 200);
  assert.equal((await startStep(second)).json.session.title, v2.title);
  assert.equal((await stopLesson(F.parent, one)).status, 200);
  const mine = await lessonOf(first);
  assert.deepEqual([mine.title, mine.action], ['Read and write numbers to 1,000', 'unavailable']);
  assert.equal(JSON.stringify((await first.get('/api/student/today')).json).includes(v2.title), false);
}));

// ---- L10 -------------------------------------------------------------------------------------------
test('L10: the database refuses any change to a released library version, and to a family\'s version, including a change of where its text comes from', () => world(async (db) => {
  const B = await directFamily(db, null, { bystander: false });                 // a pointer to the library's version 1
  const A = await directFamily(db, null, { bystander: false, approve: false });
  const mine = ownCopy(db, A.familyId, { ...JSON.parse(TEXT), title: 'An own copy' }, { childIds: A.children });
  for (const f of [A, B]) assert.equal((await startStep(f.student)).status, 200);
  const textOf = async (f) => createHash('sha256').update(JSON.stringify((await f.student.get(`/api/student/sessions/${rows(db, 'SELECT id FROM learning_session WHERE family_id = ?', f.familyId)[0].id}`)).json.items)).digest('hex');
  const started = [await textOf(A), await textOf(B)];
  const refuse = (sql, pattern, ...args) => assert.throws(() => db.sqlite.prepare(sql).run(...args), pattern, sql);

  // The library.
  for (const change of ["content = '{}'", "sha256 = 'x'", "title = 'Other'", "standard = 'other'", "pack_id = 'other'", 'version = 7', 'released_at = 99']) refuse(`UPDATE library_pack SET ${change}`, /cannot be changed/);
  refuse("UPDATE library_pack SET state = 'draft'", /only moves/);
  refuse('DELETE FROM library_pack', /never deleted/);
  db.sqlite.prepare("UPDATE library_pack SET state = 'withdrawn', withdrawn_at = 5, withdrawn_reason = 'test'").run();
  for (const change of ["state = 'released'", "state = 'draft'", "withdrawn_reason = 'another'", 'withdrawn_at = 6']) refuse(`UPDATE library_pack SET ${change}`, /only moves/);
  db.sqlite.prepare("INSERT INTO library_event (at, event, pack_id, version, detail) VALUES (1, 'released', ?, 1, 'x')").run(PACK);
  refuse('UPDATE library_event SET detail = ?', /append-only/, 'y');
  refuse('DELETE FROM library_event', /append-only/);

  // A family's version: every identifying and content column, for an own copy and for a pointer.
  for (const f of [A, B]) {
    for (const change of ["family_id = 'someone-else'", "pack_id = 'other'", 'version = 7', "content = '{}'", 'content = NULL', "sha256 = 'x'", "library_sha256 = 'x'", 'library_sha256 = NULL', "title = 'Other'", "standard = 'other'"]) {
      // (Setting a column to what it already is is not a change, and is not refused.)
      if ((f === A && change === 'library_sha256 = NULL') || (f === B && change === 'content = NULL')) continue;
      refuse(`UPDATE pack_version SET ${change} WHERE family_id = ?`, /cannot be changed|FOREIGN KEY|CHECK/, f.familyId);
    }
    refuse("UPDATE pack_version SET state = 'draft' WHERE family_id = ?", /CHECK/, f.familyId);
    refuse('DELETE FROM pack_version WHERE family_id = ?', /never deleted/, f.familyId);
  }
  // The combined flips (plan review finding F2-P1): pointer -> own copy, and own copy -> pointer.
  refuse("UPDATE pack_version SET content = '{\"lesson\":\"altered\"}', library_sha256 = NULL WHERE family_id = ?", /cannot be changed/, B.familyId);
  refuse('UPDATE pack_version SET content = NULL, library_sha256 = sha256 WHERE family_id = ?', /cannot be changed/, A.familyId);
  refuse('UPDATE pack_version SET content = NULL, library_sha256 = ?, sha256 = ? WHERE family_id = ?', /cannot be changed/, SHA, SHA, A.familyId);
  assert.deepEqual(rows(db, 'SELECT family_id, content IS NULL AS pointer, sha256, library_sha256 FROM pack_version ORDER BY rowid'), [
    { family_id: B.familyId, pointer: 1, sha256: SHA, library_sha256: SHA }, { family_id: A.familyId, pointer: 0, sha256: mine.sha256, library_sha256: null },
  ]);
  // State only moves forward, and a child's lesson keeps its owner and is never deleted.
  db.sqlite.prepare("UPDATE pack_version SET state = 'retired', retired_at = 9 WHERE family_id = ?").run(A.familyId);
  refuse("UPDATE pack_version SET state = 'approved' WHERE family_id = ?", /only moves/, A.familyId);
  refuse('UPDATE child_lesson SET child_id = ? WHERE family_id = ?', /cannot change owner/, B.children[0], A.familyId);
  refuse('UPDATE child_lesson SET version = 2', /cannot change owner|FOREIGN KEY/);
  refuse('DELETE FROM child_lesson', /never deleted/);
  refuse("UPDATE approval_request SET pairs = 9", /append-only/);
  refuse('DELETE FROM approval_request_pair', /append-only/);
  assert.throws(() => db.sqlite.prepare("INSERT INTO approval_request (family_id, id, created_at, pairs, payload_sha256, applied) VALUES (?, 'r', 1, 1, 'p', 0)").run(A.familyId), /CHECK/, 'a request is recorded only as applied');
  // After every refused attempt, work started earlier still reads byte-identical lesson text.
  assert.deepEqual([await textOf(A), await textOf(B)], started);
}));

// ---- L11 -------------------------------------------------------------------------------------------
test('L11: nothing the library tells the operator names a family, a child, an approval, or any learning record', () => world(async (db) => {
  const desk = await operatorOf(db);
  const { F, one, two, first } = await twoChildren(db, { approveFor: 'both' });
  const B = await directFamily(db, null, { bystander: false });
  const started = await startStep(first);
  const v2 = await addVersion(db, 2);
  const replies = [
    await desk.get('/api/operator/library'), await desk.get(`/api/operator/library/${P}/1`), await desk.get(`/api/operator/library/${P}/2`),
    await desk.post(`/api/operator/library/${P}/2/release`, { sha256: v2.sha256 }), await withdraw(desk), await desk.get('/api/operator/library'),
  ];
  for (const res of replies) assert.equal(res.status, 200);
  const told = JSON.stringify(replies.map((r) => r.json));
  const device = rows(db, 'SELECT id FROM device WHERE family_id = ?', F.familyId)[0].id;
  for (const secret of [F.familyId, B.familyId, one, two, B.children[0], started.json.session.id, device, 'First child', 'Second child', 'approvals', 'families', 'children']) {
    assert.equal(told.includes(secret), false, `"${secret}" appeared in a reply to the operator`);
  }
  assert.equal(JSON.stringify(rows(db, 'SELECT * FROM library_event')).includes(F.familyId), false, "the operator's record names no family");
  // The one number the operator has about families is the count accepted in F1.
  assert.equal((await desk.get('/api/operator/overview')).json.families, 2);
}));

// ---- L16 -------------------------------------------------------------------------------------------
test('L16: lessons from before the library keep working, per child; a child added later starts empty and can be given one', () => world(async (db) => {
  const desk = await operatorOf(db);
  const pack = JSON.parse(TEXT);
  const { F, one, two, first } = await twoChildren(db);
  // The family approved version 1 before the library (the same text the library holds as a draft),
  // a version 5 of its own, and retired a version 6. Only the first child existed then.
  ownCopy(db, F.familyId, pack, { childIds: [one], text: TEXT });
  const five = ownCopy(db, F.familyId, { ...pack, version: 5, title: 'Version five, our own' }, { childIds: [one] });
  const six = ownCopy(db, F.familyId, { ...pack, version: 6, title: 'Version six, retired' });
  db.sqlite.prepare("UPDATE pack_version SET state = 'retired', retired_at = 2 WHERE family_id = ? AND version = 6").run(F.familyId);
  const other = await directFamily(db, null, { bystander: false, approve: false });

  assert.equal((await startStep(first)).json.session.packVersion, 5, 'the newest of its own lessons');
  // A draft in the library is nobody's to approve, and the refusal names it.
  const draft = await approve(other.parent, [item(other.children)]);
  assert.deepEqual([reply(draft), draft.json.item], [[409, 'not_available'], { packId: PACK, version: 1 }]);
  // The child who has none starts empty, and every lesson the family holds offers an Approve control for them.
  const second = await F.ownComputer(two);
  assert.deepEqual((await second.get('/api/student/today')).json.lessons, []);
  const held = (await F.parent.get('/api/parent/packs')).json.packs;
  assert.deepEqual(held.map((p) => [p.version, p.state, p.source, p.children.map((k) => k.state).join()]), [[6, 'retired', 'own', 'none,none'], [5, 'approved', 'own', 'approved,none'], [1, 'approved', 'own', 'approved,none']]);
  assert.equal((await F.parent.get(`/api/parent/packs/${P}/5`)).json.preview.learn.items.length > 0, true, 'an own copy can be previewed');

  // (a) The library holds no version 5 at all; (b) it holds version 1 only as a draft.
  assert.equal((await approve(F.parent, [item([two], 5, five.sha256)])).status, 200);
  assert.equal((await approve(F.parent, [item([two], 1, SHA)])).status, 200);
  assert.deepEqual(rows(db, 'SELECT version, state FROM child_lesson WHERE child_id = ? ORDER BY version', two), [{ version: 1, state: 'approved' }, { version: 5, state: 'approved' }]);
  assert.equal((await startStep(second)).json.session.packVersion, 5);
  assert.equal(count(db, 'SELECT COUNT(*) AS n FROM child_lesson WHERE family_id = ?', other.familyId), 0, 'only that child gained anything');
  assert.deepEqual(rows(db, 'SELECT content IS NULL AS pointer FROM pack_version WHERE family_id = ? AND version IN (1, 5)', F.familyId), [{ pointer: 0 }, { pointer: 0 }], 'the family rows are still own copies');
  // A wrong hash for an own copy, and the retired version, are refused.
  assert.deepEqual(reply(await approve(F.parent, [item([two], 5, 'e'.repeat(64))])), [409, 'changed_since_preview']);
  assert.deepEqual(reply(await approve(F.parent, [item([two], 6, six.sha256)])), [409, 'retired']);
  // Stop and bring back work for own copies, per child.
  assert.equal((await stopLesson(F.parent, two, 5)).json.state, 'stopped');
  assert.equal((await bringBack(F.parent, two, 5)).json.state, 'approved');

  // The library's version 1 is released with the SAME hash: not offered to this family as new.
  assert.equal((await desk.post(`/api/operator/library/${P}/1/release`, { sha256: SHA })).status, 200);
  assert.deepEqual((await F.parent.get('/api/parent/library')).json.packs, []);
  assert.deepEqual((await other.parent.get('/api/parent/library')).json.packs.map((p) => [p.version, p.differentInFamily]), [[1, false]]);
  // (c) A version 5 is released with a DIFFERENT hash: shown to this family as not approvable; others can approve it.
  const libraryFive = await addVersion(db, 5, { release: desk });
  assert.deepEqual((await F.parent.get('/api/parent/library')).json.packs.map((p) => [p.version, p.differentInFamily]), [[5, true]]);
  assert.deepEqual(reply(await approve(F.parent, [item([one], 5, libraryFive.sha256)])), [409, 'different_lesson_in_family']);
  assert.equal((await approve(other.parent, [item(other.children, 5, libraryFive.sha256)])).status, 200);
  // The family's own version 5 is untouched by that, and can still be given to its children.
  assert.equal((await stopLesson(F.parent, one, 5)).status, 200);
  assert.equal((await approve(F.parent, [item([one], 5, five.sha256)])).status, 200);
  assert.equal((await startStep(other.student)).json.session.title, libraryFive.title);
  assert.equal((await lessonOf(first)).title, 'Version five, our own');
}, { library: 'drafts' }));

// ---- L19 -------------------------------------------------------------------------------------------
test('L19: with 200 released versions and 20 families of three children, the lists answer within a second and carry no lesson text', () => world(async (db) => {
  const desk = await operatorOf(db);
  const insert = db.sqlite.prepare("INSERT INTO library_pack (pack_id, version, standard, title, state, content, sha256, imported_at, released_at) VALUES (?, ?, ?, ?, 'released', ?, ?, 1, 1)");
  for (let v = 2; v <= 200; v += 1) {
    const text = TEXT.replace('"version": 1', `"version": ${v}`);
    insert.run(PACK, v, PACK, `Version ${v}`, text, createHash('sha256').update(text).digest('hex'));
  }
  let watched;
  for (let i = 0; i < 20; i += 1) {
    const f = await directFamily(db, null, { children: ['One', 'Two', 'Three'], bystander: false });
    watched ??= f;
  }
  const timed = async (who, path) => {
    const began = performance.now();
    const res = await who.get(path);
    const ms = performance.now() - began;
    assert.equal(res.status, 200, path);
    assert.ok(ms < 1000, `${path} took ${Math.round(ms)} ms`);
    assert.equal(JSON.stringify(res.json).includes('"stages"') || JSON.stringify(res.json).includes('expanded form'), false, `${path} carries lesson text`);
    return res.json;
  };
  assert.equal((await timed(watched.parent, '/api/parent/library')).packs.length, 199);
  assert.equal((await timed(desk, '/api/operator/library')).packs.length, 200);
  assert.equal((await timed(watched.parent, '/api/parent/packs')).packs.length, 1);
  assert.equal((await timed(watched.student, '/api/student/today')).lessons.length, 1);
}));
