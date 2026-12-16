# "I'm done", second repair: CD-1R, CD-2R and CD-3R

Candidate: `5415fc5` on `child-done-r2`, on top of the returned `de1e3c4` and its evidence. The page's code is the one of
`5d3333c`; the two commits after it change only files in `tests/`. Reviewer: Chad
(`docs/reviews/chad/CHILD_DONE_0955_RECHECK.md`, rooms #962 to #965). Design: `docs/PARENT_IDLE_SIGN_OUT.md`, the two
paragraphs before section 6 and checks C1 to C12.

## What changed

- **CD-1R.** A page that starts and finds the note "signed out here" (`studentView`, `site/js/app.js`) first forgets the
  sign-in the note names in storage, and only then tells the server. A failed session read or an offline reload has
  nothing to keep going with.
- **If the browser refuses to forget it**, the note stays (or is written, when the sign-out itself had succeeded), and
  the remembered sign-in it names is never offered offline.
- **CD-3R.** Such a page compares the sign-in kept in storage with the one in the note, and any starting child's page with
  the one at its start. If a newer one is there, the page shows "Someone else is signed in now" and waits for "Continue".
  This covers the same child, a sign-in that was there before the page started, and replies that are slow or lost. A
  note is cleared only if it is still the one that was replayed.
- **CD-2R.** If neither way of signing out worked and the address changed, the page of that address opens with the
  warning on top, for a child's page and for the grown-ups' page. It names nobody. It goes when that page is left.
- The queue of waiting answers is not changed.

## Checks, all run by the builder

On `5d3333c`:
- `npm test`: 679 passed, 0 failed. Scope and publish checks passed.
- 28 of 28 browser files on their first run (`round.txt`). `child-done.e2e.mjs` has 39 steps.
- Parent, operator and child removals: 105 of 106 noticed, 8 controls passed (`removals-all.attempt1.log`). The last
  one looked for the old wording of a line; corrected in `8232757` and then noticed (`removals-corrected.attempt1.log`).
- Queue removals: **35 of 39** noticed where expected, all controls passed (`queue-removals.attempt1.log`). See below.

On `5415fc5`:
- `queue-waits.e2e.mjs` twice, passed. The 7 queue removals named QB-I1, which include the four above: all noticed
  (`queue-removals-QB-I1.final.log`). The other suites and removals were not run again.
- AIslop 0.16.1 over the files changed since `422b16a`: product 100 (5 files), tests 100 (4 files).

## Failures on the way, kept

- `queue-waits` failed once before the commit (`queue-waits.before-commit.failed.log`): in `teachingScreen` a button was
  there when the helper waited and gone when it clicked. It passed three times alone after that.
- The four queue removals stopped somewhere else in that same file. The runner kept only the test server's last lines,
  so **where they stopped is not known**. Run again: two of them were noticed and two were not (`…attempt2.log`). Run
  once more with the runner printing the failure: both noticed, twice (`queue-removals-two.attempt3.log`).
- To see whether this repair causes it, the file was run five times each on this copy and on `child-done-r1`: ten
  passes (`w-r2-*.log`, `w-r1-*.log`). The computer's load was about 19 when the failures came and fell during those
  ten runs. That the load caused them is not shown.
- `5415fc5` makes that helper look the button up and press it in one go, and makes the runner print the first failure.
  The same weakness is in `library.e2e.mjs:161` and is not changed here.
- While the new checks were being written they failed four times through faults of their own; those logs were not kept.
  The first removals run before the commit (`removals.before-commit.log`) showed one added line to be redundant; it was
  taken out.

## Not shown

- Slow, lost and failed requests, refused storage and missed notices are made in the page. The reloads are real.
- If another window's sign-in has reached the server but is not yet in storage, and this page asks who is here in that
  moment, it can still open that child's page without "Continue". The time between the two is one reply in the other
  window. Not handled and not checked.
- While the server does not answer at all, the page says "One moment…", or "Loading…" after a reload, without a time
  limit.
- A sign-in kept without an id (from a much older page) is handled in the code and has no check of its own.
