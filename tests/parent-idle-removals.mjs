// Each safeguard of the parent's and the operator's sign-out after a time without use is taken out of a scratch copy in
// turn; a named test must then fail (docs/PARENT_IDLE_SIGN_OUT.md, check I17). The removals from the
// page are run in real Chrome. First the tests are run on the unchanged copy and must pass. The
// repository itself is never changed.
//
// Chrome sometimes refuses a passkey at sign-up for a reason not yet known (tests/passkey-focus-probe.mjs).
// Such a run says nothing about a safeguard, whichever step it stopped in: it is reported and repeated,
// and after six refusals it counts as a failure.
//
//   node tests/parent-idle-removals.mjs [--no-browser] [--only <words in the names, separated by |>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_TESTS = ['--test', 'tests/unit/parent-idle.test.mjs'];
const LATE_TESTS = ['--test', 'tests/unit/late-sign-out.test.mjs'];
const CHROME_TESTS = ['tests/browser/parent-idle.e2e.mjs'];
const TAB_TESTS = ['tests/browser/parent-idle-tabs.e2e.mjs'];
const LAST_TESTS = ['tests/browser/parent-idle-late.e2e.mjs'];
const OPERATOR_TESTS = ['--test', 'tests/unit/operator-idle.test.mjs'];
const DESK_TESTS = ['tests/browser/operator-idle.e2e.mjs'];
const DONE_TESTS = ['tests/browser/child-done.e2e.mjs'];
const DESK = 'site/js/operator-view.js';
const APP = 'api/src/app.js';
const IDLE = 'api/src/parent-idle.js';
const PAGE = 'site/js/idle.js';
const SCREENS = 'site/js/app.js';
const server = (name, file, from, to, expect) => ({ name, file, from, to, run: SERVER_TESTS, expect });
const chrome = (name, file, from, to, words) => ({ name, file, from, to, run: words.startsWith('C') ? DONE_TESTS : words.startsWith('O') ? DESK_TESTS : /^I2[4-8]/.test(words) ? LAST_TESTS : /^I(10|13|14|21|22|23)/.test(words) ? TAB_TESTS : CHROME_TESTS, expect: new RegExp(`FAIL .*(${words})`) });

const TRIES = 6;
const PASSKEY_REFUSED = /The passkey request was cancelled or timed out/;
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt === -1 ? null : new RegExp(process.argv[onlyAt + 1]);

/** This script's report goes to the terminal, one line at a time. */
const report = (line) => process.stdout.write(`${line}\n`);

