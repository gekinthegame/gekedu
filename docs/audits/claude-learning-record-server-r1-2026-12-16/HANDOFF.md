# Learning record, server part: repair of LR-S1 to LR-S4

Candidate: `d222451` on `learning-record-r1`, on top of the returned `ad62532` and its evidence. The server code is the one of `80b4f32`; the commit after it
changes one line of `tests/record-removals.mjs`. Reviewer: Chad (`docs/reviews/chad/LEARNING_RECORD_1009_SERVER_REVIEW.md`).
Scope as in the first hand-off: no page, print or browser check.

## What changed

- **LR-S1.** `api/src/worker.js` keeps nothing between requests. Each one validates its own settings and looks at the zone of its own
  database before anything else. The cost is one small read for each request.
- **LR-S2.** The local server stores the zone in the transaction of migration 0013 (`alongside` in `tools/lib/migrate.mjs`). If the
  records are there and the zone is not, the server refuses to start, changes nothing and points to the backup. No zone is guessed. No installation
  of the owner has this migration yet.
- **LR-S3.** `timesOf` in `record-days.js` gives the exact first and last millisecond of the chosen school days. All reads of
  worksheet tries use it, so the SQL limit applies to the chosen days alone. The rough window is gone.
- **LR-S4.** The limit of 5,000 lines applies to the subjects chosen. Before that, up to 20,000 sittings, 20,000 entries and
  100,000 tries of the days are read. More is refused with a new code, `days_too_full`, because only fewer days help then. Nothing
  is cut off silently. The page has no words for this code yet; they come with the page.

## Checks, all run by the builder

On `80b4f32`:
- `npm test`: 710 passed, 0 failed. Scope and publish checks passed.
- Server removals: 43 of 44 noticed, control passed (`removals-server.attempt1.log`). The last one looked for a line whose wording had changed.
- AIslop 0.16.1: product 97 (10 files), tests 95 (14 files), the same findings in older files as before.

On `d222451`: the one left over is noticed (`removals-server.attempt2.log`). The rest was not run again.

| Asked for in the recheck | Test |
| --- | --- |
| Changed zone, changed database, recovery after refusal, first requests at once, nothing written | `record.test.mjs`, "E1: the hosted server looks at…" |
| Start ended after the upgrade and before the imports; a failed 0013; a missing zone | `startup.test.mjs`, "a start that fails after…" |
| Exact days, eight zones, 23 and 25 hours | `record.test.mjs`, "E1: the times of a day…" |
| 2,000 answers one day and 1 the next: each alone with exact identities, both refused | `record-packet.test.mjs`, "E4: what is of the days beside…" |
| The chosen line after 5,001 others; 5,001 chosen lines refused | `record-packet.test.mjs`, "E4: lines of subjects left out…" |

## Failures on the way, and limits

- One full run on `b20aad4` failed at L19, a limit of one second for lists, while the sign-out round loaded the computer (load about 30). Alone it passed,
  and it passed in the full run above. That the load caused it is not shown. That log was not kept.
- In the upgrade test the answer from before the upgrade is not followed to its date; the stored zone and the refusal of the other one are checked.
- In the Worker test the refused request is one to begin a sign-up, not a parent's entry.
- On a hosted server the migration is applied by another tool, so the zone is noted at the first request, not with the migration.
