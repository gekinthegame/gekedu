// Removal checks for AG-12 (L5c): mutates a scratch copy and verifies each safeguard causes a
// named test in tests/unit/child-game-sittings.test.mjs to fail. Never alters the repo.
//
//   node tests/child-game-sittings-removals.mjs [--only <part>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUITE = ['--test', '--test-timeout=30000', 'tests/unit/child-game-sittings.test.mjs'];
const tag = (label) => new RegExp(`✖ [^\\n]*${label}`);
const entry = (file) => (name, label, from, to = '') => ({ name, file, expect: tag(label), from, to });

const mig = entry('api/migrations/0017_child_game_sittings.sql');
const api = entry('api/src/child-game-sittings.js');
const lessons = entry('api/src/child-lessons.js');
const srv = entry('tools/lib/game-server.mjs');
const dev = entry('tools/dev-server.mjs');
const queue = entry('site/js/queue.js');
const work = entry('api/src/worksheet-work.js');

const REMOVALS = [
  mig('start-key trigger skips mode check', 'L5C-D4: SQLite triggers', '     AND s.mode = NEW.mode', ''),
  mig('sitting frozen trigger omitted', 'L5C-D4: SQLite triggers', '  OR NEW.game_version IS NOT OLD.game_version', ''),
  mig('sitting un-finish allowed', 'L5C-D4: SQLite triggers', '  OR (OLD.finished = 1 AND NEW.finished <> 1)', ''),
  mig('attempt atomic trigger omitted', 'L5C-D4: SQLite triggers', '     AND s.finished = 0', ''),
  mig('start-key delete guard omitted', 'L5C-D4: SQLite triggers', 'CREATE TRIGGER child_game_start_key_no_delete\nBEFORE DELETE ON child_game_start_key\nBEGIN SELECT RAISE(ABORT, \'child game start keys are append-only\'); END;', ''),
  api('G4 check stage not excluded in startSitting', 'G3 \\+ G4 \\+ discovery', "  const practiceStages = c.env.lessonDealing.sittingsOf(lessonJson).filter((s) => s.kind === 'stage');", '  const practiceStages = c.env.lessonDealing.sittingsOf(lessonJson);'),
  api('G7 workedAnswer leaked before item is done', 'G6 \\+ G7 \\+ G8', '  const worked = done ? boundWorked(workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct })) : null;', '  const worked = boundWorked(workedAnswer({ itemType: item.item_type, data: question.data, keyEntry, value, correct: marked.correct }));'),
  api('G8 skip does not persist no_clock', 'G6 \\+ G7 \\+ G8', "    `UPDATE child_game_item SET no_clock = 1", "    `UPDATE child_game_item SET no_clock = 0"),
  api('G14 pendingContinue skipped on 3rd miss', 'G6 \\+ G7 \\+ G8', '  const pendingContinue = !marked.correct && done;', '  const pendingContinue = false;'),
  api('lookup-first attempt replay moved after finished check', 'G6 \\+ G7 \\+ G8', "  const replayed = await lookupAttemptReceipt(c, loaded.sitting.id, attemptId, itemId, canonicalValue);\n  if (replayed) return replayed;", ''),
  api('start_key conflict check allows mismatched mode', 'L5C-D4: start_key', "      || mapped.stage_name !== target.stage || mapped.mode !== target.mode) {", '      || mapped.stage_name !== target.stage) {'),
  api('finish does not revoke resume pass', 'G11 \\+ G15', "  if (isFinished) {\n    stmts.push(c.q.stmt(\n      `UPDATE child_game_resume_pass SET revoked_at = COALESCE(revoked_at, ?)\n        WHERE family_id = @family AND child_id = @child AND sitting_id = ?`,\n      c.now, loaded.sitting.id,\n    ));\n  }", ''),
  lessons('discovery exposes check stages', 'G3 \\+ G4 \\+ discovery', "      const stages = available ? practiceStagesOf(await rawLessonJson(c, r.lesson_id, r.version), c.env.lessonDealing) : [];", "      const stages = available ? c.env.lessonDealing.sittingsOf(await rawLessonJson(c, r.lesson_id, r.version)).map((s) => s.name) : [];"),
  srv('G11 live theme file SHA-256 check omitted', 'G11 \\+ G15', '    if (sha256(bytes) !== asset.expectedSha) return null;', ''),
  srv('G15 resume pass ignores revoked_at', 'G11 \\+ G15', '          AND p.revoked_at IS NULL', ''),
  srv('G15 resume pass allows POST', 'G11 \\+ G15', "    if (req.method !== 'GET' && req.method !== 'HEAD') return sendPlainRefusal(res, 405);", ''),
  dev('G15 play.html widens frame-src CSP', 'G11 \\+ G15', 'frame-src ${frameSrc};', 'frame-src *;'),
  queue('L5C-D3 done invariant omitted', 'L5C-D3: queue\\.js', '  if (reply.done !== (reply.correct || reply.tryNumber === 3)) return false;', ''),
  queue('L5C-D3 pendingContinue invariant omitted', 'L5C-D3: queue\\.js', '  if (reply.pendingContinue !== (!reply.correct && reply.done)) return false;', ''),
  queue('L5C-D3 game-attempt 5xx not isolated per sitting', 'L5C-D3: queue\\.js', "  if (kind === 'game-attempt' && (status >= 500 || TRY_LATER.has(status))) return { state: 'unavailable' };", ''),
  work('Parent /work fault isolation removed', 'Parent /work fault isolation', "  try {\n    gameSittings = await childGameHistory(c.q.withChild(childId), row, key, c.env.lessonMarking);\n  } catch (err) {\n    c.env.log?.(`could not read game sittings for ${row.lesson_id} v${row.version}: ${err?.message ?? err}`);\n    gameSittingsUnavailable = true;\n  }", '  gameSittings = await childGameHistory(c.q.withChild(childId), row, key, c.env.lessonMarking);'),
];

const only = process.argv.indexOf('--only') === -1 ? '' : process.argv[process.argv.indexOf('--only') + 1];
const chosen = REMOVALS.filter((r) => r.name.includes(only));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-l5c-removals-'));
const report = (line) => process.stdout.write(`${line}\n`);
let failed = 0;

try {
  for (const name of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) {
    cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true });
  }
  for (const pair of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, pair[0]), { recursive: true });
    cpSync(path.join(ROOT, ...pair), path.join(dir, ...pair), { recursive: true });
  }
  const run = () => {
    const r = spawnSync(process.execPath, SUITE, { cwd: dir, encoding: 'utf8', timeout: 120000 });
    return { code: r.status, text: `${r.stdout}\n${r.stderr}` };
  };
  const control = run();
  if (control.code !== 0) failed += 1;
  report(control.code === 0 ? '  ok   control: child-game-sittings checks pass on unchanged copy' : `  FAIL control:\n${control.text.slice(-2000)}`);

  for (const r of chosen) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const found = original.split(r.from).length - 1;
    if (found !== 1) {
      failed += 1;
      report(`  FAIL ${r.name}: pattern matched ${found} times in ${r.file}`);
      continue;
    }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const res = run();
    writeFileSync(file, original);
    const ok = res.code !== 0 && r.expect.test(res.text);
    if (!ok) failed += 1;
    report(`  ${ok ? 'ok  ' : 'FAIL'} ${r.name}: ${ok ? `noticed by ${r.expect.source}` : `NOT noticed\n${res.text.slice(-1500)}`}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} removals noticed + control passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
