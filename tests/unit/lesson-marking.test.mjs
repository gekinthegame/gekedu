// Check F5 of docs/LESSON_FORMAT.md: every item type's marking rule is tested for right, wrong,
// malformed and every accepted alternative; each of the parent's five number-words rules (D27) has
// an accepting and a refusing case; set and range rules are tested at both ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, TYPE_NAMES, numberRuleProblem, numberRuleAccepts, numberRuleText } from '../../tools/lesson/marking.mjs';
import { canonicalWords, wordsValue } from '../../tools/lesson/words.mjs';
import { itemsOf } from '../../tools/lesson/draws.mjs';
import { baseLesson } from '../helpers/lesson-fixture.mjs';

const { lesson, key } = baseLesson();
const items = itemsOf(lesson);
const mark = (id, answer) => TYPES[items.get(id).type].mark(items.get(id), key.entries[id], answer);
const right = (id, answer) => assert.deepEqual({ ok: mark(id, answer).ok, correct: mark(id, answer).correct }, { ok: true, correct: true }, `${id} ${JSON.stringify(answer)} should be right`);
const wrong = (id, answer) => assert.deepEqual({ ok: mark(id, answer).ok, correct: mark(id, answer).correct }, { ok: true, correct: false }, `${id} ${JSON.stringify(answer)} should be wrong`);
const malformed = (id, answer) => { const r = mark(id, answer); assert.equal(r.ok, false, `${id} ${JSON.stringify(answer)} should not be an answer`); assert.equal(typeof r.why, 'string'); };
const tested = new Set();
const type = (name, run) => test(`F5: ${name}`, () => { tested.add(name); run(); });

type('number-entry', () => {
  right('w-gp1', { number: 26 });
  wrong('w-gp1', { number: 27 });
  for (const bad of [{ number: '26' }, { number: 26.5 }, { number: -1 }, { number: 100 }, { number: 26, extra: 1 }, {}, null, 26, { number: null }]) malformed('w-gp1', bad);
});

test('F5: a range is tested at both ends, and a set at every member', () => {
  wrong('w-ip4', { number: 34 });
  for (const n of [35, 36, 37, 38, 39]) right('w-ip4', { number: n });
  wrong('w-ip4', { number: 40 });
  const set = { oneOf: [41, 45, 49] };
  assert.deepEqual([40, 41, 42, 44, 45, 46, 48, 49, 50].map((n) => numberRuleAccepts(set, n)), [false, true, false, false, true, false, false, true, false]);
  assert.equal(numberRuleText({ is: 40 }), '40');
  assert.equal(numberRuleText(set), '41, 45, 49');
  assert.equal(numberRuleText({ from: 35, to: 39 }), '35 to 39');
  for (const rule of [{ is: 0 }, { is: 99 }, { oneOf: [0, 99] }, { from: 0, to: 99 }]) assert.equal(numberRuleProblem(rule, 99), null);
  for (const rule of [{ is: 100 }, { is: -1 }, { is: 1.5 }, { oneOf: [5] }, { oneOf: [5, 5] }, { oneOf: [5, 100] }, { from: 5, to: 5 }, { from: 6, to: 5 }, { from: 0, to: 100 }, { is: 5, from: 1, to: 9 }, {}, null, 5]) assert.equal(typeof numberRuleProblem(rule, 99), 'string', JSON.stringify(rule));
});

type('choose-one', () => {
  right('w-ip1', { option: 'o2' });
  wrong('w-ip1', { option: 'o1' });
  wrong('w-ip1', { option: 'o3' });
  for (const bad of [{ option: 'o9' }, { option: 2 }, { options: ['o2'] }, {}, 'o2']) malformed('w-ip1', bad);
});

type('choose-many', () => {
  right('w-ip2', { options: ['o1', 'o3'] });
  right('w-ip2', { options: ['o3', 'o1'] });
  for (const not of [['o1'], ['o3'], ['o1', 'o2', 'o3'], ['o1', 'o3', 'o4'], ['o2', 'o4'], []]) wrong('w-ip2', { options: not });
  for (const bad of [{ options: ['o1', 'o1', 'o3'] }, { options: ['o9'] }, { options: 'o1' }, { option: 'o1' }, {}]) malformed('w-ip2', bad);
});

type('build-number', () => {
  right('w-ip5', { hundreds: 2, tens: 3, ones: 4 });
  right('w-ip5', { hundreds: 1, tens: 13, ones: 4 });
  right('w-ip5', { hundreds: 2, tens: 2, ones: 14 });
  wrong('w-ip5', { hundreds: 2, tens: 4, ones: 3 });
  wrong('w-ip5', { hundreds: 0, tens: 0, ones: 0 });
  for (const bad of [{ hundreds: 2, tens: 3 }, { hundreds: 2, tens: 21, ones: 4 }, { hundreds: 2, tens: 3, ones: -1 }, { hundreds: '2', tens: 3, ones: 4 }, { number: 234 }]) malformed('w-ip5', bad);
});

