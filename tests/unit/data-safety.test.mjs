// AG-11 DS-1 through DS-6 & DS-I1 / DS-I3 / DS-I8: Database protections, durable pre-commit ledger,
// legacy pin, export allowlist, name binding, concurrency guards, and startup reconciliation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs, { chmodSync, copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { buildRichWorld, deleteChildWithKey, deleteFamilyWithKey } from '../helpers/data-safety-world.mjs';
import { PACK } from '../helpers/lesson-family.mjs';
import {
  MANIFEST_FILE, createDeletionLedger, loadDeletionManifest, matchesDeletionTombstone,
  readTrustedCheckpoint, reconcileDeletionManifest, verifyBackupAgainstManifest,
} from '../../tools/lib/deletion-manifest.mjs';
import { assertCleanDeletionAuth } from '../../api/src/app.js';

const allTables = (db) => db.sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map((r) => r.name);

function assertCleanDb(db) {
  assert.deepEqual(db.sqlite.prepare('PRAGMA foreign_key_check').all(), []);
  assert.equal(db.sqlite.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM deletion_auth').get().n, 0);
}

test('DS-1: 0016 migration pins migrated legacy owner, retires signup families, and blocks reassignment', async () => {
  const w = await buildRichWorld();
  try {
    const famA = w.db.sqlite.prepare('SELECT origin, legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = ?').get(w.A.familyId);
    const famB = w.db.sqlite.prepare('SELECT origin, legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = ?').get(w.B.familyId);
    assert.deepEqual([famA.origin, famA.legacy_owner_child_id, famA.legacy_owner_retired], ['migrated', w.A.children[0], 0]);
    assert.deepEqual([famB.origin, famB.legacy_owner_child_id, famB.legacy_owner_retired], ['signup', null, 1]);

    const meAda = (await w.A.student.get('/api/student/me')).json;
    assert.equal(meAda.adoptsLegacyWork, true);
    const sam = await w.A.studentFor2(w.A.children[1]);
    assert.equal((await sam.get('/api/student/me')).json.adoptsLegacyWork, false);

    assert.throws(() => w.db.sqlite.prepare('UPDATE family SET legacy_owner_child_id = ? WHERE id = ?').run(w.A.children[1], w.A.familyId), /legacy owner/);
    assert.throws(() => w.db.sqlite.prepare('UPDATE family SET legacy_owner_retired = 0 WHERE id = ?').run(w.B.familyId), /legacy owner/);
    assert.equal((await w.A.parent.get('/api/student/children')).json.family, w.A.familyId);
  } finally { w.cleanup(); }
});

test('DS-2: all 13 delete guards block unauthenticated deletes and wrong-target deletion_auth', async () => {
  const w = await buildRichWorld();
  try {
    const protected13 = [
      ['attempt', w.A.familyId, w.A.children[0]],
      ['session_switch', w.A.familyId, w.A.children[0]],
      ['session_switch_refused', w.A.familyId, w.A.children[0]],
      ['child_lesson', w.A.familyId, w.A.children[0]],
      ['child_library_lesson', w.A.familyId, w.A.children[0]],
      ['child_lesson_game', w.A.familyId, w.A.children[0]],
      ['worksheet_try', w.A.familyId, w.A.children[0]],
      ['worksheet_draft', w.A.familyId, w.A.children[0]],
      ['record_entry', w.A.familyId, w.A.children[0]],
      ['approval_request_pair', w.A.familyId, w.A.children[0]],
      ['pack_version', w.A.familyId, null],
      ['approval_request', w.A.familyId, null],
      ['game_preview_try', w.A.familyId, null],
    ];
    for (const [table] of protected13) {
      assert.throws(() => w.db.sqlite.prepare(`DELETE FROM ${table}`).run(), /never deleted|append-only|emptied|cannot be deleted/, `no-auth DELETE ${table}`);
    }
    w.db.sqlite.prepare("INSERT INTO deletion_auth (id, kind, family_id, child_id) VALUES (1, 'child', ?, ?)").run(w.A.familyId, w.A.children[1]);
    try {
      for (const [table, , childId] of protected13) {
        const sql = table === 'game_preview_try'
          ? 'DELETE FROM game_preview_try WHERE sitting_id = ?'
          : childId ? `DELETE FROM ${table} WHERE child_id = ?` : `DELETE FROM ${table} WHERE family_id = ?`;
        const arg = table === 'game_preview_try' ? w.parentPreviewId : childId ?? w.A.familyId;
        assert.throws(() => w.db.sqlite.prepare(sql).run(arg), /never deleted|append-only|emptied|cannot be deleted/, `wrong-auth DELETE ${table}`);
      }
      assert.throws(() => w.db.sqlite.prepare("UPDATE approval_request SET retired_at = 1, pairs = 0, payload_sha256 = 'retired' WHERE family_id = ?").run(w.B.familyId), /append-only/);
    } finally {
      w.db.sqlite.prepare('DELETE FROM deletion_auth WHERE id = 1').run();
    }
  } finally { w.cleanup(); }
});

test('DS-6: GET /api/parent/export returns consistent allowlisted snapshot without secrets or previews', async () => {
  const w = await buildRichWorld();
  try {
    const dr = w.db.sqlite.prepare('SELECT lesson_id, version, question_id FROM worksheet_draft WHERE child_id = ? LIMIT 1').get(w.A.children[0]);
    w.db.sqlite.prepare('INSERT INTO worksheet_draft (family_id, child_id, lesson_id, version, question_id, value, revision, saved_at) VALUES (?, ?, ?, ?, ?, NULL, 1, 100)')
      .run(w.A.familyId, w.A.children[0], dr.lesson_id, dr.version, `${dr.question_id}-cleared`);
    w.db.sqlite.prepare('INSERT INTO record_entry (family_id, child_id, id, revision, created_at, removed_at) VALUES (?, ?, ?, 1, 100, 200)')
      .run(w.A.familyId, w.A.children[0], randomUUID());

    const res = await w.A.parent.get('/api/parent/export');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-disposition'), /^attachment; filename="gek-family-export-2026-12-17\.json"$/);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('access-control-expose-headers'), 'x-gek-as, content-disposition');

    const ex = res.json;
    assert.equal(ex.schemaVersion, 1);
    assert.equal(ex.recordTimeZone, 'America/New_York');
    assert.deepEqual(ex.family.id, w.A.familyId);
    assert.equal(ex.children.length, 3);
    assert.ok(ex.sessionSwitches.some((s) => s.outcome === 'refused'));
    assert.equal(ex.learningRecord.length, 1);
    assert.equal(ex.worksheetDrafts.some((d) => d.questionId.endsWith('-cleared')), false);
    assert.ok(ex.childLibraryLessons[0].game?.gameId);

    const serialized = JSON.stringify(ex);
    for (const forbidden of ['user_handle', 'recovery_hash', 'picture_hash', 'picture_salt', 'public_jwk', 'Beni', 'Cyprian', w.B.familyId, w.parentPreviewId, 'child_added']) {
      assert.equal(serialized.includes(forbidden), false, `export excludes ${forbidden}`);
    }
    assert.equal(Object.hasOwn(ex, 'auditLog'), false);
    assert.equal(Object.hasOwn(ex.devices[0], 'id'), false);
  } finally { w.cleanup(); }
});

test('DS-1 / DS-3 / DS-4: deleting pinned child retires legacy pin, exact 8 audit events, mixed approval, throttles, and preserves siblings & B', async () => {
  const w = await buildRichWorld();
  try {
    const ada1 = w.A.children[0];
    const sam = w.A.children[1];
    const insAudit = w.db.sqlite.prepare('INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) VALUES (?, NULL, ?, ?, ?, NULL, ?)');
    for (const ev of ['lesson_carried_over', 'lesson_approved', 'lesson_stopped', 'lesson_brought_back', 'child_lesson_given', 'child_lesson_stopped', 'child_lesson_brought_back']) {
      insAudit.run(w.A.familyId, w.clock.t, ev, 'parent', `${PACK} v1 for ${ada1}`);
    }
    insAudit.run(w.A.familyId, w.clock.t, 'child_game_chosen', 'parent', `${w.meta.lesson.lessonId} v1 for ${ada1}: mygame v1 0123456789ab`);
    insAudit.run(w.A.familyId, w.clock.t, 'lesson_approved', 'parent', `${PACK} v1 for ${sam}`);
    insAudit.run(w.A.familyId, w.clock.t, 'lesson_approved', 'parent', `${PACK} v1 for ${ada1.replace(/./, '_')}`);
    insAudit.run(w.A.familyId, w.clock.t, 'device_approved', 'parent', `for ${ada1}`);
    const bSnapshot = JSON.stringify(w.db.sqlite.prepare('SELECT * FROM child WHERE family_id = ? ORDER BY id').all(w.B.familyId));

    const del = await deleteChildWithKey(w.A.parent, w.A.passkey, ada1);
    assert.deepEqual([del.status, del.json], [200, { deleted: true, familyId: w.A.familyId, childId: ada1, clearedLegacyOwner: true }]);
    assert.equal(del.headers.get('set-cookie'), null, 'never emits Max-Age=0 deletion cookies');

    const famA = { ...w.db.sqlite.prepare('SELECT legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = ?').get(w.A.familyId) };
    assert.deepEqual(famA, { legacy_owner_child_id: null, legacy_owner_retired: 1 });
    const samClient = await w.A.studentFor2(sam);
    assert.equal((await samClient.get('/api/student/me')).json.adoptsLegacyWork, false);

    for (const tbl of allTables(w.db)) {
      const cols = w.db.sqlite.prepare(`PRAGMA table_info("${tbl}")`).all().map((c) => c.name);
      if (cols.includes('child_id')) {
        assert.equal(w.db.sqlite.prepare(`SELECT COUNT(*) AS n FROM "${tbl}" WHERE child_id = ?`).get(ada1).n, 0, `${tbl} empty for deleted child`);
      }
    }
    assert.equal((await w.A.student.get('/api/student/me')).status, 401);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM throttle WHERE key LIKE ?').get(`student:%:${ada1}`).n, 0);
    await w.A.parent.post('/api/student/login', { childId: ada1, pictures: ['apple', 'book', 'cat'] });
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM throttle WHERE key LIKE ?').get(`student:%:${ada1}`).n, 0);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_event WHERE family_id = ? AND child_id = ?').get(w.A.familyId, ada1).n, 0);

    const remAudits = w.db.sqlite.prepare('SELECT event, detail FROM audit_event WHERE family_id = ?').all(w.A.familyId);
    assert.ok(remAudits.some((r) => r.event === 'child_deleted' && r.detail === null));
    assert.ok(remAudits.some((r) => r.event === 'lesson_approved' && r.detail === `${PACK} v1 for ${sam}`));
    assert.ok(remAudits.some((r) => r.event === 'device_approved' && r.detail === `for ${ada1}`));
    assert.equal(remAudits.filter((r) => typeof r.detail === 'string' && r.detail.endsWith(`for ${ada1}`)).length, 1);

    const ar = w.db.sqlite.prepare('SELECT pairs, payload_sha256, retired_at FROM approval_request WHERE family_id = ? AND id = ?').get(w.A.familyId, w.A.mixedRequestId);
    assert.deepEqual([ar.pairs, ar.payload_sha256, ar.retired_at !== null], [0, 'retired', true]);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM approval_request_pair WHERE family_id = ? AND request_id = ?').get(w.A.familyId, w.A.mixedRequestId).n, 1);
    const replay = await w.A.parent.post('/api/parent/lessons/approve', {
      requestId: w.A.mixedRequestId,
      items: [{ packId: PACK, version: 1, sha256: w.A.mixedPayloadPack.sha256, childIds: [ada1, sam] }],
    });
    assert.deepEqual([replay.status, replay.json.error], [409, 'request_retired']);
    const ex = (await w.A.parent.get('/api/parent/export')).json;
    assert.ok(ex.approvals.some((a) => a.pairs.length === 1 && a.pairs[0].childId === sam));

    const manifest = JSON.parse(readFileSync(path.join(w.dataDir, MANIFEST_FILE), 'utf8'));
    assert.equal(manifest.version, 2);
    assert.equal(matchesDeletionTombstone(manifest, 'child', ada1), true);
    assert.equal(manifest.entries.some((e) => e.state === 'committed'), true);
    assert.equal(JSON.stringify(manifest).includes('Ada'), false);
    assert.equal(JSON.stringify(manifest).includes(ada1), false);
    assert.equal(JSON.stringify(w.db.sqlite.prepare('SELECT * FROM child WHERE family_id = ? ORDER BY id').all(w.B.familyId)), bSnapshot);
    assertCleanDb(w.db);
  } finally { w.cleanup(); }
});

