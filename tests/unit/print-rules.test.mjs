// Lesson format part L4a (docs/LESSON_FORMAT_L4.md, checks P1, P3 and P8; audit findings L4a-1 to
// L4a-3 of room message #504): which stylesheets a page links, read as the lesson checker reads
// the page, and what stylesheet text may not hold, however it is spelt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stylesheetLinks } from '../../api/src/print-links.js';
import { cssProblem } from '../../site/js/print-rules.js';
import { parseHtml, elementsIn } from '../../tools/lesson/html.mjs';
import { baseLesson, renderPages } from '../helpers/lesson-fixture.mjs';

/** The stylesheet links of a page as the lesson checker's own reader finds them. */
const asTheCheckerReads = (html) => [...new Set(elementsIn(parseHtml(html))
  .filter((el) => el.tag === 'link' && (el.attrs.rel ?? '').toLowerCase() === 'stylesheet' && /^[a-z0-9][a-z0-9._-]{0,60}\.css$/.test((el.attrs.href ?? '').trim()))
  .map((el) => el.attrs.href.trim()))];
const head = (inner) => `<!doctype html><html><head>${inner}</head><body><p>TEST</p></body></html>`;

const PAGES = {
  'a plain link': [head('<link rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  'a name written with a character reference (L4a-2)': [head('<link rel="stylesheet" href="sh&#101;et.css">'), ['sheet.css']],
  'a name written with a hexadecimal reference': [head('<link rel="stylesheet" href="&#x73;heet.css">'), ['sheet.css']],
  'a link inside a comment is not a link (L4a-2)': [head('<!-- <link rel="stylesheet" href="missing.css"> --><link rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  'a link written inside a <style> is not a link': [head('<style>/* <link rel="stylesheet" href="in-style.css"> */</style><link rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  'capitals, single quotes, no quotes, a closing slash': [head("<LINK REL='Stylesheet' HREF='a.css'/><link rel=stylesheet href=b.css>"), ['a.css', 'b.css']],
  'href before rel, and other attributes between': [head('<link href="sheet.css" media="print" rel="stylesheet">'), ['sheet.css']],
  'two pages\' worth of the same link is one name': [head('<link rel="stylesheet" href="sheet.css"><link rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  'a link that is not a stylesheet': [head('<link rel="icon" href="sheet.css">'), []],
  'a name that is not a plain file name': [head('<link rel="stylesheet" href="../sheet.css"><link rel="stylesheet" href="https://example.invalid/a.css"><link rel="stylesheet" href="Sheet.CSS">'), []],
  'a ">" inside a quoted attribute does not end the tag': [head('<meta name="x" content="a > b"><link title="1 > 0" rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  // Without the comment rule a comment would end at its first ">", and what follows inside it would be read as the page.
  'a link inside a comment after a ">" is not a link': [head('<!-- a > b <link rel="stylesheet" href="missing.css"> --><link rel="stylesheet" href="sheet.css">'), ['sheet.css']],
  'a name with spaces around it is the name': [head('<link rel="stylesheet" href=" sheet.css\n ">'), ['sheet.css']],
  'an unfinished comment hides the rest': [head('<!-- <link rel="stylesheet" href="sheet.css">'), []],
  'no link at all': [head(''), []],
};

test('P1: the stylesheets a page links are found, in order, each once', () => {
  for (const [name, [html, want]] of Object.entries(PAGES)) assert.deepEqual(stylesheetLinks(html), want, name);
});

test('P1: the application reads a page\'s links exactly as the lesson checker does', () => {
  for (const [name, [html]] of Object.entries(PAGES)) assert.deepEqual(stylesheetLinks(html), asTheCheckerReads(html), name);
  const pages = renderPages(baseLesson());
  const real = Object.entries(pages).filter(([rel]) => rel.endsWith('.html'));
  assert.ok(real.length >= 3);
  for (const [rel, html] of real) {
    assert.deepEqual(stylesheetLinks(html), asTheCheckerReads(html), rel);
    assert.deepEqual(stylesheetLinks(html), ['sheet.css'], rel);
  }
});

const REFUSED_CSS = {
  'url() to a file': 'a { background: url(/probe.png); }',
  'url() in capitals with spaces': 'a { background: URL( "/probe.png" ); }',
  'url spelt with an escape (L4a-3)': 'a { background-image: u\\72l("/audit-css-probe.png"); }',
  'url spelt with an escape and its space': 'a { background: \\75 rl(/probe.png); }',
  'url spelt with a six-digit escape': 'a { background: u\\000072l(/probe.png); }',
  'url spelt with an escaped letter that is not a hex digit': 'a { background: ur\\l(/probe.png); }',
  'an escaped url kept in a custom property': 'a { --x: u\\72l(/probe.png); background: var(--x); }',
  '@import': '@import "more.css";',
  '@import spelt with an escape': '@im\\70ort "more.css";',
  'image-set': 'a { background: image-set("/probe.png" 1x); }',
  'the older image-set': 'a { background: -webkit-image-set(url(#a) 1x, "/probe.png" 2x); }',
  'image-set spelt with an escape': 'a { background: image-s\\65t("/probe.png" 1x); }',
  'image()': 'a { background: image("/probe.png"); }',
  'cross-fade': 'a { background: cross-fade("/probe.png", red); }',
  'expression': 'a { width: expression(alert(1)); }',
};
const ALLOWED_CSS = {
  'plain rules': 'body { margin: 0; font-family: Georgia, serif; } @page { size: letter; margin: 0.45in; } @media print { .sheet { padding: 0; } }',
  'an escape that is only a character': '.tick::before { content: "\\2713"; } .a\\:b { color: red; }',
  'a place inside the page': 'path { fill: url(#shade); marker-end: url("#arrow"); }',
  'a picture carried in the stylesheet': 'h1 { background: url(data:image/png;base64,iVBORw0KGgo=); }',
  'nothing': '',
};

test('P8: stylesheet text that can fetch is refused however it is spelt, and ordinary text is not', () => {
  for (const [name, css] of Object.entries(REFUSED_CSS)) assert.equal(typeof cssProblem(css), 'string', name);
  for (const [name, css] of Object.entries(ALLOWED_CSS)) assert.equal(cssProblem(css), null, name);
});
