#!/usr/bin/env node
// The question repair across a real restart (docs/QUESTION_SENSE_REPAIR.md, checks S4 to S6, and
// Codex's requirements in docs/QUESTION_SENSE_REPAIR_REVIEW_2.md).
//
// A server running the code from BEFORE the repair (the three files kept in
// tests/fixtures/before-question-repair, put into a copy of the application) serves a family.
// Their work is left in every state that matters. That server is stopped and the server of TODAY
// is started on the same addresses and the same data. Nothing that existed may have changed;
// everything created afterwards must be corrected.
//
//   node tests/browser/question-sense.e2e.mjs [--headed]
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { ROOT, runServer, sleep } from '../helpers/server.mjs';
import { Browser, openSignup, parentLogin, studentLogin } from '../helpers/client.mjs';
import { httpFamily, PACK, P, right, wrong } from '../helpers/lesson-family.mjs';
import { lessonPage } from '../helpers/lesson-page.mjs';
import { waitingCount } from '../helpers/queue-page.mjs';
import { senseProblems } from '../../tools/lib/question-sense.mjs';
import { CORRECTED_SEED_MARK } from '../../api/src/generators.js';
import { materializeStage } from '../../api/src/packs.js';

requireChrome();
const { steps, step } = stepRunner();
const BEFORE = path.join(ROOT, 'tests', 'fixtures', 'before-question-repair');
const scratch = [];
const temp = (name) => { const dir = mkdtempSync(path.join(tmpdir(), `gek-test-${name}-`)); scratch.push(dir); return dir; };
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

// The application as it was before the repair: today's files with the three old ones put back.
const oldRoot = temp('old-code');
for (const entry of ['api', 'tools', 'content', 'site', 'publish', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(oldRoot, entry), { recursive: true });
for (const file of ['generators.js', 'learning-start.js', 'library.js', 'packs.js']) cpSync(path.join(BEFORE, file), path.join(oldRoot, 'api', 'src', file));

// The real lesson with ranges in which a faulty question is likely, so the test meets one. Both
// the old and the new rules accept these ranges.
const packDir = temp('packs');
const pack = JSON.parse(readFileSync(path.join(ROOT, 'content', 'packs', 'math-MA.2.NSO.1.1-v1.json'), 'utf8'));
const entry = (generator, min, max, count) => ({ generator, version: 1, params: { min, max }, count });
pack.stages.practice.generators = [entry('expanded-to-standard', 0, 130, 10), entry('blocks-to-standard', 0, 60, 1), entry('standard-to-expanded', 100, 230, 2), entry('standard-to-word', 0, 130, 1)];
pack.stages.mastery.generators = [entry('expanded-to-standard', 0, 130, 6), entry('blocks-to-standard', 0, 60, 2), entry('standard-to-expanded', 100, 230, 2)];
writeFileSync(path.join(packDir, 'lesson.json'), JSON.stringify(pack));

const dataDir = temp('data');
const ask = (who, stage, extra = {}) => who.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage, ...extra });
const send = (who, sid, itemId, answer, attemptId = randomUUID()) => who.post(`/api/student/sessions/${sid}/attempts`, { attemptId, itemId, answer, clientAt: Date.now() });
const good = (res, what) => { assert.equal(res.status, 200, `${what}: ${res.status} ${JSON.stringify(res.json)}`); return res.json; };
async function play(who, stage) {
  const started = good(await ask(who, stage), `start ${stage}`);
  for (const item of started.items) good(await send(who, started.session.id, item.id, right(item)), `answer ${item.id}`);
  good(await who.post(`/api/student/sessions/${started.session.id}/complete`, {}), `finish ${stage}`);
}
const seeds = () => {
  const db = new DatabaseSync(path.join(dataDir, 'gek.sqlite'), { readOnly: true });
  try { return Object.fromEntries(db.prepare('SELECT id, seed FROM learning_session').all().map((r) => [r.id, r.seed])); } finally { db.close(); }
};
/** What is on the question screen, read as a child sees it. */
const onScreen = (page) => page.eval(`({ prompt: document.querySelector('#prompt')?.textContent ?? '',
  options: [...document.querySelectorAll('#choices button')].map((b) => b.textContent),
  blocks: document.querySelector('svg.base-ten') ? document.querySelectorAll('svg.base-ten rect').length : null })`);
