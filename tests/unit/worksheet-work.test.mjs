// Lesson format part L3b (docs/LESSON_FORMAT_L3.md section 4, checks A1 to A8): a child's drafts
// and tries on a worksheet, marked by the server, and the parent's reading of them. Every lesson
// is invented and labelled TEST.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { memoryDatabase } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { LESSON, L, MARKING, operatorOf, rows, withdraw, reply, releasedLesson } from '../helpers/lesson-library.mjs';
import { baseLesson } from '../helpers/lesson-fixture.mjs';
import { validateConfig } from '../../api/src/config.js';
import { MAX_TRIES } from '../../api/src/worksheet-work.js';

const STRICT = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', SIGNUP: 'allowed' });
const SHEET = `/api/student/worksheets/${L}/1`;
/** A right and a wrong answer for each question of the TEST worksheet, as the server is sent them. */
const RIGHT = {
  'w-gp1': { number: 26 },
  'w-gp2': { fields: { lower: 50, upper: 60, sum: '7 + 8 = 15', words: 'Fifty three' } },
  'w-ip1': { option: 'o2' },
  'w-ip2': { options: ['o3', 'o1'] },
  'w-ip3': { words: 'three hundred and forty-five' },
  'w-ip4': { number: 37 },
  'w-ip5': { hundreds: 2, tens: 3, ones: 4 },
  'w-ae1': { number: 40, text: 'TEST WORDS: 43 is closer to 40.' },
};
const WRONG = {
  'w-gp1': { number: 27 },
  'w-gp2': { fields: { lower: 50, upper: 70, sum: '8 + 8 = 16', words: 'fifty-three' } },
  'w-ip1': { option: 'o1' },
  'w-ip2': { options: ['o1'] },
  'w-ip3': { words: 'three hundred fourty-five' },
  'w-ip4': { number: 40 },
  'w-ip5': { hundreds: 2, tens: 3, ones: 5 },
  'w-ae1': { number: 50, text: 'TEST WORDS: it goes up.' },
};
const tries = (db) => rows(db, 'SELECT child_id, question_id, try_number, result, detail FROM worksheet_try ORDER BY rowid');
const drafts = (db) => rows(db, 'SELECT question_id, value, revision FROM worksheet_draft ORDER BY question_id');
const check = (child, questionId, answer, tryId = randomUUID()) => child.post(`${SHEET}/tries`, { tryId, questionId, answer, clientAt: 5 });
const save = (child, questionId, value, base) => child.post(`${SHEET}/drafts`, { questionId, value, base });
const stop = (parent, childId) => parent.post(`/api/parent/children/${childId}/child-lessons/${L}/1/stop`, {});
const textsOf = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(textsOf) : []);

/** A family with two children who both have the released TEST lesson, each on a computer of their own, on a server with the marking rules. */
async function setting() {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const family = await directFamily(db, null, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const folder = await releasedLesson(db, desk, 1);
  assert.equal((await family.parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256: folder.identity, childIds: [ada, ben] })).status, 200);
  const a = await family.studentFor(ada);
  const b = await family.ownComputer(ben);
  for (const who of [a, b, family.parent]) Object.assign(who.env, MARKING);
  return { db, desk, family, parent: family.parent, ada, ben, a, b, folder };
}

test('A1: every kind of answer is marked by the server, right and wrong, and the reply never says what the answer is', async () => {
  const { db, a } = await setting();
  const sent = [];
  for (const [id, answer] of Object.entries(WRONG)) {
    const res = await check(a, id, answer);
    sent.push(res.json);
    assert.deepEqual([res.status, res.json.saved, res.json.result, res.json.tryNumber], [200, true, 'wrong', 1], id);
  }
  for (const [id, answer] of Object.entries(RIGHT)) {
    const res = await check(a, id, answer);
    sent.push(res.json);
    assert.deepEqual([res.status, res.json.result, res.json.tryNumber], [200, 'right', 2], id);
  }
  const written = await check(a, 'w-ext1', { text: 'TEST WORDS: I find the two tens.' });
  assert.deepEqual([written.status, written.json.result], [200, 'kept'], 'written work is kept and never marked');
  assert.deepEqual(sent.find((r) => r.wrongFields).wrongFields, ['upper', 'sum'], 'the boxes to look at again, and only those');
  assert.equal(sent.filter((r) => 'wrongFields' in r).length, 1, 'a right answer and a single box name no boxes');
  assert.equal(tries(db).length, 17);

  const { key } = baseLesson();
  const all = JSON.stringify([...sent, written.json, (await a.get(`${SHEET}/work`)).json]);
  for (const t of new Set(Object.values(key.entries).flatMap(textsOf).filter((t) => t.length >= 12))) assert.ok(!all.includes(t), `text of the key was sent to a child: ${t}`);
  for (const word of ['explanation', 'guide', 'sample', '"correct"']) assert.ok(!all.includes(word), word);
});

