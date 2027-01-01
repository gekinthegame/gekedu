// Lesson Format 2: a child's narrated stories (docs/handoffs/claude-story-format-v2-spec and
// clapp-story-p2-pilot-q1-q3-design-v2, section 1 "Staying until it is right").
// Registered into the router by app.js.
//
//   * a child is sent one scene at a time: the scene they are on, and nothing of a later one. A
//     scene is built from lesson.json alone, field by field. key.json is read in two places only:
//     to mark an answer, and for the parent's preview;
//   * an answer to a scene's question is marked by the lesson checker's own marking rules. The
//     reply says right or not yet, never what the answer is. A child stays on the scene until it
//     is right: no try limit, no skipping, no filled-in answer. Help grows with the misses of this
//     time through, then stays calm;
//   * what is kept is the child's place in each story and a count of tries for each scene (owner
//     decision Q7). No answer is kept. Every row is kind 'story'; nothing that decides mastery, a
//     check or the learning record reads these tables.
//
// The marking rules are handed to the application when it starts (env.lessonMarking), as for the
// worksheet. A server without them lets a child hear a story and takes no answers.
import { HttpError } from './http.js';
import { scoped, shared } from './scope.js';
import { fromBase64 } from './lessons.js';
import { openRow, versionOf, CHILD_ID } from './child-lessons.js';
import { VOICE_ID, chooseVoice, clipAddress, releasedLessonRow, releasedPacks } from './story-media.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The kinds of question a story scene may ask (spec section 4, rule 5). */
export const STORY_TYPES = ['number-entry', 'choose-one'];
/** From this many misses the child may move the pieces, take a break and ask a grown-up. */
const CALM_FROM = 3;
/** From this many misses the sheets on screen show their helper icons. */
const ICONS_FROM = 2;

const files = new Map(); // identity + path -> parsed JSON; the files of an identity never change
async function fileOf(c, row, path) {
  const cacheKey = `${row.sha256} ${path}`;
  if (!files.has(cacheKey)) {
    const file = await shared(c.db).first('SELECT f.content FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = ?', row.lesson_id, row.version, path);
    if (!file) throw new HttpError(409, 'content_unavailable');
    if (files.size > 200) files.clear();
    files.set(cacheKey, JSON.parse(new TextDecoder().decode(fromBase64(file.content))));
  }
  return files.get(cacheKey);
}

/** The stories of the lesson in `row`. A Format 1 lesson has none. */
async function storiesOf(c, row) {
  const lesson = await fileOf(c, row, 'lesson.json');
  return { lesson, stories: lesson.format === 2 && Array.isArray(lesson.stories) ? lesson.stories : [] };
}
async function storyOf(c, row) {
  const { lesson, stories } = await storiesOf(c, row);
  const story = stories.find((s) => s.id === c.params.story);
  if (!story) throw new HttpError(404, 'not_found');
  return { lesson, story };
}

const plain = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

// The sheets a scene lays out under its picture, the helper icons of its help, and whether its stage is
// plain (FORMAT2-SPEC-ELA-VISUALS-WIRING v3, sections 4.1 and 4.2). Every sheet, picture and icon is
// built again from nothing: a field is copied only when it is the kind of value, and within the
// length, that the spec's table gives it. So nothing a lesson might hold beside them is sent: no
// answer, no manifest, no withheld words. Whether the values fit the lesson's picture pack, and
// each other, is the lesson checker's work (rules V1 to V10).
const SHORT_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
const PICTURE_KEY = /^[a-z0-9][a-z0-9-]{0,40}$/;
const PICTURE_PACK_ID = /^(?:k|[1-5])-[a-z0-9][a-z0-9-]{0,40}$/;
const PICTURE_TYPES = ['svg', 'webp'];
const PICTURE_FIELDS = ['key', 'type', 'width', 'height'];
const MOST_SHEETS = 3;
const MOST_LINES = 6;
const MOST_ICONS = 3;
const MOST_MARKS = 8;
const MOST_PICTURE_SIDE = 4096;
const MOST_PACK_VERSION = 999999;
const MOST_ANCHOR_SLOTS = 4;
const words = (value, least, most) => typeof value === 'string' && value.length >= least && value.length <= most;
const whole = (value, least, most) => Number.isInteger(value) && value >= least && value <= most;
/** The id of a sheet or of a spot: the page reads both by this pattern (site/js/story-props.js, ID_RE). */
const shortId = (value) => typeof value === 'string' && SHORT_ID.test(value);
const pictureKey = (value) => typeof value === 'string' && PICTURE_KEY.test(value);
const equivalentOf = (value) => words(value, 5, 600);
/** Every name of `value` is one of `names`. A name that is not its own (inherited) is not looked at. */
const onlyNames = (value, names) => Object.keys(value).every((name) => names.includes(name));
/** A picture: its four fields, each well formed, and no fifth. Anything else is no picture. */
function pictureOf(value) {
  if (!plain(value) || Object.keys(value).length !== PICTURE_FIELDS.length || !PICTURE_FIELDS.every((name) => Object.hasOwn(value, name))) return null;
  const { key, type, width, height } = value;
  if (!pictureKey(key) || !PICTURE_TYPES.includes(type) || !whole(width, 1, MOST_PICTURE_SIDE) || !whole(height, 1, MOST_PICTURE_SIDE)) return null;
  return { key, type, width, height };
}
/**
 * One sheet. A picture is sent only with its words (`equivalent`), and the words only with a picture.
 * A text card's lines are sent all together or not at all: a list with one line that is not a line
 * would show a child part of a printed source, and would move the place a mark counts to.
 * A sheet that says it is covered, in any form, is never sent with a caption.
 */