function screenProblems({ prompt, options, blocks }) {
  const problems = [];
  if (/^What number is \d+\?$/.test(prompt)) problems.push(`shows its own answer: ${prompt}`);
  const m = /^Which one shows (\d+) in expanded form\?$/.exec(prompt);
  if (m && options.includes(m[1])) problems.push(`a choice only repeats the number: ${prompt}`);
  if (blocks === 0) problems.push('an empty picture');
  if (new Set(options).size !== options.length) problems.push('two choices read the same');
  return problems;
}

let browser;
let server;
let failed = false;
try {
  const sitePort = await freePort();
  const apiPort = await freePort();
  const args = ['--site-port', String(sitePort), '--api-port', String(apiPort), '--data', dataDir];
  const env = { GEK_TEST_PACK_DIR: packDir };
  server = await runServer({ root: oldRoot, args, env });
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\n`);

  await openSignup(new Browser(server));
  const family = await httpFamily({ server, children: ['Ada', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'] });
  // One sign-in per computer: each child gets an approved computer of their own, so that all of
  // them stay signed in at once.
  const kids = [];
  for (const [i, id] of family.children.entries()) {
    const desk = new Browser(server);
    assert.equal((await parentLogin(desk, family.passkey)).status, 200);
    good(await desk.post('/api/parent/devices/approve', { label: `Computer ${i + 1}` }), 'approve a computer');
    const who = new Browser(server);
    who.cookies.set('gek_d', desk.cookies.get('gek_d'));
    who.childId = id;
    assert.equal((await studentLogin(who, id)).status, 200);
    kids.push(who);
  }
  const detail = (sid, who) => family.detail(sid, who);
  const state = {};
  const asChild = async (page, who) => {
    for (const [name, value] of who.cookies) await page.send('Network.setCookie', { name, value, url: server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
    await page.goto(`${server.siteOrigin}/`);
    await page.waitFor('#student-hello');
  };

  await step('before the repair: a child is part-way through Practice with a faulty question next, and the tab is left open on it', async () => {
    // Children start Practice until one of them has been given a faulty question.
    for (const who of kids) {
      await play(who, 'learn');
      await play(who, 'guided');
      const started = good(await ask(who, 'practice'), 'start practice');
      const k = started.items.findIndex((item) => senseProblems(item).length > 0);
      state.used = (state.used ?? 0) + 1;
      if (k === -1) continue;
      Object.assign(state, { T: who, sidT: started.session.id, itemsT: started.items, k });
      break;
    }
    assert.ok(state.T, 'the old code gave some child a faulty question (with these ranges it nearly always does)');
    for (const item of state.itemsT.slice(0, state.k)) good(await send(state.T, state.sidT, item.id, right(item)), 'an earlier answer');
    state.pageT = await openPage('old-tab');
    await asChild(state.pageT, state.T);
    await state.pageT.click('.lesson-go[data-action="resume"]');
    await state.pageT.waitFor('#prompt');
    assert.equal(await state.pageT.text('#prompt'), state.itemsT[state.k].prompt, 'the open tab shows the faulty question');
    assert.notDeepEqual(screenProblems(await onScreen(state.pageT)), [], 'and it is faulty as a child sees it');
  });

  await step('before the repair: a finished Practice with a wrong first try on a typed answer and on a choice, and Practice set aside for a check', async () => {
    const rest = kids.slice(state.used);
    assert.ok(rest.length >= 3, 'children are left for the other cases');
    const [R, S, N] = rest;
    Object.assign(state, { R, S, N });
    // R: a finished step whose record must read the same afterwards.
    await play(R, 'learn'); await play(R, 'guided');
    const r = good(await ask(R, 'practice'), 'R practice');
    const typed = r.items.find((i) => i.type === 'number-entry');
    const choice = r.items.find((i) => i.type === 'choice');
    state.repeat = { sid: r.session.id, itemId: typed.id, answer: wrong(typed), attemptId: randomUUID() };
    good(await send(R, r.session.id, typed.id, state.repeat.answer, state.repeat.attemptId), 'a wrong typed answer');
    good(await send(R, r.session.id, choice.id, wrong(choice)), 'a wrong choice');
    for (const item of r.items) good(await send(R, r.session.id, item.id, right(item)), 'a right answer');
    good(await R.post(`/api/student/sessions/${r.session.id}/complete`, {}), 'finish');
    state.sidR = r.session.id;
    state.recordR = await detail(state.sidR, R);
    assert.equal(state.recordR.attempts.length, r.items.length + 2);
    // S: Practice with one answer, set aside for the check.
    await play(S, 'learn'); await play(S, 'guided');
    const s = good(await ask(S, 'practice'), 'S practice');
    good(await send(S, s.session.id, s.items[0].id, right(s.items[0])), 'one answer');
    const check = good(await ask(S, 'mastery', { switchId: randomUUID(), setAside: s.session.id }), 'S starts the check');
    Object.assign(state, { sidS: s.session.id, itemsS: s.items, checkS: check.session.id, recordS: await detail(s.session.id, S) });
    state.recordT = await detail(state.sidT, state.T);
    state.previewBefore = good(await family.parent.get(`/api/parent/library/${P}/1`), 'preview').preview;
  });

  await step('the server is stopped; the child answers the faulty question in the open tab, and the answer waits on the computer', async () => {
    server.child.kill('SIGTERM');
    await server.exited;
    state.seedsBefore = seeds();
    assert.ok(Object.values(state.seedsBefore).every((seed) => /^[A-Za-z0-9_-]{12}$/.test(seed)), 'every session so far has an old, unmarked seed');
    await lessonPage(state.pageT).answer();
    for (let i = 0; i < 100 && (await waitingCount(state.pageT)) !== 1; i += 1) await sleep(50);
    assert.equal(await waitingCount(state.pageT), 1, 'one answer waits; the server never received it');
  });

  await step('S4: the repaired server starts on the same data; the waiting answer is sent and marked against the question the child saw', async () => {
    server = await runServer({ args, env });
    assert.equal(server.siteOrigin, family.server.siteOrigin, 'the same address as before');
    await state.pageT.reload();
    let record;
    for (let i = 0; i < 100; i += 1) {
      record = await detail(state.sidT, state.T);
      if (record.attempts.length === state.k + 1) break;
      await sleep(100);
    }
    const item = state.itemsT[state.k];
    const attempt = record.attempts.find((a) => a.itemId === item.id);
    assert.ok(attempt, 'the answer kept while the server was away has arrived');
    assert.deepEqual([attempt.correct, attempt.tryNumber, attempt.scoreBearing], [true, 1, true], 'right, first try, counted');
    assert.deepEqual(record.items, state.recordT.items, 'and the step still holds the questions it had, the faulty one included');
    assert.equal(await waitingCount(state.pageT), 0);
  });

  await step('S4: returning to the open step, and to the step that was set aside, gives the same questions', async () => {
    const back = good(await state.T.post('/api/student/sessions', { sessionId: state.sidT, packId: PACK, stage: 'practice' }), 'T returns');
    assert.deepEqual(back.items, state.itemsT);
    const aside = good(await ask(state.S, 'practice', { sessionId: state.sidS, switchId: randomUUID(), setAside: state.checkS }), 'S returns to the step set aside');
    assert.deepEqual(aside.items, state.itemsS);
    assert.equal(aside.attempts.length, 1);
    assert.deepEqual((await detail(state.sidS, state.S)).items, state.recordS.items);
  });

  await step('S4/S5: an answer sent twice returns the stored mark, and the finished record reads exactly as before', async () => {
    const { sid, itemId, answer, attemptId } = state.repeat;
    const again = good(await send(state.R, sid, itemId, answer, attemptId), 'the same answer again');
    assert.equal(again.attempt?.correct ?? again.correct, false, 'the stored mark: it was wrong');
    assert.deepEqual(await detail(state.sidR, state.R), state.recordR, 'questions, answers given, expected answers and marks, typed and chosen, wrong tries and second tries');
  });

  await step('a step created after the repair has a marked seed the browser cannot choose, sensible questions, and no answers in a check', async () => {
    const { N, R } = state;
    await play(N, 'learn'); await play(N, 'guided');
    const fresh = good(await ask(N, 'practice', { seed: 'AAAAAAAAAAAA' }), 'N practice');
    const check = good(await ask(R, 'mastery'), 'R starts a check');
    assert.doesNotMatch(JSON.stringify(check.items), /"answer"|"hint"|"equals"/, 'a check carries no answers or hints to the browser');
    for (const sid of [fresh.session.id, check.session.id]) {
      for (const item of (await detail(sid, sid === check.session.id ? R : N)).items) assert.deepEqual(senseProblems(item), [], item.prompt);
    }
    const now = seeds();
    for (const [id, seed] of Object.entries(state.seedsBefore)) assert.equal(now[id], seed, 'no existing session had its seed rewritten');
    for (const sid of [fresh.session.id, check.session.id]) {
      assert.ok(now[sid].startsWith(CORRECTED_SEED_MARK), `a new session is marked: ${now[sid]}`);
      assert.match(now[sid].slice(CORRECTED_SEED_MARK.length), /^[A-Za-z0-9_-]{12}$/, 'the rest is the server\'s own random seed');
    }
    state.sidN = fresh.session.id;
  });

  await step('the preview a parent reads shows the corrected questions', async () => {
    const preview = good(await family.parent.get(`/api/parent/library/${P}/1`), 'preview').preview;
    for (const stage of ['practice', 'mastery', 'review']) {
      const expected = materializeStage(pack, stage, `${CORRECTED_SEED_MARK}preview`).map(({ generator, ...item }) => ({ ...item, generated: Boolean(generator) }));
      assert.deepEqual(preview[stage].items, JSON.parse(JSON.stringify(expected)), stage);
      for (const item of preview[stage].items) assert.deepEqual(senseProblems(item), [], item.prompt);
    }
    assert.notDeepEqual(preview.practice.items, state.previewBefore.practice.items, 'it differs from the preview the old code gave for these ranges');
  });

  await step('S6: in Chrome a child works through a new Practice and a new check; no question on the screen is faulty', async () => {
    const page = await openPage('new-work');
    const L = lessonPage(page);
    await asChild(page, state.N);
    const seen = [];
    const work = async (stage, total) => {
      for (let n = 1; n <= total; n += 1) {
        await L.atQuestion(n, total);
        const screen = await onScreen(page);
        assert.deepEqual(screenProblems(screen), [], `${stage} question ${n}`);
        seen.push(screen.prompt);
        await L.answer();
        await page.waitFor('#next');
        await L.next();
      }
      await page.waitFor('#stage-done');
      await page.click('#stage-continue');
      await page.waitFor('#student-hello');
    };
    await page.click('.lesson-go[data-action="resume"]');
    await page.waitFor('.lesson[data-stage="practice"]');
    await work('practice', 14);
    await page.click('.lesson-card .lesson-go');   // with the lesson steps done, the next thing offered is the check
    await page.waitFor('.lesson[data-stage="mastery"]');
    await work('mastery', 10);
    assert.equal(seen.length, 24);
    assert.deepEqual(page.problems, []);
  });

  console.log(`\nQuestion-repair browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nQuestion-repair browser check FAILED: ${err.stack ?? err}`);
} finally {
  if (browser) await browser.close();
  if (server) await server.stop();
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(failed ? 1 : 0);
