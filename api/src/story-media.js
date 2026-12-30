// Lesson Format 2: the recordings of a story (docs/handoffs/claude-story-p2-arch-notes-v2).
// Registered into the router by app.js.
//
//   * a voice pack revision says, for one story of one lesson version in one voice, which clip
//     speaks which approved words and the SHA-256 of that clip's MP3. It is signed, and it is taken
//     in only if every clip's caption and spoken form are the lesson's own, each compared with its
//     own field;
//   * the MP3 bytes are kept outside the database under their SHA-256 (env.storyMedia). A clip is
//     sent only by the two routes below, and only at the address that names the lesson's identity,
//     the released revision and the clip's own SHA-256. All of that, and who is asking, is checked
//     on every request, whole or part. Nothing is sent that a browser may keep.
//
// env.storyMedia is `{ get(sha256) -> Promise<Uint8Array|null> }`. A server without it, or a story
// with no released recording, plays nothing: the child reads the captions (clipsPending).
import { HttpError } from './http.js';
import { scoped, shared } from './scope.js';
import { canonical } from './canonical.js';
import { fromBase64 } from './lessons.js';
import { b64url, fromB64url, sha256Hex, utf8 } from './util.js';
import { openRow, versionOf } from './child-lessons.js';

export const DEFAULT_VOICE = 'af_heart';
export const VOICE_ID = /^[a-z]{2}_[a-z0-9]{1,30}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const PART = /^[a-z0-9][a-z0-9-]{0,40}$/;   // a story id, and a clip's own name inside its story
const CLIP_FILE = /^([a-z0-9][a-z0-9-]{0,40})\.([a-z0-9][a-z0-9-]{0,40})\.([0-9a-f]{64})\.mp3$/;
const MAX_CLIP_BYTES = 1_000_000;
const PACK_SCHEMA = 'gek-story-voice-pack/1';

/** A clip's name inside its story: the lesson may write it with or without the story's prefix. */
export const localClip = (storyId, clip) => (typeof clip === 'string' && clip.startsWith(`${storyId}.`) ? clip.slice(storyId.length + 1) : clip);

/** Every spoken line of a story with the clip that says it: scenes, hints and the calm line. */
export function spokenLines(story) {
  const lines = [];
  const add = (narration) => {
    if (narration && typeof narration.clip === 'string') lines.push({ clipId: localClip(story.id, narration.clip), script: narration.text, spokenText: narration.spoken ?? narration.text });
  };
  for (const scene of story.scenes) {
    add(scene.narration);
    add(scene.miss?.narration);
  }
  add(story.calmLine);
  return lines;
}

/** The bytes a pack's signature covers: the lesson, the story, the voice, the revision, and each clip's words and MP3. */
export function signedBytes(pack) {
  return utf8(canonical({
    schema: PACK_SCHEMA, lessonId: pack.lessonId, version: pack.version, identity: pack.identity, storyId: pack.storyId, voiceId: pack.voiceId, revision: pack.revision,
    clips: pack.clips.map((clip) => ({ clipId: clip.clipId, script: clip.script, spokenText: clip.spokenText, sha256: clip.sha256 })),
  }));
}

async function signedBy(config, pack) {
  if (!config.storyPackKey) return false;
  try {
    const key = await crypto.subtle.importKey('raw', fromB64url(config.storyPackKey), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, fromB64url(String(pack.signature)), signedBytes(pack));
  } catch {
    return false;
  }
}

/**
 * Take in one voice pack revision as a draft (called by the operator's own tooling; never by a request).
 * @param {object} pack { lessonId, version, identity, storyId, voiceId, revision, displayName,
 *   listenedBy, listenedOn, clips: [{ clipId, script, spokenText, sha256, bytes, durationMs }], signature }
 * @returns {Promise<string|null>} why it was refused, as a sentence, or null when it is stored
 */
