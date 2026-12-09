// The register of item types (docs/LESSON_FORMAT.md section 3.5): for each type, the data a
// question carries, the rule its key holds, and how the server marks an answer. Pure functions.
//
// mark() returns { ok: false, why } for something that is not an answer at all (malformed), or
// { ok: true, marked, correct } for an answer. Written work is kept and never marked.
import { ITEM_DATA } from '../../harness/protocol.mjs';
import { canonicalWords, wordsValue, MAX_WORDS_NUMBER } from './words.mjs';
import { fields, isObject, isText, isList, whole, distinct, ID } from './shapes.mjs';

const malformed = (why) => ({ ok: false, why });
const right = (correct, extra = {}) => ({ ok: true, marked: true, correct, ...extra });
const plain = (v, names) => isObject(v) && Object.keys(v).sort().join() === [...names].sort().join();
export const MAX_WRITTEN = 2000;
export const HOSTS = Object.freeze(['worksheet', 'check', 'game']);

/** A number rule: one value, a written set of values, or every whole number in a range. */
export function numberRuleProblem(rule, max) {
  if (!isObject(rule)) return 'needs a number rule: {"is": n}, {"oneOf": [...]} or {"from": a, "to": b}';
  const names = Object.keys(rule).sort().join();
  if (names === 'is') return whole(rule.is, 0, max) ? null : `"is" must be a whole number from 0 to ${max}`;
  if (names === 'oneOf') {
    const fine = isList(rule.oneOf, 2, 50) && rule.oneOf.every((v) => whole(v, 0, max)) && distinct(rule.oneOf);
    return fine ? null : `"oneOf" must list 2 to 50 different whole numbers from 0 to ${max}`;
  }
  if (names === 'from,to') {
    return whole(rule.from, 0, max) && whole(rule.to, 0, max) && rule.from < rule.to ? null : `"from" must be below "to", both whole numbers from 0 to ${max}`;
  }
  return 'a number rule is exactly one of {"is": n}, {"oneOf": [...]} or {"from": a, "to": b}';
}
export function numberRuleAccepts(rule, n) {
  if ('is' in rule) return n === rule.is;
  if ('oneOf' in rule) return rule.oneOf.includes(n);
  return n >= rule.from && n <= rule.to;
}
export function numberRuleText(rule) {
  if ('is' in rule) return String(rule.is);
  if ('oneOf' in rule) return rule.oneOf.join(', ');
  return `${rule.from} to ${rule.to}`;
}
/** What a question accepts, for the advisory list: whole texts, and a test that knows every accepted number. */
const acceptsTexts = (...texts) => ({ texts, number: () => false });
const acceptsNumbers = (rule) => ({ texts: [], number: (n) => numberRuleAccepts(rule, n) });

