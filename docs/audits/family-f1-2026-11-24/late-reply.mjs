import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { launchChrome } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/chrome.mjs';
import { httpFamily } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/lesson-family.mjs';
import { PICTURES } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/client.mjs';
import { sleep } from '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/server.mjs';
const out = '/private/tmp/gek-f1-audit-20261123';
const f = await httpFamily({ children: ['AuditAda', 'AuditBen'] });
let chrome;
try {
  chrome = await launchChrome();
  const page = await chrome.openPage('late-reply');
  for (const name of ['gek_d', 'gek_s']) await page.send('Network.setCookie', { name, value: f.student.cookies.get(name), url: f.server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const original = window.fetch.bind(window);
    window.held = 0; window.releaseReply = null;
    const gate = new Promise(r => { window.releaseReply = r; });
    window.fetch = async (...args) => {
      const result = await original(...args);
      if (/\\/api\\/student\\/(me|today)$/.test(String(args[0]))) { window.held++; await gate; }
      return result;
    };
  })();` });
  await page.send('Page.navigate', { url: f.server.siteOrigin });
  for (let i=0; i<100 && await page.eval('window.held')!==2; i++) await sleep(50);
  assert.equal(await page.eval('window.held'), 2);
  const second = await chrome.openPage('switch-child');
  await second.goto(f.server.siteOrigin);
  await second.waitForText('#student-hello', /AuditAda/);
  await second.click('#student-logout');
  await second.waitFor('#who-title');
  await second.click(`.child-choice[data-child="${f.children[1]}"]`);
  await second.tapPictures(PICTURES);
  await second.waitForText('#student-hello', /AuditBen/);
  await page.waitFor('#someone-else-title');
  const before = await page.text('#someone-else-title');
  await page.eval('window.releaseReply(); true');
  await sleep(300);
  const result = { browser: chrome.version.product, before, after: await page.text('#student-hello'), blockedAfter: await page.text('#someone-else-title'), storedIdentity: await page.eval("JSON.parse(localStorage.getItem('gek_identity_v1'))"), serverIdentity: await second.fetchStatus(f.server.apiOrigin, 'GET', '/api/student/me') };
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${out}/late-reply.png`, Buffer.from(shot.data, 'base64'));
  writeFileSync(`${out}/late-reply.json`, JSON.stringify(result, null, 2)+'\n');
  console.log(JSON.stringify(result,null,2));
  assert.match(result.after, /AuditAda/, 'reproduces stale child view after the other child signs in');
  assert.equal(result.blockedAfter, null);
} finally { if (chrome) await chrome.close(); await f.stop(); }
