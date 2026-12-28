// Independent key checks on the emitted JSON, without the authoring text or compiler.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,basename} from 'node:path';
import {createHash} from 'node:crypto';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[.,!?“”‘’:_\s-]/gu,'');
const prompts=new Set(), existing=new Set(), ids=new Set();
const totals={lessons:0,questions:0,originals:0,protected:0,worksheetReferences:0,options:0,sittings:0,gameItems:0,additionalAGTrials:0};
const solved={};
const maxima={prompt:0,label:0,explanation:0};
const outcomes=[];

function chart(p) {
  const rows=[...p.matchAll(/(\w+) ([|*]+)/g)].map(([,label,marks])=>[label,marks.length]);
  assert(rows.length===2 || rows.length===3,p);
  const counts=rows.map(([,count])=>count);
  const named=n=>{
    const matches=rows.filter(([,count])=>count===n);
    assert.equal(matches.length,1,p);
    return matches[0][0];
  };
  if(p.includes('most'))return named(Math.max(...counts));
  if(p.includes('fewest'))return named(Math.min(...counts));
  if(p.includes('three caps'))return named(3);
  if(p.includes('four puppets'))return named(4);
  if(p.includes(' in all'))return String(counts.reduce((a,b)=>a+b,0));
  if(p.includes('more drums'))return String(Object.fromEntries(rows).Drums-Object.fromEntries(rows).Cars);
  if(p.includes('more space'))return String(Object.fromEntries(rows).Space-Object.fromEntries(rows).Pets);
  if(p.includes('votes for boats'))return String(Object.fromEntries(rows).Boats);
  if(p.includes('fox teams'))return String(Object.fromEntries(rows).Foxes);
  assert.fail(p);
}
function pattern(p) {
  if(p.includes('one clap and then two taps'))return ['A','B','B'].join(' ');
  const runs=[...p.matchAll(/(?:[KMT123AB*+=_] ){3,}[KMT123AB*+=_]/g)];
  assert.equal(runs.length,1,p);
  const seq=runs[0][0].split(' ');
  const interval=p.includes('pair')?2:3;
  const unit=seq.slice(0,interval);
  assert(!unit.includes('_'));
  seq.forEach((s,i)=>{if(s!=='_')assert.equal(s,unit[i%interval],p)});
  if(interval===2||unit.includes('A'))return unit.join(' ');
  const index=seq.includes('_')?seq.indexOf('_'):seq.length;
  return unit[index%interval];
}
function typing(p) {
  const word=p.match(/\b(MAP|SUN|BUS)\b/)?.[1];
  if(word){
    if(/starts the word|before U|first/.test(p))return word[0];
    if(/middle|next/.test(p))return word[1];
    if(/finish/.test(p))return word[2];
  }
  if(p.includes('gap'))return 'Space bar';
  if(p.includes('extra G'))return 'Backspace';
  const result=p.replace(/^A child /,'').match(/\b[A-Z]\b/g).join('');
  assert.match(result,/^H[AOI]T$/,p);
  return result;
}
const solvers={'m1-l05':typing,'m3-l05':pattern,'m4-l02':chart};

function inspectBank(bank,code) {
  const qById=new Map(bank.questions.map(q=>[q.id,q]));
  for(const pool of Object.values(bank.pools)){
    const slots=[0,0,0],frequencies=new Map();
    assert.equal(pool.length,6);
    for(const id of pool){
      assert(!ids.has(id),id);ids.add(id);
      const {prompt,data:{options}}=qById.get(id);
      const tag=normalize(prompt);
      assert(tag && !prompts.has(tag),prompt);prompts.add(tag);
      const {answer,explanation}=bank.entries[id];
      const match=options.filter(o=>o.id===answer);
      assert.equal(match.length,1,id);
      slots[options.indexOf(match[0])]++;
      maxima.prompt=Math.max(maxima.prompt,prompt.length);
      maxima.explanation=Math.max(maxima.explanation,explanation.length);
      for(const o of options){
        maxima.label=Math.max(maxima.label,o.label.length);
        const f=frequencies.get(o.label)??[0,0];
        f[0]++;f[1]+=Number(o.id===answer);
        frequencies.set(o.label,f);
      }
      if(Object.hasOwn(solvers,code)){
        const label=solvers[code](prompt);
        assert.equal(match[0].label,label,prompt);
        solved[code]=(solved[code]??0)+1;
      }
    }
    assert.deepEqual(slots,[2,2,2]);
    for(const pair of frequencies.values())assert.deepEqual(pair,[3,1]);
  }
}

for(let n=1;n<=4;n++){
  const base=join(import.meta.dirname,'../codex-desktop-gk-cs-practice-batch-'+n);
  const alignment=read(join(base,'ALIGNMENT.json'));
  assert(!alignment.apply && alignment.game===null && !alignment.stages.length);
  let count=0;
  for(const entry of alignment.lessons){
    const lesson=read(join(entry.sourceDir,'lesson.json'));
    assert.equal(lesson.lessonId,entry.lessonId);
    lesson.questions.forEach(q=>existing.add(normalize(q.prompt)));
    const file=join(base,entry.bank.file);
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),entry.bank.sha256);
    const bank=read(file);
    assert.equal(bank.lessonId,entry.lessonId);
    inspectBank(bank,basename(entry.lessonId));
    count+=bank.questions.length;
    totals.lessons++;
    totals.questions+=bank.questions.length;
    totals.originals+=lesson.questions.length;
    totals.protected+=entry.protectedUnique;
    totals.worksheetReferences+=entry.worksheet;
    totals.options+=entry.optionsMarked;
    totals.sittings+=entry.sittings;
    totals.gameItems+=entry.gameItems;
    totals.additionalAGTrials+=Number(Boolean(entry.alsoTestedManifest));
  }
  outcomes.push(count);
}
assert.deepEqual(outcomes,[84,36,72,60]);
assert.deepEqual(solved,{'m1-l05':12,'m3-l05':12,'m4-l02':12});
assert.equal(prompts.size,252);
for(const tag of prompts)assert(!existing.has(tag),tag);
assert.deepEqual([totals.originals,totals.protected,totals.worksheetReferences],[987,714,273]);
assert.deepEqual([totals.lessons,totals.options,totals.sittings,totals.gameItems],[21,756,6300,16800]);
console.log(JSON.stringify({byBatch:outcomes,totals,maxima,distinctPrompts:prompts.size,originalCollisions:0,
  solvedFromPrompt:solved,perSixPositions:[2,2,2],eachLabelPerSix:{shown:3,correct:1}},null,2));
