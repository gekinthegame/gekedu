// The packet of the learning record (docs/LEARNING_RECORD.md sections 3.4 and 4, checks E4 and E9 to
// E12, E17): what is in the server's answer, and what is never in it. Everything is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryDatabase } from '../helpers/direct.mjs';
import { directFamily } from '../helpers/lesson-family.mjs';
import { baseLesson } from '../helpers/lesson-fixture.mjs';
import { rows, reply, L, LESSON, withdraw } from '../helpers/lesson-library.mjs';
import { recordWorld, addTries, at, entry, WRITTEN } from '../helpers/record-world.mjs';

const DAY = 24 * 3600 * 1000;
const NOV = at('2026-11-02T15:00:00Z');
const SPAN = { from: '2026-11-01', to: '2026-11-03' };
const SHEET = [{ lessonId: LESSON, version: 1 }];
const ALL = ['w-gp1', 'w-gp2', 'w-ip1', 'w-ip2', 'w-ip3', 'w-ip4', 'w-ip5', 'w-ae1', 'w-ext1'];
const keysIn = (value) => (value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => [...(Array.isArray(value) ? [] : [k]), ...keysIn(v)]) : []);
const given = async (w, child, body) => { const res = await w.packet(child, body); assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };

test('E9: for every kind of question the packet holds nothing of the key, no hint and nothing of the teaching part', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, ALL.map((id) => [id, 1, id === 'w-ext1' ? 'kept' : 'wrong', NOV]));
  const read = [];
  w.db.beforeExecute = (sql) => { read.push(sql); };
  const out = await given(w, w.ada, { ...SPAN, samples: SHEET, results: true, notes: true });
  w.db.beforeExecute = null;
  assert.deepEqual(out.samples[0].questions.map((q) => q.id), ALL);
  assert.deepEqual(keysIn(out).filter((k) => ['answers', 'explanation', 'guide', 'sample', 'hint', 'teaching', 'accept'].includes(k)), []);
  const text = JSON.stringify(out);
  const { lesson, key } = baseLesson();
  const words = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(words) : []);
  const secret = [...Object.values(key.entries).flatMap((e) => [e.explanation, e.sample, ...(e.guide ?? [])]), ...lesson.questions.map((q) => q.hint), ...words(lesson.teaching)].filter((s) => s && s.length > 12);
  assert.ok(secret.length > 15);
  assert.deepEqual(secret.filter((s) => text.includes(s)), []);
  assert.equal(read.some((sql) => /key\.json/.test(sql)), false, 'the key\'s file is not even asked for');
  assert.equal(read.some((sql) => /^\s*(INSERT|UPDATE|DELETE)\b/i.test(sql) && !/session/.test(sql)), false, 'nothing is written');
});

test('E9: without results no score and no mark is in it, also of an old lesson; with them all are, the wrong ones too', async () => {
  const family = await directFamily(memoryDatabase());
  await family.play('learn');
  await family.play('guided', { wrongCount: 1 });
  const ask = async (results) => (await family.parent.post(`/api/parent/children/${family.parent.childId}/record/packet`, { from: '2020-01-01', to: '2020-01-01', subjects: ['math'], samples: [], results, notes: false, ...await today(family) })).json;
  const [off, on] = [await ask(false), await ask(true)];
  assert.deepEqual(off.lines.map((l) => [l.stageLabel, l.items > 0, 'summary' in l]), [['Learn', true, false], ['Guided practice', true, false]]);
  assert.doesNotMatch(JSON.stringify(off), /right|first try|%|percent|passed/i);
  assert.match(on.lines[1].summary, /right on the first try \(\d+%\)/);
});
async function today(family) {
  const day = (await family.parent.get(`/api/parent/children/${family.parent.childId}/record`)).json.today;
  return { from: day, to: day };
}

