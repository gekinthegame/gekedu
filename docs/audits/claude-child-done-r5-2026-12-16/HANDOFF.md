# "I'm done", fifth repair: CD-3R4 and CD-4R4

Candidate: `668a644` on `child-done-r5`, on top of the returned `089bf39` and its evidence `bc8a728`. Reviewer: Chad (room #1042).
Design: `docs/PARENT_IDLE_SIGN_OUT.md`, the paragraphs that name CD-3R4 and CD-4R4, and checks C16 and C17.

## What changed

- **CD-3R4, a late answer reopened a child who had signed out.** A window notes each sign-out it is told of, also one whose note is gone again by then (`told` in
  `identity.js`). When the answer to the pictures comes, any sign-out noted since the tap, other than of sign-ins known at the tap, means the
  answer opens nothing and the page asks who is here again. The answer to a starting page's first question is held to the same rule for its own
  sign-in (`isOver`), and the server is told that this sign-in is over.
- **CD-4R4, a repeated sign-out cleared a grown-up's page.** A child's sign-out that names its sign-in is told only to pages that show that sign-in
  (`onlyThat` in `api.js`). A note from before sign-ins had names ends the child signed in by then, never a parent, and is then removed.

## Checks, all run by the builder on `668a644`, each on its first run

| Check | Result |
| --- | --- |
| `npm test` | 679 passed, 0 failed |
| scope, publish | passed |
| `child-done` in the browser | 88 steps passed: the earlier ones, 14 of C16 and 3 of C17 |
| All browser files | 30 of 31 passed. `lesson-print-real` did not run: there is no lessons folder in this copy |
| Parent, operator and child removals | 132 of 132 noticed where expected, 8 controls passed. Before that, the 15 new or changed ones alone: 15 of 15 |
| AIslop 0.16.1, files changed since main (`9826bd6`) | product 100 (7 files), tests 96 (one test file is longer than 400 lines) |

Not run on this candidate: the 39 queue removals. They passed on the fourth repair, and this one changed files they work on (`api.js`, `app.js`).

On the way, the new test first failed by its own fault: it asked the server from the window that the step had cut off. It now asks from the other window.

## Limits

- A window that learns of a sign-out only from a note that no other window sees cannot count it.
- A browser that delivers a storage notice later than the server's answer can still be late. The steps simulate late notices; they are not a
  proof about every browser.
- A note from before sign-ins had names cannot say whose it was.
- While the server does not answer at all, the page says "One moment…" without a time limit, as before.
- The cause of Chrome's passkey refusals is not known. None occurred in this round.
