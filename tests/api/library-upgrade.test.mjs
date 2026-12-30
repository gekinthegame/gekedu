// Upgrading an installation from family slice F1 to F2, and the way back
// (docs/FAMILY_TRACK_F2.md checks L14 and L15).
//
// The F1 data is not made up by hand: the application exactly as it stood at the Git tag `pre-f2`
// (preserved in recovery/pre-f2/) is run over HTTP, and three synthetic families use it the way
// real ones did. The current server is then started on that data, as `npm start` would be.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, copyFileSync, renameSync, rmSync, existsSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT, runServer, OPERATOR_CODE, withStartSlot } from '../helpers/server.mjs';
import { Browser, signUp, openSignup, approveAndSetPictures, studentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { right } from '../helpers/lesson-family.mjs';
import { contentFingerprint } from '../../tools/lib/backup.mjs';

const PACK = 'math/MA.2.NSO.1.1';
const P = encodeURIComponent(PACK);
const LEARNING = ['learning_session', 'attempt', 'mastery_day', 'mastery', 'review_schedule', 'activity_log', 'session_switch', 'session_switch_refused'];
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const bundle = path.join(ROOT, 'recovery', 'pre-f2');
const manifest = JSON.parse(readFileSync(path.join(bundle, 'manifest.json'), 'utf8'));

function readDatabase(file, read) {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return read((sql, ...args) => db.prepare(sql).all(...args).map((r) => ({ ...r })), db); } finally { db.close(); }
}
/** Every row of every learning table, in order. */
const learningRows = (file) => readDatabase(file, (all) => JSON.stringify(LEARNING.map((t) => all(`SELECT * FROM ${t} ORDER BY rowid`))));
const fingerprintOf = (file) => readDatabase(file, (all, db) => contentFingerprint(db).sha256);
/** Start the current server and wait for it to exit (used when it is expected to refuse). */
const startAndExit = (args, env = {}, root = ROOT) => withStartSlot(() => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(root, 'tools', 'dev-server.mjs'), ...args], { cwd: root, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, ...env } });
  let output = '';
  child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
  child.stderr.on('data', (c) => { output += c; });
  child.on('exit', (code) => resolve({ code, output }));
}));
/** The same signed-in person, talking to another server (their cookies still name them). */
const moved = (server, who) => { const b = new Browser(server); b.cookies = new Map(who.cookies); b.as = who.as; b.childId = who.childId; b.children = who.children; b.familyId = who.familyId; return b; };

