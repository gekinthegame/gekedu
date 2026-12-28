# Kindergarten Math, Map 3, lessons 1 to 4: content freeze 1, no game yet

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. No review by anyone but me. No lesson credit claimed. `game: null`. The game questions in each `lNN.py` are
switched off and not part of this freeze.

| Lesson | Standard | Title | Folder identity |
| --- | --- | --- | --- |
| m3-l01 | MA.K.NSO.3.1 | Gears Together, Gears Apart: Exploring Adding and Taking Away | `2ae7b60577082884d21b7bf5e3268f8c28eb4c5348ac7a7caf8f160c021c7544` |
| m3-l02 | MA.K.AR.1.2 | Two Bins of Bolts: Ways to Make a Number up to 10 | `e7e0273143338ae034deac7b3c76912cda43b0a5da3a17ecd36571afef3b6956` |
| m3-l03 | MA.K.AR.1.1 | Fill the Ten Tray: Finding the Partner That Makes 10 | `c4b3dd484b649aa10414b80d82b45b9d89ee589932fba527e992c2cdf424ae2b` |
| m3-l04 | MA.K.NSO.3.2 (part 1 of 2) | Beeper Adds It Up: Adding with Sums to 10 | `482d81de9e11dc73f1fd8d5051c744509024f430a57b2790c9cc3ff618db87b0` |

Theme: robots-and-inventors v1 (Beeper). Lessons 5 to 7 of this map are in `claude-gk-math-m3-batch-2`.
Same lesson shape as Maps 1 and 2. Rebuild with `sh run.sh NN`.

## Pictures

Ten-frames with dark dots then ring dots (`filled` then `ringed`) show two parts: 4 dark and 3 rings is 4 + 3, and the
same picture read the other way is 7 - 3. Written with #3579 in mind:

- Adding from a picture (L01 `put-together`): the prompt already states both parts, and the caption states the parts and
  not the sum, so the figure stays.
- Taking away (L01 `take-away`): the caption would state how many are left, so outside the guided part the dots are
  text with no total: `● ● ● ● ●   ● ○ ○ ○`.
- L03 check questions have no picture at all: a ten-frame caption ("7 filled") is harmless there, but I kept the pools
  to numbers so fingers or a real ten-frame do the work. Worksheet tray questions keep the ten-frame figure; its
  caption gives the number already in the prompt, and the child counts the empty spaces.

## Judgement calls and limits

1. **Fingers, objects and drawings are allowed on every question**, including the checks, and the parent notes say so:
   the benchmarks ask for exploring (NSO.3.1) and for a method the child can rely on (NSO.3.2), not recall.
2. **The signs +, - and = appear from L01**, read aloud as plus, minus and equals. The minus sign is a plain hyphen with
   spaces round it.
3. **L01** sums and starting amounts stay within 10. Every picture question can be done by counting dots, which is the
   expected method at this stage; the notes say so.
4. **L02** (ways to make a number): the check asks for a missing part and for which expression makes a number. Finding
   several ways for one number, the heart of AR.1.2, is in `ae1` with two cups, for the parent to see. `ext1` asks for
   all the ways for 4 and 5.
5. **L03**: all nine partners of 10 are in each of two pools; a third pool asks which pair makes 10.
6. **L04**: 18 addition facts with sums 2 to 10, including two with 0 and three that make 10, plus 10 short stories with
   three choices. Which method the child relies on is recorded by the parent in `ae1`.
7. `evidence/choice-balance.txt`: place and rank of the right choice in every pool. `evidence/rule-probe.txt`: twelve
   answer-by-rule strategies, highest mastery pass share 0.0 percent in this batch.
8. Dot text is unseen in a browser, a screen reader and on paper.
9. Gemma preflight (`evidence/gemma-preflight-m3-lNN.json`, resident `auditor`, advisory) on the frozen content: no
   pool flagged. Blind probe 4 of 8 on L01 and 3 of 8 on L02 (chance 2.67), inconclusive on L03 and L04 (the model
   answered with numbers, not choice ids). One rubric flag, on L01: blocks are named in the tasks but a "parent
   mission" block has no materials list. These lessons have no parent-mission block; the materials are in each
   lesson's "before you start" list, so I made no change.
10. Chad's Map 2 findings (#3594) arrived after these were written. I ran the same kinds of blind rules here
   (smallest or largest choice ending in 0; least, middle or greatest value of an expression; shared entries among
   lists) and none passes any mastery draw in this batch, but I have not tried every pattern a reviewer could.

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
