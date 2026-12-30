// Lesson Format 2, the API's part (FORMAT2-IMPL-API-AND-AUDIO): the recordings of a story. A voice
// pack is taken in only if it is signed and says the lesson's own words; a clip is sent only at
// the address that names the released revision and the clip's own SHA-256, only to who may hear
// it, whole or in part, and never to be kept. No recording here is real: a clip is invented bytes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LESSON, L, STORIES, storyWorld, scene, stop, rows, reply, sha, voicePack, releasePack, withdrawPack, fetchBytes, stranger, importStoryLesson, mediaStore, signer,
} from './format2-world.mjs';
import { withdraw, release } from '../helpers/lesson-library.mjs';
import { memoryDatabase, config as baseConfig } from '../helpers/direct.mjs';
import { ingestVoicePack, rangeOf, DEFAULT_VOICE } from '../../api/src/story-media.js';
import { validateConfig } from '../../api/src/config.js';

const ok = (res) => { assert.equal(res.status, 200, JSON.stringify(res.json)); return res.json; };
const packs = (db) => rows(db, 'SELECT story_id, voice_id, revision, state FROM story_voice_pack ORDER BY story_id, voice_id, revision');
const take = (world, made) => ingestVoicePack(world.db, world.keys.config, made.pack, 5);
const names = ({ lessonId, version, storyId, voiceId, revision }) => ({ lessonId, version, storyId, voiceId, revision });
const urlOf = async (child, query = '') => ok(await scene(child, 'gears', query)).scene.narration.clipUrl;

