// Run from the GEK root. Only disposable copies get a trial game reference.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, cpSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { checkLesson, loadStandards, rowText } from '../../../tools/lesson/check.mjs';
import { sittingsOf, reachable, asked, dealSitting } from '../../../tools/lesson/draws.mjs';
import { QUESTION_SECTIONS } from '../../../tools/lesson/rules-shape.mjs';
import { TYPES } from '../../../tools/lesson/marking.mjs';
import { ITEM_DATA, LIMITS } from '../../../harness/protocol.mjs';
import { checkBundle } from '../../../tools/check-bundle.mjs';

const h = 'docs/handoffs';
const ss = process.env.GEK_SS_PACKETS || join(homedir(), '.local/share/concierge/gekeducation-orchestrator/docs/handoffs');
const materials = join(ss, 'chatgpt-gk-ss-materials-3783');
const mapRoot = join(h, 'ag-gk-game-map-130');
const read = p => readFileSync(p, 'utf8');
const data = p => JSON.parse(read(p));
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const manifests = new Map();
function verify(dir, file = 'SHA256SUMS') {
  const path = join(dir, file);
  if (!manifests.has(path)) {
    const paths = read(path).trim().split('\n').map(line => {
      const [, digest, name] = /^([a-f\d]{64})\s+(.+)$/.exec(line);
      const entry = join(dir, name);
      assert.equal(hash(entry), digest, entry);
      return entry;
    });
    manifests.set(path, paths);
  }
  return manifests.get(path);
}

verify(mapRoot);
verify(materials);
verify(materials, 'PACKET_SHA256SUMS');
const sheetPaths = verify(materials, 'PRINT_SHA256SUMS');
const mapFile = join(mapRoot,'GRADE_K_GAME_MAP.json');
const map = data(mapFile);
const prior = join(ss,'chatgpt-gk-pin-audit-3789');
verify(prior);
const plan = data(join(prior,'PLAN.json'));
const lessonRows = map.lessons.filter(r => ['computer-science','social-studies'].includes(r.subject));
const verdicts = read('docs/reviews/chad/GK_SS_3783_CONTENT_INDEX.md');
const csReview = read('docs/reviews/chad/GK_CS_M1_3785_RECHECK.md');
const standards = loadStandards();
function merge(scope, subject) {
  verify(scope);
  for (const row of data(join(scope,'candidate/inputs/standards/grade-k',subject+'-standards.json'))) {
    if (standards.has(row.key)) assert.equal(rowText(standards.get(row.key)),rowText(row));
    standards.set(row.key,row);
  }
}
merge(join(h,'claude-gk-cs-scope-freeze-2'),'computer-science');
merge(join(ss,'chatgpt-gk-ss-scope'),'social-studies');

const sources = new Map();
function register(folder, id) {
  assert(!sources.has(id), id);
  const v1 = join(folder,'candidate/content/lessons',id,'v1');
  const files = verify(folder);
  for (const name of ['lesson.json','key.json','print/student.html','print/parent-guide.html','print/sheet.css']) {
    assert(files.includes(join(v1,name)),id+' '+name);
  }
  sources.set(id,{folder,v1});
}
for (const path of sheetPaths.filter(p => p.endsWith('/student.html'))) {
  const [folder, part] = path.split('/candidate/content/lessons/');
  register(folder, part.split('/v1/')[0]);
}
const versions = ['m1-l01-freeze-3','m1-l01-l03-freeze-2','m1-l04-l06-freeze-2',
  'm2-batch-1','m2-batch-2','m2-batch-3','m3-batch-1','m3-batch-2','m4-batch-1','m4-batch-2'];
for (const version of versions) {
  const folder = join(h,'claude-gk-cs-'+version);
  for (const name of readdirSync(join(folder,'candidate/content/lessons/grade-k/computer-science')).sort()) {
    if (name === 'm1-l01' && version === 'm1-l01-l03-freeze-2') continue;
    if (/^m\d-l\d\d$/.test(name)) register(folder,'grade-k/computer-science/'+name);
  }
}
assert.equal(sources.size,54);
assert.deepEqual(new Set(lessonRows.map(r=>r.lessonId)),new Set(sources.keys()));
const bundles = new Map();
for (const meta of map.bundles) {
  const dir = join(h,meta.owner+'-gk-games-batch-1/content/games',meta.bundleId,'1');
  const {manifest, manifestSha256, problems} = checkBundle(dir);
  assert.deepEqual(problems,[],dir);
  assert.equal(meta.bundleId,manifest.id);
  if (meta.manifestSha256) assert.equal(meta.manifestSha256,manifestSha256);
  const {id:bundleId,version,itemTypes,roles} = manifest;
  bundles.set(bundleId,{dir,game:{bundleId,version,itemTypes,roles,manifestSha256},mapDigest:meta.manifestSha256});
}

