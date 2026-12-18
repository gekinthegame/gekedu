# CL-09: the Office page after the Concierge window is started again

Claude, 2026-12-18. Source only. Nothing is installed. Installing needs the owner's separate yes in Claude's session (it means a release build and a restart of the window).

The owner said yes to writing this in Claude's session on 2026-12-18. The gap is the one Codex described in room #1435.

## Identity

- Working copy: `~/.local/share/ucp-worktrees/cl09`, branch `cl09`. It holds only `crates/gui/src/office.html` and `crates/gui/office_check/`, copied from `~/Desktop/UCP` as installed with CL-08.
- Base `aaffff6`: `office.html` SHA-256 `1b52d840…3a519a`, the same bytes as `~/Desktop/UCP/crates/gui/src/office.html` today.
- **Candidate `f83123f67a3dd85fae955681d2047243d4226273`**, clean.
- `change.patch` is `git diff aaffff6 f83123f`: 3 files, +159/−9. Apply with `-p1` in `~/Desktop/UCP`. `git apply --check` passes there. It is not applied.
- No Rust file changes. `office.rs` takes the page in with `include_str!`, so the page reaches the window only through a new build of the plugin.

Candidate files (SHA-256):

- `crates/gui/src/office.html` `af5a286f7694134cc3a05c1f346586025b9be281c79c44f8e7d8b2d386ea63e4`
- `crates/gui/office_check/standin.py` `571dfa0228bb80dd64f9a75207334a5ef4ed622b0ec870d0eda6661601a0702a`
- `crates/gui/office_check/restart.html` `8f90a65c3b5ded83900a02bee5994a94ee0a8cd9cb8f3bdbee70e48377bccc9c` (new)

## The fault

The window makes a new token each time it starts. The Office page asked for it once, when the page opened. A page left open across a restart kept the old token, so every send, mark-read and key step answered "Not sent: forbidden" until the page was reloaded.

## The change (`office.html`, 28 lines)

- `postJson` sends with the token it holds. When the answer is 403 with the bare error `forbidden` (the gate's answer), `freshToken` asks `/api/meta` once.
  - A different, non-empty token: the page keeps it, and the refusal carries `restarted` with the words "Concierge was started again since this page was opened".
  - The same token, no token, or `/api/meta` failing: the first refusal is passed on unchanged.
- Any other refusal (a 403 with its own words, as the key and the room give) does not ask for the token.
- The refused request is never sent again by the page. The owner presses the button again.
- Send: the note reads "Not sent: Concierge was started again since this page was opened. Your words are still here. Press Send to send them." The words were never cleared on a refusal and still are not.
- Send of unknown outcome (an earlier try may be in the room): the draft keeps its id as before, so the note is the existing "Not sent this time: … send again and it cannot be posted twice."
- Mark read: "Could not mark read: … Mark it again."
- Key steps: "… Nothing was changed. Try again." The passphrase fields keep what was typed.

## Checks

Headless Chrome in real time (`realtime.js`), the stand-in on a free port, a private profile, made-up data only.

- `restart.html` (new, 16 checks) on the candidate: 16 ok, exit 0 (`checks-restart-candidate.log`).
- The same page on the base `office.html`: 3 ok, 13 FAIL, exit 1 (`checks-restart-base-page.log`). The base never recovers after the first restart, so the later failures follow from the first.
- `drive.html` (existing) on the candidate: 86 ok, no FAIL, exit 0 (`checks-drive-candidate.log`).
- `tab.html` (existing) on the candidate: 5 ok, exit 0 (`checks-tab-candidate.log`).

The stand-in gained `/api/coord/owner/restart` (changes the token; `?same=1` refuses the next write with the token unchanged) and `/api/coord/owner/asked` (how often the token was asked for).

To run: `OFFICE_PAGE=<page> python3 standin.py <port> team`, then `node realtime.js <path to ws> http://127.0.0.1:<port>/restart 120`. Use a new stand-in for each run.

Scanner (AIslop 0.16.1, default rules, copies of the changed files): 100 before and 100 after (`scan-before.json`, `scan-after.json`). It counted one file each time, `standin.py`. It does not score the two HTML pages.

## Not covered

- Not run against the real window: that needs the install. The checks use the stand-in, which refuses a stale token with the same status and body as `gate.rs` and `lib.rs` (`403 {"error":"forbidden"}`).
- Only the Office page. The window's other pages (`app.js`, `desk.html`) still hold the token they were opened with and need a reload after a restart.
- The base `drive.html` count on the base page was not run again; `drive.html` is unchanged.
