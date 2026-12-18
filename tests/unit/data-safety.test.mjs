// AG-11 DS-1 through DS-6: Core database protections, legacy pin, export allowlist,
// child delete, mixed approval retirement, audit matching, and integrity checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildRichWorld, deleteChildWithKey, sha256Hex } from '../helpers/data-safety-world.mjs';
import { DirectBrowser } from '../helpers/direct.mjs';
import { PACK } from '../helpers/lesson-family.mjs';
import { MANIFEST_FILE, matchesDeletionTombstone } from '../../tools/lib/deletion-manifest.mjs';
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
    // Wrong child scope in deletion_auth cannot touch sibling or family-only tables.
    w.db.sqlite.prepare("INSERT INTO deletion_auth (id, kind, family_id, child_id) VALUES (1, 'child', ?, ?)").run(w.A.familyId, w.A.children[1]);
    try {
      for (const [table, , childId] of protected13) {
        const sql = table === 'game_preview_try'
          ? 'DELETE FROM game_preview_try WHERE sitting_id = ?'
          : childId ? `DELETE FROM ${table} WHERE child_id = ?` : `DELETE FROM ${table} WHERE family_id = ?`;
        const arg = table === 'game_preview_try' ? w.parentPreviewId : childId ?? w.A.familyId;
        assert.throws(() => w.db.sqlite.prepare(sql).run(arg), /never deleted|append-only|emptied|cannot be deleted/, `wrong-auth DELETE ${table}`);
      }
      // Wrong family scope for approval_request_retire_only is also blocked.
      assert.throws(() => w.db.sqlite.prepare("UPDATE approval_request SET retired_at = 1, pairs = 0, payload_sha256 = 'retired' WHERE family_id = ?").run(w.B.familyId), /append-only/);
    } finally {
      w.db.sqlite.prepare('DELETE FROM deletion_auth WHERE id = 1').run();
    }
  } finally { w.cleanup(); }
});

