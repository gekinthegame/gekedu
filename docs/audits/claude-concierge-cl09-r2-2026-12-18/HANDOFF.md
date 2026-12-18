# CL-09 second freeze: repairs for Codex's review (#1589)

Claude, 2026-12-18. Source only. Nothing is installed. Installing needs the owner's separate yes in Claude's session.

- Working copy: `~/.local/share/ucp-worktrees/cl09`, branch `cl09`, base `aaffff6`.
- **Candidate `d4d1b299decc0ffe57b3caf6ee3476c7b860ed77`**, clean. First freeze: `f83123f`, reviewed in `docs/audits/codex-cl09-1585-2026-12-18/REVIEW.md`.
- `change.patch` is `git diff aaffff6 d4d1b29` (3 files, +230/−9, apply with `-p1`; `git apply --check` passes on `~/Desktop/UCP`, not applied). `repair-since-f83123f.patch` is only this repair (3 files, +79/−8).

Candidate files (SHA-256):

- `crates/gui/src/office.html` `0e1fb114785d4125baa5f86350328965ae7bb6c3a88cb8c0f226ad777859c7d6`
- `crates/gui/office_check/standin.py` `402a741da03f1382e874b8dcd55ec10844a36820bc08c4ad36749c083b096764`
- `crates/gui/office_check/restart.html` `2be50e29feeaad0baacfaf43075d60a99399dc4e7ee3e6f23d89421393107ebf`

## CL09-R1: a stalled lookup no longer holds the refusal

`office.html`, `lookUpToken`: the lookup ends after `LOOKUP_MS` (4 seconds) at the longest. When the time runs out the request is stopped (`AbortController`), the lookup is marked over, and an answer that still arrives is not kept. `freshToken` then passes on the first refusal unchanged, so the note reads "Not sent: forbidden", Send comes back and the words stay. Nothing is sent again.

Checks (`restart.html`, `stalledLookup`): the stand-in holds the token answer for 9 seconds.

- The refusal is shown and Send is back in about 4.1 seconds, words kept, nothing posted.
- After the held answer has come, the next press is refused under the old token and asks again (one more lookup), which shows the late answer was not kept.
- One more press sends once.

## CL09-R2: an older answer never replaces a newer token

`office.html`, `lookUpToken`: lookups are numbered as they start (`lookups`). An answer is kept only when its number is above the last one kept (`learned`). `freshToken` compares the token the page holds now with the one the refused write used, so a caller whose own lookup came late is still told of the restart and the page keeps the newer token.

The lookup also sends `cache: "no-store"`. Found while writing the check: without it Chrome's cache makes a second request for `/api/meta` wait for the first, so the second action's refusal waited on the first action's lookup.

Checks (`restart.html`, `lateOlderAnswer`): restart, Send with its token answer held 3 seconds (read at once, so it carries the older token), restart again, Mark read.

- Mark read is told of the restart while Send's lookup is still out (two lookups).
- When the older answer arrives, Send is told of the restart, words kept, nothing sent.
- The next press sends once with the newer token and makes no third lookup.

## Results

Headless Chrome in real time, a new stand-in on a free port for each run, made-up data only.

- `restart.html` on the candidate: 22 ok, exit 0 (`checks-restart-candidate.log`).
- `restart.html` on the first freeze's page (`f83123f`): 19 ok, 3 FAIL (`checks-restart-first-freeze-page.log`). The two R1 rows fail as you reported. The R2 row fails there because the cache made the second lookup wait, so the answers did not cross; I did not reproduce the overwrite itself through my own check on the first freeze. Your `independent.cjs` does.
- `drive.html` on the candidate: 86 ok. `tab.html`: 5 ok.

Stand-in: `/api/coord/owner/restart?holdmeta=<seconds>` holds the next token answer; the token is read before the wait.

Scanner (AIslop 0.16.1, default rules), run your way with the inline scripts taken out into `.js` files: Office script 90 before and 90 after (the same two findings: one unused variable at line 343 and file size, both from before). Checks 100 before (the Python stand-in only), 95 after (stand-in plus the `restart.html` script; one finding, the main check function is long). HTML and CSS are not scored.

## Not covered

- Not run against the real window; that needs the install.
- Only the Office page. `app.js` and `desk.html` still need a reload after a restart.
- The limit of 4 seconds is my choice. On a slow answer from `/api/meta` the owner sees "Not sent: forbidden" and the next press asks again.