function sheetOf(value) {
  if (!plain(value) || !shortId(value.id)) return null;
  const out = { id: value.id };
  if (words(value.heading, 1, 24)) out.heading = value.heading;
  const picture = pictureOf(value.picture);
  if (picture && equivalentOf(value.equivalent)) Object.assign(out, { picture, equivalent: value.equivalent });
  if (Array.isArray(value.lines) && value.lines.length > 0) {
    const lines = value.lines.slice(0, MOST_LINES);
    if (lines.every((line) => words(line, 1, 120))) out.lines = lines;
  }
  if (out.picture) {
    if (value.covered === true) out.covered = true;
    else if (!Object.hasOwn(value, 'covered') && words(value.caption, 1, 120)) out.caption = value.caption;
  }
  return out.picture || out.lines ? out : null;
}
/** One helper icon: the sheet it sits on, its picture and its words. Without all three it is not sent. */
function iconOf(value) {
  if (!plain(value) || !shortId(value.sheet) || !equivalentOf(value.equivalent)) return null;
  const picture = pictureOf(value.picture);
  return picture ? { sheet: value.sheet, picture, equivalent: value.equivalent } : null;
}
/** The well-formed entries of a list, by `one`, each with a name (`nameOf`) no earlier one has, and no more than `most`. */
function listed(value, one, nameOf, most) {
  if (!Array.isArray(value)) return [];
  const out = [];
  const seen = new Set();
  for (const entry of value) {
    const made = one(entry);
    if (!made || seen.has(nameOf(made))) continue;
    seen.add(nameOf(made));
    out.push(made);
  }
  return out.slice(0, most);
}
/**
 * What is sent of the new fields of one `art`: `stage`, `sheets` and, in help, `icons`. Each is there
 * only when the lesson writes it well formed.
 *   a scene's own art (`help` false): `stage` when it is "plain", and the sheets. Never icons.
 *   help art (`help` true): the sheets, and the icons once `misses` is two or more. Never `stage`:
 *   whether the stage is plain belongs to the scene, and help cannot change it.
 */
export function sheetsOf(art, { help = false, misses = 0 } = {}) {
  const out = {};
  if (!plain(art)) return out;
  if (!help && art.stage === 'plain') out.stage = 'plain';
  const sheets = listed(art.sheets, sheetOf, (sheet) => sheet.id, MOST_SHEETS);
  if (sheets.length > 0) out.sheets = sheets;
  if (help && misses >= ICONS_FROM) {
    const icons = listed(art.icons, iconOf, (icon) => icon.sheet, MOST_ICONS);
    if (icons.length > 0) out.icons = icons;
  }
  return out;
}

// What is sent of a lesson's own parts. Each names its fields; nothing is passed on whole.
const artOf = (art, how) => {
  if (!art || typeof art !== 'object') return null;
  const out = {};
  for (const name of ['backdrop', 'layers', 'motion', 'description']) if (name in art) out[name] = art[name];
  return Object.assign(out, sheetsOf(art, how));
};

// The pieces a lesson writes for a child to move after a miss (FORMAT2-PILOT-INTERACTIVE-PROPS-SPEC,
// sections 2.1 and 2.3). Each list below names a field that may leave and the plain kind of value it
// must be. Nothing else of scene.miss leaves here: a field that is not named, or is not that kind of
// value, is left out. So no answer, key, score or hint a lesson might hold beside a piece is sent.
// Whether the values make sense together is the lesson checker's work (rules P-M1 to P-M5).
const STAGE_MODES = ['preserve-givens', 'replace-after-trade'];
const isText = (value) => typeof value === 'string' && value.length > 0;
const isFlag = (value) => typeof value === 'boolean';
const ITEM_FIELDS = [['id', isText], ['label', isText], ['kind', isText], ['value', Number.isFinite], ['unitSize', Number.isFinite], ['group', isText], ['shape', isText],
  ['reusable', isFlag], ['maxCopies', Number.isInteger], ['masked', isFlag], ['overlayMode', isText], ['additive', isFlag]];
