// Lesson format part L4b (docs/LESSON_FORMAT_L4.md section 5, checks C1 to C6): the parent's
// curriculum view as the server sends it. Every lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { memoryDatabase, DirectBrowser } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { MARKING, versioned, importLessons, operatorOf, rows, reply } from '../helpers/lesson-library.mjs';
import { validateConfig } from '../../api/src/config.js';
import { inOrder } from '../../api/src/curriculum.js';

const VIEW = '/api/parent/curriculum';
const STRICT = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed' });
/** A TEST lesson named `name` at a place of its own in the curriculum. */
const placed = (name, { map = 1, position, version = 1, grade = 2, subject = 'math', more = () => {} }) => (f) => {
  versioned(version, `TEST LESSON ${name} v${version}`)(f);
  f.lesson.lessonId = `grade-${grade === 0 ? 'k' : grade}/${subject}/test-${name}`;
  Object.assign(f.lesson, { grade, subject });
  f.key.lessonId = f.lesson.lessonId;
  Object.assign(f.lesson, { map, position });
  more(f);
};
const idOf = (name) => `grade-2/math/test-${name}`;
const url = (name, version, action) => `/api/operator/lessons/${encodeURIComponent(idOf(name))}/${version}/${action}`;
const give = (parent, lesson, childIds) => parent.post('/api/parent/child-lessons/give', { lessonId: lesson.lessonId, version: lesson.version, sha256: lesson.sha256, childIds });
const sheet = (lesson) => `/api/student/worksheets/${encodeURIComponent(lesson.lessonId)}/${lesson.version}`;
const check = (child, lesson, questionId, answer) => child.post(`${sheet(lesson)}/tries`, { tryId: randomUUID(), questionId, answer, clientAt: 5 });
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);
/** How much is held of everything the view reads; a read must leave all of it as it was. */
const writes = (db) => rows(db, `SELECT (SELECT COUNT(*) FROM audit_event) AS family, (SELECT COUNT(*) FROM library_lesson_event) AS library, (SELECT COUNT(*) FROM child_library_lesson) AS given,
  (SELECT COUNT(*) FROM worksheet_try) AS tries, (SELECT COALESCE(SUM(revision), 0) FROM worksheet_draft) AS drafts, (SELECT COUNT(*) FROM library_lesson WHERE state = 'released') AS released`)[0];

/**
 * A family with two children and four TEST lessons imported out of order: "late" (map 2, place 1),
 * "third" (map 1, place 3), "first" (map 1, place 1) and "draft" (map 1, place 2, never released).
 */
async function setting({ release = ['late', 'third', 'first'], clock = null } = {}) {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, clock, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const { folders, problems } = await importLessons(db, [
    placed('late', { map: 2, position: 1 }), placed('third', { position: 3 }), placed('first', { position: 1, more: (f) => { f.lesson.prerequisites = []; } }), placed('draft', { position: 2 }),
  ]);
  assert.deepEqual(problems, []);
  const identity = Object.fromEntries(folders.map((folder) => [folder.lesson.lessonId, folder.identity]));
  for (const name of release) assert.deepEqual(reply(await desk.post(url(name, 1, 'release'), { sha256: identity[idOf(name)] })), [200, null], name);
  Object.assign(family.parent.env, MARKING);
  const view = async () => (await family.parent.get(VIEW)).json;
  const lesson = async (name) => (await view()).lessons.find((l) => l.lessonId === idOf(name));
  return { db, desk, family, parent: family.parent, ada, ben, view, lesson };
}

test('C1, C2: the released lessons, in the curriculum\'s order whatever order they arrived in; a draft is not there', async () => {
  const { db, parent, ada, ben } = await setting();
  const before = writes(db);
  const res = await parent.get(VIEW);
  assert.equal(res.status, 200);
  assert.deepEqual(res.json.lessons.map((l) => [l.lessonId, l.map, l.position]), [[idOf('first'), 1, 1], [idOf('third'), 1, 3], [idOf('late'), 2, 1]]);
  assert.deepEqual(res.json.children, [{ id: ada, displayName: 'Adabelle' }, { id: ben, displayName: 'Benedikt' }]);
  assert.equal(res.json.unavailable, 0);
  assert.ok(res.json.lessons.every((l) => l.withdrawn === false && l.children.length === 0), 'given to nobody yet');
  assert.deepEqual(writes(db), before, 'reading the view writes nothing');
});

