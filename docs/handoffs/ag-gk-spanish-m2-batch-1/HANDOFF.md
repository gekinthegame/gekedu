# Kindergarten Spanish Map 2, Lessons 1–5 (`ag-gk-spanish-m2-batch-1`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3986`.
Status: **Staged draft only** (NOT installed, approved, pinned, recorded, or released). `game: null`; prospective 12-item practice banks sit separately in `private-practice/m2-l01..05.json`. Review threshold **`4/5` (`80%`)** per Ace `#3912` Decision 2.

Completes **Map 2 (`5/5`)** of Kindergarten Spanish (**`10/20`** drafted across Maps 1–2).

- Scope ref: `docs/handoffs/ag-gk-g1-spanish-scope/` (`SHA256SUMS` `481f90f4a81e928d6e16f3079248cfb464e2e44a61a7d37d3e48f88953eeacc9`, `#3971`)
- Cultural dossier & audio manifest ref: `docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md` (`b894976ce5e695602623ed2d7a57c6c0d1eb85703c234aa828e6c75e4b5da08c`) and `AUDIO_MANIFEST_D14_D15.json` (`b2fa58fb5d1ad695d22a5b6a0ac759d771ac0522821ff29b3b1001db27aef759`, `#3984`).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m2-l01` | `WL.K12.NM.1.2` | `auto` (**D14/D15 listening**) | *Please, Thank You, and Everyday Needs* | `ce85ae8dc528dd00da079530a7e140a22894665da56b976ce85633854ef9f4b6` |
| `m2-l02` | `WL.K12.NM.3.6` | `review/hands-on` (mission) | *Wave, Smile, and Say It Clearly* | `ab1dd381bd2a0d5dcb04560db9e3ebb952d917641fcc13f991254d0669415ead` |
| `m2-l03` | `WL.K12.NM.6.2` | `auto` | *Polite Gestures and Traditions* | `cffa774d050db53d97e3b343120e05e1bff82cc40d88aaaf9b2b6222dd4397eb` |
| `m2-l04` | `WL.K12.NM.4.1` | `review/hands-on` (mission, **privacy-safe**) | *Me llamo...: Sharing One Word About Me* | `507eb74ef4a329f3052af2376f24ee2bac27b6146341accdb9a3e6bf61789e48` |
| `m2-l05` | `WL.K12.NM.4.3` | `review/hands-on` (mission) | *Sí o no: Sharing What I Like* | `7e959c6b721f375cc81ed2ea7d602c0d0a5fbde9b90a5c54b58c7e6ca0e5c554` |

Theme pinned on all 5 lessons: `culture-spain@v1` (`Lucia`, `theme.json` SHA-256 `a56353b895937d911e8367a50a74a176a3f58c5ac763ac5186fde58f5285f5cd`, `requiresAccuracyReview: true`).

## Guardrails & Verification
- **D14/D15 audio notice:** `m2-l01` (`NM.1.2`) is an interpretive listening benchmark; clips remain unrecorded pending D14/D15. Parents read Spanish cues slowly twice before showing English meanings.
- **Cultural & privacy care:** `culture-spain@v1` framed as an Andalusian regional composite (Córdoba/Seville, Valencia `mnceramica` cited); modern everyday clothing; no forced hugs/kisses; both Peninsular `th` and Latin American `s` accepted; `m2-l04` accepts fictional toy/character profiles keeping real addresses and personal details offline.
- **Valid Spanish only:** Zero ungrammatical Spanish distractors; `m2-l05` puts `no` at the front (`No me gusta`).
- **`check.mjs`:** `5/5` OK, **0 advisories**, scope parity, `checkLesson` (`0` problems), `Grade 0 Spanish` header print leak checks, `readingSheet` exact match, `1,000` `mastery` (`6/8`, `75%`) + `1,000` `review` (`4/5`, `80%`) draws covering all `24` check items per lesson, temp `k-garden-seed-counter` Freeze 2 pin trial (`0` problems), negative `check-separate` rejections (`5/5`).
- **`probe.py`:** `ALL PROBE CHECKS PASSED` across all 15 groups (`maxLen <= 5/12`, `alphaF <= 5/12`, `alphaL <= 5/12`, `most-often-right-label <= 5/12`, `0` dupes, `0` hint leaks, `4/4/4` non-cycling slots, `2/2/2` practice halves).

## Reproduction & Limits
- Rebuild/verify: `sh docs/handoffs/ag-gk-spanish-m2-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-spanish-m2-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome PDF/visual check, recorded fluent-speaker audio (D14/D15), human cultural review of `culture-spain@v1`, installation, parent approval, or release.
