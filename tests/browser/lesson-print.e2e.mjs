#!/usr/bin/env node
// Browser check for lesson format part L4a (docs/LESSON_FORMAT_L4.md, checks P6 to P11), in real
// Chrome under the site's real security policy: the operator, a parent and a child see a lesson's
// print pages as their author laid them out, and print them; a page holding something a print
// page may not have is not shown at all; nothing in a shown page can run.
// The lesson is invented and labelled TEST. Its pages use every way a page may carry style: the
// linked stylesheet, a <style> element, a <style> for print only, a style attribute, and a picture
// inside the page.
//
//   node tests/browser/lesson-print.e2e.mjs [--shots <folder>] [--headed]
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { requireChrome, launchChrome, stepRunner } from '../helpers/chrome.mjs';
import { runServer } from '../helpers/server.mjs';
import { PICTURES } from '../helpers/client.mjs';
import { operatorOpensSignup, familySignsUp } from '../helpers/lesson-page.mjs';
import { lessonRoot, noGame, versioned } from '../helpers/lesson-library.mjs';

const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAC56t6BAAAAEklEQVR4nGP8z8Dwn4GBgYEBAA4EAQF7m2rJAAAAAElFTkSuQmCC';
const SHEET_CSS = 'body { font-family: "Courier New", monospace; margin: 0; }\nh1 { letter-spacing: 3px; }\n@page { size: letter portrait; margin: 0.5in; }\n@media print { h1 { letter-spacing: 1px; } }\n';
/** The TEST pages, made to carry style in every way the lesson checker allows. */
function styledPages(pages) {
  pages['print/sheet.css'] = SHEET_CSS;
  for (const rel of Object.keys(pages).filter((r) => r.endsWith('.html'))) {
    pages[rel] = pages[rel]
      .replace('</head>', '<style>h1 { border-top: 7px solid rgb(1, 2, 3); }</style><style media="print">h1 { text-decoration: underline; }</style></head>')
      .replace('<body>', '<body class="test-body" data-test-mark="body">')
      .replace('<h1>', '<h1 style="color: rgb(4, 5, 6)">');
  }
  // One page names its stylesheet with a character reference and has a link inside a comment (audit finding L4a-2).
  pages['print/student-large.html'] = pages['print/student-large.html'].replace('href="sheet.css"', 'href="sh&#101;et.css"').replace('</head>', '<!-- <link rel="stylesheet" href="missing.css"> --></head>');
  // One page names it with spaces and a line break around the name, which the checker accepts (re-audit finding on 232bfd9).
  pages['print/parent-guide.html'] = pages['print/parent-guide.html'].replace('href="sheet.css"', 'href=" sheet.css\n "');
  pages['print/parent-guide.html'] = pages['print/parent-guide.html'].replace('</h1>', `</h1>\n<img class="banner" alt="" src="${DOT}">`);
}

const frameEval = (page, body) => page.eval(`(() => { const frame = document.querySelector('#print-frame'); const doc = frame.contentDocument; const win = frame.contentWindow; ${body} })()`);
/** Wait until the page at `path` is drawn in the frame. */
const shown = (page, path) => page.waitFor(`#print-frame[data-shown="${path}"]`);
/** What the frame holds, beside what the author's file holds when a browser reads it by itself. */
const COMPARE = `
  const sent = window.__sent.pages.find((p) => p.path === frame.dataset.shown);
  const theirs = new DOMParser().parseFromString(sent.html, 'text/html');
  const tags = (root) => [...root.querySelectorAll('*')].map((el) => el.localName).join(' ');
  const attrs = (root) => [...root.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => a.name !== 'style').map((a) => el.localName + ' ' + a.name + '=' + a.value)).join('|');
  return { sameText: doc.body.textContent === theirs.body.textContent, sameTags: tags(doc.body) === tags(theirs.body), sameAttrs: attrs(doc.body) === attrs(theirs.body),
    elements: doc.body.querySelectorAll('*').length, title: doc.title === theirs.title, text: doc.body.textContent };`;