test('DS-3 / DS-4 / DS-I3 / DS-I8: challenge replay, cross-family ID, confirmName binding, late-begin guard, wrong passkey, idle expiry, and mid-batch rollback', async () => {
  const w = await buildRichWorld();
  try {
    const ada2 = w.A.children[2];
    const sam = w.A.children[1];
    assert.equal((await w.B.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'Ada' })).status, 404);

    // DS-I3: missing/stale confirmName at begin and mismatched confirmName at finish are all refused cleanly.
    const noNameBegin = await deleteChildWithKey(w.A.parent, w.A.passkey, ada2, { confirmName: null });
    assert.deepEqual([noNameBegin.status, noNameBegin.json.error], [400, 'confirmation_mismatch']);

    const b1 = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'Ada' });
    assert.equal(b1.status, 200);
    const badCred = await w.B.passkey.get(b1.json.publicKey, w.A.parent.origin);
    assert.equal((await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b1.json.challengeId, credential: badCred, confirmName: 'Ada' })).status, 401);
    assert.equal((await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b1.json.challengeId, credential: await w.A.passkey.get(b1.json.publicKey, w.A.parent.origin), confirmName: 'Ada' })).status, 400);

    // Mismatched confirmName at finish rejects 400 without deleting.
    const bMismatch = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'Ada' });
    const credMismatch = await w.A.passkey.get(bMismatch.json.publicKey, w.A.parent.origin);
    const finMismatch = await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: bMismatch.json.challengeId, credential: credMismatch, confirmName: 'Sam' });
    assert.deepEqual([finMismatch.status, finMismatch.json.error], [400, 'confirmation_mismatch']);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(ada2));

    // Rename before begin -> 409 target_changed, no challenge created.
    await w.A.parent.put(`/api/parent/children/${ada2}`, { displayName: 'June' });
    const staleBegin = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'Ada' });
    assert.deepEqual([staleBegin.status, staleBegin.json.error], [409, 'target_changed']);

    // Child renamed after begin -> 409 target_changed at finish.
    const b2 = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'June' });
    assert.equal(b2.status, 200);
    await w.A.parent.put(`/api/parent/children/${ada2}`, { displayName: 'Renamed' });
    const cred2 = await w.A.passkey.get(b2.json.publicKey, w.A.parent.origin);
    const ren = await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b2.json.challengeId, credential: cred2, confirmName: 'June' });
    assert.deepEqual([ren.status, ren.json.error], [409, 'target_changed']);

    // DS-I8: direct SQLite trigger & guarded begin INSERT both refuse deleted/renamed target at write time.
    assert.throws(
      () => w.db.sqlite.prepare("INSERT INTO delete_challenge (id, action, family_id, child_id, target_name, bound_session, challenge, legacy_ids, created_at, expires_at, used_at) VALUES ('badc', 'child-delete', ?, ?, 'StaleName', 'tok', 'ch', NULL, 1, 2, NULL)").run(w.A.familyId, ada2),
      /delete challenge target does not exist/,
    );
    let pausedResolve;
    let enteredResolve;
    const entered = new Promise((resolve) => { enteredResolve = resolve; });
    const origPrepare = w.db.prepare.bind(w.db);
    w.db.prepare = (sql) => {
      const stmt = origPrepare(sql);
      if (!sql.includes('INSERT INTO delete_challenge')) return stmt;
      w.db.prepare = origPrepare;
      const origBind = stmt.bind.bind(stmt);
      return {
        bind(...args) {
          const bound = origBind(...args);
          const origRun = bound.run.bind(bound);
          return {
            async run() {
              enteredResolve();
              await new Promise((resolve) => { pausedResolve = resolve; });
              return origRun();
            },
          };
        },
      };
    };
    const racingBegin = w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, { confirmName: 'Renamed' });
    await entered;
    const delAda2 = await deleteChildWithKey(w.A.parent, w.A.passkey, ada2);
    assert.equal(delAda2.status, 200);
    pausedResolve();
    const racedResult = await racingBegin;
    assert.equal(racedResult.status, 404);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM delete_challenge WHERE child_id = ?').get(ada2).n, 0);

    // Mid-batch failure rolls back SQLite and marks external ledger entry as rolled_back (not blocking future startups/restores).
    w.db.beforeExecute = (sql) => { if (sql.includes("'child_deleted'")) throw new Error('forced failure'); };
    const failRes = await deleteChildWithKey(w.A.parent, w.A.passkey, sam);
    w.db.beforeExecute = null;
    assert.equal(failRes.status, 500);
    assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(sam));
    const ledgerAfterFail = loadDeletionManifest(w.dataDir).data;
    assert.equal(matchesDeletionTombstone(ledgerAfterFail, 'child', sam), false);
    assert.equal(ledgerAfterFail.entries.some((e) => e.state === 'rolled_back'), true);
    assertCleanDb(w.db);

    // Delayed audit/preview triggers & non-empty deletion_auth guard.
    assert.throws(() => w.db.sqlite.prepare("INSERT INTO audit_event (family_id, child_id, at, event) VALUES (?, 'missing-child', 1, 'x')").run(w.A.familyId), /target does not exist/);
    assert.throws(() => w.db.sqlite.prepare("INSERT INTO game_preview_sitting (id, actor_role, actor_id, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256, stage_name, mode, seed, item_count, created_at) VALUES ('x','parent','missing','g',1,'h','l',1,'lh','s','fast','sd',1,1)").run(), /family does not exist/);
    w.db.sqlite.prepare("INSERT INTO deletion_auth (id, kind, family_id, child_id) VALUES (1, 'family', ?, NULL)").run(w.A.familyId);
    await assert.rejects(() => assertCleanDeletionAuth(w.db), /not empty/);
    w.db.sqlite.prepare('DELETE FROM deletion_auth WHERE id = 1').run();
  } finally { w.cleanup(); }
});

