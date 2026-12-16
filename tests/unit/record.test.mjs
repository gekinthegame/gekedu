// The learning record's server part (docs/LEARNING_RECORD.md section 6): days, the lines of the log,
// and the parent's own entries. The packet is in record-packet.test.mjs. Everything is invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { memoryDatabase } from '../helpers/direct.mjs';
import { rows, reply, L, LESSON } from '../helpers/lesson-library.mjs';
import { KIND } from '../../site/js/record-words.js';
import { recordWorld, addTries, at, entry, WRITTEN } from '../helpers/record-world.mjs';
import { isDay, dayOf, firstSpan, spanOf, checkZone, noteZone, ZoneError, timesOf } from '../../api/src/record-days.js';
import worker from '../../api/src/worker.js';

const NY = 'America/New_York';
const code = (fn) => { try { fn(); return null; } catch (err) { return err.code ?? err.message; } };

test('E1: days are real dates; a span has at most 366 of them; the first one offered begins on the latest 1 August', () => {
  assert.deepEqual(['2028-02-29', '2027-02-29', '2026-13-01', '2026-11-31', '2026-1-01', null, '0026-01-01', '2026-11-01 '].map(isDay), [true, false, false, false, false, false, false, false]);
  assert.deepEqual([code(() => spanOf('2027-08-01', '2028-07-31')), code(() => spanOf('2027-08-01', '2028-08-01')), code(() => spanOf('2026-11-02', '2026-11-01')), code(() => spanOf('2026-11-01', undefined))], [null, 'too_many_days', 'bad_days', 'bad_days']);
  assert.deepEqual(['2027-01-15', '2026-07-31', '2026-08-01'].map((d) => firstSpan(d).from), ['2026-08-01', '2025-08-01', '2026-08-01']);
});

test('E1: a day is a date of the school\'s zone, also when it has 23 or 25 hours', () => {
  const day = (iso) => dayOf(NY, Date.parse(iso));
  assert.deepEqual([day('2026-11-01T03:59:59Z'), day('2026-11-01T04:00:00Z'), day('2026-11-02T04:59:59Z'), day('2026-11-02T05:00:00Z')], ['2026-10-31', '2026-11-01', '2026-11-01', '2026-11-02']);
  assert.deepEqual([day('2027-03-14T04:59:59Z'), day('2027-03-14T05:00:00Z'), day('2027-03-15T03:59:59Z'), day('2027-03-15T04:00:00Z')], ['2027-03-13', '2027-03-14', '2027-03-14', '2027-03-15']);
  assert.equal(dayOf(NY, Number.MAX_SAFE_INTEGER), null);
});

test('E1: the zone is noted once; another one is refused and changes nothing, and the old one works again', async () => {
  const db = memoryDatabase();
  assert.equal(await checkZone(db, NY), null);
  await noteZone(db, NY);
  await noteZone(db, NY);
  const before = rows(db, 'SELECT * FROM record_zone');
  await assert.rejects(noteZone(db, 'America/Chicago'), (err) => err instanceof ZoneError && /America\/New_York/.test(err.message));
  assert.deepEqual(rows(db, 'SELECT * FROM record_zone'), before);
  await noteZone(db, NY);
});