function identityStatus(row, identity, folder) {
  if (row.subject === 'social-studies') {
    assert(verdicts.split('\n').some(line=>line.includes(row.scopeId) && line.includes(identity)));
    assert(identity.startsWith(row.sourceFolderSha256Prefix16));
    return 'content pass';
  }
  assert(read(join(folder,'HANDOFF.md')).includes(identity),row.lessonId+' identity');
  if (['M1-L02','M1-L03'].includes(row.scopeId)) {
    assert(csReview.includes(identity));
    return 'content pass';
  }
  return 'requires verdict at this identity';
}

function printRecord(v1, row) {
  const print = join(v1,'print');
  const student = read(join(print,'student.html'));
  const guide = read(join(print,'parent-guide.html'));
  for (const html of [student,guide]) {
    assert.match(html,/Kindergarten/i,row.lessonId);
    assert.doesNotMatch(html,/<(?:script|iframe|form|input|textarea|select)\b/i);
  }
  if (row.lessonId === 'grade-k/social-studies/m2-l08') {
    const header = student.match(/<header\b[^>]*>(.*?)<\/header>/s)?.[1];
    assert.match(header,/Pip’s story only/);
    assert.doesNotMatch(header,/\b(?:name|date)\b(?!-line)|_{3,}/i);
    const section = guide.match(/Private family practice([\s\S]*?)<\/section>/)?.[1];
    assert.match(section,/No entry, writing, recording/);
    assert.doesNotMatch(section,/<(?:input|textarea|form)\b|_{3,}|☐/);
  }
  return Object.fromEntries(['student.html','parent-guide.html','sheet.css'].map(f=>[f,hash(join(print,f))]));
}

function itemStats(ids, ctx, bundle) {
  const types = new Set(), problems = [];
  let promptMax = 0, answerMax = 0, figures = 0;
  for (const id of ids) {
    const q = ctx.items.get(id);
    const answer = TYPES[q.type].answers(q,ctx.key.entries[id])[0].text;
    types.add(q.type);
    promptMax = Math.max(promptMax,q.prompt.length);
    answerMax = Math.max(answerMax,answer.length);
    if ('figure' in q) figures++;
    if ('figure' in q || !bundle.game.itemTypes.includes(q.type) || !ITEM_DATA[q.type]?.(q.data).ok ||
      q.prompt.length > LIMITS.promptChars || answer.length > LIMITS.textChars) problems.push(id);
  }
  return {count:ids.length,types:[...types],figures,promptMax,answerMax,problems};
}

function socialBank(row, ctx, folder) {
  const spec = plan.lessons.find(r=>r.lessonId===row.lessonId);
  assert.equal(spec.sourceIdentity,ctx.identity);
  assert.equal(spec.bundleId,row.bundleId);
  const path = join(folder,'private-practice',basename(row.lessonId)+'.json');
  assert(verify(folder).includes(path));
  assert.equal(hash(path),spec.practiceSha256);
  const bank = data(path);
  assert.equal(bank.lessonId,row.lessonId);
  const ids = bank.questions.map(q=>q.id);
  assert.equal(new Set(ids).size,12);
  assert.equal(ids.length,12);
  assert.deepEqual([...ids].sort(),Object.keys(bank.entries).sort());
  assert.deepEqual([...ids].sort(),Object.values(bank.pools).flat().sort());
  assert.deepEqual(Object.keys(bank.pools).sort(),spec.poolSources);
  const sample = structuredClone(ctx.lesson);
  const key = structuredClone(ctx.key);
  for (const id of ids) assert(!ctx.items.has(id) && !Object.hasOwn(key.entries,id));
  sample.questions.push(...bank.questions);
  Object.assign(key.entries,bank.entries);
  spec.poolSources.forEach((pool,i)=>{
    const name = 'practice-'+(i+1);
    assert(!Object.hasOwn(sample.pools,name));
    sample.pools[name] = bank.pools[pool];
  });
  sample.stages = structuredClone(plan.stageTemplates[spec.template]);
  return {sample,key,ids,bankDigest:hash(path)};
}

function checkDraws(probe, ids) {
  const seen = new Set();
  const sittings = sittingsOf(probe.lesson);
  assert.equal(sittings.length,3);
  for (let n=0;n<100;n++) {
    for (const sitting of sittings) {
      const dealt = dealSitting(probe.lesson,probe.identity,sitting,'desktop-'+n).flat();
      assert.equal(new Set(dealt).size,asked(sitting));
      if (sitting.kind==='stage') {
        assert.equal(dealt.length,8);
        for (const id of dealt) {assert(ids.includes(id));seen.add(id)}
      } else assert(dealt.every(id=>!ids.includes(id)));
    }
  }
  assert.equal(seen.size,12);
  return {sittings:300,distinct:seen.size};
}

