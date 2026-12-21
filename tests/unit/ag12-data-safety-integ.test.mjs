// Integration check for AG-11 (data safety deletion_auth) + AG-12 (0017 child_game_* tables).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { LESSON_ENC, readDb, sha256Hex, startChildGameFixture, writeDb } from '../helpers/child-game-fixture.mjs';

const GAME_TABLES = [
  'child_game_resume_pass',
  'child_game_try',
  'child_game_hint',
  'child_game_item',
  'child_game_start_key',
  'child_game_sitting',
];

async function addPasskey(parent, origin) {
  const key = new SoftAuthenticator();
  const begin = await parent.post('/api/parent/passkeys/begin');
  assert.equal(begin.status, 200, JSON.stringify(begin.json));
  const finish = await parent.post('/api/parent/passkeys/finish', {
    challengeId: begin.json.challengeId,
    credential: await key.create(begin.json.publicKey, origin),
    label: 'Integ delete key',
  });
  assert.equal(finish.status, 200, JSON.stringify(finish.json));
  return key;
}

async function seedChildSitting(fx, student, childId) {
  const start = await student.post(`/api/student/worksheets/${LESSON_ENC}/1/game-sittings`, {
    stage: 'stage-1', mode: 'calm', startKey: randomUUID(),
  });
  assert.equal(start.status, 200, JSON.stringify(start.json));
  const sitting = start.json.sitting;
  const item = sitting.item;
  const hint = await student.post(`/api/student/game-sittings/${sitting.id}/hint`, { itemId: item.itemId });
  assert.equal(hint.status, 200, JSON.stringify(hint.json));
  const badValue = item.itemType === 'number-entry'
    ? { number: 1 }
    : item.itemType === 'build-number'
      ? { hundreds: 0, tens: 0, ones: 1 }
      : { option: 'b' };
  const att = await student.post(`/api/student/game-sittings/${sitting.id}/attempts`, {
    attemptId: randomUUID(), itemId: item.itemId, value: badValue,
  });
  assert.equal(att.status, 200, JSON.stringify(att.json));
  const passHash = sha256Hex(Buffer.from(`pass-${childId}-${randomUUID()}`, 'utf8'));
  const sess = readDb(fx.server, (db) => db.prepare("SELECT token_hash, expires_at FROM session WHERE role = 'student' AND child_id = ? LIMIT 1").get(childId));
  writeDb(fx.server, (db) => {
    db.prepare(
      `INSERT INTO child_game_resume_pass
         (pass_hash, family_id, child_id, sitting_id, session_token_hash, game_id, game_version,
          manifest_sha256, theme_id, theme_version, created_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, 'standin', 1, ?, 'test-theme', 1, ?, ?, NULL)`,
    ).run(passHash, fx.famA.familyId, childId, sitting.id, sess.token_hash, fx.g1Sha, Date.now(), sess.expires_at);
  });
  return sitting.id;
}

function countByChild(server, childId) {
  return readDb(server, (db) => Object.fromEntries(
    GAME_TABLES.map((t) => [t, db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE child_id = ?`).get(childId).n]),
  ));
}

function assertIntegrity(server) {
  readDb(server, (db) => {
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM deletion_auth').get().n, 0);
  });
}

test('AG-11 + AG-12: 6 child_game_* delete guards stay strict yet allow authorized child and family deletion', async () => {
  const fx = await startChildGameFixture({
    stages: [{ name: 'stage-1', segments: [{ role: 'main', draw: { named: ['g-n2'] } }] }],
    withSecondFamily: true,
  });
  try {
    await seedChildSitting(fx, fx.studentA1, fx.childA1);
    await seedChildSitting(fx, fx.studentA2, fx.childA2);

    const beforeA1 = countByChild(fx.server, fx.childA1);
    const beforeA2 = countByChild(fx.server, fx.childA2);
    for (const t of GAME_TABLES) {
      assert.ok(beforeA1[t] >= 1, `expected seeded rows in ${t} for childA1`);
      assert.ok(beforeA2[t] >= 1, `expected seeded rows in ${t} for childA2`);
    }

    // Unauthenticated deletes and wrong-child deletion_auth must abort on all 6 tables.
    writeDb(fx.server, (db) => {
      for (const t of GAME_TABLES) {
        assert.throws(() => db.prepare(`DELETE FROM ${t} WHERE child_id = ?`).run(fx.childA1), /append-only/, `no-auth DELETE ${t}`);
      }
      db.prepare("INSERT INTO deletion_auth (id, kind, family_id, child_id) VALUES (1, 'child', ?, ?)").run(fx.famA.familyId, fx.childA2);
      try {
        for (const t of GAME_TABLES) {
          assert.throws(() => db.prepare(`DELETE FROM ${t} WHERE child_id = ?`).run(fx.childA1), /append-only/, `wrong-child DELETE ${t}`);
        }
      } finally {
        db.prepare('DELETE FROM deletion_auth WHERE id = 1').run();
      }
    });

    const key = await addPasskey(fx.famA.parent, fx.server.siteOrigin);

    // Authorized child deletion removes childA1 across all 6 tables while preserving childA2.
    const beginChild = await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/delete/begin`, { confirmName: 'Adabelle' });
    assert.equal(beginChild.status, 200, JSON.stringify(beginChild.json));
    const finishChild = await fx.famA.parent.post(`/api/parent/children/${fx.childA1}/delete/finish`, {
      challengeId: beginChild.json.challengeId,
      confirmName: 'Adabelle',
      credential: await key.get(beginChild.json.publicKey, fx.server.siteOrigin),
    });
    assert.equal(finishChild.status, 200, JSON.stringify(finishChild.json));
    for (const t of GAME_TABLES) assert.equal(countByChild(fx.server, fx.childA1)[t], 0, `${t} emptied for deleted child`);
    assert.deepEqual(countByChild(fx.server, fx.childA2), beforeA2, 'sibling game sitting rows preserved');
    assertIntegrity(fx.server);

    // Authorized family deletion removes childA2 across all 6 tables cleanly.
    const beginFam = await fx.famA.parent.post('/api/parent/family/delete/begin', {});
    assert.equal(beginFam.status, 200, JSON.stringify(beginFam.json));
    const finishFam = await fx.famA.parent.post('/api/parent/family/delete/finish', {
      challengeId: beginFam.json.challengeId,
      confirmText: 'DELETE MY FAMILY',
      credential: await key.get(beginFam.json.publicKey, fx.server.siteOrigin),
    });
    assert.equal(finishFam.status, 200, JSON.stringify(finishFam.json));
    for (const t of GAME_TABLES) assert.equal(countByChild(fx.server, fx.childA2)[t], 0, `${t} emptied for deleted family`);
    assertIntegrity(fx.server);
  } finally {
    await fx.stop();
  }
});
