// Lesson format part L2: lesson versions in the library (docs/LESSON_FORMAT.md section 11, checks
// K1 to K12). The API handler is called directly with a database the test owns. Every lesson here
// is invented and labelled TEST; families are synthetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, cpSync, chmodSync } from 'node:fs';
import path from 'node:path';
import { memoryDatabase, DirectBrowser, gatedDatabase, waitForGate, config } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { LESSON, L, ENV, noGame, versioned, themed, testKits, lessonRoot, importLessons, operatorOf, rows, lessonRow, release, withdraw, reply, releasedLesson } from '../helpers/lesson-library.mjs';
import { checkedLessonFolders, themeKit, THEME_KITS } from '../../tools/lib/lesson-folders.mjs';
import { CHECKER } from '../../tools/lesson/check.mjs';
import { importLessonDrafts, identityOfFiles, fromBase64, toBase64 } from '../../api/src/lessons.js';
import { readFolder, identityOf } from '../../tools/lesson/folder.mjs';
import { validateConfig } from '../../api/src/config.js';
import { FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';

const STRICT = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed' });
const events = (db) => rows(db, 'SELECT event, lesson_id, version FROM library_lesson_event ORDER BY id').map((e) => `${e.event} v${e.version}`);
const storedFiles = (db, version = 1) => rows(db, 'SELECT path, bytes, content FROM library_lesson_file WHERE lesson_id = ? AND version = ? ORDER BY path', LESSON, version);
const everything = (db, tables) => JSON.stringify(tables.map((t) => rows(db, `SELECT * FROM ${t} ORDER BY rowid`)));
const familyData = (db) => everything(db, [...FAMILY_TABLES, ...LEARNING_TABLES].filter((t) => t !== 'session'));

test('K1: a folder the checker accepts becomes a draft holding every byte of its files', async () => {
  const db = memoryDatabase();
  const root = lessonRoot(noGame);
  try {
    const folders = checkedLessonFolders(root);
    assert.deepEqual(await importLessonDrafts(db, config, folders, 5), []);
    const onDisk = readFolder(path.join(root, 'a', 'v1')).files;
    const row = lessonRow(db);
    assert.equal(row.state, 'draft');
    assert.equal(row.sha256, identityOf(onDisk), 'the stored identity is the checker\'s');
    const stored = storedFiles(db);
    assert.deepEqual(stored.map((f) => f.path), [...onDisk.keys()].sort());
    for (const file of stored) assert.deepEqual(Buffer.from(fromBase64(file.content)), onDisk.get(file.path), file.path);
    assert.equal(await identityOfFiles(stored.map((f) => ({ path: f.path, bytes: fromBase64(f.content) }))), row.sha256, 'worked out again from what is stored');
    assert.deepEqual(events(db), ['imported v1']);
    assert.match(row.sheet, /TEST QUESTION/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('K1: the identity is the same number for any bytes, and base64 keeps every byte', async () => {
  const bytes = Uint8Array.from({ length: 70000 }, (_, i) => (i * 7 + (i >> 8)) % 256);
  assert.deepEqual(fromBase64(toBase64(bytes)), bytes);
  const files = [{ path: 'print/b.css', bytes }, { path: 'lesson.json', bytes: new Uint8Array([0, 255, 10]) }, { path: 'key.json', bytes: new Uint8Array(0) }];
  assert.equal(await identityOfFiles(files), identityOf(new Map(files.map((f) => [f.path, Buffer.from(f.bytes)]))));
});

test('K2: a folder the checker refuses, a test lesson on a strict server, and files that do not match are not stored', async () => {
  const db = memoryDatabase();
  const refused = await importLessons(db, [(f) => { noGame(f); f.lesson.questions[0].prompt = ''; }]);
  assert.equal(refused.problems.length, 1);
  assert.match(refused.problems[0], /^a\/v1: the lesson checker refuses it: \[question-fields\]/);
  const strict = await importLessons(db, [noGame], { settings: STRICT });
  assert.match(strict.problems[0], /this is a test lesson with no theme; this server does not allow test lessons/);

  const root = lessonRoot(noGame);
  try {
    const [folder] = checkedLessonFolders(root);
    const tampered = { ...folder, files: folder.files.map((f) => (f.path === 'key.json' ? { ...f, bytes: new Uint8Array([...f.bytes, 32]) } : f)) };
    assert.match((await importLessonDrafts(db, config, [tampered], 1))[0], /its files changed while they were being checked/);
    const strayPath = { ...folder, files: [...folder.files, { path: 'notes.txt', bytes: new Uint8Array(1) }] };
    assert.match((await importLessonDrafts(db, config, [strayPath], 1))[0], /its files are not the files of a lesson version/);
    assert.match((await importLessonDrafts(db, config, [{ ...folder, checker: undefined }], 1))[0], /came without its checker/);
    assert.match((await importLessonDrafts(db, config, [{ ...folder, lesson: { ...folder.lesson, lessonId: '../x' } }], 1))[0], /needs a lessonId/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson')[0].n, 0);
  assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson_file')[0].n, 0);
});

test('K3: the same folder again changes nothing; a changed draft is replaced whole; two folders with one number are told apart', async () => {
  const db = memoryDatabase();
  const first = await importLessons(db, [noGame], { now: 10 });
  const before = JSON.stringify([lessonRow(db), storedFiles(db)]);
  assert.deepEqual((await importLessons(db, [noGame], { now: 20 })).problems, []);
  assert.equal(JSON.stringify([lessonRow(db), storedFiles(db)]), before);
  assert.deepEqual(events(db), ['imported v1']);

  const edited = await importLessons(db, [(f) => { noGame(f); f.lesson.title = 'TEST LESSON edited'; f.lesson.print.student = [f.lesson.print.student[0]]; }], { now: 30 });
  assert.deepEqual(edited.problems, []);
  assert.notEqual(edited.folders[0].identity, first.folders[0].identity);
  assert.equal(lessonRow(db).title, 'TEST LESSON edited');
  assert.equal(lessonRow(db).sha256, edited.folders[0].identity);
  assert.deepEqual(storedFiles(db).map((f) => f.path), edited.folders[0].files.map((f) => f.path).sort(), 'a page the draft no longer has is gone');
  assert.equal(await identityOfFiles(storedFiles(db).map((f) => ({ path: f.path, bytes: fromBase64(f.content) }))), edited.folders[0].identity);
  assert.deepEqual(events(db), ['imported v1', 'draft_replaced v1']);

  const twice = await importLessons(db, [versioned(2, 'TEST LESSON first folder'), versioned(2, 'TEST LESSON second folder')]);
  assert.match(twice.problems[0], /^b\/v1: another folder is also grade-2\/math\/test-lesson version 2/);
  assert.equal(lessonRow(db, 2).title, 'TEST LESSON first folder');
});

test('K3: a draft accepted by an earlier checker is checked again, and says so', async () => {
  const db = memoryDatabase();
  const root = lessonRoot(noGame);
  try {
    const [folder] = checkedLessonFolders(root);
    await importLessonDrafts(db, config, [{ ...folder, checker: 'gek-lesson-check/0' }], 1);
    const desk = await operatorOf(db);
    assert.deepEqual((await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.blockers, ['recheck_needed']);
    assert.deepEqual(reply(await release(desk, folder.identity)), [409, 'recheck_needed']);
    assert.deepEqual(await importLessonDrafts(db, config, [folder], 2), []);
    assert.deepEqual(events(db), ['imported v1', 'rechecked v1']);
    assert.deepEqual(reply(await release(desk, folder.identity)), [200, null]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('K4: the operator reads a draft: its reading sheet, its files, and why it cannot be released yet', async () => {
  const db = memoryDatabase();
  const { folders } = await importLessons(db, [(f) => { f.lesson.version = 1; }, versioned(2)]);
  const desk = await operatorOf(db);
  const list = (await desk.get('/api/operator/lessons')).json;
  assert.deepEqual(list.lessons.map((l) => [l.version, l.state, l.blockers]), [[2, 'draft', []], [1, 'draft', ['game_not_here']]]);
  assert.ok(!JSON.stringify(list).includes('TEST QUESTION'), 'no lesson text in the list');
  const view = (await desk.get(`/api/operator/lessons/${L}/2`)).json;
  assert.equal(view.sheet, folders[1].sheet);
  assert.equal(view.lesson.sha256, folders[1].identity);
  assert.deepEqual(view.files, folders[1].files.map((f) => ({ path: f.path, bytes: f.bytes.length })).sort((a, b) => (a.path < b.path ? -1 : 1)));
  assert.deepEqual(reply(await release(desk, folders[0].identity, 1)), [409, 'game_not_here']);
  assert.deepEqual(reply(await desk.get(`/api/operator/lessons/${L}/9`)), [404, 'not_found']);
  assert.deepEqual(reply(await desk.get(`/api/operator/lessons/${L}/x`)), [404, 'not_found']);
});

test('K5: a release names the exact files; anything else is refused and nothing is written', async () => {
  const db = memoryDatabase();
  const { folders } = await importLessons(db, [noGame]);
  const desk = await operatorOf(db);
  const sha = folders[0].identity;
  for (const wrong of [undefined, 'x', '0'.repeat(64), sha.toUpperCase()]) assert.deepEqual(reply(await release(desk, wrong)), [409, 'changed_since_preview'], String(wrong));
  const strictDesk = Object.assign(new DirectBrowser(db), { cookies: desk.cookies });
  Object.assign(strictDesk.env, ENV, { config: STRICT });
  assert.deepEqual(reply(await release(strictDesk, sha)), [409, 'test_lessons_not_allowed']);
  const noChecker = Object.assign(new DirectBrowser(db), { cookies: desk.cookies });
  assert.deepEqual(reply(await release(noChecker, sha)), [409, 'recheck_needed'], 'a server that ran no checker releases nothing');
  assert.equal(lessonRow(db).state, 'draft');
  assert.deepEqual(events(db), ['imported v1']);

  const done = await release(desk, sha);
  assert.deepEqual(reply(done), [200, null]);
  assert.equal(done.json.lesson.state, 'released');
  assert.deepEqual(reply(await release(desk, sha)), [409, 'not_a_draft']);
  assert.deepEqual(events(db), ['imported v1', 'released v1']);
});

test('K5: stored files that no longer give the identity are not released', async () => {
  const db = memoryDatabase();
  const { folders } = await importLessons(db, [noGame]);
  const desk = await operatorOf(db);
  db.sqlite.prepare("UPDATE library_lesson_file SET content = ? WHERE lesson_id = ? AND path = 'key.json'").run(toBase64(new TextEncoder().encode('{}')), LESSON);
  assert.deepEqual(reply(await release(desk, folders[0].identity)), [409, 'lesson_files_damaged']);
  assert.equal(lessonRow(db).state, 'draft');
});

test('K5: a draft replaced between the check and the write is not released', async () => {
  const db = memoryDatabase();
  const { folders } = await importLessons(db, [noGame]);
  const desk = await operatorOf(db);
  const gate = gatedDatabase(db, (statements) => statements.length === 2);
  const slow = Object.assign(new DirectBrowser(gate.db), { cookies: desk.cookies });
  Object.assign(slow.env, ENV);
  const pending = release(slow, folders[0].identity);
  await waitForGate(gate);
  const edited = await importLessons(db, [(f) => { noGame(f); f.lesson.title = 'TEST LESSON edited meanwhile'; }]);
  assert.deepEqual(edited.problems, []);
  gate.release();
  assert.deepEqual(reply(await pending), [409, 'changed_since_preview']);
  assert.equal(lessonRow(db).state, 'draft');
  assert.equal(lessonRow(db).sha256, edited.folders[0].identity);
  assert.ok(!events(db).includes('released v1'));
});

test('K6: a released version never changes: not by a new import, and not in the database itself', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  await releasedLesson(db, desk);
  const before = JSON.stringify([lessonRow(db), storedFiles(db)]);
  const edited = await importLessons(db, [(f) => { noGame(f); f.lesson.title = 'TEST LESSON edited after release'; }]);
  assert.match(edited.problems[0], /version 1 is already released and cannot change\. Give the edited lesson a new version number\./);
  assert.equal(JSON.stringify([lessonRow(db), storedFiles(db)]), before);

  const refuses = (sql, why) => assert.throws(() => db.sqlite.prepare(sql).run(), why, sql);
  refuses("UPDATE library_lesson SET sheet = 'x' WHERE version = 1", /a released lesson version cannot be changed/);
  refuses("UPDATE library_lesson SET sha256 = 'x' WHERE version = 1", /a released lesson version cannot be changed/);
  refuses("UPDATE library_lesson SET state = 'draft' WHERE version = 1", /only moves draft -> released -> withdrawn/);
  // With the files' own guard out of the way, the row still cannot be deleted.
  db.sqlite.exec('PRAGMA foreign_keys = OFF');
  refuses('DELETE FROM library_lesson WHERE version = 1', /a released or withdrawn lesson version is never deleted/);
  db.sqlite.exec('PRAGMA foreign_keys = ON');
  refuses("UPDATE library_lesson_file SET content = 'eA==' WHERE version = 1", /files of a released lesson version cannot be changed/);
  refuses('DELETE FROM library_lesson_file WHERE version = 1', /files of a released lesson version cannot be changed/);
  refuses(`INSERT INTO library_lesson_file (lesson_id, version, path, bytes, content) VALUES ('${LESSON}', 1, 'print/extra.css', 1, 'eA==')`, /files of a released lesson version cannot be changed/);
  refuses("UPDATE library_lesson_event SET detail = 'x'", /append-only/);
  refuses('DELETE FROM library_lesson_event', /append-only/);
  assert.equal(JSON.stringify([lessonRow(db), storedFiles(db)]), before);
});

test('K7: withdrawal needs a reason, works once on a released version, and cannot be undone', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  await importLessons(db, [versioned(2)]);
  assert.deepEqual(reply(await withdraw(desk, 2)), [409, 'not_released'], 'a draft cannot be withdrawn');
  await releasedLesson(db, desk);
  assert.deepEqual(reply(await withdraw(desk, 1, '   ')), [400, 'invalid_request']);
  assert.deepEqual(reply(await withdraw(desk, 1, 'x'.repeat(201))), [400, 'invalid_request']);
  assert.deepEqual(reply(await withdraw(desk, 9)), [404, 'not_found']);
  const done = await withdraw(desk);
  assert.deepEqual(reply(done), [200, null]);
  assert.equal(done.json.lesson.withdrawnReason, 'TEST REASON: a mistake in question 3');
  assert.deepEqual(reply(await withdraw(desk)), [409, 'not_released']);
  assert.deepEqual(reply(await release(desk, lessonRow(db).sha256)), [409, 'not_a_draft']);
  assert.throws(() => db.sqlite.prepare("UPDATE library_lesson SET state = 'released' WHERE version = 1").run(), /only moves draft -> released -> withdrawn/);
  assert.deepEqual(events(db).filter((e) => e.endsWith('v1')), ['imported v1', 'released v1', 'withdrawn v1']);
});

test('K8: a parent reads released versions and their reading sheets, and nothing else', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const { parent } = await directFamily(db);
  const folder = await releasedLesson(db, desk, 1);
  await importLessons(db, [versioned(2)]);
  await releasedLesson(db, desk, 3);
  await withdraw(desk, 3);

  const list = (await parent.get('/api/parent/lesson-library')).json;
  assert.deepEqual(list.lessons.map((l) => l.version), [1], 'the draft and the withdrawn version are not listed');
  assert.ok(!JSON.stringify(list).includes('TEST QUESTION'));
  const view = await parent.get(`/api/parent/lesson-library/${L}/1`);
  assert.equal(view.status, 200);
  assert.equal(view.json.sheet, folder.sheet);
  assert.equal(view.json.lesson.sha256, folder.identity);
  for (const version of [2, 3, 9, 'x']) assert.deepEqual(reply(await parent.get(`/api/parent/lesson-library/${L}/${version}`)), [404, 'not_found'], `version ${version}`);
});

test('K9: only the operator changes the library, and no child can read any of it', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const { parent, student } = await directFamily(db);
  const folder = await releasedLesson(db, desk, 1);
  const { folders } = await importLessons(db, [versioned(2)]);
  const stranger = new DirectBrowser(db);
  const reads = ['/api/operator/lessons', `/api/operator/lessons/${L}/1`, '/api/parent/lesson-library', `/api/parent/lesson-library/${L}/1`];
  for (const who of [student, stranger]) {
    Object.assign(who.env, ENV);
    for (const url of reads) {
      const res = await who.get(url);
      assert.ok([401, 403].includes(res.status), `${url} gave ${res.status}`);
      assert.ok(!JSON.stringify(res.json).includes('TEST'), url);
    }
  }
  Object.assign(parent.env, ENV);
  for (const who of [parent, student, stranger]) {
    for (const url of reads.slice(0, 2)) assert.ok([401, 403].includes((await who.get(url)).status), url);
    assert.ok([401, 403].includes((await release(who, folders[0].identity, 2)).status));
    assert.ok([401, 403].includes((await withdraw(who, 1)).status));
  }
  assert.ok([401, 403].includes((await desk.get('/api/parent/lesson-library')).status), 'the operator is not a parent');
  assert.equal(lessonRow(db, 1).state, 'released');
  assert.equal(lessonRow(db, 2).state, 'draft');
  const today = JSON.stringify((await student.get('/api/student/today')).json);
  assert.ok(!today.includes(LESSON) && !today.includes(folder.identity), 'nothing of a new lesson is in a child\'s day');
});

test('K10: importing, releasing and withdrawing a lesson change nothing of any family and nothing of the earlier packs', async () => {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const { student } = await directFamily(db);
  const families = familyData(db);
  const packs = everything(db, ['library_pack', 'library_event']);
  const today = JSON.stringify((await student.get('/api/student/today')).json);
  await releasedLesson(db, desk, 1);
  await importLessons(db, [versioned(2)]);
  await withdraw(desk, 1);
  assert.equal(familyData(db), families);
  assert.equal(everything(db, ['library_pack', 'library_event']), packs);
  assert.equal(JSON.stringify((await student.get('/api/student/today')).json), today);
});

test('K16: under normal settings a lesson with a pinned theme and no game is imported, read, released, read by a parent and withdrawn', async () => {
  const db = memoryDatabase();
  const kits = testKits();
  try {
    // STRICT is a normal installation: test lessons are not allowed, and none is used here.
    const { folders, problems } = await importLessons(db, [themed(kits.pin)], { settings: STRICT, kits: kits.root });
    assert.deepEqual(problems, []);
    assert.deepEqual([lessonRow(db).state, lessonRow(db).themed, lessonRow(db).test_lesson, lessonRow(db).has_game], ['draft', 1, 0, 0]);
    const desk = await operatorOf(db);
    desk.env.config = STRICT;
    const { parent } = await directFamily(db);
    parent.env.config = STRICT;

    const view = (await desk.get(`/api/operator/lessons/${L}/1`)).json;
    assert.deepEqual(view.lesson.blockers, [], 'a pinned theme does not block a release');
    assert.equal(view.lesson.testLesson, false);
    assert.equal(view.sheet, folders[0].sheet);
    assert.deepEqual((await parent.get('/api/parent/lesson-library')).json.lessons, [], 'a draft is not for a parent');

    assert.deepEqual(reply(await release(desk, folders[0].identity)), [200, null]);
    const read = await parent.get(`/api/parent/lesson-library/${L}/1`);
    assert.equal(read.status, 200);
    assert.equal(read.json.sheet, folders[0].sheet);
    assert.equal(read.json.lesson.sha256, folders[0].identity);
    assert.deepEqual((await parent.get('/api/parent/lesson-library')).json.lessons.map((l) => l.version), [1]);

    assert.deepEqual(reply(await withdraw(desk)), [200, null]);
    assert.deepEqual(reply(await parent.get(`/api/parent/lesson-library/${L}/1`)), [404, 'not_found']);
    assert.deepEqual(events(db), ['imported v1', 'released v1', 'withdrawn v1']);
  } finally {
    rmSync(kits.root, { recursive: true, force: true });
  }
});

test('K16: a lesson with a pinned theme that also names a game is still not released', async () => {
  const db = memoryDatabase();
  const kits = testKits();
  try {
    const withGame = (f) => { delete f.lesson.themeExempt; f.lesson.theme = kits.pin; };
    const { folders, problems } = await importLessons(db, [withGame], { settings: STRICT, kits: kits.root });
    assert.deepEqual(problems, []);
    const desk = await operatorOf(db);
    desk.env.config = STRICT;
    assert.deepEqual((await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.blockers, ['game_not_here']);
    assert.deepEqual(reply(await release(desk, folders[0].identity)), [409, 'game_not_here']);
    assert.equal(lessonRow(db).state, 'draft');
  } finally {
    rmSync(kits.root, { recursive: true, force: true });
  }
});

test('K17: a theme pin is held to the theme kit on this computer, and a folder that fails is not stored', async () => {
  const db = memoryDatabase();
  const kits = testKits();
  const other = testKits({ themeId: 'another-theme' });
  const review = testKits({ requiresAccuracyReview: true });
  const refusedFor = async (pin, root) => (await importLessons(db, [themed(pin)], { settings: STRICT, kits: root })).problems[0];
  try {
    assert.match(await refusedFor({ ...kits.pin, manifestSha256: 'a'.repeat(64) }, kits.root), /^a\/v1: the lesson checker refuses it: \[theme-kit\] it pins theme test-theme version 1 by a manifestSha256 that is not the theme kit on this computer$/);
    assert.match(await refusedFor({ ...kits.pin, version: 2 }, kits.root), /\[theme-kit\] it pins theme test-theme version 2, and no such theme kit is on this computer/);
    assert.match(await refusedFor({ ...kits.pin, themeId: 'missing-theme' }, kits.root), /\[theme-kit\] it pins theme missing-theme version 1, and no such theme kit is on this computer/);
    assert.match(await refusedFor(other.pin, other.root), /\[theme-kit\] the theme kit in the folder for theme test-theme version 1 says it is a different theme or version/);
    assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson')[0].n, 0, 'nothing was stored');
    assert.deepEqual(themeKit({ themeId: '../test-theme', version: 1, manifestSha256: kits.pin.manifestSha256 }, `${kits.root}/test-theme`).problem?.includes('no such theme kit'), true, 'a theme id is never a path');

    // A kit still marked for an accuracy review is accepted, and the reading sheet says so.
    const marked = await importLessons(db, [themed(review.pin)], { settings: STRICT, kits: review.root });
    assert.deepEqual(marked.problems, []);
    assert.match(lessonRow(db).sheet, /note: Its theme test-theme version 1 is marked as needing an accuracy review/);
    const plain = await importLessons(memoryDatabase(), [themed(kits.pin)], { settings: STRICT, kits: kits.root });
    assert.doesNotMatch(plain.folders[0].sheet, /accuracy review/);
    assert.equal(THEME_KITS.endsWith('assets/themes') || THEME_KITS.endsWith('assets\\themes'), true, 'the real kits are the ones in assets/themes');
  } finally {
    for (const k of [kits, other, review]) rmSync(k.root, { recursive: true, force: true });
  }
});

test('K17: a draft accepted before the theme-kit rule is checked again before it can be released', async () => {
  const db = memoryDatabase();
  const kits = testKits();
  const root = lessonRoot(themed(kits.pin));
  try {
    const [folder] = checkedLessonFolders(root, { kits: kits.root });
    assert.notEqual(folder.checker, CHECKER, 'what accepted the folder names the theme-kit rule too');
    await importLessonDrafts(db, STRICT, [{ ...folder, checker: CHECKER }], 1);
    const desk = await operatorOf(db);
    desk.env.config = STRICT;
    assert.deepEqual(reply(await release(desk, folder.identity)), [409, 'recheck_needed']);
    assert.deepEqual(await importLessonDrafts(db, STRICT, [folder], 2), []);
    assert.deepEqual(reply(await release(desk, folder.identity)), [200, null]);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(kits.root, { recursive: true, force: true });
  }
});

test('K18: a theme kit file that is not a manifest, or cannot be read, refuses that one lesson and the others are still imported', async () => {
  const good = testKits();
  const texts = { 'not JSON': '{ "themeId": "test-theme", TEST', 'JSON null': 'null', 'a list': '[]', 'a number': '7' };
  try {
    for (const [what, text] of Object.entries(texts)) {
      const bad = testKits(text);
      // One kits folder holding the sound TEST kit and, as version 2 of it, the broken file.
      cpSync(`${bad.root}/test-theme/v1`, `${good.root}/test-theme/v2`, { recursive: true });
      const db = memoryDatabase();
      const { folders, problems } = await importLessons(db, [themed({ ...bad.pin, version: 2 }, 1), themed(good.pin, 2)], { settings: STRICT, kits: good.root });
      assert.equal(folders.length, 2, what);
      assert.equal(problems.length, 1, what);
      assert.match(problems[0], /^a\/v1: the lesson checker refuses it: \[theme-kit\] the theme kit file for theme test-theme version 2 is not (JSON|a theme manifest)/, what);
      assert.deepEqual(rows(db, 'SELECT version, state FROM library_lesson'), [{ version: 2, state: 'draft' }], `${what}: the sound lesson is a draft`);
      const desk = await operatorOf(db);
      desk.env.config = STRICT;
      assert.deepEqual(reply(await release(desk, folders[1].identity, 2)), [200, null], `${what}: and can be released`);
      rmSync(bad.root, { recursive: true, force: true });
      rmSync(`${good.root}/test-theme/v2`, { recursive: true, force: true });
    }
    // A kit file that is there but cannot be read (not checked where every file is readable, as for root).
    mkdirSync(`${good.root}/test-theme/v3`);
    cpSync(`${good.root}/test-theme/v1/theme.json`, `${good.root}/test-theme/v3/theme.json`);
    chmodSync(`${good.root}/test-theme/v3/theme.json`, 0o000);
    const unreadable = themeKit({ ...good.pin, version: 3 }, good.root);
    if (process.platform !== 'win32' && process.getuid() !== 0) assert.match(unreadable.problem, /the theme kit file for theme test-theme version 3 could not be read \(EACCES\)/);
  } finally {
    rmSync(good.root, { recursive: true, force: true });
  }
});

test('K18: a file, a lesson folder, or a place on the way to one that cannot be read is told by name, and the others are still imported', async () => {
  for (const [closed, name] of [['a/v1/lesson.json', 'a/v1'], ['a/v1', 'a/v1'], ['a', 'a']]) {
    const root = lessonRoot(versioned(1), versioned(2));
    const place = path.join(root, closed);
    const db = memoryDatabase();
    try {
      chmodSync(place, 0);
      const problems = await importLessonDrafts(db, config, checkedLessonFolders(root), 1);
      assert.equal(problems.length, 1, closed);
      assert.match(problems[0], new RegExp(`^${name}: the lesson checker refuses it: .*(could not be read|EACCES)`), closed);
      assert.deepEqual(rows(db, 'SELECT version, state FROM library_lesson'), [{ version: 2, state: 'draft' }], closed);
    } finally { chmodSync(place, 0o700); rmSync(root, { recursive: true, force: true }); }
  }
});