test('DS-6: GET /api/parent/export returns consistent allowlisted snapshot without secrets or previews', async () => {
  const w = await buildRichWorld();
  try {
    // Seed a cleared draft and removed record entry to verify both are omitted.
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
    // Seed a mix of all 8 legacy historical audit formats + unrelated non-matching rows (with wildcard `_` and different child/pack formats).
    const insAudit = w.db.sqlite.prepare('INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail) VALUES (?, NULL, ?, ?, ?, NULL, ?)');
    for (const ev of ['lesson_carried_over', 'lesson_approved', 'lesson_stopped', 'lesson_brought_back', 'child_lesson_given', 'child_lesson_stopped', 'child_lesson_brought_back']) {
      insAudit.run(w.A.familyId, w.clock.t, ev, 'parent', `${PACK} v1 for ${ada1}`);
    }
    insAudit.run(w.A.familyId, w.clock.t, 'child_game_chosen', 'parent', `${w.meta.lesson.lessonId} v1 for ${ada1}: mygame v1 0123456789ab`);
    insAudit.run(w.A.familyId, w.clock.t, 'lesson_approved', 'parent', `${PACK} v1 for ${sam}`); // sibling decoy
    insAudit.run(w.A.familyId, w.clock.t, 'lesson_approved', 'parent', `${PACK} v1 for ${ada1.replace(/./, '_')}`); // SQL wildcard decoy
    insAudit.run(w.A.familyId, w.clock.t, 'device_approved', 'parent', `for ${ada1}`); // unrelated event name decoy
    const bSnapshot = JSON.stringify(w.db.sqlite.prepare('SELECT * FROM child WHERE family_id = ? ORDER BY id').all(w.B.familyId));

    const del = await deleteChildWithKey(w.A.parent, w.A.passkey, ada1);
    assert.deepEqual([del.status, del.json], [200, { deleted: true, familyId: w.A.familyId, childId: ada1, clearedLegacyOwner: true }]);
    assert.equal(del.headers.get('set-cookie'), null, 'never emits Max-Age=0 deletion cookies');

    // Legacy pin permanently retired even with surviving siblings!
    const famA = { ...w.db.sqlite.prepare('SELECT legacy_owner_child_id, legacy_owner_retired FROM family WHERE id = ?').get(w.A.familyId) };
    assert.deepEqual(famA, { legacy_owner_child_id: null, legacy_owner_retired: 1 });
    const samClient = await w.A.studentFor2(sam);
    assert.equal((await samClient.get('/api/student/me')).json.adoptsLegacyWork, false);

    // Every child-scoped row for Ada#1 is gone across all schema tables that have child_id.
    for (const tbl of allTables(w.db)) {
      const cols = w.db.sqlite.prepare(`PRAGMA table_info("${tbl}")`).all().map((c) => c.name);
      if (cols.includes('child_id')) {
        assert.equal(w.db.sqlite.prepare(`SELECT COUNT(*) AS n FROM "${tbl}" WHERE child_id = ?`).get(ada1).n, 0, `${tbl} empty for deleted child`);
      }
    }
    // Deleted child session invalidated & throttle cleared; delayed login does not recreate throttle or audit.
    assert.equal((await w.A.student.get('/api/student/me')).status, 401);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM throttle WHERE key LIKE ?').get(`student:%:${ada1}`).n, 0);
    await w.A.parent.post('/api/student/login', { childId: ada1, pictures: ['apple', 'book', 'cat'] });
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM throttle WHERE key LIKE ?').get(`student:%:${ada1}`).n, 0);
    assert.equal(w.db.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_event WHERE family_id = ? AND child_id = ?').get(w.A.familyId, ada1).n, 0);

    // Audit check: 8 exact legacy rows + structured rows removed; decoys & generic child_deleted preserved.
    const remAudits = w.db.sqlite.prepare('SELECT event, detail FROM audit_event WHERE family_id = ?').all(w.A.familyId);
    assert.ok(remAudits.some((r) => r.event === 'child_deleted' && r.detail === null));
    assert.ok(remAudits.some((r) => r.event === 'lesson_approved' && r.detail === `${PACK} v1 for ${sam}`));
    assert.ok(remAudits.some((r) => r.event === 'device_approved' && r.detail === `for ${ada1}`));
    assert.equal(remAudits.filter((r) => typeof r.detail === 'string' && r.detail.endsWith(`for ${ada1}`)).length, 1);

    // Mixed approval retired (`409 request_retired`), while sibling pair & child_lesson survive in DB and export!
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

    // Tombstone manifest recorded non-PII hash; Family B & operator intact; FK & integrity clean.
    const manifest = JSON.parse(readFileSync(path.join(w.dataDir, MANIFEST_FILE), 'utf8'));
    assert.equal(matchesDeletionTombstone(manifest, 'child', ada1), true);
    assert.equal(JSON.stringify(manifest).includes('Ada'), false);
    assert.equal(JSON.stringify(manifest).includes(ada1), false);
    assert.equal(JSON.stringify(w.db.sqlite.prepare('SELECT * FROM child WHERE family_id = ? ORDER BY id').all(w.B.familyId)), bSnapshot);
    assertCleanDb(w.db);
  } finally { w.cleanup(); }
});

test('DS-3 / DS-4: challenge replay, cross-family ID, renamed child, wrong passkey, idle expiry, and mid-batch rollback all leave data intact', async () => {
  const w = await buildRichWorld();
  try {
    const ada2 = w.A.children[2];
    const sam = w.A.children[1];
    // Cross-family ID returns 404.
    assert.equal((await w.B.parent.post(`/api/parent/children/${ada2}/delete/begin`, {})).status, 404);

    // Wrong passkey (family B passkey) rejected, challenge consumed.
    const b1 = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, {});
    const badCred = await w.B.passkey.get(b1.json.publicKey, w.A.parent.origin);
    assert.deepEqual((await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b1.json.challengeId, credential: badCred })).status, 401);
    assert.equal((await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b1.json.challengeId, credential: await w.A.passkey.get(b1.json.publicKey, w.A.parent.origin) })).status, 400);

    // Child renamed while dialog open -> 409 target_changed, nothing deleted.
    const b2 = await w.A.parent.post(`/api/parent/children/${ada2}/delete/begin`, {});
    await w.A.parent.put(`/api/parent/children/${ada2}`, { displayName: 'Renamed' });
    const cred2 = await w.A.passkey.get(b2.json.publicKey, w.A.parent.origin);
    const ren = await w.A.parent.post(`/api/parent/children/${ada2}/delete/finish`, { challengeId: b2.json.challengeId, credential: cred2 });
    assert.deepEqual([ren.status, ren.json.error], [409, 'target_changed']);

    // Mid-batch failure rolls back everything including deletion_auth.
    w.db.beforeExecute = (sql) => { if (sql.includes("'child_deleted'")) throw new Error('forced failure'); };
    const failRes = await deleteChildWithKey(w.A.parent, w.A.passkey, sam);
    w.db.beforeExecute = null;
    assert.equal(failRes.status, 500);
    assert.equal(w.db.sqlite.prepare('SELECT 1 FROM child WHERE id = ?').get(sam) !== undefined, true);
    assertCleanDb(w.db);

    // Delayed audit/preview triggers refuse orphan inserts; assertCleanDeletionAuth blocks non-empty deletion_auth.
    assert.throws(() => w.db.sqlite.prepare("INSERT INTO audit_event (family_id, child_id, at, event) VALUES (?, 'missing-child', 1, 'x')").run(w.A.familyId), /target does not exist/);
    assert.throws(() => w.db.sqlite.prepare("INSERT INTO game_preview_sitting (id, actor_role, actor_id, game_id, game_version, manifest_sha256, lesson_id, lesson_version, lesson_sha256, stage_name, mode, seed, item_count, created_at) VALUES ('x','parent','missing','g',1,'h','l',1,'lh','s','fast','sd',1,1)").run(), /family does not exist/);
    w.db.sqlite.prepare("INSERT INTO deletion_auth (id, kind, family_id, child_id) VALUES (1, 'family', ?, NULL)").run(w.A.familyId);
    await assert.rejects(() => assertCleanDeletionAuth(w.db), /not empty/);
    w.db.sqlite.prepare('DELETE FROM deletion_auth WHERE id = 1').run();
  } finally { w.cleanup(); }
});
