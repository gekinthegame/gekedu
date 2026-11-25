#!/usr/bin/env node
// Check X11 (docs/FAMILY_TRACK.md): removing separation is noticed.
//
// In a scratch copy of the project, each condition that keeps one family's (or one child's) rows
// apart is removed in turn, and the tests are run. Every removal must make at least one test fail
// one of its own assertions. A removal that no test notices is printed as MISSED and the script
// exits with 1. A run that ends any other way (it timed out, or failed without a test's assertion
// failing) proves nothing: it is tried once more, and if it is still unclear it is reported as
// UNCLEAR and the script exits with 2. It is never counted as noticed.
//
// The condition is replaced by one that is always true and still names the owner, so the doorway
// in api/src/scope.js does not refuse the statement: what is being tested is the tests' ability to
// see data leaking, not the doorway. (The doorway has its own test, tests/unit/scope.test.mjs.)
//
//   node tests/mutation-families.mjs [--only <text>] [--jobs 4] [--list] [--logs <folder>]
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mutationResult } from './helpers/mutation-result.mjs';
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? fallback : process.argv[i + 1]; };
const FILES = ['api/src/app.js', 'api/src/learning.js'];
const SQL = [
  ['family_id = @family', '@family IS NOT NULL', 'family'],
  ['child_id = @child', '@child IS NOT NULL', 'child'],
];
// Conditions written in code rather than in a query.
const CODE = [
  ['api/src/app.js', "if (cookieFor(row.role) !== cookieName) return null;", '', "an operator sign-in is read only from the operator's cookie"],
  ['api/src/app.js', "(!c.device || c.device.id !== row.device_id || c.device.familyId !== row.family_id)", '(!c.device)', "a child's sign-in works only on the computer it was made on"],
  ['api/src/app.js', "if (request.headers.get(FOR_HEADER) !== `${c.session.familyId}.${c.session.childId}`) throw new HttpError(409, 'wrong_child');", '', 'a change says which child it is for'],
  ['api/src/app.js', "if (c.device.familyId !== c.session.familyId) throw new HttpError(409, 'device_of_another_family');", '', 'a computer belongs to one family'],
  ['api/src/app.js', "if (passkey.family_id !== row.family_id || passkey.legacy !== 1 || !allowed.includes(passkey.id)) throw new WebAuthnError('passkey not allowed for this sign-in');", '', 'the older-passkey path accepts only the passkeys it named'],
  ['api/src/app.js', "if (handle === null) throw refuse('user handle missing');", '', 'a passkey must say whose it is'],
  ['api/src/app.js', "    if (!(await equalSecret(handle, account.user_handle))) throw refuse('user handle mismatch');\n  }\n  try {", "  }\n  try {", 'the user handle must be the account\'s'],
  ['api/src/app.js', "if (!session || (named && named !== session.publicId)) return { ok: true, ended: false };", "if (!session) return { ok: true, ended: false };", 'a named sign-out ends only the sign-in it names'],
  // Family conditions written with a plain "?" (in statements that run before a family is known,
  // or on tables that belong to no family). The search for "@family" above does not find these.
  ['api/src/app.js', `await shared(c.db).run("DELETE FROM challenge WHERE purpose = 'register' AND family_id = ?", familyId);`, `await shared(c.db).run("DELETE FROM challenge WHERE purpose = 'register' AND ? IS NOT NULL", familyId);`, "finishing a recovery cancels only this family's unfinished passkey registrations"],
  ['api/src/app.js', `"DELETE FROM challenge WHERE purpose = 'register' AND family_id = ? AND bound_session <> ?"`, `"DELETE FROM challenge WHERE purpose = 'register' AND ? IS NOT NULL AND bound_session <> ?"`, "replacing a recovery code cancels only this family's unfinished passkey registrations"],
  // Claimed equivalent (fifth entry: the fact it rests on). Run and reported like the others below.
  ['api/src/app.js', "if (row.family_id !== c.session.familyId) throw new HttpError(400, 'challenge_invalid');", '', 'a registration challenge is for the family that began it',
    "U1+U3: the challenge was already matched to the one sign-in that began it, by that sign-in's unique token, and a sign-in never changes family"],
  ['api/src/app.js', "'EXISTS (SELECT 1 FROM parent WHERE family_id = ? AND recovery_hash = ?)'", "'EXISTS (SELECT 1 FROM parent WHERE ? IS NOT NULL AND recovery_hash = ?)'", 'a recovery sign-in is made only while the code still belongs to that family',
    'U7: a recovery code belongs to one family only (the database refuses a second family with the same code), so the code alone decides the family'],
  ['api/src/app.js', "AND role = 'parent-recovery' AND family_id = ? AND expires_at > ?)", "AND role = 'parent-recovery' AND ? IS NOT NULL AND expires_at > ?)", "a recovery is finished only while this family's recovery sign-in still exists",
    'U1: the recovery sign-in is found by its token, which is unique across the service'],
  ['api/src/learning.js', "if (!CHILD_ID.test(wanted) || !(await family.first('SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', wanted))) throw new HttpError(404, 'not_found');", '', "a parent may only ask about their own child"],
];