export async function ingestVoicePack(rawDb, config, pack, now) {
  const db = shared(rawDb);
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const shaped = pack && typeof pack.lessonId === 'string' && whole(pack.version, 1, 1e6) && SHA256.test(pack.identity ?? '') && PART.test(pack.storyId ?? '')
    && VOICE_ID.test(pack.voiceId ?? '') && whole(pack.revision, 1, 1e6) && typeof pack.displayName === 'string' && pack.displayName.trim().length > 0 && pack.displayName.length <= 60
    && Array.isArray(pack.clips) && pack.clips.length > 0 && pack.clips.length <= 40 && typeof pack.signature === 'string'
    && pack.clips.every((clip) => clip && PART.test(clip.clipId ?? '') && typeof clip.script === 'string' && typeof clip.spokenText === 'string' && SHA256.test(clip.sha256 ?? '')
      && whole(clip.bytes, 1, MAX_CLIP_BYTES) && whole(clip.durationMs, 1, 600_000));
  if (!shaped) return 'it is not a voice pack';
  if (!config.storyPackKey) return 'this server has no key to check a voice pack with (STORY_PACK_KEY)';
  if (!(await signedBy(config, pack))) return 'its signature does not match its contents';

  const lesson = await db.first("SELECT sha256, state FROM library_lesson WHERE lesson_id = ? AND version = ? AND state IN ('draft', 'released')", pack.lessonId, pack.version);
  if (!lesson || lesson.sha256 !== pack.identity) return 'it was recorded for other lesson files than the library holds';
  const file = await db.first("SELECT content FROM library_lesson_file WHERE lesson_id = ? AND version = ? AND path = 'lesson.json'", pack.lessonId, pack.version);
  let story = null;
  try { story = JSON.parse(new TextDecoder().decode(fromBase64(file.content))).stories?.find((s) => s.id === pack.storyId) ?? null; } catch { story = null; }
  if (!story) return `the lesson has no story "${pack.storyId}"`;

  // Each clip's two forms against the lesson's own two fields, never against each other.
  const lines = spokenLines(story);
  const byId = new Map(pack.clips.map((clip) => [clip.clipId, clip]));
  if (byId.size !== pack.clips.length) return 'it lists a clip twice';
  if (lines.length !== byId.size || lines.some((line) => !byId.has(line.clipId))) return 'its clips are not exactly the story\'s scenes and hints';
  for (const line of lines) {
    const clip = byId.get(line.clipId);
    if (clip.script !== line.script) return `clip ${line.clipId}: its caption is not the lesson's approved words`;
    if (clip.spokenText !== line.spokenText) return `clip ${line.clipId}: its spoken form is not the lesson's approved spoken form`;
  }

  const clips = JSON.stringify(lines.map((line) => { const c = byId.get(line.clipId); return { clipId: c.clipId, script: c.script, spokenText: c.spokenText, sha256: c.sha256, bytes: c.bytes, durationMs: c.durationMs }; }));
  const held = await db.first('SELECT clips, signature FROM story_voice_pack WHERE lesson_id = ? AND version = ? AND story_id = ? AND voice_id = ? AND revision = ?', pack.lessonId, pack.version, pack.storyId, pack.voiceId, pack.revision);
  if (held) return held.clips === clips && held.signature === pack.signature ? null : 'this revision is already held with other contents; a new recording needs a new revision number';
  const text = (value, max) => (typeof value === 'string' && value.trim().length > 0 ? value.trim().slice(0, max) : null);
  await db.run(
    `INSERT INTO story_voice_pack (lesson_id, version, lesson_sha256, story_id, voice_id, revision, state, display_name, listened_by, listened_on, clips, signature, ingested_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`,
    pack.lessonId, pack.version, pack.identity, pack.storyId, pack.voiceId, pack.revision, pack.displayName.trim(), text(pack.listenedBy, 80), text(pack.listenedOn, 40), clips, pack.signature, now);
  return null;
}

const describePack = (row) => ({
  lessonId: row.lesson_id, version: row.version, identity: row.lesson_sha256, storyId: row.story_id, voiceId: row.voice_id, revision: row.revision,
  state: row.state, displayName: row.display_name, listenedBy: row.listened_by, listenedOn: row.listened_on, clips: JSON.parse(row.clips),
});

/** The released recordings of a lesson version, for the identity given: one per story and voice. */
export async function releasedPacks(db, lessonId, version, identity) {
  const rows = await shared(db).all(
    "SELECT * FROM story_voice_pack WHERE lesson_id = ? AND version = ? AND lesson_sha256 = ? AND state = 'released' ORDER BY story_id, voice_id", lessonId, version, identity);
  return rows.map(describePack);
}

/** Which of a story's released voices to play: the one asked for, else the default, else the first. */
export function chooseVoice(packs, storyId, asked) {
  const mine = packs.filter((p) => p.storyId === storyId);
  return mine.find((p) => p.voiceId === asked) ?? mine.find((p) => p.voiceId === DEFAULT_VOICE) ?? mine[0] ?? null;
}

