// Check the saved observations against original banks, manifests, screenshots and prior misses.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const dir=import.meta.dirname, old='docs/audits/codex-01a2aa52-cs-practice';
const output=process.argv[2]||join(dir,'evidence/chrome');
const read=(...paths)=>readFileSync(join(...paths));
const json=(...paths)=>JSON.parse(read(...paths));
const hash=data=>createHash('sha256').update(data).digest('hex');
const baseline=json(old,'browser.json');
const ids=new Set(baseline.views['320'].scroll);
const mobile=json(dir,'stage.json').bundles;
const current=json(output,'browser.json');
const results=json(output,'items.json');
const probes=json(output,'states.json');
const observed=json(output,'resources.json');
const statesBase='docs/audits/codex-01a2aa52-g1-number-entry/baseline.json';
assert.equal(hash(read(statesBase)),'e068ed170c306d07f5e525f0f93e016bd2a52286cb5cc43faa1a815a5592a950');
const inputs=new Map();
for(const n of [1,2,3,4]){
  const root='docs/handoffs/codex-desktop-gk-cs-practice-'+(n<=2?'':'freeze-2/')+'batch-'+n;
  for(const e of json(root,'ALIGNMENT.json').lessons){
    const bank=json(root,e.bank.file);
    for(const q of bank.questions){
      assert(!inputs.has(q.id));
      const selected=q.data.options[Number(q.id.slice(-2))%3].id;
      inputs.set(q.id,{game:e.bundleId,selected});
    }
  }
}
assert.equal(inputs.size,252);
assert.equal(ids.size,100);
assert.equal(results.length,756);
assert.equal(current.selections,results.length);
assert.deepEqual(current.problems,[]);
assert.deepEqual(current.failures,[]);
assert.equal(current.protocol,hash(read('site/js/game-protocol.js')));
const games=Object.keys(baseline.manifests);
assert.equal(games.length,6);
const fixes=Object.fromEntries(mobile.map(m=>[m.id,[]]));
const checks=[];
for(const [width,height] of [[320,640],[390,844],[1024,600]]){
  const slice=results.filter(r=>r.width===width&&r.height===height);
  assert.deepEqual(new Set(slice.map(r=>r.id)),new Set(inputs.keys()));
  for(const r of slice){
    assert.deepEqual({game:r.game,selected:r.selected},inputs.get(r.id));
    assert.deepEqual(r.view.errors,[]);
    assert.deepEqual(r.failures,[]);
    assert(r.view.firstView&&r.view.minTap>=54);
    if(width===320&&ids.has(r.id))fixes[r.game].push(r.id);
  }
  for(const game of games){
    const changed=mobile.find(m=>m.id===game);
    const root=changed?dir:'docs/handoffs/codex-gk-games-batch-1';
    const path=join(root,'content/games',game,'1');
    const want=changed?.after??baseline.manifests[game];
    assert.equal(current.manifests[game],want);
    assert.equal(hash(read(path,'manifest.json')),want);
    const css=read(path,'game.css');
    assert.deepEqual(observed.find(r=>r.w===width&&r.id===game),
      {id:game,w:width,path:'/'+game+'/game.css',bytes:css.length,sha256:hash(css)});
    if(!changed)continue;
    const session=probes.find(s=>s.w===width&&s.h===height&&s.id===game);
    assert.deepEqual(session.roles.map(r=>r.role),['tutorial','main','bonus','boss']);
    assert(session.roles.filter(r=>r.role!=='bonus').every(r=>r.promptAndChoicesInView&&r.retryReachable));
    assert.deepEqual(session.failures,[]);
    assert.deepEqual(session.counts,{'pause-request':3,'hint-request':3,answer:7,'need-item':5,'save-state':8});
    const prior=json(statesBase).rows.find(r=>r.width===width&&r.id===game);
    assert.deepEqual(session.number,prior.tests.find(t=>!t.choose&&t.number===20));
  }
  const ag=slice.filter(r=>Object.hasOwn(fixes,r.game));
  assert.equal(ag.length,144);
  checks.push({width,height,firstView:slice.length,ag:ag.length,controls:slice.length-ag.length,
    formerMisses:ag.filter(r=>ids.has(r.id)).length,helpVisible:ag.filter(r=>r.view.helpVisible).length,
    minimumTarget:Math.min(...slice.map(r=>r.view.minTap))});
}
assert.deepEqual(new Set(Object.values(fixes).flat()),ids);
assert.equal(probes.length,9);
assert.equal(observed.length,18);
const samples={wide:[],phone:[],control:[],new:[]};
for(const file of readdirSync(output).filter(f=>f.endsWith('.jpg')).sort()){
  const from=file.endsWith('-1024.jpg')?'wide':existsSync(join(old,'phone-trial',file))?'phone':
    existsSync(join(old,file))?'control':'new';
  if(from!=='new')assert.equal(hash(read(output,file)),hash(read(old,from==='phone'?'phone-trial':'',file)));
  samples[from].push(file);
}
assert.deepEqual(Object.values(samples).map(list=>list.length),[5,6,2,2]);
process.stdout.write(JSON.stringify({checks,samples,resourceMatches:observed.length,sessionMatches:probes.length,fixes},null,2)+'\n');
