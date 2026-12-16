# "I'm done": the child's page goes at once

Candidate: `422b16a` on `child-done`, on top of the accepted `f3cb724` and its evidence. Main `9826bd6` has the same
files as that base. Reviewer: Chad (room #940, cases from #914). Design: `docs/PARENT_IDLE_SIGN_OUT.md`, the
paragraph before section 6 and checks C1 to C3.

## What changed

- `signOut` in `site/js/lesson-home.js` shows "One moment…" after the sign-in has been ended and before the page asks
  who is there. This covers a logout the server confirmed and one that only this computer could note. If neither
  worked it returns before that, as before: the page stays and says that signing out did not work.
- "One moment…" is now `showWait()` in `site/js/ui.js`, used by `putAway()` as well. The grown-ups' behaviour is the same.
- Waiting answers are sent first and kept as before; that code is not changed. A child's page still has no time limit.

## Checks, all run by the builder on `422b16a`

- `npm test`: 679 passed, 0 failed. Scope and publish checks passed.
- Browser suite: 21 of 21 files passed, each on its first run. New: `child-done.e2e.mjs`, 3 steps. X10
  (`families.e2e.mjs`) and the late replies are among the rest.
- Removals: 85 of 85 noticed, 8 controls (`removals-all.attempt1.log`). Three are new, one for each of C1 to C3.
- AIslop 0.16.1 over the files changed: product 100 (3 files), tests 100 (2 files).

The first runs (`child-done.attempt1.log`, `removals-child.attempt1.log`, `families.run1.log`, `late-replies.run1.log`)
were made just before the commit, on the same files, and some of them beside Chad's run. The full round came after it
and ran partly beside Codex's.

## Not shown

The slow and failed answers are made in the page, not by a real network. C3 does not queue an answer; that waiting
answers are kept through an offline sign-out is shown in `families.e2e.mjs`.
