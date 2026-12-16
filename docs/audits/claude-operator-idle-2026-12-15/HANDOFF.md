# The operator's sign-out after a time without use

Candidate: `c6bb238` on `operator-idle`, from main `8ed045d`. Reviewer: Chad (room #894).
Design: `docs/PARENT_IDLE_SIGN_OUT.md`, section 6 and checks O1 to O10. The parent decided on 2026-12-15 that the
operator's page follows the parents' rule: 15 minutes, with a warning in the last one.

## What changed

- Server: `endsIdle(role)` covers the parent and the operator. `POST /api/operator/active` is new. `GET /api/session`
  gains `operatorSessionId` and `operatorIdle`. The replies that sign the operator in carry `sessionId` and `idle`.
  No new migration.
- Page: `site/js/idle.js` serves both kinds, with separate notes in the browser for each. `wayIn` in `app.js` is the
  parent's guard, moved out so that the operator's page uses the same one. The operator's sign-out names its sign-in.
- Recovery sign-ins and children's sign-ins are as before.

## Checks, all run by the builder

- `npm test`: 660 passed, 0 failed. Scope and publish checks passed.
- `operator-idle.e2e.mjs`: 5 steps. Attempt 1 failed by a fault of the check: the second tab was loaded before its
  clock was set. Attempts 2 to 4 passed, and the run in the suite.
- Removals: 76 of 76 noticed, 7 controls passed (`removals.attempt2.log`), on `187cdf1`. Attempt 1 was stopped by
  me after 49 to give Chrome back to AG, and part of it overlapped AG's runs; all 49 were noticed.
- Browser suite, 19 files: 17 passed on the first run. `auth` and `lesson` failed because their lists of what the
  browser keeps did not name the operator's note (an opaque id and a time). The lists were corrected in `c6bb238`,
  and both passed on the next run. That commit changes these two tests only, so the rest was not run again.
- AIslop 0.16.1 over the files changed since main: product 96 (6 files), tests 91 (9 files).

## Not shown

- Payments, accepted at `faf6f32`, is not in this candidate. Both change `app.js`, `operator-view.js` and
  some test lists, so they will be joined and tested again after this review.
- No real waiting of 15 minutes: the clocks are moved. No screen reader was used.
