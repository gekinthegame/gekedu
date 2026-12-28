// Run with Node from the GEK checkout. All output stays in this review kit.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,extname} from 'node:path';
import {checkBundle,sha256,TYPES} from '../../../tools/check-bundle.mjs';
const kit=import.meta.dirname;
const src=path=>readFileSync(join(kit,'src',path));
const games=[
  ['train','k-train-car-builder','Train Car Builder','ticket','animals'],
  ['reef','k-reef-treasure-dive','Reef Treasure Dive','pearl','ocean-explorers'],
  ['rocket','k-rocket-star-hop','Rocket Star Hop','star','space-adventures']
];
const checks={};
for (const [key,id,title,prize,theme] of games) {
  const folder=join(kit,'content/games',id,'1');
  mkdirSync(folder,{recursive:true});
  const files=[];
  const image='assets/themes/'+theme+'/v1/backdrop.webp';
  const replacements={key,id,title,prize};
  const html=src('index.html').toString().replace(/@(key|id|title|prize)/g,(_,name)=>replacements[name]);
  function emit(path,bytes,origin='Original GEK Kindergarten game') {
    writeFileSync(join(folder,path),bytes);
    files.push({path,bytes:bytes.length,sha256:sha256(bytes),type:TYPES[extname(path)],origin,licence:'project-owned'});
  }
  emit('index.html',Buffer.from(html));
  for (const name of ['art.js','scene.js','core.js','game.css']) emit(name,src(name));
  emit('vehicle.js',src(key+'.js'));
  emit('backdrop.webp',readFileSync(join(kit,'../../..',image)),'Unchanged GEK theme from '+image);
  const spec={contract:1,kind:'game',id,version:1,title,entry:'index.html',engines:[],
    modes:['fast','calm'],itemTypes:['choose-one','number-entry'],roles:['tutorial','main','bonus','boss'],
    input:['keyboard','pointer','touch'],audio:'none',policy:[],files};
  writeFileSync(join(folder,'manifest.json'),JSON.stringify(spec,null,2)+'\n');
  const {problems,notes,manifestSha256}=checkBundle(folder);
  checks[id]={problems,notes,manifestSha256};
  if (problems.length) process.exitCode=1;
}
const report=JSON.stringify(checks,null,2);
console.log(report);
writeFileSync(join(kit,'evidence/checks.json'),report+'\n');
