// What a child is sent of a lesson in the new format (docs/LESSON_FORMAT_L3.md section 2.2).
// Built from lesson.json alone: this file is never handed key.json, so no answer, explanation or
// parent's guide can come out of it. Only the questions the worksheet lists are sent; a question
// that only a check or a game stage uses stays unseen.
//
// Nothing of the lesson checker is loaded here: the application must start and serve without it
// (docs/LESSON_FORMAT.md check K12). So the two section lists and the filling of a family's row
// are written out again below; tests/unit/worksheet-view.test.mjs holds them to the checker's own.

const TEACHING_SECTIONS = ['goal', 'teach', 'worked'];
const QUESTION_SECTIONS = ['guided', 'independent', 'apply', 'extension'];

/** The text of a family's pattern with one row's values put in. */
const fill = (text, values) => text.replace(/\{([a-z][a-z0-9]*)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
function fillData(value, values) {
  if (typeof value === 'string') return fill(value, values);
  if (Array.isArray(value)) return value.map((v) => fillData(v, values));
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillData(v, values)]));
  return value;
}

/** One question by its identity: a written question's id, or family/row with the row filled in. */
function itemOf(lesson, identity) {
  const written = lesson.questions.find((q) => q.id === identity);
  if (written) return { identity, ...written };
  const [familyId, rowId] = identity.split('/');
  const family = lesson.families.find((f) => f.id === familyId);
  const row = family?.rows.find((r) => r.id === rowId);
  if (!row) throw new Error(`the worksheet lists ${identity}, which the lesson does not hold`);
  const item = { identity, type: family.type, prompt: fill(family.prompt, row.values), data: fillData(family.data, row.values) };
  // A family's link to a reading passage is every row's, as in the checker's own itemsOf.
  if ('passageId' in family) item.passageId = family.passageId;
  if ('hint' in family) item.hint = fill(family.hint, row.values);
  return item;
}

/** One teaching block as the page needs it: its kind, its words and its figure. */
function blockForChild(block) {
  const out = { id: block.id, kind: block.kind };
  for (const name of ['text', 'items', 'term', 'meaning', 'figure']) if (name in block) out[name] = block[name];
  return out;
}

/**
 * One question as the page needs it: no answer exists here to leave out. `passageId` names the
 * reading passage the question asks about, a block of the teaching that is sent above.
 */
function questionForChild(item) {
  const out = { id: item.identity, type: item.type, prompt: item.prompt, data: item.data };
  for (const name of ['hint', 'figure', 'passageId']) if (name in item) out[name] = item[name];
  return out;
}

/**
 * @param {object} lesson a checked lesson.json
 * @returns {{ title: string, teaching: object, worksheet: object }} the worksheet for a child:
 *   each teaching section's blocks and each worksheet section's questions, in the lesson's order
 */
export function worksheetForChild(lesson) {
  const teaching = Object.fromEntries(TEACHING_SECTIONS.map((section) => [section, lesson.teaching[section].map(blockForChild)]));
  const worksheet = {};
  for (const section of QUESTION_SECTIONS) if (section in lesson.worksheet) worksheet[section] = lesson.worksheet[section].map((identity) => questionForChild(itemOf(lesson, identity)));
  return { title: lesson.title, teaching, worksheet };
}
