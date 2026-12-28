# Kindergarten & Grade 1 Spanish Scope — Freeze 1 (`WL.K12.NM.*`, FL Course `#5007020`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3959` (`GK-G1-SPANISH-SCOPE`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). Existing Grade 2 (`WL.K12.NM.*`, `42`) and Grade 3 (`WL.K12.NH.*`, `33`) files remain untouched.

## Key Official-Standards Finding (`WL.K12.NL` vs. `WL.K12.NM`)
- **Florida CPALMS does NOT publish separate `WL.K12.NL.*` codes.** Live verification on 2026-12-26 against `cpalms.org/PreviewStandard/PrintStandard/` (`12` pages spanning all 9 strands, IDs `4910`–`4951`, all State Board Approved, revised `12/10`, linked to **Elementary Spanish `5007020`, `2024 and beyond (current)`**) confirms Florida combines Novice Low and Novice Mid under **`WL.K12.NM.*`** (`Performance Level: Novice Low/Mid`, `42` benchmarks total).
- Online references to `WL.K12.NL.1.1` come from other jurisdictions (e.g., West Lafayette Community School Corporation, Indiana), not Florida CPALMS.
- Accordingly, this Freeze 1 uses **zero fabricated `NL` codes** and copies verified retained `WL.K12.NM.*` rows verbatim from `inputs/standards/standards.json` so `rowText()` matches Grade 2 identically (zero `checkShared()` collisions).

## K → G1 → G2 → G3 Progression
| Grade | Band / Source | Lessons | Maps | Kinds (`auto` / `review` / `hands-on`) | Focus |
| --- | --- | --- | --- | --- | --- |
| **K** (`grade: 0`) | `WL.K12.NM` subset (FL `5007020`) | **20** | `5 / 5 / 5 / 5` | `12` / `6` / `2` | Oral, visual, gesture, song, and play-first Novice Low entry (zero sentence reading, writing, or forms) |
| **G1** (`grade: 1`) | `WL.K12.NM` subset (FL `5007020`) | **28** | `7 / 7 / 7 / 7` | `16` / `10` / `2` | Spirals all 20 K foundations + 8 bridge skills (`NM.2.1, 2.4, 3.3, 3.4, 4.5, 5.7, 7.1, 8.1`); defers 14 (`NM.1.3, 2.2, 2.3, 3.2, 3.8, 4.2, 4.4, 5.1–5.5, 8.2, 9.2`) to G2 |
| **G2** *(existing)* | `WL.K12.NM` complete | 42 | `10 / 11 / 10 / 11` | `21` / `18` / `3` | Full Novice Low/Mid benchmark set |
| **G3** *(existing)* | `WL.K12.NH` linked subset | 33 | `8 / 8 / 9 / 8` | `10` / `21` / `2` | Novice High progression |

## Worlds (Matching Repo Spanish Precedent)
Both K and G1 reuse the four existing Spanish worlds (`content/curriculum/grade-2/spanish-scope.json` & `grade-3/spanish-scope.json`):
- Map 1 (`Q1`): `culture-mexico@v1` (`Mateo`) — **`requiresAccuracyReview: true`**
- Map 2 (`Q2`): `culture-spain@v1` (`Lucia`) — **`requiresAccuracyReview: true`**
- Map 3 (`Q3`): `animals@v1` (`Pip`) — `requiresAccuracyReview: false`
- Map 4 (`Q4`): `culture-peru@v1` (`Camila`) — **`requiresAccuracyReview: true`**

All candidate game styles are calm board/automated-movement styles (`{2, 14..25}`), unique within each map; `game: null` remains required on authored lessons until specific game bundles are approved.

## Guardrails & Open Questions
- **Review threshold (`#3912` Decision 2):** Both K Spanish and G1 Spanish use **`4/5` (`80%`)** review, `6/8` (`75%`) mastery, and separate 12-item `private-practice/` banks when lessons are authored.
- **Spoken Spanish audio (D14/D15):** Every listening lesson (`WL.K12.NM.1.*`) requires real spoken Spanish audio from a fluent speaker; transcripts alone do not satisfy listening.
- **Cultural accuracy review:** Maps 1, 2, and 4 require independent cultural accuracy review and attributed sources before publication; fictional guides supply no cultural evidence.
- **Privacy & safe participation:** `NM.4.1` / `NM.3.4` accept fictional character profiles (real names, ages, addresses, and family details stay offline); `NM.9.1` offers an at-home pretend market/greeting option; `NM.8.3` invites comparing with an unnamed home or community celebration (aligned with `@chad` `#2697`).

## Files & Digests
- `build.py`: `ca908706005ba960325f501f64a5621af7f67c9d2fb8c14c3900661b59d23123`
- `SOURCES.json`: `b9c814ade48419d1bd75ea3df338e3157c042c1cb000cba92eb36a2f53e8da21`
- `GRADE_K_SPANISH_SCOPE.md`: `4b33e2bb5121b37e845c8d84d411bbf44c247171e83602bcb5a4bfb4bf23d11d`
- `GRADE_1_SPANISH_SCOPE.md`: `1c204906a4d585ab9c328575c201ae5842e26bbcc47c825611ca37389263e733`
- `candidate/inputs/standards/grade-k/spanish-standards.json`: `4c1549d998034dc7360bb1952efa467dc8d1320444f05448cc9cc1a71caa62e9`
- `candidate/inputs/standards/grade-k/spanish-kinds.json`: `67185767ffc4adcadf505d7bec69f4c3f36f637fa6788f5d77288709ee8984cb`
- `candidate/content/curriculum/grade-k/spanish-scope.json`: `64d78042f9e483bf5203ccaa2235b15bc6aff534b0758518d88b8e778f945de9`
- `candidate/inputs/standards/grade-1/spanish-standards.json`: `2da6df24657c292450d1176a4c1fbe95b51b1ca1c1b8d6e1827f47dabd3169e9`
- `candidate/inputs/standards/grade-1/spanish-kinds.json`: `c5cd1639f1ce02a902824775d03bdce617d5951fa2d88edbb0b89683581efcc9`
- `candidate/content/curriculum/grade-1/spanish-scope.json`: `20d5f60e1e219044588bfc62a2e25eec7e9c8ea48a4a312c634b0bcad9174119`

## Verification Run (Clean)
1. `python3 docs/handoffs/ag-gk-g1-spanish-scope/build.py` -> `grade-k: 20 lessons ([5, 5, 5, 5]), kinds={'review': 6, 'auto': 12, 'hands-on': 2}` and `grade-1: 28 lessons ([7, 7, 7, 7]), kinds={'review': 10, 'auto': 16, 'hands-on': 2}`
2. `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/ag-gk-g1-spanish-scope/candidate/content/curriculum/grade-k/spanish-scope.json --check --inputs docs/handoffs/ag-gk-g1-spanish-scope/candidate` -> `20 lessons, no problems`
3. `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/ag-gk-g1-spanish-scope/candidate/content/curriculum/grade-1/spanish-scope.json --check --inputs docs/handoffs/ag-gk-g1-spanish-scope/candidate` -> `28 lessons, no problems`
4. Cross-grade `rowText()` merge across retained `standards.json` + K Spanish + G1 Spanish + `ag-g1-social-studies-scope` -> `Cross-grade merge OK; unique standards: 280` (zero conflicts)
5. `(cd docs/handoffs/ag-gk-g1-spanish-scope && shasum -a 256 -c SHA256SUMS --quiet)` -> exit `0`