test('E1: the times of a day are exactly its own, in zones far from UTC and where the clocks change', () => {
  for (const zone of [NY, 'America/Chicago', 'UTC', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Australia/Lord_Howe', 'America/Havana', 'Asia/Kathmandu']) {
    for (const [from, to] of [['2026-11-01', '2026-11-01'], ['2027-03-14', '2027-03-14'], ['2028-02-29', '2028-02-29'], ['2026-12-31', '2027-01-01'], ['2026-08-01', '2027-07-31']]) {
      const [first, last] = timesOf(zone, { from, to });
      assert.deepEqual([dayOf(zone, first - 1) < from, dayOf(zone, first), dayOf(zone, last), dayOf(zone, last + 1) > to], [true, from, to, true], `${zone} ${from}`);
    }
  }
  const hours = (day) => { const [first, last] = timesOf(NY, { from: day, to: day }); return (last + 1 - first) / 3600000; };
  assert.deepEqual(['2026-11-01', '2027-03-14', '2026-11-02'].map(hours), [25, 23, 24]);
});

test('E1: the hosted server looks at the settings and the zone of every request, also after they were changed while it runs', async () => {
  const [one, other] = [memoryDatabase(), memoryDatabase()];
  await noteZone(other, 'America/Chicago');
  const ask = (db, zone) => worker.fetch(new Request('http://localhost:8787/api/session'), { DB: db, SITE_ORIGINS: 'http://localhost:8090', SCHOOL_TZ: zone });
  assert.equal((await ask(one, NY)).status, 200);
  const everything = (db) => JSON.stringify(rows(db, "SELECT name FROM sqlite_master WHERE type = 'table'").map(({ name }) => rows(db, `SELECT * FROM "${name}"`)));
  const before = everything(one);
  const begin = new Request('http://localhost:8787/api/signup/options', { method: 'POST', headers: { origin: 'http://localhost:8090', 'content-type': 'application/json' }, body: '{}' });
  await assert.rejects(worker.fetch(begin, { DB: one, SITE_ORIGINS: 'http://localhost:8090', SCHOOL_TZ: 'America/Chicago' }), ZoneError);
  assert.equal(everything(one), before, 'a refused request writes nothing');
  for (const [db, zone] of [[one, 'America/Chicago'], [other, NY]]) {
    await assert.rejects(ask(db, zone), ZoneError);
    assert.deepEqual(rows(db, 'SELECT zone FROM record_zone'), [{ zone: db === one ? NY : 'America/Chicago' }]);
  }
  for (const [db, zone] of [[other, 'America/Chicago'], [one, NY]]) assert.equal((await ask(db, zone)).status, 200);
  // Several first requests at once, and with two settings: one zone is kept, and whoever has the other one is refused.
  const fresh = memoryDatabase();
  const replies = await Promise.allSettled([NY, NY, 'America/Chicago', NY].map((zone) => ask(fresh, zone)));
  assert.deepEqual([replies.map((r) => r.status), rows(fresh, 'SELECT zone FROM record_zone')], [['fulfilled', 'fulfilled', 'rejected', 'fulfilled'], [{ zone: NY }]]);
});

test('E1: the first and the last day count, and the ones beside them do not', async () => {
  const w = await recordWorld();
  addTries(w, w.ada, [['w-gp1', 1, 'right', at('2026-11-01T03:59:59Z')], ['w-gp2', 1, 'right', at('2026-11-01T04:00:00Z')], ['w-ip1', 1, 'right', at('2026-11-03T04:59:59Z')], ['w-ip2', 1, 'right', at('2026-11-03T05:00:00Z')]]);
  const log = await w.log(w.ada, '2026-11-01', '2026-11-02');
  assert.deepEqual(log.lines.map((l) => [l.day, l.questions]), [['2026-11-01', 1], ['2026-11-02', 1]]);
  for (const query of ['?from=2026-11-01', '?from=2026-02-30&to=2026-03-01', '?from=2026-11-02&to=2026-11-01']) assert.deepEqual(reply(await w.parent.get(`${w.path(w.ada)}${query}`)), [400, 'bad_days']);
  assert.deepEqual(reply(await w.parent.get(`${w.path(w.ada)}?from=2025-01-01&to=2026-11-01`)), [400, 'too_many_days']);
});

test('E2: the example of the design: 4 questions, 2 of 2 marked first tries right, 1 retry, 1 handed in and not marked', async () => {
  const w = await recordWorld();
  const now = at('2026-11-01T15:00:00Z');
  addTries(w, w.ada, [['w-gp1', 1, 'wrong', at('2026-10-31T15:00:00Z')], ['w-gp1', 2, 'right', now], ['w-ext1', 1, 'kept', now + 1], ['w-ae1', 1, 'right', now + 2], ['w-ip1', 1, 'right', now + 3]]);
  const [line, ...more] = (await w.log(w.ada, '2026-11-01', '2026-11-01')).lines;
  assert.equal(more.length, 0);
  assert.deepEqual([line.source, line.subject, line.questions, line.marked, line.right, line.retries, line.kept], ['app', 'math', 4, 2, 2, 1, 1]);
});

test('E2: a day with only retries or writing has no first-try result; days, versions and children are kept apart; a try sent twice counts once', async () => {
  const w = await recordWorld({ versions: 2 });
  const [first, second] = [at('2026-11-02T15:00:00Z'), at('2026-11-03T15:00:00Z')];
  addTries(w, w.ada, [['w-gp1', 1, 'wrong', first], ['w-gp1', 2, 'wrong', second], ['w-ext1', 1, 'kept', second]]);
  addTries(w, w.ada, [['w-gp1', 1, 'right', second]], 2);
  addTries(w, w.ben, [['w-gp1', 1, 'right', second]]);
  const { lines } = await w.log(w.ada, '2026-11-01', '2026-11-04');
  assert.deepEqual(lines.map((l) => [l.day, l.version, l.questions, l.marked, l.right, l.retries, l.kept]), [['2026-11-02', 1, 1, 1, 0, 0, 0], ['2026-11-03', 1, 2, 0, 0, 1, 1], ['2026-11-03', 2, 1, 1, 1, 0, 0]]);
  const press = { tryId: randomUUID(), questionId: 'w-ip4', answer: { number: 37 }, clientAt: Date.now() };
  for (let i = 0; i < 2; i += 1) assert.equal((await w.a.post(`/api/student/worksheets/${L}/1/tries`, press)).status, 200);
  const today = await w.log(w.ada);
  assert.equal(today.lines.filter((l) => l.day === today.today && l.questions === 1 && l.marked === 1).length, 1);
});

test('E3: the computer\'s own clock is named when it gives another day, and ignored when it gives none', async () => {
  const w = await recordWorld();
  const now = at('2026-11-02T15:00:00Z');
  addTries(w, w.ada, [['w-gp1', 1, 'right', now, at('2026-10-30T15:00:00Z')], ['w-gp2', 1, 'right', now, Number.MAX_SAFE_INTEGER], ['w-ip1', 1, 'right', now, now - 60_000], ['w-ip2', 1, 'right', now, null]]);
  const [line] = (await w.log(w.ada, '2026-11-01', '2026-11-03')).lines;
  assert.deepEqual([line.day, line.clockDays], ['2026-11-02', ['2026-10-30']]);
});

test('E4: more than 300 lines all arrive, 5,000 are the most, and one more is refused', async () => {
  const w = await recordWorld();
  const add = w.db.sqlite.prepare("INSERT INTO record_entry (family_id, child_id, id, day, kind, title, readings, revision, created_at) VALUES (?, ?, ?, '2026-11-02', 'other', 'TEST', '[]', 1, 1)");
  w.db.exec('BEGIN');
  for (let i = 0; i < 5000; i += 1) add.run(w.familyId, w.ada, `test-${i}`);
  w.db.exec('COMMIT');
  assert.equal((await w.log(w.ada, '2026-11-01', '2026-11-03')).lines.length, 5000);
  add.run(w.familyId, w.ada, 'test-more');
  assert.deepEqual(reply(await w.parent.get(`${w.path(w.ada)}?from=2026-11-01&to=2026-11-03`)), [409, 'record_too_long']);
});

test('E5: the day it was written and the day of the last change are the server\'s and always there; nothing in the future', async () => {
  const w = await recordWorld({ now: at('2026-11-04T15:00:00Z') });
  const body = entry({ day: '2026-11-02', createdAt: 5, created_at: 5, changedAt: 5 });
  const made = await w.write(w.ada, body);
  assert.deepEqual([made.status, made.json.entry.createdAt, made.json.entry.changedAt], [200, at('2026-11-04T15:00:00Z'), null]);
  w.clock.t = at('2026-11-05T15:00:00Z');
  await w.signIn();
  const changed = await w.change(w.ada, body.id, { ...body, title: 'TEST: changed', revision: 1 });
  const moved = await w.change(w.ada, body.id, { ...body, title: 'TEST: changed', day: '2026-11-01', revision: 2 });
  assert.deepEqual([changed.status, moved.status], [200, 200]);
  const [line] = (await w.log(w.ada, '2026-11-01', '2026-11-05')).lines;
  assert.deepEqual([line.day, line.createdAt, line.changedAt, line.source], ['2026-11-01', at('2026-11-04T15:00:00Z'), at('2026-11-05T15:00:00Z'), 'parent']);
  const late = await w.write(w.ada, entry({ day: '2026-11-06' }));
  assert.deepEqual([late.status, late.json.field], [422, 'future']);
});

test('E5: an entry that is not in order is refused and names the field', async () => {
  const w = await recordWorld();
  const cases = { day: { day: '2026-02-30' }, kind: { kind: 'party' }, title: { title: ' \n ' }, subject: { subject: 'Math!' }, minutes: { minutes: 0 }, readings: { readings: 'one' }, note: { note: 'x'.repeat(2001) }, lesson: { kind: 'worksheet', readings: ['TEST'], lessonId: LESSON, version: 1 } };
  for (const [field, change] of Object.entries(cases)) {
    const res = await w.write(w.ada, entry(change));
    assert.deepEqual([res.status, res.json.field], [422, field], field);
  }
  assert.equal(rows(w.db, 'SELECT 1 FROM record_entry').length, 0);
});

test('E5: every kind the parent asked for can be written and comes back; the page has a word for each', async () => {
  const w = await recordWorld();
  const kinds = ['reading', 'writing', 'paper', 'hands-on', 'lab', 'art', 'pe', 'outing', 'other'];
  for (const kind of kinds) assert.equal((await w.write(w.ada, entry({ kind }))).status, 200, kind);
  assert.deepEqual((await w.log(w.ada, '2026-11-01', '2026-11-01')).lines.map((line) => line.kind).sort(), [...kinds].sort());
  assert.deepEqual(Object.keys(KIND), kinds);
});

test('E6: a create sent again is one entry; a changed or a removed one is never written over, whatever the first words were', async () => {
  const w = await recordWorld();
  const [A, B, C] = ['A', 'B', 'C'].map((name) => ({ title: `TEST ${name}`, readings: [`TEST BOOK ${name}`] }));
  for (const first of [A, C]) {
    const id = randomUUID();
    const send = (words) => w.write(w.ada, entry({ id, ...words }));
    assert.deepEqual([reply(await send(first)), reply(await send(first))], [[200, null], [200, null]]);
    assert.deepEqual(reply(await send(B)), [409, 'entry_id_conflict']);
    assert.equal((await w.change(w.ada, id, { ...entry({ id, ...B }), revision: 1 })).status, 200);
    for (const late of [A, B, C]) assert.deepEqual(reply(await send(late)), [409, 'entry_changed_since']);
    assert.deepEqual(rows(w.db, 'SELECT title, readings, revision FROM record_entry WHERE id = ?', id), [{ title: 'TEST B', readings: '["TEST BOOK B"]', revision: 2 }]);
    assert.equal((await w.remove(w.ada, id, 2)).status, 200);
    for (const late of [A, B, C]) assert.deepEqual(reply(await send(late)), [409, 'entry_removed']);
  }
  assert.equal((await w.log(w.ada)).lines.length, 0);
});

test('E6: of two changes, and of a change and a removal, one is done and the other is told; a lost reply can be asked for again', async () => {
  const w = await recordWorld();
  const body = entry();
  await w.write(w.ada, body);
  const change = (title, revision) => w.change(w.ada, body.id, { ...body, title, revision });
  const both = await Promise.all([change('TEST one', 1), change('TEST two', 1)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  assert.equal(both.find((r) => r.status === 409).json.error, 'entry_changed');
  const kept = rows(w.db, 'SELECT title, revision FROM record_entry')[0];
  assert.equal(kept.revision, 2);
  assert.equal((await change(kept.title, 1)).status, 200, 'the same change after a lost reply');
  assert.deepEqual(reply(await w.remove(w.ada, body.id, 1)), [409, 'entry_changed']);
  assert.equal((await change('TEST readings only', 2)).status, 200);
  for (let i = 0; i < 2; i += 1) assert.deepEqual((await w.remove(w.ada, body.id, 3)).json, { removed: true });
  assert.deepEqual(reply(await change('TEST late', 3)), [409, 'entry_removed']);
  assert.equal(rows(w.db, 'SELECT title FROM record_entry')[0].title, null);
});

test('E7: a removed entry keeps no words, and the database itself refuses to bring it back or to delete it', async () => {
  const w = await recordWorld();
  const body = entry({ title: 'TEST-SECRET title', note: 'TEST-SECRET note', readings: ['TEST-SECRET book'] });
  await w.write(w.ada, body);
  await w.remove(w.ada, body.id, 1);
  const [row] = rows(w.db, 'SELECT * FROM record_entry');
  assert.deepEqual(Object.keys(row).filter((name) => row[name] !== null).sort(), ['child_id', 'created_at', 'family_id', 'id', 'removed_at', 'revision']);
  assert.throws(() => w.db.exec("UPDATE record_entry SET removed_at = NULL, title = 'back', kind = 'other', day = '2026-11-01', readings = '[]', revision = 9"), /stays removed/);
  assert.throws(() => w.db.exec('DELETE FROM record_entry'), /never deleted/);
  assert.equal(JSON.stringify(await w.log(w.ada)).includes('TEST-SECRET'), false);
});

test('E8: titles of readings: each once, on the parent\'s entry or on the worksheet\'s line of that day, and on no other', async () => {
  const w = await recordWorld();
  const now = at('2026-11-02T15:00:00Z');
  addTries(w, w.ada, [['w-gp1', 1, 'right', now], ['w-gp1', 2, 'right', now + 24 * 3600 * 1000]]);
  await w.write(w.ada, entry({ day: '2026-11-02', minutes: 20, readings: ['TEST Poem  One', 'test poem one', 'TEST Poem Two', ' '] }));
  const sheet = { kind: 'worksheet', day: '2026-11-02', lessonId: LESSON, version: 1, readings: ['TEST Poem One'] };
  assert.equal((await w.write(w.ada, entry(sheet))).status, 200);
  assert.deepEqual(reply(await w.write(w.ada, entry(sheet))), [409, 'readings_there']);
  assert.equal((await w.write(w.ada, entry({ ...sheet, day: '2026-11-01' }))).json.field, 'lesson', 'not a day it was worked on');
  assert.equal((await w.write(w.ben, entry(sheet))).json.field, 'lesson', 'not a child who worked on it');
  const { lines } = await w.log(w.ada, '2026-11-01', '2026-11-04');
  assert.deepEqual(lines.map((l) => [l.kind, l.day, l.kind === 'worksheet' ? l.readings?.titles ?? null : l.readings, l.minutes ?? null]),
    [['worksheet', '2026-11-02', ['TEST Poem One'], null], ['reading', '2026-11-02', ['TEST Poem One', 'TEST Poem Two'], 20], ['worksheet', '2026-11-03', null, null]]);
  const held = lines[0].readings;
  assert.equal((await w.change(w.ada, held.id, { ...entry(sheet), day: '2026-11-03', revision: 1 })).json.field, 'kind', 'it stays with its worksheet');
  assert.equal((await w.remove(w.ada, held.id, 1)).status, 200);
  assert.equal((await w.write(w.ada, entry(sheet))).status, 200, 'after a removal new titles can be written');
});

test('E13: another family, a child, the operator and a signed-out caller get nothing and write nothing', async () => {
  const w = await recordWorld();
  const body = entry();
  await w.write(w.ada, body);
  const path = w.path(w.ada);
  const asked = [['get', path], ['post', `${path}/packet`, {}], ['post', `${path}/entries`, entry()], ['put', `${path}/entries/${body.id}`, { ...body, revision: 1 }], ['delete', `${path}/entries/${body.id}`, { revision: 1 }]];
  const before = JSON.stringify(rows(w.db, 'SELECT * FROM record_entry'));
  for (const [who, client, status] of [['another family', w.stranger, 404], ['a child', w.a, 403], ['the operator', w.desk, 401], ['nobody', w.nobody, 401]]) {
    for (const [method, url, sent] of asked) assert.equal((await client.request(method.toUpperCase(), url, sent)).status, status, `${who} ${method}`);
  }
  // A sibling's path does not reach the entry either.
  assert.deepEqual(reply(await w.change(w.ben, body.id, { ...body, revision: 1 })), [404, 'not_found']);
  assert.deepEqual(reply(await w.remove(w.ben, body.id, 1)), [404, 'not_found']);
  // An id of this family's entry, sent by another family for its own child, is that family's own entry.
  assert.equal((await w.stranger.post(`${w.path(w.stranger.childId)}/entries`, { ...body, title: 'TEST stranger' })).status, 200);
  assert.equal(JSON.stringify(rows(w.db, 'SELECT * FROM record_entry WHERE family_id = ?', w.familyId)), before);
});

test('E15: a failure says nothing of the words that were sent', async () => {
  const w = await recordWorld();
  const said = [];
  w.parent.env.log = (text) => said.push(text);
  w.db.beforeExecute = (sql) => { if (/INSERT INTO record_entry/.test(sql)) throw new Error('TEST: the disk is full'); };
  const res = await w.write(w.ada, entry({ title: WRITTEN, note: WRITTEN }));
  w.db.beforeExecute = null;
  assert.equal(res.status, 500);
  assert.equal(said.length, 1);
  assert.equal(`${said}${JSON.stringify(res.json)}`.includes(WRITTEN), false);
});
