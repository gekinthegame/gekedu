// From the GEK project root. Default is read-only. --stage requires an empty content destination.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {checkBundle} from '../../../tools/check-bundle.mjs';

const dir=import.meta.dirname;
const src=join(dir,'../gek-k-cs-mobile-sxlskF');
const build=process.argv[2]==='--stage';
const read=(...parts)=>readFileSync(join(...parts));
const hash=data=>createHash('sha256').update(data).digest('hex');
const digest=(...parts)=>hash(read(...parts));
const files=[];
function verifyList(root,name,expected,base=root){
  const raw=read(root,name);
  assert.equal(hash(raw),expected);
  const lines=raw.toString().trimEnd().split('\n');
  for(const line of lines){
    const [,sha,p]=line.match(/^([a-f0-9]{64})  (.+)$/);
    assert.equal(digest(base,p),sha,p);
  }
  return {digest:expected,count:lines.length};
}
const prior={
  review:verifyList(src,'SHA256SUMS','5789b10c6d6beafa0bb2729849a183f52b9a87f7f4cf6e122ab6dbb3b92767ec'),
  bundles:verifyList(src,'BUNDLE_SHA256SUMS','b1ee671669ad9c366859a4983c4dbd93fbe880357c8910dfdf8138ec384e0c0a'),
  inputs:verifyList(src,'evidence/INPUT_SHA256SUMS','3aab5fdbbb07323299a39ee09a96fe57e5bc5e6a37e23dad5c2d447addbb66ad','.'),
  controls:verifyList('docs/handoffs/codex-gk-games-batch-1','SHA256SUMS','ec18087affb3c9b077b994501be96dc8634c075b1f716a3d78618fd45430e70a'),
  original:verifyList('docs/handoffs/ag-gk-games-batch-2','SHA256SUMS','704c953ae99c0437d4060f17a9ea48d7284cb13b322dbd9291a050a9c306b7a6')
};
const suffix=read(dir,'tiles.css');
const inputHash='6ef8c2b1ccfb4274c65a4b757085a930bdd3691112356011a96301facaef15c3';
if(build)assert(!existsSync(join(dir,'content')));
const ids=JSON.parse(read(src,'stage.json')).bundles;
assert.equal(ids.length,3);

function verifyGame({id,after:before}){
  const path=join('content/games',id,'1');
  const a=join(src,path),b=join(dir,path);
  const source=checkBundle(a);
  assert.deepEqual(source.problems,[]);
  assert.equal(source.manifestSha256,before);
  const base=read(a,'game.css');
  assert.equal(base.length,5493);
  assert.equal(hash(base),inputHash);
  const style=Buffer.concat([base,suffix]);
  const expected=JSON.parse(read(a,'manifest.json'));
  const unchanged=[];
  for(const row of expected.files){
    const name=row.path, target=join(b,name);
    const css=name==='game.css';
    if(css)Object.assign(row,{sha256:hash(style),bytes:style.length});
    else unchanged.push(name);
    if(build){
      mkdirSync(dirname(target),{recursive:true});
      writeFileSync(target,css?style:read(a,name),{flag:'wx'});
    }
    assert(lstatSync(target).isFile());
    assert.deepEqual(read(target),css?style:read(a,name));
    files.push(relative(dir,target));
  }
  assert.equal(unchanged.length,12);
  const manifest=join(b,'manifest.json');
  files.push(relative(dir,manifest));
  if(build)writeFileSync(manifest,JSON.stringify(expected,null,2)+'\n',{flag:'wx'});
  assert.deepEqual(JSON.parse(read(manifest)),expected);
  const result=checkBundle(b);
  assert.deepEqual(result.problems,[]);
  assert.equal(result.manifestSha256,digest(manifest));
  assert.notEqual(result.manifestSha256,before);
  return {id,before,after:result.manifestSha256,checkBundle:result.problems,unchanged};
}

const bundles=ids.map(verifyGame);
const tree=readdirSync(join(dir,'content'),{recursive:true}).map(p=>join('content',p))
  .filter(p=>!lstatSync(join(dir,p)).isDirectory()).sort();
assert.deepEqual(tree,files.sort());
assert.equal(files.length,42);
const list=files.map(p=>digest(dir,p)+'  '+p+'\n').join('');
const checksum='BUNDLE_SHA256SUMS';
if(build)writeFileSync(join(dir,checksum),list,{flag:'wx'});
assert.equal(read(dir,checksum).toString(),list);
const styles=bundles.map(b=>read(dir,'content/games',b.id,'1/game.css'));
assert(styles.every(s=>s.equals(styles[0])));
const css={inputHash,originalBytes:5493,addedBytes:suffix.length,addition:hash(suffix),bytes:styles[0].length,sha256:hash(styles[0]),identical:styles.length};
const output={prior,bundles,unchanged:bundles.reduce((sum,b)=>sum+b.unchanged.length,0),css,sha256sums:hash(list)};
if(build)writeFileSync(join(dir,'stage.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(JSON.parse(read(dir,'stage.json')),output);
process.stdout.write(JSON.stringify({...output,bundles:bundles.map(b=>({...b,unchanged:b.unchanged.length}))})+'\n');