const SPOT_FIELDS = [['id', isText], ['label', isText], ['capacity', Number.isInteger], ['role', isText], ['scaleMax', Number.isFinite], ['gridCols', Number.isInteger], ['gridRows', Number.isInteger]];
const PLACEMENT_FIELDS = [['itemId', isText], ['spotId', isText]];
const VIEW_FIELDS = [['announceMode', isText], ['neverAnnounceTotals', isFlag]];
const MOST_ITEMS = 24;
const MOST_SPOTS = 8;
const named = (from, fields) => {
  const out = {};
  for (const [name, fits] of fields) if (Object.hasOwn(from, name) && fits(from[name])) out[name] = from[name];
  return out;
};
const listOf = (value, fields, most) => (Array.isArray(value) ? value.filter(plain).slice(0, most).map((one) => named(one, fields)) : []);
/**
 * What is sent of the pieces of one scene.miss. The child's help and the parent's preview both call
 * this, so the two can never differ. `stageMode` is always there. The rest is there only when the
 * lesson writes both pieces and spots: one without the other is not sent.
 */
export function projectMovableProps(miss) {
  const from = plain(miss) ? miss : {};
  const out = { stageMode: STAGE_MODES.includes(from.stageMode) ? from.stageMode : STAGE_MODES[0] };
  const movableItems = listOf(from.movableItems, ITEM_FIELDS, MOST_ITEMS);
  const spots = listOf(from.spots, SPOT_FIELDS, MOST_SPOTS);
  if (movableItems.length === 0 || spots.length === 0) return out;
  if (isText(from.interactionMode)) out.interactionMode = from.interactionMode;
  Object.assign(out, { movableItems, spots });
  // A placement names a piece and a spot. One that names only one of them, or neither, places nothing.
  if (Array.isArray(from.initialPlacements)) out.initialPlacements = listOf(from.initialPlacements, PLACEMENT_FIELDS, MOST_ITEMS).filter((place) => 'itemId' in place && 'spotId' in place);
  if (Array.isArray(from.operations)) out.operations = from.operations.filter(isText);
  if (plain(from.accessibleView)) out.accessibleView = named(from.accessibleView, VIEW_FIELDS);
  return out;
}
// Where on the sheets a moved piece is shown (the same spec, sections 4.1 and 5.3). A mark ties one
// spot to one target: a sheet's heading, a line of a text card, a picture's frame, its caption, or a
// named point on it. Like a sheet, each mark is built again from nothing, and a mark that is not whole
// is not sent: a spot, a sheet, and a target that holds the fields its kind allows and no other.
const TARGET_FIELDS = { heading: [], line: ['index'], picture: [], caption: [], anchor: ['name', 'x', 'y', 'slots', 'stepX'] };
const fraction = (value) => Number.isFinite(value) && value >= 0 && value <= 1;
function targetOf(value) {
  if (!plain(value) || typeof value.on !== 'string' || !Object.hasOwn(TARGET_FIELDS, value.on) || !onlyNames(value, ['on', ...TARGET_FIELDS[value.on]])) return null;
  const { on } = value;
  if (on === 'line') return whole(value.index, 0, MOST_LINES - 1) ? { on, index: value.index } : null;
  if (on !== 'anchor') return { on };
  const { name, x, y, slots } = value;
  if (!pictureKey(name) || !fraction(x) || !fraction(y) || !whole(slots, 1, MOST_ANCHOR_SLOTS)) return null;
  // One piece needs no step. More than one must say how far apart they sit.
  if (slots === 1) return Object.hasOwn(value, 'stepX') ? null : { on, name, x, y, slots };
  return fraction(value.stepX) && value.stepX > 0 ? { on, name, x, y, slots, stepX: value.stepX } : null;
}
function markOf(value) {
  if (!plain(value) || !shortId(value.spot) || !shortId(value.sheet)) return null;
  const target = targetOf(value.target);
  return target ? { spot: value.spot, sheet: value.sheet, target } : null;
}
/**
 * The marks of one scene.miss, well formed, no more than eight. The child's help and the parent's
 * preview both call this. A caller sends them only where it sends the pieces (see movableOf).
 */
export function marksOf(miss) {
  if (!plain(miss) || !Array.isArray(miss.marks)) return [];
  return miss.marks.map(markOf).filter(Boolean).slice(0, MOST_MARKS);
}
/**
 * The pieces of one scene.miss, with their marks. Marks are there only with pieces and spots: a mark
 * shows where a moved piece sits, and with nothing to move there is nothing to show.
 */
