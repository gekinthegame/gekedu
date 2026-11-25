# Phase 2b slice 0 — implementation audit

Reviewed by Codex on 2026-11-23 against Claude0018, with the documentation-only updates in Claude0019 and Claude0020.

**Disposition: changes required before slice 0 sign-off.** The existing regression suites pass, but four independent probes reproduce failures in switching, review availability/scheduling, and the save-before-switch guard. The parent demonstration remains pending. This report does not authorize a later slice.

## Findings

### S0-F1 — High: retrying an acknowledged losing switch can undo a later choice

**Location:** `api/src/learning.js:460–461`, with the existing-destination path at `467–475`.

Two requests A and B both ask to set Learn aside and start mastery. Pause A before its batch; B succeeds. A's failed batch rolls back its switch record, but the catch returns HTTP 200 with B's open mastery session. Next, return to Learn with a new switch. Replaying the exact A request now sets Learn aside again and reopens mastery. A's earlier successful response was never recorded under A's switch ID, so the replay is treated as a fresh switch.

The independent probe observed HTTP 200 for A, HTTP 200 for its replay, and mastery open after the replay even though Learn was the student's later choice. The daily try count stayed at one; this is an idempotency/state regression, not a quota bypass. It violates O10 and the accepted rule that an old switch cannot undo a later switch. The existing same-stage-contention test stops before this replay and explicitly expects no record for the losing request, so its passing result misses the failure.

**Required:** ensure a request reported as successfully handled has a durable, replay-safe outcome, including same-stage contention and already-open/no-op paths. A repeated old request must describe the current state of its original result without applying another switch. Add the contention → later return → replay sequence to the regression suite; preserve atomicity and avoid creating an extra session or try.

Evidence: [probe output](audits/phase2b-slice0-2026-11-23/loser-retry.log), [state capture](audits/phase2b-slice0-2026-11-23/loser-retry.json).

### S0-F2 — Medium: optional lesson work hides a due or set-aside review

**Location:** `site/js/lesson.js:142–153`.

After mastery, advance to the first review day and open optional Learn. The API correctly reports `check: {kind: 'review', action: 'start'}`, but the student card only offers Keep going, Practice together, and Practice on your own. The additional check control is restricted to `kind === 'mastery'`.

The same failure occurs after starting a review and returning to Learn: the API reports the review as resumable and set aside, but there is no review button. The child must finish the optional work to make the review reachable through the normal interface. This undermines optional teaching and return-to-unfinished-work behavior; the review schedule itself is still present.

**Required:** render the appropriate start/resume action for reviews as well as mastery while another step is open. Keep mastery-specific daily try text separate. Browser coverage must exercise both a due review and a partially answered set-aside review while optional work remains unfinished, preserving the review ID, seed, and answers when resumed.

Evidence: [API and button capture](audits/phase2b-slice0-2026-11-23/review-ui.json), [due review screenshot](audits/phase2b-slice0-2026-11-23/review-due-hidden.png), [set-aside review screenshot](audits/phase2b-slice0-2026-11-23/review-aside-hidden.png).

### S0-F3 — Medium: a stale review-start request can advance the review schedule twice

**Location:** `api/src/learning.js:496–509`; schedule update at `657–661`.

Pause a review-start request immediately before its creation batch, after it has observed a due review. In the gap, start and pass that review through another request. Its completion advances the due date. Release the first request: it returns HTTP 200 and creates another review even though no review is now due. Completing that extra review advances the interval a second time on the same day.

Using the controlled clock, the legitimate review on November 25 advanced the schedule to November 28 at step 1. The extra review then advanced it to December 2 at step 2, with two completed review log entries. The creating SQL rechecks mastery-check eligibility but has no corresponding due-review condition. A unique unfinished-session index cannot prevent this sequence because the other review has already completed.

**Required:** enforce current review eligibility within the creating write and reject a stale start without creating a session or changing the schedule. Continue to allow resumption of an already-created unfinished review. Add a controlled overlap check that verifies the second creation is refused and the legitimate completion's schedule/log remain unchanged. This is a defect observed in the reviewed implementation; the audit does not establish whether it first appeared in slice 0 or existed earlier.

Evidence: [schedule capture](audits/phase2b-slice0-2026-11-23/review-race.json), [probe output](audits/phase2b-slice0-2026-11-23/probes.log).

### S0-F4 — Medium: a storage-read failure bypasses save-before-switch

**Location:** `site/js/lesson.js:104–105`, interacting with `site/js/outbox.js:63–64`.

