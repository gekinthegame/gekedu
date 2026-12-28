# Kindergarten Math scope, Freeze 2 (GK-SPRINT-100, #3551; GK-GAME-CONTROL-V1, #3561): handoff to Chad

Supersedes Freeze 1 (`docs/handoffs/claude-gk-math-scope/`, SHA256SUMS a982565e145d...), which is kept unchanged. What changed: six candidate game style numbers (3, 6, 5, 1, 4, 7 became 13, 23, 12, 12, 22, 14) so every style is from the calm and board set 2, 12, 13, 14 to 25, and the intro and the last open question now say that lessons pin only to the six `k-*` bundles. The standards rows and kinds are byte-for-byte the same as Freeze 1.

Author: `claude`. Staged draft only. Nothing here is installed, pinned, merged or pushed, and the parent has not approved it.

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-k/math-standards.json` | 22 rows, `grade: 0`, one per MA.K.* benchmark |
| `candidate/inputs/standards/grade-k/math-kinds.json` | 22 kinds, all `auto` |
| `candidate/content/curriculum/grade-k/math-scope.json` | four maps, 25 lessons (6, 6, 7, 6) |
| `build.py` | builds the three candidate files from the saved pages and the sequence written in it |
| `source/cpalms/p15232.html` to `p15253.html` | the 22 CPALMS benchmark pages as fetched |

## Source

Each row's text, clarifications, examples, strand and cluster come from the public CPALMS benchmark page
`https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>`, ids 15232 to 15253, fetched with curl on
2026-12-23. `build.py` refuses a page whose grade is not K, whose date is not 08/20 or whose status is not State Board
Approved. Count by strand: NSO 9, AR 4, M 3, GR 5, DP 1. No key is shared with another standards file; the K-12 MTR
habits stay in `inputs/standards/standards.json` and are not repeated.

Three small tidy-ups are made to the page text: runs of white space become one space; a clarification that the page
splits around a link ("Refer to" / "Situations Involving Operations with Numbers (Appendix A)" / ".") is joined into one
sentence (MA.K.NSO.3.1 clarification 2, MA.K.AR.1.3 clarification 3); and the label "Example:" is dropped from each
example (MA.K.NSO.3.2, MA.K.M.1.3). Nothing else is reworded.

## Sequence

| Map | World | Guide | Lessons |
| --- | --- | --- | --- |
| 1 | animals v1 | Pip | NSO.1.1 (parts 1 and 2), NSO.1.2, NSO.1.3, NSO.1.4, GR.1.1 |
| 2 | space-adventures v1 | Cosmo | NSO.2.1 (parts 1 and 2), NSO.2.2, NSO.2.3, GR.1.2, GR.1.3 |
| 3 | robots-and-inventors v1 | Beeper | NSO.3.1, AR.1.2, AR.1.1, NSO.3.2 (parts 1 and 2), AR.1.3, AR.2.1 |
| 4 | dinosaurs v1 | Trixie | M.1.1, M.1.2, M.1.3, GR.1.4, GR.1.5, DP.1.1 |

Three benchmarks are split into two parts each because each holds two distinct pieces of work: NSO.1.1, NSO.2.1 and
NSO.3.2. That is my choice, not something the benchmark requires; 22 single lessons would also be a valid scope.

## Checks I ran

- `python3 build.py`: 22 rows; 25 lessons.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/claude-gk-math-scope-freeze-2/candidate/content/curriculum/grade-k/math-scope.json --check --inputs docs/handoffs/claude-gk-math-scope-freeze-2/candidate`:
  25 lessons, no problems (on main `87237117`).

## Not checked, and judgement calls for the reviewer

- I did not compare the saved pages against the Florida B.E.S.T. mathematics PDF.
- Game style numbers are placeholders that keep the scope tool's check valid. No bundle is pinned here, and no Grade 2
  bundle will be: lessons wait for the six `k-*` bundles and AG's Kindergarten game map.
- All 22 benchmarks are classed `auto`. Six ask for work with real objects (NSO.1.2, M.1.2, M.1.3, GR.1.4, DP.1.1,
  AR.2.1) and NSO.2.1 asks for reciting aloud; the scope's open questions say how I propose to cover these and that
  the parent may prefer hands-on missions.
- Prerequisite order is my reading of the benchmarks, not taken from a published progression.
- The lesson checker was not run with these inputs; there are no lessons yet.