test('A2: something that is not an answer is not a try, and a question that is not on the worksheet cannot be answered', async () => {
  const { db, a } = await setting();
  for (const [id, answer] of [['w-gp1', { number: '26' }], ['w-gp1', { number: 260 }], ['w-gp1', {}], ['w-gp1', { number: 26, correct: true }], ['w-gp2', { fields: { lower: 50 } }], ['w-gp2', { fields: { lower: 50, upper: 60, sum: '', words: 'fifty-three' } }],
    ['w-ip1', { option: 'o9' }], ['w-ip2', { options: ['o1', 'o1'] }], ['w-ip3', { words: '  ' }], ['w-ae1', { number: 40, text: '' }], ['w-ext1', { text: '' }], ['w-ext1', null]]) {
    assert.deepEqual(reply(await check(a, id, answer)), [422, 'invalid_answer'], `${id} ${JSON.stringify(answer)}`);
  }
  for (const id of ['c-m1', 'c-fam/r1', 'g-n1', 'no-such']) assert.deepEqual(reply(await check(a, id, { number: 1 })), [422, 'unknown_question'], `${id}: only a check or a game uses it, or nothing does`);
  assert.deepEqual(reply(await a.post(`${SHEET}/tries`, { tryId: 'x', questionId: 'w-gp1', answer: RIGHT['w-gp1'] })), [400, 'invalid_request']);
  assert.deepEqual(tries(db), []);
});

test('A3: tries are numbered in order and kept for good; the same press sent again is the same try', async () => {
  const { db, a, ada } = await setting();
  const first = randomUUID();
  const one = await check(a, 'w-gp1', WRONG['w-gp1'], first);
  const again = await check(a, 'w-gp1', WRONG['w-gp1'], first);
  assert.deepEqual(again.json, one.json, 'a retry gets the reply the first press got');
  assert.deepEqual(reply(await check(a, 'w-gp1', RIGHT['w-gp1'], first)), [409, 'try_id_conflict'], 'the same id with another answer');
  assert.deepEqual(reply(await check(a, 'w-ip4', WRONG['w-gp1'], first)), [409, 'try_id_conflict'], 'the same id with another question');
  const together = await Promise.all([check(a, 'w-gp1', RIGHT['w-gp1']), check(a, 'w-gp1', WRONG['w-gp1'])]);
  assert.deepEqual(together.map((r) => r.json.tryNumber).sort(), [2, 3], 'two presses arriving together get different numbers');
  assert.deepEqual(tries(db).map((t) => [t.child_id, t.question_id, t.try_number]), [[ada, 'w-gp1', 1], [ada, 'w-gp1', 2], [ada, 'w-gp1', 3]]);
  assert.throws(() => db.sqlite.prepare("UPDATE worksheet_try SET result = 'right'").run(), /append-only/);
  assert.throws(() => db.sqlite.prepare('DELETE FROM worksheet_try').run(), /append-only/);

  for (let n = 4; n <= MAX_TRIES; n += 1) assert.equal((await check(a, 'w-gp1', WRONG['w-gp1'])).status, 200);
  assert.deepEqual(reply(await check(a, 'w-gp1', RIGHT['w-gp1'])), [409, 'too_many_tries']);
  assert.equal((await check(a, 'w-ip4', RIGHT['w-ip4'])).json.tryNumber, 1, 'another question is not affected');
});

