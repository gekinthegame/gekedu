// Reads a lesson's reading sheet (the plain text made by tools/lesson/sheet.mjs) into parts a page
// can lay out. Nothing is dropped: a line this file does not recognise is kept as a line of text in
// the part it was found in. No page and no server is needed here, so tests can run it directly.

const SECTIONS = {
  'WHAT WAS READ': 'counts',
  'TEACHING BLOCKS': 'teaching',
  'EVERY QUESTION A CHILD COULD MEET': 'questions',
  POOLS: 'pools',
  'STAGES AND CHECKS': 'sittings',
  'TO READ IN CONTEXT (advisory, never a refusal)': 'advisory',
  'PRINT TEXT THAT NO RULE COMPARES (titles, name lines, decoration)': 'print',
};
const FIELD = /^ {2}(prompt|hint|data|figure|answer rule|answer|explanation|the parent looks for|sample|used in): (.*)$/;
const HEAD = /^(\S+) {3}\[([a-z-]+)\](?: {3}row of family (\S+))?$/;
const BLOCK = /^ {2}(\w+) \/ (\S+) \[([\w-]+)\]: (.*)$/;
const KEY_NOTE = '   (as written in the key: ';

/** The JSON a line carries, or undefined when the text is not JSON. */
function jsonOf(text) {
  try { return JSON.parse(text); } catch { return undefined; }
}

/** Split "words   figure: {…}" into the words and the figure. Words with no figure come back whole. */
function withFigure(text) {
  const at = text.lastIndexOf('   figure: {');
  const figure = at < 0 ? undefined : jsonOf(text.slice(at + 11));
  return figure === undefined ? { text } : { text: text.slice(0, at), figure };
}

/** The sheet's lines in groups: the lines before the first heading, then one group per heading. */
function groupsOf(lines) {
  const groups = [{ name: 'top', lines: [] }];
  lines.forEach((line, i) => {
    if (line in SECTIONS && (lines[i - 1] ?? '') === '') groups.push({ name: SECTIONS[line], title: line, lines: [] });
    else groups.at(-1).lines.push(line);
  });
  return groups;
}

function topOf(lines) {
  const top = { notes: [], other: [] };
  for (const line of lines.filter((l) => l !== '')) {
    const [, label, rest] = /^(standard|game|note|folder identity \(SHA-256\)): (.*)$/.exec(line) ?? [];
    if (label === 'note') top.notes.push(rest);
    else if (label) top[label.startsWith('folder') ? 'identity' : label] = rest;
    else if (line.startsWith('READING SHEET')) top.heading = line;
    else top.other.push(line);
  }
  return top;
}

function teachingOf(lines) {
  return lines.filter((l) => l !== '').map((line) => {
    const [, section, id, kind, rest] = BLOCK.exec(line) ?? [];
    return section ? { section, id, kind, ...withFigure(rest) } : { text: line.trim() };
  });
}

/** One question's answer line: the answer in words, and the key as its author wrote it when the sheet gives that. */
function answerOf(text) {
  const at = text.lastIndexOf(KEY_NOTE);
  return at < 0 || !text.endsWith(')') ? { answer: text } : { answer: text.slice(0, at), asWritten: text.slice(at + KEY_NOTE.length, -1) };
}

function addField(question, label, text) {
  if (label === 'data' || label === 'figure') question[label] = jsonOf(text) ?? { unread: text };
  else if (label === 'answer rule') Object.assign(question, answerOf(text));
  else if (label === 'answer') question.unmarked = text;
  else if (label === 'the parent looks for') question.looksFor.push(text);
  else if (label === 'used in') question.usedIn = text.split('; ');
  else question[label] = text;
}

function questionsOf(lines) {
  const questions = [];
  for (const line of lines.filter((l) => l !== '')) {
    const head = HEAD.exec(line);
    const field = FIELD.exec(line);
    if (head) questions.push({ id: head[1], type: head[2], family: head[3], looksFor: [], usedIn: [], other: [] });
    else if (questions.length === 0) questions.push({ looksFor: [], usedIn: [], other: [line.trim()] });
    else if (field) addField(questions.at(-1), field[1], field[2]);
    else questions.at(-1).other.push(line.trim());
  }
  return questions;
}

