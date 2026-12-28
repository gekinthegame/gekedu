# Kindergarten Spanish Map 3, Lessons 1–5 (`ag-gk-spanish-m3-batch-1`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3986`.
Status: **Staged draft only** (NOT installed, approved, pinned, recorded, or released). `game: null`; prospective 12-item practice banks sit separately in `private-practice/m3-l01..05.json`. Review threshold **`4/5` (`80%`)** per Ace `#3912` Decision 2.

Completes **Map 3 (`5/5`)** of Kindergarten Spanish (**`15/20`** drafted across Maps 1–3).

- Scope ref: `docs/handoffs/ag-gk-g1-spanish-scope/` (`SHA256SUMS` `481f90f4a81e928d6e16f3079248cfb464e2e44a61a7d37d3e48f88953eeacc9`, `#3971`)
- Cultural dossier & audio manifest ref: `docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md` (`b894976ce5e695602623ed2d7a57c6c0d1eb85703c234aa828e6c75e4b5da08c`) and `AUDIO_MANIFEST_D14_D15.json` (`b2fa58fb5d1ad695d22a5b6a0ac759d771ac0522821ff29b3b1001db27aef759`, `#3984`).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m3-l01` | `WL.K12.NM.1.5` | `auto` (**D14/D15 listening**) | *Canciones: Simple Songs, Rhymes, and Stories* | `c5da9e6545c4d74cb8dc8019bea1e2d6654db197a28fe867a9a5eac018a4eac6` |
| `m3-l02` | `WL.K12.NM.1.4` | `auto` (**D14/D15 listening**) | *Look and Hear: Picture Clues in Spanish* | `57bb48097eb813b4557e75abfa51fe02b224fdbb4ef3ab32ed2d8f44e34a8c0c` |
| `m3-l03` | `WL.K12.NM.3.7` | `auto` | *Stand Up, Sit Down: Answering Directions* | `dc9bbf15cd73f4bd1fab92cc9c15391d80377b1122e571ca6f17a34a7d969d39` |
| `m3-l04` | `WL.K12.NM.7.2` | `auto` | *Colores y formas: Classroom Picture Words* | `08f1f31dc344fe3da64255a3f031b8fb511ff84b357cd073442792a0ebbe208f` |
| `m3-l05` | `WL.K12.NM.5.6` | `review/hands-on` (mission) | *Draw First: Sharing an Idea with Pictures* | `a1963074499e3ea3bfe6fcaac4f4f4a3e5813f33df30e65d8c1842ed4c2b38f3` |

Theme pinned on all 5 lessons: `animals@v1` (`Pip`, `theme.json` SHA-256 `6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071`, `requiresAccuracyReview: false`).

## Guardrails & Verification
- **D14/D15 audio notice:** `m3-l01` (`NM.1.5`) and `m3-l02` (`NM.1.4`) are interpretive listening benchmarks; clips remain unrecorded pending D14/D15 (`AUDIO_MANIFEST_D14_D15.json`). `m3-l01` uses original short chants only (zero unlicensed lyrics).
- **Pedagogical & pronunciation care:** Bracketed English sound guides included throughout (`j` as soft `h`, silent `h` in `hace`, `ll` as `y`); soft tapped `r` explicitly affirmed as fine for 5-year-olds learning `perro`; `m3-l05` honors Kindergarten drawing-first pre-writing with optional adult scribing and zero solo-spelling pressure.
- **Valid Spanish only:** Zero ungrammatical Spanish distractors; distractor lengths and alphabetical positions balanced cleanly across all 15 groups.
- **`check.mjs`:** `5/5` OK, **0 advisories**, scope parity, `checkLesson` (`0` problems), `Grade 0 Spanish` header print leak checks, `readingSheet` exact match, `1,000` `mastery` (`6/8`, `75%`) + `1,000` `review` (`4/5`, `80%`) draws covering all `24` check items per lesson, temp Freeze 2 pin trial (`0` problems), negative `check-separate` rejections (`5/5`).
- **`probe.py`:** `ALL PROBE CHECKS PASSED` across all 15 groups (`maxLen <= 5/12`, `alphaF <= 5/12`, `alphaL <= 5/12`, `most-often-right-label <= 5/12`, `0` dupes, `0` hint leaks, `4/4/4` non-cycling slots, `2/2/2` practice halves).

## Reproduction & Limits
- Rebuild/verify: `sh docs/handoffs/ag-gk-spanish-m3-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-spanish-m3-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome PDF/visual check, recorded fluent-speaker audio (D14/D15), installation, parent approval, or release.
