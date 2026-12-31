import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, copyFileSync, renameSync, rmSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, runServer } from '../helpers/server.mjs';
import { Browser, parentLogin, PICTURES } from '../helpers/client.mjs';
import { preUpgradeFamily, OLD_PACK } from '../helpers/pre-upgrade.mjs';
import { right } from '../helpers/lesson-family.mjs';
import { contentFingerprint } from '../../tools/lib/backup.mjs';

const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

test('F1-I3: the preserved app runs restored data, resumes old work, and can be upgraded again', async () => {
  const old = await preUpgradeFamily();
  const root = mkdtempSync(path.join(tmpdir(), 'gek-rollback-app-'));
  let server;
  const stop = async () => { if (server) { await server.stop(); server = null; } };
  try {
    const bundle = path.join(ROOT, 'recovery/pre-f1');
    const manifest = JSON.parse(readFileSync(path.join(bundle, 'manifest.json'), 'utf8'));
    const archive = path.join(bundle, manifest.archive);
    assert.equal(sha(archive), manifest.sha256, 'the preserved application is unchanged');
    execFileSync('tar', ['-xzf', archive, '-C', root]);
    const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
      .map((f) => path.relative(root, path.join(f.parentPath, f.name))).sort();
    assert.deepEqual(files, Object.keys(manifest.files).sort(), 'only the declared source files are bundled');
    for (const file of files) assert.equal(sha(path.join(root, file)), manifest.files[file], file);

    server = await runServer({ args: old.args });
    const backup = server.backup.file;
    await stop();
    const database = path.join(old.dataDir, 'gek.sqlite');
    copyFileSync(backup, database);
    for (const suffix of ['-wal', '-shm']) rmSync(database + suffix, { force: true });
    const restored = new DatabaseSync(database, { readOnly: true });
    try { assert.equal(contentFingerprint(restored).sha256, old.fingerprint.sha256); }
    finally { restored.close(); }

    server = await runServer({ root, args: old.args });
    assert.deepEqual(server.migrationsApplied, [], 'the older application does not upgrade the restored database');
    assert.equal((await fetch(server.siteOrigin)).status, 200);
    const parent = new Browser(server);
    assert.equal((await parentLogin(parent, old.passkeys.discoverable)).status, 200);
    const record = (await parent.get('/api/parent/learning')).json;
    assert.equal(record.activityLog[0].sessionId, old.work.learnId);
    const student = new Browser(server);
    student.cookies.set('gek_d', old.deviceCookie);
    assert.equal((await student.post('/api/student/login', { pictures: PICTURES })).status, 200);
    const lesson = (await student.get('/api/student/today')).json.lessons.find((l) => l.packId === OLD_PACK);
    assert.deepEqual([lesson.action, lesson.sessionId, lesson.open.answers], ['resume', old.work.guidedId, 2]);
    const items = (await parent.get(`/api/parent/learning/sessions/${old.work.guidedId}`)).json.items;
    const attemptId = randomUUID();
    assert.equal((await student.post(`/api/student/sessions/${old.work.guidedId}/attempts`, {
      attemptId, itemId: items[2].itemId, answer: right(items[2]),
    })).status, 200);
    await stop();
    const db = new DatabaseSync(database, { readOnly: true });
    try {
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schema_migration').get().n, 5);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM attempt WHERE id = ?').get(attemptId).n, 1);
    } finally { db.close(); }
    // The first upgrade's backup predates the work just saved in the old app. Keep it under a
    // different name so the next upgrade can take and verify a fresh backup of the changed data.
    renameSync(backup, `${backup}.original`);
    server = await runServer({ args: old.args });
    assert.deepEqual(server.migrationsApplied, ['0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
    const upgraded = new Browser(server);
    assert.equal((await parentLogin(upgraded, old.passkeys.discoverable)).status, 200);
    const attempts = (await upgraded.get(`/api/parent/learning/sessions/${old.work.guidedId}`)).json.attempts;
    assert.equal(attempts.filter((a) => a.attemptId === attemptId).length, 1, 'work saved after rollback survives the next upgrade');
  } finally { await stop(); old.remove(); rmSync(root, { recursive: true, force: true }); }
});
