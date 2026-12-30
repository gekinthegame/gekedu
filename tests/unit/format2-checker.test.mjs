// Temporary lessons only. No recording, application import, browser, account or release.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { baseLesson, renderPages } from '../helpers/lesson-fixture.mjs';
import { checkLesson, loadStandards } from '../../tools/lesson/check.mjs';
import { CALM, scriptsOf } from '../../tools/lesson/stories.mjs';
import { ENGLISH } from '../../tools/lesson/voice-packs.mjs';
import { readingSheet } from '../../tools/lesson/sheet.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const standards = loadStandards();
const draft = { draftUnheard: true, standards };
const pass = read => { assert.deepEqual(read.problems, []); return read; };
const refused = (read, rule) => {
  assert.equal(read.identity, null, 'invalid folder was accepted');
  assert.ok(read.problems.some(p => p.rule === rule), `expected ${rule}, got ${JSON.stringify(read.problems)}`);
};
const theme = themeId => ({
  themeId, version: 1,
  manifestSha256: sha(readFileSync(new URL(`../../assets/themes/${themeId}/v1/theme.json`, import.meta.url))),
});
const n = (clip, text) => ({ clip, text, speaker: 'guide' });
const art = () => ({ backdrop: 'backdrop', layers: ['guideIdle'], description: 'A robot rolls two gears to the workbench.', motion: 'roll-in' });
const tap = i => ({ id: 'scene-' + i, art: art(), narration: n('scene-' + i, 'Roll the cart over here.'), action: { kind: 'tap', label: 'Roll' } });
function question(i) {
  const id = 'scene-' + i;
  return {
    id, art: art(), narration: { ...n(id, 'I have 2 gears. Can you find one more?'), spoken: 'I have two gears. Can you find one more?' },
    action: { kind: 'question', questionId: 'story-gears' },
    miss: {
      art: art(), narration: n(id + '-hint', 'Try moving a gear.'),
      pictureAfterMiss: 'A tray lights up.', pictureThatStays: 'The tray stays beside the cart.',
      labels: ['Cart', 'Tray'], childCanMove: 'Slide gears onto the tray.',
    },
  };
}
function fullStory(count = 3) {
  const scenes = [tap(1)];
  for (let i = 2; i < count; i++) scenes.push(question(i));
  scenes.push({ ...tap(count), action: { kind: 'continue', label: 'Go to practice' },
    narration: n('scene-' + count, 'You found a two-step pattern!') });
  return { id: 'gear-cart', title: 'The cart', skill: 'TEST skill', namedIdea: 'two-step pattern', scenes, grownupTip: 'Move a gear at a time.', calmLine: n('calm', CALM) };
}
function fixture(t, change = () => {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-format2-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, 'v3');
  const pack = path.join(root, 'pack');
  const f = baseLesson();
  const { lesson: l, key: k } = f;
  const original = structuredClone(l);
  delete l.themeExempt;
  delete l.video;
  l.theme = theme('robots-and-inventors');
  l.format = k.format = 2;
  l.version = k.version = 3;
  l.cartoon = null;
  const covers = [...Object.values(l.worksheet).flat(), 'check-pool', 'c-m1', 'c-w1', 'c-f1'];
  l.teaching = {
    goal: [{ id: 'goal', kind: 'text', text: 'Find the pattern.' }],
    teach: [{ id: 'idea', kind: 'text', text: 'Group the gears.', covers }],
    worked: [{ id: 'sample', kind: 'step', text: 'Put five gears on a tray.' }],
  };
  l.stories = [fullStory()];
  const story = l.stories[0];
  const q = { id: 'story-gears', type: 'number-entry', prompt: 'How many gears are now on the tray?', data: { maxDigits: 2 } };
  l.questions.push(q);
  k.entries[q.id] = { answer: { is: 3 }, explanation: 'Two and one make three.' };
  change({ l, k, story, q, scene: story.scenes[1], original });
  Object.assign(original, { lessonId: l.lessonId, grade: l.grade, subject: l.subject, version: 2 });
  k.lessonId = l.lessonId;
  mkdirSync(path.join(root, 'v2'));
  writeFileSync(path.join(root, 'v2/lesson.json'), JSON.stringify(original));
  mkdirSync(path.join(dir, 'print'), { recursive: true });
  for (const [name, value] of Object.entries({ 'lesson.json': JSON.stringify(l), 'key.json': JSON.stringify(k), ...renderPages(f) })) {
    writeFileSync(path.join(dir, name), value);
  }
  return { dir, pack, l, check: (options = draft) => checkLesson(dir, options) };
}

