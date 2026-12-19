#!/usr/bin/env node
// Browser check of the home Wi-Fi link's two screens (docs/HOME_WIFI.md), in real Chrome: the
// signed-in parent on the computer gets a code, and a second, separate browser adds itself over the
// link by typing it. The link listens on 127.0.0.1 with a certificate made for this run; no real
// network, name or device is used.
//
//   node tests/browser/home-link.e2e.mjs [--headed]
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, openSignup, signUp } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { makeCertificate, wifiEnv, chromeForWifi } from '../helpers/wifi.mjs';

requireChrome();
const { steps, step } = stepRunner();
const cleanup = [];
let failed = false;
const dir = mkdtempSync(path.join(tmpdir(), 'gek-wifi-e2e-'));
cleanup.push(() => rmSync(dir, { recursive: true, force: true }));

try {
  const files = makeCertificate(dir);
  const browser = await launchChrome({ args: chromeForWifi(files) });
  cleanup.push(() => browser.close());
  console.log(`Browser: ${browser.version.product}\n`);
  const server = await runServer({ env: wifiEnv(files) });
  cleanup.push(() => server.stop());
  const link = server.wifiOrigin;
  await openSignup(new Browser(server));
  const parent = new Browser(server);
  await signUp(parent, new SoftAuthenticator());

  const mac = await browser.openPage('family computer');
  await mac.send('Network.setCookie', { name: 'gek_s', value: parent.cookies.get('gek_s'), url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
  // The phone is another browser altogether: it shares no cookie and no passkey with the computer.
  const { browserContextId } = await browser.cdp.send('Target.createBrowserContext');
  const phone = await browser.openPage('phone', browserContextId);
  const second = await browser.openPage('phone, second tab', browserContextId);
  const codes = [];
  // Everything any page writes to its console in this run.
  const consoleLines = [];
  browser.cdp.listeners.push((msg) => { if (msg.method === 'Runtime.consoleAPICalled') consoleLines.push(JSON.stringify(msg.params.args)); });
  const askCode = async () => {
    await mac.click('#home-link-ask');
    await mac.waitFor('#home-link-code');
    codes.push(await mac.text('#home-link-code'));
    return codes.at(-1);
  };
  const enter = async (code) => { await phone.type('#home-link-input', code); await phone.click('#home-link-submit'); };

  await step('the parent on the computer has a button that shows a code and the link\'s address', async () => {
    await mac.goto(`${server.siteOrigin}/#/parent`);
    await mac.waitFor('#home-link-card');
    assert.equal(await mac.text('#home-link-code'), null, 'no code before it is asked for');
    const code = await askCode();
    assert.match(code, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    assert.equal(await mac.text('#home-link-address'), link);
    assert.match(await mac.text('#home-link-until'), /works once, until \d/);
    await mac.click('#home-link-hide');
    await mac.waitFor('#home-link-code', { gone: true });
    assert.notEqual(await askCode(), code, 'asking again gives another code');
  });

  await step('over the link the sign-in page asks for the code and offers no recovery, joining or operator', async () => {
    await phone.goto(`${link}/#/parent`);
    await phone.waitFor('#home-link-form');
    assert.equal(await phone.eval("Boolean(document.querySelector('#recovery-input, #to-signup, #home-link-card'))"), false);
    await phone.hash('#/operator');
    await phone.waitFor('#home-link-closed');
    assert.equal(await phone.eval("Boolean(document.querySelector('#operator-setup, input, button'))"), false);
    await phone.hash('#/signup');
    await phone.waitFor('#signup-closed');
    await phone.hash('#/parent');
    await phone.waitFor('#home-link-form');
    // The computer's own sign-in page is as it was.
    const other = await browser.openPage('another tab', (await browser.cdp.send('Target.createBrowserContext')).browserContextId);
    await other.goto(`${server.siteOrigin}/#/parent`);
    await other.waitFor('#recovery-input');
    assert.equal(await other.eval("Boolean(document.querySelector('#home-link-form'))"), false);
  });

  await step('a wrong code and the replaced code are refused in plain words, and nothing is made', async () => {
    for (const wrong of ['AAAAA-AAAAA', codes[0]]) {
      await enter(wrong);
      await phone.waitForText('#parent-error', /That code is not right, or it has ended/);
      await phone.goto(`${link}/#/parent`);
      await phone.waitFor('#home-link-form');
    }
    const { credentials } = await phone.send('WebAuthn.getCredentials', { authenticatorId: phone.authenticatorId });
    assert.equal(credentials.length, 0);
  });

  await step('the right code gives the phone its own passkey and the parent\'s page; the computer stays signed in', async () => {
    // A second tab on the phone, to see what it is told while the first one is added.
    await second.goto(`${link}/#/parent`);
    await second.waitFor('#home-link-form');
    await second.eval("window.told = 0; window.addEventListener('storage', (e) => { if (e.key === 'gek_signin_v1') window.told += 1; })");
    await phone.send('Page.bringToFront');   // a passkey is only made by the tab in front
    await enter(codes[1].toLowerCase());
    await phone.waitFor('#dashboard-title');
    const { credentials } = await phone.send('WebAuthn.getCredentials', { authenticatorId: phone.authenticatorId });
    assert.deepEqual(credentials.map((c) => c.rpId), ['gek-test.local']);
    assert.equal(await phone.eval("document.querySelectorAll('#passkey-list li').length"), 2);
    assert.equal(await phone.eval("Boolean(document.querySelector('#home-link-card'))"), false, 'no code is asked for over the link');
    const asked = (page) => page.eval("performance.getEntriesByType('resource').some((r) => new URL(r.name).pathname.startsWith('/api/parent/billing'))");
    assert.deepEqual([await asked(phone), await asked(mac)], [false, true], 'paying is asked about on the computer only');
    const offers = (page) => page.eval("['#data-export-card', '#delete-family-card', '.child-delete'].map((s) => Boolean(document.querySelector(s)))");
    assert.deepEqual([await offers(phone), await offers(mac)], [[false, false, false], [true, true, true]], 'downloading and deleting are offered on the computer only');
    await mac.reload();
    await mac.waitFor('#dashboard-title');
    assert.equal(await mac.eval("document.querySelectorAll('#passkey-list li').length"), 2);
    assert.equal(await mac.text('#home-link-code'), null, 'the code is not shown again after a reload');
  });

  await step('another tab on the phone is told of the new sign-in as of any other, and is cleared', async () => {
    await second.waitFor('#signin-changed-title');
    assert.equal(await second.eval('window.told'), 2, 'told before the request and again when it is over');
    assert.equal(await second.eval("Boolean(document.querySelector('#home-link-form'))"), false);
    await second.click('#signin-changed-continue');
    await second.waitFor('#dashboard-title');
    assert.equal(await phone.eval("Boolean(document.querySelector('#signin-changed-title'))"), false, 'the tab that was added is not cleared by its own sign-in');
    // An ordinary sign-out and sign-in tell it in the same way.
    await second.eval('window.told = 0');
    await phone.click('#parent-logout');
    await phone.waitFor('#parent-signin');
    await second.waitFor('#signin-changed-title');
    assert.equal(await second.eval('window.told'), 2);
    await second.eval('window.told = 0');
    await phone.click('#parent-signin');
    await phone.waitFor('#dashboard-title');
    assert.equal(await second.eval('window.told'), 2);
  });

  await step('the phone signs out and in again with its passkey', async () => {
    await phone.click('#parent-logout');
    await phone.waitFor('#parent-signin');
    await phone.click('#parent-signin');
    await phone.waitFor('#dashboard-title');
  });

  await step('a used code does not work again, and a code stops when the parent signs out on the computer', async () => {
    await phone.click('#parent-logout');
    await phone.waitFor('#home-link-form');
    await enter(codes[1]);
    await phone.waitForText('#parent-error', /That code is not right, or it has ended/);
    const waiting = await askCode();
    await mac.click('#parent-logout');
    await mac.waitFor('#parent-signin');
    await phone.goto(`${link}/#/parent`);
    await enter(waiting);
    await phone.waitForText('#parent-error', /That code is not right, or it has ended/);
  });

  await step('no code was put in an address, kept by the browser, or printed', async () => {
    await sleep(100);
    for (const page of [mac, phone, second]) {
      const kept = await page.eval('JSON.stringify([location.href, document.cookie, { ...localStorage }, { ...sessionStorage }, performance.getEntriesByType("resource").map((r) => r.name)])');
      for (const code of codes) assert.equal(kept.toUpperCase().includes(code), false, `${page.name} kept a code`);
      assert.deepEqual(page.problems, [], `${page.name} reported problems`);
    }
    for (const code of codes) assert.equal(`${server.output()}\n${consoleLines.join('\n')}`.toUpperCase().includes(code), false, 'the server or a page printed a code');
  });

  await step('with no home link set up, neither screen is there', async () => {
    const plain = await runServer();
    cleanup.push(() => plain.stop());
    await openSignup(new Browser(plain));
    const family = new Browser(plain);
    await signUp(family, new SoftAuthenticator());
    const tab = await browser.openPage('plain', (await browser.cdp.send('Target.createBrowserContext')).browserContextId);
    await tab.goto(`${plain.siteOrigin}/#/parent`);
    await tab.waitFor('#recovery-input');
    assert.equal(await tab.eval("Boolean(document.querySelector('#home-link-form'))"), false);
    await tab.send('Network.setCookie', { name: 'gek_s', value: family.cookies.get('gek_s'), url: plain.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    await tab.reload();
    await tab.waitFor('#dashboard-title');
    assert.equal(await tab.eval("Boolean(document.querySelector('#home-link-card'))"), false);
  });
} catch (err) {
  failed = true;
  console.error(`\n${err.stack ?? err}`);
} finally {
  for (const undo of cleanup.reverse()) { try { await undo(); } catch { /* the run is over either way */ } }
}
console.log(failed ? '\nFAILED' : `\nAll ${steps.length} steps passed.`);
process.exit(failed ? 1 : 0);
