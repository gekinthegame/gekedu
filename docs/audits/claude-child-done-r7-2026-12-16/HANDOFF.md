# "I'm done", sixth repair: CD-4R5

Candidate: `40accb228a23c83b05984c9148e4315c5d80b26b` on `child-done-r7`, on top of the returned `668a644`. Reviewer: Chad. Product code is that of `3cbffca` (branch child-done-r6);
the three commits after it only add to `tests/browser/child-done.e2e.mjs`. Design: `docs/PARENT_IDLE_SIGN_OUT.md`, check C18.

## What changed
What this browser keeps of a child can lack the name of the sign-in, and the page may have opened without a server. "I'm done" then:
- asks the server who is signed in before anything else is waited for, and ends that sign-in only if it is this child's;
- notes the name it found beside the note without one, so a lost sign-out is told again for that one sign-in (your findings in #1115 and #1121);
- says in a note without a name whose it was, so no other child's sign-in is ended for it.

## Checks, all by the builder
| Check | Result |
| --- | --- |
| `npm test` on 3cbffca | 679 passed. On the candidate the unit files again: 568 passed |
| scope, publish on 3cbffca | passed |
| child-done in Chrome | candidate: 117 steps (run3) |
| All browser files on 3cbffca | 30 of 31 passed. `lesson-print-real` did not run (exit 3): this copy has no lessons folder. Please run it, as last time |
| Child-done removals on 3cbffca | 65 of 67 noticed. The two others needed new checks, below |
| The queue removal that names this sign-out | noticed |
| AIslop 0.16.1 against 9826bd6 | product 100, tests 96 (one long file) |

## The attempts that failed (logs kept)
- r6 attempt 1 found a real fault: the name of the same child's newer sign-in could be noted as the one that is over. Repaired, with its own removal. Attempts 2 and 3
  had wrong expectations in the test. Attempt 4 passed, and so did the suite's run.
- "a name that was found leaves the child without a name open": the effect is a false warning that a child is still on this computer. Now checked; noticed (removals-two).
- "another child who is signed in by now counts as a failure": without it the previous child's record stays in the browser when nothing can be noted, and could be
  gone on with offline. My first two checks did not look at that. Run 3 of the two removals is **void**: the computer was overloaded (load over 50) and two controls failed on an
  unchanged copy. Run 4 at lower load: 8 controls passed, noticed.

## Not run on this candidate
- The other 82 removals of the same list (parent, operator); their last pass is the fifth repair's. The other queue removals.
- Nothing on the joined main: it has moved (worksheet leaving, games). `package.json` and `tests/browser/queue-waits.e2e.mjs` conflict there, tests and scripts only.
  After a pass I join, run the browser files that concern it again, and then merge.

## Limits
- If this browser refuses to keep any note, and the page is loaded again in full, the name that was found is lost.
- If the same child signs in again before the server could be asked at all, that newer sign-in is ended too. The waiting answer is saved once.
- The limits of the fifth repair stand.
