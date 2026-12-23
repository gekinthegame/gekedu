// The operator's lesson list says which game each lesson names (AG-09): the Games screen lists a
// game's lessons by it, so that a game can be played with a lesson before either is released.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSON, L, importLessons, versioned } from '../helpers/lesson-library.mjs';
import { GAME, drafts, named } from '../helpers/game-library.mjs';

test('AG-09: the operator list and one lesson name the game the lesson file names, and null for a lesson without one', async () => {
  const { db, desk } = await drafts();
  // Version 2 of the same lesson, as the lesson helper writes it, names no game.
  assert.deepEqual((await importLessons(db, [versioned(2)])).problems, []);
  const { lessons } = (await desk.get('/api/operator/lessons')).json;
  assert.deepEqual(lessons.map((lesson) => [lesson.version, lesson.hasGame]).sort(), [[1, true], [2, false]]);
  for (const lesson of lessons) assert.equal(lesson.game === null, !lesson.hasGame, lesson.lessonId);
  const withGame = lessons.find((lesson) => lesson.lessonId === LESSON && lesson.version === 1);
  const stored = named(db);
  assert.deepEqual([withGame.game.gameId, withGame.game.version, withGame.game.manifestSha256], [GAME, stored.version, stored.manifestSha256]);
  assert.deepEqual(Object.keys(withGame.game).sort(), ['gameId', 'itemTypes', 'manifestSha256', 'roles', 'version']);
  assert.deepEqual((await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.game, withGame.game);
});

test('AG-09: the operator is told each practice stage of a lesson with a game, by name and parts, and never a check', async () => {
  const { db, desk } = await drafts();
  assert.deepEqual((await importLessons(db, [versioned(2)])).problems, []);
  const { lessons } = (await desk.get('/api/operator/lessons')).json;
  const withGame = lessons.find((lesson) => lesson.version === 1);
  assert.deepEqual(withGame.stages, [{ name: 'stage-1', roles: ['main', 'bonus'] }, { name: 'stage-2', roles: ['main'] }]);
  for (const stage of withGame.stages) {
    assert.deepEqual(Object.keys(stage).sort(), ['name', 'roles']);
    assert.ok(typeof stage.name === 'string' && stage.name !== '' && stage.roles.length >= 1 && new Set(stage.roles).size === stage.roles.length);
    assert.ok(stage.roles.every((role) => withGame.game.roles.includes(role)), 'every part of a stage is one the pinned game plays');
  }
  assert.deepEqual(lessons.find((lesson) => lesson.version === 2).stages, [], 'a lesson without a game has no stage to play');
  assert.deepEqual((await desk.get(`/api/operator/lessons/${L}/1`)).json.lesson.stages, withGame.stages);
});
