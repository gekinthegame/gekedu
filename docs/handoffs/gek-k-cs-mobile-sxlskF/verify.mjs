// From the project root. An optional argument checks the separate #3885 input as well.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {readFileSync, readdirSync, lstatSync} from 'node:fs';
import {checkBundle} from '../../../tools/check-bundle.mjs';

const here=import.meta.dirname, original='docs/handoffs/ag-gk-games-batch-2';
const trial='docs/audits/codex-01a2aa52-cs-practice', packet=process.argv[2];
const read=(...p)=>readFileSync(join(...p));
const json=(...p)=>JSON.parse(read(...p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const digest=(...p)=>hash(read(...p));
function checkList(path,expected,file='SHA256SUMS',base=path) {
  const data=read(path,file);
  assert.equal(hash(data),expected,path);
  const lines=String(data).trimEnd().split('\n');
  for(const line of lines){
    const [,sha,name]=line.match(/^([a-f0-9]{64})  (.+)$/);
    assert.equal(digest(base,name),sha,name);
  }
  return {sha256:expected,count:lines.length};
}
const stage=json(here,'stage.json');
const checked={
  ag:checkList(original,'704c953ae99c0437d4060f17a9ea48d7284cb13b322dbd9291a050a9c306b7a6'),
  controls:checkList('docs/handoffs/codex-gk-games-batch-1','ec18087affb3c9b077b994501be96dc8634c075b1f716a3d78618fd45430e70a'),
  firstMap:checkList('docs/handoffs/ag-gk-game-map-130','0dd6dcdf1a56f794234ed92be132aff05825ddb232980ddd541190b59a634253'),
  audit:checkList(trial,'718879ba950fa0f53e2d2452dae48f837eff8e7dc8eee1bfc55c0810ee43a1e3'),
  batch1:checkList('docs/handoffs/codex-desktop-gk-cs-practice-batch-1','289945bf521f6ab5ec3e685fb74fe03a8de0d0e3b9fc0644f6cbf45e814cc7f4'),
  batch2:checkList('docs/handoffs/codex-desktop-gk-cs-practice-batch-2','4e626b6192c32068da688ee592e385a011b3bb5ebffe2aa051aacf554d324c15'),
  practice:checkList(trial,'933e4d277a8d403111ea2eabbd23e66e5d87018e773b732efb4f1458ab0fcd51','PRACTICE_SHA256SUMS','.'),
  staged:checkList(here,stage.sha256sums,'BUNDLE_SHA256SUMS')
};
if(packet)checked.packet=checkList(packet,'cabb96a24831215ad692b942ade57940a1d320d601bde0b26b3fa9aca506dafd');
const maps={freeze2:digest(original,'GRADE_K_GAME_MAP.json'),prior:digest('docs/handoffs/ag-gk-game-map-130/GRADE_K_GAME_MAP.json')};
const phone=read(trial,'phone.css');
assert.equal(hash(phone),'233dabe970942a00beecbfe35cbd1e36278522616fb4a67a61cee03ea898dd7e');
const baseHash='7e131172377190929c5570c723db6cb802ea95daf7703579e32d8aedd71ccf73';
const finalHash='6ef8c2b1ccfb4274c65a4b757085a930bdd3691112356011a96301facaef15c3';
const bundles=[];
const ids=stage.bundles.map(b=>b.id).sort();
assert.deepEqual(readdirSync(join(here,'content/games')).sort(),ids);
assert.equal(ids.length,3);
for(const {id,before,after} of stage.bundles) {
  const rel=join('content/games',id,'1');
  const src=join(original,rel), dst=join(here,rel);
  const a=checkBundle(src), b=checkBundle(dst);
  for(const [check,dir,sha] of [[a,src,before],[b,dst,after]]) {
    assert.deepEqual(check.problems,[]);
    assert.equal(check.manifestSha256,sha);
    assert.equal(digest(dir,'manifest.json'),sha);
  }
  const base=read(src,'game.css'), style=read(dst,'game.css');
  assert.equal(base.length,4485);
  assert.equal(hash(base),baseHash);
  assert.deepEqual(style,Buffer.concat([base,phone]));
  assert.equal(style.length,5493);
  assert.equal(hash(style),finalHash);
  if(packet)assert.deepEqual(style,read(packet,rel,'game.css'));
  const expected=json(src,'manifest.json');
  const row=expected.files.find(f=>f.path==='game.css');
  Object.assign(row,{bytes:5493,sha256:finalHash});
  assert.deepEqual(json(dst,'manifest.json'),expected);
  const tree=readdirSync(dst,{recursive:true}).filter(p=>!lstatSync(join(dst,p)).isDirectory());
  assert.deepEqual(tree.sort(),['manifest.json',...expected.files.map(f=>f.path)].sort());
  const unchanged=expected.files.map(f=>f.path).filter(p=>p!=='game.css');
  assert.equal(unchanged.length,12);
  for(const path of unchanged){
    assert(lstatSync(join(dst,path)).isFile());
    assert.deepEqual(read(src,path),read(dst,path));
  }
  bundles.push({id,before,after,checkBundle:[a.problems,b.problems],unchanged});
}
const banks=[],prompts=[];
for(const n of [1,2,3,4]){
  const dir='docs/handoffs/codex-desktop-gk-cs-practice-'+(n<=2?'':'freeze-2/')+'batch-'+n;
  for(const e of json(dir,'ALIGNMENT.json').lessons){
    const game=e.bundleId, code=e.lessonId.split('/').at(-1), sha=digest(dir,e.bank.file);
    assert.equal(sha,e.bank.sha256);
    if(!ids.includes(game))continue;
    banks.push({game,code,sha});
    for(const q of json(dir,e.bank.file).questions)prompts.push([game,q.id,q.prompt,q.data.options.map(o=>o.label)]);
  }
}
assert.equal(prompts.length,144);
const ordered=rows=>rows.toSorted((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
if(packet){
  assert.deepEqual(ordered(banks),ordered(json(packet,'practice-input.json')));
  const given=json(packet,'questions.json').flatMap(g=>g.questions.map(q=>[g.game,...q]));
  assert.deepEqual(ordered(prompts),ordered(given));
  assert.deepEqual(json(packet,'sources.json').recordedBaseline.views['320'].scroll,json(trial,'browser.json').views['320'].scroll);
}
const css={baseHash,phoneHash:hash(phone),finalHash,bytes:[4485,phone.length,5493],copies:bundles.length};
const counts={unchanged:bundles.reduce((sum,b)=>sum+b.unchanged.length,0),banks:banks.length,questions:prompts.length};
process.stdout.write(JSON.stringify({bundles,counts,css,maps,checked},null,2)+'\n');
