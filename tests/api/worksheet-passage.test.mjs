// The worksheet's link from a question to its reading passage, the server's part (spec slice S7,
// part 1): a child is sent `passageId` on the questions that carry one and on no other, and the
// passage block itself with every one of its lines.
//
// The TEST lesson is invented. The one real lesson read here, Grade 2 ELA M3-L01, is read and never
// changed: its four "sample page" questions do not carry the link yet, so the link is added to a
// copy in memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { L, storyWorld } from './format2-world.mjs';
import { itemsOf } from '../../tools/lesson/draws.mjs';
import { worksheetForChild } from '../../api/src/worksheet-view.js';

const TEN_LINES = Array.from({ length: 10 }, (_, i) => `TEST PASSAGE LINE ${i + 1}: invented words for line ${i + 1}.`);
const PASSAGE = { id: 't-page', kind: 'passage', text: TEN_LINES.join('\n') };
/** The TEST lesson with a ten-line passage, two written questions linked to it, and one family whose row is on the worksheet. */
function withPassage(lesson) {
  lesson.teaching.worked.push(structuredClone(PASSAGE));
  for (const id of ['w-gp1', 'w-ae1']) lesson.questions.find((q) => q.id === id).passageId = 't-page';
  lesson.families.find((f) => f.id === 'g-fam').passageId = 't-page';
  lesson.worksheet.extension = [...lesson.worksheet.extension, 'g-fam/r1', 'c-fam/r1'];
  return lesson;
}
/** The checker's reading of a question, in the shape a child is sent. */
function asSent(item) {
  const out = { id: item.identity, ...item };
  delete out.identity;
  delete out.family;
  return out;
}
const questionsOf = (sent) => Object.values(sent.worksheet).flat();
const linked = (sent) => questionsOf(sent).filter((q) => 'passageId' in q).map((q) => [q.id, q.passageId]);

test('S7 passage link: through the real route a child is sent the link on exactly the questions that carry one', async () => {
  const { a, folder } = await storyWorld({ changeLesson: withPassage });
  const res = await a.get(`/api/student/worksheets/${L}/1`);
  assert.equal(res.status, 200, JSON.stringify(res.json));
  const sent = res.json;
  assert.deepEqual(Object.keys(sent).sort(), ['canAnswer', 'lessonId', 'teaching', 'title', 'version', 'worksheet']);

  // A written question, a question with an essay box, and a row of a linked family. No other question.
  assert.deepEqual(linked(sent), [['w-gp1', 't-page'], ['w-ae1', 't-page'], ['g-fam/r1', 't-page']]);
  assert.equal(questionsOf(sent).length, 11);
  const unlinked = questionsOf(sent).filter((q) => !('passageId' in q));
  assert.equal(unlinked.length, 8);
  for (const q of unlinked) assert.equal(JSON.stringify(q).includes('passage'), false, `${q.id} says nothing of a passage`);
  assert.ok(unlinked.some((q) => q.id === 'c-fam/r1'), 'a row of a family without a link is sent without one');

  // Each question is the checker's own reading of it, link included.
  const items = itemsOf(folder.lesson);
  for (const q of questionsOf(sent)) assert.deepEqual(q, asSent(items.get(q.id)), q.id);

  // The passage arrives as one block with its ten lines, where the lesson put it.
  const block = sent.teaching.worked.at(-1);
  assert.deepEqual(block, PASSAGE);
  assert.deepEqual(block.text.split('\n'), TEN_LINES);
  assert.equal(Object.values(sent.teaching).flat().filter((b) => b.kind === 'passage').length, 1);
  assert.equal(JSON.stringify(sent).includes('"answer'), false, 'no answer of the key is sent');
});

test('S7 passage link: a lesson with no link sends none, and its worksheet is what it was', async () => {
  const plain = await storyWorld();
  const sent = (await plain.a.get(`/api/student/worksheets/${L}/1`)).json;
  assert.equal(JSON.stringify(sent).includes('passage'), false);
  assert.deepEqual(linked(sent), []);
  const items = itemsOf(plain.folder.lesson);
  assert.equal(questionsOf(sent).length, 9);
  for (const q of questionsOf(sent)) assert.deepEqual(q, asSent(items.get(q.id)), q.id);
});