test('F2-M1: a voice pack is taken in only if it is signed, is for these lesson files, and each clip\'s caption and spoken form are the lesson\'s own', async () => {
  const world = await storyWorld();
  const { db, keys, folder } = world;
  const refused = async (why, options, config = keys.config) => assert.match(String(await ingestVoicePack(db, config, voicePack(keys, folder, options).pack, 5)), why);
  const clip = (pack, id) => pack.clips.find((c) => c.clipId === id);

  await refused(/no key to check/, {}, baseConfig);
  await refused(/signature/, {}, signer().config);
  await refused(/signature/, { afterSigning: (p) => { p.clips[0].sha256 = sha('other bytes'); } });
  await refused(/signature/, { afterSigning: (p) => { p.revision = 2; } });
  await refused(/signature/, { afterSigning: (p) => { p.voiceId = 'am_adam'; } });
  await refused(/signature/, { afterSigning: (p) => { p.storyId = 'crate'; } });
  await refused(/signature/, { afterSigning: (p) => { clip(p, 'scene-2').spokenText = 'TEST OTHER WORDS'; } });
  await refused(/other lesson files/, { change: (p) => { p.identity = sha('other files'); } });
  await refused(/other lesson files/, { change: (p) => { p.version = 2; } });
  await refused(/no story/, { change: (p) => { p.storyId = 'nowhere'; } });
  await refused(/caption is not the lesson's approved words/, { change: (p) => { clip(p, 'scene-1').script = 'TEST SCENE 1: my bench is full!'; } });
  // The spoken form is held to the lesson's spoken form, not to the caption: "46" is said "forty-six".
  await refused(/spoken form is not the lesson's approved spoken form/, { change: (p) => { clip(p, 'scene-2').spokenText = clip(p, 'scene-2').script; } });
  await refused(/spoken form/, { change: (p) => { clip(p, 'scene-1').spokenText = 'TEST SCENE 1: my bench is, uh, empty!'; } });
  await refused(/not exactly the story's scenes and hints/, { change: (p) => { p.clips.pop(); } });
  await refused(/not exactly the story's scenes and hints/, { change: (p) => { p.clips.push({ ...p.clips[0], clipId: 'extra' }); } });
  await refused(/twice/, { change: (p) => { p.clips.push({ ...p.clips[0] }); } });
  for (const change of [(p) => { p.voiceId = 'Heart'; }, (p) => { p.revision = 0; }, (p) => { p.clips[0].sha256 = 'abc'; }, (p) => { p.clips[0].bytes = 2_000_000; }, (p) => { p.clips = []; }, (p) => { p.displayName = ''; }]) {
    await refused(/not a voice pack/, { change });
  }
  assert.deepEqual(packs(db), []);

  const made = voicePack(keys, folder);
  assert.deepEqual(made.pack.clips.map((c) => c.clipId), ['scene-1', 'scene-2', 'scene-2-hint', 'scene-3', 'scene-3-hint', 'scene-4', 'calm']);
  assert.notEqual(clip(made.pack, 'scene-2').script, clip(made.pack, 'scene-2').spokenText);
  assert.equal(await take(world, made), null);
  assert.equal(await take(world, made), null, 'the same pack again is the same pack');
  assert.match(String(await take(world, voicePack(keys, folder, { take: 'take 2' }))), /new revision number/);
  assert.deepEqual(packs(db), [{ story_id: 'gears', voice_id: 'af_heart', revision: 1, state: 'draft' }]);
  // A story whose lesson writes its clips with the story's prefix is the same story.
  assert.equal(await take(world, voicePack(keys, folder, { storyId: 'crate' })), null);
  assert.deepEqual(voicePack(keys, folder, { storyId: 'crate' }).pack.clips.map((c) => c.clipId), ['scene-1', 'scene-1-hint', 'scene-2']);
  // What is held never changes, and is never deleted.
  assert.throws(() => db.sqlite.prepare("UPDATE story_voice_pack SET clips = '[]'").run(), /never changes/);
  assert.throws(() => db.sqlite.prepare('DELETE FROM story_voice_pack').run(), /never deleted/);
});

test('F2-M2: a pack is released only once a person has listened and every clip is here with the bytes it names; until then the story shows captions', async () => {
  const world = await storyWorld();
  const { db, desk, store, keys, folder, a, parent } = world;
  const before = ok(await scene(a));
  assert.deepEqual([before.clipsPending, before.voiceId, before.scene.narration.clipUrl], [true, null, null]);

  const unheard = voicePack(keys, folder, { voiceId: 'am_adam', listened: false });
  assert.equal(await take(world, unheard), null);
  for (const bytes of unheard.media.values()) store.put(bytes);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(unheard.pack))), [409, 'not_listened']);
  assert.throws(() => db.sqlite.prepare("UPDATE story_voice_pack SET state = 'released' WHERE voice_id = 'am_adam'").run(), /only after a person has listened/);

  const made = voicePack(keys, folder);
  assert.equal(await take(world, made), null);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(made.pack))), [409, 'clip_missing']);
  for (const [id, bytes] of made.media) if (id !== 'scene-3') store.put(bytes);
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(made.pack))), [409, 'clip_missing']);
  // Bytes of the right length that are not the clip, kept under the clip's name.
  store.held.set(sha(made.media.get('scene-3')), Uint8Array.from(made.media.get('scene-3'), (x) => x ^ 1));
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', names(made.pack))), [409, 'clip_missing']);
  assert.equal(ok(await scene(a)).clipsPending, true, 'a draft pack plays nothing');
  store.put(made.media.get('scene-3'));
  assert.deepEqual(reply(await desk.post('/api/operator/story-packs/release', { ...names(made.pack), revision: 9 })), [404, 'not_found']);
  assert.deepEqual(reply(await a.post('/api/operator/story-packs/release', names(made.pack))), [401, 'not_signed_in'], 'a child is no operator');
  assert.deepEqual(reply(await parent.post('/api/operator/story-packs/release', names(made.pack))), [401, 'not_signed_in'], 'nor is a parent');
  const released = ok(await desk.post('/api/operator/story-packs/release', names(made.pack)));
  assert.deepEqual([released.state, released.changed], ['released', true]);
  assert.equal(ok(await desk.post('/api/operator/story-packs/release', names(made.pack))).changed, false);

  const after = ok(await scene(a));
  assert.deepEqual([after.clipsPending, after.voiceId], [false, 'af_heart']);
  assert.equal(after.scene.narration.clipUrl, `/api/student/story-media/${L}/v1/${folder.identity}/af_heart/r1/gears.scene-1.${sha(made.media.get('scene-1'))}.mp3`);
  assert.deepEqual(ok(await a.get(STORIES)).stories.map((s) => s.voices), [[{ voiceId: 'af_heart', displayName: 'TEST VOICE' }], []]);
  assert.equal(ok(await scene(a, 'crate')).clipsPending, true, 'the other story has no recording yet');
  const listed = ok(await desk.get('/api/operator/story-packs')).packs;
  assert.deepEqual(listed.map((p) => [p.storyId, p.voiceId, p.revision, p.state, p.listenedBy]), [['gears', 'af_heart', 1, 'released', 'TEST LISTENER'], ['gears', 'am_adam', 1, 'draft', null]]);
});

