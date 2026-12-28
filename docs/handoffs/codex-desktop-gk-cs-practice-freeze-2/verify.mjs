// Run with Node from the repository root. No writes to any submitted packet.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,copyFileSync,readFileSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {checkLesson,loadStandards,rowText} from '../../../tools/lesson/check.mjs';
import {checkBundle} from '../../../tools/check-bundle.mjs';
import {exercise,proposedStages} from '../codex-desktop-gk-cs-practice-checks/exercise.mjs';

const here=import.meta.dirname;
const stem='codex-desktop-gk-cs-practice-';
const original=n=>join(here,'..',stem+'batch-'+n);
const current=n=>n<3?original(n):join(here,'batch-'+n);
const checks=join(here,'..',stem+'checks');
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const changes=json(join(here,'CHANGES.json'));
const edited=new Set();
const guide=read(join(here,'REVIEW.md')).replaceAll(String.fromCharCode(96),'');
const standards=loadStandards();
const {standards:reference}=json(join(original(1),'ALIGNMENT.json'));
assert.equal(hash(reference.path),reference.sha256);
for(const row of json(reference.path)){
  if(standards.has(row.key))assert.equal(rowText(standards.get(row.key)),rowText(row));
  standards.set(row.key,row);
}
function compareBank(n,entry){
  const path=entry.bank.file;
  const before=json(join(original(n),path));
  const bank=json(join(current(n),path));
  assert.equal(bank.lessonId,entry.lessonId);
  for(const item of before.questions){
    const change=changes.find(d=>d.id===item.id);
    if(change){
      assert.equal(item.prompt,change.before);
      assert(!edited.has(item.id) && change.after!==change.before);
      item.prompt=change.after;
      const label=item.data.options.find(o=>o.id===before.entries[item.id].answer).label;
      assert.equal(label,change.unchangedAnswer);
      edited.add(item.id);
    }
    const key=before.entries[item.id];
    const idx=item.data.options.findIndex(o=>o.id===key.answer);
    const options=item.data.options.map((o,i)=>'**'+'ABC'[i]+')** '+o.label).join('　 ');
    const block=['**'+item.id.slice(-2)+'** '+item.prompt,options,'> **'+'ABC'[idx]+'**　'+key.explanation].join('\n\n');
    assert(guide.includes(block),item.id);
  }
  assert.deepEqual(bank,before,path);
  return bank;
}

function validateTrial(entry,bank,map,freeze){
  const {sourceDir,lessonId,bundleId}=entry;
  assert.equal(hash(map.path),map.sha256);
  const plan=json(map.path);
  const target=plan.lessons.find(l=>l.lessonId===lessonId);
  assert(target.gameRequired && target.bundleId===bundleId);
  const ref=plan.bundles.find(b=>b.bundleId===bundleId);
  if(freeze===2 && ref.owner!=='ag'){
    assert.equal(ref.manifestSha256,null);
    assert.equal(entry.alsoTestedManifest,null);
    return;
  }
  const folder=join('docs/handoffs',ref.owner+'-gk-games-batch-'+freeze,'content/games',bundleId,'1');
  const {manifest,manifestSha256,problems}=checkBundle(folder);
  assert.deepEqual(problems,[]);
  assert.equal(manifestSha256,freeze===1?entry.observedManifest:entry.alsoTestedManifest);
  if(ref.manifestSha256)assert.equal(ref.manifestSha256,manifestSha256);
  const {version,roles,itemTypes}=manifest;
  const bundle={folder,game:{bundleId,version,roles,itemTypes,manifestSha256}};
  const ctx=checkLesson(sourceDir,{standards});
  assert.deepEqual(ctx.problems,[]);
  assert.equal(ctx.identity,entry.sourceIdentity);
  assert.equal(ctx.lesson.game,null);
  assert.deepEqual(ctx.lesson.stages,[]);
  const stats=exercise({ctx,sourceDir,standards,bank,bundle});
  for(const [key,value] of Object.entries(stats))assert.deepEqual(value,entry[key],lessonId+' '+key);
  assert.equal(checkLesson(sourceDir,{standards}).identity,entry.sourceIdentity);
}

function verifyBatch(n) {
  const base=original(n);
  const prior=json(join(base,'ALIGNMENT.json'));
  const updated=json(join(current(n),'ALIGNMENT.json'));
  if(n>=3)prior.revision={freeze:2,original:3849,priorManifest:hash(join(base,'SHA256SUMS')),authorNotes:3851};
  assert.deepEqual(updated.proposedStages,proposedStages);
  assert.deepEqual(prior.standards,reference);
  for(const old of prior.lessons){
    const path=old.bank.file;
    assert.equal(hash(join(base,path)),old.bank.sha256);
    const bank=compareBank(n,old);
    old.bank.sha256=hash(join(current(n),path));
    old.maximumCharacters.prompt=Math.max(...bank.questions.map(q=>q.prompt.length));
    validateTrial(old,bank,prior.map,1);
    validateTrial(old,bank,prior.updatedMap,2);
  }
  assert.deepEqual(updated,prior);
}

// Reuse the unchanged independent answer solver on the combined four packets.
function verifyProof(){
  const tmp=mkdtempSync(join(tmpdir(),'gek-practice-recheck-'));
  try{
    const dir=join(tmp,stem+'checks');
    mkdirSync(dir);
    const script=join(dir,'proof.mjs');
    for(let n=1;n<=4;n++)symlinkSync(current(n),join(tmp,stem+'batch-'+n),'dir');
    copyFileSync(join(checks,'proof.mjs'),script);
    return JSON.parse(execFileSync(process.execPath,[script],{encoding:'utf8'}));
  }finally{rmSync(tmp,{recursive:true,force:true})}
}

for(let n=1;n<=4;n++)verifyBatch(n);
assert.deepEqual([...edited],['play-m1-l04-09','play-m3-l01-04','play-m3-l01-05']);
assert.equal(changes.length,3);
const result=verifyProof();
const expected=json(join(checks,'results.json'));
expected.maxima.prompt=Math.max(...[1,2,3,4].flatMap(n=>json(join(current(n),'ALIGNMENT.json')).lessons.map(l=>l.maximumCharacters.prompt)));
assert.deepEqual(result,expected);
console.log(JSON.stringify({...result,changedPrompts:[...edited],keysChanged:0,reviewGuideItems:252},null,2));