test('C2: grade before subject before map before place, by number and not by spelling, whatever the titles and names say', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle'], approve: false, bystander: false });
  // Names and titles run against the places on purpose: "aaa" is last, map 10 comes after map 2, place 10 after place 2.
  const made = [
    ['aaa', { grade: 3, map: 1, position: 1 }], ['zzz', { grade: 2, map: 1, position: 1 }], ['mid', { grade: 2, map: 10, position: 1 }], ['low', { grade: 2, map: 2, position: 10 }],
    ['two', { grade: 2, map: 2, position: 2 }], ['bbb', { grade: 2, map: 2, position: 2 }], ['kin', { grade: 0, map: 3, position: 5 }],
  ];
  const { folders, problems } = await importLessons(db, made.map(([name, place]) => placed(name, place)));
  assert.deepEqual(problems, []);
  for (const folder of folders) assert.equal((await desk.post(`/api/operator/lessons/${encodeURIComponent(folder.lesson.lessonId)}/1/release`, { sha256: folder.identity })).status, 200, folder.lesson.lessonId);
  const seen = (await family.parent.get(VIEW)).json.lessons.map((l) => `${l.grade}/${l.map}/${l.position} ${l.lessonId.split('test-')[1]}`);
  assert.deepEqual(seen, ['0/3/5 kin', '2/1/1 zzz', '2/2/2 bbb', '2/2/2 two', '2/2/10 low', '2/10/1 mid', '3/1/1 aaa'], 'two lessons at one place stand in the order of their names');
});

test('C2: subjects stand in the order of their names within a grade', () => {
  const at = (subject, map) => ({ grade: 2, subject, map, position: 1, lessonId: `grade-2/${subject}/x`, version: 1 });
  const mixed = [at('science', 1), at('math', 2), at('ela', 9), at('math', 1)];
  assert.deepEqual(mixed.sort(inOrder).map((l) => `${l.subject} ${l.map}`), ['ela 9', 'math 1', 'math 2', 'science 1']);
});

test('C4: each version keeps its own child, state and work; a newer version takes nothing over', async () => {
  const clock = { t: Date.now() };
  const { db, desk, family, parent, ada, ben, view } = await setting({ release: ['first'], clock });
  const versions = async () => (await view()).lessons.map((l) => [l.version, l.withdrawn, l.children.map((k) => [k.childId === ada ? 'ada' : 'ben', k.state, k.tried]).sort()]);
  const v1 = (await view()).lessons[0];
  assert.equal((await give(parent, v1, [ada])).status, 200);
  const a = await family.studentFor(ada);
  Object.assign(a.env, MARKING);
  assert.equal((await check(a, v1, 'w-gp1', { number: 26 })).status, 200);

  const { folders, problems } = await importLessons(db, [placed('first', { position: 1, version: 2 })]);
  assert.deepEqual(problems, []);
  assert.deepEqual(reply(await desk.post(url('first', 2, 'release'), { sha256: folders[0].identity })), [200, null]);
  assert.deepEqual(await versions(), [[2, false, []], [1, false, [['ada', 'approved', 1]]]], 'releasing version 2 gives it to nobody');
  const v2 = (await view()).lessons[0];
  assert.deepEqual([v2.version, v2.sha256 === folders[0].identity, v2.sha256 !== v1.sha256], [2, true, true], 'each row carries its own identity');

  // Adabelle is given version 2 as well: her try on version 1 is not counted there.
  assert.equal((await give(parent, v2, [ada, ben])).status, 200);
  assert.equal((await parent.post(`/api/parent/children/${ada}/child-lessons/${encodeURIComponent(v1.lessonId)}/1/stop`, {})).status, 200);
  assert.deepEqual(await versions(), [[2, false, [['ada', 'approved', 0], ['ben', 'approved', 0]]], [1, false, [['ada', 'stopped', 1]]]], 'work on version 1 is not counted under version 2');
  assert.equal((await desk.post(url('first', 1, 'withdraw'), { reason: 'TEST REASON: a mistake' })).status, 200);
  assert.deepEqual(await versions(), [[2, false, [['ada', 'approved', 0], ['ben', 'approved', 0]]], [1, true, [['ada', 'stopped', 1]]]], 'withdrawn, version 1 stays for the child who had it, as it was');
});

