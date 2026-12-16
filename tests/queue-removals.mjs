#!/usr/bin/env node
// Check Q15 of docs/ANSWER_QUEUE_REPAIR.md: each new protection of the answer-queue repair is
// taken out in turn, in a scratch copy of the project, and the check that is there for it must
// fail at the step named. With nothing taken out, every check must pass (the controls).
//
//   node tests/queue-removals.mjs [--only <text>]
//
// Exit code 0: every removal was noticed where expected and every control passed. 1 otherwise.
import path from 'node:path';
import { spawn } from 'node:child_process';
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UNIT_RULES = 'tests/unit/queue-rules.test.mjs';
const UNIT_SERVER = 'tests/unit/completion-seen.test.mjs';
const TABS = 'tests/browser/queue-tabs.e2e.mjs';
const FINISH = 'tests/browser/queue-finish.e2e.mjs';
const REPLIES = 'tests/browser/queue-replies.e2e.mjs';
const OLD = 'tests/browser/queue-old.e2e.mjs';
const RECORDS = 'tests/browser/queue-records.e2e.mjs';
const WAITS = 'tests/browser/queue-waits.e2e.mjs';
const DONE = 'tests/browser/queue-done.e2e.mjs';

// Each removal: what protection it is, the file, the exact text taken out and what replaces it,
// the check that must fail, and text that must appear in that check's output (the failing step).
const REMOVALS = [
  { what: 'the closing rule: a closing, closed or stopped step takes no answer', file: 'site/js/queue.js',
    find: 'export const admits = (session) => !SHUT.has(session?.state);', put: 'export const admits = (session) => !SHUT.has(session?.state) || true;', check: FINISH, fails: 'FAIL Q18b' },
  { what: 'keeping a "finished" closes its step in the same transaction', file: 'site/js/queue-store.js',
    find: "  s.ops.add({ owner, opId: op.opId, kind: 'complete', sessionId: op.sessionId, body: {}, at, state: 'waiting', version: 1 });\n  if (next !== session) s.sessions.put(next);",
    put: "  s.ops.add({ owner, opId: op.opId, kind: 'complete', sessionId: op.sessionId, body: {}, at, state: 'waiting', version: 1 });", check: FINISH, fails: 'FAIL Q18b' },
  // Two guards each keep a "finished" behind a waiting answer of its step: the step is set aside
  // for the pass when its lesson file is missing, and the sender looks for waiting answers just
  // before sending. Either alone is enough for check Q18e, so both are taken out together.
  { what: 'a "finished" is never sent ahead of a waiting answer of its step (both guards)', file: 'site/js/outbox.js',
    find: "  if (now.blocked || oldAnswerWaits) return { state: 'behind' };", put: '',
    also: { find: "  else if (outcome.state === 'unavailable') pass.unavailable.add(item.sessionId);\n", put: '' }, check: FINISH, fails: 'FAIL Q18e' },
  { what: 'a reply to a "finished" is applied only while it is still waiting', file: 'site/js/queue.js',
    find: "if (!op || op.state !== 'waiting' || op.version !== sentVersion) return { discard: true };", put: 'if (op && op.version !== sentVersion) return { discard: true };', check: REPLIES, fails: 'FAIL Q18' },
  { what: 'a reply to a "finished" is applied only for the version in force', file: 'site/js/queue.js',
    find: "if (!op || op.state !== 'waiting' || op.version !== sentVersion) return { discard: true };", put: "if (!op || op.state !== 'waiting') return { discard: true };", check: REPLIES, fails: 'FAIL Q18l' },
  { what: 'the same two rules, as the unit tests see them', file: 'site/js/queue.js',
    find: "if (!op || op.state !== 'waiting' || op.version !== sentVersion) return { discard: true };", put: "if (!op) return { discard: true };", check: UNIT_RULES, fails: 'a reply to a "finished" is applied only while it waits' },
  { what: 'only the "finished" that is closing a step can reopen it', file: 'site/js/queue.js',
    find: "  if (session?.closedBy !== op.opId || session.state !== 'closing') return { settle: 'refused', session: null };", put: '', check: UNIT_RULES, fails: "row by row of the plan's table" },
  { what: 'the count of answers never goes down', file: 'site/js/queue.js',
    find: '(session?.seen === undefined || count > session.seen)', put: 'true', check: UNIT_RULES, fails: 'the count of answers held for a session only ever rises' },
  { what: 'the store asks that rule before it changes the count', file: 'site/js/queue-store.js',
    find: '  if (!raisesCount(session, count)) return;', put: '  if (!Number.isSafeInteger(count)) return;', check: REPLIES, fails: 'FAIL Q18' },
  { what: 'a reply about an answer is applied only while the answer is still waiting', file: 'site/js/queue-store.js',
    find: "  if (!op || op.state !== 'waiting') return { applied: false };\n  if (outcome.state === 'stored') s.ops.delete(op.seq);", put: "  if (!op) { s.ops.add({ owner, opId, kind: 'attempt', sessionId, state: 'refused', reason: outcome.code }); return { applied: true }; }\n  if (outcome.state === 'stored') s.ops.delete(op.seq);", check: RECORDS, fails: 'FAIL Q22b' },
  { what: 'a dismissed record of an old entry is never replaced by a reply', file: 'site/js/queue.js',
    find: '  if (!record) {\n    return outcome.state', put: "  if (!record || record.state === 'dismissed') {\n    return outcome.state", check: RECORDS, fails: 'FAIL Q6j' },
  { what: 'the same rule, as the unit tests see it', file: 'site/js/queue.js',
    find: '  if (!record) {\n    return outcome.state', put: "  if (!record || record.state === 'dismissed') {\n    return outcome.state", check: UNIT_RULES, fails: "a reply about an old-list answer" },
  { what: 'an old entry is skipped only when a record matches its whole identity and content', file: 'site/js/outbox.js',
    find: '    const record = records.get(keyText(entry.identity));', put: '    const record = kept.old.find((r) => r.opId === opId);', check: RECORDS, fails: 'FAIL Q6g' },
  { what: 'an id already used with other content is a conflict and is not sent', file: 'site/js/outbox.js',
    find: '    const clash = kept.old.some((r) => r.opId === opId && r.digest !== digest) || (digests.has(opId) && digests.get(opId) !== digest);', put: '    const clash = false;', check: RECORDS, fails: 'FAIL Q6e' },
  { what: 'the queue is read again after a conflict is recorded', file: 'site/js/outbox.js',
    find: '      if (waiting.conflicts.length > 0) continue;', put: '', check: RECORDS, fails: 'FAIL Q6e' },
  { what: 'hiding an old entry keeps its record, so it is never sent or shown again', file: 'site/js/queue-store.js',
    find: "    if (record && record.owner === owner && record.state === 'refused') s.old.put({ ...identityOf(record), state: 'dismissed' });", put: "    if (record && record.owner === owner && record.state === 'refused') s.old.delete(ref.old);", check: RECORDS, fails: 'FAIL Q6h' },
  { what: 'a refusal for good is kept, not removed', file: 'site/js/queue-store.js',
    find: "  else s.ops.put({ ...op, state: 'refused', reason: outcome.code, refusedAt: now });", put: '  else s.ops.delete(op.seq);', check: TABS, fails: 'FAIL Q9' },
  { what: 'a missing lesson file is not a refusal for good', file: 'site/js/queue.js',
    find: "  if (status === 409 && code === 'content_unavailable') return { state: 'unavailable' };", put: '', check: TABS, fails: 'FAIL Q10' },
  { what: 'a damaged record does not stop the others', file: 'site/js/outbox.js',
    find: '    if (wellFormed(op)) sendable.push(fromNew(op)); else damaged += 1;', put: '    sendable.push(fromNew(op));', check: TABS, fails: 'FAIL Q7' },
  { what: 'the new code sends a "finished" with the count of answers', file: 'site/js/outbox.js',
    find: '  const outcome = await post(who, item, { seen: now.seen });', put: '  const outcome = await post(who, item, {});', check: OLD, fails: 'FAIL Q18m' },
  { what: 'the server completes a step only if the count named is still the count', file: 'api/src/learning-student.js',
    find: 'AND (? IS NULL OR (SELECT COUNT(*) FROM attempt WHERE child_id = @child AND session_id = ?) = ?)`', put: 'AND (? IS NULL OR ? IS NOT NULL OR ? IS NOT NULL)`', check: UNIT_SERVER, fails: 'a "finished" with a wrong count is refused' },
  { what: 'the server compares the value of a repeated attempt id', file: 'api/src/learning-student.js',
    find: "    if (!sameStoredValue(JSON.parse(a.answer), answer)) throw new HttpError(409, 'attempt_id_conflict');", put: '', check: UNIT_SERVER, fails: 'Q12: the same id with another value or item is a conflict' },
  { what: 'the server refuses a count that is not a whole number from 0 up', file: 'api/src/learning-student.js',
    find: "  if (!Number.isSafeInteger(body.seen) || body.seen < 0) throw new HttpError(400, 'invalid_request', { field: 'seen' });", put: '', check: UNIT_SERVER, fails: 'is refused as invalid' },
  // Audit findings QB-I1 and QB-I2 (docs/QUEUE_STEP_B_AUDIT.md): a wait on storage is followed by a
  // check that the child, the sign-in and the screen are still the same; damage is never "Saved.".
  { what: 'QB-I1: starting a step stops if the sign-in changed while the count of answers was being kept', file: 'site/js/lesson-home.js',
    find: '  still();\n  await runSession(payload, render);', put: '  await runSession(payload, render);', check: WAITS, fails: 'FAIL QB-I1 starting or going back to a step' },
  { what: 'QB-I1: starting a step asks the server for nothing if the sign-in changed while answers were being sent', file: 'site/js/lesson-home.js',
    find: '  const sent = await flush();\n  still();', put: '  const sent = await flush();', check: WAITS, fails: 'FAIL QB-I1 starting or going back to a step' },
  { what: 'QB-I1: the line under a question is not followed by a new screen if the sign-in changed while the queue was read', file: 'site/js/lesson-session.js',
    find: '  const state = await queueState();\n  still();\n  const n = state.waiting;', put: '  const state = await queueState();\n  const n = state.waiting;', check: WAITS, fails: 'FAIL QB-I1 starting or going back to a step' },
  { what: 'QB-I1: "not finished" is not drawn if the sign-in changed while the queue was read', file: 'site/js/lesson-session.js',
    find: '  const state = await queueState();\n  still();\n  // A question still has', put: '  const state = await queueState();\n  // A question still has', check: WAITS, fails: 'FAIL QB-I1 a "finished" that cannot be sent' },
  { what: 'QB-I1: the lessons page with no connection is not drawn if the sign-in changed while the queue was read', file: 'site/js/lesson-home.js',
    find: '    const kept = await queueState();\n    still();', put: '    const kept = await queueState();', check: WAITS, fails: 'FAIL QB-I1 the lessons page with no connection' },
  { what: 'QB-I1: "I\'m done" ends no sign-in if the sign-in changed while answers were being sent', file: 'site/js/lesson-home.js',
    find: '  if (replaced() || (session === null', put: '  if ((session === null', check: WAITS, fails: 'FAIL QB-I1 "I\'m done"' },
  { what: 'QB-I1: the parent\'s learning record is not drawn if the sign-in changed while this browser\'s storage was read', file: 'site/js/studio.js',
    find: '  still();\n  const nextText', put: '  const nextText', check: WAITS, fails: "FAIL QB-I1 the parent's learning record" },
  { what: 'QB-I2: a damaged record is never "Saved." under a question', file: 'site/js/lesson-session.js',
    find: 'const cannotCheck = state.unreadable || state.damaged > 0;', put: 'const cannotCheck = state.unreadable;', check: WAITS, fails: 'FAIL QB-I2: with a damaged list from an older page' },
  // Re-audit findings QB-R1 and QB-R2 (docs/QUEUE_STEP_B_REAUDIT.md): the screen after a step says
  // what else is open; damage holds no "finished" back and keeps no step closed.
  { what: 'QB-R1: the screen after a step does not say "Saved." alone while something else is open', file: 'site/js/lesson-session.js',
    find: "clean ? 'Saved.' : 'This part is finished and saved.'),", put: "'Saved.'),", check: DONE, fails: 'FAIL QB-R1: with a damaged list from an older page' },
  { what: 'QB-R1: the screen after a step shows the notices of what else is open', file: 'site/js/lesson-session.js',
    find: "    waitingNote(state.waiting, result.reason), queueNotes(state),\n    h('button', { id: 'stage-continue'", put: "    h('button', { id: 'stage-continue'", check: DONE, fails: 'FAIL QB-R1: with a damaged list from an older page' },
  { what: 'QB-R1: the screen after a step is not drawn if the sign-in changed while the queue was read', file: 'site/js/lesson-session.js',
    find: '  const state = await queueState();\n  still();\n  const clean', put: '  const state = await queueState();\n  const clean', check: WAITS, fails: 'FAIL QB-I1 finishing a step' },
  { what: 'QB-R2: a damaged answer does not hold the "finished" of its step back', file: 'site/js/queue-store.js',
    find: '&& o.sessionId === ref.sessionId && willBeSent(o));', put: "&& o.sessionId === ref.sessionId && o.state === 'waiting');", check: DONE, fails: 'FAIL QB-R2: a damaged answer of the step does not hold' },
  { what: 'QB-R2: a damaged "finished" does not keep its step closed', file: 'site/js/queue-store.js',
    find: 'filter((o) => mine(o) && willBeSent(o))', put: "filter((o) => mine(o) && o.state === 'waiting')", check: DONE, fails: 'FAIL QB-R2: a damaged "finished" does not keep its step closed' },
  // Second re-audit finding QB-R3 (docs/QUEUE_STEP_B_REAUDIT_2.md).
  { what: 'QB-R3: a step left closing by a damaged "finished" stays closing while another "finished" will be sent', file: 'site/js/queue.js',
    find: '  if (closers.length > 0) return { ...session, closedBy: closers[0] };\n', put: '', check: DONE, fails: 'FAIL QB-R3: with a damaged first "finished" and a healthy second one' },
  { what: 'the same rule, as the unit tests see it', file: 'site/js/queue.js',
    find: '  if (closers.length > 0) return { ...session, closedBy: closers[0] };\n', put: '', check: UNIT_RULES, fails: 'it stays closing while another "finished" will be sent' },
  { what: 'QB-R3: a reply to a "finished" is applied to the step as repaired, so a refusal of the one now closing it reopens it', file: 'site/js/queue-store.js',
    find: '(await soundSession(s, owner, ref.sessionId)) ?? { owner, sessionId: ref.sessionId };', put: '(await sessionOf(s, owner, ref.sessionId)) ?? { owner, sessionId: ref.sessionId };', check: DONE, fails: 'FAIL QB-R3: when the server refuses that second "finished"' },
];
const CONTROLS = [UNIT_RULES, UNIT_SERVER, TABS, FINISH, REPLIES, OLD, RECORDS, WAITS, DONE];

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const dir = mkdtempSync(path.join(tmpdir(), 'gek-queue-removals-'));
for (const entry of ['api', 'tests', 'tools', 'content', 'site', 'publish', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });

