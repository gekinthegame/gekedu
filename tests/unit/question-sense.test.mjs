// The question repair (docs/QUESTION_SENSE_REPAIR.md): questions that give away their answer are
// no longer asked in sessions created since the repair, and no session that already existed
// changes by a single byte.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { senseProblems } from '../../tools/lib/question-sense.mjs';
import { CORRECTED_SEED_MARK, generate, generatorProblem, isFaulty, questionAbout, rngFor, usableNumbers } from '../../api/src/generators.js';
import { materializeStage, validatePack } from '../../api/src/packs.js';
import { materializeStage as materializeBefore } from '../fixtures/before-question-repair/packs.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const packDir = path.join(ROOT, 'content', 'packs');
const packs = readdirSync(packDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(packDir, f), 'utf8')));
const STAGES = ['learn', 'guided', 'practice', 'mastery', 'review'];
const slots = (pack) => STAGES.flatMap((stage) => (pack.stages[stage]?.generators ?? []).map((g) => ({ stage, ...g })));
const numbers = ({ min, max }) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const marked = (name) => `${CORRECTED_SEED_MARK}${name}`;
// Seeds as sessions before the repair had them: twelve letters, digits, "-" or "_".
const oldSeed = (i) => Buffer.from(`old-seed-${String(i).padStart(6, '0')}`).toString('base64url').slice(-12);

test('the lesson files pass their own checks', () => {
  assert.ok(packs.length > 0);
  for (const pack of packs) assert.deepEqual(validatePack(pack), [], pack.packId);
});

test('S2: the sense check finds exactly the faulty numbers of each generator, and no others', () => {
  const found = {};
  for (const pack of packs) {
    for (const slot of slots(pack)) {
      const bad = numbers(slot.params).filter((n) => {
        const problems = senseProblems(questionAbout(slot.generator, slot.version, n, rngFor('sense', slot.generator, n)));
        assert.equal(problems.length > 0, isFaulty(slot.generator, slot.version, n), `${slot.generator} at ${n}: the check and the generator agree (${problems.join('; ')})`);
        return problems.length > 0;
      });
      found[`${slot.stage}/${slot.generator}`] = bad.length;
      assert.deepEqual(usableNumbers(slot.generator, slot.version, slot.params), numbers(slot.params).filter((n) => !bad.includes(n)), 'the usable numbers are all the others');
    }
  }
  // The counts recorded in the plan and confirmed by Codex's first review.
  assert.deepEqual(found, {
    'practice/expanded-to-standard': 19, 'practice/blocks-to-standard': 0, 'practice/word-to-standard': 0, 'practice/standard-to-expanded': 10, 'practice/standard-to-word': 0,
    'mastery/expanded-to-standard': 29, 'mastery/blocks-to-standard': 1, 'mastery/word-to-standard': 0, 'mastery/standard-to-expanded': 10, 'mastery/standard-to-word': 0,
    'review/expanded-to-standard': 29, 'review/blocks-to-standard': 1, 'review/word-to-standard': 0, 'review/standard-to-expanded': 10, 'review/standard-to-word': 0,
  });
});

test('S1: a session created since the repair is never asked a faulty question, written items included', () => {
  let questions = 0;
  for (const pack of packs) {
    for (const stage of STAGES) {
      for (let i = 0; i < 2000; i += 1) {
        for (const item of materializeStage(pack, stage, marked(`s${i}`))) {
          assert.deepEqual(senseProblems(item), [], `${pack.packId} ${stage} seed ${i}: ${item.prompt}`);
          questions += 1;
        }
        if (stage === 'learn' || stage === 'guided') break;   // written screens only: the same for every seed
      }
    }
  }
  assert.ok(questions > 40000, `read ${questions} questions`);
});

test('the mark is what makes the difference: the same seeds without it still meet faulty questions', () => {
  const pack = packs[0];
  const faulty = (seed) => materializeStage(pack, 'mastery', seed).filter((item) => senseProblems(item).length > 0).length;
  let without = 0;
  for (let i = 0; i < 2000; i += 1) {
    without += faulty(oldSeed(i));
    assert.equal(faulty(marked(oldSeed(i))), 0);
  }
  assert.ok(without > 50, `unmarked seeds met ${without} faulty questions in 2,000 checks`);
});

test('S3: a session from before the repair is rebuilt byte for byte', () => {
  // Compared against the code as it was at commit 94b9552 (tests/fixtures/before-question-repair).
  const seeds = [...Array.from({ length: 5000 }, (_, i) => oldSeed(i)), 'sense-audit-4', 'sense-audit-8840', 'sense-audit-3523', 'preview'];
  let stages = 0;
  for (const pack of packs) {
    for (const stage of STAGES) {
      for (const seed of seeds) {
        assert.equal(JSON.stringify(materializeStage(pack, stage, seed)), JSON.stringify(materializeBefore(pack, stage, seed)), `${stage} with seed ${seed}`);
        stages += 1;
      }
    }
  }
  assert.equal(stages, packs.length * 5 * 5004);
  // No seed made before the repair can carry the mark: they were letters, digits, "-" and "_".
  assert.ok(!/^[A-Za-z0-9_-]*$/.test(CORRECTED_SEED_MARK), 'the mark contains a character no old seed has');
  assert.equal(CORRECTED_SEED_MARK, 'q2.', 'the mark keeps its meaning: it is never changed or reused');
});