test('DS-I1: durable pre-commit deletion ledger refuses unwritable I/O, missing/damaged manifests, and unsafe backup restores', async () => {
  const w = await buildRichWorld();
  const stageDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-backup-'));
  try {
    const sam = w.A.children[1];
    const backupFile = path.join(stageDir, 'older-backup.sqlite');
    w.db.sqlite.prepare('VACUUM INTO ?').run(backupFile);
    const preDeleteManifestRaw = readFileSync(path.join(w.dataDir, MANIFEST_FILE), 'utf8');
    const preDeleteManifest = JSON.parse(preDeleteManifestRaw);

    // 1. Force external ledger directory read-only -> child and family deletion fail 503 BEFORE touching SQLite.
    chmodSync(w.dataDir, 0o500);
    try {
      const refusedChild = await deleteChildWithKey(w.A.parent, w.A.passkey, sam);
      assert.deepEqual([refusedChild.status, refusedChild.json.error], [503, 'deletion_ledger_unavailable']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(sam));

      const refusedFam = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
      assert.deepEqual([refusedFam.status, refusedFam.json.error], [503, 'deletion_ledger_unavailable']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM family WHERE id = ?').get(w.A.familyId));
    } finally {
      chmodSync(w.dataDir, 0o700);
    }

    // 2. Delete Sam cleanly -> committed ledger blocks staged older backup & startup reconcile on restored copy.
    assert.equal((await deleteChildWithKey(w.A.parent, w.A.passkey, sam)).status, 200);
    const liveManifest = loadDeletionManifest(w.dataDir).data;
    const backupDb = new DatabaseSync(backupFile);
    try {
      const scan = verifyBackupAgainstManifest(liveManifest, backupDb);
      assert.equal(scan.ok, false);
      assert.equal(scan.reason, 'tombstone_match');
      assert.ok(scan.matches.some((m) => m.kind === 'child' && m.id === sam));
      // Stale same-install manifest checked against live DB is rejected.
      const staleScan = verifyBackupAgainstManifest(preDeleteManifest, backupDb, { currentDb: w.db });
      assert.equal(staleScan.ok, false);
      assert.equal(staleScan.reason, 'stale_manifest');
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, backupDb), /previously deleted/);
    } finally {
      backupDb.close();
    }

    // 3. Simulated post-commit crash (pending entry in manifest while row is already gone from SQLite) promotes pending -> committed on restart.
    const rawFile = path.join(w.dataDir, MANIFEST_FILE);
    const saved = JSON.parse(readFileSync(rawFile, 'utf8'));
    saved.entries[0].state = 'pending';
    writeFileSync(rawFile, `${JSON.stringify(saved, null, 2)}\n`);
    const promotedRes = await reconcileDeletionManifest(w.dataDir, w.db);
    assert.equal(promotedRes.promoted, 1);
    assert.equal(loadDeletionManifest(w.dataDir).data.entries[0].state, 'committed');

    // 4. Simulated unresolved pending deletion matching a live row fails closed on startup.
    const backupDb2 = new DatabaseSync(backupFile);
    try {
      const m2 = JSON.parse(readFileSync(rawFile, 'utf8'));
      m2.entries[0].state = 'pending';
      writeFileSync(rawFile, `${JSON.stringify(m2, null, 2)}\n`);
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, backupDb2), /pending deletion matches a live row/);
    } finally {
      backupDb2.close();
      writeFileSync(rawFile, `${JSON.stringify(saved, null, 2)}\n`);
      saved.entries[0].state = 'committed';
      writeFileSync(rawFile, `${JSON.stringify(saved, null, 2)}\n`);
    }

    // 5. Missing, damaged, or mismatched manifestId fails closed.
    const brokenDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-broken-'));
    try {
      copyFileSync(rawFile, path.join(brokenDir, MANIFEST_FILE));
      rmSync(path.join(brokenDir, MANIFEST_FILE));
      await assert.rejects(() => reconcileDeletionManifest(brokenDir, w.db), /manifest is missing/);

      writeFileSync(path.join(brokenDir, MANIFEST_FILE), '{not-json');
      await assert.rejects(() => reconcileDeletionManifest(brokenDir, w.db), /JSON|Invalid/);

      const wrong = JSON.parse(readFileSync(rawFile, 'utf8'));
      wrong.manifestId = 'other-install-id';
      writeFileSync(path.join(brokenDir, MANIFEST_FILE), JSON.stringify(wrong));
      await assert.rejects(() => reconcileDeletionManifest(brokenDir, w.db), /does not match this database/);
    } finally {
      rmSync(brokenDir, { recursive: true, force: true });
    }

    // 6. Stale same-install manifest swapped back into live dir fails startup reconcile and runtime delete stage (DS-I1).
    const committedRaw = readFileSync(rawFile, 'utf8');
    try {
      writeFileSync(rawFile, preDeleteManifestRaw);
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, w.db), /stale/i);
      const staleDel = await deleteChildWithKey(w.A.parent, w.A.passkey, w.A.children[0]);
      assert.deepEqual([staleDel.status, staleDel.json.error], [503, 'deletion_ledger_unavailable']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(w.A.children[0]));
    } finally {
      writeFileSync(rawFile, committedRaw);
    }

    // 7. Different-installation manifest swapped after startup fails verify, delete stage, and reconcile (DS-I1).
    const otherInstall = {
      version: 2, manifestId: 'other-install-after-start', salt: 'a'.repeat(64), entries: [],
    };
    const swapVerify = verifyBackupAgainstManifest(otherInstall, w.db.sqlite);
    assert.equal(swapVerify.ok, false);
    assert.equal(swapVerify.reason, 'manifest_mismatch');
    try {
      writeFileSync(rawFile, `${JSON.stringify(otherInstall, null, 2)}\n`);
      const wrongDel = await deleteChildWithKey(w.A.parent, w.A.passkey, w.A.children[0]);
      assert.deepEqual([wrongDel.status, wrongDel.json.error], [503, 'deletion_ledger_unavailable']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(w.A.children[0]));
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, w.db), /does not match this database/);
    } finally {
      writeFileSync(rawFile, committedRaw);
    }

    // 8. Legacy pre-0016 backup without deletion_ledger_meta requires explicit expectedManifestId (DS-I1).
    const legacyDb = new DatabaseSync(':memory:');
    try {
      legacyDb.exec('CREATE TABLE family (id TEXT PRIMARY KEY); CREATE TABLE child (id TEXT PRIMARY KEY);');
      legacyDb.prepare('INSERT INTO family (id) VALUES (?)').run(w.A.familyId);
      const unpaired = verifyBackupAgainstManifest(liveManifest, legacyDb);
      assert.equal(unpaired.ok, false);
      assert.equal(unpaired.reason, 'unpaired_backup');
      const pairedNoContinuity = verifyBackupAgainstManifest(liveManifest, legacyDb, { expectedManifestId: liveManifest.manifestId });
      assert.equal(pairedNoContinuity.ok, false);
      assert.equal(pairedNoContinuity.reason, 'trusted_continuity_required');
      const paired = verifyBackupAgainstManifest(liveManifest, legacyDb, readTrustedCheckpoint(w.db));
      assert.equal(paired.ok, true);
    } finally {
      legacyDb.close();
    }

    // 9. Directory fsync EIO is NOT swallowed: fails 503 and preserves child row (DS-I1).
    const origFsync = fs.fsyncSync;
    const dirStat = fs.statSync(w.dataDir);
    let dirIoFailures = 0;
    try {
      fs.fsyncSync = (fd) => {
        const st = fs.fstatSync(fd);
        if (st.isDirectory() && st.ino === dirStat.ino && st.dev === dirStat.dev) {
          dirIoFailures += 1;
          throw Object.assign(new Error('simulated fsync EIO'), { code: 'EIO' });
        }
        return origFsync(fd);
      };
      syncBuiltinESMExports();
      const eioDel = await deleteChildWithKey(w.A.parent, w.A.passkey, w.A.children[0]);
      assert.ok(dirIoFailures > 0, 'directory fsync was called and failed');
      assert.deepEqual([eioDel.status, eioDel.json.error], [503, 'deletion_ledger_unavailable']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(w.A.children[0]));
    } finally {
      fs.fsyncSync = origFsync;
      syncBuiltinESMExports();
    }
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
    w.cleanup();
  }
});

