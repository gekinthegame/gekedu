// Format 2 only. Run after the common shape checks, before grading or printing.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fields, isList, isObject, isText, ID, distinct } from './shapes.mjs';
import { childCopy, checkScript, checkSilence, protectedText, contains, saysOption, pictureNotes, spoken, words, phrase } from './story-text.mjs';
import { checkTeaching, separateQuestions } from './story-teaching.mjs';
import { checkPacks, signedOff, validDate } from './voice-packs.mjs';
import { MISS_OPTIONAL, checkDirectMissForbidden, checkMissPropsShape, checkPropsCopy } from './story-props.mjs';
import { scenePack, artView, without, checkSheetShapes, checkSheetCopy } from './story-sheets.mjs';

export const CALM = 'Take all the time you need. Now you can move things in the picture.';
// Approved Beeper caption and spoken pairs in playback order, including both hints.
// Only these precise words qualify for the silent third-miss exception.
const BEEPER_SCRIPT = 'b94c157af4e67046ac47f4408f4d0a8a91f714bf4234cef6b08cf67f83fa48d7';
const helpCues = ['pictureAfterMiss', 'pictureThatStays', 'childCanMove'];
const idOk = id => typeof id === 'string' && ID.test(id);
const rule = (fail, code) => message => fail(code, message);
const motions = new Set(['roll-in', 'roll-away', 'gentle-hop']); // Still form is the same static stack.

function themeOf({ lesson, options }, fail, note) {
  const { theme, accuracyReview: review } = lesson;
  let kit;
  try {
    const file = new URL(`../../assets/themes/${theme.themeId}/v${theme.version}/theme.json`, import.meta.url);
    const bytes = readFileSync(file);
    kit = JSON.parse(bytes);
    if (createHash('sha256').update(bytes).digest('hex') !== theme.manifestSha256 ||
        kit.themeId !== theme.themeId || kit.version !== theme.version) throw Error();
  } catch {
    fail('S12', 'cannot verify pinned theme manifest');
    return new Set();
  }
  if ('accuracyReview' in lesson) {
    if (fields(rule(fail, 'S20'), 'accuracyReview', review, ['reviewedBy', 'reviewedOn', 'manifestSha256']) &&
        (!signedOff(review.reviewedBy) ||
         !validDate(review.reviewedOn) || review.manifestSha256 !== theme.manifestSha256)) {
      fail('S20', 'accuracy review must identify the reviewer, date and this theme pin');
    }
  } else if (kit.requiresAccuracyReview) {
    if (options.release) fail('S20', 'this theme needs a recorded accuracy review before release');
    else note('S20 accuracy review pending for this theme.');
  }
  return new Set(Object.keys(kit.assets));
}

function artShape(art, where, assets, fail) {
  // The sheets of an art, its stage and its icons are rules V1 to V10 (story-sheets.mjs).
  if (!fields(rule(fail, 'S12'), where, artView(art), ['backdrop', 'layers'], ['description', 'motion'])) return;
  if (!isText(art.description, 1200) || art.description.trim().length < 20) fail('S11', `${where}: describe the picture in at least 20 characters`);
  if (!assets.has(art.backdrop) || !isList(art.layers, 0, 40) || !art.layers.every(key => assets.has(key))) {
    fail('S12', `${where}: unknown picture or layer in this theme`);
  }
  if ('motion' in art && !motions.has(art.motion)) fail('S12', `${where}: unregistered motion or missing still`);
}

function narrationShape(n, clip, fail) {
  if (!fields(rule(fail, 'S15'), clip, n, ['speaker', 'text', 'clip'], ['spoken'])) return;
  if (!['narrator', 'guide'].includes(n.speaker)) fail('S12', `${clip}: unregistered speaker`);
  if (n.clip !== clip || !isText(n.text, 1200) || ('spoken' in n && !isText(n.spoken, 1600))) {
    fail('S15', `${clip}: expected this clip id, caption and optional spoken form`);
  }
}

