// Re-audit of the new durable refusal path. Calls the full handler with a synthetic family.
// Run from the repository root: node --test /path/to/outcome-race.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = process.env.GEK_AUDIT_ROOT ?? process.cwd();
const out = process.env.GEK_AUDIT_OUTPUT ?? path.dirname(fileURLToPath(import.meta.url));
const use = p => import(pathToFileURL(path.join(root, p)));
const { memoryDatabase, DirectBrowser, gatedDatabase, waitForGate } = await use('tests/helpers/direct.mjs');
const { directFamily, PACK } = await use('tests/helpers/lesson-family.mjs');

test('S0-F1 re-audit: an overlapping copy cannot apply a request after its refusal was acknowledged', async () => {
  const db = memoryDatabase();
  try {
    const f = await directFamily(db);
    await f.play('learn'); // Makes guided eligible as a different competing destination.
    const learn = await f.start('learn');
    const learnId = learn.json.session.id;
    const request = { sessionId: randomUUID(), packId: PACK, stage: 'mastery', switchId: randomUUID(), setAside: learnId };
    const gate = gatedDatabase(db, statements => statements[0].sql.includes('INSERT INTO learning_session'));
    const slow = new DirectBrowser(gate.db); slow.cookies = f.student.cookies;
    const delayed = slow.post('/api/student/sessions', request);
    await waitForGate(gate);
    let rejected;
    let back;
    try {
      const guided = await f.start('guided', { switchId: randomUUID(), setAside: learnId });
      assert.equal(guided.status, 200);
      // This is the SAME HTTP body and switchId as the delayed request, not a new tap.
      rejected = await f.student.post('/api/student/sessions', request);
      assert.equal(rejected.status, 409);
      assert.ok(db.sqlite.prepare('SELECT * FROM session_switch_refused WHERE id = ?').get(request.switchId));
      back = await f.start('learn', { sessionId: learnId, switchId: randomUUID(), setAside: guided.json.session.id });
      assert.equal(back.status, 200);
      assert.equal((await f.lesson()).open.sessionId, learnId);
    } finally { gate.release(); }
    const delayedReply = await delayed;
    const state = await f.lesson();
    const acceptedRow = db.sqlite.prepare('SELECT * FROM session_switch WHERE id = ?').get(request.switchId) ?? null;
    const refusedRow = db.sqlite.prepare('SELECT * FROM session_switch_refused WHERE id = ?').get(request.switchId) ?? null;
    const replay = await f.student.post('/api/student/sessions', request);
    const evidence = { acknowledgedRefusal: rejected.status, laterChosenSession: learnId,
      delayedReply: delayedReply.status, replayStatus: replay.status,
      openAfterDelayedCopy: state.open, checkTriesToday: state.check.triesToday, acceptedRow, refusedRow };
    writeFileSync(path.join(out, 'outcome-race.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log(JSON.stringify(evidence));
    assert.equal(delayedReply.status, 409, 'a recorded refusal must win over a still-in-flight duplicate');
    assert.equal(state.open.sessionId, learnId, 'the later choice must remain open');
    assert.equal(state.check.triesToday, 0, 'a refused check must not consume a try');
    assert.equal(acceptedRow, null, 'a switch id must not be both accepted and refused');
    assert.equal(replay.status, 409);
  } finally { db.close(); }
});