function movableOf(miss) {
  const props = projectMovableProps(miss);
  const marks = 'movableItems' in props ? marksOf(miss) : [];
  return marks.length > 0 ? { ...props, marks } : props;
}
// The public part of a lesson's pins: what a page needs to find a picture's file. The hash of a pin
// stays with the lesson: a version of a kit or of a pack never changes, so its id and version say which.
const themeOf = (lesson) => {
  const pin = lesson.theme;
  return pin && typeof pin.themeId === 'string' && Number.isInteger(pin.version) ? { themeId: pin.themeId, version: pin.version } : null;
};
const packOf = (lesson) => {
  const pin = lesson.choicePictures;
  return pin && typeof pin.packId === 'string' && Number.isInteger(pin.version) ? { packId: pin.packId, version: pin.version } : null;
};
/** The pack the pictures on a lesson's sheets are looked up in. Its hash, and which pictures it protects, stay with the lesson. */
const scenePicturesOf = (lesson) => {
  const pin = lesson.scenePictures;
  return plain(pin) && typeof pin.packId === 'string' && PICTURE_PACK_ID.test(pin.packId) && whole(pin.version, 1, MOST_PACK_VERSION) ? { packId: pin.packId, version: pin.version } : null;
};
const spokenOf = (who, pack, narration) => ({ speaker: narration.speaker, text: narration.text, clipUrl: clipAddress(who, pack, narration.clip) });
function questionOf(lesson, id) {
  const q = lesson.questions.find((item) => item.id === id);
  if (!q || !STORY_TYPES.includes(q.type)) throw new HttpError(409, 'content_unavailable');
  const out = { id: q.id, type: q.type, prompt: q.prompt, data: q.data };
  if ('figure' in q) out.figure = q.figure;
  if (Array.isArray(q.optionPictures)) {
    out.optionPictures = q.optionPictures;   // in the order of the options
    // The same keys, each beside the id of its choice, so a page that shows the choices in another
    // order keeps every picture with its own. `from` says where a key is looked up: the lesson's
    // picture pack when it pins one, its theme kit when it does not.
    const options = Array.isArray(q.data?.options) ? q.data.options : [];
    if (options.length === q.optionPictures.length) {
      const pack = packOf(lesson);
      out.pictures = options.map((option, i) => ({ optionId: option.id, from: pack ? 'pack' : 'theme', key: q.optionPictures[i] }));
      if (pack) out.choicePictures = pack;
    }
  }
  return out;
}

/**
 * The help a scene shows after `misses` wrong answers this time through (design section 1).
 * A lesson writes scene.miss as { art, narration, pictureAfterMiss, pictureThatStays, labels, childCanMove },
 * and may write the pieces to move beside them (see projectMovableProps).
 *   1  the hint, with the picture after a miss
 *   2  the hint once more, with the picture that stays and its labels
 *   3  the calm line, once; from here the child can move the pieces, and the pieces are sent
 *   4+ nothing new
 * `stageMode` says how the picture is shown and is sent at every level. No piece is sent before the third,
 * and no mark of where a piece sits. The help art's icons are sent from the second miss (see sheetsOf).
 * `justMissed` is true only in the reply to the answer that made this miss: that is when a line is said.
 */
function helpOf(who, pack, story, scene, misses, justMissed) {
  if (misses < 1 || !scene.miss) return null;
  const level = Math.min(misses, CALM_FROM);
  const miss = scene.miss;
  const text = (value) => (typeof value === 'string' && value ? value : null);
  const props = movableOf(miss);
  const help = {
    level,
    hint: spokenOf(who, pack, scene.miss.narration),
    say: justMissed && misses <= 2 ? 'hint' : null,
    art: artOf(miss.art, { help: true, misses }),
    // The cue for the picture: the one after a miss, then from the second miss the one that stays.
    picture: (level >= 2 && text(miss.pictureThatStays)) || text(miss.pictureAfterMiss),
    labels: level >= 2 && Array.isArray(miss.labels) ? miss.labels : null,
    canMove: level >= CALM_FROM,
    stageMode: props.stageMode,
  };
  if (help.canMove && text(miss.childCanMove)) help.movable = miss.childCanMove;
  if (help.canMove) Object.assign(help, props);
  if (justMissed && misses === CALM_FROM && story.calmLine) Object.assign(help, { say: 'calm', calmLine: spokenOf(who, pack, story.calmLine) });
  return help;
}

/** One scene as a child's page needs it, with where the child is in it. */
function sceneForChild(pack, lesson, story, scene, tries, round, justMissed = false) {
  const mine = tries && tries.round === round ? tries : null;
  const misses = mine?.round_misses ?? 0;
  const out = { id: scene.id, art: artOf(scene.art), narration: spokenOf('student', pack, scene.narration) };
  // `press` names the scene's latest counted press. The page sends it back with the next answer. Null: none yet, or none needed.
  if (scene.action.kind === 'question') out.action = { kind: 'question', question: questionOf(lesson, scene.action.questionId), solved: mine?.solved === 1, press: mine && mine.solved !== 1 ? mine.press_token : null };
  else out.action = { kind: scene.action.kind, label: scene.action.label };
  out.help = scene.action.kind === 'question' ? helpOf('student', pack, story, scene, misses, justMissed) : null;
  // Always there: hear it again, and go to the check. From the third miss: a break, and a grown-up.
  out.controls = ['hearAgain', 'goToCheck', ...(misses >= CALM_FROM ? ['takeBreak', 'askGrownUp'] : [])];
  if (misses >= CALM_FROM && typeof story.grownupTip === 'string') out.grownupTip = story.grownupTip;
  return out;
}

