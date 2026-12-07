#!/usr/bin/env node
// Check X11 (docs/FAMILY_TRACK.md) and L13 (docs/FAMILY_TRACK_F2.md): removing separation is noticed.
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
const FILES = ['api/src/app.js', 'api/src/learning-base.js', 'api/src/learning-parent.js', 'api/src/learning-record.js', 'api/src/learning-start.js', 'api/src/learning-state.js', 'api/src/learning-student.js', 'api/src/learning.js', 'api/src/library.js'];
// Each is found with the table alias in front of it, if it has one ("p.family_id = @family").
const SQL = [
  [/(?:\b[a-z_]+\.)?family_id = @family/g, '@family IS NOT NULL', 'family'],
  [/(?:\b[a-z_]+\.)?child_id = @child/g, '@child IS NOT NULL', 'child'],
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
  // ---- family slice F2: the library, and each child's lessons (L13) ----
  ["api/src/learning-start.js", "FROM child_lesson WHERE child_id = @child AND pack_id = ? AND version = ? AND state = 'approved')", "FROM child_lesson WHERE child_id = @child AND pack_id = ? AND version = ? AND state IS NOT NULL)", "rule 1 at the start of work: the lesson is approved, not stopped, for this child"],
  ["api/src/learning-start.js", "FROM child_lesson WHERE child_id = @child AND pack_id = ? AND version = ? AND state = 'approved')", "FROM child_lesson WHERE child_id = @child AND pack_id = ? AND ? IS NOT NULL AND state = 'approved')", "rule 1 at the start of work: it is this version that is approved for the child"],
  ["api/src/learning-start.js", "AND p.state = 'approved' AND p.sha256 = ? AND ${NOT_WITHDRAWN})${checkRule.sql}", "AND p.sha256 = ? AND ${NOT_WITHDRAWN})${checkRule.sql}", "rule 2 at the start of work: the family's version is approved, not retired"],
  ["api/src/learning-start.js", "AND p.state = 'approved' AND p.sha256 = ? AND ${NOT_WITHDRAWN})${checkRule.sql}", "AND p.state = 'approved' AND ? IS NOT NULL AND ${NOT_WITHDRAWN})${checkRule.sql}", "the start of work names the hash it pinned", "L10: a family's version row never changes, and the hash was read from that same row a moment before"],
  ["api/src/learning-start.js", "AND p.state = 'approved' AND p.sha256 = ? AND ${NOT_WITHDRAWN})${checkRule.sql}", "AND p.state = 'approved' AND p.sha256 = ?)${checkRule.sql}", "rule 3 at the start of work: the exact lesson has not been withdrawn"],
  ["api/src/learning-base.js", "AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}\n     ORDER BY p.version DESC LIMIT 1", "AND p.pack_id = ? AND p.state = 'approved' AND ${NOT_WITHDRAWN}\n     ORDER BY p.version DESC LIMIT 1", "what is offered to a child: a stopped lesson is not offered"],
  ["api/src/learning-base.js", "AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}\n     ORDER BY p.version DESC LIMIT 1", "AND p.pack_id = ? AND cl.state = 'approved' AND ${NOT_WITHDRAWN}\n     ORDER BY p.version DESC LIMIT 1", "what is offered to a child: a retired version is not offered"],
  ["api/src/learning-base.js", "AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}\n     ORDER BY p.version DESC LIMIT 1", "AND p.pack_id = ? AND cl.state = 'approved' AND p.state = 'approved'\n     ORDER BY p.version DESC LIMIT 1", "what is offered to a child: a withdrawn lesson is not offered"],
  ["api/src/learning-parent.js", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "AND rp.request_id = ? AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "the approval guard: every pair is now approved", "the statement before the guard, in the same atomic write, has just set every such row to approved"],
  ["api/src/learning-parent.js", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "AND rp.request_id = ? AND cl.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "the approval guard: the family's version is approved, not retired"],
  ["api/src/learning-parent.js", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND ${NOT_WITHDRAWN}\n       ) = ?)", "the approval guard: the family's version has the hash the request named", "L10: the look before the write matched the request's hash to this family's row (which never changes) or to the library's, and the family's pointer is created only with the library's hash"],
  ["api/src/learning-parent.js", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}\n       ) = ?)", "AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256\n       ) = ?)", "the approval guard: the exact lesson has not been withdrawn"],
  ["api/src/learning-parent.js", "JOIN pack_version p ON p.family_id = rp.family_id AND p.pack_id = rp.pack_id", "JOIN pack_version p ON p.pack_id = rp.pack_id", "the approval guard counts this family's own version only"],
  ["api/src/learning-parent.js", "JOIN child_lesson cl ON cl.child_id = rp.child_id AND cl.pack_id = rp.pack_id", "JOIN child_lesson cl ON cl.pack_id = rp.pack_id", "the approval guard counts each named child's own lesson only"],
  ["api/src/learning-parent.js", "AND l.sha256 = ? AND l.state = 'released'\n           AND NOT EXISTS", "AND l.sha256 = ?\n           AND NOT EXISTS", "a family takes a library version only while it is released", "L10: the look before the write refused a version that was not released, a library version never goes back to draft, and the guard refuses one withdrawn since"],
  ["api/src/learning-parent.js", "WHERE l.pack_id = ? AND l.version = ? AND l.sha256 = ? AND l.state = 'released'", "WHERE l.pack_id = ? AND l.version = ? AND ? IS NOT NULL AND l.state = 'released'", "a family takes a library version by the hash the parent previewed", "the guard at the end of the same write requires the family's row to carry the hash the request named"],
  ["api/src/learning-parent.js", "      if (held.state !== 'approved') return new HttpError(409, 'retired', { item });\n", "", "an approval is refused, by name, for a version retired before the library"],
  ["api/src/learning-parent.js", "      if (held.sha256 !== p.sha256) return new HttpError(409, library?.sha256 === p.sha256 ? 'different_lesson_in_family' : 'changed_since_preview', { item });\n", "", "an approval must name the hash of the version the family holds"],
  ["api/src/learning-parent.js", "      if (held.library_state === 'withdrawn') return new HttpError(409, 'not_available', { item });\n", "", "an approval of a withdrawn lesson the family holds is refused, and named"],
  ["api/src/learning-parent.js", "      if (library.state !== 'released') return new HttpError(409, 'not_available', { item });\n", "", "an approval of a library version that is not released is refused, and named"],
  ["api/src/learning-parent.js", "      if (library.sha256 !== p.sha256) return new HttpError(409, 'changed_since_preview', { item });\n", "", "an approval must name the hash of the released version"],
  ["api/src/learning-parent.js", "  if (row.payload_sha256 !== payload) throw new HttpError(409, 'request_id_conflict');\n", "", "a request id stands for one exact request"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'approved'\",", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state IS NOT NULL\",", "a stop changes, and records, only a lesson that was approved"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'approved'\",", "WHERE family_id = @family AND ? IS NOT NULL AND pack_id = ? AND version = ? AND state = 'approved'\",", "a stop is for the one child named"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'approved'\",", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND ? IS NOT NULL AND state = 'approved'\",", "a stop is for the one version named"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'\n", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state IS NOT NULL\n", "a bring-back changes, and records, only a lesson that was stopped"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'\n", "WHERE family_id = @family AND ? IS NOT NULL AND pack_id = ? AND version = ? AND state = 'stopped'\n", "a bring-back is for the one child named"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'\n", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND ? IS NOT NULL AND state = 'stopped'\n", "a bring-back is for the one version named"],
  ["api/src/learning-parent.js", "p.version = child_lesson.version AND p.state = 'approved' AND ${NOT_WITHDRAWN})`,", "p.version = child_lesson.version AND ${NOT_WITHDRAWN})`,", "a bring-back needs the family's version to be approved, not retired"],
  ["api/src/learning-parent.js", "p.version = child_lesson.version AND p.state = 'approved' AND ${NOT_WITHDRAWN})`,", "p.version = child_lesson.version AND p.state = 'approved')`,", "a bring-back is refused once the exact lesson is withdrawn"],
  ["api/src/learning-parent.js", "AND pack_id = ? AND version = ? AND change_id = ?)`,", "AND pack_id = ? AND version = ? AND ? IS NOT NULL)`,", "an audit entry is written only by the request that made the change"],
  ["api/src/learning-parent.js", "FROM library_pack l WHERE l.pack_id = ? AND l.version = ? AND l.state = 'released'\", packId, version);", "FROM library_pack l WHERE l.pack_id = ? AND l.version = ?\", packId, version);", "a parent can open only a released library version"],
  ["api/src/learning-parent.js", "       WHERE l.state = 'released'\n         AND NOT EXISTS", "       WHERE l.state IS NOT NULL\n         AND NOT EXISTS", "a parent is offered only released library versions"],
  ["api/src/learning-parent.js", "AND p.pack_id = l.pack_id AND p.version = l.version AND p.sha256 = l.sha256)\n", "AND p.pack_id = l.pack_id AND p.version = l.version)\n", "a library version is 'already yours' only when the family holds exactly that lesson"],
  ["api/src/library.js", "WHERE pack_id = ? AND version = ? AND state = 'draft' AND sha256 = ?\",\n        c.now, changeId", "WHERE pack_id = ? AND version = ? AND state = 'draft' AND ? IS NOT NULL\",\n        c.now, changeId", "a release is of the exact bytes the operator named, at the moment of writing"],
  ["api/src/library.js", "WHERE pack_id = ? AND version = ? AND state = 'draft' AND sha256 = ?\",\n        c.now, changeId", "WHERE pack_id = ? AND version = ? AND sha256 = ?\",\n        c.now, changeId", "only a draft is released", "L10: the database refuses to change a released or withdrawn version, so the write fails as a whole"],
  ["api/src/library.js", "SELECT ?, 'released', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND change_id = ?)", "SELECT ?, 'released', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND ? IS NOT NULL)", "a release is recorded only by the request that released it"],
  ["api/src/library.js", "WHERE pack_id = ? AND version = ? AND state = 'released'\",\n        c.now, reason", "WHERE pack_id = ? AND version = ?\",\n        c.now, reason", "only a released version is withdrawn"],
  ["api/src/library.js", "SELECT ?, 'withdrawn', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND change_id = ?)", "SELECT ?, 'withdrawn', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND ? IS NOT NULL)", "a withdrawal is recorded only by the request that withdrew it"],
  // Audit findings F2-I2 and the Bring back ruling (2026-11-25).
  ["api/src/library.js", " || c.body.sha256 !== row.sha256) throw new HttpError(409, 'changed_since_preview');", ") throw new HttpError(409, 'changed_since_preview');", "a release is refused unless the request names the hash of the draft that is read and checked"],
  ["api/src/learning-parent.js", "if (!usable || now.state !== 'approved') throw new HttpError(409, 'not_available');", "if (now.state !== 'approved') throw new HttpError(409, 'not_available');", "a bring-back of a withdrawn or retired version is refused whatever the child's state"],
  ["api/src/learning-parent.js", "p.pack_id = ? AND p.version = ? AND p.state = 'approved' AND ${NOT_WITHDRAWN}`, packId, version);", "p.pack_id = ? AND p.version = ? AND ${NOT_WITHDRAWN}`, packId, version);", "the bring-back refusal counts a version retired in this family"],
  ["api/src/learning-parent.js", "p.pack_id = ? AND p.version = ? AND p.state = 'approved' AND ${NOT_WITHDRAWN}`, packId, version);", "p.pack_id = ? AND p.version = ? AND p.state = 'approved'`, packId, version);", "the bring-back refusal counts a withdrawn version"],
  ["api/src/library.js", "    if (problems.length) throw new HttpError(409, 'pack_invalid', { problems });\n", "", "a lesson with problems is not released"],
  ["api/src/library.js", "    if (packOf(row).theme) throw new HttpError(409, 'themes_not_available');\n", "", "a lesson that pins a theme is not released yet"],
];

