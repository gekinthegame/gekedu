// The rules that hold the parts of a lesson to each other (docs/LESSON_FORMAT_SPEC.md sections 5
// to 9): standards that exist, pools and draws, which host may show which type, and the key.
// These run only on a lesson whose shape is sound. Each rule is one entry of MEANING_RULES.
import { ITEM_DATA, LIMITS } from '../../harness/protocol.mjs';
import { checkBundle } from '../check-bundle.mjs';
import { TYPES } from './marking.mjs';
import { sittingsOf, reachOf, reachable, asked } from './draws.mjs';
import { QUESTION_SECTIONS } from './rules-shape.mjs';
import { canon } from './shapes.mjs';

/** The fewest questions each check may ask (docs/LESSON_FORMAT.md section 3.7). */
export const CHECK_MINIMUM = Object.freeze({ mastery: 8, review: 4 });
const title = (sitting) => `${sitting.kind} ${sitting.name}`;
const worksheetList = (lesson) => QUESTION_SECTIONS.flatMap((s) => (lesson.worksheet[s] ?? []).map((identity) => [s, identity]));

function standardKnown({ lesson, standards }, bad) {
  const standard = standards.get(lesson.standard);
  if (!standard) bad(`lesson.json: the standard ${lesson.standard} is not in the standards list`);
  else if (standard.kind === 'habit') bad(`lesson.json: ${lesson.standard} is a thinking habit, which is never the assessed standard`);
  else if (standard.subject !== lesson.subject) bad(`lesson.json: the standard ${lesson.standard} belongs to ${standard.subject}, not ${lesson.subject}`);
}

function prerequisitesKnown({ lesson, standards }, bad) {
  for (const key of lesson.prerequisites) {
    if (!standards.has(key)) bad(`lesson.json: the prerequisite ${key} is not in the standards list`);
    else if (key === lesson.standard) bad('lesson.json: a lesson cannot be its own prerequisite');
  }
}

function habitsKnown({ lesson, standards }, bad) {
  for (const key of lesson.habits ?? []) {
    if (standards.get(key)?.kind !== 'habit') bad(`lesson.json: ${key} is not a thinking habit in the standards list`);
  }
}

function duplicateQuestions({ items }, bad) {
  const seen = new Map();
  for (const item of items.values()) {
    const same = canon([item.type, item.prompt, item.data, item.figure ?? null]);
    if (seen.has(same)) bad(`${item.identity} and ${seen.get(same)} come out as the same question`);
    else seen.set(same, item.identity);
  }
}

function poolMembers({ lesson, items }, bad) {
  for (const [name, members] of Object.entries(lesson.pools)) {
    for (const identity of members) if (!items.has(identity)) bad(`pool ${name}: ${identity} is not a question of this lesson`);
  }
}

function worksheetQuestions({ lesson, items }, bad) {
  const seen = new Set();
  for (const [section, identity] of worksheetList(lesson)) {
    if (!items.has(identity)) bad(`worksheet section "${section}": ${identity} is not a question of this lesson`);
    if (seen.has(identity)) bad(`worksheet: ${identity} is used more than once`);
    seen.add(identity);
  }
}

function drawReferences({ lesson, items }, bad) {
  for (const sitting of sittingsOf(lesson)) {
    for (const [n, draw] of sitting.draws.entries()) {
      if ('pool' in draw && !Object.hasOwn(lesson.pools, draw.pool)) bad(`${title(sitting)} draw ${n + 1}: there is no pool named ${draw.pool}`);
      for (const identity of draw.named ?? []) if (!items.has(identity)) bad(`${title(sitting)} draw ${n + 1}: ${identity} is not a question of this lesson`);
    }
  }
}

function stageGame({ lesson }, bad) {
  if (lesson.game === null) { if (lesson.stages.length > 0) bad('lesson.json: a lesson with no game has no game stages'); return; }
  if (lesson.stages.length === 0) bad('lesson.json: a lesson that pins a game needs at least one game stage');
  for (const stage of lesson.stages) {
    for (const [n, segment] of stage.segments.entries()) {
      if (!lesson.game.roles.includes(segment.role)) bad(`stage ${stage.name} segment ${n + 1}: the role "${segment.role}" is not on the game's list (${lesson.game.roles.join(', ')})`);
    }
  }
}

/** No repeats in one sitting, kept checkable by counting: an identity is reachable from one place only. */
function drawOverlap({ lesson }, bad) {
  for (const sitting of sittingsOf(lesson)) {
    const from = new Map();
    for (const [identity, place] of reachOf(lesson, sitting)) {
      if (from.has(identity)) bad(`${title(sitting)}: ${identity} can be reached twice (${from.get(identity)} and ${place}), so it could be asked twice`);
      else from.set(identity, place);
    }
  }
}

function drawCapacity({ lesson }, bad) {
  for (const sitting of sittingsOf(lesson)) {
    const wanted = new Map();
    for (const draw of sitting.draws) if ('pool' in draw) wanted.set(draw.pool, (wanted.get(draw.pool) ?? 0) + draw.count);
    for (const [pool, count] of wanted) {
      const holds = lesson.pools[pool]?.length;
      if (holds !== undefined && count > holds) bad(`${title(sitting)}: asks for ${count} from pool ${pool}, which holds ${holds}`);
    }
  }
}

function checkSize({ lesson }, bad) {
  for (const sitting of sittingsOf(lesson).filter((s) => s.kind === 'check')) {
    if (asked(sitting) < CHECK_MINIMUM[sitting.name]) bad(`check ${sitting.name}: asks ${asked(sitting)} questions; it needs at least ${CHECK_MINIMUM[sitting.name]}`);
  }
}