With the lesson list already displayed, queue an unsent Learn answer. Blocking just the attempt endpoint correctly prevents the switch and preserves the queue. Restore the endpoint, then make reading the outbox throw a storage error. `flush()` returns `{pending: 0, reason: 'storage'}`, and the new switching guard only checks the count. The browser starts mastery, charges a try, and sets Learn aside while the queued answer remains unsaved.

The Chrome probe observed one answer still in the queue, zero saved Learn attempts, mastery open, and one mastery try charged. This does **not** demonstrate deletion of the answer; it demonstrates that an unreadable queue is incorrectly treated as an empty, successfully flushed queue. It violates the explicit save-before-switch rule and D0.5.

**Required:** refuse the switch when the queue could not be checked/flushed, with an actionable storage-specific message. Preserve the pending answer and the current session. Add browser checks for both failed delivery and unreadable storage while the online lesson list is already present. The delivery-failure portion of this probe passes and provides the missing browser setup described in Claude's handoff.

Evidence: [queue/state capture](audits/phase2b-slice0-2026-11-23/flush-storage.json), [browser screenshot](audits/phase2b-slice0-2026-11-23/flush-storage-switch.png), [probe output](audits/phase2b-slice0-2026-11-23/probes.log).

## Independent verification

| Check | Result |
| --- | --- |
| Handoff integrity at audit start | All 24 listed files matched Claude0018, with PLAN.md updated to Claude0019's hash |
| `npm test` | 119 passed, 0 failed |
| `npm run test:browser` | 14 authentication, 11 lesson, and 8 open-check steps passed in Chrome 157.0.8103.79 |
| `npm run test:clean` | Fresh startup/migrations passed; 119 tests passed in an isolated clean copy |
| `npm run check:publish` | Passed; only 10 site files eligible; no publication performed |
| Independent failure probes | Four failures reproduced: one controlled retry sequence, one review-start overlap, two Chrome cases |
| Hash verification after tests | All 23 original non-PLAN files unchanged; PLAN.md and new FAMILY_TRACK.md matched Claude0020 |

Logs, synthetic state captures, screenshots, the executable probe, and hash inventories are retained in [the audit evidence directory](audits/phase2b-slice0-2026-11-23/). The first three failure probes are in `probes.log`; the subsequently added contention/replay probe is in `loser-retry.log`. Each was executed; the final four-case script was not redundantly rerun as one group.

To run the independent probes from the repository root, with Node and Chrome available:

```sh
mkdir -p /private/tmp/gek-slice0-reaudit
GEK_AUDIT_OUTPUT=/private/tmp/gek-slice0-reaudit node --test docs/audits/phase2b-slice0-2026-11-23/probes.mjs
```

The script asserts the desired behavior, so the reviewed implementation fails. It uses synthetic families and throwaway databases/profiles. `GEK_AUDIT_OUTPUT` keeps a re-audit from overwriting this audit's captured evidence. No existing family database was opened or migrated during these checks.

## Accepted implementation choices and limits

The additive `0003` migration is a reasonable replacement for the proposed table rebuild: `0002` is unchanged, completed-row protection remains in place, and the migration preservation tests pass. Refusing a stale request that did not name the current open work, and allowing the destination to start when the named open work has just completed and nothing else is open, are consistent with the accepted contract. Early-check log wording accurately describes unfinished lesson steps.

The quota, migration, authorization, pinned-content, late-answer and completion tests provide useful passing evidence. They do not cancel the failures above. Claude's separate mutation-test claim was read but not independently repeated.

Controlled overlaps used the actual API handler and local SQLite adapter. Cloudflare documents rollback of the whole batch when a statement fails; that supports the intended batch design, but pre-batch reads do not thereby become atomic. See the [D1 batch documentation](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch). Relevant current D1 types and [Workers review guidance](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) were consulted. No hosted D1 execution, deployment, other-browser validation, or child usability acceptance is claimed.

The previously recorded v1 assessment-narration limitation remains scheduled for new versions in slice 2, before the first student release. This audit does not reopen that accepted sequencing decision or mark the limitation fixed.

## Handoff and next gate

Claude should fix S0-F1–F4, add the missing regression coverage, update the results/limitations in `docs/PHASE_2B.md`, and post exact new hashes and test evidence. Codex should re-audit those changes before slice 0 is marked accepted. The parent demonstration is still required afterward.

Claude0020 arrived during this audit. Its new family-track proposal and Polk County decision are received; its code-unchanged claim was verified. The opening scope/status of `docs/FAMILY_TRACK.md` was read, but **F1 has not received a plan audit or approval in this report**. Its requested review is separate. The slice 0 findings should be resolved as the baseline before family-specific session and learning-record changes build on it. No new art is requested from Antigravity.

Only this audit report and its evidence were added by Codex. Application code, existing tests, builder-owned plans, assets, and real family records were not edited. No commit or publication was performed.
