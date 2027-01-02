// The shape rules of the lesson format (docs/LESSON_FORMAT_SPEC.md sections 2 to 7): what
// lesson.json and key.json must hold, field by field. Each rule is one entry of SHAPE_RULES. A rule
// here looks only at shape; whether the parts agree with each other is in rules-meaning.mjs.
import { TYPES, TYPE_NAMES } from './marking.mjs';
import { figureDataProblems, figureDescriptionProblems } from './figures.mjs';
import { fillData, placeholdersIn } from './draws.mjs';
import { fields, isObject, isText, isList, whole, distinct, textsIn, ID, ROW_ID, HEX64, STANDARD_KEY } from './shapes.mjs';

export const TEST_EXEMPTION = 'lesson-format-test';
export const MAX_PROMPT = 600;
export const TEACHING_SECTIONS = Object.freeze(['goal', 'teach', 'worked']);
export const QUESTION_SECTIONS = Object.freeze(['guided', 'independent', 'apply', 'extension']);
export const CHECK_NAMES = Object.freeze(['mastery', 'review']);
const LESSON_ID = /^grade-(k|[1-5])\/([a-z][a-z-]{1,30})\/[a-z0-9][a-z0-9-]{0,30}$/;
const SKILL_ID = /^[a-z0-9][a-z0-9._-]{2,60}$/;
const PAGE = /^print\/[a-z0-9][a-z0-9._-]{0,60}\.html$/;
const LESSON_FIELDS = ['format', 'lessonId', 'version', 'grade', 'subject', 'map', 'position', 'title', 'skillId', 'standard', 'prerequisites', 'game', 'teaching', 'questions', 'families', 'pools', 'worksheet', 'stages', 'checks', 'print'];
const BLOCK_FIELDS = { text: ['text'], step: ['text'], list: ['items'], vocabulary: ['term', 'meaning'] };
const idList = (v, min, max) => isList(v, min, max) && v.every((x) => typeof x === 'string' && x.length > 0 && x.length <= 90) && distinct(v);
const idOk = (v) => typeof v === 'string' && ID.test(v);

function lessonFields({ lesson }, bad) {
  if (lesson.format === 2 && 'stories' in lesson) {
    fields(bad, 'lesson.json', lesson, [...LESSON_FIELDS, 'theme', 'stories'], ['habits', 'cartoon', 'accuracyReview', 'interactivePropsRequired', 'scenePictures']);
    if ('cartoon' in lesson && lesson.cartoon !== null) bad('lesson.json: cartoon must be empty until Phase 3');
    if ('interactivePropsRequired' in lesson && typeof lesson.interactivePropsRequired !== 'boolean') bad('lesson.json: interactivePropsRequired must be true or false');
  } else {
    fields(bad, 'lesson.json', lesson, LESSON_FIELDS, ['habits', 'theme', 'themeExempt', 'video']);
    if (lesson.format !== 1) bad('lesson.json: format must be 1 or 2 with stories');
  }
  const id = typeof lesson.lessonId === 'string' ? LESSON_ID.exec(lesson.lessonId) : null;
  if (!whole(lesson.grade, 0, 5)) bad('lesson.json: grade must be 0 (kindergarten) to 5');
  if (!isText(lesson.subject, 30)) bad('lesson.json: subject is missing');
  if (!id) bad('lesson.json: lessonId must look like grade-2/math/m1-l04');
  else if (id[1] !== (lesson.grade === 0 ? 'k' : String(lesson.grade)) || id[2] !== lesson.subject) bad('lesson.json: lessonId must begin with the lesson\'s own grade and subject');
  if (!whole(lesson.version, 1, 999_999)) bad('lesson.json: version must be a whole number, 1 or more');
  if (!whole(lesson.map, 1, 20)) bad('lesson.json: map must be a whole number from 1 to 20');
  if (!whole(lesson.position, 1, 99)) bad('lesson.json: position must be a whole number from 1 to 99');
  if (!isText(lesson.title, 120)) bad('lesson.json: title is missing');
  if (typeof lesson.skillId !== 'string' || !SKILL_ID.test(lesson.skillId)) bad('lesson.json: skillId is missing');
}

function standardOne({ lesson }, bad) {
  if (Array.isArray(lesson.standard)) bad('lesson.json: a lesson declares exactly one standard; this one lists several');
  else if (typeof lesson.standard !== 'string' || !STANDARD_KEY.test(lesson.standard)) bad('lesson.json: standard must be one standard, written like math/MA.2.NSO.1.4');
}

function standardLists({ lesson }, bad) {
  for (const name of ['prerequisites', 'habits']) {
    if (name === 'habits' && !(name in lesson)) continue;
    const fine = isList(lesson[name], 0, 10) && lesson[name].every((v) => typeof v === 'string' && STANDARD_KEY.test(v)) && distinct(lesson[name]);
    if (!fine) bad(`lesson.json: ${name} must list at most 10 different standards`);
  }
}

