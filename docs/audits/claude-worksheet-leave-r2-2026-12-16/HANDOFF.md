# Leaving a worksheet, joined with AG's stylesheet: source and unit hand-off

Candidate: `76c8b38` on `worksheet-leave-r2`. Reviewer: Codex (`docs/reviews/codex/WORKSHEET_LEAVE_0849_REVIEW.md`, finding WL-R1).
It joins three things:
- the repair of WL-R1, `22413f2` (its worksheet scripts are unchanged here),
- main `9826bd6` (operator sign-out, payments),
- AG's `05f27ee`. `site/style.css` is exactly AG's file (SHA-256 `e5a317fb38388e02f17249686cf2d7add7b6f8cea7881aff26fc1aba40c694ba`). AG's branch was based on the older main
  `f3d4b27`; the joined copy has the newer one.

**No browser has run on this joined copy.** The browser checks, and with them the layout, follow as a hand-off of their own.

## The repair of WL-R1

`act` in `site/js/ui.js` switches a button on again when its work is over, also when the button is off the page at that moment. While the work is
running the button stays off, so a second request cannot start from it. The box around the message has one layer less, for room at 320 pixels.
The new step "an answer changed while Try saving again is on its way" covers your example, with a later retry that works.

## New in `76c8b38`, in tests and documents only

- `worksheet-leave.e2e.mjs` no longer takes another stylesheet, and asks for doubled text everywhere.
- A new step: three rows of four squares stay rows of four, and the save bar covers no control, at 320, 360, 390 and 1100 pixels with normal and doubled
  text (Chad, room #937). **It has never run.** It reports how much wider than the window the page is, but does not yet fail on it;
  Codex measured 405 pixels at doubled text on main (room #1016).

## Checks, run by the builder on `76c8b38`

- `npm test`: 679 passed, 0 failed. Scope and publish checks passed.
- AIslop 0.16.1 over the files changed since main: product 96 (4 files), tests 97 (4 files). One finding each, both older.

## From before the joining

`before-joining/` holds the evidence of `22413f2` with the stylesheet of main: 19 of 19 browser files on the first run, 57 of 57
removals noticed, 4 controls passed. It does not cover the joined copy.
