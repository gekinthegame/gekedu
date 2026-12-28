// Local synthetic host. Hold the project's shared Chrome slot for the run.
import {createServer} from 'node:http';
import {join,extname} from 'node:path';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {checkBundle,TYPES} from '../../../tools/check-bundle.mjs';
import {launchChrome} from './launch.mjs';
const here=import.meta.dirname;
const evidence=join(here,'evidence');
const checks=JSON.parse(readFileSync(join(evidence,'checks.json')));
const files=new Map([['/protocol.js',join(here,'../../../site/js/game-protocol.js')]]);
for (const id of Object.keys(checks)) {
  const dir=join(here,'content/games',id,'1');
  const {manifest,problems,manifestSha256}=checkBundle(dir);
  assert.deepEqual(problems,[]);
  assert.equal(manifestSha256,checks[id].manifestSha256);
  for (const f of manifest.files) files.set('/'+id+'/'+f.path,join(dir,f.path));
}
const wrapper='<!doctype html><style>*{border:0;margin:0}iframe{display:block;width:100vw;height:100vh}</style><iframe title="game"></iframe><script type="module">import * as P from "/protocol.js";window.P=P;document.body.id="ready"</script>';
const server=createServer((req,res)=>{
  if (req.url==='/') return res.writeHead(200,{'Content-Type':'text/html'}).end(wrapper);
  const file=files.get(req.url);
  if (!file) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':TYPES[extname(file)],'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'"}).end(readFileSync(file));
});

async function play({id,mode,pattern,sample}) {
  const P=window.P;
  const frame=document.querySelector('iframe');
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const errors=[];
  function expect(ok,why) { if (!ok) throw new Error([id,mode,pattern,why,...errors].join(' ')); }
  async function until(check,label) {
    for(let i=0;i<500;i++) {
      if(check())return;
      await wait(10);
    }
    expect(false,'timeout '+label+' '+doc.body.innerText.slice(0,120));
  }
  let doc,port,phase,paused,events;
  const $=q=>doc.querySelector(q);
  const buttons=()=>Array.from(doc.querySelectorAll('#choices button'));
  const saved=()=>events.filter(m=>m.type==='save-state').at(-1)?.state;
  const messages=type=>events.filter(m=>m.type===type);
  const settings={mode,reducedMotion:false,sound:false};
  const config={id,mode,pattern};
  function send(type,fields={}) {
    const m={gek:1,type,...fields};
    const shape=P.checkMessage(P.FROM_HOST,m);
    expect(shape.ok,shape.why);
    expect(P.HOST_LEGAL[type].includes(phase),type+' in '+phase);
    phase=({init:'idle',item:'showing',result:fields.done?'idle':'showing',finished:'finished',rejected:'showing'})[type]||phase;
    if (type==='pause'||type==='resume') paused=type==='pause';
    port.postMessage(m);
  }
  async function mount(done,state) {
    if (port) {send('stop');port.close();}
    const channel=new MessageChannel();
    port=channel.port1;
    events=[];
    phase='connecting';
    paused=false;
    const times=[];
    let last=-Infinity;
    port.onmessage=({data:m})=>{
      const now=performance.now();
      const shape=P.checkMessage(P.FROM_BUNDLE,m);
      if (!shape.ok) errors.push(shape.why);
      if (!P.legalNow(m.type,{state:phase,paused,mode,kind:'game'})) errors.push(m.type+' in '+phase);
      if (m.type==='save-state'&&!P.stateOk(m.state)) errors.push('state');
      if (m.type==='announce') {
        if (now-last<999) errors.push('announcement rate');
        last=now;
      }
      times.push(now);
      if (times.filter(t=>now-t<1000).length>30) errors.push('message rate');
      events.push(m);
      phase=({ready:'starting','need-item':'requested',answer:'pending'})[m.type]||phase;
    };
    const loaded=new Promise(resolve=>{frame.onload=resolve;});
    frame.src='/'+id+'/index.html';
    await loaded;
    doc=frame.contentDocument;
    frame.contentWindow.postMessage({gek:1,type:'connect'},'*',[channel.port2]);
    await until(()=>phase==='starting','ready');
    expect(events[0].id===id && events[0].version===1,'identity');
    send('init',{...settings,preview:true,theme:null,state,itemTypes:['choose-one','number-entry'],total:2,done});
    await until(()=>phase==='requested','request');
  }
  function task(i,role,prompt,labels,digits=2) {
    const q={itemId:'q'+i,role,tryNumber:1,itemType:labels?'choose-one':'number-entry',prompt,
      data:labels?{options:labels.map((label,n)=>({id:'o'+n,label}))}:{maxDigits:digits}};
    send('item',q);
    return q;
  }
  function measure() {
    const rects=buttons().map(b=>b.getBoundingClientRect());
    expect(rects.every(r=>r.width>=48 && r.height>=48),'small tap target');
    expect(doc.documentElement.scrollWidth<=innerWidth+1,'overflow');
    return {width:innerWidth,height:innerHeight,minWidth:Math.min(...rects.map(r=>r.width)),minHeight:Math.min(...rects.map(r=>r.height)),scrollHeight:doc.documentElement.scrollHeight};
  }
  async function tap(q,n,value) {
    const before=messages('answer').length;
    const btn=buttons()[n];
    btn.click();btn.click();
    await until(()=>phase==='pending','answer');
    await wait(8);
    const m=messages('answer').at(-1);
    expect(messages('answer').length===before+1 && m.itemId===q.itemId,'double submit');
    expect(P.answerShape({type:q.itemType,data:q.data},m.value).ok,'answer shape');
    expect(Object.values(m.value)[0]===value,'wrong value');
  }
  async function advance() {
    await until(()=>!$('#next').hidden && !$('#game').inert,'next');
    $('#next').click();
    await until(()=>phase==='requested','advance');
  }
  async function finish(score) {
    send('finished',{summary:{done:2}});
    await until(()=>$('#prompt').textContent==='Trip complete!' && saved()?.stars===0 && saved()?.bossReached===false,'end');
    const badge=$('#challenge');
    expect(score===null ? badge.hidden : !badge.hidden && badge.textContent==='Boss '+score+' of 2','boss at finish');
    expect(!saved().boss && !saved().bossReached,'reset');
    expect(errors.length===0,'protocol');
    return doc.body.innerText;
  }

  await mount(0,null);
  if (sample) {
    const titles={
      'k-train-car-builder':['How many dots?  ● ● ● ● ●   ● ● ●',null],
      'k-reef-treasure-dive':['Which animal has fins?',['A fish','A bird','A crab']],
      'k-rocket-star-hop':['Which word rhymes with sun?',['run','sit','red','hat']]
    };
    const wide=Array.from({length:6},(_,i)=>String(i)+'x'.repeat(59));
    const [prompt,options]=sample==='narrow'?['x'.repeat(290),wide]:titles[id];
    task(1,'main',prompt,options);
    await until(()=>buttons().length,'sample');
    await wait(100);
    const size=measure();
    expect(!errors.length,'sample');
    return {...config,sample,size};
  }
  if (pattern==='plain') {
    const q=task(1,'tutorial','Tap a number.',null,1);
    await until(()=>buttons().length===10,'short');
    $('#pause').click();
    await until(()=>messages('pause-request').length,'pause request');
    send('pause');
    await until(()=>$('#game').inert,'paused');
    buttons()[0].click();
    send('resume');
    await until(()=>!$('#game').inert,'resume');
    expect(!messages('answer').length,'answer while paused');
    $('#hint').click();
    await until(()=>messages('hint-request').length,'hint request');
    send('hint',{itemId:'q1',text:'Start here.'});
    await until(()=>$('#message').textContent==='Start here.','hint');
    await tap(q,0,0);
    send('waiting',{itemId:'q1'});
    await until(()=>$('#message').textContent==='Checking…','waiting');
    send('rejected',{itemId:'q1',reason:'not-kept'});
    await until(()=>!$('#choices').inert,'reject');
    await tap(q,9,9);
    send('result',{itemId:'q1',correct:false,done:false,feedback:'Look again.'});
    await until(()=>!$('#choices').inert,'retry');
    await tap(q,0,0);
    send('result',{itemId:'q1',correct:true,done:true});
    await advance();
    const q2=task(2,'bonus','Tap a number.',null);
    await until(()=>buttons().length===21,'tiles');
    const size=measure();
    await tap(q2,20,20);
    send('result',{itemId:'q2',correct:true,done:true});
    await advance();
    return {...config,size,end:await finish(null)};
  }
  let score=0;
  for(let i=0;i<2;i++){
    const q=task(i+1,'boss',i?'Pick a word.':'Look. ● ● ● ● ●   ● ○ ○',i?['red','blue','pink']:null);
    await until(()=>buttons().length>0 && saved()?.bossReached,'boss participation');
    if (!i) expect(doc.querySelectorAll('.dot').length===8 && doc.querySelectorAll('.open').length===2 && doc.querySelectorAll('.five').length===2,'dot cue');
    const hit=pattern[i]==='1';
    await tap(q,i?(hit?0:1):(hit?6:5),i?(hit?'o0':'o1'):(hit?6:5));
    if (!hit) send('pause');
    send('result',{itemId:q.itemId,correct:hit,done:true,...(!hit?{reveal:'Look at this example.'}:{})});
    if (hit) score++;
    await until(()=>!$('#next').hidden && saved()?.boss===score,'score');
    expect(saved().stars===score,'prizes');
    if (!hit) send('resume');
    await advance();
  }
  const finalSave=saved();
  const end=await finish(score);
  await mount(2,finalSave);
  send('pause');
  await until(()=>$('#game').inert,'reload pause');
  send('resume');
  const replay=await finish(score);
  expect(end===replay,'reload mismatch');
  expect(!messages('answer').length && messages('need-item').length===1,'no extra item');
  return {...config,score,finalSave,end,replay};
}

