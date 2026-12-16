// The printed learning record (docs/LEARNING_RECORD.md sections 3.4 and 5): a cover, the log, then
// the samples, put as text into a frame that may not run script.
import { h } from './ui.js';
import { answerWords } from './child-work.js';
import { figureOf } from './worksheet-figures.js';
import { dayWords, spanWords, subjectName, lineWords, sourceWords, markWords, WORKSHEET_DAY, READING_GAP, SAMPLE_READING } from './record-words.js';

/** The foot holds only dates, so nothing a person typed is ever part of a stylesheet. */
const styleFor = (packet) => `
@page { size: letter; margin: 0.75in; @bottom-left { content: "${spanWords(packet)}"; font: 9pt sans-serif; } @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 9pt sans-serif; } }
body { font: 11pt/1.4 Georgia, 'Times New Roman', serif; color: #000; background: #fff; margin: 0; overflow-wrap: anywhere; }
h1, h2, h3, th { font-family: Arial, Helvetica, sans-serif; line-height: 1.2; }
h1 { font-size: 20pt; } h2 { font-size: 15pt; } h3 { font-size: 11pt; margin: 0 0 4pt; }
h2, h3 { break-after: avoid; }
p { margin: 0 0 6pt; }
.log, .sample { break-before: page; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
thead { display: table-header-group; }
th, td { text-align: left; vertical-align: top; border-bottom: 0.5pt solid #888; padding: 4pt 6pt 4pt 0; }
th:first-child { width: 17%; } th:nth-child(2) { width: 20%; }
tr, .question { break-inside: avoid; }
.question { margin: 0 0 14pt; }
.small { font-size: 9pt; }
.words { white-space: pre-wrap; margin: 2pt 0 6pt 12pt; }
figure { margin: 4pt 0; } figcaption { font-size: 9pt; }
svg { display: block; width: 100%; max-width: 6in; max-height: 2in; min-width: 0 !important; }
svg * { stroke: #000; fill: none; } svg text { stroke: none; fill: #000; font: 16px sans-serif; text-anchor: middle; }
svg .dot, svg .point { fill: #000; } svg .ring { fill: none; }
@media screen { body { padding: 0.5in; } }
`;

function coverOf(packet, name) {
  const left = packet.leftOut.length ? ` Not included: ${packet.leftOut.map(subjectName).join(', ')}.` : '';
  const some = packet.subjects.length ? `${packet.subjects.map(subjectName).join(', ')}.` : 'none.';
  return h('section', { class: 'cover' },
    h('h1', {}, 'Learning record'),
    h('p', {}, h('strong', { id: 'packet-name' }, name || packet.childName)),
    h('p', {}, spanWords(packet)),
    h('p', { id: 'packet-subjects' }, `Subjects: ${some}${left}`),
    h('p', {}, `${packet.lines.length} ${packet.lines.length === 1 ? 'line' : 'lines'} in the log, ${packet.samples.length} ${packet.samples.length === 1 ? 'sample' : 'samples'} of work.`),
    packet.results ? null : h('p', {}, 'Results are not shown in this print.'),
    packet.notes || !packet.lines.some((l) => l.source === 'parent') ? null : h('p', {}, "The parent's notes are not included in this print."),
    h('p', { class: 'small' }, `Dates are in the time zone ${packet.zone}. Made on ${dayWords(packet.madeOn)} with GEK Education. Entries marked “${sourceWords({ source: 'parent' })}” were made by the parent, with the day they were written. ${WORKSHEET_DAY} ${READING_GAP}`));
}

function logOf(packet) {
  if (packet.lines.length === 0) return h('section', { class: 'log' }, h('h2', {}, 'Log of activities'), h('p', {}, 'No activity is recorded for these days and subjects.'));
  return h('section', { class: 'log' },
    h('h2', {}, 'Log of activities'),
    h('table', { id: 'packet-log' },
      h('thead', {}, h('tr', {}, ['Day', 'Subject', 'What was done'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, packet.lines.map((line) => h('tr', {},
        h('td', {}, dayWords(line.day)), h('td', {}, subjectName(line.subject)),
        h('td', {}, h('strong', {}, line.title), lineWords(line, packet.zone).map((text) => h('div', { class: text.startsWith('Note: ') ? 'words' : '' }, text)), h('div', { class: 'small' }, `${sourceWords(line)}.`)))))));
}

const withUnit = (text, thing) => ('unit' in thing ? `${text} (${thing.unit})` : text);
/** What a question gave to choose from or to fill in, as the child saw it. */
function choicesOf(q) {
  const d = q.data;
  const items = d.options?.map((o) => o.label) ?? d.fields?.map((f) => withUnit(f.label, f)) ?? (q.type === 'value-and-written' ? [withUnit(d.valueLabel, d), d.writtenLabel] : d.pieces ?? []);
  return items.length ? h('ul', {}, items.map((text) => h('li', {}, text))) : null;
}

function answerOf(q, t) {
  const said = answerWords(q, t.answer);
  const mark = markWords(t);
  const wrong = t.wrongFields ? ` (not right: ${q.data.fields.filter((f) => t.wrongFields.includes(f.id)).map((f) => f.label).join('; ')})` : '';
  return h('li', {}, `${dayWords(t.day)}, try ${t.tryNumber}`, said ? `: ${said}` : '', mark ? h('em', {}, ` — ${mark}${wrong}`) : null,
    'text' in t.answer ? h('div', { class: 'words' }, t.answer.text) : null);
}

const SECTION = { guided: 'Guided practice', independent: 'Practice on your own', apply: 'Apply and explain', extension: 'Extension' };
const sampleOf = (sample) => h('section', { class: 'sample', 'data-sample': `${sample.lessonId} ${sample.version}` },
  h('h2', {}, `Sample of work: ${sample.title}`),
  h('p', { class: 'small' }, `${subjectName(sample.subject)}. Lesson version ${sample.version}${sample.withdrawn ? ', withdrawn since' : ''}. ${SAMPLE_READING}`,
    sample.readings.length ? ` Titles the parent added: ${sample.readings.join('; ')}.` : ''),
  sample.questions.map((q) => h('article', { class: 'question' },
    h('h3', {}, `${SECTION[q.section] ?? q.section}, question ${q.number}`),
    h('p', {}, q.prompt), figureOf(q.figure), choicesOf(q),
    h('p', {}, h('strong', {}, q.tries.length === 1 ? 'The answer given:' : 'The answers given, in order:'), q.earlierTries ? ' (an earlier try is not in these days)' : ''),
    h('ul', {}, q.tries.map((t) => answerOf(q, t))))));

/** Put the packet into the frame's empty document. `name` stays in this browser. */
export function putPacket(doc, packet, name) {
  const sheet = new doc.defaultView.CSSStyleSheet();
  sheet.replaceSync(styleFor(packet));
  doc.adoptedStyleSheets = [sheet];
  doc.documentElement.lang = 'en';
  doc.title = 'Learning record';
  doc.body.replaceChildren(coverOf(packet, name), logOf(packet), ...packet.samples.map(sampleOf));
}