test('A4: a draft is saved on top of the revision the page saw; an older save never replaces a newer one', async () => {
  const { db, a } = await setting();
  assert.deepEqual((await save(a, 'w-gp1', { number: '2' }, 0)).json, { saved: true, revision: 1 });
  assert.deepEqual((await save(a, 'w-gp1', { number: '26' }, 1)).json, { saved: true, revision: 2 });
  assert.deepEqual((await save(a, 'w-gp1', { number: '26' }, 1)).json, { saved: true, revision: 2 }, 'the same save sent again is the same save');
  const stale = await save(a, 'w-gp1', { number: '2' }, 1);
  assert.deepEqual([stale.status, stale.json.error, stale.json.revision], [409, 'draft_changed', 2], 'a save from before is refused and told the revision now held');
  assert.deepEqual(reply(await save(a, 'w-gp1', { number: '9' }, 0)), [409, 'draft_changed'], 'a page that saw nothing cannot replace what is there');
  assert.deepEqual(reply(await save(a, 'w-ip4', { number: '3' }, 5)), [409, 'draft_changed'], 'a revision that never existed');
  assert.deepEqual(drafts(db), [{ question_id: 'w-gp1', value: '{"number":"26"}', revision: 2 }]);

  for (const [body, want] of [[{ questionId: 'c-m1', value: {}, base: 0 }, [422, 'unknown_question']], [{ questionId: 'w-gp1', value: 'x', base: 2 }, [400, 'invalid_request']], [{ questionId: 'w-gp1', value: [1], base: 2 }, [400, 'invalid_request']],
    [{ questionId: 'w-gp1', value: { text: 'x'.repeat(7000) }, base: 2 }, [400, 'invalid_request']], [{ questionId: 'w-gp1', value: {}, base: -1 }, [400, 'invalid_request']], [{ questionId: 'w-gp1', value: {}, base: '2' }, [400, 'invalid_request']]]) {
    assert.deepEqual(reply(await a.post(`${SHEET}/drafts`, body)), want, JSON.stringify(body).slice(0, 50));
  }
  assert.throws(() => db.sqlite.prepare('UPDATE worksheet_draft SET revision = 1').run(), /revision only goes up/);
  assert.throws(() => db.sqlite.prepare('DELETE FROM worksheet_draft').run(), /never deleted/);
});

test('A5: clearing empties every draft and moves it on, so a save from before cannot put an answer back; no try is touched', async () => {
  const { db, a } = await setting();
  await save(a, 'w-gp1', { number: '26' }, 0);
  await save(a, 'w-ext1', { text: 'TEST WORDS' }, 0);
  await check(a, 'w-gp1', RIGHT['w-gp1']);
  const cleared = await a.post(`${SHEET}/clear`, {});
  // Every question of the worksheet now has an empty draft: the two that were saved moved on, the others begin at 1.
  const ids = Object.values(baseLesson().lesson.worksheet).flat().sort();
  assert.equal(cleared.json.cleared, true);
  assert.deepEqual(cleared.json.drafts, Object.fromEntries(ids.map((id) => [id, { value: null, revision: ['w-gp1', 'w-ext1'].includes(id) ? 2 : 1 }])));
  assert.deepEqual(reply(await save(a, 'w-gp1', { number: '26' }, 1)), [409, 'draft_changed'], 'a save that was on its way before the clearing');
  // A question nothing had been saved for: its first save, on its way before the clearing, is refused too (audit finding L3b-R2).
  const first = await save(a, 'w-ip4', { number: '99' }, 0);
  assert.deepEqual([first.status, first.json.error, first.json.revision], [409, 'draft_changed', 1], 'a first save from before the clearing');
  assert.deepEqual(drafts(db).filter((d) => d.value !== null), [], 'nothing was put back');
  assert.equal(tries(db).length, 1, 'the try that was kept is still kept');
  const work = (await a.get(`${SHEET}/work`)).json;
  assert.deepEqual(work.drafts['w-gp1'], { value: null, revision: 2 });
  assert.deepEqual(work.last, { 'w-gp1': { tryNumber: 1, result: 'right', answer: { number: 26 } } });
  assert.deepEqual((await save(a, 'w-gp1', { number: '3' }, 2)).json, { saved: true, revision: 3 }, 'typing after the clearing is saved');
  assert.deepEqual((await save(a, 'w-ip4', { number: '37' }, 1)).json, { saved: true, revision: 2 }, 'and so is typing in a question that had no draft');

  // Clearing again, and a worksheet nothing was ever saved on: the same boundary.
  const again = (await a.post(`${SHEET}/clear`, {})).json.drafts;
  assert.deepEqual([again['w-gp1'], again['w-ip4'], again['w-ip5']], [{ value: null, revision: 4 }, { value: null, revision: 3 }, { value: null, revision: 2 }]);
  assert.equal(new Set(drafts(db).map((d) => d.question_id)).size, ids.length, 'one draft for each question, however often it is cleared');
});

