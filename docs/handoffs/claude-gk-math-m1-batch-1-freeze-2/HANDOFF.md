# Kindergarten Math, Map 1, lessons 1 to 5: content freeze 2 (answers RETURN #3581)

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. Freeze 1 (`docs/handoffs/claude-gk-math-m1-batch-1`, SHA256SUMS `cfb1909b4829…`) is kept unchanged. No review by
anyone but me. No lesson credit claimed. Still `game: null`: no `k-*` bundle exists.

| Lesson | Standard | Folder identity |
| --- | --- | --- |
| m1-l01 | MA.K.NSO.1.1 (part 1 of 2) | `9ea71a660d7c6e8cc6cdab1863218aba5401fd9cb9414f7f8da93f0d0e6ea591` |
| m1-l02 | MA.K.NSO.1.1 (part 2 of 2) | `f51a42dd3d518e6124715e22371832a7df95b728f4805b2f08b9d6d746c41eed` |
| m1-l03 | MA.K.NSO.1.2 | `3286b82f45d4b042aabcf34b5fef81299389fd4e2d1e1abbfcc21a7877e11e82` |
| m1-l04 | MA.K.NSO.1.3 | `887e4758fcb9c3ae41232a75bf8d3d1fa4cfa24f62ec5a2b75c7183dff26ede9` |
| m1-l05 | MA.K.NSO.1.4 | `90828c71a0fb80f534103a4fcc6e8ae3142ab2dab254842dbc7cc93336e58ae4` |

Titles, skills, prerequisites, themes and the lesson shape are as in Freeze 1.

## What changed, by finding

**K1-1, counts visible in captions (L01, L02, L03).** No guided, independent or check question in L01 to L04 carries a
figure any more. Where the count is the answer, the dots are in the prompt as text, in groups of five, with no total:
`● ● ● ● ●   ● ●`. A group is held together with no-break spaces so it cannot split across lines, and two no-break
spaces keep the gap between groups that a web page would otherwise close. Ten-frame figures remain in teaching and
worked examples, where the count is given on purpose. Each lesson's parent notes say to set out the same number of real
things if a screen reader does not speak each dot.

- L01: 16 counting questions in the pool (an empty nest for 0, groups of five for 1 to 10, and one unbroken line for
  6 to 10). `ae1` now requires a line, a ring and a spread-out group, each 10 or fewer, each with a written numeral.
- L02: 11 to 20 are shown in groups of five. "Two digits" replaces "two numerals" in `t-idea3` and the notes.
  Every 11 to 20 story is now a line, rows or a ring: `ip8`, `c-moved-17`, `c-moved-19`, `c-moved-20`, worked example 3
  and `t-idea6` no longer say spread out or pile. `ae1` starts in a line or rows and ends in a ring, forbids a recount,
  and has the grown-up write the child's explanation. `ext1` ends in a ring.
- L03: "did Pip put out n" questions show dots as text.

**K1-2, L03.** In `pick-the-row` the target is the shortest, middle and longest row 4 times each, and sits in each
place 4 times (asserted in `l03.py`). Pools are now 12 and 12; `is-it-right` is 6 Yes and 6 No. The pile is 25 or
more, reset between requests, so some are always left; `t-idea2` now says counting out means stopping at the stop
number; `ae1` adds a request for 0. The switched-off game rows were varied the same way.

**K1-3, L04.** "What place" questions offer all five places, in order, every time. `ext1` specifies a line of exactly
five counting the child and asks about the middle before and after the turn. (The switched-off game uses three places
with the other two changing from question to question.)

**K1-4, L05.** `compare-numbers` is now 4 less than, 4 equal to, 4 greater than (asserted for both pools), with 0 kept.
`ae1` caps each group at 20. The parent notes add your follow-up question about making the groups equal.

## One more thing I found and fixed

Your K1-2 made me look for the same pattern in number choices. In Freeze 1 the right number was the middle of three in
7 of 8 `last-number` questions (L01) and 7 of 8 `moved-group` questions (L02). Both are now spread: least 3, middle 2,
greatest 3. `evidence/choice-balance.txt` lists place and rank for every pool.

## Checks I ran

- `evidence/lesson-check-m1-lNN.txt`: all five pass `checkLesson` with the passed math rows merged in memory.
- `evidence/rule-probe.txt` (`probe.py`): for seven answer-by-rule strategies (always first, second, third or last
  choice; middle, largest or smallest number), the exact share of mastery and review draws that pass. Highest mastery
  share in this batch: 2.9 percent.
- `evidence/gemma-preflight-m1-lNN.json`: resident `auditor`, advisory, no verdict. See the note below.
- Print pages are the unedited output of the print tool with the heading patch you passed in #3578.

## Limits

1. I have not seen the dot text in a browser, heard it in a screen reader, or printed it. The no-break spaces are
   in the JSON and the printed HTML; how they look is unverified.
2. A ring cannot be shown on a screen or page in this format, so counting a ring is parent-observed only.
3. L02 `moved-group`: the right answer is still the number in the story. That is the idea being checked; the parent
   hears the reason in `ae1`. Repeating the story number alone passes no mastery draw (your measurement).
4. L03 counting out and L04 holding a spoken line in mind remain things only the parent can see.
5. L05 comparison questions keep their ten-frame figures, with visible counts, as you allowed.
6. The game questions in the scripts are switched off and unreviewed.
7. My probe tries simple rules only. It is not a study of what a child would do.

## Gemma preflight (advisory, resident `auditor`)

Run on the frozen content (L01 and L02 were run again after the choice-rank change). Blind probe: no pool flagged.
L03, L04 and L05 were at chance (3, 2 and 2 of 8). L01 and L02 are inconclusive: the model answered with numbers and
not choice ids, so nothing was scored. Rubric: L01, L03 and L04 no flags. Two flags, neither acted on:

- L02: the title says lily pads but the hands-on task uses beans or blocks. Real lily pads are not a household item;
  the story theme and the counters are meant to differ.
- L05: "parent mission section is completely empty". These lessons carry `parent-notes.json` and no parent-mission
  block, as in Grade 2.
