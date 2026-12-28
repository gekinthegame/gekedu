# Kindergarten Computer Science scope, Freeze 1 (GK-SCOPE-CS; assigned in room #3720): handoff to Chad

Author: `claude`. Staged draft only. Nothing here is installed, pinned, merged or pushed, and the parent has not
approved it. Same shape as the passed Kindergarten science scope (`claude-gk-science-scope`, #3641).

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-k/computer-science-standards.json` | 23 rows, `grade: 0`, one per SC.K.* computer science benchmark |
| `candidate/inputs/standards/grade-k/computer-science-kinds.json` | 23 kinds, all `auto` |
| `candidate/content/curriculum/grade-k/computer-science-scope.json` | four maps, 23 lessons (6, 7, 5, 5) |
| `build.py` | builds the three candidate files from the saved pages and the sequence written in it |
| `source/cpalms/p119473.html` to `p119496.html` (no `p119488`) | the 23 CPALMS benchmark pages as fetched |

## Source

The assignment named the `SC.K2.CS-*` band. Those are the 2016 codes; the shared `standards.json` holds Grade 2
computer science as the 2024 `SC.2.CC/CO/HS/PE/TI` benchmarks, so this packet uses the matching Kindergarten set,
`SC.K.CC/CO/HS/PE/TI`.

Each row's text, strand, standard (stored as `cluster`) and clarifications come from the public CPALMS benchmark page
`https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>`, fetched with curl on 2026-12-23. `build.py`
refuses a page whose code is not SC.K.(CC|CO|HS|PE|TI), whose subject is not Computer Science, whose grade is not K,
whose date is not 07/24 or whose status is not State Board Approved, and refuses anything between the benchmark text
and "General Information" that is not a numbered clarification. Count by strand: Communication and Collaboration 1
(CC.1.1), Personal Health and Safety 6 (HS.1.1 to 1.4, HS.2.1, 2.2), Computing Components 7 (CO.1.1 to 1.7),
Programming and Software Engineering 7 (PE.1.1, PE.2.1, 2.2, PE.3.1 to 3.4), Technological Impact 2 (TI.1.1, TI.2.1).
Fifteen pages carry clarifications (19 in all, kept word for word); none carries an example. The only tidy-up is that
runs of white space become one space. Benchmark text is not reworded.

How the run was found: I fetched ids 119466 to 119524, the gap between the shared K-12 habits (119459 to 119465) and
Grade 2 (119525 on). Ids 119466 to 119472 and 119488 return "Invalid Page"; 119473 to 119496 are Kindergarten;
119497 to 119524 are Grade 1. Only the Kindergarten pages are kept in `source/`.

The seven `SC.K12.CTR.*` habits are already rows of the shared `standards.json` (kind `habit`). They are not copied
into the Kindergarten file and are not lessons.

## Sequence

| Map | World | Guide | Lessons |
| --- | --- | --- | --- |
| 1 | robots-and-inventors v1 | Beeper | CO.1.1, CO.1.2, CO.1.6, CO.1.7, CO.1.5, TI.1.1 |
| 2 | superheroes v1 | Nova | TI.2.1, HS.1.2, HS.1.1, HS.1.4, HS.1.3, HS.2.1, HS.2.2 |
| 3 | space-adventures v1 | Cosmo | PE.3.3, PE.3.2, PE.1.1, PE.3.4, PE.3.1 |
| 4 | detectives v1 | Nora | PE.2.1, PE.2.2, CO.1.3, CO.1.4, CC.1.1 |

One lesson per benchmark; none is split. Rules (TI.2.1) opens the safety map because each safety lesson after it is a
rule with a reason. Routines (PE.3.3) come before sequencing and programs so that "steps in order" starts from the
child's own day. Sorting (PE.3.1) closes Map 3 and leads into data in Map 4.

## Checks I ran

- `python3 build.py`: 23 rows; 23 lessons; asserts that every benchmark is taught exactly once.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/claude-gk-cs-scope/candidate/content/curriculum/grade-k/computer-science-scope.json --check --inputs docs/handoffs/claude-gk-cs-scope/candidate`:
  23 lessons, no problems (on main `87237117`).

## Not checked, and judgement calls for the reviewer

- I did not compare the saved pages against the Florida computer science standards document, or confirm from a second
  source that Kindergarten has exactly these 23 benchmarks. In particular id 119488 is invalid and I read it as an
  unused id, not a missing SC.K.PE.1.2 (the scope's fourth open question).
- All 23 are classed `auto`. Grade 2 classes handling devices as hands-on and creating a product as parent-reviewed.
  The scope's first open question names the benchmarks where a mission may be the better fit, most of all CO.1.4
  (create a project) and CC.1.1 (feedback on a peer's project). This is the biggest judgement call in the packet.
- CO.1.5 (keyboard through CVC words) depends on letter knowledge from Kindergarten ELA and on answer types the app
  has for this grade (third open question).
- SC.K.* is also the prefix of the Kindergarten science codes. Keys differ by subject (`computer-science/SC.K.CO.1.1`
  against `science/SC.K.E.5.1`) and the strand letters do not overlap, but anything that looks codes up without the
  subject would need care.
- Game style numbers are placeholders from the catalog that keep the scope tool's check valid. No bundle is pinned.
- Prerequisite order and the map order are my reading of the benchmarks, not a published progression. Four
  prerequisites cross maps (HS.1.2 and PE.1.1 on CO.1.1; HS.2.1 on CO.1.2; PE.2.1 on PE.3.1).
- Safety and privacy notes are in the scope intro only; there are no lessons yet, and the lesson checker was not run
  with these rows.
- The Gemma pre-check was not run: this is a scope, not a lesson.