const WHERE_STORY = 'child_id = @child AND lesson_id = ? AND version = ? AND story_id = ?';
const placeOf = async (c, row, storyId) => (await c.q.first(`SELECT round, scene_index, done, times_finished FROM story_progress WHERE ${WHERE_STORY}`, row.lesson_id, row.version, storyId))
  ?? { round: 1, scene_index: 0, done: 0, times_finished: 0 };
const triesOf = (c, row, storyId, sceneId) => c.q.first(`SELECT * FROM story_scene_tries WHERE ${WHERE_STORY} AND scene_id = ?`, row.lesson_id, row.version, storyId, sceneId);
const askedVoice = (c) => { const v = c.url.searchParams.get('voice'); return v !== null && VOICE_ID.test(v) ? v : null; };
const stopped = (err) => { if (/a story needs a lesson/.test(String(err?.message))) throw new HttpError(404, 'not_found'); throw err; };

/** The reply every story route gives a child: the story, where they are, and the one scene they are on. */
async function placeForChild(c, row, lesson, story, { justMissed = false } = {}) {
  const place = await placeOf(c, row, story.id);
  const index = Math.min(place.scene_index, story.scenes.length - 1);
  const scene = story.scenes[index];
  const pack = chooseVoice(await releasedPacks(c.db, row.lesson_id, row.version, row.sha256), story.id, askedVoice(c));
  return {
    lessonId: row.lesson_id, version: row.version, storyId: story.id, title: story.title, kind: 'story',
    // `play` names this time through the story. The page sends it back with every answer, next and again.
    play: place.round, sceneIndex: index, sceneCount: story.scenes.length, done: place.done === 1,
    canAnswer: Boolean(c.env.lessonMarking),
    voiceId: pack?.voiceId ?? null,
    // No released recording: the page shows the captions and asks for no sound.
    clipsPending: pack === null,
    // The kit the scene's picture keys, and those of its help, are looked up in.
    theme: themeOf(lesson),
    // The pack the pictures on the scene's sheets are looked up in.
    scenePictures: scenePicturesOf(lesson),
    scene: sceneForChild(pack, lesson, story, scene, await triesOf(c, row, story.id, scene.id), place.round, justMissed),
  };
}

// The stories of one lesson, and where this child is in each. No scene is in this list.
async function storyList(c) {
  const row = await openRow(c);
  const { lesson, stories } = await storiesOf(c, row);
  const packs = await releasedPacks(c.db, row.lesson_id, row.version, row.sha256);
  const list = [];
  for (const story of stories) {
    const place = await placeOf(c, row, story.id);
    list.push({
      storyId: story.id, title: story.title, sceneCount: story.scenes.length, sceneIndex: Math.min(place.scene_index, story.scenes.length - 1),
      done: place.done === 1, finishedBefore: place.times_finished > 0,
      voices: packs.filter((p) => p.storyId === story.id).map((p) => ({ voiceId: p.voiceId, displayName: p.displayName })),
    });
  }
  return { lessonId: row.lesson_id, version: row.version, kind: 'story', theme: themeOf(lesson), stories: list };
}

async function currentScene(c) {
  const row = await openRow(c);
  const { lesson, story } = await storyOf(c, row);
  return placeForChild(c, row, lesson, story);
}

/** The scene the child is on, which must be the one the page named. */
async function sceneNamed(c, row, story) {
  const place = await placeOf(c, row, story.id);
  const scene = story.scenes[Math.min(place.scene_index, story.scenes.length - 1)];
  if (typeof c.body.sceneId !== 'string' || c.body.sceneId.length > 90) throw new HttpError(400, 'invalid_request');
  return { place, scene, same: scene.id === c.body.sceneId };
}

/** What the page says it is answering: the time through (`play`) and the scene's latest press (`press`). */
function namedPlay(c) {
  const { play } = c.body;
  if (!Number.isInteger(play) || play < 1) throw new HttpError(400, 'invalid_request');
  return play;
}
/**
 * The reply to a request that is out of date: one from an earlier time through, a press sent again
 * after a newer one, or anything after the scene is right. Nothing is written or marked; the page
 * is told how things are now, and nothing is said aloud.
 */
