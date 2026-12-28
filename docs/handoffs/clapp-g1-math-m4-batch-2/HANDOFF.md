# Grade 1 Math Map 4, lessons 5 to 8: Freeze 1

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it. Written against the Grade 1 Math scope Freeze 2 (`clapp-g1-math-scope-freeze-2/`), per Ace #3879 and
#3912: review checks are **5 questions at 80% (4 of 5)**, `game` is null, and each lesson has a separate 12-item practice
bank. With batch 1 (#3925), this completes the 28 Grade 1 Math lessons.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m4-l05 | MA.1.GR.1.3 | Tile and Tower Builder: Putting Shapes Together and Taking Them Apart | ed29c064773a8be2970fa540010d602ff15a95050387fa4c02bc0c15260ed75e |
| grade-1/math/m4-l06 | MA.1.GR.1.4 | Shapes Around Lanternkeep: Finding Shapes in Real Things | 6b8649ea06d1b67abe1b21bce919d4f90c5a7745ef56a4c5a6025004333ad271 |
| grade-1/math/m4-l07 | MA.1.FR.1.1 | Fair Shares at the Feast: Halves and Fourths | 9c8678f95b3ce52023cd17e55a8a4c0f3f6e73efdf5d1356aa6f4f6c7a13312c |
| grade-1/math/m4-l08 | MA.1.M.2.1 | The Tower Clock: Telling Time to the Hour and Half Hour | 8d5d5bdc0b2a1769575684fbea7cba7182d776c9ac6bc3db6d886ce73a5eda4b |

## Shape

The builder, theme and lesson shape are the same as batch 1: medieval-times v1 (Rowan), and 12 choose-one practice
items per lesson in `private-practice/`. There are no shape or clock figure kinds, so shapes and clocks are given in
words. A clock reads, for example: "The minute hand points to 6 and the hour hand is halfway between 4 and 5."

## Separation

- **M4-L05:**
  - Worksheet: 6 triangles make a hexagon; the ice cream cone; a square cut into triangles; 2 squares make a
    rectangle; 2 cubes make a prism; no gaps or overlaps.
  - Checks: triangles to trapezoid; trapezoids to hexagon; semi-circles; rows and stacks of squares; cubes counted in
    prisms and towers.
  - I removed items the scripts and I found:
    - A corner-to-corner rectangle cut, which the worksheet's square cut answers.
    - "Cut a rectangle into 2 squares", the reverse of the worksheet's "2 squares make a rectangle".
    - Two practice items that revealed "3 triangles make a trapezoid".
- **M4-L06:** every object appears in one part only.
  - Check flat-shape items give clues worded differently from the worksheet's. For example, "as wide as it is tall"
    in the check, where the worksheet says "4 sides the same length".
  - I replaced two check objects: the shoe box, which was too close to the worksheet's cereal box, and the
    "block with 6 square faces", which the worksheet's dice answer gives away.
- **M4-L07:**
  - Worksheet: halves only.
  - Checks: fourths only (how many, the name, a quarter, unequal fourths, different ways to cut fourths).
  - Practice: compares halves with fourths, and counts halves.
- **M4-L08:**
  - Every time (hour or half hour) is in one part only. Teaching uses 3:00 and 7:30. The worksheet uses 9:00, 4:30,
    2:30, 11:00, 6:00, 8:30, 10:30 and 5:00. The checks use the other 14.
  - Practice reuses only worksheet and teaching times. A script over prompts and answers found no check time anywhere
    else.
  - I replaced worksheet "how many minutes in half an hour?", because it answered the typed "minutes past" checks.
- `tools/famcheck.py`: 0 shared families. `tools/storyfam.py` gives only single small numbers in these word lessons,
  such as 2 squares and 2 halves. I checked each by hand; none shares a combination, object, fact or time with a check.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 standards merged (#3555 method). No problems in
  any lesson. Print files were regenerated with main's `lesson-print.mjs`.
- `evidence/probe.txt`, highest share of mastery / review draws:

  | Lesson | Mastery | Review |
  | --- | --- | --- |
  | L05 | 0.0% | 0.0% |
  | L06 | 0.2% | 1.9% |
  | L07 | 0.0% | 0.0% |
  | L08 | 0.1% | 1.6% |

  - L06 and L08 are word-choice lessons. L06 has four choices in its check pools. L08 has three typed "minutes past
    the hour" items and a ninth say-time item, which bring its review share down from 4.0%.
  - In L08 all three clock choices have the same minutes, so the hour has to be read. The right hour is in turn the
    smallest, middle and largest.
- Practice items have not been through a temporary game-pin trial or `check-separate` yet.

## Judgement calls for the reviewer

- **M4-L05:** flat and solid shapes are never composed together (clarification 3). "A circle" appears only as the result
  of 2 semi-circles.
- **M4-L06:** real objects are modelled "best", not exactly, as the guide says (a funnel, a half-moon cookie).
- **M4-L07:** fractions are named in words only (clarification 1).
- **M4-L08:** no a.m. or p.m. (clarification 1). The link to halves of a circle is taught.
- No resident Gemma pre-check was run.