test('draft CLI, lesson pins and parent sheet carry the practice and print evidence', t => {
  const { dir, check } = fixture(t);
  const read = pass(check());
  assert.equal(read.clipsPending, true);
  assert.equal(read.audio.voiceIds.length, 40);
  assert.equal(read.audio.defaultVoice, 'af_heart');
  assert.equal(new Set(read.audio.voiceIds).size, 40);
  assert.ok(!read.audio.voiceIds.includes('ef_dora'));
  refused(check({}), 'S15');
  refused(check({ release: true }), 'S15');
  refused(check({ ...draft, release: true }), 'S15');
  const checkOutput = execFileSync('npm', ['run', 'lesson:check', '--', dir, '--draft-unheard'], { encoding: 'utf8' });
  assert.ok(checkOutput.includes(read.identity));
  assert.match(checkOutput, /DRAFT UNHEARD/);
  const sheet = execFileSync(process.execPath, ['tools/lesson-sheet.mjs', dir, '--draft-unheard'], { encoding: 'utf8' });
  assert.equal(sheet, readingSheet(read, standards.get(read.lesson.standard)));
  for (const text of ['STORIES · PARENT REVIEW ONLY', 'Spoken: I have two gears', 'story gear-cart / scene-2', 'answer rule: 3',
    'Miss 3 and later', 'direct test-out', CALM, 'with hint', 'idea covers', 'TEACHING BLOCKS']) assert.ok(sheet.includes(text), text);
  const second = fixture(t, ({ scene }) => { scene.narration.spoken += ' Please help.'; });
  assert.notEqual(pass(second.check()).identity, read.identity);
  assert.equal(pass(check()).identity, read.identity);
});

