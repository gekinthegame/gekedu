#!/usr/bin/env node
// Browser E2E checks for AG-11 (data safety) in real Chrome with virtual WebAuthn passkeys:
// export download + DS-I4 supersede abort, DS-I2 cancel/escape/nav/in-flight lock (normal & legacy),
// DS-I3 same-name disambiguation & stale rename refusal, DS-I5 lost child/family finish reply
// safety, DS-I6 separate-profile IndexedDB-only (ops/sessions/old) purge + warning + 403 no-purge,
// Stripe billing refusal, and complete family deletion preserving operator/other-family preview refs.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { stripeServer } from '../helpers/stripe-server.mjs';
import { Browser, setupOperator, PICTURES } from '../helpers/client.mjs';
import { idbPutAll, idbCountAll, withResponsePause } from '../helpers/data-safety-world.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
const cleanups = [];

try {
  browser = await launchChrome();
  const { openPage, cdp } = browser;
  const { stripe, env: stripeEnv, stop: stopStripe } = await stripeServer();
  cleanups.push(stopStripe);
  const server = await runServer({ env: { ...stripeEnv } });
  cleanups.push(() => server.stop());
  const downloadsDir = mkdtempSync(path.join(tmpdir(), 'gek-ds-dl-'));
  cleanups.push(() => rmSync(downloadsDir, { recursive: true, force: true }));

  const desk = new Browser(server);
  await setupOperator(desk);
  await desk.put('/api/operator/signup', { open: true });

  const parentCtx = (await cdp.send('Target.createBrowserContext')).browserContextId;
  const parent = await openPage('parent', parentCtx);
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadsDir, browserContextId: parentCtx, eventsEnabled: true });

  let recoveryCode = '';
  await step('Sign up via live Chrome virtual authenticator and add children plus legacy passkey', async () => {
    await parent.goto(`${server.siteOrigin}/#/signup`);
    await parent.click('#signup-submit');
    await parent.waitFor('#recovery-code');
    recoveryCode = await parent.eval("document.getElementById('recovery-code').textContent");
    await parent.click('#recovery-saved');
    await parent.click('#recovery-continue');
    await parent.waitFor('#dashboard-title');
    await parent.click('#approve-device');
    await parent.waitForText('#device-status', /^This computer is approved/);
    await parent.send('Page.bringToFront');
    await parent.newAuthenticator();
    await parent.click('#add-passkey');
    await parent.waitFor('#passkey-list li:nth-child(2)');
    // Mark the earlier passkey legacy=1 so the active authenticator holds the non-legacy passkey and the legacy UI button renders.
    const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'));
    try {
      const pks = db.prepare("SELECT id FROM passkey WHERE owner = 'family' ORDER BY created_at ASC").all();
      assert.ok(pks.length >= 2);
      db.prepare('UPDATE passkey SET legacy = 1 WHERE id = ?').run(pks[0].id);
    } finally { db.close(); }
    await parent.reload();
    await parent.waitFor('#dashboard-title');

    for (const name of ['Ada', 'Ada', 'Sam']) {
      await parent.type('#child-name', name);
      await parent.click('#add-child');
      await sleep(80);
    }
    const count = await parent.eval("document.querySelectorAll('.child').length");
    assert.equal(count, 3);
  });

  const meRes = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/me', { credentials: 'include' }).then((r) => r.json())`);
  const familyId = meRes.family;
  const [ada1, ada2, sam] = meRes.children;
  for (const ch of meRes.children) {
    await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/children/${ch.id}', { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pictures: ${JSON.stringify(PICTURES)} }) })`);
  }

  await step('Download family JSON export and abort download on supersede during pending body (DS-I4)', async () => {
    await parent.click('#export-family-btn');
    await parent.waitForText('#export-status', /Downloaded gek-family-export-/);
    for (let i = 0; i < 40 && !readdirSync(downloadsDir).some((f) => f.endsWith('.json')); i += 1) await sleep(50);
    const firstFiles = readdirSync(downloadsDir).filter((f) => f.endsWith('.json'));
    assert.equal(firstFiles.length, 1);
    const parsed = JSON.parse(readFileSync(path.join(downloadsDir, firstFiles[0]), 'utf8'));
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.family.id, familyId);
    assert.equal(parsed.children.length, 3);

    await withResponsePause(parent, '*export*', async ({ nextPaused, cont }) => {
      await parent.click('#export-family-btn');
      const req = await nextPaused();
      await parent.eval("location.hash = '#/'; window.dispatchEvent(new Event('hashchange'));");
      await sleep(80);
      await cont(req);
      await sleep(120);
    }, { method: 'GET' });
    assert.equal(readdirSync(downloadsDir).filter((f) => f.endsWith('.json')).length, 1, 'superseded export did not trigger download');
    await parent.goto(`${server.siteOrigin}/#/parent`);
    await parent.waitFor('#dashboard-title');
  });

  await step('DS-I2 / DS-I3: Cancel, Escape, navigation invalidation (normal & legacy) + stale rename refusal + purge', async () => {
    const ownAda = `${familyId}.${ada1.id}`;
    const ownSam = `${familyId}.${sam.id}`;
    await parent.eval(`(() => {
      localStorage.setItem('gek_lesson_v1:${ownAda}', '{"s":1}');
      localStorage.setItem('gek_outbox_v1:${ownAda}', '[]');
      localStorage.setItem('gek_lesson_v1:${ownSam}', '{"s":2}');
      localStorage.setItem('gek_lesson_v1', '{"legacy":true}');
    })()`);
    await idbPutAll(parent, ownAda, 'op-ada');
    await idbPutAll(parent, ownSam, 'op-sam');

    // Disambiguate same-name metadata.
    await parent.click(`button[data-delete-child="${ada1.id}"]`);
    await parent.waitFor('#child-delete-dialog');
    assert.ok((await parent.eval("document.getElementById('child-delete-meta').textContent")).includes(ada1.id.slice(-4)));
    await parent.click('#cancel-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    // DS-I2: Pause begin on standard path -> Cancel before begin resolves -> no passkey/finish runs, ada1 survives.
    await withResponsePause(parent, '*delete/begin*', async ({ nextPaused, cont }) => {
      await parent.click(`button[data-delete-child="${ada1.id}"]`);
      await parent.waitFor('#confirm-child-delete');
      await parent.click('#confirm-child-delete');
      const p1 = await nextPaused();
      await parent.click('#cancel-child-delete');
      await parent.waitFor('#child-delete-dialog', { gone: true });
      await cont(p1);
      await sleep(120);

      // Pause begin on legacy passkey path -> Escape invalidates before passkey runs!
      await parent.click(`button[data-delete-child="${ada1.id}"]`);
      await parent.waitFor('#confirm-child-delete-legacy');
      await parent.click('#confirm-child-delete-legacy');
      const p2 = await nextPaused();
      await parent.eval("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))");
      await parent.waitFor('#child-delete-dialog', { gone: true });
      await cont(p2);
      await sleep(120);
    }, { method: 'POST' });
    assert.ok(await parent.eval(`Boolean(document.querySelector('button[data-delete-child="${ada1.id}"]'))`));

    // DS-I3: Rename child on server after dashboard loaded -> Delete child refuses target_changed, no deletion!
    await parent.type('#child-name', 'StaleUI');
    await parent.click('#add-child');
    await sleep(80);
    const meWithTemp = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/me', { credentials: 'include' }).then((r) => r.json())`);
    const staleChild = meWithTemp.children.find((c) => c.displayName === 'StaleUI');
    await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/children/${staleChild.id}', { method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ displayName: 'FreshServer' }) })`);
    await parent.click(`button[data-delete-child="${staleChild.id}"]`);
    await parent.waitFor('#confirm-child-delete');
    await parent.click('#confirm-child-delete');
    await parent.waitForText('#child-delete-error', /name changed|start again/i);
    await parent.click('#cancel-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    // Reload so server name matches UI, then delete FreshServer via dropped finish reply (DS-I5 child path)!
    await parent.reload();
    await parent.waitFor(`button[data-delete-child="${staleChild.id}"]`);
    await withResponsePause(parent, '*delete/finish*', async ({ nextPaused, fail }) => {
      await parent.click(`button[data-delete-child="${staleChild.id}"]`);
      await parent.waitFor('#confirm-child-delete');
      await parent.click('#confirm-child-delete');
      const fin = await nextPaused();
      assert.equal(await parent.eval("document.getElementById('cancel-child-delete').disabled"), true);
      assert.match(await parent.eval("document.getElementById('child-delete-status').textContent"), /Removing child/i);
      await fail(fin, 'ConnectionReset');
    }, { method: 'POST' });
    await parent.waitFor('#dashboard-title');
    assert.equal(await parent.eval(`Boolean(document.querySelector('button[data-delete-child="${staleChild.id}"]'))`), false);

    // DS-I5: Committed child delete with corrupted/truncated 200 JSON body triggers fresh roster reconcile, no stale child or retry.
    await parent.type('#child-name', 'BadJsonChild');
    await parent.click('#add-child');
    await sleep(80);
    const meWithBad = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/me', { credentials: 'include' }).then((r) => r.json())`);
    const badJsonChild = meWithBad.children.find((c) => c.displayName === 'BadJsonChild');
    await parent.waitFor(`button[data-delete-child="${badJsonChild.id}"]`);
    await withResponsePause(parent, '*delete/finish*', async ({ nextPaused, fulfill }) => {
      await parent.click(`button[data-delete-child="${badJsonChild.id}"]`);
      await parent.waitFor('#confirm-child-delete');
      await parent.click('#confirm-child-delete');
      const fin = await nextPaused();
      await fulfill(fin, {
        responseCode: 200,
        headers: [
          { name: 'content-type', value: 'application/json' },
          { name: 'access-control-allow-origin', value: server.siteOrigin },
          { name: 'access-control-allow-credentials', value: 'true' },
        ],
        body: '{',
      });
    }, { method: 'POST' });
    await parent.waitFor('#dashboard-title');
    assert.equal(await parent.eval(`Boolean(document.querySelector('button[data-delete-child="${badJsonChild.id}"]'))`), false);

    // DS-I2: Child dialog mounts inside #app (not orphaned in body) and cross-tab sign-in change removes dialog & aborts pending passkey signal.
    await parent.eval(`(() => {
      window.__origCredGet = navigator.credentials.get.bind(navigator.credentials);
      window.__passkeyStarted = false;
      window.__passkeyAborted = false;
      navigator.credentials.get = (opts) => new Promise((resolve, reject) => {
        window.__passkeyStarted = true;
        opts?.signal?.addEventListener('abort', () => {
          window.__passkeyAborted = true;
          reject(new DOMException('aborted', 'AbortError'));
        });
      });
    })()`);
    await parent.click(`button[data-delete-child="${ada1.id}"]`);
    await parent.waitFor('#child-delete-dialog');
    assert.equal(await parent.eval("Boolean(document.getElementById('app').contains(document.getElementById('child-delete-dialog')))"), true);
    await parent.click('#confirm-child-delete');
    for (let i = 0; i < 40 && !(await parent.eval('window.__passkeyStarted')); i += 1) await sleep(25);
    assert.equal(await parent.eval('window.__passkeyStarted'), true);
    await parent.eval(`(() => {
      const next = 'other-tab-' + Date.now();
      localStorage.setItem('gek_signin_v1', next);
      window.dispatchEvent(new StorageEvent('storage', { key: 'gek_signin_v1', newValue: next }));
    })()`);
    await parent.waitFor('#child-delete-dialog', { gone: true });
    assert.equal(await parent.eval('window.__passkeyAborted'), true);
    await parent.eval(`(() => {
      if (window.__origCredGet) navigator.credentials.get = window.__origCredGet;
      delete window.__origCredGet;
    })()`);
    await parent.reload();
    await parent.waitFor('#dashboard-title');

    // Delete ada1 cleanly -> purges local + all 3 IDB stores for ada1, keeps sam & unlabelled legacy key.
    await parent.click(`button[data-delete-child="${ada1.id}"]`);
    await parent.waitFor('#confirm-child-delete');
    await parent.click('#confirm-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    const leftKeys = await parent.eval(`({
      adaL: localStorage.getItem('gek_lesson_v1:${ownAda}'),
      adaO: localStorage.getItem('gek_outbox_v1:${ownAda}'),
      samL: localStorage.getItem('gek_lesson_v1:${ownSam}'),
      unlabelled: localStorage.getItem('gek_lesson_v1'),
    })`);
    assert.deepEqual(leftKeys, { adaL: null, adaO: null, samL: '{"s":2}', unlabelled: '{"legacy":true}' });
    assert.deepEqual(await idbCountAll(parent, ownAda), { opsN: 0, sessN: 0, oldN: 0 });
    assert.deepEqual(await idbCountAll(parent, ownSam), { opsN: 1, sessN: 1, oldN: 1 });
  });

  await step('DS-I6: Genuinely separate approved student profile purges IndexedDB-only (ops/sessions/old) on reload, never on 403', async () => {
    // Restore legacy=0 on passkey #1? No: passkey #2 IS on parent.authenticatorId (legacy=0), passkey #1 is legacy=1.
    // Sign-in page #parent-signin will use passkey #2 on parent.authenticatorId!
    const studentCtx = (await cdp.send('Target.createBrowserContext')).browserContextId;
    const studentPage = await openPage('student-separate', studentCtx);
    await studentPage.send('Page.bringToFront');
    await studentPage.goto(`${server.siteOrigin}/#/parent`);
    await studentPage.waitFor('#recovery-input');
    await studentPage.type('#recovery-input', recoveryCode);
    await studentPage.click('#recovery-submit');
    await studentPage.waitFor('#recovery-new-passkey');
    await studentPage.click('#recovery-new-passkey');
    await studentPage.waitFor('#recovery-code');
    await studentPage.click('#recovery-saved');
    await studentPage.click('#recovery-continue');
    await studentPage.waitFor('#approve-device');
    await studentPage.click('#approve-device');
    await studentPage.waitForText('#device-status', /^This computer is approved/);
    await studentPage.click('#to-student');
    await studentPage.waitFor('#who-list');

    // Bring parent back to front, reload to re-sign-in after recovery ended earlier parent session!
    await parent.send('Page.bringToFront');
    await parent.reload();
    await parent.waitFor('#parent-signin');
    await parent.click('#parent-signin');
    await parent.waitFor('#dashboard-title');

    // Seed IndexedDB-only work in ALL 3 stores (`ops`, `sessions`, `old`) with ZERO localStorage keys for ada2 & sam.
    const ownAda2 = `${familyId}.${ada2.id}`;
    const ownSam = `${familyId}.${sam.id}`;
    await idbPutAll(studentPage, ownAda2, 'op-ada2-only');
    await idbPutAll(studentPage, ownSam, 'op-sam-only');
    assert.equal(await studentPage.eval(`localStorage.getItem('gek_lesson_v1:${ownAda2}')`), null);

    // Delete ada2 cleanly in parentCtx.
    await parent.click(`button[data-delete-child="${ada2.id}"]`);
    await parent.waitFor('#confirm-child-delete');
    await parent.click('#confirm-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    // Superseded/stale roster MUST NOT purge IndexedDB.
    await withResponsePause(studentPage, '*student/children*', async ({ nextPaused, cont }) => {
      const reloading = studentPage.send('Page.reload');
      const req = await nextPaused();
      await studentPage.eval("location.hash = '#/parent'; window.dispatchEvent(new Event('hashchange'));");
      await sleep(60);
      await cont(req);
      await reloading;
      await sleep(80);
    }, { method: 'GET' });
    assert.deepEqual(await idbCountAll(studentPage, ownAda2), { opsN: 1, sessN: 1, oldN: 1 });

    // Forced IndexedDB failure during reconcileRoster surfaces #storage-purge-warning on reload.
    const { identifier } = await studentPage.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `if (sessionStorage.getItem('__fail_idb_once')) {
        sessionStorage.removeItem('__fail_idb_once');
        const origOpen = indexedDB.open.bind(indexedDB);
        let failedOnce = false;
        indexedDB.open = function(name, ver) {
          if (!failedOnce) {
            failedOnce = true;
            const fakeReq = {};
            queueMicrotask(() => fakeReq.onerror?.());
            Object.defineProperty(fakeReq, 'error', { value: new DOMException('blocked', 'SecurityError') });
            return fakeReq;
          }
          return origOpen(name, ver);
        };
      }`,
    });
    await studentPage.eval("sessionStorage.setItem('__fail_idb_once', '1')");
    await studentPage.goto(`${server.siteOrigin}/#/`);
    await studentPage.reload();
    await studentPage.waitFor('#storage-purge-warning');
    await studentPage.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

    // Normal reload -> 200 OK roster for familyId purges ALL 3 IDB stores for ada2, keeping sam!
    await studentPage.reload();
    await studentPage.waitFor('#picture-title');
    assert.deepEqual(await idbCountAll(studentPage, ownAda2), { opsN: 0, sessN: 0, oldN: 0 });
    assert.deepEqual(await idbCountAll(studentPage, ownSam), { opsN: 1, sessN: 1, oldN: 1 });

    // Unapproved context (deviceApproved: false / 403) NEVER purges IndexedDB or localStorage work.
    const unappCtx = (await cdp.send('Target.createBrowserContext')).browserContextId;
    const unapp = await openPage('unapproved', unappCtx);
    await unapp.goto(`${server.siteOrigin}/#/`);
    await unapp.waitFor('#device-not-approved');
    await unapp.eval(`localStorage.setItem('gek_lesson_v1:${ownSam}', '{"keep":true}')`);
    await idbPutAll(unapp, ownSam, 'keep-unapp');
    await unapp.reload();
    await unapp.waitFor('#device-not-approved');
    assert.equal(await unapp.eval(`localStorage.getItem('gek_lesson_v1:${ownSam}')`), '{"keep":true}');
    assert.deepEqual(await idbCountAll(unapp, ownSam), { opsN: 1, sessN: 1, oldN: 1 });
  });

  await step('DS-I2 / DS-5 / DS-I5: Family cancel during begin, billing block + Billing link, happy wipe + StorageError, and lost finish reply', async () => {
    const bState = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/billing', { credentials: 'include' }).then((r) => r.json())`);
    assert.ok(bState.reference);
    await parent.click('#delete-family-btn');
    await parent.waitFor('#family-delete-panel');
    await parent.type('#family-delete-phrase', 'DELETE MY FAMILY');

    // DS-I2: Cancel while family/delete/begin paused -> no passkey prompt, family stays alive.
    await withResponsePause(parent, '*family/delete/begin*', async ({ nextPaused, cont }) => {
      await parent.click('#confirm-family-delete');
      const req = await nextPaused();
      await parent.click('#cancel-family-delete');
      await parent.waitFor('#family-delete-panel', { gone: true });
      await cont(req);
      await sleep(100);
    }, { method: 'POST' });
    assert.ok(await parent.eval("Boolean(document.getElementById('dashboard-title'))"));

    const co = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/billing/checkout', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' }).then((r) => r.json())`);
    assert.ok(co.url);
    const pageObj = [...stripe.pages.values()][0];
    const sub = stripe.pay(pageObj.id, Date.now());
    sub.cancel_at_period_end = true;
    await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/billing/refresh', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' })`);

    await parent.click('#delete-family-btn');
    await parent.waitFor('#family-delete-panel');
    await parent.type('#family-delete-phrase', 'DELETE MY FAMILY');
    await parent.click('#confirm-family-delete');
    await parent.waitFor('#family-delete-billing-error');
    const refusalText = await parent.eval("document.getElementById('family-delete-billing-error').textContent");
    assert.match(refusalText, /scheduled to end/i);
    assert.ok(await parent.eval("Boolean(document.getElementById('goto-billing-link'))"));

    await parent.eval(`(() => {
      sessionStorage.setItem('gek_play_ref_v1:parent:${familyId}:g1', 'ref1');
      sessionStorage.setItem('gek_play_ref_v1:operator:op1:g1', 'keep-op');
      sessionStorage.setItem('gek_play_ref_v1:parent:otherfam:g1', 'keep-other');
      const origRemove = Storage.prototype.removeItem;
      window.__forceStorageError = true;
      Storage.prototype.removeItem = function(k) {
        if (window.__forceStorageError && k.startsWith('gek_lesson_v1:${familyId}.')) throw new DOMException('blocked', 'SecurityError');
        return origRemove.call(this, k);
      };
    })()`);

    sub.status = 'canceled';
    await parent.click('#confirm-family-delete');
    await parent.waitFor('#family-deleted-title');
    await parent.waitFor('#storage-purge-warning');
    const refs = await parent.eval(`({
      fam: sessionStorage.getItem('gek_play_ref_v1:parent:${familyId}:g1'),
      op: sessionStorage.getItem('gek_play_ref_v1:operator:op1:g1'),
      other: sessionStorage.getItem('gek_play_ref_v1:parent:otherfam:g1'),
    })`);
    assert.deepEqual(refs, { fam: null, op: 'keep-op', other: 'keep-other' });
    assert.deepEqual(await idbCountAll(parent, `${familyId}.${sam.id}`), { opsN: 0, sessN: 0, oldN: 0 });

    // DS-I5: Create fresh families in separate contexts and test dropped reply + truncated 200 JSON body on committed family/delete/finish.
    const signUpFreshFamily = async (label, tag) => {
      const ctx = (await cdp.send('Target.createBrowserContext')).browserContextId;
      const page = await openPage(label, ctx);
      await page.send('Page.bringToFront');
      await page.goto(`${server.siteOrigin}/#/signup`);
      await page.click('#signup-submit');
      await page.waitFor('#recovery-code');
      await page.click('#recovery-saved');
      await page.click('#recovery-continue');
      await page.waitFor('#dashboard-title');
      const me = await page.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/me', { credentials: 'include' }).then((r) => r.json())`);
      await page.eval(`sessionStorage.setItem('gek_play_ref_v1:parent:${me.family}:g1', ${JSON.stringify(tag)})`);
      await page.click('#delete-family-btn');
      await page.waitFor('#family-delete-panel');
      await page.type('#family-delete-phrase', 'DELETE MY FAMILY');
      return { page, family: me.family };
    };

    const { page: p2, family: fam2 } = await signUpFreshFamily('family2', 'preserve-uncertain');
    await withResponsePause(p2, '*family/delete/finish*', async ({ nextPaused, fail }) => {
      await p2.click('#confirm-family-delete');
      const fin = await nextPaused();
      assert.equal(await p2.eval("document.getElementById('cancel-family-delete').disabled"), true);
      assert.match(await p2.eval("document.getElementById('family-delete-status').textContent"), /Deleting family/i);
      await fail(fin, 'ConnectionReset');
    }, { method: 'POST' });
    await p2.waitFor('#family-delete-uncertain-title');
    assert.equal(await p2.eval("Boolean(document.getElementById('dashboard-title') || document.getElementById('confirm-family-delete'))"), false);
    assert.equal(await p2.eval(`sessionStorage.getItem('gek_play_ref_v1:parent:${fam2}:g1')`), 'preserve-uncertain');

    const { page: p3, family: fam3 } = await signUpFreshFamily('family3', 'preserve-bad-json');
    await withResponsePause(p3, '*family/delete/finish*', async ({ nextPaused, fulfill }) => {
      await p3.click('#confirm-family-delete');
      const fin = await nextPaused();
      await fulfill(fin, {
        responseCode: 200,
        headers: [
          { name: 'content-type', value: 'application/json' },
          { name: 'access-control-allow-origin', value: server.siteOrigin },
          { name: 'access-control-allow-credentials', value: 'true' },
        ],
        body: '{',
      });
    }, { method: 'POST' });
    await p3.waitFor('#family-delete-uncertain-title');
    assert.equal(await p3.eval("Boolean(document.getElementById('dashboard-title') || document.getElementById('confirm-family-delete'))"), false);
    assert.equal(await p3.eval(`sessionStorage.getItem('gek_play_ref_v1:parent:${fam3}:g1')`), 'preserve-bad-json');
  });

  console.log(`\nPASS: all ${steps.length} data-safety Chrome checks succeeded.`);
} finally {
  await Promise.allSettled(cleanups.map((fn) => fn()));
  if (browser) await browser.close();
}
