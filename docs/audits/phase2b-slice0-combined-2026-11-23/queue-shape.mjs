// Independent follow-up to Claude0023. Synthetic family and disposable Chrome profile only.
// Run from repo root: node --test /path/to/queue-shape.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = process.env.GEK_AUDIT_ROOT ?? process.cwd();
const out = process.env.GEK_AUDIT_OUTPUT ?? path.dirname(fileURLToPath(import.meta.url));
const use = p => import(pathToFileURL(path.join(root, p)));
const { httpFamily } = await use('tests/helpers/lesson-family.mjs');
const { launchChrome } = await use('tests/helpers/chrome.mjs');

for (const variant of ['missing-attempt-body', 'missing-kind']) {
  test(`damaged queue operation (${variant}) must stay intact and block switching`, async () => {
    const f = await httpFamily();
    let browser;
    try {
      const start = await f.start('learn');
      const sid = start.json.session.id;
      // Make completion possible in the second case, to detect accidental routing to /complete.
      if (variant === 'missing-kind') await f.answerAll(sid, { finish: false });
      const before = await f.detail(sid);
      browser = await launchChrome();
      const page = await browser.openPage(variant);
      for (const [name, value] of f.student.cookies) {
        await page.send('Network.setCookie', { name, value, url: f.server.apiOrigin, path: '/', httpOnly: true, sameSite: 'Strict' });
      }
      await page.goto(f.server.siteOrigin + '/');
      await page.waitFor('#student-hello');
      // Preserve valid UUIDs: the corruption is in the operation discriminator or body.
      const damaged = JSON.stringify([{ opId: randomUUID(), sessionId: sid,
        ...(variant === 'missing-attempt-body' ? { kind: 'attempt' } : { body: {} }) }]);
      await page.eval(`localStorage.setItem('gek_outbox_v1', ${JSON.stringify(damaged)})`);
      await page.click('.check-go[data-stage="mastery"]');
      await page.waitFor('.lesson[data-stage="mastery"], #home-error:not(:empty)');
      const state = await f.lesson();
      const after = await f.detail(sid);
      const savedBytes = await page.eval("localStorage.getItem('gek_outbox_v1')");
      const evidence = { variant, originalQueue: damaged, finalQueue: savedBytes,
        error: await page.text('#home-error'), open: state.open, checkTriesToday: state.check.triesToday,
        learnBefore: before.session, learnAfter: after.session,
        activityLog: (await f.overview()).log ?? null };
      writeFileSync(path.join(out, variant + '.json'), JSON.stringify(evidence, null, 2) + '\n');
      console.log(JSON.stringify(evidence));
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(path.join(out, variant + '.png'), Buffer.from(data, 'base64'));
      assert.equal(savedBytes, damaged, 'a damaged record must not be sent or silently removed');
      assert.equal(state.open.sessionId, sid);
      assert.equal(state.check.triesToday, 0);
      assert.equal(after.session.status, 'in-progress');
      assert.match(await page.text('#home-error'), /cannot check whether your answers are saved/);
    } finally { if (browser) await browser.close(); await f.stop(); }
  });
}
