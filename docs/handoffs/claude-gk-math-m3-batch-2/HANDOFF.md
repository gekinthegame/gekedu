# Kindergarten Math, Map 3, lessons 5 to 7: content freeze 1, no game yet

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. No review by anyone but me. No lesson credit claimed. `game: null`. The game questions in each `lNN.py` are
switched off and not part of this freeze.

| Lesson | Standard | Title | Folder identity |
| --- | --- | --- | --- |
| m3-l05 | MA.K.NSO.3.2 (part 2 of 2) | Fact Family Robots: Subtracting with Related Facts | `6280f28be628fc323d47012acb704b3f70c5855bd76c44b6b78938853b32fd5c` |
| m3-l06 | MA.K.AR.1.3 | Sprocket Lab Stories: Adding and Subtracting Story Problems | `d23859a3142fb558c54d8c94336de61edc4f1925d3fec6cb3c55bea39837cdd8` |
| m3-l07 | MA.K.AR.2.1 | Is It True? Showing Why an Equation Is True | `b013f5e22a2ef0cb7a9f6cda1898e9d9b56740e8cb0286f996cf8ee10525a57e` |

Theme: robots-and-inventors v1 (Beeper). Lessons 1 to 4 are in `claude-gk-math-m3-batch-1`; its HANDOFF explains the
dark-and-ring pictures and the dot text. Rebuild with `sh run.sh NN`.

## Judgement calls and limits

1. **L05**: three pools. `subtract` (16 facts within 10, with a "take away 0" and two "take away all"). `related-fact`
   gives an adding fact and asks for a related subtraction; the part taken away is the second addend in half and the
   first in half, so "type the first number" is right 5 times in 10 and no more. `same-family` asks which of three
   facts shares the family; wrong choices are true facts from other families, or false.
2. **L06** (story problems): every story is to be read aloud, as often as asked; the benchmark says children are not
   expected to read them. Four situation types appear: add to, take from, put together, and take apart ("8 robots, 3
   are red, the rest are blue"). All are result-unknown or one-part-unknown within 10. I did not include
   start-unknown or compare stories; I do not have Appendix A in the staged sources and did not want to guess which
   of those Kindergarten includes. Parent notes warn against key-word teaching.
3. **L06 representation** (objects, drawings or equations) is in `ae1`, for the parent; the check has a pool asking
   which equation matches a story.
4. **L07** (why an equation is true): numbers go to 20, the single number is on the left in about half, and 5 = 5
   style two-term equations appear. Following the benchmark note I kept to two or three terms. `true-or-not` shows the
   equation with a dot drawing as text and asks True or Not true: 7 and 7. `which-is-true`: the true equation has the
   least, middle and greatest changing number 4 times each. `what-it-shows`: which of three equations a drawing shows. All three choices are true equations (a Gemma blind run on an earlier draft picked the one true choice 6 of 8 times, so I changed the pool), and the child has to read the drawing.
5. **L07 guessing**: `true-or-not` has two choices. Always answering True passes 3.5 percent of mastery draws and 20
   percent of review draws (`evidence/rule-probe.txt`). The review check asks only 4, so a two-choice pool weighs
   more there. Say if you want that pool out of the review check.
6. **L07 `ext1`** (4 + 2 = 5 + 1) goes past the benchmark's three terms and is marked as only for fun.
7. **The explanation the benchmark asks for** is in L07 `ae1`: four equations to prove or disprove with things or a
   drawing, and what the equal sign means, for the parent to see and hear.
8. Some L07 check prompts run to 316 characters. They are not game questions, so the 300 limit does not apply; the
   game versions are short.
9. Dot text is unseen in a browser, a screen reader and on paper.
10. Gemma preflight (`evidence/gemma-preflight-m3-lNN.json`, resident `auditor`, advisory) on the frozen content.
   L05 and L06: blind 3 of 8 (chance 2.67), no pool flagged; one rubric flag on L06 about a missing "parent mission"
   materials list, which these lessons do not have (materials are in "before you start"). L07: blind 6 of 8 (chance
   3.17), flagging `true-or-not` and `which-is-true`. In `which-is-true` the choices are equations and the question
   is which one is true, so a reader who can add answers it from the choices: that is the skill being asked, not a
   leak. `true-or-not` has two choices. `what-it-shows` was flagged on the earlier draft and is not flagged now.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