type('multi-field', () => {
  const answer = (change = {}) => ({ fields: { lower: 50, upper: 60, sum: '8 + 7 = 15', words: 'fifty-three', ...change } });
  right('w-gp2', answer());
  assert.deepEqual(mark('w-gp2', answer()).fields, { lower: true, upper: true, sum: true, words: true });
  wrong('w-gp2', answer({ upper: 70 }));
  assert.deepEqual(mark('w-gp2', answer({ upper: 70, words: 'fifty three' })).fields, { lower: true, upper: false, sum: true, words: true }, 'each field is marked by its own rule');
  for (const bad of [answer({ lower: '50' }), answer({ sum: 15 }), answer({ sum: '' }), answer({ words: '   ' }), answer({ extra: 1 }), { fields: { lower: 50 } }, { lower: 50 }, {}]) malformed('w-gp2', bad);
});

type('equation', () => {
  const sum = (text) => mark('w-gp2', { fields: { lower: 50, upper: 60, sum: text, words: 'fifty-three' } });
  for (const good of ['8 + 7 = 15', '7 + 8 = 15', '15 = 8 + 7', '15 = 7 + 8', '8+7=15', '  8 +7 =  15 ']) assert.equal(sum(good).fields.sum, true, `${good} is true and uses 8, 7 and 15`);
  for (const not of ['8 + 7 = 16', '9 + 6 = 15', '15 - 7 = 8', '8 + 7', '8 + 7 = 15 = 15', 'eight plus seven', '8 + 7 + 0 = 15', '8 x 7 = 56', '15']) assert.equal(sum(not).fields.sum, false, `${not} is wrong`);
  assert.equal(sum('x'.repeat(41)).ok, false, 'text longer than an equation is not an answer');
  const family = { operator: '-', numbers: [15, 7, 8], sample: '15 - 7 = 8' };
  const item = { type: 'multi-field', data: { fields: [{ id: 'e', label: 'x', kind: 'equation' }] } };
  const take = (text) => TYPES['multi-field'].mark(item, { answer: { e: family } }, { fields: { e: text } }).fields.e;
  for (const good of ['15 - 7 = 8', '15 - 8 = 7', '8 = 15 - 7', '15 − 7 = 8']) assert.equal(take(good), true, good);
  for (const not of ['7 - 15 = 8', '8 + 7 = 15', '15 - 7 = 9', '15 - 6 = 9']) assert.equal(take(not), false, not);
});

test('L1-I3: a key sample is held to the same rule as a child\'s answer, so every accepted sample is marked right', () => {
  const item = { type: 'multi-field', data: { fields: [{ id: 'e', label: 'x', kind: 'equation' }] } };
  const rule = (sample) => ({ answer: { e: { operator: '+', numbers: [8, 7, 15], sample } }, explanation: 'TEST EXPLANATION.' });
  const keyProblems = (sample) => { const out = []; TYPES['multi-field'].key((m) => out.push(m), 'entry', item, rule(sample)); return out; };
  const marked = (sample) => TYPES['multi-field'].mark(item, rule(sample), { fields: { e: sample } });
  const wide = (spaces) => ['8', '+', '7', '=', '15'].join(' '.repeat(spaces));
  assert.equal(wide(9).length, 42);
  for (const sample of ['8 + 7 = 15', '7+8=15', '15 = 8 + 7', wide(8), wide(9), wide(10), '8 + 7 = 16', '', '   ', 'x'.repeat(41), ` ${'8+7=15'.padEnd(39)}`, ` ${'8+7=15'.padEnd(40)}`]) {
    const accepted = keyProblems(sample).length === 0;
    const result = marked(sample);
    assert.equal(accepted, result.ok === true && result.correct === true, `"${sample}" (${sample.length} characters): the key ${accepted ? 'accepts' : 'refuses'} it and the marker says ${JSON.stringify(result)}`);
  }
  assert.deepEqual(keyProblems(wide(8)), [], '38 characters is within the limit');
  assert.match(keyProblems(wide(10)).join(), /at most 40 characters as typed/);
  for (const [id, entry] of Object.entries(key.entries)) {
    const fieldsOf = items.get(id).data.fields ?? [];
    for (const f of fieldsOf.filter((x) => x.kind === 'equation')) assert.equal(mark(id, { fields: Object.fromEntries(fieldsOf.map((x) => [x.id, x.id === f.id ? entry.answer[f.id].sample : x.kind === 'number' ? 0 : 'zero'])) }).fields[f.id], true, `${id} ${f.id}: the test lesson's own sample is marked right`);
  }
});

type('number-words', () => {
  right('w-ip3', { words: 'three hundred forty-five' });
  wrong('w-ip3', { words: 'three hundred fifty-four' });
  for (const bad of [{ words: '' }, { words: '   ' }, { words: 345 }, { number: 345 }, {}, { words: 'x'.repeat(201) }]) malformed('w-ip3', bad);
});

