// Same disposable profile and CDP helpers as tests/helpers/chrome.mjs, with 45s cold startup headroom.
import {CHROME,Cdp,Page} from '../../../tests/helpers/chrome.mjs';
import {sleep} from '../../../tests/helpers/server.mjs';
import {mkdtempSync,existsSync,readFileSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import path from 'node:path';
const HEADED=false;
export async function launchChrome({ args = [] } = {}) {
  const profile = mkdtempSync(path.join('/private/tmp', 'gek-chrome-gk-codex-'));
  const chrome = spawn(CHROME, [
    ...(HEADED ? [] : ['--headless=new']), '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1100,900', ...args, 'about:blank',
  ], { stdio: ['ignore','ignore','ignore'] });
  const close = async () => {
    chrome.kill('SIGKILL');
    await sleep(200);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 900 && !existsSync(portFile); i += 1) await sleep(50);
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
