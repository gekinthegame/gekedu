// The words of the learning record (docs/LEARNING_RECORD.md section 3), the same on the page and on
// the print. Nothing here touches the page.

export const SUBJECT = { math: 'Math', ela: 'English Language Arts', science: 'Science', 'social-studies': 'Social Studies', spanish: 'Spanish', 'computer-science': 'Computer Science', none: 'No subject' };
export const subjectName = (id) => SUBJECT[id] ?? id;
export const KIND = { reading: 'Reading', writing: 'Writing', paper: 'Worksheet on paper', 'hands-on': 'Hands-on work', lab: 'Lab', art: 'Making art', pe: 'PE', outing: 'Outing', other: 'Something else' };

/** A date written as YYYY-MM-DD, in words. */
export const dayWords = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
/** The date of a time in the school's zone, in words. */
export const stampWords = (ms, zone) => new Date(ms).toLocaleDateString('en-US', { timeZone: zone, year: 'numeric', month: 'short', day: 'numeric' });
export const spanWords = ({ from, to }) => (from === to ? dayWords(from) : `${dayWords(from)} to ${dayWords(to)}`);
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const written = (entry, zone) => `Written on ${stampWords(entry.createdAt, zone)}${entry.changedAt === null ? '' : `, last changed on ${stampWords(entry.changedAt, zone)}`}.`;
const titlesOf = (titles) => `Readings: ${titles.join('; ')}.`;

function worksheetWords(line, zone) {
  const out = [`Worksheet: ${count(line.questions, 'question')} worked on.`];
  // The results are in a line only where they are to be shown.
  if ('marked' in line) {
    const parts = [
      line.marked ? `${line.right} of ${line.marked} marked first tries right` : null,
      line.retries ? count(line.retries, 'retry', 'retries') : null,
      line.kept ? `${line.kept} handed in and not marked` : null,
    ].filter(Boolean);
    if (parts.length) out.push(`${parts.join(', ')}.`);
  }
  if (line.clockDays.length) out.push(`The computer's own clock said ${line.clockDays.map(dayWords).join(', ')}.`);
  if (line.withdrawn) out.push('This lesson version has been withdrawn since.');
  if (line.readings) out.push(`${titlesOf(line.readings.titles)} Written by the parent. ${written(line.readings, zone)}`);
  return out;
}

function sittingWords(line) {
  const done = line.summary ?? `${line.stageLabel}: ${count(line.items, line.stage === 'learn' ? 'screen' : 'question')}`;
  return [`${done}.`, `About ${count(line.minutes, 'minute')}.`];
}

function entryWords(line, zone) {
  return [
    `${KIND[line.kind] ?? line.kind}.`, line.minutes ? `${count(line.minutes, 'minute')}.` : null,
    line.readings.length ? titlesOf(line.readings) : null, line.note ? `Note: ${line.note}` : null, written(line, zone),
  ].filter(Boolean);
}

/** What a line says under its title, one sentence or note after the other. */
export function lineWords(line, zone) {
  if (line.kind === 'worksheet') return worksheetWords(line, zone);
  return line.source === 'parent' ? entryWords(line, zone) : sittingWords(line);
}
export const sourceWords = (line) => (line.source === 'parent' ? 'Written by the parent' : 'Recorded by the application');

/** What is said of one answer in a sample; nothing when results are not shown. */
export function markWords(t) {
  if (t.marked === 'no') return 'not marked';
  if (t.marked === 'number') return `the number was marked ${t.right ? 'right' : 'not right'}; the explanation was not marked`;
  return t.marked === 'yes' ? (t.right ? 'right' : 'not right') : null;
}

export const WORKSHEET_DAY = 'The day of a worksheet is the day its answer reached the server. An answer can wait on a computer without a connection, so the work may have been done before.';
export const READING_GAP = 'The application does not record which readings inside a lesson were used. The titles here were added by the parent.';
export const SAMPLE_READING = 'A question may be about a reading in the lesson. The reading is not printed here.';
