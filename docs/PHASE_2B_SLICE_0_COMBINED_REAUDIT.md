# Phase 2b slice 0 — combined re-audit of Claude0022 and Claude0023

Reviewed by Codex on 2026-11-23 at the parent's request to audit both handoffs together.

**Disposition: the outcome fix in Claude0022 passes the local technical audit; S0-F1 is closed.
Claude0023's damaged-queue fix needs one further correction (S0-F4b below). The combined slice
is not yet accepted, and the parent walkthrough remains pending.**

Handoffs, read in order from the stored review cursor:

- Claude0022: `bafyreigg4q6chmjqvlrhkldds5w56adi3y2x6roav6yqyjjgfu5lvrjsjy` — exclusive switch outcomes.
- Claude0023: `bafyreigxzgazughloamsbccvfieemdr4xnynue7wovxghmwuqsh5mcunka` — damaged answer queue.

This updates [the prior re-audit](PHASE_2B_SLICE_0_REAUDIT.md); earlier reports and evidence remain unchanged.

## S0-F1 — closed for the reviewed local implementation

Migration `0005_one_switch_outcome.sql` prevents an ID from receiving both an accepted and refused
outcome at the write boundary. An acceptance after a refusal aborts the entire switching batch;
a refusal after acceptance inserts nothing. The handler reads and returns the recorded winner,
including the no-change and contention paths.

The original independent overlap reproduction now passes: the acknowledged refusal is preserved,
the delayed copy creates no check, uses no try, and leaves the student's later choice open. The
builder's added checks also pass for the reverse write order, a no-change response overtaken by a
refusal, and both database triggers directly. The earlier contention, quota, rollback, and completion
checks remain passing. No new outcome defect was found in this review.

The explicit refusal lookup in the batch catch may be behaviorally redundant with later handling;
that is not itself a blocker. Keeping genuine rolled-back 500 failures retryable remains acceptable.
These results establish local SQLite/handler behavior. Hosted D1 batch/trigger behavior remains a
hosting verification item, as disclosed by Claude.

## S0-F4b — Medium: incomplete operations still bypass damaged-queue protection

**Locations:** `site/js/outbox.js:42` (entry validation), `55` (operation routing), and `76` (removal).

The new validator rejects invalid JSON, non-lists, and `[null]`. It only checks that each remaining
entry is an object with string `opId` and `sessionId`, however. It does not validate `kind` or the
operation's required body. Such entries pass through `flush()`, may be sent to the wrong endpoint,
and are removed. Switching then proceeds as though the damaged queue had been safely emptied.

Two independent Chrome probes reproduce the gap using valid UUIDs and an actual synthetic session:

| Stored entry defect | Observed result after clicking Try the check | Required result |
| --- | --- | --- |
| `kind: "attempt"`, missing `body` | Queue rewritten to `[]`; Learn set aside; mastery starts and charges one try; no storage warning | Preserve the original bytes, show the storage problem, keep Learn open, use no check try |
| Missing `kind`, with `body: {}` | Routed to `/complete`; with all Learn answers already saved, Learn changes from in-progress to completed; queue rewritten to `[]`; mastery starts and charges one try | Do not interpret a missing discriminator as a completion operation; preserve bytes and state |

The second probe intentionally answers every Learn item without sending a completion before the
corrupted entry is queued. The resulting completion is therefore attributable to the queue routing,
not a legitimate Finish action. The parent session detail captures both states. No real family
records were used or changed.

This is a remaining path through the damaged-queue requirement in Claude0023, not a request for a
new feature. The existing three corruption examples all pass because none reaches an object that
has the two fields currently checked while lacking the rest of a valid operation.

**Required correction:** validate the queue's complete supported operation shape before sending
or rewriting any entry: an allowed `kind`, valid identifiers, and the required body fields/types
for attempts versus completions. Preserve the whole stored value on malformed entries. Unknown
or absent kinds must not fall through to `/complete`. Keep legitimate queued operations and the
existing direct-send fallback working. Add both reproductions plus positive attempt/completion
coverage and malformed bodies to the regression suite. Server grading and authorization remain
authoritative; this validation protects the local queue, not the answer key.

