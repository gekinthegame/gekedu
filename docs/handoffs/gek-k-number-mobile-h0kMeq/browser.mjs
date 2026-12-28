// Run under the GEK Chrome lease. One real message channel per question, no key on the page.
import {createServer} from 'node:http';
import {join,extname} from 'node:path';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {checkBundle,TYPES} from '../../../tools/check-bundle.mjs';
import {launchChrome} from '../../handoffs/codex-gk-games-batch-1/launch.mjs';

import {runNumbers} from './numbers.mjs';
import {probeStates} from './states.mjs';

const output=process.env.GEK_TEST_OUTPUT;
assert(output,'Set GEK_TEST_OUTPUT to a new evidence directory');
mkdirSync(output);
const load=path=>JSON.parse(readFileSync(path));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const staged=new Map(load(join(import.meta.dirname,'stage.json')).bundles.map(b=>[b.id,b]));
const previous=load('docs/audits/codex-01a2aa52-cs-practice/browser.json');
const affected=new Set(previous.views['320'].scroll);
assert.equal(affected.size,100);
const source=join(import.meta.dirname,'../gek-k-cs-mobile-sxlskF/evidence/chrome');
const sourceManifests=load(join(source,'browser.json')).manifests;
const sourceStates=load(join(source,'states.json'));
const write=(name,data)=>writeFileSync(join(output,name+'.json'),JSON.stringify(data,null,2)+'\n');
const here=join(import.meta.dirname,'../../handoffs/codex-desktop-gk-cs-practice-freeze-2');
const accessibility=[];
const files=new Map([['/protocol.js','site/js/game-protocol.js']]);
const questions=new Map(), manifests={};
function collect(entry,dir){
  const id=entry.bundleId;
  if(!questions.has(id)){
    const root=staged.has(id)?import.meta.dirname:join(here,'../codex-gk-games-batch-1');
    const path=join(root,'content/games',id,'1');
    const {manifest,manifestSha256,problems}=checkBundle(path);
    assert.deepEqual(problems,[]);
    manifests[id]=manifestSha256;
    for(const f of manifest.files)files.set('/'+id+'/'+f.path,join(path,f.path));
    questions.set(id,[]);
  }
  const before=entry.alsoTestedManifest??entry.observedManifest;
  assert.equal(previous.manifests[id],before);
  if(staged.has(id))assert.equal(staged.get(id).before,sourceManifests[id]);
  assert.equal(manifests[id],staged.get(id)?.after??before);
  const bytes=readFileSync(join(dir,entry.bank.file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.bank.sha256);
  const bank=JSON.parse(bytes);
  for(const q of bank.questions)questions.get(id).push({itemId:q.id,prompt:q.prompt,data:q.data,itemType:q.type,tryNumber:1,role:'main'});
}
for(const n of [1,2,3,4]){
  const dir=n<3?join(here,'../codex-desktop-gk-cs-practice-batch-'+n):join(here,'batch-'+n);
  for(const entry of JSON.parse(readFileSync(join(dir,'ALIGNMENT.json'))).lessons)collect(entry,dir);
}
const host='<!doctype html><style>*{border:0;margin:0}iframe{display:block}</style><iframe title="practice"></iframe><script type="module">import * as P from "/protocol.js";window.P=P;document.body.id="ready";</script>';
const resources=new Map([...files].map(([path,file])=>[path,readFileSync(file)]));
const server=createServer((req,res)=>{
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end(host);
  const file=files.get(req.url);
  if(!file)return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':TYPES[extname(file)],'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'"}).end(resources.get(req.url));
});

function measure(doc,q,w,h,checkPhone){
  const title=doc.getElementById('prompt');
  const buttons=Array.from(doc.querySelectorAll('#choices button, #work button.choice'));
  const errors=[];
  if(buttons.length!==3 || title.textContent!==q.prompt)errors.push('prompt or count');
  const html=doc.documentElement;
  if(html.scrollWidth>w+1)errors.push('horizontal scroll');
  const visible=b=>{
    const r=b.getBoundingClientRect();
    return r.top>=-1 && r.bottom<=h+1 && r.left>=-1 && r.right<=w+1;
  };
  const firstView=visible(title)&&buttons.every(visible);
  const help=doc.getElementById('ask-hint');
  const helpVisible=help?visible(help):null;
  const sheet=doc.styleSheets[0];
  if(doc.styleSheets.length!==1||!sheet?.href?.endsWith('/game.css')||!sheet.cssRules.length||doc.adoptedStyleSheets.length)errors.push('stylesheet');
  if(doc.defaultView.innerWidth!==w||doc.defaultView.innerHeight!==h)errors.push('viewport');
  if(checkPhone){
    const hud=doc.getElementById('hud');
    const pause=doc.getElementById('pause-btn');
    if(!visible(hud)||!visible(pause)||pause.clientHeight<48)errors.push('header');
    if(doc.getElementById('stage-canvas').clientHeight===0 && !doc.body.classList.contains('answers-first'))errors.push('scene missing');
    if(doc.defaultView.getComputedStyle(title).fontSize!=='22px')errors.push('prompt font');
    for(const btn of buttons)if(doc.defaultView.getComputedStyle(btn).fontSize!=='19px')errors.push('choice font');
  }
  let minTap=Infinity;
  for(const [i,btn] of buttons.entries()){
    const r=btn.getBoundingClientRect();
    minTap=Math.min(minTap,r.width,r.height);
    const label=q.data.options[i].label;
    if((btn.querySelector('span:last-child')??btn).textContent!==label)errors.push('label '+i);
    if(btn.getAttribute('aria-label') && !btn.getAttribute('aria-label').includes(label))errors.push('accessible name '+i);
    if(btn.disabled||r.width<48||r.height<48)errors.push('target '+i);
  }
  for(const el of [title,...buttons]){
    if(el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)errors.push('clipping '+el.id);
    el.scrollIntoView({block:'nearest',behavior:'instant'});
    const r=el.getBoundingClientRect();
    if(!visible(el)||!el.contains(doc.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push('unreachable '+el.id);
  }
  doc.defaultView.scrollTo(0,0);
  return {errors,firstView,helpVisible,minTap:Math.floor(minTap)};
}

async function present(id,q,measure,w,h,checkPhone){
  const {P}=window;
  const frame=document.querySelector('iframe');
  frame.width=w;frame.height=h;
  const loaded=new Promise(resolve=>{frame.onload=resolve});
  frame.src='/'+id+'/index.html';
  await loaded;
  const doc=frame.contentDocument;
  const channel=new MessageChannel();
  const port=channel.port1;
  const events=[],failures=[];
  port.onmessage=({data:m})=>{
    const shape=P.checkMessage(P.FROM_BUNDLE,m);
    if(!shape.ok)failures.push(shape.why);
    events.push(m);
  };
  const send=(type,fields={})=>{
    const msg={gek:1,type,...fields};
    const shape=P.checkMessage(P.FROM_HOST,msg);
    if(!shape.ok)throw Error(shape.why);
    port.postMessage(msg);
  };
  async function until(test){
    for(let i=0;i<320;i++){
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    throw Error((q?.itemId??id)+' timed out '+events.map(m=>m.type).join('/'));
  }
  frame.contentWindow.postMessage({gek:1,type:'connect'},location.origin,[channel.port2]);
  await until(()=>events.some(m=>m.type==='ready' && m.id===id));
  send('init',{mode:'calm',reducedMotion:true,sound:false,preview:true,theme:null,state:null,total:q?8:4,done:q?1:0,itemTypes:['choose-one','number-entry']});
  await until(()=>events.some(m=>m.type==='need-item'));
  if(!q){
    window.fixture={doc,send,events,failures,until,port};
    return;
  }
  send('item',q);
  await until(()=>doc.getElementById('prompt')?.textContent===q.prompt);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const view=measure(doc,q,w,h,checkPhone);
  const i=Number(q.itemId.slice(-2))%3;
  const buttons=doc.querySelectorAll('#choices button, #work button.choice');
  window.pick=()=>buttons[i].click();
  window.waitForAnswer=async()=>{
    await until(()=>events.some(m=>m.type==='answer'));
    const answer=events.find(m=>m.type==='answer');
    if(answer.itemId!==q.itemId||answer.value.option!==q.data.options[i].id)failures.push('selection mismatch');
    window.endItem=()=>{send('stop');port.close()};
    return {game:id,id:q.itemId,width:w,height:h,view,failures,selected:answer.value.option};
  };
  return view;
}

const sizes=[[320,640],[390,844],[1024,600]];
const results=[], styles=[], states=[];
const show=(page,id,q,w,h)=>page.eval('('+present.toString()+')('+JSON.stringify(id)+','+JSON.stringify(q)+','+measure.toString()+','+w+','+h+','+(w<=480&&staged.has(id))+')');
async function checkResource(page,id,w,numeric=false){
  const {frameTree}=await page.send('Page.getFrameTree');
  const frame=frameTree.childFrames[0].frame;
  const url=new URL('game.css',frame.url);
  assert.equal(url.pathname,'/'+id+'/game.css');
  const response=await page.send('Page.getResourceContent',{frameId:frame.id,url:url.href});
  const received=Buffer.from(response.content,response.base64Encoded?'base64':'utf8');
  assert.deepEqual(received,readFileSync(files.get(url.pathname)));
  const record={id,w,path:url.pathname,bytes:received.length,sha256:hash(received)};
  if(!numeric)styles.push(record);
  return record;
}
async function checkNames(page,q,w){
  const {frameTree}=await page.send('Page.getFrameTree');
  const frameId=frameTree.childFrames[0].frame.id;
  const {nodes}=await page.send('Accessibility.getFullAXTree',{frameId});
  const names=role=>nodes.filter(n=>n.role.value===role).map(n=>n.name?.value);
  const headings=names('heading'),buttons=names('button');
  assert.equal(headings.at(-1),q.prompt.replace(/\s+/gu,' ').trim());
  const labels=q.data.options.map(o=>o.label);
  const expected=q.itemId.startsWith('play-m4')?labels.map((s,i)=>'Choice '+(i+1)+': '+s):labels;
  assert.deepEqual(buttons.filter(n=>!['Pause','Hint','Help'].includes(n)),expected);
  accessibility.push({id:q.itemId,w,headings,buttons});
}
async function testQuestions(page,id,items){
  for(const q of items)for(const [w,h] of sizes){
    await show(page,id,q,w,h);
    if(q===items[0])await checkResource(page,id,w);
    if(/^play-(m3-l05|m4-l02)-/.test(q.itemId))await checkNames(page,q,w);
    if(['play-m4-l02-02','play-m3-l05-08','play-m3-l01-04','play-m1-l04-09','play-m3-l01-05'].includes(q.itemId)){
      const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82,clip:{x:0,y:0,width:w,height:h,scale:1}});
      writeFileSync(join(output,q.itemId+'-'+w+'.jpg'),Buffer.from(data,'base64'));
    }
    results.push(await page.eval('window.pick();window.waitForAnswer()'));
    await page.eval('window.endItem()');
  }
  process.stdout.write(JSON.stringify({game:id,selections:items.length*sizes.length})+'\n');
}
async function testStates(page,id,items){
  for(const [w,h] of sizes){
    await show(page,id,null,w,h);
    const questions=items.filter(q=>affected.has(q.itemId)).slice(0,3);
    const run=await page.eval('('+probeStates.toString()+')(window.fixture,'+JSON.stringify(questions)+')');
    const original=sourceStates.find(row=>row.id===id&&row.w===w).number;
    const base={...original,gridOverflowPx:0,panelOverflowPx:0};
    states.push({id,w,h,...run,original});
    write('states',states);
    assert.deepEqual(run.number,base);
    assert.deepEqual(run.failures,[]);
  }
}
function summarize(width,height){
  const all=results.filter(r=>r.width===width);
  const changed=all.filter(r=>staged.has(r.game));
  const prior=all.filter(r=>affected.has(r.id));
  assert.equal(new Set(all.map(r=>r.id)).size,252);
  assert.equal(changed.length,144);
  assert.equal(prior.length,100);
  assert(prior.every(r=>staged.has(r.game)));
  const visible=rows=>rows.filter(r=>r.view.firstView).length;
  const games={};
  for(const id of staged.keys()){
    const rows=changed.filter(r=>r.game===id);
    games[id]={tested:rows.length,firstView:visible(rows),priorMisses:rows.filter(r=>affected.has(r.id)).length};
  }
  return {width,height,tested:all.length,firstView:visible(all),staged:changed.length,stagedFirstView:visible(changed),
    baselineMissesInView:visible(prior),controls:all.length-changed.length,helpInView:changed.filter(r=>r.view.helpVisible).length,
    minTap:Math.min(...all.map(r=>r.view.minTap)),errors:all.filter(r=>r.view.errors.length).map(r=>[r.id,r.view.errors]),
    scroll:all.filter(r=>!r.view.firstView).map(r=>r.id),games};
}
let chrome;
try{
  await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
  chrome=await launchChrome({args:['--mute-audio','--disable-background-networking']});
  const page=await chrome.openPage('K CS staged');
  await page.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await page.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  await page.waitFor('#ready');
  const trials=await runNumbers(page,staged.keys(),show,checkResource,output,write);
  for(const id of staged.keys())await testStates(page,id,questions.get(id));
  process.stdout.write(JSON.stringify({extraSessions:states.length,numericSessions:trials.length})+'\n');
  for(const [id,items] of questions)await testQuestions(page,id,items);
  write('accessibility',accessibility);
  write('resources',styles);
  write('items',results);
  assert.deepEqual(results,load(join(source,'items.json')));
  assert.deepEqual(accessibility,load(join(source,'accessibility.json')));
  const views=sizes.map(([w,h])=>summarize(w,h));
  const failures=results.filter(r=>r.failures.length).map(r=>[r.id,r.width,r.failures]);
  const report={chrome:chrome.version.product,manifests,views,selections:results.length,failures,problems:page.problems,
    cssSamples:styles.length,accessibility:accessibility.length,protocol:hash(resources.get('/protocol.js'))};
  write('browser',report);
  process.stdout.write(JSON.stringify(report)+'\n');
  assert.equal(results.length,756);
  assert.equal(accessibility.length,72);
  assert.equal(styles.length,18);
  assert.deepEqual(failures,[]);
  for(const view of views){
    assert.deepEqual(view.errors,[]);
    assert(view.minTap>=54);
    assert.deepEqual(view.scroll,[]);
  }
  assert.equal(states.length,9);
  assert.deepEqual(page.problems,[]);
  report.extraSessions=states.length;
  report.extraRoles=states.flatMap(s=>s.roles).length;
  write('browser',report);
  process.stdout.write(JSON.stringify({sessions:states.length,roles:report.extraRoles,numberOverflow:states.filter(s=>s.number.gridOverflowPx||s.number.panelOverflowPx).length,problems:page.problems})+'\n');
}finally{
  await chrome?.close();
  server.closeAllConnections();
  server.close();
}