let chrome;
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  chrome=await launchChrome({args:['--mute-audio','--disable-background-networking']});
  const page=await chrome.openPage('Kindergarten');
  await page.send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  await page.waitFor('#ready');
  const results=[];
  const setSize=(width,height)=>page.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  const run=async args=>{
    const result=await page.eval('('+play.toString()+')('+JSON.stringify(args)+')');
    results.push(result);
    assert.deepEqual(page.problems,[]);
  };
  async function shot(name) {
    const {data}=await page.send('Page.captureScreenshot',{format:'png'});
    writeFileSync(join(evidence,name+'.png'),Buffer.from(data,'base64'));
  }
  for (const id of Object.keys(checks)) {
    await setSize(1024,600);
    await run({id,mode:'fast',sample:'landscape'});
    await shot(id);
    for (const mode of ['calm','fast']) {
      for (const pattern of ['plain','00','01','10','11']) {
        await run({id,mode,pattern});
        if (mode==='fast' && pattern!=='plain' && pattern!=='01') await shot(id+'-'+pattern);
      }
    }
    await setSize(320,640);
    await run({id,mode:'calm',sample:'phone'});
    await shot(id+'-phone');
    await run({id,mode:'calm',sample:'narrow'});
    console.log(id,'passed');
  }
  writeFileSync(join(evidence,'browser.json'),JSON.stringify({browser:chrome.version.product,checks,results,problems:page.problems},null,2)+'\n');
} finally {
  await chrome?.close();
  server.closeAllConnections();
  server.close();
}