test('the preserved pre-F2 application is exactly the application at the Git tag pre-f2', () => {
  const archive = path.join(bundle, manifest.archive);
  assert.equal(sha(archive), manifest.sha256, 'the preserved application is unchanged');
  const root = mkdtempSync(path.join(tmpdir(), 'gek-pre-f2-check-'));
  try {
    execFileSync('tar', ['-xzf', archive, '-C', root]);
    const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(root, path.join(f.parentPath, f.name))).sort();
    assert.deepEqual(files, Object.keys(manifest.files).sort(), 'only the declared files are bundled');
    for (const file of files) assert.equal(sha(path.join(root, file)), manifest.files[file], file);
    assert.equal(files.some((f) => f.includes('0007') || f.includes('library')), false, 'nothing of F2 is in it');
    // Where this folder has its Git history, every bundled file is the file at the tag.
    if (existsSync(path.join(ROOT, '.git'))) {
      const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
      assert.equal(git('rev-parse', 'pre-f2^{commit}').toString().trim(), manifest.commit, 'the tag still names the recorded commit');
      for (const file of files) assert.equal(createHash('sha256').update(git('show', `pre-f2:${file}`)).digest('hex'), manifest.files[file], `${file} at the tag`);
    }
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('L14, L15: an F1 installation with three families is upgraded with every record kept; the backup and the pre-F2 application are a working way back', async () => {
  const oldRoot = mkdtempSync(path.join(tmpdir(), 'gek-pre-f2-app-'));
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-f1-data-'));
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const database = path.join(dataDir, 'gek.sqlite');
  let server;
  const stop = async () => { if (server) { await server.stop(); server = null; } };
  try {
    execFileSync('tar', ['-xzf', path.join(bundle, manifest.archive), '-C', oldRoot]);
    // Two further versions of the lesson exist as files on the F1 installation.
    const text = readFileSync(path.join(oldRoot, 'content', 'packs', 'math-MA.2.NSO.1.1-v1.json'), 'utf8');
    for (const v of [2, 3]) writeFileSync(path.join(oldRoot, 'content', 'packs', `math-MA.2.NSO.1.1-v${v}.json`), text.replace('"version": 1', `"version": ${v}`).replace('Read and write numbers to 1,000', `Version ${v}, from before the library`));

    // F1, as it was: three families use the pre-F2 application.
    server = await runServer({ root: oldRoot, args });
    assert.deepEqual(server.migrationsApplied.at(-1), '0006_families.sql');
    const oldApprove = async (parent, v) => {
      const draft = await parent.get(`/api/parent/packs/${P}/${v}`);
      assert.equal(draft.status, 200, `the F1 draft of version ${v}`);
      assert.equal((await parent.post(`/api/parent/packs/${P}/${v}/approve`, { sha256: draft.json.pack.sha256 })).status, 200);
    };
    const family = async (children) => {
      const parent = new Browser(server);
      await signUp(parent, new SoftAuthenticator(), { children });
      await approveAndSetPictures(parent, 'Laptop');
      return parent;
    };
    const childOf = async (parent, childId) => {
      const child = new Browser(server);
      child.cookies.set('gek_d', parent.cookies.get('gek_d'));
      child.childId = childId;
      assert.equal((await studentLogin(child, childId)).status, 200);
      return child;
    };
    await openSignup(new Browser(server));
    // The first family: two children; version 1 approved, version 2 approved then retired, version 3 left a draft.
    const one = await family(['Elder', 'Younger']);
    await oldApprove(one, 1);
    const elder = await childOf(one, one.children[0]);
    const learn = await elder.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
    assert.equal(learn.status, 200);
    for (const it of learn.json.items) assert.equal((await elder.post(`/api/student/sessions/${learn.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: it.id, answer: { seen: true } })).status, 200);
    assert.equal((await elder.post(`/api/student/sessions/${learn.json.session.id}/complete`, {})).status, 200);
    const guided = await elder.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'guided' });
    assert.equal(guided.status, 200);
    const guidedItems = (await one.get(`/api/parent/learning/sessions/${guided.json.session.id}?child=${one.children[0]}`)).json.items;
    const firstAnswer = randomUUID();
    assert.equal((await elder.post(`/api/student/sessions/${guided.json.session.id}/attempts`, { attemptId: firstAnswer, itemId: guidedItems[0].itemId, answer: right(guidedItems[0]) })).status, 200);
    await oldApprove(one, 2);
    assert.equal((await one.post(`/api/parent/packs/${P}/2/retire`, {})).status, 200);
    // The second family: one child, version 1 approved, a step under way.
    const two = await family(['Only child']);
    await oldApprove(two, 1);
    const only = await childOf(two, two.childId);
    assert.equal((await only.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' })).status, 200);
    // The third family: a child, and nothing approved.
    const three = await family(['Unapproved child']);
    const third = await childOf(three, three.childId);
    assert.deepEqual((await third.get('/api/student/today')).json.lessons, []);
    await stop();

    const before = {
      learning: learningRows(database), fingerprint: fingerprintOf(database),
      packs: readDatabase(database, (all) => all("SELECT family_id, pack_id, version, state, sha256, content, title, approved_at, retired_at FROM pack_version WHERE state <> 'draft' ORDER BY family_id, version")),
      drafts: readDatabase(database, (all) => all("SELECT DISTINCT version FROM pack_version WHERE state = 'draft' ORDER BY version")).map((r) => r.version),
      signup: readDatabase(database, (all) => all("SELECT value FROM setting WHERE key = 'signup_open'"))[0].value,
      sessions: readDatabase(database, (all) => all('SELECT COUNT(*) AS n FROM session'))[0].n,
    };
    assert.deepEqual([before.packs.map((p) => `${p.version}:${p.state}`).sort(), before.drafts], [['1:approved', '1:approved', '2:retired'], [1, 2, 3]]);

    // A failed upgrade changes nothing.
    const failed = await startAndExit(args, { GEK_TEST_FAIL_MIGRATION: '0007_library.sql' });
    assert.equal(failed.code, 2);
    assert.match(failed.output, /Nothing was changed/);
    assert.equal(fingerprintOf(database), before.fingerprint, 'the database is exactly as it was');
    const backup = path.join(dataDir, 'backups', 'before-0007_library.sqlite');
    assert.equal(fingerprintOf(backup), before.fingerprint, 'and the checked backup holds exactly that');

    // L14: the upgrade (lesson files are not released for anyone: this is what `npm start` does).
    server = await runServer({ args, env: { GEK_TEST_SEED_PACKS: '0' } });
    assert.deepEqual(server.migrationsApplied, ['0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
    assert.equal(server.backup.kept, true, 'the backup taken before the failed try is kept, since the data has not changed');
    assert.equal(learningRows(database), before.learning, 'every learning record is identical, row by row');
    const after = readDatabase(database, (all) => ({
      packs: all('SELECT family_id, pack_id, version, state, sha256, content, title, approved_at, retired_at FROM pack_version ORDER BY family_id, version'),
      pointers: all('SELECT COUNT(*) AS n FROM pack_version WHERE library_sha256 IS NOT NULL')[0].n,
      given: all('SELECT family_id, child_id, version, state FROM child_lesson ORDER BY rowid'),
      library: all('SELECT version, state FROM library_pack ORDER BY version'),
      libraryText: JSON.stringify([all('SELECT pack_id, version, standard, title, state, sha256, withdrawn_reason FROM library_pack'), all('SELECT * FROM library_event')]),
      carried: all("SELECT family_id, detail FROM audit_event WHERE event = 'lesson_carried_over' ORDER BY id"),
      signup: all("SELECT value FROM setting WHERE key = 'signup_open'")[0].value,
      sessions: all('SELECT COUNT(*) AS n FROM session')[0].n,
      foreignKeys: all('PRAGMA foreign_key_check'),
    }));
    assert.deepEqual(after.packs, before.packs, 'approved and retired lessons stay with their family, unchanged, as own copies');
    assert.equal(after.pointers, 0);
    // Each child that existed has exactly what their own family had approved; nobody else has anything.
    const expected = [[one.familyId, one.children[0]], [one.familyId, one.children[1]], [two.familyId, two.childId]].map(([f, k]) => ({ family_id: f, child_id: k, version: 1, state: 'approved' }));
    assert.deepEqual([...after.given].sort((a, b) => a.child_id.localeCompare(b.child_id)), expected.sort((a, b) => a.child_id.localeCompare(b.child_id)));
    assert.deepEqual(after.carried.map((e) => e.family_id).sort(), [one.familyId, one.familyId, two.familyId].sort(), 'and each carry-over is in that family\'s own record');
    // Only drafts went to the library, as drafts, and nothing about any family went with them.
    assert.deepEqual(after.library, [{ version: 1, state: 'draft' }, { version: 2, state: 'draft' }, { version: 3, state: 'draft' }]);
    for (const secret of [one.familyId, two.familyId, three.familyId, ...one.children, two.childId, three.childId, 'Elder', 'Younger', 'Only child']) assert.equal(after.libraryText.includes(secret), false, `"${secret}" is in the library`);
    assert.deepEqual([after.signup, after.sessions, after.foreignKeys], [before.signup, before.sessions, []], 'sign-up and sign-ins are as they were');

    // Everyone is still signed in, sees what they saw, and goes on working.
    const [oneNow, elderNow, onlyNow, threeNow, thirdNow] = [one, elder, only, three, third].map((who) => moved(server, who));
    const held = (await oneNow.get('/api/parent/packs')).json.packs;
    assert.deepEqual(held.map((p) => [p.version, p.state, p.source, p.children.map((k) => k.state).join()]), [[2, 'retired', 'own', 'none,none'], [1, 'approved', 'own', 'approved,approved']]);
    assert.deepEqual((await oneNow.get('/api/parent/library')).json.packs, [], 'a draft is offered to nobody');
    const lesson = (await elderNow.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
    assert.deepEqual([lesson.action, lesson.stage, lesson.sessionId, lesson.open.answers], ['resume', 'guided', guided.json.session.id, 1]);
    const repeated = await elderNow.post(`/api/student/sessions/${guided.json.session.id}/attempts`, { attemptId: firstAnswer, itemId: guidedItems[0].itemId, answer: right(guidedItems[0]) });
    assert.deepEqual([repeated.status, repeated.json.tryNumber], [200, 1], 'an answer from before the upgrade is still the same answer');
    for (const it of guidedItems.slice(1)) assert.equal((await elderNow.post(`/api/student/sessions/${guided.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: it.itemId, answer: right(it) })).status, 200);
    assert.equal((await elderNow.post(`/api/student/sessions/${guided.json.session.id}/complete`, {})).status, 200);
    assert.equal((await elderNow.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'practice' })).status, 200, 'and new work starts on the lesson the family already had');
    assert.equal((await onlyNow.get('/api/student/today')).json.lessons[0].action, 'resume');
    assert.deepEqual([(await threeNow.get('/api/parent/packs')).json.packs, (await thirdNow.get('/api/student/today')).json.lessons], [[], []], 'the family that had approved nothing has nothing');
    // A child added after the upgrade starts with no lessons, until the parent approves one for them.
    const added = (await oneNow.post('/api/parent/children', { displayName: 'Added later' })).json.id;
    assert.deepEqual((await oneNow.get('/api/parent/packs')).json.packs.find((p) => p.version === 1).children.at(-1), { id: added, state: 'none' });
    assert.equal(readDatabase(database, (all) => all('SELECT COUNT(*) AS n FROM child_lesson WHERE child_id = ?', added))[0].n, 0);
    await stop();

    // The pre-F2 application refuses the upgraded database, and leaves it alone.
    const upgraded = fingerprintOf(database);
    const refused = await startAndExit(args, {}, oldRoot);
    assert.equal(refused.code, 2);
    assert.match(refused.output, /0007_library\.sql that is missing/);
    assert.equal(fingerprintOf(database), upgraded);

    // L15: the way back.
    copyFileSync(backup, database);
    for (const suffix of ['-wal', '-shm']) rmSync(database + suffix, { force: true });
    assert.equal(fingerprintOf(database), before.fingerprint, 'the restored database is the pre-upgrade one');
    // The current application would upgrade it again; the pre-F2 application runs it as it is.
    server = await runServer({ root: oldRoot, args });
    assert.deepEqual(server.migrationsApplied, [], 'the pre-F2 application does not change the restored database');
    const [oneBack, elderBack] = [one, elder].map((who) => moved(server, who));
    assert.equal((await oneBack.get('/api/parent/me')).status, 200, 'the parent is signed in, as before the upgrade');
    const back = (await elderBack.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
    assert.deepEqual([back.action, back.sessionId, back.open.answers], ['resume', guided.json.session.id, 1], 'the child resumes where the backup left them');
    const savedAfterRollback = randomUUID();
    assert.equal((await elderBack.post(`/api/student/sessions/${guided.json.session.id}/attempts`, { attemptId: savedAfterRollback, itemId: guidedItems[1].itemId, answer: right(guidedItems[1]) })).status, 200);
    await stop();
    assert.equal(readDatabase(database, (all) => all('SELECT COUNT(*) AS n FROM schema_migration'))[0].n, 6);
    // The first backup predates the work just saved. It is kept under another name, so the next
    // upgrade takes and checks a fresh backup of the changed data (docs/RESTORE.md).
    renameSync(backup, `${backup}.original`);
    server = await runServer({ args, env: { GEK_TEST_SEED_PACKS: '0' } });
    assert.deepEqual([server.migrationsApplied, server.backup.kept], [['0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql'], false]);
    const again = (await moved(server, one).get(`/api/parent/learning/sessions/${guided.json.session.id}?child=${one.children[0]}`)).json.attempts;
    assert.equal(again.filter((a) => a.attemptId === savedAfterRollback).length, 1, 'work saved after going back survives the next upgrade');
  } finally {
    await stop();
    rmSync(oldRoot, { recursive: true, force: true });
    rmSync(dataDir, { recursive: true, force: true });
  }
});
