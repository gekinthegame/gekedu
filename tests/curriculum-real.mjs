#!/usr/bin/env node
// Check for lesson format part L4b (docs/LESSON_FORMAT_L4.md section 5, checks C2 and C3) against
// the real lessons on this computer, without a browser. Every lesson folder the checker accepts is
// imported into a database held in memory and released there, and a family asks for its curriculum.
// A lesson with a game can only be released once its game is in the library, accepted by the current
// game checker, and played through with that lesson. So the games on this computer are imported too,
// and the test writes a play record for each pair into its own in-memory database. Those records are
// test data: they stand for no real play, and nothing outside this process ever sees them.
// The reply must list each of them once, at the grade, subject, map and place its own lesson.json
// gives, in that order. It also reports how much the server did for the one request, here and for
// a larger made-up catalogue. It changes nothing on this computer.
//
//   node tests/curriculum-real.mjs [<lessons folder>]
//   (default folder: content/lessons; GEK_REAL_LESSONS names another;
//    games come from content/games, or the folder GEK_REAL_GAMES names)
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { memoryDatabase, config } from './helpers/direct.mjs';
import { directFamily } from './helpers/lesson-family.mjs';
import { importLessons, operatorOf, versioned } from './helpers/lesson-library.mjs';
import { checkedLessonFolders } from '../tools/lib/lesson-folders.mjs';
import { checkedGameFolders, GAMES_CHECKED_BY } from '../tools/lib/game-folders.mjs';
import { importLessonDrafts } from '../api/src/lessons.js';
import { importGameDrafts, recordCompletedPreview } from '../api/src/games.js';
import { inOrder } from '../api/src/curriculum.js';
import { ROOT } from './helpers/server.mjs';

const VIEW = '/api/parent/curriculum';
const say = (line) => process.stdout.write(`${line}\n`);
const lessons = path.resolve(process.argv[2] ?? process.env.GEK_REAL_LESSONS ?? path.join(ROOT, 'content', 'lessons'));
if (!existsSync(lessons)) {
  process.stderr.write(`PENDING: no lessons folder at ${lessons}. The check did not run.\n`);
  process.exit(3);
}

/** Count the statements the database is asked to run while `work` runs. */
async function counted(db, work) {
  const real = db.prepare.bind(db);
  let statements = 0;
  db.prepare = (...args) => { statements += 1; return real(...args); };
  const began = performance.now();
  try {
    const reply = await work();
    return { reply, statements, ms: Math.round((performance.now() - began) * 10) / 10 };
  } finally {
    db.prepare = real;
  }
}

/**
 * Release every lesson through the operator's own routes, so every release check still applies.
 * A lesson with a game first gets a test play record for the pair, and its game is released once.
 */
async function released(db, folders) {
  const desk = await operatorOf(db);
  desk.env.gameChecker = GAMES_CHECKED_BY;
  const gamesReleased = new Set();
  for (const folder of folders) {
    const { lessonId, version, game } = folder.lesson;
    if (game) {
      const { bundleId: gameId, version: gameVersion, manifestSha256 } = game;
      const play = await recordCompletedPreview(db, { madeBy: 'test-play-record', gameId, gameVersion, manifestSha256, lessonId, lessonVersion: version, lessonSha256: folder.identity, now: Date.now() });
      assert.ok(play, `${lessonId} version ${version} names ${gameId} version ${gameVersion} ${String(manifestSha256).slice(0, 12)}, which is not among the games here`);
      const pin = `${gameId}/${gameVersion}`;
      if (!gamesReleased.has(pin)) {
        const out = await desk.post(`/api/operator/games/${encodeURIComponent(gameId)}/${gameVersion}/release`, { manifestSha256, played: true });
        assert.equal(out.status, 200, `game ${pin} could not be released here: ${JSON.stringify(out.json)}`);
        gamesReleased.add(pin);
      }
    }
    const done = await desk.post(`/api/operator/lessons/${encodeURIComponent(lessonId)}/${version}/release`, { sha256: folder.identity, ...(game ? { played: true } : {}) });
    assert.equal(done.status, 200, `${lessonId} version ${version} could not be released here: ${JSON.stringify(done.json)}`);
  }
  return gamesReleased.size;
}

const measured = (what, { reply, statements, ms }) => say(`  ${what}: ${reply.json.lessons.length} lessons, ${reply.json.children.length} children, `
  + `${statements} statements, ${JSON.stringify(reply.json).length} characters, ${ms} ms`);

