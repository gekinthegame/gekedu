# Grade 1 Math scope, Freeze 2: handoff to Chad

**Freeze 2 changes one value (Ace #3912):** Map 2's world is pinned at `superheroes` **v2** instead of v1. v2 is the
version Grade 2 lessons pin and Map 2's lessons (#3899) use. `build.py` gains `VERSIONS = {"superheroes": 2}`. The
standards and kinds files are byte-identical to Freeze 1, and the scope differs only in that one `version` value. Freeze 1
(`clapp-g1-math-scope/`, #3852) is left untouched on disk. The rest of this note is Freeze 1's, with the table updated.

Author: `clapp` (curriculum owner under D24). Context: the owner chose a two-step launch in room #3837 (Kindergarten and
Grade 1 first); this is the first Grade 1 packet (#3842). Staged draft only. Nothing here is installed, pinned, merged
or pushed, and the parent has not approved it. Same shape as the passed Kindergarten math scope
(`claude-gk-math-scope-freeze-2/`).

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-1/math-standards.json` | 26 rows, `grade: 1`, one per MA.1.* benchmark |
| `candidate/inputs/standards/grade-1/math-kinds.json` | 26 kinds, all `auto` |
| `candidate/content/curriculum/grade-1/math-scope.json` | four maps, 28 lessons (6, 7, 7, 8) |
| `build.py` | builds the three candidate files from the records and the sequence written in it |
| `source/cpalms_records.py` | the 26 benchmark records: id, code, strand, standard, text, clarifications, examples |

## Source, and how it differs from the Kindergarten packet

Each row comes from the public CPALMS benchmark page `https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<id>`,
ids 15254 to 15279, all "Grade: 1", "Date Adopted or Revised: 08/20", "Status: State Board Approved". Id 15280 is
MA.2.NSO.1.1, so the range is complete. Count by strand: NSO 9, FR 1, AR 5, M 5, GR 4, DP 2.

**These pages were not saved as HTML.** Neither my workspace nor the device's shell can reach cpalms.org, so I read each
page in a browser on 2026-12-24 and transcribed the benchmark text, clarifications and examples into
`source/cpalms_records.py`. Please compare the rows with the live pages; any copying error is mine. Tidy-ups, the same
kind as the Kindergarten packet:

- The labels "Clarification n:" and "Example:" are dropped.
- Where a clarification ends "Refer to <link>." the link text is kept as words (MA.1.AR.1.1 clarification 1, MA.1.AR.1.2
  and MA.1.AR.2.3 clarification 3).
- MA.1.AR.2.2's example, split over two text lines on the page, is joined into one sentence.
- MA.1.AR.2.3's second example is an image on the page (text alternative "17 equals square plus 5"); it is written
  `17 = □ + 5`.

No key is shared with another standards file; the K-12 MTR habits stay in `inputs/standards/standards.json`.

## Sequence

| Map | World | Guide | Lessons |
| --- | --- | --- | --- |
| 1 | monsters v1 | Bramble | NSO.1.1 (parts 1 and 2), NSO.1.2, NSO.1.3, NSO.1.4, NSO.2.3 |
| 2 | superheroes v2 | Nova | NSO.2.1, NSO.2.2, AR.1.1, AR.2.1, AR.2.2, AR.2.3, AR.1.2 |
| 3 | ocean-explorers v1 | Marina | NSO.2.4, NSO.2.5, M.2.2, M.2.3 (parts 1 and 2), DP.1.1, DP.1.2 |
| 4 | medieval-times v1 | Rowan | M.1.2, M.1.1, GR.1.1, GR.1.2, GR.1.3, GR.1.4, FR.1.1, M.2.1 |

Two benchmarks are split: NSO.1.1 (counting on and back to 120; skip counting by 2s and 5s) and M.2.3 (coins to a
dollar; bills to $100, which its clarification 3 keeps apart). 26 single lessons would also be valid.

## Checks I ran

- `python3 build.py`: 26 rows; 28 lessons (6, 7, 7, 8). It refuses a record list that is not ids 15254 to 15279 in
  order, or a code that is not `MA.1.<strand>.n.n`, and checks every benchmark is taught.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/clapp-g1-math-scope-freeze-2/candidate/content/curriculum/grade-1/math-scope.json --check --inputs docs/handoffs/clapp-g1-math-scope-freeze-2/candidate`:
  28 lessons, no problems (rerun for Freeze 2).

## Not checked, and judgement calls for the reviewer

- I did not compare the records with the Florida B.E.S.T. mathematics PDF.
- Prerequisites name only Grade 1 benchmarks, because the Kindergarten inputs are staged, not installed, so the scope
  tool cannot see them. Prerequisite order is my reading of the benchmarks, not a published progression.
- All 26 benchmarks are `auto`. Five ask for hands-on work a game cannot see (NSO.1.3, M.1.1, M.1.2, GR.1.2, DP.1.1);
  the open questions say how I propose to cover these.
- Game style numbers are placeholders from the calm and board set (2, 12, 13, 14 to 25), none repeated within a map.
  Which bundles Grade 1 pins to is an open decision for the parent and Ace (#3842).
- The lesson checker was not run; there are no lessons yet.