// Equivalent conditions. Removing one of these cannot change what the application does, because a
// fact that is checked elsewhere already guarantees the same thing. Each names that fact: one of
// U1 to U6 in tests/unit/ownership-invariants.test.mjs, which fails if the fact stops being true.
// They are still removed and run, like every other condition, and reported separately: if a test
// DOES notice one, the claim was wrong and the script fails until it is taken off this list.
// (Audit finding F1-I2 disproved two earlier entries, which assumed the other family's lesson was
// identical and that nothing changes between a check and a write. Every entry below was looked at
// again for both: a different version or state in another family, and a change in the gap.)
// A line is matched by the text it contains.
const EQUIVALENT = [
  ['api/src/app.js', "const made = 'EXISTS (SELECT 1 FROM session WHERE token_hash = ? AND family_id = @family)'", 'U1: a sign-in is found by its token, which is unique across the service, and that row was written by this same request'],
  ['api/src/app.js', "UPDATE child SET display_name = ? WHERE id = ? AND family_id = @family", "U1+U3: the line before it has refused a child that is not this family's; a child's id is unique and a child never changes family or is deleted, so nothing can change in the gap"],
  ['api/src/app.js', "UPDATE child SET picture_hash = ?, picture_salt = ?, pictures_set_at = ? WHERE id = ? AND family_id = @family", "U1+U3: as above, the route has refused a child that is not this family's, and that cannot change in the gap"],
  ['api/src/app.js', "DELETE FROM session WHERE family_id = @family AND role = 'student' AND child_id = ?", "U2+U3: the database lets a sign-in name only a child of its own family, and the route has refused a child that is not this family's"],
  ['api/src/app.js', "DELETE FROM session WHERE family_id = @family AND role = 'student' AND device_id = ?", "U2+U3: the database lets a sign-in name only a computer of its own family, and this computer was found to be this family's"],
  ['api/src/app.js', "UPDATE device SET last_seen_at = ? WHERE id = ? AND family_id = @family", "U1+U3: a computer's id is unique and a computer never changes family (revoking keeps the row; approving again makes a new id)"],
  ['api/src/app.js', "first('SELECT display_name, created_at FROM child WHERE id = ? AND family_id = @family', c.session.childId)", "U1+U2: the child id comes from the server's own sign-in record, which the database ties to this family"],
  ['api/src/learning.js', "const mine = 'EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND completion_token = ?)'", "U6: the token is random and made new by this request, so no other child's step can carry it"],
  ['api/src/learning.js', "AND EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1)", "U4: every write containing this ends by recording the switch, which the database rejects (undoing the whole write) unless this child's own destination is open; it can only become open in that write if it was this child's own unfinished, set-aside work"],
  ['api/src/learning.js', "sql: ` AND EXISTS (SELECT 1 FROM mastery WHERE child_id = @child AND standard = ?)", "U5: the next line requires this child's own review to be due, and a review schedule exists only for a child who has that mastery"],
];

