// Check F8 of docs/LESSON_FORMAT.md (section 3.8): which questions one sitting is dealt. Each pool
// is shuffled once for the sitting and its draws take separate slices, so nothing repeats; the
// same lesson version and seed always rebuild the same sitting. The refusals of F8 (overlap,
// capacity, duplicate rows, check questions used elsewhere) are in lesson-format.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dealSitting, poolOrder, sittingsOf, DRAW_METHOD } from '../../tools/lesson/draws.mjs';
import { baseLesson, checked } from '../helpers/lesson-fixture.mjs';

const SEEDS = 5000;
const HASH = 'a'.repeat(64);
const eight = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'];
const lessonOf = (pools) => ({ pools });
const stageOf = (draws) => ({ kind: 'stage', name: 'stage-1', draws });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

test('F8: a pool of 8 drawn 4 and 4 gives all eight once, in every one of several thousand sittings', () => {
  const lesson = lessonOf({ p: eight });
  const stage = stageOf([{ pool: 'p', count: 4 }, { pool: 'p', count: 4 }]);
  const orders = new Set();
  for (let i = 0; i < SEEDS; i += 1) {
    const [first, second] = dealSitting(lesson, HASH, stage, `seed-${i}`);
    assert.equal(first.length, 4);
    assert.equal(second.length, 4);
    assert.deepEqual([...first, ...second].sort(), eight, `seed-${i}: every member once`);
    assert.ok(same(dealSitting(lesson, HASH, stage, `seed-${i}`), [first, second]), `seed-${i}: rebuilding gives each segment the same questions in the same order`);
    orders.add(first.join());
  }
  assert.ok(orders.size > 1000, `the seed decides the draw (${orders.size} different first segments)`);
});

test('F8: a pool of 8 drawn 3 and 3 gives six different questions, none in both segments', () => {
  const lesson = lessonOf({ p: eight });
  const stage = stageOf([{ pool: 'p', count: 3 }, { named: ['x1'] }, { pool: 'p', count: 3 }]);
  for (let i = 0; i < SEEDS; i += 1) {
    const [first, named, second] = dealSitting(lesson, HASH, stage, `seed-${i}`);
    assert.deepEqual(named, ['x1']);
    assert.equal(new Set([...first, ...second]).size, 6, `seed-${i}`);
    assert.ok(first.every((id) => !second.includes(id)), `seed-${i}: no identity in two segments`);
    assert.ok(same(dealSitting(lesson, HASH, stage, `seed-${i}`), [first, named, second]), `seed-${i}: rebuilt the same`);
  }
});

test('F8: two pools drawn in turn each keep their own place', () => {
  const lesson = lessonOf({ p: eight, r: eight.map((id) => `r-${id}`) });
  const stage = stageOf([{ pool: 'p', count: 3 }, { pool: 'r', count: 2 }, { pool: 'p', count: 5 }, { pool: 'r', count: 6 }]);
  for (let i = 0; i < 1000; i += 1) {
    const dealt = dealSitting(lesson, HASH, stage, `seed-${i}`);
    assert.deepEqual(dealt.map((d) => d.length), [3, 2, 5, 6]);
    assert.equal(new Set(dealt.flat()).size, 16, `seed-${i}: all sixteen once`);
  }
});

test('F8: the invented lesson never repeats an identity in a stage or a check, over several thousand seeds', () => {
  const read = checked();
  assert.equal(read.problems.length, 0);
  for (const sitting of sittingsOf(read.lesson)) {
    for (let i = 0; i < SEEDS; i += 1) {
      const dealt = dealSitting(read.lesson, read.identity, sitting, `seed-${i}`).flat();
      assert.equal(new Set(dealt).size, dealt.length, `${sitting.kind} ${sitting.name} seed-${i}`);
      assert.ok(dealt.every((identity) => read.items.has(identity)));
    }
  }
  const stage = sittingsOf(read.lesson)[0];
  const once = dealSitting(read.lesson, read.identity, stage, 'seed-1');
  assert.deepEqual(once.map((d) => d.length), [1, 4, 1, 4], 'a pool that exactly meets the count yields every member once');
  assert.deepEqual([...once[1], ...once[3]].sort(), [...read.lesson.pools['game-pool']].sort());
});

