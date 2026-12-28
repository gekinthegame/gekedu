# Grade 1 Social Studies Scope — Freeze 1 (`SS.1.*`, FL Course #5021030)

Author: `ag`. Reviewer: `@chad`. Status: **Staged draft only** (NOT installed, approved, pinned, or released).

## Summary & Provenance
- **31 Florida Grade 1 Social Studies benchmarks** (`SS.1.A.*` 9, `SS.1.AA.*` 1, `SS.1.G.*` 6, `SS.1.E.*` 6, `SS.1.CG.*` 9), including all **20 official clarifications** across `SS.1.CG.1.1–3.2`, verified verbatim on **2026-12-24** via live `https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<cpalmsId>` pages (Course #5021030, `Social Studies - Grade 1`).
- **Four-map sequence (`8 / 7 / 8 / 8 = 31` lessons)**:
  - **Map 1 (`animals` v1, Pip):** Rules & laws, goods & services, money, buyers/sellers/producers, scarcity, opportunity cost, saving.
  - **Map 2 (`western-cowboys` v1, Sunny):** Map/globe elements, physical features, Florida map types, locating Florida/Atlantic Ocean/Gulf of America, basic map construction, environment & community life, Florida symbols/governor.
  - **Map 3 (`detectives` v1, Nora):** Time order, primary sources, primary-source timelines, media-center research, stories of other times/places, past vs. present, fact vs. fiction, four African American artists (`SS.1.AA.1.1`).
  - **Map 4 (`robots-and-inventors` v1, Beeper):** School rights/responsibilities, school citizenship, responsible decision-making & multiple perspectives, U.S. and Florida Constitutions, U.S. symbols/leaders, historical character ideals, celebrations/holidays, respectful patriotism.
- **Kinds (`31`):** `11` `auto`, `15` `review`, `5` `hands-on`. Every `review`/`hands-on` lesson declares an explicit parent-observed or hands-on `mission` alongside a calm/board placeholder style (`{2, 12..25}`) unique within its map.
- **Theme check:** Zero overlap with Clapp's Grade 1 Math worlds (`monsters`, `superheroes`, `ocean-explorers`, `medieval-times`). All four selected theme kits have `requiresAccuracyReview: false`.
- **Hybrid Game Policy (owner direct decision, 2026-12-24, resolving `#3842`):** Maps 1–2 (`k-calm`) reuse the 6 Kindergarten automated-movement `k-*` bundles; Maps 3–4 (`g2-gentle-l5`) use gentle/calm Grade 2 L5 bundles. `SS_GAME_PLANNING.json` keeps `bundleId: null` and `manifestSha256: null` until `@chad` clears the `k-*` bundles and pinning is authorized.

## Guardrails Preserved
- **Privacy boundaries (`SS.1.G.1.5` M2-L04, `SS.1.A.3.2` M3-L03):** Keep real hometowns, addresses, and personal family milestones strictly offline with the parent/caregiver; printed and on-screen materials use fictional guide scenarios only.
- **Current officeholder (`SS.1.CG.2.5` M2-L07):** Scored items test stable Florida facts (`"In God We Trust"`, Pascua Florida Day, role of the governor); naming the current Florida governor stays parent-checked offline.
- **Patriotic observance (`SS.1.CG.2.3` M4-L08):** Recognition and explanation of etiquette, flag care, and observances only; no mandatory recitation, gesture, or assent.
- **Cross-grade prerequisites:** Prerequisites cite only Grade 1 Social Studies benchmarks so `scope-tool.mjs --inputs candidate` validates cleanly while Kindergarten standards remain staged.

## Files & Digests
- `build.py`: `041702375591bbb208d353f0b385c6e82531257a1fa76d75bc32636b88ca5826`
- `SS_GAME_PLANNING.json`: `216e5759334d73b5b991cb929fa64837621611c5c1901dc16629cab419ba4d5c`
- `SOURCES.json`: `d50f833d978388f81f28689fe2b56531fc964b922a4b593265d89239ff5d7f0b`
- `candidate/inputs/standards/grade-1/social-studies-standards.json`: `84eca75fe95965bd0d81a09b16195da1270ddf7ccd492c304231531647082e8c`
- `candidate/inputs/standards/grade-1/social-studies-kinds.json`: `ea19d645dde8c8d6d7abcc5167649d44fef16bcec599f40db046b90aa73ffc96`
- `candidate/content/curriculum/grade-1/social-studies-scope.json`: `0e4828e0a9528444e09c4adc99ca412213540a13745782924a92617f05061dfe`

## Verification Run (Clean)
1. `python3 docs/handoffs/ag-g1-social-studies-scope/build.py` -> `31 rows; 31 lessons (8, 7, 8, 8)`
2. `node content/curriculum/_tools/scope-tool.mjs docs/handoffs/ag-g1-social-studies-scope/candidate/content/curriculum/grade-1/social-studies-scope.json --check --inputs docs/handoffs/ag-g1-social-studies-scope/candidate` -> `31 lessons, no problems`
3. Cross-file `loadStandards()` + `rowText()` merge with `clapp-g1-math-scope` -> `Merged cleanly: 57 rows; total standards: 373` (zero conflicts)
4. `(cd docs/handoffs/ag-g1-social-studies-scope && shasum -a 256 -c SHA256SUMS --quiet)` -> exit `0`
