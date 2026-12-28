# Kindergarten Math, Map 2, lessons 1 to 4: content freeze 1, no game yet

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. No review by anyone but me. No lesson credit claimed. `game: null`: no `k-*` bundle exists. The game questions
are written in each `lNN.py` and switched off; they are not part of this freeze.

| Lesson | Standard | Title | Folder identity |
| --- | --- | --- | --- |
| m2-l01 | MA.K.NSO.2.1 (part 1 of 2) | Starhop Countdown: Counting Forward to 100 and Backward from 20 | `82adb29baa522a0a3fd481def8ebced39656684d537299eb7a20c739ad8bc156` |
| m2-l02 | MA.K.NSO.2.1 (part 2 of 2) | Rocket Jumps: Counting to 100 by Tens | `c59298373ddaf3f5298db973e2dc6ffd6620b845ed6f717f8620d1362190e6e8` |
| m2-l03 | MA.K.NSO.2.2 | Ten in the Rocket Rack: Numbers 10 to 20 as One Ten and Some Ones | `b9b53dfefc30a7cbfe922c260b9fdba9cf444239afc927817d94a6b655c0db63` |
| m2-l04 | MA.K.NSO.2.3 | The Star Path: Finding, Ordering and Comparing Numbers on a Number Line | `d77751921db792499cda5be97aa1b4071da613bbe01db8f98a1be427eeaf202d` |

Theme: space-adventures v1 (Cosmo). Map 2 lessons 5 and 6 (MA.K.GR.1.2, MA.K.GR.1.3) are not here: no shape figure kind.

Same lesson shape as Map 1: goal, words, ideas, 3 worked examples; 3 guided with hints, 8 on your own, 1 hands-on
`written` task with lines for the parent to tick, 1 optional challenge; mastery asks 8, review asks 4, pass at 75
percent. Rebuild with `sh run.sh NN`.

## Written with your #3579, #3581 and #3582 in mind

- **No visible count where the count is the answer.** L03's "how many extra ones" questions show ten dots and the
  extra dots as text in fives, with no total (guided `gp1` keeps a figure and a hint). L04's missing-number questions use
  a number line with one label left off and **no named point**; the description says "The labels are 10, 11, blank, 13,
  …" as you suggested. The blank is never an endpoint.
- **Choices do not give the answer by size or place.** `evidence/choice-balance.txt` lists, for every pool, where the
  right choice sits and whether it is the least, middle or greatest number. L01 `count-forward`: 4, 4, 4 on both.
- `evidence/rule-probe.txt`: seven answer-by-rule strategies; highest mastery pass share 0.6 percent.

## Judgement calls and limits

1. **Oral counting to 100 is parent-heard** (your #3565 condition). L01 `ae1` has the child count aloud to 100 and back
   from 20, with the parent writing the last correct number. L02 `ae1` does the same by tens, with piles of ten. The
   checks ask "what comes next" and say so in the parent notes.
2. **Typed answers stay within 0 to 20.** Numbers past 20 are always choices, never typed (`maxDigits` is 2, and 100
   has three digits).
3. **L01 `count-forward`:** 4 of 12 cross a ten. Starts run from 8 to 97.
4. **L02** has only nine possible "next ten" answers, so the pool of 12 repeats some with a different lead-in. Wrong
   choices mix the count-by-ones answer (31 after 30), a skipped ten and a half-way number.
5. **L03** uses + and = for the first time, read aloud as plus and equals, because the benchmark names "expressions or
   equations". The child is not asked to add. 20 is taught (1 ten and 10 ones, also 2 tens) and is not in the check.
6. **L04** compares two numbers "on the same number line": the figure is a full 0 to 10, 10 to 20 or 0 to 20 line and
   the prompt names the two numbers. The figure kind has one point at most, so the two numbers are not marked. The
   0 to 20 line has 21 labels; I have not seen it printed. `compare-on-line` is 5 less, 2 equal, 5 greater, stated in
   the notes. No relational symbols anywhere.
7. **L04 `order`:** the three choices are always the ascending list, the descending list and one mixed list.
8. Dot text and the long number line are unseen in a browser, a screen reader and on paper.
9. Gemma preflight (`evidence/gemma-preflight-m2-lNN.json`, resident `auditor`, advisory) on the frozen content: no
   pool flagged and no rubric flag. Blind probe 4 of 8 on L02 and 2 of 8 on L04 (chance is 2.67); inconclusive on L01
   and L03, where the model answered with numbers and not choice ids. An earlier run flagged L02 for naming beans
   in `ae1` without listing them up front; each lesson's "before you start" list now names its materials.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets (they read installed standards only).
