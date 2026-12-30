// Starts the real development server as a separate process with a fresh, empty data directory.
// Tests talk to it only over HTTP, the same boundary a browser uses.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OPERATOR_CODE = 'test-operator-code-0123456789';

/**
 * How long one server start may take before the test gives up on it, in milliseconds, counted from
 * when the test holds a start slot. GEK_TEST_START_LIMIT_MS sets it; anything but a whole number
 * from 1,000 to 600,000 is refused. The limit catches a start that hangs. It says nothing about
 * whether the suite is sound.
 */
export function startLimitFrom(value) {
  if (value === undefined || value === '') return 120000;
  const n = Number(value);
  if (!/^[0-9]{1,7}$/.test(String(value)) || !Number.isInteger(n) || n < 1000 || n > 600000) {
    throw new Error(`GEK_TEST_START_LIMIT_MS must be a whole number of milliseconds from 1000 to 600000 (got "${value}"). Nothing was started.`);
  }
  return n;
}
export const START_LIMIT_MS = startLimitFrom(process.env.GEK_TEST_START_LIMIT_MS);

// Every test file is its own process, and the test runner starts as many as the computer has cores. A first
// start checks and stores every lesson folder, so many starts at once starve each other past the limit.
// These slots let only a few servers be starting at any moment, across all test processes. A start waits
// for a slot before it begins, and its own time limit runs from then.
//
// A slot is a port on this computer's own address (127.0.0.1), and its owner is the process listening on
// it. Only one process can listen on a port, and the operating system ends the listening when the process
// ends, however it ends. So there is nothing to write, to read back or to clean up, and a slot is never
// taken from a process that is still there, also not from one that is paused. Nothing is ever sent to a
// port that is taken, and whoever listens there is left alone.
const START_SLOTS = Math.max(1, Number(process.env.GEK_TEST_START_SLOTS) || 2);
const SLOT_PORT = Number(process.env.GEK_TEST_START_PORT) || 47611;
// Healthy waits of 70 seconds have been measured with every test file running. Past this something is wrong.
const SLOT_WAIT_MS = Math.max(1, Number(process.env.GEK_TEST_START_WAIT_MS) || 600000);

/** Listen on one slot's port: the listener if this process owns the slot now, null if the port is taken. Any other failure is thrown. */
const listenOn = (port) => new Promise((resolve, reject) => {
  const listener = net.createServer((socket) => socket.destroy());
  listener.unref();   // a slot nobody freed does not keep a finished test file running
  listener.once('error', (err) => (err.code === 'EADDRINUSE' ? resolve(null) : reject(err)));
  listener.listen({ port, host: '127.0.0.1', exclusive: true }, () => resolve(listener));
});

/**
 * Waits for a start slot and gives back the function that frees it. Rejects if none could be had
 * within `waitMs`, naming the ports, and at once if a port cannot be listened on for any other reason.
 */
export async function takeStartSlot({ port = SLOT_PORT, slots = START_SLOTS, waitMs = SLOT_WAIT_MS } = {}) {
  const began = Date.now();
  for (;;) {
    for (let i = 0; i < slots; i += 1) {
      const listener = await listenOn(port + i);
      if (listener) return () => new Promise((resolve) => { listener.close(() => resolve()); });
    }
    if (Date.now() - began > waitMs) {
      const last = port + slots - 1;
      throw new Error(`no test server start slot became free in ${waitMs} ms: 127.0.0.1 port ${port}${slots > 1 ? ` to ${last}` : ''} stayed taken. `
        + 'If no tests are running, another program is listening there; GEK_TEST_START_PORT names other ports.');
    }
    await sleep(80 + Math.random() * 80);
  }
}

/** Runs one server start (any function that returns a promise) while holding a start slot. */
export async function withStartSlot(start) {
  const free = await takeStartSlot();
  try { return await start(); } finally { await free(); }
}

