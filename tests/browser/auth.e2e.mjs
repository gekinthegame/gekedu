#!/usr/bin/env node
// Browser check (C11): real Chrome drives the real pages against the real server, with Chrome's
// built-in virtual passkey authenticator standing in for a fingerprint reader.
//
//   node tests/browser/auth.e2e.mjs [--shots <folder>] [--headed]
//
// This is automated browser evidence. It is not a check on a person's actual device or passkey.
import assert from 'node:assert/strict';
import { runServer, OPERATOR_CODE, sleep } from '../helpers/server.mjs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { Browser, bystanderFamily } from '../helpers/client.mjs';

const PICTURES = ['sun', 'cat', 'rocket', 'apple'];
const WRONG = ['sun', 'cat', 'rocket', 'dog'];
const STUDENT = 'Max'; // a name that collides with ordinary code (max-width, Math.max): audit finding F5

requireChrome();
const { steps, step } = stepRunner();
const server = await runServer();
let browser;
let failed = false;
try {
  browser = await launchChrome();
  const { cdp, version, openPage } = browser;
  console.log(`Browser: ${version.product}\nSite: ${server.siteOrigin}  API: ${server.apiOrigin}\n`);
  const laptop = await openPage('laptop');
  const cookies = async () => (await laptop.send('Network.getCookies', { urls: [server.apiOrigin, server.siteOrigin] })).cookies;
  let recoveryCode;

  await step('a new computer shows the student "not set up yet", not a sign-in', async () => {
    await laptop.goto(`${server.siteOrigin}/#/`);
    await laptop.waitFor('#device-not-approved');
    await laptop.shot('01-student-not-ready');
  });

  await step('before the operator exists, nobody can create a family account', async () => {
    await laptop.hash('#/signup');
    await laptop.waitFor('#signup-closed');
    assert.equal(await laptop.text('#signup-submit'), null);
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/signup/begin', {})).status, 403);
  });

  // The operator works on a page of its own, with its own passkey, as a different person would.
  const desk = await openPage('operator-desk');
  await step('operator setup refuses a wrong code, then accepts the one-time code and shows a recovery code once', async () => {
    await desk.goto(`${server.siteOrigin}/#/operator`);
    await desk.type('#operator-code', 'not-the-code');
    await desk.click('#operator-setup');
    await desk.waitForText('#operator-error', /setup code is not right/);
    assert.equal(await desk.text('#recovery-code'), null);
    await desk.type('#operator-code', OPERATOR_CODE);
    await desk.click('#operator-setup');
    await desk.waitFor('#recovery-code');
    assert.match(await desk.text('#recovery-code'), /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
    await desk.click('#recovery-saved');
    await desk.click('#recovery-continue');
    await desk.waitFor('#operator-title');
    assert.equal(await desk.text('#family-count'), '0');
    await desk.shot('02a-operator');
  });

  await step('sign-up is off until the operator turns it on; the operator sees a count and nothing else', async () => {
    await desk.waitForText('#signup-state', /Sign-up is OFF/);
    await laptop.send('Page.bringToFront');
    await laptop.eval('location.reload()');
    await laptop.waitFor('#signup-closed');
    await desk.send('Page.bringToFront');
    await desk.click('#signup-on');
    await desk.waitForText('#signup-state', /Sign-up is ON/);
    // Another family signs up first, over HTTP, and is there for the rest of this check (X12).
    await bystanderFamily(new Browser(server));
    // The operator's sign-in is its own cookie and opens nothing of any family's.
    for (const path of ['/api/parent/me', '/api/parent/audit', '/api/parent/learning', '/api/parent/packs', '/api/student/me', '/api/student/today']) {
      assert.equal((await desk.fetchStatus(server.apiOrigin, 'GET', path)).status, 401, path);
    }
  });

  await step('a parent creates a family account with a passkey and sees a recovery code once', async () => {
    await laptop.send('Page.bringToFront');
    await laptop.eval('location.reload()');
    await laptop.waitFor('#signup-submit');
    await laptop.click('#signup-submit');
    await laptop.waitFor('#recovery-code');
    recoveryCode = await laptop.text('#recovery-code');
    assert.match(recoveryCode, /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
    assert.equal(await laptop.eval('document.querySelector("#recovery-continue").disabled'), true, 'must confirm the code was saved first');
    await laptop.shot('02-recovery-code');
    await laptop.click('#recovery-saved');
    await laptop.click('#recovery-continue');
    await laptop.waitFor('#dashboard-title');
    assert.equal((await laptop.eval('document.body.innerText')).includes(recoveryCode), false, 'the code is not shown again');
    // A new family starts with no children, no computers, and no lessons of anyone else's.
    await laptop.waitFor('#no-children');
    await laptop.type('#child-name', STUDENT);
    await laptop.click('#add-child');
    await laptop.waitForText('#dash-student-name', new RegExp(`^${STUDENT}$`));
    // The operator's page now counts two families (this one and the bystander), and still shows nothing about either.
    await desk.send('Page.bringToFront');
    await desk.eval('location.reload()');
    await desk.waitForText('#family-count', /^2$/);
    const operatorSees = await desk.eval('document.body.innerText');
    assert.equal(operatorSees.includes(STUDENT) || operatorSees.includes('Bystander'), false);
    await laptop.send('Page.bringToFront');
  });

  await step('the parent approves this computer and chooses the pictures', async () => {
    await laptop.waitForText('#device-status', /not approved/);
    await laptop.waitForText('#pictures-status', /not chosen/);
    await laptop.click('#approve-device');
    await laptop.waitForText('#device-status', /is approved as/);
    await laptop.click('#set-pictures');
    await laptop.waitFor('#picture-picker');
    assert.equal(await laptop.eval('document.querySelector("#save-pictures").disabled'), true);
    await laptop.tapPictures(PICTURES);
    await laptop.click('#save-pictures');
    await laptop.waitForText('#pictures-status', /are set/);
    await laptop.shot('03-parent-dashboard');
  });

  await step('sign-in cookies are HttpOnly and SameSite=Lax; the page stores nothing private', async () => {
    const all = await cookies();
    const byName = Object.fromEntries(all.map((c) => [c.name, c]));
    for (const name of ['gek_s', 'gek_d']) {
      assert.ok(byName[name], `${name} cookie exists`);
      assert.equal(byName[name].httpOnly, true, `${name} is HttpOnly`);
      assert.equal(byName[name].sameSite, 'Lax', `${name} is SameSite=Lax`);
    }
    assert.equal(await laptop.eval('document.cookie'), '', 'page script cannot read the cookies');
    // Kept: a random value that changes at each sign-in or sign-out, so other tabs notice (F2-I1). It names nobody.
    assert.deepEqual(await laptop.eval('[Object.keys(localStorage).sort(), sessionStorage.length]'), [['gek_operator_until_v1', 'gek_parent_until_v1', 'gek_signin_v1'], 0], 'nothing else is kept in browser storage');
    // Two hold how long the parent's and the operator's sign-in last: an opaque id and a time each (docs/PARENT_IDLE_SIGN_OUT.md).
    for (const who of ['parent', 'operator']) assert.deepEqual(await laptop.eval(`Object.entries(JSON.parse(localStorage.getItem('gek_${who}_until_v1'))).map(([name, value]) => [name, typeof value])`), [['session', 'string'], ['until', 'number']]);
    assert.match(await laptop.eval("localStorage.getItem('gek_signin_v1')"), /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  await step('handing the computer to the student ends the parent session (audit finding F1)', async () => {
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me')).status, 200);
    await laptop.click('#to-student');
    await laptop.waitFor('#picture-title');
    // Before any picture is tapped: the parent's authority is already gone.
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me')).status, 401);
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/parent/recovery-code/rotate', {})).status, 401);
    await laptop.hash('#/parent');
    await laptop.waitFor('#parent-signin');
    assert.equal(await laptop.text('#to-student'), null, 'going back shows sign-in, not the dashboard');
    const names = (await cookies()).map((c) => c.name);
    assert.ok(names.includes('gek_d'), 'the approved-computer cookie is kept');
    // The old sign-in cookie may still be there. It names a sign-in the server has ended, which the refusals above show.
  });

  await step('the student signs in with pictures; wrong pictures are refused', async () => {
    await laptop.hash('#/');
    await laptop.waitFor('#picture-title');
    await laptop.shot('04-student-pictures');
    await laptop.tapPictures(WRONG);
    await laptop.waitForText('#picture-error', /Not quite/);
    assert.equal(await laptop.text('#student-hello'), null);
    await laptop.tapPictures(PICTURES);
    await laptop.waitForText('#student-hello', new RegExp(`Hello, ${STUDENT}!`));
    await laptop.shot('05-student-signed-in');
  });

  await step('the signed-in student cannot read or change parent records from the page', async () => {
    const read = await laptop.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me');
    assert.equal(read.status, 403);
    assert.equal(read.body.includes(STUDENT), false);
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'GET', '/api/parent/audit')).status, 403);
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/parent/children', { displayName: 'Hacked' })).status, 403);
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/parent/devices/approve', { label: 'x' })).status, 403);
  });

  await step('a different browser profile cannot sign the student in, even with the right pictures', async () => {
    const { browserContextId } = await cdp.send('Target.createBrowserContext');
    const stranger = await openPage('stranger', browserContextId);
    await stranger.goto(`${server.siteOrigin}/#/`);
    await stranger.waitFor('#device-not-approved');
    assert.equal(await stranger.text('#picture-title'), null);
    const attempt = await stranger.fetchStatus(server.apiOrigin, 'POST', '/api/student/login', { childId: 'made-up-child-id', pictures: PICTURES });
    assert.equal((await stranger.fetchStatus(server.apiOrigin, 'GET', '/api/student/children')).status, 403, 'no list of children for a computer nobody approved');
    assert.equal(attempt.status, 403);
    assert.match(attempt.body, /device_not_approved/);
    assert.equal((await stranger.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me')).status, 401);
    // It has no passkey either, so parent sign-in fails there.
    await stranger.hash('#/parent');
    await stranger.click('#parent-signin');
    await stranger.waitForText('#parent-error', /.+/);
    assert.equal(await stranger.text('#dashboard-title'), null);
    assert.deepEqual(stranger.problems, []);
    await cdp.send('Target.closeTarget', { targetId: stranger.targetId });
  });

  await step('a page on another origin cannot use the API with the family cookies', async () => {
    const other = await openPage('other-origin');
    await other.send('Page.navigate', { url: `${server.apiOrigin}/api/health` }); // a page whose origin is not the site
    await sleep(200);
    const result = await other.eval(`fetch(${JSON.stringify(`${server.apiOrigin}/api/logout`)}, { method: 'POST', credentials: 'include' }).then((r) => r.status)`);
    assert.equal(result, 403, 'a write from a non-site origin is refused');
    await cdp.send('Target.closeTarget', { targetId: other.targetId });
    // Chrome only allows creating a passkey in the focused page, as it would be for a person using it.
    await laptop.send('Page.bringToFront');
    await laptop.eval('location.reload()');
    await laptop.waitFor('#student-hello');
  });

  await step('the student signs out and the parent signs in with the passkey', async () => {
    await laptop.click('#student-logout');
    await laptop.waitFor('#picture-title');
    await laptop.hash('#/parent');
    await laptop.click('#parent-signin');
    await laptop.waitFor('#dashboard-title');
    assert.equal(await laptop.eval('document.querySelectorAll("#passkey-list li").length'), 1);
  });

  await step('recovery: with the passkey lost, the recovery code allows only creating a new passkey', async () => {
    await laptop.click('#parent-logout');
    await laptop.waitFor('#parent-signin');
    await laptop.newAuthenticator(); // the old passkey is gone
    await laptop.click('#parent-signin');
    await laptop.waitForText('#parent-error', /.+/);
    assert.equal(await laptop.text('#dashboard-title'), null);
    await laptop.type('#recovery-input', 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA');
    await laptop.click('#recovery-submit');
    await laptop.waitForText('#parent-error', /recovery code is not right/);
    await laptop.type('#recovery-input', recoveryCode);
    await laptop.click('#recovery-submit');
    await laptop.waitFor('#recovery-new-passkey');
    assert.equal((await laptop.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me')).status, 403, 'the limited session cannot read parent records');
    await laptop.click('#recovery-new-passkey');
    await laptop.waitFor('#recovery-code');
    const newCode = await laptop.text('#recovery-code');
    assert.match(newCode, /^([A-Z2-9]{5}-){4}[A-Z2-9]{5}$/);
    assert.notEqual(newCode, recoveryCode);
    await laptop.click('#recovery-saved');
    await laptop.click('#recovery-continue');
    await laptop.waitFor('#dashboard-title');
    assert.equal(await laptop.eval('document.querySelectorAll("#passkey-list li").length'), 2);
    // The new passkey signs in; the old recovery code no longer works.
    await laptop.click('#parent-logout');
    await laptop.click('#parent-signin');
    await laptop.waitFor('#dashboard-title');
    const old = await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/parent/recover', { recoveryCode });
    assert.equal(old.status, 401);
    await laptop.waitFor('#dashboard-title');
  });

  await step('removing this computer blocks student sign-in from it', async () => {
    await laptop.click('.revoke-device');
    await laptop.waitForText('#device-status', /not approved/);
    await laptop.click('#parent-logout');
    await laptop.waitFor('#parent-signin');
    await laptop.hash('#/');
    await laptop.waitFor('#device-not-approved');
    const attempt = await laptop.fetchStatus(server.apiOrigin, 'POST', '/api/student/login', { childId: 'made-up-child-id', pictures: PICTURES });
    assert.equal(attempt.status, 403);
    assert.match(attempt.body, /device_not_approved/);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    assert.deepEqual(laptop.problems, []);
  });

  console.log(`\nBrowser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nBrowser check FAILED: ${err.stack ?? err}`);
} finally {
  if (browser) await browser.close();
  await server.stop();
}
process.exit(failed ? 1 : 0);
