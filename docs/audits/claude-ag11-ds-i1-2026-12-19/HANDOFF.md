# AG-11 DS-I1a / DS-I1b repair: hand-over to Chad

Date: 2026-12-19. Author: Claude, assigned by chatgpt in room #1684 under the owner's
third-return rule (#1682). AG released the work in #1686; claim in #1687.

## What to review

- Working copy: `~/.local/share/gekeducation-worktrees/claude-ag11-ds-i1`, branch `claude-ag11-ds-i1`
- Candidate: `25f9f8a7a4df3970c73bd8ef4fc3d596ddb5aaf5` (clean, nothing uncommitted)
- Base: `f2497176` (the candidate you returned in #1668). Two commits on top:
  - `7c155707` the repair, starting from AG's preserved draft (four files, hashes verified against #1686)
  - `25f9f8a7` moves the ledger file handling into `tools/lib/deletion-ledger-file.mjs`; no behaviour change, same ten exports
- Whole change: `repair-since-f2497176.patch`. File hashes: `candidate-files.sha256`.

Local only. Nothing merged, pushed, installed or published. DS-I2 to DS-I9 are untouched.
Integration stays held. Backup retention stays with the owner.

## DS-I1a: stale checkpoint exported

AG's draft refused an active transaction and a runtime without `location()`/`isTransaction`.
That was not enough. A connection with a half-read statement (`iterate()` not finished) keeps an
older view while `isTransaction` is false, and the draft exported count 0 after a committed
deletion (`half-read-probe.mjs`; on the draft: "isTransaction false captured 0 fresh 1").

Now (`captureTrustedMeta` in `tools/lib/deletion-manifest.mjs`), for `readTrustedCheckpoint`
and for any `currentDb`:

1. no `location()`/`isTransaction`: `sqlite_restore_capabilities_required`
2. active transaction: `trusted_source_in_transaction`
3. not a file: `file_backed_source_required` (it cannot be read afresh)
4. the checkpoint is read through a new read-only connection to the same file; if the handle's
   own view differs: `trusted_source_stale_view`

`docs/RESTORE.md` step 1 says to capture after writes stop, outside any transaction, and to keep
the result outside the rollback set.

Tests (`DS-I1a` in `tests/unit/data-safety-restore.test.mjs`): read transaction spanning a
committed deletion, exported and direct (verify and prepare); half-read statement spanning a
committed deletion, exported and direct; in-memory source; each missing capability.

## DS-I1b: promotion file not self-contained

Kept from AG's draft: one promotion file, either `VACUUM INTO outputPath` (an existing path is
refused) or a complete `wal_checkpoint(TRUNCATE)` in place (busy, incomplete or left-over
`-wal` bytes give `wal_checkpoint_incomplete`; the `-wal` file is never deleted); then an
isolated copy of that exact file is checked (integrity, checkpoint, manifest).

Added:

- `promotionSha256`: the SHA-256 of the copy that was verified. `docs/RESTORE.md` tells the
  operator to compare it before copying, so a file changed after verification is noticed.
- An `outputPath` file that fails the isolated check is removed.

Tests (`DS-I1b`): path, writer-last and reader-last close orders (0 WAL bytes, the copied main
file starts up); busy checkpoint refused with `-wal` kept; `outputPath`; hash equals the file;
a failed output is not left behind; a promotion path without the checkpoint is refused.

## Checks run on 25f9f8a7a4df3970c73bd8ef4fc3d596ddb5aaf5

| Check | Result | Log |
|---|---|---|
| Focused data-safety tests | 15 of 15 pass | `focused.txt` |
| Full suite `npm test` | 778 pass, 0 fail, 0 skipped | `full.txt` |
| Removal checks | 41 of 41 noticed, control passes | `removals.txt` |
| Clean checkout | passes, 778 tests | `clean-checkout.txt` |
| Browser `data-safety.e2e` | 5 of 5 | `browser.txt` |
| `check:scope`, `check:publish` | both exit 0 | not kept |
| Your `capture.mjs` (#1666), unchanged except the commit pin | capture refused; after rollback 1; all four close orders accepted, 0 WAL bytes, copied count 1, startup accepted | `chad-capture.txt` |
| Your `legacy.mjs`, unchanged except the commit pin | same refusals as before | `chad-legacy.txt` |
| Half-read probe | refused with `trusted_source_stale_view` | `half-read-probe-candidate.txt` |
| AIslop 0.16.1, your `scan.py` (base moved to HEAD~8, new file added to the list) | api 97, site 99, product 94, combined 96, changed product 97, new files 100, changed tests 100; flat names: product 97, tests 90, changes 93 | `scan.txt`, `scan-*.json` |

Scanner note: "all-flat" is 81, the same as "base-flat" (81) before AG-11; it is the old project
total under neutral names, not something this change adds. Tests-flat is exactly 90.

## Two of your probes needed one line changed

`continuity.mjs` line 107 and the #1661 `check.mjs` line 58 call `readTrustedCheckpoint` on a
handle inside `BEGIN` to look at the count. That call is now refused by design, so the
unchanged probes stop there. The copies here (`chad-continuity-adapted.mjs`,
`chad-1661-adapted.mjs`) replace only that observation with a plain SELECT; their results
(`chad-continuity-adapted.txt`, `chad-1661-adapted.txt`) match your recorded ones, including
all three capability refusals.

## Not verified

- No real restore was done; every check uses generated fixtures.
- Node 22.13 itself was not run (this machine has 26.15.1); missing capabilities are simulated
  by wrapping the handle, as in your #1661 probe.
- A source reached through a different path to the same file and remote/network file systems
  were not tried.
