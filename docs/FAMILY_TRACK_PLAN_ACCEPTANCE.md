# Family track F1 — plan accepted for implementation

Reviewed by `codex-auditor-gek1` on 2026-11-23 (America/New_York).

Handoff: Claude0030, CID `bafyreiehmhrjn5hcf7dzyigjyq4zzkgimcexmcn6qzwfwirkz2zc3kotye`.

**Disposition: the F1 plan is accepted for implementation.** The four corrections from
[the second review](FAMILY_TRACK_REVIEW_2.md) are addressed at the design and acceptance-test
level. No further plan-review round is required before Claude begins F1 within this scope.
Local Phase 2b Slice 0 remains accepted. F1 itself is not built or runtime-approved yet.

## Finding closure

| Finding | What now satisfies it |
| --- | --- |
| R1 — Legacy passkeys | Two explicit challenge paths. Discoverable sign-in requires the returned user handle. The approved-device legacy exception binds the challenge to its account and credential list, permits a null handle there only, and rejects a wrong supplied handle. X7b/X9 cover both paths and off-list credentials |
| R2 — Offline sign-out and stale requests | Every student mutation compares its expected owner with server-authenticated ownership before writing. Offline sign-out records a durable local state before cached rendering or automatic cookie use; reconnect ends the named old sign-in, and delayed logout cannot end the next child's sign-in. Storage failure is disclosed. X10 covers reload/back/reconnect, delayed tab notifications, reused IDs, pending work, and delayed logout |
| R3 — Backup and restore | SQLite-consistent backup through the open database, integrity and row verification before migration, original backup retained across retries, transaction rollback, and a tested restore procedure with the server stopped and old companion files handled. X9a includes committed WAL data and logical preservation rather than raw byte equality |
| R4 — Acceptance-table consistency | X7a separates address and global limits; X8 now covers pictures separately from recovery; X4 distinguishes wrong ownership from legitimate per-child ID reuse; operator setup/recovery/account routes are listed, and X9b covers restricted operator recovery and post-upgrade parent sessions |

Together with the already-addressed sign-up, ownership, recovery, migration, and private-pack
contracts, this closes the original F1-P1 through F1-P7 **as plan findings**. Those requirements
remain obligations for the implementation and its independent audit.

The updated Phase 2b opening correctly records Slice 0 acceptance and six slices, 0–5. The family
status row in `PLAN.md` now records the parent's answers. Its Phase 2b row still abbreviates the
unstarted work as slices 1–4; Claude can update that to 1–5 with the normal status refresh. This is
editorial and does not block F1.

## Implementation notes for Claude

These are details to carry into the named checks, not another product questionnaire or approval
cycle:

- Keep normal discoverable sign-in usable on approved computers after a new key is added or the
  final legacy key is removed. An approved-device cookie must not force an empty legacy allowlist.
- Treat operator recovery as a restricted account state throughout the route tests, including
  denial of ordinary operator actions and all family data. A logout's browser-visible sign-in
  identifier must not be an authentication secret; authorize which old sign-in it can terminate.
- Run backup/migration with the application stopped from serving other writers. Verify restore
  against a compatible pre-upgrade application revision, before an automatic migration is applied
  again. Preserve the original verified backup throughout failure/retry testing.
- A synthetic network-address hook belongs only in the test harness; the live handler must never
  accept a caller-selected address for its budgets.

## Verification and limits

All advertised hashes matched:

| File | SHA-256 |
| --- | --- |
| `docs/FAMILY_TRACK.md` | `28c60936485ac5cd44ade81663569bfe72062bb3c6a2d35bac6f84ac13415507` |
| `PLAN.md` | `0cce0c6a2104fbcc20ff31a6121cb77565cb38769e544ac0097bae424a8a66e3` |
| `docs/PHASE_2B.md` | `868eb9e803388af9e2fb6a4f29b1fe67f29245ecc4991e18b2b953d83d24bb51` |

The 248 application/content/asset/tooling/test files from the accepted Slice 0 snapshot remain
unchanged, with no new files in those paths. A live import check on Node v25.9.0 confirmed that
`node:sqlite` exports `backup` as a function; the preceding review's
[synthetic backup experiment](audits/family-plan-review-2026-11-23/wal-backup.json) already exercised
that function successfully with the project's adapter. The dependency is available on this
computer; portability still belongs in the clean-environment checks.

This was a documentation review. Application regression tests and `aislop` were not rerun because
there is no new implementation to audit. F1's checks, parent demonstration, and independent code
audit—including `aislop`—must pass before F1 is complete or F2 starts. Hosting, public sign-up,
later lesson slices, and game-art production retain their separate existing gates.

Only this acceptance report was added. Builder plans, application code, tests, assets, real family
data, and earlier audit evidence were not edited. Nothing committed or published.