const cases = [
  ['S1', 'no stories', ({ l }) => { l.stories = []; }],
  ['S1', 'nine scenes', ({ l }) => { l.stories = [fullStory(9)]; }],
  ['S2', '41-word hint', ({ scene }) => { scene.miss.narration.text = 'word '.repeat(41); }],
  ['S3', 'more than 250 main words', ({ l }) => {
    const s = fullStory(8);
    for (const scene of s.scenes.slice(0, 7)) scene.narration.text = 'word '.repeat(36);
    l.stories = [s];
  }],
  ['S4', 'early continue', ({ story }) => { story.scenes[0].action.kind = 'continue'; }],
  ['S4', 'two actions', ({ scene }) => { scene.action.label = 'Skip'; }],
  ['S4', 'no final continue', ({ story }) => { story.scenes.at(-1).action.kind = 'tap'; }],
  ['S5', 'no question', ({ story }) => { story.scenes[1] = tap(2); }],
  ['S5', 'two taps before a question', ({ l }) => { l.stories = [fullStory(4)]; l.stories[0].scenes[1] = tap(2); }],
  ['S8', 'no hint', ({ scene }) => { delete scene.miss; }],
  ['S8', 'unknown item', ({ scene }) => { scene.action.questionId = 'no-such-question'; }],
  ['S8', 'unsupported item', ({ scene }) => { scene.action.questionId = 'w-ae1'; }],
  ['S8', 'missing key', ({ k, q }) => { delete k.entries[q.id]; }],
  ['S9', 'pooled check identity', ({ l, q }) => { l.pools['check-pool'].push(q.id); }],
  ['S9', 'check family clone', ({ q }) => { q.prompt = 'test CHECK FAMILY! What is 10 less than 61?'; }],
  ['S9', 'review by name', ({ q, l }) => { q.prompt = l.questions.find(x => x.id === 'c-f1').prompt; }],
  ['S10', 'game family clone', ({ q }) => { q.prompt = 'TEST GAME FAMILY: What is 10 more than 11?'; }],
  ['S10', 'bonus by name', ({ q, l }) => { q.prompt = l.questions.find(x => x.id === 'g-b1').prompt; }],
  ['S10', 'extension clone', ({ q, l }) => { q.prompt = l.questions.find(x => x.id === 'w-ext1').prompt; }],
  ['S11', 'short alt', ({ scene }) => { scene.miss.art.description = 'a cart'; }],
  ['S12', 'stale theme hash', ({ l }) => { l.theme.manifestSha256 = '0'.repeat(64); }],
  ['S12', 'unregistered layer', ({ scene }) => { scene.art.layers = ['no-such-gear']; }],
  ['S12', 'unknown motion', ({ scene }) => { scene.art.motion = 'jump-forever'; }],
  ['S12', 'unknown speaker', ({ scene }) => { scene.narration.speaker = 'other'; }],
  ['S13', 'nonbreaking hyphen and spaces in hint', ({ scene }) => { scene.miss.narration.text = 'A TWO‑STEP pattern!'; }],
  ['S13', 'missing final idea', ({ story }) => { story.scenes.at(-1).narration.text = 'Great work today!'; }],
  ['S14', 'standard in action', ({ story }) => { story.scenes[0].action.label = 'MA.2.AR.1.1'; }],
  ['S14', 'adult term in spoken override', ({ scene }) => { scene.narration.spoken = 'Find the addends.'; }],
  ['S15', 'wrong clip id', ({ scene }) => { scene.narration.clip = 'scene-1'; }],
  ...['bird', '1,000', '3.5', '3/4', '$5.75', '45%', '30¢', '1 000'].map(text =>
    ['S17', text, ({ scene }) => { scene.narration.text = text; }]),
  ['S18', 'bad passage link', ({ q }) => { q.passageId = 'idea'; }],
  ['Q1', 'over half', ({ l }) => { l.teaching.teach[0].text = 'lesson '.repeat(65); }],
  ['Q1', 'uncovered group', ({ l }) => { l.teaching.teach[0].covers.pop(); }],
  ['Q1', 'reused worked example', ({ l }) => { l.teaching.worked[0].text = '61 - 10 = 51'; }],
  ['Q1', 'invented number in example', ({ l }) => { l.teaching.worked[0].examples = [[55]]; }],
  ['Q3', 'missing support', ({ scene }) => { delete scene.miss.childCanMove; }],
  ['Q3', 'changed calm line', ({ story }) => { story.calmLine.text = 'Skip the rest.'; }],
  ['S8', 'skip on third miss', ({ scene }) => { scene.miss.skipAfter = 3; }],
  ['lesson-fields', 'cartoon reference', ({ l }) => { l.cartoon = 'film'; }],
  ['key-fields', 'old key', ({ k }) => { k.format = 1; }],
];
for (const [rule, reason, change] of cases) test(`${rule} rejects ${reason}`, t => refused(fixture(t, change).check(), rule));

test('Q1 permits over 100 words at half and Q6 excludes hints from 250', t => {
  const read = pass(fixture(t, ({ l, original }) => {
    original.teaching.goal[0].text = 'before '.repeat(300);
    l.teaching.goal[0].text = 'after '.repeat(110);
    const s = fullStory(8);
    for (const part of s.scenes.slice(0, 7)) part.narration.text = 'word '.repeat(35);
    for (const part of s.scenes.filter(p => p.miss)) part.miss.narration.text = 'more '.repeat(18);
    l.stories = [s];
  }).check());
  assert.match(read.notes.join(' '), /S2 .*53 words including the hint/);
});

test('S11 and S17 accept grouped quantities and formatted numbers in sentences', t => {
  const read = pass(fixture(t, ({ scene }) => {
    scene.narration.text = '46 gears and 1,000 wheels.';
    scene.art.description = 'Four trays of ten and six singles roll across the bench.';
  }).check());
  assert.match(read.notes.join(' '), /S11 scene-2/);
});

function passage({ l }) {
  l.teaching.teach.push({ kind: 'passage', id: 'bird', text: 'A small bird flew. It found a nest.' });
  l.questions[0].passageId = 'bird';
  l.families[0].passageId = 'bird';
}
test('S18 silent passages survive print, family expansion and sheet, split clips get a warning', t => {
  const read = pass(fixture(t, f => {
    passage(f);
    f.scene.narration.text = 'Watch! A small bird';
    f.scene.miss.narration.text = 'flew. Can you see?';
  }).check());
  assert.match(read.notes.join(' '), /split across reachable clips/);
  assert.equal(read.items.get('g-fam/r1').passageId, 'bird');
  assert.match(readingSheet(read), /Silent passage: bird/);
});
for (const change of [
  f => { f.scene.narration.spoken = 'Did you see? It found a nest!'; },
  f => { f.scene.miss.narration.text = 'A small bird flew.'; },
  f => { f.q.passageId = 'bird'; },
  f => { f.scene.miss.labels = ['A small bird flew.']; },
]) test('S18 rejects protected text or a linked story question', t => refused(fixture(t, f => { passage(f); change(f); }).check(), 'S18'));

