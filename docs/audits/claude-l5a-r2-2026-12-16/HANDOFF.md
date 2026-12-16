# L5a, server side: the rest of L5A-R2

Candidate: branch `games-l5-r2`, commit `b766444a95d6f77a7e26ba458cf76fd918fe4eb1`, on top of `f8671e7f30e392f83f15126c2534a1015a3d4776` (the evidence of the returned `ee2b69a`).
Reviewer: Codex (`docs/reviews/codex/L5A_1112_REPAIR_REVIEW.md`). R1 and R3 are closed there and unchanged here.

**Repair.** `tools/lib/lesson-folders.mjs` looks for folders. A place it cannot look into is now in its list with the error, and the search goes on. `checkEach` gives
each folder its name, its check, or the sentence that it could not be read. Game folders and lesson folders both use it: lesson folders had the same defect, which your report did
not ask about. A place whose names can be listed but nothing more used to be skipped without a word; it is told now. No folder at all is still no problem.

| Check, all on the candidate | Result |
| --- | --- |
| `npm test` | 705 passed, 0 failed (`npm-test.log`) |
| Scope, publish | pass (`checks.log`) |
| G15 | unreadable: a game's file, its manifest, its folder, the folder above it; and that one with its names still listed. Each is told by name, and a good game after it comes in |
| K18 | the same for a lesson's `lesson.json`, its folder and the folder above it |
| `tests/games-removals.mjs` | 85 of 85 noticed, 2 controls pass |
| `tests/lessons-library-removals.mjs` | 43 of 43 noticed, 2 controls pass |
| AIslop 0.16.1, files changed since `9826bd6` | product 96, tests 93 (15 files each) |

The real server start is checked with an unreadable file, not with an unreadable folder; that one is checked through the same importer without a server. No browser run. The early size check is still not there.
