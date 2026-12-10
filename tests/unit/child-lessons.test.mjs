// Lesson format part L3a (docs/LESSON_FORMAT_L3.md, checks W1 to W6): a parent gives a released
// lesson version to a child, stops it and brings it back; the child opens its worksheet and is sent
// nothing of the key. Every lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, rmSync } from 'node:fs';
import { memoryDatabase } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { LESSON, L, noGame, versioned, lessonRoot, importLessons, operatorOf, rows, release, withdraw, reply, releasedLesson } from '../helpers/lesson-library.mjs';
import { checkedLessonFolders } from '../../tools/lib/lesson-folders.mjs';
import { itemsOf } from '../../tools/lesson/draws.mjs';
import { TEACHING_SECTIONS, QUESTION_SECTIONS } from '../../tools/lesson/rules-shape.mjs';
import { validateConfig } from '../../api/src/config.js';
import { worksheetForChild } from '../../api/src/worksheet-view.js';
import { scoped, shared, LEARNING_TABLES } from '../../api/src/scope.js';

const STRICT = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed' });
const given = (db) => rows(db, 'SELECT child_id, version, state FROM child_library_lesson ORDER BY child_id, version');
const record = (db, familyId) => rows(db, "SELECT event, detail FROM audit_event WHERE family_id = ? AND event LIKE 'child_lesson_%' ORDER BY id", familyId).map((e) => e.event);
const give = (parent, sha256, childIds, version = 1) => parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version, sha256, childIds });
const stop = (parent, childId, version = 1) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/${version}/stop`, {});
const back = (parent, childId, version = 1) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/${version}/bring-back`, {});
const listed = async (child) => (await child.get('/api/student/worksheets')).json.worksheets.map((w) => w.version);

/** A family with two children, an operator, and the TEST lesson released. */
async function setting() {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const folder = await releasedLesson(db, desk, 1);
  return { db, desk, family, parent: family.parent, ada, ben, folder };
}

test('W1: a parent gives a released version to chosen children of their own family', async () => {
  const { db, parent, family, ada, ben, folder } = await setting();
  assert.deepEqual((await give(parent, folder.identity, [ada])).json, { ok: true, given: 1 });
  assert.deepEqual(given(db), [{ child_id: ada, version: 1, state: 'approved' }]);
  const mine = (await parent.get('/api/parent/child-lessons')).json.lessons;
  assert.deepEqual(mine.map((l) => [l.childId, l.lessonId, l.version, l.sha256, l.state, l.withdrawn]), [[ada, LESSON, 1, folder.identity, 'approved', false]]);
  assert.deepEqual(await listed(await family.studentFor(ada)), [1]);
  assert.deepEqual(await listed(await family.studentFor(ben)), [], 'the other child was not given it');
});

test('W1: what cannot be given is refused, and nothing is written', async () => {
  const { db, desk, parent, ada, folder } = await setting();
  const other = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  const theirs = other.children[0];
  await importLessons(db, [(f) => { noGame(f); f.lesson.version = 2; f.key.version = 2; }]);
  const draft = rows(db, 'SELECT sha256 FROM library_lesson WHERE version = 2')[0].sha256;
  const gone = await releasedLesson(db, desk, 3);
  await withdraw(desk, 3);

  assert.deepEqual(reply(await give(parent, folder.identity, [theirs])), [404, 'not_found'], "another family's child");
  assert.deepEqual(reply(await give(parent, folder.identity, [ada, theirs])), [404, 'not_found'], 'one own child and one of another family');
  assert.deepEqual(reply(await give(parent, folder.identity, ['no-such-child-0001'])), [404, 'not_found']);
  assert.deepEqual(reply(await give(parent, 'f'.repeat(64), [ada])), [409, 'changed_since_preview'], 'another identity');
  assert.deepEqual(reply(await give(parent, draft, [ada], 2)), [409, 'not_available'], 'a draft');
  assert.deepEqual(reply(await give(parent, gone.identity, [ada], 3)), [409, 'not_available'], 'a withdrawn version');
  assert.deepEqual(reply(await give(parent, folder.identity, [ada], 9)), [409, 'not_available'], 'a version that does not exist');
  for (const body of [{}, { lessonId: LESSON, version: 1, sha256: folder.identity, childIds: [] }, { lessonId: LESSON, version: 1, sha256: 'x', childIds: [ada] }, { lessonId: LESSON, version: 1, sha256: folder.identity, childIds: [ada, ada] }, { lessonId: LESSON, version: '1', sha256: folder.identity, childIds: [ada] }]) {
    assert.deepEqual(reply(await parent.post('/api/parent/child-lessons/give', body)), [400, 'invalid_request'], JSON.stringify(body).slice(0, 60));
  }
  parent.env.config = STRICT;
  assert.deepEqual(reply(await give(parent, folder.identity, [ada])), [409, 'not_available'], 'a test lesson where test lessons are not allowed');
  assert.deepEqual(given(db), []);
  assert.deepEqual(record(db, parent.familyId), []);
});