test('E9, E10: a number marked beside an explanation is not a marked explanation; an earlier try outside the days is said, not shown', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, [['w-gp1', 1, 'wrong', NOV - 5 * DAY, NOV, { number: 99 }], ['w-gp1', 2, 'right', NOV], ['w-ae1', 1, 'right', NOV], ['w-ext1', 1, 'kept', NOV]]);
  const [on, off] = [await given(w, w.ada, { ...SPAN, samples: SHEET, results: true }), await given(w, w.ada, { ...SPAN, samples: SHEET })];
  const tried = (out) => Object.fromEntries(out.samples[0].questions.map((q) => [q.id, [q.earlierTries, q.tries.length, q.tries[0].marked, q.tries[0].right]]));
  assert.deepEqual(tried(on), { 'w-gp1': [true, 1, 'yes', true], 'w-ae1': [false, 1, 'number', true], 'w-ext1': [false, 1, 'no', undefined] });
  assert.deepEqual(tried(off), { 'w-gp1': [true, 1, undefined, undefined], 'w-ae1': [false, 1, undefined, undefined], 'w-ext1': [false, 1, undefined, undefined] });
  assert.deepEqual(keysIn(off).filter((k) => ['marked', 'right', 'retries', 'kept', 'summary', 'wrongFields', 'result', 'detail'].includes(k)), []);
  assert.equal(JSON.stringify(on.samples).includes('99'), false, 'the excluded answer is not in it');
  // The answers of the day next to the chosen ones are read with them, because days are not cut at the same hour everywhere.
  addTries(w, w.ada, [['w-gp1', 3, 'wrong', NOV + DAY, NOV + DAY, { number: 77 }]]);
  const day = await given(w, w.ada, { from: '2026-11-02', to: '2026-11-02', samples: SHEET });
  assert.deepEqual(day.samples[0].questions.map((q) => [q.id, q.tries.length]), [['w-gp1', 1], ['w-ae1', 1], ['w-ext1', 1]], 'an answer of the next day is not in it');
});

test('E9: days, subjects, children and notes that were not chosen are not in it; the subjects left out are named', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, [['w-gp1', 1, 'right', NOV], ['w-gp2', 1, 'right', NOV + 3 * DAY]]);
  addTries(w, w.ben, [['w-ip1', 1, 'right', NOV]]);
  for (const change of [{ title: 'TEST in math', subject: 'math', note: WRITTEN }, { title: 'TEST-OTHER subject', subject: 'science' }, { title: 'TEST-OTHER none', subject: null }, { title: 'TEST-OTHER day', subject: 'math', day: '2026-10-31' }]) await w.write(w.ada, entry(change));
  await w.write(w.ben, entry({ title: 'TEST-OTHER child', subject: 'math' }));
  const out = await given(w, w.ada, { ...SPAN, subjects: ['math'], samples: SHEET });
  assert.deepEqual([out.childName, out.subjects, out.leftOut, out.lines.map((l) => l.title), out.samples[0].questions.map((q) => q.id)], ['Adabelle', ['math'], ['none', 'science'], ['TEST in math', 'TEST LESSON version 1'], ['w-gp1']]);
  assert.doesNotMatch(JSON.stringify(out), new RegExp(`TEST-OTHER|${WRITTEN}|Benedikt`));
  assert.ok(JSON.stringify(await given(w, w.ada, { ...SPAN, notes: true })).includes(WRITTEN));
});

test('E10: a sample carries the titles the parent added to those days and is not told to be more', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, [['w-gp1', 1, 'right', NOV], ['w-gp1', 2, 'right', NOV + DAY], ['w-gp1', 3, 'right', NOV + 5 * DAY]]);
  for (const [day, titles] of [['2026-11-02', ['TEST One']], ['2026-11-03', ['TEST One', 'TEST Two']], ['2026-11-07', ['TEST Three']]]) {
    assert.equal((await w.write(w.ada, entry({ kind: 'worksheet', day, lessonId: LESSON, version: 1, readings: titles }))).status, 200);
  }
  assert.deepEqual((await given(w, w.ada, { ...SPAN, samples: SHEET })).samples[0].readings, ['TEST One', 'TEST Two']);
});

