// Removal checks for AG-11 (data safety): mutates a scratch copy and verifies each safeguard
// causes a named test in tests/unit/data-safety*.test.mjs to fail. Never alters the repo.
//
//   node tests/data-safety-removals.mjs [--only <regex>]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARGS = ['--test', '--test-timeout=20000', 'tests/unit/data-safety.test.mjs', 'tests/unit/data-safety-billing.test.mjs', 'tests/unit/data-safety-restore.test.mjs', 'tests/unit/delete-refusal-text.test.mjs', 'tests/unit/delete-payments-off.test.mjs', 'tests/api/partial-upgrade.test.mjs'];
const MIG = 'api/migrations/0016_data_safety.sql';
const DEL = 'api/src/data-delete.js';
const DBIL = 'api/src/data-delete-billing.js';

const check = (name, file, from, to, expect) => ({ name, file, from, to, expect: new RegExp(`✖ .*${expect}`) });

const REMOVALS = [
  check('a failed later upgrade step claims nothing was changed', 'tools/lib/migrate.mjs', "if (kept.length === 0) return 'Nothing was changed.';", "if (kept.length >= 0) return 'Nothing was changed.';", 'I41-1'),
  check('a failure outside a step does not report the steps kept before it', 'tools/lib/migrate.mjs', 'throw Object.assign(err, { completed: newlyApplied });', 'throw err;', 'I41-1: a second step that cannot even be read'),
  check('a step SQLite undid by itself loses the report of what was kept', 'tools/lib/migrate.mjs', "try { db.exec('ROLLBACK'); } catch { /* judged by the line below */ }", "db.exec('ROLLBACK');", 'I41-1: a step that SQLite has already undone'),
  check('a step is called undone without looking', 'tools/lib/migrate.mjs', 'undone: !db.sqlite.isTransaction', 'undone: true', 'I41-1: a step whose transaction is still open'),
  check('an uncertain step is said to be safe to retry', 'tools/lib/migrate.mjs', 'if (err.stoppedAt && !err.undone) {', 'if (err.stoppedAt && !err.stoppedAt) {', 'I41-1: an uncertain step'),
  check('a deletion record refusal hides that the record file was changed', 'tools/dev-server.mjs', 'if (err.manifestPromoted > 0) {', 'if (err.manifestPromoted > Infinity) {', 'I41-1: a refusal by the deletion record check'),
  check('the deletion record check does not say how many entries it marked finished', 'tools/lib/deletion-manifest.mjs', 'Object.assign(new Error(message), { manifestPromoted: promoted })', 'new Error(message)', 'I41-1: a refusal by the deletion record check'),
  check('a refused family deletion blames Stripe though payments are off', 'site/js/data-safety.js', "err.data?.reason === 'payments_off') {", "err.data?.reason === 'never') {", 'I41-2: payments off'),
  check('the page judges a refusal by what it knew when it was opened', 'site/js/data-safety.js', "err.code === 'billing_unavailable' && err.data?.reason === 'payments_off'", "err.code === 'billing_unavailable'", 'I41-2: a real outage'),
  check('payments switched off lets a family with payment records be checked at Stripe', DBIL, "if (!c.config.billing) throw new HttpError(503, 'billing_unavailable', { reason: 'payments_off' });", '', 'I41-2: payments switched off'),
  check('the payments-off refusal does not carry its reason', DBIL, ", { reason: 'payments_off' });", ');', 'I41-2: payments switched off'),
  check('legacy pin update guard is missing', MIG, 'CREATE TRIGGER family_legacy_owner_guard', 'CREATE TRIGGER family_legacy_owner_guard_off BEFORE UPDATE ON family WHEN 0=1 BEGIN SELECT 1; END; --', 'DS-1'),
  check('legacy adoption falls back to first remaining child', 'api/src/app.js', 'family.legacy_owner_retired === 0\n      && family.legacy_owner_child_id !== null && family.legacy_owner_child_id === c.session.childId', 'true', 'DS-1 / DS-3'),
  check('attempt delete guard ignores child_id', MIG, "(a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))\nBEGIN SELECT RAISE(ABORT, 'attempts", "(a.kind = 'family' OR a.kind = 'child'))\nBEGIN SELECT RAISE(ABORT, 'attempts", 'DS-2'),
  check('pack_version delete guard allows child deletion', MIG, "WHERE a.id = 1 AND a.kind = 'family' AND a.family_id = OLD.family_id)\nBEGIN SELECT RAISE(ABORT, 'a family''s pack", "WHERE a.id = 1 AND a.family_id = OLD.family_id)\nBEGIN SELECT RAISE(ABORT, 'a family''s pack", 'DS-2'),
  check('game_preview_try delete guard allows child deletion', MIG, "a.kind = 'family' AND s.actor_role = 'parent' AND s.actor_id = a.family_id", "s.actor_role = 'parent' AND s.actor_id = a.family_id", 'DS-2'),
  check('approval_request retirement trigger missing', MIG, 'CREATE TRIGGER approval_request_retire_only', 'CREATE TRIGGER approval_request_retire_only_off BEFORE UPDATE ON approval_request WHEN 0=1 BEGIN SELECT 1; END; --', 'DS-2'),
  check('retired approval request can be replayed', 'api/src/learning-parent.js', "if (row.retired_at !== null) throw new HttpError(409, 'request_retired');", '', 'DS-1 / DS-3'),
  check('delayed child audit insert accepted after child deletion', MIG, 'CREATE TRIGGER audit_event_target_exists', 'CREATE TRIGGER audit_event_target_exists_off BEFORE INSERT ON audit_event WHEN 0=1 BEGIN SELECT 1; END; --', 'DS-3 / DS-4'),
  check('delayed parent preview insert accepted after family deletion', MIG, 'CREATE TRIGGER game_preview_sitting_parent_family_exists', 'CREATE TRIGGER game_preview_sitting_parent_family_exists_off BEFORE INSERT ON game_preview_sitting WHEN 0=1 BEGIN SELECT 1; END; --', 'DS-3 / DS-4'),
  check('cross-family passkey accepted on delete', DEL, "if (verified.passkey.family_id !== c.session.familyId) throw new HttpError(401, 'passkey_rejected');", '', 'DS-3 / DS-4'),
  check('child rename check omitted in batch', DEL, 'WHERE ch.family_id = @family AND ch.id = ? AND ch.display_name = d.target_name AND d.target_name = ?', 'WHERE ch.family_id = @family AND ch.id = ?', 'DS-3 / DS-4'),
  check('missing confirmName check in finish', DEL, "if (confirmName !== dc.target_name) throw new HttpError(400, 'confirmation_mismatch');", '', 'DS-3 / DS-4'),
  check('late-begin delete_challenge trigger missing', MIG, 'CREATE TRIGGER delete_challenge_target_exists', 'CREATE TRIGGER delete_challenge_target_exists_off BEFORE INSERT ON delete_challenge WHEN 0=1 BEGIN SELECT 1; END; --', 'DS-3 / DS-4'),
  check('pre-commit deletion ledger missing', DEL, 'const pending = await stageLedger(ledger, {\n    kind: \'child\',', 'const pending = { opId: "bypass" }; const _unusedStage = ({', 'DS-I1'),
  check('stale ledger meta check disabled', 'tools/lib/deletion-manifest.mjs', "  if (activeEntryCount(data) < (meta.committed_count ?? 0)) return 'stale_manifest';\n  if (meta.last_op_id && !data.entries.some((e) => e.opId === meta.last_op_id && (e.state === 'committed' || e.state === 'pending'))) {\n    return 'stale_manifest';\n  }", '', 'DS-I1'),
  check('directory fsync EIO swallowed', 'tools/lib/deletion-ledger-file.mjs', 'if (!UNSUPPORTED_DIR_FSYNC.has(err?.code)) throw err;', '', 'DS-I1'),
  check('missing trusted continuity allowed in verify', 'tools/lib/deletion-manifest.mjs', 'return { ok: false, reason: !backupMeta && !options.expectedManifestId ? \'unpaired_backup\' : trusted.error, matches: [] };', 'return { ok: matches.length === 0, matches };', 'DS-I1'),
  check('checkpoint transfer omitted in prepareRestoredBackup', 'tools/lib/deletion-manifest.mjs', '      const res = staged.prepare(\n        \'UPDATE deletion_ledger_meta SET committed_count = ?, last_op_id = ? WHERE id = 1 AND manifest_id = ?\',\n      ).run(trusted.meta.committed_count, trusted.meta.last_op_id, trusted.meta.manifest_id);\n      if (res.changes !== 1) throw new Error(\'Could not update restored backup checkpoint; keep copy offline\');', '', 'DS-I1'),
  check('pre-0006 schema refusal omitted in verify', 'tools/lib/deletion-manifest.mjs', '  if (!hasTable(sqlite, \'family\') || !hasTable(sqlite, \'child\')) {\n    return { ok: false, reason: \'legacy_unmappable_schema\', matches: [] };\n  }\n  const backupMeta = readLedgerMetaRow(sqlite);', '  const backupMeta = readLedgerMetaRow(sqlite);', 'DS-I1'),
  check('pre-0006 upgrade guard omitted in dev-server', 'tools/dev-server.mjs', "  if (hasData && pending.includes('0006_families.sql')) assertSafePreFamilyUpgrade(dataDir);", '', 'DS-I1'),
  check('disk file-identity check omitted in sameDatabaseFile', 'tools/lib/deletion-manifest.mjs', '  return stA.dev === stB.dev && stA.ino === stB.ino;', '  return false;', 'DS-I1'),
  check('conflicting trusted sources allowed in resolveTrustedMeta', 'tools/lib/deletion-manifest.mjs', "      return { error: 'conflicting_sources' };", '', 'DS-I1'),
  check('open staging transaction allowed in prepareRestoredBackup', 'tools/lib/deletion-manifest.mjs', "    if (staged.isTransaction) return { ok: false, reason: 'open_transaction', matches: [] };", '', 'DS-I1'),
  check('missing sqlite restore capabilities allowed', 'tools/lib/deletion-manifest.mjs', "  return typeof db?.location === 'function' && typeof db?.isTransaction === 'boolean';", '  return true;', 'DS-I1'),
  check('checkpoint capture allows active read transaction', 'tools/lib/deletion-manifest.mjs', "\n  if (src.isTransaction) return { error: 'trusted_source_in_transaction' };", '', 'DS-I1a'),
  check('checkpoint capture ignores missing sqlite capabilities', 'tools/lib/deletion-manifest.mjs', "  if (!hasSqliteRestoreCapabilities(src)) return { error: 'sqlite_restore_capabilities_required' };", '', 'DS-I1a'),
  check('checkpoint capture trusts the old view of a half-read statement', 'tools/lib/deletion-manifest.mjs', "  if (!sameMeta(meta, readLedgerMetaRow(src))) return { error: 'trusted_source_stale_view' };", '  meta = readLedgerMetaRow(src);', 'DS-I1a'),
  check('checkpoint capture accepts a source that is not a file', 'tools/lib/deletion-manifest.mjs', "  if (!file) return { error: 'file_backed_source_required' };", "  if (!file) return { meta: readLedgerMetaRow(src) };", 'DS-I1a'),
  check('WAL checkpoint incomplete/busy check omitted in prepareRestoredBackup', 'tools/lib/deletion-manifest.mjs', "    } else if (!flushWalForPromotion(staged, stagedPath)) {\n      return { ok: false, reason: 'wal_checkpoint_incomplete', matches: [] };\n    }", '    }', 'DS-I1b'),
  check('isolated single-file copy verification omitted in prepareRestoredBackup', 'tools/lib/deletion-manifest.mjs', '      promotionSha256 = verifyIsolatedPromotionCopy(manifestData, promotionPath, trusted.meta);', "      promotionSha256 = 'unchecked';", 'DS-I1b'),
  check('failed output file left behind in prepareRestoredBackup', 'tools/lib/deletion-manifest.mjs', '      if (hasOutput) rmSync(options.outputPath, { force: true });\n', '', 'DS-I1b'),
  check('promotion hash taken from the staging file, not the verified copy', 'tools/lib/deletion-manifest.mjs', "    return createHash('sha256').update(readFileSync(isolatedPath)).digest('hex');", "    return createHash('sha256').update('').digest('hex');", 'DS-I1b'),
  check('non-boolean Stripe has_more accepted', 'api/src/billing-state.js', "typeof said?.has_more !== 'boolean' || ", '', 'DS-5'),
  check('checkout customer mismatch check missing', DBIL, "if (expectedCustomer ? page.customer !== expectedCustomer : (typeof page.customer !== 'string' || page.customer.length === 0))", 'if (false)', 'DS-I7'),
  check('conflicting direct subscription read discarded', DBIL, '    }\n    subs.push(direct);', '    } else if (!subs.some((s) => s.id === direct.id)) {\n      subs.push(direct);\n    }', 'DS-I7'),
  check('post-stage clock refresh missing on child delete', DEL, '    const atWrite = c.clock();\n    const idleCutoff = atWrite - c.config.parentIdleMs;\n    await q.batch(buildChildDeleteBatch', '    const atWrite = dc.used_at;\n    const idleCutoff = atWrite - c.config.parentIdleMs;\n    await q.batch(buildChildDeleteBatch', 'DS-I9'),
  check('post-stage clock refresh missing on family delete', DEL, '      const atWrite = c.clock();\n      const idleCutoff = atWrite - c.config.parentIdleMs;\n      await q.batch(buildFamilyDeleteBatch', '      const atWrite = beforeStage;\n      const idleCutoff = atWrite - c.config.parentIdleMs;\n      await q.batch(buildFamilyDeleteBatch', 'DS-I9'),
  check('non-terminal incomplete subscription allowed for delete', DBIL, "new Set(['canceled', 'incomplete_expired'])", "new Set(['canceled', 'incomplete_expired', 'incomplete'])", 'DS-5'),
  check('free_access bypasses active subscription check', DBIL, 'const hasStripeRefs = Boolean(row.customer_id || row.checkout_id || row.subscription_id);', 'const hasStripeRefs = row.free_access !== 1 && Boolean(row.customer_id || row.checkout_id || row.subscription_id);', 'DS-5'),
  check('concurrent webhook hints race ignored in family batch', DEL, 'AND fb.turn_until > ? AND fb.hints = ?', 'AND fb.turn_until > ?', 'DS-5'),
  check('startup deletion_auth check disabled', 'api/src/app.js', "if (row && row.n > 0) throw new Error('deletion_auth is not empty on startup');", '', 'DS-3 / DS-4'),
];