const OPERATORS = Object.freeze({ '+': (a, b) => a + b, '-': (a, b) => a - b });
/** Reads "8 + 7 = 15" or "15 = 8 + 7". Spaces are free; a minus may be - or the minus sign. */
function readEquation(text) {
  if (typeof text !== 'string') return null;
  const sides = text.replace(/\s+/g, '').replace(/−/g, '-').split('=');
  if (sides.length !== 2) return null;
  const whichSum = sides.findIndex((side) => /^\d{1,6}[+-]\d{1,6}$/.test(side));
  const other = sides[1 - whichSum];
  if (whichSum < 0 || !/^\d{1,6}$/.test(other)) return null;
  const [, a, operator, b] = /^(\d+)([+-])(\d+)$/.exec(sides[whichSum]);
  return { a: Number(a), b: Number(b), operator, result: Number(other) };
}
const sameNumbers = (a, b) => [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
export const MAX_EQUATION = 40;
/**
 * The one rule for an equation, used for a child's answer and for the key's own sample alike.
 * Not an answer at all (null): not text, blank, or longer than MAX_EQUATION characters as typed.
 * Right: true, with the key's operator, and made of exactly the key's three numbers. Else wrong.
 */
function equationAccepts(rule, text) {
  if (typeof text !== 'string' || text.trim().length === 0 || text.length > MAX_EQUATION) return null;
  const eq = readEquation(text);
  if (!eq) return false;
  return eq.operator === rule.operator && OPERATORS[eq.operator](eq.a, eq.b) === eq.result && sameNumbers([eq.a, eq.b, eq.result], rule.numbers);
}
function equationRuleProblem(rule) {
  if (!plain(rule, ['operator', 'numbers', 'sample'])) return 'an equation rule is {"operator", "numbers", "sample"}';
  if (!Object.hasOwn(OPERATORS, rule.operator)) return 'operator must be "+" or "-" in this version of the format';
  if (!isList(rule.numbers, 3, 3) || !rule.numbers.every((v) => whole(v, 0, 999_999))) return 'numbers must be the three whole numbers of the equation';
  return equationAccepts(rule, rule.sample) === true ? null : `the sample must be an equation this rule marks right, at most ${MAX_EQUATION} characters as typed`;
}
function wordsRuleProblem(rule) {
  if (!plain(rule, ['words'])) return 'a number-words rule is {"words": "..."}';
  const value = wordsValue(rule.words);
  if (value === null || canonicalWords(value) !== rule.words) return `the words must be a whole number up to ${MAX_WORDS_NUMBER} in the key's form (lower case, twenty-one with a hyphen, no "and", no commas)`;
  return null;
}

const FIELD_KINDS = {
  number: {
    rule: (rule, field) => numberRuleProblem(rule, 10 ** field.maxDigits - 1),
    mark: (rule, field, v) => (whole(v, 0, 10 ** field.maxDigits - 1) ? numberRuleAccepts(rule, v) : null),
    text: numberRuleText,
    accepted: acceptsNumbers,
  },
  equation: {
    rule: equationRuleProblem,
    mark: (rule, field, v) => equationAccepts(rule, v),
    text: (rule) => rule.sample,
    accepted: (rule) => acceptsTexts(rule.sample),
  },
  'number-words': {
    rule: wordsRuleProblem,
    mark: (rule, field, v) => (typeof v === 'string' && v.trim().length > 0 && v.length <= 200 ? wordsValue(v) === wordsValue(rule.words) : null),
    text: (rule) => rule.words,
    accepted: (rule) => acceptsTexts(rule.words),
  },
};
export const FIELD_KIND_NAMES = Object.freeze(Object.keys(FIELD_KINDS));

function optionProblems(bad, where, data, max) {
  if (!fields(bad, where, data, ['options'])) return;
  const fine = isList(data.options, 2, max) && data.options.every((o) => plain(o, ['id', 'label']) && typeof o.id === 'string' && ID.test(o.id) && isText(o.label, 60));
  if (!fine) { bad(`${where}: options must be 2 to ${max} of { "id", "label" }`); return; }
  if (!distinct(data.options.map((o) => o.id)) || !distinct(data.options.map((o) => o.label))) bad(`${where}: two options share an id or a label`);
}
function unitProblem(bad, where, data) {
  if ('unit' in data && !isText(data.unit, 30)) bad(`${where}: unit must be a short text`);
}
function numberDataProblems(bad, where, data, more = []) {
  if (!fields(bad, where, data, ['maxDigits', ...more], ['unit'])) return;
  if (!whole(data.maxDigits, 1, 4)) bad(`${where}: maxDigits must be 1 to 4`);
  unitProblem(bad, where, data);
  for (const name of more) if (!isText(data[name], 80)) bad(`${where}: ${name} is missing`);
}
function fieldsDataProblems(bad, where, data) {
  if (!fields(bad, where, data, ['fields'])) return;
  if (!isList(data.fields, 1, 8)) { bad(`${where}: fields must list 1 to 8 fields`); return; }
  for (const [i, field] of data.fields.entries()) {
    const at = `${where} field ${i + 1}`;
    const isNumber = isObject(field) && field.kind === 'number';
    if (!fields(bad, at, field, ['id', 'label', 'kind', ...(isNumber ? ['maxDigits'] : [])], ['unit'])) continue;
    if (typeof field.id !== 'string' || !ID.test(field.id)) bad(`${at}: id must be lower-case letters, digits and dashes`);
    if (!isText(field.label, 80)) bad(`${at}: label is missing`);
    if (!FIELD_KIND_NAMES.includes(field.kind)) bad(`${at}: kind must be one of ${FIELD_KIND_NAMES.join(', ')}`);
    if (isNumber && !whole(field.maxDigits, 1, 4)) bad(`${at}: maxDigits must be 1 to 4`);
    unitProblem(bad, at, field);
  }
  if (!distinct(data.fields.map((f) => f?.id))) bad(`${where}: two fields share an id`);
}
function emptyDataProblems(bad, where, data) { fields(bad, where, data, []); }
function buildDataProblems(bad, where, data) {
  const shape = ITEM_DATA['build-number'](data);
  if (!shape.ok) bad(`${where}: build-number data needs ${shape.why}`);
  else if (!distinct(data.pieces)) bad(`${where}: a piece is listed twice`);
}

function explained(bad, where, entry, names) {
  const ok = fields(bad, where, entry, names);
  if (ok && 'explanation' in entry && !isText(entry.explanation, 600)) bad(`${where}: the explanation is missing`);
  return ok && 'answer' in entry;
}
function guideProblems(bad, where, entry) {
  if (!isList(entry.guide, 1, 8) || !entry.guide.every((g) => isText(g, 300))) bad(`${where}: guide must list 1 to 8 things for the parent to look for`);
  if ('sample' in entry && !isText(entry.sample, 600)) bad(`${where}: the sample must be text`);
}
const canBuild = (data, n) => {
  const cap = (piece) => (data.pieces.includes(piece) ? data.caps[piece] : 0);
  for (let h = 0; h <= cap('hundreds'); h += 1) {
    for (let t = 0; t <= cap('tens'); t += 1) {
      const ones = n - 100 * h - 10 * t;
      if (ones >= 0 && ones <= cap('ones')) return true;
    }
  }
  return false;
};
const labelOf = (q, id) => q.data.options.find((o) => o.id === id).label;
const offered = (q, id) => typeof id === 'string' && q.data.options.some((o) => o.id === id);

/** Every registered item type. `hosts` says where a question of the type may be used. */
export const TYPES = Object.freeze({
  'number-entry': {
    hosts: HOSTS,
    data: (bad, where, data) => numberDataProblems(bad, where, data),
    key(bad, where, q, entry) {
      if (!explained(bad, where, entry, ['answer', 'explanation'])) return;
      const why = numberRuleProblem(entry.answer, 10 ** q.data.maxDigits - 1);
      if (why) bad(`${where}: ${why}`);
    },
    mark: (q, entry, a) => (plain(a, ['number']) && whole(a.number, 0, 10 ** q.data.maxDigits - 1) ? right(numberRuleAccepts(entry.answer, a.number)) : malformed('a whole number that fits the box')),
    answers: (q, entry) => [{ text: numberRuleText(entry.answer) }],
    accepted: (q, entry) => acceptsNumbers(entry.answer),
  },
  'choose-one': {
    hosts: HOSTS,
    data: (bad, where, data) => optionProblems(bad, where, data, 6),
    key(bad, where, q, entry) {
      if (explained(bad, where, entry, ['answer', 'explanation']) && !offered(q, entry.answer)) bad(`${where}: the answer must be the id of one of the question's options`);
    },
    mark: (q, entry, a) => (plain(a, ['option']) && offered(q, a.option) ? right(a.option === entry.answer) : malformed('one of the options offered')),
    answers: (q, entry) => [{ text: labelOf(q, entry.answer) }],
    accepted: (q, entry) => acceptsTexts(labelOf(q, entry.answer)),
  },
  'build-number': {
    hosts: ['worksheet', 'game'],
    data: buildDataProblems,
    key(bad, where, q, entry) {
      if (!explained(bad, where, entry, ['answer', 'explanation'])) return;
      if (!whole(entry.answer, 0, 9999)) bad(`${where}: the answer must be the number to build`);
      else if (!canBuild(q.data, entry.answer)) bad(`${where}: ${entry.answer} cannot be built from the pieces and caps the question offers`);
    },
    mark(q, entry, a) {
      const cap = (piece) => (q.data.pieces.includes(piece) ? q.data.caps[piece] : 0);
      const fine = plain(a, ['hundreds', 'tens', 'ones']) && ['hundreds', 'tens', 'ones'].every((piece) => whole(a[piece], 0, cap(piece)));
      return fine ? right(100 * a.hundreds + 10 * a.tens + a.ones === entry.answer) : malformed('a count of each piece within its cap');
    },
    answers: (q, entry) => [{ text: String(entry.answer) }],
    accepted: (q, entry) => acceptsNumbers({ is: entry.answer }),
  },
  'choose-many': {
    hosts: ['worksheet', 'check'],
    data: (bad, where, data) => optionProblems(bad, where, data, 8),
    key(bad, where, q, entry) {
      if (!explained(bad, where, entry, ['answer', 'explanation'])) return;
      const fine = isList(entry.answer, 1, 8) && distinct(entry.answer) && entry.answer.every((id) => offered(q, id));
      if (!fine) bad(`${where}: the answer must list one or more different ids of the question's options`);
    },
    mark(q, entry, a) {
      const fine = plain(a, ['options']) && isList(a.options, 0, 8) && distinct(a.options) && a.options.every((id) => offered(q, id));
      return fine ? right(a.options.length === entry.answer.length && entry.answer.every((id) => a.options.includes(id))) : malformed('a set of the options offered');
    },
    answers: (q, entry) => q.data.options.filter((o) => entry.answer.includes(o.id)).map((o) => ({ text: o.label })),
    accepted: (q, entry) => acceptsTexts(...entry.answer.map((id) => labelOf(q, id))),
  },
  'multi-field': {
    hosts: ['worksheet', 'check'],
    data: fieldsDataProblems,
    key(bad, where, q, entry) {
      if (!explained(bad, where, entry, ['answer', 'explanation'])) return;
      const ids = q.data.fields.map((f) => f.id);
      if (!plain(entry.answer, ids)) { bad(`${where}: the answer must hold one rule for each field: ${ids.join(', ')}`); return; }
      for (const field of q.data.fields) {
        const why = FIELD_KINDS[field.kind].rule(entry.answer[field.id], field);
        if (why) bad(`${where} field ${field.id}: ${why}`);
      }
    },
    mark(q, entry, a) {
      const ids = q.data.fields.map((f) => f.id);
      if (!plain(a, ['fields']) || !plain(a.fields, ids)) return malformed('an answer for each field');
      const each = {};
      for (const field of q.data.fields) each[field.id] = FIELD_KINDS[field.kind].mark(entry.answer[field.id], field, a.fields[field.id]);
      const broken = ids.find((id) => each[id] === null);
      return broken ? malformed(`field ${broken} is not an answer of its kind`) : right(ids.every((id) => each[id]), { fields: each });
    },
    answers: (q, entry) => q.data.fields.map((f) => ({ field: f.id, text: FIELD_KINDS[f.kind].text(entry.answer[f.id]) })),
    accepted(q, entry) {
      const each = q.data.fields.map((f) => FIELD_KINDS[f.kind].accepted(entry.answer[f.id]));
      return { texts: each.flatMap((a) => a.texts), number: (n) => each.some((a) => a.number(n)) };
    },
  },
  'number-words': {
    hosts: ['worksheet', 'check'],
    data: emptyDataProblems,
    key(bad, where, q, entry) {
      if (!explained(bad, where, entry, ['answer', 'explanation'])) return;
      const why = wordsRuleProblem(entry.answer);
      if (why) bad(`${where}: ${why}`);
    },
    mark(q, entry, a) {
      const result = plain(a, ['words']) ? FIELD_KINDS['number-words'].mark(entry.answer, null, a.words) : null;
      return result === null ? malformed('some words') : right(result);
    },
    answers: (q, entry) => [{ text: entry.answer.words }],
    accepted: (q, entry) => acceptsTexts(entry.answer.words),
  },
  written: {
    hosts: ['worksheet'],
    data: emptyDataProblems,
    key(bad, where, q, entry) {
      if (fields(bad, where, entry, ['guide'], ['sample'])) guideProblems(bad, where, entry);
    },
    mark: (q, entry, a) => (plain(a, ['text']) && isText(a.text, MAX_WRITTEN) ? { ok: true, marked: false, kept: a.text } : malformed(`some words, at most ${MAX_WRITTEN} characters`)),
    answers: () => [],
    accepted: () => acceptsTexts(),
  },
  'value-and-written': {
    hosts: ['worksheet'],
    data: (bad, where, data) => numberDataProblems(bad, where, data, ['valueLabel', 'writtenLabel']),
    key(bad, where, q, entry) {
      if (!fields(bad, where, entry, ['answer', 'explanation', 'guide'], ['sample'])) return;
      if (!isText(entry.explanation, 600)) bad(`${where}: the explanation is missing`);
      guideProblems(bad, where, entry);
      const why = 'answer' in entry ? numberRuleProblem(entry.answer, 10 ** q.data.maxDigits - 1) : null;
      if (why) bad(`${where}: ${why}`);
    },
    mark(q, entry, a) {
      const fine = plain(a, ['number', 'text']) && whole(a.number, 0, 10 ** q.data.maxDigits - 1) && isText(a.text, MAX_WRITTEN);
      return fine ? right(numberRuleAccepts(entry.answer, a.number), { kept: a.text }) : malformed('a whole number and some words');
    },
    answers: (q, entry) => [{ field: 'value', text: numberRuleText(entry.answer) }],
    accepted: (q, entry) => acceptsNumbers(entry.answer),
  },
});
export const TYPE_NAMES = Object.freeze(Object.keys(TYPES));

/** The parts of a question that a print page must show, in order: [role, text]. */
export function printParts(q) {
  const parts = [['prompt', q.prompt]];
  const unit = (data) => ('unit' in data ? [['unit', data.unit]] : []);
  if (q.type === 'choose-one' || q.type === 'choose-many') parts.push(...q.data.options.map((o) => ['option', o.label]));
  if (q.type === 'multi-field') for (const f of q.data.fields) parts.push(['field-label', f.label], ...unit(f));
  if (q.type === 'number-entry') parts.push(...unit(q.data));
  if (q.type === 'value-and-written') parts.push(['value-label', q.data.valueLabel], ...unit(q.data), ['written-label', q.data.writtenLabel]);
  return parts;
}

/** The answer spaces a print page must leave: named ones in order, or 'some' for at least one, or 'any'. */
export function answerSpaces(q) {
  if (q.type === 'multi-field') return q.data.fields.map((f) => f.id);
  if (q.type === 'value-and-written') return ['value', 'written'];
  return q.type === 'choose-one' || q.type === 'choose-many' ? 'any' : 'some';
}
