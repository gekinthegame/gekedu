import { readFileSync } from 'node:fs';
import path from 'node:path';
import { distinct, isList } from './shapes.mjs';
import { reachable, sittingsOf } from './draws.mjs';
import { contains, phrase, words } from './story-text.mjs';

const blockText = b => b.text ?? b.items?.join(' ') ?? `${b.term} ${b.meaning}`;
const count = blocks => blocks.reduce((sum, b) => sum + words(blockText(b)), 0);
const digits = s => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const sameNumbers = (a, b) => a.length === b.length &&
  a.toSorted((x, y) => x - y).join() === b.toSorted((x, y) => x - y).join();

function exampleIn(example, numbers) {
  if (!isList(example, 1, 20)) return false;
  const available = [...numbers];
  for (const n of example) {
    const index = available.indexOf(n);
    if (index < 0) return false;
    available.splice(index, 1);
  }
  return true;
}

// Pool names represent check groups. Named check items and worksheet questions use their
// full identity, including /row for a family. Coverage is evidence to inspect on the sheet.
export function checkTeaching(ctx, blocks, fail, note) {
  const { lesson, options, dir, items, key } = ctx;
  const baseline = options.baseline ?? path.resolve(dir, '..', `v${lesson.version - 1}`);
  let before;
  try {
    const source = JSON.parse(readFileSync(path.join(baseline, 'lesson.json'), 'utf8'));
    if (source.format !== 1 || source.lessonId !== lesson.lessonId || source.version >= lesson.version ||
        !Number.isInteger(source.version) || source.version < 1) throw Error();
    const sections = ['goal', 'teach', 'worked'].map(section => source.teaching[section]);
    if (!sections.every(section => isList(section, 1, 40))) throw Error();
    before = count(sections.flat());
  } catch {
    fail('Q1', 'provide the earlier Format 1 version of this lesson as --baseline <folder>');
    return;
  }
  const after = count(blocks);
  if (after * 2 > before) fail('Q1', `teaching has ${after} words, over half of ${before}`);
  const sheet = Object.values(lesson.worksheet).flat();
  const groups = Object.values(lesson.checks).flatMap(check => check.draws.flatMap(d => d.named ?? [d.pool]));
  const required = new Set([...sheet, ...groups]);
  const covered = new Set();
  const protectedIds = new Set([...sheet, ...sittingsOf(lesson).flatMap(s => [...reachable(lesson, s)])]);
  for (const story of lesson.stories) for (const scene of story.scenes) {
    if (scene.action.kind === 'question') protectedIds.add(scene.action.questionId);
  }
  for (const block of blocks) {
    if ('covers' in block) {
      if (!Array.isArray(block.covers) || !distinct(block.covers)) fail('Q1', `${block.id}: covers must list distinct ids`);
      else for (const id of block.covers) {
        if (!required.has(id)) fail('Q1', `${block.id}: unknown worksheet item or check group`);
        else covered.add(id);
      }
    }
    if (block.kind === 'passage') {
      if (block.covers?.length || 'examples' in block) fail('Q1', 'link coverage and examples to teaching outside the silent passage');
      continue;
    }
    const text = blockText(block);
    const numbers = digits(text);
    const examples = [...text.matchAll(/(\d+)\s*[+−-]\s*(\d+)\s*=\s*(\d+)/g)].map(m => m.slice(1).map(Number));
    if ('examples' in block) {
      if (!Array.isArray(block.examples)) fail('Q1', `${block.id}: expected a list of number examples`);
      else for (const example of block.examples) {
        if (!exampleIn(example, numbers)) {
          fail('Q1', `${block.id}: example numbers must appear in the block`);
        } else examples.push(example);
      }
    }
    for (const id of protectedIds) {
      const q = items.get(id);
      if (!q) continue; // draw and story reference checks report this
      if (contains(text, q.prompt)) fail('Q1', `${block.id}: repeats question ${id}`);
      if (!numbers.length) continue;
      const values = digits(q.prompt);
      const answer = key.entries[id]?.answer?.is;
      if (typeof answer === 'number') values.push(answer);
      if (examples.some(e => sameNumbers(e, values)) || (values.length >= 3 && sameNumbers(numbers, values))) {
        if (values.length === 3 && Math.max(...values) <= 20) note(`Q1 ${block.id}: review small fact shared with ${id}.`);
        else fail('Q1', `${block.id}: example reuses the numbers from ${id}`);
      } else if (values.length >= 2 && values.every(n => numbers.includes(n))) {
        note(`Q1 ${block.id}: compare example numbers with ${id}.`);
      }
    }
  }
  for (const id of required) if (!covered.has(id)) fail('Q1', `no teaching block covers ${id}`);
  note(`Q1 teaching: ${after} of ${before} words. ${covered.size}/${required.size} worksheet items and check groups linked. Review the actual examples and coverage.`);
}

// Preserve arithmetic operators while ignoring display punctuation and option order.
// Compare the question itself even if the author changed its id or its distractors.
function task(prompt) {
  return phrase(prompt.replace(/(\d)\s*[-−–]\s*(?=\d)/gu, '$1 minus ')
    .replaceAll('+', ' plus ').replaceAll('×', ' times ').replaceAll('÷', ' divided by '));
}
export function separateQuestions({ lesson, items }, questions, fail) {
  const protectedTasks = new Map();
  function add(id, rule) {
    const q = items.get(id);
    if (q) protectedTasks.set(task(q.prompt), { id, rule });
  }
  for (const ids of Object.values(lesson.worksheet)) for (const id of ids) add(id, 'S10');
  for (const ids of Object.values(lesson.pools)) for (const id of ids) add(id, 'S10');
  for (const sitting of sittingsOf(lesson)) {
    for (const id of reachable(lesson, sitting)) add(id, sitting.kind === 'check' ? 'S9' : 'S10');
  }
  for (const q of questions) {
    const hit = protectedTasks.get(task(q.prompt));
    if (hit) fail(hit.rule, `story question ${q.id} repeats ${hit.id}`);
  }
}
