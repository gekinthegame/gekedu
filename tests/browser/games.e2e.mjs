#!/usr/bin/env node
// Browser check for the Games screens (AG-09; docs/LESSON_FORMAT_L5.md section 3), in real Chrome.
// The operator and a family each use a browser window of their own. Through the real pages:
//   * the operator sees the game folders that arrived as drafts, opens one, and finds the lesson it
//     can be played with and why it cannot be released yet;
//   * every practice stage of the lesson has play links of its own, for the operator and the parent,
//     and a real click on a link for the second stage opens the second stage;
//   * after the game was played to its end the operator releases it, only with the box ticked;
//   * a lesson that names the game is released only with its own box ticked;
//   * a later released version is offered to parents for that lesson, only with the box ticked;
//   * the parent must choose a game or "No game" to give the lesson, and can change it for a child;
//   * two children on two versions of a game with one long title are told apart in words that wrap
//     at 320 and 390 wide, and the child on the older one keeps it while the newer one is offered;
//   * the game can be changed for a child whose lesson is stopped;
//   * the operator withdraws a game version with a reason, and the parent is told to choose again;
//   * the operator withdraws the lesson: its game stays named, and no link offers to play it.
// The game is the stand-in from harness/fixtures and the lesson is invented and labelled TEST.
//
//   node tests/browser/games.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, sleep } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { STANDIN, writeLesson } from '../helpers/lesson-fixture.mjs';
import { LESSON_ID, readDb, writeDb } from '../helpers/child-game-fixture.mjs';

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

/** Two versions of the stand-in game and one TEST lesson that names version 1. */
function folders() {
  const games = mkdtempSync(path.join(tmpdir(), 'gek-games-e2e-'));
  for (const version of [1, 2]) {
    const dir = path.join(games, 'standin', String(version));
    cpSync(STANDIN, dir, { recursive: true });
    // Version 1 stays byte for byte the game the TEST lesson names. Version 2 differs only in its
    // number: in the manifest and in the game's own script, which tells the play page which version it is.
    if (version === 1) continue;
    const script = readFileSync(path.join(dir, 'game.js'), 'utf8').replace("{ id: 'standin', version: 1 }", "{ id: 'standin', version: 2 }");
    assert.match(script, /version: 2 \}/);
    writeFileSync(path.join(dir, 'game.js'), script);
    const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    const files = manifest.files.map((file) => (file.path === 'game.js' ? { ...file, bytes: Buffer.byteLength(script), sha256: createHash('sha256').update(script).digest('hex') } : file));
    writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ ...manifest, version, files }, null, 2));
  }
  const lessons = mkdtempSync(path.join(tmpdir(), 'gek-games-e2e-lessons-'));
  const written = writeLesson((f) => { f.lesson.title = 'TEST LESSON with a game'; });
  cpSync(written, path.join(lessons, 'a', 'v1'), { recursive: true });
  rmSync(written, { recursive: true, force: true });
  return { games, lessons };
}

const STAGES = ['stage-1', 'stage-2'];
const EACH = STAGES.flatMap((stage) => [[stage, 'fast'], [stage, 'calm']]);
// Both versions carry this one title, as two versions of a real game would.
const LONG = 'TEST GAME with a long name that two versions share word for word';
const LESSON_ENC = encodeURIComponent(LESSON_ID);

/**
 * Play one stage of the lesson to its end with one game version, as the signed-in operator, by the
 * page's own requests. Every answer is worked out from the question and has to be marked right.
 * @returns {Promise<number>} how many questions were answered
 */
