// The start-up import of lesson folders sends its writes in groups (api/src/lessons.js,
// importLessonDrafts): what is stored is the same as one lesson at a time, with fewer commits, and
// a failed group falls back to one lesson at a time. Every lesson here is invented and labelled TEST.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { memoryDatabase, config } from '../helpers/direct.mjs';
import { LESSON, versioned, lessonRoot, rows } from '../helpers/lesson-library.mjs';
import { checkedLessonFolders } from '../../tools/lib/lesson-folders.mjs';
import { importLessonDrafts, identityOfFiles, fromBase64, toBase64 } from '../../api/src/lessons.js';

const COUNT = 27;   // more than one group of 25
const versions = Array.from({ length: COUNT }, (_, i) => versioned(i + 1));
const stored = (db) => rows(db, 'SELECT version, sha256 FROM library_lesson WHERE lesson_id = ? ORDER BY version', LESSON);
/** Count the commits an import makes, and let a test fail the writes that name one version. */
function watched(db, failVersion = null) {
  const real = db.batch.bind(db);
  const commits = [];
  db.batch = async (statements) => {
    if (failVersion !== null && statements.some((s) => /INSERT INTO library_lesson \(/.test(s.sql) && s.values[1] === failVersion)) throw new Error('TEST write failure');
    commits.push(statements.length);
    return real(statements);
  };
  return commits;
}

test('G1: 27 folders are stored whole in two commits, each as its own lesson with its own event', async () => {
  const db = memoryDatabase();
  const root = lessonRoot(...versions);
  try {
    const folders = checkedLessonFolders(root);
    assert.equal(folders.length, COUNT);
    const commits = watched(db);
    assert.deepEqual(await importLessonDrafts(db, config, folders, 7), []);
    assert.equal(commits.length, 2, 'one commit for the first 25 lessons and one for the last two');
    const lessons = stored(db);
    assert.deepEqual(lessons.map((l) => l.version), versions.map((_, i) => i + 1));
    for (const folder of folders) {
      const files = rows(db, 'SELECT path, content FROM library_lesson_file WHERE lesson_id = ? AND version = ? ORDER BY path', LESSON, folder.lesson.version);
      assert.equal(await identityOfFiles(files.map((f) => ({ path: f.path, bytes: fromBase64(f.content) }))), folder.identity, `version ${folder.lesson.version}: every byte is stored`);
    }
    assert.deepEqual(rows(db, "SELECT version FROM library_lesson_event WHERE event = 'imported' ORDER BY version").map((e) => e.version), lessons.map((l) => l.version));
    // The same folders again: nothing to write, so no commit at all.
    commits.length = 0;
    assert.deepEqual(await importLessonDrafts(db, config, folders, 8), []);
    assert.equal(commits.length, 0);
    assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson_event')[0].n, COUNT);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('G2: when a group cannot be written, the lessons before the failing one are stored and the failure is raised', async () => {
  const db = memoryDatabase();
  const root = lessonRoot(...versions.slice(0, 5));
  try {
    const folders = checkedLessonFolders(root);
    const failing = folders[3].lesson.version;
    watched(db, failing);
    await assert.rejects(importLessonDrafts(db, config, folders, 7), /TEST write failure/);
    const before = folders.slice(0, 3).map((f) => f.lesson.version).sort((a, b) => a - b);
    assert.deepEqual(stored(db).map((l) => l.version), before, 'the three before it, and nothing of the failing lesson or the one after');
    assert.equal(rows(db, 'SELECT COUNT(*) AS n FROM library_lesson_file WHERE lesson_id = ? AND version = ?', LESSON, failing)[0].n, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('G3: base64 is the same text with and without the built-in encoder', () => {
  for (const length of [0, 1, 2, 3, 32767, 32768, 32769, 70000]) {
    const bytes = Uint8Array.from({ length }, (_, i) => (i * 13 + (i >> 7)) % 256);
    const plain = Uint8Array.from(bytes);
    Object.defineProperty(plain, 'toBase64', { value: undefined });   // as on a runtime without it
    assert.equal(toBase64(plain), Buffer.from(bytes).toString('base64'), `${length} bytes, without the built-in`);
    assert.equal(toBase64(bytes), Buffer.from(bytes).toString('base64'), `${length} bytes`);
  }
});