function early(f, grade) {
  const { l, k, scene, q } = f;
  l.grade = grade;
  l.lessonId = `grade-${grade || 'k'}/math/test-lesson`;
  q.type = 'choose-one';
  q.data = { options: [{ id: 'a', label: 'Red gear' }, { id: 'b', label: 'Blue' }] };
  q.optionPictures = ['guideIdle', 'counterToken'];
  k.entries[q.id].answer = 'a';
  scene.narration.spoken = 'Red GEAR or blue?';
}
for (const grade of [0, 1]) test(`S19 grade ${grade} needs spoken whole labels and pictures`, t => {
  pass(fixture(t, f => early(f, grade)).check());
  refused(fixture(t, f => { early(f, grade); f.scene.narration.spoken = 'Red gear or blueberry?'; }).check(), 'S19');
  refused(fixture(t, f => { early(f, grade); f.q.optionPictures.pop(); }).check(), 'S19');
});
// Inert MPEG-2 Layer III frame envelopes at 24 kHz, mono, 64 kb/s. These test
// container checks and byte hashes only. No speech is synthesized or played.
function frames(count) {
  const data = Buffer.alloc(192 * count);
  for (let i = 0; i < count; i++) data.writeUInt32BE(0xfff384c0, 192 * i);
  return data;
}
function packs(f, { pending = false, count = 10, voices = ENGLISH.slice(0, 2) } = {}) {
  const read = pass(f.check());
  const data = frames(count);
  const story = f.l.stories[0];
  const manifest = {
    schema: 2, lessonId: f.l.lessonId, version: 3, identity: read.identity, storyId: story.id, engine: 'kokoro',
    clipsPending: pending, defaultVoice: 'af_heart', voices: [],
    ...pending ? {} : { generatedOn: '2026-12-28', modelSha256: sha('model'), lexiconSha256: sha('lexicon'), kokoroVersion: 'fixture' },
  };
  mkdirSync(f.pack);
  for (const [index, id] of voices.entries()) {
    const voice = {
      voiceId: id, displayName: `Test voice ${index + 1}`, clips: [],
      ...pending ? { voice: 'OWNER_PENDING' } : { kokoroVoice: id, revision: 2, speed: 1, listenedBy: 'test', listenedOn: '2026-12-29' },
    };
    if (!pending) mkdirSync(path.join(f.pack, 'audio', id), { recursive: true });
    for (const script of scriptsOf(story)) {
      const file = `audio/${id}/${script.clip}.mp3`;
      if (!pending) writeFileSync(path.join(f.pack, file), data);
      voice.clips.push({
        id: script.clip, script: script.text, spokenText: script.spoken ?? script.text,
        ...pending ? {} : {
          file, sha256: sha(data), bytes: data.length, durationMs: 24 * count, sampleRate: 24000,
          channels: 1, scriptApprovedBy: 'owner', masterSha256: sha('master'),
        },
      });
    }
    manifest.voices.push(voice);
  }
  function check() {
    writeFileSync(path.join(f.pack, 'narration-manifest.json'), JSON.stringify(manifest));
    return f.check({ standards, voicePack: f.pack, ...pending ? { draftUnheard: true } : { release: true } });
  }
  return { manifest, check, voice: manifest.voices.at(-1), clip: manifest.voices.at(-1).clips[1], data };
}

test('S15 draft placeholders pass without recordings and never pass release checks', t => {
  const f = fixture(t);
  const pack = packs(f, { pending: true, voices: ENGLISH });
  assert.equal(pass(pack.check()).clipsPending, true);
  refused(f.check({ standards, release: true, voicePack: f.pack }), 'S15');
  pack.voice.clips.pop();
  refused(pack.check(), 'S15');
});
test('S15 40 voices outside the folder, SHA pins, version and reading sheet', t => {
  const f = fixture(t);
  const pack = packs(f, { voices: ENGLISH });
  const r = pass(pack.check());
  assert.equal(r.clipsPending, false);
  assert.equal(r.identity, pass(f.check()).identity);
  assert.equal(r.audio.packs[0].sha256, sha(JSON.stringify(pack.manifest)));
  assert.match(readingSheet(r), /bm_finn.*revision 2.*speed 1.*2026-12-29/);
  assert.ok(execFileSync(process.execPath, ['tools/lesson-check.mjs', f.dir, '--release', '--voice-pack', f.pack], { encoding: 'utf8' }).includes(r.identity));
  writeFileSync(path.join(f.dir, 'narration-manifest.json'), '{}');
  refused(f.check(), 'folder-files');
});