function mutations() {
  const list = [];
  for (const file of FILES) {
    const text = readFileSync(path.join(ROOT, file), 'utf8');
    for (const [find, replace, kind] of SQL) {
      let at = text.indexOf(find);
      let n = 0;
      while (at !== -1) {
        const line = text.slice(0, at).split('\n').length;
        const where = text.slice(text.lastIndexOf('\n', at) + 1, text.indexOf('\n', at)).trim().slice(0, 110);
        const position = at;   // this removal's own place; `at` moves on
        const fullLine = text.slice(text.lastIndexOf('\n', at) + 1, text.indexOf('\n', at));
        const same = EQUIVALENT.find(([f, snippet]) => f === file && fullLine.includes(snippet));
        list.push({ name: `${file}:${line} ${kind} condition #${n += 1}: ${where}`, file, equivalent: same ? same[2] : null, apply: (source) => {
          if (source.slice(position, position + find.length) !== find) throw new Error(`${file} changed while the removals were running`);
          return source.slice(0, position) + replace + source.slice(position + find.length);
        } });
        at = text.indexOf(find, at + 1);
      }
    }
  }
  for (const [file, find, replace, why, equivalent = null] of CODE) {
    list.push({ name: `${file} rule: ${why}`, file, equivalent, apply: (source) => {
      if (source.split(find).length !== 2) throw new Error(`the rule "${why}" was not found exactly once in ${file}; update tests/mutation-families.mjs`);
      return source.replace(find, replace);
    } });
  }
  return list;
}

function run(mutation, dir, attempt = 1) {
  return new Promise((resolve) => {
    const tests = [...readdirSync(path.join(dir, 'tests', 'unit')).filter((f) => f.endsWith('.test.mjs')).map((f) => `tests/unit/${f}`),
      ...readdirSync(path.join(dir, 'tests', 'api')).filter((f) => f.endsWith('.test.mjs') && f !== 'startup.test.mjs').map((f) => `tests/api/${f}`)];
    const child = spawn(process.execPath, ['--test', '--test-concurrency=2', '--test-reporter', './tests/helpers/mutation-reporter.mjs', ...tests], { cwd: dir, env: { PATH: process.env.PATH }, stdio: ['ignore', 'pipe', 'pipe'] });
    let report = '';
    let stderr = '';
    child.stdout.on('data', (c) => { report += c; });
    child.stderr.on('data', (c) => { stderr += c; });
    child.on('error', (err) => { stderr += err.stack; });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, 240000);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      const result = mutationResult({ code, signal, timedOut, report });
      // Every catch retains its named assertion and stack, alongside controls and equivalents.
      const logs = arg('logs', null);
      if (logs) {
        mkdirSync(logs, { recursive: true });
        const id = createHash('sha256').update(mutation.name).digest('hex').slice(0, 16);
        writeFileSync(path.join(logs, `${id}-${attempt}.json`), JSON.stringify({ name: mutation.name,
          equivalent: mutation.equivalent ?? null, control: Boolean(mutation.control), attempt,
          code, signal, timedOut, ...result, report, stderr }, null, 2) + '\n');
      }
      resolve({ ...result, first: result.failed.slice(0, 3).join(' | ') || result.why });
    });
  });
}
/** Run once; an unclear result is tried a second time before it is reported. */
async function settle(mutation, dir) {
  const first = await run(mutation, dir);
  return first.outcome === 'unclear' ? run(mutation, dir, 2) : first;
}

