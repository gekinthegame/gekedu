// Writes a reading sheet's lines again from what site/js/sheet-read.js read of it. If the lines
// come out as they went in, the reader dropped nothing and put every line in the right part.
import { readSheet } from '../../site/js/sheet-read.js';

const TITLES = {
  counts: 'WHAT WAS READ', teaching: 'TEACHING BLOCKS', questions: 'EVERY QUESTION A CHILD COULD MEET', pools: 'POOLS',
  sittings: 'STAGES AND CHECKS', advisory: 'TO READ IN CONTEXT (advisory, never a refusal)', print: 'PRINT TEXT THAT NO RULE COMPARES (titles, name lines, decoration)',
};
const json = (value) => (value && 'unread' in value ? value.unread : JSON.stringify(value));
const figured = (text, figure) => `${text}${figure ? `   figure: ${json(figure)}` : ''}`;

function questionLines(q) {
  const lines = [`${q.id}   [${q.type}]${q.family ? `   row of family ${q.family}` : ''}`, `prompt: ${q.prompt}`];
  if ('hint' in q) lines.push(`hint: ${q.hint}`);
  if ('data' in q) lines.push(`data: ${json(q.data)}`);
  if ('figure' in q) lines.push(`figure: ${json(q.figure)}`);
  if ('answer' in q) lines.push(`answer rule: ${q.answer}${'asWritten' in q ? `   (as written in the key: ${q.asWritten})` : ''}`);
  if ('unmarked' in q) lines.push(`answer: ${q.unmarked}`);
  if ('explanation' in q) lines.push(`explanation: ${q.explanation}`);
  lines.push(...q.looksFor.map((text) => `the parent looks for: ${text}`));
  if ('sample' in q) lines.push(`sample: ${q.sample}`);
  return [...lines, `used in: ${q.usedIn.join('; ')}`, ...q.other];
}

const WRITERS = {
  counts: (lines) => lines,
  teaching: (blocks) => blocks.map((b) => (b.section ? `${b.section} / ${b.id} [${b.kind}]: ${figured(b.text, b.figure)}` : b.text)),
  questions: (questions) => questions.flatMap(questionLines),
  pools: (lines) => lines,
  sittings: (sittings) => sittings.map((s) => (s.name ? `${s.name}: ${s.rest}   [${s.parts.join(' | ')}]` : s.rest)),
  advisory: (lines) => lines,
  print: (files) => files.flatMap((file) => [`${file.name}:`, ...file.lines]),
};

/** The sheet's own lines: trimmed, without the blank ones. */
export const sheetLines = (sheet) => sheet.split('\n').map((line) => line.trim()).filter((line) => line !== '');

/** The same lines, written again from the parts the reader made of the sheet. */
export function linesFromRead(sheet) {
  const read = readSheet(sheet);
  const { top } = read;
  const out = [top.heading, `folder identity (SHA-256): ${top.identity}`, `standard: ${top.standard}`, `game: ${top.game}`, ...top.notes.map((n) => `note: ${n}`), ...top.other];
  for (const [part, title] of Object.entries(TITLES)) out.push(title, ...WRITERS[part](read[part]));
  return out;
}
