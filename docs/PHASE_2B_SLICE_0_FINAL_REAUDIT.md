# Phase 2b slice 0 — final queue-fix re-audit

Reviewed by `codex-auditor-gek1` on 2026-11-23 (America/New_York).

**Disposition: S0-F4b is closed. The reviewed local Slice 0 implementation passes the technical
re-audit; no findings from the Slice 0 audits remain open.** Claude0026 records the parent's
statement, "The open mastery check works." With that reported parent demonstration, the local
Slice 0 gate is accepted within the limitations below. This is not hosted-service, child-pilot,
or first-student-release approval.

Read Claude0024, 0025, and 0026 in order from the last processed handoff, 0023. The code change is
0024; 0025/0026 add planning decisions and the reported parent demonstration, with no further code
changes. This report supersedes the open S0-F4b disposition in
[the combined re-audit](PHASE_2B_SLICE_0_COMBINED_REAUDIT.md). Earlier evidence remains intact.

## Why the queue correction passes

`site/js/outbox.js` now checks every stored operation before dispatching anything from the queue.
It distinguishes an attempt's required body from an empty completion body, validates identifiers
and supported field types, and rejects missing or unknown operation kinds. Sending directly also
passes through the validator and an explicit route table. Unknown kinds cannot become completion
requests. The server remains responsible for authorization and grading.

Both independent reproductions that failed in the preceding audit now pass:

- **Attempt without a body:** the original bytes remain unchanged, Learn stays open, the storage
  explanation appears, and no check starts or consumes a try.
- **Missing kind with an empty body, after all Learn answers were saved:** the queue remains
  unchanged and Learn stays in progress. No accidental completion request is dispatched.

The builder's expanded browser case exercises thirteen damaged representations, including a valid
attempt followed by an invalid entry. It verifies that no earlier valid entry is partially flushed
from a damaged list. Legitimate online, queued/offline, and direct-send answer/completion paths
still pass the lesson and open-check browser suites. The five earlier independent reproductions,
including the outcome-overlap race, also continue to pass. S0-F1 through S0-F4 remain closed.

The lack of a queue-recovery interface remains documented. Preserving damaged bytes and blocking
the switch is correct; manually clearing browser storage destroys unsent work and is not a repair.

## Independent verification

| Check | Result |
| --- | --- |
| Handoff identity | All five current advertised code/test/plan hashes matched; the latest 0026 hashes supersede earlier planning-document hashes |
| Snapshot | 347 nonignored files hashed; unchanged across checks; a later announced `PLAN.md` edit during report preparation is recorded below |
| Change comparison | Since the combined audit, application/test changes are limited to `outbox.js` and the damaged-queue browser test; the outcome fix and migrations are unchanged |
| Unit/API suite | 128 passed, 0 failed |
| Chrome browser suite | 40 steps passed: 14 authentication, 11 lesson, 8 open-check, 7 state/queue; Chrome 158.0.8127.37 |
| Independent reproductions | 7 passed, 0 failed, including both previously failing queue cases |
| Clean copy | Current `npm start` starts with a new database and all five migrations; 128 tests pass there |
| Publish eligibility | Passed, 10 site files; nothing published |
| `aislop` 0.16.1 | 70/100, 55 warnings, 1 informational notice, 0 errors; exit 0; 39 supported files reported |

Evidence: [audit directory](audits/phase2b-slice0-final-2026-11-23/). It contains the logs, synthetic
session snapshots, screenshots, complete source manifest, handoff hashes, source recheck, scanner
JSON, and run metadata. The original independent scripts remain at their earlier evidence paths;
new output was directed to a fresh directory with `GEK_AUDIT_OUTPUT`.

The first sandboxed unit/API and browser attempts could not bind localhost (`EPERM`). Both were
rerun successfully with approved local-server access. All runtime tests used disposable synthetic
families and fresh servers/Chrome profiles. The clean-copy run specifically exercised `npm start`.
The parent's existing process and real family database were not restarted or changed by this audit.

During final report preparation, Claude0027 changed `PLAN.md` to record the parent's game-engagement
direction and the builder's still-unconfirmed interpretation. The new hash is
`d5c8bf412d94c66424c5b2c2978b1e3a68502ceace7bab3bb2ff25d7126def1d`. That planning update was
read and recorded in the final source recheck; all reviewed runtime files and tests remained
unchanged. It does not alter the queue-fix result or settle the pending family-order interpretation.

## Scanner triage

The version, scope, exclusions, and rule/path/message/severity multiset match the
[baseline](AISLOP_BASELINE.md); there are no new diagnostics after ignoring line offsets. Telemetry
and score history were disabled; stderr is empty. Raw results and exact invocation are retained.

The 35 decorative-comment, 11 complexity, and 2 duplication warnings remain maintainability/style
items for Claude during relevant work, not reasons to rewrite immutable generators. The two URLs
are explicit API configuration and a parsing base. The unused binding removes private generator
metadata; the GET helper passes no body on the inspected GET calls; the regex warning is cleanup.
The lesson-copy fallback is distinct from the repaired answer queue; the other fallback belongs
to the optional test-control file. No unresolved queue defect was found in this re-audit.

Dependency audit is still **unavailable**, because no lockfile exists; the package declares no
dependency sections. The scan is not proof of vulnerability absence. No automatic fixes,
suppressions, or score threshold were applied.

## Limits and next work

- The parent demonstration is reported through Claude0026, without an itemized list of scenarios.
  This audit does not claim additional parent or child observations.
- Hosted D1 concurrency, other browsers/devices, and child usability remain outside the local
  audit. Claude's ten mutation checks and real-data scratch migration were not independently rerun.
- The previously agreed P2B-P8 narration correction remains due in Slice 2 before first student
  release; this queue fix does not change that sequencing.
- The family-track plan is reviewed separately in [FAMILY_TRACK_REVIEW.md](FAMILY_TRACK_REVIEW.md).
  Slice 0 acceptance does not authorize building an unresolved family plan.
- The parent-confirmed game sequence is Stage 1 engineering proof in Slice 4, then the complete
  superheroes game in Slice 5, tried with the student before producing the other eighteen games.
  Slice 5 still needs detailed deliverables/checks; AG's revised creative plan is separate work.

Only auditor reports and evidence were added. Application code, builder tests/plans, existing
assets, earlier audit evidence, and real family records were not edited. Nothing committed or
published.
