// Check F10 of docs/LESSON_FORMAT.md: the reading sheet lists every question a child could meet
// with its answer rule and where it is used, every pool member and family row, each check's "asks
// N of M", the advisory list and the unmarked print text. It lists; it does not judge. Also the two
// commands themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { loadStandards } from '../../tools/lesson/check.mjs';
import { readingSheet, advisoryOf } from '../../tools/lesson/sheet.mjs';
import { checked, writeLesson, STANDIN } from '../helpers/lesson-fixture.mjs';
import { ROOT } from '../helpers/server.mjs';

const standards = loadStandards();
const sheetOf = (read) => readingSheet(read, standards.get(read.lesson.standard));
const run = (tool, ...args) => spawnSync(process.execPath, [path.join(ROOT, 'tools', tool), ...args], { cwd: ROOT, encoding: 'utf8' });
const rounding = (f) => {
  f.lesson.questions.push({ id: 'w-x1', type: 'number-entry', prompt: 'TEST QUESTION 10: Round 47 to the nearest ten.', hint: 'TEST HINT: is it 40 or 50?', data: { maxDigits: 2 }, figure: { kind: 'number-line', min: 40, max: 50, step: 1, labels: [40, 50], point: { name: 'Q', at: 47 }, description: 'TEST DESCRIPTION: a line from 40 to 50. Point Q is three jumps left of 50.' } });
  f.key.entries['w-x1'] = { answer: { is: 50 }, explanation: 'TEST EXPLANATION.' };
  f.lesson.worksheet.independent.push('w-x1');
};

