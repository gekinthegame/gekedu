// What a person does on a lesson screen, for the Chrome checks: read the question, work out the
// answer from what is shown, answer it, and move on. Shared by the lesson and open-check checks.
import assert from 'node:assert/strict';
import { sleep, OPERATOR_CODE } from './server.mjs';
import { numberWords, expandedForm } from '../../api/src/generators.js';
import { Browser, bystanderFamily } from './client.mjs';

export function lessonPage(page) {
  const where = () => page.text('#lesson-where');
  const atQuestion = (n, total) => page.waitForText('#lesson-where', new RegExp(`· ${n} of ${total}$`));
  const options = () => page.eval("[...document.querySelectorAll('#choices button')].map((b) => b.textContent)");

  /** Work out the right answer from what is on the screen, the way a person would. */
  async function solve() {
    const prompt = await page.text('#prompt');
    let m;
    if ((m = /^What number is (.+)\?$/.exec(prompt))) return { value: m[1].split(' + ').map(Number).reduce((a, b) => a + b, 0) };
    if (prompt === 'What number do the blocks show?') {
      const label = await page.eval("document.querySelector('svg.base-ten').getAttribute('aria-label')");
      const [h, t, o] = /(\d+) hundreds squares, (\d+) tens rods, (\d+) single ones/.exec(label).slice(1).map(Number);
      // The picture itself must agree with its description.
      const counts = await page.eval("['flat','rod','one'].map((c) => document.querySelectorAll('svg.base-ten rect.' + c).length)");
      assert.deepEqual(counts, [h * 100, t * 10, o], 'the drawing has the right number of squares');
      return { value: h * 100 + t * 10 + o };
    }
    const list = await options();
    if ((m = /^Which number is "(.+)"\?$/.exec(prompt))) return { index: list.findIndex((text) => numberWords(Number(text)) === m[1]), count: list.length };
    if ((m = /^Which one shows (\d+) in expanded form\?$/.exec(prompt))) return { index: list.indexOf(expandedForm(Number(m[1]))), count: list.length };
    if ((m = /^Which words say (\d+)\?$/.exec(prompt))) return { index: list.indexOf(numberWords(Number(m[1]))), count: list.length };
    throw new Error(`unrecognised question: ${prompt}`);
  }
  async function answer({ right = true } = {}) {
    const solution = await solve();
    if ('value' in solution) {
      await page.type('#answer-number', String(right ? solution.value : solution.value + 1));
    } else {
      assert.ok(solution.index >= 0, 'the right choice is on the screen');
      await page.click(`#choices button[data-index="${right ? solution.index : (solution.index + 1) % solution.count}"]`);
    }
    await page.click('#check');
  }
  const next = async () => { await page.click('#next'); await sleep(60); };
  async function startStage(stage) {
    await page.click(`.lesson-go[data-stage="${stage}"]`);
    await page.waitFor(`.lesson[data-stage="${stage}"]`);
  }
  async function stageDone(pattern) {
    await page.waitFor('#stage-done');
    await page.waitForText('#stage-done', pattern);
    assert.equal(await page.text('#done-saved'), 'Saved.');
    await page.click('#stage-continue');
    await page.waitFor('#student-hello');
  }
  return { where, atQuestion, options, solve, answer, next, startStage, stageDone };
}

/**
 * What happens once on a new installation, done through the real pages: the operator is created
 * with the one-time code and turns sign-up on. `page` should be a page of its own: it ends signed
 * in as the operator and holds the operator's passkey.
 */
export async function operatorOpensSignup(page, server, code = OPERATOR_CODE) {
  await page.goto(`${server.siteOrigin}/#/operator`);
  await page.type('#operator-code', code);
  await page.click('#operator-setup');
  await page.waitFor('#recovery-code');
  const recoveryCode = await page.text('#recovery-code');
  await page.click('#recovery-saved');
  await page.click('#recovery-continue');
  await page.waitFor('#operator-title');
  await page.waitForText('#signup-state', /Sign-up is OFF/);
  await page.click('#signup-on');
  await page.waitForText('#signup-state', /Sign-up is ON/);
  // Another family is already using this server when the family under test arrives (check X12).
  await bystanderFamily(new Browser(server));
  return recoveryCode;
}

/** A parent creates a family account on `page`, adds a child, approves this computer, and sets the pictures. */
export async function familySignsUp(page, server, studentName, pictures) {
  await page.goto(`${server.siteOrigin}/#/signup`);
  await page.click('#signup-submit');
  await page.waitFor('#recovery-code');
  const recoveryCode = await page.text('#recovery-code');
  await page.click('#recovery-saved');
  await page.click('#recovery-continue');
  await page.waitFor('#dashboard-title');
  await page.waitFor('#no-children');
  await page.type('#child-name', studentName);
  await page.click('#add-child');
  await page.waitForText('#dash-student-name', new RegExp(`^${studentName}$`));
  await page.click('#approve-device');
  await page.waitForText('#device-status', /is approved as/);
  await page.click('#set-pictures');
  await page.tapPictures(pictures);
  await page.click('#save-pictures');
  await page.waitForText('#pictures-status', /are set/);
  return recoveryCode;
}
