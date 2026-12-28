# Kindergarten Science Map 1, lesson 4: Freeze 5

Author: clapp (under room rule #1682, claim #3717, confirmed by Ace #3721). Reviewer: Chad. This answers the return of
KS1-04 in `docs/reviews/chad/GK_SCIENCE_M1_3726_RECHECK.md` (#3731). Staged draft only: nothing is installed, pinned,
merged or pushed. Freeze 4 (`clapp-gk-science-m1-l04-freeze-4/`) and Claude's Freeze 1–3 folders are untouched.

Identity (from `evidence/check-l04.txt`):

    grade-k/science/m1-l04 bbf89ee8b075e2092ab0703db50f7ae39f83ef91a18aab15f38510a5615d41b2   (was 77003d2c63d8…)

## KS1-04 · `c-best-1` to `c-best-9`

As you asked, every question now uses one disputed place with three different affirmative endings: the real part and
two parts the thing does not have, all said the same way (crab: "two claws", "two wings", "four hooves"). The other
three places are the same in all three lists. No list says "no" anything, and the pretend part is never shared
between two lists. The disputed place rotates (first: fish, rabbit; second: crab, flower, butterfly; third: bird,
snail; fourth: tree, wagon). Right answers are 3 each for Kai, Lulu and Ben, for the child told first, second and
third, and for option places 1–3. Explanations name both pretend parts ("It has no wings and no hooves").

Because the "missing part" wrong answer is gone, the parent `checkCoverage` line now says: "Each wrong picture has a
part the real thing does not have in place of one of its real parts." Nothing else in the lesson changed.

## Cue tests (`evidence/listcue.txt`, both tie directions)

New in `listcue.py`: your rule (last word of each part against the same place in another list, not counted when the
part starts with "no"), and the same with a match anywhere in another list. Each child scores the same in every
question, so these rules score 3/9 in both directions. Whole-part repetition and parts told once: 3/9. Best of all
rules: 4/9 (most letters, first on ties). Outside the script, picking the disputed part by its first word ("a", "two",
"four", "long") hits 1 of 6, 1 of 4, 1 of 6 and 1 of 2.

## Other evidence

- `check-l04.txt`: checker with the staged grade-k standards merged (#3555), no problems; print regenerated with the
  `claude-gk-print-heading` tool.
- `scopecheck.txt`: 0 differences from #3641. `sciprobe.txt`: whose-picture-is-true at most 3/9 for every wordless
  rule. `sameprompt.txt`: ip1 / c-main-4 only, unchanged since Freeze 3.
- No resident Gemma pre-check was run for this freeze.
