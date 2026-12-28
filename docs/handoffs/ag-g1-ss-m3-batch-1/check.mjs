#!/usr/bin/env node
// Verifies a Grade 1 Social Studies Map 1 handoff batch against:
// 1) ag-g1-social-studies-scope (titles, skills, standards, prerequisites, theme, mission parity)
// 2) repository checkLesson (with staged grade-1 SS standards merged in memory)
// 3) print HTML generation and readingSheet generation/identity parity
// 4) 1,000 seeded mastery + 1,000 seeded review draws (determinism, coverage, separation)
// 5) disposable temp-copy game-pin trial with private-practice + k-garden-seed-counter + negative check-separate test
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
const scopePath = path.join(rootDir, 'docs/handoffs/ag-g1-social-studies-scope/candidate/content/curriculum/grade-1/social-studies-scope.json');
const stdPath = path.join(rootDir, 'docs/handoffs/ag-g1-social-studies-scope/candidate/inputs/standards/grade-1/social-studies-standards.json');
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
assert(slugs.length > 0, 'Pass lesson slugs, e.g. m1-l01 m1-l02 m1-l03 m1-l04');

const reviewDir = path.join(batchDir, 'review');
mkdirSync(reviewDir, { recursive: true });
const results = [];

for (const slug of slugs) {
  const lessonDir = path.join(batchDir, 'candidate/content/lessons/grade-1/social-studies', slug);
  const v1Dir = path.join(lessonDir, 'v1');
  const notesPath = path.join(lessonDir, 'parent-notes.json');
  const practicePath = path.join(batchDir, 'private-practice', `${slug}.json`);

  const scopeRow = scopeBySlug.get(slug);
  assert(scopeRow, `Missing scope row for ${slug}`);

  const read = checkLesson(v1Dir, { standards });
  assert.deepEqual(read.problems, [], `${slug} checkLesson problems: ${JSON.stringify(read.problems)}`);

  const { lesson, key, identity, items } = read;
  const notes = readJson(notesPath);
  const practice = readJson(practicePath);

  // Scope parity
  assert.equal(lesson.lessonId, `grade-1/social-studies/${slug}`);
  assert.equal(lesson.grade, 1);
  assert.equal(lesson.subject, 'social-studies');
  assert.equal(lesson.title, scopeRow.worksheet);
  assert.equal(lesson.skillId, scopeRow.skill);
  assert.equal(lesson.standard, `social-studies/${scopeRow.code}`);
  assert.deepEqual([...lesson.prerequisites].sort(), scopeRow.prereqs.map((p) => `social-studies/${p}`).sort());
  assert.equal(lesson.theme.themeId, scopeRow.theme.id);
  assert.equal(lesson.theme.version, scopeRow.theme.version);
  assert.equal(lesson.game, null);
  assert.deepEqual(lesson.stages, []);
  assert.equal(notes.lessonId, lesson.lessonId);
  assert.equal(Object.hasOwn(notes, 'mission'), Boolean(scopeRow.mission), `${slug} mission parity`);

  // Print content check: no pools/keys in student.html, Grade 1 header present
  const studentHtml = readFileSync(path.join(v1Dir, 'print/student.html'), 'utf8');
  const guideHtml = readFileSync(path.join(v1Dir, 'print/parent-guide.html'), 'utf8');
  assert(studentHtml.includes('Grade 1 Social Studies'), `${slug} missing Grade 1 header in student.html`);
  assert(guideHtml.includes('Grade 1 Social Studies'), `${slug} missing Grade 1 header in parent-guide.html`);
  assert(!/data-part="(answer|guide|explanation)"/.test(studentHtml), `${slug} answer leaked into student.html`);
  for (const pid of practice.questions.map((q) => q.id)) {
    assert(!studentHtml.includes(pid), `${slug} practice id ${pid} leaked into student.html`);
  }
  for (const cid of Object.values(lesson.pools).flat()) {
    assert(!studentHtml.includes(cid), `${slug} check id ${cid} leaked into student.html`);
  }

  // Generate reading sheet AFTER print pages and verify exact identity header
  const sheetText = readingSheet(read, standards.get(lesson.standard));
  assert(sheetText.includes(`folder identity (SHA-256): ${identity}`));
  writeFileSync(path.join(reviewDir, `${slug}-reading.txt`), sheetText, 'utf8');

  // 1,000 mastery + 1,000 review draws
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
      const seed = `ag-g1-ss-${slug}-${sitting.name}-${i}`;
      const dealt = dealSitting(lesson, identity, sitting, seed);
      assert.deepEqual(dealt, dealSitting(lesson, identity, sitting, seed));
      const flat = dealt.flat();
      assert.equal(new Set(flat).size, total);
      for (const qid of flat) {
        assert(!worksheetIds.has(qid), `${slug} worksheet item dealt in ${sitting.name}`);
        assert(poolIds.has(qid), `${slug} non-pool item dealt in ${sitting.name}`);
        seen.add(qid);
      }
    }
    assert.deepEqual(seen, reachable(lesson, sitting));
    assert.deepEqual(seen, poolIds);
  }

  // Validate practice bank standalone shape + marking + protocol limits
  assert.equal(practice.lessonId, lesson.lessonId);
  assert.equal(practice.questions.length, 12);
  const poolNames = Object.keys(lesson.pools);
  assert.deepEqual(Object.keys(practice.pools), poolNames);
  assert.equal(practice.pools[poolNames[0]].length, 6);
  assert.equal(practice.pools[poolNames[1]].length, 6);

  for (const q of practice.questions) {
    assert.equal(q.type, 'choose-one');
    assert(!('hint' in q), `${q.id} practice item must not have hint`);
    assert(!('figure' in q), `${q.id} practice item must not have figure`);
    assert(q.prompt.length <= LIMITS.promptChars && q.prompt.length <= 280, `${q.id} prompt too long`);
    const shape = ITEM_DATA['choose-one'](q.data);
    assert(shape.ok, `${q.id} invalid choose-one data: ${shape.why}`);
    const entry = practice.entries[q.id];
    assert(entry, `${q.id} missing practice entry`);
    for (const opt of q.data.options) {
      const m = TYPES['choose-one'].mark(q, entry, { option: opt.id });
      assert.deepEqual(m, { ok: true, marked: true, correct: opt.id === entry.answer });
    }
  }

  // Disposable temp-copy game-pin trial + negative check-separate test
  const temp = mkdtempSync(path.join(tmpdir(), 'ag-g1-ss-trial-'));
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
    assert.deepEqual(trialRead.problems, [], `${slug} game-pin trial problems: ${JSON.stringify(trialRead.problems)}`);

    // Negative control: inject one check-pool question into a stage -> must fail check-separate
    const badLesson = structuredClone(trialLesson);
    badLesson.stages[0].segments[0].draw = { named: [trialLesson.pools[pA][0], practice.pools[pA][1]] };
    writeFileSync(path.join(temp, 'lesson.json'), JSON.stringify(badLesson, null, 2));
    const badRead = checkLesson(temp, { standards, bundle: bundleDir });
    assert(badRead.problems.some((p) => p.rule === 'check-separate'), `${slug} negative check-separate did not fail`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  results.push({
    lessonId: lesson.lessonId,
    standard: lesson.standard,
    kind: scopeBySlug.get(slug) ? (notes.mission ? 'review/hands-on' : 'auto') : 'unknown',
    identity,
    advisories: advisoryOf(read),
  });
}

console.log(JSON.stringify({ ok: true, count: results.length, lessons: results }, null, 2));