test('A6: each child\'s work is their own; a stopped or withdrawn lesson takes no new work and keeps what was done', async () => {
  const { db, desk, parent, a, b, ada, ben } = await setting();
  const kept = randomUUID();
  await check(a, 'w-gp1', WRONG['w-gp1'], kept);
  await save(a, 'w-ip4', { number: '3' }, 0);
  assert.deepEqual((await b.get(`${SHEET}/work`)).json, { drafts: {}, last: {} }, 'a sibling sees none of it');
  assert.equal((await check(b, 'w-gp1', RIGHT['w-gp1'])).json.tryNumber, 1, 'a sibling\'s tries are numbered on their own');
  assert.deepEqual((await save(b, 'w-ip4', { number: '9' }, 0)).json, { saved: true, revision: 1 });

  assert.equal((await stop(parent, ada)).status, 200);
  for (const res of [await check(a, 'w-gp1', RIGHT['w-gp1']), await save(a, 'w-ip4', { number: '37' }, 1), await a.post(`${SHEET}/clear`, {}), await a.get(`${SHEET}/work`)]) assert.deepEqual(reply(res), [404, 'not_found'], 'stopped');
  assert.equal((await check(a, 'w-gp1', WRONG['w-gp1'], kept)).json.tryNumber, 1, 'a retry of a press made before the stop still gets its reply');
  assert.throws(() => db.sqlite.prepare("INSERT INTO worksheet_try (family_id, child_id, id, lesson_id, version, sha256, question_id, try_number, answer, result, received_at) SELECT family_id, child_id, 'x', lesson_id, version, sha256, 'w-gp1', 9, '{}', 'right', 1 FROM child_library_lesson WHERE child_id = ?").run(ada), /a try needs a lesson that this child has now/);
  assert.equal((await check(b, 'w-ip1', RIGHT['w-ip1'])).status, 200, 'the sibling carries on');

  assert.deepEqual(reply(await withdraw(desk)), [200, null]);
  assert.deepEqual(reply(await check(b, 'w-ip2', RIGHT['w-ip2'])), [404, 'not_found'], 'withdrawn');
  assert.deepEqual(reply(await save(b, 'w-ip4', { number: '37' }, 1)), [404, 'not_found']);
  assert.deepEqual(tries(db).map((t) => [t.child_id, t.question_id, t.result]), [[ada, 'w-gp1', 'wrong'], [ben, 'w-gp1', 'right'], [ben, 'w-ip1', 'right']]);
  const seen = (await parent.get(`/api/parent/children/${ada}/child-lessons/${L}/1/work`)).json;
  assert.deepEqual([seen.state, seen.withdrawn, seen.sections.guided[0].tries.length], ['stopped', true, 1], 'the parent still reads the work that was done');
});

test('A7: without the marking rules a child still reads, is told answers cannot be taken, and no try is stored', async () => {
  const { db, a } = await setting();
  delete a.env.lessonMarking;
  const sheet = await a.get(SHEET);
  assert.deepEqual([sheet.status, sheet.json.canAnswer, sheet.json.worksheet.guided.length], [200, false, 2]);
  assert.deepEqual(reply(await check(a, 'w-gp1', RIGHT['w-gp1'])), [409, 'answering_unavailable']);
  assert.deepEqual(tries(db), []);
  assert.equal((await save(a, 'w-gp1', { number: '26' }, 0)).status, 200, 'what is typed can still be saved');
  Object.assign(a.env, MARKING);
  assert.equal((await a.get(SHEET)).json.canAnswer, true);
  a.env.config = STRICT;
  for (const res of [await check(a, 'w-gp1', RIGHT['w-gp1']), await save(a, 'w-gp1', { number: '2' }, 1), await a.get(`${SHEET}/work`)]) assert.deepEqual(reply(res), [404, 'not_found'], 'a test lesson where test lessons are not allowed');
});

