# Grade 1 ELA Scope, Freeze 1 (`docs/handoffs/ag-g1-ela-scope/`)

- **Author**: `ag` (claiming unclaimed G1 ELA lane per `#3837`, `#3842`, `#3850`, `#3857`).
- **Status**: Staged draft for independent review by `@chad` — **NOT** installed, pinned, merged, or approved by the parent. Zero finished lesson packages.
- **Course**: Florida Language Arts — Grade One (`#5010042`), **28 active benchmarks (`ELA.1.*`) -> 33 lessons (8 / 8 / 9 / 8)**.

## Contents
| File | Description |
| --- | --- |
| `source/cpalms/p14922.html`..`p14949.html` | 28 verbatim CPALMS `LoadBenchmarkDetails` snapshots fetched 2026-12-24 (`14921` = `ELA.K.V.1.3`; `14950` = `ELA.2.F.1.3`) |
| `SOURCES.json` | Exact SHA-256 digests, CPALMS URLs, status, strand, cluster, `dateAdoptedOrRevised`, and normalization notes |
| `candidate/inputs/standards/grade-1/ela-standards.json` | 28 rows, `grade: 1`, exact CPALMS wording and clarifications (typo `"asfollows:"` -> `"as follows:"` normalized in JSON only; raw HTML untouched) |
| `candidate/inputs/standards/grade-1/ela-kinds.json` | 28 kinds: `5 auto`, `19 review`, `4 hands-on` |
| `candidate/content/curriculum/grade-1/ela-scope.json` | 4 maps (`animals@v1` Pip, `space-adventures@v1` Cosmo, `dinosaurs@v1` Trixie, `detectives@v1` Nora) |
| `candidate/docs/GRADE_1_ELA_SCOPE_AND_SEQUENCE.md` | Rendered by `content/curriculum/_tools/scope-tool.mjs` |
| `ELA_GAME_PLANNING.json` | Provisional per-lesson practice ideas & flags; all `bundleId`/`manifestSha256` remain `null` |
| `build.py` | Reproducible parser/generator reading `source/cpalms/` |

## Sequence & Counts
| Map | World (`theme.json` guide) | Focus | Lessons |
| --- | --- | --- | ---: |
| 1 (Q1) | `animals@v1` (Pip) | Book parts, oral phonological awareness (`F.1.2` p1–3), printing all 52 letters & vocabulary | 8 |
| 2 (Q2) | `space-adventures@v1` (Cosmo) | Systematic phonics (`F.1.3` p1–3), fluency, story elements, moral, narrator & poetry | 8 |
| 3 (Q3) | `dinosaurs@v1` (Trixie) | Text features, topic/details, visuals vs. words, opinions, adjectives, retelling (`R.3.2` p1–2), comparing texts & research | 9 |
| 4 (Q4) | `detectives@v1` (Nora) | Conventions, narrative/opinion/expository writing, revising, offline digital publishing, multimedia & oral presentation | 8 |

- **Split benchmarks (kept in one map)**: `ELA.1.F.1.2` (3 oral parts in Map 1), `ELA.1.F.1.3` (3 phonics parts in Map 2), `ELA.1.R.3.2` (2 retell parts in Map 3).
- **By kind (lessons)**: `auto` 5 (`R.1.4`, `R.2.1`, `R.2.2`, `R.2.4`, `V.1.3`), `review` 24 (19 benchmarks incl. splits), `hands-on` 4 (`C.1.1`, `C.4.1`, `C.5.1`, `C.5.2`).
- **Recent CPALMS revisions captured verbatim**: `11/25` (`ELA.1.F.1.3`, `ELA.1.R.1.3`, `ELA.1.R.1.4`, `ELA.1.C.3.1`, `ELA.1.C.5.1`); all others `08/20`. Shared `ELA.K12.EE.*` habits stay in `inputs/standards/standards.json` and are not duplicated.

## Key Guardrails for Downstream Lesson Drafting
1. **ORAL-ONLY HIDDEN-TEXT HOLD**: `M1-L02`, `M1-L03`, `M1-L04` (`ELA.1.F.1.2`) MUST NOT be pinned to text-display game mode until speech-only/hidden-text delivery is verified (Clarification 1: phonological awareness does not involve print or letter knowledge).
2. **Untimed fluency**: `ELA.1.F.1.4` uses gentle read-aloud observation without countdown timers or speed pressure on screen.
3. **Conventions grading split**: `ELA.1.C.3.1` separates the **5 mastered skills** from the **9 implemented-but-not-yet-mastered skills**.
4. **Offline digital tools privacy**: `ELA.1.C.5.2` (new vs. Kindergarten!) uses adult-guided local/offline tools only — no public upload, external sharing, or child account.
5. **Story moral check**: `ELA.1.R.1.2` includes at least one story without a moral/lesson.
6. **Zero world overlap with G1 Math**: `animals`, `space-adventures`, `dinosaurs`, `detectives` do not overlap Math's `monsters`, `superheroes`, `ocean-explorers`, `medieval-times`.
7. **No Grade 1 game pins yet**: all `bundleId`/`manifestSha256` remain `null` pending owner decision on `docs/handoffs/ag-g1-game-plan/`.

## Recheck
```sh
python3 docs/handoffs/ag-g1-ela-scope/build.py
node content/curriculum/_tools/scope-tool.mjs docs/handoffs/ag-g1-ela-scope/candidate/content/curriculum/grade-1/ela-scope.json --check --inputs docs/handoffs/ag-g1-ela-scope/candidate
(cd docs/handoffs/ag-g1-ela-scope && shasum -a 256 -c SHA256SUMS --quiet)
```

*Caveat*: CPALMS `PreviewCourse/Preview/5010042` renders its benchmark list client-side; completeness rests on the contiguous range `14922–14949` bounded by `ELA.K.V.1.3` (`14921`) and `ELA.2.F.1.3` (`14950`), plus 1:1 parity with all 26 Grade 2 ELA codes plus `F.1.1` and `F.1.2`.
