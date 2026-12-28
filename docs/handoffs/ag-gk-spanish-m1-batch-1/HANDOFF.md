# Kindergarten Spanish Map 1, Lessons 2–5 (`ag-gk-spanish-m1-batch-1`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3986`.
Status: **Staged draft only** (NOT installed, approved, pinned, recorded, or released). `game: null`; prospective 12-item game practice banks sit separately in `private-practice/m1-l02..05.json`. Review threshold **`4/5` (`80%`)** per Ace `#3912` Decision 2.

Combined with untouched pilot `docs/handoffs/ag-gk-spanish-m1-pilot/` (`M1-L01`, `#3984`), this completes **Map 1 (`5/5`)** of Kindergarten Spanish (`5/20`).

- Scope ref: `docs/handoffs/ag-gk-g1-spanish-scope/` (`SHA256SUMS` `481f90f4a81e928d6e16f3079248cfb464e2e44a61a7d37d3e48f88953eeacc9`, `#3971`)
- Cultural dossier & audio manifest ref: `docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md` (`b894976ce5e695602623ed2d7a57c6c0d1eb85703c234aa828e6c75e4b5da08c`) and `AUDIO_MANIFEST_D14_D15.json` (`b2fa58fb5d1ad695d22a5b6a0ac759d771ac0522821ff29b3b1001db27aef759`, `#3984`).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m1-l02` | `WL.K12.NM.6.1` | `auto` | *Friendly Greetings Where Spanish Is Spoken* | `550167ff653f4f01645cf64082a7696016c6c535ec69bb38ffb76f608680a68d` |
| `m1-l03` | `WL.K12.NM.1.1` | `auto` (**D14/D15 listening**) | *¡Soy yo! Hearing Words About Me* | `6b040d994764f67e597d69bfdf13695e9552a602905949e5ea20895727f82337` |
| `m1-l04` | `WL.K12.NM.3.5` | `auto` | *Uno, dos, tres: Counting and Calendar Words* | `d8360af032c473814d7420738c854ef8acdc512c7b21b3d64b9f615991a46bb5` |
| `m1-l05` | `WL.K12.NM.1.6` | `auto` (**D14/D15 listening**) | *Move and Listen: Simple Action Directions* | `569f21f0ef4e637f9ac1cb4229e014d2a7632714a9f8d2ea0951e8e95e96f856` |

Theme pinned on all 4 lessons: `culture-mexico@v1` (`Mateo`, `theme.json` SHA-256 `5332a0f8033dc920b8c21ba7f9ed89019de831073f92b8f53027060a51e9763b`, `requiresAccuracyReview: true`).

## Guardrails & Verification
- **D14/D15 audio notice:** `m1-l03` (`NM.1.1`) and `m1-l05` (`NM.1.6`) are interpretive listening benchmarks; audio clips remain unrecorded pending D14/D15. Printed transcripts alone do not satisfy listening—parents read Spanish cues aloud first.
- **Valid Spanish & cultural care:** Regional diversity noted (20+ countries, `Adiós` and `Chao`, no hug requirement, `señor`/`señora`, lowercase day names); `culture-mexico@v1` framed as regional composite (Guanajuato/Oaxaca).
- **`check.mjs`:** `4/4` OK, **0 advisories**, scope parity, `checkLesson` (`0` problems), `Grade 0 Spanish` header print leak checks, `readingSheet` exact match, `1,000` `mastery` (`6/8`, `75%`) + `1,000` `review` (`4/5`, `80%`) draws covering all `24` check items, temp `k-garden-seed-counter` Freeze 2 pin trial (`0` problems), negative `check-separate` rejections (`4/4`).
- **`probe.py`:** `ALL PROBE CHECKS PASSED` across all 12 groups (`maxLen <= 5/12`, `alphaF <= 5/12`, `alphaL <= 5/12`, `most-often-right-label <= 5/12`, `0` dupes, `0` hint leaks, `4/4/4` non-cycling slots, `2/2/2` practice halves).

## Reproduction & Limits
- Rebuild/verify: `sh docs/handoffs/ag-gk-spanish-m1-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-spanish-m1-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome PDF/visual check, recorded fluent-speaker audio (D14/D15), human cultural review of `culture-mexico@v1`, installation, parent approval, or release.
