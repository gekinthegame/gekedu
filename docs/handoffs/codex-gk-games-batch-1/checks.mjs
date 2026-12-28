// Deterministic checks complement Chrome. No browser, server, lesson files or real student data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {checkBundle} from '../../../tools/check-bundle.mjs';
import * as P from '../../../site/js/game-protocol.js';
const here=import.meta.dirname;
const read=name=>JSON.parse(readFileSync(join(here,'evidence',name)));
const browser=read('browser.json');
const checks=read('checks.json');
assert.deepEqual(browser.checks,checks);
assert.deepEqual(browser.problems,[]);
assert.equal(browser.results.length,39);

function node() {
  const listeners={};
  return {children:[],hidden:false,dataset:{},classList:{toggle(){},remove(){}},get childElementCount(){return this.children.length;},
    append(child){this.children.push(child);},
    replaceChildren(){this.children=[];},
    addEventListener(name,fn){listeners[name]=fn;},
    focus(){},click(){listeners.click();},setAttribute(){},
    getContext(){return {beginPath(){},arc(){},fill(){}};}};
}

function driver(source,id,prize,mode,state=null,done=0) {
  const controls={};
  const find=name=>controls[name]??=node();
  const listeners={},out=[],pending=new Map();
  let now=0,seq=0;
  const window={parent:{},makeStage:()=>({motion(){},paint(){},travel(){},retry(){},stop(){}}),
    addEventListener:(type,fn)=>{listeners[type]=fn;}};
  const document={body:{dataset:{game:id,prize}},getElementById:find,querySelector:node,createElement:node,addEventListener(){}};
  const port={postMessage:m=>out.push({...structuredClone(m),at:now}),close(){}};
  runInNewContext(source,{window,document,performance:{now:()=>now},
    setTimeout(fn,delay){pending.set(++seq,{fn,at:now+delay});return seq;},
    clearTimeout(timer){pending.delete(timer);}});
  const deliver=(type,data={})=>port.onmessage({data:{gek:1,type,...data}});
  function flush(){
    let rounds=0;
    while(pending.size) {
      assert.ok(++rounds<10);
      const [key,job]=pending.entries().next().value;
      pending.delete(key);
      now=job.at;
      job.fn();
    }
  }
  const events=type=>out.filter(m=>m.type===type);
  const connect={source:window.parent,data:{gek:1,type:'connect'},ports:[port]};
  listeners.message({...connect,source:{}});
  assert.equal(out.length,0);
  listeners.message(connect);
  listeners.message(connect);
  assert.equal(out.length,1);
  deliver('init',{mode,reducedMotion:false,preview:true,sound:false,theme:null,state,total:2,done});
  return {find,deliver,events,flush};
}

function allTiles(make) {
  let taps=0;
  for (const digits of [1,2]) {
    const {find,deliver,events,flush}=make();
    deliver('item',{itemId:'math',role:'main',itemType:'number-entry',data:{maxDigits:digits},
      prompt:'A ● ●   ● ● ●. B ● ● ● ● ●   ○ ○.',tryNumber:1});
    const sets=find('prompt').children.filter(c=>c.className==='dots');
    assert.deepEqual(sets.map(s=>s.children.map(g=>g.children.length)),[[2,3],[5,2]]);
    const options=find('choices').children;
    assert.equal(options.length,digits===1?10:21);
    for (const [n,button] of options.entries()) {
      button.click();
      button.click();
      assert.equal(events('answer').length,n+1);
      assert.deepEqual(events('answer').at(-1).value,{number:n});
      deliver('rejected',{itemId:'math',reason:'not-kept'});
      taps++;
    }
    const text='Read this hint. '.repeat(18).trim();
    deliver('hint',{itemId:'math',text});
    flush();
    const chunks=events('announce');
    assert.equal(chunks.length,2);
    assert.ok(chunks[1].at-chunks[0].at>=1000);
    assert.equal(chunks.map(m=>m.text).join(' '),text);
    assert.ok(chunks.every(m=>m.text.length<=P.LIMITS.textChars));
  }
  return taps;
}

function compare(make,pattern) {
  const d=make();
  for (const [idx,hit] of [...pattern].entries()) {
    const itemId='q'+idx;
    d.deliver('item',{itemId,itemType:'choose-one',role:'boss',data:{options:[{id:'a',label:'A'},{id:'b',label:'B'}]},prompt:'Choose.',tryNumber:1});
    d.find('choices').children[0].click();
    d.deliver('result',{itemId,correct:hit==='1',done:true});
    d.flush();
    d.find('next').click();
  }
  const state=d.events('save-state').at(-1).state;
  const score=Number(pattern[0])+Number(pattern[1]);
  assert.equal(state.boss,score);
  const reload=make(state,2);
  reload.deliver('pause');
  reload.deliver('resume');
  const endings=[d,reload].map(host=>{
    host.deliver('finished',{summary:{done:2}});
    host.flush();
    const last=host.events('announce').at(-1).text;
    assert.ok(last.includes('Boss '+score+' of 2.'));
    const reset=host.events('save-state').at(-1).state;
    assert.deepEqual(reset,{v:1,stars:0,boss:0,bossReached:false});
    return last;
  });
  assert.equal(endings[0],endings[1]);
}

for (const [id,record] of Object.entries(checks)) {
  const dir=join(here,'content/games',id,'1');
  const current=checkBundle(dir);
  assert.deepEqual(current.problems,[]);
  assert.equal(current.manifestSha256,record.manifestSha256);
  const scan=read(id+'-scan.json');
  assert.equal(scan.manifestSha256,current.manifestSha256);
  assert.ok(scan.score>=95);
  const source=readFileSync(join(dir,'core.js'),'utf8');
  const prize=readFileSync(join(dir,'index.html'),'utf8').match(/data-prize="(\w+)"/)[1];
  let taps=0;
  const cases=browser.results.filter(r=>r.id===id);
  assert.equal(cases.length,13);
  for (const mode of ['calm','fast']) {
    const make=(state,done)=>driver(source,id,prize,mode,state,done);
    taps+=allTiles(make);
    for (const pattern of ['00','01','10','11']) {
      compare(make,pattern);
      const row=cases.find(r=>r.mode===mode && r.pattern===pattern);
      assert.equal(row.end,row.replay);
      assert.equal(row.score,Number(pattern[0])+Number(pattern[1]));
    }
  }
  console.log(id,'OK',taps,'tile values checked, 8 boss announcement pairs, 4 hint splits, 13 Chrome cases, scan',scan.score);
}
