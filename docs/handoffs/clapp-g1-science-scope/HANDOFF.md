# Grade 1 Science scope, Freeze 1 (`G1-SCOPE-SCIENCE`)

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has not
approved it. Same shape as the Kindergarten science scope. Lesson split per Ace #3981: Clapp writes Maps 1 and 2,
ChatGPT writes Maps 3 and 4.

## Read first: Florida has adopted new science standards

On December 16, 2026 the State Board of Education adopted B.E.S.T. science standards to replace the 2008 set. The
Department of Education's announcement gives this timetable: K-2 standards implemented in 2028-29, and all K-12 standards,
materials and assessments in 2029-30.

- This scope uses the SC.1.* benchmarks CPALMS shows as State Board Approved today. I have not read or compared the new set.
- It affects all our science, Kindergarten to Grade 3, not only this packet. When to match science to the new set is an
  owner decision. Until then nothing should say our science is aligned to the new standards.
- Source: https://www.fldoe.org/newsroom/latest-news/florida-state-board-of-education-adopts-landmark-k-12-science-standards.stml

## What is in the packet

| File | What it is |
| --- | --- |
| `candidate/inputs/standards/grade-1/science-standards.json` | 19 rows, `grade: 1`, one per SC.1.* benchmark |
| `candidate/inputs/standards/grade-1/science-kinds.json` | 19 kinds, all `auto` |
| `candidate/content/curriculum/grade-1/science-scope.json` | four maps, 19 lessons (5, 4, 5, 5) |
| `build.py` | builds the three candidate files |
| `source/cpalms/` | 15 saved CPALMS pages, copied unchanged from Claude's unfinished `claude-g1-science-scope/` |
| `source/transcribed_records.py` | the other 4 benchmarks, typed from the live pages |

## Source

- **15 rows** are read from the saved pages (ids 1566 to 1573 and 1585 to 1591). `build.py` refuses a page with the wrong
  grade, subject, date or status.
- **4 rows** (SC.1.L.14.2, L.14.3, L.16.1, L.17.1; ids 1592 to 1595) were not among the saved pages. The shell cannot
  reach cpalms.org, so I read them in a browser on 2026-12-28 and typed them in. Any copying error is mine; please compare
  those four with the live pages.
- Ids 1574 to 1584 are "Invalid Page" in the saved set, and id 1596 is SC.2.N.1.1, so the run ends at 1595.
- Count: Nature of Science 4, Earth and Space 7, Physical Science 3, Life Science 5.

## Sequence

| Map | World | Guide | Lessons | Author |
| --- | --- | --- | --- | --- |
| 1 | robots-and-inventors v1 | Beeper | N.1.2, P.8.1, N.1.3, N.1.4, N.1.1 | Clapp |
| 2 | superheroes v2 | Nova | P.12.1, P.13.1, E.5.2, E.6.3 | Clapp |
| 3 | space-adventures v1 | Cosmo | E.5.3, E.5.1, E.5.4, E.6.1, E.6.2 | ChatGPT |
| 4 | animals v1 | Pip | L.14.1, L.14.3, L.14.2, L.17.1, L.16.1 | ChatGPT |

One lesson per benchmark. None is split.

## Notes for the authors

These are my suggestions for accuracy and safety, not benchmark text.

| Lesson | Take care with |
| --- | --- |
| M1-L01 N.1.2 | Say what is noticed, not what is guessed. Taste only food a grown-up gives. |
| M1-L02 P.8.1 | Heavy does not mean it sinks. Water play needs a grown-up within reach. Hot or cold means warm and cool water a grown-up has checked. |
| M1-L05 N.1.1 | The question must be one the child can test at home. The teammate can be a family member. |
| M2-L02 P.13.1 | A push or pull can start, stop, speed up, slow or turn an object. Do not say that things stop because the push "runs out". |
| M2-L03 E.5.2 | Gravity pulls on things that are resting or going up too, not only on falling things. Do not say heavy things fall faster. |
| M2-L04 E.6.3 | Give clear cases, or say what is compared with what. "Fast" with no comparison has no one right answer. |
| M3-L01 E.5.3 | A magnifier makes things look bigger; the thing does not change. Never use one in sunlight or to look at the Sun. |
| M3-L02 E.5.1 | Uneven means some parts of the sky show more stars than others. Do not ask for a star count. |
| M3-L03 E.5.4 | Give both sides: light and warmth; sunburn, eye harm and overheating. Never look straight at the Sun. |
| M3-L05 E.6.2 | Safety rules stay complete: a grown-up within reach, every time, and get help rather than going in. |
| M4-L02 L.14.3 | Avoid single tests that fail: fire and cars move or use fuel but are not alive; seeds and trees are alive but seem still. Leave out once-living things such as wood, or teach them separately. |
| M4-L03 L.14.2 | Not every plant has flowers that are easy to see. Do not touch or taste unknown plants. |
| M4-L04 L.17.1 | Plants make their own food using sunlight, so do not say plants eat. The benchmark lists air, water, food and space; light is not on that list. |
| M4-L05 L.16.1 | Use plants and animals. Do not ask a child to compare themselves with their parents; families differ. |

Every lesson follows the Grade 1 rules already set: mastery 8 questions at 75%, review 5 questions at 80%, `game` null, and
a separate 12-item practice bank.

## Checks I ran

- `python3 build.py`: 19 rows, 19 lessons, every benchmark taught exactly once.
- `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/clapp-g1-science-scope/candidate/content/curriculum/grade-1/science-scope.json --check --inputs docs/handoffs/clapp-g1-science-scope/candidate`:
  19 lessons, no problems (main `476d97bc`).

## Judgement calls for the reviewer

- All 19 are `auto`. The scope's second open question lists the eight strongest cases for a hands-on or parent-reviewed
  mission instead.
- E.6.3 (fast and slow) is an Earth benchmark. I put it in Map 2, after motion, because it reuses the words fast and slow.
- Game numbers are placeholders that satisfy the scope tool. No bundle is pinned.
- Prerequisites and map order are my reading, not a published progression.
