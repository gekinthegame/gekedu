#!/usr/bin/env node
// A bounded probe of one fault met in the browser tests, not a test of the application. Family
// sign-up in a browser test sometimes fails with the page saying "The passkey request was cancelled
// or timed out". This probe signs families up in real Chrome, as the tests do, and prints what the
// browser itself said each time. On 2026-12-15 every failure it caught was "NotAllowedError: The
// operation is not allowed at this time because the page does not have focus", from a page that
// reported document.hasFocus() true and visible, with focus emulation on. It happened with the
// computer busy and also not, and is not explained: neither asking again for several seconds nor
// Page.bringToFront ended it reliably, so the test helper is left as it was. The probe can make the
// computer busy with a fixed number of workers of its own; they stop themselves after a fixed time
// and are also stopped when the probe ends, however it ends. It changes nothing in the repository.
//
//   node tests/passkey-focus-probe.mjs [--workers 0] [--rounds 4]
//   (each round is one Chrome, one server and three sign-ups; the whole run is limited to five minutes,
//   or to less with --limit-ms, which is there so that the limit's own way out can be tried)
import { spawn } from 'node:child_process';
import os from 'node:os';
import { requireChrome, launchChrome } from './helpers/chrome.mjs';
import { runServer, sleep } from './helpers/server.mjs';
import { operatorOpensSignup } from './helpers/lesson-page.mjs';

const option = (name, otherwise) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? otherwise : Number(process.argv[at + 1]); };
const WORKERS = option('workers', 0);
const ROUNDS = option('rounds', 4);
const SIGNUPS = 3; // the server lets one address begin only a few families a day
const LIMIT_MS = Math.min(option('limit-ms', 5 * 60 * 1000), 5 * 60 * 1000); // a shorter limit can be asked for, never a longer one
/** A worker: it keeps one processor busy for the number of milliseconds it is given, then ends. */
const BUSY = 'const end = Date.now() + Number(process.argv[1]); while (Date.now() < end) {}';
const say = (line) => process.stdout.write(`${line}\n`);
requireChrome();

// Records what navigator.credentials.create did.
const RECORD = `(() => { window.__passkey = []; const held = navigator.credentials; const real = held.create.bind(held);
  held.create = async (options) => { const began = performance.now();
    try { const made = await real(options); window.__passkey.push({ ok: true, ms: Math.round(performance.now() - began) }); return made; }
    catch (err) { window.__passkey.push({ ok: false, error: err.name + ': ' + err.message, ms: Math.round(performance.now() - began), hasFocus: document.hasFocus(), visibility: document.visibilityState }); throw err; } };
  return true; })()`;

const workers = [];
const stopWorkers = () => { for (const worker of workers.splice(0)) worker.kill('SIGKILL'); };
// Whatever this probe has open now (a Chrome, a server), each as the function that closes it.
const open = new Set();
/**
 * Open something and remember how to close it. The returned function closes it once: every call
 * gets the same promise, and the thing stays remembered until that closing has finished, so a stop
 * that arrives while it is being closed waits for the closing and does not exit over it.
 */
function opened(close) {
  let closing = null;
  const once = () => {
    closing ??= Promise.resolve().then(close).finally(() => open.delete(once));
    return closing;
  };
  open.add(once);
  return once;
}
let ending = null;
/** End the probe: stop the workers, close everything still open, and only then exit. Used for every way out. */
function finish(code) {
  ending ??= (async () => {
    stopWorkers();
    // Again until nothing is left: work that was under way may have opened one more thing after the first look.
    while (open.size > 0) await Promise.allSettled([...open].map((close) => close()));
    process.exit(code);
  })();
  return ending;
}
// A last resort if the process is ended some other way: workers are killed at once (closing a browser cannot be done here).
process.on('exit', stopWorkers);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { say(`Stopped by ${signal}; closing what is open.`); finish(1); });
setTimeout(() => { say('The time limit was reached; closing what is open.'); finish(2); }, LIMIT_MS).unref();
const stopping = () => ending !== null;

async function signUps() {
  const results = [];
  for (let round = 0; round < ROUNDS && !stopping(); round += 1) {
    // Each is remembered from the moment it is asked for, before it is ready, so that a stop while
    // one is starting, or a server that does not start, still closes whatever came to exist.
    const launching = launchChrome();
    const closeBrowser = opened(async () => { const made = await launching.catch(() => null); if (made) await made.close(); });
    let closeServer = async () => {};
    try {
      const browser = await launching;
      if (stopping()) break; // nothing more is started once a stop has begun
      const starting = runServer({ env: { GEK_TEST_SEED_PACKS: '0' } });
      closeServer = opened(async () => { const made = await starting.catch(() => null); if (made) await made.stop(); });
      const server = await starting;
      if (stopping()) break;
      const operator = await browser.openPage('operator');
      await operatorOpensSignup(operator, server);
      for (let n = 0; n < SIGNUPS && !stopping(); n += 1) {
        const context = (await browser.cdp.send('Target.createBrowserContext')).browserContextId;
        const page = await browser.openPage(`family-${round}-${n}`, context);
        await page.goto(`${server.siteOrigin}/#/signup`);
        await page.waitFor('#signup-submit');
        await page.eval(RECORD);
        await page.click('#signup-submit');
        let shown = null;
        for (let i = 0; i < 180 && !shown; i += 1) { await sleep(50); shown = await page.eval("document.querySelector('#recovery-code') ? 'signed up' : (document.querySelector('.error')?.textContent || null)"); }
        results.push({ shown: shown ?? 'nothing in 9 seconds', calls: await page.eval('window.__passkey') });
      }
    } finally {
      await closeServer();
      await closeBrowser();
    }
  }
  return results;
}

let code = 0;
try {
  say(`Processors: ${os.cpus().length}. Load before: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);
  // Each worker spins for the time limit at most and then ends by itself.
  for (let i = 0; i < WORKERS; i += 1) workers.push(spawn(process.execPath, ['-e', BUSY, String(LIMIT_MS)], { stdio: 'ignore' }));
  if (WORKERS > 0) await sleep(8000);
  say(`Workers: ${WORKERS}. Load with them: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);
  const results = await signUps();
  const good = results.filter((r) => r.shown === 'signed up').length;
  for (const [i, r] of results.entries()) say(`  ${i + 1}. ${r.shown}  ${JSON.stringify(r.calls)}`);
  say(`\n${good} of ${results.length} sign-ups succeeded. Load at the end: ${os.loadavg().map((n) => n.toFixed(1)).join(' ')}`);
  if (good !== results.length) code = 1;
} catch (err) {
  // A stop closes the browser under the work in hand, which then fails; that is the stop, not a finding.
  if (!stopping()) { say(`The probe itself failed: ${err?.stack ?? err}`); code = 3; }
}
await finish(code);
