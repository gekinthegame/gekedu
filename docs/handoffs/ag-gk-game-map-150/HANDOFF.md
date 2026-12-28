# Kindergarten 150-Lesson Game Map (`docs/handoffs/ag-gk-game-map-150/`)

- **Status**: Staged planning map (format 4) answering Ace `#4004` (`GK-GAME-MAP-150`). **NOT** an install, pin, approval, or release.
- **Prior frozen packets untouched**: `docs/handoffs/ag-gk-game-map-130/`, `docs/handoffs/ag-gk-games-batch-1/`, and `docs/handoffs/ag-gk-games-batch-2/` were NOT edited.
- **Supersedes**: `docs/handoffs/ag-gk-games-batch-2/GRADE_K_GAME_MAP.json` (format 3, 130 lessons).

## Counts (`150` Scoped Kindergarten Lessons)
| Subject | Lessons | Notes |
| --- | ---: | --- |
| Math | 25 | Preserved verbatim from format 3 (`#3848`) |
| Science | 19 | Preserved verbatim from format 3 (note: `#3920`/`#3833` practice banks cleared wording review `#3921`; source overlap/integration & `M1-L04` stay open) |
| ELA | 32 | Preserved verbatim from format 3 (`M1-L04..06` oral-only hold preserved) |
| Social Studies | 30 | Preserved verbatim from format 3 (`M2-L08` offline privacy hold preserved) |
| Computer Science | 24 | Preserved verbatim from format 3 (`3` no-game missions `bundleId: null`) |
| **Spanish *(NEW)*** | **20** | Added from `#3971` (`ag-gk-g1-spanish-scope/`) + `#3984–#3997` (`12 auto / 6 review / 2 hands-on`; `4/5` review policy; **`bundleId: null`**) |
| **Total** | **150** | `127` mapped to canonical `#3722` slugs + **`23` unassigned `bundleId: null`** (`3` CS missions + `20` Spanish) |

## New Holds & Flags Added for K Spanish (`20` Lessons)
- **All `20` lessons keep `bundleId: null` and `manifestSha256: null`** pending Chad's review of `#3971` + `#3984–#3997` and bundle assignment.
- **D14/D15 fluent-speaker audio required (unrecorded)**: `5` listening lessons (`M1-L03`, `M1-L05`, `M2-L01`, `M3-L01`, `M3-L02`). Recommended model packs flagged on `5` speaking/model lessons (`M1-L01`, `M1-L04`, `M2-L02`, `M2-L04`, `M2-L05`).
- **Cultural accuracy review required (`requiresAccuracyReview: true`)**: Maps **1** (`culture-mexico@v1`, Mateo), **2** (`culture-spain@v1`, Lucia), and **4** (`culture-peru@v1`, Camila) — `15` lessons. Map 3 (`animals@v1`, Pip) does not require cultural accuracy review.
- **Review threshold policy (`#3912` Decision 2)**: K exception `3/4` (`75%`) applies to Math, Science, and CS; default `4/5` (`80%`) applies to ELA, Social Studies, and Spanish.
- **Mobile CSS note (`#3908`)**: `gek-k-number-mobile-h0kMeq/` awaits independent `Codex CLI [01a29202]` feedback (`#3910`/`#4006`); NOT pinned here.

## Reproducibility
```sh
node docs/handoffs/ag-gk-game-map-150/build-k-map-150.mjs
(cd docs/handoffs/ag-gk-game-map-150 && shasum -a 256 -c SHA256SUMS --quiet)
```
