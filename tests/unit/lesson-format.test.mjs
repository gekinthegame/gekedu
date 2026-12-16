// Checks F1, F2, F3, F4, F6, F7 and F9 of docs/LESSON_FORMAT.md: the checker accepts a complete
// lesson folder and says what it read, and refuses each folder that breaks one rule, by that rule
// alone, with a plain sentence naming the place. Folders are invented in a temp directory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, symlinkSync, linkSync, writeFileSync, appendFileSync, renameSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkLesson, ALL_RULES, PRINT_RULES_SHA256 } from '../../tools/lesson/check.mjs';
import { ITEM_DATA, LIMITS } from '../../harness/protocol.mjs';
import { summaryOf } from '../../tools/lesson/sheet.mjs';
import { checked, writeLesson, STANDIN } from '../helpers/lesson-fixture.mjs';
import { FILE_CASES, SHAPE_CASES } from '../helpers/lesson-cases-shape.mjs';
import { MEANING_CASES, longAnswer } from '../helpers/lesson-cases-meaning.mjs';
import { PRINT_CASES, swap } from '../helpers/lesson-cases-print.mjs';

const CASES = [...FILE_CASES, ...SHAPE_CASES, ...MEANING_CASES, ...PRINT_CASES];
const said = (result) => result.problems.map((p) => `[${p.rule}] ${p.message}`).join('\n') || '(no problems)';
const accepted = (result) => assert.equal(result.problems.length, 0, said(result));
const withFolder = (change, files, use) => { const dir = writeLesson(change, files); try { return use(dir); } finally { rmSync(dir, { recursive: true, force: true }); } };

test('F1: a complete lesson folder is accepted, and the checker says what it read', () => {
  const result = checked();
  accepted(result);
  assert.match(result.identity, /^[0-9a-f]{64}$/);
  const read = summaryOf(result).join('\n');
  assert.match(read, /questions by type: number-entry 26, multi-field 2, choose-one 1, choose-many 2, number-words 2, build-number 2, value-and-written 1, written 1/);
  assert.match(read, /worksheet independent: 5 \(choose-one 1, choose-many 1, number-words 1, number-entry 1, build-number 1\)/);
  assert.match(read, /stage stage-1: asks 10 of 10 \(number-entry 9, build-number 1\)/);
  assert.match(read, /check mastery: asks 8 of 14/);
  assert.match(read, /check review: asks 5 of 13/);
  assert.ok(result.notes.some((n) => /TEST lesson/.test(n)), 'a test lesson is said to be one');
});

test('the print screen\'s list of what a page may hold is the one this checker was named for', () => {
  const now = createHash('sha256').update(readFileSync(new URL('../../site/js/print-rules.js', import.meta.url))).digest('hex');
  assert.equal(now, PRINT_RULES_SHA256, 'site/js/print-rules.js changed: raise CHECKER in tools/lesson/check.mjs and record the new fingerprint beside it');
});

test('F2: every rule of the checker has at least one folder that breaks it', () => {
  const covered = new Set(CASES.map((c) => c.rule));
  assert.deepEqual(ALL_RULES.map(([rule]) => rule).filter((rule) => !covered.has(rule)), []);
  assert.deepEqual([...covered].filter((rule) => !ALL_RULES.some(([name]) => name === rule)), [], 'a case names a rule that does not exist');
});

for (const c of CASES) {
  test(`refuses [${c.rule}]: ${c.name}`, () => {
    const result = checked(c.change, c.files, c.options);
    assert.ok(result.problems.length > 0, 'the folder was accepted');
    // The rule named must refuse the folder. No other rule may, but one the case names in `also`: two rules that look at the same thing from two sides.
    const refusedBy = [...new Set(result.problems.map((p) => p.rule))];
    assert.ok(refusedBy.includes(c.rule), `${c.rule} should refuse this folder:\n${said(result)}`);
    assert.deepEqual(refusedBy.filter((rule) => rule !== c.rule && !(c.also ?? []).includes(rule)), [], `only ${c.rule} should refuse this folder:\n${said(result)}`);
    assert.ok(result.problems.some((p) => c.expect.test(p.message)), `expected a sentence matching ${c.expect}:\n${said(result)}`);
    assert.equal(result.identity, null, 'a refused folder is given no identity');
  });
}

test('folder-files: links and other things that are not plain files are refused', () => {
  const linked = (make) => withFolder(undefined, undefined, (dir) => { make(dir); return checkLesson(dir); });
  const soft = linked((dir) => symlinkSync(path.join(dir, 'key.json'), path.join(dir, 'print', 'link.html')));
  assert.match(said(soft), /\[folder-files\] print\/link\.html: is a link, not a plain file/);
  const hard = linked((dir) => linkSync(path.join(dir, 'key.json'), path.join(dir, 'print', 'copy.html')));
  assert.match(said(hard), /is a hard link, not a plain file/);
  const big = linked((dir) => appendFileSync(path.join(dir, 'print', 'sheet.css'), ' '.repeat(1_000_001)));
  assert.match(said(big), /sheet\.css: is larger than 1000000 bytes/);
  assert.match(said(checkLesson(path.join(tmpdir(), 'gek-no-such-lesson-folder'))), /\[folder-files\] this is not a folder/);
});

