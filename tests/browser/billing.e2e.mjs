#!/usr/bin/env node
// Browser check: the family's subscription as the parent, the child and the operator see it
// (docs/PAYMENTS.md, check P13), in real Chrome, against a stand-in for Stripe on this computer.
// Every address that is not this computer is answered here by the test itself, so no page of
// Stripe's is ever opened. The family is made over HTTP, so no passkey of Chrome's is needed.
//
//   node tests/browser/billing.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { stripeServer } from '../helpers/stripe-server.mjs';
import { Browser, setupOperator, signUp, approveAndSetPictures, PICTURES } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { approveLesson } from '../helpers/lesson-family.mjs';
import { lessonRoot, versioned } from '../helpers/lesson-library.mjs';

requireChrome();
const { steps, step } = stepRunner();
const ABOUT_PAYING = /subscri|stripe|\bpay|paid|price|\$|billing|card number/i;
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const { stripe, env, stop } = await stripeServer();
  cleanup.push(stop);
  const lessons = lessonRoot(versioned(1));
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { ...env, GEK_TEST_LESSON_DIR: lessons } });
  cleanup.push(() => server.stop());

  const desk = new Browser(server);
  await setupOperator(desk);
  await desk.put('/api/operator/signup', { open: true });
  const parent = new Browser(server);
  await signUp(parent, new SoftAuthenticator(), { children: ['Adabelle'] });
  await approveAndSetPictures(parent);

  const pageWith = async (name, at, cookies) => {
    const page = await openPage(name, (await cdp.send('Target.createBrowserContext')).browserContextId);
    page.went = [];
    cdp.listeners.push(({ sessionId, method, params }) => {
      if (sessionId !== page.sessionId || method !== 'Fetch.requestPaused') return;
      // Chrome asks by itself for the icon of a page it has opened; that is not a page the parent was sent to.
      if (!params.request.url.endsWith('/favicon.ico')) page.went.push(params.request.url);
      page.send('Fetch.fulfillRequest', { requestId: params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/html' }], body: Buffer.from('<title>away</title><p id="away">Not this site.</p>').toString('base64') });
    });
    await page.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
    for (const [cookie, value] of cookies) await page.send('Network.setCookie', { name: cookie, value, url: at.apiOrigin, path: '/', httpOnly: true, sameSite: 'Lax' });
    return page;
  };
  const home = await pageWith('home', server, parent.cookies);
  const kids = await pageWith('kids', server, [['gek_d', parent.cookies.get('gek_d')]]);
  const operator = await pageWith('operator', server, desk.cookies);

  const has = (page, selector) => page.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const buttons = () => home.eval("[...document.querySelectorAll('#billing button')].map((b) => b.textContent)");
  const state = (pattern) => home.waitForText('#billing-state', pattern);
  const askedStripe = (what) => stripe.requests.filter((r) => r.path === what).length;
  const toHome = async (hash = '#/parent') => { await home.goto(`${server.siteOrigin}/${hash}`); await home.reload(); await home.waitFor('#dashboard-title'); };
  /** Press a button that leads to Stripe; returns the address that was opened. */
  const leaveBy = async (selector) => {
    const before = home.went.length;
    await home.click(selector);
    await home.waitFor('#away');
    assert.equal(home.went.length, before + 1, `one address was opened: ${home.went.slice(before).join(' ')}`);
    return home.went.at(-1);
  };
  /** Stripe sends the parent back to the address it was given. */
  const comeBack = async (which) => {
    const { fields } = stripe.requests.filter((r) => r.path === '/v1/checkout/sessions' && r.method === 'POST').at(-1);
    await home.send('Page.navigate', { url: fields[which] });
  };
  const tell = async (type, subscription) => {
    const { text, signature } = await stripe.notice(type, subscription, Date.now());
    const reply = await fetch(`${server.apiOrigin}/api/stripe/webhook`, { method: 'POST', body: text, headers: { 'stripe-signature': signature } });
    assert.equal(reply.status, 200);
  };
  const openLesson = async () => {
    await toHome();
    await home.click('#lesson-library-list li[data-version="1"] .lesson-preview');
    await home.waitFor('#give-lesson');
    await home.click('.give-to');
    await home.click('#give-lesson-button');
  };
  /** Keep every question for which `which` is true waiting, from when it reaches Stripe until letGo(). */
  const held = (which) => {
    let letGo;
    let reached;
    const waiting = new Promise((go) => { letGo = () => { stripe.before = null; go(); }; });
    const atStripe = new Promise((go) => { reached = go; });
    stripe.before = async (_method, asked) => { if (which(asked)) { reached(); await waiting; } };
    return { atStripe, letGo };
  };
  let subscription;

  await step('a slow Stripe does not keep the rest of the page waiting', async () => {
    // Nothing is known of this family or of the price yet, so the first answer has to wait for Stripe.
    const slow = held((asked) => asked.startsWith('/v1/prices/'));
    await toHome();
    await slow.atStripe;
    await home.waitFor('#children-card');
    assert.equal(await home.eval("document.querySelector('#billing').hidden"), true, 'the part is not shown half done');
    slow.letGo();
    await home.waitFor('#billing:not([hidden]) #billing-price');
    // Where payments are on, the family's download is said to hold its billing summary.
    assert.match(await home.text('#data-export-card'), /and billing summary\./);
  });

  await step('without a subscription the parent is told what stops and what stays, and the price as Stripe holds it', async () => {
    await operator.goto(`${server.siteOrigin}/#/operator`);
    await operator.click('#lessons-list .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-state="released"]');
    await toHome();
    await state(/^Your family has no subscription\.$/);
    assert.match(await home.text('#billing-stopped'), /cannot give new lessons.*Nothing is deleted/);
    assert.equal(await home.text('#billing-price'), '$25.00 a month for the whole family, however many children. You can end it whenever you like.');
    assert.deepEqual(await buttons(), ['Subscribe', 'Check again']);
    assert.match(await home.text('#billing-reference'), /^[0-9a-f]{24}$/);
    assert.equal(home.went.length, 0, 'the page itself opens nothing outside');
    await home.shot('billing-none');
  });

  await step('what is refused says why', async () => {
    await openLesson();
    await home.waitForText('#give-lesson-error', /Your family needs a subscription for this.*Nothing was changed/);
  });

  await step('leaving Stripe\'s page without paying changes nothing, and the same page is opened again', async () => {
    await toHome();
    const address = await leaveBy('#billing-subscribe');
    assert.match(address, /^https:\/\/checkout\.stripe\.com\/c\/pay\/cs_test_/);
    await comeBack('cancel_url');
    await state(/no subscription/);
    assert.equal(await has(home, '#billing-note'), false);
    assert.equal(await home.eval('location.hash'), '#/parent');
    assert.equal(await leaveBy('#billing-subscribe'), address);
  });

  await step('the address one comes back to proves nothing: Stripe is asked, and says no', async () => {
    const before = askedStripe('/v1/subscriptions');
    const slow = held((asked) => asked === '/v1/subscriptions');
    await comeBack('success_url');
    await home.waitForText('#billing-checking', /^Checking with Stripe…$/);
    slow.letGo();
    await state(/no subscription/);
    await home.waitForText('#billing-note', /does not show a subscription yet.*just paid/);
    assert.equal(askedStripe('/v1/subscriptions'), before + 1);
  });

  await step('paid, with no notice yet: coming back shows it, once, and new lessons go on', async () => {
    await leaveBy('#billing-subscribe');
    subscription = stripe.pay(home.went.at(-1).split('/').at(-1), Date.now());
    await comeBack('success_url');
    await state(/^Your family is subscribed\. It is paid until \w+ \d+, \d{4}, and then goes on by itself each month\.$/);
    assert.deepEqual(await buttons(), ['Manage or cancel', 'Check again']);
    assert.equal(await has(home, '#billing-stopped, #billing-price, #billing-note'), false);
    await home.shot('billing-active');
    const asked = stripe.requests.length;
    await home.reload();
    await state(/is subscribed/);
    assert.equal(stripe.requests.length, asked, 'a reload is not another coming back');
    await openLesson();
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    await approveLesson(parent);
  });

  await step('a failed payment and an ended subscription are said in plain words; the button leads to Stripe\'s own page', async () => {
    subscription.status = 'past_due';
    await tell('invoice.payment_failed', subscription);
    await toHome();
    await state(/last payment did not go through.*still works for now.*check your card/);
    assert.equal(await has(home, '#billing-stopped'), false);
    assert.match(await leaveBy('#billing-manage'), /^https:\/\/billing\.stripe\.com\//);
    Object.assign(subscription, { status: 'active', cancel_at_period_end: true });
    await tell('customer.subscription.updated', subscription);
    // The Back button of the browser, not an address of Stripe's: the page shows what is true now.
    await home.eval('history.back(); true');
    await state(/^You have ended your subscription\. It still works until \w+ \d+, \d{4}, and no more monthly payments will be taken\.$/);
    await home.shot('billing-ending');
  });

  await step('a later end is told without a promise about payments', async () => {
    Object.assign(subscription, { cancel_at_period_end: false, cancel_at: subscription.items.data[0].current_period_end + 30 * 86400 });
    await tell('customer.subscription.updated', subscription);
    await toHome();
    await state(/^Your subscription ends on \w+ \d+, \d{4}\. Until then it goes on as before, and so do its monthly payments\.$/);
  });

  await step('a page that Back brought back just as it was left is drawn again with what is true now', async () => {
    Object.assign(subscription, { cancel_at_period_end: true, cancel_at: null });
    await tell('customer.subscription.updated', subscription);
    // Chrome keeps no page for Back while a check looks in on it, so the page is told here that it was kept.
    await home.eval("window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); true");
    await state(/^You have ended your subscription\. It still works until/);
    assert.deepEqual(home.problems, []);
  });

  await step('when Stripe does not answer, what it told us last stays, with a word about it', async () => {
    stripe.before = () => { throw new Error('no connection'); };
    await home.click('#billing-check');
    await home.waitForText('#billing-note', /Stripe, the payment company, cannot be reached right now/);
    await state(/It still works until/);
    assert.equal(await has(home, '#billing-unchecked'), true);
    await home.click('#billing-manage');
    await home.waitForText('#billing-error', /cannot be reached right now\. Nothing was changed/);
    stripe.before = null;
    await home.click('#billing-check');
    await home.waitFor('#billing-unchecked', { gone: true });
  });

  await step('it has ended: a child is told only to ask, and what was given can still be opened', async () => {
    Object.assign(subscription, { status: 'canceled', ended_at: Math.floor(Date.now() / 1000) });
    await tell('customer.subscription.deleted', subscription);
    await kids.goto(`${server.siteOrigin}/`);
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    const seen = [await kids.eval('document.body.innerText')];
    await kids.click('.lesson-go[data-action="start"]');
    await kids.waitForText('#home-error', /^You cannot start this right now\. Ask your grown-up to look at their page\.$/);
    seen.push(await kids.eval('document.body.innerText'));
    await kids.shot('billing-child');
    await kids.click('.worksheet-open');
    await kids.waitFor('#worksheet');
    seen.push(await kids.eval('document.body.innerText'));
    for (const text of seen) assert.doesNotMatch(text, ABOUT_PAYING);
    await toHome();
    await state(/^Your subscription ended on \w+ \d+, \d{4}\.$/);
    assert.deepEqual(await buttons(), ['Subscribe', 'Past payments', 'Check again']);
  });

  await step('a failed payment that nobody could ask about for too long: the page does not say that all still works', async () => {
    const paidUntil = subscription.items.data[0].current_period_end;
    Object.assign(subscription, { status: 'past_due', ended_at: null, cancel_at_period_end: false });
    subscription.items.data[0].current_period_end = Math.floor(Date.now() / 1000) - 4 * 86400;
    await tell('invoice.payment_failed', subscription);
    await toHome();
    await state(/did not go through, and Stripe has not told us since/);
    assert.equal(await has(home, '#billing-stopped'), true);
    assert.doesNotMatch(await home.text('#billing'), /still works/);
    Object.assign(subscription, { status: 'canceled', ended_at: Math.floor(Date.now() / 1000) });
    subscription.items.data[0].current_period_end = paidUntil;
    await tell('customer.subscription.deleted', subscription);
  });

  await step('without a price from Stripe nothing can be subscribed to', async () => {
    // The price is kept for ten minutes, so the clock is moved past that.
    server.setControl({ clockOffsetMs: 11 * 60 * 1000 });
    stripe.price.unit_amount = null;
    await toHome();
    await home.waitForText('#billing-no-price', /price cannot be shown right now/);
    assert.equal(await has(home, '#billing-subscribe'), false);
    stripe.price.unit_amount = 2500;
  });

  await step('at 320 pixels with doubled text the part fits and its button works from the keyboard', async () => {
    await toHome();
    await home.waitFor('#billing-subscribe');
    await home.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 568, deviceScaleFactor: 1, mobile: false });
    await home.eval("document.documentElement.style.fontSize = '32px'; document.querySelector('#billing').scrollIntoView(); true");
    const wide = await home.eval("[...document.querySelectorAll('#billing, #billing *')].filter((el) => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > 320.5 || el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline'; }).map((el) => el.id || el.tagName)");
    assert.deepEqual(wide, []);
    await home.shot('billing-320');
    await home.eval("document.querySelector('#billing-subscribe').focus(); true");
    await home.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await home.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await home.waitFor('#away');
    await home.send('Emulation.clearDeviceMetricsOverride');
  });

  await step('the operator gives and takes free access by the reference, and sees counts and no family', async () => {
    await toHome();
    await home.waitFor('#billing-reference');
    const reference = await home.text('#billing-reference');
    await operator.reload();
    await operator.waitFor('#operator-billing');
    assert.match(await operator.text('#billing-states'), /canceled: 1/);
    assert.doesNotMatch(await operator.eval('document.body.innerText'), /Adabelle/);
    await operator.type('#free-access-reference', 'f'.repeat(24));
    await operator.click('#free-access-give');
    await operator.waitForText('#free-access-error', /No family has that reference.*Nothing was changed/);
    await operator.type('#free-access-reference', ` ${reference.toUpperCase()} `);
    await operator.click('#free-access-give');
    await operator.waitForText('#free-access-done', /^Free access given/);
    await operator.waitForText('#free-access-count', /^1$/);
    await toHome();
    await state(/^Your family has free access\. There is nothing to pay\.$/);
    assert.deepEqual(await buttons(), ['Past payments']);
    await operator.click('#free-access-take');
    await operator.waitForText('#free-access-done', /^Free access taken/);
    await operator.waitForText('#free-access-count', /^0$/);
    await operator.shot('billing-operator');
    await toHome();
    await state(/Your subscription ended/);
  });

  await step('with billing off there is no sign of any of it', async () => {
    const plain = await runServer();
    cleanup.push(() => plain.stop());
    const boss = new Browser(plain);
    await setupOperator(boss);
    await boss.put('/api/operator/signup', { open: true });
    const other = new Browser(plain);
    await signUp(other, new SoftAuthenticator(), { children: ['Benedikt'] });
    const page = await pageWith('plain', plain, [...other.cookies, ...boss.cookies]);
    for (const [hash, there] of [['#/parent', '#dashboard-title'], ['#/operator', '#operator-title']]) {
      await page.goto(`${plain.siteOrigin}/${hash}`);
      await page.waitFor(there);
      await sleep(300);
      assert.equal(await has(page, '#billing, #operator-billing'), false);
      assert.doesNotMatch(await page.eval('document.body.innerText'), /subscri|stripe|billing/i);
    }
    assert.deepEqual(page.went, []);
  });

  for (const page of [home, kids, operator]) assert.deepEqual(page.problems, [], `${page.name}: no error in the browser's log`);
  console.log(`\nSubscription browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nSubscription browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const undo of cleanup.reverse()) await undo();
  process.exit(failed ? 1 : 0);
}