// Equivalent conditions. Removing one of these cannot change what the application does, because a
// fact that is checked elsewhere already guarantees the same thing. Each names that fact: one of
// U1 to U7 in tests/unit/ownership-invariants.test.mjs, or L10 in tests/unit/library.test.mjs (the
// database refuses any change to a family's version or a released library version), each of which
// fails if the fact stops being true.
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
  ['api/src/learning-student.js', "const mine = 'EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND completion_token = ?)'", "U6: the token is random and made new by this request, so no other child's step can carry it"],
  ['api/src/learning-start.js', "AND EXISTS (SELECT 1 FROM learning_session WHERE child_id = @child AND id = ? AND status = 'in-progress' AND set_aside = 1)", "U4: every write containing this ends by recording the switch, which the database rejects (undoing the whole write) unless this child's own destination is open; it can only become open in that write if it was this child's own unfinished, set-aside work"],
  ['api/src/learning-start.js', "sql: ` AND EXISTS (SELECT 1 FROM mastery WHERE child_id = @child AND standard = ?)", "U5: the next line requires this child's own review to be due, and a review schedule exists only for a child who has that mastery"],
  ["api/src/learning-parent.js", "const given = await all(c.q, 'SELECT child_id, pack_id, version, state FROM child_lesson WHERE family_id = @family');", "U1: the rows are looked up only under this family's own children's ids, and a child's id is unique across the service"],
  ["api/src/learning-parent.js", "SELECT @family, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM child_lesson WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND change_id = ?)", "U6: the change id is random and made new by this request, so no other family's row can carry it"],
  ["api/src/learning-parent.js", "SELECT @family, ?, k.id, ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family',", "U1+U3: the request was refused before this write unless every child named is this family's; a child's id is unique and a child never changes family"],
  ["api/src/learning-parent.js", "SELECT @family, k.id, ?, ?, 'approved', ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family", "U1+U3: as above, every child named was found to be this family's before the write, and that cannot change"],
  ["api/src/learning-parent.js", "if (!CHILD_ID.test(childId) || !(await first(c.q, 'SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');", "the next statement reads this family's own lesson row for that child and refuses with the same reply when there is none"],
  ["api/src/learning-parent.js", "const read = () => first(c.q, 'SELECT state, change_id FROM child_lesson WHERE family_id = @family AND child_id = ?", "U1+U3: the line before it has refused a child that is not this family's"],
  ["api/src/learning-parent.js", "UPDATE child_lesson SET state = 'stopped', changed_at = ?, change_id = ? WHERE family_id = @family AND child_id = ?", "U1+U3: the route has refused a child that is not this family's, and a child never changes family"],
  ["api/src/learning-parent.js", "SELECT COUNT(*) AS n FROM learning_session WHERE family_id = @family AND child_id = ? AND pack_id = ? AND pack_version = ?", "U1+U3: as above; the count is of that child's own unfinished work"],
  ["api/src/learning-parent.js", "WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'", "U1+U3: the route has refused a child that is not this family's, and a child never changes family"],
];