/** A clip's whole address under `/api/<who>/story-media`, or null when the pack does not hold it. */
export function clipAddress(who, pack, clip) {
  const held = pack?.clips.find((c) => c.clipId === localClip(pack.storyId, clip));
  if (!held) return null;
  return `/api/${who}/story-media/${encodeURIComponent(pack.lessonId)}/v${pack.version}/${pack.identity}/${pack.voiceId}/r${pack.revision}/${pack.storyId}.${held.clipId}.${held.sha256}.mp3`;
}

/** The part of a file a Range header asks for; null for the whole file; false when it cannot be met. */
export function rangeOf(header, length) {
  if (header === null) return null;
  const one = /^bytes=(\d{0,15})-(\d{0,15})$/.exec(header.trim());
  // A form this server does not serve in parts (several ranges, another unit) is answered whole.
  if (!one || (one[1] === '' && one[2] === '')) return null;
  if (one[1] === '') {
    const last = Number(one[2]);
    return last === 0 || length === 0 ? false : { start: Math.max(0, length - last), end: length - 1 };
  }
  const start = Number(one[1]);
  const end = one[2] === '' ? length - 1 : Math.min(Number(one[2]), length - 1);
  return start >= length || end < start ? false : { start, end };
}

const MEDIA_HEADERS = { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'private, no-store' };

/**
 * Send one clip, or the part asked for. `lesson` is the lesson version this caller may hear now
 * (lesson_id, version, sha256): who may hear it was decided by the caller, on this same request.
 */
async function sendClip(c, lesson) {
  const named = CLIP_FILE.exec(c.params.file);
  const revision = Number(c.params.revision);
  if (!named || !VOICE_ID.test(c.params.voice) || !Number.isInteger(revision) || revision < 1 || c.params.identity !== lesson.sha256) throw new HttpError(404, 'not_found');
  const [, storyId, clipId, digest] = named;
  // The revision named must be the one released now. A recording that was replaced stops answering here.
  const pack = await shared(c.db).first(
    "SELECT clips FROM story_voice_pack WHERE lesson_id = ? AND version = ? AND lesson_sha256 = ? AND story_id = ? AND voice_id = ? AND revision = ? AND state = 'released'",
    lesson.lesson_id, lesson.version, lesson.sha256, storyId, c.params.voice, revision);
  const clip = pack ? JSON.parse(pack.clips).find((held) => held.clipId === clipId) : null;
  if (!clip || clip.sha256 !== digest) throw new HttpError(404, 'not_found');
  const bytes = c.env.storyMedia ? await c.env.storyMedia.get(digest) : null;
  if (!(bytes instanceof Uint8Array) || bytes.length !== clip.bytes) throw new HttpError(404, 'not_found');

  const range = rangeOf(c.request.headers.get('range'), bytes.length);
  // A part that is not in the file is its own answer, never "not found".
  if (range === false) return { __raw: true, status: 416, headers: { ...MEDIA_HEADERS, 'content-range': `bytes */${bytes.length}` }, body: null };
  if (range === null) return { __raw: true, status: 200, headers: { ...MEDIA_HEADERS, 'content-length': String(bytes.length) }, body: bytes };
  const part = bytes.subarray(range.start, range.end + 1);
  return { __raw: true, status: 206, headers: { ...MEDIA_HEADERS, 'content-length': String(part.length), 'content-range': `bytes ${range.start}-${range.end}/${bytes.length}` }, body: part };
}

/** The released lesson version named in the path, for a parent's preview. */
export async function releasedLessonRow(c) {
  const row = await shared(c.db).first("SELECT lesson_id, version, sha256 FROM library_lesson WHERE lesson_id = ? AND version = ? AND state = 'released'", c.params.lesson, versionOf(c));
  if (!row) throw new HttpError(404, 'not_found');
  return row;
}

async function packNamed(c) {
  const { lessonId, version, storyId, voiceId, revision } = c.body;
  if (typeof lessonId !== 'string' || !Number.isInteger(version) || !PART.test(storyId ?? '') || !VOICE_ID.test(voiceId ?? '') || !Number.isInteger(revision)) throw new HttpError(400, 'invalid_request');
  const row = await shared(c.db).first('SELECT * FROM story_voice_pack WHERE lesson_id = ? AND version = ? AND story_id = ? AND voice_id = ? AND revision = ?', lessonId, version, storyId, voiceId, revision);
  if (!row) throw new HttpError(404, 'not_found');
  return row;
}

