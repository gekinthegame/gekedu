// Drives real Google Chrome over its DevTools protocol, with no added dependencies. Shared by the
// browser checks. Chrome's built-in virtual authenticator stands in for a fingerprint reader.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sleep } from './server.mjs';

export const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const shotsAt = process.argv.indexOf('--shots');
const SHOTS = shotsAt === -1 ? null : path.resolve(process.argv[shotsAt + 1]);
const HEADED = process.argv.includes('--headed');

/** Exit with the "pending" code when Chrome is not installed: the check did not run. */
export function requireChrome() {
  if (existsSync(CHROME)) return;
  console.error(`PENDING: Chrome was not found at ${CHROME}. Set CHROME_PATH. The browser check did not run.`);
  process.exit(3);
}

export class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, method } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`)); else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners) fn(msg);
      }
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId; this.nextId += 1;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
}

export class Page {
  constructor(cdp, sessionId, name) {
    this.cdp = cdp; this.sessionId = sessionId; this.name = name; this.problems = [];
    cdp.listeners.push((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') this.problems.push(`exception: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
      // Refused requests (401/403/429) are expected and logged by the browser as network errors.
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && msg.params.entry.source !== 'network') {
        this.problems.push(`${msg.params.entry.source}: ${msg.params.entry.text}`);
      }
    });
  }

  send(method, params) { return this.cdp.send(method, params, this.sessionId); }

  async init() {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.send('Network.enable');
    await this.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await this.send('Page.addScriptToEvaluateOnNewDocument', { source: PASSKEY_WHEN_FOCUSED });
    await this.send('WebAuthn.enable');
    await this.newAuthenticator();
  }

  async newAuthenticator() {
    if (this.authenticatorId) await this.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId: this.authenticatorId });
    const { authenticatorId } = await this.send('WebAuthn.addVirtualAuthenticator', {
      options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
    });
    this.authenticatorId = authenticatorId;
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(`${this.name}: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`);
    return result.result.value;
  }

  async waitFor(selector, { timeout = 8000, gone = false } = {}) {
    const started = Date.now();
    for (;;) {
      const present = await this.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      if (present !== gone) return;
      if (Date.now() - started > timeout) {
        const body = await this.eval('document.body.innerText.slice(0, 400)');
        throw new Error(`${this.name}: timed out waiting for ${selector}${gone ? ' to go away' : ''}. Page shows: ${body}`);
      }
      await sleep(40);
    }
  }

  async waitForText(selector, pattern, timeout = 8000) {
    const started = Date.now();
    for (;;) {
      const text = await this.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`);
      if (pattern.test(text)) return text;
      if (Date.now() - started > timeout) throw new Error(`${this.name}: ${selector} never matched ${pattern}; it shows "${text}"`);
      await sleep(40);
    }
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await sleep(60);
    await this.waitFor('#app > *:not(p:only-child), #app h1');
  }

  /** A real page reload: every script starts again from nothing. */
  async reload() {
    await this.eval("document.getElementById('app').replaceChildren()");
    await this.send('Page.reload');
    await sleep(120);
    await this.waitFor('#app > *:not(p:only-child), #app h1');
  }

  async hash(hash) { await this.eval(`location.hash = ${JSON.stringify(hash)}`); await sleep(80); }
  async click(selector) {
    await this.waitFor(selector);
    // The window this page is in is made the front one first: Chrome asks that of a passkey request (see PASSKEY_WHEN_FOCUSED).
    await this.send('Page.bringToFront');
    await this.eval(`document.querySelector(${JSON.stringify(selector)}).click()`);
  }
  async type(selector, value) {
    await this.waitFor(selector);
    await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  }
  text(selector) { return this.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? null`); }
  async tapPictures(ids) { for (const id of ids) await this.click(`.pictures button[data-id="${id}"]`); }
  fetchStatus(apiOrigin, method, pathName, body) {
    return this.eval(`fetch(${JSON.stringify(apiOrigin + pathName)}, { method: ${JSON.stringify(method)}, credentials: 'include', headers: ${body ? "{ 'content-type': 'application/json' }" : '{}'}, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(async (r) => ({ status: r.status, body: await r.text() }))`);
  }
  async shot(name) {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(data, 'base64'));
  }
}

/**
 * On a busy computer Chrome can refuse a passkey request made on a page it opened a moment ago,
 * with "NotAllowedError: ... the page does not have focus", although the page says it has focus and
 * focus emulation is on: the browser's own record of the focus arrives late. Seen on 2026-12-15 at
 * a load of 30 and more, in about one sign-up in three; never the application's doing. A person at a
 * real window does not meet it. Two things together ended it in 18 sign-ups of 18 under that load:
 * every click first brings its page's window to the front, and that one refusal, and no other, is
 * asked again for up to three seconds. Asking again alone did not help, and bringing to the front
 * alone helped only in part. A passkey request refused for any other reason fails as before.
 */
const PASSKEY_WHEN_FOCUSED = `(() => {
  const held = navigator.credentials;
  if (!held || held.__askedAgain) return;
  const again = (real) => async (options) => {
    for (let tries = 0; ; tries += 1) {
      try { return await real(options); } catch (err) {
        if (tries >= 30 || err.name !== 'NotAllowedError' || !/does not have focus/.test(err.message)) throw err;
        await new Promise((go) => setTimeout(go, 100));
      }
    }
  };
  held.create = again(held.create.bind(held));
  held.get = again(held.get.bind(held));
  held.__askedAgain = true;
})()`;

/** Start Chrome with a throwaway profile. Returns { cdp, version, openPage, close }. */
export async function launchChrome() {
  const profile = mkdtempSync(path.join(tmpdir(), 'gek-chrome-'));
  const chrome = spawn(CHROME, [
    ...(HEADED ? [] : ['--headless=new']), '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1100,900', 'about:blank',
  ], { stdio: 'ignore' });
  const close = async () => {
    chrome.kill('SIGKILL');
    await sleep(200);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 200 && !existsSync(portFile); i += 1) await sleep(50);
    const [port, wsPath] = readFileSync(portFile, 'utf8').trim().split('\n');
    const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const cdp = new Cdp(ws);
    const version = await cdp.send('Browser.getVersion');
    const openPage = async (name, browserContextId) => {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const page = new Page(cdp, sessionId, name);
      page.targetId = targetId;
      await page.init();
      return page;
    };
    return { cdp, version, openPage, close: async () => { ws.close(); await close(); } };
  } catch (err) {
    await close();
    throw err;
  }
}

/** Collects named steps and prints each as it passes or fails. */
export function stepRunner() {
  const steps = [];
  const step = async (name, fn) => {
    try { await fn(); steps.push(name); console.log(`  ok   ${name}`); } catch (err) { console.log(`  FAIL ${name}\n       ${err.message}`); throw err; }
  };
  return { steps, step };
}