function themePin({ lesson }, bad) {
  const hasTheme = 'theme' in lesson;
  if (hasTheme === 'themeExempt' in lesson) { bad(`lesson.json: a lesson needs either a pinned theme or themeExempt: "${TEST_EXEMPTION}", not both and not neither`); return; }
  if (!hasTheme) { if (lesson.themeExempt !== TEST_EXEMPTION) bad(`lesson.json: themeExempt must be "${TEST_EXEMPTION}"`); return; }
  const t = lesson.theme;
  const fine = isObject(t) && Object.keys(t).sort().join() === 'manifestSha256,themeId,version' && idOk(t.themeId) && whole(t.version, 1, 100_000) && typeof t.manifestSha256 === 'string' && HEX64.test(t.manifestSha256);
  if (!fine) bad('lesson.json: theme must pin an exact themeId, whole-number version and manifestSha256 ("latest" is not allowed)');
}

function gamePin({ lesson }, bad) {
  const g = lesson.game;
  if (g === null) return;
  if (!fields(bad, 'lesson.json game', g, ['bundleId', 'version', 'manifestSha256', 'itemTypes', 'roles'])) return;
  const pinned = idOk(g.bundleId) && whole(g.version, 1, 999_999) && typeof g.manifestSha256 === 'string' && HEX64.test(g.manifestSha256);
  if (!pinned) bad('lesson.json game: the game must pin an exact bundleId, whole-number version and manifestSha256 ("latest" is not allowed)');
  if (!isList(g.itemTypes, 1, 20) || !g.itemTypes.every((t) => typeof t === 'string') || !distinct(g.itemTypes)) bad('lesson.json game: itemTypes must copy the list in the bundle\'s manifest');
  if (!isList(g.roles, 0, 12) || !g.roles.every(idOk) || !distinct(g.roles)) bad('lesson.json game: roles must copy the list in the bundle\'s manifest');
}

function videoEmpty({ lesson }, bad) {
  if ('video' in lesson && lesson.video !== null) bad('lesson.json: video must be empty in this version of the format');
}

const blocksOf = (lesson) => (isObject(lesson.teaching) ? TEACHING_SECTIONS.flatMap((s) => (Array.isArray(lesson.teaching[s]) ? lesson.teaching[s] : [])) : []);
function teachingBlocks({ lesson }, bad) {
  if (!fields(bad, 'lesson.json teaching', lesson.teaching, TEACHING_SECTIONS)) return;
  for (const section of TEACHING_SECTIONS) {
    const list = lesson.teaching[section];
    if (lesson.format === 2 && section === 'worked' && isList(list, 0, 0)) continue;
    if (!isList(list, 1, 40)) { bad(`teaching section "${section}": must list 1 to 40 teaching blocks`); continue; }
    for (const [i, block] of list.entries()) {
      const where = `teaching block ${isObject(block) && idOk(block.id) ? block.id : `${i + 1} of "${section}"`}`;
      const own = lesson.format === 2 && block?.kind === 'passage' ? ['text']
        : typeof block?.kind === 'string' && Object.hasOwn(BLOCK_FIELDS, block.kind) && BLOCK_FIELDS[block.kind];
      if (!own) { bad(`${where}: kind must be text, list, step or vocabulary${lesson.format === 2 ? ' or passage' : ''}`); continue; }
      fields(bad, where, block, ['id', 'kind', ...own], lesson.format === 2 ? ['figure', 'covers', 'examples', 'pictures'] : ['figure']);
      if (!idOk(block.id)) bad(`${where}: id must be lower-case letters, digits and dashes`);
      for (const name of own.filter((n) => n !== 'items')) if (!isText(block[name], 800)) bad(`${where}: ${name} is missing`);
      if (block.kind === 'list' && !(isList(block.items, 1, 12) && block.items.every((t) => isText(t, 400)))) bad(`${where}: items must list 1 to 12 texts`);
      if ('figure' in block && !isObject(block.figure)) bad(`${where}: figure must be an object`);
    }
  }
  if (!distinct(blocksOf(lesson).map((b) => b?.id))) bad('lesson.json teaching: two teaching blocks share an id');
}

/** The fields every question and family share, and the data of its type. Nothing else is a field, so no answer can sit here. */
function typedProblems(bad, where, item, own, dataOf) {
  if (!fields(bad, where, item, ['id', 'type', 'prompt', 'data', ...own.required], ['hint', ...own.optional])) return false;
  if (!idOk(item.id)) bad(`${where}: id must be lower-case letters, digits and dashes`);
  if (!isText(item.prompt, MAX_PROMPT)) bad(`${where}: prompt is missing or longer than ${MAX_PROMPT} characters`);
  if ('hint' in item && !isText(item.hint, 300)) bad(`${where}: hint must be text`);
  if (!TYPE_NAMES.includes(item.type)) { bad(`${where}: "${item.type}" is not a registered item type (${TYPE_NAMES.join(', ')})`); return false; }
  if ('data' in item) for (const data of dataOf(item)) TYPES[item.type].data(bad, where, data);
  return true;
}