const REMOVALS = [
  server('the server does not end a sign-in for want of use', APP, "endsIdle(row.role) && idleEnded(c, row.active_at)", "row.role === 'nobody' && idleEnded(c, row.active_at)", /✖ I1:/),
  server('the limit applies to every kind of sign-in', APP, "endsIdle(row.role) && idleEnded(c, row.active_at)", 'idleEnded(c, row.active_at)', /✖ I5:/),
  server('the limit is reached one moment late', IDLE, '=> activeAt <= c.now - c.config.parentIdleMs;', '=> activeAt < c.now - c.config.parentIdleMs;', /✖ I1:/),
  server('a sign-in found ended is refused but not removed', APP, 'return again || await removeIdle(c, tokenHash) ? null : resolveSession(c, cookieName, true);', 'return null;', /✖ I2: once/),
  server('one lengthened meanwhile is refused all the same', APP, 'return again || await removeIdle(c, tokenHash) ? null : resolveSession(c, cookieName, true);', 'await removeIdle(c, tokenHash); return null;', /✖ I2: once/),
  server('a sign-in lengthened meanwhile is removed', IDLE, "WHERE token_hash = ? AND role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?\", tokenHash, c.now - c.config.parentIdleMs,", "WHERE token_hash = ? AND role = 'parent' AND ? > 0\", tokenHash, c.now,", /✖ I2: once/),
  server('the time of renewal is when the request came in', IDLE, 'const now = c.clock();', 'const now = c.now;', /✖ I2: a sign-in/),
  server('the time of last use can move back', IDLE, 'active_at = MAX(COALESCE(active_at, created_at), ?)', 'active_at = ?', /✖ I2: a sign-in/),
  server('renewal does not look at the 8-hour limit again', IDLE, 'AND expires_at > ? AND COALESCE(active_at, created_at) > ?', 'AND ? > 0 AND COALESCE(active_at, created_at) > ?', /✖ I2: a sign-in/),
  server('renewal does not look at the time without use again', IDLE, 'AND expires_at > ? AND COALESCE(active_at, created_at) > ?', 'AND expires_at > ? AND ? > 0', /✖ I2: a sign-in/),
  server('use refused at the limit leaves the sign-in there', IDLE, 'if (!row && !await removeIdle({ ...c, now }, c.session.tokenHash)) row = await lengthen();', '', /✖ I2: use that is itself refused/),
  server('use is refused though another message lengthened the sign-in', IDLE, 'if (!row && !await removeIdle({ ...c, now }, c.session.tokenHash)) row = await lengthen();', 'if (!row) await removeIdle({ ...c, now }, c.session.tokenHash);', /✖ I2: use that is itself refused/),
  server('"in use" need not name the sign-in it means', IDLE, "if (c.body.session !== c.session.publicId) throw new HttpError(409, 'different_sign_in');", '', /✖ I4:/),
  server('the time left is not cut by the 8 hours', IDLE, 'Math.min(activeAt + c.config.parentIdleMs - c.now, endsInMs)', 'activeAt + c.config.parentIdleMs - c.now', /✖ I2: use/),
  server('every request counts as use', APP, "  // A student session is only valid on", "  if (row.role === 'parent') await crossFamily(c.db, 'resolve-session').run('UPDATE session SET active_at = ? WHERE token_hash = ?', c.now, tokenHash);\n  // A student session is only valid on", /✖ I3:/),
  server('everyone is told a time left', APP, "idle: s?.role === 'parent' ? idleFor(c, s) : null,", 'idle: s ? idleFor(c, s) : null,', /✖ I7:/),
  server('signing in does not say the time left', IDLE, "({ sessionId: session.publicId, idle: idleFor(c, { activeAt: c.now, expiresAt: session.expiresAt }) })", '({})', /✖ I7:/),
  server('sign-ins that ended are never cleared away', APP, " OR (role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?)\", c.now, c.now - c.config.parentIdleMs);", '", c.now);', /✖ sign-ins that ended/),
  server('sign-ins that have not ended are cleared away', APP, "OR (role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?)\", c.now, c.now - c.config.parentIdleMs);", "OR (role = 'parent' AND ? > 0)\", c.now, c.now);", /✖ sign-ins that ended/),
  { name: 'a sign-out\'s reply removes the cookie', file: APP, from: '  return { ok: true, ended: true };', to: "  c.setCookies.push(cookie(which, '', { maxAgeSeconds: 0, secure: c.config.cookieSecure }));\n  return { ok: true, ended: true };", run: LATE_TESTS, expect: /✖ I19:/ },

  chrome('no warning is given', PAGE, '    openWarning(left);\n', '', 'I8 the warning'),
  chrome('the focus goes to a button', PAGE, "h('h2', { id: 'idle-title', tabindex: '-1', autofocus: true }", "h('h2', { id: 'idle-title' }", 'I8 the warning'),
  chrome('a press in the first moment counts', PAGE, 'if (now() - openedAt >= SETTLE_MS) act(', 'if (openedAt) act(', 'I8 the warning'),
  chrome('any use answers the warning', PAGE, "  if (warning || event.repeat || !event.isTrusted) return;", "  if (warning) { tell(); return; }\n  if (event.repeat || !event.isTrusted) return;", 'I8 the warning'),
  chrome('Escape closes the warning', PAGE, "  warning.addEventListener('cancel', (e) => e.preventDefault());\n  warning.addEventListener('close', (e) => { if (e.currentTarget === warning) warning.showModal(); });\n", '', 'I8 the warning'),
  chrome('Stay closes the box without the server\'s word', PAGE, 'onclick: onPress(tell) }', 'onclick: onPress(async () => { watched.until += watched.limit; look(); await tell(); }) }', 'I12'),
  chrome('Stay is offered when the 8 hours run out', PAGE, 'const lasting = watched.endsAt > watched.until + 1000;', 'const lasting = true;', 'I8 Sign out now'),
  chrome('the screen is not cleared at the limit', PAGE, '  if (left <= 0) { end(); return; }\n', '  if (left <= 0) return;\n', 'I9 at the limit'),
  chrome('the time is counted from when the reply came', SCREENS, "if (!watch('parent', session, sentAt)) return null;", "if (!watch('parent', session, now())) return null;", 'I9 the time'),
  chrome('moving the mouse is use', PAGE, "for (const type of ['pointerdown', 'keydown', 'click'])", "for (const type of ['pointermove', 'pointerdown', 'keydown', 'click'])", 'use is told'),
  chrome('a held key is use', PAGE, 'if (warning || event.repeat || !event.isTrusted) return;', 'if (warning || !event.isTrusted) return;', 'use is told'),
  chrome('a script\'s press is use', PAGE, 'if (warning || event.repeat || !event.isTrusted) return;', 'if (warning || event.repeat) return;', 'use is told'),
  chrome('every use is sent at once', PAGE, 'Math.max(0, watched.toldAt + tellMs() - now())', '0', 'use is told'),
  chrome('use within the minute is never sent', PAGE, '  if (fresh) tell()', '  if (fresh && watched.toldAt === 0) tell()', 'use is told'),
  chrome('a tab does not learn the time of the others', PAGE, '  learnFromTabs();\n', '', 'I10 two tabs'),
  chrome('a tab that clears itself ends the sign-in on the server', PAGE, '  stopWatching();\n  ended?.({ who, codeWasMade, byChoice });', "  const { session } = watched;\n  stopWatching();\n  ended?.({ who, codeWasMade, byChoice });\n  api('POST', '/api/logout', { session }, { anyScreen: true }).catch(() => {});", 'I9 at the limit|I10 a tab'),
  chrome('the first press after the limit is let through', PAGE, '    event.stopImmediatePropagation();\n    if (event.cancelable) event.preventDefault();\n', '', 'I11'),
  chrome('a press does not look at the clock first', PAGE, '  if (now() >= watched.until) {', '  if (now() < 0) {', 'I11'),
  chrome('use from before the sleep is sent after it', PAGE, 'const fresh = now() - watched.usedAt <= tellMs() * 1.25;', 'const fresh = true;', 'I11'),
  chrome('a cleared screen is not a lock', SCREENS, "if (!wasCleared(who, session)) return 'open';", "return 'open';", 'I21'),
  chrome('a sign-in another tab shows is ended all the same', SCREENS, '  if (shown) {\n', '  if (shown && !session) {\n', 'I25 the cleared'),
  chrome('a closed tab still counts as showing it', SCREENS, '  if (shown) {\n', '  if (shown || session) {\n', 'I25 (the busy|if the busy)'),
  chrome('the cleared tab does not learn that the sign-in is in use', SCREENS, 'onReopened(() => { if (keptOutOf) render(); });', '', 'I25 the cleared'),
  chrome('a late sign-out is told as a change of sign-in', 'site/js/api.js', "if (path === '/api/logout' && body?.session && (onlyThat || !isLatestChange(announced))) announceSignInEnded(body.session);\n      else announceSignInChange();", 'announceSignInChange();', 'I26 a sign-out'),
  chrome('a late sign-out is told to nobody', 'site/js/api.js', 'announceSignInEnded(body.session);', ';', 'I26 a tab'),
  chrome('the sign-in that ended is not looked at', SCREENS, 'if (watchedSession() === session) signInMovedElsewhere();', '', 'I26 a tab'),
  chrome('the parent\'s page is asked for after the time is up', SCREENS, "if (!watch('parent', session, sentAt)) return null;", "watch('parent', session, sentAt);", 'I24'),
  chrome('a new code is drawn after the time is up', SCREENS, 'if (watch(who, done, sentAt)) recoveryCodeScreen', 'watch(who, done, sentAt); if (done) recoveryCodeScreen', 'I24'),
  chrome('a replaced code that came too late is not spoken of', 'site/js/parent-home.js', "await bringingCode(api('POST', '/api/parent/recovery-code/rotate'))", "await api('POST', '/api/parent/recovery-code/rotate')", 'I24'),
  chrome('a new family whose page was cleared is offered to make another', SCREENS, "history.replaceState(history.state, '', `#/${who}`); return render();", 'return render();', 'I24'),
  chrome('the cleared page claims a sign-out', SCREENS, "'This page was closed'", "'You are signed out'", 'I27'),
  chrome('a use the server confirms does not lift another tab\'s lock', PAGE, '    reopen(watched);\n', '', 'I22'),
  chrome('a late reply is drawn over the cleared screen', SCREENS, 'onIdleEnd((what) => {\n  supersede();\n', 'onIdleEnd((what) => {\n', 'I13'),
  chrome('a child\'s page is watched as the parent\'s', SCREENS, '  if (watchedWho() !== null && watchedWho() !== grownUpHere()) putAway();\n', '', 'I14'),
  chrome('what happens in a print frame is not seen', 'site/js/print-view.js', '      countUseIn(doc);   // what happens inside a frame is not seen outside it\n', '', 'I15'),
  chrome('what is behind the warning can be reached', PAGE, '  warning.showModal();\n}\nfunction closeWarning', '  warning.show();\n}\nfunction closeWarning', 'I8 the warning|I16'),
  chrome('the warning is wider than a small phone', 'site/style.css', 'width: min(30rem, calc(100vw - 2rem)); max-height', 'width: 30rem; max-width: none; max-height', 'I16'),
  chrome('a lost recovery code is not spoken of', PAGE, "const codeWasMade = codesAsked > 0 || Boolean(document.getElementById('recovery-code'));", 'const codeWasMade = codesAsked > 0;', 'a new recovery code'),
  chrome('a new account is not watched until its next screen', SCREENS, "credential });\n          newCode('parent', done, sentAt, 'Your family", "credential });\n          recoveryCodeScreen(done.recoveryCode, 'Your family", 'on its own timers'),
  chrome('the page never looks by itself', PAGE, '    timer = setTimeout(look, left);\n', '', 'on its own timers'),
  chrome('the computer\'s clock alone is believed', PAGE, 'Math.max(clock - seenClock, running - seenRunning)', 'clock - seenClock', 'on its own timers'),
  chrome('the running clock alone is believed', PAGE, 'Math.max(clock - seenClock, running - seenRunning)', 'running - seenRunning', 'I8 the warning'),
  chrome('the setting is not passed to the server', 'tools/dev-server.mjs', '    PARENT_IDLE_SECONDS: process.env.PARENT_IDLE_SECONDS,\n', '', 'on its own timers'),

  // The operator's own part (checks O1 to O11). What both share is taken out above.
  { name: 'the operator is left out of the rule', file: IDLE, from: "role === 'parent' || role === 'operator'", to: "role === 'parent'", run: OPERATOR_TESTS, expect: /✖ O1:/ },
  { name: 'an operator\'s sign-in found ended is not removed', file: IDLE, from: "AND role IN ('parent', 'operator') AND COALESCE(active_at, created_at) <= ?", to: "AND role = 'parent' AND COALESCE(active_at, created_at) <= ?", run: OPERATOR_TESTS, expect: /✖ O[12]:/ },
  { name: 'the operator\'s use is not taken', file: IDLE, from: "AND role IN ('parent', 'operator') AND expires_at > ?", to: "AND role = 'parent' AND expires_at > ?", run: OPERATOR_TESTS, expect: /✖ O2:/ },
  { name: 'an operator\'s recovery sign-in may be lengthened', file: IDLE, from: "route('POST', '/api/operator/active', OPERATOR, inUse);", to: "route('POST', '/api/operator/active', [...OPERATOR, 'operator-recovery'], inUse);", run: OPERATOR_TESTS, expect: /✖ O4:/ },
  { name: 'operators\' sign-ins that ended are not cleared away', file: APP, from: "OR (role IN ('parent', 'operator') AND", to: "OR (role = 'parent' AND", run: OPERATOR_TESTS, expect: /✖ O5:/ },
  { name: 'an operator\'s recovery is told a time', file: APP, from: "operatorIdle: operator?.role === 'operator' ?", to: 'operatorIdle: operator ?', run: OPERATOR_TESTS, expect: /✖ O4:/ },
  chrome('a late code of the operator is not spoken of', DESK, "await bringingCode(api('POST', '/api/operator/recovery-code/rotate'))", "await api('POST', '/api/operator/recovery-code/rotate')", 'O6'),
  chrome('the operator is led to the parent\'s sign-in', SCREENS, "`#/${who}`); return render();", "'#/parent'); return render();", 'O6'),
  chrome('the operator\'s page is not watched', DESK, "if (!watch('operator', { sessionId: session.operatorSessionId, idle: session.operatorIdle }, askedAt)) return null;", '', 'O6|O7'),
  chrome('the operator\'s use is told as a parent\'s', PAGE, '`/api/${who}/active`', "'/api/parent/active'", 'O7'),
  chrome('the operator\'s cleared page is not a lock', DESK, "const way = await tools.wayIn('operator', session.operatorSessionId);", "const way = 'open';", 'O8'),
  chrome('the operator\'s sign-out does not name its sign-in', DESK, "await endSignIn('operator', session.operatorSessionId);", "await api('POST', '/api/logout', { operator: true });", 'O9'),
  ...[['I28', 'a parent', 'site/js/parent-home.js', 'await signOut(); putAway();', 'await signOut();'], ['O11', 'the operator', DESK, "await endSignIn('operator', session.operatorSessionId); putAway();", "await endSignIn('operator', session.operatorSessionId);"]].flatMap(([check, who, home, from, to]) => [
    chrome(`${who} goes to another page and the old screen waits there without a clock`, SCREENS, 'watchedWho() !== grownUpHere()) putAway();', 'watchedWho() !== grownUpHere()) stopWatching();', check),
    chrome(`${who} presses Sign out now and a new code waits there`, SCREENS, 'if (what.byChoice) { putAway(); render(); }', 'if (what.byChoice) { render(); }', check),
    chrome(`${who} signs out and the page waits there`, home, from, to, check),
  ]),
  ...[
    ['a child\'s page waits there until the sign-out is over', 'const before = showWait();', "const before = [...document.getElementById('app').childNodes];", 'C1|C2|C4'],
    ['a sign-out nobody could note counts as done', '    if (!isNoted) throw err;\n', '', 'C3'],
    ['the child\'s page does not come back after a failed sign-out', '    show(before);', '', 'C3'],
    ['after a failed sign-out the new address is not opened', '    if (location.hash === address) {', '    if (location.hash || true) {', 'C8'],
    ['after a failed sign-out the page of the new address says nothing', '      if (!replaced()) addWarning(warning);', '', 'C8'],
    ['another screen drops the answer to the sign-out', '{ anyScreen: true, onlyThat: true }', '{ onlyThat: true }', 'C10'],
    ['another screen during the last answer stops the sign-out', 'try { await flush(); } catch (err) { if (!isSuperseded(err)) throw err; }', 'await flush();', 'C10'],
    ['the old page comes back over a newer sign-in', '    if (replaced()) return;\n', '', 'C7'],
    ['a late sign-out takes the next child\'s page away', '  if (!stillHere()) return;   // the page', '  // the page', 'C9|C10'],
  ].map(([name, from, to, check]) => chrome(name, 'site/js/lesson-home.js', from, to, check)),
  ...[
    ['the page that finishes a sign-out still remembers the child', '  left.forEach(forgetRemembered);', '', 'C11|C12'],
    ['a newer sign-in is not seen when the repeated sign-out is lost', '      if (!someoneCame()) {', '      {', 'C12'],
    ['a newer sign-in is not seen when the server cannot be reached', '    if (someoneCame()) return askFirst();\n    const remembered', '    const remembered', 'C12'],
    ['a newer sign-in is not seen when the page learns who is here', 'if (someoneCame() || (mustAsk()', 'if ((mustAsk()', 'C12'],
    ['a sign-in newer than the note counts as there from the start', 'const atStart = mustAsk() ? null : keptSignIn();', 'const atStart = keptSignIn();', 'C12'],
    ['a sign-in the server knows and storage does not is opened', " || (mustAsk() && session.role === 'student')", '', 'C7|C9|C14'],
    ['the page does not know it finishes a sign-out', '  if (left.length > 0) askBeforeOpening(true);\n', '', 'C12|C14|C15'],
    ['only one of several notes is handled', 'const left = signedOutSessions();', 'const left = signedOutSessions().slice(0, 1);', 'C12'],
    ['a page that stood aside forgets that it must ask', 'forgetPageIdentity(); askBeforeOpening(true); someoneElse', 'forgetPageIdentity(); askBeforeOpening(false); someoneElse', 'C9'],
    ['"Continue" elsewhere disturbs the window that signs in', 'if (signingIn?.began === moment()) signingIn.moved = true; else standAside();', 'standAside();', 'C14'],
    ['a late answer to the pictures opens a sign-in that was signed out of since', '      if (mine.signedOutSince()) { askBeforeOpening(true); await render(); return; }\n', '', 'C16'],
    ['a late answer to the first question opens a sign-in that was signed out of since', "session.role === 'student' && isOver(session.sessionId)", 'false', 'C16'],
    ['telling the server once more clears the grown-ups\' pages', "{ session: named }, { onlyThat: true }", "{ session: named }, {}", 'C17'],
    ['a note without a name ends a parent\'s sign-in', "(now.role === 'student' && mayBeUnnamed(`${now.family}.${now.child}`) ? now.sessionId : null)", '(now.role ? now.sessionId : null)', 'C17'],
    ['a third window\'s sign-in is not heeded', '      if (kept && kept.session !== done.sessionId) { standAside(); return; }\n', '', 'C14'],
  ].map(([name, from, to, check]) => chrome(name, SCREENS, from, to, check)),
  chrome('the page does not know from the tap on that it must ask', 'site/js/lesson-home.js', '  askBeforeOpening(true);\n', '', 'C7|C9|C14'),
  chrome('a child\'s sign-out clears the grown-ups\' pages', 'site/js/lesson-home.js', ', onlyThat: true', '', 'C17'),
  chrome('the pages are told of a child\'s sign-out before it is sent', 'site/js/api.js', 'changesSignIn && !onlyThat ?', 'changesSignIn ?', 'C17'),
  chrome('the pages that show a child\'s sign-in that ended are not told', 'site/js/api.js', 'announceSignInEnded(body.session);', '{ if (!onlyThat) announceSignInEnded(body.session); }', 'C17'),
  chrome('after a failed sign-out "Continue" is asked for the same child', 'site/js/lesson-home.js', '    if (!replaced()) askBeforeOpening(false);\n', '', 'C3|C8'),
  ...[
    ['"I\'m done" without a name ends whoever is signed in', "now.role === 'student' ? now.sessionId : null", 'now.sessionId'],
    ['"I\'m done" without a name names no sign-in to the server', 'if (named !== null) await api(\'POST\', \'/api/logout\', { session: named }, { anyScreen: true, onlyThat: true });', "await api('POST', '/api/logout', named ? { session: named } : {}, { anyScreen: true, onlyThat: named !== null });"],
    ['"I\'m done" without a name ends nothing', 'try { named = await signInOfThisChild(); } catch (err) { unknown = err; }', ''],
    ['who is here is asked only after the answers are sent', ['  if (session === null) {\n    try { named = await signInOfThisChild(); } catch (err) { unknown = err; }\n    // Not if the child signed in again elsewhere meanwhile: it is that sign-in. Nor if nothing was noted: the page may have to come back.\n    if (named !== null && isNoted && !replaced()) noteFoundName(named);\n  }\n', "  try { await flush(); } catch (err) { if (!isSuperseded(err)) throw err; }\n"], (first, second) => second + first],
    ['another child who is signed in by now counts as a failure', "if (err instanceof ApiError && err.code === 'wrong_child') return null;", ''],
    ['a question who is here that was lost counts as an answer', 'if (unknown) throw unknown;', ''],
    ['another screen drops the answer who is here', ', undefined, { anyScreen: true }', ''],
    ['the name that was found is not noted', 'if (named !== null && isNoted && !replaced()) noteFoundName(named);', ''],
    ['a newer sign-in of the same child is noted as the one that is over', ' && !replaced()) noteFoundName', ') noteFoundName'],
    ['the name that was found is noted though "I\'m done" could not be', 'named !== null && isNoted && ', 'named !== null && '],
  ].map(([name, from, to]) => (Array.isArray(from)
    ? chrome(name, 'site/js/lesson-home.js', from.join(''), to(...from), 'C18')
    : chrome(name, 'site/js/lesson-home.js', from, to, 'C18'))),
  chrome('the name that a starting page found is not kept', SCREENS, '  if (named !== session) noteFoundName(named);\n', '', 'C18'),
  chrome('a note without a name ends another child\'s sign-in', SCREENS, ' && mayBeUnnamed(`${now.family}.${now.child}`)', '', 'C18'),
  ...[
    ['the note without a name does not say whose it was', "session === null && child !== null ? { of: child } : {}", '{}'],
    ['a name that storage refused is forgotten', 'foundHere = session; ', ''],
    ['the note without a name is still heeded beside the name', ' && !(session === null && isFound)', ''],
    ['the note without a name stays when the named one goes', 'const both = wasFound ? [session, null] : [session];', 'const both = [session];'],
    ['a name that was found leaves the child without a name open', 'names.found ? [names.session, null] : [names.session]', '[names.session]'],
  ].map(([name, from, to]) => chrome(name, 'site/js/identity.js', from, to, 'C18')),
  chrome('nothing is said when the lesson could not be put away', 'site/js/ui.js', '  if (isLeftOpen()) app.prepend', '  if (false) app.prepend', 'C13'),
  chrome('a child that cannot be forgotten may keep going', 'site/js/identity.js', 'return id && !isOver(id.session ?? null) ? id : null;', 'return id;', 'C11|C13'),
  ...[
    ['a reload undoes "I\'m done"', 'export function noteSignOut(session) {', 'export function noteSignOut(session) {\n  if (!window.mend) return true;', 'C2|C5|C10'],
    ['the note needs more room than there was', 'JSON.stringify({ left: session, ...more })', "JSON.stringify({ left: session, ...more, ...(localStorage.getItem('filler') ? { more: 'x'.repeat(2000) } : {}) })", 'C15'],
    ['no note is made for this window', ' || tried(() => sessionStorage.setItem(MARK_KEY, text));', ';', 'C13'],
    ['a note for this window counts for every window', '!NOTES.some((note) => note.whole && isAbout(note))', '!NOTES.some(isAbout)', 'C13'],
    ['the note stays after the sign-out', 'if ((!note.inPlace || one === null) && names !== null && names.session === one) tried(note.remove);', '', 'C11|C12'],
    ['the note is taken from a place where a newer sign-in may stand', 'if ((!note.inPlace || one === null) && names', 'if (names', 'C9'],
    ['a sign-out the server has ended is asked for again', '!settled.has(session) && ', '', 'C1'],
    ['the warning does not know a note for this window', '(ended.has(id.session ?? null) || NOTES.some(isAbout))', 'ended.has(id.session ?? null)', 'C13'],
    ['the late answer "nobody is signed in" empties the place', '  if (id === null) return;\n  const session', '  if (id === null) { tried(() => localStorage.removeItem(IDENTITY_KEY)); return; }\n  const session', 'C9'],
    ['a child that is still kept is taken away on a late answer', '  if (read(MARK_KEY) === null && tried(() => localStorage.setItem(MARK_KEY, JSON.stringify({ session, ...whose(session, `${id.family}.${id.child}`) })))) return;\n', '', 'C9|C13'],
    ['the same child signing in again is no news to the page that child left', ' && !(other && asks)) return;', ') return;', 'C9'],
    ['what other windows noted is forgotten with the note', "if (typeof session === 'string') told.add(session);", '', 'C16'],
    ['only the notes of this very moment count', 'new Set([...ended, ...told, ...NOTES.flatMap(namesOf)])', 'new Set([...ended, ...told])', 'C16'],
    ['a note without a name stays for good', '(!note.inPlace || one === null)', '!note.inPlace', 'C17'],
    ['a note about somebody else disturbs a page', 'if (about !== null && about !== (current?.session ?? null)) return;', '', 'C\\d+'],
    ['the note of a later sign-out is cleared', 'names !== null && names.session === one) tried', 'names !== null) tried', 'C12'],
    ['the note is cleared though the child is still remembered', 'if (both.map(forgetRemembered).includes(false)) return;', 'both.map(forgetRemembered);', 'C11'],
  ].map(([name, from, to, check]) => chrome(name, 'site/js/identity.js', from, to, check)),
  chrome('Back draws a page while "I\'m done" is under way', SCREENS, '  if (childIsLeaving()) return;\n', '', 'C4'),
  chrome('a newer sign-in is forgotten with the old one', 'site/js/identity.js', 'if (isStored(session)) tried(() => localStorage.removeItem', 'if (stored()) tried(() => localStorage.removeItem', 'C\\d+'),
  chrome('a parent and the operator share one note of time', PAGE, "operator: 'gek_operator_cleared_v1'", "operator: 'gek_parent_cleared_v1'", 'O10'),
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-parent-idle-removals-'));
let failed = 0;
const kinds = [['server', SERVER_TESTS], ['late sign-out', LATE_TESTS], ['browser', CHROME_TESTS], ['two-tab browser', TAB_TESTS], ['late-reply browser', LAST_TESTS], ['operator server', OPERATOR_TESTS], ['operator browser', DESK_TESTS], ['child browser', DONE_TESTS]]
  .filter(([, args]) => !process.argv.includes('--no-browser') || args[0] === '--test');
const chosen = REMOVALS.filter((r) => kinds.some(([, args]) => args === r.run) && (!ONLY || ONLY.test(r.name)));
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const once = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  const run = (args) => {
    for (let attempt = 1; ; attempt += 1) {
      const result = once(args);
      const refused = result.code !== 0 && PASSKEY_REFUSED.test(result.text);
      if (!refused) return result;
      report(`  --   no result: Chrome refused a passkey (attempt ${attempt} of ${TRIES})`);
      if (attempt === TRIES) return { code: result.code, text: `NO RESULT\n${result.text}`, refused };
    }
  };
  for (const [label, args] of kinds) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n---- the whole output of that run ----\n${control.text}\n---- end ----`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of chosen) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = original.split(r.from).length - 1;
    if (found !== 1) { failed += 1; report(`  FAIL ${r.name}: the text to remove was found ${found} times, not once`); continue; }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const result = run(r.run);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && !result.refused && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    // The whole output, not its tail: the first error of a failed run is what says why.
    if (!noticed) report(`---- the whole output of that run ----\n${result.text}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} of ${REMOVALS.length} removals chosen were noticed; ${kinds.length} controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
