#!/usr/bin/env node
// Browser check for audit finding F2-I1 (docs/FAMILY_TRACK_F2.md check L18), in real Chrome.
//
// Two tabs of ONE browser share the sign-in cookies. A parent's page is open in the first tab and is
// waiting for a reply. In the second tab that parent signs out, or another parent signs in, or a
// child signs in. The first tab must stop showing the first parent's family, and the reply it was
// waiting for must draw nothing when it arrives.
//
// Nine cases: each kind of reply (the lesson lists, an approval, a Stop, a Bring back) with each kind
// of change. There are two protections and each is checked on its own:
//   * "told":     the other tab's announcement clears this page at once, before the reply arrives;
//   * "not told": the announcement is kept from this page (the test swallows the browser's storage
//                 event), so only the check made when the reply arrives is left to stop it.
//
//   node tests/browser/parent-tabs.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

// Installed before any page script runs.
//   * Replies to requests matching the pattern in sessionStorage 'late-hold' are received from the
//     server and then kept back until release().
//   * While sessionStorage 'mute-storage' is set, the browser's storage events never reach the page.
const HOLDER = `(() => {
  const original = window.fetch.bind(window);
  const state = { waiting: [], held: 0 };
  state.release = () => { const all = state.waiting; state.waiting = []; for (const go of all) go(); return all.length; };
  window.lateReplies = state;
  window.fetch = async (...args) => {
    const reply = await original(...args);
    const hold = sessionStorage.getItem('late-hold');
    if (hold && new RegExp(hold).test(String(args[0]))) { state.held += 1; await new Promise((go) => { state.waiting.push(go); }); }
    return reply;
  };
  window.addEventListener('storage', (event) => { if (sessionStorage.getItem('mute-storage')) event.stopImmediatePropagation(); }, true);
})();`;