/** Checks do not reuse taught questions. */
function checkSeparate({ lesson }, bad) {
  const all = sittingsOf(lesson);
  const taught = new Map(worksheetList(lesson).map(([, identity]) => [identity, 'the worksheet']));
  for (const stage of all.filter((s) => s.kind === 'stage')) for (const identity of reachable(lesson, stage)) taught.set(identity, `stage ${stage.name}`);
  for (const check of all.filter((s) => s.kind === 'check')) {
    for (const identity of reachable(lesson, check)) if (taught.has(identity)) bad(`check ${check.name}: ${identity} is also used by ${taught.get(identity)}`);
  }
}

const eachReached = (ctx, kind, look) => {
  for (const sitting of sittingsOf(ctx.lesson).filter((s) => s.kind === kind)) {
    for (const identity of reachable(ctx.lesson, sitting)) if (ctx.items.has(identity)) look(sitting, ctx.items.get(identity));
  }
};

function checkNoHint(ctx, bad) {
  eachReached(ctx, 'check', (sitting, item) => { if ('hint' in item) bad(`check ${sitting.name}: ${item.identity} has a hint, and a check gives none`); });
}

function hostCheck(ctx, bad) {
  eachReached(ctx, 'check', (sitting, item) => {
    if (!TYPES[item.type].hosts.includes('check')) bad(`check ${sitting.name}: ${item.identity} is a ${item.type}, which a check cannot hold`);
  });
}

/** Only what a game stage can reach, by name or through a pool, must be something the pinned game can show. */
function hostGame(ctx, bad) {
  if (ctx.lesson.game === null) return;
  eachReached(ctx, 'stage', (sitting, item) => {
    const where = `stage ${sitting.name}: ${item.identity}`;
    if (!ctx.lesson.game.itemTypes.includes(item.type)) { bad(`${where} is a ${item.type}, which the pinned game does not list`); return; }
    const shape = Object.hasOwn(ITEM_DATA, item.type) ? ITEM_DATA[item.type](item.data) : { ok: false, why: 'a type the game contract accepts' };
    if (!shape.ok) bad(`${where} cannot be sent to a game: its data needs ${shape.why}`);
    if ('figure' in item) bad(`${where} has a figure, which a game cannot be sent`);
    if (item.prompt.length > LIMITS.promptChars) bad(`${where} has a prompt too long for a game`);
  });
}

/**
 * After the last miss a game is told the answer in one message of at most LIMITS.textChars, which is refused
 * when the lesson comes in and never cut when it is sent (LESSON_FORMAT_L5.md 5.3). A build is sent as a sum
 * ("200 + 140 + 2 = 342"): its data allows no more than 30 of a piece, so a sum always fits; a test holds that.
 */
function gameAnswer(ctx, bad) {
  if (ctx.lesson.game === null) return;
  eachReached(ctx, 'stage', (sitting, item) => {
    const [{ text }] = TYPES[item.type].answers(item, ctx.key.entries[item.identity]);
    if (text.length > LIMITS.textChars) bad(`stage ${sitting.name}: ${item.identity} has an answer of ${text.length} characters written out; a game can be told ${LIMITS.textChars}`);
  });
}

function keyComplete({ key, items }, bad) {
  for (const identity of items.keys()) if (!Object.hasOwn(key.entries, identity)) bad(`key.json: there is no entry for ${identity}`);
  for (const identity of Object.keys(key.entries)) if (!items.has(identity)) bad(`key.json: the entry ${identity} is not a question of this lesson`);
}

function keyRule({ key, items }, bad) {
  for (const item of items.values()) {
    if (Object.hasOwn(key.entries, item.identity)) TYPES[item.type].key(bad, `key.json entry ${item.identity}`, item, key.entries[item.identity]);
  }
}

/** Only when the bundle's folder is given: the pin and the copied lists are held to the real manifest. */
function gameBundle({ lesson, options }, bad) {
  if (!options.bundle || lesson.game === null) return;
  const { problems, manifest, manifestSha256 } = checkBundle(options.bundle);
  if (problems.length > 0 || !manifest) { bad(`the game bundle folder is not a valid bundle: ${problems[0] ?? 'no manifest'}`); return; }
  const g = lesson.game;
  if (manifest.kind !== 'game' || manifest.id !== g.bundleId || manifest.version !== g.version || manifestSha256 !== g.manifestSha256) bad('lesson.json game: the pin does not match the bundle folder\'s id, version and manifest hash');
  if (JSON.stringify(manifest.itemTypes) !== JSON.stringify(g.itemTypes) || JSON.stringify(manifest.roles) !== JSON.stringify(g.roles)) bad('lesson.json game: itemTypes and roles are not the lists in the bundle\'s manifest');
}

/** One entry on one line: the removal check takes a line out and expects a test to fail. */
export const MEANING_RULES = [
  ['standard-known', standardKnown],
  ['prerequisites-known', prerequisitesKnown],
  ['habits-known', habitsKnown],
  ['duplicate-questions', duplicateQuestions],
  ['pool-members', poolMembers],
  ['worksheet-questions', worksheetQuestions],
  ['draw-references', drawReferences],
  ['stage-game', stageGame],
  ['draw-overlap', drawOverlap],
  ['draw-capacity', drawCapacity],
  ['check-size', checkSize],
  ['check-separate', checkSeparate],
  ['check-no-hint', checkNoHint],
  ['host-check', hostCheck],
  ['host-game', hostGame],
  ['key-complete', keyComplete],
  ['key-rule', keyRule],
  ['game-bundle', gameBundle],
];

/** These read the key's answers, so they run only when every rule above found nothing. */
export const ANSWER_RULES = [
  ['game-answer', gameAnswer],
];