test('A8: the parent reads a child\'s every try beside the key; nobody else can', async () => {
  const { db, parent, a, b, ada, ben } = await setting();
  const other = await directFamily(db, null, { children: ['Cyprian'], approve: false, bystander: false });
  await check(a, 'w-gp2', WRONG['w-gp2']);
  await check(a, 'w-gp2', RIGHT['w-gp2']);
  await check(a, 'w-ext1', { text: 'TEST WORDS: I find the two tens.' });
  const path = (childId) => `/api/parent/children/${childId}/child-lessons/${L}/1/work`;
  const seen = (await parent.get(path(ada))).json;
  const { lesson, key } = baseLesson();
  assert.deepEqual([seen.lessonId, seen.version, seen.state, seen.withdrawn], [LESSON, 1, 'approved', false]);
  assert.deepEqual(Object.fromEntries(Object.entries(seen.sections).map(([s, qs]) => [s, qs.map((q) => q.id)])), lesson.worksheet, 'every worksheet question, in the lesson\'s order');
  const boxes = seen.sections.guided[1];
  assert.deepEqual(boxes.tries.map((t) => [t.tryNumber, t.result, t.wrongFields ?? null]), [[1, 'wrong', ['upper', 'sum']], [2, 'right', null]]);
  assert.deepEqual(boxes.tries[1].answer, RIGHT['w-gp2']);
  assert.ok(boxes.tries.every((t) => Number.isSafeInteger(t.at)));
  assert.equal(boxes.explanation, key.entries['w-gp2'].explanation);
  assert.deepEqual(boxes.answers.map((x) => x.field), ['lower', 'upper', 'sum', 'words']);
  const words = seen.sections.extension[0];
  assert.deepEqual([words.tries[0].result, words.tries[0].answer.text, words.guide], ['kept', 'TEST WORDS: I find the two tens.', key.entries['w-ext1'].guide]);
  assert.ok(!('answers' in words), 'written work has no answer to show');
  assert.deepEqual((await parent.get(path(ben))).json.sections.guided[1].tries, [], 'the sibling has none');

  assert.deepEqual(reply(await other.parent.get(path(ada))), [404, 'not_found'], "another family's parent");
  assert.deepEqual(reply(await parent.get(path(other.children[0]))), [404, 'not_found'], "another family's child");
  assert.deepEqual(reply(await parent.get(`/api/parent/children/${ada}/child-lessons/${L}/9/work`)), [404, 'not_found']);
  for (const child of [a, b]) assert.deepEqual(reply(await child.get(path(ada))), [403, 'forbidden']);
  for (const route of [`${SHEET}/work`]) assert.deepEqual(reply(await parent.get(route)), [403, 'forbidden']);
  for (const route of ['drafts', 'clear', 'tries']) assert.deepEqual(reply(await parent.post(`${SHEET}/${route}`, {})), [403, 'forbidden'], route);
});

test('A8: a child\'s tries and drafts can only be reached by naming the family or the child', async () => {
  const { scoped, shared, LEARNING_TABLES } = await import('../../api/src/scope.js');
  const db = memoryDatabase();
  for (const table of ['worksheet_try', 'worksheet_draft']) {
    assert.ok(LEARNING_TABLES.includes(table));
    assert.throws(() => scoped(db, { familyId: 'f' }).stmt(`SELECT * FROM ${table}`), /does not name its family/);
    assert.throws(() => scoped(db, { familyId: 'f', childId: 'c' }).stmt(`SELECT * FROM ${table} WHERE family_id = @family`), /does not name its child/);
    assert.throws(() => shared(db).stmt(`SELECT * FROM ${table}`), /must go through scoped/);
  }
});
