// The limit on how many test servers may be starting at once (tests/helpers/server.mjs). A slot is a
// port that its owner listens on, so the other owners here are real processes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { sleep, takeStartSlot, withStartSlot } from '../helpers/server.mjs';

const HOLDER = path.join(import.meta.dirname, '..', 'helpers', 'start-slot-holder.mjs');
/** Ports for one test, away from the ones the real starts use and from the other tests here. */
let nextPort = 47700 + (process.pid % 50) * 40;
const ports = () => { nextPort += 4; return nextPort; };

/** Another process that takes a slot of `port` and keeps it for `keep` ms; resolves once it has it. */
async function holder(port, { slots = 1, keep = 60000, journal } = {}) {
  const child = spawn(process.execPath, [HOLDER, port, slots, keep, ...(journal ? [journal] : [])], { stdio: ['ignore', 'pipe', 'inherit'] });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  await new Promise((resolve, reject) => { child.stdout.once('data', resolve); exited.then(() => reject(new Error('the holder ended before it had a slot'))); });
  return { child, exited, end: async () => { child.kill('SIGKILL'); await exited; } };
}
const TAKEN = /no test server start slot became free in \d+ ms: 127\.0\.0\.1 port \d+/;

test('only as many starts as there are slots run at once; the next one waits for a slot to be freed', async () => {
  const port = ports();
  const one = await takeStartSlot({ port, slots: 2 });
  const two = await takeStartSlot({ port, slots: 2 });
  let third = null;
  const waiting = takeStartSlot({ port, slots: 2 }).then((free) => { third = free; });
  await sleep(400);
  assert.equal(third, null, 'a third start waits while both slots are held');
  await one();
  await waiting;
  assert.equal(typeof third, 'function');
  await two();
  await third();
  const again = [await takeStartSlot({ port, slots: 2, waitMs: 1000 }), await takeStartSlot({ port, slots: 2, waitMs: 1000 })];
  for (const free of again) await free();
});

test('a slot held by another running process is not taken; the wait ends with a message that names the ports', async () => {
  const port = ports();
  const other = await holder(port);
  try {
    await assert.rejects(takeStartSlot({ port, slots: 1, waitMs: 700 }), (err) => {
      assert.match(err.message, TAKEN);
      assert.match(err.message, new RegExp(`port ${port} stayed taken`));
      assert.match(err.message, /GEK_TEST_START_PORT/);
      return true;
    });
    assert.equal(other.child.exitCode, null, 'the owner was left running');
  } finally { await other.end(); }
});

test('a paused owner keeps its slot for as long as it is there, and has it still when it goes on', async () => {
  const port = ports();
  const other = await holder(port);
  try {
    other.child.kill('SIGSTOP');
    await assert.rejects(takeStartSlot({ port, slots: 1, waitMs: 1500 }), TAKEN);
    other.child.kill('SIGCONT');
    await assert.rejects(takeStartSlot({ port, slots: 1, waitMs: 500 }), TAKEN);
    assert.equal(other.child.exitCode, null);
  } finally { await other.end(); }
});

test('the slot of an owner that ended abruptly is free at once, with nothing to clean up', async () => {
  const port = ports();
  const other = await holder(port);
  other.child.kill('SIGKILL');
  await other.exited;
  const began = Date.now();
  const free = await takeStartSlot({ port, slots: 1, waitMs: 3000 });
  assert.ok(Date.now() - began < 1000, `had the slot after ${Date.now() - began} ms`);
  await free();
});

