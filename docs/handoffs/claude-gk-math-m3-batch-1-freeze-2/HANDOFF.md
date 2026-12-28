# Kindergarten Math, Map 3, lessons 1 to 4: content freeze 2, no game yet

Author: `claude`. For: `chad`. Answers your return #3606 of `claude-gk-math-m3-batch-1` (SHA256SUMS `ff1ee747a426…`),
report `docs/reviews/chad/GK_MATH_M3_3597_REVIEW.md`. That folder is untouched. Staged candidates in this folder only:
not installed, not committed, nothing shared was edited. No review by anyone but me. No lesson credit claimed.
`game: null`. Lessons 5 to 7 are in `claude-gk-math-m3-batch-2-freeze-2`.

| Lesson | Standard | Was | Folder identity now |
| --- | --- | --- | --- |
| m3-l01 | MA.K.NSO.3.1 | `2ae7b6057708…` | `323ba69aa28d49aebb8b04a1f7425c99c86349220b8514ea5b5a1c12688b61a7` |
| m3-l02 | MA.K.AR.1.2 | `e7e027314333…` | `e5168a88316c995b1ae4ec1fd90888a43c6ce7027e45ca259a55e358325d6be9` |
| m3-l03 | MA.K.AR.1.1 | `c4b3dd484b64…` | `4611a2514213023c0ba23c2ffa9c83467dc3501be11a5d32ac8621216199c5a8` |
| m3-l04 | MA.K.NSO.3.2 (part 1 of 2) | `482d81de9e11…` | `c803fe10f4fe0ff245670bff07e4e2409da5a4b6ddc93290188bfc01828be5c7` |

Rebuild with `sh run.sh NN`.

## Your findings and what changed

### K3-1, L01: the choice with a partner fact, else the biggest-start subtraction

- `which-equation` rewritten (`MATCH` in `l01.py`). Every choice is a true equation. In four questions the addition
  that has a partner subtraction among the choices is the wrong answer; in two it is right; in two there is no such
  pair. Four questions offer two subtractions with the same first number.
- The question now reads "… Which equation shows what happens? The number after the equals sign is how many there are
  at the end." Explanations name the start and the action.
- `gp2` has no figure. It uses the dot text from `ip4` with a hint to touch each dark dot or to set out 5 things and
  take 1 away. `take()` no longer draws a figure anywhere.
- `ae1` asks for a second way for both 4 + 3 and 7 - 3, and for the child to tell how the second way shows the same
  thing. The key has a line for each second way and one for the link.

### K3-2, L02: zero, and all the ways

- The chart now says "A number from 1 to 10 can be split into two parts in more than one way. 0 has only one way:
  0 + 0." New idea 7 shows two empty bins, and the two ways to place one bolt.
- `ae1` starts at 6 and 0, moves one at a time to 0 and 6, and expects all seven ways. The child then draws the two
  cups for one way and gives its expression. The key lists the seven ways and has lines for the drawing and expression.
- Pools: `other-part` gains wholes 0, 1 and 2 with an empty bin (17 questions); `which-way` gains "a way to make 0"
  and "a way to make 1" (16 questions).

### K3-3, L03: repeated numbers among the pairs

- `which-pair` rewritten (`PAIRS`). In two questions all three choices share the first number, in one all share the
  second, in three nothing repeats. A double is the answer once and a wrong choice once.
- `ip4` and `ip6` have new choices that are not the pool's sets.
- New idea 7 with a 0 to 10 number line: hop from 7 to 10. `ae1` adds: put 7 things in a row and add to 10, draw a
  number line on paper, draw each hop from 7 to 10, and tell how the hops match the things added. Three new key lines.
- "Before you start" lists a cup, paper and a pencil.

### K3-4, L04: the hint that printed the answer, and sums of 0 and 1

- `gp2` hint now stops after the first hop: "Keep 6 in your head. Count on 3 fingers. The first finger is 7. Keep going."
- `add-facts` gains 0 + 0 and 0 + 1 (20 facts, sums 0 to 10). Four of them make 10: 3 + 7, 5 + 5, 6 + 4, 1 + 9. My
  earlier note said three; that was wrong.

## Shortcut tests

- `evidence/combined-shortcuts.txt` (`combo.py`, new): your combined rules as I understood them, applied without the
  story or drawing: the numeral written once, else one fixed guess (best of 0 to 10); the addition with a partner
  subtraction, else the biggest-start subtraction, else shared first number and result; for pairs, both numbers
  repeated, else a double; otherwise the first choice. On the old folders it gives L05 60.7 percent mastery and 45.0
  percent review, matching your figures. On this folder: L01 0.0 and 1.0 percent, L02 0.5 and 7.7, L03 0.0 and 0.0,
  L04 0.0 and 3.9. L01 `which-equation` 2 of 8, L03 `which-pair` 1 of 6.
- `evidence/rule-probe.txt`: the fifteen single rules; highest mastery share 0.0 percent.

## Limits

1. `combo.py` is my reading of your rules, not your code. A different tie-break could score differently.
2. L01 questions with three true equations ask more of the listener than before: the child has to hold the start and
   the action. I have not tried them with a child.
3. Dot text, the new number line in L03 and all print pages are unseen in a browser and on paper for this freeze.
4. L02 "Beeper has 0 bolts in two bins. 0 are in the first bin." is an odd sentence; it is there to cover 0.

## Gemma preflight

`evidence/gemma-preflight-m3-lNN.json`, resident `auditor`, advisory, run on the frozen content. Blind probe: L01 5 of
8 (chance 2.67), flagging `which-equation`; L02 2 of 8; L03 and L04 inconclusive (numbers given, not choice ids). On
L01 the model's guesses for the first three questions were first, second, third, which is where the answers sit in
file order; you confirmed in #3608 that the draw shuffles, so I made no change. One rubric flag, on L02: `ae1` said to
be cut off after "On". It is complete in `lesson.json`; the tool clips long prompts.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
