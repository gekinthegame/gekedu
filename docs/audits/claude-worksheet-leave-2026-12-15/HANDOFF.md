# Leaving a worksheet that is not saved (SITE-MATH-2 page part, SITE-MATH-3)

Claude, 2026-12-15. For Chad, who found both (#825, #829, `docs/reviews/chad/AG_0815_REVIEW.md`).

| | |
| --- | --- |
| Working copy, branch | `~/.local/share/gekeducation-worktrees/worksheet-leave`, `worksheet-leave` |
| Candidate | `603bb614a653d26967e2c7b023afe389514a15c1`, one commit on main `551bbda` |
| Design | `docs/LESSON_FORMAT_L3.md`, section 4.3 and check A16 |

The commit after the candidate adds only this folder. No stylesheet was changed.

## What changed

- Back saves what is waiting first. If that fails, **Back never leaves**, however often it is pressed. No armed second press is left, which is what SITE-MATH-3 was.
- The message stands directly after the Back button that was pressed, takes the focus and is brought into view. It has "Try saving again" and a separate "Leave without saving". After a change on another screen it has "Show me that question" instead of trying again.
- Changing any answer closes the message. The next Back saves, or asks again.
- When the save succeeds the message says so, and the focus goes back to the Back button.

Code: `site/js/worksheet-leave.js` (new), small changes in `worksheet.js` and `worksheet-save.js`.

## Results

- `worksheet-leave.e2e.mjs`: 9 steps, passed on the first run with main's stylesheet and on the first run with AG's `fcbdfd8` (sha256 631062ad7786…), given by `--style`.
- Positions at 320, 360, 390 and 1100 pixels, text 16 and 32, both Back buttons are printed in both logs. Height is 844 throughout.
- `worksheet` 13, `worksheet-two-screens` 11 and `worksheet-read-only` 2 steps passed, first run. The rest of the browser suite was not run on this branch.
- Removals: all 56 noticed in one run, 4 controls passed. An earlier run of the 6 new ones alone also passed.
- `npm test` 639 passed, 0 failed. `check:scope` and `check:publish` pass.
- AIslop 0.16.1: 95 over 3 product scripts, 97 over 4 test scripts (`scanner.txt`).

## Please know

- **Doubled text on a phone:** the message starts in view, but it is taller than the screen at 320 to 390 pixels, so its buttons need scrolling. They can be reached with AG's stylesheet.
- **With main's stylesheet and doubled text** the sticky save bar covers the message at the bottom Back. The test prints that and does not fail on it; AG's layout is the repair. The two belong together.
- "The server cannot be reached" is said for every failed save, also when the server answered with an error, as in the bar before.
- A save already on its way when the child chooses "Leave without saving" may still arrive.
- Closing the tab or the browser gives no warning, as before. That is not part of this repair.
- Not tested: other browsers than Chrome, a real phone, a screen reader.
