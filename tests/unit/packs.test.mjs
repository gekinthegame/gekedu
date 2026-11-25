// Pack validation, reproducible generated questions, immutable approved versions, and the database's
// own append-only rules (docs/PHASE_2A.md checks C4, C5, C14, C16).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { validatePack, materializeStage, itemForStudent, gradeAnswer, normaliseAnswer, STAGES } from '../../api/src/packs.js';
import { numberWords, expandedForm, generate } from '../../api/src/generators.js';
import { importPackDrafts, schoolDay, addDays } from '../../api/src/learning.js';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';

const packText = readFileSync(path.join(ROOT, 'content', 'packs', 'math-MA.2.NSO.1.1-v1.json'), 'utf8');
const fresh = () => JSON.parse(packText);
const problemsWith = (change) => { const pack = fresh(); change(pack); return validatePack(pack).join(' | '); };

test('the shipped pack is well formed', () => {
  assert.deepEqual(validatePack(fresh()), []);
});

test('validation names what is wrong with a malformed pack', () => {
  assert.match(validatePack(null).join(), /not a JSON object/);
  assert.match(problemsWith((p) => { p.schema = 2; }), /schema must be 1/);
  assert.match(problemsWith((p) => { p.packId = 'MA.2.NSO.1.1'; }), /packId must look like/);
  assert.match(problemsWith((p) => { p.standard = 'math/OTHER'; }), /standard must equal packId/);
  assert.match(problemsWith((p) => { p.version = '1'; }), /version must be a whole number/);
  assert.match(problemsWith((p) => { p.version = 1.5; }), /version must be a whole number/);
  assert.match(problemsWith((p) => { p.title = ''; }), /title is required/);
  // Theme: exactly one of a pinned theme or the test exemption.
  assert.match(problemsWith((p) => { delete p.themeExempt; }), /either a pinned theme or themeExempt/);
  assert.match(problemsWith((p) => { p.themeExempt = 'because'; }), /themeExempt must be/);
  assert.match(problemsWith((p) => { p.theme = { themeId: 'superheroes', version: 1, manifestSha256: 'a'.repeat(64) }; }), /not both/);
  assert.match(problemsWith((p) => { delete p.themeExempt; p.theme = { themeId: 'superheroes', version: 'latest', manifestSha256: 'a'.repeat(64) }; }), /"latest" is not allowed/);
  assert.match(problemsWith((p) => { delete p.themeExempt; p.theme = { themeId: 'superheroes', version: 1 }; }), /manifestSha256/);
  assert.equal(problemsWith((p) => { delete p.themeExempt; p.theme = { themeId: 'superheroes', version: 1, manifestSha256: 'a'.repeat(64) }; }), '');
  // Stages and items.
  assert.match(problemsWith((p) => { delete p.stages.review; }), /stage "review" is missing/);
  assert.match(problemsWith((p) => { p.stages.bonus = {}; }), /unknown stage "bonus"/);
  assert.match(problemsWith((p) => { p.stages.guided.items[1].id = p.stages.guided.items[0].id; }), /used twice/);
  assert.match(problemsWith((p) => { p.stages.learn.items[0].id = p.stages.guided.items[0].id; }), /used twice/);
  assert.match(problemsWith((p) => { p.stages.guided.items[0].type = 'essay'; }), /unknown type "essay"/);
  assert.match(problemsWith((p) => { p.stages.guided.items[0].answer = { equals: '234' }; }), /answer.equals must be a whole number/);
  assert.match(problemsWith((p) => { p.stages.guided.items[2].answer = { index: 9 }; }), /answer.index must point/);
  assert.match(problemsWith((p) => { p.stages.guided.items[2].options = ['571', '571', '507']; }), /options must all be different/);
  assert.match(problemsWith((p) => { p.stages.guided.items[1].visual = { kind: 'hologram' }; }), /cannot draw \(hologram\)/);
  assert.match(problemsWith((p) => { p.stages.learn.items[0].type = 'choice'; }), /holds only "explain"/);
  // Assessment rules.
  assert.match(problemsWith((p) => { p.stages.mastery.generators = p.stages.mastery.generators.slice(0, 3); }), /mastery: needs at least 8 questions/);
  assert.match(problemsWith((p) => { p.stages.mastery.passPercent = 10; }), /passPercent must be a whole number from 50 to 100/);
  assert.match(problemsWith((p) => { delete p.stages.mastery.passPercent; }), /passPercent/);
  assert.match(problemsWith((p) => { p.stages.practice.passPercent = 80; }), /only mastery and review have a pass mark/);
  assert.match(problemsWith((p) => { p.stages.mastery.items = [{ id: 'm1', type: 'number-entry', prompt: 'x', answer: { equals: 1 }, hint: 'psst' }]; }), /may not carry a hint/);
  // Generators.
  assert.match(problemsWith((p) => { p.stages.practice.generators[0].generator = 'make-it-up'; }), /unknown generator make-it-up version 1/);
  assert.match(problemsWith((p) => { p.stages.practice.generators[0].version = 2; }), /unknown generator expanded-to-standard version 2/);
  assert.match(problemsWith((p) => { p.stages.practice.generators[0].params = { min: 5, max: 9999 }; }), /0 <= min <= max <= 1000/);
  assert.match(problemsWith((p) => { p.stages.practice.generators[0].params = { min: 100, max: 105 }; }), /at least 30 numbers/);
  assert.match(problemsWith((p) => { p.stages.practice.generators[0].count = 0; }), /count from 1 to 20/);
});