// Release one revision. The revision of the same story and voice that was released until now is
// withdrawn in the same write, so there is never a moment with two, and its address stops answering.
async function releasePack(c) {
  const row = await packNamed(c);
  if (row.state === 'released') return { ok: true, state: 'released', changed: false };
  if (row.state !== 'draft') throw new HttpError(409, 'pack_withdrawn');
  if (!row.listened_by || !row.listened_on) throw new HttpError(409, 'not_listened');
  const lesson = await shared(c.db).first("SELECT sha256 FROM library_lesson WHERE lesson_id = ? AND version = ? AND state IN ('draft', 'released')", row.lesson_id, row.version);
  if (!lesson || lesson.sha256 !== row.lesson_sha256) throw new HttpError(409, 'lesson_changed');
  // Every clip must be here, and be the bytes the pack names, before a child can be given its address.
  if (!c.env.storyMedia) throw new HttpError(409, 'media_unavailable');
  for (const clip of JSON.parse(row.clips)) {
    const bytes = await c.env.storyMedia.get(clip.sha256);
    if (!(bytes instanceof Uint8Array) || bytes.length !== clip.bytes || (await sha256Hex(bytes)) !== clip.sha256) throw new HttpError(409, 'clip_missing', { clipId: clip.clipId });
  }
  const key = [row.lesson_id, row.version, row.story_id, row.voice_id];
  const db = shared(c.db);
  await db.batch([
    db.stmt("UPDATE story_voice_pack SET state = 'withdrawn', withdrawn_at = ? WHERE lesson_id = ? AND version = ? AND story_id = ? AND voice_id = ? AND state = 'released' AND revision <> ?", c.now, ...key, row.revision),
    db.stmt("UPDATE story_voice_pack SET state = 'released', released_at = ? WHERE lesson_id = ? AND version = ? AND story_id = ? AND voice_id = ? AND revision = ? AND state = 'draft'", c.now, ...key, row.revision),
  ]);
  const now = await packNamed(c);
  if (now.state !== 'released') throw new HttpError(409, 'pack_changed');
  return { ok: true, state: 'released', changed: true };
}

async function withdrawPack(c) {
  const row = await packNamed(c);
  if (row.state === 'withdrawn') return { ok: true, state: 'withdrawn', changed: false };
  await shared(c.db).run("UPDATE story_voice_pack SET state = 'withdrawn', withdrawn_at = ? WHERE lesson_id = ? AND version = ? AND story_id = ? AND voice_id = ? AND revision = ? AND state <> 'withdrawn'",
    c.now, row.lesson_id, row.version, row.story_id, row.voice_id, row.revision);
  return { ok: true, state: 'withdrawn', changed: true };
}

const PAGE = 50;
const SUMMARY_COLUMNS = `p.lesson_id, p.version, p.lesson_sha256, p.story_id, p.voice_id, p.revision, p.state, p.display_name, p.listened_by, p.listened_on,
  p.ingested_at, p.released_at, p.withdrawn_at, json_array_length(p.clips) AS clip_count, l.sha256 AS lesson_now`;
const times = (row) => ({ ingestedAt: row.ingested_at, releasedAt: row.released_at, withdrawnAt: row.withdrawn_at });

/** Where a page of summaries stopped: the last pack on it, in the order of the list. Null if it is not one. */
function cursorOf(text) {
  try {
    const at = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromB64url(text)));
    const ok = Array.isArray(at) && at.length === 5 && typeof at[0] === 'string' && at[0].length <= 200 && Number.isInteger(at[1]) && PART.test(at[2]) && VOICE_ID.test(at[3]) && Number.isInteger(at[4]);
    return ok ? at : null;
  } catch {
    return null;
  }
}