test('C1: a family with no children is shown the lessons, with nobody under them', async () => {
  const { db } = await setting();
  const others = await directFamily(db, null, { children: ['Cornelius'], approve: false, bystander: false });
  db.sqlite.exec('PRAGMA foreign_keys = OFF');
  for (const table of ['picture_login', 'child']) { try { db.sqlite.prepare(`DELETE FROM ${table} WHERE ${table === 'child' ? 'id' : 'child_id'} = ?`).run(others.children[0]); } catch { /* no such table on this schema */ } }
  const seen = (await others.parent.get(VIEW)).json;
  assert.deepEqual([seen.children, seen.lessons.length, seen.lessons.every((l) => l.children.length === 0)], [[], 3, true]);
});

test('C3: a lesson\'s place, its question count and what it builds on are those of its stored file', async () => {
  const { lesson } = await setting();
  const third = await lesson('third');
  assert.deepEqual([third.grade, third.subject, third.map, third.position, third.version, third.standard], [2, 'math', 1, 3, 1, 'math/MA.2.NSO.1.4']);
  assert.equal(third.questions, 9, 'the TEST worksheet has nine questions');
  assert.deepEqual(third.prerequisites, ['math/MA.2.NSO.1.3']);
  assert.deepEqual((await lesson('first')).prerequisites, []);
  assert.match(third.sha256, /^[0-9a-f]{64}$/);
});

test('C4: a child\'s state, how many questions they have tried and when they last worked are their own', async () => {
  // The family's own clock, so that the draft below is saved at a later time than the tries.
  const clock = { t: Date.now() };
  const { db, family, parent, ada, ben, lesson } = await setting({ clock });
  const third = await lesson('third');
  assert.equal((await give(parent, third, [ada, ben])).status, 200);
  assert.equal((await give(parent, await lesson('first'), [ada, ben])).status, 200);
  const a = await family.studentFor(ada);
  Object.assign(a.env, MARKING);
  const fresh = (await lesson('third')).children.find((k) => k.childId === ada);
  assert.deepEqual([fresh.state, fresh.tried, fresh.lastWorkedAt], ['approved', 0, null]);
  assert.equal(typeof fresh.givenAt, 'number');

  // Two tries on one question and one on another: two questions tried.
  assert.equal((await check(a, third, 'w-gp1', { number: 27 })).status, 200);
  assert.equal((await check(a, third, 'w-gp1', { number: 26 })).status, 200);
  assert.equal((await check(a, third, 'w-ip4', { number: 37 })).status, 200);
  const lastTry = rows(db, 'SELECT MAX(received_at) AS at FROM worksheet_try')[0].at;
  let now = (await lesson('third')).children;
  assert.deepEqual(now.map((k) => [k.childId, k.tried]).sort(), [[ada, 2], [ben, 0]].sort(), 'only her own tries are counted, each question once');
  assert.equal(now.find((k) => k.childId === ada).lastWorkedAt, lastTry);
  assert.equal(now.find((k) => k.childId === ben).lastWorkedAt, null);

  // A saved draft moves the time and not the count.
  clock.t += 60000;
  assert.equal((await a.post(`${sheet(third)}/drafts`, { questionId: 'w-ip1', value: { option: 'o1' }, base: 0 })).status, 200);
  const savedAt = rows(db, 'SELECT MAX(saved_at) AS at FROM worksheet_draft')[0].at;
  now = (await lesson('third')).children;
  assert.equal(savedAt, lastTry + 60000);
  assert.deepEqual([now.find((k) => k.childId === ada).tried, now.find((k) => k.childId === ada).lastWorkedAt], [2, savedAt]);

  // Work on one lesson says nothing about another, and a stopped lesson says so.
  assert.deepEqual((await lesson('first')).children.map((k) => [k.childId, k.state, k.tried, k.lastWorkedAt]).sort(), [[ada, 'approved', 0, null], [ben, 'approved', 0, null]].sort());
  assert.equal((await parent.post(`/api/parent/children/${ada}/child-lessons/${encodeURIComponent(third.lessonId)}/1/stop`, {})).status, 200);
  assert.deepEqual((await lesson('third')).children.find((k) => k.childId === ada).state, 'stopped');
  assert.equal((await lesson('third')).children.find((k) => k.childId === ada).tried, 2, 'the work is still counted');
});

