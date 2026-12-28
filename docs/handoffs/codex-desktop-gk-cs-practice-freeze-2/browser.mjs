// Run under the GEK Chrome lease. One real message channel per question, no key on the page.
import {createServer} from 'node:http';
import {join,extname} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {checkBundle,TYPES} from '../../../tools/check-bundle.mjs';
import {launchChrome} from '../codex-gk-games-batch-1/launch.mjs';

const here=import.meta.dirname;
const files=new Map([['/protocol.js','site/js/game-protocol.js']]);
const questions=new Map(), manifests={};
function collect(entry,dir){
  const id=entry.bundleId;
  if(!questions.has(id)){
    const where=entry.alsoTestedManifest?'ag-gk-games-batch-2':'codex-gk-games-batch-1';
    const path=join(here,'..',where,'content/games',id,'1');
    const {manifest,manifestSha256,problems}=checkBundle(path);
    assert.deepEqual(problems,[]);
    manifests[id]=manifestSha256;
    for(const f of manifest.files)files.set('/'+id+'/'+f.path,join(path,f.path));
    questions.set(id,[]);
  }
  assert.equal(manifests[id],entry.alsoTestedManifest??entry.observedManifest);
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
const server=createServer((req,res)=>{
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end(host);
  const file=files.get(req.url);
  if(!file)return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':TYPES[extname(file)],'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'"}).end(readFileSync(file));
});

function measure(doc,q,w,h){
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
  return {errors,firstView,minTap:Math.floor(minTap)};
}

async function present(id,q,measure,w,h){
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
    throw Error(q.itemId+' timed out '+events.map(m=>m.type).join('/'));
  }
  frame.contentWindow.postMessage({gek:1,type:'connect'},location.origin,[channel.port2]);
  await until(()=>events.some(m=>m.type==='ready' && m.id===id));
  send('init',{mode:'calm',reducedMotion:true,sound:false,preview:true,theme:null,state:null,total:8,done:1,itemTypes:['choose-one','number-entry']});
  await until(()=>events.some(m=>m.type==='need-item'));
  send('item',q);
  await until(()=>doc.getElementById('prompt')?.textContent===q.prompt);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const view=measure(doc,q,w,h);
  const i=Number(q.itemId.slice(-2))%3;
  const buttons=doc.querySelectorAll('#choices button, #work button.choice');
  buttons[i].click();
  await until(()=>events.some(m=>m.type==='answer'));
  const answer=events.find(m=>m.type==='answer');
  if(answer.itemId!==q.itemId||answer.value.option!==q.data.options[i].id)failures.push('selection mismatch');
  window.endItem=()=>{send('stop');port.close()};
  return {id:q.itemId,width:w,view,failures};
}

const results=[];
let chrome;
try{
  await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
  chrome=await launchChrome({args:['--mute-audio','--disable-background-networking']});
  const page=await chrome.openPage('K CS');
  await page.send('Emulation.setDeviceMetricsOverride',{width:1024,height:660,deviceScaleFactor:1,mobile:false});
  await page.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  await page.waitFor('#ready');
  for(const [id,items] of questions){
    for(const q of items)for(const [w,h] of [[1024,600],[320,640]]){
      const row=await page.eval('('+present.toString()+')('+JSON.stringify(id)+','+JSON.stringify(q)+','+measure.toString()+','+w+','+h+')');
      results.push(row);
      if(['play-m4-l02-02','play-m3-l05-08','play-m3-l01-04','play-m1-l04-09'].includes(q.itemId)){
        const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82,clip:{x:0,y:0,width:w,height:h,scale:1}});
        writeFileSync(join(here,q.itemId+'-'+w+'.jpg'),Buffer.from(data,'base64'));
      }
      await page.eval('window.endItem()');
    }
    console.log(id,items.length);
  }
  assert.equal(results.length,504);
  const views={};
  for(const width of [1024,320]){
    const rows=results.filter(r=>r.width===width).map(r=>[r.id,r.view]);
    const errors=rows.filter(([,v])=>v.errors.length).map(([id,v])=>[id,v.errors]);
    const scroll=rows.filter(([,v])=>!v.firstView).map(([id])=>id);
    views[width]={tested:rows.length,minTap:Math.min(...rows.map(([,v])=>v.minTap)),errors,scroll};
    console.log(width,'errors',errors.length,'scroll',scroll.length);
  }
  const failures=results.filter(r=>r.failures.length).map(r=>[r.id,r.width,r.failures]);
  const report={chrome:chrome.version.product,manifests,views,selections:results.length,failures,problems:page.problems};
  writeFileSync(join(here,'browser.json'),JSON.stringify(report,null,2)+'\n');
  console.log('failures',failures.length,'browser errors',page.problems.length);
}finally{
  await chrome?.close();
  server.closeAllConnections();
  server.close();
}
