// The reading sheet (docs/LESSON_FORMAT.md F10): everything a child could meet in one lesson
// version, with its answer rule and where it is used, for a person to read. It lists; it does not
// judge. Whether the questions make sense and teach is decided by the people who read it.
import { TYPES } from './marking.mjs';
import { sittingsOf, reachable, asked } from './draws.mjs';
import { QUESTION_SECTIONS, TEACHING_SECTIONS } from './rules-shape.mjs';
import { unmarkedText } from './print.mjs';
import { norm, mentionsNumber } from './shapes.mjs';

const count = (list) => { const out = {}; for (const v of list) out[v] = (out[v] ?? 0) + 1; return out; };
const tally = (counts) => Object.entries(counts).map(([name, n]) => `${name} ${n}`).join(', ') || 'none';

/** Where each identity is used: worksheet sections, stages, checks and pools. */
export function usesOf(lesson) {
  const uses = new Map();
  const add = (identity, place) => uses.set(identity, [...(uses.get(identity) ?? []), place]);
  for (const section of QUESTION_SECTIONS) (lesson.worksheet[section] ?? []).forEach((identity, i) => add(identity, `worksheet ${section} ${i + 1}`));
  for (const [pool, members] of Object.entries(lesson.pools)) for (const identity of members) add(identity, `pool ${pool}`);
  for (const sitting of sittingsOf(lesson)) {
    for (const draw of sitting.draws) for (const identity of draw.named ?? []) add(identity, `${sitting.kind} ${sitting.name} (by name)`);
  }
  return uses;
}

/** What the checker read, in counts (F1). */
export function summaryOf({ lesson, items }) {
  const typeOf = (identity) => items.get(identity).type;
  const lines = [`questions by type: ${tally(count([...items.values()].map((i) => i.type)))}`];
  for (const section of QUESTION_SECTIONS) if (section in lesson.worksheet) lines.push(`worksheet ${section}: ${lesson.worksheet[section].length} (${tally(count(lesson.worksheet[section].map(typeOf)))})`);
  for (const sitting of sittingsOf(lesson)) {
    const reach = [...reachable(lesson, sitting)];
    lines.push(`${sitting.kind} ${sitting.name}: asks ${asked(sitting)} of ${reach.length} (${tally(count(reach.map(typeOf)))})`);
  }
  return lines;
}

const contains = (text, answer) => (/^\d+$/.test(answer) ? mentionsNumber(text, answer) : norm(text).toLowerCase().includes(norm(answer).toLowerCase()));
/** The first accepted answer a text holds: one of the accepted texts, or any whole number in it that the rule accepts. */
function answerIn(text, accepted) {
  const number = [...text.matchAll(/\d+/g)].map((m) => Number(m[0])).find((n) => accepted.number(n));
  return accepted.texts.find((answer) => contains(text, answer)) ?? number;
}
/**
 * Advisory only (section 5): a question whose prompt, hint, field label or figure description holds
 * one of its own accepted answers. Often that is right (a rounding line shows 50), so a person reads it.
 */
export function advisoryOf({ items, key }) {
  const out = [];
  for (const item of items.values()) {
    const accepted = TYPES[item.type].accepted(item, key.entries[item.identity]);
    const places = [['prompt', item.prompt], ['hint', item.hint], ['figure description', item.figure?.description], ...(item.data.fields ?? []).map((f) => [`label of field ${f.id}`, f.label])];
    for (const [place, text] of places.filter(([, t]) => typeof t === 'string')) {
      const hit = answerIn(text, accepted);
      if (hit !== undefined) out.push(`${item.identity}: the ${place} contains an accepted answer (${hit})`);
    }
  }
  return out;
}