test('C1: a withdrawn version is listed only for a family one of whose children was given it', async () => {
  const { db, desk, parent, ada, lesson, view } = await setting();
  assert.equal((await give(parent, await lesson('third'), [ada])).status, 200);
  for (const name of ['third', 'late']) assert.equal((await desk.post(url(name, 1, 'withdraw'), { reason: 'TEST REASON: a mistake' })).status, 200);
  const seen = await view();
  assert.deepEqual(seen.lessons.map((l) => [l.lessonId, l.withdrawn]), [[idOf('first'), false], [idOf('third'), true]], 'the one nobody was given is gone');
  assert.deepEqual(seen.lessons[1].children.map((k) => [k.childId, k.state]), [[ada, 'approved']]);

  const others = await directFamily(db, null, { children: ['Cornelius'], approve: false, bystander: false });
  assert.deepEqual((await others.parent.get(VIEW)).json.lessons.map((l) => l.lessonId), [idOf('first')], 'another family is shown no withdrawn lesson');
});

test('C1: two released versions of one lesson are both listed, the newer first', async () => {
  const { db, desk, view } = await setting({ release: ['first'] });
  const { folders, problems } = await importLessons(db, [placed('first', { position: 1, version: 2 })]);
  assert.deepEqual(problems, []);
  assert.deepEqual(reply(await desk.post(url('first', 2, 'release'), { sha256: folders[0].identity })), [200, null]);
  assert.deepEqual((await view()).lessons.map((l) => [l.lessonId, l.version]), [[idOf('first'), 2], [idOf('first'), 1]]);
});

test('C2: a version stands at the place its own file gives it, wherever another version of the lesson stands', async () => {
  const { db, desk, view } = await setting();
  // Version 2 of "first" moves to map 2, place 2.
  const { folders, problems } = await importLessons(db, [placed('first', { map: 2, position: 2, version: 2 })]);
  assert.deepEqual(problems, []);
  assert.deepEqual(reply(await desk.post(url('first', 2, 'release'), { sha256: folders[0].identity })), [200, null]);
  assert.deepEqual((await view()).lessons.map((l) => [l.lessonId, l.version, l.map, l.position]),
    [[idOf('first'), 1, 1, 1], [idOf('third'), 1, 1, 3], [idOf('late'), 1, 2, 1], [idOf('first'), 2, 2, 2]]);
});

test('C4: clearing the answers moves the time the child last worked and never the count', async () => {
  const clock = { t: Date.now() };
  const { db, family, parent, ada, lesson } = await setting({ clock });
  const third = await lesson('third');
  assert.equal((await give(parent, third, [ada])).status, 200);
  const a = await family.studentFor(ada);
  Object.assign(a.env, MARKING);
  assert.equal((await check(a, third, 'w-gp1', { number: 26 })).status, 200);
  clock.t += 120000;
  assert.equal((await a.post(`${sheet(third)}/clear`, {})).status, 200);
  const row = (await lesson('third')).children[0];
  assert.deepEqual([row.tried, row.lastWorkedAt], [1, rows(db, 'SELECT MAX(received_at) AS at FROM worksheet_try')[0].at + 120000], 'the server\'s time of the clearing; the try is still counted');
});

test('C5: another family\'s children and work are never in the view; a child and a visitor are refused', async () => {
  const { db, desk, family, parent, ada, lesson } = await setting();
  const third = await lesson('third');
  assert.equal((await give(parent, third, [ada])).status, 200);
  const a = await family.studentFor(ada);
  Object.assign(a.env, MARKING);
  assert.equal((await check(a, third, 'w-gp1', { number: 26 })).status, 200);

  // The other family has a child of the same name, who also has the lesson and has done nothing.
  const others = await directFamily(db, null, { children: ['Adabelle', 'Cornelius'], approve: false, bystander: false });
  assert.equal((await give(others.parent, third, [others.children[0]])).status, 200);
  const theirs = (await others.parent.get(VIEW)).json;
  assert.deepEqual(theirs.children.map((k) => k.displayName), ['Adabelle', 'Cornelius']);
  assert.deepEqual(theirs.lessons.map((l) => l.children.map((k) => [k.childId, k.tried, k.lastWorkedAt])), [[], [[others.children[0], 0, null]], []], 'their own child of that name, with none of the other child\'s work');
  assert.ok(!JSON.stringify(theirs).includes(ada));
  assert.deepEqual((await lesson('third')).children.map((k) => [k.childId, k.tried]), [[ada, 1]], 'and the first family sees only its own');

  assert.equal((await a.get(VIEW)).status, 403, 'a child');
  assert.equal((await desk.get(VIEW)).status, 401, 'the operator, who is not signed in as any family');
  assert.equal((await new DirectBrowser(db).get(VIEW)).status, 401, 'a visitor');
});