const LOOK = `
  const style = (el) => win.getComputedStyle(el);
  const sheets = doc.adoptedStyleSheets;
  return { mode: doc.compatMode, font: style(doc.body).fontFamily, spacing: style(doc.querySelector('h1')).letterSpacing, border: style(doc.querySelector('h1')).borderTopColor,
    colour: style(doc.querySelector('h1')).color, underline: style(doc.querySelector('h1')).textDecorationLine, bodyClass: doc.body.className, mark: doc.body.dataset.testMark, lang: doc.documentElement.lang,
    sheets: sheets.length, pageRule: sheets.some((s) => [...s.cssRules].some((r) => r.constructor.name === 'CSSPageRule')),
    styleElements: doc.querySelectorAll('style, link, script').length, svgs: doc.querySelectorAll('svg').length,
    picture: [...doc.querySelectorAll('img')].map((img) => [img.complete, img.naturalWidth, img.naturalHeight]),
    sandbox: frame.getAttribute('sandbox'), height: frame.getBoundingClientRect().height >= doc.documentElement.scrollHeight - 1, tall: doc.documentElement.scrollHeight };`;
/** Keep each print reply the page receives, and let the test change one before the page reads it. */
const WATCH = `(() => { const real = window.fetch; window.__sent = null; window.__alter = null;
  window.fetch = async (...args) => { const res = await real(...args);
    if (!/\\/print$/.test(String(args[0]))) return res;
    const data = await res.json(); if (window.__alter) window.__alter(data); window.__sent = data;
    return new Response(JSON.stringify(data), { status: res.status, headers: res.headers }); }; return true; })()`;
const expectedPolicyNoise = (problems) => problems.filter((p) => !p.startsWith("security: Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed"));

requireChrome();
const { steps, step } = stepRunner();
let browser;
let failed = false;
const cleanup = [];