test('F8, same version: the same lesson version and seed give the same questions in the same order', () => {
  const { lesson } = baseLesson();
  const mastery = sittingsOf(lesson).find((s) => s.name === 'mastery');
  const first = dealSitting(lesson, HASH, mastery, 'seed-1');
  assert.deepEqual(dealSitting(structuredClone(lesson), HASH, mastery, 'seed-1'), first);
  assert.notDeepEqual(dealSitting(lesson, HASH, mastery, 'seed-2'), first, 'another seed is another sitting');
  const review = sittingsOf(lesson).find((s) => s.name === 'review');
  assert.notDeepEqual(dealSitting(lesson, HASH, review, 'seed-1')[0], first[0].slice(0, 4), 'the review shuffles the shared pool for itself');
});

test('F8, different versions: a retyped pool is another version; a sitting begun on the earlier one still rebuilds from it', () => {
  const earlier = checked();
  const later = checked((f) => { f.lesson.pools['check-pool'].reverse(); });
  assert.notEqual(later.identity, earlier.identity, 'retyping the pool changed the folder, so it is another lesson version (F9)');
  const mastery = (read) => sittingsOf(read.lesson).find((s) => s.name === 'mastery');
  const begun = dealSitting(earlier.lesson, earlier.identity, mastery(earlier), 'seed-1');
  assert.deepEqual(dealSitting(earlier.lesson, earlier.identity, mastery(earlier), 'seed-1'), begun, 'the earlier sitting rebuilds from its own version');
  assert.deepEqual(dealSitting(later.lesson, earlier.identity, mastery(later), 'seed-1'), begun, 'the order a pool was typed in is not what decides the draw; the version\'s hash is');
  let differs = 0;
  for (let i = 0; i < 200; i += 1) if (!same(dealSitting(later.lesson, later.identity, mastery(later), `seed-${i}`), dealSitting(earlier.lesson, earlier.identity, mastery(earlier), `seed-${i}`))) differs += 1;
  assert.ok(differs > 190, `the later version is not required to draw the same, and does not (${differs} of 200 differ)`);
});

test('the dealing method is frozen for format 1: a known lesson hash and seed always give this order', () => {
  assert.equal(DRAW_METHOD, 'gek-lesson-draw/1');
  const order = poolOrder({ lessonHash: HASH, sitting: { kind: 'stage', name: 's1' }, pool: 'p', seed: 'seed-1', members: [...eight].reverse() });
  assert.deepEqual(order, ['q7', 'q5', 'q8', 'q1', 'q6', 'q4', 'q3', 'q2']);
  const other = (change) => poolOrder({ lessonHash: HASH, sitting: { kind: 'stage', name: 's1' }, pool: 'p', seed: 'seed-1', members: eight, ...change }).join();
  for (const change of [{ lessonHash: 'b'.repeat(64) }, { sitting: { kind: 'check', name: 's1' } }, { sitting: { kind: 'stage', name: 's2' } }, { pool: 'r' }, { seed: 'seed-2' }]) {
    assert.notEqual(other(change), order.join(), `${JSON.stringify(change)} is part of what fixes the order`);
  }
});

test('every order of a small pool comes up about equally often', () => {
  const counts = new Map();
  for (let i = 0; i < 24000; i += 1) {
    const order = poolOrder({ lessonHash: HASH, sitting: { kind: 'check', name: 'mastery' }, pool: 'p', seed: `s${i}`, members: ['a', 'b', 'c', 'd'] }).join('');
    counts.set(order, (counts.get(order) ?? 0) + 1);
  }
  assert.equal(counts.size, 24);
  for (const [order, n] of counts) assert.ok(n > 850 && n < 1150, `${order} came up ${n} times of 24000 (about 1000 expected)`);
});

test('a sitting that could repeat or run out is never dealt', () => {
  const lesson = lessonOf({ p: eight });
  assert.throws(() => dealSitting(lesson, HASH, stageOf([{ pool: 'p', count: 5 }, { pool: 'p', count: 4 }]), 'seed-1'), /pool p ran out/);
  assert.throws(() => dealSitting(lesson, HASH, stageOf([{ named: ['q1'] }, { pool: 'p', count: 8 }]), 'seed-1'), /q1 would be asked twice/);
  for (const seed of ['', 'x'.repeat(81), 5, null]) assert.throws(() => dealSitting(lesson, HASH, stageOf([{ pool: 'p', count: 1 }]), seed), /needs a seed/);
});