function questionFields({ lesson }, bad) {
  if (!isList(lesson.questions, 0, 300)) { bad('lesson.json: questions must be a list of at most 300 questions'); return; }
  for (const [i, q] of lesson.questions.entries()) {
    const where = `question ${isObject(q) && idOk(q.id) ? q.id : i + 1}`;
    const ok = typedProblems(bad, where, q, { required: [], optional: lesson.format === 2 ? ['figure', 'passageId', 'optionPictures'] : ['figure'] }, (item) => [item.data]);
    if (ok && 'figure' in q && !isObject(q.figure)) bad(`${where}: figure must be an object`);
  }
}

function rowProblems(bad, where, family) {
  if (!isList(family.rows, 2, 200)) { bad(`${where}: rows must list 2 to 200 rows`); return false; }
  const wanted = placeholdersIn([family.prompt, family.hint ?? '', ...textsIn(family.data)].filter((t) => typeof t === 'string')).sort().join();
  if (wanted === '') bad(`${where}: the pattern has no {placeholder}, so every row would be the same question`);
  let sound = wanted !== '';
  for (const [i, row] of family.rows.entries()) {
    const at = `${where} row ${isObject(row) && typeof row.id === 'string' ? row.id : i + 1}`;
    const fine = isObject(row) && Object.keys(row).sort().join() === 'id,values' && typeof row.id === 'string' && ROW_ID.test(row.id) && isObject(row.values);
    if (!fine) { bad(`${at}: a row is { "id", "values" }`); sound = false; continue; }
    const values = Object.values(row.values).every((v) => isText(v, 60) || whole(v, 0, 999_999));
    if (!values || Object.keys(row.values).sort().join() !== wanted) { bad(`${at}: values must give exactly the pattern's placeholders (${wanted}), each a short text or a whole number`); sound = false; }
  }
  if (!distinct(family.rows.map((r) => r?.id))) { bad(`${where}: two rows share an id`); sound = false; }
  return sound;
}

function familyFields({ lesson }, bad) {
  if (!isList(lesson.families, 0, 40)) { bad('lesson.json: families must be a list of at most 40 families'); return; }
  for (const [i, family] of lesson.families.entries()) {
    const where = `family ${isObject(family) && idOk(family.id) ? family.id : i + 1}`;
    const shape = [];
    const shaped = typedProblems((m) => shape.push(m), where, family, { required: ['rows'], optional: lesson.format === 2 ? ['passageId'] : [] }, () => []);
    shape.forEach(bad);
    if (!shaped || shape.length > 0 || !rowProblems(bad, where, family)) continue;
    for (const row of family.rows) {
      const filled = fillData(family.data, row.values);
      TYPES[family.type].data(bad, `${where} row ${row.id}`, filled);
    }
  }
}

function idsUnique({ lesson }, bad) {
  const ids = [...(Array.isArray(lesson.questions) ? lesson.questions : []), ...(Array.isArray(lesson.families) ? lesson.families : [])].map((x) => x?.id);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) bad(`lesson.json: the id "${id}" is used by more than one question or family`);
    seen.add(id);
  }
}

const figuresOf = (lesson) => [
  ...blocksOf(lesson).filter((b) => isObject(b) && isObject(b.figure)).map((b) => [`teaching block ${b.id} figure`, b.figure]),
  ...(Array.isArray(lesson.questions) ? lesson.questions : []).filter((q) => isObject(q) && isObject(q.figure)).map((q) => [`question ${q.id} figure`, q.figure]),
];
function figureData({ lesson }, bad) { for (const [where, figure] of figuresOf(lesson)) figureDataProblems(bad, where, figure); }
function figureDescription({ lesson }, bad) { for (const [where, figure] of figuresOf(lesson)) figureDescriptionProblems(bad, where, figure); }

function poolFields({ lesson }, bad) {
  if (!isObject(lesson.pools) || Object.keys(lesson.pools).length > 40) { bad('lesson.json: pools must be an object of at most 40 named pools'); return; }
  for (const [name, members] of Object.entries(lesson.pools)) {
    if (!ID.test(name)) bad(`pool ${name}: a pool's name must be lower-case letters, digits and dashes`);
    if (!idList(members, 1, 300)) bad(`pool ${name}: must list 1 to 300 different questions`);
  }
}

