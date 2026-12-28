import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {cpSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {checkLesson} from '../../../tools/lesson/check.mjs';
import * as dealer from '../../../tools/lesson/draws.mjs';
import {QUESTION_SECTIONS} from '../../../tools/lesson/rules-shape.mjs';
import {TYPES} from '../../../tools/lesson/marking.mjs';
import {dealItemsForStage} from '../../../api/src/child-game-views.js';

const layout=[['tutorial',1,1],['main',1,3],['main',2,2],['boss',2,2]];
export const proposedStages=[{name:'practice',segments:layout.map(([role,id,count])=>({role,draw:{pool:'practice-'+id,count}}))}];
const canon=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
function statsOf(bank,ctx) {
  const originals=new Set([...ctx.items.values()].map(q=>canon(q.prompt)));
  const counts=[0,0,0], positions=[0,0,0], hits=new Map();
  const max={prompt:0,label:0,answer:0,explanation:0};
  for(const q of bank.questions){
    assert(!ctx.items.has(q.id) && !originals.has(canon(q.prompt)),q.prompt);
    const {options}=q.data;
    const key=bank.entries[q.id];
    assert.equal(options.length,3);
    assert.equal(new Set(options.map(o=>canon(o.label))).size,3);
    assert(!('figure' in q) && !('hint' in q));
    max.prompt=Math.max(max.prompt,q.prompt.length);
    max.explanation=Math.max(max.explanation,key.explanation.length);
    for(const option of options) {
      const result=TYPES[q.type].mark(q,key,{option:option.id});
      assert(result.ok && result.marked);
      assert.equal(result.correct,option.id===key.answer);
      max.label=Math.max(max.label,option.label.length);
      const rec=hits.get(option.label)??{shown:0,right:0};
      rec.shown++;rec.right+=Number(result.correct);
      hits.set(option.label,rec);
    }
    const index=options.findIndex(o=>o.id===key.answer);
    assert(index>=0);
    positions[index]++;
    const rank=options.slice().sort((a,b)=>a.label.length-b.label.length).findIndex(o=>o.id===key.answer);
    counts[rank]++;
    max.answer=Math.max(max.answer,options[index].label.length);
  }
  assert.deepEqual(positions,[4,4,4]);
  assert.deepEqual(counts,[4,4,4]);
  assert([...hits.values()].every(n=>n.right*3===n.shown));
  return {positionCounts:positions,lengthCueCounts:counts,maximumCharacters:max,optionsMarked:36};
}

function runDeals(trial,game,practice) {
  const {lesson,identity}=trial;
  const roles=['tutorial','main','main','main','main','main','boss','boss'];
  const gameRow={roles:JSON.stringify(game.roles),item_types:JSON.stringify(game.itemTypes)};
  const originals=dealer.itemsOf(lesson);
  const seen=new Set(), cover={tutorial:new Set(),main:new Set(),boss:new Set()};
  const sittings=dealer.sittingsOf(lesson);
  assert.equal(sittings.length,3);
  for(let i=0;i<100;i++){
    const seed='cs-practice-'+i;
    for(const sitting of sittings){
      const ids=dealer.dealSitting(lesson,identity,sitting,seed).flat();
      assert.equal(ids.length,new Set(ids).size);
      if(sitting.kind==='check'){
        assert(ids.every(id=>!practice.has(id)));
        assert.equal(ids.length,sitting.name==='mastery'?8:4);
        continue;
      }
      const output=dealItemsForStage({env:{lessonDealing:dealer}},{sha256:identity},lesson,sitting,gameRow,seed);
      assert.deepEqual(output.map(x=>x.identity),ids);
      assert.deepEqual(output.map(x=>x.role),roles);
      for(const item of output) {
        assert(practice.has(item.identity));
        const q=originals.get(item.identity);
        assert.equal(item.prompt,q.prompt);
        assert.equal(item.hint,null);
        assert.deepEqual(item.data,q.data);
        assert.deepEqual(Object.keys(item.data),['options']);
        for(const option of item.data.options)assert.deepEqual(Object.keys(option).sort(),['id','label']);
        assert(!('answer' in item || 'explanation' in item || 'key' in item || 'figure' in item));
        seen.add(item.identity);cover[item.role].add(item.identity);
      }
    }
  }
  const roleReach=Object.fromEntries(Object.entries(cover).map(([role,set])=>[role,set.size]));
  assert.deepEqual(roleReach,{tutorial:6,main:12,boss:6});
  return {distinctPracticeSeen:seen.size,roleReach,sittings:300,gameItems:800};
}

function rehearse(dir,settings,bank,negativeId) {
  const {ctx,bundle,standards}=settings;
  const lesson=structuredClone(ctx.lesson), key=structuredClone(ctx.key);
  const save=(file,value)=>writeFileSync(join(dir,file+'.json'),JSON.stringify(value,null,2)+'\n');
  assert(Object.keys(bank.pools).every(name=>!(name in lesson.pools)));
  lesson.questions.push(...bank.questions);
  Object.assign(lesson.pools,structuredClone(bank.pools));
  Object.assign(key.entries,bank.entries);
  save('key',key);
  save('lesson',lesson);
  assert.deepEqual(checkLesson(dir,{standards}).problems,[]);
  lesson.game=bundle.game;
  lesson.stages=proposedStages;
  save('lesson',lesson);
  const trial=checkLesson(dir,{standards,bundle:bundle.folder});
  assert.deepEqual(trial.problems,[],lesson.lessonId);
  assert.deepEqual(trial.lesson.worksheet,ctx.lesson.worksheet);
  assert.deepEqual(trial.lesson.checks,ctx.lesson.checks);
  assert.deepEqual(trial.lesson.questions.slice(0,ctx.lesson.questions.length),ctx.lesson.questions);
  for(const [name,pool] of Object.entries(ctx.lesson.pools))assert.deepEqual(trial.lesson.pools[name],pool);
  for(const [id,entry] of Object.entries(ctx.key.entries))assert.deepEqual(trial.key.entries[id],entry);
  const result=runDeals(trial,bundle.game,new Set(Object.keys(bank.entries)));
  lesson.pools['practice-1'].push(negativeId);
  save('lesson',lesson);
  const bad=checkLesson(dir,{standards,bundle:bundle.folder}).problems;
  assert(bad.some(p=>p.rule==='check-separate' && p.message.includes(negativeId)));
  return {...result,checkSeparateControlRejected:true};
}

export function exercise(settings){
  const {ctx,bank,sourceDir}=settings;
  const {lesson}=ctx;
  const checks=dealer.sittingsOf(lesson);
  const worksheet=QUESTION_SECTIONS.flatMap(s=>lesson.worksheet[s]??[]);
  assert.deepEqual(checks.map(s=>[s.name,dealer.asked(s),s.passPercent]),[['mastery',8,75],['review',4,75]]);
  const protectedIds=new Set(checks.flatMap(s=>[...dealer.reachable(lesson,s)]));
  assert.equal(worksheet.length+protectedIds.size,ctx.items.size);
  assert.deepEqual(new Set([...worksheet,...protectedIds]),new Set(ctx.items.keys()));
  const ids=bank.questions.map(q=>q.id);
  assert.equal(new Set(ids).size,12);
  assert.deepEqual(Object.values(bank.pools).flat(),ids);
  assert.deepEqual(Object.keys(bank.entries),ids);
  assert(ids.every(id=>!worksheet.includes(id)&&!protectedIds.has(id)));
  const stats=statsOf(bank,ctx);
  const temp=mkdtempSync(join(tmpdir(),'gek-cs-practice-'));
  try{
    const dir=join(temp,'v1');
    cpSync(sourceDir,dir,{recursive:true});
    const result=rehearse(dir,settings,bank,[...protectedIds][0]);
    return {worksheet:worksheet.length,protectedUnique:protectedIds.size,practice:ids.length,...stats,...result};
  }finally{rmSync(temp,{recursive:true,force:true})}
}
