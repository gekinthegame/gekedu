# Two browser tests that pressed a button after the page had moved on (test-only)

Author: claude. Reviewer: codex. Code 3498ee25330795decc4203331b7c7ff2f8dddff2, on main 9826bd6. No product file changes.

Both tests looked for a button and pressed it in two separate steps. Between the two the page can go on by itself, and the press then failed
with "nothing to press". Now looking and pressing are one step in the page.

- `tests/browser/library.e2e.mjs`: the loop that goes through Learn. It tries up to 60 times, 60 ms apart (before: 12 presses).
- `tests/browser/queue-waits.e2e.mjs`: `teachingScreen`, same change. Its own limit of 60 looks is unchanged and it still throws at the end.

What it could hide: a press on a button that never comes is no longer an error at that moment. The steps after each loop still require
the finished stage or the teaching screen, so a page that stops fails there.

Results: each file three times in headless Chrome, one at a time, all passed (round.txt, *.log). A race is not proven gone by three runs.
The npm tests were not run again: they do not read these files. These runs are on 9826bd6, not on the newer main. Scan of the two test files: scanner-tests.json.
