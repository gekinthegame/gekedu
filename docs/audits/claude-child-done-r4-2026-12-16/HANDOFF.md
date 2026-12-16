# "I'm done", fourth repair: CD-3R3a, CD-1R3, CD-3R3b and CD-3R3c

Candidate: `089bf39` on `child-done-r4`, on top of the returned `fb6ca10` and its evidence. The page's code is the one of
`5119420`; the commits after it change only `tests/` and nothing in `site/`, `api/` or `tools/`. Reviewer: Chad
(`docs/reviews/chad/CHILD_DONE_0999_RECHECK.md`). Design: `docs/PARENT_IDLE_SIGN_OUT.md`, before section 6 and checks C1 to C15.

## What changed

- **CD-3R3a.** "Continue must be asked first" is now set at the tap, and again when a page stands aside for another sign-in
  (`askBeforeOpening` in `identity.js`). It ends only with "Continue", a picture sign-in here, or a sign-out that failed with the same
  child still signed in. Back, Forward and other addresses do not end it.
- **CD-1R3.** The warning is part of every screen (`show` in `ui.js`) as long as storage still holds a sign-in that was ended here and no note
  that every window sees covers it (`isLeftOpen`). It is also there after a reload with a note for this window, after "Try again" and on
  the grown-ups' page.
- **CD-3R3b.** While the answer to the pictures is awaited, a change made elsewhere is only noted. When the answer comes, the window
  opens if what is stored is this very sign-in, or nothing; it asks for "Continue" if another sign-in is stored.
- **CD-3R3c.** The answer "nobody is signed in" no longer removes anything from the place of the remembered child. A child still
  remembered there is closed by a note beside it and taken away at the next start.

## Things that work differently because of it

- The note `{ left: … }` stays in that place until the next sign-in is written over it. Until then each start of the child's page tells
  the server once more to end that one sign-in.
- A page that starts handles every note it finds, not only the first (found by C12 on the way).
- A note about a sign-in that a page does not show no longer disturbs that page.
- If the same child signs in again elsewhere while "I'm done" waits, the old window asks at once. Before, that depended on timing.

## Checks, all run by the builder

On `2eed32e` (same page code):
- `npm test` 679 passed, 0 failed; scope and publish checks passed.
- Browser files, first run: 27 of 31 passed, among them `child-done` with 71 steps. `lesson-print-real` did not run: there is no lessons folder in
  this copy. `queue-waits` and `queue-records` failed, see below. `worksheet` stopped at family sign-up because Chrome refused the passkey.
- Parent, operator and child removals: 121 of 122 noticed where expected, 8 controls passed (`removals-all.attempt1.log`).

On `83aca3c` or `089bf39` (tests corrected):
- `queue-records`, `queue-waits`, `worksheet` and `child-done` passed (`run2` logs).
- Queue removals: all 39 noticed where expected, 9 controls passed (`queue-removals.attempt1.log`; begun on `83aca3c`).
- The removal left over is noticed (`removals-one.attempt2.log`). An earlier step, C10, notices it before the one named.
- The other browser files and removals were not run again.

AIslop 0.16.1 over the files changed since main (`9826bd6`): product 100 (6 files), tests 96 (6 files; `child-done.e2e.mjs` is longer than
400 lines).

## Your recheck points

| Point | Check |
| --- | --- |
| Back and Forward, sibling and same child, before and after leaving the page | C9 "signs in in another window before I'm done is over" (4 steps) |
| Warning after reload online and offline, after Try again, on the grown-ups' page, and gone when it is no longer so | C13 (2 steps) |
| "Continue" before and after the answer to the pictures, both children; another child in a third window | C14 (5 steps) |
| Late "nobody is signed in" with late storage, both children; a sign-in that ended elsewhere | C9 (3 steps) |

The steps of C9 with Back and Forward check that the waiting answer is saved once. The C14 steps about the order of "Continue" have no waiting answer.

## Failures on the way, kept

- `round-on-5119420/`: 11 of 16 new removals noticed; five checks were missing or too weak. `families` still expected the note to be
  removed at once. The operator part of one control stopped at the passkey refusal. The builder stopped that round.
- `queue-waits` used a call of the page's code that no longer exists. `queue-records` put an old sign-in's cookie back into the browser
  without tapping pictures; the note now keeps such a sign-in closed. Both tests were changed, not the page.
- `on-the-way/child-done-natural-storage-delay.log`: with storage events suppressed but reads left alone, a window read a newer sign-in late without any
  simulation. With no server it showed "You are signed out". The test now waits until the window has read it.
- Earlier failed runs of the new steps were caused by faults in the steps, by the missing handling of several notes, and by the timing
  named above. Not all of those logs were kept.
- The builder committed the two queue tests (`83aca3c`) and one expected name in `tests/parent-idle-removals.mjs` (`089bf39`) in this copy while the long
  removals run was still going. That run had already loaded its own list, so its result for that removal is the old expectation's.
- Codex ran Chrome from 06:07:18 to 06:07:32 during the removals (room #1018). No failure is linked to it.

## Not shown, and limits

- Slow, lost and late replies, refused storage and late reads are made in the page. The reloads, Back and Forward and the full storage are real.
- If nothing at all can be noted, a reload loses the warning too, because then nothing says that anybody signed out.
- If a browser refuses every note that other windows see, another window can go on with the lesson while there is no server.
- While the server does not answer at all, the page says "One moment…", or "Loading…" after a reload, without a time limit.
- The cause of the passkey refusals is not known.
