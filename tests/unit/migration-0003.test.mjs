// Migrations on a database that already holds one family's work.
//   O15 (docs/PHASE_2B.md): 0003 to 0005 on a database holding Phase 2a work.
//   X9  (docs/FAMILY_TRACK.md): 0006 turns that one family into the first of many.
// The database is built with migrations 0001 and 0002 only, filled through SQL in the shape Phase
// 2a wrote, and then migrated. Nothing may be lost or changed, and the old protections must hold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { backfillStartDays, schoolDay } from '../../api/src/learning.js';

const MIGRATIONS = path.join(ROOT, 'api', 'migrations');
const TZ = 'America/New_York';

test('O15 and X9: the migrations keep every session and attempt of the existing family, and every protection', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-migrate-'));
  const db = new LocalD1(':memory:');
  try {
    // Only the migrations that existed in Phase 2a.
    for (const name of readdirSync(MIGRATIONS).filter((f) => /^000[12]_/.test(f))) cpSync(path.join(MIGRATIONS, name), path.join(dir, name));
    assert.deepEqual(migrate(db, dir).applied.length, 2);
    const run = (sql, ...args) => db.sqlite.prepare(sql).run(...args);
    const t0 = Date.parse('2026-11-22T15:00:00Z');
    run("INSERT INTO parent (id, user_handle, recovery_hash, recovery_created_at, created_at) VALUES (1, 'handle-1', 'recovery-hash-1', ?, ?)", t0, t0);
    run("INSERT INTO passkey (id, label, alg, public_jwk, sign_count, created_at) VALUES ('cred-1', 'Laptop passkey', -7, '{}', 3, ?)", t0);
    run("INSERT INTO student (id, display_name, picture_hash, picture_salt, pictures_set_at) VALUES (1, 'Synthetic Child', 'ph', 'ps', ?)", t0);
    run("INSERT INTO session (token_hash, role, created_at, expires_at) VALUES ('old-session', 'parent', ?, ?)", t0, t0 + 1e9);
    run("INSERT INTO challenge (id, purpose, challenge, expires_at) VALUES ('old-challenge', 'login', 'c', ?)", t0 + 1e9);
    run("INSERT INTO audit_event (at, event, role) VALUES (?, 'setup_completed', 'parent')", t0);
    run("INSERT INTO device (id, token_hash, label, approved_at) VALUES ('dev-1', 'hash', 'Laptop', ?)", t0);
    run("INSERT INTO pack_version (pack_id, version, standard, title, state, content, sha256, imported_at, approved_at) VALUES ('math/X', 1, 'math/X', 'T', 'approved', '{}', 'abc', ?, ?)", t0, t0);
    const session = (id, stage, status, extra = {}) => run(
      `INSERT INTO learning_session (id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status, started_at, completed_at, school_day, completion_token, first_try_correct, percent, passed, counted)
       VALUES (?, 'math/X', 1, 'abc', 'math/X', ?, 'seed', 4, 'dev-1', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, stage, status, extra.started ?? t0, extra.completed ?? null, extra.day ?? null, extra.token ?? null, extra.right ?? null, extra.percent ?? null, extra.passed ?? null, extra.counted ?? null,
    );
    session('s-learn', 'learn', 'completed', { completed: t0 + 60000, day: '2026-11-22', token: 'tok1', right: 4, percent: 100, passed: 1, counted: 0 });
    session('s-mastery', 'mastery', 'completed', { started: t0 + 100000, completed: t0 + 200000, day: '2026-11-22', token: 'tok2', right: 9, percent: 90, passed: 1, counted: 1 });
    session('s-open', 'practice', 'in-progress', { started: t0 + 300000 });
    for (const [id, sid, item, n] of [['a1', 's-learn', 'i1', 1], ['a2', 's-learn', 'i1', 2], ['a3', 's-mastery', 'g0.0', 1], ['a4', 's-open', 'g0.0', 1]]) {
      run('INSERT INTO attempt (id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id, sid, item, n, '{"value":1}', t0, t0 + n, 1, n > 1 ? 1 : 0, n === 1 ? 1 : 0);
    }
    run("INSERT INTO mastery_day (standard, school_day, session_id, percent) VALUES ('math/X', '2026-11-22', 's-mastery', 90)");
    run("INSERT INTO activity_log (session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at) VALUES ('s-learn', '2026-11-22', 'math/X', 'math/X', 1, 'T', 'learn', 'Learn: 4 screens', 3, ?)", t0);
    const snapshot = (table, order) => db.sqlite.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all().map((r) => ({ ...r }));
    const before = { sessions: snapshot('learning_session', 'id'), attempts: snapshot('attempt', 'id'), days: snapshot('mastery_day', 'school_day'), log: snapshot('activity_log', 'id') };

    // Now the real migration set.
    for (const name of ['0003_open_check.sql', '0004_switch_outcomes.sql', '0005_one_switch_outcome.sql']) cpSync(path.join(MIGRATIONS, name), path.join(dir, name));
    assert.deepEqual(migrate(db, dir).applied, ['0003_open_check.sql', '0004_switch_outcomes.sql', '0005_one_switch_outcome.sql']);

    const strip = (row) => { const { set_aside, started_day, ...rest } = row; return rest; };
    const afterSessions = snapshot('learning_session', 'id');
    assert.deepEqual(afterSessions.map(strip), before.sessions, 'every session row and column value is preserved');
    assert.ok(afterSessions.every((s) => s.set_aside === 0 && s.started_day === null));
    assert.deepEqual(snapshot('attempt', 'id'), before.attempts);
    assert.deepEqual(snapshot('mastery_day', 'school_day'), before.days);
    assert.deepEqual(snapshot('activity_log', 'id'), before.log);
    assert.deepEqual(db.sqlite.prepare('PRAGMA foreign_key_check').all(), [], 'foreign keys are intact');

    run("INSERT INTO session_switch (id, pack_id, from_session, to_session, created_at, applied) VALUES ('sw-1', 'math/X', NULL, 's-open', ?, 1)", t0);
    run("INSERT INTO session_switch_refused (id, pack_id, created_at) VALUES ('sw-2', 'math/X', ?)", t0);
    const at0005 = { sessions: snapshot('learning_session', 'id'), switches: snapshot('session_switch', 'id'), refused: snapshot('session_switch_refused', 'id'), packs: snapshot('pack_version', 'version'), passkeys: snapshot('passkey', 'id'), devices: snapshot('device', 'id'), audit: snapshot('audit_event', 'id') };

    // ---- X9: one family becomes the first of many ---------------------------------------------------
    cpSync(path.join(MIGRATIONS, '0006_families.sql'), path.join(dir, '0006_families.sql'));
    assert.deepEqual(migrate(db, dir).applied, ['0006_families.sql']);
    const family = db.sqlite.prepare('SELECT * FROM family').all();
    const children = db.sqlite.prepare('SELECT * FROM child').all();
    assert.deepEqual([family.length, children.length, family[0].origin], [1, 1, 'migrated']);
    const fid = family[0].id;
    const kid = children[0].id;
    assert.equal(children[0].family_id, fid);
    assert.deepEqual([children[0].display_name, children[0].picture_hash, children[0].picture_salt], ['Synthetic Child', 'ph', 'ps'], "the child's name and pictures are carried over");
    assert.deepEqual({ ...db.sqlite.prepare('SELECT family_id, user_handle, recovery_hash FROM parent').get() }, { family_id: fid, user_handle: 'handle-1', recovery_hash: 'recovery-hash-1' }, 'the passkey handle and recovery code are unchanged');
    assert.equal(db.sqlite.prepare("SELECT value FROM setting WHERE key = 'home_family'").get().value, fid);
    assert.equal(db.sqlite.prepare("SELECT value FROM setting WHERE key = 'signup_open'").get().value, '0', 'sign-up is off after an upgrade');
    // Every carried-over row is present, unchanged, and attached to the first family (and child).
    const owned = (rows) => rows.map(({ family_id, child_id, ...rest }) => { assert.equal(family_id, fid); if (child_id !== undefined) assert.equal(child_id, kid); return rest; });
    assert.deepEqual(owned(snapshot('learning_session', 'id')), at0005.sessions);
    assert.deepEqual(owned(snapshot('attempt', 'id')), before.attempts);
    assert.deepEqual(owned(snapshot('mastery_day', 'school_day')), before.days);
    assert.deepEqual(owned(snapshot('activity_log', 'id')), before.log);
    assert.deepEqual(owned(snapshot('session_switch', 'id')), at0005.switches);
    assert.deepEqual(owned(snapshot('session_switch_refused', 'id')), at0005.refused);
    assert.deepEqual(owned(snapshot('pack_version', 'version')), at0005.packs);
    assert.deepEqual(owned(snapshot('device', 'id')), at0005.devices);
    assert.deepEqual(owned(snapshot('audit_event', 'id')), at0005.audit);
    assert.deepEqual(snapshot('passkey', 'id').map(({ owner, family_id, legacy, ...rest }) => { assert.deepEqual([owner, family_id, legacy], ['family', fid, 1]); return rest; }), at0005.passkeys, 'existing passkeys are kept and marked as from before');
    // The one deliberate exception: nobody stays signed in, and half-finished sign-ins are dropped.
    assert.deepEqual([db.sqlite.prepare('SELECT COUNT(*) AS n FROM session').get().n, db.sqlite.prepare('SELECT COUNT(*) AS n FROM challenge').get().n], [0, 0]);
    assert.deepEqual(db.sqlite.prepare('PRAGMA foreign_key_check').all(), []);
    assert.deepEqual(db.sqlite.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'old_%'").all(), [], 'no old table is left behind');

    // The unfinished session gets its start day; completed sessions are final and are left alone.
    assert.equal(await backfillStartDays(db, TZ), 1);
    assert.equal(db.sqlite.prepare("SELECT started_day FROM learning_session WHERE id = 's-open'").get().started_day, schoolDay(TZ, t0 + 300000));
    assert.equal(db.sqlite.prepare("SELECT started_day FROM learning_session WHERE id = 's-mastery'").get().started_day, null);
    assert.equal(await backfillStartDays(db, TZ), 0, 'running it again changes nothing');

    // The old protections still hold, and the new rules are in force, now per child.
    assert.throws(() => run("UPDATE learning_session SET percent = 100 WHERE id = 's-mastery'"), /completed session cannot be changed/);
    assert.throws(() => run("UPDATE attempt SET correct = 0 WHERE id = 'a1'"), /append-only/);
    assert.throws(() => run("DELETE FROM attempt WHERE id = 'a1'"), /append-only/);
    const newSession = (id, stage, status, { child = kid, familyId = fid, aside = 0 } = {}) => run(
      `INSERT INTO learning_session (family_id, child_id, id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status, started_at, set_aside)
       VALUES (?, ?, ?, 'math/X', 1, 'abc', 'math/X', ?, 's', 4, 'dev-1', ?, 1, ?)`, familyId, child, id, stage, status, aside);
    assert.throws(() => run("INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, received_at, correct, assisted, score_bearing) VALUES (?, ?, 'a9', 'no-such-session', 'i', 1, '{}', 1, 1, 0, 1)", fid, kid), /FOREIGN KEY|belongs to its session/);
    assert.throws(() => newSession('s-open-2', 'guided', 'in-progress'), /UNIQUE/, 'still one open session per lesson');
    assert.throws(() => newSession('s-dup', 'practice', 'in-progress', { aside: 1 }), /UNIQUE/, 'one unfinished session per step');
    newSession('s-aside', 'guided', 'in-progress', { aside: 1 });
    assert.throws(() => run("UPDATE learning_session SET status = 'completed', completed_at = 2, school_day = '2026-11-23', completion_token = 't' WHERE id = 's-aside'"), /not set aside/);
    assert.throws(() => run("INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied) VALUES (?, ?, 'w', 'math/X', NULL, 's-aside', 1, 0)", fid, kid), /CHECK/);
    assert.throws(() => run("UPDATE learning_session SET child_id = 'someone-else' WHERE id = 's-open'"), /cannot change owner|FOREIGN KEY/);

    // A second child, and a second family: the same ids can be used again, and nothing collides.
    run("INSERT INTO child (id, family_id, display_name, created_at) VALUES ('kid-2', ?, 'Sibling', 1)", fid);
    newSession('s-open', 'practice', 'in-progress', { child: 'kid-2' });
    run("INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, received_at, correct, assisted, score_bearing) VALUES (?, 'kid-2', 'a4', 's-open', 'g0.0', 1, '{}', 1, 1, 0, 1)", fid);
    // A row cannot name a child of another family, or a session of another child.
    run("INSERT INTO family (id, created_at, origin) VALUES ('fam-2', 1, 'signup')");
    run("INSERT INTO child (id, family_id, display_name, created_at) VALUES ('kid-3', 'fam-2', 'Other', 1)");
    assert.throws(() => newSession('s-x', 'learn', 'in-progress', { child: 'kid-3' }), /FOREIGN KEY/, "a session cannot join another family's child to this family");
    assert.throws(() => newSession('s-y', 'learn', 'in-progress', { child: 'kid-3', familyId: 'fam-2' }), /FOREIGN KEY/, "another family cannot use this family's pack or computer");
    assert.throws(() => run("INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, received_at, correct, assisted, score_bearing) VALUES (?, 'kid-2', 'a5', 's-mastery', 'i', 1, '{}', 1, 1, 0, 1)", fid), /FOREIGN KEY|belongs to its session/, "an answer cannot be attached to a sibling's session");
    assert.throws(() => run("INSERT INTO session (token_hash, public_id, role, family_id, child_id, device_id, created_at, expires_at) VALUES ('t', 'p', 'student', 'fam-2', ?, 'dev-1', 1, 2)", kid), /FOREIGN KEY/, "a sign-in cannot pair one family with another's child");

    // A legacy check completed today (no start day) still counts toward today's tries.
    const legacyCount = db.sqlite.prepare("SELECT COUNT(*) AS n FROM learning_session WHERE child_id = ? AND standard = 'math/X' AND stage = 'mastery' AND (started_day = ? OR (started_day IS NULL AND school_day = ?))").get(kid, '2026-11-22', '2026-11-22').n;
    assert.equal(legacyCount, 1);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
