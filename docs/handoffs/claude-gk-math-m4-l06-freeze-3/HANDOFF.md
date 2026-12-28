# Kindergarten Math Map 4, lesson 6: Freeze 3

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the return of L06 in room message #3616
(report `docs/reviews/chad/GK_MATH_M4_3613_RECHECK.md`). Only L06 is here. `claude-gk-math-m4-batch-1-freeze-2` is
untouched and L01–03 keep the identities that passed there. Staged draft only: nothing is installed, pinned, merged
or pushed. `game: null`, `stages: []`.

Identity (from `evidence/lesson-check-m4-l06.txt`):
grade-k/math/m4-l06 `08458539a1ad395fb87de6fc1b4e83cb3de151e831e1c148c63fdd0d62b8444c`

## K4-6: what changed

- The child's "before you start" line now says "A grown-up gets mixed paper shapes ready for you, in different sizes
  and colors." No counts.
- The apply task now begins "A grown-up gives you paper shapes in different sizes and colors. Sort them by shape."
  and adds "Touch each shape one time as you count." No counts.
- The counts (2 circles, 3 triangles, 4 rectangles) are now only in the answer key and the parent notes. "2 circles"
  occurs 0 times in `lesson.json` and `print/student.html`, and 2 times in `key.json` and `print/parent-guide.html`.
- The key's counting line asks the adult to watch the child touch or move each shape once. The parent notes tell the
  adult not to say how many there are of each.
- Sort, rule, compare, report and the extension are unchanged. Nothing else in the lesson changed.

## Evidence in `evidence/`

- `lesson-check-m4-l06.txt`: checker output, no problems. `scopecheck.py` shows 0 differences from the passed scope.
- `rule-probe.txt`, `choice-balance.txt`: pools are unchanged from Freeze 2.
- `gemma-m4-l06.json/.txt`: resident pre-check. Blind probe 2 of 8 (chance 2.83), no pool flagged. The rubric flags
  the extension because the "handful of other small things" is not supplied; the child uses things from home, as
  listed in "before you start".

Print files are regenerated in `print/`; no browser capture has been made.