test('F2-M3: a clip is sent whole or in part as audio that is not to be kept; a part that is not in the file is its own answer', async () => {
  const world = await storyWorld();
  const made = await releasePack(world, voicePack(world.keys, world.folder));
  const whole = made.media.get('scene-1');
  const url = await urlOf(world.a);
  const full = await fetchBytes(world.a, url);
  assert.equal(full.status, 200);
  assert.deepEqual([...full.bytes], [...whole]);
  assert.deepEqual(['content-type', 'cache-control', 'accept-ranges', 'content-length', 'content-range', 'x-content-type-options'].map((h) => full.headers.get(h)), ['audio/mpeg', 'private, no-store', 'bytes', '300', null, 'nosniff']);

  const part = async (range) => { const res = await fetchBytes(world.a, url, { range }); return [res.status, res.headers.get('content-range'), res.headers.get('content-length'), res.headers.get('cache-control'), [...res.bytes]]; };
  assert.deepEqual(await part('bytes=0-1'), [206, 'bytes 0-1/300', '2', 'private, no-store', [...whole.subarray(0, 2)]]);
  assert.deepEqual(await part('bytes=100-'), [206, 'bytes 100-299/300', '200', 'private, no-store', [...whole.subarray(100)]]);
  assert.deepEqual(await part('bytes=-50'), [206, 'bytes 250-299/300', '50', 'private, no-store', [...whole.subarray(250)]]);
  assert.deepEqual(await part('bytes=290-5000'), [206, 'bytes 290-299/300', '10', 'private, no-store', [...whole.subarray(290)]]);
  assert.deepEqual(await part('bytes=0-299'), [206, 'bytes 0-299/300', '300', 'private, no-store', [...whole]]);
  for (const range of ['bytes=300-', 'bytes=5000-6000', 'bytes=20-10', 'bytes=-0']) assert.deepEqual(await part(range), [416, 'bytes */300', null, 'private, no-store', []], range);
  // Forms this server does not serve in parts are answered whole, never refused.
  for (const range of ['bytes=0-1, 5-6', 'items=0-1', 'bytes=-', 'nonsense']) assert.deepEqual((await part(range)).slice(0, 3), [200, null, '300'], range);
  // A clip that is not there is "not found", which a part out of range never is.
  const missing = await fetchBytes(world.a, url.replace('gears.scene-1.', 'gears.scene-9.'), { range: 'bytes=5000-' });
  assert.equal(missing.status, 404);

  assert.deepEqual([rangeOf(null, 10), rangeOf('bytes=2-4', 10), rangeOf('bytes=-3', 10), rangeOf('bytes=10-', 10), rangeOf('bytes=0-0', 0)], [null, { start: 2, end: 4 }, { start: 7, end: 9 }, false, false]);
});