async function outOfDate(c, row, lesson, story) {
  const now = await placeForChild(c, row, lesson, story);
  const out = { saved: false, stale: true, kind: 'story', ...now };
  if (now.scene.action.kind === 'question') out.result = now.scene.action.solved ? 'right' : 'not-yet';
  return out;
}

/**
 * The reply after a write to the child's place. If the write changed nothing because another request
 * moved the child to a later time through in the moment between the check and the write, this request
 * is out of date and is told so, like one that arrived after.
 */
async function afterWrite(c, row, lesson, story, play, wrote) {
  if (wrote?.changes === 0 && (await placeOf(c, row, story.id)).round !== play) return outOfDate(c, row, lesson, story);
  return placeForChild(c, row, lesson, story);
}

// One answer to the scene's question. Body: { tryId, sceneId, play, press, answer }.
// `play` and `press` are the two values the scene was sent with. A press is counted only if both
// are still the present ones, and that is checked inside the write: so each press is counted once
// however late or often it arrives, with no list of presses kept and no limit on tries. The page
// sends one press at a time; of two different presses sent for the same `press`, one is counted.
// The reply says right or not yet, with the help that now shows. It never holds the answer.
async function answerScene(c) {
  const { tryId, answer, press } = c.body;
  // `press` must be sent, as null or a name: leaving it out is not a way to say "no press yet".
  if (press === undefined) throw new HttpError(400, 'invalid_request');
  if (typeof tryId !== 'string' || !UUID.test(tryId)) throw new HttpError(400, 'invalid_request');
  if (press !== null && (typeof press !== 'string' || !UUID.test(press))) throw new HttpError(400, 'invalid_request');
  const play = namedPlay(c);
  const row = await openRow(c);
  const { lesson, story } = await storyOf(c, row);
  const { place, scene, same } = await sceneNamed(c, row, story);
  if (play !== place.round) return outOfDate(c, row, lesson, story);
  if (!same) throw new HttpError(409, 'scene_changed');
  if (scene.action.kind !== 'question') throw new HttpError(422, 'no_question');
  const reply = async (result, justMissed) => ({ saved: true, kind: 'story', result, ...(await placeForChild(c, row, lesson, story, { justMissed })) });

  const held = await triesOf(c, row, story.id, scene.id);
  const mine = held && held.round === place.round ? held : null;
  // The same press sent again (a retry after a lost reply) is the same try, with the same reply.
  if (mine?.last_try_id === tryId) return reply(mine.last_result, mine.last_result === 'not-yet');
  // Already right this time through, or not sent for the scene as it is now: nothing is counted.
  if (mine?.solved === 1 || press !== (mine?.press_token ?? null)) return outOfDate(c, row, lesson, story);

  if (!c.env.lessonMarking) throw new HttpError(409, 'answering_unavailable');
  const question = questionOf(lesson, scene.action.questionId);
  const entry = (await fileOf(c, row, 'key.json')).entries?.[question.id];
  if (!entry) throw new HttpError(409, 'content_unavailable');
  const out = c.env.lessonMarking.TYPES[question.type].mark(question, entry, answer);
  // Not an answer of this kind at all (a blank, letters in a number box): not a try.
  if (!out.ok || !out.marked) throw new HttpError(422, 'invalid_answer');
  const miss = out.correct ? 0 : 1;
  const result = out.correct ? 'right' : 'not-yet';
  const index = Math.min(place.scene_index, story.scenes.length - 1);
  let made;
  try {
    // One statement decides and writes. It writes only if the child is still on this time through
    // and this scene, and the scene's latest press is still the one the page named.
    // The database refuses the row if the lesson was stopped or withdrawn a moment ago.
    made = await c.q.first(
      `INSERT INTO story_scene_tries (family_id, child_id, lesson_id, version, sha256, story_id, scene_id, tries, misses, round, round_misses, solved, last_try_id, press_token, last_result, first_at, last_at)
         SELECT @family, @child, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?
         WHERE COALESCE((SELECT p.round FROM story_progress p WHERE p.child_id = @child AND p.lesson_id = ? AND p.version = ? AND p.story_id = ?), 1) = ?
           AND COALESCE((SELECT p.scene_index FROM story_progress p WHERE p.child_id = @child AND p.lesson_id = ? AND p.version = ? AND p.story_id = ?), 0) = ?
           AND (? IS NULL OR EXISTS (SELECT 1 FROM story_scene_tries t WHERE t.child_id = @child AND t.lesson_id = ? AND t.version = ? AND t.story_id = ? AND t.scene_id = ?))
       ON CONFLICT (child_id, lesson_id, version, story_id, scene_id) DO UPDATE SET
         tries = tries + 1, misses = misses + excluded.misses,
         round_misses = (CASE WHEN round = excluded.round THEN round_misses ELSE 0 END) + excluded.misses,
         solved = excluded.solved, round = excluded.round, last_try_id = excluded.last_try_id, press_token = excluded.press_token,
         last_result = excluded.last_result, last_at = excluded.last_at
         WHERE (round = excluded.round AND solved = 0 AND press_token = ?) OR (round < excluded.round AND ? IS NULL)
       RETURNING last_result`,
      // The values, in the order the statement names them.
      row.lesson_id, row.version, row.sha256, story.id, scene.id, miss, place.round, miss, 1 - miss, tryId, crypto.randomUUID(), result, c.now, c.now,
      row.lesson_id, row.version, story.id, place.round,
      row.lesson_id, row.version, story.id, index,
      press, row.lesson_id, row.version, story.id, scene.id,
      press, press);
  } catch (err) { stopped(err); }
  if (made) return reply(result, miss === 1);
  // Nothing written. The same press arrived a moment before this one: the same try, said once.
  const now = await triesOf(c, row, story.id, scene.id);
  if (now?.last_try_id === tryId && now.round === place.round) return reply(now.last_result, false);
  return outOfDate(c, row, lesson, story);
}

