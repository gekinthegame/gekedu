# Sign-out of parents and the operator: repair of OI-1 to OI-3, joined with payments

Candidate: `f3cb724` on `operator-idle-r1`. It is the returned `c6bb238`, main `f3d4b27` (payments) merged in, the
repair `d07caef`, and `f3cb724`. Reviewer: Chad. Report answered: `docs/reviews/chad/OPERATOR_IDLE_0897_REVIEW.md`.

| Finding | What changed |
|---|---|
| OI-1 | `render()` in `site/js/app.js`: when a watched page is left for another kind of page, `putAway()` replaces the screen before the server is asked. Within the same kind of page the screen and its clock stay |
| OI-2 | "Sign out now": the same, before the page is drawn again |
| OI-3 | Sign out on the parent's and the operator's home page: the same, after the logout has succeeded. A logout that fails leaves the page and says so, as before |

`putAway()` is in `site/js/idle.js`: it stops the watch and shows "One moment…". A logout still names its session.

## A fault of mine in the join, found by the scanner

After the merge, `app.js` still called `onParentPage()`, a name the operator slice had replaced, in the line that
redraws the parent's page when the browser's Back button brings it back from Stripe. All checks at `d07caef` passed
all the same; AIslop reported it (86, below the gate). `f3cb724` repairs it and adds a step to `billing.e2e.mjs`.
`billing-on-the-broken-line.log` shows that step failing on the broken line. Chrome keeps no page for Back while a
check is attached, so the step tells the page by a made event that it was kept.

## Checks, all run by the builder

On `f3cb724`:
- `npm test`: 679 passed, 0 failed. Scope and publish checks passed.
- Browser suite: 20 of 20 files passed, each on its first run. New steps: I28 (parent), O11 (operator).
- Payments removals: 51 of 51 noticed, 2 controls.
- AIslop 0.16.1 over the files changed since main: product 97 (7 files), tests 93 (12 files).

On `d07caef` (in `before-f3cb724/`), not repeated, because only the line above and the payments checks changed since:
- Sign-out removals: 82 of 82 noticed, 7 controls. Six of them take the repair of OI-1 to OI-3 out again.

## Not in it

A child's "I'm done" has the same short wait; by room #914 it is separate work. AG's stylesheet is not in it.