test('F10: the sheet lists every question a child could meet, its answer rule and where it is used', () => {
  const read = checked();
  const sheet = sheetOf(read);
  for (const item of read.items.values()) {
    assert.ok(sheet.includes(`\n${item.identity}   [${item.type}]`), `${item.identity} is listed`);
    assert.ok(sheet.includes(`  prompt: ${item.prompt}`), `the prompt of ${item.identity} is shown`);
  }
  assert.match(sheet, /w-gp1 {3}\[number-entry\]\n {2}prompt: TEST QUESTION 1: What number is point P\?\n {2}hint: TEST HINT: count the jumps from 20\.\n {2}data: .*\n {2}figure: .*\n {2}answer rule: 26 .*\n {2}explanation: TEST EXPLANATION\.\n {2}used in: worksheet guided 1\n/);
  assert.match(sheet, /answer rule: 35 to 39 {3}\(as written in the key: \{"from":35,"to":39\}\)/, 'a range is shown as written');
  assert.match(sheet, /answer rule: lower: 50; upper: 60; sum: 8 \+ 7 = 15; words: fifty-three/);
  assert.match(sheet, /w-ext1 {3}\[written\]\n.*\n {2}answer: never marked; the parent reviews the child's words\n {2}the parent looks for: TEST GUIDE: names the two tens\./);
  assert.match(sheet, /g-fam\/r3 {3}\[number-entry\] {3}row of family g-fam\n {2}prompt: TEST GAME FAMILY: What is 10 more than 13\?\n(.*\n)* {2}used in: pool game-pool\n/, 'a family row is shown filled in, with its pool');
  assert.match(sheet, /used in: stage stage-2 \(by name\)/);
  assert.match(sheet, /c-m1 {3}\[choose-many\](.*\n)*? {2}used in: check mastery \(by name\)/);
  assert.match(sheet, /standard: math\/MA\.2\.NSO\.1\.4 {3}Round whole numbers/);
  assert.match(sheet, /It does not judge/);
});

test('F10: every pool member, each check\'s "asks N of M", and the unmarked print text are listed', () => {
  const read = checked();
  const sheet = sheetOf(read);
  assert.ok(sheet.includes(`  check-pool (12): ${read.lesson.pools['check-pool'].join(', ')}`));
  assert.ok(sheet.includes(`  game-pool (8): ${read.lesson.pools['game-pool'].join(', ')}`));
  assert.match(sheet, /check mastery: asks 8 of 14, pass mark 80% {3}\[6 from pool check-pool \| c-m1, c-w1\]/);
  assert.match(sheet, /check review: asks 5 of 13, pass mark 75%/);
  assert.match(sheet, /stage stage-1: asks 10 of 10 {3}\[main: g-n1 \| main: 4 from pool game-pool \| bonus: g-b1 \| main: 4 from pool game-pool\]/);
  const unmarked = sheet.slice(sheet.indexOf('PRINT TEXT THAT NO RULE COMPARES'));
  for (const text of ['print/student.html:', 'TEST STUDENT SHEET 1', 'TEST NAME LINE: ________', 'print/parent-guide.html:', 'TEST PARENT GUIDE']) assert.ok(unmarked.includes(text), `${text} is listed as unmarked`);
  assert.ok(!unmarked.includes('TEST QUESTION 1'), 'a compared part is not listed as unmarked');
  const hidden = sheetOf(checked(undefined, (x) => { x['print/student.html'] = x['print/student.html'].replace('<h1>', '<h1 title="TEST WORDS in an attribute">'); }));
  assert.match(hidden, /\[title\] TEST WORDS in an attribute/, 'words held in an attribute are listed too');
  assert.doesNotMatch(hidden, /\[aria-label\]/, 'a figure\'s description is compared, so it is not listed as unmarked');
  const retake = sheetOf(checked((f) => { f.lesson.checks.mastery.draws = [{ pool: 'check-pool', count: 12 }]; }));
  assert.match(retake, /check mastery: asks 12 of 12/, 'a retake that cannot be different shows as N of N');
});

test('F10 and section 5: an accepted answer in a prompt, hint or figure description is listed to read, never refused', () => {
  const read = checked(rounding);
  assert.equal(read.problems.length, 0, 'a rounding line labelled 50 whose answer is 50 is accepted');
  const advisory = advisoryOf(read);
  assert.deepEqual(advisory.filter((line) => line.startsWith('w-x1')), ['w-x1: the hint contains an accepted answer (50)', 'w-x1: the figure description contains an accepted answer (50)']);
  assert.ok(!advisory.some((line) => /^t-/.test(line)), 'worked examples show their answers on purpose and are not listed');
  assert.match(sheetOf(read), /TO READ IN CONTEXT \(advisory, never a refusal\)\n(.*\n)* {2}w-x1: the hint contains an accepted answer \(50\)/);
  const plain = advisoryOf(checked());
  assert.ok(!plain.some((line) => line.startsWith('w-gp1')), 'point P at 26 is drawn, not written: 26 is in no words of the question');
  const longer = checked((f) => { f.lesson.questions.find((q) => q.id === 'g-n1').prompt = 'TEST GAME QUESTION 1: What is 1 more than 40? (410 is not it.)'; });
  assert.ok(!advisoryOf(longer).some((line) => line.startsWith('g-n1')), '41 inside 410 is not a match');
});

test('L1-I4: the advisory knows every number a range accepts, not only its first 200', () => {
  const withPrompt = (n) => advisoryOf(checked((f) => {
    f.lesson.questions.push({ id: 'w-x2', type: 'number-entry', prompt: `TEST QUESTION 11: Write a number near ${n}.`, data: { maxDigits: 3 } });
    f.key.entries['w-x2'] = { answer: { from: 100, to: 500 }, explanation: 'TEST EXPLANATION.' };
    f.lesson.worksheet.independent.push('w-x2');
  })).filter((line) => line.startsWith('w-x2'));
  for (const n of [100, 299, 300, 301, 499, 500]) assert.deepEqual(withPrompt(n), [`w-x2: the prompt contains an accepted answer (${n})`], `${n} is accepted, so it is listed`);
  for (const n of [99, 501, 5000]) assert.deepEqual(withPrompt(n), [], `${n} is not accepted, so it is not listed`);
  const fields = advisoryOf(checked((f) => { f.lesson.questions.find((q) => q.id === 'w-gp2').prompt = 'TEST QUESTION 2: Fill in each box about 53. One of them is 60, and fifty-three is another.'; })).filter((line) => line.startsWith('w-gp2: the prompt'));
  assert.deepEqual(fields, ['w-gp2: the prompt contains an accepted answer (fifty-three)'], 'a field\'s words and numbers are both looked for');
});

test('npm run lesson:check accepts a folder and says what it read; it refuses a broken one by rule', () => {
  const dir = writeLesson();
  const broken = writeLesson((f) => { f.lesson.checks.mastery.draws[0].count = 5; });
  try {
    const ok = run('lesson-check.mjs', dir);
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /OK: lesson grade-2\/math\/test-lesson version 1/);
    assert.match(ok.stdout, /check mastery: asks 8 of 14/);
    assert.match(ok.stdout, /folder identity \(SHA-256\): [0-9a-f]{64}/);
    assert.match(ok.stdout, /note: The game bundle itself was not looked at/);
    const held = run('lesson-check.mjs', dir, '--bundle', STANDIN);
    assert.equal(held.status, 0, held.stderr);
    assert.doesNotMatch(held.stdout, /was not looked at/);
    const bad = run('lesson-check.mjs', broken);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /PROBLEM \[check-size\]: check mastery: asks 7 questions; it needs at least 8/);
    assert.match(bad.stderr, /1 problem\(s\)\. This folder is not a valid lesson version\./);
    assert.equal(run('lesson-check.mjs').status, 2);
    assert.equal(run('lesson-check.mjs', dir, '--bundle').status, 2);
    const sheet = run('lesson-sheet.mjs', dir);
    assert.equal(sheet.status, 0, sheet.stderr);
    assert.match(sheet.stdout, /^READING SHEET {3}grade-2\/math\/test-lesson version 1/);
    assert.match(sheet.stdout, /note: The game bundle itself was not looked at/);
    const beside = run('lesson-sheet.mjs', dir, '--bundle', STANDIN);
    assert.equal(beside.status, 0, beside.stderr);
    assert.doesNotMatch(beside.stdout, /was not looked at/, 'with the game beside it, the sheet says nothing was left out');
    const other = run('lesson-sheet.mjs', dir, '--bundle', dir);
    assert.deepEqual([other.status, other.stdout], [1, ''], 'a sheet is not printed for a lesson whose game is not the one given');
    assert.match(other.stderr, /PROBLEM \[game-bundle\]/);
    assert.equal(run('lesson-sheet.mjs', dir, '--bundle').status, 2);
    const none = run('lesson-sheet.mjs', broken);
    assert.equal(none.status, 1);
    assert.equal(none.stdout, '', 'a refused folder has no reading sheet');
    assert.match(none.stderr, /there is no reading sheet for it/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(broken, { recursive: true, force: true });
  }
});
