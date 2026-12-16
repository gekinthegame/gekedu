# "I'm done", repaired: CD-1, CD-2 and CD-3

Candidate: `de1e3c4` on `child-done-r1`, on top of the returned `422b16a` and its evidence. Reviewer: Chad
(`docs/reviews/chad/CHILD_DONE_0944_REVIEW.md`, rooms #947 to #952). Design: `docs/PARENT_IDLE_SIGN_OUT.md`, the
paragraph before section 6 and checks C1 to C10.

## What changed

- **At the tap** (`signOut`, `site/js/lesson-home.js`) the sign-in is noted and the child's page is replaced by "One
  moment…", before what is waiting is sent. Nothing is left to press (CD-1, CD-2).
- **Back and other addresses** draw nothing until the sign-out is over; it then draws what the address names
  (`childIsLeaving`, used by `render` in `site/js/app.js`).
- **The end of it does not depend on the screen.** The reply to the sign-out is used whatever is showing, and a send of
  waiting answers that was stopped by a change of screen does not stop the sign-out. The queue is not changed.
- **A reload or a closed page on the way** leaves the note "signed out here", so the next load ends the sign-in. Waiting
  answers stay under the child's name.
- **Only the sign-in of the tap** is ended, forgotten in storage, noted as signed out, and cleared from the page. Each is
  compared by its id, so the same child signing in again counts as a newer sign-in. If there is one, the old window shows
  "Someone else is signed in now" and waits for "Continue" (CD-3). That screen moved from `app.js` to `ui.js`; it is
  now given `render` and is otherwise unchanged.
- **If neither the server nor this computer could take note**, the same page comes back with the same message. If the
  address changed meanwhile, the page of that address opens instead, without that message.

## Checks, all run by the builder on `de1e3c4`, each on its first run (`round.txt`)

- `npm test`: 679 passed, 0 failed. Scope and publish checks passed.
- 28 of 28 browser files: the 21 of the suite and the 7 of the queue. `child-done.e2e.mjs` has 25 steps.
- Removals: 96 of 96 noticed with 8 controls (14 are about this change); all queue removals noticed. One queue removal was
  pointed at the new line that does the same thing.
- AIslop 0.16.1 over the files changed since `422b16a`: product 100 (5 files), tests 100 (3 files).

Before the commit, the new checks failed three times while they were being written: one used up the questions of
Learn, one released a reply before that reply was held, and one removal was noticed by C9 where C7 was expected. All
three were faults of the checks; the page's code was not changed for them. Those logs were not kept.

## Not shown

- Slow, lost and failed requests are made in the page, not by a real network.
- C7 stops the page's storage notices from the start. C10 sends the page a made-up notice, and the note of a reload
  that did not happen (C8) uses a made-up `pagehide`. The reload in C5 is real.
- While the server does not answer at all, the page says "One moment…" without a time limit. A reload then ends the
  sign-in as above.
- Offline "Keep going" after the sign-out was not repeated as Chad did it. What it needs, the remembered sign-in, is
  checked to be gone.
- A sign-in kept without an id (from a much older page) is handled in the code and has no check of its own.
