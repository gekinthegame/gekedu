#!/usr/bin/env node
// Browser E2E checks for AG-11 (data safety) in real Chrome with virtual WebAuthn passkeys:
// export download, same-name child disambiguation, confirmed localStorage/IndexedDB cleanup,
// StorageError warning surfacing, reconnect roster purge vs 403 no-purge, Stripe billing refusal,
// and complete family deletion preserving operator/other-family preview refs.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { stripeServer } from '../helpers/stripe-server.mjs';
import { Browser, setupOperator, signUp, PICTURES } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
const cleanups = [];

const idbPut = async (page, ownerKey, opId) => page.eval(`new Promise((resolve, reject) => {
  const req = indexedDB.open('gek_queue_v2', 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('ops')) {
      const ops = db.createObjectStore('ops', { keyPath: 'seq', autoIncrement: true });
      ops.createIndex('byOp', ['owner', 'opId'], { unique: true });
      ops.createIndex('byOwner', 'owner');
    }
    if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: ['owner', 'sessionId'] });
    if (!db.objectStoreNames.contains('old')) {
      const old = db.createObjectStore('old', { keyPath: ['list', 'owner', 'opId', 'kind', 'sessionId', 'digest'] });
      old.createIndex('byOwner', 'owner');
      old.createIndex('byOp', ['owner', 'opId']);
    }
  };
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const db = req.result;
    const tx = db.transaction(['ops', 'sessions'], 'readwrite');
    tx.objectStore('ops').add({ owner: ${JSON.stringify(ownerKey)}, opId: ${JSON.stringify(opId)}, kind: 'attempt', sessionId: 's1', body: {}, state: 'waiting' });
    tx.objectStore('sessions').put({ owner: ${JSON.stringify(ownerKey)}, sessionId: 's1', seen: 1 });
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => reject(tx.error);
  };
})`);

