// Lesson format part L4a (docs/LESSON_FORMAT_L4.md, checks P1 to P5): who is sent which print
// page. Every lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { memoryDatabase, DirectBrowser, config } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { LESSON, L, noGame, versioned, importLessons, operatorOf, rows, release, withdraw, reply, releasedLesson } from '../helpers/lesson-library.mjs';
import { baseLesson, writeLesson } from '../helpers/lesson-fixture.mjs';
import { checkedLessonFolders } from '../../tools/lib/lesson-folders.mjs';
import { importLessonDrafts } from '../../api/src/lessons.js';

const PARENT = (version = 1) => `/api/parent/lesson-library/${L}/${version}/print`;
const CHILD = (version = 1) => `/api/student/worksheets/${L}/${version}/print`;
const DESK = (version = 1) => `/api/operator/lessons/${L}/${version}/print`;
const give = (parent, sha256, childIds, version = 1) => parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version, sha256, childIds });
const act = (parent, childId, action) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/1/${action}`, {});
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);
const stored = (folder, rel) => Buffer.from(folder.files.find((file) => file.path === rel).bytes).toString('utf8');
const writes = (db) => rows(db, 'SELECT (SELECT COUNT(*) FROM audit_event) AS family, (SELECT COUNT(*) FROM library_lesson_event) AS library')[0];

/** A family with two children, an operator, and the TEST lesson released. */
async function setting() {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const folder = await releasedLesson(db, desk, 1);
  return { db, desk, family, parent: family.parent, ada, ben, folder };
}

/** Import one TEST lesson whose finished pages were changed, as a draft. */
async function importWithPages(db, change, changePages) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-print-root-'));
  const dir = writeLesson(change, changePages);
  try {
    cpSync(dir, path.join(root, 'a', 'v1'), { recursive: true });
    const folders = checkedLessonFolders(root);
    assert.deepEqual(await importLessonDrafts(db, config, folders, Date.now()), []);
    return folders[0];
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
}

test('P1: a parent is sent the student sheets and the guide of a released version, byte for byte, with their stylesheet', async () => {
  const { db, parent, folder } = await setting();
  const before = writes(db);
  const res = await parent.get(PARENT());
  assert.equal(res.status, 200);
  const { pages, styles, ...head } = res.json;
  assert.deepEqual(head, { lessonId: LESSON, version: 1, sha256: folder.identity, title: 'TEST LESSON version 1' });
  assert.deepEqual(pages.map((p) => [p.kind, p.path]), [['student', 'print/student.html'], ['student', 'print/student-large.html'], ['guide', 'print/parent-guide.html']]);
  for (const page of pages) assert.equal(page.html, stored(folder, page.path), page.path);
  assert.deepEqual(styles, { 'sheet.css': stored(folder, 'print/sheet.css') });
  assert.deepEqual(writes(db), before, 'reading the pages writes nothing');
});

test('P2: a child is sent the student sheets only while they may open the lesson', async () => {
  const { db, desk, family, parent, ada, ben, folder } = await setting();
  const a = await family.studentFor(ada);
  assert.deepEqual(reply(await a.get(CHILD())), [404, 'not_found'], 'not given yet');
  assert.equal((await give(parent, folder.identity, [ada])).status, 200);
  const res = await a.get(CHILD());
  assert.equal(res.status, 200);
  assert.deepEqual(res.json.pages.map((p) => [p.kind, p.path]), [['student', 'print/student.html'], ['student', 'print/student-large.html']]);
  for (const page of res.json.pages) assert.equal(page.html, stored(folder, page.path), page.path);
  assert.deepEqual([res.json.lessonId, res.json.version, res.json.sha256, res.json.title], [LESSON, 1, folder.identity, 'TEST LESSON version 1']);
  assert.deepEqual(Object.keys(res.json.styles), ['sheet.css']);

  assert.deepEqual(reply(await (await family.ownComputer(ben)).get(CHILD())), [404, 'not_found'], 'the child it was not given to');
  const other = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  assert.deepEqual(reply(await (await other.studentFor(other.children[0])).get(CHILD())), [404, 'not_found'], "another family's child");
  assert.deepEqual(reply(await a.get(CHILD(7))), [404, 'not_found'], 'a version that does not exist');
  assert.deepEqual(reply(await a.get(`/api/student/worksheets/${L}/x/print`)), [404, 'not_found']);

  await act(parent, ada, 'stop');
  assert.deepEqual(reply(await a.get(CHILD())), [404, 'not_found'], 'stopped');
  await act(parent, ada, 'bring-back');
  assert.equal((await a.get(CHILD())).status, 200, 'brought back');
  await withdraw(desk);
  assert.deepEqual(reply(await a.get(CHILD())), [404, 'not_found'], 'withdrawn');
});

test('P3: nothing of the guide or the key is in what a child is sent, nor a stylesheet only the guide links', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle'], approve: false, bystander: false });
  const folder = await importWithPages(db, versioned(1), (files) => {
    files['print/guide-only.css'] = '.answer::after { content: "TEST GUIDE STYLE WORDS"; }\n';
    files['print/parent-guide.html'] = files['print/parent-guide.html'].replace('</head>', '<link rel="stylesheet" href="guide-only.css"></head>');
  });
  assert.deepEqual(reply(await release(desk, folder.identity)), [200, null]);
  assert.equal((await give(family.parent, folder.identity, family.children)).status, 200);

  const whole = JSON.stringify((await (await family.studentFor(family.children[0])).get(CHILD())).json);
  const guide = stored(folder, 'print/parent-guide.html');
  assert.ok(guide.includes('data-answer='), 'the test guide holds answers');
  for (const word of ['parent-guide', 'guide-only', 'TEST GUIDE STYLE WORDS', 'TEST PARENT GUIDE', 'data-answer=', 'key.json', 'explanation']) assert.ok(!whole.includes(word), `a child was sent "${word}"`);
  const keyTexts = new Set(Object.values(baseLesson().key.entries).flatMap(textsOf).filter((t) => t.length >= 12));
  assert.ok(keyTexts.size >= 5);
  for (const t of keyTexts) assert.ok(!whole.includes(t), `text of the key was sent to a child: ${t}`);

  const parents = (await family.parent.get(PARENT())).json;
  assert.deepEqual(Object.keys(parents.styles).sort(), ['guide-only.css', 'sheet.css'], 'the parent is sent both stylesheets');
  assert.ok(JSON.stringify(parents).includes('data-answer='), 'the parent is sent the guide');
});

test('P1: a stylesheet named with a character reference is sent, and a link inside a comment asks for nothing (audit finding L4a-2)', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle'], approve: false, bystander: false });
  const folder = await importWithPages(db, versioned(1), (files) => {
    for (const rel of Object.keys(files).filter((r) => r.endsWith('.html'))) {
      files[rel] = files[rel].replace('href="sheet.css"', 'href="sh&#101;et.css"').replace('</head>', '<!-- <link rel="stylesheet" href="missing.css"> --></head>');
    }
  });
  assert.deepEqual(reply(await release(desk, folder.identity)), [200, null]);
  assert.equal((await give(family.parent, folder.identity, family.children)).status, 200);
  for (const res of [await family.parent.get(PARENT()), await desk.get(DESK()), await (await family.studentFor(family.children[0])).get(CHILD())]) {
    assert.equal(res.status, 200);
    assert.deepEqual(res.json.styles, { 'sheet.css': stored(folder, 'print/sheet.css') });
    assert.ok(res.json.pages.every((page) => page.html.includes('href="sh&#101;et.css"') && page.html.includes('missing.css')), 'the pages are sent as stored');
  }
});

test('P4: a parent is sent released versions only; the operator is sent any version', async () => {
  const { db, desk, parent } = await setting();
  await importLessons(db, [versioned(2)]);
  await releasedLesson(db, desk, 3);
  await withdraw(desk, 3);
  assert.deepEqual(rows(db, 'SELECT version, state FROM library_lesson ORDER BY version').map((r) => r.state), ['released', 'draft', 'withdrawn']);

  assert.equal((await parent.get(PARENT(1))).status, 200);
  assert.deepEqual(reply(await parent.get(PARENT(2))), [404, 'not_found'], 'a draft');
  assert.deepEqual(reply(await parent.get(PARENT(3))), [404, 'not_found'], 'a withdrawn version');
  assert.deepEqual(reply(await parent.get(PARENT(9))), [404, 'not_found'], 'a version that does not exist');
  assert.deepEqual(reply(await parent.get(`/api/parent/lesson-library/${L}/0/print`)), [404, 'not_found']);
  assert.deepEqual(reply(await parent.get(`/api/parent/lesson-library/${encodeURIComponent('grade-2/math/no-such')}/1/print`)), [404, 'not_found']);

  for (const version of [1, 2, 3]) {
    const res = await desk.get(DESK(version));
    assert.equal(res.status, 200, `the operator, version ${version}`);
    assert.deepEqual(res.json.pages.map((p) => p.kind), ['student', 'student', 'guide']);
    assert.equal(res.json.title, `TEST LESSON version ${version}`);
  }
  assert.deepEqual(reply(await desk.get(DESK(9))), [404, 'not_found']);
});

test('P5: each route is for its own role, and none answers a visitor who is not signed in', async () => {
  const { db, desk, family, parent, ada, folder } = await setting();
  assert.equal((await give(parent, folder.identity, [ada])).status, 200);
  const child = await family.studentFor(ada);
  const visitor = new DirectBrowser(db);
  const refused = async (who, url, what) => assert.ok([401, 403].includes((await who.get(url)).status), what);
  for (const url of [PARENT(), CHILD(), DESK()]) await refused(visitor, url, `a visitor, ${url}`);
  await refused(child, PARENT(), 'a child asks for the parent\'s pages');
  await refused(child, DESK(), 'a child asks for the operator\'s pages');
  await refused(parent, DESK(), 'a parent asks for the operator\'s pages');
  await refused(desk, PARENT(), 'the operator is not a parent');
  await refused(desk, CHILD(), 'the operator is not a child');
  assert.ok([401, 403, 404].includes((await parent.get(CHILD())).status) && (await parent.get(CHILD())).json.pages === undefined, 'a parent is sent nothing from the child\'s route');
});

test('P1: a page whose stored file is missing is not sent in part', async () => {
  const { db, parent } = await setting();
  // The database keeps a released lesson's files; the test takes that guard away to stand in for damage.
  db.sqlite.exec('DROP TRIGGER library_lesson_file_delete_draft_only');
  assert.equal(db.sqlite.prepare("DELETE FROM library_lesson_file WHERE path = 'print/sheet.css'").run().changes, 1);
  assert.deepEqual(reply(await parent.get(PARENT())), [409, 'content_unavailable']);
});