test('L5 5.3: an answer of exactly 200 characters is accepted, a longer one is no matter on the worksheet, and no build is ever too long', () => {
  accepted(checked((f) => longAnswer(f, 200)));
  accepted(checked((f) => { longAnswer(f, 201); f.lesson.questions.push({ ...f.lesson.questions.find((q) => q.id === 'g-n2'), id: 'w-x9', prompt: 'TEST QUESTION 12: Write one of the TEST NUMBERS.' }); f.key.entries['w-x9'] = f.key.entries['g-n2']; f.key.entries['g-n2'] = { answer: { is: 42 }, explanation: 'TEST EXPLANATION.' }; f.lesson.worksheet.independent.push('w-x9'); }));
  const pieces = ['hundreds', 'tens', 'ones'];
  const build = (most) => ITEM_DATA['build-number']({ shown: 'digits', pieces, caps: { hundreds: most, tens: most, ones: most } }).ok;
  assert.deepEqual([build(30), build(31)], [true, false], 'the most of each piece a question may allow');
  assert.ok('3000 + 300 + 30 = 3330'.length <= LIMITS.textChars, 'the longest sum a build can need');
});

test('F3: what teaching rightly shows is accepted', () => {
  accepted(checked((f) => { f.lesson.teaching.worked[0].text = 'TEST WORKED STEP: 37 rounds to 40. The answer is 40.'; }));
  accepted(checked((f) => { f.lesson.questions.find((q) => q.id === 'w-ip1').prompt = 'TEST QUESTION 3: Which one says TEST CHOICE B?'; }));
  const rounding = checked((f) => {
    f.lesson.questions.push({ id: 'w-x1', type: 'number-entry', prompt: 'TEST QUESTION 10: Round 47 to the nearest ten.', data: { maxDigits: 2 }, figure: { kind: 'number-line', min: 40, max: 50, step: 1, labels: [40, 50], point: { name: 'Q', at: 47 }, description: 'TEST DESCRIPTION: a line from 40 to 50. Point Q is three jumps left of 50.' } });
    f.key.entries['w-x1'] = { answer: { is: 50 }, explanation: 'TEST EXPLANATION.' };
    f.lesson.worksheet.independent.push('w-x1');
  });
  accepted(rounding);
});

test('F7: written work on the worksheet beside a game that draws only number-entry is accepted', () => {
  const result = checked((f) => {
    f.lesson.stages = [{ name: 'stage-1', segments: [{ role: 'main', draw: { pool: 'game-pool', count: 8 } }] }];
    f.lesson.game.itemTypes = ['number-entry'];
  });
  accepted(result);
  assert.equal(result.lesson.worksheet.extension[0], 'w-ext1');
});

test('D25: a lesson with no game is a worksheet and check lesson', () => {
  const result = checked((f) => { f.lesson.game = null; f.lesson.stages = []; });
  accepted(result);
  assert.ok(!result.notes.some((n) => /bundle/.test(n)));
});

test('F7: with the bundle folder given, the pin and the copied lists are held to the real manifest', () => {
  accepted(checked(undefined, undefined, { bundle: STANDIN }));
  const unlooked = checked((f) => { f.lesson.game.manifestSha256 = '0'.repeat(64); });
  accepted(unlooked);
  assert.ok(unlooked.notes.some((n) => /The game bundle itself was not looked at/.test(n)), 'without the folder, the checker says it did not look');
});

test('F8: a pool that exactly meets the count is accepted', () => {
  accepted(checked((f) => { f.lesson.checks.mastery.draws = [{ pool: 'check-pool', count: 12 }]; f.lesson.checks.review.draws = [{ pool: 'check-pool', count: 12 }]; }));
});

test('print pages may be laid out freely around the marked parts', () => {
  accepted(checked(undefined, (x) => {
    swap(x, 'print/student.html', '<h1>', '<p><a href="#top">TEST LINK</a> <img alt="" src="data:image/png;base64,iVBORw0KGgo="></p>\n<h1 id="top" style="color: #333">');
    swap(x, 'print/student.html', 'TEST QUESTION 3: Which is the TEST CHOICE?', 'TEST QUESTION 3:\n   Which is   the TEST CHOICE?');
    swap(x, 'print/student.html', 'TEST GOAL: I can do the TEST THING.', 'TEST GOAL: I can <b>do</b> the TEST THING.');
    swap(x, 'print/student.html', /<span data-answer-space><\/span>/, '<input type="text" data-answer-space>');
  }));
});

test('F9: one folder has one identity, and one changed byte changes it', () => {
  const read = (make = () => {}) => withFolder(undefined, undefined, (dir) => { make(dir); return checkLesson(dir); });
  const first = read();
  accepted(first);
  assert.equal(read().identity, first.identity, 'the same files give the same identity');
  const stylesheet = read((dir) => appendFileSync(path.join(dir, 'print', 'sheet.css'), ' '));
  accepted(stylesheet);
  assert.notEqual(stylesheet.identity, first.identity, 'one more byte in the stylesheet');
  const page = read((dir) => appendFileSync(path.join(dir, 'print', 'student.html'), '\n'));
  assert.notEqual(page.identity, first.identity, 'one more byte in a page');
  const added = read((dir) => writeFileSync(path.join(dir, 'print', 'more.css'), ''));
  assert.notEqual(added.identity, first.identity, 'an added empty file');
  const renamed = read((dir) => renameSync(path.join(dir, 'print', 'sheet.css'), path.join(dir, 'print', 'sheet2.css')));
  assert.match(said(renamed), /link href="sheet\.css" points outside the page/, 'a page whose stylesheet was renamed away is refused');
  const retyped = checked((f) => { f.lesson.pools['game-pool'].reverse(); });
  accepted(retyped);
  assert.notEqual(retyped.identity, first.identity, 'a pool retyped in another order is another version');
});

test('an empty folder is refused', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-lesson-empty-'));
  try {
    assert.match(said(checkLesson(dir)), /there is no lesson\.json/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