const LIMIT_MS = 400000;
/**
 * Run one check in the copy. Returns { passed, output }. The check runs in a process group of its
 * own, and the whole group is ended afterwards, so that a check stopped half-way cannot leave its
 * test server or its browser running.
 */
function run(check) {
  const args = check.includes('/unit/') ? ['--test', check] : [check];
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, ...(process.env.CHROME_PATH ? { CHROME_PATH: process.env.CHROME_PATH } : {}) };
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: dir, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    const endGroup = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* the group has already ended */ } };
    const timer = setTimeout(endGroup, LIMIT_MS);
    child.on('close', (code) => { clearTimeout(timer); endGroup(); resolve({ passed: code === 0, output }); });
  });
}

let problems = 0;
const report = (ok, text) => { if (!ok) problems += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
try {
  if (!only) {
    for (const check of CONTROLS) {
      const { passed, output } = await run(check);
      report(passed, `control, nothing removed: ${check} passes`);
      if (!passed) console.log(output.split('\n').slice(0, 12).join('\n'));
    }
  }
  for (const removal of REMOVALS.filter((r) => !only || r.what.includes(only))) {
    const file = path.join(dir, removal.file);
    const original = readFileSync(file, 'utf8');
    const parts = [removal, ...(removal.also ? [removal.also] : [])];
    const counts = parts.map((part) => original.split(part.find).length - 1);
    if (counts.some((count) => count !== 1)) { report(false, `${removal.what}: the text to remove was found ${counts.join(' and ')} times in ${removal.file}`); continue; }
    writeFileSync(file, parts.reduce((text, part) => text.replace(part.find, part.put), original));
    const { passed, output } = await run(removal.check);
    writeFileSync(file, original);
    const noticed = !passed && output.includes(removal.fails);
    report(noticed, `removed: ${removal.what} (${removal.file}). ${removal.check} ${passed ? 'still PASSED' : noticed ? `failed at "${removal.fails}"` : `failed, but not at "${removal.fails}"`}`);
    // What went wrong is at the first FAIL; the last lines may be only what the test server printed.
    if (!passed && !noticed) { const lines = output.split('\n').filter((line) => line.trim()); console.log(lines.slice(Math.max(0, lines.findIndex((line) => line.includes('FAIL')))).slice(0, 14).join('\n')); }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(problems === 0 ? '\nEvery removal was noticed where expected, and every control passed.' : `\n${problems} problem(s).`);
process.exit(problems === 0 ? 0 : 1);
