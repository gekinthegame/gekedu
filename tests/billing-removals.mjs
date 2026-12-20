// Each safeguard of the family's subscription is taken out of a scratch copy in turn; a named test
// must then fail (docs/PAYMENTS.md, check P14). First the tests run on the unchanged copy and must
// pass. The repository itself is never changed, and nothing is ever sent to Stripe.
//
//   node tests/billing-removals.mjs [--only <words in the names, separated by |>] [--no-browser | --browser]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = { label: 'server', args: ['--test', '--test-timeout=20000', 'tests/unit/billing.test.mjs', 'tests/unit/billing-state.test.mjs'] };
const CHROME = { label: 'browser', args: ['tests/browser/billing.e2e.mjs'] };
const STATE = 'api/src/billing-state.js';
const ROUTES = 'api/src/billing.js';
const WIRE = 'api/src/stripe.js';
const PAGE = 'site/js/billing.js';
const server = (name, file, from, to, test) => ({ name, file, from, to, by: SERVER, expect: new RegExp(`✖ .*${test}`) });
const chrome = (name, file, from, to, words) => ({ name, file, from, to, by: CHROME, expect: new RegExp(`FAIL .*(${words})`) });

const REMOVALS = [
  server('the parent\'s page is told of payments that are off', 'api/src/app.js', '...(c.config.billing ? { billing: true } : {}),', '...{ billing: true },', 'P1'),
  server('the parent\'s page is not told that payments are on', 'api/src/app.js', '...(c.config.billing ? { billing: true } : {}),', '', 'subscribes, sees what was paid for'),
  chrome('the download card names billing though payments are off', 'site/js/data-safety.js', "    h('p', {}, ctx.me.billing\n      ? 'Download", "    h('p', {}, true\n      ? 'Download", 'no sign of any of it'),
  chrome('the download card never names the billing summary', 'site/js/data-safety.js', "    h('p', {}, ctx.me.billing\n      ? 'Download", "    h('p', {}, false\n      ? 'Download", 'slow Stripe'),
  server('a live key is taken', 'api/src/config.js', '/^(sk|rk)_test_[A-Za-z0-9]+$/', '/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/', 'P2'),
  server('a wrong signature is taken', WIRE, 'equalBytes(fromHex(value), expected)', 'value.length > 0', 'P3'),
  server('an old notice is taken', WIRE, 'Math.abs(now / 1000 - Number(at)) > NOTICE_MAX_AGE_SECONDS', 'false', 'P3'),
  server('only the first of several signatures is looked at', WIRE, 'given.some((', 'given.slice(0, 1).some((', 'P3'),
  server('a live notice is taken', ROUTES, "if (said.livemode !== false) throw new HttpError(400, 'notice_refused');", '', 'P3'),
  server('a notice is not kept as a hint first', ROUTES, '  await hint(q);\n', '', 'P[45]'),
  server('a notice is marked as done by a holder that was overtaken', ROUTES, "FROM family_billing WHERE family_id = @family AND turn = ?', said.id, said.type, c.now, turn)", "FROM family_billing WHERE family_id = @family AND ? IS NOT NULL', said.id, said.type, c.now, turn)", 'P5'),
  server('two may speak with Stripe at once', STATE, '(turn IS NULL OR turn_until <= ?)', '(turn IS NULL OR turn_until <= ? OR 1)', 'P[458]'),
  server('a turn is never over', STATE, '(turn IS NULL OR turn_until <= ?)', '(turn IS NULL OR ? IS NULL)', 'P5'),
  server('a turn is not given back', STATE, "await q.run('UPDATE family_billing SET turn = NULL, turn_until = NULL WHERE family_id = @family AND turn = ?', turn);", '', '(P|a parent)'),
  server('an overtaken holder writes all the same', STATE, 'UPDATE family_billing SET ${sets} WHERE family_id = @family AND turn = ?`, ...values, turn)', 'UPDATE family_billing SET ${sets} WHERE family_id = @family AND ? IS NOT NULL`, ...values, turn)', 'P[58]'),
  server('an overtaken holder is not told', STATE, "if (results.at(-1).meta.changes !== 1) throw new HttpError(503, 'billing_busy');", '', 'P[58]'),
  server('any price counts', STATE, 's.items.data[0].price?.id === c.config.billing.price', 's.items.data[0].price?.id !== null', 'only a subscription'),
  server('a subscription to several things counts', STATE, 's.items.data.length === 1 &&', 's.items.data.length >= 1 &&', 'only a subscription'),
  server('only the first page of subscriptions is read', STATE, 'if (said.has_more !== true) return found;', 'return found;', 'only a subscription'),
  server('too many to read counts as all', STATE, '    seenIds.add(after);\n  }\n  throw unusable();', '    seenIds.add(after);\n  }\n  return found;', 'only a subscription'),
  server('a live subscription or another customer\'s is believed', STATE, 's?.customer !== customer || s.livemode !== false || ', '', 'only a subscription'),
  server('an unpaid subscription gives access', STATE, "new Set(['active', 'trialing', 'past_due'])", "new Set(['active', 'trialing', 'past_due', 'unpaid'])", 'P6'),
  server('an unpaid or paused one does not stop a second', STATE, "new Set([...GIVES_ACCESS, 'unpaid', 'paused'])", 'new Set([...GIVES_ACCESS])', 'P8'),
  server('two subscriptions are not told of', STATE, 'ours.filter((s) => isStanding(s.status)).length > 1 ? 1 : 0', '0', 'P8'),
  server('an answer is good for ever', STATE, ' || c.now - row.answered_at > FRESH_MS', '', 'P16'),
  server('a refusal is not looked at again', STATE, 'return c.now - row.answered_at < MINUTE;', 'return true;', 'P16'),
  server('Stripe is asked at every press while it does not answer', STATE, 'if (unanswered && c.now - row.tried_at < ASK_AGAIN_MS) return row;', '', 'P16'),
  server('access never ends while Stripe does not answer', STATE, ' && c.now <= row.paid_until + GRACE_MS', '', 'P16'),
  server('access ends with the paid time though Stripe does not answer', STATE, 'c.now <= row.paid_until + GRACE_MS', 'c.now <= row.paid_until', 'P16'),
  server('a lesson in the new format can be given', 'api/src/child-lessons.js', 'async (c) => { await requireAccess(c); return give(c); }', 'give', 'P10'),
  server('a lesson in the old format can be approved', 'api/src/learning-parent.js', 'async (c) => { await requireAccess(c); return approve(c); }', 'approve', 'P10'),
  server('a child can begin a new step', 'api/src/learning-start.js', '  await requireAccess(c);\n', '', 'P1[06]'),
  server('a second page is made while one is open', ROUTES, "if (last?.status === 'open') return toStripe(last.url);", '', 'P8'),
  server('the page is made for a family that has a subscription', ROUTES, "if (ours.some((s) => isStanding(s.status))) throw new HttpError(409, 'already_subscribed');", '', 'P8'),
  server('a payment not yet told of is forgotten', ROUTES, "if (last?.status === 'complete' && !ours.some((s) => s.id === last.subscription)) throw new HttpError(409, 'payment_being_checked');", '', 'P8'),
  server('the customer is made without a word that makes it one', ROUTES, 'once: `customer-${row.billing_ref}`, ', '', 'P8'),
  server('any address is passed on', ROUTES, '!STRIPE_PAGES.some((page) => String(url).startsWith(page))', '!url', 'P9'),
  server('a price charged each year is taken', ROUTES, "interval === 'month' && ", '', 'a price that is not'),
  server('another amount is taken', ROUTES, 'said.unit_amount === PROMISED.amount', 'Number.isInteger(said.unit_amount)', 'a price that is not'),
  server('the price is looked at only to show it', ROUTES, "if (!await rightPrice(c)) throw new HttpError(503, 'price_unavailable');", '', 'a price that is not'),
  server('families from before have no free access', 'api/migrations/0012_billing.sql', /INSERT INTO family_billing[^;]*;/, '', 'P11'),
  server('what Stripe says of a customer is logged', WIRE, 'said?.error?.code ??', 'said?.error?.message ??', 'P12'),

  chrome('the page waits for Stripe', 'site/js/parent-home.js', "    homeLink === 'link' ? null : billingCard(),\n", "    await (async () => { const card = billingCard(); while (card.hidden) await new Promise((go) => { setTimeout(go, 20); }); return card; })(),\n", 'a slow Stripe'),
  chrome('coming back is believed', PAGE, "ask(cameBack === 'back', ", 'ask(false, ', 'proves nothing|paid, with no notice'),
  chrome('every reload counts as coming back', PAGE, "      if (cameBack) history.replaceState(history.state, '', '#/parent');\n", '', 'leaving Stripe|paid, with no notice'),
  chrome('nothing is said of what stops', PAGE, '...(b.access ? [] :', '...(b.access !== null ? [] :', 'without a subscription'),
  chrome('one can subscribe without knowing the price', PAGE, "offer && b.price ? h('button'", "offer ? h('button'", 'without a price'),
  chrome('an unanswered question is not told of', PAGE, '...(b.unchecked ?', '...(b.unchecked === null ?', 'does not answer'),
  chrome('a failed payment is said to change nothing though access is over', PAGE, 'if (!b.access && LETS_IN.has(b.status)) {', "if (!b.access && b.status === 'active') {", 'a failed payment that nobody'),
  chrome('a later end promises no more payments', PAGE, 'b.endsAt > (b.paidUntil ?? 0)', 'b.endsAt === 0', 'a later end'),
  chrome('a page that Back brought back is left as it was', 'site/js/app.js', "if (event.persisted && grownUpHere() === 'parent') render();", '', 'just as it was left'),
  chrome('a child is told about paying', 'site/js/lesson-home.js', "err.code === 'subscription_needed'", "err.code === 'never'", 'a child is told'),
  chrome('a family with free access is offered a subscription', PAGE, 'const offer = !b.freeAccess && b.canSubscribe;', 'const offer = b.canSubscribe;', 'the operator gives'),
  chrome('an unknown reference passes for done', PAGE, "![400, 404].includes(err.status)) throw err;\n      error.textContent = 'No family has that reference. Check it with the parent. Nothing was changed.';\n      return;", '![400, 404].includes(err.status)) throw err;', 'the operator gives'),
  chrome('the part is shown with billing off', PAGE, 'if (err instanceof ApiError && err.status === 404) { card.remove(); return; }', '', 'with billing off'),
];

