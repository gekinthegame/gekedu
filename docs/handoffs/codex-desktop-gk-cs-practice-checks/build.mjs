// From the repo root, run with batch numbers. Existing submissions are verified in place.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {basename,join,relative} from 'node:path';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {checkLesson,loadStandards,rowText} from '../../../tools/lesson/check.mjs';
import {checkBundle} from '../../../tools/check-bundle.mjs';
import {exercise,proposedStages} from './exercise.mjs';

const root='docs/handoffs';
const here=import.meta.dirname;
const read=p=>readFileSync(p,'utf8');
const data=p=>JSON.parse(read(p));
const digest=x=>createHash('sha256').update(x).digest('hex');
const hash=p=>digest(readFileSync(p));
const serialize=x=>JSON.stringify(x,null,2)+'\n';
const audit=data(join(root,'codex-desktop-gk-cs-pin-audit/results.json'));
const mapFile=join(root,'ag-gk-game-map-130/GRADE_K_GAME_MAP.json');
assert.equal(hash(mapFile),audit.map);
const gameMap=data(mapFile);
const updatedPath=join(root,'ag-gk-games-batch-2/GRADE_K_GAME_MAP.json');
const updated=data(updatedPath);
const updatedMap={clock:3846,path:updatedPath,sha256:hash(updatedPath)};
assert.equal(updatedMap.sha256,'59f6fe31c1ec538bd41a412c8d4d795a963e47d3cfee8b573f52d59f1fc11dca');
const standards=loadStandards();
const subject='computer-science';
const std=join(root,'claude-gk-cs-scope-freeze-2/candidate/inputs/standards/grade-k/computer-science-standards.json');
for(const row of data(std)){
  if(standards.has(row.key))assert.equal(rowText(standards.get(row.key)),rowText(row));
  standards.set(row.key,row);
}
const seen=new Set();
const bundles=new Map();
function getBundle(id,freeze=1) {
  const key=id+'/'+freeze;
  if(!bundles.has(key)){
    const ref=(freeze===1?gameMap:updated).bundles.find(b=>b.bundleId===id);
    const folder=join(root,ref.owner+'-gk-games-batch-'+freeze+'/content/games',id,'1');
    const {manifest,manifestSha256,problems}=checkBundle(folder);
    assert.deepEqual(problems,[],id);
    if(ref.manifestSha256)assert.equal(manifestSha256,ref.manifestSha256);
    const {version,roles,itemTypes}=manifest;
    bundles.set(key,{folder,game:{bundleId:id,version,roles,itemTypes,manifestSha256}});
  }
  return bundles.get(key);
}

function verifyUpdate(settings,baseStats) {
  const {lessonId}=settings.bank;
  const {bundleId}=settings.bundle.game;
  const row=updated.lessons.find(r=>r.lessonId===lessonId);
  assert(row.gameRequired && row.bundleId===bundleId);
  const ref=updated.bundles.find(b=>b.bundleId===bundleId);
  if(ref.owner==='codex'){
    assert.equal(ref.manifestSha256,null);
    return null;
  }
  assert.equal(ref.owner,'ag');
  const bundle=getBundle(bundleId,2);
  assert.deepEqual(exercise({...settings,bundle}),baseStats);
  return bundle.game.manifestSha256;
}