// With GEK_TEST_START_LOG set to a file, every start through runServer adds one line to it: how long it
// waited for a slot (waitedMs); how long the start then took (startMs, the wait not included); how it
// ended (outcome: "ready", "timeout", "exit" for a server that ended before it was ready, or "error");
// whether there was a database in its data folder before it started (hadDatabase); the limit in
// force (limitMs); and, only when the server printed its ready line, the time of each part of its
// start as the server measured it (steps).
function logStart(entry) {
  const file = process.env.GEK_TEST_START_LOG;
  if (!file) return;
  // A diagnostic write must never mask a startup failure or strand a running child.
  try { appendFileSync(file, `${JSON.stringify(entry)}\n`); }
  catch (error) { process.emitWarning(error); }
}

// Only watch a successfully spawned process. A failed spawn reports 'error' and may
// never emit 'exit', so the caller first awaits 'spawn' with events.once.
function watchServer(child, dataDir, limitMs) {
  let output = '';
  const exited = new Promise((resolve) => child.once('exit', resolve));
  let timer;
  let announced = false;
  const ready = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.stdout.on('data', (chunk) => {
      output += chunk;
      if (announced) return;
      const line = output.match(/^GEK_READY (.*)\n/m);
      if (line) {
        announced = true;
        try { resolve(JSON.parse(line[1])); } catch (error) { reject(error); }
      }
    });
    child.stderr.on('data', (chunk) => { output += chunk; });
    exited.then((code) => reject(Object.assign(new Error(`server exited with code ${code}\n${output}`), { startOutcome: 'exit' })));
    timer = setTimeout(() => reject(Object.assign(new Error(`server did not start in time (${limitMs} ms)\n${output}`), { startOutcome: 'timeout' })), limitMs).unref();
  }).finally(() => clearTimeout(timer));

  // A wait:false caller may stop the server while its failed start is being cleaned up.
  let stopping;
  const close = async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    await exited;
    rmSync(dataDir, { recursive: true, force: true });
  };
  const stop = () => (stopping ??= close());
  const setControl = (control) => writeFileSync(path.join(dataDir, 'test-control.json'), JSON.stringify(control));
  return { ready, handle: { child, dataDir, exited, stop, setControl, output: () => output } };
}

export async function runServer({ env = {}, args, root = ROOT, wait = true, limitMs = START_LIMIT_MS } = {}) {
  const asked = Date.now();
  const early = wait ? null : Promise.withResolvers();
  const startup = withStartSlot(async () => {
    const begun = Date.now();
    let dataDir;
    let stop;
    let hadDatabase = false;
    let ok = false;
    let outcome = 'error';
    let steps;
    try {
      dataDir = mkdtempSync(path.join(tmpdir(), 'gek-test-'));
      const given = args?.includes('--data') ? args[args.indexOf('--data') + 1] : null;
      hadDatabase = given ? existsSync(path.join(given, 'gek.sqlite')) : false;
      const options = args ?? ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir];
      const child = spawn(process.execPath, [path.join(root, 'tools', 'dev-server.mjs'), ...options], {
        cwd: root,
        env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, GEK_TEST_CONTROL: path.join(dataDir, 'test-control.json'), ...env },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      await once(child, 'spawn');
      const { handle, ready } = watchServer(child, dataDir, limitMs);
      stop = handle.stop;
      early?.resolve(handle);
      const info = await ready;
      ok = true;
      outcome = 'ready';
      steps = info.steps;
      return { ...handle, ...info };
    } catch (error) {
      outcome = error?.startOutcome ?? 'error';
      // Only the directory created here belongs to the helper. Never remove --data.
      try {
        if (stop) await stop();
        else if (dataDir) rmSync(dataDir, { recursive: true, force: true });
      } catch (cleanupError) { error.cleanupError = cleanupError; }
      throw error;
    } finally {
      logStart({ ok, outcome, waitedMs: begun - asked, startMs: Date.now() - begun, limitMs, hadDatabase, ownArguments: Boolean(args), pid: process.pid, ...(steps ? { steps } : {}) });
    }
  });
  if (wait) return startup;
  // Return as soon as spawn succeeds. Keep the slot through readiness or failure.
  startup.catch(early.reject);
  return early.promise;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
