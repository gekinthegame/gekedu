// The reading sheet (docs/LESSON_FORMAT.md F10): everything a child could meet in one lesson
// version, with its answer rule and where it is used, for a person to read. It lists; it does not
// judge. Whether the questions make sense and teach is decided by the people who read it.
import { words } from './story-text.mjs';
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
  for (const story of lesson.stories ?? []) for (const scene of story.scenes) {
    if (scene.action.kind === 'question') add(scene.action.questionId, `story ${story.id} / ${scene.id} (practice only)`);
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
  for (const story of lesson.stories ?? []) {
    const counts = story.scenes.map(s => words(s.narration.text));
    const combined = story.scenes.map((s, i) => counts[i] + (s.miss ? words(s.miss.narration.text) : 0));
    lines.push(`story ${story.id}: ${counts.reduce((a, b) => a + b, 0)}/250 main words. Per scene [${counts.join(', ')}], with hint [${combined.join(', ')}].`);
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

function storyLines({ lesson, items, key, audio }) {
  const lines = ['', 'STORIES · PARENT REVIEW ONLY', 'Practice stays on the question until right. Replay and direct test-out stay available.'];
  for (const story of lesson.stories) {
    lines.push('', `${story.title} [${story.id}]  Skill: ${story.skill}  Final idea: ${story.namedIdea}`);
    if (story.grownupTip) lines.push(`  Grown-up tip: ${story.grownupTip}`);
    for (const scene of story.scenes) {
      lines.push(`  ${scene.id} · ${scene.action.kind} ${scene.action.label ?? scene.action.questionId}`);
      for (const part of [scene, scene.miss].filter(Boolean)) {
        const n = part.narration;
        lines.push(`    ${n.clip} [${n.speaker}] ${n.text}`, `    Picture: ${JSON.stringify(part.art)}`);
        if (n.spoken) lines.push(`    Spoken: ${n.spoken}`);
      }
      if (scene.miss) {
        const q = items.get(scene.action.questionId);
        const m = scene.miss;
        lines.push(`    ${q.prompt}`, ...answerLines(q, key.entries[q.id]).map(l => '    ' + l),
          `    Miss 1: ${m.pictureAfterMiss}`, `    Miss 2: ${m.pictureThatStays} · ${m.labels?.join(', ') ?? 'retain existing labels'}`,
          `    Miss 3 and later: ${m.childCanMove}`);
      }
    }
    lines.push(story.calmLine ? `  Third miss only [${story.calmLine.clip}]: ${story.calmLine.text}` : '  Third miss unlocks pieces silently.');
  }
  for (const { manifest: m, sha256 } of audio.packs) {
    lines.push(`  ${m.storyId} · Kokoro ${m.kokoroVersion ?? 'pending'} · default ${m.defaultVoice} · manifest ${sha256}`);
    for (const v of m.voices) lines.push(`    ${v.displayName} (${v.voiceId}) · revision ${v.revision ?? 'pending'} · speed ${v.speed ?? 'pending'} · ${v.listenedBy ?? 'unheard'} ${v.listenedOn ?? ''}`);
  }
  return lines;
}

function questionLines(item, entry, uses) {
  const lines = [`${item.identity}   [${item.type}]${item.family ? `   row of family ${item.family}` : ''}`, `  prompt: ${item.prompt}`];
  if ('hint' in item) lines.push(`  hint: ${item.hint}`);
  if (Object.keys(item.data).length > 0) lines.push(`  data: ${JSON.stringify(item.data)}`);
  if (item.passageId) lines.push(`  Independent reading only: ${item.passageId}`);
  if (item.optionPictures) lines.push(`  Option pictures in order: ${item.optionPictures.join(', ')}`);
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
  if (lesson.format === 2) {
    for (const b of Object.values(lesson.teaching).flat()) {
      if (b.kind === 'passage') out.push(`  Silent passage: ${b.id}`);
      if (b.covers) out.push(`  ${b.id} covers ${b.covers.join(', ')}`);
      if (b.examples) out.push(`  ${b.id} examples: ${JSON.stringify(b.examples)}`);
    }
    out.push(...storyLines(read));
  }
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