// Go on from the scene. Body: { sceneId, play }. A request from an earlier time through changes nothing.
// Go on from the scene. A scene with a question lets go only once it is right;
// the last scene finishes the story. Sent again after it worked, it changes nothing.
async function advance(c) {
  const row = await openRow(c);
  const { lesson, story } = await storyOf(c, row);
  const play = namedPlay(c);
  const { place, scene, same } = await sceneNamed(c, row, story);
  if (play !== place.round) return outOfDate(c, row, lesson, story);
  const last = story.scenes.length - 1;
  const index = Math.min(place.scene_index, last);
  if (!same) {
    // The page's scene is the one before: its press already landed.
    if (index > 0 && story.scenes[index - 1].id === c.body.sceneId) return placeForChild(c, row, lesson, story);
    throw new HttpError(409, 'scene_changed');
  }
  if (place.done === 1) return placeForChild(c, row, lesson, story);
  if (scene.action.kind === 'question') {
    const held = await triesOf(c, row, story.id, scene.id);
    if (!(held && held.round === place.round && held.solved === 1)) throw new HttpError(409, 'not_yet');
  }
  const finishing = index === last ? 1 : 0;
  const next = finishing ? last : index + 1;
  let wrote;
  try {
    wrote = await c.q.run(
      `INSERT INTO story_progress (family_id, child_id, lesson_id, version, sha256, story_id, round, scene_index, done, times_finished, finished_at, started_at, updated_at)
         VALUES (@family, @child, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (child_id, lesson_id, version, story_id) DO UPDATE SET
         scene_index = excluded.scene_index, done = excluded.done, times_finished = times_finished + excluded.done,
         finished_at = COALESCE(finished_at, excluded.finished_at), updated_at = excluded.updated_at
         WHERE scene_index = ? AND round = ? AND done = 0`,
      row.lesson_id, row.version, row.sha256, story.id, next, finishing, finishing, finishing ? c.now : null, c.now, c.now, index, place.round);
  } catch (err) { stopped(err); }
  return afterWrite(c, row, lesson, story, play, wrote);
}

// Hear a finished story again from its first scene. Its questions are asked again; the counts stay.
async function again(c) {
  const row = await openRow(c);
  const { lesson, story } = await storyOf(c, row);
  const play = namedPlay(c);
  // From an earlier time through (or this press already landed): told how things are, and nothing is said.
  if (play !== (await placeOf(c, row, story.id)).round) return outOfDate(c, row, lesson, story);
  let wrote;
  try {
    // Only for the time through the page finished: the same press arriving again starts nothing new.
    wrote = await c.q.run(`UPDATE story_progress SET round = round + 1, scene_index = 0, done = 0, updated_at = ? WHERE ${WHERE_STORY} AND done = 1 AND round = ?`, c.now, row.lesson_id, row.version, story.id, play);
  } catch (err) { stopped(err); }
  return afterWrite(c, row, lesson, story, play, wrote);
}

// ---- the parent ----

