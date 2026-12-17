// Each safeguard of lesson format part L5b (docs/LESSON_FORMAT_L5.md sections 4 and 5) is taken
// out of a scratch copy in turn; a named check of tests/unit/game-previews.test.mjs must then fail.
//
//   node tests/game-preview-removals.mjs [--only <part of a name>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const report = (line) => process.stdout.write(`${line}\n`);
const SUITE = ['--test', 'tests/unit/game-previews.test.mjs', 'tests/unit/play-deadlines.test.mjs'];
const tag = (label) => new RegExp(`✖ [^\\n]*${label}`);
const entry = (file) => (name, label, from, to = '') => ({ name, file, expect: tag(label), from, to });

const prev = entry('api/src/game-preview.js');
const pass = entry('api/src/game-preview-pass.js');
const srv = entry('tools/lib/game-server.mjs');
const worked = entry('api/src/game-worked.js');
const dev = entry('tools/dev-server.mjs');
const deadlines = entry('site/js/play-deadlines.js');

const REMOVALS = [
  prev('K12 preview does not refuse cleanly when lessonMarking is absent', 'K12:', "async function startPreview(c, actorRole) {\n  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');", 'async function startPreview(c, actorRole) {'),
  prev('G2 completing an operator preview does not write library_game_preview', 'G2:', "  if (sitting.actor_role !== 'operator' || sitting.completion_recorded === 1) return [];", '  return [];'),
  prev('G7 workedAnswer runs on tries 1 and 2 before item is done', 'G7 \\+ G8', '  const worked = done ? workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct }) : null;', '  const worked = workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct });'),
  prev('G8 timeout skip does not persist no_clock on the item', 'G7 \\+ G8', "  await db.run('UPDATE game_preview_item SET no_clock = 1 WHERE sitting_id = ? AND item_id = ?', sitting.id, itemId);"),
  prev('G14 submitting an answer is allowed before continue clears pending_continue', 'G14 \\+ G2:', '  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {', '  if (!item || item.item_id !== itemId) {'),
  worked('G14 worked gameMessage allows strings longer than 200 chars', 'G14: workedAnswer', "  if (typeof text !== 'string' || text.length === 0 || text.length > MAX_GAME_MESSAGE) return null;", "  if (typeof text !== 'string' || text.length === 0) return null;"),
  prev('G12 parent is allowed to preview an unreleased lesson', 'G12 \\+ G9:', "  if (actorRole === 'parent' && lesson.state !== 'released') throw new HttpError(404, 'not_found');"),
  pass('G12 parent is allowed to preview another actor sitting id', 'G12 \\+ G9:', "    'SELECT * FROM game_preview_sitting WHERE id = ? AND actor_role = ? AND actor_id = ?',", "    'SELECT * FROM game_preview_sitting WHERE id = ? AND (? IS NOT NULL) AND (? IS NOT NULL)',"),
  prev('G12 operator preview routes accept parent role', 'G12 \\+ G9:', "  mountRole('/api/operator/game-previews', OPERATOR, 'operator');", "  mountRole('/api/operator/game-previews', PARENT, 'operator');"),
  srv('G11 tampered game file bytes are served without hash verification', 'G11:', '    if (sha256(bytes) !== row.sha256) return null;'),
  srv('G11 tampered game manifest is served without manifest hash verification', 'G11:', "    if (sha256(Buffer.from(game.manifest, 'utf8')) !== game.manifest_sha256) return null;"),
  srv('G13 game server accepts POST instead of returning 405', 'G13:', "    if (req.method !== 'GET' && req.method !== 'HEAD') return sendPlainRefusal(res, 405);"),
  srv('G13 revoked or expired draft passes still serve game files', 'G13:', "      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND revoked_at IS NULL AND expires_at > ?',", "      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND ? IS NOT NULL',"),
  srv('G13 newer operator sign-in does not revoke an older draft pass', 'G13:', '    return newer ? null : pass;', '    return pass;'),
  srv('G13 operator idle timeout does not revoke the draft pass', 'G13:', '    if (endsIdle(sess.role) && idleEnded({ now: currentNow, config }, sess.active_at)) return null;'),
  dev('G13 /play.html widens frame-src CSP to wildcard', 'G13:', "        'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self' ${apiOrigin}; frame-src ${frameSrc}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'`,", "        'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self' ${apiOrigin}; frame-src *; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'`,"),
  pass('L5B-3 resume extends draft pass past original 30m deadline', 'L5B-2 \\+ L5B-3', '      sitting.theme_id, sitting.theme_version, c.now, oldPass.expires_at,', '      sitting.theme_id, sitting.theme_version, c.now, c.now + DRAFT_PASS_MS,'),
  pass('L5B-3 ended sitting still allows subsequent reads/attempts', 'L5B-2 \\+ L5B-3', "  if (!allowEndedRead && sitting.ended_at !== null) throw new HttpError(409, 'preview_ended');"),
  prev('L5B-5 final continue omits completion receipt write', 'L5B-5:', '    ...(doneAll ? completionStmts(c, db, sitting) : []),'),
  prev('L5B-6 replayed Q1 continue does not return replayed status', 'L5B-2 \\+ L5B-3 \\+ L5B-6:', "  if (target.idx < sitting.current_index) {\n    if (target.worked_json) return { sitting: sittingView(sitting, items, c.env, pass, c.now), replayed: true };\n    throw new HttpError(409, 'not_pending_continue');\n  }"),
  srv('L5B-8 draft pass serves mismatched ?t= theme query', 'G13:', '      if (pinnedTheme && (parsed.id !== pinnedTheme.id || parsed.version !== pinnedTheme.version)) return undefined;'),
  prev('L5B-3 startKey reuse allows mismatched stage or mode', 'L5B-2 \\+ L5B-3', "        || existing.stage_name !== targetStage.name || existing.mode !== chosenMode) {", "        || existing.game_version !== game.version) {"),
  dev('L5B-8 expired or wrong-game draft ticket is still accepted on claim', 'L5B-2 \\+ L5B-3', "  if (entry.expiresAt <= now || entry.sessionTokenHash !== sessionTokenHash || entry.gameId !== gameId\n    || entry.gameVersion !== gameVersion || entry.manifestSha256 !== manifestSha256) return null;", "  if (false) return null;"),
  deadlines('L5B-2 local idle deadline check is omitted in enforceDeadlines', 'L5B-2', "    if (m.idleUntil !== null && now >= m.idleUntil) {\n      markClearedFn(roleParam, m.actorSessionId);\n      onSignOut(m, 'This page was closed. Sign in again to continue.');\n      return false;\n    }", '    if (false) { onSignOut(m); return false; }'),
  deadlines('L5B-2 local draft deadline check is omitted in enforceDeadlines', 'L5B-2', "    if (roleParam === 'operator' && m.draftUntil !== null && now >= m.draftUntil) {\n      onDraftExpired(m);\n      return false;\n    }", '    if (false) { onDraftExpired(m); return false; }'),
  deadlines('L5B-2 out-of-order older idle reply overwrites newer deadline', 'L5B-2', '    if (at < m.lastIdleSentAt) return;', '    if (false) return;'),
  deadlines('L5B-2 idle expiry omits cleared-session lock', 'L5B-2', "      markClearedFn(roleParam, m.actorSessionId);\n      onSignOut(m, 'This page was closed. Sign in again to continue.');", "      onSignOut(m, 'This page was closed. Sign in again to continue.');"),
  deadlines('L5B-2 admitSession bypasses cleared-session check', 'L5B-2', "  if (!session || !checkCleared(roleParam, session)) return 'open';", "  return 'open';"),
  deadlines('L5B-2 admitSession ends sign-in still shown in another tab', 'L5B-2', "  if (shown) return 'passkey';", "  if (shown && !session) return 'passkey';"),
];

const only = process.argv.indexOf('--only') === -1 ? '' : process.argv[process.argv.indexOf('--only') + 1];
const chosen = REMOVALS.filter((r) => r.name.includes(only));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-gprev-removals-'));
let failed = 0;
try {
  for (const name of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) {
    cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true });
  }
  for (const pair of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, pair[0]), { recursive: true });
    cpSync(path.join(ROOT, ...pair), path.join(dir, ...pair), { recursive: true });
  }
  const run = (args) => {
    const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 120000 });
    return { code: r.status, text: `${r.stdout}\n${r.stderr}` };
  };
  const control = run(SUITE);
  if (control.code !== 0) failed += 1;
  report(control.code === 0 ? '  ok   control: game-previews checks pass on unchanged copy' : `  FAIL control:\n${control.text.slice(-2000)}`);

  for (const r of chosen) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = original.split(r.from).length - 1;
    if (found !== 1) {
      failed += 1;
      report(`  FAIL ${r.name}: target matched ${found} times (expected 1)`);
      continue;
    }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const result = run(SUITE);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) report(`---- output ----\n${result.text.slice(-2500)}\n---- end ----`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} L5b removals were noticed; control passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
