// Each safeguard of lesson format part L4a (printing) is taken out of a scratch copy in turn; a
// named test must then fail (docs/LESSON_FORMAT_L4.md, check P12). The removals from the pages are
// run in real Chrome. First the tests are run on the unchanged copy and must pass. The repository
// itself is never changed.
//
//   node tests/print-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_TESTS = ['--test', 'tests/unit/lesson-print.test.mjs', 'tests/unit/print-rules.test.mjs'];
const CHROME_TESTS = ['tests/browser/lesson-print.e2e.mjs'];
const SERVER = 'api/src/lesson-print.js';
const LINKS = 'api/src/print-links.js';
const COPY = 'site/js/print-page.js';
const RULES = 'site/js/print-rules.js';
const VIEW = 'site/js/print-view.js';
const P = (...n) => new RegExp(`✖ P(${n.join('|')})[:,]`);
const step = (...n) => new RegExp(`FAIL .*\\bP(${n.join('|')})\\b`);
const chrome = (name, file, from, to, ...n) => ({ name, file, from, to, run: CHROME_TESTS, expect: step(...n) });

/** This script's report goes to the terminal, one line at a time. */
const report = (line) => process.stdout.write(`${line}\n`);

const REMOVALS = [
  { name: 'a child is sent the parent guide', file: SERVER, from: 'return printOf(c.q, { ...row, title }, false);', to: 'return printOf(c.q, { ...row, title }, true);', expect: P(2, 3) },
  { name: 'a child is sent the pages of a lesson they may not open', file: SERVER, from: 'const row = await openRow(c);', to: "const row = await c.q.first('SELECT l.lesson_id, l.version, l.sha256 FROM library_lesson l WHERE l.lesson_id = ? AND l.version = ?', c.params.lesson, versionOf(c));", expect: P(2) },
  { name: 'a parent is sent the pages of a draft or a withdrawn version', file: SERVER, from: " WHERE lesson_id = ? AND version = ? AND state = 'released'\"", to: ' WHERE lesson_id = ? AND version = ?"', expect: P(4) },
  { name: 'the parent\'s and the operator\'s routes are swapped', file: 'api/src/app.js', from: 'registerLessonPrint({ route, PARENT, STUDENT, OPERATOR });', to: 'registerLessonPrint({ route, PARENT: OPERATOR, STUDENT, OPERATOR: PARENT });', expect: P(4, 5) },
  { name: 'the child\'s route answers a parent', file: 'api/src/app.js', from: 'registerLessonPrint({ route, PARENT, STUDENT, OPERATOR });', to: 'registerLessonPrint({ route, PARENT, STUDENT: PARENT, OPERATOR });', expect: P(2, 5) },
  { name: 'a lesson with a stored file missing is sent in part', file: SERVER, from: "if (!file) throw new HttpError(409, 'content_unavailable');", to: "if (!file) return '';", expect: P(1) },
  { name: 'a stylesheet only the guide links is sent with the student sheets', file: SERVER, from: 'for (const name of stylesheetLinks(html)) if (!Object.hasOwn(styles, name))', to: "for (const name of ['sheet.css', 'guide-only.css']) if (!Object.hasOwn(styles, name) && (await q.first('SELECT 1 AS x FROM library_lesson_file f WHERE f.lesson_id = ? AND f.version = ? AND f.path = ?', row.lesson_id, row.version, `print/${name}`)))", expect: P(3) },
  { name: 'a link inside a comment is read as a link', file: LINKS, from: "if (source.startsWith('<!--', i)) return until('-->', i + 4, 3);", to: '', expect: P(1) },
  { name: 'a character reference in a stylesheet\'s name is not read', file: LINKS, from: "attrs[name] = decode(m[2] ?? m[3] ?? m[4] ?? '');", to: "attrs[name] = m[2] ?? m[3] ?? m[4] ?? '';", expect: P(1) },
  { name: 'the text of a <style> is read for links', file: LINKS, from: 'if (RAW.has(tag)) {', to: "if (RAW.has(`not ${tag}`)) {", expect: P(1) },
  { name: 'a link that is not a stylesheet counts as one', file: LINKS, from: "(attrs.rel ?? '').toLowerCase() === 'stylesheet' && ", to: '', expect: P(1) },
  { name: 'a stylesheet name of any shape is looked for in the store', file: LINKS, from: 'PLAIN_NAME.test(name) && ', to: '', expect: P(1) },
  { name: 'the same stylesheet is named twice', file: LINKS, from: ' && !names.includes(name)) names.push(name);', to: ') names.push(name);', expect: P(1) },
  { name: 'escapes in stylesheet text are not read', file: RULES, from: 'return plainCssProblem(css) ?? plainCssProblem(unescaped(css));', to: 'return plainCssProblem(css);', expect: P(8) },
  { name: 'only image-set and expression are refused among the functions that fetch', file: RULES, from: '(image-set|expression|cross-fade|element|image|src)', to: '(image-set|expression)', expect: P(8) },

  chrome('an element of any kind is copied', COPY, "  if (why) {\n    refused.push(`<${node.localName}> ${why}`);\n    return null;\n  }\n", '', 8),
  chrome('a handler is not refused as a handler', RULES, "if (/^on/i.test(name)) return 'is a handler';", '', 8),
  chrome('a script address is not refused as one', RULES, "if (/javascript\\s*:/i.test(value)) return 'holds a script address';", '', 8),
  chrome('a style attribute may fetch', RULES, "if (name === 'style') return cssProblem(value);", "if (name === 'style') return null;", 8),
  chrome('an attribute may fetch with url()', RULES, "if (urlFetches(value) || urlFetches(unescaped(value))) return 'points outside the page';", '', 8),
  chrome('escapes in a drawing\'s attribute are not read', RULES, 'if (urlFetches(value) || urlFetches(unescaped(value))) return', 'if (urlFetches(value)) return', 8),
  chrome('a link may point anywhere', RULES, "return (tag === 'a' || tag === 'use') && value.trim().startsWith('#') ? null : 'points outside the page';", 'return null;', 8),
  chrome('a picture may come from anywhere', RULES, "return tag === 'img' && PICTURE_DATA.test(value.trim()) ? null : 'points outside the page';", 'return null;', 8),
  chrome('a box of any kind may be drawn', RULES, "return INPUT_TYPES.has(value.trim().toLowerCase()) ? null : 'is a kind of box a print page may not have';", 'return null;', 8),
  chrome('an attribute of any name is copied', RULES, "return (svg ? SVG_ATTRS : HTML_ATTRS).has(name) ? null : 'is not one a print page may have';", 'return null;', 8),
  chrome('a stylesheet\'s text is not looked at', COPY, 'for (const { css } of sheets) if (cssProblem(css)) refused.push(`a stylesheet ${cssProblem(css)}`);', '', 8),
  chrome('a <link> or <style> may carry anything', RULES, "  if (extra) return `<${tag} ${extra}> is not one a print page's stylesheet may have`;\n", '', 8),
  chrome('a stylesheet for print only is used on the screen too', COPY, 'new doc.defaultView.CSSStyleSheet({ media })', 'new doc.defaultView.CSSStyleSheet()', 6),
  chrome('@import is allowed in a stylesheet', RULES, "if (/@import/i.test(css)) return 'uses @import';", '', 8),
  chrome('a stylesheet may fetch with url()', RULES, "return urlFetches(css) ? 'fetches a file with url()' : null;", 'return null;', 8),
  chrome('a <meta http-equiv> is let through', RULES, "if (tag === 'meta') return 'http-equiv' in attrs ? '<meta http-equiv> is not allowed' : null;", "if (tag === 'meta') return null;", 8),
  chrome('anything may stand in the head', RULES, "if (!HEAD_TAGS.has(tag)) return `<${tag}> is not an element a print page's head may have`;", 'if (!HEAD_TAGS.has(tag)) return null;', 8),
  chrome('a stylesheet that was not sent is passed over', COPY, 'if (!Object.hasOwn(styles, name)) refused.push(`<link href="${name.slice(0, 60)}"> names a stylesheet that was not sent`);\n      else sheets.push({ css: styles[name], media });', 'if (Object.hasOwn(styles, name)) sheets.push({ css: styles[name], media });', 8),
  chrome('a refused page is put on the screen', VIEW, 'if (page.refused.length > 0) { refuse(page.refused); return; }', '', 8),
  chrome('Print stays on after a refused page is chosen', VIEW, "    print.disabled = true;\n    refusal.hidden = true;", '    refusal.hidden = true;', 8),
  chrome('the frame may run script', VIEW, "sandbox: 'allow-same-origin allow-modals'", "sandbox: 'allow-same-origin allow-modals allow-scripts'", 6, 9),
  chrome('Print prints the whole screen', VIEW, "holder.querySelector('iframe')?.contentWindow.print()", 'window.print()', 10),
  chrome('a style attribute is set as an attribute, which the policy forbids', COPY, "    else if (attr.name === 'style') to.style.cssText = attr.value;\n", '', 6),
  chrome('a link that is not a stylesheet is taken for one', RULES, "return tag === 'link' && (attrs.rel ?? '').toLowerCase() !== 'stylesheet' ? '<link> is not a stylesheet' : null;", 'return null;', 8),
  chrome('a stylesheet of another type is used as CSS', RULES, "if (type !== '' && type !== 'text/css') return `<${tag} type> is not text/css`;", '', 8),
  chrome('a stylesheet name is looked up with the spaces its author left around it', COPY, "const name = (el.getAttribute('href') ?? '').trim();", "const name = el.getAttribute('href') ?? '';", 6),
  chrome('the linked stylesheet is not used', COPY, 'else sheets.push({ css: styles[name], media });', "else sheets.push({ css: '', media });", 6),
  chrome('a <style> element is not used', COPY, "else if (tag === 'style') sheets.push({ css: el.textContent, media });", "else if (tag === 'style') sheets.push({ css: '', media });", 6),
  chrome('what the author put on <body> is left off', COPY, "for (const attr of from.attributes) if (attr.name !== 'style') to.setAttribute(attr.name, attr.value);", '', 6),
  chrome('text is left out of the copy', COPY, 'if (node.nodeType === 3) return doc.createTextNode(node.data);', 'if (node.nodeType === 3) return null;', 6, 7),
  chrome('the frame is not made as tall as its page', VIEW, 'const fit = () => { frame.style.height = `${doc.documentElement.scrollHeight}px`; };', 'const fit = () => {};', 6),
  chrome('Back from the print pages of a lesson that is gone goes nowhere', VIEW, '      wayBack = home;\n', '', 14),
  chrome('Back from the print pages of a lesson that is gone says nothing', VIEW, "      leaveError.textContent = 'The lesson you came from", "      leaveError.title = 'The lesson you came from", 14),
  chrome('the child\'s home has no way to print', 'site/js/lesson-home.js', "class: 'plain worksheet-print'", "class: 'plain'", 11),
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-print-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['print route', SERVER_TESTS], ['print browser', CHROME_TESTS]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n${control.text}`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = original.split(r.from).length - 1;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, r.to));
    const result = run(r.run ?? SERVER_TESTS);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    // The whole output, not its tail: the first error of a failed run is what says why (Codex, room #485).
    if (!noticed) report(`---- the whole output of that run ----\n${result.text}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 2 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
