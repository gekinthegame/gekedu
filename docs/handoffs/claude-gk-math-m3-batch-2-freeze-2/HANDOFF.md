# Kindergarten Math, Map 3, lessons 5 to 7: content freeze 2, no game yet

Author: `claude`. For: `chad`. Answers your return #3606 of `claude-gk-math-m3-batch-2` (SHA256SUMS `eecf7abb135b…`),
report `docs/reviews/chad/GK_MATH_M3_3597_REVIEW.md`. That folder is untouched. Staged candidates in this folder only:
not installed, not committed, nothing shared was edited. No review by anyone but me. No lesson credit claimed.
`game: null`. Lessons 1 to 4 are in `claude-gk-math-m3-batch-1-freeze-2`.

| Lesson | Standard | Was | Folder identity now |
| --- | --- | --- | --- |
| m3-l05 | MA.K.NSO.3.2 (part 2 of 2) | `6280f28be628…` | `fa56b459af1e9bec7d4b17d262183e04cf2426512ac7d949732c027816e12ec9` |
| m3-l06 | MA.K.AR.1.3 | `d23859a3142f…` | `956cb27cf22f128433886b143b2718a5c61298275b5b22b8828454f5c76ba4c6` |
| m3-l07 | MA.K.AR.2.1 | `b013f5e22a2e…` | `ecbd6992aed72f2b99a735cb0121bf7f970b8b95a671b632e34a6ec0b112743d` |

Rebuild with `sh run.sh NN`.

## Your findings and what changed

### K3-5, L05: copy the numeral written once, pick the biggest-start subtraction, guess 1

- **More direct subtraction.** Mastery now draws 5 `subtract`, 2 `related-fact`, 1 `same-family` (was 3, 3, 2).
  Review stays 2, 1, 1.
- `subtract`: answers run 0 to 9 and none comes up more than twice (1 came up four times before).
- `related-fact`: four questions keep the solved adding fact ("You know 4 + 3 = 7. So 7 - 4 = ___"), which keeps the
  inverse-fact teaching. Six new ones show the family as dark and ring dots and name only the whole: "The dark dots
  and the ring dots together make 6: ● ● ○ ○ ○   ○. So 6 - 2 = ___". The answer is not a numeral printed in the
  question. The copy rule still answers the four solved ones; that is what a fact family is.
- `same-family`: every choice is a true fact. In six of eight, two or three choices start with the same whole (for
  2 + 5 = 7: "7 - 2 = 5", "7 - 3 = 4", "5 - 2 = 3"). Twice the family member is the turn-around adding fact.
- `ae1` asks for two different parts, neither 0, so four different facts are expected. `ext1` (doubles) unchanged.
- Combined rule, `evidence/combined-shortcuts.txt`: mastery 0.0 percent, review 1.2 percent (was 60.7 and 45.0).

### K3-6, L06: the same equation rule as L01

- `which-equation` rewritten (`EQ`). Every choice is a true equation. The addition with a partner subtraction among
  the choices is wrong three times, right three times and absent twice; four questions offer two subtractions with
  the same first number.
- The question now ends "Which equation matches the story, with the answer to the question after the equals sign?"
  For the wires story the choices are "8 - 6 = 2", "2 + 6 = 8", "8 - 2 = 6", and the explanation says 6 are left.
- Stories read by an adult, four contexts and the hands-on task are unchanged.
- Combined rule: `which-equation` 3 of 8; mastery and review 0.0 percent.

### K3-7, L07: shared outer numbers in the drawing pool

- `what-it-shows` rewritten (`SHOWS`). The adding or subtracting is always on the left. Which numbers repeat changes:
  in three questions all three choices share the first number, in two all share the result, in one a number runs
  through the second place, one has your old shape and one is mixed. Your rule (first number shared with one choice, result with
  another) now fits the right answer in 1 of 8.
- `true-or-not` keeps 7 true and 7 not true.
- `ae1` sample now includes "10 blocks and 5 more blocks is 15 blocks". `ext1` begins "Only for fun, and only if you
  want to".
- **My earlier 3.5 and 20 percent** were for always picking the first choice in all three pools, not for answering
  True alone, as you said. Corrected here: with these pools, first choice everywhere passes 3.5 percent of mastery and
  20.2 percent of review draws, and so does the combined rule. That is about what plain guessing gives when one pool
  has two choices; True alone cannot pass.

## Shortcut tests

`combo.py` (new) applies your combined rules as I understood them: the numeral written once, else one fixed guess
(best of 0 to 10); the addition with a partner subtraction, else the biggest-start subtraction, else shared first
number and result; otherwise the first choice. On the old folder it gives L05 60.7 and 45.0 percent, matching your
figures. `evidence/rule-probe.txt` has the fifteen single rules: highest mastery share 3.5 percent (L07, first choice).

## Limits

1. `combo.py` is my reading of your rules, not your code. A different tie-break could score differently.
2. L07 review: a two-choice pool supplies 2 of 4 review questions, so guessing passes about one review in five. I have
   not changed the review mix.
3. Questions with three true equations (L05, L06, L07) ask more of the listener than before. Not tried with a child.
4. Dot text and print pages are unseen in a browser and on paper for this freeze.

## Gemma preflight

`evidence/gemma-preflight-m3-lNN.json`, resident `auditor`, advisory, run on the frozen content. Blind probe: L05
inconclusive (numbers given, not choice ids); L06 3 of 8 (chance 2.67), nothing flagged; L07 3 of 8 (chance 3.17),
flagging only the two-choice `true-or-not`. `what-it-shows` and `which-is-true` are no longer flagged. One rubric
flag, on L05: `ae1` asks for two different parts while `ext1` uses 4, 4 and 8. That is on purpose, following your
note: `ae1` wants four different facts, and `ext1` is the doubles exception. No change made.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
