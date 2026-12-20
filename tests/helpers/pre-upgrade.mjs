// Builds a database as it was before families existed (migrations 0001 to 0005), holding one
// synthetic family with real, usable sign-ins and lesson work, written in the shape the earlier
// code wrote it. Used to test the upgrade (docs/FAMILY_TRACK.md checks X9, X9a, X9b).
import { mkdtempSync, mkdirSync, cpSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { LocalD1 } from '../../tools/lib/sqlite-d1.mjs';
import { migrate } from '../../tools/lib/migrate.mjs';
import { contentFingerprint } from '../../tools/lib/backup.mjs';
import { materializeStage } from '../../api/src/packs.js';
import { pbkdf2Hex, randomToken, newRecoveryCode, normalizeRecoveryCode } from '../../api/src/util.js';
import { SoftAuthenticator } from './soft-authenticator.mjs';
import { PICTURES } from './client.mjs';

const sha = (text) => createHash('sha256').update(text).digest('hex');
export const OLD_PACK = 'math/MA.2.NSO.1.1';
const rightAnswer = (item) => (item.type === 'choice' ? { index: item.answer.index } : item.type === 'number-entry' ? { value: item.answer.equals } : { seen: true });

/**
 * @returns the data directory and everything a person of that family would hold: two passkeys (one
 *   the newer discoverable kind, one that can only be used when the site names it), the recovery
 *   code, the approved computer's cookie, and the ids of the work that was done.
 */
export async function preUpgradeFamily({ studentName = 'Synthetic Child' } = {}) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-upgrade-'));
  const migrations = path.join(dataDir, 'old-migrations');
  mkdirSync(migrations);
  for (const name of readdirSync(path.join(ROOT, 'api', 'migrations')).filter((f) => /^000[1-5]_/.test(f))) cpSync(path.join(ROOT, 'api', 'migrations', name), path.join(migrations, name));
  const db = new LocalD1(path.join(dataDir, 'gek.sqlite'));
  migrate(db, migrations);
  rmSync(migrations, { recursive: true });
  const run = (sql, ...args) => db.sqlite.prepare(sql).run(...args);
  const t0 = Date.now() - 3 * 24 * 3600 * 1000;

  // The parent: one account, two passkeys made under the old "preferred" setting.
  const userHandle = randomToken(16);
  const recoveryCode = newRecoveryCode();
  run('INSERT INTO parent (id, user_handle, recovery_hash, recovery_created_at, created_at) VALUES (1, ?, ?, ?, ?)', userHandle, sha(normalizeRecoveryCode(recoveryCode)), t0, t0);
  const options = { rp: { id: 'localhost' }, user: { id: userHandle }, challenge: 'unused' };
  const discoverable = new SoftAuthenticator();
  const named = new SoftAuthenticator({ discoverable: false });
  for (const [key, label] of [[discoverable, 'Laptop passkey'], [named, 'Security key']]) {
    const { id } = await key.create(options, 'http://localhost');
    run('INSERT INTO passkey (id, label, alg, public_jwk, sign_count, created_at) VALUES (?, ?, -7, ?, 0, ?)', id, label, JSON.stringify(key.credentials.get(id).publicJwk), t0);
  }
  // The child and their pictures; one approved computer.
  const salt = randomToken(16);
  run('INSERT INTO student (id, display_name, picture_hash, picture_salt, pictures_set_at) VALUES (1, ?, ?, ?, ?)', studentName, await pbkdf2Hex(PICTURES.join('>'), salt), salt, t0);
  const deviceCookie = randomToken(32);
  run("INSERT INTO device (id, token_hash, label, approved_at) VALUES ('device-0001-old', ?, 'Family laptop', ?)", sha(deviceCookie), t0);
  // Someone was signed in, and a sign-in was half done, when the server was stopped for the upgrade.
  run("INSERT INTO session (token_hash, role, created_at, expires_at) VALUES ('an-old-parent-session', 'parent', ?, ?)", t0, Date.now() + 3600 * 1000);
  run("INSERT INTO challenge (id, purpose, challenge, expires_at) VALUES ('an-old-challenge', 'login', 'c', ?)", Date.now() + 3600 * 1000);
  run("INSERT INTO audit_event (at, event, role) VALUES (?, 'setup_completed', 'parent')", t0);

  // The lesson, approved, with a finished Learn and a Guided practice left open with two answers.
  const file = readdirSync(path.join(ROOT, 'content', 'packs')).filter((f) => f.endsWith('.json')).sort()[0];
  const text = readFileSync(path.join(ROOT, 'content', 'packs', file), 'utf8');
  const pack = JSON.parse(text);
  run("INSERT INTO pack_version (pack_id, version, standard, title, state, content, sha256, imported_at, approved_at) VALUES (?, ?, ?, ?, 'approved', ?, ?, ?, ?)",
    pack.packId, pack.version, pack.standard, pack.title, text, sha(text), t0, t0);
  const session = (id, stage, seed, required, done) => run(
    `INSERT INTO learning_session (id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status, started_at, completed_at, school_day, completion_token, first_try_correct, percent, passed, counted, set_aside, started_day)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'device-0001-old', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    id, pack.packId, pack.version, sha(text), pack.standard, stage, seed, required, done ? 'completed' : 'in-progress', done ? t0 + 1000 : t0 + 500000,
    done ? t0 + 240000 : null, done ? '2026-11-20' : null, done ? 'token-1' : null, done ? required : null, done ? 100 : null, done ? 1 : null, done ? 0 : null, done ? '2026-11-20' : null,
  );
  const answer = (sessionId, item, n) => {
    const id = randomUUID();
    run('INSERT INTO attempt (id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing) VALUES (?, ?, ?, 1, ?, ?, ?, 1, 0, 1)',
      id, sessionId, item.id, JSON.stringify(rightAnswer(item)), t0 + n * 60000, t0 + n * 60000);
    return id;
  };
  const learnId = randomUUID();
  const learnItems = materializeStage(pack, 'learn', 'old-seed-learn');
  session(learnId, 'learn', 'old-seed-learn', learnItems.length, true);
  const learnAttempts = learnItems.map((item, i) => answer(learnId, item, i + 1));
  run("INSERT INTO activity_log (session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at) VALUES (?, '2026-11-20', ?, ?, ?, ?, 'learn', ?, 4, ?)",
    learnId, pack.standard, pack.packId, pack.version, pack.title, `Learn: ${learnItems.length} screens`, t0 + 240000);
  const guidedId = randomUUID();
  const guidedItems = materializeStage(pack, 'guided', 'old-seed-guided');
  session(guidedId, 'guided', 'old-seed-guided', guidedItems.length, false);
  const guidedAttempts = guidedItems.slice(0, 2).map((item, i) => answer(guidedId, item, i + 10));
  run("INSERT INTO session_switch (id, pack_id, from_session, to_session, created_at, applied) VALUES ('an-old-switch', ?, NULL, ?, ?, 1)", pack.packId, guidedId, t0 + 500000);

  const fingerprint = contentFingerprint(db.sqlite);
  db.close();
  return {
    dataDir, args: ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir], fingerprint,
    studentName, recoveryCode, userHandle, deviceCookie, passkeys: { discoverable, named },
    work: { learnId, learnAttempts, guidedId, guidedAttempts, guidedCount: guidedItems.length },
    remove: () => rmSync(dataDir, { recursive: true, force: true }),
  };
}