test('S7 passage link: a link is copied as it is written, a missing one is never invented, and the lesson is not changed', () => {
  const lesson = withPassage({
    title: 'TEST', teaching: { goal: [], teach: [], worked: [] },
    questions: [{ id: 'w-gp1', type: 'written', prompt: 'TEST ONE', data: {} }, { id: 'w-ae1', type: 'written', prompt: 'TEST TWO', data: {} }, { id: 'w-x', type: 'written', prompt: 'TEST THREE', data: {} }],
    families: [
      { id: 'g-fam', type: 'number-entry', prompt: 'TEST {n}', hint: 'TEST HINT {n}', data: { maxDigits: 2 }, rows: [{ id: 'r1', values: { n: 4 } }, { id: 'r2', values: { n: 5 } }] },
      { id: 'c-fam', type: 'number-entry', prompt: 'TEST {n}', data: { maxDigits: 2 }, rows: [{ id: 'r1', values: { n: 6 } }] },
    ],
    worksheet: { guided: ['w-gp1', 'w-x', 'g-fam/r2'], extension: [] },
  });
  const before = JSON.stringify(lesson);
  const sent = worksheetForChild(lesson);
  assert.equal(JSON.stringify(lesson), before, 'the lesson handed in is left as it was');
  assert.deepEqual(linked(sent), [['w-gp1', 't-page'], ['g-fam/r2', 't-page'], ['g-fam/r1', 't-page']]);
  assert.deepEqual(sent.worksheet.guided[2], { id: 'g-fam/r2', type: 'number-entry', prompt: 'TEST 5', data: { maxDigits: 2 }, hint: 'TEST HINT 5', passageId: 't-page' });
  assert.deepEqual(sent.worksheet.guided[1], { id: 'w-x', type: 'written', prompt: 'TEST THREE', data: {} });
  // The view does not judge a link: holding it to a passage that exists is the checker's rule S18.
  lesson.questions[2].passageId = 'no-such-block';
  assert.equal(worksheetForChild(lesson).worksheet.guided[1].passageId, 'no-such-block');
});

test('S7 passage link: Grade 2 ELA M3-L01 as it stands sends its ten-line sample page and no link; a copy with the four links sends exactly those four', () => {
  const file = new URL('../../content/lessons/grade-2/ela/m3-l01/v3/lesson.json', import.meta.url);
  const lesson = JSON.parse(readFileSync(file, 'utf8'));
  const now = worksheetForChild(lesson);
  assert.deepEqual(linked(now), [], 'the lesson does not carry the link yet: adding it is a later slice');
  const page = now.teaching.worked.find((b) => b.id === 'w-page');
  assert.deepEqual(Object.keys(page), ['id', 'kind', 'text']);
  assert.equal(page.kind, 'passage');
  const lines = page.text.split('\n');
  assert.equal(lines.length, 10);
  assert.deepEqual(lines.map((line) => line.split(':')[0]), ['Title', 'Heading', 'Text', 'Heading', 'Text', 'Illustration', 'Caption', 'Map', 'Graph', 'Glossary']);

  const copy = structuredClone(lesson);
  const four = ['gp1', 'gp2', 'gp3', 'ae1'];
  for (const id of four) copy.questions.find((q) => q.id === id).passageId = 'w-page';
  const then = worksheetForChild(copy);
  assert.deepEqual(linked(then), four.map((id) => [id, 'w-page']));
  assert.equal(questionsOf(then).length, 14);
  // Apart from the link, each question is sent as it is today.
  const strip = (q) => { const out = { ...q }; delete out.passageId; return out; };
  assert.deepEqual(questionsOf(then).map(strip), questionsOf(now));
  assert.deepEqual(then.teaching, now.teaching);
});