test('F2-M4: who is asking and what is released are checked on every request, whole or part', async () => {
  const world = await storyWorld();
  const { desk, parent, a, b, ada, folder } = world;
  const made = await releasePack(world, voicePack(world.keys, world.folder));
  const url = await urlOf(a);
  const both = async (client, address) => [(await fetchBytes(client, address)).status, (await fetchBytes(client, address, { range: 'bytes=0-9' })).status];
  assert.deepEqual(await both(a, url), [200, 206]);
  assert.deepEqual(await both(b, url), [200, 206], 'the brother has the lesson too');

  assert.deepEqual(await both(stranger(world), url), [401, 401]);
  assert.deepEqual(await both(parent, url), [403, 403], 'a parent uses the parent\'s address');
  const elsewhere = stranger(world);
  elsewhere.origin = 'https://evil.example';
  elsewhere.cookies = a.cookies;
  assert.deepEqual(await both(elsewhere, url), [403, 403], 'a page on another site is refused');
  const noOrigin = stranger(world);
  noOrigin.origin = null;
  noOrigin.cookies = a.cookies;
  assert.deepEqual(await both(noOrigin, url), [200, 206], 'an audio element sends the cookie and no Origin');

  // Every part of the address is held to what is released now.
  const digest = sha(made.media.get('scene-1'));
  const other = sha(made.media.get('scene-2'));
  for (const [what, wrong] of [
    ['another identity', url.replace(folder.identity, sha('other files'))],
    ['another revision', url.replace('/r1/', '/r2/')],
    ['another voice', url.replace('/af_heart/', '/am_adam/')],
    ['another clip\'s bytes under this clip\'s name', url.replace(digest, other)],
    ['this clip\'s bytes under another clip\'s name', url.replace('gears.scene-1.', 'gears.scene-2.')],
    ['another story', url.replace('gears.scene-1.', 'crate.scene-1.')],
    ['another version', url.replace('/v1/', '/v2/')],
    ['no story prefix', url.replace('gears.scene-1.', 'scene-1.')],
    ['another file type', url.replace('.mp3', '.wav')],
  ]) assert.deepEqual(await both(a, wrong), [404, 404], what);

  // Another family's child, who has the same lesson, may hear it; a child of a family that does not have it may not.
  const family2 = await world.otherFamily();
  assert.deepEqual(await both(family2.student, url), [200, 206]);
  assert.equal((await stop(family2.parent, family2.children[0])).status, 200);
  assert.deepEqual(await both(family2.student, url), [404, 404]);

  // Stopped for one child: at once, for whole and part; the other child still hears it.
  assert.equal((await stop(parent, ada)).status, 200);
  assert.deepEqual(await both(a, url), [404, 404]);
  assert.deepEqual(await both(b, url), [200, 206]);
  // The bytes leave the store: nothing is sent, and it is "not found", not an error.
  const kept = world.store.held.get(digest);
  world.store.held.delete(digest);
  assert.deepEqual(await both(b, url), [404, 404]);
  world.store.held.set(digest, kept.subarray(0, 200));
  assert.deepEqual(await both(b, url), [404, 404], 'bytes of another length are not the clip');
  world.store.held.set(digest, kept);
  // The lesson is withdrawn: nobody hears it.
  assert.deepEqual(reply(await withdraw(desk)), [200, null]);
  assert.deepEqual(await both(b, url), [404, 404]);
});

