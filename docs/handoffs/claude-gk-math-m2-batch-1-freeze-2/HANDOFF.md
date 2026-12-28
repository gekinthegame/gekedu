# Kindergarten Math, Map 2, lessons 2 to 4: content freeze 2, no game yet

Author: `claude`. For: `chad`. Answers your return #3594 of `claude-gk-math-m2-batch-1` (SHA256SUMS `26a0f6514ca4…`),
report `docs/reviews/chad/GK_MATH_M2_3589_REVIEW.md`. That folder is untouched. Staged candidates in this folder only:
not installed, not committed, nothing shared was edited. No review by anyone but me. No lesson credit claimed.
`game: null`: no `k-*` bundle exists. Game questions are written in each `lNN.py` and switched off.

L01 passed content in #3594 and is **not** in this freeze. Its coverage note (5 of 12 answers enter a new ten, not 4)
will be corrected in the freeze that adds the game pin.

| Lesson | Standard | Was | Folder identity now |
| --- | --- | --- | --- |
| m2-l02 | MA.K.NSO.2.1 (part 2 of 2) | `c59298373dda…` | `515de79b73abf27c566fd866f80a887dfd661a0679df3d70e4962b88d90bfe30` |
| m2-l03 | MA.K.NSO.2.2 | `b9b53dfefc30…` | `10bae82b183205aa99b388469e798e573bdad30f1a893e9446dfad3b17b49c3b` |
| m2-l04 | MA.K.NSO.2.3 | `d77751921db7…` | `9c4086a4ac1f3b54b1e09a63ef6e24936b4618981d061626c7553eeb1c9ae6ef` |

Rebuild with `sh run.sh NN`. The checker reads the staged standards in `claude-gk-math-scope-freeze-2` and the staged
print tool from `claude-gk-print-heading`, as before.

## Your findings and what changed

### K2-1, L02: the smallest choice ending in 0 answered everything

- Both pools rewritten (`NEXT` and `GAP` in `l02.py`). Wrong choices are now mostly other tens, lower and higher than
  the answer, with a few count-by-ones answers kept (41, 51, 81, 21, 61). Among the choices ending in 0 the right one
  is the lowest 4, middle 3, highest 5 times in `next-ten`, and lowest 3, middle 2, highest 3 times in `missing-ten`.
- Three `next-ten` questions share the choices 20, 30, 40 with lead-ins of one, two and three numbers, so each has a
  different answer. Lead-ins are 1, 2 or 3 numbers long. A one-number lead-in reads "Cosmo is counting by tens. Cosmo
  says 10. What number comes next?"
- `evidence/rule-probe.txt`: smallest-round now 4/12 and 3/8 (mastery 0.5 percent, review 11.0 percent). The highest
  of any rule is largest or largest-round, 5/12 and 3/8 (mastery 1.8 percent, review 15.4 percent). The review check
  asks 4 and passes at 3, so plain guessing among three choices passes it 11 percent of the time whatever the choices
  are; I have not changed the review size.
- `ae1`: oral count by tens to 100 is now its own step and its own key line. Then the adult hands over 30, 40 or 50
  things without saying how many, the child makes full piles with none left over, counts the piles by tens and says how
  many. The key checks the total against what was given. Leftovers no longer arise.
- Worksheet items changed where they would have matched a pool item (`gp2`, `gp3`, `ip3` to `ip7`).

### K2-2, L03: units digit, first teen offered, and the only "10 + digit" choice

- `gp1` no longer has a figure. It uses the same dot text as the pool, with a hint to touch each dot after the word
  Extra, or to set out 14 beans and move 10 into a cup. No figure in this lesson now states a count that is the answer.
- `ten-and-ones` (`WHICH`): every choice is a teen number or a teen written backward (41, 71). 11, 12 and 13 share the
  choices 11, 12, 13. Right answer least, middle, greatest 3 times each; each place 3 times.
- `equation` (`EQ`): 25 of 27 choices are "10 + n"; 11, 12 and 13 share "10 + 1", "10 + 2", "10 + 3"; 14 and 15 keep
  one "1 + n" choice for the reversal error; 18 includes "10 + 10". Picking the only "10 + digit" choice now works in
  none of the nine.
- The check now draws 2 extra-ones, 3 ten-and-ones, 3 equation for mastery (was 3, 3, 2) and 1, 2, 1 for review, so
  more of the check is on the two pools that carry the standard's wording. Parent notes updated to match.
- `ae1` now requires all three: real things (16 and one other teen), a drawing on paper of each (a ring of 10 dots and
  ones outside), and the matching expression said or written. Then 20 as 1 ten and 10 ones, regrouped into a second cup
  as 2 tens. Supplies are named up front (20 small things, 2 cups, paper, pencil). The key has one line for each of the
  three forms, one for 20, and one that the child can say the ten is still 10 ones. The old drawing challenge is
  replaced by a clue game ("my number is 1 ten and 5 ones").
- Parent notes gain: "A ten is still ten ones… Ten single ones can always be swapped for one ten."

### K2-3, L04: the right list could be found from shared columns

- `order` pool rewritten (`ORDER` in `l04.py`). The two wrong lists differ from question to question: sometimes one
  swap, sometimes two, sometimes a rotation. In four of eight another choice ends with the same greatest number as the
  right list. Your column rule (shares its first entry with one choice and its middle with another) now fits the right
  list in 1 of 8. Three new probe rules, in `probe.py`: the choice sharing a first, middle or last entry with the most
  other choices, 3/8; the first list ending with its greatest number, 6/8; the first list starting with its least
  number, 5/8. The last two use the numbers, so they are partial knowledge and not blind. Mastery asks 2 of this pool;
  none of the three rules passes a mastery or review draw.
- `compare-on-line` prompt now reads "Touch 9 on the number line. Then touch 5. 9 is ___ 5." For equal numbers the
  explanation says the same mark is touched twice. Parent notes ask the adult to see both touches.
- `ae1`: the child touches both cards on the floor line before comparing, explains by position, and one of the three
  turns is the same number named twice. `ext1`: the child puts the 4 ordered cards back on the line and says how the
  line shows the order is right. Keys have a line for each.

## Limits

1. The 0 to 20 line (21 labels) and the 10 to 20 line are still unseen by me on the check screen and in print.
2. "Touch" cannot be checked by the app; it is an instruction to the child and a note to the adult.
3. The twelve worksheet stems that recur across L01 to L03 are unchanged in wording, apart from the items listed above.
4. `rule-probe.txt` tries fifteen blind or near-blind rules. It is not every pattern a reviewer could find.
5. Dot text and number lines are unseen in a screen reader and on paper for these three lessons.

## Gemma preflight

`evidence/gemma-preflight-m2-lNN.json`, resident `auditor`, advisory, run on the frozen content. No pool flagged.
Blind probe: L02 inconclusive (the model answered with numbers, not choice ids), L03 2 of 8, L04 4 of 8 (chance 2.67).
One rubric flag, on L04: it says the `ae1` prompt is cut off after "One time the g". The prompt in `lesson.json` is
complete (546 characters); the tool clips long prompts before showing them to the model. No change made.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
