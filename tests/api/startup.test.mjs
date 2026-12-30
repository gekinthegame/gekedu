// Starting the server: fresh database, persistence across restarts, refusal of bad settings and of
// the superseded build's data directory, and the static site boundary (checks C1, C10, C13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, mkdtempSync, rmSync, cpSync, mkdirSync, writeFileSync, symlinkSync, readdirSync, realpathSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { runServer, ROOT, OPERATOR_CODE, sleep, withStartSlot } from '../helpers/server.mjs';

// fetch() cannot set the Host header, so use a plain HTTP request for the DNS-rebinding check.
const statusWithHost = (port, pathName, host) => new Promise((resolve, reject) => {
  http.get({ host: '127.0.0.1', port, path: pathName, headers: { host } }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
});
import { Browser, setupFamily, parentLogin } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

function start(args, env = {}, root = ROOT) {
  return withStartSlot(() => new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(root, 'tools', 'dev-server.mjs'), ...args], { cwd: root, env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, ...env } });
    let output = '';
    child.stdout.on('data', (c) => { output += c; if (output.includes('GEK_READY')) child.kill('SIGTERM'); });
    child.stderr.on('data', (c) => { output += c; });
    child.on('exit', (code) => resolve({ code, output }));
  }));
}

test('a fresh data directory gets a migrated database, and data survives a restart', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-restart-'));
  const args = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const key = new SoftAuthenticator();
  try {
    const first = await runServer({ args });
    try {
      assert.deepEqual(first.migrationsApplied, ['0001_foundation.sql', '0002_learning.sql', '0003_open_check.sql', '0004_switch_outcomes.sql', '0005_one_switch_outcome.sql', '0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
      assert.equal(first.operatorSetUp, false);
      assert.equal(first.backup, null, 'a fresh database has nothing to back up');
      await setupFamily(new Browser(first), key);
    } finally {
      if (first.child.exitCode === null) { first.child.kill('SIGTERM'); await first.exited; }
    }

    const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'), { readOnly: true });
    assert.deepEqual(db.prepare('SELECT name FROM schema_migration').all().map((r) => r.name), ['0001_foundation.sql', '0002_learning.sql', '0003_open_check.sql', '0004_switch_outcomes.sql', '0005_one_switch_outcome.sql', '0006_families.sql', '0007_library.sql', '0008_lessons.sql', '0009_child_lessons.sql', '0010_worksheet_work.sql', '0011_session_active.sql', '0012_billing.sql', '0013_learning_record.sql', '0014_games.sql', '0015_game_previews.sql', '0016_data_safety.sql', '0017_child_game_sittings.sql', '0018_stories.sql']);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name);
    for (const t of ['family', 'parent', 'operator', 'passkey', 'child', 'device', 'session', 'challenge', 'throttle', 'audit_event', 'setting']) assert.ok(tables.includes(t), t);
    assert.equal(tables.some((t) => t.startsWith('old_') || t === 'student'), false, 'nothing of the one-family layout is left');
    // Secrets are stored only as hashes.
    const dump = JSON.stringify(['parent', 'operator', 'operator_setup_code', 'session', 'device', 'child', 'challenge'].map((t) => db.prepare(`SELECT * FROM ${t}`).all()));
    db.close();
    assert.equal(dump.includes(OPERATOR_CODE), false, 'the operator setup code is stored only as a hash');

    const second = await runServer({ args });
    try {
      assert.deepEqual(second.migrationsApplied, [], 'migrations are applied once');
      assert.equal(second.operatorSetUp, true);
      // Passkeys are bound to the site origin, which changed with the port; the accounts themselves persisted.
      assert.equal((await new Browser(second).get('/api/session')).json.operatorSetUp, true);
      assert.equal((await new Browser(second).get('/api/session')).json.signupOpen, true, "the operator's switch persisted");
      assert.equal((await new Browser(second).post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).status, 409, 'the operator setup path is closed for good');
      assert.equal(second.output().includes('Operator setup'), false, 'no setup code is shown once an operator exists');
    } finally {
      second.child.kill('SIGTERM');
      await second.exited;
    }
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('the operator setup code is shown once in the terminal, kept nowhere readable, and required', async () => {
  const server = await runServer({ env: { OPERATOR_SETUP_CODE: undefined } });
  try {
    for (let i = 0; i < 40 && !server.output().includes('Operator setup'); i += 1) await sleep(25);
    const shown = /enter this one-time code \(valid for 15 minutes\):\s+(\S+)/.exec(server.output());
    assert.ok(shown, 'the code is shown in the terminal');
    const code = shown[1];
    assert.ok(code.length >= 16);
    assert.equal(existsSync(path.join(server.dataDir, 'setup-code.txt')), false, 'the code is not written to a file');
    const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
    const stored = db.prepare('SELECT * FROM operator_setup_code').all();
    db.close();
    assert.equal(JSON.stringify(stored).includes(code), false, 'only its hash is stored');
    assert.ok(stored[0].expires_at > Date.now() && stored[0].expires_at <= Date.now() + 15 * 60 * 1000 + 1000, 'it expires within 15 minutes');
    const b = new Browser(server);
    assert.equal((await b.post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE })).status, 401);
    assert.equal((await b.post('/api/operator/setup/begin', { setupCode: code })).status, 200);
  } finally {
    await server.stop();
  }
});

test('repeated wrong operator setup codes lock operator setup', async () => {
  const server = await runServer();
  try {
    const b = new Browser(server);
    for (let i = 0; i < 5; i += 1) assert.equal((await b.post('/api/operator/setup/begin', { setupCode: `wrong-${i}` })).status, 401);
    const locked = await b.post('/api/operator/setup/begin', { setupCode: OPERATOR_CODE });
    assert.equal(locked.status, 429);
    assert.equal((await b.get('/api/session')).json.operatorSetUp, false);
  } finally {
    await server.stop();
  }
});

test('invalid settings stop the server with a clear message', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-badcfg-'));
  const base = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  try {
    for (const [env, pattern] of [
      [{ SIGNUP: 'maybe' }, /SIGNUP must be "allowed" or "closed"/],
      [{ SCHOOL_TZ: 'Mars/Olympus' }, /not a known time zone/],
      [{ PARENT_SESSION_SECONDS: 'forever' }, /PARENT_SESSION_SECONDS must be a whole number/],
    ]) {
      const { code, output } = await start(base, env);
      assert.equal(code, 2, output);
      assert.match(output, /Cannot start/);
      assert.match(output, pattern);
      assert.equal(output.includes('GEK_READY'), false);
    }
    const badPort = await start(['--site-port', 'abc', '--data', dataDir]);
    assert.equal(badPort.code, 2);
    assert.match(badPort.output, /site port must be a port number/);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('another time zone than the one the records are kept in is refused before anything changes; the old one starts again (LEARNING_RECORD E1, E17)', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-zone-'));
  const base = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const read = () => {
    const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'));
    try { return JSON.stringify([db.prepare('SELECT * FROM record_zone').all(), db.prepare('SELECT name FROM schema_migration').all()]); } finally { db.close(); }
  };
  const rename = (from, to) => {
    const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'));
    try { db.prepare('UPDATE schema_migration SET name = ? WHERE name = ?').run(to, from); } finally { db.close(); }
  };
  const once = async () => { const server = await runServer({ args: base }); server.child.kill('SIGTERM'); await server.exited; };
  try {
    await once();
    const read0 = read();
    // As if one update were still to come: the refusal has to be before the backup and the update.
    rename('0013_learning_record.sql', 'still to come');
    const before = read();
    assert.match(before, /America\/New_York/);
    const { code, output } = await start(base, { SCHOOL_TZ: 'America/Chicago' });
    assert.equal(code, 2, output);
    assert.match(output, /SCHOOL_TZ=America\/New_York[\s\S]*Nothing was changed/);
    assert.equal(read(), before);
    assert.equal(readdirSync(dataDir).some((name) => /backup/i.test(name)), false, 'no backup was made');
    rename('still to come', '0013_learning_record.sql');
    await once();
    assert.equal(read(), read0);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('a start that fails after the learning record was made has noted its time zone; one that fails while it is made has noted nothing (LEARNING_RECORD E1, E17)', async () => {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-zone-early-'));
  const base = ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
  const read = (sql) => {
    const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'));
    try { return db.prepare(sql).all().map((row) => ({ ...row })); } finally { db.close(); }
  };
  try {
    const failed = await start(base, { GEK_TEST_FAIL_MIGRATION: '0013_learning_record.sql', SCHOOL_TZ: 'America/Chicago' });
    assert.equal(failed.code, 2, failed.output);
    assert.deepEqual(read("SELECT name FROM sqlite_master WHERE name LIKE 'record%'"), []);
    // The folder of lessons is a file, so this start ends right after the upgrade, before it answers anything.
    const ended = await start(base, { GEK_TEST_CONTROL: path.join(dataDir, 'none.json'), GEK_TEST_PACK_DIR: path.join(ROOT, 'package.json') });
    assert.doesNotMatch(ended.output, /GEK_READY/);
    assert.notEqual(ended.code, 0);
    assert.deepEqual(read('SELECT zone FROM record_zone'), [{ zone: 'America/New_York' }]);
    const other = await start(base, { SCHOOL_TZ: 'America/Chicago' });
    assert.deepEqual([other.code, /SCHOOL_TZ=America\/New_York/.test(other.output)], [2, true], other.output);
    assert.match((await start(base)).output, /GEK_READY/);
    read('DELETE FROM record_zone');
    const lost = await start(base);
    assert.deepEqual([lost.code, /time zone of the learning records is missing[\s\S]*Nothing was changed/.test(lost.output), read('SELECT zone FROM record_zone')], [2, true, []], lost.output);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test("the superseded build's data directory is refused and left untouched", async () => {
  // Runs in a throwaway copy of the project, so the real preserved folder is never the target of
  // this test, even if the guard under test were broken.
  const copy = realpathSync(mkdtempSync(path.join(tmpdir(), 'gek-olddata-')));
  try {
    for (const dir of ['api', 'tools', 'publish', 'site']) cpSync(path.join(ROOT, dir), path.join(copy, dir), { recursive: true });
    const oldDir = path.join(copy, '.local-data');
    mkdirSync(oldDir);
    writeFileSync(path.join(oldDir, 'old-record.txt'), 'keep me');
    symlinkSync(oldDir, path.join(copy, 'link-to-old'));
    for (const target of ['.local-data', '.local-data/sub', '.local-data/a/b', oldDir, 'link-to-old', 'link-to-old/sub']) {
      const { code, output } = await start(['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', target], {}, copy);
      assert.equal(code, 2, `${target}\n${output}`);
      assert.match(output, /belongs to the superseded build/, target);
      assert.equal(output.includes('GEK_READY'), false, target);
    }
    assert.deepEqual(readdirSync(oldDir), ['old-record.txt'], 'nothing was created in the old folder');
    assert.equal(readFileSync(path.join(oldDir, 'old-record.txt'), 'utf8'), 'keep me');
    // The default data directory in that copy is the new one.
    const ok = await start(['--site-port', '0', '--api-port', '0', '--game-port', '0'], {}, copy);
    assert.match(ok.output, /GEK_READY/);
    assert.ok(existsSync(path.join(copy, '.local-data-v2', 'gek.sqlite')));
    assert.deepEqual(readdirSync(oldDir), ['old-record.txt']);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('the site server serves only allowlisted public files', async () => {
  const server = await runServer();
  try {
    const get = (p, init) => fetch(`${server.siteOrigin}${p}`, init);
    const home = await get('/');
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type'), /text\/html/);
    assert.equal((await get('/index.html')).status, 200);
    const config = await (await get('/config.js')).text();
    assert.ok(config.includes(server.apiOrigin));
    for (const p of [
      '/../api/src/app.js', '/..%2fapi%2fsrc%2fapp.js', '/%2e%2e/package.json', '/../.local-data-v2/gek.sqlite', '/../PLAN.md',
      '/.env', '/.git/config', '/missing.html', '/js', '/api/health', '/../publish/allowlist.json', '/..%2f..%2f..%2fetc%2fpasswd',
    ]) {
      const res = await get(p);
      assert.equal(res.status, 404, p);
      assert.equal((await res.text()).includes('import'), false, p);
    }
    assert.equal((await get('/', { method: 'POST' })).status, 405);
    // The API is a different origin; the site origin has no API, and the API serves no site files.
    assert.equal((await fetch(`${server.apiOrigin}/index.html`)).status, 404);
    // A request addressed to another host name is refused (DNS rebinding).
    for (const [origin, pathName] of [[server.apiOrigin, '/api/health'], [server.siteOrigin, '/']]) {
      const { port } = new URL(origin);
      assert.equal(await statusWithHost(port, pathName, `localhost:${port}`), 200);
      assert.equal(await statusWithHost(port, pathName, 'evil.example'), 421);
      assert.equal(await statusWithHost(port, pathName, `evil.example:${port}`), 421);
    }
    // The server listens on loopback only.
    const dataFiles = readFileSync(path.join(ROOT, 'tools', 'dev-server.mjs'), 'utf8');
    assert.match(dataFiles, /const HOST = '127\.0\.0\.1'/);
  } finally {
    await server.stop();
  }
});

test('wrong setup codes and recovery codes sent all at once cannot exceed their limits', async () => {
  // Audit finding F3, for the two other throttled secrets.
  const server = await runServer();
  try {
    const setupBurst = await Promise.all(Array.from({ length: 30 }, (_, i) => new Browser(server).post('/api/operator/setup/begin', { setupCode: `wrong-${i}` })));
    assert.equal(setupBurst.filter((r) => r.status === 401).length, 5);
    assert.equal(setupBurst.filter((r) => r.status === 429).length, 25);
  } finally {
    await server.stop();
  }
  const second = await runServer();
  try {
    const parent = new Browser(second);
    const recoveryCode = await setupFamily(parent, new SoftAuthenticator());
    // One requester (one address) sending many wrong codes at once.
    const from = { address: '203.0.113.50' };
    const burst = await Promise.all(Array.from({ length: 30 }, (_, i) => new Browser(second, from).post('/api/parent/recover', { recoveryCode: `WRONG-WRONG-WRONG-WRONG-WR${String(i).padStart(3, '0')}` })));
    assert.equal(burst.filter((r) => r.status === 401).length, 5);
    assert.equal(burst.filter((r) => r.status === 429).length, 25);
    assert.equal((await new Browser(second, from).post('/api/parent/recover', { recoveryCode })).status, 429);
    assert.equal((await new Browser(second).post('/api/parent/recover', { recoveryCode })).status, 200, 'a parent at another address is not locked out');
  } finally {
    await second.stop();
  }
});

test('the site server refuses symbolic links, secret-bearing files and private strings, like the publish check', async () => {
  // Audit finding F4. Runs in a throwaway copy of the project so nothing is planted in the real site/.
  const copy = realpathSync(mkdtempSync(path.join(tmpdir(), 'gek-serve-')));
  let server;
  try {
    for (const dir of ['api', 'tools', 'publish', 'site']) cpSync(path.join(ROOT, dir), path.join(copy, dir), { recursive: true });
    const outside = path.join(copy, 'private');
    mkdirSync(outside);
    writeFileSync(path.join(outside, 'record.json'), '{"synthetic":"private record"}');
    const site = path.join(copy, 'site');
    symlinkSync(path.join(outside, 'record.json'), path.join(site, 'leak.json'));
    symlinkSync(outside, path.join(site, 'linked-private'));
    symlinkSync(path.join(site, 'style.css'), path.join(site, 'inside-link.css'));
    writeFileSync(path.join(site, 'secret.js'), "export const SETUP_CODE = 'synthetic-secret-value-123';\n");
    writeFileSync(path.join(site, 'has-setup-code.js'), `// ${OPERATOR_CODE}\n`);
    writeFileSync(path.join(site, 'has-name.html'), '<p>Hello Zebulon Quince</p>');
    writeFileSync(path.join(site, 'big.json'), 'x'.repeat(2_000_001));
    writeFileSync(path.join(site, 'fine.json'), '{"ok":true}');

    server = await runServer({ root: copy });
    const status = async (p) => (await fetch(`${server.siteOrigin}${p}`)).status;
    assert.equal(await status('/'), 200);
    assert.equal(await status('/style.css'), 200);
    assert.equal(await status('/fine.json'), 200);
    for (const p of ['/leak.json', '/linked-private/record.json', '/inside-link.css', '/secret.js', '/has-setup-code.js', '/big.json']) {
      const res = await fetch(`${server.siteOrigin}${p}`);
      assert.equal(res.status, 404, p);
      const body = await res.text();
      assert.equal(/synthetic|private record/.test(body), false, p);
    }
    // The student's name never stops the local server serving a file (audit finding F5); the publish
    // check below is what holds a name-bearing file back.
    await setupFamily(new Browser(server), new SoftAuthenticator(), { studentName: 'Zebulon Quince' });
    assert.equal(await status('/has-name.html'), 200);
    // A file that becomes unsafe while the server is running stops being served.
    writeFileSync(path.join(site, 'fine.json'), '{"API_KEY": "abcdefgh12345678"}');
    assert.equal(await status('/fine.json'), 404);

    // The server and the publish check agree on every planted file.
    const { listPublishable } = await import(path.join(copy, 'tools', 'check-publishable.mjs'));
    const { rejected, review, eligible } = listPublishable(copy, { secrets: [OPERATOR_CODE], names: ['Zebulon Quince'] });
    assert.deepEqual(rejected.map((r) => r.file).sort(), [
      'site/big.json', 'site/fine.json', 'site/has-setup-code.js', 'site/inside-link.css',
      'site/leak.json', 'site/linked-private', 'site/secret.js',
    ]);
    assert.deepEqual(review.map((r) => r.file), ['site/has-name.html']);
    assert.equal(eligible.includes('site/has-name.html'), false, 'held for a person to review, not publishable');
  } finally {
    if (server) await server.stop();
    rmSync(copy, { recursive: true, force: true });
  }
});

test('the whole application still loads after setup, whatever the student is called (audit finding F5)', async () => {
  const files = ['/', '/index.html', '/style.css', '/config.js', '/js/app.js', '/js/api.js', '/js/passkey.js'];
  for (const studentName of ['Max', 'Art', 'Will', 'Sam', 'Test Student']) {
    const server = await runServer();
    try {
      for (const f of files) assert.equal((await fetch(`${server.siteOrigin}${f}`)).status, 200, `${f} before setup`);
      const parent = new Browser(server);
      await setupFamily(parent, new SoftAuthenticator(), { studentName });
      for (const f of files) assert.equal((await fetch(`${server.siteOrigin}${f}`)).status, 200, `${f} after setup as ${studentName}`);
      assert.equal((await parent.get('/api/parent/me')).json.children[0].displayName, studentName);
    } finally {
      await server.stop();
    }
  }
});

test('passkeys from one site origin are refused on another', async () => {
  // The same data directory served on a different site origin: the stored passkey must not work
  // for an attacker's origin, and the server's own origin check must agree with the browser's.
  const server = await runServer();
  try {
    const key = new SoftAuthenticator();
    const b = new Browser(server);
    await setupFamily(b, key);
    assert.equal((await parentLogin(new Browser(server), key)).status, 200);
    assert.equal((await parentLogin(new Browser(server), key, { origin: 'http://localhost:9' })).status, 401);
  } finally {
    await server.stop();
  }
});