test('generated questions are a pure function of generator, version, parameters, seed, and index (C5)', () => {
  const pack = fresh();
  for (const stage of STAGES) {
    const a = materializeStage(pack, stage, 'seed-one');
    assert.deepEqual(materializeStage(pack, stage, 'seed-one'), a, `${stage} rebuilds identically`);
    assert.equal(new Set(a.map((i) => i.id)).size, a.length, `${stage} has no duplicate items`);
  }
  const one = materializeStage(pack, 'mastery', 'seed-one');
  const two = materializeStage(pack, 'mastery', 'seed-two');
  assert.notDeepEqual(one, two, 'another seed gives other questions');
  assert.deepEqual(one.map((i) => i.id), two.map((i) => i.id), 'but the same item slots');
  for (const item of one) {
    assert.deepEqual(Object.keys(item.generator).sort(), ['id', 'index', 'params', 'seed', 'slot', 'version']);
    // Rebuilding one question from its recorded identity alone gives the same question.
    const [again] = generate({ ...item.generator, count: item.generator.index + 1, taken: new Set() }).slice(-1);
    assert.equal(again.id, item.id);
  }
  // Changing a parameter changes the question stream; an unrelated stage is unaffected.
  const changed = fresh();
  changed.stages.mastery.generators[0].params.max = 500;
  assert.notDeepEqual(materializeStage(changed, 'mastery', 'seed-one')[0], one[0]);
  assert.deepEqual(materializeStage(changed, 'review', 'seed-one'), materializeStage(pack, 'review', 'seed-one'));
});

