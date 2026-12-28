// Check the saved observations against original banks, manifests, screenshots and prior misses.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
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
const source=join(dir,'../gek-k-cs-mobile-sxlskF/evidence/chrome');
const priorStates=json(source,'states.json');
assert.deepEqual(results,json(source,'items.json'));
assert.deepEqual(json(output,'accessibility.json'),json(source,'accessibility.json'));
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
    const prior=priorStates.find(r=>r.w===width&&r.id===game);
    assert.deepEqual(session.original,prior.number);
    assert.deepEqual(session.number,{...prior.number,gridOverflowPx:0,panelOverflowPx:0});
    assert.deepEqual(session.roles.filter(r=>r.role!=='bonus'),prior.roles.filter(r=>r.role!=='bonus'));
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
const shots=readdirSync(source).filter(f=>f.endsWith('.jpg')).sort();
assert.equal(shots.length,15);
const choiceImageDifferences=shots.filter(file=>hash(read(output,file))!==hash(read(source,file)));
const rows=json(output,'numbers.json');
const widths=[320,360,375,379,380,390,414,439,440,480,481,499,500,519,520,521,568,768,1024,1280];
assert.equal(rows.length,3*widths.length);
const byWidth=[];
for(const w of widths){
  const group=rows.filter(r=>r.w===w);
  assert.deepEqual(new Set(group.map(r=>r.id)),new Set(mobile.map(m=>m.id)));
  for(const r of group){
    assert.equal(r.sheet.sha256,hash(read(dir,'content/games',r.id,'1/game.css')));
    assert.equal(r.sheet.w,w);
    assert.equal(r.sheet.id,r.id);
    assert.deepEqual(r.tests.map(t=>t.submitted),[20,9,120,21]);
    assert.deepEqual(r.tests.map(t=>t.count),[21,10,21,21]);
    for(const t of r.tests){
      assert.equal(t.value,t.submitted);
      assert(t.together&&t.minTile>=54&&t.gridHeight<=r.h);
      assert.equal(t.cols,w<=520?Math.floor((w-20)/60):7);
      for(const stage of [t,t.withHint].filter(Boolean)){
        assert.deepEqual([stage.grid,stage.console,stage.document,stage.consoleY],[0,0,0,0]);
      }
    }
  }
  const first=group.map(r=>r.tests[0]),long=group.map(r=>r.tests.at(-1));
  byWidth.push({width:w,height:group[0].h,cols:first[0].cols,shortGridAtTop:first.filter(t=>t.allAtTop).length,
    shortActionsVisible:first.filter(t=>t.initialActions).length,shortGridScroll:Math.max(...first.map(t=>t.toSeeGrid)),
    shortPageScroll:Math.max(...first.map(t=>t.pageY)),longGridScroll:Math.max(...long.map(t=>t.toSeeGrid)),
    longPageScroll:Math.max(...long.map(t=>t.pageY)),hintPageScroll:Math.max(...long.map(t=>t.withHint.pageY))});
}
const all=rows.flatMap(r=>r.tests);
const numeric={games:3,widths:widths.length,sessions:rows.length,cases:all.length,
  totalTileChecks:all.reduce((sum,t)=>sum+t.count,0),minTile:Math.min(...all.map(t=>t.minTile)),
  gridTogether:all.filter(t=>t.together).length,fullGrids:all.filter(t=>t.count===21).length,
  maxGridX:Math.max(...all.map(t=>t.grid)),maxConsoleX:Math.max(...all.map(t=>t.console)),
  maxDocumentX:Math.max(...all.map(t=>t.document)),maxConsoleY:Math.max(...all.map(t=>t.consoleY)),
  maxPageY:Math.max(...all.map(t=>t.pageY)),shortAllAtTop:rows.filter(r=>r.tests[0].allAtTop).length,
  inputTotals:Object.fromEntries([20,9,120,21].map(v=>[v,all.filter(t=>t.submitted===v).length]))};
const summary={numeric,byWidth,checks,choiceImagesIdentical:shots.length-choiceImageDifferences.length,
  choiceImageDifferences,choiceResultsIdentical:results.length,
  resources:observed.length+rows.length,mixedSessions:probes.length,fixes};
process.stdout.write(JSON.stringify(summary,null,2)+'\n');