test('W2: giving, stopping and bringing back twice change nothing the second time and record each real change once', async () => {
  const { db, parent, family, ada, ben, folder } = await setting();
  assert.equal((await give(parent, folder.identity, [ada, ben])).json.given, 2);
  assert.equal((await give(parent, folder.identity, [ada, ben])).json.given, 0, 'both already have it');
  assert.deepEqual((await stop(parent, ada)).json, { ok: true, state: 'stopped', changed: true });
  assert.deepEqual((await stop(parent, ada)).json, { ok: true, state: 'stopped', changed: false });
  assert.deepEqual(await listed(await family.studentFor(ada)), [], 'a stopped lesson is not listed');
  assert.deepEqual(await listed(await family.studentFor(ben)), [1], 'the other child keeps it');
  assert.deepEqual((await back(parent, ada)).json, { ok: true, state: 'approved', changed: true });
  assert.deepEqual((await back(parent, ada)).json, { ok: true, state: 'approved', changed: false });
  assert.deepEqual((await stop(parent, ada)).json.changed, true);
  assert.equal((await give(parent, folder.identity, [ada, ben])).json.given, 1, 'giving again brings a stopped lesson back');
  assert.deepEqual(record(db, parent.familyId), ['child_lesson_given', 'child_lesson_given', 'child_lesson_stopped', 'child_lesson_brought_back', 'child_lesson_stopped', 'child_lesson_given']);
  const detail = rows(db, "SELECT detail FROM audit_event WHERE event = 'child_lesson_stopped' LIMIT 1")[0].detail;
  assert.equal(detail, `${LESSON} v1 ${folder.identity.slice(0, 12)} for ${ada}`);
});

test('W2: stop and bring back are for a child of this family and a lesson that child has', async () => {
  const { db, parent, ada, ben, folder } = await setting();
  const other = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  await give(parent, folder.identity, [ada]);
  for (const act of [stop, back]) {
    assert.deepEqual(reply(await act(other.parent, ada)), [404, 'not_found'], "another family's parent");
    assert.deepEqual(reply(await act(parent, ben)), [404, 'not_found'], 'a child who was not given it');
    assert.deepEqual(reply(await act(parent, ada, 7)), [404, 'not_found'], 'a version the child does not have');
    assert.deepEqual(reply(await act(parent, ada, 'x')), [404, 'not_found']);
  }
  assert.deepEqual(given(db), [{ child_id: ada, version: 1, state: 'approved' }]);
});

test('W1, W4: a withdrawn version is not opened, cannot be brought back, and is shown to the parent as withdrawn', async () => {
  const { db, desk, parent, family, ada, ben, folder } = await setting();
  await give(parent, folder.identity, [ada, ben]);
  await stop(parent, ben);
  const child = await family.studentFor(ada);
  assert.equal((await child.get(`/api/student/worksheets/${L}/1`)).status, 200);
  assert.deepEqual(reply(await withdraw(desk)), [200, null]);
  assert.deepEqual(await listed(child), []);
  assert.deepEqual(reply(await child.get(`/api/student/worksheets/${L}/1`)), [404, 'not_found']);
  assert.deepEqual(reply(await back(parent, ben)), [409, 'not_available'], 'a stopped child');
  assert.deepEqual(reply(await back(parent, ada)), [409, 'not_available'], 'even a child for whom it is still approved');
  assert.deepEqual(reply(await give(parent, folder.identity, [ben])), [409, 'not_available']);
  const shown = new Map((await parent.get('/api/parent/child-lessons')).json.lessons.map((l) => [l.childId, [l.state, l.withdrawn]]));
  assert.deepEqual([shown.get(ada), shown.get(ben)], [['approved', true], ['stopped', true]]);
  assert.deepEqual(given(db).map((r) => r.state).sort(), ['approved', 'stopped'], 'the rows themselves are as they were');
});

