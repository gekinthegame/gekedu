import http from 'node:http';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { preUpgradeFamily } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/pre-upgrade.mjs';
const fixture=await preUpgradeFamily({studentName:'Synthetic upgrade'});
const occupied=http.createServer((req,res)=>res.end('synthetic existing service'));
await new Promise(r=>occupied.listen(0,'127.0.0.1',r));
const oldConnection=new DatabaseSync(`${fixture.dataDir}/gek.sqlite`);
try {
 const before=oldConnection.prepare('SELECT COUNT(*) n FROM schema_migration').get().n;
 const child=spawn(process.execPath,['tools/dev-server.mjs','--data',fixture.dataDir,'--site-port',String(occupied.address().port),'--api-port','0'],{cwd:'/Users/quinonesfam/Desktop/gekeducation',env:{PATH:process.env.PATH},stdio:['ignore','pipe','pipe']});
 let output=''; child.stdout.on('data',c=>output+=c);child.stderr.on('data',c=>output+=c);
 const exit=await new Promise(r=>child.on('exit',r));
 const after=oldConnection.prepare('SELECT COUNT(*) n FROM schema_migration').get().n;
 const studentTable=Boolean(oldConnection.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='student'").get());
 const result={exit,before,after,studentTable,portConflictReported:/in use|EADDRINUSE/i.test(output),oldConnectionRemainedOpen:true};
 assert.equal(exit,2);assert.equal(before,5);assert.equal(after,6);assert.equal(studentTable,false);assert.equal(result.portConflictReported,true);
 writeFileSync('/private/tmp/gek-f1-audit-20261123/startup-conflict.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
} finally {oldConnection.close();await new Promise(r=>occupied.close(r));fixture.remove();}