const playToEnd = (page, gameVersion, stage) => page.eval(`(async () => {
  const { api } = await import('/js/api.js');
  const base = '/api/operator/game-previews';
  let cur = (await api('POST', base, { gameId: 'standin', gameVersion: ${gameVersion}, lessonId: ${JSON.stringify(LESSON_ID)}, lessonVersion: 1, stage: ${JSON.stringify(stage)}, mode: 'calm' })).sitting;
  let answered = 0;
  while (!cur.finished) {
    if (cur.pendingContinue) { cur = (await api('POST', base + '/' + cur.id + '/continue', { itemId: cur.pendingContinueItemId })).sitting; continue; }
    const sum = /What is (\\d+) more than (\\d+)/.exec(cur.item.prompt);
    if (!sum && cur.item.itemType === 'number-entry') throw new Error('a question this check cannot answer: ' + cur.item.prompt);
    const value = sum ? { number: Number(sum[1]) + Number(sum[2]) } : { hundreds: 1, tens: 2, ones: 7 };
    const marked = await api('POST', base + '/' + cur.id + '/attempts', { attemptId: crypto.randomUUID(), itemId: cur.item.itemId, value });
    if (marked.correct !== true) throw new Error('marked wrong: ' + cur.item.prompt);
    answered += 1;
    cur = (await api('GET', base + '/' + cur.id)).sitting;
  }
  return answered;
})()`);

/** The play links under one part of a page: stage, mode, address and words of each. */
const linksIn = (page, selector) => page.eval(`[...document.querySelectorAll(${JSON.stringify(`${selector} a.game-play`)})].map((a) => [a.dataset.stage, a.dataset.mode, a.getAttribute('href'), a.textContent])`);