test('E11: a stopped and a withdrawn lesson keep their lines and can be a sample; one that does not fit refuses the packet', async () => {
  const w = await recordWorld({ versions: 2 });
  addTries(w, w.ada, [['w-gp1', 1, 'right', NOV]]);
  addTries(w, w.ben, [['w-gp1', 1, 'right', NOV]], 2);
  const mark = (await given(w, w.ada, { ...SPAN, samples: SHEET })).mark;
  assert.equal((await w.parent.post(`/api/parent/children/${w.ada}/child-lessons/${L}/1/stop`, {})).status, 200);
  assert.equal((await given(w, w.ada, { ...SPAN, samples: SHEET })).mark, mark);
  assert.equal((await withdraw(w.desk)).status, 200);
  const after = await given(w, w.ada, { ...SPAN, samples: SHEET });
  assert.deepEqual([after.samples[0].withdrawn, after.samples[0].questions.length, after.lines[0].withdrawn], [true, 1, true]);
  assert.equal((await w.a.get(`/api/student/worksheets/${L}/1`)).status, 404, 'the packet opens nothing for a child');
  const refused = { samples: [{ lessonId: LESSON, version: 2 }] };
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, ...refused })), [409, 'sample_not_in_record'], 'a version only the sibling worked on');
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, samples: [{ lessonId: 'grade-2/math/none', version: 1 }] })), [409, 'sample_not_in_record']);
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, subjects: ['ela'], samples: SHEET })), [409, 'sample_not_in_record']);
  assert.deepEqual(reply(await w.packet(w.ada, { from: '2026-11-03', to: '2026-11-03', samples: SHEET })), [409, 'sample_not_in_record']);
  assert.deepEqual([(await given(w, w.ada, SPAN)).samples, (await given(w, w.ada, SPAN)).lines.length], [[], 1]);
  for (const bad of [{ subjects: null }, { subjects: ['<b>'] }, { samples: null }, { samples: [...SHEET, ...SHEET] }, { results: 'yes' }, { notes: undefined }]) assert.equal((await w.packet(w.ada, { ...SPAN, ...bad })).status, 400, JSON.stringify(bad));
});

test('E12: an answer, a change and a removal each give the packet another mark; asking again does not', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, [['w-gp1', 1, 'right', NOV]]);
  const body = entry({ note: null });
  await w.write(w.ada, body);
  const marks = [];
  const look = async () => { const { mark } = await given(w, w.ada, { ...SPAN, samples: SHEET }); marks.push(mark); return mark; };
  assert.equal(await look(), await look());
  addTries(w, w.ada, [['w-gp1', 2, 'right', NOV + 1]]);
  await look();
  await w.change(w.ada, body.id, { ...body, title: 'TEST: other words', revision: 1 });
  await look();
  await w.remove(w.ada, body.id, 2);
  await look();
  assert.equal(new Set(marks).size, 4);
  w.clock.t += 2 * DAY;
  await w.signIn();
  assert.equal(await look(), marks.at(-2), 'the day it is made is not part of what is compared');
});

test('E4: 2,000 answers in the samples are the most, and one more is refused and not cut off', async () => {
  const w = await recordWorld();
  const list = (count) => ALL.flatMap((id) => Array.from({ length: 300 }, (_, i) => [id, i + 1, 'kept', NOV + i])).slice(0, count);
  w.db.exec('BEGIN');
  addTries(w, w.ada, list(2000));
  w.db.exec('COMMIT');
  const out = await given(w, w.ada, { ...SPAN, samples: SHEET });
  assert.equal(out.samples[0].questions.reduce((sum, q) => sum + q.tries.length, 0), 2000);
  addTries(w, w.ada, list(2001).slice(2000));
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, samples: SHEET })), [409, 'sample_too_long']);
});

