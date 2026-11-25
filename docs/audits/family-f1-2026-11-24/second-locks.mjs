import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { handle as original } from '/Users/quinonesfam/Desktop/gekeducation/api/src/app.js';
import { memoryDatabase, config, packFiles, gatedDatabase, waitForGate } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/direct.mjs';
import { directFamily, PACK, P } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/lesson-family.mjs';
import { importPackDrafts } from '/Users/quinonesfam/Desktop/gekeducation/api/src/learning.js';
import { randomUUID } from 'node:crypto';
const root='/Users/quinonesfam/Desktop/gekeducation';
const out='/private/tmp/gek-f1-audit-20261123';
const findings=[];
async function mutant(name, target) {
  const dir=`${out}/mutation-${name}`;
  mkdirSync(dir,{recursive:true}); cpSync(`${root}/api/src`,`${dir}/src`,{recursive:true});
  writeFileSync(`${dir}/package.json`,'{"type":"module"}');
  const p=`${dir}/src/learning.js`,s=readFileSync(p,'utf8');
  assert.equal(s.split(target).length,2);
  writeFileSync(p,s.replace(target,target.replace('family_id = @family','@family IS NOT NULL')));
  return (await import(`${dir}/src/app.js`)).handle;
}
async function call(handler, client, db, method, path, body) {
  const headers=client.headersFor(method,{}); if(body!==undefined) headers['content-type']='application/json';
  const res=await handler(new Request(client.api+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),{db,config,clientAddress:client.address,packFiles,seedPacks:true,log:console.error});
  return {status:res.status,body:await res.json()};
}
const titleMutant=await mutant('title',`SELECT * FROM pack_version WHERE family_id = @family AND pack_id = ? AND state <> 'draft' ORDER BY version DESC LIMIT 1`);
const insertMutant=await mutant('approval',`WHERE EXISTS (SELECT 1 FROM pack_version WHERE family_id = @family AND pack_id = ? AND version = ? AND state = 'approved' AND sha256 = ?)`);
{
 const db=memoryDatabase();
 try {
  const a=await directFamily(db,null,{bystander:false}); const b=await directFamily(db,null,{bystander:false});
  const pack=JSON.parse(packFiles[0].text); pack.version=2; pack.title='Family B private title';
  assert.deepEqual(await importPackDrafts(db,b.familyId,[{name:'private.json',text:JSON.stringify(pack)}],Date.now()),[]);
  const meta=(await b.parent.get(`/api/parent/packs/${P}/2`)).json.pack;
  assert.equal((await b.parent.post(`/api/parent/packs/${P}/2/approve`,{sha256:meta.sha256})).status,200);
  assert.equal((await a.parent.post(`/api/parent/packs/${P}/1/retire`)).status,200);
  const normal=await call(original,a.student,db,'GET','/api/student/today');
  const removed=await call(titleMutant,a.student,db,'GET','/api/student/today');
  const result={test:'excluded title predicate',normal:normal.body.lessons.find(x=>x.packId===PACK).title,removed:removed.body.lessons.find(x=>x.packId===PACK).title};
  assert.notEqual(result.normal,result.removed);assert.equal(result.removed,pack.title);findings.push(result);
 } finally {db.close();}
}
for(const [name,handler] of [['control',original],['removed',insertMutant]]) {
 const db=memoryDatabase();
 try {
  const a=await directFamily(db,null,{bystander:false}); await directFamily(db,null,{bystander:false});
  const gate=gatedDatabase(db, ss=>ss.some(s=>s.sql.includes('INSERT INTO learning_session')));
  const pending=call(handler,a.student,gate.db,'POST','/api/student/sessions',{sessionId:randomUUID(),packId:PACK,stage:'learn'});
  await waitForGate(gate);
  assert.equal((await a.parent.post(`/api/parent/packs/${P}/1/retire`)).status,200); gate.release();
  const result=await pending;
  const rows=db.sqlite.prepare('SELECT COUNT(*) n FROM learning_session WHERE family_id = ?').get(a.familyId).n;
  assert.equal(result.status,name==='control'?409:200);assert.equal(rows,name==='control'?0:1);
  findings.push({test:'excluded approval-insert predicate',variant:name,status:result.status,newSessionsForRetiredPack:rows});
 } finally{db.close();}
}
console.log(JSON.stringify(findings,null,2));writeFileSync(`${out}/second-locks.json`,JSON.stringify(findings,null,2)+'\n');
