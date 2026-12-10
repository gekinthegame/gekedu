// The plain-value part of a child's worksheet page (site/js/worksheet-answers.js; docs/LESSON_FORMAT_L3.md
// check A10): what a draft says, what the child is told, and that every answer the page makes is one
// the server's marking rules take as an answer. The lesson is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerOf, draftFrom, draftOfAnswer, emptyDraft, feedbackFor, sameValue, SHORT_EXPLANATION } from '../../site/js/worksheet-answers.js';
import { baseLesson } from '../helpers/lesson-fixture.mjs';
import { TYPES } from '../../tools/lesson/marking.mjs';

const { lesson, key } = baseLesson();
const q = (id) => lesson.questions.find((question) => question.id === id);
/** What a child types for each question of the TEST worksheet to get it right. */
const TYPED = {
  'w-gp1': { number: '26' },
  'w-gp2': { fields: { lower: '50', upper: '60', sum: '8 + 7 = 15', words: 'fifty-three' } },
  'w-ip1': { option: 'o2' },
  'w-ip2': { options: ['o1', 'o3'] },
  'w-ip3': { words: 'three hundred forty-five' },
  'w-ip4': { number: ' 37 ' },
  'w-ip5': { hundreds: '2', tens: '3', ones: '4' },
  'w-ae1': { number: '40', text: 'TEST WORDS: 43 is closer to 40.' },
  'w-ext1': { text: 'TEST WORDS' },
};

test('A10: an empty draft asks the child to answer first, for every kind of question, and is never sent', () => {
  for (const id of Object.keys(TYPED)) {
    const read = answerOf(q(id), emptyDraft(q(id)));
    assert.ok(typeof read.problem === 'string' && read.problem.length > 0 && !('answer' in read), id);
  }
  assert.equal(answerOf(q('w-gp1'), { number: 'two' }).problem, 'Use whole numbers only, like 40.');
  assert.equal(answerOf(q('w-gp1'), { number: '260' }).problem, 'Use whole numbers only, like 40.', 'more digits than the box takes');
  assert.equal(answerOf(q('w-gp2'), { fields: { lower: '50', upper: '', sum: 'x', words: 'y' } }).problem, 'Fill in every box first.');
  assert.equal(answerOf(q('w-ae1'), { number: '40', text: ' ' }).problem, 'Now write a sentence that explains how you know.');
  assert.match(answerOf({ type: 'TEST-unknown', data: {} }, {}).problem, /cannot be answered on the screen/);
});

test('A10: every answer the page makes is one the marking rules take, and the right one is marked right', () => {
  for (const [id, typed] of Object.entries(TYPED)) {
    const { answer } = answerOf(q(id), draftFrom(q(id), typed));
    const marked = TYPES[q(id).type].mark(q(id), key.entries[id], answer);
    assert.equal(marked.ok, true, `${id}: ${JSON.stringify(answer)} is an answer of its kind`);
    if (marked.marked) assert.equal(marked.correct, true, id);
    assert.deepEqual(answerOf(q(id), draftOfAnswer(q(id), answer)).answer, answer, `${id}: an answer shown again in the boxes reads back as itself`);
  }
});

test('A10: a saved draft that is damaged or from another shape cannot break the boxes', () => {
  assert.deepEqual(draftFrom(q('w-gp1'), null), { number: '' });
  assert.deepEqual(draftFrom(q('w-gp1'), { number: 26, extra: 'x' }), { number: '' }, 'only text that was typed is put back');
  assert.deepEqual(draftFrom(q('w-gp2'), { fields: { lower: '5', other: 'x' } }).fields, { lower: '5', upper: '', sum: '', words: '' });
  assert.deepEqual(draftFrom(q('w-ip1'), { option: 'o9' }), { option: null }, 'an option the question does not offer');
  assert.deepEqual(draftFrom(q('w-ip2'), { options: ['o3', 'o9', 'o1'] }), { options: ['o1', 'o3'] }, "in the lesson's order");
  assert.deepEqual(draftFrom(q('w-ip2'), { options: 'o1' }), { options: [] });
  assert.equal(sameValue({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }), true);
  assert.equal(sameValue({ options: ['o1', 'o3'] }, { options: ['o3', 'o1'] }), false, 'the order of a list counts');
});

test('A10: what the child is told never holds an answer, and names the boxes to look at again', () => {
  const said = [
    [feedbackFor(q('w-gp1'), { result: 'right' }, { number: 26 }), true, 'Correct.'],
    [feedbackFor(q('w-gp1'), { result: 'wrong' }, { number: 27 }), false, 'Not yet. Try again.'],
    [feedbackFor(q('w-gp2'), { result: 'wrong', wrongFields: ['upper', 'sum'] }, {}), false, 'Not yet. Look again at: TEST LABEL: the ten above; TEST LABEL: an addition for 8 and 7.'],
    [feedbackFor(q('w-ip2'), { result: 'wrong' }, {}), false, 'Not yet. Check each choice again: some may be missing, and some may not belong.'],
    [feedbackFor(q('w-ext1'), { result: 'kept' }, { text: 'x' }), true, 'Saved for your grown-up to read.'],
    [feedbackFor(q('w-ae1'), { result: 'wrong' }, { number: 50, text: 'x' }), false, 'Not yet. Look at the number again. Your words are saved for your grown-up.'],
    [feedbackFor(q('w-ae1'), { result: 'right' }, { number: 40, text: 'x'.repeat(SHORT_EXPLANATION - 1) }), true, 'The number is right. Now write a sentence that explains how you know.'],
    [feedbackFor(q('w-ae1'), { result: 'right' }, { number: 40, text: 'x'.repeat(SHORT_EXPLANATION) }), true, 'The number is right. Your explanation is saved for a grown-up to read.'],
  ];
  for (const [told, good, text] of said) assert.deepEqual(told, { good, text });
});