test('C6: nothing of a lesson\'s questions, answers or key is in the view', async () => {
  const { view } = await setting();
  const words = textsOf(await view()).join('\n');
  for (const secret of ['TEST CHOICE', 'TEST EXPLANATION', 'TEST GUIDE', 'TEST GOAL', 'TEST WORKED STEP', 'three hundred']) assert.ok(!words.includes(secret), secret);
  assert.deepEqual(Object.keys((await view()).lessons[0]).sort(), ['children', 'grade', 'lessonId', 'map', 'position', 'prerequisites', 'questions', 'sha256', 'standard', 'subject', 'title', 'version', 'withdrawn'].sort());
});

test('C1: a test lesson is listed only where the server allows test lessons', async () => {
  const { db, family, parent } = await setting();
  assert.equal((await parent.get(VIEW)).json.lessons.length, 3);
  const strict = new DirectBrowser(db);
  strict.cookies = family.parent.cookies;
  strict.env.config = STRICT;
  assert.deepEqual((await strict.get(VIEW)).json.lessons, []);
});

/** A released lesson's stored files cannot be changed or removed; these tests take those two rules away to stand in for a damaged store. */
function damageable(db) {
  db.sqlite.exec('DROP TRIGGER library_lesson_file_update_draft_only');
  db.sqlite.exec('DROP TRIGGER library_lesson_file_delete_draft_only');
}
const toBase64 = (text) => Buffer.from(text, 'utf8').toString('base64');
const BROKEN = {
  'is gone': null,
  'is not JSON': toBase64('{ "format": 1, '),
  'is JSON but not a lesson': toBase64('[1, 2, 3]'),
  'has a place that is not a number': (lesson) => toBase64(JSON.stringify({ ...lesson, position: 'four' })),
  'has a worksheet that is not sections of questions': (lesson) => toBase64(JSON.stringify({ ...lesson, worksheet: { guided: 'w-gp1' } })),
  'has prerequisites that are not a list': (lesson) => toBase64(JSON.stringify({ ...lesson, prerequisites: 'math/MA.2.NSO.1.3' })),
};
for (const [what, made] of Object.entries(BROKEN)) {
  test(`C13: a lesson whose stored lesson.json ${what} is left out and counted, and the rest are still listed`, async () => {
    const { db, desk, view } = await setting();
    // A lesson of this case's own (its title makes its identity), so that no earlier look at it is remembered.
    const { folders, problems } = await importLessons(db, [placed('gone', { map: 3, position: 1, more: (f) => { f.lesson.title = `TEST LESSON whose file ${what}`; } })]);
    assert.deepEqual(problems, []);
    assert.deepEqual(reply(await desk.post(url('gone', 1, 'release'), { sha256: folders[0].identity })), [200, null]);
    damageable(db);
    const where = "WHERE lesson_id = ? AND path = 'lesson.json'";
    if (made === null) assert.equal(db.sqlite.prepare(`DELETE FROM library_lesson_file ${where}`).run(idOf('gone')).changes, 1);
    else {
      const stored = JSON.parse(Buffer.from(rows(db, `SELECT content FROM library_lesson_file ${where}`, idOf('gone'))[0].content, 'base64').toString('utf8'));
      assert.equal(db.sqlite.prepare(`UPDATE library_lesson_file SET content = ? ${where}`).run(typeof made === 'string' ? made : made(stored), idOf('gone')).changes, 1);
    }
    const seen = await view();
    assert.deepEqual([seen.lessons.map((l) => l.lessonId), seen.unavailable], [[idOf('first'), idOf('third'), idOf('late')], 1]);
  });
}

test('C13: a lesson that cannot be read is counted only for a parent who would have been shown it', async () => {
  const { db, desk, view } = await setting();
  const { folders, problems } = await importLessons(db, [placed('gone', { map: 3, position: 1, more: (f) => { f.lesson.title = 'TEST LESSON withdrawn and unreadable'; } })]);
  assert.deepEqual(problems, []);
  assert.deepEqual(reply(await desk.post(url('gone', 1, 'release'), { sha256: folders[0].identity })), [200, null]);
  assert.equal((await desk.post(url('gone', 1, 'withdraw'), { reason: 'TEST REASON: a mistake' })).status, 200);
  damageable(db);
  assert.equal(db.sqlite.prepare("DELETE FROM library_lesson_file WHERE lesson_id = ? AND path = 'lesson.json'").run(idOf('gone')).changes, 1);
  assert.equal((await view()).unavailable, 0, 'a withdrawn version nobody in the family was given is not theirs to know about');
});