const report = (line) => process.stdout.write(`${line}\n`);
const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx === -1 ? null : new RegExp(process.argv[onlyIdx + 1]);
const chosen = REMOVALS.filter((r) => !only || only.test(r.name));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-ds-removals-'));
const run = () => {
  const r = spawnSync(process.execPath, ARGS, { cwd: dir, encoding: 'utf8', timeout: 120000 });
  return { code: r.status, text: `${r.stdout}\n${r.stderr}` };
};
let failed = 0;

try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  const ctrl = run();
  if (ctrl.code !== 0) failed += 1;
  report(`  ${ctrl.code === 0 ? 'ok  ' : 'FAIL'} control: data-safety suite passes unchanged${ctrl.code === 0 ? '' : `\n${ctrl.text}`}`);

  for (const r of chosen) {
    const file = path.join(dir, r.file);
    const original = readFileSync(file, 'utf8');
    const count = original.split(r.from).length - 1;
    if (count !== 1) {
      failed += 1;
      report(`  FAIL ${r.name}: pattern matched ${count} times in ${r.file}`);
      continue;
    }
    writeFileSync(file, original.replace(r.from, () => r.to));
    const res = run();
    writeFileSync(file, original);
    const ok = res.code !== 0 && r.expect.test(res.text);
    if (!ok) failed += 1;
    report(`  ${ok ? 'ok  ' : 'FAIL'} ${r.name}: ${ok ? `noticed by ${r.expect.source}` : `NOT noticed\n${res.text}`}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} removals noticed + control passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
