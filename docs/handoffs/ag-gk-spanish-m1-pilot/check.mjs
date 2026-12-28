#!/usr/bin/env node
// Verifies Kindergarten Spanish M1-L01 pilot against:
// 1) ag-gk-g1-spanish-scope grade-k scope (title, skill, standard, prereqs, theme, mission parity)
// 2) repository checkLesson (with staged grade-k Spanish standards merged via rowText check)
// 3) print HTML generation and readingSheet identity parity
// 4) 1,000 seeded mastery (6/8, 75%) + 1,000 seeded review (4/5, 80%) draws
// 5) disposable temp-copy game-pin trial with private-practice + k-garden-seed-counter Freeze 2 + negative check-separate test
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkLesson, loadStandards, rowText } from '../../../tools/lesson/check.mjs';
import { dealSitting, reachable, sittingsOf, asked } from '../../../tools/lesson/draws.mjs';
import { TYPES } from '../../../tools/lesson/marking.mjs';
import { readingSheet, advisoryOf } from '../../../tools/lesson/sheet.mjs';
import { ITEM_DATA, LIMITS } from '../../../harness/protocol.mjs';
import { checkBundle } from '../../../tools/check-bundle.mjs';

const batchDir = path.resolve(process.argv[2] ?? path.dirname(new URL(import.meta.url).pathname));
const rootDir = path.resolve(batchDir, '../../..');
const scopePath = path.join(rootDir, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/content/curriculum/grade-k/spanish-scope.json');
const stdPath = path.join(rootDir, 'docs/handoffs/ag-gk-g1-spanish-scope/candidate/inputs/standards/grade-k/spanish-standards.json');
const bundleDir = path.join(rootDir, 'docs/handoffs/ag-gk-games-batch-2/content/games/k-garden-seed-counter/1');

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const scope = readJson(scopePath);
const scopeBySlug = new Map();
for (const m of scope.maps) {
  for (const l of m.lessons) scopeBySlug.set(l.id.toLowerCase(), { ...l, map: m.map, theme: m.theme });
}

const standards = loadStandards();
for (const row of readJson(stdPath)) {
  if (standards.has(row.key) && rowText(standards.get(row.key)) !== rowText(row)) {
    throw new Error(`Standards conflict for ${row.key}`);
  }
  standards.set(row.key, row);
}

const bundleInfo = checkBundle(bundleDir);
assert.deepEqual(bundleInfo.problems, [], `Bundle check failed: ${bundleInfo.problems.join('; ')}`);

const slugs = process.argv.slice(3);
assert(slugs.length > 0, 'Pass lesson slugs, e.g. m1-l01');

const reviewDir = path.join(batchDir, 'review');
mkdirSync(reviewDir, { recursive: true });
const results = [];

for (const slug of slugs) {
  const lessonDir = path.join(batchDir, 'candidate/content/lessons/grade-k/spanish', slug);
  const v1Dir = path.join(lessonDir, 'v1');
  const notesPath = path.join(lessonDir, 'parent-notes.json');
  const practicePath = path.join(batchDir, 'private-practice', `${slug}.json`);
  const scopeRow = scopeBySlug.get(slug);
  assert(scopeRow, `Missing scope row for ${slug}`);

  const read = checkLesson(v1Dir, { standards });
  assert.deepEqual(read.problems, [], `${slug} checkLesson problems: ${JSON.stringify(read.problems)}`);

  const { lesson, identity, items } = read;
  const notes = readJson(notesPath);
  const practice = readJson(practicePath);

  assert.equal(lesson.lessonId, `grade-k/spanish/${slug}`);
  assert.equal(lesson.grade, 0);
  assert.equal(lesson.subject, 'spanish');
  assert.equal(lesson.title, scopeRow.worksheet);
  assert.equal(lesson.skillId, scopeRow.skill);
  assert.equal(lesson.standard, `spanish/${scopeRow.code}`);
  assert.deepEqual([...lesson.prerequisites].sort(), scopeRow.prereqs.map((p) => `spanish/${p}`).sort());
  assert.equal(lesson.theme.themeId, scopeRow.theme.id);
  assert.equal(lesson.theme.version, scopeRow.theme.version);
  assert.equal(lesson.game, null);
  assert.deepEqual(lesson.stages, []);
  assert.equal(notes.lessonId, lesson.lessonId);
  assert.equal(Object.hasOwn(notes, 'mission'), Boolean(scopeRow.mission));

  const studentHtml = readFileSync(path.join(v1Dir, 'print/student.html'), 'utf8');
  const guideHtml = readFileSync(path.join(v1Dir, 'print/parent-guide.html'), 'utf8');
  assert(studentHtml.includes('Grade 0 Spanish'), `${slug} missing Grade 0 Spanish header in student.html`);
  assert(guideHtml.includes('Grade 0 Spanish'), `${slug} missing Grade 0 Spanish header in parent-guide.html`);
  assert(!/data-part="(answer|guide|explanation)"/.test(studentHtml), `${slug} answer leaked into student.html`);
  for (const pid of practice.questions.map((q) => q.id)) {
    assert(!studentHtml.includes(pid), `${slug} practice id ${pid} leaked into student.html`);
  }
  for (const cid of Object.values(lesson.pools).flat()) {
    assert(!studentHtml.includes(cid), `${slug} check id ${cid} leaked into student.html`);
  }

  const sheetText = readingSheet(read, standards.get(lesson.standard));
  assert(sheetText.includes(`folder identity (SHA-256): ${identity}`));
  writeFileSync(path.join(reviewDir, `${slug}-reading.txt`), sheetText, 'utf8');

  const worksheetIds = new Set(Object.values(lesson.worksheet).flat());
  const poolIds = new Set(Object.values(lesson.pools).flat());
  assert.equal(worksheetIds.size, 11);
  assert.equal(poolIds.size, 24);
  assert.equal(items.size, 35);

  for (const sitting of sittingsOf(lesson)) {
    const seen = new Set();
    const total = asked(sitting);
    const need = Math.ceil((total * sitting.passPercent) / 100);
    assert.deepEqual([total, need], sitting.name === 'mastery' ? [8, 6] : [5, 4]);
    for (let i = 0; i < 1000; i += 1) {
      const seed = `ag-gk-sp-${slug}-${sitting.name}-${i}`;
      const dealt = dealSitting(lesson, identity, sitting, seed);
      assert.deepEqual(dealt, dealSitting(lesson, identity, sitting, seed));
      const flat = dealt.flat();
      assert.equal(new Set(flat).size, total);
      for (const qid of flat) {
        assert(!worksheetIds.has(qid));
        assert(poolIds.has(qid));
        seen.add(qid);
      }
    }
    assert.deepEqual(seen, reachable(lesson, sitting));
    assert.deepEqual(seen, poolIds);
  }

  assert.equal(practice.lessonId, lesson.lessonId);
  assert.equal(practice.questions.length, 12);
  const poolNames = Object.keys(lesson.pools);
  assert.deepEqual(Object.keys(practice.pools), poolNames);
  assert.equal(practice.pools[poolNames[0]].length, 6);
  assert.equal(practice.pools[poolNames[1]].length, 6);

  for (const q of practice.questions) {
    assert.equal(q.type, 'choose-one');
    assert(!('hint' in q));
    assert(!('figure' in q));
    assert(q.prompt.length <= LIMITS.promptChars && q.prompt.length <= 280);
    const shape = ITEM_DATA['choose-one'](q.data);
    assert(shape.ok, `${q.id}: ${shape.why}`);
    const entry = practice.entries[q.id];
    assert(entry);
    for (const opt of q.data.options) {
      assert.deepEqual(TYPES['choose-one'].mark(q, entry, { option: opt.id }), {
        ok: true,
        marked: true,
        correct: opt.id === entry.answer,
      });
    }
  }

  const temp = mkdtempSync(path.join(tmpdir(), 'ag-gk-sp-trial-'));
  try {
    cpSync(v1Dir, temp, { recursive: true });
    const trialLesson = readJson(path.join(temp, 'lesson.json'));
    const trialKey = readJson(path.join(temp, 'key.json'));
    const [pA, pB] = poolNames;
    trialLesson.game = {
      bundleId: bundleInfo.manifest.id,
      version: bundleInfo.manifest.version,
      manifestSha256: bundleInfo.manifestSha256,
      itemTypes: bundleInfo.manifest.itemTypes,
      roles: bundleInfo.manifest.roles,
    };
    trialLesson.questions.push(...practice.questions);
    Object.assign(trialKey.entries, practice.entries);
    trialLesson.pools[`play-${pA}`] = practice.pools[pA];
    trialLesson.pools[`play-${pB}`] = practice.pools[pB];
    trialLesson.stages = [
      {
        name: 'stage-1',
        segments: [
          { role: 'tutorial', draw: { named: practice.pools[pA].slice(0, 2) } },
          { role: 'main', draw: { named: practice.pools[pA].slice(2, 6) } },
          { role: 'bonus', draw: { named: practice.pools[pB].slice(0, 4) } },
          { role: 'boss', draw: { named: practice.pools[pB].slice(4, 6) } },
        ],
      },
    ];
    writeFileSync(path.join(temp, 'lesson.json'), JSON.stringify(trialLesson, null, 2));
    writeFileSync(path.join(temp, 'key.json'), JSON.stringify(trialKey, null, 2));
    const trialRead = checkLesson(temp, { standards, bundle: bundleDir });
    assert.deepEqual(trialRead.problems, [], JSON.stringify(trialRead.problems));

    const badLesson = structuredClone(trialLesson);
    badLesson.stages[0].segments[0].draw = { named: [trialLesson.pools[pA][0], practice.pools[pA][1]] };
    writeFileSync(path.join(temp, 'lesson.json'), JSON.stringify(badLesson, null, 2));
    const badRead = checkLesson(temp, { standards, bundle: bundleDir });
    assert(badRead.problems.some((p) => p.rule === 'check-separate'));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  results.push({
    lessonId: lesson.lessonId,
    standard: lesson.standard,
    kind: notes.mission ? 'review/hands-on' : 'auto',
    identity,
    advisories: advisoryOf(read),
  });
}

console.log(JSON.stringify({ ok: true, count: results.length, lessons: results }, null, 2));