test('twelve processes and two slots: never more than two own a slot at once, and every one gets its turn', async () => {
  const port = ports();
  const dir = mkdtempSync(path.join(tmpdir(), 'gek-slots-test-'));
  const journal = path.join(dir, 'journal');
  try {
    const all = Array.from({ length: 12 }, () => holder(port, { slots: 2, keep: 120, journal }).then((h) => h.exited));
    assert.deepEqual(await Promise.all(all), Array(12).fill(0), 'every process had a slot and ended well');
    // "+" is written after a slot is had and "-" before it is freed, so the count never runs low.
    const marks = readFileSync(journal, 'utf8').trim().split('\n');
    assert.equal(marks.length, 24);
    let owners = 0;
    let most = 0;
    for (const mark of marks) { owners += mark === '+' ? 1 : -1; most = Math.max(most, owners); }
    assert.equal(most, 2);
    assert.equal(owners, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a start that throws frees its slot, and the error is the start\'s own', async () => {
  const port = ports();
  // withStartSlot uses the ports every real start uses; here it is tried on the same code with a slot of this test.
  const guarded = async (start) => { const free = await takeStartSlot({ port, slots: 1, waitMs: 2000 }); try { return await start(); } finally { await free(); } };
  await assert.rejects(guarded(async () => { throw new Error('this start failed'); }), /this start failed/);
  const free = await takeStartSlot({ port, slots: 1, waitMs: 1000 });
  await free();
  // And the real one, on the real ports: the slot is free again after the throw.
  await assert.rejects(withStartSlot(async () => { throw new Error('this start failed too'); }), /this start failed too/);
  assert.equal(await withStartSlot(async () => 'started'), 'started');
});

test('with every port of the range taken by another program, a short wait ends with the message, and that program is not disturbed', async () => {
  const port = ports();
  let spoken = 0;
  const others = [];
  for (const p of [port, port + 1]) {
    const other = net.createServer(() => { spoken += 1; });
    await new Promise((resolve, reject) => { other.once('error', reject); other.listen({ port: p, host: '127.0.0.1' }, resolve); });
    others.push(other);
  }
  try {
    const began = Date.now();
    await assert.rejects(takeStartSlot({ port, slots: 2, waitMs: 500 }), new RegExp(`port ${port} to ${port + 1} stayed taken`));
    assert.ok(Date.now() - began < 2000, `gave up after ${Date.now() - began} ms`);
    assert.equal(spoken, 0, 'nothing was sent to the ports that were taken');
    assert.deepEqual(others.map((o) => o.listening), [true, true]);
  } finally { for (const other of others) await new Promise((resolve) => { other.close(resolve); }); }
});

test('a port that cannot be listened on for another reason fails at once, with that reason', async () => {
  const began = Date.now();
  await assert.rejects(takeStartSlot({ port: 70000, slots: 1, waitMs: 60000 }), (err) => err.code === 'ERR_SOCKET_BAD_PORT');
  assert.ok(Date.now() - began < 1000);
});

// Exercise runServer itself on one private port. A leaked slot makes the very next call
// in this same worker fail. The fixture reports readiness without opening a real database.
async function launchFixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'gek-start-retry-'));
  const port = ports();
  const scratch = path.join(root, 'scratch');
  const given = path.join(root, 'caller');
  const sentinel = path.join(given, 'keep');
  const args = ['--data', given];
  const vars = {
    TMPDIR: scratch, TMP: scratch, TEMP: scratch, GEK_TEST_START_LOG: '',
    GEK_TEST_START_PORT: String(port), GEK_TEST_START_SLOTS: '1', GEK_TEST_START_WAIT_MS: '500',
  };
  const saved = Object.keys(vars).map((key) => [key, process.env[key]]);
  t.after(() => {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(root, { recursive: true, force: true });
  });
  mkdirSync(given);
  writeFileSync(sentinel, 'untouched');
  mkdirSync(path.join(root, 'tools'));
  writeFileSync(path.join(root, 'tools', 'dev-server.mjs'), [
    'if (process.argv.includes("--fail")) process.exit(17);',
    'if (!process.argv.includes("--hold")) process.stdout.write("GEK_READY " + JSON.stringify({ dataDir: process.argv[3] }) + "\\n");',
    'setInterval(() => {}, 1000);',
  ].join('\n'));
  Object.assign(process.env, vars);
  // The helper reads its slot settings at import time.
  const { runServer } = await import('../helpers/server.mjs?retry=' + port);
  const start = (options) => runServer({ root, args, ...options });
  const clean = () => {
    assert.deepEqual(readdirSync(scratch), [], 'no helper directory left');
    assert.equal(readFileSync(sentinel, 'utf8'), 'untouched');
  };
  const retry = async () => {
    clean();
    const server = await start();
    try { assert.equal(server.dataDir, given); } finally { await server.stop(); }
    clean();
  };
  return { root, args, scratch, start, retry, port };
}

test('runServer frees the slot after a missing temporary directory, including wait:false', async (t) => {
  const { scratch, start, retry } = await launchFixture(t);
  for (const wait of [true, false]) {
    await assert.rejects(start({ wait }), { code: 'ENOENT', syscall: 'mkdtemp' });
    mkdirSync(scratch);
    await retry();
    rmdirSync(scratch);
  }
});

test('runServer cleans up a synchronous spawn exception without removing caller data', async (t) => {
  const { args, scratch, start, retry } = await launchFixture(t);
  mkdirSync(scratch);
  for (const wait of [true, false]) {
    await assert.rejects(start({ wait, args: [...args, 'bad\0argument'] }), { code: 'ERR_INVALID_ARG_VALUE' });
    await retry();
  }
});

test('runServer rejects a missing working directory even with wait:false, then retries', async (t) => {
  const { root, scratch, start, retry } = await launchFixture(t);
  mkdirSync(scratch);
  for (const wait of [true, false]) {
    await assert.rejects(start({ wait, root: path.join(root, 'missing') }), { code: 'ENOENT' });
    await retry();
  }
});

test('runServer handles an exit before readiness with and without a waiting caller', async (t) => {
  const { args, scratch, start, retry } = await launchFixture(t);
  mkdirSync(scratch);
  const fail = { args: [...args, '--fail'] };
  await assert.rejects(start(fail), /server exited with code 17/);
  await retry();
  const server = await start({ ...fail, wait: false });
  try { assert.equal(await server.exited, 17); } finally { await server.stop(); }
  await retry();
});

test('wait:false returns a handle but keeps the slot until startup ends', async (t) => {
  const { port, args, scratch, start, retry } = await launchFixture(t);
  mkdirSync(scratch);
  const server = await start({ wait: false, args: [...args, '--hold'] });
  try {
    await assert.rejects(takeStartSlot({ port, slots: 1, waitMs: 150 }), TAKEN);
  } finally { await Promise.all([server.stop(), server.stop()]); }
  await retry();
});
