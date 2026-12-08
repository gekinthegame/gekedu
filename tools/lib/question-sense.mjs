// Does a question make sense to ask? (The parent's rule of 2026-12-08: every question must make
// sense and educate, not only be marked correctly. docs/QUESTION_SENSE_REPAIR.md.)
//
// These rules catch known kinds of nonsense in a question as the server builds it (with its
// answer). They cannot tell whether a question teaches well: that needs a person to read it, which
// is what `npm run pack:sample` is for.
import { numberWords } from '../../api/src/generators.js';

const hasToken = (text, token) => new RegExp(`(^|[^\\p{L}\\p{N}])${String(token).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'u').test(String(text ?? ''));
const blocksEmpty = (visual) => visual?.kind === 'base-ten' && !(Number(visual.value) > 0);

function typedAnswerProblems(item) {
  const problems = [];
  const answer = item.answer?.equals;
  if (!Number.isInteger(answer)) return ['a typed-answer question has no whole-number answer'];
  // Typing a numeral that is printed in the question is not a question.
  if (hasToken(item.prompt, answer)) problems.push(`the question shows its own answer (${answer})`);
  if (answer >= 0 && answer <= 1000 && hasToken(item.narration, numberWords(answer))) problems.push(`the spoken question says its own answer (${numberWords(answer)})`);
  if ((item.prompt ?? '').startsWith('What number is ') && !item.prompt.includes('+')) problems.push('an expanded form has fewer than two parts');
  return problems;
}

function choiceProblems(item) {
  const problems = [];
  const options = item.options ?? [];
  const index = item.answer?.index;
  if (new Set(options.map(String)).size !== options.length) problems.push('two choices read the same');
  if (!Number.isInteger(index) || index < 0 || index >= options.length) return [...problems, 'the right answer is not exactly one of the choices'];
  const right = String(options[index]);
  // Picking the choice that only repeats what the question prints is not a question.
  if (hasToken(item.prompt, right)) problems.push(`the right choice only repeats what the question shows (${right})`);
  if (/expanded form/.test(item.prompt ?? '') && !right.includes('+')) problems.push('an expanded form has fewer than two parts');
  return problems;
}

/** What is wrong with asking this item, as sentences; empty when nothing is. Screens that only explain are not questions. */
export function senseProblems(item) {
  if (item.type === 'explain') return [];
  const problems = item.type === 'choice' ? choiceProblems(item) : item.type === 'number-entry' ? typedAnswerProblems(item) : [`unknown kind of question: ${item.type}`];
  if (blocksEmpty(item.visual)) problems.push('the picture is empty');
  return problems;
}
