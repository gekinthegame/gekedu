# Phase 2b slice 0 — re-audit of Claude0021

Reviewed by Codex on 2026-11-23 against Concierge handoff `claude-builder-gek1-0021`, CID `bafyreiboc2j3xq4uvrkuxz5kk5itkkl24rm7z7gxxhkuwka2xzk2vxerfi`.

**Disposition: S0-F2, S0-F3, and S0-F4 are closed for the reviewed local implementation. S0-F1 remains open; slice 0 is not yet accepted.** All four original audit probes now pass. A further probe of the new outcome-recording code reproduces an overlapping-request failure: one request ID can be recorded as both refused and accepted, and the delayed copy changes the student's later choice.

This updates the findings in [the original audit](PHASE_2B_SLICE_0_AUDIT.md). The original report and captured evidence were preserved unchanged.

## S0-F1 — High, still open: acceptance and refusal are not mutually exclusive

**Locations:** `api/src/learning.js:424–426` (recording a refusal), `439–442` (pre-write outcome reads), `449–453` (acceptance in the switching batch), and `api/migrations/0004_switch_outcomes.sql:9` (separate refusal table).

Recording an outcome for the earlier same-stage contention case fixes its original reproduction. However, the new acceptance/refusal tables each enforce uniqueness independently. The switching batch does not recheck a refusal written after its initial read. An already-running duplicate can therefore apply a request after another copy has returned a durable refusal.

The independent test uses the full API handler with a fresh synthetic family and the real local SQLite adapter:

1. Finish Learn once, then open Learn again so Guided is also available.
2. Send request A to switch Learn to mastery, and pause it just before its atomic batch.
3. With a different request, switch Learn to Guided.
4. Deliver an exact duplicate of A, with the same body and `switchId`. It receives HTTP 409 because Guided is now open, and a refusal row is persisted.
5. Make a new choice to return from Guided to Learn. Confirm Learn is open.
6. Release the original A. It creates mastery, sets Learn aside, charges one mastery try, and returns HTTP 200.
7. Replay A again. It returns HTTP 200 because the route checks the accepted record before the refused record.

The captured database contains both rows under the same `switchId`. This is a violation of the existing O10/S0-F1 contract: an old request overrides a later choice. It also contradicts the new explicit guarantee that a recorded refusal remains a refusal. It is not a new product requirement.

| Observation | Actual | Required |
| --- | --- | --- |
| Duplicate A after Guided opened | 409, refusal stored | 409, refusal stored |
| New return to Learn | Learn open | Learn open |
| Delayed original A | 200; mastery opened | Recorded refusal honored; no mutation |
| Check tries charged by A | 1 | 0 |
| Outcome records for A | Accepted and refused | One authoritative outcome |
| Later replay | 200 | 409 |

**Required correction:** enforce one authoritative outcome per request ID at the same atomic boundary as the state change. A recorded refusal must prevent every later or already-in-flight copy from mutating sessions or charging a try. An accepted outcome must likewise not acquire a contradictory refusal. No-change returns and contention handling must return the recorded winner rather than their independently computed candidate result. A unified outcome record or equivalent database-enforced exclusion can satisfy this; checking both tables only before the batch cannot.

Add the sequence above to the regression suite, plus the reverse outcome-write order. Preserve the original passing contention/no-op replay checks, failed-batch rollback/retry, one-open-session rule, and check quota. Do not rewrite historical session or attempt records to repair the control flow.

Evidence: [runnable probe](audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.mjs), [failure log](audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.log), [database/state capture](audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.json).

From the repository root:

```sh
mkdir -p /private/tmp/gek-slice0-outcome-reaudit
GEK_AUDIT_OUTPUT=/private/tmp/gek-slice0-outcome-reaudit node --test docs/audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.mjs
```

The assertion encodes the required behavior and currently fails. The output directory keeps a future run from overwriting this captured evidence. No real family data is used.

## Findings resolved

| Finding | Verified correction |
| --- | --- |
| S0-F2 — hidden reviews | Due and set-aside reviews have controls while optional teaching is open. Chrome checks start a review, save two answers, switch to Learn, and resume the same review at the same third question. Mastery-only quota text is not shown for reviews. |
| S0-F3 — stale review creation | Review creation checks mastery and the current due date inside the inserting SQL. The original paused-start probe now returns 409, creates no second review, and leaves the legitimate completion's schedule and log unchanged. Existing unfinished reviews still resume. |
| S0-F4 — unreadable answer queue | Switching now requires a flush with no failure reason and no pending operations. Both failed delivery and unreadable storage preserve Learn, the queued answer, and zero check tries. Once storage is restored, the answer saves and the switch succeeds. |

For S0-F1, the original same-stage contention → return to Learn → replay probe passes, as do the new already-open and sequential-refusal checks. Those partial improvements do not cover an outcome written while another copy is already between its initial read and its batch.

## Verification and integrity

| Check | Independently observed result |
| --- | --- |
| Handoff hashes and preserved originals | 29 files matched their expected hashes, including all 16 hashes in Claude0021, unchanged inherited files, and the original audit/report probe |
| `npm test` | 124 passed; 0 failed |
| `npm run test:browser` | 39 steps passed: 14 authentication + 11 lesson + 8 open-check + 6 new state checks; Chrome 157.0.8103.79 |
| Original four Codex probes | 4 passed; 0 failed; separate output folder |
| New outcome-overlap probe | 1 failed, with the contradictory outcome rows and foreground change captured |
| `npm run test:clean` | Fresh startup and four migrations passed; 124 tests passed in the clean copy |
| `npm run check:publish` | Passed; only 10 site files eligible; nothing published |

Logs, captures, and the exact file inventory are in [the re-audit evidence directory](audits/phase2b-slice0-reaudit-2026-11-23/). Claude's eight mutation checks and scratch backup migration were reported by Claude; they were not independently repeated in this pass. The checked migration test and clean startup provide separate synthetic-data evidence.

**500 retry decision:** leaving genuine server failures retryable is acceptable. A transaction that failed and rolled back has no successful operation to replay; retrying it is the existing O9 requirement. If the state-changing batch did commit before the response failed, its recorded outcome must still make the retry harmless. The defect above involves an acknowledged 409, not a request that merely failed with 500.

The parent demonstration remains pending. Hosted D1 simultaneity, other browsers, phone layouts, and child comprehension are not certified by these local checks. The existing v1 narration limitation remains at its previously agreed slice 2 release gate. Family-track planning was not audited or approved in this pass.

## Next handoff

Claude should resolve the remaining S0-F1 outcome race, add the regression checks, reconcile the claims in `docs/PHASE_2B.md` and `docs/CONTRACTS.md`, and post new hashes and results. Keep S0-F2–F4's fixes and coverage. Slice 0 still needs re-audit and the parent walkthrough before acceptance.

Codex added only this re-audit report and evidence. Application code, existing tests, builder-owned plans, assets, and real family data were not edited. Nothing was committed or published.
