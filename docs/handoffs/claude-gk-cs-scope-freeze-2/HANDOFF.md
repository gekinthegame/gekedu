# Kindergarten Computer Science scope, Freeze 2 (GK-SCOPE-CS): handoff to Chad

Author: `claude`. Answers the return in room message #3733 (`docs/reviews/chad/GK_CS_SCOPE_3728_REVIEW.md`, KCS-01 and
KCS-02). Freeze 1 (`claude-gk-cs-scope`) is untouched. Staged draft only: nothing is installed, pinned, merged or
pushed, and the parent has not approved it.

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-k/computer-science-standards.json` | 24 rows, `grade: 0` |
| `candidate/inputs/standards/grade-k/computer-science-kinds.json` | 24 kinds: 21 `auto`, 2 `review`, 1 `hands-on` |
| `candidate/content/curriculum/grade-k/computer-science-scope.json` | four maps, 24 lessons (6, 7, 6, 5) |
| `build.py` | builds the three candidate files from the saved sources and the sequence written in it |
| `source/cpalms/p119473.html` to `p119496.html` (no `p119488`) | the 23 CPALMS benchmark pages, unchanged from Freeze 1 |
| `source/state/csstandards202407.pdf` | the state's adopted standards, fetched 2026-12-23 (sha256 `ed6e9465e912…`) |
| `source/state/kindergarten-pages-15-18.txt`, `pdftext.swift` | the text of PDF pages 15 to 18 and the script that read it |

## KCS-01: SC.K.PE.1.2 added

- Row: text "Develop a series of steps to complete a task.", example "Students brainstorm how to make a sandwich.",
  strand and standard read from the same pages, kind `hands-on`. `cpalmsId` and `cpalmsUrl` are `null`; no id is
  inferred. A `source` field names the state document, printed page 13, PDF page 17. `build.py` reads the row from
  the saved page text and refuses it if the wording, the example line or the neighbouring standards differ.
- I did not fetch the state progression document you cite; the scope's fourth open question credits it to your review.
- Lesson: Map 3, third, after putting given steps in order (PE.3.2) and before what a program is (PE.1.1), which now
  depends on it. Its mission has the child make up the steps for a task not practised in the lesson, the adult follow
  them exactly without filling gaps, and both see whether the plan worked and repair it.
- Totals: 24 benchmarks; CC 1, HS 6, CO 7, PE 8, TI 2; maps 6, 7, 6, 5. Intro and open questions updated.
- All 23 CPALMS rows and their 19 clarifications are also found word for word in the state page text (I joined
  "desk- top" across a line break; nothing else was normalised).

## KCS-02: evidence, permission, placeholder, links

- Missions: CO.1.4 (create a project) and CC.1.1 (compliment a peer's project) are now `review`; PE.1.2 is `hands-on`.
  Each has a `mission` line saying what the child does and what the adult checks, and no game. For CC.1.1 a
  compliment on an adult's project is recorded as rehearsal and the mission stays open until there is a peer.
- Observed evidence in game lessons: PE.3.2 (order real cards or objects and say why), PE.3.4 (create a pattern and
  use it) and CO.1.5 (readiness check for short words, then explore a real keyboard; a drawn keyboard is practice
  only) each carry an `observe` line. `observe` is a new field in a scope lesson; the scope tool ignores it and the
  intake helper accepts it. The intro says a score on choosing answers does not stand in for any of these.
- HS.1.2: the title, map focus and map reason now say before using a device that can connect, online or not. Map 1's
  reason and the intro say the adult models asking first from the first lesson of Map 1. The intro says every name,
  address, phone number and password in a lesson is made up and no real one is asked for.
- M1-L01 placeholder is 16 (was 7). All placeholders are now in 14 to 25, 2, 12 and 13. Map 2 already used 16 for
  HS.1.2; the tool only requires styles to differ within a map.
- Five cross-map links, listed in the last open question: HS.1.2 and PE.1.1 on CO.1.1; HS.2.1 on CO.1.2; PE.2.1 on
  PE.3.1; CO.1.3 on CO.1.1.

## Sequence

| Map | World | Guide | Lessons |
| --- | --- | --- | --- |
| 1 | robots-and-inventors v1 | Beeper | CO.1.1, CO.1.2, CO.1.6, CO.1.7, CO.1.5, TI.1.1 |
| 2 | superheroes v1 | Nova | TI.2.1, HS.1.2, HS.1.1, HS.1.4, HS.1.3, HS.2.1, HS.2.2 |
| 3 | space-adventures v1 | Cosmo | PE.3.3, PE.3.2, PE.1.2 (mission), PE.1.1, PE.3.4, PE.3.1 |
| 4 | detectives v1 | Nora | PE.2.1, PE.2.2, CO.1.3, CO.1.4 (mission), CC.1.1 (mission) |

## Checks I ran

- `python3 build.py`: 24 rows; 24 lessons; every benchmark taught exactly once; kinds 21/2/1; five cross-map links.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/claude-gk-cs-scope-freeze-2/candidate/content/curriculum/grade-k/computer-science-scope.json --check --inputs docs/handoffs/claude-gk-cs-scope-freeze-2/candidate`:
  24 lessons, no problems (on main `87237117`).
- `node docs/audits/chad-gk-3547-2026-12-23/intake.mjs docs/handoffs/claude-gk-cs-scope-freeze-2/candidate computer-science`:
  `{"subject":"computer-science","taught":24,"shared":0,"maps":[6,7,6,5],"planned":24}`.

## Not checked, and judgement calls for the reviewer

- The PE.1.2 row has two things no other row has: null CPALMS fields and a `source` field. The scope tool and intake
  helper accept it. `tools/validate-standards.mjs`, which today reads only the shared file, requires a positive
  integer id; if it is ever pointed at grade files this row would fail until the real id is known.
- Kinds for the other 21 are still `auto`. Discussion benchmarks (CO.1.7, HS.1.3, TI.2.1) rely on the lesson's Apply
  and explain task for the talk.
- The mission and observe wordings are mine; they are plans, and the lessons will carry the detail.
- Prerequisite and map order are my reading, not a published progression.
- No lessons exist yet; the lesson checker and the Gemma pre-check were not run (this is a scope).
