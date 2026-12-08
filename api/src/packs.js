// Lesson packs: validation, turning a stage into its exact list of questions, what the student is
// allowed to see, and grading. Pure functions with no database or network access.
//
// The pack's approved text is the only source of titles, questions, counts, and pass marks.
import { generate, generatorKey, generatorProblem, usableNumbers } from './generators.js';

export const STAGES = ['learn', 'guided', 'practice', 'mastery', 'review'];
/** Stages that are scored and where nothing may hint at the answer. */
export const ASSESSMENT_STAGES = new Set(['mastery', 'review']);
export const TEST_EXEMPTION = 'phase-2a-test';
const VISUAL_KINDS = new Set(['base-ten']);
const ITEM_TYPES = new Set(['explain', 'number-entry', 'choice']);
const PACK_ID = /^[a-z][a-z-]{1,30}\/[A-Za-z0-9.]{3,40}$/;
const ITEM_ID = /^[a-z][a-z0-9-]{0,30}$/;
export const MAX_PACK_BYTES = 200_000;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const wholeNumber = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

function visualProblem(visual) {
  if (visual === undefined) return null;
  if (!isObject(visual) || !VISUAL_KINDS.has(visual.kind)) return `uses a picture type this version cannot draw (${visual?.kind ?? 'none'})`;
  if (visual.kind === 'base-ten' && !wholeNumber(visual.value, 0, 1000)) return 'base-ten picture needs a whole number value from 0 to 1000';
  return null;
}

function itemProblems(item, stage, where) {
  const problems = [];
  if (!isObject(item)) return [`${where}: is not an object`];
  if (typeof item.id !== 'string' || !ITEM_ID.test(item.id)) problems.push(`${where}: id must be lower-case letters, digits, and dashes`);
  if (!ITEM_TYPES.has(item.type)) return [...problems, `${where}: unknown type "${item.type}"`];
  if (!isText(item.prompt, 300)) problems.push(`${where}: prompt is required`);
  if (item.narration !== undefined && !isText(item.narration, 600)) problems.push(`${where}: narration must be text`);
  const picture = visualProblem(item.visual);
  if (picture) problems.push(`${where}: ${picture}`);
  if (stage === 'learn') {
    if (item.type !== 'explain') problems.push(`${where}: the Learn stage holds only "explain" screens`);
    if (!isText(item.text, 800)) problems.push(`${where}: text is required`);
    return problems;
  }
  if (item.type === 'explain') problems.push(`${where}: "explain" screens belong only in the Learn stage`);
  if (item.type === 'number-entry' && !wholeNumber(item.answer?.equals, 0, 1000000)) problems.push(`${where}: answer.equals must be a whole number`);
  if (item.type === 'choice') {
    if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 6 || !item.options.every((o) => isText(o, 120))) {
      problems.push(`${where}: needs 2 to 6 text options`);
    } else {
      if (new Set(item.options).size !== item.options.length) problems.push(`${where}: options must all be different`);
      if (!wholeNumber(item.answer?.index, 0, item.options.length - 1)) problems.push(`${where}: answer.index must point at one of the options`);
    }
  }
  if (ASSESSMENT_STAGES.has(stage) && item.hint !== undefined) problems.push(`${where}: a ${stage} question may not carry a hint`);
  if (item.hint !== undefined && !isText(item.hint, 300)) problems.push(`${where}: hint must be text`);
  return problems;
}

/**
 * Every problem with a pack, as plain sentences. An empty list means the pack is well formed.
 * This checks shape and internal consistency; it cannot judge whether the teaching is good.
 */