test('every generated question is correct and has four different choices, across many seeds', () => {
  const pack = fresh();
  for (let s = 0; s < 150; s += 1) {
    for (const stage of ['practice', 'mastery', 'review']) {
      const items = materializeStage(pack, stage, `seed-${s}`);
      const asked = new Set();
      for (const item of items) {
        const key = `${item.generator.id}:${item.prompt}:${JSON.stringify(item.visual ?? null)}`;
        assert.equal(asked.has(key), false, `repeated question in ${stage}: ${key}`);
        asked.add(key);
        if (item.type === 'choice') {
          assert.equal(item.options.length, 4, item.prompt);
          assert.equal(new Set(item.options).size, 4, item.prompt);
          const n = Number(/\d+/.exec(item.prompt)?.[0]);
          const correct = item.options[item.answer.index];
          if (item.generator.id === 'standard-to-expanded') assert.equal(correct, expandedForm(n));
          if (item.generator.id === 'standard-to-word') assert.equal(correct, numberWords(n));
          if (item.generator.id === 'word-to-standard') assert.equal(item.prompt, `Which number is "${numberWords(Number(correct))}"?`);
        } else {
          const n = item.answer.equals;
          assert.ok(Number.isInteger(n) && n >= 0 && n <= 1000);
          if (item.generator.id === 'expanded-to-standard') assert.equal(item.prompt, `What number is ${expandedForm(n)}?`);
          if (item.generator.id === 'blocks-to-standard') assert.equal(item.visual.value, n);
        }
      }
    }
  }
});

test('number words and expanded form are right at the edges', () => {
  const words = { 0: 'zero', 7: 'seven', 10: 'ten', 13: 'thirteen', 20: 'twenty', 45: 'forty-five', 100: 'one hundred', 101: 'one hundred one',
    110: 'one hundred ten', 115: 'one hundred fifteen', 305: 'three hundred five', 740: 'seven hundred forty', 999: 'nine hundred ninety-nine', 1000: 'one thousand' };
  for (const [n, text] of Object.entries(words)) assert.equal(numberWords(Number(n)), text);
  const expanded = { 0: '0', 7: '7', 40: '40', 47: '40 + 7', 305: '300 + 5', 350: '300 + 50', 462: '400 + 60 + 2', 900: '900', 1000: '1000' };
  for (const [n, text] of Object.entries(expanded)) assert.equal(expandedForm(Number(n)), text);
  assert.throws(() => numberWords(1001));
  // Every number has a different word form and a different expanded form.
  assert.equal(new Set(Array.from({ length: 1001 }, (_, n) => numberWords(n))).size, 1001);
  assert.equal(new Set(Array.from({ length: 1001 }, (_, n) => expandedForm(n))).size, 1001);
});

test('a mastery or review question is sent without its answer or hint; grading uses the approved item (C16)', () => {
  const pack = fresh();
  for (const stage of ['mastery', 'review']) {
    for (const item of materializeStage(pack, stage, 'x')) {
      const shown = itemForStudent(item, stage);
      assert.deepEqual(Object.keys(shown).filter((k) => ['answer', 'hint', 'generator'].includes(k)), []);
      assert.equal(JSON.stringify(shown).includes('"equals"'), false);
    }
  }
  const [practice] = materializeStage(pack, 'practice', 'x');
  assert.ok(itemForStudent(practice, 'practice').answer, 'practice keeps the answer for immediate feedback');
  const number = { type: 'number-entry', answer: { equals: 462 } };
  assert.equal(gradeAnswer(number, normaliseAnswer(number, { value: 462, correct: false })), true);
  assert.equal(gradeAnswer(number, normaliseAnswer(number, { value: 426, correct: true })), false);
  for (const bad of [null, 5, '462', [], {}, { value: '462' }, { value: 4.5 }, { value: -1 }]) assert.equal(normaliseAnswer(number, bad), null);
  const choice = { type: 'choice', options: ['a', 'b', 'c'], answer: { index: 2 } };
  assert.equal(gradeAnswer(choice, normaliseAnswer(choice, { index: 2 })), true);
  assert.equal(gradeAnswer(choice, normaliseAnswer(choice, { index: 0 })), false);
  for (const bad of [{ index: 3 }, { index: -1 }, { index: '2' }, { value: 2 }]) assert.equal(normaliseAnswer(choice, bad), null);
});

test('school days follow the school time zone, and day arithmetic crosses months and years', () => {
  // 03:30 UTC on 1 December is still 30 November in New York.
  assert.equal(schoolDay('America/New_York', Date.UTC(2026, 11, 1, 3, 30)), '2026-11-30');
  assert.equal(schoolDay('America/New_York', Date.UTC(2026, 11, 1, 5, 30)), '2026-12-01');
  assert.equal(schoolDay('UTC', Date.UTC(2026, 11, 1, 3, 30)), '2026-12-01');
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-07', 30), '2026-04-06');
});

