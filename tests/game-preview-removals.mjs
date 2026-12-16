// Each safeguard of lesson format part L5b (docs/LESSON_FORMAT_L5.md sections 4 and 5) is taken
// out of a scratch copy in turn; a named check of tests/unit/game-previews.test.mjs must then fail.
// The repository itself is never changed.
//
//   node tests/game-preview-removals.mjs [--only <part of a name>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const report = (line) => process.stdout.write(`${line}\n`);
const SUITE = ['--test', 'tests/unit/game-previews.test.mjs'];
const tag = (label) => new RegExp(`✖ [^\\n]*${label}`);

const REMOVALS = [
  {
    name: 'K12 preview does not refuse cleanly when lessonMarking is absent',
    file: 'api/src/game-preview.js',
    from: "  if (!c.env.lessonDealing || !c.env.lessonMarking) throw new HttpError(409, 'content_unavailable');",
    to: '',
    expect: tag('K12:'),
  },
  {
    name: 'G2 completing an operator preview does not write library_game_preview',
    file: 'api/src/game-preview.js',
    from: "  if (sitting.actor_role !== 'operator' || sitting.completion_recorded === 1) return false;",
    to: '  return false;',
    expect: tag('G2:'),
  },
  {
    name: 'G7 workedAnswer runs on tries 1 and 2 before item is done',
    file: 'api/src/game-preview.js',
    from: '  const worked = done ? workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct }) : null;',
    to: '  const worked = workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct });',
    expect: tag('G7 \\+ G8'),
  },
  {
    name: 'G8 timeout skip does not persist no_clock on the item',
    file: 'api/src/game-preview.js',
    from: "  await db.run('UPDATE game_preview_item SET no_clock = 1 WHERE sitting_id = ? AND item_id = ?', sitting.id, itemId);",
    to: '',
    expect: tag('G7 \\+ G8'),
  },
  {
    name: 'G14 submitting an answer is allowed before continue clears pending_continue',
    file: 'api/src/game-preview.js',
    from: '  if (!item || item.item_id !== itemId || item.settled === 1 || item.pending_continue === 1) {',
    to: '  if (!item || item.item_id !== itemId || item.settled === 1) {',
    expect: tag('G14 \\+ G2:'),
  },
  {
    name: 'G14 worked gameMessage allows strings longer than 200 chars',
    file: 'api/src/game-worked.js',
    from: "  if (typeof text !== 'string' || text.length === 0 || text.length > MAX_GAME_MESSAGE) return null;",
    to: "  if (typeof text !== 'string' || text.length === 0) return null;",
    expect: tag('G14: workedAnswer'),
  },
  {
    name: 'G12 parent is allowed to preview an unreleased lesson',
    file: 'api/src/game-preview.js',
    from: "  if (actorRole === 'parent' && lesson.state !== 'released') throw new HttpError(404, 'not_found');",
    to: '',
    expect: tag('G2:'),
  },
  {
    name: 'G12 parent is allowed to preview another actor sitting id',
    file: 'api/src/game-preview.js',
    from: "    'SELECT * FROM game_preview_sitting WHERE id = ? AND actor_role = ? AND actor_id = ?',",
    to: "    'SELECT * FROM game_preview_sitting WHERE id = ? AND (? IS NOT NULL) AND (? IS NOT NULL)',",
    expect: tag('G12 \\+ G9:'),
  },
  {
    name: 'G12 operator preview routes accept parent role',
    file: 'api/src/game-preview.js',
    from: "  mountRole('/api/operator/game-previews', OPERATOR, 'operator');",
    to: "  mountRole('/api/operator/game-previews', PARENT, 'operator');",
    expect: tag('G12 \\+ G9:'),
  },
  {
    name: 'G11 tampered game file bytes are served without hash verification',
    file: 'tools/lib/game-server.mjs',
    from: '    if (sha256(bytes) !== row.sha256) return null;',
    to: '',
    expect: tag('G11:'),
  },
  {
    name: 'G11 tampered game manifest is served without manifest hash verification',
    file: 'tools/lib/game-server.mjs',
    from: "    if (sha256(Buffer.from(game.manifest, 'utf8')) !== game.manifest_sha256) return null;",
    to: '',
    expect: tag('G11:'),
  },
  {
    name: 'G13 files outside the manifest can be fetched through the game server',
    file: 'tools/lib/game-server.mjs',
    from: '    if (!Array.isArray(manifest.files) || !manifest.files.some((f) => f.path === filePath)) return null;',
    to: '',
    expect: tag('G13:'),
  },
  {
    name: 'G13 revoked or expired draft passes still serve game files',
    file: 'tools/lib/game-server.mjs',
    from: "      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND revoked_at IS NULL AND expires_at > ?',",
    to: "      'SELECT * FROM game_draft_pass WHERE pass_hash = ? AND ? IS NOT NULL',",
    expect: tag('G13:'),
  },
  {
    name: 'G13 newer operator sign-in does not revoke an older draft pass',
    file: 'tools/lib/game-server.mjs',
    from: '    if (newer) return null;',
    to: '',
    expect: tag('G13:'),
  },
  {
    name: 'G13 operator idle timeout does not revoke the draft pass',
    file: 'tools/lib/game-server.mjs',
    from: '    if (endsIdle(sess.role) && idleEnded({ now: currentNow, config }, sess.active_at)) return null;',
    to: '',
    expect: tag('G13:'),
  },
  {
    name: 'G13 /play.html widens frame-src CSP to wildcard',
    file: 'tools/dev-server.mjs',
    from: '        \'content-security-policy\': `default-src \'none\'; script-src \'self\'; style-src \'self\'; connect-src \'self\' ${apiOrigin}; frame-src ${frameSrc}; base-uri \'none\'; form-action \'none\'; object-src \'none\'; frame-ancestors \'none\'`,',
    to: '        \'content-security-policy\': `default-src \'none\'; script-src \'self\'; style-src \'self\'; connect-src \'self\' ${apiOrigin}; frame-src *; base-uri \'none\'; form-action \'none\'; object-src \'none\'; frame-ancestors \'none\'`,',
    expect: tag('G13:'),
  },
];

const only = process.argv.indexOf('--only') === -1 ? '' : process.argv[process.argv.indexOf('--only') + 1];
const chosen = REMOVALS.filter((r) => r.name.includes(only));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-gprev-removals-'));
let failed = 0;
try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) {
    cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  }
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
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