const report = (line) => process.stdout.write(`${line}\n`);
const option = (name) => process.argv.indexOf(name);
const only = option('--only') === -1 ? null : new RegExp(process.argv[option('--only') + 1]);
const kinds = option('--no-browser') !== -1 ? [SERVER] : option('--browser') !== -1 ? [CHROME] : [SERVER, CHROME];
const chosen = REMOVALS.filter((r) => kinds.includes(r.by) && (!only || only.test(r.name)));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-billing-removals-'));
const run = ({ args }) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 300000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
const whole = (text) => `---- the whole output of that run ----\n${text}\n---- end ----`;
let failed = 0;

function without(r) {
  const file = path.join(dir, r.file);
  const original = readFileSync(file, 'utf8');
  const found = original.split(r.from).length - 1;
  if (found !== 1) return [false, `the text to remove was found ${found} times, not once`];
  writeFileSync(file, original.replace(r.from, () => r.to));
  const { code, text } = run(r.by);
  writeFileSync(file, original);
  if (code !== 0 && r.expect.test(text)) return [true, `noticed by ${r.expect.source}`];
  return [false, `NOT noticed by ${r.expect.source}\n${whole(text)}`];
}

try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  for (const kind of kinds) {
    const { code, text } = run(kind);
    if (code !== 0) failed += 1;
    report(`  ${code === 0 ? 'ok  ' : 'FAIL'} control: the ${kind.label} tests pass on the unchanged copy${code === 0 ? '' : `\n${whole(text)}`}`);
  }
  for (const r of chosen) {
    const [noticed, words] = without(r);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${words}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} removals chosen, of ${REMOVALS.length}, were noticed; ${kinds.length} control(s) passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
