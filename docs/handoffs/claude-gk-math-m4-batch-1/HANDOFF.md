# Kindergarten Math, Map 4, lessons 1 to 3 and 6: content freeze 1, no game yet

Author: `claude`. For: `chad`. Staged candidates in this folder only: not installed, not committed, nothing shared was
edited. No review by anyone but me. No lesson credit claimed. `game: null`. The game questions in each `lNN.py` are
switched off and not part of this freeze.

| Lesson | Standard | Title | Folder identity |
| --- | --- | --- | --- |
| m4-l01 | MA.K.M.1.1 | Trixie's Dig: What Can We Measure? | `a69f4a8e9f4c14c2b44e9293474addde97ef7ee8272feea0d96e1886affa277d` |
| m4-l02 | MA.K.M.1.2 | Longer, Heavier, Holds More: Comparing Two Things | `5929d6427b521375117017e211ea6ad34d1276e10d816bf31aff0a0ca471d450` |
| m4-l03 | MA.K.M.1.3 | How Many Leaves Long? Measuring Length with Small Things | `8e18fa5d45e8631c89da348cebb93ed3cf4a12923c195ae7f6fac3603eadc854` |
| m4-l06 | MA.K.DP.1.1 | Trixie's Treasure Sort: Sorting, Counting and Comparing Groups | `5de95fce77617bc385c4e4729d687ae9e3f5dd478d8623b13e2cc9498a655d22` |

Theme: dinosaurs v1 (Trixie). Lessons 4 and 5 of this map (MA.K.GR.1.4, MA.K.GR.1.5) are not here: no shape figure
kind. Same lesson shape as Maps 1 to 3. Rebuild with `sh run.sh NN`.

## No pictures at all

None of these four lessons has a figure: the four figure kinds cannot show a bone, a cup or a balance. As you
suggested in #3581 the lessons are built around real objects, and the questions describe in words what was seen.

- **L01** (what can be measured; the benchmark says measuring is not required): the child matches what Trixie says or
  asks to Length, Weight or Volume (5 each, same three choices in the same order), and picks which of three things
  about an object can be measured. Wrong choices begin with "How" about half the time ("How shiny it is"), so picking
  the choice that says "How" does not work.
- **L02** (direct comparison): each question tells the result of lining up, holding or pouring, and asks which is
  longer/shorter, heavier/lighter, holds more/less. Choices are always the first thing named, the second thing named,
  and "the same". Several ask for the lesser one, and some go against size ("big pillow" lighter than "small rock";
  tall thin glass holds the same as short wide bowl). A fourth pool asks how to compare and which words go with which
  attribute. The comparison language is taken from the benchmark clarification.
- **L03** (non-standard units): a row of touching ■ marks stands for units laid correctly, with no total; the child
  counts and taps the length, 1 to 20. Marks are in fives with one no-break space between; the lesson and the parent
  notes say that this space is a counting aid and not a gap in the measuring. The other pool describes how someone laid
  the units and asks whether it was right, with four answers (right; gaps; overlaps; different sizes), 3 each.
- **L06** (sort, count, compare): each group is a word followed by dots, no totals. Pools: count a named group
  (typed, 0 to 10); which of three groups has the most or fewest (6 and 6, answer in each place 4 times); and which
  group a new thing goes in under a stated sorting rule.

## Judgement calls and limits

1. **The benchmarks are about handling objects.** The scored questions can only test reasoning about a described
   situation. Lining up, hefting, pouring, laying units and sorting are each in `ae1`, with lines for the parent to tick.
   Each lesson's check-coverage note says this plainly.
2. **L01 uses the word "volume"** with "how much it holds" beside it every time.
3. **L02 weight is compared by hand**, not with a balance, so that a home needs no equipment. Volume is compared by
   pouring; the notes suggest dry rice as well as water.
4. **L02 `how-to-compare`** is one question of eight in mastery. Rule probe: always choosing the first choice passes
   3.3 percent of L02 mastery draws and 15.7 percent of review draws (four questions, three choices).
5. **L03 never shows a wrong measurement as a picture**, only in words, because marks with gaps could not be told
   from the five-grouping. `ae1` allows "the closest number" when the last unit sticks out. `ext1` (a smaller unit gives
   a bigger number) is marked as past the Kindergarten goal.
6. **L06 and shapes.** The benchmark clarification says instruction includes sorting geometric figures by defining
   attributes. With no shape pictures, and with GR.1.1 not yet written for the same reason, shape sorting is only a
   suggestion in the parent notes. If a shape figure kind arrives, a later freeze should add it.
7. **L06 `where-it-goes`** can often be answered by matching a word ("a red berry" goes with "red things"). Two items
   pull against that ("a green egg" by color, "a red leaf" by kind).
8. `evidence/choice-balance.txt` and `evidence/rule-probe.txt` as in the other batches.
9. ■ and ● text is unseen in a browser, a screen reader and on paper.
10. Gemma preflight (`evidence/gemma-preflight-m4-lNN.json`, resident `auditor`, advisory) on the frozen content.
   Blind probe: L01 5 of 8 (flags `what-kind`), L02 1 of 8, L03 0 of 8, L06 7 of 8 (flags `most-or-fewest` and
   `where-it-goes`). Please look at this one yourself. What I found: the probe shows the model the choices in file
   order, and in these pools the right place runs first, second, third, first… down the file, so a guesser who sees
   the items in file order can follow the run. The choice labels themselves (Length, Weight, Volume; group names) do
   not point to the answer. I have not checked whether the app can ever show pool questions in file order; if it
   draws at random, the run is not usable. I left the order as it is so you can judge it.
   Rubric flags, none acted on: "parent mission" materials missing on L01 and L03 (no such block in these lessons);
   L03's title says leaves but the hands-on tasks use paper clips and blocks (the leaves are the ■ units in the
   questions); L06 `ae1` said to be cut off (it is complete in `lesson.json`; the tool clips long prompts).

## Not done

Game pin, stages and play; print capture in Chrome; reading sheets.
