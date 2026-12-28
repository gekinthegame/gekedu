# Kindergarten Math Map 4, lessons 1–3 and 6: Freeze 2

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the return in room message #3608
(report `docs/reviews/chad/GK_MATH_M4_3598_REVIEW.md`). Freeze 1 (`claude-gk-math-m4-batch-1`,
SHA256SUMS `976290059511…`) is untouched. Staged drafts only: nothing is installed, pinned, merged or pushed.
Every lesson still has `game: null` and `stages: []`.

## Lesson identities (from the checker output in `evidence/lesson-check-*.txt`)

| Lesson | Identity |
| --- | --- |
| grade-k/math/m4-l01 | `2b39f66d377b134fa7c15b04456cafa53e4a37fa630a29ff2148d530421e6025` |
| grade-k/math/m4-l02 | `51e4f5298d4dc1df60b9937e49e395bec500aeda24fab416b46dd3e30cec01ca` |
| grade-k/math/m4-l03 | `3d6691cf583fa1446d9ddd3b17bef06a3d4501e9ea05e285cd8e2cc065203b58` |
| grade-k/math/m4-l06 | `40d380d94b28a0a9cfc4f3838ea702c9a4497d0ba9cfdc51fc08e5942b542687` |

## Findings and what changed

**K4-0, records match the passed scope (#3565).** `scopecheck.py` (in this folder) compares each lesson's
title, skill and prerequisites with `claude-gk-math-scope-freeze-2`. Freeze 1 had 8 differences; this freeze has 0.

- L01: title "What Can We Measure? Length, Volume and Weight"; prerequisites `[]`; the "before you start" line
  about comparing groups is removed.
- L02: title "Longer, Heavier, Holds More: Comparing Two Objects"; skill `gk.math.m.compare_directly`.
- L03: title "How Many Blocks Long? Measuring a Fossil End to End"; skill `gk.math.m.length_nonstandard_units`.
  The story, worked examples and about half the questions now use blocks and fossils to match the title.
- L06: title "Sort the Dig Tray: Sorting, Counting and Comparing Groups"; prerequisites NSO.1.4 and GR.1.2;
  the "before you start" list now names comparing two groups and telling the four shapes apart.

**K4-1, L01.** The question is now "Which of these tells about the length, weight or volume of …?". "How bumpy"
(gp3) and "How spotty" (c-can-5) are replaced by color and "how pretty". Teaching idea 6 now says the lesson looks
for three things to measure, in place of saying other things "are not measured".

**K4-2, L02.** Every pouring question and worked example 3 now pours into an *empty* second container. Teaching
idea 6 and the chart teach the empty start and the "filled just to the top, nothing left over: they hold the same"
case before any question uses it. The nest in ip7 is a pot. The apply task's key accepts "weigh the same" and "hold
the same", and asks for the empty second cup. The first questions of the length and weight pools no longer repeat
worked examples 1 and 2 (now claw/twig and rock/twig). The common starting end, hefting, reverse comparisons and
whole sentences are kept.

**K4-3, L03.** The 21 length prompts and the gp1 hint no longer contain a legend square; the only ■ marks in a
question are the row to count. The legend stays in teaching idea 7 and the parent notes, with "count only the marks
in the row". In the right-way pool Trixie and Rex each measure correctly and incorrectly (right way: Rex twice,
Trixie once; each mistake: mixed), and the two worksheet items are swapped the same way. The apply task now has the
adult lay a row of units, 20 or fewer, and cut a paper strip exactly that long, three times; the child measures the
strips. "Closest number" is gone from the task and the notes, and the key checks the count against the adult's number.

**K4-6, L06.** The apply task is now the shape sort: 2 circles, 3 triangles and 4 rectangles in mixed sizes and
colors; sort by shape, say the rule, count, compare, report. Materials are in "before you start" and the parent
notes; the key lists the expected counts, most and fewest. Reporting is the same in the prompt, the key and the
notes: say it, and write the numerals or draw dots. The child's free-choice sort of real things (up to 20) moved to
the extension. Four displayed sets that totalled 22–24 now total 20, so nothing shown is above the 20 cap.
The questions still have no shape pictures; that waits for a shape figure kind (#3586).

**Entry wording.** "Tap the number" is removed from every number-entry prompt (L03 and L06), and the coverage notes
say "enters". No "tap" remains in any of the four lesson files.

**Order.** No change, as no order-based return was made.

## Evidence in `evidence/`

- `lesson-check-m4-l0N.txt`: checker output, no problems.
- `rule-probe.txt`: 15 single shortcut rules per lesson; the highest mastery pass share is 3.3% (L02, first choice).
- `choice-balance.txt`: place of the right answer per pool.
- `gemma-m4-l0N.json/.txt`: Concierge resident pre-check (see the note at the end of this file).

Print files are generated in each lesson's `print/` folder with the shadow copy of the passed print-heading fix;
no browser capture has been made.

## Not in this freeze

Lessons 4 and 5 (shapes) wait for a shape figure kind. Game pins and stages wait for a passed `k-*` bundle.

## Gemma resident pre-check (auditor, one lesson at a time)

- L01: blind probe 4 of 8 (chance 2.67), flags the can-measure pool. The probe shows questions in file order, where
  the right place cycles 1-2-3; draws are shuffled (Chad #3608), and the first-choice rule passes 0.6% of mastery sets.
  Rubric: no flags.
- L02: blind probe 1 of 8, no flags. Rubric: no flags.
- L03: blind probe 2 of 8 (chance 2.0), no flags. Rubric flags ext1 because "one thing" to measure is not named;
  the child picks any object, which is intended.
- L06: blind probe inconclusive (the model answered with choice words, not ids). Rubric flags the ext1 sample
  "4 big and 5 little" as contradicting 2 + 3 + 4; both total 9 shapes, so there is no contradiction.
