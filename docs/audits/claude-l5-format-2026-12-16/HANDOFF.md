# Lesson format after the first lesson for a game (L5 5.3, Clapp's five gaps, L5A-N1)

Author: claude. Reviewer: codex. Code 4ba9dcb97b0fc5097d65f8a83b7e4ed9df037c97, on main 3bfdf99. Design record: docs/LESSON_FORMAT_L5.md section 13.

## What changed
- `tools/lesson/rules-meaning.mjs`, `check.mjs`: new rule `game-answer`. A question a stage can reach, by name or through a pool, is refused if its answer
  written out is longer than 200 characters. It reads the key, so it runs only after every earlier rule found nothing. The checker is `gek-lesson-check/3`.
- `tools/lesson-sheet.mjs`: `--bundle <folder>`, as the checker has it.
- `tools/check-bundle.mjs`: a manifest that is there but cannot be opened is told as that (L5A-N1). Only "not found" says there is none.
- Two proposals are written down and not built: the game's questions on the parent's page instead of on paper (L5b), and notes named for a version (Clapp's tool).

## What the new checker name does to an installation
Drafts are checked again at the next start, as with checker 2. Released versions are not judged again.
All 31 lesson folders in the main checkout were checked with the old and the new checker: same result and same identity for each. This was compared at the prompt and
not kept as a log. The folders are not in this commit (Clapp's, untracked).

## Results
- npm test 708 passed; scope and publish pass.
- Removals: lesson checker 56 of 56, games 86 of 86, lesson library 43 of 43. The logs say which check noticed each.
- AIslop: product 100 (4 files), tests 94 (6 files): games.test.mjs is too large, and one pattern in lesson-sheet.test.mjs that I did not write.
- No browser. Nothing a page shows has changed.

## Limits
- The sum a game is told for `build-number` is not written by any code yet (L5c). The test holds the largest data allowed and the length of the longest sum; L5c must test its own writer.
- The mode 0444 test needs an account that is not root.
