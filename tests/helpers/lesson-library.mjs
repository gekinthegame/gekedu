// Shared by the tests of lesson format part L2 (docs/LESSON_FORMAT.md section 11): invented TEST
// lesson folders under one root, as the local server finds them, and an operator to act on them.
import assert from 'node:assert/strict';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { writeLesson } from './lesson-fixture.mjs';
import { DirectBrowser, config } from './direct.mjs';
import { setupOperator } from './client.mjs';
import { OPERATOR_CODE } from './server.mjs';
import { checkedLessonFolders, CHECKED_BY } from '../../tools/lib/lesson-folders.mjs';
import { importLessonDrafts } from '../../api/src/lessons.js';
import { TYPES } from '../../tools/lesson/marking.mjs';

export const LESSON = 'grade-2/math/test-lesson';
export const L = encodeURIComponent(LESSON);
export const ENV = { lessonChecker: CHECKED_BY };
/** What the local server hands the application for marking a child's answers: the checker's own rules. */
export const MARKING = { lessonMarking: { TYPES } };
/** The TEST lesson with no game, which is the kind part L2 can release (D25). */
export const noGame = (f) => { f.lesson.game = null; f.lesson.stages = []; };
export const versioned = (version, title = `TEST LESSON version ${version}`) => (f) => { noGame(f); f.lesson.version = version; f.key.version = version; f.lesson.title = title; };

/**
 * A folder of theme kits holding one invented TEST kit, and the pin a lesson names it by.
 * @param {object|string} [manifest] changes to the kit's manifest, or the file's whole text
 * @returns {{ root: string, pin: object }} remove the root with rmSync when done
 */
export function testKits(manifest = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-theme-kits-'));
  // A string is written as it is, so a test can have a kit file that is not a manifest.
  const text = typeof manifest === 'string' ? manifest : JSON.stringify({ schema: 1, themeId: 'test-theme', version: 1, title: 'TEST THEME', requiresAccuracyReview: false, ...manifest });
  mkdirSync(path.join(root, 'test-theme', 'v1'), { recursive: true });
  writeFileSync(path.join(root, 'test-theme', 'v1', 'theme.json'), text);
  return { root, pin: { themeId: 'test-theme', version: 1, manifestSha256: createHash('sha256').update(text).digest('hex') } };
}
/** The TEST lesson as a real lesson is written: a pinned theme in place of the test exemption, and no game. */
export const themed = (pin, version = 1, title) => (f) => { versioned(version, title)(f); delete f.lesson.themeExempt; f.lesson.theme = pin; };

/**
 * A root holding one TEST lesson folder for each change given, named a, b, c…
 * @param {...(((f: object) => void) | [(f: object) => void, (pages: Record<string, string>) => void])} changes
 *   a change to the lesson, or a pair: that change and a change to its finished print pages
 * @returns {string} the root; remove it with rmSync when done
 */
export function lessonRoot(...changes) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-lesson-root-'));
  changes.forEach((change, i) => {
    const dir = writeLesson(...[change].flat());
    cpSync(dir, path.join(root, String.fromCharCode(97 + i), 'v1'), { recursive: true });
    rmSync(dir, { recursive: true, force: true });
  });
  return root;
}

/** Check the folders for these changes and import them, as the local server does at start. */
export async function importLessons(db, changes, { settings = config, now = Date.now(), kits } = {}) {
  const root = lessonRoot(...changes);
  try {
    const folders = checkedLessonFolders(root, kits ? { kits } : {});
    return { folders, problems: await importLessonDrafts(db, settings, folders, now) };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** The operator, signed in on a browser of their own, on a server that ran the current checker. */
export async function operatorOf(db) {
  db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL)').run(createHash('sha256').update(OPERATOR_CODE).digest('hex'), Date.now() + 600000);
  const desk = new DirectBrowser(db);
  Object.assign(desk.env, ENV);
  desk.passkey = (await setupOperator(desk)).passkey;
  return desk;
}

export const rows = (db, sql, ...args) => db.sqlite.prepare(sql).all(...args).map((r) => ({ ...r }));
export const lessonRow = (db, version = 1) => rows(db, 'SELECT * FROM library_lesson WHERE lesson_id = ? AND version = ?', LESSON, version)[0];
export const release = (desk, sha256, version = 1) => desk.post(`/api/operator/lessons/${L}/${version}/release`, { sha256 });
export const withdraw = (desk, version = 1, reason = 'TEST REASON: a mistake in question 3') => desk.post(`/api/operator/lessons/${L}/${version}/withdraw`, { reason });
export const reply = (res) => [res.status, res.json?.error ?? null];
/** Import the no-game TEST lesson and release it. */
export async function releasedLesson(db, desk, version = 1) {
  const { problems, folders } = await importLessons(db, [versioned(version)]);
  assert.deepEqual(problems, []);
  assert.deepEqual(reply(await release(desk, folders[0].identity, version)), [200, null]);
  return folders[0];
}