test('F2-M5: a recording that is replaced stops answering at its old address, though the lesson is the same', async () => {
  const world = await storyWorld();
  const { db, a, folder } = world;
  const first = await releasePack(world, voicePack(world.keys, folder));
  const old = await urlOf(a);
  assert.equal((await fetchBytes(a, old)).status, 200);

  const second = await releasePack(world, voicePack(world.keys, folder, { revision: 2, take: 'take 2' }));
  assert.deepEqual(packs(db), [{ story_id: 'gears', voice_id: 'af_heart', revision: 1, state: 'withdrawn' }, { story_id: 'gears', voice_id: 'af_heart', revision: 2, state: 'released' }]);
  const now = await urlOf(a);
  assert.notEqual(now, old);
  assert.equal(now, `/api/student/story-media/${L}/v1/${folder.identity}/af_heart/r2/gears.scene-1.${sha(second.media.get('scene-1'))}.mp3`);
  assert.deepEqual([(await fetchBytes(a, old)).status, (await fetchBytes(a, old, { range: 'bytes=0-9' })).status], [404, 404], 'the old recording is still in the store and is not sent');
  assert.ok(world.store.held.has(sha(first.media.get('scene-1'))));
  assert.deepEqual([...(await fetchBytes(a, now)).bytes], [...second.media.get('scene-1')]);
  // The new revision with the old clip's bytes named, and the old revision with the new: neither.
  assert.equal((await fetchBytes(a, now.replace(sha(second.media.get('scene-1')), sha(first.media.get('scene-1'))))).status, 404);
  assert.equal((await fetchBytes(a, old.replace('/r1/', '/r2/'))).status, 404);
  assert.throws(() => db.sqlite.prepare("UPDATE story_voice_pack SET state = 'released' WHERE revision = 1").run(), /never back/);
  assert.throws(() => db.sqlite.prepare("INSERT INTO story_voice_pack SELECT lesson_id, version, lesson_sha256, story_id, voice_id, 3, 'released', display_name, listened_by, listened_on, clips, signature, ingested_at, released_at, NULL FROM story_voice_pack WHERE revision = 2").run(), /UNIQUE/, 'there are never two released recordings of one story in one voice');

  assert.deepEqual(reply(await withdrawPack(world, second)), [200, null]);
  assert.equal((await fetchBytes(a, now)).status, 404);
  const quiet = ok(await scene(a));
  assert.deepEqual([quiet.clipsPending, quiet.scene.narration.clipUrl, quiet.scene.narration.text], [true, null, 'TEST SCENE 1: my bench is empty!'], 'the story goes back to captions');
  assert.deepEqual(reply(await world.desk.post('/api/operator/story-packs/release', { lessonId: LESSON, version: 1, storyId: 'gears', voiceId: 'af_heart', revision: 2 })), [409, 'pack_withdrawn']);
});

test('F2-M6: the voice asked for is played if it is released, else the default voice, else the one there is', async () => {
  const world = await storyWorld();
  const { a, folder, keys } = world;
  await releasePack(world, voicePack(keys, folder, { voiceId: 'bm_george', displayName: 'TEST VOICE GEORGE' }));
  const voiceOf = async (query) => ok(await scene(a, 'gears', query)).voiceId;
  assert.equal(await voiceOf(''), 'bm_george', 'the only voice there is');
  await releasePack(world, voicePack(keys, folder, { voiceId: DEFAULT_VOICE }));
  await releasePack(world, voicePack(keys, folder, { voiceId: 'am_adam', displayName: 'TEST VOICE ADAM' }));
  assert.deepEqual([await voiceOf(''), await voiceOf('?voice=am_adam'), await voiceOf('?voice=bm_george'), await voiceOf('?voice=zz_nobody'), await voiceOf('?voice=../../x')], ['af_heart', 'am_adam', 'bm_george', 'af_heart', 'af_heart']);
  assert.match(await urlOf(a, '?voice=am_adam'), /\/am_adam\/r1\/gears\.scene-1\./);
  assert.deepEqual(ok(await a.get(STORIES)).stories[0].voices.map((v) => v.voiceId), ['af_heart', 'am_adam', 'bm_george']);
  // The hint and the calm line come in the same voice as the scene.
  ok(await a.post(`${STORIES}/gears/next`, { sceneId: 'scene-1' }));
  let res;
  for (let i = 0; i < 3; i += 1) res = ok(await a.post(`${STORIES}/gears/answer?voice=am_adam`, { tryId: crypto.randomUUID(), sceneId: 'scene-2', answer: { number: 1 } }));
  assert.match(res.scene.help.hint.clipUrl, /\/am_adam\/r1\/gears\.scene-2-hint\.[0-9a-f]{64}\.mp3$/);
  assert.match(res.scene.help.calmLine.clipUrl, /\/am_adam\/r1\/gears\.calm\.[0-9a-f]{64}\.mp3$/);
  assert.equal((await fetchBytes(a, res.scene.help.hint.clipUrl)).status, 200);
});

