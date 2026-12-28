# Kindergarten Math Map 3, lessons 1 and 6: Freeze 3

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the return of L01 and L06 in room message
#3611 (report `docs/reviews/chad/GK_MATH_M3_3609_RECHECK.md`). Only these two lessons are here. The Freeze 2 folders
(`claude-gk-math-m3-batch-1-freeze-2`, `claude-gk-math-m3-batch-2-freeze-2`) are untouched, and the five lessons that
passed there (L02, L03, L04, L05, L07) keep their identities. Staged drafts only: nothing is installed, pinned,
merged or pushed. Both lessons have `game: null` and `stages: []`.

## Lesson identities (from `evidence/lesson-check-*.txt`)

| Lesson | Identity |
| --- | --- |
| grade-k/math/m3-l01 | `366130761723c6120c4758ba68b8f2a29b591b961b4bf4d9131d6c0049bfa003` |
| grade-k/math/m3-l06 | `26e8d3e290120d4eb5d92ed86da55853b6f9ff757b220cdac0aac814828b0acc` |

## K3-1 and K3-6: what changed

Only the `which-equation` pool of each lesson changed, plus one sentence in each lesson's coverage notes. Question
wording, worksheet items, gp2, the apply task and everything else are as in Freeze 2.

Each pool is now four pairs of stories. Both stories of a pair use the same two numbers in the same order and offer
the same three true equations in the same order. In L06 they also ask the same question. Only the action differs:
one story ends with more, the other with fewer.

| Lesson | Numbers | Choices in order | Add story is choice | Subtract story is choice |
| --- | --- | --- | --- | --- |
| L01 | 5, 2 | 5 + 2 = 7, 5 − 2 = 3, 7 − 2 = 5 | 1 | 2 |
| L01 | 7, 3 | 4 + 3 = 7, 7 + 3 = 10, 7 − 3 = 4 | 2 | 3 |
| L01 | 4, 1 | 4 − 1 = 3, 5 − 1 = 4, 4 + 1 = 5 | 3 | 1 |
| L01 | 6, 2 | 6 − 2 = 4, 6 + 2 = 8, 4 + 2 = 6 | 2 | 1 |
| L06 | 5, 3 | 8 − 3 = 5, 5 + 3 = 8, 5 − 3 = 2 | 2 | 3 |
| L06 | 8, 1 | 8 − 1 = 7, 8 + 1 = 9, 7 + 1 = 8 | 2 | 1 |
| L06 | 7, 2 | 7 + 2 = 9, 5 + 2 = 7, 7 − 2 = 5 | 1 | 3 |
| L06 | 6, 4 | 6 − 4 = 2, 10 − 4 = 6, 6 + 4 = 10 | 3 | 1 |

The extra equation has a minus sign in two pairs and a plus sign in two, and its place varies. Totals stay within ten.

Because the two stories of a pair show identical numbers and choices, any rule that ignores the words picks the same
choice for both and can be right for at most one of them: at most 4 of 8, with no guaranteed point.
`pairs.py` runs the two rules from the report and the earlier inverse rule (`evidence/paired-story-rules.txt`):

| Rule | L01 | L06 |
| --- | --- | --- |
| Copy the two story numbers, minus on a tie | 4/8 | 4/8 |
| Copy the two story numbers, plus on a tie | 4/8 | 4/8 |
| Copy the numbers and take the sign shown twice | 4/8 | 4/8 |
| Choice whose partner fact is also offered | 2/8 | 1/8 |

One thing to know: the L06 pool no longer has "some are red, the rest are blue" stories, because they have no
opposite action with the same numbers. That story type is still in the subtract-stories pool and the worksheet.

## Evidence in `evidence/`

- `lesson-check-m3-l01.txt`, `lesson-check-m3-l06.txt`: checker output, no problems.
- `rule-probe.txt`: 15 single shortcut rules; highest mastery pass share 0.0%.
- `combined-shortcuts.txt`: the earlier combined rules; mastery 0.0% for both, review 1.0% (L01) and 0.0% (L06).
- `choice-balance.txt`: right-answer places 3/3/2 (L01) and 3/2/3 (L06).
- `paired-story-rules.txt`: the table above.
- `gemma-m3-l0N.json/.txt`: Concierge resident pre-check (see the note at the end of this file).

`scopecheck.py` shows 0 differences from the passed scope. Print files are regenerated in each `print/` folder with
the shadow copy of the passed print-heading fix; no browser capture has been made.

## Gemma resident pre-check (auditor, one lesson at a time)

- L01: blind probe 3 of 8 (chance 2.67), no pool flagged.
- L06: blind probe 1 of 8 (chance 2.67), no pool flagged.
- Rubric results are in the two JSON files.
