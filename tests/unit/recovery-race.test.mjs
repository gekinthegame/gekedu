// Recovery-code replacement racing an in-flight recovery (audit finding F2, timing case).
//
// Written by the auditor (Codex) during the Phase 1 re-audit and kept here at its recommendation.
// It drives the full API handler with the real in-memory SQLite adapter. A wrapper pauses the
// recovery request immediately before its atomic write; the parent then replaces the recovery code;
// the paused write resumes. These are controlled interleavings of the handler, not evidence about
// hosted D1 or a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupFamily } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { DirectBrowser, gatedDatabase, waitForGate, memoryDatabase } from '../helpers/direct.mjs';

for (const phase of ['start', 'finish']) {
  test(`replacing the recovery code while a recovery ${phase} is mid-request leaves the stale request with nothing`, async () => {
    const db = memoryDatabase();
    try {
      const parent = new DirectBrowser(db);
      const holder = new DirectBrowser(db);
      const recoveryCode = await setupFamily(parent, new SoftAuthenticator());
      let payload;
      if (phase === 'finish') {
        assert.equal((await holder.post('/api/parent/recover', { recoveryCode })).status, 200);
        const begun = await holder.post('/api/parent/passkeys/begin');
        assert.equal(begun.status, 200);
        payload = { challengeId: begun.json.challengeId, credential: await new SoftAuthenticator().create(begun.json.publicKey, holder.origin), label: 'Synthetic pending registration' };
      }
      const before = db.sqlite.prepare('SELECT count(*) AS n FROM passkey').get().n;
      const role = phase === 'start' ? 'parent-recovery' : 'parent';
      const gate = gatedDatabase(db, (statements) => statements[0].sql.includes('INSERT INTO session') && statements[0].values[2] === role);
      holder.db = gate.db;
      const pending = phase === 'start' ? holder.post('/api/parent/recover', { recoveryCode }) : holder.post('/api/parent/passkeys/finish', payload);
      await waitForGate(gate);
      const rotated = await parent.post('/api/parent/recovery-code/rotate');
      gate.release();
      const response = await pending;

      assert.equal(rotated.status, 200);
      assert.equal(response.status, 401, 'the request that was in flight is refused');
      assert.equal((await holder.get('/api/parent/me')).status, 401);
      assert.equal((await parent.get('/api/parent/me')).status, 200, "the parent's session is preserved");
      assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM passkey').get().n, before, 'no passkey was added');
      assert.equal(db.sqlite.prepare("SELECT count(*) AS n FROM session WHERE role = 'parent-recovery'").get().n, 0);
      assert.equal((await new DirectBrowser(db).post('/api/parent/recover', { recoveryCode: rotated.json.recoveryCode })).status, 200, 'the new code works');
    } finally {
      db.close();
    }
  });
}
