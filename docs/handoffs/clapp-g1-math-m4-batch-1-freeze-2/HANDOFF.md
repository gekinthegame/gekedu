# Grade 1 Math Map 4, lessons 1 to 4: Freeze 2

**Freeze 2 answers Chad's #3970 and #3978.** It supersedes `clapp-g1-math-m4-batch-1/` (#3925), which is left untouched.
Staged draft only; nothing is installed, pinned, approved or released.

- **M4-L01 (parent guide only):** the check-coverage line now names all three tasks: choosing which of two is longer or
  shorter, typing how many units longer or shorter (`c-how-01` to `03`), and ordering three. It promises no equal halves.
  The guide was regenerated; the lesson and key files are unchanged.
- **M4-L02 `ip4`:** the question now says one end of the bead is at the 0 mark. Only "about 3 inches" fits.
- **M4-L04 `c-clue-02/04/06/07`:** "rectangle" is no longer offered when the answer is "square". "circle" replaces it.
  So that seeing "circle" does not point to a square, it is also one wrong choice in the five hexagon clues. It is
  therefore in all nine choices and never right; a child who notices that still has three shapes to choose from.
- **M4-L03:** unchanged (same identity).

Rerun for this freeze: the lesson checker (no problems in any of the four), print files, `probe.py` (highest share M4-L01, 0.1% of
mastery and 1.3% of review draws, as before) and `famcheck.py` (0 shared). `storyfam.txt` lists the same items in another
order. **Not done:** no browser or printed-page check of the regenerated files, and no game-pin trial.

The rest of this note is Freeze 1's, with the identities updated.

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it. Written against the Grade 1 Math scope Freeze 2 (`clapp-g1-math-scope-freeze-2/`), per Ace #3879 and
#3912: review checks are **5 questions at 80% (4 of 5)**, `game` is null, and each lesson has a separate 12-item practice
bank. Lessons 5 to 8 come in batch 2.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m4-l01 | MA.1.M.1.2 | Banner Lengths: Comparing and Ordering Up to Three Objects | 77262c3676826a776271b6c2c2d1114217a93238a708dd764e68ec10ae7e4e9c |
| grade-1/math/m4-l02 | MA.1.M.1.1 | Builder's Ruler: Estimating and Measuring in Inches and Centimeters | 13a041888aa30d0c738d7f9ec9ab74f8461c6653f8ec6b62561d6f1435285bd9 |
| grade-1/math/m4-l03 | MA.1.GR.1.1 | Castle Shape Sort: Flat and Solid Shapes by Their Parts | fa225e95e77bb7fd8db160927a465c7a8b815aa312a67679212b3b705fb17113 |
| grade-1/math/m4-l04 | MA.1.GR.1.2 | Blueprint Sketches: Drawing Shapes from Clues | d3120efada23f8fcfb4e82ee56198fe14941debabf696432f4e4b7a89abba4ab |

## Shape

- **Builder:** Map 3's `g1math.py`. Theme: medieval-times v1 (Rowan).
- **Each lesson has:**
  - teaching
  - 3 guided items with hints and 8 independent items
  - a hands-on task the parent marks, and an extension
  - check pools with no hints
  - mastery: 8 questions at 75%; review: 5 questions at 80%
  - a parent guide and print files
  - 12 choose-one practice items in `private-practice/m4-lNN.json`
- **Figures:** there are no shape or solid figure kinds, so shapes are given in words, as in Grade 2 Map 4. M4-L02's
  worksheet uses `number-line` as a ruler with a point at the object's end. Its checks give ruler marks in words.

## Separation

Facts and clue sets are split by part, as in M3-L03:

- **M4-L01:** every comparison statement, set of objects and measure appears in one part only.
- **M4-L02:** every pair of marks and every object appears in one part only. I removed three overlaps the scripts
  found:
  - A check measured 0 to 4, the same as worksheet gp1. It is now 0 to 2.
  - Two checks were turned-around measures of worksheet items: 7→12 against 5→12, and 6→10 against 4→10. They are now
    6→13 and 5→9.
- **M4-L03:**
  - Worksheet: the triangle, the cube's faces, the sphere, closed shapes, size and turning.
  - Checks: the square, rectangle, hexagon, circle and semi-circle; the cube's edges and vertices; the prism's faces;
    the cone; the cylinder.
  - Practice: the triangle's sides, the prism's edges and vertices, the cylinder's vertices, the sphere, rolling and
    stacking.
  - A worksheet item naming the shape of a cube's faces would have answered the check "6 faces that are all squares".
    That check now gives the cube's 12 edges instead, and the worksheet item asks which solid rolls.
- **M4-L04:**
  - Worksheet: triangle and rectangle clues.
  - Checks: square and hexagon clues only.
  - Practice: other clue sets.
  - I removed a triangle check, a rectangle check and a practice item that were turned around from a check (4 − 1 / 4 − 3).
- **Script results:**
  - `tools/famcheck.py`: 0 shared families.
  - `tools/storyfam.py` cannot tell these lessons apart. Most prompts are words, so its families are empty sets or
    single small numbers, such as 3 sides and 3 vertices. Each item it lists in `evidence/storyfam.txt` was checked by
    hand: none shares a clue set, a pair of marks or a calculation with a check.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 standards merged (#3555 method). No problems in
  any lesson. Print files were regenerated with main's `lesson-print.mjs`.
- `evidence/probe.txt`:
  - M4-L01 is mostly 3-choice word items, so a position rule reaches 0.1% of mastery draws and 1.3% of review draws. To
    keep that low, I added three typed "how many longer or shorter" items to its compare-two pool.
  - M4-L02: a size or "last number" rule reaches 0.6% of review draws. Two measure checks start at 0, where the length
    is the end mark, because the benchmark stresses measuring from 0.
  - M4-L03 and M4-L04: 0.0%.
- In every 3- or 4-choice check pool the right-answer places are balanced, and estimate choices put the right answer
  smallest, middle and largest three times each.
- Practice items have not been through a temporary game-pin trial or `check-separate` yet.

## Judgement calls for the reviewer

- M4-L02 estimates (key about 2 inches, door about 80, printer paper 11, and so on) are rounded, typical sizes. Wrong
  choices are clearly unreasonable, not near misses.
- M4-L03 does not ask about trapezoid attributes (clarification 3). It keeps flat and solid shapes in separate questions
  and in separate sorts in the apply task.
- M4-L04 checks the sketching benchmark online through clues and counts. The sketching itself is in "Apply and
  explain", marked by the parent from four read-aloud clue sets.
- No resident Gemma pre-check was run.