function storyShape(lesson, story, assets, fail) {
  // `marks` anywhere but on a miss is rule V7; it is named there, not here.
  if (!fields(rule(fail, 'S1'), 'story', without(story, ['marks']), ['id', 'title', 'skill', 'namedIdea', 'scenes', 'calmLine', 'grownupTip'])) return;
  if (!isText(story.grownupTip, 800)) fail('Q3', 'grownupTip must be plain text');
  if (!idOk(story.id) || !isText(story.title, 120) || !isText(story.skill, 400) ||
      !isText(story.namedIdea, 120) || !phrase(story.namedIdea) || !isList(story.scenes, 2, 8)) {
    fail('S1', 'each story needs an id, title, skill, named idea and 2 to 8 scenes');
    return;
  }
  const prefix = lesson.stories.length > 1 ? story.id + '.' : '';
  if (lesson.lessonId === 'grade-2/math/m2-l04' && ['two-step', 'beeper-gear-dispatch'].includes(story.id)) {
    const parts = story.scenes.flatMap(s => [s?.narration, s?.miss?.narration].filter(Boolean));
    const pairs = JSON.stringify(parts.map(n => [n.text, spoken(n)]));
    if (createHash('sha256').update(pairs).digest('hex') !== BEEPER_SCRIPT || story.calmLine !== null) {
      fail('Q3', 'Beeper needs the approved six clips without an extra calm line');
    }
  } else {
    if (story.calmLine?.text !== CALM || (story.calmLine?.spoken ?? CALM) !== CALM) fail('Q3', 'use the shared calm line once per story');
    narrationShape(story.calmLine, prefix + 'calm', fail);
  }
  let questions = 0;
  for (const [i, scene] of story.scenes.entries()) {
    const id = `scene-${i + 1}`;
    const clip = prefix + id;
    if (!fields(rule(fail, 'S4'), clip, without(scene, ['marks']), ['id', 'art', 'narration', 'action'], ['miss'])) continue;
    if (scene.id !== id) fail('S1', `expected ${id} in order`);
    artShape(scene.art, clip, assets, fail);
    narrationShape(scene.narration, clip, fail);
    const action = scene.action;
    const kind = action?.kind;
    if (!['tap', 'question', 'continue'].includes(kind) || (kind === 'continue') !== (i === story.scenes.length - 1)) {
      fail('S4', `${clip}: one action per scene and continue only at the end`);
      continue;
    }
    if (kind !== 'question') {
      fields(rule(fail, 'S4'), clip, action, ['kind', 'label']);
      if (!isText(action.label, 120) || 'miss' in scene) fail('S4', `${clip}: use a label and no miss for ${kind}`);
      if (kind === 'tap' && story.scenes[i - 1]?.action?.kind === 'tap') fail('S5', `${clip}: consecutive taps`);
      continue;
    }
    questions++;
    fields(rule(fail, 'S4'), clip, action, ['kind', 'questionId']);
    if (!idOk(action.questionId)) fail('S8', `${clip}: expected a direct question id`);
    const miss = scene.miss;
    const directForbidden = checkDirectMissForbidden(miss, clip, fail);
    const missView = directForbidden.size && isObject(miss)
      ? Object.fromEntries(Object.entries(miss).filter(([k]) => !directForbidden.has(k)))
      : miss;
    if (!fields(rule(fail, 'S8'), clip + ' miss', missView, ['art', 'narration', 'labels', ...helpCues], MISS_OPTIONAL)) continue;
    const labels = miss.labels === null || (isList(miss.labels, 1, 40) && miss.labels.every(label => isText(label, 120)));
    if (!labels || !helpCues.every(key => isText(miss[key], 800))) fail('Q3', `${clip}: describe both pictures, persistent labels and movable pieces`);
    artShape(miss.art, clip + '-hint', assets, fail);
    narrationShape(miss.narration, clip + '-hint', fail);
    checkMissPropsShape(lesson, miss, clip, fail);
  }
  if (!questions) fail('S5', `${story.id}: add at least one practice question`);
}

export function scriptsOf(story) {
  const scripts = story.scenes.flatMap(s => s.miss ? [s.narration, s.miss.narration] : [s.narration]);
  if (story.calmLine) scripts.push(story.calmLine);
  return scripts;
}

function questionFor(ctx, scene, assets, fail, note) {
  const id = scene.action.questionId;
  const q = ctx.items.get(id);
  if (!q || !['number-entry', 'choose-one'].includes(q.type) || !Object.hasOwn(ctx.key.entries, id)) {
    fail('S8', `${id}: a practice question needs a supported type and an answer in key.json`);
    return;
  }
  if ('passageId' in q) fail('S18', `${id}: a story cannot ask an independent reading question`);
  const early = ctx.lesson.grade < 2;
  if (early || 'optionPictures' in q) {
    if (q.type !== 'choose-one' || !Array.isArray(q.optionPictures) ||
        q.optionPictures.length !== q.data.options.length || !q.optionPictures.every(key => assets.has(key))) {
      fail('S19', `${id}: give every choice a picture in the pinned theme`);
    }
  }
  if (early && q.type === 'choose-one') {
    for (const option of q.data.options) {
      if (!saysOption(spoken(scene.narration), option.label)) fail('S19', `${id}: say the entire label "${option.label}"`);
    }
  }
  const answer = ctx.key.entries[id]?.answer;
  const value = q.type === 'choose-one' ? q.data.options.find(o => o.id === answer)?.label : answer?.is;
  if (['string', 'number'].includes(typeof value) && contains(scene.narration.text, String(value))) {
    note(`A1 ${id}: review possible answer in narration.`);
  }
  return q;
}