// Each authored block has three labels followed by three prompt/explanation pairs.
// Each label is the key once and a distractor twice. Tildes stand for single tally marks.
function parse(map) {
  const groups=new Map();
  const text=read(join(here,'map'+map+'.txt')).trim();
  for(const section of text.split(/^#/m).slice(1)){
    const [slot,...parts]=section.trim().split(/^@/m);
    const code=slot.trim();
    assert(!groups.has(code));
    assert.equal(parts.length,4,code);
    const questions=parts.flatMap((part,index)=>{
      const [line,...pairs]=part.trim().split('\n');
      const labels=line.split('|');
      assert.equal(new Set(labels).size,3,line);
      assert.equal(pairs.length,3,line);
      const options=labels.slice().sort((a,b)=>digest(code+index+a).localeCompare(digest(code+index+b)));
      return pairs.map((pair,i)=>{
        const fields=pair.split('|');
        assert.equal(fields.length,2,pair);
        const [prompt,explanation]=fields.map(t=>t.replaceAll('~','|'));
        const tag=prompt.toLowerCase().replace(/\s+/g,' ');
        assert(!seen.has(tag),prompt);
        seen.add(tag);
        return {prompt,explanation,options,answer:labels[i],group:index};
      });
    });
    groups.set(code,questions);
  }
  return groups;
}
function makeBank(lessonId,rows) {
  const bank={status:'Unapplied private practice for independent review. Keep keys outside the player.',lessonId,
    questions:[],entries:{},pools:{'practice-1':[],'practice-2':[]}};
  const code=basename(lessonId);
  const order=r=>digest(code+'-'+r.prompt);
  const sorted=rows.slice().sort((a,b)=>Math.floor(a.group/2)-Math.floor(b.group/2)||order(a).localeCompare(order(b)));
  sorted.forEach((row,i)=>{
    const id='play-'+code+'-'+String(i+1).padStart(2,'0');
    const options=row.options.map((label,n)=>({id:'o'+(n+1),label}));
    const answer=options.find(o=>o.label===row.answer).id;
    bank.questions.push({id,type:'choose-one',prompt:row.prompt,data:{options}});
    bank.entries[id]={answer,explanation:row.explanation};
    bank.pools[i<6?'practice-1':'practice-2'].push(id);
  });
  return bank;
}
function processLesson([code,rows],write) {
  const lessonId='grade-k/'+subject+'/'+code;
  const source=audit.rows.find(r=>r.lessonId===lessonId);
  const mapping=gameMap.lessons.find(r=>r.lessonId===lessonId);
  assert(source.bundleId && source.bundleId===mapping.bundleId && mapping.gameRequired);
  const folder=join(root,source.packet);
  assert.equal(hash(join(folder,'SHA256SUMS')),source.packetDigest);
  const sourceDir=join(folder,'candidate/content/lessons',lessonId,'v1');
  const ctx=checkLesson(sourceDir,{standards});
  assert.deepEqual(ctx.problems,[],code);
  assert.equal(ctx.identity,source.identity);
  assert.equal(ctx.lesson.game,null);
  assert.deepEqual(ctx.lesson.stages,[]);
  const bank=makeBank(lessonId,rows);
  const bundle=getBundle(source.bundleId);
  const settings={sourceDir,ctx,bank,bundle,standards};
  const stats=exercise(settings);
  const alsoTestedManifest=verifyUpdate(settings,stats);
  assert.equal(checkLesson(sourceDir,{standards}).identity,source.identity);
  const file='private-practice/'+code+'.json';
  const sha256=write(file,bank);
  console.log(code,stats.protectedUnique,stats.worksheet,stats.lengthCueCounts,stats.positionCounts);
  return {lessonId,title:ctx.lesson.title,standard:ctx.lesson.standard,sourceDir,sourceIdentity:source.identity,
    sourcePacketDigest:source.packetDigest,sourceReviewAtAudit:source.status,bundleId:source.bundleId,
    observedManifest:bundle.game.manifestSha256,alsoTestedManifest,bank:{file,sha256},...stats};
}

function batch(n) {
  const map=[0,2,4,1,3][n];
  assert(map);
  const folder=join(here,'../codex-desktop-gk-cs-practice-batch-'+n);
  const verify=existsSync(join(folder,'SHA256SUMS'))||process.argv.includes('--verify');
  if(!verify)mkdirSync(join(folder,'private-practice'),{recursive:true});
  function write(name,doc){
    const body=serialize(doc),file=join(folder,name);
    if(verify)assert.equal(hash(file),digest(body),relative(process.cwd(),file));
    else writeFileSync(file,body);
    return digest(body);
  }
  const entries=parse(map);
  const required=gameMap.lessons.filter(r=>r.subject===subject&&r.map===map&&r.gameRequired).map(r=>basename(r.lessonId));
  assert.deepEqual([...entries.keys()],required);
  const lessons=[...entries].map(e=>processLesson(e,write));
  write('ALIGNMENT.json',{format:1,request:n<=2?3834:3841,batch:n,apply:false,game:null,stages:[],proposedStages,updatedMap,
    map:{clock:3824,path:mapFile,sha256:audit.map},standards:{path:std,sha256:hash(std)},
    note:'Game hashes are observations for tests only. Recheck after any lesson or bundle revision. No lesson or release approval.',lessons});
}
for(const n of process.argv.slice(2).filter(a=>a!=='--verify'))batch(Number(n));
