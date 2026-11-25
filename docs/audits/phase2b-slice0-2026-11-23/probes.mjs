// Independent Codex slice 0 audit probes. Synthetic families only; never opens the live data dir.
// Run from the GEK repository: node --test /path/to/probes.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.GEK_AUDIT_ROOT ?? process.cwd();
const out = process.env.GEK_AUDIT_OUTPUT ?? path.dirname(fileURLToPath(import.meta.url));
const use = (name) => import(pathToFileURL(path.join(root, name)));
const { memoryDatabase, DirectBrowser, gatedDatabase, waitForGate } = await use('tests/helpers/direct.mjs');
const { httpFamily, lessonCalls, PACK, P, DAY } = await use('tests/helpers/lesson-family.mjs');
const { setupFamily, parentLogin, approveAndSetPictures, PICTURES } = await use('tests/helpers/client.mjs');
const { SoftAuthenticator } = await use('tests/helpers/soft-authenticator.mjs');
const { importPackDrafts } = await use('api/src/learning.js');
const { launchChrome } = await use('tests/helpers/chrome.mjs');

function evidence(name, data) {
  writeFileSync(path.join(out, name + '.json'), JSON.stringify(data, null, 2) + '\n');
  console.log(name + ': ' + JSON.stringify(data));
}

async function direct() {
  const db = memoryDatabase();
  const clock = { t: Date.parse('2026-11-23T17:00:00Z') };
  const packDir = path.join(root, 'content/packs');
  assert.deepEqual(await importPackDrafts(db, readdirSync(packDir).map(name => ({ name, text: readFileSync(path.join(packDir, name), 'utf8') })), clock.t), []);
  const parent = new DirectBrowser(db, clock);
  const student = new DirectBrowser(db, clock);
  const passkey = new SoftAuthenticator();
  await setupFamily(parent, passkey);
  await approveAndSetPictures(parent);
  const { pack } = (await parent.get(`/api/parent/packs/${P}/1`)).json;
  assert.equal((await parent.post(`/api/parent/packs/${P}/1/approve`, { sha256: pack.sha256 })).status, 200);
  student.cookies.set('gek_d', parent.cookies.get('gek_d'));
  const signin = async () => {
    assert.equal((await parentLogin(parent, passkey)).status, 200);
    assert.equal((await student.post('/api/student/login', { pictures: PICTURES })).status, 200);
  };
  await signin();
  return { db, clock, signin, ...lessonCalls({ parent, student }) };
}

test('audit: retrying an acknowledged losing switch must not undo a later choice', async () => {
  const f = await direct();
  try {
    const learn = await f.start('learn'); const learnId = learn.json.session.id;
    const gate = gatedDatabase(f.db, statements => statements.some(s => s.sql.includes('INSERT INTO session_switch')));
    const slow = new DirectBrowser(gate.db, f.clock); slow.cookies = f.student.cookies;
    const a = { sessionId: randomUUID(), packId: PACK, stage: 'mastery', switchId: randomUUID(), setAside: learnId };
    const b = { sessionId: randomUUID(), packId: PACK, stage: 'mastery', switchId: randomUUID(), setAside: learnId };
    const pendingA = slow.post('/api/student/sessions', a);
    await waitForGate(gate);
    let resB;
    try { resB = await f.student.post('/api/student/sessions', b); } finally { gate.release(); }
    const resA = await pendingA;
    assert.equal(resB.status, 200);
    assert.equal(resA.status, 200);
    assert.equal(resA.json.session.id, resB.json.session.id);
    const back = await f.start('learn', { sessionId: learnId, setAside: resB.json.session.id, switchId: randomUUID() });
    assert.equal(back.status, 200);
    assert.equal((await f.lesson()).open.sessionId, learnId);
    const replay = await f.student.post('/api/student/sessions', a);
    const after = await f.lesson();
    evidence('loser-retry', { losingRequestStatus: resA.status, losingRequestReturned: resA.json.session.id,
      laterChoice: learnId, replayStatus: replay.status, replayState: replay.json.session?.state,
      openAfterReplay: after.open, checkTriesToday: after.check.triesToday });
    assert.equal(after.open.sessionId, learnId, 'an old acknowledged tap must not set Learn aside again');
  } finally { f.db.close(); }
});

test('audit: a delayed review start must not create another review after the due review is finished', async () => {
  const f = await direct();
  try {
    await f.play('mastery');
    f.clock.t += DAY; await f.signin(); await f.play('mastery');
    f.clock.t += DAY; await f.signin();
    assert.equal((await f.lesson()).check.action, 'start');
    const gate = gatedDatabase(f.db, statements => statements[0].sql.includes('INSERT INTO learning_session'));
    const slow = new DirectBrowser(gate.db, f.clock); slow.cookies = f.student.cookies;
    const delayedId = randomUUID();
    const pending = f.start('review', { sessionId: delayedId, switchId: randomUUID() }, slow);
    await waitForGate(gate);
    let result;
    try {
      await f.play('review');
      assert.equal((await f.lesson()).check.reason, 'review-not-due');
    } finally { gate.release(); }
    result = await pending;
    const scheduleBeforeExtra = { ...f.db.sqlite.prepare('SELECT * FROM review_schedule').get() };
    const created = f.db.sqlite.prepare('SELECT id, status, stage FROM learning_session WHERE id = ?').get(delayedId);
    if (created) await f.answerAll(delayedId);
    const scheduleAfterExtra = { ...f.db.sqlite.prepare('SELECT * FROM review_schedule').get() };
    evidence('review-race', { responseStatus: result.status, delayedSessionCreated: Boolean(created), scheduleBeforeExtra, scheduleAfterExtra,
      reviewCompletions: f.db.sqlite.prepare("SELECT COUNT(*) AS n FROM activity_log WHERE stage = 'review'").get().n });
    assert.equal(result.status, 409, 'the review is no longer due when this write is attempted');
    assert.equal(created, undefined);
  } finally { f.db.close(); }
});

