// The reader behind the readable reading sheet (site/js/sheet-read.js). Every sheet here is made
// from an invented TEST lesson by the real lesson checker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { readSheet, answersByField, chosenOptions } from '../../site/js/sheet-read.js';
import { sheetLines, linesFromRead } from '../helpers/sheet-lines.mjs';
import { lessonRoot, noGame, testKits, themed } from '../helpers/lesson-library.mjs';
import { checkedLessonFolders } from '../../tools/lib/lesson-folders.mjs';

function sheetsOf(changes, options) {
  const root = lessonRoot(...changes);
  try {
    const folders = checkedLessonFolders(root, options);
    assert.deepEqual(folders.flatMap((f) => f.problems), []);
    return folders.map((f) => f.sheet);
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test('S1 every line of a sheet comes back out of what the reader read, with and without a game', () => {
  for (const sheet of sheetsOf([() => {}, noGame])) {
    assert.deepEqual(linesFromRead(sheet), sheetLines(sheet));
    const read = readSheet(sheet);
    assert.ok(read.questions.length > 0 && read.teaching.length > 0 && read.sittings.length > 0);
    assert.deepEqual(read.questions.flatMap((q) => q.other), [], 'no question line went unrecognised');
    assert.ok(read.questions.every((q) => q.id && q.prompt && q.usedIn.length > 0));
    assert.ok(read.teaching.every((b) => b.section && b.kind));
  }
});

test('S2 a note about the theme is read as a note', () => {
  const kits = testKits({ requiresAccuracyReview: true });
  try {
    const [sheet] = sheetsOf([themed(kits.pin)], { kits: kits.root });
    assert.deepEqual(linesFromRead(sheet), sheetLines(sheet));
    assert.match(readSheet(sheet).top.notes.join(' '), /accuracy review/);
  } finally { rmSync(kits.root, { recursive: true, force: true }); }
});

test('S3 a line the reader does not know is kept where it was found, never dropped', () => {
  const [sheet] = sheetsOf([noGame]);
  const odd = sheet
    .replace('\nWHAT WAS READ\n', '\nTEST ODD TOP LINE\n\nWHAT WAS READ\n')
    .replace('\nTEACHING BLOCKS\n', '\nTEACHING BLOCKS\n  TEST ODD TEACHING LINE\n')
    .replace(/\n {2}used in: /, '\n  TEST ODD QUESTION LINE\n  used in: ')
    .replace('\nSTAGES AND CHECKS\n', '\nSTAGES AND CHECKS\n  TEST ODD SITTING LINE\n');
  const read = readSheet(odd);
  assert.deepEqual(read.top.other.filter((t) => t.startsWith('TEST')), ['TEST ODD TOP LINE']);
  assert.equal(read.teaching[0].text, 'TEST ODD TEACHING LINE');
  assert.deepEqual(read.questions[0].other, ['TEST ODD QUESTION LINE']);
  assert.equal(read.sittings[0].rest, 'TEST ODD SITTING LINE');
  assert.equal(readSheet('TEST: not a sheet at all').top.other[0], 'TEST: not a sheet at all');
  assert.deepEqual(readSheet('').questions, []);
});

test('S4 a heading only starts a part after an empty line; data that is not JSON is kept as text', () => {
  const [sheet] = sheetsOf([noGame]);
  const inside = sheet.replace(/\n {2}used in: /, '\nPOOLS\n  used in: ');
  const read = readSheet(inside);
  assert.deepEqual(read.questions[0].other, ['POOLS']);
  assert.equal(read.questions.length, readSheet(sheet).questions.length);
  const broken = readSheet(sheet.replace(/\n {2}data: \{/, '\n  data: TEST{'));
  assert.match(broken.questions.find((q) => q.data?.unread).data.unread, /^TEST\{/);
});

test('S5 answers are matched to boxes and choices only when they match exactly', () => {
  const fields = [{ id: 'a', label: 'TEST A' }, { id: 'b', label: 'TEST B' }];
  assert.deepEqual(answersByField('a: 20; b: 35 to 39', fields), [['a', '20'], ['b', '35 to 39']]);
  assert.equal(answersByField('a: 20', fields), undefined);
  assert.equal(answersByField('b: 1; a: 2', fields), undefined);
  const options = [{ id: 'o1', label: 'TEST one; two' }, { id: 'o2', label: 'TEST three' }, { id: 'o3', label: 'TEST four' }];
  assert.deepEqual(chosenOptions('TEST one; two', options), ['TEST one; two']);
  assert.deepEqual(chosenOptions('TEST three; TEST four', options), ['TEST three', 'TEST four']);
  assert.equal(chosenOptions('TEST five', options), undefined);
});
