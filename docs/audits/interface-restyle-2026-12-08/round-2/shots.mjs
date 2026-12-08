// Scratch: screenshots of every main screen with disposable data. Usage: node shots.mjs <outdir> [width]
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const R = '/Users/quinonesfam/Desktop/gekeducation/tests/helpers/';
const { queueLab } = await import(R + 'queue-lab.mjs');
const { lessonPage, operatorOpensSignup, familySignsUp } = await import(R + 'lesson-page.mjs');
const { runServer, sleep } = await import(R + 'server.mjs');

const out = path.resolve(process.argv[2]);
const width = Number(process.argv[3] ?? 1100);
const scale = Number(process.argv[4] ?? 1);
const dpr = Number(process.argv[5] ?? 1);
mkdirSync(out, { recursive: true });
const METRICS = `(() => {
  const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true });
  const rgb = (col) => { x.clearRect(0,0,1,1); x.fillStyle = '#000'; x.fillStyle = col; x.fillRect(0,0,1,1); const d = x.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3]]; };
  const lum = ([r,g,b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const b = rgb(getComputedStyle(e).backgroundColor); if (b[3] > 250) return b; } return [255,255,255,255]; };
  const low = []; const small = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility === 'hidden') continue;
    if ((el.matches('button, input:not([type=checkbox])')) && r.height < (el.closest('.student, .lesson') ? 48 : 44)) small.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const fg = rgb(cs.color), bg = bgOf(el); const a = lum(fg), b = lum(bg);
    const ratio = (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
    const size = parseFloat(cs.fontSize); const big = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
    const need = el.disabled ? 0 : (big ? 3 : 4.5);
    if (ratio < need) low.push((el.id || el.className || el.tagName) + ':' + ratio.toFixed(2));
  }
  const out = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest('table') && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2); }).map((e) => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().right) + '/' + e.scrollWidth + '>' + e.clientWidth);
  return { out: [...new Set(out)], overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, low: [...new Set(low)], small: [...new Set(small)] };
})()`;
async function shot(page, name) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: dpr, mobile: false });
  if (scale !== 1) await page.eval(`document.documentElement.style.fontSize='${16 * scale}px'`);
  await sleep(150);
  const { data } = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, 'base64'));
  const m = await page.eval(METRICS);
  console.log('shot', name, JSON.stringify(m));
}
const tryShot = async (name, fn) => { try { await fn(); } catch (e) { console.log('FAILED', name, String(e).slice(0, 300)); } };

const lab = await queueLab({ children: ['Ada', 'Ben'] });
let server2 = null;
try {
  const a = await lab.tab('student');
  const page = a.page;
  const L = lessonPage(page);
  await shot(page, '10-student-home');
  await tryShot('lesson', async () => {
    await L.startStage('learn');
    await shot(page, '11-learn-explain');
    for (let i = 0; i < 4; i += 1) { await L.next(); }
    await page.waitFor('#stage-done');
    await shot(page, '12-stage-done');
    await page.click('#stage-continue'); await page.waitFor('#student-hello');
    await L.startStage('guided');
    await shot(page, '13-question-number');
    await L.answer({ right: false }); await sleep(200);
    await shot(page, '14-question-wrong');
    await L.answer(); await sleep(200);
    await shot(page, '15-question-right');
    await L.next();
    await shot(page, '16-question-blocks');
    await L.answer(); await L.next();
    await shot(page, '17-question-choice');
    await page.click('#choices button[data-index="0"]'); await sleep(100);
    await shot(page, '18-choice-picked');
    await page.click('#stop, .lesson-top button').catch(() => {});
    await sleep(300);
    await shot(page, '19-student-home-partway');
  });
  await tryShot('parent', async () => {
    const { browserContextId } = await lab.browser.cdp.send('Target.createBrowserContext');
    const p = await lab.browser.openPage('parent', browserContextId);
    await lab.signInAs(p, lab.family.parent);
    await p.goto(`${lab.siteOrigin}/#/parent`);
    await sleep(800);
    await shot(p, '20-parent');
    await p.click('.show-attempts').catch(() => {});
    await sleep(500);
    await shot(p, '21-parent-answers');
  });
  await tryShot('landing', async () => {
    const { browserContextId } = await lab.browser.cdp.send('Target.createBrowserContext');
    const p = await lab.browser.openPage('landing', browserContextId);
    await p.goto(`${lab.siteOrigin}/`);
    await sleep(300);
    await shot(p, '01-landing');
    await p.goto(`${lab.siteOrigin}/#/parent`); await sleep(300);
    await shot(p, '02-parent-signin');
  });
  await tryShot('operator', async () => {
    server2 = await runServer();
    const { browserContextId } = await lab.browser.cdp.send('Target.createBrowserContext');
    const p = await lab.browser.openPage('operator', browserContextId);
    await p.goto(`${server2.siteOrigin}/#/operator`); await sleep(300);
    await shot(p, '30-operator-setup');
    await operatorOpensSignup(p, server2);
    await sleep(400);
    await shot(p, '31-operator');
    const c2 = (await lab.browser.cdp.send('Target.createBrowserContext')).browserContextId;
    const q = await lab.browser.openPage('signup', c2);
    await q.goto(`${server2.siteOrigin}/#/signup`); await sleep(300);
    await shot(q, '03-signup');
    await familySignsUp(q, server2, 'Cara', ['sun', 'cat', 'rocket', 'apple']);
    await sleep(400);
    await shot(q, '22-parent-new-family');
    await q.click('#set-pictures').catch(() => {}); await sleep(300);
    await shot(q, '23-parent-set-pictures');
  });
} finally {
  if (server2) await server2.stop();
  await lab.close();
}