async function chromeFamily(run) {
  const f = await httpFamily();
  let browser;
  try {
    browser = await launchChrome();
    const page = await browser.openPage('slice0-audit');
    const loadStudent = async () => {
      for (const [name, value] of f.student.cookies) {
        await page.send('Network.setCookie', { name, value, url: f.server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
      }
      await page.goto(f.server.siteOrigin + '/');
      await page.waitFor('#student-hello');
    };
    const shot = async name => {
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(path.join(out, name + '.png'), Buffer.from(data, 'base64'));
    };
    await run(f, page, loadStudent, shot);
  } finally { if (browser) await browser.close(); await f.stop(); }
}

test('audit: due and set-aside reviews stay reachable while optional lesson work is open', () => chromeFamily(async (f, page, load, shot) => {
  await f.play('mastery');
  await f.goToDay(1); await f.play('mastery');
  await f.goToDay(2);
  const learn = await f.start('learn'); const learnId = learn.json.session.id;
  await load();
  const dueState = await f.lesson();
  const dueButtons = await page.eval("[...document.querySelectorAll('.lesson-card button')].map(b => ({ text: b.textContent, stage: b.dataset.stage }))");
  await shot('review-due-hidden');
  const review = await f.start('review', { setAside: learnId, switchId: randomUUID() });
  assert.equal(review.status, 200);
  assert.equal((await f.start('learn', { sessionId: learnId, setAside: review.json.session.id, switchId: randomUUID() })).status, 200);
  await page.reload(); await page.waitFor('#student-hello');
  const asideState = await f.lesson();
  const asideButtons = await page.eval("[...document.querySelectorAll('.lesson-card button')].map(b => ({ text: b.textContent, stage: b.dataset.stage }))");
  await shot('review-aside-hidden');
  evidence('review-ui', { dueCheck: dueState.check, dueButtons, asideCheck: asideState.check, asideButtons });
  assert.ok(dueButtons.some(b => b.stage === 'review'), 'a due review needs an entry point without finishing optional Learn');
  assert.ok(asideButtons.some(b => b.stage === 'review'), 'set-aside review needs a resume entry point');
}));

test('audit: a failed queue flush must prevent switching, including storage-read failures', () => chromeFamily(async (f, page, load, shot) => {
  const learn = await f.start('learn'); const sid = learn.json.session.id;
  await load();
  const attemptId = randomUUID();
  const op = { opId: attemptId, kind: 'attempt', sessionId: sid,
    body: { attemptId, itemId: learn.json.items[0].id, answer: { seen: true }, clientAt: Date.now() }, local: {} };
  await page.eval(`localStorage.setItem('gek_outbox_v1', ${JSON.stringify(JSON.stringify([op]))})`);
  await page.send('Network.setBlockedURLs', { urls: ['*api/student/sessions/*/attempts'] });
  await page.click('.check-go');
  await page.waitForText('#home-error', /still waiting to be saved/);
  const blocked = await f.lesson();
  assert.equal(blocked.open.sessionId, sid);
  assert.equal(blocked.check.triesToday, 0);
  await page.send('Network.setBlockedURLs', { urls: [] });
  // The same queue still contains an unsent answer, but storage becomes unreadable before the tap.
  await page.eval("window.__auditGet = Storage.prototype.getItem; Storage.prototype.getItem = function(k) { if (k === 'gek_outbox_v1') throw new DOMException('storage unavailable', 'SecurityError'); return window.__auditGet.call(this, k); }");
  await page.click('.check-go');
  await page.waitFor('.lesson[data-stage="mastery"], #home-error:not(:empty)');
  // Wait for the async start request to settle, whether the correct refusal or current bug occurs.
  for (let i = 0; i < 30; i++) {
    if (await page.eval("Boolean(document.querySelector('.lesson[data-stage=mastery]'))")) break;
    await new Promise(r => setTimeout(r, 50));
  }
  const after = await f.lesson();
  const detail = await f.detail(sid);
  const stillQueued = await page.eval("JSON.parse(window.__auditGet.call(localStorage, 'gek_outbox_v1')).length");
  evidence('flush-storage', { networkFailureBlockedSwitch: blocked.open.sessionId === sid,
    afterStorageFailure: { openStage: after.open.stage, checkTriesToday: after.check.triesToday, setAside: after.setAside },
    queuedAnswers: stillQueued, savedLearnAttempts: detail.attempts?.length ?? null });
  await shot('flush-storage-switch');
  assert.equal(after.open.sessionId, sid, 'a queue that cannot be read is not a successfully flushed queue');
  assert.equal(after.check.triesToday, 0);
}));