const FAMILY_A = /Adabelle|Benedikt|Your family's lessons|Learning record/;

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const server = await runServer();
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const shared = await context();
  let home;    // parent A's tab
  let other;   // the second tab of the same browser; opened once parent A exists
  const parentUrl = `${server.siteOrigin}/#/parent`;
  const row = '#pack-list > li[data-version="1"]';
  const line = (childId) => `${row} .lesson-child[data-child="${childId}"]`;
  const body = (page) => page.eval('document.body.innerText');
  const me = async (page) => { const r = await page.fetchStatus(server.apiOrigin, 'GET', '/api/parent/me'); return r.status === 200 ? JSON.parse(r.body).children.map((k) => k.displayName) : r.status; };
  let ada;
  let ben;
  let otherParentExists = false;

  /** Parent A signed in on the first tab, with a freshly loaded page. */
  const parentAOnHome = async () => {
    await home.fetchStatus(server.apiOrigin, 'POST', '/api/logout', {});
    await home.eval("sessionStorage.removeItem('mute-storage'); sessionStorage.setItem('late-hold', 'NOTHING'); true");
    await home.goto(parentUrl);
    await home.reload();
    await home.send('Page.bringToFront');
    await home.click('#parent-signin');
    await home.waitFor('#library-card');
    assert.deepEqual(await me(home), ['Adabelle', 'Benedikt']);
    await home.eval('window.lateReplies.held = 0; true');
  };
  /** The second tab, freshly loaded, showing whoever is signed in. */
  const freshOther = async (hash = '#/parent') => { await other.goto(`${server.siteOrigin}/${hash}`); await other.reload(); await other.send('Page.bringToFront'); };

  // What happens in the second tab. Each returns what a fresh question to the server answers afterwards.
  const changes = {
    'the parent signs out': async () => {
      await freshOther();
      await other.click('#parent-logout');
      await other.waitFor('#parent-signin');
      return { who: 401, after: '#parent-signin' };
    },
    'another parent signs in': async () => {
      await freshOther();
      await other.click('#parent-logout');
      await other.waitFor('#parent-signin');
      if (otherParentExists) {
        await other.click('#parent-signin');
      } else {
        await other.goto(`${server.siteOrigin}/#/signup`);
        await other.click('#signup-submit');
        await other.waitFor('#recovery-code');
        await other.click('#recovery-saved');
        await other.click('#recovery-continue');
        await other.waitFor('#no-children');
        await other.type('#child-name', 'Cecily');
        await other.click('#add-child');
        otherParentExists = true;
      }
      await other.waitForText('#dash-student-name', /^Cecily$/);
      return { who: ['Cecily'], after: '#dashboard-title' };
    },
    'a child signs in': async () => {
      await freshOther('#/');
      await other.waitFor('#who-title');
      await other.click(`.child-choice[data-child="${ada}"]`);
      await other.tapPictures(PICTURES);
      await other.waitForText('#student-hello', /Hello, Adabelle!/);
      return { who: 403, after: '#parent-signin' };
    },
  };

  // What the first tab is waiting for. `begin` is done on parent A's page; `saved` is what the
  // server holds afterwards (the request itself was properly made and is kept).
  const replies = {
    'the lesson lists': () => ({
      pattern: '/api/parent/(packs|library)$', count: 2,
      begin: async () => { await home.eval('location.reload(); true'); await sleep(200); },
      saved: null,
    }),
    'an approval (from the library)': (child) => ({
      pattern: '/api/parent/lessons/approve$', count: 1,
      begin: async () => {
        await home.click('.library-pick[data-version="1"]');
        await home.click(`#library-approve .approve-for[data-child="${child}"]`);
        await home.click('#library-approve-button');
        await home.click('#approve-confirmed');
      },
      saved: [child, 'approved'],
    }),
    "an approval (from the family's list)": (child) => ({
      pattern: '/api/parent/lessons/approve$', count: 1,
      begin: async () => { await home.click(`${line(child)} .lesson-approve`); await home.click('#approve-confirmed'); },
      saved: [child, 'approved'],
    }),
    'a Stop': (child) => ({
      pattern: '/lessons/.*/stop$', count: 1,
      begin: async () => { await home.click(`${line(child)} .lesson-stop`); },
      saved: [child, 'stopped'],
    }),
    'a Bring back': (child) => ({
      pattern: '/lessons/.*/bring-back$', count: 1,
      begin: async () => { await home.click(`${line(child)} .lesson-bring-back`); },
      saved: [child, 'approved'],
    }),
  };

  async function scenario(replyName, child, changeName, told) {
    await step(`${replyName} is on its way; in another tab ${changeName}; this tab is ${told ? 'told' : 'not told'}: the page is cleared and the late reply draws nothing`, async () => {
      await parentAOnHome();
      const reply = replies[replyName](child);
      await home.eval(`sessionStorage.setItem('late-hold', ${JSON.stringify(reply.pattern)}); ${told ? '' : "sessionStorage.setItem('mute-storage', '1');"} true`);
      await reply.begin();
      for (let i = 0; i < 160 && (await home.eval('window.lateReplies?.held ?? 0')) < reply.count; i += 1) await sleep(50);
      assert.equal(await home.eval('window.lateReplies.held'), reply.count, 'the reply was received and kept back');

      const { who, after } = await changes[changeName]();
      assert.deepEqual(await me(home), who, 'the shared sign-in is no longer parent A, asked from the first tab');

      if (told) {
        // The other tab's announcement alone clears the page, while the reply is still kept back.
        await home.waitFor('#signin-changed-title');
        assert.equal(FAMILY_A.test(await body(home)), false, "parent A's family is no longer on the screen");
      }
      assert.equal(await home.eval('window.lateReplies.release()'), reply.count);
      await home.waitFor('#signin-changed-title');
      await sleep(300);
      const cleared = await body(home);
      assert.match(cleared, /The sign-in on this computer changed/);
      assert.equal(FAMILY_A.test(cleared), false, "the late reply did not bring parent A's family back");
      assert.equal(/Cecily/.test(cleared), false, 'and nothing of whoever is signed in now was drawn into it');
      assert.equal(await home.eval("Boolean(document.querySelector('#lessons, #library-card, #approve-confirm, #children-card'))"), false);

      // "Continue" shows whoever is signed in now, asked afresh.
      await home.eval("sessionStorage.setItem('late-hold', 'NOTHING'); true");
      await home.click('#signin-changed-continue');
      await home.waitFor(after);
      await sleep(200);
      const now = await body(home);
      assert.equal(/Adabelle|Benedikt/.test(now), false, "whoever is signed in now, the page names none of parent A's children");
      if (Array.isArray(who)) assert.match(await home.text('#dash-student-name'), /^Cecily$/);

      // The request parent A made before the change was A's to make, and was kept.
      if (reply.saved) {
        await parentAOnHome();
        assert.equal(await home.eval(`document.querySelector(${JSON.stringify(line(reply.saved[0]))}).dataset.state`), reply.saved[1]);
      }
    });
  }

  await step('set-up: the operator opens sign-up; parent A has two children and one released lesson to approve', async () => {
    await operatorOpensSignup(operator, server);
    home = await openPage('first tab (parent A)', shared);
    await home.send('Page.bringToFront');
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await home.type('#child-name', 'Benedikt');
    await home.click('#add-child');
    await home.waitFor('.child:nth-of-type(2)');
    [ada, ben] = await home.eval("[...document.querySelectorAll('.child')].map((c) => c.dataset.child)");
    await home.waitFor('#library-list li[data-version="1"]');
    other = await openPage('second tab', shared);
    for (const page of [home, other]) await page.send('Page.addScriptToEvaluateOnNewDocument', { source: HOLDER });
  });

  // The case the audit reproduced, first.
  await scenario('the lesson lists', null, 'another parent signs in', true);
  await scenario('the lesson lists', null, 'the parent signs out', false);
  await scenario('the lesson lists', null, 'a child signs in', true);
  await scenario('an approval (from the library)', ada, 'the parent signs out', true);
  await scenario("an approval (from the family's list)", ben, 'another parent signs in', false);
  await scenario('a Stop', ada, 'another parent signs in', true);
  await scenario('a Stop', ben, 'the parent signs out', false);
  await scenario('a Bring back', ada, 'the parent signs out', true);
  await scenario('a Bring back', ben, 'another parent signs in', false);

  await step("a tab's own sign-out and sign-in are not mistaken for somebody else's, and a child's page is left alone", async () => {
    await parentAOnHome();
    await home.click('#parent-logout');
    await home.waitFor('#parent-signin');
    await home.click('#parent-signin');
    await home.waitFor('#library-card');
    assert.equal(await home.eval("Boolean(document.querySelector('#signin-changed-title'))"), false);
    // A child's page in the first tab; a parent signs in and out in the second. The child's page has
    // its own rule (it stands aside when a different child signs in) and is not cleared by this one.
    await home.click('#to-student');
    await home.waitFor('#who-title');
    await freshOther();
    await other.click('#parent-signin');
    await other.waitForText('#dash-student-name', /^Cecily$/);
    await other.click('#parent-logout');
    await other.waitFor('#parent-signin');
    await sleep(300);
    assert.equal(await home.eval("Boolean(document.querySelector('#signin-changed-title'))"), false);
    await home.waitFor('#who-title');
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home, other]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nParent tabs browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nParent tabs browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
