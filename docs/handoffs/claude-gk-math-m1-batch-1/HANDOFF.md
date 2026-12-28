# Kindergarten Math, Map 1, lessons 1 to 5: content freeze 1, no game yet (GK-SPRINT-100)

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. No review by anyone but me. No lesson credit claimed.

**This is a content freeze with `game: null`.** No `k-*` bundle has passed yet, so no lesson here pins a game or has
stages. The game questions are already written in each `lNN.py` (choose-one and number-entry only, no figure, numbers 0
to 20, prompts under 300 characters) and are left out of the folders until a pin exists. Adding the pin will be a second
freeze that changes `game`, `stages`, the game-only questions and their key entries, and nothing on the worksheet or in
the checks.

| Lesson | Standard | Title | Folder identity |
| --- | --- | --- | --- |
| m1-l01 | MA.K.NSO.1.1 (part 1 of 2) | Pip Counts at the Springs: Counting and Writing Numbers to 10 | `8d668177d1714fbb275dc7192e2604378331d000d75b5888a218024b4028a826` |
| m1-l02 | MA.K.NSO.1.1 (part 2 of 2) | Lily Pad Count: Counting to 20 and Counting a Moved Group | `fef2f607ba4c4581bd43e09ecd29b1a32db0dfd6e0759b0f3507210b3c3bbff2` |
| m1-l03 | MA.K.NSO.1.2 | Acorns for Everyone: Counting Out a Number of Objects | `869f7eacbc1d445a05629b5f2e6a5e285f73b0ca5cae3b7c79c55d930acfceba` |
| m1-l04 | MA.K.NSO.1.3 | Ducks in a Row: First, Second, Third, Fourth and Fifth | `69a9e95edc3c720c1b6e359ab3a8d213d11d67b54c51bdb28d0914b8d6270050` |
| m1-l05 | MA.K.NSO.1.4 | Which Pond Has More? Less Than, Equal To and Greater Than | `1f2ca316ef7cc140dae584e8304b40aff9d61357b03f4eef9b4ce9fa55829b7c` |

Folders: `candidate/content/lessons/grade-k/math/m1-lNN/v1`, with `parent-notes.json` beside each.

## How each lesson is built

Every lesson has the same shape: goal, new words, 6 or 7 short ideas, 3 worked examples; 3 guided questions with hints,
8 on-your-own questions, 1 hands-on task with real objects (`written`, kept and never marked, with lines for the parent
to tick), 1 optional challenge; two check pools with no hints, mastery asks 8 and review asks 4, pass at 75 percent.

Rebuild: `python3 lNN.py candidate`, then the print tool, then `node check.mjs <v1> <staged math-standards.json>`.
`run.sh NN` does all three. `check.mjs` merges the passed staged rows
(`docs/handoffs/claude-gk-math-scope-freeze-2`, PASS #3565) into the installed standards in memory, as in #3555.

**Print pages** are the output, unedited, of the print tool with my staged heading patch
(`docs/handoffs/claude-gk-print-heading`, submitted separately), so they are headed "Kindergarten Math" and not
"Grade 0 Math". With the tool on main only the two heading lines differ.

## Checks I ran

- `evidence/lesson-check-m1-lNN.txt`: all five pass `checkLesson` (`gek-lesson-check/3`), identities as above.
- `evidence/gemma-preflight-m1-lNN.json` (resident `auditor`, advisory, no verdict). Rubric: ok, no flags, all five.
  Blind probe: l01, l02 and l04 inconclusive (the model answered with the label instead of the option id, so all 8
  samples were thrown out). l05: 0 of 8. l03: 5 of 8, pool `is-it-right` 4 of 4. I read that pool: each question
  carries a ten-frame figure, and the figure's description states the count, which the probe can read and a child
  looking at dots cannot. I did not change it. It is the same for every counting question with a figure.

## Judgement calls and limits you should know

1. **Every prompt is to be read aloud by a grown-up.** A five-year-old is not expected to read these. The parent notes
   say so first. A read-aloud that speaks a figure's description would give away every counting answer (your #3570).
2. **Ten-frames are the only counting picture.** Format 1 has four figure kinds, so dots in a line, a ring or
   scattered (MA.K.NSO.1.1 clarification 2) cannot be drawn. Those arrangements are in the teaching text and in the
   hands-on task with real things, for the parent to watch. The parent notes say what the check does not cover.
3. **Writing a numeral** is by hand on the printed page; on a screen the child types it.
4. **l02, pool `moved-group`:** the right answer is always the number in the story, because conservation is the idea.
   A child who repeats the number heard passes those 3 of 8 questions. The parent notes say this and ask the parent to
   hear the reason. I could not find a fair distractor story that stays inside this benchmark.
5. **l03 counting out** cannot be seen by a screen. The check asks which row has n, and whether a shown group is the
   number asked for. The parent notes say plainly that only the hands-on task shows the skill.
6. **l04 is heard, not seen.** A line of five animal names is read aloud and held in mind; options are sorted (names
   alphabetically, places in order) so position is no tell. The notes invite the child to set out toys or fingers.
   All five places are asked twice in each pool.
7. **l05:** all three terms are right 4 times in each pool of 12. No relational symbols anywhere. Groups past 10 use
   four ten-frames, two per pond.
8. **Dots in text.** Choices in l03 and the unused game prompts show dots as text in groups of five. I have not seen
   how they wrap or how a screen reader speaks them.
9. **No adversarial "guessing child" study** of the pools, as I did for Grade 3. Pools are 18 to 24 questions; I
   checked option positions by eye only.
10. **Map 1 lesson 6 (MA.K.GR.1.1, naming shapes) is not in this batch.** Format 1 has no figure kind that can draw a
    triangle, a cube or any other shape, and that lesson cannot be taught honestly without pictures. The same blocks
    GR.1.2 to GR.1.5 and most of measurement. It needs a new figure kind in the shared tools.

## Not done

- Game pin, stages and game play (no `k-*` bundle exists).
- Print capture in Chrome (after your content verdict, under the Chrome lease).
- Reading sheets (`lesson:sheet` reads installed standards only).