test('a range with too few sensible numbers is refused, and nothing loops when none is left', () => {
  assert.equal(generatorProblem('expanded-to-standard', 1, { min: 10, max: 1000 }), null);
  assert.match(generatorProblem('expanded-to-standard', 1, { min: 0, max: 35 }), /at least 30 numbers that make a sensible question/);
  assert.match(generatorProblem('standard-to-expanded', 1, { min: 0, max: 35 }), /at least 30 numbers/);
  assert.equal(generatorProblem('word-to-standard', 1, { min: 0, max: 30 }), null, 'a generator with no faulty numbers keeps the old rule');
  assert.match(generatorProblem('blocks-to-standard', 1, { min: 0, max: 20 }), /span at least 30/);
  // A lesson may ask a generator for many questions in one stage, more than once: every one is
  // sensible and they are all different, up to the 30 a stage can hold.
  const taken = new Set();
  const first = generate({ id: 'expanded-to-standard', version: 1, params: { min: 0, max: 45 }, seed: marked('many'), slot: 0, count: 15, taken });
  const second = generate({ id: 'expanded-to-standard', version: 1, params: { min: 0, max: 45 }, seed: marked('many'), slot: 1, count: 15, taken });
  const asked = [...first, ...second];
  assert.equal(new Set(asked.map((q) => q.prompt)).size, 30);
  for (const q of asked) assert.deepEqual(senseProblems(q), []);
  // Old sessions of a range that would be refused today are still rebuilt (0 to 9 has no sensible
  // number at all): the draw ends, with or without the mark.
  const none = { id: 'expanded-to-standard', version: 1, params: { min: 0, max: 9 }, slot: 0, count: 3 };
  assert.equal(generate({ ...none, seed: 'AAAAAAAAAAAA', taken: new Set() }).length, 3);
  assert.equal(generate({ ...none, seed: marked('none'), taken: new Set() }).length, 3);
});

test('QS-I1: a stage that asks for every usable number of its range gets them all, each once', () => {
  // Codex's counterexample: 0 to 43 holds exactly 30 usable numbers and the stage asks for 30.
  const params = { min: 0, max: 43 };
  const usable = usableNumbers('expanded-to-standard', 1, params);
  assert.equal(usable.length, 30);
  const pack = structuredClone(packs[0]);
  pack.stages.practice = { items: [], generators: [15, 15].map((count) => ({ generator: 'expanded-to-standard', version: 1, params, count })) };
  assert.deepEqual(validatePack(pack), []);
  const seeds = ['q2.AAAAAAAAAAmw', ...Array.from({ length: 3000 }, (_, i) => marked(`pool${i}`))];
  for (const seed of seeds) {
    const asked = materializeStage(pack, 'practice', seed);
    assert.deepEqual(asked.map((q) => q.answer.equals).sort((a, b) => a - b), usable, `seed ${seed} asks each usable number once`);
    for (const q of asked) assert.deepEqual(senseProblems(q), []);
    assert.equal(JSON.stringify(materializeStage(pack, 'practice', seed)), JSON.stringify(asked), 'and the same again when rebuilt');
  }
  // The seed Codex recorded failed before this repair of the repair; the old code is untouched by it.
  assert.equal(JSON.stringify(materializeStage(pack, 'practice', 'AAAAAAAAAAmw')), JSON.stringify(materializeBefore(pack, 'practice', 'AAAAAAAAAAmw')));
  // One question more than the range can supply is refused when the lesson is checked, not met by a child.
  pack.stages.practice.generators.push({ generator: 'expanded-to-standard', version: 1, params: { min: 0, max: 1000 }, count: 1 });
  assert.match(validatePack(pack).join('\n'), /practice generator 1: the range holds fewer sensible numbers than the 31 questions/);
  assert.ok(!validatePack(pack).some((p) => p.startsWith('practice generator 3')), 'the wide entry is not blamed');
});

test('the sense check itself: what it refuses and what it lets through', () => {
  const typed = (prompt, equals, extra = {}) => ({ type: 'number-entry', prompt, narration: prompt, answer: { equals }, ...extra });
  const choice = (prompt, options, index) => ({ type: 'choice', prompt, narration: prompt, options, answer: { index } });
  assert.deepEqual(senseProblems(typed('What number is 200 + 30 + 4?', 234)), []);
  assert.match(senseProblems(typed('What number is 6?', 6)).join(' '), /shows its own answer/);
  assert.match(senseProblems({ ...typed('What number is 40?', 40), narration: 'What number is forty?' }).join(' '), /says its own answer/);
  assert.deepEqual(senseProblems(typed('What number do the blocks show?', 351, { visual: { kind: 'base-ten', value: 351 } })), []);
  assert.match(senseProblems(typed('What number do the blocks show?', 0, { visual: { kind: 'base-ten', value: 0 } })).join(' '), /picture is empty/);
  assert.deepEqual(senseProblems(choice('Which one shows 608 in expanded form?', ['600 + 80', '60 + 8', '600 + 8', '6 + 0 + 8'], 2)), []);
  assert.match(senseProblems(choice('Which one shows 300 in expanded form?', ['300', '30', '3', '310'], 0)).join(' '), /only repeats what the question shows/);
  assert.match(senseProblems(choice('Which words say 940?', ['nine hundred forty', 'nine hundred forty', 'ninety-four'], 0)).join(' '), /two choices read the same/);
  assert.match(senseProblems(choice('Which words say 940?', ['nine hundred four', 'ninety-four'], 2)).join(' '), /not exactly one of the choices/);
  // Turning words into digits, or digits into words, is a real task even though the number is "there".
  assert.deepEqual(senseProblems(choice('Which number is "six"?', ['6', '60', '600', '16'], 0)), []);
  assert.deepEqual(senseProblems(choice('Which words say 6?', ['six', 'sixty', 'sixteen', 'seven'], 0)), []);
  assert.deepEqual(senseProblems({ type: 'explain', prompt: 'One number, three ways to write it', text: '462' }), []);
});
