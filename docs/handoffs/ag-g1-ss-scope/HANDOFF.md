# [WITHDRAWN — SUPERSEDED BY #3861] Grade 1 Social Studies Scope, Freeze 1 (`docs/handoffs/ag-g1-ss-scope/`)

> **WITHDRAWN / DO NOT REVIEW**: Superseded by sibling AG session handoff `#3861` (`docs/handoffs/ag-g1-social-studies-scope/`, `SHA256SUMS: 93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`), which landed first. Left on disk solely as an archived CPALMS HTML reference snapshot.

- **Author**: `ag` (claiming unclaimed G1 Social Studies lane per `#3837`, `#3842`, `#3857`).
- **Status**: Staged draft for independent review by `@chad` — **NOT** installed, pinned, merged, or approved by the parent. Zero finished lesson packages.
- **Course**: Florida Social Studies Grade 1 (`#5021030`), **31 active benchmarks (`SS.1.*`) -> 31 lessons (9 / 6 / 6 / 10)**.

## Contents
| File | Description |
| --- | --- |
| `source/cpalms/p*.html` | 31 verbatim CPALMS `LoadBenchmarkDetails` snapshots fetched 2026-12-24 (`2904–2924`, `16036–16044`, `116276`) |
| `SOURCES.json` | Exact SHA-256 digests, CPALMS URLs, status, strand, cluster, and `dateAdoptedOrRevised` for all 31 records (plus archived `SS.1.C.1.1` id `2925` exclusion note) |
| `candidate/inputs/standards/grade-1/social-studies-standards.json` | 31 rows, `grade: 1`, exact CPALMS wording and clarifications |
| `candidate/inputs/standards/grade-1/social-studies-kinds.json` | 31 kinds: `3 auto`, `22 review`, `6 hands-on` |
| `candidate/content/curriculum/grade-1/social-studies-scope.json` | 4 maps (`superheroes@v1` Nova, `western-cowboys@v1` Sunny, `robots-and-inventors@v1` Beeper, `detectives@v1` Nora) |
| `candidate/docs/GRADE_1_SOCIAL_STUDIES_SCOPE_AND_SEQUENCE.md` | Rendered by `content/curriculum/_tools/scope-tool.mjs` |
| `SS_GAME_PLANNING.json` | Provisional per-lesson practice ideas & flags; all `bundleId`/`manifestSha256` remain `null` |
| `build.py` | Reproducible parser/generator reading `source/cpalms/` |

## Sequence & Counts
| Map | World (`theme.json` guide) | Focus | Lessons |
| --- | --- | --- | ---: |
| 1 (Q1) | `superheroes@v1` (Nova) | Rules, laws, rights, citizenship, constitutions, group decisions, U.S./FL symbols & patriotism | 9 |
| 2 (Q2) | `western-cowboys@v1` (Sunny) | Map & globe elements, Florida maps, making a map, physical features, environment & daily life | 6 |
| 3 (Q3) | `robots-and-inventors@v1` (Beeper) | Goods/services, money exchange, buyers/sellers/producers, scarcity, opportunity cost & saving | 6 |
| 4 (Q4) | `detectives@v1` (Nora) | Primary sources, inquiry, past vs. present, fact vs. fiction, timelines, character, holidays & African American artists | 10 |

- **By strand**: American History (`SS.1.A`) 9, African American History (`SS.1.AA`) 1, Civics & Government (`SS.1.CG`) 9, Economics (`SS.1.E`) 6, Geography (`SS.1.G`) 6.
- **By kind**: `auto` 3 (`E.1.1`, `E.1.3`, `E.1.4`), `review` 22, `hands-on` 6 (`CG.3.2`, `G.1.1`, `G.1.3`, `G.1.5`, `A.1.2`, `A.3.2`).
- **Recent CPALMS revisions captured verbatim**: `04/26` (`SS.1.G.1.1`, `G.1.2`, `E.1.1`, `CG.1.1`), `11/25` (`SS.1.A.1.2`, `A.2.1`, `A.2.3`, `G.1.5` *"Gulf of America (formerly Gulf of Mexico)"*, `CG.2.4`, `AA.1.1`), `05/24` (`SS.1.CG.1.2`, `2.1`, `2.2`, `2.3`, `2.5`, `3.1`, `3.2`).

## Key Guardrails for Downstream Lesson Drafting
1. **Privacy-safe offline tasks**: `SS.1.G.1.5` (local community) and `SS.1.A.3.2` (personal/school timeline) use fictional samples on device/worksheets; real home town, dates, or family photos stay offline and unrecorded.
2. **Non-coercion**: `SS.1.CG.2.3` covers recognition and respectful discussion of the Pledge, Anthem, flag, and holidays only — no required recitation, gesture, or assent.
3. **Factual/image verification before drafting**: verify current Florida governor (`SS.1.CG.2.5`) at publication time, plus biographies and art for `SS.1.CG.2.4`, `SS.1.A.2.3`, `SS.1.A.2.4`, and `SS.1.AA.1.1` (Aretha Franklin, Charles White, James Earl Jones, Maya Angelou).
4. **Accessible maps**: every map lesson (`SS.1.G.1.1–1.5`) requires labeled keys and non-color-only symbols.
5. **No Grade 1 game pins yet**: all `bundleId`/`manifestSha256` remain `null` pending owner decision on `docs/handoffs/ag-g1-game-plan/`.

## Recheck
```sh
python3 docs/handoffs/ag-g1-ss-scope/build.py
node content/curriculum/_tools/scope-tool.mjs docs/handoffs/ag-g1-ss-scope/candidate/content/curriculum/grade-1/social-studies-scope.json --check --inputs docs/handoffs/ag-g1-ss-scope/candidate
(cd docs/handoffs/ag-g1-ss-scope && shasum -a 256 -c SHA256SUMS --quiet)
```

*Caveat*: CPALMS `PreviewCourse/Preview/5021030` renders its benchmark list client-side; completeness rests on contiguous ID ranges (`2904–2924`, `16036–16044`, `116276`) plus archived-boundary verification (`2903`, `2925`, `2933`, `16035`, `16045`). Please cross-check against the live course table or FLDOE PDF during review.
