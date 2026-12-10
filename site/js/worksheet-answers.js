// A child's worksheet answers, as plain values (docs/LESSON_FORMAT_L3.md section 4). No page and no
// server is needed here, so tests can run it directly.
//   * a draft is what is typed for one question, as text, exactly as it sits in the boxes;
//   * an answer is what the server is sent to mark: numbers as numbers, nothing blank.
// The words a child is told follow the author's on-device preview. None of them says what the
// right answer is: the server never sends it.

const DIGITS = (max) => new RegExp(`^\\d{1,${max}}$`);
export const PIECES = ['hundreds', 'tens', 'ones'];
/** A written answer shorter than this is asked for a little more, as the author's preview does. */
export const SHORT_EXPLANATION = 15;
const FILL = 'Fill in every box first.';
const WHOLE = 'Use whole numbers only, like 40.';

/** The same value, whatever order an object's keys were typed in. */
export function sameValue(a, b) {
  const written = (v) => (Array.isArray(v) ? `[${v.map(written).join(',')}]` : v !== null && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${written(v[k])}`).join(',')}}` : JSON.stringify(v));
  return written(a) === written(b);
}

/** A question's draft with nothing typed. */
export function emptyDraft(q) {
  if (q.type === 'choose-one') return { option: null };
  if (q.type === 'choose-many') return { options: [] };
  if (q.type === 'multi-field') return { fields: Object.fromEntries(q.data.fields.map((f) => [f.id, ''])) };
  if (q.type === 'number-words') return { words: '' };
  if (q.type === 'written') return { text: '' };
  if (q.type === 'value-and-written') return { number: '', text: '' };
  if (q.type === 'build-number') return Object.fromEntries(q.data.pieces.map((piece) => [piece, '']));
  return { number: '' };
}

/** A saved draft laid over an empty one, so a draft from an older page or a damaged one cannot break the boxes. */
export function draftFrom(q, saved) {
  const draft = emptyDraft(q);
  if (saved === null || typeof saved !== 'object') return draft;
  for (const name of Object.keys(draft)) {
    if (name === 'fields') { for (const id of Object.keys(draft.fields)) if (typeof saved.fields?.[id] === 'string') draft.fields[id] = saved.fields[id]; }
    else if (name === 'options') draft.options = Array.isArray(saved.options) ? q.data.options.map((o) => o.id).filter((id) => saved.options.includes(id)) : [];
    else if (name === 'option') draft.option = q.data.options.some((o) => o.id === saved.option) ? saved.option : null;
    else if (typeof saved[name] === 'string') draft[name] = saved[name];
  }
  return draft;
}

/** The draft that shows an answer the server holds, for a page opened where nothing was typed. */
export function draftOfAnswer(q, answer) {
  const text = (v) => (v === undefined || v === null ? '' : String(v));
  if (q.type === 'multi-field') return draftFrom(q, { fields: Object.fromEntries(Object.entries(answer.fields ?? {}).map(([id, v]) => [id, text(v)])) });
  if (q.type === 'choose-one' || q.type === 'choose-many') return draftFrom(q, answer);
  return draftFrom(q, Object.fromEntries(Object.entries(answer).map(([name, v]) => [name, text(v)])));
}

/** A whole number typed in a box of `max` digits: { number } or { problem }. */
function numberIn(text, max) {
  const typed = String(text).trim();
  if (typed === '') return { problem: FILL };
  return DIGITS(max).test(typed) ? { number: Number(typed) } : { problem: WHOLE };
}
const words = (text) => (String(text).trim() === '' ? { problem: FILL } : { text: String(text) });

function fieldsAnswer(q, draft) {
  const fields = {};
  for (const f of q.data.fields) {
    const got = f.kind === 'number' ? numberIn(draft.fields[f.id], f.maxDigits) : words(draft.fields[f.id]);
    if (got.problem) return got;
    fields[f.id] = f.kind === 'number' ? got.number : got.text;
  }
  return { answer: { fields } };
}

function piecesAnswer(q, draft) {
  const answer = { hundreds: 0, tens: 0, ones: 0 };
  for (const piece of q.data.pieces) {
    const got = numberIn(draft[piece], 2);
    if (got.problem) return got;
    answer[piece] = got.number;
  }
  return { answer };
}

const READERS = {
  'choose-one': (q, d) => (d.option ? { answer: { option: d.option } } : { problem: 'Choose an answer first.' }),
  'choose-many': (q, d) => (d.options.length ? { answer: { options: [...d.options] } } : { problem: 'Choose an answer first.' }),
  'multi-field': fieldsAnswer,
  'build-number': piecesAnswer,
  'number-words': (q, d) => (d.words.trim() === '' ? { problem: 'Write the number in words first.' } : { answer: { words: d.words } }),
  written: (q, d) => (d.text.trim() === '' ? { problem: 'Write your answer first.' } : { answer: { text: d.text } }),
  'value-and-written': (q, d) => {
    const got = numberIn(d.number, q.data.maxDigits);
    if (got.problem) return got;
    return d.text.trim() === '' ? { problem: 'Now write a sentence that explains how you know.' } : { answer: { number: got.number, text: d.text } };
  },
  'number-entry': (q, d) => { const got = numberIn(d.number, q.data.maxDigits); return got.problem ? got : { answer: { number: got.number } }; },
};

/**
 * What a draft says, ready to be marked.
 * @returns {{ answer: object } | { problem: string }} the answer, or what the child must do first
 */
export const answerOf = (q, draft) => (Object.hasOwn(READERS, q.type) ? READERS[q.type](q, draft) : { problem: 'This question cannot be answered on the screen.' });

/** What the child is told after the server marked a try. `reply` is { result, wrongFields? }; `answer` is what was sent. */
export function feedbackFor(q, reply, answer) {
  if (reply.result === 'kept') return { good: true, text: 'Saved for your grown-up to read.' };
  if (q.type === 'value-and-written') {
    if (reply.result !== 'right') return { good: false, text: 'Not yet. Look at the number again. Your words are saved for your grown-up.' };
    return answer.text.trim().length < SHORT_EXPLANATION
      ? { good: true, text: 'The number is right. Now write a sentence that explains how you know.' }
      : { good: true, text: 'The number is right. Your explanation is saved for a grown-up to read.' };
  }
  if (reply.result === 'right') return { good: true, text: 'Correct.' };
  if (q.type === 'multi-field' && reply.wrongFields?.length) {
    const labels = q.data.fields.filter((f) => reply.wrongFields.includes(f.id)).map((f) => f.label);
    return { good: false, text: `Not yet. Look again at: ${labels.join('; ')}.` };
  }
  if (q.type === 'choose-many') return { good: false, text: 'Not yet. Check each choice again: some may be missing, and some may not belong.' };
  return { good: false, text: 'Not yet. Try again.' };
}