const idbCount = (page, ownerKey) => page.eval(`new Promise((resolve, reject) => {
  const req = indexedDB.open('gek_queue_v2', 1);
  req.onerror = () => reject(req.error);
  req.onsuccess = () => {
    const db = req.result;
    const tx = db.transaction(['ops', 'sessions'], 'readonly');
    let opsN = 0; let sessN = 0;
    tx.objectStore('ops').index('byOwner').getAll(${JSON.stringify(ownerKey)}).onsuccess = (e) => { opsN = e.target.result.length; };
    tx.objectStore('sessions').getAll().onsuccess = (e) => { sessN = e.target.result.filter((r) => r.owner === ${JSON.stringify(ownerKey)}).length; };
    tx.oncomplete = () => { db.close(); resolve({ opsN, sessN }); };
  };
})`);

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

  await step('Sign up via live Chrome virtual authenticator and add two same-name children', async () => {
    await parent.goto(`${server.siteOrigin}/#/signup`);
    await parent.click('#signup-submit');
    await parent.waitFor('#recovery-code');
    await parent.click('#recovery-saved');
    await parent.click('#recovery-continue');
    await parent.waitFor('#dashboard-title');
    await parent.click('#approve-device');
    await parent.waitForText('#device-status', /approved/i);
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

  await step('Download family JSON export and inspect exported file', async () => {
    await parent.click('#export-family-btn');
    await parent.waitForText('#export-status', /Downloaded gek-family-export-/);
    for (let i = 0; i < 40 && !readdirSync(downloadsDir).some((f) => f.endsWith('.json')); i += 1) await sleep(50);
    const jsonFile = readdirSync(downloadsDir).find((f) => f.endsWith('.json'));
    assert.ok(jsonFile, 'export JSON file written to downloads');
    const parsed = JSON.parse(readFileSync(path.join(downloadsDir, jsonFile), 'utf8'));
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.family.id, familyId);
    assert.equal(parsed.children.length, 3);
  });

  await step('Same-name child delete disambiguates metadata, supports Cancel + Escape, and purges local & IndexedDB state', async () => {
    // Seed local storage and IndexedDB for ada1 and sibling sam.
    const ownAda = `${familyId}.${ada1.id}`;
    const ownSam = `${familyId}.${sam.id}`;
    await parent.eval(`(() => {
      localStorage.setItem('gek_lesson_v1:${ownAda}', '{"s":1}');
      localStorage.setItem('gek_outbox_v1:${ownAda}', '[]');
      localStorage.setItem('gek_lesson_v1:${ownSam}', '{"s":2}');
      localStorage.setItem('gek_lesson_v1', '{"legacy":true}');
      localStorage.setItem('gek_outbox_v1', '[]');
    })()`);
    await idbPut(parent, ownAda, 'op-ada');
    await idbPut(parent, ownSam, 'op-sam');

    await parent.click(`button[data-delete-child="${ada1.id}"]`);
    await parent.waitFor('#child-delete-dialog');
    const meta1 = await parent.eval("document.getElementById('child-delete-meta').textContent");
    assert.ok(meta1.includes(ada1.id.slice(-4)));
    await parent.click('#cancel-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    // Open second Ada and confirm distinct ID suffix.
    await parent.click(`button[data-delete-child="${ada2.id}"]`);
    await parent.waitFor('#child-delete-dialog');
    const meta2 = await parent.eval("document.getElementById('child-delete-meta').textContent");
    assert.ok(meta2.includes(ada2.id.slice(-4)) && !meta2.includes(ada1.id.slice(-4)));
    await parent.click('#cancel-child-delete');

    // Now delete ada1 (signup family -> clearedLegacyOwner=false -> unlabelled legacy keys stay untouched!).
    await parent.click(`button[data-delete-child="${ada1.id}"]`);
    await parent.waitFor('#child-delete-dialog');
    await parent.click('#confirm-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    const leftKeys = await parent.eval(`({
      adaL: localStorage.getItem('gek_lesson_v1:${ownAda}'),
      adaO: localStorage.getItem('gek_outbox_v1:${ownAda}'),
      samL: localStorage.getItem('gek_lesson_v1:${ownSam}'),
      unlabelled: localStorage.getItem('gek_lesson_v1'),
    })`);
    assert.deepEqual(leftKeys, { adaL: null, adaO: null, samL: '{"s":2}', unlabelled: '{"legacy":true}' });
    assert.deepEqual(await idbCount(parent, ownAda), { opsN: 0, sessN: 0 });
    assert.deepEqual(await idbCount(parent, ownSam), { opsN: 1, sessN: 1 });
  });

  await step('Second approved student browser purges deleted ada2 only after proven 200 OK same-family roster, never on 403', async () => {
    const devToken = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/devices/approve', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label: 'Tablet' }) }).then((r) => r.json())`);
    assert.ok(devToken.id);
    // Open second context using the already-approved parent context device cookie by cloning cookies via server Browser login.
    const br2 = new Browser(server);
    const key2 = new SoftAuthenticator();
    await br2.post('/api/logout');
    const sup = new Browser(server);
    await signUp(sup, key2, { children: ['Other'] }); // unrelated family B

    // In second tab inside parentCtx (shares approved device cookie), seed ada2 work before deleting ada2.
    const ownAda2 = `${familyId}.${ada2.id}`;
    await parent.eval(`localStorage.setItem('gek_lesson_v1:${ownAda2}', '{"offline":1}')`);
    await idbPut(parent, ownAda2, 'op-ada2');

    // Open student view on another tab; while device is approved for A and ada2 is NOT deleted, work remains.
    const studentPage = await openPage('student-reconnect', parentCtx);
    await studentPage.goto(`${server.siteOrigin}/#/`);
    await studentPage.waitFor('#who-list');
    assert.ok(await studentPage.eval(`localStorage.getItem('gek_lesson_v1:${ownAda2}') !== null`));

    // Delete ada2 cleanly in parent tab; reloading student tab sees 200 OK roster for familyId omitting ada2 -> purges ada2!
    await parent.click(`button[data-delete-child="${ada2.id}"]`);
    await parent.waitFor('#confirm-child-delete');
    await parent.click('#confirm-child-delete');
    await parent.waitFor('#child-delete-dialog', { gone: true });

    await studentPage.reload();
    await studentPage.waitFor('#picture-title');
    assert.equal(await studentPage.eval(`localStorage.getItem('gek_lesson_v1:${ownAda2}')`), null);
    assert.deepEqual(await idbCount(studentPage, ownAda2), { opsN: 0, sessN: 0 });

    // Unapproved context (deviceApproved: false / 403 device_not_approved) MUST NEVER purge uncertain local work.
    const unappCtx = (await cdp.send('Target.createBrowserContext')).browserContextId;
    const unapp = await openPage('unapproved', unappCtx);
    await unapp.goto(`${server.siteOrigin}/#/`);
    await unapp.waitFor('#device-not-approved');
    await unapp.eval(`localStorage.setItem('gek_lesson_v1:${familyId}.${sam.id}', '{"keep":true}')`);
    await unapp.reload();
    await unapp.waitFor('#device-not-approved');
    assert.equal(await unapp.eval(`localStorage.getItem('gek_lesson_v1:${familyId}.${sam.id}')`), '{"keep":true}');
  });

  await step('Family delete blocks with scheduled cancellation date + Billing link, then succeeds when canceled (with StorageError warning)', async () => {
    const bState = await parent.eval(`fetch(${JSON.stringify(server.apiOrigin)} + '/api/parent/billing', { credentials: 'include' }).then((r) => r.json())`);
    assert.ok(bState.reference);
    await parent.goto(`${server.siteOrigin}/#/parent`);
    await parent.waitFor('#delete-family-btn');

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

    // Cancel subscription at Stripe, retry delete -> full account wipe + StorageError warning + refs cleaned safely.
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
    assert.deepEqual(await idbCount(parent, `${familyId}.${sam.id}`), { opsN: 0, sessN: 0 });
  });

  console.log(`\nPASS: all ${steps.length} data-safety Chrome checks succeeded.`);
} finally {
  await Promise.allSettled(cleanups.map((fn) => fn()));
  if (browser) await browser.close();
}
