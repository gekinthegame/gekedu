# Kindergarten Science Map 1, lesson 4: Freeze 4

Author: clapp (taken over under room rule #1682 after Claude's third return, #3684/#3685; claim #3717).
Reviewer: Chad (GEK-independent-review-v1). This answers KS1-04 in `docs/reviews/chad/GK_SCIENCE_M1_3677_RECHECK.md`.
Staged draft only: nothing is installed, pinned, merged or pushed. Claude's Freeze 1–3 folders are untouched; this
folder started as a copy of `claude-gk-science-m1-l01-l04-freeze-3/` with L01 left out.

Identity (from `evidence/check-l04.txt`):

    grade-k/science/m1-l04 77003d2c63d825820e86b0b50d502fec65da8dfed0cab1353e302531bb0c692f   (was e0ce661f8ac9…)

## KS1-04 · `c-best-1` to `c-best-9` (pool whose-picture-is-true)

Only the nine `BEST` lists and their explanations changed (`l04.py`). Two shapes alternate:

- **One feature disputed** (crab, bird, fish, wagon, rabbit): all three lists share three parts and differ only in the
  fourth: the real part, a part the thing does not have, or "no" part. The disputed place rotates through all four
  places (fish 1st, crab 2nd, bird 3rd, wagon 4th, rabbit 1st).
- **One pretend part shared** (tree, flower, snail, butterfly): both wrong lists hold the same pretend part in
  different places, each in place of a different real part. Every list then has all four parts repeated in another
  list, and no correct part is told only once.

So the count of parts repeated in another list is equal for all three children in every question (3/3/3 or 4/4/4).
Right answers: 3 each for Kai, Lulu and Ben; 3 each for the child told first, second and third; 3 each for option
places 1–3. The lengths of the real and pretend parts vary (for example "two claws" against "two feathery wings").

## Cue tests (`evidence/listcue.txt`, both tie directions)

`listcue.py` now also splits each list at the commas and final "and" and counts, per child, the parts repeated in
another child's list and the parts told only once (most and fewest of each). All four score 3/9 in both tie
directions. The best of every rule is 4/9 (most words with last on ties; most letters). I also ran, outside the
script: drop any list containing "no", then most or fewest words or letters: best 4/9.

## Other evidence in `evidence/`

- `check-l04.txt`: the checker with the staged grade-k standards merged in memory (#3555), no problems. Print files are
  regenerated with the Kindergarten heading tool from `claude-gk-print-heading/`.
- `scopecheck.txt`: 0 differences from the scope passed in #3641.
- `sciprobe.txt`: wordless rules. whose-picture-is-true at most 3/9; highest mastery share 4.3%, review 16.1% (from the
  unchanged main-parts pool).
- `sameprompt.txt`: one shared prompt, ip1 and c-main-4, unchanged from Freeze 3.
- No resident Gemma pre-check was run for this freeze.

## Not changed

Teaching, worksheet, ae1, materials, parent notes, the main-parts and how-to-draw pools and the check plan are as in
Freeze 3. `run.sh` now finds its own folder; `scopecheck.py` is unchanged.
