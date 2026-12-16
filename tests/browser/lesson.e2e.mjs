#!/usr/bin/env node
// Browser check for Phase 2a (docs/PHASE_2A.md checks C1, C9, C10, C11, C12): real Chrome plays one
// whole lesson against the real server: review and approval by the parent, Learn, guided practice,
// practice, and a mastery check, with a wrong-then-right retry, a reload, "Stop for now", the
// server becoming unreachable, and browser storage failing.
//
//   node tests/browser/lesson.e2e.mjs [--shots <folder>] [--headed]
//
// This is automated browser evidence with a synthetic family. It is not a child using the lesson.
import assert from 'node:assert/strict';
import { runServer } from '../helpers/server.mjs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { lessonPage, operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';

const PICTURES = ['sun', 'cat', 'rocket', 'apple'];
const STUDENT = 'Rosa';

/** The signed-in child's own queue of waiting answers in this browser's storage. */
import { waitingCount, blockQueue, unblockQueue } from '../helpers/queue-page.mjs';
requireChrome();
const { steps, step } = stepRunner();
const server = await runServer();
let browser;
let failed = false;
try {
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\nSite: ${server.siteOrigin}  API: ${server.apiOrigin}\n`);
  const page = await openPage('laptop');
  const apiPort = new URL(server.apiOrigin).port;
  const serverReachable = (yes) => page.send('Network.setBlockedURLs', { urls: yes ? [] : [`*:${apiPort}/*`] });
  const { where, atQuestion, answer, next, startStage, stageDone } = lessonPage(page);

  await step('the parent sets up, approves this computer, and chooses the pictures', async () => {
    // The operator (on a page of its own) turns sign-up on; then the parent creates the family.
    await operatorOpensSignup(await openPage('operator'), server);
    await page.send('Page.bringToFront');
    await familySignsUp(page, server, STUDENT, PICTURES);
  });

  await step('the parent finds the released lesson in the library, sees every answer, and approves it for the child', async () => {
    await page.waitFor('#library-list li');
    assert.match(await page.text('#no-packs'), /No lessons yet/);
    assert.match(await page.text('#library-list li'), /Read and write numbers to 1,000 — math\/MA\.2\.NSO\.1\.1, version 1/);
    await page.click('.library-preview');
    await page.waitFor('#preview-title');
    assert.match(await page.text('#preview-state'), /Released to the library\. Not approved for any of your children/);
    const text = await page.eval('document.body.innerText');
    for (const expected of ['Learn', 'Guided practice', 'Practice', 'Mastery check (pass mark 80% of first tries)', 'Review (pass mark 80% of first tries)', 'Answer: 234', 'Answer: 517', 'sample; the numbers change each time']) {
      assert.ok(text.includes(expected), `preview shows "${expected}"`);
    }
    assert.equal(await page.eval("document.querySelectorAll('[data-preview-stage=\"mastery\"] .preview-item').length"), 10);
    // The preview shows the real drawings (audit finding P2A-3), not only a description of them.
    const drawings = await page.eval(`[...document.querySelectorAll('.preview-item .preview-visual')].map((v) => ({
      said: Number(/showing (\\d+)/.exec(v.textContent)[1]),
      drawn: ['flat', 'rod', 'one'].map((c) => v.querySelectorAll('svg.base-ten rect.' + c).length),
      width: v.querySelector('svg.base-ten')?.getBoundingClientRect().width ?? 0,
    }))`);
    assert.ok(drawings.length >= 5, `the preview has pictures (${drawings.length})`);
    assert.equal(await page.eval("[...document.querySelectorAll('.preview-item')].filter((i) => /Picture: base-ten/.test(i.textContent) && !i.querySelector('svg.base-ten')).length"), 0, 'no picture is only described');
    for (const d of drawings) {
      assert.equal(d.drawn[0] + d.drawn[1] + d.drawn[2], d.said, `the drawing for ${d.said} has that many unit squares`);
      assert.ok(d.width > 20, 'the drawing is visible');
    }
    await page.shot('10-parent-preview');
    await page.click('#approve-pack');
    // The last step lists the child, the lesson, its version and the start of its hash.
    await page.waitFor('#approve-confirmed');
    assert.match(await page.text('#approve-confirm li'), new RegExp(`${STUDENT}: Read and write numbers to 1,000 — math/MA\\.2\\.NSO\\.1\\.1, version 1, [0-9a-f]{12}$`));
    await page.click('#approve-confirmed');
    await page.waitFor('#pack-list li[data-state="approved"]');
    assert.match(await page.text('#pack-list .lesson-child'), new RegExp(`${STUDENT}: approved`));
    assert.match(await page.text('#no-library'), /Nothing new in the library/);
  });

  await step('the student signs in and finds the lesson waiting at Learn', async () => {
    await page.click('#to-student');
    await page.waitFor('#picture-title');
    await page.tapPictures(PICTURES);
    await page.waitForText('#student-hello', new RegExp(`Hello, ${STUDENT}!`));
    assert.match(await page.text('.lesson-card'), /Read and write numbers to 1,000Next: Learn\.Start/);
    assert.deepEqual(await page.eval('Object.keys(localStorage).sort()'), ['gek_identity_v1', 'gek_operator_until_v1', 'gek_parent_until_v1', 'gek_signin_v1'], 'before a lesson starts, this computer holds only who is signed in (opaque ids, no name), until when the parent and the operator were (an opaque id and a time each) and the random value that changes at each sign-in');
    assert.match(await page.eval("localStorage.getItem('gek_signin_v1')"), /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    assert.equal((await page.eval("localStorage.getItem('gek_identity_v1')")).includes(STUDENT), false);
    await page.shot('11-student-home');
  });

  await step('Learn: four screens, one idea each, with a replay button', async () => {
    await startStage('learn');
    for (let i = 1; i <= 4; i += 1) {
      await atQuestion(i, 4);
      await page.waitFor('#explain-text');
      assert.equal(await page.text('#hear-again'), 'Hear it');
      if (i === 1) {
        assert.equal(await page.text('#prompt'), 'One number, three ways to write it');
        assert.deepEqual(await page.eval("['flat','rod','one'].map((c) => document.querySelectorAll('svg.base-ten rect.' + c).length)"), [400, 60, 2]);
        await page.shot('12-learn');
      }
      await next();
    }
    await stageDone(/You finished: Learn/);
  });

  await step('guided practice: a wrong answer shows the hint, the retry is right, and both are kept (C9)', async () => {
    await startStage('guided');
    await atQuestion(1, 5);
    assert.equal(await page.text('#prompt'), 'What number is 200 + 30 + 4?');
    await answer({ right: false });
    await page.waitForText('#feedback-retry', /Not yet/);
    assert.match(await page.text('#hint'), /200 gives the hundreds digit/);
    assert.equal(await page.text('#next'), null, 'cannot move on yet');
    await page.shot('13-guided-retry');
    await answer();
    await page.waitForText('#feedback-right', /that is right/);
    await page.waitForText('#save-status', /^Saved\.$/);
    await next();
    await atQuestion(2, 5);
    await answer();
    await page.waitFor('#feedback-right');
    await next();
    await atQuestion(3, 5);
  });

  await step('reload and "Stop for now" both come back to the same question with earlier work kept (C10)', async () => {
    const sessionId = await page.eval("document.querySelector('.lesson').dataset.session");
    await page.reload();
    await page.waitFor('.lesson-go[data-action="resume"]');
    assert.match(await page.text('.lesson-card'), /You are in the middle of: Practice together\.Keep going/);
    await page.click('.lesson-go[data-action="resume"]');
    await atQuestion(3, 5);
    assert.equal(await page.eval("document.querySelector('.lesson').dataset.session"), sessionId, 'the same sitting, not a new one');

    await answer({ right: false });
    await page.waitFor('#feedback-retry');
    await page.click('#stop-for-now');
    await page.waitFor('.lesson-go[data-action="resume"]');
    await page.click('.lesson-go[data-action="resume"]');
    await atQuestion(3, 5);
    assert.match(await page.text('#feedback-retry'), /You have tried this once/, 'the earlier wrong try is remembered');
    await answer();
    await page.waitFor('#feedback-right');
    await next();
    for (const n of [4, 5]) { await atQuestion(n, 5); await answer(); await page.waitFor('#feedback-right'); await next(); }
    await stageDone(/You finished: Practice together/);
  });

  await step('practice with the server unreachable: answers wait on this computer and the page says so (C11)', async () => {
    await startStage('practice');
    await atQuestion(1, 8);
    await answer();
    await page.waitForText('#save-status', /^Saved\.$/);
    await next();

    await serverReachable(false);
    await atQuestion(2, 8);
    await answer();
    await page.waitFor('#feedback-right');
    await page.waitForText('#save-status', /^Not saved yet: 1 answer is kept on this computer/);
    assert.equal(/Saved\./.test(await page.text('#save-status')), false, 'no false "Saved" while offline');
    await next();
    await atQuestion(3, 8);
    await answer({ right: false });
    await page.waitFor('#feedback-retry');
    await page.waitForText('#save-status', /^Not saved yet: 2 answers are kept/);
    await page.shot('14-offline-waiting');

    // Reloading while the server is still unreachable keeps the work.
    await page.reload();
    await page.waitFor('#offline-title');
    assert.match(await page.text('#waiting-note'), /^2 answers are kept on this computer and not saved yet/);
    await page.click('#resume-offline');
    await atQuestion(3, 8);
    assert.match(await page.text('#feedback-retry'), /You have tried this once/);
    await answer();
    await page.waitFor('#feedback-right');
    await page.waitForText('#save-status', /^Not saved yet: 3 answers are kept/);

    // The server comes back: everything waiting is sent, once.
    await serverReachable(true);
    await next();
    await atQuestion(4, 8);
    await answer();
    await page.waitForText('#save-status', /^Saved\.$/);
    await next();
    for (const n of [5, 6, 7]) { await atQuestion(n, 8); await answer(); await page.waitFor('#feedback-right'); await next(); }

    // Finishing the stage while unreachable: the page says it is NOT saved yet, and saves on retry.
    await atQuestion(8, 8);
    await serverReachable(false);
    await answer();
    await page.waitFor('#feedback-right');
    await next();
    await page.waitForText('#finish-pending-text', /kept on this computer but are not saved yet/);
    assert.equal(await page.text('#stage-done'), null, 'no "finished and saved" screen while unreachable');
    assert.match(await page.text('#waiting-note'), /^1 answer is kept on this computer and not saved yet/);
    await serverReachable(true);
    await page.click('#finish-retry');
    await stageDone(/You finished: Practice on your own/);
    assert.equal(await waitingCount(page), 0, 'nothing is left waiting');
  });

  await step('storage failing while unreachable: a plain, actionable message, and no claim of saving (C12)', async () => {
    await startStage('mastery');
    await atQuestion(1, 10);
    assert.equal(await page.text('#check'), 'Save answer');
    await page.eval("(() => { window.__realSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; })()");
    await blockQueue(page);
    await serverReachable(false);
    await answer();
    await page.waitForText('#answer-error', /Your answer is not saved\. The server cannot be reached and this computer cannot keep it\. Do not close this page\. Ask a grown-up/);
    assert.equal(await page.text('#neutral-ack'), null);
    assert.equal(/Saved/.test(await page.text('#save-status')), false);
    assert.match(await where(), /· 1 of 10$/, 'still on the same question');
    await page.shot('15-storage-failure');

    // With the server back, the answer is taken directly even though storage still fails.
    await serverReachable(true);
    await page.click('#check');
    await page.waitForText('#neutral-ack', /^Answer saved\.$/);
    assert.equal(await page.text('#answer-error'), '');
    await page.eval('Storage.prototype.setItem = window.__realSetItem');
    await unblockQueue(page);
    await next();
    await atQuestion(2, 10);
  });

  await step('the mastery check gives the same neutral words for right and wrong, and no hint', async () => {
    const said = new Set();
    for (let n = 2; n <= 10; n += 1) {
      await atQuestion(n, 10);
      if (n === 3) {
        // Audit finding P2A-1: with the server unreachable the check must not say "saved".
        await serverReachable(false);
        await answer();
        await page.waitForText('#neutral-ack', /^Answer kept on this computer\. It is not saved yet\.$/);
        assert.match(await page.text('#save-status'), /^Not saved yet: 1 answer is kept on this computer/);
        assert.equal(/saved\./i.test((await page.text('#feedback')).replace('not saved yet.', '')), false, 'no claim of saving while unreachable');
        assert.equal(await waitingCount(page), 1);
        await page.shot('16b-mastery-offline');
        await serverReachable(true);
        await next();
        continue;
      }
      await answer({ right: n !== 2 });          // question 2 is answered wrongly on purpose
      await page.waitForText('#save-status', /^Saved\.$/);
      await page.waitFor('#neutral-ack');
      said.add(await page.text('#feedback'));
      assert.equal(await page.text('#hint'), null);
      assert.equal(await page.text('#feedback-right'), null);
      assert.equal(await page.text('#feedback-retry'), null);
      if (n === 2) {
        assert.equal(await page.eval("document.querySelector('#check')"), null, 'no second try at a check question');
        await page.shot('16-mastery-neutral');
      }
      await next();
    }
    assert.deepEqual([...said], ['Answer saved.'], 'identical feedback whether right or wrong');
    await stageDone(/You passed the check/);
    assert.match(await page.text('.lesson-wait'), /Come back on another day for the second one/);
    assert.equal(await page.eval("document.querySelector('.lesson-go')"), null, 'nothing more to start today');
    await page.shot('17-come-back-tomorrow');
  });

  await step('the parent sees a dated activity log and every answer, including the retry (C1)', async () => {
    await page.click('#student-logout');
    await page.waitFor('#picture-title');
    await page.hash('#/parent');
    await page.click('#parent-signin');
    await page.waitFor('#learning-card');
    assert.match(await page.text('#lesson-states'), /Learn: done\. Guided practice: done\. Practice: done\. Mastery checks passed on 1 of 2 days \(\d{4}-\d{2}-\d{2}\)\. Checks started today: 1 of 2\. Nothing due until \d{4}-\d{2}-\d{2}\./);
    const rows = await page.eval("[...document.querySelectorAll('#activity-log tbody tr')].map((r) => [...r.children].slice(0, 3).map((c) => c.textContent))");
    assert.equal(rows.length, 4);
    for (const row of rows) assert.match(row[0], /^\d{4}-\d{2}-\d{2}$/);
    // Newest first. Mastery: 9 of 10. Practice: question 3 was wrong first. Guided: questions 1 and 3 were wrong first.
    assert.deepEqual(rows.map((r) => r[2]), [
      'Mastery check: 9 of 10 right on the first try (90%), passed',
      'Practice: 7 of 8 right on the first try (87%)',
      'Guided practice: 3 of 5 right on the first try (60%)',
      'Learn: 4 screens',
    ]);
    await page.shot('18-parent-learning-record');

    // Guided practice: 5 questions, 7 answers; question 1 has a wrong first try and a right second try.
    await page.eval("document.querySelectorAll('#activity-log .show-attempts')[2].click()");
    await page.waitFor('#attempts-table');
    const attempts = await page.eval("[...document.querySelectorAll('#attempts-table tbody tr')].map((r) => [r.dataset.item, r.dataset.try, r.dataset.correct, r.children[5].textContent])");
    assert.equal(attempts.length, 7);
    assert.deepEqual(attempts.filter((a) => a[0] === 'guided-expanded'), [['guided-expanded', '1', 'false', 'first try'], ['guided-expanded', '2', 'true', 'later try']]);
    assert.match(await page.text('#attempts-summary'), /3 of 5 right on the first try \(60%\)/);
    await page.shot('19-parent-attempts');

    // Practice: the three answers given while unreachable arrived exactly once each.
    await page.click('#attempts-back');
    await page.waitFor('#learning-card');
    await page.eval("document.querySelectorAll('#activity-log .show-attempts')[1].click()");
    await page.waitFor('#attempts-table');
    const practice = await page.eval("[...document.querySelectorAll('#attempts-table tbody tr')].map((r) => r.dataset.item + '#' + r.dataset.try)");
    assert.equal(practice.length, 9, '8 questions plus one retry');
    assert.equal(new Set(practice).size, 9, 'no answer was stored twice');

    // Mastery: exactly 10 answers. The one refused while storage and server both failed was never stored.
    await page.click('#attempts-back');
    await page.waitFor('#learning-card');
    await page.eval("document.querySelectorAll('#activity-log .show-attempts')[0].click()");
    await page.waitFor('#attempts-table');
    assert.equal(await page.eval("document.querySelectorAll('#attempts-table tbody tr').length"), 10);
    assert.match(await page.text('#attempts-summary'), /Passed; counts as a mastery day/);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    assert.deepEqual(page.problems, []);
  });

  console.log(`\nLesson browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLesson browser check FAILED: ${err.stack ?? err}`);
  const log = server.output().split('\n').filter((l) => !l.startsWith('GEK_READY')).slice(-12).join('\n');
  if (log.trim()) console.error(`\nServer output:\n${log}`);
} finally {
  if (browser) await browser.close();
  await server.stop();
}
process.exit(failed ? 1 : 0);