/** Every scene of a story for a parent to read before approving: the words, the answer and the help. */
function storyForParent(c, lesson, key, story, packs) {
  const pack = chooseVoice(packs, story.id, askedVoice(c));
  const said = (narration) => ({ ...spokenOf('parent', pack, narration), ...(typeof narration.spoken === 'string' ? { spoken: narration.spoken } : {}) });
  const scenes = story.scenes.map((scene) => {
    const out = { id: scene.id, art: artOf(scene.art), narration: said(scene.narration) };
    if (scene.action.kind !== 'question') return { ...out, action: { kind: scene.action.kind, label: scene.action.label } };
    const question = questionOf(lesson, scene.action.questionId);
    const entry = key.entries?.[question.id] ?? {};
    out.action = { kind: 'question', question };
    if (c.env.lessonMarking && 'answer' in entry) out.action.answers = c.env.lessonMarking.TYPES[question.type].answers(question, entry);
    if ('explanation' in entry) out.action.explanation = entry.explanation;
    if (scene.miss) {
      const { pictureAfterMiss = null, pictureThatStays = null, labels = null, childCanMove = null } = scene.miss;
      // The help art with its icons, and the pieces with their marks, by the same lists of names as the child's help at the third miss.
      out.miss = { narration: said(scene.miss.narration), art: artOf(scene.miss.art, { help: true, misses: CALM_FROM }), pictureAfterMiss, pictureThatStays, labels, childCanMove, ...movableOf(scene.miss) };
    }
    return out;
  });
  return {
    storyId: story.id, title: story.title, skill: story.skill ?? null, namedIdea: story.namedIdea ?? null, grownupTip: story.grownupTip ?? null,
    calmLine: story.calmLine ? said(story.calmLine) : null,
    voiceId: pack?.voiceId ?? null, clipsPending: pack === null,
    voices: packs.filter((p) => p.storyId === story.id).map((p) => ({ voiceId: p.voiceId, displayName: p.displayName, revision: p.revision, listenedBy: p.listenedBy, listenedOn: p.listenedOn })),
    scenes,
  };
}

// A parent reads the stories of a released lesson version, whole, beside the key.
async function previewStories(c) {
  const row = await releasedLessonRow(c);
  const { lesson, stories } = await storiesOf(c, row);
  const key = stories.length > 0 ? await fileOf(c, row, 'key.json') : {};
  const packs = await releasedPacks(c.db, row.lesson_id, row.version, row.sha256);
  return { lessonId: row.lesson_id, version: row.version, sha256: row.sha256, theme: themeOf(lesson), choicePictures: packOf(lesson), scenePictures: scenePicturesOf(lesson), stories: stories.map((story) => storyForParent(c, lesson, key, story, packs)) };
}

// A parent reads where one child is in each story of a lesson version, and the count of tries for
// each scene. It is there whatever has happened since, as the child's worksheet work is.
async function childStories(c) {
  const childId = c.params.id;
  if (!CHILD_ID.test(childId) || !(await c.q.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const row = await c.q.first('SELECT lesson_id, version, sha256 FROM child_library_lesson WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ?', childId, c.params.lesson, versionOf(c));
  if (!row) throw new HttpError(404, 'not_found');
  const { stories } = await storiesOf(c, row);
  const places = await c.q.all('SELECT * FROM story_progress WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ?', childId, row.lesson_id, row.version);
  const tries = await c.q.all('SELECT * FROM story_scene_tries WHERE family_id = @family AND child_id = ? AND lesson_id = ? AND version = ?', childId, row.lesson_id, row.version);
  return {
    lessonId: row.lesson_id, version: row.version, kind: 'story',
    stories: stories.map((story) => {
      const place = places.find((p) => p.story_id === story.id);
      return {
        storyId: story.id, title: story.title, sceneCount: story.scenes.length,
        started: Boolean(place) || tries.some((t) => t.story_id === story.id),
        sceneIndex: place ? Math.min(place.scene_index, story.scenes.length - 1) : 0,
        timesFinished: place?.times_finished ?? 0, finishedAt: place?.finished_at ?? null,
        scenes: story.scenes.filter((scene) => scene.action.kind === 'question').map((scene) => {
          const t = tries.find((held) => held.story_id === story.id && held.scene_id === scene.id);
          return { sceneId: scene.id, tries: t?.tries ?? 0, misses: t?.misses ?? 0, lastResult: t?.last_result ?? null, lastAt: t?.last_at ?? null };
        }),
      };
    }),
  };
}

export function registerStories({ route: plainRoute, PARENT, STUDENT }) {
  // A student's doorway is that child of that family; a parent's is their family.
  const route = (method, path, roles, handler) => plainRoute(method, path, roles, (c) => {
    const { familyId, childId } = c.session;
    c.q = roles === STUDENT ? scoped(c.db, { familyId, childId }) : scoped(c.db, { familyId });
    return handler(c);
  });
  route('GET', '/api/student/stories/:lesson/:version', STUDENT, storyList);
  route('GET', '/api/student/stories/:lesson/:version/:story/scene', STUDENT, currentScene);
  route('POST', '/api/student/stories/:lesson/:version/:story/answer', STUDENT, answerScene);
  route('POST', '/api/student/stories/:lesson/:version/:story/next', STUDENT, advance);
  route('POST', '/api/student/stories/:lesson/:version/:story/again', STUDENT, again);
  route('GET', '/api/parent/lesson-library/:lesson/:version/stories', PARENT, previewStories);
  route('GET', '/api/parent/children/:id/child-lessons/:lesson/:version/stories', PARENT, childStories);
}
