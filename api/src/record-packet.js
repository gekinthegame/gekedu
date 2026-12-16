// The packet a parent prints (docs/LEARNING_RECORD.md sections 3.4 and 4): the log of the days and
// subjects chosen, and samples of the child's work on the worksheets chosen.
//
// A lesson's key is never read here, so there is nothing of it to leave out: a sample is made from
// what a child is sent of the lesson and from the stored answers. Hints and the teaching part are
// not in it either. Nothing is written.
import { HttpError } from './http.js';
import { sha256Hex } from './util.js';
import { sheetOf } from './child-lessons.js';
import { spanOf, dayOf, roughly } from './record-days.js';
import { SUBJECT } from './record-entries.js';
import { readLog, without } from './record-log.js';

const MOST_SAMPLES = 50;
export const MOST_SAMPLE_TRIES = 2000;
const bool = (value) => { if (typeof value !== 'boolean') throw new HttpError(400, 'invalid_request'); return value; };

/** What a request asks for, checked for shape only. */
function choiceOf(body) {
  const { subjects, samples } = body;
  const span = spanOf(body.from, body.to);
  const named = (s) => s !== null && typeof s === 'object' && typeof s.lessonId === 'string' && s.lessonId.length <= 80 && Number.isSafeInteger(s.version) && s.version >= 1;
  if (!Array.isArray(subjects) || subjects.length > 40 || !subjects.every((s) => typeof s === 'string' && SUBJECT.test(s))) throw new HttpError(400, 'invalid_request');
  if (!Array.isArray(samples) || !samples.every(named) || new Set(samples.map((s) => `${s.lessonId} ${s.version}`)).size !== samples.length) throw new HttpError(400, 'invalid_request');
  if (samples.length > MOST_SAMPLES) throw new HttpError(409, 'sample_too_long');
  return { span, subjects: new Set(subjects), samples, results: bool(body.results), notes: bool(body.notes) };
}

/** A line as it is printed: results and notes only when the parent chose them. */
function lineFor(line, { results, notes }) {
  return without(line, ['at', 'sha256', ...(results ? [] : ['marked', 'right', 'retries', 'kept', 'summary']), ...(notes ? [] : ['note'])]);
}

const sampleTries = (c, { lessonId, version }, span) => c.q.stmt(
  `SELECT question_id, try_number, answer, result, detail, received_at FROM worksheet_try
     WHERE child_id = @child AND lesson_id = ? AND version = ? AND received_at BETWEEN ? AND ? ORDER BY question_id, try_number LIMIT ?`,
  lessonId, version, ...roughly(span), MOST_SAMPLE_TRIES + 1);

/** How far an answer was marked: a number beside an explanation is marked, the explanation is not. */
const markedOf = (type, result) => (result === 'kept' ? 'no' : type === 'value-and-written' ? 'number' : 'yes');

function tryFor(question, t, day, results) {
  const out = { tryNumber: t.try_number, day, answer: JSON.parse(t.answer) };
  if (!results) return out;
  return { ...out, marked: markedOf(question.type, t.result), ...(t.result === 'kept' ? {} : { right: t.result === 'right' }), ...(t.detail ? JSON.parse(t.detail) : {}) };
}

/** One worksheet with the questions touched in these days and the answers given then. */
async function sampleOf(c, lines, rows, { results }) {
  const { lessonId, version, sha256 } = lines[0];
  const days = new Set(lines.map((l) => l.day));
  const sheet = await sheetOf(c, { lesson_id: lessonId, version, sha256 });
  const questions = [];
  for (const [section, list] of Object.entries(sheet.worksheet)) {
    list.forEach((q, i) => {
      const given = rows.filter((t) => t.question_id === q.id && days.has(dayOf(c.config.schoolTz, t.received_at)));
      if (given.length === 0) return;
      questions.push({
        id: q.id, section, number: i + 1, type: q.type, prompt: q.prompt, data: q.data, ...(q.figure ? { figure: q.figure } : {}),
        earlierTries: given[0].try_number > 1,   // an earlier answer is not in these days; it is said, not shown
        tries: given.map((t) => tryFor(q, t, dayOf(c.config.schoolTz, t.received_at), results)),
      });
    });
  }
  return { lessonId, version, title: sheet.title, subject: lines[0].subject, withdrawn: lines[0].withdrawn, readings: [...new Set(lines.flatMap((l) => l.readings?.titles ?? []))], questions };
}

/** Body: { from, to, subjects, samples: [{ lessonId, version }], results, notes }. */
export async function packet(c) {
  const choice = choiceOf(c.body);
  const { lines, more } = await readLog(c, choice.span, choice.samples.map((s) => sampleTries(c, s, choice.span)));
  const chosen = lines.filter((l) => choice.subjects.has(l.subject));
  let count = 0;
  const samples = [];
  for (const [i, wanted] of choice.samples.entries()) {
    const own = chosen.filter((l) => l.kind === 'worksheet' && l.lessonId === wanted.lessonId && l.version === wanted.version);
    // One that is not this child's, or not of these days and subjects, refuses the whole packet.
    if (own.length === 0) throw new HttpError(409, 'sample_not_in_record');
    const sample = await sampleOf(c, own, more[i], choice);
    count += sample.questions.reduce((sum, q) => sum + q.tries.length, 0);
    if (count > MOST_SAMPLE_TRIES || more[i].length > MOST_SAMPLE_TRIES) throw new HttpError(409, 'sample_too_long');
    samples.push(sample);
  }
  const { display_name: childName } = await c.q.first('SELECT display_name FROM child WHERE id = @child AND family_id = @family');
  const content = {
    childName, zone: c.config.schoolTz, ...choice.span, results: choice.results, notes: choice.notes,
    subjects: [...choice.subjects].sort(), leftOut: [...new Set(lines.map((l) => l.subject))].filter((s) => !choice.subjects.has(s)).sort(),
    lines: chosen.map((l) => lineFor(l, choice)), samples,
  };
  // The same content has the same mark. The page compares it just before it prints.
  return { ...content, madeOn: dayOf(c.config.schoolTz, c.now), mark: await sha256Hex(JSON.stringify(content)) };
}
