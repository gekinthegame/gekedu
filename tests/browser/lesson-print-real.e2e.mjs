#!/usr/bin/env node
// Browser check for lesson format part L4a (docs/LESSON_FORMAT_L4.md, checks P6 and P7) against
// the real lessons on this computer, in real Chrome under the site's real security policy. Every
// lesson folder the checker accepts is opened by the operator, and every one of its print pages
// must be shown whole: nothing refused, the same words, elements and attributes as the author's
// file, the author's stylesheet applied, every picture drawn, and no complaint from the browser.
// It changes nothing: the server it starts keeps its data in a temporary place.
//
//   node tests/browser/lesson-print-real.e2e.mjs [<lessons folder>] [--shots <folder>]
//   (default folder: content/lessons; GEK_REAL_LESSONS names another)
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer, ROOT } from '../helpers/server.mjs';
import { operatorOpensSignup } from '../helpers/lesson-page.mjs';

const named = process.argv.slice(2).find((arg, i, all) => !arg.startsWith('--') && all[i - 1] !== '--shots');
const lessons = path.resolve(named ?? process.env.GEK_REAL_LESSONS ?? path.join(ROOT, 'content', 'lessons'));
if (!existsSync(lessons)) {
  console.error(`PENDING: no lessons folder at ${lessons}. The check did not run.`);
  process.exit(3);
}
requireChrome();

const WATCH = `(() => { const real = window.fetch; window.__sent = null;
  const kept = async (res) => { const data = await res.json(); window.__sent = data; return new Response(JSON.stringify(data), { status: res.status, headers: res.headers }); };
  window.fetch = async (...args) => { const res = await real(...args); return /\\/print$/.test(String(args[0])) ? kept(res) : res; }; return true; })()`;
const LOOK = `(() => { const frame = document.querySelector('#print-frame'); const doc = frame.contentDocument; const win = frame.contentWindow;
  const sent = window.__sent.pages.find((p) => p.path === frame.dataset.shown);
  const theirs = new DOMParser().parseFromString(sent.html, 'text/html');
  const tags = (root) => [...root.querySelectorAll('*')].map((el) => el.localName).join(' ');
  const attrs = (root) => [...root.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => a.name !== 'style').map((a) => el.localName + ' ' + a.name + '=' + a.value)).join('|');
  const rules = doc.adoptedStyleSheets.flatMap((s) => [...s.cssRules]);
  return { sameText: doc.body.textContent === theirs.body.textContent, sameTags: tags(doc.body) === tags(theirs.body), sameAttrs: attrs(doc.body) === attrs(theirs.body),
    title: doc.title === theirs.title && doc.title.length > 0, mode: doc.compatMode, elements: doc.body.querySelectorAll('*').length, words: doc.body.textContent.trim().length,
    rules: rules.length, pageRule: rules.some((r) => r.constructor.name === 'CSSPageRule'), font: win.getComputedStyle(doc.body).fontFamily,
    svgs: doc.querySelectorAll('svg').length, drawn: [...doc.querySelectorAll('svg')].every((svg) => svg.getBoundingClientRect().width > 0),
    pictures: [...doc.querySelectorAll('img')].map((img) => img.complete && img.naturalWidth > 0),
    wide: doc.documentElement.scrollWidth <= doc.documentElement.clientWidth + 1 }; })()`;

const { step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];
try {
  browser = await launchChrome();
  const { version, openPage } = browser;
  console.log(`Browser: ${version.product}\nLessons: ${lessons}\n`);
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons } });
  cleanup.push(() => server.stop());
  const operator = await openPage('operator');
  await operatorOpensSignup(operator, server);
  await operator.waitFor('#operator-lessons');
  await operator.eval(WATCH);
  const notRead = await operator.eval("[...document.querySelectorAll('#lesson-import-problems li')].map((li) => li.textContent)");
  for (const problem of notRead) console.log(`  note: not accepted by the checker, so not looked at here: ${problem.slice(0, 200)}`);
  const list = await operator.eval("[...document.querySelectorAll('#lessons-list li')].map((li) => [li.dataset.lesson, li.dataset.version])");
  assert.ok(list.length > 0, 'the checker accepted no lesson in this folder');
  let pages = 0;
  for (const [lesson, lessonVersion] of list) {
    await step(`${lesson} version ${lessonVersion}: every print page is shown whole`, async () => {
      await operator.click(`#lessons-list li[data-lesson="${lesson}"][data-version="${lessonVersion}"] .lesson-open`);
      await operator.click('#lesson-print');
      await operator.waitFor('#print-view');
      const paths = await operator.eval("window.__sent.pages.map((p) => p.path)");
      assert.ok(paths.length >= 2, 'a student sheet and a guide');
      for (const [i, rel] of paths.entries()) {
        if (i > 0) await operator.click(`.print-choice[data-path="${rel}"]`);
        await operator.waitFor(`#print-frame[data-shown="${rel}"], #print-refused:not([hidden])`);
        assert.equal(await operator.eval("document.querySelector('#print-refused').hidden ? '' : document.querySelector('#print-refused').textContent"), '', `${rel} was refused`);
        const look = await operator.eval(LOOK);
        assert.deepEqual([look.sameText, look.sameTags, look.sameAttrs, look.title, look.mode], [true, true, true, true, 'CSS1Compat'], `${rel}: ${JSON.stringify(look)}`);
        assert.ok(look.elements > 20 && look.words > 200 && look.rules > 5 && look.pageRule, `${rel}: ${JSON.stringify(look)}`);
        assert.ok(look.drawn && look.pictures.every(Boolean), `${rel}: a drawing or picture is not drawn`);
        assert.ok(look.wide, `${rel}: the page is wider than its frame`);
        // The same frame as the printer is given it: the author's print rules on, everything still drawn.
        await operator.send('Emulation.setEmulatedMedia', { media: 'print' });
        const paper = await operator.eval(LOOK);
        const sheetPadding = await operator.eval("(() => { const doc = document.querySelector('#print-frame').contentDocument; const sheet = doc.querySelector('.sheet'); return sheet ? doc.defaultView.getComputedStyle(sheet).paddingTop : null; })()");
        await operator.send('Emulation.setEmulatedMedia', { media: '' });
        assert.ok(paper.drawn && paper.pictures.every(Boolean) && paper.font === look.font && paper.pageRule, `${rel} under print media: ${JSON.stringify(paper)}`);
        if (sheetPadding !== null) assert.equal(sheetPadding, '0px', `${rel}: the author's "@media print { .sheet { padding: 0 } }" applies under print media`);
        console.log(`       ${rel}: ${look.elements} elements, ${look.svgs} drawings, ${look.pictures.length} pictures, font ${look.font.split(',')[0]}`);
        pages += 1;
      }
      if (lesson === list[0][0]) await operator.shot('print-real-first-lesson');
      await operator.click('#print-back');
      await operator.click('#lesson-back');
      await operator.waitFor('#operator-lessons');
      await operator.eval(WATCH);
      assert.deepEqual(operator.problems, [], 'the browser complained');
    });
  }
  console.log(`\nReal lessons print check passed: ${pages} pages of ${list.length} lessons in ${version.product}.${notRead.length ? ` ${notRead.length} folder(s) the checker did not accept were not looked at.` : ''}`);
} catch (err) {
  failed = true;
  console.error(`\nReal lessons print check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
