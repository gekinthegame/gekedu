// What a figure's description must say, held to the figure's own data (Codex's re-audit of L1:
// L1-I2, L1-R1). Every figure and description here is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import { figureDescriptionProblems } from '../../tools/lesson/figures.mjs';

function said(figure) {
  const out = [];
  figureDescriptionProblems((message) => out.push(message), 'TEST', figure);
  return out.join(' | ');
}
const line = (at, description, more = {}) => ({ kind: 'number-line', min: 0, max: 100, step: 10, labels: [0, 50, 100], point: { name: 'P', at }, description: `TEST DESCRIPTION: a line from 0 to 100. ${description}`, ...more });
const frames = (list, description) => ({ kind: 'ten-frames', frames: list.map(([filled, ringed]) => ({ filled, ringed })), description: `TEST DESCRIPTION: ${description}` });

test('L1-I2: a point is placed by count, size, side and a drawn number, all true together', () => {
  const right = [
    'Point P is six ten-unit jumps to the right of 0.',
    'Point P is 6 jumps of 10 to the right of 0.',
    'Point P is six jumps of ten each right of 0.',
    'Point P is one jump of 10 after 50.',
    'Point P is 4 ten-unit jumps to the left of 100.',
    'Point P sits four jumps of 10 before 100.',
    'Point P is 10 jumps of 1 to the right of 50.',
  ];
  for (const words of right) assert.equal(said(line(60, words)), '', words);
  assert.equal(said(line(50, 'Point P is at 50.')), '');
  assert.equal(said(line(100, 'Point P is on 100.')), '');
  for (const end of ['Point P is at 60', 'Point P is at 60.', 'Point P is at 60; it is a dot.', 'Point P is at 60! It is a dot.', 'Point P is at 60. It is at the 6th mark.', 'point P is at 60.', 'The line has a point. Point P sits at 60.']) assert.equal(said(line(60, end)), '', end);
  assert.equal(said(line(26, 'Point P is six jumps right of 20.', { min: 20, max: 30, step: 1, labels: [20, 30], description: 'TEST DESCRIPTION: a line from 20 to 30. Point P is six jumps right of 20.' })), '');
});

test('L1-I2: a place that is missing, loose or untrue is refused', () => {
  const missing = ['A dot is six ten-unit jumps to the right of 0.', 'The dot is at 60.'];
  for (const words of missing) assert.match(said(line(60, words)), /must name point P and say where it sits/, words);
  const untrue = [
    'Point P is six one-unit jumps to the right of 0.',
    'Point P is six jumps to the right of 0.',
    'Point P is five ten-unit jumps to the right of 0.',
    'Point P is six ten-unit jumps to the left of 0.',
    'Point P is 2 jumps of 10 to the right of 40.',
    'Point P is 6 ten-unit jumps of 10 to the right of 0.',
    'Point P is at 50.',
    'A dot called P is on the line.',
    'A dot is six ten-unit jumps to the right of 0, called P.',
    'Point P.',
    'It is false that Point P is at 60.',
    'Counterpoint P is at 60.',
    'Here Point P is at 60.',
    'So: Point P is at 60.',
    'Point P is at 60. It is not true that point P is at 60.',
    'Point P is at 60. P is at 70.',
    'Point P is at 60. POINT P sits elsewhere.',
    'Point P is at 60. The point p is at 70.',
    'Point P is at 60. Point P is at 60? No.',
    'Point P is at 60?',
    'Point P is on the line.',
    'Point P is on a line from 0 to 100.',
    'Point P is near 50.',
    'Point P is at 60.5.',
    'Point P is at 60,5.',
    'Point P is at 060.',
    'Point P is at 60 and a half.',
    'Point P is at 60, more or less.',
    'Point P is at 60½.',
    'Point P is at -60.',
    'Point P is 6.5 jumps of 10 to the right of 0.',
    'Point P is 6 jumps of 10.5 to the right of 0.',
    'Point P is 1 jump of 10 to the right of 50.5.',
    'Point P is 6 jumps of 10 to the right of 0.0.',
    'Point P is some jumps right of 0.',
    'Point P is six ten-unit jumps to the right of 0. Point P is at 6.',
  ];
  for (const words of untrue) assert.match(said(line(60, words)), /is not a true placing in one of the two forms/, words);
});

test('L1-R1: each ten-frame is named and given its own two counts', () => {
  const right = [
    [[[8, 2], [4, 0]], 'Two ten-frames. First frame: 8 filled dots and 2 ringed dots. Second frame: 4 filled dots.'],
    [[[8, 2], [4, 0]], 'Two ten-frames. Frame 1 has eight filled and two ringed. Frame 2 has 4 filled and 0 ringed.'],
    [[[8, 0], [4, 2]], 'Two ten-frames. First frame: 8 filled dots. Second frame: 4 filled dots and 2 ringed dots.'],
    [[[0, 3], [10, 0], [0, 0]], 'Three ten-frames. First ten-frame: 3 ringed dots. Second ten-frame: 10 filled dots. Third ten-frame: empty.'],
    [[[7, 0]], 'One ten-frame with 7 filled dots.'],
    [[[7, 3]], 'One ten-frame. First frame: 7 filled dots and 3 ringed dots.'],
  ];
  for (const [list, words] of right) assert.equal(said(frames(list, words)), '', words);
});

test('L1-R1: counts on the wrong frame, or on no frame, are refused', () => {
  const wrong = [
    [[[8, 2], [4, 0]], 'Two ten-frames. First frame: 8 filled dots. Second frame: 4 filled dots and 2 ringed dots.', /frame 1 has 2 ringed dots/],
    [[[8, 0], [4, 2]], 'Two ten-frames. First frame: 8 filled dots and 2 ringed dots. Second frame: 4 filled dots.', /frame 1 has 0 ringed dots/],
    [[[8, 2], [4, 0]], 'Two ten-frames. First frame: 4 filled dots and 2 ringed dots. Second frame: 8 filled dots.', /frame 1 has 8 filled dots/],
    [[[8, 2], [4, 0]], 'Two ten-frames. 8 filled, 2 ringed, 4 filled.', /must name each frame once, in order/],
    [[[8, 2], [4, 0]], 'Two ten-frames. First frame: 8 filled dots and 2 ringed dots. First frame: 4 filled dots.', /must name each frame once, in order/],
    [[[8, 2], [4, 0]], 'Two ten-frames with 8 filled dots. First frame: 8 filled dots and 2 ringed dots. Second frame: 4 filled dots.', /gives a count of dots before it names a frame/],
    [[[8, 2], [0, 0]], 'Two ten-frames. First frame: 8 filled dots and 2 ringed dots. Second frame: nothing to add.', /frame 2 has no dots/],
    [[[8, 2]], 'One ten-frame with 8 filled dots, 2 ringed dots and 1 filled dot.', /frame 1 has 8 filled dots/],
  ];
  for (const [list, words, expect] of wrong) assert.match(said(frames(list, words)), expect, words);
});
