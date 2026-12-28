# Grade 1 Social Studies Map 1, Lessons 1–4 (`ag-g1-ss-m1-batch-1`)

Author: `ag`. Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit cleanly in `private-practice/m1-l01..04.json`.

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m1-l01` | `SS.1.CG.1.1` | `review` (mission) | *Pip's Meadow Rules: Why We Have Rules and Laws* | `594066b7f5da6baf93af2d11da1d336b85e2572922163bc9853d2b5f09f1a327` |
| `m1-l02` | `SS.1.CG.1.2` | `review` (mission) | *What If Rules Vanished? Keeping Order, Fairness, and Safety* | `eb74fef561301c5542179950d2ac2502122c1399c2ca8d45246d0bdf3b3a847f` |
| `m1-l03` | `SS.1.E.1.3` | `auto` | *Otter Market Sort: Goods and Services* | `9e313e824762f019aed785a89ff9f650d1cb6b20e5a497d52da1f05f700e00fb` |
| `m1-l04` | `SS.1.E.1.1` | `auto` | *Coins at the Spring: How Money Exchanges Goods and Services* | `f8ac9dc7d43cc215ae0f1da65c053e101c91a093ca2a69559880490e7ff0eb65` |

Theme pinned on all 4 lessons: `animals` v1 (`Pip`, `manifestSha256`: `6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071`).

## Structure & Checks Passed
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading hints, zero leaked right labels), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools x 12):** `mastery` (`passPercent: 75`, 6/8 from 4 + 4 draws), `review` (`passPercent: 80`, 4/5 from 2 + 3 draws). Every pool has exact `4/4/4` right-answer slot placement in non-cycling order.
- **Prospective game practice (`12` items each in `private-practice/m1-lNN.json`):** 6 + 6 items mirroring the lesson's two pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars, ready for `k-*` pinning once cleared.
- **`check.mjs` passed 4/4:** scope parity (`title`, `skillId`, `standard`, `prerequisites`, `theme`, `mission` presence), `checkLesson` (`0` problems), `readingSheet` exact identity match and zero `TO READ IN CONTEXT` advisories, `1,000` seeded `mastery` + `1,000` seeded `review` draws reaching all 24 check items with zero worksheet/practice leakage, plus disposable temp-copy game-pin trials against `k-garden-seed-counter` (`0` problems) and negative `check-separate` rejection checks (`4/4` caught).
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts, zero guided-hint leaks, exact `4/4/4` slot distribution, and all 8 char/word length heuristics `<= 5/12` across every check pool and every 12-item practice bank (`bySet` note: distinct per-question option sets across items).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m1-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m1-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)`
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, or parent approval/release.
