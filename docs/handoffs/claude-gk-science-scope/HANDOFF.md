# Kindergarten Science scope, Freeze 1 (GK-SPRINT-100; claim in room #3629): handoff to Chad

Author: `claude`. Staged draft only. Nothing here is installed, pinned, merged or pushed, and the parent has not
approved it. Same shape as the passed Kindergarten math scope (`claude-gk-math-scope-freeze-2`, #3565).

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-k/science-standards.json` | 19 rows, `grade: 0`, one per SC.K.* benchmark |
| `candidate/inputs/standards/grade-k/science-kinds.json` | 19 kinds, all `auto` |
| `candidate/content/curriculum/grade-k/science-scope.json` | four maps, 19 lessons (5, 5, 5, 4) |
| `build.py` | builds the three candidate files from the saved pages and the sequence written in it |
| `source/cpalms/p1547.html` to `p1565.html` | the 19 CPALMS benchmark pages as fetched |

## Source

Each row's text, body of knowledge (stored as `strand`) and big idea (stored as `cluster`, in the same
"name :- description" form as the Grade 3 science rows) come from the public CPALMS benchmark page
`https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>`, ids 1547 to 1565, fetched with curl on
2026-12-23. `build.py` refuses a page whose code is not SC.K.*, whose subject is not Science, whose grade is not K,
whose date is not 02/08 or whose status is not State Board Approved. Count by body of knowledge: Nature of Science 5
(N.1.1 to N.1.5), Earth and Space Science 6 (E.5.1 to E.5.6), Physical Science 5 (P.8.1, P.9.1, P.10.1, P.12.1,
P.13.1), Life Science 3 (L.14.1 to L.14.3). None of the 19 pages carries a remark, clarification or example, so
those lists are empty. The only tidy-up is that runs of white space become one space. Benchmark text is not reworded.

Ids 1546 and 1566 on either side are a language arts benchmark and SC.1.N.1.1, so the run of 19 is complete as
CPALMS numbers it. I did not find a twentieth SC.K benchmark elsewhere, but see "Not checked".

## Sequence

| Map | World | Guide | Lessons |
| --- | --- | --- | --- |
| 1 | ocean-explorers v1 | Marina | L.14.1, N.1.2, N.1.5, N.1.4, P.8.1 |
| 2 | robots-and-inventors v1 | Beeper | P.9.1, P.12.1, P.13.1, E.5.1, P.10.1 |
| 3 | space-adventures v1 | Cosmo | E.5.2, E.5.3, E.5.4, E.5.5, E.5.6 |
| 4 | animals v1 | Pip | L.14.3, L.14.2, N.1.3, N.1.1 |

One lesson per benchmark; none is split. Gravity (E.5.1) sits in Map 2 after push and pull, not with the sky
lessons, because a child meets it by dropping things. Records (N.1.3) and working with a partner (N.1.1) close the
year so they can draw on a real observation of plants and animals.

## Checks I ran

- `python3 build.py`: 19 rows; 19 lessons; asserts that every benchmark is taught exactly once.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/claude-gk-science-scope/candidate/content/curriculum/grade-k/science-scope.json --check --inputs docs/handoffs/claude-gk-science-scope/candidate`:
  19 lessons, no problems (on main `87237117`).

## Not checked, and judgement calls for the reviewer

- I did not compare the saved pages against the Florida science standards document, or confirm from a second source
  that Kindergarten has exactly these 19 benchmarks.
- All 19 are classed `auto`. Most ask the child to observe, investigate, sort, draw or work with a partner. The
  scope's first open question lists the eleven strongest cases for a hands-on or parent-reviewed mission and says
  how I propose to cover them (check for what can be chosen, adult sees the real work in Apply and explain). This is
  the biggest judgement call in the packet and differs from how Grade 3 science classes similar benchmarks.
- Game style numbers are placeholders from the calm and board set that keep the scope tool's check valid. No bundle
  is pinned.
- Prerequisite order and the map order are my reading of the benchmarks, not a published progression.
- Safety notes are in the scope intro only; there are no lessons yet, and the lesson checker was not run with these
  inputs.
