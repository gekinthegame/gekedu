// Each safeguard of the home Wi-Fi link is taken out of a scratch copy in turn; a named test must
// then fail (docs/HOME_WIFI.md). First the tests run on the unchanged copy and must pass. The
// repository itself is never changed, and no test listens on a real network.
//
//   node tests/wifi-removals.mjs [--only <words in the names, separated by |>] [--no-browser]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_TESTS = { label: 'server', args: ['--test', '--test-timeout=30000', 'tests/unit/wifi-link.test.mjs', 'tests/unit/home-link.test.mjs', 'tests/api/wifi-listener.test.mjs'] };
const CHROME = { label: 'browser', args: ['tests/browser/home-link.e2e.mjs'] };
const PAGE = 'site/js/home-link.js';
const API = 'api/src/home-link.js';
const DOOR = 'tools/lib/wifi-link.mjs';
const SERVER = 'tools/dev-server.mjs';
const LISTENER = 'tools/lib/wifi-listener.mjs';
const check = (name, file, from, to, test) => ({ name, file, from, to, by: SERVER_TESTS, expect: new RegExp(`✖ .*${test}`) });
const chrome = (name, file, from, to, words) => ({ name, file, from, to, by: CHROME, expect: new RegExp(`FAIL .*(${words})`) });