function checkCopy(ctx, story, assets, passages, questions, fail, note) {
  const scripts = scriptsOf(story);
  const labels = [story.title];
  for (const n of scripts) {
    checkScript(n.text, n.clip, fail);
    if ('spoken' in n) checkScript(n.spoken, n.clip + ' spoken', fail, false);
  }
  if (story.calmLine && contains(story.calmLine.text, story.namedIdea)) fail('S13', 'the calm line would name the idea too early');
  let total = 0;
  for (const [i, scene] of story.scenes.entries()) {
    const { narration, action, miss } = scene;
    const main = words(narration.text);
    total += main;
    for (const part of [scene, miss].filter(Boolean)) {
      const n = part.narration;
      const last = i === story.scenes.length - 1;
      if ([n.text, spoken(n)].some(text => contains(text, story.namedIdea) !== last)) {
        fail('S13', `${n.clip}: name "${story.namedIdea}" only in the final scene, in both forms`);
      }
      pictureNotes(n, part.art.description, note);
      childCopy(part.art.description, n.clip + ' alt', fail);
    }
    if (!miss) { labels.push(action.label); continue; }
    const combined = main + words(miss.narration.text);
    if (combined > 40) note(`S2 ${narration.clip}: ${combined} words including the hint.`);
    for (const cue of helpCues) childCopy(miss[cue], `${narration.clip} miss.${cue}`, fail);
    checkPropsCopy(ctx, scene, narration.clip, fail);
    if (miss.labels) labels.push(...miss.labels);
    const q = questionFor(ctx, scene, assets, fail, note);
    if (q) {
      questions.add(q);
      labels.push(q.prompt, ...(q.data.options ?? []).map(o => o.label));
      if (q.hint) labels.push(q.hint);
    }
  }
  if (total > 250) fail('S3', `${story.id}: ${total} main words exceeds 250`);
  for (const text of labels) childCopy(text, story.id, fail);
  checkSilence(story, scripts, labels, passages, fail, note);
}

export function checkStories(ctx, report) {
  const { lesson, options } = ctx;
  const notes = new Set();
  const note = message => notes.add(message);
  let invalid = false;
  const fail = (code, message) => { invalid = true; report(code, message); };
  if (!isList(lesson.stories, 1, 3) || !distinct(lesson.stories.map(s => s?.id))) {
    return fail('S1', 'expected 1 to 3 stories with distinct ids');
  }
  const assets = themeOf(ctx, fail, note);
  const pack = scenePack(ctx, fail);
  for (const story of lesson.stories) storyShape(lesson, story, assets, fail);
  checkSheetShapes(lesson, pack, fail);
  if (invalid) return;
  const blocks = Object.values(lesson.teaching).flat();
  const passages = protectedText(blocks);
  const passageIds = new Set(blocks.filter(b => b.kind === 'passage').map(b => b.id));
  const questions = new Set();
  for (const story of lesson.stories) checkCopy(ctx, story, assets, passages, questions, fail, note);
  checkSheetCopy(ctx, pack, passages, fail);
  for (const item of ctx.items.values()) {
    if ('passageId' in item && !passageIds.has(item.passageId)) fail('S18', `${item.identity}: missing reading passage`);
    if ('optionPictures' in item && !questions.has(item)) fail('S19', `${item.identity}: optionPictures is for story questions only`);
  }
  separateQuestions(ctx, questions, fail);
  checkTeaching(ctx, blocks, fail, note);
  if (invalid) return;
  const { draftUnheard = false, release = false } = options;
  if (typeof draftUnheard !== 'boolean' || typeof release !== 'boolean' || draftUnheard === release) {
    fail('S15', 'choose exactly one Format 2 mode: --draft-unheard or --release');
    return;
  }
  const stories = lesson.stories.map(story => ({ id: story.id, scripts: scriptsOf(story) }));
  ctx.audio = checkPacks(ctx, stories, fail, note);
  ctx.storyNotes = [...notes];
}
