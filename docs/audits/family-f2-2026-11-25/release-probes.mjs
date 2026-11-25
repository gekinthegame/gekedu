// Independent F2 probes against the full API handler, using in-memory synthetic databases only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase, packFiles } from '../../../tests/helpers/direct.mjs';
import { setupOperator } from '../../../tests/helpers/client.mjs';
import { OPERATOR_CODE } from '../../../tests/helpers/server.mjs';
import { directFamily, bringBack, P } from '../../../tests/helpers/lesson-family.mjs';
import { importLibraryDrafts } from '../../../api/src/library.js';

const hash = s => createHash('sha256').update(s).digest('hex');
const original = packFiles[0].text;
const broken = JSON.parse(original);
delete broken.stages.mastery;
const brokenText = JSON.stringify(broken);
const brokenHash = hash(brokenText);
async function operator(db) {
  db.sqlite.prepare('INSERT INTO operator_setup_code (id, code_hash, expires_at, used_at) VALUES (1, ?, ?, NULL)').run(hash(OPERATOR_CODE), Date.now() + 600000);
  const desk = new DirectBrowser(db);
  await setupOperator(desk);
  return desk;
}
const result = { syntheticOnly: true, findings: {} };

// Control: validation rejects these exact broken bytes when those are what the handler reads.
{
  const db = memoryDatabase({ library: 'drafts' });
  try {
    const desk = await operator(db);
    await importLibraryDrafts(db, [{ name: 'broken.json', text: brokenText }], Date.now());
    const res = await desk.post(`/api/operator/library/${P}/1/release`, { sha256: brokenHash });
    assert.equal(res.status, 409);
    assert.equal(res.json.error, 'pack_invalid');
    result.findings.releaseValidationControl = { status: res.status, error: res.json.error, problems: res.json.problems };
  } finally { db.close(); }
}

// The request names B, but the handler validates A. Replace draft A with B before the update.
// This uses the same paused-import boundary as the builder's L3 test, without changing app code.
{
  const db = memoryDatabase({ library: 'drafts' });
  try {
    const desk = await operator(db);
    const gate = gatedDatabase(db, statements => statements.some(s => s.sql.includes("SET state = 'released'")));
    const slow = new DirectBrowser(gate.db);
    slow.cookies = desk.cookies;
    const pending = slow.post(`/api/operator/library/${P}/1/release`, { sha256: brokenHash });
    await waitForGate(gate);
    await importLibraryDrafts(db, [{ name: 'changed-before-write.json', text: brokenText }], Date.now());
    gate.release();
    const res = await pending;
    const stored = db.sqlite.prepare('SELECT state, sha256 FROM library_pack').get();
    const events = db.sqlite.prepare("SELECT event, detail FROM library_event WHERE event = 'released'").all();
    assert.equal(res.status, 200, 'counterexample: invalid changed content was released');
    assert.equal(stored.state, 'released');
    assert.equal(stored.sha256, brokenHash);
    assert.ok(res.json.pack.problems.length > 0);
    assert.equal(events.length, 1);
    assert.equal(events[0].detail, hash(original).slice(0, 12), 'release log describes the old bytes');
    result.findings.releaseValidatedDifferentBytes = {
      status: res.status, validatedHash: hash(original), requestedHash: brokenHash,
      stored, reportedProblems: res.json.pack.problems, releaseEvents: events,
      boundary: 'synthetic draft replacement between the handler read/validation and its write',
    };
  } finally { db.close(); }
}

// A Bring back call on an already-approved assignment does not check withdrawn eligibility.
{
  const db = memoryDatabase();
  try {
    const family = await directFamily(db, null, { bystander: false });
    const desk = await operator(db);
    assert.equal((await desk.post(`/api/operator/library/${P}/1/withdraw`, { reason: 'Synthetic audit withdrawal' })).status, 200);
    const before = db.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_event').get().n;
    const res = await bringBack(family.parent, family.children[0]);
    const after = db.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_event').get().n;
    assert.equal(res.status, 200);
    assert.equal(res.json.changed, false);
    assert.equal(before, after);
    result.findings.withdrawnAlreadyApprovedBringBack = { status: res.status, body: res.json, auditRowsAdded: after - before };
  } finally { db.close(); }
}
console.log(JSON.stringify(result, null, 2));