test('F2-M7: a parent hears a released lesson\'s story at the parent\'s address, by the same checks, before approving it', async () => {
  const world = await storyWorld();
  const { desk, parent, a, folder } = world;
  const made = await releasePack(world, voicePack(world.keys, folder));
  const preview = ok(await parent.get(`/api/parent/lesson-library/${L}/1/stories`));
  const [gears] = preview.stories;
  assert.deepEqual([gears.clipsPending, gears.voiceId, gears.voices], [false, 'af_heart', [{ voiceId: 'af_heart', displayName: 'TEST VOICE', revision: 1, listenedBy: 'TEST LISTENER', listenedOn: '2026-12-29' }]]);
  const url = gears.scenes[1].miss.narration.clipUrl;
  assert.equal(url, `/api/parent/story-media/${L}/v1/${folder.identity}/af_heart/r1/gears.scene-2-hint.${sha(made.media.get('scene-2-hint'))}.mp3`);
  const heard = await fetchBytes(parent, url);
  assert.deepEqual([heard.status, heard.headers.get('cache-control'), [...heard.bytes]], [200, 'private, no-store', [...made.media.get('scene-2-hint')]]);
  assert.equal((await fetchBytes(parent, url, { range: 'bytes=0-9' })).status, 206);
  assert.equal((await fetchBytes(parent, url, { range: 'bytes=900-' })).status, 416);
  // A family that has not been given the lesson may still hear a released one: that is how it is chosen.
  const newcomer = await world.otherFamily();
  assert.equal((await fetchBytes(newcomer.parent, url)).status, 200);

  assert.equal((await fetchBytes(a, url)).status, 403, 'a child does not use the parent\'s address');
  assert.equal((await fetchBytes(stranger(world), url)).status, 401);
  assert.equal((await fetchBytes(parent, url.replace(folder.identity, sha('other files')))).status, 404);
  assert.equal((await fetchBytes(parent, url.replace('/r1/', '/r2/'))).status, 404);
  assert.deepEqual(reply(await withdraw(desk)), [200, null]);
  assert.deepEqual([(await fetchBytes(parent, url)).status, (await fetchBytes(parent, url, { range: 'bytes=0-9' })).status], [404, 404], 'a withdrawn lesson is not heard');
});

test('F2-M8: a pack recorded for a draft\'s files is not played once those files change, and a server with no clip store plays captions', async () => {
  const db = memoryDatabase({ library: 'empty' });
  const keys = signer();
  const first = await importStoryLesson(db);
  const made = voicePack(keys, first);
  assert.equal(await ingestVoicePack(db, keys.config, made.pack, 5), null);
  // The draft is brought in again with other words: its identity is another.
  const second = await importStoryLesson(db, { changeStories: (stories) => { stories[0].scenes[0].narration.text = 'TEST SCENE 1: other words.'; return stories; } });
  assert.notEqual(second.identity, first.identity);
  assert.match(String(await ingestVoicePack(db, keys.config, voicePack(keys, first, { revision: 2 }).pack, 5)), /other lesson files/);
  assert.throws(() => db.sqlite.prepare("UPDATE story_voice_pack SET state = 'released'").run(), /for the lesson files it was recorded for/);

  const world = await storyWorld();
  await releasePack(world, voicePack(world.keys, world.folder));
  const url = await urlOf(world.a);
  delete world.a.env.storyMedia;
  assert.equal((await fetchBytes(world.a, url)).status, 404);
  assert.deepEqual(reply(await world.desk.post('/api/operator/story-packs/withdraw', { lessonId: LESSON, version: 1, storyId: 'gears', voiceId: 'af_heart', revision: 1 })), [200, null]);
  void release;
});

test('F2-M9: the pack key is a setting that is checked when the server starts', () => {
  const base = { SITE_ORIGINS: 'http://localhost:8090' };
  assert.equal(validateConfig(base).storyPackKey, null);
  const key = signer().config.storyPackKey;
  assert.equal(validateConfig({ ...base, STORY_PACK_KEY: key }).storyPackKey, key);
  for (const bad of ['abc', `${key}=`, key.slice(1), `${key}A`]) assert.throws(() => validateConfig({ ...base, STORY_PACK_KEY: bad }), /STORY_PACK_KEY/);
  void mediaStore;
});