/** "  name: rest   [a | b]" as its name, the words after it, and the bracketed parts. */
function sittingsOf(lines) {
  return lines.filter((l) => l !== '').map((line) => {
    const [, name, rest, parts] = /^ {2}([^:]+): (.*?) {3}\[(.*)\]$/.exec(line) ?? [];
    return name ? { name, rest, parts: parts.split(' | ') } : { rest: line.trim(), parts: [] };
  });
}

/** The print section: each print file's name with the lines of text under it. */
function printOf(lines) {
  const files = [];
  for (const line of lines.filter((l) => l !== '')) {
    if (/^ {2}\S.*:$/.test(line)) files.push({ name: line.trim().slice(0, -1), lines: [] });
    else if (files.length === 0) files.push({ name: '', lines: [line.trim()] });
    else files.at(-1).lines.push(line.trim());
  }
  return files;
}

const plain = (lines) => lines.filter((l) => l !== '').map((l) => l.trim());
const READERS = { top: topOf, counts: plain, teaching: teachingOf, questions: questionsOf, pools: plain, sittings: sittingsOf, advisory: plain, print: printOf };

/**
 * @param {string} sheet a reading sheet as plain text
 * @returns {{ top: object, counts: string[], teaching: object[], questions: object[], pools: string[],
 *   sittings: object[], advisory: string[], print: object[] }} every part, empty when the sheet has none
 */
export function readSheet(sheet) {
  const read = { top: topOf([]), counts: [], teaching: [], questions: [], pools: [], sittings: [], advisory: [], print: [] };
  for (const group of groupsOf(String(sheet).split('\n'))) {
    const part = READERS[group.name](group.lines);
    if (group.name === 'top') read.top = part;
    else read[group.name].push(...part);
  }
  return read;
}

/** A question's answers by field: `[['a', '20'], …]` when the answer names every field of `fields`, else undefined. */
export function answersByField(answer, fields) {
  const pairs = String(answer ?? '').split('; ').map((part) => { const at = part.indexOf(': '); return [part.slice(0, at), part.slice(at + 2)]; });
  const named = pairs.length === fields.length && pairs.every(([id], i) => id === fields[i].id);
  return named ? pairs : undefined;
}

/** The ids a choose-many key lists, when the sheet gives the key as typed and it is a list of text. */
function keyIds(question) {
  const ids = 'asWritten' in question ? jsonOf(question.asWritten) : undefined;
  return Array.isArray(ids) && ids.every((id) => typeof id === 'string') ? ids : undefined;
}

/**
 * The ids of the options a choice question's answer names, or undefined when that is not certain.
 * Words alone cannot say it for a choose-many question: the sheet joins the right labels with "; ",
 * and another option's own label may read the same (audit finding L2-V1). So a choose-many answer
 * is taken from the key's option ids, and only if their labels are the answer the sheet words.
 * A choose-one answer is one whole label, and counts only if exactly one option has that label.
 */
export function chosenOptions(question) {
  const options = question.data.options;
  if (question.type === 'choose-one') {
    // A choose-one answer never comes with the key as typed, so words that look like that note are the label's own.
    const whole = 'asWritten' in question ? `${question.answer}${KEY_NOTE}${question.asWritten})` : question.answer;
    const same = options.filter((o) => o.label === whole);
    return same.length === 1 ? [same[0].id] : undefined;
  }
  const ids = question.type === 'choose-many' ? keyIds(question) : undefined;
  if (!ids || ids.length === 0 || new Set(ids).size !== ids.length) return undefined;
  const right = options.filter((o) => ids.includes(o.id));
  return right.length === ids.length && right.map((o) => o.label).join('; ') === question.answer ? right.map((o) => o.id) : undefined;
}