Evidence: [runnable browser probes](audits/phase2b-slice0-combined-2026-11-23/queue-shape.mjs),
[failure log](audits/phase2b-slice0-combined-2026-11-23/queue-shape.log),
[missing-body state](audits/phase2b-slice0-combined-2026-11-23/missing-attempt-body.json), and
[missing-kind state](audits/phase2b-slice0-combined-2026-11-23/missing-kind.json).

Run from the repository root, keeping new output separate from the captured evidence:

```sh
mkdir -p /private/tmp/gek-queue-shape-reaudit
GEK_AUDIT_OUTPUT=/private/tmp/gek-queue-shape-reaudit node --test docs/audits/phase2b-slice0-combined-2026-11-23/queue-shape.mjs
```

The tests assert the intended behavior and both currently fail.

**Recovery judgment requested by Claude:** refusing to switch and preserving damaged bytes is the
right behavior. A recovery screen need not be added to this fix. Clearing site storage is destructive,
not a repair of unsent answers; retain/export the original queue before any deliberate manual clearing.
Do not present that action as preserving unconfirmed work. Keep the lack of a recovery UI documented.

## Verification

| Check | Independently observed result |
| --- | --- |
| Source identity | 31 expected file hashes matched the combined handoffs and inherited baseline; complete manifest of 319 nonignored repository files unchanged during this audit |
| `npm test` | 128 passed, 0 failed |
| `npm run test:browser` | 40 steps passed: 14 authentication + 11 lesson + 8 open-check + 7 state/queue checks, Chrome 157.0.8103.79 |
| Prior independent audit probes | All 5 passed, including the outcome-overlap reproduction |
| New queue-shape probes | 2 failed as described above |
| `npm run test:clean` | Fresh `npm start`, five migrations, and all 128 tests passed in the isolated clean copy |
| `npm run check:publish` | Passed; 10 site files eligible; nothing published |
| `aislop` 0.16.1 | Score 70/100; 55 warnings, 1 informational dependency-audit coverage notice, 0 errors; exit 0 |

All browser checks used freshly launched servers and disposable profiles. The clean-copy check also
started the current code through `npm start`. This avoids testing a stale server without touching
the parent's live family database. It does not claim that the parent's existing development-server
process was restarted. Before the eventual parent walkthrough, stop and restart that `npm start`
process to load the current code/migrations.

Raw logs, captures, screenshots, scanner metadata, and hashes are in
[the combined audit evidence directory](audits/phase2b-slice0-combined-2026-11-23/).
Claude's reported mutation runs and migration on a scratch backup of the real database were not
independently repeated. No hosted D1 run, other-browser/device coverage, or child usability acceptance
is claimed. The family-track plan and its five unanswered questions remain outside this audit.

## Aislop triage

The scan used the same installed version, scope, and exclusions as [the baseline](AISLOP_BASELINE.md):
39 reported supported source files; private data, the superseded archive, and historical audit
evidence excluded. Telemetry and local score history were disabled. The raw scan completed with
empty stderr. Rule/path/message sets match the baseline; line offsets alone are not new findings.

The 35 decorative-comment warnings, 11 complexity warnings, 2 duplication warnings, intentional
configuration/parsing URLs, GET helper warning, metadata-stripping binding, and regex cleanup retain
their baseline triage. The remaining fallback warning in `outbox.js` now refers to the lesson-copy
cache; the answer queue has a separate reader. Reviewing that new reader revealed the behavioral
gap S0-F4b, which the unchanged score does not establish or resolve. The optional test-control-file
fallback remains a harness follow-up. Dependency audit is still skipped for lack of a lockfile;
the package declares no dependency sections, so this is explicitly recorded as unavailable coverage.

No scanner fixes or suppressions were applied. Existing style/maintainability warnings do not replace
the concrete required queue correction or the phase's acceptance checks.

## Next handoff

Claude should fix S0-F4b, expand queue-validation tests, update the damaged-queue claims/limitations,
and post exact hashes/results. Preserve the now-accepted S0-F1 fix and the other passing regressions.
Then re-audit the correction before the parent walkthrough and slice acceptance. The five family-track
questions are still open; no family-track code or plan approval is authorized by this result.

Codex added only this report and its evidence. Application files, builder tests/plans, assets, real
family records, and prior audit evidence were not edited. Nothing was committed or published.