function mutations() {
  const list = [];
  for (const file of FILES) {
    const text = readFileSync(path.join(ROOT, file), 'utf8');
    for (const [pattern, replace, kind] of SQL) {
      let n = 0;
      for (const match of text.matchAll(pattern)) {
        const position = match.index;   // this removal's own place
        const find = match[0];
        const line = text.slice(0, position).split('\n').length;
        const fullLine = text.slice(text.lastIndexOf('\n', position) + 1, text.indexOf('\n', position));
        const where = fullLine.trim().slice(0, 110);
        const same = EQUIVALENT.find(([f, snippet]) => f === file && fullLine.includes(snippet));
        list.push({ name: `${file}:${line} ${kind} condition #${n += 1}: ${where}`, file, equivalent: same ? same[2] : null, apply: (source) => {
          if (source.slice(position, position + find.length) !== find) throw new Error(`${file} changed while the removals were running`);
          return source.slice(0, position) + replace + source.slice(position + find.length);
        } });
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
      for (const entry of ['api', 'tests', 'tools', 'content', 'site', 'publish', 'recovery', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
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
if (same.length) console.log(`\n${same.length} further conditions are claimed equivalent. Each was removed and run as well; "equivalent, as claimed" above means no test changed.\nThey are not counted as noticed. Each rests on a fact that has a test of its own:\n${same.map((m) => `  - ${m.name}\n      ${m.equivalent}`).join('\n')}`);
if (missed.length) console.log(`\nNot noticed:\n${missed.map((m) => `  - ${m}`).join('\n')}`);
if (wronglyEquivalent.length) console.log(`\nClaimed equivalent, but a test noticed the removal. Take these off the EQUIVALENT list:\n${wronglyEquivalent.map((m) => `  - ${m}`).join('\n')}`);
if (unclear.length) console.log(`\nUnclear (neither noticed nor passed):\n${unclear.map((m) => `  - ${m}`).join('\n')}`);
if (missed.length || wronglyEquivalent.length) process.exit(1);
if (unclear.length) process.exit(2);
