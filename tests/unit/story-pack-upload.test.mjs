// Only temporary TEST lessons, inert MP3 frame envelopes and ephemeral keys.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, webcrypto } from 'node:crypto';
import {
  existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync,
  rmSync, statSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { baseLesson, renderPages } from '../helpers/lesson-fixture.mjs';
import { identityOf, readFolder } from '../../tools/lesson/folder.mjs';
import { signatureInput } from '../../tools/story-pack-upload.mjs';

const tool = fileURLToPath(new URL('../../tools/story-pack-upload.mjs', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const load = file => JSON.parse(readFileSync(file));
const save = (file, value) => writeFileSync(file, JSON.stringify(value));
const id = dir => identityOf(readFolder(dir).files);

function signer() {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  return { pem: privateKey.export({ format: 'pem', type: 'pkcs8' }), pub: publicKey.export({ format: 'jwk' }).x };
}

function story(id, prefix) {
  const say = (clip, text) => ({ speaker: 'guide', clip: prefix + clip, text });
  const art = { backdrop: 'backdrop', layers: ['guideIdle'], description: 'A robot rolls two gears over to a cart.' };
  return {
    id, title: 'The cart', skill: 'TEST skill', namedIdea: 'two-step pattern', grownupTip: 'Move one gear at a time.',
    scenes: [{
      id: 'scene-1', art, narration: { ...say('scene-1', 'I have 2 gears. Can you find one more?'),
        spoken: 'I have two gears. Can you find one more?' },
      action: { kind: 'question', questionId: 'story-gears' },
      miss: { art, narration: say('scene-1-hint', 'Let’s move a gear.'), pictureAfterMiss: 'A tray lights up.',
        pictureThatStays: 'The tray stays beside the cart.', labels: ['Cart', 'Tray'], childCanMove: 'Slide gears onto the tray.' },
    }, {
      id: 'scene-2', art, narration: say('scene-2', 'You found a two-step pattern!'),
      action: { kind: 'continue', label: 'Go to practice' },
    }],
    calmLine: say('calm', 'Take all the time you need. Now you can move things in the picture.'),
  };
}

function fixture(t, { multiple = false, spanish = false, catalog = ['af_heart', 'am_michael'] } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-story-upload-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'v3'), baseline = path.join(root, 'v2');
  const pack = path.join(root, 'recordings'), out = path.join(root, 'stage');
  const { lesson, key } = baseLesson();
  if (spanish) {
    lesson.subject = 'spanish';
    lesson.standard = 'spanish/WL.K12.NM.3.1';
    lesson.lessonId = key.lessonId = 'grade-2/spanish/test-lesson';
    catalog = ['ef_dora'];
  }
  mkdirSync(baseline);
  save(path.join(baseline, 'lesson.json'), { ...lesson, version: 2 });
  delete lesson.themeExempt;
  delete lesson.video;
  lesson.format = key.format = 2;
  lesson.version = key.version = 3;
  lesson.cartoon = null;
  lesson.theme = { themeId: 'robots-and-inventors', version: 1,
    manifestSha256: sha(readFileSync(new URL('../../assets/themes/robots-and-inventors/v1/theme.json', import.meta.url))) };
  const covers = [...Object.values(lesson.worksheet).flat(), 'check-pool', 'c-m1', 'c-w1', 'c-f1'];
  lesson.teaching = {
    goal: [{ id: 'goal', kind: 'text', text: 'Find the pattern.' }],
    teach: [{ id: 'idea', kind: 'text', text: 'Group the gears.', covers }],
    worked: [{ id: 'example', kind: 'step', text: 'Put five gears on a tray.' }],
  };
  lesson.questions.push({ id: 'story-gears', type: 'number-entry', prompt: 'How many gears are now on the tray?', data: { maxDigits: 2 } });
  key.entries['story-gears'] = { answer: { is: 3 }, explanation: 'Two and one make three.' };
  lesson.stories = multiple ? [story('cart', 'cart.'), story('tray', 'tray.')] : [story('cart', '')];
  mkdirSync(path.join(dir, 'print'), { recursive: true });
  save(path.join(dir, 'lesson.json'), lesson);
  save(path.join(dir, 'key.json'), key);
  for (const [name, bytes] of Object.entries(renderPages({ lesson, key }))) writeFileSync(path.join(dir, name), bytes);
  const identity = id(dir);
  for (const s of lesson.stories) {
    const folder = multiple ? path.join(pack, s.id) : pack;
    const voices = catalog.map((voiceId, index) => {
      mkdirSync(path.join(folder, 'audio', voiceId), { recursive: true });
      const lines = [s.scenes[0].narration, s.scenes[0].miss.narration, s.scenes[1].narration, s.calmLine];
      const clips = lines.map(({ clip, text, spoken }, i) => {
        const data = Buffer.alloc(192 * 10, i);
        for (let n = 0; n < 10; n++) data.writeUInt32BE(0xfff384c0, 192 * n);
        const file = `audio/${voiceId}/${clip}.mp3`;
        writeFileSync(path.join(folder, file), data);
        return { id: clip, file, script: text, spokenText: spoken ?? text, sha256: sha(data), masterSha256: sha('TEST'),
          bytes: data.length, durationMs: 240, sampleRate: 24000, channels: 1, scriptApprovedBy: 'owner' };
      });
      return { voiceId, kokoroVoice: voiceId, revision: index + 1, displayName: 'Test voice ' + (index + 1),
        speed: 1, listenedBy: 'TEST', listenedOn: '2026-12-29', clips: clips.reverse() };
    });
    save(path.join(folder, 'narration-manifest.json'), {
      schema: 2, lessonId: lesson.lessonId, version: 3, identity, storyId: s.id, defaultVoice: catalog[0],
      engine: 'kokoro', kokoroVersion: 'test', modelSha256: sha('model'), lexiconSha256: sha('lexicon'),
      generatedOn: '2026-12-28', clipsPending: false, voices,
    });
  }
  const manifest = path.join(pack, multiple ? 'cart' : '', 'narration-manifest.json');
  return { root, dir, baseline, pack, identity, lesson, out, manifest, ...signer() };
}

function run(f, mode, { input = mode === 'stage' ? f.pem : '', extra = [], error, preload } = {}) {
  const args = [...(preload ? ['--import', preload] : []), tool, mode, f.dir, '--identity', f.identity, '--voice-pack', f.pack];
  if (mode !== 'check') args.push('--out', f.out, '--public-key', f.pub);
  if (f.explicitBaseline) args.push('--baseline', f.explicitBaseline);
  if ((mode === 'verify' || mode === 'install') && f.stageSha256) args.push('--stage-sha256', f.stageSha256);
  const result = spawnSync(process.execPath, [...args, ...extra], { input, encoding: 'utf8', timeout: 20000, cwd: f.root });
  assert.ifError(result.error);
  const { status, stdout, stderr } = result;
  assert.ok(!(stdout + stderr).includes('PRIVATE KEY-----'));
  if (error) {
    assert.equal(status, 1, stderr);
    assert.equal(stdout, '');
    assert.match(stderr, error);
  } else {
    assert.equal(status, 0, stderr);
    const summary = JSON.parse(stdout);
    if (mode === 'stage') f.stageSha256 = summary.stageSha256;
    return summary;
  }
}

test('check is read-only and stage emits only recorded voices with deduplicated R2 objects', t => {
  const f = fixture(t);
  const before = sha(readFileSync(f.manifest));
  const checked = run(f, 'check');
  assert.deepEqual(checked, { mode: 'check', identity: f.identity, stories: 1, drafts: 2, objects: 4, clips: 8 });
  assert.ok(!existsSync(f.out));
  const result = run(f, 'stage');
  assert.deepEqual(run(f, 'verify'), { ...result, mode: 'verify' });
  assert.equal(id(f.dir), f.identity);
  assert.equal(sha(readFileSync(f.manifest)), before);
  const index = path.join(f.out, 'stage.json');
  assert.equal(result.stageSha256, sha(readFileSync(index)));
  const { manifests, objects, drafts } = load(index);
  assert.deepEqual(manifests, [{ storyId: 'cart', sha256: before }]);
  assert.deepEqual(readdirSync(f.out).sort(), ['clips', 'ingest', 'stage.json']);
  assert.equal(objects.length, 4);
  for (const obj of objects) {
    assert.equal(obj.key, 'clips/' + obj.sha256 + '.mp3');
    assert.equal(obj.contentType, 'audio/mpeg');
    const bytes = readFileSync(path.join(f.out, obj.key));
    assert.equal(sha(bytes), obj.sha256);
    assert.equal(bytes.length, obj.bytes);
  }
  assert.deepEqual(drafts.map(d => d.path), ['ingest/cart.af_heart.r1.json', 'ingest/cart.am_michael.r2.json']);
  for (const d of drafts) assert.equal(sha(readFileSync(path.join(f.out, d.path))), d.sha256);
  assert.deepEqual(run({ ...f, out: path.join(f.root, 'again') }, 'stage'), result);
});

test('two stories sign local ids in spoken order, verified independently using WebCrypto', async t => {
  const f = fixture(t, { multiple: true });
  const result = run(f, 'stage');
  assert.deepEqual(result, { mode: 'stage', identity: f.identity, stories: 2, drafts: 4, objects: 4, clips: 16,
    stageSha256: sha(readFileSync(path.join(f.out, 'stage.json'))) });
  const publicKey = await webcrypto.subtle.importKey('raw', Buffer.from(f.pub, 'base64url'), 'Ed25519', false, ['verify']);
  for (const { path: name } of load(path.join(f.out, 'stage.json')).drafts) {
    const pack = load(path.join(f.out, name));
    const source = load(path.join(f.pack, pack.storyId, 'narration-manifest.json'));
    const voice = source.voices.find(v => v.voiceId === pack.voiceId);
    const clips = [...voice.clips].reverse().map(({ id, script, sha256, spokenText }) =>
      ({ clipId: id.split('.')[1], script, sha256, spokenText }));
    // Construct the independent sorted JSON projection explicitly.
    const expected = Buffer.from(JSON.stringify({
      clips, identity: f.identity, lessonId: f.lesson.lessonId, revision: voice.revision,
      schema: 'gek-story-voice-pack/1', storyId: source.storyId, version: 3, voiceId: voice.voiceId,
    }));
    assert.deepEqual(signatureInput(pack), expected);
    assert.equal(await webcrypto.subtle.verify('Ed25519', publicKey, Buffer.from(pack.signature, 'base64url'), expected), true);
    assert.deepEqual(pack.clips.map(c => c.clipId), ['scene-1', 'scene-1-hint', 'scene-2', 'calm']);
    assert.notEqual(pack.clips[0].script, pack.clips[0].spokenText);
    assert.equal(pack.clips[1].script, pack.clips[1].spokenText);
  }
  run(f, 'verify');
});

test('Spanish recordings stage only ef_dora', t => {
  const f = fixture(t, { spanish: true });
  assert.equal(run(f, 'stage').drafts, 1);
  assert.equal(run(f, 'verify').clips, 4);
  assert.deepEqual(readdirSync(path.join(f.out, 'ingest')), ['cart.ef_dora.r1.json']);
});

const invalid = [
  ['different lesson identity', m => { m.identity = sha('wrong'); }],
  ['different story', m => { m.storyId = 'other'; }],
  ['wrong version', m => { m.version++; }],
  ['pending pack', m => { m.clipsPending = true; }],
  ['unregistered voice', (m, v) => { v.voiceId = 'aa_intruder'; }],
  ['missing default', m => { m.voices.shift(); }],
  ['duplicate voice', m => { m.voices.push(m.voices[0]); }],
  ['unheard recording', (m, v) => { v.listenedBy = 'OWNER_PENDING'; }],
  ['unapproved clip', (m, v, c) => { delete c.scriptApprovedBy; }],
  ['zero revision', (m, v) => { v.revision = 0; }],
  ['missing master', (m, v, c) => { delete c.masterSha256; }],
  ['caption replaced by pronunciation', (m, v, c) => { c.script = c.spokenText; }],
  ['pronunciation replaced by caption', (m, v, c) => { c.spokenText = c.script; }],
  ['hint fallback changed', (m, v) => { v.clips[2].spokenText += ' '; }],
  ['missing calm line', (m, v) => { v.clips.shift(); }],
  ['duplicate id', (m, v) => { v.clips.push(v.clips[0]); }],
  ['unlisted file path', (m, v, c) => { c.file = '../v3/key.json'; }],
  ['stereo instead of mono', (m, v, c) => { c.channels = 2; }],
  ['duration outside frame tolerance', (m, v, c) => { c.durationMs += 121; }],
  ['wrong byte count', (m, v, c) => { c.bytes--; }],
  ['wrong hash', (m, v, c) => { c.sha256 = sha('wrong'); }],
  ['bad MPEG with matching hash', (m, v, c, f) => {
    const data = Buffer.alloc(c.bytes);
    writeFileSync(path.join(f.pack, c.file), data);
    c.sha256 = sha(data);
  }],
  ['extra file', (m, v, c, f) => { writeFileSync(path.join(f.pack, 'extra.mp3'), 'extra'); }],
  ['linked audio', (m, v, c, f) => {
    const file = path.join(f.pack, c.file);
    renameSync(file, path.join(f.root, 'external'));
    symlinkSync(path.join(f.root, 'external'), file);
  }],
  ['hard-linked audio', (m, v, c, f) => { linkSync(path.join(f.pack, c.file), path.join(f.root, 'external')); }],
];
for (const [reason, mutate] of invalid) test('reject before staging: ' + reason, t => {
  const f = fixture(t);
  const manifest = load(f.manifest);
  const voice = manifest.voices[1];
  mutate(manifest, voice, voice.clips.at(-1), f);
  save(f.manifest, manifest);
  run(f, 'stage', { error: /\[S1[56]\]/ });
  assert.equal(existsSync(f.out), false);
});

test('operator pins are mandatory and the tool neither signs nor writes on incorrect key material', t => {
  const f = fixture(t);
  run({ ...f, identity: sha('other') }, 'stage', { error: /approved identity/ });
  run(f, 'stage', { input: signer().pem, error: /matching Ed25519/ });
  run(f, 'stage', { input: '', error: /matching Ed25519/ });
  run(f, 'stage', { input: 'bad key', error: /matching Ed25519/ });
  run(f, 'stage', { input: generateKeyPairSync('x25519').privateKey.export({ format: 'pem', type: 'pkcs8' }), error: /matching Ed25519/ });
  run({ ...f, pub: 'invalid' }, 'stage', { error: /STORY_PACK_KEY/ });
  for (const extra of [['--identity', f.identity], ['--release'], ['--draft-unheard'], ['--private-key', 'secret'], ['--upload']]) {
    run(f, 'stage', { extra, error: /story-pack-upload/ });
  }
  assert.equal(existsSync(f.out), false);
});

test('verify rejects changed signed and unsigned fields, signatures, object bytes, index and inventory', t => {
  const f = fixture(t);
  run(f, 'stage');
  run({ ...f, pub: signer().pub }, 'verify', { error: /Invalid signature/ });
  const index = path.join(f.out, 'stage.json');
  const { drafts, objects } = load(index);
  const file = path.join(f.out, drafts[1].path);
  const raw = readFileSync(file);
  for (const mutate of [
    p => { p.revision++; }, p => { p.identity = sha('wrong'); }, p => { p.clips[0].script += '!'; },
    p => { p.clips[0].spokenText += '!'; }, p => { p.clips.reverse(); }, p => { p.clips[0].sha256 = sha('other'); },
    p => { p.signature = load(path.join(f.out, drafts[0].path)).signature; }, p => { p.signature += '='; },
    p => { p.listenedBy = 'other'; }, p => { p.clips[0].bytes++; }, p => { p.clips[0].durationMs++; },
    p => { p.displayName = 'other'; }, p => { p.state = 'released'; },
  ]) {
    const row = JSON.parse(raw);
    mutate(row);
    writeFileSync(file, JSON.stringify(row, null, 2) + '\n');
    run(f, 'verify', { error: /Draft differs|Invalid signature/ });
  }
  writeFileSync(file, raw);
  const clip = path.join(f.out, objects[0].key);
  const bytes = readFileSync(clip);
  writeFileSync(clip, Buffer.alloc(bytes.length));
  run(f, 'verify', { error: /MP3 mismatch/ });
  unlinkSync(clip);
  run(f, 'verify', { error: /Missing or extra/ });
  symlinkSync(path.join(f.pack, 'audio/af_heart/scene-1.mp3'), clip);
  run(f, 'verify', { error: /ELOOP|symbolic link/i });
  unlinkSync(clip);
  writeFileSync(clip, bytes);
  mkdirSync(path.join(f.out, 'extra'));
  run(f, 'verify', { error: /Missing or extra/ });
  rmSync(path.join(f.out, 'extra'), { recursive: true });
  run(f, 'verify');
  save(index, {});
  run(f, 'verify', { error: /index mismatch/ });
});

test('existing output, aliases into inputs and unrepresentable listening metadata fail closed', t => {
  const f = fixture(t);
  mkdirSync(f.out);
  const keep = path.join(f.out, 'preserve');
  writeFileSync(keep, 'existing');
  run(f, 'stage', { error: /EEXIST/ });
  assert.equal(readFileSync(keep, 'utf8'), 'existing');
  const alias = path.join(f.root, 'alias');
  symlinkSync(f.pack, alias, 'dir');
  for (const dir of [f.dir, f.baseline, f.pack, alias]) {
    run({ ...f, out: path.join(dir, 'stage') }, 'stage', { error: /outside the input/ });
    assert.equal(existsSync(path.join(dir, 'stage')), false);
  }
  const manifest = load(f.manifest);
  manifest.voices[0].listenedBy = 'a'.repeat(81);
  save(f.manifest, manifest);
  run(f, 'check', { error: /truncated/ });
});

test('verify pins even metadata modified in both the manifest and unsigned fields', t => {
  const f = fixture(t);
  const baseline = path.join(f.root, 'earlier');
  renameSync(f.baseline, baseline);
  const extra = ['--baseline', baseline];
  run(f, 'stage', { extra });
  run(f, 'verify', { extra });
  run({ ...f, stageSha256: null }, 'verify', { extra, error: /--stage-sha256/ });
  const index = path.join(f.out, 'stage.json');
  const stage = load(index);
  const manifest = load(f.manifest);
  const file = path.join(f.out, stage.drafts[0].path);
  const row = load(file);
  row.listenedBy = manifest.voices[0].listenedBy = 'edited reviewer';
  save(f.manifest, manifest);
  writeFileSync(file, JSON.stringify(row, null, 2) + '\n');
  stage.manifests[0].sha256 = sha(readFileSync(f.manifest));
  stage.drafts[0].sha256 = sha(readFileSync(file));
  writeFileSync(index, JSON.stringify(stage, null, 2) + '\n');
  run(f, 'verify', { extra, error: /saved digest/ });
});

// Run this on the combined sources as well as testing this branch on its
// own. There is deliberately no stub for the v6 API in the uploader branch.
const catalog = new URL('../../tools/lesson/voice-packs.mjs', import.meta.url);
if (existsSync(catalog)) test('all 40 English recordings per story share content-addressed storage', async t => {
  const { ENGLISH } = await import(catalog);
  const f = fixture(t, { multiple: true, catalog: ENGLISH });
  assert.equal(run(f, 'stage').drafts, 80);
  const result = run(f, 'verify');
  assert.equal(result.clips, 320);
  assert.equal(result.objects, 4);
});

const media = new URL('../../api/src/story-media.js', import.meta.url);
if (existsSync(media)) test('v6 ingest accepts every staged draft, is idempotent, and releases nothing', async t => {
  const { signedBytes, ingestVoicePack, releasedPacks } = await import(media);
  const { validateConfig } = await import('../../api/src/config.js');
  const { importLessonDrafts } = await import('../../api/src/lessons.js');
  const { memoryDatabase } = await import('../helpers/direct.mjs');
  const { CHECKER, checkLesson } = await import('../../tools/lesson/check.mjs');
  const f = fixture(t, { multiple: true });
  const db = memoryDatabase({ library: 'empty' });
  t.after(() => db.close());
  const config = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', STORY_PACK_KEY: f.pub });
  const result = run(f, 'stage');
  const read = checkLesson(f.dir, { release: true, voicePack: f.pack });
  assert.deepEqual(read.problems, []);
  const files = [...readFolder(f.dir).files].map(([path, bytes]) => ({ path, bytes }));
  const folder = { ...read, name: 'TEST', checker: CHECKER, sheet: 'TEST', files };
  const index = load(path.join(f.out, 'stage.json'));
  const first = load(path.join(f.out, index.drafts[0].path));
  assert.match(await ingestVoicePack(db, config, first, 1), /other lesson files/);
  assert.deepEqual(await importLessonDrafts(db, config, [folder], 2), []);
  for (const draft of index.drafts) {
    const pack = load(path.join(f.out, draft.path));
    assert.deepEqual(Buffer.from(signedBytes(pack)), signatureInput(pack));
    assert.equal(await ingestVoicePack(db, config, pack, 3), null);
    assert.equal(await ingestVoicePack(db, config, pack, 4), null);
    assert.match(await ingestVoicePack(db, config, { ...pack, revision: 99 }, 5), /signature/);
    const changed = structuredClone(pack);
    changed.clips[0].durationMs++;
    assert.match(await ingestVoicePack(db, config, changed, 6), /already held/);
  }
  const rows = db.sqlite.prepare('SELECT state, clips, signature FROM story_voice_pack').all();
  assert.equal(rows.length, result.drafts);
  assert.equal(rows.length, 4);
  for (const row of rows) {
    assert.equal(row.state, 'draft');
    const held = index.drafts.map(d => load(path.join(f.out, d.path))).find(p => p.signature === row.signature);
    assert.deepEqual(JSON.parse(row.clips), held.clips);
  }
  assert.deepEqual(await releasedPacks(db, first.lessonId, first.version, f.identity), []);
});

// Only temporary data roots. Each invocation goes through the actual CLI.
function staged(t, options) {
  const f = fixture(t, options);
  f.data = path.join(f.root, 'data');
  f.store = path.join(f.data, 'story-media');
  f.list = path.join(f.store, 'installed.json');
  run(f, 'stage');
  return f;
}
const install = (f, error, preload) => run(f, 'install', { extra: ['--data', f.data], error, preload });
const restage = (f, name, change) => {
  const source = load(f.manifest);
  change(source);
  save(f.manifest, source);
  const next = { ...f, out: path.join(f.root, name) };
  run(next, 'stage');
  return next;
};

test('install verifies before creating a store, needs its pins and cannot write inside inputs', t => {
  const f = staged(t);
  run(f, 'install', { error: /--data/ });
  run(f, 'verify', { extra: ['--data', f.data], error: /story-pack-upload/ });
  install({ ...f, stageSha256: null }, /--stage-sha256/);
  install({ ...f, stageSha256: sha('other') }, /saved digest/);
  install({ ...f, pub: signer().pub }, /signature/);
  for (const data of [f.dir, f.pack, f.out, f.baseline]) {
    install({ ...f, data }, /separate/);
    assert.equal(existsSync(path.join(data, 'story-media')), false);
  }
  const draft = path.join(f.out, load(path.join(f.out, 'stage.json')).drafts[0].path);
  save(draft, { ...load(draft), listenedBy: 'changed' });
  install(f, /differs/);
  assert.equal(existsSync(f.data), false);
});

test('install inventory preserves each signed pack and playback order, shares clips, and replays unchanged', t => {
  const f = staged(t, { multiple: true });
  const result = install(f);
  assert.equal(result.changed, true);
  assert.match(result.message, /next start/);
  const stage = f.stageSha256, dir = path.join(f.store, 'stages', stage);
  const index = load(path.join(f.out, 'stage.json'));
  assert.deepEqual(readFileSync(path.join(dir, 'stage.json')), readFileSync(path.join(f.out, 'stage.json')));
  const packs = index.drafts.map(d => {
    const original = readFileSync(path.join(f.out, d.path));
    assert.deepEqual(readFileSync(path.join(dir, d.path)), original);
    const clips = JSON.parse(original).clips.map(({ sha256, bytes }) => ({ sha256, bytes }));
    return { path: 'stages/' + stage + '/' + d.path, bytes: original.length, sha256: sha(original), clips };
  });
  assert.ok(Number.isSafeInteger(result.installedAt) && result.installedAt >= 0);
  assert.deepEqual(load(f.list), { schema: 'gek-story-media-installed/1',
    stages: [{ stage, installedAt: result.installedAt, packs }] });
  assert.equal(packs.length, 4);
  assert.equal(readdirSync(path.join(f.store, 'clips')).length, 4);
  for (const {key} of index.objects) assert.deepEqual(readFileSync(path.join(f.store, key)), readFileSync(path.join(f.out, key)));
  const inventory = () => readdirSync(f.store, { recursive: true }).sort().map(name => {
    const file = path.join(f.store, name), stat = statSync(file);
    return stat.isFile() ? [name, stat.ino, stat.mtimeMs, sha(readFileSync(file))] : [name];
  });
  const before = inventory();
  assert.deepEqual(install(f), { ...result, changed: false });
  assert.deepEqual(inventory(), before);
});

test('install keeps repeated hashes in clip order while copying each object once', t => {
  const f = staged(t, { catalog: ['af_heart'] });
  const second = restage(f, 'repeat', m => {
    const [a, b] = m.voices[0].clips;
    writeFileSync(path.join(f.pack, b.file), readFileSync(path.join(f.pack, a.file)));
    b.sha256 = a.sha256;
  });
  install(second);
  const hashes = load(f.list).stages[0].packs[0].clips.map(c => c.sha256);
  assert.equal(hashes.length, 4);
  assert.equal(hashes[2], hashes[3]);
  assert.equal(readdirSync(path.join(f.store, 'clips')).length, 3);
});

test('install refuses a conflicting revision with both stage names, accepts a new revision', t => {
  const f = staged(t);
  install(f);
  const old = readFileSync(f.list);
  const conflict = restage(f, 'conflict', m => { m.voices[0].listenedBy = 'Another listener'; });
  install(conflict, new RegExp('(?=.*' + f.stageSha256 + ')(?=.*' + conflict.stageSha256 + ')'));
  assert.deepEqual(readFileSync(f.list), old);
  assert.equal(existsSync(path.join(f.store, 'stages', conflict.stageSha256)), false);
  const next = restage(f, 'revision', m => { m.voices[0].revision++; });
  install(next);
  assert.deepEqual(load(f.list).stages.map(s => s.stage), [f.stageSha256, next.stageSha256]);
  assert.equal(readdirSync(path.join(f.store, 'clips')).length, 4);
});

test('the same story, voice and revision filename can coexist across lesson versions', t => {
  const f = staged(t);
  install(f);
  const key = load(path.join(f.dir, 'key.json'));
  f.lesson.version = key.version = 4;
  save(path.join(f.dir, 'lesson.json'), f.lesson);
  save(path.join(f.dir, 'key.json'), key);
  for (const [name, raw] of Object.entries(renderPages({lesson: f.lesson, key}))) writeFileSync(path.join(f.dir, name), raw);
  f.identity = id(f.dir);
  f.explicitBaseline = f.baseline;
  const next = restage(f, 'next-version', m => { m.version = 4; m.identity = f.identity; });
  install(next);
  const [a,b] = load(f.list).stages.map(s => s.packs[0].path);
  assert.equal(path.basename(a), path.basename(b));
  assert.notEqual(a,b);
  assert.deepEqual([a,b].map(name => load(path.join(f.store,name)).version), [3,4]);
});

test('an existing lock belongs to the other installer, even on replay', t => {
  const f = staged(t);
  mkdirSync(f.store, { recursive: true });
  const lock = path.join(f.store, '.install.lock');
  writeFileSync(lock, 'held');
  install(f, /Install lock exists/);
  assert.equal(readFileSync(lock, 'utf8'), 'held');
  assert.equal(existsSync(f.list), false);
  unlinkSync(lock);
  assert.equal(install(f).changed, true);
  assert.equal(existsSync(lock), false);
});

test('an interrupted inventory rename keeps the prior bytes and retry finishes the stage', t => {
  const f = staged(t);
  install(f);
  const original = readFileSync(f.list);
  const next = restage(f, 'next', m => { m.voices[0].revision++; });
  const preload = path.join(f.root, 'interrupt.mjs');
  writeFileSync(preload, `
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    const rename = fs.renameSync;
    fs.renameSync = (a,b) => {
      if (b.endsWith('/installed.json')) throw Error('TEST stopped before inventory');
      return rename(a,b);
    };
    syncBuiltinESMExports();
  `);
  install(next, /TEST stopped before inventory/, preload);
  assert.deepEqual(readFileSync(f.list), original);
  assert.equal(existsSync(path.join(f.store, 'stages', next.stageSha256, 'stage.json')), true);
  assert.deepEqual(readdirSync(f.store).sort(), ['clips','installed.json','stages']);
  assert.equal(install(next).changed, true);
  assert.equal(load(f.list).stages.length, 2);
});

test('changed or linked files never get silently repaired or replaced', t => {
  const f = staged(t);
  const object = load(path.join(f.out, 'stage.json')).objects[0];
  const clip = path.join(f.store, object.key);
  mkdirSync(path.dirname(clip), {recursive:true});
  const other = path.join(f.root, 'other');
  writeFileSync(other, readFileSync(path.join(f.out, object.key)));
  symlinkSync(other, clip);
  install(f, /ELOOP|EMLINK|link/i);
  unlinkSync(clip);
  linkSync(other, clip);
  install(f, /Invalid file/);
  unlinkSync(clip);
  writeFileSync(clip, Buffer.alloc(object.bytes, 7));
  install(f, /hash differs/);
  assert.deepEqual(readFileSync(clip), Buffer.alloc(object.bytes, 7));
  assert.equal(existsSync(f.list), false);
  unlinkSync(clip);
  install(f);
  const old = readFileSync(f.list);
  const draft = path.join(f.store, load(f.list).stages[0].packs[0].path);
  writeFileSync(draft, Buffer.alloc(262145));
  install(f, /Invalid file/);
  assert.deepEqual(readFileSync(f.list), old);
});

test('install rejects links at destination directories and inventory without following them', t => {
  const f = staged(t), outside = path.join(f.root, 'outside');
  mkdirSync(outside);
  for (const target of [f.data, f.store, path.join(f.store,'stages'), path.join(f.store,'clips'),
    path.join(f.store,'stages',f.stageSha256), path.join(f.store,'stages',f.stageSha256,'ingest'), f.list]) {
    mkdirSync(path.dirname(target), {recursive:true});
    symlinkSync(outside, target, 'dir');
    install(f, /plain directory|ELOOP|EMLINK|link/i);
    unlinkSync(target);
    assert.deepEqual(readdirSync(outside), []);
    assert.equal(existsSync(path.join(f.store, '.install.lock')), false);
  }
});

test('a damaged inventory cannot be replaced, even by a verified stage', t => {
  const f = staged(t);
  install(f);
  const good = load(f.list);
  for (const mutate of [
    i => { i.schema = 'other'; }, i => i.stages.push(i.stages[0]),
    i => { i.stages[0].installedAt = -1; }, i => { i.stages[0].stage = '../elsewhere'; },
    i => { i.stages[0].packs[0].path = '../elsewhere'; }, i => { i.stages[0].packs[0].bytes++; },
    i => { i.stages[0].packs[0].clips.reverse(); }, i => { i.stages[0].packs[0].clips[0].bytes++; },
  ]) {
    const value = structuredClone(good);
    mutate(value);
    save(f.list, value);
    install(f, /installed.json/);
    assert.deepEqual(load(f.list), value);
  }
  writeFileSync(f.list, '{');
  install(f, /JSON|property name/i);
  assert.equal(readFileSync(f.list,'utf8'), '{');
});


const intake = new URL('../../tools/lib/story-media-local.mjs', import.meta.url);
if (existsSync(intake)) test('installed files pass startup intake twice as drafts, preserve order and never release', async t => {
  const { takeInInstalled, localClipStore, NO_KEY_LINE } = await import(intake);
  const { validateConfig } = await import('../../api/src/config.js');
  const { importLessonDrafts } = await import('../../api/src/lessons.js');
  const { memoryDatabase } = await import('../helpers/direct.mjs');
  const { CHECKER, checkLesson } = await import('../../tools/lesson/check.mjs');
  const f = staged(t, { multiple: true });
  const db = memoryDatabase({ library: 'empty' });
  t.after(() => db.close());
  const config = validateConfig({ SITE_ORIGINS: 'http://localhost:8090', STORY_PACK_KEY: f.pub });
  const read = checkLesson(f.dir, { release: true, voicePack: f.pack });
  assert.deepEqual(read.problems, []);
  const files = [...readFolder(f.dir).files].map(([path, bytes]) => ({ path, bytes }));
  assert.deepEqual(await importLessonDrafts(db, config, [{...read, name:'TEST', checker:CHECKER, sheet:'TEST', files}], 1), []);
  const states = () => db.sqlite.prepare('SELECT state, clips, signature FROM story_voice_pack ORDER BY signature').all();
  assert.equal(install(f).changed, true);
  assert.deepEqual(states(), []);
  const missingKey = await takeInInstalled(db, {}, f.data, 2);
  assert.deepEqual(missingKey.map(item => item.problem), Array(4).fill(NO_KEY_LINE));
  assert.deepEqual(states(), []);
  assert.deepEqual(await takeInInstalled(db, config, f.data, 3), []);
  const drafts = states();
  assert.equal(drafts.length, 4);
  assert.ok(drafts.every(row => row.state === 'draft'));
  const store = localClipStore(f.data);
  const entries = load(f.list).stages[0].packs;
  for (const entry of entries) {
    const pack = load(path.join(f.store, entry.path));
    const row = drafts.find(r => r.signature === pack.signature);
    assert.deepEqual(JSON.parse(row.clips), pack.clips);
    for (const clip of pack.clips) {
      const data = await store.get(clip.sha256);
      assert.equal(data.length, clip.bytes);
      assert.equal(sha(data), clip.sha256);
    }
  }
  assert.equal(install(f).changed, false);
  assert.deepEqual(await takeInInstalled(db, config, f.data, 4), []);
  assert.deepEqual(states(), drafts);
  writeFileSync(path.join(f.store, entries[0].path), '{}');
  const problems = await takeInInstalled(db, config, f.data, 5);
  assert.deepEqual(problems.map(p => p.file), ['story-media/' + entries[0].path]);
  assert.deepEqual(states(), drafts);
});