// ---- the database's own rules --------------------------------------------------------------------
const FAMILY = 'fam-1';
function database() {
  const db = new LocalD1(':memory:');
  migrate(db, path.join(ROOT, 'api', 'migrations'));
  // Packs and learning records belong to a family and a child, so the rules are tried with one of each.
  db.sqlite.prepare("INSERT INTO family (id, created_at, origin) VALUES (?, 1, 'signup')").run(FAMILY);
  db.sqlite.prepare("INSERT INTO child (id, family_id, display_name, created_at) VALUES ('kid-1', ?, 'Synthetic', 1)").run(FAMILY);
  return db;
}
const rowOf = (db) => db.sqlite.prepare('SELECT state, sha256, title, content FROM pack_version WHERE pack_id = ? AND version = 1').get('math/MA.2.NSO.1.1');

test('importing: a draft can be replaced; an approved version can never change (C4, C14)', async () => {
  const db = database();
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 1), []);
  const first = rowOf(db);
  assert.equal(first.state, 'draft');
  assert.equal(first.content, packText, 'the exact text is kept');

  const edited = packText.replace('Read and write numbers to 1,000', 'A changed title');
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: edited }], 2), []);
  assert.equal(rowOf(db).title, 'A changed title', 'a draft follows its file');
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 3), []);

  db.sqlite.prepare("UPDATE pack_version SET state = 'approved', approved_at = 4").run();
  const approved = rowOf(db);
  const problems = await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: edited }], 5);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /version 1 is already approved and cannot change\. Give the edited pack a new version number/);
  assert.deepEqual(rowOf(db), approved, 'the approved title, text, and hash are untouched');
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 6), [], 'the identical file is accepted silently');

  // The edit is accepted as a new version, beside the approved one.
  const v2 = edited.replace('"version": 1', '"version": 2');
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack-v2.json', text: v2 }], 7), []);
  assert.deepEqual(db.sqlite.prepare('SELECT version, state FROM pack_version ORDER BY version').all().map((r) => [r.version, r.state]), [[1, 'approved'], [2, 'draft']]);

  // Unusable files are reported, not imported.
  const bad = await importPackDrafts(db, FAMILY, [{ name: 'broken.json', text: '{nope' }, { name: 'noid.json', text: '{"title":"x"}' }, { name: 'huge.json', text: 'x'.repeat(200_001) }], 8);
  assert.equal(bad.length, 3);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM pack_version').get().n, 2);
});

