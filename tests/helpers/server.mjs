// Starts the real development server as a separate process with a fresh, empty data directory.
// Tests talk to it only over HTTP, the same boundary a browser uses.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OPERATOR_CODE = 'test-operator-code-0123456789';

export function runServer({ env = {}, args, root = ROOT, wait = true } = {}) {
  const dataDir = mkdtempSync(path.join(tmpdir(), 'gek-test-'));
  const child = spawn(process.execPath, [path.join(root, 'tools', 'dev-server.mjs'), ...(args ?? ['--site-port', '0', '--api-port', '0', '--game-port', '0', '--data', dataDir])], {
    cwd: root,
    // The control file lets a test move the server's clock or force one database failure.
    env: { PATH: process.env.PATH, OPERATOR_SETUP_CODE: OPERATOR_CODE, GEK_TEST_CONTROL: path.join(dataDir, 'test-control.json'), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  const exited = new Promise((resolve) => child.on('exit', (code) => resolve(code)));
  const ready = new Promise((resolve, reject) => {
    const onData = (chunk) => {
      output += chunk;
      const line = output.split('\n').find((l) => l.startsWith('GEK_READY '));
      if (line) resolve(JSON.parse(line.slice('GEK_READY '.length)));
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', (chunk) => { output += chunk; });
    exited.then((code) => reject(new Error(`server exited with code ${code}\n${output}`)));
    setTimeout(() => reject(new Error(`server did not start in time\n${output}`)), 10000).unref();
  });
  const stop = async () => {
    if (child.exitCode === null) child.kill('SIGTERM');
    await exited;
    rmSync(dataDir, { recursive: true, force: true });
  };
  const setControl = (control) => writeFileSync(path.join(dataDir, 'test-control.json'), JSON.stringify(control));
  const handle = { child, dataDir, exited, stop, setControl, output: () => output };
  if (!wait) return handle;
  return ready.then((info) => ({ ...handle, ...info })).catch(async (err) => { await stop(); throw err; });
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