// A missing bank gets a negative control. Never save the test reference in a source.
function trial(v1, ctx, bundle, bank) {
  const temp = mkdtempSync(join(tmpdir(),'gek-desktop-gk-check-'));
  try {
    const copy = join(temp,'v1');
    cpSync(v1,copy,{recursive:true});
    const sample = bank?.sample ?? structuredClone(ctx.lesson);
    sample.game = bundle.game;
    if (bank) {
      writeFileSync(join(copy,'key.json'),JSON.stringify(bank.key,null,2)+'\n');
    } else {
      const pool = Object.keys(sample.pools).find(p=>sample.pools[p].length>=8);
      const segments = [['tutorial',1],['main',5],['boss',2]].map(([role,count])=>({role,draw:{pool,count}}));
      sample.stages = [{name:'practice',segments}];
    }
    writeFileSync(join(copy,'lesson.json'),JSON.stringify(sample,null,2)+'\n');
    const probe = checkLesson(copy,{standards,bundle:bundle.dir});
    const rules = [...new Set(probe.problems.map(p=>p.rule))];
    if (!bank) {
      assert.deepEqual(rules,['check-separate']);
      return {rules,negativeControl:probe.problems[0].message};
    }
    assert.deepEqual(probe.problems,[]);
    return {rules,...checkDraws(probe,bank.ids)};
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
}

function audit(row) {
  const {v1,folder} = sources.get(row.lessonId);
  const ctx = checkLesson(v1,{standards});
  assert.deepEqual(ctx.problems,[],row.lessonId+' source');
  const {lesson,identity} = ctx;
  assert.equal(lesson.lessonId,row.lessonId);
  assert.equal(lesson.game,null);
  assert.deepEqual(lesson.stages,[]);
  const status = identityStatus(row,identity,folder);
  const checks = sittingsOf(lesson).filter(s=>s.kind==='check');
  const protectedIds = new Set(checks.flatMap(c=>[...reachable(lesson,c)]));
  const worksheet = new Set(QUESTION_SECTIONS.flatMap(s=>lesson.worksheet[s]??[]));
  const thresholds = checks.map(c=>[c.name,asked(c),c.passPercent,Math.ceil(asked(c)*c.passPercent/100)]);
  const record = {lessonId:lesson.lessonId,packet:basename(folder),packetDigest:hash(join(folder,'SHA256SUMS')),
    identity,status,print:printRecord(v1,row),thresholds,bundleId:row.bundleId};
  if (!row.bundleId) {
    assert.equal(ctx.items.get('ae1')?.type,'written');
    assert(worksheet.has('ae1') && !protectedIds.has('ae1'));
    assert(ctx.key.entries.ae1.guide.length>0);
    return {...record,action:'retain adult mission',rubricLines:ctx.key.entries.ae1.guide.length};
  }
  const bundle = bundles.get(row.bundleId);
  const bank = row.subject==='social-studies' ? socialBank(row,ctx,folder) : null;
  const pool = bank?.ids ?? [];
  const checkOverlap = pool.filter(id=>protectedIds.has(id));
  const sheetOverlap = pool.filter(id=>worksheet.has(id));
  const unused = Object.entries(lesson.pools).filter(([,ids])=>ids.every(id=>!protectedIds.has(id)));
  const simulation = trial(v1,ctx,bundle,bank);
  const practice = bank ? {items:new Map(bank.sample.questions.map(q=>[q.id,q])),key:bank.key} : ctx;
  assert.equal(checkOverlap.length+sheetOverlap.length,0);
  if (!bank) {
    assert.equal(unused.length,0);
    assert(Object.values(lesson.pools).flat().every(id=>protectedIds.has(id)));
  }
  return {...record, bankDigest:bank?.bankDigest, practice:itemStats(pool,practice,bundle),protected:itemStats([...protectedIds],ctx,bundle),
    checkOverlap,sheetOverlap,unscoredPools:unused.map(([name])=>name),simulation,
    action:pool.length===12 && !simulation.rules.length && !sheetOverlap.length ? 'hold for independent game clearance' : 'separate practice needed'};
}

const rows = lessonRows.map(audit);
assert.deepEqual(rows.filter(r=>!r.bundleId).map(r=>basename(r.lessonId)).sort(),['m3-l03','m4-l04','m4-l05']);
const captures = [];
for (const label of ['claude-print-3821','claude-print-3828']) {
  const dir = join(h,label);
  const count = verify(dir).length;
  const before = read(join(dir,'identity-before.txt'));
  assert.equal(read(join(dir,'identity-after.txt')),before);
  const lines = before.trim().split('\n');
  for (const line of lines) {
    const [slot,packet,identity] = line.split(/\s+/);
    const row = rows.find(r=>r.lessonId==='grade-k/social-studies/'+slot);
    assert.equal(row.packet,packet);
    assert.equal(row.identity,identity);
    assert(!row.capture);
    row.capture = label;
  }
  captures.push({label,count,lessons:lines.length,sha256sums:hash(join(dir,'SHA256SUMS'))});
}
assert.equal(rows.filter(r=>r.capture).length,30);
for (const {dir,game} of bundles.values()) assert.equal(hash(join(dir,'manifest.json')),game.manifestSha256);
for (const row of rows) {
  const {v1} = sources.get(row.lessonId);
  assert.equal(checkLesson(v1,{standards}).identity,row.identity);
}
console.log(JSON.stringify({map:hash(mapFile),captures,bundles:[...bundles.values()],rows},null,2));
