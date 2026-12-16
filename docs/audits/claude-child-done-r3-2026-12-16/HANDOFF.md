# "I'm done", third repair: CD-1R2, CD-2R2 and CD-3R2

Candidate: `fb6ca10` on `child-done-r3`, on top of the returned `5415fc5` and its evidence. The page's code is the one of
`39a9508`; the commit after it changes only files in `tests/`. Reviewer: Chad
(`docs/reviews/chad/CHILD_DONE_0971_RECHECK.md`). Design: `docs/PARENT_IDLE_SIGN_OUT.md`, before section 6 and checks C1 to C15.

## What changed

- **CD-2R2.** The note is written at the tap, before anything is waited for. It normally replaces the remembered child in its
  own place (`gek_identity_v1` becomes `{ left: session }`), which is shorter, so it fits when storage is full. If that is refused, the
  separate key is used, then a note for this window only.
- **CD-1R2.** A start that finds a note forgets the sign-in it names before it tells the server, and offers nothing to keep
  going with. If nothing could be noted for other windows, the page says that the lesson is still on this computer and to get a grown-up
  before anyone else uses it.
- **CD-3R2.** After "I'm done", on the direct path and after a reload, a child who is signed in by then is never opened
  without "Continue", also when storage does not name that child yet. Nothing is stored or sent before "Continue".
- **Found by the builder on the way (room #985).** An old window could remove a newer sign-in from storage. It took its own note
  away from the place where the newer sign-in already stood, because it still read the old value. It no longer removes anything
  there; the place is cleared when the server says that nobody is signed in.

## Checks, all run by the builder

On `39a9508` (folder of this file, `round.txt`):
- `npm test` 679 passed, 0 failed; scope and publish checks passed.
- 27 of 28 browser files on the first run. `curriculum` stopped at family sign-up because Chrome refused the passkey
  (`suite-curriculum.run1.log`).
- Parent, operator and child removals: 108 of 112 noticed where expected, 8 controls passed (`removals-all.attempt1.log`).

On `fb6ca10`:
- `child-done` 58 steps passed (`suite-child-done.final.log`); `curriculum` alone passed (`suite-curriculum.run2.log`); `npm test` 679
  passed (`npm-test.final.log`).
- The four removals left over: all noticed (`removals-four.attempt2.log`). Two had no check that needed them; each has one now.
  Two were stopped by an earlier check than the one named.
- Queue removals: all 39 noticed where expected, every control passed (`queue-removals.attempt1.log`).
- The other 26 browser files and 108 removals were not run again on `fb6ca10`.
- AIslop 0.16.1 over the files changed since main (`9826bd6`): product 100 (6 files), tests 96 (5 files; `child-done.e2e.mjs`
  is longer than 400 lines).

## Failures on the way, kept

- `round-on-4ae20d5/`: the first full round. `child-done` failed once at C7: the newer sign-in was gone from storage. That is the
  fault above. A check that freezes what the old window reads fails without the repair and passes with it.
  That a delay between windows caused the one failure seen is a conclusion from the code; the delay itself was not measured.
- In the same round `worksheet-two-screens` stopped at the same passkey refusal; it passed in the round on `39a9508`. The cause
  of these refusals is not known.
- Five removals were not noticed in that round. One line was redundant and was taken out; the other expectations or checks were corrected
  (`removals-after-it.attempt1` to `3.log`).
- The builder stopped the queue removals twice before their end, because the candidate was about to change. The output of the second
  stopped run was overwritten by the complete one.
- Faults in new checks while they were written were corrected; not every log of those was kept.

## Not shown, and limits

- Slow, lost and failed requests, refused storage and late storage are made in the page. The reloads and the full storage are real.
- If a browser refuses every way of noting the sign-out, another window, or this one opened anew, can go on with the
  lesson while there is no server. The page warns of it; it cannot prevent it.
- While the server does not answer at all, the page says "One moment…", or "Loading…" after a reload, without a time limit.
- A sign-in kept without an id (from a much older page) is handled in the code and has no check of its own.