function worksheetFields({ lesson }, bad) {
  if (!fields(bad, 'lesson.json worksheet', lesson.worksheet, QUESTION_SECTIONS.slice(0, 3), ['extension'])) return;
  for (const section of QUESTION_SECTIONS) {
    if (section === 'extension' && !('extension' in lesson.worksheet)) continue;
    if (!idList(lesson.worksheet[section], 1, 40)) bad(`worksheet section "${section}": must list 1 to 40 different questions`);
  }
}

function drawProblem(draw) {
  const names = isObject(draw) ? Object.keys(draw).sort().join() : '';
  if (names === 'named') return idList(draw.named, 1, 40) ? null : 'a named draw lists 1 to 40 different questions';
  if (names === 'count,pool') return typeof draw.pool === 'string' && whole(draw.count, 1, 300) ? null : 'a pool draw is { "pool": name, "count": 1 or more }';
  return 'a draw is { "named": [...] } or { "pool": name, "count": n }';
}

function stageFields({ lesson }, bad) {
  if (!isList(lesson.stages, 0, 20)) { bad('lesson.json: stages must be a list of at most 20 game stages'); return; }
  for (const [i, stage] of lesson.stages.entries()) {
    const where = `stage ${isObject(stage) && idOk(stage.name) ? stage.name : i + 1}`;
    if (!fields(bad, where, stage, ['name', 'segments'], ['scene'])) continue;
    if (!idOk(stage.name)) bad(`${where}: name must be lower-case letters, digits and dashes`);
    if ('scene' in stage && !idOk(stage.scene)) bad(`${where}: scene must be one short tag`);
    if (!isList(stage.segments, 1, 12)) { bad(`${where}: segments must list 1 to 12 segments`); continue; }
    for (const [n, segment] of stage.segments.entries()) {
      const at = `${where} segment ${n + 1}`;
      if (!fields(bad, at, segment, ['role', 'draw'])) continue;
      if (!idOk(segment.role)) bad(`${at}: role must be a short name`);
      const why = drawProblem(segment.draw);
      if (why) bad(`${at}: ${why}`);
    }
  }
  if (!distinct(lesson.stages.map((s) => s?.name))) bad('lesson.json: two stages share a name');
}

function checkFields({ lesson }, bad) {
  if (!fields(bad, 'lesson.json checks', lesson.checks, CHECK_NAMES)) return;
  for (const name of CHECK_NAMES) {
    const check = lesson.checks[name];
    if (!(name in lesson.checks) || !fields(bad, `check ${name}`, check, ['passPercent', 'draws'])) continue;
    if (!whole(check.passPercent, 1, 100)) bad(`check ${name}: passPercent must be a whole number from 1 to 100`);
    if (!isList(check.draws, 1, 12)) { bad(`check ${name}: draws must list 1 to 12 draws`); continue; }
    for (const [n, draw] of check.draws.entries()) {
      const why = drawProblem(draw);
      if (why) bad(`check ${name} draw ${n + 1}: ${why}`);
    }
  }
}

function printFields({ lesson }, bad) {
  if (!fields(bad, 'lesson.json print', lesson.print, ['student', 'guide'])) return;
  const pages = [...(Array.isArray(lesson.print.student) ? lesson.print.student : []), lesson.print.guide];
  const fine = isList(lesson.print.student, 1, 4) && pages.every((p) => typeof p === 'string' && PAGE.test(p)) && distinct(pages);
  if (!fine) bad('lesson.json print: student must list 1 to 4 pages and guide one more, each a different .html file in print/');
}

function keyFields({ lesson, key }, bad) {
  fields(bad, 'key.json', key, ['format', 'lessonId', 'version', 'entries']);
  if ((lesson.format !== 2 || 'stories' in lesson) && key.format !== lesson.format) bad('key.json: format must match lesson.json');
  if (key.lessonId !== lesson.lessonId || key.version !== lesson.version) bad('key.json: lessonId and version must be the same as the lesson\'s');
  if (!isObject(key.entries)) bad('key.json: entries must be an object with one entry for each question');
}

/** One entry on one line: the removal check takes a line out and expects a test to fail. */
export const SHAPE_RULES = [
  ['lesson-fields', lessonFields],
  ['standard-one', standardOne],
  ['standard-lists', standardLists],
  ['theme-pin', themePin],
  ['game-pin', gamePin],
  ['video-empty', videoEmpty],
  ['teaching-blocks', teachingBlocks],
  ['question-fields', questionFields],
  ['family-fields', familyFields],
  ['ids-unique', idsUnique],
  ['figure-data', figureData],
  ['figure-description', figureDescription],
  ['pool-fields', poolFields],
  ['worksheet-fields', worksheetFields],
  ['stage-fields', stageFields],
  ['check-fields', checkFields],
  ['print-fields', printFields],
  ['key-fields', keyFields],
];