test('W3: the database itself refuses what the routes refuse', async () => {
  const { db, desk, parent, family, ada, ben, folder } = await setting();
  await importLessons(db, [(f) => { noGame(f); f.lesson.version = 2; f.key.version = 2; }]);
  const draft = rows(db, 'SELECT sha256 FROM library_lesson WHERE version = 2')[0].sha256;
  const insert = (childId, version, sha256, familyId = family.familyId) => db.sqlite.prepare(
    "INSERT INTO child_library_lesson (family_id, child_id, lesson_id, version, sha256, state, approved_at, changed_at, change_id) VALUES (?, ?, ?, ?, ?, 'approved', 1, 1, 'test')").run(familyId, childId, LESSON, version, sha256);
  assert.throws(() => insert(ada, 2, draft), /only a released lesson version/, 'a draft');
  assert.throws(() => insert(ada, 1, 'f'.repeat(64)), /only a released lesson version/, 'another identity');
  assert.throws(() => insert(ada, 1, folder.identity, 'no-such-family'), /FOREIGN KEY/, 'a child of another family');
  await give(parent, folder.identity, [ada, ben]);
  const update = (set) => db.sqlite.prepare(`UPDATE child_library_lesson SET ${set} WHERE child_id = ?`).run(ada);
  for (const set of ["child_id = 'someone-else-0001'", "family_id = 'x'", "lesson_id = 'grade-2/math/other'", 'version = 2', `sha256 = '${'f'.repeat(64)}'`, 'approved_at = 99']) assert.throws(() => update(set), /cannot change owner, version or identity|FOREIGN KEY/, set);
  assert.throws(() => db.sqlite.prepare('DELETE FROM child_library_lesson').run(), /never deleted/);
  assert.throws(() => db.sqlite.prepare("UPDATE child_library_lesson SET state = 'gone'").run(), /CHECK/);
  await stop(parent, ada);
  await withdraw(desk);
  assert.throws(() => update("state = 'approved'"), /no longer released cannot be brought back/);
});

test('W4: a child opens only their own given lessons; everything else answers the same', async () => {
  const { db, desk, parent, family, ada, ben, folder } = await setting();
  const other = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  await importLessons(db, [(f) => { noGame(f); f.lesson.version = 2; f.key.version = 2; }]);
  await give(parent, folder.identity, [ada]);
  // One child is signed in on a computer at a time, so the sibling has a computer of their own.
  const [a, b, c] = [await family.studentFor(ada), await family.ownComputer(ben), await other.studentFor(other.children[0])];
  const opened = await a.get(`/api/student/worksheets/${L}/1`);
  assert.deepEqual([opened.status, opened.json.lessonId, opened.json.version, opened.json.canAnswer], [200, LESSON, 1, false]);
  for (const [who, child] of [['a sibling', b], ["another family's child", c]]) {
    assert.deepEqual(await listed(child), [], who);
    assert.deepEqual(reply(await child.get(`/api/student/worksheets/${L}/1`)), [404, 'not_found'], who);
  }
  for (const version of [2, 9, 'x', 0]) assert.deepEqual(reply(await a.get(`/api/student/worksheets/${L}/${version}`)), [404, 'not_found'], `version ${version}`);
  assert.deepEqual(reply(await a.get('/api/student/worksheets/grade-2%2Fmath%2Fother/1')), [404, 'not_found']);
  await stop(parent, ada);
  assert.deepEqual(reply(await a.get(`/api/student/worksheets/${L}/1`)), [404, 'not_found'], 'stopped');
  await back(parent, ada);
  a.env.config = STRICT;
  assert.deepEqual(reply(await a.get(`/api/student/worksheets/${L}/1`)), [404, 'not_found'], 'a test lesson where test lessons are not allowed');
  assert.deepEqual(await listed(a), []);
  assert.equal(desk.env.config, undefined);
});

/** The lesson and key of the one TEST folder under a fresh root, as the checker read them. */
function testFiles(change = versioned(1)) {
  const root = lessonRoot(change);
  try {
    const dir = path.join(root, 'a', 'v1');
    assert.deepEqual(checkedLessonFolders(root)[0].problems, []);
    return { lesson: JSON.parse(readFileSync(path.join(dir, 'lesson.json'), 'utf8')), key: JSON.parse(readFileSync(path.join(dir, 'key.json'), 'utf8')) };
  } finally { rmSync(root, { recursive: true, force: true }); }
}
/** The checker's reading of a question, in the shape a child is sent: `id` for its identity, and not which family it came from. */
function asSent(item) {
  const out = { id: item.identity, ...item };
  delete out.identity;
  delete out.family;
  return out;
}
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);

