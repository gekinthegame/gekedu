# L5a, server side: games in the library

Candidate: branch `games-l5`, commit `9b1829481a0db339679ca04346c9514e625d07cf`. Base for the diff: `702c3ec` (the accepted design). What was built, and where it differs from the design: `docs/LESSON_FORMAT_L5.md`, section 12.

## Results

| Check | Result |
| --- | --- |
| `npm test` | 701 passed, 0 failed (`npm-test.log`; 22 of them are new, in `tests/unit/games.test.mjs`) |
| `check:scope`, `check:publish` | pass |
| `npm run test:games-removals` | 74 of 74 noticed, 2 controls pass (`removals.log`) |
| `tests/lessons-library-removals.mjs` | first run: one entry no longer found its line, because the line was indented further (`attempt1`); entry corrected, then 42 of 42 (`attempt2`) |
| AIslop | product 96, tests 95 (`scan-product.txt`, `scan-tests.txt`). Remaining: one file and one function over the length limits in each, and one test id taken for a project id |

`npm test`, the two checks, the scans and the 74 removals ran before the last commit, which changes only `tests/lessons-library-removals.mjs`.

While the 74 removals were being written, a first run left three unnoticed: one list entry was wrong, one test accepted the wrong refusal, and one early check in the offer route was a double of the write's own condition and was taken out.

## Not checked

- **No browser run.** `site/js/lessons.js` and `site/js/ui.js` changed only in the sentences for new refusals. No page shows games yet; those pages are a part of their own.
- Nothing can write a finished preview until L5b. The tests put that row straight into the database.
- A child's sitting, and everything about serving a file, is L5b and L5c.

## Please look hardest at

1. `lessons.js`, the release of a lesson with a game: binding and release in one step, and what happens when the game is withdrawn meanwhile.
2. Whether a parent may give the lesson without a game and turn a game off later. The design did not name this.
3. The stricter rule for an offered version: it must list every item type and role of the lesson's pin, used or not.
4. The size limits (300 files, 12 MB, 40 MB), which are mine.