export function validatePack(pack) {
  if (!isObject(pack)) return ['the pack is not a JSON object'];
  const problems = [];
  if (pack.schema !== 1) problems.push('schema must be 1');
  if (typeof pack.packId !== 'string' || !PACK_ID.test(pack.packId)) problems.push('packId must look like subject/CODE, for example math/MA.2.NSO.1.1');
  if (pack.standard !== pack.packId) problems.push('standard must equal packId (one pack teaches one standard)');
  if (!wholeNumber(pack.version, 1, 100000)) problems.push('version must be a whole number, 1 or more');
  if (!isText(pack.title, 80)) problems.push('title is required (80 characters at most)');

  const hasTheme = pack.theme !== undefined;
  const hasExemption = pack.themeExempt !== undefined;
  if (hasTheme === hasExemption) {
    problems.push(`a pack needs either a pinned theme or themeExempt: "${TEST_EXEMPTION}", not both and not neither`);
  } else if (hasExemption && pack.themeExempt !== TEST_EXEMPTION) {
    problems.push(`themeExempt must be "${TEST_EXEMPTION}"`);
  } else if (hasTheme) {
    const t = pack.theme;
    if (!isObject(t) || !isText(t.themeId, 60) || !wholeNumber(t.version, 1, 100000) || typeof t.manifestSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(t.manifestSha256)) {
      problems.push('theme must pin an exact themeId, whole-number version, and manifestSha256 ("latest" is not allowed)');
    }
  }

  if (!isObject(pack.stages)) return [...problems, 'stages is required'];
  for (const name of Object.keys(pack.stages)) if (!STAGES.includes(name)) problems.push(`unknown stage "${name}"`);
  const ids = new Set();
  for (const stage of STAGES) {
    const spec = pack.stages[stage];
    if (!isObject(spec)) { problems.push(`stage "${stage}" is missing`); continue; }
    const items = spec.items ?? [];
    const generators = spec.generators ?? [];
    if (!Array.isArray(items) || !Array.isArray(generators)) { problems.push(`${stage}: items and generators must be lists`); continue; }
    items.forEach((item, i) => {
      problems.push(...itemProblems(item, stage, `${stage} item ${i + 1}`));
      if (isObject(item) && typeof item.id === 'string') {
        if (ids.has(item.id)) problems.push(`${stage} item ${i + 1}: id "${item.id}" is used twice in the pack`);
        ids.add(item.id);
      }
    });
    let generated = 0;
    const wanted = new Map();   // generator -> questions the whole stage asks of it
    const valid = [];
    generators.forEach((g, i) => {
      const where = `${stage} generator ${i + 1}`;
      if (!isObject(g) || typeof g.generator !== 'string' || !wholeNumber(g.version, 1, 1000) || !wholeNumber(g.count, 1, 20)) {
        problems.push(`${where}: needs generator, version, and a count from 1 to 20`);
        return;
      }
      const problem = generatorProblem(g.generator, g.version, g.params);
      if (problem) problems.push(`${where}: ${problem}`);
      else valid.push({ g, where });
      generated += g.count;
      const name = generatorKey(g.generator, g.version);
      wanted.set(name, (wanted.get(name) ?? 0) + g.count);
    });
    // Entries of one generator share the stage's "no repeats" rule, so each entry's own range must
    // be able to supply every question the stage asks of that generator.
    for (const { g, where } of valid) {
      const need = wanted.get(generatorKey(g.generator, g.version));
      if (usableNumbers(g.generator, g.version, g.params).length < need) problems.push(`${where}: the range holds fewer sensible numbers than the ${need} questions this stage asks of ${g.generator}`);
    }
    if (stage === 'learn' && generators.length) problems.push('learn: the Learn stage has no generated questions');
    const total = items.length + generated;
    if (total < 1) problems.push(`${stage}: has no content`);
    if (total > 30) problems.push(`${stage}: has more than 30 screens`);
    if (ASSESSMENT_STAGES.has(stage)) {
      if (!wholeNumber(spec.passPercent, 50, 100)) problems.push(`${stage}: passPercent must be a whole number from 50 to 100`);
      const minimum = stage === 'mastery' ? 8 : 4;
      if (total < minimum) problems.push(`${stage}: needs at least ${minimum} questions`);
    } else if (spec.passPercent !== undefined) {
      problems.push(`${stage}: only mastery and review have a pass mark`);
    }
  }
  return problems;
}

/**
 * The exact, ordered questions of one stage for one session. Fixed items come first, in pack order;
 * generated questions follow. The result depends only on the pack text, the stage, and the seed.
 */
export function materializeStage(pack, stage, seed) {
  const spec = pack.stages[stage];
  const items = (spec.items ?? []).map((item) => ({ ...item }));
  const taken = new Set();
  (spec.generators ?? []).forEach((g, slot) => {
    items.push(...generate({ id: g.generator, version: g.version, params: g.params, seed, slot, count: g.count, taken }));
  });
  // A stage must never ask for the same item twice.
  const ids = new Set(items.map((i) => i.id));
  if (ids.size !== items.length) throw new Error(`stage ${stage} has duplicate item ids`);
  return items;
}

export const passPercentOf = (pack, stage) => (ASSESSMENT_STAGES.has(stage) ? pack.stages[stage].passPercent : null);

/**
 * What the browser receives. In a mastery check or review the answer and hint are removed, so the
 * page cannot know or reveal whether an answer is right. In teaching and practice stages the answer
 * is included so feedback still works when the server cannot be reached; the server grades anyway.
 */
export function itemForStudent(item, stage) {
  const { answer, hint, generator: _server, ...shown } = item;   // the generator identity stays on the server
  if (ASSESSMENT_STAGES.has(stage) || item.type === 'explain') return shown;
  return { ...shown, answer, ...(hint ? { hint } : {}) };
}

/** Is this a well-formed answer for this item? Returns null or the normalised answer to store. */
export function normaliseAnswer(item, answer) {
  if (!isObject(answer)) return null;
  if (item.type === 'explain') return answer.seen === true ? { seen: true } : null;
  if (item.type === 'number-entry') return wholeNumber(answer.value, 0, 100000000) ? { value: answer.value } : null;
  if (item.type === 'choice') return wholeNumber(answer.index, 0, item.options.length - 1) ? { index: answer.index } : null;
  return null;
}

/** Grade a normalised answer against the approved item. The browser's opinion is never consulted. */
export function gradeAnswer(item, answer) {
  if (item.type === 'explain') return answer.seen === true;
  if (item.type === 'number-entry') return answer.value === item.answer.equals;
  if (item.type === 'choice') return answer.index === item.answer.index;
  return false;
}
