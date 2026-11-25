// Independent F2 audit: synthetic families, shared cookies, delayed real responses.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { launchChrome } from '../../../tests/helpers/chrome.mjs';
import { runServer, sleep } from '../../../tests/helpers/server.mjs';
import { PICTURES } from '../../../tests/helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../../../tests/helpers/lesson-page.mjs';

const out = new URL('./', import.meta.url);
const HOLDER = `(() => {
  const original = window.fetch.bind(window);
  const state = { waiting: [], held: 0 };
  state.release = () => { const all = state.waiting; state.waiting = []; for (const go of all) go(); return all.length; };
  window.lateReplies = state;
  window.fetch = async (...args) => {
    const reply = await original(...args);
    const hold = sessionStorage.getItem('late-hold');
    if (hold && new RegExp(hold).test(String(args[0]))) { state.held += 1; await new Promise((go) => state.waiting.push(go)); }
    return reply;
  };
})();`;

let server, browser;
try {
  server = await runServer();
  browser = await launchChrome();
  const context = async () => (await browser.cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await browser.openPage('operator', await context());
  await operatorOpensSignup(operator, server);
  const shared = await context();
  const oldTab = await browser.openPage('parent A tab', shared);
  await familySignsUp(oldTab, server, 'AuditAlpha', PICTURES);
  console.log('Created synthetic parent A and child through the real UI.');
  await oldTab.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLDER });
  await oldTab.eval("sessionStorage.setItem('late-hold', '/api/parent/(packs|library)$'); true");
  await oldTab.send('Page.reload');
  for (let i = 0; i < 160; i += 1) {
    if (await oldTab.eval('window.lateReplies?.held === 2')) break;
    await sleep(50);
  }
  assert.equal(await oldTab.eval('window.lateReplies.held'), 2);
  console.log('Held both real lesson-list responses in parent A tab.');

  const nextTab = await browser.openPage('parent B tab', shared);
  await nextTab.goto(`${server.siteOrigin}/#/parent`);
  await nextTab.waitForText('#dash-student-name', /^AuditAlpha$/);
  await nextTab.click('#parent-logout');
  await nextTab.waitFor('#parent-signin');
  await nextTab.goto(`${server.siteOrigin}/#/signup`);
  await nextTab.click('#signup-submit');
  await nextTab.waitFor('#recovery-code');
  await nextTab.click('#recovery-saved');
  await nextTab.click('#recovery-continue');
  await nextTab.waitFor('#no-children');
  await nextTab.type('#child-name', 'AuditBeta');
  await nextTab.click('#add-child');
  await nextTab.waitForText('#dash-student-name', /^AuditBeta$/);
  const current = await oldTab.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me');
  assert.equal(current.status, 200);
  const me = JSON.parse(current.body);
  assert.deepEqual(me.children.map(c => c.displayName), ['AuditBeta']);
  console.log('The shared cookies now authenticate parent B, verified from parent A tab.');
  const before = await oldTab.eval('document.body.innerText');
  assert.equal(before.includes('AuditAlpha'), false, 'A details are not displayed before releasing replies');
  assert.equal(await oldTab.eval('window.lateReplies.release()'), 2);
  await oldTab.waitForText('#dash-student-name', /^AuditAlpha$/);
  const after = await oldTab.eval('document.body.innerText');
  const { data } = await oldTab.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL('cross-parent-stale-dashboard.png', out), Buffer.from(data, 'base64'));
  const currentAfter = await oldTab.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me');
  const namesAfter = JSON.parse(currentAfter.body).children.map(c => c.displayName);
  assert.deepEqual(namesAfter, ['AuditBeta']);
  assert.deepEqual(oldTab.problems, []);
  assert.deepEqual(nextTab.problems, []);
  const result = {
    syntheticOnly: true, browser: browser.version.product,
    scenario: 'Delay A library/packs replies; sign A out and create B in a second tab sharing the same browser context; release A replies.',
    heldReplies: 2, currentAuthenticatedChildren: namesAfter,
    beforeReplyRelease: before, afterReplyRelease: after,
    displayedChild: await oldTab.text('#dash-student-name'),
    previousFamilyRestored: after.includes('AuditAlpha'),
    browserProblems: [...oldTab.problems, ...nextTab.problems],
  };
  writeFileSync(new URL('cross-parent-replies.json', out), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ reproduced: true, currentAuthenticatedChildren: namesAfter, displayedChild: result.displayedChild }));
} finally {
  if (browser) await browser.close();
  if (server) await server.stop();
}