/** At one width: how far the page runs past its right edge, and where each saved-game line sits. */
const SAVED_LINES = `(() => {
  const root = document.documentElement;
  const lines = [...document.querySelectorAll('#child-lesson-list .game-saved, #child-lesson-list .game-newer')].map((p) => {
    const r = p.getBoundingClientRect();
    return { text: p.textContent, left: Math.round(r.left), right: Math.round(r.right), cut: p.scrollWidth > p.clientWidth, size: parseFloat(getComputedStyle(p).fontSize) };
  });
  return { over: root.scrollWidth - root.clientWidth, lines };
})()`;

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  const { games, lessons } = folders();
  cleanup.push(() => { rmSync(games, { recursive: true, force: true }); rmSync(lessons, { recursive: true, force: true }); });
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, GEK_TEST_GAME_DIR: games, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const home = await openPage('family', await context());
  const gameRow = (v) => `#games-list li[data-version="${v}"]`;
  const operatorHome = async () => { await operator.goto(`${server.siteOrigin}/#/operator`); await operator.eval('location.reload(); true'); await sleep(150); await operator.waitFor('#operator-games'); };
  const openGame = async (v) => { await operator.click(`${gameRow(v)} .game-open`); await operator.waitFor('#game-identity'); };
  const openLesson = async () => { await operator.click('#lessons-list li[data-version="1"] .lesson-open'); await operator.waitFor('#lesson-sheet'); };
  const openParentLesson = async () => {
    await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(150);
    await home.click('#lesson-library-list li[data-version="1"] .lesson-preview');
    await home.waitFor('#give-lesson');
  };
  // Each child's saved game version, by the child's name; null is "No game".
  const chosenRows = () => readDb(server, (db) => Object.fromEntries(db.prepare('SELECT c.display_name AS name, g.game_version AS v FROM child_lesson_game g JOIN child c ON c.id = g.child_id').all().map((r) => [r.name, r.v])));
  const lastPreview = () => readDb(server, (db) => ({ ...db.prepare('SELECT actor_role, game_version, stage_name, mode FROM game_preview_sitting ORDER BY rowid DESC LIMIT 1').get() }));
  const rowOf = (name) => home.eval(`[...document.querySelectorAll('#child-lesson-list li[data-child]')].find((li) => li.textContent.includes(${JSON.stringify(name)})).dataset.child`);
  const inRow = (id, rest) => `#child-lesson-list li[data-child="${id}"] ${rest}`;
  const followPlayLink = async (page, selector) => {
    // A real click on the link. The play page is a page of its own, without the application's frame.
    await page.click(selector);
    await sleep(500);
    await page.waitFor('iframe');
  };
  const choose = (page, selector, value) => page.eval(`(() => { document.querySelector(${JSON.stringify(selector)}).value = ${JSON.stringify(value)}; return true; })()`);

  await step('the operator sees both game versions as drafts that cannot be released yet', async () => {
    await operatorOpensSignup(operator, server);
    await operator.waitFor('#operator-games');
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('#games-list li')].map((li) => [li.dataset.game, li.dataset.version, li.dataset.state])"), [['standin', '2', 'draft'], ['standin', '1', 'draft']]);
    assert.match(await operator.text(gameRow(1)), /Cannot be released yet/);
    // The stand-in's own title is short. Both versions are given one long title, to show how two
    // versions of one game read on a narrow screen. Only the stored title changes, no game file.
    writeDb(server, (db) => db.prepare('UPDATE library_game SET title = ?').run(LONG));
    await operatorHome();
    assert.match(await operator.text(gameRow(2)), new RegExp(`^Version 2: ${LONG} — standin\\. Draft`));
    await operator.shot('95-operator-games');
  });

  await step('a family signs up; no lesson is in their library yet', async () => {
    // On a busy computer Chrome sometimes refuses the test passkey ("cancelled or timed out"), in
    // lessons.e2e.mjs too. Nothing was created then, so the same sign-up is tried again, and said.
    for (let tries = 1; ; tries += 1) {
      await home.send('Page.bringToFront');
      try { await familySignsUp(home, server, 'Adabelle', PICTURES); break; } catch (err) {
        if (tries === 3 || !/passkey request was cancelled/.test(String(err.message))) throw err;
        console.log(`       the test passkey was refused (try ${tries}); signing up again`);
      }
    }
    await operator.send('Page.bringToFront');
    assert.equal(await home.eval("document.querySelectorAll('#lesson-library-list li').length"), 0);
  });

  await step('a draft game shows what it can do, each practice stage it can be played with, and why it cannot be released', async () => {
    await openGame(1);
    assert.match(await operator.text('#game-state'), /^standin, version 1\. Draft/);
    assert.match(await operator.text('#game-item-types'), /build-number/);
    assert.match(await operator.text('#game-roles'), /^Parts of a practice stage it can play: /);
    assert.match(await operator.text('#game-lessons'), /TEST LESSON with a game/);
    assert.match(await operator.text('#game-lessons'), /Practice stage stage-1 — parts: main, bonus/);
    assert.match(await operator.text('#game-lessons'), /Practice stage stage-2 — parts: main/);
    assert.match(await operator.text('#game-blockers'), /Nobody has played these exact files/);
    assert.equal(await operator.eval("document.querySelector('#release-game').disabled"), true);
    const links = await linksIn(operator, '#game-lessons');
    assert.deepEqual(links.map(([stage, mode]) => [stage, mode]), EACH);
    for (const [stage, mode, href] of links) assert.equal(href, `/play.html?role=operator&draft=1&b=standin.1&lessonId=${LESSON_ENC}&lessonVersion=1&stage=${stage}&mode=${mode}`);
    await operator.shot('96-operator-game-draft');
  });

  await step('the play link for the second stage opens the play page with the draft game and that stage', async () => {
    await followPlayLink(operator, '#game-lessons a.game-play[data-stage="stage-2"][data-mode="calm"]');
    console.log(`       frame: ${await operator.eval("document.querySelector('iframe').getAttribute('src')")}`);
    assert.match(await operator.text('body'), /Operator Preview/);
    assert.deepEqual(lastPreview(), { actor_role: 'operator', game_version: 1, stage_name: 'stage-2', mode: 'calm' });
    await operator.shot('96b-operator-play-draft-stage-2');
    await operatorHome();
  });

  await step('after every stage was played to its end with right answers the operator releases it, only with the box ticked', async () => {
    for (const stage of STAGES) console.log(`       ${stage}: ${await playToEnd(operator, 1, stage)} questions answered, all marked right`);
    await operatorHome();
    await openGame(1);
    assert.equal(await operator.eval("document.querySelector('#game-blockers')"), null);
    await operator.click('#release-game');
    await operator.waitForText('#game-error', /Tick the box first/);
    assert.equal(readDb(server, (db) => db.prepare("SELECT state FROM library_game WHERE version = 1").get().state), 'draft');
    await operator.click('#game-played');
    await operator.click('#release-game');
    await operator.waitFor(`${gameRow(1)}[data-state="released"]`);
  });

  await step('the lesson that names the game has play links for each stage and is released only with its own box ticked', async () => {
    await openLesson();
    assert.match(await operator.text('#lesson-game-pin'), /made with standin, version 1/);
    const links = await linksIn(operator, '#lesson-game-pin');
    assert.deepEqual(links.map((l) => l[3]), ['Play stage-1', 'Play stage-1 in Calm mode', 'Play stage-2', 'Play stage-2 in Calm mode']);
    for (const [stage, mode, href] of links) assert.equal(href, `/play.html?role=operator&b=standin.1&lessonId=${LESSON_ENC}&lessonVersion=1&stage=${stage}&mode=${mode}`);
    assert.doesNotMatch(await operator.text('#lesson-game-pin'), /http|play\.html/, 'the links are links, not their addresses');
    assert.equal(await operator.text('#lesson-blockers'), null);
    await operator.click('#release-lesson');
    await operator.waitForText('#lesson-error', /Tick the box first/);
    await operator.click('#lesson-game-played');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-version="1"][data-state="released"]');
  });

  await step('a later released version has play links for each stage and is offered to parents only with the box ticked', async () => {
    for (const stage of STAGES) console.log(`       ${stage}: ${await playToEnd(operator, 2, stage)} questions answered, all marked right`);
    await operatorHome();
    await openGame(2);
    await operator.click('#game-played');
    await operator.click('#release-game');
    await operator.waitFor(`${gameRow(2)}[data-state="released"]`);
    await openLesson();
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('#lesson-games-offered li')].map((li) => li.dataset.version)"), ['1']);
    assert.deepEqual((await linksIn(operator, '#lesson-games-later li[data-version="2"]')).map(([stage, mode]) => [stage, mode]), EACH);
    await operator.click('#lesson-games-later li[data-version="2"] .offer-game');
    await operator.waitForText('#lesson-game-error', /Tick the box first/);
    await operator.click('#offer-played-2');
    await operator.click('#lesson-games-later li[data-version="2"] .offer-game');
    await operator.waitFor('#lesson-games-offered li[data-version="2"]');
    assert.equal(await operator.eval("document.querySelector('#lesson-games-later')"), null);
    await operator.eval("document.querySelector('#lesson-games').scrollIntoView(); true");
    await operator.shot('97-operator-lesson-games');
  });

  await step('the parent can try each stage with each offered version, and the link for the second stage opens it', async () => {
    await openParentLesson();
    const tries = await linksIn(home, '#lesson-games-try');
    assert.equal(tries.length, 8);
    for (const version of [2, 1]) {
      const mine = await linksIn(home, `#lesson-games-try li[data-version="${version}"]`);
      assert.deepEqual(mine.map(([stage, mode]) => [stage, mode]), EACH);
      for (const [stage, mode, href] of mine) assert.equal(href, `/play.html?role=parent&b=standin.${version}&lessonId=${LESSON_ENC}&lessonVersion=1&stage=${stage}&mode=${mode}`);
    }
    await home.eval("document.querySelector('#lesson-games-try').scrollIntoView(); true");
    await home.shot('98a-parent-try-each-stage');
    await followPlayLink(home, '#lesson-games-try li[data-version="2"] a.game-play[data-stage="stage-2"][data-mode="calm"]');
    assert.deepEqual(lastPreview(), { actor_role: 'parent', game_version: 2, stage_name: 'stage-2', mode: 'calm' });
    await home.shot('98b-parent-play-stage-2');
  });

  await step('the parent must choose a game or no game to give the lesson', async () => {
    await openParentLesson();
    assert.deepEqual(await home.eval("[...document.querySelectorAll('#give-game option')].map((o) => [o.value, o.textContent])"),
      [['', 'Choose…'], ['standin 2', `Version 2: ${LONG}`], ['standin 1', `Version 1: ${LONG}`], ['none', 'No game']]);
    await home.click('.give-to');
    await home.click('#give-lesson-button');
    await home.waitForText('#give-lesson-error', /Choose a game for this lesson first/);
    assert.deepEqual(chosenRows(), {});
    await choose(home, '#give-game', 'standin 2');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    assert.deepEqual(chosenRows(), { Adabelle: 2 });
    assert.equal(await home.eval("document.querySelector('#child-lesson-list .game-choice').value"), 'standin 2');
    assert.equal(await home.text('#child-lesson-list .game-saved'), `Adabelle plays Version 2: ${LONG}.`);
    assert.equal(await home.text('#child-lesson-list .game-newer'), null, 'nothing newer than version 2 is offered');
    await home.eval("document.querySelector('#give-lesson').scrollIntoView(); true");
    await home.shot('98-parent-game-chooser');
  });

  await step('the parent changes the game for the child: no game, then version 1, which is kept while version 2 is offered', async () => {
    await choose(home, '#child-lesson-list .game-choice', 'none');
    await home.click('#child-lesson-list .child-game-save');
    await home.waitForText('#child-lesson-list .game-saved', /^Adabelle plays no game with this lesson\.$/);
    assert.deepEqual(chosenRows(), { Adabelle: null });
    assert.equal(await home.eval("document.querySelector('#child-lesson-list .game-choice').value"), 'none');
    await choose(home, '#child-lesson-list .game-choice', 'standin 1');
    await home.click('#child-lesson-list .child-game-save');
    await home.waitForText('#child-lesson-list .game-saved', /^Adabelle plays Version 1: /);
    assert.deepEqual(chosenRows(), { Adabelle: 1 });
    assert.equal(await home.text('#child-lesson-list .game-newer'), 'Version 2 is offered now. Adabelle keeps version 1 until you change it.');
  });

  let sibling;
  await step('a sibling on version 2 and the child on version 1 are told apart in words at 320 and 390 wide', async () => {
    await home.goto(`${server.siteOrigin}/#/parent`); await home.eval('location.reload(); true'); await sleep(150);
    await home.type('#child-name', 'Bertrand');
    await home.click('#add-child');
    await home.waitForText('#children-card', /Bertrand/);
    await openParentLesson();
    await home.click('.give-to');
    await choose(home, '#give-game', 'standin 2');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"] + li[data-state="approved"]');
    assert.deepEqual(chosenRows(), { Adabelle: 1, Bertrand: 2 }, 'giving the sibling version 2 changed nothing for the child on version 1');
    sibling = await rowOf('Bertrand');
    for (const width of [320, 390]) {
      await home.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      await sleep(200);
      const seen = await home.eval(SAVED_LINES);
      console.log(`       ${width} wide: page runs over by ${seen.over}; ${seen.lines.map((l) => `"${l.text.slice(0, 28)}…" ${l.left}–${l.right}, ${l.size} px`).join('; ')}`);
      assert.ok(seen.over <= 0, `the page runs past ${width}`);
      assert.deepEqual(seen.lines.map((l) => l.text).sort(), [`Adabelle plays Version 1: ${LONG}.`, `Bertrand plays Version 2: ${LONG}.`, 'Version 2 is offered now. Adabelle keeps version 1 until you change it.']);
      for (const line of seen.lines) assert.ok(line.left >= 0 && line.right <= width && !line.cut && line.size >= 16, `${width}: ${JSON.stringify(line)}`);
      await home.eval("document.querySelector('#child-lesson-list').scrollIntoView(); true");
      await home.shot(`99-parent-saved-games-${width}`);
    }
    await home.send('Emulation.clearDeviceMetricsOverride');
  });

  await step('the game can be changed for a child whose lesson is stopped, and is kept when the lesson is brought back', async () => {
    await home.click(inRow(sibling, '.child-lesson-stop'));
    await home.waitFor(`#child-lesson-list li[data-child="${sibling}"][data-state="stopped"]`);
    assert.equal(await home.text(inRow(sibling, '.game-saved')), `Bertrand plays Version 2: ${LONG}.`);
    await choose(home, inRow(sibling, '.game-choice'), 'none');
    await home.click(inRow(sibling, '.child-game-save'));
    await home.waitForText(inRow(sibling, '.game-saved'), /^Bertrand plays no game with this lesson\.$/);
    assert.deepEqual(chosenRows(), { Adabelle: 1, Bertrand: null });
    await choose(home, inRow(sibling, '.game-choice'), 'standin 2');
    await home.click(inRow(sibling, '.child-game-save'));
    await home.waitForText(inRow(sibling, '.game-saved'), /^Bertrand plays Version 2: /);
    await home.click(inRow(sibling, '.child-lesson-back'));
    await home.waitFor(`#child-lesson-list li[data-child="${sibling}"][data-state="approved"]`);
    assert.deepEqual(chosenRows(), { Adabelle: 1, Bertrand: 2 });
  });

  await step('the operator withdraws a game version with a reason, and only the parent of the child who had it is told to choose again', async () => {
    await operatorHome();
    await openGame(2);
    await operator.click('#withdraw-game');
    await operator.waitForText('#game-error', /Please check what you entered/);
    await operator.type('#withdraw-game-reason', 'TEST REASON: a fault in the game');
    await operator.click('#withdraw-game');
    await operator.waitFor(`${gameRow(2)}[data-state="withdrawn"]`);
    await openGame(2);
    assert.match(await operator.text('#game-state'), /Withdrawn\. Withdrawn .*: TEST REASON: a fault in the game/);
    assert.equal(await operator.eval("document.querySelectorAll('#release-game, #withdraw-game, #game-play-card').length"), 0);
    // The lesson is still released and the game it names, version 1, too: those links stay.
    await operatorHome();
    await openLesson();
    assert.equal((await linksIn(operator, '#lesson-game-pin')).length, 4);
    await openParentLesson();
    const first = await rowOf('Adabelle');
    assert.match(await home.text(inRow(sibling, '.child-game')), /This game version was withdrawn/);
    assert.deepEqual(await home.eval(`[...document.querySelectorAll(${JSON.stringify(inRow(sibling, '.game-choice option'))})].map((o) => o.value)`), ['standin 1', 'gone', 'none']);
    assert.doesNotMatch(await home.text(inRow(first, '.child-game')), /withdrawn|is offered now/);
    assert.equal(await home.text(inRow(first, '.game-saved')), `Adabelle plays Version 1: ${LONG}.`);
    assert.equal((await linksIn(home, '#lesson-games-try')).length, 4, 'only version 1 can be tried now');
    // Pressing the button with the withdrawn version still shown changes nothing.
    await home.click(inRow(sibling, '.child-game-save'));
    await sleep(300);
    assert.deepEqual(chosenRows(), { Adabelle: 1, Bertrand: 2 });
  });

  await step('the operator withdraws the lesson: the game it names stays on show, with no link to play it', async () => {
    await operatorHome();
    await openLesson();
    await operator.type('#withdraw-lesson-reason', 'TEST REASON: a mistake in the lesson');
    await operator.click('#withdraw-lesson');
    await operator.waitFor('#lessons-list li[data-version="1"][data-state="withdrawn"]');
    await openLesson();
    assert.equal(readDb(server, (db) => db.prepare('SELECT state FROM library_game WHERE version = 1').get().state), 'released', 'the game the lesson names is still released');
    assert.match(await operator.text('#lesson-game-pin'), /made with standin, version 1/);
    assert.match(await operator.text('#lesson-game-no-play'), /This lesson is withdrawn/);
    assert.equal(await operator.eval("document.querySelectorAll('#lesson-games a.game-play').length"), 0);
    await operator.eval("document.querySelector('#lesson-games').scrollIntoView(); true");
    await operator.shot('99b-operator-withdrawn-lesson');
    // The game's own screen offers no withdrawn lesson to play with either.
    await operatorHome();
    await openGame(1);
    assert.equal(await operator.eval("document.querySelectorAll('#game-lessons a.game-play').length"), 0);
    assert.match(await operator.text('#game-no-lessons'), /No lesson on this computer names this game yet/);
    // And the server would refuse: that is why no link is shown.
    const refused = await operator.eval(`(async () => { const { api } = await import('/js/api.js'); try { await api('POST', '/api/operator/game-previews', { gameId: 'standin', gameVersion: 1, lessonId: ${JSON.stringify(LESSON_ID)}, lessonVersion: 1, stage: 'stage-1', mode: 'calm' }); return 'started'; } catch (err) { return err.status; } })()`);
    assert.equal(refused, 404);
  });

  await step('no script errors or security-policy violations were reported by the browser', async () => {
    for (const page of [operator, home]) assert.deepEqual(page.problems, [], page.name);
  });

  console.log(`\nGames browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nGames browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