const only = arg('only', null);
const jobs = Number(arg('jobs', '3'));
const every = mutations().filter((m) => !only || m.name.includes(only));
const same = every.filter((m) => m.equivalent);
const real = every.filter((m) => !m.equivalent);
for (const [file, snippet] of EQUIVALENT) {
  if (!readFileSync(path.join(ROOT, file), 'utf8').includes(snippet)) throw new Error(`a condition listed as equivalent in tests/mutation-families.mjs is no longer in ${file}: ${snippet.slice(0, 60)}`);
}
if (process.argv.includes('--list')) { for (const m of every) console.log(`${m.equivalent ? 'equivalent  ' : 'removal     '}${m.name}`); process.exit(0); }
// Controls: the same run with nothing removed, at the start, in the middle, and at the end, while
// the others are running. A control that fails means failures here can come from something other
// than a removal (an overloaded computer, for instance), and the whole result is thrown out.
const control = (n) => ({ name: `control ${n}: nothing removed`, file: FILES[0], control: true, apply: (source) => source });
const all = [control(1), ...real.slice(0, Math.ceil(real.length / 2)), control(2), ...real.slice(Math.ceil(real.length / 2)), ...same, control(3)];
console.log(`${real.length} removals to try and ${same.length} conditions claimed equivalent, ${jobs} at a time, with three controls.\n`);
const missed = [];
const unclear = [];
const wronglyEquivalent = [];
const badControls = [];
let next = 0;
async function worker() {
  for (;;) {
    const mutation = all[next];
    next += 1;
    if (!mutation) return;
    const dir = mkdtempSync(path.join(tmpdir(), 'gek-mutate-'));
    try {
      for (const entry of ['api', 'tests', 'tools', 'content', 'site', 'publish', 'recovery', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
      const target = path.join(dir, mutation.file);
      const original = readFileSync(target, 'utf8');
      const changed = mutation.apply(original);
      // Exactly one condition is different, and nothing else.
      if (!mutation.control && (changed === original || Math.abs(changed.length - original.length) > 400)) throw new Error(`"${mutation.name}" did not change exactly one rule`);
      writeFileSync(target, changed);
      const result = await settle(mutation, dir);
      if (mutation.control) {
        if (result.outcome !== 'passed') badControls.push(`${mutation.name}: ${result.first}`);
        console.log(`${result.outcome !== 'passed' ? 'CONTROL FAILED' : 'control ok'}  ${mutation.name}${result.outcome !== 'passed' ? `\n        ${result.first}` : ''}`);
      } else if (result.outcome === 'unclear') {
        unclear.push(`${mutation.name}: ${result.why}`);
        console.log(`UNCLEAR  ${mutation.name}\n        ${result.why}, twice`);
      } else if (mutation.equivalent) {
        if (result.outcome === 'caught') wronglyEquivalent.push(`${mutation.name}\n      noticed by: ${result.first}`);
        console.log(`${result.outcome === 'caught' ? 'NOT EQUIVALENT' : 'equivalent, as claimed'}  ${mutation.name}${result.outcome === 'caught' ? `\n        noticed by: ${result.first}` : ''}`);
      } else {
        if (result.outcome !== 'caught') missed.push(mutation.name);
        console.log(`${result.outcome === 'caught' ? 'caught' : 'MISSED'}  ${mutation.name}${result.outcome === 'caught' ? `\n        by ${result.failed.length} test${result.failed.length === 1 ? '' : 's'}: ${result.first}` : ''}`);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
await Promise.all(Array.from({ length: jobs }, worker));
if (badControls.length) { console.log(`\nUNRELIABLE: a run with nothing removed failed, so the results above prove nothing.\n${badControls.map((c) => `  - ${c}`).join('\n')}`); process.exit(2); }
console.log(`\n${real.length - missed.length - unclear.filter((u) => real.some((m) => u.startsWith(m.name))).length} of ${real.length} removals were noticed by a test's own assertion. All three controls passed.`);
if (same.length) console.log(`\n${same.length} further conditions are claimed equivalent. Each was removed and run as well; "equivalent, as claimed" above means no test changed.\nThey are not counted as noticed. Each rests on a fact checked by tests/unit/ownership-invariants.test.mjs:\n${same.map((m) => `  - ${m.name}\n      ${m.equivalent}`).join('\n')}`);
if (missed.length) console.log(`\nNot noticed:\n${missed.map((m) => `  - ${m}`).join('\n')}`);
if (wronglyEquivalent.length) console.log(`\nClaimed equivalent, but a test noticed the removal. Take these off the EQUIVALENT list:\n${wronglyEquivalent.map((m) => `  - ${m}`).join('\n')}`);
if (unclear.length) console.log(`\nUnclear (neither noticed nor passed):\n${unclear.map((m) => `  - ${m}`).join('\n')}`);
if (missed.length || wronglyEquivalent.length) process.exit(1);
if (unclear.length) process.exit(2);