function answerLines(item, entry) {
  const lines = [];
  const answers = TYPES[item.type].answers(item, entry);
  if (item.type === 'written') lines.push('answer: never marked; the parent reviews the child\'s words');
  else lines.push(`answer rule: ${answers.map((a) => (a.field ? `${a.field}: ${a.text}` : a.text)).join('; ')}${'answer' in entry && typeof entry.answer === 'object' ? `   (as written in the key: ${JSON.stringify(entry.answer)})` : ''}`);
  if ('explanation' in entry) lines.push(`explanation: ${entry.explanation}`);
  for (const g of entry.guide ?? []) lines.push(`the parent looks for: ${g}`);
  if ('sample' in entry) lines.push(`sample: ${entry.sample}`);
  return lines;
}

function questionLines(item, entry, uses) {
  const lines = [`${item.identity}   [${item.type}]${item.family ? `   row of family ${item.family}` : ''}`, `  prompt: ${item.prompt}`];
  if ('hint' in item) lines.push(`  hint: ${item.hint}`);
  if (Object.keys(item.data).length > 0) lines.push(`  data: ${JSON.stringify(item.data)}`);
  if (item.figure) lines.push(`  figure: ${JSON.stringify(item.figure)}`);
  lines.push(...answerLines(item, entry).map((l) => `  ${l}`), `  used in: ${(uses.get(item.identity) ?? ['nowhere']).join('; ')}`);
  return lines;
}

/**
 * @param {{ lesson: object, key: object, items: Map<string, object>, pages: object[], identity: string, notes: string[] }} read
 *   what checkLesson returned for an accepted folder
 * @param {object} standard the lesson's standard from the standards list
 * @returns {string} the reading sheet as plain text
 */
export function readingSheet(read, standard) {
  const { lesson, key, items, pages } = read;
  const uses = usesOf(lesson);
  const out = [
    `READING SHEET   ${lesson.lessonId} version ${lesson.version}   "${lesson.title}"`,
    `folder identity (SHA-256): ${read.identity}`,
    `standard: ${lesson.standard}   ${standard?.text ?? ''}`,
    `game: ${lesson.game ? `${lesson.game.bundleId} version ${lesson.game.version}` : 'none (a worksheet and check lesson)'}`,
    ...read.notes.map((n) => `note: ${n}`),
    'This sheet lists. It does not judge whether a question makes sense or teaches; that is for the people who read it.',
    '', 'WHAT WAS READ', ...summaryOf(read).map((l) => `  ${l}`),
    '', 'TEACHING BLOCKS',
  ];
  for (const section of TEACHING_SECTIONS) for (const b of lesson.teaching[section]) out.push(`  ${section} / ${b.id} [${b.kind}]: ${b.text ?? b.items?.join(' | ') ?? `${b.term}: ${b.meaning}`}${b.figure ? `   figure: ${JSON.stringify(b.figure)}` : ''}`);
  out.push('', 'EVERY QUESTION A CHILD COULD MEET');
  for (const item of items.values()) out.push(...questionLines(item, key.entries[item.identity], uses), '');
  out.push('POOLS');
  for (const [name, members] of Object.entries(lesson.pools)) out.push(`  ${name} (${members.length}): ${members.join(', ')}`);
  out.push('', 'STAGES AND CHECKS');
  for (const sitting of sittingsOf(lesson)) {
    const draws = sitting.draws.map((d, i) => `${sitting.roles ? `${sitting.roles[i]}: ` : ''}${'named' in d ? d.named.join(', ') : `${d.count} from pool ${d.pool}`}`);
    out.push(`  ${sitting.kind} ${sitting.name}: asks ${asked(sitting)} of ${reachable(lesson, sitting).size}${sitting.kind === 'check' ? `, pass mark ${sitting.passPercent}%` : ''}   [${draws.join(' | ')}]`);
  }
  const advisory = advisoryOf(read);
  out.push('', 'TO READ IN CONTEXT (advisory, never a refusal)', ...(advisory.length > 0 ? advisory.map((l) => `  ${l}`) : ['  nothing listed']));
  out.push('', 'PRINT TEXT THAT NO RULE COMPARES (titles, name lines, decoration)');
  for (const page of pages) out.push(`  ${page.rel}:`, ...unmarkedText(page.root).map((t) => `    ${t}`));
  return `${out.join('\n')}\n`;
}