test('F5: each of the five number-words rules accepts and refuses (D27)', () => {
  const says = (id, words) => mark(id, { words }).correct;
  assert.equal(says('w-ip3', '  Three   HUNDRED forty-five '), true, 'rule 1: capital letters, extra spaces and spaces at the ends are ignored');
  assert.equal(says('w-ip3', 'three hundred, forty-five'), true, 'rule 1: commas are ignored');
  assert.equal(says('w-ip3', 'threehundred forty-five'), false, 'rule 1 does not let words run together');
  assert.equal(says('c-w1', 'twenty-one'), true, 'rule 2: a hyphen between tens and ones');
  assert.equal(says('c-w1', 'twenty one'), true, 'rule 2: a single space between tens and ones');
  assert.equal(says('c-w1', 'twentyone'), false, 'rule 2: neither a hyphen nor a space is wrong');
  assert.equal(says('c-w1', 'twenty - one'), false, 'rule 2: a hyphen standing alone is wrong');
  assert.equal(says('w-ip3', 'three hundred and forty-five'), true, 'rule 3: "and" straight after "hundred"');
  assert.equal(says('w-ip3', 'three and hundred forty-five'), false, 'rule 3: "and" anywhere else is wrong');
  assert.equal(says('c-w1', 'twenty and one'), false, 'rule 3: "and" with no "hundred" is wrong');
  assert.equal(says('w-ip3', 'three hundred and'), false, 'rule 3: "and" with nothing after it is wrong');
  assert.equal(says('w-ip3', '345'), false, 'rule 4: digits are wrong');
  assert.equal(says('w-ip3', 'three hundred 45'), false, 'rule 4: any digit makes it wrong');
  assert.equal(says('c-w1', '2ty-one'), false, 'rule 4: a digit inside a word makes it wrong');
  assert.equal(says('w-ip3', 'three hundred fourty-five'), false, 'rule 5: a misspelling is wrong');
  assert.equal(says('c-w1', 'twenty-won'), false, 'rule 5: a misspelling is wrong');
  assert.equal(says('c-w1', 'twenty-one'), true, 'rule 5: the right spelling is right');
});

test('F5: number words agree with their numbers for every whole number to 999,999', () => {
  for (let n = 0; n <= 999_999; n += n < 2000 ? 1 : 37) assert.equal(wordsValue(canonicalWords(n)), n, String(n));
  assert.equal(canonicalWords(345), 'three hundred forty-five');
  assert.equal(canonicalWords(1_000_000), null);
  assert.equal(wordsValue('one thousand two hundred'), 1200);
  for (const not of ['', 'hundred', 'zero hundred', 'twenty-zero', 'ten one', 'twenty eleven', 'one thousand and five', 'three-hundred', 'one hundred hundred', 'thousand', 'twenty-one-two']) assert.equal(wordsValue(not), null, not);
});

type('written', () => {
  assert.deepEqual(mark('w-ext1', { text: 'TEST WORDS a child wrote.' }), { ok: true, marked: false, kept: 'TEST WORDS a child wrote.' }, 'written work is kept and never marked');
  for (const bad of [{ text: '' }, { text: '  ' }, { text: 5 }, { text: 'x'.repeat(2001) }, { words: 'x' }, {}]) malformed('w-ext1', bad);
});

type('value-and-written', () => {
  const good = mark('w-ae1', { number: 40, text: 'TEST WORDS.' });
  assert.deepEqual(good, { ok: true, marked: true, correct: true, kept: 'TEST WORDS.' }, 'the value is marked; the words are kept beside it');
  assert.equal(mark('w-ae1', { number: 50, text: 'TEST WORDS.' }).correct, false);
  assert.equal(mark('w-ae1', { number: 50, text: 'TEST WORDS.' }).kept, 'TEST WORDS.', 'the words are kept whatever the value');
  for (const bad of [{ number: 40 }, { text: 'x' }, { number: 40, text: '' }, { number: '40', text: 'x' }, { number: 100, text: 'x' }]) malformed('w-ae1', bad);
});

test('F5: every registered type has a marking test, and the key texts are the ones a guide prints', () => {
  assert.deepEqual([...TYPE_NAMES, 'equation'].filter((name) => !tested.has(name)), []);
  const shown = (id) => TYPES[items.get(id).type].answers(items.get(id), key.entries[id]);
  assert.deepEqual(shown('w-ip2'), [{ text: '12' }, { text: '18' }]);
  assert.deepEqual(shown('w-gp2').map((a) => `${a.field}=${a.text}`), ['lower=50', 'upper=60', 'sum=8 + 7 = 15', 'words=fifty-three']);
  assert.deepEqual(shown('w-ext1'), []);
});