// The operator's list of packs, at most PAGE a reading, of every lesson or of one lesson version.
// A summary names a pack and counts its clips. No clip list is read and the clip store is not
// touched: whether a pack's recordings are here is asked for one pack at a time (onePack).
// The order is lesson, version, story, voice, then revision with the newest first.
async function packSummaries(c) {
  const asked = (name) => c.url.searchParams.get(name);
  const where = [];
  const values = [];
  if (asked('lesson') !== null || asked('version') !== null) {
    const version = Number(asked('version'));
    if (asked('lesson') === null || asked('lesson').length > 200 || !/^[1-9][0-9]{0,6}$/.test(asked('version') ?? '')) throw new HttpError(400, 'invalid_request');
    where.push('p.lesson_id = ? AND p.version = ?');
    values.push(asked('lesson'), version);
  }
  if (asked('cursor') !== null) {
    const at = cursorOf(asked('cursor'));
    if (!at) throw new HttpError(400, 'invalid_request');
    where.push('((p.lesson_id, p.version, p.story_id, p.voice_id) > (?, ?, ?, ?) OR ((p.lesson_id, p.version, p.story_id, p.voice_id) = (?, ?, ?, ?) AND p.revision < ?))');
    values.push(...at.slice(0, 4), ...at.slice(0, 4), at[4]);
  }
  const rows = await shared(c.db).all(
    `SELECT ${SUMMARY_COLUMNS} FROM story_voice_pack p LEFT JOIN library_lesson l ON l.lesson_id = p.lesson_id AND l.version = p.version
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY p.lesson_id, p.version, p.story_id, p.voice_id, p.revision DESC LIMIT ${PAGE + 1}`, ...values);
  const page = rows.slice(0, PAGE);
  const last = page.at(-1);
  return {
    packs: page.map((row) => ({
      lessonId: row.lesson_id, version: row.version, identity: row.lesson_sha256, storyId: row.story_id, voiceId: row.voice_id, revision: row.revision,
      state: row.state, displayName: row.display_name, listenedBy: row.listened_by, listenedOn: row.listened_on,
      clipCount: row.clip_count, forThisIdentity: row.lesson_now === row.lesson_sha256, ...times(row),
    })),
    // What this start could not take in (tools/lib/story-media-local.mjs). Always a list.
    importProblems: c.env.storyPackImportProblems ?? [],
    ...(rows.length > PAGE ? { next: b64url(utf8(JSON.stringify([last.lesson_id, last.version, last.story_id, last.voice_id, last.revision]))) } : {}),
  };
}

// One pack in full, and whether each of its recordings is in the clip store: at most 40 looks.
// "This server has no clip store" and "a recording is not here" are different answers.
async function onePack(c) {
  const asked = (name) => c.url.searchParams.get(name) ?? '';
  const whole = /^[1-9][0-9]{0,6}$/;
  if (asked('lesson') === '' || asked('lesson').length > 200 || !whole.test(asked('version')) || !PART.test(asked('story')) || !VOICE_ID.test(asked('voice')) || !whole.test(asked('revision'))) throw new HttpError(400, 'invalid_request');
  const row = await shared(c.db).first(
    `SELECT p.*, l.sha256 AS lesson_now FROM story_voice_pack p LEFT JOIN library_lesson l ON l.lesson_id = p.lesson_id AND l.version = p.version
      WHERE p.lesson_id = ? AND p.version = ? AND p.story_id = ? AND p.voice_id = ? AND p.revision = ?`,
    asked('lesson'), Number(asked('version')), asked('story'), asked('voice'), Number(asked('revision')));
  if (!row) throw new HttpError(404, 'not_found');
  const pack = describePack(row);
  let store = { available: false };
  if (c.env.storyMedia) {
    const missing = [];
    for (const clip of pack.clips) {
      const bytes = await c.env.storyMedia.get(clip.sha256);
      if (!(bytes instanceof Uint8Array) || bytes.length !== clip.bytes) missing.push(clip.clipId);
    }
    store = { available: true, missing, missingCount: missing.length };
  }
  return { pack: { ...pack, clipCount: pack.clips.length, forThisIdentity: row.lesson_now === row.lesson_sha256, ...times(row) }, store };
}

export function registerStoryMedia({ route, PARENT, STUDENT, OPERATOR }) {
  const MEDIA = 'story-media/:lesson/v:version/:identity/:voice/r:revision/:file';
  // A child: the lesson is theirs now, approved and not stopped, and still released (child-lessons.js).
  route('GET', `/api/student/${MEDIA}`, STUDENT, async (c) => {
    const { familyId, childId } = c.session;
    c.q = scoped(c.db, { familyId, childId });
    return sendClip(c, await openRow(c));
  });
  // A parent: any released lesson version, by its identity, to hear it before approving it.
  route('GET', `/api/parent/${MEDIA}`, PARENT, async (c) => sendClip(c, await releasedLessonRow(c)));

  route('GET', '/api/operator/story-packs', OPERATOR, packSummaries);
  route('GET', '/api/operator/story-packs/one', OPERATOR, onePack);
  route('POST', '/api/operator/story-packs/release', OPERATOR, releasePack);
  route('POST', '/api/operator/story-packs/withdraw', OPERATOR, withdrawPack);
}