// The real lessons.
const db = memoryDatabase({ library: 'empty' });
const folders = checkedLessonFolders(lessons);
const accepted = folders.filter((f) => f.lesson && f.identity);
const problems = await importLessonDrafts(db, config, folders, Date.now());
say(`Lessons: ${lessons}\n`);
for (const problem of problems) say(`  note: not accepted, so not looked at here: ${String(problem).slice(0, 200)}`);
const taken = accepted.filter((f) => !problems.some((p) => String(p).startsWith(`${f.name}:`)));
assert.ok(taken.length > 0, 'the checker accepted no lesson in this folder');
const games = path.resolve(process.env.GEK_REAL_GAMES ?? path.join(ROOT, 'content', 'games'));
const gameProblems = await importGameDrafts(db, checkedGameFolders(games), Date.now());
say(`Games: ${games}\n`);
for (const problem of gameProblems) say(`  note: game not accepted: ${String(problem).slice(0, 200)}`);
const withGame = taken.filter((f) => f.lesson.game).length;
const gameCount = await released(db, taken);
say(`  ${taken.length} lesson versions released in this test's own database: ${withGame} with a game (${gameCount} games, each pair given a test play record), ${taken.length - withGame} without\n`);
const family = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });

const first = await counted(db, () => family.parent.get(VIEW));
assert.equal(first.reply.status, 200);
const view = first.reply.json;
assert.equal(view.unavailable, 0, 'every real lesson can be placed');
const expected = taken.map((f) => ({ lessonId: f.lesson.lessonId, version: f.lesson.version, grade: f.lesson.grade, subject: f.lesson.subject, map: f.lesson.map, position: f.lesson.position,
  questions: Object.values(f.lesson.worksheet).reduce((n, section) => n + section.length, 0), prerequisites: f.lesson.prerequisites })).sort(inOrder);
const facts = (l) => [l.lessonId, l.version, l.grade, l.subject, l.map, l.position, l.questions, l.prerequisites];
assert.deepEqual(view.lessons.map(facts), expected.map(facts), 'each lesson once, with the facts of its own file, in the curriculum\'s order');
// The order is checked a second way that does not use the server's own comparison.
const key = (l) => [String(l.grade).padStart(3, '0'), l.subject, String(l.map).padStart(4, '0'), String(l.position).padStart(4, '0'), l.lessonId].join('|');
assert.deepEqual(view.lessons.map(key), view.lessons.map(key).sort(), 'grade, then subject, then map, then place');
for (const l of view.lessons) say(`  grade ${l.grade} ${l.subject} map ${l.map} lesson ${l.position}: ${l.title} (${l.questions} questions, version ${l.version})`);

say('\nWork for one request:');
measured('the real lessons, asked the first time', first);
const second = await counted(db, () => family.parent.get(VIEW));
measured('the real lessons, asked again', second);
assert.deepEqual(second.reply.json, view, 'the same answer both times');

// A larger made-up catalogue: 60 lessons over 6 maps, 4 children, each child given 30 of them.
const big = memoryDatabase({ library: 'empty' });
const made = [];
for (let n = 0; n < 60; n += 1) {
  made.push((f) => {
    versioned(1, `TEST LESSON number ${n}`)(f);
    f.lesson.lessonId = f.key.lessonId = `grade-2/math/test-n${n}`;
    Object.assign(f.lesson, { map: 1 + (n % 6), position: 1 + Math.floor(n / 6) });
  });
}
const many = await importLessons(big, made);
assert.deepEqual(many.problems, []);
await released(big, many.folders);
const crowd = await directFamily(big, null, { children: ['Adabelle', 'Benedikt', 'Cornelius', 'Dorothea'], approve: false, bystander: false });
const all = (await crowd.parent.get(VIEW)).json.lessons;
for (const [i, lesson] of all.entries()) {
  if (i % 2) continue;
  const given = await crowd.parent.post('/api/parent/child-lessons/give', { lessonId: lesson.lessonId, version: lesson.version, sha256: lesson.sha256, childIds: crowd.children });
  assert.equal(given.status, 200, JSON.stringify(given.json));
}
const large = await counted(big, () => crowd.parent.get(VIEW));
measured('60 made-up lessons, 4 children, 120 given', large);
assert.equal(large.reply.json.lessons.reduce((n, l) => n + l.children.length, 0), 120);
assert.ok(large.statements <= second.statements + 2, `the statements do not grow with the catalogue once its places are known (${large.statements} against ${second.statements})`);

say(`\nCurriculum check against the real lessons passed: ${view.lessons.length} lessons in order.`);
