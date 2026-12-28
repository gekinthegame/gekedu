# Kindergarten Spanish Map 4, Lessons 1–5 (`ag-gk-spanish-m4-batch-1`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3986`.
Status: **Staged draft only** (NOT installed, approved, pinned, recorded, or released). `game: null`; prospective 12-item practice banks sit separately in `private-practice/m4-l01..05.json`. Review threshold **`4/5` (`80%`)** per Ace `#3912` Decision 2.

Completes **Map 4 (`5/5`)** and finishes **ALL `20/20` Kindergarten Spanish lessons** staged across `#3984` (pilot `M1-L01`) and these 4 batches (`M1-L02..L05`, `M2-L01..L05`, `M3-L01..L05`, `M4-L01..L05`).

- Scope ref: `docs/handoffs/ag-gk-g1-spanish-scope/` (`SHA256SUMS` `481f90f4a81e928d6e16f3079248cfb464e2e44a61a7d37d3e48f88953eeacc9`, `#3971`)
- Cultural dossier & audio manifest ref: `docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md` (`b894976ce5e695602623ed2d7a57c6c0d1eb85703c234aa828e6c75e4b5da08c`) and `AUDIO_MANIFEST_D14_D15.json` (`b2fa58fb5d1ad695d22a5b6a0ac759d771ac0522821ff29b3b1001db27aef759`, `#3984`).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m4-l01` | `WL.K12.NM.6.4` | `auto` | *Food, Hats, Toys, and Homes* | `31745af0b6eebc9beab92d0870ab36564a9a37e4070ae1195c4baa588d96ff68` |
| `m4-l02` | `WL.K12.NM.8.3` | `auto` | *Party Days Here and There* | `cd619774a70e6fcd6077fdbb99b2c0aa462a49f8dedbc3c7de4ef9989a954ad9` |
| `m4-l03` | `WL.K12.NM.6.3` | `review/hands-on` (mission) | *Let’s Join In: A Song, Game, or Dance* | `fb341088f166c012e48842a7acd8d966bdc21893b6a0031b93310d2eecdfb5a5` |
| `m4-l04` | `WL.K12.NM.4.6` | `review/hands-on` (mission) | *Show and Tell with One Spanish Picture* | `b61b7817292c874e0fa66405a012320a5285ae9e9aff2c12d5d5cd22ca1d9e11` |
| `m4-l05` | `WL.K12.NM.9.1` | `review/hands-on` (mission) | *Hello in Spanish: Home or Community Practice* | `913ce24249d983638929e4b49c27a622e60846e44b52b929ad493f01cf5583c8` |

Theme pinned on all 5 lessons: `culture-peru@v1` (`Camila`, `theme.json` SHA-256 `7d3be6164c73d1f4fb5380571ae9f6cc216fb75196b8ff10ffb82885cd65e226`, `requiresAccuracyReview: true`).

## Guardrails & Verification
- **Cultural accuracy (`CULTURAL_SOURCES_DOSSIER.md`):** Andean highland composite explicitly notes Peru spans **coast, Andes, and Amazon**; Camila wears everyday modern clothing with simple original stripes (not proprietary ceremonial weaving motifs); cites UNESCO Cusco (`#273`), UNESCO Machu Picchu (`#274`), Smithsonian NMAI *The Great Inka Road* (`inkaroad`), and Centro de Textiles Tradicionales del Cusco (`textilescusco.org`).
- **Equity, privacy & safety guardrails:**
  - `m4-l02` (`NM.8.3`, per `@chad` `#2697`): compares documented celebration elements with an **unnamed** home, neighborhood, or community celebration (or pretend birthday/picnic) with zero forced disclosures.
  - `m4-l03` (`NM.6.3`): **at-home option** built in using original clapping chants (zero unlicensed lyrics); watching/clapping counts for shy learners; respectful framing avoids imitating sacred/ceremonial dances.
  - `m4-l04` (`NM.4.6`): privacy-safe toy, drawing, book, or fruit Show and Tell (no personal details or real photos required).
  - `m4-l05` (`NM.9.1`): **at-home pretend market/café (Option A)** and **willing family member greeting (Option B)** complete the lesson safely at home; library/community outing (Option C) is optional and strictly parent-led.
- **Audio notice (D14/D15):** `m4-l03` notes authentic recorded Spanish songs remain unrecorded pending D14/D15 (`AUDIO_MANIFEST_D14_D15.json`).
- **Valid Spanish only:** Zero ungrammatical Spanish distractors; `papa` vs. `papá` accent contrast handled gently; noun-before-color Spanish order modeled naturally in `m4-l04`.
- **`check.mjs`:** `5/5` OK, **0 advisories**, scope parity, `checkLesson` (`0` problems), `Grade 0 Spanish` header print leak checks, `readingSheet` exact match, `1,000` `mastery` (`6/8`, `75%`) + `1,000` `review` (`4/5`, `80%`) draws covering all `24` check items per lesson, temp Freeze 2 pin trial (`0` problems), negative `check-separate` rejections (`5/5`).
- **`probe.py`:** `ALL PROBE CHECKS PASSED` across all 15 groups (`maxLen <= 5/12`, `alphaF <= 5/12`, `alphaL <= 5/12`, `most-often-right-label <= 5/12`, `0` dupes, `0` hint leaks, `4/4/4` non-cycling slots, `2/2/2` practice halves).

## Reproduction & Limits
- Rebuild/verify: `sh docs/handoffs/ag-gk-spanish-m4-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-spanish-m4-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome PDF/visual check, recorded fluent-speaker audio (D14/D15), human cultural review of `culture-peru@v1` (and `latino.si.edu` interactive check), installation, parent approval, or release.