test('DS-I1 stale family manifest and DS-I9 post-stage clock expiry rollback', async () => {
  const w = await buildRichWorld();
  const stageDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-i9-'));
  try {
    const backupFile = path.join(stageDir, 'before-family.sqlite');
    w.db.sqlite.prepare('VACUUM INTO ?').run(backupFile);
    const preFamilyManifest = readFileSync(path.join(w.dataDir, MANIFEST_FILE), 'utf8');
    const preFamilyParsed = JSON.parse(preFamilyManifest);

    // DS-I9: advancing clock past child challenge expiry during ledger.stage rolls back entry and preserves child.
    const realLedger = w.A.parent.env.deletionLedger;
    const ada = w.A.children[0];
    w.A.parent.env.deletionLedger = {
      ...realLedger,
      stage: async (params) => {
        const staged = await realLedger.stage(params);
        w.clock.t += 6 * 60 * 1000;
        return staged;
      },
    };
    try {
      const expiredRes = await deleteChildWithKey(w.A.parent, w.A.passkey, ada);
      assert.deepEqual([expiredRes.status, expiredRes.json.error], [409, 'delete_refused']);
      assert.ok(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(ada));
      const ledgerAfter = loadDeletionManifest(w.dataDir).data;
      assert.equal(ledgerAfter.entries.some((e) => e.state === 'rolled_back'), true);
      assert.equal(matchesDeletionTombstone(ledgerAfter, 'child', ada), false);
    } finally {
      w.A.parent.env.deletionLedger = realLedger;
    }

    // Commit family deletion, then swap back pre-family manifest -> reconcile fails closed (DS-I1).
    const famRes = await deleteFamilyWithKey(w.A.parent, w.A.passkey);
    assert.equal(famRes.status, 200);
    const rawFile = path.join(w.dataDir, MANIFEST_FILE);
    const afterFamilyRaw = readFileSync(rawFile, 'utf8');
    const backupDb = new DatabaseSync(backupFile);
    try {
      assert.equal(verifyBackupAgainstManifest(preFamilyParsed, backupDb, { currentDb: w.db }).ok, false);
      assert.equal(verifyBackupAgainstManifest(preFamilyParsed, backupDb, { currentDb: w.db }).reason, 'stale_manifest');
      writeFileSync(rawFile, preFamilyManifest);
      await assert.rejects(() => reconcileDeletionManifest(w.dataDir, w.db), /stale/i);
    } finally {
      writeFileSync(rawFile, afterFamilyRaw);
      backupDb.close();
    }
    assert.ok(createDeletionLedger(w.dataDir));
  } finally {
    rmSync(stageDir, { recursive: true, force: true });
    w.cleanup();
  }
});
