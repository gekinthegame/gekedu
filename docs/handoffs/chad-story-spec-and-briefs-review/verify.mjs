// Read-only evidence for the #4190 review. Run with node verify.mjs.
// This checks the submitted drafts. It does not certify a page, audio or a child outcome.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {itemsOf, reachable, asked} from '../../../tools/lesson/draws.mjs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const parse = rel => JSON.parse(read(rel));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function checkPacket(folder, digest) {
  const base = '../' + folder + '/';
  const index = read(base + 'SHA256SUMS');
  assert.equal(sha(index), digest, folder);
  const lines = index.trimEnd().split('\n');
  for (const line of lines) {
    const [, expected, name] = line.match(/^([a-f0-9]{64})  (?:\.\/)?([\w.-]+)$/);
    assert.equal(sha(read(base + name)), expected, name);
  }
  console.log(folder, lines.length, 'files verified', digest);
  return base;
}
const spec = checkPacket('claude-story-format-v2-spec','456878f891fe3fec69c934f5e20b9d80bbba4ff47e3b399c2364af8a67fa2e23');
const briefs = checkPacket('clapp-story-p3-pilot-briefs','968d9296d8f085287e32b5a756c131b9336094bd5261a404dbf7d84d1d67a4c9');
const clapp = checkPacket('clapp-story-p1-beeper-script','32b771690fd3442c295771db69b8d254c42e7dbe038b6196b3abadd35698df0c');
const pack = checkPacket('ag-inteli3-beeper-audition-pack','b18f414635cb4d56b79d3f86be55769ae632ad97475eb2b77507433707fa4067');
const raw = read(clapp+'script.json');
assert.equal(sha(raw),'5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15');
// Undo only the two status edits in memory. The prior #4176 hash covers every other byte.
assert.equal(sha(raw.replace('script-approved-by-owner-2026-12-28','draft-awaiting-owner-approval')
  .replace('Script approved 2026-12-28. Voice still to be chosen by the owner from samples.',
    'No audio until the owner approves this script and a voice.')),
  'a392f1078f6568be59f65af27f8dd137f194ace930c7e9001e36d56aa59e7d9b');
const story = JSON.parse(raw);
const clips = story.scenes.flatMap(s => s.hint ? [s,s.hint] : [s]);
const ids = clips.map(c=>c.id).sort();
assert.equal(new Set(ids).size,6);
const words = c => c.spokenText.trim().split(/\s+/).length;
const byScene = story.scenes.map(s => words(s)+(s.hint ? words(s.hint) : 0));
assert.deepEqual(byScene,[18,37,36,26]);
console.log('Main words',story.scenes.reduce((n,s)=>n+words(s),0),'including both hints',byScene.reduce((a,b)=>a+b),'by scene',byScene);
const input = parse(pack+'audition-input.json');
const draft = parse(pack+'beeper-approved-manifest.draft.json');
assert.equal(input.sourceScriptSha256,sha(raw));
assert.equal(input.lessonId,story.lesson);
assert.equal(draft.lessonId,story.lesson);
assert.equal(draft.storyId,input.storyId);
assert.equal(draft.schema,2);
assert.equal(draft.defaultVoice,'af_heart');
assert.equal(input.defaultVoice,draft.defaultVoice);
function compareText(list) {
  assert.deepEqual(list.map(c=>c.id).sort(),ids);
  for (const c of list) {
    const source=clips.find(s=>s.id===c.id);
    assert.equal(c.script,source.script,c.id);
    assert.equal(c.spokenText,source.spokenText,c.id);
  }
}
compareText(input.clips);
const names = draft.voices.map(v=>v.voiceId).sort();
assert.deepEqual(names,input.starterVoices.map(v=>v.voiceId).sort());
assert.equal(new Set(names).size,names.length);
for (const v of ['af_heart','af_bella','am_michael','bf_emma']) assert.ok(names.includes(v));
assert.ok(!names.includes('ef_dora'));
for (const v of draft.voices) {
  compareText(v.clips);
  assert.equal(v.listenedBy,null);
  assert.equal(v.listenedOn,null);
  assert.equal(v.kokoroVoice,v.voiceId);
  for (const c of v.clips) {
    assert.equal(c.file,'audio/'+v.voiceId+'/'+c.id+'.wav');
    assert.equal(c.sampleRate,24000);
    assert.equal(c.channels,1);
    assert.equal(c.scriptApprovedBy,'owner');
    for (const field of ['sha256','durationMs','bytes']) assert.equal(c[field],null);
  }
}
console.log('Draft parity',names.length*ids.length,'entries for',names,'audio and listening pending');
assert.match(read(spec+'SPEC.md'),/contains every numeral/);
const numerals = text => text.match(/\d+/g) || [];
const misses = clips.map(c=>[c.id,numerals(c.script).filter(n=>!numerals(c.alt).includes(n))]).filter(([,m])=>m.length);
assert.deepEqual(misses,[['scene-2',['46','37']],['scene-3',['83','20']]]);
console.log('Literal S11 would flag',misses);
const exclusions = parse(briefs+'excluded-questions.json');
let count=0;
for (const id of ['m1-l01','m2-l01','m2-l04','m3-l05','m4-l03','m3-l02']) {
  const lesson=parse('../../../content/lessons/grade-2/math/'+id+'/v2/lesson.json');
  const {mastery,review}=lesson.checks;
  const all=itemsOf(lesson);
  const drawn=asked(mastery);
  const needed=Math.ceil(drawn*mastery.passPercent/100);
  const tasks=mastery.draws.map(d=>d.pool+' x'+d.count).join(', ');
  console.log(id,needed+'/'+drawn,'needed',tasks);
  if(id==='m3-l02') continue; // candidate only
  const protectedIds=new Set([...reachable(lesson,mastery),...reachable(lesson,review)]);
  const expected=Object.fromEntries([...protectedIds].map(q=>[q,all.get(q).prompt]));
  assert.deepEqual(expected,exclusions[id],id);
  count+=protectedIds.size;
  if (id==='m3-l05') {
    assert.equal(needed,7);
    const covered=['coins','need','pay-coins'];
    const matching=mastery.draws.filter(d=>covered.includes(d.pool)).reduce((n,d)=>n+d.count,0);
    assert.equal(matching,3);
    console.log('Money, direct story matches',matching,'of',drawn);
  }
}
assert.equal(count,196);
assert.match(read(briefs+'m3-l05.md'),/how much is left in her purse/);
assert.equal(3*10+4*5-35,15);
assert.match(read(briefs+'m2-l01.md'),/83 - 47 = 36/);
assert.match(exclusions['m3-l05']['compare/r1'],/83¢.*47¢/);
console.log(count,'protected prompts matched. Same subtraction fact in M2-L01 B and M3-L05 compare/r1.');