test('the database itself refuses to alter approved packs, attempts, or completed sessions', async () => {
  const db = database();
  await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 1);
  const sql = (text, ...args) => db.sqlite.prepare(text).run(...args);
  sql("UPDATE pack_version SET state = 'approved', approved_at = 2");
  assert.throws(() => sql("UPDATE pack_version SET content = '{}'"), /approved pack version cannot be changed/);
  assert.throws(() => sql("UPDATE pack_version SET title = 'Other'"), /approved pack version cannot be changed/);
  assert.throws(() => sql("UPDATE pack_version SET sha256 = 'x'"), /approved pack version cannot be changed/);
  assert.throws(() => sql("UPDATE pack_version SET state = 'draft'"), /only moves draft -> approved -> retired/);
  assert.throws(() => sql('DELETE FROM pack_version'), /never deleted/);
  sql("UPDATE pack_version SET state = 'retired', retired_at = 3");
  assert.throws(() => sql("UPDATE pack_version SET state = 'approved'"), /only moves draft -> approved -> retired/);

  sql("INSERT INTO device (id, family_id, label, token_hash, approved_at) VALUES ('d1', ?, 'Laptop', 'h', 1)", FAMILY);
  const session = (id, status = 'in-progress') => sql(
    `INSERT INTO learning_session (family_id, child_id, id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status, started_at)
     VALUES (?, 'kid-1', ?, 'math/MA.2.NSO.1.1', 1, ?, 'math/MA.2.NSO.1.1', 'mastery', 'seed', 10, 'd1', ?, 1)`, FAMILY, id, 'sha', status);
  session('s1');
  assert.throws(() => session('s2'), /UNIQUE/, 'only one unfinished session per pack');
  assert.throws(() => session('s3', 'completed'), /CHECK/, 'a completed session needs its completion fields');

  const attempt = (id, tryNumber, scoreBearing) => sql(
    "INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, received_at, correct, assisted, score_bearing) VALUES (?, 'kid-1', ?, 's1', 'g0.0', ?, '{}', 1, 0, ?, ?)",
    FAMILY, id, tryNumber, tryNumber > 1 ? 1 : 0, scoreBearing);
  attempt('a1', 1, 1);
  assert.throws(() => attempt('a1', 2, 0), /UNIQUE/, 'an attempt id is used once');
  assert.throws(() => attempt('a2', 1, 1), /UNIQUE/, 'one first try per question');
  assert.throws(() => attempt('a3', 2, 1), /CHECK/, 'only the first try can bear score');
  attempt('a4', 2, 0);
  assert.throws(() => sql("UPDATE attempt SET correct = 1 WHERE id = 'a1'"), /append-only/);
  assert.throws(() => sql("DELETE FROM attempt WHERE id = 'a1'"), /append-only/);

  sql("UPDATE learning_session SET status = 'completed', completed_at = 2, school_day = '2026-12-01', completion_token = 't', percent = 0, passed = 0 WHERE id = 's1'");
  assert.throws(() => sql("UPDATE learning_session SET passed = 1, percent = 100 WHERE id = 's1'"), /completed session cannot be changed/);
  sql("INSERT INTO mastery_day (family_id, child_id, standard, school_day, session_id, percent) VALUES (?, 'kid-1', 'm', '2026-12-01', 's1', 90)", FAMILY);
  assert.throws(() => sql("INSERT INTO mastery_day (family_id, child_id, standard, school_day, session_id, percent) VALUES (?, 'kid-1', 'm', '2026-12-01', 's1', 95)", FAMILY), /UNIQUE/, 'one counted pass per school day');
});

test("importing for one family never touches another family's copy of the same lesson", async () => {
  const db = database();
  db.sqlite.prepare("INSERT INTO family (id, created_at, origin) VALUES ('fam-2', 1, 'signup')").run();
  await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 1);
  await importPackDrafts(db, 'fam-2', [{ name: 'pack.json', text: packText }], 1);
  const of = (family) => ({ ...db.sqlite.prepare('SELECT state, title, sha256, imported_at FROM pack_version WHERE family_id = ? AND version = 1').get(family) });
  const theirs = of('fam-2');
  // The first family's draft follows its edited file; the second family's draft is as it was.
  const edited = packText.replace('Read and write numbers to 1,000', 'A changed title');
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: edited }], 2), []);
  assert.equal(of(FAMILY).title, 'A changed title');
  assert.deepEqual(of('fam-2'), theirs);
  // One family's approval does not freeze, or get in the way of, the other's draft.
  db.sqlite.prepare("UPDATE pack_version SET state = 'approved', approved_at = 3 WHERE family_id = 'fam-2'").run();
  assert.deepEqual(await importPackDrafts(db, FAMILY, [{ name: 'pack.json', text: packText }], 4), [], "the first family's draft can still change");
  assert.equal(of(FAMILY).state, 'draft');
  assert.match((await importPackDrafts(db, 'fam-2', [{ name: 'pack.json', text: edited }], 5))[0], /already approved and cannot change/);
  assert.deepEqual(of('fam-2'), { ...theirs, state: 'approved' });
});