test('W5: a child is sent every teaching block and worksheet question in order, and nothing else', async () => {
  const { parent, family, ada, folder } = await setting();
  await give(parent, folder.identity, [ada]);
  const sent = (await (await family.studentFor(ada)).get(`/api/student/worksheets/${L}/1`)).json;
  const { lesson, key } = testFiles();
  const items = itemsOf(lesson);

  assert.deepEqual(Object.keys(sent).sort(), ['canAnswer', 'lessonId', 'teaching', 'title', 'version', 'worksheet']);
  assert.equal(sent.title, lesson.title);
  assert.deepEqual(Object.keys(sent.teaching), [...TEACHING_SECTIONS]);
  for (const section of TEACHING_SECTIONS) assert.deepEqual(sent.teaching[section], lesson.teaching[section], section);
  assert.deepEqual(Object.keys(sent.worksheet), QUESTION_SECTIONS.filter((s) => s in lesson.worksheet));
  for (const [section, questions] of Object.entries(sent.worksheet)) {
    assert.deepEqual(questions.map((q) => q.id), lesson.worksheet[section], `${section}: the lesson's order`);
    for (const q of questions) {
      assert.deepEqual(q, asSent(items.get(q.id)), `${q.id} is the checker's own reading of it`);
    }
  }

  const text = JSON.stringify(sent);
  const onWorksheet = new Set(Object.values(lesson.worksheet).flat());
  const hidden = [...items.values()].filter((item) => !onWorksheet.has(item.identity));
  assert.ok(hidden.length > 5, 'the TEST lesson has check questions that are not on the worksheet');
  for (const item of hidden) assert.ok(!text.includes(item.prompt), `a question only a check uses was sent: ${item.identity}`);
  const keyTexts = new Set(Object.values(key.entries).flatMap(textsOf).filter((t) => t.length >= 12));
  assert.ok(keyTexts.size >= 4, 'the key has explanations, guide lines and samples to look for');
  for (const t of keyTexts) assert.ok(!text.includes(t), `text of the key was sent: ${t}`);
  for (const word of ['"answer"', '"explanation"', '"guide"', '"sample"', '"pools"', '"checks"', '"stages"', '"print"', '"themeExempt"', '"standard"', '"families"', 'passPercent']) assert.ok(!text.includes(word), word);
});

test('W5: a row of a family on the worksheet is sent filled in, as the checker fills it', () => {
  const { lesson } = testFiles((f) => { noGame(f); f.lesson.worksheet.extension = ['g-fam/r1']; f.lesson.pools = Object.fromEntries(Object.entries(f.lesson.pools).map(([name, ids]) => [name, ids.filter((id) => id !== 'g-fam/r1')])); });
  const [sent] = worksheetForChild(lesson).worksheet.extension;
  assert.deepEqual(sent, asSent(itemsOf(lesson).get('g-fam/r1')));
  assert.ok(!/\{[a-z]/.test(JSON.stringify(sent)), 'no placeholder is left');
  assert.throws(() => worksheetForChild({ ...lesson, worksheet: { ...lesson.worksheet, guided: ['no-such/row'] } }), /does not hold/);
});

test('W6: the key file is never read for a child, and release still works beside the new table', async () => {
  const { db, parent, family, ada, folder } = await setting();
  await give(parent, folder.identity, [ada]);
  const child = await family.studentFor(ada);
  const asked = [];
  const real = db.prepare.bind(db);
  db.prepare = (sql) => { asked.push(sql); return real(sql); };
  try { assert.equal((await child.get(`/api/student/worksheets/${L}/1`)).status, 200); } finally { db.prepare = real; }
  const files = asked.filter((sql) => sql.includes('library_lesson_file'));
  assert.ok(files.every((sql) => sql.includes("f.path = 'lesson.json'")), 'only lesson.json is ever asked for');
  for (const route of ['/api/parent/child-lessons', '/api/parent/lesson-library']) assert.deepEqual(reply(await child.get(route)), [403, 'forbidden'], route);
  for (const route of ['/api/student/worksheets', `/api/student/worksheets/${L}/1`]) assert.deepEqual(reply(await parent.get(route)), [403, 'forbidden'], route);
  assert.deepEqual(reply(await release(await operatorOf(memoryDatabase()), folder.identity)), [404, 'not_found']);
});

test('W6: a child\'s lessons can only be reached by naming the family or the child', () => {
  const db = memoryDatabase();
  assert.ok(LEARNING_TABLES.includes('child_library_lesson'));
  assert.throws(() => scoped(db, { familyId: 'f' }).stmt('SELECT * FROM child_library_lesson'), /does not name its family/);
  assert.throws(() => scoped(db, { familyId: 'f', childId: 'c' }).stmt('SELECT * FROM child_library_lesson WHERE family_id = @family'), /does not name its child/);
  assert.throws(() => shared(db).stmt('SELECT * FROM child_library_lesson'), /must go through scoped/);
});

test('W1: a version withdrawn between the look and the write is not given, and the reply says so', async () => {
  const { db, parent, ada, folder } = await setting();
  const realBatch = db.batch.bind(db);
  // The withdrawal lands after the route has looked at the library and before its one write.
  db.batch = (statements) => {
    db.batch = realBatch;
    db.sqlite.prepare("UPDATE library_lesson SET state = 'withdrawn', withdrawn_at = 1, withdrawn_reason = 'TEST REASON' WHERE lesson_id = ?").run(LESSON);
    return realBatch(statements);
  };
  try { assert.deepEqual(reply(await give(parent, folder.identity, [ada])), [409, 'not_available']); } finally { db.batch = realBatch; }
  assert.deepEqual(given(db), []);
  assert.deepEqual(record(db, parent.familyId), []);
});