const REMOVALS = [
  check('a code can be used twice', API, "    if (!homeLink.codes.take(hash, c.now)) throw new HttpError(400, 'code_invalid');\n", '', 'H3'),
  check('a code never ends', API, '    if (entry && entry.expiresAt <= now) waiting.delete(hash);\n', '', 'H4'),
  check('an earlier code of the family stays good', API, 'entry.familyId === familyId || entry.expiresAt <= now', 'entry.expiresAt <= now', 'H4'),
  check('a code starts though its parent signed out', API, "if (!await crossFamily(c.db, 'resolve-session').first(`SELECT 1 AS ok WHERE ${alive.sql}`, ...alive.args)) {", 'if (false) {', 'H5'),
  check('a code finishes though its parent signed out', API, '{ familyId, onlyIf: alive }', '{ familyId }', 'H5'),
  check('wrong codes can be tried without end', API, '      waiting.clear();\n', '', 'H6'),
  check('the link\'s routes answer on the computer', API, '(overIt && !homeLink.here)', 'false', 'H8'),
  check('a server with no link is not told apart', API, '!homeLink || (overIt', '(overIt', 'H8'),
  check('a code can be asked for over the link', API, "'/api/parent/recover', '/api/parent/home-link/code'", "'/api/parent/recover'", 'H8'),
  check('recovery is offered over the link', API, "'/api/parent/recover', '/api/parent/home-link/code'", "'/api/parent/home-link/code'", 'H8'),
  check('joining is offered over the link', API, "'/api/signup/', ", '', 'H8'),
  check('the operator is offered over the link', API, "'/api/operator/', ", '', 'H8'),
  check('notices from Stripe are taken over the link', API, "'/api/stripe/', ", '', 'H8'),
  check('a family can be deleted over the link', API, ", '/api/parent/family/delete/'", '', 'H8'),
  check('a child can be deleted over the link', API, 'CHILD_DELETE.test(pathname) || ', '', 'H8'),
  check('the family\'s data can be downloaded over the link', API, ", '/api/parent/export'", '', 'H8'),
  check('a game preview can be started over the link', API, ", '/api/parent/game-previews'", '', 'H8'),
  check('the link\'s pages are given the computer\'s game address', SERVER, 'api: link.origin, game: null }', 'api: link.origin, game: gameOrigin }', 'L2'),
  check('the link\'s play page frames a game though it has no game address', SERVER, "game ? resolvePlayFrameSrc(req, reqUrl, testControl.now()) : { frameSrc: \"'none'\", draftMeta: null }", 'resolvePlayFrameSrc(req, reqUrl, testControl.now())', 'L2'),
  check('the link\'s play page is let talk to the computer\'s own address', SERVER, "connect-src 'self' ${api};", "connect-src 'self' ${apiOrigin};", 'L2'),
  check('paying is offered over the link', API, ", '/api/parent/billing/'", '', 'H8'),
  check('the closed routes are not closed', 'api/src/app.js', "    if (env.homeLink?.here && closedOnHomeLink(url.pathname)) throw new HttpError(404, 'not_found');\n", '', 'H8'),
  check('some settings without the others are taken', DOOR, "const problems = NAMES.filter((name) => value[name] === '').map(", 'const problems = [].map(', 'W1'),
  check('a public address is taken', DOOR, 'if (!loopback && !isPrivate(address)) {', 'if (false) {', 'W2'),
  check('an address of another computer is taken', DOOR, "      if (!own) problems.push(`GEK_WIFI_ADDRESS ${address} is not an address of this computer right now`);\n      else netmask = own.netmask;", "      netmask = own?.netmask ?? '255.255.255.0';", 'W2'),
  check('loopback is taken outside the tests', DOOR, "const loopback = loopbackForTests && address === '127.0.0.1';", "const loopback = address === '127.0.0.1';", 'W2'),
  check('any name is taken', DOOR, "if (host !== '' && !HOST_NAME.test(host)) problems.push(", 'if (false) problems.push(', 'W2'),
  check('any port is taken', DOOR, '(port < 1024 && !(loopbackForTests && port === 0))', 'false', 'W2'),
  check('a key others can read is taken', DOOR, '(statSync(value.GEK_WIFI_KEY).mode & 0o077) !== 0', 'false', 'W3'),
  check('a key of another certificate is taken', DOOR, 'if (!cert.checkPrivateKey(key)) problems.push(', 'if (false) problems.push(', 'W3'),
  check('a certificate for another name is taken', DOOR, "if (cert.checkHost(host, { subject: 'never', wildcards: false }) !== host) problems.push(", 'if (false) problems.push(', 'W3'),
  check('a certificate out of date is taken', DOOR, 'if (Date.parse(cert.validFrom) > now || Date.parse(cert.validTo) <= now) problems.push(', 'if (false) problems.push(', 'W3'),
  check('a mask of nothing admits everyone', DOOR, ' || m === 0) return false;', ') return false;', 'W4'),
  check('the door lets in callers from outside the home network', DOOR, "    if (!sameNetwork(req.socket.remoteAddress, address, netmask)) return { status: 403, text: 'not on the home network' };\n", '', 'W4'),
  check('the door lets in a request for another name', DOOR, "    if (req.headers.host !== wanted) return { status: 421, text: 'wrong host' };\n", '', '(W4|L2)'),
  check('the server does not use the door', LISTENER, '    const refused = door(req);\n', '    const refused = null;\n', 'L2'),
  check('the page over the link is sent to the computer\'s own API', SERVER, 'origin: link.origin, api: link.origin, game: null }),', 'origin: link.origin, api: apiOrigin, game: null }),', 'L2'),
  check('the link is treated as the computer itself', LISTENER, 'overLink: { codes, origin, here: true },', 'overLink: { codes, origin, here: false },', 'L3'),
  check('loopback can be switched on outside the tests', LISTENER, "Boolean(env.GEK_TEST_CONTROL) && env.GEK_TEST_WIFI_LOOPBACK === '1'", 'true', 'L4'),
  check('over the link joining is said to be open', 'api/src/app.js', 'signupOpen: !c.env.homeLink?.here && await signupOpen(c),', 'signupOpen: await signupOpen(c),', 'H8'),
  check('the page is not told which side it is on', 'api/src/app.js', "{ homeLink: c.env.homeLink.here ? 'link' : 'computer' }", "{ homeLink: 'computer' }", 'H8'),
  chrome('the computer has no button for a code', 'site/js/parent-home.js', "homeLink === 'computer' ? homeLinkCard(error) : null", 'null', 'has a button'),
  chrome('the button is there with no link set up', 'site/js/parent-home.js', "homeLink === 'computer' ? homeLinkCard(error) : null", 'homeLinkCard(error)', 'its own passkey|neither screen'),
  chrome('the code cannot be hidden', PAGE, "onclick: hide }, 'Hide the code')", "onclick: () => {} }, 'Hide the code')", 'has a button'),
  chrome('the link\'s sign-in page still asks for the recovery code', 'site/js/app.js', "session.homeLink === 'link' ? addDeviceForm(error, render) : h('form', {", "h('form', {", 'asks for the code'),
  chrome('the code screen is on the computer\'s own page too', 'site/js/app.js', "session.homeLink === 'link' ? addDeviceForm(error, render) : h('form', {", "session.homeLink ? addDeviceForm(error, render) : h('form', {", 'asks for the code'),
  chrome('the operator\'s page is offered over the link', 'site/js/operator-view.js', "  if (session.homeLink === 'link') return show(...notOverLink());\n", '', 'asks for the code'),
  chrome('a refused code is not explained', 'site/js/ui.js', "  code_invalid: 'That code is not right, or it has ended. Ask for a new one on the family computer.',\n", '', 'refused in plain words'),
  chrome('the phone is not shown the parent\'s page afterwards', PAGE, "        code.value = '';\n        await render();\n", "        code.value = '';\n", 'its own passkey'),
  chrome('other tabs are not told when a phone is added', 'site/js/api.js', " '/api/home-link/finish',\n", '\n', 'another tab on the phone'),
  chrome('paying is asked about over the link', 'site/js/parent-home.js', "homeLink === 'link' ? null : billingCard()", 'billingCard()', 'its own passkey'),
  chrome('downloading and deleting are offered over the link', 'site/js/parent-home.js', "...(homeLink === 'link' ? [] : dataSafetyCards(ctx))", '...dataSafetyCards(ctx)', 'its own passkey'),
  chrome('deleting a child is offered over the link', 'site/js/parent-home.js', "ctx.homeLink === 'link' ? null : h('button', {\n      class: 'plain small child-delete'", "h('button', {\n      class: 'plain small child-delete'", 'its own passkey'),
  chrome('the code is put in the address', PAGE, "        const typed = code.value;\n", "        const typed = code.value;\n        history.replaceState(null, '', `?code=${typed}${location.hash}`);\n", 'no code was put'),
  chrome('the code is written to the console', PAGE, "    const made = await api('POST', '/api/parent/home-link/code');\n", "    const made = await api('POST', '/api/parent/home-link/code');\n    console.error(made.code);\n", 'no code was put'),
  chrome('the code is kept by the browser', PAGE, "    const made = await api('POST', '/api/parent/home-link/code');\n", "    const made = await api('POST', '/api/parent/home-link/code');\n    sessionStorage.setItem('code', made.code);\n", 'no code was put'),
  check('the link starts with payments on', SERVER, "  if (link && config.billing) throw new ConfigError(['the home Wi-Fi link cannot be on while payments are on (BILLING)']);\n", '', 'L4'),
];

const report = (line) => process.stdout.write(`${line}\n`);
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt === -1 ? null : new RegExp(process.argv[onlyAt + 1]);
const kinds = process.argv.includes('--no-browser') ? [SERVER_TESTS] : [SERVER_TESTS, CHROME];
const chosen = REMOVALS.filter((r) => kinds.includes(r.by) && (!only || only.test(r.name)));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-wifi-removals-'));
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
    const control = run(kind);
    if (control.code !== 0) failed += 1;
    report(`  ${control.code === 0 ? 'ok  ' : 'FAIL'} control: the ${kind.label} tests pass on the unchanged copy${control.code === 0 ? '' : `\n${whole(control.text)}`}`);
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