try {
  browser = await launchChrome();
  const { version, openPage, cdp } = browser;
  console.log(`Browser: ${version.product}\n`);
  // Version 1 is the lesson the checks are made on. Version 2 exists to be withdrawn while a parent has its print pages open.
  const lessons = lessonRoot([noGame, styledPages], versioned(2));
  cleanup.push(() => rmSync(lessons, { recursive: true, force: true }));
  const server = await runServer({ env: { GEK_TEST_SEED_PACKS: '0', GEK_TEST_LESSON_DIR: lessons, ALLOW_TEST_PACKS: '1' } });
  cleanup.push(() => server.stop());
  const context = async () => (await cdp.send('Target.createBrowserContext')).browserContextId;
  const operator = await openPage('operator', await context());
  const homeContext = await context();
  const home = await openPage('family', homeContext);
  let kids;

  /** Checks P6 and P7 for the page now in the frame. */
  async function asAuthored(page, { guide }) {
    const look = await frameEval(page, LOOK);
    assert.equal(look.mode, 'CSS1Compat', 'the frame is in standards mode, as the author\'s page is');
    assert.match(look.font, /^"Courier New", monospace$/, 'the linked stylesheet');
    assert.equal(look.spacing, '3px', 'the linked stylesheet, screen rule');
    assert.equal(look.border, 'rgb(1, 2, 3)', 'the <style> element');
    assert.equal(look.colour, 'rgb(4, 5, 6)', 'the style attribute');
    assert.equal(look.underline, 'none', 'a <style> for print only does not apply on the screen (audit finding L4a-1)');
    assert.deepEqual([look.bodyClass, look.mark, look.lang], ['test-body', 'body', 'en'], 'what the author put on <body> and <html>');
    assert.deepEqual([look.sheets, look.pageRule], [3, true], 'all three stylesheets, and the author\'s @page rule');
    assert.equal(look.styleElements, 0, 'no <style>, <link> or <script> element is in the frame');
    assert.equal(look.sandbox, 'allow-same-origin allow-modals', 'the frame may not run script');
    assert.ok(look.height && look.tall > 200, 'the frame is as tall as its page');
    if (guide) assert.deepEqual(look.picture, [[true, 2, 3]], 'the picture inside the page is drawn');
    else assert.ok(look.svgs >= 4, 'the drawings are there');
    const same = await frameEval(page, COMPARE);
    assert.deepEqual([same.sameText, same.sameTags, same.sameAttrs, same.title], [true, true, true, true], 'nothing was left out or changed');
    assert.ok(same.elements > 20);
    return same.text;
  }

  await step('P6, P7 the operator sees a draft\'s student sheets and guide as their author laid them out', async () => {
    await operatorOpensSignup(operator, server);
    await familySignsUp(home, server, 'Adabelle', PICTURES);
    await operator.waitFor('#operator-lessons');
    await operator.eval(WATCH);
    await operator.click('#lessons-list li[data-version="1"] .lesson-open');
    await operator.waitFor('#lesson-print');
    assert.match(await operator.text('#lesson-state'), /Draft/);
    await operator.click('#lesson-print');
    await shown(operator, 'print/student.html');
    assert.deepEqual(await operator.eval("[...document.querySelectorAll('.print-choice')].map((b) => [b.textContent, b.getAttribute('aria-pressed')])"),
      [['Student sheet 1', 'true'], ['Student sheet 2', 'false'], ['Parent guide (with the answers)', 'false']]);
    assert.match(await asAuthored(operator, { guide: false }), /TEST STUDENT SHEET 1/);
    await operator.click('.print-choice[data-kind="guide"]');
    await shown(operator, 'print/parent-guide.html');
    assert.match(await asAuthored(operator, { guide: true }), /TEST PARENT GUIDE/);
    await operator.shot('print-operator-guide');
    await operator.click('#print-back');
    await operator.waitFor('#release-lesson');
    assert.equal(await operator.text('#lesson-title'), 'TEST LESSON: invented content for the checker');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-version="1"][data-state="released"]');
    assert.deepEqual(expectedPolicyNoise(operator.problems), []);
  });

  await step('P6, P7, P10 a parent sees the same pages; under print media the author\'s print rules apply; Print prints the frame and nothing else', async () => {
    await home.eval('location.reload(); true');
    await home.waitFor('#lesson-library-list .lesson-preview');
    await home.eval(WATCH);
    await home.click('#lesson-library-list li[data-version="1"] .lesson-preview');
    await home.waitFor('#give-lesson');
    await home.click('.give-to');
    await home.click('#give-lesson-button');
    await home.waitFor('#child-lesson-list li[data-state="approved"]');
    await home.click('#lesson-print');
    await shown(home, 'print/student.html');
    assert.match(await asAuthored(home, { guide: false }), /TEST STUDENT SHEET 1/);
    await home.click('.print-choice[data-path="print/student-large.html"]');
    await shown(home, 'print/student-large.html');
    // This page names its stylesheet with a character reference; it is styled like the others (audit finding L4a-2).
    assert.match(await asAuthored(home, { guide: false }), /TEST STUDENT SHEET 2/);
    assert.deepEqual(await home.eval("Object.keys(window.__sent.styles)"), ['sheet.css']);
    await home.click('.print-choice[data-kind="guide"]');
    await shown(home, 'print/parent-guide.html');
    const guide = await asAuthored(home, { guide: true });
    assert.match(guide, /TEST PARENT GUIDE/);

    // What the printer is given: the same frame under the browser's print media. The author's print
    // rule from the linked stylesheet takes over, and the other styles, the picture and the page rule stay.
    await home.send('Emulation.setEmulatedMedia', { media: 'print' });
    const onPaper = await frameEval(home, LOOK);
    await home.send('Emulation.setEmulatedMedia', { media: '' });
    assert.equal(onPaper.spacing, '1px', 'the author\'s @media print rule applies in the frame');
    assert.equal(onPaper.underline, 'underline', 'the <style> for print only applies for the printer (audit finding L4a-1)');
    assert.deepEqual([onPaper.font, onPaper.border, onPaper.colour, onPaper.pageRule, onPaper.sheets], ['"Courier New", monospace', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)', true, 3], 'every style is still there for the printer');
    assert.deepEqual(onPaper.picture, [[true, 2, 3]], 'the picture is still there for the printer');
    const backOnScreen = await frameEval(home, LOOK);
    assert.deepEqual([backOnScreen.spacing, backOnScreen.underline], ['3px', 'none'], 'and the screen rules are back afterwards');

    assert.equal(await home.eval("document.querySelector('#print-button').disabled"), false);
    await frameEval(home, "window.__prints = []; win.print = () => window.__prints.push('frame'); window.print = () => window.__prints.push('screen'); return true;");
    await home.click('#print-button');
    assert.deepEqual(await home.eval('window.__prints'), ['frame'], 'the frame alone is printed, once');
    assert.equal(await frameEval(home, "return doc.querySelectorAll('#print-bar, #print-button, #print-back, button').length"), 0, 'none of the screen\'s own controls is in what is printed');
    await home.shot('print-parent-guide');
    await home.click('#print-back');
    await home.waitFor('#give-lesson');
    assert.equal(await home.text('#lesson-title'), 'TEST LESSON: invented content for the checker');
    assert.deepEqual(expectedPolicyNoise(home.problems), []);
  });

  await step('P14 a parent whose lesson is withdrawn while its print pages are open is told so by Back, and Back then leaves', async () => {
    await operator.click('#lessons-list li[data-version="2"] .lesson-open');
    await operator.click('#release-lesson');
    await operator.waitFor('#lessons-list li[data-version="2"][data-state="released"]');
    await home.click('#lesson-back');
    await home.eval('location.reload(); true');
    await home.waitFor('#lesson-library-list li[data-version="2"] .lesson-preview');
    await home.click('#lesson-library-list li[data-version="2"] .lesson-preview');
    await home.click('#lesson-print');
    await shown(home, 'print/student.html');
    await operator.click('#lessons-list li[data-version="2"] .lesson-open');
    await operator.type('#withdraw-lesson-reason', 'TEST REASON: withdrawn while a parent is looking at its print pages');
    await operator.click('#withdraw-lesson');
    await operator.waitFor('#lessons-list li[data-version="2"][data-state="withdrawn"]');
    await home.click('#print-back');
    await home.waitForText('#print-back-error', /^The lesson you came from cannot be opened now; it may have been withdrawn\. Press Back again to go to the start\.$/);
    assert.equal(await home.eval("Boolean(document.querySelector('#print-view'))"), true, 'the reader is still somewhere, with a way on');
    assert.equal(await home.eval("document.querySelector('#print-back').disabled"), false);
    await home.click('#print-back');
    await home.waitFor('#lesson-library-list');
    assert.equal(await home.eval("document.querySelectorAll('#print-view, #lesson-library-list li[data-version=\"2\"]').length"), 0, 'the start, without the withdrawn version');
    assert.deepEqual(expectedPolicyNoise(home.problems), []);
  });

  await step('P6, P7, P11 a child prints the student sheets from their own screen and is shown no guide', async () => {
    kids = await openPage('children', homeContext);
    await kids.goto(`${server.siteOrigin}/`);
    await kids.waitFor('.child-choice, .pictures');
    if (await kids.eval("Boolean(document.querySelector('.child-choice'))")) await kids.click('.child-choice');
    await kids.tapPictures(PICTURES);
    await kids.waitFor('#student-hello');
    await kids.eval(WATCH);
    await kids.click('.worksheet-print');
    await shown(kids, 'print/student.html');
    assert.deepEqual(await kids.eval("[...document.querySelectorAll('.print-choice')].map((b) => b.textContent)"), ['Student sheet 1', 'Student sheet 2']);
    const text = await asAuthored(kids, { guide: false });
    assert.match(text, /TEST STUDENT SHEET 1/);
    const sent = await kids.eval('JSON.stringify(window.__sent)');
    for (const word of ['parent-guide', 'TEST PARENT GUIDE', 'data-answer=', 'TEST EXPLANATION']) assert.ok(!sent.includes(word), `a child was sent "${word}"`);
    await frameEval(kids, "window.__prints = []; win.print = () => window.__prints.push('frame'); return true;");
    await kids.click('#print-button');
    assert.deepEqual(await kids.eval('window.__prints'), ['frame']);
    await kids.shot('print-child-sheet');
    await kids.click('#print-back');
    await kids.waitFor('#student-hello');
    assert.deepEqual(expectedPolicyNoise(kids.problems), []);
  });

  await step('P9 nothing put into a shown page can run', async () => {
    await kids.click('.worksheet-print');
    await shown(kids, 'print/student.html');
    const ran = await kids.eval(`(async () => { window.__ran = [];
      const doc = document.querySelector('#print-frame').contentDocument;
      const script = doc.createElement('script'); script.textContent = "parent.__ran.push('script')"; doc.body.append(script);
      const button = doc.createElement('button'); button.setAttribute('onclick', "parent.__ran.push('handler')"); doc.body.append(button); button.click();
      const img = doc.createElement('img'); img.setAttribute('onerror', "parent.__ran.push('onerror')"); img.src = 'data:image/png;base64,AAAA'; doc.body.append(img);
      await new Promise((r) => setTimeout(r, 300)); return window.__ran; })()`);
    assert.deepEqual(ran, []);
    assert.ok(kids.problems.some((p) => /Blocked script execution in 'about:srcdoc'/.test(p)), 'the browser said it refused to run them');
    kids.problems.length = 0;
    await kids.click('#print-back');
    await kids.waitFor('#student-hello');
  });

  const REFUSED = [
    ['a script element', '<script>parent.__ran = 1</script>', /<script> is not an element a print page may have/],
    ['a handler', '<p onclick="parent.__ran = 1">TEST</p>', /<p onclick> is a handler/],
    ['an outside picture', '<img src="https://example.invalid/a.png" alt="">', /<img src> points outside the page/],
    ['an outside link', '<a href="https://example.invalid/">TEST</a>', /<a href> points outside the page/],
    ['a script address', '<a href="javascript:parent.__ran = 1">TEST</a>', /<a href> holds a script address/],
    ['a frame', '<iframe srcdoc="TEST"></iframe>', /<iframe> is not an element/],
    ['a form', '<form action="/api/x"><input type="text"></form>', /<form> is not an element/],
    ['a box that sends', '<input type="submit">', /<input type> is a kind of box a print page may not have/],
    ['a style attribute that fetches', '<p style="background: url(/js/app.js)">TEST</p>', /<p style> fetches a file with url\(\)/],
    ['an attribute that fetches', '<svg><rect fill="url(https://example.invalid/p.svg#a)"/></svg>', /<rect fill> points outside the page/],
    ['a style attribute that fetches, spelt with an escape', '<p style="background: u\\72l(/js/app.js)">TEST</p>', /<p style> fetches a file with url\(\)/],
    ['an attribute that fetches, spelt with an escape', '<svg><rect fill="u\\72l(https://example.invalid/p.svg#a)"/></svg>', /<rect fill> points outside the page/],
    ['an element of no known kind', '<marquee>TEST</marquee>', /<marquee> is not an element/],
    ['an unknown attribute', '<p contenteditable="true">TEST</p>', /<p contenteditable> is not one a print page may have/],
    ['an svg script', '<svg><script>parent.__ran = 1</script></svg>', /<script> is not an element/],
    ['an svg that draws another page', '<svg><foreignObject><p>TEST</p></foreignObject></svg>', /<foreignobject> is not an element|<foreignObject> is not an element/],
  ];
  await step(`P8 a page holding something a print page may not have is not shown and cannot be printed (${REFUSED.length} kinds, and 10 in the head or stylesheet)`, async () => {
    const tryPage = async (alter) => {
      await kids.eval(`window.__ran = 0; window.__alter = ${alter}; true`);
      await kids.click('.worksheet-print');
      await kids.waitFor('#print-refused:not([hidden])');
      const state = await kids.eval("({ text: document.querySelector('#print-refused').textContent, frames: document.querySelectorAll('#print-view iframe').length, print: document.querySelector('#print-button').disabled, ran: window.__ran })");
      assert.deepEqual([state.frames, state.print, state.ran], [0, true, 0], 'no frame, Print is off, nothing ran');
      assert.match(state.text, /^This page cannot be shown here, so it cannot be printed from here\./);
      assert.match(state.text, /a page is shown whole or not at all/);
      await kids.click('#print-back');
      await kids.waitFor('#student-hello');
      return state.text;
    };
    for (const [name, extra, why] of REFUSED) {
      assert.match(await tryPage(`(data) => { data.pages[0].html = data.pages[0].html.replace('</h1>', '</h1>' + ${JSON.stringify(extra)}); }`), why, name);
    }
    assert.match(await tryPage("(data) => { data.styles['sheet.css'] += '@import url(more.css);'; }"), /a stylesheet uses @import/);
    assert.match(await tryPage("(data) => { data.styles['sheet.css'] += 'body { background: url(https://example.invalid/a.png); }'; }"), /a stylesheet fetches a file with url\(\)/);
    // Audit finding L4a-3: the browser reads "u\72l(" as url(, and would fetch.
    assert.match(await tryPage(String.raw`(data) => { data.styles['sheet.css'] += 'h1 { background-image: u\\72l("/js/app.js"); }'; }`), /a stylesheet fetches a file with url\(\)/);
    assert.match(await tryPage(String.raw`(data) => { data.pages[0].html = data.pages[0].html.replace('</head>', '<style>h1 { background: image-s\\65t("/js/app.js" 1x); }</style></head>'); }`), /a stylesheet uses a function that can fetch or run/);
    assert.match(await tryPage("(data) => { data.pages[0].html = data.pages[0].html.replace('</head>', '<style title=\"other\">h1 { color: red; }</style></head>'); }"), /<style title> is not one a print page's stylesheet may have/);
    assert.match(await tryPage("(data) => { data.pages[0].html = data.pages[0].html.replace('<link rel=\"stylesheet\"', '<link disabled rel=\"stylesheet\"'); }"), /<link disabled> is not one a print page's stylesheet may have/);
    assert.match(await tryPage("(data) => { data.pages[0].html = data.pages[0].html.replace('<link rel=\"stylesheet\"', '<link rel=\"preload\"'); }"), /<link> is not a stylesheet/);
    assert.match(await tryPage("(data) => { data.pages[0].html = data.pages[0].html.replace('</head>', '<style type=\"text/plain\">h1 { color: red; }</style></head>'); }"), /<style type> is not text\/css/);
    assert.match(await tryPage("(data) => { delete data.styles['sheet.css']; }"), /<link href="sheet\.css"> names a stylesheet that was not sent/);
    assert.match(await tryPage("(data) => { data.pages[0].html = data.pages[0].html.replace('</head>', '<meta http-equiv=\"refresh\" content=\"0\"><base href=\"https://example.invalid/\"></head>'); }"), /<meta http-equiv> is not allowed.*<base> is not an element a print page's head may have/);
    // The second sheet was left as it was: a refused page does not stop another page being shown.
    await kids.eval("window.__alter = (data) => { data.pages[0].html = data.pages[0].html.replace('</h1>', '</h1><script>1</script>'); }; true");
    await kids.click('.worksheet-print');
    await kids.waitFor('#print-refused:not([hidden])');
    await kids.click('.print-choice[data-path="print/student-large.html"]');
    await shown(kids, 'print/student-large.html');
    assert.equal(await kids.eval("document.querySelector('#print-refused').hidden"), true);
    assert.equal(await kids.eval("document.querySelector('#print-button').disabled"), false);
    await kids.click('.print-choice[data-path="print/student.html"]');
    await kids.waitFor('#print-refused:not([hidden])');
    assert.equal(await kids.eval("document.querySelector('#print-button').disabled"), true, 'Print is off again for the refused page');
    await kids.eval('window.__alter = null; true');
    await kids.click('#print-back');
    await kids.waitFor('#student-hello');
    // Reading the page's text to judge it sets nothing in motion; the one thing the browser notes is the <base> it would not honour.
    assert.deepEqual(kids.problems.filter((p) => !/^security: Setting the document's base URI to 'https:\/\/example\.invalid\/' violates .*"base-uri 'none'"/.test(p)), []);
    kids.problems.length = 0;
  });

  await step('P2 a child whose lesson was withdrawn is told it did not work and is shown no page', async () => {
    await operator.click('#lessons-list li[data-version="1"] .lesson-open');
    await operator.type('#withdraw-lesson-reason', 'TEST REASON: withdrawn to prove printing stops');
    await operator.click('#withdraw-lesson');
    await operator.waitFor('#lessons-list li[data-version="1"][data-state="withdrawn"]');
    await kids.click('.worksheet-print');
    await kids.waitForText('#home-error', /\S/);
    assert.equal(await kids.eval("document.querySelectorAll('#print-view, iframe').length"), 0);
    await operator.click('#lessons-list li[data-version="1"] .lesson-open');
    await operator.click('#lesson-print');
    await shown(operator, 'print/student.html');
    assert.equal(await operator.eval("document.querySelectorAll('.print-choice').length"), 3, 'the operator still sees a withdrawn version\'s pages');
  });

  console.log(`\nLesson print browser check passed: ${steps.length} steps in ${version.product}.`);
} catch (err) {
  failed = true;
  console.error(`\nLesson print browser check FAILED: ${err.stack ?? err.message}`);
} finally {
  if (browser) await browser.close();
  for (const stop of cleanup.reverse()) await stop();
  process.exit(failed ? 1 : 0);
}