test('E4: lines of subjects left out do not count towards the most; what only fewer days can make less says so', async () => {
  const w = await recordWorld();
  const add = w.db.sqlite.prepare("INSERT INTO record_entry (family_id, child_id, id, day, kind, title, subject, readings, revision, created_at, changed_at) VALUES (?, ?, ?, '2026-11-02', 'reading', 'TEST', ?, '[]', 1, 1, 1)");
  const fill = (subject, from, to) => { w.db.exec('BEGIN'); for (let i = from; i < to; i += 1) add.run(w.familyId, w.ada, `test-${subject}-${String(i).padStart(8, '0')}`, subject); w.db.exec('COMMIT'); };
  fill('math', 0, 1);
  fill('ela', 0, 5000);
  const one = await given(w, w.ada, { ...SPAN, subjects: ['math'] });
  assert.deepEqual([one.lines.length, one.leftOut], [1, ['ela']]);
  assert.equal((await given(w, w.ada, { ...SPAN, subjects: ['ela'] })).lines.length, 5000);
  // The only chosen line is the last of all that is read: 5,001 others stand before it.
  fill('ela', 5000, 5001);
  assert.equal(w.db.sqlite.prepare('SELECT subject FROM record_entry ORDER BY created_at, id LIMIT 1 OFFSET 5001').get().subject, 'math');
  assert.equal((await given(w, w.ada, { ...SPAN, subjects: ['math'] })).lines.length, 1);
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, subjects: ['ela', 'math'] })), [409, 'record_too_long']);
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, subjects: ['ela'] })), [409, 'record_too_long'], '5,001 chosen lines');
  fill('ela', 5001, 20_000);
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, subjects: ['math'] })), [409, 'days_too_full']);
  assert.equal((await given(w, w.ada, { from: '2026-11-01', to: '2026-11-01', subjects: ['math'] })).lines.length, 0);
});

test('E4: what is of the days beside the chosen ones does not count towards the most', async () => {
  const w = await recordWorld();
  w.db.exec('BEGIN');
  addTries(w, w.ada, ALL.slice(0, 8).flatMap((id) => Array.from({ length: 250 }, (_, i) => [id, i + 1, 'kept', NOV + i])));
  w.db.exec('COMMIT');
  addTries(w, w.ada, [['w-ext1', 1, 'kept', NOV + DAY]]);
  for (const [day, count] of [['2026-11-02', 2000], ['2026-11-03', 1]]) {
    const out = await given(w, w.ada, { from: day, to: day, samples: SHEET });
    const tries = out.samples[0].questions.flatMap((q) => q.tries.map((t) => `${q.id} ${t.tryNumber} ${t.day}`)).sort();
    const wanted = count === 1 ? ['w-ext1 1 2026-11-03'] : ALL.slice(0, 8).flatMap((id) => Array.from({ length: 250 }, (_, i) => `${id} ${i + 1} 2026-11-02`)).sort();
    assert.deepEqual(tries, wanted, day);
  }
  assert.deepEqual(reply(await w.packet(w.ada, { ...SPAN, samples: SHEET })), [409, 'sample_too_long']);
});

test('E17: without a subscription the record can be read, written and printed', async () => {
  const w = await recordWorld();
  w.db.exec('UPDATE family_billing SET free_access = 0');
  const env = { config: { ...(await import('../helpers/direct.mjs')).config, billing: { secretKey: 'sk_test_x', webhookSecret: 'whsec_x', price: 'price_x' } } };
  Object.assign(w.parent.env, env);
  addTries(w, w.ada, [['w-gp1', 1, 'right', NOV]]);
  assert.equal((await w.parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version: 1, sha256: w.identity[1], childIds: [w.ada] })).json.error, 'subscription_needed', 'this family has none');
  assert.equal((await w.write(w.ada, entry())).status, 200);
  assert.equal((await w.log(w.ada, SPAN.from, SPAN.to)).lines.length, 2);
  assert.equal((await given(w, w.ada, { ...SPAN, samples: SHEET })).samples.length, 1);
  assert.equal(rows(w.db, 'SELECT 1 FROM record_entry').length, 1);
});