const audioCases = [
  ['S6', 'over 30 seconds on second voice', p => { p.clip.durationMs = 30001; }],
  ['S15', 'wrong version', p => { p.manifest.version++; }],
  ['S15', 'stale identity', p => { p.manifest.identity = sha('old'); }],
  ['S15', 'missing default', p => { p.manifest.voices.shift(); }],
  ['S15', 'duplicate voice', p => { p.voice.voiceId = 'af_heart'; }],
  ['S15', 'Dora in English pack', p => { p.voice.voiceId = 'ef_dora'; }],
  ['S15', 'missing generation pin', p => { delete p.manifest.modelSha256; }],
  ['S15', 'no Kokoro version', p => { p.manifest.kokoroVersion = 'OWNER_PENDING'; }],
  ['S15', 'no revision', p => { delete p.voice.revision; }],
  ['S15', 'bad speed', p => { p.voice.speed = 0; }],
  ['S15', 'unheard second voice', p => { p.voice.listenedBy = null; }],
  ['S15', 'invalid review date', p => { p.voice.listenedOn = '2026-02-30'; }],
  ['S15', 'unapproved script', p => { p.clip.scriptApprovedBy = 'OWNER_PENDING'; }],
  ['S15', 'caption used as spoken text', p => { p.clip.spokenText = p.clip.script; }],
  ['S15', 'spoken text used as caption', p => { p.clip.script = p.clip.spokenText; }],
  ['S15', 'unapproved pronunciation', p => { p.clip.phoneticOverrides = [{ word: 'gears', spokenAs: 'a small bird flew' }]; }],
  ['S15', 'wrong bytes', p => { p.clip.bytes++; }],
  ['S15', 'wrong voice file', p => { p.clip.file = p.manifest.voices[0].clips[1].file; }],
  ['S15', 'missing master hash', p => { delete p.clip.masterSha256; }],
  ['S15', 'wrong recording hash', p => { p.clip.sha256 = sha('replaced'); }],
  ['S15', 'unlisted hint slot', p => { p.voice.clips.splice(2, 1); }],
  ['S15', 'missing recording', (p, f) => { rmSync(path.join(f.pack, p.clip.file)); }],
  ['S15', 'invalid MP3 with matching digest', (p, f) => {
    const data = Buffer.alloc(p.clip.bytes);
    p.clip.sha256 = sha(data);
    writeFileSync(path.join(f.pack, p.clip.file), data);
  }],
  ['S16', 'duplicate clip in second voice', p => { p.voice.clips.push(p.clip); }],
  ['S16', 'unused manifest clip', p => { p.voice.clips.push({ ...p.clip, id: 'scene-9' }); }],
  ['S16', 'unlisted file', (p, f) => { writeFileSync(path.join(f.pack, 'audio/stray.mp3'), p.data); }],
  ['S16', 'symlink', (p, f) => { symlinkSync(f.dir, path.join(f.pack, 'other')); }],
];
for (const [rule, reason, mutate] of audioCases) test(`${rule} rejects ${reason}`, t => {
  const f = fixture(t);
  const p = packs(f);
  mutate(p, f);
  refused(p.check(), rule);
});
test('S7 rejects cumulative audio above five minutes with no single clip over 30 seconds', t => {
  const f = fixture(t, ({ l }) => { l.stories = [fullStory(8)]; });
  const r = packs(f, { count: 1000 }).check();
  refused(r, 'S7');
  assert.ok(r.problems.every(p => p.rule === 'S7'));
});
test('S20 holds accuracy-sensitive themes for review against the exact pin', t => {
  const setup = ({ l }) => { l.theme = theme('culture-italy'); };
  const f = fixture(t, setup);
  assert.match(pass(f.check()).notes.join(' '), /S20/);
  refused(packs(f).check(), 'S20');
  const approved = fixture(t, f => {
    setup(f);
    f.l.accuracyReview = { reviewedBy: 'test reviewer', reviewedOn: '2026-12-28', manifestSha256: f.l.theme.manifestSha256 };
  });
  pass(packs(approved).check());
});
test('Q3 rejects an altered script claiming the Beeper exception', t => {
  const beeper = ({ l, story }) => { l.lessonId = 'grade-2/math/m2-l04'; story.id = 'beeper-gear-dispatch'; };
  refused(fixture(t, beeper).check(), 'Q3');
  refused(fixture(t, f => { beeper(f); f.story.calmLine = null; }).check(), 'Q3');
});
test('S1 multi-story lesson needs disjoint clip ids', t => {
  const two = ({ l }) => { l.stories.push({ ...fullStory(), id: 'gear-tray' }); };
  refused(fixture(t, two).check(), 'S15');
  pass(fixture(t, f => {
    two(f);
    for (const s of f.l.stories) for (const script of scriptsOf(s)) script.clip = s.id + '.' + script.clip;
  }).check());
});
test('the Section 3.10 story and question example pass with a matching key', t => {
  const doc = readFileSync(new URL('../../docs/LESSON_FORMAT.md', import.meta.url), 'utf8');
  const section = doc.slice(doc.indexOf('**3.10 Story'), doc.indexOf('**3.11 Not decided'));
  const [sample, story, q] = [...section.matchAll(/```json\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]));
  pass(fixture(t, f => {
    f.l.stories = [story];
    Object.assign(f.q, q);
    f.l.teaching.worked = [{ ...sample, covers: ['check-pool', 'w-gp1'] }];
    f.original.teaching.teach[0].text = 'A longer source. '.repeat(60);
  }).check());
});
test('S6 estimates the pending spoken path and S2 still counts caption words', t => {
  const length = n => fixture(t, ({ scene }) => { scene.narration.spoken = 'gear '.repeat(n); });
  pass(length(75).check());
  refused(length(76).check(), 'S6');
});
test('S7 pending path includes every hint and the shared calm cue once', t => {
  const f = fixture(t, ({ l }) => {
    const story = fullStory(8);
    for (const scene of story.scenes.slice(0, 7)) {
      scene.narration.spoken = 'gear '.repeat(75);
      if (scene.miss) scene.miss.narration.spoken = 'tray '.repeat(45);
    }
    l.stories = [story];
  });
  refused(f.check(), 'S7');
});
test('S11 recognizes both number words and a grouped description of 46', t => {
  const read = pass(fixture(t, ({ scene }) => {
    scene.narration.text = '46 gears are here.';
    scene.narration.spoken = 'Forty-six gears are here.';
    scene.art.description = 'Four trays of ten and six singles roll onto the bench.';
    scene.miss.labels = null;
  }).check());
  assert.doesNotMatch(read.notes.join(' '), /S11 scene-2:/);
});
test('S18 does not concatenate caption and spoken alternatives', t => {
  const read = pass(fixture(t, f => {
    passage(f);
    f.scene.narration.text = 'See a small bird';
    f.scene.miss.narration.spoken = 'flew. Now look again.';
  }).check());
  assert.doesNotMatch(read.notes.join(' '), /split across/);
});
test('Spanish drafts reserve only the Dora voice', t => {
  const read = pass(fixture(t, ({ l }) => {
    l.subject = 'spanish';
    l.standard = 'spanish/WL.K12.NM.3.1';
    l.lessonId = 'grade-2/spanish/test-lesson';
  }).check());
  assert.deepEqual(read.audio.voiceIds, ['ef_dora']);
  assert.equal(read.audio.defaultVoice, 'ef_dora');
});
test('a story-only change cannot weaken print parity or the existing key rules', t => {
  const f = fixture(t);
  const file = path.join(f.dir, 'print/student.html');
  writeFileSync(file, readFileSync(file, 'utf8').replace('Group the gears.', 'Change the lesson.'));
  assert.ok(f.check().problems.some(p => p.rule.startsWith('print-')));
  const bad = fixture(t, ({ k, q }) => { k.entries[q.id].answer = { is: 1000 }; });
  assert.ok(bad.check().problems.some(p => p.rule.startsWith('key-')));
});
test('Q1 requires the actual earlier lesson and refuses an untagged copied number task', t => {
  const f = fixture(t);
  refused(f.check({ ...draft, baseline: f.dir }), 'Q1');
  refused(fixture(t, ({ l }) => { l.teaching.worked[0].text = 'Start with 61. Move 10. Now 51 remain.'; }).check(), 'Q1');
});
test('Format 1 still rejects story fields and passage links', t => {
  const f = fixture(t);
  const l = baseLesson().lesson;
  l.stories = [fullStory()];
  l.questions[0].passageId = 'bird';
  writeFileSync(path.join(f.dir, 'lesson.json'), JSON.stringify(l));
  const result = f.check();
  refused(result, 'lesson-fields');
  refused(result, 'question-fields');
});
// #4709: visible help, sentence boundaries and spoken picture choices.
for (const cue of ['pictureAfterMiss', 'pictureThatStays', 'childCanMove']) {
  test(`S14 checks child-visible ${cue} independently of the adult tip`, t => {
    const inCue = text => fixture(t, ({ scene }) => { scene.miss[cue] = text; }).check();
    for (const text of ['Show MA.2.NSO.1.1 now.', 'Show the learning objective now.']) {
      const result = inCue(text);
      refused(result, 'S14');
      assert.ok(result.problems.some(p => p.rule === 'S14' && p.message.includes(cue)));
    }
    pass(inCue('Slide the gears over to the tray.'));
  });
}
test('S14 keeps the adult tip separate from the child cues', t => {
  pass(fixture(t, ({ story }) => { story.grownupTip = 'Learning objective MA.2.NSO.1.1 for the grown-up.'; }).check());
});

for (const field of ['text', 'spoken']) {
  for (const quoted of ['“A small bird flew.”', '"A small bird flew."', '[A small bird flew!]', '(‘A small bird flew?’)']) {
    test(`S18 protects ${quoted} in ${field}, including across a hint boundary`, t => {
      function read(split) {
        return fixture(t, f => {
          passage(f);
          f.l.teaching.teach.at(-1).text = quoted + ' It found a nest.';
          f.scene.narration[field] = split ? 'Watch! A small bird' : 'Watch! A small bird flew.';
          if (split) f.scene.miss.narration[field] = 'flew. What next?';
        }).check();
      }
      refused(read(false), 'S18');
      assert.match(pass(read(true)).notes.join(' '), /S18 .*split across reachable clips/);
    });
  }
  test(`S18 keeps decimal points inside quoted sentences in ${field}`, t => {
    const read = line => fixture(t, f => {
      passage(f);
      f.l.teaching.teach.at(-1).text = '“It flew 3.5 miles.” Then it landed.';
      f.scene.narration[field] = line;
    }).check();
    pass(read('It flew 3 miles.'));
    refused(read('It flew 3.5 miles.'), 'S18');
  });
}

for (const grade of [0, 1]) {
  function options(t, spoken, labels = ['2 + 1', '2 − 1']) {
    return fixture(t, f => {
      early(f, grade);
      f.q.data.options.forEach((option, i) => { option.label = labels[i]; });
      f.scene.narration.text = `Is it ${labels.join(' or ')}?`;
      if (spoken === undefined) delete f.scene.narration.spoken;
      else f.scene.narration.spoken = spoken;
    }).check();
  }
  test(`S19 grade ${grade} requires both distinct arithmetic choices in speech`, t => {
    for (const line of ['Is it 2 + 1?', 'Is it 2 − 1?', 'Is it 2 + 1 or 2 + 1?', 'Is it 2 1?', 'Is it two plus one or two minus eleven?']) {
      refused(options(t, line), 'S19');
    }
    for (const line of [undefined, 'Is it 2 + 1 or 2 − 1?', 'Is it 2+1 or 2-1?', 'Is it TWO plus one or two minus one?']) {
      pass(options(t, line));
    }
  });
  test(`S19 grade ${grade} keeps groups of number words whole and operators distinct`, t => {
    pass(options(t, 'Is it twenty-one plus one or twenty-one minus one?', ['21 + 1', '21 - 1']));
    refused(options(t, 'Is it twenty-one plus one or twenty-one minus one?', ['1 + 1', '21 - 1']), 'S19');
    refused(options(t, 'Is it 6 × 2?', ['6 × 2', '6 ÷ 2']), 'S19');
    pass(options(t, 'Is it six times two or six divided by two?', ['6 × 2', '6 ÷ 2']));
  });
}
