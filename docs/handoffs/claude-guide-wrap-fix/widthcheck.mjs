// node widthcheck.mjs <repo root> <out.json> <page.html>...
// Opens each page from disk in a disposable test Chrome. Reports sideways scroll at 320, 390 and 980 px,
// names the elements that reach past the right edge at 320 px, and counts the Letter pages it prints.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [root, out, ...pages] = process.argv.slice(2);
const { launchChrome } = await import(pathToFileURL(path.join(root, 'tests/helpers/chrome.mjs')).href);
const browser = await launchChrome({ args: ['--allow-file-access-from-files'] });
const WIDE = `(() => { const w = document.documentElement.clientWidth; const hits = [];
  for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect();
    if (r.right > w + 0.5 && r.width > 0) hits.push({ tag: el.tagName.toLowerCase(), cls: String(el.getAttribute('class') ?? ''), right: Math.round(r.right), width: Math.round(r.width), text: (el.textContent ?? '').replace(/\\s+/g, ' ').trim().slice(0, 70) }); }
  return hits; })()`;
const results = {};
let bad = 0;
try {
  for (const file of pages) {
    const page = await browser.openPage('p');
    await page.send('Page.navigate', { url: pathToFileURL(path.resolve(file)).href });
    await page.waitFor('body h1');
    const r = { widths: {} };
    for (const width of [320, 390, 980]) {
      await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      r.widths[width] = await page.eval('({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })');
      if (width === 320) r.past320 = await page.eval(WIDE);
      if (r.widths[width].scroll > r.widths[width].client) bad += 1;
    }
    await page.send('Emulation.clearDeviceMetricsOverride');
    const { data } = await page.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false });
    const latin = Buffer.from(data, 'base64').toString('latin1');
    r.printPages = latin.match(/\/Type\s*\/Page\b/g)?.length ?? 0;
    r.letter = /\/MediaBox\s*\[0 0 612 792\]/.test(latin);
    // The printed words, in order, so two builds of one page can be compared.
    await page.send('Emulation.setEmulatedMedia', { media: 'print' });
    r.printLayout = await page.eval(`JSON.stringify([...document.querySelectorAll('.sheet *')].map((el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))`);
    await page.send('Emulation.setEmulatedMedia', { media: '' });
    results[file] = r;
    await page.send('Page.close').catch(() => {});
  }
} finally { await browser.close(); }
writeFileSync(out, JSON.stringify({ chrome: browser.version.product, results }, null, 1) + '\n');
for (const [file, r] of Object.entries(results)) process.stdout.write(`${r.widths[320].scroll}/${r.widths[320].client} ${r.widths[390].scroll}/${r.widths[390].client} ${r.widths[980].scroll}/${r.widths[980].client} pages ${r.printPages} past ${r.past320.length}  ${file}\n`);
process.exit(bad ? 1 : 0);
